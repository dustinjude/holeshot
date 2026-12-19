// Race audio follows the simulation. No audio state feeds back into the race.
import { VMAX, clamp, type Ski } from './core.generated.js';
import type { RaceEvent, RaceMode } from './session.ts';

const CYL: Record<string, number> = {
  'Sea-Doo 325': 3,
  'Sea-Doo 350': 3,
  'Yamaha GP1800': 4,
  'Yamaha FX SVHO': 4,
  'Kawasaki Ultra': 4,
};
const AIR_REV = Math.pow(2, 1.5 / 12);
const ENG_G = 0.2;
const ENG_THR = 0.1;
const WATER_G = 0.06;
const CUE_G = 2.5;
const ROLL_OUT = 0.25;
const CUT = 0.04;
const SPLASH_G = 1.1;
const SLAP_G = 0.3;
const BONK_G = 2.5;
const BONK_TONE = 0.6;
const RUB_G = 1.4;
const RUB_TONE = 0.8;

interface HitParams {
  f: number;
  q?: number;
  g: number;
  att?: number;
  dec: number;
  pan?: number;
  f0?: number;
  f1?: number;
  sw?: number;
  sg?: number;
}

// One firing pulse. The low orders carry the exhaust, the upper ones keep the
// uneven edge of the pressure wave audible through a small phone speaker.
function exhaustWave(ac: AudioContext): PeriodicWave {
  const real = new Float32Array(25);
  const imag = new Float32Array(25);
  for (let h = 1; h < real.length; h++) {
    const amplitude = Math.exp(-h / 9) / Math.sqrt(h);
    const phase = .32 * h + .94 * Math.sin(1.82 * h);
    real[h] = amplitude * Math.cos(phase);
    imag[h] = amplitude * Math.sin(phase);
  }
  return ac.createPeriodicWave(real, imag);
}

// A fixed pair of voices, one per side. More racers never add more audio nodes.
function passVoice(ac: AudioContext, wave: PeriodicWave, out: AudioNode) {
  const engine = ac.createOscillator();
  const gain = ac.createGain();
  const pan = ac.createStereoPanner?.();
  const filter = ac.createBiquadFilter();
  engine.setPeriodicWave(wave);
  gain.gain.value = 0;
  filter.type = 'lowpass';
  filter.Q.value = .4;
  engine.connect(filter).connect(gain);
  if (pan) gain.connect(pan).connect(out);
  else gain.connect(out);
  engine.start();
  return { engine, gain, filter, pan };
}

function passFrame(voice: ReturnType<typeof passVoice>, pl: Ski, other: Ski | null, t: number) {
  if (!other) {
    voice.gain.gain.setTargetAtTime(0, t, .06);
    return;
  }
  const x = other.x - pl.x, y = other.y - pl.y;
  const range = Math.max(1, Math.hypot(x, y));
  const side = (y * Math.cos(pl.h) - x * Math.sin(pl.h)) / range;
  const closing = ((pl.vx - other.vx) * x + (pl.vy - other.vy) * y) / range;
  // Course units are about 7.3 per metre. Project relative velocity on the
  // line of sight so running parallel has no Doppler shift.
  const doppler = 2500 / (2500 - clamp(closing, -450, 450));
  const firing = other.rpm * (CYL[other.craft] || 3) / 120;
  const near = Math.pow(1 - clamp(range / 215, 0, 1), 2);
  voice.engine.frequency.setTargetAtTime(firing * doppler, t, .035);
  voice.filter.frequency.setTargetAtTime(425 + near * 1780, t, .048);
  voice.pan?.pan.setTargetAtTime(.86 * side, t, .035);
  voice.gain.gain.setTargetAtTime(near * (.068 + .179 * other.thr), t, .055);
}

