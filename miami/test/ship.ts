// The cruise ship, played by a robot: she leaves her quay, he goes down the slot beside her early, late, too late, with a shaky thumb, against her, lies still in it or in
// front of her bow, turns back, or only watches; and nothing of her is left on the water that should not be there.
//   node test/ship.ts          everything
//   node test/ship.ts slot     only the runs down the slot (also: quay, sea)
import { check, done } from './node.ts';
import { HANDS, stand } from './stand.ts';
import { clamp, MPH, rng, wrapPi, type Controls } from '../src/core/types.ts';

const only = process.argv[2] ?? '';
const { bay, face, sim, save, ride, at } = await stand({ step: 'x', light: 'dusk' });
const m = bay.me, W = sim.world, r = rng(5);
const ship = sim.traffic.boats.find(b => b.kind === 'liner2')!, quay = { x: ship.x, z: ship.z, yaw: ship.yaw };
/** Her way as the act has it: metres along it, and metres to the right of it. */
const YAW = 23.3 * Math.PI / 180, C = Math.cos(YAW), S = Math.sin(YAW), HALF = 142, SIDE = 18;
const along = (x: number, z: number) => (x + 288) * C + (z + 14) * S, across = (x: number, z: number) => (z + 14) * C - (x + 288) * S;
const spot = (u: number, v: number): [number, number] => [-288 + C * u - S * v, -14 + S * u + C * v];
/** How much water there is between her side and the shore, so far along her way. */
const wide = (u: number) => { for (let d = 1; d < 120; d++) { const [x, z] = spot(u, -SIDE - d); if (!W.open(x, z, 1.2) || W.depth(x, z) < .5) return d; } return 120; };
/** Half her breadth at the waterline as she is drawn. */
const half = (a: number) => a < 64 ? 17.6 : a < 99 ? 17.7 - (a - 64) * .066 : a < 131 ? 15.4 - (a - 99) * .42 : 0;
/** What is out there because of somebody: skis, steered boats (but for a patrol boat on its way home), people, a marker, whereabouts. */
const home = () => sim.helms.filter(h => h.b.kind === 'patrol').length;
const count = () => [sim.rivals.filter(q => !q.off).length, sim.helms.length - home(), sim.people.length, bay.mark ? 1 : 0, Object.keys(bay.out).length].join();
const ours = () => sim.sea.wakes.tracks.filter(k => (k as { own?: boolean }).own || k === ship.track).length;
const clean = count();
const said = (k: string) => face.log.some(l => l.kind === 'voice' && l.what.includes(k));
const time = () => Number(face.all('say').find(q => / s /.test(q + ' '))?.split(' ')[0] ?? 0);

