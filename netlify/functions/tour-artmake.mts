// Plate One's photographs, made. POST /api/tour-art-make with {"key": "<picture>"} makes that picture if nobody has yet,
// through Netlify's AI Gateway, and keeps it in the store tour-art. Built from artmake.mts, which keeps making today's pictures
// for the root until merge two.
//
// This spends the site owner's credits, so everything that limits it is in the machinery (../lib/art.mts) and the tour's
// configuration (../lib/tourart.mts): only pictures in the compiled catalog, each made once, one maker at a time (the lock),
// three paid failures and a week's rest (strikes), nothing made from an anchor until Dustin has pinned it, and HS_ART=off
// stops all making. The tour has no daily cap unless HS_ART_DAILY is set (decision 11).
//
// It is a background function: the caller gets "202 Accepted" at once and the work goes on for as long as the image model
// takes. The tour finds out how it went by asking /api/tour-art (tour-art.mts).
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { enabled, imageGenerator, type Gen } from "../lib/art.mts";
import { tour, STORE, KEY_RE, type TourArt } from "../lib/tourart.mts";

const env = (k: string): string | undefined => (globalThis as any).Netlify?.env?.get(k) ?? process.env[k];

// Reads the request and does the work. Returns a word for the log and the test; the caller never sees it.
export async function ask(req: Request, d: { store: () => any; gen: () => Gen; art: () => TourArt; env: (k: string) => string | undefined; now?: number }): Promise<string> {
  // only this site's own pages, and the scheduled fill, which sends the site's own origin, may ask
  const origin = req.headers.get("origin");
  if (origin) { try { if (new URL(origin).host !== new URL(req.url).host) return "forbidden"; } catch { return "forbidden"; } }
  let key: unknown;
  try { const t = await req.text(); if (t.length > 200) return "too long"; key = JSON.parse(t)?.key; } catch { return "bad json"; }
  if (typeof key !== "string" || !KEY_RE.test(key)) return "bad json";
  const T = d.art();
  if (!Object.hasOwn(T.CATALOG, key)) return "unknown picture";
  const r = await T.makeAll(key, { store: d.store(), gen: d.gen(), on: enabled(d.env), cap: T.dailyCap(d.env), now: d.now });
  return r.body.ok ? (r.body.made ? "made" : "there") : String(r.body.error || (r.body.pin ? "pin" : r.body.capped ? "capped" : r.body.wait ? "wait" : "again"));
}

export default async (req: Request) => {
  // Nothing may be thrown from here: Netlify runs a background function again if it fails, and the work must not be paid for twice.
  try {
    const how = await ask(req, { store: () => getStore({ name: STORE, consistency: "strong" }), gen: () => imageGenerator(env), art: tour, env });
    if (how !== "made" && how !== "there") console.log("tour-artmake:", how);
  } catch (e: any) { console.error("tour-artmake failed:", e?.message || e); }
};

// A screen asks for two at a time and the fill for two a minute, so this is more than one player can use. What it guards is the
// function being hammered; what can be spent is already bounded by the catalog.
export const config: Config = {
  path: "/api/tour-art-make",
  method: "POST",
  background: true,
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 60 },
};
