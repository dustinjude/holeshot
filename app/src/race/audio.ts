// Phone-speaker-tuned WebAudio race engine ported directly from Plate One's shell.js.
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
  private prevThr = 0;
  private prevAir = false;
  private bovT = 0;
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
      eg.gain.value = 0;
      wg.gain.value = 0;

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

      this.ac = ac;
      this.master = master;
      this.buf = buf;
      this.o1 = o1;
      this.o2 = o2;
      this.drive = drive;
      this.lp = lp;
      this.eg = eg;
      this.wg = wg;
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

  public frame(pl: Ski, mode: RaceMode, paused: boolean, resReady: boolean): void {
    if (!this.ac || !this.o1 || !this.o2 || !this.drive || !this.lp || !this.eg || !this.wg) return;
    try {
      const live = this.enabled && !paused && !document.hidden && (mode === 'race' || mode === 'count' || (mode === 'done' && !resReady));
      const roll = !live && mode === 'done' && this.enabled && !document.hidden;
      const t = this.ac.currentTime;
      const air = pl.air > 0;
      const f = (pl.rpm / 60) * ((CYL[pl.craft] || 3) / 2) * (air ? AIR_REV : 1);
      this.o1.frequency.setTargetAtTime(f, t, 0.04);
      this.o2.frequency.setTargetAtTime(f * 1.003, t, 0.04);
      this.drive.gain.setTargetAtTime(0.6 + 1.2 * pl.thr + (air ? 0.5 : 0), t, 0.05);
      this.lp.frequency.setTargetAtTime((600 + pl.rpm * 0.25) * (air ? 1.4 : 1), t, 0.05);
      this.eg.gain.setTargetAtTime(live ? ENG_G + ENG_THR * pl.thr : 0, t, roll ? ROLL_OUT : live ? 0.06 : CUT);
      this.wg.gain.setTargetAtTime(
        live && !air ? WATER_G * Math.min(1, pl.v / VMAX) * (1 + pl.rough) : 0,
        t,
        roll ? ROLL_OUT : air ? 0.02 : 0.1
      );
      if (live && t - this.bovT > 0.55) {
        if ((this.prevThr > 0.72 && pl.thr < 0.28 && pl.rpm > 5000) || (!this.prevAir && air && pl.v > 145)) {
          this.bovT = t;
          this.hit({ f: 2600, q: 4.5, g: 0.22, att: 0.005, dec: 0.095, f0: 1750, f1: 980, sw: 0.075, sg: 0.045 });
        }
      }
      this.prevThr = pl.thr;
      this.prevAir = air;
    } catch {}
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
