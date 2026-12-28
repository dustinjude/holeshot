// The shed behind his dock, as triangles: posts, boards, a tin roof, the bench, and everything on it and round it. No light and no page in here, so that tools/shed/bake.ts can
// build the very same thing in Node and work out how much sky and how much lamp every corner sees.
// Its own axes: x toward the water, y up from its floor, z to the right for somebody looking at the water. Metres.
import { CLOTH, CONCRETE, Kit, type Look, type P3, PLAIN, PLANKS, type RGB, SHINY, WOOD } from '../shore/kit.ts';

/** Where its floor lies on the map, and which way it is open. */
export const PLACE = { f: 12.75, r: -4.55, floor: .1 };
export const LAMP: P3 = [-.42, 2.02, .2];
/** Patterns of its own: tin sheet, paint put on a wall with a brush, a light. */
export const TIN = 20, PAINT = 21, BULB = 22;
/** Parts that hang on the wall while they are not on the ski. Each is a run of triangles that can be left out. */
export interface Hung { key: string; from: number; count: number }
export interface Solid { lo: P3; hi: P3 }
export interface Shed { kit: Kit; hung: Hung[]; solids: Solid[]; body: number }

const HX = 1.6, HZ = 2.8, BACK = 2.32, FRONT = 2.72;           // half its depth and width, and how high the roof is behind and in front
const lk = (l: number, c: RGB, k = PLAIN, p = 0): Look => ({ l, c, k, p });
const BOARDS = lk(WOOD, [.36, .235, .135], PLANKS), OUTSIDE = lk(WOOD, [.5, .56, .53], PLANKS, 1), FRAME = lk(WOOD, [.33, .22, .13]), BENCH = lk(WOOD, [.4, .27, .15]), OLD = lk(WOOD, [.27, .19, .12]),
  SLAB = lk(CONCRETE, [.34, .325, .3]), ROOF = lk(CONCRETE, [.44, .46, .47], TIN), STEEL = lk(CONCRETE, [.33, .33, .33], SHINY, 95), DARK = lk(CONCRETE, [.055, .055, .06], SHINY, 150),
  RUBBER = lk(CONCRETE, [.035, .035, .037], CLOTH, 1), CREAM = lk(WOOD, [.74, .68, .54], PAINT), RED = lk(CONCRETE, [.4, .035, .025], SHINY, 85), WHITE = lk(CONCRETE, [.72, .73, .72], SHINY, 120),
  BLUE = lk(CONCRETE, [.035, .12, .27], SHINY, 120), HOSE = lk(CONCRETE, [.05, .2, .09], SHINY, 130), COVER = lk(CONCRETE, [.05, .09, .15], CLOTH, 1), STRAP = lk(CONCRETE, [.5, .49, .45], CLOTH, 1),
  VEST = lk(CONCRETE, [.55, .1, .02], CLOTH, 1), VEST2 = lk(CONCRETE, [.03, .19, .3], CLOTH, 1), CARD = lk(CONCRETE, [.4, .28, .16], CLOTH, 1), BRASS = lk(CONCRETE, [.42, .29, .1], SHINY, 100),
  ENAMEL = lk(CONCRETE, [.05, .13, .11], SHINY, 60), INSIDE = lk(CONCRETE, [.8, .78, .72], CLOTH, 1), GLOW = lk(CONCRETE, [1, .74, .42], BULB, 255), YELLOW = lk(CONCRETE, [.6, .36, .02], SHINY, 110);

