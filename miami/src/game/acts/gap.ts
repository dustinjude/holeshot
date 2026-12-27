// Linwood learns: the third time Forty gets away through the same gap, the grey boat is lying in it with its lights off. See docs/GAME.md, "What comes up on the water".
//   given.gap    this one, by its key in game/gaps.ts (for tests)
// 'won': past him and away. 'lost': he has him. 'no': he turned round in time.
import { Act, type State } from '../director.ts';

export class Gap extends Act {
  readonly key = 'gap';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
