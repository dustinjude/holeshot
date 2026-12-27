// Where things grow. Every plant is eight numbers: x, y, z, size, turn, a number of its own, stretch in height, and one more (how strongly a garden lamp lights it, or for
// a mound which leaves it has). The map's own trees come first, then gardens, avenues, bay fronts, the beach, and the wild shores.
import { rng } from '../../core/types.ts';
import { type World } from '../../core/world.ts';
import { type Shape } from './plants.ts';

export interface Spots { n: number; a: Float32Array; kind: Uint8Array; start: Uint32Array; order: Uint32Array; cell: number; w: number; h: number }
export const CELL = 40, LAND = 1.25;

/** The plots a house can stand on. A few at the ends of the islands already have one of the city's buildings on them, and those are left alone. */
export function openPlots(world: World) {
  const B = world.blocks;
  return world.built.estates.filter(e => {
    const c = Math.cos(e[2]), s = Math.sin(e[2]), mx = e[0] - c * 4, mz = e[1] - s * 4, h = e[3] / 2;
    for (let b = 0; b < B.n; b++) {
      const i0 = B.start[b], i1 = B.start[b + 1]; if (Math.abs(B.xz[2 * i0] - mx) > 120 || Math.abs(B.xz[2 * i0 + 1] - mz) > 120) continue; let inside = false;
      for (let i = i0, j = i1 - 1; i < i1; j = i++) {
        const x = B.xz[2 * i], z = B.xz[2 * i + 1], f = (x - e[0]) * c + (z - e[1]) * s, r = Math.abs((z - e[1]) * c - (x - e[0]) * s); if (f > -e[4] && f < 9 && r < h) return false; // a corner of the building is on the plot
        if (z > mz !== B.xz[2 * j + 1] > mz && mx < (B.xz[2 * j] - x) * (mz - z) / (B.xz[2 * j + 1] - z) + x) inside = !inside;
      }
      if (inside) return false; // the plot is in the middle of the building
    }
    return true;
  });
}

