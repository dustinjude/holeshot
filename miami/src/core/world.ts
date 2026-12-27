// The map: the shape of the shore, how deep the water is, what stands in it. The files are made by tools/world.py and tools/swell.py.
import { clamp } from './types.ts';

export interface Bridge { w: number; h: number; k: string; len: number; p: [number, number][] }     // deck width, height of the deck over the water at mid span, kind of road, length, line
export interface Pier { w: number; p: [number, number][] }
export type Estate = [x: number, z: number, out: number, front: number, deep: number, high: number, style: number, dock: number]; // `out` is the angle that faces the water
export interface Built { bridges: Bridge[]; piers: Pier[]; trees: [number, number][]; estates: Estate[] }
/** A thing in the water that a hull runs into. A post is one spot (x1 = x0), a dock edge or a wall is a line. `y1` is its top. */
export interface Solid { x0: number; z0: number; x1: number; z1: number; r: number; y1: number; kind: 'wall' | 'beach' | 'wild' | 'dock' | 'post' }
export interface Blocks { n: number; top: Float32Array; base: Float32Array; kind: Uint8Array; start: Uint32Array; xz: Float32Array } // buildings: corners start[i] to start[i+1], two numbers each

export type Read = (name: string) => Promise<ArrayBuffer>; // gives a file from the world folder, already unpacked

const undelta = (a: Uint8Array, w: number, h: number, o: number) => { const r = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0, v = 0; i < w; i++) { v = (v + a[o + j * w + i]) & 255; r[j * w + i] = v; } return r; };
const CELL = 24; // solids are filed in squares this big

export class World {
  readonly hx = 2450; readonly hz = 2300;                    // half the size of the map; past the east edge the ocean goes on
  readonly w = 1960; readonly h = 1840; readonly cell = 2.5;   // the grid of `sd` and `dep`
  sd!: Uint8Array;      // distance to the shore: (b - 128) * .75 metres, positive on the water
  dep!: Uint8Array;     // depth: (b / 255) squared * 25 metres
  readonly rw = 245; readonly rh = 230; readonly rcell = 20; reach!: Uint8Array; // two bytes a cell: how big the long and the short wind waves get
  readonly sw = 980; readonly sh = 920; readonly scell = 5; swellA!: Int8Array; swellB!: Int8Array; surf!: Uint8Array; // swell as (real, imaginary) pairs, and how much it breaks
  swell: { period: number; cap: number }[] = [];
  paint!: Uint8Array;   // what the ground is, on the 1960 x 1840 grid: 0 water 1 bare 2 grass 3 trees 4 sand 5 road 6 paved 7 under a building
  land!: { pos: Float32Array; index: Uint32Array };           // the ground as triangles
  shore: { x0: number; z0: number; x1: number; z1: number; kind: 0 | 1 | 2 }[] = []; // its edge, land on a fixed side (see `landSide`): 0 wall, 1 beach, 2 mangrove or rock
  plots: Estate[] = [];                                       // the estates that have room for a house: the others have one of the city's towers on them
  lifts: [x: number, z: number, yaw: number][] = [];          // boat lifts beside the docks
  blocks!: Blocks; built!: Built; solids: Solid[] = []; private grid = new Map<number, number[]>();

