// Everything you hear, mixed for a phone's small speaker first and for headphones second. His ski and the sea are made here while the game loads. What people say (radio.ts),
// the sounds out on the water (around.ts) and the songs (station.ts) are files, and hang on this mixer as parts of it.
import { clamp, ease, smooth, type Boat, type Craft } from '../core/types.ts';
import { type App } from '../game/app.ts';
import { Engine, makeLoops, type Loops } from './engine.ts';
import { knock, rushNoise, scrape, splash } from './water.ts';

/** How loud each thing may get. A phone speaker plays almost nothing under 300 Hz, so the body of every sound sits above that. */
const LOUD = { engine: .62, idle: .3, rush: .42, jet: .26, wind: .3, slap: .55, land: 1, hit: .9, others: .5, note: .22, night: .035, siren: .2, voice: 1.1, near: 1.4 };

/** What the mixer offers the parts that bring their own sounds. */
export interface Desk {
  ctx: BaseAudioContext;
  /** Among the sounds of the ride: held down with them when it gets loud, and turned down while somebody speaks. */
  out: AudioNode;
  /** Past all that, straight to the end. */
  clean: AudioNode;
  /** What goes in here comes back off a bridge or a wall, when there is one. */
  room: AudioNode;
  /** Whether anything asked for now would be heard. */
  runs(): boolean;
}
/** How things are at this moment. `live` goes down to 0 behind a menu; `speed` is 0 to 1; `talk` while a recording of somebody is playing. */
export interface Moment { dt: number; live: number; speed: number; talk: boolean; chase: boolean }
export interface Part { build(d: Desk): void; update(m: Moment): void }
/** Where somebody who speaks from close by is. Nothing: right behind him, or not known. */
export type From = () => { x: number; z: number } | null | undefined;

interface Layer { gain: GainNode; tone: BiquadFilterNode }
interface Neighbour { of: Craft | Boat | null; engine: Engine; pan: StereoPannerNode; far: BiquadFilterNode; dist: number; quiet: number }

export class Sound {
  on = true;
  ready = false;
  private ctx: BaseAudioContext | null = null;
  private master!: GainNode;
  private bus!: GainNode;
  private ride!: GainNode;
  private room!: GainNode;
  private box!: BiquadFilterNode;
  private me!: Engine;
  private rush!: Layer;
  private jet!: Layer;
  private wind!: Layer;
  private rub!: Layer;
  private chirp!: GainNode;
  private near: Neighbour[] = [];
  private shots: Record<'slap' | 'land' | 'hard' | 'soft', AudioBuffer[]> = { slap: [], land: [], hard: [], soft: [] };
  private last = { slap: 0, lap: 0, look: 0 };
  private horn!: { of: object | null; osc: OscillatorNode; gain: GainNode; pan: StereoPannerNode; far: BiquadFilterNode; at: number; dist: number };
  /** Whoever has a siren on. */
  law: { x: number; z: number }[] = [];
  private echo = 0;
  private turn = 0;
  private voice!: GainNode;
  private beside!: { gain: GainNode; pan: StereoPannerNode };
  private clear!: BiquadFilterNode;
  private speaking: { src: AudioBufferSourceNode; until: number; from: From | null } | null = null;
  private parts: Part[] = [];
  private desk: Desk | null = null;
  private eye: ArrayLike<number> = new Float32Array(16);
  /** How much his own ski makes way just now for something that has to be heard over it, such as a ship's horn: 0 to 1. Set by around.ts, every frame. */
  way = 0;
  /** Where his ski is. */
  readonly self = { x: 0, z: 0 };
  /** Boats that bring a sound of their own (around.ts): they are not given an ordinary engine as well. */
  readonly own: { x: number; z: number }[] = [];
  private clock = { at: -1, still: 0 };

