// Kesia at the gap, played from start to end: hands that ride well, hands that shake, hands that are asleep, somebody who turns away, later days with money in it, and one that
// is broken off. What matters: she comes up and stays level without touching anything, speaks only once he has seen her, points at the gap; nobody can feel the scales being
// held; the post wears the winner's colour; and she is gone behind something, not switched off.
//   node --experimental-strip-types test/look.ts          everything, about a minute
//   node --experimental-strip-types test/look.ts port 20  so many races at the bridge with each pair of hands, for the balance
import { check, done } from './node.ts';
import { stand } from './stand.ts';
import { clamp, rng, wrapPi, type Controls } from '../src/core/types.ts';
import { type Ski } from '../src/core/craft.ts';
import { type Look } from '../src/game/acts/look.ts';
import { before, GAPS, gapOf, type Before } from '../src/game/gaps.ts';
import { seen } from '../src/game/mate.ts';
import { LOOKS } from '../src/gfx/skis/looks.ts';

/** How somebody rides: how much the thumb shakes, how far the throttle is open while she talks, how long until it is wide open once she has gone, and how wide that is. */
interface Hands { noise: number; cruise: number; late: number; gas: number }
const CLEAN: Hands = { noise: .03, cruise: 1, late: 0, gas: 1 }, SHAKY: Hands = { noise: .16, cruise: .8, late: .45, gas: 1 };
const SLEEPY: Hands = { noise: .2, cruise: .55, late: 1.3, gas: .9 }, HALF: Hands = { noise: .03, cruise: .8, late: .2, gas: .6 };
const rides = await stand({ step: 'x' }), { bay, face, ride, sim, save } = rides, m = bay.me;
// No patrol: whether it comes by is chance, and it is not what this is about.
(bay.law as unknown as { tick: () => void }).tick = () => {};

/** What a race looked like from his ski. */
interface Seen {
  state: string; words: string; by: number; first: number; level: number[]; point: number; knocks: string[]; fault: number;
  gone: number; hidden: boolean; money: number; look: string;
}
type Open = { at: string; side: number; her: Ski | null; q: Before; mine: number; hersAt: number };
/** One race. `away`: he turns his back on her when she has said what it is about. `cut`: the ride is broken off after so many seconds. */
function race(h: Hands, seed: number, given: Record<string, unknown>, away = false, cut = 0): Seen {
  const luck = rng(seed * 31 + 9), r = rng(seed * 77 + 5); Math.random = luck;
  const money = save.carry + save.cash;
  const out: Seen = { state: '', words: '', by: 0, first: 0, level: [], point: 9, knocks: [], fault: 0, gone: 0, hidden: true, money: 0, look: '' };
  face.log.length = 0;
  let t = 0, went = -1, sway = 0, aim = 0, inView = 0, push = -9;
  bay.acts.start('look', given);
  const act = bay.acts.now as unknown as Open, her = act.her!, port = !!given.first;
  out.look = LOOKS[sim.viewOf(her)?.look ?? 0].name;
  const hands = (): Controls => {
    if (went < 0 && act.at === 'go') went = t;
    sway = (sway + (r() - .5) * .5) * .97; if (r() < .01) aim = (r() - .5) * (port ? 10 : 1.4) * (h.noise > .1 ? 1 : .2);
    const q = act.q, left = (q.x - m.x) * q.tx + (q.z - m.z) * q.tz, on = left > 14 || port ? 0 : 30, mine = port ? 0 : -2.4 * act.side;
    let to = Math.atan2(q.z + q.tx * mine + q.tz * on + aim - m.z, q.x - q.tz * mine + q.tx * on - m.x);
    if (away && (act.at === 'dare' || went >= 0)) to = Math.atan2(q.tz, q.tx) + 2.4;
    return { steer: clamp(wrapPi(to - m.yaw) * 2.2 + sway * h.noise * 4, -1, 1), throttle: went < 0 || t - went < h.late ? h.cruise : h.gas, brake: 0, weight: 0 };
  };
  const look = () => {
    t += 1 / 60;
    for (const s of [her, m]) for (const k of s.hits) if (['ski', 'boat', 'wall', 'dock'].includes(k.kind) && k.force > .3 && (s === her || bay.acts.now)) {
      out.knocks.push(`${s === her ? 'she' : 'he'} ${k.kind} ${k.force.toFixed(2)} at ${t.toFixed(1)}`);
      // What she runs into right after he has ridden into her is his doing.
      if (k.kind === 'ski') push = t; else if (s === her && t - push > 1.5) out.fault++;
    }
    if (!bay.acts.now) return;
    const c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = her.x - m.x, dz = her.z - m.z, a = dx * c + dz * s, o = Math.abs(dz * c - dx * s);
    if (a > -3) inView += 1 / 60;
    if (!out.first && face.all('voice').length) out.first = inView;
    if (act.at === 'talk' || act.at === 'dare') {
      out.level.push(Math.hypot(Math.max(0, Math.abs(a) - 3), o));
      const p = sim.viewOf(her)?.point; if (p !== undefined) out.point = Math.abs(wrapPi(p - Math.atan2(act.q.z - her.z, act.q.x - her.x)));
    }
  };
  if (cut) { ride(cut, hands, () => { look(); return false; }); bay.stop(); }
  else ride(60, hands, () => { look(); return !bay.acts.now; });
  out.state = bay.acts.state; out.words = face.all('say').filter(w => w.includes('irst')).join(' | '); out.money = save.carry + save.cash - money;
  if (act.mine && act.hersAt) out.by = act.hersAt - act.mine;
  // And then until she is gone.
  const here = () => sim.rivals.some(q => !q.off && q.ski === her);
  let x = her.x, z = her.z;
  out.gone = ride(90, () => ({ ...hands(), steer: 0, throttle: .5 }), () => { look(); if (!here()) return true; x = her.x; z = her.z; return false; });
  out.hidden = !seen(bay, x, z) || !!cut;
  return out;
}
/** To the port as the game begins: he has just opened the throttle. */
function port(seed: number) {
  delete save.marks.port; for (const s of [...bay.scripts]) s.cut();
  bay.go('port'); bay.riding = true; ride(1 + seed * .37); ride(8, rides.at(-885, -303), () => m.speed > 2.5);
}
const mid = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0;
const left = () => [sim.rivals.filter(r => !r.off).length, sim.helms.length, sim.people.length, face.playing.length, bay.mark ? 1 : 0, Object.keys(bay.out).length].join(' ');
const say = (n: string, s: Seen) => {
  const talks = `${mid(s.level).toFixed(1)} m away while she talks (${Math.min(...s.level).toFixed(1)} to ${Math.max(...s.level).toFixed(1)})`;
  const by = s.by ? ` by ${s.by.toFixed(2)} s` : '', knocks = s.knocks.length ? `, ${s.knocks.join(', ')}` : '';
  console.log(`${n}: ${s.state}${by}, first words after ${s.first.toFixed(1)} s in the picture, ${talks}, gone after ${s.gone.toFixed(0)} s${knocks}`);
};

