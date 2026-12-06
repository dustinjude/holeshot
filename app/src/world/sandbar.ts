// HOLESHOT Next — Walkable 3D Haulover Sandbar & 115ft Superyacht Party Deck ("GOLD COAST 115 · MIAMI")
// Built for iPhone 18 Pro Max (strict 3-light shared rig, crystal caustic shallow-water shader, multi-elevation
// walkable sandbar -> knee-deep turquoise shallows -> hydraulic swim platform -> stern stairs -> aft party deck,
// Tripo3D H3.1 Ultra-8K cabanas, neon DJ booth, floating tiki bar boat & party island rafts).

import * as THREE from 'three';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SlotId, WaterfrontSpot } from '../story/bridge.ts';

export interface SandbarHotspotDef {
  id: string;
  kind: 'launch' | 'basin' | 'tiki' | 'cabana' | 'dj';
  label: string;
  sub: string;
  x: number;
  z: number;
  color: string;
  radius: number;
}

export const SANDBAR_YACHT_Z = 10.5;

export const SANDBAR_HOTSPOTS: readonly SandbarHotspotDef[] = [
  {
    id: 'sb_basin',
    kind: 'basin',
    label: 'Board Miami #40 · Back to Basin',
    sub: 'Ride back to Bay 7 & The Basin Home Pier',
    x: -1.6,
    z: -12.4,
    color: '#24d8e6',
    radius: 2.7,
  },
  {
    id: 'sb_race',
    kind: 'launch',
    label: 'Haulover Inlet · Race Now',
    sub: 'Drop straight onto the standing-wave race course',
    x: 2.2,
    z: -12.4,
    color: '#2de08b',
    radius: 2.7,
  },
  {
    id: 'sb_tiki',
    kind: 'tiki',
    label: 'Floating Tiki Bar · Champagne Round',
    sub: '$45 · Boost Spark +5 with everyone here · Energy +15%',
    x: 5.0,
    z: -3.2,
    color: '#ffc62a',
    radius: 2.7,
  },
  {
    id: 'sb_cabana',
    kind: 'cabana',
    label: 'Floating Cabana · 3D Style Mirror',
    sub: 'Swap Swim Week looks live on Haulover Sandbar',
    x: -5.0,
    z: -3.2,
    color: '#ff5286',
    radius: 2.7,
  },
  {
    id: 'sb_dj',
    kind: 'dj',
    label: 'Gold Coast 115 · Party Vibe & Time',
    sub: 'Flip Noon / Sunset / Night superyacht lighting',
    x: 0.0,
    z: 10.2,
    color: '#00f5d4',
    radius: 2.6,
  },
];

// Curated 11-character Haulover Sandbar & Superyacht Party Deck cast placement!
// Staggered across all elevations so zero nameplates overlap and DJ Amara stands cleanly in front of the neon DJ booth!
export interface SandbarCastPlacement {
  id: string;
  spot: WaterfrontSpot;
}

export const SANDBAR_CAST_SPOTS: readonly SandbarCastPlacement[] = [
  // Superyacht Aft Party Deck (y = 0.78) — DJ booth & open VIP dance floor!
  { id: 'amara',  spot: { x:  0.0, z: 12.15, yaw: Math.PI, zone: 'stage', zoneLabel: 'Gold Coast 115 · DJ Deck', preferDance: true } },
  { id: 'paloma', spot: { x:  3.1, z:  9.4,  yaw: -2.55,   zone: 'bar',   zoneLabel: 'Gold Coast 115 · VIP Lounge', preferDance: true } },
  { id: 'kendra', spot: { x: -3.1, z:  9.4,  yaw:  2.55,   zone: 'bar',   zoneLabel: 'Gold Coast 115 · Champagne Bar', preferDance: true } },
  { id: 'vos',    spot: { x:  1.75,z: 13.7,  yaw: -2.85,   zone: 'bar',   zoneLabel: 'Gold Coast 115 · VIP Table' } },
  { id: 'vale',   spot: { x: -1.85,z: 13.7,  yaw:  2.85,   zone: 'bar',   zoneLabel: 'Gold Coast 115 · Saloon Deck' } },

  // Hydraulic Teak Swim Platform (y = 0.22) — right at the turquoise waterline!
  { id: 'soraya', spot: { x: -3.0, z:  4.5,  yaw:  2.55,   zone: 'basin', zoneLabel: 'Superyacht Swim Platform', preferDance: true } },

  // Sunlit Coral Sandbar & Ankle-Deep Turquoise Shallows!
  { id: 'chloe',  spot: { x: -1.3, z: -5.2,  yaw:  2.85,   zone: 'basin', zoneLabel: 'Haulover Sandbar · Center Bank' } },
  { id: 'zara',   spot: { x: -4.4, z: -2.2,  yaw:  2.0,    zone: 'basin', zoneLabel: 'Floating Cabana Shallows', preferDance: true } },
  { id: 'camille',spot: { x: -5.4, z: -7.4,  yaw:  1.4,    zone: 'basin', zoneLabel: 'West Sandbar Shallows' } },
  { id: 'dante',  spot: { x:  4.6, z: -2.4,  yaw: -2.0,    zone: 'basin', zoneLabel: 'Haulover Tiki Bar Boat' } },
  { id: 'hector', spot: { x:  4.8, z: -7.6,  yaw: -1.5,    zone: 'basin', zoneLabel: 'East Sandbar Jet-Ski Raft-Up' } },
];

