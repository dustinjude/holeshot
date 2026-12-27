// Sounds out on the water that are neither an engine nor the sea: horns, a party on a deck, somebody shouting. Each is heard from where it is, and that may move.
import { type Heard, type Noise } from '../game/bay.ts';
import { type Sound } from './sound.ts';

export class Around {
  constructor(_sound: Sound) { /* the sounds themselves are still to come */ }
  play(_name: Heard, _at?: () => { x: number; z: number }, _loud = 1): Noise { return { stop() { /* nothing is playing */ } }; }
}
