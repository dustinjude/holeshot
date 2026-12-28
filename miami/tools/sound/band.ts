// What the party dances to: eight bars that go round, written for this. A drum, a bell, a round bass, a guitar that never stops picking and a steel pan with the tune.
import { ends, lay, level, lift, near, press, rng, secs, SR, steep, Svf, through, type Rng, type Wave } from './kit.ts';

export const TEMPO = 116, BARS = 8;
const BEAT = 60 / TEMPO, LONG = BARS * 4 * BEAT, hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** The bass drum: a tone that drops, and the click of the beater. */
function kick(): Wave {
  const x = secs(.26);
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    p += 2 * Math.PI * (56 + 130 * Math.exp(-t / .021)) / SR;
    x[i] = Math.sin(p) * Math.exp(-t / .085) + Math.exp(-t / .002) * .25 * Math.sin(2 * Math.PI * 1900 * t);
  }
  return ends(x, .0005, .05);
}
/** A hand on a skin: open near the rim, or a slap in the middle. */
function skin(r: Rng, f: number, slap: boolean): Wave {
  const x = secs(slap ? .12 : .24), s = new Svf();
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, n = r() * 2 - 1;
    p += 2 * Math.PI * f * (1 + .12 * Math.exp(-t / .012)) / SR;
    const tone = Math.sin(p) * Math.exp(-t / (slap ? .02 : .075)) * (slap ? .45 : 1) + .4 * Math.sin(p * 1.59) * Math.exp(-t / .035);
    x[i] = tone + s.tick(n, slap ? 2100 : 900, 1).band * Math.exp(-t / (slap ? .016 : .007)) * (slap ? 1.5 : .8);
  }
  return ends(x, .0005, .03);
}
function bell(f: number, d: number): Wave {
  const x = secs(d * 6);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, w = 2 * Math.PI * f;
    x[i] = (Math.sin(w * t) + .75 * Math.sin(w * 1.504 * t + 1) + .3 * Math.sin(w * 2.68 * t)) * Math.exp(-t / d) * (1 - Math.exp(-t / .0006));
  }
  return ends(x, .0005, .02);
}
function shake(r: Rng, d: number): Wave {
  const x = secs(d * 5), s = new Svf();
  for (let i = 0; i < x.length; i++) x[i] = s.tick(r() * 2 - 1, 6800, 1.2).band * Math.exp(-i / SR / d) * (1 - Math.exp(-i / SR / .004));
  return x;
}
function bass(n: number, d: number): Wave {
  const x = secs(d + .06), f = hz(n), s = new Svf();
  let p = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    p += f / SR;
    const saw = (p % 1) * 2 - 1, e = Math.min(1, t / .004) * Math.exp(-t / .5) * (t > d ? Math.exp(-(t - d) / .014) : 1);
    x[i] = (s.tick(saw, 240 + 900 * Math.exp(-t / .06), 1.1).low * .8 + .7 * Math.sin(2 * Math.PI * p)) * e;
  }
  return ends(x, .001, .02);
}
/** A plucked string: a short noise that goes round and gets duller each time. */
function string(r: Rng, n: number, d: number, bright: number): Wave {
  const x = secs(d + .1), per = SR / hz(n), N = Math.floor(per - .5), frac = per - .5 - N, line = new Float32Array(N + 1);
  let low = 0, old = 0, ap = 0;
  for (let i = 0; i <= N; i++) { low += (r() * 2 - 1 - low) * bright; line[i] = low; }
  // What is left of a whole number of samples goes through a small all-pass, so that the note is in tune.
  const c = (1 - frac) / (1 + frac);
  for (let i = 0, k = 0; i < x.length; i++) {
    const v = line[k], a = .5 * (v + old) * (i / SR < d ? .9965 : .93), y = c * a + ap;
    old = v; ap = a - c * y; line[k] = y; x[i] = v;
    k = (k + 1) % N;
  }
  return ends(x, .0004, .02);
}
/** One note on a steel pan: the note, its octave and twelfth coming in a moment later, a soft mallet. */
function pan(r: Rng, n: number, big: number): Wave {
  const x = secs(.75), f = hz(n), P = [[1, 1, .34, .003], [2.003, .62, .24, .012], [3.01, .3, .15, .018], [4.02, .17, .1, .01], [5.4, .08, .05, .002]];
  for (const [h, a, d, on] of P) {
    const p = r() * 6, k = a * (h > 1 ? big : 1);
    for (let i = 0; i < x.length; i++) {
      const t = i / SR;
      x[i] += k * Math.sin(2 * Math.PI * f * h * t * (1 + .0012 * Math.exp(-t / .05)) + p) * Math.exp(-t / d) * (1 - Math.exp(-t / on));
    }
  }
  return ends(x, .0008, .05);
}

