// Is a chase fair? Two robots run from the patrol, from twelve places all over the bay with its everyday traffic, and with a shaky thumb: one only rides away, flat out over open
// water, and never dodges; the other knows the bay and uses the gaps, the flats and the lee of the islands. Each against Linwood with his bad pump and with a new ring in it.
//   node test/chase.ts                      a look at all four, from three places each
//   node test/chase.ts plain sick 1,2       one of the four from all twelve places, with these seeds
// What it should come to: the plain one gets away six times in ten from the sick pump and three in ten from the new ring, the clever one nine and seven; 35 to 100 s a chase.
import { check, done } from './node.ts';
import { stand } from './stand.ts';
import { calm, Clever, fair, flee, left, Plain, PLACES, quick, Thumbs, type Fled } from './flee.ts';

const [, , who = '', what = '', seeds = '1'] = process.argv, keys = Object.keys(PLACES);
const s = await stand({ step: 'done' });
s.bay.acts.hold = true; quick(s.sim.sea);

function play(robot: string, pump: 'sick' | 'new', key: string, seed: number) {
  const q = PLACES[key];
  calm(s, pump);
  s.bay.me.place(...q.at, 25);
  s.bay.law.start({ say: ['close', 'saw'] });
  const r = robot === 'plain' ? new Plain(s, q.to) : new Clever(s, seed), f = flee(s, () => r.hands(), new Thumbs(seed));
  const from = `${robot}, ${pump}, ${key}${seed > 1 ? ` (${seed})` : ''}`, how = f.how ? `${f.end}, ${f.how}` : f.end;
  console.log(`  ${from}: ${how}, ${f.secs.toFixed(0)} s, ${f.most} boats, ${f.near.toFixed(0)} s near, ${f.speed.toFixed(0)} mph`);
  s.bay.stop();
  return f;
}
const mid = (l: number[], u = .5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * u))];
/** The sum of so many chases. */
function sum(name: string, l: Fled[]) {
  const away = l.filter(f => f.end === 'away').length, t = l.map(f => f.secs), near = Math.min(...l.flatMap(f => f.views).map(v => v.far));
  console.log(`${name}: away ${away} of ${l.length} (${Math.round(100 * away / l.length)}%), ${mid(t, .1).toFixed(0)} / ${mid(t).toFixed(0)} / ${mid(t, .9).toFixed(0)} s, `
    + `${t.filter(q => q < 35).length} under 35 s, ${t.filter(q => q > 100).length} over 100 s; the nearest that one of them came into view: ${near.toFixed(0)} m`);
  return away / l.length;
}

const all: Fled[] = [];
if (who) {
  for (const seed of seeds.split(',').map(Number)) for (const key of keys) all.push(play(who, what === 'new' ? 'new' : 'sick', key, seed));
  sum(`${who}, ${what}`, all);
} else {
  for (const robot of ['plain', 'clever']) for (const pump of ['sick', 'new'] as const) {
    const l = ['downtown', 'islands', 'the cut, going in'].map(k => play(robot, pump, k, 1));
    sum(`${robot}, ${pump}`, l); all.push(...l);
  }
}
check('every chase came to an end', all.every(f => f.end !== 'on'));
check('none of their boats was ever on land', !all.some(f => f.dry));
check('and none ever went through another', !all.some(f => f.through.length), all.flatMap(f => f.through).slice(0, 3).join(', '));
const views = all.flatMap(f => f.views), bad = views.filter(v => !fair(v));
check('hardly one of them came into view on top of him, or straight at him', bad.length <= views.length * .03, `${bad.length} of ${views.length}`);
check('nothing is left behind', !left(s), left(s));
done();
