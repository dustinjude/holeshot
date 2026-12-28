// The bay and everything that can happen on it, joined in one place. Racing, trouble with the patrol, what comes up on the water, the docks and the week's story each
// have a file of their own; they all talk to each other, and to the page, through this. Nothing here draws or makes a sound: the page does that (Face), and in the
// tests something that only writes down what was asked (test/bay.ts).
import { TICK } from '../core/sea.ts';
import { CLASS, FEEL, FEELS, type Feel, type Ski } from '../core/craft.ts';
import { build } from '../core/parts.ts';
import { type Controls } from '../core/types.ts';
import { Ways, SKI } from '../core/ways.ts';
import { COURSES } from './courses.ts';
import { Docks } from './docks.ts';
import { Director } from './director.ts';
import { ACTS } from './acts/all.ts';
import { Feats } from './feats.ts';
import { paint } from './gaps.ts';
import { Law } from './law.ts';
import { type RaceBuoy } from '../gfx/boats.ts';
import { PLACES } from './places.ts';
import { Racing } from './racing.ts';
import { keep, restart, type Deed, type Light, type Pull, type Save } from './save.ts';
import { Script, type Written } from './script.ts';
import { Shop } from './shop.ts';
import { type Sim } from './sim.ts';
import { Strip } from './strip.ts';
import { type Speaker, Voice } from './voice.ts';
import { Week } from '../story/week.ts';

/** A film still with words under it. `lines` are said one after another; then the answers can be tapped. `still` '' shows what the camera sees instead: give it a shot first. */
export interface Scene { still: string; lines: string[]; asks?: Ask[] }
/** An answer: what the button says, what it comes to, what it costs, and whether he cannot take it now. */
export interface Ask { say: string; to: string; costs?: number; off?: boolean }
/** Where the camera is when it is not behind the ski: asked every frame, so it can move with things. `fov` is the view from top to bottom, degrees. */
export interface Shot { at(): [x: number, y: number, z: number]; look(): [x: number, y: number, z: number]; fov?: number }
/** What can be heard out there that is not one of the ordinary engines. Those that go on until they are stopped: howl (a jet pump with a worn ring, on Linwood's boat),
 *  engine (an outboard flat out), tender (a small one), diesel (Philomène's two slow ones), party (music and voices on a deck). Once: horn (a ship, one long), horn5 (a ship, five short:
 *  get out of the way), horn2 (a small boat, two short), surprise (thirty-one people), cheer (a deck of people), splash (somebody goes in), ratchet (a part goes on), lift (his boat lift runs). */
export type Heard = 'howl' | 'engine' | 'tender' | 'diesel' | 'party' | 'horn' | 'horn5' | 'horn2' | 'surprise' | 'cheer' | 'splash' | 'ratchet' | 'lift';
/** A sound out on the water that is going on. */
export interface Noise { stop(): void }
/** A scene that is on the screen. */
export interface Open { readonly answer: string | null; shut(): void }
/** Two runs down the strip on one card: the number, what it was, what was changed in between (or what went wrong), and both as lines. `before` is null if there is nothing to compare it with. */
export interface Card { big: string; small: string; what: string; now: Pull; before: Pull | null }
/** The wall of the shed, with an outline for every part. `answer` of the open wall is the key of what was tapped, '' to go. `mark` is chalked beside a part: the clearance of a wear ring.
 *  `line` is the money at home. With `shut` there is only a sign to tap that opens it, and he can ride off. */
export interface Peg { key: string; name: string; about: string; is: 'on' | 'has' | 'buy' | 'dear'; costs?: number; mark?: string }
export interface Wall { pegs: Peg[]; line: string; shut?: boolean }
export interface Entry { place: string; name: string; time: string; me: boolean }

/** What the bay needs from the page around it. */
export interface Face extends Speaker {
  /** A few words in the middle of the picture: only facts, never what somebody says. */
  say(big: string, small?: string, secs?: number): void;
  /** A small tone: pitch, seconds, how loud, how much later. */
  note(hz: number, secs?: number, loud?: number, after?: number): void;
  /** His place in the race flashes: up or down. */
  flash(up: boolean): void;
  /** A sound from out there. With `at` it is heard from that spot, which may move: it gets fainter and duller with distance, and comes from its side. */
  play(name: Heard, at?: () => { x: number; z: number }, loud?: number): Noise;
  /** Shows a still and says its lines. `answer` is null until something is tapped, then the `to` of it, or '' if there was nothing to answer. */
  scene(s: Scene): Open;
  /** Lays the card of the last run over the ride, or takes it away (null). */
  card(c: Card | null): void;
  /** Shows the wall of the shed and waits for a tap. */
  wall(w: Wall): Open;
  /** Plays this song on the radio from its beginning; '' lets the radio choose again. */
  song(key: string): void;
  /** The table after a race. `again` false: it cannot be raced again, he can only go on. */
  table(title: string, small: string, rows: Entry[], again?: boolean): void;
  /** Lays other buoys and another start line. */
  buoys(list: RaceBuoy[], start: { x: number; z: number; yaw: number }): void;
  /** Takes the camera away from behind the ski, or gives it back (null), gliding for so many seconds. */
  shot(s: Shot | null, glide?: number): void;
  /** The crew has just been put on the start line: the camera looks along it. */
  lineUp(): void;
  /** Puts the camera behind the ski at once: he was put somewhere else. */
  snap(): void;
  /** Turns the light, behind a picture that goes dark for a moment. `words` stand on it meanwhile: "Friday". */
  light(l: Light, words?: string): void;
  /** Takes every panel off the screen. */
  shut(): void;
  /** A panel is open: the ski looks after itself. */
  readonly reading: boolean;
}

