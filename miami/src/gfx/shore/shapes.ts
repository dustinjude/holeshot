// The shapes of the small things along the water and of the cars. All drawn here from plain measures; no make or model of anything is meant.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { rng } from '../../core/types.ts';
import { BRAKE, CLOTH, CONCRETE, GLASS, Kit, LAMP, ROCK, SHINY, WOOD, type Look, type P3, type RGB } from './kit.ts';
import { OWN, Shapes } from './props.ts';

export const TIMBER: Look = { l: WOOD, c: [0.2, 0.162, 0.12] },
  PALE: Look = { l: CONCRETE, c: [0.38, 0.365, 0.33] },
  WHITE: Look = { l: CONCRETE, c: [0.62, 0.62, 0.59] },
  RUBBER: Look = { l: CONCRETE, c: [0.022, 0.022, 0.024] };
const STEEL: Look = { l: CONCRETE, c: [0.42, 0.44, 0.45], k: SHINY, p: 95 },
  BLACK: Look = { l: CONCRETE, c: [0.03, 0.031, 0.033] },
  WARM: Look = { l: CONCRETE, c: [1, 0.72, 0.42], k: LAMP, p: 28 },
  DARK: Look = { l: CONCRETE, c: [0.012, 0.012, 0.013] };

/** A boulder: the hull of a few points on a squashed ball, so its faces are flat and its edges sharp, like blasted limestone. */
function boulder(k: Kit, seed: number) {
  const r = rng(seed),
    p: THREE.Vector3[] = [];
  for (let i = 0; i < 15; i++) {
    const y = 1 - (2 * (i + 0.5)) / 15,
      a = i * 2.39996 + r() * 0.5,
      q = Math.sqrt(1 - y * y),
      s = 0.82 + r() * 0.3;
    p.push(new THREE.Vector3(Math.cos(a) * q * s, y * 0.72 * s, Math.sin(a) * q * s * 0.86));
  }
  const g = new ConvexGeometry(p),
    P = g.getAttribute('position'),
    N = g.getAttribute('normal');
  const w: Look = { l: ROCK, c: OWN };
  for (let i = 0; i < Math.min(P.count, 96); i += 3) {
    const id = [0, 1, 2].map(j => {
      const x = P.getX(i + j),
        y = P.getY(i + j),
        z = P.getZ(i + j),
        m = 0.28,
        nx = N.getX(i) * (1 - m) + x * m,
        ny = N.getY(i) * (1 - m) + y * m,
        nz = N.getZ(i) * (1 - m) + z * m,
        ax = Math.abs(N.getX(i)),
        ay = Math.abs(N.getY(i)),
        az = Math.abs(N.getZ(i));
      return k.v(x, y, z, nx, ny, nz, ax > ay && ax > az ? z : x, ay > ax && ay > az ? z : y, w, 0.55 + 0.45 * Math.min(1, Math.max(0, y + 0.75)));
    });
    k.face(id[0], id[1], id[2]);
  }
}

