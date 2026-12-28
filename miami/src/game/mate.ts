// Somebody who rides with the player and rides very well: finds the way to him, comes up beside him, stays level through his turns, races him along a straight line, and
// rides off when it is over. Beside him the hands follow his course and his speed; from far away, or with land in between, they follow a way over the water.
// Here too: the camera that has them both in the picture, and what it takes to be gone without anybody seeing it.
import { type Ski } from '../core/craft.ts';
import { TICK } from '../core/sea.ts';
import { eye, type Fairway } from '../core/traffic.ts';
import { clamp, ease, mix, smooth, wrapPi, type Boat, type Controls } from '../core/types.ts';
import { Way, type Ways } from '../core/ways.ts';
import { type World } from '../core/world.ts';
import { type Bay, type Shot } from './bay.ts';
import { Pilot, skill } from './pilot.ts';
import { type Play, type Script, type Things } from './script.ts';

const LAG = .25, NEAR = 75;                   // how far ahead the hands feel, seconds; and from how near they ride by eye
const SEES = 2.6;                             // how far ahead it looks for things in the way, seconds
const SHY = 4.1, SOON = .6;                   // closer than this to somebody beside it, metres between the middles, it gives way; and how far ahead it feels that, seconds
const MOST = .62;                             // the most bar worth using: any more and the bow washes out
const SWING = 13;                             // how hard it can swing across to another line, m/s a second
const HOLD = 5, KEEN = 1.2;                   // how quickly it can count on losing speed, m/s a second; and how much faster it rides for each metre it is behind

