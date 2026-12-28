// The radio on his ski: songs made for this game (public/song/, packed by tools/song/pack.py), one after another with some quiet in between, out of a small speaker.
// It steps back at once when somebody speaks and comes back slowly. In a chase and on the start line it is silent, unless the story has asked for a song.
//
// A song is not part of the first download. It is fetched while he rides, and what has arrived is unpacked a few seconds at a time, away from the main thread: so it plays
// long before it is all here, and the picture never waits for it. It runs on the mixer's own clock: when the phone stops the sound and starts it again, the song goes on
// where it was, and only once. An audio element would be simpler, but on an iPhone it is a second player beside the mixer, which needs a tap of its own and may stay silent,
// or go on by itself, after a call.
import { rng } from '../core/types.ts';
import { type Desk, type Moment, type Part, type Sound } from './sound.ts';

export interface Song { key: string; title: string; secs: number; hook: number }

/** Its level when he drifts and flat out: as in a car, it is turned up with speed. */
const LOUD = { slow: .55, fast: .95, menu: .5, talk: .2 };
/** Seconds: the first piece is short, so that it begins soon; the next is unpacked when so much is left; two pieces are faded into each other. */
const PIECE = { first: 3, long: 8, left: 5, seam: .012 };
/** Seconds that have to be here before a song begins on a slow line, and before it goes on after it has run dry: one longer wait is better than a song in shreds. */
const SLOW = { begin: 20, on: 12 };
/** Frames of a song that are unpacked before and after a piece: a decoder needs a run-up, and the overlap shows where the piece belongs. */
const RUN = 6, OVER = 2;
/** Seconds of quiet: before the first song he has not asked for, between songs, and after a chase. */
const QUIET = { first: 40, least: 22, more: 28, after: 3.5 };

/** A song on its way here. It comes as a row of frames, each a fortieth of a second, and is cut only between two of them. */
export class Tape {
  at: number[] = [];                                     // where each frame that has arrived begins
  whole = false; failed = false;
  born = 0;                                              // when it was asked for, by the mixer's clock
  rate = 48000; per = 1152;                              // samples a second, and in a frame
  private data = new Uint8Array(0); private have = 0; private look = 0;

