// The cruise ship leaves at dusk, and there is a slot of water between her and the shore that gets narrower the later he goes in. See docs/GAME.md, "The ship".
//   given.story  Thursday: she leaves now, whatever the hour, with the long horn, and the patrol keeps out of it but for the two boats that wait at the ends.
//   given.at     for tests and pictures: she is on her way already, her middle so many metres along it.
// 'won': he was through. 'over': he only watched, or turned back. Notes the deed 'ship': 'through' | 'watched'. His best time stays in save.laps.ship.
//
// Two things live here. The Voyage is the ship herself: from the quay to the open sea and back again the next evening, whatever becomes of him or of the act; there is only
// ever one of her, the one that lies at the quay. The act (Ship) is what goes on beside her: the way in, the clock, what is said, and how it came out.
import { Helm, Rail } from '../../core/helm.ts';
import { boxed, type BoxedTrack } from '../../core/traffic.ts';
import { clamp, KNOT, mix, smooth, type Boat } from '../../core/types.ts';
import { TICK } from '../../core/sea.ts';
import { OLD } from '../../core/wakes.ts';
import { type Bay, type Board } from '../bay.ts';
import { Act, type How, type State } from '../director.ts';
import { type Script } from '../script.ts';

/** Her way: sideways off the quay to where this line begins, then straight along it, through the cut and out to sea. Measured clear for the whole of her. */
const WAY = { x: -288, z: -14, yaw: 23.3 * Math.PI / 180 }, C = Math.cos(WAY.yaw), S = Math.sin(WAY.yaw);
const HORN = 4, SLIDE = 36;                   // seconds: one long blast, then her thrusters push her off
const PORT = 458, SEA = 1960;                 // metres along her way: she goes faster from the first, and at the second the jetties end
const AWAY = 5600;                            // here she is over the horizon
const HALF = 142, SIDE = 18;                  // half her length and half her breadth
const MOUTH = 890;                            // here the water beside her opens: the slot is what lies before it
const LEAST = 100;                            // with less than this of it left beside her there is no slot any more
const REACH = 84;                             // how far to her side the slot can be, where the water is widest
const REST = 480;                             // seconds she stays away if the light never changes

/** The wave behind her: in the channel broad and long, not a ramp; out at sea two steep ones run out from close behind her stern, and those are what he comes for. */
const STERN = { port: { amp: .7, lam: 18, beam: 36 }, sea: { amp: 1.4, lam: 20, beam: 8 } };
/** What she does to the water, apart from that: where along her it begins (metres before her middle), wave height, length and breadth.
 *  The first is her bow wave, the others keep the water moving all along her side. */
const WAVES = [{ at: 104, amp: .46, lam: 15, beam: 29 }, { at: 26, amp: .3, lam: 11, beam: 33 }, { at: -58, amp: .3, lam: 12, beam: 33 }];
/** Waves thrown back by the shore on her left, a little after her bow has gone by. */
const BACK = [{ at: 62, amp: .3, lam: 9 }, { at: -36, amp: .26, lam: 10 }];
/** Her thrusters: they only make white water. */
const CHURN = [104, -118];
/** White water behind something this large lasts: it grows old at this share of the pace of a small boat's. */
const LASTS = .28;
/** Half her breadth at the waterline as she is drawn, from 30 m before her middle to her stem. She is fuller there than the pointed box that core/bump.ts takes for a boat. */
const BOW: [ahead: number, half: number][] = [[30, 17.9], [64, 17.8], [85, 17.2], [92, 16.4], [99, 15.4], [107, 13.9], [114, 12], [121, 9.4], [128, 5.6], [135, .6]];
const OWN = 120;                              // he has to ride at least this far past her himself: lying still while she goes by is not going through

const voyages = new WeakMap<Bay, Voyage>();
const moored = (b: Bay) => b.sim.traffic.boats.find(q => q.kind === 'liner2') ?? null;