export class Mate {
  side = 1;                                   // 1 on his right, -1 on his left
  gap = 5.2;                                  // metres between the two middles
  ahead = .5;                                 // metres in front of him, negative behind
  far = 1e9;                                  // how far away the player is
  beside = 0;                                 // seconds it has been in its place
  readonly controls: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };
  private world: World;
  private ways: Ways;
  private pilot: Pilot | null = null;
  private way: Way | null = null;
  private to = [0, 0];                        // where that way ends
  private asked = false;
  private t = 0;
  private aim = 0;
  private pace = 0; private gain = 0;         // how fast the player rides, and how quickly he gains speed
  private tight = false;                      // no room beside him on either side
  private dry = 0; private turns = 0;         // how often in a row there was no water in its place; and how he turns on the whole
  private over = 0; private wait = 99;        // metres to ride to the right of its place, to get past something; and how fast it may go while it cannot
  private off = 0;                            // how far over it is by now
  private next = 0;                           // seconds until it looks ahead again
  private quick = 1;                          // how sharply it steers just now

  constructor(world: World, ways: Ways, side = 1) { this.world = world; this.ways = ways; this.side = side; }

  /** Is there nothing but water between here and there? */
  private sees(x: number, z: number, X: number, Z: number) {
    const l = Math.hypot(X - x, Z - z), n = Math.ceil(l / 6);
    for (let i = 1; i < n; i++) if (this.world.dist(x + (X - x) * i / n, z + (Z - z) * i / n) < 3) return false;
    return true;
  }

  /** Beside him: comes to his side and stays there. */
  drive(me: Ski, him: Ski, others: Ski[], boats: Boat[], dt: number): Controls {
    const c = this.controls, V = Math.max(1, Math.hypot(me.vx, me.vz)), U = Math.hypot(him.vx, him.vz);
    const h = U > 3 ? Math.atan2(him.vz, him.vx) : him.yaw, ch = Math.cos(h), sh = Math.sin(h);
    this.t += dt;
    const d = this.far = Math.hypot(him.x - me.x, him.z - me.z);
    if (d > NEAR || (this.way && d > NEAR * .6) || !this.sees(me.x, me.z, him.x, him.z)) return this.come(me, him, others, boats, dt);
    this.way = null; this.asked = false;
    // His place beside the player, unless there is no water: then on the other side, and if there is none there either, close behind. Not for every twitch of his bars, though.
    this.turns = ease(this.turns, clamp(him.vyaw, -.8, .8), 3.5, dt);
    if (this.t > .2) {
      this.t = 0; this.dry = this.wet(him, h, U, this.side) ? 0 : this.dry + 1;
      if (this.dry > 1 && this.wet(him, h, U, -this.side)) { this.side = -this.side; this.dry = 0; }
      this.tight = this.dry > 1;
    }
    // Over to his other side only behind his back.
    const q = (me.z - him.z) * ch - (me.x - him.x) * sh, p = (me.x - him.x) * ch + (me.z - him.z) * sh, wrong = q * this.side < -.8 && p > -5;
    const s = wrong ? .6 * Math.sign(q) : this.tight ? .25 * this.side : this.side, f = wrong || this.tight ? -7 : this.ahead;
    // Riding along his course, moved over to that place: the same sums as on a racing line, with his course for the line and his turn for its bend.
    const gap = this.gap + clamp((-p - 3) / 8, 0, 1) * 1.8;                                    // a little further out while it is still coming up
    const X = me.x + me.vx * LAG, Z = me.z + me.vz * LAG, Tx = him.x + him.vx * LAG + ch * f - sh * gap * s, Tz = him.z + him.vz * LAG + sh * f + ch * gap * s;
    const dx = Tx - X, dz = Tz - Z, a = dx * ch + dz * sh, l = Math.hypot(dx, dz);
    // Far behind or pointing the wrong way it simply heads for the place.
    const wild = Math.abs(wrapPi(h - me.yaw)) > 1.2 || U < 3, k = wild ? Math.atan2(dz, dx) : h;
    this.look(me, k, wild ? 0 : dz * ch - dx * sh, others, boats, dt);
    const over = this.aside(me, others);
    if (wild) this.steer(me, k + clamp(over / 12, -.8, .8), 0, dt);
    else this.steer(me, h - Math.atan(1.3 * clamp(dx * sh - dz * ch - over, -18, 18) / Math.max(9, V)), clamp(him.vyaw, -1, 1) * .9, dt);
    // As fast as he is, and faster while it is behind, but never so much that it could not lose it again before it is there: that brings it up quickly and lets it settle
    // without running past.
    const soft = HOLD / (KEEN * KEEN), more = Math.abs(a) < soft ? KEEN * a : Math.sign(a) * Math.sqrt(2 * HOLD * (Math.abs(a) - soft / 2));
    // It goes by how he rides and not by every slap the water gives him.
    const was = this.pace; this.pace = Math.abs(U - was) > 6 ? U : ease(was, U, 4, dt);
    this.gain = ease(this.gain, clamp((this.pace - was) / dt, him.throttle > .5 && !him.brake ? -1 : -8, 11), 6, dt);
    // Past him only where there is room to.
    const past = this.behind(me, him), v = wild ? (U < 3 ? clamp((l - 3) * .7, 0, 14) : 9) : this.pace + this.gain * .2 + clamp(more, -9, 15);
    this.speed(me, Math.min(v, past), wild ? 0 : this.gain);
    this.beside = l < 4.5 ? this.beside + dt : 0;
    return c;
  }

  /** Along a straight line through (x, z) that points along `yaw`, flat out or no faster than `most`: a race to something they can both see. `on`: which way it goes on behind
   *  that spot. */
  straight(me: Ski, x: number, z: number, yaw: number, on: number, others: Ski[], boats: Boat[], dt: number, most = 99): Controls {
    const V = Math.max(1, Math.hypot(me.vx, me.vz)), ch = Math.cos(yaw), sh = Math.sin(yaw), dx = x - me.x - me.vx * LAG, dz = z - me.z - me.vz * LAG;
    // Shortly before the spot, which may lie between two posts, it stays on its line and rather lets somebody go first.
    const left = dx * ch + dz * sh;
    this.look(me, yaw, dz * ch - dx * sh, others, boats, dt, left > 0 ? (left - 35) * .22 : 17, Math.max(0, left), on);
    this.steer(me, yaw - Math.atan(1.3 * clamp(dx * sh - dz * ch - this.aside(me, others), -18, 18) / Math.max(9, V)), 0, dt);
    for (const o of others) if (o !== me) most = Math.min(most, this.behind(me, o));
    this.speed(me, most, 0);
    this.beside = 0; this.pace = V; this.gain = 0;
    return this.controls;
  }

  /** Along a way of its own, no faster than `most`: riding off. */
  follow(me: Ski, way: Way, others: Ski[], boats: Boat[], dt: number, most: number): Controls {
    const pilot = this.way === way && this.pilot ? this.pilot : this.lead(me, way, most, 1);
    pilot.most = most;
    // The pilot knows the way and its bends; whoever is on it, she sees for herself.
    const c = Object.assign(this.controls, pilot.drive(me, [me], [], dt)), aim = c.steer, V = Math.hypot(me.vx, me.vz);
    const [, , x, z] = way.spot(pilot.at, me.x, me.z, 12 + V), h = Math.atan2(z - me.z, x - me.x);
    this.look(me, h, 0, others, boats, dt);
    const over = this.aside(me, others);
    if (Math.abs(over) > .4) this.steer(me, h + Math.atan(1.3 * clamp(over, -18, 18) / Math.max(9, V)), 0, dt); else this.aim = aim;
    if (this.wait < 99) this.speed(me, Math.min(most, this.wait), 0);
    return c;
  }

  /** Puts the pilot on a way: `end` is how fast he is at the end of it, `push` how hard he rides. */
  private lead(me: Ski, way: Way, end: number, push: number) {
    const p = this.pilot ??= new Pilot(way, skill(.85, () => .5), 77);
    this.way = way; p.course(way); p.find(me.x, me.z); p.end = end; p.push = push;
    return p;
  }
  /** Would there be water beside him over there, now and in the next two seconds, if he goes on turning as he does? */
  private wet(him: Ski, h: number, U: number, side: number) {
    const turn = this.turns;
    for (let t = 0, x = him.x, z = him.z, k = h; t < 2.3; t += .45) {
      if (!this.world.open(x - Math.sin(k) * this.gap * side, z + Math.cos(k) * this.gap * side, 2.6)) return false;
      k += turn * .45; x += Math.cos(k) * U * .45; z += Math.sin(k) * U * .45;
    }
    return true;
  }
  /** So many metres to the right of its line: for what lies ahead, or for somebody beside it, whichever is more. */
  private aside(me: Ski, others: Ski[]) {
    const out = this.shy(me, others);
    return !out ? this.off : Math.sign(out) * Math.max(Math.abs(out), out * this.off > 0 ? Math.abs(this.off) : 0);
  }
  /** Looks ahead along the line `h`, whose nearest spot is `to` metres to the right: is that free? If not, how far beside it is, and must it slow down meanwhile.
   *  `room`: only if nothing else helps does it go further to the side than that. After `turn` metres the line goes on along `on`. */
  private look(me: Ski, h: number, to: number, others: Ski[], boats: Boat[], dt: number, room = 17, turn = 999, on = h) {
    if ((this.next -= dt) <= 0) {
      this.next = .1;
      const V = Math.max(4, Math.hypot(me.vx, me.vz)), reach = V * SEES + 12, was = this.over;
      const near = boats.filter(b => Math.hypot(b.x - me.x, b.z - me.z) < reach + b.len / 2 + b.speed * SEES);
      // Whoever is behind it on this line looks out for himself.
      const skis = others.filter(o => o !== me && Math.hypot(o.x - me.x, o.z - me.z) < reach + Math.abs(o.speed) * SEES
        && (o.x - me.x) * Math.cos(h) + (o.z - me.z) * Math.sin(h) > -3.6);
      this.over = 0; this.wait = 99;
      if (this.until(me, V, 1, h, to, skis, near, turn, on) < SEES) {
        let best = 1e9;
        for (const slow of [1, .55]) for (let k = -10; k <= 10; k++) {
          // As little out of its way as it takes, and it sticks to the side it has chosen. Slowing down is the second choice, running into something is none.
          const o = k * 1.7, t = this.until(me, V, slow, h, to + o, skis, near, turn, on);
          const cost = Math.abs(o) + .5 * Math.abs(o - was) + (slow < 1 ? 11 : 0) + (Math.abs(o) > Math.max(room, 1.8) ? 25 : 0) + (t < SEES ? 90 - 20 * t : 0);
          if (cost < best) { best = cost; this.over = o; this.wait = slow < 1 ? V * slow : t < SEES ? V * .4 : 99; }
        }
      }
    }
    this.off = ease(this.off, this.over, this.over ? 7 : 2.5, dt);
  }
  /** Close behind somebody and not clear of his side yet, it may go no faster than he does. 99: nothing in its way. */
  private behind(me: Ski, o: Ski) {
    const V = Math.hypot(me.vx, me.vz), dx = o.x - me.x, dz = o.z - me.z;
    if (V < 6 || Math.abs(dx) + Math.abs(dz) > 24) return 99;
    const c = me.vx / V, s = me.vz / V, U = o.vx * c + o.vz * s, a = dx * c + dz * s, q = dz * c - dx * s + (o.vz * c - o.vx * s) * .3;
    return a > 1.5 && a < 4.5 + Math.max(0, V - U) * .7 && Math.abs(q) < 2.6 ? U + (a - 4.5) * .8 : 99;
  }
  /** Somebody beside it comes over: so many metres it gives way, to the right, or to the left if that is less than nothing. Not into a post: then it lets him go first. */
  private shy(me: Ski, others: Ski[]) {
    const V = Math.hypot(me.vx, me.vz); this.quick = 1;
    if (V < 4) return 0;
    // Whoever wants to be closer than that beside him minds it less.
    const c = me.vx / V, s = me.vz / V, near = Math.min(SHY, this.gap - .6);
    let out = 0;
    for (const o of others) {
      if (o === me || Math.abs(o.x - me.x) + Math.abs(o.z - me.z) > 20) continue;
      const dx = o.x - me.x, dz = o.z - me.z, vx = o.vx - me.vx, vz = o.vz - me.vz;
      if (Math.abs((dx + vx * SOON * .5) * c + (dz + vz * SOON * .5) * s) > 5.5) continue;
      const now = dz * c - dx * s, left = (now + (vz * c - vx * s) * SOON) * Math.sign(now);     // the water between the two of them in a moment
      if (left < near) out -= Math.sign(now) * (near - left) * 1.4;
    }
    if (!out) return 0;
    out = clamp(out, -5, 5); this.quick = 1.2;
    if (this.world.open(me.x + (me.vx - s * out) * SOON, me.z + (me.vz + c * out) * SOON, 1.7)) return out;
    this.wait = Math.min(this.wait, V * .8);
    return 0;
  }
  /** Seconds until it would run into something on its way over to a line `to` metres to the right, slowing down to so much of its speed. SEES or more: nothing there, as far on
   *  as it would come in that time without slowing down. */
  private until(me: Ski, V: number, slow: number, h: number, to: number, skis: Ski[], boats: Boat[], turn: number, on: number) {
    const ch = Math.cos(h), sh = Math.sin(h), co = Math.cos(on), so = Math.sin(on), far = V * SEES, dt = Math.min(.16, 5 / V);
    // How far along and how far over: it cannot jump there, it has to swing across, and at the end of that it has to straighten out again.
    let a = 0, q = 0, v = V, w = clamp(me.vz * ch - me.vx * sh, -12, 12);
    for (let t = dt; a < far && t < 2 * SEES; t += dt) {
      w += clamp((to - q) * 3.2 - w * 2.7, -SWING, SWING) * dt; q += w * dt;
      v = Math.max(V * slow, v - 6 * dt); a += Math.sqrt(Math.max(9, v * v - w * w)) * dt;
      const one = Math.min(a, turn), two = a - one, x = me.x + ch * one + co * two - sh * q, z = me.z + sh * one + so * two + ch * q;
      const then = Math.min(t, a / V);
      if (!this.world.open(x, z, 2.1)) return then;
      // Nobody can tell where a ski will be in more than a second.
      if (t < 1.1) for (const o of skis) {
        const dx = o.x + o.vx * t - x, dz = o.z + o.vz * t - z;
        if (Math.abs(dx * ch + dz * sh) < 4.4 && Math.abs(dz * ch - dx * sh) < 2.3) return then;
      }
      for (const b of boats) {
        const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x - c * b.speed * t, dz = z - b.z - s * b.speed * t;
        if (Math.abs(dx * c + dz * s) < b.len / 2 + 2.6 + b.speed * .25 && Math.abs(dz * c - dx * s) < b.beam / 2 + 2.4) return then;
      }
    }
    return SEES;
  }
  /** The bars, so that it goes `want`, while the line itself turns by `turn` radians a second. */
  private steer(me: Ski, want: number, turn: number, dt: number) {
    const V = Math.max(1, Math.hypot(me.vx, me.vz)), course = V > 4 ? Math.atan2(me.vz, me.vx) : me.yaw;
    const soon = course + clamp(me.vyaw, -1.2, 1.2) * LAG, rate = turn + 2.4 * this.quick * wrapPi(want - soon);
    // The stern may hang out only so far. Past that the bars come back before it goes round: that happens when the throttle shuts in the middle of a turn.
    const hang = V > 8 && me.air < .1 ? wrapPi(me.yaw - course) : 0, back = Math.sign(hang) * Math.max(0, Math.abs(hang) - .28) * 2.4;
    this.aim = ease(this.aim, clamp(clamp(rate * Math.max(9, V) / 34 + (rate - me.vyaw) * .03, -MOST, MOST) - back, -1, 1), back ? 18 : 11, dt);
    this.controls.steer = this.aim;
    // At speed the weight stays forward: that keeps the hull on the water, where it can push, and beside somebody else who is on it too. Not in a turn, where the bow would bite.
    this.controls.weight = me.air > .1 ? clamp(-(me.pitch - .1) * 2, -.6, .6) : .5 * smooth(10, 18, me.speed) * (1 - smooth(.12, .4, Math.abs(this.aim)));
  }
  /** The throttle and the brake, so that it goes `v` and gains `gain` on top: worked out from what the hull does with it, so that it stays level while he pulls away. */
  private speed(me: Ski, v: number, gain: number) {
    const c = this.controls, k = me.class, S = me.speed, slow = v > this.wait;
    v = Math.min(v, Math.max(3, this.wait));
    const pull = k.a0 * (1 - .16 * me.two) * Math.max(.15, 1 - S / k.vj), need = (slow ? 0 : gain) + (v > S ? 3.2 : 2.2) * (v - S) + .5 + k.c2 * S * S;
    // In a turn it lets go of the throttle bit by bit: all at once, and the bow would bite and the stern go round.
    const was = Math.abs(this.aim) > .25 && S > 15 && !slow ? c.throttle - 1.5 * TICK : 0;
    c.throttle = v < .8 ? 0 : Math.max(was, clamp(need / pull, 0, 1)); c.brake = need < -1 && was <= 0 ? clamp((-need - 1) / 7, 0, .8) : 0;
  }

  /** From far away: along a way to where he is, looked for again whenever he has moved on. */
  private come(me: Ski, him: Ski, others: Ski[], boats: Boat[], dt: number): Controls {
    this.beside = 0;
    const x = him.x + him.vx * 2.5, z = him.z + him.vz * 2.5, wet = this.world.open(x, z, 4), X = wet ? x : him.x, Z = wet ? z : him.z;
    if (!this.asked && (!this.way || Math.hypot(X - this.to[0], Z - this.to[1]) > 45)) { this.ways.find(me.x, me.z, X, Z); this.to = [X, Z]; this.asked = true; }
    if (this.asked) {
      const w = this.ways.work(1500);
      if (w !== null) this.asked = false;
      if (w) this.lead(me, w, Math.max(8, him.speed), 1.05).most = 99;
    }
    if (this.way && this.pilot) return this.pilot.drive(me, others, boats, dt);
    // Nothing found yet: gently on, straight ahead.
    const c = this.controls; c.steer = 0; c.throttle = .25; c.brake = 0; c.weight = 0;
    return c;
  }
}

