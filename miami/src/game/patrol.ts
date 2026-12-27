// Trouble. Go past a patrol boat too close and too fast, and it comes after you; stay in front long enough and more of them turn up where you are headed.
// They are boats, not skis: quick in a straight line and steady in a chop, but they swing wide, need water under them and cannot fit through a gap.
// So the way to lose them is to ride where they cannot: over the flats, between the docks, round the islands. This file moves them and keeps the score;
// tick() says what happened. It draws nothing and makes no sound.
import { type Ski } from '../core/craft.ts';
import { clamp, ease, G, MPH, rng, smooth, wrapPi, type Boat, type Track, type Water } from '../core/types.ts';
import { KINDS } from '../core/traffic.ts';
import { newTrack } from '../core/wakes.ts';
import { type Sea } from '../core/sea.ts';
import { type World } from '../core/world.ts';

const TOP = 31;                              // m/s flat out: seventy miles an hour, ten short of the ski
const PUSH = 4.2, STOP = 6.5;                // how quickly it gains and loses speed, m/s a second
const SIDE = 9;                              // how hard it can turn: the bend at full speed is 107 m wide, at a crawl it turns on the spot
const DEEP = .95, WIDE = 5;                  // the water and the room it needs
const NOTICE = 42, FAST = 52 * MPH;          // nearer than this and quicker than this gets you noticed
const REACH = 15;                            // this near, it has a hand on you
const HIDE = 90, CLEAR = 340, COOL = 6;      // out of their sight and this far off, or simply this far away, for so many seconds, and they give up
const MORE = [0, 7, 30];                     // when the next one joins, seconds into the chase
const AGAIN = 8;                             // seconds between two of them turning up ahead

export type Word =
  | { kind: 'on' } | { kind: 'more'; n: number } | { kind: 'lost'; time: number } | { kind: 'caught'; time: number } | { kind: 'hit' };

/** What is needed from the game: the player, the boats that are drawn, and a way to take one of them out of the ordinary traffic. */
export interface Beat { me: Ski; sea: Sea; world: World; boats: Boat[]; take(b: Boat): boolean }

export class Hunter {
  readonly b: Boat;
  readonly track: Track;
  sees = false;                              // it has the player in view
  far = 1e9;
  private h = new Float32Array(4);
  private vy = 0; private vp = 0; private vr = 0; private trim = 0; private rate = 0;
  private go = 0;                            // the heading it has settled on
  private free = 60;                         // how far it can run that way
  private n = 0;
  private w: Water = { y: 0, sx: 0, sz: 0, vy: 0 };

  constructor(b: Boat) {
    const k = KINDS.patrol;
    this.b = b; this.go = b.yaw;
    this.track = b.track ?? (b.track = newTrack(k.amp, k.lam, k.beam));
  }

  /** Is there water for it all the way from here to there? Gives how far it gets. */
  static run(w: World, x: number, z: number, dx: number, dz: number, far: number) {
    for (let d = 6; d < far; d += 7) { const X = x + dx * d, Z = z + dz * d; if (w.dist(X, Z) < WIDE || w.depth(X, Z) < DEEP || !w.open(X, Z, WIDE)) return d - 7; }
    return far;
  }

