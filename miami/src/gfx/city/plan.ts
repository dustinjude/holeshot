// Decides what every building is: which blocks belong together, what kind of facade each part gets, its colours, its real outline
// (rounded corners, set-backs) and how its floors and bays are laid out. Nothing is drawn here; facade.ts, slabs.ts and tops.ts build from it.
import { rng } from '../../core/types.ts';
import { type World } from '../../core/world.ts';

/** The kinds of facade. The numbers are the rows of STYLE in facade.ts. */
export const HOUSE = 0,
  RIBBON = 1,
  STACK = 2,
  GLASS = 3,
  STRIP = 4,
  FINS = 5,
  DECO = 6,
  PARK = 7,
  SHED = 8,
  RAW = 9,
  LOUVRE = 10,
  GRID = 11;
/** Metres: the width of one cell of the pattern, and a usual floor height, for each kind. */
export const CELL_W = [3.4, 11, 8.2, 6, 7.5, 3.2, 3.9, 8, 6, 7, 3, 4.2],
  FLOOR_H = [3.1, 3.25, 3.2, 3.95, 3.7, 3.4, 3.15, 3, 6, 3.4, 2, 3.2];
/** How far balconies stand out, for the kinds that have them. */
export const DEEP = [0, 1.7, 1.5, 0, 0, 0, 0.6, 0, 0, 0.5, 0, 0];

export type RGB = [number, number, number];
/** A closed outline, going round with the outside on its left as seen from above with z down. Normals are smooth inside a chain. */
export interface Ring {
  x: number[];
  z: number[];
}
/** One stretch of wall without a sharp corner. `u` counts cells of the pattern along it. */
export interface Chain {
  x: number[];
  z: number[];
  nx: number[];
  nz: number[];
  u: number[];
  cells: number;
  closed: boolean;
  seen: boolean[];
}
export interface Tier {
  ring: Ring;
  chains: Chain[];
  y0: number;
  y1: number;
  style: number;
  start: number;
  floor: number;
  floors: number; // where the first ordinary floor begins, how high one is, how many
  wall: RGB;
  glass: number;
  rail: number;
  seed: number;
  cellW: number;
  slabs: boolean;
  led: number;
  ground: boolean;
  area: number;
}
export interface Building {
  tiers: Tier[];
  x: number;
  z: number;
  r: number;
  top: number;
  shore: number;
  seed: number;
  beach: boolean;
  low: boolean;
  raw: boolean;
  front: boolean;
}

export const GROUND = 1.2;
const WHITES: RGB[] = [
  [0.84, 0.84, 0.82],
  [0.82, 0.8, 0.75],
  [0.86, 0.86, 0.85],
  [0.74, 0.75, 0.75],
  [0.78, 0.72, 0.62],
  [0.8, 0.81, 0.82]
];
const ODD: RGB[] = [
  [0.63, 0.7, 0.74],
  [0.72, 0.56, 0.45],
  [0.42, 0.4, 0.39],
  [0.7, 0.62, 0.5],
  [0.55, 0.58, 0.6]
];
const PASTEL: RGB[] = [
  [0.68, 0.81, 0.74],
  [0.85, 0.67, 0.64],
  [0.86, 0.8, 0.6],
  [0.62, 0.76, 0.82],
  [0.86, 0.85, 0.82],
  [0.86, 0.71, 0.57],
  [0.76, 0.7, 0.8],
  [0.85, 0.83, 0.77]
];
const PLAIN: RGB[] = [
  [0.78, 0.74, 0.67],
  [0.8, 0.78, 0.74],
  [0.74, 0.64, 0.52],
  [0.7, 0.7, 0.68],
  [0.8, 0.7, 0.6],
  [0.68, 0.72, 0.72]
];