/** The camera drawn back and moved over just so far that both of them are in the picture, which is tall and narrow: him on one side, whoever rides level with him on the
 *  other. It goes along with him, turns after him a little late, and keeps over the water. Call tick() once a tick for as long as it is on. */
export class Both implements Shot {
  fov = 72;
  private b: Bay; private o: { x: number; z: number };
  private yaw: number; private turn = 0; private y = 0; private side = 0; private back = 9.5; private room: number;
  /** `room`: how far it reaches to the outside of the other one's middle, metres. */
  constructor(b: Bay, other: { x: number; z: number }, room = .8) {
    this.b = b; this.o = other; this.room = room;
    const m = b.me; this.yaw = m.speed > 3 ? Math.atan2(m.vz, m.vx) : m.yaw; this.y = m.y; this.side = this.across();
  }
  /** How far the other one is to his right. */
  private across() { return clamp(-(this.o.x - this.b.me.x) * Math.sin(this.yaw) + (this.o.z - this.b.me.z) * Math.cos(this.yaw), -6.4, 6.4); }
  tick() {
    const m = this.b.me, V = Math.hypot(m.vx, m.vz), want = V > 3 ? m.yaw + clamp(wrapPi(Math.atan2(m.vz, m.vx) - m.yaw), -1, 1) * .8 : m.yaw, wide = eye.on && eye.half > .55;
    this.turn += (wrapPi(want - this.yaw) * 30 - this.turn * 10.5) * TICK; this.yaw += this.turn * TICK;
    this.y = ease(this.y, m.y, 3, TICK);
    // Too far apart for one picture, and it goes back to him.
    const both = 1 - smooth(11, 20, Math.hypot(this.o.x - m.x, this.o.z - m.z));
    this.side = ease(this.side, this.across() * both, 2.2, TICK);
    this.fov = wide ? 56 : mix(70, 77, smooth(9, 36, V));
    const behind = both * clamp((m.x - this.o.x) * Math.cos(this.yaw) + (m.z - this.o.z) * Math.sin(this.yaw), 0, 4);
    let far = (wide ? 7 : clamp((Math.abs(this.side) / 2 + this.room) / (Math.tan(this.fov * Math.PI / 360) * .46), 6.8, 11.5)) + behind;
    // Something stands behind him: closer, then.
    for (let d = 5; d <= far + .2; d += .9) if (!this.b.sim.world.open(...this.spot(d), .8)) { far = Math.max(5, d - 1); break; }
    this.back = ease(this.back, far, far < this.back - 1.5 ? 9 : 2, TICK);
  }
  /** So far behind him, and halfway over to the other one. */
  private spot(d: number): [x: number, z: number] {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), m = this.b.me, o = this.side / 2;
    return [m.x - c * d - s * o, m.z - s * d + c * o];
  }
  at(): [number, number, number] { const [x, z] = this.spot(this.back), w = this.b.sim.sea; return [x, Math.max(this.y + 1.2 + this.back * .11, w.height(x, z) + .8), z]; }
  look(): [number, number, number] { const [x, z] = this.spot(-14); return [x, this.y + .6, z]; }
}

