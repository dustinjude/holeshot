// The skis and the people on them. For now one of the project's hulls and nobody aboard.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dress, files } from './common.ts';
import { type Part, type View } from './stage.ts';
export function makeSkis(): Part {
  const G = new THREE.Group(); let proto: THREE.Object3D | null = null; const have: THREE.Object3D[] = [];
  const ready = new GLTFLoader().loadAsync(files.base + 'models/ski-apex/model.json').then(g => { const o = new THREE.Group(); g.scene.rotation.y = Math.PI; /* the file points its bow along -x */ o.add(g.scene); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), k = 3.32 / s.x; o.scale.setScalar(k); o.position.set(-(b.min.x + b.max.x) / 2 * k, -b.min.y * k - .42, -(b.min.z + b.max.z) / 2 * k); o.traverse(m => { if (m instanceof THREE.Mesh) { m.castShadow = m.receiveShadow = true; dress(m.material as THREE.Material); } }); proto = o; });
  return { name: 'skis', object: G, ready, update(v: View) { if (!proto) return; v.skis.forEach((s, i) => { let o = have[i]; if (!o) { o = have[i] = new THREE.Group(); o.add(proto!.clone()); G.add(o); } const c = s.craft; o.position.set(c.x, c.y, c.z); o.rotation.set(c.roll, -c.yaw, c.pitch, 'YZX'); o.visible = true; }); for (let i = v.skis.length; i < have.length; i++) have[i].visible = false; } };
}
