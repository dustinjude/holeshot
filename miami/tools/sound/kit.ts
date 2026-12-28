// The bench the sounds are built on: chance, noise, filters that may move while they work, echoes, and writing the result to a file.
// Everything is one channel at 48,000 samples a second, as plain numbers around zero.
import { spawnSync } from 'node:child_process';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const SR = 48000;
export type Wave = Float32Array<ArrayBuffer>;
export const secs = (t: number): Wave => new Float32Array(Math.round(t * SR));
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const db = (v: number) => 10 ** (v / 20);

/** A seeded random source, so that a sound comes out the same every time it is made. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export type Rng = () => number;
/** Chance with most of it near the middle: spread `s` round `m`. */
export const near = (r: Rng, m: number, s: number) => m + s * Math.sqrt(-2 * Math.log(1 - r() * .999999)) * Math.cos(2 * Math.PI * r());

/** Two poles that may be moved at every sample without a click: gives the low end, the band round `f` (as loud as it came in) and the high end. */
export class Svf {
  low = 0; band = 0; high = 0;
  private a = 0; private b = 0;
  tick(x: number, f: number, q: number) {
    const g = Math.tan(Math.PI * Math.min(f, SR * .46) / SR), k = 1 / q, a1 = 1 / (1 + g * (g + k)), v3 = x - this.b;
    const v1 = a1 * (this.a + g * v3), v2 = this.b + g * v1;
    this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b;
    this.low = v2; this.band = v1 * k; this.high = x - k * v1 - v2;
    return this;
  }
}
type Which = 'low' | 'band' | 'high';
/** A whole sound through one filter. With `round` it is run through twice in a circle, so that the end of a loop meets its start. */
export function through(x: Wave, which: Which, f: number | ((t: number) => number), q = .707, round = false): Wave {
  const s = new Svf(), out = new Float32Array(x.length), at = typeof f === 'function' ? f : null;
  for (let p = round ? 0 : 1; p < 2; p++) for (let i = 0; i < x.length; i++) out[i] = s.tick(x[i], at ? at(i / SR) : f as number, q)[which];
  return out;
}
/** Lifts (or, below 0, takes down) what lies round one pitch, by so many decibels. */
export function lift(x: Wave, f: number, q: number, gain: number, round = false): Wave {
  const b = through(x, 'band', f, q, round), k = db(gain) - 1;
  return x.map((v, i) => v + b[i] * k) as Wave;
}
/** Twice through the same filter: a steep edge. */
export const steep = (x: Wave, which: 'low' | 'high', f: number, round = false) => through(through(x, which, f, .541, round), which, f, 1.307, round);

export const white = (n: number, r: Rng): Wave => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; };

/** A value that wanders smoothly between -1 and 1, about `rate` times a second. With `round` seconds given it comes back to where it began. */
export function wander(r: Rng, rate: number, round = 0) {
  if (round) {
    // A sum of slow waves that all fit the loop a whole number of times.
    const top = Math.max(2, Math.round(rate * round)), many = Math.min(18, top);
    const w = Array.from({ length: many }, (_, i) => ({ k: 1 + Math.round(i * (top - 1) / Math.max(1, many - 1)), p: r() * 2 * Math.PI, a: .5 + r() }));
    const all = Math.sqrt(w.reduce((n, q) => n + q.a * q.a, 0) / 2) * 1.6;
    return (t: number) => { let v = 0; for (const q of w) v += q.a * Math.sin(2 * Math.PI * q.k * t / round + q.p); return clamp(v / all, -1, 1); };
  }
  const v: number[] = [];
  return (t: number) => {
    const p = Math.max(0, t * rate), i = Math.floor(p), u = p - i;
    while (v.length < i + 2) v.push(r() * 2 - 1);
    return mix(v[i], v[i + 1], u * u * (3 - 2 * u));
  };
}

/** Lays one sound into another, from `at` seconds on. With `round` what runs over the end goes on at the start. */
export function lay(into: Wave, x: Wave, at = 0, gain = 1, round = false) {
  const o = Math.round(at * SR), n = into.length;
  for (let i = 0; i < x.length; i++) { const j = o + i; if (round) into[((j % n) + n) % n] += x[i] * gain; else if (j >= 0 && j < n) into[j] += x[i] * gain; }
  return into;
}
export const peak = (x: Wave) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); return m; };
export const rms = (x: Wave) => { let e = 0; for (const v of x) e += v * v; return Math.sqrt(e / Math.max(1, x.length)) + 1e-12; };
export const scale = (x: Wave, k: number): Wave => x.map(v => v * k) as Wave;
export const level = (x: Wave, to = .9) => scale(x, to / peak(x));
/** Bends the tops of a wave over softly: louder without breaking. */
export const press = (x: Wave, drive: number): Wave => { const k = 1 / Math.tanh(drive), m = peak(x); return x.map(v => Math.tanh(v / m * drive) * k) as Wave; };
/** Fades both ends. */
export function ends(x: Wave, a = .003, b = .02) {
  const n = Math.min(x.length, Math.round(a * SR)), m = Math.min(x.length, Math.round(b * SR));
  for (let i = 0; i < n; i++) x[i] *= i / n;
  for (let i = 0; i < m; i++) x[x.length - 1 - i] *= i / m;
  return x;
}
/** Holds the loud moments down so that the quiet ones are heard: over `share` of its peak it grows only 1/ratio as fast. Quick to close, slow to open. */
export function hold(x: Wave, share: number, ratio: number, attack = .004, release = .12): Wave {
  const out = new Float32Array(x.length), a = Math.exp(-1 / (attack * SR)), b = Math.exp(-1 / (release * SR)), at = share * peak(x);
  let e = 0;
  for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); e = v > e ? v + (e - v) * a : v + (e - v) * b; out[i] = x[i] * (e > at ? (at / e) ** (1 - 1 / ratio) : 1); }
  return out;
}
/** Single echoes: seconds late, how strong, and up to which pitch each still sounds. */
export function echoes(x: Wave, taps: [late: number, k: number, top: number][], tail = .1): Wave {
  const out = new Float32Array(x.length + Math.round(tail * SR));
  out.set(x);
  for (const [late, k, top] of taps) lay(out, through(x, 'low', top, .6), late, k);
  return out;
}

/** Writes a sound as WAV. */
export function wav(path: string, x: Wave) {
  const h = Buffer.alloc(44), d = Buffer.alloc(x.length * 2);
  for (let i = 0; i < x.length; i++) d.writeInt16LE(Math.round(clamp(x[i], -1, 1) * 32767), i * 2);
  h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, Buffer.concat([h, d]));
}
/** Packs a WAV for the phone. Gives its size in bytes. */
export function mp3(from: string, to: string, rate: number, kbit: number) {
  mkdirSync(dirname(to), { recursive: true });
  const how = ['-ac', '1', '-ar', String(rate), '-c:a', 'libmp3lame', '-b:a', `${kbit}k`, '-compression_level', '0'];
  how.push('-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', from, ...how, to], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr || 'ffmpeg failed');
  return statSync(to).size;
}
