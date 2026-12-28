// The week's story, one beat after the other. A beat begins when the day has come to it and he is where it can happen; it is written as a script (beats.ts) that waits
// for lines, for answers and for places. Closing the page in the middle of one starts that one again next time.
import { type Bay, type Board } from '../game/bay.ts';
import { type Day, type Light } from '../game/save.ts';
import { type Play, Script } from '../game/script.ts';
import { BEATS } from './beats.ts';

export interface Beat {
  key: string;
  day: Day; light: Light;
  /** Stands on the dark picture when the light turns to it: "Friday". */
  title?: string;
  /** It can begin here and now. Left out: at once. */
  when?(b: Bay): boolean;
  /** Plays it. Everything it puts on the water through `s` is taken away again at the end, also when it is broken off. */
  play(s: Script, b: Bay): Play;
  /** The beat after it; left out, the next in the list. */
  next?(b: Bay): string;
  /** Broken off, by a race or by going somewhere else, it counts as over. Left out: it begins again the next time it can. */
  once?: boolean;
  /** The patrol and everything else keeps away while it is played. */
  quiet?: boolean;
  /** It may also begin while he is tied up. */
  tied?: boolean;
}

export class Week {
  /** The beat being played. */
  now: Beat | null = null;
  private bay: Bay;
  private script: Script | null = null;
  constructor(bay: Bay) { this.bay = bay; }
  get on() { return !!this.now; }
  /** The patrol and everything else keeps away. A beat begins as it says; its script can change it on the way. */
  quiet = false;
  /** What a beat wants in the corner of the screen. */
  board: Board | null = null;
  /** The beat the week has come to, played or waiting. */
  get due() { return BEATS.find(q => q.key === this.bay.save.step) ?? null; }

  tick(_dt: number) {
    const b = this.bay, q = this.due;
    if (this.now || !q || b.racing.over > 0 || (b.busy && !(q.tied && b.busy === 'tied' && !b.docks.going)) || (q.when && !q.when(b))) return;
    this.play(q);
  }
  /** Leaves this part of the story and goes on to the next one, from the menu. */
  skip() { const q = this.due; this.cut(); if (q && this.due === q) this.to(q.next?.(this.bay) ?? BEATS[BEATS.indexOf(q) + 1]?.key ?? 'done'); }
  /** Goes to a beat at once: the light turns to its hour. */
  to(key: string) {
    const b = this.bay, q = BEATS.find(e => e.key === key);
    this.cut(); b.save.step = key;
    if (q) { b.save.day = q.day; if (b.save.light !== q.light || q.title) { b.save.light = q.light; b.save.hour = ''; b.face.light(q.light, q.title); } }
    b.keep();
  }
  private play(q: Beat) {
    const b = this.bay, s = this.script = new Script(b);
    s.after(() => { this.board = null; });
    // Whoever skips ahead in the menu has met on Thursday whom everybody meets on Thursday.
    if (q.day !== 'thu') for (const w of ['kesia', 'linwood', 'renan']) b.meet(w);
    this.now = q; this.quiet = !!q.quiet; b.acts.hold = true;
    s.start(() => q.play(s, b), whole => {
      if (this.script !== s) return;
      this.now = this.script = null; this.quiet = b.acts.hold = false;
      // A beat with a mistake in it is passed over: he must never be stuck in one.
      if (whole || s.broke) this.to(q.next?.(b) ?? BEATS[BEATS.indexOf(q) + 1]?.key ?? 'done');
    });
  }
  /** Breaks off what is being played. It begins again the next time it can. */
  cut() {
    const s = this.script, q = this.now;
    if (!s || !q) return;
    this.now = this.script = null; this.quiet = this.bay.acts.hold = false; s.cut(); this.bay.voice.stop();
    if (q.once) this.to(q.next?.(this.bay) ?? BEATS[BEATS.indexOf(q) + 1]?.key ?? 'done');
  }
}
