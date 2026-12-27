// Where he can tie up. Come in slowly, stop beside the dock for a moment and the ski is on its lines; open the throttle and it is off them again.
// Time in the story only moves on when he does this or finishes a race.
import { MPH } from '../core/types.ts';
import { type Bay } from './bay.ts';
import { type Play, Script } from './script.ts';

export interface Dock { key: string; name: string; x: number; z: number; yaw: number; near: number }
/** His own has a boat lift beside it, whose four posts he lies between; from its end it is an eighth of a mile to the low bridge. */
export const DOCKS: Dock[] = [
  { key: 'home', name: 'Your dock', x: -80.4, z: -111.4, yaw: 115 * Math.PI / 180, near: 10 },
];

export class Docks {
  tied: Dock | null = null;
  /** What happens at a dock once he is tied up: set by whoever has something there (the shop, the story). Riding off waits until it is over. */
  readonly there: ((d: Dock, s: Script, b: Bay) => Play | void)[] = [];
  private bay: Bay;
  private script: Script | null = null;
  private stood = 0; private left: Dock | null = null; private open = 0; private told = false;
  /** Something is still going on at this dock: he cannot ride off yet. `stay` is the same, set by the story for as long as it talks to him here. */
  going = false; stay = false;

  constructor(bay: Bay) { this.bay = bay; }
  /** The dock he is close to, if there is one. */
  beside() { const m = this.bay.me; return DOCKS.find(d => Math.hypot(d.x - m.x, d.z - m.z) < d.near) ?? null; }

  tick(dt: number) {
    const b = this.bay, m = b.me;
    if (this.tied) {
      // With the easy controls the throttle is always open, so there it is a side held down that takes him off.
      const go = b.easy ? Math.abs(b.asked.steer) > .4 : b.asked.throttle > .5;
      this.open = go && !this.going && !this.stay && !b.face.reading ? this.open + dt : 0;
      if (this.open > .35) this.cast();
      return;
    }
    const d = this.beside();
    if (!d) { this.left = null; this.told = false; }
    if (!d || d === this.left || b.busy === 'race' || b.busy === 'chase' || b.busy === 'act') { this.stood = 0; return; }
    if (!this.told && m.speed < 20) { this.told = true; b.face.say(d.name, 'Stop here to tie up', 2.2); }
    // Slow, and no thumb on the throttle: he means to stay.
    this.stood = m.speed < 5 * MPH && b.asked.throttle < .3 ? this.stood + dt : 0;
    if (this.stood > .6) this.tie(d);
  }
  tie(d: Dock) {
    const b = this.bay, s = b.save;
    this.stood = 0; this.tied = d; this.open = 0; this.going = true;
    b.acts.end(); b.me.place(d.x, d.z, d.yaw);
    if (d.key === 'home' && s.carry) { const n = s.carry; s.carry = 0; b.pay(n, 'Safe at home'); }
    b.keep();
    const there = this.there, q = this.script = new Script(b);
    q.start(function* () { for (const f of there) { const p = f(d, q, b); if (p) yield* p; } }, () => { if (this.script === q) { this.going = false; this.script = null; } });
  }
  /** Off the lines and out. */
  cast() { this.left = this.tied; this.tied = null; this.going = this.stay = false; this.script?.cut(); this.script = null; this.bay.face.shot(null, .8); this.bay.face.shut(); }
}
