// Verifies that app/src/race/core.generated.js matches tools/sim.mjs to the exact millisecond (0.000s)
// across multiple courses, directions, and rival paces.
import { A } from '../sim.mjs';
import * as C from '../../app/src/race/core.generated.js';

const TESTS = [
  ['havasu', false, 0],
  ['havasu', false, 0.5],
  ['havasu', false, 1],
  ['havasu', true, 0.78],
  ['pattaya', false, 0.5],
  ['bayou', false, 1],
  ['daytona', false, 0.5],
  ['arena', false, 1],
];

let ok = 0;
for (const [id, rev, lv] of TESTS) {
  const sA = A.SITES.find(s => s.id === id);
  const sC = C.SITES.find(s => s.id === id);
  const run = (lib, site) => {
    const W = lib.makeWorld(site, rev);
    const pl = lib.gridUp(W, 9, 0, lv);
    pl.ai = true;
    pl.skill = 0.9;
    W.go = true;
    const dt = 1 / 120;
    while (W.t < 400 && W.skis.some(s => s.fin == null)) {
      W.env.t = W.t;
      lib.simStep(W, dt);
    }
    return W.skis.map(s => ({ ri: s.ri, fin: s.fin, x: s.x, y: s.y }));
  };
  const rA = run(A, sA);
  const rC = run(C, sC);
  let maxDiff = 0;
  for (let i = 0; i < rA.length; i++) {
    const d = Math.abs((rA[i].fin ?? 999) - (rC[i].fin ?? 999));
    if (d > maxDiff) maxDiff = d;
    if (d > 1e-9 || Math.abs(rA[i].x - rC[i].x) > 1e-9 || Math.abs(rA[i].y - rC[i].y) > 1e-9) {
      throw new Error(`PARITY MISMATCH on ${id} rev=${rev} lv=${lv} ski=${i}: diff=${d}`);
    }
  }
  const win = Math.min(...rC.map(s => s.fin ?? 999));
  console.log(`ok   ${id.padEnd(9)} ${rev ? 'rev' : 'fwd'} pace=${lv.toFixed(2)} | winner ${win.toFixed(3)}s | maxDiff ${maxDiff.toFixed(6)}s`);
  ok++;
}
console.log(`Parity verified: ${ok}/${TESTS.length} full 10-ski races bit-identical to tools/sim.mjs.`);
