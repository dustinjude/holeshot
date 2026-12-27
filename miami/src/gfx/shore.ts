// Ground, beaches, seawalls, docks and bridges, with the traffic on them and their lamps. The parts are made in gfx/shore/; this puts them together
// and keeps what is near the player in detail.
import * as THREE from 'three';
import { files, PROBE, U } from './common.ts';
import { type Part, type View } from './stage.ts';
import { type World } from '../core/world.ts';
import { Cells, Kit } from './shore/kit.ts';
import { farMaterial, loadPics, staticMaterial } from './shore/surface.ts';
import { Copies, Still } from './shore/props.ts';
import { makeShapes } from './shore/shapes.ts';
import { Lamps } from './shore/lamps.ts';
import { rings, type Plan, type RoadPlan } from './shore/plan.ts';
import { buildWalls } from './shore/walls.ts';
import { buildDocks } from './shore/docks.ts';
import { buildBeach } from './shore/beach.ts';
import { buildRoads } from './shore/bridges.ts';
import { Cars } from './shore/cars.ts';
import { makeGround } from './shore/ground.ts';

export function makeShore(world: World): Part {
  const all = new THREE.Group();
  all.add(makeGround(world));
  const chunks: THREE.Mesh[] = [];
  let still: Still | null = null,
    cars: Cars | null = null,
    near: Copies,
    road: Copies;
  const dir = new THREE.Vector3();
  const build = async () => {
    const [plans] = await Promise.all([fetch(files.base + 'shore/roads.json').then(r => r.json() as Promise<RoadPlan[]>), loadPics()]);
    const { shapes, id } = makeShapes(),
      kit = shapes.texture(),
      P: Plan = {
        world,
        solid: new Cells(),
        under: new Cells(true),
        far: new Kit(),
        still: new Still(shapes),
        lamps: new Lamps(),
        id,
        rings: rings(world),
        roads: plans,
      };
    buildWalls(P);
    buildDocks(P);
    buildBeach(P);
    const roads = buildRoads(P);
    for (const [cells, mat] of [
      [P.solid, staticMaterial(false)],
      [P.under, staticMaterial(true)],
    ] as const)
      for (const k of cells.kits.values()) {
        if (!k.m) continue;
        const m = new THREE.Mesh(k.geometry(), mat);
        m.matrixAutoUpdate = false;
        chunks.push(m);
        all.add(m);
      }
    const mirror = new THREE.Mesh(P.far.geometry(), farMaterial());
    mirror.frustumCulled = false;
    mirror.layers.set(PROBE);
    all.add(mirror);
    P.still.close();
    still = P.still;
    near = new Copies(shapes, kit, 3400);
    road = new Copies(shapes, kit, 1300);
    cars = new Cars(roads, id, P.lamps);
    all.add(near.mesh, road.mesh, P.lamps.still(), cars.glow);
  };
  const box = new THREE.Vector3();
  return {
    name: 'shore',
    object: all,
    ready: build(),
    update(v: View) {
      if (!still || !cars) return;
      v.cam.getWorldDirection(dir);
      const l = Math.hypot(dir.x, dir.z) || 1,
        dx = dir.x / l,
        dz = dir.z / l,
        half = Math.atan(1 / v.cam.projectionMatrix.elements[0]),
        c = v.cam.position;
      still.pick(near, c.x, c.z, dx, dz, half);
      cars.drive(road, v.t, c.x, c.z, dx, dz, half, U.uNight.value);
      box.set(v.x, 0, v.z);
      for (const m of chunks) m.castShadow = m.geometry.boundingBox!.distanceToPoint(box) < 48; // only what is close can throw a shadow that is seen
    },
  };
}
