// The boats of the bay: what they are, where they go, and the wakes they leave. No picture here; gfx/boats.ts draws what this says.
import { KNOT, rng, wrapPi, type Boat, type Track } from './types.ts';
import { newTrack } from './wakes.ts';
import { type Sea } from './sea.ts';
import { type World } from './world.ts';
/** One kind of boat: length and beam (m), how high it stands, a usual speed (knots), and the wake it leaves at that speed (height from rest to crest and wave length, m). */
export interface Kind { len: number; beam: number; top: number; knots: number; amp: number; lam: number }
export const KINDS: Record<string, Kind> = {
  console: { len: 9.8, beam: 2.9, top: 2.9, knots: 27, amp: .30, lam: 7 }, cruiser: { len: 16, beam: 4.6, top: 4.6, knots: 20, amp: .55, lam: 11 }, fisher: { len: 19, beam: 5.7, top: 8.5, knots: 23, amp: .68, lam: 13 },
  yacht: { len: 47, beam: 9, top: 13, knots: 11, amp: .55, lam: 15 }, tour: { len: 25, beam: 7.5, top: 8, knots: 11, amp: .42, lam: 11 }, sail: { len: 12.5, beam: 3.9, top: 18, knots: 5, amp: .1, lam: 5 }, patrol: { len: 10, beam: 3, top: 3.4, knots: 25, amp: .32, lam: 7 },
};
interface Trip { b: Boat; path: [number, number][]; seg: number; along: number; knots: number }
export class Traffic {
  readonly boats: Boat[] = []; private trips: Trip[] = []; private id = 1; private sea: Sea; readonly world: World;
  constructor(sea: Sea, world: World) { this.sea = sea; this.world = world; void rng; }
  /** Puts a boat on the water. With a path it goes round it for ever; without one it lies still. */
  add(kind: string, x: number, z: number, yaw: number, path: [number, number][] = [], knots = KINDS[kind].knots) { const k = KINDS[kind], track: Track | null = path.length ? newTrack(k.amp, k.lam, k.beam) : null, b: Boat = { id: this.id++, kind, x, y: 0, z, yaw, pitch: 0, roll: 0, speed: 0, len: k.len, beam: k.beam, track }; this.boats.push(b); if (track) this.sea.wakes.tracks.push(track); if (path.length) this.trips.push({ b, path, seg: 0, along: 0, knots }); return b; }
  /** Fills the bay with its everyday traffic. Test pages with life=1 and the game call it once at the start. */
  fill() { this.add('cruiser', -700, 620, 3.4, [[-1250, 520], [-1240, 1150], [-500, 1080], [-560, 640]]); this.add('console', -950, 0, 1.2, [[-1240, 250], [-1230, 1000], [-900, 640]]); }
  tick(dt: number, px: number, pz: number) { void px; void pz; for (const t of this.trips) { const b = t.b, [tx, tz] = t.path[t.seg], d = Math.hypot(tx - b.x, tz - b.z); if (d < b.len + 6) t.seg = (t.seg + 1) % t.path.length; const want = Math.atan2(tz - b.z, tx - b.x); b.yaw += wrapPi(want - b.yaw) * Math.min(1, dt * .5); b.speed += (t.knots * KNOT - b.speed) * Math.min(1, dt * .4); b.x += Math.cos(b.yaw) * b.speed * dt; b.z += Math.sin(b.yaw) * b.speed * dt; if (b.track) this.sea.wakes.push(b.track, b.x - Math.cos(b.yaw) * b.len * .3, b.z - Math.sin(b.yaw) * b.len * .3, b.speed, this.sea.t); }
    for (const b of this.boats) b.y = this.sea.height(b.x, b.z) * .5; }
}