export const areaOf = (r: Ring) => {
  let a = 0;
  for (let i = 0, n = r.x.length; i < n; i++) {
    const j = (i + 1) % n;
    a += r.x[i] * r.z[j] - r.x[j] * r.z[i];
  }
  return a / 2;
};
export const inside = (r: Ring, x: number, z: number) => {
  let c = false;
  for (let i = 0, n = r.x.length, j = n - 1; i < n; j = i++)
    if (r.z[i] > z !== r.z[j] > z && x < ((r.x[j] - r.x[i]) * (z - r.z[i])) / (r.z[j] - r.z[i]) + r.x[i]) c = !c;
  return c;
};
export const middle = (r: Ring): [number, number] => {
  let a = 0,
    x = 0,
    z = 0;
  const n = r.x.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      k = r.x[i] * r.z[j] - r.x[j] * r.z[i];
    a += k;
    x += (r.x[i] + r.x[j]) * k;
    z += (r.z[i] + r.z[j]) * k;
  }
  return Math.abs(a) > 1e-3 ? [x / a / 3, z / a / 3] : [r.x[0], r.z[0]];
};
/** Drops corners that are no corners and very short edges, so that bays and rounding have something to stand on. */
function clean(r: Ring): Ring {
  let x = r.x.slice(),
    z = r.z.slice();
  for (let go = true; go && x.length > 4;) {
    go = false;
    for (let i = 0; i < x.length && x.length > 4; i++) {
      const n = x.length,
        p = (i + n - 1) % n,
        q = (i + 1) % n,
        ax = x[i] - x[p],
        az = z[i] - z[p],
        bx = x[q] - x[i],
        bz = z[q] - z[i],
        la = Math.hypot(ax, az),
        lb = Math.hypot(bx, bz);
      if (la < 0.35 || Math.abs(ax * bz - az * bx) < 0.02 * la * lb) {
        x.splice(i, 1);
        z.splice(i, 1);
        go = true;
      }
    }
  }
  return { x, z };
}
/** Rounds the corners that have room for it. */
export function rounded(r: Ring, rad: number, steps = rad > 4.5 ? 4 : 3): Ring {
  const x: number[] = [],
    z: number[] = [],
    n = r.x.length;
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n,
      q = (i + 1) % n,
      ax = r.x[p] - r.x[i],
      az = r.z[p] - r.z[i],
      bx = r.x[q] - r.x[i],
      bz = r.z[q] - r.z[i],
      la = Math.hypot(ax, az),
      lb = Math.hypot(bx, bz);
    const turn = Math.acos(Math.max(-1, Math.min(1, -(ax * bx + az * bz) / la / lb))),
      out = ax * bz - az * bx < 0,
      cut = rad * Math.tan(turn / 2);
    if (turn < 0.7 || turn > 2.2 || !out || cut > Math.min(la, lb) * 0.44) {
      x.push(r.x[i]);
      z.push(r.z[i]);
      continue;
    }
    const sx = r.x[i] + (ax / la) * cut,
      sz = r.z[i] + (az / la) * cut,
      ex = r.x[i] + (bx / lb) * cut,
      ez = r.z[i] + (bz / lb) * cut;
    for (let k = 0; k <= steps; k++) {
      // a smooth bend between the two ends, close to a true arc
      const t = k / steps,
        w = 1 / Math.cos(turn / 2),
        a = (1 - t) * (1 - t),
        b = (2 * t * (1 - t)) / w,
        c = t * t,
        s = a + b + c;
      x.push((a * sx + b * r.x[i] + c * ex) / s);
      z.push((a * sz + b * r.z[i] + c * ez) / s);
    }
  }
  return { x, z };
}
/** Pulls an outline in (or out, when `d` is negative). Null when it would fold over itself. */
export function inset(r: Ring, d: number): Ring | null {
  const n = r.x.length,
    x: number[] = [],
    z: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n,
      q = (i + 1) % n;
    let ax = r.x[i] - r.x[p],
      az = r.z[i] - r.z[p],
      bx = r.x[q] - r.x[i],
      bz = r.z[q] - r.z[i];
    const la = Math.hypot(ax, az) || 1,
      lb = Math.hypot(bx, bz) || 1;
    ax /= la;
    az /= la;
    bx /= lb;
    bz /= lb;
    const mx = az + bz,
      mz = -(ax + bx),
      k = Math.max(0.35, 1 + ax * bx + az * bz);
    x.push(r.x[i] - (mx / k) * d);
    z.push(r.z[i] - (mz / k) * d);
  }
  const o = { x, z },
    a = areaOf(r),
    b = areaOf(o);
  if (d > 0 && (b < a * 0.2 || b > a)) return null;
  for (let i = 0; i < n; i++) {
    const q = (i + 1) % n;
    if ((x[q] - x[i]) * (r.x[q] - r.x[i]) + (z[q] - z[i]) * (r.z[q] - r.z[i]) < 0) return null;
  }
  return o;
}
/** Which way to push each corner so that an edge moves out by one metre. */
export function miters(c: { x: number[]; z: number[]; closed: boolean }): [number[], number[]] {
  const n = c.x.length,
    mx: number[] = [],
    mz: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = i ? i - 1 : c.closed ? n - 2 : 0,
      q = i < n - 1 ? i + 1 : c.closed ? 1 : n - 1;
    let ax = c.x[i] - c.x[p],
      az = c.z[i] - c.z[p],
      bx = c.x[q] - c.x[i],
      bz = c.z[q] - c.z[i];
    const la = Math.hypot(ax, az),
      lb = Math.hypot(bx, bz);
    if (la < 1e-4) {
      ax = bx / lb;
      az = bz / lb;
    } else {
      ax /= la;
      az /= la;
    }
    if (lb < 1e-4) {
      bx = ax;
      bz = az;
    } else {
      bx /= lb;
      bz /= lb;
    }
    const k = Math.max(0.6, 1 + ax * bx + az * bz);
    mx.push((az + bz) / k);
    mz.push(-(ax + bx) / k);
  }
  return [mx, mz];
}
/** Cuts an outline at its sharp corners and lays whole cells along each stretch. */
export function chainsOf(r: Ring, cw: number): Chain[] {
  const n = r.x.length,
    sharp: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n,
      q = (i + 1) % n,
      ax = r.x[i] - r.x[p],
      az = r.z[i] - r.z[p],
      bx = r.x[q] - r.x[i],
      bz = r.z[q] - r.z[i];
    if ((ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz) || 1) < 0.87) sharp.push(i);
  }
  const out: Chain[] = [],
    one = (a: number, b: number, closed: boolean) => {
      const c: Chain = { x: [], z: [], nx: [], nz: [], u: [], cells: 0, closed, seen: [] };
      let L = 0;
      for (let i = a; i <= b; i++) {
        const x = r.x[i % n],
          z = r.z[i % n];
        if (i > a) L += Math.hypot(x - c.x[c.x.length - 1], z - c.z[c.z.length - 1]);
        c.x.push(x);
        c.z.push(z);
        c.u.push(L);
      }
      c.cells = L < Math.min(2.2, cw * 0.5) ? 0 : Math.max(1, Math.round(L / cw));
      for (let i = 0; i < c.u.length; i++) c.u[i] *= Math.max(1, c.cells) / L;
      const [mx, mz] = miters(c);
      for (let i = 0; i < mx.length; i++) {
        const l = Math.hypot(mx[i], mz[i]) || 1;
        c.nx.push(mx[i] / l);
        c.nz.push(mz[i] / l);
      }
      out.push(c);
    };
  if (!sharp.length) one(0, n, true);
  else for (let k = 0; k < sharp.length; k++) one(sharp[k], k + 1 < sharp.length ? sharp[k + 1] : sharp[0] + n, false);
  return out;
}

