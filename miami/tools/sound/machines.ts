// Machines on the water: horns, pumps, engines, the lift on his dock and a ratchet. Those that run on for ever are made as rings: their end is their beginning.
import { clamp, ends, lay, level, lift, near, press, rng, secs, smooth, SR, steep, Svf, through, wander, white, type Rng, type Wave } from './kit.ts';

// ---- horns ----
/** One trumpet of a horn: a steel plate slapping shut `f` times a second, so its overtones reach far up, and that is all a phone can play of it.
 *  `on` and `off` are seconds; it needs a moment to speak, coming up from below, and sags as the air goes. */
function trumpet(into: Wave, r: Rng, f: number, at: number, on: number, k: { start: number; stop: number; edge: number; breath: number }) {
  const n = Math.round((on + k.stop * 3) * SR), o = Math.round(at * SR), many = Math.min(60, Math.floor(6500 / f)), drift = wander(r, 2.2), puff = new Svf();
  // A plate and a flare are never smooth: some overtones stick out, others hide.
  const A = Array.from({ length: many }, (_, i) => {
    const h = i + 1, hz = h * f;
    return near(r, 1, .22) * (h === 1 ? .8 : 1) / (1 + (hz / k.edge) ** 2) ** .75 * (hz < 210 ? .75 : 1);
  });
  const P = A.map(() => r() * 2 * Math.PI);
  let ph = 0, air = 0;
  for (let i = 0; i < n && o + i < into.length; i++) {
    const t = i / SR, want = t < on ? 1 : 0;
    air += (want - air) / SR / (want ? k.start * .42 : k.stop);
    // Below a certain pressure the plate does not move at all.
    const p = smooth(.12, .95, air), bend = (want ? -.055 * Math.exp(-t / (k.start * .55)) : -.05 * (1 - air)) + .0016 * drift(t);
    ph += 2 * Math.PI * f * (1 + bend) / SR;
    if (p < 1e-4) continue;
    let v = 0;
    for (let h = 0; h < many; h++) { const q = A[h]; if (q > .002) v += q * p ** (1 + h * .075) * Math.sin((h + 1) * ph + P[h]); }
    into[o + i] += v * (1 + .035 * drift(t * 3.1)) + puff.tick(r() * 2 - 1, 1500, .6).band * k.breath * Math.sqrt(p);
  }
}
/** A cruise ship: one long, four seconds. Three deep notes, close to a chord but not tuned to each other, so that they beat. */
export function horn(long = 4): Wave {
  const r = rng(284), x = secs(long + .55);
  for (const [i, f] of [98.2, 123.3, 146.1].entries()) trumpet(x, r, f, .02 + i * .035, long, { start: .34, stop: .16, edge: 520, breath: .9 });
  // The deck it stands on and the funnel behind it.
  const y = lift(lift(steep(x, 'high', 80), 430, 1.1, 4), 1050, 1.3, 3.5);
  return ends(level(press(y, 1.25), .92), .004, .12);
}
/** The same horn in short: it hardly has time to come up to pitch. */
export function blast(): Wave {
  const r = rng(284), x = secs(1.5);
  for (const [i, f] of [98.2, 123.3, 146.1].entries()) trumpet(x, r, f, .01 + i * .02, .78, { start: .2, stop: .1, edge: 560, breath: 1 });
  return ends(level(press(lift(lift(steep(x, 'high', 80), 430, 1.1, 4), 1050, 1.3, 3.5), 1.25), .92), .004, .2);
}
/** The electric horn of a small boat, twice. */
export function toots(): Wave {
  const r = rng(17), x = secs(1.55);
  for (const at of [.01, .72]) for (const f of [414, 497]) trumpet(x, r, f, at, .46, { start: .03, stop: .022, edge: 2300, breath: .25 });
  return ends(level(press(lift(through(x, 'high', 300, .7), 2300, 1.2, 5), 1.5), .9), .003, .1);
}