/** Is any of that boat within `r` metres of that spot? */
export function touches(q: Boat, x: number, z: number, r: number) {
  const c = Math.cos(q.yaw), s = Math.sin(q.yaw), dx = x - q.x, dz = z - q.z;
  return Math.abs(dx * c + dz * s) < q.len / 2 + r && Math.abs(dz * c - dx * s) < q.beam / 2 + r;
}
/** Is that water free: no land, dock or post within `r` metres, and no boat? */
export const free = (b: Bay, x: number, z: number, r: number) => b.sim.world.open(x, z, r) && !b.sim.boats.some(q => touches(q, x, z, r));
/** Can he see somebody there now? Not behind him, not behind land, and not half a kilometre away. */
export function seen(b: Bay, x: number, z: number) {
  const m = b.me, ex = eye.on ? eye.x : m.x, ez = eye.on ? eye.z : m.z, dx = x - ex, dz = z - ez, d = Math.hypot(dx, dz);
  if (d > 520) return false;
  if (d > 110 && Math.abs(wrapPi(Math.atan2(dz, dx) - (eye.on ? eye.yaw : m.yaw))) > (eye.on ? eye.half : .4) + .12) return false;
  let land = 0;
  for (let s = 8; s < d; s += 8) if (b.sim.world.dist(ex + dx * s / d, ez + dz * s / d) < 0) land += 8;
  return land < 30;
}
/** Keeps the everyday boats out of a stretch of water until `on` ends, unless a ship has asked for that already: `long` metres of it along `yaw` with (x, z) in the
 *  middle, and so wide to either side. Whoever is in it goes on until he is out. Counting up `at` in what it gives moves the stretch along. */
