// The city. The map's real outlines and heights become buildings of a dozen kinds (city/plan.ts), drawn as walls whose depth is worked out in the shader
// (city/facade.ts), with real balconies (city/slabs.ts), roofs and crowns (city/tops.ts), the port (city/port.ts) and the arena (city/arena.ts) on top.
// Everything is cut into squares of the map, so that only what is ahead and near enough is drawn.
import * as THREE from 'three';
import { type Part, type View } from './stage.ts';
import { type World } from '../core/world.ts';
import { plan, type Building } from './city/plan.ts';
import { NEAR, RAILS, facadeMaterial, shell } from './city/facade.ts';
import { slabMaterials, slabs } from './city/slabs.ts';
import { Lamps, Lattice, Trim, trimMaterial } from './city/trim.ts';
import { dressRoofs } from './city/tops.ts';
import { makePort } from './city/port.ts';
import { makeArena } from './city/arena.ts';

const BIG = 980,
  SMALL = 300; // metres to a side: squares of walls and roofs, and of balconies
const LOW = 750; // small houses well inland are hidden behind others from the water; they are drawn only from this near
interface Square {
  o: THREE.Object3D;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  far: number;
}

const squares = (list: Building[], size: number) => {
  const m = new Map<string, Building[]>();
  for (const b of list) {
    const k = Math.floor((b.x + 2450) / size) + ',' + Math.floor((b.z + 2300) / size),
      a = m.get(k);
    a ? a.push(b) : m.set(k, [b]);
  }
  return [...m.values()];
};
const bounds = (l: Building[]) => ({
  x0: Math.min(...l.map(b => b.x)),
  x1: Math.max(...l.map(b => b.x)),
  z0: Math.min(...l.map(b => b.z)),
  z1: Math.max(...l.map(b => b.z))
});

export function makeCity(world: World): Part {
  const all = plan(world),
    group = new THREE.Group(),
    near: Square[] = [],
    wall = facadeMaterial(),
    solid = trimMaterial(),
    bal = slabMaterials(),
    lat = new Lattice(),
    lamps = new Lamps();
  const hidden = (b: Building) => b.low && b.shore > 140;
  for (const l of squares(
    all.filter(b => !hidden(b)),
    BIG
  )) {
    group.add(shell(l, wall));
    const t = new Trim();
    for (const b of l) dressRoofs(b, t, lat, lamps);
    if (t.i.length) group.add(t.mesh(solid));
  }
  for (const l of squares(all.filter(hidden), BIG)) {
    const o = shell(l, wall);
    o.layers.set(0);
    group.add(o);
    near.push({ o, ...bounds(l), far: LOW });
  }
  for (const l of squares(
    all.filter(b => b.tiers.some(t => t.slabs)),
    SMALL
  )) {
    const s = slabs(world, l, bal);
    if (s) {
      group.add(s.group);
      const at = { x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1 };
      near.push({ o: s.group, ...at, far: NEAR[1] }, { o: s.panes, ...at, far: RAILS });
    }
  }
  const port = new Trim(),
    arena = new Trim();
  makePort(world, port, lat, lamps);
  makeArena(world, arena, lamps);
  group.add(port.mesh(solid, true));
  if (arena.i.length) group.add(arena.mesh(solid, true));
  group.add(lat.mesh(), lamps.mesh());
  group.traverse(o => {
    o.matrixAutoUpdate = false;
  }); // nothing here ever moves
  return {
    name: 'city',
    object: group,
    update(v: View) {
      const c = v.cam.position;
      for (const s of near) {
        const dx = Math.max(s.x0 - c.x, 0, c.x - s.x1),
          dz = Math.max(s.z0 - c.z, 0, c.z - s.z1);
        s.o.visible = dx * dx + dz * dz < s.far * s.far;
      }
    }
  };
}
