// Trouble. Go past a patrol boat too close and too fast, and it comes after you. Linwood comes first: he knows the bay, goes to where you will be, round what he cannot
// cross, and waits at the way out. The two he calls are quicker, and only follow what they see. They are boats, not skis: steady in a chop, but they swing wide, need water
// under them and cannot fit through a gap. So the way to lose them is land between you and them, or water they cannot enter. And he learns: use the same gap too often, and
// he is lying in it with his lights off. This file steers them and keeps the score; tick() says what happened. It draws nothing and makes no sound.
import { type Ski } from '../core/craft.ts';
import { Helm } from '../core/helm.ts';
import { eye, KINDS } from '../core/traffic.ts';
import { clamp, MPH, rng, smooth, wrapPi, type Boat, type Track } from '../core/types.ts';
import { type Sea } from '../core/sea.ts';
import { type Needs, type Way, Ways } from '../core/ways.ts';
import { type World } from '../core/world.ts';

const NEEDS: Needs = { wide: 5, deep: .95, tall: 3.4 };   // what one of their boats needs: room on either side, under it and over it
const QUICK = 70 * MPH;                      // how fast the two others are, ten miles an hour short of the ski
const STOP = 6.5;                            // how quickly they lose speed, m/s a second

const NOTICE = 42, FAST = 52 * MPH;          // nearer than this and quicker than this gets him noticed,
const KNOCK = .25;                           // and so does running into one this hard
const FRESH = 14;                            // nobody has shaken them off before this, however well hidden: they have only just begun
export const TOLD = 5;                       // so many seconds to stop after he was told to, and it is only a word
const HALT = 10 * MPH;                       // as good as stopped
const MORE = [0, 7, 30];                     // when the next one joins, seconds into the chase,
const COMES = 26, SENT = 14;                 // how fast it comes, m/s, and for how long it goes to where Linwood sent it
const TRIES = 90, BEFORE = .95;              // so many places are looked at for it, most of them no farther round than this from the way he is going, radians
const REST = 60;                             // after a chase they leave him alone for so long

export const GIVE = 6;                       // out of their sight for so many seconds, and they give up,
const WAKE = 2.4;                            // though for so long they still know which way he went,
export const SHUT = 12;                      // or so many in water where none of them can come near him
const SEE = [400, 130], TIRED = [30, 95];    // how far off they make him out, metres: at first, and less and less between these seconds

const REACH = 15;                            // this near, a boat has a hand on him; from twice as far it begins to
const HAND = .22, HOLD = .06, SLOW = .4;     // how fast they get hold of him, a second: Linwood beside him, one of the others beside him, and on top of it if he is slow
const EARLY = [8, 50], LONG = 65;            // between these seconds their hold grows to its full strength; after so many it grows on, and it comes to an end
const SHY = 2.6;                             // after touching him a boat keeps off for so long before it leans on him again
const NOSE = 190;                            // nearer than this none comes round a corner at speed before he has seen it

const EVERY = .8, AHEAD = 45;                // how he goes on is guessed this many spots ahead, so many seconds apart
const ROUND = [5, 8, 11, 14, 17];            // whoever joins should look at these of them: his way from four to fourteen seconds on, also behind a gap that he is making for
const HEELS = 150;                           // so near Linwood stays right behind him; from farther off he goes to where he will be
const ROLL = 7, SOON = 14;                   // Linwood, lying before him, gets going so many seconds before he is there; and if it is longer than this he does not lie down yet

const SPOT = 130;                            // from this near he puts the lights on when he has been lying in wait,
const CREEP = 25 * MPH;                      // and whoever comes past him slower than this he can reach
const FAR = 380;                             // a boat without lights is not made out from farther away than this
const HIS = 900;                             // if there is such a gap this near, he is lying in it and not out on the bay

export type Side = 'left' | 'right' | 'ahead' | 'behind';
/**
 * `told`: a boat has put its lights on. `on`: he did not stop, now they are after him. `wait`: Linwood turns off to where he will be.
 * `spot`: Linwood was lying in this gap and has put his lights on. The rest says how it goes on and how it ends.
 */
export type Word =
  | { kind: 'told' } | { kind: 'on' } | { kind: 'more'; n: number; from: Side } | { kind: 'hit' } | { kind: 'wait' } | { kind: 'spot'; key: string }
  | { kind: 'lost'; time: number; how: 'sight' | 'far' | 'shut' } | { kind: 'caught'; time: number } | { kind: 'stopped'; time: number };

/** What is needed from the game: the player, the boats that are out there, and a way to take one of them over from whoever steers it. */
export interface Beat { me: Ski; sea: Sea; world: World; boats: Boat[]; take(b: Boat): boolean }

/** A gap as Linwood lies in it: where, and which way leads through it for whoever comes from his side. */
export interface Lair { key: string; x: number; z: number; yaw: number; tx: number; tz: number }

/** How far a spot is from a hull seen from above, below 0 inside it. */
function hull(b: Boat, x: number, z: number) {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z, half = Math.max(0, b.len - b.beam) / 2;
  return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - half), dz * c - dx * s) - b.beam / 2;
}
/** Does the line from one spot to the other go through this hull? */
function between(b: Boat, x: number, z: number, X: number, Z: number) {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z, ex = X - x, ez = Z - z;
  let from = 0, to = 1;
  for (const [p, d, half] of [[dx * c + dz * s, ex * c + ez * s, b.len / 2], [dz * c - dx * s, ez * c - ex * s, b.beam / 2]]) {
    if (Math.abs(d) < 1e-6) { if (Math.abs(p) > half) return false; continue; }
    const a = (-half - p) / d, e = (half - p) / d;
    from = Math.max(from, Math.min(a, e)); to = Math.min(to, Math.max(a, e));
  }
  return from < to;
}
/** Is there a clear view from one spot to the other? Land hides, and so does something as big as a ship. They see over shoals and docks. */
export function clear(world: World, big: Boat[], x: number, z: number, X: number, Z: number) {
  const dx = X - x, dz = Z - z, n = Math.ceil(Math.hypot(dx, dz) / 9);
  for (let i = 1, land = 0; i < n; i++) if (world.dist(x + dx * i / n, z + dz * i / n) < -1.5 && ++land > 1) return false;
  return !big.some(b => between(b, x, z, X, Z));
}

const CELL = 5, POOL = 400;                  // the squares Ways goes by; a piece of deep water with fewer of them than this is a pool in the flats
/** The bay as one of their boats knows it: how much room it has at a spot, and ways round what it cannot cross. Each square is measured once, when somebody first asks. */
export class Waters extends Ways {
  private map: World;
  private across: number; private down: number;
  private squares: Uint8Array;               // half metres of room, and one; 0: not measured yet
  private pools: Uint8Array;                 // 1: joined to the rest of the bay, 2: a pool that no boat gets into, 0: not looked at yet
  private ships: Boat[];                     // the ones that lie at the quay

