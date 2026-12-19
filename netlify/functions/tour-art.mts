// Plate One's photographs, served read-only from Netlify Blobs.
//   GET /api/tour-art?c=<c>             manifest of ready pictures for town <c> (on: false -> never queues new generations)
//   GET /api/tour-art/<tag>/<picture>   serves an already-generated picture from Netlify Blobs
// Zero background generation, zero image-model calls, zero credit spend.
import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { tour, STORE, type TourArt } from "../lib/tourart.mts";

const env = (k: string): string | undefined => (globalThis as any).Netlify?.env?.get(k) ?? process.env[k];
const fresh = { "cache-control": "no-store" };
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
  const c = new URL(req.url).searchParams.get("c") || "tr";
  if (!/^[a-z]{2,3}$/.test(c) || !T.order.includes(c)) return Response.json({ error: "no such pack" }, { status: 400, headers: fresh });
  // Strictly read-only: on=false so client renders existing Blobs photos and never queues generation.
  return Response.json({ ...(await T.manifest(d.store, false, now, 0, c)), c }, { headers: fresh });
}

export default async (req: Request, context: Context) => {
  try {
    return await handle(req, context.params || {}, { store: getStore({ name: STORE, consistency: "strong" }), art: tour, env });
  } catch (e: any) {
    console.error("tour-art failed:", e?.message || e);
    return new Response("failed", { status: 502, headers: fresh });
  }
};

export const config: Config = { path: ["/api/tour-art", "/api/tour-art/:tag/:key"], method: "GET" };