/** Can this side of a building be seen from the water at all? Balconies are left off the sides that nobody can look at. */
export function seen(world: World, x0: number, z0: number, x1: number, z1: number) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    l = Math.hypot(x1 - x0, z1 - z0) || 1,
    a = Math.atan2(-(x1 - x0) / l, (z1 - z0) / l);
  for (const t of [0, -0.55, 0.55, -1.05, 1.05])
    for (const d of [40, 90, 160, 260, 400, 580, 780]) {
      const px = x + Math.cos(a + t) * d,
        pz = z + Math.sin(a + t) * d;
      if (Math.abs(px) < 2440 && Math.abs(pz) < 2290 && world.dist(px, pz) > 8) return true;
    }
  return false;
}
/** Fits whole floors between a ground floor and a parapet. */
function lay(t: Tier, seed: number, world: World) {
  const h = t.y1 - t.y0,
    tall = t.ground && h > 13 && t.style !== SHED && t.style !== RAW,
    lobby = tall ? (t.style === PARK ? 4.4 : 4.6 + ((seed * 7) % 1) * 2) : 0,
    top = t.style === RAW || t.style === LOUVRE ? 0 : Math.min(1.05, h * 0.12),
    fh = FLOOR_H[t.style] * (0.97 + 0.08 * ((seed * 13) % 1));
  t.start = t.y0 + lobby;
  t.floors = Math.max(1, Math.round((h - lobby - top) / fh));
  t.floor = (h - lobby - top) / t.floors;
  t.chains = chainsOf(t.ring, t.cellW);
  if (t.slabs)
    for (const c of t.chains) {
      for (let i = 1; i < c.x.length; i++) c.seen.push(seen(world, c.x[i - 1], c.z[i - 1], c.x[i], c.z[i]));
      if (t.style === STACK) c.seen.fill(c.seen.some(v => v));
    }
}