  constructor(world: World, boats: Boat[]) {
    super(world, NEEDS);
    this.map = world; this.across = Math.floor(2 * world.hx / CELL); this.down = Math.floor(2 * world.hz / CELL);
    this.squares = new Uint8Array(this.across * this.down); this.pools = new Uint8Array(this.across * this.down);
    this.ships = boats.filter(b => b.len > 60 && !b.track);
  }
  override free(x: number, z: number) {
    let r = super.free(x, z);
    if (r > 0) for (const b of this.ships) r = Math.min(r, hull(b, x, z));
    return Math.max(0, r);
  }
  private square(x: number, z: number) {
    const i = clamp(Math.floor((x + this.map.hx) / CELL), 0, this.across - 1), j = clamp(Math.floor((z + this.map.hz) / CELL), 0, this.down - 1);
    return j * this.across + i;
  }
  private wide(i: number) {
    if (!this.squares[i]) {
      const x = (i % this.across + .5) * CELL - this.map.hx, z = (Math.floor(i / this.across) + .5) * CELL - this.map.hz;
      this.squares[i] = 1 + Math.round(2 * this.free(x, z));
    }
    return (this.squares[i] - 1) / 2;
  }
  /** Metres of room round a spot, as measured in the middle of its square. */
  berth(x: number, z: number) { return this.wide(this.square(x, z)); }
  /** Does one of their boats have room here? */
  fits(x: number, z: number) { const r = this.berth(x, z), w = NEEDS.wide; return r > w + 3.5 || (r > w - 3.5 && this.free(x, z) >= w); }
  /** Can one of them get here at all? There are deep pools in the middle of the flats that nobody gets into. */
  open(x: number, z: number) { const i = this.square(x, z); if (!this.fits(x, z)) return false; if (!this.pools[i]) this.flood(i); return this.pools[i] === 1; }
  private flood(from: number) {
    const list = [from], seen = new Set(list);
    let joined = false;
    for (let a = 0; a < list.length && !joined; a++) for (const d of [1, -1, this.across, -this.across]) {
      const j = list[a] + d;
      if (j < 0 || j >= this.squares.length || seen.has(j) || this.wide(j) < NEEDS.wide) continue;
      seen.add(j); list.push(j);
      if (this.pools[j] === 1 || list.length > POOL) { joined = true; break; }
    }
    for (const i of seen) this.pools[i] = joined ? 1 : 2;
  }
  /** How far a boat gets from here, straight that way: `c` and `s` are the cosine and the sine of it. */
  run(x: number, z: number, c: number, s: number, far: number) { for (let d = 6; d < far; d += 6) if (!this.fits(x + c * d, z + s * d)) return d - 6; return far; }
}

const TRY = [0, .16, -.16, .34, -.34, .56, -.56, .85, -.85, 1.25, -1.25, 1.8, -1.8, 2.6, -2.6];   // the headings it weighs up, to either side of the one it wants
const STEP = .3, STEPS = 11;                 // it looks so many steps of so many seconds ahead for whoever is in its way
const course = (m: Ski) => Math.hypot(m.vx, m.vz) > 4 ? Math.atan2(m.vz, m.vx) : m.yaw;

/** One of their boats, with somebody at the wheel. */
export class Hunter {
  readonly helm: Helm;
  readonly lin: boolean;                     // it is Linwood
  readonly top: number;                      // flat out, m/s
  sees = false;                              // it has him in view
  far = 1e9;                                 // how far off he is
  goal: [x: number, z: number];              // where it wants to be
  wait = false;                              // it will lie still once it is there,
  bow = 0;                                   // with its bow this way
  looks = false;                             // it is on its way to where it can look round a corner
  till = 0;                                  // it sticks to where it is going until then
  straight = true;                           // nothing in the way to its goal; if there is, this is the way round it, and the point of that it is passing
  way: Way | null = null;
  at = 0;
  next = 0;                                  // no new way before this
  sent = 0;                                  // seconds for which it still goes where Linwood sent it by radio, before it follows on its own
  stay = 0;                                  // it is over: seconds it still lies beside him before it goes home
  shy = 0;                                   // seconds it still keeps off him, after touching him
  fresh = true;                              // he has not had it in view yet
  near: Boat[] = [];                         // whoever is close enough to be in its way
  lies: Lair | null = null;                  // it lies in this gap,
  lit = 0; back = 0; gone = 0;               // since when with its lights on, for how long he has been going away from it, and for how long it has been getting out of there
  private free = 60;                         // how far it can run the way it is going
  private left = 0;                          // and how far it is to its goal
  private facing = false;                    // he is coming straight at it
  private arc = new Float32Array(4 * STEPS); // where a heading it weighs up would take it: x, z, and the way it points

  constructor(helm: Helm, lin: boolean, top: number) { this.helm = helm; this.lin = lin; this.top = top; this.goal = [helm.b.x, helm.b.z]; }
  get b(): Boat { return this.helm.b; }
  get track(): Track { return this.helm.track; }

