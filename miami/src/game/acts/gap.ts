// Linwood learns: the third time Forty heads for the same gap, the grey boat is lying in it with its lights off. At 130 m they come on, and there are four seconds to choose:
// past him through the five metres he leaves, or round and away. Past him he cannot turn round in there, and Forty has a good start. See docs/GAME.md, "What comes up on the
// water". How he lies there and what he does then is in patrol.ts, what he says in law.ts; law.ts also counts the ways out (save.outs). In a chase that starts near such a gap he
// lies in it from the beginning, without this.
//   given.gap    this one, by its key in game/gaps.ts (for tests)
// 'won': past him and away. 'lost': he has him. 'no': he turned round in time.
import { wrapPi } from '../../core/types.ts';
import { Act, type State } from '../director.ts';
import { type Bay } from '../bay.ts';
import { before, GAPS, gapOf, type Gap as Way } from '../gaps.ts';

const NEAR = 400, FAR = 750;                 // how far off the gap is when he lies down in it: far enough that nobody sees a dark boat come there
const HEADS = .6;                            // Forty is on his way there if it lies this nearly ahead of him, radians
const GONE = 1000, LONG = 80;                // he has gone somewhere else after all: so far away, or so many seconds later

export class Gap extends Act {
  readonly key = 'gap';
  override readonly quiet = true;
  private gap: Way | null = null;
  private t = 0;

  /** The gap that Linwood knows and that he is heading for now. */
  private ahead(b: Bay) {
    const m = b.me, go = Math.atan2(m.vz, m.vx);
    return GAPS.find(g => {
      if (!b.law.learned(g)) return false;
      const q = before(g, m.x, m.z), dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz);
      return d > NEAR && d < FAR && Math.abs(wrapPi(Math.atan2(dz, dx) - go)) < HEADS;
    }) ?? null;
  }
  fits(b: Bay) { return !b.law.patrol.rests && this.ahead(b) ? 4 : 0; }

  protected lay() {
    const g = typeof this.given.gap === 'string' ? gapOf(this.given.gap) : this.ahead(this.b);
    this.gap = g && this.b.law.lie(g.key) ? g : null; this.t = 0;
  }
  tick(dt: number): State {
    const { law, me } = this.b, g = this.gap;
    if (!g) return 'over';
    this.t += dt;
    switch (law.patrol.trap) {
      case 'dark': return this.t > LONG || Math.hypot(g.a[0] - me.x, g.a[1] - me.z) > GONE ? 'over' : 'offer';
      case 'back': return 'no';
      // Past him it goes on until they have lost him, or have him after all.
      case 'past': return law.on ? 'on' : law.last === 'away' ? 'won' : 'lost';
      case 'lit': return law.on ? 'on' : law.last === 'caught' ? 'lost' : 'over';
      default: return 'over';
    }
  }
  /** If he never came, the boat goes home again. If they are after him by now for something else, it stays where it is. */
  protected override clear() { if (!this.b.law.on) this.b.law.patrol.rise(); }
}
