// The white yacht and the money on her wake: the longer in the air, the more. See docs/GAME.md.
import { Act, type State } from '../director.ts';

export class Yacht extends Act {
  readonly key = 'yacht';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
