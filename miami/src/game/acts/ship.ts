// The cruise ship leaves at dusk, and there is a slot of water between her and the shore that gets narrower the later he goes in. See docs/GAME.md, "The ship".
//   given.story  Thursday: she leaves now, whatever the hour, with the long horn, and the patrol keeps out of it but for the two boats that wait at the ends.
// 'won': he was through. 'over': he only watched, or turned back. Notes the deed 'ship': 'through' | 'watched'. His best time stays in save.laps.ship.
import { Act, type State } from '../director.ts';

export class Ship extends Act {
  readonly key = 'ship';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
