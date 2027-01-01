// Friday night: a dark white boat with a row of shoes beside it, thirty-one people who yell surprise, and Kesia on the back seat. Then midnight in his shed, and the entry
// for Saturday (docs/GAME.md, "Friday night"). Whatever he says to her on the dock, the boat goes; what changes is whether he is in it, and what she thinks of him.
import { Rail } from '../core/helm.ts';
import { MPH, type Person } from '../core/types.ts';
import { DOCKS } from '../game/docks.ts';
import { type Bay } from '../game/bay.ts';
import { type Play, type Script } from '../game/script.ts';
import { type Beat } from './week.ts';

const YAW = -103.5 * Math.PI / 180, LIES = { x: -524.6, z: -450.5 };                     // the white boat on the west side of the island dock, bow north
const ROAD: [number, number][] = [[-524.6, -450.5], [-529, -470], [-562, -503], [-660, -575], [-822, -688], [-1046, -728], [-1126, -720], [-1182, -696]];
const FLATS = { x: -1178, z: 919 };
const ENTRY = 500;
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Where people can stand on the white boat, in the boat's own frame: along, across, and the height of the deck there. */
const DECKS: { x: [number, number]; z: [number, number]; y: number }[] = [
  { x: [2.2, 6.2], z: [-1.1, 1.1], y: 1.95 },          // the fore deck
  { x: [-6.8, -4.6], z: [-1.7, 1.7], y: 1.15 },        // the cockpit aft
  { x: [-3.4, .4], z: [-1.2, 1.2], y: 3.35 },          // up top
];
/** Thirty-one people come up on deck. */
function party(s: Script, b: Bay, on: Person['on']) {
  let seed = 31;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, all: Person[] = [];
  for (let i = 0; i < 31; i++) {
    const d = DECKS[i % 5 < 2 ? 0 : i % 5 < 3 ? 1 : 2];
    all.push(s.person({ look: 'guest', x: d.x[0] + (d.x[1] - d.x[0]) * r(), y: d.y, z: d.z[0] + (d.z[1] - d.z[0]) * r(), yaw: r() * 6.28, pose: 'cheer', on }));
  }
  return () => { for (const [i, p] of all.entries()) b.sim.pose(p, i % 3 ? 'stand' : 'cheer'); };
}
/** The white boat at the end of the dock: dark, and nobody to be seen on it. */
function white(s: Script) {
  const w = s.boat('cruiser', LIES.x, LIES.z, YAW);
  w.b.dark = w.b.empty = true;
  return w;
}

