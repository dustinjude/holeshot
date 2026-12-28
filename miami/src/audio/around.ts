// Sounds out on the water that are neither his own ski nor the sea: horns, a party on a deck, a pump that screams. Each is heard from where it is, and that may move: further away
// is quieter and duller, it comes from its side, its pitch falls as it goes by, and the towers downtown send it back once. The files are made by tools/sound/make.ts.
import { clamp, ease, rng, smooth } from '../core/types.ts';
import { type Heard, type Noise } from '../game/bay.ts';
import MADE from './made.json' with { type: 'json' };
import { type Desk, type Moment, type Part, type Sound } from './sound.ts';

type File = keyof typeof MADE;
/** How a sound carries. `loud` is its level close by; `half` the distance in metres at which that has halved; `top` the highest pitch that is still there close by,
 *  and `dull` the distance at which half of that is gone; `echo` how much of it the city gives back. */
interface Way { loud: number; half: number; top: number; dull: number; echo: number }
interface Track extends Way { file: File; rate?: number; side?: number; from?: number }
interface Kind {
  /** What it is made of: files that sound together, a little apart (`side`, -1 to 1) or at another speed. */
  of: Track[];
  /** A machine that would otherwise be given the ordinary sound of a boat. */
  motor?: true;
  /** How far his own ski makes way for it, 0 to 1. */
  way?: number;
  /** How often it is given in a row, and how many seconds apart. */
  times?: { every: number; n: number };
}
const KINDS: Record<Heard, Kind> = {
  // These two are how he knows from far off who is there, so they carry further than they would.
  howl: { of: [{ file: 'howl', loud: 1.15, half: 72, top: 9000, dull: 150, echo: .1 }] },
  engine: { of: [{ file: 'engine', loud: .72, half: 70, top: 8000, dull: 130, echo: .08 }], motor: true },
  tender: { of: [{ file: 'tender', loud: .62, half: 22, top: 6500, dull: 90, echo: .05 }], motor: true },
  // Two of them, one turning a little faster: they drift in and out of step for ever.
  diesel: { of: [
    { file: 'diesel', loud: .5, half: 30, top: 5200, dull: 110, echo: .06, side: -.12 },
    { file: 'diesel', loud: .46, half: 30, top: 5200, dull: 110, echo: 0, side: .12, rate: 1.026, from: .7 },
  ], motor: true },
  // The voices are lost long before the music is, and the music loses everything but its thump and its tune.
  party: { of: [{ file: 'music', loud: .46, half: 52, top: 7000, dull: 60, echo: .1 }, { file: 'talk', loud: .8, half: 15, top: 9000, dull: 70, echo: 0, side: .1 }] },
  horn: { of: [{ file: 'horn', loud: 1.3, half: 420, top: 7000, dull: 420, echo: .5 }], way: 1 },
  horn5: { of: [{ file: 'blast', loud: 1.4, half: 420, top: 7000, dull: 420, echo: .35 }], times: { every: 1.32, n: 5 }, way: 1 },
  horn2: { of: [{ file: 'toots', loud: .9, half: 90, top: 8000, dull: 160, echo: .22 }], way: .6 },
  surprise: { of: [{ file: 'surprise', loud: 1.6, half: 60, top: 12000, dull: 150, echo: .3 }], way: .8 },
  cheer: { of: [{ file: 'cheer', loud: 1.3, half: 60, top: 12000, dull: 150, echo: .22 }], way: .5 },
  splash: { of: [{ file: 'splash', loud: .8, half: 16, top: 14000, dull: 80, echo: 0 }] },
  ratchet: { of: [{ file: 'ratchet', loud: .9, half: 10, top: 16000, dull: 60, echo: 0 }] },
  lift: { of: [{ file: 'lift', loud: .55, half: 14, top: 9000, dull: 60, echo: 0 }] },
};
const endless = (n: Heard) => 'ring' in MADE[KINDS[n].of[0].file];
const SING: Track = { file: 'sing', loud: .72, half: 46, top: 9000, dull: 90, echo: .14 };
/** Where the towers stand, and how fast sound gets there and back. */
const CITY = { x: -1430, z: 90 }, SPEED = 343;
/** A sound that is asked for before it is here, or before the phone lets the page sound at all, may be this many seconds late. After that it would only be odd. */
const LATE = 4;

