// Reads public/boats/boats.bin, which tools/boats/boats.py writes: a line of JSON saying what is where, then every model's corners and triangles.
import * as THREE from 'three';
import { files } from '../common.ts';
export type Models = Map<string, THREE.BufferGeometry>;
interface Entry { n: number; i: number; lo: number[]; sc: number[]; at: number }

/** Every model by name and weight, "console:0" being the near one. What each corner carries: `position`; `aN` its normal, and in w how much open sky it sees; `aC` its colour, and in w its material plus 32 for each way of taking the boat's own colours. */
export async function loadBoats(): Promise<Models> {
  const r = await fetch(files.base + 'boats/boats.bin'); if (!r.ok || !r.body) throw new Error('boats.bin: ' + r.status);
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), h = new DataView(b.buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + h))) as { geos: Record<string, Entry> }, out: Models = new Map();
  for (const [name, e] of Object.entries(head.geos)) {
    const { n, i: m, lo, sc } = e; let o = 4 + h + e.at; const pos = new Float32Array(3 * n), aN = new Int16Array(4 * n), aC = new Uint8Array(4 * n), idx = new Uint32Array(m);
    for (let k = 0; k < 3; k++) { let v = 0; for (let j = 0; j < n; j++) { v = v + (b[o + k * n + j] | b[o + (3 + k) * n + j] << 8) & 65535; pos[3 * j + k] = lo[k] + v * sc[k]; } } o += 6 * n;
    { let u = 0, v = 0; for (let j = 0; j < n; j++) { // normals come folded onto a square
      u = (u + (b[o + j] | b[o + 2 * n + j] << 8)) << 16 >> 16; v = (v + (b[o + n + j] | b[o + 3 * n + j] << 8)) << 16 >> 16; let x = u / 2047, y = v / 2047; const z = 1 - Math.abs(x) - Math.abs(y);
      // the packer folded (x, z) with y up as the third: x is x, y is y, z is z of the normal over the sum of its parts
      if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = 32767 / Math.hypot(x, y, z); aN[4 * j] = x * l; aN[4 * j + 1] = y * l; aN[4 * j + 2] = z * l; } } o += 4 * n;
    for (let j = 0; j < n; j++) { aN[4 * j + 3] = b[o + j] * 128.49; aC[4 * j + 3] = b[o + n + j] + 32 * b[o + 5 * n + j]; for (let k = 0; k < 3; k++) aC[4 * j + k] = b[o + (2 + k) * n + j]; } o += 6 * n;
    for (let j = 0, v = 0; j < m; j++) { const z = b[o + j] | b[o + m + j] << 8 | b[o + 2 * m + j] << 16; v += z >>> 1 ^ -(z & 1); idx[j] = v; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.BufferAttribute(aN, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(aC, 4, false)); g.setIndex(new THREE.BufferAttribute(idx, 1)); out.set(name, g);
  }
  return out;
}
