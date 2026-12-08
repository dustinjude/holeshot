// HOLESHOT Next (Step 1) — Walkable 3D South Beach Waterfront (Three.js 0.187 ACES Filmic)
// Combines all 9 Blender-authored Miami waterfront buildings (models/hub/*), your docked Miami #40 ski,
// custom Biscayne Bay water shader with dynamic Dawn/Noon/Sunset/Night lighting, and our 24 newly rebuilt
// photoreal 60k Mixamo-rigged South Beach characters (models/people/*) inside a strict 3-light phone budget.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { clamp } from '../race/core.generated.js';
import { buildCoastalEnv, type CoursePalette } from '../render/palettes.ts';
import { characterGroundBounceHex, prepCharacterMaterials } from '../render/skinMaterial.ts';
import type { CastDef, HeroOutfitId, SlotId, StoryBridge, WaterfrontSpot } from '../story/bridge.ts';
import {
  buildHomeWorld,
  buildCandlelitDinnerTable,
  HOME_COUCH_SEATS,
  HOME_DINNER_SEATS,
  homeGroundY,
  homeZoneLabel,
  isInsideHomeWalkable,
  type HomeRig,
  type SeatAnchorPair,
} from './home.ts';
import {
  buildSandbarWorld,
  isInsideSandbarWalkable,
  SANDBAR_CAST_SPOTS,
  sandbarGroundY,
  sandbarZoneLabel,
  type SandbarRig,
} from './sandbar.ts';
import {
  buildStiltsvilleWorld,
  isInsideStiltsvilleWalkable,
  STILTSVILLE_CAST_SPOTS,
  STILT_Z,
  stiltsvilleGroundY,
  stiltsvilleZoneLabel,
  type StiltsvilleRig,
} from './stiltsville.ts';

export type WorldLocationId = 'basin' | 'sandbar' | 'stiltsville' | 'home';

interface TimePalette extends CoursePalette {
  glow: number;
  skyTop: string;
  skyBot: string;
  deckRough: number;
  deckEnv: number;
  ambientTint: string;
}

const SLOT_PALETTES: Record<SlotId, TimePalette> = {
  m: {
    zen: '#2570cc',
    hor: '#ffd8ba',
    deep: '#0a486e',
    shal: '#22c8c8',
    sand: '#f0dfbc',
    wet: '#cbb486',
    top: '#428e50',
    tree: '#287a42',
    rock: '#7a8a78',
    far: '#688ea0',
    fog: 0.0028,
    cloud: 0.42,
    sun: [0.68, 0.24, -0.68],
    sunCol: '#ffd8a8',
    sunI: 0.78,
    hemiI: 0.85,
    glow: 0.22,
    skyTop: '#2466be',
    skyBot: '#ffd6b4',
    deckRough: 0.58,
    deckEnv: 0.4,
    ambientTint: '#fff2e4',
  },
  a: {
    zen: '#0f66d4',
    hor: '#cef2f8',
    deep: '#064e78',
    shal: '#26dcd4',
    sand: '#f5ead0',
    wet: '#d2be8e',
    top: '#489a52',
    tree: '#268440',
    rock: '#829082',
    far: '#5694a0',
    fog: 0.0022,
    cloud: 0.46,
    sun: [0.32, 0.68, -0.64],
    sunCol: '#fff8ea',
    sunI: 0.92,
    hemiI: 0.95,
    glow: 0.0,
    skyTop: '#0d60cc',
    skyBot: '#d2f4fa',
    deckRough: 0.64,
    deckEnv: 0.34,
    ambientTint: '#f5fbff',
  },
  e: {
    zen: '#262b72',
    hor: '#ff8a62',
    deep: '#0b2d4c',
    shal: '#207a8e',
    sand: '#c89b78',
    wet: '#946e54',
    top: '#426046',
    tree: '#2a4a36',
    rock: '#6c5a5c',
    far: '#583f66',
    fog: 0.0032,
    cloud: 0.52,
    sun: [-0.72, 0.16, -0.66],
    sunCol: '#ff9c5a',
    sunI: 0.86,
    hemiI: 0.72,
    glow: 0.68,
    skyTop: '#242568',
    skyBot: '#ff8e64',
    deckRough: 0.52,
    deckEnv: 0.48,
    ambientTint: '#ffd8bc',
  },
  n: {
    zen: '#060c1f',
    hor: '#162848',
    deep: '#031222',
    shal: '#0a3a52',
    sand: '#222b38',
    wet: '#161e28',
    top: '#142422',
    tree: '#0f1f1d',
    rock: '#1e2632',
    far: '#121c30',
    fog: 0.0042,
    cloud: 0.24,
    sun: [-0.42, 0.48, -0.78],
    sunCol: '#a8d4ff',
    sunI: 0.68,
    hemiI: 0.84,
    glow: 1.0,
    skyTop: '#050b1d',
    skyBot: '#1b3158',
    deckRough: 0.42,
    deckEnv: 0.72,
    ambientTint: '#bad8ff',
  },
};

// Walkable dock rectangles [minX, maxX, minZ, maxZ]
const WALK_RECTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-6.4, 6.4, -9.8, 11.1], // Main Basin Pier
  [-14.2, -6.2, -9.8, 5.9], // West Velvet Deck / Café Sereno
  [6.2, 13.1, -9.8, 2.7], // East Sound Stage Jetty
  [-14.4, 14.4, -20.8, -9.4], // Rear Concrete Paddock Apron (Bay 7 & Hauler)
];

// Solid building obstacle footprints [cx, cz, halfW, halfD]
const OBSTACLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [-12.6, -2.5, 2.2, 3.3], // Velvet Bar pavilion
  [11.8, -6.2, 2.0, 2.9], // East Sound Stage
  [-4.1, -7.2, 1.5, 1.4], // Bay 7 inner workbench
  [3.9, -7.2, 1.4, 1.4], // East pit canopy core
  [-10.1, 3.35, 0.72, 0.72], // Café Sereno candlelit table
  [-7.4, -13.3, 1.15, 0.75], // Bay 7 Loft vestibule pavilion
];

export interface HotspotDef {
  id: string;
  kind: 'launch' | 'bay7' | 'bar' | 'stage' | 'gate' | 'home_door';
  label: string;
  sub: string;
  x: number;
  z: number;
  color: string;
  radius: number;
}

export const WATERFRONT_HOTSPOTS: readonly HotspotDef[] = [
  {
    id: 'launch',
    kind: 'launch',
    label: 'Board Miami #40 · Race',
    sub: 'Drop straight onto the Biscayne race course',
    x: 0,
    z: 9.8,
    color: '#24d8e6',
    radius: 2.8,
  },
  {
    id: 'home_door',
    kind: 'home_door',
    label: 'Your Home · Upstairs Bay 7 Loft',
    sub: 'Step inside your walkable 3D living space, trophy wall & balcony',
    x: -7.4,
    z: -11.6,
    color: '#ff5286',
    radius: 2.6,
  },
  {
    id: 'bay7',
    kind: 'bay7',
    label: 'Bay 7 · Wrench #40 & Style',
    sub: 'Tune #40 back to 100% with Rory or swap South Beach outfits',
    x: -4.4,
    z: -4.2,
    color: '#ffc62a',
    radius: 2.6,
  },
  {
    id: 'bar',
    kind: 'bar',
    label: 'Velvet Deck · Café Sereno',
    sub: 'Waterfront dinner tables, colada, or advance time',
    x: -9.8,
    z: -2.0,
    color: '#ff5286',
    radius: 2.7,
  },
  {
    id: 'gate',
    kind: 'gate',
    label: 'Miami Map · Bay & Inland',
    sub: "Chela's House · The Thirty-Ninth · Coconut Grove",
    x: 11.4,
    z: -14.8,
    color: '#2de08b',
    radius: 2.9,
  },
];

interface LoadedPersonAsset {
  scene: THREE.Group;
  clips: THREE.AnimationClip[];
  scale: number;
  yOffset: number;
}

export type NpcReactionKind = 'greet' | 'warm' | 'flirt' | 'bold' | 'hype' | 'refuse' | 'cold' | 'peer';

export type NpcBehaviorMode =
  | 'idle'
  | 'stroll'
  | 'walk_away'
  | 'follow'
  | 'escort'
  | 'sprint_slip'
  | 'cold'
  | 'celebrate';

interface RigIdleData {
  allBones: THREE.Bone[];
  idleQuats: Map<THREE.Bone, THREE.Quaternion>;
  hips: THREE.Bone | null;
  spine: THREE.Bone | null;
  spine1: THREE.Bone | null;
  spine2: THREE.Bone | null;
  neck: THREE.Bone | null;
  head: THREE.Bone | null;
  lArm: THREE.Bone | null;
  rArm: THREE.Bone | null;
  lFore: THREE.Bone | null;
  rFore: THREE.Bone | null;
  lHand: THREE.Bone | null;
  rHand: THREE.Bone | null;
  lMid: THREE.Bone | null;
  rMid: THREE.Bone | null;
  lUpLeg: THREE.Bone | null;
  lLeg: THREE.Bone | null;
  lFoot: THREE.Bone | null;
  lToe: THREE.Bone | null;
  rUpLeg: THREE.Bone | null;
  rLeg: THREE.Bone | null;
  rFoot: THREE.Bone | null;
  rToe: THREE.Bone | null;
  standHipY: number;
}

type PersonLod = '25k' | '12k' | 'full';

interface NpcWalkGoal {
  x: number;
  z: number;
  speed: number;
  onArrive?: () => void;
}

interface ActiveNpc {
  cast: CastDef;
  spot: WaterfrontSpot;
  x: number;
  z: number;
  speed: number;
  mode: NpcBehaviorMode;
  goal: NpcWalkGoal | null;
  gesture: { kind: NpcReactionKind; t: number; dur: number } | null;
  speechBubble: { text: string; until: number; tone: 'warm' | 'cold' | 'hype' } | null;
  lastBarkAt?: number;
  peerId: string | null;
  celebrateUntil: number;
  isObjective: boolean;
  lod: PersonLod;
  group: THREE.Group;
  rigRoot: THREE.Object3D | null;
  rigData: RigIdleData | null;
  isDancing: boolean;
  mixer: THREE.AnimationMixer | null;
  walkAct: THREE.AnimationAction | null;
  runAct: THREE.AnimationAction | null;
  danceAct: THREE.AnimationAction | null;
  beacon: THREE.Mesh | null;
  ring: THREE.Mesh;
  proxy: THREE.Mesh;
  yaw: number;
  baseYaw: number;
  phase: number;
}

export interface NearbyContext {
  kind: 'npc' | 'hotspot';
  id: string;
  label: string;
  sub: string;
  isObjective?: boolean;
  dist: number;
}

const _idleEuler = new THREE.Euler();
const _idleDeltaQ = new THREE.Quaternion();
const _gRootQ = new THREE.Quaternion();
const _gRootInvQ = new THREE.Quaternion();
const _gParentQ = new THREE.Quaternion();
const _gRelQ = new THREE.Quaternion();
const _gRelInvQ = new THREE.Quaternion();
const _gEuler = new THREE.Euler();
const _gDeltaQ = new THREE.Quaternion();
const _gOutQ = new THREE.Quaternion();
const _gCurQ = new THREE.Quaternion();

/** Applies an Euler delta (rx=pitch, ry=yaw, rz=roll) in rigRoot local space regardless of Mixamo bone roll. */
function applyRigSpaceBoneDelta(
  rigRoot: THREE.Object3D,
  bone: THREE.Bone | null,
  rx: number,
  ry: number,
  rz: number
): void {
  if (!bone || !bone.parent) return;
  _gCurQ.copy(bone.quaternion);
  rigRoot.getWorldQuaternion(_gRootQ);
  _gRootInvQ.copy(_gRootQ).invert();
  bone.parent.getWorldQuaternion(_gParentQ);
  _gRelQ.copy(_gRootInvQ).multiply(_gParentQ);
  _gRelInvQ.copy(_gRelQ).invert();
  _gEuler.set(rx, ry, rz, 'YXZ');
  _gDeltaQ.setFromEuler(_gEuler);
  _gOutQ.copy(_gRelInvQ).multiply(_gDeltaQ).multiply(_gRelQ).multiply(_gCurQ);
  bone.quaternion.copy(_gOutQ);
  bone.updateMatrixWorld(true);
}

const _aimPB = new THREE.Vector3();
const _aimPC = new THREE.Vector3();
const _aimCurW = new THREE.Vector3();
const _aimWantW = new THREE.Vector3();
const _aimDeltaQ = new THREE.Quaternion();
const _aimParentQ = new THREE.Quaternion();
const _aimParentInvQ = new THREE.Quaternion();
const _aimBoneQ = new THREE.Quaternion();

/** Rotates `bone` with minimum twist so the segment `bone -> childBone` aims directly at `targetWorldPos`. */
function aimBoneAtWorldTarget(
  bone: THREE.Bone | null,
  childBone: THREE.Bone | null,
  targetWorldPos: THREE.Vector3
): void {
  if (!bone || !childBone) return;
  bone.updateWorldMatrix(true, false);
  childBone.updateWorldMatrix(true, false);
  _aimPB.setFromMatrixPosition(bone.matrixWorld);
  _aimPC.setFromMatrixPosition(childBone.matrixWorld);
  _aimCurW.subVectors(_aimPC, _aimPB);
  _aimWantW.subVectors(targetWorldPos, _aimPB);
  if (_aimCurW.lengthSq() < 1e-8 || _aimWantW.lengthSq() < 1e-8) return;
  _aimCurW.normalize();
  _aimWantW.normalize();
  _aimDeltaQ.setFromUnitVectors(_aimCurW, _aimWantW);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_aimParentQ);
  } else {
    _aimParentQ.identity();
  }
  _aimParentInvQ.copy(_aimParentQ).invert();
  bone.getWorldQuaternion(_aimBoneQ);
  _aimDeltaQ.multiply(_aimBoneQ);
  bone.quaternion.copy(_aimParentInvQ.multiply(_aimDeltaQ));
  bone.updateMatrixWorld(true);
}

const _twPB = new THREE.Vector3();
const _twPC = new THREE.Vector3();
const _twAx = new THREE.Vector3();
const _twDQ = new THREE.Quaternion();
const _twPQ = new THREE.Quaternion();
const _twBQ = new THREE.Quaternion();

/** Twists `bone` around the segment axis `bone -> childBone` by `angleRad` in world space (e.g. forearm pronation). */
function twistBoneAroundSegment(
  bone: THREE.Bone | null,
  childBone: THREE.Bone | null,
  angleRad: number
): void {
  if (!bone || !childBone) return;
  bone.updateWorldMatrix(true, false);
  childBone.updateWorldMatrix(true, false);
  _twPB.setFromMatrixPosition(bone.matrixWorld);
  _twPC.setFromMatrixPosition(childBone.matrixWorld);
  _twAx.subVectors(_twPC, _twPB);
  if (_twAx.lengthSq() < 1e-8) return;
  _twAx.normalize();
  _twDQ.setFromAxisAngle(_twAx, angleRad);
  if (bone.parent) {
    bone.parent.getWorldQuaternion(_twPQ);
  } else {
    _twPQ.identity();
  }
  bone.getWorldQuaternion(_twBQ);
  _twDQ.multiply(_twBQ);
  bone.quaternion.copy(_twPQ.invert().multiply(_twDQ));
  bone.updateMatrixWorld(true);
}

const _ikPA = new THREE.Vector3();
const _ikPB = new THREE.Vector3();
const _ikPC = new THREE.Vector3();
const _ikToT = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikPerp = new THREE.Vector3();
const _ikMidT = new THREE.Vector3();
const _ikEndT = new THREE.Vector3();

/** Exact world-space 2-bone analytic IK solver (hip->knee->foot or shoulder->elbow->hand). */
function solve2BoneWorld(
  rootBone: THREE.Bone | null,
  midBone: THREE.Bone | null,
  endBone: THREE.Bone | null,
  targetWorld: THREE.Vector3,
  poleDirWorld: THREE.Vector3
): void {
  if (!rootBone || !midBone || !endBone) return;
  rootBone.updateWorldMatrix(true, true);
  _ikPA.setFromMatrixPosition(rootBone.matrixWorld);
  _ikPB.setFromMatrixPosition(midBone.matrixWorld);
  _ikPC.setFromMatrixPosition(endBone.matrixWorld);
  const l1 = _ikPA.distanceTo(_ikPB);
  const l2 = _ikPB.distanceTo(_ikPC);
  if (l1 < 1e-4 || l2 < 1e-4) return;

  _ikToT.subVectors(targetWorld, _ikPA);
  const rawD = _ikToT.length();
  const maxD = (l1 + l2) * 0.992;
  const minD = Math.abs(l1 - l2) + 0.02;
  const d = Math.max(minD, Math.min(maxD, rawD));
  if (rawD > 1e-5) {
    _ikDir.copy(_ikToT).divideScalar(rawD);
  } else {
    _ikDir.set(0, -1, 0);
  }

  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _ikPerp.copy(poleDirWorld).addScaledVector(_ikDir, -poleDirWorld.dot(_ikDir));
  if (_ikPerp.lengthSq() < 1e-6) {
    _ikPerp.set(0, 0, 1).addScaledVector(_ikDir, -_ikDir.z);
  }
  _ikPerp.normalize();

  _ikMidT.copy(_ikPA).addScaledVector(_ikDir, l1 * cosA).addScaledVector(_ikPerp, l1 * sinA);
  _ikEndT.copy(_ikPA).addScaledVector(_ikDir, d);

  aimBoneAtWorldTarget(rootBone, midBone, _ikMidT);
  aimBoneAtWorldTarget(midBone, endBone, _ikEndT);
}

const _seatToW = new THREE.Vector3();
const _seatDirKnee = new THREE.Vector3();
const _seatDirElbowL = new THREE.Vector3();
const _seatDirElbowR = new THREE.Vector3();
const _hipSampleW = new THREE.Vector3();

/**
 * Extracts a natural planted standing pose (arms relaxed at sides, feet planted) by slerping
 * 50/50 between walk(0) and walk(duration * 0.5) so opposing stride & arm swing cancel cleanly.
 * Eliminates the Mixamo bind A-pose across all 42 characters regardless of bone roll axes.
 */
function extractIdleRigData(root: THREE.Object3D, walkClip?: THREE.AnimationClip): RigIdleData {
  const allBones: THREE.Bone[] = [];
  root.traverse(o => {
    if ((o as THREE.Bone).isBone) allBones.push(o as THREE.Bone);
  });
  const findBone = (rx: RegExp): THREE.Bone | null => allBones.find(b => rx.test(b.name || '')) || null;
  const hips = findBone(/hips$/i);
  const spine = findBone(/spine$/i);
  const spine1 = findBone(/spine0?1$/i);
  const spine2 = findBone(/spine0?2$/i);
  const neck = findBone(/neck$/i);
  const head = findBone(/head$/i);
  const lArm = findBone(/leftarm$/i);
  const rArm = findBone(/rightarm$/i);
  const lFore = findBone(/leftforearm$/i);
  const rFore = findBone(/rightforearm$/i);
  const lHand = findBone(/lefthand$/i);
  const rHand = findBone(/righthand$/i);
  const lMid = findBone(/lefthandmiddle4$/i);
  const rMid = findBone(/righthandmiddle4$/i);
  const lUpLeg = findBone(/leftupleg$/i);
  const lLeg = findBone(/leftleg$/i);
  const lFoot = findBone(/leftfoot$/i);
  const lToe = findBone(/lefttoebase$/i);
  const rUpLeg = findBone(/rightupleg$/i);
  const rLeg = findBone(/rightleg$/i);
  const rFoot = findBone(/rightfoot$/i);
  const rToe = findBone(/righttoebase$/i);
  const idleQuats = new Map<THREE.Bone, THREE.Quaternion>();

  if (walkClip && allBones.length) {
    const tmpMixer = new THREE.AnimationMixer(root);
    const act = tmpMixer.clipAction(walkClip);
    act.play();
    act.setEffectiveWeight(1);
    act.timeScale = 1;
    const dur = walkClip.duration || 1;
    const qA = new Map<THREE.Bone, THREE.Quaternion>();
    tmpMixer.setTime(0);
    for (const b of allBones) qA.set(b, b.quaternion.clone());
    tmpMixer.setTime(dur * 0.5);
    for (const b of allBones) {
      const qa = qA.get(b);
      if (qa) {
        qa.slerp(b.quaternion, 0.5);
        idleQuats.set(b, qa);
      }
    }
    tmpMixer.stopAllAction();
    tmpMixer.uncacheRoot(root);
    for (const [b, q] of idleQuats) b.quaternion.copy(q);
  }

  const container = root.parent ?? root;
  container.updateMatrixWorld(true);
  let standHipY = 0.98;
  if (hips) {
    _hipSampleW.setFromMatrixPosition(hips.matrixWorld);
    standHipY = container.worldToLocal(_hipSampleW).y;
  }

  return {
    allBones,
    idleQuats,
    hips,
    spine,
    spine1,
    spine2,
    neck,
    head,
    lArm,
    rArm,
    lFore,
    rFore,
    lHand,
    rHand,
    lMid,
    rMid,
    lUpLeg,
    lLeg,
    lFoot,
    lToe,
    rUpLeg,
    rLeg,
    rFoot,
    rToe,
    standHipY,
  };
}

/** Applies planted standing pose + gentle living breathing & head micro-sway with optional blend weight. */
function applyIdlePoseWithLife(rig: RigIdleData, clock: number, phase: number, blendWeight: number): void {
  if (blendWeight <= 0.001 || !rig.idleQuats.size) return;
  if (blendWeight >= 0.999) {
    for (const [b, q] of rig.idleQuats) b.quaternion.copy(q);
  } else {
    for (const [b, q] of rig.idleQuats) b.quaternion.slerp(q, blendWeight);
  }

  // Layer gentle living breathing & natural stance sway scaled by idle weight
  const w = blendWeight;
  if (rig.spine) {
    _idleEuler.set(
      Math.sin(clock * 1.45 + phase) * 0.014 * w,
      Math.sin(clock * 0.65 + phase * 1.7) * 0.022 * w,
      Math.sin(clock * 0.85 + phase) * 0.015 * w
    );
    _idleDeltaQ.setFromEuler(_idleEuler);
    rig.spine.quaternion.multiply(_idleDeltaQ);
  }
  if (rig.spine1) {
    _idleEuler.set(Math.sin(clock * 1.85 + phase + 0.6) * 0.024 * w, 0, 0);
    _idleDeltaQ.setFromEuler(_idleEuler);
    rig.spine1.quaternion.multiply(_idleDeltaQ);
  }
  if (rig.head) {
    _idleEuler.set(
      Math.sin(clock * 1.1 + phase * 0.9) * 0.022 * w,
      Math.sin(clock * 0.52 + phase * 1.3) * 0.055 * w,
      Math.sin(clock * 0.7 + phase) * 0.018 * w
    );
    _idleDeltaQ.setFromEuler(_idleEuler);
    rig.head.quaternion.multiply(_idleDeltaQ);
  }
}

