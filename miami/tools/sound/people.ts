// People who do not exist. Every voice here is built from nothing: a buzz like the vocal cords make, breath, and filters in the shape of an open mouth.
// One of them alone would fool nobody; thirty at once, each with a throat, a pitch and a sense of time of their own, are a deck full of people.
import { clamp, ends, hold, lay, level, mix, near, rng, secs, smooth, SR, steep, Svf, through, wander, type Rng, type Wave } from './kit.ts';

/** Somebody: how high they talk, how much shorter their throat is than a big man's (a woman 1.17), how hoarse and how breathy, and where on the deck they stand. */
export interface Who { f0: number; size: number; rough: number; breath: number; far: number; away: number; quick: number; seed: number }
type Mouth = [f1: number, f2: number, f3: number];
/** The shapes of an open mouth for the sounds of speech, a big man's throat, in Hz. */
const M = {
  i: [290, 2250, 2950], I: [400, 1950, 2550], e: [520, 1850, 2500], ae: [690, 1700, 2450], a: [760, 1160, 2500], o: [570, 860, 2450], U: [440, 1020, 2300], u: [330, 850, 2250],
  uh: [640, 1200, 2450], ah: [800, 1380, 2550], er: [500, 1350, 1700], r: [400, 1120, 1580], l: [370, 1280, 2750], m: [270, 1000, 2200], w: [310, 700, 2200], y: [280, 2200, 2900],
} satisfies Record<string, Mouth>;
type Shape = keyof typeof M;
/** What a throat adds above them, whatever the mouth does. */
const HIGHER = [3500, 4400, 5500, 6600, 7800, 9000, 10300];

/** What a mouth does at one moment; in between everything glides. `p` is the pitch as a multiple of how the person talks, `a` how loud the voice is, `h` breath
 *  through the open mouth, `s` hiss between the teeth. `k` 1 is a hard voice with a bright edge, 0 a soft one, nearly a flute. */
export interface Key { t: number; p: number; a: number; m: Shape; h?: number; s?: number; k?: number }

/** Has somebody make the sounds written down in `keys`. */
export function voice(w: Who, keys: Key[], wild = 1): Wave {
  const r = rng(w.seed * 7919 + keys.length * 31 + Math.round(keys[keys.length - 1].t * 1000)), end = keys[keys.length - 1].t, out = secs(end + .06), n = out.length;
  const drift = wander(r, 3.1), shake = wander(r, 11), Z = Array.from({ length: 10 }, () => ({ y1: 0, y2: 0, a: 0, b: 0, c: 0 })), teeth = new Svf(), tilt = { v: 0 };
  let phase = r(), cycle = 1, push = 1, other = 1, i = 0;
  const st = { p: 0, a: 0, h: 0, s: 0, k: 1, f: [0, 0, 0] };
  for (let q = 0; q < n; q++) {
    const t = q / SR;
    if (q % 24 === 0) {
      while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
      const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], u = smooth(0, 1, clamp((t - a.t) / Math.max(1e-4, b.t - a.t), 0, 1));
      st.p = mix(a.p, b.p, u); st.a = mix(a.a, b.a, u); st.h = mix(a.h ?? 0, b.h ?? 0, u); st.s = mix(a.s ?? 0, b.s ?? 0, u); st.k = mix(a.k ?? .7, b.k ?? .7, u);
      const A = M[a.m], B = M[b.m];
      const f0 = w.f0 * st.p;
      for (let j = 0; j < 3; j++) st.f[j] = mix(A[j], B[j], u) * w.size;
      // A loud voice opens the mouth until the first shape lies on the pitch or above it.
      st.f[0] = Math.max(st.f[0], f0 * 1.02);
      // Three shapes make the sound of speech, the fourth and fifth make the voice; the ones above them only keep it from going dull.
      const F = [st.f[0], Math.max(st.f[1], st.f[0] + 200), Math.max(st.f[2], st.f[1] + 250), ...HIGHER.map(f => f * w.size)];
      const W = [70 + 60 * st.k, 100, 140, 200, 260, 380, 480, 600, 720, 850];
      F.forEach((f, j) => {
        const z = Z[j], c = -Math.exp(-2 * Math.PI * W[j] / SR);
        const b = 2 * Math.exp(-Math.PI * W[j] / SR) * Math.cos(2 * Math.PI * Math.min(f, 14000) / SR);
        z.c = c; z.b = b; z.a = 1 - b - c;
      });
    }
    const f = w.f0 * st.p * (1 + .012 * drift(t) * wild + .006 * shake(t) * wild) * cycle, open = mix(.82, .52, st.k);
    phase += f / SR;
    if (phase >= 1) {
      phase -= 1; other = -other;
      cycle = 1 + (r() - .5) * .022 * (1 + 2 * w.rough);                     // no two swings of the cords are alike
      push = (1 + (r() - .5) * .16) * (1 + other * .3 * w.rough * st.k);      // and in a hoarse voice every other one is weaker
    }
    const u = phase / open, buzz = phase < open ? 2 * u - 3 * u * u : 0, air = r() * 2 - 1;
    // A soft voice has little above its first few tones.
    tilt.v += (buzz * push - tilt.v) * mix(.16, .85, st.k);
    let y = tilt.v * st.a + air * (st.h * .16 + st.a * w.breath * .05 * (phase < open ? 1 : .25));
    for (const z of Z) { const v = z.a * y + z.b * z.y1 + z.c * z.y2; z.y2 = z.y1; z.y1 = v; y = v; }
    if (st.s > .001) y += teeth.tick(air, 5900 * Math.sqrt(w.size), .85).band * st.s * .75;
    out[q] = y;
  }
  // The air in front of the mouth carries the top of a voice better than the filters above leave it.
  const top = through(out, 'high', 3800, .6);
  for (let q = 0; q < n; q++) out[q] += top[q] * .9;
  return ends(out, .002, .03);
}