/** The eight bars, as a ring. */
export function band(): Wave {
  const r = rng(116), at = (bar: number, sixteenth: number) => (bar * 4 + sixteenth / 4) * BEAT + near(r, 0, .0025), mk = () => secs(LONG);
  const low = mk(), hands = mk(), top = mk(), keys = mk(), tune = mk();
  // Two bars on each chord: A minor, F, D minor, E seven. The bass walks between them.
  const chords = [[57, 60, 64, 69], [53, 57, 60, 65], [50, 57, 62, 65], [52, 56, 62, 64]], roots = [33, 29, 38, 28];
  const K = kick(), OP = skin(r, 212, false), LO = skin(r, 148, false), SL = skin(r, 260, true), B = bell(880, .045), B2 = bell(880, .1);
  // The big drum answers the kick, the slaps push it on.
  const beats: [sixteenth: number, what: Wave, k: number][] = [[2, LO, .55], [3, OP, .5], [6, SL, .6], [7, OP, .8], [10, LO, .5], [11, OP, .45], [14, OP, .85], [15, OP, .7]];
  for (let b = 0; b < BARS; b++) {
    const c = Math.floor(b / 2), root = roots[c], ch = chords[c], fill = b === 3 || b === 7;
    for (const s of [0, 4, 8, 12]) lay(low, K, at(b, s), .95, true);
    for (const [s, n, d] of [[0, 0, .9], [3, 0, .5], [6, 7, .8], [8, 12, .7], [11, 7, .5], [14, fill ? 11 : 10, .8]]) lay(low, bass(root + n, d * BEAT / 2.1), at(b, s), .62, true);
    for (const [s, drum, k] of beats) lay(hands, drum, at(b, s), k, true);
    if (fill) for (const [s, k] of [[12, .6], [13, .7], [14, .8], [15, .95]]) lay(hands, OP, at(b, s), k, true);
    for (const [s, w] of [[0, 1], [3, 0], [4, 0], [6, 1], [8, 0], [10, 0], [11, 0], [12, 1], [14, 0]]) lay(top, w ? B2 : B, at(b, s), w ? .3 : .22, true);
    for (let s = 0; s < 16; s += 1) lay(top, shake(r, s % 4 === 2 ? .034 : .014), at(b, s), s % 4 === 2 ? .7 : .28, true);
    const pick = [0, 2, 1, 3, 2, 1, 3, 2];
    for (let s = 0; s < 16; s += 2) lay(keys, string(r, ch[pick[s / 2]] + 12, .2, .55), at(b, s + (s % 4 ? .12 : 0)), s % 4 === 2 ? .8 : .55, true);
    for (const s of [2, 6, 10, 14]) for (const n of ch.slice(1)) lay(keys, string(r, n + 12, .07, .7), at(b, s), .3, true);
  }
  // The tune, in sixteenths: when, which note, how long it is let ring by the next one.
  const T: [bar: number, s: number, n: number, k: number][] = [
    [0, 0, 76, 1], [0, 3, 76, .7], [0, 6, 74, .8], [0, 8, 72, .9], [0, 11, 69, .8], [0, 14, 72, .7], [1, 0, 74, .9], [1, 3, 72, .7], [1, 6, 69, .9],
    [2, 0, 72, 1], [2, 3, 72, .7], [2, 6, 69, .8], [2, 8, 65, .9], [2, 11, 69, .8], [2, 14, 72, .7],
    [3, 0, 77, 1], [3, 3, 76, .8], [3, 6, 72, .9], [3, 12, 74, .6], [3, 14, 76, .7],
    [4, 0, 77, 1], [4, 3, 77, .7], [4, 6, 76, .8], [4, 8, 74, .9], [4, 11, 69, .8], [4, 14, 74, .7], [5, 0, 77, .9], [5, 3, 74, .7], [5, 6, 81, 1], [5, 10, 77, .7],
    [6, 0, 80, 1], [6, 3, 76, .8], [6, 6, 74, .8], [6, 8, 76, .9], [6, 11, 71, .8], [6, 14, 68, .8],
    [7, 0, 71, .9], [7, 4, 74, .7], [7, 6, 72, .7], [7, 8, 71, .8], [7, 12, 68, .7], [7, 14, 71, .7],
  ];
  for (const [b, s, n, k] of T) {
    lay(tune, pan(r, n, .8 + .3 * k), at(b, s), k * .9, true);
    if (k > .85) lay(tune, pan(r, n - 12, .6), at(b, s), k * .35, true);
  }
  const x = mk();
  for (let i = 0; i < x.length; i++) x[i] = low[i] * .8 + hands[i] * .42 + top[i] * .55 + keys[i] * .62 + tune[i] * .42;
  // Out of a pair of party speakers that are turned up a little too far.
  let y = lift(lift(steep(x, 'high', 55, true), 110, 1, 3, true), 1700, .8, 2, true);
  y = press(through(y, 'low', 9000, .7, true), 1.9);
  return level(y, .9);
}
