// Real 3D watercraft & rigged riders in modern Three.js (0.187) with proper sRGB textures,
// PMREM reflections, SkeletonUtils cloning, exact r3.js BANK/pitch/roll/IK pose, and zero shared-material bleed.
import * as THREE from 'three';
import { factory40 } from './factory40.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { VMAX, clamp, type Ski, type World } from '../race/core.generated.js';
import type { OceanSystem } from './water.ts';

const BANK = 0.6;
const BANK_MAX = 0.6;
const BANK_LIFT = 0.3;
const LEAN_IN = 0.2;
const HIP_IN = 1.6;

const RIG = {
  hip: [-4, 9.9] as const,
  sh: [4.4, 5.1, 2.95] as const,
  neck: [4.95, 6.05] as const,
  hj: [0, -0.35, 1.45] as const,
  ua: 3.2,
  fa: 3.0,
  th: 5.3,
  sn: 4.7,
};

const SPINE3: ReadonlyArray<[number, number]> = [
  [0, 0],
  [1.05, 1.55],
  [2.2, 3.0],
  [3.3, 4.25],
  [4.25, 5.15],
  [4.95, 6.05],
];

const RIG3_BONES = [
  'Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head',
  'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot',
  'RightUpLeg', 'RightLeg', 'RightFoot',
] as const;

const SKI_BASE_DIRS = [
  '/models/ski-blue/',
  '/models/ski-116/',
  '/models/ski-105/',
  '/models/ski-miami/',
];
const BASE_OF_MARK = [0, 1, 1, 2, 2];

interface SkiFrameMetrics {
  seatTop: number;
  barX: number;
  barY: number;
  floorY: number;
  footZ: number;
  gripZ: number;
}

interface NormalizedHullAsset {
  geo: THREE.BufferGeometry;
  baseMap: THREE.Texture | null;
  normalMap: THREE.Texture | null;
  roughnessMap: THREE.Texture | null;
  metrics: SkiFrameMetrics;
  ownPaint: boolean;
}

interface RiderAsset {
  scene: THREE.Object3D;
  k: number;
  hips: THREE.Vector3;
  ua: number;
  fa: number;
  th: number;
  sn: number;
  ownTex: boolean;
  baseImage: CanvasImageSource | null;
  flipY: boolean;
}

interface RiggedInstance {
  root: THREE.Group;
  mesh: THREE.SkinnedMesh;
  bones: Record<string, THREE.Bone>;
  rest: Record<string, THREE.Quaternion>;
  src: RiderAsset;
}

interface SkiVisual {
  ski: Ski;
  root: THREE.Group;
  shadow: THREE.Mesh;
  factory: THREE.Group | null;
  fallbackGroup: THREE.Group;
  hullMesh: THREE.Mesh | null;
  hullKey: string;
  rider: RiggedInstance | null;
  riderSrc: RiderAsset | null;
  backPlate: THREE.Mesh;
  // Anchor coordinates in ski local space
  hx: number;
  hy: number;
  fx: number;
  fy: number;
  fz: number;
  gz: number;
  barPos: THREE.Vector3;
  // Smoothed visual & organic suspension state
  gp: number;
  gr: number;
  gy: number;
  rLean: number;
  rSteer: number;
  rAccel: number;
  rSquat: number;
  rSquatV: number;
  hullSquat: number;
  hullSquatV: number;
  yawSlip: number;
  prevLands: number;
  prevV: number;
  offscreenX: number | null;
}

