// Works out how much of the sky and how much of the lamp every corner of the shed sees, and writes it to public/shed/light.bin: four bytes a corner.
//   node --experimental-strip-types miami/tools/shed/bake.ts
// Run it again whenever src/gfx/shed/build.ts has changed. The game checks that the two belong together.
import { writeFileSync } from 'node:fs';
import { buildShed, LAMP } from '../../src/gfx/shed/build.ts';

const RAYS = 220,
  SOFT = 14,
  { kit, solids } = buildShed(),
  n = kit.n,
  out = new Uint8Array(4 * n),
  P = kit.pos,
  N = kit.nor;
let seed = 7;
const rnd = () => {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};
/** How far a line goes until it meets something solid; `most` when nothing is in the way. */
function hit(o: number[], d: number[], most: number) {
  let best = most;
  for (const s of solids) {
    let a = 0,
      b = best;
    for (let i = 0; i < 3 && a <= b; i++) {
      if (Math.abs(d[i]) < 1e-9) {
        if (o[i] < s.lo[i] || o[i] > s.hi[i]) a = 1e9;
        continue;
      }
      let t0 = (s.lo[i] - o[i]) / d[i],
        t1 = (s.hi[i] - o[i]) / d[i];
      if (t0 > t1) [t0, t1] = [t1, t0];
      a = Math.max(a, t0);
      b = Math.min(b, t1);
    }
    if (a <= b && a < best) best = a;
  }
  return best;
}
/** The shade lets light out below only, and a little less toward its rim. */
const cone = (down: number) => {
  const u = Math.min(1, Math.max(0, (down - 0.3) / 0.3));
  return u * u * (3 - 2 * u);
};
/** How much of the bulb a spot sees, 0 to 1. */
function lampSeen(p: number[]) {
  let sum = 0;
  for (let i = 0; i < SOFT; i++) {
    const q = [LAMP[0] + (rnd() - 0.5) * 0.1, LAMP[1] - 0.06, LAMP[2] + (rnd() - 0.5) * 0.1],
      d = q.map((v, j) => v - p[j]),
      l = Math.hypot(...d),
      u = d.map(v => v / l);
    if (hit(p, u, l) >= l - 1e-6) sum += cone(u[1]);
  }
  return sum / SOFT;
}
for (let i = 0; i < n; i++) {
  const nn = [N[4 * i], N[4 * i + 1], N[4 * i + 2]],
    l = Math.hypot(...nn);
  for (let j = 0; j < 3; j++) nn[j] /= l;
  const o = [0, 1, 2].map(j => P[3 * i + j] + nn[j] * 0.012),
    t = Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = [t[1] * nn[2] - t[2] * nn[1], t[2] * nn[0] - t[0] * nn[2], t[0] * nn[1] - t[1] * nn[0]],
    ul = Math.hypot(...u);
  for (let j = 0; j < 3; j++) u[j] /= ul;
  const v = [nn[1] * u[2] - nn[2] * u[1], nn[2] * u[0] - nn[0] * u[2], nn[0] * u[1] - nn[1] * u[0]];
  let sky = 0,
    warm = 0;
  for (let k = 0; k < RAYS; k++) {
    const r = Math.sqrt((k + rnd()) / RAYS),
      a = 2 * Math.PI * (k * 0.61803 + rnd() * 0.1),
      z = Math.sqrt(1 - r * r),
      d = [0, 1, 2].map(j => u[j] * r * Math.cos(a) + v[j] * r * Math.sin(a) + nn[j] * z),
      far = hit(o, d, 30);
    if (far >= 30) {
      sky++;
      continue;
    }
    // What the line meets throws some of its own light back.
    sky += far < 0.02 ? 0.02 : 0.23;
    if (k % 4 === 0 && far > 0.02) {
      const q = o.map((c, j) => c + d[j] * (far - 0.015)),
        e = LAMP.map((c, j) => c - q[j]),
        m = Math.hypot(...e);
      warm += (4 * 0.32 * lampSeen(q) * 0.6) / Math.max(0.12, m * m);
    }
  }
  out[4 * i] = Math.round((255 * sky) / RAYS);
  out[4 * i + 1] = Math.round(255 * lampSeen(o));
  out[4 * i + 2] = Math.min(255, Math.round(255 * Math.sqrt(warm / RAYS)));
  out[4 * i + 3] = 255;
}
writeFileSync(new URL('../../public/shed/light.bin', import.meta.url), out);
console.log(`${n} corners, ${kit.m / 3} triangles, ${solids.length} solid things, ${(out.length / 1024).toFixed(0)} kB`);
