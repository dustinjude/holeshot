// Ways over the water: there is one between any two places, it keeps its room, it is not much longer than it has to be, and it takes little work.
import { check, done, load } from './node.ts';
import { SKI, Ways } from '../src/core/ways.ts';
import { PLACES } from '../src/game/places.ts';
import { rng } from '../src/core/types.ts';
const { world } = await load(), W = new Ways(world), r = rng(5);
let worst = 0, long = 0, near = 1e9, tight = 0, none = 0, most = 0, total = 0, m = 0; const bad: string[] = [];
const try1 = (a: number[], b: number[], name: string) => {
  const t = performance.now(); W.find(a[0], a[1], b[0], b[1]); let w = W.work(), k = 1; while (w === null) { w = W.work(); k++; } const ms = performance.now() - t;
  worst = Math.max(worst, ms); most = Math.max(most, k); total += ms; m++;
  if (!w) { none++; bad.push(name); return null; }
  let low = 1e9, b0 = 0; for (let i = 4; i < w.n - 4; i++) { low = Math.min(low, W.free(w.x[i], w.z[i])); b0 = Math.max(b0, Math.abs(w.bend[i])); }
  if (low < SKI.wide - 2.2) bad.push(`${name}: only ${low.toFixed(1)} m`);
  near = Math.min(near, low); tight = Math.max(tight, b0); long = Math.max(long, w.long / Math.max(50, Math.hypot(a[0] - b[0], a[1] - b[1])));
  return w;
};
for (const a of PLACES) for (const b of PLACES) if (a !== b) try1([a.at[0], a.at[1]], [b.at[0], b.at[1]], `${a.key} to ${b.key}`);
const spots: number[][] = []; while (spots.length < 60) { const x = (r() - .5) * 4600, z = (r() - .5) * 4300; if (world.open(x, z, 10) && world.depth(x, z) > .8) spots.push([x, z]); }
let apart = 0; for (let i = 0; i + 1 < spots.length; i += 2) { const was = none; try1(spots[i], spots[i + 1], `${spots[i].map(Math.round)} to ${spots[i + 1].map(Math.round)}`); if (none > was) { apart++; none--; bad.pop(); } }
console.log(`  ${m} ways, ${(total / m).toFixed(1)} ms each, the slowest ${worst.toFixed(0)} ms in ${most} pieces; the narrowest ${near.toFixed(1)} m, the tightest bend ${(1 / tight).toFixed(0)} m, up to ${long.toFixed(1)} times as far as the crow flies; ${apart} of 30 spots drawn by lot cannot be reached`);
check('there is a way between all the places', none === 0, bad.slice(0, 6)); check('and it keeps clear of everything', near > SKI.wide - 2.2, bad.slice(0, 8)); check('almost every spot can be reached', apart < 3); check('no way is worked at for long', worst < 400, worst.toFixed(0));
done();
