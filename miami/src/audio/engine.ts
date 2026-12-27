// The sound of a supercharged three-cylinder on open pipes, built from scratch when the game loads:
// short loops of real firing pulses at several speeds, played faster or slower and faded into each other.
// There are two sets: pulling, and running down with the throttle shut.
import { rng } from '../core/types.ts';

export const IDLE = 1350;                    // turns a minute at rpm 0
export const TOP = 8300;                     // and at rpm 1
const AT = [0, .12, .28, .5, .74, 1];        // where along that range the loops are made
export interface Loops { at: number[]; pull: AudioBuffer[]; coast: AudioBuffer[] }

type Kind = 'low' | 'high' | 'peak';
/**
 * The usual two-pole filters: let the low or the high end through, or lift one pitch by `db`.
 * With two `rounds` the sound is run through twice in a circle, so that the end of a loop meets its start.
 */
export function biquad(x: Float32Array, kind: Kind, f: number, q: number, db: number, sr: number, rounds = 2) {
  const w = 2 * Math.PI * Math.min(f, sr * .45) / sr;
  const c = Math.cos(w), al = Math.sin(w) / (2 * q), A = 10 ** (db / 40);
  let b0: number, b1: number, b2: number, a0 = 1 + al, a2 = 1 - al;
  const a1 = -2 * c;
  if (kind === 'low') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; }
  else if (kind === 'high') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  const n = x.length, out = new Float32Array(n);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let p = 0; p < rounds; p++) {
    for (let i = 0; i < n; i++) {
      const v = x[i];
      const y = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = v; y2 = y1; y1 = y;
      out[i] = y;
    }
  }
  return out;
}

/** One loop at a steady speed. `pull` 1 is full load; 0 is throttle shut: soft, uneven pulses with pops. */
export function firing(sr: number, rpm: number, pull: number, seed: number) {
  const cycle = 120 / rpm;                                      // seconds for two turns, in which each cylinder fires once
  const cycles = Math.max(6, Math.round(.85 / cycle));
  const n = Math.round(cycles * cycle * sr);
  const out = new Float32Array(n);
  const r = rng(seed);
  const per = n / cycles;
  const hi = (rpm - IDLE) / (TOP - IDLE);
  const rise = sr * .00009;                                     // a sharp front as the valve opens
  const fall = sr * (.00045 + .0013 * (1 - hi) ** 1.5);         // then the pipe empties, quicker at speed
  const long = Math.min(per / 3 * 1.6, sr * .012);
  const late = [0, .035, -.02];                                 // three pipes of different length: this is what makes a triple growl
  const strong = [1, .8, 1.14];
  for (let c = 0; c < cycles; c++) {
    for (let k = 0; k < 3; k++) {
      const at = (c + (k + late[k]) / 3) * per + (r() - .5) * per * .005;
      const uneven = 1 + (r() - .5) * (pull ? .14 : .7);
      const pop = !pull && r() < .07 ? 2.2 : 1;
      const big = strong[k] * uneven * pop * (pull ? 1 : .42);
      const rasp = pull ? .32 + .16 * hi : .25;
      for (let i = 0; i < long; i++) {
        const j = Math.floor(at + i);
        const e = (1 - Math.exp(-i / rise)) * Math.exp(-i / fall);
        const back = -.42 * (1 - Math.exp(-i / (fall * 1.2))) * Math.exp(-i / (fall * 2.6));
        out[((j % n) + n) % n] += big * (e + back + e * (r() * 2 - 1) * rasp);
      }
    }
  }
  // The pipe and the water box: a few strong resonances, with more of the high end the harder it pulls.
  let x = biquad(out, 'high', 70, .7, 0, sr);
  const peaks = [[210, 1.4, 3], [430, 2.2, 5], [860, 2, 6], [1500, 1.8, 5 + 3 * pull], [2700, 1.6, 3 + 5 * pull * hi]];
  for (const [f, q, d] of peaks) x = biquad(x, 'peak', f, q, d, sr);
  x = biquad(x, 'low', 1700 + 3600 * pull * (.45 + .55 * hi), .8, 0, sr);
  let m = 1e-9;
  for (const v of x) m = Math.max(m, Math.abs(v));
  const drive = pull ? 2.6 : 1.5;
  for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] / m * drive);
  // The supercharger's whistle on top: its drive turns five and a half times as fast as the engine, with seven blades.
  for (let i = 0; pull && i < n; i++) {
    const a = 2 * Math.PI * i / per;
    x[i] += hi * hi * (.035 * Math.sin(11 * a) + .05 * Math.sin(77 * a + .6 * Math.sin(3 * a)));
  }
  return x;
}

/** Every loop is brought to the same loudness, so that fading from one to the next never dips. */
export function makeLoops(ctx: BaseAudioContext): Loops {
  const make = (at: number, pull: number, seed: number) => {
    const x = firing(ctx.sampleRate, IDLE + (TOP - IDLE) * at, pull, seed);
    let e = 0;
    for (const v of x) e += v * v;
    const k = (pull ? .3 : .2) / Math.sqrt(e / x.length);
    const b = ctx.createBuffer(1, x.length, ctx.sampleRate);
    b.getChannelData(0).set(x.map(v => v * k));
    return b;
  };
  return { at: AT, pull: AT.map((a, i) => make(a, 1, 11 + i)), coast: AT.map((a, i) => make(a, 0, 31 + i)) };
}

interface Voice { s: AudioBufferSourceNode; g: GainNode; at: number; pull: boolean }

/** One running engine. The player's has every loop; another rider's makes do with three. */
export class Engine {
  readonly out: GainNode;
  private ctx: BaseAudioContext;
  private voices: Voice[] = [];
  private at: number[];
  private full: boolean;

  constructor(ctx: BaseAudioContext, loops: Loops, to: AudioNode, full = true) {
    this.ctx = ctx;
    this.full = full;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(to);
    const pick = full ? loops.at.map((_, i) => i) : [1, 3, 5];
    this.at = pick.map(i => loops.at[i]);
    for (const pull of full ? [true, false] : [true]) {
      for (const i of pick) {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = (pull ? loops.pull : loops.coast)[i];
        s.loop = true;
        g.gain.value = 0;
        s.connect(g).connect(this.out);
        s.start(0, .07 * i);
        this.voices.push({ s, g, at: loops.at[i], pull });
      }
    }
  }

  /** rpm 0 to 1, load 0 to 1, how loud, and `bend`, the change of pitch from its movement toward or away from the ear. */
  set(rpm: number, load: number, loud: number, bend = 1) {
    const t = this.ctx.currentTime, a = this.at, turns = IDLE + (TOP - IDLE) * rpm;
    let i = 0;
    while (i < a.length - 2 && rpm > a[i + 1]) i++;
    const u = Math.min(1, Math.max(0, (rpm - a[i]) / (a[i + 1] - a[i])));
    for (const v of this.voices) {
      // Two loops next to each other share the sound, so that each is only ever stretched a little.
      const near = v.at === a[i] ? Math.cos(u * Math.PI / 2) : v.at === a[i + 1] ? Math.sin(u * Math.PI / 2) : 0;
      const side = !this.full ? 1 : v.pull ? Math.sqrt(load) : Math.sqrt(1 - load) * .8;
      v.g.gain.setTargetAtTime(near * side, t, .025);
      v.s.playbackRate.setTargetAtTime(turns / (IDLE + (TOP - IDLE) * v.at) * bend, t, .02);
    }
    this.out.gain.setTargetAtTime(loud, t, .04);
  }

  stop() {
    for (const v of this.voices) v.s.stop();
    this.out.disconnect();
  }
}
