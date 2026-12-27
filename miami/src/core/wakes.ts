// The waves a boat leaves behind it. They hang on the line it has taken, so they are there long after it has gone by, and a hull rides the same
// numbers the picture shows: `shape` here and WAKE_GLSL below are one formula written twice (test/sea.ts holds them together).
import { type Track, type Water } from './types.ts';

export const LAT = 44, OLD = 46, POINTS = 48; // how far to the side (m) and how long after (s) a wake still counts, and how many spots a track keeps
/** Height at `y` metres to the side of the line, `a` seconds after the boat was there: two trains of steep waves running outward, a hollow behind the stern. */
export function shape(y: number, a: number, amp: number, lam: number, beam: number) {
  y = Math.abs(y); const k = 6.2831853 / lam, w = Math.sqrt(9.81 * k), out = beam * .55 + .5 * w / k * a, wide = lam * (.62 + .035 * a), q = (y - out) / wide, env = 1 / (1 + q * q * (1.6 + q * q)), ph = k * (y - beam * .55) - w * a;
  const grow = 1 - Math.exp(-a * 2.2), die = 1 / (1 + a * .055) * Math.max(0, 1 - a / OLD); const hollow = Math.exp(-a * 1.1 - (y * y) / (beam * beam * .42));
  return amp * (grow * die * env * (Math.cos(ph) + .2 * Math.cos(2 * ph)) - .75 * hollow);
}
export const WAKE_GLSL = `
float wakeShape(float y,float a,float amp,float lam,float beam){ y=abs(y); float k=6.2831853/lam,w=sqrt(9.81*k),o=beam*.55+.5*w/k*a,wide=lam*(.62+.035*a),q=(y-o)/wide,env=1./(1.+q*q*(1.6+q*q)),ph=k*(y-beam*.55)-w*a;
  float grow=1.-exp(-a*2.2),die=1./(1.+a*.055)*max(0.,1.-a/${OLD.toFixed(1)}),hollow=exp(-a*1.1-(y*y)/(beam*beam*.42)); return amp*(grow*die*env*(cos(ph)+.2*cos(2.*ph))-.75*hollow); }
float wakeFoam(float y,float a,float amp,float beam,float lam){ y=abs(y); float k=6.2831853/lam,o=beam*.55+.5*sqrt(9.81/k)*a; float mid=exp(-y*y/(beam*beam*(.16+.012*a)))*exp(-a*.12); float q=(y-o)/(lam*.3); float crest=exp(-q*q)*exp(-a*.55)*smoothstep(.12,.5,amp); return clamp(mid*(1.-exp(-a*3.))+crest*.8,0.,1.); }`;

export const newTrack = (amp: number, lam: number, beam: number): Track => ({ n: 0, x: new Float32Array(POINTS), z: new Float32Array(POINTS), t: new Float32Array(POINTS), v: new Float32Array(POINTS), amp, lam, beam });

export class Wakes {
  tracks: Track[] = [];
  /** Moves a boat's track on to where it is now. Call it once a tick; it keeps a spot every second or so. */
  push(k: Track, x: number, z: number, speed: number, t: number) {
    const m = k.n; if (m > 1 && t - k.t[m - 2] < OLD / (POINTS - 3)) { k.x[m - 1] = x; k.z[m - 1] = z; k.t[m - 1] = t; k.v[m - 1] = speed; return; } // the newest spot rides along with the boat
    if (m === POINTS) { for (const a of [k.x, k.z, k.t, k.v]) a.copyWithin(0, 1); k.n--; } k.x[k.n] = x; k.z[k.n] = z; k.t[k.n] = t; k.v[k.n] = speed; k.n++; if (k.n === 1) this.push(k, x + 1e-3, z, speed, t);
  }
  /** Adds every wake at a spot to `o`. `t` is the time on the same clock as `push`. */
  at(x: number, z: number, t: number, o: Water) {
    for (const k of this.tracks) {
      const n = k.n, b = (k as Track & { box?: Float32Array }).box; // the traffic keeps the box a wake lies in, its reach included, so most of them are passed over at once
      if (n < 2 || k.amp <= 0 || (b && (x < b[0] || x > b[1] || z < b[2] || z > b[3]))) continue;
      let best = LAT * LAT, bi = -1, bu = 0;
      for (let i = n - 1; i > 0; i--) { const ax = k.x[i - 1], az = k.z[i - 1], dx = k.x[i] - ax, dz = k.z[i] - az, l = dx * dx + dz * dz; if (l < 1e-6) continue; const px = x - ax, pz = z - az; let u = (px * dx + pz * dz) / l; if (u < 0) u = 0; else if (u > 1) { if (i === n - 1) continue; u = 1; } const ex = px - dx * u, ez = pz - dz * u, d = ex * ex + ez * ez; if (d < best) { best = d; bi = i; bu = u; } }
      if (bi < 0) continue; const i = bi, a = t - (k.t[i - 1] + (k.t[i] - k.t[i - 1]) * bu); if (a < 0 || a > OLD) continue; const v = k.v[i - 1] + (k.v[i] - k.v[i - 1]) * bu, dx = k.x[i] - k.x[i - 1], dz = k.z[i] - k.z[i - 1], l = Math.hypot(dx, dz), tx = dx / l, tz = dz / l, y = (x - k.x[i - 1]) * -tz + (z - k.z[i - 1]) * tx;
      const amp = k.amp * Math.min(1, v / 6) * (1 - Math.max(0, (Math.abs(y) - LAT * .75) / (LAT * .25))); const h = shape(y, a, amp, k.lam, k.beam), hy = (shape(y + .15, a, amp, k.lam, k.beam) - shape(y - .15, a, amp, k.lam, k.beam)) / .3, ha = (shape(y, a + .03, amp, k.lam, k.beam) - h) / .03, along = -ha / Math.max(2, v);
      o.y += h; o.sx += hy * -tz + along * tx; o.sz += hy * tx + along * tz; o.vy += ha; }
    return o;
  }
}