export function keepClear(b: Bay, on: Things, x: number, z: number, yaw: number, long: number, wide: number): Fairway {
  const sea = b.sim.traffic, nobody: Boat = { id: 0, kind: 'tender', x, y: 0, z, yaw, pitch: 0, roll: 0, speed: 0, len: long, beam: 0, track: null };
  const f: Fairway = { x, z, yaw, at: 0, left: wide, right: wide, b: nobody };
  if (!sea.fairway) { sea.sail(f); on.after(() => { if (sea.fairway === f) sea.sail(null); }); }
  return f;
}
/** Whether somebody is out of his sight by now: for a whole second, or because he is suddenly somewhere else, or in a race. */
export class Gone {
  over = false;
  private out = 0; private b: Bay; private who: { x: number; z: number }; private x: number; private z: number;
  constructor(b: Bay, who: { x: number; z: number }) { this.b = b; this.who = who; this.x = b.me.x; this.z = b.me.z; }
  /** Once a tick. */
  tick() {
    const m = this.b.me, jump = Math.hypot(m.x - this.x, m.z - this.z) > 12;
    this.x = m.x; this.z = m.z;
    this.out = seen(this.b, this.who.x, this.who.z) ? 0 : this.out + TICK;
    return this.over ||= jump || this.b.racing.on || this.out > 1;
  }
}

