// The round arena on the bay front: a glass drum under a wide white crown that leans outward in fins, with a shallow stepped roof.
import { type World } from '../../core/world.ts';
import { Lamps, Trim } from './trim.ts';
import { GROUND, type RGB, type Ring } from './plan.ts';

const WHITE: RGB = [0.84, 0.84, 0.82],
  GLASS: RGB = [0.05, 0.08, 0.1],
  GREY: RGB = [0.6, 0.61, 0.61];
export function makeArena(world: World, t: Trim, lamps: Lamps) {
  const b = world.blocks;
  let at = -1;
  for (let i = 0; i < b.n; i++) {
    const s = b.start[i];
    if (b.top[i] === 40 && b.base[i] === 0 && Math.hypot(b.xz[2 * s] + 1550, b.xz[2 * s + 1] + 354) < 90) at = i;
  }
  if (at < 0) return false;
  let x = 0,
    z = 0,
    n = 0;
  for (let q = b.start[at]; q < b.start[at + 1]; q++, n++) {
    x += b.xz[2 * q];
    z += b.xz[2 * q + 1];
  }
  x /= n;
  z /= n;
  let rx = 0,
    rz = 0;
  for (let q = b.start[at]; q < b.start[at + 1]; q++) {
    rx = Math.max(rx, Math.abs(b.xz[2 * q] - x));
    rz = Math.max(rz, Math.abs(b.xz[2 * q + 1] - z));
  }
  const N = 96,
    ring = (k: number, wave = 0): Ring => {
      const r: Ring = { x: [], z: [] };
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 2 * Math.PI,
          w = k + (i % 2 ? wave : -wave);
        r.x.push(x + Math.cos(a) * rx * w);
        r.z.push(z + Math.sin(a) * rz * w);
      }
      return r;
    },
    y = GROUND;
  t.look(GREY).band(ring(1), y - 0.2, ring(1), y + 2.2, false, true);
  t.lid(ring(1), y + 2.2);
  t.look(GLASS, { gloss: 1, glow: 0.5, led: 6 }).band(ring(0.86), y + 2.2, ring(0.86), y + 13, false, true);
  t.look(WHITE, { shade: 0.6 }).band(ring(0.86), y + 13, ring(0.97), y + 13.6); // terrace, glass foyer, the crown's underside
  t.look([0.76, 0.77, 0.76]).band(ring(0.968), y + 13.6, ring(1.004), y + 20, false, true);
  t.look([0.4, 0.42, 0.43]).band(ring(1.004), y + 20, ring(1.007), y + 20.4, false, true);
  t.look([0.8, 0.8, 0.79]).band(ring(1.007), y + 20.4, ring(1.03), y + 27, false, true);
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * 2 * Math.PI,
      p = (r: number, yy: number): [number, number, number] => [x + Math.cos(a) * rx * r, yy, z + Math.sin(a) * rz * r];
    t.look(WHITE).beam(p(0.972, y + 13.5), p(1.038, y + 27.2), 0.28, 0.9, false);
  } // a fin at every step
  t.look(WHITE, { glow: 0.34, led: 2 }).band(ring(1.04), y + 27.2, ring(1.04), y + 27.7, false, true);
  t.look(WHITE).band(ring(1.042), y + 27.7, ring(1.042), y + 28.5, false, true);
  t.band(ring(1.042), y + 28.5, ring(0.9), y + 29, false, true); // the crown leans out, with a line of light under its rim
  t.look(GLASS, { gloss: 0.9, glow: 0.07, led: 1 }).band(ring(0.9), y + 29, ring(0.9), y + 31.4, false, true);
  let k = 0.9,
    h = y + 31.4;
  for (const [q, up] of [
    [0.88, 1.2],
    [0.62, 3.4],
    [0.34, 1.8],
    [0.14, 0.7]
  ]) {
    t.look(q > 0.8 ? WHITE : [0.7, 0.71, 0.71]).band(ring(k), h, ring(q), h + up, false, true);
    k = q;
    h += up;
  }
  t.lid(ring(k), h);
  for (let i = 0; i < N; i += 4) {
    const a = (i / N) * 2 * Math.PI,
      p = (r: number, yy: number): [number, number, number] => [x + Math.cos(a) * rx * r, yy, z + Math.sin(a) * rz * r];
    t.look(WHITE).beam(p(0.9, y + 2.2), p(0.972, y + 13.8), 0.5, 1.1, false);
    t.beam(p(0.972, y + 13.6), p(1.036, y + 27.4), 0.45, 1.2, false);
    for (const o of [0.33, 0.67]) {
      const e = ((i + 4 * o) / N) * 2 * Math.PI,
        m = (r: number, yy: number): [number, number, number] => [x + Math.cos(e) * rx * r, yy, z + Math.sin(e) * rz * r];
      t.look(GREY).beam(m(0.862, y + 2.2), m(0.862, y + 13), 0.22, 0.4, false);
    }
  } // slim columns up into the crown
  for (const f of [6, 9.6]) t.look(GREY).band(ring(0.864), y + f, ring(0.864), y + f + 0.3, false, true); // the foyer's floors
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI;
    lamps.add(x + Math.cos(a) * rx * 0.9, y + 12.4, z + Math.sin(a) * rz * 0.9, [10, 7.5, 4.6], 0.9);
  }
  lamps.add(x, h + 1.2, z, [40, 1.2, 0.8], 0.8, 0.4, 0.05);
  return true;
}
