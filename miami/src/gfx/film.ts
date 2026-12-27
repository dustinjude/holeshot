// From light to picture: exposure is done before, this is the film. It is worked out once for each hour as a small cube of colours, so that the last pass
// needs a single look-up however much thought goes in here.
import * as THREE from 'three';
import { type Hour } from './hours.ts';

const N = 32;
/** Light goes into the cube on a log scale: 0 at the bottom, `TOP` at the end. In the shader: log2(x * PUSH + 1.) / filmLog. */
export const PUSH = 60, TOP = 24;
export const LOG = Math.log2(TOP * PUSH + 1);

// One channel. Black stays black, the middle is straight, the top rolls off gently and never quite arrives.
const TOE = 1.32, START = .2, SLOPE = 1.12, LINE = .28;
function curve(x: number) {
  const l0 = (1 - START) * LINE / SLOPE;
  const s0 = START + l0, s1 = START + SLOPE * l0, c = SLOPE / (1 - s1);
  const toe = START * Math.pow(x / START, TOE), line = START + SLOPE * (x - START), top = 1 - (1 - s1) * Math.exp(-c * (x - s0));
  const w0 = 1 - step(0, START, x), w2 = x >= s0 ? 1 : 0;
  return toe * w0 + line * Math.max(0, 1 - w0 - w2) + top * w2;
}
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const srgb = (x: number) => x < .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055;

/** One colour through the film, linear in, linear out. Each channel takes its own curve, after mixing in a little of the others: that is what lets a bright red go
 *  to orange and then to white, as it does on film and to the eye. Half of the result keeps the hue it came in with, so that a sunset does not all turn yellow. */
export function film(r: number, g: number, b: number, h: Hour['grade'], out: number[]) {
  const m = .055;
  const y = .2126 * r + .7152 * g + .0722 * b, a = (r + g + b) / 3;
  let R = curve(r + (a - r) * m * 3), G = curve(g + (a - g) * m * 3), B = curve(b + (a - b) * m * 3);
  // Take the mixing back out, now that the top is under control.
  { const c = (R + G + B) / 3, k = 1 + m * 2.4; R = c + (R - c) * k; G = c + (G - c) * k; B = c + (B - c) * k; }
  // The same brightness with the hue it had, running to white only at the very top.
  if (y > 1e-6) {
    const t = Math.max(0, .2126 * R + .7152 * G + .0722 * B), k = t / y;
    let p = r * k, q = g * k, s = b * k; const hi = Math.max(p, q, s);
    if (hi > 1) { const u = (1 - t) / Math.max(1e-5, hi - t); p = t + (p - t) * u; q = t + (q - t) * u; s = t + (s - t) * u; }
    const w = .45; R += (p - R) * w; G += (q - G) * w; B += (s - B) * w;
  }
  let l = .2126 * R + .7152 * G + .0722 * B;
  // Colour is strongest in the middle: near white it would look like paint, near black like dirt.
  const sat = 1 + (h.sat - 1) * (1 - .6 * l);
  R = l + (R - l) * sat; G = l + (G - l) * sat; B = l + (B - l) * sat;
  R *= 1 + h.warm; B *= 1 - h.warm;
  const d = 1 - step(0, .35, l), e = step(.35, 1, l), S = h.shade, H = h.light;
  if (S) { R += (R * S[0] - R) * d; G += (G * S[1] - G) * d; B += (B * S[2] - B) * d; }
  if (H) { R += (R * H[0] - R) * e; G += (G * H[1] - G) * e; B += (B * H[2] - B) * e; }
  if (h.contrast !== 1) { const c = (x: number) => .18 * Math.pow(Math.max(0, x) / .18, h.contrast); R = c(R); G = c(G); B = c(B); }
  out[0] = Math.min(1, Math.max(0, R + h.lift)); out[1] = Math.min(1, Math.max(0, G + h.lift)); out[2] = Math.min(1, Math.max(0, B + h.lift));
}

/** The cube for one hour. The colours in it are already encoded for the page. */
export function filmCube(h: Hour, into?: THREE.Data3DTexture) {
  const t = into ?? new THREE.Data3DTexture(new Uint16Array(N * N * N * 4), N, N, N), d = t.image.data as unknown as Uint16Array, o = [0, 0, 0],
    one = THREE.DataUtils.toHalfFloat(1);
  const at = Array.from({ length: N }, (_, i) => (Math.pow(2, i / (N - 1) * LOG) - 1) / PUSH);
  for (let b = 0, i = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++, i += 4) {
    film(at[r], at[g], at[b], h.grade, o);
    for (let k = 0; k < 3; k++) d[i + k] = THREE.DataUtils.toHalfFloat(srgb(o[k]));
    d[i + 3] = one;
  }
  t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const FILM_GLSL = /* glsl */`
vec3 filmed(vec3 x){ vec3 s=log2(max(x,0.)*${PUSH.toFixed(1)}+1.)/${LOG.toFixed(6)}; return texture(film,clamp(s,0.,1.)*${((N - 1) / N).toFixed(6)}+${(.5 / N).toFixed(6)}).rgb; }`;
