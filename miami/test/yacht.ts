// The white yacht, played by a robot: she comes by out of his sight wherever he is, her wake throws him high enough for the money, riding off keeps it, his nose loses it,
// a shaky thumb gets something as well, and nothing of it is left on the water afterwards.
import { check, done } from './node.ts';
import { HANDS, stand } from './stand.ts';
import { clamp, KNOT, MPH, rng, wrapPi, type Boat } from '../src/core/types.ts';

const { bay, face, sim, save, ride } = await stand({ step: 'x', light: 'dusk' });
const m = bay.me, r = rng(9), act = bay.acts.acts.find(a => a.key === 'yacht')!;
const count = () => [sim.rivals.filter(q => !q.off).length, sim.helms.length, sim.people.length, bay.mark ? 1 : 0, Object.keys(bay.out).length].join();
const clean = count();
/** The one that has been brought here for this. */
const hers = () => (act as unknown as { y: Boat | null }).y;
const said = () => face.all('say');
const pot = () => Number((bay.acts.board()?.clock ?? '$0').slice(1));

/** Starts it at a place. Gives the yacht. */
function start(x: number, z: number, deg: number, given: Record<string, unknown> = {}) {
  bay.stop(); face.log.length = 0; delete save.deeds.yacht; save.carry = 0;
  bay.put(x, z, deg * Math.PI / 180, 15); ride(.4, { ...HANDS, throttle: .6 });
  bay.acts.start('yacht', given);
  return hers();
}

// ---- she comes ----
let nowhere = '', seen = 0;
for (const [name, x, z, h] of [['downtown', -900, 300, 190], ['south bay', -560, 1080, 150], ['north bay', -215, -640, 270], ['the islands', 0, -640, 270], ['marina', 620, 120, 40], ['the cut', 700, 430, 22],
  ['ocean', 1500, 700, 200], ['the key', 583, 1134, 200], ['west', -1270, -480, 270], ['port', -605, -214, 205]] as [string, number, number, number][]) {
  const y = start(x, z, h, { most: 40 });
  if (!y) nowhere += name + ' '; else if (Math.hypot(y.x - m.x, y.z - m.z) < 170) seen++;
}
check('wherever he is on his way home, she is on the water somewhere', !nowhere, nowhere);
check('and never appears next to him', !seen);

