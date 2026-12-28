// The whole bay without a page: everything the game asks of the display, the sound and the camera is only written down here, so that robots can play it in Node.
//   const { bay, face, ride } = await stand();  ride(20, steer)  plays twenty seconds.
import { load as world } from './node.ts';
import { TICK } from '../src/core/sea.ts';
import { Ways, SKI, type Way } from '../src/core/ways.ts';
import { clamp, wrapPi, type Controls } from '../src/core/types.ts';
import { Bay, type Card, type Entry, type Face, type Heard, type Scene, type Shot, type Wall } from '../src/game/bay.ts';
import { fresh, type Light, type Save } from '../src/game/save.ts';
import { Sim } from '../src/game/sim.ts';

/** Something the bay asked for: when, what kind, and the words. */
export interface Asked { t: number; kind: string; what: string }
export class Stand implements Face {
  readonly log: Asked[] = [];
  /** Chooses the answer in a scene: the first that can be taken, unless something else is put here. */
  answer: (s: Scene) => string = s => s.asks?.find(a => !a.off)?.to ?? '';
  now = () => 0;
  reading = false;
  camera: Shot | null = null;
  /** The sounds that are playing out there. */
  readonly playing: string[] = [];
  open: { scene: Scene; at: number } | null = null;
  tables: Entry[][] = [];
  private put(kind: string, what: string) { this.log.push({ t: this.now(), kind, what }); }
  say(big: string, small = '') { this.put('say', big + (small ? ` / ${small}` : '')); }
  caption(who: string, text: string) { if (text) this.put('voice', `${who}: ${text}`); }
  speak() { return true; }
  hush() { /* nothing sounds */ }
  note() { /* nothing sounds */ }
  flash() { /* nothing to see */ }
  play(name: Heard) { this.put('sound', name); this.playing.push(name); let on = true; return { stop: () => { if (on) { on = false; this.playing.splice(this.playing.indexOf(name), 1); } } }; }
  scene(scene: Scene) {
    // A scene is read for a second a line, then answered.
    const me = this, at = this.now(); this.put('scene', scene.still); this.open = { scene, at }; this.reading = true;
    return { get answer() { return me.now() - at > .5 + scene.lines.length ? me.answer(scene) : null; }, shut() { me.open = null; me.reading = false; } };
  }
  /** What is tapped on the wall of the shed: nothing, unless something else is put here. */
  peg: (w: Wall) => string = () => '';
  cards: Card[] = [];
  card(c: Card | null) { if (c) { this.put('card', `${c.big} / ${c.small}`); this.cards.push(c); } }
  wall(w: Wall) {
    // The sign that opens it stays there until it is tapped: a robot does that by naming what it wants from behind it.
    const me = this, at = this.now(); this.put('wall', (w.shut ? 'sign ' : '') + w.line); this.reading = !w.shut;
    return { get answer() { const k = me.now() - at > 1 ? me.peg(w) : null; return w.shut ? k || null : k; }, shut() { me.reading = false; } };
  }
  song(key: string) { this.put('song', key); }
  table(title: string, small: string, rows: Entry[]) { this.put('table', `${title} / ${small}`); this.tables.push(rows); }
  buoys() { /* nothing to see */ }
  shot(s: Shot | null) { this.camera = s; }
  lineUp() { /* nothing to see */ }
  snap() { /* nothing to see */ }
  light(l: Light, words = '') { this.put('light', words ? `${l} / ${words}` : l); }
  shut() { this.open = null; this.reading = false; }
  /** Everything of one kind, as text. */
  all(kind: string) { return this.log.filter(a => a.kind === kind).map(a => a.what); }
}

export const HANDS: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };
/** Everything there is, with a robot's hands on the bars. `now` changes the save it starts from. */
export async function stand(now: Partial<Save> = {}) {
  const { world: w, sea } = await world(), sim = new Sim(), face = new Stand(), save = Object.assign(fresh(), now);
  sim.begin(w, sea); sim.hour(save.light);
  const bay = new Bay(sim, face, save), ways = new Ways(w, SKI);
  face.now = () => sim.t; { const f = face.light.bind(face); face.light = (l, w) => { sim.hour(l); f(l, w); }; }
  bay.open(); bay.riding = true;
  let way: Way | null = null, to: { x: number; z: number } | null = null, along = 0;
  /** Steers at a place over water that can be ridden, and stops there if `stop` is set. */
  const at = (x: number, z: number, throttle = 1, stop = false): Controls => {
    const m = bay.me;
    if (!to || Math.hypot(to.x - x, to.z - z) > 12 || (way && Math.hypot(way.x[along] - m.x, way.z[along] - m.z) > 60)) { to = { x, z }; way = ways.now(m.x, m.z, x, z); along = 0; }
    const d = Math.hypot(x - m.x, z - m.z);
    let gx = x, gz = z;
    if (way && d > 10) { along = way.nearest(m.x, m.z, along, along + 30); [, , gx, gz] = way.spot(along, m.x, m.z, 6 + m.speed * .5); }
    const turn = wrapPi(Math.atan2(gz - m.z, gx - m.x) - m.yaw), bend = way ? Math.abs(way.bend[Math.min(way.n - 1, along + 4)]) : 0;
    const v = Math.min(stop ? Math.max(0, d - 2) * .5 : 40, bend > .02 ? Math.sqrt(9 / bend) : 40);
    return { steer: clamp(turn * 2.2, -1, 1), throttle: m.speed < v ? throttle * (Math.abs(turn) > 1.4 ? .45 : 1) : 0, brake: stop && m.speed > v + 2 ? 1 : 0, weight: 0 };
  };
  /** Plays so many seconds, or until `end` says so. Gives how long it took. */
  const ride = (secs: number, hands: Controls | (() => Controls) = HANDS, end: () => boolean = () => false) => {
    let n = 0;
    for (; n < secs / TICK && !end(); n++) bay.tick(typeof hands === 'function' ? hands() : hands);
    return n * TICK;
  };
  return { bay, face, sim, save, ride, at };
}