// ---- engines, as rings ----
interface Motor { turns: number; pots: number; cycles: number; seed: number; late: number[]; strong: number[]; rough: number; front: number; tail: number; noise: number }
/** The pressure in the exhaust of a four-stroke: one pulse for every pot in two turns, none quite like the next. */
function pulses(m: Motor): Wave {
  const per = 120 / m.turns * SR, n = Math.round(per * m.cycles), out = new Float32Array(n), r = rng(m.seed), step = n / m.cycles, long = Math.min(step, m.tail * 7 * SR);
  for (let c = 0; c < m.cycles; c++) for (let k = 0; k < m.pots; k++) {
    const at = (c + (k + m.late[k % m.late.length]) / m.pots) * step + (r() - .5) * step / m.pots * .05 * m.rough;
    const big = m.strong[k % m.strong.length] * (1 + (r() - .5) * .5 * m.rough);
    for (let i = 0; i < long; i++) {
      const t = i / SR, e = (1 - Math.exp(-t / m.front)) * Math.exp(-t / m.tail), back = -.4 * (1 - Math.exp(-t / m.tail)) * Math.exp(-t / (m.tail * 2.4));
      out[((Math.floor(at + i) % n) + n) % n] += big * (e + back + e * (r() * 2 - 1) * m.noise);
    }
  }
  return out;
}
/** What the water and the propeller add: noise that comes in time with something turning. */
function churn(n: number, seed: number, f: number, q: number, turns: number, deep: number): Wave {
  const r = rng(seed), x = through(white(n, r), 'band', f, q, true), p = r() * 6.28;
  return x.map((v, i) => v * (1 - deep + deep * (.5 + .5 * Math.sin(2 * Math.PI * turns * i / n + p)) ** 2)) as Wave;
}
/** A big outboard flat out: six pots at 5,900 turns, which is a hard wail at 295 Hz, and a propeller that keeps losing its bite because the boat goes round in its own wake. */
export function outboard(): Wave {
  const late = [0, .05, -.02, .03, -.04, .01], strong = [1, .82, 1.1, .92, 1.16, .86];
  const m: Motor = { turns: 5900, pots: 6, cycles: 100, seed: 6, late, strong, rough: .5, front: .00007, tail: .0007, noise: .35 };
  let x = through(pulses(m), 'high', 120, .7, true);
  for (const [f, q, g] of [[310, 1.6, 4], [640, 1.8, 7], [1250, 1.6, 7], [2300, 1.5, 6], [3800, 1.6, 3]]) x = lift(x, f, q, g, true);
  x = press(steep(x, 'low', 6200, true), 2.4);
  const n = x.length, long = n / SR, gear = secs(long), w = wander(rng(8), 3, long), a = churn(n, 9, 1500, .5, 100, .5), b = churn(n, 10, 420, .8, 200, .6), hum = level(x, 1);
  // The gears in the leg sing at so many teeth a turn: a whole number of waves in the ring.
  for (let i = 0; i < n; i++) gear[i] = Math.sin(2 * Math.PI * Math.round(2360 * long) * i / n + .8 * Math.sin(2 * Math.PI * 100 * i / n)) * .05;
  return level(hum.map((v, i) => v * (.62 + .1 * w(i / SR)) + a[i] * (.3 + .16 * w(i / SR + .7)) + b[i] * .3 + gear[i]) as Wave, .9);
}
/** A tender's little outboard: two pots, a tin hood, and a pop in the exhaust. */
export function tender(): Wave {
  const m: Motor = { turns: 4100, pots: 2, cycles: 50, seed: 21, late: [0, .06], strong: [1, .68], rough: 1, front: .00012, tail: .0011, noise: .5 };
  let x = through(pulses(m), 'high', 110, .7, true);
  for (const [f, q, g] of [[290, 2, 5], [560, 2.4, 9], [1120, 2.2, 8], [2050, 2, 6]]) x = lift(x, f, q, g, true);
  x = press(steep(x, 'low', 4600, true), 1.9);
  const b = churn(x.length, 22, 900, .6, 100, .8), h = level(x, 1);
  return level(h.map((v, i) => v + b[i] * .34) as Wave, .9);
}
/** One of two slow diesels: six pots at 860 turns. What a phone can play of it is the knock of each stroke and the water coughed out with the exhaust;
 *  one pot always hits a little harder. */
