// Robots that run from the patrol, and what the tests of it share: a sea that takes less work, hands that shake, places to begin, and one whole chase with
// everything about it that matters to a player. Used by chase.ts (is it fair?), patrol.ts (does it do what it should?) and gap.ts (Linwood lying in wait).
import { type stand } from './stand.ts';
import { TICK, type Sea } from '../src/core/sea.ts';
import { clamp, MPH, rng, wrapPi, type Boat, type Controls } from '../src/core/types.ts';
import { SKI, Ways, type Way } from '../src/core/ways.ts';
import { GAPS } from '../src/game/gaps.ts';
import { clear, type Word } from '../src/game/patrol.ts';

export type Stood = Awaited<ReturnType<typeof stand>>;
type Place = [x: number, z: number, yaw: number];

/** The swell goes on in every tick, but the wind waves are worked out only twice in twelve: they are most of the work, and here nobody needs them to the last ripple. */
export function quick(sea: Sea) {
  const real = sea.step.bind(sea), { swell } = (sea as unknown as { W: { swell: { period: number }[] } }).W;
  let k = 0;
  sea.step = (cx, cz) => {
    if (k++ % 12 < 2) { if (sea.ticks & 1) sea.ticks++; real(cx, cz, []); return; }
    sea.t += TICK; sea.ticks++;
    swell.forEach((s, i) => { sea.phase[2 * i] = Math.cos(2 * Math.PI * sea.t / s.period); sea.phase[2 * i + 1] = Math.sin(2 * Math.PI * sea.t / s.period); });
  };
}

/** A person's thumbs: the steering wanders, and the throttle comes up slowly and never quite to the end. */
export class Thumbs {
  private r: () => number;
  private sway = 0; private to = 0; private gas = 0;
  constructor(seed: number) { this.r = rng(seed); }
  put(c: Controls): Controls {
    if (this.r() < TICK * 2.2) this.to = (this.r() - .5) * .5;
    this.sway += (this.to - this.sway) * TICK * 5;
    this.gas += clamp(c.throttle * .94 - this.gas, -TICK * 3, TICK * 1.6);
    return { ...c, steer: clamp(c.steer + this.sway, -1, 1), throttle: this.gas };
  }
}

/** Where the chases begin, and where the plain robot makes for from there. All round the bay, and out on the ocean. */
export const PLACES: Record<string, { at: Place; to: [number, number][] }> = {
  downtown: { at: [-900, 700, 1.57], to: [[-1300, 2050], [-650, 2100], [-900, -250]] },
  'downtown, going north': { at: [-900, 500, -1.6], to: [[-1000, -1900], [-300, -1800], [-1000, 1800]] },
  'south of the port': { at: [-200, 640, 0], to: [[1500, 740], [1950, 200], [1950, -1700]] },
  'south of the port, going west': { at: [0, 640, 3.1], to: [[-1300, 2050], [-900, -250]] },
  north: { at: [-600, -1100, -2.1], to: [[-1000, -1900], [-1000, 1800]] },
  islands: { at: [-150, -520, 3.1], to: [[-1100, 1500], [-600, 2100], [-900, -200]] },
  'the cut': { at: [700, 470, 0], to: [[1900, 700], [1950, -1700]] },
  'the cut, going in': { at: [900, 520, 3.1], to: [[-900, 700], [-1300, 2050]] },
  ocean: { at: [1900, 300, -1.57], to: [[1950, -1900], [2250, 1900]] },
  'ocean, going south': { at: [1950, -300, 1.57], to: [[2000, 1900], [1950, -1900]] },
  south: { at: [-900, 1500, -1.8], to: [[-1000, -1900], [-900, 700]] },
  river: { at: [-1000, 330, .8], to: [[-950, 1400], [-1300, 2050], [-900, 0]] },
};