  constructor(url: string) { void this.fetch(url); }
  private async fetch(url: string) {
    try {
      const r = await fetch(url), read = r.body?.getReader();
      if (!r.ok) throw new Error(String(r.status));
      this.data = new Uint8Array(Number(r.headers.get('content-length')) || 1 << 21);
      if (read) for (let q = await read.read(); !q.done; q = await read.read()) this.add(q.value);
      else this.add(new Uint8Array(await r.arrayBuffer()));
      this.whole = this.at.length > 0; this.failed = !this.whole;
    } catch { this.failed = true; }
  }
  add(b: Uint8Array) {
    if (this.have + b.length > this.data.length) { const d = new Uint8Array((this.have + b.length) * 1.5); d.set(this.data.subarray(0, this.have)); this.data = d; }
    this.data.set(b, this.have); this.have += b.length;
    const d = this.data;
    while (this.look + 4 <= this.have) {
      const i = this.look, ver = d[i + 1] >> 3 & 3, kbit = d[i + 2] >> 4, rate = d[i + 2] >> 2 & 3;
      // Eleven ones begin a frame of layer three. Anything else, such as a title, is stepped over.
      if (d[i] !== 255 || d[i + 1] >> 5 !== 7 || (d[i + 1] >> 1 & 3) !== 1 || ver === 1 || !kbit || kbit > 14 || rate > 2) { this.look++; continue; }
      const one = ver === 3, k = (one ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[kbit];
      this.rate = [44100, 48000, 32000][rate] / (one ? 1 : ver === 2 ? 2 : 4); this.per = one ? 1152 : 576;
      const long = Math.floor(this.per / 8 * k * 1000 / this.rate) + (d[i + 2] >> 1 & 1);
      if (i + long > this.have) break;
      this.at.push(i); this.look += long;
    }
  }
  /** The frames from `a` up to `b`, as a small file of its own. */
  part(a: number, b: number) { return this.data.slice(this.at[a], b < this.at.length ? this.at[b] : this.look).buffer as ArrayBuffer; }
  /** Seconds in so many frames. */
  secs(frames: number) { return frames * this.per / this.rate; }
}

/** Decoders differ in how much silence they put in front, and some leave out what they cannot make sense of. So a piece is laid where it says the same as the end of the one
 *  before it. Gives how many samples later than expected `end` is found in `x`, or null if it is not there. `guess` is what it was the last time, and nearly always right. */
export function fit(end: Float32Array, x: Float32Array, at: number, guess = 0): number | null {
  const n = end.length, same = (o: number, step: number) => {
    let a = 0, b = 1e-9, c = 1e-9;
    if (o < 0 || o + n > x.length) return -1;
    for (let i = 0; i < n; i += step) { const p = end[i], q = x[o + i]; a += p * q; b += p * p; c += q * q; }
    return a / Math.sqrt(b * c);
  };
  for (const g of [guess, 0]) if (same(at + g, 1) > .97) return g;
  // No decoder is known to be further out than this, and looking through the whole piece would hold up the picture.
  let best = .5, where = 0, found = false;
  for (let o = Math.max(0, at - 3600), to = Math.min(x.length - n, at + 3000); o <= to; o += 2) { const v = same(o, 3); if (v > best) { best = v; where = o; found = true; } }
  if (!found) return null;
  for (const o of [where - 1, where + 1]) if (same(o, 1) > same(where, 1)) where = o;
  return where - at;
}

interface Playing {
  song: Song; tape: Tape; told: boolean;
  first: number; next: number;                           // the frame it began with, and the next to be unpacked
  zero: number;                                          // when its very beginning was, or would have been, by the mixer's clock
  out: GainNode; busy: boolean; over: boolean; bad: number;
  dry: boolean;                                          // it has run out of song before the rest was here
  end: Float32Array | null; off: number;                 // how the last piece went on, and how far it lay from where it was expected
}

export class Station implements Part {
  /** Switched on in the menu. */
  on = true;
  /** Set by the page: whether everything waits on the start line just now. */
  held: () => boolean = () => false;
  /** Set by the page: whether the story is telling something. Then only the story chooses a song; one that is playing goes on. */
  waits: () => boolean = () => false;
  private sound: Sound;
  private base: string;
  private desk: Desk | null = null;
  private volume!: GainNode;
  private songs: Song[] | null = null;
  private tapes = new Map<string, Tape>();
  private now: Playing | null = null;
  private asked: string | null = null;                   // what the story wants to hear, until it is found
  private next: Song | null = null;
  private last = '';
  private wait = QUIET.first;
  private back = false;                                  // it comes back after a silence, and so with the best part of a song
  private shut = 0; private spoke = -1e9; private was = true;
  private r = rng(Date.now());

  constructor(sound: Sound, base = './') { this.sound = sound; this.base = base; sound.add(this); }

  /** What is playing, for tests. */
  get playing() { return this.now ? { key: this.now.song.key, at: this.now.zero < 0 ? 0 : this.desk!.ctx.currentTime - this.now.zero } : null; }

  /** Plays this song from its beginning; '' lets the radio choose. */
  play(key: string) { if (this.on) this.asked = key.replace(/^\d+-/, ''); }

