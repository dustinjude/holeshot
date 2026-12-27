// Somebody who rides with the player: finds the way to him, comes up beside him, stays level through his turns, and leads or drops away when told to.
// Beside him the hands follow his course and his speed, a few metres off; from far away, or with land in between, they follow a way over the water.
import { type Ski } from '../core/craft.ts';
import { clamp, ease, wrapPi, type Boat, type Controls } from '../core/types.ts';
import { type Way, type Ways } from '../core/ways.ts';
import { type World } from '../core/world.ts';
import { Pilot, skill } from './pilot.ts';

const LAG = .25, NEAR = 75;                   // how far ahead the hands feel, seconds; and from how near they ride by eye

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
  private off = 0;                            // metres it has moved over, to get round something

  constructor(world: World, ways: Ways, side = 1) { this.world = world; this.ways = ways; this.side = side; }

  /** Is there nothing but water between here and there? */
  private sees(x: number, z: number, X: number, Z: number) {
    const l = Math.hypot(X - x, Z - z), n = Math.ceil(l / 6);
    for (let i = 1; i < n; i++) if (this.world.dist(x + (X - x) * i / n, z + (Z - z) * i / n) < 3) return false;
    return true;
  }

  drive(me: Ski, him: Ski, others: Ski[], boats: Boat[], dt: number): Controls {
    const c = this.controls, V = Math.max(1, Math.hypot(me.vx, me.vz)), U = Math.hypot(him.vx, him.vz), h = U > 3 ? Math.atan2(him.vz, him.vx) : him.yaw, ch = Math.cos(h), sh = Math.sin(h);
    this.t += dt;
    const d = this.far = Math.hypot(him.x - me.x, him.z - me.z);
    if (d > NEAR || (this.way && d > NEAR * .6) || !this.sees(me.x, me.z, him.x, him.z)) return this.come(me, him, others, boats, dt);
    this.way = null; this.asked = false;
    // His place beside the player, unless there is no water: then on the other side, and if there is none there either, close behind.
    const turn = clamp(him.vyaw, -.8, .8);
    const wet = (s: number) => {
      // Where he will be in a moment if he goes on turning as he does, and the place beside him there.
      for (let t = 0, x = him.x, z = him.z, k = h; t < 2.3; t += .45) {
        if (!this.world.open(x - Math.sin(k) * this.gap * s, z + Math.cos(k) * this.gap * s, 2.6)) return false;
        k += turn * .45; x += Math.cos(k) * U * .45; z += Math.sin(k) * U * .45;
      }
      return true;
    };
    if (this.t > .2) { this.t = 0; const mine = wet(this.side); if (!mine && wet(-this.side)) this.side = -this.side; this.tight = !mine && !wet(this.side); }
    const s = this.tight ? .25 * this.side : this.side, f = this.tight ? -7 : this.ahead;
    // Whoever is about to be run over is ridden round: the player, the others and the boats.
    let over = 0, wait = 99;
    const cm = Math.cos(me.yaw), sm = Math.sin(me.yaw);
    const dodge = (x: number, z: number, vx: number, vz: number, along: number, across: number) => {
      const dx = x - me.x, dz = z - me.z, a = dx * cm + dz * sm, q = -dx * sm + dz * cm, shut = V - (vx * cm + vz * sm);
      if (a < -along || a > along + 5 + Math.max(0, shut) * 2.4) return;
      const need = across - Math.abs(q + (-vx * sm + vz * cm) * clamp((a - along) / Math.max(3, shut), 0, 2));
      if (need <= 0) return;
      over += (q > 0 ? -1 : 1) * need * 1.3;
      if (a > 0 && need > across * .5 && a - along < 3 + shut * .6) wait = Math.min(wait, vx * cm + vz * sm);
    };
    for (const o of others) if (o !== me) dodge(o.x, o.z, o.vx, o.vz, 1.8, o === him ? 2.9 : 2.4);
    for (const b of boats) dodge(b.x, b.z, Math.cos(b.yaw) * b.speed, Math.sin(b.yaw) * b.speed, b.len / 2, b.beam / 2 + 2.6);
    // A wall or a post ahead: over to whichever side has more water.
    for (const t of [.45, .9, 1.4]) {
      const x = me.x + me.vx * t, z = me.z + me.vz * t;
      if (this.world.open(x, z, 2.4)) continue;
      const right = [3, 6, 9].findIndex(o => this.world.open(x - sm * o, z + cm * o, 2.4)), left = [3, 6, 9].findIndex(o => this.world.open(x + sm * o, z - cm * o, 2.4));
      if (right < 0 && left < 0) { wait = Math.min(wait, V * .5); break; }
      over += left < 0 || (right >= 0 && right <= left) ? 3 + 3 * right : -3 - 3 * left;
      if (t < .6) wait = Math.min(wait, V * .7);
      break;
    }
    this.off = ease(this.off, clamp(over, -12, 12), over ? 7 : 2.5, dt);
    // Riding along his course, moved over to that place: the same sums as on a racing line, with his course for the line and his turn for its bend.
    const X = me.x + me.vx * LAG, Z = me.z + me.vz * LAG, Tx = him.x + him.vx * LAG + ch * f - sh * this.gap * s, Tz = him.z + him.vz * LAG + sh * f + ch * this.gap * s;
    const dx = Tx - X, dz = Tz - Z, a = dx * ch + dz * sh, e = clamp(dx * sh - dz * ch + this.off, -18, 18);
    const course = V > 4 ? Math.atan2(me.vz, me.vx) : me.yaw, soon = course + clamp(me.vyaw, -1.2, 1.2) * LAG;
    // Far behind or pointing the wrong way it simply heads for the place.
    const wild = Math.abs(wrapPi(h - me.yaw)) > 1.2 || U < 3, want = wild ? Math.atan2(dz, dx) + clamp(this.off / 12, -.8, .8) : h - Math.atan(1.3 * e / Math.max(9, V));
    const rate = (wild ? 0 : clamp(him.vyaw, -1, 1) * .9) + 2.4 * wrapPi(want - soon), steer = clamp(rate * Math.max(9, V) / 34 + (rate - me.vyaw) * .03, -.75, .75);
    this.aim = ease(this.aim, steer, 11, dt); c.steer = this.aim;
    // As fast as he is, a little faster to catch up, a little slower to drop back. Stopped, it floats beside him.
    const l = Math.hypot(dx, dz);
    let v = wild ? (U < 3 ? clamp((l - 3) * .7, 0, 14) : 9) : U + clamp(a * .42, -9, 11);
    v = Math.min(v, Math.max(3, wait));
    const more = v - me.speed;
    c.throttle = v < .8 ? 0 : clamp(.32 + V * .012 + more * .28, 0, 1); c.brake = more < -2 ? clamp((-more - 2) / 6, 0, .8) : 0;
    c.weight = me.air > .1 ? clamp(-(me.pitch - .1) * 2, -.6, .6) : 0;
    this.beside = l < 4.5 ? this.beside + dt : 0;
    return c;
  }
  private tight = false;

  /** From far away: along a way to where he is, looked for again whenever he has moved on. */
  private come(me: Ski, him: Ski, others: Ski[], boats: Boat[], dt: number): Controls {
    this.beside = 0;
    const x = him.x + him.vx * 2.5, z = him.z + him.vz * 2.5, wet = this.world.open(x, z, 4), X = wet ? x : him.x, Z = wet ? z : him.z;
    if (!this.asked && (!this.way || Math.hypot(X - this.to[0], Z - this.to[1]) > 45)) { this.ways.find(me.x, me.z, X, Z); this.to = [X, Z]; this.asked = true; }
    if (this.asked) {
      const w = this.ways.work(1500);
      if (w !== null) this.asked = false;
      if (w) { this.way = w; if (!this.pilot) this.pilot = new Pilot(w, skill(.85, () => .5), 77); else this.pilot.course(w); this.pilot.find(me.x, me.z); this.pilot.end = Math.max(8, him.speed); this.pilot.push = 1.05; }
    }
    if (this.way && this.pilot) return this.pilot.drive(me, others, boats, dt);
    // Nothing found yet: gently on, straight ahead.
    const c = this.controls; c.steer = 0; c.throttle = .25; c.brake = 0; c.weight = 0;
    return c;
  }
}