export const FRIDAY: Beat[] = [
  // His dock, night. Somebody is on the radio about his money.
  { key: 'friday', day: 'fri', light: 'night', title: 'Friday', quiet: true, tied: true,
    *play(s) { yield* s.pause(3); yield* s.tell(['r-boat']); yield* s.pause(.6); } },

  { key: 'white', day: 'fri', light: 'night', quiet: true, tied: true,
    *play(s, b) {
      const w = white(s), her = s.person({ look: 'kesia', x: -521.2, y: 1.2, z: -453.6, yaw: -1.9, pose: 'work' });
      s.out('kesia', her);
      s.mark({ x: -521, z: -459, word: 'The islands' });
      yield* s.until(() => dist(b.me, her) < 11 && b.me.speed < 3.5);
      s.mark(null); b.held = 1e6; s.after(() => { b.held = 0; });
      s.shot({ at: () => [-525.5 + 3.6, 1.55, -459.2], look: () => [her.x, her.y + 1.2, her.z], fov: 36 }, 1.5);
      yield* s.pause(1.6);
      const said = new Set<string>();
      let lines = ['k-white', 'k-empty'], a = '';
      for (;;) {
        a = yield* s.scene({ still: 'kesia-white', lines, asks: [
          { say: "I'm in", to: 'in' }, { say: 'There are shoes here', to: 'shoes' }, { say: 'He owes me money', to: 'owes' }, { say: 'Not me', to: 'no' }].filter(q => !said.has(q.to)) });
        if (a !== 'shoes' && a !== 'owes') break;
        said.add(a); lines = [a === 'shoes' ? 'k-shoes' : 'k-feel'];
      }
      if (a === 'no') yield* s.scene({ still: 'kesia-white', lines: ['k-slower'] });
      if (said.has('shoes')) b.did('shoes', 'said', true);
      b.did('friday', a === 'no' ? 'no' : said.size ? 'asked' : 'once', true);
      s.shot(null, 1.1); b.held = 0;
      b.sim.leave(her); delete b.out.kesia;                       // she steps across to the wheel
      yield* a === 'no' ? heard(s, b, w) : run(s, b, w);
    } },

  // Midnight, his shed: she is on a crate, with cake.
  { key: 'midnight', day: 'fri', light: 'night', title: 'Midnight', quiet: true, tied: true,
    *play(s, b) {
      yield* s.wake();
      if (b.deed('friday') !== 'no') {
        const her = s.person({ look: 'kesia', x: -84.3, y: 1.07, z: -110.9, yaw: 0, pose: 'sit' });
        s.shot({ at: () => [-80.6, 1.5, -107.4], look: () => [her.x, her.y + .8, her.z], fov: 34 }, 0);
        yield* s.pause(.8);
        const shoes = b.deed('shoes') === 'said';
        yield* s.scene({ still: 'kesia-cake', lines: ['k-fee'], asks: [shoes ? { say: 'I said shoes', to: 'x' } : { say: 'You said it was empty', to: 'x' }] });
        yield* s.scene({ still: 'kesia-cake', lines: [shoes ? 'k-heard' : 'k-thirty', 'k-forks'] });
        yield* s.pause(1.2);
        yield* s.scene({ still: 'kesia-cake', lines: ['k-lock'], asks: [{ say: 'And you left it?', to: 'x' }] });
        const short = b.save.cash < ENTRY;
        yield* s.scene({ still: 'kesia-cake', lines: ['k-working', b.deed('friday') === 'once' ? 'k-noticed' : 'k-thought', ...(short ? ['k-fifty'] : [])] });
        s.shot(null, .8);
        if (short) { b.pay(150, 'From Kesia'); yield* s.pause(2.2); }
      } else yield* s.pause(1.5);
      // The club takes the entry tonight. What is missing it writes down, and takes out of the purse first.
      const n = Math.min(ENTRY, b.save.cash), owes = ENTRY - n;
      b.pay(-n, owes ? `Saturday's entry, $${owes} still to pay` : "Saturday's entry");
      if (owes) b.save.owes.club = { left: owes, by: 'sat', missed: 0 };
      b.keep();
      yield* s.pause(2.6);
    } },
];

/** He said no: she drives it herself, and he hears it all on the radio while he rides. */
function* heard(s: Script, b: Bay, w: ReturnType<Script['boat']>): Play {
  w.along(new Rail(ROAD), 24);
  s.mark({ x: DOCKS[0].x, z: DOCKS[0].z, word: 'Home' });
  yield* s.pause(12);
  const settle = lights(s, b, w);
  yield* s.tell(['k-surprise', 'r-leaving', 'k-birthday', 'r-singing', 'l-who'], { gap: 1.6 });
  settle();
  yield* s.pause(14);
  yield* s.tell(['p-have', 'l-right', 'p-dancing'], { gap: 1 });
  yield* s.home();
}
/** Every light on the boat comes on at once, and everybody yells. */
function lights(s: Script, b: Bay, w: ReturnType<Script['boat']>) {
  w.b.dark = w.b.empty = false; w.b.lit = true;
  s.play('surprise', () => w.b, 1.2);
  const settle = party(s, b, w.b);
  s.play('party', () => w.b);
  return settle;
}

