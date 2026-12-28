// The strip: an eighth of a mile from the end of his dock to the low bridge, straight and clear. He stops on the line, points at the bridge and opens it: his last run
// rides beside him as a pale ski, and while he coasts a card says what the last change was worth. Nothing is asked and nothing has to be tapped.
import { type Ski } from '../core/craft.ts';
import { build, changes } from '../core/parts.ts';
import { TICK } from '../core/sea.ts';
import { MPH, wrapPi, type Controls } from '../core/types.ts';
import { type Bay, type Board, type Card } from './bay.ts';
import { type Pull } from './save.ts';
import { Things } from './script.ts';

/** Where the run begins, which way it points, and how long it is to the middle span of the bridge. */
export const STRIP = { x: -128, z: -98, yaw: 205 * Math.PI / 180, long: 201 };
const C = Math.cos(STRIP.yaw), S = Math.sin(STRIP.yaw);

const FROM = 20 * MPH, TO = 65 * MPH;          // the stretch that is timed, by the same rule as anywhere on the bay (feats.ts)
const EACH = 6;                                 // ticks between two notes of a run: a tenth of a second
const RUNS = 6;                                 // so many runs are remembered
const WAITS = 30, LEAVES = 48;                  // from this near the pale ski waits on the line; from this far it is gone again
const LONG = 12, WIDE = 10;                     // "on the line" is this far along the strip and this far to each side of it
const BESIDE = 1.6;                              // the pale ski rides this far to his side
const SHOWN = 6.5;                              // seconds the card stays
const IDLE: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 }, OPEN: Controls = { ...IDLE, throttle: 1 };

/** A run being written down while it is ridden. */
class Tape {
  readonly far: number[] = []; readonly mph: number[] = [];
  run = 0;                                      // seconds from 20 to 65, 0 until he is there
  n = 0;                                        // ticks so far
  at20 = -1;                                    // the one at which he passed 20
  top = 0;
  private was = 0;
  /** Once a tick: how far he has come and how fast he is. */
  tick(far: number, v: number) {
    if (this.n % EACH === 0) { this.far.push(Number(far.toFixed(2))); this.mph.push(Number((v / MPH).toFixed(1))); }
    if (this.at20 < 0) { if (v >= FROM) this.at20 = this.n; }
    // The last step is shared out, so that the time is not rounded to a sixtieth.
    else if (!this.run && v >= TO) this.run = (this.n - this.at20) * TICK - TICK * (v - TO) / Math.max(1e-6, v - this.was);
    this.was = v; this.top = Math.max(this.top, v); this.n++;
  }
  pull(b: Bay): Pull { return { run: Number(this.run.toFixed(3)), fit: { ...b.save.fit }, far: this.far, mph: this.mph }; }
}
/** Where a run was after so many seconds, and how fast: exactly what was written down, and smooth in between. Null once it is over. */
export function where(p: Pull, t: number): { far: number; v: number } | null {
  const i = Math.floor(t * 10 + 1e-6), u = t * 10 - i;
  if (i < 0 || i >= p.far.length - 1) return null;
  const v0 = p.mph[i] * MPH, v1 = p.mph[i + 1] * MPH, u2 = u * u, u3 = u2 * u;
  return { far: (2 * u3 - 3 * u2 + 1) * p.far[i] + (u3 - 2 * u2 + u) * .1 * v0 + (3 * u2 - 2 * u3) * p.far[i + 1] + (u3 - u2) * .1 * v1, v: v0 + (v1 - v0) * u };
}
/** A run that was written down out on the bay begins at 20 mph, one from the line at a standstill. */
export const fromBay = (p: Pull) => p.mph[0] > 15;
const whole = (p: Pull | undefined): p is Pull => !!p && p.run > 0 && Array.isArray(p.far) && Array.isArray(p.mph) && p.far.length > 10 && p.far.length === p.mph.length;

/** A run of his that rides again. It is put where it was, tick by tick, and touches nothing; only how the hull lies on the water is left to the water. */
class Ghost {
  readonly ski: Ski; readonly pull: Pull;
  a: number; r: number;                         // where it is: along the strip, and to the right of its middle
  private v = 0;
  private n = -1; private start = 0;            // ticks into its run, -1 before it, and where on the strip that began
  private miss = 0;                             // how far it lay from level with him when he opened it: made up within the first second
  private things: Things;

