// Riders who are not the player. They ride the same craft on the same water as everybody else and only decide what the hands do:
// where to go (a racing line worked out from the buoys), how fast the next bend can be taken, and whom to keep clear of.
import { clamp, ease, rng, wrapPi, type Boat, type Controls } from '../core/types.ts';
import { type Ski } from '../core/craft.ts';
import { type Lead } from '../core/ways.ts';
import { type Buoy } from './lap.ts';

export const STEP = 5;                              // metres between points of the line
const NEAR = 3.3, WIDE = 13;                 // how close to a buoy the line may pass, and how far out

/**
 * The line round a set of buoys. Between two buoys it is one smooth curve; how wide it passes each of them, at what angle and how roundly is
 * found by trying small changes over and over and keeping whatever makes the lap quicker.
 */
export class Line implements Lead {
  n = 0;
  x = new Float32Array(0);
  z = new Float32Array(0);
  bend = new Float32Array(0);                // how sharply it turns at each point, one over the radius
  gate: number[] = [];                       // the point of the line that passes each buoy
  time = 0;                                  // what a good rider should need for a lap, roughly
  private buoys: Buoy[];

  constructor(buoys: Buoy[]) {
    this.buoys = buoys;
    const m = buoys.length;
    // Three numbers for each buoy: metres out from it, the angle it is passed at, and how round the curve is there.
    const q = buoys.flatMap(() => [4, 0, 1]), size = [2, .16, .16], low = [NEAR, -.8, .45], high = [WIDE, .8, 1.7];
    let best = this.lay(q, 9);
    for (let round = 0, k = 1; round < 26; round++, k *= .86) {
      for (let i = 0; i < 3 * m; i++) {
        for (const way of [1, -1]) {
          const was = q[i], to = clamp(was + way * size[i % 3] * k, low[i % 3], high[i % 3]);
          if (to === was) continue;
          q[i] = to;
          const t = this.lay(q, 9);
          if (t < best - 1e-4) best = t; else q[i] = was;
        }
      }
    }
    this.time = this.lay(q, STEP);
  }

  /** Draws the line with a point every `step` metres and gives the time a lap of it takes. */
  private lay(q: number[], step: number) {
    const B = this.buoys, m = B.length, px: number[] = [], pz: number[] = [], gate: number[] = [];
    const at = B.map((b, i) => {
      const c = Math.cos(q[3 * i + 1]), s = Math.sin(q[3 * i + 1]);
      return { x: b.x + b.gx * q[3 * i], z: b.z + b.gz * q[3 * i], fx: b.fx * c - b.fz * s, fz: b.fx * s + b.fz * c, k: q[3 * i + 2] };
    });
    for (let i = 0; i < m; i++) {
      const a = at[i], b = at[(i + 1) % m], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(6, Math.round(l * 1.06 / step));
      gate.push(px.length);
      for (let j = 0; j < n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t, h1 = t3 - 2 * t2 + t, h2 = t3 - t2, h3 = 3 * t2 - 2 * t3;
        px.push(a.x + (b.x - a.x) * h3 + (a.fx * a.k * h1 + b.fx * b.k * h2) * l);
        pz.push(a.z + (b.z - a.z) * h3 + (a.fz * a.k * h1 + b.fz * b.k * h2) * l);
      }
    }
    const n = px.length, bend = new Float32Array(n), d = new Float32Array(n), v = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = (i + n - 1) % n, r = (i + 1) % n, ax = px[i] - px[p], az = pz[i] - pz[p], bx = px[r] - px[i], bz = pz[r] - pz[i];
      d[i] = Math.hypot(bx, bz);
      bend[i] = Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / ((d[i] + Math.hypot(ax, az)) / 2);
      v[i] = Math.min(38, Math.sqrt(15.5 / Math.max(1e-3, Math.abs(bend[i]))));
    }
    // Twice round each way: no quicker into a bend than it can slow down, no quicker out than it can pull.
    for (let i = 2 * n; i >= 0; i--) v[i % n] = Math.min(v[i % n], Math.sqrt(v[(i + 1) % n] ** 2 + 2 * 5 * d[i % n]));
    for (let i = 0; i < 2 * n; i++) { const u = v[i % n]; v[(i + 1) % n] = Math.min(v[(i + 1) % n], Math.sqrt(u * u + 2 * Math.max(.4, 11.5 * (1 - u / 40)) * d[i % n])); }
    let t = 0;
    for (let i = 0; i < n; i++) t += d[i] / Math.max(1, (v[i] + v[(i + 1) % n]) / 2);
    this.n = n; this.x = Float32Array.from(px); this.z = Float32Array.from(pz); this.bend = bend; this.gate = gate;
    return t;
  }
  /** Which way the line runs at a point. */
  heading(i: number) { const p = (i + this.n - 1) % this.n, q = (i + 1) % this.n; return Math.atan2(this.z[q] - this.z[p], this.x[q] - this.x[p]); }
  /** The line beside (x, z), whose nearest point is `i`, or `ahead` metres further on: its heading, how sharply it turns, and the spot itself. */
  spot(i: number, x: number, z: number, ahead = 0): [heading: number, bend: number, x: number, z: number] {
    const n = this.n, X = this.x, Z = this.z;
    let a = i, b = (i + 1) % n, dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1, u = ((x - X[a]) * dx + (z - Z[a]) * dz) / l;
    if (u < 0) { b = a; a = (a + n - 1) % n; dx = X[b] - X[a]; dz = Z[b] - Z[a]; l = Math.hypot(dx, dz) || 1; u = ((x - X[a]) * dx + (z - Z[a]) * dz) / l; }
    for (u += ahead; u > l;) { u -= l; a = b; b = (b + 1) % n; dx = X[b] - X[a]; dz = Z[b] - Z[a]; l = Math.hypot(dx, dz) || 1; }
    const k = clamp(u / l, 0, 1), ha = this.heading(a);
    return [ha + wrapPi(this.heading(b) - ha) * k, this.bend[a] + (this.bend[b] - this.bend[a]) * k, X[a] + dx * k, Z[a] + dz * k];
  }
}

