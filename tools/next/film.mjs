// Run with Node 24 after mkcore. Film playback must never mutate race state.
import assert from 'node:assert/strict';
import { SprintFilm, shots } from '../../app/src/race/film.ts';
import { RaceSession } from '../../app/src/race/session.ts';
import { SITES } from '../../app/src/race/core.generated.js';

for (const site of SITES) {
  const s = new RaceSession({siteId:site.id, aids:true});
  s.startCountdown(424242, true);
  const film = new SprintFilm(s.wd);
  while (s.mode !== 'done' && s.tick < 12000) {
    if (s.mode === 'race') {
      if (!s.st.go && s.wd.t > .1) s.registerTap();
      s.pl.ai = true;
      s.pl.skill = .95;
    }
    s.step({steer:0,brk:0,dig:true});
    if (s.mode !== 'count') film.record(s.wd,s.clock,s.tick,s.mode === 'done');
  }
  assert.equal(s.mode,'done');
  assert(film.ready);
  const live = JSON.stringify([s.wd.skis,s.wd.env,s.finT,s.sprint.rank]);
  film.seek(film.end);
  for (const [i,ski] of s.wd.skis.entries()) {
    assert(Math.abs(ski.x-film.world.skis[i].x)<.002);
    assert(Math.abs(ski.y-film.world.skis[i].y)<.002);
  }
  const sample = () => {
    film.seek(film.end*.65);
    const trail = [];
    film.trail(s.wd.skis.indexOf(s.pl),(...p)=>trail.push(p));
    assert(trail.length > 0 && trail.length < 42);
    const angles = shots.flatMap(mode=>[true,false].map(tall=>film.camera(mode,tall)));
    for (const {shot,...args} of angles) assert(Object.values(args).every(Number.isFinite),shot);
    return JSON.stringify([film.world.skis,trail,angles]);
  };
  const first = sample();
  film.seek(-1);
  assert.equal(film.at,film.begin);
  film.seek(film.end+1);
  assert.equal(film.at,film.end);
  assert.equal(sample(),first);
  assert.equal(JSON.stringify([s.wd.skis,s.wd.env,s.finT,s.sprint.rank]),live);
}
const race = new RaceSession({});
const tape = new SprintFilm(race.wd);
for (let i=0;i<=3000;i++) {
  race.wd.t = i/30;
  race.pl.brk = i === 1500 ? 1 : 0;
  tape.record(race.wd,i/30,i*4,false);
}
assert.equal(tape.begin,10);
assert.equal(tape.end,100);
tape.seek(50);
assert.equal(tape.world.pl.brk,1);
tape.seek(49);
assert.equal(tape.world.pl.brk,0);
console.log('Film checks passed for', SITES.length, 'courses and the 90 second buffer.');