/** Exact terrain elevation for the sculpted coral sandbank + submerged turquoise shelf (water surface = 0.0). */
export function sandbarSeabedY(x: number, z: number): number {
  // Primary dry coral sandbank oval centered around (0, -7.8) with organic coastal undulation
  const dx = x / 10.2;
  const dz = (z + 7.8) / 7.4;
  const r2 = dx * dx + dz * dz;
  const coast = Math.sin(x * 0.36 + z * 0.28) * 0.036 + Math.cos(x * 0.24 - z * 0.44) * 0.026;
  // Wadeable turquoise shallow spit reaching North right up to the Superyacht swim platform (z = +2.9)
  const spitDx = x / 7.2;
  const spitDz = (z - 0.5) / 5.4;
  const spit = Math.exp(-(spitDx * spitDx + spitDz * spitDz));
  // Broad Haulover shallow shelf extending under cabanas & tiki bar out to r ~ 18m
  const shelfR = Math.hypot(x / 18.5, (z + 2.5) / 17.5);
  const dropOff = smoothstep(0.95, 1.85, shelfR);
  const bankH = Math.exp(-r2 * 1.22) * 0.42 - 0.22;
  const shallowH = -0.22 + spit * 0.08;
  const base = Math.max(bankH, shallowH) + coast;
  return base * (1 - dropOff) + -2.15 * dropOff;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Exact walkable surface elevation for Hero & Cast anywhere on Haulover Sandbar or aboard Gold Coast 115! */
export function sandbarGroundY(x: number, z: number): number {
  const lz = z - SANDBAR_YACHT_Z; // local yacht Z
  // 1. Main Aft Beach-Club Party Deck (local z in [-2.6, +5.3], x in [-5.3, +5.3])
  if (Math.abs(x) <= 5.35 && lz >= -2.6 && lz <= 5.35) {
    return 0.78;
  }
  // 2. Wide Teak Stern Stairs smoothly ramping 0.22 -> 0.78 (local z in [-4.4, -2.6], x in [-4.2, +4.2])
  if (Math.abs(x) <= 4.25 && lz >= -4.4 && lz < -2.6) {
    const u = (lz - -4.4) / (-2.6 - -4.4);
    return 0.22 + u * (0.78 - 0.22);
  }
  // 3. Hydraulic Teak Swim Platform (local z in [-7.5, -4.4], x in [-5.1, +5.1])
  if (Math.abs(x) <= 5.15 && lz >= -7.55 && lz < -4.4) {
    return 0.22;
  }
  // 4. Sculpted Coral Sandbar & Ankle-Deep Turquoise Shallows
  return Math.max(-0.28, sandbarSeabedY(x, z));
}

// Solid furniture & vessel footprints on Haulover Sandbar [cx, cz, halfW, halfD]
const SANDBAR_OBSTACLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.0, SANDBAR_YACHT_Z + 3.65, 1.42, 0.92], // Neon DJ Booth tucked against smoked-glass saloon
  [4.0, SANDBAR_YACHT_Z + 2.7, 1.55, 2.05],  // Starboard VIP Lounge Sofa & Table
  [-4.1, SANDBAR_YACHT_Z + 2.8, 1.35, 2.05], // Port Marble Champagne Bar & Stools
  [-5.0, SANDBAR_YACHT_Z - 3.6, 0.95, 1.2],  // Port Transom Wing Bulwark
  [5.0, SANDBAR_YACHT_Z - 3.6, 0.95, 1.2],   // Starboard Transom Wing Bulwark
  [-8.0, -2.6, 2.4, 2.4],                    // West Floating Cabana Lounge
  [8.2, -2.4, 2.6, 2.6],                     // East Haulover Floating Tiki Bar Boat
  [-5.6, 1.4, 1.85, 1.75],                   // West Floating Party Island & Flamingo Raft
  [5.8, 1.8, 1.85, 1.75],                    // East Floating Party Island & Flamingo Raft
];