  static async load(read: Read): Promise<World> {
    const m = new World(); const [fi, re, gr, bu, la, sw, js, sj] = await Promise.all(['field.bin', 'reach.bin', 'ground.bin', 'buildings.bin', 'land.bin', 'swell.bin', 'built.json', 'swell.json'].map(read));
    const f = new Uint8Array(fi), n = m.w * m.h; m.sd = undelta(f, m.w, m.h, 0); m.dep = undelta(f, m.w, m.h, n); m.reach = new Uint8Array(re); m.paint = new Uint8Array(gr);
    const s = new Uint8Array(sw), k = m.sw * m.sh, plane = (i: number) => new Int8Array(undelta(s, m.sw, m.sh, i * k).buffer), pair = (i: number) => { const a = plane(i), b = plane(i + 1), r = new Int8Array(2 * k); for (let q = 0; q < k; q++) { r[2 * q] = a[q]; r[2 * q + 1] = b[q]; } return r; };
    m.swellA = pair(0); m.swellB = pair(2); m.surf = new Uint8Array(plane(4).buffer); const text = (b: ArrayBuffer) => JSON.parse(new TextDecoder().decode(b)); m.swell = text(sj).swells; m.built = text(js);
    { const [nb, nc] = new Uint32Array(bu, 0, 2), hd = new Uint16Array(bu, 8, 2 * nb), xz = new Int16Array(bu, 8 + 4 * nb, 2 * nc), vn = new Uint8Array(bu, 8 + 4 * nb + 4 * nc, nb), kind = new Uint8Array(bu, 8 + 5 * nb + 4 * nc, nb);
      const start = new Uint32Array(nb + 1); for (let i = 0; i < nb; i++) start[i + 1] = start[i] + vn[i]; m.blocks = { n: nb, top: Float32Array.from({ length: nb }, (_, i) => hd[2 * i] / 10), base: Float32Array.from({ length: nb }, (_, i) => hd[2 * i + 1] / 10), kind, start, xz: Float32Array.from(xz, v => v / 12) }; }
    { const [nv, ni, ne] = new Uint32Array(la, 0, 3), v = new Int16Array(la, 12 + 4 * ni, 3 * nv), e = new Int16Array(la, 12 + 4 * ni + 6 * nv, 3 * ne), pos = new Float32Array(3 * nv); for (let i = 0; i < nv; i++) { pos[3 * i] = v[3 * i] / 12; pos[3 * i + 1] = v[3 * i + 1] / 100; pos[3 * i + 2] = v[3 * i + 2] / 12; }
      m.land = { pos, index: new Uint32Array(la, 12, ni) }; for (let i = 0, a = 0; i < ne; i++) if (e[3 * i] === 32767) { for (let q = a; q < i; q++) { const r = q + 1 < i ? q + 1 : a; m.edge(e[3 * q] / 12, e[3 * q + 1] / 12, e[3 * r] / 12, e[3 * r + 1] / 12, e[3 * q + 2] as 0 | 1 | 2); } a = i + 1; } }
    m.stand(); return m;
  }
  private edge(x0: number, z0: number, x1: number, z1: number, kind: 0 | 1 | 2) {
    const X = this.hx + 20, Z = this.hz + 20; if ((Math.abs(x0) > X && Math.abs(x1) > X) || (Math.abs(z0) > Z && Math.abs(z1) > Z)) return; // the cut edge of the map is no shore
    this.shore.push({ x0, z0, x1, z1, kind });
  }
  /** Which way the land lies from a stretch of shore: a unit vector (x, z) pointing inland. */
  landSide(e: { x0: number; z0: number; x1: number; z1: number }): [number, number] { const dx = e.x1 - e.x0, dz = e.z1 - e.z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, mx = (e.x0 + e.x1) / 2, mz = (e.z0 + e.z1) / 2; return this.dist(mx + nx * 2.5, mz + nz * 2.5) < this.dist(mx - nx * 2.5, mz - nz * 2.5) ? [nx, nz] : [-nx, -nz]; }

