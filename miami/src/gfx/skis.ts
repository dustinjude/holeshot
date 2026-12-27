// The skis and the people on them: one of the project's hulls for now, and a rider who works for his ride.
import * as THREE from 'three';
import { dress, files } from './common.ts';
import { type Part, type View } from './stage.ts';
import { loadBody, loader, person, SHADE, type Body } from './skis/body.ts';
import { Rider } from './skis/rider.ts';

/** One ski on the water with whoever rides it. */
interface Set { box: THREE.Group; rider: Rider; show: THREE.Object3D[] }

export function makeSkis(): Part {
  const G = new THREE.Group(), sets: Set[] = []; let hull: THREE.Object3D | null = null, body: Body, cloth: THREE.Material, plain: THREE.Material;
  const load = async () => {
    const [h, b] = await Promise.all([loader().loadAsync(files.base + 'models/ski-apex/model.json'), loadBody('hero')]); body = b;
    const o = new THREE.Group(); h.scene.rotation.y = Math.PI; o.add(h.scene); o.updateMatrixWorld(true); const x = new THREE.Box3().setFromObject(o), s = x.getSize(new THREE.Vector3()), k = 3.32 / s.x;
    o.scale.set(k, k * 1.08, k * 1.18); o.position.set(-(x.min.x + x.max.x) / 2 * k, -x.min.y * k * 1.08 - .4, -(x.min.z + x.max.z) / 2 * k * 1.18); o.traverse(m => { if (m instanceof THREE.Mesh) { m.castShadow = true; dress(m.material as THREE.Material); } });
    cloth = dress(new THREE.MeshStandardMaterial({ map: b.colour, normalMap: b.relief, metalness: 0, roughness: 1 }), wear); plain = new THREE.MeshBasicMaterial(); hull = o;
  };
  const make = (i: number): Set => {
    const box = new THREE.Group(), p = person(body), near = p.mesh(body.shapes.near, cloth), far = p.mesh(body.shapes.far, plain); far.layers.set(SHADE); far.castShadow = true; box.add(hull!.clone(), near, far); G.add(box); return { box, rider: new Rider(p.rig, i), show: [near] };
  };
  return {
    name: 'skis', object: G, ready: load(), update(v: View) {
      if (!hull) return;
      v.skis.forEach((s, i) => { const o = sets[i] ??= make(i), c = s.craft; o.box.visible = true; o.box.position.set(c.x, c.y, c.z); o.box.rotation.set(c.roll, -c.yaw, c.pitch, 'YZX'); o.rider.update(c, v.dt); });
      for (let i = v.skis.length; i < sets.length; i++) sets[i].box.visible = false;
    },
  };
}
// The colour picture keeps the roughness where others keep how see-through a thing is, and the relief picture holds two of its three numbers.
function wear(s: THREE.WebGLProgramParametersWithUniforms) {
  s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=diffuseColor.a; diffuseColor.a=1.;')
    .replace('#include <normal_fragment_maps>', 'vec3 mapN=vec3(texture2D(normalMap,vNormalMapUv).rg*2.-1.,0.); mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); normal=normalize(tbn*mapN);');
}
