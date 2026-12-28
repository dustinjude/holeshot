// A boat with somebody at the wheel. Tell it which way and how fast, or give it a line to follow, and it goes the way a boat of its kind does: it lifts and leans with
// the water and leaves its wake. The patrol and the boats of the story are steered by this; the everyday traffic has lanes of its own (traffic.ts) and keeps clear of these.
import { clamp, ease, G, KNOT, smooth, wrapPi, type Boat, type Track, type Water } from './types.ts';
import { KINDS, type Kind } from './traffic.ts';
import { newTrack } from './wakes.ts';
import { type Sea } from './sea.ts';
import { type World } from './world.ts';

let number = 90000;                          // boats counted from here on are steered by somebody

/** A smooth line through a few points, measured along its length. With `round` it closes on itself. */
export class Rail {
  readonly long: number;
  readonly round: boolean;
  private x: number[] = []; private z: number[] = []; private at: number[] = [0];
  constructor(points: [x: number, z: number][], round = false) {
    this.round = round;
    const n = points.length, P = (i: number) => points[round ? (i + n * 2) % n : clamp(i, 0, n - 1)], legs = round ? n : n - 1;
    for (let i = 0; i < legs; i++) {
      const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
      for (let j = 0; j < m; j++) this.add(a, b, c, d, j / m);
    }
    this.add(P(legs - 1), P(legs), P(legs), P(legs), 0);
    for (let i = 1; i < this.x.length; i++) this.at.push(this.at[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]));
    this.long = this.at[this.at.length - 1];
  }
  private add(a: number[], b: number[], c: number[], d: number[], u: number) {
    const f = (i: number) => .5 * (2 * b[i] + (c[i] - a[i]) * u + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * u * u + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * u * u * u);
    this.x.push(f(0)); this.z.push(f(1));
  }
  private find(s: number) { let a = 0, b = this.at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.at[m] <= s) a = m; else b = m; } return a; }
  /** The spot `s` metres along it. */
  spot(s: number): [x: number, z: number] {
    if (this.round) s = ((s % this.long) + this.long) % this.long;
    s = clamp(s, 0, this.long);
    const i = this.find(s), u = (s - this.at[i]) / Math.max(1e-6, this.at[i + 1] - this.at[i]);
    return [this.x[i] + (this.x[i + 1] - this.x[i]) * u, this.z[i] + (this.z[i + 1] - this.z[i]) * u];
  }
  heading(s: number) { const a = this.spot(this.round ? s - 3 : Math.min(s, this.long - 3) - 3), b = this.spot(this.round ? s + 3 : Math.max(s, 3) + 3); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  /** How far along it the nearest spot to (x, z) is. */
  nearest(x: number, z: number) { let best = 1e18, k = 0; for (let i = 0; i < this.x.length; i++) { const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < best) { best = d; k = i; } } return this.at[k]; }
}

export class Helm {
  readonly b: Boat;
  readonly k: Kind;
  readonly track: Track;
  go: number;                                // the heading asked for, when it has no line
  want = 0;                                  // the speed asked for, m/s
  push: number; stop: number;                // how quickly it gains and loses speed, m/s a second
  side = 9;                                  // how hard it can turn, m/s a second
  rail: Rail | null = null;
  s = 0;                                     // metres along its line
  drift: [vx: number, vz: number] | null = null;   // nobody at the wheel, no engine: it goes with the wind
  aft = .3;                                  // where its wake begins: behind its middle, as a share of its length
  private aside: { x: number; z: number; dx: number; dz: number; t: number; secs: number } | null = null;
  private h = new Float32Array(4);
  private vy = 0; private vp = 0; private vr = 0; private trim = 0; private rate = 0; private n = 0;
  private w: Water = { y: 0, sx: 0, sz: 0, vy: 0 };

  constructor(kind: string, x: number, z: number, yaw: number, speed = 0, from?: Boat) {
    const k = this.k = KINDS[kind];
    this.b = from ?? { id: number++, kind, x, y: 0, z, yaw, pitch: 0, roll: 0, speed, len: k.len, beam: k.beam, track: null };
    this.go = this.b.yaw; this.want = this.b.speed;
    this.push = k.plane ? 4.2 : clamp(14 / k.len, .12, .5); this.stop = k.plane ? 6.5 : clamp(20 / k.len, .2, .8);
    this.track = this.b.track ?? (this.b.track = newTrack(k.amp, k.lam, k.beam));
  }
  /** Sends it along a line from where the line is nearest, or from `s` metres along it. */
  along(rail: Rail, knots: number, s = rail.nearest(this.b.x, this.b.z)) { this.rail = rail; this.s = s; this.drift = null; this.want = knots * KNOT; return this; }
  /** Pushes it sideways to a spot in so many seconds, slowly at first and slowly at the end, without turning it: a ship with thrusters at both ends. */
  shove(x: number, z: number, secs: number) { const b = this.b; this.aside = { x: b.x, z: b.z, dx: x - b.x, dz: z - b.z, t: 0, secs }; this.rail = null; this.drift = null; this.want = 0; return this; }
  /** How far it has been pushed, 0 to 1. 1 as well when nobody is pushing it. */
  get shoved() { const a = this.aside; return a ? a.t / a.secs : 1; }
  /** How fast it is moving sideways, m/s. */
  get sway() { const a = this.aside; if (!a) return 0; const u = a.t / a.secs; return 6 * u * (1 - u) * Math.hypot(a.dx, a.dz) / a.secs; }
  /** It has come to the end of its line. */
  get done() { return !!this.rail && !this.rail.round && this.s >= this.rail.long - .5; }

