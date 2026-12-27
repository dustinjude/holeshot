// Palms, mangroves, hedges and the houses along the private islands.
// Every plant of the map is one turning card in a single draw. Those near the player are drawn as real shapes instead, from pools that are filled again as the player moves.
// The middle version of a plant and the plain version of a house also throw the shadows, for the near ones too: the outline is the same and it costs a tenth.
import * as THREE from 'three';
import { PROBE, U } from './common.ts';
import { type Part, type View } from './stage.ts';
import { type World } from '../core/world.ts';
import { deepMat, farPlants, loadLeaves, loadTrees, plantMat, Pool, uCut, uEye } from './green/plants.ts';
import { CELL, findSpots, type Spots } from './green/spots.ts';
import { homeDeep, homeMat, HomePool, loadHomes, placeHomes, type Placed } from './green/homes.ts';

/** For each kind of plant: how far the near shape and the middle one reach, in metres, and how many of each may be drawn. */
const REACH: Record<string, [near: number, mid: number, most: number, more: number]> = { royal: [44, 135, 36, 170], coco: [44, 130, 36, 170], sabal: [40, 115, 36, 170], broad: [36, 120, 24, 130], mangrove: [30, 95, 70, 320], mound: [90, 0, 140, 0], hedge: [100, 0, 260, 0] };
/** Houses within this many metres are drawn in full; none is drawn past the second number. */
const HOME = 95, HOMES_END = 2600;

