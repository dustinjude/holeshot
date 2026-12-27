// A whole race with the crew, played by a bot in the player's place: the start, the places, the finish, the table, and how the crew's pace follows the player.
import { check, done, load } from './node.ts';
import { Pool } from './riding.ts';
import { Ski } from '../src/core/craft.ts';
import { bump } from '../src/core/bump.ts';
import { TICK, type Sea } from '../src/core/sea.ts';
import { type Controls } from '../src/core/types.ts';
import { Lap, clock } from '../src/game/lap.ts';
import { Crew, type Cue, LAPS } from '../src/game/crew.ts';
import { Pilot, skill } from '../src/game/pilot.ts';
const { world } = await load(), lap = new Lap(), pool = new Pool([{ a: .05, l: 7, d: .4 }, { a: .035, l: 4.3, d: 1.9 }]) as unknown as Sea;
const me = new Ski(pool, world), others: { ski: Ski; hands: (s: Ski, dt: number) => Controls; rest: boolean }[] = [];
const crew = new Crew({ me, boats: [], add: (_, hands) => { const ski = new Ski(pool, world); others.push({ ski, hands, rest: false }); return ski; }, rest: (s, on) => { for (const o of others) if (o.ski === s) o.rest = on; } }, lap.buoys, ['Ann', 'Ben', 'Cat', 'Dan', 'Eve']);
const floats = lap.buoys.map(b => ({ x: b.x, z: b.z, r: .6, kind: 'buoy' as const }));
/** One race: the bot squeezes the throttle `react` seconds after the green (below zero: too early) and rides at `pace`. */
function race(seed: number, pace: number, react = .25) {
  const bot = new Pilot(crew.line, skill(pace, () => .5), seed), cues: Cue[] = []; let when = 1e9, secs = 0; crew.grid(seed); bot.find(me.x, me.z); const from = [me.x, me.z];
  for (let i = 0; i < 60 * 330 && secs < 6; i++) {
    (pool as unknown as { t: number }).t += TICK; for (const s of [me, ...others.map(o => o.ski)]) s.hits.length = 0;
    const c = crew.t > react ? bot.drive(me, [me, ...others.map(o => o.ski)], [], TICK) : { steer: 0, throttle: 0, brake: 0, weight: 0 }; me.tick(TICK, c); for (const o of others) if (!o.rest) o.ski.tick(TICK, o.hands(o.ski, TICK)); bump([me, ...others.map(o => o.ski)], [], floats);
    const now = crew.tick(TICK, c.throttle); cues.push(...now); if (crew.state === 'line' && crew.t < 0 && Math.hypot(me.x - from[0], me.z - from[1]) > .5) throw new Error('left the line before the green'); if (now.some(q => q.kind === 'finish')) when = crew.t; if (when < 1e9) secs += TICK; if (when < 1e9 && secs < TICK * 1.5) rows = crew.results();
  }
  return { cues, when };
}
let rows = crew.results(); const has = (c: Cue[], k: string) => c.filter(q => q.kind === k).length;
const a = race(5, .6); for (const r of rows) console.log(`  ${r.place}. ${r.name.padEnd(4)} ${clock(r.time)}  +${r.gap.toFixed(2)}  best ${clock(r.best)}  ${r.late || ''}`);
console.log('  ' + a.cues.map(c => c.kind + ('place' in c ? c.place : 'time' in c ? clock(c.time) : 'secs' in c ? c.secs.toFixed(2) : 'name' in c ? ':' + c.name : '')).join(' '));
check('ready, set, green, away, in that order', a.cues.slice(0, 4).map(c => c.kind).join() === 'ready,set,green,away'); check('one holeshot, one finish', has(a.cues, 'holeshot') === 1 && has(a.cues, 'finish') === 1);
check('a lap is called at the end of each but the last', has(a.cues, 'lap') === LAPS - 1); check('it takes two to four minutes', a.when > 120 && a.when < 240, clock(a.when)); check('the table has everybody once, in order', rows.length === 6 && rows.every((r, i) => !i || r.time >= rows[i - 1].time) && rows.filter(r => r.me).length === 1);
const e = race(6, .6, -.2); check('going early is noticed and held', has(e.cues, 'early') === 1 && crew.me.goes === .55);
// The crew's pace follows the player: ten races each for a slow, a middling and a fast bot.
for (const p of [.1, .5, .95]) { crew.pace = .3; const got: number[] = [], pace: string[] = []; for (let k = 0; k < 7; k++) { race(20 + k, p); got.push(rows.find(r => r.me)!.place); pace.push(crew.pace.toFixed(2)); } console.log(`  a bot at ${p}: places ${got.join(' ')}, the crew's pace ${pace.join(' ')}`); check(`the crew settles near a player at ${p}`, Math.abs(crew.pace - p) < .3); }
done();
