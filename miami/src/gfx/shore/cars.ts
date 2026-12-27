// Cars and lorries on the causeways, both ways. Everyone in a lane keeps one speed, so nobody ever has to brake; the gaps between them are uneven, as they are.
import * as THREE from 'three';
import { rng } from '../../core/types.ts';
import { type Road } from './bridges.ts';
import { type RGB } from './kit.ts';
import { type Lamps } from './lamps.ts';
import { type Copies, pack } from './props.ts';
import { type Ids, LENGTHS } from './shapes.ts';

const STEP = 5,
  PAINT: RGB[] = [
    [0.74, 0.74, 0.72],
    [0.74, 0.74, 0.72],
    [0.42, 0.43, 0.44],
    [0.42, 0.43, 0.44],
    [0.1, 0.105, 0.11],
    [0.02, 0.021, 0.023],
    [0.02, 0.021, 0.023],
    [0.35, 0.02, 0.02],
    [0.03, 0.09, 0.28],
    [0.2, 0.25, 0.28],
    [0.36, 0.3, 0.2],
    [0.04, 0.16, 0.14],
    [0.4, 0.16, 0.03],
    [0.12, 0.13, 0.15],
    [0.6, 0.6, 0.58],
  ];
export const paintOf = (r: number) => pack(PAINT[Math.floor(r * PAINT.length)]);
interface Way {
  n: number;
  len: number;
  p: Float32Array;
} // every 5 m: x, y, z, the way on x and z, slope
export class Cars {
  private ways: Way[] = [];
  private d: Float32Array;
  private ids: number[];
  readonly n: number;
  readonly glow: THREE.Points;
  private lit = true;
  private static readonly F = 8; // way, side (1 or -1), metres across, start, speed, shape, colour, half length
  constructor(roads: Road[], ids: Ids, lamps: Lamps) {
    this.ids = ids.cars;
    const r = rng(77),
      out: number[] = [];
    roads
      .filter(q => q.main)
      .forEach((q, w) => {
        const n = Math.floor(q.len / STEP),
          p = new Float32Array(6 * (n + 1));
        let i = 0;
        for (let k = 0; k <= n; k++) {
          const s = Math.min(q.len - 0.01, k * STEP);
          while (i < q.n - 2 && q.s[i + 1] < s) i++;
          const u = (s - q.s[i]) / Math.max(0.01, q.s[i + 1] - q.s[i]),
            m = (a: Float32Array) => a[i] + (a[i + 1] - a[i]) * u;
          p.set([m(q.x), m(q.y), m(q.z), m(q.tx), m(q.tz), (q.y[i + 1] - q.y[i]) / Math.max(0.5, q.s[i + 1] - q.s[i])], 6 * k);
        }
        this.ways.push({ n, len: n * STEP, p });
        for (const side of [1, -1])
          for (let lane = 0; lane < q.lanes; lane++) {
            const speed = (q.lanes > 1 ? 23 - lane * 2.6 : 15) + r();
            let s = r() * 30;
            for (;;) {
              const c = r(),
                slow = lane === q.lanes - 1,
                shape = c < 0.27 ? 0 : c < 0.4 ? 1 : c < 0.68 ? 2 : c < 0.8 ? 3 : c < 0.9 ? 4 : !slow ? 2 : c < 0.95 ? 5 : c < 0.975 ? 6 : q.lanes > 1 ? 7 : 5,
                l = LENGTHS[shape];
              s += l / 2;
              if (s + l / 2 > n * STEP - 6) break;
              out.push(
                w,
                side,
                (q.lanes > 1 ? 0.95 : 0) + 3.5 * (lane + 0.5),
                s,
                speed,
                shape,
                shape > 4 && r() < 0.7 ? pack([0.7, 0.7, 0.68]) : paintOf(r()),
                l / 2,
              );
              s += l / 2 + 7 + r() ** 2 * 95;
            }
          }
      });
    this.d = Float32Array.from(out);
    this.n = this.d.length / Cars.F;
    this.glow = lamps.moving(700);
    this.glow.geometry.setDrawRange(0, 0);
  }
  /** Moves them all and hands those in sight to `c`. */
  drive(c: Copies, t: number, x: number, z: number, dx: number, dz: number, half: number, night: number) {
    const d = this.d,
      F = Cars.F,
      wide = Math.cos(half + 0.06),
      gl = this.glow.geometry,
      P = gl.getAttribute('position') as THREE.BufferAttribute,
      C = gl.getAttribute('c') as THREE.BufferAttribute,
      S = gl.getAttribute('s') as THREE.BufferAttribute,
      pa = P.array as Float32Array,
      ca = C.array as Float32Array,
      sa = S.array as Float32Array,
      on = night > 0.1;
    let g = 0;
    c.clear();
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.n; i++) {
        const o = i * F,
          w = this.ways[d[o]],
          side = d[o + 1];
        let s = (d[o + 3] + d[o + 4] * t) % w.len;
        if (side < 0) s = w.len - s;
        const k = Math.min(w.n - 1, Math.floor(s / STEP)),
          u = s / STEP - k,
          a = 6 * k,
          p = w.p,
          tx = p[a + 3] + (p[a + 9] - p[a + 3]) * u,
          tz = p[a + 4] + (p[a + 10] - p[a + 4]) * u,
          off = d[o + 2] * side,
          X = p[a] + (p[a + 6] - p[a]) * u - tz * off,
          Z = p[a + 2] + (p[a + 8] - p[a + 2]) * u + tx * off,
          ox = X - x,
          oz = Z - z,
          e = Math.sqrt(ox * ox + oz * oz),
          near = e < 46;
        if (near === (pass === 1)) continue;
        if (pass && (e > 1500 || ox * dx + oz * dz < e * wide - 14)) continue;
        const Y = p[a + 1] + (p[a + 7] - p[a + 1]) * u,
          yaw = Math.atan2(tz * side, tx * side);
        c.put(this.ids[d[o + 5]], e, X, Y + 0.02, Z, yaw, 1, 1, 1, d[o + 6], Math.atan(p[a + 5]) * side, i % 7);
        if (on && g < 700) {
          const face = (-(ox * tx + oz * tz) * side) / Math.max(1, e),
            h = d[o + 7] * (face > 0 ? 1 : -1),
            q = 3 * g;
          pa[q] = X + tx * side * h;
          pa[q + 1] = Y + 0.72;
          pa[q + 2] = Z + tz * side * h;
          const b = face > 0 ? 6 + 22 * face * face * face : 2.2;
          ca[q] = b;
          ca[q + 1] = face > 0 ? b * 0.92 : b * 0.02;
          ca[q + 2] = face > 0 ? b * 0.78 : b * 0.01;
          sa[g] = face > 0 ? 1.7 : 1.1;
          g++;
        }
      }
      if (!pass) c.shade();
    }
    c.done();
    if (on || this.lit) {
      gl.setDrawRange(0, g);
      P.needsUpdate = C.needsUpdate = S.needsUpdate = true;
      this.glow.visible = on;
      this.lit = on;
    }
  }
}
