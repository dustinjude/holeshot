// What stands on the sand: rows of umbrellas with loungers in front of the hotels, and the lifeguards' huts, each in colours of its own.
import { CLOTH, CONCRETE, GLASS, PLANKS, WOOD, type Kit, type Look, type RGB } from './kit.ts';
import { beachAt, chance, type Plan } from './plan.ts';
import { pack } from './props.ts';
import { WARM } from './lamps.ts';

const CLOTHS: RGB[] = [[.02, .06, .17], [.03, .3, .32], [.62, .2, .1], [.7, .45, .04], [.72, .7, .66], [.03, .2, .12], [.55, .05, .08]];
const PAINTS: [RGB, RGB, RGB][] = [[[.72, .36, .4], [.35, .62, .6], [.78, .74, .6]], [[.3, .6, .66], [.78, .5, .16], [.75, .74, .7]], [[.78, .62, .2], [.62, .22, .3], [.7, .72, .72]], [[.5, .68, .45], [.75, .4, .3], [.76, .72, .6]], [[.6, .45, .66], [.72, .68, .25], [.76, .74, .7]], [[.8, .46, .26], [.2, .42, .55], [.78, .76, .7]]];

/** A hut on legs, about 3 m by 3 m, looking out along +x: a cabin with a big window, a deck with a rail, a ramp down to the sand behind. `v` picks its roof and colours. */
function hut(k: Kit, X: number, Y: number, Z: number, yaw: number, v: number) {
  const C = Math.cos(yaw), S = Math.sin(yaw), at = (x: number, y: number, z: number) => [X + C * x - S * z, Y + y, Z + S * x + C * z] as const, dir = (x: number, y: number, z: number) => [C * x - S * z, y, S * x + C * z] as const, [a, b, c] = PAINTS[v % PAINTS.length], wall: Look = { l: WOOD, c: a, k: PLANKS }, trim: Look = { l: CONCRETE, c: b }, pale: Look = { l: CONCRETE, c }, wood: Look = { l: WOOD, c: [.42, .35, .26], k: PLANKS }, glass: Look = { l: CONCRETE, c: [.02, .02, .02], k: GLASS };
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, w: Look, skip = '', top?: Look) => { const p = at(x, y, z); k.box(p[0], p[1], p[2], hx, hy, hz, yaw, w, skip, top); };
  for (const x of [-1.5, 0, 1.9]) for (const z of [-1.55, 1.55]) box(x, .55, z, .09, .75, .09, trim, 'td'); box(.35, 1.32, 0, 2.05, .09, 1.85, trim, '', wood); // legs and deck
  box(-.35, 2.5, 0, 1.15, 1.1, 1.2, wall, 'td'); for (const z of [-1.21, 1.21]) for (const x of [-1.42, .72]) box(x - .06, 2.5, z, .08, 1.1, .04, pale, 'td'); // cabin and corner boards
  box(.81, 2.75, 0, .02, .52, .92, glass, 'btd'); for (const z of [-1.21, 1.21]) box(-.35, 2.8, z, .6, .4, .02, glass, 'td'); box(.84, 2.17, 0, .06, .05, 1.02, trim); box(.84, 3.32, 0, .06, .05, 1.02, trim);
  for (const y of [1.85, 2.3]) { for (const z of [-1.78, 1.78]) box(.35, y, z, 2, .035, .03, pale); box(2.34, y, 0, .03, .035, 1.8, pale); } for (const [x, z] of [[2.34, -1.78], [2.34, 1.78], [.9, -1.78], [.9, 1.78], [-1.6, -1.78], [-1.6, 1.78]]) box(x, 1.85, z, .045, .5, .045, pale, 'd');
  { const p = [at(-1.7, 1.38, -.55), at(-1.7, 1.38, .55), at(-5.2, -.05, .55), at(-5.2, -.05, -.55)] as const; k.flat(p[0], p[1], p[2], p[3], dir(-.38, .92, 0), wood, 1, [[0, 0], [0, 1.1], [3.7, 1.1], [3.7, 0]]); k.flat(p[0], p[1], p[2], p[3], dir(.38, -.92, 0), wood, .4); for (const z of [-.55, .55]) k.bar(at(-1.7, 2.2, z), at(-5.1, .85, z), .035, pale); }
  const y = 3.6, o = 1.65, kind = v % 4; const slope = (p: readonly [number, number, number][], n: readonly [number, number, number], w: Look) => { const q = p.map(t => at(...t)); k.flat(q[0], q[1], q[2], q[3], dir(...n), w); k.flat(q[0], q[1], q[2], q[3], dir(-n[0], -n[1], -n[2]), w, .5); };
  if (kind === 0) for (const e of [-1, 1]) slope([[-1.9, y + .55, e * o], [1.5, y + .55, e * o], [1.7, y, 0], [-1.9, y, 0]], [0, .95, -e * .3], trim); // a butterfly roof
  else if (kind === 1) for (const [p, q] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const c4 = [[1.5, -o], [1.5, o], [-2, o], [-2, -o]], t = [[.35, -.2], [.35, .2], [-.8, .2], [-.8, -.2]], mx = (c4[p][0] + c4[q][0]) / 2 + .25, mz = (c4[p][1] + c4[q][1]) / 2; slope([[c4[p][0], y - .02, c4[p][1]], [c4[q][0], y - .02, c4[q][1]], [t[q][0], y + .85, t[q][1]], [t[p][0], y + .85, t[p][1]]], [mx * .35, .85, mz * .35], trim); } // hipped
  else if (kind === 2) for (let i = 0; i < 6; i++) { const p = i / 6 * Math.PI, q = (i + 1) / 6 * Math.PI; slope([[-1.9, y - .1 + Math.sin(p) * .8, -Math.cos(p) * 1.4], [1.6, y - .1 + Math.sin(p) * .8, -Math.cos(p) * 1.4], [1.6, y - .1 + Math.sin(q) * .8, -Math.cos(q) * 1.4], [-1.9, y - .1 + Math.sin(q) * .8, -Math.cos(q) * 1.4]], [0, Math.sin((p + q) / 2) + .05, -Math.cos((p + q) / 2)], trim); } // barrel
  else { box(-.2, y + .12, 0, 1.95, .1, 1.75, trim); box(-.2, y + .34, 0, 1.5, .12, 1.3, pale, 'd'); }
  k.bar(at(-1.3, 3.5, 1.1), at(-1.3, 6.1, 1.1), .03, pale); { const p = [at(-1.3, 6.05, 1.1), at(-1.3, 5.4, 1.1), at(-2.25, 5.5, 1.3), at(-2.25, 6.1, 1.3)] as const, f: Look = { l: CONCRETE, c: v % 3 ? [.7, .5, .04] : [.05, .4, .12], k: CLOTH }; k.flat(p[0], p[1], p[2], p[3], dir(0, 0, 1), f); k.flat(p[0], p[1], p[2], p[3], dir(0, 0, -1), f); }
}
export function buildBeach(P: Plan) {
  const { world, solid, still, lamps, id } = P; let huts = 0;
  for (const r of P.rings) { const n = r.kind.length; let s = 0, next = 4, nextHut = 70, row = 0;
    for (let i = 0; i < n; i++) { const dx = r.x[i + 1] - r.x[i], dz = r.z[i + 1] - r.z[i], l = Math.hypot(dx, dz) || 1e-3, tx = dx / l, tz = dz / l, ix = -tz * r.side, iz = tx * r.side; if (r.kind[i] !== 1) { s += l; continue; }
      const spot = (q: number, o: number) => [r.x[i] + tx * q + ix * o, r.z[i] + tz * q + iz * o] as const, ocean = r.x[i] > 1250 && r.z[i] < 560, sea = Math.atan2(-iz, -ix);
      while (next < s + l) { const q = next - s, block = Math.floor(next / 62), inBlock = next / 62 - block; if (q >= 0 && ocean && inBlock < .8 && chance(block, 3) < .66) { const rows = 2 + Math.floor(chance(block, 7) * 3), t = CLOTHS[Math.floor(chance(block, 11) * CLOTHS.length)]; for (let j = 0; j < rows; j++) { const o = 15.5 + j * 4.3, [x, z] = spot(q, o); if (world.ground(x, z) === 4 && world.ground(x + ix * 2, z + iz * 2) === 4 && chance(x, z, 4) < .93) still.add(id.umbrella, x, beachAt(o) - .02, z, sea + (chance(x, z, 5) - .5) * .12, 1, 1, 1, pack(t)); } row++; } next += 3.9; }
      while (nextHut < s + l) { const q = nextHut - s, [x, z] = spot(q, 10.5); if (q >= 0 && (ocean || r.x[i] > 900) && world.ground(x + ix * 3, z + iz * 3) === 4) { hut(solid.at(x, z), x, beachAt(10.5) - .1, z, sea, huts); lamps.add(x, beachAt(10.5) + 3.3, z, WARM, 5, 1.6, 8, .5); huts++; } nextHut += 235; }
      s += l; } void row; }
  return huts;
}
