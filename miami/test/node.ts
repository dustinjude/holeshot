// Loads the game's world and water in Node, for the tests and the riding bots.
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { World } from '../src/core/world.ts';
import { Sea } from '../src/core/sea.ts';
const P = new URL('../public/', import.meta.url);
export async function load() {
  const read = async (n: string) => { const b = readFileSync(new URL('world/' + n, P)), u = n.endsWith('.bin') ? inflateRawSync(b) : b; return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer; };
  const world = await World.load(read); const sea = await Sea.load(readFileSync(new URL('sea.wasm', P)), world); return { world, sea };
}
let bad = 0; export const check = (name: string, ok: boolean, more: unknown = '') => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name, more); }; export const done = () => { console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0); };
