// The one truth about the water: wind waves in three sizes, two ocean swells bent by the real sea floor, the live wakes round the player, and boats' wakes.
// The picture reads it as textures, the hulls read the very same numbers through `at`. The heavy part is native/sea.c, compiled to WebAssembly.
import { clamp, G, rng, type Press, type Water } from './types.ts';
import { Wakes } from './wakes.ts';
import { type World } from './world.ts';

export const TICK = 1 / 60;              // the sea only ever moves by this much
export const LONG = 150, MID = 21, FINE = 3.7, N = 128;   // size in metres of the three repeating patches, and their grid
export const PATCH = 128, PN = 256;      // the live patch round the player: metres, grid

type F32 = Float32Array<ArrayBuffer>; type U16 = Uint16Array<ArrayBuffer>;
interface Band { L: number; lam: number; o: number; p: number; r: number; k: number; h: number; old: number; foam: number; oa: number; ot: number; a: number; b: number }
interface Wasm { memory: WebAssembly.Memory; alloc(n: number): number; ocean(...a: number[]): void; pack(...a: number[]): void; pack_fine(...a: number[]): void; keep(...a: number[]): void; wake_waves(...a: number[]): void; wake_window(...a: number[]): void; pack_wake(...a: number[]): void }

// One patch of wind waves: a JONSWAP sea, spread in direction, as random starting amplitudes for every wave that fits the patch.
function spectrum(L: number, kmin: number, kmax: number, seed: number, wind: number, fetch: number, dir: number, spread: number) {
  const n2 = N * N, r = rng(seed), gauss = () => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }; const hr = new Float32Array(n2), hi = new Float32Array(n2), om = new Float32Array(n2), kx = new Float32Array(n2), kz = new Float32Array(n2), ik = new Float32Array(n2);
  const wp = 22 * Math.cbrt(G * G / (wind * fetch)), al = .076 * Math.pow(wind * wind / (fetch * G), .22), dk = 2 * Math.PI / L, S = (w: number) => al * G * G / w ** 5 * Math.exp(-1.25 * (wp / w) ** 4) * 3.3 ** Math.exp(-((w - wp) ** 2) / (2 * (w <= wp ? .07 : .09) ** 2 * wp * wp));
  let norm = 0; for (let i = -180; i < 180; i++) norm += Math.max(0, Math.cos(i * Math.PI / 360)) ** (2 * spread) * (2 * Math.PI / 360);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = i < N / 2 ? i : i - N, q = j < N / 2 ? j : j - N, a = j * N + i, x = p * dk, z = q * dk, k = Math.hypot(x, z); kx[a] = x; kz[a] = z; if (k < 1e-6 || p === -N / 2 || q === -N / 2) continue; ik[a] = 1 / k; const w = Math.sqrt(G * k); om[a] = w; const g1 = gauss(), g2 = gauss(); if (k < kmin || k >= kmax) continue;
    const amp = .5 * Math.sqrt(S(w) * Math.max(0, Math.cos((Math.atan2(z, x) - dir) / 2)) ** (2 * spread) / norm * G / (2 * w) / k) * dk; hr[a] = g1 * amp; hi[a] = g2 * amp; }
  return { hr, hi, om, kx, kz, ik };
}
const twiddles = (n: number) => { const t: number[] = []; for (let m = n; m > 1;) { const r = m % 4 === 0 ? 4 : 2, q = m / r; for (let p = 0; p < q; p++) for (let u = 1; u < 4; u++) t.push(Math.cos(2 * Math.PI * p * u / m), Math.sin(2 * Math.PI * p * u / m)); m = q; } return t; };

export class Sea {
  t = 0; ticks = 0;                      // sea time in seconds: the clock for wakes too
  chop = 1; surge = 1;                   // how big the wind waves and the swell are today: 0 is glass, 1 an ordinary breezy day, 1.6 a rough one
  readonly wakes = new Wakes();
  readonly phase = new Float32Array(4);  // cos and sin of the two swells now
  readonly centre = new Float32Array(2); // middle of the live patch
  readonly wind = Math.atan2(-.34, -1);  // the way the wind blows
  patchStamp = 0; fineStamp = 0;         // go up when those textures change
  /** What the picture uploads. Long and mid: A is sideways x, height, sideways z, foam; T is slope x, slope z, fold, foam. Fine: T only. Patch: height, slope x, slope z, foam. Half floats. */
  readonly tex: { longA: U16; longT: U16; midA: U16; midT: U16; fineT: U16; patch: U16 };
  private X: Wasm; private B: Band[] = []; private tw: number; private tw2: number; private wk: Record<string, number> = {}; private F: F32; private W: World; private frac = 1;