/** So many people, a mixed party, each a little different. The first ones stand nearest. */
export function people(n: number, seed: number, women = .52): Who[] {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const she = r() < women, far = i < 5 ? .8 + .7 * r() : 1.4 + 3.2 * r();
    const f0 = she ? clamp(near(r, 208, 22), 165, 265) : clamp(near(r, 122, 17), 88, 165), size = (she ? 1.16 : 1) * near(r, 1, .035);
    return { f0, size, rough: r() ** 2 * .9, breath: .3 + r(), far, away: r(), quick: near(r, 1, .09), seed: seed * 131 + i };
  });
}
/** Puts what somebody said on the deck: later and quieter from further back, dull if they look the other way. */
function stand(into: Wave, x: Wave, w: Who, at: number, gain = 1, round = false) {
  const y = through(x, 'low', mix(11000, 2600, w.away * .75) / (1 + w.far * .12), .6);
  lay(into, y, at + w.far * .009, gain / (.6 + w.far * .55), round);
}

// ---- what they say ----
/** "Surprise!", yelled. */
export function surprise(w: Who, r: Rng): Wave {
  const q = w.quick * near(r, 1, .04), top = near(r, 1, .09), long = .36 + .26 * r();
  return voice(w, [
    { t: 0, p: 1.7, a: 0, m: 'er', s: 0 }, { t: .03 * q, p: 1.7, a: 0, m: 'er', s: 1 }, { t: .12 * q, p: 1.75, a: 0, m: 'er', s: 1 },       // s
    { t: .145 * q, p: 1.8, a: .7, m: 'er', s: .1 }, { t: .235 * q, p: 1.95, a: .8, m: 'er' },                                                // ur
    { t: .262 * q, p: 1.95, a: 0, m: 'er' }, { t: .325 * q, p: 2, a: 0, m: 'r', h: 0 }, { t: .331 * q, p: 2, a: .1, m: 'r', h: 2.2 },        // p
    { t: .362 * q, p: 2.05, a: .85, m: 'r', h: .6 }, { t: .44 * q, p: 2.35 * top, a: 1.15, m: 'ah', k: 1 },                                  // r
    { t: .44 * q + long * .5, p: 2.5 * top, a: 1.2, m: 'ah', k: 1 }, { t: .44 * q + long * .85, p: 2.25 * top, a: 1, m: 'I', k: .9 },        // i
    { t: .44 * q + long, p: 2.1 * top, a: .8, m: 'i', s: .1 }, { t: .48 * q + long, p: 2 * top, a: .3, m: 'i', s: .9 },
    { t: .6 * q + long, p: 1.9, a: .12, m: 'i', s: .8 }, { t: .66 * q + long, p: 1.8, a: 0, m: 'i', s: 0 },                                  // se
  ]);
}
/** One bout of laughing: so many bursts, about five a second, each with a breath before it, sinking as the air runs out. */
export function laugh(w: Who, r: Rng, n: number, high = 1): Wave {
  const K: Key[] = [{ t: 0, p: 2, a: 0, m: 'uh', h: 0 }], m = (['a', 'uh', 'uh', 'ae', 'e', 'I'] as Shape[])[Math.floor(r() * 6)];
  const beat = near(r, .195, .018) * w.quick;
  let t = .01, p = near(r, 2.35, .3) * high;
  for (let i = 0; i < n; i++) {
    const a = (i < 2 ? .8 + .2 * i : 1 - .75 * (i - 1) / n) * (.8 + .4 * r()), d = beat * (1 + .02 * i) * near(r, 1, .05), v = d * (.46 + .12 * r());
    K.push({ t: t + .012, p: p * .96, a: 0, m, h: .75 * a }, { t: t + d - v, p, a: .15 * a, m, h: .9 * a });                                 // the breath
    K.push({ t: t + d - v * .72, p: p * 1.09, a, m, h: .2 }, { t: t + d - v * .3, p: p * 1.03, a: a * .75, m, h: .2 });                      // and the voice
    t += d;
    K.push({ t, p: p * .93, a: 0, m, h: .3 * a });
    p *= near(r, .965, .03);
  }
  // Air has to come back in.
  if (r() < .6) for (const [at, h, mouth] of [[.06, 0, 'e'], [.15, .8, 'e'], [.34, .5, 'I'], [.4, 0, 'I']] as const) K.push({ t: t + at, p, a: 0, m: mouth, h });
  else K.push({ t: t + .05, p, a: 0, m, h: 0 });
  return voice(w, K, 1.3);
}
/** "Woo!" */
export function woo(w: Who, r: Rng): Wave {
  const long = .4 + .65 * r(), top = near(r, 3, .35), lo = near(r, 1.9, .2);
  return voice(w, [
    { t: 0, p: lo, a: 0, m: 'w', k: .2 }, { t: .07, p: lo * 1.05, a: .6, m: 'w', k: .25 }, { t: .07 + long * .35, p: top, a: 1, m: 'u', k: .4 },
    { t: .07 + long * .8, p: top * near(r, .97, .05), a: .9, m: 'u', k: .35 }, { t: .1 + long, p: top * .72, a: 0, m: 'u', k: .2 },
  ], .8);
}
/** "Hey!", "yeah!" or just "ahh!" */
export function shout(w: Who, r: Rng): Wave {
  const kind = Math.floor(r() * 3), long = .25 + .5 * r() * r() + .1, top = near(r, 2.3, .22);
  const [a, b, c]: Shape[] = kind === 0 ? ['e', 'e', 'i'] : kind === 1 ? ['y', 'ae', 'uh'] : ['uh', 'a', 'a'];
  return voice(w, [
    { t: 0, p: top * .8, a: 0, m: a, h: kind ? 0 : .8 }, { t: .05, p: top * .86, a: .5, m: a, h: .2 }, { t: .05 + long * .35, p: top, a: 1.05, m: b, k: 1 },
    { t: .05 + long * .8, p: top * .93, a: .9, m: c, k: .9 }, { t: .09 + long, p: top * .75, a: 0, m: c, h: .2 },
  ]);
}
const VOWELS: Shape[] = ['i', 'I', 'e', 'ae', 'a', 'uh', 'uh', 'o', 'U', 'u', 'er'];
/** Somebody talking over the music, without a word in it: syllables in the rhythm and the tune of a sentence. */
export function talk(w: Who, r: Rng, syllables: number): Wave {
  const K: Key[] = [{ t: 0, p: 1.4, a: 0, m: 'uh' }];
  let t = .01;
  const up = r() < .3, base = near(r, 1.34, .1);
  for (let i = 0; i < syllables; i++) {
    // Every third or so is stressed: longer, higher and louder. The tune falls to the end, or goes up there in a question.
    const u = i / syllables, on = r() < .32, d = (on ? .235 : .155) * near(r, 1, .13) * w.quick * (i === syllables - 1 ? 1.5 : 1);
    const p = base * (1.16 - .3 * u + (on ? .16 : 0) + (up && u > .8 ? .35 : 0)) * near(r, 1, .04), a = (on ? 1 : .66) * near(r, 1, .12) * (1 - .3 * u);
    const m = VOWELS[Math.floor(r() * VOWELS.length)], c = r();
    if (c < .22) {                                                                                   // s, sh
      K.push({ t: t + .02, p, a: 0, m, s: .55 }, { t: t + .07, p, a: 0, m, s: .5 }, { t: t + .085, p, a: a * .5, m, s: 0 });
    } else if (c < .6) {                                                                             // p, t, k, b
      K.push({ t: t + .014, p, a: 0, m }, { t: t + .045, p, a: 0, m }, { t: t + .049, p, a: .1, m, h: 1.1 }, { t: t + .068, p, a: a * .7, m, h: .2 });
    } else K.push({ t: t + .035, p, a: a * .4, m: (['m', 'l', 'w', 'y', 'r'] as Shape[])[Math.floor(r() * 5)] });
    K.push({ t: t + d * .6, p, a, m }, { t: t + d * .92, p: p * .97, a: a * .72, m });
    t += d;
  }
  K.push({ t: t + .05, p: base * .9, a: 0, m: 'uh', h: .1 });
  return voice(w, K);
}
/** Clapping hands: `rate` claps a second, never quite even. */
export function claps(r: Rng, long: number, rate: number, fade = true): Wave {
  const out = secs(long + .06), f = 850 + 900 * r(), s = new Svf(), hit = secs(.03);
  for (let i = 0, t = r() / rate; t < long; t += (1 + (r() - .5) * .16) / rate, i++) {
    const a = (.6 + .4 * r()) * (fade ? 1 - .6 * (t / long) ** 2 : 1), w = f * (1 + (r() - .5) * .2);
    for (let j = 0; j < hit.length; j++) hit[j] = (r() * 2 - 1) * (Math.exp(-j / SR / .0011) * 1.1 + Math.exp(-j / SR / .0062) * .55);
    for (let j = 0; j < hit.length; j++) hit[j] = s.tick(hit[j], w, 1.5).band * 1.4 + hit[j] * .22;
    lay(out, hit, t, a);
  }
  return out;
}
/** Two fingers in the mouth: a whistle that swoops up and falls. */
function whistle(r: Rng): Wave {
  const long = .35 + .3 * r(), out = secs(long + .05), a = 1500 + 500 * r(), b = a * (1.45 + .3 * r());
  let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, u = t / long, f = u < .45 ? mix(a, b, smooth(0, .45, u)) : mix(b, a * .9, smooth(.5, 1, u));
    ph += 2 * Math.PI * f * (1 + .004 * Math.sin(t * 190)) / SR;
    out[i] = (Math.sin(ph) + .08 * Math.sin(2 * ph) + (r() - .5) * .12) * smooth(0, .04, t) * smooth(long, long - .07, t);
  }
  return out;
}

