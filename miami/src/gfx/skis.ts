// The skis and the people on them. Every ski is one mesh and every rider is one mesh, whatever they are made of; two stand-ins with few triangles cast
// their shadows. Close ones move with everything they have; far ones are plainer, cast nothing and move less often.
import * as THREE from 'three';
import { type Part, type SkiView, type View } from './stage.ts';
import { clamp, ease, MPH } from '../core/types.ts';
import { tex } from './tex.ts';
import { loadBody, person, SHADE, shapes, type Body } from './skis/body.ts';
import { FIT } from './skis/fit.ts';
import { playerKit, racerKit } from './skis/kit.ts';
import { lookOf, LOOKS } from './skis/looks.ts';
import { paint, type Paint } from './skis/paint.ts';
import { Rider } from './skis/rider.ts';
export { LOOKS };

/** One ski on the water with whoever rides it. `far` holds what stands in for the pair at a distance. */
interface Set {
  look: number;
  me: boolean;
  box: THREE.Group;
  ski: THREE.Mesh;
  man: THREE.SkinnedMesh;
  farSki?: THREE.Mesh;
  farMan?: THREE.SkinnedMesh;
  shade: THREE.Object3D[];
  p: Paint;
  rider: Rider;
  wet: number;
  due: number;
  late: number;
}
const FAR = 38,
  SHADOW = 44; // metres from the camera at which a ski turns plain, and beyond which it casts no shadow

export function makeSkis(): Part {
  const G = new THREE.Group(),
    sets: Set[] = [];
  let hull: Record<string, THREE.BufferGeometry>,
    mask: THREE.Texture,
    relief: THREE.Texture,
    bodies: Record<'hero' | 'racer', Body>,
    cloth: THREE.Material,
    up = false;
  const plain = new THREE.MeshBasicMaterial();
  const load = async () => {
    const data = { flip: false, data: true, repeat: false },
      [h, m, n, hero, racer] = await Promise.all([
        shapes('skis/ski.glb'),
        tex('skis/ski-m.webp', data),
        tex('skis/ski-n.webp', data),
        loadBody('hero', false),
        loadBody('racer', true),
      ]);
    hull = h.shapes;
    mask = m;
    relief = n;
    relief.format = THREE.RGFormat;
    bodies = { hero, racer };
    cloth = playerKit(hero);
    up = true;
  };
  const make = (i: number, s: SkiView): Set => {
    const l = lookOf(s.look),
      box = new THREE.Group(),
      p = paint(mask, relief, l),
      b = bodies[l.body],
      one = person(b),
      racer = l.body === 'racer',
      far = !s.me && racer;
    const ski = new THREE.Mesh(s.me ? hull.near : hull.mid, p.m),
      man = one.mesh(b.shapes.near, racer ? racerKit(b, l, p.plate, false) : cloth),
      shade = [new THREE.Mesh(s.me ? hull.mid : hull.far, plain), one.mesh(b.shapes.far, plain)];
    for (const o of shade) {
      o.layers.set(SHADE);
      o.castShadow = true;
    }
    box.add(ski, man, ...shade);
    G.add(box);
    const out: Set = { look: s.look, me: s.me, box, ski, man, shade, p, rider: new Rider(one.rig, i), wet: 0, due: 0, late: 0 };
    if (far) {
      out.farSki = new THREE.Mesh(hull.far, p.m);
      out.farMan = one.mesh(b.shapes.far, racerKit(b, l, p.plate, true));
      box.add(out.farSki, out.farMan);
    }
    if (s.me) for (const o of [ski, man, ...shade]) o.frustumCulled = false;
    return out;
  };
  const drop = (o: Set) => {
    G.remove(o.box);
    o.p.m.dispose();
    o.p.plate.dispose();
    for (const q of [o.man, o.farMan]) {
      if (!q) continue;
      q.skeleton.dispose();
      if (q.material !== cloth) (q.material as THREE.Material).dispose();
    }
  };
  return {
    name: 'skis',
    object: G,
    ready: load(),
    update(v: View) {
      if (!up) return;
      const cam = v.cam.position;
      v.skis.forEach((s, i) => {
        if (sets[i] && (sets[i].look !== s.look || sets[i].me !== s.me)) {
          drop(sets[i]);
          delete sets[i];
        }
        const o = (sets[i] ??= make(i, s)),
          c = s.craft,
          away = s.me ? 0 : Math.hypot(c.x - cam.x, c.z - cam.z);
        o.box.visible = away < 1600;
        if (!o.box.visible) return;
        o.box.position.set(c.x, c.y, c.z);
        o.box.rotation.set(c.roll, -c.yaw, c.pitch, 'YZX');
        const plainOne = !!o.farSki && away > FAR;
        o.ski.visible = o.man.visible = !plainOne;
        if (o.farSki) o.farSki.visible = o.farMan!.visible = plainOne;
        for (const q of o.shade) q.visible = away < SHADOW;
        for (const h of v.shocks)
          if (h.ski === i && h.kind !== 'land' && h.kind !== 'slap')
            o.rider.knock((h.nx * Math.cos(c.yaw) + h.nz * Math.sin(c.yaw)) * h.force, (h.nz * Math.cos(c.yaw) - h.nx * Math.sin(c.yaw)) * h.force);
        // A rider a hundred metres off does not need his elbows worked out sixty times a second.
        o.late += v.dt;
        if (--o.due <= 0 || o.late > 0.2) {
          o.rider.update(c, o.late);
          const bones = o.man.skeleton.boneTexture!; // handed over now, not in the middle of the main pass
          bones.needsUpdate = true;
          v.stage.r.initTexture(bones);
          o.due = away > 220 ? 6 : away > 90 ? 3 : away > FAR ? 2 : 1;
          o.late = 0;
        }
        o.p.bars.value = o.rider.bars;
        o.p.nozzle.value.set(c.steer * FIT.nozzle.turn, clamp(-c.weight, -1, 1) * 0.12);
        o.p.dial.value.set(clamp(c.rpm, 0.06, 1), Math.round(Math.max(0, c.speed) / MPH));
        o.wet = ease(o.wet, clamp(0.35 + c.speed / 14, 0, 1), c.speed > 4 ? 0.5 : 0.03, v.dt);
        o.p.wet.value = o.wet;
      });
      while (sets.length > v.skis.length) drop(sets.pop()!);
    },
  };
}