ride(.1);
const before0 = left();
if (process.argv[2] === 'port') {
  const n = Number(process.argv[3] ?? 10), from = Number(process.argv[4] ?? 0);
  for (const [name, h] of [['clean', CLEAN], ['shaky', SHAKY], ['sleepy', SLEEPY]] as const) {
    if (process.argv[5] && process.argv[5] !== name) continue;
    const l = Array.from({ length: n }, (_, i) => { port(from + i); return race(h, from + i, { first: true }); });
    const won = l.filter(s => s.state === 'won').length, by = l.map(s => s.by.toFixed(2)).join(' ');
    console.log(`${name}: ${won} of ${n} won, ahead by ${by}, ${l.flatMap(s => s.knocks).join(', ') || 'nothing touched'}`);
  }
  process.exit(0);
}

console.log('the first one, ridden well');
const good = [1, 5, 8].map(i => { port(i); const s = race(CLEAN, i, { first: true }); say(` race ${i}`, s); return s; });
check('he wins most of them', good.filter(s => s.state === 'won').length >= 2);
check('she speaks only once he has seen her for a moment', good.every(s => s.first > .8 && s.first < 5), good.map(s => s.first.toFixed(1)).join(' '));
check('she rides about five metres off while she talks', good.every(s => mid(s.level) > 4 && mid(s.level) < 7 && Math.min(...s.level) > 2.6 && Math.max(...s.level) < 9));
check('and points at the gap', good.every(s => s.point < .05));
check('nobody touches anything', good.every(s => !s.knocks.length), good.flatMap(s => s.knocks).join(', '));
check('she says all of it', face.all('voice').length === 4, face.all('voice').join(' | '));
check('no money in it', good.every(s => s.money === 0));
check('the post wears his colour', save.marks.port === 'you' && sim.bands.length === 1 && sim.bands[0].colour === '#14dfe0', JSON.stringify(save.marks));
check('she is gone behind something, not switched off', good.every(s => s.hidden && s.gone > 2 && s.gone < 40), good.map(s => s.gone.toFixed(0)).join(' '));

