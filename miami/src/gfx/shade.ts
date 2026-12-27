// The long shadows of the towers, worked out for the whole map at once when the light changes, and the shadows of the clouds.
// One look-up then tells any material whether the sun gets past the city, however far away it is.
//   r  how high the shadow reaches at each spot, metres        g  how much of the sun reaches the ground there, with an edge that softens with distance
//   b  a tile of cloud, to be moved about by the shader        a  metres back to what casts the shadow
import * as THREE from 'three';
import { type World } from '../core/world.ts';
import { rng } from '../core/types.ts';
const W = 980, H = 920, C = 5;                          // squares of 5 m
let roofs: Float32Array | null = null, clouds: Float32Array | null = null;

/** The top of whatever stands in each 5 m square. */
export function roofMap(world: World) {
  if (roofs) return roofs;
  const g = roofs = new Float32Array(W * H), b = world.blocks;
  for (let i = 0; i < b.n; i++) {
    const a = b.start[i], e = b.start[i + 1], top = b.top[i];
    let z0 = 1e9, z1 = -1e9;
    for (let k = a; k < e; k++) { z0 = Math.min(z0, b.xz[2 * k + 1]); z1 = Math.max(z1, b.xz[2 * k + 1]); }
    for (let j = Math.max(0, Math.floor((z0 + world.hz) / C)); j <= Math.min(H - 1, Math.floor((z1 + world.hz) / C)); j++) {
      const z = Math.min(z1 - .01, Math.max(z0 + .01, (j + .5) * C - world.hz)), xs: number[] = [];
      for (let k = a, p = e - 1; k < e; p = k++) {
        const za = b.xz[2 * p + 1], zb = b.xz[2 * k + 1];
        if (za > z !== zb > z) xs.push(b.xz[2 * p] + (z - za) / (zb - za) * (b.xz[2 * k] - b.xz[2 * p]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.round((xs[k] + world.hx) / C - .3)), x1 = Math.min(W - 1, Math.round((xs[k + 1] + world.hx) / C - .7));
        for (let x = x0; x <= x1; x++) g[j * W + x] = Math.max(g[j * W + x], top);
      }
    }
  }
  return g;
}

/** A tile of fair-weather cloud seen from above: heaps of a few hundred metres with sky between, soft at the edge as a shadow from a kilometre up is. */
function cloudTile() {
  if (clouds) return clouds;
  const w = W / 5, h = H / 5, small = new Float32Array(w * h), r = rng(41), at = (a: number, n: number) => ((a % n) + n) % n;
  for (const [n, k] of [[8, 1], [17, .6], [35, .34], [70, .18]]) {
    const g = Float32Array.from({ length: n * n }, () => r());
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i / w * n, y = j / h * n, a = Math.floor(x), b = Math.floor(y); let f = x - a, t = y - b; f = f * f * (3 - 2 * f); t = t * t * (3 - 2 * t);
      const p = g[at(b, n) * n + at(a, n)] * (1 - f) + g[at(b, n) * n + at(a + 1, n)] * f, q = g[at(b + 1, n) * n + at(a, n)] * (1 - f) + g[at(b + 1, n) * n + at(a + 1, n)] * f;
      small[j * w + i] += (p * (1 - t) + q * t) * k;
    }
  }
  const sorted = Float32Array.from(small).sort(), lo = sorted[Math.floor(w * h * .72)], hi = sorted[Math.floor(w * h * .965)]; // about a fifth of the bay in shade
  const o = clouds = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = i / 5, y = j / 5, a = Math.floor(x), b = Math.floor(y), f = x - a, t = y - b, a1 = (a + 1) % w, b1 = (b + 1) % h;
    const v = (small[b * w + a] * (1 - f) + small[b * w + a1] * f) * (1 - t) + (small[b1 * w + a] * (1 - f) + small[b1 * w + a1] * f) * t,
      s = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    o[j * W + i] = s * s * (3 - 2 * s);
  }
  return o;
}

