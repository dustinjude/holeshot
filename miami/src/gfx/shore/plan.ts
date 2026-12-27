// What the pieces of the shore share while they are being built: the map, where to put triangles, copies and lamps, and the shoreline cut into rings with a known land side.
import { type Cells, type Kit } from './kit.ts';
import { type Still } from './props.ts';
import { type Lamps } from './lamps.ts';
import { type Ids } from './shapes.ts';
import { type World } from '../../core/world.ts';

/** A closed (or cut) line of shore. Point i to point i + 1 is an edge of kind `kind[i]`; `side` times the left-hand normal points inland. */
export interface Ring {
  x: number[];
  z: number[];
  kind: number[];
  closed: boolean;
  side: number;
  area: number;
}
export interface RoadPlan {
  w: number;
  main: number;
  p: [number, number][];
  b: [number, number, number][];
}
/** `far` is the roughest version of everything, one draw call, for the reflections. */
export interface Plan {
  world: World;
  solid: Cells;
  under: Cells;
  far: Kit;
  still: Still;
  lamps: Lamps;
  id: Ids;
  rings: Ring[];
  roads: RoadPlan[];
}

export const chance = (x: number, z: number, k = 0) => {
  const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
export function rings(world: World): Ring[] {
  const out: Ring[] = [];
  let r: Ring | null = null;
  const S = world.shore,
    end = () => {
      if (!r) return;
      const n = r.kind.length;
      r.closed = Math.hypot(r.x[n] - r.x[0], r.z[n] - r.z[0]) < 0.2;
      let a = 0;
      for (let i = 0; i < n; i++) a += r.x[i] * r.z[i + 1] - r.x[i + 1] * r.z[i];
      r.area = Math.abs(a / 2);
      out.push(r);
    };
  for (const e of S) {
    if (r && Math.hypot(r.x[r.x.length - 1] - e.x0, r.z[r.z.length - 1] - e.z0) < 0.2) {
      r.x.push(e.x1);
      r.z.push(e.z1);
      r.kind.push(e.kind);
    } else {
      end();
      r = { x: [e.x0, e.x1], z: [e.z0, e.z1], kind: [e.kind], closed: false, side: 1, area: 0 };
    }
  }
  end();
  for (const q of out) {
    let vote = 0;
    for (let i = 0; i < q.kind.length; i++) {
      const dx = q.x[i + 1] - q.x[i],
        dz = q.z[i + 1] - q.z[i],
        l = Math.hypot(dx, dz) || 1,
        mx = (q.x[i] + q.x[i + 1]) / 2,
        mz = (q.z[i] + q.z[i + 1]) / 2,
        a = world.dist(mx - (dz / l) * 4, mz + (dx / l) * 4),
        b = world.dist(mx + (dz / l) * 4, mz - (dx / l) * 4);
      vote += Math.max(-5, Math.min(5, b - a)) * l;
    }
    q.side = vote >= 0 ? 1 : -1;
  }
  return out;
}
/** How far a spot is from a line of points. */
export function lineGap(p: [number, number][], x: number, z: number) {
  let m = 1e9;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1],
      dx = p[i][0] - a,
      dz = p[i][1] - b,
      u = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
    m = Math.min(m, Math.hypot(x - a - dx * u, z - b - dz * u));
  }
  return m;
}
export const inside = (r: Ring, x: number, z: number) => {
  let c = false;
  for (let i = 0; i < r.kind.length; i++)
    if (r.z[i] > z !== r.z[i + 1] > z && x < r.x[i] + ((z - r.z[i]) / (r.z[i + 1] - r.z[i])) * (r.x[i + 1] - r.x[i])) c = !c;
  return c;
};
/** Height of the ground, the way tools/world.py makes it: a beach climbs over 13 m, everything else stands at 1.25. `d` is metres inland. */
export const beachAt = (d: number) => 1.25 * Math.min(1, Math.max(0, d / 13)) ** 1.25;
