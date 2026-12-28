// People on their feet on a plain deck, to judge a body, what it wears and the way it moves.
//   figure.html?show=poses      one of everything somebody can do, side by side        (look=guest|worker|patrol|kesia..., n=7)
//   figure.html?show=crowd      a party of 31                                           (n=31)
//   figure.html?show=looks      the crowd in a row, standing                            (n=8, look=, pose=)
//   figure.html?show=seat       the crowd on a bench                                    (n=6, look=)
//   figure.html?show=water      swimmers, one of them waving
//   figure.html?show=walk       the player's own body at five speeds                    (speeds=0,.8,1.6,2.6,4.2, body=hero|racer)
// and for all of them: hour=noon|gold|dusk|night, from=front|behind|side|corner, far=metres, up, high, fov, secs=how long they have been at it, dense=dots a point.
// `fig` on the page moves things about by hand; the picture tools use it.
import { App, THREE } from '../src/game/app.ts';
import { makeSky } from '../src/gfx/sky.ts';
import { makeWater } from '../src/gfx/water.ts';
import { makePeople } from '../src/gfx/people.ts';
import { Life } from '../src/gfx/people/life.ts';
import { dress } from '../src/gfx/common.ts';
import { type Part } from '../src/gfx/stage.ts';
import { type Person, type Pose } from '../src/core/types.ts';
import { loadBody, person, type Body } from '../src/gfx/skis/body.ts';
import { playerKit } from '../src/gfx/skis/kit.ts';
import { Walk } from '../src/gfx/skis/walk.ts';

const q = new URLSearchParams(location.search),
  num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d),
  show = q.get('show') ?? 'poses',
  at = new THREE.Vector3(-900, 1.3, 700),
  POSES: Pose[] = ['stand', 'wave', 'cheer', 'sit', 'walk', 'work', 'stand'];

/** The deck, and with show=walk the old row of walking men on it. */
function deck(): Part {
  const G = new THREE.Group(),
    men: { o: THREE.SkinnedMesh; w: Walk; v: number }[] = [],
    floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 14), dress(new THREE.MeshStandardMaterial({ color: '#8d8578', roughness: 0.9 })));
  floor.position.set(at.x, at.y - 0.1, at.z);
  if (show !== 'water') G.add(floor);
  if (show === 'seat') {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 6), dress(new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.7 })));
    bench.position.set(at.x - 0.14, at.y + 0.225, at.z);
    G.add(bench);
  }
  const speeds = (q.get('speeds') ?? '0,.8,1.6,2.6,4.2').split(',').map(Number);
  const rows = (b: Body) => {
    const cloth = playerKit(b);
    speeds.forEach((v, i) => {
      const one = person(b),
        o = one.mesh(b.shapes[q.get('shape') ?? 'near'], cloth),
        w = new Walk(one.rig, i),
        box = new THREE.Group();
      o.castShadow = true;
      o.frustumCulled = false;
      box.add(o);
      box.position.set(at.x, at.y, at.z + (i - (speeds.length - 1) / 2) * num('gap', 1.15));
      G.add(box);
      men.push({ o, w, v });
    });
  };
  return {
    name: 'deck',
    object: G,
    ready: show === 'walk' ? loadBody(q.get('body') ?? 'hero', false).then(rows) : undefined,
    update(view) {
      for (const m of men) {
        m.w.update(m.v, view.dt);
        const t = m.o.skeleton.boneTexture!;
        t.needsUpdate = true;
        view.stage.r.initTexture(t);
      }
    },
  };
}

/** Somebody at a place on the deck: `x` ahead of its middle, `z` to the right. */
const put = (look: string, pose: Pose, x: number, z: number, yaw = 0, more: Partial<Person> = {}): Person =>
  ({ look, pose, x: at.x + x, y: at.y, z: at.z + z, yaw, since: 0, ...more });

/** The same as if the deck were a boat: the places are measured from its middle. */
const ship = { x: at.x, y: at.y, z: at.z, yaw: 0, pitch: 0, roll: 0 },
  aboard = (p: Person): Person => ({ ...p, on: ship });