export function diesel(): Wave {
  const turns = 860, pots = 6, cycles = 13, per = 120 / turns * SR, n = Math.round(per * cycles), r = rng(58);
  const knock = new Float32Array(n), puff = new Float32Array(n), cough = new Float32Array(n), noise = through(white(n, r), 'band', 520, .7, true);
  const ring = (f: number, t: number, d: number, p = 0) => Math.sin(2 * Math.PI * f * t + p) * Math.exp(-t / d);
  const pot = [1, .74, .9, .68, 1.12, .8], late = [0, .02, -.015, .03, -.01, .015];
  for (let c = 0; c < cycles; c++) for (let k = 0; k < pots; k++) {
    const at = Math.round((c + (k + late[k]) / pots) * n / cycles), big = pot[k] * (1 + (r() - .5) * .22), hard = pot[k] ** 1.6 * (1 + (r() - .5) * .5);
    for (let i = 0; i < .05 * SR; i++) {
      const t = i / SR, j = (at + i) % n;
      // Iron rings at a few pitches when the fuel goes off.
      knock[j] += hard * (ring(940, t, .0042) + .8 * ring(1720, t, .0026, 1) + .55 * ring(2850, t, .0016, 2) + (r() * 2 - 1) * .55 * Math.exp(-t / .0012));
      puff[j] += big * (ring(92, t, .009) + .7 * ring(188, t, .008) + .55 * ring(345, t, .006)) * (1 - Math.exp(-t / .0008));
    }
    for (let i = 0; i < n / cycles / pots * 1.6; i++) {
      const t = i / SR;
      cough[(at + Math.round(.004 * SR) + i) % n] += big * big * (1 - Math.exp(-t / .003)) * Math.exp(-t / .0075);
    }
  }
  const a = through(knock, 'high', 500, .6, true), b = lift(through(puff, 'high', 60, .7, true), 330, 1.4, 5, true), y = new Float32Array(n);
  for (let i = 0; i < n; i++) y[i] = a[i] * .46 + b[i] * .6 + noise[i] * cough[i] * 3.6 + Math.sin(2 * Math.PI * Math.round(3150 * n / SR) * i / n) * .012;
  return level(press(y, 1.3), .9);
}
/** A jet pump whose ring is worn: the blades scream past the vanes, and once a turn the wheel touches on the worn side. Played faster it is the same pump slipping. */
export function howl(): Wave {
  const turn = 63, long = 189 / turn, n = Math.round(long * SR), out = new Float32Array(n), r = rng(40);
  const waver = wander(r, 5.5, long), shiver = wander(r, 17, long), grit = wander(r, 24, long);
  const many = 14, A = Array.from({ length: many }, (_, i) => near(r, 1, .15) / (1 + (i / 2.6) ** 1.8) * (i === 0 ? .55 : 1)), P = A.map(() => r() * 6.28);
  let ph = 0, all = 0;
  // Ten blades' worth of waves a turn. The sum of all the small changes of pitch has to be nought over the ring, so it is worked out first.
  const f = (t: number) => 10 * turn * (1 + .022 * waver(t) + .007 * shiver(t));
  for (let i = 0; i < n; i++) all += f(i / SR) / SR;
  const even = Math.round(all) / all;
  for (let i = 0; i < n; i++) {
    const t = i / SR, touch = (.5 + .5 * Math.cos(2 * Math.PI * turn * t)) ** 3;
    ph += 2 * Math.PI * f(t) * even / SR;
    let v = 0;
    for (let h = 0; h < many; h++) v += A[h] * Math.sin((h + 1) * ph + P[h] + .35 * touch * h);
    out[i] = v * (.5 + .22 * waver(t + .4) + .55 * touch);
  }
  // Steam bubbles bursting on the blades: gravel, thickest where the wheel touches.
  const gravel = new Float32Array(n);
  for (let k = 0; k < 2600; k++) {
    const at = Math.floor(r() * n), t0 = at / SR, big = r() ** 3 * (.35 + (.5 + .5 * Math.cos(2 * Math.PI * turn * t0)) ** 2) * (1 + grit(t0));
    for (let i = 0; i < 90; i++) gravel[(at + i) % n] += (r() * 2 - 1) * big * Math.exp(-i / 16);
  }
  let x = level(out, 1);
  for (const [q, w, g] of [[1300, 2.2, 7], [2500, 2, 6]]) x = lift(x, q, w, g, true);
  x = press(steep(x, 'low', 6800, true), 1.8);
  const g = level(through(gravel, 'high', 900, .7, true), 1), b = churn(n, 41, 700, .5, 189, .7);
  return level(x.map((v, i) => v * .75 + g[i] * .5 + b[i] * .3) as Wave, .9);
}