/** How well somebody rides: `grip` is how much of the hull's hold they dare to use, `sharp` how cleanly they hit the line, `gas` how much of the throttle they use on the straights. */
export interface Skill { grip: number; sharp: number; gas: number }
// How the hands steer: how far ahead they feel (seconds), how briskly they come back to the line, how keenly they point where they want to go,
// how much they calm a swing, and the most bar worth using.
const LAG = .25, BACK = 1.4, KEEN = 2, SWING = .03, MOST = .6;
/** One number from 0 (a careful beginner) to 1 (as fast as this craft goes round), with a little luck for the day. */
export function skill(pace: number, luck: () => number): Skill {
  const p = clamp(pace + (luck() - .5) * .08, 0, 1.05);
  return { grip: .34 + .7 * p, sharp: .2 + .8 * p, gas: .93 + .07 * p };
}

export class Pilot {
  at = 0;                                    // the point of the line it is passing
  side = 0;                                  // metres it wants to ride to the right of the line, to get by or to keep clear
  push = 1;                                  // a hand on its back: 1.03 presses on, .95 waits a little
  end = 0;                                   // how fast it may still be where a way with an end stops, m/s: 0 comes to rest there
  most = 99;                                 // no faster than this, m/s
  readonly controls: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };
  private line: Lead;
  skill: Skill;
  private r: () => number;
  private drift = 0;
  private aim = 0;
  private lane: number;

  constructor(line: Lead, s: Skill, seed: number) { this.line = line; this.skill = s; this.r = rng(seed); this.lane = (this.r() - .5) * 2.4; }
  /** Rides another line from now on. */
  course(line: Lead) { this.line = line; this.at = 0; }
  /** Metres still to go on a way that has an end, more or less. */
  get left() { return this.line.open ? (this.line.n - 1 - this.at) * STEP : 1e9; }
  find(x: number, z: number) { const l = this.line; let b = 1e9; for (let i = 0; i < l.n; i++) { const d = (l.x[i] - x) ** 2 + (l.z[i] - z) ** 2; if (d < b) { b = d; this.at = i; } } }

  /** What the hands do now. `others` are the skis around, this one included. */
  drive(me: Ski, others: Ski[], boats: Boat[], dt: number): Controls {
    const l = this.line, c = this.controls, V = Math.max(1, Math.hypot(me.vx, me.vz)), n = l.n, last = l.open ? n - 1 : 1e9;
    // Along the line: only ever forward, and only as far as the nearest point.
    for (let k = 0; k < 6 && this.at < last; k++) { const j = (this.at + 1) % n; if ((l.x[j] - me.x) ** 2 + (l.z[j] - me.z) ** 2 < (l.x[this.at] - me.x) ** 2 + (l.z[this.at] - me.z) ** 2) this.at = j; else break; }
    if (this.at < last && (l.x[this.at] - me.x) ** 2 + (l.z[this.at] - me.z) ** 2 > 45 * 45) this.find(me.x, me.z);

    // Nobody rides the same line twice: the aim wanders a little, less for the good ones.
    if (this.r() < dt * .7) this.drift = (this.r() - .5) * 3.4 * (1.25 - this.skill.sharp);
    let wide = 9;
    let want = this.lane * (1.2 - this.skill.sharp) + this.drift, lift = 1, back = false;
    const hc = Math.cos(me.yaw), hs = Math.sin(me.yaw);
    for (const o of others) {
      if (o === me) continue;
      const dx = o.x - me.x, dz = o.z - me.z, f = dx * hc + dz * hs, q = -dx * hs + dz * hc;
      if (f > 16 || f < -3.6 || Math.abs(q) > 4.5) continue;
      const room = f > 3 ? 2.5 : 2, over = room - Math.abs(q);
      if (over <= 0) continue;
      const closing = me.speed - (o.vx * hc + o.vz * hs), k = f > 3 ? clamp(1.25 - f / 16, .2, 1) * clamp(.4 + closing * .25, .25, 1) : 1;
      want += (q > 0 ? -1 : 1) * over * 1.25 * k + this.side * .5 * k;
      if (f > 1.5 && f < 7 && closing > 2 && Math.abs(q) < 1.2) lift = Math.min(lift, .35);
    }
    for (const b of boats) {
      const dx = b.x - me.x, dz = b.z - me.z, f = dx * hc + dz * hs;
      if (f < -b.len || f > b.len + 6 + V * 3.6) continue;
      // How the boat lies to the way the ski goes: how much room it takes up along that way and across it, and how it moves in both.
      const c = Math.cos(b.yaw - me.yaw), n = Math.sin(b.yaw - me.yaw), along = (Math.abs(c) * b.len + Math.abs(n) * b.beam) / 2, across = (Math.abs(n) * b.len + Math.abs(c) * b.beam) / 2;
      const gap = f - along - 1.5;
      if (gap > V * 3 || f + along < -3) continue;
      const now = -dx * hs + dz * hc, when = clamp(gap / Math.max(3, V - b.speed * c), 0, 3.4), q = now + b.speed * n * when, over = across + 3.4 - Math.abs(q);
      if (over <= 0) continue;
      want += (q > 0 ? -1 : 1) * over * 1.35; wide = 22;
      // Right behind it: wait. Beside it and not yet past its middle: drop back and go round the stern, or the two would run on side by side for ever.
      if (gap > 0) { if (gap < 5 + V * .45 && Math.abs(q) < across + .8) lift = Math.min(lift, .2); } else if (f > 0) back = true;
    }
    this.side = ease(this.side, clamp(want, -wide, wide), 3.2, dt);

    // Where the ski will be a moment from now (the hull takes about that long to answer), and how far off the line, and pointing which way.
    const vr = V * me.vyaw * LAG * .5, course = V > 4 ? Math.atan2(me.vz, me.vx) : me.yaw, cx = Math.cos(course), cz = Math.sin(course);
    const X = me.x + (V * cx - vr * cz) * LAG, Z = me.z + (V * cz + vr * cx) * LAG, soon = course + clamp(me.vyaw, -1.2, 1.2) * LAG;
    const [h, turn, lx, lz] = l.spot(this.at, X, Z), e = clamp(-(X - lx) * Math.sin(h) + (Z - lz) * Math.cos(h) - this.side, -16, 16);
    // The rate of turn that takes it back to the line, how much bar that needs at this speed, and less of it while the hull is still swinging.
    // More than about six tenths of the bars only makes the bow wash out, so nobody asks for it.
    const rate = V * turn + (KEEN + .5 * this.skill.sharp) * wrapPi(h - Math.atan(BACK * e / Math.max(9, V)) - soon);
    const steer = clamp(rate * Math.max(9, V) / 34 + (rate - me.vyaw) * SWING, -MOST, MOST);
    this.aim = ease(this.aim, steer, 7 + 6 * this.skill.sharp, dt);
    c.steer = this.aim;

    // The fastest each bend ahead allows, brought back to here by how quickly the craft can lose speed.
    const hold = 15.5 * this.skill.grip * this.push, slow = 5.2;
    let v = this.most;
    for (let k = 0, d = 0; k < 26; k++, d += STEP) {
      if (this.at + 1 + k >= last) {
        // The end of the way: slow down for it, and once past it stay stopped instead of turning back.
        const ex = l.x[last] - me.x, ez = l.z[last] - me.z, before = ex * (l.x[last] - l.x[last - 1]) + ez * (l.z[last] - l.z[last - 1]) > 0;
        v = Math.min(v, Math.sqrt(this.end ** 2 + 2 * 3.4 * (before ? Math.max(0, Math.hypot(ex, ez) - 5) : 0)));
        break;
      }
      const b = Math.abs(l.bend[(this.at + 1 + k) % n]);
      v = Math.min(v, Math.sqrt(hold / Math.max(b, 1e-3) + 2 * slow * Math.max(0, d - 3)));
    }
    // Slow down with the brake while still pointing straight; in the bend itself keep some throttle, because a jet with no water in it does not steer.
    const over = me.speed - v, turning = Math.abs(turn) > .012 || Math.abs(this.aim) > .3;
    c.throttle = Math.min(lift, over > .4 ? (turning ? .3 : over > 2 ? 0 : .35) : this.skill.gas * Math.min(1, this.push + .02));
    c.brake = over > 1.5 ? clamp((over - 1.5) / 4, 0, turning ? .4 : .9) : 0;
    if (back) { c.throttle = Math.min(c.throttle, .15); c.brake = Math.max(c.brake, .6); }
    // Weight back over a crest, forward to bite into a bend.
    c.weight = me.air > .1 ? clamp(-(me.pitch - .1) * 2, -.6, .6) : Math.abs(this.aim) > .7 && me.speed > 12 ? .25 : 0;
    return c;
  }
}