interface Run { secs: number; state: string; in: number; slow: number; near: number; wall: number; into: number; air: number; jump: number; between: number; best: number }
/** One go at it. She is `at` metres along her way when it begins; he starts behind her, or ahead of her and against her, and holds `mph` as well as his thumbs can. */
function go(o: { at: number; mph: number; against?: boolean; shake?: number; story?: boolean; hands?: (u: number, n: number) => Controls | null; from?: [u: number, v: number]; most?: number }): Run {
  const dir = o.against ? -1 : 1, shake = o.shake ?? 0;
  bay.stop(); face.log.length = 0; bay.voice.stop();
  const u0 = o.from?.[0] ?? o.at - dir * (HALF + 130), v0 = o.from?.[1] ?? -SIDE - Math.min(26, wide(u0) / 2), [x0, z0] = spot(u0, v0);
  bay.put(x0, z0, dir > 0 ? YAW : YAW + Math.PI, o.hands ? 0 : o.mph * MPH);
  bay.acts.start('ship', { story: o.story ?? true, at: o.at });
  const out: Run = { secs: 0, state: '', in: 0, slow: 99, near: 99, wall: 99, into: 0, air: 0, jump: 0, between: 0, best: 0 };
  let n = 0, noise = 0, was = 1e9, wasZ = 0;
  for (; n < 60 * (o.most ?? 60) && bay.acts.now; n++) {
    const u = along(m.x, m.z), v = across(m.x, m.z), her = along(ship.x, ship.z);
    let c = o.hands?.(u, n) ?? null;
    if (!c) {
      // Down the middle of the slot, looking ahead a little further the faster he goes; a shaky thumb wanders and lets go of the throttle now and then.
      const ut = u + dir * (14 + m.speed * .7), [gx, gz] = spot(ut, -SIDE - Math.min(26, Math.min(wide(ut), wide((u + ut) / 2)) / 2));
      noise += (r() - .5) * shake * .5 - noise * .06;
      const lazy = shake && Math.sin(n * .013) > .6 ? .35 : 1;
      c = { steer: clamp(wrapPi(Math.atan2(gz - m.z, gx - m.x) - m.yaw) * 2.2 + noise, -1, 1), throttle: m.speed < o.mph * MPH ? lazy : 0, brake: 0, weight: 0 };
    }
    bay.tick(c);
    const ahead = u - her, d = Math.abs(v) - half(ahead);
    if (Math.abs(ahead) < 131) out.into = Math.max(out.into, -d);
    if (Math.abs(ahead) < HALF && v < 0) { out.in++; out.slow = Math.min(out.slow, m.speed); out.near = Math.min(out.near, d); out.wall = Math.min(out.wall, wide(u) + v + SIDE); }
    for (const h of sim.helms) { const a = Math.abs(along(h.b.x, h.b.z) - along(ship.x, ship.z)); if (h.b.kind === 'patrol' && a < HALF + 8) out.between++; }
    out.air = Math.max(out.air, m.air);
    if (was < 1e8) out.jump = Math.max(out.jump, Math.hypot(m.x - was, m.z - wasZ));
    was = m.x; wasZ = m.z;
  }
  return Object.assign(out, { secs: n / 60, state: bay.acts.state, in: out.in / 60, best: time() });
}
const tell = (q: Run) => `${q.best ? q.best.toFixed(1) + ' s' : q.state}, slowest ${(q.slow / MPH).toFixed(0)} mph, her side ${q.near.toFixed(1)} m, the wall ${q.wall.toFixed(1)} m, air ${q.air.toFixed(2)}`;