interface Playing {
  src: AudioBufferSourceNode; gain: GainNode; tone: BiquadFilterNode; pan: StereoPannerNode; send: GainNode;
  is: Track; at: number; until: number;                  // when it begins and ends, by the mixer's clock
  fresh: boolean;                                        // nothing about it has been set yet
}
class Out implements Noise {
  readonly name: Heard; readonly at: (() => { x: number; z: number }) | undefined; readonly loud: number;
  on: Playing[] = [];
  waited = 0; begun = -1;                                // how long it has waited to begin, and when it did, by the mixer's clock
  over = false;
  x = 0; z = 0; vx = 0; vz = 0;                          // where it was last, and how fast it goes
  gap = -1; comes = 0;                                   // how far from his ski, and how fast that gets less
  slips = false; until = 0; high = 0;                    // the pump: whether it slips just now, until when, and how far its pitch has gone up
  songs = 0; band = 0;                                   // the party: how often they have still to sing, and when the band goes on
  constructor(name: Heard, at: Out['at'], loud: number) { this.name = name; this.at = at; this.loud = loud; }
  /** What is heard only once is always heard to its end. */
  stop() { if (endless(this.name)) this.over = true; }
}

export class Around implements Part {
  private sound: Sound;
  private base: string;
  private desk: Desk | null = null;
  private files = new Map<File, AudioBuffer | null>();   // null: it is on its way
  private all: Out[] = [];
  private back!: { in: GainNode; late: DelayNode; pan: StereoPannerNode; at: number };
  private r = rng(7);
  private cried = -1e9;                                  // when somebody last yelled surprise
  private asked = false;

  constructor(sound: Sound, base = './') { this.sound = sound; this.base = base; sound.add(this); }

  /** Lets something be heard from out there, or, without a place, right here. Those that go on for ever do so until they are stopped; the others always ring out. */
  play(name: Heard, at?: () => { x: number; z: number }, loud = 1): Noise {
    const o = new Out(name, at, loud);
    this.all.push(o);
    this.fetch(KINDS[name].of.map(t => t.file));
    return o;
  }

