import { FRONT, clamp } from './core.generated.js';
import type { RaceSession } from './session.ts';

// Time the first crossing of each cross-course plane, independent of grid slot
// or racing line. The last plane is the actual buoy split, down to the sub-tick.
export class SplitTrace {
  previous: number | null = null;
  previousReact: number | null = null;
  delta: number | null = null;

  private key: string;
  private end: number;
  private times: number[] = [];
  private reference: number[] | null = null;
  private lastTime = 0;
  private lastProgress = 0;
  private invalid = false;
  private done = false;

  get eligible(): boolean {
    return this.done && !this.invalid && this.times.length > 0;
  }

  constructor(session: RaceSession) {
    const { cfg, wd, pl } = session;
    this.key = `holeshot.sprint.${cfg.siteId}.${cfg.rev}.${cfg.craftIdx}`;
    const gate = wd.turns[pl.tn % wd.turns.length];
    this.end = gate ? (gate.idx - FRONT + wd.N) % wd.N : 0;
    if (!session.sprint || !this.end) return;
    try {
      const best = Number(localStorage.getItem(this.key));
      if (!(best > 0 && Number.isFinite(best))) return;
      this.previous = best;
      // Older builds store only the final split. Never compare to an orphaned trace.
      const t = JSON.parse(localStorage.getItem(this.key + '.trace1') || 'null');
      if (Array.isArray(t) && t.length === this.end + 1 && t[this.end] === best &&
          t.every((v, i) => Number.isFinite(v) && v >= 0 && (!i || v >= t[i-1]))) {
        this.reference = t;
        this.previousReact = t[0];
      }
    } catch { /* Final times still work with no comparison data. */ }
  }

  step(session: RaceSession): void {
    if (this.done || !session.sprint || !this.end) return;
    const { wd, pl, stats, mode, sprint } = session;
    this.done = mode === 'done'; // The post-finish coast switches to autopilot.
    this.invalid ||= pl.ai || stats.jumped || stats.late || !!stats.off || !!pl.resc || pl.out > 0;
    if (this.invalid || stats.react == null || mode === 'count') {
      this.delta = null;
      return;
    }
    if (this.done) {
      if (!this.times.length) return;
      this.delta = sprint.rank && this.previous != null ? session.finT - this.previous : null;
      if (sprint.rank) this.sample(this.end, session.finT);
      else this.invalid = true;
      return;
    }
    if (!this.times.length) {
      this.times.push(stats.react);
      this.lastTime = stats.react;
    }

    // Interpolate between adjacent tangent planes so a wider line through a
    // bend doesn't falsely register as being ahead through distance travelled.
    const p = wd.path[pl.idx];
    const d = (pl.x - p.x) * p.tx + (pl.y - p.y) * p.ty;
    const dir = d >= 0 ? 1 : -1;
    const q = wd.path[(pl.idx + dir + wd.N) % wd.N];
    const e = (pl.x - q.x) * q.tx + (pl.y - q.y) * q.ty;
    const fraction = d === e ? 0 : clamp(d / (d - e), 0, 1);
    const progress = clamp(pl.lap * wd.N + pl.idx - FRONT + dir * fraction, 0, this.end);
    this.sample(progress, wd.t);
    if (!this.reference) return;
    // Hold the reaction split during the first few metres of acceleration.
    const i = Math.min(Math.floor(progress), this.end - 1);
    const a = this.reference[i], b = this.reference[i+1];
    this.delta = i === 0 ? stats.react - a : wd.t - (a + (b - a) * (progress - i));
  }

  private sample(progress: number, time: number): void {
    while (this.times.length <= progress && this.times.length < this.end) {
      const t = (this.times.length - this.lastProgress) / (progress - this.lastProgress);
      this.times.push(this.lastTime + t * (time - this.lastTime));
    }
    this.lastTime = time;
    this.lastProgress = progress;
  }

  finish(session: RaceSession): void {
    if (!this.eligible || !session.sprint?.record || this.times.length !== this.end) return;
    try {
      if (Number(localStorage.getItem(this.key)) !== session.finT) return;
      localStorage.setItem(this.key + '.trace1', JSON.stringify([...this.times, session.finT]));
    } catch { /* Quota or storage restrictions must never break results. */ }
  }
}
