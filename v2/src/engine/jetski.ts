import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CharacterWardrobe, InputState, MissionState, SaveState, SkiDef } from "../types";
import { SKIS } from "../data/skis";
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

async function loadSkiModel(modelDir: string): Promise<THREE.Group> {
  if (!skiCache.has(modelDir)) {
    skiCache.set(
      modelDir,
      loader.loadAsync(`/${modelDir}model.json`).then(gltf => {
        const root = gltf.scene;
        root.traverse(o => {
          if (o instanceof THREE.Mesh) {
            o.castShadow = true;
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
          o.castShadow = true;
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
  speed: number;
  gateIdx: number;
  lap: number;
  finished: boolean;
  skill: number;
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
  public vy = 0;
  public yaw = 0;
  public speed = 0;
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

  // Dynamic 3D Wake Foam Trail & Soft Mist Spray Particles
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

    // Wake foam ribbon mesh
    const maxSegs = 48;
    this.wakePos = new Float32Array(maxSegs * 2 * 3);
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute("position", new THREE.BufferAttribute(this.wakePos, 3));
    const indices: number[] = [];
    for (let i = 0; i < maxSegs - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    wGeo.setIndex(indices);
    this.wakeMesh = new THREE.Mesh(
      wGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe6f8ff,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.wakeMesh.frustumCulled = false;
    scene.add(this.wakeMesh);

    // Soft circular misty water spray particle cloud
    const S = 180;
    this.sprayPos = new Float32Array(S * 3);
    this.sprayVel = new Float32Array(S * 3);
    this.sprayLife = new Float32Array(S);
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(this.sprayPos, 3));
    this.sprayPts = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({
        map: makeSoftDotTex(),
        color: 0xf0fbff,
        size: 0.72,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      })
    );
    this.sprayPts.frustumCulled = false;
    scene.add(this.sprayPts);

    this.buildPatrolBoats();
  }

  public async setSki(skiId: string) {
    if (this.currentSkiId === skiId && this.skiMesh) return;
    const def = SKIS.find(s => s.id === skiId) || SKIS[0];
    this.currentSkiId = def.id;
    const mesh = await loadSkiModel(def.model);
    if (this.skiMesh) this.group.remove(this.skiMesh);
    this.skiMesh = mesh;
    this.group.add(mesh);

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
      topSpeed: base.topSpeed + save.upgrades.engine * 1.4,
      accel: base.accel + save.upgrades.pump * 1.6,
      carve: base.carve + save.upgrades.hull * 0.18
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
    onSplash?: () => void
  ) {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    const spec = this.getSpec(save);
    const lockedStart = mission.kind !== "none" && mission.countdown > 0;

    if (!riding) {
      // Gently bob in water when docked
      const wy = waveHeight(this.x, this.z, t);
      this.y += (wy + 0.08 - this.y) * (1 - Math.exp(-8 * dt));
      this.speed *= Math.exp(-3 * dt);
      this.roll *= Math.exp(-5 * dt);
      this.pitch = Math.sin(t * 1.6) * 0.03;
      this.group.position.set(this.x, this.y, this.z);
      this.group.rotation.set(this.pitch, this.yaw, this.roll, "YXZ");
      this.updateWakeAndSpray(dt, t, false);
      return;
    }

    const steer = -input.moveX;
    const throttle = lockedStart ? 0 : (input.gas || input.moveY < -0.25 ? 1 : 0);
    const brake = !lockedStart && (input.brake || input.moveY > 0.35);
    this.boostActive = !lockedStart && input.boost && this.boostMeter > 0.08 && throttle > 0;

    if (this.boostActive) {
      this.boostMeter = Math.max(0, this.boostMeter - dt * 0.34);
    } else {
      this.boostMeter = Math.min(1, this.boostMeter + dt * 0.13);
    }

    // Hardcore Sponson Carving + Apex Exit Surge!
    const hardCarve = Math.abs(steer) > 0.55 && this.speed > 12;
    if (hardCarve) {
      this.carveTimer += dt;
    } else {
      if (this.carveTimer > 0.48 && throttle > 0) {
        this.apexSurge = 0.72;
      }
      this.carveTimer = 0;
    }
    if (this.apexSurge > 0) this.apexSurge = Math.max(0, this.apexSurge - dt);

    const boostMul = (this.boostActive ? spec.boost : 1) * (this.apexSurge > 0 ? 1.12 : 1);
    const hullPenalty = save.hull < 40 ? 0.82 + (save.hull / 40) * 0.18 : 1.0;
    const maxSpd = spec.topSpeed * boostMul * hullPenalty;
    const steerRate = (spec.carve + (brake ? 0.85 : 0)) * (0.45 + 0.55 * Math.min(1, this.speed / 14));
    this.yaw += steer * steerRate * dt;

    if (throttle > 0) {
      this.speed += spec.accel * boostMul * dt;
    } else {
      this.speed *= Math.exp(-1.15 * dt);
    }
    if (brake) {
      this.speed *= Math.exp(-3.1 * dt);
    }
    if (hardCarve) {
      this.speed *= Math.exp(-0.42 * dt); // realistic carve bite scrub
    }
    this.speed = Math.max(0, Math.min(maxSpd, this.speed));

    const nx = this.x + Math.sin(this.yaw) * this.speed * dt;
    const nz = this.z + Math.cos(this.yaw) * this.speed * dt;

    // World boundary & solid pier/bridge-pylon deflection
    const blockedPier = Math.abs(nx) < 15.6 && nz < 11.4 && nz > -24;
    let hitPylon = false;
    for (const py of world.bridgePylons) {
      if (Math.hypot(nx - py.x, nz - py.z) < py.r + 1.6) {
        hitPylon = true;
        break;
      }
    }
    if (blockedPier || hitPylon || Math.abs(nx) > 330 || nz < -22 || nz > 340) {
      if (this.speed > 10 && (blockedPier || hitPylon)) {
        save.hull = Math.max(15, save.hull - Math.min(12, this.speed * 0.35));
      }
      this.speed *= 0.45;
      if (blockedPier && this.z >= 11.4) this.z = 11.7;
    } else {
      this.x = nx;
      this.z = nz;
    }

    // Shared wave buoyancy + Stunt Ramp launches + Star Island Mega-Yacht Rideable V-Wakes!
    const wy = waveHeight(this.x, this.z, t);
    const ramp = world.rampLift(this.x, this.z);
    const onYachtWake = !ramp.onRamp && this.airTime === 0 && this.speed > 16 && world.yachtWakeLift(this.x, this.z);
    const surfY = ramp.onRamp ? Math.max(wy, ramp.y) : wy;

    if (ramp.onRamp && this.speed > 14 && this.y <= surfY + 0.45) {
      this.y = surfY + 0.12;
      this.vy = Math.sin(ramp.launchPitch) * this.speed * 0.76;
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
      if (Math.abs(steer) > 0.4) this.airSpin += Math.abs(steer) * dt * 2.8;
      if (this.y <= surfY) {
        this.y = surfY;
        const landedAir = this.airTime;
        const didSpin = this.airSpin > 1.1;
        const fromWake = this.launchedFromWake;
        this.airTime = 0;
        this.airSpin = 0;
        this.launchedFromWake = false;
        this.vy = 0;
        if (landedAir > 0.5) {
          this.lastLandingAir = landedAir;
          save.hull = Math.max(15, save.hull - Math.round(landedAir * 2.6));
          this.comboCount = this.comboTimer > 0 ? Math.min(5, this.comboCount + 1) : 1;
          this.comboTimer = 6.5;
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

    // Dynamic carve roll (plus Barrel Spin visual!) & wave pitch
    const slope = waveSlope(this.x, this.z, t);
    const targetRoll = this.airTime > 0 && Math.abs(steer) > 0.4
      ? this.roll - steer * dt * 6.5
      : -steer * Math.min(0.46, this.speed / 44);
    const targetPitch = this.airTime > 0
      ? Math.max(-0.45, Math.min(0.35, -this.vy * 0.04))
      : Math.max(-0.28, Math.min(0.28, -(slope.nx * Math.sin(this.yaw) + slope.nz * Math.cos(this.yaw)) * 0.7 - (throttle * 0.08)));
    this.roll = this.airTime > 0 && Math.abs(steer) > 0.4 ? targetRoll : this.roll + (targetRoll - this.roll) * (1 - Math.exp(-10 * dt));
    this.pitch += (targetPitch - this.pitch) * (1 - Math.exp(-9 * dt));

    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.set(this.pitch, this.yaw, this.roll, "YXZ");
    if (this.mountedRider) {
      const wantLean = -steer * 0.22;
      this.mountedRider.rotation.z += (wantLean - this.mountedRider.rotation.z) * (1 - Math.exp(-10 * dt));
      if (this.passengerMesh) this.passengerMesh.rotation.z = this.mountedRider.rotation.z * 0.9;
    }

    // Visor spray intensity for Helmet Cam
    const wantSpray = this.airTime === 0 && this.speed > 14 ? Math.min(1, (this.speed - 14) / 22 + (hardCarve ? 0.35 : 0)) : 0;
    this.sprayIntensity += (wantSpray - this.sprayIntensity) * (1 - Math.exp(-4 * dt));

    this.updateWakeAndSpray(dt, t, this.airTime === 0 && this.speed > 4);
  }

  private updateWakeAndSpray(dt: number, t: number, emitting: boolean) {
    if (emitting) {
      const backX = this.x - Math.sin(this.yaw) * 1.7;
      const backZ = this.z - Math.cos(this.yaw) * 1.7;
      const last = this.wakePts[0];
      if (!last || Math.hypot(backX - last.x, backZ - last.z) > 1.1) {
        this.wakePts.unshift({ x: backX, z: backZ, yaw: this.yaw, life: 1.0 });
        if (this.wakePts.length > 48) this.wakePts.pop();
      }
      // Emit lively spray droplets from stern/sponsons
      const count = this.boostActive ? 5 : 3;
      for (let i = 0; i < count; i++) {
        const idx = this.sprayIdx % 180;
        this.sprayIdx++;
        const side = (i % 2 === 0 ? 1 : -1) * (0.65 + Math.random() * 0.5);
        const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
        this.sprayPos[idx * 3] = backX + rx * side;
        this.sprayPos[idx * 3 + 1] = this.y + 0.25;
        this.sprayPos[idx * 3 + 2] = backZ + rz * side;
        this.sprayVel[idx * 3] = rx * side * (2.5 + Math.random() * 2.5) - Math.sin(this.yaw) * 3;
        this.sprayVel[idx * 3 + 1] = 2.6 + Math.random() * 2.4 + (this.boostActive ? 1.2 : 0);
        this.sprayVel[idx * 3 + 2] = rz * side * (2.5 + Math.random() * 2.5) - Math.cos(this.yaw) * 3;
        this.sprayLife[idx] = 0.55 + Math.random() * 0.35;
      }
    }

    // Update wake ribbon geometry
    for (let i = this.wakePts.length - 1; i >= 0; i--) {
      this.wakePts[i].life -= dt * 0.55;
      if (this.wakePts[i].life <= 0) this.wakePts.splice(i, 1);
    }
    const n = this.wakePts.length;
    for (let i = 0; i < 48; i++) {
      const p = this.wakePts[Math.min(i, Math.max(0, n - 1))];
      if (!p || n < 2) {
        this.wakePos[i * 6] = this.wakePos[i * 6 + 3] = this.x;
        this.wakePos[i * 6 + 1] = this.wakePos[i * 6 + 4] = -5;
        this.wakePos[i * 6 + 2] = this.wakePos[i * 6 + 5] = this.z;
      } else {
        const w = 0.55 + (1 - p.life) * 2.8;
        const rx = Math.cos(p.yaw) * w, rz = -Math.sin(p.yaw) * w;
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

    // Integrate spray cloud
    for (let i = 0; i < 180; i++) {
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

  public async spawnRaceField(grudgeRivalId?: string) {
    this.clearRaceField();
    const specs: { id: string; name: string; model: string; skill: number }[] = grudgeRivalId
      ? [{ id: grudgeRivalId, name: grudgeRivalId.toUpperCase(), model: "models/ski-116/", skill: 0.99 }]
      : [
          { id: "camille", name: "Camille", model: "models/ski-116/", skill: 1.00 },
          { id: "nico", name: "Nico", model: "models/ski-105/", skill: 0.96 },
          { id: "sienna", name: "Sienna", model: "models/ski-apex/", skill: 0.93 },
          { id: "mateo", name: "Mateo", model: "models/green-black/", skill: 0.90 },
          { id: "vale", name: "Vale", model: "models/ski-blue/", skill: 0.86 }
        ];

    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      const g = new THREE.Group();
      try {
        const m = await loadSkiModel(s.model);
        g.add(m);
        const rider = await loadMountedRider();
        g.add(rider);
      } catch {
        // Fallback hull if slow
      }
      const gx = (i - (specs.length - 1) / 2) * 5.4;
      const gz = 34;
      g.position.set(gx, -1.0, gz);
      this.scene.add(g);
      this.aiRacers.push({
        id: s.id,
        name: s.name,
        group: g,
        x: gx,
        z: gz,
        yaw: 0,
        speed: 0,
        gateIdx: 0,
        lap: 1,
        finished: false,
        skill: s.skill
      });
    }
  }

  public clearRaceField() {
    for (const r of this.aiRacers) this.scene.remove(r.group);
    this.aiRacers.length = 0;
  }

  public updateAiRacers(dt: number, t: number, world: MiamiWorld, mission: MissionState) {
    if (mission.kind !== "race" && mission.kind !== "grudge") return;
    if (mission.countdown > 0) {
      for (const r of this.aiRacers) {
        r.group.position.set(r.x, waveHeight(r.x, r.z, t) + 0.08, r.z);
      }
      return;
    }
    const gates = world.raceGates;
    for (const r of this.aiRacers) {
      if (r.finished) {
        r.speed *= Math.exp(-1.5 * dt);
      } else {
        const g = gates[r.gateIdx % gates.length];
        const dx = g.x - r.x, dz = g.z - r.z, d = Math.hypot(dx, dz);
        const wantYaw = Math.atan2(dx, dz);
        let diff = (wantYaw - r.yaw) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        r.yaw += Math.max(-2.7 * dt, Math.min(2.7 * dt, diff));
        const cornerBrake = Math.abs(diff) > 0.65 ? 0.78 : 1.0;
        const targetSpd = 30.2 * r.skill * cornerBrake;
        r.speed += (targetSpd - r.speed) * (1 - Math.exp(-2.8 * dt));
        if (d < 13.5) {
          r.gateIdx++;
          if (r.gateIdx >= gates.length) {
            r.gateIdx = 0;
            r.lap++;
            if (r.lap > mission.laps) r.finished = true;
          }
        }
      }
      r.x += Math.sin(r.yaw) * r.speed * dt;
      r.z += Math.cos(r.yaw) * r.speed * dt;
      r.group.position.set(r.x, waveHeight(r.x, r.z, t) + 0.08, r.z);
      r.group.rotation.set(-0.06, r.yaw, 0, "YXZ");
    }
  }

  public getRaceRank(world: MiamiWorld, mission: MissionState): number {
    const gLen = world.raceGates.length;
    const score = (lap: number, gateIdx: number, px: number, pz: number) => {
      const g = world.raceGates[gateIdx % gLen];
      return lap * 10000 + gateIdx * 1000 - Math.hypot(g.x - px, g.z - pz);
    };
    const myScore = score(mission.lap, mission.nextGate, this.x, this.z);
    let rank = 1;
    for (const r of this.aiRacers) {
      if (score(r.lap, r.gateIdx, r.x, r.z) > myScore) rank++;
    }
    return rank;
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