/** Water in which none of their boats can come within thirteen metres of him: the middle of it, and how far it reaches. */
const FLATS: [x: number, z: number, r: number][] = [
  [105, 1135, 90], [-275, 1395, 120], [-2365, -115, 30], [-1965, 1695, 70], [-2345, 1955, 70], [235, 695, 50], [-565, 1325, 30], [-715, -155, 20], [595, 1535, 40], [-255, 65, 20],
  [-2345, 1535, 30], [-1125, 885, 30], [775, 165, 20], [-1395, -885, 20], [765, 125, 20], [25, 1465, 30], [655, 1375, 20], [565, -1135, 30],
];
const TURNS = [0, .1, -.1, .22, -.22, .38, -.38, .6, -.6, .9, -.9, 1.3, -1.3, 1.9, -1.9];
const PACE = 34;                             // what a ski does flat out, m/s

/** One robot: it thinks once a second, looks for the best heading ten times a second, and turns the bars. */
export abstract class Runner {
  protected s: Stood;
  protected way: Way | null = null; protected at = 0;
  protected gas = 1;
  private go: number;
  private n = 0;
  constructor(s: Stood) { this.s = s; this.go = s.bay.me.yaw; }
  /** Where to. */
  protected abstract think(): void;
  /** The heading it would like now. */
  protected aim() {
    const { me } = this.s.bay, w = this.way;
    if (!w) return me.yaw;
    this.at = w.nearest(me.x, me.z, this.at, this.at + 24);
    const [, , x, z] = w.spot(this.at, me.x, me.z, 10 + me.speed * .75);
    return Math.atan2(z - me.z, x - me.x);
  }
  /** How far it wants to keep from this boat: 0 means it does not look at it. */
  protected shy(b: Boat): number { return this.hunts(b) ? 0 : 3; }
  protected get hunters() { return this.s.bay.law.patrol.hunters; }
  protected hunts(b: Boat) { return this.hunters.some(h => h.b === b); }
  protected get course() { const m = this.s.bay.me; return m.speed > 4 ? Math.atan2(m.vz, m.vx) : m.yaw; }

  /** What its thumbs do in this tick. */
  hands(): Controls {
    const { me } = this.s.bay;
    if (this.n % 60 === 0) this.think();
    if (this.n++ % 6 === 0) this.look();
    const turn = wrapPi(this.go - this.course - clamp(me.vyaw, -1.2, 1.2) * .22);         // by where the ski will point in a moment
    return { steer: clamp(turn * 1.9, -.7, .7), throttle: this.gas * (Math.abs(turn) > 1.3 ? .6 : 1), brake: 0, weight: 0 };
  }
  /** The best heading near the one it wants: round the shore, and round whoever is out there. */
  private look() {
    const { me } = this.s.bay, { world, boats } = this.s.sim, v = Math.max(1, Math.hypot(me.vx, me.vz)), far = 14 + v * 1.7;
    this.gas = 1;
    const want = this.aim(), near = boats.filter(b => Math.abs(b.x - me.x) < 170 && Math.abs(b.z - me.z) < 170 && this.shy(b) > 0);
    let best = -1e9;
    for (const o of TURNS) {
      const a = want + o, c = Math.cos(a), s = Math.sin(a);
      let d = 4;
      for (; d < far; d += 5) { const x = me.x + c * d, z = me.z + s * d; if (world.depth(x, z) < .28 || !world.open(x, z, 2)) break; }
      let score = Math.min(1, d / far) * 3 - Math.abs(o) * 1.1 - Math.abs(wrapPi(a - this.course)) * .3;
      for (const b of near) score -= danger(b, b.x - me.x, b.z - me.z, c * v, s * v, this.shy(b)) * (this.hunts(b) ? 1.2 : 2.5);
      if (score > best) { best = score; this.go = a; }
    }
    if (best < -1) this.gas = Math.min(this.gas, .5);
  }
}
/** 1 if somebody who goes on like this hits the boat at once, 0 if he keeps clear of it by `keep` metres for three seconds. */
function danger(b: Boat, dx: number, dz: number, vx: number, vz: number, keep: number) {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), ux = vx - c * b.speed, uz = vz - s * b.speed;
  let worst = 0;
  for (let t = .2; t < 3; t += .4) {
    const x = dx - ux * t, z = dz - uz * t, d = Math.hypot(Math.max(0, Math.abs(x * c + z * s) - (b.len - b.beam) / 2), z * c - x * s) - b.beam / 2 - 1;
    if (d < keep) worst = Math.max(worst, (1 - Math.max(0, d) / keep) * (1 - t / 4));
  }
  return worst;
}

