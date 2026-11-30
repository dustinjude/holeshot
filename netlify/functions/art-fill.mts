import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { dailyCap, enabled, nextPhoto } from "../lib/art.mts";

const env = (key: string): string | undefined => (globalThis as any).Netlify?.env?.get(key) ?? process.env[key];

export default async (_request: Request, context: Context) => {
  if (!enabled(env) || !context.site.url) return;
  const store = getStore({ name: "art", consistency: "strong" });
  const key = await nextPhoto(store, Date.now(), dailyCap(env),true);
  if (!key) return;
  const url = new URL("/api/art-make", context.site.url);
  url.protocol = "https:";
  const result = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", origin: url.origin },
    body: JSON.stringify({ key }),
    signal: AbortSignal.timeout(5000),
  });
  if (result.status !== 202) console.warn("Photo library request was not queued", result.status);
};

export const config: Config = { schedule: "*/3 * * * *" };
