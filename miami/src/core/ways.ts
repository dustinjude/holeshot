// Ways over the water: from any spot to any other, round the islands, between the posts of the bridges and clear of the docks.
// First the shortest way over a grid of squares, then the corners are taken out and rounded until a ski can ride it at speed.
// A long one takes some work, so it is done a little in every tick: ask with find(), then call work() until it gives the way.
import { clamp, wrapPi } from './types.ts';
import { type World } from './world.ts';

const CELL = 5, ROOM = 15;                    // the squares of the grid, and how much room round a spot is still worth something, metres
const STEP = 5;                               // metres between the points of a way

/** Something to ride along: a closed line like a race course, or one with an end like a trip. */
export interface Lead {
  readonly n: number; readonly x: Float32Array; readonly z: Float32Array;
  readonly bend: Float32Array;                // how sharply it turns at each point, one over the radius
  readonly open?: boolean;                    // it has an end
  spot(i: number, x: number, z: number, ahead?: number): [heading: number, bend: number, x: number, z: number];
}

/** A way from one spot to another, a point every few metres. */
export class Way implements Lead {
  readonly n: number; readonly x: Float32Array; readonly z: Float32Array; readonly bend: Float32Array;
  readonly open = true;
  readonly long: number;                      // how far it is, metres
  constructor(x: ArrayLike<number>, z: ArrayLike<number>) {
    const n = this.n = x.length; this.x = Float32Array.from(x); this.z = Float32Array.from(z); this.bend = new Float32Array(n);
    let l = 0;
    for (let i = 0; i < n; i++) {
      if (i) l += Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
      if (!i || i > n - 2) continue;
      const ax = x[i] - x[i - 1], az = z[i] - z[i - 1], bx = x[i + 1] - x[i], bz = z[i + 1] - z[i];
      this.bend[i] = Math.atan2(ax * bz - az * bx, ax * bx + az * bz) / Math.max(1, (Math.hypot(ax, az) + Math.hypot(bx, bz)) / 2);
    }
    this.long = l;
  }
  heading(i: number) { const a = clamp(i - 1, 0, this.n - 1), b = clamp(i + 1, 0, this.n - 1); return Math.atan2(this.z[b] - this.z[a], this.x[b] - this.x[a]); }
  /** The way beside (x, z), whose nearest point is `i`, or `ahead` metres further on. It never leads past its end. */
  spot(i: number, x: number, z: number, ahead = 0): [heading: number, bend: number, x: number, z: number] {
    const X = this.x, Z = this.z, last = this.n - 1;
    if (last < 1) return [Math.atan2(Z[0] - z, X[0] - x), 0, X[0], Z[0]];   // so near that the way is a single spot: straight to it
    let a = clamp(i, 0, last - 1), dx = X[a + 1] - X[a], dz = Z[a + 1] - Z[a], l = Math.hypot(dx, dz) || 1, u = ((x - X[a]) * dx + (z - Z[a]) * dz) / l;
    if (u < 0 && a > 0) { a--; dx = X[a + 1] - X[a]; dz = Z[a + 1] - Z[a]; l = Math.hypot(dx, dz) || 1; u = ((x - X[a]) * dx + (z - Z[a]) * dz) / l; }
    for (u += ahead; u > l && a < last - 1;) { u -= l; a++; dx = X[a + 1] - X[a]; dz = Z[a + 1] - Z[a]; l = Math.hypot(dx, dz) || 1; }
    const k = clamp(u / l, 0, 1), h = this.heading(a);
    return [h + wrapPi(this.heading(a + 1) - h) * k, this.bend[a] + (this.bend[a + 1] - this.bend[a]) * k, X[a] + dx * k, Z[a] + dz * k];
  }
  /** The point nearest to a spot, looked for from `from` on. */
  nearest(x: number, z: number, from = 0, to = this.n) { let b = 1e12, k = from; for (let i = from; i < Math.min(to, this.n); i++) { const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2; if (d < b) { b = d; k = i; } } return k; }
}

