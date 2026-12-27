// The buoy lap: open water at every buoy, the right side counted, the wrong one fined, and a whole lap ridden by a simple bot.
import { check, done, load } from './node.ts';
import { Lap } from '../src/game/lap.ts';
const { world } = await load(), lap = new Lap();
for (const b of lap.buoys) check(`buoy ${b.x},${b.z} ${b.turn > 0 ? 'right' : 'left'}`, world.open(b.x, b.z, 14) && world.depth(b.x, b.z) > 1, `depth ${world.depth(b.x, b.z).toFixed(1)} shore ${world.dist(b.x, b.z).toFixed(0)}`);
let len = 0; lap.buoys.forEach((b, i) => { const n = lap.buoys[(i + 1) % lap.buoys.length]; len += Math.hypot(n.x - b.x, n.z - b.z); }); console.log('  round the buoys', len.toFixed(0), 'm');
/** Goes round at 27 m/s, `side` metres off each buoy. */
function ride(l: Lap, side: number, rounds: number) {
  const news: string[] = []; let x = l.buoys[0].x - l.buoys[0].fx * 60 + l.buoys[0].gx * side, z = l.buoys[0].z - l.buoys[0].fz * 60 + l.buoys[0].gz * side, k = 0, got = 0; l.tick(x, z, 1 / 60);
  for (let i = 0; i < 60 * 400 && got < rounds; i++) { const b = l.buoys[k], tx = b.x + b.gx * side, tz = b.z + b.gz * side, d = Math.hypot(tx - x, tz - z), v = Math.min(d + .001, 27 / 60); if (d < .3) { x += b.fx * .6; z += b.fz * .6; k = (k + 1) % l.buoys.length; } else { x += (tx - x) / d * v; z += (tz - z) / d * v; } const n = l.tick(x, z, 1 / 60); if (n) { news.push(n.kind); if (n.kind === 'lap') { got++; news.push(n.time.toFixed(2)); } } }
  return news;
}
const good = ride(new Lap(), 5, 2); check('a clean lap', good[0] === 'go' && good.filter(k => k === 'lap').length === 2 && !good.includes('missed'), good.join(' '));
const bad = new Lap(); ride(bad, 5, 1); const b = bad.buoys[1]; bad.next = 1; bad.on = true; const t = bad.time; bad.tick(b.x - b.gx * 5 - b.fx, b.z - b.gz * 5 - b.fz, 1 / 60); const n = bad.tick(b.x - b.gx * 5 + b.fx, b.z - b.gz * 5 + b.fz, 1 / 60); check('the wrong side costs three seconds', n?.kind === 'missed' && bad.time > t + 2.9);
done();
