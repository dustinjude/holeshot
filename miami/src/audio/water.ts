// Water and knocks, made from nothing when the game loads: a long bed of noise for everything that rushes,
// and a handful of single splashes, slaps and thuds that are played at different sizes and speeds.
import { rng } from '../core/types.ts';
import { biquad } from './engine.ts';

/** Four seconds of noise with as much in each octave as in the next, the raw stuff of wind and rushing water. Two sides that differ, for width. */
export function rushNoise(sr: number, secs: number, seed: number) {
  const n = Math.round(sr * secs);
  const out = new Float32Array(n);
  const r = rng(seed);
  // Paul Kellet's filter: white noise summed through slow leaks gives an even spread over the octaves.
  let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0;
  for (let i = -sr; i < n; i++) {
    const w = r() * 2 - 1;
    a = .99886 * a + w * .0555179;
    b = .99332 * b + w * .0750759;
    c = .969 * c + w * .153852;
    d = .8665 * d + w * .3104856;
    e = .55 * e + w * .5329522;
    f = -.7616 * f - w * .016898;
    if (i >= 0) out[i] = (a + b + c + d + e + f + g + w * .5362) * .11;
    g = w * .115926;
  }
  // The end is blended into what came before the start, so that the loop has no seam.
  const m = Math.round(sr * .25);
  for (let i = 0; i < m; i++) {
    const t = i / m;
    const k = n - m + i;
    out[k] = out[k] * Math.cos(t * Math.PI / 2) + out[i] * Math.sin(t * Math.PI / 2);
  }
  return out.subarray(m).slice();
}

const level = (x: Float32Array, to: number) => {
  let m = 1e-9;
  for (const v of x) m = Math.max(m, Math.abs(v));
  for (let i = 0; i < x.length; i++) x[i] *= to / m;
  return x;
};

/**
 * One splash. `heavy` 0 is a slap of chop under the hull, 1 a ski coming down from a wake.
 * It is built the way a real one goes: the smack of the hull, the sheet of water torn off it, then drops falling back.
 */
export function splash(sr: number, heavy: number, seed: number) {
  const r = rng(seed);
  const secs = .45 + 1.25 * heavy;
  const n = Math.round(sr * secs);
  const smack = new Float32Array(n);
  const sheet = new Float32Array(n);
  const drops = new Float32Array(n);

  // The smack: a dull noise that is gone in a twentieth of a second, with the boom of an empty hull under it.
  const boom = 150 - 55 * heavy;
  const ring = .028 + .05 * heavy;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    phase += 2 * Math.PI * boom * (1 + 1.3 * Math.exp(-t / .02)) / sr;
    smack[i] = Math.sin(phase) * Math.exp(-t / ring) * .9 + (r() * 2 - 1) * Math.exp(-t / (.012 + .02 * heavy)) * .8;
  }

  // The sheet: hissing water that swells and dies.
  const rise = .006 + .03 * heavy;
  const fall = .05 + .24 * heavy;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    sheet[i] = (r() * 2 - 1) * (1 - Math.exp(-t / rise)) * Math.exp(-t / fall) * (.8 + .2 * Math.sin(t * 90 + 3 * r()));
  }

  // The drops: hundreds of tiny plinks, thick at first and thinner later.
  const count = Math.round(60 + 420 * heavy);
  for (let k = 0; k < count; k++) {
    const at = Math.floor((.02 + .06 * heavy + secs * .75 * r() ** 1.7) * sr);
    const pitch = 900 * 2 ** (r() * 2.4);
    const len = .0025 + .006 * r();
    const big = .12 + .5 * r() ** 4;
    const bend = 1 + .5 * r();
    let ph = 0;
    for (let i = 0; i < len * 6 * sr && at + i < n; i++) {
      const t = i / sr;
      ph += 2 * Math.PI * pitch * (1 + bend * t / len * .08) / sr;
      drops[at + i] += Math.sin(ph) * Math.exp(-t / len) * big * (1 - Math.exp(-t / .0004));
    }
  }
  const s = biquad(biquad(sheet, 'high', 420 - 200 * heavy, .6, 0, sr, 1), 'peak', 1500 - 500 * heavy, .7, 7, sr, 1);
  const b = biquad(smack, 'low', 1300 + 900 * (1 - heavy), .7, 0, sr, 1);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = b[i] * 1.1 + s[i] * (.5 + .35 * heavy) + drops[i] * (.35 + .3 * heavy);
  // A short fade at the very end, so that nothing clicks.
  for (let i = 0; i < 400; i++) out[n - 1 - i] *= i / 400;
  return level(out, .9);
}

/** The hull hitting something hard. `soft` 1 is an inflated buoy or another ski's bumper, 0 a concrete wall. */
export function knock(sr: number, soft: number, seed: number) {
  const r = rng(seed);
  const n = Math.round(sr * .42);
  const out = new Float32Array(n);
  // A glass-fibre shell full of air rings at a few dull pitches that die fast.
  const modes = [[172, .055, 1], [298, .042, .8], [455, .034, .75], [760, .02, .6], [1240, .012, .5], [2100, .006, .45]];
  for (const [f, len, amp] of modes) {
    const pitch = f * (1 + (r() - .5) * .08) * (1 - .25 * soft);
    const k = amp * (f > 600 ? 1 - .8 * soft : 1);
    const start = r() * 6;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] += Math.sin(2 * Math.PI * pitch * t + start) * Math.exp(-t / (len * (1 + soft * .6))) * k;
    }
  }
  for (let i = 0; i < n; i++) out[i] += (r() * 2 - 1) * Math.exp(-i / sr / .004) * (1.1 - .8 * soft);
  for (let i = 0; i < 60; i++) out[i] *= i / 60;
  return level(out, .9);
}

/** Scraping along something: another hull, a dock, the bottom. Loops. */
export function scrape(sr: number, seed: number) {
  const r = rng(seed);
  const n = Math.round(sr * .8);
  const x = new Float32Array(n);
  // A row of small catches and slips, uneven, each a click with a short dull tail.
  let at = 0;
  while (at < n) {
    const big = .3 + .7 * r();
    for (let i = 0; i < 260; i++) x[(Math.floor(at) + i) % n] += (r() * 2 - 1) * Math.exp(-i / 60) * big;
    at += sr * (.0025 + .006 * r());
  }
  return level(biquad(biquad(x, 'peak', 640, 2, 9, sr), 'low', 2600, .7, 0, sr), .8);
}