  // Everything a hull can run into, worked out once from the same data the picture is built from.
  private stand() {
    const add = (s: Solid) => { const i = this.solids.push(s) - 1, r = s.r + 3; for (let a = Math.floor((Math.min(s.x0, s.x1) - r) / CELL); a <= Math.floor((Math.max(s.x0, s.x1) + r) / CELL); a++) for (let b = Math.floor((Math.min(s.z0, s.z1) - r) / CELL); b <= Math.floor((Math.max(s.z0, s.z1) + r) / CELL); b++) { const k = a * 4096 + b, g = this.grid.get(k); g ? g.push(i) : this.grid.set(k, [i]); } };
    for (const e of this.shore) add({ x0: e.x0, z0: e.z0, x1: e.x1, z1: e.z1, r: 0, y1: 1.25, kind: e.kind === 1 ? 'beach' : e.kind === 2 ? 'wild' : 'wall' });
    for (const b of this.built.bridges) for (const q of this.pylons(b)) add({ x0: q[0], z0: q[1], x1: q[0], z1: q[1], r: q[2], y1: 30, kind: 'post' });
    for (const p of this.built.piers) for (let i = 1; i < p.p.length; i++) { const [a, b] = p.p[i - 1], [c, d] = p.p[i]; add({ x0: a, z0: b, x1: c, z1: d, r: p.w / 2, y1: 1.1, kind: 'dock' }); }
    this.plots = this.built.estates.filter(e => !this.taken(e));
    for (const e of this.plots) { const d = this.dockOf(e); if (d) add({ ...d, r: 1.1, y1: 1.05, kind: 'dock' }); }
    // A boat lift beside the longer docks: four posts, with the boat's bed between them. All are found before any is added, so that none is in another's way.
    for (const e of this.plots) {
      const d = this.dockOf(e); if (!d || e[7] < 9.5 || e[6] % 10 >= 6) continue;
      const c = Math.cos(e[2]), s = Math.sin(e[2]), side = e[6] % 2 ? 1 : -1, o = side * 3.35, x = d.x1 - c * 3.1 - s * o, z = d.z1 - s * 3.1 + c * o;
      if (this.dist(x, z) > 4 && this.open(x - s * side, z + c * side, 2.1)) this.lifts.push([x, z, e[2]]);
    }
    for (const [x, z, yaw] of this.lifts) {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (const a of [-1.9, 1.9]) for (const b of [-1.7, 1.7]) { const px = x + c * a - s * b, pz = z + s * a + c * b; add({ x0: px, z0: pz, x1: px, z1: pz, r: .15, y1: 2.5, kind: 'post' }); }
    }
  }
  // Whether one of the city's buildings already stands on a plot: at the ends of the islands a few do, and those get no house, no garden and no dock.
  private taken(e: Estate) {
    const B = this.blocks, c = Math.cos(e[2]), s = Math.sin(e[2]), mx = e[0] - c * 4, mz = e[1] - s * 4, h = e[3] / 2;
    for (let b = 0; b < B.n; b++) {
      const i0 = B.start[b], i1 = B.start[b + 1]; if (Math.abs(B.xz[2 * i0] - mx) > 120 || Math.abs(B.xz[2 * i0 + 1] - mz) > 120) continue;
      let inside = false;
      for (let i = i0, j = i1 - 1; i < i1; j = i++) {
        const x = B.xz[2 * i], z = B.xz[2 * i + 1], f = (x - e[0]) * c + (z - e[1]) * s, r = Math.abs((z - e[1]) * c - (x - e[0]) * s);
        if (f > -e[4] && f < 9 && r < h) return true; // a corner of the building is on the plot
        if (z > mz !== B.xz[2 * j + 1] > mz && mx < (B.xz[2 * j] - x) * (mz - z) / (B.xz[2 * j + 1] - z) + x) inside = !inside;
      }
      if (inside) return true; // the plot is in the middle of the building
    }
    return false;
  }
  /** An estate's own dock, from its seawall out over the water, or null. */
  dockOf(e: Estate) { if (!e[7]) return null; const c = Math.cos(e[2]), s = Math.sin(e[2]); let x = e[0], z = e[1], k = 0; while (this.dist(x, z) < .4 && k++ < 40) { x += c; z += s; } return k > 39 ? null : { x0: x - c, z0: z - s, x1: x + c * e[7], z1: z + s * e[7] }; }
  /** The columns of a bridge: x, z, radius. Rows every 24 m or so, the middle span wider, columns side by side under a broad deck. */
  pylons(b: Bridge): [number, number, number][] {
    const out: [number, number, number][] = [], seg: number[] = []; let L = 0; for (let i = 1; i < b.p.length; i++) { const l = Math.hypot(b.p[i][0] - b.p[i - 1][0], b.p[i][1] - b.p[i - 1][1]); seg.push(l); L += l; }
    const gap = b.h > 6 ? 26 : 15, n = Math.max(1, Math.round(L / gap)), across = b.w > 20 ? 3 : b.w > 9 ? 2 : 1, r = b.h > 6 ? .9 : .45; if (L < 12) return out;
    for (let k = 1; k < n; k++) { if (n > 4 && n % 2 === 0 && k === n / 2) continue; let s = k / n * L, i = 0; while (i < seg.length - 1 && s > seg[i]) s -= seg[i++]; const [a, c] = b.p[i], [d, e] = b.p[i + 1], u = s / (seg[i] || 1), tx = (d - a) / (seg[i] || 1), tz = (e - c) / (seg[i] || 1);
      for (let q = 0; q < across; q++) { const o = across === 1 ? 0 : (q / (across - 1) - .5) * (b.w - 4); out.push([a + (d - a) * u - tz * o, c + (e - c) * u + tx * o, r]); } }
    return out;
  }
  /** How high the deck of a bridge is, `u` of the way along it: low at the banks, up to `h` in the middle. */
  deck(b: Bridge, u: number) { const lo = Math.min(3.4, b.h); return lo + (b.h - lo) * Math.sin(Math.PI * clamp(u, 0, 1)) ** 1.4; }
  /** Calls back for every solid that may be within r of a spot. */
  near(x: number, z: number, r: number, f: (s: Solid, i: number) => void) { const a0 = Math.floor((x - r) / CELL), a1 = Math.floor((x + r) / CELL), b0 = Math.floor((z - r) / CELL), b1 = Math.floor((z + r) / CELL), many = a1 > a0 || b1 > b0, seen: number[] = []; for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const g = this.grid.get(a * 4096 + b); if (g) for (const i of g) { if (many) { if (seen.includes(i)) continue; seen.push(i); } f(this.solids[i], i); } } }

  private bil(a: Uint8Array, x: number, z: number) { const fx = clamp((x + this.hx) / this.cell - .5, 0, this.w - 1.001), fz = clamp((z + this.hz) / this.cell - .5, 0, this.h - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, p = j * this.w + i; return (a[p] * (1 - u) + a[p + 1] * u) * (1 - v) + (a[p + this.w] * (1 - u) + a[p + this.w + 1] * u) * v; }
  /** Metres to the shore, positive on the water, negative on land. Good to 95 m either way. */
  dist(x: number, z: number) { return (this.bil(this.sd, x, z) - 128) * .75; }
  /** Metres of water under the resting surface. Falls to nothing at the very edge of the land. */
  depth(x: number, z: number) { const d = this.bil(this.dep, x, z) / 255; return Math.min(d * d * 25, Math.max(0, this.dist(x, z) + .8) * .8); }
  ground(x: number, z: number) { const i = Math.floor((x + this.hx) / this.cell), j = Math.floor((z + this.hz) / this.cell); return i < 0 || j < 0 || i >= this.w || j >= this.h ? 0 : this.paint[j * this.w + i]; }
  /** Is there open water at least r metres in every direction? */
  open(x: number, z: number, r = 6) { if (x < -this.hx + 40 || x > this.hx - 40 || Math.abs(z) > this.hz - 40 || this.dist(x, z) < r) return false; let ok = true; this.near(x, z, r, s => { if (!ok) return; const dx = s.x1 - s.x0, dz = s.z1 - s.z0, l = dx * dx + dz * dz, u = l ? clamp(((x - s.x0) * dx + (z - s.z0) * dz) / l, 0, 1) : 0; if (Math.hypot(x - s.x0 - dx * u, z - s.z0 - dz * u) < r + s.r) ok = false; }); return ok; }
}
