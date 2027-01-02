// A boat with nobody aboard, flat out in a circle, and Kesia on his back seat who has to step across. See docs/GAME.md, "The first ten minutes" and "What comes up on the water".
//   given.story  Thursday: the circle is round (-360,1040), and she waits on a dead ski at its edge with one arm up. Otherwise from week 2, at (-600,-360).
// 'won': she killed the engine. 'lost': it ran into something. 'no': he left her there. Notes the deed 'runaway': 'saved' | 'sunk' | 'ignored'.
import { SIDE, type Ski } from '../../core/craft.ts';
import { Rail, type Helm } from '../../core/helm.ts';
import { TICK } from '../../core/sea.ts';
import { type Fairway } from '../../core/traffic.ts';
import { clamp, KNOT, MPH, smooth, wrapPi, type Hit, type Person, type Pose } from '../../core/types.ts';
import { type Way } from '../../core/ways.ts';
import { type Bay, type Mark, type Noise } from '../bay.ts';
import { Act, type State } from '../director.ts';
import { Both, farewell, free, Gone, keepClear, off, recall, seen, touches } from '../mate.ts';
import { type Count } from '../save.ts';
import { Things, type Play, type Script } from '../script.ts';
import { shown, type Telling } from '../voice.ts';

/** Where it goes round: the middle, how wide, how fast, and what lies downwind of it. */
interface Place { x: number; z: number; r: number; mph: number; to: [x: number, z: number] }
const THURSDAY: Place = { x: -360, z: 1040, r: 28, mph: 22, to: [-492, 995] }, LATER: Place = { x: -600, z: -360, r: 31, mph: 26, to: [-720, -385] };
const YELLOW = '#ffd76a', PAYS = 150;
const REACH = 6.5, FAR = 8, SLOW = 10 * MPH;  // so near and so slow, and she can get on; out of the water from a little further off
const LEVEL = 1.5;                            // so long level with it in all, seconds, and she steps across
const HARD = .52, HOLDS = .4;                 // a knock against the boat that throws her off: about 16 mph of it; and so much more the next time, because she holds on better
const LEAP = 2.8;                             // she steps across that much water between the two hulls, metres; if he comes no closer than that, she jumps for it a moment later
const WET = 2.6;                              // she is in the water for at least so long, seconds, however close he has stopped: time to see it, and to hear what she says
const WIND = 1.2;                             // how fast the circle is carried along, m/s: a hundred seconds until it finds something
const NOBODY = -1;                            // whose knock it is when it is no ski's: it is heard, and leaves its foam
const HELM = { x: -.72, y: .42, z: 0 };       // where somebody stands who steers the open boat, measured from its middle

type Spot = [x: number, y: number, z: number];

/** The circle it goes round in, turning to its right. The wind may carry the middle along. */
class Ring extends Rail {
  cx: number; cz: number; r: number;
  constructor(x: number, z: number, r: number) { super([[x + r, z], [x, z + r], [x - r, z], [x, z - r]], true); this.cx = x; this.cz = z; this.r = r; }
  override spot(s: number): [x: number, z: number] { const a = s / this.r; return [this.cx + Math.cos(a) * this.r, this.cz + Math.sin(a) * this.r]; }
  /** The bow points a little into the circle, as it does on a hull that slides outward. */
  override heading(s: number) { return s / this.r + Math.PI / 2 + .18; }
}

/** One long step of hers from here to there: up, over and down, higher the further it is. The place it ends at may move meanwhile. `round`: so many metres to the right in
 *  the middle of it, past something that stands in the way. */
class Stride {
  private t = 0; private p: Person; private from: Spot; private to: () => Spot; private secs: number; private round: number;
  constructor(p: Person, to: () => Spot, secs: number, round = 0) { this.p = p; this.from = [p.x, p.y, p.z]; this.to = to; this.secs = secs; this.round = round; }
  /** Once a tick. True when she is there. */
  tick(dt: number) {
    const p = this.p, [x, y, z] = this.from, [X, Y, Z] = this.to(), u = Math.min(1, (this.t += dt) / this.secs), k = smooth(0, 1, u), mid = Math.sin(Math.PI * k);
    const dx = X - x, dz = Z - z, l = Math.hypot(dx, dz), side = l > .2 ? this.round * mid / l : 0;
    if (l > .2) p.yaw = Math.atan2(dz, dx);
    p.x = x + dx * k - dz * side; p.y = y + (Y - y) * k + (.3 + .13 * l) * mid; p.z = z + dz * k + dx * side;
    return u >= 1;
  }
}