/** One slice of a car: x, bottom, waist, roof, half width at the waist, half width at the roof. `s` marks a slice whose upper part is solid, not windows. */
type Slice = [x: number, low: number, waist: number, roof: number, half: number, top: number, s?: number];
interface CarSpec {
  len: number;
  slices: Slice[];
  wheels: number[];
  r: number;
}
const CARS: CarSpec[] = [
  {
    len: 4.7,
    r: 0.33,
    wheels: [1.45, -1.35],
    slices: [
      [2.32, 0.32, 0.62, 0.62, 0.72, 0.72],
      [2.1, 0.22, 0.74, 0.74, 0.9, 0.86],
      [0.95, 0.2, 0.93, 0.93, 0.92, 0.84],
      [0.25, 0.2, 0.95, 1.42, 0.93, 0.66],
      [-1, 0.2, 0.97, 1.43, 0.93, 0.66],
      [-1.75, 0.22, 0.98, 0.98, 0.91, 0.8],
      [-2.3, 0.34, 0.92, 0.92, 0.84, 0.78],
    ],
  }, // saloon
  {
    len: 4.1,
    r: 0.33,
    wheels: [1.25, -1.2],
    slices: [
      [2.02, 0.3, 0.62, 0.62, 0.72, 0.72],
      [1.85, 0.22, 0.78, 0.78, 0.88, 0.84],
      [0.95, 0.2, 0.95, 0.95, 0.9, 0.82],
      [0.25, 0.2, 0.97, 1.5, 0.9, 0.66],
      [-1.3, 0.2, 1, 1.47, 0.9, 0.64],
      [-1.95, 0.24, 0.98, 1.02, 0.87, 0.8],
      [-2.05, 0.34, 0.7, 0.7, 0.84, 0.84],
    ],
  }, // hatchback
  {
    len: 4.8,
    r: 0.38,
    wheels: [1.45, -1.4],
    slices: [
      [2.36, 0.36, 0.72, 0.72, 0.78, 0.78],
      [2.2, 0.28, 0.96, 0.96, 0.95, 0.9],
      [1.05, 0.26, 1.08, 1.08, 0.97, 0.88],
      [0.45, 0.26, 1.1, 1.72, 0.97, 0.72],
      [-1.75, 0.26, 1.12, 1.74, 0.97, 0.72],
      [-2.25, 0.3, 1.1, 1.14, 0.94, 0.86],
      [-2.38, 0.4, 0.8, 0.8, 0.9, 0.9],
    ],
  }, // tall family car
  {
    len: 5.7,
    r: 0.4,
    wheels: [1.85, -1.75],
    slices: [
      [2.85, 0.42, 0.85, 0.85, 0.85, 0.85],
      [2.65, 0.34, 1.06, 1.06, 0.98, 0.94],
      [1.35, 0.3, 1.16, 1.16, 1, 0.92],
      [0.75, 0.3, 1.18, 1.84, 1, 0.74],
      [-0.75, 0.3, 1.18, 1.85, 1, 0.74],
      [-0.95, 0.3, 1.18, 1.2, 1, 0.98],
      [-2.8, 0.36, 1.17, 1.17, 0.98, 0.97],
    ],
  }, // pickup
  {
    len: 5.6,
    r: 0.36,
    wheels: [1.75, -1.7],
    slices: [
      [2.75, 0.34, 0.8, 0.8, 0.85, 0.85],
      [2.55, 0.26, 1.08, 1.08, 1, 0.95],
      [2, 0.24, 1.2, 1.2, 1.02, 0.95],
      [1.25, 0.24, 1.25, 2.15, 1.02, 0.88],
      [0.35, 0.24, 1.25, 2.25, 1.02, 0.9, 1],
      [-2.6, 0.24, 1.25, 2.25, 1.02, 0.9, 1],
      [-2.75, 0.3, 1.25, 2.2, 1, 0.88, 1],
    ],
  }, // van
  {
    len: 7.6,
    r: 0.45,
    wheels: [2.7, -2.1],
    slices: [
      [3.75, 0.45, 1.2, 1.2, 0.98, 0.98],
      [3.55, 0.4, 1.35, 1.35, 1.05, 1],
      [3.1, 0.4, 1.45, 2.35, 1.05, 0.92],
      [1.95, 0.4, 1.45, 2.4, 1.05, 0.92],
      [1.9, 0.75, 1.5, 3.35, 1.22, 1.22, 1],
      [-3.7, 0.75, 1.5, 3.35, 1.22, 1.22, 1],
      [-3.75, 0.75, 1.5, 3.35, 1.22, 1.22, 1],
    ],
  }, // box lorry
  {
    len: 12,
    r: 0.5,
    wheels: [3.7, -2.9],
    slices: [
      [6, 0.4, 1.15, 2.8, 1.15, 1.1],
      [5.85, 0.35, 1.2, 3.1, 1.27, 1.2],
      [3, 0.35, 1.25, 3.15, 1.27, 1.22],
      [0, 0.35, 1.25, 3.15, 1.27, 1.22],
      [-3, 0.35, 1.25, 3.15, 1.27, 1.22],
      [-5.8, 0.35, 1.25, 3.15, 1.27, 1.22],
      [-6, 0.4, 1.3, 3.05, 1.24, 1.18, 1],
    ],
  }, // bus
  {
    len: 16,
    r: 0.5,
    wheels: [6.6, 3.4, -5.2, -6.6],
    slices: [
      [8, 0.5, 1.6, 1.6, 1, 1],
      [7.7, 0.45, 1.8, 2.7, 1.2, 1.05],
      [6.9, 0.45, 1.8, 3.5, 1.22, 1.1],
      [5.2, 0.45, 1.8, 3.55, 1.22, 1.1, 1],
      [4.6, 1.05, 1.8, 4, 1.27, 1.27, 1],
      [-7.9, 1.05, 1.8, 4, 1.27, 1.27, 1],
      [-8, 1.05, 1.8, 4, 1.27, 1.27, 1],
    ],
  }, // long lorry
];
export const LENGTHS = CARS.map(c => c.len);
function car(k: Kit, s: CarSpec, fine: boolean) {
  const paint: Look = { l: CONCRETE, c: OWN, k: SHINY, p: 40 },
    box: Look = { l: CONCRETE, c: [0.72, 0.72, 0.7], k: SHINY, p: 120 },
    glass: Look = { l: CONCRETE, c: [0.01, 0.01, 0.01], k: GLASS },
    S = fine ? s.slices : s.slices.filter((_, i) => i !== 1),
    all = s.slices,
    big = (s.len > 7 && s.len < 9) || s.len > 14;
  const quad = (a: P3, b: P3, c: P3, d: P3, w: Look, ao = 1) => {
    const u = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
      v = new THREE.Vector3(d[0] - b[0], d[1] - b[1], d[2] - b[2]),
      n = u.cross(v);
    if (n.lengthSq() < 1e-6) return;
    n.normalize();
    const mx = (a[1] + b[1] + c[1] + d[1]) / 4,
      mz = (a[2] + b[2] + c[2] + d[2]) / 4,
      out = Math.abs(n.z) > 0.3 ? n.z * mz : Math.abs(n.y) > 0.15 ? n.y * (mx > 0.5 ? 1 : -1) : n.x * (a[0] + b[0] + c[0] + d[0]);
    if (out < 0) n.negate();
    k.flat(a, b, c, d, [n.x, n.y, n.z], w, ao);
  };
  for (let i = 0; i + 1 < S.length; i++) {
    const a = S[i],
      b = S[i + 1],
      load = big && !!a[6] && !!b[6],
      w = load ? box : paint;
    for (const e of [-1, 1]) {
      const mid = (q: Slice) => q[1] + (q[2] - q[1]) * 0.55;
      if (fine) {
        quad([a[0], a[1], e * a[4] * 0.94], [b[0], b[1], e * b[4] * 0.94], [b[0], mid(b), e * b[4]], [a[0], mid(a), e * a[4]], w, 0.7);
        quad([a[0], mid(a), e * a[4]], [b[0], mid(b), e * b[4]], [b[0], b[2], e * b[4] * 0.97], [a[0], a[2], e * a[4] * 0.97], w);
      } else quad([a[0], a[1], e * a[4]], [b[0], b[1], e * b[4]], [b[0], b[2], e * b[4] * 0.97], [a[0], a[2], e * a[4] * 0.97], w, 0.85);
      if (a[3] - a[2] > 0.1 || b[3] - b[2] > 0.1) {
        const c: [P3, P3, P3, P3] = [
            [a[0], a[2], e * a[4] * 0.97],
            [b[0], b[2], e * b[4] * 0.97],
            [b[0], b[3], e * b[5]],
            [a[0], a[3], e * a[5]],
          ],
          solid = a[6] || b[6];
        quad(...c, w);
        if (!solid) {
          // the windows sit inside painted pillars and a roof edge; a long side has two
          const on = (u: number, v: number): P3 =>
            [0, 1, 2].map(
              m => (c[0][m] * (1 - u) + c[1][m] * u) * (1 - v) + (c[3][m] * (1 - u) + c[2][m] * u) * v + (m === 2 ? e * 0.012 : 0),
            ) as unknown as P3;
          const l = a[0] - b[0],
            g = 0.06 / l,
            ends = a[3] - a[2] < 0.1 ? 0 : 1,
            parts =
              fine && l > 1.1 && l < 3 && s.len < 7
                ? [
                    [g, 0.5 - g * 0.7],
                    [0.5 + g * 0.7, 1 - g],
                  ]
                : [[ends ? g : g * 3, b[3] - b[2] < 0.1 ? 1 - g * 3 : 1 - g]];
          for (const [u, v] of parts) quad(on(u, 0.06), on(v, 0.06), on(v, 0.84), on(u, 0.84), glass);
        }
      }
    }
    quad([a[0], a[3], -a[5]], [a[0], a[3], a[5]], [b[0], b[3], b[5]], [b[0], b[3], -b[5]], Math.abs(a[3] - b[3]) > 0.3 && !load ? glass : w);
  }
  for (const [q, d] of [
    [S[0], 1],
    [S[S.length - 1], -1],
  ] as [Slice, number][]) {
    k.flat(
      [q[0], q[1], -q[4] * 0.94],
      [q[0], q[1], q[4] * 0.94],
      [q[0], q[2], q[4] * 0.97],
      [q[0], q[2], -q[4] * 0.97],
      [d, 0, 0],
      big && d < 0 ? box : paint,
      0.8,
    );
    if (q[3] - q[2] > 0.1)
      k.flat([q[0], q[2], -q[4] * 0.97], [q[0], q[2], q[4] * 0.97], [q[0], q[3], q[5]], [q[0], q[3], -q[5]], [d, 0.1, 0], big ? box : glass);
    const y = q[1] + (q[2] - q[1]) * 0.62,
      h = 0.07;
    for (const e of [-1, 1])
      k.flat(
        [q[0] + d * 0.015, y - h, e * q[4] * 0.55],
        [q[0] + d * 0.015, y - h, e * q[4] * 0.93],
        [q[0] + d * 0.015, y + h, e * q[4] * 0.93],
        [q[0] + d * 0.015, y + h, e * q[4] * 0.55],
        [d, 0, 0],
        d > 0 ? { l: CONCRETE, c: [1, 0.95, 0.85], k: LAMP, p: 40 } : { l: CONCRETE, c: [0.3, 0.01, 0.01], k: BRAKE, p: 24 },
      );
  }
  for (const x of s.wheels)
    for (const e of [-1, 1]) {
      const z = e * (s.len > 7 ? 1.12 : all[3][4] + 0.015),
        n = fine ? 8 : 4,
        r = s.r,
        hub: Look = { l: CONCRETE, c: [0.32, 0.33, 0.34], k: SHINY, p: 110 };
      for (const [R, w, o] of (fine
        ? [
            [r, RUBBER, 0],
            [r * 0.6, hub, 0.012],
          ]
        : [[r, RUBBER, 0]]) as [number, Look, number][]) {
        const id: number[] = [];
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * 2 * Math.PI;
          id.push(k.v(x + Math.cos(a) * R, r + Math.sin(a) * R, z + e * o, 0, 0, e, 0, 0, w));
        }
        for (let i = 1; i + 1 < n; i++) k.face(id[0], id[i], id[i + 1]);
      }
    }
  if (fine)
    k.flat(
      [S[0][0], 0.2, -S[2][4] * 0.85],
      [S[6][0], 0.2, -S[2][4] * 0.85],
      [S[6][0], 0.2, S[2][4] * 0.85],
      [S[0][0], 0.2, S[2][4] * 0.85],
      [0, 1, 0],
      DARK,
      0.1,
    );
}

