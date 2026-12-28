// Works out the pose the people are saved in from the game's own code: node --experimental-strip-types tools/people/bind.mjs joints.json out.json
// In: the joints of the T. Out: for every bone the matrix from the T to that pose, row by row.
import { readFileSync, writeFileSync } from 'node:fs';
import { Rig, BONES, Pose } from '../../src/gfx/skis/rig.ts';
import { atEase } from '../../src/gfx/people/ease.ts';
const [, , from, to] = process.argv,
  rig = new Rig(JSON.parse(readFileSync(from, 'utf8')));
rig.solve(atEase(new Pose(), rig));
writeFileSync(to, JSON.stringify({ bones: BONES, m: rig.full.map((m) => m.clone().transpose().toArray()), at: rig.at.map((v) => v.toArray()) }));