/** What a hull needs: metres of free water on either side, metres under it, and metres over it for the bridges. */
export interface Needs { wide: number; deep: number; tall: number }
export const SKI: Needs = { wide: 4, deep: .4, tall: 2 };

export class Ways {
  private world: World;
  private needs: Needs;
  private w: number; private h: number;
  private room: Uint8Array;                   // how much there is round the middle of each square, half metres and one; 0: not looked at yet; 1: none
  private cost: Float32Array; private from: Uint8Array; private mark: Uint16Array;
  private round = 0;
  private heap = new Int32Array(1 << 16); private key = new Float32Array(1 << 16); private n = 0;
  private to = 0; private at = 0; private busy = false;
  private goal = [0, 0, 0, 0];
  private low: { x0: number; z0: number; x1: number; z1: number; r: number }[] = [];      // stretches of bridge that this hull does not fit under

  constructor(world: World, needs = SKI) {
    this.world = world; this.needs = needs;
    this.w = Math.floor(2 * world.hx / CELL); this.h = Math.floor(2 * world.hz / CELL);
    const n = this.w * this.h;
    this.room = new Uint8Array(n); this.cost = new Float32Array(n); this.from = new Uint8Array(n); this.mark = new Uint16Array(n);
    for (const b of world.built.bridges) {
      let L = 0, s = 0;
      for (let i = 1; i < b.p.length; i++) L += Math.hypot(b.p[i][0] - b.p[i - 1][0], b.p[i][1] - b.p[i - 1][1]);
      for (let i = 1; i < b.p.length; i++) {
        const [ax, az] = b.p[i - 1], [bx, bz] = b.p[i], l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(l / 12));
        for (let k = 0; k < m; k++) { const u = (k + .5) / m; if (world.deck(b, (s + l * u) / L) < needs.tall + .4) this.low.push({ x0: ax + (bx - ax) * k / m, z0: az + (bz - az) * k / m, x1: ax + (bx - ax) * (k + 1) / m, z1: az + (bz - az) * (k + 1) / m, r: b.w / 2 }); }
        s += l;
      }
    }
  }

  /** Metres of free water round a spot, up to ROOM. */
  free(x: number, z: number) {
    const W = this.world;
    if (Math.abs(x) > W.hx - 60 || Math.abs(z) > W.hz - 60 || W.depth(x, z) < this.needs.deep) return 0;
    let r = Math.min(ROOM, W.dist(x, z));
    if (r <= 0) return 0;
    const line = (s: { x0: number; z0: number; x1: number; z1: number; r: number }) => {
      const dx = s.x1 - s.x0, dz = s.z1 - s.z0, t = clamp(((x - s.x0) * dx + (z - s.z0) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      r = Math.min(r, Math.hypot(x - s.x0 - dx * t, z - s.z0 - dz * t) - s.r);
    };
    W.near(x, z, ROOM, s => { if (s.kind === 'dock' || s.kind === 'post') line(s); });
    for (const s of this.low) line(s);
    return Math.max(0, r);
  }
  private look(i: number) { let r = this.room[i]; if (!r) r = this.room[i] = 1 + Math.round(2 * this.free(this.px(i), this.pz(i))); return (r - 1) / 2; }
  private px(i: number) { return (i % this.w + .5) * CELL - this.world.hx; }
  private pz(i: number) { return (Math.floor(i / this.w) + .5) * CELL - this.world.hz; }
  private cell(x: number, z: number) { return clamp(Math.floor((z + this.world.hz) / CELL), 0, this.h - 1) * this.w + clamp(Math.floor((x + this.world.hx) / CELL), 0, this.w - 1); }
  /** The nearest square that has room, looked for in growing rings. */
  private water(x: number, z: number) {
    const c = this.cell(x, z), i0 = c % this.w, j0 = Math.floor(c / this.w);
    let best = -1, most = 1e9;
    for (let r = 0; r < 24 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r || i0 + i < 0 || j0 + j < 0 || i0 + i >= this.w || j0 + j >= this.h) continue;
      const k = (j0 + j) * this.w + i0 + i, d = i * i + j * j;
      if (d < most && this.look(k) >= this.needs.wide) { most = d; best = k; }
    }
    return best;
  }

  private push(i: number, k: number) {
    if (this.n >= this.heap.length) { const h = new Int32Array(this.n * 2), q = new Float32Array(this.n * 2); h.set(this.heap); q.set(this.key); this.heap = h; this.key = q; }
    const H = this.heap, K = this.key;
    let c = this.n++;
    while (c) { const p = (c - 1) >> 1; if (K[p] <= k) break; H[c] = H[p]; K[c] = K[p]; c = p; }
    H[c] = i; K[c] = k;
  }
  private pop() {
    const H = this.heap, K = this.key, top = H[0], i = H[--this.n], k = K[this.n];
    let c = 0;
    for (;;) { let d = 2 * c + 1; if (d >= this.n) break; if (d + 1 < this.n && K[d + 1] < K[d]) d++; if (K[d] >= k) break; H[c] = H[d]; K[c] = K[d]; c = d; }
    H[c] = i; K[c] = k;
    return top;
  }
  private left(i: number) { const dx = Math.abs(i % this.w - this.to % this.w), dz = Math.abs(Math.floor(i / this.w) - Math.floor(this.to / this.w)); return (Math.max(dx, dz) + .4142 * Math.min(dx, dz)) * CELL * 1.04; }

  /** Begins to look for a way. The one before, if it is not finished, is dropped. */
  find(x0: number, z0: number, x1: number, z1: number) {
    if (++this.round > 65500) { this.round = 1; this.mark.fill(0); }
    this.goal = [x0, z0, x1, z1]; this.n = 0; this.busy = true;
    const a = this.at = this.water(x0, z0); this.to = this.water(x1, z1);
    if (a < 0 || this.to < 0) return;
    this.mark[a] = this.round; this.cost[a] = 0; this.from[a] = 8; this.push(a, this.left(a));
  }
  /** Goes on looking: `much` squares at most. Gives the way when it has it, null while it is looking, false if there is none. */
  work(much = 2500): Way | null | false {
    if (!this.busy) return false;
    if (this.at < 0 || this.to < 0) { this.busy = false; return false; }
    const W = this.w, C = this.cost, M = this.mark, R = this.round, wide = this.needs.wide;
    while (much-- > 0) {
      if (!this.n) { this.busy = false; return false; }
      const i = this.pop();
      if (i === this.to) { this.busy = false; return this.smooth(i); }
      if (this.from[i] & 16) continue;                                     // looked at from here before
      this.from[i] |= 16;
      const cx = i % W, base = C[i];
      for (let d = 0; d < 8; d++) {
        const dx = DX[d], j = i + dx + DZ[d] * W;
        if (cx + dx < 0 || cx + dx >= W || j < 0 || j >= C.length) continue;
        const seen = M[j] === R;
        if (seen && this.from[j] & 16) continue;
        const r = this.look(j);
        if (r < wide) continue;
        const c = base + (d & 1 ? 1.4142 : 1) * CELL * (1 + 1.1 * (1 - Math.min(1, r / ROOM)));
        if (seen && c >= C[j]) continue;
        M[j] = R; C[j] = c; this.from[j] = d; this.push(j, c + this.left(j));
      }
    }
    return null;
  }
  /** All at once, for a test or behind a cover. */
  now(x0: number, z0: number, x1: number, z1: number): Way | null { this.find(x0, z0, x1, z1); for (;;) { const w = this.work(1e5); if (w === false) return null; if (w) return w; } }

  // What it costs to go straight from a to b, or a very high number if something is in the way.
  private straight(ax: number, az: number, bx: number, bz: number) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / (CELL * .8)));
    let c = 0;
    for (let k = 0; k <= n; k++) { const r = this.look(this.cell(ax + (bx - ax) * k / n, az + (bz - az) * k / n)); if (r < this.needs.wide) return 1e9; c += 1 + 1.1 * (1 - Math.min(1, r / ROOM)); }
    return c * l / (n + 1);
  }
  private smooth(end: number): Way {
    const px: number[] = [], pz: number[] = [], cost: number[] = [], W = this.w, [x0, z0, x1, z1] = this.goal;
    for (let i = end; ;) { px.push(this.px(i)); pz.push(this.pz(i)); cost.push(this.cost[i]); const d = this.from[i] & 15; if (d > 7) break; i -= DX[d] + DZ[d] * W; }
    px.reverse(); pz.reverse(); cost.reverse();
    // From corner to corner: as far straight on as costs no more than the way along the squares.
    const kx = [x0], kz = [z0];
    for (let i = 0; i < px.length - 1;) {
      let j = Math.min(px.length - 1, i + 1);
      for (let far = 2; i + far < px.length || far === 2; far *= 2) { const k = Math.min(px.length - 1, i + far); if (this.straight(px[i], pz[i], px[k], pz[k]) <= (cost[k] - cost[i]) * 1.01 + .5) j = k; else break; if (k === px.length - 1) break; }
      for (let more = (j - i) >> 1; more > 0; more >>= 1) { const k = j + more; if (k < px.length && this.straight(px[i], pz[i], px[k], pz[k]) <= (cost[k] - cost[i]) * 1.01 + .5) j = k; }
      i = j; kx.push(px[i]); kz.push(pz[i]);
    }
    kx[kx.length - 1] = x1; kz[kz.length - 1] = z1;
    // A point every few metres, and then every one drawn toward the middle of its neighbours, over a longer and longer reach, as long as it keeps its room.
    const x: number[] = [], z: number[] = [];
    for (let i = 1; i < kx.length; i++) { const l = Math.hypot(kx[i] - kx[i - 1], kz[i] - kz[i - 1]), n = Math.max(1, Math.round(l / STEP)); for (let k = 0; k < n; k++) { x.push(kx[i - 1] + (kx[i] - kx[i - 1]) * k / n); z.push(kz[i - 1] + (kz[i] - kz[i - 1]) * k / n); } }
    x.push(x1); z.push(z1);
    const n = x.length;
    // In the open the squares know well enough how much room there is; near something it is measured.
    const room = (X: number, Z: number) => { const r = this.look(this.cell(X, Z)); return r > 11 ? r : this.free(X, Z); }, keep = this.needs.wide + 1.5;
    for (const reach of [9, 6, 4, 3, 2, 1, 2, 1]) for (let pass = 0; pass < 6; pass++) for (let i = 1; i < n - 1; i++) {
      const r = Math.min(reach, i, n - 1 - i);
      let nx = x[i] + ((x[i - r] + x[i + r]) / 2 - x[i]) * .5, nz = z[i] + ((z[i - r] + z[i + r]) / 2 - z[i]) * .5;
      // At speed a corner needs more air than a gap between two posts: ten metres where they are to be had, and what there is where they are not.
      const was = room(x[i], z[i]), now = room(nx, nz), want = clamp(was + .4, keep, 10);
      if (now < want) {
        const gx = this.free(nx + 1, nz) - this.free(nx - 1, nz), gz = this.free(nx, nz + 1) - this.free(nx, nz - 1), l = Math.hypot(gx, gz);
        if (l > .05) { const by = Math.min(1.5, want - now); nx += gx / l * by; nz += gz / l * by; }
        if (room(nx, nz) < Math.min(keep, was)) continue;
      }
      // Nor may the step to a neighbour grow long or lead across something thin, the end of a jetty for one.
      if (now < 14 && [i - 1, i + 1].some(k => {
        const d = Math.hypot(nx - x[k], nz - z[k]);
        return (d > STEP * 1.4 && d > Math.hypot(x[i] - x[k], z[i] - z[k])) || room((nx + x[k]) / 2, (nz + z[k]) / 2) < Math.min(this.needs.wide, room((x[i] + x[k]) / 2, (z[i] + z[k]) / 2));
      })) continue;
      x[i] = nx; z[i] = nz;
    }
    return new Way(x, z);
  }
}
const DX = [1, 1, 0, -1, -1, -1, 0, 1, 0], DZ = [0, 1, 1, 1, 0, -1, -1, -1, 0];
