// HOLESHOT Next — Natural Human Skin & Anti-Wax Character Material Calibration
// Eliminates glossy candle-wax specular glare on Meshy/Tripo character faces & bodies,
// adds subtle micro-pore surface grain on HD heads without normal maps, and injects
// warm dermis subsurface wrap lighting while preserving crisp sparkle on metallic jewelry.

import * as THREE from 'three';

let sharedSkinBumpTex: THREE.DataTexture | null = null;

/** Generates a single shared seamless 128x128 fine organic skin-pore micro-bump texture. */
export function getSkinMicroBumpTex(): THREE.DataTexture {
  if (sharedSkinBumpTex) return sharedSkinBumpTex;
  const S = 128;
  const data = new Uint8Array(S * S * 4);
  // Deterministic seamless multi-octave pore grain (wrap-safe via integer frequencies)
  const hash2 = (x: number, y: number) => {
    const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return h - Math.floor(h);
  };
  const valNoise = (u: number, v: number, freq: number) => {
    const fx = u * freq;
    const fy = v * freq;
    const x0 = Math.floor(fx) % freq;
    const y0 = Math.floor(fy) % freq;
    const x1 = (x0 + 1) % freq;
    const y1 = (y0 + 1) % freq;
    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const a = hash2(x0, y0);
    const b = hash2(x1, y0);
    const c = hash2(x0, y1);
    const d = hash2(x1, y1);
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const n =
        valNoise(u, v, 16) * 0.45 +
        valNoise(u, v, 32) * 0.35 +
        valNoise(u, v, 64) * 0.20;
      const byte = Math.max(0, Math.min(255, Math.round(n * 255)));
      const i = (y * S + x) * 4;
      data[i] = byte;
      data[i + 1] = byte;
      data[i + 2] = byte;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  sharedSkinBumpTex = tex;
  return tex;
}

/** Applies natural matte-satin human skin calibration, anti-wax specular damping, and warm SSS wrap to a character rig. */
export function prepCharacterMaterials(
  root: THREE.Object3D,
  envTex: THREE.Texture | null,
  maxAniso: number
): void {
  const bumpTex = getSkinMicroBumpTex();
  root.traverse(o => {
    if (!(o as THREE.Mesh).isMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh) return;
    o.frustumCulled = false;
    const mesh = o as THREE.Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      const isHead = /head/i.test(std.name || '') || /head/i.test(mesh.name || '');

      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.anisotropy = maxAniso;
      }
      if (std.emissiveMap) {
        std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }

      // CRITICAL: Never shrink std.roughness below 1.0 when roughnessMap exists (roughness * roughnessMap.g)!
      if (std.roughnessMap) {
        std.roughness = 1.0;
      } else {
        std.roughness = isHead ? 0.84 : 0.78;
      }

      if (std.metalnessMap) {
        std.metalness = 1.0;
      } else if (typeof std.metalness === 'number' && std.metalness > 0.04) {
        std.metalness = 0.04;
      }

      // Gentle ambient environment reflection so skin never looks like shiny porcelain or candle wax
      if (envTex) {
        std.envMap = envTex;
      }
      std.envMapIntensity = isHead ? 0.12 : 0.16;

      // Add subtle micro-pore bump on HD heads lacking baked normal maps to break up smooth wax highlights
      if (isHead && !std.normalMap && !std.bumpMap) {
        std.bumpMap = bumpTex;
        std.bumpScale = 0.0018;
      }

      // Inject shared lightweight anti-wax specular damping + warm dermis subsurface scatter wrap
      if (!(std.userData as { hsSkinPatched?: boolean }).hsSkinPatched) {
        (std.userData as { hsSkinPatched?: boolean }).hsSkinPatched = true;
        const cacheKey = isHead ? 'hs_skin_head_v1' : 'hs_skin_body_v1';
        const specDirect = isHead ? '0.28' : '0.40';
        const specIndirect = isHead ? '0.26' : '0.38';
        std.customProgramCacheKey = () => cacheKey;
        std.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <lights_fragment_end>',
            `#include <lights_fragment_end>
            {
              // Preserve crisp metallic glint on jewelry/chains while removing plastic wax shine on skin & cloth
              float hsNonMetal = 1.0 - smoothstep(0.25, 0.70, metalnessFactor);
              reflectedLight.directSpecular *= mix(1.0, ${specDirect}, hsNonMetal);
              reflectedLight.indirectSpecular *= mix(1.0, ${specIndirect}, hsNonMetal);
              // Subtle warm dermis subsurface scatter along skin shadow terminators (alive sunlit skin, not gray clay)
              vec3 hsDc = diffuseColor.rgb;
              float hsSkin = hsNonMetal
                * smoothstep(0.025, 0.13, hsDc.r - hsDc.b)
                * smoothstep(-0.02, 0.07, hsDc.r - hsDc.g * 0.94);
              float hsDiffLum = max(reflectedLight.directDiffuse.r, max(reflectedLight.directDiffuse.g, reflectedLight.directDiffuse.b));
              float hsWrap = clamp(1.0 - hsDiffLum * 0.82, 0.0, 1.0);
              reflectedLight.indirectDiffuse += hsDc * vec3(0.115, 0.056, 0.032) * hsSkin * (0.32 + 0.68 * hsWrap);
            }`
          );
        };
      }
      std.needsUpdate = true;
    }
  });
}

/** Warm sun-baked boardwalk / coral-sand ground bounce color (replaces greenish-cyan water bounce on skin). */
export function characterGroundBounceHex(slot: 'm' | 'a' | 'e' | 'n'): string {
  switch (slot) {
    case 'm': return '#bc9678';
    case 'a': return '#c4a688';
    case 'e': return '#c07a58';
    case 'n': return '#263650';
  }
}
