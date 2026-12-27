// The shapes of the small things along the water and of the cars. All drawn here from plain measures; no make or model of anything is meant.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { rng } from '../../core/types.ts';
import { BRAKE, CLOTH, CONCRETE, GLASS, Kit, LAMP, PLAIN, ROCK, SHINY, WOOD, type Look, type P3, type RGB } from './kit.ts';
import { OWN, Shapes } from './props.ts';

export const TIMBER: Look = { l: WOOD, c: [.2, .162, .12] }, PALE: Look = { l: CONCRETE, c: [.38, .365, .33] }, WHITE: Look = { l: CONCRETE, c: [.62, .62, .59] }, RUBBER: Look = { l: CONCRETE, c: [.022, .022, .024] };
const STEEL: Look = { l: CONCRETE, c: [.42, .44, .45], k: SHINY, p: 95 }, BLACK: Look = { l: CONCRETE, c: [.03, .031, .033] }, WARM: Look = { l: CONCRETE, c: [1, .72, .42], k: LAMP, p: 28 }, MINE: Look = { l: CONCRETE, c: OWN }, DARK: Look = { l: CONCRETE, c: [.012, .012, .013] };

/** A boulder: the hull of a few points on a squashed ball, so its faces are flat and its edges sharp, like blasted limestone. */
function boulder(k: Kit, seed: number) {
  const r = rng(seed), p: THREE.Vector3[] = []; for (let i = 0; i < 15; i++) { const y = 1 - 2 * (i + .5) / 15, a = i * 2.39996 + r() * .5, q = Math.sqrt(1 - y * y), s = .82 + r() * .3; p.push(new THREE.Vector3(Math.cos(a) * q * s, y * .72 * s, Math.sin(a) * q * s * .86)); }
  const g = new ConvexGeometry(p), P = g.getAttribute('position'), N = g.getAttribute('normal'); const w: Look = { l: ROCK, c: OWN };
  for (let i = 0; i < Math.min(P.count, 96); i += 3) { const id = [0, 1, 2].map(j => { const x = P.getX(i + j), y = P.getY(i + j), z = P.getZ(i + j), m = .28, nx = N.getX(i) * (1 - m) + x * m, ny = N.getY(i) * (1 - m) + y * m, nz = N.getZ(i) * (1 - m) + z * m, ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)); return k.v(x, y, z, nx, ny, nz, ax > ay && ax > az ? z : x, ay > ax && ay > az ? z : y, w, .55 + .45 * Math.min(1, Math.max(0, y + .75))); }); k.face(id[0], id[1], id[2]); }
}

