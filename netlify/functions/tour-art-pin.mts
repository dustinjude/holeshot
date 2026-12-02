// Dustin's approval of Plate One's pictures (tech.md S9, §5.5). Nothing made from an anchor (a person's first portrait) or a
// mood edit of one is made until that picture is pinned at its current tag, so a face he has not seen is never built on.
//   POST /api/tour-art-pin {key, tag, ok: true|false, note}   with the header x-pin-token
//     ok true:  pin/<key> = {tag, t}; the picture must exist at that tag (you approve what you have seen). Clears a reject.
//     ok false: reject/<key> = {tag, note, t}; a pin of that same tag is taken back. A rejected anchor is remade by changing
//               its look or wear in people.json, which changes its tag.
//   GET /api/tour-art-pin   {pins: {key: tag}, rejects: {key: {tag, note, t}}}; tools/pins.mjs exports it to
//                           netlify/lib/catalog/pins.json
// The token must equal HS_PIN_TOKEN, compared in constant time; with HS_PIN_TOKEN unset nothing can be pinned. Dustin types
// the token once in You. Calls are rate-limited per visitor (config below), which with a long token makes guessing hopeless.
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";
import { tour, STORE, KEY_RE, type TourArt } from "../lib/tourart.mts";

const env = (k: string): string | undefined => (globalThis as any).Netlify?.env?.get(k) ?? process.env[k];
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });

// True when the token given is the one set. Both sides are hashed first, so the comparison always runs over 32 bytes whatever
// was sent, and timingSafeEqual takes the same time wherever they differ: the answer's timing says nothing about the token.
export function tokenOk(given: string | null | undefined, want: string | undefined): boolean {
  if (!want) return false;
  const a = createHash("sha256").update(String(given ?? ""), "utf8").digest();
  const b = createHash("sha256").update(want, "utf8").digest();
  return timingSafeEqual(a, b);
}

export type PinDeps = { store: any; art: () => TourArt; env: (k: string) => string | undefined; now?: number };

async function listed(store: any) {
  const pins: Record<string, string> = {}, rejects: Record<string, { tag: string; note: string; t: number }> = {};
  for (const [prefix, into] of [["pin/", pins], ["reject/", rejects]] as const) {
    const { blobs } = await store.list({ prefix });
    for (const b of blobs) {
      const k = String(b.key).slice(prefix.length), v = await store.get(String(b.key), { type: "json" }).catch(() => null);
      if (!KEY_RE.test(k) || v == null) continue;
      if (prefix === "pin/") (into as typeof pins)[k] = typeof v === "string" ? v : String(v.tag);
      else (into as typeof rejects)[k] = { tag: String(v.tag || ""), note: String(v.note || ""), t: Number(v.t) || 0 };
    }
  }
  return { pins, rejects };
}

export async function handle(req: Request, d: PinDeps): Promise<Response> {
  const want = d.env("HS_PIN_TOKEN");
  // Anyone may read which tag each picture is pinned at (the tags are public through /api/tour-art anyway), but the notes
  // Dustin writes when he rejects a picture are his: without the token they are left out.
  if (req.method === "GET") {
    const all = await listed(d.store);
    if (!(want && want.length >= 20 && tokenOk(req.headers.get("x-pin-token"), want)))
      for (const r of Object.values(all.rejects)) r.note = "";
    return json(all);
  }
  if (req.method !== "POST") return json({ error: "method" }, 405);
  // A short token could be guessed in spite of the rate limit, so pinning stays off until a long one is set.
  if (!want || want.length < 20) return json({ error: "pinning is not set up" }, 503);
  if (!tokenOk(req.headers.get("x-pin-token"), want)) return json({ error: "bad token" }, 403);
  let body: any;
  try { const t = await req.text(); if (t.length > 1000) return json({ error: "too long" }, 413); body = JSON.parse(t); } catch { return json({ error: "bad json" }, 400); }
  const { key, tag, ok } = body || {};
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 300) : "";
  const T = d.art();
  if (typeof key !== "string" || !KEY_RE.test(key) || !Object.hasOwn(T.CATALOG, key)) return json({ error: "unknown picture" }, 400);
  if (typeof tag !== "string" || !/^[a-f0-9]{10}$/.test(tag) || typeof ok !== "boolean") return json({ error: "bad request" }, 400);
  const now = d.now ?? Date.now();
  if (ok) {
    if (!(await d.store.getMetadata("img/" + key + "." + tag))) return json({ error: "no such picture at that tag" }, 409);
    await d.store.setJSON("pin/" + key, { tag, t: now });
    await d.store.delete("reject/" + key);
  } else {
    await d.store.setJSON("reject/" + key, { tag, note, t: now });
    const cur = await d.store.get("pin/" + key, { type: "json" }).catch(() => null);
    if (cur && (typeof cur === "string" ? cur : cur.tag) === tag) await d.store.delete("pin/" + key);
  }
  return json({ ok: true, key, tag, pinned: ok, current: tag === T.tagOf(key) });
}

export default async (req: Request) => {
  try {
    return await handle(req, { store: getStore({ name: STORE, consistency: "strong" }), art: tour, env });
  } catch (e: any) {
    console.error("tour-art-pin failed:", e?.message || e);
    return json({ error: "failed" }, 502);
  }
};

// Thirty calls a minute from one visitor is more than approving pictures by hand needs, and far too few to guess a token.
export const config: Config = {
  path: "/api/tour-art-pin",
  method: ["GET", "POST"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 30 },
};
