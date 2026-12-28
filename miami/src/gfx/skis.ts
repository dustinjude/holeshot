// The skis and the people on them. Every ski is one mesh and every rider is one mesh, whatever they are made of; two stand-ins with few triangles cast
// their shadows. Close ones move with everything they have; far ones are plainer, cast nothing and move less often.
//
// What costs time to make (materials, bones, number plates) is made while the game loads and used again and again: a ski that comes on the water takes a set that is
// lying ready and changes its colours, somebody who gets on behind a rider takes a body that is lying ready, and a ghost is another pair of shapes on the same set.
import * as THREE from 'three';
import { type Part, type SkiView, type View } from './stage.ts';
import { clamp, ease, MPH } from '../core/types.ts';
import { tex } from './tex.ts';
import { loadBody, person, SHADE, shapes, type Body } from './skis/body.ts';
import { FIT } from './skis/fit.ts';
import { ghostly, twice } from './skis/ghost.ts';
import { playerKit, racerKit, type Kit } from './skis/kit.ts';
import { lookOf, LOOKS, passenger } from './skis/looks.ts';
import { paint, plateOf, type Paint } from './skis/paint.ts';
import { Passenger } from './skis/passenger.ts';
import { Rider } from './skis/rider.ts';
export { LOOKS };

/** Somebody on a ski, in every shape they are drawn in: close up, at a distance, and what casts their shadow. */
interface Figure {
  bones: THREE.Skeleton;
  near: THREE.SkinnedMesh;
  far?: THREE.SkinnedMesh;
  shade: THREE.SkinnedMesh;
}
/** One ski on the water with whoever rides it. */
interface Set {
  look: number;
  me: boolean;
  body: 'hero' | 'racer';
  box: THREE.Group;
  ski: THREE.Mesh;
  farSki?: THREE.Mesh;
  shade: THREE.Mesh;
  man: Figure;
  kit?: Kit;
  p: Paint;
  rider: Rider;
  mate?: Mate;
  ghost?: THREE.Mesh[]; // the hull, then whoever is on it, each twice
  wet: number;
  due: number;
  late: number;
  fresh: boolean;
}
/** Somebody who can sit behind a rider. */
interface Mate {
  who: string;
  man: Figure;
  kit: Kit;
  seat: Passenger;
  free: boolean;
}
const FAR = 38,
  SHADOW = 44, // metres from the camera at which a ski turns plain, and beyond which it casts no shadow
  READY = 7; // so many racers with their skis are made while the game loads: the most there are in a race