export class Round extends Act {
  readonly key = 'round';
  override readonly quiet = true;
  private at: 'wait' | 'ride' | 'wet' | 'quiet' | 'bang' | 'off' = 'wait';
  private place!: Place; private ring!: Ring;
  private boat!: Helm; private ski!: Ski; private she: Person | null = null;
  private hers!: Things; private dead!: Things;                                       // the boat with her, and her dead ski: both are still there for a while when this is over
  private roar: Noise | null = null; private mark!: Mark; private cam: Both | null = null;
  private step: { by: Stride; then: () => void } | null = null;
  private t = 0; private hold = 0; private dist = 1e9; private near = 1e9; private level = 0; private misses = 0; private wind = WIND; private hush = 0; private away = 0; private there = 0;
  private aboard = false;                     // she sits behind him
  private said: Record<string, Telling> = {};
  private free!: Fairway;                     // the water that the other boats stay out of

  fits(b: Bay, _c: Readonly<Count>) {
    const s = b.save, d = s.deeds.runaway, m = b.me, far = Math.hypot(LATER.x - m.x, LATER.z - m.z);
    return s.week < 2 || (d && d.week === s.week) || b.out.kesia || far < 330 || far > 900 || seen(b, LATER.x, LATER.z) ? 0 : .7;
  }

  protected lay() {
    const b = this.b, p = this.place = this.given.story ? THURSDAY : LATER, w = this.waits(p);
    recall(b);
    this.at = 'wait'; this.t = this.hold = this.level = this.misses = this.hush = this.away = this.there = 0; this.near = 1e9; this.wind = WIND;
    this.aboard = false; this.step = this.she = this.cam = null; this.said = {};
    this.hers = new Things(b); this.dead = new Things(b);
    this.ring = new Ring(p.x, p.z, p.r);
    const v = p.mph * MPH, s = Math.random() * 6 * p.r, [x, z] = this.ring.spot(s);
    this.boat = this.hers.boat('console', x, z, this.ring.heading(s), v).along(this.ring, v / KNOT, s);
    this.boat.b.empty = true;
    this.roar = this.hers.play('engine', () => this.boat.b);
    this.ski = this.dead.ski(w.x, w.z, w.yaw, 0, 'kesia', () => ({ steer: 0, throttle: 0, brake: 0, weight: 0 }));
    b.sim.viewOf(this.ski)!.does = 'wave';
    this.hers.out('kesia', this.ski);
    // Nobody else comes into the circle, or into where the wind takes it.
    this.free = keepClear(b, this.hers, p.x, p.z, Math.atan2(p.to[1] - p.z, p.to[0] - p.x), 2 * p.r, p.r + 14);
    this.mark = { x: w.x, z: w.z, word: '', colour: YELLOW }; this.on.mark(this.mark);
  }
  /** Where she waits: at the edge of the circle on the side he comes from, a little beside his way to it, so that he has her and the boat before him. Not where the wind
   *  takes it. */
  private waits(p: Place) {
    const b = this.b, m = b.me, his = Math.atan2(m.z - p.z, m.x - p.x), wind = Math.atan2(p.to[1] - p.z, p.to[0] - p.x), d = p.r + 24;
    for (const turn of [.35, -.35, .7, -.7, 1.05, -1.05, 1.5, -1.5, 2, -2, 2.6]) {
      const a = his + turn, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, off = wrapPi(a - wind);
      if (Math.abs(off) < 1.57 && d * Math.abs(Math.sin(off)) < p.r + 9) continue;
      if (free(b, x, z, 6)) return { x, z, yaw: a + 1.9 };
    }
    return { x: p.x - (p.to[0] - p.x) * .4, z: p.z - (p.to[1] - p.z) * .4, yaw: his };
  }