export class RaceAudio {
  private ac: AudioContext | null = null;
  private master: GainNode | null = null;
  private buf: AudioBuffer | null = null;
  private o1: OscillatorNode | null = null;
  private o2: OscillatorNode | null = null;
  private drive: GainNode | null = null;
  private lp: BiquadFilterNode | null = null;
  private eg: GainNode | null = null;
  private wg: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private exhaust: PeriodicWave | null = null;
  private pack: ReturnType<typeof passVoice>[] = [];
  private pump: BiquadFilterNode | null = null;
  private pumpLevel: GainNode | null = null;
  private raceActive = false;
  private prevThr = 0;
  private prevAir = false;
  private prevCruiseAir = false;
  private prevCruiseBoost = false;
  private bovT = 0;
  private djAcc = 0;
  private djStep = 0;
  private lifecycleBound = false;
  public enabled = true;

  public init(): void {
    if (this.ac || !this.enabled) return;
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'ambient';
    } catch {}
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ac = new AC();
      const master = ac.createGain();
      const comp = ac.createDynamicsCompressor();
      master.gain.value = 0.8;
      comp.threshold.value = -18;
      comp.knee.value = 8;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.2;
      master.connect(comp);
      comp.connect(ac.destination);

      const eg = ac.createGain();
      const wg = ac.createGain();
      const ambGain = ac.createGain();
      eg.gain.value = 0;
      wg.gain.value = 0;
      ambGain.gain.value = 0;

      const o1 = ac.createOscillator();
      const o2 = ac.createOscillator();
      const g2 = ac.createGain();
      const drive = ac.createGain();
      const clip = ac.createWaveShaper();
      const lp = ac.createBiquadFilter();
      const pk = ac.createBiquadFilter();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(2 * (i / 511.5 - 1)) / Math.tanh(2);
      o1.type = 'sawtooth';
      o2.type = 'square';
      g2.gain.value = 0.35;
      drive.gain.value = 0.6;
      clip.curve = curve;
      clip.oversample = '2x';
      lp.type = 'lowpass';
      lp.frequency.value = 1000;
      lp.Q.value = 2;
      pk.type = 'peaking';
      pk.frequency.value = 1100;
      pk.Q.value = 0.8;
      pk.gain.value = 6;
      o1.connect(drive);
      o2.connect(g2);
      g2.connect(drive);
      drive.connect(clip);
      clip.connect(lp);
      lp.connect(pk);
      pk.connect(eg);
      eg.connect(master);
      o1.start();
      o2.start();

      const len = ac.sampleRate;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const ns = ac.createBufferSource();
      ns.buffer = buf;
      ns.loop = true;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 0.6;
      ns.connect(bp);
      bp.connect(wg);
      wg.connect(master);
      ns.start();

      // Reuse the water noise for a much lower, resonating pump intake.
      const pump = ac.createBiquadFilter();
      pump.type = 'bandpass';
      pump.Q.value = 1.25;
      const pumpLevel = ac.createGain();
      pumpLevel.gain.value = 0;
      ns.connect(pump).connect(pumpLevel).connect(master);
      this.pump = pump;
      this.pumpLevel = pumpLevel;
      this.exhaust = exhaustWave(ac);
      this.pack = [passVoice(ac, this.exhaust, master), passVoice(ac, this.exhaust, master)];

      // Gentle low-pass ambient surf & marina breeze layer
      const ambSrc = ac.createBufferSource();
      ambSrc.buffer = buf;
      ambSrc.loop = true;
      const ambLp = ac.createBiquadFilter();
      ambLp.type = 'lowpass';
      ambLp.frequency.value = 420;
      ambLp.Q.value = 0.5;
      ambSrc.connect(ambLp);
      ambLp.connect(ambGain);
      ambGain.connect(master);
      ambSrc.start();

