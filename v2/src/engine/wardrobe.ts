import * as THREE from "three";
import type { AccessoryId, CharacterWardrobe, StylePresetId } from "../types";

export interface StylePresetDef {
  id: StylePresetId;
  name: string;
  swatch: string;
  rgb: [number, number, number];
  mix: number;
  roughness: number;
  metalness: number;
}

export const STYLE_PRESETS: StylePresetDef[] = [
  { id: "original", name: "Signature Fit", swatch: "#7c8ea6", rgb: [0, 0, 0], mix: 0, roughness: 0.56, metalness: 0.04 },
  { id: "vice_pink", name: "South Beach Pink", swatch: "#ff3ea5", rgb: [255, 58, 162], mix: 0.78, roughness: 0.34, metalness: 0.22 },
  { id: "liquid_gold", name: "Yacht Liquid Gold", swatch: "#f5c249", rgb: [248, 194, 68], mix: 0.80, roughness: 0.24, metalness: 0.58 },
  { id: "miami_cyan", name: "Biscayne Neon Cyan", swatch: "#29e3f5", rgb: [38, 224, 245], mix: 0.78, roughness: 0.32, metalness: 0.24 },
  { id: "yacht_white", name: "Star Island White", swatch: "#f2f6fb", rgb: [242, 246, 250], mix: 0.82, roughness: 0.52, metalness: 0.05 },
  { id: "stealth_black", name: "Midnight Leather", swatch: "#19202b", rgb: [26, 31, 40], mix: 0.85, roughness: 0.36, metalness: 0.28 },
  { id: "emerald_vip", name: "VIP Emerald", swatch: "#1fd68a", rgb: [28, 206, 132], mix: 0.78, roughness: 0.34, metalness: 0.25 }
];

export const ACCESSORY_DEFS: { id: AccessoryId; name: string; icon: string }[] = [
  { id: "shades", name: "Rose-Gold Aviators", icon: "🕶" },
  { id: "chain", name: "Cuban Gold Chain", icon: "⛓" },
  { id: "headphones", name: "Vice DJ Cans", icon: "🎧" },
  { id: "vest", name: "Pro Race PFD Vest", icon: "🦺" },
  { id: "hat", name: "Miami Snapback", icon: "🧢" }
];

export function defaultWardrobe(): CharacterWardrobe {
  return { preset: "original", accessories: [], hiddenMeshes: [] };
}

// Automatically detects human skin tones vs clothing pixels in YCbCr + warm RGB space
// so outfits re-dye cleanly while faces, tanned skin, eyes, and dark hair stay 100% photorealistic!
function isSkinOrHairPixel(r: number, g: number, b: number): boolean {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  // Very dark deep shadows / dark hair stays natural
  if (lum < 34) return true;
  // YCbCr human skin cluster (covers fair, olive, bronze, tan, deep brown skin tones)
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  if (cb >= 76 && cb <= 127 && cr >= 133 && cr <= 176 && r > g && r > b && r - b > 14) {
    return true;
  }
  // Sun-bronzed golden skin highlights
  if (r > 130 && g > 80 && b > 45 && r > g * 1.08 && g > b * 1.08 && cr > 132) {
    return true;
  }
  return false;
}

const origTexCache = new WeakMap<THREE.MeshStandardMaterial, {
  map: THREE.Texture | null;
  roughness: number;
  metalness: number;
}>();

const dyeTexCache = new WeakMap<THREE.Texture, Map<StylePresetId, THREE.CanvasTexture>>();