  /** Decides where to go, a few times a second. `trail` is the way the player came, the newest spot last. */
  think(world: World, me: Ski, trail: number[], others: Hunter[]) {
    const b = this.b, dx = me.x - b.x, dz = me.z - b.z, d = this.far = Math.hypot(dx, dz);
    this.sees = d < 60 || (d < 420 && Hunter.run(world, b.x, b.z, dx / d, dz / d, d - 4) >= d - 14);
    let tx = me.x, tz = me.z;
    if (this.sees) {
      // To where the player will be when it gets there, not to where he is.
      const t = Math.min(4.5, d / Math.max(12, TOP));
      tx += me.vx * t; tz += me.vz * t;
    } else {
      // Out of sight: along the way he went, from the newest spot that can be reached.
      for (let i = trail.length - 2; i >= 0; i -= 4) {
        const x = trail[i] - b.x, z = trail[i + 1] - b.z, l = Math.hypot(x, z);
        if (l < 14 || l > 380) continue;
        if (Hunter.run(world, b.x, b.z, x / l, z / l, l) >= l - 8) { tx = trail[i]; tz = trail[i + 1]; break; }
      }
    }
    const want = Math.atan2(tz - b.z, tx - b.x), look = 26 + b.speed * 2.6;
    let best = -1e9;
    for (const o of [0, .16, -.16, .34, -.34, .56, -.56, .85, -.85, 1.25, -1.25, 1.8, -1.8, 2.6, -2.6]) {
      const a = want + o, c = Math.cos(a), s = Math.sin(a), run = Hunter.run(world, b.x, b.z, c, s, look);
      let v = Math.min(1, run / look) * 2.2 - Math.abs(o) * .8 - Math.abs(wrapPi(a - b.yaw)) * .22 * (b.speed / TOP);
      // Two of them do not take the same line.
      for (const q of others) if (q !== this) { const f = (q.b.x - b.x) * c + (q.b.z - b.z) * s, e = -(q.b.x - b.x) * s + (q.b.z - b.z) * c; if (f > -6 && f < 45 && Math.abs(e) < 9) v -= .7; }
      if (v > best) { best = v; this.go = a; this.free = run; }
    }
  }

  /** Has the player gone past it, and is he going away? */
  behind(me: Ski) { const dx = me.x - this.b.x, dz = me.z - this.b.z; return dx * me.vx + dz * me.vz > 0; }
  /** Turns up somewhere else, already under way. Only ever where nobody is looking or far off. */
  move(s: [number, number, number]) { const b = this.b; b.x = s[0]; b.z = s[1]; b.yaw = this.go = s[2]; b.speed = 18; this.track.n = 0; this.free = 60; }

  /** Away from the player, by whichever way has the most water. */
  home(world: World, me: Ski) {
    const b = this.b, want = Math.atan2(b.z - me.z, b.x - me.x);
    let best = -1e9;
    for (let i = 0; i < 12; i++) { const a = want + i * Math.PI / 6, run = Hunter.run(world, b.x, b.z, Math.cos(a), Math.sin(a), 80), v = run / 80 + .5 * Math.cos(a - want) + .3 * Math.cos(a - b.yaw); if (v > best) { best = v; this.go = a; this.free = run; } }
    this.sees = false;
  }

  tick(dt: number, sea: Sea, me: Ski, world: World, most = TOP) {
    const b = this.b, k = KINDS.patrol, off = wrapPi(this.go - b.yaw);
    // Slower for a sharp turn, for a shore ahead, and when it is about to run the player over: it wants him, not a wreck.
    let v = Math.min(most, Math.sqrt(Math.max(4, 2 * STOP * .75 * Math.max(0, this.free - 9))), 7 + 20 * Math.max(0, Math.cos(off)) ** 2);
    if (this.sees && this.far < 26) v = Math.min(v, me.speed + 2 + Math.max(0, this.far - 9) * .55);
    b.speed += clamp(v - b.speed, -STOP * dt, PUSH * dt);
    const swing = Math.min(1.1, SIDE / Math.max(5, b.speed)), was = b.yaw;
    this.rate = ease(this.rate, clamp(off * 2.4, -swing, swing), 4, dt);
    b.yaw = wrapPi(b.yaw + this.rate * dt);
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), x = b.x + c * b.speed * dt, z = b.z + s * b.speed * dt;
    // It never puts itself on the land, whatever it decided.
    if (world.dist(x, z) > 3 && world.depth(x, z) > .6 && world.open(x, z, 2.2)) { b.x = x; b.z = z; } else { b.speed *= .9; b.yaw = was + clamp(off, -1, 1) * dt; }
    if (b.speed > .6) sea.wakes.push(this.track, b.x - c * k.len * .3, b.z - s * k.len * .3, b.speed, sea.t);
    this.float(dt, sea, c, s, k.len, k.beam, k.draft, k.plane);
  }

  /** Lifts, noses up and leans like the other boats: four spots under the hull, one a tick. */
  private float(dt: number, sea: Sea, c: number, s: number, len: number, beam: number, draft: number, plane: number) {
    const b = this.b, i = this.n++ & 3, u = i === 0 ? len * .36 : i === 1 ? -len * .36 : 0, w = i === 2 ? -beam * .36 : i === 3 ? beam * .36 : 0, H = this.h;
    H[i] = sea.at(b.x + c * u - s * w, b.z + s * u + c * w, this.w, 1).y;
    const up = smooth(.45, 1.1, b.speed / Math.sqrt(G * len)), wy = 2 * Math.PI / (.9 + len * .06), wr = 2 * Math.PI / (1 + beam * .28);
    this.trim = ease(this.trim, plane * up * Math.PI / 180, 1.6, dt);
    const y = (H[0] + H[1] + H[2] + H[3]) / 4 * .9 + up * draft * .42, p = Math.atan2(H[0] - H[1], len * .72) * .9 + this.trim;
    const r = Math.atan2(H[3] - H[2], beam * .72) * -.5 + clamp(this.rate * b.speed / G * 1.05, -.34, .34);
    this.vy += ((y - b.y) * wy * wy - this.vy * wy * 1.1) * dt; b.y += this.vy * dt;
    this.vp += ((p - b.pitch) * wy * wy - this.vp * wy * 1.1) * dt; b.pitch += this.vp * dt;
    this.vr += ((r - b.roll) * wr * wr - this.vr * wr * .9) * dt; b.roll += this.vr * dt;
  }
}