/** What the pointer points at: a place he has said yes to. */
export interface Mark { x: number; z: number; word: string; colour?: string }
/** What the corner of the screen shows. */
export interface Board { clock: string; under: string }
export type Busy = '' | 'race' | 'chase' | 'act' | 'story' | 'tied';

const STILL: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 }, STOP: Controls = { ...STILL, brake: 1 }, EASE: Controls = { ...STILL, brake: .6 };
const SAW = 150;                              // from this near somebody sees what he does

export class Bay {
  readonly sim: Sim; readonly face: Face; readonly save: Save;
  readonly ways: Ways; readonly voice: Voice; readonly feats = new Feats();
  readonly racing: Racing; readonly law: Law; readonly acts: Director; readonly docks: Docks; readonly week: Week;
  readonly strip: Strip; readonly shop: Shop;
  riding = false;                             // the ride has begun: before that nothing happens to him
  easy = false;                               // the easy controls: the throttle looks after itself
  held = 0;                                   // seconds for which he has nothing to say: the patrol has a hand on him
  mark: Mark | null = null;
  /** Where the invented people are now, while they are out here: their deeds and their eyes go by it. */
  readonly out: Record<string, { x: number; z: number }> = {};
  /** What each thumb asked for in this tick, before anything took it away. */
  asked: Controls = { ...STILL };
  /** Everything that is being played as a script now. */
  readonly scripts = new Set<Script>();
  private jolt = 0; private rough = 0;

  constructor(sim: Sim, face: Face, save: Save) {
    this.sim = sim; this.face = face; this.save = save;
    this.ways = new Ways(sim.world, SKI);
    this.voice = new Voice(face, save.met);
    this.feats.run = save.run; this.feats.air = save.air;
    this.fit();
    this.racing = new Racing(this); this.law = new Law(this); this.acts = new Director(this, ACTS); this.docks = new Docks(this); this.week = new Week(this);
    this.strip = new Strip(this); this.shop = new Shop(this);
    // His ski comes back as soon as there is money for it at home.
    this.docks.there.push(d => {
      if (d.key !== 'home' || save.marks.ski !== 'gone' || save.cash < 600) return;
      delete save.marks.ski; const o = save.owes.ski; if (o) { o.left -= 600; o.missed = 0; }
      this.pay(-600, 'Your ski is back'); this.fit();
    });
  }

  get me(): Ski { return this.sim.me; }
  get t() { return this.sim.t; }
  /** What he is in the middle of. Whoever wants to start something asks this first. */
  get busy(): Busy { return this.docks.tied ? 'tied' : this.racing.on ? 'race' : this.law.on ? 'chase' : this.acts.on ? 'act' : this.week.on ? 'story' : ''; }
  /** He could listen to somebody now: on the water, not in a bend, nothing chasing him. */
  get calm() { const m = this.me; return this.docks.tied !== null || (!this.racing.on && !this.law.on && m.air < .1 && Math.abs(m.vyaw) < .8 && this.rough <= 0); }
  get light(): Light { return (this.save.hour || this.save.light) as Light; }

  // ---- what he has, what he did ----
  /** Money made out here. It is on him until he ties up at home, and gone if he is caught. */
  earn(n: number, why = '') { this.save.carry += n; this.say$(n, why); this.keep(); }
  /** Money that goes straight home, or comes from there (below 0). */
  pay(n: number, why = '') { this.save.cash += n; this.say$(n, why); this.keep(); }
  private say$(n: number, why: string) { this.face.say(`${n < 0 ? '−' : '+'}$${Math.abs(n)}`, why, 2.4); if (n > 0) { this.face.note(1319, .09, .7); this.face.note(1760, .22, .7, .08); } }
  /** Notes something he did, with who was near enough to see it. `loud`: it was said for everybody to hear. */
  did(key: string, is: string, loud = false) {
    const s = this.save, m = this.me, saw = Object.keys(this.out).filter(k => loud || Math.hypot(this.out[k].x - m.x, this.out[k].z - m.z) < SAW);
    s.deeds[key] = { is, week: s.week, day: s.day, light: s.light, x: Math.round(m.x), z: Math.round(m.z), saw } satisfies Deed;
    this.keep();
  }
  /** What came of something he did, '' if he never did. */
  deed(key: string) { return this.save.deeds[key]?.is ?? ''; }
  /** He has met somebody: from now on their name is shown. */
  meet(who: string) { if (!this.save.met.includes(who)) { this.save.met.push(who); this.keep(); } }
  keep() { keep(this.save); }