const maps = new WeakMap<object, { ski: Ways; open: Ways }>();
/** The ways over the water for a ski, and over deep and open water. */
export function ways(s: Stood) {
  const w = s.sim.world;
  if (!maps.has(w)) maps.set(w, { ski: new Ways(w, SKI), open: new Ways(w, { wide: 9, deep: 1, tall: 3.4 }) });
  return maps.get(w)!;
}

/** Rides away flat out over deep water, from one far place to the next. It never looks at the patrol and never dodges. */
export class Plain extends Runner {
  private to: [number, number][];
  private next = 0;
  constructor(s: Stood, to: [number, number][]) { super(s); this.to = to; }
  protected think() {
    if (this.way && this.at < this.way.n - 22) return;
    const { me } = this.s.bay, [x, z] = this.to[this.next++ % this.to.length], w = ways(this.s);
    this.way = w.open.now(me.x, me.z, x, z) ?? w.ski.now(me.x, me.z, x, z); this.at = 0;
  }
}

/**
 * Knows the bay: it makes for a gap, for the flats, or for water that they cannot see, whichever it can reach before them, and swerves round their boats. In the open it rides
 * away from them.
 */
export class Clever extends Runner {
  private r: () => number;
  private goal: { x: number; z: number; kind: 'gap' | 'flats' | 'lee' | 'open' } | null = null;
  private left = 0;                            // seconds for which it stays with what it has decided
  constructor(s: Stood, seed: number) { super(s); this.r = rng(seed); }
  protected override shy(b: Boat) { return this.hunts(b) ? 13 : 3; }
  private get inside() { const g = this.goal, { me } = this.s.bay; return g?.kind === 'flats' && Math.hypot(me.x - g.x, me.z - g.z) < 60; }
  protected override aim() {
    const g = this.goal, { me } = this.s.bay;
    if (this.inside) {                         // round and round in there, not flat out, until they give up
      const a = Math.atan2(me.z - g!.z, me.x - g!.x) + .9;
      this.gas = me.speed > 14 ? 0 : .7;
      return Math.atan2(g!.z + Math.sin(a) * 26 - me.z, g!.x + Math.cos(a) * 26 - me.x);
    }
    if (g?.kind === 'open') return Math.atan2(g.z - me.z, g.x - me.x);
    return super.aim();
  }
  protected think() {
    if (this.inside) return;
    const done = this.goal?.kind !== 'open' && (!this.way || this.at > this.way.n - 12);
    if (!done && --this.left > 0 && (this.goal?.kind === 'open' || this.lead(this.way!, this.at) > 0)) return;
    this.choose();
  }
  /** By how many seconds it is ahead of all of them along a way, at the worst place. */
  private lead(w: Way, from: number) {
    let least = 1e9;
    for (let i = from + 14, d = 70; i < Math.min(w.n, from + 200); i += 6, d += 30) {
      for (const h of this.hunters) least = Math.min(least, (Math.hypot(h.b.x - w.x[i], h.b.z - w.z[i]) - 14) / h.top - d / PACE);
    }
    return least;
  }
  private choose() {
    const { me } = this.s.bay, { world } = this.s.sim, h = this.hunters, list: { x: number; z: number; kind: 'gap' | 'flats' | 'lee'; secs: number }[] = [];
    const far = (q: { x: number; z: number }) => Math.hypot(q.x - me.x, q.z - me.z);
    for (const g of GAPS) {
      if (g.key === 'port') continue;          // their boats fit through that one
      const mx = (g.a[0] + g.b[0]) / 2, mz = (g.a[1] + g.b[1]) / 2, l = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]), nx = -(g.b[1] - g.a[1]) / l, nz = (g.b[0] - g.a[0]) / l;
      const side = (me.x - mx) * nx + (me.z - mz) * nz > 0 ? -75 : 75;
      list.push({ x: mx + nx * side, z: mz + nz * side, kind: 'gap', secs: 7 });
    }
    for (const [x, z] of FLATS) list.push({ x, z, kind: 'flats', secs: 13 });
    // Water behind land, where none of them sees it now.
    for (let i = 0, n = 0; i < 70 && n < 5; i++) {
      const a = this.r() * 6.283, d = 160 + this.r() * 640, x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d;
      if (world.depth(x, z) < .5 || !world.open(x, z, 5) || h.some(q => clear(world, [], q.b.x, q.b.z, x, z))) continue;
      list.push({ x, z, kind: 'lee', secs: 9 }); n++;
    }
    let least = 1e9;
    for (const q of list.filter(q => far(q) < 1100).sort((a, b) => far(a) - far(b)).slice(0, 9)) {
      const w = ways(this.s).ski.now(me.x, me.z, q.x, q.z);
      if (!w) continue;
      const lead = this.lead(w, 0), cost = w.long / PACE + q.secs + Math.abs(wrapPi(w.heading(6) - this.course)) * 2 + (lead < 1.5 ? (1.5 - lead) * 6 : 0);
      if (cost < least) { least = cost; this.goal = q; this.way = w; this.at = 0; this.left = 4; }
    }
    // Nothing that it would reach before them: away from them, over open water.
    if (least > 45) this.flee();
  }
  private flee() {
    const { me } = this.s.bay, { world } = this.s.sim, W = world.hx - 120, H = world.hz - 120;
    let best = -1e9;
    for (let i = 0; i < 24; i++) {
      const a = this.course + i * Math.PI / 12, c = Math.cos(a), s = Math.sin(a);
      let d = 10;
      for (; d < 420; d += 12) { const x = me.x + c * d, z = me.z + s * d; if (Math.abs(x) > W || Math.abs(z) > H || world.depth(x, z) < .6 || !world.open(x, z, 6)) break; }
      const x = me.x + c * Math.min(d, 270), z = me.z + s * Math.min(d, 270);              // there in eight seconds, and how far they are from it then
      const clearOf = Math.min(300, ...this.hunters.map(h => Math.hypot(h.b.x - x, h.b.z - z) - h.top * 5));
      const v = clearOf / 100 + d / 210 - Math.abs(wrapPi(a - this.course)) * .5;
      if (v > best) { best = v; this.goal = { x: me.x + c * 2000, z: me.z + s * 2000, kind: 'open' }; }
    }
    this.way = null; this.left = 3;
  }
}