export function findSpots(world: World, shapes: Shape[]): Spots {
  const R = rng(4711), at = (n: string) => shapes.findIndex(s => s.name === n), A: number[] = [], K: number[] = [];
  const royal = at('royal0'), coco = at('coco0'), sabal = at('sabal0'), broad = at('broad0'), man = at('mangrove0'), mound = at('mound'), hedge = at('hedge');
  const G = (x: number, z: number) => world.ground(x, z), pick = (n: number) => Math.floor(R() * n), between = (a: number, b: number) => a + (b - a) * R();

  // What stands already, in squares of 4 m, so that no two trunks share a spot.
  const taken = new Map<number, number[]>(), key = (x: number, z: number) => Math.floor((x + 3000) / 4) * 4096 + Math.floor((z + 3000) / 4);
  const free = (x: number, z: number, r: number) => {
    const n = Math.ceil(r / 4); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = taken.get(key(x + 4 * i, z + 4 * j)); if (c) for (let k = 0; k < c.length; k += 2) if (Math.hypot(c[k] - x, c[k + 1] - z) < r) return false; }
    return true;
  };
  const take = (x: number, z: number) => { const k = key(x, z), c = taken.get(k); c ? c.push(x, z) : taken.set(k, [x, z]); };

  // The houses and what lies in front of them, as turned boxes: nothing grows through a wall, a pool or a dock.
  const land = openPlots(world), plots = land.map(e => ({ x: e[0], z: e[1], c: Math.cos(e[2]), s: Math.sin(e[2]), w: e[3] / 2, d: e[4] })), lots = new Map<number, number[]>();
  plots.forEach((p, i) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = Math.floor(p.x / 32 + a) * 4096 + Math.floor(p.z / 32 + b), g = lots.get(k); g ? g.push(i) : lots.set(k, [i]); } });
  const built = (x: number, z: number, m: number) => {
    const g = lots.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)); if (!g) return false;
    for (const i of g) { const p = plots[i], dx = x - p.x, dz = z - p.z, f = dx * p.c + dz * p.s, r = Math.abs(-dx * p.s + dz * p.c); if (r < p.w + m && f > -p.d - m && f < 9.5 + m) return true; if (r < 1.6 + m && f > 0) return true; }
    return false;
  };
  const solid = (x: number, z: number, m: number) => { for (const [a, b] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) { const g = G(x + a, z + b); if (g === 7 || g === 5 || (g === 0 && !a && !b)) return true; } return false; };

  const add = (k: number, x: number, z: number, size: number, turn = R() * 6.283, w = 0, y = LAND, tall = 1) => { A.push(x, y, z, size, turn, R(), tall, w); K.push(k); };
  /** Stands a tree if there is room. `lean` is the angle it leans toward. */
  const tree = (k: number, x: number, z: number, room: number, o: { lean?: number; up?: number; size?: number; clear?: number } = {}) => {
    const c = o.clear ?? 1.2; if (world.dist(x, z) > -c || solid(x, z, .9) || built(x, z, .8) || !free(x, z, room)) return false;
    const y = LAND - .06 - (G(x, z) === 4 ? .35 : 0); add(k, x, z, o.size ?? between(.84, 1.16), o.lean === undefined ? undefined : -o.lean + between(-.5, .5), o.up ?? 0, y); take(x, z); return true;
  };
  const palm = (p: [number, number, number]) => { const t = R() * (p[0] + p[1] + p[2]), b = t < p[0] ? royal : t < p[0] + p[1] ? coco : sabal; return b + pick(3); };
  /** Which way the water lies, from the slope of the distance to it. */
  const toWater = (x: number, z: number) => Math.atan2(world.dist(x, z + 6) - world.dist(x, z - 6), world.dist(x + 6, z) - world.dist(x - 6, z));

  // 1. Gardens on the private islands: tall palms at the corners of the house, leaning ones by the water, a shade tree behind, hedges between neighbours, colour at the wall.
  for (const e of land) {
    const [x, z, a, w, d] = e, c = Math.cos(a), s = Math.sin(a), P = (f: number, r: number): [number, number] => [x + c * f - s * r, z + s * f + c * r], h = w / 2, style = e[6];
    if (style % 3 !== 1) for (const r of [-1, 1]) tree(royal + pick(3), ...P(between(1.5, 3), r * (h + between(2, 2.6))), 2.4, { up: 1, size: between(.72, .95) });
    for (let k = 0; k < 4; k++) { const r = (k % 2 ? 1 : -1) * between(h * .55, h + 2.6), f = between(10.6, 12.6); tree((R() < .72 ? coco : sabal) + pick(3), ...P(f, r), 3, { lean: a, up: R() < .5 ? 1 : 0, size: between(.72, 1.02) }); }
    if (R() < .55) tree(broad + pick(2), ...P(-d - between(3.5, 6), between(-h, h)), 5, { size: between(.7, 1) });
    for (const r of [-1, 1]) {
      const R0 = r * (h + 2.7); for (let k = 0; k < 5; k++) { const [px, pz] = P(-1.5 + k * 2.75, R0); if (world.dist(px, pz) < -1.6 && !solid(px, pz, .5) && free(px, pz, .8)) { add(hedge, px, pz, 1, -a, 0, LAND - .05, .8 + ((style * 7 + (r > 0 ? 3 : 0)) % 10) * .07); } }
      if (R() < .75) { const f = between(11.2, 12.8), [px, pz] = P(f, r * (h + between(1.2, 2.6))); if (world.dist(px, pz) < -1.2 && !solid(px, pz, .3)) add(mound, px, pz, between(.9, 1.7), undefined, [2, 2, 0, 3, 1][pick(5)] + .5, LAND - .1, between(.8, 1.15)); }
      if (R() < .6) { const [px, pz] = P(between(.4, 1), r * between(h * .75, h + .4)); add(mound, px, pz, between(.7, 1.2), undefined, [2, 2, 2, 0, 1][pick(5)] + .5, LAND - .1, between(.9, 1.6)); }
    }
  }

  // 2. The trees that are on the map: parks and streets.
  for (const [x0, z0] of world.built.trees) {
    let x = x0, z = z0; for (let k = 0; k < 8 && solid(x, z, .9); k++) { x = x0 + between(-5, 5); z = z0 + between(-5, 5); }
    const east = x > 1000, shade = R() < (east ? .16 : .42); tree(shade ? broad + pick(2) : palm(east ? [1, 5, 3] : [4, 2, 3]), x, z, shade ? 5 : 2.6, { size: shade ? between(.65, 1) : undefined });
  }

  // 3. Everything the map only paints: a look at every other square of ground, with a set room round each tree for each kind of place.
  const isle = (x: number, z: number) => x > -1150 && x < 700 && z > -1180 && z < 100;
  for (let j = 2; j < world.h - 2; j += 2) for (let i = 2; i < world.w - 2; i += 2) {
    const x = -world.hx + (i + R()) * world.cell, z = -world.hz + (j + R()) * world.cell, g = G(x, z); if (g !== 2 && g !== 3 && g !== 4 && g !== 6 && g !== 1) continue; const d = -world.dist(x, z); if (d < 1.3 || d > 94) continue;
    const road = G(x + 5, z) === 5 || G(x - 5, z) === 5 || G(x, z + 5) === 5 || G(x, z - 5) === 5;
    if (g === 4) { if (x > 1000 && R() < .1 && (G(x - 7.5, z) !== 4 || G(x - 12, z) !== 4)) tree(R() < .8 ? coco + pick(3) : sabal + pick(3), x, z, 7, { lean: R() < .7 ? 0 : undefined, clear: 14 }); if (x > 1000 && R() < .5 && G(x - 5, z) !== 4 && G(x - 5, z) !== 0 && d > 12 && !solid(x, z, .3)) add(mound, x, z, between(1.1, 2.1), undefined, .5, LAND - .25, between(.7, 1)); continue; }
    if (g === 3) { if (d > 26 && R() < .4) tree(R() < .55 ? broad + pick(2) : palm([1, 1, 6]), x, z, 6.5); continue; } // the wild shore itself comes below
    if (isle(x, z) && g === 2) { if (road) { if (R() < .5) tree(royal + pick(3), x, z, 9.5, { up: .8, size: between(.9, 1.1) }); } else if (R() < .05) tree(R() < .5 ? broad + pick(2) : palm([1, 3, 3]), x, z, 8, { size: between(.75, 1) }); continue; }
    if (g === 2 || (g === 6 && d < 9)) { // bay fronts, causeways, parks: a loose line near the water, thinner behind it
      const front = d < 12; if (R() < (front ? .24 : g === 2 ? .06 : 0)) { const shade = R() < (front ? .1 : .45); tree(shade ? broad + pick(2) : palm(front ? [2, 6, 4] : [3, 2, 4]), x, z, front ? 6.5 : 11, { lean: front ? toWater(x, z) : undefined, size: shade ? between(.7, 1.05) : undefined, up: front && R() < .3 ? 1 : 0 }); }
      else if (front && R() < .05 && !solid(x, z, .6) && !built(x, z, 1)) add(mound, x, z, between(.8, 1.5), undefined, [0, 1, 3, 2][pick(4)] + .5, LAND - .1, between(.7, 1.1));
    }
  }

  // 4. Wild shores: mangroves shoulder to shoulder with their feet in the water, a taller row behind, and a third where there is room.
  const dark = (x: number, z: number, y: number, size: number, turn: number, tall: number) => { const q = Math.floor((x + 3000) / 2) * 8192 + Math.floor((z + 3000) / 2); if (wild.has(q)) return; wild.add(q); add(man + pick(2), x, z, size, turn, 0, y, tall); }, wild = new Set<number>();
  for (const e of world.shore) {
    if (e.kind !== 2) continue; const [nx, nz] = world.landSide(e), l = Math.hypot(e.x1 - e.x0, e.z1 - e.z0), turn = Math.atan2(-nx, -nz); if (l < .5) continue;
    for (const [off, step, y, lo, hi, p] of [[-1.3, 2.7, -.05, .8, 1.1, 1], [2.2, 3.3, .6, 1, 1.35, 1], [6.8, 4.6, .9, 1.15, 1.6, .9], [12, 7, 1, 1.2, 1.7, .7]]) {
      const n = Math.max(1, Math.round(l / step)); for (let k = 0; k < n; k++) { const u = (k + .5 + between(-.25, .25)) / n, o = off + between(-.7, .7), x = e.x0 + (e.x1 - e.x0) * u + nx * o, z = e.z0 + (e.z1 - e.z0) * u + nz * o, g = G(x, z); if (R() > p || g === 5 || g === 7) continue; if (off > 1 && world.dist(x, z) > -.8 * off + 1.5) continue; dark(x, z, y, between(lo, hi), turn + between(-.5, .5), between(.85, 1.2)); }
    }
  }

  // File them in squares of the map, so that each frame only looks at the ones close by.
  const n = K.length, w = Math.ceil(2 * world.hx / CELL) + 1, h = Math.ceil(2 * world.hz / CELL) + 1, sq = (i: number) => Math.min(h - 1, Math.max(0, Math.floor((A[8 * i + 2] + world.hz) / CELL))) * w + Math.min(w - 1, Math.max(0, Math.floor((A[8 * i] + world.hx) / CELL)));
  const start = new Uint32Array(w * h + 1), order = new Uint32Array(n); for (let i = 0; i < n; i++) start[sq(i) + 1]++; for (let i = 0; i < w * h; i++) start[i + 1] += start[i];
  const at_ = start.slice(); for (let i = 0; i < n; i++) order[at_[sq(i)]++] = i;
  return { n, a: Float32Array.from(A), kind: Uint8Array.from(K), start, order, cell: CELL, w, h };
}
