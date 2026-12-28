// The runaway, played from start to end: hands that ride well, hands that shake, somebody who rams it, somebody who is too late, somebody who rides off, one that is broken
// off, and one on a later day. What matters: she gets on without fuss, the way in and the place beside the boat are said and marked, a good rider has it in well under a
// minute and a shaky one by his second try, it is quiet when the engine stops, nobody is ever hurt, and nothing is left on the water.
//   node --experimental-strip-types test/round.ts           everything, about a minute
//   node --experimental-strip-types test/round.ts many 8    so many tries with each pair of hands
import { check, done } from './node.ts';
import { stand } from './stand.ts';
import { clamp, rng, wrapPi, type Controls } from '../src/core/types.ts';
import { type Round } from '../src/game/acts/round.ts';

const { bay, face, ride, sim, save, at } = await stand({ step: 'x' }), m = bay.me;
// No patrol: whether it comes by is chance, and it is not what this is about.
(bay.law as unknown as { tick: () => void }).tick = () => {};

/** How somebody rides: how much the thumb shakes, and how many ticks it is behind what he sees. */
interface Hands { shake: number; late: number }
const GOOD: Hands = { shake: .15, late: 10 }, SHAKY: Hands = { shake: 1, late: 16 };
/** What he does: the whole of it; hits it as hard as he can at the first try; waits outside until it is over; rides off before he has stopped beside her, or with her on
 *  the back seat. */
type Plan = 'help' | 'ram' | 'wait' | 'pass' | 'leave';
/** What the test looks at inside the act. */
interface Open {
  at: string; aboard: boolean; level: number; misses: number; wind: number; ring: { cx: number; cz: number; r: number }; ski: { x: number; z: number };
  boat: { s: number; b: { x: number; z: number; yaw: number; speed: number } }; she: { pose: string } | null; roar: unknown; place: { to: [x: number, z: number] };
}
interface Seen {
  state: string; on: number; secs: number; falls: number; words: string[]; signs: string[]; hush: number; swam: boolean; heavy: number; money: number; gone: number;
}

