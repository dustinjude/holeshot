// HOLESHOT Next — Live 3D Open-Bay Biscayne Free-Roam PWC Cruise ("CRUISE BISCAYNE BAY")
// Ride your actual 3D Miami #40 hull with your equipped 3D Hero (all 14 looks) + optional 3D Tandem Passenger
// across sunlit turquoise Biscayne Bay between all 4 live walkable 3D worlds:
//   - YOUR HOME · BAY 7 LOFT SLIP (West Canal Dock)
//   - THE BASIN & BAY 7 (South-West Marina)
//   - HAULOVER SANDBAR & GOLD COAST 115 (North Sandbar & Superyacht)
//   - STILTSVILLE · BOYD'S OFFSHORE DECK (East Historic Stilt-Houses)
// Includes 3 floating Tripo3D Freestyle Big-Air Wave Ramps with cash stunt bonuses, dynamic wake ribbons,
// carving bank physics, Turbo boost, and strict 3-light 60 FPS iPhone discipline.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { clamp } from '../race/core.generated.js';
import { buildCoastalEnv, type CoursePalette } from '../render/palettes.ts';
import { characterGroundBounceHex, prepCharacterMaterials } from '../render/skinMaterial.ts';
import type { HeroOutfitId, SlotId, StoryBridge } from '../story/bridge.ts';
import type { WorldLocationId } from './waterfront.ts';

export interface BayDockDef {
  id: WorldLocationId;
  name: string;
  short: string;
  sub: string;
  x: number;
  z: number;
  dockX: number;
  dockZ: number;
  launchYaw: number;
  color: string;
  radius: number;
}

export const BAY_DOCKS: readonly BayDockDef[] = [
  {
    id: 'home',
    name: 'YOUR HOME · BAY 7 LOFT SLIP',
    short: 'YOUR HOME',
    sub: 'Private Backyard Canal Dock · Step Straight Into Your Loft',
    x: -136,
    z: -16,
    dockX: -108,
    dockZ: -12,
    launchYaw: 1.45, // Heading East out into open Biscayne Bay
    color: '#ff5286',
    radius: 26,
  },
  {
    id: 'basin',
    name: 'THE BASIN & BAY 7',
    short: 'THE BASIN',
    sub: 'Home Pier · Café Sereno · East Sound Stage',
    x: -115,
    z: 110,
    dockX: -94,
    dockZ: 88,
    launchYaw: 0.78, // Heading NE out into open bay
    color: '#24d8e6',
    radius: 26,
  },
  {
    id: 'sandbar',
    name: 'HAULOVER SANDBAR',
    short: 'SANDBAR',
    sub: 'Gold Coast 115 Superyacht · Tiki Boat · Cabanas',
    x: 0,
    z: -140,
    dockX: 0,
    dockZ: -112,
    launchYaw: 0.0, // Heading South (+Z) back toward the bay center
    color: '#ffc62a',
    radius: 28,
  },
  {
    id: 'stiltsville',
    name: 'STILTSVILLE DECK',
    short: 'STILTSVILLE',
    sub: "Boyd's Offshore Stilt-House · High-Roller Table",
    x: 128,
    z: 12,
    dockX: 102,
    dockZ: 12,
    launchYaw: -1.57, // Heading West (-X) out into open bay
    color: '#2de08b',
    radius: 26,
  },
];

export interface BayRampDef {
  id: string;
  x: number;
  z: number;
  yaw: number; // Direction the ramp launches along (+sin(yaw), +cos(yaw))
}

export const BAY_RAMPS: readonly BayRampDef[] = [
  { id: 'ramp_nw', x: -46, z: -22, yaw: 2.72 },
  { id: 'ramp_ne', x: 56, z: -56, yaw: 2.38 },
  { id: 'ramp_se', x: 24, z: 58, yaw: -1.95 },
];

export interface PassengerChoice {
  id: string | null;
  label: string;
  model3d?: string;
  gender?: 'male' | 'female';
  height?: number;
}

export const CRUISE_PASSENGERS: readonly PassengerChoice[] = [
  { id: null, label: 'Solo' },
  { id: 'vale', label: 'Vale', model3d: 'vale', gender: 'female', height: 1.74 },
  { id: 'chloe', label: 'Chloe', model3d: 'chloe', gender: 'female', height: 1.72 },
  { id: 'amara', label: 'Amara', model3d: 'amara', gender: 'female', height: 1.75 },
  { id: 'paloma', label: 'Paloma', model3d: 'paloma', gender: 'female', height: 1.73 },
  { id: 'camille', label: 'Camille', model3d: 'camille', gender: 'female', height: 1.74 },
  { id: 'soraya', label: 'Soraya', model3d: 'soraya', gender: 'female', height: 1.76 },
  { id: 'zara', label: 'Zara', model3d: 'zara', gender: 'female', height: 1.73 },
  { id: 'kendra', label: 'Kendra', model3d: 'kendra', gender: 'female', height: 1.75 },
  { id: 'dalia', label: 'Dalia', model3d: 'dalia', gender: 'female', height: 1.70 },
  { id: 'nico', label: 'Nico', model3d: 'nico', gender: 'male', height: 1.84 },
];

interface CruisePalette extends CoursePalette {
  glow: number;
  skyTop: string;
  skyBot: string;
  ambientTint: string;
}

const CRUISE_PALETTES: Record<SlotId, CruisePalette> = {
  m: {
    zen: '#2570cc', hor: '#ffd8ba', deep: '#0a486e', shal: '#22c8c8', sand: '#f0dfbc', wet: '#cbb486',
    top: '#428e50', tree: '#287a42', rock: '#7a8a78', far: '#688ea0', fog: 0.0014, cloud: 0.42,
    sun: [0.68, 0.24, -0.68], sunCol: '#ffd8a8', sunI: 0.80, hemiI: 0.88, glow: 0.22,
    skyTop: '#2466be', skyBot: '#ffd6b4', ambientTint: '#fff2e4',
  },
  a: {
    zen: '#0f66d4', hor: '#cef2f8', deep: '#064e78', shal: '#26dcd4', sand: '#f5ead0', wet: '#d2be8e',
    top: '#489a52', tree: '#268440', rock: '#829082', far: '#5694a0', fog: 0.0011, cloud: 0.46,
    sun: [0.32, 0.68, -0.64], sunCol: '#fff8ea', sunI: 0.94, hemiI: 0.95, glow: 0.0,
    skyTop: '#0d60cc', skyBot: '#d2f4fa', ambientTint: '#f4fbff',
  },
  e: {
    zen: '#2a2260', hor: '#ff7048', deep: '#0c2444', shal: '#287a86', sand: '#d6a47e', wet: '#8e624c',
    top: '#385842', tree: '#244032', rock: '#685654', far: '#72566c', fog: 0.0016, cloud: 0.5,
    sun: [-0.66, 0.14, -0.74], sunCol: '#ff8a48', sunI: 0.86, hemiI: 0.82, glow: 0.65,
    skyTop: '#221c56', skyBot: '#ff7648', ambientTint: '#ffd0b6',
  },
  n: {
    zen: '#081228', hor: '#16284c', deep: '#051022', shal: '#0c3048', sand: '#5a6272', wet: '#3c424e',
    top: '#1a2e28', tree: '#12221e', rock: '#303846', far: '#1c2842', fog: 0.0019, cloud: 0.25,
    sun: [-0.42, 0.58, -0.68], sunCol: '#a6ccff', sunI: 0.58, hemiI: 0.72, glow: 0.95,
    skyTop: '#050b1c', skyBot: '#182c52', ambientTint: '#a0c4e8',
  },
};

interface SeatedRiderRig {
  root: THREE.Group;
  model: THREE.Group;
  hips: THREE.Bone | null;
  spine: THREE.Bone | null;
  spine1: THREE.Bone | null;
  spine2: THREE.Bone | null;
  head: THREE.Bone | null;
  lUpLeg: THREE.Bone | null;
  lLeg: THREE.Bone | null;
  rUpLeg: THREE.Bone | null;
  rLeg: THREE.Bone | null;
  lArm: THREE.Bone | null;
  lFore: THREE.Bone | null;
  lHand: THREE.Bone | null;
  rArm: THREE.Bone | null;
  rFore: THREE.Bone | null;
  rHand: THREE.Bone | null;
  neutral: Map<THREE.Bone, THREE.Quaternion>;
  isPassenger: boolean;
}

