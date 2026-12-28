// Kesia comes level, points at a gap and goes: whoever is through first. See docs/GAME.md, "The first ten minutes" and "What comes up on the water". Never "no" by a menu:
// he says no by riding on.
//   given.first  Thursday, the very first thing of the game: from the port to the first bridge, 301 m. `k-paid`, `k-first`, she goes; then `k-shame` or `k-more`, `k-ahead`
//                as she peels away. No money.
//   given.gap    this gap and no other, by its key in game/gaps.ts (for tests)
//   given.hull   her ski this time, a name in LOOKS that begins with 'kesia'
// 'won': he was first. 'lost': she was. 'no': he never went. The post at the gap keeps the winner's colour: save.marks[gap] = 'you' | 'kesia'.
import { CLASS, type Class, type Ski } from '../../core/craft.ts';
import { TICK } from '../../core/sea.ts';
import { clamp, smooth, wrapPi, type Boat, type Controls } from '../../core/types.ts';
import { type Way } from '../../core/ways.ts';
import { LOOKS } from '../../gfx/skis/looks.ts';
import { type Bay } from '../bay.ts';
import { Act, type State } from '../director.ts';
import { before, GAPS, gapOf, paint, through, type Before, type Gap } from '../gaps.ts';
import { Both, farewell, free, Gone, keepClear, Mate, off, recall, seen, touches } from '../mate.ts';
import { type Count } from '../save.ts';
import { Things, type Play, type Script } from '../script.ts';
import { shown, type Telling } from '../voice.ts';

const YELLOW = '#ffd76a';
const STAKE = 50;                             // what the later ones are for, dollars
const HULLS = LOOKS.map(l => l.name).filter(n => n.startsWith('kesia'));
const GLIDE = 1.4;                            // the camera takes so long to draw back until she is in the picture, seconds
/** Her ski while she comes up and rides beside him: whatever he does, she can stay with him. */
const WITH: Class = { ...CLASS.open, a0: 25, vj: 105, c2: .0034 };
/** And while she races him: quick away, and short of breath. So much faster at first, m/s, and that is gone after such a part of the way. She jumps ahead, and he reels her
 *  in. */
const RACE: Class = { ...CLASS.stock, a0: 24, vj: 98 }, BURST = 4, BREATH = .6;
/** A clean rider is through this long before her, and luck moves it so much either way, seconds. */
const LATE = .16, LUCK = .18;

/** Seconds that a hull of this class needs from `v` m/s over `d` metres, flat out: the push and the drag of the hull itself, less what the water takes, which is more where it
 *  has to work itself up than for somebody who is at full speed already. `more`: how much faster than its limit it may go after so many seconds. */
export function sprint(k: Class, v: number, d: number, more = (_t: number) => 0) {
  const dt = .04, takes = .955 + .035 * smooth(31, 37, v);
  let t = 0, s = 0;
  while (s < d && t < 60) {
    const push = k.a0 * Math.max(0, 1 - v / k.vj) * (k.lim ? clamp((k.lim + more(t) + .6 - v) * 1.2, 0, 1) : 1), hump = 1.9 * Math.exp(-(((v - 5.5) / 2.6) ** 2));
    v = Math.max(.5, v + (push * takes - .45 - hump - k.c2 * v * v) * dt); s += v * dt; t += dt;
  }
  return t - (s - d) / v;
}

/** Will that boat, if it goes on as it does, come within `r` metres of somebody who rides `d` metres from (x, z) along (c, s) at `v`? */
function crosses(o: Boat, x: number, z: number, c: number, s: number, d: number, v: number, r: number) {
  const ox = Math.cos(o.yaw) * o.speed / v, oz = Math.sin(o.yaw) * o.speed / v;
  for (let a = 0; a < d; a += 8) if (Math.hypot(o.x + ox * a - x - c * a, o.z + oz * a - z - s * a) < o.len / 2 + r) return true;
  return false;
}

