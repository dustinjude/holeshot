// The edge of the land: concrete seawalls with a cap, old coral stone, sheet piling along the river and the port, boulders on the causeways and the jetties.
import { CONCRETE, CORAL, PLANKS, ROCK, SHEET, WALL, PLAIN, type Kit, type Look, type RGB } from './kit.ts';
import { chance, inside, lineGap, type Plan, type Ring } from './plan.ts';
import { pack } from './props.ts';
import { COOL, WARM } from './lamps.ts';

export const TOP = 1.42;                                    // the top of a cap; the ground behind it is at 1.25
const cast = (c: RGB, p = 30): Look => ({ l: CONCRETE, c, k: WALL, p });
type Style = 'cast' | 'old' | 'white' | 'coral' | 'sheet' | 'quay' | 'rock' | 'jetty' | 'bank';

/** A wall between two spots. `m0`, `m1` point out over the water at each end, a little longer at a corner. */
function wall(k: Kit, x0: number, z0: number, x1: number, z1: number, m0: number[], m1: number[], nx: number, nz: number, s: number, style: Style) {
  const l = Math.hypot(x1 - x0, z1 - z0), face: Look = style === 'coral' ? { l: CORAL, c: [.4, .355, .28], k: PLAIN } : style === 'sheet' ? { l: CONCRETE, c: [.5, .5, .5], k: SHEET } : cast(style === 'white' ? [.5, .48, .43] : style === 'old' ? [.235, .21, .17] : style === 'quay' ? [.27, .26, .235] : [.33, .305, .26], style === 'quay' ? 60 : 30), cap = cast(style === 'white' ? [.56, .54, .5] : style === 'quay' ? [.3, .29, .27] : [.4, .375, .33], style === 'quay' ? 60 : 45);
  const lip = style === 'quay' ? .5 : .32, out = style === 'quay' ? .05 : .11, back = style === 'quay' ? 1.1 : .52;
  const row = (o: number, y: number, a: number, b: number, w: Look, v: number, ao: number) => [k.v(x0 + m0[0] * o, y, z0 + m0[1] * o, nx * a, b, nz * a, s, v, w, ao), k.v(x1 + m1[0] * o, y, z1 + m1[1] * o, nx * a, b, nz * a, s + l, v, w, ao)] as const;
  const strip = (o0: number, y0: number, o1: number, y1: number, a: number, b: number, w: Look, ao0 = 1, ao1 = 1, v0 = y0, v1 = y1) => { const p = row(o0, y0, a, b, w, v0, ao0), q = row(o1, y1, a, b, w, v1, ao1); k.quad(p[0], p[1], q[1], q[0]); };
  strip(0, -2.2, 0, .5, 1, 0, face, .7, 1); strip(0, .5, 0, TOP - lip, 1, 0, face, 1, .5); strip(0, TOP - lip, out, TOP - lip, 0, -1, cap, .4, .5, 0, out); strip(out, TOP - lip, out, TOP - .035, 1, 0, cap); strip(out, TOP - .035, out - .035, TOP, .7, .7, cap); strip(out - .035, TOP, -back, TOP, 0, 1, cap, 1, 1, 0, back); strip(-back, TOP, -back, 1.2, -1, 0, cap, 1, .6);
}
/** Rock heaped along the edge. Under the boulders lies a rough bank, which is all that is left of it far away. */
function bank(k: Kit, x0: number, z0: number, x1: number, z1: number, m0: number[], m1: number[], nx: number, nz: number, s: number, c: RGB) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 5)), w: Look = { l: ROCK, c }, P: [number, number][] = [[-1.1, 1.24], [.05, 1.12], [.5, .2], [1.5, -2]], id: number[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n; P.forEach(([o, y], j) => { const b = j && j < 3 ? (chance(x0 + l * u, z0, j) - .5) * .4 * (i && i < n ? 1 : 0) : 0, q = o + b; id.push(k.v(x0 + (x1 - x0) * u + (m0[0] * (1 - u) + m1[0] * u) * q, y + b * .5, z0 + (z1 - z0) * u + (m0[1] * (1 - u) + m1[1] * u) * q, nx, j ? .7 : 2, nz, s + l * u, j * 1.1, w, j === 1 ? .8 : 1)); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; k.quad(a + id[0], a + 1 + id[0], a + 5 + id[0], a + 4 + id[0]); }
}

export function buildWalls(P: Plan) {
  const { world, solid, still, lamps, id, roads } = P, big = roads.filter(r => r.main), est = world.built.estates, tally: Record<string, number> = {};
  const port = P.rings.filter(r => inside(r, 0, 200) && r.area < 2e6), homes = new Set<Ring>(); for (const e of est) for (const r of P.rings) if (!homes.has(r) && r.area < 2e5 && inside(r, e[0], e[1])) homes.add(r);
  const nearRoad = (x: number, z: number) => { for (const r of big) for (let i = 0; i < r.p.length; i++) if (Math.abs(r.p[i][0] - x) < 60 && Math.abs(r.p[i][1] - z) < 60) return lineGap(r.p.slice(Math.max(0, i - 8), i + 9), x, z); return 1e9; };
  const pier = world.solids.filter(s => s.kind === 'dock' || s.kind === 'post'); const clear = (x: number, z: number, r: number) => { for (const q of pier) { if (Math.abs(q.x0 - x) > 40 && Math.abs(q.x1 - x) > 40) continue; if (lineGap([[q.x0, q.z0], [q.x1 + .01, q.z1]], x, z) < q.r + r) return false; } return true; };
  const rockTint = (x: number, z: number, i: number, dark = 0) => { const b = .17 + .2 * chance(x, z, i) ** 1.4 - dark * .5; return pack([b * 1.04, b * .98, b * .87]); };
  for (const r of P.rings) {
    const n = r.kind.length, L: number[] = [], N: [number, number][] = []; for (let i = 0; i < n; i++) { const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], l = Math.hypot(dx, dz) || 1e-3; L.push(l); N.push([dz / l * r.side, -dx / l * r.side]); } // N points out over the water
    const corner = (i: number, j: number): number[] => { if (i < 0 || j >= n) { if (!r.closed) return N[Math.max(0, Math.min(n - 1, i < 0 ? j : i))]; i = (i + n) % n; j %= n; } const a = N[i], b = N[j], x = a[0] + b[0], z = a[1] + b[1], d = x * a[0] + z * a[1]; return d < .5 ? a : [x / d, z / d]; };
    const isPort = port.includes(r), home = homes.has(r), small = r.area < 16000 && !home; let s = 0, run = 0, runEnd = 0, st: Style = 'cast', nextLamp = 8, nextLadder = 30, nextRing = 50;
    for (let i = 0; i < n; i++) {
      const [ax, az, bx, bz] = [r.x[i], r.z[i], r.x[i + 1], r.z[i + 1]], l = L[i], [nx, nz] = N[i], tx = (bx - ax) / l, tz = (bz - az) / l, m0 = corner(i - 1, i), m1 = corner(i, i + 1), mx = (ax + bx) / 2, mz = (az + bz) / 2, kind = r.kind[i];
      if (kind === 1) { s += l; continue; }
      for (let a = 0; a < l - .01;) {
        const px = ax + tx * (a + .5), pz = az + tz * (a + .5); if (s + a >= runEnd) { run = s + a; runEnd = run + (home ? 18 + 16 * chance(px, pz) : 70 + 90 * chance(px, pz)); }
        const h = chance(Math.floor(run), r.area % 97, 1), jetty = px > 1195 && pz > 480 && pz < 900 && r.area > 0 && (world.dist(px - nx * 4, pz - nz * 4) > -3.2); const road = nearRoad(px, pz) < 27, river = px < -1430 && pz > 40 && pz < 420;
        st = kind === 2 ? 'bank' : jetty ? 'jetty' : isPort ? 'quay' : small || (road && !river) ? 'rock' : river ? (h < .62 ? 'sheet' : 'old') : home ? (h < .4 ? 'cast' : h < .66 ? 'white' : h < .82 ? 'coral' : 'old') : h < .62 ? 'cast' : h < .8 ? 'old' : h < .9 ? 'sheet' : 'coral';
        const b = Math.min(l, Math.max(a + 2, Math.min(runEnd - s, a + 60))), x0 = ax + tx * a, z0 = az + tz * a, x1 = ax + tx * b, z1 = az + tz * b, k = solid.at((x0 + x1) / 2, (z0 + z1) / 2), c0 = a < .01 ? m0 : N[i], c1 = b > l - .01 ? m1 : N[i]; tally[st] = (tally[st] ?? 0) + b - a;
        const yaw = Math.atan2(nz, nx); // the way out over the water
        if (st === 'rock' || st === 'jetty' || st === 'bank') {
          bank(k, x0, z0, x1, z1, c0, c1, nx, nz, s + a, st === 'bank' ? [.12, .1, .065] : [.17, .16, .14]); const gap = st === 'jetty' ? 1.15 : st === 'rock' ? 1.02 : 3.4;
          for (let q = a + .3; q < b; q += gap * (.75 + .5 * chance(q, s))) for (let j = 0; j < (st === 'bank' ? 1 : 2); j++) { const c = chance(q, s, j + 5), g = (st === 'jetty' ? .82 : .58) * (.75 + .6 * c), o = j ? -.42 - .3 * c : .3 + .25 * chance(q, s, j + 9), x = ax + tx * (q + j * .5) + nx * o, z = az + tz * (q + j * .5) + nz * o; if (world.dist(x + nx * 2, z + nz * 2) < .2 && st !== 'jetty') continue; still.add(id.rocks[Math.floor(chance(q, s, j + 2) * 4)], x, j ? 1 + .1 * c : .12 + .25 * c, z, c * 40, g, g * (.85 + .3 * chance(s, q)), g * 1.1, rockTint(x, z, j, st === 'bank' ? .1 : 0), (chance(s, q, 3) - .5) * 1.2); }
        } else {
          wall(k, x0, z0, x1, z1, c0, c1, nx, nz, s + a, st); const at = (q: number, o: number) => [ax + tx * q + nx * o, az + tz * q + nz * o] as const;
          if (st === 'old' || (st === 'cast' && h > .3)) for (let q = Math.ceil((s + a) / 3) * 3 - s; q < b; q += 3) { const [x, z] = at(q, .07); still.add(id.king, x, 0, z, yaw); } // concrete piles that hold the panels
          if (st === 'quay') { for (let q = Math.ceil((s + a) / 13) * 13 - s; q < b; q += 13) { const [x, z] = at(q, .02); still.add(id.fender, x, 0, z, yaw, 1.15, 1, 1.15); const [u, v] = at(q + 5, -.62); if (q + 5 < b) still.add(id.bollard, u, TOP, v, yaw); } const e: Look = { l: CONCRETE, c: [.62, .43, .03], k: PLAIN }, y = TOP + .012; k.flat([x0 - nx * .06, y, z0 - nz * .06], [x1 - nx * .06, y, z1 - nz * .06], [x1 - nx * .3, y, z1 - nz * .3], [x0 - nx * .3, y, z0 - nz * .3], [0, 1, 0], e); }
        } a = b;
      }
      // what stands along the top: found by the length of the ring so far, so it is spaced evenly round corners
      const spot = (o: number, q: number) => [ax + tx * q + nx * o, az + tz * q + nz * o] as const, wallish = st !== 'rock' && st !== 'jetty' && st !== 'bank', yaw = Math.atan2(nz, nx), town = !home && !isPort && wallish;
      while (nextLamp < s + l) { const q = nextLamp - s; if (q >= 0) { const [x, z] = spot(-2.7, q), g = world.ground(x, z);
        if (town && g && g !== 7 && g !== 5 && clear(x, z, 1)) { still.add(id.lamp, x, 1.25, z); lamps.add(x, 4.85, z, WARM, 9, 2.4, 9, .75); const [u, v] = spot(-2.9, q + 8); if (q + 8 < l && world.ground(u, v) !== 7) still.add(id.bench, u, 1.25, v, yaw - Math.PI / 2); if (chance(Math.floor(nextLamp / 170), r.area % 13) < .4) for (let e = 0; e < 24 && q + e + 4 <= l; e += 4) { const [m, o] = spot(-.3, q + e + 2); if (clear(m, o, 2)) still.add(id.rail, m, TOP, o, yaw - Math.PI / 2); } }
        else if (isPort && g === 6 && Math.floor(nextLamp / 24) % 3 === 0) { const [u, v] = spot(-14, q), t = solid.at(u, v); if (world.ground(u, v) === 6) { t.post(u, v, 1.2, 19, .22, .12, 6, { l: CONCRETE, c: [.4, .41, .42] }, 'none'); t.box(u, 19, v, 1.1, .12, .35, yaw, { l: CONCRETE, c: [.3, .3, .31] }); lamps.add(u, 18.8, v, COOL, 26, 5, 34, .7); } }
      } nextLamp += 24; }
      while (nextLadder < s + l) { const q = nextLadder - s; if (q >= 0 && wallish) { const [x, z] = spot(0, q); if (clear(x, z, 1.2)) still.add(id.ladder, x, 0, z, yaw); } nextLadder += home ? 34 + 20 * chance(s, i) : 85; }
      while (nextRing < s + l) { const q = nextRing - s; if (q >= 0 && town) { const [x, z] = spot(-.9, q); still.add(id.ring, x, 1.25, z, yaw); } nextRing += 130; }
      s += l; void mx; void mz;
    }
  }
  void PLANKS; return tally;
}
