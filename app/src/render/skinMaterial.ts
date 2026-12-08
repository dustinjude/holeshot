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

const sanitizedHeadMaps = new WeakSet<THREE.Texture>();

/**
 * Replaces exterior black UV-atlas background gutters on HD head textures with
 * neighboring UV edge skin color (4px inward dilation + warm skin fill) so mobile
 * bilinear filtering & mipmaps never bleed a dark collar ring at the neck seam.
 * Flood-fills strictly from image borders so pupils, lashes, and hair stay untouched.
 */
function sanitizeHeadBaseColorMap(tex: THREE.Texture | null | undefined): void {
  if (!tex || sanitizedHeadMaps.has(tex) || typeof document === 'undefined') return;
  const img = tex.image as
    | (HTMLImageElement & { complete?: boolean })
    | ImageBitmap
    | HTMLCanvasElement
    | undefined;
  if (!img) return;
  const w = (img as HTMLImageElement).naturalWidth || (img as { width?: number }).width || 0;
  const h = (img as HTMLImageElement).naturalHeight || (img as { height?: number }).height || 0;
  if (w < 8 || h < 8) return;
  if ('complete' in img && img.complete === false) return;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const nPix = w * h;
    const isGutter = new Uint8Array(nPix);
    const queue = new Int32Array(nPix);
    let qh = 0;
    let qt = 0;

    const isDarkGutter = (idx: number): boolean => {
      const o = idx * 4;
      return d[o] <= 6 && d[o + 1] <= 6 && d[o + 2] <= 6;
    };

    const enqueueIfDark = (idx: number): void => {
      if (!isGutter[idx] && isDarkGutter(idx)) {
        isGutter[idx] = 1;
        queue[qt++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueueIfDark(x);
      enqueueIfDark((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      enqueueIfDark(y * w);
      enqueueIfDark(y * w + (w - 1));
    }

    if (qt === 0) {
      sanitizedHeadMaps.add(tex);
      return;
    }

    while (qh < qt) {
      const idx = queue[qh++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) enqueueIfDark(idx - 1);
      if (x + 1 < w) enqueueIfDark(idx + 1);
      if (y > 0) enqueueIfDark(idx - w);
      if (y + 1 < h) enqueueIfDark(idx + w);
    }

    // 4-pass UV border edge dilation into gutter so adjacent island colors (skin or dark hair) bleed cleanly outward
    let validMask = new Uint8Array(nPix);
    for (let i = 0; i < nPix; i++) validMask[i] = isGutter[i] ? 0 : 1;
    const nextMask = new Uint8Array(validMask);
    const outCopy = new Uint8ClampedArray(d);

    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const idx = row + x;
          if (validMask[idx]) continue;
          let sumR = 0;
          let sumG = 0;
          let sumB = 0;
          let cnt = 0;
          if (x > 0 && validMask[idx - 1]) {
            const o = (idx - 1) * 4;
            sumR += d[o]; sumG += d[o + 1]; sumB += d[o + 2]; cnt++;
          }
          if (x + 1 < w && validMask[idx + 1]) {
            const o = (idx + 1) * 4;
            sumR += d[o]; sumG += d[o + 1]; sumB += d[o + 2]; cnt++;
          }
          if (y > 0 && validMask[idx - w]) {
            const o = (idx - w) * 4;
            sumR += d[o]; sumG += d[o + 1]; sumB += d[o + 2]; cnt++;
          }
          if (y + 1 < h && validMask[idx + w]) {
            const o = (idx + w) * 4;
            sumR += d[o]; sumG += d[o + 1]; sumB += d[o + 2]; cnt++;
          }
          if (cnt > 0) {
            const o = idx * 4;
            outCopy[o] = Math.round(sumR / cnt);
            outCopy[o + 1] = Math.round(sumG / cnt);
            outCopy[o + 2] = Math.round(sumB / cnt);
            nextMask[idx] = 1;
            changed = true;
          }
        }
      }
      d.set(outCopy);
      validMask.set(nextMask);
      if (!changed) break;
    }

    ctx.putImageData(imgData, 0, 0);
    tex.image = canvas;
    tex.needsUpdate = true;
    sanitizedHeadMaps.add(tex);
  } catch {
    // Non-fatal fallback if texture canvas manipulation is unavailable
  }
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
        if (isHead) sanitizeHeadBaseColorMap(std.map);
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.anisotropy = maxAniso;
      }
      if (std.emissiveMap) {
        std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }

      // CRITICAL: Never shrink std.roughness below 1.0 when roughnessMap exists (roughness * roughnessMap.g)!
      // Unify head & body base roughness (0.80) so there is zero reflectivity step at the neck seam.
      if (std.roughnessMap) {
        std.roughness = 1.0;
      } else {
        std.roughness = 0.80;
      }

      if (std.metalnessMap) {
        std.metalness = 1.0;
      } else if (typeof std.metalness === 'number' && std.metalness > 0.04) {
        std.metalness = 0.04;
      }

      // Unified gentle ambient environment reflection for head & neck continuity
      if (envTex) {
        std.envMap = envTex;
      }
      std.envMapIntensity = 0.14;

      // Add subtle micro-pore bump on HD heads lacking baked normal maps to break up smooth wax highlights
      if (isHead && !std.normalMap && !std.bumpMap) {
        std.bumpMap = bumpTex;
        std.bumpScale = 0.0018;
      }

      // Inject shared lightweight anti-wax specular damping + warm dermis subsurface scatter wrap (matched head & body)
      if (!(std.userData as { hsSkinPatched?: boolean }).hsSkinPatched) {
        (std.userData as { hsSkinPatched?: boolean }).hsSkinPatched = true;
        const cacheKey = 'hs_skin_unified_v2';
        const specDirect = '0.32';
        const specIndirect = '0.30';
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
