// Loads a rider's body and makes copies of it that can be posed one by one.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { files } from '../common.ts';
import { tex } from '../tex.ts';
import { BONES, Pose, Rig } from './rig.ts';
import { bindPose } from './rider.ts';

/** Layer that only the shadow maps look at: stand-ins with few triangles cast the shadows of the detailed meshes. */
export const SHADE = 30;

export const loader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** The meshes of a file by name, in metres and in the file's own axes, whatever way they were packed. */
export async function shapes(path: string) {
  const g = await loader().loadAsync(files.base + path),
    out: Record<string, THREE.BufferGeometry> = {};
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const s = o.geometry as THREE.BufferGeometry,
      p = s.getAttribute('position'),
      v = new THREE.Vector3(),
      f = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      f[i * 3] = v.x;
      f[i * 3 + 1] = v.y;
      f[i * 3 + 2] = v.z;
    }
    (o.geometry as THREE.BufferGeometry).setAttribute('position', new THREE.BufferAttribute(f, 3));
    s.computeBoundingSphere();
    out[o.name] = s;
  });
  return { shapes: out, extras: g.scene.userData };
}

/** The bones as the shader reads them. Nothing here is worked out from bone objects: the rig writes the matrices itself. */
class Bones extends THREE.Skeleton {
  constructor() {
    super(BONES.map(() => new THREE.Bone()));
    this.computeBoneTexture();
    for (let i = 0; i < BONES.length; i++) for (let k = 0; k < 4; k++) this.boneMatrices![i * 16 + k * 5] = 1;
  }
  /** The library calls this for every pass of a picture. The bones go to the graphics chip once, from skis.ts, when the rider has been posed. */
  override update() {}
}

export interface Body {
  shapes: Record<string, THREE.BufferGeometry>;
  joints: Record<string, number[]>;
  knuckles: number[][];
  colour: THREE.Texture;
  relief: THREE.Texture;
}
export async function loadBody(name: string, masks: boolean): Promise<Body> {
  const [g, colour, relief] = await Promise.all([
    shapes(`skis/${name}.glb`),
    tex(`skis/${name}-c.webp`, { flip: false, data: masks }),
    tex(`skis/${name}-n.webp`, { flip: false, data: true }),
  ]);
  relief.format = THREE.RGFormat;
  return { shapes: g.shapes, joints: g.extras.joints, knuckles: g.extras.knuckles, colour, relief };
}
/** One person made of a body: `rig` moves it. Meshes hang in the ski's axes. */
export function person(b: Body) {
  const bones = new Bones(),
    rig = new Rig(b.joints, bones.boneMatrices as unknown as Float32Array);
  rig.bind(bindPose(new Pose()), b.knuckles);
  const mesh = (shape: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.SkinnedMesh(shape, m);
    o.bindMode = THREE.DetachedBindMode;
    o.bind(bones, new THREE.Matrix4());
    o.boundingSphere = new THREE.Sphere(new THREE.Vector3(-0.1, 0.75, 0), 1.25);
    o.matrixAutoUpdate = false;
    return o;
  };
  return { rig, bones, mesh };
}