  tick(dt: number): State {
    this.t += dt; this.hush = Math.max(0, this.hush - dt);
    this.cam?.tick();
    if (this.step?.by.tick(dt)) { const s = this.step; this.step = null; s.then(); }
    const m = this.b.me;
    m.two = clamp(m.two + (this.aboard ? 3 : -5) * dt, 0, 1);
    if (this.at === 'wait') return this.wait(dt);
    if (this.at === 'quiet') return this.over();
    if (this.at === 'bang') return this.sunk();
    if (this.at !== 'wet') this.blow(dt);
    if (this.strikes()) return this.bang();
    return this.at === 'wet' ? this.fetch(dt) : this.ride(dt);
  }
  /** Says it once, as soon as he can listen. */
  private tell(key: string, soon = .6) { this.said[key] ??= this.b.voice.tell([key], { gap: .3, soon }); }

  // ---- on her dead ski ----
  private wait(dt: number): State {
    const b = this.b, m = b.me, d = Math.hypot(this.ski.x - m.x, this.ski.z - m.z);
    this.near = Math.min(this.near, d);
    this.mark.x = this.ski.x; this.mark.z = this.ski.z; this.mark.word = d < 90 ? 'Stop beside her' : shown('k-laugh', b.save.met).who;
    if (d < 260 || this.t > 20) this.tell('k-laugh', 3);
    if (d < 60) this.tell('k-jumped');
    if (this.stopped(d, dt)) {
      b.meet('kesia'); b.sim.viewOf(this.ski)!.does = 'none';
      this.wind = clamp(Math.hypot(this.place.to[0] - this.place.x, this.place.to[1] - this.place.z) / Math.max(50, 180 - this.t), WIND, 2);
      this.climb([this.ski.x, this.ski.y + .3, this.ski.z]);
      if (this.given.story) this.tell('k-once');
      return 'on';
    }
    return (this.near < 300 && d > this.near + 170) || this.t > (this.given.story ? 95 : 70) ? 'no' : 'offer';
  }
  /** He is slow beside her, and as near as he is going to come: while the two of them are still closing in she waits, but not for long. */
  private stopped(d: number, dt: number, reach = REACH) {
    const m = this.b.me, closing = d < this.dist - .25 * dt;
    this.dist = d; this.hold = d < reach && Math.hypot(m.vx, m.vz) < SLOW ? this.hold + dt : 0;
    return this.hold > .4 && (!closing || d < 2.6 || this.hold > 1.8);
  }
  /** Onto the seat behind him, from where she is. From ahead of him she goes past his shoulder and not through him. */
  private climb(from: Spot) {
    const m = this.b.me, to = this.seat(), c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = from[0] - m.x, dz = from[2] - m.z, ahead = dx * c + dz * s, right = dz * c - dx * s;
    const k = clamp((ahead - .2) / (ahead + .8), 0, 1), past = Math.max(0, .95 - Math.abs(right) * (1 - k)) / Math.max(.4, Math.sin(Math.PI * k));
    this.at = 'ride'; this.hold = 0;
    this.pace(from, () => this.seat(), .4 + .08 * Math.hypot(to[0] - from[0], to[2] - from[2]), () => {
      this.aboard = true; this.lose(); this.b.sim.viewOf(this.b.me)!.back = 'kesia'; this.b.out.kesia = this.b.me;
    }, 'walk', ahead > .6 ? (right < 0 ? past : -past) : 0);
  }
  /** Where her feet are when she sits behind him. */
  private seat(): Spot { const m = this.b.me; return [m.x - Math.cos(m.yaw) * .8, m.y + .3, m.z - Math.sin(m.yaw) * .8]; }
  /** She gets up and goes from here to there. */
  private pace(from: Spot, to: () => Spot, secs: number, then: () => void, pose: Pose = 'walk', round = 0) {
    this.lose();
    const p = this.she = this.hers.person({ look: 'kesia', x: from[0], y: from[1], z: from[2], yaw: 0, pose });
    this.step = { by: new Stride(p, to, secs, round), then };
  }
  private lose() { if (this.she) this.b.sim.leave(this.she); this.she = null; }