/** From leaving the quay to lying there again. */
class Voyage {
  readonly ship: Boat;
  /** The two patrol boats: astern of her, and ahead. */
  posts: Helm[] = [];
  /** She has let go and come off the quay. */
  under = false;
  gone = false;
  private b: Bay;
  private helm: Helm;
  private berth: { x: number; z: number; yaw: number };
  private waves: BoxedTrack[]; private back: BoxedTrack[]; private churn: BoxedTrack[];
  private wash = boxed(0, 12, 34, true);      // the white road behind her, as broad as she is
  private wide = 40;                          // the water between her side and the shore, where the waves come back from
  private script: Script;
  private leaving = 0;                        // seconds since the patrol boats were told to go home
  private n = 0;

  constructor(b: Bay, at = 0) {
    this.b = b; this.ship = moored(b)!;
    const q = this.ship;
    this.berth = { x: q.x, z: q.z, yaw: q.yaw };
    if (at) Object.assign(q, { x: WAY.x + C * at, z: WAY.z + S * at, yaw: WAY.yaw, speed: this.pace(at) });
    this.helm = new Helm('liner2', q.x, q.z, q.yaw, 0, q);
    this.helm.aft = .47;
    this.waves = WAVES.map(w => boxed(w.amp, w.lam, w.beam, true));
    this.back = BACK.map(w => boxed(w.amp, w.lam, 2, true));
    this.churn = CHURN.map(() => boxed(0, 12, 25, true));
    voyages.set(b, this);
    const sail = this.sail.bind(this);
    this.script = b.play(function* (s) { yield* sail(s, at); });
  }
  /** How far along her way her middle is. */
  get at() { return this.helm.rail ? this.helm.s : (this.ship.x - WAY.x) * C + (this.ship.z - WAY.z) * S; }
  /** There is a slot: she is under way, and enough narrow water is left beside her. */
  get slot() { return this.under && !this.gone && this.at - HALF < MOUTH - LEAST; }
  /** A spot as she sees it: metres before her middle, and metres to her right. */
  from(x: number, z: number): [ahead: number, right: number] {
    const b = this.ship, c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z;
    return [dx * c + dz * s, dz * c - dx * s];
  }
  /** The other way round. */
  spot(ahead: number, right: number): [x: number, z: number] {
    const b = this.ship, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    return [b.x + c * ahead - s * right, b.z + s * ahead + c * right];
  }
  /** The place on her that is nearest to him: her horn is not, but her people are. */
  beside() { const [x, z] = this.spot(clamp(this.from(this.b.me.x, this.b.me.z)[0], -HALF, HALF * .8), 0); return { x, z }; }
  /** She is put back at her quay at once. */
  stop() { this.script.cut(); }

  private *sail(s: Script, at: number) {
    const b = this.b, traffic = b.sim.traffic, left = b.light;
    s.after(() => this.home());
    traffic.sail({ ...WAY, at, left: REACH, right: 24, b: this.ship }, at > 0);
    if (!at) {
      b.face.play('horn', () => this.ship, 1);
      yield* s.pause(HORN);
      this.helm.go = WAY.yaw;
      this.helm.shove(WAY.x, WAY.z, SLIDE);
      while (this.helm.shoved < 1 && !b.racing.on) { this.tick(); yield; }
    }
    this.under = true;
    this.helm.along(new Rail([[WAY.x, WAY.z], [WAY.x + C * 6000, WAY.z + S * 6000]]), 9, at);
    // She sails until she is over the horizon. If the light changes she has long been out there, and a race course has to be free of her.
    while (this.at < AWAY && (b.light === left || b.light === 'dusk') && !b.racing.on) { this.tick(); yield; }
    this.gone = true; this.under = false;
    this.dismiss(true);
    this.clearWater();
    traffic.sail(null);
    this.ship.x = this.ship.z = 3e4; this.ship.speed = 0;
    // The next evening she lies at her quay again: when the light is another one and no longer the night after; or, if it never changes, after a while, when he does not look.
    const since = b.t;
    yield* s.until(() => b.light !== left ? b.light !== 'night' : b.t - since > REST && this.unseen(this.berth, 500));
  }
  /** How fast she goes there, m/s. */
  private pace(at: number) { return (at > SEA ? 17 : at > PORT ? 12 : 9) * KNOT; }
  /** She lies at her quay as if nothing had been. */
  private home() {
    const q = this.ship;
    this.dismiss(true); this.clearWater();
    Object.assign(q, this.berth, { y: 0, pitch: 0, roll: 0, speed: 0, track: null, lit: undefined });
    if (this.b.sim.traffic.fairway?.b === q) this.b.sim.traffic.sail(null);
    voyages.delete(this.b);
  }
  private clearWater() {
    const T = this.b.sim.sea.wakes.tracks;
    for (const k of this.all()) { const i = T.indexOf(k); if (i >= 0) T.splice(i, 1); }
  }
  private all() { return [this.helm.track, this.wash, ...this.waves, ...this.back, ...this.churn]; }
  /** Of all her waves only those are in the sea that still move: the picture has room for a few tracks at a time. */
  private keepWater() {
    const { tracks } = this.b.sim.sea.wakes, t = this.b.sim.sea.t;
    for (const k of this.all()) {
      const on = k.n > 0 && t - k.t[k.n - 1] < OLD, i = tracks.indexOf(k);
      if (on && i < 0) tracks.unshift(k); else if (!on && i >= 0) tracks.splice(i, 1);
    }
  }
  private unseen(p: { x: number; z: number }, far: number) { const m = this.b.me; return Math.hypot(p.x - m.x, p.z - m.z) > far && !this.b.sim.traffic.sees(p.x, p.z); }

