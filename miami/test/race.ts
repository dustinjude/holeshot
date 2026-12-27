// Whole races with the crew, a bot in the player's place: the start, the places, the finish, the table, how the crew's pace follows the player, and the long course
// out in the ocean on the real water.
import { check, done, load } from './node.ts';
import { Pool } from './riding.ts';
import { Ski } from '../src/core/craft.ts';
import { bump } from '../src/core/bump.ts';
import { TICK, type Sea } from '../src/core/sea.ts';
import { type Controls } from '../src/core/types.ts';
import { clock } from '../src/game/lap.ts';
import { COURSES } from '../src/game/courses.ts';
import { Crew, type Cue } from '../src/game/crew.ts';
import { Pilot, skill } from '../src/game/pilot.ts';
import { Traffic } from '../src/core/traffic.ts';

const { world, sea } = await load();
const NAMES = ['Ann', 'Ben', 'Cat', 'Dan', 'Eve'], NONE: Controls = { steer: 0, throttle: 0, brake: 0, weight: 0 };

/** Six skis on some water, and a way to run races on it. The real water comes with the day's boats and the posts that mark the channels. */
function setup(water: Sea, real: boolean) {
  const bay = real ? new Traffic(water, world) : null, boats = bay?.boats ?? [], posts = bay?.marks ?? [];
  bay?.fill();
  const me = new Ski(water, world), others: { ski: Ski; hands: (s: Ski, dt: number) => Controls; rest: boolean }[] = [];
  const crew = new Crew({
    me, boats,
    add: (_, hands) => { const ski = new Ski(water, world); others.push({ ski, hands, rest: false }); return ski; },
    rest: (s, on) => { for (const o of others) if (o.ski === s) o.rest = on; },
  }, COURSES[0], NAMES);
  const all = [me, ...others.map(o => o.ski)];
  let rows = crew.results();

  /** One race: the bot squeezes the throttle `react` seconds after the green (below zero: too early) and rides at `pace`. */
  function race(seed: number, pace: number, react = .25) {
    const floats = [...crew.buoys.map(b => ({ x: b.x, z: b.z, r: .5, kind: 'buoy' as const })), ...posts], hits: Record<string, number> = {};
    crew.grid(seed);
    const bot = new Pilot(crew.line, skill(pace, () => .5), seed), cues: Cue[] = [], from = [me.x, me.z];
    let when = 1e9, after = 0, air = 0, crawl = 0;
    bot.find(me.x, me.z); bay?.clear(crew.line);
    for (let i = 0; i < 60 * 330 && after < 6; i++) {
      if (real) { water.step(me.x, me.z, all.map(s => s.press())); bay!.riders = all.slice(1); bay!.tick(TICK, me.x, me.z); } else (water as unknown as { t: number }).t += TICK;
      for (const s of all) s.hits.length = 0;
      const c = crew.t > react ? bot.drive(me, all, boats, TICK) : NONE;
      me.tick(TICK, c);
      for (const o of others) if (!o.rest) o.ski.tick(TICK, o.hands(o.ski, TICK));
      bump(all, boats, floats);
      for (const s of all) for (const h of s.hits) if (h.kind !== 'stuff' && h.kind !== 'ski') hits[h.kind] = (hits[h.kind] ?? 0) + 1;
      const now = crew.tick(TICK, c.throttle);
      cues.push(...now);
      if (crew.state === 'line' && crew.t < 0 && Math.hypot(me.x - from[0], me.z - from[1]) > .5) throw new Error('left the line before the green');
      if (crew.t > 6 && when > 1e8) for (const s of all) { if (s.air > 0) air += TICK / 6; if (s.speed < 6) crawl += TICK / 6; }
      if (now.some(q => q.kind === 'finish')) { when = crew.t; rows = crew.results(); }
      if (when < 1e9) after += TICK;
      if (now.some(q => q.kind === 'left')) break;
    }
    return { cues, when, rows, air, crawl, hits };
  }
  return { crew, race, me, others };
}
const has = (c: Cue[], k: string) => c.filter(q => q.kind === k).length;
const told = (c: Cue) => c.kind + ('place' in c ? c.place : 'time' in c ? clock(c.time) : 'secs' in c ? c.secs.toFixed(2) : 'name' in c ? ':' + c.name : '');
const table = (rows: ReturnType<Crew['results']>) => { for (const r of rows) console.log(`  ${r.place}. ${r.name.padEnd(4)} ${clock(r.time)}  +${r.gap.toFixed(2)}  best ${clock(r.best)}  ${r.late || ''}`); };