// ---- he jumps ----
interface Jump { secs: number; nose: boolean }
/** Rides behind her, crosses her wake at an angle, comes round and does it again. `greedy`: never goes away with the money. `lean`: how he holds his weight in the air. */
function play(o: { mph: number; deg: number; shake?: number; most?: number; greedy?: boolean; lean?: number; secs?: number }) {
  const y = start(-900, 300, 190, { most: o.most ?? 160 })!, jumps: Jump[] = [], shake = o.shake ?? 0, v = o.mph * MPH;
  // Behind her already, so that no time is lost on the way there.
  bay.put(y.x - Math.cos(y.yaw) * 120, y.z - Math.sin(y.yaw) * 120, y.yaw, 20);
  let across = false, side = 1, noise = 0, up = 0, n = 0, slow = 99, rail = 0;
  const t = ride(o.secs ?? 60, () => {
    const c = Math.cos(y.yaw), s = Math.sin(y.yaw), dx = m.x - y.x, dz = m.z - y.z, u = dx * c + dz * s, w = dz * c - dx * s;
    n++; slow = Math.min(slow, y.speed); rail = Math.max(rail, sim.people.length);
    let want = y.yaw + side * o.deg * Math.PI / 180;
    if (!across) {
      const to = clamp(u + 25, -85, -40); want = Math.atan2(y.z + s * to - m.z, y.x + c * to - m.x);
      if (Math.abs(w) < 7 && u < -30 && u > -110 && m.speed > v * .85 && Math.abs(wrapPi(m.yaw - y.yaw)) < 1.2) { across = true; side = Math.sign(wrapPi(m.yaw - y.yaw)) || 1; }
    } else if (Math.abs(w) > (pot() && !o.greedy ? 95 : 40) && m.air === 0) across = false;
    if (m.air > 0) up = m.air; else if (up > 0) { if (up > .4) jumps.push({ secs: up, nose: m.hits.some(h => h.kind === 'stuff') }); up = 0; }
    noise += (r() - .5) * shake * .5 - noise * .06;
    return { steer: clamp(wrapPi(want - m.yaw) * 2.2 + noise, -1, 1), throttle: m.speed < v ? (shake && Math.sin(n * .013) > .6 ? .35 : 1) : 0, brake: 0, weight: m.air > .15 ? o.lean ?? 0 : 0 };
  }, () => !bay.acts.now);
  return { t, jumps, slow, rail, best: Math.max(0, ...jumps.map(j => j.secs)), end: bay.acts.state, got: save.carry };
}
const tell = (q: ReturnType<typeof play>) => `${q.end}, $${q.got} after ${q.t.toFixed(0)} s; in the air ${q.jumps.map(j => j.secs.toFixed(2) + (j.nose ? ' on the nose' : '')).join(', ')}`;
let high = 0;
for (const [mph, deg] of [[55, 45], [55, 35], [65, 45]]) {
  const q = play({ mph, deg }); high = Math.max(high, q.best);
  // Too fast is a gamble: the money may be gone again before he is far enough off.
  check(`${mph} mph at ${deg} degrees: worth it, and riding off makes it his`, q.best > .7 && (mph > 60 ? q.end === 'lost' || q.got >= 20 : q.end === 'won' && q.got >= 20), tell(q));
  if (deg === 45 && mph === 55) {
    check('she keeps her eleven knots whatever he does', q.slow > 10.5 * KNOT, `${(q.slow / KNOT).toFixed(1)} knots`);
    check('some of those on board come to the rail', q.rail === 3, q.rail);
    check('one number, and what it is for', said().some(l => /^\$\d+ \/ \d\.\d\d s$/.test(l)) && said().some(l => l.startsWith('+$')), said().join(' | '));
    check('once a night', act.fits(bay, bay.acts.count('yacht')) === 0 && save.deeds.yacht.is === 'won');
  }
}
{ const q = play({ mph: 55, deg: 45, shake: 1.2 }); high = Math.max(high, q.best); check('a shaky thumb gets something as well', q.best > .7 && (q.end !== 'won' || q.got >= 20), tell(q)); }
{ const q = play({ mph: 45, deg: 45, most: 40, greedy: true, secs: 45 }); check('never more than it may pay this time', q.got <= 40 && Math.max(0, ...said().filter(l => l.startsWith('$')).map(l => Number(l.slice(1).split(' ')[0]))) <= 40, tell(q)); }
{
  // He has some, and wants more; and holds the nose down in the air.
  const q = play({ mph: 55, deg: 45, greedy: true, lean: 1, secs: 75 }), had = said().some(l => /^\$[1-9]/.test(l));
  check('on the nose: gone', q.end === 'lost' ? q.got === 0 && said().includes('$0 / Landed on the nose') : !had && q.got === 0, tell(q));
}

// ---- and does not ----
{
  const y = start(-900, 300, 190)!;
  bay.put(y.x + Math.cos(y.yaw) * 30 - Math.sin(y.yaw) * -34, y.z + Math.sin(y.yaw) * 30 + Math.cos(y.yaw) * -34, y.yaw, 6);
  const t = ride(130, () => { const w = wrapPi(y.yaw - m.yaw); return { ...HANDS, steer: clamp(w * 2, -1, 1), throttle: m.speed < y.speed ? .5 : 0 }; }, () => !bay.acts.now);
  check('riding along beside her without a jump: she goes on, and nothing comes of it', bay.acts.state === 'no' && save.carry === 0 && !save.deeds.yacht, `${bay.acts.state} after ${t.toFixed(0)} s`);
}
{
  // Broken off by a race with the money still on the screen.
  const y = start(-900, 300, 190)!; (act as unknown as { pot: number }).pot = 80; ride(.1); bay.race(); ride(.5);
  check('broken off by a race with money on the screen: it is his', save.carry === 80 && bay.busy === 'race' && !!y, `$${save.carry}`);
}
bay.stop(); ride(1);
check('nothing is left', count() === clean, count());
console.log('   ', (performance.now() / 1000).toFixed(1), 's for', sim.t.toFixed(0), `s on the water, longest jump ${high.toFixed(2)} s`);
done();