/** One runaway. `cut`: the ride is broken off so many seconds after she has climbed on. */
function play(h: Hands, seed: number, given: Record<string, unknown>, plan: Plan = 'help', cut = 0): Seen {
  Math.random = rng(seed * 971 + 3);
  const r = rng(seed * 31 + 7), money = save.carry + save.cash;
  const out: Seen = { state: '', on: -1, secs: 0, falls: 0, words: [], signs: [], hush: 0, swam: false, heavy: 0, money: 0, gone: 0 };
  face.log.length = 0;
  bay.acts.start('round', given);
  const act = bay.acts.now as unknown as Open, line: Controls[] = [];
  let t = 0, n = 0, sway = 0, was = '', quiet = 0, passed = false, waited = false, hand: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };
  /** So that nobody has to wait two minutes for it: the wind has carried the circle along already, and in five seconds the boat will be where the pontoon lies. */
  const soon = () => {
    const g = act.ring, a = (act.boat.s + act.boat.b.speed * 5) / g.r;
    g.cx = act.place.to[0] - Math.cos(a) * g.r; g.cz = act.place.to[1] - Math.sin(a) * g.r;
  };
  /** What he means to do. */
  const mind = (): Controls => {
    const g = act.ring, b = act.boat.b, mark = bay.mark, home = { x: g.cx + 520, z: g.cz - 420 };
    if (!bay.acts.now) return Math.hypot(home.x - m.x, home.z - m.z) < 90 ? { steer: 0, throttle: 0, brake: .3, weight: 0 } : at(home.x, home.z, .7);
    if (plan === 'pass' && Math.hypot(act.ski.x - m.x, act.ski.z - m.z) < 60) passed = true;                       // so near, and then he thinks again
    if (passed || (plan === 'leave' && act.aboard)) return at(home.x, home.z);
    if ((act.at === 'wait' || act.at === 'wet') && mark) {
      const d = Math.hypot(mark.x - m.x, mark.z - m.z);
      if (d > 40) return at(mark.x, mark.z, h === GOOD ? 1 : .85, true);
      // The last stretch by eye: turns toward her, slowly, and lets go when he is there.
      const turn = wrapPi(Math.atan2(mark.z - m.z, mark.x - m.x) - m.yaw), v = Math.max(d < 5 ? 0 : 3, (d - 3) * .55);
      return { steer: clamp(turn * 2, -1, 1), throttle: m.speed < v ? (Math.abs(turn) > 1.2 ? .35 : .5) : 0, brake: m.speed > v + 2 ? .8 : 0, weight: 0 };
    }
    if (act.at !== 'ride') return { steer: .1, throttle: 0, brake: 0, weight: 0 };
    if (plan === 'wait') return at(g.cx + 70, g.cz - 60, .5, true);
    const mid = Math.hypot(m.x - g.cx, m.z - g.cz), dx = m.x - b.x, dz = m.z - b.z;
    if (mid > g.r - 2) {
      // In through the ring, and not right in front of the boat.
      const a = Math.atan2(m.z - g.cz, m.x - g.cx), there = Math.max(0, mid - g.r) / Math.max(4, m.speed), its = Math.atan2(b.z - g.cz, b.x - g.cx) + b.speed / g.r * there;
      const gap = wrapPi(a - its) * g.r, wait = gap > -14 && gap < 26 && mid > g.r + 4, turn = wrapPi(Math.atan2(g.cz - m.z, g.cx - m.x) - m.yaw);
      return { steer: clamp(turn * 2.2, -1, 1), throttle: m.speed < (wait ? 3 : 12) ? (wait ? .2 : .8) : 0, brake: wait && m.speed > 4 ? .7 : 0, weight: 0 };
    }
    const now = Math.hypot(dx, dz), ram = plan === 'ram' && !act.misses;
    // The place beside it on the inside, aimed at half a second ahead: level first, a little further in, and then closer. Or right into its side.
    const wide = ram ? 0 : now > 9 ? 7.5 : now > 6 ? 5 : 3.5, v = b.speed * (g.r - wide) / g.r;
    const spot = (s: number) => { const a = (act.boat.s + b.speed * s) / g.r; return [g.cx + Math.cos(a) * (g.r - wide), g.cz + Math.sin(a) * (g.r - wide)]; };
    const [px, pz] = spot(0), far = Math.hypot(px - m.x, pz - m.z), [tx, tz] = spot(.55 + Math.min(1.6, far / 14));
    const turn = wrapPi(Math.atan2(tz - m.z, tx - m.x) - m.yaw), along = (px - m.x) * Math.cos(b.yaw) + (pz - m.z) * Math.sin(b.yaw);
    if (ram) return { steer: clamp(turn * 2.4, -1, 1), throttle: Math.abs(turn) < .6 ? 1 : .5, brake: 0, weight: 0 };
    const want = v + clamp(along, -3, far > 8 ? 5 : 2.5) * .9;
    return { steer: clamp(turn * 2.4, -1, 1), throttle: clamp(.35 + (want - m.speed) * .35, 0, 1), brake: along < -4 ? .5 : 0, weight: 0 };
  };
  /** What his thumbs make of it, a little later and not quite like that. */
  const hands = (): Controls => {
    if (n++ % 6 === 0) {
      const w = mind(); sway = clamp(sway + (r() - .5) * .3 - sway * .06, -.4, .4);
      hand = { ...w, steer: clamp(w.steer + (sway + (r() - .5) * .2) * h.shake, -1, 1), throttle: clamp(w.throttle * (1 + (r() - .5) * .5 * h.shake), 0, 1) };
    }
    line.push(hand); return line.length > h.late ? line.shift()! : line[0];
  };
  const look = () => {
    t += 1 / 60;
    if (act.aboard) { if (out.on < 0) out.on = t; out.heavy = Math.max(out.heavy, m.two); }
    if (act.at !== was) { if (act.at === 'wet') out.falls++; was = act.at; }
    if (act.at === 'wet' && act.she?.pose === 'swim') out.swam = true;
    if (bay.mark && !out.signs.includes(bay.mark.word)) out.signs.push(bay.mark.word);
    // How long there is nothing to hear between the engine and her next words.
    if (act.at === 'quiet' && !act.roar) { quiet += 1 / 60; if (!out.hush && face.all('voice').at(-1)?.includes('There. Quiet.')) out.hush = quiet; }
    if (plan === 'wait' && act.at === 'ride' && !waited && t > out.on + 6) { waited = true; soon(); }
    return !bay.acts.now || (cut > 0 && out.on > 0 && t > out.on + cut);
  };
  ride(200, hands, look);
  if (cut) bay.stop();
  out.state = bay.acts.state; out.secs = out.on < 0 ? 0 : t - out.on; out.words = face.all('voice'); out.money = save.carry + save.cash - money;
  if (out.state === 'no') soon();
  out.gone = ride(150, hands, () => !bay.scripts.size);
  return out;
}
/** On his way there, a little way off. Everything from the time before is gone. */
function near(x: number, z: number, d: number, from: number) {
  for (const s of [...bay.scripts]) s.cut();
  const X = x + Math.cos(from) * d, Z = z + Math.sin(from) * d;
  bay.put(X, Z, from + Math.PI, 12); bay.riding = true; ride(.5);
}
const thursday = (turn = 0) => near(-360, 1040, 150, -1.2 + turn);
const left = () => [sim.rivals.filter(r => !r.off).length, sim.helms.length, sim.people.length, face.playing.length, bay.mark ? 1 : 0, Object.keys(bay.out).length].join(' ');
const say = (n: string, s: Seen) => {
  const on = `${s.secs.toFixed(0)} s from her climbing on, ${s.falls} times in the water`;
  console.log(`${n}: ${s.state}, ${on}, quiet for ${s.hush.toFixed(1)} s, all gone after ${s.gone.toFixed(0)} s`);
};
const clean = (s: Seen) => s.gone < 150 && m.two === 0 && !sim.viewOf(m)?.back;

