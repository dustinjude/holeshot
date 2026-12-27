// How a ski rides. It knows the water and what the thumbs ask for, and nothing about courses. Metres, seconds, kilograms.
// First carried over from the riding sketch of 26 Dec 2026; the numbers it has to reach are in docs/BUILD.md and test/craft.ts.
import { clamp, type Controls, type Craft, type Hit, type Press, type Water } from './types.ts';
import { type Sea } from './sea.ts';
import { type World } from './world.ts';

/** Push from rest (m/s2), the speed at which the jet stops pushing (m/s), drag, sideways grip (g), and a speed limiter if it has one (m/s). */
export interface Class { a0: number; vj: number; c2: number; mu: number; lim?: number }
export const CLASS: Record<string, Class> = { rental: { a0: 8.6, vj: 58, c2: .0062, mu: 1.5 }, showroom: { a0: 12.4, vj: 76, c2: .0044, mu: 1.8, lim: 31.3 }, stock: { a0: 12.9, vj: 78, c2: .0042, mu: 1.95 }, limited: { a0: 14.3, vj: 84, c2: .0039, mu: 2.05 }, open: { a0: 16.6, vj: 92, c2: .0038, mu: 2.15 } };
/** The dials that are about feel rather than about the craft. */
export const FEEL = { bars: 9, noz: .42, hull: .42, pkF: .20, pkR: .20, fall: .30, bank: .21, lean: .10, phMax: .66, rollK: 26, rollD: 9, pdamp: 2.6, wtW: 2.4, wtA: 1.25, level: 1, spin: 1, brake: 7.5, stuff: 1.5, slam: .05, in: .55, out: .22, cap: 5.5, slope: 1 };
export type Feel = typeof FEEL;
const g = 12, M = 470;                    // gravity a fifth over the real thing, so that jumps do not float; ski and rider together
const PTS = [[1.30, 0, -.30, .13], [.30, -.50, -.32, .25], [.30, .50, -.32, .25], [-.95, -.46, -.34, .185], [-.95, .46, -.34, .185]]; // spots on the hull: ahead, to the right, up from the middle, share of the weight
const { sin, cos, atan2, min, max, abs, sqrt, exp, PI, sign, hypot } = Math;

export class Ski implements Craft {
  x = 0; y = .2; z = 0; vx = 0; vy = 0; vz = 0; yaw = 0; pitch = 0; roll = 0; vyaw = 0; vpitch = 0; vroll = 0; speed = 0; slide = 0; rpm = 0; throttle = 0; steer = 0; brake = 0; weight = 0; air = 0; wet = 1; plane = 0; load = 1; hits: Hit[] = [];
  class: Class; feel: Feel; world: World | null; sea: Sea;
  private jet = 1; private vyA = 0; private V = 0; private latg = 0; private self = 0; private n = new Float64Array(5); private o: Water & { p?: number } = { y: 0, sx: 0, sz: 0, vy: 0, p: 0 };
  constructor(sea: Sea, world: World | null, c: string | Class = 'stock', feel: Feel = FEEL) { this.sea = sea; this.world = world; this.class = typeof c === 'string' ? CLASS[c] : c; this.feel = feel; }
  place(x: number, z: number, yaw: number, speed = 0) { this.x = x; this.z = z; this.yaw = yaw; this.y = this.sea.height(x, z) + .1; this.vx = cos(yaw) * speed; this.vz = sin(yaw) * speed; this.vy = this.vyaw = this.vpitch = this.vroll = this.pitch = this.roll = this.air = this.self = 0; this.V = this.speed = speed; this.hits.length = 0; }
  /** What this hull presses on the water with, for the live wake patch. */
  press(): Press { const f = min(2.2, this.load); return { x: this.x - cos(this.yaw) * .6, z: this.z - sin(this.yaw) * .6, yaw: this.yaw, len: 1.5, wid: .55, force: this.air > .05 ? 0 : 4700 * f, foam: this.air > .05 ? 0 : min(1, abs(this.V) / 14) * 11 }; }
  /** One tick: the water is still for its length, the hull moves in small steps. */
  tick(dt: number, c: Controls) { const k = 2; for (let i = 0; i < k; i++) this.sub(dt / k, c); if (this.world) this.solids(); this.settle(); }
  private settle() { const ch = cos(this.yaw), sh = sin(this.yaw); this.speed = this.vx * ch + this.vz * sh; this.slide = -this.vx * sh + this.vz * ch; this.plane = clamp((this.speed - 4) / 6, 0, 1); }

