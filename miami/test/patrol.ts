// The patrol: it starts when it should, stays on the water, catches whoever dawdles, and can be lost by whoever rides well and where it cannot follow.
import { check, done, load } from './node.ts';
import { Ski } from '../src/core/craft.ts';
import { TICK } from '../src/core/sea.ts';
import { type Boat, type Controls } from '../src/core/types.ts';
import { bump } from '../src/core/bump.ts';
import { COURSES } from '../src/game/courses.ts';
import { Lap } from '../src/game/lap.ts';
import { Line, Pilot, skill } from '../src/game/pilot.ts';
import { Patrol } from '../src/game/patrol.ts';

const { world, sea } = await load();
const NONE: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };

/** A chase for so many seconds, with `hands` on the player's ski. */
function chase(at: [number, number, number, number], secs: number, hands: (m: Ski) => Controls) {
  const me = new Ski(sea, world), boats: Boat[] = [], p = new Patrol({ me, sea, world, boats, take: () => false });
  me.place(...at);
  p.start();
  let words = '', dry = 0, most = 0, cost = 0, near = 0, end = '', time = 0, n = 0, passes = 0;
  const was = new Map<object, boolean>();
  for (let i = 0; i < secs * 60 && !end; i++) {
    n++;
    sea.step(me.x, me.z, [me.press()]);
    me.hits.length = 0;
    me.tick(TICK, hands(me));
    bump([me], boats, []);
    const t0 = performance.now(), w = p.tick(TICK);
    cost += performance.now() - t0;
    for (const q of w) { words += q.kind + ' '; if (q.kind === 'lost' || q.kind === 'caught') { end = q.kind; time = q.time; } }
    for (const h of p.hunters) { if (world.dist(h.b.x, h.b.z) < 2.5) dry++; if (h.far < 40) near += TICK; if (h.far > 60) was.set(h, true); else if (h.far < 22 && was.get(h)) { passes++; was.set(h, false); } }
    most = Math.max(most, p.hunters.length);
  }
  const left = boats.length;
  p.end();
  return { words, dry, most, end, time, passes, cost: cost / n, near, left, clean: !boats.length && !sea.wakes.tracks.length };
}

const still = chase([-900, 760, 0, 0], 60, () => NONE);
console.log('  sitting still:', still.end, still.time.toFixed(1), 's,', still.words);
check('whoever sits still is caught', still.end === 'caught' && still.time < 40);

for (const c of COURSES) {
  const line = new Line(new Lap(c.line).buoys);
  for (const pace of [.2, .9]) {
    const bot = new Pilot(line, skill(pace, () => .5), 3), k = 40, r = chase([line.x[k], line.z[k], line.heading(k), 15], 150, m => bot.drive(m, [m], [], TICK));
    console.log(`  ${c.key} at ${pace}: ${r.end || 'still on'} ${r.time.toFixed(0)} s, ${r.most} of them, ${r.near.toFixed(0)} s close by, ${r.passes} times right next to him, ${(r.cost * 1000).toFixed(0)} us a tick: ${r.words}`);
    check('  none of them left the water', !r.dry, r.dry);
    check('  nothing is left behind', r.clean);
  }
}
done();
