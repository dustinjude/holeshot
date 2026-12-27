// A short lap of buoys on open water, with a clock. It is there to compare one way of riding with another, and to have something to chase.
import { type World } from '../core/world.ts';
import { COURSES } from './courses.ts';

/** Red buoys are turned to the left and stay on your left; yellow ones are turned to the right. */
export interface Buoy { x: number; z: number; turn: -1 | 1; gx: number; gz: number; fx: number; fz: number } // g: the way out from the buoy, across the racing line; f: the way through
export type News = { kind: 'go'; late: boolean } | { kind: 'buoy'; n: number } | { kind: 'missed' } | { kind: 'lap'; time: number; best: boolean; late: boolean } | { kind: 'off' };

const REACH = 48;           // a buoy counts when it is passed within this many metres
const LATE = 3;             // seconds added for a buoy passed on the wrong side

export class Lap {
  readonly buoys: Buoy[] = [];
  next = 0;                 // the buoy to go round now
  on = false;               // the clock is running
  time = 0;
  best = 0;
  private px = 0;
  private pz = 0;
  private away = 0;
  private fresh = false;    // the clock runs, but the first buoy has not been passed yet
  private race = false;     // in a race, wandering off does not stop the clock: the crew decides about that

  constructor(line = COURSES[0].line) {
    const n = line.length;
    for (let i = 0; i < n; i++) {
      const [x, z] = line[i], [ax, az] = line[(i + n - 1) % n], [bx, bz] = line[(i + 1) % n];
      const l1 = Math.hypot(x - ax, z - az), l2 = Math.hypot(bx - x, bz - z);
      const ux = (x - ax) / l1, uz = (z - az) / l1, vx = (bx - x) / l2, vz = (bz - z) / l2;
      const turn = ux * vz - uz * vx > 0 ? 1 : -1;
      const f = Math.hypot(ux + vx, uz + vz) || 1, fx = (ux + vx) / f, fz = (uz + vz) / f;
      // Turning right, the buoy is on your right, so the way past it is on its left side as you go through.
      this.buoys.push({ x, z, turn, gx: fz * turn, gz: -fx * turn, fx, fz });
    }
  }

  /** Every buoy has to stand in open water. Used by a test. */
  clear(w: World) { return this.buoys.every(b => w.open(b.x, b.z, 14) && w.depth(b.x, b.z) > 1); }

  /** Once a tick, with where the ski is. */
  tick(x: number, z: number, dt: number): News | null {
    const { px, pz } = this;
    this.px = x; this.pz = z;
    if (this.on) this.time += dt;
    const b = this.buoys[this.next];
    // How far through the buoy's line the ski is, before and after this tick, and on which side of the buoy.
    const t0 = (px - b.x) * b.fx + (pz - b.z) * b.fz, t1 = (x - b.x) * b.fx + (z - b.z) * b.fz;
    if (t0 < 0 && t1 >= 0 && t1 - t0 < 3) {
      const out = (x - b.x) * b.gx + (z - b.z) * b.gz;
      if (Math.abs(out) < REACH) return this.pass(out > 0);
    }
    this.away = this.on && !this.race && this.off(x, z) > 170 ? this.away + dt : 0;
    if (this.away > 4) { this.reset(); return { kind: 'off' }; }
    return null;
  }

  /** How far from the straight way to the next buoy. On the first stretch of a race only the buoy itself counts. */
  off(x: number, z: number) {
    const n = this.buoys.length, b = this.buoys[this.next], a = this.buoys[(this.next + n - 1) % n], dx = b.x - a.x, dz = b.z - a.z;
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a.x - dx * u, z - a.z - dz * u);
  }

  private pass(right: boolean): News | null {
    const first = this.next === 0;
    if (first && (!this.on || this.fresh)) {
      this.on = true; this.fresh = false; this.time = right ? 0 : LATE; this.next = 1;
      return { kind: 'go', late: !right };
    }
    if (!right) this.time += LATE;
    this.next = (this.next + 1) % this.buoys.length;
    if (first) {
      const time = this.time, best = !this.best || time < this.best;
      if (best) this.best = time;
      this.time = 0;
      return { kind: 'lap', time, best, late: !right };
    }
    return right ? { kind: 'buoy', n: this.next } : { kind: 'missed' };
  }

  /** For a race: the clock is running from the start line on. */
  begin() { this.reset(); this.on = this.fresh = this.race = true; }
  reset() { this.on = this.fresh = this.race = false; this.next = 0; this.time = 0; this.away = 0; }
}

/** 1:02.35 */
export const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