  // ---- behind him ----
  /** The wind carries the circle along. */
  private blow(dt: number) {
    const p = this.place, r = this.ring, d = Math.hypot(p.to[0] - p.x, p.to[1] - p.z);
    r.cx += (p.to[0] - p.x) / d * this.wind * dt; r.cz += (p.to[1] - p.z) / d * this.wind * dt; this.free.at += this.wind * dt;
  }
  /** It has run into something. */
  private strikes() {
    const b = this.boat.b, c = Math.cos(b.yaw), s = Math.sin(b.yaw), w = this.b.sim.world, r = b.beam / 2;
    const lie = this.b.sim.boats.filter(q => q !== b && q.speed < .5 && Math.abs(q.x - b.x) + Math.abs(q.z - b.z) < q.len + b.len + 4);
    for (const u of [b.len * .4, 0, -b.len * .36]) {
      const x = b.x + c * u, z = b.z + s * u;
      if (!w.open(x, z, r * .8) || lie.some(q => touches(q, x, z, r * .7))) return true;
    }
    return false;
  }
  private ride(dt: number): State {
    const b = this.b, m = b.me, boat = this.boat.b, r = this.ring, c = Math.cos(boat.yaw), s = Math.sin(boat.yaw);
    const mid = Math.hypot(m.x - r.cx, m.z - r.cz), dx = m.x - boat.x, dz = m.z - boat.z, along = dx * c + dz * s, right = -dx * s + dz * c, inside = mid < r.r - 2;
    // First into the circle, then beside the boat.
    const out = right - boat.beam / 2 - SIDE;                                        // the water between the two hulls, on the inside
    const [x, z] = inside ? [boat.x - c * .6 - s * 3.4, boat.z - s * .6 + c * 3.4] : [r.cx, r.cz];
    this.mark.x = x; this.mark.z = z; this.mark.word = inside ? 'Level with it' : 'Inside the circle';
    if ((!this.given.story || this.said['k-once']?.over) && this.aboard) this.tell('k-inside', .4);
    this.look(inside && Math.hypot(dx, dz) < 17, Math.hypot(dx, dz) > 27);
    for (const h of m.hits) if (h.kind === 'boat' && touches(boat, m.x, m.z, 3)) {
      if (h.force > HARD * (1 + HOLDS * this.misses) && this.aboard) { this.dunk(h); return 'on'; }
      if (h.force > .05 && !this.hush) { this.hush = 6; b.voice.say(['k-touch'], true); }
    }
    // Level with it: near enough and about as fast. What counts gets wider each time she has been in the water.
    const more = 1.5 ** this.misses, slip = Math.hypot(m.vx - c * boat.speed, m.vz - s * boat.speed);
    const counts = this.aboard && out > -.3 && out < Math.min(5.5, 4 * more) && along > -5.5 * more && along < 3.5 * more && slip < 8 * MPH * more;
    // The mark goes while he is where it wants him, and comes back a moment after he has lost it.
    const there = this.there; this.there = clamp(there + (counts ? dt : -dt), 0, .8);
    if (counts && b.mark && this.there > .25) this.on.mark(null);
    else if (there > 0 && this.there === 0 && !b.mark) this.on.mark(this.mark);
    if (counts) {
      const was = Math.floor(this.level / .5);
      this.level += dt;
      if (Math.floor(this.level / .5) > was) b.face.note([587, 740, 880][Math.min(2, was)], .12, .8);
      if (!this.said['k-hold'] && this.level < 1.1 && b.voice.say(['k-hold'])) this.said['k-hold'] = { over: true, cut() { /* it is out */ } };
      if (this.level >= LEVEL && (out < LEAP || this.level > LEVEL + 1.2)) return this.across();
    }
    // Riding off with her: she does not go along.
    this.away = mid > 230 ? this.away + dt : 0;
    return this.away > 2 ? 'no' : 'on';
  }
  /** The camera that has both of them in the picture, while he is beside the boat. */
  private look(on: boolean, off: boolean) {
    if (on && !this.cam) { this.cam = new Both(this.b, this.boat.b, 2.2); this.on.shot(this.cam, 1.4); }
    if (off && this.cam) { this.cam = null; this.on.shot(null, 1.2); }
  }

