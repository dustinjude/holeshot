// The radio on his ski: songs made for this game, one after another, that step back whenever somebody speaks.
import { type Sound } from './sound.ts';

export class Station {
  /** Switched on in the menu. */
  on = true;
  constructor(_sound: Sound, _base: string) { /* still to come */ }
  /** Plays this song from its beginning; '' lets the radio choose. */
  play(_key: string) { /* still to come */ }
  /** Once a frame: somebody is speaking, or something loud goes on, and the music steps back. */
  update(_dt: number, _speaking: boolean) { /* still to come */ }
}
