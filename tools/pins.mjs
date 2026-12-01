// Exports the pins Dustin has made on the site (GET /api/tour-art-pin, netlify/functions/tour-art-pin.mts) to
// netlify/lib/catalog/pins.json, for the tests and as a record of what was approved (tech.md §5.5). It only reads.
//   node tools/pins.mjs --from https://<site> [--out netlify/lib/catalog/pins.json]
// --from has no default, so nothing reaches a live site unless it is named on the command line.
import {writeFileSync, mkdirSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = join(ROOT, 'netlify/lib/catalog/pins.json');
const KEY = /^[a-z0-9-]{3,24}$/, TAG = /^[a-f0-9]{10}$/;

// Reads the pins from a site and writes them, sorted, so the file only changes when a pin does. Returns what it wrote.
export async function exportPins({from, out = OUT, fetch: get = fetch}) {
  if (!from) throw new Error('--from <site address> is required');
  const url = new URL('/api/tour-art-pin', from);
  const r = await get(url, {headers: {accept: 'application/json', ...(process.env.HS_PIN_TOKEN ? {'x-pin-token': process.env.HS_PIN_TOKEN} : {})}, signal: AbortSignal.timeout(20000)});
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  const got = await r.json();
  const pins = {}, rejects = {};
  for (const k of Object.keys(got?.pins || {}).sort()) if (KEY.test(k) && TAG.test(String(got.pins[k]))) pins[k] = String(got.pins[k]);
  for (const k of Object.keys(got?.rejects || {}).sort()) {
    const v = got.rejects[k];
    if (KEY.test(k) && v && TAG.test(String(v.tag))) rejects[k] = {tag: String(v.tag), note: String(v.note || '').slice(0, 300)};
  }
  const body = {pins, rejects};
  mkdirSync(dirname(out), {recursive: true});
  writeFileSync(out, JSON.stringify(body, null, 1) + '\n');
  return body;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  const from = arg('--from'), out = arg('--out');
  if (!from) { console.error('usage: node tools/pins.mjs --from https://<site> [--out <file>]'); process.exit(2); }
  exportPins({from, out: out ? resolve(out) : OUT})
    .then(b => console.log(`pins: ${Object.keys(b.pins).length} pinned, ${Object.keys(b.rejects).length} rejected, written to ${out || OUT}`))
    .catch(e => { console.error('pins:', e.message); process.exit(1); });
}
