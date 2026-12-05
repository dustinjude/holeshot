import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CharacterWardrobe, InputState, MissionState, SaveState, SkiDef } from "../types";
import { SKIS } from "../data/skis";
import { SKI_PAINTS } from "../data/campaign";
import { waveHeight, waveSlope } from "./waves";
import type { MiamiWorld } from "./world";
import { applyWardrobeToRig, buildAccessoryPack, type AccessoryPack } from "./wardrobe";

const loader = new GLTFLoader();
const skiCache = new Map<string, Promise<THREE.Group>>();
let riderTplPromise: Promise<THREE.Group> | null = null;

function makeSoftDotTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(235,250,255,0.65)");
  g.addColorStop(1, "rgba(220,245,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Feathered frothy twin V-wake foam texture (zero flat solid grey trapezoid!)
function makeWakeTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, 128, 256);

  // Twin frothy whitewater wake rails fading cleanly to transparent edges & tail
  for (let y = 0; y < 256; y++) {
    const v = y / 255; // 0 = right behind jet ski nozzle, 1 = faded tail
    const fade = Math.pow(1 - v, 1.55) * Math.min(1, v * 10);
    const g = x.createLinearGradient(0, y, 128, y);
    g.addColorStop(0.0, "rgba(235,252,255,0)");
    g.addColorStop(0.16, `rgba(245,254,255,${(0.78 * fade).toFixed(3)})`);
    g.addColorStop(0.32, `rgba(195,244,255,${(0.28 * fade).toFixed(3)})`);
    g.addColorStop(0.50, `rgba(255,255,255,${(0.52 * fade * (1 - v * 0.55)).toFixed(3)})`);
    g.addColorStop(0.68, `rgba(195,244,255,${(0.28 * fade).toFixed(3)})`);
    g.addColorStop(0.84, `rgba(245,254,255,${(0.78 * fade).toFixed(3)})`);
    g.addColorStop(1.0, "rgba(235,252,255,0)");
    x.fillStyle = g;
    x.fillRect(0, y, 128, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function angDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

async function loadSkiModel(modelDir: string): Promise<THREE.Group> {
  if (!skiCache.has(modelDir)) {
    skiCache.set(
      modelDir,
      loader.loadAsync(`/${modelDir}model.json`).then(gltf => {
        const root = gltf.scene;
        root.traverse(o => {
          if (o instanceof THREE.Mesh) {
            o.castShadow = false;
            o.receiveShadow = true;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of mats) {
              const sm = m as THREE.MeshStandardMaterial;
              if (sm.map) sm.map.colorSpace = THREE.SRGBColorSpace;
              if (sm.emissiveMap) sm.emissiveMap.colorSpace = THREE.SRGBColorSpace;
              if (typeof sm.roughness === "number") sm.roughness = Math.max(0.18, Math.min(0.62, sm.roughness));
              sm.needsUpdate = true;
            }
          }
        });
        root.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(root);
        const rawSz = rawBox.getSize(new THREE.Vector3());
        // Orient every ski bow cleanly along +Z (models with X long-axis have bow at -X -> rotate +PI/2 around Y)
        if (rawSz.x > rawSz.z) {
          root.rotation.y = Math.PI / 2;
          root.updateMatrixWorld(true);
        }
        const box = new THREE.Box3().setFromObject(root);
        const sz = box.getSize(new THREE.Vector3());
        const ctr = box.getCenter(new THREE.Vector3());
        const sc = 3.25 / Math.max(sz.x, sz.z, 1);
        root.scale.setScalar(sc);
        root.position.set(-ctr.x * sc, -box.min.y * sc, -ctr.z * sc);
        const wrap = new THREE.Group();
        wrap.add(root);
        return wrap;
      })
    );
  }
  const tpl = await skiCache.get(modelDir)!;
  return tpl.clone(true);
}

function aimBone(bone: THREE.Bone | undefined, child: THREE.Bone | undefined, targetLocal: THREE.Vector3) {
  if (!bone || !child || !bone.parent) return;
  bone.updateMatrixWorld(true);
  const p = new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld);
  const c = new THREE.Vector3().setFromMatrixPosition(child.matrixWorld);
  const curDir = c.sub(p).normalize();
  const wantDir = targetLocal.clone().sub(p).normalize();
  if (curDir.lengthSq() < 0.0001 || wantDir.lengthSq() < 0.0001) return;
  const deltaW = new THREE.Quaternion().setFromUnitVectors(curDir, wantDir);
  const parentWQ = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentWQ);
  const boneWQ = new THREE.Quaternion();
  bone.getWorldQuaternion(boneWQ);
  boneWQ.premultiply(deltaW);
  bone.quaternion.copy(parentWQ.invert().multiply(boneWQ));
  bone.updateMatrixWorld(true);
}

// Loads real 3D rigged racer (models/hero-race/) posed via exact world-space IK onto the handlebars & footwells!
async function loadMountedRider(): Promise<THREE.Group> {
  if (!riderTplPromise) {
    riderTplPromise = loader.loadAsync("/models/hero-race/model.json").then(gltf => {
      const root = gltf.scene;
      const bones: Record<string, THREE.Bone> = {};
      root.traverse(o => {
        if (o instanceof THREE.Mesh) {
          o.frustumCulled = false;
          o.castShadow = false;
          o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            const sm = m as THREE.MeshStandardMaterial;
            if (sm.map) sm.map.colorSpace = THREE.SRGBColorSpace;
            if (typeof sm.roughness === "number") sm.roughness = Math.max(0.45, Math.min(0.75, sm.roughness));
            sm.needsUpdate = true;
          }
        }
        if ((o as THREE.Bone).isBone) {
          bones[o.name.replace(/^mixamorig:?/i, "").toLowerCase()] = o as THREE.Bone;
        }
      });

      // Normalize height using bone bounds
      root.updateMatrixWorld(true);
      let minY = Infinity, maxY = -Infinity;
      const bv = new THREE.Vector3();
      for (const b of Object.values(bones)) {
        bv.setFromMatrixPosition(b.matrixWorld);
        if (bv.y < minY) minY = bv.y;
        if (bv.y > maxY) maxY = bv.y;
      }
      const sc = 1.66 / Math.max(0.5, maxY - minY);
      root.scale.setScalar(sc);
      root.position.set(0, -minY * sc, 0);

      const wrap = new THREE.Group();
      wrap.add(root);
      wrap.position.set(0, 0.24, -0.42);
      wrap.updateMatrixWorld(true);

      // Athletic forward crouch + exact world-space IK aiming arms onto the handlebars & knees into footwells!
      aimBone(bones["spine"], bones["spine02"] || bones["spine01"], new THREE.Vector3(0, 1.38, -0.14));
      aimBone(bones["neck"], bones["head"], new THREE.Vector3(0, 1.62, 0.04));

      // Right arm (screen right = -X) & Left arm (screen left = +X) gripping the bars cleanly!
      aimBone(bones["leftarm"], bones["leftforearm"], new THREE.Vector3(0.32, 1.12, -0.02));
      aimBone(bones["leftforearm"], bones["lefthand"], new THREE.Vector3(0.34, 1.06, 0.44));
      aimBone(bones["rightarm"], bones["rightforearm"], new THREE.Vector3(-0.32, 1.12, -0.02));
      aimBone(bones["rightforearm"], bones["righthand"], new THREE.Vector3(-0.34, 1.06, 0.44));

      // Legs straddling the seat firmly into the jet ski footwells
      aimBone(bones["leftupleg"], bones["leftleg"], new THREE.Vector3(0.28, 0.72, -0.14));
      aimBone(bones["leftleg"], bones["leftfoot"], new THREE.Vector3(0.30, 0.34, -0.44));
      aimBone(bones["rightupleg"], bones["rightleg"], new THREE.Vector3(-0.28, 0.72, -0.14));
      aimBone(bones["rightleg"], bones["rightfoot"], new THREE.Vector3(-0.30, 0.34, -0.44));

      return wrap;
    });
  }
  const tpl = await riderTplPromise;
  return SkeletonUtils.clone(tpl) as THREE.Group;
}