console.log('with a shaking thumb, and half asleep');
const some = [2, 4, 7].map(i => { port(i); const s = race(SHAKY, i, { first: true }); say(` race ${i}`, s); return s; });
check('it is close either way', some.every(s => s.by && Math.abs(s.by) < .8), some.map(s => s.by.toFixed(2)).join(' '));
check('she runs into nothing of her own doing', [...good, ...some].every(s => !s.fault), some.flatMap(s => s.knocks).join(', '));
port(3); const slow = race(SLEEPY, 3, { first: true }); say(' race 3', slow);
check('asleep he is beaten, but not by much', slow.state === 'lost' && slow.by < 0 && slow.by > -1.3);
check('and the post is hers', save.marks.port === 'kesia' && sim.bands[0]?.colour === '#ffe327');

console.log('he turns away');
port(6); const no = race(CLEAN, 6, { first: true }, true); say(' race 6', no);
check('that is his no', no.state === 'no' && save.marks.port === 'kesia');
check('she goes alone and says what she has to say', face.all('voice').length === 4 && no.gone < 60);

console.log('later days');
Object.assign(save, { carry: 60, cash: 200 }); save.acts.look = { n: 3, last: 'won', off: 0 }; delete save.deeds.look;
const act = bay.acts.acts.find(a => a.key === 'look') as Look, gap = gapOf('eight')!, q = before(gap, 326, -600);
const there = (back: number) => { bay.put(q.x - q.tx * back, q.z - q.tz * back, Math.atan2(q.tz, q.tx), 24); m.vx = q.tx * 24; m.vz = q.tz * 24; };
let tries = 0, fits = 0;
// Not at every moment: she waits until no boat is about to cross. But within a few seconds.
for (; tries < 20 && !fits; tries++) { there(560 - tries * 7); fits = act.fits(bay, save.acts.look); if (!fits) ride(1); }
bay.put(q.x - q.tx * 520, q.z - q.tz * 520, Math.atan2(-q.tz, -q.tx), 24);
check('it comes up with a gap well ahead of him, and not with his back to it', fits > 0 && act.fits(bay, save.acts.look) === 0, `after ${tries} looks`);
there(520); const one = race(CLEAN, 11, { gap: 'eight' }); say(` ${one.look}`, one);
check('fifty dollars', one.money === (one.state === 'won' ? 50 : -50), one.money); check('on another ski', one.look !== good[0].look && one.look.startsWith('kesia'), one.look);
const eight = one.state === 'won' ? 'you' : 'kesia';
check('that post has its colour, and the first one keeps its own', save.marks.eight === eight && save.marks.port === 'kesia' && sim.bands.length === 2);
there(520); check('once a day', act.fits(bay, save.acts.look) === 0);
// With the throttle half open he loses that one.
Object.assign(save, { carry: 12, cash: 9 }); there(520); const broke = race(HALF, 12, { gap: 'eight' }); say(` ${broke.look}`, broke);
check('never more than he has', broke.state === 'lost' && broke.money === -21 && save.carry === 0 && save.cash === 0, `${broke.state} ${broke.money}`);

console.log('broken off while she talks');
there(520); const cut = race(CLEAN, 13, { gap: 'eight' }, false, 6.5); say(' cut', cut);
check('that is nobody\'s doing', cut.state === 'over' && cut.money === 0 && cut.gone < .1);
ride(2);
check('nothing is left on the water', left() === before0, `${left()} (before: ${before0})`);
// The boats at the docks are laid out by a tool that knows nothing of the gaps (tools/boats/lanes.ts): one of them in the middle of a gap takes it off her list.
const way = act as unknown as { clearTo(b: typeof bay, x: number, z: number, q: Before): boolean };
const raced = GAPS.filter(g => {
  const [ax, az] = g.a, [bx, bz] = g.b, across = Math.atan2(bz - az, bx - ax);
  for (const side of [1, -1]) for (let turn = -.34; turn < .35; turn += .04) for (const d of [250, 320, 390]) {
    const x = (ax + bx) / 2 + Math.cos(across + side * Math.PI / 2 + turn) * d, z = (az + bz) / 2 + Math.sin(across + side * Math.PI / 2 + turn) * d;
    if (sim.world.open(x, z, 6) && way.clearTo(bay, x, z, before(g, x, z))) return true;
  }
  return false;
}).map(g => g.key);
check('seven of the ten gaps can be raced to', raced.length >= 7, raced.join(' '));
check('every gap has its post', GAPS.every(g => Math.min(Math.hypot(g.post.x - g.a[0], g.post.z - g.a[1]), Math.hypot(g.post.x - g.b[0], g.post.z - g.b[1])) < 9));
done();