export function makeShapes() {
  const s = new Shapes(),
    id = {
      woodPile: s.add([420, k => k.post(0, 0, -1.9, 1, 0.15, 0.13, 10, TIMBER, 'cone', WHITE)]), // its head is at y 1 times the size, so docks of any height can use it
      flatPile: s.add([420, k => k.post(0, 0, -1.9, 1, 0.16, 0.145, 10, TIMBER, 'flat', { l: WOOD, c: [0.36, 0.31, 0.25] })]),
      pale: s.add([460, k => k.post(0, 0, -1.9, 1, 0.2, 0.2, 10, PALE, 'cone', WHITE)]),
      rocks: [3, 8, 21, 34].map(n => s.add([330, k => boulder(k, n)])),
      king: s.add([240, k => k.box(0, -0.3, 0, 0.075, 1.38, 0.17, 0, { l: CONCRETE, c: [0.33, 0.305, 0.26] }, 'bd')]),
      ladder: s.add([
        170,
        k => {
          for (const e of [-0.22, 0.22]) k.bar([0.12, -0.9, e], [0.12, 1.75, e], 0.022, STEEL, 3);
          for (let i = 0; i < 5; i++) k.bar([0.12, -0.55 + i * 0.36, -0.22], [0.12, -0.55 + i * 0.36, 0.22], 0.017, STEEL, 3);
        },
      ]),
      fender: s.add([260, k => k.post(0.16, 0, -0.35, 1.05, 0.19, 0.19, 9, RUBBER, 'flat')]),
      bollard: s.add([
        190,
        k => {
          k.post(0, 0, 0, 0.34, 0.15, 0.13, 6, { l: CONCRETE, c: [0.5, 0.36, 0.03] }, 'none');
          k.post(0, 0, 0.32, 0.46, 0.2, 0.22, 6, { l: CONCRETE, c: [0.5, 0.36, 0.03] }, 'flat');
        },
      ]),
      cleat: s.add([
        75,
        k => {
          k.box(0, 0.04, 0, 0.06, 0.04, 0.035, 0, STEEL, 'd');
          k.bar([-0.15, 0.1, 0], [0.15, 0.1, 0], 0.016, STEEL);
        },
      ]),
      power: s.add([
        230,
        k => {
          k.box(0, 0.5, 0, 0.12, 0.5, 0.1, 0, { l: CONCRETE, c: [0.68, 0.69, 0.69] }, 'd');
          k.box(0, 1.06, 0, 0.11, 0.06, 0.09, 0, WARM, 'd');
        },
      ]),
      bent: s.add([150, k => k.box(0, 0, 0, 0.13, 0.12, 0.5, 0, { l: WOOD, c: [0.2, 0.165, 0.125] }, 't', undefined, 0.6)]),
      lift: s.add(
        [
          120,
          k => {
            for (const x of [-1.9, 1.9]) {
              for (const z of [-1.7, 1.7]) {
                k.post(x, z, -1.9, 2.5, 0.15, 0.14, 7, TIMBER, 'cone', WHITE);
                k.bar([x * 0.93, 0.72, z * 0.84], [x * 0.93, 2.35, z * 0.84], 0.012, STEEL, 3);
              }
              k.box(x, 2.45, 0, 0.09, 0.12, 1.85, 0, STEEL);
              k.box(x * 0.93, 0.68, 0, 0.08, 0.1, 1.5, 0, STEEL);
              k.box(x, 2.66, 1.35, 0.13, 0.11, 0.2, 0, WHITE, 'd');
            }
            for (const z of [-0.62, 0.62]) k.box(0, 0.88, z, 1.95, 0.07, 0.1, 0, { l: WOOD, c: [0.3, 0.27, 0.22] });
          },
        ],
        [
          380,
          k => {
            for (const x of [-1.9, 1.9]) {
              for (const z of [-1.7, 1.7]) k.post(x, z, -1.2, 2.5, 0.15, 0.14, 4, TIMBER, 'none');
              k.box(x, 2.45, 0, 0.09, 0.12, 1.85, 0, STEEL, 'fd');
              k.box(x * 0.93, 0.68, 0, 0.08, 0.1, 1.5, 0, STEEL, 'frld');
            }
          },
        ],
      ),
      umbrella: s.add(
        [
          150,
          k => {
            const n = 8,
              cl: Look = { l: CONCRETE, c: OWN, k: CLOTH },
              w: Look = { l: CONCRETE, c: [0.76, 0.75, 0.71], k: CLOTH };
            canopy(k, n, cl, w, true);
            k.bar([0, 0, 0], [0, 2.05, 0], 0.025, WHITE, 3);
            for (const z of [-0.75, 0.75]) lounger(k, z, true);
          },
        ],
        [
          700,
          k => {
            canopy(k, 6, { l: CONCRETE, c: OWN, k: CLOTH }, { l: CONCRETE, c: [0.76, 0.75, 0.71], k: CLOTH }, false);
            k.bar([0, 0, 0], [0, 2.05, 0], 0.03, WHITE, 3);
            for (const z of [-0.75, 0.75]) lounger(k, z, false);
          },
        ],
      ),
      parasol: s.add(
        [
          150,
          k => {
            const cl: Look = { l: CONCRETE, c: OWN, k: CLOTH };
            canopy(k, 8, cl, cl, true);
            k.bar([0, 0, 0], [0, 2.05, 0], 0.025, WHITE, 3);
            for (const z of [-0.75, 0.75]) lounger(k, z, true);
          },
        ],
        [
          700,
          k => {
            const cl: Look = { l: CONCRETE, c: OWN, k: CLOTH };
            canopy(k, 6, cl, cl, false);
            k.bar([0, 0, 0], [0, 2.05, 0], 0.03, WHITE, 3);
            for (const z of [-0.75, 0.75]) lounger(k, z, false);
          },
        ],
      ),
      lamp: s.add([
        520,
        k => {
          k.post(0, 0, 0, 3.5, 0.055, 0.04, 5, BLACK, 'none');
          k.post(0, 0, 3.5, 3.72, 0.11, 0.15, 6, WARM, 'none');
          k.post(0, 0, 3.72, 3.78, 0.24, 0.2, 6, BLACK, 'none');
        },
      ]),
      bench: s.add([
        130,
        k => {
          k.box(0, 0.44, 0, 0.8, 0.03, 0.22, 0, { l: WOOD, c: [0.3, 0.2, 0.12] }, '');
          k.box(0, 0.72, -0.22, 0.8, 0.14, 0.02, 0, { l: WOOD, c: [0.3, 0.2, 0.12] }, 'd');
          for (const x of [-0.6, 0.6]) k.box(x, 0.2, 0, 0.04, 0.2, 0.2, 0, BLACK, 'td');
        },
      ]),
      rail: s.add([
        230,
        k => {
          for (const x of [-1, 1]) k.bar([x, 0, 0], [x, 1.02, 0], 0.025, STEEL, 3);
          for (const y of [0.35, 0.68, 1.04]) k.bar([-2, y, 0], [2, y, 0], y > 1 ? 0.028 : 0.014, STEEL, 3);
        },
      ]),
      guard: s.add([
        150,
        k => {
          for (const x of [-3.3, -1.1, 1.1, 3.3]) k.box(x, 0.32, 0.1, 0.035, 0.32, 0.06, 0, { l: CONCRETE, c: [0.17, 0.165, 0.155] }, 'dt');
        },
      ]),
      glowPost: s.add([
        240,
        k => {
          k.box(0, 0.42, 0, 0.07, 0.42, 0.07, 0, BLACK, 'dt');
          k.box(0, 0.87, 0, 0.07, 0.045, 0.07, 0, WARM, 'dt');
          k.box(0, 0.93, 0, 0.08, 0.015, 0.08, 0, BLACK);
        },
      ]),
      ring: s.add([
        140,
        k => {
          k.bar([0, 0, 0], [0, 1.55, 0], 0.03, WHITE, 3);
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 2 * Math.PI,
              b = ((i + 1) / 8) * 2 * Math.PI,
              w: Look = { l: CONCRETE, c: i % 2 ? [0.75, 0.73, 0.7] : [0.62, 0.09, 0.02] },
              p = (t: number, r: number): P3 => [0.06, 1.25 + Math.sin(t) * r, Math.cos(t) * r];
            k.flat(p(a, 0.2), p(b, 0.2), p(b, 0.36), p(a, 0.36), [1, 0, 0], w);
          }
        },
      ]),
      cars: CARS.map(c => s.add([110, k => car(k, c, true)], [1500, k => car(k, c, false)])),
    };
  return { shapes: s, id };
}
function canopy(k: Kit, n: number, a: Look, b: Look, edge: boolean) {
  const R = 1.35,
    y = 1.98,
    t = 2.42;
  for (let i = 0; i < n; i++) {
    const p = (i / n) * 2 * Math.PI,
      q = ((i + 1) / n) * 2 * Math.PI,
      m = (p + q) / 2,
      w = i % 2 ? b : a,
      A: P3 = [Math.cos(p) * R, y, Math.sin(p) * R],
      B: P3 = [Math.cos(q) * R, y, Math.sin(q) * R],
      N: P3 = [Math.cos(m) * 0.32, 0.95, Math.sin(m) * 0.32];
    k.face(k.v(...A, ...N, 0, 0, w), k.v(...B, ...N, 1, 0, w), k.v(0, t, 0, ...N, 0.5, 1, w));
    k.face(k.v(...A, 0, -1, 0, 0, 0, w, 0.8), k.v(...B, 0, -1, 0, 1, 0, w, 0.8), k.v(0, t - 0.02, 0, 0, -1, 0, 0.5, 1, w, 0.8));
    if (edge) {
      k.flat(A, B, [B[0], y - 0.14, B[2]], [A[0], y - 0.14, A[2]], [Math.cos(m), 0.05, Math.sin(m)], w);
    }
  }
}
function lounger(k: Kit, z: number, fine: boolean) {
  const w: Look = { l: CONCRETE, c: [0.7, 0.7, 0.67] },
    m: Look = { l: CONCRETE, c: OWN };
  if (fine) k.box(0.25, 0.2, z, 0.62, 0.1, 0.3, 0, w, 'd', m);
  else k.flat([-0.37, 0.3, z - 0.3], [0.87, 0.3, z - 0.3], [0.87, 0.3, z + 0.3], [-0.37, 0.3, z + 0.3], [0, 1, 0], w);
  k.flat([-0.37, 0.3, z - 0.3], [-0.37, 0.3, z + 0.3], [-0.86, 0.74, z + 0.3], [-0.86, 0.74, z - 0.3], [0.66, 0.75, 0], fine ? m : w);
  if (fine) k.flat([-0.38, 0.26, z - 0.3], [-0.38, 0.26, z + 0.3], [-0.88, 0.72, z + 0.3], [-0.88, 0.72, z - 0.3], [-0.66, -0.75, 0], w);
}
export type Ids = ReturnType<typeof makeShapes>['id'];
export type { RGB };
