// HOLESHOT Next — Walkable 3D Player Home ("YOUR HOME · BAY 7 WATERFRONT LOFT & PRIVATE #40 SLIP")
// Built for iPhone 18 Pro Max (strict 3-light shared rig, open cutaway side walls so 3rd-person orbit camera never clips,
// floor-to-ceiling open panoramic bay sliders, Private Waterfront Balcony Terrace, Private #40 Canal Slip,
// 3 Upgradable Home Tiers [1: Boathouse Loft -> 2: South Beach Glass Loft -> 3: Plate One Penthouse],
// Dynamic 3D Race Trophy Pedestals + Guest Keepsake Mementos, Living-Room Couch, Wet Bar, Vinyl DJ Rig, & Candlelit Dinner Table).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { HomeTier } from '../story/bridge.ts';

export interface HomeHotspotDef {
  id: string;
  kind: 'couch' | 'drinks' | 'dinner' | 'music' | 'bed' | 'trophies' | 'mirror' | 'balcony' | 'cruise' | 'exit';
  label: string;
  sub: string;
  x: number;
  z: number;
  color: string;
  radius: number;
}

export interface SeatAnchorPair {
  tableX: number;
  tableZ: number;
  hero: { x: number; z: number; yaw: number; seatY: number };
  guest: { x: number; z: number; yaw: number; seatY: number };
}

export const HOME_COUCH_SEATS: SeatAnchorPair = {
  tableX: -2.75,
  tableZ: 0.86,
  hero: { x: -3.28, z: -0.66, yaw: 0.24, seatY: 0.72 },
  guest: { x: -2.28, z: -0.66, yaw: -0.26, seatY: 0.72 },
};

export const HOME_DINNER_SEATS: SeatAnchorPair = {
  tableX: 3.6,
  tableZ: 5.35,
  hero: { x: 2.94, z: 5.35, yaw: Math.PI / 2, seatY: 0.72 },
  guest: { x: 4.26, z: 5.35, yaw: -Math.PI / 2, seatY: 0.72 },
};

export const HOME_HOTSPOTS: readonly HomeHotspotDef[] = [
  {
    id: 'home_couch',
    kind: 'couch',
    label: 'Living-Room Couch · Sit & Lounge',
    sub: 'Sit together on the sectional overlooking Biscayne Bay',
    x: -1.15,
    z: -0.15,
    color: '#24d8e6',
    radius: 2.0,
  },
  {
    id: 'home_drinks',
    kind: 'drinks',
    label: 'Loft Wet Bar · Pour Drinks / Cafecito',
    sub: 'Share top-shelf cocktails or morning Cuban espresso',
    x: 2.25,
    z: -1.1,
    color: '#ffc62a',
    radius: 2.0,
  },
  {
    id: 'home_dinner',
    kind: 'dinner',
    label: 'Balcony Bistro Table · Candlelit Dinner',
    sub: 'Sit across your private waterfront table for two ($45)',
    x: 3.55,
    z: 4.15,
    color: '#ff7048',
    radius: 2.0,
  },
  {
    id: 'home_music',
    kind: 'music',
    label: 'Vinyl DJ Rig · Drop Track & Dance',
    sub: 'Spin Miami bass on your loft speakers & dance together',
    x: -4.65,
    z: 1.45,
    color: '#00f5d4',
    radius: 1.9,
  },
  {
    id: 'home_bed',
    kind: 'bed',
    label: 'Bedroom Suite · Sleep Till Dawn',
    sub: 'Restore 100% Energy · Wake up at sunrise (guests stay over!)',
    x: -2.35,
    z: -4.45,
    color: '#ff5286',
    radius: 2.1,
  },
  {
    id: 'home_trophies',
    kind: 'trophies',
    label: 'Trophy Wall & Renovate Living Space',
    sub: 'Inspect 3D Race Cups, Guest Mementos & upgrade your loft',
    x: 3.5,
    z: -4.75,
    color: '#ffc62a',
    radius: 2.1,
  },
  {
    id: 'home_mirror',
    kind: 'mirror',
    label: 'Bedroom Mirror · Live 3D Wardrobe',
    sub: 'Try on all 14 South Beach looks inside your loft',
    x: -5.25,
    z: -2.35,
    color: '#c084fc',
    radius: 1.85,
  },
  {
    id: 'home_balcony',
    kind: 'balcony',
    label: 'Bayfront Balcony · Overlook Sunset',
    sub: 'Take in Biscayne Bay & check your skyline view together',
    x: 0.85,
    z: 5.15,
    color: '#24d8e6',
    radius: 2.0,
  },
  {
    id: 'home_cruise',
    kind: 'cruise',
    label: 'Private Canal Dock · Ride Miami #40',
    sub: 'Launch straight onto Biscayne Bay from your backyard slip',
    x: -1.35,
    z: 10.35,
    color: '#2de08b',
    radius: 2.35,
  },
  {
    id: 'home_exit',
    kind: 'exit',
    label: 'Downstairs Door · Bay 7 & The Basin',
    sub: 'Step out onto Bay 7 Paddock & The Basin Home Pier',
    x: 0.0,
    z: -5.55,
    color: '#38bdf8',
    radius: 1.95,
  },
];