export function buildShed(): Shed {
  const k = new Kit(), solids: Solid[] = [], hung: Hung[] = [];
  /** A piece of wood, with the grain along its longest side whichever way it lies. Letters in `skip` as in Kit.box. */
  const timber = (lo: P3, hi: P3, w: Look, skip: string) => {
    const size = [0, 1, 2].map(i => hi[i] - lo[i]), long = size.indexOf(Math.max(...size)), off = (lo[0] * 1.7 + lo[1] * 3.1 + lo[2] * 2.3 + 40) % 3;
    for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
      if (skip.includes('bfdtlr'[2 * a + s])) continue;
      const grain = a === long ? (a + 1) % 3 : long, across = 3 - a - grain, at = (u: number, v: number): P3 => { const p = [0, 0, 0]; p[a] = s ? hi[a] : lo[a]; p[across] = u ? hi[across] : lo[across]; p[grain] = v ? hi[grain] : lo[grain]; return p as unknown as P3; };
      const n = [0, 0, 0]; n[a] = s ? 1 : -1; k.flat(at(0, 0), at(1, 0), at(1, 1), at(0, 1), n as unknown as P3, w, 1, [[off, off], [off + size[across], off], [off + size[across], off + size[grain]], [off, off + size[grain]]]);
    }
  };
  /** A box from corner to corner. Everything of some size also stops light. */
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, w: Look, skip = '', o: { top?: Look; open?: boolean } = {}) => {
    if (w.l === WOOD) timber([x0, y0, z0], [x1, y1, z1], w, skip); else k.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, w, skip, o.top);
    if (!o.open && Math.max(x1 - x0, y1 - y0, z1 - z0) > .12) solids.push({ lo: [x0, y0, z0], hi: [x1, y1, z1] });
  };
  /** A flat piece cut into squares, so that the light on it can change from place to place. `a` to `b` is laid along the picture's width, `a` to `d` along its grain. */
  const sheet = (a: P3, b: P3, d: P3, n: P3, w: Look, nu: number, nv: number, shift = 0) => {
    const lu = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), lv = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), o = k.n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = [0, 1, 2].map(q => a[q] + (b[q] - a[q]) * u + (d[q] - a[q]) * v);
      k.v(p[0], p[1], p[2], n[0], n[1], n[2], u * lu + shift, v * lv, w);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * (nu + 1) + i; k.quad(q, q + 1, q + nu + 2, q + nu + 1); }
  };
  /** Something round that lies or stands along an axis: rings of a radius each, at places along it. */
  const turned = (at: P3, axis: 'x' | 'y' | 'z', rings: [number, number][], sides: number, w: Look, caps = true, inward = false) => {
    const put = (l: number, r: number, a: number): P3 => { const c = r * Math.cos(a), s = r * Math.sin(a); return axis === 'x' ? [at[0] + l, at[1] + s, at[2] + c] : axis === 'y' ? [at[0] + c, at[1] + l, at[2] + s] : [at[0] + c, at[1] + s, at[2] + l]; };
    const lean = (l: number, r: number, a: number): P3 => { const p = put(l, r, a); return [p[0] - at[0], p[1] - at[1], p[2] - at[2]]; };
    for (let j = 0; j + 1 < rings.length; j++) {
      const [l0, r0] = rings[j], [l1, r1] = rings[j + 1], up = (r0 - r1) / (Math.hypot(l1 - l0, r1 - r0) || 1), out = (l1 - l0) / (Math.hypot(l1 - l0, r1 - r0) || 1), q = k.n, s = inward ? -1 : 1;
      for (let i = 0; i <= sides; i++) for (const [l, r] of [[l0, r0], [l1, r1]]) { const a = i / sides * 2 * Math.PI, p = put(l, r, a), n = lean(up, out, a); k.v(...p, n[0] * s, n[1] * s, n[2] * s, a * Math.max(r0, r1), l, w); }
      for (let i = 0; i < sides; i++) k.quad(q + 2 * i, q + 2 * i + 2, q + 2 * i + 3, q + 2 * i + 1);
    }
    if (!caps) return;
    for (const [[l, r], d] of [[rings[0], -1], [rings[rings.length - 1], 1]] as const) {
      if (r < .002) continue;
      const n = lean(d, 0, 0), c = k.v(...put(l, 0, 0), ...n, 0, 0, w), q = k.n;
      for (let i = 0; i <= sides; i++) { const a = i / sides * 2 * Math.PI; k.v(...put(l, r, a), ...n, r * Math.cos(a), r * Math.sin(a), w); }
      for (let i = 0; i < sides; i++) k.face(c, q + i, q + i + 1);
    }
  };
  /** A round line through spots: a hose, a cord, a handle. */
  const cord = (p: P3[], r: number, w: Look, sides = 5) => { for (let i = 0; i + 1 < p.length; i++) k.bar(p[i], p[i + 1], r, w, sides); };
  const can = (x: number, y: number, z: number, r: number, h: number, w: Look, lid = STEEL) => { turned([x, y, z], 'y', [[0, r], [h, r]], 10, w, false); turned([x, y, z], 'y', [[h - .006, r * 1.03], [h + .008, r * 1.03]], 10, lid); solids.push({ lo: [x - r * .8, y, z - r * .8], hi: [x + r * .8, y + h, z + r * .8] }); };

  // ---- the house ----
  // The slab stands a hand above the lawn and goes on down into it.
  sheet([-HX - .12, 0, -HZ - .12], [HX + .25, 0, -HZ - .12], [-HX - .12, 0, HZ + .12], [0, 1, 0], SLAB, 14, 20);
  k.box(.065, -.2, 0, HX + .185, .2, HZ + .12, 0, SLAB, 't'); solids.push({ lo: [-HX - .12, -.4, -HZ - .12], hi: [HX + .25, -.001, HZ + .12] });
  const roofAt = (x: number) => BACK + (FRONT - BACK) * (x + HX) / (2 * HX), T = .03;
  // Boards stand upright, bare inside and painted once outside.
  sheet([-HX + T, 0, HZ], [-HX + T, 0, -HZ], [-HX + T, BACK, HZ], [1, 0, 0], BOARDS, 32, 13);
  sheet([-HX, -.05, -HZ], [-HX, -.05, HZ], [-HX, BACK, -HZ], [-1, 0, 0], OUTSIDE, 8, 4);
  solids.push({ lo: [-HX, 0, -HZ], hi: [-HX + T - .002, BACK, HZ] });
  /** A side wall from the back to `x1`, cut to the slope of the roof. */
  const side = (z: number, x1: number, into: number) => {
    for (const [zz, w, n, nu, nv] of [[z + into * T, BOARDS, into, 12, 8], [z, OUTSIDE, -into, 6, 4]] as const) {
      const o = k.n; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = -HX + (x1 + HX) * i / nu, y = roofAt(x) * j / nv; k.v(x, y, zz, 0, 0, n, x + 3, y, w); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * (nu + 1) + i; k.quad(q, q + 1, q + nu + 2, q + nu + 1); }
    }
    const a = Math.min(z, z + into * T), b = Math.max(z, z + into * T); k.box(x1 + .02, roofAt(x1) / 2, (a + b) / 2, .02, roofAt(x1) / 2, .03, 0, FRAME, 'd');
    solids.push({ lo: [-HX, 0, a + .002], hi: [x1, BACK, b - .002] });
  };
  side(-HZ, HX - .1, 1); side(HZ, -.35, -1);
  // The frame: posts in front, a beam over them, rafters, and one rail along the back wall that the tools hang from.
  for (const z of [-HZ + .06, HZ - .06]) { box(HX - .12, 0, z - .06, HX, FRONT - .2, z + .06, FRAME, 'td'); const s = Math.sign(z); k.bar([HX - .06, FRONT - .75, z - s * .06], [HX - .06, FRONT - .18, z - s * .62], .04, FRAME); }
  box(HX - .13, FRONT - .2, -HZ - .02, HX + .01, FRONT - .03, HZ + .02, FRAME);
  for (let i = 0; i < 6; i++) { const z = -HZ + .08 + i * (2 * HZ - .16) / 5; const a: P3 = [-HX + .02, BACK - .06, z], b: P3 = [HX + .3, roofAt(HX + .3) - .06, z]; k.bar(a, b, .055, FRAME); }
  for (const y of [.62, 1.98]) box(-HX + T, y, -HZ + T, -HX + T + .045, y + .07, HZ - .05, FRAME, 'b', { open: true });
  // The roof: one slope of tin, longer than the walls all round.
  const x0 = -HX - .2, x1 = HX + .42, y0 = roofAt(x0), y1 = roofAt(x1), sl = (y1 - y0) / (x1 - x0), rz = HZ + .22;
  sheet([x0, y0 + .035, -rz], [x0, y0 + .035, rz], [x1, y1 + .035, -rz], [-sl, 1, 0], ROOF, 12, 8); sheet([x0, y0, -rz], [x0, y0, rz], [x1, y1, -rz], [sl, -1, 0], ROOF, 22, 14);
  for (let i = 0; i < 6; i++) solids.push({ lo: [x0 + (x1 - x0) * i / 6, y0 + (y1 - y0) * i / 6 + .004, -rz], hi: [x0 + (x1 - x0) * (i + 1) / 6, y0 + (y1 - y0) * (i + 1) / 6 + .03, rz] });
  k.flat([x1, y1, -rz], [x1, y1, rz], [x1, y1 + .035, rz], [x1, y1 + .035, -rz], [1, 0, 0], ROOF);
  for (const z of [-rz, rz]) k.flat([x0, y0, z], [x1, y1, z], [x1, y1 + .035, z], [x0, y0 + .035, z], [0, 0, Math.sign(z)], ROOF);

  // ---- the bench ----
  const BZ0 = -2.35, BZ1 = 1.05, BX = -HX + .72, H = .9;
  sheet([-HX + T, H, BZ0], [BX, H, BZ0], [-HX + T, H, BZ1], [0, 1, 0], BENCH, 5, 20); sheet([BX, H - .055, BZ0], [BX, H, BZ0], [BX, H - .055, BZ1], [1, 0, 0], BENCH, 1, 20);
  for (const z of [BZ0, BZ1]) k.flat([-HX + T, H - .055, z], [BX, H - .055, z], [BX, H, z], [-HX + T, H, z], [0, 0, Math.sign(z)], BENCH);
  solids.push({ lo: [-HX + T, H - .055, BZ0], hi: [BX, H - .002, BZ1] });
  for (const z of [BZ0 + .06, -.65, BZ1 - .06]) { box(BX - .11, 0, z - .045, BX - .02, H - .055, z + .045, FRAME, 'td'); box(-HX + .08, 0, z - .045, -HX + .17, H - .055, z + .045, FRAME, 'td'); }
  box(BX - .1, H - .17, BZ0 + .04, BX - .04, H - .055, BZ1 - .04, FRAME, 't');
  sheet([-HX + T, .24, BZ0 + .02], [BX - .06, .24, BZ0 + .02], [-HX + T, .24, BZ1 - .02], [0, 1, 0], OLD, 3, 12); box(BX - .085, .2, BZ0 + .02, BX - .06, .24, BZ1 - .02, OLD, 'b', { open: true });
  solids.push({ lo: [-HX + T, .21, BZ0 + .02], hi: [BX - .06, .238, BZ1 - .02] });
  // A vise on its corner.
  { const z = .72, x = BX - .13; box(x - .1, H, z - .08, x + .1, H + .035, z + .08, BLUE, 'd', { open: true }); box(x - .06, H + .035, z - .05, x + .05, H + .13, z + .05, BLUE, 'd'); box(x - .06, H + .13, z - .075, x - .005, H + .185, z + .075, BLUE, 'd', { open: true });
    box(x + .09, H + .045, z - .05, x + .15, H + .185, z + .05, BLUE, '', { open: true }); box(x + .04, H + .06, z - .03, x + .1, H + .1, z + .03, STEEL, 'fb', { open: true }); box(x - .008, H + .14, z - .072, x + .004, H + .19, z + .072, STEEL, 'd', { open: true });
    turned([x + .15, H + .08, z], 'x', [[0, .014], [.07, .014]], 6, STEEL); k.bar([x + .2, H - .04, z + .03], [x + .2, H + .17, z - .02], .007, STEEL, 5); }
  // On it: a pump housing he is working on, a tray of sockets, a rag, cans, a jar of bolts, a battery on its charger, a radio.
  turned([-1.12, H + .002, -.45], 'y', [[0, .115], [.02, .115], [.02, .1], [.15, .096], [.15, .11], [.17, .11]], 18, STEEL, false); turned([-1.12, H + .17, -.45], 'y', [[0, .11], [0, .082]], 18, STEEL, false); turned([-1.12, H + .02, -.45], 'y', [[.15, .082], [0, .082]], 18, DARK, false, true);
  solids.push({ lo: [-1.2, H, -.53], hi: [-1.04, H + .17, -.37] });
  box(-1.22, H, -.06, -1.02, H + .03, .3, RED, 'd', { open: true }); box(-1.2, H + .008, -.04, -1.04, H + .031, .28, DARK, 'dfblr', { open: true });
  for (let i = 0; i < 9; i++) turned([-1.17 + (i % 2) * .09, H + .03, -.015 + i * .033], 'y', [[0, .009 + i % 3 * .003], [.026, .009 + i % 3 * .003]], 7, STEEL);
  { const o: P3[] = [[-.98, H + .004, -.95], [-.9, H + .02, -1.0], [-1.02, H + .03, -1.1], [-1.1, H + .008, -1.04]]; k.flat(o[0], o[1], o[2], o[3], [0, 1, 0], VEST2); k.flat([-.99, H + .003, -1.13], [-1.14, H + .003, -1.1], [-1.07, H + .034, -1.0], [-.94, H + .012, -1.03], [0, 1, 0], VEST2); }
  can(-1.42, H, -1.55, .05, .17, BLUE); can(-1.4, H, -1.69, .05, .17, RED); can(-1.44, H, -1.82, .036, .21, YELLOW, DARK); can(-1.45, H, .98, .052, .11, STEEL);
  box(-1.5, H, -2.2, -1.32, H + .17, -1.95, DARK, 'd'); box(-1.49, H + .17, -2.19, -1.33, H + .19, -1.96, STEEL, 'd', { open: true }); for (const z of [-2.14, -2.01]) turned([-1.38, H + .19, z], 'y', [[0, .012], [.02, .01]], 7, BRASS);
  cord([[-1.38, H + .21, -2.14], [-1.2, H + .06, -2.05], [-1.1, H + .008, -1.9], [-1.15, H + .06, -1.72]], .006, RED); box(-1.24, H, -1.76, -1.08, H + .1, -1.6, YELLOW, 'd');
  // Under it: a crate, two paint cans, a jack stand, and a box with rope.
  const crate = (x: number, y: number, z: number, hx: number, h: number, hz: number, w: Look) => {
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const q = y + .01 + i * h / 3; box(x - hx, q, z + s * hz - .009, x + hx, q + h / 3 - .02, z + s * hz + .009, w, '', { open: true }); box(x + s * hx - .009, q, z - hz, x + s * hx + .009, q + h / 3 - .02, z + hz, w, '', { open: true }); }
      for (const t of [-1, 1]) box(x + s * (hx - .028) - .018, y, z + t * (hz - .028) - .018, x + s * (hx - .028) + .018, y + h, z + t * (hz - .028) + .018, w, 'd', { open: true }); }
    box(x - hx, y, z - hz, x + hx, y + .02, z + hz, w, 'd', { open: true }); solids.push({ lo: [x - hx, y, z - hz], hi: [x + hx, y + h - .02, z + hz] });
  };
  crate(-1.22, .24, -.1, .2, .27, .27, OLD); can(-1.3, .24, -.62, .085, .19, WHITE); can(-1.27, .24, -.83, .085, .19, STEEL); box(-1.45, .24, -1.6, -1.05, .5, -1.05, CARD, 'd'); can(-1.28, .24, .62, .13, .3, WHITE, WHITE); box(-1.42, .24, -2.2, -1.06, .42, -1.75, DARK, 'd');

  // ---- the tool chest, by the wall on the far side ----
  { const x = -.42, z = -HZ + .33; box(x - .36, .1, z - .23, x + .36, .86, z + .23, RED); box(x - .36, .87, z - .23, x + .36, .89, z + .23, DARK, 'd', { open: true }); box(x - .34, .89, z - .2, x + .34, 1.16, z + .18, RED, 'd');
    for (const y of [.14, .34, .5, .63, .74]) { box(x - .33, y, z + .23, x + .33, y + (y < .3 ? .18 : y < .4 ? .14 : .1), z + .236, RED, 'l', { open: true }); box(x - .3, y + .065, z + .236, x + .3, y + .082, z + .252, STEEL, 'l', { open: true }); }
    for (const y of [.92, 1.0, 1.08]) { box(x - .31, y, z + .18, x + .31, y + .065, z + .186, RED, 'l', { open: true }); box(x - .28, y + .035, z + .186, x + .28, y + .048, z + .2, STEEL, 'l', { open: true }); }
    for (const a of [-.28, .28]) for (const b of [-.16, .16]) turned([x + a, .05, z + b - .018], 'z', [[0, .05], [.036, .05]], 9, RUBBER); }
  // A paddle, a broom and two rods stand in the corner in front of it.
  cord([[.5, .03, -HZ + .3], [.42, 1.15, -HZ + .06]], .013, BENCH); box(.44, .02, -HZ + .16, .62, .14, -HZ + .44, YELLOW, '', { open: true });
  cord([[.86, .02, -HZ + .24], [.83, 1.3, -HZ + .06]], .015, STEEL); box(.79, 1.28, -HZ + .045, .95, 1.72, -HZ + .062, DARK, '', { open: true });
  cord([[1.05, .02, -HZ + .3], [1.0, 1.2, -HZ + .1], [.96, 2.2, -HZ + .05]], .006, DARK, 4); cord([[1.14, .02, -HZ + .28], [1.1, 1.2, -HZ + .1], [1.12, 2.15, -HZ + .05]], .006, DARK, 4); for (const x of [1.03, 1.12]) turned([x, .62, -HZ + .2], 'z', [[0, .03], [.05, .03]], 8, STEEL);

  // ---- the shelves on the near side: vests, and the rolled-up cover for the ski below them ----
  { const z0 = 1.32, z1 = 2.62, a = -HX + T, b = -HX + .42; for (const y of [.42, 1.72]) box(a, y, z0, b, y + .03, z1, OLD, 'b'); for (const z of [z0 + .02, z1 - .02]) { k.bar([b - .02, 0, z], [b - .02, 1.75, z], .022, FRAME); }
    // The cover, with two straps round it.
    turned([-HX + .24, .575, 0], 'z', [[z0 + .06, .02], [z0 + .06, .1], [z0 + .1, .122], [(z0 + z1) / 2, .127], [z1 - .1, .12], [z1 - .06, .1]], 16, COVER); for (const z of [z0 + .38, z1 - .4]) turned([-HX + .24, .575, 0], 'z', [[z, .129], [z + .045, .129]], 16, STRAP, false);
    solids.push({ lo: [-HX + .14, .46, z0 + .08], hi: [-HX + .34, .69, z1 - .08] });
    can(-HX + .22, .03, 1.62, .13, .3, WHITE, WHITE); box(-HX + .08, 0, 1.95, -HX + .4, .3, 2.48, BLUE, 'd');
    // Up on top: boxes, a coil of rope, a can.
    box(-HX + .07, 1.75, 1.4, -HX + .36, 1.95, 1.78, CARD, 'd'); can(-HX + .2, 1.75, 1.96, .07, .16, YELLOW, STEEL); can(-HX + .2, 1.75, 2.13, .07, .16, WHITE); for (let i = 0; i < 4; i++) { const c: P3[] = Array.from({ length: 13 }, (_, q) => { const g = q / 12 * 2 * Math.PI; return [-HX + .22 + .11 * Math.cos(g), 1.765 + i * .022, 2.42 + .11 * Math.sin(g)]; }); cord(c, .012, STRAP, 5); }
    // Two life vests on hooks.
    for (const [z, w] of [[1.68, VEST], [2.22, VEST2]] as const) { const x = -HX + T; k.bar([x, 1.62, z], [x + .09, 1.64, z], .007, STEEL);
      for (const s of [-1, 1]) { box(x + .02, .98, z + s * .115 - .1, x + .1, 1.4, z + s * .115 + .1, w); box(x + .025, 1.4, z + s * .13 - .055, x + .085, 1.585, z + s * .13 + .055, w); }
      box(x + .01, 1.0, z - .2, x + .03, 1.55, z + .2, w, 'b', { open: true }); for (const y of [1.08, 1.27]) { box(x + .1, y, z - .215, x + .108, y + .035, z + .215, DARK, 'b', { open: true }); box(x + .104, y - .005, z - .03, x + .118, y + .04, z + .03, STEEL, 'b', { open: true }); } } }

  // ---- in front: a cooler, a crate to sit on, a stool, a mat ----
  { const x = .72, z = 1.7; box(x - .19, .02, z - .31, x + .19, .33, z + .31, WHITE, 'd'); box(x - .205, .33, z - .325, x + .205, .4, z + .325, BLUE); for (const s of [-1, 1]) { box(x - .06, .24, z + s * .31 - .02, x + .06, .27, z + s * .31 + .02, BLUE, '', { open: true }); } turned([x + .19, .07, z - .22], 'x', [[0, .017], [.02, .017]], 8, BLUE); box(x + .2, .3, z - .05, x + .212, .37, z + .05, WHITE, '', { open: true }); }
  crate(.55, 0, .72, .22, .4, .27, BENCH); box(.32, .4, .44, .78, .42, 1.0, BENCH, 'd', { open: true });
  { const x = -.42, z = -.78; turned([x, .62, z], 'y', [[0, .17], [.02, .175], [.05, .175], [.06, .165]], 16, DARK); for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + .5, c = Math.cos(g), s = Math.sin(g); k.bar([x + c * .1, .62, z + s * .1], [x + c * .21, 0, z + s * .21], .013, STEEL, 6); }
    const c: P3[] = Array.from({ length: 17 }, (_, q) => { const g = q / 16 * 2 * Math.PI; return [x + .165 * Math.cos(g), .26, z + .165 * Math.sin(g)]; }); cord(c, .008, STEEL, 5); solids.push({ lo: [x - .14, .62, z - .14], hi: [x + .14, .68, z + .14] }); }
  sheet([-.84, .012, -1.5], [-.1, .012, -1.5], [-.84, .012, .7], [0, 1, 0], RUBBER, 4, 10);

  // ---- the hose, on its hook on the front post by the path, and the tap under it ----
  { const x = HX - .06, z = HZ + .005, y = 1.32; k.bar([x - .06, y + .16, z], [x - .06, y + .19, z + .2], .012, STEEL); k.bar([x + .06, y + .16, z], [x + .06, y + .19, z + .2], .012, STEEL); box(x - .1, y + .1, z - .002, x + .1, y + .22, z + .008, STEEL, 'l', { open: true });
    for (let i = 0; i < 6; i++) { const R = .225 + (i % 3) * .013, zz = z + .035 + i * .024, drop = .012 * (i % 2); const c: P3[] = Array.from({ length: 25 }, (_, q) => { const g = q / 24 * 2 * Math.PI; return [x + R * Math.cos(g) * .92, y - .03 - drop + R * Math.sin(g) * 1.12, zz]; }); cord(c, .0115, HOSE, 6); }
    cord([[x - .19, y - .1, z + .1], [x - .2, .7, z + .12], [x - .16, .52, z + .1], [x - .02, .5, z + .1], [x, .56, z + .085]], .0115, HOSE, 6); cord([[x + .19, y - .15, z + .13], [x + .24, .4, z + .17], [x + .2, .06, z + .2], [x + .05, -.07, z + .32], [x - .25, -.075, z + .4], [x - .5, -.075, z + .3]], .0115, HOSE, 6); turned([x - .5, -.075, z + .3], 'z', [[-.1, .008], [-.05, .017], [0, .014]], 7, BRASS);
    k.bar([x, -.1, z + .03], [x, .6, z + .03], .013, STEEL, 6); turned([x, .56, z + .02], 'z', [[0, .016], [.07, .016], [.075, .021], [.09, .021]], 8, BRASS); turned([x, .6, z + .05], 'y', [[0, .006], [.03, .006]], 6, BRASS); k.bar([x - .03, .632, z + .05], [x + .03, .632, z + .05], .006, RED, 5); }

  // ---- the lamp: an enamel shade on a cord ----
  { const [x, y, z] = LAMP; cord([[x, roofAt(x) - .02, z], [x, y + .19, z]], .006, DARK); turned([x, y, z], 'y', [[.11, .028], [.19, .024], [.2, .012]], 12, DARK); turned([x, y, z], 'y', [[-.035, .205], [-.03, .2], [.045, .12], [.11, .045], [.125, .028]], 24, ENAMEL, false); turned([x, y, z], 'y', [[.12, .024], [.106, .042], [.041, .117], [-.034, .198]], 24, INSIDE, false, true);
    turned([x, y, z], 'y', [[-.052, .004], [-.045, .02], [-.02, .034], [.01, .034], [.05, .02], [.08, .016]], 12, GLOW); }

  // ---- the wall: an outline for every part, and the tools ----
  const W = -HX + T + .004;
  /** Paint along a closed line on the back wall, as wide as a brush. */
  const line = (p: [number, number][], w = .011) => { const q = k.n, n = p.length; for (let i = 0; i <= n; i++) { const a = p[(i + n - 1) % n], b = p[i % n], c = p[(i + 1) % n], dz = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dz, dy) || 1; for (const s of [-1, 1]) k.v(W, b[1] - dz / l * w * s, b[0] + dy / l * w * s, 1, 0, 0, b[0] + s * .01, b[1], CREAM); }
    for (let i = 0; i < n; i++) k.quad(q + 2 * i, q + 2 * i + 1, q + 2 * i + 3, q + 2 * i + 2); };
  const ring = (z: number, y: number, r: number, n = 36): [number, number][] => Array.from({ length: n }, (_, i) => [z + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
  /** A ride plate's edge, bow end up. */
  const plateEdge = (z: number, y: number, h: number, more: number): [number, number][] => { const a = .15 + more, b = .13 + more, t = h / 2 + more, out: [number, number][] = []; const turn = (cz: number, cy: number, r: number, from: number) => { for (let i = 0; i <= 5; i++) { const g = from + i * Math.PI / 10; out.push([cz + r * Math.cos(g), cy + r * Math.sin(g)]); } };
    turn(z + a - .05, y + t - .05, .05, 0); turn(z - a + .05, y + t - .05, .05, Math.PI / 2); turn(z - b + .025, y - t + .025, .025, Math.PI); turn(z + b - .025, y - t + .025, .025, 1.5 * Math.PI); return out; };
  const RY = 1.6, wheels = [.98, .68, .38], ringZ = .08, plates = [-.36, -.76, -1.16], tall = [.36, .43, .5];
  for (const z of [...wheels, ringZ]) { line(ring(z, RY, .126)); k.bar([W, RY + .132, z], [W + .05, RY + .138, z], .004, STEEL); } plates.forEach((z, i) => { line(plateEdge(z, RY - .02, tall[i], .022)); k.bar([W, RY + tall[i] / 2 - .02, z], [W + .04, RY + tall[i] / 2 - .015, z], .004, STEEL); });
  // Tools between them and the bench, and on the rail above.
  const wrench = (z: number, y: number, l: number, w: Look = STEEL) => { box(W, y - l, z - .008, W + .008, y, z + .008, w, 'b', { open: true }); turned([W, y, z], 'x', [[0, l * .085], [.01, l * .085]], 9, w); turned([W, y - l, z], 'x', [[0, l * .1], [.01, l * .1]], 9, w); };
  for (let i = 0; i < 7; i++) wrench(.98 - i * .06, 1.375 - (i % 2) * .004, .2 - i * .015);
  for (let i = 0; i < 5; i++) { const z = .42 - i * .055, w = [RED, YELLOW, BLUE, RED, DARK][i]; turned([W + .02, 1.29, z], 'y', [[0, .009], [.012, .014], [.075, .014], [.085, .01]], 8, w); turned([W + .02, 1.17 + i * .006, z], 'y', [[0, .004], [.12 - i * .006, .004]], 5, STEEL); }
  { const z = -1.52; turned([W + .02, 1.22, z], 'y', [[0, .013], [.3, .012]], 8, BENCH); box(W, 1.5, z - .065, W + .04, 1.55, z + .055, DARK, 'b', { open: true }); const h = -1.76; for (const s of [-1, 1]) { k.bar([W + .015, 1.22, h + s * .045], [W + .015, 1.42, h + s * .01], .009, RED, 6); k.bar([W + .015, 1.42, h + s * .01], [W + .015, 1.5, h + s * .004], .008, STEEL, 6); } }
  // A saw on the rail, a coil of cord, and a clamp.
  { const y = 1.98, x = -HX + T + .05; cord([[x, y - .02, -1.95], [x, y - .02, -2.3], [x, y - .16, -2.3]], .006, STEEL); k.bar([x, y - .16, -1.95], [x, y - .16, -2.3], .004, STEEL, 4); box(x - .012, y - .2, -1.95, x + .012, y - .01, -1.915, RED, '', { open: true });
    for (let i = 0; i < 3; i++) cord(ring(-2.55, y - .17, .11 + i * .008, 18).concat([[-2.55 + .11 + i * .008, y - .17]]).map(([z, yy]): P3 => [x + i * .014, yy, z]), .006, YELLOW, 5); }
  const body = k.m;

  // ---- what hangs in the outlines ----
  const hang = (key: string, draw: () => void) => { const from = k.m; draw(); hung.push({ key, from, count: k.m - from }); };
  const wheel = (z: number, step: number) => {
    const x = W + .03, y = RY, wide = [1.62, 1.42, 1.2][step + 1], rise = [.032, .038, .046][step + 1];
    turned([x - .02, y, z], 'x', [[0, .024], [.05, .026], [.075, .014], [.08, .001]], 12, STEEL);
    // Each blade winds round the hub and leans the more, the more pitch it has.
    for (let b = 0; b < 4; b++) for (const s of [1, -1]) { const o = k.n, N = 7; for (let i = 0; i <= N; i++) for (const r of [.022, .064, .108]) { const u = i / N, g = b * Math.PI / 2 + u * wide + (r - .022) * 6, xx = x + .03 - u * rise * (.5 + r * 7), n: P3 = [s, s * -.75 * Math.cos(g) * .8, s * .75 * Math.sin(g) * .8]; k.v(xx + s * .001, y + r * Math.sin(g), z + r * Math.cos(g), ...n, u, r * 4, STEEL); }
      for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const q = o + i * 3 + j; k.quad(q, q + 3, q + 4, q + 1); } }
  };
  wheels.forEach((z, i) => hang(['wheel-1', 'wheel0', 'wheel1'][i], () => wheel(z, i - 1)));
  plates.forEach((z, i) => hang(['plate-1', 'plate0', 'plate1'][i], () => {
    const y = RY - .02, h = tall[i], e = plateEdge(z, y, h, 0), x = W + .022, c = k.v(x, y, z, 1, 0, 0, 0, 0, STEEL), q = k.n;
    for (const [zz, yy] of e) k.v(x, yy, zz, 1, 0, 0, zz, yy, STEEL); for (let j = 0; j < e.length; j++) k.face(c, q + j, q + (j + 1) % e.length);
    for (let j = 0; j < e.length; j++) { const a = e[j], b = e[(j + 1) % e.length], n: P3 = [0, b[0] - a[0] < 0 ? 1 : -1, 0]; const m: P3 = [0, a[1] + b[1] - 2 * y > 0 ? 1 : -1, (a[0] + b[0] - 2 * z) * 6]; k.flat([x, a[1], a[0]], [x, b[1], b[0]], [x - .014, b[1], b[0]], [x - .014, a[1], a[0]], n[1] ? m : m, STEEL); }
    for (const s of [-.07, -.035, 0, .035, .07]) box(x, y - h / 2 + .06, z + s - .005, x + .007, y + h / 2 - .07, z + s + .005, STEEL, 'b', { open: true });
    for (const [zz, yy] of [[-.12, h / 2 - .045], [.12, h / 2 - .045], [-.105, -h / 2 + .04], [.105, -h / 2 + .04]]) turned([x, y + yy, z + zz], 'x', [[0, .011], [.003, .011]], 9, DARK);
  }));
  return { kit: k, hung, solids, body };
}

