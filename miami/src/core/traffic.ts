// The boats of the bay: what they are, where they go, and the wakes they leave. No picture here; gfx/boats.ts draws what this says.
//
// Boats keep to lanes: closed lines through the real channels, worked out and checked beforehand by tools/boats/lanes.ts, so none of them can touch the land, a dock
// or a bridge post. Along its lane each one minds its speed: slow near docks and in turns, slower still for whoever has the right of way, for a boat in front, and for
// a ski that cuts across its bow. And because the bay is wide and the player sees a narrow slice of it, a few boats that nobody is looking at are always being moved to
// where they will cross in front of him in ten seconds' time: onto a lane if one runs the right way, or else onto a line of their own, felt out over open water there and then.
import { type Float } from './bump.ts';
import { BERTHS, LANES, MARKS } from './lanes.ts';
import { clamp, ease, KNOT, rng, smooth, wrapPi, type Boat, type Track, type Water } from './types.ts';
import { newTrack, OLD, LAT, POINTS } from './wakes.ts';
import { type Sea } from './sea.ts';
import { type World } from './world.ts';

/** One kind of boat: length and beam (m), how high it stands, how deep it goes, a usual speed (knots), and the wake it leaves at that speed (height from rest to crest and wave length, m). */
export interface Kind {
  len: number; beam: number; top: number; draft: number; knots: number; amp: number; lam: number;
  plane: number;   // how far the bow comes up at speed, degrees; 0 for a boat that pushes through the water
  rank: number;    // the higher one holds its course, the lower one gives way
}
export const KINDS: Record<string, Kind> = {
  tender: { len: 5.6, beam: 2.2, top: 1.5, draft: .4, knots: 19, amp: .25, lam: 5, plane: 4.5, rank: 0 },
  pontoon: { len: 8, beam: 2.6, top: 2.8, draft: .45, knots: 14, amp: .2, lam: 6, plane: 1.5, rank: 1 },
  console: { len: 9.8, beam: 2.9, top: 2.9, draft: .6, knots: 27, amp: .42, lam: 7, plane: 3.6, rank: 2 },
  patrol: { len: 10, beam: 3, top: 3.4, draft: .6, knots: 25, amp: .45, lam: 7, plane: 3.4, rank: 3 },
  sail: { len: 12.5, beam: 3.9, top: 18, draft: 1.05, knots: 5, amp: .1, lam: 5, plane: 0, rank: 6 },
  cruiser: { len: 16, beam: 4.6, top: 4.6, draft: .9, knots: 20, amp: .56, lam: 11, plane: 4.2, rank: 4 },
  fisher: { len: 19, beam: 5.7, top: 8.5, draft: 1.15, knots: 23, amp: .7, lam: 13, plane: 3.6, rank: 5 },
  tour: { len: 25, beam: 7.5, top: 8, draft: 1.1, knots: 11, amp: .42, lam: 11, plane: 0, rank: 7 },
  yacht: { len: 47, beam: 9, top: 13, draft: 2.3, knots: 11, amp: 1, lam: 15, plane: 0, rank: 9 },
  freighter: { len: 46, beam: 8.6, top: 13, draft: 2.2, knots: 5, amp: .3, lam: 12, plane: 0, rank: 10 },
  liner: { len: 326, beam: 41, top: 62, draft: 8, knots: 0, amp: 0, lam: 10, plane: 0, rank: 11 },
  liner2: { len: 284, beam: 36, top: 56, draft: 8, knots: 9, amp: .7, lam: 18, plane: 0, rank: 11 },
  cargo: { len: 228, beam: 32, top: 44, draft: 9, knots: 0, amp: 0, lam: 10, plane: 0, rank: 11 },
};

/** Where the picture is being taken from, so that boats are only ever moved where nobody sees it. gfx/boats.ts sets it every frame; without a picture it is guessed from the way the player goes. */
export const eye = { on: false, x: 0, z: 0, yaw: 0, half: .3 };

/** Red and green channel marks on posts, and the signs where slow water starts. `yaw` is the heading of a boat that sees the front. */
export interface Mark extends Float { look: string; yaw: number }
let set: Mark[] | null = null;
export const marks = (): Mark[] => set ??= MARKS.map(([look, x, z, h]) => ({ look, x, z, yaw: h * Math.PI / 180, r: .3, kind: 'mark' }));   // one set for all: what is drawn is what a ski hits

/** A track with the box it lies in, so that a look at the water can pass over it at once: least x, most x, least z, most z, the reach of the wake included.
 *  `own`: it belongs to somebody else than the traffic (the ship), who puts it into the wakes and takes it out again; the traffic only keeps its box right. */
export type BoxedTrack = Track & { box: Float32Array; own?: boolean };
export const boxed = (amp: number, lam: number, beam: number, own = false): BoxedTrack =>
  Object.assign(newTrack(amp, lam, beam), { box: new Float32Array([1e9, -1e9, 1e9, -1e9]), own });

/** The way of a ship that is leaving: a straight line from (x, z) with this heading, how far along it her middle is now, and how much water is kept free on her left and on her right, metres. */
export interface Fairway { x: number; z: number; yaw: number; at: number; left: number; right: number; b: Boat }
const BEHIND = 90;                                    // and behind her,
const CROSSING = 150, ALONG = 800;                    // and ahead of her: on lanes that cross her way, and on lanes that run along it

const STEP = 1.2, AHEAD = 13;                         // a boat thinks this many steps of this many seconds ahead
const FACTORS = [1, .72, .45, .22, 0];                // what it can choose to do about its speed
const CROSS = ['cruiser', 'console', 'fisher', 'cruiser', 'console', 'patrol', 'console', 'tender'];   // who may turn up on a crossing course
const BUSY = 1.9;                                     // how many more boats there are on a lane than tools/boats/lanes.ts wrote down for it; the river has no room for more
const CLEAR = 26;                                     // how far from the racing line boats stay while a race is on
const SLOW = 2.2;                                     // how hard it can count on slowing, m/s a second
const NEAR = 250;                                     // a wake counts while some of it is this close to the player: the picture and the live water reach no further
const MOST = 14;                                      // and no more of them than the picture shows (gfx/wakemap.ts): what is felt must be drawn