  /** Settles on a heading, a few times a second: for its goal, straight or by its way, round the shallows and round everybody who is out there. */
  think(w: Waters, me: Ski) {
    const b = this.b, near = this.near, [gx, gz] = this.goal, left = this.left = Math.hypot(gx - b.x, gz - b.z) || 1;
    let x = gx, z = gz;
    this.straight = w.run(b.x, b.z, (gx - b.x) / left, (gz - b.z) / left, left) > left - 12;
    if (this.wait && left < 14) { this.helm.go = this.bow; this.free = 60; this.facing = false; return; }
    if (!this.straight && this.way) {
      this.at = this.way.nearest(b.x, b.z, this.at, this.at + 40);
      [, , x, z] = this.way.spot(this.at, b.x, b.z, 16 + b.speed * .9);
    }
    const want = Math.atan2(z - b.z, x - b.x), look = 26 + b.speed * 2.6;
    let best = -1e9;
    for (const o of TRY) {
      const a = want + o, run = w.run(b.x, b.z, Math.cos(a), Math.sin(a), look), hit = this.meets(near, me, a);
      const close = hit < look ? 2.4 * (1 - .7 * hit / look) : 0, turn = Math.abs(wrapPi(a - b.yaw)) * b.speed / this.top;
      const v = Math.min(1, run / look) * 2.2 - close - Math.abs(o) * .8 - turn * .22;
      if (v > best) { best = v; this.helm.go = a; this.free = Math.min(run < look ? run : 1e9, hit); }      // as far as it looks there is nothing: flat out
    }
    // Two boats bow to bow at full speed is nobody's idea of police work: whoever he is coming at slows down, and swings round to run along with him.
    const h = course(me), dx = b.x - me.x, dz = b.z - me.z;
    this.facing = me.speed > 12 && this.far < 260 && dx * Math.cos(h) + dz * Math.sin(h) > 0 && Math.cos(b.yaw - h) < -.5;
  }
  /** Where it would be in the next seconds if it turned to this heading now: it cannot turn on the spot, and the faster it is the wider it swings. */
  private swing(a: number, v: number) {
    const b = this.b, turn = .9 * STEP * Math.min(1.1, this.helm.side / Math.max(5, b.speed)), P = this.arc;
    let { x, z, yaw } = b;
    for (let i = 0; i < STEPS; i++) {
      yaw += clamp(wrapPi(a - yaw), -turn, turn);
      const c = P[4 * i + 2] = Math.cos(yaw), s = P[4 * i + 3] = Math.sin(yaw);
      P[4 * i] = x += c * v * STEP; P[4 * i + 1] = z += s * v * STEP;
    }
  }
  /** How far it gets on that heading before it is on top of somebody, if all of them go on as they do now. */
  private meets(near: Boat[], me: Ski, a: number) {
    const b = this.b, v = Math.max(8, b.speed), P = this.arc;
    let least = 1e9;
    this.swing(a, v);
    const other = (ox: number, oz: number, yaw: number, speed: number, half: number, keep: number) => {
      const oc = Math.cos(yaw), os = Math.sin(yaw);
      // How far apart the two are then: this hull as three spots, the other one as a line.
      const gap = (x: number, z: number, c: number, s: number, t: number) => {
        let d = 1e9;
        for (const e of [-3.5, 0, 3.5]) {
          const dx = x + c * e - ox - oc * speed * t, dz = z + s * e - oz - os * speed * t;
          d = Math.min(d, Math.hypot(Math.max(0, Math.abs(dx * oc + dz * os) - half), dz * oc - dx * os));
        }
        return d;
      };
      const now = gap(b.x, b.z, Math.cos(b.yaw), Math.sin(b.yaw), 0);
      for (let i = 0; i < STEPS && v * STEP * (i + 1) < least; i++) {
        const d = gap(P[4 * i], P[4 * i + 1], P[4 * i + 2], P[4 * i + 3], STEP * (i + 1));
        if (d < keep && d < now - .1) { least = v * STEP * (i + 1); return; }
      }
    };
    for (const o of near) other(o.x, o.z, o.yaw, o.speed, Math.max(0, o.len - o.beam) / 2, o.beam / 2 + 4);
    // He is not to be run over either: it only comes at him gently, or runs beside him.
    if (this.far < 90 && Math.hypot(Math.cos(a) * v - me.vx, Math.sin(a) * v - me.vz) > 9) other(me.x, me.z, course(me), me.speed, 1, 3);
    return least;
  }

  tick(dt: number, sea: Sea, world: World, me: Ski) {
    const b = this.b, off = Math.max(0, Math.cos(wrapPi(this.helm.go - b.yaw)));
    // Slower for a sharp turn, for a shore ahead, and when it is about to run him over: it wants him, not a wreck.
    let v = Math.min(this.top, Math.sqrt(Math.max(4, 1.5 * STOP * (this.free - 9))), 7 + (this.top - 7) * off * off);
    if (this.wait) v = Math.min(v, Math.sqrt(Math.max(0, .8 * STOP * (this.left - 8))));
    if (this.sees && this.far < 26) v = Math.min(v, me.speed + 2 + Math.max(0, this.far - 9) * .55);
    if (this.facing) v = Math.min(v, 8);
    // Round the next corner is where he is, and he does not know yet that it is there: it comes out slowly, or when he is past.
    if (this.fresh && this.far < NOSE) v = Math.min(v, 5);
    this.helm.want = v;
    this.move(dt, sea, world);
  }
  /** Moves it on. Two hulls never go through each other: this one is pushed off to the side, and loses its speed the more squarely it runs into the other. */
  move(dt: number, sea: Sea, world: World) {
    const b = this.b, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    this.helm.tick(dt, sea, world);
    if (this.lies) return;
    for (const o of this.near) {
      if (Math.abs(o.x - b.x) > 8 + o.len / 2 || Math.abs(o.z - b.z) > 8 + o.len / 2) continue;
      const oc = Math.cos(o.yaw), os = Math.sin(o.yaw), half = Math.max(0, o.len - o.beam) / 2;
      for (const e of [-3.5, 0, 3.5]) {
        const x = b.x + c * e - o.x, z = b.z + s * e - o.z, u = clamp(x * oc + z * os, -half, half), nx = x - oc * u, nz = z - os * u;
        const d = Math.hypot(nx, nz) || 1, over = 1.8 + o.beam / 2 - d;
        if (over <= 0) continue;
        const X = b.x + nx / d * over * .5, Z = b.z + nz / d * over * .5;
        if (world.dist(X, Z) > 2 && world.depth(X, Z) > NEEDS.deep) { b.x = X; b.z = Z; }
        b.speed *= 1 - .1 * Math.max(0, -(c * nx + s * nz) / d);
      }
    }
  }
  /** Out of the gap it lay in, back to where it came from, until it has room to go where it likes. */
  leave(dt: number, w: Waters) {
    const l = this.lies!, b = this.b;
    this.helm.go = Math.atan2(-l.tz, -l.tx); this.helm.want = 8; this.gone += dt;
    if (this.gone > 6 || (this.gone > .5 && w.fits(b.x, b.z))) this.lies = null;
  }

  /** Away from him, by whichever way has the most water. */
  home(w: Waters, me: Ski) {
    const b = this.b, near = this.near, want = Math.atan2(b.z - me.z, b.x - me.x);
    let best = -1e9;
    this.sees = this.facing = this.wait = false;
    for (let i = 0; i < 16; i++) {
      const a = want + i * Math.PI / 8, run = Math.min(w.run(b.x, b.z, Math.cos(a), Math.sin(a), 80), this.meets(near, me, a));
      const v = run / 80 + .5 * Math.cos(a - want) + .3 * Math.cos(a - b.yaw);
      if (v > best) { best = v; this.helm.go = a; this.free = run; }
    }
  }
}

export class Patrol {
  on = false;
  time = 0;                                  // how long this chase has lasted
  grip = 0;                                  // how near they are to having him, 0 to 1
  /** He has just been told, and may still stop. */
  may = false;
  /** What will end it if nothing changes, and in how many seconds: '' if nothing will. */
  ends: { how: '' | 'sight' | 'far' | 'shut'; left: number } = { how: '', left: 0 };
  /** What Linwood's boat does now, m/s: it goes by the pump that is in it. */
  pump = 62 * MPH;
  /** The gaps in which Linwood has learned to lie in wait for him. */
  knows: () => Lair[] = () => [];
  /** How that goes: nobody lies anywhere (''), he lies there with his lights off, or with his lights on; then Forty is past him, or has turned back in time. */
  trap: '' | 'dark' | 'lit' | 'past' | 'back' = '';
  readonly hunters: Hunter[] = [];
  /** How many of them it came to, this time or the last. */
  count = 0;
  /** Linwood's boat, also while it is on its way home, but not while he lies in wait. */
  get grey() { return this.hunters.find(q => q.lin) ?? this.going.find(q => q.lin) ?? null; }
  /** They have had enough of him for now. */
  get rests() { return this.rest > 0; }
  private g: Beat;
  private going: Hunter[] = [];              // on their way home
  private lair: Hunter | null = null;        // Linwood, lying in a gap with his lights off
  private water: Waters | null = null;
  private big: Boat[] = [];                  // whatever is big enough to hide behind
  private asks: Hunter | null = null;        // who is looking for a way now
  private alone = false;
  private pace = 0;                          // how fast he has been going lately: one knock does not make him slow
  private cool = 0; private shut = 0;        // for how long none of them has seen him, and for how long he has been where they cannot come
  private safe = false; private closed = false;         // where he is now none of them can be, and they cannot even come near it
  private seen = { x: 0, z: 0, vx: 0, vz: 0, at: 0 };   // where he was when one of them last had him in view
  private path: number[] = []; private from = 0;        // and how he will have gone on from there: x, z
  private n = 0;
  private r = rng(4242);
  private rest = 0;
  private words: Word[] = [];
  private off = false;                       // Linwood has said this time that he goes to wait for him
  private sore = 0;                          // one blow is told once, not for every tick it lasts