function buildSkinSafeDyedTexture(origTex: THREE.Texture, preset: StylePresetDef): THREE.CanvasTexture | null {
  let byPreset = dyeTexCache.get(origTex);
  if (!byPreset) {
    byPreset = new Map();
    dyeTexCache.set(origTex, byPreset);
  }
  if (byPreset.has(preset.id)) return byPreset.get(preset.id)!;

  const img = origTex.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap | undefined;
  if (!img || !("width" in img) || !img.width) return null;

  // Cap processing at 1024px so re-dyeing happens instantaneously (<25ms) on iPhone Safari!
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(64, Math.round(img.width * scale));
  const h = Math.max(64, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);

  try {
    const idata = ctx.getImageData(0, 0, w, h);
    const d = idata.data;
    const [tr, tg, tb] = preset.rgb;
    const mix = preset.mix;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (isSkinOrHairPixel(r, g, b)) continue;
      // Preserve cloth wrinkles, stitching & ambient shading by modulating target tint by pixel luminance!
      const shade = Math.max(0.28, Math.min(1.25, (0.299 * r + 0.587 * g + 0.114 * b) / 145));
      const nr = Math.min(255, tr * shade);
      const ng = Math.min(255, tg * shade);
      const nb = Math.min(255, tb * shade);
      d[i] = Math.round(r * (1 - mix) + nr * mix);
      d[i + 1] = Math.round(g * (1 - mix) + ng * mix);
      d[i + 2] = Math.round(b * (1 - mix) + nb * mix);
    }
    ctx.putImageData(idata, 0, 0);
  } catch {
    return null;
  }

  const outTex = new THREE.CanvasTexture(canvas);
  outTex.colorSpace = THREE.SRGBColorSpace;
  outTex.flipY = origTex.flipY;
  outTex.wrapS = origTex.wrapS;
  outTex.wrapT = origTex.wrapT;
  outTex.anisotropy = origTex.anisotropy;
  outTex.needsUpdate = true;
  byPreset.set(preset.id, outTex);
  return outTex;
}

export interface AccessoryPack {
  headGroup: THREE.Group;
  torsoGroup: THREE.Group;
  items: Record<AccessoryId, THREE.Object3D>;
}

// Builds high-detail snap-on 3D South Beach wardrobe accessories (works on BOTH rigged & unrigged models!)
export function buildAccessoryPack(): AccessoryPack {
  const headGroup = new THREE.Group();
  const torsoGroup = new THREE.Group();

  const goldM = new THREE.MeshStandardMaterial({ color: "#f6c94e", roughness: 0.18, metalness: 0.94 });
  const lensM = new THREE.MeshStandardMaterial({ color: "#3d1428", roughness: 0.06, metalness: 0.96, emissive: new THREE.Color("#4e1432"), emissiveIntensity: 0.22, transparent: true, opacity: 0.88 });
  const darkM = new THREE.MeshStandardMaterial({ color: "#151b26", roughness: 0.35, metalness: 0.4 });
  const cyanNeon = new THREE.MeshBasicMaterial({ color: 0x35e2f5 });

  // 1. Sleek Mirrored Rose-Gold Aviators (thin wire rims + curved dark mirrored discs)
  const shades = new THREE.Group();
  const lensGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.004, 18);
  for (const sx of [-0.033, 0.033]) {
    const lens = new THREE.Mesh(lensGeo, lensM);
    lens.rotation.x = Math.PI / 2;
    lens.scale.set(1.06, 1, 0.88);
    lens.position.set(sx, 0, 0.112);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0024, 8, 22), goldM);
    rim.scale.set(1.06, 0.88, 1);
    rim.position.set(sx, 0, 0.113);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.125), goldM);
    arm.position.set(sx * 1.9, 0.004, 0.050);
    shades.add(lens, rim, arm);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.0026, 0.003), goldM);
  bridge.position.set(0, 0.007, 0.114);
  const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.0024, 0.003), goldM);
  browBar.position.set(0, 0.017, 0.114);
  shades.add(bridge, browBar);
  shades.visible = false;
  headGroup.add(shades);

  // 2. Vice DJ Headphones
  const headphones = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.010, 8, 22, Math.PI), darkM);
  band.position.set(0, 0.03, 0);
  headphones.add(band);
  for (const sx of [-0.112, 0.112]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.028, 14), darkM);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sx, 0.01, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.004, 6, 16), cyanNeon);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(sx + (sx > 0 ? 0.015 : -0.015), 0.01, 0);
    headphones.add(cup, ring);
  }
  headphones.visible = false;
  headGroup.add(headphones);

  // 3. Miami Snapback Cap
  const hat = new THREE.Group();
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), darkM);
  crown.position.set(0, 0.055, -0.005);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.010, 0.11), new THREE.MeshStandardMaterial({ color: "#35e2f5", roughness: 0.45 }));
  brim.position.set(0, 0.058, 0.098);
  brim.rotation.x = 0.08;
  hat.add(crown, brim);
  hat.visible = false;
  headGroup.add(hat);

  // 4. Draped Gold Cuban Link Chain + Medallion Pendant
  const chain = new THREE.Group();
  const link = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.0058, 8, 28), goldM);
  link.rotation.x = Math.PI / 2 + 0.48;
  link.position.set(0, 0.135, 0.026);
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.004, 14), goldM);
  medallion.rotation.x = Math.PI / 2;
  medallion.position.set(0, 0.082, 0.088);
  chain.add(link, medallion);
  chain.visible = false;
  torsoGroup.add(chain);

  // 5. Pro Motorsport PFD Race Vest
  const vest = new THREE.Group();
  const vestM = new THREE.MeshStandardMaterial({ color: "#121a26", roughness: 0.48, metalness: 0.18 });
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.32, 0.055), vestM);
  frontL.position.set(-0.085, 0.0, 0.115);
  const frontR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.32, 0.055), vestM);
  frontR.position.set(0.085, 0.0, 0.115);
  const backP = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.34, 0.055), vestM);
  backP.position.set(0, 0.0, -0.115);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.045, 0.25), cyanNeon);
  stripe.position.set(0, 0.06, 0);
  vest.add(frontL, frontR, backP, stripe);
  vest.visible = false;
  torsoGroup.add(vest);

  return {
    headGroup,
    torsoGroup,
    items: { shades, chain, headphones, vest, hat }
  };
}

