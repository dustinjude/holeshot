// HOLESHOT Next — Walkable 3D Historic Miami Stiltsville Stilt-House & Offshore Deck ("STILTSVILLE · BOYD'S DECK")
// Multi-elevation walkable offshore stilt-house on pilings over turquoise Biscayne seagrass flats:
// Floating Launch Dock (y=0.24) -> Wide Timber Boarding Stairs (0.24->1.45) -> Wraparound Sunset Porch (y=1.45)
// featuring Tripo3D Ultra-8K High-Roller Poker & Cuban Espresso Lounge, Offshore Rum Bar, Underwater Snook LEDs,
// warm Edison string lights, neighboring distant stilt-houses, and 9 animated Miami cast members.

import * as THREE from 'three';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { WaterfrontSpot } from '../story/bridge.ts';

export interface StiltsvilleHotspotDef {
  id: string;
  kind: 'cruise' | 'race' | 'poker' | 'bar' | 'mirror';
  label: string;
  sub: string;
  x: number;
  z: number;
  color: string;
  radius: number;
}

export const STILT_Z = 6.0;

export const STILTSVILLE_HOTSPOTS: readonly StiltsvilleHotspotDef[] = [
  {
    id: 'st_cruise',
    kind: 'cruise',
    label: 'Board Miami #40 · Cruise Biscayne Bay',
    sub: 'Free-roam across open bay to Basin or Haulover Sandbar',
    x: -1.4,
    z: -2.4,
    color: '#24d8e6',
    radius: 2.6,
  },
  {
    id: 'st_race',
    kind: 'race',
    label: 'Stiltsville Flats · Mangrove Race',
    sub: 'Drop straight into the tight offshore Mangrove Bayou heat',
    x: 2.2,
    z: -2.4,
    color: '#2de08b',
    radius: 2.6,
  },
  {
    id: 'st_poker',
    kind: 'poker',
    label: "Boyd's High-Roller Table · Cut Cards ($150)",
    sub: 'Wager $150 on the emerald felt · Win $320 + Bond with crew',
    x: -4.2,
    z: 6.0,
    color: '#ffc62a',
    radius: 2.6,
  },
  {
    id: 'st_bar',
    kind: 'bar',
    label: 'Offshore Rum Bar · Sunset Vibe & Time',
    sub: 'Flip Dawn / Noon / Sunset / Night offshore lighting',
    x: 4.1,
    z: 6.2,
    color: '#ff7048',
    radius: 2.5,
  },
  {
    id: 'st_mirror',
    kind: 'mirror',
    label: 'Sunset Porch · Live 3D Style Mirror',
    sub: 'Preview all 14 looks over turquoise Biscayne flats',
    x: -5.8,
    z: 4.0,
    color: '#ff5286',
    radius: 2.4,
  },
];

export interface StiltsvilleCastPlacement {
  id: string;
  spot: WaterfrontSpot;
}

