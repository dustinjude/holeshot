// Boats, buoys and channel marks. For now a plain block for each boat.
import * as THREE from 'three';
import { dress, PROBE } from './common.ts';
import { type Part, type View } from './stage.ts';
import { KINDS } from '../core/traffic.ts';
export function makeBoats(): Part {
  const G = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), m = dress(new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .35 })), have = new Map<number, THREE.Object3D>();
  return { name: 'boats', object: G, update(v: View) { for (const b of v.boats) { let o = have.get(b.id); if (!o) { const k = KINDS[b.kind]; o = new THREE.Group(); const h = new THREE.Mesh(box, m); h.scale.set(b.len, k.top * .4, b.beam); h.position.y = k.top * .12; const c = new THREE.Mesh(box, m); c.scale.set(b.len * .4, k.top * .6, b.beam * .7); c.position.y = k.top * .6; for (const q of [h, c]) { q.castShadow = q.receiveShadow = true; q.layers.enable(PROBE); } o.add(h, c); have.set(b.id, o); G.add(o); } o.position.set(b.x, b.y, b.z); o.rotation.set(b.roll, -b.yaw, b.pitch, 'YZX'); } } };
}