  private sub(dt: number, inp: Controls) {
    const s = this, A = s.feel, c = s.class, m = M, N = s.n, W = s.o; s.steer += (inp.steer - s.steer) * min(1, dt * A.bars); s.weight += (inp.weight - s.weight) * min(1, dt * 8); s.throttle += (inp.throttle - s.throttle) * min(1, dt * (inp.throttle > s.throttle ? 7 : 4)); s.brake += (inp.brake - s.brake) * min(1, dt * 8);
    const ch = cos(s.yaw), sh = sin(s.yaw), ct = cos(s.pitch), st = sin(s.pitch), cp = cos(s.roll), sp = sin(s.roll); // the hull's own axes: F ahead, R right, U up
    const Fx = ct * ch, Fy = st, Fz = ct * sh, U1x = -st * ch, U1y = ct, U1z = -st * sh, Rx = -sh * cp - U1x * sp, Ry = -U1y * sp, Rz = ch * cp - U1z * sp, Ux = U1x * cp - sh * sp, Uy = U1y * cp, Uz = U1z * cp + ch * sp;
    const u = s.vx * ch + s.vz * sh, lat = -s.vx * sh + s.vz * ch, V = sqrt(s.vx * s.vx + s.vz * s.vz); const lift = 1 + .32 * min(1.4, V / 26) * (V / 6.2) * (V / 6.2) * .5, k0 = m * g / .26 * lift, cd = 2 * m * sqrt(k0 / m); // lift grows with the square of speed: .26 m deep at rest, skimming at speed
    let fx = 0, fy = -m * g, fz = 0, Mq = 0, Mp = 0, wet = 0, slam = 0, sN = 0, bow = 0, dip = 0;
    for (let i = 0; i < 5; i++) { const [a, b, e, w] = PTS[i], px = s.x + Fx * a + Rx * b + Ux * e, py = s.y + Fy * a + Ry * b + Uy * e, pz = s.z + Fz * a + Rz * b + Uz * e; s.sea.at(px, pz, W); dip += (W.p ?? 0) * .2; const d = W.y - s.self - py; N[i] = 0; if (d <= 0) continue; // `self` is the hollow this very hull has pressed: it must not sink into its own dent
      const vy = s.vy + s.vpitch * a * ct - s.vroll * b * cp, rise = W.vy + W.sx * s.vx + W.sz * s.vz - vy; let n = k0 * w * min(d, .45) + cd * w * (rise > 0 ? A.in : A.out) * rise; if (n < 0) n = 0; if (n > m * g * A.cap * w) n = m * g * A.cap * w; if (rise > 1.2) slam += cd * w * A.in * (rise - 1.2);
      N[i] = n; wet += w; const q = 1 / sqrt(1 + W.sx * W.sx + W.sz * W.sz); fx -= n * W.sx * q * A.slope; fy += n * q; fz -= n * W.sz * q * A.slope; sN += n; Mq += n * a; Mp -= n * b; if (i === 0) bow = d; }
    s.self += (dip - s.self) * min(1, dt * 3); const Nf = N[0] + .6 * (N[1] + N[2]), Nr = N[3] + N[4] + .4 * (N[1] + N[2]), inWater = wet > 0; s.wet = wet; s.load = sN / (m * g); s.jet += ((N[3] + N[4] > 0 || s.air < .05 ? 1 : 0) - s.jet) * min(1, dt * 18);
    const T = m * c.a0 * s.throttle * max(0, 1 - u / c.vj) * s.jet * (1 - s.brake) * (c.lim ? clamp((c.lim + .6 - u) * 1.2, 0, 1) : 1), de = s.steer * A.noz * (1 - .35 * min(1, V / 36)); fx += T * (cos(de) * ch + sin(de) * sh); fz += T * (cos(de) * sh - sin(de) * ch); let Mr = 1.35 * T * sin(de); // the jet pushes only while its intake is in the water, and it points where the bars point it
    s.rpm += (clamp(.12 + s.throttle * (.5 + .38 * min(1, V / 36) + (s.jet < .5 ? .25 : 0)), 0, 1) - s.rpm) * min(1, dt * (s.jet < .5 ? 14 : 7));
    if (inWater) { // sideways grip at the front of the hull and at the sponsons: grows, peaks, lets go, in proportion to the load on each
      const qv = min(1, (u / 8.5) * (u / 8.5)), uu = max(4, abs(u)), hs = s.steer * A.hull * (1 - .6 * min(1, uu / 38)) * (1 + .25 * s.weight) * qv, bf = atan2(lat + s.vyaw * .95, uu) - hs, br = atan2(lat - s.vyaw * .9, uu); const mf = c.mu * (1 + .1 * s.weight), mr = c.mu * (1 - .09 * s.weight) * (1 - .22 * s.brake), cur = (b: number, pk: number) => { const x = b / pk, X = abs(x); return X <= 1 ? 2 * x / (1 + x * x) : sign(x) * (1 - A.fall * (1 - 1 / X)); };
      const cap = m * g * 2.2, Ff = -mf * min(Nf, cap) * qv * cur(bf, A.pkF), Fr = -mr * min(Nr, cap) * qv * cur(br, A.pkR), ts = max(0, abs(br) - .35), dF = Ff * sin(hs); fx += -sh * (Ff + Fr) - ch * dF; fz += ch * (Ff + Fr) - sh * dF; Mr += .95 * Ff - .9 * Fr - s.vyaw * m * (.8 + 9 * min(1, ts * 2.2) * A.spin); s.latg = (Ff + Fr) / (m * 9.81);
      const hump = 1.9 * exp(-(((V - 5.5) / 2.6) ** 2)), wf = min(1, sN / (m * g)), D = m * ((.45 + hump * (1 - .5 * max(0, s.weight))) * wf + c.c2 * V * V * (.25 + .75 * wf) + s.brake * A.brake * min(1, V / 4) + A.stuff * max(0, bow - .16) * V) + slam * A.slam; if (V > .05) { fx -= D * s.vx / V; fz -= D * s.vz / V; }
    } else { const D = m * c.c2 * .25 * V; fx -= D * s.vx; fz -= D * s.vz; s.latg = 0; Mr -= s.vyaw * m * .12; }
    Mq += T * .3 + m * .35 - m * .9 * s.brake * (inWater ? 1 : 0) - s.weight * m * (inWater ? A.wtW : A.wtA) - s.vpitch * m * (inWater ? A.pdamp : .8); const want = clamp(s.latg * A.bank + s.steer * A.lean, -A.phMax, A.phMax); Mp += inWater ? m * A.rollK * (want - s.roll) - s.vroll * m * A.rollD : m * 2.5 * (-s.roll * A.level) - s.vroll * m * .5; if (!inWater) Mq += m * A.level * 1.5 * (-.02 - s.pitch);
    s.vx += fx / m * dt; s.vy += fy / m * dt; s.vz += fz / m * dt; s.vyaw += Mr / (m * .8) * dt; s.vpitch += Mq / (m * .78) * dt; s.vroll += Mp / (m * .17) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.yaw += s.vyaw * dt; s.pitch = clamp(s.pitch + s.vpitch * dt, -1.2, 1.3); s.roll = clamp(s.roll + s.vroll * dt, -1.2, 1.2);
    if (inWater) { if (s.air > .12) { // a landing is judged once, on how the hull meets the slope under it: a little nose up is free, flat slaps, nose down digs, sideways scrubs
        s.sea.at(s.x, s.z, W); const up = (s.pitch - atan2(W.sx * s.vx + W.sz * s.vz, max(1, s.V || V))) * 57.3, hard = min(1, max(0, -s.vyA - 1) / 5), yw = abs(atan2(lat, max(1, u))), lost = (up < 4 ? min(.42, .01 + (4 - up) * .0135) : up < 15 ? .01 : min(.25, .01 + (up - 15) * .012)) + min(.25, max(0, yw - .1) * .42) + min(.12, abs(s.roll) * .2), k = 1 - lost * hard; s.vx *= k; s.vz *= k; s.hits.push({ kind: up < -8 ? 'stuff' : 'land', force: hard, x: s.x, y: W.y, z: s.z, nx: 0, nz: 0 }); }
      else if (slam > m * g * 1.2 && s.hits.length < 4) s.hits.push({ kind: 'slap', force: min(1, slam / (m * g * 6)), x: s.x, y: W.y, z: s.z, nx: 0, nz: 0 }); s.air = 0; s.vyA = 0; } else { s.air += dt; s.vyA = s.vy; } s.V = V;
    if (!Number.isFinite(s.x + s.y + s.z + s.yaw + s.pitch + s.roll)) throw new Error('the ski left the numbers'); void PI;
  }
  // Walls, docks and posts: the hull is a short thick line, pushed out and robbed of some of its speed.
  private solids() {
    const s = this, W = s.world!; for (const a of [1.15, 0, -1.1]) { const px = s.x + cos(s.yaw) * a, pz = s.z + sin(s.yaw) * a, R = .55; W.near(px, pz, 4, q => { const dx = q.x1 - q.x0, dz = q.z1 - q.z0, l = dx * dx + dz * dz, t = l ? clamp(((px - q.x0) * dx + (pz - q.z0) * dz) / l, 0, 1) : 0, ex = px - q.x0 - dx * t, ez = pz - q.z0 - dz * t, d = hypot(ex, ez), r = R + q.r; if (d >= r || s.y > q.y1 + .7) return;
      let nx = d > 1e-4 ? ex / d : 1, nz = d > 1e-4 ? ez / d : 0, deep = r - d; if (q.r === 0 && W.dist(px, pz) < 0) { nx = -nx; nz = -nz; deep = r + d; } if (q.kind === 'beach') { const k = .94; s.vx *= k; s.vz *= k; if (deep < 1.2) return; }
      s.x += nx * deep; s.z += nz * deep; const vn = s.vx * nx + s.vz * nz; if (vn < 0) { const e = 1.35; s.vx -= vn * e * nx; s.vz -= vn * e * nz; s.vx *= .96; s.vz *= .96; s.vyaw += (a >= 0 ? 1 : -1) * (cos(s.yaw) * nz - sin(s.yaw) * nx) * min(3, -vn * .25); if (-vn > .8) s.hits.push({ kind: q.kind === 'dock' ? 'dock' : q.kind === 'beach' ? 'beach' : 'wall', force: min(1, -vn / 14), x: px, y: s.y, z: pz, nx, nz }); } }); }
  }
}