interface AiRacer {
  id: string;
  name: string;
  group: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  roll: number;
  speed: number;
  trackIdx: number;
  gateIdx: number;
  lap: number;
  finished: boolean;
  skill: number;
  laneOffset: number;
  progressSteps: number;
}

interface PatrolBoat {
  group: THREE.Group;
  redLight: THREE.Mesh;
  blueLight: THREE.Mesh;
  cone: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  patrolCenter: [number, number];
  patrolPhase: number;
}

export class JetSkiSystem {
  public readonly group = new THREE.Group();
  public x = 0;
  public y = -1.0;
  public z = 14.5;
  public vx = 0;
  public vz = 0;
  public vy = 0;
  public yaw = 0;
  public speed = 0;
  public steerState = 0; // Smoothed handlebar angle (-1..+1, Claude v1 core.js style!)
  public trackIdx = 0;
  public laneOffset = 0;
  public slipAngle = 0;
  public roll = 0;
  public pitch = 0;
  public boostMeter = 1;
  public boostActive = false;
  public apexSurge = 0;
  public airTime = 0;
  public lastLandingAir = 0;
  public sprayIntensity = 0;
  public comboCount = 0;
  public comboTimer = 0;
  private airSpin = 0;
  private launchedFromWake = false;
  private wrongWaySec = 0;
  private offCourseSec = 0;

  public readonly aiRacers: AiRacer[] = [];
  public readonly patrols: PatrolBoat[] = [];
  public chopper: { group: THREE.Group; rotor: THREE.Mesh; tailRotor: THREE.Mesh; beam: THREE.Mesh; x: number; z: number; yaw: number } | null = null;

  private readonly scene: THREE.Scene;
  private skiMesh: THREE.Group | null = null;
  private mountedRider: THREE.Group | null = null;
  private passengerMesh: THREE.Group | null = null;
  public passengerId: string | null = null;
  private currentSkiId = "";
  private carveTimer = 0;

