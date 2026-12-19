// Run with Node 24 after mkcore. No real save data is accessed.
import assert from 'node:assert/strict';
import { FRONT, SITES } from '../../app/src/race/core.generated.js';
import { RaceSession } from '../../app/src/race/session.ts';
import { SplitTrace } from '../../app/src/race/splitTrace.ts';

const data = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: k => data.get(k) ?? null,
  setItem: (k,v) => data.set(k, String(v)),
}});

const key = s => `holeshot.sprint.${s.cfg.siteId}.${s.cfg.rev}.${s.cfg.craftIdx}`;
function grid(siteId, seed = 424242) {
  const s = new RaceSession({siteId, aids:true});
  s.startCountdown(seed,true);
  return s;
}

function save(s, trace) {
  // The renderer shows results only after automatic post-finish coasting.
  s.pl.ai = true;
  trace.step(s);
  s.sprint.saveBest(key(s), s.finT, trace.eligible);
  trace.finish(s);
}

// Feed positions at equal progress in two lanes, including through bends. A
// rider reacting 0.2s later and matching pace must remain 0.2s behind.
function runLane(s, lane, delay) {
  const trace = new SplitTrace(s);
  const {pl,wd} = s;
  const end = wd.turns[pl.tn].idx;
  trace.step(s);
  assert.equal(trace.delta, null);
  s.mode = 'race';
  s.stats.react = 0.1 + delay;
  for (let j = FRONT; j <= end; j++) {
    const p = wd.path[j];
    pl.idx = j;
    pl.x = p.x - p.ty * lane;
    pl.y = p.y + p.tx * lane;
    wd.t = s.stats.react + (j-FRONT) * .07;
    if (j === end) {
      s.finT = wd.t;
      s.mode = 'done';
      s.sprint.rank = 1;
    }
    trace.step(s);
    if (delay) assert(Math.abs(trace.delta-delay) < 1e-6, s.cfg.siteId);
    else assert.equal(trace.delta,null);
  }
  return trace;
}

for (const site of SITES) {
  const a = grid(site.id);
  const first = runLane(a, -30, 0);
  save(a, first);
  const b = grid(site.id,1234);
  const second = runLane(b, 30, .2);
  assert.equal(second.previous,a.finT);
  assert.equal(second.previousReact, .1);
  const saved = [...data];
  save(b, second);
  assert.deepEqual([...data], saved);
  const c = grid(site.id,6543);
  const faster = runLane(c, 20, -.05);
  save(c, faster);
  assert(c.sprint.record);
  const updated = new SplitTrace(grid(site.id));
  assert.equal(updated.previous, c.finT);
  assert.equal(updated.previousReact, .05);
}

data.clear();
function drive() {
  const s = grid('pattaya');
  const trace = new SplitTrace(s);
  let max = 0;
  while (s.mode !== 'done' && s.tick < 2000) {
    if (s.mode === 'race' && !s.st.go && s.wd.t > .1) s.registerTap();
    s.step({steer:0,brk:0,dig:true});
    trace.step(s);
    if (trace.delta != null) max = Math.max(max, Math.abs(trace.delta));
  }
  assert(s.sprint.rank && !s.stats.off);
  save(s, trace);
  return {trace, max};
}
const {trace:first} = drive();
assert.equal(first.delta,null);
const {trace:second,max} = drive();
assert.equal(second.delta,0);
assert(max < .01, 'Identical real runs should agree within 10ms');

const s = grid('pattaya');
const k = key(s);
data.set(k, '2.4');
const legacy = new SplitTrace(s);
assert.equal(legacy.previous, 2.4);
assert.equal(legacy.previousReact, null);
data.set(k + '.trace1', '{');
assert.equal(new SplitTrace(s).previousReact,null);
for (const invalidate of [s => s.pl.ai = true, s => s.stats.jumped = true,
  s => s.stats.late = true, s => s.stats.off++]) {
  data.clear();
  const race = grid('pattaya');
  invalidate(race);
  const invalid = runLane(race,0,0);
  save(race, invalid);
  assert(!invalid.eligible && !data.has(k) && !data.has(k + '.trace1'));
}
Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('blocked'); } });
assert.equal(new SplitTrace(s).previous,null);
console.log('Passed', SITES.length, 'cross-lane comparisons, fixed-tick replay and invalid or missing traces.');
