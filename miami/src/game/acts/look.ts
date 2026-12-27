// Kesia comes level, points at a gap and goes: whoever is through first. See docs/GAME.md, "What comes up on the water".
import { Act, type State } from '../director.ts';

export class Look extends Act {
  readonly key = 'look';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