  constructor(g: Beat) { this.g = g; }
  private get waters() { return this.water ??= new Waters(this.g.world, this.g.boats); }

  /** Once a tick. `quiet` while something else is going on, a race for one: nobody starts a chase then. */
  tick(dt: number, quiet = false): Word[] {
    this.n++;
    this.leave(dt);
    if (this.n % 60 === 7) { this.look(); this.greys(); }
    if (this.lair) this.lurk(dt, quiet);
    if (this.on) this.chase(dt);
    else { this.rest = Math.max(0, this.rest - dt); if (!quiet && !this.rest && this.n % 6 === 0) this.watch(); }
    const out = this.words; this.words = [];
    return out;
  }

  /** Has one of them seen something it does not like? */
  private watch() {
    const { me, boats } = this.g;
    for (const b of boats) {
      if (b.kind !== 'patrol' || !b.track || b.empty || b.dark) continue;
      const d = this.dist(b);
      if ((d < NOTICE && me.speed > FAST) || (d < 9 && me.hits.some(h => h.kind === 'boat' && h.force > KNOCK))) { this.start({ boat: b }); return; }
    }
  }
  private dist(b: { x: number; z: number }) { return Math.hypot(b.x - this.g.me.x, b.z - this.g.me.z); }
  /** What there is to hide behind. */
  private look() { this.big = this.g.boats.filter(b => b.len >= 20); }

  /**
   * Linwood's is the grey boat. Of those that go about the bay by themselves it is always the one nearest to Forty, so that it is Linwood he meets. Which one that is changes only
   * while he sees neither of the two. While Linwood's boat is somewhere else, after him, in the story or in a gap, none of them is grey.
   */
  private greys() {
    const { boats } = this.g, home = new Set(this.going.map(q => q.b));
    let old: Boat | null = null, best: Boat | null = null, elsewhere = !!this.grey || !!this.lair || this.knows().some(l => this.dist(l) < HIS);
    for (const b of boats) {
      // The traffic makes other boats out of its boats where nobody looks: they do not stay grey.
      if (b.kind !== 'patrol') { if (b.paint === 'grey' && b.id < 90000) delete b.paint; continue; }
      const about = b.id < 90000 && !!b.track && !b.law && !home.has(b);       // the numbers from 90000 on are boats that somebody steers (helm.ts)
      if (b.paint === 'grey') { if (about) old = b; else elsewhere = true; }
      if (about && !b.empty && !b.dark && (!best || this.dist(b) < this.dist(best))) best = b;
    }
    const want = elsewhere ? null : best;
    if (old === want || (old && this.eyed(old, 500)) || (want && this.eyed(want, 500))) return;
    if (old) delete old.paint;
    if (want) want.paint = 'grey';
  }

  // ---- how it begins ----
  /**
   * The chase begins: with this boat, with one that comes from this spot, or with one from somewhere near. It is Linwood who comes, unless he lies in a gap and waits, or the boat
   * that Forty went past is somebody else's: then he is the next. `alone`: he calls nobody.
   */
  start(o: { boat?: Boat; from?: { x: number; z: number; yaw?: number }; alone?: boolean } = {}) {
    if (this.on) return;
    const { me } = this.g, other = !!o.boat && o.boat.paint !== 'grey';
    if (!o.from && !o.alone && (!o.boat || other) && !this.lair) this.sneak();
    this.begin(!!o.boat || me.speed > HALT, !!o.alone);
    const lin = !this.lair && !other;
    if (o.boat && this.g.take(o.boat)) this.hire(o.boat, lin);
    else if (o.from) this.put([o.from.x, o.from.z, o.from.yaw ?? Math.atan2(me.z - o.from.z, me.x - o.from.x)], true);
    else if (!lin || !this.again()) { const s = this.spot(150, 290, .55, 1.9) ?? this.spot(90, 330, 1.2, Math.PI); if (s) this.put(s, lin); }
    this.words.push({ kind: 'told' });
  }
  private begin(may: boolean, alone: boolean) {
    const { me } = this.g;
    this.look();
    this.on = true; this.time = this.grip = this.cool = this.shut = this.count = 0; this.safe = this.closed = this.off = false;
    this.may = may; this.alone = alone; this.pace = me.speed;
    if (this.trap !== 'dark') this.trap = '';
    this.seen = { x: me.x, z: me.z, vx: me.vx, vz: me.vz, at: 0 }; this.guess();
  }
  /** Linwood is still about from the last time: he turns round. */
  private again() {
    const i = this.going.findIndex(q => q.lin && !q.lies && this.dist(q.b) < 400);
    if (i < 0) return false;
    this.hire(this.going.splice(i, 1)[0].b, true);
    return true;
  }
  /** All of it stops at once: a race begins, or he is put somewhere else. */
  end() {
    for (const q of [...this.hunters, ...this.going]) this.drop(q);
    if (this.lair) this.drop(this.lair);
    this.lair = null; this.trap = '';
    this.hunters.length = this.going.length = 0;
    this.stopped(); this.words = [];
  }
  private stopped() {
    this.on = this.may = false; this.grip = this.cool = this.shut = 0; this.ends = { how: '', left: 0 }; this.asks = null; this.rest = REST;
  }