// Curated 9-character Stiltsville Offshore Deck cast!
// Every character stands at exact stiltsvilleGroundY(x, z):
//   - Floating Launch Dock (y = 0.24): local z in [-9.6, -5.8] => world z in [-3.6, +0.2]
//   - Main Sunset Porch (y = 1.45):    local z in [-3.4, +6.6] => world z in [+2.6, +12.6]
export const STILTSVILLE_CAST_SPOTS: readonly StiltsvilleCastPlacement[] = [
  // Elevated Sunset Porch (y = 1.45) — South panoramic deck, West Poker Lounge & East Rum Bar!
  { id: 'boyd',    spot: { x: -3.2, z:  4.9, yaw:  2.75, zone: 'basin', zoneLabel: "Stiltsville · Boyd's High-Roller Deck" } },
  { id: 'camille', spot: { x: -1.3, z:  4.2, yaw:  2.95, zone: 'basin', zoneLabel: 'Stiltsville · South Sunset Rail', preferDance: true } },
  { id: 'sienna',  spot: { x:  1.6, z:  4.4, yaw: -2.85, zone: 'basin', zoneLabel: 'Stiltsville · South Sunset Deck', preferDance: true } },
  { id: 'marlo',   spot: { x:  3.6, z:  5.8, yaw: -2.15, zone: 'bar',   zoneLabel: 'Stiltsville · Offshore Rum Bar' } },
  { id: 'lux',     spot: { x:  5.5, z:  9.5, yaw: -2.6,  zone: 'bar',   zoneLabel: 'Stiltsville · East Breezeway', preferDance: true } },
  { id: 'rory',    spot: { x: -5.6, z:  9.4, yaw:  2.5,  zone: 'bay7',  zoneLabel: 'Stiltsville · West Breezeway' } },
  { id: 'marisa',  spot: { x:  3.2, z:  3.4, yaw: -2.95, zone: 'basin', zoneLabel: 'Stiltsville · Flats Overlook' } },
  { id: 'nour',    spot: { x:  0.2, z:  6.4, yaw:  Math.PI, zone: 'bar', zoneLabel: 'Stiltsville · Saloon Doors' } },

  // Floating Timber Launch Dock (y = 0.24) — right beside your tethered Miami #40 ski!
  { id: 'ari',     spot: { x:  3.0, z: -1.2, yaw: -2.2,  zone: 'basin', zoneLabel: 'Stiltsville · Floating Launch Dock' } },
];

/** Exact walkable surface elevation anywhere on Stiltsville (Floating Dock -> Boarding Stairs -> Wraparound Porch). */
export function stiltsvilleGroundY(x: number, z: number): number {
  const lz = z - STILT_Z;
  // 1. Main Wraparound Elevated Sunset Porch (local z in [-3.4, +6.6], top y = 1.45)
  if (Math.abs(x) <= 7.4 && lz >= -3.4 && lz <= 6.6) {
    return 1.45;
  }
  // 2. Wide Timber Boarding Stairs smoothly rising 0.24 -> 1.45 (local z in [-5.8, -3.4], x in [-2.6, +2.6])
  if (Math.abs(x) <= 2.65 && lz >= -5.8 && lz < -3.4) {
    const u = (lz - -5.8) / (-3.4 - -5.8);
    return 0.24 + u * (1.45 - 0.24);
  }
  // 3. Floating Timber Launch Dock (local z in [-9.6, -5.8], x in [-4.6, +4.6], top y = 0.24)
  if (Math.abs(x) <= 4.65 && lz >= -9.6 && lz < -5.8) {
    return 0.24;
  }
  return 0.24;
}

// Solid furniture & cabin footprints on Stiltsville [cx, cz, halfW, halfD]
const STILT_OBSTACLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.0, STILT_Z + 3.8, 4.35, 2.55],   // Pastel Aqua Stilt-House Cabin Core
  [5.75, STILT_Z + 0.3, 1.35, 2.25],  // East Mahogany Offshore Rum & Espresso Bar + Stools
  [-5.2, STILT_Z + 0.1, 1.35, 1.35],  // Tripo3D High-Roller Poker & Cuban Espresso Lounge Table
];

export function isInsideStiltsvilleWalkable(x: number, z: number): boolean {
  const lz = z - STILT_Z;
  let ok = false;
  if (Math.abs(x) <= 7.05 && lz >= -3.15 && lz <= 6.25) ok = true; // Main Sunset Porch
  else if (Math.abs(x) <= 2.4 && lz >= -5.9 && lz < -3.15) ok = true; // Boarding Stairs
  else if (Math.abs(x) <= 4.3 && lz >= -9.35 && lz < -5.75) ok = true; // Floating Launch Dock

  if (!ok) return false;
  for (const [cx, cz, hw, hd] of STILT_OBSTACLES) {
    if (Math.abs(x - cx) < hw && Math.abs(z - cz) < hd) return false;
  }
  return true;
}