export function makeSkis(): Part {
  const G = new THREE.Group(),
    sets: (Set | undefined)[] = [],
    spare: Set[] = [],
    mates: Mate[] = [];
  let hull: Record<string, THREE.BufferGeometry>,
    mask: THREE.Texture,
    relief: THREE.Texture,
    bodies: Record<'hero' | 'racer', Body>,
    cloth: THREE.Material,
    up = false,
    shown = 0; // pictures drawn so far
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
    sets[0] = make(0, true, 0);
    for (let i = 0; i < READY; i++) spare.push(make(i + 1, false, i + 1));
    spare.push(haunt(make(0, false, 8)));
    for (let i = 0; i < 2; i++) mates.push(mate(i));
    for (const o of spare) o.box.visible = false;
    up = true;
  };

  /** Everything one body needs: bones that can be posed, and its shapes on them. */
  const figure = (b: Body, near: THREE.Material, far?: THREE.Material) => {
    const one = person(b),
      f: Figure = { bones: one.bones, near: one.mesh(b.shapes.near, near), far: far && one.mesh(b.shapes.far, far), shade: one.mesh(b.shapes.far, plain) };
    cast(f.shade);
    return { f, rig: one.rig };
  };
  const cast = (o: THREE.Object3D) => {
    o.layers.set(SHADE);
    o.castShadow = true;
  };
  const make = (look: number, me: boolean, seed: number): Set => {
    const l = lookOf(look),
      box = new THREE.Group(),
      p = paint(mask, relief, l),
      racer = l.body === 'racer',
      kit = racer ? racerKit(bodies.racer, l) : undefined,
      { f, rig } = figure(bodies[l.body], kit?.near ?? cloth, kit?.far),
      ski = new THREE.Mesh(me ? hull.near : hull.mid, p.m),
      shade = new THREE.Mesh(me ? hull.mid : hull.far, plain),
      farSki = kit && !me ? new THREE.Mesh(hull.far, p.m) : undefined;
    cast(shade);
    for (const o of [ski, shade, farSki, f.near, f.far, f.shade]) if (o) box.add(o);
    if (me) for (const o of [ski, shade, f.near, f.shade]) o.frustumCulled = false;
    G.add(box);
    return { look, me, body: l.body, box, ski, farSki, shade, man: f, kit, p, rider: new Rider(rig, seed), wet: 0, due: 0, late: 0, fresh: true };
  };
  /** Gives a set the shapes of a ghost as well. */
  const haunt = (o: Set) => {
    if (o.ghost) return o;
    const m = ghostly(o.p.bars),
      b = bodies[o.body];
    o.ghost = [...twice(m.ski, (q) => new THREE.Mesh(hull.mid, q)), ...twice(m.man, (q) => manOf(o, b.shapes.far, q))];
    o.box.add(...o.ghost);
    return o;
  };
  const manOf = (o: Set, shape: THREE.BufferGeometry, m: THREE.Material) => {
    const q = o.man.near.clone();
    q.geometry = shape;
    q.material = m;
    return q;
  };
  const mate = (seed: number): Mate => {
    const kit = racerKit(bodies.racer, passenger('')),
      { f, rig } = figure(bodies.racer, kit.near, kit.far);
    for (const o of [f.near, f.far!, f.shade]) {
      o.visible = false;
      G.add(o);
    }
    return { who: '', man: f, kit, seat: new Passenger(rig, seed + 3), free: true };
  };

  /** A set for a ski that comes on the water: one that lies ready if there is one, best one that looked the same. */
  const take = (s: SkiView): Set => {
    const body = lookOf(s.look).body,
      fits = spare.filter((o) => o.body === body && o.me === s.me),
      o = fits.find((q) => q.look === s.look && !!q.ghost === !!s.ghost) ?? fits.find((q) => !!q.ghost === !!s.ghost) ?? fits[0];
    if (!o) return make(s.look, s.me, sets.length);
    spare.splice(spare.indexOf(o), 1);
    if (o.look !== s.look) {
      o.look = s.look;
      o.p.wear(lookOf(s.look));
      o.kit?.wear(lookOf(s.look));
    }
    o.fresh = true;
    return o;
  };
  const drop = (i: number) => {
    const o = sets[i];
    sets[i] = undefined;
    if (!o) return;
    alight(o);
    o.box.visible = false;
    spare.push(o);
  };
  /** Somebody gets on behind the rider, or off again. */
  const mount = (o: Set, who: string) => {
    let m = mates.find((q) => q.free);
    if (!m) mates.push((m = mate(mates.length)));
    if (m.who !== who) m.kit.wear(passenger(who));
    m.who = who;
    m.free = false;
    m.seat.begin();
    o.box.add(m.man.near, m.man.far!, m.man.shade);
    o.mate = m;
  };
  const alight = (o: Set) => {
    if (!o.mate) return;
    for (const q of [o.mate.man.near, o.mate.man.far!, o.mate.man.shade]) q.visible = false;
    o.mate.free = true;
    o.mate = undefined;
  };
  /** Shows one body at the distance it is seen from, or not at all. */
  const show = (f: Figure, on: boolean, plainOne: boolean, shade: boolean) => {
    f.near.visible = on && !(plainOne && f.far);
    if (f.far) f.far.visible = on && plainOne;
    f.shade.visible = on && shade;
  };
  /** The bones go to the graphics chip now, not in the middle of the main pass. */
  const send = (f: Figure, v: View) => {
    f.bones.boneTexture!.needsUpdate = true;
    v.stage.r.initTexture(f.bones.boneTexture!);
  };

  /** Behind the cover everything that lies ready is drawn in one picture, far too small to be seen. Shapes, pictures and programs go to the graphics chip then, and not in the
   *  middle of a ride, when the first racer comes near, somebody gets on or the first ghost shows. */
  const rehearse = (v: View, on: boolean) => {
    for (const o of [...spare, ...mates]) {
      const parts = 'box' in o ? [o.ski, o.farSki, o.shade, ...(o.ghost ?? [])] : [];
      for (const q of [...parts, o.man.near, o.man.far, o.man.shade]) {
        if (!q) continue;
        q.visible = on;
        q.frustumCulled = !on;
      }
      if (on) send(o.man, v);
      if ('box' in o) {
        o.box.visible = on;
        o.box.position.copy(v.cam.position);
        o.box.scale.setScalar(on ? 1e-4 : 1);
      }
    }
    if (!on) return;
    for (const l of LOOKS) v.stage.r.initTexture(plateOf(l));
    v.stage.r.initTexture(plateOf(passenger('')));
  };

  return {
    name: 'skis',
    object: G,
    ready: load(),
    update(v: View) {
      if (!up) return;
      if (shown === 1) rehearse(v, false);
      const cam = v.cam.position;
      for (let i = 0; i < v.skis.length; i++) {
        const s = v.skis[i],
          was = sets[i];
        if (was && (was.look !== s.look || was.me !== s.me)) drop(i);
        const o = (sets[i] ??= take(s)),
          c = s.craft,
          away = s.me ? 0 : Math.hypot(c.x - cam.x, c.z - cam.z),
          ghost = !!s.ghost,
          on = s.does !== 'none',
          first = o.fresh;
        o.fresh = false;
        o.box.visible = away < 1600;
        if (!o.box.visible) {
          o.fresh = true;
          continue;
        }
        o.box.position.set(c.x, c.y, c.z);
        o.box.rotation.set(c.roll, -c.yaw, c.pitch, 'YZX');
        if (ghost) haunt(o);
        if (o.mate && (o.mate.who !== s.back || !on || ghost)) alight(o);
        if (s.back && on && !ghost && !o.mate) mount(o, s.back);

        const plainOne = !!o.farSki && away > FAR,
          shade = !ghost && away < SHADOW;
        o.ski.visible = !ghost && !plainOne;
        if (o.farSki) o.farSki.visible = !ghost && plainOne;
        o.shade.visible = shade;
        show(o.man, on && !ghost, plainOne, shade);
        if (o.mate) show(o.mate.man, true, plainOne, shade);
        if (o.ghost) o.ghost.forEach((q, k) => (q.visible = ghost && (k < 2 || on)));

        o.rider.does = s.does === 'sit' || s.does === 'wave' ? s.does : 'ride';
        o.rider.point = s.point;
        o.rider.who = Math.atan2(v.z - c.z, v.x - c.x);
        if (first) o.rider.begin();
        for (const h of v.shocks) {
          if (h.ski !== i || h.kind === 'land' || h.kind === 'slap') continue;
          const f = (h.nx * Math.cos(c.yaw) + h.nz * Math.sin(c.yaw)) * h.force,
            r = (h.nz * Math.cos(c.yaw) - h.nx * Math.sin(c.yaw)) * h.force;
          o.rider.knock(f, r);
          o.mate?.seat.knock(f, r);
        }
        // A rider a hundred metres off does not need his elbows worked out sixty times a second.
        o.late += v.dt;
        if (--o.due <= 0 || o.late > 0.2 || first) {
          if (on) {
            o.rider.update(c, o.late);
            send(o.man, v);
          }
          if (o.mate) {
            o.mate.seat.update(c, o.rider, o.late);
            send(o.mate.man, v);
          }
          o.due = away > 220 ? 6 : away > 90 ? 3 : away > FAR ? 2 : 1;
          o.late = 0;
        }
        o.p.bars.value = on ? o.rider.bars : c.steer * FIT.bars.turn;
        o.p.nozzle.value.set(c.steer * FIT.nozzle.turn, clamp(-c.weight, -1, 1) * 0.12);
        o.p.dial.value.set(clamp(c.rpm, 0.06, 1), Math.round(Math.max(0, c.speed) / MPH));
        o.wet = first ? 0.35 : ease(o.wet, clamp(0.35 + c.speed / 14, 0, 1), c.speed > 4 ? 0.5 : 0.03, v.dt);
        o.p.wet.value = o.wet;
      }
      for (let i = sets.length - 1; i >= v.skis.length; i--) {
        drop(i);
        sets.length = i;
      }
      if (shown === 0) rehearse(v, true);
      shown++;
    },
  };
}