function scene(): Person[] {
  const n = num('n', show === 'crowd' ? 31 : show === 'looks' ? 8 : show === 'seat' ? 6 : 7),
    look = q.get('look') ?? 'guest',
    gap = num('gap', 1),
    row = (i: number, m: number) => (i - (m - 1) / 2) * gap;
  if (show === 'crowd')
    return Array.from({ length: n }, (_, i) => {
      const r = Math.sqrt((i + 0.5) / n) * 2.6,
        a = i * 2.39996;
      return put(look, i % 3 ? 'stand' : 'cheer', Math.cos(a) * r, Math.sin(a) * r, i * 1.7);
    });
  if (show === 'looks') return Array.from({ length: n }, (_, i) => put(look, (q.get('pose') as Pose) ?? 'stand', 0, row(i, n)));
  if (show === 'seat') return Array.from({ length: n }, (_, i) => aboard({ look, pose: 'sit', x: 0, y: 0.45, z: row(i, n), yaw: 0, since: 0 }));
  if (show === 'water') return [put(look, 'swim', 0, -1.6, 0), put(look, 'wave', 0, 0, 0, { y: -0.62 }), put(look, 'swim', 0.4, 1.7, 0.6)];
  if (show === 'walk') return [];
  return POSES.slice(0, n).map((pose, i) => put(look, pose, 0, row(i, n)));
}

(async () => {
  const c = document.querySelector('canvas')!,
    parts = [() => makeSky(), deck, () => makePeople(), ...(show === 'water' ? [(sea: never, world: never) => makeWater(sea, world)] : [])] as Parameters<typeof App.start>[3];
  const how = { dpr: devicePixelRatio, hour: q.get('hour') ?? 'gold', base: '../', density: num('dense', Math.min(2, devicePixelRatio)) };
  const a = await App.start(c, innerWidth, innerHeight, parts, how);
  const from = q.get('from') ?? 'corner',
    far = num('far', 6),
    eye = from === 'behind' ? [-far, 0] : from === 'front' ? [far, 0] : from === 'side' ? [0, far] : [far * 0.87, far * 0.5],
    lens = { eye: [eye[0], num('up', 1.5), eye[1]], look: [0, num('high', 0.95), 0], fov: num('fov', 40) };
  a.chase.update = (cam) => {
    if (!cam) return;
    cam.position.set(at.x + lens.eye[0], at.y + lens.eye[1], at.z + lens.eye[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(at.x + lens.look[0], at.y + lens.look[1], at.z + lens.look[2]);
    cam.fov = lens.fov;
    cam.updateProjectionMatrix();
  };
  const people = a.stage.parts.find((p) => p.name === 'people')!;
  const fig = {
    a,
    put,
    /** Puts other people on the deck. */
    crowd(list: Person[]) {
      a.people.length = 0;
      a.people.push(...list);
    },
    /** Everybody who stands keeps his arms in the same way: 0 to 8, see HABITS in people/life.ts. */
    habit(n: number) {
      (Life.prototype as unknown as { choose: () => number }).choose = () => n;
    },
    /** Where the player is, whom they look at, from the middle of the deck. */
    him(x: number, z: number) {
      a.me.place(at.x + x, at.z + z, 0);
    },
    view(e: number[], l: number[], fov: number) {
      Object.assign(lens, { eye: e, look: l, fov });
    },
    /** Lets time go by without drawing: whoever walks goes round on the deck. */
    go(secs: number, dt = 1 / 30) {
      for (let t = 0; t < secs; t += dt) {
        for (const p of a.people)
          if (p.pose === 'walk') {
            const v = p.speed ?? 1.35;
            p.x += Math.cos(p.yaw) * v * dt;
            p.z += Math.sin(p.yaw) * v * dt;
            if (Math.abs(p.x - at.x) > 5) p.x = at.x - Math.sign(p.x - at.x) * 5;
          }
        if (show === 'water') a.sea.step(a.me.x, a.me.z, []);
        a.view.dt = dt;
        a.view.x = a.me.x;
        a.view.z = a.me.z;
        a.chase.update(a.stage.cam, a.me, dt, a.sea);
        people.update(a.view);
      }
    },
    shoot(n = 2) {
      for (let i = 0; i < n; i++) a.draw(1e-4);
      const px = new Uint8Array(4),
        gl = a.stage.r.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return a.stage.cost();
    },
  };
  fig.him(num('hx', eye[0]), num('hz', eye[1]));
  fig.crowd(scene());
  if (show === 'walk') a.draw(1e-4);
  fig.go(num('secs', 4));
  const cost = fig.shoot(num('frames', 4));
  Object.assign(window as object, { fig, done: { calls: cost.calls, tris: cost.tris, people: a.people.length } });
})().catch((e) => {
  (window as unknown as Record<string, string>).fail = String(e?.stack ?? e);
});