const pool = new Pool([{ a: .05, l: 7, d: .4 }, { a: .035, l: 4.3, d: 1.9 }]) as unknown as Sea;
const { crew, race } = setup(pool, false);
const a = race(5, .6);
table(a.rows);
console.log('  ' + a.cues.map(told).join(' '));
check('ready, set, green, away, in that order', a.cues.slice(0, 4).map(c => c.kind).join() === 'ready,set,green,away');
check('one holeshot, one finish', has(a.cues, 'holeshot') === 1 && has(a.cues, 'finish') === 1);
check('a lap is called at the end of each but the last', has(a.cues, 'lap') === crew.laps - 1);
check('it takes two to four minutes', a.when > 120 && a.when < 240, clock(a.when));
check('the table has everybody once, in order', a.rows.length === 6 && a.rows.every((r, i) => !i || r.time >= a.rows[i - 1].time) && a.rows.filter(r => r.me).length === 1);
const e = race(6, .6, -.2);
check('going early is noticed and held', has(e.cues, 'early') === 1 && crew.me.goes === .55);

// The crew's pace follows the player: seven races each for a slow, a middling and a fast bot.
for (const p of [.1, .5, .95]) {
  crew.pace = .3;
  const got: number[] = [], pace: string[] = [];
  for (let k = 0; k < 7; k++) { const q = race(20 + k, p); got.push(q.rows.find(r => r.me)!.place); pace.push(crew.pace.toFixed(2)); }
  console.log(`  a bot at ${p}: places ${got.join(' ')}, the crew's pace ${pace.join(' ')}`);
  check(`the crew settles near a player at ${p}`, Math.abs(crew.pace - p) < .3);
}

// Out of a race: ride beside one of them, and it is a sprint to the next buoy.
{
  const { crew: c, me, others } = setup(pool, false), l = c.line, a = c.all[1], cues: Cue[] = [];
  c.pace = .5; c.practice(true);
  const bot = new Pilot(l, skill(.8, () => .5), 4), k = (a.pilot!.at + l.n - 1) % l.n, h = l.heading(k);
  me.place(l.x[k] - Math.sin(h) * 3, l.z[k] + Math.cos(h) * 3, h, a.ski.speed + 1); bot.find(me.x, me.z);
  for (let i = 0; i < 60 * 25; i++) {
    (pool as unknown as { t: number }).t += TICK;
    const all = [me, ...others.map(o => o.ski)];
    for (const s of all) s.hits.length = 0;
    me.tick(TICK, bot.drive(me, all, [], TICK));
    for (const o of others) o.ski.tick(TICK, o.hands(o.ski, TICK));
    bump(all, [], []);
    cues.push(...c.tick(TICK, 1));
  }
  console.log('  beside ' + a.name + ': ' + cues.map(told).join(' '));
  check('riding beside somebody starts a sprint, and it ends', has(cues, 'sprint') > 0 && has(cues, 'first') > 0 && has(cues, 'first') <= has(cues, 'sprint'));
}

// The long one, on the real water with its swell.
const far = setup(sea, true), long = COURSES.find(c => c.key === 'ocean')!;
far.crew.course(long); far.crew.pace = .5;
const o = far.race(9, .5);
table(o.rows);
console.log('  ' + o.cues.map(told).join(' '));
console.log(`  in the air ${o.air.toFixed(1)} s each, crawling ${o.crawl.toFixed(1)} s each, hits ${JSON.stringify(o.hits)}`);
check('out to the ocean and back: everybody gets round', has(o.cues, 'finish') === 1 && o.rows.every(r => r.gap < 60), clock(o.when));
check('nobody misses more than one buoy', o.rows.every(r => r.late <= 3), o.rows.map(r => r.late).join(' '));
check('nobody is stuck for long', o.crawl < 8, o.crawl.toFixed(1));
done();
