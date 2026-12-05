// Procedural GTA Coastal WebAudio Engine: surf, supercharger engine + BOV chirp, splash, siren & Vice radio

export class CoastalAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private surfGain: GainNode | null = null;
  private engOsc: OscillatorNode | null = null;
  private engSub: OscillatorNode | null = null;
  private engGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private radioGain: GainNode | null = null;
  private radioStep = 0;
  private radioTimer = 0;
  private lastThrottle = 0;
  private stepTimer = 0;
  public radioOn = true;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.36;
      master.connect(ctx.destination);

      // Ocean surf pink noise
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        ch[i] = (b0 + b1 + b2 + w * 0.02) * 0.55;
      }
      const surf = ctx.createBufferSource();
      surf.buffer = buf;
      surf.loop = true;
      const surfFlt = ctx.createBiquadFilter();
      surfFlt.type = "lowpass";
      surfFlt.frequency.value = 460;
      const surfGain = ctx.createGain();
      surfGain.gain.value = 0.06;
      surf.connect(surfFlt).connect(surfGain).connect(master);
      surf.start();

      // Jet ski supercharged engine + turbine whine
      const engOsc = ctx.createOscillator();
      engOsc.type = "sawtooth";
      engOsc.frequency.value = 72;
      const engSub = ctx.createOscillator();
      engSub.type = "triangle";
      engSub.frequency.value = 144;
      const engFlt = ctx.createBiquadFilter();
      engFlt.type = "lowpass";
      engFlt.frequency.value = 520;
      const engGain = ctx.createGain();
      engGain.gain.value = 0.0001;
      engOsc.connect(engFlt);
      engSub.connect(engFlt);
      engFlt.connect(engGain).connect(master);
      engOsc.start();
      engSub.start();

      // Marine Patrol siren
      const sirenOsc = ctx.createOscillator();
      sirenOsc.type = "triangle";
      sirenOsc.frequency.value = 660;
      const sirenGain = ctx.createGain();
      sirenGain.gain.value = 0.0001;
      sirenOsc.connect(sirenGain).connect(master);
      sirenOsc.start();

      // Radio bus
      const radioGain = ctx.createGain();
      radioGain.gain.value = 0.06;
      radioGain.connect(master);

      this.ctx = ctx;
      this.master = master;
      this.surfGain = surfGain;
      this.engOsc = engOsc;
      this.engSub = engSub;
      this.engGain = engGain;
      this.sirenOsc = sirenOsc;
      this.sirenGain = sirenGain;
      this.radioGain = radioGain;
    } catch {
      // Ignore WebAudio failures on locked browsers
    }
  }

  setSuspended(paused: boolean) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    if (paused) {
      this.master.gain.setTargetAtTime(0.0001, t, 0.04);
      if (this.ctx.state === "running") this.ctx.suspend().catch(() => {});
    } else {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      this.master.gain.setTargetAtTime(0.36, t, 0.06);
    }
  }

  update(
    dt: number,
    riding: boolean,
    speedRatio: number,
    throttle: number,
    boosting: boolean,
    walking: boolean,
    running: boolean,
    chaseActive: boolean,
    timeSec: number,
    stormy = false
  ) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;

    // Surf & storm wind swells louder out in the bay or during Tropical Squall
    const baseSurf = riding ? 0.095 : 0.052;
    this.surfGain?.gain.setTargetAtTime(stormy ? baseSurf * 1.95 : baseSurf, now, 0.2);

    // Supercharged engine + BOV chirp on sudden throttle lift
    if (riding && this.engOsc && this.engSub && this.engGain) {
      if (this.lastThrottle > 0.65 && throttle < 0.2 && speedRatio > 0.45) {
        this.bovChirp();
      }
      this.lastThrottle = throttle;
      const baseF = 58 + speedRatio * 145 + (boosting ? 38 : 0);
      this.engOsc.frequency.setTargetAtTime(baseF, now, 0.05);
      this.engSub.frequency.setTargetAtTime(baseF * 2.02, now, 0.05);
      const vol = 0.045 + throttle * 0.075 + (boosting ? 0.04 : 0);
      this.engGain.gain.setTargetAtTime(vol, now, 0.06);
    } else if (this.engGain) {
      this.lastThrottle = 0;
      this.engGain.gain.setTargetAtTime(0.0001, now, 0.12);
    }

    // Footsteps on pier planks
    if (!riding && walking) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = running ? 0.28 : 0.44;
        this.sfx("step");
      }
    }

    // Marine Patrol siren during active chase
    if (this.sirenOsc && this.sirenGain) {
      if (chaseActive) {
        const wail = 620 + Math.sin(timeSec * 5.2) * 210;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
        this.sirenGain.gain.setTargetAtTime(0.032, now, 0.12);
      } else {
        this.sirenGain.gain.setTargetAtTime(0.0001, now, 0.18);
      }
    }

    // Chill Vice Synthwave Bassline Radio
    if (this.radioOn && this.radioGain) {
      this.radioTimer -= dt;
      if (this.radioTimer <= 0) {
        this.radioTimer = 0.26;
        const seq = [110, 110, 130.81, 146.83, 98, 98, 123.47, 130.81];
        const freq = seq[this.radioStep % seq.length];
        this.radioStep++;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const f = ctx.createBiquadFilter();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(freq, now);
        f.type = "lowpass";
        f.frequency.setValueAtTime(520, now);
        f.frequency.exponentialRampToValueAtTime(160, now + 0.22);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        o.connect(f).connect(g).connect(this.radioGain);
        o.start(now);
        o.stop(now + 0.24);
      }
    }
  }

  bovChirp() {
    const ctx = this.ctx, m = this.master;
    if (!ctx || !m || ctx.state !== "running") return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      const s = t + i * 0.042;
      o.frequency.setValueAtTime(1950 - i * 240, s);
      o.frequency.exponentialRampToValueAtTime(860 - i * 110, s + 0.038);
      g.gain.setValueAtTime(0.045, s);
      g.gain.exponentialRampToValueAtTime(0.0008, s + 0.04);
      o.connect(g).connect(m);
      o.start(s);
      o.stop(s + 0.045);
    }
  }

  sfx(kind: "step" | "cash" | "boost" | "splash" | "alert" | "beep" | "go" | "ui" | "thunder") {
    const ctx = this.ctx, m = this.master;
    if (!ctx || !m || ctx.state !== "running") return;
    const t = ctx.currentTime;
    if (kind === "thunder") {
      const len = Math.floor(ctx.sampleRate * 1.4);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.42));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(140, t);
      flt.frequency.exponentialRampToValueAtTime(42, t + 1.3);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.35);
      src.connect(flt).connect(g).connect(m);
      src.start(t);
      return;
    }
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (kind === "step") {
      o.type = "triangle";
      o.frequency.setValueAtTime(115 + Math.random() * 25, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.045);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      o.connect(g).connect(m); o.start(t); o.stop(t + 0.055);
    } else if (kind === "cash") {
      o.type = "sine";
      o.frequency.setValueAtTime(587.3, t);
      o.frequency.setValueAtTime(880, t + 0.08);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g).connect(m); o.start(t); o.stop(t + 0.29);
    } else if (kind === "boost") {
      o.type = "sawtooth";
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(640, t + 0.22);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(m); o.start(t); o.stop(t + 0.26);
    } else if (kind === "splash") {
      o.type = "triangle";
      o.frequency.setValueAtTime(280, t);
      o.frequency.exponentialRampToValueAtTime(65, t + 0.16);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g).connect(m); o.start(t); o.stop(t + 0.19);
    } else if (kind === "alert") {
      o.type = "square";
      o.frequency.setValueAtTime(440, t);
      o.frequency.setValueAtTime(330, t + 0.11);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(m); o.start(t); o.stop(t + 0.26);
    } else if (kind === "beep" || kind === "go") {
      o.type = "sine";
      o.frequency.setValueAtTime(kind === "go" ? 880 : 520, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (kind === "go" ? 0.34 : 0.16));
      o.connect(g).connect(m); o.start(t); o.stop(t + 0.36);
    } else {
      o.type = "sine";
      o.frequency.setValueAtTime(660, t);
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      o.connect(g).connect(m); o.start(t); o.stop(t + 0.09);
    }
  }
}