  /** Builds the mixer while the game loads, so that the first tap has nothing to wait for. It stays silent until `open`. */
  prepare() {
    try { if (!this.ctx) this.build(new AudioContext({ latencyHint: 'interactive' })); }
    catch (e) { console.warn('no sound: ' + (e as Error).message); }
  }
  /** Hangs something on the mixer that brings its own sounds. */
  add(p: Part) { this.parts.push(p); if (this.desk) p.build(this.desk); }
  /** Starts the sound. Browsers allow this only from inside a tap. */
  open() {
    if (!this.on) return;                                          // switched off: his own music may go on
    // Without this an iPhone with its side switch on silent plays nothing.
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    try { if (session) session.type = 'playback'; } catch { /* an older phone */ }
    this.prepare();
    void (this.ctx as AudioContext | null)?.resume?.();
  }
  rest() { void (this.ctx as AudioContext | null)?.suspend?.(); }
  /** iPhones stop a page's sound for calls and other apps, and do not always start it again by themselves. */
  wake() { const c = this.ctx as AudioContext | null; if (this.on && c && c.state !== 'running') void c.resume?.(); }
  mute(off: boolean) {
    this.on = !off;
    if (this.ctx) this.master.gain.setTargetAtTime(off ? 0 : 1, this.ctx.currentTime, .05);
    if (off) setTimeout(() => { if (!this.on) this.rest(); }, 300); else this.open();
  }

  /** Builds the whole mixer on any context, so that a test can also render it to a file. */
  build(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const sr = ctx.sampleRate;
    const buffer = (...sides: Float32Array[]) => {
      const b = ctx.createBuffer(sides.length, sides[0].length, sr);
      sides.forEach((x, i) => b.getChannelData(i).set(x));
      return b;
    };
    const gain = (v: number, to?: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const filter = (type: BiquadFilterType, f: number, q: number, to: AudioNode) => {
      const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b;
    };

    // Everything runs into one compressor, which holds the loud moments down instead of letting them crackle.
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -16; squeeze.knee.value = 14; squeeze.ratio.value = 5; squeeze.attack.value = .004; squeeze.release.value = .16;
    // The very end: what would go past full is bent over instead of being cut off, which a small speaker answers with a crackle.
    const end = ctx.createWaveShaper(), bend = new Float32Array(4097);
    for (let i = 0; i < bend.length; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); bend[i] = Math.sign(x) * (a < .8 ? a : .8 + .18 * Math.tanh((a - .8) / .18)); }
    end.curve = bend; end.connect(ctx.destination);
    this.master = gain(this.on ? 1 : 0, gain(.5, end));
    squeeze.connect(this.master);
    // While somebody speaks the ride also makes room just where words are understood.
    this.clear = filter('peaking', 2000, .6, squeeze); this.clear.gain.value = 0;
    this.bus = gain(1, this.clear);
    this.ride = gain(1, this.bus);
    this.voice = gain(LOUD.voice, squeeze);
    const side = ctx.createStereoPanner(); side.connect(squeeze);
    this.beside = { gain: gain(LOUD.near, side), pan: side };

    // What comes back off concrete: a short, dull tail that is only let in under a bridge or beside a wall.
    const tail = Math.round(sr * .9);
    const sides = [71, 72].map(seed => {
      const x = rushNoise(sr, 1.2, seed).subarray(0, tail).slice();
      for (let i = 0; i < tail; i++) x[i] *= Math.exp(-i / sr / .19) * (i < sr * .006 ? 0 : 1);
      return x;
    });
    const conv = ctx.createConvolver();
    conv.buffer = buffer(sides[0], sides[1]);
    conv.connect(gain(1.6, squeeze));
    this.room = gain(0, conv);

    // The player's engine breathes out under water; in the air the pipe is open.
    this.box = filter('lowpass', 2400, .6, this.ride);
    this.box.connect(this.room);
    const loops: Loops = makeLoops(ctx);
    this.me = new Engine(ctx, loops, this.box);

    const noise = buffer(rushNoise(sr, 4, 1), rushNoise(sr, 4, 2));
    const bed = (type: BiquadFilterType, f: number, q: number, rate: number, buf = noise): Layer => {
      const s = ctx.createBufferSource(), g = gain(0, this.ride), tone = filter(type, f, q, g);
      s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(tone); s.start(0, rate);
      return { gain: g, tone };
    };
    this.rush = bed('highpass', 900, .5, 1);
    this.jet = bed('bandpass', 700, .8, .8);
    this.wind = bed('lowpass', 500, .4, .6);
    this.rub = bed('peaking', 640, 1, 1, buffer(scrape(sr, 5)));

    // Night insects, heard only close to gardens and mangroves.
    this.chirp = gain(0, this.bus);
    const cricket = new Float32Array(Math.round(sr * 1.7));
    for (const [at, f] of [[.05, 4300], [.62, 4300], [1.16, 4210], [.33, 3560], [1.4, 3600]]) {
      for (let p = 0; p < 5; p++) for (let i = 0; i < sr * .018; i++) {
        const t = i / sr, k = Math.round((at + p * .034) * sr) + i;
        if (k < cricket.length) cricket[k] += Math.sin(2 * Math.PI * f * t) * Math.sin(Math.PI * t / .018) ** 2 * (f > 4000 ? .8 : .35);
      }
    }
    const c = ctx.createBufferSource(); c.buffer = buffer(cricket); c.loop = true; c.connect(this.chirp); c.start();

    for (let i = 0; i < 5; i++) this.shots.slap.push(buffer(splash(sr, .08 + .07 * i, 100 + i)));
    for (let i = 0; i < 4; i++) this.shots.land.push(buffer(splash(sr, .55 + .15 * i, 200 + i)));
    for (let i = 0; i < 3; i++) { this.shots.hard.push(buffer(knock(sr, .1, 300 + i))); this.shots.soft.push(buffer(knock(sr, .85, 310 + i))); }

    // A siren: one voice, for the nearest of them. It wails from far off and yelps close by.
    {
      const pan = ctx.createStereoPanner(), g = gain(0, pan), far = filter('lowpass', 3000, .5, g), body = filter('bandpass', 1150, .7, far), osc = ctx.createOscillator();
      pan.connect(this.bus); pan.connect(this.room);
      osc.type = 'sawtooth'; osc.frequency.value = 700; osc.connect(body); osc.start();
      this.horn = { of: null, osc, gain: g, pan, far, at: 0, dist: 1e9 };
    }

    // Three voices are shared by whoever is closest: other riders, or boats.
    for (let i = 0; i < 3; i++) {
      const pan = ctx.createStereoPanner(), far = filter('lowpass', 3000, .5, pan);
      pan.connect(this.bus);
      this.near.push({ of: null, engine: new Engine(ctx, loops, far, false), pan, far, dist: 1e9, quiet: 0 });
    }
    this.desk = { ctx, out: this.bus, clean: this.master, room: this.room, runs: () => this.runs() };
    for (const p of this.parts) p.build(this.desk);
    this.ready = true;
  }
  /** Before the first tap, and while another app has the phone's sound, the clock of the mixer stands still: whatever was asked for then would sound all at once later. */
  private runs() { const c = this.ctx; return !!c && !(c instanceof AudioContext && c.state !== 'running'); }