if (!only || only === 'slot') {
  // ---- down the slot ----
  let q = go({ at: 120, mph: 60 });
  check('early: through', q.state === 'won' && q.best > 11 && q.best < 15, tell(q));
  check('she sounds five short ones and Linwood says his line', face.all('sound').includes('horn5') && said('five seconds'));
  check('and the people on her deck cheer', face.all('sound').includes('cheer') && said('top deck') && save.deeds.ship.is === 'through');
  check('his best is kept', Math.abs((save.laps.ship ?? 0) - q.best) < .06, save.laps.ship);
  check('nothing of the act is left on the water', count() === clean, count());
  const best = save.laps.ship;
  q = go({ at: 500, mph: 60 }); check('half way: through', q.state === 'won' && q.best > 12 && q.best < 16, tell(q));
  q = go({ at: 760, mph: 60 }); check('late: through, and narrower', q.state === 'won' && q.wall < 14 && q.slow > 30 * MPH, tell(q));
  check('a slower time does not take the place of a better one', save.laps.ship === best, save.laps.ship);
  q = go({ at: 925, mph: 60 }); check('too late: there is no slot any more, and no clock', q.state === 'over' && !q.best, `${q.state} after ${q.secs.toFixed(0)} s`);
  q = go({ at: 640, mph: 60, against: true }); check('against her: quicker', q.state === 'won' && q.best > 7 && q.best < 11, tell(q));
  let hit = 0, worst = 0;
  for (const [a, mph, shake] of [[500, 70, 1.6], [700, 55, 1.3], [760, 65, 1]]) {
    q = go({ at: a, mph, shake }); hit = Math.max(hit, q.into); worst = Math.max(worst, q.best || 99);
    check(`a shaky thumb at ${mph} mph gets through as well`, q.state === 'won' && q.best < 22, tell(q));
  }
  check('nobody was ever inside her side', hit < .9, `${hit.toFixed(2)} m`);

  // ---- not through ----
  delete save.deeds.ship;
  q = go({ at: 600, mph: 0, from: [600 + 60, -SIDE - 9], hands: () => HANDS, most: 52 });
  check('lying still beside her: she goes by, and he is where he was, wet', !q.best && q.into < .9 && q.jump < 2 && q.wall > 0, `${q.in.toFixed(0)} s beside her, ${tell(q)}`);
  q = go({ at: 300, mph: 0, from: [300 + 210, -3], hands: () => HANDS, most: 50 });
  check('lying still in front of her bow: he is pushed aside, never under her', q.into < 1.2 && q.jump < 2, `${q.into.toFixed(2)} m at most, ${q.state}`);
  let turned = false, back = 0;
  q = go({ at: 400, mph: 60, hands: u => {
    // In, a hundred metres along her, round and out again where he came in.
    const a = u - along(ship.x, ship.z);
    if (a > -40) turned = true;
    if (turned && a < -HALF - 5) back++;
    const want = turned ? YAW + Math.PI : YAW, slow = turned && Math.abs(wrapPi(want - m.yaw)) > .5;
    const keep = turned ? 0 : clamp((-SIDE - Math.min(22, wide(u + 20) / 2) - across(m.x, m.z)) * .03, -.4, .4);
    return { steer: clamp(wrapPi(want + keep - m.yaw) * 2, -1, 1), throttle: slow ? .5 : m.speed < 26 ? 1 : 0, brake: 0, weight: 0 };
  }, most: 40 });
  check('turning back in the middle of it: out again where he came in, and no time', turned && back > 0 && !q.best, `${(back / 60).toFixed(0)} s out again`);
  bay.stop();
}

if (!only || only === 'quay') {
  // ---- from the quay ----
  bay.stop(); face.log.length = 0; delete save.deeds.ship; delete save.laps.ship;
  sim.hour('noon'); save.light = 'noon'; ride(1.5, HANDS); sim.hour('dusk'); save.light = 'dusk'; ride(1, HANDS);
  check('she lies at her quay again', Math.hypot(ship.x - quay.x, ship.z - quay.z) < .1 && ship.track === null && ours() === 0, `${ship.x.toFixed(0)}, ${ship.z.toFixed(0)}`);
  const [x, z] = spot(-20, -62); bay.put(x, z, YAW, 3);
  const fits = bay.acts.acts.find(a => a.key === 'ship')!.fits(bay, bay.acts.count('ship'));
  check('at dusk near her quay she would go', fits > 1, fits);
  bay.acts.start('ship');
  let off = 0, last = 0, turnedShip = 0;
  // He keeps beside her, a good way off, and only looks.
  const t = ride(115, () => {
    const her = along(ship.x, ship.z), q = spot(her + 30, Math.max(-118, -SIDE - wide(her + 30) + 14));
    if (!off && Math.hypot(ship.x - quay.x, ship.z - quay.z) > 40) off = sim.t;
    turnedShip = Math.max(turnedShip, Math.abs(wrapPi(ship.yaw - (last || ship.yaw))) * 60); last = ship.yaw;
    return at(q[0], q[1], .5, true);
  }, () => !bay.acts.now);
  check('one long blast, and her thrusters take her off the quay', face.all('sound')[0] === 'horn' && off > 0, `off after ${(off - sim.t + t).toFixed(0)} s, then at ${(ship.speed / .5144).toFixed(0)} knots`);
  check('she never jerks', turnedShip < .05, `${(turnedShip * 57.3).toFixed(2)} degrees a second at most`);
  check('there is only one of her', sim.traffic.boats.concat(sim.helms.map(h => h.b)).filter(b => b.kind === 'liner2').length === 1);
  const posts = sim.helms.filter(h => h.b.kind === 'patrol');
  check('a patrol boat waits at each end, Linwood ahead', posts.length === 2 && posts.every(h => h.b.law) && posts.some(h => h.b.paint === 'grey' && along(h.b.x, h.b.z) > along(ship.x, ship.z) + HALF),
    posts.map(h => (along(h.b.x, h.b.z) - along(ship.x, ship.z)).toFixed(0)).join(', '));
  check('watching her go, he hears something about it', said('watch her go'), face.all('voice').join(' | '));
  bay.stop();
  check('broken off: it is noted that he watched', save.deeds.ship?.is === 'watched' && count() === clean, count());
  ride(3); check('and she goes on without him', ship.speed > 3 && ours() > 0, `${ship.speed.toFixed(1)} m/s`);
  bay.race(); ride(1);
  check('a race on the water: she is gone at once', Math.hypot(ship.x, ship.z) > 2e4 && ours() === 0 && sim.traffic.fairway === null, `${ours()} wakes`);
  bay.stop(); ride(1, HANDS);
}