/** Poses a character (Hero or any of the 28 Cast) seated naturally in a dining chair or living-room sofa via 2-bone IK! */
function applySeatedRigPose(
  rigRoot: THREE.Object3D,
  rig: RigIdleData,
  clock: number,
  phase: number,
  kind: 'dinner' | 'couch',
  isToasting: boolean,
  lookSign: number
): void {
  applyIdlePoseWithLife(rig, clock, phase, 1.0);
  const container = rigRoot.parent ?? rigRoot;
  const targetHipH = kind === 'couch' ? 0.465 : 0.475;
  rigRoot.position.y = (rigRoot.userData.baseY ?? 0) + (targetHipH - rig.standHipY);
  container.updateMatrixWorld(true);

  const talkWave = Math.sin(clock * 2.1 + phase);
  if (kind === 'dinner') {
    applyRigSpaceBoneDelta(rigRoot, rig.spine, 0.05, 0.015 * talkWave, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.spine1, 0.03, 0, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.head, -0.025 + 0.015 * Math.sin(clock * 1.8 + phase), 0.02 * talkWave, 0);
  } else {
    applyRigSpaceBoneDelta(rigRoot, rig.spine, -0.06, lookSign * 0.08, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.spine1, -0.03, lookSign * 0.06, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.head, 0.015, lookSign * 0.03 + 0.015 * talkWave, 0);
  }
  container.updateMatrixWorld(true);

  const toW = (lx: number, ly: number, lz: number): THREE.Vector3 =>
    _seatToW.set(lx, ly, lz).applyMatrix4(container.matrixWorld);

  const footZ = kind === 'couch' ? 0.45 : 0.32;
  _seatDirKnee.set(0, 0.35, 1.0).transformDirection(container.matrixWorld);
  solve2BoneWorld(rig.lUpLeg, rig.lLeg, rig.lFoot, toW(+0.135, 0.088, footZ), _seatDirKnee);
  solve2BoneWorld(rig.rUpLeg, rig.rLeg, rig.rFoot, toW(-0.135, 0.088, footZ), _seatDirKnee);
  aimBoneAtWorldTarget(rig.lFoot, rig.lToe, toW(+0.135, 0.018, footZ + 0.15));
  aimBoneAtWorldTarget(rig.rFoot, rig.rToe, toW(-0.135, 0.018, footZ + 0.15));

  const handZ = kind === 'couch' ? 0.26 : 0.22;
  _seatDirElbowL.set(+0.38, -0.75, -0.45).transformDirection(container.matrixWorld);
  _seatDirElbowR.set(-0.38, -0.75, -0.45).transformDirection(container.matrixWorld);

  solve2BoneWorld(rig.lArm, rig.lFore, rig.lHand, toW(+0.14, 0.545, handZ), _seatDirElbowL);
  twistBoneAroundSegment(rig.lFore, rig.lHand, +1.35);
  aimBoneAtWorldTarget(rig.lHand, rig.lMid, toW(+0.11, 0.50, handZ + 0.13));

  if (isToasting) {
    _seatDirElbowR.set(-0.46, -0.15, 0.22).transformDirection(container.matrixWorld);
    solve2BoneWorld(rig.rArm, rig.rFore, rig.rHand, toW(-0.12, 0.92, 0.24), _seatDirElbowR);
  } else {
    solve2BoneWorld(
      rig.rArm,
      rig.rFore,
      rig.rHand,
      toW(-0.14, 0.545 + 0.010 * Math.max(0, talkWave), handZ),
      _seatDirElbowR
    );
    twistBoneAroundSegment(rig.rFore, rig.rHand, -1.35);
    aimBoneAtWorldTarget(rig.rHand, rig.rMid, toW(-0.11, 0.50, handZ + 0.13));
  }
}

/** Layers expressive upper-body physical body language (lean-in, nod, head-shake, arm talk, cold-shoulder) onto rig. */
function applyNpcGesturePose(
  rigRoot: THREE.Object3D,
  rig: RigIdleData,
  kind: NpcReactionKind,
  t: number,
  dur: number,
  phase: number
): void {
  const u = clamp(t / Math.max(0.01, dur), 0, 1);
  // Smooth bell envelope so gestures ease in briskly and settle naturally
  const env = Math.sin(Math.min(1, u * 3.2) * Math.PI * 0.5) * (1 - Math.pow(u, 2.2));
  if (env <= 0.002) return;
  rigRoot.updateMatrixWorld(true);

  if (kind === 'greet') {
    const wave = Math.sin(t * 7.5);
    applyRigSpaceBoneDelta(rigRoot, rig.spine1, 0.05 * env, 0, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.head, 0.06 * Math.sin(t * 5.0) * env, 0, 0.06 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.rArm, -0.32 * env, 0.12 * env, -0.18 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.rFore, -0.58 * env, 0.18 * wave * env, 0);
  } else if (kind === 'warm' || kind === 'flirt') {
    const sway = Math.sin(t * 3.8 + phase);
    const lean = kind === 'flirt' ? 0.11 : 0.07;
    applyRigSpaceBoneDelta(rigRoot, rig.spine, lean * env, 0.05 * sway * env, 0.04 * sway * env);
    applyRigSpaceBoneDelta(rigRoot, rig.spine1, lean * 0.7 * env, 0, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.head, -0.05 * env + Math.sin(t * 5.4) * 0.05 * env, 0.06 * sway * env, 0.09 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.lFore, -0.34 * env, 0.14 * env, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.rFore, -0.26 * env, -0.1 * sway * env, 0);
  } else if (kind === 'bold' || kind === 'hype') {
    const beat = Math.sin(t * 6.8);
    applyRigSpaceBoneDelta(rigRoot, rig.spine, -0.04 * env, 0.06 * beat * env, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.head, -0.07 * env + 0.06 * Math.abs(beat) * env, 0, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.lArm, -0.28 * env, 0, 0.16 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.rArm, -0.34 * env, 0, -0.18 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.lFore, (-0.52 + 0.18 * beat) * env, 0.16 * env, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.rFore, (-0.58 - 0.18 * beat) * env, -0.16 * env, 0);
  } else if (kind === 'refuse' || kind === 'cold') {
    const shake = Math.sin(t * 11.5) * Math.exp(-t * 1.1);
    applyRigSpaceBoneDelta(rigRoot, rig.spine, -0.07 * env, -0.18 * env, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.head, 0.04 * env, (0.32 * shake - 0.22) * env, -0.05 * env);
    // Crossed / guarded forearms pulled across torso
    applyRigSpaceBoneDelta(rigRoot, rig.lArm, -0.24 * env, 0.24 * env, -0.12 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.rArm, -0.24 * env, -0.24 * env, 0.12 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.lFore, -0.78 * env, 0.42 * env, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.rFore, -0.78 * env, -0.42 * env, 0);
  } else if (kind === 'peer') {
    const talk = Math.sin(t * 4.4 + phase);
    applyRigSpaceBoneDelta(rigRoot, rig.spine1, 0.03 * env, 0.04 * talk * env, 0);
    applyRigSpaceBoneDelta(rigRoot, rig.head, 0.05 * Math.sin(t * 3.1) * env, 0, 0.03 * env);
    applyRigSpaceBoneDelta(rigRoot, rig.rFore, (-0.38 + 0.15 * talk) * env, -0.12 * env, 0);
  }
}

