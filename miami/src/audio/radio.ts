// Voices on the radio. The files already sound like a radio (tools/voice/cut.py sees to that), so playing one only needs the ride turned down under it.
// The words are always shown as well, because half the time a phone is played without sound.
import VOICES from '../game/voices.json';
import { type Sound } from './sound.ts';

/** One line: who speaks, the words, and how long the recording is. */
export interface Voice { who: string; text: string; secs: number }
const ALL = VOICES as Record<string, Voice>;

export class Radio {
  private sound: Sound;
  private show: (who: string, text: string) => void;
  private base: string;
  private clips = new Map<string, AudioBuffer>();
  private asked = false;
  private said = '';                         // the last line, so that the same one is not said twice in a row
  private left = 0;                          // seconds until the one being said is over
  private gap = 0;                           // and some quiet after it

  constructor(sound: Sound, base: string, show: (who: string, text: string) => void) { this.sound = sound; this.base = base; this.show = show; }

  /** Fetches the recordings. Called once the ride has begun, so that nobody waits for them. */
  load() {
    if (this.asked) return;
    this.asked = true;
    for (const k of Object.keys(ALL)) {
      fetch(`${this.base}voice/${k}.mp3`)
        .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
        .then(b => this.sound.decode(b))
        .then(b => { if (b) this.clips.set(k, b); })
        .catch(() => { /* the words are still shown */ });
    }
  }

  /** Says one of these. While somebody is speaking nothing else is said, unless it `must` be. Gives whether it was said. */
  say(keys: string[], must = false) {
    if ((this.left > 0 || this.gap > 0) && !must) return false;
    const list = keys.filter(k => k in ALL), k = list.find((q, i) => q !== this.said && (i === list.length - 1 || Math.random() < 1 / (list.length - i))) ?? list[0];
    if (!k) return false;
    const v = ALL[k], b = this.clips.get(k);
    this.said = k;
    this.sound.speak(b ?? null);
    this.left = b?.duration ?? 1.2 + v.text.length * .055;
    this.gap = 1.2;
    this.show(v.who, v.text);
    return true;
  }
  /** Once a frame. */
  update(dt: number) {
    if (this.left > 0) { this.left -= dt; if (this.left <= 0) this.show('', ''); return; }
    this.gap = Math.max(0, this.gap - dt);
  }
  /** Cut off: a race begins, or the page is left. */
  stop() { this.sound.speak(null); this.left = this.gap = 0; this.show('', ''); }
}
