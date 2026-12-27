// The cruise ship leaves at dusk, and there is a slot of water between her side and the shore. See docs/GAME.md.
import { Act, type State } from '../director.ts';

export class Ship extends Act {
  readonly key = 'ship';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
