// Saturday: two motos in front of downtown, at noon and at sunset, with Kesia on somebody else's purple ski; and the call from the cut, which is what he did to Linwood's
// pump on Thursday (docs/GAME.md, "Saturday"). Only results are ever told of the crew.
import { TICK } from '../core/sea.ts';
import { type Racer } from '../game/crew.ts';
import { type Bay } from '../game/bay.ts';
import { overall, POINTS, PURSE } from '../game/meet.ts';
import { nth } from '../game/racing.ts';
import { type Play, type Script } from '../game/script.ts';
import { type Beat } from './week.ts';

const HER = 'Kesia';
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** She rides with the crew for as long as this lasts, on a purple ski that is not hers. */
function joins(s: Script, b: Bay) {
  const c = b.racing.crew, k = Math.floor(c.line.n * .6), her = c.guest(HER, hands => s.ski(c.line.x[k], c.line.z[k], c.line.heading(k), 15, 'kesia-purple', hands));
  her.pilot!.at = k;
  s.after(() => c.part(HER)); s.out('kesia', her.ski);
  return her;
}
/** Rides to the start and stops in the box. */
function* line(s: Script, b: Bay, word: string, near?: () => void): Play {
  const { x, z } = b.racing.crew.box, box = { x, z };
  s.mark({ ...box, word: 'The start' });
  yield* s.near(box, 320); near?.();
  yield* s.near(box, 60); b.face.say(word, 'Stop at the line', 3);
  let stood = 0;
  yield* s.until(() => { stood = dist(b.me, box) < 13 && b.me.speed < 4.5 ? stood + TICK : 0; return stood > .8; });
  s.mark(null);
}
/** One moto. Gives the names from first to last; if he left the course, as they lay then, with him at the end. `soft`: he shut the throttle at the end with her behind him. */
function* moto(s: Script, b: Bay, her: Racer, order: string[]): Play<{ order: string[]; soft: boolean; out: boolean }> {
  const r = b.racing, c = r.crew, me = c.me;
  let done: string[] | null = null, out = false, soft = 0;
  r.then = rows => { out = !rows; done = rows ? rows.map(q => q.name) : [...c.all].sort((p, q) => Number(p.me) - Number(q.me) || p.place - q.place).map(q => q.name); };
  s.after(() => { r.then = null; if (r.on) r.stop(); });
  r.race('bay', order);
  while (!done) {
    if (me.passed >= c.laps * c.buoys.length - 2 && b.asked.throttle < .3 && b.me.speed > 9 && dist(me.ski, her.ski) < 50) soft += TICK;
    yield;
  }
  const by = done as string[];
  return { order: by, out, soft: soft > 1.3 && by.indexOf(HER) < by.indexOf(me.name) };
}
const place = (order: string[], name: string) => order.indexOf(name) + 1;

export const SATURDAY: Beat[] = [
  { key: 'moto-1', day: 'sat', light: 'noon', title: 'Saturday', quiet: true, tied: true,
    *play(s, b) {
      yield* s.wake(); b.docks.stay = false;
      b.racing.course(b.racing.chosen);
      const her = joins(s, b);
      yield* line(s, b, 'Moto 1', () => { b.voice.tell(['k-dentist', 'k-lift']); });
      const { order } = yield* moto(s, b, her, []), i = place(order, 'You');
      b.save.motos = [order]; b.keep();
      yield* s.pause(2);
      b.face.table(`Moto 1: ${nth(i)}`, `${POINTS[i - 1]} points. Moto 2 at sunset, gates by this order`, overall([order]).map((q, k) => ({ place: nth(k + 1), name: q.name, time: `${q.points}`, me: q.name === 'You' })), false);
      yield* s.pause(.5); yield* s.until(() => !b.face.reading);
      yield* s.pause(1);
    } },

  // Between the motos he is at home, and may change one thing on the ski.
  { key: 'moto-2', day: 'sat', light: 'gold', title: 'Sunset', quiet: true, tied: true,
    *play(s, b) {
      const ring = b.deed('ring') || 'county', first = b.save.motos[0] ?? [];
      yield* s.wake();
      yield* b.shop.wall(s);
      b.docks.stay = false;
      const her = joins(s, b);
      yield* line(s, b, 'Moto 2');
      if (ring === 'old' && (yield* call(s, b))) return;
      const { order, soft } = yield* moto(s, b, her, first), all = overall(first.length ? [first, order] : [order]), i = all.findIndex(q => q.name === 'You');
      b.save.motos = [...(first.length ? [first] : []), order]; b.keep();
      yield* s.pause(2);
      b.face.table(`${nth(i + 1)} overall`, `Your purse: $${PURSE[i]}`, all.map((q, k) => ({ place: nth(k + 1), name: q.name, time: `${q.points}`, me: q.name === 'You' })), false);
      yield* s.pause(.5); yield* s.until(() => !b.face.reading);
      purse(b, PURSE[i], `${nth(i + 1)} overall`);
      yield* s.pause(2.4);
      // What she thinks of it, and what comes over the radio from the cut.
      const beat = place(order, 'You') < place(order, HER);
      b.did('kesia-race', soft ? 'lifted' : beat ? 'beat' : 'lost');
      yield* s.tell([soft ? 'k-lifted' : beat ? 'k-good' : 'k-start'], { soon: 3 });
      yield* s.pause(5);
      if (ring === 'new') { yield* s.tell(['l-swamped']); yield* s.pause(7); yield* s.tell(['l-got', 'l-good', 'k-faster', 'k-tools'], { gap: 1.1 }); }
      else if (ring === 'old') yield* s.tell(['p-two']);
      else { yield* s.tell(['l-swamped']); yield* s.pause(9); yield* s.tell(['l-row']); }
      yield* s.pause(4);
    },
    next: b => b.deed('ring') === 'old' ? 'blanket' : 'eggs' },

  // Only with the old ring: that night Linwood is at his dock, wet through, with the ring in his palm.
  { key: 'blanket', day: 'sat', light: 'night', title: 'Saturday night', quiet: true, tied: true,
    *play(s, b) {
      yield* s.wake();
      const man = s.person({ look: 'linwood', x: -85.2, y: 1.15, z: -111.6, yaw: 0, pose: 'sit' });
      s.shot({ at: () => [-80.6, 1.5, -107.4], look: () => [man.x, man.y + .8, man.z], fov: 34 }, 0);
      yield* s.pause(1.2);
      const a = yield* s.scene({ still: 'linwood-blanket', lines: ['l-paid'], asks: [{ say: "I'll fix it now", to: 'fix' }, { say: 'It was to slow you down', to: 'slow' }] });
      yield* s.scene({ still: 'linwood-blanket', lines: [a === 'fix' ? 'l-somebody' : 'l-did'] });
      b.did('blanket', a, true);
      yield* s.pause(1.6);
    } },
];

