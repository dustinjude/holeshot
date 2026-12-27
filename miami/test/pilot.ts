// The riders who race the player: the line keeps to the rules, they lap it without going wide or getting stuck, and faster settings are faster.
import { check, done, load } from './node.ts';
import { Ski } from '../src/core/craft.ts';
import { bump } from '../src/core/bump.ts';
import { rng } from '../src/core/types.ts';
import { TICK } from '../src/core/sea.ts';
import { Lap, clock } from '../src/game/lap.ts';
import { Line, Pilot, skill } from '../src/game/pilot.ts';
import { Pool } from './riding.ts';
import { type Sea } from '../src/core/sea.ts';
const { world, sea } = await load(), lap = new Lap(), t0 = performance.now(), line = new Line(lap.buoys);
let len = 0, tight = 0; for (let i = 0; i < line.n; i++) { len += Math.hypot(line.x[(i + 1) % line.n] - line.x[i], line.z[(i + 1) % line.n] - line.z[i]); tight = Math.max(tight, Math.abs(line.bend[i])); }
console.log(`  the line is ${len.toFixed(0)} m, tightest bend ${(1 / tight).toFixed(0)} m, a lap on paper ${clock(line.time)}, worked out in ${(performance.now() - t0).toFixed(0)} ms`);
check('it passes every buoy on its right side', lap.buoys.every((b, k) => { const i = line.gate[k], o = (line.x[i] - b.x) * b.gx + (line.z[i] - b.z) * b.gz; return o > 2 && o < 16; }), lap.buoys.map((b, k) => { const i = line.gate[k]; return ((line.x[i] - b.x) * b.gx + (line.z[i] - b.z) * b.gz).toFixed(1); }).join(' '));
/** `n` riders for `secs` seconds; gives each one's laps and faults. */
function run(paces: number[], secs: number, seed = 1, real = false) {
  const pool = new Pool([{ a: .05, l: 7, d: .4 }, { a: .035, l: 4.3, d: 1.9 }]) as unknown as Sea, on = real ? sea : pool;
  const r = rng(seed), all = paces.map((p, k) => { const s = new Ski(on, world), pilot = new Pilot(line, skill(p, r), seed * 100 + k), b = lap.buoys[0], h = Math.atan2(b.fz, b.fx), o = (k - (paces.length - 1) / 2) * 3.4, x = b.x - b.fx * 60 + b.gx * 6 - Math.sin(h) * o, z = b.z - b.fz * 60 + b.gz * 6 + Math.cos(h) * o; s.place(x, z, h); pilot.find(x, z); return { s, pilot, lap: new Lap(), laps: [] as number[], missed: 0, slow: 0, hits: 0 }; }), skis = all.map(a => a.s);
  for (let i = 0; i < secs * 60; i++) { if (real) sea.step(skis[0].x, skis[0].z, skis.map(s => s.press())); else (pool as unknown as { t: number }).t += TICK; for (const s of skis) s.hits.length = 0; for (const a of all) { a.s.tick(TICK, a.pilot.drive(a.s, skis, [], TICK)); const n = a.lap.tick(a.s.x, a.s.z, TICK); if (n?.kind === 'lap') a.laps.push(n.time); if (n?.kind === 'missed') a.missed++; if (i > 300 && a.s.speed < 6) a.slow += TICK; } bump(skis, [], lap.buoys.map(b => ({ x: b.x, z: b.z, r: .6, kind: 'buoy' as const }))); for (const a of all) a.hits += a.s.hits.filter(h => h.kind === 'ski' || h.kind === 'buoy').length; }
  return all;
}
const alone = [0, .25, .5, .75, 1].map(p => { const [a] = run([p], 230); return { p, best: Math.min(...a.laps), laps: a.laps, missed: a.missed, slow: a.slow, hits: a.hits }; });
for (const a of alone) console.log(`  pace ${a.p.toFixed(2)}: ${a.laps.map(clock).join('  ')}   missed ${a.missed}, crawling ${a.slow.toFixed(1)} s, touches ${a.hits}`);
check('nobody misses a buoy alone', alone.every(a => !a.missed && a.laps.length > 1)); check('nobody gets stuck', alone.every(a => a.slow < 1)); check('a faster setting is faster', alone[0].best > alone[2].best + 1.5 && alone[2].best > alone[4].best + 1);
const six = run([.5, .55, .6, .65, .7, .75], 150, 7, true); for (const a of six) console.log(`  in a pack: ${a.laps.map(clock).join('  ')}   missed ${a.missed}, crawling ${a.slow.toFixed(1)} s, touches ${a.hits}`);
check('six together get round', six.every(a => a.laps.length > 1 && a.slow < 4 && a.missed < 3));
done();