/** One sung note: when, how long, which pitch (Hz, a man's octave), the mouth, and the sound that opens it. */
type Note = [t: number, long: number, hz: number, m: Shape, c: Opens];
type Opens = 'h' | 'p' | 'd' | 't' | 'y';
/** A row of notes sung by somebody who has had a drink: roughly in tune, sliding from one to the next. */
function sing(w: Who, r: Rng, notes: Note[]): Wave {
  const oct = w.f0 > 165 ? 2 : 1, off = 2 ** (near(r, 0, .32) / 12), late = near(r, .02, .03);
  const K: Key[] = [{ t: 0, p: notes[0][2] * oct / w.f0, a: 0, m: 'uh' }];
  for (const [t0, long, hz, m, c] of notes) {
    const t = Math.max(K[K.length - 1].t + .012, t0 + late + (r() - .5) * .04), end = Math.max(t + .1, t0 + late + long - .02);
    const p = hz * oct / w.f0 * off * near(r, 1, .009);
    if (c === 'h') K.push({ t, p, a: 0, m, h: .8 }, { t: t + .05, p, a: .55, m, h: .2 });
    else if (c === 'y') K.push({ t, p, a: .5, m: 'y' }, { t: t + .08, p, a: .8, m });
    else K.push({ t, p, a: 0, m }, { t: t + .035, p, a: 0, m }, { t: t + .04, p, a: .15, m, h: c === 'd' ? .4 : 1.1 }, { t: t + .065, p, a: .7, m });
    const from = K[K.length - 1].t;
    K.push({ t: Math.max(from + .01, t + (end - t) * .5), p: p * near(r, 1, .006), a: 1, m, k: .6 });
    K.push({ t: Math.max(from + .02, end), p: p * near(r, .997, .006), a: .75, m, k: .55 });
  }
  const last = K[K.length - 1];
  K.push({ t: last.t + .16, p: last.p * .985, a: 0, m: last.m });
  return voice(w, K, .7);
}

