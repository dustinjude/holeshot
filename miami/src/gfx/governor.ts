// Keeps the picture smooth on whatever phone it runs on, by drawing fewer or more pixels. It only ever sees the time between pictures, so it has to find things out by
// trying: a step down is kept only if it made the pictures come faster, and a step up only if they still come on time. Quick to go down, slow to go up. It knows nothing of the
// page or the graphics card, so it can be tried in Node.
export interface Limits { most: number; least: number; start: number }
/** What the governor is doing, for a read-out. `cap`: something other than drawing holds the rate down (a phone saving power shows 30 a second whatever is drawn). */
export interface Running { density: number; samples: number; ms: number; late: number; state: 'steady' | 'down' | 'up' | 'cap' | 'held'; why: string }

const N = 48;                       // pictures looked at before deciding, a little under a second
export class Governor {
  readonly now: Running;
  /** Off when somebody has set the density by hand. */ on = true;
  private t = new Float32Array(N); private sorted = new Float32Array(N); private n = 0; private took = 0; private skip = 20;
  private calm = 0;                 // seconds of pictures on time
  private wait = 8;                 // how long to be calm before trying more
  private best = 1000 / 60;         // the time between pictures this screen can do, learnt from the best stretch so far
  private trial: { from: number; ms: number; up: boolean } | null = null; private rest = 0; private hold = 45;
  private lim: Limits;
  constructor(lim: Limits, samples: number) { this.lim = lim; this.now = { density: lim.start, samples, ms: 0, late: 0, state: 'steady', why: '' }; }

  /** Tell it how long the last picture took, in milliseconds. True when the density or the smoothing changed. */
  frame(ms: number): boolean {
    if (ms > 250) { this.n = this.took = 0; this.skip = 20; this.trial = null; return false; }      // a pause, another tab, a load: not the picture's fault
    if (this.skip > 0) { this.skip--; return false; }
    this.t[this.n++] = ms; this.took += ms; this.rest = Math.max(0, this.rest - ms / 1000);
    // Three quarters of a second is enough to act on, however few pictures came in it.
    if (this.n < N && (this.took < 750 || this.n < 16)) return false;
    const n = this.n, took = this.took, a = this.sorted.subarray(0, n); a.set(this.t.subarray(0, n)); a.sort(); this.n = this.took = 0;
    const mid = a[n >> 1], slow = a[Math.floor(n * .85)], r = this.now; r.ms = mid; r.late = slow;
    const goal = Math.max(this.best, 1000 / 60), onTime = mid < goal * 1.07 && slow < goal * 1.45;
    if (!this.on) { r.state = 'held'; return false; }
    if (this.trial) { const back = this.judge(mid, onTime); if (back !== null) return back; }
    if (onTime) {
      this.calm += took / 1000; r.state = 'steady';
      if (this.calm > this.wait && this.rest <= 0 && r.density < this.lim.most - .01) { this.trial = { from: r.density, ms: mid, up: true }; this.calm = 0;
        return this.set(r.density + .07, 'up', 'on time for a while'); }
      return false;
    }
    this.calm = 0; if (this.rest > 0) return false;
    // A screen shows a picture that is a little late a whole step late, so the time says little about how much too slow it is: feel the way down.
    if (r.density > this.lim.least + .01) { this.trial = { from: r.density, ms: mid, up: false };
      return this.set(r.density - (mid > goal * 1.4 ? .25 : .12), 'down', `pictures ${mid.toFixed(1)} ms apart`); }
    if (r.samples > 2) { r.samples = 2; this.skip = 30; r.why = 'half the edge smoothing: fewer pixels were not enough'; return true; }
    this.rest = 30; r.why = 'already at the least'; return false;
  }
  private set(d: number, state: Running['state'], why: string) { const r = this.now, was = r.density;
    r.density = Math.round(Math.min(this.lim.most, Math.max(this.lim.least, d)) * 64) / 64; r.state = state; r.why = why; this.skip = 6; return r.density !== was; }
  // Was the last step worth it? Null: carry on as usual.
  private judge(mid: number, onTime: boolean): boolean | null {
    const t = this.trial!, r = this.now; this.trial = null;
    if (t.up) { if (onTime) { this.wait = Math.max(8, this.wait * .8); return null; } this.wait = Math.min(120, this.wait * 2.5); this.calm = 0;
      return this.set(t.from, 'down', 'that was too much'); }
    if (onTime || mid < t.ms * .95) return null;                                     // it helped: go on from here
    if (r.density > this.lim.least + .01) { this.trial = t; return this.set(r.density - .25, 'down', 'not enough yet'); }
    // Nothing helped, down to the least there is. Either it is the processor, or the phone has capped the rate. Take the pixels back and leave it alone for a while.
    this.rest = this.hold; this.hold = Math.min(400, this.hold * 2); this.calm = 0; this.set(t.from, 'cap', 'fewer pixels did not help'); return true;
  }
}