  tick(dt: number, sea: Sea, world: World | null = null) {
    const b = this.b, k = this.k, was = b.yaw;
    if (this.aside) {
      const a = this.aside, u = smooth(0, 1, (a.t = Math.min(a.secs, a.t + dt)) / a.secs);
      b.speed = Math.max(0, b.speed - this.stop * dt); b.x = a.x + a.dx * u; b.z = a.z + a.dz * u;
      b.yaw = wrapPi(b.yaw + wrapPi(this.go - b.yaw) * Math.min(1, dt * .2));
      if (a.t >= a.secs) this.aside = null;
    } else if (this.drift) {
      b.speed = Math.max(0, b.speed - this.stop * .25 * dt);
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), x = b.x + (this.drift[0] + c * b.speed) * dt, z = b.z + (this.drift[1] + s * b.speed) * dt;
      if (!world || (world.dist(x, z) > 1 && world.open(x, z, 1))) { b.x = x; b.z = z; }
    } else if (this.rail) {
      const r = this.rail, left = r.round ? 1e9 : r.long - this.s, v = Math.min(this.want, Math.sqrt(2 * this.stop * .8 * Math.max(0, left)));
      b.speed += clamp(v - b.speed, -this.stop * dt, this.push * dt); this.s += b.speed * dt;
      if (!r.round) this.s = Math.min(this.s, r.long);
      const [x, z] = r.spot(this.s); b.x = x; b.z = z;
      if (left > .5) b.yaw = wrapPi(was + wrapPi(r.heading(this.s) - was) * Math.min(1, dt * (k.len > 60 ? .6 : 3)));
    } else {
      const off = wrapPi(this.go - b.yaw), swing = Math.min(1.1, this.side / Math.max(5, b.speed));
      b.speed += clamp(this.want - b.speed, -this.stop * dt, this.push * dt);
      this.rate = ease(this.rate, clamp(off * 2.4, -swing, swing), 4, dt);
      b.yaw = wrapPi(b.yaw + this.rate * dt);
      const x = b.x + Math.cos(b.yaw) * b.speed * dt, z = b.z + Math.sin(b.yaw) * b.speed * dt;
      // It never puts itself on the land, whatever it was told.
      if (!world || (world.dist(x, z) > 3 && world.depth(x, z) > k.draft && world.open(x, z, k.beam * .7))) { b.x = x; b.z = z; }
      else { b.speed *= .9; b.yaw = was + clamp(off, -1, 1) * dt; }
    }
    if (this.rail || this.drift) this.rate = ease(this.rate, wrapPi(b.yaw - was) / dt, 4, dt);
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    if (b.speed > .6) sea.wakes.push(this.track, b.x - c * k.len * this.aft, b.z - s * k.len * this.aft, b.speed, sea.t);
    if (k.len < 100) this.float(dt, sea, c, s);
  }

  /** Lifts, noses up and leans: four spots under the hull, one a tick. */
  private float(dt: number, sea: Sea, c: number, s: number) {
    const b = this.b, { len, beam, draft, plane } = this.k, H = this.h, i = this.n++ & 3;
    const u = i === 0 ? len * .36 : i === 1 ? -len * .36 : 0, w = i === 2 ? -beam * .36 : i === 3 ? beam * .36 : 0;
    H[i] = sea.at(b.x + c * u - s * w, b.z + s * u + c * w, this.w, 1).y;
    const up = plane ? smooth(.45, 1.1, b.speed / Math.sqrt(G * len)) : 0, wy = 2 * Math.PI / (.9 + len * .06), wr = 2 * Math.PI / (1 + beam * .28), soft = Math.min(1, 9 / len);
    this.trim = ease(this.trim, plane * up * Math.PI / 180, 1.6, dt);
    const y = (H[0] + H[1] + H[2] + H[3]) / 4 * (.35 + .55 * soft) + up * draft * .42, p = Math.atan2(H[0] - H[1], len * .72) * (.4 + .5 * soft) + this.trim;
    const r = Math.atan2(H[3] - H[2], beam * .72) * -.5 * soft + clamp(this.rate * b.speed / G * (plane ? 1.05 : -.35), -.34, .34);
    this.vy += ((y - b.y) * wy * wy - this.vy * wy * 1.1) * dt; b.y += this.vy * dt;
    this.vp += ((p - b.pitch) * wy * wy - this.vp * wy * 1.1) * dt; b.pitch += this.vp * dt;
    this.vr += ((r - b.roll) * wr * wr - this.vr * wr * .9) * dt; b.roll += this.vr * dt;
  }
}