  // ---- Linwood lies in a gap ----
  /** He knows a gap near here that Forty likes: he is lying in it already when the others begin. */
  private sneak() {
    const l = this.knows().filter(q => this.dist(q) > 220 && this.dist(q) < HIS).sort((a, b) => this.dist(a) - this.dist(b))[0];
    if (l) this.lie(l);
  }
  /** Linwood lies here with his lights off. False if that cannot be, because Forty would see him come there, or sees him somewhere else now. */
  lie(l: Lair) {
    const { boats, sea } = this.g, home = this.going.findIndex(q => q.lin), about = boats.find(b => b.paint === 'grey');
    if (this.lair || this.hunters.some(q => q.lin) || this.eyed(l, FAR) || (about && this.eyed(about, 500))) return false;
    if (home >= 0) this.drop(this.going.splice(home, 1)[0]);
    else if (about) { if (about.id >= 90000) return false; delete about.paint; }                 // the story has his boat
    const h = new Helm('patrol', l.x, l.z, l.yaw), q = new Hunter(h, true, this.pump);
    h.b.paint = 'grey'; h.b.dark = true; q.lies = l; q.far = this.dist(l);
    boats.push(h.b); sea.wakes.tracks.push(h.track);
    this.lair = q; this.trap = 'dark';
    return true;
  }
  /** He has lain there for nothing and goes home. */
  rise() {
    const q = this.lair;
    if (!q) return;
    this.lair = null; this.trap = '';
    if (!this.eyed(q.b, FAR)) { this.drop(q); return; }
    q.b.dark = false; q.gone = .01; this.going.push(q);
  }
  /** He lies still until Forty is near and can see him. Then the lights come on, and it has begun. */
  private lurk(dt: number, quiet: boolean) {
    const { me, sea, world } = this.g, q = this.lair!, b = q.b;
    q.far = this.dist(b); q.helm.want = 0;
    q.move(dt, sea, world);
    if (q.far > SPOT || this.n % 4 || (quiet && !this.on) || !clear(world, this.big, b.x, b.z, me.x, me.z)) return;
    if (!this.on) this.begin(true, false);
    this.lair = null; this.trap = 'lit'; b.dark = false; b.law = true; q.lit = this.time;
    this.hunters.push(q); this.count = this.hunters.length;
    this.words.push({ kind: 'spot', key: q.lies!.key });
  }
  /** With his lights on he leaves Forty the choice, and the five metres beside him. He gets going once Forty is past him or has turned round. */
  private hold(q: Hunter, dt: number) {
    const l = q.lies!, { me } = this.g, dx = me.x - q.b.x, dz = me.z - q.b.z;
    if (q.gone) { q.leave(dt, this.waters); return; }
    q.helm.want = 0;
    q.back = q.far > 35 && (dx * me.vx + dz * me.vz) / q.far > 4 ? q.back + dt : 0;
    if (dx * l.tx + dz * l.tz > 4) { this.trap = 'past'; this.alone = true; q.gone = dt; }
    else if (q.back > .8 || this.time - q.lit > 14) { this.trap = 'back'; q.gone = dt; }
  }

  // ---- the chase ----
  private chase(dt: number) {
    const { me, sea, world } = this.g, h = this.hunters, n = this.n;
    this.time += dt;
    if (n % 12 === 0) { this.shelter(); this.gaze(); }
    h.forEach((q, i) => {
      q.far = this.dist(q.b); q.sent -= dt; q.shy -= dt;
      if (q.lies) { this.hold(q, dt); q.move(dt, sea, world); return; }
      if ((n + i * 4) % 12 === 0) { q.near = this.near(q); this.plan(q); q.think(this.waters, me); }
      q.tick(dt, sea, world, me);
    });
    this.ways();
    if (n % 30 === 0 && !this.alone && h.length < MORE.length && this.time > MORE[h.length]) this.more();
    // He is not among those who come: he said so.
    if (this.lair && !this.off && this.time > TOLD + 4) { this.off = true; this.words.push({ kind: 'wait' }); }
    this.score(dt);
  }
  /** How far off they still make him out: less the longer it has gone on. */
  private get sight() { return SEE[0] + (SEE[1] - SEE[0]) * smooth(TIRED[0], TIRED[1], this.time); }
  /** Who of them has him in view; and where that says he is going. They have a radio: what one of them sees, all of them know. */
  private gaze() {
    const { me, world } = this.g;
    for (const q of this.hunters) {
      const open = (q.far < this.sight || q.fresh) && clear(world, this.big, q.b.x, q.b.z, me.x, me.z);
      q.sees = q.far < 28 || (open && q.far < this.sight);
      if (open) q.fresh = false;
    }
    // Which way he turned as he went out of their sight they still know: his wake shows it.
    if (!this.hunters.some(q => q.sees) && this.cool > WAKE) return;
    const s = this.seen, k = this.time - s.at > 1 ? 1 : .22;
    s.x = me.x; s.z = me.z; s.vx += (me.vx - s.vx) * k; s.vz += (me.vz - s.vz) * k; s.at = this.time;
    if (this.n % 24 === 0) this.guess();
  }
  /** Where he will be if he goes on like this. He keeps to the water, as anybody would: at every spot the smallest turn that leaves him some. */
  private guess() {
    const { me, world } = this.g, { vx, vz } = this.seen, v = Math.max(12, Math.hypot(me.vx, me.vz)), turn = me.vyaw < 0 ? -1 : 1, P = this.path;
    const wet = (x: number, z: number, a: number) => {
      for (let d = 8; d < v * 2; d += 8) { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (world.depth(X, Z) < .35 || !world.open(X, Z, 2.2)) return false; }
      return true;
    };
    let x = me.x, z = me.z, a = Math.hypot(vx, vz) > 4 ? Math.atan2(vz, vx) : me.yaw;
    P.length = 0; this.from = this.time;
    for (let i = 0; i < AHEAD; i++) {
      const o = [0, .12, -.12, .25, -.25, .45, -.45, .7, -.7, 1, -1, 1.4, -1.4, 2, -2, 2.8].find(q => wet(x, z, a + q * turn));
      if (o === undefined) break;
      a += o * turn; x += Math.cos(a) * v * EVERY; z += Math.sin(a) * v * EVERY;
      P.push(x, z);
    }
  }
  /** Is he where none of them can be, on the flats or inside the docks, and far enough in that none of them can come near him either? */
  private shelter() {
    const { x, z } = this.g.me, { hx, hz } = this.g.world, w = this.waters;
    this.safe = Math.abs(x) < hx - 90 && Math.abs(z) < hz - 90 && !w.open(x, z);          // the edge of the map keeps nobody safe
    this.closed = this.safe;
    for (const [r, n] of [[7, 6], [13, 10]]) for (let k = 0; k < n && this.closed; k++) {
      if (w.open(x + Math.cos(k * 2 * Math.PI / n) * r, z + Math.sin(k * 2 * Math.PI / n) * r)) this.closed = false;
    }
  }
  /** The boats this one has to keep clear of. */
  private near(q: Hunter) {
    const b = q.b;
    return this.g.boats.filter(o => o !== b && Math.abs(o.x - b.x) < 110 + o.len / 2 && Math.abs(o.z - b.z) < 110 + o.len / 2 && hull(o, b.x, b.z) < 110);
  }