/** Rides off and is gone: straight on to (x, z), then away to its side over open water, on and on, until he cannot see it. `go` puts it on each new stretch.
 *  Whoever plays this takes the ski, or the boat, off the water afterwards. */
export function* off(s: Script, b: Bay, who: { x: number; z: number }, x: number, z: number, yaw: number, side: number, go: (w: Way) => void): Play {
  const w = b.sim.world, gone = new Gone(b, who);
  // Best of all to her own side and well out of his way; across in front of him only if there is nothing else.
  let bend: Way | null = null, good = 0;
  for (const turn of [80, 100, 60, 45, 30, 15, 0, -80, -60, -100, -30]) {
    const w = bow(b, x, z, yaw, side * turn * Math.PI / 180), k = w ? w.long - (turn < 0 ? 160 : turn < 30 ? 60 : 0) : 0;
    if (k > good + 20) { good = k; bend = w; }
  }
  if (bend) {
    const last = bend.n - 1;
    go(join(w, who.x, who.z, x, z, bend)); x = bend.x[last]; z = bend.z[last]; yaw = bend.heading(last);
    yield* s.until(() => gone.tick() || Math.hypot(who.x - x, who.z - z) < 160, 90);
    if (gone.over) return;
  }
  for (let legs = 0; legs < 8; legs++) {
    // Somewhere far enough off, as nearly square to where it was going as the water allows. Not back the way it came, and not through where somebody lies at anchor.
    let best: Way | null = null, bad = 1e9;
    for (const turn of AWAY) {
      const h = yaw + side * turn * Math.PI / 180, ch = Math.cos(h), sh = Math.sin(h);
      const r = [620, 480, 360].find(q => w.open(x + ch * q, z + sh * q, 12) && w.depth(x + ch * q, z + sh * q) > .8);
      if (!r) continue;
      b.ways.find(x, z, x + ch * r, z + sh * r);
      let way: Way | null | false = null;
      while (way === null) { if (gone.tick()) return; way = b.ways.work(1500); yield; }
      if (!way) continue;
      const all = join(w, who.x, who.z, x, z, way), back = Math.abs(wrapPi(all.heading(Math.min(5, all.n - 2)) - yaw)) > 1.1;
      const wrong = Math.max(0, way.long / r - 1.4) * 2 + doubles(all) + (atAnchor(b, all) ? 4 : 0) + (back ? 3 : 0);
      if (wrong < bad) { bad = wrong; best = all; }
      if (!bad) break;
    }
    if (!best) return;
    go(best);
    // The next stretch is looked for in time, so that it never has to stop.
    const last = best.n - 1, X = best.x[last], Z = best.z[last];
    yield* s.until(() => gone.tick() || Math.hypot(who.x - X, who.z - Z) < 160, 90);
    if (gone.over) return;
    x = X; z = Z; yaw = best.heading(last);
  }
}
/** One long bend and then straight on, as far as there is nothing but open water, up to 520 metres: a way that looks like somebody who knows where she is going. */
function bow(b: Bay, x: number, z: number, yaw: number, turn: number): Way | null {
  const w = b.sim.world, lie = b.sim.boats.filter(q => q.speed < 1 && q.id < 90000 && Math.hypot(q.x - x, q.z - z) < 560), xs = [x], zs = [z];
  for (let s = 5, h = yaw; s < 520; s += 5) {
    if (Math.abs(h - yaw) < Math.abs(turn)) h += Math.sign(turn) * 5 / BEND;
    x += Math.cos(h) * 5; z += Math.sin(h) * 5;
    if (!w.open(x, z, 7) || w.depth(x, z) < .7 || lie.some(q => touches(q, x, z, 5))) break;
    xs.push(x); zs.push(z);
  }
  return xs.length > 60 ? new Way(xs, zs) : null;
}
/** How much too sharply a way turns for somebody in a hurry: 0 for one that can be ridden without slowing down much. */
function doubles(w: Way) { let most = 0; for (let i = 1; i < w.n - 1; i++) most = Math.max(most, Math.abs(w.bend[i])); return Math.max(0, most * 14 - 1); }
/** Does it lead through a boat that lies at anchor? The boats of the story do not count: it may be one of them that is leaving. */
function atAnchor(b: Bay, w: Way) {
  const lie = b.sim.boats.filter(q => q.speed < 1 && q.id < 90000);
  for (let i = 3; i < w.n; i++) if (lie.some(q => touches(q, w.x[i], w.z[i], 3.2))) return true;
  return false;
}
const BEND = 60;                                                                            // the bend she rides off in, metres from its middle
const AWAY = [80, 105, 60, 130, 45, -80, -105, 155, -130, 30, 180, -60, 0, -30];           // the directions it tries, degrees from where it was going