/** What is left of it from far away: the slab, three walls, the roof, and the dark inside. */
export function farShed(): Kit {
  const k = new Kit(), b = (x: number, y: number, z: number, hx: number, hy: number, hz: number, w: Look, skip = '') => k.box(x, y, z, hx, hy, hz, 0, w, skip);
  b(.06, -.2, 0, HX + .18, .2, HZ + .12, SLAB, 'd'); b(-HX, BACK / 2, 0, .02, BACK / 2, HZ, OUTSIDE, 'fd'); b(0, BACK / 2, -HZ, HX - .05, BACK / 2 + .08, .02, OUTSIDE, 'd'); b(-1, BACK / 2, HZ, .6, BACK / 2, .02, OUTSIDE, 'd');
  k.flat([-HX + .03, 0, HZ], [-HX + .03, 0, -HZ], [-HX + .03, BACK, -HZ], [-HX + .03, BACK, HZ], [1, 0, 0], BOARDS, .3); b(-1.25, .8, -.65, .33, .1, 1.7, BENCH, 'bd');
  for (const z of [-HZ + .06, HZ - .06]) b(HX - .06, 1.3, z, .06, 1.3, .06, FRAME, 'td');
  const s = .14; k.flat([-1.8, BACK, -HZ - .22], [2.02, FRONT + .08, -HZ - .22], [2.02, FRONT + .08, HZ + .22], [-1.8, BACK, HZ + .22], [-s, 1, 0], ROOF); b(HX - .06, FRONT - .1, 0, .08, .1, HZ, FRAME); b(-.42, .6, -2.5, .36, .55, .23, RED, 'd');
  return k;
}