/** Works out the shadows for one place of the sun. Give it the last texture to fill it again instead of making another. */
export function cityShade(world: World, sun: THREE.Vector3, into?: THREE.DataTexture | null) {
  const g = roofMap(world), top = new Float32Array(W * H), back = new Float32Array(W * H), l = Math.hypot(sun.x, sun.z);
  if (l > 1e-3) { // walk away from the sun, carrying the shadow along; it comes down a little with every step
    const dx = sun.x / l, dz = sun.z / l, alongX = Math.abs(dx) > Math.abs(dz), step = C / Math.max(Math.abs(dx), Math.abs(dz)), drop = step * sun.y / l;
    const side = alongX ? dz / Math.abs(dx) : dx / Math.abs(dz), A = alongX ? W : H, B = alongX ? H : W, dir = (alongX ? dx : dz) > 0 ? -1 : 1;
    for (let n = 0, a = dir > 0 ? 0 : A - 1; n < A; n++, a += dir) for (let b = 0; b < B; b++) {
      const i = alongX ? b * W + a : a * W + b;
      let v = g[i], d = 0;
      if (n) {
        const p = b + side, q = Math.floor(p), f = p - q, idx = (r: number) => r < 0 || r >= B ? -1 : alongX ? r * W + a - dir : (a - dir) * W + r, j = idx(q), k = idx(q + 1);
        const c = (j < 0 ? 0 : top[j]) * (1 - f) + (k < 0 ? 0 : top[k]) * f - drop;
        if (c > v) { v = c; d = Math.max(j < 0 ? 0 : back[j], k < 0 ? 0 : back[k]) + step; }
      }
      top[i] = v; back[i] = d;
    }
  } else top.set(g);
  const ground = soften(top, back), cloud = cloudTile(), t = into ?? new THREE.DataTexture(new Uint16Array(W * H * 4), W, H, THREE.RGBAFormat, THREE.HalfFloatType),
    o = t.image.data as unknown as Uint16Array, half = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < W * H; i++) { o[4 * i] = half(top[i]); o[4 * i + 1] = half(ground[i]); o[4 * i + 2] = half(cloud[i]); o[4 * i + 3] = half(Math.min(4000, back[i])); }
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// Sun on the ground, with an edge as wide as it would be: the further from what casts it, the softer. Running sums make any width cost the same.
function soften(top: Float32Array, back: Float32Array) {
  const S = W + 1, dark = new Float64Array(S * (H + 1)), far = new Float64Array(S * (H + 1)), out = new Float32Array(W * H);
  for (let j = 0; j < H; j++) { let a = 0, b = 0;
    for (let i = 0; i < W; i++) { const k = j * W + i, s = Math.min(1, top[k] / 2); a += s; b += s * back[k]; dark[(j + 1) * S + i + 1] = dark[j * S + i + 1] + a;
      far[(j + 1) * S + i + 1] = far[j * S + i + 1] + b; } }
  const box = (m: Float64Array, x0: number, y0: number, x1: number, y1: number) => m[y1 * S + x1] - m[y0 * S + x1] - m[y1 * S + x0] + m[y0 * S + x0];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const n = 5, x0 = Math.max(0, i - n), x1 = Math.min(W, i + n + 1), y0 = Math.max(0, j - n), y1 = Math.min(H, j + n + 1), s = box(dark, x0, y0, x1, y1);
    if (s < 1e-3) { out[j * W + i] = 1; continue; }
    const d = box(far, x0, y0, x1, y1) / s, r = Math.min(5, Math.round(d * .011 / C * 1.5)); // a little softer than the bare disc of the sun: the air spreads it too
    if (r < 1) { out[j * W + i] = 1 - Math.min(1, top[j * W + i] / 2); continue; }
    const a0 = Math.max(0, i - r), a1 = Math.min(W, i + r + 1), b0 = Math.max(0, j - r), b1 = Math.min(H, j + r + 1);
    out[j * W + i] = 1 - box(dark, a0, b0, a1, b1) / ((a1 - a0) * (b1 - b0));
  }
  return out;
}