export function makeGreen(world: World): Part {
  const G = new THREE.Group(), near: Pool[] = [], mid: (Pool | null)[] = [], bands: [number, number][] = [], full: HomePool[] = [], plain: HomePool[] = []; let spots: Spots | null = null, homes: Placed | null = null, rad = new Float32Array(0), eye: THREE.Camera | null = null;
  // Whoever is looking from elsewhere than the player's eye (the reflections) gets the far version of everything.
  const asked = (cam: THREE.Camera, m: THREE.Material) => { uCut.value = cam === eye ? 1 : 0; (m as THREE.ShaderMaterial).uniformsNeedUpdate = true; return cam === eye; };
  const ready = Promise.all([loadTrees(), loadHomes(), loadLeaves()]).then(([t, h]) => {
    const s = findSpots(world, t.shapes); rad = Float32Array.from(t.shapes, q => Math.hypot(q.r, q.top / 2)); const deep = deepMat({}), deepS = deepMat({ SHIFT: '1' }), mats = new Map<string, [THREE.ShaderMaterial, THREE.ShaderMaterial]>();
    for (const q of t.shapes) {
      const k = q.name.replace(/\d/, ''), [a, b, most, more] = REACH[k], shift = k === 'mound'; let m = mats.get(k);
      if (!m) { m = [plantMat([0, 0, a * .87, a], { NEAR: '1', BUMP: '1', ...(shift ? { SHIFT: '1' } : {}) }), plantMat([a * .87, a, b, b * 1.12], { NEAR: '1' })]; mats.set(k, m); }
      const p = new Pool(t, q.near, m[0], q.mid ? null : shift ? deepS : deep, most), c = q.mid ? new Pool(t, q.mid, m[1], deep, more) : null; near.push(p); mid.push(c); bands.push(q.mid ? [b, a] : [0, a]); G.add(p.mesh); if (c) G.add(c.mesh);
    }
    const far = farPlants(t, s.a, s.kind, s.order, bands); far.layers.enable(PROBE); far.onBeforeRender = (_r, _s, cam, _g, m) => { asked(cam, m as THREE.Material); }; G.add(far);
    const hn = homeMat(false, HOME), hf = homeMat(true, HOME), hd = homeDeep(); homes = placeHomes(world, h.homes);
    for (const q of h.homes) { const p = new HomePool(h, q.near, hn, null, 24), c = new HomePool(h, q.mid, hf, hd, 64, asked); c.mesh.layers.enable(PROBE); full.push(p); plain.push(c); G.add(p.mesh, c.mesh); }
    spots = s;
  });

  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(), last = { x: 1e9, z: 1e9, dx: 0, dz: 0 };
  /** Which shadow maps something `top` high at (x, z) can throw a shadow into: 0 the sharp one round the craft (10 m each way) and the wide one, 1 only the wide one (50 m each way), 2 neither. */
  const casts = (x: number, z: number, top: number, r: number) => (falls(x, z, top, r, 26, 52) ? falls(x, z, top, r, 3.5, 14.5) ? 0 : 1 : 2);
  const falls = (x: number, z: number, top: number, r: number, ahead: number, wide: number) => {
    const s = U.uSun.value, l = Math.hypot(s.x, s.z) || 1, ux = s.x / l, uz = s.z / l, rx = x - box.x - last.dx * ahead, rz = z - box.z - last.dz * ahead, along = rx * ux + rz * uz, reach = Math.min(90, top * l / Math.max(s.y, .05)), off = along < 0 ? along : Math.max(0, along - reach); return Math.hypot(off, rx * uz - rz * ux) < wide + r;
  };
  const box = { x: 0, z: 0 };
  /** Fills the pools with what is near: in the picture, or able to throw a shadow into it. */
  const fill = (v: View) => {
    const s = spots!, cx = uEye.value.x, cz = uEye.value.z, far = 152; fr.setFromProjectionMatrix(pm.multiplyMatrices(v.cam.projectionMatrix, v.cam.matrixWorldInverse)); box.x = v.x; box.z = v.z;
    const i0 = Math.max(0, Math.floor((cx - far + world.hx) / CELL)), i1 = Math.min(s.w - 1, Math.floor((cx + far + world.hx) / CELL)), j0 = Math.max(0, Math.floor((cz - far + world.hz) / CELL)), j1 = Math.min(s.h - 1, Math.floor((cz + far + world.hz) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let q = s.start[j * s.w + i]; q < s.start[j * s.w + i + 1]; q++) {
      const o = s.order[q], a = 8 * o, k = s.kind[o], x = s.a[a], z = s.a[a + 2], d = Math.hypot(x - cx, s.a[a + 1] - uEye.value.y, z - cz), b = bands[k], m = mid[k]; if (d > Math.max(b[0] * 1.12, b[1]) + 3) continue;
      ball.center.set(x, s.a[a + 1] + rad[k] * .8, z); ball.radius = rad[k] * s.a[a + 3] + 4 + d * .08; const seen = fr.intersectsSphere(ball), rank = d < 125 ? casts(x, z, rad[k] * 2, rad[k]) : 2; if (!seen && rank > 1) continue;
      if (d < b[1] + 3 && (seen || !m)) near[k].put(s.a, a, rank, seen); const body = d > b[1] * .87 - 3; if (m && (rank < 2 || body)) m.put(s.a, a, rank, seen && body);
    }
    for (const p of near) p.flush(); for (const p of mid) p?.flush();
    const h = homes!; for (let i = 0; i < h.n; i++) {
      const a = 12 * i, x = h.a[a] - 3 * Math.cos(h.a[a + 3]), z = h.a[a + 2] + 3 * Math.sin(h.a[a + 3]), d = Math.hypot(x - cx, z - cz); if (d > HOMES_END) continue;
      ball.center.set(x, 5, z); ball.radius = 17 + d * .08; const seen = fr.intersectsSphere(ball), k = h.kind[i]; if (seen && d < HOME * 1.1 + 8) full[k].put(h.a, a, 2, true); const rank = casts(x, z, 11, 14); if (seen || d < 400 || rank < 2) plain[k].put(h.a, a, rank, seen && d > HOME * .85); // those behind are kept for the reflections
    }
    for (const p of full) p.flush(); for (const p of plain) p.flush();
  };
  return {
    name: 'green', object: G, ready,
    update(v) {
      eye = v.cam; uEye.value.copy(v.cam.position); if (!spots) return; const e = v.cam.matrixWorldInverse.elements, dx = -e[2], dz = -e[10]; // the way the camera looks
      if (Math.hypot(v.cam.position.x - last.x, v.cam.position.z - last.z) < 1.2 && dx * last.dx + dz * last.dz > .9995 * Math.hypot(dx, dz) * Math.hypot(last.dx, last.dz)) return; last.x = v.cam.position.x; last.z = v.cam.position.z; last.dx = dx; last.dz = dz; fill(v);
    },
  };
}
