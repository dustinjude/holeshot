// A boat with nobody aboard, flat out in a circle, and Kesia on the back seat who has to step across. See docs/GAME.md.
import { Act, type State } from '../director.ts';

export class Round extends Act {
  readonly key = 'round';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
