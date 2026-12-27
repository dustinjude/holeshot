// The round arena on the bay front: a glass drum under a wide white crown that leans outward in fins, with a shallow stepped roof.
import { type World } from '../../core/world.ts';
import { Lamps, Trim } from './trim.ts';
import { GROUND, type RGB, type Ring } from './plan.ts';

const WHITE: RGB = [.84, .84, .82], GLASS: RGB = [.05, .08, .10], GREY: RGB = [.6, .61, .61];
export function makeArena(world: World, t: Trim, lamps: Lamps) {
  const b = world.blocks; let at = -1; for (let i = 0; i < b.n; i++) { const s = b.start[i]; if (b.top[i] === 40 && b.base[i] === 0 && Math.hypot(b.xz[2 * s] + 1550, b.xz[2 * s + 1] + 354) < 90) at = i; } if (at < 0) return false;
  let x = 0, z = 0, n = 0; for (let q = b.start[at]; q < b.start[at + 1]; q++, n++) { x += b.xz[2 * q]; z += b.xz[2 * q + 1]; } x /= n; z /= n; let rx = 0, rz = 0; for (let q = b.start[at]; q < b.start[at + 1]; q++) { rx = Math.max(rx, Math.abs(b.xz[2 * q] - x)); rz = Math.max(rz, Math.abs(b.xz[2 * q + 1] - z)); }
  const N = 48, ring = (k: number, wave = 0): Ring => { const r: Ring = { x: [], z: [] }; for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, w = k + (i % 2 ? wave : -wave); r.x.push(x + Math.cos(a) * rx * w); r.z.push(z + Math.sin(a) * rz * w); } return r; }, y = GROUND;
  t.look(GREY).band(ring(1), y - .2, ring(1), y + 2.2, false, true); t.lid(ring(1), y + 2.2); t.look(GLASS, { gloss: 1, glow: 1.6 }).band(ring(.86), y + 2.2, ring(.86), y + 13, false, true); t.look(WHITE, { shade: .6 }).band(ring(.86), y + 13, ring(.97), y + 13.6); // terrace, glass foyer, the crown's underside
  t.look(WHITE).band(ring(.97, .008), y + 13.6, ring(1.03, .012), y + 27); t.look(WHITE, { glow: .55, led: 2 }).band(ring(1.032, .012), y + 27, ring(1.035, .012), y + 28.2); t.look(WHITE).band(ring(1.035, .012), y + 28.2, ring(.9), y + 29); // the crown leans out, with a line of light under its rim
  t.look(GLASS, { gloss: .9, glow: .5, led: 1 }).band(ring(.9), y + 29, ring(.9), y + 31.4, false, true); let k = .9, h = y + 31.4; for (const [q, up] of [[.88, 1.2], [.62, 3.4], [.34, 1.8], [.14, .7]]) { t.look(q > .8 ? WHITE : [.7, .71, .71]).band(ring(k), h, ring(q), h + up, false, true); k = q; h += up; } t.lid(ring(k), h);
  for (let i = 0; i < N; i += 2) { const a = i / N * 2 * Math.PI, p = (r: number, yy: number): [number, number, number] => [x + Math.cos(a) * rx * r, yy, z + Math.sin(a) * rz * r]; t.look(WHITE).beam(p(.95, y + 2.2), p(1.05, y + 28), .5, 1.6, false); } // slim columns up into the crown
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * Math.PI; lamps.add(x + Math.cos(a) * rx * .9, y + 12.4, z + Math.sin(a) * rz * .9, [10, 7.5, 4.6], .9); } lamps.add(x, h + 1.2, z, [40, 1.2, .8], .8, .4, .05); return true;
}
