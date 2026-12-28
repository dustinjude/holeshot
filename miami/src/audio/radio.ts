// The recordings of what people say. Which line is said when is decided in game/voice.ts; this only fetches the files and plays them.
// A line over the radio already sounds like one (tools/voice/cut.py sees to that); one from close by is a clean recording, and comes from where the speaker is.
import { ALL } from '../game/voice.ts';
import { type Sound } from './sound.ts';

export class Radio {
  private sound: Sound;
  private base: string;
  private clips = new Map<string, AudioBuffer>();
  private asked = new Set<string>();
  /** Where one of the people is, for those who speak from close by. Set by the page; nothing means right behind him. */
  from: (who: string) => { x: number; z: number } | null | undefined = () => null;

  constructor(sound: Sound, base: string) { this.sound = sound; this.base = base; }

  /** Fetches these recordings, or all there are, unless they are here already. Called once the ride has begun, so that nobody waits for them. */
  load(keys = Object.keys(ALL)) {
    for (const k of keys) {
      if (this.asked.has(k) || !ALL[k]?.secs) continue;
      this.asked.add(k);
      fetch(`${this.base}voice/${k}.mp3`)
        .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
        .then(b => this.sound.decode(b))
        .then(b => { if (b) this.clips.set(k, b); })
        .catch(() => { /* the words are still shown */ });
    }
  }
  /** Plays a line. False if there is no recording of it, or it is not here yet. */
  play(key: string) {
    const b = this.clips.get(key), l = ALL[key];
    this.sound.speak(b ?? null, l?.how === 'near' ? () => this.from(l.who) : null);
    return !!b;
  }
  stop() { this.sound.speak(null); }
}