/** The club takes what he still owes for the entry first. */
function purse(b: Bay, n: number, why: string) {
  const note = b.save.owes.club, back = note ? Math.min(n, note.left) : 0;
  if (note) { note.left -= back; if (note.left <= 0) delete b.save.owes.club; }
  b.pay(n - back, back ? `${why}, less $${back} for the entry` : why);
}

const CUT = { x: 1180, z: 640 }, WET = { x: 1262, z: 652 };
/** On the line of moto 2: the grey boat is adrift at the cut with somebody in the water beside it. Gives true if he went; staying on the line is the other answer. */
function* call(s: Script, b: Bay): Play<boolean> {
  const box = { ...b.racing.crew.box };
  yield* s.tell(['l-none', 'l-hand', 'p-eleven'], { gap: .8 });
  s.mark({ ...CUT, word: 'The cut' });
  b.face.say('Moto 2', 'Stay on the line to race', 4.5);
  const went = yield* s.until(() => dist(b.me, box) > 42, 9);
  if (!went) { s.mark(null); b.did('cut', 'raced', true); return false; }
  b.did('cut', 'went', true); b.racing.crew.part(HER);
  const boat = s.boat('patrol', CUT.x, CUT.z, .5), you = { x: WET.x, z: WET.z };
  boat.b.paint = 'grey'; boat.drift = [.45, .2]; b.did('moto-2', 'missed');
  const lin = s.person({ look: 'linwood', x: -.6, y: 1, z: 0, yaw: 0, pose: 'wave', on: boat.b }), wet = s.person({ look: 'renan', ...you, y: -.62, yaw: 2.4, pose: 'wave' });
  s.play('howl', () => boat.b, .5);
  yield* s.near(boat.b, 34);
  yield* s.tell(['l-notme'], { soon: 3 });
  s.mark({ ...you, word: 'In the water' });
  yield* s.until(() => dist(b.me, wet) < 5.5 && b.me.speed < 4);
  // He is hauled up on to the back seat.
  const view = b.sim.viewOf(b.me)!;
  b.sim.leave(wet); s.play('splash', () => you, .6);
  view.back = 'renan'; b.me.two = 1; s.after(() => { view.back = undefined; b.me.two = 0; });
  yield* s.pause(1.2);
  yield* s.tell(['r-seat'], { soon: 2 });
  s.mark({ get x() { return boat.b.x; }, get z() { return boat.b.z; }, word: 'Back to the grey boat' });
  yield* s.until(() => dist(b.me, boat.b) < 11 && b.me.speed < 4.5);
  view.back = undefined; b.me.two = 0; s.mark(null);
  s.person({ look: 'renan', x: -2.6, y: .8, z: .3, yaw: 0, pose: 'sit', on: boat.b }); void lin;
  b.did('cut', 'fetched', true);
  yield* s.pause(2.5);
  purse(b, 150, 'For moto 1');
  yield* s.pause(5);
  return true;
}
