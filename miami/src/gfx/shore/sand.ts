// The beaches as one smooth slope. In the map's own triangles the sand climbs in flat steps, so a strip of our own is laid
// over them along every beach; they stay underneath, a little lower, to fill the ends where a beach meets a wall.
import { type World } from '../../core/world.ts';
import { beachAt, type Ring } from './plan.ts';

const ACROSS = [0, 2.4, 5, 8, 11, 14],
  ALONG = 7;

export function smoothBeaches(world: World, rings: Ring[]) {
  const under = world.land.pos,
    pos: number[] = Array.from(under),
    index: number[] = Array.from(world.land.index);
  for (let i = 1; i < pos.length; i += 3) if (pos[i] > 0.001 && pos[i] < 1.24) pos[i] = Math.max(0, pos[i] - 0.4);
  for (const r of rings) {
    const n = r.kind.length;
    for (let i = 0; i < n; i++) {
      if (r.kind[i] !== 1) continue;
      let j = i;
      while (j + 1 < n && r.kind[j + 1] === 1) j++; // one beach, from corner i to corner j + 1
      const xs: number[] = [],
        zs: number[] = [];
      for (let k = i; k <= j; k++) {
        const l = Math.hypot(r.x[k + 1] - r.x[k], r.z[k + 1] - r.z[k]),
          parts = Math.max(1, Math.round(l / ALONG));
        for (let q = 0; q < parts; q++) {
          xs.push(r.x[k] + ((r.x[k + 1] - r.x[k]) * q) / parts);
          zs.push(r.z[k] + ((r.z[k + 1] - r.z[k]) * q) / parts);
        }
      }
      xs.push(r.x[j + 1]);
      zs.push(r.z[j + 1]);
      const first = pos.length / 3,
        m = xs.length,
        w = ACROSS.length;
      for (let k = 0; k < m; k++) {
        const a = Math.max(0, k - 2),
          b = Math.min(m - 1, k + 2),
          dx = xs[b] - xs[a],
          dz = zs[b] - zs[a],
          l = Math.hypot(dx, dz) || 1; // the way along, evened out over a few points
        for (const o of ACROSS) {
          const x = xs[k] - (dz / l) * r.side * o,
            z = zs[k] + (dx / l) * r.side * o;
          pos.push(x, o > 13 ? 1.24 : beachAt(o), z);
        }
      }
      for (let k = 0; k + 1 < m; k++)
        for (let q = 0; q + 1 < w; q++) {
          const a = first + k * w + q,
            b = a + w;
          if (r.side > 0) index.push(a, a + 1, b, b, a + 1, b + 1);
          else index.push(a, b, a + 1, b, b + 1, a + 1);
        }
      i = j;
    }
  }
  return { pos: new Float32Array(pos), index: new Uint32Array(index) };
}