  private tick() {
    const { sim } = this.b, { helm, ship } = this, wakes = sim.sea.wakes, t = sim.sea.t;
    if (this.under) helm.want = this.pace(this.at);
    helm.tick(TICK, sim.sea);
    if (sim.traffic.fairway?.b === ship) sim.traffic.fairway.at = this.at;
    // The biggest waves in the game begin where the jetties end.
    const sea = smooth(SEA - 460, SEA + 140, this.at), { port, sea: open } = STERN;
    helm.track.amp = mix(port.amp, open.amp, sea); helm.track.lam = mix(port.lam, open.lam, sea); helm.track.beam = mix(port.beam, open.beam, sea);
    // White water from her thrusters while they push, on the side she is pushed to.
    const push = Math.min(1, helm.sway * 1.6);
    if (push > .05) CHURN.forEach((at, i) => { const [x, z] = this.spot(at + 3 * Math.sin(t * 1.3 + i * 2), -SIDE - 5 - 3 * push); wakes.push(this.churn[i], x, z, 6 * push, t); });
    for (const k of [this.wash, ...this.churn]) for (let i = 0; i < k.n; i++) k.t[i] += (1 - LASTS) * TICK;
    if (ship.speed > .8) {
      { const [x, z] = this.spot(-HALF * .97, 0); wakes.push(this.wash, x, z, ship.speed, t); }
      WAVES.forEach((w, i) => { const [x, z] = this.spot(w.at, 0); wakes.push(this.waves[i], x, z, Math.min(6, ship.speed * 1.35), t); });
      this.measure();
      if (this.wide < 60) BACK.forEach((w, i) => { const [x, z] = this.spot(w.at, -SIDE - this.wide); wakes.push(this.back[i], x, z, Math.min(6, ship.speed * 1.35), t); });
    }
    for (const [i, h] of this.posts.entries()) this.wait(h, i);
    this.bow();
    if (++this.n % 30 === 1) this.keepWater();
    if (this.leaving) { this.leaving += TICK; this.posts = this.posts.filter(h => { if (!this.unseen(h.b, 140) && this.leaving < 90) return true; sim.sink(h); return false; }); }
  }
  /** Keeps him out of her bow as she is drawn: he comes off it along her side, wet and slower, never under it. */
  private bow() {
    const m = this.b.me, q = this.ship, c = Math.cos(q.yaw), s = Math.sin(q.yaw), [mid, off] = this.from(m.x, m.z);
    if (mid < 26 || mid > 140 || Math.abs(off) > 21) return;
    for (const e of [1.3, 0, -1.3]) {
      const x = m.x + Math.cos(m.yaw) * e, z = m.z + Math.sin(m.yaw) * e, [u, v] = this.from(x, z), i = BOW.findIndex(p => p[0] > u);
      if (i < 1) continue;
      const [a, wa] = BOW[i - 1], [d, wd] = BOW[i], lean = (wa - wd) / (d - a), l = Math.hypot(1, lean);
      const deep = (mix(wa, wd, (u - a) / (d - a)) - Math.abs(v)) / l + .55, nu = lean / l, nv = (Math.sign(v) || 1) / l;
      if (deep > 0) m.against(x, z, nu * c - nv * s, nu * s + nv * c, Math.min(deep, .5), 'boat', .35, c * q.speed, s * q.speed);
    }
  }
  /** How far the shore is from her side now. */
  private measure() {
    const w = this.b.sim.world;
    let d = 8;
    for (; d < 62; d += 3) { const [x, z] = this.spot(20, -SIDE - d); if (!w.open(x, z, 1)) break; }
    this.wide += clamp(d - this.wide, -8 * TICK, 8 * TICK);
  }