  /** Where this one should be. */
  private plan(q: Hunter) {
    const { me } = this.g, age = this.time - this.seen.at, waited = q.wait, sees = this.hunters.some(e => e.sees);
    q.wait = false; if (sees) q.looks = false;
    const till = q.till; q.till = 0;
    if (this.safe && age < 1.5 && q.far < 260 && this.edge(q, waited)) { q.wait = true; q.sent = 0; q.bow = Math.atan2(me.z - q.b.z, me.x - q.b.x); return; }
    if (q.sees && q.far < 45) {
      // Beside him, a little ahead, and leaning on him.
      const h = course(me), c = Math.cos(h), s = Math.sin(h), side = (q.b.z - me.z) * c - (q.b.x - me.x) * s < 0 ? -1 : 1, on = Math.min(28, me.speed * .9);
      const off = q.shy > 0 ? 8 : 3.4;
      q.goal = [me.x + c * on - s * side * off, me.z + s * on + c * side * off];
      q.sent = 0;
    } else if (this.cool > .3 && this.lookout(q)) return;
    // Linwood stays on his heels, cutting the corners, as long as he is near or the only one who has him in view. Then he leaves him to the others, and goes to where he will be.
    else if (q.lin && q.sees && (q.far < HEELS || !this.hunters.some(e => e !== q && e.sees))) this.lead(q);
    else if (q.lin || q.sent > 0) { q.till = till; this.ahead(q, waited); }
    else if (age < 1.5) { const t = Math.min(2.5, q.far / q.top * .7); q.goal = [this.seen.x + this.seen.vx * t, this.seen.z + this.seen.vz * t]; }
    else {
      const i = Math.min(this.path.length / 2 - 1, Math.round((this.time - this.from) / EVERY));
      q.goal = i < 0 ? [this.seen.x, this.seen.z] : [this.path[2 * i], this.path[2 * i + 1]];
    }
  }
  /** After him, but not to where he is: to the farthest spot on his way, up to six seconds on, that has water for a boat. */
  private lead(q: Hunter) {
    const P = this.path, w = this.waters, first = Math.max(0, Math.round((this.time - this.from) / EVERY)), n = Math.min(P.length / 2 - 1, first + Math.round(Math.min(6, q.far / q.top) / EVERY));
    q.goal = [this.seen.x, this.seen.z];
    for (let i = first; i <= n; i++) if (w.open(P[2 * i], P[2 * i + 1])) q.goal = [P[2 * i], P[2 * i + 1]];
  }
  /** He is where they cannot follow him: they go as near as they can, each to a place of its own, and lie there with their bows on him. False if there is no such place. */
  private edge(q: Hunter, waited: boolean) {
    const { me } = this.g, w = this.waters, a = Math.atan2(q.b.z - me.z, q.b.x - me.x), now = this.dist({ x: q.goal[0], z: q.goal[1] });
    for (let d = 12; d < 150; d += 8) for (const o of [0, .4, -.4, .8, -.8]) {
      const x = me.x + Math.cos(a + o) * d, z = me.z + Math.sin(a + o) * d;
      if (waited && now < d + 16) return true;                                   // where it lies is as good
      if (!w.open(x, z) || this.hunters.some(e => e !== q && Math.hypot(e.goal[0] - x, e.goal[1] - z) < 22)) continue;
      q.goal = [x, z];
      return true;
    }
    return false;
  }
  /**
   * Nobody has him in view. This one goes, straight and in a few seconds, to where it looks into as much as it can of the water that he may be in by then, and that no other of
   * them is on its way to look into: so they come round an island from both sides. False if there is no such place near by.
   */
  private lookout(q: Hunter) {
    const { me, world } = this.g, b = q.b, w = this.waters, s = this.seen, v = Math.max(14, Math.hypot(s.vx, s.vz)), age = this.time - s.at;
    const go = Math.hypot(s.vx, s.vz) > 4 ? Math.atan2(s.vz, s.vx) : me.yaw, spots: [x: number, z: number, much: number][] = [];
    let all = 0;
    for (const [o, much] of [[0, 3], [.6, 2], [-.6, 2], [1.3, 1], [-1.3, 1]]) for (const t of [1.5, 4]) {
      const x = s.x + Math.cos(go + o) * v * (age + t), z = s.z + Math.sin(go + o) * v * (age + t);
      if (world.depth(x, z) < .3 || this.hunters.some(e => e !== q && !e.lies && clear(world, this.big, e.goal[0], e.goal[1], x, z))) continue;
      spots.push([x, z, much]); all += much;
    }
    if (!all) return false;
    const to = Math.atan2(s.z - b.z, s.x - b.x);
    let best = .1, goal: [number, number] | null = null;
    const worth = (x: number, z: number) => {
      let sees = 0;
      for (const e of spots) if (clear(world, this.big, x, z, e[0], e[1])) sees += e[2];
      const d = Math.hypot(x - b.x, z - b.z);
      return sees / all - d / (q.top * 9) - (d > 20 ? .06 * Math.abs(wrapPi(Math.atan2(z - b.z, x - b.x) - b.yaw)) : 0);
    };
    if (q.looks) { const k = worth(...q.goal) + .15; if (k > best) { best = k; goal = q.goal; } }
    for (const o of [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2]) {
      const c = Math.cos(to + o), k = Math.sin(to + o), run = w.run(b.x, b.z, c, k, 190);
      for (const d of [60, 120, 190]) {
        if (run < d - 6) break;
        const v = worth(b.x + c * d, b.z + k * d);
        if (v > best) { best = v; goal = [b.x + c * d, b.z + k * d]; }
      }
    }
    if (goal) q.goal = goal;
    return q.looks = !!goal;
  }
  /**
   * Linwood goes to the first spot on his way where he can be before him, round the shoals if need be. If there is none, he keeps up with him as well as he can.
   * Once he is before him he lets him come, lying still, and gets going in time to run along beside him. What he has decided he sticks to for a second or two.
   */
  private ahead(q: Hunter, waited: boolean) {
    if (this.time < q.till) { q.wait = waited; return; }
    q.till = this.time + (q.lin ? 1 : 1.8);
    const P = this.path, w = this.waters, gone = this.time - this.from, soon = (i: number) => (i + 1) * EVERY - gone;
    const along = (i: number) => { const j = Math.max(1, i); return Math.atan2(P[2 * j + 1] - P[2 * j - 1], P[2 * j] - P[2 * j - 2]); };
    let last = -1, mine = -1, near = 60;
    for (let i = 0; i < P.length / 2 && soon(i) < SOON; i++) {
      const d = Math.hypot(P[2 * i] - q.b.x, P[2 * i + 1] - q.b.z);
      if (d < near && soon(i) > .8) { near = d; mine = i; }
    }
    // Not if that would be only because he turns right round: nobody counts on that.
    if (mine > 0 && Math.cos(along(mine) - along(1)) > -.2) {
      const wait = soon(mine) > ROLL, i = Math.min(P.length / 2 - 1, wait ? mine : mine + 3);
      if (w.open(P[2 * i], P[2 * i + 1])) { q.goal = [P[2 * i], P[2 * i + 1]]; q.wait = wait; q.bow = along(i); return; }
    }
    for (let i = 0; i < P.length / 2; i++) {
      const x = P[2 * i], z = P[2 * i + 1];
      if (soon(i) < 0 || !w.open(x, z)) continue;
      if (last < 0 || soon(i) < SOON) last = i;
      if (this.takes(q, x, z) > soon(i)) continue;
      q.goal = [x, z];
      if (q.lin && !this.off && !this.may && soon(i) > 9 && q.far > 60) { this.off = true; this.words.push({ kind: 'wait' }); }
      return;
    }
    q.goal = last < 0 ? [this.seen.x, this.seen.z] : [P[2 * last], P[2 * last + 1]];
    if (last > 0) { q.wait = true; q.bow = along(last); }
  }
  /** Seconds until this one could be there: the turn, the way, and getting up to speed. */
  private takes(q: Hunter, x: number, z: number) {
    const b = q.b, dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1, y = q.way, straight = this.waters.run(b.x, b.z, dx / d, dz / d, d) > d - 12;
    const known = y && Math.hypot(y.x[y.n - 1] - x, y.z[y.n - 1] - z) < 60;
    const round = straight ? d : known ? Math.max(d, y.long * (1 - q.at / y.n)) : d * 1.4;
    return round / q.top + Math.abs(wrapPi(Math.atan2(dz, dx) - b.yaw)) * .8 + (q.top - b.speed) * .1;
  }
  /** Finds ways round for those who need one, one after the other, a little in every tick. */
  private ways() {
    const w = this.waters, q = this.asks;
    if (q) {
      const r = w.work(400);
      if (r === null) return;
      this.asks = null; q.next = this.time + (r ? .8 : 3); q.way = r || null; q.at = r ? r.nearest(q.b.x, q.b.z) : 0;
      return;
    }
    const stale = (e: Hunter) => !e.way || Math.hypot(e.way.x[e.way.n - 1] - e.goal[0], e.way.z[e.way.n - 1] - e.goal[1]) > 40;
    const e = this.hunters.filter(k => !k.lies && !k.straight && k.next < this.time && stale(k)).sort((a, k) => a.next - k.next)[0];
    if (e) { this.asks = e; w.find(e.b.x, e.b.z, e.goal[0], e.goal[1]); }
  }

