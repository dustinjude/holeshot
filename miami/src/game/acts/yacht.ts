// The white yacht and the money on her wake: the longer in the air, the more. See docs/GAME.md, "What comes up on the water".
//   given.most   the most it pays this time, dollars (40 before the first Friday)
// 'won': he took money off her. 'lost': he landed on his nose and it was gone. 'no': he never jumped.
import { Act, type State } from '../director.ts';

export class Yacht extends Act {
  readonly key = 'yacht';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