const going = new WeakMap<Bay, Script>();
/** Somebody who can only be in one place at a time says goodbye and leaves. This goes on by itself after the event is over; `recall` ends it at once, because she turns
 *  up again. */
export function farewell(b: Bay, f: (s: Script) => Play) { recall(b); going.set(b, b.play(f)); }
export function recall(b: Bay) { going.get(b)?.cut(); going.delete(b); }

/** From here straight to where a way begins, and on along it, with the corner between the two rounded off as far as there is room. The first 25 metres stay straight: it may
 *  start between posts. */
function join(w: World, x0: number, z0: number, x1: number, z1: number, way: Way): Way {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 5)), x: number[] = [], z: number[] = [];
  for (let i = 0; i < n; i++) { x.push(x0 + (x1 - x0) * i / n); z.push(z0 + (z1 - z0) * i / n); }
  x.push(...way.x); z.push(...way.z);
  for (let pass = 0; pass < 60; pass++) for (let i = Math.max(5, n - 12); i < Math.min(x.length - 1, n + 14); i++) {
    const X = (x[i - 1] + x[i + 1]) / 2, Z = (z[i - 1] + z[i + 1]) / 2;
    if (w.open(X, Z, 5)) { x[i] = X; z[i] = Z; }
  }
  return new Way(x, z);
}
