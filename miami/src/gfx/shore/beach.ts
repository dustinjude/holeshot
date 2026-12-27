// What stands on the sand: rows of umbrellas with loungers in front of the hotels, and the lifeguards' huts, each in colours of its own.
import { CLOTH, CONCRETE, GLASS, PLANKS, WOOD, type Kit, type Look, type RGB } from './kit.ts';
import { beachAt, chance, type Plan } from './plan.ts';
import { pack } from './props.ts';
import { WARM } from './lamps.ts';

const CLOTHS: RGB[] = [
  [0.02, 0.06, 0.17],
  [0.03, 0.3, 0.32],
  [0.62, 0.2, 0.1],
  [0.7, 0.45, 0.04],
  [0.72, 0.7, 0.66],
  [0.03, 0.2, 0.12],
  [0.55, 0.05, 0.08],
];
const PAINTS: [RGB, RGB, RGB][] = [
  [
    [0.72, 0.36, 0.4],
    [0.3, 0.56, 0.56],
    [0.76, 0.72, 0.62],
  ],
  [
    [0.26, 0.54, 0.6],
    [0.76, 0.5, 0.2],
    [0.74, 0.73, 0.69],
  ],
  [
    [0.76, 0.6, 0.22],
    [0.66, 0.28, 0.3],
    [0.7, 0.71, 0.7],
  ],
  [
    [0.4, 0.62, 0.46],
    [0.76, 0.44, 0.34],
    [0.75, 0.71, 0.6],
  ],
  [
    [0.5, 0.4, 0.66],
    [0.76, 0.56, 0.24],
    [0.74, 0.7, 0.68],
  ],
  [
    [0.76, 0.42, 0.24],
    [0.2, 0.46, 0.56],
    [0.75, 0.73, 0.66],
  ],
];