// ---- a deck full of them ----
/** The walls and the floor of a deck, near enough to hear: a few hard echoes within a thirtieth of a second. */
export function deck(x: Wave, round = false): Wave {
  const out = new Float32Array(round ? x.length : x.length + Math.round(.12 * SR));
  const walls = [[.0043, .42, 6500], [.0091, .3, 5200], [.0137, -.26, 4600], [.0212, .2, 3800], [.0318, -.15, 3000], [.0466, .1, 2400]];
  out.set(x);
  for (const [late, k, top] of walls) lay(out, through(x, 'low', top, .6, round), late, k, round);
  return out;
}

/** Thirty-one people who have been sitting in the dark: they yell it all at once, and then they fall about. */
export function surpriseAll(): Wave {
  const r = rng(3131), all = people(31, 77), out = secs(7);
  for (const [i, w] of all.entries()) {
    // They have been waiting for it, so most are within a tenth of a second; two miss their moment.
    const late = i === 11 ? .42 : i === 23 ? .3 : Math.max(0, near(r, .05, .03));
    stand(out, surprise(w, r), w, late, .95);
    let t = late + 1.05 + .5 * r();
    if (r() < .45) { stand(out, r() < .55 ? woo(w, r) : shout(w, r), w, t - .2 + .4 * r(), .72); t += .7 + .4 * r(); }
    if (r() < .5) stand(out, claps(r, 1.4 + 1.8 * r(), 4.2 + 1.2 * r()), w, 1 + .5 * r(), .5);
    // They laugh in waves, and it dies down.
    for (let k = 0; k < 4 && t < 5.6; k++) {
      const n = 3 + Math.floor(r() * (7 - k));
      stand(out, laugh(w, r, n), w, t, (1.05 - .2 * k) * smooth(6.6, 2.6, t));
      t += n * .2 + .25 + 1.1 * r() * (1 + k * .5);
    }
  }
  lay(out, whistle(rng(5)), 1.45, .2); lay(out, whistle(rng(9)), 2.3, .13);
  const y = deck(out), o = secs(6.2);
  for (let i = 0; i < o.length; i++) o[i] = y[i];
  return ends(level(hold(steep(o, 'high', 130), .25, 2), .92), .001, 1.1);
}
/** A deck of people who have just seen something. */
export function cheerAll(seed = 12, long = 4.4): Wave {
  const r = rng(seed), all = people(26, seed * 7), out = secs(long + 1.2);
  for (const w of all) {
    const late = Math.abs(near(r, .1, .16)), one = r();
    stand(out, one < .45 ? woo(w, r) : shout(w, r), w, late, .9);
    if (r() < .6) stand(out, r() < .5 ? woo(w, r) : shout(w, r), w, late + .8 + 1.3 * r(), .62);
    if (r() < .75) stand(out, claps(r, 1.8 + 1.6 * r(), 4 + 1.6 * r()), w, .35 + .5 * r(), .85);
    if (r() < .35) stand(out, laugh(w, r, 3 + Math.floor(r() * 4)), w, 1.4 + 1.5 * r(), .5);
  }
  lay(out, whistle(rng(seed + 1)), .55, .28); lay(out, whistle(rng(seed + 2)), 1.7, .16);
  const y = deck(out), o = secs(long);
  for (let i = 0; i < o.length; i++) o[i] = y[i];
  return ends(level(hold(steep(o, 'high', 130), .3, 2), .92), .004, 1.3);
}
/** The talk of a party, going round for ever. */
export function chatter(long: number): Wave {
  const r = rng(404), all = people(30, 21), out = secs(long);
  for (const [i, w] of all.entries()) {
    let t = r() * 3;
    const share = i < 5 ? .5 : .62;
    while (t < long - .3) {
      const n = 3 + Math.floor(r() * 9), x = r() < .13 ? laugh(w, r, 3 + Math.floor(r() * 6), .95) : talk(w, r, n), d = x.length / SR;
      if (t + d < long + 1.2) stand(out, x, w, t, 1, true);
      t += d + d * (1 - share) / share * (.5 + r());
    }
  }
  return deck(out, true);
}
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12);
/** The birthday song, whose tune belongs to everybody, sung by the whole deck without the words being clear. Gives the sound and how long a round of it is. */
export function birthday(): { x: Wave; long: number } {
  const beat = 60 / 104, r = rng(99), all = people(27, 61), G = 45, notes: Note[] = [];
  // Beats, length in beats, the step above the low G, the mouth and what opens it.
  const line = (at: number, a: number[], hi: number, lo: number) => {
    const w: [Shape, Opens][] = [['ae', 'h'], ['i', 'p'], ['er', 'p'], ['e', 'd'], ['u', 't'], ['u', 'y']];
    const b = [0, .7, 1, 2, 3, 4], l = [.66, .28, .95, .95, .95, 1.8], s = [...a, hi, lo];
    b.forEach((q, i) => notes.push([(at + q) * beat, l[i] * beat, NOTE(G + s[i]), w[i][0], w[i][1]]));
  };
  line(0, [0, 0, 2, 0], 5, 4); line(6, [0, 0, 2, 0], 7, 5);
  const third: Note[] = [
    [12, .66, 0, 'ae', 'h'], [12.7, .28, 0, 'i', 'p'], [13, .95, 12, 'er', 'p'], [14, .95, 9, 'e', 'd'], [15, .95, 5, 'I', 'd'], [16, .95, 4, 'a', 't'], [17, 1.15, 2, 'e', 'y'],
  ];
  for (const [q, l, step, m, c] of third) notes.push([q * beat, l * beat, NOTE(G + step), m, c]);
  line(18.4, [10, 10, 9, 5], 7, 5);
  const long = 24.4 * beat, out = secs(long + .35);
  for (const w of all) stand(out, sing(w, r, notes), w, Math.max(0, near(r, .05, .05)), 1);
  for (const w of all.slice(0, 12)) stand(out, claps(r, 1.4, 4.5 + r()), w, long - 1.3 + .3 * r(), .55);
  for (const w of all.slice(3, 12)) stand(out, r() < .6 ? woo(w, r) : shout(w, r), w, long - 1.25 + .5 * r(), .5);
  const y = deck(out), o = secs(long + .35);
  for (let i = 0; i < o.length; i++) o[i] = y[i];
  return { x: ends(level(hold(steep(o, 'high', 130), .3, 2), .9), .01, .5), long };
}