/** How long until they give up, once they cannot see you. */
export const GIVE = COOL;

export class Patrol {
  on = false;
  time = 0;                                  // how long this chase has lasted
  grip = 0;                                  // how near they are to having you, 0 to 1
  cool = 0;                                  // seconds out of their reach
  readonly hunters: Hunter[] = [];
  private g: Beat;
  private trail: number[] = [];              // the way the player came: x, z, every ten metres
  private n = 0;
  private r = rng(4242);
  private rest = 0;                          // after a chase they leave you alone for a while
  private words: Word[] = [];
  private next = 0;                          // no sooner than this does another one turn up ahead
  private sore = 0;                          // one blow is told once, not for every tick it lasts

  constructor(g: Beat) { this.g = g; }

  /** Once a tick. `quiet` while something else is going on, a race for one: nobody starts a chase then. */
  tick(dt: number, quiet = false): Word[] {
    const { me, sea, world } = this.g, out = this.words;
    this.words = []; this.n++;
    const t = this.trail, l = t.length;
    if (!l || Math.hypot(me.x - t[l - 2], me.z - t[l - 1]) > 10) { t.push(me.x, me.z); if (t.length > 120) t.splice(0, 2); }
    if (!this.on) {
      this.rest = Math.max(0, this.rest - dt);
      if (!quiet && !this.rest && this.n % 6 === 0) this.watch();
      this.leave(dt);
      return out;
    }
    this.time += dt;
    const h = this.hunters;
    h.forEach((q, i) => { if ((this.n + i * 4) % 12 === 0) q.think(world, me, t, h); q.tick(dt, sea, me, world); });
    if (this.n % 30 === 0) this.crowd();

    let near = 1e9;
    for (const q of h) near = Math.min(near, q.far = Math.hypot(q.b.x - me.x, q.b.z - me.z));
    // A hand on you: quick to close when you are slow, hardly at all when you are flying past.
    const slow = 1 - smooth(5, 17, me.speed);
    this.grip = clamp(this.grip + (near < REACH ? .12 + .55 * slow : near < REACH * 1.8 && slow > .9 ? .12 : -.22) * dt, 0, 1);
    this.sore = Math.max(0, this.sore - dt);
    if (!this.sore && near < 12) for (const q of me.hits) if (q.kind === 'boat') { this.sore = 1.1; this.grip = Math.min(1, this.grip + .1 + .2 * q.force); out.push({ kind: 'hit' }); break; }
    this.cool = this.time > MORE[1] && (near > CLEAR || (near > HIDE && !h.some(q => q.sees))) ? this.cool + dt : Math.max(0, this.cool - dt * 3);
    if (this.grip >= 1 || this.cool > COOL) { out.push({ kind: this.grip >= 1 ? 'caught' : 'lost', time: this.time }); for (const q of h) q.b.law = false; this.on = false; this.grip = this.cool = 0; this.rest = 25; }
    return out;
  }
  /** It is over: they turn round and go home, and are taken off the water once they are far enough away. */
  private leave(dt: number) {
    const { me, sea, world } = this.g, h = this.hunters;
    for (let i = h.length - 1; i >= 0; i--) {
      const q = h[i], d = q.far = Math.hypot(q.b.x - me.x, q.b.z - me.z);
      if ((this.n + i * 4) % 20 === 0) q.home(world, me);
      q.tick(dt, sea, me, world, 13);
      if (d > 260) this.drop(i);
    }
  }
  private drop(i: number) {
    const { boats, sea } = this.g, T = sea.wakes.tracks, q = this.hunters[i], b = boats.indexOf(q.b), k = T.indexOf(q.track);
    if (b >= 0) boats.splice(b, 1);
    if (k >= 0) T.splice(k, 1);
    this.hunters.splice(i, 1);
  }