  private shot(list: AudioBuffer[], loud: number, rate = 1, pan = 0, dull = 0) {
    const ctx = this.ctx!;
    if (!this.runs()) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
    this.turn = (this.turn * 5 + 3) % 8191;
    s.buffer = list[this.turn % list.length];
    s.playbackRate.value = rate * (.93 + .14 * ((this.turn * 37) % 101) / 101);
    g.gain.value = loud;
    p.pan.value = clamp(pan, -1, 1);
    let into: AudioNode = g;
    if (dull > .05) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 6000 * (1 - dull) + 500; f.connect(g); into = f; }
    s.connect(into); g.connect(p); p.connect(this.bus); p.connect(this.room);
    s.start();
  }

  /** A short clean note: a buoy passed, a lap finished, a button. */
  note(pitch: number, len = .16, loud = 1, wait = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.on || !this.runs()) return;
    const t = ctx.currentTime + wait, g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(LOUD.note * loud, t + .006);
    g.gain.exponentialRampToValueAtTime(1e-4, t + len);
    for (const [k, v] of [[1, 1], [2, .35], [3.01, .12]]) {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.value = pitch * k; a.gain.value = v; o.connect(a).connect(g); o.start(t); o.stop(t + len + .02);
    }
    g.connect(this.master);
  }

  /** Unpacks a sound file, or gives null if there is no sound here. */
  async decode(b: ArrayBuffer) { return this.ctx ? this.ctx.decodeAudioData(b) : null; }
  /** Somebody speaks: the ride is turned down until they have finished. Null stops whoever is speaking. With `from` it is somebody close by, heard from where they are. */
  speak(b: AudioBuffer | null, from: From | null = null) {
    const ctx = this.ctx;
    if (!ctx || !this.ready) return;
    const t = ctx.currentTime, g = this.bus.gain, c = this.clear.gain;
    try { this.speaking?.src.stop(); } catch { /* it had finished */ }
    this.speaking = null;
    g.cancelScheduledValues(t); c.cancelScheduledValues(t);
    if (!b || !this.on) { g.setTargetAtTime(1, t, .2); c.setTargetAtTime(0, t, .2); return; }
    // The ride steps back first. A recording off the radio begins with a click, one from close by at once with a word.
    const src = ctx.createBufferSource(), wait = from ? .14 : .05, over = t + wait + b.duration;
    src.buffer = b; src.connect(from ? this.beside.gain : this.voice); src.start(t + wait);
    this.speaking = { src, until: over, from };
    if (from) this.side(true);
    g.setTargetAtTime(.38, t, .06); g.setTargetAtTime(1, over, .25);
    c.setTargetAtTime(-5, t, .06); c.setTargetAtTime(0, over, .25);
  }
  /** Turns a voice from close by to the side it comes from. Never all the way: the words have to reach both ears. */
  private side(now = false) {
    const p = this.speaking?.from?.(), t = this.ctx!.currentTime, [far, pan] = p ? this.where(p.x, p.z) : [0, 0], near = smooth(1.5, 5, far);
    this.beside.pan.pan.setTargetAtTime(clamp(pan * .7 * near, -.6, .6), t, now ? .001 : .12);
    this.beside.gain.gain.setTargetAtTime(LOUD.near * (1 - .3 * smooth(6, 40, far)), t, now ? .001 : .12);
  }

  /** Once a frame, before the picture clears what has just been knocked. `quiet` 0 to 1 turns the ride down behind a menu. */
  update(a: App, dt: number, quiet = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.ready) return;
    this.eye = a.stage.cam.matrixWorld.elements;
    this.awake(dt);
    this.self.x = a.me.x; this.self.z = a.me.z;
    const t = ctx.currentTime, m = a.me, v = clamp(Math.hypot(m.vx, m.vz) / 38, 0, 1.2), up = m.air > .06 ? 1 : 0, live = 1 - quiet;
    const go = (p: AudioParam, to: number, lag = .06) => p.setTargetAtTime(to, t, lag);

    // The engine: louder and brighter as it is worked, freed when the hull leaves the water.
    const work = clamp(m.throttle * (up ? .55 : 1), 0, 1);
    this.me.set(m.rpm, work, live * (LOUD.idle + (LOUD.engine - LOUD.idle) * Math.max(work, m.rpm * .75)));
    go(this.box.frequency, up ? 7500 : 1500 + 2600 * m.rpm + 900 * work, up ? .02 : .09);

    // Water along the hull, the jet behind it, a tearing sound when the stern slides, and the air in your ears.
    const slip = clamp(Math.abs(m.slide) / 9, 0, 1), touch = up ? 0 : clamp(.35 + m.wet * .65, 0, 1);
    go(this.rush.gain.gain, live * LOUD.rush * touch * (v ** 1.3 + slip * .55) * clamp(.6 + .4 * m.load, .4, 1.6), .035);
    go(this.rush.tone.frequency, 1100 - 500 * slip - 250 * clamp(m.load - 1, 0, 1), .05);
    go(this.jet.gain.gain, live * LOUD.jet * m.throttle * (up ? .1 : 1) * (1 - .55 * Math.min(1, v)), .04);
    go(this.jet.tone.frequency, 480 + 700 * m.rpm, .06);
    go(this.wind.gain.gain, live * LOUD.wind * Math.min(1.1, v) ** 2 * (up ? 1.35 : 1), .12);
    go(this.wind.tone.frequency, 380 + 620 * v, .12);

    // Knocks. A few at a time, or they turn into noise.
    let rub = 0, played = 0;
    for (const h of a.view.shocks) {
      const mine = h.ski === 0, w = a.view.skis[h.ski]?.craft;
      const [far, pan] = mine || !w ? [0, 0] : this.where(w.x, w.z);
      const loud = live * h.force / (1 + far / 9), away = clamp(far / 120, 0, .9);
      if (loud < .02 || played > 4) continue;
      if (h.kind === 'slap') {
        if (t - this.last.slap < .06) continue;
        this.last.slap = t;
        this.shot(this.shots.slap, LOUD.slap * loud ** .8, 1.15 - .3 * h.force, pan, away);
      } else if (h.kind === 'land' || h.kind === 'stuff') {
        this.shot(this.shots.land, LOUD.land * loud ** .75, 1.2 - .35 * h.force, pan, away);
      } else if (h.kind === 'beach') rub = Math.max(rub, .8 * loud);
      else {
        const soft = h.kind === 'buoy' || h.kind === 'ski';
        this.shot(soft ? this.shots.soft : this.shots.hard, LOUD.hit * loud ** .7, 1.15 - .3 * h.force, pan, away);
        rub = Math.max(rub, h.kind === 'buoy' ? 0 : .4 * loud);
      }
      played++;
    }
    go(this.rub.gain.gain, rub, rub ? .01 : .12);

    // Drifting, the water laps at the hull.
    if (v < .1 && t - this.last.lap > .5 + ((this.turn * 13) % 17) / 14) { this.last.lap = t; this.shot(this.shots.slap, live * .09, .8, ((this.turn % 9) - 4) / 9, .45); }

    const talk = !!this.speaking && t < this.speaking.until;
    if (this.speaking?.from) this.side();
    for (const p of this.parts) p.update({ dt, live, speed: Math.min(1, v), talk, chase: this.law.length > 0 });
    go(this.ride.gain, 1 - .5 * this.way, this.way > .05 ? .07 : .35);
    this.others(a, dt, live);
    this.siren(dt, live);
    if (t - this.last.look > .2) { this.last.look = t; this.place(a, live); }
    go(this.room.gain, this.echo * live, .12);
  }

  /** A phone that comes back from a call sometimes says that the sound runs while its clock stands still. It is stopped and started again, every few seconds, until it moves. */
  private awake(dt: number) {
    const c = this.ctx!, k = this.clock;
    if (!(c instanceof AudioContext) || c.state !== 'running' || c.currentTime !== k.at) { k.at = c.currentTime; k.still = 0; return; }
    k.still += dt;
    if (k.still < 1.2 || !this.on) return;
    k.still = -2;
    void c.suspend().then(() => { if (this.on && !document.hidden) return c.resume(); }).catch(() => { /* the next tap tries again */ });
  }

  /** How far something is from the ear, on which side (-1 left, 1 right), and whether it is ahead (-1) or behind (1). */
  where(x: number, z: number): [number, number, number] {
    const e = this.eye, dx = x - e[12], dz = z - e[14], d = Math.hypot(dx, dz) || 1;
    return [d, clamp((dx * e[0] + dz * e[2]) / d * .85, -1, 1), (dx * e[8] + dz * e[10]) / d];
  }
  /** Where the ear is. */
  ear(): [number, number] { return [this.eye[12], this.eye[14]]; }

  private others(a: App, dt: number, live: number) {
    const all: { c: Craft | Boat; d: number }[] = [];
    for (const s of a.view.skis) if (!s.me && !s.ghost) all.push({ c: s.craft, d: this.where(s.craft.x, s.craft.z)[0] });
    for (const b of a.view.boats) {
      if (Math.abs(b.speed) < .5 || this.own.some(o => Math.hypot(o.x - b.x, o.z - b.z) < 3)) continue;
      const d = this.where(b.x, b.z)[0] - b.len * .4; if (d < 160) all.push({ c: b, d: d * 1.4 });
    }
    all.sort((p, q) => p.d - q.d);
    const want = all.slice(0, this.near.length).filter(o => o.d < 170).map(o => o.c);
    for (const n of this.near) {
      if (n.of && !want.includes(n.of)) { n.quiet += dt; if (n.quiet > .3) n.of = null; } else n.quiet = 0;
      if (!n.of) { n.of = want.find(c => !this.near.some(o => o.of === c)) ?? null; n.dist = 1e9; n.quiet = 0; }
      if (!n.of || n.quiet > 0) { n.engine.set(.1, 0, 0); continue; }
      const c = n.of, [d, pan] = this.where(c.x, c.z), closing = n.dist > 1e8 ? 0 : (n.dist - d) / Math.max(dt, 1 / 120);
      n.dist = d;
      const boat = 'len' in c, bend = clamp(1 + closing / 340, .88, 1.14);
      const rpm = boat ? clamp(.03 + Math.abs(c.speed) / 60, 0, .4) : c.rpm, work = boat ? .5 : c.throttle;
      const size = boat ? clamp(c.len / 11, .7, 2.2) : 1, loud = live * LOUD.others * (boat ? .55 : 1) * (.4 + .6 * work) / (1 + (d / (9 * size)) ** 1.25);
      n.engine.set(rpm, work, loud * smooth(170, 120, d), bend * (boat ? .8 : 1));
      n.pan.pan.setTargetAtTime(pan, this.ctx!.currentTime, .05);
      n.far.frequency.setTargetAtTime((boat ? 900 : 4200) / (1 + d / 45), this.ctx!.currentTime, .08);
    }
  }

  private siren(dt: number, live: number) {
    const h = this.horn, t = this.ctx!.currentTime;
    let d = 1e9, pan = 0, of: object | null = null;
    for (const q of this.law) { const [far, side] = this.where(q.x, q.z); if (far < d) { d = far; pan = side; of = q; } }
    if (!of) { h.of = null; h.gain.gain.setTargetAtTime(0, t, .25); return; }
    const closing = h.of === of ? (h.dist - d) / Math.max(dt, 1 / 120) : 0;
    h.of = of; h.dist = d;
    h.at += dt * (d < 40 ? 2.7 : .3);                              // sweeps a second
    h.osc.frequency.setTargetAtTime((640 + 760 * (.5 - .5 * Math.cos(2 * Math.PI * h.at))) * clamp(1 + closing / 340, .85, 1.18), t, .02);
    h.gain.gain.setTargetAtTime(live * LOUD.siren / (1 + (d / 34) ** 1.15), t, .08);
    h.pan.pan.setTargetAtTime(pan * .9, t, .05);
    h.far.frequency.setTargetAtTime(700 + 5200 / (1 + d / 60), t, .1);
  }

  /** What the surroundings do to the sound: bridges and walls send it back, gardens sing at night. */
  private place(a: App, live: number) {
    const { x, z } = a.me, w = a.world;
    let under = 0;
    for (const b of w.built.bridges) {
      for (let i = 1; i < b.p.length; i++) {
        const [x0, z0] = b.p[i - 1], [x1, z1] = b.p[i], dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz || 1;
        const k = clamp(((x - x0) * dx + (z - z0) * dz) / l, 0, 1), d = Math.hypot(x - x0 - dx * k, z - z0 - dz * k);
        if (d < b.w / 2 + 6) under = Math.max(under, smooth(b.w / 2 + 6, b.w / 2 - 2, d) * clamp(12 / Math.max(4, b.h), .4, 1));
      }
      if (under > .9) break;
    }
    const wall = smooth(26, 4, w.dist(x, z));
    this.echo = ease(this.echo, .5 * under + .1 * wall, 9, .2);
    const garden = a.view.hour.night > .3 ? smooth(90, 15, w.dist(x, z)) : 0;
    this.chirp.gain.setTargetAtTime(garden * live * LOUD.night * clamp(1.2 - a.me.speed / 20, .2, 1), this.ctx!.currentTime, .5);
  }
}