  build(desk: Desk) {
    this.desk = desk;
    const { ctx } = desk, make = ctx.createGain(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter();
    const late = ctx.createDelay(2), again = ctx.createGain(), pan = ctx.createStereoPanner();
    // Glass and concrete a good way off: late, dull, thin, and once more, fainter still.
    low.type = 'lowpass'; low.frequency.value = 1500; low.Q.value = .4;
    high.type = 'highpass'; high.frequency.value = 260; high.Q.value = .4;
    late.delayTime.value = .9; again.gain.value = .3;
    make.connect(high).connect(low).connect(late).connect(pan).connect(desk.out);
    late.connect(again).connect(low);
    this.back = { in: make, late, pan, at: .9 };
    this.fetch(['horn']);                                // the first thing in the story
  }
  /** Fetches these, unless they are here or on their way. */
  private fetch(names: File[]) {
    if (!this.desk) return;
    for (const n of names) {
      if (this.files.has(n)) continue;
      this.files.set(n, null);
      fetch(`${this.base}sound/${n}.mp3`)
        .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
        .then(b => this.sound.decode(b))
        .then(b => { if (b) this.files.set(n, b); })
        .catch(() => { setTimeout(() => this.files.delete(n), 8000); });      // it may be asked for again in a while
    }
  }

  /** Once a frame. */
  update({ dt, live }: Moment) {
    const d = this.desk;
    if (!d) return;
    if (!this.asked && d.runs()) { this.asked = true; this.fetch(Object.keys(MADE) as File[]); }
    this.sound.own.length = 0; this.sound.way = 0;
    this.city(dt, d);
    for (const o of this.all) if (o.begun >= 0 || this.begins(o, dt, d)) this.move(o, dt, live, d);
    this.all = this.all.filter(o => !o.over || o.on.length > 0);
  }

  /** Starts it, once its files are here and the phone lets the page sound. */
  private begins(o: Out, dt: number, d: Desk) {
    const { of, times, motor } = KINDS[o.name], p = o.at?.(), t = d.ctx.currentTime;
    if (p) { o.x = p.x; o.z = p.z; if (motor && !o.over) this.sound.own.push(p); }
    if (o.over) return false;
    if (!d.runs() || !of.every(q => this.files.get(q.file))) { o.waited += dt; if (o.waited > LATE && !endless(o.name)) o.over = true; return false; }
    o.begun = t; o.waited = 0;
    for (let i = 0; i < (times?.n ?? 1); i++) for (const q of of) this.start(o, q, t + .01 + i * (times?.every ?? 0), d);
    if (o.name === 'surprise') this.cried = t;
    if (o.name === 'party') { const sung = t - this.cried < 12; o.songs = sung ? 2 : 0; o.until = this.cried + 5.6; o.band = sung ? 1e9 : t; }
    return true;
  }

  /** Follows where it is and what that does to it here. */
  private move(o: Out, dt: number, live: number, d: Desk) {
    const { motor, way } = KINDS[o.name], ended = o.over && endless(o.name), p = ended ? undefined : o.at?.(), t = d.ctx.currentTime, step = Math.max(dt, .008);
    if (p) {
      o.vx = ease(o.vx, clamp((p.x - o.x) / step, -60, 60), 6, dt); o.vz = ease(o.vz, clamp((p.z - o.z) / step, -60, 60), 6, dt);
      o.x = p.x; o.z = p.z;
      if (motor) this.sound.own.push(p);
    }
    // What bends the pitch is how his ski and the sound move, not how the camera does. A jump, when a scene puts somebody somewhere else, is no movement.
    const [far, side, behind] = o.at ? this.sound.where(o.x, o.z) : [0, 0, 0], { self } = this.sound;
    const gap = o.at ? Math.hypot(o.x - self.x, o.z - self.z) : 0, less = (o.gap - gap) / step;
    o.comes = ease(o.comes, o.gap < 0 || Math.abs(less) > 120 ? 0 : clamp(less, -70, 70), 12, dt); o.gap = gap;
    let bend = 1 + o.comes / SPEED, loud = ended ? 0 : live * o.loud, top = 1 - .22 * smooth(0, 1, behind);
    // A machine that is switched off runs down.
    if (ended && o.name !== 'party') bend = .4;
    if (o.name === 'howl') bend *= this.pump(o, t, dt);
    if (o.name === 'engine') {
      // Going round, it turns its stern to him and then its bow: from behind there is more of it and less of its edge, and the propeller digs in.
      const v = Math.hypot(o.vx, o.vz), [x, z] = this.sound.ear(), away = v > 2 ? ((o.x - x) * o.vx + (o.z - z) * o.vz) / (v * Math.max(1, far)) : 0;
      loud *= 1 + .38 * away; top *= 1 - .42 * smooth(-.4, 1, away); bend *= 1 - .012 * away;
    }
    if (o.name === 'party') this.sing(o, t, d);
    const town = smooth(1300, 250, Math.hypot(o.x - CITY.x, o.z - CITY.z));
    for (const s of o.on) {
      const { is } = s, band = is.file === 'music' ? smooth(o.band, o.band + 1.4, t) : 1;
      const set = (a: AudioParam, to: number, lag: number) => { if (s.fresh) a.setValueAtTime(to, t); else a.setTargetAtTime(to, t, lag); };
      const fall = 1 / (1 + (far / is.half) ** 1.35);
      set(s.gain.gain, loud * is.loud * band * fall, ended ? .3 : .05);
      if (way && t >= s.at && t < s.at + MADE[is.file].secs * .8) this.sound.way = Math.max(this.sound.way, way * smooth(.15, .6, fall * o.loud));
      set(s.send.gain, is.echo * (.4 + .6 * town), .2);
      set(s.tone.frequency, clamp(is.top * top / (1 + far / is.dull), 260, 18000), .06);
      set(s.pan.pan, clamp(side + (is.side ?? 0), -1, 1), .05);
      set(s.src.playbackRate, (is.rate ?? 1) * clamp(bend, .4, 1.6), ended ? .45 : .03);
      s.fresh = false;
      if (ended && s.until === Infinity) { s.until = t + 1.8; s.src.stop(s.until); }
    }
    o.on = o.on.filter(s => { if (t < s.until) return true; s.gain.disconnect(); s.pan.disconnect(); s.send.disconnect(); return false; });
    if (!o.on.length) o.over = true;
  }

  private start(o: Out, is: Track, at: number, d: Desk) {
    const { ctx } = d, b = this.files.get(is.file), { secs } = MADE[is.file], ring = 'ring' in MADE[is.file];
    if (!b) return;
    const src = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createStereoPanner(), send = ctx.createGain();
    src.buffer = b; tone.type = 'lowpass'; tone.Q.value = .3; gain.gain.value = 0; send.gain.value = 0;
    src.connect(tone).connect(gain).connect(pan).connect(d.out);
    pan.connect(d.room); gain.connect(send).connect(this.back.in);
    // A ring is played from inside the file, where its end meets its beginning whatever the decoder has put in front.
    if (ring) { src.loop = true; src.loopStart = .11; src.loopEnd = .11 + secs; src.start(at, .11 + (is.from ?? 0) % secs); } else src.start(at);
    o.on.push({ src, gain, tone, pan, send, is, at, until: ring ? Infinity : at + b.duration / ((is.rate ?? 1) * .8), fresh: true });
  }

  /** The worn ring lets go every few seconds: the wheel races, the scream goes up, trembles there and comes down again. */
  private pump(o: Out, t: number, dt: number) {
    if (t > o.until) { o.slips = !o.slips; o.until = t + (o.slips ? .45 + .9 * this.r() : 1.6 + 3.2 * this.r()); }
    o.high = ease(o.high, o.slips ? 1 : 0, o.slips ? 9 : 5, dt);
    return (.94 + .06 * smooth(0, 14, Math.hypot(o.vx, o.vz))) * (1 + .36 * o.high * (1 + .07 * Math.sin(t * 31)));
  }
  /** People who have just yelled surprise sing first, twice, and only then does the band go on. */
  private sing(o: Out, t: number, d: Desk) {
    if (o.over || o.songs < 1 || t < o.until) return;
    if (!this.files.get('sing')) { o.songs = 0; o.band = t; return; }
    this.start(o, SING, t + .02, d);
    o.until = t + MADE.sing.secs + .3;
    if (!--o.songs) o.band = o.until - .3;
  }
  /** The answer of the towers comes from their side, and later the further away he is. */
  private city(dt: number, d: Desk) {
    const [far, side] = this.sound.where(CITY.x, CITY.z), b = this.back, t = d.ctx.currentTime, to = clamp(2 * (far - 90) / SPEED, .45, 1.7);
    // While something sounds it is moved slowly: a delay that changes quickly bends the pitch of what is in it.
    b.at = this.all.length ? b.at + clamp(to - b.at, -.02 * dt, .02 * dt) : to;
    b.late.delayTime.setTargetAtTime(b.at, t, .1); b.pan.pan.setTargetAtTime(side * .8, t, .1);
  }
}