  /** Water thrown up at a spot to both sides of (nx, nz), and the foam it leaves. It counts as something that the ski `by` has run into: his own gets drops on the camera. */
  private burst(x: number, z: number, nx: number, nz: number, force: number, kind: 'boat' | 'buoy', by: Ski) {
    const l = this.b.sim.shocks, y = this.b.sim.sea.height(x, z), ski = this.b.sim.skis.findIndex(v => v.craft === by);
    if (l.length > 60) return;                                                      // nobody is drawing
    for (const k of [1, -1]) l.push({ kind, force, x, y, z, nx: nx * k, nz: nz * k, ski });
    l.push({ kind: 'slap', force: .33, x, y, z, nx: 0, nz: 0, ski: NOBODY });
  }

  // ---- in the water ----
  /** How near the boat comes to that spot in the next moment, metres from its side. */
  private nears(x: number, z: number) {
    const b = this.boat.b;
    let near = 99;
    for (let t = .3; t < 1.6; t += .1) {
      const s = this.boat.s + b.speed * t, [X, Z] = this.ring.spot(s), h = this.ring.heading(s), c = Math.cos(h), n = Math.sin(h), dx = x - X, dz = z - Z;
      near = Math.min(near, Math.hypot(Math.max(0, Math.abs(dx * c + dz * n) - b.len / 2), Math.max(0, Math.abs(dz * c - dx * n) - b.beam / 2)));
    }
    return near;
  }
  /** Where she falls in: beside where he is by then, best a little ahead, so that he can see her, and well clear of the boat. */
  private falls(h: Hit): [x: number, z: number] {
    const m = this.b.me, side = Math.sign(wrapPi(Math.atan2(h.nz, h.nx) - m.yaw)) || 1, X = m.x + m.vx * .45, Z = m.z + m.vz * .45;
    let best: [number, number] = [X, Z], most = -1;
    for (const turn of [1.1, -1.1, .7, -.7, 1.6, -1.6, 2.2, -2.2, 2.9]) {
      const a = m.yaw + turn * side, x = X + Math.cos(a) * 3.6, z = Z + Math.sin(a) * 3.6, clear = free(this.b, x, z, .6) ? Math.min(1.5, this.nears(x, z)) : 0;
      if (clear > most) { most = clear; best = [x, z]; }
    }
    return best;
  }
  /** Too hard: she is in the water. */
  private dunk(h: Hit) {
    const b = this.b, m = b.me, from = this.seat(), [x, z] = this.falls(h);
    b.sim.viewOf(m)!.back = undefined; this.aboard = false; this.misses++; this.level = this.hold = this.there = this.t = 0;
    this.at = 'wet'; this.said['k-hold'] = { over: true, cut() { /* not again */ } };
    this.on.mark(null);
    this.pace(from, () => [x, b.sim.sea.height(x, z) - .1, z], .55, () => {
      this.hers.play('splash', () => ({ x, z })); this.burst(x, z, Math.cos(m.yaw), Math.sin(m.yaw), .42, 'buoy', m);
      if (this.she) { b.sim.pose(this.she, 'swim'); b.out.kesia = this.she; }
      this.mark.word = 'Stop beside her'; this.on.mark(this.mark);
    }, 'cheer');
    // The two of them in one picture until he has her back.
    this.cam = new Both(b, this.she!, 1); this.on.shot(this.cam, .9);
    b.voice.say(['k-swim'], true);
  }
  private fetch(dt: number): State {
    const b = this.b, m = b.me, p = this.she!, r = this.ring;
    if (!this.step) {
      // She swims away from where the boat goes round, further in or further out, and to him once he is near and slow: a ski is a poor thing to steer at a walking pace. While
      // he is away she holds an arm up.
      const dx = p.x - r.cx, dz = p.z - r.cz, d = Math.hypot(dx, dz) || 1, out = d > r.r ? 1 : -1, hx = m.x - p.x, hz = m.z - p.z, h = Math.hypot(hx, hz);
      const clear = (d - r.r) * out, his = (Math.hypot(m.x - r.cx, m.z - r.cz) - r.r) * out;                 // how far each of them is from that track, on her side of it
      const [gx, gz, v] = h < 32 && h > 2.5 && clear > 4 && his > 6 ? [hx / h, hz / h, 1.9] : clear < 9 ? [dx / d * out, dz / d * out, 1.3] : [0, 0, 0];
      const does = v || h < (p.pose === 'wave' ? 11 : 14) ? 'swim' : 'wave', X = p.x + gx * v * dt, Z = p.z + gz * v * dt;
      if (p.pose !== does) b.sim.pose(p, does);
      if (free(b, X, Z, .5)) { p.x = X; p.z = Z; }
      p.y = b.sim.sea.height(p.x, p.z) - (does === 'wave' ? 1.2 : 0); p.yaw = v ? Math.atan2(gz, gx) : Math.atan2(hz, hx);
    }
    const d = Math.hypot(p.x - m.x, p.z - m.z);
    this.mark.x = p.x; this.mark.z = p.z;
    if (!this.step && this.t > WET && this.stopped(d, dt, FAR)) { this.look(false, true); this.climb([p.x, b.sim.sea.height(p.x, p.z) - .6, p.z]); }
    this.away = d > 200 ? this.away + dt : 0;
    return this.away > 2 ? 'no' : 'on';
  }

