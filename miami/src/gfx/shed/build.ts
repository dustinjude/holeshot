// The shed behind his dock, as triangles: posts, boards, a tin roof, the bench, and everything on it and round it. No light and no page in here, so that tools/shed/bake.ts can
// build the very same thing in Node and work out how much sky and how much lamp every corner sees.
// Its own axes: x toward the water, y up from its floor, z to the right for somebody looking at the water. Metres.
import { CLOTH, CONCRETE, Kit, type Look, type P3, PLAIN, PLANKS, type RGB, SHINY, WOOD } from '../shore/kit.ts';

/** Where its floor lies on the map, and which way it is open. */
export const PLACE = { f: 12.75, r: -4.55, floor: 0.1 };
export const LAMP: P3 = [-0.42, 2.02, 0.2];
/** Patterns of its own: tin sheet, paint put on a wall with a brush, a light. */
export const TIN = 20,
  PAINT = 21,
  BULB = 22;
/** Parts that hang on the wall while they are not on the ski. Each is a run of triangles that can be left out. */
export interface Hung {
  key: string;
  from: number;
  count: number;
}
export interface Solid {
  lo: P3;
  hi: P3;
}
export interface Shed {
  kit: Kit;
  hung: Hung[];
  solids: Solid[];
  body: number;
}

const HX = 1.6,
  HZ = 2.8,
  BACK = 2.32,
  FRONT = 2.72; // half its depth and width, and how high the roof is behind and in front
const lk = (l: number, c: RGB, k = PLAIN, p = 0): Look => ({ l, c, k, p });
const BOARDS = lk(WOOD, [0.36, 0.235, 0.135], PLANKS),
  OUTSIDE = lk(WOOD, [0.5, 0.56, 0.53], PLANKS, 1),
  FRAME = lk(WOOD, [0.33, 0.22, 0.13]),
  BENCH = lk(WOOD, [0.4, 0.27, 0.15]),
  OLD = lk(WOOD, [0.27, 0.19, 0.12]),
  SLAB = lk(CONCRETE, [0.34, 0.325, 0.3]),
  ROOF = lk(CONCRETE, [0.44, 0.46, 0.47], TIN),
  STEEL = lk(CONCRETE, [0.33, 0.33, 0.33], SHINY, 95),
  DARK = lk(CONCRETE, [0.055, 0.055, 0.06], SHINY, 150),
  RUBBER = lk(CONCRETE, [0.035, 0.035, 0.037], CLOTH, 1),
  CREAM = lk(WOOD, [0.74, 0.68, 0.54], PAINT),
  RED = lk(CONCRETE, [0.4, 0.035, 0.025], SHINY, 85),
  WHITE = lk(CONCRETE, [0.72, 0.73, 0.72], SHINY, 120),
  BLUE = lk(CONCRETE, [0.035, 0.12, 0.27], SHINY, 120),
  HOSE = lk(CONCRETE, [0.05, 0.2, 0.09], SHINY, 130),
  COVER = lk(CONCRETE, [0.05, 0.09, 0.15], CLOTH, 1),
  STRAP = lk(CONCRETE, [0.5, 0.49, 0.45], CLOTH, 1),
  VEST = lk(CONCRETE, [0.55, 0.1, 0.02], CLOTH, 1),
  VEST2 = lk(CONCRETE, [0.03, 0.19, 0.3], CLOTH, 1),
  CARD = lk(CONCRETE, [0.4, 0.28, 0.16], CLOTH, 1),
  BRASS = lk(CONCRETE, [0.42, 0.29, 0.1], SHINY, 100),
  ENAMEL = lk(CONCRETE, [0.05, 0.13, 0.11], SHINY, 60),
  INSIDE = lk(CONCRETE, [0.8, 0.78, 0.72], CLOTH, 1),
  GLOW = lk(CONCRETE, [1, 0.74, 0.42], BULB, 255),
  YELLOW = lk(CONCRETE, [0.6, 0.36, 0.02], SHINY, 110);

