// The port: quay cranes along the south side, stacks of plain containers behind them, yard cranes, lamp masts.
import { rng } from '../../core/types.ts';
import { type World } from '../../core/world.ts';
import { Lamps, Lattice, Trim } from './trim.ts';
import { GROUND, type RGB } from './plan.ts';

const BLUE: RGB = [0.035, 0.13, 0.34],
  WHITE: RGB = [0.8, 0.81, 0.8],
  DARK: RGB = [0.1, 0.1, 0.11],
  RED: RGB = [40, 1.2, 0.8],
  LAMP: RGB = [15, 11, 6.4];
const BOXES: RGB[] = [
  [0.42, 0.07, 0.04],
  [0.05, 0.13, 0.3],
  [0.45, 0.19, 0.05],
  [0.06, 0.22, 0.16],
  [0.55, 0.55, 0.53],
  [0.3, 0.05, 0.06],
  [0.09, 0.25, 0.38],
  [0.36, 0.33, 0.27],
  [0.12, 0.12, 0.14],
  [0.55, 0.37, 0.06]
];
/** Where the south quay runs, from west to east: found on the map by walking down to the water. */
function quay(world: World) {
  const p: [number, number][] = [];
  for (let x = -430; x <= 560; x += 6) {
    let z = 200;
    while (z < 620 && world.dist(x, z) < 0) z += 1;
    p.push([x, z]);
  }
  return p;
}
/** One quay crane. `a` is the way its arm points, out over the water; `up` lifts the arm when nothing is being loaded. */
function quayCrane(t: Trim, lat: Lattice, lamps: Lamps, x: number, z: number, a: number, up: boolean, col: RGB, R: () => number) {
  const c = Math.cos(a),
    s = Math.sin(a),
    W = 17,
    DEEP = 20,
    H = 39,
    at = (d: number, y: number, q = 0): [number, number, number] => [x + c * d - s * q, GROUND + y, z + s * d + c * q]; // d: toward the water, q: along the quay
  for (const q of [-W / 2, W / 2]) {
    t.look(col).beam(at(0, 1.2, q), at(0, H + 13, q), 1.35, 1.7);
    t.beam(at(-DEEP, 1.2, q), at(-DEEP, H + 1, q), 1.35, 1.7);
    t.beam(at(-DEEP, 11.5, q), at(0, 11.5, q), 1.2, 1.6, false);
    t.beam(at(-DEEP, H, q), at(0, H, q), 1.2, 1.6, false);
    t.beam(at(-DEEP, 12, q), at(0, H - 0.5, q), 0.8, 0.8, false);
    t.beam(at(0, H + 13, q * 0.55), at(-DEEP, H + 1, q * 0.8), 0.6, 0.6, false);
    t.look(DARK).beam(at(-2.6, 0.75, q), at(2.6, 0.75, q), 1.1, 1.4);
    t.beam(at(-DEEP - 2.6, 0.75, q), at(-DEEP + 2.6, 0.75, q), 1.1, 1.4);
  }
  t.look(col);
  for (const d of [0, -DEEP]) {
    t.beam(at(d, 11.5, -W / 2), at(d, 11.5, W / 2), 1.3, 1.6, false);
    t.beam(at(d, H, -W / 2), at(d, H, W / 2), 1.2, 1.7, false);
  }
  t.beam(at(0, H + 13, -W / 2), at(0, H + 13, W / 2), 1.1, 1.2, false);
  const tip = up ? [15, 46] : [46, 0];
  for (const q of [-2.6, 2.6]) {
    t.look(col).beam(at(-DEEP - 15, H + 0.4, q), at(1.5, H + 0.4, q), 1, 2.1);
    t.beam(at(1.5, H + 0.4, q), at(1.5 + tip[0], H + 0.4 + tip[1], q), 0.95, 1.9);
    t.look(WHITE).beam(at(0, H + 13, q), at(1.5 + tip[0] * 0.9, H + 1.6 + tip[1] * 0.9, q), 0.3, 0.3, false);
    if (!up) t.beam(at(0, H + 13, q), at(1.5 + tip[0] * 0.45, H + 1.6, q), 0.3, 0.3, false);
  }
  t.beam(at(0, H + 13, 0), at(-DEEP - 13, H + 1.6, 0), 0.32, 0.32, false);
  for (let i = 0; i < 6; i++) {
    const u = (i + 0.5) / 6;
    t.look(col).beam(at(1.5 + tip[0] * u, H + 0.4 + tip[1] * u, -2.6), at(1.5 + tip[0] * u, H + 0.4 + tip[1] * u, 2.6), 0.5, 0.5, false);
  }
  t.look(WHITE, { ribs: true }).box(...(p => [p[0], p[2]] as [number, number])(at(-DEEP - 5, 0)), a, 11, 7, GROUND + H + 1.4, GROUND + H + 6.4, true);
  const d = up ? -8 : 8 + R() * 26,
    cab = at(d, 0, 0);
  t.look([0.7, 0.73, 0.74], { gloss: 0.5, glow: 0.5, led: 6 }).box(cab[0], cab[2], a, 3, 2.4, GROUND + H - 3.6, GROUND + H - 0.9, true);
  const drop = up ? 24 : 9 + R() * 16;
  t.look(DARK);
  for (const q of [-2, 2]) t.beam(at(d + 3, H - 0.6, q), at(d + 3, drop + 1, q), 0.14, 0.14, false);
  const box = BOXES[Math.floor(R() * BOXES.length)];
  t.look([0.7, 0.5, 0.05]).box(at(d + 3, 0)[0], at(d + 3, 0)[2], a + Math.PI / 2, 12, 2.2, GROUND + drop + 0.2, GROUND + drop + 1, true);
  if (!up) t.look(box, { ribs: true }).box(at(d + 3, 0)[0], at(d + 3, 0)[2], a + Math.PI / 2, 12.2, 2.44, GROUND + drop - 2.5, GROUND + drop + 0.2, true);
  lat.truss(at(-DEEP, 1, W / 2 + 1.4), at(-DEEP, H, W / 2 + 1.4), 1.5, [0.7, 0.7, 0.68]); // the stair tower
  const e = at(1.5 + tip[0], H + 2 + tip[1]);
  lamps.add(e[0], e[1] + 0.6, e[2], RED, 0.8, 0, 0.06);
  const m = at(0, H + 14.3);
  lamps.add(m[0], m[1], m[2], RED, 0.8, 0.25 + R() * 0.6, 0.08);
  for (const q of [-6, 6]) {
    const l = at(-1, H - 1.4, q);
    lamps.add(l[0], l[1], l[2], LAMP, 0.42);
    const k = at(tip[0] * 0.4 + 2, H - 0.9 + tip[1] * 0.4, q * 0.45);
    lamps.add(k[0], k[1], k[2], LAMP, 0.34);
  }
}
export function makePort(world: World, t: Trim, lat: Lattice, lamps: Lamps) {
  const R = rng(77),
    q = quay(world),
    at = (x: number) => {
      const i = Math.max(0, Math.min(q.length - 2, Math.floor((x + 430) / 6))),
        f = (x + 430) / 6 - i;
      return q[i][1] + (q[i + 1][1] - q[i][1]) * f;
    };
  // East of the island's tip the walk down to the water starts in the channel itself, so no crane may stand there: ships pass.
  const place = [-352, -262, -170, -112, -52, 42];
  place.forEach((x, i) => {
    const z = at(x),
      k = Math.atan2(at(x + 24) - at(x - 24), 48),
      a = k + Math.PI / 2;
    quayCrane(
      t,
      lat,
      lamps,
      x - Math.cos(a) * 4,
      z - Math.sin(a) * 4,
      a,
      i === 0 || i === 3 || i === 7 || i === 10,
      i === 8 || i === 9 || i === 4 ? WHITE : BLUE,
      R
    );
  });
  // Containers: rows along the quay, eight wide and up to five high, in blocks with lanes between. Only the sides that can be seen are built.
  const busy = (x: number, z: number) => {
    const b = world.blocks;
    for (let i = 0; i < b.n; i++) {
      const s = b.start[i],
        dx = b.xz[2 * s] - x,
        dz = b.xz[2 * s + 1] - z;
      if (Math.abs(dx) > 90 || Math.abs(dz) > 90 || b.top[i] < 5) continue;
      let x0 = 1e9,
        x1 = -1e9,
        z0 = 1e9,
        z1 = -1e9;
      for (let k = s; k < b.start[i + 1]; k++) {
        x0 = Math.min(x0, b.xz[2 * k]);
        x1 = Math.max(x1, b.xz[2 * k]);
        z0 = Math.min(z0, b.xz[2 * k + 1]);
        z1 = Math.max(z1, b.xz[2 * k + 1]);
      }
      if (x > x0 - 14 && x < x1 + 14 && z > z0 - 12 && z < z1 + 12) return true;
    }
    return false;
  };
  const LONG = 12.5,
    WIDE = 2.6,
    HIGH = 2.6;
  let boxes = 0;
  for (let row = 0; row < 4; row++)
    for (let x = -400; x < 500; x += 62) {
      if (R() < 0.1) continue;
      const mid = x + 25,
        k = Math.atan2(at(mid + 24) - at(mid - 24), 48),
        back = 38 + row * 34,
        cx = mid + Math.sin(k) * back,
        cz = at(mid) - Math.cos(k) * back,
        c = Math.cos(k),
        s = Math.sin(k);
      if (world.dist(cx, cz) > -26 || busy(cx, cz)) continue;
      const NX = 4,
        NZ = 8,
        tall = 2 + Math.floor(R() * 4),
        hs = Array.from({ length: NX * NZ }, () => (R() < 0.07 ? 0 : Math.max(1, Math.min(5, tall + Math.floor(R() * 2.4 - 0.9))))),
        hAt = (i: number, j: number) => (i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : hs[j * NX + i]);
      for (let j = 0; j < NZ; j++)
        for (let i = 0; i < NX; i++)
          for (let y = 0; y < hAt(i, j); y++) {
            const open = [hAt(i + 1, j) <= y, hAt(i - 1, j) <= y, hAt(i, j + 1) <= y, hAt(i, j - 1) <= y],
              topOpen = hAt(i, j) === y + 1;
            if (!topOpen && !open.some(v => v)) continue;
            const base = BOXES[Math.floor(R() * R() * BOXES.length * 1.4) % BOXES.length],
              w = 0.8 + R() * 0.4,
              col: RGB = [base[0] * w + 0.02, base[1] * w + 0.02, base[2] * w + 0.02];
            boxes++;
            const ox = (i - (NX - 1) / 2) * (LONG + 0.35),
              oz = (j - (NZ - 1) / 2) * (WIDE + 0.12),
              y0 = GROUND + y * HIGH + 0.1,
              y1 = y0 + HIGH - 0.06,
              P = (a: number, b: number, yy: number): [number, number, number] => [
                cx + c * (ox + (a * LONG) / 2) - s * (oz + (b * WIDE) / 2),
                yy,
                cz + s * (ox + (a * LONG) / 2) + c * (oz + (b * WIDE) / 2)
              ];
            t.look(col, { ribs: true, shade: 0.75 + 0.06 * y });
            if (open[0]) t.quad(P(1, 1, y0), P(1, -1, y0), P(1, -1, y1), P(1, 1, y1), [c, 0, s]);
            if (open[1]) t.quad(P(-1, -1, y0), P(-1, 1, y0), P(-1, 1, y1), P(-1, -1, y1), [-c, 0, -s]);
            if (open[2]) t.quad(P(-1, 1, y0), P(1, 1, y0), P(1, 1, y1), P(-1, 1, y1), [-s, 0, c]);
            if (open[3]) t.quad(P(1, -1, y0), P(-1, -1, y0), P(-1, -1, y1), P(1, -1, y1), [s, 0, -c]);
            if (topOpen) {
              t.look(col);
              t.quad(P(-1, 1, y1), P(1, 1, y1), P(1, -1, y1), P(-1, -1, y1), [0, 1, 0]);
            }
          }
      if (R() < 0.42) {
        const o = (R() - 0.5) * 26,
          hy = 19,
          wz = 14.5,
          G: RGB = [0.72, 0.5, 0.05],
          g = (d: number, y: number, e: number): [number, number, number] => [cx + c * (o + d) - s * e, GROUND + y, cz + s * (o + d) + c * e];
        for (const d of [-4, 4]) {
          t.look(G);
          for (const e of [-wz, wz]) t.beam(g(d, 0, e), g(d, hy, e), 0.8, 0.8, false);
          t.beam(g(d, hy, -wz - 1), g(d, hy, wz + 1), 0.9, 1.5);
        }
        for (const e of [-wz, wz]) t.beam(g(-4, 1, e), g(4, 1, e), 0.8, 1.1);
        t.look(WHITE, { glow: 0.3, led: 6 }).box(g(0, 0, 4)[0], g(0, 0, 4)[2], k, 4, 3.4, GROUND + hy - 0.4, GROUND + hy + 2, true);
        const l = g(4, hy - 1, 0);
        lamps.add(l[0], l[1], l[2], LAMP, 0.4);
      } // a yard crane astride the stack
    }
  for (let x = -380; x < 540; x += 74)
    for (const back of [24, 104]) {
      const k = Math.atan2(at(x + 24) - at(x - 24), 48),
        mx = x + Math.sin(k) * back,
        mz = at(x) - Math.cos(k) * back;
      if (world.dist(mx, mz) > -8) continue;
      t.look([0.6, 0.61, 0.61]).beam([mx, GROUND, mz], [mx, GROUND + 31, mz], 0.5, 0.5, false);
      t.beam([mx - 2.4, GROUND + 31, mz], [mx + 2.4, GROUND + 31, mz], 0.7, 0.8);
      for (const o of [-1.8, 1.8]) lamps.add(mx + o, GROUND + 30.6, mz, LAMP, 0.8);
    }
  return boxes;
}
