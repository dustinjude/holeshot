// The patrol, from the first word to the last: what sets it off and what never does, who comes and from where, how it ends and what that costs, and that the water is empty
// afterwards. A robot rides. How fair a chase is, is in chase.ts; how Linwood lies in wait, in gap.ts.
import { check, done } from './node.ts';
import { HANDS, stand } from './stand.ts';
import { calm, fair, flee, left, Plain, PLACES, quick, Thumbs } from './flee.ts';
import { TICK } from '../src/core/sea.ts';
import { clamp, MPH, wrapPi, type Boat, type Controls } from '../src/core/types.ts';
import { Act, type State } from '../src/game/director.ts';

const s = await stand({ step: 'done' }), { bay, face, sim, save, ride } = s, { me, law } = bay, p = law.patrol;
bay.acts.hold = true; quick(sim.sea);
const said = (kind: string, words: string) => face.all(kind).some(q => q.includes(words));

// ---- what sets it off ----
const OPEN = { x: -700, z: -1500, yaw: 3.3 };                                 // the wide bay in the north, and a way across it
/** Straight on, so many miles an hour. */
const cruise = (yaw: number, mph: number): Controls => ({ ...HANDS, steer: clamp(wrapPi(yaw - me.yaw) * 2.4, -1, 1), throttle: me.speed < mph * MPH ? 1 : .3 });
let boat: Boat | null = null;
/** One patrol boat on its way, so far ahead of him and so far to his side, and nobody else of theirs near enough to notice him. */
function put(ahead: number, side: number) {
  const c = Math.cos(me.yaw), k = Math.sin(me.yaw), x = me.x + c * ahead - k * side, z = me.z + k * ahead + c * side, t = sim.traffic;
  if (boat && t.take(boat)) {                                               // the one before goes
    const T = sim.sea.wakes.tracks;
    t.boats.splice(t.boats.indexOf(boat), 1); T.splice(T.indexOf(boat.track!), 1);
  }
  for (const b of sim.boats) if (b.kind === 'patrol') b.empty = true;
  t.add('patrol', x, z, me.yaw, [[x + c * 400, z + k * 400]], 9);
  boat = t.boats[t.boats.length - 1]; boat.paint = 'grey';
}
/** Rides past one of them, so fast and so far off. Do they come for him? */
function pass(mph: number, side: number, ahead = 130, secs = 9) {
  me.place(OPEN.x, OPEN.z, OPEN.yaw, mph * MPH);
  put(ahead, side);
  return ride(secs, () => cruise(OPEN.yaw, mph), () => law.on) < secs - .1;
}
calm(s, 'sick');
const told = pass(62, 30);
check('past one of them within 42 m and faster than 52 mph sets it off', told && said('voice', 'Patrol') && said('say', 'Stop, or get out of his sight'), face.all('voice')[0]);
check('and it is Linwood, in the grey boat, lights on, his pump howling', p.hunters.length === 1 && p.hunters[0].lin && !!p.hunters[0].b.law && face.playing.join() === 'howl');
calm(s, 'sick'); check('slower than that does not', !pass(46, 30));
calm(s, 'sick'); check('nor does more room', !pass(62, 60));
calm(s, 'sick'); check('but a hard knock into one does, at any speed', pass(44, 0, 70));
/** Once more past one of them, close and fast, in the middle of something else. */
function during(name: string, begin: () => void, end: () => void) {
  calm(s, 'sick'); me.place(OPEN.x, OPEN.z, OPEN.yaw, 62 * MPH); begin();
  const came = pass(62, 20, 45, 6);
  end(); check(`never ${name}`, !came);
}
class Still extends Act {
  readonly key = 'still'; override readonly quiet = true;
  fits() { return 0; }
  protected lay() { /* nothing */ }
  tick(): State { return 'on'; }
}
bay.acts.acts.push(new Still());
during('in the middle of something that wants quiet', () => { bay.acts.start('still'); ride(.1); }, () => bay.acts.end());
during('in a quiet piece of the story', () => { bay.week.quiet = true; }, () => { bay.week.quiet = false; });
during('while he reads', () => { face.reading = true; }, () => { face.reading = false; });
bay.acts.acts.pop();
calm(s, 'sick'); bay.race();
ride(20, () => ({ ...HANDS, throttle: bay.racing.crew.t > .15 ? 1 : 0 }), () => bay.racing.crew.state === 'race' && me.speed > 26);
put(40, 20); ride(3, { ...HANDS, throttle: 1 });
check('and never in a race', bay.racing.on && !law.on);