export function buildShed(): Shed {
  const k = new Kit(),
    solids: Solid[] = [],
    hung: Hung[] = [];
  /** A piece of wood, with the grain along its longest side whichever way it lies. Letters in `skip` as in Kit.box. */
  const timber = (lo: P3, hi: P3, w: Look, skip: string) => {
    const size = [0, 1, 2].map(i => hi[i] - lo[i]),
      long = size.indexOf(Math.max(...size)),
      off = (lo[0] * 1.7 + lo[1] * 3.1 + lo[2] * 2.3 + 40) % 3;
    for (let a = 0; a < 3; a++)
      for (const s of [0, 1]) {
        if (skip.includes('bfdtlr'[2 * a + s])) continue;
        const grain = a === long ? (a + 1) % 3 : long,
          across = 3 - a - grain,
          at = (u: number, v: number): P3 => {
            const p = [0, 0, 0];
            p[a] = s ? hi[a] : lo[a];
            p[across] = u ? hi[across] : lo[across];
            p[grain] = v ? hi[grain] : lo[grain];
            return p as unknown as P3;
          };
        const n = [0, 0, 0];
        n[a] = s ? 1 : -1;
        k.flat(at(0, 0), at(1, 0), at(1, 1), at(0, 1), n as unknown as P3, w, 1, [
          [off, off],
          [off + size[across], off],
          [off + size[across], off + size[grain]],
          [off, off + size[grain]],
        ]);
      }
  };
  /** A box from corner to corner. Everything of some size also stops light. */
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: Look, skip = '', o: { top?: Look; open?: boolean } = {}) => {
    if (w.l === WOOD) timber([x0, y0, z0], [x1, y1, z1], w, skip);
    else k.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, w, skip, o.top);
    if (!o.open && Math.max(x1 - x0, y1 - y0, z1 - z0) > 0.12) solids.push({ lo: [x0, y0, z0], hi: [x1, y1, z1] });
  };
  /** A flat piece cut into squares, so that the light on it can change from place to place. `a` to `b` is laid along the picture's width, `a` to `d` along its grain. */
  const sheet = (a: P3, b: P3, d: P3, n: P3, w: Look, nu: number, nv: number, shift = 0) => {
    const lu = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      lv = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]),
      o = k.n;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = [0, 1, 2].map(q => a[q] + (b[q] - a[q]) * u + (d[q] - a[q]) * v);
        k.v(p[0], p[1], p[2], n[0], n[1], n[2], u * lu + shift, v * lv, w);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = o + j * (nu + 1) + i;
        k.quad(q, q + 1, q + nu + 2, q + nu + 1);
      }
  };
  /** Something round that lies or stands along an axis: rings of a radius each, at places along it. */
  const turned = (at: P3, axis: 'x' | 'y' | 'z', rings: [number, number][], sides: number, w: Look, caps = true, inward = false) => {
    const put = (l: number, r: number, a: number): P3 => {
      const c = r * Math.cos(a),
        s = r * Math.sin(a);
      return axis === 'x' ? [at[0] + l, at[1] + s, at[2] + c] : axis === 'y' ? [at[0] + c, at[1] + l, at[2] + s] : [at[0] + c, at[1] + s, at[2] + l];
    };
    const lean = (l: number, r: number, a: number): P3 => {
      const p = put(l, r, a);
      return [p[0] - at[0], p[1] - at[1], p[2] - at[2]];
    };
    for (let j = 0; j + 1 < rings.length; j++) {
      const [l0, r0] = rings[j],
        [l1, r1] = rings[j + 1],
        up = (r0 - r1) / (Math.hypot(l1 - l0, r1 - r0) || 1),
        out = (l1 - l0) / (Math.hypot(l1 - l0, r1 - r0) || 1),
        q = k.n,
        s = inward ? -1 : 1;
      for (let i = 0; i <= sides; i++)
        for (const [l, r] of [
          [l0, r0],
          [l1, r1],
        ]) {
          const a = (i / sides) * 2 * Math.PI,
            p = put(l, r, a),
            n = lean(up, out, a);
          k.v(...p, n[0] * s, n[1] * s, n[2] * s, a * Math.max(r0, r1), l, w);
        }
      for (let i = 0; i < sides; i++) k.quad(q + 2 * i, q + 2 * i + 2, q + 2 * i + 3, q + 2 * i + 1);
    }
    if (!caps) return;
    for (const [[l, r], d] of [
      [rings[0], -1],
      [rings[rings.length - 1], 1],
    ] as const) {
      if (r < 0.002) continue;
      const n = lean(d, 0, 0),
        c = k.v(...put(l, 0, 0), ...n, 0, 0, w),
        q = k.n;
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * 2 * Math.PI;
        k.v(...put(l, r, a), ...n, r * Math.cos(a), r * Math.sin(a), w);
      }
      for (let i = 0; i < sides; i++) k.face(c, q + i, q + i + 1);
    }
  };
  /** A round line through spots: a hose, a cord, a handle. */
  const cord = (p: P3[], r: number, w: Look, sides = 5) => {
    for (let i = 0; i + 1 < p.length; i++) k.bar(p[i], p[i + 1], r, w, sides);
  };
  const can = (x: number, y: number, z: number, r: number, h: number, w: Look, lid = STEEL) => {
    turned(
      [x, y, z],
      'y',
      [
        [0, r],
        [h, r],
      ],
      10,
      w,
      false,
    );
    turned(
      [x, y, z],
      'y',
      [
        [h - 0.006, r * 1.03],
        [h + 0.008, r * 1.03],
      ],
      10,
      lid,
    );
    solids.push({ lo: [x - r * 0.8, y, z - r * 0.8], hi: [x + r * 0.8, y + h, z + r * 0.8] });
  };

  // ---- the house ----
  // The slab stands a hand above the lawn and goes on down into it.
  sheet([-HX - 0.12, 0, -HZ - 0.12], [HX + 0.25, 0, -HZ - 0.12], [-HX - 0.12, 0, HZ + 0.12], [0, 1, 0], SLAB, 14, 20);
  k.box(0.065, -0.2, 0, HX + 0.185, 0.2, HZ + 0.12, 0, SLAB, 't');
  solids.push({ lo: [-HX - 0.12, -0.4, -HZ - 0.12], hi: [HX + 0.25, -0.001, HZ + 0.12] });
  const roofAt = (x: number) => BACK + ((FRONT - BACK) * (x + HX)) / (2 * HX),
    T = 0.03;
  // Boards stand upright, bare inside and painted once outside.
  sheet([-HX + T, 0, HZ], [-HX + T, 0, -HZ], [-HX + T, BACK, HZ], [1, 0, 0], BOARDS, 32, 13);
  sheet([-HX, -0.05, -HZ], [-HX, -0.05, HZ], [-HX, BACK, -HZ], [-1, 0, 0], OUTSIDE, 8, 4);
  solids.push({ lo: [-HX, 0, -HZ], hi: [-HX + T - 0.002, BACK, HZ] });
  /** A side wall from the back to `x1`, cut to the slope of the roof. */
  const side = (z: number, x1: number, into: number) => {
    for (const [zz, w, n, nu, nv] of [
      [z + into * T, BOARDS, into, 12, 8],
      [z, OUTSIDE, -into, 6, 4],
    ] as const) {
      const o = k.n;
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const x = -HX + ((x1 + HX) * i) / nu,
            y = (roofAt(x) * j) / nv;
          k.v(x, y, zz, 0, 0, n, x + 3, y, w);
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const q = o + j * (nu + 1) + i;
          k.quad(q, q + 1, q + nu + 2, q + nu + 1);
        }
    }
    const a = Math.min(z, z + into * T),
      b = Math.max(z, z + into * T);
    k.box(x1 + 0.02, roofAt(x1) / 2, (a + b) / 2, 0.02, roofAt(x1) / 2, 0.03, 0, FRAME, 'd');
    solids.push({ lo: [-HX, 0, a + 0.002], hi: [x1, BACK, b - 0.002] });
  };
  side(-HZ, HX - 0.1, 1);
  side(HZ, -0.35, -1);
  // The frame: posts in front, a beam over them, rafters, and one rail along the back wall that the tools hang from.
  for (const z of [-HZ + 0.06, HZ - 0.06]) {
    box(HX - 0.12, 0, z - 0.06, HX, FRONT - 0.2, z + 0.06, FRAME, 'td');
    const s = Math.sign(z);
    k.bar([HX - 0.06, FRONT - 0.75, z - s * 0.06], [HX - 0.06, FRONT - 0.18, z - s * 0.62], 0.04, FRAME);
  }
  box(HX - 0.13, FRONT - 0.2, -HZ - 0.02, HX + 0.01, FRONT - 0.03, HZ + 0.02, FRAME);
  for (let i = 0; i < 6; i++) {
    const z = -HZ + 0.08 + (i * (2 * HZ - 0.16)) / 5;
    const a: P3 = [-HX + 0.02, BACK - 0.06, z],
      b: P3 = [HX + 0.3, roofAt(HX + 0.3) - 0.06, z];
    k.bar(a, b, 0.055, FRAME);
  }
  for (const y of [0.62, 1.98]) box(-HX + T, y, -HZ + T, -HX + T + 0.045, y + 0.07, HZ - 0.05, FRAME, 'b', { open: true });
  // The roof: one slope of tin, longer than the walls all round.
  const x0 = -HX - 0.2,
    x1 = HX + 0.42,
    y0 = roofAt(x0),
    y1 = roofAt(x1),
    sl = (y1 - y0) / (x1 - x0),
    rz = HZ + 0.22;
  sheet([x0, y0 + 0.035, -rz], [x0, y0 + 0.035, rz], [x1, y1 + 0.035, -rz], [-sl, 1, 0], ROOF, 12, 8);
  sheet([x0, y0, -rz], [x0, y0, rz], [x1, y1, -rz], [sl, -1, 0], ROOF, 22, 14);
  for (let i = 0; i < 6; i++)
    solids.push({
      lo: [x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + 0.004, -rz],
      hi: [x0 + ((x1 - x0) * (i + 1)) / 6, y0 + ((y1 - y0) * (i + 1)) / 6 + 0.03, rz],
    });
  k.flat([x1, y1, -rz], [x1, y1, rz], [x1, y1 + 0.035, rz], [x1, y1 + 0.035, -rz], [1, 0, 0], ROOF);
  for (const z of [-rz, rz]) k.flat([x0, y0, z], [x1, y1, z], [x1, y1 + 0.035, z], [x0, y0 + 0.035, z], [0, 0, Math.sign(z)], ROOF);

  // ---- the bench ----
  const BZ0 = -2.35,
    BZ1 = 1.05,
    BX = -HX + 0.72,
    H = 0.9;
  sheet([-HX + T, H, BZ0], [BX, H, BZ0], [-HX + T, H, BZ1], [0, 1, 0], BENCH, 5, 20);
  sheet([BX, H - 0.055, BZ0], [BX, H, BZ0], [BX, H - 0.055, BZ1], [1, 0, 0], BENCH, 1, 20);
  for (const z of [BZ0, BZ1]) k.flat([-HX + T, H - 0.055, z], [BX, H - 0.055, z], [BX, H, z], [-HX + T, H, z], [0, 0, Math.sign(z)], BENCH);
  solids.push({ lo: [-HX + T, H - 0.055, BZ0], hi: [BX, H - 0.002, BZ1] });
  for (const z of [BZ0 + 0.06, -0.65, BZ1 - 0.06]) {
    box(BX - 0.11, 0, z - 0.045, BX - 0.02, H - 0.055, z + 0.045, FRAME, 'td');
    box(-HX + 0.08, 0, z - 0.045, -HX + 0.17, H - 0.055, z + 0.045, FRAME, 'td');
  }
  box(BX - 0.1, H - 0.17, BZ0 + 0.04, BX - 0.04, H - 0.055, BZ1 - 0.04, FRAME, 't');
  sheet([-HX + T, 0.24, BZ0 + 0.02], [BX - 0.06, 0.24, BZ0 + 0.02], [-HX + T, 0.24, BZ1 - 0.02], [0, 1, 0], OLD, 3, 12);
  box(BX - 0.085, 0.2, BZ0 + 0.02, BX - 0.06, 0.24, BZ1 - 0.02, OLD, 'b', { open: true });
  solids.push({ lo: [-HX + T, 0.21, BZ0 + 0.02], hi: [BX - 0.06, 0.238, BZ1 - 0.02] });
  // A vise on its corner.
  {
    const z = 0.72,
      x = BX - 0.13;
    box(x - 0.1, H, z - 0.08, x + 0.1, H + 0.035, z + 0.08, BLUE, 'd', { open: true });
    box(x - 0.06, H + 0.035, z - 0.05, x + 0.05, H + 0.13, z + 0.05, BLUE, 'd');
    box(x - 0.06, H + 0.13, z - 0.075, x - 0.005, H + 0.185, z + 0.075, BLUE, 'd', { open: true });
    box(x + 0.09, H + 0.045, z - 0.05, x + 0.15, H + 0.185, z + 0.05, BLUE, '', { open: true });
    box(x + 0.04, H + 0.06, z - 0.03, x + 0.1, H + 0.1, z + 0.03, STEEL, 'fb', { open: true });
    box(x - 0.008, H + 0.14, z - 0.072, x + 0.004, H + 0.19, z + 0.072, STEEL, 'd', { open: true });
    turned(
      [x + 0.15, H + 0.08, z],
      'x',
      [
        [0, 0.014],
        [0.07, 0.014],
      ],
      6,
      STEEL,
    );
    k.bar([x + 0.2, H - 0.04, z + 0.03], [x + 0.2, H + 0.17, z - 0.02], 0.007, STEEL, 5);
  }
  // On it: a pump housing he is working on, a tray of sockets, a folded rag, cans, a jar of bolts, a battery on its charger, a radio.
  turned(
    [-1.12, H + 0.002, -0.45],
    'y',
    [
      [0, 0.115],
      [0.02, 0.115],
      [0.02, 0.1],
      [0.15, 0.096],
      [0.15, 0.11],
      [0.17, 0.11],
    ],
    18,
    STEEL,
    false,
  );
  turned(
    [-1.12, H + 0.17, -0.45],
    'y',
    [
      [0, 0.11],
      [0, 0.082],
    ],
    18,
    STEEL,
    false,
  );
  turned(
    [-1.12, H + 0.02, -0.45],
    'y',
    [
      [0.15, 0.082],
      [0, 0.082],
    ],
    18,
    DARK,
    false,
    true,
  );
  solids.push({ lo: [-1.2, H, -0.53], hi: [-1.04, H + 0.17, -0.37] });
  box(-1.22, H, -0.06, -1.02, H + 0.03, 0.3, RED, 'd', { open: true });
  box(-1.2, H + 0.008, -0.04, -1.04, H + 0.031, 0.28, DARK, 'dfblr', { open: true });
  for (let i = 0; i < 9; i++)
    turned(
      [-1.17 + (i % 2) * 0.09, H + 0.03, -0.015 + i * 0.033],
      'y',
      [
        [0, 0.009 + (i % 3) * 0.003],
        [0.026, 0.009 + (i % 3) * 0.003],
      ],
      7,
      STEEL,
    );
  box(-1.13, H, -1.14, -0.97, H + 0.018, -0.98, VEST2, 'd', { open: true });
  box(-1.12, H + 0.018, -1.13, -1.03, H + 0.03, -0.985, VEST2, 'd', { open: true });
  can(-1.42, H, -1.55, 0.05, 0.17, BLUE);
  can(-1.4, H, -1.69, 0.05, 0.17, RED);
  can(-1.44, H, -1.82, 0.036, 0.21, YELLOW, DARK);
  can(-1.45, H, 0.98, 0.052, 0.11, STEEL);
  box(-1.5, H, -2.2, -1.32, H + 0.17, -1.95, DARK, 'd');
  box(-1.49, H + 0.17, -2.19, -1.33, H + 0.19, -1.96, STEEL, 'd', { open: true });
  for (const z of [-2.14, -2.01])
    turned(
      [-1.38, H + 0.19, z],
      'y',
      [
        [0, 0.012],
        [0.02, 0.01],
      ],
      7,
      BRASS,
    );
  cord(
    [
      [-1.38, H + 0.21, -2.14],
      [-1.2, H + 0.06, -2.05],
      [-1.1, H + 0.008, -1.9],
      [-1.15, H + 0.06, -1.72],
    ],
    0.006,
    RED,
  );
  box(-1.24, H, -1.76, -1.08, H + 0.1, -1.6, YELLOW, 'd');
  // Under it: a crate, two paint cans, a jack stand, and a box with rope.
  const crate = (x: number, y: number, z: number, hx: number, h: number, hz: number, w: Look) => {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const q = y + 0.01 + (i * h) / 3;
        box(x - hx, q, z + s * hz - 0.009, x + hx, q + h / 3 - 0.02, z + s * hz + 0.009, w, '', { open: true });
        box(x + s * hx - 0.009, q, z - hz, x + s * hx + 0.009, q + h / 3 - 0.02, z + hz, w, '', { open: true });
      }
      for (const t of [-1, 1])
        box(x + s * (hx - 0.028) - 0.018, y, z + t * (hz - 0.028) - 0.018, x + s * (hx - 0.028) + 0.018, y + h, z + t * (hz - 0.028) + 0.018, w, 'd', { open: true });
    }
    box(x - hx, y, z - hz, x + hx, y + 0.02, z + hz, w, 'd', { open: true });
    solids.push({ lo: [x - hx, y, z - hz], hi: [x + hx, y + h - 0.02, z + hz] });
  };
  crate(-1.22, 0.24, -0.1, 0.2, 0.27, 0.27, OLD);
  can(-1.3, 0.24, -0.62, 0.085, 0.19, WHITE);
  can(-1.27, 0.24, -0.83, 0.085, 0.19, STEEL);
  box(-1.45, 0.24, -1.6, -1.05, 0.5, -1.05, CARD, 'd');
  can(-1.28, 0.24, 0.62, 0.13, 0.3, WHITE, WHITE);
  box(-1.42, 0.24, -2.2, -1.06, 0.42, -1.75, DARK, 'd');

  // ---- the tool chest, by the wall on the far side ----
  {
    const x = -0.42,
      z = -HZ + 0.33;
    box(x - 0.36, 0.1, z - 0.23, x + 0.36, 0.86, z + 0.23, RED);
    box(x - 0.36, 0.87, z - 0.23, x + 0.36, 0.89, z + 0.23, DARK, 'd', { open: true });
    box(x - 0.34, 0.89, z - 0.2, x + 0.34, 1.16, z + 0.18, RED, 'd');
    for (const y of [0.14, 0.34, 0.5, 0.63, 0.74]) {
      box(x - 0.33, y, z + 0.23, x + 0.33, y + (y < 0.3 ? 0.18 : y < 0.4 ? 0.14 : 0.1), z + 0.236, RED, 'l', { open: true });
      box(x - 0.3, y + 0.065, z + 0.236, x + 0.3, y + 0.082, z + 0.252, STEEL, 'l', { open: true });
    }
    for (const y of [0.92, 1.0, 1.08]) {
      box(x - 0.31, y, z + 0.18, x + 0.31, y + 0.065, z + 0.186, RED, 'l', { open: true });
      box(x - 0.28, y + 0.035, z + 0.186, x + 0.28, y + 0.048, z + 0.2, STEEL, 'l', { open: true });
    }
    for (const a of [-0.28, 0.28])
      for (const b of [-0.16, 0.16])
        turned(
          [x + a, 0.05, z + b - 0.018],
          'z',
          [
            [0, 0.05],
            [0.036, 0.05],
          ],
          9,
          RUBBER,
        );
  }
  // A paddle, a broom and two rods stand in the corner in front of it.
  cord(
    [
      [0.5, 0.03, -HZ + 0.3],
      [0.42, 1.15, -HZ + 0.06],
    ],
    0.013,
    BENCH,
  );
  box(0.44, 0.02, -HZ + 0.16, 0.62, 0.14, -HZ + 0.44, YELLOW, '', { open: true });
  cord(
    [
      [0.86, 0.02, -HZ + 0.24],
      [0.83, 1.3, -HZ + 0.06],
    ],
    0.015,
    STEEL,
  );
  box(0.79, 1.28, -HZ + 0.045, 0.95, 1.72, -HZ + 0.062, DARK, '', { open: true });
  cord(
    [
      [1.05, 0.02, -HZ + 0.3],
      [1.0, 1.2, -HZ + 0.1],
      [0.96, 2.2, -HZ + 0.05],
    ],
    0.006,
    DARK,
    4,
  );
  cord(
    [
      [1.14, 0.02, -HZ + 0.28],
      [1.1, 1.2, -HZ + 0.1],
      [1.12, 2.15, -HZ + 0.05],
    ],
    0.006,
    DARK,
    4,
  );
  for (const x of [1.03, 1.12])
    turned(
      [x, 0.62, -HZ + 0.2],
      'z',
      [
        [0, 0.03],
        [0.05, 0.03],
      ],
      8,
      STEEL,
    );

  // ---- the shelves on the near side: vests, and the rolled-up cover for the ski below them ----
  {
    const z0 = 1.32,
      z1 = 2.62,
      a = -HX + T,
      b = -HX + 0.42;
    for (const y of [0.42, 1.72]) box(a, y, z0, b, y + 0.03, z1, OLD, 'b');
    for (const z of [z0 + 0.02, z1 - 0.02]) {
      k.bar([b - 0.02, 0, z], [b - 0.02, 1.75, z], 0.022, FRAME);
    }
    // The cover, with two straps round it.
    turned(
      [-HX + 0.24, 0.575, 0],
      'z',
      [
        [z0 + 0.06, 0.02],
        [z0 + 0.06, 0.1],
        [z0 + 0.1, 0.122],
        [(z0 + z1) / 2, 0.127],
        [z1 - 0.1, 0.12],
        [z1 - 0.06, 0.1],
      ],
      16,
      COVER,
    );
    for (const z of [z0 + 0.38, z1 - 0.4])
      turned(
        [-HX + 0.24, 0.575, 0],
        'z',
        [
          [z, 0.129],
          [z + 0.045, 0.129],
        ],
        16,
        STRAP,
        false,
      );
    solids.push({ lo: [-HX + 0.14, 0.46, z0 + 0.08], hi: [-HX + 0.34, 0.69, z1 - 0.08] });
    can(-HX + 0.22, 0.03, 1.62, 0.13, 0.3, WHITE, WHITE);
    box(-HX + 0.08, 0, 1.95, -HX + 0.4, 0.3, 2.48, BLUE, 'd');
    // Up on top: boxes, a coil of rope, a can.
    box(-HX + 0.07, 1.75, 1.4, -HX + 0.36, 1.95, 1.78, CARD, 'd');
    can(-HX + 0.2, 1.75, 1.96, 0.07, 0.16, YELLOW, STEEL);
    can(-HX + 0.2, 1.75, 2.13, 0.07, 0.16, WHITE);
    for (let i = 0; i < 4; i++) {
      const c: P3[] = Array.from({ length: 13 }, (_, q) => {
        const g = (q / 12) * 2 * Math.PI;
        return [-HX + 0.22 + 0.11 * Math.cos(g), 1.765 + i * 0.022, 2.42 + 0.11 * Math.sin(g)];
      });
      cord(c, 0.012, STRAP, 5);
    }
    // Two life vests on hooks.
    for (const [z, w] of [
      [1.68, VEST],
      [2.22, VEST2],
    ] as const) {
      const x = -HX + T;
      k.bar([x, 1.62, z], [x + 0.09, 1.64, z], 0.007, STEEL);
      for (const s of [-1, 1]) {
        box(x + 0.02, 0.98, z + s * 0.115 - 0.1, x + 0.1, 1.4, z + s * 0.115 + 0.1, w);
        box(x + 0.025, 1.4, z + s * 0.13 - 0.055, x + 0.085, 1.585, z + s * 0.13 + 0.055, w);
      }
      box(x + 0.01, 1.0, z - 0.2, x + 0.03, 1.55, z + 0.2, w, 'b', { open: true });
      for (const y of [1.08, 1.27]) {
        box(x + 0.1, y, z - 0.215, x + 0.108, y + 0.035, z + 0.215, DARK, 'b', { open: true });
        box(x + 0.104, y - 0.005, z - 0.03, x + 0.118, y + 0.04, z + 0.03, STEEL, 'b', { open: true });
      }
    }
  }

  // ---- in front: a cooler, a crate to sit on, a stool, a mat ----
  {
    const x = 0.72,
      z = 1.7;
    box(x - 0.19, 0.02, z - 0.31, x + 0.19, 0.33, z + 0.31, WHITE, 'd');
    box(x - 0.205, 0.33, z - 0.325, x + 0.205, 0.4, z + 0.325, BLUE);
    for (const s of [-1, 1]) {
      box(x - 0.06, 0.24, z + s * 0.31 - 0.02, x + 0.06, 0.27, z + s * 0.31 + 0.02, BLUE, '', { open: true });
    }
    turned(
      [x + 0.19, 0.07, z - 0.22],
      'x',
      [
        [0, 0.017],
        [0.02, 0.017],
      ],
      8,
      BLUE,
    );
    box(x + 0.2, 0.3, z - 0.05, x + 0.212, 0.37, z + 0.05, WHITE, '', { open: true });
  }
  crate(0.55, 0, 0.72, 0.22, 0.4, 0.27, BENCH);
  box(0.32, 0.4, 0.44, 0.78, 0.42, 1.0, BENCH, 'd', { open: true });
  {
    const x = -0.42,
      z = -0.78;
    turned(
      [x, 0.62, z],
      'y',
      [
        [0, 0.17],
        [0.02, 0.175],
        [0.05, 0.175],
        [0.06, 0.165],
      ],
      16,
      DARK,
    );
    for (let i = 0; i < 4; i++) {
      const g = (i * Math.PI) / 2 + 0.5,
        c = Math.cos(g),
        s = Math.sin(g);
      k.bar([x + c * 0.1, 0.62, z + s * 0.1], [x + c * 0.21, 0, z + s * 0.21], 0.013, STEEL, 6);
    }
    const c: P3[] = Array.from({ length: 17 }, (_, q) => {
      const g = (q / 16) * 2 * Math.PI;
      return [x + 0.165 * Math.cos(g), 0.26, z + 0.165 * Math.sin(g)];
    });
    cord(c, 0.008, STEEL, 5);
    solids.push({ lo: [x - 0.14, 0.62, z - 0.14], hi: [x + 0.14, 0.68, z + 0.14] });
  }
  sheet([-0.84, 0.012, -1.5], [-0.1, 0.012, -1.5], [-0.84, 0.012, 0.7], [0, 1, 0], RUBBER, 4, 10);

  // ---- the hose, on its hook on the front post by the path, and the tap under it ----
  {
    const x = HX - 0.06,
      z = HZ + 0.005,
      y = 1.32;
    k.bar([x - 0.06, y + 0.16, z], [x - 0.06, y + 0.19, z + 0.2], 0.012, STEEL);
    k.bar([x + 0.06, y + 0.16, z], [x + 0.06, y + 0.19, z + 0.2], 0.012, STEEL);
    box(x - 0.1, y + 0.1, z - 0.002, x + 0.1, y + 0.22, z + 0.008, STEEL, 'l', { open: true });
    for (let i = 0; i < 6; i++) {
      const R = 0.225 + (i % 3) * 0.013,
        zz = z + 0.035 + i * 0.024,
        drop = 0.012 * (i % 2);
      const c: P3[] = Array.from({ length: 25 }, (_, q) => {
        const g = (q / 24) * 2 * Math.PI;
        return [x + R * Math.cos(g) * 0.92, y - 0.03 - drop + R * Math.sin(g) * 1.12, zz];
      });
      cord(c, 0.0115, HOSE, 6);
    }
    cord(
      [
        [x - 0.19, y - 0.1, z + 0.1],
        [x - 0.2, 0.7, z + 0.12],
        [x - 0.16, 0.52, z + 0.1],
        [x - 0.02, 0.5, z + 0.1],
        [x, 0.56, z + 0.085],
      ],
      0.0115,
      HOSE,
      6,
    );
    cord(
      [
        [x + 0.19, y - 0.15, z + 0.13],
        [x + 0.24, 0.4, z + 0.17],
        [x + 0.2, 0.06, z + 0.2],
        [x + 0.05, -0.07, z + 0.32],
        [x - 0.25, -0.075, z + 0.4],
        [x - 0.5, -0.075, z + 0.3],
      ],
      0.0115,
      HOSE,
      6,
    );
    turned(
      [x - 0.5, -0.075, z + 0.3],
      'z',
      [
        [-0.1, 0.008],
        [-0.05, 0.017],
        [0, 0.014],
      ],
      7,
      BRASS,
    );
    k.bar([x, -0.1, z + 0.03], [x, 0.6, z + 0.03], 0.013, STEEL, 6);
    turned(
      [x, 0.56, z + 0.02],
      'z',
      [
        [0, 0.016],
        [0.07, 0.016],
        [0.075, 0.021],
        [0.09, 0.021],
      ],
      8,
      BRASS,
    );
    turned(
      [x, 0.6, z + 0.05],
      'y',
      [
        [0, 0.006],
        [0.03, 0.006],
      ],
      6,
      BRASS,
    );
    k.bar([x - 0.03, 0.632, z + 0.05], [x + 0.03, 0.632, z + 0.05], 0.006, RED, 5);
  }

  // ---- the lamp: an enamel shade on a cord ----
  {
    const [x, y, z] = LAMP;
    cord(
      [
        [x, roofAt(x) - 0.02, z],
        [x, y + 0.19, z],
      ],
      0.006,
      DARK,
    );
    turned(
      [x, y, z],
      'y',
      [
        [0.11, 0.028],
        [0.19, 0.024],
        [0.2, 0.012],
      ],
      12,
      DARK,
    );
    turned(
      [x, y, z],
      'y',
      [
        [-0.035, 0.205],
        [-0.03, 0.2],
        [0.045, 0.12],
        [0.11, 0.045],
        [0.125, 0.028],
      ],
      24,
      ENAMEL,
      false,
    );
    turned(
      [x, y, z],
      'y',
      [
        [0.12, 0.024],
        [0.106, 0.042],
        [0.041, 0.117],
        [-0.034, 0.198],
      ],
      24,
      INSIDE,
      false,
      true,
    );
    turned(
      [x, y, z],
      'y',
      [
        [-0.052, 0.004],
        [-0.045, 0.02],
        [-0.02, 0.034],
        [0.01, 0.034],
        [0.05, 0.02],
        [0.08, 0.016],
      ],
      12,
      GLOW,
    );
  }

  // ---- the wall: an outline for every part, and the tools ----
  const W = -HX + T + 0.004;
  /** Paint along a closed line on the back wall, as wide as a brush. */
  const line = (p: [number, number][], w = 0.011) => {
    const q = k.n,
      n = p.length;
    for (let i = 0; i <= n; i++) {
      const a = p[(i + n - 1) % n],
        b = p[i % n],
        c = p[(i + 1) % n],
        dz = c[0] - a[0],
        dy = c[1] - a[1],
        l = Math.hypot(dz, dy) || 1;
      for (const s of [-1, 1]) k.v(W, b[1] - (dz / l) * w * s, b[0] + (dy / l) * w * s, 1, 0, 0, b[0] + s * 0.01, b[1], CREAM);
    }
    for (let i = 0; i < n; i++) k.quad(q + 2 * i, q + 2 * i + 1, q + 2 * i + 3, q + 2 * i + 2);
  };
  const ring = (z: number, y: number, r: number, n = 36): [number, number][] =>
    Array.from({ length: n }, (_, i) => [z + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
  /** A ride plate's edge, bow end up. */
  const plateEdge = (z: number, y: number, h: number, more: number): [number, number][] => {
    const a = 0.15 + more,
      b = 0.13 + more,
      t = h / 2 + more,
      out: [number, number][] = [];
    const turn = (cz: number, cy: number, r: number, from: number) => {
      for (let i = 0; i <= 5; i++) {
        const g = from + (i * Math.PI) / 10;
        out.push([cz + r * Math.cos(g), cy + r * Math.sin(g)]);
      }
    };
    turn(z + a - 0.05, y + t - 0.05, 0.05, 0);
    turn(z - a + 0.05, y + t - 0.05, 0.05, Math.PI / 2);
    turn(z - b + 0.025, y - t + 0.025, 0.025, Math.PI);
    turn(z + b - 0.025, y - t + 0.025, 0.025, 1.5 * Math.PI);
    return out;
  };
  const RY = 1.6,
    wheels = [0.98, 0.68, 0.38],
    ringZ = 0.08,
    plates = [-0.36, -0.76, -1.16],
    tall = [0.36, 0.43, 0.5];
  for (const z of [...wheels, ringZ]) {
    line(ring(z, RY, 0.126));
    k.bar([W, RY + 0.132, z], [W + 0.05, RY + 0.138, z], 0.004, STEEL);
  }
  plates.forEach((z, i) => {
    line(plateEdge(z, RY - 0.02, tall[i], 0.022));
    k.bar([W, RY + tall[i] / 2 - 0.02, z], [W + 0.04, RY + tall[i] / 2 - 0.015, z], 0.004, STEEL);
  });
  // Tools between them and the bench, and on the rail above.
  const wrench = (z: number, y: number, l: number, w: Look = STEEL) => {
    box(W, y - l, z - 0.008, W + 0.008, y, z + 0.008, w, 'b', { open: true });
    turned(
      [W, y, z],
      'x',
      [
        [0, l * 0.085],
        [0.01, l * 0.085],
      ],
      9,
      w,
    );
    turned(
      [W, y - l, z],
      'x',
      [
        [0, l * 0.1],
        [0.01, l * 0.1],
      ],
      9,
      w,
    );
  };
  for (let i = 0; i < 7; i++) wrench(0.98 - i * 0.06, 1.375 - (i % 2) * 0.004, 0.2 - i * 0.015);
  for (let i = 0; i < 5; i++) {
    const z = 0.42 - i * 0.055,
      w = [RED, YELLOW, BLUE, RED, DARK][i];
    turned(
      [W + 0.02, 1.29, z],
      'y',
      [
        [0, 0.009],
        [0.012, 0.014],
        [0.075, 0.014],
        [0.085, 0.01],
      ],
      8,
      w,
    );
    turned(
      [W + 0.02, 1.17 + i * 0.006, z],
      'y',
      [
        [0, 0.004],
        [0.12 - i * 0.006, 0.004],
      ],
      5,
      STEEL,
    );
  }
  {
    const z = -1.52;
    turned(
      [W + 0.02, 1.22, z],
      'y',
      [
        [0, 0.013],
        [0.3, 0.012],
      ],
      8,
      BENCH,
    );
    box(W, 1.5, z - 0.065, W + 0.04, 1.55, z + 0.055, DARK, 'b', { open: true });
    const h = -1.76;
    for (const s of [-1, 1]) {
      k.bar([W + 0.015, 1.22, h + s * 0.045], [W + 0.015, 1.42, h + s * 0.01], 0.009, RED, 6);
      k.bar([W + 0.015, 1.42, h + s * 0.01], [W + 0.015, 1.5, h + s * 0.004], 0.008, STEEL, 6);
    }
  }
  // A saw on the rail, a coil of cord, and a clamp.
  {
    const y = 1.98,
      x = -HX + T + 0.05;
    cord(
      [
        [x, y - 0.02, -1.95],
        [x, y - 0.02, -2.3],
        [x, y - 0.16, -2.3],
      ],
      0.006,
      STEEL,
    );
    k.bar([x, y - 0.16, -1.95], [x, y - 0.16, -2.3], 0.004, STEEL, 4);
    box(x - 0.012, y - 0.2, -1.95, x + 0.012, y - 0.01, -1.915, RED, '', { open: true });
    for (let i = 0; i < 3; i++)
      cord(
        ring(-2.55, y - 0.17, 0.11 + i * 0.008, 18)
          .concat([[-2.55 + 0.11 + i * 0.008, y - 0.17]])
          .map(([z, yy]): P3 => [x + i * 0.014, yy, z]),
        0.006,
        YELLOW,
        5,
      );
  }
  const body = k.m;

  // ---- what hangs in the outlines ----
  const hang = (key: string, draw: () => void) => {
    const from = k.m;
    draw();
    hung.push({ key, from, count: k.m - from });
  };
  const wheel = (z: number, step: number) => {
    const x = W + 0.03,
      y = RY,
      wide = [1.62, 1.42, 1.2][step + 1],
      rise = [0.032, 0.038, 0.046][step + 1];
    turned(
      [x - 0.02, y, z],
      'x',
      [
        [0, 0.024],
        [0.05, 0.026],
        [0.075, 0.014],
        [0.08, 0.001],
      ],
      12,
      STEEL,
    );
    // Each blade winds round the hub and leans the more, the more pitch it has.
    for (let b = 0; b < 4; b++)
      for (const s of [1, -1]) {
        const o = k.n,
          N = 7;
        for (let i = 0; i <= N; i++)
          for (const r of [0.022, 0.064, 0.108]) {
            const u = i / N,
              g = (b * Math.PI) / 2 + u * wide + (r - 0.022) * 6,
              xx = x + 0.03 - u * rise * (0.5 + r * 7),
              n: P3 = [s, s * -0.75 * Math.cos(g) * 0.8, s * 0.75 * Math.sin(g) * 0.8];
            k.v(xx + s * 0.001, y + r * Math.sin(g), z + r * Math.cos(g), ...n, u, r * 4, STEEL);
          }
        for (let i = 0; i < N; i++)
          for (let j = 0; j < 2; j++) {
            const q = o + i * 3 + j;
            k.quad(q, q + 3, q + 4, q + 1);
          }
      }
  };
  wheels.forEach((z, i) => hang(['wheel-1', 'wheel0', 'wheel1'][i], () => wheel(z, i - 1)));
  plates.forEach((z, i) =>
    hang(['plate-1', 'plate0', 'plate1'][i], () => {
      const y = RY - 0.02,
        h = tall[i],
        e = plateEdge(z, y, h, 0),
        x = W + 0.022,
        c = k.v(x, y, z, 1, 0, 0, 0, 0, STEEL),
        q = k.n;
      for (const [zz, yy] of e) k.v(x, yy, zz, 1, 0, 0, zz, yy, STEEL);
      for (let j = 0; j < e.length; j++) k.face(c, q + j, q + ((j + 1) % e.length));
      for (let j = 0; j < e.length; j++) {
        const a = e[j],
          b = e[(j + 1) % e.length],
          n: P3 = [0, b[0] - a[0] < 0 ? 1 : -1, 0];
        const m: P3 = [0, a[1] + b[1] - 2 * y > 0 ? 1 : -1, (a[0] + b[0] - 2 * z) * 6];
        k.flat([x, a[1], a[0]], [x, b[1], b[0]], [x - 0.014, b[1], b[0]], [x - 0.014, a[1], a[0]], n[1] ? m : m, STEEL);
      }
      for (const s of [-0.07, -0.035, 0, 0.035, 0.07]) box(x, y - h / 2 + 0.06, z + s - 0.005, x + 0.007, y + h / 2 - 0.07, z + s + 0.005, STEEL, 'b', { open: true });
      for (const [zz, yy] of [
        [-0.12, h / 2 - 0.045],
        [0.12, h / 2 - 0.045],
        [-0.105, -h / 2 + 0.04],
        [0.105, -h / 2 + 0.04],
      ])
        turned(
          [x, y + yy, z + zz],
          'x',
          [
            [0, 0.011],
            [0.003, 0.011],
          ],
          9,
          DARK,
        );
    }),
  );
  return { kit: k, hung, solids, body };
}

/** What is left of it from far away: the slab, three walls, the roof, and the dark inside. */
export function farShed(): Kit {
  const k = new Kit(),
    b = (x: number, y: number, z: number, hx: number, hy: number, hz: number, w: Look, skip = '') => k.box(x, y, z, hx, hy, hz, 0, w, skip);
  b(0.06, -0.2, 0, HX + 0.18, 0.2, HZ + 0.12, SLAB, 'd');
  b(-HX, BACK / 2, 0, 0.02, BACK / 2, HZ, OUTSIDE, 'fd');
  b(0, BACK / 2, -HZ, HX - 0.05, BACK / 2 + 0.08, 0.02, OUTSIDE, 'd');
  b(-1, BACK / 2, HZ, 0.6, BACK / 2, 0.02, OUTSIDE, 'd');
  k.flat([-HX + 0.03, 0, HZ], [-HX + 0.03, 0, -HZ], [-HX + 0.03, BACK, -HZ], [-HX + 0.03, BACK, HZ], [1, 0, 0], BOARDS, 0.3);
  b(-1.25, 0.8, -0.65, 0.33, 0.1, 1.7, BENCH, 'bd');
  for (const z of [-HZ + 0.06, HZ - 0.06]) b(HX - 0.06, 1.3, z, 0.06, 1.3, 0.06, FRAME, 'td');
  const s = 0.14;
  k.flat([-1.8, BACK, -HZ - 0.22], [2.02, FRONT + 0.08, -HZ - 0.22], [2.02, FRONT + 0.08, HZ + 0.22], [-1.8, BACK, HZ + 0.22], [-s, 1, 0], ROOF);
  k.flat([-1.8, BACK - 0.02, -HZ - 0.22], [2.02, FRONT + 0.04, -HZ - 0.22], [2.02, FRONT + 0.04, HZ + 0.22], [-1.8, BACK - 0.02, HZ + 0.22], [s, -1, 0], ROOF, 0.1);
  k.flat([2.02, FRONT + 0.04, -HZ - 0.22], [2.02, FRONT + 0.04, HZ + 0.22], [2.02, FRONT + 0.08, HZ + 0.22], [2.02, FRONT + 0.08, -HZ - 0.22], [1, 0, 0], ROOF);
  b(HX - 0.06, FRONT - 0.1, 0, 0.08, 0.1, HZ, FRAME);
  b(-0.42, 0.6, -2.5, 0.36, 0.55, 0.23, RED, 'd');
  return k;
}
