// Somebody who rides with the player: comes from behind and from ahead, finds its place, keeps it through his turns, does not ride into him, and waits beside him when he stops.
import { check, done, load } from './node.ts';
import { Ski } from '../src/core/craft.ts';
import { bump } from '../src/core/bump.ts';
import { TICK } from '../src/core/sea.ts';
import { Ways } from '../src/core/ways.ts';
import { PLACES } from '../src/game/places.ts';
import { Mate } from '../src/game/mate.ts';
import { Pilot, skill } from '../src/game/pilot.ts';
import { type Sea } from '../src/core/sea.ts';
import { Pool } from './riding.ts';
const { world } = await load(), ways = new Ways(world), mine = new Ways(world), P = Object.fromEntries(PLACES.map(p => [p.key, p.at]));
const TRIPS: [string, string, number, number, number][] = [['port', 'downtown', -40, 6, 60], ['downtown', 'mangroves', -120, 0, 66], ['mangroves', 'cut', 90, 25, 60], ['marina', 'islands', -60, -10, 45], ['cut', 'beach', -30, 12, 70], ['river', 'port', 30, 10, 55], ['ocean', 'cut', -80, 20, 72], ['islands', 'port', 50, -20, 50]];
const only = process.argv[2] ? [Number(process.argv[2])] : TRIPS.map((_, i) => i);
for (const i of only) {
  const [from, to, back, over, mph] = TRIPS[i], A = P[from], B = P[to], way = ways.now(A[0], A[1], B[0], B[1])!, pool = new Pool([{ a: .05, l: 7, d: .4 }, { a: .035, l: 4.3, d: 1.9 }]) as unknown as Sea;
  const him = new Ski(pool, world), her = new Ski(pool, world, 'limited'), p = new Pilot(way, skill(.6, () => .5), 3 + i), m = new Mate(world, mine, i % 2 ? -1 : 1), h = way.heading(1), all = [him, her];
  him.place(A[0], A[1], h, 10); p.most = mph * .447;
  let x = A[0] + Math.cos(h) * back - Math.sin(h) * over, z = A[1] + Math.sin(h) * back + Math.cos(h) * over; for (let k = 0; k < 40 && !world.open(x, z, 5); k++) { x += (A[0] - x) * .1; z += (A[1] - z) * .1; }
  her.place(x, z, h, 12);
  let t = 0, came = 0, near = 0, total = 0, knocks = 0, walls = 0, last = 0, stopped = 0;
  for (; t < Math.min(95, way.long / (p.most * .8) + 24); t += TICK) {
    (pool as unknown as { t: number }).t += TICK; for (const s of all) s.hits.length = 0;
    const done = p.left < 14; him.tick(TICK, p.drive(him, [], [], TICK)); her.tick(TICK, m.drive(her, him, all, [], TICK)); bump(all, [], []);
    for (const q of her.hits) { if (q.kind === 'ski' && q.force > .12 && t - last > .6) { knocks++; last = t; } if ((q.kind === 'wall' || q.kind === 'dock') && q.force > .12) { walls++; if (process.argv[3]) console.log(`    ${t.toFixed(1)} s: ${q.kind} ${q.force.toFixed(2)} at ${q.x.toFixed(0)},${q.z.toFixed(0)}, she at ${(her.speed * 2.237).toFixed(0)} mph, ${m.beside > 0 ? 'beside' : 'coming'}, he ${Math.hypot(her.x - him.x, her.z - him.z).toFixed(0)} m off with ${ways.free(him.x, him.z).toFixed(0)} m round him`); } }
    if (!came && m.beside > 1) came = t; if (came && !done) { total += TICK; if (Math.hypot(her.x - him.x, her.z - him.z) < 13) near += TICK; }
    if (done && him.speed < 2) { stopped += TICK; if (stopped > 9) break; }
  }
  const d = Math.hypot(her.x - him.x, her.z - him.z);
  console.log(`  ${from} to ${to} at ${mph} mph: beside him after ${came.toFixed(1)} s, there ${(100 * near / Math.max(.1, total)).toFixed(0)}% of the time, ${knocks} knocks, ${walls} walls${stopped > 5 ? `, stopped beside him at ${d.toFixed(1)} m` : ''}`);
  check(`${from} to ${to}: comes`, came > 0 && came < 30); check(`${from} to ${to}: stays`, near / Math.max(.1, total) > .7); check(`${from} to ${to}: does not ride into him`, knocks <= 2 && walls <= 1); if (stopped > 5) check(`${from} to ${to}: waits beside him`, d < 14, d.toFixed(1));
}
done();