  // ---- how it ends ----
  /** Level for long enough: she steps across, two steps to the wheel, and the engine is off. */
  private across(): State {
    const b = this.b, h = this.boat, q = h.b, from = this.seat();
    b.sim.viewOf(b.me)!.back = undefined; this.aboard = false; this.at = 'quiet'; this.t = 0;
    this.on.mark(null);
    const deck = (x: number, z: number): Spot => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [q.x + c * x - s * z, q.y + HELM.y, q.z + s * x + c * z]; };
    const to = deck(HELM.x - .5, .85);
    this.pace(from, () => deck(HELM.x - .5, .85), .42 + .07 * Math.hypot(to[0] - from[0], to[2] - from[2]), () => {
      const p = this.she!;
      p.on = q; p.x = HELM.x - .5; p.y = HELM.y; p.z = .85; p.yaw = -.7; b.out.kesia = q;
      b.sim.pose(p, 'walk');
    });
    return 'on';
  }
  private over(): State {
    const b = this.b, h = this.boat, p = this.she, T = this.t;
    if (p?.on && T < 1.3) { const k = smooth(.6, 1.2, T); p.x = HELM.x - .5 * (1 - k); p.z = HELM.z + .85 * (1 - k); }
    if (this.roar && T > 1.3) {
      this.roar.stop(); this.roar = null;
      if (p) { p.x = HELM.x; p.z = HELM.z; p.yaw = 0; b.sim.pose(p, 'steer'); }
      // It runs on for a little, straightens up and settles.
      h.go = h.b.yaw + .25; h.rail = null; h.want = 0; h.stop = 1.7;
    }
    // Nothing but the water, for as long as it takes to notice.
    if (T > 3.6) this.tell('k-mine', 1);
    return this.said['k-mine']?.over ? 'won' : 'on';
  }
  /** Too late. */
  private bang(): State {
    this.crash(); this.at = 'bang'; this.t = 0; this.on.mark(null); this.look(false, true);
    return 'on';
  }
  private crash() {
    const f = this.b.face, h = this.boat;
    this.roar?.stop(); this.roar = null;
    // Louder the nearer he is, but never so far off that he does not hear it. Water goes up along the bow.
    const q = h.b, c = Math.cos(q.yaw), n = Math.sin(q.yaw), far = Math.hypot(q.x - this.b.me.x, q.z - this.b.me.z);
    this.b.sim.shocks.push({ kind: 'boat', force: clamp(1.1 - far / 140, .3, 1), x: q.x + c * 4, y: q.y, z: q.z + n * 4, nx: 0, nz: 0, ski: NOBODY });
    for (const d of [2.4, 3.6, 4.8]) this.burst(q.x + c * d, q.z + n * d, -n, c, 1, 'boat', this.ski);
    this.hers.play('splash', () => q); f.note(73, .5, 1.4); f.note(55, .7, 1.4, .06);
    h.rail = null; h.want = 0; h.go = q.yaw; q.speed = 0;
  }
  private sunk(): State { if (this.t > .9) this.tell('k-nobody', 1); return this.said['k-nobody']?.over ? 'lost' : 'on'; }

  protected override clear(how: State) {
    const b = this.b, m = b.me, v = b.sim.viewOf(m), back = this.aboard;
    for (const t of Object.values(this.said)) t.cut();
    if (v) v.back = undefined;
    m.two = 0; this.aboard = false; this.step = null;
    if (how === 'over') { this.hers.end(); this.dead.end(); return; }
    b.did('runaway', how === 'won' ? 'saved' : how === 'lost' ? 'sunk' : 'ignored');
    if (how === 'won' && !this.given.story) b.earn(PAYS, 'From Kesia');
    farewell(b, s => this.leave(s, how, back));
  }
  /** What is left on the water goes its own way, and is taken away once he cannot see it. */
  private *leave(s: Script, how: State, back: boolean): Play {
    const b = this.b, { hers, dead, boat, ski } = this;
    s.after(() => { hers.end(); dead.end(); });
    const unseen = function* (who: { x: number; z: number }, end: () => void): Play { const g = new Gone(b, who); yield* s.until(() => g.tick()); end(); };
    const empty = unseen(ski, () => dead.end());
    if (how === 'won') { yield* s.all(empty, this.drive(s)); return; }
    const parts = [empty, how === 'lost' ? unseen(boat.b, () => hers.end()) : this.adrift(s)];
    if (back) parts.push(this.overboard(s));
    yield* s.all(...parts);
  }
  /** She is still behind him: over the side, and she swims. */
  private *overboard(s: Script): Play {
    const b = this.b, m = b.me, [x, y, z] = this.seat(), c = Math.cos(m.yaw), n = Math.sin(m.yaw);
    const p = this.hers.person({ look: 'kesia', x, y, z, yaw: m.yaw, pose: 'cheer' }), X = x - c * 1.5 - n * 2, Z = z - n * 1.5 + c * 2;
    const hop = new Stride(p, () => [X, b.sim.sea.height(X, Z), Z], .5);
    b.out.kesia = p;
    yield* s.until(() => hop.tick(TICK));
    this.hers.play('splash', () => p); this.burst(X, Z, -n, c, .42, 'buoy', m); b.sim.pose(p, 'swim');
    const g = new Gone(b, p);
    yield* s.until(() => { p.y = b.sim.sea.height(p.x, p.z); return g.tick(); });
    b.sim.leave(p);
  }
  /** He has left it to itself: round and round, with the wind, until it finds something. He hears that, and what she says to it, wherever he is. */
  private *adrift(s: Script): Play {
    const b = this.b, h = this.boat.b;
    yield* s.until(() => { this.blow(TICK); return this.strikes(); }, 200);
    this.crash();
    yield* s.pause(1);
    if (!b.law.on && !b.racing.on && !b.acts.now) yield* s.tell(['k-nobody'], { soon: 2 });
    const g = new Gone(b, h);
    yield* s.until(() => g.tick());
    this.hers.end();
  }
  /** She takes it away: the engine again, quieter, and off over open water until nobody can see her. */
  private *drive(s: Script): Play {
    const h = this.boat, b = h.b;
    let way: Way | null = null, i = 0;
    yield* s.pause(1.4);
    this.hers.play('tender', () => b);
    h.push = 1.8; h.stop = 3;
    const wheel = function* (): Play {
      for (;; yield) {
        if (!way) continue;
        i = way.nearest(b.x, b.z, i, i + 30);
        const [, , x, z] = way.spot(i, b.x, b.z, 8 + b.speed * 1.4);
        h.go = Math.atan2(z - b.z, x - b.x); h.want = Math.abs(wrapPi(h.go - b.yaw)) > .8 ? 5 : 11.5;
      }
    };
    yield* s.any(wheel(), off(s, this.b, b, b.x + Math.cos(b.yaw) * 14, b.z + Math.sin(b.yaw) * 14, b.yaw, 1, w => { way = w; i = 0; }));
    this.hers.end();
  }
}