  constructor(b: Bay, pull: Pull, a: number, r: number) {
    const on = this.things = new Things(b), s = this.ski = on.ski(STRIP.x + C * a - S * r, STRIP.z + S * a + C * r, STRIP.yaw, 0, 0, () => IDLE);
    this.pull = pull; this.a = a; this.r = r;
    b.sim.rest(s, true); b.sim.viewOf(s)!.ghost = true;
    s.class = build(pull.fit).class; s.feel = b.me.feel; s.world = null; on.after(() => { s.world = b.sim.world; });
  }
  /** One tick later it is here, this fast. */
  put(a: number, r: number, v: number) {
    const s = this.ski;
    s.tick(TICK, v > 1 ? OPEN : IDLE); s.hits.length = 0;
    this.a = a; this.r = r; this.v = v;
    s.x = STRIP.x + C * a - S * r; s.z = STRIP.z + S * a + C * r; s.yaw = STRIP.yaw;
    s.vx = C * v; s.vz = S * v; s.speed = v; s.slide = s.vyaw = 0;
  }
  /** On the line: it drifts until it is level with him. */
  wait(a: number, r: number) { const k = 1 - Math.exp(-2.5 * TICK); this.put(this.a + (a - this.a) * k, this.r + (r - this.r) * k, 0); }
  /** He opens it. */
  open(a: number) { this.miss = this.a - a; }
  /** Its own run begins here. */
  begin(a: number) { this.n = 0; this.start = a; }
  /** One tick of the way down: along with him until its own run has begun, and then that run, exactly. When it is over it lets go of the throttle. */
  ride(a: number, v: number) {
    this.miss *= .94;
    if (this.n < 0) { this.put(a + this.miss, this.r, v); return; }
    const w = where(this.pull, this.n++ * TICK);
    if (w) this.put(this.start + w.far + this.miss, this.r, w.v);
    else { const u = Math.max(0, this.v - (.45 + .0042 * this.v * this.v) * TICK); this.put(this.a + u * TICK, this.r, u); }
  }
  end() { this.things.end(); }
}

export class Strip {
  /** He is on the line, on a run, or the card of it is still up. */
  on = false;
  /** Runs that got to the bridge since the page was opened, clean or not, and the card of the last one. */
  runs = 0; last: Card | null = null;
  ghost: Ghost | null = null;
  private bay: Bay;
  private state: '' | 'line' | 'run' | 'card' = '';
  private t = 0;                                // seconds in this state
  private tape = new Tape(); private from = 0; private side = 1;
  private lifted = 0; private touched = false; private let = false;
  private px = 0; private pz = 0;
  private free: Tape | null = null; private went = 0; private was = 0;   // the run being written down out on the bay

  constructor(bay: Bay) { this.bay = bay; }
  /** The run that rides beside him: his last clean one, and before the first of those the best one from out on the bay. */
  get before(): Pull | null { const p = this.bay.save.pulls.at(-1); return whole(p) ? p : null; }

