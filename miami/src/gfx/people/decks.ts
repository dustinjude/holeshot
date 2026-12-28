// Where there are planks on a boat. The story says roughly where aboard somebody is; this finds the deck, the bench or the roof he is on, so that nobody stands in the air or in
// a seat, and finds everybody in a crowd a spot of his own. The heights are measured from the boats' own shapes: tools/people/decks.ts, to be run again when a boat has changed.
import { type Person } from '../../core/types.ts';
import grids from './decks.json' with { type: 'json' };

interface Grid {
  x: number; // the first spot
  z: number;
  step: number;
  wide: number; // spots along the boat
  h: number[][]; // at every spot the heights somebody can be at, in centimetres, the highest first
}
const DECKS = new Map<string, Grid>(
  Object.entries(grids).map(([name, g]) => [name, { ...g, h: g.h.split(',').map((c) => (c ? c.split('/').map(Number) : [])) }]),
);

/** The boat somebody is on, if its decks are known. A boat of the story may have a shape of its own, which goes by the name of its paint. */
const gridOf = (p: Person) => {
  const b = p.on as { kind?: string; paint?: string } | undefined;
  return b && (DECKS.get(b.paint ?? '') ?? DECKS.get(b.kind ?? ''));
};
const NOWHERE: number[] = [];
const at = (g: Grid, x: number, z: number) => {
  const i = Math.round((x - g.x) / g.step),
    j = Math.round((z - g.z) / g.step);
  return (i >= 0 && j >= 0 && i < g.wide && g.h[j * g.wide + i]) || NOWHERE;
};
/** The height nearest to `y` at a spot, NaN where there is none within reach. */
function height(g: Grid, x: number, z: number, y: number, reach: number) {
  let best = NaN,
    off = reach;
  for (const h of at(g, x, z)) {
    const d = Math.abs(h / 100 - y);
    if (d < off) (off = d), (best = h / 100);
  }
  return best;
}
/** How high the planks are under somebody aboard, or `y` itself where nothing is known. */
export function planks(p: Person, x: number, z: number, y: number, reach = 0.85) {
  const g = gridOf(p),
    h = g ? height(g, x, z, y, reach) : NaN;
  return h === h ? h : y;
}

/** How far below the seat of somebody aboard the planks are where his feet go, 0 if he sits on the planks themselves. */
export function drop(p: Person, x: number, z: number, y: number) {
  const g = gridOf(p),
    X = x + 0.5 * Math.cos(p.yaw),
    Z = z + 0.5 * Math.sin(p.yaw);
  if (!g) return 0.45;
  const h = height(g, X, Z, y - 0.45, 0.42);
  return h === h ? (y - h > 0.2 ? y - h : 0) : 0.45;
}

const ROOM = 0.52, // metres from one person's middle to the next in a crowd
  AROUND = Array.from({ length: 73 }, (_, i) => {
    const r = i ? 0.2 * Math.ceil(i / 12) : 0,
      a = (i * 2 * Math.PI) / 12 + r * 2;
    return [r * Math.cos(a), r * Math.sin(a), r];
  });
/** A spot near where somebody was put down, `far` metres off at most: level, on the deck and not on a bench or on the edge, and not where somebody else stands (`others`: their
 *  spots on the same boat). The story knows the boats only roughly, so its people come down to the planks rather than climb up on something. */
export function spot(p: Person, far: number, others: { x: number; z: number; y: number }[], out: { x: number; z: number }) {
  const g = gridOf(p);
  out.x = p.x;
  out.z = p.z;
  if (!g) return;
  let least = 1e9;
  for (const [dx, dz, r] of AROUND) {
    if (r > far || r >= least) break; // no spot further out can be better than what is found
    const x = p.x + dx,
      z = p.z + dz;
    for (const c of at(g, x, z)) {
      const y = c / 100,
        up = y - p.y;
      if (up > 0.85 || up < -0.85) continue;
      let cost = r + (up > 0 ? 3 * up : -up);
      for (let k = 0; k < 4; k++) {
        const h = height(g, x + (k < 2 ? k * 0.5 - 0.25 : 0), z + (k < 2 ? 0 : k * 0.5 - 1.25), y, 0.85);
        if (!(Math.abs(h - y) < 0.12)) cost += 0.6;
      }
      for (const o of others) {
        const d = Math.hypot(o.x - x, o.z - z);
        if (d < ROOM && Math.abs(o.y - y) < 1.2) cost += 6 * (ROOM - d);
      }
      if (cost < least) (least = cost), (out.x = x), (out.z = z);
    }
  }
}