// ---- stopping when he is told ----
calm(s, 'sick'); save.carry = 85; const cash = save.cash;
pass(62, 30);
let t = ride(20, { ...HANDS, brake: 1 }, () => !law.on);
check('he stops: it is a word, and nothing is taken', law.last === 'stopped' && save.carry === 85 && said('say', 'Only a word') && said('voice', 'Nobody stops'), `${t.toFixed(1)} s`);
calm(s, 'sick'); pass(62, 30); ride(4, () => cruise(OPEN.yaw, 60)); t = ride(20, HANDS, () => !law.on);
check('letting go of the throttle in the last second is enough', law.last === 'stopped', `${t.toFixed(1)} s`);
check('right after that they let him be', !pass(62, 30));
ride(62, () => cruise(OPEN.yaw + 2, 20), () => law.on);
check('and a minute later they do not', pass(62, 30));

// ---- how it ends ----
/** How the words in the corner count while it comes to an end: from which number on they went down to 1 without a break. */
function ending(words: string, secs: number, hands: () => Controls) {
  let from = 0, last = 0;
  const t = ride(secs, () => {
    const m = law.on ? new RegExp(words + ', (\\d+)').exec(law.board().under) : null, k = m ? Number(m[1]) : 0;
    if (law.on) { if (!k || k > last) from = k; last = k; }
    return hands();
  }, () => !law.on);
  return { t, from: last === 1 ? from : 0 };
}
calm(s, 'sick'); save.carry = 85;
me.place(-900, 760, 0, 0); law.start(); t = ride(60, HANDS, () => !law.on);
check('whoever sits still is caught, and what he carries is gone', law.last === 'caught' && !save.carry && save.cash === cash && said('say', 'They kept your $85'), `${t.toFixed(0)} s`);
calm(s, 'sick');
me.place(-900, 760, 1.5, 9); law.start(); t = ride(80, () => cruise(1.5, 22), () => !law.on);
check('so is whoever dawdles', law.last === 'caught', `${t.toFixed(0)} s`);
calm(s, 'new');
me.place(-140, 1010, .4, 20); law.start();
let e = ending('They can’t get in here', 90, () => s.at(105, 1135, me.speed > 13 ? 0 : 1));
check('twelve seconds in the flats and they give up, counted down on the screen', law.last === 'away' && e.from >= 10, `${e.t.toFixed(0)} s, from ${e.from}`);
calm(s, 'sick');
me.place(-29, -700, -1.5, 28); law.start({ from: { x: -40, z: -560, yaw: -1.5 }, alone: true });
e = ending('Out of sight', 60, () => s.at(-140, -960));
check('six seconds behind land and they give up, counted down as well', law.last === 'away' && e.from >= 5, `${e.t.toFixed(0)} s, from ${e.from}`);
calm(s, 'sick');
me.place(OPEN.x, OPEN.z, OPEN.yaw, 30); law.start({ alone: true }); ride(7, () => cruise(OPEN.yaw, 80)); me.place(-1000, 1300, 1.5, 30);
e = ending('Too far behind', 30, () => cruise(1.5, 80));
check('and so they do when he is simply too far away', law.last === 'away' && e.from >= 5, `${e.t.toFixed(0)} s, from ${e.from}`);

