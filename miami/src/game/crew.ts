// The crew on the water. When nobody races they ride laps of the course, so there is always somebody to chase; when a race is asked for they
// line up next to the player. It keeps the start, the laps, who is where and the finish. It draws nothing and makes no sound: tick() says what happened.
import { type Ski } from '../core/craft.ts';
import { clamp, rng, wrapPi, type Boat, type Controls } from '../core/types.ts';
import { type Course } from './courses.ts';
import { type Buoy, Lap } from './lap.ts';
import { Line, Pilot, skill, STEP } from './pilot.ts';

const ROW = 3.6;                             // metres between two skis on the start line
const RUNUP = 118;                           // how far before the first buoy the start line lies
const AWAKE = 650;                           // further off than this from the player, nobody rides
const HELD = .55;                            // how long whoever goes too early is held

export interface Racer {
  name: string; me: boolean; ski: Ski; pilot: Pilot | null; lap: Lap;
  passed: number;                            // buoys passed since the start
  far: number;                               // the same with the part of the way to the next one
  extra: number;                             // seconds added for buoys passed on the wrong side
  time: number;                              // when it finished, seconds after the green, 0 while racing
  best: number;                              // its best lap in this race
  goes: number;                              // when it leaves the line, seconds after the green
  place: number;
}
export type Cue =
  | { kind: 'ready' } | { kind: 'set' } | { kind: 'green' } | { kind: 'early' } | { kind: 'away'; secs: number }
  | { kind: 'holeshot'; name: string; me: boolean } | { kind: 'lap'; left: number; time: number } | { kind: 'missed' }
  | { kind: 'place'; place: number; up: boolean } | { kind: 'finish'; place: number } | { kind: 'left' }
  | { kind: 'sprint'; name: string; buoy: Buoy } | { kind: 'first'; name: string; me: boolean };
export interface Row { place: number; name: string; me: boolean; time: number; gap: number; best: number; late: number }

/** What the crew needs from the game: the player's ski, a way to put another one on the water, and the boats to keep clear of. */
export interface Water { me: Ski; boats: Boat[]; add(name: string, hands: Hands): Ski; rest(s: Ski, on: boolean): void }
export type Hands = (s: Ski, dt: number) => Controls;

const STILL: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };

export class Crew {
  readonly me: Racer;
  readonly all: Racer[] = [];                // everybody, the player first
  line!: Line;
  laps = 3;
  buoys: Buoy[] = [];
  state: 'practice' | 'line' | 'race' = 'practice';
  t = 0;                                     // seconds since the green; below zero, how long until it
  pace = .3;                                 // how fast the crew goes: 0 to 1
  private w: Water;
  private c!: Course;
  private lines = new Map<string, { buoys: Buoy[]; line: Line }>();
  private r = rng(1);
  private slots: { x: number; z: number }[] = [];
  private head = 0;
  private hold = 1;                          // how long the line is held after "Set"
  private skis: Ski[] = [];
  private seen = 0;                          // the player's place that was last told
  private wait = 0;
  private away = 0;
  private jumped = false;
  private cues: Cue[] = [];
  private seed = 1;
  /** A sprint to the next buoy against whoever the player has just pulled up beside. */
  sprint: { a: Racer; buoy: Buoy; t: number } | null = null;
  private beside = 0;                        // seconds the player has been next to somebody
  pause = 0;                                 // no new sprint before this has run out
  /** The middle of the start line and the way it points: stop there and the race is on. */
  box = { x: 0, z: 0, yaw: 0 };