  tick(dt: number) {
    const b = this.bay, m = b.me, put = Math.hypot(m.x - this.px, m.z - this.pz) > 3;
    this.px = m.x; this.pz = m.z; this.t += dt;
    if (put || b.racing.on || b.docks.tied || this.on) { this.free = null; this.was = m.speed; } else this.write(m, dt);
    // Somebody has put him somewhere else, or he is in the middle of something.
    if (put || (b.busy && b.busy !== 'story')) { this.off(); return; }
    const x = m.x - STRIP.x, z = m.z - STRIP.z, a = x * C + z * S, r = z * C - x * S, turned = Math.abs(wrapPi(m.yaw - STRIP.yaw));
    if (this.state) b.acts.hold = true;
    if (this.state === '') this.idle(a, r, turned);
    else if (this.state === 'line') this.wait(a, r, turned);
    else if (this.state === 'run') this.ride(a, r, turned);
    else this.coast(a);
  }
  /** Not on the strip. When he comes slowly near the line, the pale ski lies there and waits. */
  private idle(a: number, r: number, turned: number) {
    const b = this.bay, m = b.me, p = this.before, far = Math.hypot(a, r);
    if (this.ghost && (far > LEAVES || this.ghost.pull !== p)) this.leave();
    if (this.ghost) this.ghost.put(this.ghost.a, this.ghost.r, 0);
    else if (p && far < WAITS && m.speed < 9 && !b.held) this.ghost = new Ghost(b, p, 0, r > 0 ? -BESIDE / 2 : BESIDE / 2);
    if (Math.abs(a) > LONG || Math.abs(r) > WIDE || m.speed > 3 || turned > .35 || b.held) this.t = 0;
    if (this.t < .25) return;
    this.to('line'); this.on = true;
    this.side = (this.ghost?.r ?? 0) < r ? -1 : 1;
    b.face.say('On the line', b.save.pulls.some(q => !fromBay(q)) ? '' : 'An eighth of a mile to the bridge', 2);
  }
  /** On the line: the run begins when he opens it. */
  private wait(a: number, r: number, turned: number) {
    const m = this.bay.me, g = this.ghost;
    if (Math.abs(a) > LONG + 3 || Math.abs(r) > WIDE + 3 || m.speed > 5.5 || turned > .7) { this.off(); return; }
    if (this.bay.sim.controls.throttle <= .5) { g?.wait(a, r + this.side * BESIDE); return; }
    this.to('run'); this.tape = new Tape(); this.from = a; this.lifted = 0; this.touched = false;
    g?.open(a); if (g && !fromBay(g.pull)) g.begin(a);
    this.ride(a, r, turned);
  }
  private ride(a: number, r: number, turned: number) {
    const m = this.bay.me, q = this.tape, g = this.ghost, far = a - this.from;
    q.tick(far, m.speed);
    // A run from out on the bay begins at 20 mph: until he is that fast himself it keeps level with him.
    if (g && fromBay(g.pull) && q.at20 === q.n - 1) g.begin(a);
    g?.ride(a, m.speed);
    // What goes wrong before the number is made spoils it.
    if (!q.run) {
      if (this.t > .3 && this.bay.sim.controls.throttle < .6) this.lifted++;
      if (m.hits.some(h => h.kind !== 'land' && h.kind !== 'slap' && h.kind !== 'stuff')) this.touched = true;
    }
    if (far >= STRIP.long) this.finish();
    // Turned away, stopped or gone somewhere else: that was no run.
    else if (turned > 1.2 || Math.abs(r) > 40 || this.t > 30 || (this.t > 2 && m.speed < 5)) this.off();
  }
  /** Under the bridge: the number, and what it is worth. */
  private finish() {
    const b = this.bay, q = this.tape, now = q.pull(b), was = this.ghost?.pull ?? null;
    const bad = this.touched ? 'You touched something' : this.lifted > 4 || !q.run ? 'You lifted' : '';
    const news = was ? changes(now.fit, was.fit) : [], many = news.length > 1;
    // With two things changed nobody can say which of them it was, so nothing is compared.
    this.last = {
      big: q.run ? q.run.toFixed(2) : `${Math.round(q.top / MPH)} mph`, small: was && !many ? `was ${was.run.toFixed(2)}` : '',
      what: bad || (many ? `${['Two', 'Three', 'Four'][news.length - 2] ?? 'Many'} changes` : news[0] ?? ''), now, before: many ? null : was,
    };
    this.runs++;
    if (!bad) { b.save.pulls = [...b.save.pulls, now].slice(-RUNS); b.keep(); }
    b.face.card(this.last); b.face.note(1047, .1, .5);
    this.to('card'); this.let = false;
  }
  /** The card stays up while he coasts. It goes by itself, or as soon as he opens the throttle again. */
  private coast(a: number) {
    const open = this.bay.sim.controls.throttle > .5;
    if (this.t > 3) this.leave(); else this.ghost?.ride(a, 0);
    if (!open) this.let = true;
    if (this.t > SHOWN || (this.let && open && this.t > 2.5)) this.off();
  }
  /** Everything of the strip is off the water and off the screen. */
  private off() {
    this.leave();
    if (!this.state) return;
    if (this.state === 'card') this.bay.face.card(null);
    this.to(''); this.on = false; this.bay.acts.hold = this.bay.week.on;
  }
  private leave() { this.ghost?.end(); this.ghost = null; }
  private to(s: Strip['state']) { this.state = s; this.t = 0; }

  /** Out on the bay his best run from 20 to 65 is written down as he rides it, so that the very first time on the strip there is somebody to race. */
  private write(m: Ski, dt: number) {
    const b = this.bay, had = b.save.pulls, first = had[0], still = !had.length || (had.length === 1 && whole(first) && fromBay(first));
    if (still && !this.free && this.was < FROM && m.speed >= FROM && m.throttle > .6) { this.free = new Tape(); this.went = 0; }
    this.was = m.speed;
    const q = this.free;
    if (!q) return;
    if (q.n) this.went += m.speed * dt;
    // Past 65 it goes on for as long as he stays flat out: a wake or a bend ends it.
    if (m.throttle > .6 && m.speed > FROM * .9 && this.went < STRIP.long && !(q.run && m.speed < q.top - 1)) { q.tick(this.went, m.speed); return; }
    this.free = null;
    if (q.run && (!first || q.run < first.run)) { b.save.pulls = [q.pull(b)]; b.keep(); }
  }
  board(): Board | null { return null; }
}