/** A drop falling into the water: a small bubble rings, and its pitch goes up as it closes, `up` times itself a second. */
function drop(into: Wave, at: number, f: number, up: number, d: number, big: number) {
  const o = Math.round(at * SR);
  for (let i = 0; i < d * 6 * SR && o + i < into.length; i++) into[o + i] += big * Math.sin(2 * Math.PI * f * (1 + up * i / SR) * i / SR) * Math.exp(-i / SR / d);
}

// ---- his dock ----
/** Something small and hard falling on steel. */
function tick(into: Wave, r: Rng, at: number, big: number, tune = 1, dull = 0) {
  const o = Math.round(at * SR), M: [number, number, number][] = [[1180, .009, .5], [2650, .0075, .8], [3920, .006, 1], [5480, .0045, .8], [7600, .003, .55]];
  for (const [f, d, a] of M) {
    const w = 2 * Math.PI * f * tune * near(r, 1, .012), k = a * big * (1 - dull * clamp((f - 1500) / 5000, 0, 1)), p = r() * 6;
    for (let i = 0; i < d * 7 * SR && o + i < into.length; i++) into[o + i] += k * Math.sin(w * i / SR + p) * Math.exp(-i / SR / d);
  }
  for (let i = 0; i < 120 && o + i < into.length; i++) into[o + i] += (r() * 2 - 1) * big * 1.4 * Math.exp(-i / 22);
}
/** A nut run down with a ratchet: three pulls, each time the pawl counts its way back, and at the end it is tight. */
export function ratchet(): Wave {
  const r = rng(9), x = secs(1.7);
  let t = .02;
  for (const [teeth, quick] of [[11, .021], [10, .023], [7, .027]]) {
    for (let i = 0; i < teeth; i++) {
      const u = (i + .5) / teeth, d = quick / (.55 + .9 * Math.sin(Math.PI * u));
      tick(x, r, t, .55 + .25 * r(), .97 + .05 * u, .1); tick(x, r, t + d * .38, .2, 1.1, .4);
      t += d;
    }
    // The pull itself: the bolt creaks a little.
    const c = secs(.16), w = 160 + 40 * r();
    for (let i = 0; i < c.length; i++) c[i] = Math.sin(Math.PI * i / c.length) * Math.sign(Math.sin(2 * Math.PI * w * (1 + .25 * i / c.length) * i / SR)) * .1 * (r() * .5 + .5);
    lay(x, lift(through(c, 'band', 900, 1.2), 1500, 2, 6), t + .03, .5);
    t += .235 + .03 * r();
  }
  tick(x, r, t - .02, 1.25, .8); tick(x, r, t + .012, .6, .62, .4);
  // The hull it is bolted to, and the shed round it.
  const o = secs(1.75); lay(o, lift(lift(x, 420, 1.2, 6), 980, 1.5, 4));
  for (const [late, k, top] of [[.011, .2, 4200], [.019, .14, 3300], [.031, .1, 2600], [.047, .06, 2000]]) lay(o, through(x, 'low', top), late, k);
  return ends(level(o, .9), .001, .1);
}
/** The lift beside his dock: a relay, a small motor through a worm gear, a cable that takes up the weight, water running off, and the relay again. */
export function dockLift(): Wave {
  const r = rng(80), long = 4.4, x = secs(long), on = .12, off = 3.75, w = wander(r, 2), hiss = new Svf(), run = new Svf();
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, up = smooth(on, on + .35, t) * smooth(off + .22, off, t), speed = (.55 + .45 * up) * (1 - .035 * smooth(.7, 1.1, t) + .008 * w(t));
    a += 2 * Math.PI * 120 / SR; b += 2 * Math.PI * 742 * speed / SR; c += 2 * Math.PI * 24.7 * speed / SR;
    let hum = 0; for (const [h, k] of [[1, .7], [2, .8], [3, .5], [4, .42], [5, .3], [7, .22], [9, .14]]) hum += k * Math.sin(a * h + h);
    const load = .75 + .25 * smooth(.6, 1.2, t), teeth = (.7 + .3 * Math.sin(c)) * (Math.sin(b + .5 * Math.sin(c)) + .5 * Math.sin(2 * b + .7) + .28 * Math.sin(3 * b));
    x[i] = up * load * (hum * .16 + teeth * .3 + run.tick(r() * 2 - 1, 1700, .7).band * .16);
    x[i] += hiss.tick(r() * 2 - 1, 2600, .5).band * .16 * smooth(.9, 1.7, t) * smooth(long, 2.4, t);
  }
  // Drops, and the cable creaking as the hull comes out of the water.
  for (let k = 0; k < 90; k++) {
    const at = 1 + 3.4 * r() ** .8, f = 1100 + 2300 * r(), d = .004 + .007 * r(), big = .05 + .12 * r() ** 2;
    drop(x, at, f, 6, d, big);
  }
  for (const at of [.62, .98, 1.5]) {
    const cr = secs(.2), f = 240 + 120 * r();
    let p = 0;
    for (let i = 0; i < cr.length; i++) { const u = i / cr.length; p += f * (1 + .7 * u) / SR; cr[i] = ((p % 1) * 2 - 1) * Math.sin(Math.PI * u) ** 2; }
    lay(x, lift(through(cr, 'band', 1250, 1.6), 2400, 2, 6), at, .22);
  }
  tick(x, r, on - .07, .5, .5, .7); tick(x, r, off + .02, .55, .46, .7); tick(x, r, off + .27, .3, .34, .9);
  return ends(level(lift(through(x, 'high', 100), 520, .9, 3), .9), .002, .5);
}