class Lane {
  readonly n: number; readonly x: Float32Array; readonly z: Float32Array; readonly v: Float32Array; readonly w: Float32Array; readonly at: Float32Array; readonly len: number; readonly name: string; readonly kinds: string[]; readonly round: boolean;
  constructor(name: string, kinds: string[], x: number[], z: number[], v: number[], w: number[], round = true) {
    this.round = round; this.name = name; this.kinds = kinds; const n = this.n = x.length; this.x = Float32Array.from(x); this.z = Float32Array.from(z); this.v = Float32Array.from(v); this.w = Float32Array.from(w); this.at = new Float32Array(n + 1);
    for (let i = 0; i < n; i++) this.at[i + 1] = this.at[i] + Math.hypot(x[(i + 1) % n] - x[i], z[(i + 1) % n] - z[i]); this.len = this.at[round ? n : n - 1];
  }
  /** Which stretch a distance along the lane falls in. */
  private find(s: number) { const n = this.n; let i = Math.min(n - 1, (s / this.at[n] * n) | 0); while (i > 0 && this.at[i] > s) i--; while (i < n - 1 && this.at[i + 1] < s) i++; return i; }
  private wrap(s: number) { if (!this.round) return clamp(s, 0, this.len - .01); s %= this.len; return s < 0 ? s + this.len : s; }
  /** A spot on the lane, on a smooth curve through its points: x, z, heading. */
  spot(s: number, o: Spot) {
    s = this.wrap(s); const n = this.n, i = this.find(s), u = (s - this.at[i]) / Math.max(1e-6, this.at[i + 1] - this.at[i]), a = this.round ? (i + n - 1) % n : Math.max(0, i - 1), c = (i + 1) % n, d = this.round ? (i + 2) % n : Math.min(n - 1, i + 2), X = this.x, Z = this.z, u2 = u * u, u3 = u2 * u;
    const w0 = -.5 * u3 + u2 - .5 * u, w1 = 1.5 * u3 - 2.5 * u2 + 1, w2 = -1.5 * u3 + 2 * u2 + .5 * u, w3 = .5 * u3 - .5 * u2, e0 = -1.5 * u2 + 2 * u - .5, e1 = 4.5 * u2 - 5 * u, e2 = -4.5 * u2 + 4 * u + .5, e3 = 1.5 * u2 - u;
    o.x = X[a] * w0 + X[i] * w1 + X[c] * w2 + X[d] * w3; o.z = Z[a] * w0 + Z[i] * w1 + Z[c] * w2 + Z[d] * w3; o.yaw = Math.atan2(Z[a] * e0 + Z[i] * e1 + Z[c] * e2 + Z[d] * e3, X[a] * e0 + X[i] * e1 + X[c] * e2 + X[d] * e3); return o;
  }
  limit(s: number) { s = this.wrap(s); const i = this.find(s), u = (s - this.at[i]) / Math.max(1e-6, this.at[i + 1] - this.at[i]); return this.v[i] + (this.v[(i + 1) % this.n] - this.v[i]) * u; }
  room(s: number) { s = this.wrap(s); const i = this.find(s); return Math.min(this.w[i], this.w[(i + 1) % this.n]); }
  /** Which stretches lie on a race course while one is ridden. */
  shut: Uint8Array | null = null;
  /** Which stretches are kept free for a ship that is leaving. */
  kept: Uint8Array | null = null;
  closed(s: number) {
    if (!this.shut && !this.kept) return false;
    const i = this.find(this.wrap(s));
    return (this.shut !== null && this.shut[i] > 0) || (this.kept !== null && this.kept[i] > 0);
  }
}
interface Spot { x: number; z: number; yaw: number }
interface Trip {
  b: Boat; k: Kind; lane: Lane; s: number; off: number; toOff: number; knots: number; want: number; factor: number; stuck: number; still: number;
  plan: Float32Array; planned: number;                // where it means to be: x, z, heading for each step, and when it decided that
  h: Float32Array; vy: number; vp: number; vr: number; trim: number; yawRate: number; track: BoxedTrack; near: boolean; close: number; halt: boolean; lower: boolean; back: number;
  steady: boolean;                                    // it holds its course and its speed, whoever comes: the others give way
}

const box = (k: BoxedTrack) => { const b = k.box; b[0] = b[2] = 1e9; b[1] = b[3] = -1e9; for (let i = 0; i < k.n; i++) { const x = k.x[i], z = k.z[i]; if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (z < b[2]) b[2] = z; if (z > b[3]) b[3] = z; } b[0] -= LAT; b[2] -= LAT; b[1] += LAT; b[3] += LAT; };
/** How far apart two hulls are, each taken as a line with round ends. */
function gap(ax: number, az: number, ay: number, ka: Kind, bx: number, bz: number, by: number, kb: Kind) {
  const ha = (ka.len - ka.beam) / 2, hb = (kb.len - kb.beam) / 2, ca = Math.cos(ay) * ha, sa = Math.sin(ay) * ha, cb = Math.cos(by) * hb, sb = Math.sin(by) * hb, r = (ka.beam + kb.beam) / 2;
  const d1x = 2 * ca, d1z = 2 * sa, d2x = 2 * cb, d2z = 2 * sb, rx = ax - ca - bx + cb, rz = az - sa - bz + sb, a = d1x * d1x + d1z * d1z, e = d2x * d2x + d2z * d2z, f = d2x * rx + d2z * rz, c = d1x * rx + d1z * rz, q = d1x * d2x + d1z * d2z, den = a * e - q * q;
  let s = den > 1e-6 ? clamp((q * f - c * e) / den, 0, 1) : 0, t = (q * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((q - c) / a, 0, 1); }
  return Math.hypot(rx + d1x * s - d2x * t, rz + d1z * s - d2z * t) - r;
}

export class Traffic {
  readonly boats: Boat[] = []; readonly marks: Mark[] = marks(); readonly world: World;
  private trips: Trip[] = []; private lying: { b: Boat; k: Kind; y: number; r: number; p: number }[] = []; private id = 1; private sea: Sea; private lanes: Lane[] = []; private still = new Map<number, number[]>(); private decks: [number, number, number, number, number][] = []; private rand = rng(77); private n = 0; private turn = 0;
  private o: Spot = { x: 0, z: 0, yaw: 0 }; private q: Spot = { x: 0, z: 0, yaw: 0 }; private w: Water = { y: 0, sx: 0, sz: 0, vy: 0 };
  private px = 0; private pz = 0; private vx = 0; private vz = 0; private seen = false;       // the player, and how he moves
  /** How often a boat was moved, for the tests. */ moved = 0;
  /** The other skis out there. Boats ease off for them as they do for the player. */
  riders: { x: number; z: number; vx: number; vz: number }[] = [];
  constructor(sea: Sea, world: World) { this.sea = sea; this.world = world; }

  /** Puts a boat on the water. With a path it goes round it for ever; without one it lies still. */
  add(kind: string, x: number, z: number, yaw: number, path: [number, number][] = [], knots = KINDS[kind].knots) {
    if (!path.length) return this.moor(kind, x, z, yaw);
    const pts: [number, number][] = [[x, z]], all = path.length > 1 ? [...path, ...path, ...path] : path; let ax = x, az = z; // a path of the caller's own: a lane made on the spot, with nothing checked
    for (const [tx, tz] of all) { const l = Math.hypot(tx - ax, tz - az), m = Math.max(1, Math.round(l / 12)); for (let i = 1; i <= m; i++) pts.push([ax + (tx - ax) * i / m, az + (tz - az) * i / m]); ax = tx; az = tz; }
    const lane = new Lane('own', [kind], pts.map(p => p[0]), pts.map(p => p[1]), pts.map(() => 40 * KNOT), pts.map(() => 0), false); const t = this.launch(kind, lane, 0, knots); t.b.yaw = yaw; t.b.speed = 0; t.track.n = 0; return t.b;
  }
  private moor(kind: string, x: number, z: number, yaw: number) { const k = KINDS[kind], b: Boat = { id: this.id++, kind, x, y: 0, z, yaw, pitch: 0, roll: 0, speed: 0, len: k.len, beam: k.beam, track: null }; this.boats.push(b); this.lying.push({ b, k, y: 0, r: 0, p: 0 }); return b; }
  private launch(kind: string, lane: Lane, s: number, knots: number) {
    const k = KINDS[kind], p = lane.spot(s, this.o), track = boxed(k.amp, k.lam, k.beam), b: Boat = { id: this.id++, kind, x: p.x, y: 0, z: p.z, yaw: p.yaw, pitch: 0, roll: 0, speed: 0, len: k.len, beam: k.beam, track };
    const t: Trip = { b, k, lane, s, off: 0, toOff: 0, knots, want: 0, factor: 1, stuck: 0, still: 0, plan: new Float32Array(3 * (AHEAD + 1)), planned: -99, h: new Float32Array(4), vy: 0, vp: 0, vr: 0, trim: 0, yawRate: 0, track, near: false, close: 0, halt: false, lower: false, back: 0, steady: false };
    b.speed = Math.min(knots * KNOT, lane.limit(s)); t.want = b.speed; this.boats.push(b); this.trips.push(t); this.wakeSoFar(t, false); this.think(t); return t;
  }