  /** Plays something written as a script. `then` hears whether it got to its end. */
  play(f: Written, then?: (whole: boolean) => void) { return new Script(this).start(f, then); }
  /** Puts what he has chosen on his ski: the way of riding with his own changes to it, and what is bolted on. */
  fit() {
    const s = this.save, plain = (FEELS as Record<string, Feel>)[s.feel] ?? FEEL, { class: c, feel } = build(s.fit, s.marks.ski === 'gone' ? CLASS.rental : CLASS.stock, { ...plain, ...s.dials[s.feel] });
    this.me.class = c; this.me.feel = feel;
  }
  // ---- going somewhere else ----
  /** The page has loaded: he is where he was when he closed it, or, the first time, at the port. */
  open() {
    const [x, z, yaw] = this.save.at ?? [NaN, NaN, NaN], w = this.sim.world;
    this.place(this.save.at ? 'downtown' : 'port');
    if ([x, z, yaw].every(Number.isFinite) && w.open(x, z)) this.put(x, z, yaw);
    this.acts.visit(); this.sim.traffic.fill(); paint(this);
  }
  /** Breaks off whatever is going on. */
  stop() { this.held = 0; this.acts.end(); this.week.cut(); this.law.end(); this.racing.stop(); this.voice.stop(); if (this.docks.tied) this.docks.cast(); this.face.shut(); }
  /** To a place, from the menu. */
  go(k: string) { this.stop(); const p = this.place(k); if (this.riding) this.face.say(p.name, k === 'downtown' ? 'Go through the buoys to start a lap' : '', 3); this.keep(); }
  private place(k: string) {
    const p = PLACES.find(q => q.key === k) ?? PLACES[0], [x, z, h] = p.at;
    this.put(x, z, h * Math.PI / 180); this.racing.course(COURSES[0]); this.racing.crew.practice(true);
    return p;
  }
  /** To the start line of a course, or of the last one again. */
  race(k?: string) { this.stop(); this.racing.race(k); }
  /** The patrol comes for him without a reason, from the menu. */
  chase() { this.stop(); this.law.start(); }
  /** The week from its start again: his choices and his bests stay. */
  again() {
    const l = this.light;
    this.stop(); restart(this.save); this.fit();
    for (const k of Object.keys(this.out)) delete this.out[k];
    if (this.light !== l) this.face.light(this.light);
    this.place('port'); this.sim.traffic.fill(); paint(this);
  }
  /** Remembers where the ski is, so that closing the page anywhere picks up on the water there. */
  here() {
    const { x, z, yaw } = this.me, b = this.busy;
    if (!this.riding || (b && b !== 'story') || !this.sim.world.open(x, z)) return;
    this.save.at = [Math.round(x), Math.round(z), Number(yaw.toFixed(2))]; this.keep();
  }
  /** He is put down somewhere else. */
  put(x: number, z: number, yaw: number, speed = 0) { this.me.place(x, z, yaw, speed); this.face.snap(); }

  /** One tick of everything. `c` is what the thumbs ask for. */
  tick(c: Controls) {
    const m = this.me, d = this.docks;
    this.held = Math.max(0, this.held - TICK);
    this.asked = { ...c };
    this.sim.controls = d.tied ? STILL : this.riding && this.face.reading && m.speed > 2 ? EASE : !this.riding || this.face.reading || this.racing.wait ? STILL
      : this.held ? (m.speed > 2 ? STOP : STILL) : this.acts.hands(this.asked);
    this.sim.tick();
    this.rough = m.jolt - this.jolt > .3 ? .8 : Math.max(0, this.rough - TICK); this.jolt = m.jolt;
    this.law.tick(TICK);
    this.racing.tick(TICK, this.sim.controls.throttle);
    if (this.riding) { this.acts.tick(TICK); d.tick(TICK); this.week.tick(TICK); this.strip.tick(TICK); this.shop.tick(TICK); this.watch(); }
    this.voice.tick(TICK, this.calm);
    for (const q of [...this.scripts]) q.tick();
  }
  /** The clock from 20 to 65 and the time in the air. */
  private watch() {
    const f = this.racing.on || this.docks.tied || this.strip.on ? null : this.feats.tick(this.me, TICK), s = this.save;
    // Not while somebody is talking to him or racing him.
    if (f?.kind === 'run') { if (!this.acts.now) this.face.say(`20 to 65 in ${f.time.toFixed(2)} s`, f.best ? 'Your best' : `Best ${this.feats.run.toFixed(2)}`, 3.4); if (f.best) { s.run = f.time; this.keep(); } }
    if (f?.kind === 'air' && !this.acts.now && (f.time > .9 || (f.best && f.time > .8))) { this.face.say(`${f.time.toFixed(1)} s of air`, f.best && f.time > .8 ? 'Your longest' : '', 2); }
    if (f?.kind === 'air' && f.best) { s.air = f.time; this.keep(); }
  }
  /** The corner of the screen. */
  board(): Board { return this.week.board ?? (this.law.on ? this.law.board() : null) ?? this.racing.board() ?? this.acts.board() ?? this.strip.board() ?? { clock: '', under: '' }; }
}
