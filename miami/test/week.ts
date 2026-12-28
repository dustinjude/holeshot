// Plays the week's story the way somebody plays who does what the marker says: node --experimental-strip-types --no-warnings test/week.ts [from] [until] [answers] [n] [log]
//   from, until: the first beat, and the one it stops before ("done" for the end)      answers: what he says where there is a choice, with commas: new,no,shoes+in
//   n: which robot (0 clean, 1 and up with shaky thumbs)                               log: write down everything that was asked of the page
import { stand } from './stand.ts';
import { clamp, wrapPi, type Controls } from '../src/core/types.ts';
import { BEATS } from '../src/story/beats.ts';
import { type Scene } from '../src/game/bay.ts';

const [from = 'start', until = 'done', answers = 'new', no = '0', log = ''] = process.argv.slice(2), first = BEATS.find(q => q.key === from) ?? BEATS[0];
const wants = answers.split(/[,+]/);
const { bay, face, ride, at, save, sim } = await stand({ step: first.key, day: first.day, light: first.light, ...(from === 'start' ? {} : { cash: 370, met: ['kesia', 'linwood', 'renan'] }) });
let bad = 0;
const ok = (is: boolean, what: string, more: unknown = '') => { if (!is) bad++; console.log(is ? '  ok  ' : '  BAD ', what, more); };
if (from !== 'start') { for (const w of ['new', 'old', 'county']) if (wants.includes(w)) bay.did('ring', w, true); bay.stop(); bay.put(-200, 160, 3); }
if (first.tied) bay.docks.tie({ key: 'home', name: 'Your dock', x: -80.4, z: -111.4, yaw: 115 * Math.PI / 180, near: 10 });

// What he answers: the first of his answers that is on the buttons, else the last button (the way out of a question that can be asked again).
const scenes = new Map<Scene, string>();
face.answer = s => {
  if (!scenes.has(s)) scenes.set(s, s.asks?.length ? (s.asks.find(a => !a.off && wants.includes(a.to)) ?? s.asks.find(a => !a.off) ?? s.asks[0]).to : '');
  return scenes.get(s)!;
};
face.peg = w => w.pegs.find(p => p.key === 'wheel-1' && p.is === 'has')?.key ?? '';

// Shaky thumbs: a steering error that wanders, a throttle that is not always all the way open.
const shaky = Number(no); let wander = 0, seed = 7 + shaky * 13;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
const away = [[-1180, 900], [1300, 200], [-700, 1500], [600, 1300]] as const; let run = 0;
const player = (): Controls => {
  const m = bay.me, k = bay.mark, beat = bay.week.now?.key ?? '';
  if (bay.docks.tied) return { steer: 0, throttle: bay.docks.stay || bay.docks.going || face.reading ? 0 : 1, brake: 0, weight: 0 };
  let c: Controls;
  const d = k ? Math.hypot(k.x - m.x, k.z - m.z) : 0;
  if (bay.racing.on) { const g = bay.racing.buoy; c = g ? at(g.x + g.gx * 7, g.z + g.gz * 7, 1) : at(m.x + 50, m.z, 1); if (bay.racing.crew.state === 'line' && bay.racing.crew.t < .2) c = { ...c, throttle: 0 }; }
  else if (bay.law.on && !(k && ['The flats', 'Come alongside', 'Stay near her'].includes(k.word))) { const [x, z] = away[run % away.length]; if (Math.hypot(x - m.x, z - m.z) < 120) run++; c = at(x, z, 1); }
  else if (k?.word === 'Stay with her' || k?.word === 'Stay near her') c = at(k.x, k.z + 22, d > 60 ? 1 : .6, d < 45);
  else if (beat === 'round' && sim.helms.length && (!k || k.word === 'Level with it')) {
    // Beside the boat that goes round by itself, as fast as it is. The marker is gone while he is where it wants him.
    const b = sim.helms[0].b, u = Math.cos(b.yaw), w = Math.sin(b.yaw), left = (b.x - m.x) * u + (b.z - m.z) * w;
    c = { ...at(b.x - w * 3.8 + u * 6, b.z + u * 3.8 + w * 6), throttle: clamp(.4 + (b.speed + clamp(left, -3, 4) - m.speed) * .3, 0, 1) };
  }
  else if (k) c = at(k.x, k.z, k.word === 'Get his eye' ? 1 : .92, ['Home', 'The strip', 'The islands', 'Come alongside', 'The start', 'In the water', 'Back to the grey boat', 'Stop beside her'].includes(k.word));
  else if (beat === 'crew') { const a = bay.racing.crew.near(400)[0]; c = a ? at(a.ski.x + Math.sin(a.ski.yaw) * 4, a.ski.z - Math.cos(a.ski.yaw) * 4, 1) : at(-838, 662); }
  else if (beat === 'dusk') { const t = wrapPi(205 * Math.PI / 180 - m.yaw); c = { steer: clamp(t * 2, -1, 1), throttle: Math.abs(t) < .3 ? 1 : .35, brake: 0, weight: 0 }; }
  else c = at(-300, 700, .6);
  if (shaky) { wander = clamp(wander + rnd() * .12 - wander * .01, -.35, .35); c = { ...c, steer: clamp(c.steer + wander, -1, 1), throttle: c.throttle * (.85 + rnd() * .3) }; }
  return c;
};
let step = save.step, since = sim.t, longest = 0;
const start = performance.now(), told: string[] = [], over = () => save.step === until || save.step === 'done';
ride(2400, player, () => {
  if (save.step !== step) { told.push(`${step} ${(sim.t - since).toFixed(0)} s`); longest = Math.max(longest, sim.t - since); step = save.step; since = sim.t; }
  return over() || performance.now() - start > 105e3;
});
console.log(told.join(', '), '| in all', sim.t.toFixed(0), 's, took', ((performance.now() - start) / 1000).toFixed(0), 's');
if (log) for (const a of face.log) console.log(a.t.toFixed(1).padStart(6), a.kind.padEnd(6), a.what);
ok(over(), 'it comes to its end', save.step);
ok(longest < 400, 'no part of it takes too long', longest.toFixed(0));
ok(!sim.people.length && !sim.helms.length, 'nothing is left on the water', `${sim.people.length} people, ${sim.helms.length} boats`);
const going = face.playing.filter(n => !['ratchet', 'horn', 'horn2', 'horn5', 'surprise', 'cheer', 'splash', 'lift'].includes(n));   // those end by themselves
ok(!going.length, 'nothing goes on sounding', going.join(' '));
ok(bay.me.two === 0 && !sim.viewOf(bay.me)?.back, 'nobody is left on his back seat');
console.log('money', save.cash, 'on him', save.carry, 'owes', JSON.stringify(save.owes), 'deeds', Object.entries(save.deeds).map(([k, d]) => `${k} ${d.is}`).join(', '));
console.log(bad ? `${bad} BAD` : 'all passed');
process.exitCode = bad ? 1 : 0;