  /** A good waterproof speaker between the handlebars: no deep bass, a small box that rings a little, soft at the top, and hardly any width. */
  build(desk: Desk) {
    this.desk = desk;
    const { ctx } = desk, level = (v: number) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const filter = (type: BiquadFilterType, f: number, q: number, gain: number, to: AudioNode) => {
      const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; b.connect(to); return b;
    };
    const top = filter('lowpass', 11000, .6, 0, desk.clean), clear = filter('peaking', 2400, .7, 4, top);
    const box = filter('peaking', 210, .9, -2, clear), low = filter('highpass', 130, .75, 0, box);
    top.connect(level(.5)).connect(desk.room);
    // Left and right are mixed most of the way into each other.
    const join = ctx.createChannelMerger(2), split = ctx.createChannelSplitter(2);
    for (const [from, to, k] of [[0, 0, .72], [1, 0, .28], [0, 1, .28], [1, 1, .72]]) { const g = level(k); split.connect(g, from); g.connect(join, 0, to); }
    this.volume = level(0); this.volume.channelCount = 2; this.volume.channelCountMode = 'explicit';
    this.volume.connect(split); join.connect(low);
  }

  update({ dt, live, speed, talk, chase }: Moment) {
    const d = this.desk;
    if (!d || !d.runs()) return;
    if (!this.songs) { this.list(); return; }
    const t = d.ctx.currentTime, held = this.held();
    if (this.on && !this.was) { this.wait = 0; this.shut = 0; }
    this.was = this.on;

    // The story's word comes first, even in a chase.
    if (this.asked !== null) { const k = this.asked, s = this.songs.find(q => q.key === k) ?? this.choose(); this.asked = null; if (s) this.begin(s, true, 0); }
    const p = this.now, silent = !this.on || held || (chase && !p?.told);
    this.shut = silent ? this.shut + dt : 0;
    if (p) {
      this.feed(p, t);
      if (this.shut > 9) { this.end(p, .1); this.back = this.on; this.wait = QUIET.after; }
    } else if (!silent && this.songs.length) {
      const waits = this.waits();
      if (live > .9 && !waits) this.wait -= dt;
      this.next ??= this.choose();
      if (this.wait < 15 && this.next) this.tape(this.next);
      if (this.wait <= 0 && !waits && this.next) { this.begin(this.next, false, this.back ? this.next.hook : 0); this.back = false; }
    }

    // Quick to step back, slow to return. For a horn it makes room as his own ski does.
    if (talk) this.spoke = t;
    const talked = t - this.spoke < 1.1, ride = LOUD.slow + (LOUD.fast - LOUD.slow) * speed, menu = LOUD.menu + (1 - LOUD.menu) * live;
    const to = silent ? 0 : ride * menu * (talked ? LOUD.talk : 1) * (1 - .6 * this.sound.way);
    this.volume.gain.setTargetAtTime(to, t, silent ? .18 : talked ? .045 : this.sound.way > .05 ? .09 : .7);
  }

  /** Which songs there are. */
  private list() {
    if (this.songs || this.wait > 1e8) return;
    const wait = this.wait; this.wait = 1e9;
    fetch(`${this.base}song/songs.json`)
      .then(r => r.ok ? r.json() : [])
      .then(l => { this.songs = l as Song[]; })
      .catch(() => { this.songs = []; })
      .finally(() => { this.wait = wait; });
  }
  /** Any but the last one. */
  private choose(): Song | null { const l = this.songs!.filter(s => s.key !== this.last), all = l.length ? l : this.songs!; return all[Math.floor(this.r() * all.length)] ?? null; }
  /** Begins to fetch it. The last three stay here. */
  private tape(s: Song) {
    let t = this.tapes.get(s.key);
    if (t && !t.failed) return t;
    this.tapes.delete(s.key);
    if (this.tapes.size > 2) for (const k of this.tapes.keys()) if (k !== this.now?.song.key) { this.tapes.delete(k); break; }
    this.tapes.set(s.key, t = new Tape(`${this.base}song/${s.key}.mp3`));
    t.born = this.desk!.ctx.currentTime;
    return t;
  }