/** Exact walkable surface elevation anywhere in the Player Home (Interior Loft -> Balcony -> Canal Stairs -> Private #40 Dock). */
export function homeGroundY(x: number, z: number): number {
  // 1. Interior Loft + Private Waterfront Balcony Terrace (z in [-6.6, 7.2], top y = 0.72)
  if (Math.abs(x) <= 6.8 && z >= -6.6 && z <= 7.2) {
    return 0.72;
  }
  // 2. Canal Boarding Stairs sloping 0.72 -> 0.22 (z in [7.2, 9.0], x in [-2.3, 2.3])
  if (Math.abs(x) <= 2.35 && z > 7.2 && z <= 9.0) {
    const u = (z - 7.2) / (9.0 - 7.2);
    return 0.72 - u * (0.72 - 0.22);
  }
  // 3. Private Floating Canal Dock beside Miami #40 (z in [9.0, 12.0], x in [-4.6, 4.6], top y = 0.22)
  if (Math.abs(x) <= 4.65 && z > 9.0 && z <= 12.1) {
    return 0.22;
  }
  return 0.72;
}

// Furniture footprints [cx, cz, halfW, halfD] so Hero & Houseguest walk cleanly around bed, island, couch, DJ booth & tables
const HOME_OBSTACLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [-4.45, -4.95, 1.85, 1.48], // King Platform Bed
  [3.75, -6.18, 2.38, 0.58],  // Trophy & Memento Display Cabinet
  [3.85, -1.15, 1.18, 1.88],  // Kitchenette & Wet Bar Island + Stools
  [-3.15, -1.10, 1.75, 0.72], // Sectional Sofa Seat & Backrest
  [-4.42, -0.22, 0.65, 1.32], // Sectional Sofa Left Chaise Arm
  [-2.75, 0.86, 0.96, 0.56],  // Calacatta Marble Coffee Table
  [-5.75, 1.45, 0.75, 0.95],  // Vinyl DJ Booth Console
  [3.6, 5.35, 0.82, 0.82],    // Balcony Bistro Table & Chairs
  [-4.35, 5.35, 1.55, 1.25],  // West Balcony Plunge Spa / Lounge Daybed
  [-4.65, 3.4, 2.05, 0.22],   // West Glass Slider Panel
  [4.65, 3.4, 2.05, 0.22],    // East Glass Slider Panel
];

export function isInsideHomeWalkable(x: number, z: number): boolean {
  let ok = false;
  if (Math.abs(x) <= 6.35 && z >= -6.15 && z <= 6.95) ok = true; // Interior + Balcony
  else if (Math.abs(x) <= 2.15 && z > 6.95 && z <= 9.1) ok = true; // Canal Stairs
  else if (Math.abs(x) <= 4.35 && z > 9.0 && z <= 11.75) ok = true; // Private Canal Dock

  if (!ok) return false;
  for (const [cx, cz, hw, hd] of HOME_OBSTACLES) {
    if (Math.abs(x - cx) < hw && Math.abs(z - cz) < hd) return false;
  }
  return true;
}

export function homeZoneLabel(x: number, z: number, tierBadge = 'BOATHOUSE LOFT'): string {
  if (z > 8.8) return `PRIVATE #40 SLIP · ${tierBadge}`;
  if (z > 3.4) return `BAYFRONT TERRACE · ${tierBadge}`;
  if (x < -1.5 && z < -2.6) return `BEDROOM SUITE · ${tierBadge}`;
  if (x > 1.4 && z < -3.4) return `TROPHY WALL · ${tierBadge}`;
  if (x > 1.6) return `LOFT WET BAR · ${tierBadge}`;
  return `YOUR HOME · ${tierBadge}`;
}

let sharedBistroLoader: GLTFLoader | null = null;
function getBistroLoader(): GLTFLoader {
  if (!sharedBistroLoader) sharedBistroLoader = new GLTFLoader();
  return sharedBistroLoader;
}

/** Reusable 3D Candlelit Waterfront Bistro Table + Plated Entrees + Crystal Wine Glasses + Facing Chairs! */
export function buildCandlelitDinnerTable(accentHex = '#ff9c5a', loader?: GLTFLoader): THREE.Group {
  const g = new THREE.Group();
  const fallback = new THREE.Group();
  g.add(fallback);

  const woodMat = new THREE.MeshStandardMaterial({ color: '#4a3324', roughness: 0.48, metalness: 0.12 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.82 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: '#1f2d3d', roughness: 0.72, metalness: 0.04 });
  const glowMat = new THREE.MeshBasicMaterial({ color: accentHex });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.04, 16), brassMat);
  base.position.y = 0.02;
  fallback.add(base);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.70, 10), brassMat);
  col.position.y = 0.37;
  fallback.add(col);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.045, 20), woodMat);
  top.position.y = 0.73;
  fallback.add(top);
  const flame = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.12, 10), glowMat);
  flame.position.y = 0.84;
  fallback.add(flame);

  for (const dir of [-1, 1]) {
    const chair = new THREE.Group();
    chair.position.set(dir * 0.66, 0, 0);
    chair.rotation.y = dir < 0 ? Math.PI / 2 : -Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), cushionMat);
    seat.position.y = 0.43;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.05), woodMat);
    back.position.set(0, 0.68, -0.20);
    chair.add(back);
    fallback.add(chair);
  }

  (loader ?? getBistroLoader())
    .loadAsync('/models/hub/bistro-dinner-set/model.json')
    .then(gl => {
      const m = gl.scene;
      m.traverse(o => {
        if (!(o as THREE.Mesh).isMesh) return;
        const mesh = o as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          const std = mat as THREE.MeshStandardMaterial;
          if (!std) continue;
          if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
          if (/flame/i.test(std.name || '')) {
            std.color.set(accentHex);
            if (std.emissive) std.emissive.set(accentHex);
          }
          std.needsUpdate = true;
        }
      });
      fallback.visible = false;
      g.add(m);
    })
    .catch(() => {});

  return g;
}