if (!only || only === 'sea') {
  // ---- beyond the jetties ----
  bay.stop(); bay.put(500, 530, 3.2); bay.acts.start('ship', { story: true, at: 2150 }); ride(16);
  let most = 0, worst = 0;
  for (const [back, mph, deg, side] of [[50, 55, 75, 1], [50, 45, 60, -1], [30, 55, 45, 1]]) {
    const a = deg / 57.3, v = mph * MPH, secs = 60 / Math.sin(a) / v, yaw = ship.yaw - side * a, u0 = along(ship.x, ship.z) - HALF - back + ship.speed * secs - 60 / Math.tan(a), [x, z] = spot(u0, side * 60);
    bay.put(x, z, yaw, v);
    let jump = 0, slow = 99;
    ride(6, () => { jump = Math.max(jump, m.air); slow = Math.min(slow, m.speed); return { steer: clamp(wrapPi(yaw - m.yaw) * 2.2, -1, 1), throttle: m.speed < v ? 1 : 0, brake: 0, weight: 0 }; });
    most = Math.max(most, jump); worst = Math.max(worst, 1 - slow / v);
    console.log(`       across her wake ${back} m behind her at ${mph} mph: ${jump.toFixed(2)} s of air, slowest after it ${(slow / MPH).toFixed(0)} mph`);
  }
  check('out at sea her wake is the biggest ramp there is', most > 1.4, `${most.toFixed(2)} s`);
  // To the horizon, and home the next evening.
  bay.stop(); bay.acts.start('ship', { story: true, at: 5560 });
  ride(8); check('at the horizon she is gone', Math.hypot(ship.x, ship.z) > 2e4 && sim.traffic.fairway === null && ours() === 0, `${ours()} wakes`);
  save.light = 'night'; sim.hour('night'); ride(2); check('in the night her quay is empty', Math.hypot(ship.x - quay.x, ship.z - quay.z) > 1e4);
  save.light = 'noon'; sim.hour('noon'); ride(2); check('the next day she is back', Math.hypot(ship.x - quay.x, ship.z - quay.z) < .1 && Math.abs(ship.yaw - quay.yaw) < .001 && !ship.track);
}
bay.stop(); save.light = 'noon'; sim.hour('noon');
ride(20, { ...HANDS, throttle: .5 });
check('nothing is left, and the patrol boats are on their way home or there', count() === clean && ours() === 0, `${count()}, ${home()} on their way`);
console.log('   ', (performance.now() / 1000).toFixed(1), 's for', sim.t.toFixed(0), 's on the water');
done();
