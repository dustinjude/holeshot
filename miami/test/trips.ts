// Riders who go from one place to another by themselves: they get there, stop there, and hit nothing hard on the way.
import { check, done, load } from './node.ts';
import { Ski } from '../src/core/craft.ts';
import { TICK } from '../src/core/sea.ts';
import { Ways } from '../src/core/ways.ts';
import { PLACES } from '../src/game/places.ts';
import { Pilot, skill } from '../src/game/pilot.ts';
import { type Sea } from '../src/core/sea.ts';
import { Pool } from './riding.ts';
const { world } = await load(), W = new Ways(world), part = Number(process.argv[2] ?? 0), of = Number(process.argv[3] ?? 1), bad: string[] = [];
let trips = 0, hard = 0, slow = 0, off = 0, k = 0;
for (const a of PLACES) for (const b of PLACES) {
  if (a === b || k++ % of !== part) continue;
  const way = W.now(a.at[0], a.at[1], b.at[0], b.at[1])!, pool = new Pool([{ a: .05, l: 7, d: .4 }, { a: .035, l: 4.3, d: 1.9 }]) as unknown as Sea, s = new Ski(pool, world), p = new Pilot(way, skill(.75, () => .5), k);
  s.place(a.at[0], a.at[1], way.heading(1));
  let t = 0, crawl = 0, there = false; const hits: string[] = [];
  for (; t < way.long / 8 + 40 && !there; t += TICK) {
    (pool as unknown as { t: number }).t += TICK; s.hits.length = 0; s.tick(TICK, p.drive(s, [], [], TICK));
    for (const h of s.hits) if (h.kind !== 'land' && h.kind !== 'slap' && h.force > .08) hits.push(`${h.kind} ${h.force.toFixed(1)} at ${h.x.toFixed(0)},${h.z.toFixed(0)}`);
    if (t > 6 && s.speed < 3 && p.left > 30) crawl += TICK;
    there = p.left < 12 && s.speed < 2.5;
  }
  trips++; slow += way.long / t; if (!there) { off++; bad.push(`${a.key} to ${b.key} not there: ${p.left} m left`); } if (hits.length) { hard += hits.length; bad.push(`${a.key} to ${b.key}: ${hits.slice(0, 3).join('; ')}`); } if (crawl > 3) bad.push(`${a.key} to ${b.key}: crawling ${crawl.toFixed(0)} s`);
}
console.log(`  ${trips} trips, ${(slow / trips * 2.237).toFixed(0)} mph on average, ${hard} touches`); check('everybody arrives', off === 0, bad.slice(0, 5)); check('and hits next to nothing', hard <= trips * .1, bad.slice(0, 9)); done();
