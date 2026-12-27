// Works out the pose a rider's mesh is saved in, from the game's own code:  node --experimental-strip-types miami/tools/skis/bind.mjs joints.json out.json
// In: the joints of the T in the ski's axes. Out: for every bone the matrix from the T to that pose, row by row.
import { readFileSync, writeFileSync } from 'node:fs'; import { Rig, BONES, Pose } from '../../src/gfx/skis/rig.ts'; import { bindPose } from '../../src/gfx/skis/rider.ts';
const [, , from, to] = process.argv, rig = new Rig(JSON.parse(readFileSync(from, 'utf8'))); rig.solve(bindPose(new Pose()));
writeFileSync(to, JSON.stringify({ bones: BONES, miss: rig.miss, m: rig.full.map(m => m.clone().transpose().toArray()), at: rig.at.map(v => v.toArray()) }));
console.log('short by', rig.miss.toFixed(4)); for (const i of [0, 3, 5, 7, 8, 9, 14, 20, 21, 22]) console.log(BONES[i], rig.at[i].toArray().map(v => v.toFixed(3)).join(' '));
