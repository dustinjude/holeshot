// Measures where somebody can stand or sit on the boats, from the boats' own shapes, so that feet land on the planks wherever the story puts a person down.
//   node --experimental-strip-types miami/tools/people/decks.ts        writes src/gfx/people/decks.json; run it again when tools/boats/boats.py has changed a boat
import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url),
  STEP: Record<string, number> = { tender: 0.25, console: 0.25, patrol: 0.25, grey: 0.25, tow: 0.25, pontoon: 0.3, cruiser: 0.3, fisher: 0.3, tour: 0.5, yacht: 0.6 },
  ROOM = 120; // centimetres free overhead, or nobody fits there even sitting down
const NOT = new Set([2, 3, 4, 11, 15, 17]); // glass, clear screens, rails, lamps: the material numbers of tools/boats/kit.py

globalThis.fetch = (async (u: string) => new Response(readFileSync(new URL('public/boats/' + String(u).split('boats/').pop(), ROOT)))) as typeof fetch;
const { loadBoats } = await import(new URL('src/gfx/boats/load.ts', ROOT).href),
  boats = await loadBoats(),
  out: Record<string, { x: number; z: number; step: number; wide: number; h: string }> = {};
for (const [kind, step] of Object.entries(STEP)) {
  const g = boats.get(kind + ':0');
  if (!g) {
    console.log('no boat called', kind);
    continue;
  }
  const P = g.attributes.position,
    C = g.attributes.aC,
    ix = g.index!;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!,
    wide = Math.floor((max.x - min.x) / step),
    deep = Math.floor((max.z - min.z) / step),
    x0 = (min.x + max.x - (wide - 1) * step) / 2,
    z0 = (min.z + max.z - (deep - 1) * step) / 2,
    cells: number[][] = Array.from({ length: wide * deep }, () => []);
  for (let t = 0; t < ix.count; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => ix.getX(t + k));
    if (NOT.has(C.getW(a) % 32)) continue;
    const ax = P.getX(a), ay = P.getY(a), az = P.getZ(a),
      ux = P.getX(b) - ax, uy = P.getY(b) - ay, uz = P.getZ(b) - az,
      vx = P.getX(c) - ax, vy = P.getY(c) - ay, vz = P.getZ(c) - az,
      up = uz * vx - ux * vz;
    if (Math.abs(up) < 0.8 * Math.hypot(uy * vz - uz * vy, up, ux * vy - uy * vx)) continue; // too steep to stand on
    for (let j = 0; j < deep; j++)
      for (let i = 0; i < wide; i++) {
        const x = x0 + i * step - ax,
          z = z0 + j * step - az,
          p = (uz * x - ux * z) / up,
          q = (vx * z - vz * x) / up;
        if (p < -1e-6 || q < -1e-6 || p + q > 1 + 1e-6) continue;
        const y = ay + q * uy + p * vy;
        if (y > 0.2 && y < 9) cells[j * wide + i].push(Math.round(y * 100));
      }
  }
  const h = cells.map((c) => c.sort((a, b) => b - a).filter((y, k) => k === 0 || c[k - 1] - y > ROOM).join('/'));
  out[kind] = { x: +x0.toFixed(3), z: +z0.toFixed(3), step, wide, h: h.join() };
}
writeFileSync(new URL('src/gfx/people/decks.json', ROOT), JSON.stringify(out));
console.log(Object.entries(out).map(([k, o]) => `${k} ${o.wide} x ${o.h.split(',').length / o.wide}, ${o.h.length} letters`).join('\n'));
