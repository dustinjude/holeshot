// The courses: open water at every buoy, along the way and on the start line; the right side counted, the wrong one fined; and a whole lap by a simple bot.
import { check, done, load } from './node.ts';
import { COURSES } from '../src/game/courses.ts';
import { Lap } from '../src/game/lap.ts';
import { Line } from '../src/game/pilot.ts';

const { world } = await load();
for (const c of COURSES) {
  const lap = new Lap(c.line), line = new Line(lap.buoys), n = lap.buoys.length;
  const shut = lap.buoys.filter(b => !world.open(b.x, b.z, 14) || world.depth(b.x, b.z) < 1);
  check(`${c.key}: every buoy stands in open water`, !shut.length, shut.map(b => `${b.x},${b.z}`).join(' '));

  // The racing line, and 14 m to either side of it.
  let len = 0;
  const tight: string[] = [];
  for (let i = 0; i < line.n; i++) {
    const j = (i + 1) % line.n;
    len += Math.hypot(line.x[j] - line.x[i], line.z[j] - line.z[i]);
    if (!world.open(line.x[i], line.z[i], 14) || world.depth(line.x[i], line.z[i]) < .8) tight.push(`${line.x[i].toFixed(0)},${line.z[i].toFixed(0)}`);
  }
  check(`${c.key}: room all along the racing line`, !tight.length, tight.slice(0, 6).join(' '));

  const b = lap.buoys[0], p = lap.buoys[n - 1], l = Math.hypot(b.x - p.x, b.z - p.z), ux = (b.x - p.x) / l, uz = (b.z - p.z) / l;
  const x = b.x + b.gx * 9 - ux * 118, z = b.z + b.gz * 9 - uz * 118;
  check(`${c.key}: room on the start line`, [-10, 0, 10].every(o => world.open(x - uz * o, z + ux * o, 8)), `${x.toFixed(0)},${z.toFixed(0)}`);
  console.log(`  ${c.name}: ${len.toFixed(0)} m a lap, ${line.time.toFixed(0)} s on paper, ${c.laps} ${c.laps > 1 ? 'laps' : 'lap'}`);
}

/** Goes round at 27 m/s, `side` metres off each buoy, and says what the lap had to tell. */
function ride(l: Lap, side: number, rounds: number) {
  const news: string[] = [], a = l.buoys[0];
  let x = a.x - a.fx * 60 + a.gx * side, z = a.z - a.fz * 60 + a.gz * side, k = 0, got = 0;
  l.tick(x, z, 1 / 60);
  for (let i = 0; i < 60 * 900 && got < rounds; i++) {
    const b = l.buoys[k], tx = b.x + b.gx * side, tz = b.z + b.gz * side, d = Math.hypot(tx - x, tz - z), v = Math.min(d + .001, 27 / 60);
    if (d < .3) { x += b.fx * .6; z += b.fz * .6; k = (k + 1) % l.buoys.length; } else { x += (tx - x) / d * v; z += (tz - z) / d * v; }
    const n = l.tick(x, z, 1 / 60);
    if (!n) continue;
    news.push(n.kind);
    if (n.kind === 'lap') { got++; news.push(n.time.toFixed(2)); }
  }
  return news;
}
for (const c of COURSES) {
  const good = ride(new Lap(c.line), 5, 2);
  check(`${c.key}: a clean lap`, good[0] === 'go' && good.filter(k => k === 'lap').length === 2 && !good.includes('missed') && !good.includes('off'), good.join(' '));
}

const bad = new Lap();
ride(bad, 5, 1);
const b = bad.buoys[1], t = bad.time;
bad.next = 1; bad.on = true;
bad.tick(b.x - b.gx * 5 - b.fx, b.z - b.gz * 5 - b.fz, 1 / 60);
const n = bad.tick(b.x - b.gx * 5 + b.fx, b.z - b.gz * 5 + b.fz, 1 / 60);
check('the wrong side costs three seconds', n?.kind === 'missed' && bad.time > t + 2.9);

const lost = new Lap();
ride(lost, 5, 1);
let off = false;
for (let i = 0; i < 60 * 8; i++) if (lost.tick(-400, 900, 1 / 60)?.kind === 'off') off = true;
check('riding off somewhere else stops the clock', off && !lost.on);
done();