// ---- into the water ----
/** Somebody goes in: the smack, the hole he makes closing with a deep gulp, then what he threw up comes down round him. */
export function splash(): Wave {
  const r = rng(31), long = 2, x = secs(long), sheet = secs(long), s = new Svf(), h = new Svf();
  for (let i = 0; i < x.length; i++) {
    const t = i / SR, n = r() * 2 - 1;
    // The smack: hard and bright for a moment, then duller as the water closes over it.
    x[i] = s.tick(n, 1100 + 8500 * Math.exp(-t / .014), .7).low * (1.5 * Math.exp(-t / .016) + .95 * Math.exp(-t / .055)) * (1 - Math.exp(-t / .0004));
    const up = (1 - Math.exp(-t / .02)) * Math.exp(-t / .16) * 1.1, down = smooth(.16, .36, t) * Math.exp(-Math.max(0, t - .36) / .27) * .8;
    sheet[i] = h.tick(n, 1500 + 1300 * Math.exp(-t / .3), .55).band * (up + down);
  }
  // The gulp: air caught under him, rising in pitch as it shrinks.
  for (const [at, f, d, a] of [[.085, 175, .075, .62], [.16, 262, .05, .5], [.26, 395, .035, .4]]) {
    const o = Math.round(at * SR);
    let p = 0;
    for (let i = 0; i < d * 6 * SR; i++) {
      const t = i / SR;
      p += 2 * Math.PI * f * (1 + 2.2 * t) / SR;
      x[o + i] += a * Math.sin(p) * (1 - Math.exp(-t / .008)) * Math.exp(-t / d);
    }
  }
  for (let k = 0; k < 420; k++) {
    const at = .1 + 1.55 * r() ** 1.5, f = 700 * 2 ** (r() * 2.5), d = .002 + .007 * r(), big = (.05 + .3 * r() ** 4) * smooth(1.8, .5, at);
    drop(x, at, f, 9, d, big);
  }
  return ends(level(press(x.map((v, i) => v + sheet[i] * 1.15) as Wave, 1.9), .92), .001, .3);
}