  /** Who is near, whether he is in their hands, and whether he has lost them. */
  private score(dt: number) {
    const { me } = this.g, h = this.hunters, near = h.reduce((a, q) => Math.min(a, q.far), 1e9);
    // Told to stop. Letting go of the throttle is enough: a ski needs its time to come to rest.
    if (this.may) {
      const gives = me.throttle < .12 || me.brake > .2;
      if (gives && me.speed < HALT && this.time > .8) { this.over({ kind: 'stopped', time: this.time }, 2.5); return; }
      if (this.time > TOLD && !(gives && this.time < TOLD + 14)) this.may = false;
      if (!this.may) this.words.push({ kind: 'on' });
    }
    // A hand on him: Linwood's holds, the others only help. It closes fast on whoever is slow, and hardly at all in the first seconds on whoever is quick.
    this.pace += (me.speed - this.pace) * Math.min(1, dt * (me.speed > this.pace ? 2 : .55));
    const slow = 1 - smooth(5, 17, this.pace), full = smooth(EARLY[0], EARLY[1], this.time) + Math.max(0, this.time - LONG) / 60;
    let hold = 0;
    for (const q of h) hold += (q.lin ? HAND : HOLD) * (1 - smooth(REACH * .8, REACH * 2, q.far)) * full;
    if (near < REACH || (near < REACH * 1.8 && slow > .9)) hold += SLOW * slow;
    if (h.some(q => q.lies && !q.gone && q.far < 10) && me.speed < CREEP) hold += 1.1;
    if (this.closed) hold = 0;
    this.grip = this.may ? 0 : clamp(this.grip + (hold > .01 ? hold : -.2) * dt, 0, 1);
    this.sore = Math.max(0, this.sore - dt);
    const blow = this.sore || near > 12 ? undefined : me.hits.find(e => e.kind === 'boat');
    if (blow) {
      this.sore = 1.1; this.words.push({ kind: 'hit' });
      for (const q of h) if (q.far < 9) q.shy = SHY;
      if (!this.may) this.grip = Math.min(1, this.grip + (.05 + .1 * blow.force) * full);
    }
    if (this.grip >= 1) { this.over({ kind: 'caught', time: this.time }, 3.5); return; }

    const sees = h.some(q => q.sees), late = this.time > TOLD;
    this.cool = this.time > FRESH && !sees ? this.cool + dt : Math.max(0, this.cool - dt * 3);
    // At the edge of the flats the count stands still: it goes on as soon as he is far enough in again.
    this.shut = late && this.closed ? this.shut + dt : late && this.safe ? this.shut : Math.max(0, this.shut - dt * 2);
    const how = near > this.sight ? 'far' : 'sight';
    this.ends = this.cool > .4 && GIVE - this.cool < SHUT - this.shut ? { how, left: GIVE - this.cool }
      : this.shut > .4 ? { how: 'shut', left: SHUT - this.shut } : { how: '', left: 0 };
    if (this.cool > GIVE || this.shut > SHUT) this.over({ kind: 'lost', time: this.time, how: this.cool > GIVE ? how : 'shut' }, 0);
  }
  /** It is over, and they turn for home; after `stay` seconds beside him, if they have something to say to him. */
  private over(w: Word, stay: number) {
    for (const q of this.hunters) { q.stay = stay; q.b.law = stay > 0; q.way = null; if (q.lies && !q.gone) q.gone = .01; this.going.push(q); }
    this.hunters.length = 0;
    if (this.lair) this.rise();
    this.stopped(); this.words.push(w);
  }
  /** On their way home. They are taken off the water once nobody can see it. */
  private leave(dt: number) {
    const { me, sea, world } = this.g;
    for (let i = this.going.length - 1; i >= 0; i--) {
      const q = this.going[i], b = q.b, d = q.far = this.dist(b);
      if (q.stay > 0) { q.stay -= dt; q.helm.want = 0; if (q.stay <= 0) b.law = false; }
      else if (q.lies) q.leave(dt, this.waters);
      else if ((this.n + i * 4) % 20 === 0) { q.near = this.near(q); q.home(this.waters, me); q.helm.want = 13; }
      q.move(dt, sea, world);
      if (this.n % 20 === 0 && (d > 900 || (d > 120 && !this.shown(b.x, b.z)))) { this.drop(q); this.going.splice(i, 1); }
    }
  }
  private drop(q: Hunter) {
    const { boats, sea } = this.g, T = sea.wakes.tracks, b = boats.indexOf(q.b), k = T.indexOf(q.track);
    if (b >= 0) boats.splice(b, 1);
    if (k >= 0) T.splice(k, 1);
  }