/** One slice of a car: x, bottom, waist, roof, half width at the waist, half width at the roof. `s` marks a slice whose upper part is solid, not windows. */
type Slice = [x: number, low: number, waist: number, roof: number, half: number, top: number, s?: number];
interface CarSpec { len: number; slices: Slice[]; wheels: number[]; r: number }
const CARS: CarSpec[] = [
  { len: 4.7, r: .33, wheels: [1.45, -1.35], slices: [[2.32, .32, .62, .62, .72, .72], [2.1, .22, .74, .74, .9, .86], [.95, .2, .93, .93, .92, .84], [.25, .2, .95, 1.42, .93, .66], [-1, .2, .97, 1.43, .93, .66], [-1.75, .22, .98, .98, .91, .8], [-2.3, .34, .92, .92, .84, .78]] },   // saloon
  { len: 4.1, r: .33, wheels: [1.25, -1.2], slices: [[2.02, .3, .62, .62, .72, .72], [1.85, .22, .78, .78, .88, .84], [.95, .2, .95, .95, .9, .82], [.25, .2, .97, 1.5, .9, .66], [-1.3, .2, 1, 1.47, .9, .64], [-1.95, .24, .98, 1.02, .87, .8], [-2.05, .34, .7, .7, .84, .84]] },   // hatchback
  { len: 4.8, r: .38, wheels: [1.45, -1.4], slices: [[2.36, .36, .72, .72, .78, .78], [2.2, .28, .96, .96, .95, .9], [1.05, .26, 1.08, 1.08, .97, .88], [.45, .26, 1.1, 1.72, .97, .72], [-1.75, .26, 1.12, 1.74, .97, .72], [-2.25, .3, 1.1, 1.14, .94, .86], [-2.38, .4, .8, .8, .9, .9]] },  // tall family car
  { len: 5.7, r: .4, wheels: [1.85, -1.75], slices: [[2.85, .42, .85, .85, .85, .85], [2.65, .34, 1.06, 1.06, .98, .94], [1.35, .3, 1.16, 1.16, 1, .92], [.75, .3, 1.18, 1.84, 1, .74], [-.75, .3, 1.18, 1.85, 1, .74], [-.95, .3, 1.18, 1.2, 1, .98], [-2.8, .36, 1.17, 1.17, .98, .97]] },   // pickup
  { len: 5.6, r: .36, wheels: [1.75, -1.7], slices: [[2.75, .34, .8, .8, .85, .85], [2.55, .26, 1.08, 1.08, 1, .95], [2, .24, 1.2, 1.2, 1.02, .95], [1.25, .24, 1.25, 2.15, 1.02, .88], [.35, .24, 1.25, 2.25, 1.02, .9, 1], [-2.6, .24, 1.25, 2.25, 1.02, .9, 1], [-2.75, .3, 1.25, 2.2, 1, .88, 1]] },    // van
  { len: 7.6, r: .45, wheels: [2.7, -2.1], slices: [[3.75, .45, 1.2, 1.2, .98, .98], [3.55, .4, 1.35, 1.35, 1.05, 1], [3.1, .4, 1.45, 2.35, 1.05, .92], [1.95, .4, 1.45, 2.4, 1.05, .92], [1.9, .75, 1.5, 3.35, 1.22, 1.22, 1], [-3.7, .75, 1.5, 3.35, 1.22, 1.22, 1], [-3.75, .75, 1.5, 3.35, 1.22, 1.22, 1]] },   // box lorry
  { len: 12, r: .5, wheels: [3.7, -2.9], slices: [[6, .4, 1.15, 2.8, 1.15, 1.1], [5.85, .35, 1.2, 3.1, 1.27, 1.2], [3, .35, 1.25, 3.15, 1.27, 1.22], [0, .35, 1.25, 3.15, 1.27, 1.22], [-3, .35, 1.25, 3.15, 1.27, 1.22], [-5.8, .35, 1.25, 3.15, 1.27, 1.22], [-6, .4, 1.3, 3.05, 1.24, 1.18, 1]] },   // bus
  { len: 16, r: .5, wheels: [6.6, 3.4, -5.2, -6.6], slices: [[8, .5, 1.6, 1.6, 1, 1], [7.7, .45, 1.8, 2.7, 1.2, 1.05], [6.9, .45, 1.8, 3.5, 1.22, 1.1], [5.2, .45, 1.8, 3.55, 1.22, 1.1, 1], [4.6, 1.05, 1.8, 4, 1.27, 1.27, 1], [-7.9, 1.05, 1.8, 4, 1.27, 1.27, 1], [-8, 1.05, 1.8, 4, 1.27, 1.27, 1]] },   // long lorry
];
export const LENGTHS = CARS.map(c => c.len);
function car(k: Kit, s: CarSpec, fine: boolean) {
  const paint: Look = { l: CONCRETE, c: OWN, k: SHINY, p: 40 }, box: Look = { l: CONCRETE, c: [.72, .72, .7], k: SHINY, p: 120 }, glass: Look = { l: CONCRETE, c: [.01, .01, .01], k: GLASS }, S = fine ? s.slices : s.slices.filter((_, i) => i !== 1), all = s.slices, big = s.len > 7 && s.len < 9 || s.len > 14;
  const quad = (a: P3, b: P3, c: P3, d: P3, w: Look, ao = 1) => { const u = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), v = new THREE.Vector3(d[0] - b[0], d[1] - b[1], d[2] - b[2]), n = u.cross(v); if (n.lengthSq() < 1e-6) return; n.normalize(); const mx = (a[1] + b[1] + c[1] + d[1]) / 4, mz = (a[2] + b[2] + c[2] + d[2]) / 4, out = Math.abs(n.z) > .3 ? n.z * mz : Math.abs(n.y) > .15 ? n.y * (mx > .5 ? 1 : -1) : n.x * (a[0] + b[0] + c[0] + d[0]); if (out < 0) n.negate(); k.flat(a, b, c, d, [n.x, n.y, n.z], w, ao); };
  for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1], load = big && !!a[6] && !!b[6], w = load ? box : paint;
    for (const e of [-1, 1]) { const mid = (q: Slice) => q[1] + (q[2] - q[1]) * .55;
      if (fine) { quad([a[0], a[1], e * a[4] * .94], [b[0], b[1], e * b[4] * .94], [b[0], mid(b), e * b[4]], [a[0], mid(a), e * a[4]], w, .7); quad([a[0], mid(a), e * a[4]], [b[0], mid(b), e * b[4]], [b[0], b[2], e * b[4] * .97], [a[0], a[2], e * a[4] * .97], w); }
      else quad([a[0], a[1], e * a[4]], [b[0], b[1], e * b[4]], [b[0], b[2], e * b[4] * .97], [a[0], a[2], e * a[4] * .97], w, .85);
      if (a[3] - a[2] > .1 || b[3] - b[2] > .1) quad([a[0], a[2], e * a[4] * .97], [b[0], b[2], e * b[4] * .97], [b[0], b[3], e * b[5]], [a[0], a[3], e * a[5]], a[6] || b[6] ? w : glass); }
    quad([a[0], a[3], -a[5]], [a[0], a[3], a[5]], [b[0], b[3], b[5]], [b[0], b[3], -b[5]], Math.abs(a[3] - b[3]) > .3 && !load ? glass : w); }
  for (const [q, d] of [[S[0], 1], [S[S.length - 1], -1]] as [Slice, number][]) { k.flat([q[0], q[1], -q[4] * .94], [q[0], q[1], q[4] * .94], [q[0], q[2], q[4] * .97], [q[0], q[2], -q[4] * .97], [d, 0, 0], big && d < 0 ? box : paint, .8); if (q[3] - q[2] > .1) k.flat([q[0], q[2], -q[4] * .97], [q[0], q[2], q[4] * .97], [q[0], q[3], q[5]], [q[0], q[3], -q[5]], [d, .1, 0], big ? box : glass); 
    const y = q[1] + (q[2] - q[1]) * .62, h = .07; for (const e of [-1, 1]) k.flat([q[0] + d * .015, y - h, e * q[4] * .55], [q[0] + d * .015, y - h, e * q[4] * .93], [q[0] + d * .015, y + h, e * q[4] * .93], [q[0] + d * .015, y + h, e * q[4] * .55], [d, 0, 0], d > 0 ? { l: CONCRETE, c: [1, .95, .85], k: LAMP, p: 40 } : { l: CONCRETE, c: [.3, .01, .01], k: BRAKE, p: 24 }); }
  for (const x of s.wheels) for (const e of [-1, 1]) { const z = e * (s.len > 7 ? 1.12 : all[3][4] + .015), n = fine ? 8 : 4, r = s.r, hub: Look = { l: CONCRETE, c: [.32, .33, .34], k: SHINY, p: 110 }; for (const [R, w, o] of (fine ? [[r, RUBBER, 0], [r * .6, hub, .012]] : [[r, RUBBER, 0]]) as [number, Look, number][]) { const id: number[] = []; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 2 * Math.PI; id.push(k.v(x + Math.cos(a) * R, r + Math.sin(a) * R, z + e * o, 0, 0, e, 0, 0, w)); } for (let i = 1; i + 1 < n; i++) k.face(id[0], id[i], id[i + 1]); } }
  if (fine) k.flat([S[0][0], .2, -S[2][4] * .85], [S[6][0], .2, -S[2][4] * .85], [S[6][0], .2, S[2][4] * .85], [S[0][0], .2, S[2][4] * .85], [0, 1, 0], DARK, .1);
}