/** A hut on legs, about 3 m by 3 m, looking out along +x: a cabin with a big window, a deck with a rail, a ramp down to the sand behind. `v` picks its roof and colours. */
function hut(k: Kit, X: number, Y: number, Z: number, yaw: number, v: number) {
  const C = Math.cos(yaw),
    S = Math.sin(yaw),
    at = (x: number, y: number, z: number) => [X + C * x - S * z, Y + y, Z + S * x + C * z] as const,
    dir = (x: number, y: number, z: number) => [C * x - S * z, y, S * x + C * z] as const,
    [a, b, c] = PAINTS[v % PAINTS.length],
    wall: Look = { l: WOOD, c: a, k: PLANKS, p: 1 },
    trim: Look = { l: CONCRETE, c: b, p: 1 },
    pale: Look = { l: CONCRETE, c, p: 1 },
    wood: Look = { l: WOOD, c: [0.42, 0.35, 0.26], k: PLANKS },
    glass: Look = { l: CONCRETE, c: [0.02, 0.02, 0.02], k: GLASS };
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, w: Look, skip = '', top?: Look) => {
    const p = at(x, y, z);
    k.box(p[0], p[1], p[2], hx, hy, hz, yaw, w, skip, top);
  };
  for (const x of [-1.5, 0, 1.9]) for (const z of [-1.55, 1.55]) box(x, 0.55, z, 0.09, 0.75, 0.09, trim, 'td');
  box(0.35, 1.32, 0, 2.05, 0.09, 1.85, trim, '', wood); // legs and deck
  box(-0.35, 2.5, 0, 1.15, 1.1, 1.2, wall, 'td');
  for (const z of [-1.21, 1.21]) for (const x of [-1.42, 0.72]) box(x - 0.06, 2.5, z, 0.08, 1.1, 0.04, pale, 'td'); // cabin and corner boards
  box(0.81, 2.75, 0, 0.02, 0.52, 0.92, glass, 'btd');
  for (const z of [-1.21, 1.21]) box(-0.35, 2.8, z, 0.6, 0.4, 0.02, glass, 'td');
  box(0.84, 2.17, 0, 0.06, 0.05, 1.02, trim);
  box(0.84, 3.32, 0, 0.06, 0.05, 1.02, trim);
  for (const y of [1.85, 2.3]) {
    for (const z of [-1.78, 1.78]) box(0.35, y, z, 2, 0.035, 0.03, pale);
    box(2.34, y, 0, 0.03, 0.035, 1.8, pale);
  }
  for (const [x, z] of [
    [2.34, -1.78],
    [2.34, 1.78],
    [0.9, -1.78],
    [0.9, 1.78],
    [-1.6, -1.78],
    [-1.6, 1.78],
  ])
    box(x, 1.85, z, 0.045, 0.5, 0.045, pale, 'd');
  {
    const p = [at(-1.7, 1.38, -0.55), at(-1.7, 1.38, 0.55), at(-5.2, -0.05, 0.55), at(-5.2, -0.05, -0.55)] as const;
    k.flat(p[0], p[1], p[2], p[3], dir(-0.38, 0.92, 0), wood, 1, [
      [0, 0],
      [0, 1.1],
      [3.7, 1.1],
      [3.7, 0],
    ]);
    k.flat(p[0], p[1], p[2], p[3], dir(0.38, -0.92, 0), wood, 0.4);
    for (const z of [-0.55, 0.55]) k.bar(at(-1.7, 2.2, z), at(-5.1, 0.85, z), 0.035, pale);
  }
  const y = 3.6,
    o = 1.65,
    kind = v % 4;
  const slope = (p: readonly [number, number, number][], n: readonly [number, number, number], w: Look) => {
    const q = p.map(t => at(...t));
    k.flat(q[0], q[1], q[2], q[3], dir(...n), w);
    k.flat(q[0], q[1], q[2], q[3], dir(-n[0], -n[1], -n[2]), w, 0.5);
  };
  if (kind === 0)
    for (const e of [-1, 1])
      slope(
        [
          [-1.9, y + 0.55, e * o],
          [1.5, y + 0.55, e * o],
          [1.7, y, 0],
          [-1.9, y, 0],
        ],
        [0, 0.95, -e * 0.3],
        trim,
      ); // a butterfly roof
  else if (kind === 1)
    for (const [p, q] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
    ]) {
      const c4 = [
          [1.5, -o],
          [1.5, o],
          [-2, o],
          [-2, -o],
        ],
        t = [
          [0.35, -0.2],
          [0.35, 0.2],
          [-0.8, 0.2],
          [-0.8, -0.2],
        ],
        mx = (c4[p][0] + c4[q][0]) / 2 + 0.25,
        mz = (c4[p][1] + c4[q][1]) / 2;
      slope(
        [
          [c4[p][0], y - 0.02, c4[p][1]],
          [c4[q][0], y - 0.02, c4[q][1]],
          [t[q][0], y + 0.85, t[q][1]],
          [t[p][0], y + 0.85, t[p][1]],
        ],
        [mx * 0.35, 0.85, mz * 0.35],
        trim,
      );
    } // hipped
  else if (kind === 2)
    for (let i = 0; i < 6; i++) {
      const p = (i / 6) * Math.PI,
        q = ((i + 1) / 6) * Math.PI;
      slope(
        [
          [-1.9, y - 0.1 + Math.sin(p) * 0.8, -Math.cos(p) * 1.4],
          [1.6, y - 0.1 + Math.sin(p) * 0.8, -Math.cos(p) * 1.4],
          [1.6, y - 0.1 + Math.sin(q) * 0.8, -Math.cos(q) * 1.4],
          [-1.9, y - 0.1 + Math.sin(q) * 0.8, -Math.cos(q) * 1.4],
        ],
        [0, Math.sin((p + q) / 2) + 0.05, -Math.cos((p + q) / 2)],
        trim,
      );
    } // barrel
  else {
    box(-0.2, y + 0.12, 0, 1.95, 0.1, 1.75, trim);
    box(-0.2, y + 0.34, 0, 1.5, 0.12, 1.3, pale, 'd');
  }
  k.bar(at(-1.3, 3.5, 1.1), at(-1.3, 6.1, 1.1), 0.03, pale);
  {
    const p = [at(-1.3, 6.05, 1.1), at(-1.3, 5.4, 1.1), at(-2.25, 5.5, 1.3), at(-2.25, 6.1, 1.3)] as const,
      f: Look = { l: CONCRETE, c: v % 3 ? [0.7, 0.5, 0.04] : [0.05, 0.4, 0.12], k: CLOTH };
    k.flat(p[0], p[1], p[2], p[3], dir(0, 0, 1), f);
    k.flat(p[0], p[1], p[2], p[3], dir(0, 0, -1), f);
  }
}
export function buildBeach(P: Plan) {
  const { world, solid, still, lamps, id } = P;
  let huts = 0;
  for (const r of P.rings) {
    const n = r.kind.length;
    let s = 0,
      next = 4,
      nextHut = 70,
      row = 0;
    for (let i = 0; i < n; i++) {
      const dx = r.x[i + 1] - r.x[i],
        dz = r.z[i + 1] - r.z[i],
        l = Math.hypot(dx, dz) || 1e-3,
        tx = dx / l,
        tz = dz / l,
        ix = -tz * r.side,
        iz = tx * r.side;
      if (r.kind[i] !== 1) {
        s += l;
        continue;
      }
      P.far.flat(
        [r.x[i], 0, r.z[i]],
        [r.x[i + 1], 0, r.z[i + 1]],
        [r.x[i + 1] + ix * 14, 1.25, r.z[i + 1] + iz * 14],
        [r.x[i] + ix * 14, 1.25, r.z[i] + iz * 14],
        [0, 1, 0],
        { l: CONCRETE, c: [0.5, 0.42, 0.3] },
      );
      const spot = (q: number, o: number) => [r.x[i] + tx * q + ix * o, r.z[i] + tz * q + iz * o] as const,
        ocean = r.x[i] > 1250 && r.z[i] < 560,
        sea = Math.atan2(-iz, -ix);
      while (next < s + l) {
        const q = next - s,
          block = Math.floor(next / 62),
          inBlock = next / 62 - block;
        if (q >= 0 && ocean && inBlock < 0.8 && chance(block, 3) < 0.66) {
          const rows = 2 + Math.floor(chance(block, 7) * 3),
            t = CLOTHS[Math.floor(chance(block, 11) * CLOTHS.length)];
          for (let j = 0; j < rows; j++) {
            const o = 15.5 + j * 4.3,
              [x, z] = spot(q, o);
            if (world.ground(x, z) === 4 && world.ground(x + ix * 2, z + iz * 2) === 4 && chance(x, z, 4) < 0.93)
              still.add(chance(block, 17) < 0.5 ? id.umbrella : id.parasol, x, beachAt(o) - 0.02, z, sea + (chance(x, z, 5) - 0.5) * 0.12, 1, 1, 1, pack(t));
          }
          row++;
        }
        next += 3.9;
      }
      while (nextHut < s + l) {
        const q = nextHut - s,
          [x, z] = spot(q, 10.5);
        if (q >= 0 && (ocean || r.x[i] > 900) && world.ground(x + ix * 3, z + iz * 3) === 4) {
          hut(solid.at(x, z), x, beachAt(10.5) - 0.1, z, sea, huts);
          lamps.add(x, beachAt(10.5) + 3.3, z, WARM, 5, 1.6, 8, 0.5);
          huts++;
        }
        nextHut += 235;
      }
      s += l;
    }
  }
  return huts;
}
