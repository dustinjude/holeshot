// People on their feet, side by side on a plain deck, to judge a body and the way it moves:  figure.html?speeds=0,.8,1.6,2.6,4.2&phase=0.3&from=behind&body=hero&hour=gold
import { App, THREE } from '../src/game/app.ts';
import { makeSky } from '../src/gfx/sky.ts';
import { dress } from '../src/gfx/common.ts';
import { type Part } from '../src/gfx/stage.ts';
import { loadBody, person, type Body } from '../src/gfx/skis/body.ts';
import { playerKit } from '../src/gfx/skis/kit.ts';
import { Walk } from '../src/gfx/skis/walk.ts';
const q = new URLSearchParams(location.search), num = (k: string, d: number) => q.has(k) ? Number(q.get(k)) : d;

(async () => {
  const c = document.querySelector('canvas')!, at = new THREE.Vector3(-900, 1.3, 700), speeds = (q.get('speeds') ?? '0,.8,1.6,2.6,4.2').split(',').map(Number), gap = num('gap', 1.15);
  const G = new THREE.Group(), men: { o: THREE.SkinnedMesh; w: Walk; v: number }[] = [];
  const crowd = (): Part => ({
    name: 'figures', object: G,
    ready: loadBody(q.get('body') ?? 'hero', false).then((b: Body) => {
      const cloth = playerKit(b), floor = new THREE.Mesh(new THREE.BoxGeometry(9, .2, 9), dress(new THREE.MeshStandardMaterial({ color: '#8d8578', roughness: .9 })));
      floor.position.set(at.x, at.y - .1, at.z); floor.receiveShadow = true; G.add(floor);
      speeds.forEach((v, i) => {
        const one = person(b), o = one.mesh(b.shapes[q.get('shape') ?? 'near'], cloth), w = new Walk(one.rig, i), box = new THREE.Group();
        o.castShadow = o.receiveShadow = true; o.frustumCulled = false; box.add(o); box.position.set(at.x, at.y, at.z + (i - (speeds.length - 1) / 2) * gap); G.add(box); men.push({ o, w, v });
      });
    }),
    update(view) { for (const m of men) { m.w.update(m.v, view.dt); const t = m.o.skeleton.boneTexture!; t.needsUpdate = true; view.stage.r.initTexture(t); } },
  });
  const a = await App.start(c, innerWidth, innerHeight, [() => makeSky(), crowd], { dpr: devicePixelRatio, hour: q.get('hour') ?? 'gold', base: '../', density: Math.min(2, devicePixelRatio) });
  a.me.place(at.x + 3, at.z, 0);
  const from = q.get('from') ?? 'behind', far = num('far', 5), d = from === 'behind' ? [-far, 0] : from === 'front' ? [far, 0] : from === 'side' ? [0, far] : [far * .7, far * .7];
  a.chase.update = cam => { if (!cam) return; cam.position.set(at.x + d[0], at.y + num('up', 1.5), at.z + d[1]); cam.up.set(0, 1, 0); cam.lookAt(at.x, at.y + num('high', .95), at.z); cam.fov = num('fov', 34); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  for (const m of men) { m.w.phase = num('phase', 0); for (let i = 0; i < 30; i++) m.w.update(0, 1 / 60); m.w.phase = num('phase', 0); }
  for (let i = 0; i < num('frames', 6); i++) a.draw(i ? 1 / 60 : 1e-4);
  const px = new Uint8Array(4), gl = a.stage.r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  Object.assign(window as object, { lab: a, men, done: { calls: a.stage.cost().calls, tris: a.stage.cost().tris } });
})().catch(e => { (window as unknown as Record<string, string>).fail = String(e?.stack ?? e); });