export function makeShapes() {
  const s = new Shapes(), id = {
    woodPile: s.add([420, k => k.post(0, 0, -1.9, 1, .15, .13, 10, TIMBER, 'cone', WHITE)]),                 // its head is at y 1 times the size, so docks of any height can use it
    flatPile: s.add([420, k => k.post(0, 0, -1.9, 1, .16, .145, 10, TIMBER, 'flat', { l: WOOD, c: [.36, .31, .25] })]),
    pale: s.add([460, k => k.post(0, 0, -1.9, 1, .2, .2, 10, PALE, 'cone', WHITE)]),
    rocks: [3, 8, 21, 34].map(n => s.add([330, k => boulder(k, n)])),
    king: s.add([240, k => k.box(0, -.3, 0, .075, 1.38, .17, 0, { l: CONCRETE, c: [.33, .305, .26] }, 'bd')]),
    ladder: s.add([170, k => { for (const e of [-.22, .22]) k.bar([.12, -.9, e], [.12, 1.75, e], .022, STEEL, 3); for (let i = 0; i < 5; i++) k.bar([.12, -.55 + i * .36, -.22], [.12, -.55 + i * .36, .22], .017, STEEL, 3); }]),
    fender: s.add([260, k => k.post(.16, 0, -.35, 1.05, .19, .19, 9, RUBBER, 'flat')]),
    bollard: s.add([190, k => { k.post(0, 0, 0, .34, .15, .13, 6, { l: CONCRETE, c: [.5, .36, .03] }, 'none'); k.post(0, 0, .32, .46, .2, .22, 6, { l: CONCRETE, c: [.5, .36, .03] }, 'flat'); }]),
    cleat: s.add([75, k => { k.box(0, .04, 0, .06, .04, .035, 0, STEEL, 'd'); k.bar([-.15, .1, 0], [.15, .1, 0], .016, STEEL); }]),
    power: s.add([230, k => { k.box(0, .5, 0, .12, .5, .1, 0, { l: CONCRETE, c: [.68, .69, .69] }, 'd'); k.box(0, 1.06, 0, .11, .06, .09, 0, WARM, 'd'); }]),
    bent: s.add([150, k => k.box(0, 0, 0, .13, .12, .5, 0, { l: WOOD, c: [.2, .165, .125] }, 't', undefined, .6)]),
    lift: s.add([120, k => { for (const x of [-1.9, 1.9]) { for (const z of [-1.7, 1.7]) { k.post(x, z, -1.9, 2.5, .15, .14, 7, TIMBER, 'cone', WHITE); k.bar([x * .93, .72, z * .84], [x * .93, 2.35, z * .84], .012, STEEL, 3); } k.box(x, 2.45, 0, .09, .12, 1.85, 0, STEEL); k.box(x * .93, .68, 0, .08, .1, 1.5, 0, STEEL); k.box(x, 2.66, 1.35, .13, .11, .2, 0, WHITE, 'd'); } for (const z of [-.62, .62]) k.box(0, .88, z, 1.95, .07, .1, 0, { l: WOOD, c: [.3, .27, .22] }); }],
      [380, k => { for (const x of [-1.9, 1.9]) { for (const z of [-1.7, 1.7]) k.post(x, z, -1.2, 2.5, .15, .14, 4, TIMBER, 'none'); k.box(x, 2.45, 0, .09, .12, 1.85, 0, STEEL, 'fd'); k.box(x * .93, .68, 0, .08, .1, 1.5, 0, STEEL, 'frld'); } }]),
    umbrella: s.add([150, k => { const n = 8, cl: Look = { l: CONCRETE, c: OWN, k: CLOTH }, w: Look = { l: CONCRETE, c: [.76, .75, .71], k: CLOTH }; canopy(k, n, cl, w, true); k.bar([0, 0, 0], [0, 2.05, 0], .025, WHITE, 3); for (const z of [-.75, .75]) lounger(k, z, true); }], [700, k => { canopy(k, 6, { l: CONCRETE, c: OWN, k: CLOTH }, { l: CONCRETE, c: [.76, .75, .71], k: CLOTH }, false); k.bar([0, 0, 0], [0, 2.05, 0], .03, WHITE, 3); for (const z of [-.75, .75]) lounger(k, z, false); }]),
    lamp: s.add([520, k => { k.post(0, 0, 0, 3.5, .055, .04, 5, BLACK, 'none'); k.post(0, 0, 3.5, 3.72, .11, .15, 6, WARM, 'none'); k.post(0, 0, 3.72, 3.78, .24, .2, 6, BLACK, 'none'); }]),
    bench: s.add([130, k => { k.box(0, .44, 0, .8, .03, .22, 0, { l: WOOD, c: [.3, .2, .12] }, ''); k.box(0, .72, -.22, .8, .14, .02, 0, { l: WOOD, c: [.3, .2, .12] }, 'd'); for (const x of [-.6, .6]) k.box(x, .2, 0, .04, .2, .2, 0, BLACK, 'td'); }]),
    rail: s.add([230, k => { for (const x of [-1, 1]) k.bar([x, 0, 0], [x, 1.02, 0], .025, STEEL, 3); for (const y of [.35, .68, 1.04]) k.bar([-2, y, 0], [2, y, 0], y > 1 ? .028 : .014, STEEL, 3); }]),
    guard: s.add([150, k => { for (const x of [-3, -1, 1, 3]) k.box(x, .32, .12, .05, .34, .07, 0, { l: CONCRETE, c: [.36, .37, .37] }, 'dt'); }]),
    glowPost: s.add([240, k => { k.box(0, .42, 0, .07, .42, .07, 0, BLACK, 'dt'); k.box(0, .87, 0, .07, .045, .07, 0, WARM, 'dt'); k.box(0, .93, 0, .08, .015, .08, 0, BLACK); }]),
    ring: s.add([140, k => { k.bar([0, 0, 0], [0, 1.55, 0], .03, WHITE, 3); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI, b = (i + 1) / 8 * 2 * Math.PI, w: Look = { l: CONCRETE, c: i % 2 ? [.75, .73, .7] : [.62, .09, .02] }, p = (t: number, r: number): P3 => [.06, 1.25 + Math.sin(t) * r, Math.cos(t) * r]; k.flat(p(a, .2), p(b, .2), p(b, .36), p(a, .36), [1, 0, 0], w); } }]),
    cars: CARS.map(c => s.add([110, k => car(k, c, true)], [1500, k => car(k, c, false)])),
  }; void PLAIN; void MINE; return { shapes: s, id };
}
function canopy(k: Kit, n: number, a: Look, b: Look, edge: boolean) { const R = 1.35, y = 1.98, t = 2.42; for (let i = 0; i < n; i++) { const p = i / n * 2 * Math.PI, q = (i + 1) / n * 2 * Math.PI, m = (p + q) / 2, w = i % 2 ? b : a, A: P3 = [Math.cos(p) * R, y, Math.sin(p) * R], B: P3 = [Math.cos(q) * R, y, Math.sin(q) * R], N: P3 = [Math.cos(m) * .32, .95, Math.sin(m) * .32];
    k.face(k.v(...A, ...N, 0, 0, w), k.v(...B, ...N, 1, 0, w), k.v(0, t, 0, ...N, .5, 1, w)); k.face(k.v(...A, 0, -1, 0, 0, 0, w, .8), k.v(...B, 0, -1, 0, 1, 0, w, .8), k.v(0, t - .02, 0, 0, -1, 0, .5, 1, w, .8)); if (edge) { k.flat(A, B, [B[0], y - .14, B[2]], [A[0], y - .14, A[2]], [Math.cos(m), .05, Math.sin(m)], w); } } }
function lounger(k: Kit, z: number, fine: boolean) { const w: Look = { l: CONCRETE, c: [.7, .7, .67] }, m: Look = { l: CONCRETE, c: OWN }; if (fine) k.box(.25, .2, z, .62, .1, .3, 0, w, 'd', m); else k.flat([-.37, .3, z - .3], [.87, .3, z - .3], [.87, .3, z + .3], [-.37, .3, z + .3], [0, 1, 0], w);
  k.flat([-.37, .3, z - .3], [-.37, .3, z + .3], [-.86, .74, z + .3], [-.86, .74, z - .3], [.66, .75, 0], fine ? m : w); if (fine) k.flat([-.38, .26, z - .3], [-.38, .26, z + .3], [-.88, .72, z + .3], [-.88, .72, z - .3], [-.66, -.75, 0], w); }
export type Ids = ReturnType<typeof makeShapes>['id']; export type { RGB };