  /** Fills the bay with its everyday traffic. Test pages with life=1 and the game call it once at the start; after that it does nothing. */
  fill() {
    if (this.lanes.length) return;
    this.lanes = LANES.map(l => { const d = l.p.split(' ').map(Number), x: number[] = [], z: number[] = []; for (let i = 0, a = 0, b = 0; i < d.length; i += 2) { a += d[i]; b += d[i + 1]; x.push(a / 4); z.push(b / 4); } return new Lane(l.name, l.kinds, x, z, [...l.v].map(c => (c.charCodeAt(0) - 48) * KNOT), [...l.w].map(c => (c.charCodeAt(0) - 48) / 2)); });
    // Up the river the lanes run close by the docks: a boat that lies in the way of the ones that go past is left out.
    const river = this.lanes.find(l => l.name === 'river')!, inWay = (k: Kind, x: number, z: number, yaw: number) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), p = this.o;
      for (let d = 0; d < river.len; d += 3) { river.spot(d, p); const dx = p.x - x, dz = p.z - z; if (Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - k.len / 2), Math.max(0, Math.abs(dz * c - dx * s) - k.beam / 2)) < 2.6) return true; }
      return false;
    };
    for (const [kind, x, z, h] of BERTHS) { const yaw = h * Math.PI / 180; if (x > -1300 || Math.abs(z) > 460 || !inWay(KINDS[kind], x, z, yaw)) this.moor(kind, x, z, yaw); }
    this.lying.forEach((l, i) => { const r = l.k.len / 2 + 14; for (let a = Math.floor((l.b.x - r) / 50); a <= Math.floor((l.b.x + r) / 50); a++) for (let b = Math.floor((l.b.z - r) / 50); b <= Math.floor((l.b.z + r) / 50); b++) { const k = a * 4096 + b, g = this.still.get(k); g ? g.push(i) : this.still.set(k, [i]); } });
    for (const b of this.world.built.bridges) for (let i = 1; i < b.p.length; i++) this.decks.push([b.p[i - 1][0], b.p[i - 1][1], b.p[i][0], b.p[i][1], b.w / 2 + 12]);
    LANES.forEach((d, i) => { const l = this.lanes[i], first = this.rand(), n = Math.round(d.n * (d.name === 'river' ? 1 : BUSY)); for (let k = 0; k < n; k++) for (let tries = 0; tries < 12; tries++) { const kind = d.kinds[(k + tries) % d.kinds.length], s = ((first + k / n + tries * .061) % 1) * l.len, p = l.spot(s, this.o); if (!this.trips.every(t => Math.hypot(t.b.x - p.x, t.b.z - p.z) > 60)) continue; this.launch(kind, l, s, this.pace(kind)); break; } });
  }
  /**
   * While a race is on, the marshals keep its course free: boats stop short of the racing line and wait. `line` is that line, null once it is over. Whoever is on the course as it
   * closes goes on until he is off it, or, where nobody sees it, is somewhere else at once.
   */
  clear(line: { n: number; x: Float32Array; z: Float32Array } | null, cut = false) {
    if (line === this.course && !cut) return;
    this.course = line;
    for (const l of new Set([...this.lanes, ...this.trips.map(r => r.lane)])) {             // the private lanes of boats sent across his way count too
      l.shut = null;
      if (!line) continue;
      const shut = new Uint8Array(l.n);
      for (let i = 0; i < l.n; i++) for (let k = 0; k < line.n; k += 2) if (Math.abs(line.x[k] - l.x[i]) < CLEAR && Math.hypot(line.x[k] - l.x[i], line.z[k] - l.z[i]) < CLEAR) { shut[i] = 1; break; }
      if (shut.includes(1)) l.shut = shut;
    }
    if (!line) return;
    for (const r of [...this.trips]) {
      // `cut`: the picture jumps to the start line now, so nobody sees them go, and whoever could no longer stop in time goes as well.
      if (cut ? this.bound(r.lane, r.s, r.k, r.b.speed) : r.lane.closed(r.s) && !this.inSight(r.b.x, r.b.z) && !this.wakeSeen(r)) this.elsewhere(r);
    }
  }
  /** Is a boat this fast on the closed course, or too near to stop short of it? */
  private bound(lane: Lane, s: number, k: Kind, v: number) {
    const far = k.len * .5 + 12 + v * v / (2 * (k.plane ? .9 : .35));
    for (let d = -k.len * .5; d < far; d += 5) if (lane.closed(s + d)) return true;
    return false;
  }
  /** Puts a boat down where nobody looks and no race runs: on its own lane if there is room, and otherwise on any other. */
  private elsewhere(r: Trip, other = false) {
    for (let tries = other ? 40 : 0; tries < 160; tries++) {
      const mine = tries < 40, lane = mine ? r.lane : this.lanes[(this.rand() * this.lanes.length) | 0], s = this.rand() * lane.len, p = lane.spot(s, this.o);
      const kind = mine ? r.b.kind : lane.kinds[(this.rand() * lane.kinds.length) | 0], k = KINDS[kind];
      if (Math.hypot(p.x - this.px, p.z - this.pz) < 260 || this.inSight(p.x, p.z) || this.bound(lane, s, k, k.knots * KNOT)) continue;
      if (!this.trips.every(t => t === r || Math.hypot(t.b.x - p.x, t.b.z - p.z) > 45)) continue;
      this.shift(r, kind, lane, s);
      return;
    }
  }
  private course: object | null = null;

  /** Hands a boat over to somebody else who will steer it from now on, the patrol for one. The boat stays in `boats`; its trip and its wake leave the traffic, and another boat
   *  sets out somewhere out of sight in its place. False if it is not under way here. The caller takes it out of `boats`, and its track out of the wakes, when he is done with it. */
  take(b: Boat): boolean {
    const i = this.trips.findIndex(r => r.b === b); if (i < 0) return false;
    const r = this.trips[i], T = this.sea.wakes.tracks, k = T.indexOf(r.track), { n, x, z, t, v, amp, lam, beam } = r.track, own: Track = { n, x, z, t, v, amp, lam, beam };
    this.trips.splice(i, 1); this.turn = 0; b.track = own; b.law = b.kind === 'patrol'; if (k >= 0) T[k] = own; else T.push(own);
    this.again();
    return true;
  }
  /** One more boat on its way, on any lane, where nobody sees it start. */
  private again() {
    for (let tries = 0; tries < 60 && this.lanes.length; tries++) {
      const lane = this.lanes[(this.rand() * this.lanes.length) | 0], s = this.rand() * lane.len, p = lane.spot(s, this.o), kind = lane.kinds[(this.rand() * lane.kinds.length) | 0];
      if (Math.hypot(p.x - this.px, p.z - this.pz) < 450 || this.inSight(p.x, p.z) || lane.closed(s) || !this.trips.every(t => Math.hypot(t.b.x - p.x, t.b.z - p.z) > 60)) continue;
      this.launch(kind, lane, s, this.pace(kind)); return;
    }
  }
  private pace(kind: string) { return KINDS[kind].knots * (.86 + .24 * this.rand()); }

  tick(dt: number, px: number, pz: number) {
    const t = this.sea.t; this.n++;
    if (this.seen) { const jump = Math.hypot(px - this.px, pz - this.pz) > 12; if (jump) this.vx = this.vz = 0; else { this.vx = ease(this.vx, (px - this.px) / dt, 2.5, dt); this.vz = ease(this.vz, (pz - this.pz) / dt, 2.5, dt); } } this.px = px; this.pz = pz; this.seen = true;
    if (this.trips.length) { const m = this.trips.length, each = Math.max(1, Math.ceil(m / 30)); for (let i = 0; i < each; i++) this.think(this.trips[this.turn = (this.turn + 1) % m]); } // everybody decides about twice a second, by turns
    if (this.n % 60 === 0 && this.fairway) this.makeWay();
    // Whoever was brought to a lane that is not for its kind goes back to one that is, as soon as nobody sees it.
    if (this.n % 60 === 30) for (const r of [...this.trips]) if (!r.steady && !r.lane.kinds.includes(r.b.kind) && !this.inSight(r.b.x, r.b.z) && !this.wakeSeen(r)) this.elsewhere(r, true);
    if (this.lanes.length && !this.course && this.n % 12 === 0) this.stage();
    if (this.n % 30 === 0) { let w = 0; for (const b of this.boats) if (b.track && (b.law || b.id >= 90000)) this.loose[w++] = b; this.loose.length = w; }
    for (const r of this.trips) this.go(r, dt, t); if (this.n % 10 === 1) this.wakesNear(t);
    this.rest(dt);
  }

  /** Hands the water the wakes that matter: those near the player, the nearest first, and not too many, because every hull looks through all of them. */
  private wakesNear(t: number) {
    const T = this.sea.wakes.tracks, order = this.order; order.length = 0;
    for (const r of this.trips) {
      const k = r.track, b = k.box;
      box(k); r.near = false;
      if (k.n < 2 || b[0] > this.px + NEAR || b[1] < this.px - NEAR || b[2] > this.pz + NEAR || b[3] < this.pz - NEAR) continue;
      let d = 1e9;
      for (let i = 0; i < k.n; i++) if (t - k.t[i] < OLD - 4 && k.v[i] > 1) { const x = k.x[i] - this.px, z = k.z[i] - this.pz, e = x * x + z * z; if (e < d) d = e; }
      if (d > NEAR * NEAR) continue;
      r.close = d;
      let i = order.length;
      order.push(r);
      while (i > 0 && order[i - 1].close > d) { order[i] = order[i - 1]; i--; }
      order[i] = r;
    }
    // Tracks that are somebody else's stay, and take their places first; the picture shows no more than MOST of all of them together.
    let w = 0, others = 0;
    for (let i = 0; i < T.length; i++) {
      const k = T[i] as Partial<BoxedTrack>, last = T[i].n - 1;
      if (k.box && !k.own) continue;
      if (k.box) box(T[i] as BoxedTrack);
      if (last > 0 && Math.abs(T[i].x[last] - this.px) < 470 && Math.abs(T[i].z[last] - this.pz) < 470) others++;
      T[w++] = T[i];
    }
    T.length = w;
    if (order.length > Math.max(0, MOST - others)) order.length = Math.max(0, MOST - others);
    for (const r of order) { r.near = true; T.push(r.track); }
  }
  private order: Trip[] = []; private loose: Boat[] = [];     // boats out there that are steered by somebody else

  // ---- one boat on its way ----
  private go(r: Trip, dt: number, t: number) {
    const b = r.b, k = r.k, up = k.plane ? 1.1 : .35, down = k.plane ? 2.8 : .5; b.speed += clamp(r.want - b.speed, -down * dt, up * dt); r.s += b.speed * dt; if (r.lane.round) r.s %= r.lane.len; else if (r.s > r.lane.len - 2) { r.s = r.lane.len - 2; b.speed = 0; } r.off = ease(r.off, r.toOff, .8, dt); if ((this.n + b.id) % 6 === 0) r.halt = !r.steady && this.close(r); if (r.halt) { b.speed = Math.max(0, b.speed - 9 * dt); if (b.speed < .3 && r.still > 2 && r.lower) r.back = 5; } if (r.back > 0 && (this.n % 6 === 0) && this.trips.some(o => { if (o === r) return false; const dx = o.b.x - b.x, dz = o.b.z - b.z, C = Math.cos(b.yaw), S = Math.sin(b.yaw), f = dx * C + dz * S; return f < 0 && f > -(k.len + o.k.len) / 2 - 5 && Math.abs(dz * C - dx * S) < 7; })) r.back = 0; if (r.back > 0) { r.back -= dt; b.speed = 0; r.s = Math.max(0, r.s - 1.1 * dt); } // stuck bow to bow: the one who gives way goes astern
    const f = r.lane.spot(r.s + k.len * .28, this.o), fx = f.x, fz = f.z, fy = f.yaw, a = r.lane.spot(r.s - k.len * .34, this.q), yaw = Math.atan2(fz - a.z, fx - a.x); // the bow and the stern both keep to the line, so a boat swings like one
    const c = Math.cos(yaw), s = Math.sin(yaw), x = a.x + (fx - a.x) * .55 - s * r.off, z = a.z + (fz - a.z) * .55 + c * r.off, was = b.yaw, slip = wrapPi(fy - yaw) * .3; b.x = x; b.z = z; b.yaw = wrapPi(was + wrapPi(yaw + slip + (r.toOff - r.off) * .02 - was) * Math.min(1, dt * 5)); r.yawRate = ease(r.yawRate, wrapPi(b.yaw - was) / dt, 3, dt);
    const track = r.track; if (b.speed > .6) this.sea.wakes.push(track, x - c * k.len * .3, z - s * k.len * .3, b.speed, t);
    const near = Math.abs(x - this.px) < 420 && Math.abs(z - this.pz) < 420, fr = b.speed / Math.sqrt(9.81 * k.len), planing = k.plane ? smooth(.45, 1.1, fr) : 0;
    r.trim = ease(r.trim, k.plane ? (k.plane * planing + k.plane * .9 * Math.exp(-(((fr - .62) / .2) ** 2)) + (r.want - b.speed) * .35 * (b.speed > 2 ? 1 : 0)) * Math.PI / 180 : 0, 1.6, dt);
    const lift = planing * k.draft * .42; if (!near) { b.y = lift; b.pitch = r.trim; b.roll = 0; r.vy = r.vp = r.vr = 0; return; }
    // Four spots under the hull, one a tick: bow, stern, port, starboard. A long hull averages the small waves away by itself.
    { const i = (this.n + b.id) & 3, L = k.len * .36, B = k.beam * .36, u = i === 0 ? L : i === 1 ? -L : 0, w = i === 2 ? -B : i === 3 ? B : 0; r.h[i] = this.sea.at(x + c * u - s * w, z + s * u + c * w, this.w, 1).y; }
    const H = r.h, soft = Math.min(1, 9 / k.len), yT = (H[0] + H[1] + H[2] + H[3]) / 4 * (.35 + .65 * soft) + lift, pT = Math.atan2(H[0] - H[1], k.len * .72) * (.4 + .6 * soft) + r.trim, bank = k.plane ? 1.05 : -.35, rT = Math.atan2(H[3] - H[2], k.beam * .72) * -.55 * (.3 + .7 * soft) + clamp(r.yawRate * b.speed / 9.81 * bank, -.32, .32) + (b.kind === 'sail' ? this.heel(b.yaw) : 0);
    const wy = 2 * Math.PI / (.9 + k.len * .06), wr = 2 * Math.PI / (1 + k.beam * .28); r.vy += ((yT - b.y) * wy * wy - r.vy * wy * 1.1) * dt; b.y += r.vy * dt; r.vp += ((pT - b.pitch) * wy * wy - r.vp * wy * 1.1) * dt; b.pitch += r.vp * dt; r.vr += ((rT - b.roll) * wr * wr - r.vr * wr * .9) * dt; b.roll += r.vr * dt;
  }
  /** The last resort: would going on like this touch somebody within a second and a half? */
  private close(r: Trip) {
    const b = r.b, v = Math.max(1, b.speed), C = Math.cos(b.yaw), S = Math.sin(b.yaw), ship = this.fairway?.b;
    if (ship && Math.abs(ship.x - b.x) < 220 && Math.abs(ship.z - b.z) < 220) {
      const c = Math.cos(ship.yaw) * ship.speed, s = Math.sin(ship.yaw) * ship.speed;
      for (let t = .3; t < 2.2; t += .3) if (gap(b.x + C * v * t, b.z + S * v * t, b.yaw, r.k, ship.x + c * t, ship.z + s * t, ship.yaw, KINDS[ship.kind]) < 4) { r.lower = true; return true; }
    }
    for (const o of this.trips) { if (o === r) continue; const q = o.b, dx = q.x - b.x, dz = q.z - b.z; if (dx > 60 || dx < -60 || dz > 60 || dz < -60 || dx * C + dz * S < -r.k.len * .3) continue; const c = Math.cos(q.yaw), s = Math.sin(q.yaw);
      for (let t = .3; t < 1.6; t += .3) if (gap(b.x + C * v * t, b.z + S * v * t, b.yaw, r.k, q.x + c * q.speed * t, q.z + s * q.speed * t, q.yaw, o.k) < (r.lane.name === 'river' ? 1 : 1.9)) { r.lower = o.k.rank > r.k.rank || (o.k.rank === r.k.rank && o.b.id < b.id); return true; } }
    for (const q of this.loose) { const dx = q.x - b.x, dz = q.z - b.z; if (Math.abs(dx) > 60 || Math.abs(dz) > 60 || dx * C + dz * S < 0) continue; const c = Math.cos(q.yaw), s = Math.sin(q.yaw); for (let t = .3; t < 1.6; t += .3) if (gap(b.x + C * v * t, b.z + S * v * t, b.yaw, r.k, q.x + c * q.speed * t, q.z + s * q.speed * t, q.yaw, KINDS[q.kind]) < 1.9) { r.lower = true; return true; } }
    return false;
  }
  /** How far the wind lays a sloop over. */
  private heel(yaw: number) { return -Math.sin(this.sea.wind - yaw) * -.2; }

  /** Looks ahead along the lane and settles on a speed. */
  private think(r: Trip) {
    const { b, k, lane } = r, t = this.sea.t, me = this.trips.indexOf(r), V = r.knots * KNOT; let cruise = V; for (let q = 0; q < 5; q++) { const d = q * Math.max(8, b.speed * .9); cruise = Math.min(cruise, Math.sqrt(lane.limit(r.s + d) ** 2 + 2 * .9 * d)); } if (cruise > V) cruise = V;
    // The course of a race is closed, and so is the way of a ship: stop two lengths short of it.
    if ((this.course || this.fairway) && !lane.closed(r.s + k.len * .5)) {
      const hold = k.plane ? .9 : .35, reach = 20 + b.speed * b.speed / (2 * hold);
      for (let d = 0; d < reach; d += 6) if (lane.closed(r.s + k.len * .5 + d)) { cruise = Math.min(cruise, Math.sqrt(2 * hold * Math.max(0, d - 8))); break; }
    }
    // Meeting another nearly head on: slowing down does not help, so both keep to the right, a little closer to the edge than they usually would.
    if (r.steady) { this.hold(r, cruise); return; }
    const f = this.fairway;
    if (f && Math.cos(b.yaw - f.yaw) < -.5 && lane.closed(r.s) && Math.hypot(f.b.x - b.x, f.b.z - b.z) < 500) {
      r.toOff = Math.min(14, lane.room(r.s), lane.room(r.s + 25), lane.room(r.s + 50));
      while (r.toOff > 0 && !this.aside(r, r.toOff)) r.toOff = Math.max(0, r.toOff - 1);
    } else r.toOff = 0;
    if (!r.toOff) { const C = Math.cos(b.yaw), S = Math.sin(b.yaw); for (const o of this.trips) { if (o === r || Math.abs(wrapPi(o.b.yaw - b.yaw)) < 2.1) continue; const dx = o.b.x - b.x, dz = o.b.z - b.z, f = dx * C + dz * S, a = dz * C - dx * S; if (f > -(k.len + o.k.len) * .6 && f < 200 && Math.abs(a) < 6 + (k.beam + o.k.beam) / 2 + Math.max(0, f) * .12) { r.toOff = Math.min(5, Math.min(lane.room(r.s), lane.room(r.s + 25), lane.room(r.s + 50)) + (k.rank > 6 ? 0 : lane.name === 'river' ? .5 : lane.name.startsWith('waterway') ? 0 : 1.2)); while (r.toOff > 0 && !this.aside(r, r.toOff)) r.toOff = Math.max(0, r.toOff - .6); break; } } }
    if (r.toOff !== r.off) { const C = Math.cos(b.yaw), S = Math.sin(b.yaw), side = Math.sign(r.toOff - r.off); for (const o of this.trips) { if (o === r) continue; const dx = o.b.x - b.x, dz = o.b.z - b.z, a = (dz * C - dx * S) * side; if (a > 0 && a < (k.beam + o.k.beam) / 2 + 4 + Math.abs(r.toOff - r.off) && Math.abs(dx * C + dz * S) < (k.len + o.k.len) / 2 + 5) { r.toOff = r.off; break; } } } // not into somebody alongside
    let best = 0, bestAt = -1; const dt = t - r.planned; r.still = b.speed < .5 ? r.still + Math.min(2, dt) : 0;
    for (const f of FACTORS) {
      const go = cruise * f; let s = r.s, v = b.speed, hit = AHEAD + 1; for (let i = 0; i <= AHEAD && hit > AHEAD; i++) { const p = lane.spot(s, this.o), off = r.toOff + (r.off - r.toOff) * Math.exp(-.8 * STEP * i), x = p.x - Math.sin(p.yaw) * off, z = p.z + Math.cos(p.yaw) * off; r.plan[3 * i] = x; r.plan[3 * i + 1] = z; r.plan[3 * i + 2] = p.yaw;
        for (let j = 0; j < this.trips.length; j++) { if (j === me) continue; const o = this.trips[j], reach = (o.k.len + k.len) / 2 + 8; if (Math.abs(o.b.x - b.x) > 330 || Math.abs(o.b.z - b.z) > 330) continue; const q = Math.min(AHEAD, Math.max(0, i + Math.round((t - o.planned) / STEP))) * 3, ox = o.plan[q], oz = o.plan[q + 1], rx = ox - x, rz = oz - z, was = i > 0 && q > 2 ? 1 : 0, ux = was ? o.plan[q - 3] - r.plan[3 * i - 3] - rx : 0, uz = was ? o.plan[q - 2] - r.plan[3 * i - 2] - rz : 0, uu = ux * ux + uz * uz, uk = uu > 60 ? clamp(-(rx * ux + rz * uz) / uu, 0, 1) : 0, swept = uk > 0 && Math.hypot(rx + ux * uk, rz + uz * uk) < (o.k.len + k.len) * .36 + 2; if (!swept && (Math.abs(rx) > reach || Math.abs(rz) > reach)) continue;
          const mine = o.k.rank > k.rank || (o.k.rank === k.rank && o.b.id < b.id), dx = o.b.x - b.x, dz = o.b.z - b.z, C = Math.cos(b.yaw), S = Math.sin(b.yaw), front = dx * C + dz * S, turn = wrapPi(o.b.yaw - b.yaw), along = Math.abs(turn) < .9; // whoever is behind on the same course keeps clear; otherwise the lower rank does, and the higher one only when it gets close
          const care = o.b.speed < 1.5 && b.speed > 1.5 || (along ? front > 0 : mine); if (!care && (along || i > 6)) continue; const slow = lane.name === 'river' || Math.min(v, o.b.speed) < 4, m = along ? 5 + v * .5 : slow ? 1.6 : 4.5; if (swept || gap(x, z, p.yaw, k, ox, oz, o.plan[q + 2], o.k) < m) { hit = i; break; } }
        const lim = Math.min(go, lane.limit(s)); v += clamp(lim - v, -SLOW * STEP, 1 * STEP); s += Math.max(0, v) * STEP; }
      if (hit > AHEAD) { best = go; bestAt = 99; break; } if (hit > bestAt) { bestAt = hit; best = go; } }
    if (bestAt < 99) { let s = r.s, v = b.speed; for (let i = 0; i <= AHEAD; i++) { const p = lane.spot(s, this.o), off = r.toOff + (r.off - r.toOff) * Math.exp(-.8 * STEP * i); r.plan[3 * i] = p.x - Math.sin(p.yaw) * off; r.plan[3 * i + 1] = p.z + Math.cos(p.yaw) * off; r.plan[3 * i + 2] = p.yaw; v += clamp(Math.min(best, lane.limit(s)) - v, -SLOW * STEP, STEP); s += Math.max(0, v) * STEP; } }
    // A ski about to cut across the bow: ease off and give him room, as far as the lane has any.
    if (k.len < 30 && b.speed > 2 && !r.toOff) {
      let a = this.cuts(b, k, this.px, this.pz, this.vx, this.vz);
      for (const o of this.riders) if (!a) a = this.cuts(b, k, o.x, o.z, o.vx, o.vz);
      if (a) {
        best = Math.min(best, b.speed * .45);
        r.toOff = (r.off ? Math.sign(r.off) : a > 0 ? -1 : 1) * Math.min(3.5, lane.room(r.s), lane.room(r.s + 25), lane.room(r.s + 50));
      }
    }
    r.want = best; r.planned = t;
  }

  /** Will a ski that goes on like this cross close in front of the boat within three seconds? How far to the boat's right it is then (below 0: left); 0 if it will not. */
  private cuts(b: Boat, k: Kind, x: number, z: number, vx: number, vz: number) {
    const C = Math.cos(b.yaw), S = Math.sin(b.yaw), ahead = k.len / 2 + 7 + b.speed * .5;
    if (Math.abs(x - b.x) > 160 || Math.abs(z - b.z) > 160 || Math.hypot(vx, vz) < 1) return 0;
    for (let q = .4; q < 3.4; q += .5) {
      const dx = x + vx * q - b.x - C * b.speed * q, dz = z + vz * q - b.z - S * b.speed * q, f = dx * C + dz * S, a = dz * C - dx * S;
      if (Math.abs(a) < k.beam / 2 + 5 && f > -k.len * .4 && f < ahead) return a || .01;
    }
    return 0;
  }

  // ---- a ship under way, and boats that something is going on with ----
  /** The way of a ship that is leaving, while she is. Nobody may be in it. */
  fairway: Fairway | null = null;
  /** Keeps the water free for a ship from now on, or opens it again (null). Whoever steers her keeps `at` right. `now`: the picture jumps, so whoever is in her way is somewhere else at once. */
  sail(f: Fairway | null, now = false) { this.fairway = f; this.makeWay(now); }
  /** Is this in the water that is kept free for her? `ahead`: how far before her bow it begins to count. */
  private keptFree(x: number, z: number, ahead: number) {
    const f = this.fairway;
    if (!f) return false;
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = x - f.x, dz = z - f.z, v = dz * c - dx * s;
    if (v < -f.b.beam / 2 - f.left || v > f.b.beam / 2 + f.right) return false;
    const u = dx * c + dz * s - f.at;
    return u > -f.b.len / 2 - BEHIND && u < f.b.len / 2 + ahead;
  }
  /** Marks what is kept free for her on every lane. Whoever is in her way goes on until he is out of it, or, where nobody sees it, is somewhere else at once. */
  private makeWay(now = false) {
    const f = this.fairway;
    for (const l of new Set([...this.lanes, ...this.trips.map(r => r.lane)])) {
      if (!f) { l.kept = null; continue; }
      const kept = l.kept ??= new Uint8Array(l.n);
      for (let i = 0; i < l.n; i++) {
        kept[i] = 0;
        if (!this.keptFree(l.x[i], l.z[i], ALONG)) continue;
        const j = l.round ? (i + 1) % l.n : Math.min(l.n - 1, i + 1), yaw = Math.atan2(l.z[j] - l.z[i], l.x[j] - l.x[i]);
        kept[i] = Math.abs(Math.sin(yaw - f.yaw)) < .6 || this.keptFree(l.x[i], l.z[i], CROSSING) ? 1 : 0;
      }
    }
    if (f) for (const r of [...this.trips]) if (r.lane.closed(r.s) && !r.steady && (now || (!this.inSight(r.b.x, r.b.z) && !this.wakeSeen(r)))) this.elsewhere(r);
  }
  /** Could the player see something there now? */
  sees(x: number, z: number) { return this.inSight(x, z); }

  /**
   * Where a boat of this kind could come to, for something that is to happen with it: a spot on one of these lanes that nobody sees now, with a clear run from there on at `knots`.
   * `good` says how much each spot is worth (0 or less: nothing); the best one is taken. If a boat of this kind is out there on one of them and can be seen, or its wake can, it is that
   * one or none, where it is. Null if there is no such place. It changes nothing.
   */
  private place(kind: string, lanes: string[], knots: number, good: (x: number, z: number, yaw: number) => number): { r: Trip | null; lane: Lane; at: number } | null {
    const k = KINDS[kind], on = this.lanes.filter(l => lanes.includes(l.name)), old = this.trips.find(t => t.k === k && on.includes(t.lane)) ?? null, p: Spot = { x: 0, z: 0, yaw: 0 };
    if (old && (this.inSight(old.b.x, old.b.z) || this.wakeSeen(old))) return good(old.b.x, old.b.z, old.b.yaw) > 0 ? { r: null, lane: old.lane, at: old.s } : null;
    let best: { r: Trip | null; lane: Lane; at: number } | null = null, most = 0;
    for (const lane of on) for (let i = 0; i < lane.n; i += 2) {
      const at = lane.at[i];
      lane.spot(at, p);
      const v = good(p.x, p.z, p.yaw);
      if (v <= most || lane.closed(at) || this.inSight(p.x, p.z)) continue;
      if ([0, 60, 140, 240, 360, 480].some(d => lane.limit(at + d) < knots * KNOT)) continue;
      if (!this.trips.every(t => t === old || Math.hypot(t.b.x - p.x, t.b.z - p.z) > 45 + (t.k.len + k.len) / 2)) continue;
      most = v; best = { r: old, lane, at };
    }
    if (!best || old) return best;
    // Not one of them is out there: whoever is farthest from the player and out of his sight becomes one.
    let far = 330;
    for (const t of this.trips) {
      const d = Math.hypot(t.b.x - this.px, t.b.z - this.pz);
      if (d > far && !t.steady && !this.inSight(t.b.x, t.b.z) && !this.wakeSeen(t)) { far = d; best.r = t; }
    }
    return best.r ? best : null;
  }
  /** Could `bring` have one come now? */
  could(kind: string, lanes: string[], knots: number, good: (x: number, z: number, yaw: number) => number) { return this.place(kind, lanes, knots, good) !== null; }
  /** Has a boat of this kind come: see `place`. It holds its course at `knots`, and the others give way, until `let` is called. Null if there is no place for it. */
  bring(kind: string, lanes: string[], knots: number, good: (x: number, z: number, yaw: number) => number): Boat | null {
    const e = this.place(kind, lanes, knots, good);
    if (!e) return null;
    const r = e.r ?? this.trips.find(t => t.b.kind === kind && t.lane === e.lane)!;
    if (e.r) this.shift(r, kind, e.lane, e.at);
    r.steady = true; r.halt = false; r.back = 0; r.knots = knots;
    return r.b;
  }
  /** The boat goes its own way again. */
  let(b: Boat) { const r = this.trips.find(t => t.b === b); if (r) r.steady = false; }
  /** Goes along the lane at its speed and minds nobody. */
  private hold(r: Trip, cruise: number) {
    let s = r.s, v = r.b.speed;
    for (let i = 0; i <= AHEAD; i++) {
      const p = r.lane.spot(s, this.o);
      r.plan[3 * i] = p.x; r.plan[3 * i + 1] = p.z; r.plan[3 * i + 2] = p.yaw;
      v += clamp(cruise - v, -SLOW * STEP, STEP); s += Math.max(0, v) * STEP;
    }
    r.toOff = 0; r.want = cruise; r.planned = this.sea.t; r.still = 0;
  }

  // ---- keeping life near the player ----
  /** Can the player see something this tall at a spot? Land in between hides it, and so does looking the other way. */
  private inSight(x: number, z: number) {
    const ex = eye.on ? eye.x : this.px, ez = eye.on ? eye.z : this.pz, dx = x - ex, dz = z - ez, d = Math.hypot(dx, dz), yaw = eye.on ? eye.yaw : Math.atan2(this.vz, this.vx), half = eye.on ? eye.half : .5; if (d < 60) return true; if (Math.abs(wrapPi(Math.atan2(dz, dx) - yaw)) > half + .1 + 14 / d) return false; if (d > 1500) return false;
    let land = 0; for (let q = 25; q < d - 15; q += 14) if (this.world.dist(ex + dx * q / d, ez + dz * q / d) < -6 && ++land > 2) return false; return true;
  }
  private wakeSeen(r: Trip) { const b = r.track.box; return r.track.n > 1 && b[0] < this.px + NEAR && b[1] > this.px - NEAR && b[2] < this.pz + NEAR && b[3] > this.pz - NEAR; }
  /** Whether a boat may keep that far to the right of its lane for the next few lengths. */
  private aside(r: Trip, off: number) { const o = { x: 0, z: 0, yaw: 0 }; for (let d = -10; d <= 60; d += 7) { r.lane.spot(r.s + d, o); const x = o.x - Math.sin(o.yaw) * off, z = o.z + Math.cos(o.yaw) * off; if (!this.world.open(x, z, r.k.beam / 2 + 1.2) || this.world.depth(x, z) < r.k.draft + .35) return false; } return true; }

  /** Lays the wake a boat would have left had it come this way all along, back to where the player could have seen it appear. */
  private wakeSoFar(r: Trip, careful: boolean) {
    const k = r.track, p = this.q, t = this.sea.t, gapT = OLD / (POINTS - 3), xs: number[] = []; let s = r.s; for (let i = 0; i < POINTS - 2; i++) { const v = Math.max(1.5, Math.min(r.knots * KNOT, r.lane.limit(s))); if (!r.lane.round && s < r.k.len) break; r.lane.spot(s - r.k.len * .3, p); if (careful && i > 1 && Math.abs(p.x - this.px) < NEAR + 60 && Math.abs(p.z - this.pz) < NEAR + 60 && this.inSight(p.x, p.z)) break; xs.push(p.x, p.z, t - i * gapT, v); s -= v * gapT; } const n = xs.length / 4; k.n = n; for (let i = 0; i < n; i++) { const j = 4 * (n - 1 - i); k.x[i] = xs[j]; k.z[i] = xs[j + 1]; k.t[i] = xs[j + 2]; k.v[i] = xs[j + 3]; } box(k);
  }
  /** Counts what the player is about to meet, and when that is too little, brings a boat round that nobody is looking at. */
  private stage() {
    const V = Math.hypot(this.vx, this.vz); let soon = 0, spare: Trip | null = null, far = 0;
    for (const r of this.trips) { if (r.lane.name === 'own') continue; const b = r.b, d = Math.hypot(b.x - this.px, b.z - this.pz); if (this.meets(r.lane, r.s, b.speed, V)) soon++; else if (r.k.rank < 7 && r.k.rank !== 6 && d > 330 && d > far && !this.wakeSeen(r) && !this.inSight(b.x, b.z)) { far = d; spare = r; } if (r.still > 25 && d > 200 && !this.inSight(b.x, b.z) && !this.wakeSeen(r)) { spare = r; far = 1e9; } }
    if (!spare || (soon >= 7 && far < 1e9) || (V < 5 && far < 1e9)) return;
    let best = 1e9, lane: Lane | null = null, at = 0, kind = '', tried = 0; const jam = far >= 1e9, most = jam ? 3000 : 640, L = this.lanes.length, first = (this.rand() * L) | 0;
    for (let a = 0; a < L && tried < 70; a++) { const l = this.lanes[(first + a) % L]; for (let i = (this.rand() * 5) | 0; i < l.n && tried < 70; i += 5) { const x = l.x[i], z = l.z[i], dx = x - this.px, dz = z - this.pz; if (dx > most || dx < -most || dz > most || dz < -most || dx * dx + dz * dz < 130 * 130) continue; // every spot on every lane that is near enough
      if (l.kept?.[i]) continue;
      const name = l.kinds[(this.rand() * l.kinds.length) | 0], K = KINDS[name]; if (K.rank >= 6) continue; tried++; const s = l.at[i], v = Math.min(l.limit(s), K.knots * KNOT), m = jam ? 1 : this.meets(l, s, v, V); if (!m || m >= best || this.inSight(x, z) || !this.trips.every(q => q === spare || Math.hypot(q.b.x - x, q.b.z - z) > 45 + (q.k.len + K.len) / 2)) continue; best = m; lane = l; at = s; kind = name; } }
    if (!lane) { const K = KINDS[kind = CROSS[(this.rand() * CROSS.length) | 0]], own = this.across(K, kind, V); if (!own) return; lane = own.lane; at = own.s; }
    this.shift(spare, kind, lane, at);
    if (spare.want < spare.b.speed * .6) spare.still = 99;             // it would have to brake at once: somewhere else, then
  }
  /** Takes a boat off the water and puts one of that kind down somewhere else, on its way, with the wake it would have left there. */
  private shift(r: Trip, kind: string, lane: Lane, at: number) {
    const b = r.b, k = KINDS[kind], tracks = this.sea.wakes.tracks, i = tracks.indexOf(r.track), p = lane.spot(at, this.o);
    if (i >= 0) tracks.splice(i, 1);
    this.moved++;
    b.kind = kind; b.len = k.len; b.beam = k.beam; b.id = this.id++; b.x = p.x; b.z = p.z; b.yaw = p.yaw;
    r.steady = false;
    r.k = k; r.lane = lane; r.s = at; r.knots = this.pace(kind); b.speed = Math.min(lane.limit(at), r.knots * KNOT);
    r.off = r.toOff = r.still = r.back = r.trim = r.yawRate = r.vy = r.vp = r.vr = 0; r.h.fill(0);
    r.track.amp = k.amp; r.track.lam = k.lam; r.track.beam = k.beam;
    this.wakeSoFar(r, true); this.think(r);
  }
  /** Is there room here for a boat this size: water, and nothing standing, lying or spanning in it? */
  private roomy(x: number, z: number, k: Kind) {
    const need = k.beam / 2 + 3.5 + k.len * .1; if (this.world.depth(x, z) < k.draft + .3 || !this.world.open(x, z, need) || this.keptFree(x, z, ALONG)) return false;
    for (const i of this.still.get(Math.floor(x / 50) * 4096 + Math.floor(z / 50)) ?? []) { const l = this.lying[i], c = Math.cos(l.b.yaw), s = Math.sin(l.b.yaw), dx = x - l.b.x, dz = z - l.b.z; if (Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - l.k.len / 2), Math.max(0, Math.abs(dz * c - dx * s) - l.k.beam / 2)) < need + 1) return false; }
    for (const d of this.decks) { const dx = d[2] - d[0], dz = d[3] - d[1], u = clamp(((x - d[0]) * dx + (z - d[1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - d[0] - dx * u, z - d[1] - dz * u) < d[4]) return false; }
    for (const m of this.marks) if (Math.abs(m.x - x) < need && Math.abs(m.z - z) < need) return false; return true;
  }
  /** A line over open water that crosses the player's way a moment before he gets there, feeling its way round whatever comes up after that. */
  private across(k: Kind, kind: string, V: number): { lane: Lane; s: number } | null {
    const v = k.knots * KNOT * .95, go = Math.atan2(this.vz, this.vx);
    for (let n = 0; n < 5; n++) {
      const T = 6 + 9 * this.rand(), first = T - 1.5 - 4 * this.rand(), q = this.rand(), side = this.rand() < .5 ? 1 : -1, h = go + side * (q < .7 ? .8 + 1.4 * this.rand() : q < .85 ? Math.PI - .5 * this.rand() : .25 + .5 * this.rand()), C = Math.cos(h), S = Math.sin(h), cx = this.px + this.vx * T, cz = this.pz + this.vz * T, x0 = cx - C * v * first, z0 = cz - S * v * first, d = Math.hypot(x0 - this.px, z0 - this.pz);
      if (d < 130 || this.inSight(x0, z0) || !this.roomy(x0, z0, k) || !this.roomy(cx, cz, k) || !this.trips.every(t => Math.hypot(t.b.x - x0, t.b.z - z0) > 50 + t.k.len / 2)) continue;
      const lead = Math.round(v * first / 12), xs: number[] = [], zs: number[] = []; let ok = true; for (let i = 1; i < lead && ok; i++) ok = this.roomy(x0 + C * 12 * i, z0 + S * 12 * i, k); if (!ok) continue; void V;
      let back = 0; while (back < 34 && this.roomy(x0 - C * 12 * (back + 1), z0 - S * 12 * (back + 1), k)) back++; if (back < 2) continue; for (let i = -back; i <= lead; i++) { xs.push(x0 + C * 12 * i); zs.push(z0 + S * 12 * i); }
      let x = xs[xs.length - 1], z = zs[zs.length - 1], a = h, bend = 0; const lean = (this.rand() - .5) * .05; for (let i = 0; i < 90; i++) { let took = 9; for (const e of [lean, 0, .07, -.07, .15, -.15]) { const t = a + clamp(bend * .5 + e, -.16, .16), c = Math.cos(t), s = Math.sin(t); let free = true; for (let f = 12; f <= 96 && free; f += e === lean || e === 0 ? 28 : 14) free = this.roomy(x + c * f, z + s * f, k); if (free) { took = t; break; } } if (took === 9 && a !== 9) break; bend = took - a; a = took; x += Math.cos(a) * 12; z += Math.sin(a) * 12; if (!this.roomy(x, z, k)) break; xs.push(x); zs.push(z); }
      const m = xs.length; if (m - back - lead < 14) continue; const speeds = xs.map((x, i) => Math.min(40 * KNOT, (8 + Math.max(0, this.world.dist(x, zs[i]) - 14) * .9) * KNOT, Math.sqrt(2 * .8 * 12 * (m - 1 - i)))); return { lane: new Lane('across', [kind], xs, zs, speeds, xs.map(() => 4), false), s: back * 12 };
    }
    return null;
  }
  /** Will a boat here come close to where the player will be in 4 to 16 seconds? 0 if not, otherwise lower is better. */
  private meets(l: Lane, s: number, v: number, V: number) { if (V < 5) return 0; let least = 1e9, when = 0; for (let t = 2; t < 17; t += 1.5) { const p = l.spot(s + v * t, this.o), x = p.x - this.px - this.vx * t, z = p.z - this.pz - this.vz * t, d = x * x + z * z; if (d < least) { least = d; when = t; } } return least < 85 * 85 && when > 2 ? 1 + Math.sqrt(least) * .02 + Math.abs(when - 8) * .1 : 0; }

  /** Boats that lie still: they only lift and lean with the water, and only those near enough to see it. */
  private rest(dt: number) {
    const k6 = this.n % 6; for (let i = 0; i < this.lying.length; i++) { const l = this.lying[i], b = l.b, dx = b.x - this.px, dz = b.z - this.pz; if (dx > 260 || dx < -260 || dz > 260 || dz < -260 || l.k.len > 100) continue;
      if (i % 6 === k6) { const w = this.sea.at(b.x, b.z, this.w, 1), c = Math.cos(b.yaw), s = Math.sin(b.yaw), soft = Math.min(1, 8 / l.k.len); l.y = w.y * (.4 + .5 * soft); l.p = clamp((w.sx * c + w.sz * s) * .5 * soft, -.12, .12); l.r = clamp((w.sx * s - w.sz * c) * .7 * soft, -.16, .16); }
      const e = Math.min(1, dt * 3); b.y += (l.y - b.y) * e; b.pitch += (l.p - b.pitch) * e; b.roll += (l.r - b.roll) * e; }
  }
}