  // ---- where they come from ----
  /** Would he see a boat come or go at this spot? Not behind land, and not outside the picture. */
  private shown(x: number, z: number) {
    const { me, world } = this.g, ex = eye.on ? eye.x : me.x, ez = eye.on ? eye.z : me.z, d = Math.hypot(x - ex, z - ez);
    if (d < 60) return true;
    if (Math.abs(wrapPi(Math.atan2(z - ez, x - ex) - (eye.on ? eye.yaw : me.yaw))) > (eye.on ? eye.half : .5) + .1 + 8 / d) return false;
    return clear(world, this.big, ex, ez, x, z);
  }
  /** Would he notice something there? Not from farther away than this. */
  private eyed(s: { x: number; z: number }, far: number) { return this.dist(s) < far && this.shown(s.x, s.z); }
  /** Which side of him that is. */
  private side(x: number, z: number): Side {
    const { me } = this.g, a = wrapPi(Math.atan2(z - me.z, x - me.x) - course(me));
    return Math.abs(a) < .5 ? 'ahead' : Math.abs(a) > 2.5 ? 'behind' : a < 0 ? 'left' : 'right';
  }
  /** One more of them: a patrol boat that is out there anyway if there is one, or else one from where he cannot see it start. If Linwood is not among them yet, it is he. */
  private more() {
    const { boats } = this.g, n = this.hunters.length + 1, lin = !this.lair && !this.hunters.some(q => q.lin);
    const out = boats.find(o => {
      const d = this.dist(o);
      return o.kind === 'patrol' && !!o.track && !o.law && !o.empty && !o.dark && (o.paint === 'grey') === lin && d > 130 && d < 380 && this.side(o.x, o.z) !== 'ahead';
    });
    if (out && this.g.take(out)) this.hire(out, lin);
    else if (!lin || !this.again()) { const s = this.spot(220, 520, .35, 2.1) ?? this.spot(220, 420, 2.1, Math.PI); if (!s) return; this.put(s, lin); }
    const q = this.hunters[n - 1];
    q.sent = SENT;
    this.words.push({ kind: 'more', n, from: this.side(q.b.x, q.b.z) });
  }
  private hire(b: Boat, lin: boolean) {
    const q = new Hunter(new Helm('patrol', b.x, b.z, b.yaw, b.speed, b), lin, lin ? this.pump : QUICK);
    if (lin && this.pump > QUICK) q.helm.push = 6;                      // a new ring bites from the first turn of the pump
    b.law = true; q.far = this.dist(b);
    this.hunters.push(q); this.count = this.hunters.length;
    return q;
  }
  private put(s: [x: number, z: number, yaw: number], lin: boolean) {
    const h = new Helm('patrol', s[0], s[1], s[2], lin ? 18 : COMES);
    this.g.boats.push(h.b); this.g.sea.wakes.tracks.push(h.track);
    if (lin) h.b.paint = 'grey';
    return this.hire(h.b, lin);
  }
  /** Water near him that none of them looks into now: where he could slip away in the next ten seconds. */
  private holes() {
    const { me, world } = this.g, go = course(me), list: [number, number][] = [];
    for (let i = -4; i <= 4; i++) for (const d of [150, 290]) {
      const x = me.x + Math.cos(go + i * .4) * d, z = me.z + Math.sin(go + i * .4) * d;
      if (world.depth(x, z) > .35 && !this.hunters.some(q => clear(world, this.big, q.b.x, q.b.z, x, z))) list.push([x, z]);
    }
    return list;
  }
  /**
   * Water for one of them, so far away, and so far round from the way he is going. Nobody sees it start: it is behind land, or outside the picture. If it can be had it is a
   * spot from which it meets him, and then he has to see it coming from far enough off, and never straight ahead at speed. And it is one that looks into the water behind the
   * island he is making for: that is where Linwood sends somebody.
   */
  private spot(near: number, far: number, round: number, most: number): [x: number, z: number, yaw: number] | null {
    const { me, world } = this.g, w = this.waters, P = this.path, go = course(me), holes = this.holes();
    let best: [number, number, number] | null = null, top = -1;
    for (let i = 0; i < TRIES; i++) {
      // It is no quicker than he is, so it can only meet him if it starts well before him: that is where it looks two times in three.
      const to = i % 3 && round < BEFORE ? BEFORE : most, o = round + (to - round) * this.r(), a = go + (this.r() < .5 ? -o : o), d = near + (far - near) * this.r();
      const x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d;
      if (o < .6 && d < 330) continue;
      if (w.berth(x, z) < 10 || !w.open(x, z) || world.depth(x, z) < KINDS.patrol.draft * 2 || this.shown(x, z)) continue;
      if (this.g.boats.some(b => Math.abs(b.x - x) < 90 && Math.abs(b.z - z) < 90 && hull(b, x, z) < 14)) continue;
      // Its first eighty metres are free: it comes at speed.
      const m = this.meets(x, z), yaw = m ?? Math.atan2(me.z - z, me.x - x), c = Math.cos(yaw), s = Math.sin(yaw);
      if (this.g.boats.some(b => Math.abs(b.x - x) < 150 && Math.abs(b.z - z) < 150 && [20, 35, 50, 65, 80].some(l => hull(b, x + c * l, z + s * l) < 7))) continue;
      const looks = holes.filter(q => clear(world, this.big, x, z, q[0], q[1])).length / Math.max(1, holes.length);
      const way = ROUND.filter(i => i < P.length / 2 && clear(world, this.big, x, z, P[2 * i], P[2 * i + 1])).length / ROUND.length;
      const v = (m === null ? 0 : .7) + looks * .8 + way + (clear(world, this.big, x, z, me.x, me.z) ? 0 : .3) + this.r() * .3;
      if (v > top) { top = v; best = [x, z, yaw]; }
    }
    return best;
  }
  /** The heading by which a boat from here meets him on his way, or null if it cannot, or if that would not be fair. */
  private meets(x: number, z: number): number | null {
    const { world } = this.g, P = this.path, w = this.waters, v = (COMES + QUICK) / 2;
    for (let i = 4; i < Math.min(P.length / 2, 22); i++) {
      const dx = P[2 * i] - x, dz = P[2 * i + 1] - z, d = Math.hypot(dx, dz) || 1, c = dx / d, s = dz / d;
      if (d / v > (i + 1) * EVERY || w.run(x, z, c, s, d) < d - 12) continue;
      // It comes in from the side, not at him from ahead,
      const hx = P[2 * i] - P[2 * i - 2], hz = P[2 * i + 1] - P[2 * i - 1];
      if ((c * hx + s * hz) / (Math.hypot(hx, hz) || 1) < -.4) return null;
      // and he sees it soon enough: this is where both are when it comes into view.
      for (let k = 1; k < i; k++) {
        const u = Math.min(d, v * EVERY * (k + 1)), bx = x + c * u, bz = z + s * u, mx = P[2 * k], mz = P[2 * k + 1];
        if (!clear(world, this.big, bx, bz, mx, mz)) continue;
        const l = Math.hypot(bx - mx, bz - mz), off = Math.abs(wrapPi(Math.atan2(bz - mz, bx - mx) - Math.atan2(mz - P[2 * k - 1], mx - P[2 * k - 2])));
        if (l < 110 || (off < .4 && l < 220)) return null;
        break;
      }
      return Math.atan2(s, c);
    }
    return null;
  }
}