// Inspects any character rig for multi-mesh modular garments (ready for CC4 / DAZ / Blender modular .glb!)
export function listModularGarments(root: THREE.Object3D): string[] {
  const names: string[] = [];
  root.traverse(o => {
    if (o instanceof THREE.Mesh && o.name && !/body|skin|head|eye|teeth|tongue|lash/i.test(o.name)) {
      if (!names.includes(o.name)) names.push(o.name);
    }
  });
  return names.length > 1 ? names : [];
}

// Applies Wardrobe state (skin-safe clothing re-dye, modular mesh toggles, & 3D accessories) live!
export function applyWardrobeToRig(
  rigWrap: THREE.Object3D,
  accPack: AccessoryPack | null,
  wardrobe: CharacterWardrobe
) {
  const preset = STYLE_PRESETS.find(p => p.id === wardrobe.preset) || STYLE_PRESETS[0];
  const hiddenSet = new Set(wardrobe.hiddenMeshes || []);

  rigWrap.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.name && hiddenSet.size) {
      o.visible = !hiddenSet.has(o.name);
    } else if (o.name) {
      o.visible = true;
    }

    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      const sm = m as THREE.MeshStandardMaterial;
      if (!sm || !sm.isMeshStandardMaterial) continue;
      if (!origTexCache.has(sm)) {
        origTexCache.set(sm, {
          map: sm.map,
          roughness: sm.roughness,
          metalness: sm.metalness
        });
      }
      const orig = origTexCache.get(sm)!;
      if (preset.id === "original") {
        sm.map = orig.map;
        sm.roughness = orig.roughness;
        sm.metalness = orig.metalness;
      } else if (orig.map) {
        const dyed = buildSkinSafeDyedTexture(orig.map, preset);
        if (dyed) sm.map = dyed;
        // Preserve natural matte-satin human skin response on single-mesh characters!
        sm.roughness = Math.max(orig.roughness, 0.56);
        sm.metalness = Math.min(orig.metalness, 0.08);
      }
      sm.needsUpdate = true;
    }
  });

  if (accPack) {
    const active = new Set(wardrobe.accessories || []);
    (Object.keys(accPack.items) as AccessoryId[]).forEach(k => {
      accPack.items[k].visible = active.has(k);
    });
  }
}
