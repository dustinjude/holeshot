// Docks: boards on piles behind the houses and in the small basins, concrete fingers with power posts in the marinas, and boat lifts.
import { CONCRETE, PLANKS, WOOD, type Look } from './kit.ts';
import { chance, type Plan } from './plan.ts';
import { WARM } from './lamps.ts';
import { type World } from '../../core/world.ts';

/** Where the marinas are: their docks are concrete. */
const MARINAS: [number, number, number, number][] = [
  [690, 60, 1010, 440],
  [-1475, -265, -1330, -120],
  [-1175, -655, -1075, -510],
  [520, -1175, 630, -1045],
  [-1100, 1480, -880, 1640],
];
/** The four posts of each boat lift: x, z, radius. The picture stands them here, so whatever hulls run into can use the same list. */
export function liftsOf(world: World) {
  const out: { x: number; z: number; yaw: number }[] = [];
  for (const e of world.built.estates) {
    const d = world.dockOf(e);
    if (!d || e[7] < 9.5 || e[6] % 10 >= 6) continue;
    const c = Math.cos(e[2]),
      s = Math.sin(e[2]),
      side = e[6] % 2 ? 1 : -1,
      o = side * 3.35,
      x = d.x1 - c * 3.1 - s * o,
      z = d.z1 - s * 3.1 + c * o;
    if (world.dist(x, z) > 4 && world.open(x + -s * side * 1, z + c * side * 1, 2.1)) out.push({ x, z, yaw: e[2] });
  }
  return out;
}
export function buildDocks(P: Plan) {
  const { world, solid, still, lamps, id } = P;
  const dock = (x0: number, z0: number, x1: number, z1: number, w: number, top: number, hard: boolean, home: boolean, up: number) => {
    const l = Math.hypot(x1 - x0, z1 - z0);
    if (l < 0.5) return;
    const tx = (x1 - x0) / l,
      tz = (z1 - z0) / l,
      nx = -tz,
      nz = tx,
      hw = w / 2,
      k = solid.at((x0 + x1) / 2, (z0 + z1) / 2),
      h = chance(x0, z0),
      yaw = Math.atan2(tz, tx),
      y = top + up;
    const at = (s: number, o: number, yy: number) => [x0 + tx * s + nx * o, yy, z0 + tz * s + nz * o] as const,
      b = 0.42 + 0.34 * chance(x0, z1),
      grey = chance(z0, x1),
      deck: Look = hard
        ? { l: CONCRETE, c: [0.36, 0.35, 0.32], k: 1, p: 30 }
        : { l: WOOD, c: [0.5 * b, (0.42 + 0.06 * grey) * b, (0.31 + 0.13 * grey) * b], k: PLANKS },
      edge: Look = hard ? { l: CONCRETE, c: [0.42, 0.41, 0.385] } : { l: WOOD, c: [0.3 * b, 0.245 * b, 0.185 * b] };
    k.flat(at(0, -hw, y), at(l, -hw, y), at(l, hw, y), at(0, hw, y), [0, 1, 0], deck, 1, [
      [0, 0],
      [l, 0],
      [l, w],
      [0, w],
    ]);
    const lo = hard ? 0.55 : 0.24;
    for (const e of [-1, 1]) {
      k.flat(at(0, e * hw, y - lo), at(l, e * hw, y - lo), at(l, e * hw, y), at(0, e * hw, y), [nx * e, 0, nz * e], edge, 1, [
        [0, 0],
        [0, l * 0.5],
        [lo, l * 0.5],
        [lo, 0],
      ]);
      if (hard) {
        const q = hw + 0.045;
        k.flat(at(0, e * q, y - 0.2), at(l, e * q, y - 0.2), at(l, e * q, y - 0.05), at(0, e * q, y - 0.05), [nx * e, 0, nz * e], {
          l: CONCRETE,
          c: [0.58, 0.58, 0.55],
        });
      }
    }
    for (const [s, d] of [
      [0, -1],
      [l, 1],
    ])
      k.flat(at(s, -hw, y - lo), at(s, hw, y - lo), at(s, hw, y), at(s, -hw, y), [tx * d, 0, tz * d], edge);
    k.flat(at(0, -hw, y - lo), at(l, -hw, y - lo), at(l, hw, y - lo), at(0, hw, y - lo), [0, -1, 0], edge, 0.25);
    const wet = (x: number, z: number) => world.dist(x, z) > 0.1,
      step = hard ? 7.5 : 3.1,
      n = Math.max(1, Math.round(l / step)),
      shape = hard ? id.pale : h < 0.6 ? id.woodPile : id.flatPile;
    for (let i = 0; i <= n; i++) {
      const s = Math.min(l - 0.18, Math.max(0.18, (i / n) * l)),
        alt = i % 2 ? 1 : -1;
      for (const e of hard && l > 20 ? [alt] : [-1, 1]) {
        const [x, , z] = at(s, e * (hw + (hard ? 0.16 : -0.02)), 0),
          tall = hard ? 2.55 + 0.25 * chance(x, z) : (home ? 1.85 : 1.72) + 0.22 * chance(x, z) - (h > 0.6 && i % 2 ? 0.5 : 0);
        if (wet(x, z)) still.add(shape, x, 0, z, chance(x, z) * 6, 1, tall, 1);
      }
      const [bx, , bz] = at(s, 0, 0);
      if (!hard && wet(bx, bz)) still.add(id.bent, bx, y - 0.35, bz, yaw, 1, 1, w - 0.1);
      if (i < n) {
        const c = at(s + step * 0.5, alt * (hw - 0.14), 0);
        if (wet(c[0], c[2])) still.add(id.cleat, c[0], y, c[2], yaw);
      }
      if (hard && w < 6 && i % 2 === 0 && i < n) {
        const [px, , pz] = at(s + 1, -alt * (hw - 0.3), 0);
        if (wet(px, pz)) {
          still.add(id.power, px, y, pz, yaw);
          lamps.add(px, y + 1.05, pz, WARM, 3.2, 0.9, 4.5, 0.45);
        }
      }
      if (home && i === n) {
        for (const e of [-1, 1]) {
          const [px, , pz] = at(s - 0.3, e * (hw - 0.16), 0);
          lamps.add(px, y + 0.55, pz, WARM, 2.2, 0.7, e > 0 ? 4.5 : 0, 0.4);
          still.add(id.glowPost, px, y, pz, yaw, 1, 0.62, 1);
        }
      } else if (home && i && i % 2 === 0) {
        const [px, , pz] = at(s, hw - 0.16, 0);
        lamps.add(px, y + 0.55, pz, WARM, 1.6, 0.6, 3.5, 0.3);
        still.add(id.glowPost, px, y, pz, yaw, 1, 0.62, 1);
      }
    }
  };
  world.built.piers.forEach(p => {
    const [mx, mz] = p.p[p.p.length >> 1],
      hard = p.w > 6 || MARINAS.some(m => mx > m[0] && mz > m[1] && mx < m[2] && mz < m[3]);
    for (let i = 1; i < p.p.length; i++) {
      const [ax, az] = p.p[i - 1],
        [bx, bz] = p.p[i];
      if (world.dist(ax, az) < -9 && world.dist(bx, bz) < -9) continue;
      dock(ax, az, bx, bz, p.w, 1.1, hard, false, (i % 2) * -0.012);
    }
  });
  for (const e of world.built.estates) {
    const d = world.dockOf(e);
    if (d) dock(d.x0, d.z0, d.x1, d.z1, 2.2, 1.05, false, true, 0);
  }
  for (const l of liftsOf(world)) still.add(id.lift, l.x, 0, l.z, l.yaw);
}