const _qWorld = new THREE.Quaternion();
const _qRoot = new THREE.Quaternion();
const _qRootInv = new THREE.Quaternion();
const _qParent = new THREE.Quaternion();
const _qParentRel = new THREE.Quaternion();
const _qParentRelInv = new THREE.Quaternion();
const _qDelta = new THREE.Quaternion();
const _eTmp = new THREE.Euler();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _vCur = new THREE.Vector3();
const _vTgt = new THREE.Vector3();
const _mRootInv = new THREE.Matrix4();

function applyRigLocalDelta(
  rigRoot: THREE.Object3D,
  bone: THREE.Bone | null,
  neutral: Map<THREE.Bone, THREE.Quaternion>,
  rx: number,
  ry: number,
  rz: number
): void {
  if (!bone || !bone.parent) return;
  const base = neutral.get(bone);
  if (!base) return;
  bone.quaternion.copy(base);
  rigRoot.updateMatrixWorld(true);
  rigRoot.getWorldQuaternion(_qRoot);
  _qRootInv.copy(_qRoot).invert();
  bone.parent.getWorldQuaternion(_qParent);
  _qParentRel.copy(_qRootInv).multiply(_qParent);
  _qParentRelInv.copy(_qParentRel).invert();
  _eTmp.set(rx, ry, rz, 'YXZ');
  _qDelta.setFromEuler(_eTmp);
  // localNew = parentRel^-1 * deltaRigLocal * parentRel * baseLocal
  _qWorld.copy(_qParentRelInv).multiply(_qDelta).multiply(_qParentRel).multiply(base);
  bone.quaternion.copy(_qWorld);
}

/** Rotates bone from neutral so its (bone -> childBone) limb segment aims strictly along (tx, ty, tz) in rig-root space. */
function aimBoneInRigSpace(
  rigRoot: THREE.Object3D,
  bone: THREE.Bone | null,
  childBone: THREE.Bone | null,
  neutral: Map<THREE.Bone, THREE.Quaternion>,
  tx: number,
  ty: number,
  tz: number
): void {
  if (!bone || !bone.parent) return;
  const child = childBone || (bone.children.find(c => (c as THREE.Bone).isBone) as THREE.Bone | undefined) || null;
  if (!child) return;
  const base = neutral.get(bone);
  if (!base) return;
  bone.quaternion.copy(base);
  rigRoot.updateMatrixWorld(true);
  _mRootInv.copy(rigRoot.matrixWorld).invert();
  bone.getWorldPosition(_pA).applyMatrix4(_mRootInv);
  child.getWorldPosition(_pB).applyMatrix4(_mRootInv);
  _vCur.subVectors(_pB, _pA);
  if (_vCur.lengthSq() < 1e-6) return;
  _vCur.normalize();
  _vTgt.set(tx, ty, tz).normalize();
  _qDelta.setFromUnitVectors(_vCur, _vTgt);
  rigRoot.getWorldQuaternion(_qRoot);
  _qRootInv.copy(_qRoot).invert();
  bone.parent.getWorldQuaternion(_qParent);
  _qParentRel.copy(_qRootInv).multiply(_qParent);
  _qParentRelInv.copy(_qParentRel).invert();
  _qWorld.copy(_qParentRelInv).multiply(_qDelta).multiply(_qParentRel).multiply(base);
  bone.quaternion.copy(_qWorld);
}

function makeWaterNoiseTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const img = g.createImageData(256, 256);
  const d = img.data;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const nx = Math.sin(u * 3 + Math.cos(v * 2)) * 0.5 + Math.cos(u * 5 - v * 3) * 0.35 + Math.sin(u * 9 + v * 7) * 0.15;
      const nz = Math.cos(v * 3 + Math.sin(u * 2)) * 0.5 + Math.sin(v * 5 + u * 4) * 0.35 + Math.cos(v * 8 - u * 6) * 0.15;
      const i = (y * 256 + x) * 4;
      d[i] = Math.round((nx * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((Math.sin(u * 4 + v * 4) * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface CruiseFrameInfo {
  mph: number;
  speedMps: number;
  boostPct: number;
  airFt: number;
  nearbyDock: BayDockDef | null;
  stuntBonus?: { feet: number; cash: number };
  landedStrength?: number;
  perimeterTurn?: boolean;
}

export class BayCruiseWorld {
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.PerspectiveCamera(56, 1, 0.2, 720);

  private renderer: THREE.WebGLRenderer;
  private bridge: StoryBridge;
  private loader = new GLTFLoader();
  private maxAniso: number;
  private fog = new THREE.FogExp2(0xd2f4fa, 0.0011);

  // Strict 3-light budget
  private hemiLight = new THREE.HemisphereLight(0xf4fbff, 0x26dcd4, 0.95);
  private sunLight = new THREE.DirectionalLight(0xfff8ea, 1.85);
  private rimLight = new THREE.DirectionalLight(0x9ce2ff, 0.55);
  private envTex: THREE.Texture | null = null;
  private waterNoiseTex: THREE.CanvasTexture;
  private skyMat!: THREE.ShaderMaterial;
  private waterMat!: THREE.ShaderMaterial;
  private waterMesh!: THREE.Mesh;

  // Player #40 Ski + Hero Rider + Tandem Passenger
  private skiRoot = new THREE.Group();
  private skiHullGroup = new THREE.Group();
  private heroMount = new THREE.Group();
  private passengerMount = new THREE.Group();
  private heroRig: SeatedRiderRig | null = null;
  private passengerRig: SeatedRiderRig | null = null;
  private loadedHeroOutfit: HeroOutfitId | null = null;
  private passengerId: string | null = null;
  private loadedPassengerKey: string | null = '__init__';
  public distanceTraveled = 0;
  public originDockId: WorldLocationId = 'basin';
  private personAssetCache = new Map<string, Promise<{ scene: THREE.Group; clips: THREE.AnimationClip[]; scale: number }>>();

  // Dynamic twin wake ribbons & spray droplets
  private wakePtsL: THREE.Vector3[] = [];
  private wakePtsR: THREE.Vector3[] = [];
  private wakeGeo!: THREE.BufferGeometry;
  private wakePosAttr!: THREE.BufferAttribute;
  private wakeMesh!: THREE.Mesh;
  private wakeMat?: THREE.ShaderMaterial;
  private sprayDrops: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number; maxLife: number }> = [];
  private sprayCursor = 0;
  private sprayTimer = 0;

  // Landmarks, beacons & ramps
  private dockRings: Array<{ def: BayDockDef; ring: THREE.Mesh; beacon: THREE.Mesh }> = [];
  private rampChevronMats: THREE.MeshBasicMaterial[] = [];
  private bobbers: Array<{ obj: THREE.Object3D; baseY: number; amp: number; freq: number; phase: number }> = [];
  private built = false;

  // Ski physics state
  public skiX = -86;
  public skiZ = 78;
  public skiY = 0;
  public skiYaw = 0.72;
  private speed = 10; // m/s (1 m/s ~ 2.237 mph; max cruise ~ 28 m/s = 63 mph, turbo ~ 35 m/s = 78 mph)
  private velX = 0;
  private velZ = 0;
  private vy = 0;
  private inAir = false;
  private peakAirY = 0;
  private rampCooldown = 0;
  private landingKick = 0;
  private roll = 0;
  private pitch = 0;
  private steerSmooth = 0;
  private boostFuel = 1.0;
  private clock = 0;

  // Chase camera
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private tmpPos = new THREE.Vector3();
  private tmpLook = new THREE.Vector3();
  private proj = new THREE.Vector3();

  constructor(renderer: THREE.WebGLRenderer, bridge: StoryBridge) {
    this.renderer = renderer;
    this.bridge = bridge;
    this.maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    this.scene.fog = this.fog;
    this.waterNoiseTex = makeWaterNoiseTex();

    this.scene.add(this.hemiLight, this.sunLight, this.rimLight);
    this.skiRoot.add(this.skiHullGroup, this.heroMount, this.passengerMount);
    this.scene.add(this.skiRoot);
  }

  public ensureBuilt(): void {
    if (this.built) return;
    this.built = true;
    this.buildSkyAndOcean();
    this.buildWakeAndSpray();
    this.buildPlayerSki();
    this.buildBayLandmarksAndRamps();
    this.applySlotAtmosphere(this.bridge.state.slot);
    this.syncHeroOutfit(this.bridge.state.heroOutfit);
    this.syncPassengerMesh();
  }

  private buildSkyAndOcean(): void {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#0d60cc') },
        uBot: { value: new THREE.Color('#d2f4fa') },
        uSunDir: { value: new THREE.Vector3(0.32, 0.68, -0.64).normalize() },
        uSunCol: { value: new THREE.Color('#fff8ea') },
        uNight: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uBot, uSunDir, uSunCol;
        uniform float uNight;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uBot, uTop, pow(h, 0.56));
          float sd = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
          col += uSunCol * (pow(sd, 90.0) * 0.8 + pow(sd, 10.0) * 0.18) * (1.0 - uNight * 0.55);
          if (uNight > 0.3 && h > 0.12) {
            vec2 g = floor(vDir.xz / max(0.25, vDir.y) * 58.0);
            float st = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5453);
            if (st > 0.992) col += vec3(0.85, 0.92, 1.0) * smoothstep(0.12, 0.45, h) * uNight;
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 24, 14), this.skyMat);
    this.scene.add(sky);

    this.waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 },
        uNoise: { value: this.waterNoiseTex },
        uDeep: { value: new THREE.Color('#064e78') },
        uShal: { value: new THREE.Color('#26dcd4') },
        uZen: { value: new THREE.Color('#0f66d4') },
        uHor: { value: new THREE.Color('#cef2f8') },
        uSun: { value: new THREE.Vector3(0.32, 0.68, -0.64).normalize() },
        uSunCol: { value: new THREE.Color('#fff8ea') },
        uFogCol: { value: new THREE.Color('#cef2f8') },
        uFogD: { value: 0.0011 },
        uGlow: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uT;
        varying vec3 vW;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float swell = sin(wp.x * 0.045 + uT * 1.4) * 0.16 + cos(wp.z * 0.055 - uT * 1.15) * 0.14;
          wp.y += swell;
          vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uT;
        uniform sampler2D uNoise;
        uniform vec3 uDeep, uShal, uZen, uHor, uSun, uSunCol, uFogCol;
        uniform float uFogD, uGlow;
        varying vec3 vW;
        void main() {
          vec2 uv1 = vW.xz * 0.016 + vec2(uT * 0.018, -uT * 0.012);
          vec2 uv2 = vW.xz * 0.032 + vec2(-uT * 0.014, uT * 0.022);
          vec3 n1 = texture2D(uNoise, uv1).rgb * 2.0 - 1.0;
          vec3 n2 = texture2D(uNoise, uv2).rgb * 2.0 - 1.0;
          vec3 N = normalize(vec3((n1.x + n2.x) * 0.24, 1.0, (n1.z + n2.z) * 0.24));
          vec3 V = normalize(cameraPosition - vW);
          float NoV = max(dot(N, V), 0.001);
          float F = 0.04 + 0.90 * pow(1.0 - NoV, 4.2);

          // Turquoise shallow sandbar & Stiltsville flats glow right in the ocean shader!
          float dSand = length(vW.xz - vec2(0.0, -140.0));
          float dStilt = length(vW.xz - vec2(128.0, 12.0));
          float shal = clamp(exp(-dSand * dSand * 0.00055) + exp(-dStilt * dStilt * 0.00045) + 0.22, 0.0, 1.0);
          vec3 base = mix(uDeep, uShal, shal);

          vec3 R = reflect(-V, N);
          vec3 sky = mix(uHor, uZen, clamp(R.y * 1.4, 0.0, 1.0));
          vec3 col = mix(base, sky, F * 0.65);

          vec3 H = normalize(normalize(uSun) + V);
          col += uSunCol * (pow(max(dot(N, H), 0.0), 170.0) * 1.45 + pow(max(dot(N, H), 0.0), 28.0) * 0.18);

          // Subtle turquoise foam crests
          float crest = smoothstep(0.20, 0.30, vW.y + (n1.y + n2.y) * 0.08);
          col = mix(col, vec3(0.92, 0.99, 1.0), crest * 0.22 * (1.0 - uGlow * 0.45));

          float d = length(cameraPosition - vW);
          float fogF = 1.0 - exp(-pow(d * uFogD, 2.0));
          col = mix(col, uFogCol, clamp(fogF, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const wGeo = new THREE.PlaneGeometry(920, 920, 96, 96);
    wGeo.rotateX(-Math.PI / 2);
    this.waterMesh = new THREE.Mesh(wGeo, this.waterMat);
    this.scene.add(this.waterMesh);
  }

  private waveHeightAt(x: number, z: number): number {
    return Math.sin(x * 0.045 + this.clock * 1.4) * 0.16 + Math.cos(z * 0.055 - this.clock * 1.15) * 0.14;
  }

  private buildWakeAndSpray(): void {
    const N = 26;
    for (let i = 0; i < N; i++) {
      this.wakePtsL.push(new THREE.Vector3(this.skiX, 0.05, this.skiZ));
      this.wakePtsR.push(new THREE.Vector3(this.skiX, 0.05, this.skiZ));
    }
    this.wakeGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 2 * 3);
    const uvs = new Float32Array(N * 2 * 2);
    const idx: number[] = [];
    for (let i = 0; i < N; i++) {
      const v = i / (N - 1);
      uvs[i * 4] = 0;
      uvs[i * 4 + 1] = v;
      uvs[i * 4 + 2] = 1;
      uvs[i * 4 + 3] = v;
      if (i < N - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        idx.push(a, c, b, b, c, d);
      }
    }
    this.wakePosAttr = new THREE.BufferAttribute(pos, 3);
    this.wakeGeo.setAttribute('position', this.wakePosAttr);
    this.wakeGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.wakeGeo.setIndex(idx);
    this.wakeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uT: { value: 0 },
        uNoise: { value: this.waterNoiseTex },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uT;
        uniform sampler2D uNoise;
        varying vec2 vUv;
        void main() {
          // Soft outer edge feather + twin frothy V-wake crests + bright jet-pump center plume
          float sideFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
          float edgeCrest = exp(-pow((vUv.x - 0.16) * 7.0, 2.0)) + exp(-pow((vUv.x - 0.84) * 7.0, 2.0));
          float jetPlume = exp(-pow((vUv.x - 0.50) * 5.2, 2.0)) * smoothstep(0.65, 0.0, vUv.y);
          float n1 = texture2D(uNoise, vec2(vUv.x * 2.6, vUv.y * 5.5 - uT * 2.2)).r;
          float n2 = texture2D(uNoise, vec2(vUv.x * 4.5 + 0.3, vUv.y * 9.0 - uT * 3.1)).g;
          float foam = clamp(edgeCrest * 0.95 + jetPlume * 1.15 + (n1 * 0.55 + n2 * 0.45) * 0.55 - 0.25, 0.0, 1.0);
          float tailFade = pow(max(0.0, 1.0 - vUv.y), 1.45) * smoothstep(0.0, 0.06, vUv.y);
          float alpha = sideFade * tailFade * foam * 0.78;
          if (alpha < 0.02) discard;
          vec3 col = mix(vec3(0.42, 0.92, 0.98), vec3(0.98, 1.0, 1.0), clamp(foam * 1.25, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.wakeMesh = new THREE.Mesh(this.wakeGeo, this.wakeMat);
    this.wakeMesh.frustumCulled = false;
    this.scene.add(this.wakeMesh);

    const dropGeo = new THREE.SphereGeometry(0.085, 6, 5);
    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(
        dropGeo,
        new THREE.MeshBasicMaterial({ color: '#e6fcff', transparent: true, opacity: 0.58, depthWrite: false })
      );
      m.visible = false;
      this.scene.add(m);
      this.sprayDrops.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55 });
    }
  }

  private spawnSpray(count: number, boostScale = 1.0): void {
    const fwdX = Math.sin(this.skiYaw);
    const fwdZ = Math.cos(this.skiYaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;
    for (let i = 0; i < count; i++) {
      const d = this.sprayDrops[this.sprayCursor % this.sprayDrops.length];
      this.sprayCursor = (this.sprayCursor + 1) % this.sprayDrops.length;
      const side = (i % 2 === 0 ? 1 : -1) * (0.45 + Math.random() * 0.55);
      d.mesh.position.set(
        this.skiX - fwdX * 1.45 + rightX * side * 0.65,
        Math.max(0.12, this.skiY + 0.2),
        this.skiZ - fwdZ * 1.45 + rightZ * side * 0.65
      );
      d.vx = rightX * side * (2.6 + Math.random() * 2.4) * boostScale - fwdX * (2.2 + Math.random() * 2.5);
      d.vy = (2.4 + Math.random() * 2.6) * boostScale;
      d.vz = rightZ * side * (2.6 + Math.random() * 2.4) * boostScale - fwdZ * (2.2 + Math.random() * 2.5);
      d.life = 0.001;
      d.maxLife = 0.42 + Math.random() * 0.25;
      d.mesh.scale.setScalar(0.85 + Math.random() * 0.85);
      d.mesh.visible = true;
    }
  }

  private prepMaterials(root: THREE.Object3D, envIntensity = 0.65): void {
    root.traverse(o => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat) continue;
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
            std.map.anisotropy = this.maxAniso;
          }
          if (std.emissiveMap) std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          if (this.envTex) {
            std.envMap = this.envTex;
            std.envMapIntensity = envIntensity;
          }
        }
      }
    });
  }

  private buildPlayerSki(): void {
    // Load real Miami #40 hull and normalize so pointed bow strictly faces +Z and length = 3.45m!
    this.loader.loadAsync('/models/ski-miami/model.json')
      .then(gl => {
        const m = gl.scene;
        this.prepMaterials(m, 0.78);
        m.updateMatrixWorld(true);
        const b0 = new THREE.Box3().setFromObject(m);
        const sz = b0.getSize(new THREE.Vector3());
        // If X is longer than Z, rotate +90deg around Y so length aligns along Z
        const xLonger = sz.x > sz.z;
        if (xLonger) m.rotation.y = Math.PI / 2;
        m.updateMatrixWorld(true);

        // Determine which Z end is narrower (the pointed bow!) and point bow strictly toward +Z
        const b1 = new THREE.Box3().setFromObject(m);
        const lenZ = Math.max(0.1, b1.max.z - b1.min.z);
        const ctrX = (b1.min.x + b1.max.x) * 0.5;
        let wPos = 0;
        let wNeg = 0;
        const vTmp = new THREE.Vector3();
        m.traverse(o => {
          if ((o as THREE.Mesh).isMesh) {
            const g = (o as THREE.Mesh).geometry;
            const pos = g.attributes.position;
            if (!pos) return;
            for (let i = 0; i < pos.count; i += 3) {
              vTmp.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
              const u = (vTmp.z - b1.min.z) / lenZ;
              const wx = Math.abs(vTmp.x - ctrX);
              if (u < 0.12 && wx > wNeg) wNeg = wx;
              if (u > 0.88 && wx > wPos) wPos = wx;
            }
          }
        });
        if (wPos > wNeg) m.rotation.y += Math.PI;
        m.updateMatrixWorld(true);

        const b2 = new THREE.Box3().setFromObject(m);
        const sz2 = b2.getSize(new THREE.Vector3());
        const targetLen = 3.45;
        const sc = targetLen / Math.max(0.1, sz2.z);
        m.scale.setScalar(sc);
        m.updateMatrixWorld(true);
        const b3 = new THREE.Box3().setFromObject(m);
        const ctr = b3.getCenter(new THREE.Vector3());
        m.position.set(-ctr.x, -b3.min.y - 0.18, -ctr.z);
        this.skiHullGroup.add(m);
      })
      .catch(() => {});
  }

  private loadPersonRaw(modelId: string, gender: 'male' | 'female', targetHeight?: number): Promise<{ scene: THREE.Group; clips: THREE.AnimationClip[]; scale: number }> {
    const key = `${modelId}:${targetHeight ?? 0}`;
    const cached = this.personAssetCache.get(key);
    if (cached) return cached;
    const url = `/models/people-lod/${modelId}/12k/model.json`;
    const fallbackUrl = `/models/people/${modelId}/model.json`;
    const p = this.loader.loadAsync(url)
      .catch(() => this.loader.loadAsync(fallbackUrl))
      .then(gl => {
        const root = gl.scene;
        prepCharacterMaterials(root, this.envTex, this.maxAniso);
        const targetH = targetHeight ?? (gender === 'male' ? 1.84 : 1.73);
        let bMinY = Infinity;
        let bMaxY = -Infinity;
        root.updateMatrixWorld(true);
        root.traverse(o => {
          if ((o as THREE.Mesh).isMesh) {
            const g = (o as THREE.Mesh).geometry;
            g.computeBoundingBox();
            if (g.boundingBox) {
              const bb = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
              if (bb.min.y < bMinY) bMinY = bb.min.y;
              if (bb.max.y > bMaxY) bMaxY = bb.max.y;
            }
          }
        });
        const h = Number.isFinite(bMinY) && bMaxY - bMinY > 0.4 ? bMaxY - bMinY : 1.75;
        return { scene: root, clips: gl.animations || [], scale: targetH / h };
      });
    this.personAssetCache.set(key, p);
    return p;
  }

  private buildSeatedRiderRig(asset: { scene: THREE.Group; clips: THREE.AnimationClip[]; scale: number }, isPassenger: boolean): SeatedRiderRig {
    const model = SkeletonUtils.clone(asset.scene) as THREE.Group;
    model.scale.setScalar(asset.scale);
    const allBones: THREE.Bone[] = [];
    model.traverse(o => {
      if ((o as THREE.Bone).isBone) allBones.push(o as THREE.Bone);
    });
    const neutral = new Map<THREE.Bone, THREE.Quaternion>();
    const walkClip = asset.clips.find(c => /walk/i.test(c.name)) || asset.clips[0];
    if (walkClip && allBones.length) {
      const mx = new THREE.AnimationMixer(model);
      const act = mx.clipAction(walkClip);
      act.play();
      act.setEffectiveWeight(1);
      mx.setTime(0);
      const q0 = allBones.map(b => b.quaternion.clone());
      mx.setTime(walkClip.duration * 0.5);
      allBones.forEach((b, i) => {
        const q = q0[i].clone().slerp(b.quaternion, 0.5);
        b.quaternion.copy(q);
        neutral.set(b, q);
      });
      mx.stopAllAction();
    } else {
      for (const b of allBones) neutral.set(b, b.quaternion.clone());
    }

    const fb = (rx: RegExp) => allBones.find(b => rx.test(b.name || '')) || null;
    const root = new THREE.Group();
    root.add(model);
    const rig: SeatedRiderRig = {
      root,
      model,
      hips: fb(/(?:^|:)hips$/i),
      spine: fb(/spine$/i),
      spine1: fb(/spine0?1$/i),
      spine2: fb(/spine0?2$/i),
      head: fb(/(?:^|:)head$/i),
      lUpLeg: fb(/leftupleg/i),
      lLeg: fb(/leftleg$/i),
      rUpLeg: fb(/rightupleg/i),
      rLeg: fb(/rightleg$/i),
      lArm: fb(/leftarm$/i),
      lFore: fb(/leftforearm$/i),
      lHand: fb(/lefthand$/i),
      rArm: fb(/rightarm$/i),
      rFore: fb(/rightforearm$/i),
      rHand: fb(/righthand$/i),
      neutral,
      isPassenger,
    };
    this.poseSeatedRider(rig, 0, 0, 0);
    return rig;
  }

  private poseSeatedRider(r: SeatedRiderRig, steer: number, speedFrac: number, airLift: number): void {
    // Position driver & tandem passenger cleanly straddling Miami #40 two-up saddle (+Z is bow/forward!)
    if (!r.isPassenger) {
      r.model.position.set(0, 0.06 + airLift * 0.10, -0.18);
    } else {
      r.model.position.set(0, 0.14 + airLift * 0.08, -0.86);
    }
    const lean = -steer * 0.22;
    const pitchFwd = (r.isPassenger ? 0.22 : 0.26) + speedFrac * 0.12 - airLift * 0.14;

    applyRigLocalDelta(r.root, r.hips, r.neutral, 0.08, 0, lean * 0.45);
    applyRigLocalDelta(r.root, r.spine, r.neutral, pitchFwd * 0.55, 0, lean * 0.35);
    applyRigLocalDelta(r.root, r.spine1, r.neutral, pitchFwd * 0.45, 0, lean * 0.25);
    applyRigLocalDelta(r.root, r.head, r.neutral, -pitchFwd * 0.65, -steer * 0.24, -lean * 0.35);

    // Legs straddling the hull seat & footwells cleanly!
    const hipFlex = -0.92 + airLift * 0.22;
    const kneeBend = 1.05 - airLift * 0.28;
    const spread = r.isPassenger ? 0.34 : 0.30;
    applyRigLocalDelta(r.root, r.lUpLeg, r.neutral, hipFlex, 0.12, spread);
    applyRigLocalDelta(r.root, r.rUpLeg, r.neutral, hipFlex, -0.12, -spread);
    applyRigLocalDelta(r.root, r.lLeg, r.neutral, kneeBend, 0, 0);
    applyRigLocalDelta(r.root, r.rLeg, r.neutral, kneeBend, 0, 0);

    if (!r.isPassenger) {
      // Driver arms reach forward & down directly onto the #40 cyan handlebar grips!
      const barShift = steer * 0.14;
      aimBoneInRigSpace(r.root, r.lArm, r.lFore, r.neutral, -0.06, -0.52, 0.85);
      aimBoneInRigSpace(r.root, r.rArm, r.rFore, r.neutral,  0.06, -0.52, 0.85);
      aimBoneInRigSpace(r.root, r.lFore, r.lHand, r.neutral, -0.04 + barShift, -0.18, 0.96);
      aimBoneInRigSpace(r.root, r.rFore, r.rHand, r.neutral,  0.04 + barShift, -0.18, 0.96);
    } else {
      // Tandem passenger arms drop cleanly forward and wrap gently around the driver's waist!
      aimBoneInRigSpace(r.root, r.lArm, r.lFore, r.neutral, -0.04, -0.64, 0.76);
      aimBoneInRigSpace(r.root, r.rArm, r.rFore, r.neutral,  0.04, -0.64, 0.76);
      aimBoneInRigSpace(r.root, r.lFore, r.lHand, r.neutral, -0.44, -0.14, 0.88);
      aimBoneInRigSpace(r.root, r.rFore, r.rHand, r.neutral,  0.44, -0.14, 0.88);
    }
  }

  public syncHeroOutfit(outfit: HeroOutfitId): void {
    if (this.loadedHeroOutfit === outfit) return;
    this.loadedHeroOutfit = outfit;
    const gender: 'male' | 'female' = outfit.startsWith('hero-f') ? 'female' : 'male';
    const want = outfit;
    this.loadPersonRaw(outfit, gender)
      .then(asset => {
        if (this.loadedHeroOutfit !== want) return;
        this.heroMount.clear();
        this.heroRig = this.buildSeatedRiderRig(asset, false);
        this.heroMount.add(this.heroRig.root);
      })
      .catch(() => {});
  }

  public setPassenger(castId: string | null): void {
    this.passengerId = castId;
    this.syncPassengerMesh();
  }

  public getPassenger(): string | null {
    return this.passengerId;
  }

  private syncPassengerMesh(): void {
    const key = this.passengerId || 'solo';
    if (this.loadedPassengerKey === key) return;
    this.loadedPassengerKey = key;
    this.passengerMount.clear();
    this.passengerRig = null;
    if (!this.passengerId) return;
    const preset = CRUISE_PASSENGERS.find(p => p.id === this.passengerId);
    const cast = this.bridge.getCast(this.passengerId);
    const model3d = preset?.model3d || cast?.model3d;
    const gender = preset?.gender || cast?.gender || 'female';
    const height = preset?.height ?? cast?.height;
    if (!model3d) return;
    const want = key;
    this.loadPersonRaw(model3d, gender, height)
      .then(asset => {
        if (this.loadedPassengerKey !== want) return;
        this.passengerMount.clear();
        this.passengerRig = this.buildSeatedRiderRig(asset, true);
        this.passengerMount.add(this.passengerRig.root);
      })
      .catch(() => {});
  }

  private buildBayLandmarksAndRamps(): void {
    const loadProp = (url: string, targetSpan: number): Promise<THREE.Group> =>
      this.loader.loadAsync(url).then(gl => {
        const m = gl.scene;
        this.prepMaterials(m, 0.62);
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

    // 1. Glowing floating Dock Rings + vertical light beacons at all 4 Biscayne Bay Landings!
    for (const def of BAY_DOCKS) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.5, 6.2, 36),
        new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(def.dockX, 0.25, def.dockZ);
      this.scene.add(ring);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 1.8, 34, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: def.color,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      beacon.position.set(def.dockX, 17, def.dockZ);
      this.scene.add(beacon);
      this.dockRings.push({ def, ring, beacon });
    }

    // 1b. Private Home Waterfront Canal Slip & Bay 7 Glass Loft Building at (-136, -16)!
    {
      const homeLandmark = new THREE.Group();
      homeLandmark.position.set(-136, 0, -16);
      homeLandmark.rotation.y = 1.45;
      const bulkhead = new THREE.Mesh(
        new THREE.BoxGeometry(24, 1.8, 18),
        new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 })
      );
      bulkhead.position.set(0, 0.5, -2);
      homeLandmark.add(bulkhead);

      const timberSlip = new THREE.Mesh(
        new THREE.BoxGeometry(7.5, 0.35, 11),
        new THREE.MeshStandardMaterial({ color: '#8f6949', roughness: 0.75 })
      );
      timberSlip.position.set(0, 0.25, 10.5);
      homeLandmark.add(timberSlip);

      const loftBody = new THREE.Mesh(
        new THREE.BoxGeometry(15, 7.6, 11),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.35 })
      );
      loftBody.position.set(0, 4.9, -2.5);
      homeLandmark.add(loftBody);

      const glassWall = new THREE.Mesh(
        new THREE.PlaneGeometry(13.2, 5.2),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15, metalness: 0.75, emissive: '#ff5286', emissiveIntensity: 0.18 })
      );
      glassWall.position.set(0, 4.8, 3.05);
      homeLandmark.add(glassWall);

      const trimNeon = new THREE.Mesh(
        new THREE.BoxGeometry(15.2, 0.28, 11.2),
        new THREE.MeshBasicMaterial({ color: '#ff5286' })
      );
      trimNeon.position.set(0, 8.75, -2.5);
      homeLandmark.add(trimNeon);

      const terraceRail = new THREE.Mesh(
        new THREE.BoxGeometry(15.2, 0.22, 4.4),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.6 })
      );
      terraceRail.position.set(0, 1.5, 4.8);
      homeLandmark.add(terraceRail);
      this.scene.add(homeLandmark);
    }

    // 2. Real 3D Haulover Sandbar Island & 115ft Gold Coast Superyacht at (0, -140)!
    const sandIsland = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 34, 0.65, 28),
      new THREE.MeshStandardMaterial({ color: '#f2e4c6', roughness: 0.92 })
    );
    sandIsland.position.set(0, -0.05, -144);
    this.scene.add(sandIsland);
    this.loader.loadAsync('/models/sandbar/party-yacht/model.json')
      .then(gl => {
        const m = gl.scene;
        this.prepMaterials(m, 0.72);
        m.position.set(0, 0, -158);
        m.rotation.y = Math.PI;
        this.scene.add(m);
      })
      .catch(() => {});
    loadProp('/models/sandbar/tiki-bar-boat/model.json', 8.5)
      .then(w => {
        w.position.set(16, -0.25, -138);
        this.scene.add(w);
        this.bobbers.push({ obj: w, baseY: -0.25, amp: 0.12, freq: 1.0, phase: 0.8 });
      })
      .catch(() => {});
    loadProp('/models/sandbar/floating-cabana/model.json', 7.5)
      .then(w => {
        w.position.set(-16, -0.25, -138);
        this.scene.add(w);
        this.bobbers.push({ obj: w, baseY: -0.25, amp: 0.12, freq: 0.95, phase: 2.0 });
      })
      .catch(() => {});

    // 3. Real 3D Stiltsville Stilt-House Village at (128, 12)!
    this.loader.loadAsync('/models/stiltsville/stilt-house/model.json')
      .then(gl => {
        const m = gl.scene;
        this.prepMaterials(m, 0.65);
        m.position.set(130, 0, 12);
        m.rotation.y = Math.PI / 2; // Front launch dock, stairs & saloon doors face West (-X) toward incoming riders!
        this.scene.add(m);
        for (const nb of [
          { x: 146, z: -20, ry: 1.25, sc: 0.92 },
          { x: 144, z: 42, ry: 1.92, sc: 0.88 },
        ]) {
          const cl = m.clone(true);
          cl.position.set(nb.x, 0, nb.z);
          cl.rotation.y = nb.ry;
          cl.scale.setScalar(nb.sc);
          this.scene.add(cl);
        }
      })
      .catch(() => {});

    // 4. Real 3D The Basin Marina & Miami Skyline at (-115, 110)!
    const basinPier = new THREE.Mesh(
      new THREE.BoxGeometry(36, 1.2, 34),
      new THREE.MeshStandardMaterial({ color: '#8f7256', roughness: 0.8 })
    );
    basinPier.position.set(-116, 0.45, 112);
    this.scene.add(basinPier);
    for (const [name, x, z, ry, sc] of [
      ['marina-arch', -112, 108, 0.78, 1.0],
      ['pit-bay', -124, 120, 0.78, 1.0],
      ['velvet-bar', -122, 102, 0.78, 1.0],
      ['miami-skyline', -175, 160, 0.75, 1.2],
      ['miami-skyline', -160, -210, Math.PI - 0.15, 1.1],
      ['miami-skyline', 110, -230, Math.PI + 0.18, 1.0],
    ] as const) {
      this.loader.loadAsync(`/models/hub/${name}/model.json`)
        .then(gl => {
          const m = gl.scene;
          this.prepMaterials(m, 0.55);
          m.position.set(x, 0, z);
          m.rotation.y = ry;
          m.scale.setScalar(sc);
          this.scene.add(m);
        })
        .catch(() => {});
    }

    // Anchored bay yachts scattered around Biscayne Bay for cinematic scale!
    this.loader.loadAsync('/models/hub/marina-yacht/model.json')
      .then(gl => {
        const src = gl.scene;
        this.prepMaterials(src, 0.65);
        for (const y of [
          { x: -34, z: -128, ry: 0.4, sc: 1.1, ph: 0.4 },
          { x: 36, z: -132, ry: -0.5, sc: 1.15, ph: 1.7 },
          { x: -64, z: 32, ry: 2.1, sc: 1.0, ph: 2.9 },
          { x: 64, z: 76, ry: -1.2, sc: 1.05, ph: 4.1 },
        ]) {
          const cl = src.clone(true);
          cl.position.set(y.x, -0.22, y.z);
          cl.rotation.y = y.ry;
          cl.scale.setScalar(y.sc);
          this.scene.add(cl);
          this.bobbers.push({ obj: cl, baseY: -0.22, amp: 0.14, freq: 0.85, phase: y.ph });
        }
      })
      .catch(() => {});

    // 5. Three Tripo3D Ultra-8K Floating Freestyle Wave-Jump Ramps with glowing gold entry buoys!
    loadProp('/models/stiltsville/wave-ramp/model.json', 8.8)
      .then(src => {
        // Native high kicker lip points along local -X, so rotY = r.yaw + PI/2 aims kicker cleanly along r.yaw!
        for (let i = 0; i < BAY_RAMPS.length; i++) {
          const r = BAY_RAMPS[i];
          const cl = src.clone(true);
          cl.position.set(r.x, -0.22, r.z);
          cl.rotation.y = r.yaw + Math.PI / 2;
          this.scene.add(cl);
          this.bobbers.push({ obj: cl, baseY: -0.22, amp: 0.08, freq: 1.15, phase: i * 1.8 });
        }
      })
      .catch(() => {});

    // Glowing floating gold launch rings marking each Big-Air Ramp cleanly from across the bay!
    for (const r of BAY_RAMPS) {
      const cMat = new THREE.MeshBasicMaterial({ color: '#ffc62a', transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
      this.rampChevronMats.push(cMat);
      const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.2, 24), cMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(r.x, 0.24, r.z);
      this.scene.add(ring);
    }
  }

  public applySlotAtmosphere(slot: SlotId): void {
    const pal = CRUISE_PALETTES[slot] || CRUISE_PALETTES.a;
    this.fog.color.set(pal.hor);
    this.fog.density = pal.fog;

    this.sunLight.position.set(pal.sun[0] * 60, pal.sun[1] * 60, pal.sun[2] * 60);
    this.sunLight.color.set(pal.sunCol || '#fff8ea');
    this.sunLight.intensity = (pal.sunI ?? 0.9) * 1.95;
    this.hemiLight.color.set(pal.ambientTint);
    this.hemiLight.groundColor.set(characterGroundBounceHex(slot));
    this.hemiLight.intensity = (pal.hemiI ?? 0.9) * 1.18;
    this.rimLight.position.set(-pal.sun[0] * 40, 22, -pal.sun[2] * 40);
    this.rimLight.color.set(slot === 'n' ? '#46e2ff' : slot === 'e' ? '#ff8498' : '#b4e4ff');
    this.rimLight.intensity = slot === 'n' ? 1.12 : 0.42;

    if (this.skyMat) {
      this.skyMat.uniforms.uTop.value.set(pal.skyTop);
      this.skyMat.uniforms.uBot.value.set(pal.skyBot);
      this.skyMat.uniforms.uSunDir.value.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
      this.skyMat.uniforms.uSunCol.value.set(pal.sunCol || '#fff8ea');
      this.skyMat.uniforms.uNight.value = slot === 'n' ? 1.0 : slot === 'e' ? 0.35 : 0.0;
    }
    if (this.waterMat) {
      this.waterMat.uniforms.uDeep.value.set(pal.deep);
      this.waterMat.uniforms.uShal.value.set(pal.shal);
      this.waterMat.uniforms.uZen.value.set(pal.zen);
      this.waterMat.uniforms.uHor.value.set(pal.hor);
      this.waterMat.uniforms.uSun.value.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
      this.waterMat.uniforms.uSunCol.value.set(pal.sunCol || '#fff8ea');
      this.waterMat.uniforms.uFogCol.value.set(pal.hor);
      this.waterMat.uniforms.uFogD.value = pal.fog;
      this.waterMat.uniforms.uGlow.value = pal.glow;
    }
    if (this.envTex) this.envTex.dispose();
    this.envTex = buildCoastalEnv(this.renderer, pal);
    this.scene.environment = this.envTex;
  }

  public enterFrom(loc: WorldLocationId, heroOutfit: HeroOutfitId, slot: SlotId): void {
    this.ensureBuilt();
    this.applySlotAtmosphere(slot);
    this.syncHeroOutfit(heroOutfit);
    this.syncPassengerMesh();
    this.originDockId = loc;

    const dock = BAY_DOCKS.find(d => d.id === loc) || BAY_DOCKS[0];
    // Spawn just outside the dock ring pointing out toward open Biscayne Bay!
    const fx = Math.sin(dock.launchYaw);
    const fz = Math.cos(dock.launchYaw);
    this.skiX = dock.dockX + fx * 18;
    this.skiZ = dock.dockZ + fz * 18;
    this.skiY = 0;
    this.skiYaw = dock.launchYaw;
    this.speed = 14;
    this.velX = fx * 14;
    this.velZ = fz * 14;
    this.vy = 0;
    this.inAir = false;
    this.peakAirY = 0;
    this.landingKick = 0;
    this.roll = 0;
    this.pitch = 0;
    this.boostFuel = 1.0;
    this.distanceTraveled = 0;

    for (let i = 0; i < this.wakePtsL.length; i++) {
      this.wakePtsL[i].set(this.skiX, 0.05, this.skiZ);
      this.wakePtsR[i].set(this.skiX, 0.05, this.skiZ);
    }
    this.snapCamera();
  }

  public isInsideDock(loc: WorldLocationId): boolean {
    const d = BAY_DOCKS.find(k => k.id === loc);
    if (!d) return false;
    return Math.hypot(this.skiX - d.dockX, this.skiZ - d.dockZ) <= d.radius + 2;
  }

  public snapCamera(): void {
    const fx = Math.sin(this.skiYaw);
    const fz = Math.cos(this.skiYaw);
    this.camPos.set(this.skiX - fx * 7.6, Math.max(2.6, this.skiY + 3.0), this.skiZ - fz * 7.6);
    this.camLook.set(this.skiX + fx * 6.5, this.skiY + 1.15, this.skiZ + fz * 6.5);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  public teleportForTest(x: number, z: number, yaw: number, speedMps = 22, airY = 0): void {
    this.skiX = x;
    this.skiZ = z;
    this.skiYaw = yaw;
    this.speed = speedMps;
    this.velX = Math.sin(yaw) * speedMps;
    this.velZ = Math.cos(yaw) * speedMps;
    this.skiY = airY;
    this.inAir = airY > 0.2;
    this.vy = airY > 0.2 ? 4.5 : 0;
    this.peakAirY = airY;
    this.snapCamera();
  }

  public update(
    dt: number,
    steer: number,
    throttle: number,
    brake: number,
    turbo: boolean,
    width: number,
    height: number
  ): CruiseFrameInfo {
    this.clock += dt;
    if (this.waterMat) this.waterMat.uniforms.uT.value = this.clock;
    if (this.wakeMat) this.wakeMat.uniforms.uT.value = this.clock;
    if (this.rampCooldown > 0) this.rampCooldown -= dt;

    // Turbo fuel burn & regen
    const boosting = turbo && this.boostFuel > 0.05 && brake < 0.3;
    if (boosting) this.boostFuel = Math.max(0, this.boostFuel - dt * 0.32);
    else this.boostFuel = Math.min(1, this.boostFuel + dt * 0.16);

    // Liquid water-weighted PWC physics: idle cruise (18.5), carve (23.0), full throttle (26.8), turbo (34.5)
    const targetSpeed = brake > 0.3 ? 3.5 : boosting ? 34.5 : throttle > 0.7 ? 26.8 : throttle > 0.1 ? 23.0 : 18.5;
    const accelRate = brake > 0.3 ? 22 : boosting ? 18 : 11;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * (accelRate / 12));

    const backToCenter = Math.abs(steer) < Math.abs(this.steerSmooth) || steer * this.steerSmooth < 0;
    this.steerSmooth += (steer - this.steerSmooth) * Math.min(1, dt * (backToCenter ? 7.8 : 4.6));
    const turnRate = (this.inAir ? 0.42 : 1.48) * (0.45 + 0.55 * clamp(this.speed / 24, 0.2, 1));
    this.skiYaw -= this.steerSmooth * turnRate * dt;

    let fx = Math.sin(this.skiYaw);
    let fz = Math.cos(this.skiYaw);
    const grip = this.inAir ? 1.2 : brake > 0.3 ? 6.2 : 4.6;
    this.velX += (fx * this.speed - this.velX) * Math.min(1, dt * grip);
    this.velZ += (fz * this.speed - this.velZ) * Math.min(1, dt * grip);
    const prevX = this.skiX;
    const prevZ = this.skiZ;
    this.skiX += this.velX * dt;
    this.skiZ += this.velZ * dt;
    this.distanceTraveled += Math.hypot(this.skiX - prevX, this.skiZ - prevZ);

    // Soft open-bay perimeter turn-back & keep-in around Biscayne Bay center
    let perimeterTurn = false;
    const bayR = Math.hypot(this.skiX, this.skiZ);
    if (bayR > 246) {
      perimeterTurn = true;
      const toCenterYaw = Math.atan2(-this.skiX, -this.skiZ);
      let diff = toCenterYaw - this.skiYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.skiYaw += diff * Math.min(1, dt * 1.4);
      fx = Math.sin(this.skiYaw);
      fz = Math.cos(this.skiYaw);
    }
    if (bayR > 255) {
      const pull = (bayR - 255) / bayR;
      this.skiX -= this.skiX * pull;
      this.skiZ -= this.skiZ * pull;
    }
    if (this.skiX < -121 && this.skiZ > -28 && this.skiZ < -4) {
      this.skiX = -121;
      this.speed *= 0.85;
    }

    // Check Big-Air Wave-Jump Ramps (aligned approach only!)
    const waveY = this.waveHeightAt(this.skiX, this.skiZ);
    if (!this.inAir && this.rampCooldown <= 0 && this.speed > 13) {
      for (const r of BAY_RAMPS) {
        const d = Math.hypot(this.skiX - r.x, this.skiZ - r.z);
        const dot = fx * Math.sin(r.yaw) + fz * Math.cos(r.yaw);
        if (d < 5.6 && dot > 0.35) {
          this.inAir = true;
          this.vy = clamp(8.5 + (this.speed - 13) * 0.36, 9.0, 15.8);
          this.peakAirY = 0;
          this.rampCooldown = 2.4;
          this.spawnSpray(10, 1.45);
          break;
        }
      }
    }

    let stuntBonus: CruiseFrameInfo['stuntBonus'];
    let landedStrength: number | undefined;
    if (this.inAir) {
      this.vy -= 21.5 * dt;
      this.skiY += this.vy * dt;
      if (this.skiY > this.peakAirY) this.peakAirY = this.skiY;
      if (this.skiY <= waveY) {
        this.skiY = waveY;
        this.inAir = false;
        this.vy = 0;
        this.spawnSpray(14, 1.65);
        this.landingKick = clamp(this.peakAirY * 0.22, 0.15, 0.75);
        landedStrength = clamp(this.peakAirY / 4.0, 0.35, 1.0);
        const feet = Math.round(this.peakAirY * 3.28);
        if (feet >= 6) {
          const cash = Math.min(350, 75 + feet * 8);
          stuntBonus = { feet, cash };
        }
      }
    } else {
      this.skiY += (waveY - this.skiY) * Math.min(1, dt * 12);
    }
    this.landingKick *= Math.exp(-dt * 8);

    // Dynamic carve roll & speed/air pitch
    const wantRoll = -this.steerSmooth * (this.inAir ? 0.2 : 0.38) * clamp(this.speed / 22, 0.25, 1.1);
    const wantPitch = this.inAir
      ? clamp(-this.vy * 0.032, -0.34, 0.28)
      : -0.05 - clamp((this.speed - 14) / 28, 0, 0.14) - (boosting ? 0.06 : 0);
    this.roll += (wantRoll - this.roll) * Math.min(1, dt * 7.5);
    this.pitch += (wantPitch - this.pitch) * Math.min(1, dt * 7.5);

    this.skiRoot.position.set(this.skiX, this.skiY, this.skiZ);
    this.skiRoot.rotation.set(this.pitch, this.skiYaw, this.roll, 'YXZ');

    // Pose driver + tandem passenger live with carving lean & air lift!
    const speedFrac = clamp(this.speed / 32, 0, 1);
    const airLift = clamp(this.skiY / 3.5, 0, 1);
    if (this.heroRig) this.poseSeatedRider(this.heroRig, this.steerSmooth, speedFrac, airLift);
    if (this.passengerRig) this.poseSeatedRider(this.passengerRig, this.steerSmooth, speedFrac, airLift);

    // Update wake ribbon every frame (pinching cleanly underwater while airborne so jumps never streak)
    const rx = -fz;
    const rz = fx;
    const wakeW = 0.65 + speedFrac * 0.35;
    for (let i = this.wakePtsL.length - 1; i > 0; i--) {
      this.wakePtsL[i].copy(this.wakePtsL[i - 1]);
      this.wakePtsR[i].copy(this.wakePtsR[i - 1]);
      const spread = 0.075 * dt * 60;
      const cx = (this.wakePtsL[i].x + this.wakePtsR[i].x) * 0.5;
      const cz = (this.wakePtsL[i].z + this.wakePtsR[i].z) * 0.5;
      this.wakePtsL[i].x += (this.wakePtsL[i].x - cx) * spread * 0.04;
      this.wakePtsL[i].z += (this.wakePtsL[i].z - cz) * spread * 0.04;
      this.wakePtsR[i].x += (this.wakePtsR[i].x - cx) * spread * 0.04;
      this.wakePtsR[i].z += (this.wakePtsR[i].z - cz) * spread * 0.04;
    }
    const sternX = this.skiX - fx * 1.65;
    const sternZ = this.skiZ - fz * 1.65;
    if (this.inAir) {
      this.wakePtsL[0].set(sternX, -0.25, sternZ);
      this.wakePtsR[0].set(sternX, -0.25, sternZ);
    } else {
      const wy = Math.max(0.06, waveY + 0.08);
      this.wakePtsL[0].set(sternX - rx * wakeW, wy, sternZ - rz * wakeW);
      this.wakePtsR[0].set(sternX + rx * wakeW, wy, sternZ + rz * wakeW);

      this.sprayTimer -= dt;
      if (this.sprayTimer <= 0 && (Math.abs(this.steerSmooth) > 0.35 || boosting || this.speed > 18)) {
        this.spawnSpray(boosting ? 3 : 2, boosting ? 1.35 : 0.9);
        this.sprayTimer = boosting ? 0.05 : 0.09;
      }
    }
    const posArr = this.wakePosAttr.array as Float32Array;
    for (let i = 0; i < this.wakePtsL.length; i++) {
      const k = i * 6;
      posArr[k] = this.wakePtsL[i].x;
      posArr[k + 1] = this.wakePtsL[i].y;
      posArr[k + 2] = this.wakePtsL[i].z;
      posArr[k + 3] = this.wakePtsR[i].x;
      posArr[k + 4] = this.wakePtsR[i].y;
      posArr[k + 5] = this.wakePtsR[i].z;
    }
    this.wakePosAttr.needsUpdate = true;

    for (const d of this.sprayDrops) {
      if (d.life <= 0) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.life = 0;
        d.mesh.visible = false;
      } else {
        d.vy -= 14 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        const p = d.life / d.maxLife;
        d.mesh.scale.setScalar(0.85 + p * 1.1);
        (d.mesh.material as THREE.MeshBasicMaterial).opacity = 0.72 * (1 - p);
      }
    }

    // Animate bobbing vessels, dock rings & ramp markers
    for (const b of this.bobbers) {
      b.obj.position.y = b.baseY + Math.sin(this.clock * b.freq + b.phase) * b.amp;
      b.obj.rotation.z = Math.sin(this.clock * b.freq * 0.75 + b.phase) * 0.02;
    }
    for (const dr of this.dockRings) {
      dr.ring.scale.setScalar(1 + 0.08 * Math.sin(this.clock * 2.8 + dr.def.x));
    }

    // Center ocean mesh smoothly around player (quantized to grid step to prevent shimmer)
    const step = 920 / 96;
    this.waterMesh.position.x = Math.round(this.skiX / step) * step;
    this.waterMesh.position.z = Math.round(this.skiZ / step) * step;

    // Smooth wake-locked chase camera (zero sideways camera strafe so turns carve naturally through the wake)
    this.camera.aspect = width / Math.max(1, height);
    const wantFov = (width < height ? 56 : 50) + (boosting ? 6 : 0) + airLift * 5;
    this.camera.fov += (wantFov - this.camera.fov) * Math.min(1, dt * 6);
    this.camera.updateProjectionMatrix();

    const camDist = 7.6 + (boosting ? 1.0 : 0) + airLift * 1.3;
    this.tmpPos.set(
      this.skiX - fx * camDist,
      Math.max(2.1, this.skiY + 2.85 + airLift * 0.5 - this.landingKick * 0.45),
      this.skiZ - fz * camDist
    );
    this.tmpLook.set(
      this.skiX + fx * 7.2,
      this.skiY + 1.15 - this.landingKick * 0.15,
      this.skiZ + fz * 7.2
    );
    this.camPos.lerp(this.tmpPos, Math.min(1, dt * 5.2));
    this.camLook.lerp(this.tmpLook, Math.min(1, dt * 8.5));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Check if player cruised into any of the 4 Dock Rings!
    let nearbyDock: BayDockDef | null = null;
    for (const d of BAY_DOCKS) {
      const dist = Math.hypot(this.skiX - d.dockX, this.skiZ - d.dockZ);
      if (dist <= d.radius) {
        nearbyDock = d;
        break;
      }
    }

    return {
      mph: Math.round(this.speed * 2.237),
      speedMps: this.speed,
      boostPct: Math.round(this.boostFuel * 100),
      airFt: this.inAir ? Math.max(0, Math.round(this.skiY * 3.28)) : 0,
      nearbyDock,
      stuntBonus,
      landedStrength,
      perimeterTurn,
    };
  }

  public drawOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, dpr: number): void {
    if (ctx.canvas.hidden) ctx.canvas.hidden = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    this.camera.updateMatrixWorld();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const camPos = this.camera.position;
    const camFwd = _vCur.set(0, 0, -1).applyQuaternion(this.camera.quaternion);

    const placed: Array<{ x: number; y: number; w: number }> = [];
    const drawMarker = (wx: number, wy: number, wz: number, txt: string, accent: string) => {
      // Strictly reject points behind the camera before NDC projection!
      const vx = wx - camPos.x;
      const vy = wy - camPos.y;
      const vz = wz - camPos.z;
      if (vx * camFwd.x + vy * camFwd.y + vz * camFwd.z <= 1.0) return;
      this.proj.set(wx, wy, wz);
      this.proj.project(this.camera);
      if (this.proj.z < -1 || this.proj.z > 1) return;
      const sx = (this.proj.x * 0.5 + 0.5) * width;
      let sy = (-this.proj.y * 0.5 + 0.5) * height;
      if (sx < 38 || sx > width - 38 || sy < 78 || sy > height - 120) return;

      ctx.font = '800 11px Inter, sans-serif';
      const pw = ctx.measureText(txt).width + 18;
      for (let tries = 0; tries < 4; tries++) {
        const hit = placed.find(p => Math.abs(p.x - sx) < (p.w + pw) * 0.5 + 6 && Math.abs(p.y - sy) < 28);
        if (!hit) break;
        sy = Math.max(82, hit.y - 29);
      }
      placed.push({ x: sx, y: sy, w: pw });

      ctx.fillStyle = 'rgba(7, 22, 34, 0.88)';
      ctx.beginPath();
      ctx.roundRect(sx - pw / 2, sy - 12, pw, 24, 12);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f4fcfd';
      ctx.fillText(txt, sx, sy + 0.5);
    };

    // Project all 4 live Biscayne Bay Landings with real distance (lowering label smoothly when pulling in!)
    for (const d of BAY_DOCKS) {
      const distM = Math.round(Math.hypot(d.dockX - this.skiX, d.dockZ - this.skiZ));
      const labelY = Math.min(11.5, Math.max(4.8, distM * 0.16));
      drawMarker(d.dockX, labelY, d.dockZ, `${d.short} · ${distM}m`, d.color);
    }

    // Project nearby Big-Air Wave Ramps within 120m!
    for (const r of BAY_RAMPS) {
      const distM = Math.round(Math.hypot(r.x - this.skiX, r.z - this.skiZ));
      if (distM < 120 && distM > 6) {
        drawMarker(r.x, 4.2, r.z, `▲ BIG AIR RAMP · ${distM}m`, '#ffc62a');
      }
    }

    // Guarantee GPU 2D canvas layer flushes even when zero markers are on screen
    if (placed.length === 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.002)';
      ctx.fillRect(0, 0, 1, 1);
    }
  }

  public dispose(): void {
    this.waterNoiseTex.dispose();
    this.wakeGeo?.dispose();
    this.wakeMat?.dispose();
    this.waterMat?.dispose();
    if (this.envTex) this.envTex.dispose();
  }
}