function readAttrFloats(attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Float32Array {
  const n = attr.count;
  const k = attr.itemSize;
  const out = new Float32Array(n * k);
  for (let i = 0; i < n; i++) {
    out[i * k] = attr.getX(i);
    if (k > 1) out[i * k + 1] = attr.getY(i);
    if (k > 2) out[i * k + 2] = attr.getZ(i);
    if (k > 3) out[i * k + 3] = attr.getW(i);
  }
  return out;
}

function normalizeSkiGeometry(mesh: THREE.Mesh, ownPaint: boolean): NormalizedHullAsset {
  mesh.updateMatrixWorld(true);
  const g = mesh.geometry;
  const posAttr = g.attributes.position as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
  const uvAttr = g.attributes.uv as THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined;
  const pos = readAttrFloats(posAttr);
  const v = new THREE.Vector3();
  const M = mesh.matrixWorld;
  const NM = new THREE.Matrix3().getNormalMatrix(M);
  for (let i = 0; i < pos.length; i += 3) {
    v.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(M);
    pos[i] = v.x;
    pos[i + 1] = v.y;
    pos[i + 2] = v.z;
  }
  let nrm: Float32Array;
  if (g.attributes.normal) {
    nrm = readAttrFloats(g.attributes.normal as THREE.BufferAttribute | THREE.InterleavedBufferAttribute);
    for (let i = 0; i < nrm.length; i += 3) {
      v.set(nrm[i], nrm[i + 1], nrm[i + 2]).applyMatrix3(NM).normalize();
      nrm[i] = v.x;
      nrm[i + 1] = v.y;
      nrm[i + 2] = v.z;
    }
  } else {
    const tmp = new THREE.BufferGeometry();
    tmp.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (g.index) tmp.setIndex(g.index);
    tmp.computeVertexNormals();
    nrm = new Float32Array(tmp.attributes.normal.array as Float32Array);
    tmp.dispose();
  }

  const n = pos.length / 3;
  const mn = [1e9, 1e9, 1e9];
  const mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      const val = pos[i * 3 + k];
      if (val < mn[k]) mn[k] = val;
      if (val > mx[k]) mx[k] = val;
    }
  }
  const ax = mx[0] - mn[0] >= mx[2] - mn[2] ? 0 : 2;
  const az = 2 - ax;
  const len = Math.max(1e-4, mx[ax] - mn[ax]);
  const ca = (mx[ax] + mn[ax]) / 2;
  const cz = (mx[az] + mn[az]) / 2;
  let wa = 0;
  let wb = 0;
  for (let i = 0; i < n; i++) {
    const u = (pos[i * 3 + ax] - mn[ax]) / len;
    const w = Math.abs(pos[i * 3 + az] - cz);
    if (u < 0.08) wa = Math.max(wa, w);
    else if (u > 0.92) wb = Math.max(wb, w);
  }
  const dir = wb < wa ? 1 : -1;
  const sz = ax === 0 ? dir : -dir;
  const P = new Float32Array(n * 3);
  const Q = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    P[i * 3] = ((pos[i * 3 + ax] - ca) / len) * dir;
    P[i * 3 + 1] = (pos[i * 3 + 1] - mn[1]) / len;
    P[i * 3 + 2] = ((pos[i * 3 + az] - cz) / len) * sz;
    Q[i * 3] = nrm[i * 3 + ax] * dir;
    Q[i * 3 + 1] = nrm[i * 3 + 1];
    Q[i * 3 + 2] = nrm[i * 3 + az] * sz;
  }

  const high = (mx[1] - mn[1]) / len;
  const wide = (mx[az] - mn[az]) / len;
  const ys: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = P[i * 3];
    const y = P[i * 3 + 1];
    const z = P[i * 3 + 2];
    if (x > -0.38 && x < -0.02 && Math.abs(z) < wide * 0.12 && Q[i * 3 + 1] > 0.8 && y < high * 0.9) {
      ys.push(y);
    }
  }
  ys.sort((a, b) => a - b);
  const seatTop = ys.length ? ys[Math.floor(ys.length * 0.9)] : high * 0.62;

  let barY = 0;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3];
    if (x > -0.15 && x < 0.3 && P[i * 3 + 1] > barY) barY = P[i * 3 + 1];
  }
  const barXs: number[] = [];
  let gripZ = 0;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3];
    const y = P[i * 3 + 1];
    const z = Math.abs(P[i * 3 + 2]);
    if (x > -0.15 && x < 0.3 && y > barY - 0.06) {
      barXs.push(x);
      if (z > gripZ && z < wide * 0.42) gripZ = z;
    }
  }
  barXs.sort((a, b) => a - b);
  const barX = barXs.length ? barXs[barXs.length >> 1] : 0.08;
  gripZ = clamp(gripZ || wide * 0.23, 0.078, 0.105);

  const flYs: number[] = [];
  const ftZs: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = P[i * 3];
    const y = P[i * 3 + 1];
    const z = Math.abs(P[i * 3 + 2]);
    if (x > barX - 0.2 && x < barX + 0.02 && z > wide * 0.16 && z < wide * 0.4 && Q[i * 3 + 1] > 0.7 && y < seatTop * 0.85) {
      flYs.push(y);
      ftZs.push(z);
    }
  }
  flYs.sort((a, b) => a - b);
  ftZs.sort((a, b) => a - b);
  const floorY = flYs.length ? flYs[flYs.length >> 1] : high * 0.25;
  const footZ = ftZs.length ? ftZs[ftZs.length >> 1] : wide * 0.26;

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  outGeo.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  if (uvAttr) outGeo.setAttribute('uv', new THREE.BufferAttribute(readAttrFloats(uvAttr), 2));
  if (g.index) outGeo.setIndex(g.index.clone());
  outGeo.computeBoundingSphere();

  const mat = mesh.material as THREE.MeshStandardMaterial;
  const baseMap = mat.map ? mat.map : null;
  if (baseMap) baseMap.colorSpace = THREE.SRGBColorSpace;
  return {
    geo: outGeo,
    baseMap,
    normalMap: ownPaint ? mat.normalMap || null : null,
    roughnessMap: ownPaint ? mat.roughnessMap || null : null,
    metrics: { seatTop, barX, barY: barY || high * 0.92, floorY, footZ, gripZ },
    ownPaint,
  };
}

