// Plate One's photographs, filled in on a schedule (tech.md §5.6). Every minute this asks /api/tour-art-make for up to
// HS_ART_FILL pictures (2 unless set), in the tour's fill order (nextPhoto on the tiers in ../lib/tourart.mts): the anchors
// Dustin must approve first, then the places, then what the root switch waits for, then the towns players are in, then the rest.
// It never asks for a lazy picture (another casting's, made only when a player reaches it), nor for anything made from an
// anchor that is not pinned yet.
//
// Players come first: while more than HS_ART_FILL_BUSY pictures (4 unless set) are being made, the tick is skipped, so a
// player's on-screen asks are not queued behind the fill. HS_ART=off stops it, as it stops all making. Today's art-fill.mts
// (every 3 minutes, today's catalog) is left alone.
import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { enabled } from "../lib/art.mts";
import { tour, STORE, type TourArt } from "../lib/tourart.mts";

const env = (k: string): string | undefined => (globalThis as any).Netlify?.env?.get(k) ?? process.env[k];
// How long a maker's lock holds before it counts as left behind by a crash: the same as LOCK_MS in ../lib/art.mts.
const LOCK_MS = 150_000;

const count = (v: string | undefined, dflt: number, max: number) => { const n = parseInt(v || "", 10); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : dflt; };

// How many pictures are being made right now: the makers' locks that are still fresh.
export async function making(store: any, now: number): Promise<number> {
  const { blobs } = await store.list({ prefix: "lock/" });
  let n = 0;
  for (const b of blobs) { const l = await store.get(String(b.key), { type: "json" }).catch(() => null); if (l && now - (l.t || 0) < LOCK_MS) n++; }
  return n;
}

// The store as the fill order sees it within one tick: a picture this tick has already asked for counts as being made (a
// fresh lock), so the next choice is a different picture and nothing made from it. Only reads go through this.
function asSent(store: any, T: TourArt, sent: string[], now: number) {
  const locks = () => new Set(sent.map(k => "lock/" + T.idOf(k)));
  return {
    list: async (o?: { prefix?: string }) => {
      const r = await store.list(o), p = o?.prefix || "", have = new Set(r.blobs.map((b: any) => String(b.key)));
      return { ...r, blobs: [...r.blobs, ...[...locks()].filter(k => k.startsWith(p) && !have.has(k)).map(key => ({ key, etag: "" }))] };
    },
    get: async (k: string, o?: { type?: string }) => locks().has(k) ? (o?.type === "json" ? { t: now } : JSON.stringify({ t: now })) : store.get(k, o),
    getMetadata: (k: string) => store.getMetadata(k),
    getWithMetadata: (k: string, o?: any) => store.getWithMetadata(k, o),
  };
}

export type FillDeps = { store: any; art: () => TourArt; env: (k: string) => string | undefined; site?: string; fetch: typeof fetch; now?: number };
// One tick. Returns what it asked for and, when it asked for nothing, why; the test reads it, the log gets the odd case.
export async function tick(d: FillDeps): Promise<{ sent: string[]; why?: string }> {
  if (!enabled(d.env)) return { sent: [], why: "off" };
  if (!d.site) return { sent: [], why: "no site" };
  const now = d.now ?? Date.now(), T = d.art();
  const per = count(d.env("HS_ART_FILL"), 2, 20), busyMax = count(d.env("HS_ART_FILL_BUSY"), 4, 100);
  if (!per) return { sent: [], why: "HS_ART_FILL is 0" };
  if (await making(d.store, now) > busyMax) return { sent: [], why: "busy" };
  const cap = T.dailyCap(d.env), sent: string[] = [];
  const url = new URL("/api/tour-art-make", d.site);
  url.protocol = "https:";
  while (sent.length < per) {
    const key = await T.nextPhoto(asSent(d.store, T, sent, now), now, cap);
    if (!key || T.META[key]?.lazy) break;
    sent.push(key);
    try {
      const r = await d.fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", origin: url.origin },
        body: JSON.stringify({ key }),
        signal: AbortSignal.timeout(5000),
      });
      if (r.status !== 202) { console.warn("tour-art-fill: the request for " + key + " was not queued", r.status); break; }
    } catch (e: any) { console.warn("tour-art-fill: the request for " + key + " failed", e?.message || e); break; }
  }
  return sent.length ? { sent } : { sent, why: "nothing to make" };
}

export default async (_req: Request, context: Context) => {
  try {
    await tick({ store: getStore({ name: STORE, consistency: "strong" }), art: tour, env, site: context.site?.url, fetch });
  } catch (e: any) { console.error("tour-art-fill failed:", e?.message || e); }
};

// Every minute. If Netlify will not run it that often, "*/3 * * * *" is the fallback (tech.md §8).
export const config: Config = { schedule: "* * * * *" };