  static async load(wasm: BufferSource, world: World) { const { instance } = await WebAssembly.instantiate(wasm, {}); return new Sea(instance.exports as unknown as Wasm, world); }
  private constructor(X: Wasm, world: World) {
    this.X = X; this.W = world; const n = N * N, al = (k: number) => X.alloc(k * 4), pn = PN * PN; const ks = [[0, 2 * Math.PI / 3.4], [2 * Math.PI / 3.4, 2 * Math.PI / .42], [2 * Math.PI / .42, 1e9]], Ls = [LONG, MID, FINE], T1 = twiddles(N), T2 = twiddles(PN); this.tw = al(T1.length); this.tw2 = al(T2.length);
    for (let i = 0; i < 3; i++) this.B.push({ L: Ls[i], lam: i ? .8 : 1, p: al(2 * n), r: al(2 * n), k: al(3 * n), h: al(4 * n), o: al(8 * n), old: al(n), foam: al(n), oa: al(2 * n), ot: al(2 * n), a: al(n), b: al(n) });
    for (const k of ['re', 'im', 'foam', 'old', 'a', 'b']) this.wk[k] = al(pn); this.wk.e = al(3 * pn); this.wk.x = al(PN); this.wk.z = al(PN); this.wk.o = al(2 * pn);
    const F = this.F = new Float32Array(X.memory.buffer as ArrayBuffer), u16 = (p: number, k: number) => new Uint16Array(X.memory.buffer as ArrayBuffer, p, k); F.set(T1, this.tw >> 2); F.set(T2, this.tw2 >> 2);
    this.B.forEach((b, i) => { const s = spectrum(b.L, ks[i][0], ks[i][1], [3, 5, 9][i], 8, 8000, this.wind, 7), H = b.h >> 2, K = b.k >> 2, R = b.r >> 2, P = b.p >> 2; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const a = z * N + x, m = ((N - z) & (N - 1)) * N + ((N - x) & (N - 1)); F[H + a] = s.hr[a]; F[H + n + a] = s.hi[a]; F[H + 2 * n + a] = s.hr[m]; F[H + 3 * n + a] = -s.hi[m]; F[K + a] = s.kx[a]; F[K + n + a] = s.kz[a]; F[K + 2 * n + a] = s.ik[a]; F[R + a] = Math.cos(s.om[a] * TICK); F[R + n + a] = Math.sin(s.om[a] * TICK); F[P + a] = 1; F[P + n + a] = 0; } });
    const dt = 2 * TICK, E = this.wk.e >> 2; for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const kx = (i < PN / 2 ? i : i - PN) * 2 * Math.PI / PATCH, kz = (j < PN / 2 ? j : j - PN) * 2 * Math.PI / PATCH, q = Math.hypot(kx, kz), o = Math.sqrt(G * q * Math.tanh(Math.min(20, q * 3))), p = E + j * PN + i, s = Math.exp(-((q * PATCH / PN / 2.2) ** 4) * dt * 3); F[p] = Math.cos(o * dt) * s; F[p + pn] = o > 0 ? o / G * Math.sin(o * dt) * s : 0; F[p + 2 * pn] = o > 0 ? G / o * Math.sin(o * dt) * s : G * dt; }
    const [l, m, f] = this.B; this.tex = { longA: u16(l.oa, 4 * n), longT: u16(l.ot, 4 * n), midA: u16(m.oa, 4 * n), midT: u16(m.ot, 4 * n), fineT: u16(f.ot, 4 * n), patch: u16(this.wk.o, 4 * pn) };
    for (let i = 0; i < 6; i++) this.step(0, 0, []);
  }

  /** One tick of the sea. (cx, cz) is where the live patch should sit: a little ahead of the player. */
  step(cx: number, cz: number, press: Press[]) {
    const X = this.X, F = this.F, n = N * N; this.t += TICK; this.ticks++; const [l, m, f] = this.B;
    for (const b of [l, m]) { X.keep(b.old, b.o + 8 * n, n); X.ocean(b.p, b.r, b.h, b.k, b.o, b.a, b.b, this.tw, N, 15); X.pack(b.o, b.foam, b.oa, b.ot, n, b.lam, b === l ? .62 : .35, b === l ? 2.4 : 1.2, Math.exp(-TICK / 1.8)); }
    this.W.swell.forEach((s, i) => { this.phase[2 * i] = Math.cos(2 * Math.PI * this.t / s.period); this.phase[2 * i + 1] = Math.sin(2 * Math.PI * this.t / s.period); });
    if (this.ticks & 1) { X.ocean(f.p, f.r, f.h, f.k, f.o, f.a, f.b, this.tw, N, 12); X.pack_fine(f.o, f.ot, n, .8); this.fineStamp++; this.frac = 1; return; } // turn about: the finest ripples, then the live patch
    const w = this.wk, d = PATCH / PN, dt = 2 * TICK, im = w.im >> 2, fo = w.foam >> 2; X.keep(w.old, w.re, PN * PN);
    for (const u of press) { const c = Math.cos(u.yaw), s = Math.sin(u.yaw), P = u.force / (1000 * Math.PI * u.len * u.wid * .5) * dt, R = Math.ceil(u.len * 1.6 / d), i0 = Math.round(u.x / d), j0 = Math.round(u.z / d); if (Math.abs(u.x - cx) > PATCH * .45 || Math.abs(u.z - cz) > PATCH * .45) continue;
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = (i0 + i) * d - u.x, z = (j0 + j) * d - u.z, a = (x * c + z * s) / u.len, b = (z * c - x * s) / u.wid, q = a * a + b * b; if (q >= 2.5) continue; const p = ((j0 + j) & (PN - 1)) * PN + ((i0 + i) & (PN - 1)), g = Math.exp(-q * 2); F[im + p] -= P * g; F[fo + p] = Math.min(1, F[fo + p] + u.foam * g * dt); } }
    X.wake_waves(w.re, w.im, w.a, w.b, this.tw2, w.e, PN); const wx = w.x >> 2, wz = w.z >> 2, edge = (v: number) => { const q = Math.abs(v - PATCH * Math.round(v / PATCH)) / (PATCH / 2); return q > .96 ? 0 : q > .72 ? Math.cos((q - .72) / .24 * Math.PI / 2) ** .35 : 1; }; for (let i = 0; i < PN; i++) { F[wx + i] = edge(i * d - cx); F[wz + i] = edge(i * d - cz); }
    X.wake_window(w.re, w.im, w.foam, w.x, w.z, Math.exp(-dt / 2.4), PN); X.pack_wake(w.re, w.foam, w.o, PN, .5 / d); this.centre[0] = cx; this.centre[1] = cz; this.patchStamp++; this.frac = .5;
  }

  /** How big the wind waves get at a spot, long then short, before `chop`. */
  reach(x: number, z: number, o: [number, number]) { const W = this.W, fx = clamp((x + W.hx) / W.rcell - .5, 0, W.rw - 1.001), fz = clamp((z + W.hz) / W.rcell - .5, 0, W.rh - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, a = W.reach, p = 2 * (j * W.rw + i), q = p + 2 * W.rw; o[0] = ((a[p] * (1 - u) + a[p + 2] * u) * (1 - v) + (a[q] * (1 - u) + a[q + 2] * u) * v) / 255 * 1.25; o[1] = ((a[p + 1] * (1 - u) + a[p + 3] * u) * (1 - v) + (a[q + 1] * (1 - u) + a[q + 3] * u) * v) / 255; return o; }
  private gain: [number, number] = [0, 0];
  /** The surface straight above (x, z): height, slope, rising speed. `p` is the part of the height that comes from the live patch. */
  at(x: number, z: number, o: Water & { p?: number }, rounds = 2) {
    const F = this.F, n = N * N, g = this.reach(x, z, this.gain), B = this.B; let a = x, b = z;
    const g0 = g[0] * this.chop, g1 = g[1] * this.chop; // the water that is above (x, z) now rests somewhere else: undo the sideways motion in a few rounds
    for (let r = 0; r < rounds; r++) { let dx = 0, dz = 0; for (let c = 0; c < 2; c++) { const q = B[c], e = q.o >> 2, s = (c ? g1 : g0) * q.lam, fx = a / q.L * N, fz = b / q.L * N, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, i0 = i & (N - 1), i1 = (i + 1) & (N - 1), j0 = (j & (N - 1)) * N, j1 = ((j + 1) & (N - 1)) * N, k0 = (1 - u) * (1 - v), k1 = u * (1 - v), k2 = (1 - u) * v, k3 = u * v, A = e + j0 + i0, C = e + j0 + i1, D = e + j1 + i0, E = e + j1 + i1; dx += s * (F[A] * k0 + F[C] * k1 + F[D] * k2 + F[E] * k3); dz += s * (F[A + n] * k0 + F[C + n] * k1 + F[D + n] * k2 + F[E + n] * k3); } a = x - dx; b = z - dz; }
    let h = 0, sx = 0, sz = 0, vy = 0;
    for (let c = 0; c < 2; c++) { const q = B[c], e = q.o >> 2, w = q.old >> 2, s = c ? g1 : g0, fx = a / q.L * N, fz = b / q.L * N, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, i0 = i & (N - 1), i1 = (i + 1) & (N - 1), j0 = (j & (N - 1)) * N, j1 = ((j + 1) & (N - 1)) * N, k0 = (1 - u) * (1 - v), k1 = u * (1 - v), k2 = (1 - u) * v, k3 = u * v, A = j0 + i0, C = j0 + i1, D = j1 + i0, E = j1 + i1; const S = (o: number) => F[o + A] * k0 + F[o + C] * k1 + F[o + D] * k2 + F[o + E] * k3; const y = S(e + 2 * n); h += s * y; vy += s * (y - S(w)) / TICK; sx += s * S(e + 4 * n) / Math.max(.3, 1 + s * q.lam * S(e + 6 * n)); sz += s * S(e + 5 * n) / Math.max(.3, 1 + s * q.lam * S(e + 7 * n)); }
    { const W = this.W, fx = clamp((a + W.hx) / W.scell - .5, 0, W.sw - 1.001), fz = clamp((b + W.hz) / W.scell - .5, 0, W.sh - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, p = 2 * (j * W.sw + i), r = p + 2 * W.sw, P = this.phase; for (let c = 0; c < 2; c++) { const A = c ? W.swellB : W.swellA, k = this.surge * W.swell[c].cap / 127, re0 = A[p], re1 = A[p + 2], re2 = A[r], re3 = A[r + 2], im0 = A[p + 1], im1 = A[p + 3], im2 = A[r + 1], im3 = A[r + 3]; if (!(re0 | re1 | re2 | re3 | im0 | im1 | im2 | im3)) continue; const C = P[2 * c], S = P[2 * c + 1], h0 = re0 * C + im0 * S, h1 = re1 * C + im1 * S, h2 = re2 * C + im2 * S, h3 = re3 * C + im3 * S, d0 = im0 * C - re0 * S, d1 = im1 * C - re1 * S, d2 = im2 * C - re2 * S, d3 = im3 * C - re3 * S; h += k * ((h0 * (1 - u) + h1 * u) * (1 - v) + (h2 * (1 - u) + h3 * u) * v); vy += k * 2 * Math.PI / W.swell[c].period * ((d0 * (1 - u) + d1 * u) * (1 - v) + (d2 * (1 - u) + d3 * u) * v); sx += k * ((h1 - h0) * (1 - v) + (h3 - h2) * v) / W.scell; sz += k * ((h2 - h0) * (1 - u) + (h3 - h1) * u) / W.scell; } }
    let p = 0; if (Math.abs(x - this.centre[0]) < PATCH / 2 && Math.abs(z - this.centre[1]) < PATCH / 2) { const w = this.wk, d = PATCH / PN, fx = a / d, fz = b / d, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, M = PN - 1, q = (o: number, i: number, j: number) => F[(o >> 2) + (j & M) * PN + (i & M)], c00 = q(w.re, i, j), c10 = q(w.re, i + 1, j), c01 = q(w.re, i, j + 1), c11 = q(w.re, i + 1, j + 1), now = (c00 * (1 - u) + c10 * u) * (1 - v) + (c01 * (1 - u) + c11 * u) * v, was = (q(w.old, i, j) * (1 - u) + q(w.old, i + 1, j) * u) * (1 - v) + (q(w.old, i, j + 1) * (1 - u) + q(w.old, i + 1, j + 1) * u) * v; p = was + (now - was) * this.frac; h += p; vy += (now - was) / (2 * TICK); sx += ((c10 - c00) * (1 - v) + (c11 - c01) * v) / d; sz += ((c01 - c00) * (1 - u) + (c11 - c10) * u) / d; }
    o.y = h; o.sx = sx; o.sz = sz; o.vy = vy; o.p = p; return this.wakes.at(x, z, this.t, o);
  }
  private tmp: Water & { p?: number } = { y: 0, sx: 0, sz: 0, vy: 0, p: 0 };
  height(x: number, z: number) { return this.at(x, z, this.tmp, 1).y; }
}
