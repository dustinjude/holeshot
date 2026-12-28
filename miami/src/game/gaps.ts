// The gaps everybody on the bay knows: under the port bridge, under the marina's, and the eight holes in the causeway. Kesia races him to them, he gets away through them, and
// Linwood learns which. The post at each one wears the colour of whoever was first through it last (save.marks).
import { type Band } from '../core/types.ts';
import { type Bay } from './bay.ts';

/** A gap: the line across it from the posts on one side to what stands on the other, and the post that wears the colour. */
export interface Gap {
  key: string;
  name: string;
  a: [x: number, z: number];
  b: [x: number, z: number];
  /** The first posts stand this far out from that line, on both sides of it. That is where somebody is through first. */
  deep: number;
  /** Left out: only between these posts. The port bridge has many ways through, and under it is under it: so many metres to either side count as well. */
  wide?: number;
  post: { x: number; z: number; r: number };
}

// The holes in the causeway are counted from the west. Each has two posts on one side, six metres apart, and a wall on the other; the one that is painted faces the middle of
// the bay, but for the third, where a dock hides it from there.
const PIER = .45;
export const GAPS: Gap[] = [
  { key: 'port', name: 'Port bridge', a: [-884.27, -329.4], b: [-901.68, -280.99], deep: 8.5, wide: 95, post: { x: -876.23, z: -326.51, r: .9 } },
  { key: 'one', name: 'First gap', a: [-430.5, -864.7], b: [-418.3, -865.3], deep: 3, post: { x: -430.35, z: -861.7, r: PIER } },
  { key: 'two', name: 'Second gap', a: [-364.4, -868.25], b: [-376.8, -867.6], deep: 3, post: { x: -364.24, z: -865.25, r: PIER } },
  { key: 'three', name: 'Third gap', a: [-232.7, -875.15], b: [-219.8, -875.8], deep: 3, post: { x: -232.85, z: -878.15, r: PIER } },
  { key: 'four', name: 'Fourth gap', a: [-166.45, -878.55], b: [-154.4, -879.2], deep: 3, post: { x: -166.29, z: -875.55, r: PIER } },
  { key: 'five', name: 'Fifth gap', a: [-35.1, -885.4], b: [-22.7, -886], deep: 3, post: { x: -34.96, z: -882.4, r: PIER } },
  { key: 'six', name: 'Sixth gap', a: [31.05, -888.85], b: [18.5, -888.2], deep: 3, post: { x: 31.21, z: -885.85, r: PIER } },
  { key: 'seven', name: 'Seventh gap', a: [162, -895.65], b: [173.8, -896.3], deep: 3, post: { x: 162.16, z: -892.65, r: PIER } },
  { key: 'eight', name: 'Eighth gap', a: [320.45, -904], b: [331.8, -904.6], deep: 3, post: { x: 320.61, z: -901, r: PIER } },
  { key: 'marina', name: 'Marina bridge', a: [491.4, 166.27], b: [476.8, 171.3], deep: 0, post: { x: 491.4, z: 166.27, r: PIER } },
];
export const gapOf = (key: string) => GAPS.find(g => g.key === key) ?? null;

/** A gap as it lies before somebody who comes from (x, z): the middle of its line, which way leads through, and how much water there is to either side of that middle. */
export interface Before {
  x: number; z: number;
  /** Straight through. */
  tx: number; tz: number;
  /** Metres of water from the middle to each side. */
  half: number;
}
export function before(g: Gap, x: number, z: number): Before {
  const [ax, az] = g.a, [bx, bz] = g.b, l = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
  let tx = -(bz - az) / l, tz = (bx - ax) / l;
  if ((mx - x) * tx + (mz - z) * tz < 0) { tx = -tx; tz = -tz; }
  return { x: mx - tx * g.deep, z: mz - tz * g.deep, tx, tz, half: l / 2 - g.post.r };
}
/** How far through the step from (x0, z0) to (x1, z1) somebody passes the line, 0 to 1. -1 if they do not, or if they pass it outside the posts. */
export function through(q: Before, x0: number, z0: number, x1: number, z1: number, wide = q.half + .5) {
  const s0 = (x0 - q.x) * q.tx + (z0 - q.z) * q.tz, s1 = (x1 - q.x) * q.tx + (z1 - q.z) * q.tz;
  if (s0 >= 0 || s1 < 0) return -1;
  const u = -s0 / (s1 - s0), x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
  return Math.abs((z - q.z) * q.tx - (x - q.x) * q.tz) < wide ? u : -1;
}

// ---- the colours on the posts ----
/** The cyan of his ski and the yellow of hers, a little greener than on the skis: dull paint in the warm light here looks redder than theirs. */
const COLOURS: Record<string, string> = { you: '#14dfe0', kesia: '#ffe327' };
/** The colours that are on the posts now. On the slim posts the band ends below the arch, on the thick ones it sits at the height of a rider's eyes. */
export function bands(b: Bay): Band[] {
  return GAPS.filter(g => b.save.marks[g.key] in COLOURS).map(g => {
    const thick = g.post.r > .6;
    return { x: g.post.x, z: g.post.z, r: g.post.r, y: thick ? .95 : .42, h: thick ? 1.3 : .9, colour: COLOURS[b.save.marks[g.key]] };
  });
}
const mine = new WeakSet<Band>();
/** Puts them there: when the bay opens, when the week begins again, and whenever somebody has been first through a gap. Bands that somebody else has put up stay. */
export function paint(b: Bay) {
  const l = b.sim.bands;
  for (let i = l.length - 1; i >= 0; i--) if (mine.has(l[i])) l.splice(i, 1);
  for (const q of bands(b)) { mine.add(q); l.push(q); }
}