  // ---- the patrol ----
  /** Two patrol boats come to wait, one at each end of her. They turn up where he does not see it. */
  guard() {
    const { sim } = this.b;
    for (const end of [-1, 1]) {
      let u = end * (HALF + 60);
      for (let i = 0; i < 30; i++, u += end * 40) { const x = WAY.x + C * u, z = WAY.z + S * u; if (this.unseen({ x, z }, 120)) break; }
      const h = sim.boat('patrol', WAY.x + C * u, WAY.z + S * u, end > 0 ? WAY.yaw + Math.PI : WAY.yaw, 8);
      h.b.law = true;
      // The one ahead is Linwood's: it is where he comes out.
      if (end > 0) h.b.paint = 'grey';
      this.posts.push(h);
    }
    this.leaving = 0;
  }
  /** Each keeps its place: level with her stern or her bow, a little way off, and never in between. */
  private wait(h: Helm, i: number) {
    const b = h.b, v = this.helm.b.speed;
    if (this.leaving) { h.go = i ? WAY.yaw : WAY.yaw + Math.PI; h.want = 22 * KNOT; return; }
    const u = this.at + (i ? HALF + 58 : -HALF - 46), side = i ? 9 : 12, x = WAY.x + C * u - S * side, z = WAY.z + S * u + C * side;
    const ex = x - b.x, ez = z - b.z, vx = C * v + ex * .24, vz = S * v + ez * .24;
    if (Math.hypot(ex, ez) < 7 && v < 1) { h.want = 0; return; }
    h.go = Math.atan2(vz, vx); h.want = Math.min(24 * KNOT, Math.hypot(vx, vz));
  }
  /** They go home. `now`: they are taken off the water at once. */
  dismiss(now = false) {
    if (now) { for (const h of this.posts) this.b.sim.sink(h); this.posts = []; } else if (!this.leaving) this.leaving = TICK;
  }
}

export class Ship extends Act {
  readonly key = 'ship';
  override readonly big = true;
  override readonly quiet = true;
  private v!: Voyage;
  /** He is in the slot: since when, from which end (1: her bow), how much of her he has passed, and how much of that he rode himself. */
  private run: { t: number; from: number; deep: number; own: number } | null = null;
  private was = 1e9;                          // where he was a tick ago, metres before her middle
  private said = { five: 0, watch: false };
  private seen = 0;                           // seconds he has been near enough to watch
  private away = 0;
  private won = 0;                            // seconds since he came out of it, 0: he has not
  private out = 1;                            // the end he came out of
  private done = false;                       // it is over by itself, not broken off

  /** Every dusk, if he is near enough to see her go. */
  fits(b: Bay) {
    const q = moored(b);
    if (b.light !== 'dusk' || !q || voyages.has(b)) return 0;
    return Math.hypot(b.me.x - q.x, b.me.z - q.z) < 900 ? 2.5 : 0;
  }

  protected lay() {
    voyages.get(this.b)?.stop();                                     // she is still out from the last time: the story needs her at her quay
    this.v = new Voyage(this.b, Number(this.given.at ?? 0)); this.v.guard();
    this.run = null; this.was = 1e9; this.said = { five: 0, watch: false };
    this.seen = this.away = this.won = 0; this.done = false;
    this.on.out('linwood', this.v.posts[1].b);
  }

