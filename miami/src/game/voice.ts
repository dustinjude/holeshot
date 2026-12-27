// Who says what, and when. A line is either said now, if nobody is speaking, or told: those wait their turn, and for a moment when the rider can listen.
// What a line sounds like is not known here: `speak` plays the recording if there is one, and the words are always shown as well.
import LAW from '../story/lines/law.json' with { type: 'json' };
import WATER from '../story/lines/water.json' with { type: 'json' };
import THURSDAY from '../story/lines/thursday.json' with { type: 'json' };
import FRIDAY from '../story/lines/friday.json' with { type: 'json' };
import SATURDAY from '../story/lines/saturday.json' with { type: 'json' };
import SUNDAY from '../story/lines/sunday.json' with { type: 'json' };
import { PEOPLE } from '../story/people.ts';

/** One line: who speaks, the words, how long the recording is (0: none yet), and whether it comes over the radio or from close by. */
export interface Line { who: string; text: string; secs: number; how?: 'radio' | 'near' }
export const ALL = { ...LAW, ...WATER, ...THURSDAY, ...FRIDAY, ...SATURDAY, ...SUNDAY } as Record<string, Line>;
/** How long somebody needs to say it, going by the words. */
export const length = (l: Line) => l.secs || 1.1 + l.text.length * .058;

/** How a line is shown: whose it is (by name only once he has met them), in which colour, the words, and how long it takes. */
export const shown = (key: string, met: string[]) => {
  const l = ALL[key] ?? { who: '', text: '', secs: 0 }, p = PEOPLE[l.who];
  return { who: p ? (met.includes(l.who) ? p.name : p.before) : l.who, hue: p?.hue ?? '', text: l.text, secs: length(l) };
};

export interface Speaker {
  /** Shows the words, with whose they are. Both empty: nobody is speaking any more. */
  caption(who: string, text: string, hue?: string): void;
  /** Plays the recording of a line. False if there is none. */
  speak(key: string, near: boolean): boolean;
  hush(): void;
}
/** Lines that are being told: `over` once the last one is said, or when they are cut off. */
export interface Telling { readonly over: boolean; cut(): void }
interface Told { keys: string[]; gap: number; soon: number; over: boolean }

export class Voice {
  /** Whom he has met: their names are shown from then on. */
  met: string[];
  now = '';                                   // the line being said
  /** Nobody speaks over the ski: a scene has the word. */
  hold = false;
  private out: Speaker;
  private left = 0;                           // seconds until it is over
  private gap = 0;                            // some quiet after it
  private queue: Told[] = [];
  private wait = 0;                           // how long the next told line has waited for calm water
  private last = '';
  private telling = false;                    // the line being said is one of those
  private heard = new Map<string, number>();  // how often each was said in this visit

  constructor(out: Speaker, met: string[] = []) { this.out = out; this.met = met; }
  get busy() { return this.left > 0; }
  /** Somebody is speaking, or somebody's words are waiting. */
  get full() { return this.left > 0 || this.queue.length > 0; }

  private start(k: string) {
    const l = shown(k, this.met);
    this.now = this.last = k; this.left = l.secs; this.gap = 1.1;
    this.heard.set(k, (this.heard.get(k) ?? 0) + 1);
    this.out.speak(k, ALL[k].how === 'near');
    this.out.caption(l.who, l.text, l.hue);
  }
  /** Says one of these now, the one heard least. While somebody is speaking, or a story is being told, it is not said, unless it `must` be. Gives whether it was. */
  say(keys: string[], must = false) {
    if (this.hold || (!must && (this.left > 0 || this.gap > 0 || this.queue.length))) return false;
    const list = keys.filter(k => k in ALL).sort((a, b) => (this.heard.get(a) ?? 0) - (this.heard.get(b) ?? 0)), k = list.find(q => q !== this.last) ?? list[0];
    if (!k) return false;
    this.start(k); this.telling = false;
    return true;
  }
  /** Says all of these, one after another, each as soon as the water lets him listen: after `soon` seconds it is said anyway. */
  tell(keys: string[], o: { gap?: number; soon?: number } = {}): Telling {
    const t: Told = { keys: keys.filter(k => k in ALL), gap: o.gap ?? .45, soon: o.soon ?? 6, over: false }, drop = () => this.drop(t);
    this.queue.push(t);
    return { get over() { return t.over; }, cut: drop };
  }
  private drop(t: Told) {
    if (t.over) return;
    if (this.queue[0] === t && this.telling) this.quiet();
    t.over = true; this.queue = this.queue.filter(q => q !== t);
  }
  /** Once a tick. `calm`: he could listen now. */
  tick(dt: number, calm: boolean) {
    if (this.left > 0) { this.left -= dt; if (this.left > 0) return; this.now = ''; this.out.caption('', ''); }
    this.gap = Math.max(0, this.gap - dt);
    const q = this.queue[0];
    if (!q || this.hold) return;
    if (!q.keys.length) { this.queue.shift(); this.wait = 0; q.over = true; this.telling = false; return; }
    this.wait += dt;
    if ((this.gap > 1.1 - q.gap && this.gap > 0) || (!calm && this.wait < q.soon)) return;
    this.wait = 0; this.start(q.keys.shift()!); this.telling = true;
  }
  /** Cuts off the line being said. */
  quiet() { this.out.hush(); this.left = this.gap = this.wait = 0; this.now = ''; this.telling = false; this.out.caption('', ''); }
  /** Cut off: a race begins, or the page is left. Whatever was still to be told is dropped. */
  stop() { this.quiet(); for (const t of this.queue) t.over = true; this.queue = []; }
}
