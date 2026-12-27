// The long shadows of the towers, worked out for the whole map at once when the light changes: at each spot, how high the shadow reaches.
// A single look-up then tells any material whether the sun gets past the city, however far away it is.
import * as THREE from 'three';
import { type World } from '../core/world.ts';
const W = 980, H = 920, C = 5; let roofs: Float32Array | null = null;
/** The top of whatever stands in each 5 m square. */
export function roofMap(world: World) {
  if (roofs) return roofs; const g = roofs = new Float32Array(W * H), b = world.blocks;
  for (let i = 0; i < b.n; i++) { const a = b.start[i], e = b.start[i + 1], top = b.top[i]; let z0 = 1e9, z1 = -1e9; for (let k = a; k < e; k++) { z0 = Math.min(z0, b.xz[2 * k + 1]); z1 = Math.max(z1, b.xz[2 * k + 1]); }
    for (let j = Math.max(0, Math.floor((z0 + world.hz) / C)); j <= Math.min(H - 1, Math.floor((z1 + world.hz) / C)); j++) { const z = Math.min(z1 - .01, Math.max(z0 + .01, (j + .5) * C - world.hz)), xs: number[] = []; for (let k = a, p = e - 1; k < e; p = k++) { const za = b.xz[2 * p + 1], zb = b.xz[2 * k + 1]; if (za > z !== zb > z) xs.push(b.xz[2 * p] + (z - za) / (zb - za) * (b.xz[2 * k] - b.xz[2 * p])); } xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round((xs[k] + world.hx) / C - .3)); x <= Math.min(W - 1, Math.round((xs[k + 1] + world.hx) / C - .7)); x++) g[j * W + x] = Math.max(g[j * W + x], top); } }
  return g;
}
export function cityShade(world: World, sun: THREE.Vector3) {
  const g = roofMap(world), s = new Float32Array(W * H), l = Math.hypot(sun.x, sun.z), t = new THREE.DataTexture(new Uint16Array(W * H), W, H, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 2;
  if (l > 1e-3) { const dx = sun.x / l, dz = sun.z / l, alongX = Math.abs(dx) > Math.abs(dz), step = C / Math.max(Math.abs(dx), Math.abs(dz)), drop = step * sun.y / l, side = alongX ? dz / Math.abs(dx) : dx / Math.abs(dz), A = alongX ? W : H, B = alongX ? H : W, dir = (alongX ? dx : dz) > 0 ? -1 : 1; // walk away from the sun, carrying the shadow along
    for (let n = 0, a = dir > 0 ? 0 : A - 1; n < A; n++, a += dir) for (let b = 0; b < B; b++) { const i = alongX ? b * W + a : a * W + b; let v = g[i]; if (n) { const p = b + side, q = Math.floor(p), f = p - q, at = (r: number) => r < 0 || r >= B ? 0 : s[alongX ? r * W + a - dir : (a - dir) * W + r]; v = Math.max(v, at(q) * (1 - f) + at(q + 1) * f - drop); } s[i] = v; } } else s.set(g);
  const o = t.image.data as unknown as Uint16Array; for (let i = 0; i < s.length; i++) o[i] = THREE.DataUtils.toHalfFloat(s[i]); t.needsUpdate = true; return t;
}
