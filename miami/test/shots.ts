// The cameras before the ride and before a race: the rider has to stay in the picture all the way from the first shot to behind the ski, and nothing may jump.
import * as THREE from 'three';
import { check, done, load } from './node.ts';
import { Ski } from '../src/core/craft.ts';
import { type Sea, TICK } from '../src/core/sea.ts';
import { Chase } from '../src/game/camera.ts';
import { type Crew } from '../src/game/crew.ts';
import { Shots } from '../src/game/shots.ts';
import { PLACES } from '../src/game/places.ts';
import { Pool } from './riding.ts';
const { world } = await load(), sea = new Pool([{ a: .05, l: 7, d: .4 }]) as unknown as Sea, [x, z] = PLACES.find(p => p.key === 'downtown')!.at;
for (const [name, w, h] of [['upright', 440, 956], ['sideways', 956, 440]] as [string, number, number][]) for (const [what, slot] of [['title', 1], ['line', 1], ['line', 2], ['line', 3], ['line', 4]] as [string, number][]) {
  const me = new Ski(sea, world), rest = [1, 2, 3, 4, 5].map(() => new Ski(sea, world)), yaw = .6, all = [me, ...rest];
  all.forEach((s, i) => { const o = ((i ? (i <= slot ? i - 1 : i) : slot) - 2.5) * 3.6; s.place(x - Math.sin(yaw) * o, z + Math.cos(yaw) * o, yaw); });
  const chase = new Chase(), crew = { all: all.map(ski => ({ ski })), state: what === 'line' ? 'line' : 'practice' } as unknown as Crew, shots = new Shots(chase, crew), cam = new THREE.PerspectiveCamera(60, w / h, .1, 5000), v = new THREE.Vector3(), q = new THREE.Quaternion();
  chase.snap(me);
  for (let i = 0; i < 90; i++) chase.update(cam, me, TICK, sea);
  shots.ride(); if (what === 'line') { for (let i = 0; i < 200; i++) chase.update(cam, me, TICK, sea); shots.lineUp(); chase.update(cam, me, TICK, sea); }
  let out = 0, turn = 0, n = 0; q.copy(cam.quaternion);
  for (let i = 0; i < 200; i++) {
    if (what === 'title') { me.tick(TICK, { steer: 0, throttle: 1, brake: 0, weight: 0 }); }
    chase.update(cam, me, TICK, sea); turn = Math.max(turn, q.angleTo(cam.quaternion)); q.copy(cam.quaternion);
    // Before a race it is enough that somebody of the row is there; at the end it has to be him.
    const seen = (what === 'title' || i > 153 ? [me] : all).some(o => { v.set(o.x, o.y + .8, o.z).project(cam); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1; });
    n++; if (!seen) out++;
  }
  check(`${name}, ${what} ${slot}: there is always a rider in the picture`, !out, `${out} of ${n} pictures without one`);
  check(`${name}, ${what} ${slot}: the view never jumps`, turn < .09, (turn * 57.3).toFixed(1) + ' degrees between two pictures');
}
done();
