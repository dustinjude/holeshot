// What comes up on the water, and when. One thing at a time, never two of a kind running, with quiet in between; a no makes it wait longer.
// Each thing is an Act in a file of its own (acts/). This only decides which one may begin, keeps the count of how each has gone, and clears up behind it.
import { MPH, type Controls } from '../core/types.ts';
import { type Bay, type Board } from './bay.ts';
import { type Count } from './save.ts';
import { Things } from './script.ts';

/** How a thing ended: he did it, it went wrong, he did not want it, or it was simply over. */
export type How = 'won' | 'lost' | 'no' | 'over';
/** Where it stands: nobody has asked yet or he has not answered ('offer'), he is in it ('on'), or it is over. */
export type State = 'offer' | 'on' | How;

/** One thing that can come up. Whatever it puts on the water through `on` (script.ts) is taken away again when it ends. */
export abstract class Act {
  abstract readonly key: string;
  /** A big one: only one of these every four minutes, and quiet before and after. */
  readonly big: boolean = false;
  /** The patrol leaves him alone while he is in it. */
  readonly quiet: boolean = false;
  protected b!: Bay;
  protected on!: Things;
  /** How it has gone so far: `n` is how often it has come up, this time included. */
  protected c!: Count;
  /** What the story, or a test, wants of it this time. Empty when the director picked it. */
  protected given: Record<string, unknown> = {};

  /** Could it begin now, and how gladly: 0 no, 1 as well as anything. Asked twice a second; it must not change anything. */
  abstract fits(b: Bay, c: Readonly<Count>): number;
  /** Puts its things on the water, all of it through `this.on`. */
  protected abstract lay(): void;
  /** Once a tick while it is out. */
  abstract tick(dt: number): State;
  /** Anything else to put right at the end, whatever way it came: he may also have been put somewhere else in the middle of it. */
  protected clear(_how: State) { /* nothing */ }
  /** What his thumbs come to while it goes on. */
  hands(c: Controls): Controls { return c; }
  board(): Board | null { return null; }

  begin(b: Bay, c: Count, given: Record<string, unknown> = {}) { this.b = b; this.c = c; this.given = given; this.on = new Things(b); this.lay(); }
  end(how: State) { this.clear(how); this.on.end(); }
}

const FIRST = 40, GAP = [75, 100];            // seconds before the first thing of a visit, and between two
const REST = [25, 45];                        // of these, how many are quiet at least: after anything, after a big one
const BIG = 240;                              // seconds between two big ones
const NO = 45, ENOUGH = 180;                  // each no adds so much; three in a row and it leaves him alone this long

export class Director {
  readonly acts: Act[];
  now: Act | null = null;
  state: State = 'over';
  /** Nothing new begins while somebody holds this: the story has the water. */
  hold = false;
  private bay: Bay;
  private wait = FIRST; private noes = 0; private last = ''; private big = 0; private n = 0;

  constructor(bay: Bay, acts: Act[]) { this.bay = bay; this.acts = acts; }
  /** He is in the middle of one. An offer does not count: he may still just ride on. */
  get on() { return !!this.now && this.state === 'on'; }
  get quiet() { return !!this.now?.quiet && this.state === 'on'; }
  hands(c: Controls) { return this.now ? this.now.hands(c) : c; }
  board() { return this.now?.board() ?? null; }
  count(k: string): Count { return this.bay.save.acts[k] ??= { n: 0, last: '', off: 0 }; }

  /** Begins this one now, whatever the rules say: from the story, from the menu, or in a test. `given` is for that one alone: see its own file. */
  start(k: string, given: Record<string, unknown> = {}) {
    const a = this.acts.find(q => q.key === k);
    if (!a) return false;
    this.end();
    const c = this.count(k);
    c.n++; this.now = a; this.state = 'offer'; a.begin(this.bay, c, given);
    return true;
  }
  /** Breaks off whatever is going on. */
  end(how: State = 'over') {
    const a = this.now;
    if (!a) return;
    this.now = null; this.state = how; a.end(how);
  }

  tick(dt: number) {
    const b = this.bay, a = this.now;
    this.big = Math.max(0, this.big - dt);
    if (a) {
      const s = a.tick(dt);
      if (this.now !== a) return;                                    // it was broken off from inside
      this.state = s;
      if (s === 'offer' || s === 'on') return;
      this.over(a, s);
      return;
    }
    if (this.hold || b.busy || b.racing.lap.on || b.racing.crew.sprint) return;
    this.wait -= dt;
    if (this.wait > 0 || ++this.n % 30 || !this.room()) return;
    const list = this.acts.map(q => ({ q, v: q.key === this.last || (q.big && this.big > 0) || this.count(q.key).off > 0 ? 0 : q.fits(b, this.count(q.key)) })).filter(e => e.v > 0);
    if (!list.length) return;
    let at = Math.random() * list.reduce((n, e) => n + e.v, 0);
    this.start((list.find(e => (at -= e.v) <= 0) ?? list[list.length - 1]).q.key);
  }
  private over(a: Act, how: State) {
    const c = this.count(a.key);
    c.last = how; this.last = a.key;
    if (a.big) this.big = BIG;
    this.wait = Math.max(REST[a.big ? 1 : 0], GAP[0] + Math.random() * (GAP[1] - GAP[0]));
    if (how === 'no') { c.off = 2; this.noes++; this.wait += NO * this.noes; if (this.noes >= 3) { this.wait = ENOUGH; this.noes = 0; } } else this.noes = 0;
    this.end(how); this.bay.keep();
  }
  /** The water is right for something new: he is under way, in deep enough water, clear of the bridges, and not in the air. */
  private room() {
    const m = this.bay.me, w = this.bay.sim.world;
    return m.speed > 15 * MPH && m.air < .1 && w.depth(m.x, m.z) > .7 && w.open(m.x, m.z, 20);
  }
  /** A new visit: what he refused comes a visit nearer again. */
  visit() { for (const c of Object.values(this.bay.save.acts)) c.off = Math.max(0, c.off - 1); this.wait = FIRST; }
}