function makePlateTexture(num: number, bg = '#fdfdf8'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 60;
  const x = c.getContext('2d')!;
  x.fillStyle = bg;
  x.beginPath();
  x.roundRect(2, 2, 92, 56, 10);
  x.fill();
  x.fillStyle = '#0b1013';
  x.font = "italic 800 48px 'Barlow Condensed','Arial Narrow',Arial,sans-serif";
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const tw = x.measureText(String(num)).width;
  const k = Math.min(1, 80 / Math.max(1, tw));
  x.save();
  x.translate(48, 32);
  x.scale(k, 1);
  x.fillText(String(num), 0, 0);
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, 'rgba(3,28,38,0.42)');
  g.addColorStop(0.55, 'rgba(3,28,38,0.24)');
  g.addColorStop(1, 'rgba(3,28,38,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function makeTintedRiderTex(img: CanvasImageSource, flipY: boolean, hullHex: string, trimHex: string): THREE.CanvasTexture {
  const N = 512;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0, N, N);
  const im = x.getImageData(0, 0, N, N);
  const p = im.data;
  const to = hexToRgb(hullHex);
  const to2 = hexToRgb(trimHex);
  for (let i = 0; i < p.length; i += 4) {
    const [h, s, l] = rgbToHsl(p[i], p[i + 1], p[i + 2]);
    if (h > 155 && h < 220 && s > 0.35 && l > 0.18 && l < 0.85) {
      const f = Math.min(1.6, l / 0.5);
      p[i] = Math.min(255, to[0] * f);
      p[i + 1] = Math.min(255, to[1] * f);
      p[i + 2] = Math.min(255, to[2] * f);
    } else if ((h <= 32 || h >= 330) && s > 0.4 && l > 0.2 && l < 0.84) {
      const f = Math.min(1.6, l / 0.5);
      p[i] = Math.min(255, to2[0] * f);
      p[i + 1] = Math.min(255, to2[1] * f);
      p[i + 2] = Math.min(255, to2[2] * f);
    }
  }
  x.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = flipY;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFallbackSki(ski: Ski): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ski.hull),
    roughness: 0.24,
    metalness: 0.15,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(ski.trim),
    roughness: 0.42,
    metalness: 0.1,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x172026,
    roughness: 0.65,
    metalness: 0.1,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(ski.sh.L + ski.sh.S, 5.2, ski.sh.B * 1.7), hullMat);
  body.position.set((ski.sh.L - ski.sh.S) * 0.5, 2.2, 0);
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(11, 5.8, ski.sh.B * 1.1), trimMat);
  cowl.position.set(5.5, 6.2, 0);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(13, 3.2, 5.4), darkMat);
  seat.position.set(-4.5, 7.0, 0);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(2.3, 4.4, 4, 8), hullMat);
  torso.position.set(-2.5, 13.5, 0);
  torso.rotation.z = -0.35;
  const head = new THREE.Mesh(new THREE.SphereGeometry(2.1, 10, 8), trimMat);
  head.position.set(0.5, 18.2, 0);
  g.add(body, cowl, seat, torso, head);
  return g;
}

