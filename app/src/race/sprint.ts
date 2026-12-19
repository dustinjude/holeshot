import type { Ski, World } from './core.generated.js';

// Time each ski on the same plane as flowStep, without changing rival steering or flow.
export class Sprint {
  private previous = new Map<Ski, number>();
  readonly splits = new Map<Ski, number>();
  reason = '';
  rank = 0;
  gap = 0;
  best = 0;
  record = false;
  private readonly gate;
  private readonly world: World;
  constructor(world: World, player: Ski) {
    this.world = world;
    this.gate = world.turns[player.tn % world.turns.length];
  }

  step(dt: number, player: Ski, passed: boolean): boolean {
    const t = this.gate, p = this.world.path[t.idx];
    for (const s of this.world.skis) {
      if (this.splits.has(s)) continue;
      const along = (s.x-t.x)*p.tx + (s.y-t.y)*p.ty;
      const lat = -(s.x-p.x)*p.ty + (s.y-p.y)*p.tx;
      const prev = this.previous.get(s);
      if (Math.abs(along) >= 160 || Math.abs(lat) >= p.w + 60) {
        this.previous.delete(s);
        continue;
      }
      this.previous.set(s, along);
      if (prev == null || prev >= 0 || along < 0) continue;
      const cut = (t.right ? 1 : -1) * lat > t.d;
      const invalid = cut || s.resc > 0 || s.out > 0;
      this.splits.set(s, invalid ? Infinity : this.world.t - dt * along / (along - prev));
      if (s === player && invalid) this.reason = cut ? 'Wrong side of the buoy' : 'Outside the course';
    }
    if (!passed) return false;
    const time = this.splits.get(player) ?? Infinity;
    if (!Number.isFinite(time)) {
      this.reason ||= 'Missed the timing gate';
      return true;
    }
    const times = [...this.splits.values()];
    this.rank = 1 + times.filter(v => v < time).length;
    this.gap = time - Math.min(...times);
    return true;
  }

  saveBest(key: string, time: number, clean: boolean): void {
    try {
      this.best = Number(localStorage.getItem(key)) || 0;
      if (clean && this.rank && (!this.best || time < this.best)) {
        localStorage.setItem(key, String(time));
        this.best = time;
        this.record = true;
      }
    } catch { /* Private browsing can disable storage. The timing still works. */ }
  }
}