  tick(dt: number): State {
    const { b, v } = this, m = b.me, [ahead, right] = v.from(m.x, m.z);
    const far = Math.hypot(Math.max(0, Math.abs(ahead) - HALF), Math.max(0, Math.abs(right) - SIDE));
    this.said.five = Math.max(0, this.said.five - dt);
    if (far < 500) this.seen += dt;
    this.away = far > 600 ? this.away + dt : 0;
    this.slot(dt, ahead, right, far);
    this.was = ahead;

    if (this.won) return this.after(dt);
    if (this.away > 15 || (!v.slot && v.under && !this.run)) { this.done = true; return 'over'; }
    // Outside, and in no hurry: somebody has something to say about her.
    if (!this.said.watch && v.under && this.seen > 12 && !this.run && far > 40 && far < 420 && b.calm) this.said.watch = b.voice.say(['l-watch']);
    // Close to her, or to one of the boats that wait, he is in it: then no other patrol boat has anything to say to him.
    return this.run || far < 60 || v.posts.some(h => Math.hypot(h.b.x - m.x, h.b.z - m.z) < 90) ? 'on' : 'offer';
  }

  /** The water between her left side and the shore. */
  private slot(dt: number, ahead: number, right: number, far: number) {
    const { b, v } = this, inside = Math.abs(ahead) < HALF && right < 0 && right > -SIDE - REACH;
    if (this.run) {
      const r = this.run;
      r.t += dt; r.deep = Math.max(r.deep, r.from > 0 ? HALF - ahead : ahead + HALF); r.own += Math.abs(b.me.vx * C + b.me.vz * S) * dt;
      if (inside) return;
      this.run = null;
      if (r.deep > HALF * 1.4 && r.own > OWN) this.through(r.t, r.deep > HALF * 1.96, r.from > 0 ? -1 : 1);
      return;
    }
    // In over one of the two ends: the clock runs.
    if (inside && v.slot && Math.abs(this.was) >= HALF && Math.abs(this.was) < HALF + 30 && !this.won) { this.run = { t: 0, from: Math.sign(this.was), deep: 0, own: 0 }; this.warn(); return; }
    // Anywhere else within sixty metres of her: five short ones, and the same words, once in a while.
    if (far < 60 && right < SIDE + 60 && (v.under ? b.me.speed > 2 : v.ship.track !== null && inside && right > -SIDE - 45) && !this.said.five && !this.won && this.seen > 6) this.warn();
  }
  private warn() {
    if (this.said.five) return;
    this.said.five = 45;
    this.b.face.play('horn5', () => this.v.ship, 1);
    this.b.voice.say(['l-five'], true);
  }

  private through(t: number, whole: boolean, end: number) {
    const { b, v } = this, best = b.save.laps.ship ?? 0, first = whole && (!best || t < best);
    if (first) b.save.laps.ship = Math.round(t * 100) / 100;
    b.face.say(`${t.toFixed(1)} s`, first ? 'Your best' : best ? `Best ${best.toFixed(1)}` : '', 4.5);
    for (const [f, at] of [[523, 0], [659, .1], [784, .2], [1047, .32]]) b.face.note(f, .34, .9, at);
    b.face.play('cheer', () => v.beside(), 1);
    v.ship.lit = true;
    b.voice.tell(['l-deck'], { soon: 4 });
    b.did('ship', 'through', true);
    this.won = 1e-6; this.out = end;
  }
  /** He has made it. The people on her top deck go on for a while; and, but for the first evening, the boat that waited at that end comes after him. */
  private after(dt: number): State {
    const { b, v } = this;
    this.won += dt;
    if (this.won < (this.given.story ? 8 : 3.4)) return 'on';
    this.done = true;
    if (!this.given.story && !b.law.on) {
      const h = v.posts[this.out > 0 ? 1 : 0];
      if (h) { const { x, z, yaw } = h.b; v.dismiss(true); b.law.start({ from: { x, z, yaw } }); }
    }
    return 'won';
  }

  protected override clear(_how: How | State) {
    if (!this.won && this.seen > 8) this.b.did('ship', 'watched');
    // Over by itself, the patrol boats go home in their own time. Broken off, they are not there any more.
    this.v.dismiss(!this.done);
    this.v.ship.lit = undefined;
  }
  override board(): Board | null {
    if (!this.run) return null;
    const best = this.b.save.laps.ship;
    return { clock: this.run.t.toFixed(1), under: best ? `Best ${best.toFixed(1)}` : '' };
  }
}