  constructor(w: Water, course: Course, names: string[]) {
    this.w = w; this.course(course);
    this.me = this.racer('You', true, w.me, null); this.all.push(this.me);
    names.forEach((name, i) => {
      const it = {} as Racer, ski = w.add(name, (s, dt) => this.hands(it, s, dt));
      Object.assign(it, this.racer(name, false, ski, new Pilot(this.line, skill(.4, () => .5), 11 + i * 7)));
      this.all.push(it);
    });
    this.skis = this.all.map(a => a.ski);
    this.practice(true);
  }
  /** Moves everybody to another course. Its racing line is worked out once and kept. */
  course(c: Course) {
    let k = this.lines.get(c.key);
    if (!k) { const buoys = new Lap(c.line).buoys; this.lines.set(c.key, k = { buoys, line: new Line(buoys) }); }
    this.c = c;
    if (k.line === this.line) return;
    this.buoys = k.buoys; this.line = k.line; this.laps = c.laps; this.sprint = null;
    const b = this.buoys[0], p = this.buoys[this.buoys.length - 1], l = Math.hypot(b.x - p.x, b.z - p.z), ux = (b.x - p.x) / l, uz = (b.z - p.z) / l;
    this.box = { x: b.x + b.gx * 9 - ux * RUNUP, z: b.z + b.gz * 9 - uz * RUNUP, yaw: Math.atan2(uz, ux) };
    for (const a of this.all) { a.lap = new Lap(c.line); if (a.pilot) a.pilot.course(k.line); }
  }
  /** Somebody who is not in the crew rides along in the races: Kesia, on Saturday. `make` puts the ski on the water. They are out again with part(). */
  guest(name: string, make: (hands: Hands) => Ski) {
    const it = {} as Racer, i = this.all.length;
    Object.assign(it, this.racer(name, false, make((s, dt) => this.hands(it, s, dt)), new Pilot(this.line, skill(this.pace, () => .5), 11 + i * 7)));
    it.lap = new Lap(this.c.line); this.all.push(it); this.skis = this.all.map(a => a.ski);
    return it;
  }
  part(name: string) { const i = this.all.findIndex(a => !a.me && a.name === name); if (i > 0) this.all.splice(i, 1); this.skis = this.all.map(a => a.ski); }
  private racer(name: string, me: boolean, ski: Ski, pilot: Pilot | null): Racer { return { name, me, ski, pilot, lap: new Lap(), passed: 0, far: 0, extra: 0, time: 0, best: 0, goes: 0, place: 1 }; }

  /** Everybody goes back to riding laps. `spread` puts them round the course; otherwise they carry on from where they are. */
  practice(spread = false) {
    this.state = 'practice';
    this.all.forEach((a, i) => {
      if (!a.pilot) return;
      a.pilot.skill = skill(clamp(this.pace - .06 + (i % 3) * .05, 0, 1), this.r); a.pilot.push = .97;
      if (!spread) return;
      const l = this.line, k = Math.floor(l.n * (i * .17 + .1)) % l.n;
      a.ski.place(l.x[k], l.z[k], l.heading(k), 18); a.pilot.at = k;
    });
  }