/** What became of one chase, and what it was like. */
export interface Fled {
  end: 'away' | 'caught' | 'stopped' | 'on'; how: string; secs: number;
  most: number;                                // how many of them it came to
  near: number;                                // seconds with one of them within 30 m
  grip: number;                                // how near they came to having him
  speed: number;                               // his average, mph
  dry: number;                                 // how often one of their boats was found on land,
  through: string[];                           // and where one lay in another boat: neither may ever be
  views: View[];
  words: string[];
}
/** How a boat that joins comes into his view: when, how far off, how many degrees from where he is going, and how fast it is coming at him, m/s. */
export interface View { at: number; far: number; off: number; comes: number }

/** Do these two hulls lie in each other? */
function overlap(a: Boat, b: Boat) {
  for (const [p, q] of [[a, b], [b, a]]) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), C = Math.cos(q.yaw), S = Math.sin(q.yaw), l = q.len / 2 - .3, w = q.beam / 2 - .3;
    const X = [[l, w], [l, -w], [-l, -w], [-l, w]].map(([f, r]) => [q.x + C * f - S * r - p.x, q.z + S * f + C * r - p.z]);
    for (const [ux, uz, half] of [[c, s, p.len / 2 - .3], [-s, c, p.beam / 2 - .3]]) {
      const d = X.map(([x, z]) => x * ux + z * uz);
      if (Math.min(...d) > half || Math.max(...d) < -half) return false;
    }
  }
  return true;
}
/** Everything back as it was before the last chase, and nobody tired of him any more. */
export function calm(s: Stood, pump: 'sick' | 'new' | 'old') {
  s.bay.stop();
  (s.bay.law.patrol as unknown as { rest: number }).rest = 0;
  (s.save.deeds as Record<string, unknown>).ring = { is: pump === 'sick' ? '' : pump };
  s.save.outs = {}; s.face.log.length = 0;
}
/** One chase from start to end: `hands` are what the robot does. `secs` at most, then it is called off. */
export function flee(s: Stood, hands: () => Controls, thumbs: Thumbs | null, secs = 170): Fled {
  const { bay, sim } = s, { me, law } = bay, p = law.patrol, { world, boats } = sim, big = boats.filter(b => b.len >= 20), seen = new Set<object>();
  const out: Fled = { end: 'on', how: '', secs: 0, most: 0, near: 0, grip: 0, speed: 0, dry: 0, through: [], views: [], words: [] };
  // Listens to what the patrol tells the law.
  const real = p.tick.bind(p);
  let n = 0, way = 0;
  p.tick = (dt, quiet) => {
    const w: Word[] = real(dt, quiet);
    for (const q of w) { out.words.push(`${(n * TICK).toFixed(0)} ${q.kind}`); if (q.kind === 'lost') out.how = q.how; }
    return w;
  };
  for (; n < secs / TICK && p.on; n++) {
    const c = hands();
    bay.tick(thumbs ? thumbs.put(c) : c);
    way += me.speed * TICK;
    out.most = Math.max(out.most, p.hunters.length); out.grip = Math.max(out.grip, p.grip);
    if (p.hunters.some(h => h.far < 30)) out.near += TICK;
    if (n % 6) continue;
    for (const h of p.hunters) {
      const b = h.b;
      if (world.dist(b.x, b.z) < 1.5 || world.depth(b.x, b.z) < .6) out.dry++;
      const o = boats.find(o => o !== b && Math.abs(o.x - b.x) < 40 && Math.abs(o.z - b.z) < 40 && o.len < 60 && overlap(b, o));
      if (o) out.through.push(`${o.kind}${o.track ? '' : ' at anchor'} at ${(n * TICK).toFixed(1)} s`);
      if (seen.has(b) || !clear(world, big, b.x, b.z, me.x, me.z)) continue;
      seen.add(b);
      if (h === p.hunters[0]) continue;
      const a = Math.atan2(b.z - me.z, b.x - me.x);
      out.views.push({ at: n * TICK, far: h.far, off: Math.abs(wrapPi(a - Math.atan2(me.vz, me.vx))) * 180 / Math.PI, comes: -Math.cos(b.yaw - a) * b.speed });
    }
  }
  p.tick = real;
  out.secs = n * TICK; out.speed = way / Math.max(TICK, out.secs) / MPH;
  out.end = p.on ? 'on' : law.last || 'on';
  return out;
}
/** Is that fair? It may not be on top of him when he first sees it, nor come straight at him at speed. */
export const fair = (v: View) => v.far > 100 && (v.off > 23 || v.far > 220 || v.comes < 8);
/** What the patrol has left on the water, or in the ears, now that it is over: '' if nothing. */
export function left(s: Stood) {
  const { sim, face } = s, loose = sim.boats.filter(b => b.id >= 90000), on = new Set(sim.boats.map(b => b.track));
  const wakes = sim.sea.wakes.tracks.filter(t => !on.has(t)).length;
  return [loose.length && `${loose.length} boats`, wakes && `${wakes} wakes`, sim.helms.length && `${sim.helms.length} helms`, face.playing.join(', ')].filter(Boolean).join(', ');
}
