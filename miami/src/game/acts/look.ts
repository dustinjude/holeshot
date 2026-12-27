// Kesia comes level, points at a gap and goes: whoever is through first. See docs/GAME.md, "The first ten minutes" and "What comes up on the water". Never "no" by a menu: he says no by riding on.
//   given.first  Thursday, the very first thing of the game: from the port to the first bridge, 301 m. `k-paid`, `k-first`, she goes; then `k-shame` or `k-more`, `k-ahead` as she peels away. No money.
//   given.gap    this gap and no other, by its key in game/gaps.ts (for tests)
//   given.hull   her ski this time, a name in LOOKS that begins with 'kesia'
// 'won': he was first. 'lost': she was. 'no': he never went. The post at the gap keeps the winner's colour: save.marks[gap] = 'you' | 'kesia'.
import { Act, type State } from '../director.ts';

export class Look extends Act {
  readonly key = 'look';
  fits() { return 0; }                          // still to come
  protected lay() { /* still to come */ }
  tick(): State { return 'over'; }
}
