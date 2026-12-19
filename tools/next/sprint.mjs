// Run with Node 24 after tools/next/mkcore.mjs. No browser or save data required.
import assert from 'node:assert/strict';
import { RaceSession } from '../../app/src/race/session.ts';
import { SITES } from '../../app/src/race/core.generated.js';
import { Sprint } from '../../app/src/race/sprint.ts';

for (const site of SITES) {
  const session = new RaceSession({siteId: site.id, aids: true});
  session.startCountdown(424242, true);
  const pace = session.cfg.autoPace;
  while (session.mode !== 'done' && session.tick < 12000) {
    if (session.mode === 'race') {
      if (!session.st.go && session.wd.t > .1) session.registerTap();
      session.pl.ai = true;
      session.pl.skill = .95;
    }
    const events = session.step({steer: 0, brk: 0, dig: true});
    assert(!events.some(e => e.kind === 'finish'), 'A practice must not award a season finish');
  }
  assert.equal(session.mode, 'done', site.id);
  assert(session.sprint.rank > 0 && session.sprint.rank <= session.wd.skis.length, site.id);
  assert.equal(session.sprint.splits.get(session.pl), session.finT);
  assert.equal(session.cfg.autoPace, pace);
  session.startCountdown(424242);
  assert.equal(session.sprint, null);
}

// Both skis cross on the same step. The rival reached the line first.
const p = {x:0, y:0, tx:1, ty:0, w:100};
const t = {idx:0, x:0, y:30, d:30, right:true};
for (const [y, rank] of [[10, 2], [31, 0], [200, 0]]) {
  const me = {tn:0, x:-3, y, out:0, resc:0};
  const rival = {...me, x:-1, y:0};
  const world = {path:[p], turns:[t], skis:[me,rival], t:1};
  const clock = new Sprint(world, me);
  assert.equal(clock.step(.01, me, false), false);
  me.x = 1;
  rival.x = 3;
  world.t += .01;
  assert(clock.step(.01, me, true));
  assert.equal(clock.rank, rank);
  if (rank) assert(Math.abs(clock.gap - .005) < 1e-9);
  else assert(clock.reason);
}
console.log('Passed', SITES.length, 'sprints, reset, close finish, cut and missed gate.');