  /** Has one of them seen something it does not like? */
  private watch() {
    const { me, boats } = this.g;
    for (const b of boats) {
      if (b.kind !== 'patrol') continue;
      const d = Math.hypot(b.x - me.x, b.z - me.z), hit = d < 9 && me.hits.some(h => h.kind === 'boat');
      if (hit || (d < NOTICE && me.speed > FAST)) { this.start(b); return; }
    }
  }

  /** The chase begins, with this boat, or with one that comes from behind. */
  start(b?: Boat) {
    if (this.on) return;
    while (this.hunters.length) this.drop(0);
    this.on = true; this.time = this.grip = this.cool = this.next = 0;
    if (b && this.g.take(b)) this.hunters.push(new Hunter(b)); else if (!this.join(Math.PI, 70, 130)) [0, Math.PI, Math.PI / 2, -Math.PI / 2].some(a => this.join(a, 90, 330));
    this.words.push({ kind: 'on' });
  }
  /** All of it stops at once: a race begins, or the player is put somewhere else. */
  end() { while (this.hunters.length) this.drop(0); this.on = false; this.grip = this.cool = 0; this.rest = 12; this.trail.length = 0; this.words = []; }

  /** More of them the longer it lasts; and one that has fallen far behind goes to wait where you are headed. */
  private crowd() {
    const h = this.hunters, { me } = this.g;
    if (this.time < this.next) return;
    if (h.length < MORE.length && this.time > MORE[h.length]) { if (this.join(0, 190, 330)) { this.next = this.time + AGAIN; this.words.push({ kind: 'more', n: h.length }); } return; }
    if (this.cool > 1.5 || me.speed < 12) return;                  // well done: let him get away
    let last: Hunter | null = null;
    for (const q of h) if (q.far > 170 && q.behind(me) && (!last || q.far > last.far)) last = q;
    const s = last && this.spot(0, 190, 330);
    if (!s) return;
    last!.move(s); this.next = this.time + AGAIN;
  }
  /** Water for one of them so far away, that much to the side of the way the player is going, and out of plain view if it can be. */
  private spot(turn: number, from: number, to: number): [number, number, number] | null {
    const { me, world } = this.g, go = me.speed > 4 ? Math.atan2(me.vz, me.vx) : me.yaw;
    let best: [number, number, number] | null = null, most = -1;
    for (let i = 0; i < 40; i++) {
      const a = go + turn + (this.r() - .5) * 1.7, d = from + (to - from) * this.r(), x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d;
      if (world.dist(x, z) < 14 || world.depth(x, z) < 1.4 || !world.open(x, z, 12)) continue;
      const back = Math.atan2(me.z - z, me.x - x), run = Hunter.run(world, x, z, Math.cos(back), Math.sin(back), d);
      const v = (run < d - 20 ? .6 : 0) + Math.min(1, run / 120) + this.r() * .3;                 // hidden, but with room to get going
      if (v > most) { most = v; best = [x, z, back]; }
    }
    return best;
  }
  private join(turn: number, from: number, to: number) {
    const s = this.spot(turn, from, to), k = KINDS.patrol;
    if (!s) return false;
    const b: Boat = { id: 90000 + (this.r() * 9000 | 0), kind: 'patrol', x: s[0], y: 0, z: s[1], yaw: s[2], pitch: 0, roll: 0, speed: 18, len: k.len, beam: k.beam, track: null, law: true };
    const q = new Hunter(b);
    this.g.boats.push(b); this.g.sea.wakes.tracks.push(q.track); this.hunters.push(q);
    return true;
  }
}