      this.ac = ac;
      this.master = master;
      this.buf = buf;
      this.o1 = o1;
      this.o2 = o2;
      this.drive = drive;
      this.lp = lp;
      this.eg = eg;
      this.wg = wg;
      this.ambGain = ambGain;
    } catch {
      this.ac = null;
    }
  }

  public wake(): void {
    if (!this.enabled) return;
    if (!this.ac) this.init();
    if (this.ac && this.ac.state !== 'running') {
      try {
        void this.ac.resume();
      } catch {}
    }
  }

  public attachLifecycle(): void {
    if (this.lifecycleBound) return;
    this.lifecycleBound = true;
    const onVis = () => {
      if (!this.ac || !this.master) return;
      try {
        const t = this.ac.currentTime;
        if (document.hidden) {
          this.quietRace(t);
          this.eg?.gain.setTargetAtTime(0, t, 0.02);
          this.wg?.gain.setTargetAtTime(0, t, 0.02);
          this.ambGain?.gain.setTargetAtTime(0, t, 0.02);
          this.master.gain.setTargetAtTime(0, t, 0.02);
          if (this.ac.state === 'running') void this.ac.suspend();
        } else if (this.enabled) {
          this.master.gain.setTargetAtTime(0.8, t, 0.04);
          if (this.ac.state !== 'running') void this.ac.resume();
        }
      } catch {}
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onVis);
  }

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on && this.ac) {
      try {
        const t = this.ac.currentTime;
        this.quietRace(t);
        this.eg?.gain.setTargetAtTime(0, t, 0.025);
        this.wg?.gain.setTargetAtTime(0, t, 0.025);
        this.ambGain?.gain.setTargetAtTime(0, t, 0.025);
      } catch {}
    } else if (on) {
      this.wake();
    }
  }

  private quietRace(t: number): void {
    if (!this.raceActive) return;
    this.raceActive = false;
    this.pumpLevel?.gain.setTargetAtTime(0, t, CUT);
    for (const voice of this.pack) voice.gain.gain.setTargetAtTime(0, t, CUT);
    this.prevThr = 0;
    this.prevAir = false;
  }

  public frame(pl: Ski, mode: RaceMode, paused: boolean, resReady: boolean, skis?: readonly Ski[]): void {
    if (!this.ac || !this.o1 || !this.o2 || !this.drive || !this.lp || !this.eg || !this.wg || !this.exhaust) return;
    const t = this.ac.currentTime;
    const live = this.enabled && !paused && !document.hidden && (mode === 'race' || mode === 'count' || (mode === 'done' && !resReady));
    this.ambGain?.gain.setTargetAtTime(0, t, CUT);
    if (!live) {
      const release = mode === 'done' && !paused ? ROLL_OUT : CUT;
      this.eg.gain.setTargetAtTime(0, t, release);
      this.wg.gain.setTargetAtTime(0, t, release);
      this.quietRace(t);
      return;
    }

    this.raceActive = true;
    if (this.o1.type !== 'custom') {
      this.o1.setPeriodicWave(this.exhaust);
      this.o2.type = 'triangle';
    }
    const air = pl.air > 0;
    const speed = clamp(pl.v / VMAX, 0, 1);
    const chop = clamp(pl.rough + .5 * pl.wakeR, 0, 1);
    const impact = clamp(pl.soft / .3, 0, 1) * clamp(pl.land / 40, 0, 1);
    const carve = clamp(Math.abs(pl.lean) + Math.abs(pl.slip) / 80, 0, 1);
    const load = air ? 0 : pl.thr * (1 - speed) + .38 * carve + .55 * impact;
    // A four-stroke fires once per cylinder per two crank revolutions. The
    // simulation already raises RPM in air. Let the pump bite on re-entry.
    const flutter = (1 - speed) * .009 * Math.sin(23 * t) + speed * chop * .014 * Math.sin(54 * t);
    const shaft = pl.rpm / 60 * (1 + flutter - .052 * impact);
    this.o1.frequency.setTargetAtTime(shaft * (CYL[pl.craft] || 3) / 2, t, .027);
    this.o2.frequency.setTargetAtTime(shaft, t, .031);
    this.drive.gain.setTargetAtTime(.53 + .56 * pl.thr + .34 * load, t, .04);
    this.lp.frequency.setTargetAtTime(490 + shaft * (air ? 17 : 10) + 440 * pl.thr, t, .045);
    this.eg.gain.setTargetAtTime(.117 + .045 * pl.thr + .039 * load, t, .04);
    this.wg.gain.setTargetAtTime(air ? 0 : speed * (.075 + .082 * chop + .10 * carve), t, air ? .015 : .052);
    this.pump?.frequency.setTargetAtTime(145 + 2.7 * shaft + 135 * chop, t, .04);
    this.pumpLevel?.gain.setTargetAtTime(air ? 0 : .25 * load + speed * (.11 + .105 * chop), t, .03);

    let left: Ski | null = null, right: Ski | null = null;
    let dl = 215 ** 2, dr = dl;
    const c = Math.cos(pl.h), sn = Math.sin(pl.h);
    if (skis) for (const other of skis) {
      if (other === pl || other.me || other.boat) continue;
      const x = other.x - pl.x, y = other.y - pl.y, d = x * x + y * y;
      if (y * c - x * sn < 0) {
        if (d < dl) { left = other; dl = d; }
      } else if (d < dr) { right = other; dr = d; }
    }
    passFrame(this.pack[0], pl, left, t);
    passFrame(this.pack[1], pl, right, t);
    if (t - this.bovT > .55 && ((this.prevThr > .72 && pl.thr < .28 && pl.rpm > 5000) || (!this.prevAir && air && pl.v > 145))) {
      this.bovT = t;
      this.hit({ f: 2450, q: 2.3, g: .20, att: .006, dec: .15 });
    }
    this.prevThr = pl.thr;
    this.prevAir = air;
  }

  public cruiseFrame(speedMps: number, throttle: number, boosting: boolean, inAir: boolean, active: boolean): void {
    if (!this.ac || !this.o1 || !this.o2 || !this.drive || !this.lp || !this.eg || !this.wg) return;
    try {
      const live = active && this.enabled && !document.hidden && this.ac.state === 'running';
      const t = this.ac.currentTime;
      if (this.o1.type === 'custom') {
        this.quietRace(t);
        this.o1.type = 'sawtooth';
        this.o2.type = 'square';
      }
      const spd01 = clamp(speedMps / 35, 0, 1);
      const rpm = 2100 + spd01 * 5600 + (boosting ? 750 : 0);
      const f = (rpm / 60) * 1.5 * (inAir ? AIR_REV : 1);
      this.o1.frequency.setTargetAtTime(f, t, 0.045);
      this.o2.frequency.setTargetAtTime(f * 1.004, t, 0.045);
      this.drive.gain.setTargetAtTime(0.55 + 1.05 * Math.max(throttle, spd01 * 0.65) + (boosting ? 0.35 : 0), t, 0.05);
      this.lp.frequency.setTargetAtTime((580 + rpm * 0.24) * (inAir ? 1.35 : 1), t, 0.05);
      this.eg.gain.setTargetAtTime(live ? ENG_G * 0.85 + ENG_THR * Math.max(throttle, spd01 * 0.5) : 0, t, 0.06);
      this.wg.gain.setTargetAtTime(live && !inAir ? WATER_G * Math.min(1, spd01 * 1.15) : 0, t, inAir ? 0.025 : 0.1);
      this.ambGain?.gain.setTargetAtTime(live ? 0.008 : 0, t, 0.08);
      if (live && t - this.bovT > 0.55 && ((!this.prevCruiseAir && inAir && speedMps > 14) || (this.prevCruiseBoost && !boosting && speedMps > 18))) {
        this.bovT = t;
        this.hit({ f: 2550, q: 4.2, g: 0.2, att: 0.005, dec: 0.095, f0: 1700, f1: 950, sw: 0.075, sg: 0.04 });
      }
      this.prevCruiseAir = inAir;
      this.prevCruiseBoost = boosting;
    } catch {}
  }

  public playSplash(intensity01: number): void {
    if (!this.enabled || !this.ac || this.ac.state !== 'running') return;
    const k = clamp(intensity01, 0.35, 1.35);
    this.hit({
      f: 880,
      q: 0.7,
      g: SPLASH_G * k,
      att: 0.006,
      dec: 0.2 + 0.08 * k,
      f0: 175,
      f1: 68,
      sw: 0.09,
      sg: SLAP_G * Math.min(1, k),
    });
  }

  public worldFrame(
    dt: number,
    loc: 'basin' | 'sandbar' | 'stiltsville' | 'home',
    musicActive: boolean,
    djProximity01: number,
    active: boolean
  ): void {
    if (!this.ac || !this.eg || !this.wg) return;
    try {
      const live = active && this.enabled && !document.hidden && this.ac.state === 'running';
      const t = this.ac.currentTime;
      this.quietRace(t);
      this.eg.gain.setTargetAtTime(0, t, 0.04);
      this.wg.gain.setTargetAtTime(0, t, 0.04);
      const ambLevel = !live ? 0 : loc === 'home' ? 0.008 : loc === 'sandbar' ? 0.022 : 0.017;
      this.ambGain?.gain.setTargetAtTime(ambLevel, t, 0.14);

      const djLevel = live ? clamp(musicActive ? 0.85 : djProximity01, 0, 1) : 0;
      if (djLevel > 0.08) {
        this.djAcc += dt;
        const stepSec = 0.125; // 120 BPM 8th-note groove
        if (this.djAcc >= stepSec) {
          this.djAcc = Math.min(this.djAcc - stepSec, stepSec);
          this.playDjStep(this.djStep, djLevel);
          this.djStep = (this.djStep + 1) % 8;
        }
      } else {
        this.djAcc = 0;
      }
    } catch {}
  }

  private playDjStep(step: number, level: number): void {
    if (!this.ac || !this.master || !this.buf) return;
    try {
      const ac = this.ac;
      const t = ac.currentTime;
      const l = clamp(level, 0.08, 1);
      // Warm four-on-the-floor kick on steps 0, 2, 4, 6
      if (step % 2 === 0) {
        const ko = ac.createOscillator();
        const kg = ac.createGain();
        ko.type = 'sine';
        ko.frequency.setValueAtTime(64, t);
        ko.frequency.exponentialRampToValueAtTime(34, t + 0.09);
        kg.gain.setValueAtTime(0.001, t);
        kg.gain.linearRampToValueAtTime(0.14 * l, t + 0.006);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        ko.connect(kg);
        kg.connect(this.master);
        ko.start(t);
        ko.stop(t + 0.16);
      } else {
        // Soft crisp offbeat hi-hat
        const hs = ac.createBufferSource();
        const hp = ac.createBiquadFilter();
        const hg = ac.createGain();
        hs.buffer = this.buf;
        hs.loop = true;
        hp.type = 'highpass';
        hp.frequency.value = 6400;
        hg.gain.setValueAtTime(0.032 * l, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
        hs.connect(hp);
        hp.connect(hg);
        hg.connect(this.master);
        hs.start(t, Math.random() * 0.8);
        hs.stop(t + 0.045);
      }
      // Lush low-pass F-minor-9 syncopated sunset bassline/stab
      const notes = [87.31, 0, 103.83, 130.81, 0, 174.61, 155.56, 130.81];
      const f = notes[step % notes.length];
      if (f > 0) {
        const bo = ac.createOscillator();
        const lp = ac.createBiquadFilter();
        const bg = ac.createGain();
        bo.type = 'triangle';
        bo.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 480;
        bg.gain.setValueAtTime(0.001, t);
        bg.gain.linearRampToValueAtTime(0.075 * l, t + 0.012);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        bo.connect(lp);
        lp.connect(bg);
        bg.connect(this.master);
        bo.start(t);
        bo.stop(t + 0.21);
      }
    } catch {}
  }

  public uiChime(kind: 'sms' | 'cash' | 'bond' | 'warn' | 'dock' | 'click'): void {
    if (!this.enabled) return;
    this.wake();
    if (!this.ac || !this.master || this.ac.state !== 'running') return;
    const tone = (f: number, delay: number, dur: number, vol: number, type: OscillatorType = 'sine') => {
      try {
        const t = this.ac!.currentTime + delay;
        const o = this.ac!.createOscillator();
        const g = this.ac!.createGain();
        o.type = type;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g);
        g.connect(this.master!);
        o.start(t);
        o.stop(t + dur + 0.02);
      } catch {}
    };
    if (kind === 'sms') {
      tone(784, 0, 0.09, 0.09, 'triangle');
      tone(1046.5, 0.085, 0.13, 0.1, 'triangle');
    } else if (kind === 'cash') {
      tone(880, 0, 0.08, 0.085, 'triangle');
      tone(1108.7, 0.065, 0.09, 0.085, 'triangle');
      tone(1318.5, 0.13, 0.14, 0.09, 'sine');
    } else if (kind === 'bond') {
      tone(523.25, 0, 0.11, 0.075, 'sine');
      tone(783.99, 0.09, 0.15, 0.08, 'sine');
    } else if (kind === 'warn') {
      tone(210, 0, 0.11, 0.085, 'sawtooth');
      tone(165, 0.11, 0.15, 0.085, 'sawtooth');
    } else if (kind === 'dock') {
      tone(659.25, 0, 0.22, 0.09, 'triangle');
      tone(987.77, 0.12, 0.24, 0.075, 'sine');
    } else {
      tone(620, 0, 0.045, 0.04, 'sine');
    }
  }

  public handleEvent(e: RaceEvent): void {
    if (!this.enabled || !this.ac) return;
    if (e.kind === 'blip') this.blip(e.freq, e.dur, e.wave, e.vol);
    else if (e.kind === 'white_flag') {
      this.blip(990, 0.1, 'square', 0.1);
      setTimeout(() => this.blip(990, 0.1, 'square', 0.1), 150);
    } else if (e.kind === 'splash') {
      const k = clamp(e.land / 40, 0.3, 1.5);
      this.hit({
        f: 900,
        q: 0.7,
        g: SPLASH_G * k,
        att: 0.006,
        dec: 0.18 + 0.004 * e.land,
        f0: e.land > 40 ? 190 : 0,
        f1: 70,
        sw: 0.09,
        sg: SLAP_G * Math.min(1, k),
      });
    } else if (e.kind === 'bonk') {
      this.hit({ f: 600, q: 1, g: BONK_G, att: 0.003, dec: 0.14, f0: 240, f1: 150, sw: 0.08, sg: BONK_TONE });
    } else if (e.kind === 'rub') {
      this.hit({
        f: 1500,
        q: 1,
        g: e.again ? RUB_G * 0.5 : RUB_G,
        att: 0.003,
        dec: 0.06,
        pan: e.pan,
        f0: e.again ? 0 : 250,
        f1: 220,
        sw: 0.04,
        sg: RUB_TONE,
      });
    }
  }

  public blip(freq: number, dur: number, type: OscillatorType, vol: number): void {
    if (!this.ac || !this.master || !this.enabled) return;
    try {
      const t = this.ac.currentTime;
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol * CUE_G, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch {}
  }

  private hit(o: HitParams): void {
    if (!this.ac || !this.master || !this.buf || !this.enabled) return;
    try {
      const ac = this.ac;
      const t = ac.currentTime;
      const att = o.att ?? 0.004;
      let out: AudioNode = this.master;
      if (o.pan && ac.createStereoPanner) {
        const p = ac.createStereoPanner();
        p.pan.value = clamp(o.pan, -1, 1);
        p.connect(out);
        out = p;
      }
      if (o.g > 0) {
        const s = ac.createBufferSource();
        const b = ac.createBiquadFilter();
        const g = ac.createGain();
        const end = t + att + o.dec;
        s.buffer = this.buf;
        s.loop = true;
        b.type = 'bandpass';
        b.frequency.value = o.f;
        b.Q.value = o.q ?? 1;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(o.g, t + att);
        g.gain.exponentialRampToValueAtTime(0.001, end);
        s.connect(b);
        b.connect(g);
        g.connect(out);
        s.start(t, Math.random() * 0.9);
        s.stop(end + 0.02);
      }
      if (o.f0 && o.sg && o.sg > 0) {
        const w = ac.createOscillator();
        const g = ac.createGain();
        const sw = o.sw ?? 0.08;
        const end = t + sw + 0.04;
        w.type = 'sine';
        w.frequency.setValueAtTime(o.f0, t);
        w.frequency.exponentialRampToValueAtTime(o.f1 ?? 70, t + sw);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(o.sg, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, end);
        w.connect(g);
        g.connect(out);
        w.start(t);
        w.stop(end + 0.02);
      }
    } catch {}
  }
}
