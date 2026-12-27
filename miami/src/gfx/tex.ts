// Loads a picture as a texture with the settings that are easy to get wrong.
import * as THREE from 'three';
import { files } from './common.ts';
/** `path` is inside public/. Colour pictures are sRGB and come out linear in the shader; anything else (normals, roughness, masks) must say data: true. */
export async function tex(path: string, o: { data?: boolean; repeat?: boolean; aniso?: number; flip?: boolean; mips?: boolean } = {}) {
  const t = await new THREE.TextureLoader().loadAsync(files.base + path);
  t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = o.repeat === false ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.anisotropy = o.aniso ?? 8; t.flipY = o.flip ?? true; t.generateMipmaps = o.mips !== false;
  t.minFilter = t.generateMipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.needsUpdate = true; return t;
}