export function plan(world: World): Building[] {
  const b = world.blocks,
    rings: Ring[] = [],
    parent = new Int32Array(b.n).fill(-1);
  for (let i = 0; i < b.n; i++) {
    const r: Ring = { x: [], z: [] };
    for (let q = b.start[i]; q < b.start[i + 1]; q++) {
      r.x.push(b.xz[2 * q]);
      r.z.push(b.xz[2 * q + 1]);
    }
    rings.push(clean(r));
  }
  const holds = (j: number, i: number, m: [number, number]) =>
    j !== i &&
    Math.abs(b.top[j] - b.base[i]) < 0.2 &&
    Math.abs(rings[j].x[0] - m[0]) < 160 &&
    Math.abs(rings[j].z[0] - m[1]) < 160 &&
    inside(rings[j], m[0], m[1]);
  for (let i = 0; i < b.n; i++)
    if (b.base[i] > 0) {
      // the part below is nearly always just before it in the file
      const m = middle(rings[i]);
      let p = -1;
      for (let j = i - 1; j >= Math.max(0, i - 14) && p < 0; j--) if (holds(j, i, m)) p = j;
      for (let j = 0; j < b.n && p < 0; j++) if (holds(j, i, m)) p = j;
      parent[i] = p;
    }
  const kids = new Map<number, number[]>(),
    rootOf = (i: number) => {
      let k = 0;
      while (parent[i] >= 0 && k++ < 12) i = parent[i];
      return i;
    };
  for (let i = 0; i < b.n; i++) {
    const r = rootOf(i);
    const k = kids.get(r);
    k ? k.push(i) : kids.set(r, [i]);
  }

  const out: Building[] = [];
  let raws = 0;
  for (const [root, all] of kids) {
    const [x, z] = middle(rings[root]);
    if (Math.hypot(x + 1550, z + 354) < 40 && b.top[root] === 40) continue; // the arena is built by hand in arena.ts
    const island = x > -1130 && x < 640 && z < 520 && z > -60 + (x + 1130) * 0.2 && !(z < 90 && x > -420);
    if (island && b.top[root] < 5) continue; // small huts where the containers stand
    const R = rng(root * 7919 + 17),
      top = Math.max(...all.map(i => b.top[i])),
      shore = -world.dist(x, z),
      beach = x > 560,
      kind = b.kind[root] || (all.map(i => b.kind[i]).find(k => k) ?? 0),
      port = x > -1130 && x < 640 && z > -80 && z < 520 && !beach;
    let r = 0;
    for (let k = 0; k < rings[root].x.length; k++) r = Math.max(r, Math.hypot(rings[root].x[k] - x, rings[root].z[k] - z));
    const a0 = areaOf(rings[root]),
      roll = R(),
      roll2 = R(),
      ocean = beach && x > 1050;
    let style: number,
      raw = false;
    if (top >= 35) {
      if (kind === 3) style = roll < 0.62 ? GLASS : roll < 0.85 ? STRIP : FINS;
      else if (kind === 2) style = top < 48 && beach ? DECO : roll < 0.45 ? RIBBON : roll < 0.7 ? GRID : FINS;
      else if (beach) style = top < 45 && roll < 0.35 ? DECO : roll < 0.62 ? RIBBON : roll < 0.89 ? STACK : roll < 0.95 ? GRID : FINS;
      else if (z < -800)
        style = roll < 0.58 ? RIBBON : roll < 0.76 ? STACK : roll < 0.88 ? GRID : GLASS; // the north end is all homes
      else style = roll < 0.44 ? RIBBON : roll < 0.59 ? STACK : roll < 0.79 ? GLASS : roll < 0.835 ? FINS : roll < 0.92 ? GRID : STRIP;
      if (kind === 1 && (style === GLASS || style === STRIP)) style = RIBBON;
      if (kind !== 3 && !beach && top > 75 && top < 190 && shore < 210 && a0 > 350 && roll2 > 0.85 && raws < 5 && all.length < 4) {
        raw = true;
        raws++;
        style = RAW;
      }
    } else if (kind === 5) style = PARK;
    else if (kind === 4 || (port && a0 > 200) || (!beach && a0 > 1100 && top < 13 && shore > 130)) style = SHED;
    else if (top >= 11)
      style = beach
        ? roll < (ocean ? 0.8 : 0.6)
          ? DECO
          : roll < 0.85
            ? STACK
            : GRID
        : kind === 3
          ? roll < 0.5
            ? STRIP
            : GLASS
          : roll < 0.35
            ? DECO
            : roll < 0.6
              ? STACK
              : roll < 0.8
                ? STRIP
                : GRID;
    else style = HOUSE;
    const pick = (l: RGB[]) => l[Math.floor(R() * l.length) % l.length];
    let wall =
      style === DECO
        ? pick(PASTEL)
        : style === HOUSE || style === SHED
          ? pick(PLAIN)
          : style === RAW
            ? ([0.52, 0.51, 0.49] as RGB)
            : R() < (style === STRIP ? 0.5 : 0.13)
              ? pick(ODD)
              : pick(WHITES);
    if (style === GLASS) wall = R() < 0.6 ? [0.3, 0.32, 0.34] : [0.6, 0.62, 0.63];
    if (style === SHED)
      wall = pick([
        [0.72, 0.73, 0.72],
        [0.62, 0.66, 0.68],
        [0.75, 0.7, 0.6],
        [0.8, 0.8, 0.78]
      ]);
    if (beach && top < 62 && (style === STACK || style === RIBBON || style === GRID) && R() < 0.55) {
      const p = pick(PASTEL);
      wall = [p[0] * 0.6 + 0.34, p[1] * 0.6 + 0.34, p[2] * 0.6 + 0.33];
    }
    const k = 0.95 + R() * 0.07;
    wall = [wall[0] * k, wall[1] * k, wall[2] * k];
    const glass = Math.floor(R() * 4),
      soft = style === RIBBON ? R() < 0.5 : style === DECO ? R() < 0.6 : style === GLASS ? R() < 0.25 : false,
      rad = style === DECO ? 2.2 + R() * 2 : 2.5 + R() * 5,
      rail = style === STACK ? (R() < 0.4 ? 3 : R() < 0.5 ? 2 : 1) : style === RIBBON ? (R() < 0.16 ? 2 : 1) : 0,
      ledRoll = R(),
      led = top > 60 && ledRoll < 0.2 ? 1 + (Math.floor(ledRoll * 5 * 5) % 5) : 0;
    const B: Building = { tiers: [], x, z, r, top: top + GROUND, shore, seed: R(), beach, low: top < 10 && a0 < 900, raw, front: shore < 175 };
    for (const i of all) {
      const base = b.base[i] > 0 && parent[i] >= 0,
        up = all.some(j => parent[j] === i),
        foot = !base && up && top > b.top[i] * 1.7 && b.top[i] < 48;
      let ring = rings[i],
        s = style;
      const area = areaOf(ring);
      if (area < 8 || ring.x.length < 3) continue;
      if (foot && !raw && area > 500) s = b.top[i] < 34 && R() < 0.72 ? PARK : style; // a tall building's wide foot is mostly its garage
      if (base && !up && b.top[i] - b.base[i] < 9 && top > 40) s = LOUVRE; // the little box on top holds the machines
      if (s === GRID && area < 120) s = LOUVRE;
      if (soft && s !== LOUVRE && s !== PARK) ring = rounded(ring, rad);
      const T = (rg: Ring, y0: number, y1: number, st: number): Tier => {
        const t: Tier = {
          ring: rg,
          chains: [],
          y0,
          y1,
          style: st,
          start: y0,
          floor: 3,
          floors: 1,
          wall: st === PARK && s !== style ? [0.72, 0.71, 0.68] : wall,
          glass,
          rail,
          seed: (B.seed * 91 + i * 0.618) % 1,
          cellW: CELL_W[st],
          slabs: (st === RIBBON || st === STACK || (st === DECO && b.top[root] < 60)) && B.front && y1 - y0 > 7,
          led,
          ground: y0 < 2,
          area: areaOf(rg)
        };
        lay(t, t.seed, world);
        return t;
      };
      const y0 = GROUND + (base ? b.base[i] : -0.2),
        y1 = GROUND + b.top[i],
        h = y1 - y0; // plain tall boxes get one or two steps near the top, the way most of them are built
      if (!up && !raw && h > 45 && area > 260 && s !== LOUVRE && R() < 0.62) {
        const lose = 5 + R() * Math.min(16, h * 0.1),
          in1 = inset(ring, 1.8 + R() * 2.2),
          two = in1 && h > 90 && R() < 0.45 ? inset(in1, 1.8 + R() * 1.5) : null;
        if (in1) {
          const m = y1 - lose;
          B.tiers.push(T(ring, y0, m, s));
          if (two) {
            const m2 = m + lose * 0.55;
            B.tiers.push(T(in1, m, m2, s), T(two, m2, y1, s));
          } else B.tiers.push(T(in1, m, y1, R() < 0.3 ? LOUVRE : s));
          continue;
        }
      }
      B.tiers.push(T(ring, y0, y1, s));
    }
    if (B.tiers.length) out.push(B);
  }
  return out;
}
