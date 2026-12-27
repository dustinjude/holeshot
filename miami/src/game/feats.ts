// Watches the ride for things worth a word: the run from 20 to 65, and time in the air.
import { MPH, type Craft } from '../core/types.ts';

export type Feat = { kind: 'run'; time: number; best: boolean } | { kind: 'air'; time: number; best: boolean };
const FROM = 20 * MPH, TO = 65 * MPH;

export class Feats {
  run = 0;                  // best so far, seconds; 0 before the first
  air = 0;
  private t = -1;
  private up = 0;
  private was = 0;

  tick(c: Craft, dt: number): Feat | null {
    let news: Feat | null = null;
    if (Math.abs(c.speed - this.was) > 6) { this.t = -1; this.up = 0; this.was = c.speed; return null; } // it was put somewhere else, not ridden there
    // The clock starts as the needle passes 20 with the throttle open, and stops for good if it is let go.
    if (this.was < FROM && c.speed >= FROM && c.throttle > .6) this.t = 0;
    else if (this.t >= 0) {
      this.t += dt;
      if (c.throttle < .6 || c.speed < FROM * .9 || this.t > 12) this.t = -1;
      else if (c.speed >= TO) {
        // The last step is shared out, so that the time is not rounded to a sixtieth.
        const time = this.t - dt * (c.speed - TO) / Math.max(1e-6, c.speed - this.was);
        const best = !this.run || time < this.run;
        if (best) this.run = time;
        this.t = -1;
        news = { kind: 'run', time, best };
      }
    }
    this.was = c.speed;
    if (c.air > 0) this.up = c.air;
    else if (this.up > 0) {
      if (this.up > .55) {
        const best = this.up > this.air;
        if (best) this.air = this.up;
        news = { kind: 'air', time: this.up, best };
      }
      this.up = 0;
    }
    return news;
  }
}