export function stiltsvilleZoneLabel(x: number, z: number): string {
  const lz = z - STILT_Z;
  if (lz < -5.6) return 'STILTSVILLE · LAUNCH DOCK';
  if (lz < -3.2) return 'STILTSVILLE · BOARDING STAIRS';
  if (x < -3.6 && lz < 2.2) return "STILTSVILLE · BOYD'S POKER DECK";
  if (x > 3.6 && lz < 2.6) return 'STILTSVILLE · OFFSHORE RUM BAR';
  return 'STILTSVILLE · SUNSET DECK';
}

export interface StiltsvilleRig {
  group: THREE.Group;
  waterMat: THREE.ShaderMaterial;
  walkFloors: THREE.Object3D[];
  pickTargets: THREE.Object3D[];
  hotspotRings: Array<{ def: StiltsvilleHotspotDef; ring: THREE.Mesh; proxy: THREE.Mesh }>;
  bobbers: Array<{ obj: THREE.Object3D; baseY: number; amp: number; freq: number; phase: number; roll?: number }>;
  dockedSki: THREE.Group;
  dispose: () => void;
}

export function buildStiltsvilleWorld(
  loader: GLTFLoader,
  waterNoiseTex: THREE.CanvasTexture,
  maxAniso: number,
  getEnv: () => THREE.Texture | null,
  loadHubProp: (name: string) => Promise<THREE.Group>
): StiltsvilleRig {
  const group = new THREE.Group();
  const walkFloors: THREE.Object3D[] = [];
  const pickTargets: THREE.Object3D[] = [];
  const hotspotRings: StiltsvilleRig['hotspotRings'] = [];
  const bobbers: StiltsvilleRig['bobbers'] = [];

  // ---------- 1. Crystal Biscayne Seagrass Flats Seabed (y = -1.35) ----------
  const bedGeo = new THREE.PlaneGeometry(360, 360, 40, 40);
  bedGeo.rotateX(-Math.PI / 2);
  const bPos = bedGeo.attributes.position as THREE.BufferAttribute;
  const bCol = new Float32Array(bPos.count * 3);
  const cSand = new THREE.Color('#e6d9b8');
  const cGrass = new THREE.Color('#2c6e60');
  const cDeep = new THREE.Color('#093a54');
  const tmpC = new THREE.Color();
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const z = bPos.getZ(i);
    const r = Math.hypot(x, z);
    const depth = -1.25 - Math.min(2.6, Math.max(0, (r - 28) / 48) * 2.6);
    bPos.setY(i, depth);
    // Natural Biscayne seagrass patches alternating with coral sand bars
    const patch = 0.5 + 0.5 * Math.sin(x * 0.085 + Math.cos(z * 0.07) * 1.6);
    const farMix = Math.min(1, Math.max(0, (r - 24) / 70));
    tmpC.copy(cSand).lerp(cGrass, patch * 0.52).lerp(cDeep, farMix);
    bCol[i * 3] = tmpC.r;
    bCol[i * 3 + 1] = tmpC.g;
    bCol[i * 3 + 2] = tmpC.b;
  }
  bedGeo.setAttribute('color', new THREE.BufferAttribute(bCol, 3));
  bedGeo.computeVertexNormals();
  const bedMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const bedMesh = new THREE.Mesh(bedGeo, bedMat);
  group.add(bedMesh);

  // ---------- 2. Translucent Turquoise Flats Water Shader with Emerald Snook-Light Piling Glow! ----------
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uT: { value: 0 },
      uNoise: { value: waterNoiseTex },
      uDeep: { value: new THREE.Color('#0a486e') },
      uShal: { value: new THREE.Color('#22d4c8') },
      uZen: { value: new THREE.Color('#1d68cc') },
      uHor: { value: new THREE.Color('#d2f4fa') },
      uSun: { value: new THREE.Vector3(0.4, 0.5, -0.6).normalize() },
      uSunCol: { value: new THREE.Color('#fff4de') },
      uFogCol: { value: new THREE.Color('#d2f4fa') },
      uFogD: { value: 0.0020 },
      uGlow: { value: 0.25 },
      uHouseZ: { value: STILT_Z },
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
      uniform float uT;
      uniform sampler2D uNoise;
      uniform vec3 uDeep, uShal, uZen, uHor, uSun, uSunCol, uFogCol;
      uniform float uFogD, uGlow, uHouseZ;
      varying vec3 vW;

      void main() {
        vec2 uv1 = vW.xz * 0.030 + vec2(uT * 0.022, -uT * 0.014);
        vec2 uv2 = vW.xz * 0.056 + vec2(-uT * 0.016, uT * 0.024);
        vec3 n1 = texture2D(uNoise, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNoise, uv2).rgb * 2.0 - 1.0;
        vec3 N = normalize(vec3((n1.x + n2.x) * 0.14, 1.0, (n1.z + n2.z) * 0.14));

        vec3 V = normalize(cameraPosition - vW);
        float NoV = max(dot(N, V), 0.001);
        float F = 0.04 + 0.90 * pow(1.0 - NoV, 4.2);

        float distHouse = length((vW.xz - vec2(0.0, uHouseZ)) * vec2(0.055, 0.055));
        float flatAmt = clamp(1.15 - distHouse * 0.45, 0.0, 1.0);

        // Sparkling coral flats caustics
        float caust = pow(clamp((n1.y + n2.y) * 0.5 + 0.56, 0.0, 1.0), 3.6) * flatAmt * (0.34 - uGlow * 0.16);
        vec3 base = mix(uDeep, uShal, clamp(0.32 + flatAmt * 0.62, 0.0, 1.0)) + vec3(0.45, 0.95, 0.92) * caust;

        vec3 R = reflect(-V, N);
        vec3 sky = mix(uHor, uZen, clamp(R.y * 1.4, 0.0, 1.0));
        vec3 col = mix(base, sky, F * 0.62);

        // Sun specular shimmer across the flats
        vec3 H = normalize(normalize(uSun) + V);
        float sp1 = pow(max(dot(N, H), 0.0), 170.0) * 1.35;
        float sp2 = pow(max(dot(N, H), 0.0), 26.0) * 0.18;
        col += uSunCol * (sp1 + sp2);

        // Iconic emerald/turquoise underwater snook lights glowing around Stiltsville pilings!
        float snookD = length((vW.xz - vec2(0.0, uHouseZ - 2.6)) * vec2(0.11, 0.22));
        float snookGlow = exp(-snookD * snookD * 1.15) * (0.24 + uGlow * 0.92);
        col += vec3(0.05, 0.98, 0.80) * snookGlow;

        // Warm Edison reflection sheen beneath the sunset deck at dusk/night
        float deckD = length((vW.xz - vec2(0.0, uHouseZ + 1.0)) * vec2(0.10, 0.14));
        col += vec3(1.0, 0.72, 0.30) * exp(-deckD * deckD * 1.4) * uGlow * 0.45;

        float d = length(cameraPosition - vW);
        float fogF = 1.0 - exp(-pow(d * uFogD, 2.0));
        col = mix(col, uFogCol, clamp(fogF, 0.0, 1.0));

        float alpha = mix(0.68, 0.94, clamp(F * 0.55 + (1.0 - flatAmt) * 0.45, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = 0.0;
  waterMesh.renderOrder = 2;
  group.add(waterMesh);

  // ---------- 3. Invisible Exact Walkable Collision Floors for Tap-to-Walk Raycasting ----------
  const invMat = new THREE.MeshBasicMaterial({ visible: false });
  const addWalkPlane = (w: number, d: number, x: number, y: number, z: number, rotX = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), invMat);
    p.rotation.x = -Math.PI / 2 + rotX;
    p.position.set(x, y, z);
    group.add(p);
    walkFloors.push(p);
  };
  addWalkPlane(9.2, 3.8, 0, 0.24, STILT_Z - 7.7); // Floating Launch Dock
  addWalkPlane(5.2, 2.8, 0, 0.84, STILT_Z - 4.6, -0.46); // Boarding Stairs
  addWalkPlane(14.8, 10.0, 0, 1.45, STILT_Z + 1.6); // Main Sunset Porch Deck

  // ---------- 4. Glowing Interactive Hotspot Rings & Tap Proxies ----------
  for (const def of STILTSVILLE_HOTSPOTS) {
    const gy = stiltsvilleGroundY(def.x, def.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.96, 28),
      new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(def.x, gy + 0.035, def.z);
    group.add(ring);

    const proxy = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 2.1, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(def.x, gy + 1.05, def.z);
    proxy.userData.pick = { kind: 'hotspot', id: def.id, x: def.x, z: def.z };
    group.add(proxy);
    pickTargets.push(proxy);
    hotspotRings.push({ def, ring, proxy });
  }

  // ---------- 5. Backlit Coastal Driftwood Nameboard on Porch Fascia ("STILTSVILLE · BOYD'S DECK") ----------
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 224;
  const sg = signCanvas.getContext('2d')!;
  sg.fillStyle = '#0d2632';
  sg.fillRect(0, 0, 1024, 224);
  sg.strokeStyle = '#ffbe42';
  sg.lineWidth = 8;
  sg.strokeRect(8, 8, 1008, 208);
  sg.strokeStyle = '#24e0ce';
  sg.lineWidth = 3;
  sg.strokeRect(20, 20, 984, 184);
  sg.textAlign = 'center';
  sg.textBaseline = 'middle';
  sg.fillStyle = '#fff9eb';
  sg.font = '800 84px "Barlow Condensed", system-ui, sans-serif';
  sg.fillText('STILTSVILLE · 1933', 512, 92);
  sg.fillStyle = '#24e0ce';
  sg.font = '700 36px "Barlow Condensed", system-ui, sans-serif';
  sg.fillText("BOYD'S OFFSHORE DECK  ·  BISCAYNE FLATS", 512, 162);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAniso;
  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.80),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signBoard.position.set(0, 4.30, STILT_Z - 3.46);
  signBoard.rotation.y = Math.PI; // Faces South (-Z) toward approaching skiers!
  group.add(signBoard);

  // ---------- 6. Load Hero 3D Assets (Walkable Blender Stilt-House + Tripo3D Poker Lounge + Neighbor Houses + Tethered Skis) ----------
  const prepStaticModel = (root: THREE.Object3D, envIntensity = 0.58) => {
    const env = getEnv();
    root.traverse(o => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat) continue;
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.anisotropy = maxAniso;
          }
          if (std.emissiveMap) std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          if (env) {
            std.envMap = env;
            std.envMapIntensity = envIntensity;
          }
        }
      }
    });
  };

  const loadNormalizedProp = (url: string, targetSpan: number): Promise<THREE.Group> =>
    loader.loadAsync(url).then(gl => {
      const m = gl.scene;
      prepStaticModel(m, 0.56);
      const b0 = new THREE.Box3().setFromObject(m);
      const sz = b0.getSize(new THREE.Vector3());
      const span = Math.max(0.1, Math.max(sz.x, sz.z));
      m.scale.setScalar(targetSpan / span);
      const b1 = new THREE.Box3().setFromObject(m);
      const ctr = b1.getCenter(new THREE.Vector3());
      m.position.set(-ctr.x, -b1.min.y, -ctr.z);
      const wrap = new THREE.Group();
      wrap.add(m);
      return wrap;
    });

  // 6a. Hero Walkable Stilt-House at (0, 0, STILT_Z) + 2 Authentic Neighboring Stiltsville Houses across the flats!
  loader.loadAsync('/models/stiltsville/stilt-house/model.json')
    .then(gl => {
      const m = gl.scene;
      prepStaticModel(m, 0.65);
      m.position.set(0, 0, STILT_Z);
      group.add(m);

      // Authentic neighboring Stiltsville stilt-houses out across the turquoise Biscayne flats!
      for (const nb of [
        { x: -38, z: 28, ry: 0.42, sc: 0.92 },
        { x:  42, z: 22, ry: -0.58, sc: 0.88 },
      ]) {
        const cl = m.clone(true);
        cl.position.set(nb.x, 0, nb.z);
        cl.rotation.y = nb.ry;
        cl.scale.setScalar(nb.sc);
        group.add(cl);
      }
    })
    .catch(() => {});

  // 6b. Tripo3D Ultra-8K High-Roller Poker & Cuban Espresso Lounge Set on West Sunset Porch (y = 1.45)!
  loadNormalizedProp('/models/stiltsville/poker-lounge/model.json', 2.45)
    .then(w => {
      w.position.set(-5.2, 1.45, STILT_Z + 0.1);
      w.rotation.y = 0.35;
      group.add(w);
    })
    .catch(() => {});

  // 6c. Distant Miami Skyline far across Biscayne Bay + Anchored Offshore Boats
  loadHubProp('miami-skyline')
    .then(src => {
      const cl = src.clone(true);
      cl.position.set(-68, -1.6, 138);
      cl.rotation.y = Math.PI - 0.38;
      cl.scale.set(0.85, 0.50, 0.85);
      group.add(cl);
    })
    .catch(() => {});

  loadHubProp('marina-yacht')
    .then(src => {
      for (const cfg of [
        { x: -18.5, z: -4.5, ry:  1.15, sc: 0.95, ph: 0.8 },
        { x:  19.5, z: -2.0, ry: -1.45, sc: 1.05, ph: 2.6 },
      ]) {
        const cl = src.clone(true);
        cl.position.set(cfg.x, -0.22, cfg.z);
        cl.rotation.y = cfg.ry;
        cl.scale.setScalar(cfg.sc);
        group.add(cl);
        bobbers.push({ obj: cl, baseY: -0.22, amp: 0.055, freq: 0.88, phase: cfg.ph, roll: 0.014 });
      }
    })
    .catch(() => {});

  // 6d. Tethered Miami #40 + Boyd's Outlaw Skis tied cleanly to the Floating Timber Launch Dock!
  const dockedSki = new THREE.Group();
  dockedSki.position.set(-1.6, -0.06, STILT_Z - 11.4);
  dockedSki.rotation.y = 0.28;
  group.add(dockedSki);
  bobbers.push({ obj: dockedSki, baseY: -0.06, amp: 0.04, freq: 1.6, phase: 0.3, roll: 0.025 });

  for (const s of [
    { url: '/models/ski-miami/model.json', target: dockedSki, x: 0, z: 0, ry: 0, ph: 0 },
    { url: '/models/ski-viper/model.json', x: 2.6, z: STILT_Z - 11.2, ry: -0.35, ph: 2.0 },
    { url: '/models/ski-apex/model.json',  x: 6.4, z: STILT_Z - 7.8,  ry: -1.25, ph: 3.7 },
  ]) {
    loadNormalizedProp(s.url, 3.25)
      .then(w => {
        if (s.target) {
          s.target.add(w);
        } else {
          w.position.set(s.x, -0.06, s.z);
          w.rotation.y = s.ry;
          group.add(w);
          bobbers.push({ obj: w, baseY: -0.06, amp: 0.038, freq: 1.5, phase: s.ph, roll: 0.024 });
        }
      })
      .catch(() => {});
  }

  return {
    group,
    waterMat,
    walkFloors,
    pickTargets,
    hotspotRings,
    bobbers,
    dockedSki,
    dispose: () => {
      bedGeo.dispose();
      bedMat.dispose();
      signTex.dispose();
      waterMat.dispose();
    },
  };
}