// ---- who comes, and from where ----
for (const b of sim.boats) if (b.id < 90000) delete b.empty;
for (const [i, key] of ['downtown', 'islands', 'the cut', 'north'].entries()) {
  const q = PLACES[key];
  calm(s, i % 2 ? 'new' : 'sick'); me.place(...q.at, 25); law.start();
  ride(.1, HANDS);
  const lin = p.hunters[0]?.lin && p.hunters[0].b.paint === 'grey', howls = face.playing.includes('howl'), r = new Plain(s, q.to), f = flee(s, () => r.hands(), new Thumbs(i + 5));
  const more = f.words.filter(w => w.endsWith('more')).map(w => parseInt(w)), views = f.views.map(v => `${v.far.toFixed(0)} m off, ${v.off.toFixed(0)} degrees round`);
  console.log(`  ${key}: ${f.end}, ${f.secs.toFixed(0)} s; joined at ${more.join(' and ')} s; first seen ${views.join('; ')}`);
  check(`  Linwood first, ${i % 2 ? 'and with a new ring it does not howl' : 'and it howls'}`, !!lin && howls === (i % 2 === 0));
  check('  the second at 7 s, the third at 30', more.every((k, j) => k >= [7, 30][j] && k <= [8, 32][j]) && f.most <= 3);
  check('  none turns up out of nowhere, or straight ahead of him at speed', f.views.every(fair));
  // A tenth or two of a second along somebody's fender is nothing that anybody sees.
  check('  they stay on the water, and out of other boats', !f.dry && f.through.length < 3, f.through.slice(0, 3).join(', '));
  const still = ride(100, () => r.hands(), () => !left(s));
  check('  and a while later the water is empty again', !left(s), `${still.toFixed(0)} s ${left(s)}`);
}

// ---- a man who does not speak to him any more ----
calm(s, 'sick'); (save.deeds as Record<string, unknown>).blanket = { is: 'slow' };
me.place(-900, 760, 1.5, 25); law.start(); ride(12, () => cruise(1.5, 80));
check('once he has told him to his face, only the lights come', law.on && !face.all('voice').length && face.all('say').some(q => q.startsWith('Patrol')));
delete (save.deeds as Record<string, unknown>).blanket;

// ---- whose boat is the grey one ----
calm(s, 'sick'); me.place(...PLACES['downtown, going north'].at, 25);
const paint = new Map<Boat, string | undefined>(), r = new Plain(s, PLACES['downtown, going north'].to);
let most = 0, seen = 0, changes = 0;
(p as unknown as { rest: number }).rest = 1e9;
ride(120, () => {
  const boats = sim.boats.filter(b => b.kind === 'patrol');
  most = Math.max(most, boats.filter(b => b.paint === 'grey').length);
  for (const b of boats) {
    if (paint.has(b) && paint.get(b) !== b.paint) { changes++; if ((p as unknown as { eyed(b: Boat, far: number): boolean }).eyed(b, 500)) seen++; }
    paint.set(b, b.paint);
  }
  return r.hands();
});
check('one of those that go about the bay is grey, never two, and it never changes before his eyes', most === 1 && !seen, `${changes} changes, ${seen} of them seen, at most ${most} grey`);

// ---- what it costs ----
calm(s, 'new'); me.place(...PLACES['the cut, going in'].at, 25); law.start();
const real = p.tick.bind(p), run = new Plain(s, PLACES['the cut, going in'].to), cost: number[] = [];
p.tick = (dt, q) => { const a = performance.now(), w = real(dt, q); cost.push(performance.now() - a); return w; };
ride(40, () => run.hands(), () => !law.on);
p.tick = real; cost.sort((a, b) => a - b);
const mean = cost.reduce((a, b) => a + b, 0) / cost.length;
check('it takes little of a tick', mean < .5, `${(mean * 1000).toFixed(0)} us, one tick in a hundred ${(cost[Math.floor(cost.length * .99)] * 1000).toFixed(0)} us`);
bay.stop();
check('and nothing is left behind', !left(s), left(s));
console.log('   ', (performance.now() / 1000).toFixed(0), 's for', (sim.t).toFixed(0), 's on the water, a tick', TICK.toFixed(4));
done();