export interface HomeRig {
  group: THREE.Group;
  waterMat: THREE.ShaderMaterial;
  walkFloors: THREE.Object3D[];
  pickTargets: THREE.Object3D[];
  hotspotRings: Array<{ def: HomeHotspotDef; ring: THREE.Mesh; proxy: THREE.Mesh }>;
  bobbers: Array<{ obj: THREE.Object3D; baseY: number; amp: number; freq: number; phase: number; roll?: number }>;
  eqBars: Array<{ mesh: THREE.Mesh; phase: number }>;
  musicPlaying: boolean;
  setMusicPlaying: (on: boolean) => void;
  syncProgress: (tier: HomeTier, trophies: readonly string[], mementos: readonly string[]) => void;
  dispose: () => void;
}

function makeInteriorFloorTex(mode: 'timber' | 'marble' | 'obsidian'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const x = c.getContext('2d')!;
  if (mode === 'timber') {
    x.fillStyle = '#6f4e37';
    x.fillRect(0, 0, 512, 512);
    const planks = 12;
    const ph = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const sh = ((i * 31) % 18) - 9;
      x.fillStyle = `rgb(${112 + sh}, ${79 + Math.round(sh * 0.7)}, ${54 + Math.round(sh * 0.5)})`;
      x.fillRect(0, i * ph + 1, 512, ph - 2);
      x.fillStyle = 'rgba(24,14,8,0.42)';
      x.fillRect(0, i * ph, 512, 2);
    }
  } else if (mode === 'marble') {
    x.fillStyle = '#EAE6DF';
    x.fillRect(0, 0, 512, 512);
    x.strokeStyle = 'rgba(150,145,138,0.22)';
    x.lineWidth = 2;
    for (let k = 0; k <= 512; k += 128) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k, 512);
      x.stroke();
      x.beginPath();
      x.moveTo(0, k);
      x.lineTo(512, k);
      x.stroke();
    }
    x.strokeStyle = 'rgba(180,170,158,0.18)';
    for (let v = 0; v < 14; v++) {
      x.beginPath();
      x.moveTo((v * 73) % 512, 0);
      x.bezierCurveTo(180, 170, 310, 340, ((v * 139) + 220) % 512, 512);
      x.stroke();
    }
  } else {
    x.fillStyle = '#141923';
    x.fillRect(0, 0, 512, 512);
    x.strokeStyle = 'rgba(212,175,55,0.28)';
    x.lineWidth = 2;
    for (let k = 0; k <= 512; k += 128) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k, 512);
      x.stroke();
      x.beginPath();
      x.moveTo(0, k);
      x.lineTo(512, k);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 3);
  t.needsUpdate = true;
  return t;
}

