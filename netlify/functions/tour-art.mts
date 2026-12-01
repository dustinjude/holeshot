// Plate One's photographs, served (tech.md S14, §5). Two addresses:
//   GET /api/tour-art?c=<c>             where things stand for one town: {on, total, ready: {picture: tag}, rest, busy, gone, c},
//                                       counting only that town's pictures, the shared ones (tr), Miami's and the endings' (epi)
//   GET /api/tour-art/<tag>/<picture>   one picture, exactly as the image model made it
// The first also notes that a player's screen wants <c> (want/<c>, written at most every ten minutes), which moves that town's
// kits and panels up the fill's order for a day (tier 2, §5.6).
// Nothing here makes a picture or spends anything; that is tour-artmake.mts. The catalog, the prompts and the keeping are in
// ../lib/tourart.mts on the machinery in ../lib/art.mts. Today's /api/art (art.mts) keeps serving the root until merge two.
import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { enabled } from "../lib/art.mts";
import { tour, STORE, type TourArt } from "../lib/tourart.mts";

const env = (k: string): string | undefined => (globalThis as any).Netlify?.env?.get(k) ?? process.env[k];
const fresh = { "cache-control": "no-store" };
// A town's want is written at most this often, so a screen asking every few seconds costs one write per ten minutes.
export const WANT_MS = 10 * 60_000;

export type Deps = { store: any; art: () => TourArt; env: (k: string) => string | undefined; now?: number };

export async function handle(req: Request, params: { tag?: string; key?: string }, d: Deps): Promise<Response> {
  const T = d.art(), now = d.now ?? Date.now(), { tag, key } = params;
  if (key) {
    const img = await T.fetchImg(d.store, String(tag), String(key));
    if (!img) return new Response("no such picture", { status: 404, headers: fresh });
    return new Response(img.data, { headers: {
      "content-type": img.type,
      "cache-control": "public, max-age=31536000, immutable",
      "netlify-cdn-cache-control": "public, durable, max-age=31536000, immutable",
    } });
  }
  // Without c the answer is the shared pictures (tr, Miami, the endings). A c that is not a pack is refused rather than
  // answered with the whole catalog.
  const c = new URL(req.url).searchParams.get("c") || "tr";
  if (!/^[a-z]{2,3}$/.test(c) || !T.order.includes(c)) return Response.json({ error: "no such pack" }, { status: 400, headers: fresh });
  const want = await d.store.get("want/" + c, { type: "json" }).catch(() => null);
  if (!(now - Number(want?.t || 0) < WANT_MS)) await d.store.setJSON("want/" + c, { t: now }).catch(() => {});
  return Response.json({ ...(await T.manifest(d.store, enabled(d.env), now, T.dailyCap(d.env), c)), c }, { headers: fresh });
}

export default async (req: Request, context: Context) => {
  // Site-wide, so a picture made from a deploy preview is there for the live site too. Strong consistency, so a picture can be
  // read the moment it has been written.
  try {
    return await handle(req, context.params || {}, { store: getStore({ name: STORE, consistency: "strong" }), art: tour, env });
  } catch (e: any) {
    console.error("tour-art failed:", e?.message || e);
    return new Response("failed", { status: 502, headers: fresh });
  }
};

export const config: Config = { path: ["/api/tour-art", "/api/tour-art/:tag/:key"], method: "GET" };