  private begin(song: Song, told: boolean, from: number) {
    if (this.now) this.end(this.now, .25);
    const out = this.desk!.ctx.createGain(), tape = this.tape(song), first = Math.floor(from * tape.rate / tape.per);
    out.connect(this.volume);
    this.now = { song, tape, told, first, next: first, zero: -1, out, busy: false, over: false, bad: 0, dry: false, end: null, off: 0 };
    this.last = song.key; this.next = null;
  }
  private end(p: Playing, fade: number) {
    const t = this.desk!.ctx.currentTime;
    p.over = true; p.out.gain.setTargetAtTime(0, t, fade); setTimeout(() => p.out.disconnect(), fade * 6000 + 200);
    if (this.now === p) { this.now = null; this.wait = QUIET.least + QUIET.more * this.r(); }
  }

  /** Keeps a few seconds of the song ready. */
  private feed(p: Playing, t: number) {
    const { tape } = p, here = tape.at.length, ends = p.zero < 0 ? -1 : p.zero + tape.secs(p.next), frames = (secs: number) => Math.ceil(secs * tape.rate / tape.per);
    // The line broke: what has arrived is played, and faded out before it breaks off.
    if (p.bad > 2 || (tape.failed && here - p.next < 60 && ends - t < 3)) { this.end(p, .6); this.wait = 20; return; }
    if (tape.whole && p.next >= here) { if (t > ends + .3) this.end(p, .05); return; }
    if (p.busy || (ends >= 0 && ends - t > PIECE.left)) return;
    if (ends >= 0 && t > ends) p.dry = true;
    const want = frames(p.zero < 0 ? PIECE.first : PIECE.long), left = here - p.next - (tape.whole ? 0 : OVER);
    // While it is still arriving, a piece may be shorter, but not so short that there is one after the other.
    if (left < (tape.whole ? 1 : p.dry ? frames(SLOW.on) : Math.min(want, 90))) return;
    // It has to come in faster than it is played, or there must be a good deal of it.
    if (p.zero < 0 && !tape.whole && left < frames(SLOW.begin) && tape.secs(here) < 1.3 * (t - tape.born)) return;
    // A last piece of a second or less is taken along with the one before it.
    const n = tape.whole && left < want + 60 ? left : Math.min(want, left), run = Math.min(p.next, RUN), a = p.next;
    p.busy = true;
    this.sound.decode(tape.part(a - run, Math.min(a + n + OVER, here)))
      .then(b => { if (b && !p.over) this.lay(p, b, a, n, run); })
      .catch(() => { p.bad++; })
      .finally(() => { p.busy = false; });
  }
  /** Puts a piece on, exactly where the one before it ends. */
  private lay(p: Playing, b: AudioBuffer, a: number, n: number, run: number) {
    const { tape } = p, { ctx } = this.desk!, x = b.getChannelData(0), last = tape.whole && a + n >= tape.at.length;
    const per = tape.per * b.sampleRate / tape.rate, from = Math.round(run * per);
    if (p.end) p.off = fit(p.end, x, from, p.off) ?? p.off;
    const start = Math.max(0, from + p.off), t = ctx.currentTime, src = ctx.createBufferSource(), g = ctx.createGain();
    if (p.zero < 0) p.zero = t + .05 - tape.secs(a);
    let at = p.zero + tape.secs(a);
    const soft = p.dry ? .5 : PIECE.seam;
    // The line was too slow: the song has waited for it, and comes back gently.
    if (at < t + .02) { p.zero += t + .05 - at; at = t + .05; }
    p.dry = false;
    const long = last ? b.duration - start / b.sampleRate : tape.secs(n);
    src.buffer = b; src.connect(g).connect(p.out);
    // Shut from the first: otherwise it stands open until the time below comes, which may be a sample late, and one sample is a click.
    g.gain.value = 0; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + soft);
    if (!last) { g.gain.setValueAtTime(1, at + long); g.gain.linearRampToValueAtTime(0, at + long + PIECE.seam); }
    src.start(at, start / b.sampleRate, long + (last ? 0 : PIECE.seam + .002));
    const seam = Math.round(start + n * per);
    p.end = x.slice(seam, seam + 1100); p.next = a + n;
    if (p.end.length < 1100) p.end = null;
  }
}
