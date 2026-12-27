// A boat with nobody aboard, flat out in a circle, and Kesia on his back seat who has to step across. See docs/GAME.md, "The first ten minutes" and "What comes up on the water".
//   given.story  Thursday: the circle is round (-360,1040), and she waits on a dead ski at its edge with one arm up. Otherwise from week 2, at (-600,-360).
// 'won': she killed the engine. 'lost': it ran into something. 'no': he left her there. Notes the deed 'runaway': 'saved' | 'sunk' | 'ignored'.
import { Act, type State } from '../director.ts';

export class Round extends Act {
  readonly key = 'round';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