/** Walkability boundary check for Haulover Sandbar + Yacht Swim Platform + Party Deck. */
export function isInsideSandbarWalkable(x: number, z: number): boolean {
  const lz = z - SANDBAR_YACHT_Z;
  let ok = false;
  // Aboard Gold Coast 115 Superyacht
  if (Math.abs(x) <= 5.1 && lz >= -2.6 && lz <= 5.1) ok = true; // Aft Party Deck
  else if (Math.abs(x) <= 4.0 && lz >= -4.5 && lz < -2.6) ok = true; // Stern Stairs
  else if (Math.abs(x) <= 4.95 && lz >= -7.5 && lz < -4.4) ok = true; // Hydraulic Swim Platform
  // Coral Sandbar + Wadeable Knee-Deep Turquoise Shallows (stopping cleanly before deep drop-off)
  else if (z <= 3.15 && z >= -13.6 && Math.hypot(x / 10.6, (z + 5.6) / 9.2) <= 1.0) ok = true;

  if (!ok) return false;
  for (const [cx, cz, hw, hd] of SANDBAR_OBSTACLES) {
    if (Math.abs(x - cx) < hw && Math.abs(z - cz) < hd) return false;
  }
  return true;
}

export function sandbarZoneLabel(x: number, z: number): string {
  const lz = z - SANDBAR_YACHT_Z;
  if (lz >= -2.6 && Math.abs(x) <= 5.5) return 'GOLD COAST 115 · PARTY DECK';
  if (lz >= -7.6 && Math.abs(x) <= 5.5) return 'GOLD COAST 115 · SWIM PLATFORM';
  if (x < -4.4 && z > -5.5) return 'HAULOVER · FLOATING CABANA';
  if (x > 4.4 && z > -5.5) return 'HAULOVER · FLOATING TIKI BAR';
  if (sandbarGroundY(x, z) < -0.02) return 'HAULOVER · TURQUOISE SHALLOWS';
  return 'HAULOVER SANDBAR · MIAMI';
}

function makeCoralSandTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4e6c9';
  g.fillRect(0, 0, 512, 512);
  // Natural Florida coral sand mottling + fine crushed-shell grain (no rigid straight stripes!)
  for (let i = 0; i < 160; i++) {
    const cx = (i * 173 + 29) % 512;
    const cy = (i * 293 + 61) % 512;
    const rx = 24 + (i % 44);
    const ry = 10 + (i % 20);
    g.fillStyle = i % 2 === 0 ? 'rgba(255,252,242,0.14)' : 'rgba(202,175,134,0.11)';
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, (i % 7) * 0.22, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 8500; i++) {
    const rx = (i * 197 + 13) % 512;
    const ry = (i * 353 + 47) % 512;
    g.fillStyle = i % 3 === 0 ? 'rgba(255,254,248,0.34)' : 'rgba(174,145,104,0.22)';
    g.fillRect(rx, ry, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface SandbarRig {
  group: THREE.Group;
  waterMat: THREE.ShaderMaterial;
  sandMat: THREE.MeshStandardMaterial;
  walkFloors: THREE.Object3D[];
  pickTargets: THREE.Object3D[];
  hotspotRings: Array<{ def: SandbarHotspotDef; ring: THREE.Mesh; proxy: THREE.Mesh }>;
  bobbers: Array<{ obj: THREE.Object3D; baseY: number; amp: number; freq: number; phase: number; roll?: number }>;
  eqBars: Array<{ mesh: THREE.Mesh; phase: number }>;
  partyBeams: THREE.Mesh[];
  ripples: Array<{ mesh: THREE.Mesh; age: number; maxAge: number }>;
  dockedSki: THREE.Group;
  dispose: () => void;
}

export function buildSandbarWorld(
  loader: GLTFLoader,
  waterNoiseTex: THREE.CanvasTexture,
  maxAniso: number,
  getEnv: () => THREE.Texture | null,
  loadHubProp: (name: string) => Promise<THREE.Group>
): SandbarRig {
  const group = new THREE.Group();
  const walkFloors: THREE.Object3D[] = [];
  const pickTargets: THREE.Object3D[] = [];
  const hotspotRings: SandbarRig['hotspotRings'] = [];
  const bobbers: SandbarRig['bobbers'] = [];
  const eqBars: SandbarRig['eqBars'] = [];
  const partyBeams: THREE.Mesh[] = [];
  const ripples: SandbarRig['ripples'] = [];

  const sandTex = makeCoralSandTex();
  sandTex.anisotropy = maxAniso;

  // ---------- 1. Sculpted Coral Florida Sandbar & Submerged Turquoise Shelf ----------
  const sandGeo = new THREE.PlaneGeometry(110, 110, 68, 68);
  sandGeo.rotateX(-Math.PI / 2);
  const posAttr = sandGeo.attributes.position as THREE.BufferAttribute;
  const colArr = new Float32Array(posAttr.count * 3);
  const cDry = new THREE.Color('#f5e9ce');
  const cWet = new THREE.Color('#c9b082');
  const cSub = new THREE.Color('#74d8d2');
  const cTmp = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = sandbarSeabedY(vx, vz);
    posAttr.setY(i, vy);
    if (vy > 0.04) cTmp.copy(cDry);
    else if (vy > -0.14) cTmp.copy(cWet).lerp(cDry, smoothstep(-0.14, 0.04, vy));
    else cTmp.copy(cSub).lerp(cWet, smoothstep(-0.65, -0.14, vy));
    colArr[i * 3] = cTmp.r;
    colArr[i * 3 + 1] = cTmp.g;
    colArr[i * 3 + 2] = cTmp.b;
  }
  sandGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  sandGeo.computeVertexNormals();

  const sandMat = new THREE.MeshStandardMaterial({
    map: sandTex,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
  });
  const sandMesh = new THREE.Mesh(sandGeo, sandMat);
  group.add(sandMesh);
  walkFloors.push(sandMesh);

  // Invisible walkable hit-planes over the Superyacht Swim Platform & Aft Party Deck for crisp tap-to-walk raycasting!
  const addWalkHit = (w: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    group.add(m);
    walkFloors.push(m);
  };
  addWalkHit(10.6, 3.4, 0, 0.22, SANDBAR_YACHT_Z - 6.0); // Swim platform
  addWalkHit(8.6, 2.0, 0, 0.50, SANDBAR_YACHT_Z - 3.5);  // Stern stairs
  addWalkHit(11.2, 8.0, 0, 0.78, SANDBAR_YACHT_Z + 1.4); // Main aft party deck

  // ---------- 2. Crystalline Translucent Haulover Sandbar Water Shader (y = 0.0) ----------
  // True alpha-blended crystal shallows over white coral sandbar + dancing sunlight caustics + underwater yacht LEDs!
  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uT: { value: 0 },
      uDeep: { value: new THREE.Color('#055484') },
      uShal: { value: new THREE.Color('#1cf0dc') },
      uZen: { value: new THREE.Color('#0f66d4') },
      uHor: { value: new THREE.Color('#cef2f8') },
      uSun: { value: new THREE.Vector3(0.32, 0.68, -0.64).normalize() },
      uSunCol: { value: new THREE.Color('#fff8ea') },
      uFogCol: { value: new THREE.Color('#cef2f8') },
      uFogD: { value: 0.0020 },
      uGlow: { value: 0.0 },
      uDet: { value: waterNoiseTex },
    },
    vertexShader: /* glsl */ `
      uniform float uT;
      varying vec3 vW;
      varying float vH;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dCenter = length(wp.xz - vec2(0.0, -5.0));
        float calmAmp = smoothstep(8.0, 28.0, dCenter);
        float w1 = sin(wp.x * 0.22 + wp.z * 0.16 - uT * 1.45) * (0.014 + 0.055 * calmAmp);
        float w2 = cos(wp.x * 0.14 - wp.z * 0.28 - uT * 1.05) * (0.010 + 0.038 * calmAmp);
        wp.y += w1 + w2;
        vH = (w1 + w2) * 4.0 + 0.5;
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uT;
      uniform vec3 uDeep;
      uniform vec3 uShal;
      uniform vec3 uZen;
      uniform vec3 uHor;
      uniform vec3 uSun;
      uniform vec3 uSunCol;
      uniform vec3 uFogCol;
      uniform float uFogD;
      uniform float uGlow;
      uniform sampler2D uDet;
      varying vec3 vW;
      varying float vH;

      float seabedY(vec2 p) {
        vec2 b = (p - vec2(0.0, -7.8)) / vec2(10.6, 7.8);
        float bankH = exp(-dot(b, b) * 1.18) * 0.44 - 0.22;
        vec2 s = (p - vec2(0.0, 0.5)) / vec2(7.2, 5.4);
        float shallowH = -0.22 + exp(-dot(s, s)) * 0.08;
        float shelfR = length((p - vec2(0.0, -2.5)) / vec2(18.5, 17.5));
        float dropOff = smoothstep(0.95, 1.85, shelfR);
        return mix(max(bankH, shallowH), -2.15, dropOff);
      }

      void main() {
        float bed = seabedY(vW.xz);
        float depth = max(0.0, vW.y - bed);
        if (depth < 0.008) discard;

        vec2 uv1 = vW.xz * 0.062 + vec2(uT * 0.025, uT * 0.016);
        vec2 uv2 = vW.xz * 0.11 - vec2(uT * 0.019, -uT * 0.023);
        vec3 t1 = texture2D(uDet, uv1).rgb;
        vec3 t2 = texture2D(uDet, uv2).rgb;
        vec2 g = ((t1.rg - 0.5) * 0.18 + (t2.rg - 0.5) * 0.14);
        vec3 N = normalize(vec3(g.x, 1.0, g.y));
        vec3 V = normalize(cameraPosition - vW);
        float d = length(cameraPosition - vW);
        float nv = clamp(dot(N, V), 0.0, 1.0);
        float fres = 0.04 + 0.96 * pow(1.0 - nv, 4.0);
        vec3 R = reflect(-V, N);
        R.y = max(R.y, 0.02);
        vec3 sky = mix(uHor, uZen, pow(R.y, 0.50));

        // Neon Caribbean turquoise shallows -> deep Biscayne sapphire drop-off
        float deepMix = smoothstep(0.18, 1.85, depth);
        vec3 crystal = mix(vec3(0.30, 0.96, 0.90), uShal, 0.55);
        vec3 body = mix(crystal, uDeep, deepMix);

        // Dancing sunlight caustics visible over the bright white-sand shallows!
        float caust = pow(clamp(1.0 - abs(t1.b - t2.b) * 3.8, 0.0, 1.0), 3.0);
        float shallowMask = (1.0 - deepMix) * (1.0 - uGlow * 0.65);
        body += vec3(0.45, 0.98, 0.95) * caust * shallowMask * 0.42;

        vec3 col = mix(body, sky, fres * mix(0.42, 0.80, deepMix));

        // Crisp sun sparkle across the lagoon
        float sd = max(dot(R, normalize(uSun)), 0.0);
        col += uSunCol * (pow(sd, 220.0) * 1.55 + pow(sd, 22.0) * 0.16);

        // Glowing Miami underwater Superyacht stern LEDs + Floating Cabana & Tiki Boat water bounce!
        float rip = 0.55 + 0.45 * sin(t1.b * 12.0 + uT * 3.2);
        float ledStrength = 0.34 + uGlow * 0.95; // subtle cyan pool even in daylight, explosive neon at Sunset/Night!
        float dStern = length((vW.xz - vec2(0.0, 2.8)) * vec2(0.72, 1.15));
        float dSternL = length(vW.xz - vec2(-4.4, 2.9));
        float dSternR = length(vW.xz - vec2( 4.4, 2.9));
        float dCab = length(vW.xz - vec2(-10.6, -1.8));
        float dTiki = length(vW.xz - vec2(10.8, -1.2));
        col += vec3(0.10, 0.96, 1.0) * exp(-dStern * 0.24) * 0.92 * ledStrength * rip;
        col += vec3(1.0, 0.24, 0.62) * (exp(-dSternL * 0.32) + exp(-dSternR * 0.32)) * 0.58 * ledStrength * rip;
        col += vec3(1.0, 0.72, 0.34) * exp(-dTiki * 0.18) * (0.20 + uGlow * 0.75) * rip;
        col += vec3(0.22, 0.92, 0.98) * exp(-dCab * 0.20) * (0.15 + uGlow * 0.55) * rip;

        // Soft shoreline foam lace right where ankle-deep water meets dry coral sandbank
        float foamN = t1.b * 0.6 + t2.b * 0.4;
        float lap = smoothstep(0.09, 0.0, abs(depth - 0.032 - sin(uT * 2.0 + foamN * 5.0) * 0.012));
        float foam = lap * smoothstep(0.32, 0.66, foamN + 0.16) * 0.75;
        col = mix(col, mix(vec3(0.95, 0.99, 1.0), uHor, 0.18), foam);

        // True shallow transparency so you see the white coral sand beneath your ankles!
        float alpha = clamp(smoothstep(0.008, 0.08, depth) * mix(0.46, 0.98, deepMix) + fres * 0.32 + foam * 0.6, 0.0, 1.0);

        float fg = 1.0 - exp(-pow(d * uFogD, 2.0));
        gl_FragColor = vec4(mix(col, uFogCol, clamp(fg, 0.0, 1.0)), alpha);
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 64, 64), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.0;
  water.renderOrder = 2;
  group.add(water);

  // ---------- 3. Animated Ankle-Deep Water Ripple Pool (expands around Hero when wading!) ----------
  const rippleGeo = new THREE.RingGeometry(0.18, 0.30, 24);
  for (let i = 0; i < 6; i++) {
    const rMesh = new THREE.Mesh(
      rippleGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe6ffff,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.y = 0.025;
    rMesh.visible = false;
    rMesh.renderOrder = 3;
    group.add(rMesh);
    ripples.push({ mesh: rMesh, age: 99, maxAge: 1.15 });
  }

  // ---------- 4. Interactive Sandbar & Superyacht Hotspot Rings ----------
  for (const def of SANDBAR_HOTSPOTS) {
    const gy = sandbarGroundY(def.x, def.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.10, 28),
      new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(def.x, Math.max(0.03, gy + 0.03), def.z);
    ring.renderOrder = 3;
    group.add(ring);

    const proxy = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.3, 2.0, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(def.x, gy + 1.0, def.z);
    proxy.userData.pick = { kind: 'hotspot', id: def.id, x: def.x, z: def.z };
    group.add(proxy);
    pickTargets.push(proxy);
    hotspotRings.push({ def, ring, proxy });
  }

  // ---------- 5. Pulsing Neon DJ EQ Bars & Party Light Beams Aboard Gold Coast 115 ----------
  const eqCols = ['#24d8e6', '#ff4d94', '#ffc62a', '#00f5d4', '#ff4d94', '#24d8e6'];
  for (let i = 0; i < eqCols.length; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.36, 0.08),
      new THREE.MeshBasicMaterial({ color: eqCols[i] })
    );
    bar.position.set((i - 2.5) * 0.32, 2.38, SANDBAR_YACHT_Z + 4.45);
    group.add(bar);
    eqBars.push({ mesh: bar, phase: i * 1.1 + 0.3 });
  }

  // Subtle volumetric-style neon spotlight cones descending from the radar arch over the stern dance floor (glow at Sunset/Night!)
  const beamGeo = new THREE.ConeGeometry(2.1, 4.2, 16, 1, true);
  for (const [bx, col] of [[-2.4, 0x24d8e6], [0.0, 0xff4d94], [2.4, 0x24d8e6]] as const) {
    const bMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(beamGeo, bMat);
    beam.position.set(bx, 2.55, SANDBAR_YACHT_Z + 1.2);
    beam.rotation.x = 0.22;
    group.add(beam);
    partyBeams.push(beam);
  }

  // ---------- 6. Load Hero 3D Assets (Blender 115ft Party Yacht + 4 Tripo3D H3.1 Ultra-8K Props!) ----------
  const prepStaticModel = (root: THREE.Object3D, envIntensity = 0.62) => {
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
      prepStaticModel(m, 0.58);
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

  // 6a. Walkable 115ft Superyacht ("GOLD COAST 115 · MIAMI") anchored stern-to the sandbar at z = SANDBAR_YACHT_Z!
  loader.loadAsync('/models/sandbar/party-yacht/model.json')
    .then(gl => {
      const m = gl.scene;
      prepStaticModel(m, 0.72);
      m.position.set(0, 0, SANDBAR_YACHT_Z);
      group.add(m);
    })
    .catch(() => {});

  // Crisp glowing backlit "GOLD COAST 115 · MIAMI BEACH" yacht transom nameboard facing South (-Z) toward the Sandbar!
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 224;
  const sg = signCanvas.getContext('2d')!;
  sg.fillStyle = '#091829';
  sg.fillRect(0, 0, 1024, 224);
  sg.strokeStyle = '#24e0ee';
  sg.lineWidth = 8;
  sg.strokeRect(8, 8, 1008, 208);
  sg.strokeStyle = '#ffc63a';
  sg.lineWidth = 3;
  sg.strokeRect(20, 20, 984, 184);
  sg.textAlign = 'center';
  sg.textBaseline = 'middle';
  sg.fillStyle = '#f6fcff';
  sg.font = '800 84px "Barlow Condensed", system-ui, sans-serif';
  sg.fillText('GOLD COAST 115', 512, 92);
  sg.fillStyle = '#24e0ee';
  sg.font = '700 36px "Barlow Condensed", system-ui, sans-serif';
  sg.fillText('MIAMI BEACH  ·  HAULOVER SANDBAR', 512, 162);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  signTex.anisotropy = maxAniso;
  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(4.95, 0.86),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signBoard.position.set(0, 4.18, SANDBAR_YACHT_Z + 0.66);
  signBoard.rotation.y = Math.PI; // Faces -Z (South toward the Sandbar!)
  group.add(signBoard);

  // 6b. Tripo3D Ultra-8K Neon DJ Booth mounted flush on Gold Coast 115 Aft Party Deck (y = 0.78), opening a wide VIP dance floor!
  loadNormalizedProp('/models/sandbar/dj-booth/model.json', 2.75)
    .then(w => {
      w.position.set(0.0, 0.78, SANDBAR_YACHT_Z + 3.65);
      w.rotation.y = Math.PI * 0.84; // Curved cyan/magenta neon facade aimed straight South across dance floor & Sandbar!
      group.add(w);
    })
    .catch(() => {});

  // 6c. Tripo3D Ultra-8K Luxury Floating Cabana Lounge (West Shallows + 2nd VIP Cabana NW)
  loadNormalizedProp('/models/sandbar/floating-cabana/model.json', 5.35)
    .then(w => {
      w.position.set(-8.0, -0.24, -2.6);
      w.rotation.y = 0.56;
      group.add(w);
      bobbers.push({ obj: w, baseY: -0.24, amp: 0.028, freq: 1.05, phase: 0.3, roll: 0.014 });

      const c2 = w.clone(true);
      c2.position.set(-14.2, -0.24, -9.8);
      c2.rotation.y = 1.05;
      c2.scale.setScalar(0.92);
      group.add(c2);
      bobbers.push({ obj: c2, baseY: -0.24, amp: 0.032, freq: 0.95, phase: 2.1, roll: 0.016 });
    })
    .catch(() => {});

  // 6d. Tripo3D Ultra-8K Haulover Floating Tiki Bar Boat (East Shallows!)
  loadNormalizedProp('/models/sandbar/tiki-bar-boat/model.json', 5.95)
    .then(w => {
      w.position.set(8.2, -0.26, -2.4);
      w.rotation.y = -0.62;
      group.add(w);
      bobbers.push({ obj: w, baseY: -0.26, amp: 0.030, freq: 0.92, phase: 1.4, roll: 0.015 });
    })
    .catch(() => {});

  // 6e. Tripo3D Ultra-8K Floating Party Island & Giant Pink Flamingo Rafts (flanking the turquoise swim shallows!)
  loadNormalizedProp('/models/sandbar/party-raft/model.json', 3.75)
    .then(w => {
      w.position.set(-5.6, -0.04, 1.4);
      w.rotation.y = 0.55;
      group.add(w);
      bobbers.push({ obj: w, baseY: -0.04, amp: 0.038, freq: 1.35, phase: 0.9, roll: 0.022 });

      const r2 = w.clone(true);
      r2.position.set(5.8, -0.04, 1.8);
      r2.rotation.y = -2.25;
      r2.scale.setScalar(0.95);
      group.add(r2);
      bobbers.push({ obj: r2, baseY: -0.04, amp: 0.040, freq: 1.25, phase: 3.1, roll: 0.024 });
    })
    .catch(() => {});

  // ---------- 7. Anchored Haulover Horseshoe Yacht Flotilla + Distant Bal Harbour Skyline + Tethered Jet Skis ----------
  loadHubProp('marina-yacht')
    .then(src => {
      const fleetCfg = [
        { x: -18.8, z:  9.8, ry:  2.72, sc: 1.12, ph: 0.6 },
        { x:  19.2, z:  9.4, ry: -2.62, sc: 1.16, ph: 1.9 },
        { x: -21.0, z: -6.8, ry:  1.78, sc: 1.02, ph: 3.2 },
        { x:  21.0, z: -7.4, ry: -1.85, sc: 1.05, ph: 4.4 },
      ];
      for (const cfg of fleetCfg) {
        const cl = src.clone(true);
        cl.position.set(cfg.x, -0.22, cfg.z);
        cl.rotation.y = cfg.ry;
        cl.scale.setScalar(cfg.sc);
        group.add(cl);
        bobbers.push({ obj: cl, baseY: -0.22, amp: 0.06, freq: 0.85, phase: cfg.ph, roll: 0.014 });
      }
    })
    .catch(() => {});

  // Distant Bal Harbour / Miami Beach Condo Skyline across the open Biscayne Bay horizon
  loadHubProp('miami-skyline')
    .then(src => {
      for (const cfg of [
        { x: -46, y: -1.4, z: 148, ry: Math.PI - 0.14, sx: 0.92, sy: 0.56 },
        { x:  44, y: -1.4, z: 152, ry: Math.PI + 0.14, sx: 0.90, sy: 0.52 },
      ]) {
        const cl = src.clone(true);
        cl.position.set(cfg.x, cfg.y, cfg.z);
        cl.rotation.y = cfg.ry;
        cl.scale.set(cfg.sx, cfg.sy, 0.85);
        group.add(cl);
      }
    })
    .catch(() => {});

  // Tethered Miami #40 + 3 Rival Jet Skis lined up along the South Sandbar shallows!
  const dockedSki = new THREE.Group();
  dockedSki.position.set(0.0, -0.06, -14.8);
  dockedSki.rotation.y = 0.24;
  group.add(dockedSki);
  bobbers.push({ obj: dockedSki, baseY: -0.06, amp: 0.038, freq: 1.65, phase: 0.2, roll: 0.025 });

  const skiLineup: Array<{ url: string; target?: THREE.Group; x: number; z: number; ry: number; ph: number }> = [
    { url: '/models/ski-miami/model.json', target: dockedSki, x: 0, z: 0, ry: 0, ph: 0 },
    { url: '/models/ski-apex/model.json',  x: -4.2, z: -14.2, ry:  0.48, ph: 1.5 },
    { url: '/models/ski-viper/model.json', x:  4.4, z: -14.0, ry: -0.42, ph: 2.8 },
    { url: '/models/ski-blue/model.json',  x:  8.4, z: -12.8, ry: -0.78, ph: 4.1 },
  ];
  for (const s of skiLineup) {
    loadNormalizedProp(s.url, 3.25)
      .then(w => {
        if (s.target) {
          s.target.add(w);
        } else {
          w.position.set(s.x, -0.06, s.z);
          w.rotation.y = s.ry;
          group.add(w);
          bobbers.push({ obj: w, baseY: -0.06, amp: 0.036, freq: 1.55, phase: s.ph, roll: 0.024 });
        }
      })
      .catch(() => {});
  }

  return {
    group,
    waterMat,
    sandMat,
    walkFloors,
    pickTargets,
    hotspotRings,
    bobbers,
    eqBars,
    partyBeams,
    ripples,
    dockedSki,
    dispose: () => {
      sandTex.dispose();
      signTex.dispose();
      sandGeo.dispose();
      sandMat.dispose();
      waterMat.dispose();
    },
  };
}