export class SkiFleetRenderer {
  private scene: THREE.Scene;
  private loader = new GLTFLoader();
  private skiGroup = new THREE.Group();
  readonly shadowGroup = new THREE.Group();
  private shadowGeo = new THREE.PlaneGeometry(1, 1);
  private shadowMat: THREE.MeshBasicMaterial;
  private plateGeo = new THREE.PlaneGeometry(1, 1);
  private backRot = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0.647, 0.762, 0),
    new THREE.Vector3(-0.762, 0.647, 0)
  );
  private envMap: THREE.Texture | null = null;
  private maxAniso = 4;

  private hullCache = new Map<number, NormalizedHullAsset>();
  private hullLoading = new Set<number>();
  private heroRider: RiderAsset | null = null;
  private rivalRider: RiderAsset | null = null;
  private riderLoading = new Set<string>();
  private riderTexCache = new Map<string, THREE.CanvasTexture>();

  private visuals: SkiVisual[] = [];
  private skiYMap = new Map<Ski, number>();

  // Scratch vectors/quaternions for zero-GC per-frame IK
  private vY = new THREE.Vector3(0, 1, 0);
  private qP = new THREE.Quaternion();
  private qW = new THREE.Quaternion();
  private qR = new THREE.Quaternion();
  private vC = new THREE.Vector3();
  private vDir = new THREE.Vector3();
  private vTorsoPos = new THREE.Vector3();
  private qTorso = new THREE.Quaternion();
  private qSeg = new THREE.Quaternion();
  private qTwist = new THREE.Quaternion();
  private qHead = new THREE.Quaternion();
  private qBackRot = new THREE.Quaternion();
  private eTmp = new THREE.Euler();
  private mInv = new THREE.Matrix4();
  private vHip = new THREE.Vector3();
  private vS = new THREE.Vector3();
  private vH = new THREE.Vector3();
  private vJ = new THREE.Vector3();
  private vA = new THREE.Vector3();
  private vMid = new THREE.Vector3();
  private vSub = new THREE.Vector3();

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    this.qBackRot.setFromRotationMatrix(this.backRot);
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: makeShadowTexture(),
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    this.scene.add(this.skiGroup, this.shadowGroup);
    this.preloadAssets();
  }

  public setEnv(env: THREE.Texture | null): void {
    this.envMap = env;
    for (const v of this.visuals) {
      if (v.hullMesh) {
        const m = v.hullMesh.material as THREE.MeshStandardMaterial;
        m.envMap = env;
        m.needsUpdate = true;
      }
      if (v.rider) {
        const m = v.rider.mesh.material as THREE.MeshStandardMaterial;
        m.envMap = env;
        m.needsUpdate = true;
      }
    }
  }

  private preloadAssets(): void {
    // Load Miami ski (idx 3) first so Dustin's player ski pops in fast!
    this.loadHull(3);
    this.loadHull(0);
    this.loadHull(1);
    this.loadHull(2);
    this.loadRider('/models/hero-race/', true);
    this.loadRider('/models/rider-fly/', false);
  }

  private loadGltf(dir: string): Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTF> {
    return this.loader.loadAsync(dir + 'model.json');
  }

  private loadHull(bi: number): void {
    if (this.hullCache.has(bi) || this.hullLoading.has(bi)) return;
    this.hullLoading.add(bi);
    this.loadGltf(SKI_BASE_DIRS[bi])
      .then(gl => {
        let mesh: THREE.Mesh | null = null;
        gl.scene.updateMatrixWorld(true);
        gl.scene.traverse(o => {
          if ((o as THREE.Mesh).isMesh && !mesh) mesh = o as THREE.Mesh;
        });
        if (!mesh) return;
        const asset = normalizeSkiGeometry(mesh, bi === 3);
        if (asset.baseMap) asset.baseMap.anisotropy = this.maxAniso;
        this.hullCache.set(bi, asset);
        this.attachAvailableModels();
      })
      .catch(() => {
        this.hullLoading.delete(bi);
      });
  }

  private loadRider(dir: string, isHero: boolean): void {
    if (this.riderLoading.has(dir)) return;
    this.riderLoading.add(dir);
    this.loadGltf(dir)
      .then(gl => {
        let sm: THREE.SkinnedMesh | null = null;
        gl.scene.traverse(o => {
          if ((o as THREE.SkinnedMesh).isSkinnedMesh && !sm) sm = o as THREE.SkinnedMesh;
        });
        if (!sm) return;
        const mesh = sm as THREE.SkinnedMesh;
        gl.scene.updateMatrixWorld(true);
        const W: Record<string, THREE.Vector3> = {};
        gl.scene.traverse(o => {
          if ((o as THREE.Bone).isBone) W[o.name] = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
        });
        if (RIG3_BONES.some(n => !W[n])) return;
        const dist = (a: string, b: string) => W[a].distanceTo(W[b]);
        const leg = dist('LeftUpLeg', 'LeftLeg') + dist('LeftLeg', 'LeftFoot');
        const k = (RIG.th + RIG.sn) / Math.max(0.01, leg);
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        const asset: RiderAsset = {
          scene: gl.scene,
          k,
          hips: W.Hips.clone(),
          ua: dist('LeftArm', 'LeftForeArm') * k,
          fa: dist('LeftForeArm', 'LeftHand') * k,
          th: dist('LeftUpLeg', 'LeftLeg') * k,
          sn: dist('LeftLeg', 'LeftFoot') * k,
          ownTex: isHero,
          baseImage: (mat.map?.image as CanvasImageSource | undefined) ?? null,
          flipY: mat.map ? mat.map.flipY : false,
        };
        if (isHero) this.heroRider = asset;
        else this.rivalRider = asset;
        this.attachAvailableModels();
      })
      .catch(() => {
        this.riderLoading.delete(dir);
      });
  }

  public syncFleet(wd: World, apex = false): void {
    this.clearFleet();
    for (const s of wd.skis) {
      const root = new THREE.Group();
      const fallbackGroup = makeFallbackSki(s);
      root.add(fallbackGroup);

      const plateMat = new THREE.MeshBasicMaterial({ map: makePlateTexture(s.num), side: THREE.DoubleSide });
      const backPlate = new THREE.Mesh(this.plateGeo, plateMat);
      backPlate.scale.set(3.5, 2.5, 1);
      backPlate.visible = !s.blank;
      root.add(backPlate);

      const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
      shadow.renderOrder = -3;
      shadow.scale.set(s.sh.L + s.sh.S + 8, s.sh.B * 2 + 6, 1);
      this.shadowGroup.add(shadow);
      this.skiGroup.add(root);

      const barY = 5.1 + (s.sh.mark === 4 ? 0.9 : s.sh.mark === 3 ? 0.5 : 0.2) + 5.6 + 1.25;
      this.visuals.push({
        ski: s,
        root,
        shadow,
        factory: null,
        fallbackGroup,
        hullMesh: null,
        hullKey: '',
        rider: null,
        riderSrc: null,
        backPlate,
        hx: RIG.hip[0],
        hy: RIG.hip[1],
        fx: -0.6,
        fy: 6.3,
        fz: s.sh.B * 0.5,
        gz: 4.15,
        barPos: new THREE.Vector3(3.1, barY, 0),
        gp: 0,
        gr: 0,
        gy: 0,
        rLean: 0,
        rSteer: 0,
        rAccel: 0,
        rSquat: 0,
        rSquatV: 0,
        hullSquat: 0,
        hullSquatV: 0,
        yawSlip: 0,
        prevLands: s.lands || 0,
        prevV: s.v || 0,
        offscreenX: null,
      });
      if (apex) {
        const v = this.visuals[this.visuals.length - 1];
        const {root: body, F} = factory40(s, this.maxAniso);
        const len = s.sh.L + s.sh.S, cx = (s.sh.L - s.sh.S) / 2;
        body.scale.setScalar(len);
        body.position.set(cx, -1.2, 0);
        root.add(body);
        v.factory = body;
        // Keep the temporary rider visible until the animated rig arrives.
        fallbackGroup.children.slice(0, 3).forEach(part => part.visible = false);
        v.hx = cx + len * (F.barX - .19);
        v.hy = body.position.y + len * F.seatTop + 1.08;
        v.fx = cx + len * (F.barX - .14);
        v.fy = body.position.y + len * F.floorY + 1.6;
        v.fz = clamp(len * F.footZ, 2.45, 5.8);
        v.gz = clamp(len * F.gripZ, 2.45, 5.9);
        v.barPos.set(cx + len * F.barX, body.position.y + len * F.barY - 1, 0);
      }
    }
    this.attachAvailableModels();
  }

  private attachAvailableModels(): void {
    for (const vis of this.visuals) {
      const s = vis.ski;
      const bi = s.me || s.base === 'models/ski-miami/' ? 3 : BASE_OF_MARK[s.sh.mark] ?? 0;
      const hullAsset = this.hullCache.get(bi);
      if (hullAsset && !vis.hullMesh && !vis.factory) {
        const len = s.sh.L + s.sh.S;
        const cx = (s.sh.L - s.sh.S) * 0.5;
        const y0 = -1.2;
        // Distinct per-racer material instance (never repaints rivals!)
        const mat = new THREE.MeshStandardMaterial({
          map: hullAsset.baseMap,
          color: hullAsset.ownPaint ? new THREE.Color(0xffffff) : new THREE.Color(s.hull).lerp(new THREE.Color(0xffffff), 0.34),
          normalMap: hullAsset.normalMap,
          roughnessMap: hullAsset.roughnessMap,
          roughness: hullAsset.roughnessMap ? 1.0 : 0.22,
          metalness: 0.14,
          envMap: this.envMap,
          envMapIntensity: 0.95,
          side: THREE.DoubleSide,
        });
        const m = new THREE.Mesh(hullAsset.geo, mat);
        m.scale.setScalar(len);
        m.position.set(cx, y0, 0);
        vis.root.add(m);
        vis.hullMesh = m;
        vis.hullKey = `${bi}:${s.ri}`;
        vis.fallbackGroup.visible = false;

        const F = hullAsset.metrics;
        const X = (x: number) => cx + x * len;
        const Y = (y: number) => y0 + y * len;
        vis.hx = X(F.barX - 0.185);
        vis.hy = Y(F.seatTop) + 1.4;
        vis.fx = X(F.barX - 0.095);
        vis.fy = Y(F.floorY) + 1.6;
        vis.fz = F.footZ * len;
        vis.gz = F.gripZ * len;
        vis.barPos.set(X(F.barX), Y(F.barY) - 1.0, 0);
      }

      const wantSrc = s.me ? (this.heroRider || this.rivalRider) : this.rivalRider;
      if (wantSrc && vis.riderSrc !== wantSrc) {
        if (vis.rider) {
          vis.root.remove(vis.rider.root);
          (vis.rider.mesh.material as THREE.Material).dispose();
          vis.rider = null;
        }
        const clone = SkeletonUtils.clone(wantSrc.scene);
        const root = new THREE.Group();
        root.add(clone);
        root.rotation.y = Math.PI / 2;
        root.scale.setScalar(wantSrc.k);
        const bones: Record<string, THREE.Bone> = {};
        let sm: THREE.SkinnedMesh | null = null;
        clone.traverse(o => {
          if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
          if ((o as THREE.SkinnedMesh).isSkinnedMesh && !sm) sm = o as THREE.SkinnedMesh;
        });
        if (sm) {
          const mesh = sm as THREE.SkinnedMesh;
          mesh.frustumCulled = false;
          const origMat = mesh.material as THREE.MeshStandardMaterial;
          const mat = origMat.clone();
          if (!wantSrc.ownTex && wantSrc.baseImage) {
            const key = `${s.hull}|${s.trim}`;
            let tex = this.riderTexCache.get(key);
            if (!tex) {
              tex = makeTintedRiderTex(wantSrc.baseImage, wantSrc.flipY, s.hull, s.trim);
              this.riderTexCache.set(key, tex);
            }
            mat.map = tex;
          } else if (mat.map) {
            mat.map.colorSpace = THREE.SRGBColorSpace;
          }
          mat.envMap = this.envMap;
          mat.envMapIntensity = 0.62;
          mat.roughness = 0.58;
          mat.metalness = 0.06;
          mat.needsUpdate = true;
          mesh.material = mat;

          const rest: Record<string, THREE.Quaternion> = {};
          for (const k in bones) rest[k] = bones[k].quaternion.clone();
          vis.root.add(root);
          vis.rider = { root, mesh, bones, rest, src: wantSrc };
          vis.riderSrc = wantSrc;
          if (vis.hullMesh || vis.factory) vis.fallbackGroup.visible = false;
        }
      }
    }
  }

  private aimBone(b: THREE.Bone, dirSki: THREE.Vector3, stop: THREE.Object3D): void {
    this.qP.identity();
    for (let o = b.parent; o && o !== stop; o = o.parent) {
      this.qP.premultiply(o.quaternion);
    }
    this.qW.copy(this.qP).multiply(b.quaternion);
    this.vC.set(0, 1, 0).applyQuaternion(this.qW);
    this.vDir.copy(dirSki).normalize();
    this.qR.setFromUnitVectors(this.vC, this.vDir);
    this.qW.premultiply(this.qR);
    b.quaternion.copy(this.qP.invert()).multiply(this.qW);
  }

  private solveKnee(
    a: THREE.Vector3,
    b: THREE.Vector3,
    l1: number,
    l2: number,
    px: number,
    py: number,
    pz: number,
    out: THREE.Vector3
  ): THREE.Vector3 {
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let dz = b.z - a.z;
    const d = Math.hypot(dx, dy, dz) || 1e-6;
    const m = Math.min(d, l1 + l2 - 0.02);
    dx /= d;
    dy /= d;
    dz /= d;
    const al = (l1 * l1 - l2 * l2 + m * m) / (2 * m);
    const h = Math.sqrt(Math.max(0, l1 * l1 - al * al));
    const k = px * dx + py * dy + pz * dz;
    px -= k * dx;
    py -= k * dy;
    pz -= k * dz;
    const pl = Math.hypot(px, py, pz) || 1;
    return out.set(a.x + dx * al + (px / pl) * h, a.y + dy * al + (py / pl) * h, a.z + dz * al + (pz / pl) * h);
  }

  private poseRiggedRider(vis: SkiVisual, s: Ski, sq: number, clock: number): void {
    const K = vis.rider;
    if (!K) return;
    const B = K.bones;
    const src = K.src;
    for (const n in B) B[n].quaternion.copy(K.rest[n]);

    const st = vis.gy;
    const lean = vis.rLean;
    const steer = vis.rSteer;
    const ch = s.cheer && s.cheer > 0 ? Math.min(1, s.cheer * 2, (4 - s.cheer) * 3) : 0;

    // Alive micro-motion: breathing & subtle grid poise at low speed, athletic knee-pump on chop
    const idleAmt = 1 - 0.75 * sq;
    const breath = Math.sin(clock * 2.4 + s.seed);
    const idleSway = Math.sin(clock * 1.55 + s.seed * 1.9) * idleAmt;
    const idleGlance = Math.sin(clock * 0.95 + s.seed * 2.3) * 0.15 * idleAmt;
    const chopPump = Math.sin(clock * 13.0 + s.seed * 3.1) * s.rough * sq;
    const squat = vis.rSquat;

    const hipX = vis.hx + 0.95 * st + 0.65 * ch + Math.max(0, vis.rAccel) * 0.55 - s.brk * 0.85 + Math.min(0, squat) * 0.55;
    const hipY = vis.hy + 1.65 * st + squat * 1.55 + 0.38 * chopPump + 0.14 * breath * idleAmt + 1.85 * ch;
    const hipZ = lean * HIP_IN + idleSway * 0.32;
    this.vTorsoPos.set(hipX, hipY, hipZ);

    const baseLean = lean * LEAN_IN * (1 - ch) + idleSway * 0.04;
    const basePitch =
      0.11 * st -
      0.15 * sq -
      Math.max(0, vis.rAccel) * 0.11 +
      s.brk * 0.18 +
      Math.min(0, squat) * 0.22 +
      0.032 * breath +
      0.42 * ch;
    const totalTwist = (-steer * 0.28 - lean * 0.11 + idleSway * 0.05) * (1 - ch);

    this.eTmp.set(baseLean, totalTwist * 0.5, basePitch, 'XYZ');
    this.qTorso.setFromEuler(this.eTmp);

    // Position rider hips on seat
    this.vHip.set(0, -0.35, 0).applyQuaternion(this.qTorso).add(this.vTorsoPos);
    K.root.position.copy(src.hips).multiplyScalar(src.k).applyAxisAngle(this.vY, Math.PI / 2).negate().add(this.vHip);

    // Position back race plate on rider's vest (zero GC)
    vis.backPlate.position.set(1.95 - 2.2 * 0.762 - 0.6, 2.65 + 2.2 * 0.647, 0).applyQuaternion(this.qTorso).add(this.vTorsoPos);
    vis.backPlate.quaternion.copy(this.qTorso).multiply(this.qBackRot);

    // Progressive athletic spine S-curve + genuine axial shoulder counter-twist
    const spNames = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck'];
    const twistPerBone = totalTwist / spNames.length;
    for (let i = 0; i < spNames.length; i++) {
      const frac = (i + 1) / spNames.length;
      const segLean = lean * (LEAN_IN * (0.85 + 0.55 * Math.sin(frac * Math.PI))) * (1 - ch) + idleSway * 0.045 * frac;
      const segPitch = basePitch * (0.62 + 0.58 * frac) + 0.025 * breath * frac;
      this.eTmp.set(segLean, 0, segPitch, 'XYZ');
      this.qSeg.setFromEuler(this.eTmp);
      this.vDir
        .set(SPINE3[i + 1][0] - SPINE3[i][0], SPINE3[i + 1][1] - SPINE3[i][1], 0)
        .applyQuaternion(this.qSeg);
      this.aimBone(B[spNames[i]], this.vDir, vis.root);
      this.qTwist.setFromAxisAngle(this.vY, twistPerBone);
      B[spNames[i]].quaternion.multiply(this.qTwist);
    }

    // Horizon-stabilized head + real axial yaw sighting into the turn apex
    this.eTmp.set(-lean * 0.34, 0, 0.05 - 0.06 * st + 0.04 * sq + 0.02 * breath, 'XYZ');
    this.qHead.setFromEuler(this.eTmp);
    this.vDir.set(0, 1, 0).applyQuaternion(this.qHead).applyQuaternion(this.qTorso);
    this.aimBone(B.Head, this.vDir, vis.root);
    const headYaw = (-steer * 0.44 - lean * 0.24) * (1 - ch) + idleGlance;
    this.qTwist.setFromAxisAngle(this.vY, headYaw);
    B.Head.quaternion.multiply(this.qTwist);

    // 2-bone IK arms (hands locked onto actively rotating handlebars!) & suspension-flexing legs
    vis.root.updateMatrixWorld(true);
    this.mInv.copy(vis.root.matrixWorld).invert();
    const boneAt = (name: string, out: THREE.Vector3) =>
      out.setFromMatrixPosition(B[name].matrixWorld).applyMatrix4(this.mInv);

    const barYaw = vis.hullMesh || vis.factory ? 0 : -steer * 0.42;
    const sinBar = Math.sin(barYaw);
    const cosBar = Math.cos(barYaw);

    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1;
      const side = i ? 'Right' : 'Left';
      boneAt(side + 'Arm', this.vS);
      const gx = vis.barPos.x + sinBar * sd * vis.gz;
      const gy = vis.barPos.y + 0.3 - sd * lean * 0.14;
      const gz = cosBar * sd * vis.gz;
      if (i && ch > 0) {
        const up = 4.6 + Math.sin(clock * 11) * 0.9;
        this.vH.set(
          this.vS.x + (gx - this.vS.x) * (1 - ch) + 0.8 * ch,
          this.vS.y + (gy - this.vS.y) * (1 - ch) + up * ch,
          this.vS.z + (gz - this.vS.z) * (1 - ch) + 0.7 * ch
        );
      } else {
        this.vH.set(gx, gy, gz);
      }
      this.solveKnee(
        this.vS,
        this.vH,
        src.ua,
        src.fa,
        -0.25,
        0.4,
        sd * 0.9,
        this.vMid
      );
      this.aimBone(B[side + 'Arm'], this.vSub.copy(this.vMid).sub(this.vS), vis.root);
      this.aimBone(B[side + 'ForeArm'], this.vSub.copy(this.vH).sub(this.vMid), vis.root);

      boneAt(side + 'UpLeg', this.vJ);
      this.vA.set(vis.fx, vis.fy, sd * vis.fz);
      this.solveKnee(
        this.vJ,
        this.vA,
        src.th,
        src.sn,
        0.8,
        0.55,
        sd * 0.3,
        this.vMid
      );
      this.aimBone(B[side + 'UpLeg'], this.vSub.copy(this.vMid).sub(this.vJ), vis.root);
      this.aimBone(B[side + 'Leg'], this.vSub.copy(this.vA).sub(this.vMid), vis.root);
    }
  }

  public update(
    wd: World,
    ocean: OceanSystem,
    clock: number,
    dt: number,
    camX: number,
    camZ: number,
    camFx: number,
    camFz: number,
    isHelmet: boolean,
    isSetup: boolean,
    filmHeight?: number
  ): { skiYs: Map<Ski, number>; offscreen: Array<{ ski: Ski; sideX: number }> } {
    const offscreen: Array<{ ski: Ski; sideX: number }> = [];
    this.skiYMap.clear();
    const stepDt = dt > 0 ? Math.min(0.05, dt) : 0;

    const film = filmHeight != null;
    for (const [i, vis] of this.visuals.entries()) {
      const s = film ? wd.skis[i] : vis.ski;
      const c = Math.cos(s.h);
      const sn = Math.sin(s.h);
      const sq = Math.min(1, s.v / VMAX);

      // Clean, natural rider kinematics aligned directly with core.js s.lean & s.steer
      if (stepDt > 0) {
        const accelRaw = clamp((s.v - vis.prevV) / stepDt / 260, -1, 1);
        vis.prevV = s.v;
        vis.rAccel += (accelRaw - vis.rAccel) * Math.min(1, stepDt * 6.5);
        vis.rSteer += (s.steer - vis.rSteer) * Math.min(1, stepDt * 10);
        vis.rLean += (clamp(s.lean, -1, 1) - vis.rLean) * Math.min(1, stepDt * 9);
        vis.hullSquat = 0;
        vis.hullSquatV = 0;
        vis.rSquat = 0;
        vis.rSquatV = 0;
        vis.yawSlip = 0;
      }

      const hf = ocean.waterY(wd, s.x + c * 13, s.y + sn * 13, camX, camZ, clock);
      const hb = ocean.waterY(wd, s.x - c * 13, s.y - sn * 13, camX, camZ, clock);
      const hr = ocean.waterY(wd, s.x - sn * 8, s.y + c * 8, camX, camZ, clock);
      const hl = ocean.waterY(wd, s.x + sn * 8, s.y - c * 8, camX, camZ, clock);

      const hop = s.air > 0 ? Math.max(0, s.z - s.hw) : 0;
      const up = (2.2 * hop) / (1 + hop / 30);

      // Authentic Plate One r3.js hull pitch, carve bank & water-riding height
      let pt = Math.atan2(hf - hb, 26) * 0.9 + 0.03 + 0.05 * sq * s.thr;
      if (s.air > 0) pt += 0.07 + clamp(s.vz * 0.005, -0.1, 0.16);
      const rl = clamp(s.lean * BANK - Math.atan2(hr - hl, 16) * 0.8, -BANK_MAX, BANK_MAX);
      if (stepDt > 0) {
        vis.gp += (pt - vis.gp) * Math.min(1, stepDt * 10);
        vis.gr += (rl - vis.gr) * Math.min(1, stepDt * 10);
      }

      if (film) {
        // Scrubbing must not inherit bank or rider motion from a later frame.
        vis.gp = pt;
        vis.gr = rl;
        vis.rLean = clamp(s.lean, -1, 1);
        vis.rSteer = s.steer;
        vis.rAccel = 0;
        vis.gy = s.air > 0 || s.soft > 0 ? 1 : Math.min(.6, s.rough * sq * 1.2);
      }
      const wy = (hf + hb + hr + hl) * 0.25;
      const hullY =
        wy +
        up -
        0.5 +
        s.rough * sq * Math.sin(clock * 29 + s.seed) * 0.5 +
        Math.abs(Math.sin(vis.gr)) * s.sh.B * BANK_LIFT;
      vis.root.position.set(s.x, hullY, s.y);
      vis.root.rotation.set(vis.gr, -s.h - (s.spinV || 0), vis.gp, 'YZX');
      this.skiYMap.set(s, hullY);

      vis.shadow.position.set(s.x + c * 2, wy + 0.2, s.y + sn * 2);
      vis.shadow.rotation.set(-Math.PI / 2, 0, -s.h);

      if (s.me) {
        vis.root.visible = !isHelmet;
        vis.shadow.visible = true;
      } else {
        const dx = s.x - camX;
        const dz = s.y - camZ;
        const fw = dx * camFx + dz * camFz;
        // A close tracking lens can otherwise pass through a rival's hull or rider.
        const blocksLens = filmHeight != null && filmHeight < 45 &&
          (Math.hypot(dx,dz) < 27 ||
           (fw > 0 && fw < Math.hypot(wd.pl.x-camX,wd.pl.y-camZ)-20 &&
            Math.abs(-dx*camFz + dz*camFx) < 11));
        const visible = film ? !blocksLens : isSetup || fw > (isHelmet ? 16 : 62) || fw < -30;
        if (blocksLens) this.skiYMap.delete(s);
        vis.root.visible = visible;
        vis.shadow.visible = visible;
        if (!visible) {
          offscreen.push({ ski: s, sideX: -dx * camFz + dz * camFx });
        }
      }

      if (stepDt > 0) {
        const wantStand = s.air > 0 || s.soft > 0 ? 1 : Math.min(0.6, s.rough * sq * 1.2);
        vis.gy += (wantStand - vis.gy) * Math.min(1, stepDt * (s.air > 0 ? 12 : 5));
      }
      if (vis.root.visible && vis.rider) {
        const d2 = (s.x - camX) * (s.x - camX) + (s.y - camZ) * (s.y - camZ);
        if (s.me || isSetup || d2 < 560 * 560) {
          this.poseRiggedRider(vis, s, sq, clock);
        }
      }
    }

    return { skiYs: this.skiYMap, offscreen };
  }

  public getSkiY(ski: Ski): number {
    return this.skiYMap.get(ski) ?? 0;
  }

  private clearFleet(): void {
    for (const v of this.visuals) {
      this.skiGroup.remove(v.root);
      this.shadowGroup.remove(v.shadow);
      if (v.hullMesh) (v.hullMesh.material as THREE.Material).dispose();
      if (v.rider) (v.rider.mesh.material as THREE.Material).dispose();
      const pm = v.backPlate.material as THREE.MeshBasicMaterial;
      pm.map?.dispose();
      pm.dispose();
      v.factory?.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      });
      v.fallbackGroup.traverse(o => {
        if ((o as THREE.Mesh).isMesh) {
          (o as THREE.Mesh).geometry.dispose();
          ((o as THREE.Mesh).material as THREE.Material).dispose();
        }
      });
    }
    this.visuals = [];
  }

  public dispose(): void {
    this.clearFleet();
    this.shadowGeo.dispose();
    this.shadowMat.map?.dispose();
    this.shadowMat.dispose();
    this.plateGeo.dispose();
    for (const h of this.hullCache.values()) {
      h.geo.dispose();
      h.baseMap?.dispose();
      h.normalMap?.dispose();
      h.roughnessMap?.dispose();
    }
    this.hullCache.clear();
    for (const t of this.riderTexCache.values()) t.dispose();
    this.riderTexCache.clear();
  }
}