  public resetMotion(x: number, z: number, yaw = 0, spd = 0, trackIdx = 0) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.speed = spd;
    this.vx = Math.sin(yaw) * spd;
    this.vz = Math.cos(yaw) * spd;
    this.vy = 0;
    this.steerState = 0;
    this.trackIdx = trackIdx;
    this.laneOffset = 0;
    this.slipAngle = 0;
    this.roll = 0;
    this.pitch = 0;
    this.airTime = 0;
    this.airSpin = 0;
    this.apexSurge = 0;
    this.carveTimer = 0;
    this.wrongWaySec = 0;
    this.offCourseSec = 0;
    this.wakePts.length = 0;
  }

  // Dynamic 3D Feathered V-Wake Foam Trail & Soft Mist Spray Particles
  private wakePts: { x: number; z: number; yaw: number; life: number }[] = [];
  private wakeMesh: THREE.Mesh;
  private wakePos: Float32Array;
  private sprayPts: THREE.Points;
  private sprayPos: Float32Array;
  private sprayVel: Float32Array;
  private sprayLife: Float32Array;
  private sprayIdx = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.group.position.set(this.x, this.y, this.z);
    scene.add(this.group);

    // Feathered UV-mapped V-Wake foam ribbon (zero flat grey trapezoid!)
    const maxSegs = 40;
    this.wakePos = new Float32Array(maxSegs * 2 * 3);
    const wakeUv = new Float32Array(maxSegs * 2 * 2);
    const wGeo = new THREE.BufferGeometry();
    const indices: number[] = [];
    for (let i = 0; i < maxSegs; i++) {
      const v = i / (maxSegs - 1);
      wakeUv[i * 4] = 0;
      wakeUv[i * 4 + 1] = v;
      wakeUv[i * 4 + 2] = 1;
      wakeUv[i * 4 + 3] = v;
      if (i < maxSegs - 1) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
    wGeo.setAttribute("position", new THREE.BufferAttribute(this.wakePos, 3));
    wGeo.setAttribute("uv", new THREE.BufferAttribute(wakeUv, 2));
    wGeo.setIndex(indices);
    this.wakeMesh = new THREE.Mesh(
      wGeo,
      new THREE.MeshBasicMaterial({
        map: makeWakeTex(),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.wakeMesh.frustumCulled = false;
    scene.add(this.wakeMesh);

    // Soft circular misty water spray particle cloud
    const S = 140;
    this.sprayPos = new Float32Array(S * 3);
    this.sprayVel = new Float32Array(S * 3);
    this.sprayLife = new Float32Array(S);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(this.sprayPos, 3));
    this.sprayPts = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({
        map: makeSoftDotTex(),
        color: 0xeafaff,
        size: 0.32,
        transparent: true,
        opacity: 0.48,
        depthWrite: false
      })
    );
    this.sprayPts.frustumCulled = false;
    scene.add(this.sprayPts);

    this.buildPatrolBoats();
  }

  private currentPaintId = "default";

  public async setSki(skiId: string, paintId?: string) {
    if (paintId) this.currentPaintId = paintId;
    if (this.currentSkiId === skiId && this.skiMesh) {
      this.applySkiPaint(this.currentPaintId);
      return;
    }
    const def = SKIS.find(s => s.id === skiId) || SKIS[0];
    this.currentSkiId = def.id;
    const mesh = await loadSkiModel(def.model);
    if (this.skiMesh) this.group.remove(this.skiMesh);
    this.skiMesh = mesh;
    this.group.add(mesh);
    this.applySkiPaint(this.currentPaintId);

    // Mount real 3D rigged racer onto the jet ski (zero primitive cylinder/sphere!)
    if (!this.mountedRider) {
      try {
        const rider = await loadMountedRider();
        rider.visible = false;
        this.group.add(rider);
        this.mountedRider = rider;
      } catch {
        // Ignore if offline
      }
    }
  }

  public applySkiPaint(paintId: string) {
    this.currentPaintId = paintId || "default";
    if (!this.skiMesh) return;
    const sw = SKI_PAINTS.find(p => p.id === this.currentPaintId);
    const isDefault = !sw || sw.id === "default";
    const tint = new THREE.Color(isDefault ? "#ffffff" : sw.hex);
    this.skiMesh.traverse(o => {
      if (o instanceof THREE.Mesh) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          const sm = m as THREE.MeshStandardMaterial;
          if (!sm.color) continue;
          if (isDefault) {
            sm.color.setHex(0xffffff);
            sm.emissive.setHex(0x000000);
            sm.emissiveIntensity = 0;
          } else {
            sm.color.copy(tint).lerp(new THREE.Color(0xffffff), 0.32);
            sm.emissive.copy(tint);
            sm.emissiveIntensity = 0.08;
          }
          sm.needsUpdate = true;
        }
      }
    });
  }

  public fireHoleshotLaunch(mission: MissionState): "perfect" | "good" | "bog" {
    const rev = mission.launchRev;
    let spd = 8.5;
    let res: "perfect" | "good" | "bog" = "bog";
    if (rev >= 0.58 && rev <= 0.92) {
      spd = 26.5;
      this.boostMeter = 1.0;
      this.apexSurge = 1.65;
      mission.flowLevel = Math.min(5, Math.max(mission.flowLevel, 1));
      res = "perfect";
    } else if (rev >= 0.28 && rev < 0.58) {
      spd = 17.5;
      this.apexSurge = 0.65;
      res = "good";
    }
    this.speed = spd;
    this.vx = Math.sin(this.yaw) * spd;
    this.vz = Math.cos(this.yaw) * spd;
    mission.holeshotResult = res;
    return res;
  }

  public setRiderVisible(v: boolean) {
    if (this.mountedRider) this.mountedRider.visible = v;
    if (this.passengerMesh) this.passengerMesh.visible = v && !!this.passengerId;
  }

  private passengerAcc: AccessoryPack | null = null;

  public async setPassenger(npcId: string | null, wardrobe?: CharacterWardrobe) {
    if (this.passengerId === npcId) {
      if (this.passengerMesh) {
        this.passengerMesh.visible = !!npcId && !!this.mountedRider?.visible;
        if (wardrobe) applyWardrobeToRig(this.passengerMesh, this.passengerAcc, wardrobe);
      }
      return;
    }
    this.passengerId = npcId;
    if (this.passengerMesh) {
      this.group.remove(this.passengerMesh);
      this.passengerMesh = null;
      this.passengerAcc = null;
    }
    if (!npcId) return;
    try {
      const gltf = await loader.loadAsync(`/models/people/${npcId}/model.json`);
      if (this.passengerId !== npcId) return;
      const root = gltf.scene;
      root.traverse(o => {
        if (o instanceof THREE.Mesh) {
          o.frustumCulled = false;
          o.castShadow = true;
          o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            const sm = m as THREE.MeshStandardMaterial;
            if (sm.map) sm.map.colorSpace = THREE.SRGBColorSpace;
            sm.needsUpdate = true;
          }
        }
      });
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const sz = box.getSize(new THREE.Vector3());
      const ctr = box.getCenter(new THREE.Vector3());
      const sc = 1.62 / Math.max(0.5, sz.y);
      root.scale.setScalar(sc);
      root.position.set(-ctr.x * sc, -box.min.y * sc, -ctr.z * sc);
      const wrap = new THREE.Group();
      wrap.add(root);
      const acc = buildAccessoryPack();
      acc.headGroup.position.set(0, 1.48, 0.02);
      acc.torsoGroup.position.set(0, 1.20, 0.02);
      wrap.add(acc.headGroup, acc.torsoGroup);
      if (wardrobe) applyWardrobeToRig(wrap, acc, wardrobe);
      // Seated directly behind the player gripping into the carve!
      wrap.position.set(0, 0.14, -0.94);
      wrap.rotation.x = 0.22;
      wrap.visible = !!this.mountedRider?.visible;
      this.group.add(wrap);
      this.passengerMesh = wrap;
      this.passengerAcc = acc;
    } catch {
      // Ignore if passenger mesh fails to load
    }
  }

  public getSpec(save: SaveState): SkiDef {
    const base = SKIS.find(s => s.id === save.skiId) || SKIS[0];
    return {
      ...base,
      topSpeed: base.topSpeed + save.upgrades.engine * 1.45,
      accel: base.accel + save.upgrades.pump * 1.65,
      carve: base.carve + save.upgrades.hull * 0.19
    };
  }

  public update(
    dt: number,
    t: number,
    riding: boolean,
    input: InputState,
    save: SaveState,
    world: MiamiWorld,
    mission: MissionState,
    onStunt?: (label: string, airSec: number, reward: number, combo: number) => void,
    onSplash?: () => void,
    onSlideBoost?: () => void,
    onRescue?: () => void
  ) {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    const spec = this.getSpec(save);
    const isDrag = mission.kind === "drag";
    const isCircuitRace = (mission.kind === "race" || mission.kind === "grudge") && world.trackPts.length > 20;
    const lockedStart = !isDrag && mission.kind !== "none" && mission.countdown > 0;

    if (!riding) {
      // Gently bob in water when docked
      const wy = waveHeight(this.x, this.z, t);
      this.y += (wy + 0.08 - this.y) * (1 - Math.exp(-8 * dt));
      this.speed *= Math.exp(-3 * dt);
      this.vx *= Math.exp(-3 * dt);
      this.vz *= Math.exp(-3 * dt);
      this.steerState *= Math.exp(-8 * dt);
      this.slipAngle *= Math.exp(-5 * dt);
      this.roll *= Math.exp(-5 * dt);
      this.pitch = Math.sin(t * 1.6) * 0.03;
      this.group.position.set(this.x, this.y, this.z);
      this.group.rotation.set(this.pitch, this.yaw, this.roll, "YXZ");
      this.updateWakeAndSpray(dt, t, false);
      return;
    }

    // Dedicated Straight-Line 1,000-Ft Pro Drag Mode physics!
    if (isDrag) {
      this.yaw = 0;
      this.steerState = 0;
      this.x += (-1.65 - this.x) * (1 - Math.exp(-10 * dt));
      if (mission.dragPhase === "green") {
        const trimMul = 1 + mission.dragTrimHits * 0.095 + (this.apexSurge > 0 ? 0.16 : 0);
        const topSpd = spec.topSpeed * 1.24 * trimMul;
        const accelRate = (spec.accel * 1.38) * trimMul;
        this.speed = Math.min(topSpd, this.speed + accelRate * dt);
        if (this.apexSurge > 0) this.apexSurge = Math.max(0, this.apexSurge - dt);
        this.z += this.speed * dt;
        mission.dragDist = Math.max(0, this.z - 34);
        this.boostActive = this.apexSurge > 0;
      } else if (mission.dragPhase === "done") {
        this.speed *= Math.exp(-2.2 * dt);
        this.z += this.speed * dt;
        this.boostActive = false;
      } else {
        this.speed = 0;
        this.z = 34;
        this.boostActive = false;
      }
      this.vx = 0;
      this.vz = this.speed;
      const wy = waveHeight(this.x, this.z, t);
      this.y += (wy + 0.1 - this.y) * (1 - Math.exp(-14 * dt));
      this.pitch = -Math.min(0.22, this.speed * 0.0055);
      this.roll = Math.sin(t * 8) * 0.018;
      this.group.position.set(this.x, this.y, this.z);
      this.group.rotation.set(this.pitch, 0, this.roll, "YXZ");
      this.updateWakeAndSpray(dt, t, this.speed > 4);
      return;
    }

    // 3-2-1 Holeshot Launch Rev Meter — works seamlessly in Auto-Steer (hold anywhere / Boost / Space) AND manual modes!
    if (lockedStart) {
      const revving = input.gas || input.boost || input.brake || input.moveY < -0.25 || Math.abs(input.moveX) > 0.08;
      if (revving) {
        mission.launchRev = Math.min(1, mission.launchRev + dt * 0.90);
      } else {
        mission.launchRev = Math.max(0, mission.launchRev - dt * 0.52);
      }
      this.steerState *= Math.exp(-10 * dt);
      const wy = waveHeight(this.x, this.z, t);
      this.y += (wy + 0.08 - this.y) * (1 - Math.exp(-12 * dt));
      this.pitch = -0.04 - mission.launchRev * 0.06;
      this.roll = Math.sin(t * 14) * mission.launchRev * 0.025;
      this.group.position.set(this.x, this.y, this.z);
      this.group.rotation.set(this.pitch, this.yaw, this.roll, "YXZ");
      this.updateWakeAndSpray(dt, t, false);
      return;
    }

    const rawSteer = -clamp(input.moveX, -1, 1); // +1 = Left (+yaw), -1 = Right (-yaw)
    const brake = input.brake || input.moveY > 0.35;
    const autoGas = save.controlMode === "autosteer" && !brake;
    const manualGas = input.gas || input.moveY < -0.25;
    let baseThrottle = autoGas || manualGas ? 1 : 0;

    this.boostActive = input.boost && this.boostMeter > 0.06 && !brake;
    if (this.boostActive) {
      this.boostMeter = Math.max(0, this.boostMeter - dt * 0.28);
    } else {
      this.boostMeter = Math.min(1, this.boostMeter + dt * 0.16);
    }

    // Fixed-step physics sub-stepping (<= 1/90s per step, matching Claude v1 stability across 30/60/120Hz displays!)
    const subSteps = Math.max(1, Math.min(5, Math.ceil(dt / (1 / 90))));
    const subDt = dt / subSteps;
    const pts = world.trackPts;
    const N = pts.length;

    // Track spline position & compute Claude v1 Pure-Pursuit Rider Aids (silky lane holding + hairpin corner trim)
    let wantSteer = rawSteer;
    let aidThrottleCap = 1.0;

    if (isCircuitRace && N > 0) {
      this.trackIdx = world.findTrackIdx(this.x, this.z, this.trackIdx);
      const sp = pts[this.trackIdx];
      const spRx = -sp.tz, spRz = sp.tx; // True Right perpendicular to track spline
      this.laneOffset = (this.x - sp.x) * spRx + (this.z - sp.z) * spRz;
      mission.trackIdx = this.trackIdx;
      mission.laneOffset = this.laneOffset;

      if (save.riderAids) {
        // Pure-pursuit aim point ahead on the spline naturally combines heading alignment + lane centering!
        const look = 6 + Math.floor(this.speed * 0.24);
        const ahead = pts[(this.trackIdx + look) % N];
        const laneW = Math.min(sp.w, ahead.w);
        const edgeRatio = Math.abs(this.laneOffset) / Math.max(6, laneW) - 0.38;

        let maxCurv = 0;
        for (let k = 0; k <= look + 8; k += 2) {
          const c = Math.abs(pts[(this.trackIdx + k) % N].k);
          if (c > maxCurv) maxCurv = c;
        }
        const aimYaw = Math.atan2(ahead.x - this.x, ahead.z - this.z);
        const yawErr = angDiff(aimYaw, this.yaw);
        // Positive laneOffset = right of center -> positive help steers LEFT (+yaw) back into lane!
        const lanePull = edgeRatio > 0 ? (this.laneOffset > 0 ? edgeRatio : -edgeRatio) * 1.45 : 0;
        const aidLim = clamp(0.50 + maxCurv * 5.8, 0.46, 0.90);
        const help = clamp(yawErr * 1.55 + lanePull, -aidLim, aidLim);
        wantSteer = clamp(rawSteer + help * (1 - 0.78 * Math.abs(rawSteer)), -1, 1);

        // Smooth corner throttle trim before sharp hairpins so the ski carves rails instead of washing wide!
        if (baseThrottle > 0 && !this.boostActive && maxCurv > 0.018) {
          aidThrottleCap = clamp(1.04 - maxCurv * 9.5, 0.66, 1.0);
        }
      }

      // Track off-course & wrong-way timers for clean Auto-Rescue
      const headingDot = Math.sin(this.yaw) * sp.tx + Math.cos(this.yaw) * sp.tz;
      if (Math.abs(this.laneOffset) > sp.w * 1.45) {
        this.offCourseSec += dt;
        mission.offCourseSec = this.offCourseSec;
        if (this.offCourseSec > 0.45 && mission.flowLevel > 0) {
          mission.flowLevel = 0;
        }
      } else {
        this.offCourseSec = Math.max(0, this.offCourseSec - dt * 2.5);
        mission.offCourseSec = this.offCourseSec;
      }
      if (headingDot < -0.35 && this.speed > 4) {
        this.wrongWaySec += dt;
      } else {
        this.wrongWaySec = Math.max(0, this.wrongWaySec - dt * 2);
      }

      if (this.offCourseSec > 1.75 || this.wrongWaySec > 1.65) {
        // Smooth Claude v1 Auto-Rescue back onto the spline centerline at speed!
        this.x = sp.x;
        this.z = sp.z;
        this.yaw = sp.yaw;
        this.speed = Math.max(15, this.speed * 0.72);
        this.vx = sp.tx * this.speed;
        this.vz = sp.tz * this.speed;
        this.steerState = 0;
        this.laneOffset = 0;
        this.offCourseSec = 0;
        this.wrongWaySec = 0;
        this.wakePts.length = 0;
        onRescue?.();
      }
    }

    const throttle = Math.min(baseThrottle, aidThrottleCap);

    // Hydrodynamic Sponson Carving + Slide-Boost Charge & Release Burst!
    const carvingHard = Math.abs(rawSteer) > 0.36 && this.speed > 11;
    if (carvingHard) {
      this.carveTimer += dt;
      mission.slideCharge = Math.min(1, mission.slideCharge + dt * (brake ? 1.35 : 0.88));
    } else {
      if (mission.slideCharge >= 0.48 && throttle > 0) {
        const power = mission.slideCharge;
        this.apexSurge = Math.max(this.apexSurge, 0.85 + power * 0.45);
        this.boostMeter = Math.min(1, this.boostMeter + 0.18 * power);
        onSlideBoost?.();
      }
      mission.slideCharge = Math.max(0, mission.slideCharge - dt * 2.2);
      this.carveTimer = 0;
    }
    if (this.apexSurge > 0) this.apexSurge = Math.max(0, this.apexSurge - dt);

    // 5-Bar Flow Combo (+4% top speed per bar up to +20%) + Boost + Slide-Boost Surge!
    const flowMul = 1 + Math.max(0, Math.min(5, mission.flowLevel)) * 0.04;
    const boostMul = (this.boostActive ? spec.boost : 1) * (this.apexSurge > 0 ? 1.15 : 1) * flowMul;
    const hullPenalty = save.hull < 40 ? 0.86 + (save.hull / 40) * 0.14 : 1.0;
    const maxSpd = spec.topSpeed * boostMul * hullPenalty;

    let fx = Math.sin(this.yaw);
    let fz = Math.cos(this.yaw);

    for (let step = 0; step < subSteps; step++) {
      // 1. Claude v1 Smooth Handlebar Ramp (turns cleanly into lock, snaps back to center 2.2x faster — ZERO twitchy spinouts!)
      const returning = Math.abs(wantSteer) < Math.abs(this.steerState) || wantSteer * this.steerState < 0;
      const barRate = returning ? 10.6 : 5.0;
      this.steerState += clamp(wantSteer - this.steerState, -barRate * subDt, barRate * subDt);

      // 2. Hull basis (TRUE RIGHT = (-cos, sin) matching Three.js +Z forward, -X right)
      fx = Math.sin(this.yaw);
      fz = Math.cos(this.yaw);
      const rx = -Math.cos(this.yaw);
      const rz = Math.sin(this.yaw);
      let vFwd = this.vx * fx + this.vz * fz;
      let vLat = this.vx * rx + this.vz * rz;
      const spNow = Math.hypot(this.vx, this.vz);
      const speedRatio = clamp(spNow / Math.max(18, spec.topSpeed), 0, 1);

      // 3. Claude v1 Yaw Authority + Natural Keel Self-Alignment (sliding stern smoothly catches & straightens!)
      const flying = this.airTime > 0.04;
      const carveBite = brake && !flying ? 1.32 : 1.0;
      const auth = flying ? 0.32 : (0.66 + 0.34 * Math.sqrt(Math.max(0.05, throttle)));
      const steerRate = (spec.carve * 1.12 * carveBite * auth * clamp(spNow / 9 + 0.34 * throttle, 0.38, 1)) / (1 + 0.32 * speedRatio * speedRatio);
      const alignRate = flying ? 0 : 0.44 * (vLat / Math.max(spNow, 10));
      this.yaw += (this.steerState * steerRate - alignRate) * subDt;

      // Recompute basis after yaw update
      fx = Math.sin(this.yaw);
      fz = Math.cos(this.yaw);
      const rx2 = -Math.cos(this.yaw);
      const rz2 = Math.sin(this.yaw);
      vFwd = this.vx * fx + this.vz * fz;
      vLat = this.vx * rx2 + this.vz * rz2;

      // 4. Water Jet Drive & Hydrodynamic Drag
      if (flying) {
        vFwd *= Math.exp(-0.08 * subDt);
      } else if (throttle > 0) {
        const u = clamp(vFwd / Math.max(10, maxSpd), 0, 0.99);
        const accelPush = spec.accel * 1.24 * boostMul * throttle * (1 - 0.58 * u * u);
        vFwd = Math.min(maxSpd, vFwd + Math.max(0, accelPush) * subDt);
      } else {
        vFwd *= Math.exp(-1.1 * subDt);
      }
      if (brake && !flying) {
        vFwd = Math.max(0, vFwd - 24 * subDt);
      }

      // 5. Controlled Keel Grip & Water Slide (sponsons bite cleanly without spinning out!)
      const latGrip = flying ? 0.25 : brake ? 3.2 : Math.abs(this.steerState) > 0.35 ? 4.6 : 6.8;
      vLat *= Math.exp(-latGrip * subDt);
      const maxLat = Math.max(3.5, vFwd * 0.34);
      vLat = clamp(vLat, -maxLat, maxLat);
      if (!flying && vFwd > 0) {
        vFwd = Math.max(0, vFwd - Math.abs(vLat) * 0.14 * subDt);
      }

      this.vx = fx * vFwd + rx2 * vLat;
      this.vz = fz * vFwd + rz2 * vLat;

      // 6. Elastic Buoy-Lane Cushion during Closed-Course Races (catches wide slides cleanly along the floating buoys!)
      if (isCircuitRace && N > 0) {
        const sp = pts[this.trackIdx];
        const spRx = -sp.tz, spRz = sp.tx;
        const off = (this.x - sp.x) * spRx + (this.z - sp.z) * spRz;
        const limit = sp.w * 0.96;
        if (Math.abs(off) > limit) {
          const sign = off > 0 ? 1 : -1;
          const over = Math.min(12, Math.abs(off) - limit);
          // Cancel outward drift immediately & cushion smoothly back inside the floating buoys
          const vOut = (this.vx * spRx + this.vz * spRz) * sign;
          if (vOut > 0) {
            const kill = vOut * Math.min(1, 14 * subDt);
            this.vx -= spRx * sign * kill;
            this.vz -= spRz * sign * kill;
          }
          this.vx -= spRx * sign * (12 + over * 3.8) * subDt;
          this.vz -= spRz * sign * (12 + over * 3.8) * subDt;
          // Gently bend nose back along track tangent when riding the buoy line
          this.yaw += angDiff(sp.yaw, this.yaw) * Math.min(1, 2.2 * subDt);
          this.vx *= Math.exp(-0.5 * subDt);
          this.vz *= Math.exp(-0.5 * subDt);
        }
      }

      const nx = this.x + this.vx * subDt;
      const nz = this.z + this.vz * subDt;

      // World boundary & solid pier/bridge-pylon smooth glancing deflection (never traps the ski!)
      const blockedPier = Math.abs(nx) < 15.6 && nz < 11.4 && nz > -24;
      let hitPylon: { x: number; z: number; r: number } | null = null;
      for (const py of world.bridgePylons) {
        if (Math.hypot(nx - py.x, nz - py.z) < py.r + 1.6) {
          hitPylon = py;
          break;
        }
      }
      if (blockedPier || hitPylon || Math.abs(nx) > 330 || nz < -22 || nz > 345) {
        if (this.speed > 10 && (blockedPier || hitPylon)) {
          save.hull = Math.max(15, save.hull - Math.min(8, this.speed * 0.25));
          mission.flowLevel = Math.max(0, mission.flowLevel - 1);
        }
        if (hitPylon) {
          const pdx = nx - hitPylon.x;
          const pdz = nz - hitPylon.z;
          const pd = Math.max(0.01, Math.hypot(pdx, pdz));
          const pnx = pdx / pd, pnz = pdz / pd;
          this.x = hitPylon.x + pnx * (hitPylon.r + 1.8);
          this.z = hitPylon.z + pnz * (hitPylon.r + 1.8);
          const vn = this.vx * pnx + this.vz * pnz;
          if (vn < 0) {
            this.vx -= pnx * vn * 1.35;
            this.vz -= pnz * vn * 1.35;
          }
          this.vx *= 0.72;
          this.vz *= 0.72;
        } else {
          this.vx *= 0.45;
          this.vz *= 0.45;
          if (blockedPier && this.z >= 11.4) this.z = 11.8;
          else if (blockedPier) this.x += (this.x >= 0 ? 1 : -1) * 0.6;
        }
      } else {
        this.x = nx;
        this.z = nz;
      }

      this.speed = Math.hypot(this.vx, this.vz);
      this.slipAngle = this.speed > 4 ? Math.atan2(vLat, Math.max(2, vFwd)) : 0;
    }

    // Shared wave buoyancy + Stunt Ramp launches + Star Island Mega-Yacht Rideable V-Wakes!
    const wy = waveHeight(this.x, this.z, t);
    const ramp = world.rampLift(this.x, this.z);
    const onYachtWake = !ramp.onRamp && this.airTime === 0 && this.speed > 16 && world.yachtWakeLift(this.x, this.z);
    const surfY = ramp.onRamp ? Math.max(wy, ramp.y) : wy;

    if (ramp.onRamp && this.speed > 13 && this.y <= surfY + 0.45) {
      this.y = surfY + 0.14;
      this.vy = Math.sin(ramp.launchPitch) * this.speed * 0.80;
      this.launchedFromWake = false;
      this.airSpin = 0;
    } else if (onYachtWake && this.y <= surfY + 0.3) {
      this.y = surfY + 0.2;
      this.vy = Math.min(13.5, this.speed * 0.44);
      this.launchedFromWake = true;
      this.airSpin = 0;
    } else if (this.y > surfY + 0.18 || this.vy > 0.2) {
      this.vy -= 18.5 * dt;
      this.y += this.vy * dt;
      this.airTime += dt;
      if (Math.abs(rawSteer) > 0.35) this.airSpin += Math.abs(rawSteer) * dt * 2.8;
      if (this.y <= surfY) {
        this.y = surfY;
        const landedAir = this.airTime;
        const didSpin = this.airSpin > 1.05;
        const fromWake = this.launchedFromWake;
        this.airTime = 0;
        this.airSpin = 0;
        this.launchedFromWake = false;
        this.vy = 0;
        if (landedAir > 0.48) {
          this.lastLandingAir = landedAir;
          save.hull = Math.max(15, save.hull - Math.round(landedAir * 2.2));
          this.comboCount = this.comboTimer > 0 ? Math.min(5, this.comboCount + 1) : 1;
          this.comboTimer = 6.5;
          this.boostMeter = Math.min(1, this.boostMeter + 0.24);
          const trickName = fromWake ? "WAKE TRANSFER" : didSpin ? "BARREL SPIN" : "BIG AIR";
          const baseReward = Math.round(landedAir * (didSpin ? 460 : fromWake ? 420 : 340));
          const reward = baseReward * this.comboCount;
          onStunt?.(trickName, landedAir, reward, this.comboCount);
          onSplash?.();
          this.sprayIntensity = 1.0;
        }
      }
    } else {
      this.y += (surfY + 0.08 - this.y) * (1 - Math.exp(-12 * dt));
      this.vy = 0;
      this.airTime = 0;
      this.airSpin = 0;
    }

    // Dynamic carve roll (leaning smoothly INTO every turn!) & wave pitch
    const slope = waveSlope(this.x, this.z, t);
    const targetRoll = this.airTime > 0 && Math.abs(rawSteer) > 0.35
      ? this.roll - rawSteer * dt * 6.2
      : (-this.steerState * Math.min(0.46, this.speed / 34) + this.slipAngle * 0.22);
    const targetPitch = this.airTime > 0
      ? clamp(-this.vy * 0.04, -0.45, 0.35)
      : clamp(-(slope.nx * fx + slope.nz * fz) * 0.65 - (throttle * 0.085) - (this.boostActive ? 0.055 : 0), -0.26, 0.26);
    this.roll = this.airTime > 0 && Math.abs(rawSteer) > 0.35 ? targetRoll : this.roll + (targetRoll - this.roll) * (1 - Math.exp(-9.5 * dt));
    this.pitch += (targetPitch - this.pitch) * (1 - Math.exp(-9 * dt));

    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.set(this.pitch, this.yaw, this.roll, "YXZ");
    if (this.mountedRider) {
      const wantLean = -this.steerState * 0.26;
      this.mountedRider.rotation.z += (wantLean - this.mountedRider.rotation.z) * (1 - Math.exp(-10 * dt));
      if (this.passengerMesh) this.passengerMesh.rotation.z = this.mountedRider.rotation.z * 0.9;
    }

    // Visor spray intensity for Helmet Cam
    const wantSpray = this.airTime === 0 && this.speed > 13 ? Math.min(1, (this.speed - 13) / 20 + (carvingHard ? 0.42 : 0)) : 0;
    this.sprayIntensity += (wantSpray - this.sprayIntensity) * (1 - Math.exp(-4 * dt));

    this.updateWakeAndSpray(dt, t, this.airTime === 0 && this.speed > 4);
  }

  private updateWakeAndSpray(dt: number, t: number, emitting: boolean) {
    if (emitting) {
      const backX = this.x - Math.sin(this.yaw) * 1.75;
      const backZ = this.z - Math.cos(this.yaw) * 1.75;
      const last = this.wakePts[0];
      if (!last || Math.hypot(backX - last.x, backZ - last.z) > 1.15) {
        this.wakePts.unshift({ x: backX, z: backZ, yaw: this.yaw, life: 1.0 });
        if (this.wakePts.length > 40) this.wakePts.pop();
      }
      // Emit lively spray droplets from stern/sponsons
      const count = this.boostActive ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const idx = this.sprayIdx % 140;
        this.sprayIdx++;
        const side = (i % 2 === 0 ? 1 : -1) * (0.65 + Math.random() * 0.5);
        const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
        this.sprayPos[idx * 3] = backX + rx * side;
        this.sprayPos[idx * 3 + 1] = this.y + 0.25;
        this.sprayPos[idx * 3 + 2] = backZ + rz * side;
        this.sprayVel[idx * 3] = rx * side * (2.4 + Math.random() * 2.4) - Math.sin(this.yaw) * 3;
        this.sprayVel[idx * 3 + 1] = 2.5 + Math.random() * 2.2 + (this.boostActive ? 1.1 : 0);
        this.sprayVel[idx * 3 + 2] = rz * side * (2.4 + Math.random() * 2.4) - Math.cos(this.yaw) * 3;
        this.sprayLife[idx] = 0.52 + Math.random() * 0.32;
      }
    }

    // Update feathered V-wake ribbon geometry (40 segments)
    for (let i = this.wakePts.length - 1; i >= 0; i--) {
      this.wakePts[i].life -= dt * 0.62;
      if (this.wakePts[i].life <= 0) this.wakePts.splice(i, 1);
    }
    const n = this.wakePts.length;
    for (let i = 0; i < 40; i++) {
      const p = this.wakePts[Math.min(i, Math.max(0, n - 1))];
      if (!p || n < 2) {
        this.wakePos[i * 6] = this.wakePos[i * 6 + 3] = this.x;
        this.wakePos[i * 6 + 1] = this.wakePos[i * 6 + 4] = -5;
        this.wakePos[i * 6 + 2] = this.wakePos[i * 6 + 5] = this.z;
      } else {
        const w = 0.62 + (1 - p.life) * 3.1;
        const rx = -Math.cos(p.yaw) * w, rz = Math.sin(p.yaw) * w;
        const wy = waveHeight(p.x, p.z, t) + 0.14;
        this.wakePos[i * 6] = p.x - rx;
        this.wakePos[i * 6 + 1] = wy;
        this.wakePos[i * 6 + 2] = p.z - rz;
        this.wakePos[i * 6 + 3] = p.x + rx;
        this.wakePos[i * 6 + 4] = wy;
        this.wakePos[i * 6 + 5] = p.z + rz;
      }
    }
    (this.wakeMesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // Integrate spray cloud (140 particles)
    for (let i = 0; i < 140; i++) {
      if (this.sprayLife[i] > 0) {
        this.sprayLife[i] -= dt;
        this.sprayVel[i * 3 + 1] -= 11.5 * dt;
        this.sprayPos[i * 3] += this.sprayVel[i * 3] * dt;
        this.sprayPos[i * 3 + 1] += this.sprayVel[i * 3 + 1] * dt;
        this.sprayPos[i * 3 + 2] += this.sprayVel[i * 3 + 2] * dt;
      } else {
        this.sprayPos[i * 3 + 1] = -20;
      }
    }
    (this.sprayPts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  public async spawnRaceField(world: MiamiWorld, grudgeRivalId?: string, save?: SaveState) {
    this.clearRaceField();
    const grudgeBoost = (id: string) => {
      const g = save?.rels?.[id]?.grudge || 0;
      return Math.min(0.08, g * 0.0012);
    };
    const specs: { id: string; name: string; model: string; skill: number }[] = grudgeRivalId
      ? [{
          id: grudgeRivalId,
          name: grudgeRivalId.charAt(0).toUpperCase() + grudgeRivalId.slice(1),
          model: grudgeRivalId === "camille" ? "models/ski-116/" : grudgeRivalId === "sienna" ? "models/ski-apex/" : "models/ski-105/",
          skill: 0.95 + grudgeBoost(grudgeRivalId)
        }]
      : [
          { id: "camille", name: "Camille", model: "models/ski-116/", skill: 0.98 + grudgeBoost("camille") },
          { id: "nico", name: "Nico", model: "models/ski-105/", skill: 0.94 + grudgeBoost("nico") },
          { id: "sienna", name: "Sienna", model: "models/ski-apex/", skill: 0.91 },
          { id: "mateo", name: "Mateo", model: "models/green-black/", skill: 0.88 },
          { id: "vale", name: "Vale", model: "models/ski-blue/", skill: 0.84 }
        ];

    const grid = world.getStartGridPos();
    const rx = -Math.cos(grid.yaw), rz = Math.sin(grid.yaw);
    const fx = Math.sin(grid.yaw), fz = Math.cos(grid.yaw);
    const laneSlots = [-6.8, -3.4, 3.4, 6.8, -5.1];

    await Promise.all(
      specs.map(async (s, i) => {
        const g = new THREE.Group();
        try {
          const [m, rider] = await Promise.all([loadSkiModel(s.model), loadMountedRider()]);
          g.add(m, rider);
        } catch {
          // Fallback racing hull so rival is always visible even offline
          const fb = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.75, 3.1),
            new THREE.MeshStandardMaterial({ color: i === 0 ? "#ff4fa3" : "#35e2f5", roughness: 0.3 })
          );
          fb.position.y = 0.4;
          g.add(fb);
        }
        const lat = specs.length === 1 ? 4.8 : laneSlots[i % laneSlots.length];
        const rowBack = specs.length === 1 ? 0 : Math.floor(i / 2) * 3.2;
        const gx = grid.x + rx * lat - fx * rowBack;
        const gz = grid.z + rz * lat - fz * rowBack;
        g.position.set(gx, -1.0, gz);
        g.rotation.set(0, grid.yaw, 0, "YXZ");
        this.scene.add(g);
        this.aiRacers.push({
          id: s.id,
          name: s.name,
          group: g,
          x: gx,
          z: gz,
          yaw: grid.yaw,
          roll: 0,
          speed: 0,
          trackIdx: grid.trackIdx,
          gateIdx: 0,
          lap: 1,
          finished: false,
          skill: s.skill,
          laneOffset: (i % 2 === 0 ? -1 : 1) * (2.2 + (i % 3) * 1.4),
          progressSteps: 0
        });
      })
    );
  }

  public clearRaceField() {
    for (const r of this.aiRacers) this.scene.remove(r.group);
    this.aiRacers.length = 0;
  }

  public async spawnDragRival(rivalId: string) {
    this.clearRaceField();
    const model =
      rivalId === "camille" ? "models/ski-116/"
      : rivalId === "sienna" ? "models/ski-apex/"
      : rivalId === "mateo" ? "models/green-black/"
      : "models/ski-105/";
    const skill =
      rivalId === "camille" ? 1.02
      : rivalId === "sienna" ? 0.95
      : rivalId === "mateo" ? 0.91
      : 0.88;
    const g = new THREE.Group();
    try {
      const [m, rider] = await Promise.all([loadSkiModel(model), loadMountedRider()]);
      g.add(m, rider);
    } catch {
      const fb = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.75, 3.1),
        new THREE.MeshStandardMaterial({ color: "#ff4fa3", roughness: 0.3 })
      );
      fb.position.y = 0.4;
      g.add(fb);
    }
    // Right lane right next to player's left lane (-1.65) across center divider (x=0) so BOTH skis fit cleanly on portrait iPhone!
    const gx = 1.65;
    const gz = 34;
    g.position.set(gx, -1.0, gz);
    this.scene.add(g);
    this.aiRacers.push({
      id: rivalId,
      name: rivalId.charAt(0).toUpperCase() + rivalId.slice(1),
      group: g,
      x: gx,
      z: gz,
      yaw: 0,
      roll: 0,
      speed: 0,
      trackIdx: 0,
      gateIdx: 0,
      lap: 1,
      finished: false,
      skill,
      laneOffset: 0,
      progressSteps: 0
    });
  }

  public updateAiRacers(dt: number, t: number, world: MiamiWorld, mission: MissionState) {
    // 1,000-ft Pro Drag Head-to-Head Rival Physics
    if (mission.kind === "drag") {
      const r = this.aiRacers[0];
      if (!r) return;
      if (mission.dragPhase === "green") {
        if (mission.elapsed > 0.22) {
          const topSpd = 35.5 * r.skill;
          const accel = 15.8 * r.skill;
          r.speed = Math.min(topSpd, r.speed + accel * dt);
          r.z += r.speed * dt;
          mission.dragRivalDist = Math.max(0, r.z - 34);
          mission.dragRivalSpeed = r.speed;
        }
      } else if (mission.dragPhase === "done") {
        r.speed *= Math.exp(-2.0 * dt);
        r.z += r.speed * dt;
      } else {
        r.speed = 0;
        r.z = 34;
      }
      r.group.position.set(r.x, waveHeight(r.x, r.z, t) + 0.08, r.z);
      r.group.rotation.set(-Math.min(0.2, r.speed * 0.005), 0, 0, "YXZ");
      return;
    }

    if (mission.kind !== "race" && mission.kind !== "grudge") return;
    if (mission.countdown > 0) {
      for (const r of this.aiRacers) {
        r.group.position.set(r.x, waveHeight(r.x, r.z, t) + 0.08, r.z);
        r.group.rotation.set(0, r.yaw, 0, "YXZ");
      }
      return;
    }

    const pts = world.trackPts;
    const N = pts.length;
    const gates = world.raceGates;
    const gLen = gates.length;
    if (N < 10 || gLen === 0) return;

    const myScore = this.raceProgressScore(world, mission.lap, mission.nextGate, this.x, this.z);
    for (const r of this.aiRacers) {
      if (r.finished) {
        r.speed *= Math.exp(-1.5 * dt);
        r.roll *= Math.exp(-4 * dt);
      } else {
        const prevIdx = r.trackIdx;
        r.trackIdx = world.findTrackIdx(r.x, r.z, r.trackIdx);
        const stepDelta = (r.trackIdx - prevIdx + N) % N;
        if (stepDelta > 0 && stepDelta < N / 2) r.progressSteps += stepDelta;

        const look = 7 + Math.floor(r.speed * 0.28);
        const targetPt = pts[(r.trackIdx + look) % N];
        const rx = -targetPt.tz, rz = targetPt.tx;
        const apexOffset = targetPt.k > 0.014 ? 4.5 : targetPt.k < -0.014 ? -4.5 : 0;
        const lat = clamp(r.laneOffset * 0.65 + apexOffset, -targetPt.w * 0.72, targetPt.w * 0.72);
        const aimX = targetPt.x + rx * lat;
        const aimZ = targetPt.z + rz * lat;

        const wantYaw = Math.atan2(aimX - r.x, aimZ - r.z);
        const diff = angDiff(wantYaw, r.yaw);
        const maxTurn = 2.85 * dt;
        const stepYaw = clamp(diff, -maxTurn, maxTurn);
        r.yaw += stepYaw;

        const targetRoll = clamp(-(stepYaw / Math.max(0.001, dt)) * 0.16, -0.44, 0.44);
        r.roll += (targetRoll - r.roll) * (1 - Math.exp(-8 * dt));

        // Competitive pack elasticity + curvature corner braking (Claude v1 style!)
        const rScore = this.raceProgressScore(world, r.lap, r.gateIdx, r.x, r.z);
        const scoreDiff = rScore - myScore;
        const packMul = scoreDiff > 520 ? 0.91 : scoreDiff < -520 ? 1.07 : 1.0;

        let aheadCurv = 0;
        for (let k = 0; k <= 12; k += 2) {
          const c = Math.abs(pts[(r.trackIdx + k) % N].k);
          if (c > aheadCurv) aheadCurv = c;
        }
        const cornerBrake = aheadCurv > 0.032 ? 0.76 : aheadCurv > 0.018 ? 0.88 : 1.0;
        const targetSpd = 29.5 * r.skill * cornerBrake * packMul;
        r.speed += (targetSpd - r.speed) * (1 - Math.exp(-3.4 * dt));

        // Advance gate smoothly via EITHER proximity OR passing the gate's spline index!
        const g = gates[r.gateIdx % gLen];
        const dCenter = Math.hypot(g.x - r.x, g.z - r.z);
        const passedSpline =
          r.progressSteps > 4 &&
          ((prevIdx < g.trackIdx && r.trackIdx >= g.trackIdx && r.trackIdx - prevIdx < N / 2) ||
           (prevIdx > r.trackIdx && (g.trackIdx > prevIdx || g.trackIdx <= r.trackIdx)));
        if (dCenter < g.rad || passedSpline) {
          r.gateIdx++;
          if (r.gateIdx >= gLen) {
            r.gateIdx = 0;
            r.lap++;
            if (r.lap > mission.laps) r.finished = true;
          }
        }
      }
      r.x += Math.sin(r.yaw) * r.speed * dt;
      r.z += Math.cos(r.yaw) * r.speed * dt;
    }

    // Soft Ski-to-Ski Hull Separation (AI vs Player + AI vs AI) so hulls rub wakes cleanly and NEVER clip through each other!
    const minPlayerSep = 2.75;
    const minAiSep = 2.55;
    for (let i = 0; i < this.aiRacers.length; i++) {
      const a = this.aiRacers[i];
      // 1. Push AI cleanly clear of Player hull
      const pdx = a.x - this.x;
      const pdz = a.z - this.z;
      const pd = Math.hypot(pdx, pdz);
      if (pd < minPlayerSep && pd > 0.001) {
        const push = minPlayerSep - pd;
        const nx = pdx / pd, nz = pdz / pd;
        a.x += nx * push * 0.78;
        a.z += nz * push * 0.78;
        this.x -= nx * push * 0.22;
        this.z -= nz * push * 0.22;
        this.vx -= nx * push * 2.2;
        this.vz -= nz * push * 2.2;
      }
      // 2. Push AI pairs apart so pack fans out side-by-side in turns
      for (let j = i + 1; j < this.aiRacers.length; j++) {
        const b = this.aiRacers[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d < minAiSep && d > 0.001) {
          const half = (minAiSep - d) * 0.52;
          const nx = dx / d, nz = dz / d;
          a.x -= nx * half;
          a.z -= nz * half;
          b.x += nx * half;
          b.z += nz * half;
        }
      }
    }

    for (const r of this.aiRacers) {
      r.group.position.set(r.x, waveHeight(r.x, r.z, t) + 0.08, r.z);
      r.group.rotation.set(-0.06, r.yaw, r.roll, "YXZ");
    }
  }

  private raceProgressScore(world: MiamiWorld, lap: number, gateIdx: number, px: number, pz: number): number {
    const gLen = world.raceGates.length;
    if (!gLen) return 0;
    const g = world.raceGates[gateIdx % gLen];
    return lap * 10000 + gateIdx * 1000 - Math.hypot(g.x - px, g.z - pz);
  }

  public getRaceRank(world: MiamiWorld, mission: MissionState): number {
    const myScore = this.raceProgressScore(world, mission.lap, mission.nextGate, this.x, this.z);
    let rank = 1;
    for (const r of this.aiRacers) {
      if (this.raceProgressScore(world, r.lap, r.gateIdx, r.x, r.z) > myScore) rank++;
    }
    return rank;
  }

  // Live rival split gap in seconds (e.g., "-0.4s CAMILLE" when chasing, "+0.8s NICO" when leading)
  public getRaceSplitGap(world: MiamiWorld, mission: MissionState): { text: string; ahead: boolean } {
    if (!this.aiRacers.length || !world.raceGates.length) return { text: "", ahead: true };
    const myScore = this.raceProgressScore(world, mission.lap, mission.nextGate, this.x, this.z);
    const refSpd = Math.max(18, this.speed || 26);

    let bestAhead: { r: AiRacer; diffMeters: number } | null = null;
    let bestBehind: { r: AiRacer; diffMeters: number } | null = null;

    for (const r of this.aiRacers) {
      const rScore = this.raceProgressScore(world, r.lap, r.gateIdx, r.x, r.z);
      const gateGap = (r.lap * world.raceGates.length + r.gateIdx) - (mission.lap * world.raceGates.length + mission.nextGate);
      const curG = world.raceGates[mission.nextGate % world.raceGates.length];
      const rG = world.raceGates[r.gateIdx % world.raceGates.length];
      const dMine = Math.hypot(curG.x - this.x, curG.z - this.z);
      const dRival = Math.hypot(rG.x - r.x, rG.z - r.z);
      const meters = gateGap * 64 + (dMine - dRival);

      if (rScore > myScore) {
        if (!bestAhead || meters < bestAhead.diffMeters) {
          bestAhead = { r, diffMeters: Math.max(2, meters) };
        }
      } else {
        const behindM = Math.max(2, -meters);
        if (!bestBehind || behindM < bestBehind.diffMeters) {
          bestBehind = { r, diffMeters: behindM };
        }
      }
    }

    if (bestAhead) {
      const sec = Math.min(29.9, bestAhead.diffMeters / refSpd);
      return { text: `-${sec.toFixed(1)}s ${bestAhead.r.name.toUpperCase()}`, ahead: false };
    }
    if (bestBehind) {
      const sec = Math.min(29.9, bestBehind.diffMeters / refSpd);
      return { text: `+${sec.toFixed(1)}s ${bestBehind.r.name.toUpperCase()}`, ahead: true };
    }
    return { text: "", ahead: true };
  }

  public getFinishOrderIds(world: MiamiWorld, mission: MissionState): string[] {
    const entries: { id: string; score: number }[] = [
      { id: "player", score: this.raceProgressScore(world, mission.lap, mission.nextGate, this.x, this.z) }
    ];
    for (const r of this.aiRacers) {
      entries.push({ id: r.id, score: this.raceProgressScore(world, r.lap, r.gateIdx, r.x, r.z) });
    }
    entries.sort((a, b) => b.score - a.score);
    return entries.map(e => e.id);
  }

  private buildPatrolBoats() {
    const centers: [number, number][] = [[-62, 165], [72, 195]];
    centers.forEach(([cx, cz], i) => {
      const g = new THREE.Group();
      const hullM = new THREE.MeshStandardMaterial({ color: "#152538", roughness: 0.35, metalness: 0.25 });
      const whiteM = new THREE.MeshStandardMaterial({ color: "#eef4f8", roughness: 0.3 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.1, 8.2), hullM); hull.position.y = 0.4; g.add(hull);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.8, 4), hullM); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.position.set(0, 0.45, 5.4); g.add(bow);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.3, 2.6), whiteM); cab.position.set(0, 1.45, 0.2); g.add(cab);
      const redL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.24), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
      redL.position.set(-0.35, 2.22, 0.2); g.add(redL);
      const blueL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.24), new THREE.MeshBasicMaterial({ color: 0x2299ff }));
      blueL.position.set(0.35, 2.22, 0.2); g.add(blueL);

      // Subtle sleek additive searchlight beam cone
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.6, 15, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x9ce6ff,
          transparent: true,
          opacity: 0.06,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      cone.rotation.x = -Math.PI / 2 + 0.14;
      cone.position.set(0, 1.5, 9.5);
      g.add(cone);

      g.position.set(cx, -1.0, cz);
      this.scene.add(g);
      this.patrols.push({
        group: g,
        redLight: redL,
        blueLight: blueL,
        cone,
        x: cx,
        z: cz,
        yaw: 0,
        speed: 14,
        patrolCenter: [cx, cz],
        patrolPhase: i * Math.PI
      });
    });

    // Coast Guard Helicopter (activates at 3+ Wanted Stars!)
    const hg = new THREE.Group();
    const cgOrange = new THREE.MeshStandardMaterial({ color: "#e84a28", roughness: 0.32, metalness: 0.25 });
    const cgWhite = new THREE.MeshStandardMaterial({ color: "#f4f7fa", roughness: 0.3 });
    const darkGlass = new THREE.MeshStandardMaterial({ color: "#111b2a", roughness: 0.2, metalness: 0.75 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 5.6), cgWhite);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.55, 5.7), cgOrange);
    stripe.position.y = -0.2;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 2.2), darkGlass);
    canopy.position.set(0, 0.2, 2.4);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 5.4), cgOrange);
    tail.position.set(0, 0.25, -4.8);
    const rotor = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 0.35), darkGlass);
    rotor.position.set(0, 1.55, 0);
    const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 0.22), darkGlass);
    tailRotor.position.set(0.42, 0.35, -7.2);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(8.5, 34, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xd8f4ff,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    beam.position.set(0, -17.5, 5.5);
    beam.rotation.x = 0.24;
    hg.add(body, stripe, canopy, tail, rotor, tailRotor, beam);
    hg.visible = false;
    this.scene.add(hg);
    this.chopper = { group: hg, rotor, tailRotor, beam, x: 0, z: 160, yaw: 0 };
  }

  public updatePatrols(dt: number, t: number, activeChase: boolean, heat: number, riding: boolean, world: MiamiWorld): boolean {
    let spottedNow = false;
    const inStiltsville = Math.hypot(this.x - world.stiltsvilleCenter.x, this.z - world.stiltsvilleCenter.y) < 52;
    const behindBridge = this.z > 228 || inStiltsville || Math.hypot(this.x - world.sandbarCenter.x, this.z - world.sandbarCenter.y) < 34;

    for (const p of this.patrols) {
      const flash = Math.sin(t * 14 + p.patrolPhase) > 0;
      p.redLight.visible = activeChase ? flash : true;
      p.blueLight.visible = activeChase ? !flash : false;
      p.cone.visible = true;

      let tx: number, tz: number, targetSpd: number;
      const distToPl = Math.hypot(this.x - p.x, this.z - p.z);

      if (activeChase && riding && !behindBridge) {
        tx = this.x;
        tz = this.z;
        targetSpd = 23.5;
        if (distToPl < 46) spottedNow = true;
      } else {
        const ang = t * 0.22 + p.patrolPhase;
        tx = p.patrolCenter[0] + Math.cos(ang) * 52;
        tz = p.patrolCenter[1] + Math.sin(ang) * 38;
        targetSpd = 12.0;
        if (activeChase && distToPl < 28 && !behindBridge) spottedNow = true;
      }

      // Patrol boats cannot enter Stiltsville shallow wooden pilings!
      if (Math.hypot(tx - world.stiltsvilleCenter.x, tz - world.stiltsvilleCenter.y) < 58) {
        tx = world.stiltsvilleCenter.x + 68;
      }

      const dx = tx - p.x, dz = tz - p.z;
      const wantYaw = Math.atan2(dx, dz);
      let diff = (wantYaw - p.yaw) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      p.yaw += Math.max(-1.6 * dt, Math.min(1.6 * dt, diff));
      p.speed += (targetSpd - p.speed) * (1 - Math.exp(-2 * dt));
      p.x += Math.sin(p.yaw) * p.speed * dt;
      p.z += Math.cos(p.yaw) * p.speed * dt;

      p.group.position.set(p.x, waveHeight(p.x, p.z, t) + 0.08, p.z);
      p.group.rotation.set(0, p.yaw, Math.sin(t * 1.4 + p.patrolPhase) * 0.03, "YXZ");
    }

    // 3+ Wanted Stars: Patrolling Coast Guard Chopper sweeping volumetric spotlight!
    if (this.chopper) {
      const showChopper = heat >= 2.6;
      this.chopper.group.visible = showChopper;
      if (showChopper) {
        const c = this.chopper;
        c.rotor.rotation.y += dt * 26;
        c.tailRotor.rotation.x += dt * 34;
        const orbitAng = t * 0.45;
        const wantX = (behindBridge ? 0 : this.x) + Math.cos(orbitAng) * 34;
        const wantZ = (behindBridge ? 170 : this.z) + Math.sin(orbitAng) * 34;
        c.x += (wantX - c.x) * (1 - Math.exp(-1.4 * dt));
        c.z += (wantZ - c.z) * (1 - Math.exp(-1.4 * dt));
        c.yaw = Math.atan2(this.x - c.x, this.z - c.z);
        c.group.position.set(c.x, 26 + Math.sin(t * 1.8) * 1.4, c.z);
        c.group.rotation.set(0.08, c.yaw, Math.sin(t * 0.9) * 0.08, "YXZ");
        if (!behindBridge && Math.hypot(this.x - c.x, this.z - c.z) < 42) {
          spottedNow = true;
        }
      }
    }

    return spottedNow;
  }
}