export class Look extends Act {
  readonly key = 'look';
  override readonly quiet = true;
  private gap: Gap | null = null; private q!: Before;
  private her: Ski | null = null; private mate!: Mate;
  private hers!: Things;                      // her ski: it is still there for a while when this is over
  private cam: Both | null = null;
  private at: 'come' | 'talk' | 'dare' | 'go' | 'off' = 'come';
  private t = 0; private yes = 0; private side = 1;
  private due = 0; private lim = 0; private base = 0; private next = 0; private burst = (_t: number) => 0;     // when she means to be through, and how fast her hull is for that
  private said: Telling | null = null; private then: Telling | null = null;
  private paid = 0;                           // what the last one cost him
  private bye = false;                        // it came to nothing, and she rides off: nobody has said no
  private x = 0; private z = 0; private hx = 0; private hz = 0;                       // where the two of them were a tick ago
  private mine = 0; private hersAt = 0;       // when each of them was through, 0 not yet
  private does: { line: { x: number; z: number; yaw: number; on: number } | null; way: Way | null; most: number } = { line: null, way: null, most: 99 };

  private get first() { return !!this.given.first; }

  fits(b: Bay, c: Readonly<Count>) {
    const d = b.save.deeds.look, s = b.save;
    // Not before the first one, on Thursday.
    if (!(s.marks.port || s.met.includes('kesia')) || b.out.kesia || (d && d.week === s.week && d.day === s.day)) return 0;
    return this.pick(b, c.n) ? .8 : 0;
  }
  /** The next gap in turn that lies well ahead of him, with nothing but water on the way. */
  private pick(b: Bay, n: number): Gap | null {
    const m = b.me, course = Math.atan2(m.vz, m.vx), V = Math.hypot(m.vx, m.vz), was = b.save.deeds.look?.is;
    for (let i = 0; i < GAPS.length; i++) {
      const g = GAPS[(n + i) % GAPS.length], q = before(g, m.x, m.z), dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz);
      // It takes her ten seconds to come up and say what she has to say, and then there has to be something left to race over.
      if (g.key === was || d < 160 + 10 * V || d > 320 + 13 * V) continue;
      const to = Math.atan2(dz, dx);
      if (Math.abs(wrapPi(to - course)) > .6 || Math.abs(wrapPi(to - Math.atan2(q.tz, q.tx))) > .36) continue;
      if (this.clearTo(b, m.x, m.z, q) && !b.sim.boats.some(o => o.speed >= 1 && crosses(o, m.x, m.z, dx / d, dz / d, d + 20, Math.max(18, V), 9))) return g;
    }
    return null;
  }
  /** Nothing but water from there to the gap, and a good way on behind it: no land, no posts, nobody at anchor. */
  private clearTo(b: Bay, x: number, z: number, q: Before) {
    const w = b.sim.world, d = Math.hypot(q.x - x, q.z - z), lie = b.sim.boats.filter(o => o.speed < 1 && Math.hypot(o.x - x, o.z - z) < d + 90);
    const ok = (X: number, Z: number, r: number) => w.open(X, Z, r) && !lie.some(o => touches(o, X, Z, r));
    for (let s = 6; s < d - 12; s += 6) if (!ok(x + (q.x - x) * s / d, z + (q.z - z) * s / d, 5)) return false;
    for (let s = -10; s < 90; s += 5) if (!ok(q.x + q.tx * s, q.z + q.tz * s, 3.4)) return false;
    return true;
  }

  protected lay() {
    const b = this.b, m = b.me, given = this.given;
    recall(b);
    this.at = 'come'; this.t = this.yes = this.mine = this.hersAt = 0; this.said = this.then = null; this.cam = null; this.her = null; this.bye = false;
    this.does = { line: null, way: null, most: 99 };
    this.gap = given.gap ? gapOf(String(given.gap)) : this.first ? gapOf('port') : this.pick(b, this.c.n);
    const from = this.behind();
    if (!this.gap || !from || (this.first && b.save.marks.port)) { this.at = 'off'; return; }
    this.q = before(this.gap, m.x, m.z); this.side = from.side;
    const mate = this.mate = new Mate(b.sim.world, b.ways, from.side), does = this.does;
    this.hers = new Things(b);
    const all = () => [m, ...b.sim.rivals.filter(r => !r.off).map(r => r.ski)];
    const mind = (me: Ski, dt: number): Controls => does.way ? mate.follow(me, does.way, all(), b.sim.boats, dt, does.most)
      : does.line ? mate.straight(me, does.line.x, does.line.z, does.line.yaw, does.line.on, all(), b.sim.boats, dt, does.most) : mate.drive(me, m, all(), b.sim.boats, dt);
    this.her = this.hers.ski(from.x, from.z, from.yaw, from.v, String(given.hull ?? HULLS[this.first ? 0 : this.c.n % HULLS.length]), mind);
    this.her.class = WITH;
    this.hers.out('kesia', this.her);
    // Nobody else comes in between the two of them and the gap.
    const dx = this.q.x - m.x, dz = this.q.z - m.z;
    keepClear(b, this.on, m.x + dx / 2, m.z + dz / 2, Math.atan2(dz, dx), Math.hypot(dx, dz) + 60, 16);
    this.remember();
  }
  /** A spot on the water behind him where he cannot see her: close the first time, further back later. Best with no boat about to cross there; the first time she comes
   *  anyway. */
  private behind() {
    const b = this.b, m = b.me, V = Math.hypot(m.vx, m.vz), yaw = V > 3 ? Math.atan2(m.vz, m.vx) : m.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
    for (const strict of this.first ? [true, false] : [true]) for (const back of this.first ? [16, 13, 20, 27, 35] : [44, 36, 28, 20, 14]) for (const side of [1, -1]) {
      const x = m.x - c * back - s * 5.2 * side, z = m.z - s * back + c * 5.2 * side;
      let ok = true;
      for (let k = 0; k < back && ok; k += 4) ok = free(b, x + c * k, z + s * k, 2.4);
      if (strict && b.sim.boats.some(o => o.speed >= 1 && crosses(o, x, z, c, s, 90, V + 10, 5))) ok = false;
      if (ok) return { x, z, yaw, side, v: V + 12 };
    }
    return null;
  }
  private remember() { const m = this.b.me, h = this.her!; this.x = m.x; this.z = m.z; this.hx = h.x; this.hz = h.z; }

  tick(dt: number): State {
    const b = this.b, m = b.me, her = this.her;
    if (this.at === 'off' || !her || !this.gap) return 'over';
    this.t += dt; this.cam?.tick();
    const view = b.sim.viewOf(her)!;
    // With the patrol behind him he has other things on his mind.
    if (b.law.on && this.at !== 'go') { this.bye = true; return 'over'; }
    const s = this.come();
    if (s) return s;
    if (this.at === 'talk' || this.at === 'dare') {
      // She has his ear, then she points, and says the rest of it.
      if (!this.said) this.said = b.voice.tell([this.first ? 'k-paid' : 'k-gap'], { gap: .1, soon: .5 });
      if (this.said.over && !this.then) { this.then = b.voice.tell([this.first ? 'k-first' : 'k-bet'], { gap: .15, soon: .3 }); this.at = 'dare'; }
      if (this.at === 'dare' || !this.first) {
        view.point = Math.atan2(this.q.z - her.z, this.q.x - her.x);
        if (!this.first && !b.mark) this.on.mark({ x: this.q.x, z: this.q.z, word: this.gap.name, colour: YELLOW });
      }
      if (this.at === 'dare' && (b.voice.now === 'k-first' || b.voice.now === 'k-bet')) this.yes += dt;
      if (this.at === 'dare') this.mate.ahead = 2.5;               // she leans on it already
      const h = Math.atan2(m.vz, m.vx), a = (her.x - m.x) * Math.cos(h) + (her.z - m.z) * Math.sin(h);
      if (this.yes > (a > 0 && her.air < .05 && her.speed > m.speed - 2 ? .9 : 1.6)) {
        // He may have led her somewhere else meanwhile. Then there is nothing to race to any more, and that is an answer too.
        const left = (this.q.x - her.x) * this.q.tx + (this.q.z - her.z) * this.q.tz;
        const askew = wrapPi(Math.atan2(this.q.z - her.z, this.q.x - her.x) - Math.atan2(this.q.tz, this.q.tx));
        if (left < 60 || Math.abs(askew) > .6 || !this.clearTo(b, her.x, her.z, this.q)) return 'no';
        this.go();
      }
      this.remember();
      return 'offer';
    }
    return this.race(dt);
  }
  /** Until she is level with him, and he has had her in the picture for a moment. */
  private come(): State | null {
    if (this.at !== 'come') return null;
    const b = this.b, m = b.me, h = Math.atan2(m.vz, m.vx), her = this.her!, a = (her.x - m.x) * Math.cos(h) + (her.z - m.z) * Math.sin(h);
    if (!this.cam && this.t > 1.1 && (a > -11 || m.speed < 3)) { this.cam = new Both(b, her); this.on.shot(this.cam, GLIDE); this.yes = 0; }
    if (this.cam) this.yes += TICK;
    if (this.yes > GLIDE - .3 && this.mate.beside > 1.35) { this.at = 'talk'; this.t = this.yes = 0; }
    this.remember();
    if (this.t > 25) { this.bye = true; return 'over'; }
    return 'offer';
  }

  /** She goes. Her hull this time is as quick as it takes to be through a moment after a rider who opens the throttle now and holds his line. From here on she rides to that time
   *  and looks at nobody. */
  private go() {
    const b = this.b, m = b.me, her = this.her!, q = this.q;
    this.at = 'go'; this.t = this.yes = 0;
    // Her half of the gap is the one on the side she is on.
    const side = (her.z - q.z) * q.tx - (her.x - q.x) * q.tz > (m.z - q.z) * q.tx - (m.x - q.x) * q.tz ? 1 : -1, lane = Math.min(5.5, q.half * .42) * side;
    this.side = side;
    const x = q.x - q.tz * lane, z = q.z + q.tx * lane;
    this.does.line = { x, z, yaw: Math.atan2(z - her.z, x - her.x), on: Math.atan2(q.tz, q.tx) }; this.does.most = 99;
    const time = this.due = sprint(CLASS.stock, m.speed, Math.hypot(q.x - m.x, q.z - m.z)) + LATE + (Math.random() - .5) * 2 * LUCK;
    her.class = { ...RACE, lim: 0 };
    this.burst = t => BURST * Math.max(0, 1 - t / (BREATH * time));
    this.lim = this.base = this.plan(her, Math.hypot(x - her.x, z - her.z), 12, 48); this.next = .5;
  }
  /** How fast her hull has to be so that she is through when she wanted to be, from here. */
  private plan(her: Ski, far: number, lo: number, hi: number) {
    const k = { ...RACE, lim: 0 }, left = Math.max(.1, this.due - this.t), t0 = this.t;
    for (let i = 0; i < 14; i++) { k.lim = (lo + hi) / 2; if (sprint(k, her.speed, far, t => this.burst(t0 + t)) > left) lo = k.lim; else hi = k.lim; }
    return k.lim;
  }
  private race(dt: number): State {
    const b = this.b, m = b.me, her = this.her!, q = this.q, line = this.does.line!;
    const left = Math.hypot(q.x - m.x, q.z - m.z), hers = Math.hypot(line.x - her.x, line.z - her.z), on = this.b.acts.state === 'on';
    // She holds the straight line to her half of the gap; the last stretch leads square through it.
    const s = (her.x - q.x) * q.tx + (her.z - q.z) * q.tz;
    line.yaw = s > -14 ? Math.atan2(q.tz, q.tx) : Math.atan2(line.z - her.z, line.x - her.x);
    if (this.t > 1) b.sim.viewOf(her)!.point = undefined;
    // What a wave or a boat in her way has cost her she makes good again, but only a little at a time.
    if (this.t > this.next && this.due - this.t > 1) { this.next = this.t + .5; this.lim = this.plan(her, hers, this.base - 2, this.base + 2); }
    her.class.lim = this.lim + this.burst(this.t);
    // Far ahead she looks round for him: that costs her a little.
    this.does.most = left - hers > 14 ? Math.max(m.speed + 2, 20) : 99;
    if (!this.mine) { const u = through(q, this.x, this.z, m.x, m.z, this.gap!.wide); if (u >= 0) this.mine = this.t - dt * (1 - u); }
    if (!this.hersAt) { const u = through(q, this.hx, this.hz, her.x, her.z, this.gap!.wide); if (u >= 0) this.hersAt = this.t - dt * (1 - u); }
    this.remember();
    if (!on) {
      // He goes too: the throttle open, and toward the gap.
      const to = Math.atan2(q.z - m.z, q.x - m.x), goes = b.asked.throttle > .5 && Math.abs(wrapPi(to - m.yaw)) < .7;
      this.yes = goes ? this.yes + dt : Math.max(0, this.yes - dt);
      if (this.yes > .35 || this.mine) { b.face.note(660, .14); b.face.note(880, .22, 1, .1); return 'on'; }
      return this.t > 3 || this.hersAt ? 'no' : 'offer';
    }
    // Both through, or one of them and nobody close behind: that is it.
    const one = Math.max(this.mine, this.hersAt);
    if (this.mine && this.hersAt) return this.done(this.mine <= this.hersAt);
    if (one && this.t - one > .9) return this.done(!!this.mine);
    return this.t > 60 ? 'over' : 'on';
  }
  private done(me: boolean): State {
    const b = this.b, by = this.mine && this.hersAt ? `, by ${Math.abs(this.mine - this.hersAt).toFixed(2)} s` : '';
    b.face.note(me ? 1175 : 330, .3); if (me) b.face.note(1568, .4, 1, .1);
    const words = me ? 'First' : `${shown('k-paid', b.save.met).who} was first`;
    if (this.first) b.face.say(words, this.gap!.name + by, 2.4);
    else {
      const n = me ? STAKE : Math.min(STAKE, Math.max(0, b.save.carry + b.save.cash)), short = Math.max(0, me ? 0 : n - b.save.carry);
      b.save.cash -= short; b.save.carry += short;               // what he has not on him she gets from home
      this.paid = me ? 0 : n;
      if (n) b.earn(me ? n : -n, words + by); else b.face.say(words, this.gap!.name + by, 2.4);
    }
    return me ? 'won' : 'lost';
  }

  protected override clear(how: State) {
    const b = this.b, her = this.her, gap = this.gap;
    this.said?.cut(); this.then?.cut();
    if (!her || !gap) return;
    if (how === 'over' && !this.bye) { this.hers.end(); this.her = null; return; }
    if (how === 'over') { this.leave(how, her, gap); this.her = null; return; }
    b.did('look', gap.key);
    // On Thursday she goes alone if he does not, and then nobody else was first.
    if (how !== 'no' || this.first) b.save.marks[gap.key] = how === 'won' ? 'you' : 'kesia';
    this.leave(how, her, gap);
    this.her = null;
  }
  /** What she says when it is over, and how she goes: on through the gap, away to her side, and out of sight. If it came to nothing she turns away where she is. */
  private leave(how: State, her: Ski, gap: Gap) {
    const b = this.b, { q, first, side, hers, does } = this, view = b.sim.viewOf(her)!, raced = how === 'won' || how === 'lost', line = does.line;
    const lines = how === 'over' ? [] : first ? [how === 'won' ? 'k-more' : 'k-shame', 'k-ahead']
      : how === 'won' ? ['k-pay'] : how === 'lost' ? [this.paid === STAKE ? 'k-took' : 'k-shame'] : [];
    const ahead = () => { for (let d = 4; d < 60; d += 4) if (!b.sim.world.open(her.x + Math.cos(her.yaw) * d, her.z + Math.sin(her.yaw) * d, 4)) return false; return true; };
    const rides = function* (s: Script): Play {
      // Not between two posts: then she rides on beside him until there is water to turn off on.
      if (!line) yield* s.until(ahead, 8);
      let x = her.x + Math.cos(her.yaw) * 16, z = her.z + Math.sin(her.yaw) * 16, yaw = her.yaw;
      if (line) {
        yield* s.until(() => (her.x - q.x) * q.tx + (her.z - q.z) * q.tz > 4, 20);
        yaw = line.yaw = Math.atan2(q.tz, q.tx); x = line.x + q.tx * 55; z = line.z + q.tz * 55;
      }
      view.point = undefined; her.class = { ...WITH }; does.most = 31;
      yield* off(s, b, her, x, z, yaw, side, w => { does.way = w; });
    };
    const talks = function* (s: Script): Play { yield* s.pause(raced ? .5 : .2); if (lines.length) yield* s.tell(lines, { gap: .7, soon: 3 }); };
    // The new colour goes on while he is not looking at the post.
    const paints = function* (s: Script): Play { const gone = new Gone(b, her); yield* s.until(() => gone.tick() || !seen(b, gap.post.x, gap.post.z), 12); paint(b); };
    farewell(b, function* (s) {
      s.after(() => { hers.end(); paint(b); b.keep(); });
      yield* s.all(talks(s), paints(s), rides(s));
    });
  }
}