  /** Everybody on the line. The player gets one of the inner places, everybody else the ones that are left. With `order`, names from first to last, the first has the pick of the
   *  places: the one with the straightest way to the first buoy, and so on. */
  grid(seed: number, order: string[] = []) {
    const r = this.r = rng(this.seed = seed), n = this.all.length, { x, z, yaw } = this.box;
    this.head = yaw; this.sprint = null;
    this.slots = this.all.map((_, i) => { const o = (i - (n - 1) / 2) * ROW; return { x: x - Math.sin(yaw) * o, z: z + Math.cos(yaw) * o }; });
    const inner = [...this.slots.keys()].filter(i => i > 0 && i < n - 1), mine = inner[Math.floor(r() * inner.length)], rest = [...this.slots.keys()].filter(i => i !== mine);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    const drawn = [this.slots[mine], ...rest.map(i => this.slots[i])];
    if (order.length) {
      // The way past the first buoy lies 9 m to its side, in the middle of the line: from there outwards the places get worse.
      const best = [...this.slots].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)), by = [...this.all].sort((a, b) => (order.indexOf(a.name) + 1 || 99) - (order.indexOf(b.name) + 1 || 99));
      this.slots = this.all.map(a => best[by.indexOf(a)]);
    } else this.slots = drawn;
    // Who is quick today is drawn afresh for every race: it says nothing about anybody.
    const form = [-.13, -.06, 0, .05, .11, .02, -.03, .08, -.1].slice(0, n - 1);
    for (let i = form.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [form[i], form[j]] = [form[j], form[i]]; }
    this.all.forEach((a, i) => {
      const s = this.slots[i];
      a.ski.place(s.x, s.z, this.head); a.lap.reset(); a.lap.begin(); a.passed = a.far = a.extra = a.time = a.best = 0; a.place = i + 1;
      if (a.pilot) { a.pilot.skill = skill(this.pace + form[i - 1], r); a.pilot.push = 1; a.pilot.find(s.x, s.z); a.goes = .16 + r() * .3; this.w.rest(a.ski, false); } else a.goes = 1e9;
    });
    this.state = 'line'; this.hold = .7 + r() * 1.5; this.t = -(2.6 + this.hold); this.seen = 0; this.wait = 0; this.away = 0; this.jumped = false; this.cues = [{ kind: 'ready' }];
  }

  /** What a rival's hands do now. */
  private hands(a: Racer, s: Ski, dt: number): Controls {
    if (this.state === 'line') return this.t > a.goes ? a.pilot!.drive(s, this.skis, this.w.boats, dt) : { ...STILL, throttle: this.t > -.4 ? .25 : 0 };
    if (this.state === 'race' && !a.time && !this.me.time) {
      // A hand on the back of whoever is far behind the player, and one on the shoulder of whoever is far ahead: small enough not to notice.
      const d = a.far - this.me.far;
      a.pilot!.push = d > 1.2 ? .955 : d < -1.2 ? 1.035 : 1;
    }
    return a.pilot!.drive(s, this.skis, this.w.boats, dt);
  }

  /** Once a tick, after everything has moved. `throttle` is what the player's thumb asks for. */
  tick(dt: number, throttle: number): Cue[] {
    const out = this.cues, m = this.me;
    this.cues = [];
    if (this.state === 'practice') {
      for (const a of this.all) if (a.pilot) this.w.rest(a.ski, Math.hypot(a.ski.x - m.ski.x, a.ski.z - m.ski.z) > AWAKE);
      this.dare(dt, out);
      return out;
    }
    const was = this.t;
    this.t += dt;
    if (this.state === 'line') {
      if (was < -this.hold && this.t >= -this.hold) out.push({ kind: 'set' });
      if (was < 0 && this.t >= 0) {
        out.push({ kind: 'green' });
        if (throttle > .3) { m.goes = HELD; this.jumped = true; out.push({ kind: 'early' }); }
      }
      if (this.t >= 0 && m.goes > 1e8 && throttle > .3) { m.goes = this.t; out.push({ kind: 'away', secs: this.t }); }
      // Whoever has not left yet stays on the line, but goes up and down with the water.
      this.all.forEach((a, i) => { if (this.t < a.goes) { const s = a.ski; s.x = this.slots[i].x; s.z = this.slots[i].z; s.vx = s.vz = 0; s.yaw = this.head; s.vyaw = 0; } });
      if (this.t > 2 && m.goes < 1e8) this.state = 'race';
    }
    if (this.t < 0) return out;

    const n = this.buoys.length, whole = this.laps * n + 1;
    for (const a of this.all) {
      const e = a.lap.tick(a.ski.x, a.ski.z, dt);
      if (e && e.kind !== 'off' && !a.time) {
        a.passed++;
        const late = e.kind === 'missed' || (e.kind !== 'buoy' && e.late);   // the first buoy tells it apart: it also starts and ends the lap
        if (late) a.extra += 3;
        if (e.kind === 'go' && !this.all.some(o => o !== a && o.passed)) out.push({ kind: 'holeshot', name: a.name, me: a.me });
        if (e.kind === 'lap') {
          a.best = a.best ? Math.min(a.best, e.time) : e.time;
          if (a.me && a.passed < whole) out.push({ kind: 'lap', left: this.laps - Math.floor((a.passed - 1) / n), time: e.time });
        }
        if (late && a.me && a.passed < whole) out.push({ kind: 'missed' });
        if (a.passed >= whole) a.time = this.t + a.extra;
      }
      const b = this.buoys[a.passed % n], p = this.buoys[(a.passed + n - 1) % n], leg = Math.hypot(b.x - p.x, b.z - p.z);
      a.far = a.passed + clamp(1 - Math.hypot(b.x - a.ski.x, b.z - a.ski.z) / leg, -2, .999);
    }
    const order = [...this.all].sort((a, b) => (a.time || 1e9) - (b.time || 1e9) || b.far - a.far);
    order.forEach((a, i) => { a.place = i + 1; });
    if (m.time) { out.push({ kind: 'finish', place: m.place }); this.pace = this.next(); this.practice(); this.beside = 0; this.pause = 9; return out; }

    // The player's place is told once it has held for a moment, so that two skis side by side do not make it flicker.
    if (!this.seen) this.seen = m.place;
    this.wait = m.place !== this.seen ? this.wait + dt : 0;
    if (this.wait > .5 && m.passed) { out.push({ kind: 'place', place: m.place, up: m.place < this.seen }); this.seen = m.place; this.wait = 0; }
    this.away = m.lap.off(m.ski.x, m.ski.z) > 190 ? this.away + dt : 0;
    if (this.away > 3) { out.push({ kind: 'left' }); this.practice(); }
    return out;
  }

  /** Out of a race: ride next to one of the crew for a moment and it is on, first to the next buoy. */
  private dare(dt: number, out: Cue[]) {
    const m = this.me.ski, q = this.sprint;
    this.pause = Math.max(0, this.pause - dt);
    if (q) {
      const past = (s: Ski) => (s.x - q.buoy.x) * q.buoy.fx + (s.z - q.buoy.z) * q.buoy.fz, mine = past(m), theirs = past(q.a.ski);
      q.t += dt; q.a.pilot!.push = 1;
      if (mine > 0 || theirs > 0) out.push({ kind: 'first', name: q.a.name, me: mine > theirs });
      else if (q.t < 16 && Math.hypot(q.a.ski.x - m.x, q.a.ski.z - m.z) < 60) return;
      q.a.pilot!.push = .97; this.sprint = null; this.pause = 9;
      return;
    }
    if (this.pause || m.speed < 15) { this.beside = 0; return; }
    const a = this.all.find(o => o.pilot && o.ski.speed > 13 && Math.hypot(o.ski.x - m.x, o.ski.z - m.z) < 10 && Math.abs(wrapPi(o.ski.yaw - m.yaw)) < .7);
    this.beside = a ? this.beside + dt : 0;
    if (!a || this.beside < .8) return;
    // The next buoy on that one's way, or the one after it if that is too near to make a race of.
    const l = this.line, n = l.n, gates = l.gate.map((g, k) => ({ k, d: (g - a.pilot!.at + n) % n * STEP })).filter(g => g.d > 70).sort((g, h) => g.d - h.d);
    this.beside = 0;
    if (!gates.length || gates[0].d > 330) return;
    this.sprint = { a, buoy: this.buoys[gates[0].k], t: 0 };
    out.push({ kind: 'sprint', name: a.name, buoy: this.sprint.buoy });
  }

  /** The table after the player has finished. Whoever is still out gets the time it would need at the rate it was going. */
  results(): Row[] {
    const n = this.buoys.length, whole = this.laps * n + 1, T = this.t;
    const rows = this.all.map(a => ({ a, time: a.time || T + (whole - a.far) * (T / Math.max(1, a.far)) + a.extra })).sort((p, q) => p.time - q.time), first = rows[0].time;
    return rows.map(({ a, time }, i) => ({ place: i + 1, name: a.name, me: a.me, time, gap: time - first, best: a.best, late: a.extra }));
  }
  get early() { return this.jumped; }

  /** How fast the crew goes next time: quicker after a win, gentler after a hiding, so that most races are close. */
  private next() {
    const r = this.results(), i = r.findIndex(q => q.me), lead = i ? 0 : r[1].time - r[0].time, behind = r[i].gap;
    const step = i === 0 ? .07 + Math.min(.13, lead * .02) : i === 1 ? .02 : i === 2 ? -.01 : -.03 * (i - 1) - Math.min(.12, behind * .006);
    return clamp(this.pace + step, 0, 1);
  }
  /** Where the nearest others are, for the names over their heads. */
  near(reach: number): { name: string; ski: Ski; far: number }[] {
    const m = this.me.ski;
    return this.all.filter(a => !a.me).map(a => ({ name: a.name, ski: a.ski, far: Math.hypot(a.ski.x - m.x, a.ski.z - m.z) })).filter(a => a.far < reach && (this.state === 'line' || Math.abs(wrapPi(Math.atan2(a.ski.z - m.z, a.ski.x - m.x) - m.yaw)) < 1.4));
  }
}