export function buildHomeWorld(
  loader: GLTFLoader,
  waterNoiseTex: THREE.CanvasTexture,
  maxAniso: number,
  getEnv: () => THREE.Texture | null,
  loadHubProp: (name: string) => Promise<THREE.Group>
): HomeRig {
  const group = new THREE.Group();
  const walkFloors: THREE.Object3D[] = [];
  const pickTargets: THREE.Object3D[] = [];
  const hotspotRings: HomeRig['hotspotRings'] = [];
  const bobbers: HomeRig['bobbers'] = [];
  const eqBars: HomeRig['eqBars'] = [];

  const floorTexTimber = makeInteriorFloorTex('timber');
  const floorTexMarble = makeInteriorFloorTex('marble');
  const floorTexObsidian = makeInteriorFloorTex('obsidian');
  floorTexTimber.anisotropy = maxAniso;
  floorTexMarble.anisotropy = maxAniso;
  floorTexObsidian.anisotropy = maxAniso;

  // ---------- 1. Biscayne Canal Seabed & Turquoise Canal Water Shader ----------
  const bedGeo = new THREE.PlaneGeometry(340, 340);
  bedGeo.rotateX(-Math.PI / 2);
  const bedMesh = new THREE.Mesh(bedGeo, new THREE.MeshBasicMaterial({ color: '#0c3f5c' }));
  bedMesh.position.y = -1.65;
  group.add(bedMesh);

  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uT: { value: 0 },
      uNoise: { value: waterNoiseTex },
      uDeep: { value: new THREE.Color('#084266') },
      uShal: { value: new THREE.Color('#20cfc8') },
      uZen: { value: new THREE.Color('#1864c8') },
      uHor: { value: new THREE.Color('#d0f2fa') },
      uSun: { value: new THREE.Vector3(0.4, 0.5, -0.6).normalize() },
      uSunCol: { value: new THREE.Color('#fff4de') },
      uFogCol: { value: new THREE.Color('#d0f2fa') },
      uFogD: { value: 0.0020 },
      uGlow: { value: 0.35 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uT, uFogD, uGlow;
      uniform sampler2D uNoise;
      uniform vec3 uDeep, uShal, uZen, uHor, uSun, uSunCol, uFogCol;
      varying vec3 vW;
      void main() {
        vec2 uv1 = vW.xz * 0.035 + vec2(uT * 0.020, -uT * 0.015);
        vec2 uv2 = vW.xz * 0.062 + vec2(-uT * 0.015, uT * 0.022);
        vec3 n1 = texture2D(uNoise, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNoise, uv2).rgb * 2.0 - 1.0;
        vec3 N = normalize(vec3((n1.x + n2.x) * 0.13, 1.0, (n1.z + n2.z) * 0.13));
        vec3 V = normalize(cameraPosition - vW);
        float NoV = max(dot(N, V), 0.001);
        float F = 0.04 + 0.90 * pow(1.0 - NoV, 4.2);
        float nearDock = clamp(1.2 - length((vW.xz - vec2(0.0, 10.5)) * 0.045), 0.0, 1.0);
        vec3 base = mix(uDeep, uShal, 0.28 + nearDock * 0.56);
        vec3 R = reflect(-V, N);
        vec3 sky = mix(uHor, uZen, clamp(R.y * 1.4, 0.0, 1.0));
        vec3 col = mix(base, sky, F * 0.65);
        vec3 H = normalize(normalize(uSun) + V);
        col += uSunCol * (pow(max(dot(N, H), 0.0), 160.0) * 1.25 + pow(max(dot(N, H), 0.0), 24.0) * 0.16);
        // Cyan & gold underwater canal LED glow beneath your private balcony & #40 slip!
        float slipD = length((vW.xz - vec2(0.0, 11.2)) * vec2(0.11, 0.18));
        col += vec3(0.08, 0.92, 0.96) * exp(-slipD * slipD * 1.2) * (0.26 + uGlow * 0.85);
        float balcD = length((vW.xz - vec2(0.0, 6.2)) * vec2(0.09, 0.18));
        col += vec3(1.0, 0.74, 0.34) * exp(-balcD * balcD * 1.3) * (0.12 + uGlow * 0.55);
        float d = length(cameraPosition - vW);
        float fogF = 1.0 - exp(-pow(d * uFogD, 2.0));
        col = mix(col, uFogCol, clamp(fogF, 0.0, 1.0));
        gl_FragColor = vec4(col, 0.90);
      }
    `,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.0;
  waterMesh.renderOrder = 2;
  group.add(waterMesh);

  // ---------- 2. Loft Architecture, Terrace, Canal Stairs & Private #40 Slip ----------
  const interiorFloorMat = new THREE.MeshStandardMaterial({
    map: floorTexTimber,
    roughness: 0.46,
    metalness: 0.08,
    envMapIntensity: 0.55,
  });
  const balconyDeckMat = new THREE.MeshStandardMaterial({
    map: floorTexTimber,
    roughness: 0.54,
    metalness: 0.05,
    envMapIntensity: 0.42,
  });
  const rearWallMat = new THREE.MeshStandardMaterial({ color: '#4a3228', roughness: 0.74, metalness: 0.06 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1e2631', roughness: 0.34, metalness: 0.68 });
  const coveLedMat = new THREE.MeshBasicMaterial({ color: '#ffbe66' });
  const sofaMat = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.64, metalness: 0.04 });
  const barBodyMat = new THREE.MeshStandardMaterial({ color: '#2b221c', roughness: 0.48, metalness: 0.18 });
  const barTopMat = new THREE.MeshStandardMaterial({ color: '#d8cfc2', roughness: 0.24, metalness: 0.14 });
  const glassRailMat = new THREE.MeshStandardMaterial({
    color: '#bdeeff',
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: 0.34,
  });

  // Interior Loft Slab (x in [-6.8, 6.8], z in [-6.6, 3.4], top y = 0.72)
  const loftFloor = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.36, 10.0), interiorFloorMat);
  loftFloor.position.set(0, 0.54, -1.6);
  group.add(loftFloor);

  // Private Waterfront Balcony Terrace (x in [-6.8, 6.8], z in [3.4, 7.2], top y = 0.72)
  const terraceFloor = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.28, 3.8), balconyDeckMat);
  terraceFloor.position.set(0, 0.58, 5.3);
  group.add(terraceFloor);

  // Support pilings under waterfront terrace & loft foundation
  const pileMat = new THREE.MeshStandardMaterial({ color: '#293038', roughness: 0.55, metalness: 0.35 });
  for (const px of [-6.2, -2.4, 2.4, 6.2]) {
    for (const pz of [3.6, 7.0]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 2.3, 10), pileMat);
      p.position.set(px, -0.45, pz);
      group.add(p);
    }
  }

  // Canal Boarding Stairs (z = 7.2 -> 9.0, y = 0.72 -> 0.22) + Private Floating Canal Dock (z = 9.0 -> 12.0, y = 0.22)
  for (let s = 0; s < 5; s++) {
    const u = (s + 0.5) / 5;
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.38), balconyDeckMat);
    step.position.set(0, 0.72 - u * 0.5 - 0.04, 7.2 + u * 1.8);
    group.add(step);
  }
  const canalDock = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 3.0), balconyDeckMat);
  canalDock.position.set(0, 0.08, 10.5);
  group.add(canalDock);

  // Invisible Exact Walkable Collision Planes for Tap-to-Walk
  const invMat = new THREE.MeshBasicMaterial({ visible: false });
  const addWalkPlane = (w: number, d: number, x: number, y: number, z: number, rotX = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), invMat);
    p.rotation.x = -Math.PI / 2 + rotX;
    p.position.set(x, y, z);
    group.add(p);
    walkFloors.push(p);
  };
  addWalkPlane(13.2, 13.6, 0, 0.72, 0.2); // Interior + Balcony
  addWalkPlane(4.4, 2.0, 0, 0.47, 8.1, 0.27); // Canal Stairs
  addWalkPlane(9.0, 3.0, 0, 0.22, 10.5); // Private Canal Dock

  // North Rear Feature Wall (z = -6.68) + Low Cutaway Side Walls (height 1.05m so 3rd-person orbit camera never clips!)
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(13.8, 3.1, 0.28), rearWallMat);
  northWall.position.set(0, 2.27, -6.72);
  group.add(northWall);

  // Glowing LED cove crown strip across north feature wall
  const northCove = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.07, 0.12), coveLedMat);
  northCove.position.set(0, 3.65, -6.54);
  group.add(northCove);

  for (const sx of [-6.85, 6.85]) {
    const lowSide = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 10.2), rearWallMat);
    lowSide.position.set(sx, 1.24, -1.6);
    group.add(lowSide);
    const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 10.2), trimMat);
    sideCap.position.set(sx, 1.78, -1.6);
    group.add(sideCap);
    // Sleek architectural corner columns + open skylight beam
    for (const cz of [-6.6, 3.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.15, 0.24), trimMat);
      col.position.set(sx, 2.28, cz);
      group.add(col);
    }
  }
  // Open-air architectural header beam spanning the panoramic bay sliders at z = 3.4
  const sliderHeader = new THREE.Mesh(new THREE.BoxGeometry(13.9, 0.24, 0.28), trimMat);
  sliderHeader.position.set(0, 3.74, 3.4);
  group.add(sliderHeader);
  const sliderCove = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.05, 0.10), coveLedMat);
  sliderCove.position.set(0, 3.60, 3.4);
  group.add(sliderCove);

  // Left & Right Panoramic Glass Sliding Door Panels (center 5.0m wide open to the waterfront balcony!)
  for (const gx of [-4.65, 4.65]) {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.85, 0.08), glassRailMat);
    glass.position.set(gx, 2.15, 3.4);
    group.add(glass);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.16, 0.08, 0.14), trimMat);
    frame.position.set(gx, 0.76, 3.4);
    group.add(frame);
  }

  // Waterfront Balcony Glass & Brushed-Steel Railing (with center stair opening at x in [-2.2, 2.2])
  for (const rx of [-4.55, 4.55]) {
    const railGlass = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.92, 0.06), glassRailMat);
    railGlass.position.set(rx, 1.22, 7.16);
    group.add(railGlass);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.48, 0.06, 0.10), trimMat);
    topBar.position.set(rx, 1.70, 7.16);
    group.add(topBar);
  }
  for (const sx of [-6.76, 6.76]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 3.75), glassRailMat);
    sideGlass.position.set(sx, 1.22, 5.28);
    group.add(sideGlass);
    const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 3.8), trimMat);
    sideBar.position.set(sx, 1.70, 5.28);
    group.add(sideBar);
  }

  // ---------- 3. Foyer Exit Door Back to Bay 7 (x: 0, z: -6.55) ----------
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.35, 0.16), trimMat);
  doorFrame.position.set(0, 1.9, -6.56);
  group.add(doorFrame);
  const doorGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 2.15, 0.18),
    new THREE.MeshStandardMaterial({ color: '#132a3e', roughness: 0.2, metalness: 0.45 })
  );
  doorGlass.position.set(0, 1.86, -6.55);
  group.add(doorGlass);
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.18, 0.06),
    new THREE.MeshBasicMaterial({ color: '#24d8e6' })
  );
  exitSign.position.set(0, 3.18, -6.52);
  group.add(exitSign);

  // ---------- 4. Architectural Home Loft Furniture Suite, Vinyl DJ Rig & Trophy Gallery ----------
  let lastTier: HomeTier = 1;
  let lastTrophies: readonly string[] = [];
  let lastMementos: readonly string[] = [];

  const loftSofaMats: THREE.MeshStandardMaterial[] = [];
  const loftDuvetMats: THREE.MeshStandardMaterial[] = [];
  const loftBarBodyMats: THREE.MeshStandardMaterial[] = [];
  const loftBarTopMats: THREE.MeshStandardMaterial[] = [];
  const loftCoveMats: THREE.MeshStandardMaterial[] = [];
  let glbWestLounge: THREE.Object3D | null = null;
  let glbTerraceSpa: THREE.Object3D | null = null;

  const loftSuiteGroup = new THREE.Group();
  loftSuiteGroup.position.set(0, 0.72, 0);
  group.add(loftSuiteGroup);

  const applyLoftTierPalette = (tier: HomeTier) => {
    const sofaHex = tier === 1 ? '#ffffff' : tier === 2 ? '#eef3f8' : '#e6d2cf';
    const duvetHex = tier === 1 ? '#ffffff' : tier === 2 ? '#c8e4ec' : '#ebd9b4';
    const bodyHex = tier === 1 ? '#ffffff' : tier === 2 ? '#d6dce6' : '#c8ced8';
    const topHex = tier === 1 ? '#ffffff' : tier === 2 ? '#f8fafc' : '#f5e2ba';
    const ledHex = tier === 1 ? '#ffbe66' : tier === 2 ? '#38d6e6' : '#fbbf24';

    if (tier === 1) {
      interiorFloorMat.map = floorTexTimber;
      interiorFloorMat.roughness = 0.48;
      rearWallMat.color.set('#4a3228');
    } else if (tier === 2) {
      interiorFloorMat.map = floorTexMarble;
      interiorFloorMat.roughness = 0.24;
      rearWallMat.color.set('#1e293b');
    } else {
      interiorFloorMat.map = floorTexObsidian;
      interiorFloorMat.roughness = 0.16;
      rearWallMat.color.set('#0b1120');
    }
    interiorFloorMat.needsUpdate = true;

    sofaMat.color.set(tier === 1 ? '#d8cfc4' : tier === 2 ? '#e2e8f0' : '#7f1d1d');
    barBodyMat.color.set(tier === 1 ? '#4a3528' : tier === 2 ? '#1e293b' : '#111827');
    barTopMat.color.set(tier === 1 ? '#ece7df' : tier === 2 ? '#f8fafc' : '#fde68a');
    coveLedMat.color.set(ledHex);

    for (const m of loftSofaMats) m.color.set(sofaHex);
    for (const m of loftDuvetMats) m.color.set(duvetHex);
    for (const m of loftBarBodyMats) m.color.set(bodyHex);
    for (const m of loftBarTopMats) m.color.set(topHex);
    for (const m of loftCoveMats) {
      m.color.set(ledHex);
      if (m.emissive) m.emissive.set(ledHex);
    }

    if (glbWestLounge) glbWestLounge.visible = tier === 1;
    if (glbTerraceSpa) glbTerraceSpa.visible = tier >= 2;
    tier3PenthouseCrown.visible = tier >= 3;
  };

  loader
    .loadAsync('/models/hub/home-loft-furniture/model.json')
    .then(gl => {
      const m = gl.scene;
      m.traverse(o => {
        if (o.name === 'WestTerraceLounge') glbWestLounge = o;
        if (o.name === 'TerraceSpa') glbTerraceSpa = o;
        if (!(o as THREE.Mesh).isMesh) return;
        const mesh = o as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          const std = mat as THREE.MeshStandardMaterial;
          if (!std) continue;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.anisotropy = maxAniso;
          }
          const env = getEnv();
          if (env) std.envMap = env;
          const mname = std.name || '';
          if (/mirror/i.test(mname)) std.envMapIntensity = 1.05;
          else if (/brass|steel/i.test(mname)) std.envMapIntensity = 0.78;
          else if (/bar_top|marble/i.test(mname)) std.envMapIntensity = 0.42;
          else std.envMapIntensity = 0.22;

          if (/mat_sofa/i.test(mname)) loftSofaMats.push(std);
          else if (/mat_duvet/i.test(mname)) loftDuvetMats.push(std);
          else if (/mat_bar_body/i.test(mname)) loftBarBodyMats.push(std);
          else if (/mat_bar_top/i.test(mname)) loftBarTopMats.push(std);
          else if (/mat_cove_led/i.test(mname)) loftCoveMats.push(std);
          std.needsUpdate = true;
        }
      });
      loftSuiteGroup.add(m);
      applyLoftTierPalette(lastTier);
    })
    .catch(() => {});

  // Real Tripo/Blender DJ Booth Console at (-5.75, 0.72, 1.45) facing East toward lounge
  const djBoothAnchor = new THREE.Group();
  djBoothAnchor.position.set(-5.75, 0.72, 1.45);
  djBoothAnchor.rotation.y = Math.PI / 2;
  group.add(djBoothAnchor);
  loader
    .loadAsync('/models/sandbar/dj-booth/model.json')
    .then(gl => {
      const m = gl.scene;
      m.traverse(o => {
        if (!(o as THREE.Mesh).isMesh) return;
        const mats = Array.isArray((o as THREE.Mesh).material)
          ? ((o as THREE.Mesh).material as THREE.Material[])
          : [(o as THREE.Mesh).material];
        for (const mat of mats) {
          const std = mat as THREE.MeshStandardMaterial;
          if (!std) continue;
          if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
          const env = getEnv();
          if (env) std.envMap = env;
          std.envMapIntensity = 0.35;
          std.needsUpdate = true;
        }
      });
      const bb = new THREE.Box3().setFromObject(m);
      const sz = bb.getSize(new THREE.Vector3());
      const span = Math.max(0.1, sz.x, sz.z);
      const sc = 1.52 / span;
      m.scale.setScalar(sc);
      const bb2 = new THREE.Box3().setFromObject(m);
      const c2 = bb2.getCenter(new THREE.Vector3());
      m.position.set(-c2.x, -bb2.min.y, -c2.z);
      djBoothAnchor.add(m);
    })
    .catch(() => {});

  const eqColors = ['#24d8e6', '#00f5d4', '#ff5286', '#ffc62a', '#24d8e6'];
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.16, 0.08),
      new THREE.MeshBasicMaterial({ color: eqColors[i] })
    );
    bar.position.set(-5.25, 1.56, 1.05 + i * 0.20);
    group.add(bar);
    eqBars.push({ mesh: bar, phase: i * 1.1 });
  }

  // ---------- 5. Dynamic 3D Championship Trophy & Guest Memento Display Shelves ----------
  const goldMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.22, metalness: 0.90 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.26, metalness: 0.86 });
  const TROPHY_SLOTS: ReadonlyArray<{ key: string; x: number; y: number; accent: string }> = [
    { key: 'dawn_duel', x: 1.95, y: 2.25, accent: '#24d8e6' },
    { key: 'havasu', x: 2.55, y: 2.25, accent: '#f97316' },
    { key: 'pattaya', x: 3.15, y: 2.25, accent: '#ec4899' },
    { key: 'bayou', x: 3.75, y: 2.25, accent: '#22c55e' },
    { key: 'redrock', x: 4.35, y: 2.25, accent: '#fb7185' },
    { key: 'daytona', x: 4.95, y: 2.25, accent: '#38bdf8' },
    { key: 'stormhead', x: 5.55, y: 2.25, accent: '#f59e0b' },
    { key: 'arena', x: 2.15, y: 1.865, accent: '#a855f7' },
    { key: 'glacier', x: 2.75, y: 1.865, accent: '#67e8f9' },
    { key: 'lagoon', x: 3.35, y: 1.865, accent: '#2dd4bf' },
    { key: 'river', x: 3.95, y: 1.865, accent: '#60a5fa' },
    { key: 'cayman', x: 4.55, y: 1.865, accent: '#facc15' },
    { key: 'podium', x: 5.15, y: 1.865, accent: '#cbd5e1' },
  ];

  // Sleek middle oak + brass trophy shelf mounted between memento gallery (y=1.48) and crown shelf (y=2.25)
  const midShelfBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.1, 0.045, 0.36),
    new THREE.MeshStandardMaterial({ color: '#3b281d', roughness: 0.42, metalness: 0.14 })
  );
  midShelfBoard.position.set(3.75, 1.842, -6.16);
  group.add(midShelfBoard);
  const midShelfLip = new THREE.Mesh(
    new THREE.BoxGeometry(4.12, 0.018, 0.025),
    goldMat
  );
  midShelfLip.position.set(3.75, 1.842, -5.97);
  group.add(midShelfLip);

  const trophyMeshes = new Map<string, THREE.Group>();
  for (const ts of TROPHY_SLOTS) {
    const tg = new THREE.Group();
    tg.position.set(ts.x, ts.y, -6.14);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.125, 0.028, 16),
      new THREE.MeshStandardMaterial({ color: ts.accent, roughness: 0.35, metalness: 0.45 })
    );
    band.position.y = 0.014;
    tg.add(band);
    tg.visible = false;
    group.add(tg);
    trophyMeshes.set(ts.key, tg);
  }

  loader
    .loadAsync('/models/trophy/model.json')
    .then(gl => {
      const proto = gl.scene;
      proto.traverse(o => {
        if (!(o as THREE.Mesh).isMesh) return;
        const std = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (std && std.isMeshStandardMaterial) {
          if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
          const env = getEnv();
          if (env) std.envMap = env;
          std.envMapIntensity = 0.85;
        }
      });
      const bb = new THREE.Box3().setFromObject(proto);
      const h = Math.max(0.1, bb.getSize(new THREE.Vector3()).y);
      const sc = 0.34 / h;
      proto.scale.setScalar(sc);
      const bb2 = new THREE.Box3().setFromObject(proto);
      const c2 = bb2.getCenter(new THREE.Vector3());
      proto.position.set(-c2.x, 0.028 - bb2.min.y, -c2.z);

      for (const [, tg] of trophyMeshes) {
        tg.add(proto.clone(true));
      }
    })
    .catch(() => {
      for (const ts of TROPHY_SLOTS) {
        const tg = trophyMeshes.get(ts.key);
        if (!tg) continue;
        const m = ts.key === 'podium' ? silverMat : goldMat;
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.042, 0.26, 14), m);
        cup.position.y = 0.16;
        tg.add(cup);
      }
    });

  // 8 Refined Guest Keepsake Mementos on Lower Shelf (y = 1.48)
  const mementoMeshes: THREE.Group[] = [];
  const mementoColors = ['#d97757', '#38bdf8', '#d4af37', '#a78bfa', '#34d399', '#fb7185', '#60a5fa', '#f59e0b'];
  for (let i = 0; i < 8; i++) {
    const mg = new THREE.Group();
    mg.position.set(2.0 + i * 0.5, 1.48, -6.12);
    const colMat = new THREE.MeshStandardMaterial({
      color: mementoColors[i],
      roughness: 0.24,
      metalness: 0.55,
    });
    if (i % 3 === 0) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.21, 14), colMat);
      b.position.y = 0.105;
      mg.add(b);
      const stopper = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), goldMat);
      stopper.position.y = 0.235;
      mg.add(stopper);
    } else if (i % 3 === 1) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.035), trimMat);
      frame.position.y = 0.12;
      mg.add(frame);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.045, 16), colMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.y = 0.12;
      mg.add(disc);
    } else {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.14), goldMat);
      stand.position.y = 0.018;
      mg.add(stand);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 1), colMat);
      gem.position.y = 0.135;
      mg.add(gem);
    }
    mg.visible = false;
    group.add(mg);
    mementoMeshes.push(mg);
  }

  // ---------- 6. Waterfront Balcony Candlelit Bistro Table & Tier 3 Architectural Chandelier ----------
  const balconyDinnerTable = buildCandlelitDinnerTable('#ffae52', loader);
  balconyDinnerTable.position.set(HOME_DINNER_SEATS.tableX, 0.72, HOME_DINNER_SEATS.tableZ);
  group.add(balconyDinnerTable);

  const tier3PenthouseCrown = new THREE.Group();
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.032, 12, 36),
    new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.22, metalness: 0.90, emissive: '#ffbe66', emissiveIntensity: 0.45 })
  );
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.set(-2.75, 3.38, -0.15);
  tier3PenthouseCrown.add(haloRing);
  const haloInner = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.025, 10, 28),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.28, emissive: '#ffcf70', emissiveIntensity: 0.65 })
  );
  haloInner.rotation.x = Math.PI / 2;
  haloInner.position.set(-2.75, 3.22, -0.15);
  tier3PenthouseCrown.add(haloInner);
  tier3PenthouseCrown.visible = false;
  group.add(tier3PenthouseCrown);

  // ---------- 7. Your Personal Miami #40 Ski Moored at Your Private Backyard Canal Slip + Skyline ----------
  const dockedSki = new THREE.Group();
  dockedSki.position.set(-1.35, 0.05, 12.95);
  dockedSki.rotation.y = Math.PI * 0.52;
  group.add(dockedSki);
  bobbers.push({ obj: dockedSki, baseY: 0.05, amp: 0.05, freq: 1.85, phase: 0.5, roll: 0.035 });

  loader
    .loadAsync('/models/ski-miami/model.json')
    .then(gl => {
      const m = gl.scene;
      m.traverse(o => {
        if ((o as THREE.Mesh).isMesh) {
          const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat && mat.isMeshStandardMaterial) {
            if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
            mat.envMap = getEnv();
            mat.envMapIntensity = 0.85;
          }
        }
      });
      const bb = new THREE.Box3().setFromObject(m);
      const sz = bb.getSize(new THREE.Vector3());
      const sc = 3.2 / Math.max(0.1, Math.max(sz.x, sz.z));
      m.scale.setScalar(sc);
      dockedSki.add(m);
    })
    .catch(() => {});

  // Panoramic Miami Art-Deco Bayfront Skyline + Passing Superyacht across the canal from your balcony!
  loadHubProp('miami-skyline')
    .then(src => {
      for (const cfg of [
        { x: -22, y: -0.6, z: 78, ry: Math.PI - 0.08, s: 1.05 },
        { x: 24, y: -0.6, z: 82, ry: Math.PI + 0.12, s: 0.96 },
      ]) {
        const cl = src.clone(true);
        cl.position.set(cfg.x, cfg.y, cfg.z);
        cl.rotation.y = cfg.ry;
        cl.scale.setScalar(cfg.s);
        group.add(cl);
      }
    })
    .catch(() => {});

  loadHubProp('marina-yacht')
    .then(src => {
      const y = src.clone(true);
      y.position.set(19.5, -0.15, 26.0);
      y.rotation.y = -0.65;
      y.scale.setScalar(0.95);
      group.add(y);
      bobbers.push({ obj: y, baseY: -0.15, amp: 0.09, freq: 0.95, phase: 1.4, roll: 0.02 });
    })
    .catch(() => {});

  loadHubProp('coastal-palm')
    .then(src => {
      for (const [px, pz, ry] of [
        [-8.6, 5.2, 0.4],
        [8.6, 5.4, -0.7],
      ] as const) {
        const p = src.clone(true);
        p.position.set(px, 0.0, pz);
        p.rotation.y = ry;
        group.add(p);
      }
    })
    .catch(() => {});

  // ---------- 8. Subtle Interactive Home Hotspot Markers ----------
  for (const def of HOME_HOTSPOTS) {
    const gy = homeGroundY(def.x, def.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.25, 24),
      new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(def.x, gy + 0.03, def.z);
    group.add(ring);

    const proxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 2.0, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(def.x, gy + 1.0, def.z);
    proxy.userData.pick = { kind: 'hotspot', id: def.id, x: def.x, z: def.z };
    group.add(proxy);
    pickTargets.push(proxy);
    hotspotRings.push({ def, ring, proxy });
  }

  let musicPlaying = false;
  const rig: HomeRig = {
    group,
    waterMat,
    walkFloors,
    pickTargets,
    hotspotRings,
    bobbers,
    eqBars,
    get musicPlaying() {
      return musicPlaying;
    },
    setMusicPlaying(on: boolean) {
      musicPlaying = on;
    },
    syncProgress(tier: HomeTier, trophies: readonly string[], mementos: readonly string[]) {
      lastTier = tier;
      lastTrophies = trophies;
      lastMementos = mementos;
      applyLoftTierPalette(tier);

      const tSet = new Set(lastTrophies);
      for (const [key, mesh] of trophyMeshes) {
        mesh.visible = tSet.has(key);
      }

      const mCount = Math.min(mementoMeshes.length, lastMementos.length);
      for (let i = 0; i < mementoMeshes.length; i++) {
        mementoMeshes[i].visible = i < mCount;
      }
    },
    dispose() {
      floorTexTimber.dispose();
      floorTexMarble.dispose();
      floorTexObsidian.dispose();
    },
  };

  rig.syncProgress(1, [], []);
  return rig;
}