function makeDeckTexture(isApron: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const x = c.getContext('2d')!;
  if (isApron) {
    x.fillStyle = '#4e5862';
    x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1800; i++) {
      const px = (i * 97) % 512;
      const py = (i * 193) % 512;
      x.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.05)';
      x.fillRect(px, py, 3, 3);
    }
    x.strokeStyle = 'rgba(24,32,38,0.34)';
    x.lineWidth = 3;
    for (let k = 0; k < 512; k += 128) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k, 512);
      x.stroke();
      x.beginPath();
      x.moveTo(0, k);
      x.lineTo(512, k);
      x.stroke();
    }
  } else {
    x.fillStyle = '#7b5c42';
    x.fillRect(0, 0, 512, 512);
    const planks = 16;
    const ph = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const shade = ((i * 37) % 19) - 9;
      x.fillStyle = `rgb(${124 + shade}, ${92 + Math.round(shade * 0.7)}, ${66 + Math.round(shade * 0.5)})`;
      x.fillRect(0, i * ph + 1, 512, ph - 2);
      x.fillStyle = 'rgba(22,14,8,0.45)';
      x.fillRect(0, i * ph, 512, 2);
      for (let g = 0; g < 6; g++) {
        x.fillStyle = 'rgba(255,235,205,0.04)';
        x.fillRect(((i * 89 + g * 97) % 440), i * ph + 4 + g * 4, 70, 1.5);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(isApron ? 6 : 4, isApron ? 3 : 6);
  t.needsUpdate = true;
  return t;
}

function makeWaterNoiseTex(): THREE.CanvasTexture {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const ctx = c.getContext('2d')!;
  const im = ctx.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x / n) * Math.PI * 2;
      const v = (y / n) * Math.PI * 2;
      const gx = Math.cos(u * 2 + v) * 0.5 + Math.cos(u * 5 - v * 3) * 0.35 + Math.sin(u * 8 + v * 4) * 0.15;
      const gy = Math.sin(v * 2 - u) * 0.5 + Math.sin(v * 4 + u * 3) * 0.35 + Math.cos(v * 7 - u * 5) * 0.15;
      const h = 0.5 + 0.25 * Math.sin(u * 3 + v * 2) + 0.15 * Math.cos(u * 6 - v * 5) + 0.1 * Math.sin(u * 9 + v * 8);
      const i = (y * n + x) * 4;
      im.data[i] = Math.round(127.5 + gx * 120);
      im.data[i + 1] = Math.round(127.5 + gy * 120);
      im.data[i + 2] = Math.round(clamp(h, 0, 1) * 255);
      im.data[i + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function isInsideWalkable(x: number, z: number): boolean {
  let ok = false;
  for (const [x0, x1, z0, z1] of WALK_RECTS) {
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) {
      ok = true;
      break;
    }
  }
  if (!ok) return false;
  for (const [cx, cz, hw, hd] of OBSTACLES) {
    if (Math.abs(x - cx) < hw && Math.abs(z - cz) < hd) return false;
  }
  return true;
}

export class WaterfrontWorld {
  public readonly scene = new THREE.Scene();
  public readonly camera = new THREE.PerspectiveCamera(46, 1, 0.1, 450);

  private renderer: THREE.WebGLRenderer;
  private bridge: StoryBridge;
  private loader = new GLTFLoader();
  private maxAniso = 4;

  // Shared GPU asset caches across slot changes
  private propCache = new Map<string, Promise<THREE.Group>>();
  private personCache = new Map<string, Promise<LoadedPersonAsset>>();
  private envTex: THREE.Texture | null = null;

  // Strict 3-light phone rig
  private hemiLight = new THREE.HemisphereLight(0xf2f8ff, 0x3b8ca0, 0.95);
  private sunLight = new THREE.DirectionalLight(0xfff4de, 1.65);
  private rimLight = new THREE.DirectionalLight(0x88dcff, 0.55);
  private fog = new THREE.FogExp2(0xcef2f8, 0.0022);

  // Environment containers (shared sky + 3-light rig across The Basin, Haulover Sandbar, Stiltsville & Your Home Loft!)
  private location: WorldLocationId = 'basin';
  private basinGroup = new THREE.Group();
  private sandbarRig: SandbarRig | null = null;
  private stiltsvilleRig: StiltsvilleRig | null = null;
  private homeRig: HomeRig | null = null;
  private winPropsGroup = new THREE.Group();
  private lossPropsGroup = new THREE.Group();
  private winBannerMat = new THREE.MeshBasicMaterial({ color: '#24d8e6', side: THREE.DoubleSide });
  private skyMat!: THREE.ShaderMaterial;
  private waterMat!: THREE.ShaderMaterial;
  private deckMat!: THREE.MeshStandardMaterial;
  private apronMat!: THREE.MeshStandardMaterial;
  private lampMat!: THREE.MeshBasicMaterial;
  private eqBars: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  private yachts: Array<{ obj: THREE.Object3D; baseY: number; phase: number }> = [];
  private palms: Array<{ obj: THREE.Object3D; phase: number }> = [];
  private dockedSki = new THREE.Group();
  private hotspotRings: Array<{ def: HotspotDef; ring: THREE.Mesh; proxy: THREE.Mesh }> = [];
  private walkTargetRing: THREE.Mesh;
  private pickTargets: THREE.Object3D[] = [];
  private npcPickTargets: THREE.Object3D[] = [];
  private walkFloorMeshes: THREE.Object3D[] = [];
  private rippleTimer = 0;
  private rippleCursor = 0;

  // Playable 3D Hero
  private heroGroup = new THREE.Group();
  private heroRig: THREE.Object3D | null = null;
  private heroRigData: RigIdleData | null = null;
  private heroMixer: THREE.AnimationMixer | null = null;
  private heroWalkAct: THREE.AnimationAction | null = null;
  private heroRunAct: THREE.AnimationAction | null = null;
  private heroDanceAct: THREE.AnimationAction | null = null;
  private heroOutfitLoaded: HeroOutfitId | null = null;
  public heroX = 0.0;
  public heroZ = 1.6;
  public heroYaw = 0.0; // 0 = facing +Z (toward south pier / Nico / bay)
  private heroSpeed = 0;

  // Live 3D Wardrobe Mirror & Pose Studio state
  private stylePreviewActive = false;
  private stylePose: 'stand' | 'strut' | 'dance' = 'stand';
  private styleSpinYaw = 0;
  private styleAutoSpin = false;
  private styleCamYaw = 0;

  // Active Waterfront NPCs & Live 3D Physical Action Director
  private npcContainer = new THREE.Group();
  private npcs: ActiveNpc[] = [];
  private loadedSlotKey = '';
  private companionNpcId: string | null = null;
  private strollTimer = 2.4;
  private strollCursor = 0;
  private peerChatTimer = 1.6;
  private ambientBarkGlobalCd = 4.5;
  private pendingSceneTimers: number[] = [];
  private actionCam: {
    npcId: string;
    until: number;
    kind: 'walk_away' | 'escort' | 'sprint_slip' | 'confront';
  } | null = null;
  private seatedScene: {
    kind: 'dinner' | 'couch';
    npcId: string;
    seats: SeatAnchorPair;
    toastUntil: number;
  } | null = null;
  private homeDanceUntil = 0;

  // Navigation & Camera
  private camYaw = 0.08;
  private camPitch = 0.24;
  private camDist = 4.65;
  private camPos = new THREE.Vector3(0, 2.6, -3.5);
  private camLook = new THREE.Vector3(0, 1.35, 1.6);
  private desiredPos = new THREE.Vector3();
  private desiredLook = new THREE.Vector3();
  private walkGoal: { x: number; z: number; arriveNpcId?: string; arriveHotspotId?: string; speedOverride?: number; onArrive?: () => void } | null = null;
  private talkTargetId: string | null = null;

  // Scratch vectors
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private proj = new THREE.Vector3();
  private clock = 0;
  private deckTex: THREE.CanvasTexture;
  private apronTex: THREE.CanvasTexture;
  private waterNoiseTex: THREE.CanvasTexture;

  constructor(renderer: THREE.WebGLRenderer, bridge: StoryBridge) {
    this.renderer = renderer;
    this.bridge = bridge;
    this.maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    this.scene.fog = this.fog;

    this.deckTex = makeDeckTexture(false);
    this.apronTex = makeDeckTexture(true);
    this.waterNoiseTex = makeWaterNoiseTex();

    this.scene.add(this.hemiLight, this.sunLight, this.rimLight);
    this.scene.add(this.basinGroup);
    this.scene.add(this.npcContainer);
    this.heroGroup.position.set(this.heroX, 0, this.heroZ);
    this.scene.add(this.heroGroup);

    // Tap-to-walk target ring
    this.walkTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.44, 24),
      new THREE.MeshBasicMaterial({
        color: 0x24d8e6,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.walkTargetRing.rotation.x = -Math.PI / 2;
    this.walkTargetRing.position.y = 0.03;
    this.walkTargetRing.visible = false;
    this.scene.add(this.walkTargetRing);

    this.buildSkyAndWater();
    this.buildDockAndArchitecture();
    this.applySlotAtmosphere(bridge.state.slot);
    this.syncHeroOutfit(bridge.state.heroOutfit);
    this.syncCastForCurrentSlot();
    this.snapCamera();
  }

  private buildSkyAndWater(): void {
    // Smooth gradient coastal sky dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#0d60cc') },
        uBot: { value: new THREE.Color('#d2f4fa') },
        uSunDir: { value: new THREE.Vector3(0.3, 0.65, -0.65).normalize() },
        uSunCol: { value: new THREE.Color('#fff4de') },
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
        uniform vec3 uTop;
        uniform vec3 uBot;
        uniform vec3 uSunDir;
        uniform vec3 uSunCol;
        uniform float uNight;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(uBot, uTop, pow(h, 0.56));
          float sd = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
          col += uSunCol * (pow(sd, 90.0) * 0.75 + pow(sd, 9.0) * 0.16) * (1.0 - uNight * 0.55);
          if (uNight > 0.3 && h > 0.12) {
            vec2 g = floor(vDir.xz / max(0.25, vDir.y) * 58.0);
            float st = fract(sin(dot(g, vec2(127.1, 311.7))) * 43758.5453);
            if (st > 0.992) col += vec3(0.85, 0.92, 1.0) * smoothstep(0.12, 0.45, h) * uNight;
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 14), this.skyMat);
    this.scene.add(sky);

    // Biscayne Bay water shader (turquoise shallows + shoreline foam + neon night reflections!)
    this.waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 },
        uDeep: { value: new THREE.Color('#064e78') },
        uShal: { value: new THREE.Color('#26dcd4') },
        uZen: { value: new THREE.Color('#0f66d4') },
        uHor: { value: new THREE.Color('#cef2f8') },
        uSun: { value: new THREE.Vector3(0.32, 0.68, -0.64).normalize() },
        uSunCol: { value: new THREE.Color('#fff8ea') },
        uFogCol: { value: new THREE.Color('#cef2f8') },
        uFogD: { value: 0.0022 },
        uGlow: { value: 0.0 },
        uDet: { value: this.waterNoiseTex },
      },
      vertexShader: /* glsl */ `
        uniform float uT;
        varying vec3 vW;
        varying float vH;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w1 = sin(wp.x * 0.18 + wp.z * 0.14 - uT * 1.35) * 0.08;
          float w2 = cos(wp.x * 0.11 - wp.z * 0.24 - uT * 0.95) * 0.05;
          wp.y += w1 + w2;
          vH = (w1 + w2) * 3.5 + 0.5;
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

        float boxD(vec2 p, vec2 c, vec2 b) {
          vec2 d = abs(p - c) - b;
          return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
        }

        void main() {
          vec2 uv1 = vW.xz * 0.048 + vec2(uT * 0.022, uT * 0.014);
          vec2 uv2 = vW.xz * 0.085 - vec2(uT * 0.017, -uT * 0.021);
          vec3 t1 = texture2D(uDet, uv1).rgb;
          vec3 t2 = texture2D(uDet, uv2).rgb;
          vec2 g = ((t1.rg - 0.5) * 0.22 + (t2.rg - 0.5) * 0.16);
          vec3 N = normalize(vec3(g.x, 1.0, g.y));
          vec3 V = normalize(cameraPosition - vW);
          float d = length(cameraPosition - vW);
          float nv = clamp(dot(N, V), 0.0, 1.0);
          float fres = 0.04 + 0.96 * pow(1.0 - nv, 4.2);
          vec3 R = reflect(-V, N);
          R.y = max(R.y, 0.02);
          vec3 sky = mix(uHor, uZen, pow(R.y, 0.52));

          float dPier = min(
            min(boxD(vW.xz, vec2(0.0, 1.0), vec2(7.0, 10.8)), boxD(vW.xz, vec2(-10.8, -1.6), vec2(4.1, 8.2))),
            min(boxD(vW.xz, vec2(10.2, -3.2), vec2(3.6, 6.5)), boxD(vW.xz, vec2(0.0, -15.5), vec2(15.2, 6.1)))
          );
          float nearShore = smoothstep(20.0, 0.0, dPier);
          vec3 body = mix(uDeep, uShal, clamp(0.18 + 0.42 * nv * nv + 0.40 * nearShore + 0.28 * vH, 0.0, 1.0));
          vec3 col = mix(body, sky, fres * 0.80);

          float sd = max(dot(R, normalize(uSun)), 0.0);
          col += uSunCol * (pow(sd, 240.0) * 1.45 + pow(sd, 20.0) * 0.16);

          if (uGlow > 0.01) {
            float rip = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(t1.b * 14.0 + uT * 3.0 + g.x * 6.0), 1.4);
            float beat = 0.78 + 0.22 * sin(uT * 5.2);
            float dBar = length((vW.xz - vec2(-13.8, -2.5)) * vec2(1.0, 0.68));
            float dPierL = length(vW.xz - vec2(0.0, 2.5));
            float dStg = length((vW.xz - vec2(13.2, -6.0)) * vec2(1.0, 0.72));
            float dYachtE = length(vW.xz - vec2(21.5, 2.5));
            float dYachtW = length(vW.xz - vec2(-21.5, 4.5));
            col += vec3(1.0, 0.60, 0.30) * (exp(-dBar * 0.085) * 0.68 + exp(-dPierL * 0.07) * 0.36) * uGlow * rip;
            col += vec3(1.0, 0.26, 0.58) * exp(-dBar * 0.13) * 0.34 * uGlow * rip;
            col += vec3(0.20, 0.88, 1.0) * exp(-dStg * 0.082) * 0.70 * uGlow * rip * beat;
            col += vec3(0.14, 0.86, 0.98) * (exp(-dYachtE * 0.14) + exp(-dYachtW * 0.14)) * 0.42 * uGlow * rip;
          }

          float foamNoise = t1.b * 0.6 + t2.b * 0.4;
          float shoreWave = smoothstep(1.55, 0.0, abs(dPier - 0.25 - sin(uT * 1.8 + foamNoise * 5.0) * 0.2));
          float foam = shoreWave * smoothstep(0.36, 0.68, foamNoise + 0.18) * 0.68;
          col = mix(col, mix(vec3(0.92, 0.97, 0.99), uHor, 0.2), clamp(foam, 0.0, 0.75));

          float fg = 1.0 - exp(-pow(d * uFogD, 2.0));
          gl_FragColor = vec4(mix(col, uFogCol, clamp(fg, 0.0, 1.0)), 1.0);
        }
      `,
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 48, 48), this.waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -1.15;
    this.basinGroup.add(water);
  }

  private buildDockAndArchitecture(): void {
    this.deckMat = new THREE.MeshStandardMaterial({
      map: this.deckTex,
      roughness: 0.58,
      metalness: 0.04,
      envMapIntensity: 0.4,
    });
    this.apronMat = new THREE.MeshStandardMaterial({
      map: this.apronTex,
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.28,
    });

    const addWalkDeck = (w: number, d: number, x: number, z: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d), mat);
      m.position.set(x, -0.21, z);
      this.basinGroup.add(m);
      this.walkFloorMeshes.push(m);
    };
    addWalkDeck(14.0, 21.6, 0, 1.0, this.deckMat); // Main Basin Pier
    addWalkDeck(8.2, 16.4, -10.8, -1.6, this.deckMat); // West Velvet Deck
    addWalkDeck(7.2, 13.0, 10.2, -3.2, this.deckMat); // East Stage Jetty
    addWalkDeck(30.4, 12.2, 0, -15.5, this.apronMat); // Rear Concrete Paddock Apron

    // Seawall embankment behind the paddock
    const wallMat = new THREE.MeshStandardMaterial({ color: '#4c5660', roughness: 0.85, metalness: 0.04 });
    const shore = new THREE.Mesh(new THREE.BoxGeometry(78, 1.3, 18), wallMat);
    shore.position.set(0, -0.78, -30.2);
    this.basinGroup.add(shore);

    // Painted yellow safety stripe separating Bay 7 apron from Basin pier
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.02, 0.18),
      new THREE.MeshBasicMaterial({ color: '#f0c438' })
    );
    stripe.position.set(0, 0.012, -9.8);
    this.basinGroup.add(stripe);

    // Timber curbs along open water edges
    const timberMat = new THREE.MeshStandardMaterial({ color: '#3b2b1e', roughness: 0.76, metalness: 0.04 });
    const addCurb = (w: number, d: number, cx: number, cz: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), timberMat);
      m.position.set(cx, 0.08, cz);
      this.basinGroup.add(m);
    };
    addCurb(0.28, 5.2, -6.86, 9.2);
    addCurb(0.28, 8.4, 6.86, 7.5);
    addCurb(4.6, 0.28, -4.5, 11.66);
    addCurb(4.6, 0.28, 4.5, 11.66);
    addCurb(0.28, 16.4, -14.76, -1.6);
    addCurb(8.2, 0.28, -10.8, 6.46);
    addCurb(0.28, 13.0, 13.66, -3.2);
    addCurb(7.2, 0.28, 10.2, 3.16);

    // South Launch Ramp sloping down to your docked Miami #40 ski
    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.18, 3.4),
      new THREE.MeshStandardMaterial({ color: '#4a5560', roughness: 0.62, metalness: 0.08 })
    );
    ramp.position.set(0, -0.5, 12.9);
    ramp.rotation.x = 0.34;
    this.basinGroup.add(ramp);

    // Pilings & perimeter dock lanterns
    const pileGeo = new THREE.CylinderGeometry(0.2, 0.23, 2.5, 10);
    const capGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10);
    const capMat = new THREE.MeshStandardMaterial({ color: '#221a14', roughness: 0.45, metalness: 0.45 });
    this.lampMat = new THREE.MeshBasicMaterial({ color: '#ffcf7a' });
    const pileCoords: Array<[number, number]> = [
      [-14.9, -8.0], [-14.9, -2.0], [-14.9, 4.0], [-14.9, 6.6], [-10.8, 6.6], [-7.0, 11.4],
      [7.0, 11.4], [7.0, 6.6], [13.8, 3.2], [13.8, -2.5], [13.8, -8.2],
    ];
    pileCoords.forEach(([px, pz], idx) => {
      const p = new THREE.Mesh(pileGeo, timberMat);
      p.position.set(px, -0.25, pz);
      this.basinGroup.add(p);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(px, 1.02, pz);
      this.basinGroup.add(cap);
      if (idx % 2 === 0) {
        const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8), this.lampMat);
        bulb.position.set(px, 0.88, pz);
        this.basinGroup.add(bulb);
      }
    });

    // Overhead catenary string lights across the main pier
    const postMat = new THREE.MeshStandardMaterial({ color: '#262d34', roughness: 0.4, metalness: 0.6 });
    const wireMat = new THREE.MeshBasicMaterial({ color: '#1b2026' });
    const bulbGeo = new THREE.SphereGeometry(0.075, 6, 5);
    for (const sz of [-3.5, 3.6]) {
      for (const sx of [-6.8, 6.8]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 5.2, 6), postMat);
        pole.position.set(sx, 2.6, sz);
        this.basinGroup.add(pole);
      }
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 10; s++) {
        const u = s / 10;
        const bx = -6.8 + u * 13.6;
        const by = 5.15 - Math.sin(u * Math.PI) * 0.58;
        pts.push(new THREE.Vector3(bx, by, sz));
        if (s > 0 && s < 10) {
          const b = new THREE.Mesh(bulbGeo, this.lampMat);
          b.position.set(bx, by - 0.09, sz);
          this.basinGroup.add(b);
        }
      }
      const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.018, 4, false), wireMat);
      this.basinGroup.add(wire);
    }

    // Pulsing neon EQ bars for East Sound Stage
    const eqCols = ['#24d8e6', '#5ce8ff', '#ff5294', '#ffc62a', '#24d8e6'];
    for (let i = 0; i < 5; i++) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.24, 0.1),
        new THREE.MeshBasicMaterial({ color: eqCols[i] })
      );
      bar.position.set(11.15, 0.74, -6.2 + (i - 2) * 0.19);
      this.basinGroup.add(bar);
      this.eqBars.push({ mesh: bar, phase: i * 1.15 + 0.4 });
    }

    // Interactive Waterfront Hotspot Rings
    for (const def of WATERFRONT_HOTSPOTS) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.18, 28),
        new THREE.MeshBasicMaterial({
          color: def.color,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(def.x, 0.025, def.z);
      this.basinGroup.add(ring);

      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(1.3, 1.3, 2.0, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      proxy.position.set(def.x, 1.0, def.z);
      proxy.userData.pick = { kind: 'hotspot', id: def.id, x: def.x, z: def.z };
      this.basinGroup.add(proxy);
      this.pickTargets.push(proxy);
      this.hotspotRings.push({ def, ring, proxy });
    }

    // Load all 9 Blender-authored architectural hero assets from models/hub/*
    this.attachHubProp('marina-arch', 0, 0, -9.3, 0, 1);
    this.attachHubProp('pit-bay', -4.1, 0, -7.0, 0, 1);
    this.attachHubProp('pit-east', 3.9, 0, -7.0, 0, 1);
    this.attachHubProp('velvet-bar', -12.4, 0, -2.5, 0, 1);
    this.attachHubProp('sound-stage', 11.6, 0, -6.2, 0, 1);
    this.attachHubProp('team-hauler', 8.2, 0, -24.6, -0.16, 1);

    // 1. Café Sereno Waterfront Candlelit Bistro Dinner Table for Two (West Velvet Terrace overlooking moored yacht!)
    const serenoDinnerTable = buildCandlelitDinnerTable('#ff8e52', this.loader);
    serenoDinnerTable.position.set(-10.1, 0, 3.35);
    this.basinGroup.add(serenoDinnerTable);

    // 2. Upstairs Bay 7 Home Loft Architectural Entry Vestibule (-7.4, -13.3)
    const homePortal = new THREE.Group();
    homePortal.position.set(-7.4, 0, -13.3);
    const vestibuleMat = new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: 0.34, metalness: 0.72 });
    const portalTimberMat = new THREE.MeshStandardMaterial({ color: '#5c3c28', roughness: 0.52, metalness: 0.14 });
    const doorGlassMat = new THREE.MeshStandardMaterial({
      color: '#ffbe66',
      emissive: '#ff9642',
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.18,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 1.35), vestibuleMat);
    plinth.position.y = 0.07;
    homePortal.add(plinth);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.72, 1.05), portalTimberMat);
    housing.position.set(0, 1.50, -0.12);
    homePortal.add(housing);
    for (const cx of [-0.94, 0.94]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.76, 0.22), vestibuleMat);
      col.position.set(cx, 1.52, 0.46);
      homePortal.add(col);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.14, 0.85), vestibuleMat);
    canopy.position.set(0, 2.86, 0.24);
    homePortal.add(canopy);
    const portalDoor = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.38, 0.12), doorGlassMat);
    portalDoor.position.set(0, 1.34, 0.41);
    homePortal.add(portalDoor);
    const handleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.2, metalness: 0.9 })
    );
    handleBar.position.set(0.56, 1.18, 0.50);
    homePortal.add(handleBar);
    const portalNeon = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.08, 0.08),
      new THREE.MeshBasicMaterial({ color: '#ff5286' })
    );
    portalNeon.position.set(0, 2.75, 0.65);
    homePortal.add(portalNeon);
    const plaqueTex = (() => {
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 96;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#0c1824';
      g.fillRect(0, 0, 512, 96);
      g.strokeStyle = '#ff5286';
      g.lineWidth = 4;
      g.strokeRect(4, 4, 504, 88);
      g.fillStyle = '#fef3c7';
      g.font = 'bold 22px system-ui, -apple-system, sans-serif';
      g.textAlign = 'center';
      g.fillText('BAY 7 LOFT · PRIVATE #40 RESIDENCE', 256, 56);
      const tx = new THREE.CanvasTexture(cv);
      tx.colorSpace = THREE.SRGBColorSpace;
      return tx;
    })();
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 0.30),
      new THREE.MeshBasicMaterial({ map: plaqueTex })
    );
    plaque.position.set(0, 2.58, 0.68);
    homePortal.add(plaque);
    this.basinGroup.add(homePortal);

    // 3. Dynamic Championship WIN Transformation Props (#40 P1 Pennant Towers + Bay 7 Gold Trophy Pedestal!)
    const goldChampMat = new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.18, metalness: 0.92 });
    const poleChampMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.75 });
    for (const [bx, bz] of [
      [-2.75, 8.9],
      [2.75, 8.9],
      [-6.15, -5.1],
      [-2.15, -5.1],
    ] as const) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.8, 8), poleChampMat);
      p.position.set(bx, 1.9, bz);
      this.winPropsGroup.add(p);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldChampMat);
      finial.position.set(bx, 3.86, bz);
      this.winPropsGroup.add(finial);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.65, 0.03), this.winBannerMat);
      flag.position.set(bx + (bx < 0 ? 0.4 : -0.4), 2.85, bz);
      this.winPropsGroup.add(flag);
      const goldTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.10, 0.04),
        new THREE.MeshBasicMaterial({ color: '#ffc62a' })
      );
      goldTrim.position.set(bx + (bx < 0 ? 0.4 : -0.4), 3.65, bz);
      this.winPropsGroup.add(goldTrim);
    }
    // Bay 7 Winner's Trophy Pedestal & Real 3D Gold Championship Cup
    const winPed = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.40, 0.96, 16), poleChampMat);
    winPed.position.set(-2.55, 0.48, -5.5);
    this.winPropsGroup.add(winPed);
    const winTrophyAnchor = new THREE.Group();
    winTrophyAnchor.position.set(-2.55, 0.96, -5.5);
    this.winPropsGroup.add(winTrophyAnchor);
    this.loader
      .loadAsync('/models/trophy/model.json')
      .then(gl => {
        const tm = gl.scene;
        tm.traverse(o => {
          if (!(o as THREE.Mesh).isMesh) return;
          const std = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (std && std.isMeshStandardMaterial) {
            if (std.map) std.map.colorSpace = THREE.SRGBColorSpace;
            if (this.envTex) std.envMap = this.envTex;
            std.envMapIntensity = 0.85;
          }
        });
        const bb = new THREE.Box3().setFromObject(tm);
        const sc = 0.56 / Math.max(0.1, bb.getSize(new THREE.Vector3()).y);
        tm.scale.setScalar(sc);
        const bb2 = new THREE.Box3().setFromObject(tm);
        const c2 = bb2.getCenter(new THREE.Vector3());
        tm.position.set(-c2.x, -bb2.min.y, -c2.z);
        winTrophyAnchor.add(tm);
      })
      .catch(() => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.24, 12), goldChampMat);
        stem.position.y = 0.12;
        winTrophyAnchor.add(stem);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.09, 0.36, 16), goldChampMat);
        bowl.position.y = 0.38;
        winTrophyAnchor.add(bowl);
      });
    this.winPropsGroup.visible = false;
    this.basinGroup.add(this.winPropsGroup);

    // 4. Dynamic Race LOSS / Hull-Crunch Props at Bay 7 (Hazard Cones + Diagnostic Tool Crate!)
    const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.42 });
    const coneBandMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    for (const [cx, cz] of [
      [-5.6, -3.5],
      [-3.1, -3.5],
      [-5.8, -5.4],
      [-3.0, -5.4],
    ] as const) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.56, 12), coneMat);
      cone.position.set(cx, 0.28, cz);
      this.lossPropsGroup.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 12), coneBandMat);
      band.position.set(cx, 0.30, cz);
      this.lossPropsGroup.add(band);
    }
    const toolChest = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.54, 0.48),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.55 })
    );
    toolChest.position.set(-4.4, 0.27, -5.35);
    this.lossPropsGroup.add(toolChest);
    this.lossPropsGroup.visible = false;
    this.basinGroup.add(this.lossPropsGroup);

    // Dual Art-Deco Miami Bayfront Skyline clusters across the bay
    this.loadHubProp('miami-skyline').then(src => {
      for (const cfg of [
        { x: -24, y: -1.4, z: -82, ry: -0.06, sx: 1.05, sy: 0.84 },
        { x: 24, y: -1.4, z: -86, ry: 0.14, sx: 1.04, sy: 0.78 },
      ]) {
        const cl = src.clone(true);
        cl.position.set(cfg.x, cfg.y, cfg.z);
        cl.rotation.y = cfg.ry;
        cl.scale.set(cfg.sx, cfg.sy, 1.0);
        this.basinGroup.add(cl);
      }
    }).catch(() => {});

    // Moored Biscayne Bay luxury yachts bobbing gently off east & west slips
    this.loadHubProp('marina-yacht').then(src => {
      for (const cfg of [
        { x: 21.5, z: 2.5, ry: -2.4, sc: 1.16, ph: 0.4 },
        { x: -21.5, z: 4.5, ry: 2.3, sc: 0.92, ph: 2.2 },
      ]) {
        const cl = src.clone(true);
        cl.position.set(cfg.x, -1.12, cfg.z);
        cl.rotation.y = cfg.ry;
        cl.scale.setScalar(cfg.sc);
        this.basinGroup.add(cl);
        this.yachts.push({ obj: cl, baseY: -1.12, phase: cfg.ph });
      }
    }).catch(() => {});

    // Swaying coastal palms lining the seawall and waterfront corners
    this.loadHubProp('coastal-palm').then(src => {
      const spots: Array<[number, number, number, number]> = [
        [-15.8, -11.5, 1.05, 0.2],
        [-15.4, -19.8, 1.15, 1.4],
        [-9.2, -23.4, 1.1, 2.3],
        [15.6, -11.2, 1.08, 0.9],
        [15.2, -19.6, 1.18, 2.8],
        [-14.2, 5.4, 0.92, 3.6],
        [13.2, 2.2, 0.9, 4.4],
      ];
      for (const [x, z, sc, ry] of spots) {
        const cl = src.clone(true);
        cl.position.set(x, -0.05, z);
        cl.rotation.y = ry;
        cl.scale.setScalar(sc);
        this.basinGroup.add(cl);
        this.palms.push({ obj: cl, phase: ry * 1.7 });
      }
    }).catch(() => {});

    // Your docked Miami #40 Ski floating right beside the South Launch Slip!
    this.dockedSki.position.set(0, -1.04, 14.0);
    this.dockedSki.rotation.y = 0.28;
    this.basinGroup.add(this.dockedSki);
    this.loader.load('/models/ski-miami/model.json', gl => {
      const m = gl.scene;
      m.traverse(o => {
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
            if (this.envTex) {
              std.envMap = this.envTex;
              std.envMapIntensity = 0.85;
            }
          }
        }
      });
      const box = new THREE.Box3().setFromObject(m);
      const sz = box.getSize(new THREE.Vector3());
      const sc = 3.25 / Math.max(0.2, Math.max(sz.x, sz.z));
      m.scale.setScalar(sc);
      const box2 = new THREE.Box3().setFromObject(m);
      const ctr = box2.getCenter(new THREE.Vector3());
      m.position.set(-ctr.x, -box2.min.y, -ctr.z);
      this.dockedSki.add(m);
    });
  }

  private loadHubProp(name: string): Promise<THREE.Group> {
    const cached = this.propCache.get(name);
    if (cached) return cached;
    const p = this.loader.loadAsync(`/models/hub/${name}/model.json`).then(gl => {
      const root = gl.scene;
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
              std.envMapIntensity = 0.52;
            }
          }
        }
      });
      return root;
    });
    this.propCache.set(name, p);
    return p;
  }

  private attachHubProp(name: string, x: number, y: number, z: number, ry: number, scale: number): void {
    this.loadHubProp(name)
      .then(src => {
        const cl = src.clone(true);
        cl.position.set(x, y, z);
        cl.rotation.y = ry;
        cl.scale.setScalar(scale);
        this.basinGroup.add(cl);
      })
      .catch(() => {});
  }

  private async loadGlbWithFallback(urls: string[]): Promise<{ gl: Awaited<ReturnType<GLTFLoader['loadAsync']>>; usedUrl: string }> {
    let lastErr: unknown;
    for (const u of urls) {
      try {
        const gl = await this.loader.loadAsync(u);
        return { gl, usedUrl: u };
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error('Failed to load model');
  }

  private loadPersonAsset(
    modelId: string,
    gender: 'male' | 'female',
    lod: PersonLod = '25k',
    heightOverride?: number
  ): Promise<LoadedPersonAsset> {
    const targetH = heightOverride ?? (gender === 'male' ? 1.84 : 1.74);
    const key = `${modelId}:${gender}:${lod}:${targetH.toFixed(2)}`;
    const cached = this.personCache.get(key);
    if (cached) return cached;
    const urls =
      lod === '12k'
        ? [
            `/models/people-lod/${modelId}/12k/model.json`,
            `/models/people-lod/${modelId}/25k/model.json`,
            `/models/people/${modelId}/model.json`,
          ]
        : lod === '25k'
          ? [`/models/people-lod/${modelId}/25k/model.json`, `/models/people/${modelId}/model.json`]
          : [`/models/people/${modelId}/model.json`];

    const p = this.loadGlbWithFallback(urls).then(({ gl }) => {
      const root = gl.scene;
      prepCharacterMaterials(root, this.envTex, this.maxAniso);
      root.updateMatrixWorld(true);
      let bMinY = Infinity;
      let bMaxY = -Infinity;
      const bv = new THREE.Vector3();
      root.traverse(o => {
        if ((o as THREE.Bone).isBone) {
          bv.setFromMatrixPosition(o.matrixWorld);
          if (bv.y < bMinY) bMinY = bv.y;
          if (bv.y > bMaxY) bMaxY = bv.y;
        }
      });
      let sc = 1;
      let yOff = 0;
      if (Number.isFinite(bMinY) && bMaxY - bMinY > 0.4) {
        const footPad = Math.max(0, bMinY);
        const h = Math.max(0.5, bMaxY - bMinY + footPad);
        sc = targetH / h;
        yOff = -(bMinY - footPad) * sc;
      }
      return { scene: root, clips: gl.animations || [], scale: sc, yOffset: yOff };
    });
    this.personCache.set(key, p);
    return p;
  }

  public applySlotAtmosphere(slot: SlotId): void {
    const pal = SLOT_PALETTES[slot] || SLOT_PALETTES.a;
    this.fog.color.set(pal.hor);
    this.fog.density = pal.fog;

    this.sunLight.position.set(pal.sun[0] * 40, pal.sun[1] * 40, pal.sun[2] * 40);
    this.sunLight.color.set(pal.sunCol || '#fff4de');
    this.sunLight.intensity = (pal.sunI ?? 0.85) * 1.95;
    this.hemiLight.color.set(pal.ambientTint);
    this.hemiLight.groundColor.set(characterGroundBounceHex(slot));
    this.hemiLight.intensity = (pal.hemiI ?? 0.85) * 1.18;
    this.rimLight.position.set(-pal.sun[0] * 30, 18, -pal.sun[2] * 30);
    this.rimLight.color.set(slot === 'n' ? '#46e2ff' : slot === 'e' ? '#ff8498' : '#b4e4ff');
    this.rimLight.intensity = slot === 'n' ? 1.12 : slot === 'e' ? 0.50 : 0.36;

    this.skyMat.uniforms.uTop.value.set(pal.skyTop);
    this.skyMat.uniforms.uBot.value.set(pal.skyBot);
    this.skyMat.uniforms.uSunDir.value.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
    this.skyMat.uniforms.uSunCol.value.set(pal.sunCol || '#fff4de');
    this.skyMat.uniforms.uNight.value = slot === 'n' ? 1.0 : slot === 'e' ? 0.35 : 0.0;

    this.waterMat.uniforms.uDeep.value.set(pal.deep);
    this.waterMat.uniforms.uShal.value.set(pal.shal);
    this.waterMat.uniforms.uZen.value.set(pal.zen);
    this.waterMat.uniforms.uHor.value.set(pal.hor);
    this.waterMat.uniforms.uSun.value.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
    this.waterMat.uniforms.uSunCol.value.set(pal.sunCol || '#fff4de');
    this.waterMat.uniforms.uFogCol.value.set(pal.hor);
    this.waterMat.uniforms.uFogD.value = pal.fog;
    this.waterMat.uniforms.uGlow.value = pal.glow;

    this.deckMat.roughness = pal.deckRough;
    this.deckMat.envMapIntensity = pal.deckEnv;
    this.apronMat.roughness = pal.deckRough + 0.14;
    this.lampMat.color.set(slot === 'n' || slot === 'e' ? '#ffd078' : '#e8eef2');

    if (this.envTex) this.envTex.dispose();
    this.envTex = buildCoastalEnv(this.renderer, pal);
    this.scene.environment = this.envTex;
    this.syncSandbarAtmosphere(slot);
    this.syncStiltsvilleAtmosphere(slot);
    this.syncHomeAtmosphere(slot);
    this.syncWorldState();
  }

  private syncHomeAtmosphere(slot: SlotId): void {
    if (!this.homeRig) return;
    const pal = SLOT_PALETTES[slot] || SLOT_PALETTES.e;
    const wm = this.homeRig.waterMat;
    wm.uniforms.uDeep.value.set(pal.deep);
    wm.uniforms.uShal.value.set(pal.shal);
    wm.uniforms.uZen.value.set(pal.zen);
    wm.uniforms.uHor.value.set(pal.hor);
    wm.uniforms.uSun.value.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
    wm.uniforms.uSunCol.value.set(pal.sunCol || '#fff4de');
    wm.uniforms.uFogCol.value.set(pal.hor);
    wm.uniforms.uFogD.value = pal.fog * 0.88;
    wm.uniforms.uGlow.value = Math.max(0.32, pal.glow);
  }

  /** Physically transforms The Basin & Your 3D Home Loft based on Race Wins, Trophies, Mementos, & Hull Damage! */
  public syncWorldState(): void {
    const st = this.bridge.state;
    const fac = st.sponsor;
    this.winBannerMat.color.set(fac === 'vos' ? '#e11d48' : fac === 'boyd' ? '#10b981' : '#24d8e6');
    const hasWins = (st.racesWon || 0) > 0 || Boolean(st.flags['mia_nico_dawn_won']);
    this.winPropsGroup.visible = hasWins && (st.lossStreak || 0) < 2;
    this.lossPropsGroup.visible = (st.hullCondition ?? 100) < 88 || (st.lossStreak || 0) > 0;
    if (this.homeRig) {
      this.homeRig.syncProgress(st.homeTier || 1, st.trophies || [], st.homeMementos || []);
    }
  }

  private syncStiltsvilleAtmosphere(slot: SlotId): void {
    if (!this.stiltsvilleRig) return;
    const pal = SLOT_PALETTES[slot] || SLOT_PALETTES.e;
    const wm = this.stiltsvilleRig.waterMat;
    wm.uniforms.uDeep.value.set(pal.deep);
    wm.uniforms.uShal.value.set(pal.shal);
    wm.uniforms.uZen.value.set(pal.zen);
    wm.uniforms.uHor.value.set(pal.hor);
    wm.uniforms.uSun.value.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
    wm.uniforms.uSunCol.value.set(pal.sunCol || '#fff4de');
    wm.uniforms.uFogCol.value.set(pal.hor);
    wm.uniforms.uFogD.value = pal.fog * 0.90;
    wm.uniforms.uGlow.value = pal.glow;
  }

  private syncSandbarAtmosphere(slot: SlotId): void {
    if (!this.sandbarRig) return;
    const pal = SLOT_PALETTES[slot] || SLOT_PALETTES.a;
    const wm = this.sandbarRig.waterMat;
    wm.uniforms.uDeep.value.set(pal.deep);
    wm.uniforms.uShal.value.set(pal.shal);
    wm.uniforms.uZen.value.set(pal.zen);
    wm.uniforms.uHor.value.set(pal.hor);
    wm.uniforms.uSun.value.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
    wm.uniforms.uSunCol.value.set(pal.sunCol || '#fff4de');
    wm.uniforms.uFogCol.value.set(pal.hor);
    wm.uniforms.uFogD.value = pal.fog * 0.92;
    wm.uniforms.uGlow.value = pal.glow;

    // Yacht party spotlight cones glow gently at Sunset and pop at Night!
    const beamOp = slot === 'n' ? 0.16 : slot === 'e' ? 0.09 : 0.015;
    for (const b of this.sandbarRig.partyBeams) {
      (b.material as THREE.MeshBasicMaterial).opacity = beamOp;
      b.visible = beamOp > 0.02;
    }
  }

  public getLocation(): WorldLocationId {
    return this.location;
  }

  public presentCastIds(): string[] {
    return this.npcs.map(n => n.cast.id);
  }

  public activeCastList(): Array<{ cast: CastDef; spot: WaterfrontSpot; isObjective: boolean }> {
    return this.npcs.map(n => ({
      cast: n.cast,
      spot: { ...n.spot, x: n.x, z: n.z },
      isObjective: n.isObjective,
    }));
  }

  private groundY(x: number, z: number): number {
    if (this.location === 'home') return homeGroundY(x, z);
    if (this.location === 'sandbar') return sandbarGroundY(x, z);
    if (this.location === 'stiltsville') return stiltsvilleGroundY(x, z);
    return 0;
  }

  private canWalk(x: number, z: number): boolean {
    if (this.location === 'home') return isInsideHomeWalkable(x, z);
    if (this.location === 'sandbar') return isInsideSandbarWalkable(x, z);
    if (this.location === 'stiltsville') return isInsideStiltsvilleWalkable(x, z);
    return isInsideWalkable(x, z);
  }

  public cancelPendingSceneTimers(): void {
    for (const id of this.pendingSceneTimers) window.clearTimeout(id);
    this.pendingSceneTimers = [];
  }

  private scheduleSceneTimer(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      this.pendingSceneTimers = this.pendingSceneTimers.filter(t => t !== id);
      fn();
    }, ms);
    this.pendingSceneTimers.push(id);
  }

  public getAudioContextInfo(): {
    location: WorldLocationId;
    musicActive: boolean;
    djProximity01: number;
  } {
    const loc = this.location;
    if (loc === 'home') {
      return { location: loc, musicActive: Boolean(this.homeRig?.musicPlaying), djProximity01: 0 };
    }
    if (loc === 'sandbar') {
      // Gold Coast 115 aft DJ booth sits near (0, 12.25)
      const d = Math.hypot(this.heroX - 0, this.heroZ - 12.25);
      return { location: loc, musicActive: false, djProximity01: clamp(1 - d / 18, 0, 1) };
    }
    if (loc === 'basin') {
      // Basin East Jetty Sound Stage sits near (10.2, -3.2)
      const d = Math.hypot(this.heroX - 10.2, this.heroZ - -3.2);
      return { location: loc, musicActive: false, djProximity01: clamp(1 - d / 16, 0, 1) };
    }
    return { location: loc, musicActive: false, djProximity01: 0 };
  }

  public setLocation(loc: WorldLocationId, spawn?: { x: number; z: number; yaw?: number }): void {
    this.cancelPendingSceneTimers();
    if (loc === 'sandbar' && !this.sandbarRig) {
      this.sandbarRig = buildSandbarWorld(
        this.loader,
        this.waterNoiseTex,
        this.maxAniso,
        () => this.envTex,
        name => this.loadHubProp(name)
      );
      const sbDinner = buildCandlelitDinnerTable('#ff9c5a', this.loader);
      sbDinner.position.set(1.55, 0.78, 9.4);
      this.sandbarRig.group.add(sbDinner);
      this.scene.add(this.sandbarRig.group);
      this.syncSandbarAtmosphere(this.bridge.state.slot);
    } else if (loc === 'stiltsville' && !this.stiltsvilleRig) {
      this.stiltsvilleRig = buildStiltsvilleWorld(
        this.loader,
        this.waterNoiseTex,
        this.maxAniso,
        () => this.envTex,
        name => this.loadHubProp(name)
      );
      const stDinner = buildCandlelitDinnerTable('#ff9c5a', this.loader);
      stDinner.position.set(2.1, 1.45, 5.1);
      this.stiltsvilleRig.group.add(stDinner);
      this.scene.add(this.stiltsvilleRig.group);
      this.syncStiltsvilleAtmosphere(this.bridge.state.slot);
    } else if (loc === 'home' && !this.homeRig) {
      this.homeRig = buildHomeWorld(
        this.loader,
        this.waterNoiseTex,
        this.maxAniso,
        () => this.envTex,
        name => this.loadHubProp(name)
      );
      this.scene.add(this.homeRig.group);
      this.syncHomeAtmosphere(this.bridge.state.slot);
    }

    if (loc === 'home' && this.companionNpcId && !this.bridge.isLockedOut(this.companionNpcId).locked) {
      this.bridge.setHomeGuest(this.companionNpcId);
    }

    this.location = loc;
    this.basinGroup.visible = loc === 'basin';
    if (this.sandbarRig) this.sandbarRig.group.visible = loc === 'sandbar';
    if (this.stiltsvilleRig) this.stiltsvilleRig.group.visible = loc === 'stiltsville';
    if (this.homeRig) this.homeRig.group.visible = loc === 'home';

    this.seatedScene = null;
    this.actionCam = null;
    this.talkTargetId = null;
    this.walkGoal = null;
    this.walkTargetRing.visible = false;
    this.syncWorldState();

    if (loc === 'home') {
      this.heroX = spawn?.x ?? 0.0;
      this.heroZ = spawn?.z ?? -3.2;
      this.heroYaw = spawn?.yaw ?? 0.0;
      this.camYaw = 0.04;
      this.camPitch = 0.24;
    } else if (loc === 'sandbar') {
      this.heroX = spawn?.x ?? 0.0;
      this.heroZ = spawn?.z ?? -9.6;
      this.heroYaw = spawn?.yaw ?? 0.0;
      this.camYaw = 0.05;
      this.camPitch = 0.21;
    } else if (loc === 'stiltsville') {
      this.heroX = spawn?.x ?? 0.0;
      this.heroZ = spawn?.z ?? -1.6;
      this.heroYaw = spawn?.yaw ?? 0.0;
      this.camYaw = 0.04;
      this.camPitch = 0.20;
    } else {
      this.heroX = spawn?.x ?? 0.0;
      this.heroZ = spawn?.z ?? 1.6;
      this.heroYaw = spawn?.yaw ?? 0.0;
      this.camYaw = 0.08;
      this.camPitch = 0.24;
    }
    this.heroGroup.position.set(this.heroX, this.groundY(this.heroX, this.heroZ), this.heroZ);
    this.heroGroup.rotation.y = this.heroYaw;
    this.snapCamera();
    this.syncCastForCurrentSlot();
  }

  public syncHeroOutfit(outfit: HeroOutfitId): void {
    if (this.heroOutfitLoaded === outfit) return;
    this.heroOutfitLoaded = outfit;
    const gender: 'male' | 'female' = outfit.startsWith('hero-f') ? 'female' : 'male';
    const want = outfit;
    this.loadPersonAsset(outfit, gender, 'full')
      .then(asset => {
        if (this.heroOutfitLoaded !== want) return;
        if (this.heroRig) {
          this.heroGroup.remove(this.heroRig);
          this.heroRig = null;
          this.heroRigData = null;
        }
        const clone = SkeletonUtils.clone(asset.scene);
        clone.scale.setScalar(asset.scale);
        clone.position.y = asset.yOffset;
        clone.userData.baseY = asset.yOffset;
        this.heroGroup.add(clone);
        this.heroRig = clone;

        const walkClip = asset.clips.find(c => /walk/i.test(c.name)) || asset.clips[0];
        const runClip = asset.clips.find(c => /run/i.test(c.name)) || walkClip;
        const danceClip = asset.clips.find(c => /dance/i.test(c.name)) || null;
        // Extract natural planted standing pose with relaxed arms before attaching persistent mixer
        this.heroRigData = extractIdleRigData(clone, walkClip);

        const mixer = new THREE.AnimationMixer(clone);
        this.heroMixer = mixer;
        this.heroWalkAct = walkClip ? mixer.clipAction(walkClip) : null;
        this.heroRunAct = runClip ? mixer.clipAction(runClip) : null;
        this.heroDanceAct = danceClip ? mixer.clipAction(danceClip) : null;
        if (this.heroWalkAct) {
          this.heroWalkAct.play();
          this.heroWalkAct.setEffectiveWeight(1.0);
        }
        if (this.heroRunAct && this.heroRunAct !== this.heroWalkAct) {
          this.heroRunAct.play();
          this.heroRunAct.setEffectiveWeight(0.0);
        }
        if (this.heroDanceAct) {
          this.heroDanceAct.play();
          this.heroDanceAct.setEffectiveWeight(0.0);
        }
      })
      .catch(() => {});
  }

  private attachNpcRig(rec: ActiveNpc, asset: LoadedPersonAsset, idx: number): void {
    if (rec.rigRoot) {
      rec.group.remove(rec.rigRoot);
      rec.rigRoot = null;
    }
    const cl = SkeletonUtils.clone(asset.scene);
    cl.scale.setScalar(asset.scale);
    cl.position.y = asset.yOffset;
    cl.userData.baseY = asset.yOffset;
    rec.group.add(cl);
    rec.rigRoot = cl;
    const danceClip = asset.clips.find(c => /dance/i.test(c.name)) || null;
    const walkClip = asset.clips.find(c => /walk/i.test(c.name)) || asset.clips[0] || null;
    const runClip = asset.clips.find(c => /run/i.test(c.name)) || walkClip;
    rec.rigData = extractIdleRigData(cl, walkClip || undefined);

    const mixer = new THREE.AnimationMixer(cl);
    rec.mixer = mixer;
    rec.walkAct = walkClip ? mixer.clipAction(walkClip) : null;
    rec.runAct = runClip && runClip !== walkClip ? mixer.clipAction(runClip) : null;
    rec.danceAct = danceClip ? mixer.clipAction(danceClip) : null;
    rec.isDancing = Boolean(rec.spot.preferDance && rec.danceAct);

    if (rec.walkAct) {
      rec.walkAct.play();
      rec.walkAct.setEffectiveWeight(0.0);
    }
    if (rec.runAct) {
      rec.runAct.play();
      rec.runAct.setEffectiveWeight(0.0);
    }
    if (rec.danceAct) {
      rec.danceAct.play();
      rec.danceAct.setEffectiveTimeScale(0.76);
      rec.danceAct.setEffectiveWeight(rec.isDancing ? 1.0 : 0.0);
    }
    if (rec.isDancing) {
      mixer.update((idx * 0.67) % 2.4);
    }
  }

  public syncCastForCurrentSlot(): void {
    let homeArrival: { guest: CastDef | null; justArrived: boolean } = { guest: null, justArrived: false };
    if (this.location === 'home') {
      homeArrival = this.bridge.activateScheduledHomeGuest();
    }

    const obj = this.bridge.getObjective();
    const present: Array<{ cast: CastDef; spot: WaterfrontSpot; isObjective: boolean }> =
      this.location === 'home'
        ? homeArrival.guest
          ? [
              {
                cast: homeArrival.guest,
                spot: {
                  x: -1.05,
                  z: 0.95,
                  yaw: -2.85,
                  zone: 'bar',
                  zoneLabel: 'At Your Loft',
                },
                isObjective: false,
              },
            ]
          : []
        : this.location === 'sandbar'
          ? SANDBAR_CAST_SPOTS.flatMap(entry => {
              if (this.bridge.state.homeGuestId === entry.id) return [];
              const c = this.bridge.getCast(entry.id);
              return c ? [{ cast: c, spot: entry.spot, isObjective: entry.id === 'chloe' || entry.id === 'amara' }] : [];
            })
          : this.location === 'stiltsville'
            ? STILTSVILLE_CAST_SPOTS.flatMap(entry => {
                const isObj =
                  obj.targetLocation === 'stiltsville' && obj.targetNpcId
                    ? obj.targetNpcId === entry.id
                    : entry.id === 'boyd' || entry.id === 'camille';
                if (!isObj && this.bridge.state.homeGuestId === entry.id) return [];
                if (!isObj && entry.id === 'rory' && this.bridge.state.flags['mia_boyd_fixed']) return [];
                const c = this.bridge.getCast(entry.id);
                return c ? [{ cast: c, spot: entry.spot, isObjective: isObj }] : [];
              })
            : [...this.bridge.presentOnWaterfront()];

    // If an active companion is walking with you, keep them physically by your side across time slots & 3D worlds!
    if (this.companionNpcId && !this.bridge.isLockedOut(this.companionNpcId).locked) {
      if (!present.some(p => p.cast.id === this.companionNpcId)) {
        const compCast = this.bridge.getCast(this.companionNpcId);
        if (compCast) {
          const cx = this.canWalk(this.heroX + 1.25, this.heroZ - 0.6) ? this.heroX + 1.25 : this.heroX;
          const cz = this.canWalk(cx, this.heroZ - 0.6) ? this.heroZ - 0.6 : this.heroZ;
          present.push({
            cast: compCast,
            spot: { x: cx, z: cz, yaw: this.heroYaw, zone: 'basin', zoneLabel: 'With You' },
            isObjective: false,
          });
        }
      }
    } else if (this.companionNpcId && this.bridge.isLockedOut(this.companionNpcId).locked) {
      this.companionNpcId = null;
    }

    const lockSig = present.map(p => (this.bridge.isLockedOut(p.cast.id).locked ? `${p.cast.id}!` : p.cast.id)).join(',');
    const homeGuestSig = this.location === 'home' ? this.bridge.state.homeGuestId || 'solo' : '';
    const objSig = `${obj.targetLocation || ''}:${obj.targetNpcId || ''}`;
    const key = `${this.location}:${this.bridge.state.slot}:${this.bridge.state.openingStep}:${objSig}:${this.companionNpcId || ''}:${homeGuestSig}:${lockSig}:${present.map(p => (p.isObjective ? '*' : '')).join('')}`;
    if (key === this.loadedSlotKey) {
      if (this.location === 'home' && homeArrival.justArrived && homeArrival.guest) {
        const gRec = this.npcs.find(n => n.cast.id === homeArrival.guest!.id);
        if (gRec) {
          gRec.gesture = { kind: homeArrival.guest.romance ? 'flirt' : 'greet', t: 0, dur: 2.6 };
          gRec.speechBubble = {
            text: `"Door was unlocked — made myself at home! Come over here."`,
            until: this.clock + 5.5,
            tone: 'warm',
          };
        }
      }
      return;
    }
    this.loadedSlotKey = key;

    // Clear previous NPC visual containers & proxies cleanly
    for (const n of this.npcs) {
      this.npcContainer.remove(n.group);
      this.scene.remove(n.proxy);
      n.ring.geometry.dispose();
      (n.ring.material as THREE.Material).dispose();
      n.proxy.geometry.dispose();
      (n.proxy.material as THREE.Material).dispose();
      if (n.beacon) {
        n.beacon.geometry.dispose();
        (n.beacon.material as THREE.Material).dispose();
      }
    }
    this.npcs = [];
    this.npcPickTargets = [];

    present.forEach(({ cast, spot, isObjective }, idx) => {
      const isHomeGuest = this.location === 'home' && this.bridge.state.homeGuestId === cast.id;
      const isComp = this.companionNpcId === cast.id && !isHomeGuest;
      const isCold = this.bridge.isLockedOut(cast.id).locked;
      let sx = spot.x;
      let sz = spot.z;
      if (isComp) {
        const tx = this.heroX + Math.cos(this.heroYaw) * 1.18 - Math.sin(this.heroYaw) * 0.75;
        const tz = this.heroZ - Math.sin(this.heroYaw) * 1.18 - Math.cos(this.heroYaw) * 0.75;
        if (this.canWalk(tx, tz)) {
          sx = tx;
          sz = tz;
        }
      }
      const gy = this.groundY(sx, sz);
      const g = new THREE.Group();
      g.position.set(sx, gy, sz);
      g.rotation.y = spot.yaw;

      const showBeacon =
        isObjective &&
        (this.location === 'basin' || (this.location === 'stiltsville' && obj.targetLocation === 'stiltsville'));
      const ringColor = isCold
        ? '#60a5fa'
        : isHomeGuest
          ? '#ff5286'
          : isComp
            ? '#2de08b'
            : showBeacon
              ? '#ffc62a'
              : cast.accent;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(isHomeGuest ? 0.18 : 0.58, isHomeGuest ? 0.24 : 0.72, 24),
        new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: isHomeGuest ? 0.22 : showBeacon || isComp ? 0.84 : 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.visible = this.location !== 'home';
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      g.add(ring);

      let beacon: THREE.Mesh | null = null;
      if (showBeacon) {
        beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.22, 0),
          new THREE.MeshBasicMaterial({ color: '#ffc62a' })
        );
        beacon.position.y = 2.25;
        g.add(beacon);
      }

      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.9, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      proxy.position.set(sx, gy + 0.95, sz);
      proxy.userData.pick = { kind: 'npc', id: cast.id, x: sx, z: sz };
      this.scene.add(proxy);
      this.npcPickTargets.push(proxy);
      this.npcContainer.add(g);

      // Highlighted headliners, active companions & houseguests load full crisp meshes immediately
      const initialLod: PersonLod = isObjective || isComp || isHomeGuest || this.location === 'home' ? 'full' : '12k';
      const rec: ActiveNpc = {
        cast,
        spot,
        x: sx,
        z: sz,
        speed: 0,
        mode: isCold ? 'cold' : isComp ? 'follow' : 'idle',
        goal: null,
        gesture: isHomeGuest
          ? { kind: cast.romance ? 'flirt' : 'greet', t: 0, dur: 2.6 }
          : null,
        speechBubble: isHomeGuest
          ? {
              text: homeArrival.justArrived
                ? `"Door was unlocked — made myself at home! Come over here."`
                : `"Best view in Miami right here in your loft."`,
              until: this.clock + 5.5,
              tone: 'warm',
            }
          : null,
        peerId: null,
        celebrateUntil: 0,
        isObjective: showBeacon,
        lod: initialLod,
        group: g,
        rigRoot: null,
        rigData: null,
        isDancing: false,
        mixer: null,
        walkAct: null,
        runAct: null,
        danceAct: null,
        beacon,
        ring,
        proxy,
        yaw: spot.yaw,
        baseYaw: spot.yaw,
        phase: idx * 1.37,
      };
      this.npcs.push(rec);

      const snapKey = key;
      this.loadPersonAsset(cast.model3d, cast.gender, initialLod, cast.height)
        .then(asset => {
          if (this.loadedSlotKey !== snapKey) return;
          if (rec.lod !== initialLod && rec.rigRoot) return;
          this.attachNpcRig(rec, asset, idx);
        })
        .catch(() => {});
    });
  }

  private syncNpcRingTint(rec: ActiveNpc): void {
    const mat = rec.ring.material as THREE.MeshBasicMaterial;
    if (rec.mode === 'cold' || this.bridge.isLockedOut(rec.cast.id).locked) {
      mat.color.set('#60a5fa');
      mat.opacity = 0.65;
    } else if (this.companionNpcId === rec.cast.id) {
      mat.color.set('#2de08b');
      mat.opacity = 0.85;
    } else if (rec.isObjective) {
      mat.color.set('#ffc62a');
      mat.opacity = 0.78;
    } else {
      mat.color.set(rec.cast.accent);
      mat.opacity = 0.44;
    }
  }

  public getCompanionId(): string | null {
    return this.companionNpcId;
  }

  public setCompanion(npcId: string | null, bubbleText?: string): void {
    const prevId = this.companionNpcId;
    this.companionNpcId = npcId;
    if (prevId && prevId !== npcId) {
      const prev = this.npcs.find(n => n.cast.id === prevId);
      if (prev && prev.mode === 'follow') {
        prev.mode = 'idle';
        prev.goal = null;
        this.syncNpcRingTint(prev);
      }
    }
    if (!npcId) return;
    const rec = this.npcs.find(n => n.cast.id === npcId);
    if (rec) {
      rec.mode = 'follow';
      rec.goal = null;
      rec.peerId = null;
      rec.gesture = { kind: 'warm', t: 0, dur: 2.0 };
      if (bubbleText) {
        rec.speechBubble = { text: bubbleText, until: this.clock + 4.4, tone: 'hype' };
      }
      this.syncNpcRingTint(rec);
    }
  }

  /** Frames an in-world speaker during a Story Cutscene Beat so you see them react live in 3D above the card! */
  public focusSpeakerForBeat(npcId: string | null, bubbleText?: string): boolean {
    if (!npcId) {
      this.setTalkTarget(null);
      return false;
    }
    const rec = this.npcs.find(n => n.cast.id === npcId);
    if (!rec) return false;
    // Move Hero within natural 1.7m conversation distance if further away on the pier
    const d = Math.hypot(rec.x - this.heroX, rec.z - this.heroZ);
    if (d > 2.6 || d < 0.95) {
      const ang = d > 0.2 ? Math.atan2(this.heroX - rec.x, this.heroZ - rec.z) : rec.baseYaw;
      const hx = rec.x + Math.sin(ang) * 1.65;
      const hz = rec.z + Math.cos(ang) * 1.65;
      if (this.canWalk(hx, hz)) {
        this.heroX = hx;
        this.heroZ = hz;
      }
    }
    this.setTalkTarget(npcId);
    this.triggerNpcReaction(npcId, 'bold', bubbleText);
    return true;
  }

  /** Plays immediate physical body-language reaction + optional 3D speech bubble on an NPC. */
  public triggerNpcReaction(npcId: string, kind: NpcReactionKind, bubbleText?: string): void {
    const rec = this.npcs.find(n => n.cast.id === npcId);
    if (!rec) return;
    const dur = kind === 'refuse' || kind === 'cold' ? 2.6 : kind === 'flirt' || kind === 'hype' ? 2.4 : 1.9;
    rec.gesture = { kind, t: 0, dur };
    if (bubbleText) {
      const tone = kind === 'refuse' || kind === 'cold' ? 'cold' : kind === 'hype' || kind === 'bold' ? 'hype' : 'warm';
      rec.speechBubble = { text: bubbleText, until: this.clock + 4.0, tone };
    }

    const dx = this.heroX - rec.x;
    const dz = this.heroZ - rec.z;
    const d = Math.hypot(dx, dz);
    if (kind === 'flirt' || kind === 'warm') {
      // Physically step 0.26m closer into your space!
      if (d > 1.22 && d < 4.0) {
        const nx = rec.x + (dx / d) * 0.26;
        const nz = rec.z + (dz / d) * 0.26;
        if (this.canWalk(nx, nz)) {
          rec.goal = { x: nx, z: nz, speed: 1.15 };
        }
      }
    } else if (kind === 'refuse' || kind === 'cold') {
      // Physically recoil / step backward; reserve locked-out blue 'cold' state strictly for 'cold' lockouts
      rec.mode = kind === 'cold' ? 'cold' : 'idle';
      this.syncNpcRingTint(rec);
      const stepDist = kind === 'cold' ? 0.52 : 0.40;
      if (d > 0.1 && d < 4.5) {
        const nx = rec.x - (dx / d) * stepDist;
        const nz = rec.z - (dz / d) * stepDist;
        if (this.canWalk(nx, nz)) {
          rec.goal = { x: nx, z: nz, speed: 1.45 };
        }
        rec.baseYaw = Math.atan2(-dx, -dz) + 0.55;
      }
    } else if (kind === 'hype') {
      rec.celebrateUntil = Math.max(rec.celebrateUntil, this.clock + 2.8);
    }
  }

  /** Physically turns an NPC around and marches them away down the pier/deck when they freeze you out or walk out! */
  public walkOffNpc(npcId: string, bubbleText?: string): void {
    const rec = this.npcs.find(n => n.cast.id === npcId);
    if (!rec) return;
    if (this.talkTargetId === npcId) this.talkTargetId = null;
    if (this.companionNpcId === npcId) this.companionNpcId = null;

    rec.mode = 'walk_away';
    rec.peerId = null;
    rec.gesture = { kind: 'refuse', t: 0, dur: 1.4 };
    rec.speechBubble = {
      text: bubbleText || `"We're done talking. Give me space."`,
      until: this.clock + 5.2,
      tone: 'cold',
    };
    this.syncNpcRingTint(rec);

    // Pick a dramatic distant walkable retreat destination away from Hero!
    const candidates = this.getLandmarksForCurrentWorld();
    let bestPt = { x: rec.spot.x, z: rec.spot.z };
    let bestScore = -Infinity;
    for (const pt of candidates) {
      const distHero = Math.hypot(pt.x - this.heroX, pt.z - this.heroZ);
      const distSelf = Math.hypot(pt.x - rec.x, pt.z - rec.z);
      const score = distHero * 1.4 + Math.min(12, distSelf);
      if (distSelf > 3.5 && this.canWalk(pt.x, pt.z) && score > bestScore) {
        bestScore = score;
        bestPt = pt;
      }
    }
    rec.goal = {
      x: bestPt.x,
      z: bestPt.z,
      speed: 2.45,
      onArrive: () => {
        rec.mode = 'cold';
        rec.baseYaw = Math.atan2(rec.x - this.heroX, rec.z - this.heroZ);
        this.syncNpcRingTint(rec);
      },
    };
    // Aim live 3rd-person action camera over Hero's shoulder so player watches them physically walk off!
    this.camYaw = Math.atan2(rec.x - this.heroX, rec.z - this.heroZ);
    this.actionCam = { npcId, until: this.clock + 3.8, kind: 'walk_away' };
  }

  /** Physically walks BOTH Hero and NPC side-by-side across the 3D world to a hangout venue, then celebrates! */
  public startEscortHangout(npcId: string, bubbleText: string, onArrive?: () => void): void {
    const rec = this.npcs.find(n => n.cast.id === npcId);
    this.talkTargetId = null;
    if (!rec) {
      onArrive?.();
      return;
    }

    const venue = this.pickHangoutVenue(rec);
    this.companionNpcId = npcId;
    rec.mode = 'escort';
    rec.peerId = null;
    rec.speechBubble = { text: bubbleText, until: this.clock + 5.5, tone: 'warm' };
    this.syncNpcRingTint(rec);

    const npcTargetX = this.canWalk(venue.x + 0.95, venue.z) ? venue.x + 0.95 : venue.x;
    const npcTargetZ = venue.z;
    const heroTargetX = this.canWalk(venue.x - 0.55, venue.z) ? venue.x - 0.55 : venue.x;
    const heroTargetZ = this.canWalk(heroTargetX, venue.z - 0.35) ? venue.z - 0.35 : venue.z;

    let heroDone = false;
    let npcDone = false;
    let fired = false;
    const finishTogether = (force = false) => {
      if (fired) return;
      if (!force && (!heroDone || !npcDone)) return;
      fired = true;
      // Face each other warmly at the venue and groove/celebrate!
      rec.yaw = Math.atan2(this.heroX - rec.x, this.heroZ - rec.z);
      rec.baseYaw = rec.yaw;
      this.heroYaw = Math.atan2(rec.x - this.heroX, rec.z - this.heroZ);
      rec.mode = 'follow';
      rec.celebrateUntil = this.clock + 4.2;
      rec.gesture = { kind: rec.cast.romance ? 'flirt' : 'hype', t: 0, dur: 2.8 };
      onArrive?.();
    };

    rec.goal = {
      x: npcTargetX,
      z: npcTargetZ,
      speed: 2.55,
      onArrive: () => {
        npcDone = true;
        finishTogether();
      },
    };
    this.walkGoal = {
      x: heroTargetX,
      z: heroTargetZ,
      speedOverride: 2.55,
      onArrive: () => {
        heroDone = true;
        finishTogether();
      },
    };
    this.walkTargetRing.position.set(venue.x, Math.max(0.03, this.groundY(venue.x, venue.z) + 0.03), venue.z);
    this.walkTargetRing.visible = true;
    this.actionCam = { npcId, until: this.clock + 5.0, kind: 'escort' };
    this.scheduleSceneTimer(() => finishTogether(true), 4500);
  }

  /** Physically walks an NPC up to Hero for a live 3D confrontation, framing both before firing onArrive. */
  public startConfrontationWalk(npcId: string, bubbleText: string, onArrive: () => void): void {
    const rec = this.npcs.find(n => n.cast.id === npcId);
    if (!rec) {
      onArrive();
      return;
    }
    this.walkGoal = null;
    this.walkTargetRing.visible = false;
    this.talkTargetId = null;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      rec.goal = null;
      rec.mode = 'idle';
      rec.yaw = Math.atan2(this.heroX - rec.x, this.heroZ - rec.z);
      rec.baseYaw = rec.yaw;
      this.heroYaw = Math.atan2(rec.x - this.heroX, rec.z - this.heroZ);
      this.actionCam = null;
      onArrive();
    };

    const ang = Math.atan2(rec.x - this.heroX, rec.z - this.heroZ);
    let tx = this.heroX + Math.sin(ang) * 1.45;
    let tz = this.heroZ + Math.cos(ang) * 1.45;
    if (!this.canWalk(tx, tz)) {
      const altX = this.heroX + Math.sin(this.heroYaw) * 1.45;
      const altZ = this.heroZ + Math.cos(this.heroYaw) * 1.45;
      if (this.canWalk(altX, altZ)) {
        tx = altX;
        tz = altZ;
      } else {
        tx = rec.x;
        tz = rec.z;
      }
    }

    rec.mode = 'escort';
    rec.peerId = null;
    rec.speechBubble = { text: bubbleText, until: this.clock + 4.0, tone: 'cold' };
    rec.goal = { x: tx, z: tz, speed: 3.1, onArrive: finish };
    this.actionCam = { npcId, until: this.clock + 3.2, kind: 'confront' };
    this.scheduleSceneTimer(finish, 3000);
  }

  /** Physically runs BOTH Hero and Rival down the pier to the #40 launch slip before dropping into a Duel Race! */
  public startDuelSprintToSlip(rivalId: string, bubbleText: string, onArrive: () => void): void {
    this.talkTargetId = null;
    const slip = this.getSkiSlipPoint();
    const rec = this.npcs.find(n => n.cast.id === rivalId);
    let launched = false;
    const triggerLaunch = () => {
      if (launched) return;
      launched = true;
      this.actionCam = null;
      onArrive();
    };

    if (rec) {
      rec.mode = 'sprint_slip';
      rec.peerId = null;
      rec.speechBubble = { text: bubbleText, until: this.clock + 3.6, tone: 'hype' };
      const rx = this.canWalk(slip.x + 0.9, slip.z) ? slip.x + 0.9 : slip.x;
      rec.goal = { x: rx, z: slip.z, speed: 4.35, onArrive: triggerLaunch };
      this.actionCam = { npcId: rivalId, until: this.clock + 3.2, kind: 'sprint_slip' };
    }
    this.walkGoal = {
      x: slip.x,
      z: slip.z,
      speedOverride: 4.25,
      onArrive: triggerLaunch,
    };
    this.walkTargetRing.position.set(slip.x, Math.max(0.03, this.groundY(slip.x, slip.z) + 0.03), slip.z);
    this.walkTargetRing.visible = true;
    // Safety fallback timer so even from far across the paddock the race always launches smoothly within 2.3s
    this.scheduleSceneTimer(triggerLaunch, 2300);
  }

  /** Physically jogs BOTH Hero and Companion to the #40 dock slip and boards tandem Biscayne Bay Cruise! */
  public boardSkiTogether(npcId: string, bubbleText: string, onBoard: (passengerId: string) => void): void {
    this.talkTargetId = null;
    this.setCompanion(npcId, bubbleText);
    const slip = this.getSkiSlipPoint();
    const rec = this.npcs.find(n => n.cast.id === npcId);
    let boarded = false;
    const finishBoard = () => {
      if (boarded) return;
      boarded = true;
      this.actionCam = null;
      onBoard(npcId);
    };

    if (rec) {
      rec.mode = 'sprint_slip';
      rec.speechBubble = { text: bubbleText, until: this.clock + 4.0, tone: 'hype' };
      const rx = this.canWalk(slip.x + 0.85, slip.z) ? slip.x + 0.85 : slip.x;
      rec.goal = { x: rx, z: slip.z, speed: 3.6, onArrive: finishBoard };
      this.actionCam = { npcId, until: this.clock + 3.6, kind: 'escort' };
    }
    this.walkGoal = {
      x: slip.x,
      z: slip.z,
      speedOverride: 3.55,
      onArrive: finishBoard,
    };
    this.walkTargetRing.position.set(slip.x, Math.max(0.03, this.groundY(slip.x, slip.z) + 0.03), slip.z);
    this.walkTargetRing.visible = true;
    this.scheduleSceneTimer(finishBoard, 2400);
  }

  /** Makes nearby NPCs turn toward Hero, step closer, and dance/cheer when bottles pop or cards hit! */
  public celebrateNearbyCrowd(bubbleText?: string): void {
    let shownBubble = false;
    for (const n of this.npcs) {
      if (n.mode === 'cold' || n.mode === 'walk_away') continue;
      const d = Math.hypot(n.x - this.heroX, n.z - this.heroZ);
      if (d < 11.5) {
        n.celebrateUntil = this.clock + 4.6;
        n.gesture = { kind: 'hype', t: 0, dur: 3.0 };
        n.baseYaw = Math.atan2(this.heroX - n.x, this.heroZ - n.z);
        if (d > 2.6) {
          const nx = n.x + ((this.heroX - n.x) / d) * Math.min(2.2, d - 2.1);
          const nz = n.z + ((this.heroZ - n.z) / d) * Math.min(2.2, d - 2.1);
          if (this.canWalk(nx, nz)) {
            n.goal = { x: nx, z: nz, speed: 1.9 };
          }
        }
        if (!shownBubble && bubbleText) {
          n.speechBubble = { text: bubbleText, until: this.clock + 4.2, tone: 'hype' };
          shownBubble = true;
        }
      }
    }
  }

  /** Gathers 3–4 crew members around Hero in a live 3D semicircle, celebrates, then triggers onReady! */
  public stageGroupHangout(castIds: readonly string[], bubbleLine: string, onReady: () => void): void {
    this.walkGoal = null;
    this.walkTargetRing.visible = false;
    this.talkTargetId = null;

    const picked: ActiveNpc[] = [];
    const wanted = new Set(castIds);
    for (const n of this.npcs) {
      if (wanted.has(n.cast.id) && n.mode !== 'cold' && n.mode !== 'walk_away') {
        picked.push(n);
      }
    }
    if (picked.length < 3) {
      const extras = this.npcs
        .filter(n => !picked.includes(n) && n.mode !== 'cold' && n.mode !== 'walk_away')
        .sort(
          (a, b) =>
            Math.hypot(a.x - this.heroX, a.z - this.heroZ) - Math.hypot(b.x - this.heroX, b.z - this.heroZ)
        );
      for (const n of extras) {
        picked.push(n);
        if (picked.length >= 4) break;
      }
    }

    const baseAng = this.heroYaw;
    const spread = [-0.72, -0.24, 0.24, 0.72];
    picked.slice(0, 4).forEach((n, idx) => {
      const ang = baseAng + (spread[idx] ?? 0);
      const tx = this.heroX + Math.sin(ang) * 2.15;
      const tz = this.heroZ + Math.cos(ang) * 2.15;
      n.peerId = null;
      n.mode = 'escort';
      n.celebrateUntil = this.clock + 5.2;
      n.gesture = { kind: 'hype', t: 0, dur: 3.4 };
      if (idx === 0) {
        n.speechBubble = { text: bubbleLine, until: this.clock + 4.5, tone: 'hype' };
      } else if (idx === 1) {
        n.speechBubble = { text: '"Cheers to #40!"', until: this.clock + 4.2, tone: 'warm' };
      }
      if (this.canWalk(tx, tz)) {
        n.goal = {
          x: tx,
          z: tz,
          speed: 2.9,
          onArrive: () => {
            n.mode = 'idle';
            n.baseYaw = Math.atan2(this.heroX - n.x, this.heroZ - n.z);
          },
        };
      } else {
        n.baseYaw = Math.atan2(this.heroX - n.x, this.heroZ - n.z);
      }
    });

    if (picked[0]) {
      this.actionCam = { npcId: picked[0].cast.id, until: this.clock + 2.4, kind: 'escort' };
    }
    this.scheduleSceneTimer(() => {
      this.actionCam = null;
      onReady();
    }, 1500);
  }

  private getSkiSlipPoint(): { x: number; z: number } {
    if (this.location === 'home') return { x: -1.35, z: 10.35 };
    if (this.location === 'sandbar') return { x: -1.4, z: -11.8 };
    if (this.location === 'stiltsville') return { x: -1.2, z: -2.2 };
    return { x: 0.0, z: 9.6 };
  }

  private getDinnerSeatsForWorld(): SeatAnchorPair {
    if (this.location === 'home') return HOME_DINNER_SEATS;
    if (this.location === 'sandbar') {
      return {
        tableX: 1.55,
        tableZ: 9.4,
        hero: { x: 0.89, z: 9.4, yaw: Math.PI / 2, seatY: 0.78 },
        guest: { x: 2.21, z: 9.4, yaw: -Math.PI / 2, seatY: 0.78 },
      };
    }
    if (this.location === 'stiltsville') {
      return {
        tableX: 2.1,
        tableZ: 5.1,
        hero: { x: 1.44, z: 5.1, yaw: Math.PI / 2, seatY: 1.45 },
        guest: { x: 2.76, z: 5.1, yaw: -Math.PI / 2, seatY: 1.45 },
      };
    }
    return {
      tableX: -10.1,
      tableZ: 3.35,
      hero: { x: -10.76, z: 3.35, yaw: Math.PI / 2, seatY: 0.0 },
      guest: { x: -9.44, z: 3.35, yaw: -Math.PI / 2, seatY: 0.0 },
    };
  }

  public isInSeatedScene(): boolean {
    return this.seatedScene !== null;
  }

  /** Physically walks BOTH Hero and Date across the 3D world to a candlelit waterfront table and sits them down! */
  public startDinnerScene(npcId: string, bubbleText: string, onSeated?: () => void): void {
    this.talkTargetId = null;
    this.stylePreviewActive = false;
    if (this.location === 'home' && this.bridge.state.homeGuestId !== npcId) {
      this.bridge.setHomeGuest(npcId);
      this.syncCastForCurrentSlot();
    }
    const seats = this.getDinnerSeatsForWorld();
    const recIdx = this.npcs.findIndex(n => n.cast.id === npcId);
    const rec = recIdx >= 0 ? this.npcs[recIdx] : null;
    if (rec && rec.lod !== 'full') {
      rec.lod = 'full';
      const snapKey = this.loadedSlotKey;
      this.loadPersonAsset(rec.cast.model3d, rec.cast.gender, 'full', rec.cast.height)
        .then(asset => {
          if (this.loadedSlotKey !== snapKey) return;
          this.attachNpcRig(rec, asset, recIdx);
        })
        .catch(() => {});
    }

    let seatedDone = false;
    const takeSeats = () => {
      if (seatedDone) return;
      seatedDone = true;
      this.walkGoal = null;
      this.walkTargetRing.visible = false;
      this.actionCam = null;
      this.heroX = seats.hero.x;
      this.heroZ = seats.hero.z;
      this.heroYaw = seats.hero.yaw;
      this.heroSpeed = 0;
      if (rec) {
        rec.goal = null;
        rec.speed = 0;
        rec.mode = 'idle';
        rec.x = seats.guest.x;
        rec.z = seats.guest.z;
        rec.yaw = seats.guest.yaw;
        rec.baseYaw = seats.guest.yaw;
        rec.speechBubble = { text: bubbleText, until: this.clock + 5.2, tone: 'warm' };
      }
      this.seatedScene = {
        kind: 'dinner',
        npcId,
        seats,
        toastUntil: 0,
      };
      onSeated?.();
    };

    const dHero = Math.hypot(seats.tableX - this.heroX, seats.tableZ - this.heroZ);
    if (dHero < 2.6 || !rec) {
      takeSeats();
      return;
    }

    const approachZ = seats.tableZ - 0.95;
    const hx = this.canWalk(seats.hero.x, approachZ) ? seats.hero.x : seats.tableX - 0.8;
    const hz = this.canWalk(hx, approachZ) ? approachZ : this.heroZ;
    const gx = this.canWalk(seats.guest.x, approachZ) ? seats.guest.x : seats.tableX + 0.8;
    const gz = this.canWalk(gx, approachZ) ? approachZ : rec.z;

    let heroArr = false;
    let npcArr = false;
    const checkBoth = () => {
      if (heroArr && npcArr) takeSeats();
    };

    rec.mode = 'escort';
    rec.peerId = null;
    rec.speechBubble = { text: `"Let's grab that waterfront table."`, until: this.clock + 3.6, tone: 'warm' };
    rec.goal = {
      x: gx,
      z: gz,
      speed: 2.95,
      onArrive: () => {
        npcArr = true;
        checkBoth();
      },
    };
    this.walkGoal = {
      x: hx,
      z: hz,
      speedOverride: 2.95,
      onArrive: () => {
        heroArr = true;
        checkBoth();
      },
    };
    this.walkTargetRing.position.set(seats.tableX, Math.max(0.03, seats.hero.seatY + 0.03), seats.tableZ);
    this.walkTargetRing.visible = true;
    this.actionCam = { npcId, until: this.clock + 3.2, kind: 'escort' };
    this.scheduleSceneTimer(takeSeats, 2100);
  }

  /** Physically sits Hero (and your Houseguest if inside your Home Loft!) side-by-side on your living-room couch! */
  public startCouchScene(bubbleText?: string, onSeated?: () => void): void {
    if (this.location !== 'home') return;
    this.talkTargetId = null;
    this.stylePreviewActive = false;
    const guestId = this.bridge.state.homeGuestId || '';
    const recIdx = guestId ? this.npcs.findIndex(n => n.cast.id === guestId) : -1;
    const rec = recIdx >= 0 ? this.npcs[recIdx] : null;
    if (rec && rec.lod !== 'full') {
      rec.lod = 'full';
      const snapKey = this.loadedSlotKey;
      this.loadPersonAsset(rec.cast.model3d, rec.cast.gender, 'full', rec.cast.height)
        .then(asset => {
          if (this.loadedSlotKey !== snapKey) return;
          this.attachNpcRig(rec, asset, recIdx);
        })
        .catch(() => {});
    }
    const seats = HOME_COUCH_SEATS;

    this.walkGoal = null;
    this.walkTargetRing.visible = false;
    this.actionCam = null;
    this.heroX = seats.hero.x;
    this.heroZ = seats.hero.z;
    this.heroYaw = seats.hero.yaw;
    this.heroSpeed = 0;

    if (rec) {
      rec.goal = null;
      rec.speed = 0;
      rec.mode = 'idle';
      rec.x = seats.guest.x;
      rec.z = seats.guest.z;
      rec.yaw = seats.guest.yaw;
      rec.baseYaw = seats.guest.yaw;
      if (bubbleText) {
        rec.speechBubble = { text: bubbleText, until: this.clock + 5.2, tone: 'warm' };
      }
    }
    this.seatedScene = {
      kind: 'couch',
      npcId: guestId,
      seats,
      toastUntil: 0,
    };
    onSeated?.();
  }

  /** Raises champagne / wine glasses across the table or couch! */
  public triggerSeatedToast(bubbleText?: string): void {
    if (!this.seatedScene) return;
    this.seatedScene.toastUntil = this.clock + 2.5;
    if (bubbleText && this.seatedScene.npcId) {
      const rec = this.npcs.find(n => n.cast.id === this.seatedScene!.npcId);
      if (rec) {
        rec.speechBubble = { text: bubbleText, until: this.clock + 4.4, tone: 'hype' };
      }
    }
  }

  /** Stands Hero and Guest cleanly back onto open walkable floor beside the table or living-room couch. */
  public endSeatedScene(): void {
    if (!this.seatedScene) return;
    const prev = this.seatedScene;
    this.seatedScene = null;

    if (this.heroRig) {
      this.heroRig.position.y = this.heroRig.userData.baseY ?? 0;
    }
    const hx = prev.kind === 'couch' ? -1.10 : prev.seats.hero.x;
    const hz = prev.kind === 'couch' ? -0.15 : prev.seats.tableZ - 1.05;
    if (this.canWalk(hx, hz)) {
      this.heroX = hx;
      this.heroZ = hz;
    }
    const gx = prev.kind === 'couch' ? -1.05 : prev.seats.guest.x;
    const gz = prev.kind === 'couch' ? 0.95 : hz;
    if (prev.kind === 'couch') {
      this.heroYaw = Math.atan2(gx - this.heroX, gz - this.heroZ);
    }
    if (prev.npcId) {
      const rec = this.npcs.find(n => n.cast.id === prev.npcId);
      if (rec) {
        if (rec.rigRoot) rec.rigRoot.position.y = rec.rigRoot.userData.baseY ?? 0;
        if (this.canWalk(gx, gz)) {
          rec.x = gx;
          rec.z = gz;
        }
        if (prev.kind === 'couch') {
          rec.yaw = Math.atan2(this.heroX - rec.x, this.heroZ - rec.z);
          rec.baseYaw = rec.yaw;
        }
        if (this.companionNpcId === rec.cast.id && this.location !== 'home') {
          rec.mode = 'follow';
        }
      }
    }
  }

  /** Toggles your Home Loft Vinyl DJ Rig & gets you + your houseguest grooving together! */
  public toggleHomeMusic(guestBubble?: string): boolean {
    if (!this.homeRig) return false;
    const next = !this.homeRig.musicPlaying;
    this.homeRig.setMusicPlaying(next);
    this.homeDanceUntil = next ? this.clock + 8.0 : 0;
    if (next) {
      this.endSeatedScene();
      for (const n of this.npcs) {
        n.isDancing = Boolean(n.danceAct);
        n.celebrateUntil = this.clock + 8.0;
        if (guestBubble) {
          n.speechBubble = { text: guestBubble, until: this.clock + 5.0, tone: 'hype' };
        }
      }
    } else {
      for (const n of this.npcs) {
        n.isDancing = false;
        n.celebrateUntil = 0;
      }
    }
    return next;
  }

  /** Stages a physical Post-Race Win Parade, Podium Cheer, OR Post-Loss Rival Pier Takeover! */
  public triggerPostRaceWorldReception(ev: {
    kind: 'win' | 'podium' | 'loss';
    place: number;
    winStreak: number;
    lossStreak: number;
  }): void {
    this.syncWorldState();
    if (this.location !== 'basin') return;
    this.endSeatedScene();

    if (ev.kind === 'win') {
      // Hero stands proud near the #40 Winner's Pennants while cast jogs over to celebrate & Nico fumes!
      this.teleportHero(0.0, 6.8, Math.PI);
      this.setCameraYaw(Math.PI + 0.14, 0.22);
      let cheerIdx = 0;
      const spots: Array<[number, number]> = [
        [-1.65, 4.9],
        [1.65, 4.9],
        [-2.4, 6.2],
        [2.35, 6.2],
      ];
      for (const n of this.npcs) {
        if (n.cast.id === 'nico') {
          n.mode = 'idle';
          n.goal = null;
          n.baseYaw = 0.4;
          n.yaw = 0.4;
          n.gesture = { kind: 'refuse', t: 0, dur: 2.2 };
          n.speechBubble = {
            text: `"Lucky water out there, #40. Don't get comfortable."`,
            until: this.clock + 6.5,
            tone: 'cold',
          };
          this.syncNpcRingTint(n);
          continue;
        }
        if (cheerIdx < spots.length) {
          const [tx, tz] = spots[cheerIdx];
          n.mode = 'idle';
          n.goal = { x: tx, z: tz, speed: 2.8 };
          n.celebrateUntil = this.clock + 7.5;
          n.gesture = { kind: 'hype', t: 0, dur: 4.0 };
          if (cheerIdx === 0) {
            n.speechBubble = {
              text:
                ev.winStreak >= 2
                  ? `"🏆 ${ev.winStreak}-WIN STREAK! #40 OWNS BISCAYNE BAY!"`
                  : `"🏆 P1 CHECKERED FLAG! NEW GOLD CUP AT YOUR LOFT!"`,
              until: this.clock + 6.8,
              tone: 'hype',
            };
          } else if (cheerIdx === 1) {
            n.speechBubble = {
              text: `"Look at those #40 championship banners flying!"`,
              until: this.clock + 6.2,
              tone: 'warm',
            };
          }
          cheerIdx++;
        }
      }
    } else if (ev.kind === 'podium') {
      this.teleportHero(0.0, 6.2, Math.PI);
      this.setCameraYaw(Math.PI + 0.1, 0.22);
      let cheerIdx = 0;
      const spots: Array<[number, number]> = [
        [-1.55, 4.8],
        [1.55, 4.8],
        [-2.1, 5.8],
      ];
      for (const n of this.npcs) {
        if (n.cast.id === 'nico' || n.mode === 'cold' || cheerIdx >= spots.length) continue;
        const [tx, tz] = spots[cheerIdx];
        n.mode = 'idle';
        n.goal = { x: tx, z: tz, speed: 2.4 };
        n.celebrateUntil = this.clock + 5.5;
        n.gesture = { kind: 'warm', t: 0, dur: 2.8 };
        if (cheerIdx === 0) {
          n.speechBubble = {
            text: `"P${ev.place} trophy hardware! One step closer to the crown, #40!"`,
            until: this.clock + 5.8,
            tone: 'hype',
          };
        }
        cheerIdx++;
      }
    } else if (ev.kind === 'loss') {
      // Nico takes center court on the pier flexing while Rory calls you up to Bay 7 hazard cones to wrench #40!
      this.teleportHero(-1.8, -1.6, 0.22);
      this.setCameraYaw(0.18, 0.23);
      const nico = this.npcs.find(n => n.cast.id === 'nico');
      if (nico) {
        nico.goal = null;
        nico.mode = 'idle';
        nico.x = 0.0;
        nico.z = 3.2;
        nico.yaw = Math.PI;
        nico.baseYaw = Math.PI;
        nico.celebrateUntil = this.clock + 7.0;
        nico.gesture = { kind: 'bold', t: 0, dur: 4.2 };
        nico.speechBubble = {
          text: `"P${ev.place}? Keep #40 on the trailer next heat, privateer!"`,
          until: this.clock + 7.0,
          tone: 'cold',
        };
      }
      const rory = this.npcs.find(n => n.cast.id === 'rory');
      if (rory) {
        rory.goal = null;
        rory.mode = 'idle';
        rory.x = -3.8;
        rory.z = -4.2;
        rory.yaw = 0.2;
        rory.baseYaw = 0.2;
        rory.speechBubble = {
          text: `"Intake took a beating — bring #40 to Bay 7 so we can wrench it!"`,
          until: this.clock + 7.5,
          tone: 'hype',
        };
      }
    }
  }

  private getLandmarksForCurrentWorld(): ReadonlyArray<{ x: number; z: number; tag: string }> {
    if (this.location === 'home') {
      return [
        { x: -1.6, z: 1.2, tag: 'living' },
        { x: 2.1, z: -1.1, tag: 'bar' },
        { x: 0.2, z: 5.2, tag: 'balcony' },
        { x: 2.8, z: -4.4, tag: 'trophies' },
        { x: -1.35, z: 10.2, tag: 'slip' },
      ];
    }
    if (this.location === 'sandbar') {
      return [
        { x: 3.8, z: -3.2, tag: 'tiki' },
        { x: -3.8, z: -3.4, tag: 'cabana' },
        { x: -1.2, z: -6.4, tag: 'bank' },
        { x: 2.6, z: -7.2, tag: 'east_bank' },
        { x: -1.6, z: 4.4, tag: 'swim' },
        { x: 0.0, z: 10.2, tag: 'yacht_dj' },
        { x: 2.2, z: 10.6, tag: 'yacht_vip' },
      ];
    }
    if (this.location === 'stiltsville') {
      return [
        { x: -3.2, z: 5.4, tag: 'poker' },
        { x: 3.4, z: 5.8, tag: 'bar' },
        { x: 0.0, z: 4.2, tag: 'rail' },
        { x: -1.2, z: -1.6, tag: 'dock' },
        { x: 2.2, z: -1.4, tag: 'dock_east' },
      ];
    }
    return [
      { x: -8.6, z: -1.8, tag: 'bar' },
      { x: -8.8, z: 2.4, tag: 'velvet' },
      { x: 8.4, z: 0.6, tag: 'stage' },
      { x: -3.2, z: -5.4, tag: 'bay7' },
      { x: 2.8, z: -11.4, tag: 'paddock' },
      { x: -2.2, z: 5.6, tag: 'pier_w' },
      { x: 2.2, z: 6.2, tag: 'pier_e' },
      { x: 0.0, z: 8.8, tag: 'slip' },
      { x: 0.2, z: -0.6, tag: 'promenade' },
    ];
  }

  private pickHangoutVenue(rec: ActiveNpc): { x: number; z: number } {
    const pts = this.getLandmarksForCurrentWorld();
    const id = rec.cast.id;
    let wantTag = 'bar';
    if (this.location === 'home') {
      wantTag = 'balcony';
    } else if (this.location === 'sandbar') {
      wantTag = id === 'amara' || id === 'vale' || id === 'vos' || id === 'paloma' ? 'yacht_vip' : 'tiki';
    } else if (this.location === 'stiltsville') {
      wantTag = id === 'boyd' || id === 'rory' ? 'poker' : 'bar';
    } else if (id === 'amara' || id === 'soraya' || id === 'zara' || id === 'lux') {
      wantTag = 'stage';
    } else if (id === 'rory' || id === 'yanet' || id === 'mateo') {
      wantTag = 'bay7';
    } else if (id === 'kendra' || id === 'nico' || id === 'camille') {
      wantTag = 'slip';
    } else {
      wantTag = 'velvet';
    }
    const match = pts.find(p => p.tag === wantTag);
    if (match && Math.hypot(match.x - rec.x, match.z - rec.z) > 2.0) return match;
    for (const p of pts) {
      if (Math.hypot(p.x - rec.x, p.z - rec.z) > 3.2) return p;
    }
    return pts[0];
  }

  public setTalkTarget(npcId: string | null): void {
    this.talkTargetId = npcId;
    if (npcId) {
      this.endSeatedScene();
      this.walkGoal = null;
      this.walkTargetRing.visible = false;
      this.actionCam = null;
      const idx = this.npcs.findIndex(n => n.cast.id === npcId);
      const rec = idx >= 0 ? this.npcs[idx] : null;
      if (rec) {
        // Pause any ambient stroll while talking face-to-face
        if (rec.mode === 'stroll') {
          rec.mode = 'idle';
          rec.goal = null;
        }
        rec.peerId = null;

        // Ensure comfortable ~1.58m face-to-face spacing so both characters look natural in the 3D two-shot!
        let dHero = Math.hypot(rec.x - this.heroX, rec.z - this.heroZ);
        if (dHero < 1.15 || dHero > 3.2) {
          const ang = dHero > 0.15 ? Math.atan2(this.heroX - rec.x, this.heroZ - rec.z) : rec.yaw;
          const hx = rec.x + Math.sin(ang) * 1.58;
          const hz = rec.z + Math.cos(ang) * 1.58;
          if (this.canWalk(hx, hz)) {
            this.heroX = hx;
            this.heroZ = hz;
            this.heroGroup.position.set(hx, this.groundY(hx, hz), hz);
            dHero = 1.58;
          }
        }

        const isCold = this.bridge.isLockedOut(npcId).locked;
        if (isCold) {
          rec.mode = 'cold';
          // Cold shoulder: angled half-away from player with guarded arms!
          rec.yaw = Math.atan2(this.heroX - rec.x, this.heroZ - rec.z) + 0.85;
          rec.gesture = { kind: 'cold', t: 0, dur: 2.6 };
        } else {
          rec.yaw = dHero > 0.25 ? Math.atan2(this.heroX - rec.x, this.heroZ - rec.z) : rec.baseYaw;
          rec.gesture = { kind: 'greet', t: 0, dur: 1.9 };
        }
        rec.group.rotation.y = rec.yaw;
        this.heroYaw = Math.atan2(rec.x - this.heroX, rec.z - this.heroZ);
        this.heroGroup.rotation.y = this.heroYaw;

        if (rec.lod !== 'full') {
          rec.lod = 'full';
          const snapKey = this.loadedSlotKey;
          this.loadPersonAsset(rec.cast.model3d, rec.cast.gender, 'full', rec.cast.height)
            .then(asset => {
              if (this.loadedSlotKey !== snapKey) return;
              this.attachNpcRig(rec, asset, idx);
            })
            .catch(() => {});
        }
      }
    }
  }

  public setStylePreview(active: boolean, pose?: 'stand' | 'strut' | 'dance'): void {
    const wasActive = this.stylePreviewActive;
    this.stylePreviewActive = active;
    if (pose) this.stylePose = pose;
    if (active && !wasActive) {
      this.endSeatedScene();
      this.walkGoal = null;
      this.walkTargetRing.visible = false;
      this.styleCamYaw = this.heroYaw;
      this.styleSpinYaw = 0;
      this.styleAutoSpin = false;
    } else if (!active) {
      this.styleAutoSpin = false;
      this.styleSpinYaw = 0;
    }
  }

  public nudgeStyleSpin(deltaRad: number): void {
    if (!this.stylePreviewActive) return;
    this.styleAutoSpin = false;
    this.styleSpinYaw += deltaRad;
  }

  public toggleStyleSpin(): boolean {
    if (!this.stylePreviewActive) return false;
    this.styleAutoSpin = !this.styleAutoSpin;
    return this.styleAutoSpin;
  }

  public lodSummary(): { location: WorldLocationId; hero: PersonLod; npcs: Array<{ id: string; lod: PersonLod }> } {
    return {
      location: this.location,
      hero: 'full',
      npcs: this.npcs.map(n => ({ id: n.cast.id, lod: n.lod })),
    };
  }

  public walkToPoint(x: number, z: number, arriveNpcId?: string, arriveHotspotId?: string): void {
    this.endSeatedScene();
    this.walkGoal = { x, z, arriveNpcId, arriveHotspotId };
    this.walkTargetRing.position.set(x, Math.max(0.03, this.groundY(x, z) + 0.03), z);
    this.walkTargetRing.visible = true;
  }

  public teleportHero(x: number, z: number, yaw = 0): void {
    this.endSeatedScene();
    this.heroX = x;
    this.heroZ = z;
    this.heroYaw = yaw;
    this.heroGroup.position.set(x, this.groundY(x, z), z);
    this.heroGroup.rotation.y = yaw;
    this.walkGoal = null;
    this.walkTargetRing.visible = false;
    this.snapCamera();
  }

  public setCameraYaw(yaw: number, pitch?: number): void {
    this.camYaw = yaw;
    if (typeof pitch === 'number') this.camPitch = clamp(pitch, 0.08, 0.58);
    this.snapCamera();
  }

  public orbitBy(dx: number, dy: number): void {
    if (this.talkTargetId || this.seatedScene?.kind === 'dinner') return;
    this.actionCam = null;
    this.camYaw -= dx * 0.0062;
    this.camPitch = clamp(this.camPitch + dy * 0.004, 0.08, 0.58);
  }

  public handleTap(nx: number, ny: number): { kind: 'npc' | 'hotspot' | 'walk' | 'none'; id?: string } {
    if (this.talkTargetId || this.seatedScene?.kind === 'dinner') return { kind: 'none' };
    this.ndc.set(nx * 2 - 1, -(ny * 2 - 1));
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const activePicks = [
      ...this.npcPickTargets,
      ...(this.location === 'home' && this.homeRig
        ? this.homeRig.pickTargets
        : this.location === 'sandbar' && this.sandbarRig
          ? this.sandbarRig.pickTargets
          : this.location === 'stiltsville' && this.stiltsvilleRig
            ? this.stiltsvilleRig.pickTargets
            : this.pickTargets),
    ];

    // 1. Check NPCs & hotspots first
    const hits = this.raycaster.intersectObjects(activePicks, false);
    if (hits.length) {
      const pick = hits[0].object.userData.pick as { kind: 'npc' | 'hotspot'; id: string; x: number; z: number } | undefined;
      if (pick) {
        const d = Math.hypot(pick.x - this.heroX, pick.z - this.heroZ);
        if (d <= 3.1) {
          return { kind: pick.kind, id: pick.id };
        }
        const ang = Math.atan2(this.heroX - pick.x, this.heroZ - pick.z);
        const tx = pick.x + Math.sin(ang) * 1.55;
        const tz = pick.z + Math.cos(ang) * 1.55;
        this.walkToPoint(
          this.canWalk(tx, tz) ? tx : pick.x,
          this.canWalk(tx, tz) ? tz : pick.z,
          pick.kind === 'npc' ? pick.id : undefined,
          pick.kind === 'hotspot' ? pick.id : undefined
        );
        return { kind: 'walk' };
      }
    }

    // 2. Otherwise check walkable floor (Basin dock, Haulover Sandbar, Stiltsville, or Your Home Loft)
    const floors =
      this.location === 'home' && this.homeRig
        ? this.homeRig.walkFloors
        : this.location === 'sandbar' && this.sandbarRig
          ? this.sandbarRig.walkFloors
          : this.location === 'stiltsville' && this.stiltsvilleRig
            ? this.stiltsvilleRig.walkFloors
            : this.walkFloorMeshes;
    const floorHits = this.raycaster.intersectObjects(floors, false);
    if (floorHits.length) {
      const pt = floorHits[0].point;
      if (this.canWalk(pt.x, pt.z)) {
        this.walkToPoint(pt.x, pt.z);
        return { kind: 'walk' };
      }
    }
    return { kind: 'none' };
  }

  public getNearbyContext(): NearbyContext | null {
    if (this.seatedScene) {
      if (this.seatedScene.kind === 'couch') {
        return {
          kind: 'hotspot',
          id: 'stand_up_couch',
          label: 'Stand Up from Couch',
          sub: 'Walk around your loft or head out onto your balcony',
          dist: 0,
        };
      }
      return null;
    }

    const compId = this.companionNpcId || (this.location === 'home' ? this.bridge.state.homeGuestId : null);
    const compNpc = compId ? this.npcs.find(n => n.cast.id === compId) : null;
    const hotspots =
      this.location === 'home' && this.homeRig
        ? this.homeRig.hotspotRings
        : this.location === 'sandbar' && this.sandbarRig
          ? this.sandbarRig.hotspotRings
          : this.location === 'stiltsville' && this.stiltsvilleRig
            ? this.stiltsvilleRig.hotspotRings
            : this.hotspotRings;

    if (compNpc) {
      for (const { def } of hotspots) {
        if (def.id === 'launch' || def.id === 'sb_basin' || def.id === 'st_cruise' || def.id === 'home_cruise') {
          const d = Math.hypot(def.x - this.heroX, def.z - this.heroZ);
          if (d <= def.radius + 0.4) {
            return {
              kind: 'hotspot',
              id: 'board_companion_cruise',
              label: `Ride Miami #40 with ${compNpc.cast.name} 🌊`,
              sub: 'Hop on #40 together for a live 3D Biscayne Bay tandem ride',
              isObjective: true,
              dist: d,
            };
          }
        }
      }
    }

    let best: NearbyContext | null = null;
    for (const n of this.npcs) {
      const d = Math.hypot(n.x - this.heroX, n.z - this.heroZ);
      const effectiveDist = this.companionNpcId === n.cast.id ? d + 1.3 : d;
      if (d <= 3.2 && (!best || (n.isObjective && !best.isObjective) || effectiveDist < best.dist)) {
        const storyBeat = this.bridge.storyBeatForNpc(n.cast.id, this.location);
        const isCold = n.mode === 'cold' || this.bridge.isLockedOut(n.cast.id).locked;
        const isHomeGuest = this.location === 'home' && this.bridge.state.homeGuestId === n.cast.id;
        const isComp = this.companionNpcId === n.cast.id && !isHomeGuest;
        best = {
          kind: 'npc',
          id: n.cast.id,
          label: storyBeat
            ? `${n.cast.name} ★ · ${storyBeat.title}`
            : isCold
              ? `${n.cast.name} ❄ · Frozen Out`
              : isHomeGuest
                ? `${n.cast.name} ♥ · At Your Loft`
                : isComp
                  ? `${n.cast.name} ♥ · Walking With You`
                  : `Talk to ${n.cast.name}`,
          sub: isHomeGuest
            ? 'Tap to hang out on the couch, pour drinks, have dinner or stay till dawn'
            : isComp
              ? 'Walk down to Miami #40 to ride together, or tap to talk'
              : n.cast.role,
          isObjective: n.isObjective,
          dist: effectiveDist,
        };
      }
    }
    if (best) return best;

    const hull = this.bridge.state.hullCondition ?? 100;
    for (const { def } of hotspots) {
      const d = Math.hypot(def.x - this.heroX, def.z - this.heroZ);
      if (d <= def.radius && (!best || d < best.dist)) {
        const isDamagedBay7 = def.id === 'bay7' && hull < 92;
        best = {
          kind: 'hotspot',
          id: def.id,
          label: isDamagedBay7 ? `Wrench #40 Hull (${hull}% → 100%) 🔧` : def.label,
          sub: isDamagedBay7
            ? 'Retune impeller & intake with Rory to clear race slump'
            : def.sub,
          isObjective: isDamagedBay7,
          dist: d,
        };
      }
    }
    return best;
  }

  public currentZoneLabel(): string {
    if (this.location === 'home') {
      return homeZoneLabel(this.heroX, this.heroZ, this.bridge.homeTierMeta().badge);
    }
    if (this.location === 'sandbar') return sandbarZoneLabel(this.heroX, this.heroZ);
    if (this.location === 'stiltsville') return stiltsvilleZoneLabel(this.heroX, this.heroZ);
    if (this.heroZ < -10.0) return 'BAY 7 · PADDOCK APRON';
    if (this.heroX < -6.6) return 'CAFÉ SERENO · VELVET DECK';
    if (this.heroX > 6.6) return 'EAST JETTY · SOUND STAGE';
    return 'THE BASIN · HOME PIER';
  }

  public snapCamera(): void {
    const heroY = this.groundY(this.heroX, this.heroZ);
    const sy = Math.sin(this.camYaw);
    const cy = Math.cos(this.camYaw);
    const sp = Math.sin(this.camPitch);
    const cp = Math.cos(this.camPitch);
    this.camPos.set(
      this.heroX - sy * cp * this.camDist,
      heroY + 1.35 + sp * this.camDist,
      this.heroZ - cy * cp * this.camDist
    );
    if (this.location === 'home') {
      this.camPos.z = Math.max(-6.12, this.camPos.z);
      if (this.heroZ < 3.4) this.camPos.x = clamp(this.camPos.x, -6.25, 6.25);
    }
    this.camLook.set(this.heroX, heroY + 1.32, this.heroZ);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  public update(
    dt: number,
    moveX: number,
    moveY: number,
    width: number,
    height: number
  ): { arrived?: { kind: 'npc' | 'hotspot'; id: string } } {
    this.clock += dt;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.fov = width < height ? 50 : 44;
    this.camera.updateProjectionMatrix();

    if (this.location === 'home' && this.homeRig) {
      const hm = this.homeRig;
      hm.waterMat.uniforms.uT.value = this.clock;
      for (const b of hm.bobbers) {
        b.obj.position.y = b.baseY + Math.sin(this.clock * b.freq + b.phase) * b.amp;
        b.obj.rotation.z = Math.sin(this.clock * b.freq * 0.78 + b.phase) * (b.roll ?? 0.018);
      }
      for (const eq of hm.eqBars) {
        eq.mesh.scale.y = hm.musicPlaying
          ? 0.45 + 1.45 * Math.pow(0.5 + 0.5 * Math.sin(this.clock * 7.6 + eq.phase), 1.5)
          : 0.22;
      }
      for (const h of hm.hotspotRings) {
        h.ring.scale.setScalar(1 + 0.06 * Math.sin(this.clock * 3.2 + h.def.x));
      }
    } else if (this.location === 'sandbar' && this.sandbarRig) {
      const sb = this.sandbarRig;
      sb.waterMat.uniforms.uT.value = this.clock;
      for (const b of sb.bobbers) {
        b.obj.position.y = b.baseY + Math.sin(this.clock * b.freq + b.phase) * b.amp;
        b.obj.rotation.z = Math.sin(this.clock * b.freq * 0.78 + b.phase) * (b.roll ?? 0.018);
      }
      for (const eq of sb.eqBars) {
        eq.mesh.scale.y = 0.45 + 1.35 * Math.pow(0.5 + 0.5 * Math.sin(this.clock * 7.2 + eq.phase), 1.5);
      }
      sb.partyBeams.forEach((beam, idx) => {
        beam.rotation.z = Math.sin(this.clock * 0.85 + idx * 1.4) * 0.24;
      });
      for (const h of sb.hotspotRings) {
        h.ring.scale.setScalar(1 + 0.06 * Math.sin(this.clock * 3.2 + h.def.x));
      }
    } else if (this.location === 'stiltsville' && this.stiltsvilleRig) {
      const st = this.stiltsvilleRig;
      st.waterMat.uniforms.uT.value = this.clock;
      for (const b of st.bobbers) {
        b.obj.position.y = b.baseY + Math.sin(this.clock * b.freq + b.phase) * b.amp;
        b.obj.rotation.z = Math.sin(this.clock * b.freq * 0.78 + b.phase) * (b.roll ?? 0.018);
      }
      for (const h of st.hotspotRings) {
        h.ring.scale.setScalar(1 + 0.06 * Math.sin(this.clock * 3.2 + h.def.x));
      }
    } else {
      this.waterMat.uniforms.uT.value = this.clock;
      // Animate Basin yachts, palms, docked ski, and sound-stage EQ bars
      for (const y of this.yachts) {
        y.obj.position.y = y.baseY + Math.sin(this.clock * 1.15 + y.phase) * 0.09;
        y.obj.rotation.z = Math.sin(this.clock * 0.85 + y.phase) * 0.025;
        y.obj.rotation.x = Math.cos(this.clock * 0.72 + y.phase) * 0.018;
      }
      for (const p of this.palms) {
        p.obj.rotation.z = Math.sin(this.clock * 1.1 + p.phase) * 0.024;
      }
      this.dockedSki.position.y = -1.04 + Math.sin(this.clock * 1.9) * 0.06;
      this.dockedSki.rotation.z = Math.sin(this.clock * 1.35) * 0.04;
      for (const eq of this.eqBars) {
        const s = 0.45 + 1.15 * Math.pow(0.5 + 0.5 * Math.sin(this.clock * 6.5 + eq.phase), 1.6);
        eq.mesh.scale.y = s;
      }
      for (const h of this.hotspotRings) {
        const pulse = 1 + 0.06 * Math.sin(this.clock * 3.2 + h.def.x);
        h.ring.scale.setScalar(pulse);
      }
    }

    // Hero movement (joystick / keyboard overrides tap-to-walk)
    let arrived: { kind: 'npc' | 'hotspot'; id: string } | undefined;
    let vx = 0;
    let vz = 0;
    const mag = Math.hypot(moveX, moveY);

    // Pushing the joystick while lounging on your living-room couch stands you right up smoothly!
    if (this.seatedScene?.kind === 'couch' && mag > 0.14) {
      this.endSeatedScene();
    }

    if (!this.talkTargetId && !this.stylePreviewActive && !this.seatedScene) {
      if (mag > 0.08) {
        this.walkGoal = null;
        this.walkTargetRing.visible = false;
        // Camera-relative movement: moveY > 0 is forward (away from camera)
        const fwdX = Math.sin(this.camYaw);
        const fwdZ = Math.cos(this.camYaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;
        const speed = mag > 0.76 ? 4.4 : 2.35;
        vx = (fwdX * moveY + rightX * moveX) * speed;
        vz = (fwdZ * moveY + rightZ * moveX) * speed;
      } else if (this.walkGoal) {
        const dx = this.walkGoal.x - this.heroX;
        const dz = this.walkGoal.z - this.heroZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45) {
          const g = this.walkGoal;
          this.walkGoal = null;
          this.walkTargetRing.visible = false;
          g.onArrive?.();
          if (g.arriveNpcId) arrived = { kind: 'npc', id: g.arriveNpcId };
          else if (g.arriveHotspotId) arrived = { kind: 'hotspot', id: g.arriveHotspotId };
        } else {
          const spd = this.walkGoal.speedOverride ?? (dist > 2.8 ? 3.8 : 2.25);
          vx = (dx / dist) * spd;
          vz = (dz / dist) * spd;
          this.walkTargetRing.scale.setScalar(1 + 0.14 * Math.sin(this.clock * 6.0));
        }
      }
    }

    const spdNow = Math.hypot(vx, vz);
    this.heroSpeed += (spdNow - this.heroSpeed) * Math.min(1, dt * 11);

    if (spdNow > 0.05 && !this.seatedScene) {
      const nx = this.heroX + vx * dt;
      const nz = this.heroZ + vz * dt;
      if (this.canWalk(nx, nz)) {
        this.heroX = nx;
        this.heroZ = nz;
      } else if (this.canWalk(nx, this.heroZ)) {
        this.heroX = nx;
      } else if (this.canWalk(this.heroX, nz)) {
        this.heroZ = nz;
      } else if (this.walkGoal) {
        const centerStepX = this.heroX - Math.sign(this.heroX) * 2.2 * dt;
        if (Math.abs(this.heroX) > 0.4 && this.canWalk(centerStepX, this.heroZ)) {
          this.heroX = centerStepX;
        } else {
          const cb = this.walkGoal.onArrive;
          this.walkGoal = null;
          this.walkTargetRing.visible = false;
          cb?.();
        }
      }
      const targetYaw = Math.atan2(vx, vz);
      let dYaw = targetYaw - this.heroYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      this.heroYaw += dYaw * Math.min(1, dt * 10);
    }

    if (this.stylePreviewActive && this.styleAutoSpin) {
      this.styleSpinYaw += dt * 0.92;
    }

    if (this.seatedScene) {
      this.heroX = this.seatedScene.seats.hero.x;
      this.heroZ = this.seatedScene.seats.hero.z;
      this.heroYaw = this.seatedScene.seats.hero.yaw;
    }
    const heroY = this.seatedScene ? this.seatedScene.seats.hero.seatY : this.groundY(this.heroX, this.heroZ);
    this.heroGroup.position.set(this.heroX, heroY, this.heroZ);
    this.heroGroup.rotation.y = this.stylePreviewActive ? this.heroYaw + this.styleSpinYaw : this.heroYaw;

    // Ankle-deep turquoise wading ripples whenever walking through Haulover Sandbar shallows!
    if (this.location === 'sandbar' && this.sandbarRig) {
      const ripples = this.sandbarRig.ripples;
      if (heroY < -0.02 && this.heroSpeed > 0.35 && ripples.length > 0) {
        this.rippleTimer -= dt;
        if (this.rippleTimer <= 0) {
          const r = ripples[this.rippleCursor % ripples.length];
          this.rippleCursor = (this.rippleCursor + 1) % ripples.length;
          r.age = 0.001;
          r.mesh.position.set(this.heroX, 0.014, this.heroZ);
          r.mesh.scale.setScalar(0.85);
          r.mesh.visible = true;
          this.rippleTimer = 0.26;
        }
      }
      for (const r of ripples) {
        if (r.age <= 0) continue;
        r.age += dt;
        if (r.age >= r.maxAge) {
          r.age = 0;
          r.mesh.visible = false;
        } else {
          const p = r.age / r.maxAge;
          r.mesh.scale.setScalar(0.85 + p * 3.4);
          (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.52 * (1 - p);
        }
      }
    }

    // Smooth Hero Idle ⇄ Walk ⇄ Run (or Seated Dinner/Couch, Home Vinyl Dance, or Live 3D Wardrobe Mirror!)
    const moveBlend = clamp(this.heroSpeed / 1.9, 0, 1);
    if (moveBlend >= 0.08 || this.seatedScene || this.talkTargetId) {
      this.homeDanceUntil = 0;
    }
    const homeGrooving = Boolean(
      this.location === 'home' &&
        this.homeRig?.musicPlaying &&
        this.clock < this.homeDanceUntil &&
        moveBlend < 0.08 &&
        !this.seatedScene &&
        !this.talkTargetId
    );
    if (this.seatedScene && this.heroRig && this.heroRigData) {
      if (this.heroWalkAct) this.heroWalkAct.setEffectiveWeight(0);
      if (this.heroRunAct && this.heroRunAct !== this.heroWalkAct) this.heroRunAct.setEffectiveWeight(0);
      if (this.heroDanceAct) this.heroDanceAct.setEffectiveWeight(0);
      applySeatedRigPose(
        this.heroRig,
        this.heroRigData,
        this.clock,
        0.2,
        this.seatedScene.kind,
        this.clock < this.seatedScene.toastUntil,
        +1
      );
    } else if (this.stylePreviewActive) {
      if (this.stylePose === 'dance' && this.heroMixer && this.heroDanceAct) {
        if (this.heroWalkAct) this.heroWalkAct.setEffectiveWeight(0);
        if (this.heroRunAct && this.heroRunAct !== this.heroWalkAct) this.heroRunAct.setEffectiveWeight(0);
        this.heroDanceAct.setEffectiveWeight(1.0);
        this.heroDanceAct.setEffectiveTimeScale(0.84);
        this.heroMixer.update(dt);
      } else if (this.stylePose === 'strut' && this.heroMixer && this.heroWalkAct) {
        if (this.heroDanceAct) this.heroDanceAct.setEffectiveWeight(0);
        if (this.heroRunAct && this.heroRunAct !== this.heroWalkAct) this.heroRunAct.setEffectiveWeight(0);
        this.heroWalkAct.setEffectiveWeight(1.0);
        this.heroWalkAct.setEffectiveTimeScale(0.95);
        this.heroMixer.update(dt);
      } else if (this.heroRigData) {
        if (this.heroDanceAct) this.heroDanceAct.setEffectiveWeight(0);
        applyIdlePoseWithLife(this.heroRigData, this.clock, 0, 1.0);
      }
      if (this.heroRig) {
        this.heroRig.position.y =
          (this.stylePose === 'stand' ? Math.sin(this.clock * 1.85) * 0.006 : 0) +
          (this.heroRig.userData.baseY ?? 0);
      }
    } else if (homeGrooving && this.heroMixer && this.heroDanceAct) {
      if (this.heroWalkAct) this.heroWalkAct.setEffectiveWeight(0);
      if (this.heroRunAct && this.heroRunAct !== this.heroWalkAct) this.heroRunAct.setEffectiveWeight(0);
      this.heroDanceAct.setEffectiveWeight(1.0);
      this.heroDanceAct.setEffectiveTimeScale(0.84);
      this.heroMixer.update(dt);
      if (this.heroRig) this.heroRig.position.y = this.heroRig.userData.baseY ?? 0;
    } else {
      if (this.heroDanceAct) this.heroDanceAct.setEffectiveWeight(0);
      if (this.heroMixer && moveBlend > 0.015) {
        const runW = clamp((this.heroSpeed - 2.6) / 1.5, 0, 1);
        if (this.heroWalkAct) {
          this.heroWalkAct.setEffectiveWeight(this.heroRunAct && this.heroRunAct !== this.heroWalkAct ? 1 - runW : 1);
          this.heroWalkAct.setEffectiveTimeScale(0.75 + moveBlend * 0.42);
        }
        if (this.heroRunAct && this.heroRunAct !== this.heroWalkAct) {
          this.heroRunAct.setEffectiveWeight(runW);
          this.heroRunAct.setEffectiveTimeScale(0.86 + runW * 0.25);
        }
        this.heroMixer.update(dt);
        if (this.heroRigData && moveBlend < 0.999) {
          applyIdlePoseWithLife(this.heroRigData, this.clock, 0, 1 - moveBlend);
        }
      } else if (this.heroRigData) {
        applyIdlePoseWithLife(this.heroRigData, this.clock, 0, 1.0);
      }
      if (this.heroRig) {
        this.heroRig.position.y =
          (moveBlend < 0.1 ? Math.sin(this.clock * 1.85) * 0.006 : 0) +
          (this.heroRig.userData.baseY ?? 0);
      }
    }

    // ---------- Ambient Living Marina Scheduler (Dock Strollers & Social Pairs) ----------
    if (!this.talkTargetId && !this.stylePreviewActive && !this.seatedScene && this.npcs.length > 1) {
      this.strollTimer -= dt;
      if (this.strollTimer <= 0) {
        this.strollTimer = 3.6;
        let activeStrollers = 0;
        for (const n of this.npcs) {
          if (n.mode === 'stroll' || n.goal) activeStrollers++;
        }
        if (activeStrollers < 3) {
          const landmarks = this.getLandmarksForCurrentWorld();
          for (let tries = 0; tries < this.npcs.length; tries++) {
            const cand = this.npcs[(this.strollCursor + tries) % this.npcs.length];
            if (
              cand.mode === 'idle' &&
              !cand.isObjective &&
              !cand.isDancing &&
              !cand.goal &&
              this.companionNpcId !== cand.cast.id &&
              Math.hypot(cand.x - this.heroX, cand.z - this.heroZ) > 3.4
            ) {
              const pt = landmarks[(this.strollCursor + tries * 3) % landmarks.length];
              const dPt = Math.hypot(pt.x - cand.x, pt.z - cand.z);
              if (dPt > 3.5 && this.canWalk(pt.x, pt.z)) {
                cand.mode = 'stroll';
                cand.peerId = null;
                cand.goal = {
                  x: pt.x,
                  z: pt.z,
                  speed: 1.38 + ((tries % 3) * 0.12),
                  onArrive: () => {
                    if (cand.mode === 'stroll') cand.mode = 'idle';
                    cand.baseYaw = Math.atan2(-cand.x, -cand.z);
                  },
                };
                this.strollCursor = (this.strollCursor + tries + 1) % this.npcs.length;
                break;
              }
            }
          }
        }
      }

      // Pair up nearby idle NPCs so they turn toward each other and gesture in dockside conversation!
      this.peerChatTimer -= dt;
      if (this.peerChatTimer <= 0) {
        this.peerChatTimer = 2.4;
        for (const a of this.npcs) {
          if (a.mode !== 'idle' || a.goal || this.companionNpcId === a.cast.id) continue;
          let partner: ActiveNpc | null = null;
          let bestD = 4.4;
          for (const b of this.npcs) {
            if (b === a || b.mode !== 'idle' || b.goal || this.companionNpcId === b.cast.id) continue;
            const d = Math.hypot(a.x - b.x, a.z - b.z);
            if (d > 1.1 && d < bestD) {
              bestD = d;
              partner = b;
            }
          }
            if (partner) {
            a.peerId = partner.cast.id;
            partner.peerId = a.cast.id;
            if (!a.gesture) a.gesture = { kind: 'peer', t: 0, dur: 2.2 };
          } else {
            a.peerId = null;
          }
        }
      }

      // Context-aware ambient 3D walk-by banter & overheard dockside chatter
      this.ambientBarkGlobalCd -= dt;
      if (this.ambientBarkGlobalCd <= 0 && !this.talkTargetId && !this.seatedScene) {
        let bestNpc: ActiveNpc | null = null;
        let bestDist = Infinity;
        for (const n of this.npcs) {
          if (n.mode === 'cold' || n.mode === 'walk_away' || this.bridge.isLockedOut(n.cast.id).locked) continue;
          if (n.speechBubble && this.clock < n.speechBubble.until) continue;
          if (this.clock - (n.lastBarkAt ?? -99) < 24) continue;
          const d = Math.hypot(n.x - this.heroX, n.z - this.heroZ);
          const maxR = n.peerId ? 8.5 : 4.6;
          if (d <= maxR && d < bestDist) {
            bestDist = d;
            bestNpc = n;
          }
        }
        if (bestNpc) {
          const bark = this.bridge.getAmbientBark(bestNpc.cast.id, {
            companionId: this.companionNpcId,
            location: this.location,
          });
          if (bark) {
            bestNpc.speechBubble = { text: bark.text, until: this.clock + 4.4, tone: bark.tone };
            bestNpc.lastBarkAt = this.clock;
            this.ambientBarkGlobalCd = 6.5;
          }
        } else {
          this.ambientBarkGlobalCd = 1.6;
        }
      }
    }

    // ---------- Per-Frame NPC Physical Locomotion, Seated Dates, Companion Follow & Rig Blending ----------
    let talkNpc: ActiveNpc | null = null;
    for (const n of this.npcs) {
      const isSeatedPartner = Boolean(this.seatedScene && this.seatedScene.npcId === n.cast.id);
      if (isSeatedPartner && this.seatedScene) {
        const gs = this.seatedScene.seats.guest;
        n.goal = null;
        n.speed = 0;
        n.x = gs.x;
        n.z = gs.z;
        n.yaw = gs.yaw;
        n.group.position.set(gs.x, gs.seatY, gs.z);
        n.group.rotation.y = gs.yaw;
        n.ring.visible = false;
        n.ring.position.y = 0.025;
        n.proxy.position.set(gs.x, gs.seatY + 0.95, gs.z);
        n.proxy.userData.pick.x = gs.x;
        n.proxy.userData.pick.z = gs.z;
        if (n.walkAct) n.walkAct.setEffectiveWeight(0);
        if (n.runAct) n.runAct.setEffectiveWeight(0);
        if (n.danceAct) n.danceAct.setEffectiveWeight(0);
        if (n.rigRoot && n.rigData) {
          applySeatedRigPose(
            n.rigRoot,
            n.rigData,
            this.clock,
            n.phase,
            this.seatedScene.kind,
            this.clock < this.seatedScene.toastUntil,
            -1
          );
        }
        continue;
      }
      n.ring.visible = this.location !== 'home';

      const isTalking = this.talkTargetId === n.cast.id;
      const dHero = Math.hypot(n.x - this.heroX, n.z - this.heroZ);

      // Pause ambient stroll if player walks right up to greet them
      if (n.mode === 'stroll' && dHero < 2.6 && !isTalking) {
        n.goal = null;
        n.mode = 'idle';
      }

      // Active Companion: walk / jog dynamically alongside Hero across the 3D world!
      if (n.mode === 'follow' && !isTalking && !n.goal) {
        const fwdX = Math.sin(this.heroYaw);
        const fwdZ = Math.cos(this.heroYaw);
        const rightX = Math.cos(this.heroYaw);
        const rightZ = -Math.sin(this.heroYaw);
        let fx = this.heroX + rightX * 1.08 - fwdX * 0.82;
        let fz = this.heroZ + rightZ * 1.08 - fwdZ * 0.82;
        if (!this.canWalk(fx, fz)) {
          fx = this.heroX - rightX * 1.08 - fwdX * 0.82;
          fz = this.heroZ - rightZ * 1.08 - fwdZ * 0.82;
        }
        if (!this.canWalk(fx, fz)) {
          fx = this.heroX - fwdX * 1.15;
          fz = this.heroZ - fwdZ * 1.15;
        }
        const df = Math.hypot(fx - n.x, fz - n.z);
        if (df > 0.65 && this.canWalk(fx, fz)) {
          const followSpd = df > 3.2 ? 4.2 : Math.max(1.95, this.heroSpeed * 1.05);
          const stepVx = ((fx - n.x) / df) * followSpd;
          const stepVz = ((fz - n.z) / df) * followSpd;
          this.stepNpcPosition(n, stepVx, stepVz, dt);
        } else {
          n.speed += (0 - n.speed) * Math.min(1, dt * 10);
        }
      } else if (n.mode === 'cold' && !isTalking && !n.goal && dHero < 2.55 && dHero > 0.15) {
        // Frozen-out character actively steps back and refuses to let you crowd them!
        const awayX = (n.x - this.heroX) / dHero;
        const awayZ = (n.z - this.heroZ) / dHero;
        const tx = n.x + awayX * 1.35;
        const tz = n.z + awayZ * 1.35;
        if (this.canWalk(tx, tz)) {
          n.goal = { x: tx, z: tz, speed: 1.85 };
          if (!n.speechBubble || this.clock > n.speechBubble.until) {
            n.speechBubble = { text: `"Not today. Keep walking."`, until: this.clock + 2.8, tone: 'cold' };
          }
          n.gesture = { kind: 'cold', t: 0, dur: 2.0 };
        }
        n.speed += (0 - n.speed) * Math.min(1, dt * 10);
      } else if (n.goal) {
        const gdx = n.goal.x - n.x;
        const gdz = n.goal.z - n.z;
        const gd = Math.hypot(gdx, gdz);
        if (gd < 0.36) {
          const cb = n.goal.onArrive;
          n.goal = null;
          n.speed = 0;
          cb?.();
        } else {
          const vxNpc = (gdx / gd) * n.goal.speed;
          const vzNpc = (gdz / gd) * n.goal.speed;
          const moved = this.stepNpcPosition(n, vxNpc, vzNpc, dt);
          if (!moved) {
            const cb = n.goal.onArrive;
            n.goal = null;
            n.speed = 0;
            if (n.mode === 'stroll') n.mode = 'idle';
            cb?.();
          }
        }
      } else {
        n.speed += (0 - n.speed) * Math.min(1, dt * 10);
      }

      // Sync visual transform & tap-pick cylinder to live (n.x, gy, n.z)
      const nGy = this.groundY(n.x, n.z);
      n.group.position.set(n.x, nGy, n.z);
      n.ring.position.y = Math.max(0.025, nGy < 0 ? -nGy + 0.025 : 0.025);
      n.proxy.position.set(n.x, nGy + 0.95, n.z);
      n.proxy.userData.pick.x = n.x;
      n.proxy.userData.pick.z = n.z;

      // Blend NPC walk / run / dance / idle + expressive upper-body gestures!
      const npcWalkBlend = clamp(n.speed / 1.75, 0, 1);
      const isCelebrating = this.clock < n.celebrateUntil;
      if (npcWalkBlend > 0.03 && n.mixer && n.walkAct) {
        if (n.danceAct) n.danceAct.setEffectiveWeight(0);
        const runW = n.runAct ? clamp((n.speed - 2.7) / 1.4, 0, 1) : 0;
        n.walkAct.setEffectiveWeight(1 - runW);
        n.walkAct.setEffectiveTimeScale(0.78 + npcWalkBlend * 0.4);
        if (n.runAct) {
          n.runAct.setEffectiveWeight(runW);
          n.runAct.setEffectiveTimeScale(0.86 + runW * 0.24);
        }
        n.mixer.update(dt);
        if (n.rigData && npcWalkBlend < 0.999) {
          applyIdlePoseWithLife(n.rigData, this.clock, n.phase, 1 - npcWalkBlend);
        }
        if (n.rigRoot) n.rigRoot.position.y = n.rigRoot.userData.baseY ?? 0;
      } else if ((n.isDancing || isCelebrating) && n.mixer && n.danceAct && !isTalking) {
        if (n.walkAct) n.walkAct.setEffectiveWeight(0);
        if (n.runAct) n.runAct.setEffectiveWeight(0);
        n.danceAct.setEffectiveWeight(1.0);
        n.danceAct.setEffectiveTimeScale(isCelebrating ? 0.92 : 0.76);
        n.mixer.update(dt);
        if (n.rigRoot) n.rigRoot.position.y = n.rigRoot.userData.baseY ?? 0;
      } else if (n.rigData) {
        applyIdlePoseWithLife(n.rigData, this.clock, n.phase, 1.0);
        if (n.rigRoot) {
          n.rigRoot.position.y =
            Math.sin(this.clock * 1.85 + n.phase) * 0.005 + (n.rigRoot.userData.baseY ?? 0);
        }
      }

      // Layer procedural physical body language (greet, flirt lean-in, bold gesture, head-shake refusal, peer talk)
      if (n.gesture && n.rigRoot && n.rigData && npcWalkBlend < 0.45) {
        n.gesture.t += dt;
        if (n.gesture.t >= n.gesture.dur) {
          n.gesture = null;
        } else {
          applyNpcGesturePose(n.rigRoot, n.rigData, n.gesture.kind, n.gesture.t, n.gesture.dur, n.phase);
        }
      }

      if (n.beacon) {
        n.beacon.visible = !this.talkTargetId && !this.stylePreviewActive;
        n.beacon.rotation.y = this.clock * 2.2;
        n.beacon.position.y = 2.22 + Math.sin(this.clock * 3.4) * 0.12;
      }

      // Facing yaw: heading while walking; back turned when cold; facing peer when chatting; facing Hero when near/talking!
      let wantYaw = n.baseYaw;
      if (n.speed > 0.15) {
        wantYaw = n.yaw;
      } else if (isTalking) {
        const angToHero = Math.atan2(this.heroX - n.x, this.heroZ - n.z);
        wantYaw = n.mode === 'cold' ? angToHero + 0.92 : angToHero;
      } else if (n.mode === 'cold') {
        wantYaw = dHero < 5.5 ? Math.atan2(n.x - this.heroX, n.z - this.heroZ) : n.baseYaw;
      } else if (dHero < 4.2) {
        wantYaw = Math.atan2(this.heroX - n.x, this.heroZ - n.z);
      } else if (n.peerId) {
        const peer = this.npcs.find(p => p.cast.id === n.peerId);
        if (peer) wantYaw = Math.atan2(peer.x - n.x, peer.z - n.z);
      }
      let dy = wantYaw - n.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      n.yaw += dy * Math.min(1, dt * (n.speed > 0.15 ? 8.5 : 5.2));
      n.group.rotation.y = n.yaw;
      if (isTalking) talkNpc = n;
    }

    // Hide any bystander NPC within 2.4m of the active conversation or dinner pair so nobody clips between Hero & Date!
    const focusX = this.seatedScene ? this.seatedScene.seats.tableX : talkNpc ? talkNpc.x : null;
    const focusZ = this.seatedScene ? this.seatedScene.seats.tableZ : talkNpc ? talkNpc.z : null;
    for (const n of this.npcs) {
      const keep =
        focusX === null ||
        focusZ === null ||
        n === talkNpc ||
        (this.seatedScene && this.seatedScene.npcId === n.cast.id) ||
        Math.hypot(n.x - focusX, n.z - focusZ) > 2.4;
      n.group.visible = Boolean(keep);
    }

    // Expire temporary live action camera when finished
    if (this.actionCam && this.clock >= this.actionCam.until) {
      this.actionCam = null;
    }

    // ---------- Cinematic Camera (Seated Dinner/Couch Two-Shot, Over-the-Shoulder Talk, Action Cam, Style Mirror, or 3rd-Person) ----------
    this.heroGroup.visible = true;
    const desiredPos = this.desiredPos;
    const desiredLook = this.desiredLook;
    if (this.seatedScene) {
      const seats = this.seatedScene.seats;
      const sy = seats.hero.seatY;
      const isPortrait = height > width;
      if (this.seatedScene.kind === 'dinner') {
        const zOff = isPortrait
          ? this.location === 'home'
            ? -2.78
            : -5.15
          : this.location === 'home'
            ? -2.15
            : -2.85;
        const xOff = this.location === 'home' ? (isPortrait ? -0.12 : -0.10) : 0.0;
        desiredPos.set(
          seats.tableX + xOff,
          sy + (this.location === 'home' ? (isPortrait ? 1.54 : 1.58) : 1.62),
          seats.tableZ + zOff
        );
        desiredLook.set(
          seats.tableX,
          sy + (this.location === 'home' ? (isPortrait ? 0.68 : 0.82) : isPortrait ? 0.48 : 0.88),
          seats.tableZ
        );
      } else {
        // Living-Room Sectional Couch Two-Shot inside Your Home Loft!
        const midX = (seats.hero.x + seats.guest.x) * 0.5;
        desiredPos.set(midX + 0.06, sy + (isPortrait ? 1.38 : 1.34), seats.hero.z + (isPortrait ? 3.45 : 2.75));
        desiredLook.set(midX, sy + (isPortrait ? 0.65 : 0.74), seats.hero.z + 0.18);
      }
    } else if (talkNpc) {
      // Over-the-shoulder cinematic two-shot: Hero visible on left foreground, 25k speaker facing you with full upper-body gestures!
      const talkGy = this.groundY(talkNpc.x, talkNpc.z);
      const h = talkNpc.cast.height ?? (talkNpc.cast.gender === 'male' ? 1.84 : 1.74);
      const dx = this.heroX - talkNpc.x;
      const dz = this.heroZ - talkNpc.z;
      const dPair = Math.hypot(dx, dz);
      const dirX = dPair > 0.2 ? dx / dPair : Math.sin(talkNpc.yaw);
      const dirZ = dPair > 0.2 ? dz / dPair : Math.cos(talkNpc.yaw);
      const heroRightX = dirZ;
      const heroRightZ = -dirX;
      const camDistFromNpc = Math.max(1.92, Math.min(2.35, dPair + 0.52));
      desiredPos.set(
        talkNpc.x + dirX * camDistFromNpc + heroRightX * 0.62,
        talkGy + h * 0.89,
        talkNpc.z + dirZ * camDistFromNpc + heroRightZ * 0.62
      );
      desiredLook.set(
        talkNpc.x + dirX * 0.22 - heroRightX * 0.08,
        talkGy + h * 0.72,
        talkNpc.z + dirZ * 0.22 - heroRightZ * 0.08
      );
    } else if (this.actionCam) {
      const actNpc = this.npcs.find(n => n.cast.id === this.actionCam!.npcId);
      if (actNpc) {
        const midX = (this.heroX + actNpc.x) * 0.5;
        const midZ = (this.heroZ + actNpc.z) * 0.5;
        const midY = this.groundY(midX, midZ);
        if (this.actionCam.kind === 'walk_away') {
          const ax = actNpc.x - this.heroX;
          const az = actNpc.z - this.heroZ;
          const ad = Math.max(0.5, Math.hypot(ax, az));
          const ux = ax / ad;
          const uz = az / ad;
          desiredPos.set(this.heroX - ux * 3.2 + uz * 0.9, heroY + 1.85, this.heroZ - uz * 3.2 - ux * 0.9);
          desiredLook.set(actNpc.x, this.groundY(actNpc.x, actNpc.z) + 1.35, actNpc.z);
        } else {
          const sy = Math.sin(this.heroYaw);
          const cy = Math.cos(this.heroYaw);
          desiredPos.set(midX - sy * 4.4 + cy * 1.1, midY + 2.15, midZ - cy * 4.4 - sy * 1.1);
          desiredLook.set(midX + sy * 1.2, midY + 1.25, midZ + cy * 1.2);
        }
      } else {
        this.actionCam = null;
        desiredPos.copy(this.camPos);
        desiredLook.copy(this.camLook);
      }
    } else if (this.stylePreviewActive) {
      const isPortrait = height > width;
      const dist = isPortrait ? 4.25 : 3.15;
      const fx = Math.sin(this.styleCamYaw);
      const fz = Math.cos(this.styleCamYaw);
      desiredPos.set(
        this.heroX + fx * dist,
        heroY + 1.12,
        this.heroZ + fz * dist
      );
      desiredLook.set(this.heroX, heroY + (isPortrait ? 0.34 : 0.62), this.heroZ);
    } else {
      const sy = Math.sin(this.camYaw);
      const cy = Math.cos(this.camYaw);
      const sp = Math.sin(this.camPitch);
      const cp = Math.cos(this.camPitch);
      desiredPos.set(
        this.heroX - sy * cp * this.camDist,
        heroY + Math.max(0.85, 1.38 + sp * this.camDist),
        this.heroZ - cy * cp * this.camDist
      );
      desiredLook.set(this.heroX, heroY + 1.28, this.heroZ);
    }
    if (this.location === 'home') {
      desiredPos.z = Math.max(-6.12, desiredPos.z);
      if (this.heroZ < 3.4) desiredPos.x = clamp(desiredPos.x, -6.25, 6.25);
    }
    const camAlpha = Math.min(1, dt * (this.seatedScene || talkNpc || this.stylePreviewActive ? 7.0 : 8.0));
    this.camPos.lerp(desiredPos, camAlpha);
    this.camLook.lerp(desiredLook, camAlpha);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    return { arrived };
  }

  /** Moves an NPC along (vx, vz) respecting walkable deck/sandbar polygons + central stair bridges. */
  private stepNpcPosition(n: ActiveNpc, vx: number, vz: number, dt: number): boolean {
    const spd = Math.hypot(vx, vz);
    n.speed += (spd - n.speed) * Math.min(1, dt * 10);
    const nx = n.x + vx * dt;
    const nz = n.z + vz * dt;
    let moved = false;
    if (this.canWalk(nx, nz)) {
      n.x = nx;
      n.z = nz;
      moved = true;
    } else if (this.canWalk(nx, n.z)) {
      n.x = nx;
      moved = true;
    } else if (this.canWalk(n.x, nz)) {
      n.z = nz;
      moved = true;
    } else {
      const bridgeX = n.x - Math.sign(n.x) * Math.max(1.4, spd) * dt;
      if (Math.abs(n.x) > 0.35 && this.canWalk(bridgeX, n.z)) {
        n.x = bridgeX;
        moved = true;
      }
    }
    if (moved && spd > 0.08) {
      const targetYaw = Math.atan2(vx, vz);
      let dYaw = targetYaw - n.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      n.yaw += dYaw * Math.min(1, dt * 9.5);
    }
    return moved;
  }

  /** Draws crisp zero-DOM projected NPC nameplates, companion/cold badges & 3D speech bubbles onto #ov canvas. */
  public drawOverlay(ctx: CanvasRenderingContext2D, width: number, height: number, dpr: number, topSafePx = 140): void {
    const hideLabels = Boolean(this.talkTargetId || this.stylePreviewActive || this.seatedScene?.kind === 'dinner');
    if (ctx.canvas.hidden !== hideLabels) ctx.canvas.hidden = hideLabels;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (hideLabels) return;

    const minY = Math.max(96, topSafePx);
    this.camera.updateMatrixWorld();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawBadge = (wx: number, wy: number, wz: number, txt: string, bg: string, fg: string) => {
      this.proj.set(wx, wy, wz);
      this.proj.project(this.camera);
      if (this.proj.z < -1 || this.proj.z > 1) return;
      const sx = (this.proj.x * 0.5 + 0.5) * width;
      const rawSy = (-this.proj.y * 0.5 + 0.5) * height;
      if (sx < 30 || sx > width - 30 || rawSy < 40 || rawSy > height - 68) return;
      const sy = Math.max(minY, rawSy);
      ctx.font = '800 11px Inter, sans-serif';
      const pw = ctx.measureText(txt).width + 16;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(sx - pw / 2, sy - 11, pw, 22, 11);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.fillText(txt, sx, sy + 0.5);
    };

    type BubbleSpec = { sx: number; sy: number; dist: number; text: string; tone: 'warm' | 'cold' | 'hype' };
    const bubbleQueue: BubbleSpec[] = [];

    for (const n of this.npcs) {
      const hasBubble = Boolean(n.speechBubble && this.clock < n.speechBubble.until);
      const isHomeGuest = this.location === 'home' && this.bridge.state.homeGuestId === n.cast.id;
      const isComp = this.companionNpcId === n.cast.id && !isHomeGuest;
      const isCold = n.mode === 'cold' || this.bridge.isLockedOut(n.cast.id).locked;
      const dist = Math.hypot(n.x - this.heroX, n.z - this.heroZ);
      if (dist > 24 && !n.isObjective && !isComp && !isHomeGuest && !hasBubble) continue;

      const isSeated = Boolean(this.seatedScene && this.seatedScene.npcId === n.cast.id);
      const gy = isSeated ? this.seatedScene!.seats.guest.seatY - 0.48 : this.groundY(n.x, n.z);
      this.proj.set(n.x, gy + (n.isObjective ? 2.55 : 2.08), n.z);
      this.proj.project(this.camera);
      if (this.proj.z < -1 || this.proj.z > 1) continue;
      const sx = (this.proj.x * 0.5 + 0.5) * width;
      const rawSy = (-this.proj.y * 0.5 + 0.5) * height;
      if (sx < -40 || sx > width + 40 || rawSy < 42 || rawSy > height - 60) continue;
      const sy = Math.max(minY + (hasBubble ? 32 : 0), rawSy);

      const label = n.isObjective
        ? `★ ${n.cast.name.toUpperCase()}`
        : isHomeGuest
          ? `♥ ${n.cast.name.toUpperCase()} · AT YOUR LOFT`
          : isComp
            ? `♥ ${n.cast.name.toUpperCase()} · WITH YOU`
            : isCold
              ? `❄ ${n.cast.name.toUpperCase()} · COLD`
              : n.cast.name.toUpperCase();
      ctx.font = n.isObjective || isComp || isHomeGuest ? '800 12px Inter, sans-serif' : '700 11px Inter, sans-serif';
      const tw = ctx.measureText(label).width;
      const pw = tw + 16;
      const ph = 22;

      ctx.fillStyle = n.isObjective
        ? 'rgba(255, 198, 42, 0.94)'
        : isHomeGuest
          ? 'rgba(255, 82, 134, 0.94)'
          : isComp
            ? 'rgba(45, 224, 139, 0.94)'
            : isCold
              ? 'rgba(18, 46, 78, 0.92)'
              : 'rgba(7, 22, 32, 0.82)';
      ctx.beginPath();
      ctx.roundRect(sx - pw / 2, sy - ph / 2, pw, ph, 11);
      ctx.fill();

      ctx.strokeStyle =
        n.isObjective || isComp || isHomeGuest
          ? '#ffffff'
          : isCold
            ? 'rgba(96, 165, 250, 0.75)'
            : 'rgba(164, 224, 240, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = n.isObjective || isComp ? '#071824' : isHomeGuest ? '#ffffff' : isCold ? '#bfdbfe' : '#f2fbfc';
      ctx.fillText(label, sx, sy + 0.5);

      if (hasBubble && n.speechBubble) {
        bubbleQueue.push({
          sx,
          sy,
          dist,
          text: n.speechBubble.text,
          tone: n.speechBubble.tone,
        });
      }
    }

    bubbleQueue.sort((a, b) => a.dist - b.dist);
    const placedBubbles: Array<[number, number, number, number]> = [];
    let drawnBubbles = 0;
    for (const b of bubbleQueue) {
      if (drawnBubbles >= 2) break;
      const raw = b.text.length > 64 ? `${b.text.slice(0, 62)}…` : b.text;
      ctx.font = '700 12px Inter, sans-serif';
      const bw = Math.min(width - 28, Math.max(110, ctx.measureText(raw).width + 22));
      const bh = 28;
      const bx = clamp(b.sx, bw / 2 + 12, width - bw / 2 - 12);
      const baseBy = Math.max(minY, b.sy - 30);
      const candidates = [baseBy, baseBy + 34, Math.max(minY, baseBy - 34)];
      const overlaps = (x: number, y: number) =>
        placedBubbles.some(
          ([x0, y0, x1, y1]) => x - bw / 2 - 4 < x1 && x + bw / 2 + 4 > x0 && y - bh / 2 - 4 < y1 && y + bh / 2 + 4 > y0
        );
      const by = candidates.find(cy => cy >= minY && cy <= height - 80 && !overlaps(bx, cy));
      if (by == null) continue;
      placedBubbles.push([bx - bw / 2, by - bh / 2, bx + bw / 2, by + bh / 2]);
      drawnBubbles += 1;

      ctx.fillStyle =
        b.tone === 'cold'
          ? 'rgba(15, 28, 48, 0.95)'
          : b.tone === 'hype'
            ? 'rgba(8, 34, 42, 0.95)'
            : 'rgba(10, 24, 36, 0.95)';
      ctx.beginPath();
      ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 10);
      ctx.fill();
      ctx.strokeStyle = b.tone === 'cold' ? '#60a5fa' : b.tone === 'hype' ? '#2de08b' : '#24d8e6';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(raw, bx, by + 0.5, bw - 16);
    }

    const guestOrCompId =
      this.companionNpcId || (this.location === 'home' ? this.bridge.state.homeGuestId : null);
    const compCast = guestOrCompId ? this.bridge.getCast(guestOrCompId) : null;
    const skiLabel = compCast
      ? `MIAMI #40 · RIDE WITH ${compCast.name.toUpperCase()} 🌊`
      : 'MIAMI #40 · BOARD SKI';
    const skiBg = compCast ? 'rgba(45, 224, 139, 0.95)' : 'rgba(36, 216, 230, 0.92)';

    if (this.location === 'home') {
      const trophies = (this.bridge.state.trophies || []).length;
      drawBadge(
        3.65,
        2.75,
        -6.1,
        `🏆 TROPHY WALL (${trophies}/13) · ${this.bridge.homeTierMeta().badge}`,
        'rgba(255, 198, 42, 0.94)',
        '#071824'
      );
      const skiDist = Math.hypot(-2.1 - this.heroX, 13.0 - this.heroZ);
      if (skiDist < 22) {
        drawBadge(-2.1, 0.85, 13.0, skiLabel, skiBg, '#071824');
      }
    } else if (this.location === 'sandbar') {
      const skiDist = Math.hypot(0 - this.heroX, -14.6 - this.heroZ);
      if (skiDist < 24) {
        drawBadge(0, 1.15, -14.6, compCast ? skiLabel : 'MIAMI #40 · CRUISE / RACE', skiBg, '#071824');
      }
    } else if (this.location === 'stiltsville') {
      const skiDist = Math.hypot(-1.6 - this.heroX, STILT_Z - 11.4 - this.heroZ);
      if (skiDist < 24) {
        drawBadge(-1.6, 1.25, STILT_Z - 11.4, compCast ? skiLabel : 'MIAMI #40 · CRUISE BAY', skiBg, '#071824');
      }
    } else {
      const skiDist = Math.hypot(0 - this.heroX, 11.5 - this.heroZ);
      if (skiDist < 22) {
        drawBadge(0, 1.35, 11.8, skiLabel, skiBg, '#071824');
      }
      const hull = this.bridge.state.hullCondition ?? 100;
      if (hull < 88) {
        drawBadge(-4.1, 2.35, -5.4, `🔧 BAY 7 · HULL ${hull}% (WRENCH #40)`, 'rgba(249, 115, 22, 0.95)', '#071824');
      } else if (this.winPropsGroup.visible) {
        drawBadge(-2.55, 2.05, -5.5, `🏆 #40 P1 CHAMPIONS (${this.bridge.state.racesWon}W)`, 'rgba(251, 191, 36, 0.95)', '#071824');
      }
      const homeDist = Math.hypot(-7.4 - this.heroX, -13.2 - this.heroZ);
      if (homeDist < 19) {
        const schedId = this.bridge.state.scheduledHomeGuestId || this.bridge.state.homeGuestId;
        const gName = schedId ? this.bridge.getCast(schedId)?.name : null;
        drawBadge(
          -7.4,
          2.85,
          -13.2,
          gName ? `🏠 YOUR LOFT · ${gName.toUpperCase()} INSIDE` : '🏠 YOUR HOME LOFT',
          'rgba(255, 82, 134, 0.94)',
          '#ffffff'
        );
      }
    }
  }

  public dispose(): void {
    this.deckTex.dispose();
    this.apronTex.dispose();
    this.waterNoiseTex.dispose();
    this.sandbarRig?.dispose();
    this.stiltsvilleRig?.dispose();
    this.homeRig?.dispose();
    if (this.envTex) this.envTex.dispose();
  }
}
