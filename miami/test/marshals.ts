// The marshals: while a race runs no boat may be on its course, and afterwards the boats go on. The course is closed the way the game does it, from several starting moments.
// Run: node --experimental-strip-types --no-warnings miami/test/marshals.ts [bay|ocean]
import { check, done, load } from './node.ts';
import { eye, Traffic } from '../src/core/traffic.ts';
import { TICK } from '../src/core/sea.ts';
import { type Boat } from '../src/core/types.ts';
import { COURSES } from '../src/game/courses.ts';
import { Lap } from '../src/game/lap.ts';
import { Line } from '../src/game/pilot.ts';

const only = process.argv[2], { world, sea } = await load();
for (const c of COURSES.filter(q => !only || q.key === only)) {
  const lap = new Lap(c.line), line = new Line(lap.buoys), first = lap.buoys[0];
  const near = (b: Boat) => { let d = 1e9; for (let i = 0; i < line.n; i++) d = Math.min(d, Math.hypot(line.x[i] - b.x, line.z[i] - b.z)); return d; };
  let on = 0, waiting = 0, after = 0;
  for (const wait of [200, 1000, 2600]) {
    sea.wakes.tracks.length = 0;
    const T = new Traffic(sea, world), run = () => T.boats.filter(b => b.track && !b.law), go = (secs: number, look?: () => void) => { for (let k = 0; k < 60 * secs; k++) { sea.t += TICK; T.tick(TICK, first.x, first.z); if (k % 60 === 59) look?.(); } };
    T.fill(); Object.assign(eye, { on: true, half: .29, x: first.x, z: first.z, yaw: 3 });
    go(wait / 60);
    T.clear(line, true);
    const seen = new Set<Boat>(), look = () => { for (const b of run()) if (near(b) < 16 && !seen.has(b)) { seen.add(b); console.log(`      ${b.kind} at ${b.x.toFixed(0)},${b.z.toFixed(0)}, ${near(b).toFixed(1)} m from the line`); } };
    look(); go(75, look); on += seen.size; waiting += run().filter(b => b.speed < .3).length;
    T.clear(null); go(45); after += run().filter(b => b.speed < .3).length;
  }
  check(`${c.name}: no boat on the course while the race runs`, !on, on);
  check(`${c.name}: they wait and then go on: ${waiting} waiting, ${after} three quarters of a minute after it`, waiting > 0 && after < waiting / 2 + 1);
}
done();