ride(.1);
const before = left();
if (process.argv[2] === 'many') {
  for (const [name, h] of [['good', GOOD], ['shaky', SHAKY]] as const) for (let i = 1; i <= Number(process.argv[3] ?? 4); i++) {
    thursday(i * .3 % 1.2 - .6); say(` ${name} ${i}`, play(h, i, { story: true }));
  }
  done();
}

console.log('ridden well');
const good = [1, 4].map(i => { thursday(i * .3 % 1.2 - .6); const s = play(GOOD, i, { story: true }); say(` ${i}`, s); return s; });
check('he has it, and in under 45 seconds', good.every(s => s.state === 'won' && s.secs < 45), good.map(s => s.secs.toFixed(0)).join(' '));
check('at the first try', good.every(s => s.falls === 0));
const said = (w: string) => good.filter(s => s.words.some(q => q.includes(w))).length;
const told = ['a seat', 'Once.', 'inside the circle', 'There. Quiet.'].every(w => said(w) === 2) && said('Hold it there') > 0;
check('she says where to go and what to do', told, good[0].words.join(' | '));
check('and it is marked', ['Stop beside her', 'Inside the circle', 'Level with it'].every(w => good.every(s => s.signs.includes(w))), good[0].signs.join(', '));
check('the ski is heavier with her on it, and then no more', good.every(s => s.heavy > .9) && clean(good[1]));
check('when the engine stops it is quiet for a moment', good.every(s => s.hush > 1.8 && s.hush < 5), good.map(s => s.hush.toFixed(1)).join(' '));
check('it is written down', bay.deed('runaway') === 'saved' && good.every(s => s.money === 0), bay.deed('runaway'));

console.log('with a shaking thumb');
const some = [1, 3].map(i => { thursday(i * .3 % 1.2 - .6); const s = play(SHAKY, i, { story: true }); say(` ${i}`, s); return s; });
check('he has it by the second try at the latest', some.every(s => s.state === 'won' && s.falls < 2), some.map(s => s.falls).join(' '));

console.log('right into its side');
thursday(); const hard = play(GOOD, 5, { story: true }, 'ram'); say(' ram', hard);
check('she is in the water, swims, and says so', hard.falls > 0 && hard.swam && hard.words.some(w => w.includes('Come and get me')));
check('he fetches her and has it after all', hard.state === 'won' && clean(hard));

console.log('too late');
thursday(); const late = play(GOOD, 6, { story: true }, 'wait'); say(' late', late);
check('it finds something, and she says so', late.state === 'lost' && late.words.at(-1)!.includes("Nobody's paying"), late.words.at(-1));
check('that is written down too', bay.deed('runaway') === 'sunk' && clean(late));

console.log('he rides off');
thursday(); const pass = play(GOOD, 7, { story: true }, 'pass'); say(' without her', pass);
check('that is his no', pass.state === 'no' && pass.on < 0 && bay.deed('runaway') === 'ignored');
thursday(); const leave = play(GOOD, 8, { story: true }, 'leave'); say(' with her on the back', leave);
check('she does not go along', leave.state === 'no' && leave.on > 0 && clean(leave));

console.log('broken off');
thursday(); const cut = play(GOOD, 9, { story: true }, 'help', 4); say(' cut', cut);
check('it is all gone at once', cut.state === 'over' && cut.gone < .1 && clean(cut));

console.log('a later day');
Object.assign(save, { week: 1, day: 2 }); delete save.deeds.runaway;
const act = bay.acts.acts.find(a => a.key === 'round') as Round, count = { n: 1, last: 'won', off: 0 } as const;
near(-600, -360, 420, -.5); const early = act.fits(bay, count); save.week = 2; const fits = act.fits(bay, count);
check('from the second week on, when he is not too near', early === 0 && fits > 0, `${early} ${fits}`);
near(-600, -360, 200, -.5); const later = play(GOOD, 4, {}); say(' later', later);
check('there is money in it', later.state === 'won' && later.money === 150 && clean(later), later.money);
check('nothing of what she says is only for the first time', !later.words.some(w => w.includes('Once.')));
near(-600, -360, 420, -.5); check('once a week', act.fits(bay, count) === 0);
ride(1);
check('nothing is left on the water', left() === before, `${left()} (before: ${before})`);
done();
