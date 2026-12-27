// Plays Thursday from the port to the night, the way somebody plays who does what the marker says: node --experimental-strip-types --no-warnings test/thursday.ts [beat] [answer] [n] [log]
//   beat: begin at this one        answer: what he says about the ring: new, old or county        n: which robot (0 clean, 1 and up with shaky thumbs)
import { stand } from './stand.ts';
import { clamp, wrapPi, type Controls } from '../src/core/types.ts';
import { THURSDAY } from '../src/story/thursday.ts';

const [from = 'start', answer = 'new', no = '0', log = ''] = process.argv.slice(2), first = THURSDAY.find(q => q.key === from) ?? THURSDAY[0];
const { bay, face, ride, at, save, sim } = await stand({ step: first.key, light: first.light });
let bad = 0;
const ok = (is: boolean, what: string, more: unknown = '') => { if (!is) bad++; console.log(is ? '  ok  ' : '  BAD ', what, more); };
if (from !== 'start') { bay.stop(); bay.put(-200, 160, 3); }
if (from === 'dusk') bay.docks.tie({ key: 'home', name: 'Your dock', x: -80.4, z: -111.4, yaw: 115 * Math.PI / 180, near: 10 });
face.answer = s => s.asks?.find(a => a.to === answer)?.to ?? s.asks?.[0]?.to ?? '';
face.peg = w => w.pegs.find(p => p.key === 'wheel-1' && p.is === 'has')?.key ?? '';

// Shaky thumbs: a steering error that wanders, a throttle that is not always all the way open.
const shaky = Number(no); let wander = 0, seed = 7 + shaky * 13;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
const away = [[-1180, 900], [1300, 200], [-700, 1500], [600, 1300]] as const; let run = 0;
const player = (): Controls => {
  const m = bay.me, k = bay.mark;
  if (bay.docks.tied) return { steer: 0, throttle: bay.docks.stay || bay.docks.going || face.reading ? 0 : 1, brake: 0, weight: 0 };
  let c: Controls;
  if (bay.law.on) { const [x, z] = away[run % away.length]; if (Math.hypot(x - m.x, z - m.z) < 120) run++; c = at(x, z, 1); }
  else if (k) c = at(k.x, k.z, .92, k.word === 'Home' || k.word === 'The strip');
  else if (bay.week.now?.key === 'crew') { const a = bay.racing.crew.near(400)[0]; c = a ? at(a.ski.x + Math.sin(a.ski.yaw) * 4, a.ski.z - Math.cos(a.ski.yaw) * 4, 1) : at(-838, 662); }
  else if (bay.week.now?.key === 'dusk') { const t = wrapPi(205 * Math.PI / 180 - m.yaw); c = { steer: clamp(t * 2, -1, 1), throttle: Math.abs(t) < .3 ? 1 : .35, brake: 0, weight: 0 }; }
  else c = at(-300, 700, .6);
  if (shaky) { wander = clamp(wander + rnd() * .12 - wander * .01, -.35, .35); c = { ...c, steer: clamp(c.steer + wander, -1, 1), throttle: c.throttle * (.85 + rnd() * .3) }; }
  return c;
};
let step = save.step, since = sim.t, longest = 0;
const start = performance.now(), told: string[] = [];
ride(1100, player, () => {
  if (save.step !== step) { told.push(`${step} ${(sim.t - since).toFixed(0)} s`); longest = Math.max(longest, sim.t - since); step = save.step; since = sim.t; }
  return save.step === 'done' || performance.now() - start > 105e3;
});
console.log(told.join(', '), '| in all', sim.t.toFixed(0), 's, took', ((performance.now() - start) / 1000).toFixed(0), 's');
if (log) for (const a of face.log) console.log(a.t.toFixed(1).padStart(6), a.kind.padEnd(6), a.what);
ok(save.step === 'done', 'the evening comes to its end', save.step);
ok(longest < 240, 'no part of it takes longer than four minutes', longest.toFixed(0));
ok(!sim.people.length && !sim.helms.length, 'nothing is left on the water', `${sim.people.length} people, ${sim.helms.length} boats`);
ok(!face.playing.length, 'nothing goes on sounding', face.playing.join(' '));
ok(bay.deed('ring') === answer || from === 'dusk' || from === 'ship' || from === 'nine', 'what he said about the ring is remembered', bay.deed('ring'));
ok(save.cash >= 300 && save.cash <= 600, 'the money comes out as it should', `$${save.cash}`);
console.log(bad ? `${bad} BAD` : 'all passed');
process.exitCode = bad ? 1 : 0;