/** He is in: 735 metres with the lights off and then with all of them on, a grey boat to lead away, her on his back seat, and the flats. */
function* run(s: Script, b: Bay, w: ReturnType<Script['boat']>): Play {
  const me = b.me, view = b.sim.viewOf(me)!;
  s.out('kesia', w.b); s.out('renan', { x: -470, z: -520 });
  w.along(new Rail(ROAD), 26);
  s.mark({ get x() { return w.b.x; }, get z() { return w.b.z; }, word: 'Stay with her' });
  let caught = false;

  const radio = function* (): Play {
    yield* s.pause(12);
    const settle = lights(s, b, w);
    yield* s.tell(['k-surprise', 'k-birthday', 'r-leaving'], { soon: 2, gap: .5 });
    settle();
    yield* s.tell(['r-singing'], { soon: 2 });
  };
  // A grey boat comes down the channel toward her. Close and fast past it is what makes it turn round.
  const decoy = function* (): Play {
    yield* s.until(() => w.s > 300, 60);
    const g = s.boat('patrol', -1230, -735, 0, 8), at = g.b;
    at.paint = 'grey'; at.law = true;
    s.play('howl', () => at, .6);
    s.mark({ get x() { return at.x; }, get z() { return at.z; }, word: 'Get his eye', colour: '#8fc2ff' });
    b.voice.say(['l-who'], true);
    const look = function* (): Play { yield* s.pause(3.4); b.voice.say(['k-look'], true); yield* s.until(() => false); };
    const come = function* (): Play {
      for (;;) {
        g.go = Math.atan2(w.b.z - at.z, w.b.x - at.x); g.want = 11;
        if (dist(at, w.b) < 24) { caught = true; return; }
        if (dist(at, me) < 42 && me.speed > 48 * MPH) return;
        if (b.law.on) return;
        yield;
      }
    };
    yield* s.any(come(), look());
    b.sim.sink(g); b.week.quiet = false;
    if (!caught && !b.law.on) b.law.start({ from: { x: at.x, z: at.z, yaw: at.yaw }, say: ['close', 'saw'], alone: true });
  };
  yield* s.all(radio(), decoy());
  if (caught) {
    // It went alongside her. That is the end of the night, with nothing.
    w.rail = null; w.want = 0; s.mark(null); b.did('white', 'taken');
    yield* s.tell(['l-cake'], { soon: 1 });
    yield* s.pause(6);
    return;
  }
  // The engine dies: she has to come off it, with the grey boat behind him.
  s.mark({ get x() { return w.b.x; }, get z() { return w.b.z; }, word: 'Stay near her' });
  yield* s.until(() => w.done || w.b.speed < 1.5, 60);
  w.rail = null; w.want = 0; w.drift = [.35, .2];
  const stern = { get x() { return w.b.x - Math.cos(w.b.yaw) * 8.6; }, get z() { return w.b.z - Math.sin(w.b.yaw) * 8.6; } };
  const her = s.person({ look: 'kesia', x: -7.9, y: .55, z: 0, yaw: Math.PI, pose: 'wave', on: w.b });
  s.mark({ get x() { return stern.x; }, get z() { return stern.z; }, word: 'Come alongside' });
  const call = function* (): Play { yield* s.tell(['k-fuel', 'k-come'], { soon: 1 }); yield* s.until(() => false); };
  let held = 0;
  const got = yield* s.any(s.until(() => { held = dist(me, stern) < 6.5 && me.speed < 5 ? held + 1 : 0; return held > 20; }, 90), call());
  if (held <= 20 || got) { b.did('white', 'left'); yield* s.tell(['l-cake'], { soon: 1 }); return; }
  b.sim.leave(her); view.back = 'kesia'; me.two = 1;
  s.after(() => { view.back = undefined; me.two = 0; });
  s.out('kesia', me);
  b.did('white', 'with');
  const ring = b.deed('ring');
  if (!b.law.on) b.law.start({ say: ['there'], alone: true });
  b.face.song('sube-el-puente');
  s.mark({ ...FLATS, word: 'The flats' });
  const words = function* (): Play {
    yield* s.tell(['k-twice', 'k-paper'], { soon: 2 });
    yield* s.until(() => dist(me, FLATS) < 1150, 12); yield* s.tell(['k-flats'], { soon: 2 });
    yield* s.pause(8);
    if (ring === 'new') yield* s.tell(['k-quick'], { soon: 2 }); else if (ring === 'old') yield* s.tell(['k-pump'], { soon: 2 });
    yield* s.until(() => false);
  };
  yield* s.any(s.until(() => !b.law.on, 150), words());
  s.mark(null); b.week.quiet = true;
  // After two and a half minutes they have had enough of it too.
  const had = !b.law.on && b.law.last !== 'away';
  b.law.end();
  if (had) { yield* s.tell(['l-cake'], { soon: 1 }); yield* s.pause(4); return; }
  // Clear, and he is still flat out.
  yield* s.pause(7);
  if (me.speed > 38 * MPH) yield* s.tell(['k-ago'], { soon: 3 });
  yield* s.tell(['p-have', 'l-right', 'p-dancing'], { gap: 1.1 });
  yield* s.pause(3);
  yield* s.tell(['k-slow'], { soon: 2 });
  yield* s.pause(28);
}
