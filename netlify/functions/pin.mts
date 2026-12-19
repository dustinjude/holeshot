// Backwave-style Spatial Pin & 30s Gameplay Replay Debugger endpoint.
//   POST /api/pin       Saves {note, tag, screen, world, snap, replay30s, thumb} -> {ok, id, createdAt}
//   GET  /api/pin       Lists recent pin IDs & summaries
//   GET  /api/pin/:id   Returns full pin context (including 30s replay buffer, world coords & JPEG frame)
import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { randomBytes } from "node:crypto";

const STORE = "holeshot-pins";
const MAX_BODY = 480_000;
const MAX_THUMB = 240_000;
const fresh = { "cache-control": "no-store" };
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: fresh });

const clip = (v: unknown, n: number) =>
  String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);

function makeId(prefix = "HS-"): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(4);
  let out = prefix;
  for (let i = 0; i < 4; i++) out += chars[b[i] % chars.length];
  return out;
}

export default async (req: Request, context: Context) => {
  const store = getStore({ name: STORE, consistency: "strong" });
  const idParam = context.params?.id ? clip(context.params.id, 16).toUpperCase() : "";

  if (req.method === "GET") {
    if (idParam) {
      if (!/^(HS|R)-[A-Z0-9]{4,8}$/.test(idParam)) return json({ error: "invalid id" }, 400);
      const pin = await store.get("pin/" + idParam, { type: "json" }).catch(() => null);
      if (!pin) return json({ error: "not found" }, 404);
      return json(pin);
    }
    const idx = (await store.get("index", { type: "json" }).catch(() => null)) || [];
    return json({ pins: Array.isArray(idx) ? idx : [] });
  }

  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(req.url).host) return json({ error: "forbidden" }, 403);
    } catch {
      return json({ error: "forbidden" }, 403);
    }
  }

  let body: any;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: "payload too large" }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "bad json" }, 400);
  }

  const note = clip(body?.note, 400);
  const tag = clip(body?.tag, 32);
  if (!note && !tag) return json({ error: "note required" }, 400);

  let thumb = typeof body?.thumb === "string" ? body.thumb : "";
  if (thumb && (!thumb.startsWith("data:image/jpeg;base64,") || thumb.length > MAX_THUMB)) {
    thumb = "";
  }

  const replay30s = Array.isArray(body?.replay30s) ? body.replay30s.slice(-65) : [];
  const inputs30s = Array.isArray(body?.inputs30s) ? body.inputs30s.slice(-1800) : [];
  const raceCfg = body?.raceCfg && typeof body.raceCfg === "object" ? body.raceCfg : null;
  const id = makeId(body?.app === "next" ? "R-" : "HS-");
  const createdAt = new Date().toISOString();

  const record = {
    id,
    createdAt,
    note,
    tag,
    ua: clip(req.headers.get("user-agent"), 180),
    screen: body?.screen && typeof body.screen === "object" ? body.screen : null,
    world: body?.world && typeof body.world === "object" ? body.world : null,
    snap: body?.snap && typeof body.snap === "object" ? body.snap : null,
    raceCfg,
    replayCount: replay30s.length,
    replay30s,
    inputCount: inputs30s.length,
    inputs30s,
    thumb,
  };

  try {
    await store.setJSON("pin/" + id, record);
    const prev = (await store.get("index", { type: "json" }).catch(() => null)) || [];
    const list = Array.isArray(prev) ? prev : [];
    list.unshift({
      id,
      createdAt,
      tag,
      note: note.slice(0, 120),
      kind: record.snap?.kind || "unknown",
      where: record.snap?.site || record.snap?.place || "",
      replayCount: replay30s.length,
      inputCount: inputs30s.length,
    });
    if (list.length > 60) list.length = 60;
    await store.setJSON("index", list);
  } catch (e: any) {
    console.error("pin save failed:", e?.message || e);
    return json({ error: "storage failed" }, 502);
  }

  return json({ ok: true, id, createdAt, url: "/api/pin/" + id });
};

export const config: Config = {
  path: ["/api/pin", "/api/pin/:id"],
  method: ["GET", "POST"],
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 12 },
};
