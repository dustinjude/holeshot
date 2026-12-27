// What an event or a piece of the story may do to the bay, with a memory: whatever it has put on the water is taken away again when it is over, however that came about.
import { type Helm } from '../core/helm.ts';
import { TICK } from '../core/sea.ts';
import { type Ski } from '../core/craft.ts';
import { lookNamed } from '../gfx/skis/looks.ts';
import { type Band, type Person } from '../core/types.ts';
import { type Bay, type Heard, type Mark, type Noise, type Scene, type Shot } from './bay.ts';
import { DOCKS } from './docks.ts';
import { type Mind } from './sim.ts';

export class Things {
  protected b: Bay;
  private undo: (() => void)[] = [];
  constructor(b: Bay) { this.b = b; }
  /** Runs this when it is over. The newest goes first. */
  after(f: () => void) { this.undo.push(f); }
  /** Another rider. `mind` steers it; `look` is a name in LOOKS, or its place there. */
  ski(x: number, z: number, yaw: number, speed: number, look: number | string, mind: Mind, cls = 'stock'): Ski {
    const s = this.b.sim.rival(x, z, yaw, speed, typeof look === 'string' ? lookNamed(look) : look, mind, cls); this.after(() => this.b.sim.gone(s)); return s;
  }
  /** A boat to be steered: see core/helm.ts. */
  boat(kind: string, x: number, z: number, yaw: number, speed = 0): Helm { const h = this.b.sim.boat(kind, x, z, yaw, speed); this.after(() => this.b.sim.sink(h)); return h; }
  person(p: Omit<Person, 'since'>): Person { const q = this.b.sim.person(p); this.after(() => this.b.sim.leave(q)); return q; }
  /** A sound from out there; see Face.play. */
  play(name: Heard, at?: () => { x: number; z: number }, loud?: number): Noise { const n = this.b.face.play(name, at, loud); this.after(() => n.stop()); return n; }
  /** A band of colour round a post, for as long as this lasts. What stays for good goes in save.marks instead (see game/gaps.ts). */
  band(b: Band) { this.b.sim.bands.push(b); this.after(() => { const l = this.b.sim.bands, i = l.indexOf(b); if (i >= 0) l.splice(i, 1); }); }
  /** Points the marker at a place, or at nothing. */
  mark(m: Mark | null) { const b = this.b, was = b.mark; b.mark = m; if (m && !was) this.after(() => { b.mark = null; }); }
  /** Somebody of the story is out here now: they see what he does near them. `where` is a ski, a boat or a spot, and is looked at as it moves. */
  out(who: string, where: { x: number; z: number }) { this.b.out[who] = where; this.after(() => { delete this.b.out[who]; }); }
  /** Takes the camera away from behind the ski, or gives it back (null). */
  shot(s: Shot | null, glide?: number) { this.b.face.shot(s, glide); if (s) this.after(() => this.b.face.shot(null)); }
  /** Takes everything away. */
  end() { const u = this.undo.reverse(); this.undo = []; for (const f of u) f(); }
}

/** Something written down as a script: a generator (function*) that is moved on once a tick. `yield` alone waits for the next tick; everything that takes longer is
 *  a `yield*` of one of the helpers in Script: `yield* s.near(x, z, 20)`, `yield* s.tell(['k1'])`, `const a = yield* s.scene({...})`. */
export type Play<T = void> = Generator<undefined, T, undefined>;
export type Written = (s: Script, b: Bay) => Play | void;

/** One of them being played. Once it is broken off it never goes on, and everything it had put down is gone. */
export class Script extends Things {
  dead = false;
  /** It stopped because of a mistake in it, not because it was broken off. */
  broke = false;
  private play$: Play | null = null;
  private busy = false;
  private then: ((whole: boolean) => void) | undefined;

  /** Begins it. `then` hears whether it got to its end. */
  start(f: Written, then?: (whole: boolean) => void) {
    this.then = then; this.b.scripts.add(this);
    this.go(() => { this.play$ = f(this, this.b) ?? null; return !this.play$; });
    return this;
  }
  /** Once a tick. */
  tick() { if (!this.dead && this.play$) this.go(() => !!this.play$!.next().done); }
  private go(f: () => boolean) {
    this.busy = true;
    let over = false;
    try { over = f(); } catch (e) { this.broke = true; console.error(`a script broke: ${(e as Error)?.stack ?? e}`); }
    this.busy = false;
    if (over || this.broke || this.dead) this.stop(over && !this.dead);
  }
  /** Breaks it off. */
  cut() { if (this.dead) return; this.dead = true; if (!this.busy) this.stop(false); }
  private stop(whole: boolean) {
    this.dead = true; this.b.scripts.delete(this);
    try { this.play$?.return(); } catch (e) { console.error(`a script broke at its end: ${(e as Error)?.stack ?? e}`); }
    this.play$ = null; this.end();
    const t = this.then; this.then = undefined; t?.(whole);
  }

  /** Waits until something is so. False if that took longer than `secs`. */
  *until(is: () => boolean, secs = 1e9): Play<boolean> { for (;;) { if (is()) return true; if ((secs -= TICK) <= 0) return false; yield; } }
  *pause(secs: number): Play { yield* this.until(() => false, secs); }
  /** Until he is within `r` metres of a spot, or of something that moves. */
  *near(at: { x: number; z: number }, r: number, secs?: number): Play<boolean> { return yield* this.until(() => Math.hypot(this.b.me.x - at.x, this.b.me.z - at.z) < r, secs); }
  /** Has these lines said, each as soon as he can listen, and waits for the end of the last. `soon`: how long a line may wait for calm water, seconds. */
  *tell(keys: string[], o?: { gap?: number; soon?: number }): Play { const t = this.b.voice.tell(keys, o); try { while (!t.over) yield; } finally { t.cut(); } }
  /** Until he is tied up at home, with the marker on it. He stays tied up until this script is over, or until `b.docks.stay` is false again. */
  *home(word = 'Home'): Play {
    const b = this.b, h = DOCKS[0];
    if (b.docks.tied?.key !== 'home') { this.mark({ x: h.x, z: h.z, word }); yield* this.until(() => b.docks.tied?.key === 'home'); this.mark(null); }
    b.docks.stay = true; this.after(() => { b.docks.stay = false; });
    while (b.docks.going) yield;
  }
  /** Behind the dark picture of a new day: he is at his dock when it clears. */
  *wake(): Play {
    const b = this.b;
    yield* this.pause(.7);
    if (b.docks.tied?.key !== 'home') { b.docks.tie(DOCKS[0]); b.face.snap(); }
    yield* this.home();
    yield* this.pause(1.6);
  }
  /** Shows a still and waits for the answer: the `to` of what was tapped, '' if there was nothing to answer. */
  *scene(s: Scene): Play<string> {
    const v = this.b.voice, o = this.b.face.scene(s);
    if (v.busy) v.quiet();
    v.hold = true;
    try { while (o.answer === null) yield; return o.answer; } finally { v.hold = false; o.shut(); }
  }
  /** Several at once, until all of them are over, */
  *all(...p: Play<unknown>[]): Play { try { for (let l = p; l.length;) { l = l.filter(q => !q.next().done); if (l.length) yield; } } finally { for (const q of p) q.return(undefined); } }
  /** or until the first of them is: the others are broken off. Gives which one that was. */
  *any(...p: Play<unknown>[]): Play<number> { try { for (;;) { const i = p.findIndex(q => q.next().done); if (i >= 0) return i; yield; } } finally { for (const q of p) q.return(undefined); } }
}
