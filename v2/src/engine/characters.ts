import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { ActivityType, CastDef, RelState } from "../types";
import { CAST } from "../data/cast";
import type { MiamiWorld } from "./world";
import { ttsSpeaking } from "./dialogue";

interface RigBones {
  hips: THREE.Bone | null;
  spine: THREE.Bone | null;
  spine1: THREE.Bone | null;
  spine2: THREE.Bone | null;
  neck: THREE.Bone | null;
  head: THREE.Bone | null;
  foreR: THREE.Bone | null;
  handR: THREE.Bone | null;
}

interface HandProps {
  group: THREE.Group;
  drink: THREE.Group;
  wrench: THREE.Group;
  mic: THREE.Group;
}

interface LoadedRig {
  wrap: THREE.Group;
  root: THREE.Object3D;
  clips: THREE.AnimationClip[];
  bones: RigBones;
  idleQuats: Map<THREE.Bone, THREE.Quaternion>;
}

export interface CharacterActor {
  id: string;
  def?: CastDef;
  group: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  bob: number;
  moveBlend: number;
  lookYaw: number;
  greet: number;
  dramaT: number;
  dramaCd: number;
  sayTxt: string;
  sayT: number;
  sayCd: number;
  actState: ActivityType | "";
  actTimer: number;
  targetPos: [number, number] | null;
  baseYaw: number;
  wasNear: boolean;
  mixer: THREE.AnimationMixer | null;
  acts: { walk?: THREE.AnimationAction; run?: THREE.AnimationAction } | null;
  bones: RigBones | null;
  idleQuats: Map<THREE.Bone, THREE.Quaternion> | null;
  handProps: HandProps | null;
  rigWrap: THREE.Group | null;
  ring?: THREE.Mesh;
  beacon?: THREE.Mesh;
  mode: "idle" | "walk" | "run";
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const loader = new GLTFLoader();

function angDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function mulBone(b: THREE.Bone | null, rx: number, ry: number, rz: number) {
  if (!b) return;
  _e.set(rx, ry, rz, "XYZ");
  _q.setFromEuler(_e);
  b.quaternion.multiply(_q);
}

function buildHandProps(accent: string): HandProps {
  const g = new THREE.Group();

  // Glowing Miami cocktail glass
  const drink = new THREE.Group();
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.032, 0.13, 10),
    new THREE.MeshStandardMaterial({ color: accent, roughness: 0.18, metalness: 0.12, emissive: new THREE.Color(accent), emissiveIntensity: 0.45 })
  );
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.25 })
  );
  straw.position.set(0.015, 0.05, 0);
  straw.rotation.z = -0.22;
  drink.add(cup, straw);
  drink.position.set(0, -0.02, 0.05);
  drink.visible = false;
  g.add(drink);

  // Chrome mechanic wrench
  const wrench = new THREE.Group();
  const chM = new THREE.MeshStandardMaterial({ color: "#d5e0ea", roughness: 0.22, metalness: 0.85 });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.27), chM);
  shaft.position.z = 0.11;
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.01, 6, 10, Math.PI * 1.35), chM);
  jaw.rotation.x = Math.PI / 2;
  jaw.position.z = 0.25;
  wrench.add(shaft, jaw);
  wrench.visible = false;
  g.add(wrench);

  // Handheld stage mic
  const mic = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.014, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: "#191f28", roughness: 0.4, metalness: 0.35 })
  );
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#cfd8e2", roughness: 0.25, metalness: 0.8 })
  );
  head.position.y = 0.095;
  mic.add(handle, head);
  mic.rotation.x = 0.55;
  mic.position.set(0, 0.02, 0.05);
  mic.visible = false;
  g.add(mic);

  return { group: g, drink, wrench, mic };
}

async function loadRiggedModel(modelFolder: string, maxAniso: number): Promise<LoadedRig> {
  const gltf = await loader.loadAsync(`/models/people/${modelFolder}/model.json`);
  const root = gltf.scene;

  root.traverse(o => {
    if (o instanceof THREE.Mesh) {
      o.frustumCulled = false;
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        const sm = m as THREE.MeshStandardMaterial;
        if (sm.map) {
          sm.map.colorSpace = THREE.SRGBColorSpace;
          sm.map.anisotropy = maxAniso;
        }
        if (sm.emissiveMap) {
          sm.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          sm.emissiveMap.anisotropy = maxAniso;
        }
        if (typeof sm.roughness === "number") sm.roughness = Math.max(0.45, Math.min(0.78, sm.roughness));
        if (typeof sm.metalness === "number" && sm.metalness > 0.25) sm.metalness = 0.25;
        sm.needsUpdate = true;
      }
    }
  });

  // Measure world-space bone heights so quantized Meshy SkinnedMeshes stand with feet cleanly at y=0
  root.updateMatrixWorld(true);
  let bMinY = Infinity;
  let bMaxY = -Infinity;
  let hasBones = false;
  const bv = new THREE.Vector3();
  const allBones: THREE.Bone[] = [];
  root.traverse(o => {
    if ((o as THREE.Bone).isBone) {
      const b = o as THREE.Bone;
      allBones.push(b);
      hasBones = true;
      bv.setFromMatrixPosition(b.matrixWorld);
      if (bv.y < bMinY) bMinY = bv.y;
      if (bv.y > bMaxY) bMaxY = bv.y;
    }
  });

  const wrap = new THREE.Group();
  if (hasBones && bMaxY - bMinY > 0.4) {
    const footPad = Math.max(0, bMinY);
    const h = Math.max(0.5, (bMaxY - bMinY) + footPad);
    const sc = 1.78 / h;
    root.scale.setScalar(sc);
    root.position.set(0, -(bMinY - footPad) * sc, 0);
  } else {
    const box = new THREE.Box3().setFromObject(root);
    const sz = box.getSize(new THREE.Vector3());
    const ctr = box.getCenter(new THREE.Vector3());
    const sc = 1.78 / Math.max(0.5, sz.y);
    root.scale.setScalar(sc);
    root.position.set(-ctr.x * sc, -box.min.y * sc, -ctr.z * sc);
  }
  wrap.add(root);

  const findB = (rx: RegExp) => allBones.find(b => rx.test(b.name || "")) || null;
  const bones: RigBones = {
    hips: findB(/hips$/i),
    spine: findB(/spine$/i),
    spine1: findB(/spine0?1$/i),
    spine2: findB(/spine0?2$/i),
    neck: findB(/neck$/i),
    head: findB(/(?:^|:)head$/i),
    foreR: findB(/rightforearm$/i),
    handR: findB(/righthand$/i)
  };

  // Synthesize planted standing idle by slerping walk(0) + walk(D/2) 50/50
  const clips = gltf.animations || [];
  const walkClip = clips.find(c => /walk/i.test(c.name || "")) || clips[0] || null;
  const idleQuats = new Map<THREE.Bone, THREE.Quaternion>();
  if (walkClip && allBones.length) {
    const tmp = new THREE.AnimationMixer(root);
    const act = tmp.clipAction(walkClip);
    act.play();
    act.setEffectiveWeight(1);
    const dur = walkClip.duration || 1;
    const qA = new Map<THREE.Bone, THREE.Quaternion>();
    tmp.setTime(0);
    for (const b of allBones) qA.set(b, b.quaternion.clone());
    tmp.setTime(dur * 0.5);
    for (const b of allBones) {
      const qa = qA.get(b);
      if (qa) {
        qa.slerp(b.quaternion.clone(), 0.5);
        idleQuats.set(b, qa);
      }
    }
    tmp.stopAllAction();
    tmp.uncacheRoot(root);
    for (const [b, q] of idleQuats) b.quaternion.copy(q);
  }

  return { wrap, root, clips, bones, idleQuats };
}

// 1:1 Offscreen 3D Portrait Studio — renders each character's actual 3D head for Phone & Dialogue UI!
class PortraitStudio {
  private rt: THREE.WebGLRenderTarget;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(28, 1, 0.1, 12);
  private rimLight: THREE.DirectionalLight;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cache = new Map<string, string>();
  private pxBuf: Uint8Array;

  constructor() {
    const size = 160;
    this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType });
    this.pxBuf = new Uint8Array(size * size * 4);
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext("2d")!;

    this.scene.add(new THREE.HemisphereLight(0xf6fbff, 0x3b4e6c, 1.95));
    const key = new THREE.DirectionalLight(0xfff4e4, 2.85);
    key.position.set(0.9, 2.2, 2.6);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xdceeff, 1.35);
    fill.position.set(-1.3, 1.5, 2.2);
    this.scene.add(fill);
    this.rimLight = new THREE.DirectionalLight(0x35e2f5, 2.0);
    this.rimLight.position.set(-1.5, 1.9, -1.6);
    this.scene.add(this.rimLight);
  }

  public get(id: string): string {
    return this.cache.get(id) || "";
  }

  public snap(renderer: THREE.WebGLRenderer, id: string, rigWrap: THREE.Group, accentHex: string) {
    if (this.cache.has(id)) return;
    const prevParent = rigWrap.parent;
    const prevPos = rigWrap.position.clone();
    const prevRot = rigWrap.rotation.clone();
    const prevVis = rigWrap.visible;

    this.scene.background = new THREE.Color("#142236");
    this.rimLight.color.set(accentHex || "#35e2f5");
    rigWrap.position.set(0, 0, 0);
    rigWrap.rotation.set(0, 0.18, 0);
    rigWrap.visible = true;
    this.scene.add(rigWrap);

    this.cam.position.set(0.08, 1.56, 1.18);
    this.cam.lookAt(0, 1.50, 0);

    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(this.scene, this.cam);
    renderer.readRenderTargetPixels(this.rt, 0, 0, 160, 160, this.pxBuf);
    renderer.setRenderTarget(prevTarget);

    // Flip WebGL Y onto 2D canvas & export crisp JPEG dataURL
    const img = this.ctx.createImageData(160, 160);
    for (let y = 0; y < 160; y++) {
      const srcRow = (159 - y) * 160 * 4;
      const dstRow = y * 160 * 4;
      img.data.set(this.pxBuf.subarray(srcRow, srcRow + 160 * 4), dstRow);
    }
    this.ctx.putImageData(img, 0, 0);
    this.cache.set(id, this.canvas.toDataURL("image/jpeg", 0.88));

    // Restore actor rig cleanly back into world
    this.scene.remove(rigWrap);
    rigWrap.position.copy(prevPos);
    rigWrap.rotation.copy(prevRot);
    rigWrap.visible = prevVis;
    if (prevParent) prevParent.add(rigWrap);
  }
}

const MARINA_STATIONS: { x: number; z: number; yaw: number; act: ActivityType }[] = [
  { x: -9.0, z: -2.2, yaw: 1.5, act: "bar" },
  { x: -9.5, z: 2.0, yaw: 0.9, act: "bar" },
  { x: -4.2, z: -8.2, yaw: 0.3, act: "wrench" },
  { x: 3.4, z: -12.8, yaw: -0.4, act: "wrench" },
  { x: 9.8, z: -4.8, yaw: -1.6, act: "stage" },
  { x: 10.2, z: -1.2, yaw: -1.4, act: "stage" },
  { x: 2.8, z: 5.0, yaw: -2.6, act: "lookout" },
  { x: -3.2, z: 6.2, yaw: 2.7, act: "lookout" }
];

export class CharacterSystem {
  public readonly player: CharacterActor;
  public readonly npcs: CharacterActor[] = [];
  public readonly portraits = new PortraitStudio();
  public followId: string | null = null;
  public focusId: string | null = null;
  public onDrama?: (claimId: string, compId: string) => void;

  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly maxAniso: number;
  private currentOutfit = "";

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const plGroup = new THREE.Group();
    plGroup.position.set(0, 0, 6.2);
    this.addContactDisc(plGroup);
    scene.add(plGroup);

    this.player = {
      id: "player",
      group: plGroup,
      x: 0,
      z: 6.2,
      yaw: Math.PI,
      speed: 0,
      bob: 0,
      moveBlend: 0,
      lookYaw: 0,
      greet: 0,
      dramaT: 0,
      dramaCd: 0,
      sayTxt: "",
      sayT: 0,
      sayCd: 0,
      actState: "",
      actTimer: 0,
      targetPos: null,
      baseYaw: Math.PI,
      wasNear: false,
      mixer: null,
      acts: null,
      bones: null,
      idleQuats: null,
      handProps: null,
      rigWrap: null,
      mode: "idle"
    };
  }

  private addContactDisc(group: THREE.Group) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 18),
      new THREE.MeshBasicMaterial({ color: 0x02050a, transparent: true, opacity: 0.26, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.015;
    group.add(disc);
  }

  public async setPlayerOutfit(modelName: string) {
    if (this.currentOutfit === modelName && this.player.rigWrap) return;
    this.currentOutfit = modelName;
    if (this.player.rigWrap) {
      this.player.group.remove(this.player.rigWrap);
      this.player.rigWrap = null;
    }
    const rig = await loadRiggedModel(modelName, this.maxAniso);
    this.bindRig(this.player, rig, "#35e2f5");
  }

  public async spawnCast(onProgress?: (loaded: number, total: number) => void, priorityIds?: string[]) {
    let loaded = 0;
    const total = CAST.length;
    const beaconGeo = new THREE.OctahedronGeometry(0.09, 0);

    const spawnOne = async (def: CastDef, idx: number) => {
      const g = new THREE.Group();
      g.position.set(def.home[0], 0, def.home[1]);
      g.rotation.y = def.home[2];
      this.addContactDisc(g);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.52, 0.66, 24),
        new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.022;
      g.add(ring);

      const beacon = new THREE.Mesh(
        beaconGeo,
        new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.9 })
      );
      beacon.position.y = 2.48;
      beacon.visible = def.racer || !!def.underworld;
      g.add(beacon);

      this.scene.add(g);

      const actor: CharacterActor = {
        id: def.id,
        def,
        group: g,
        x: def.home[0],
        z: def.home[1],
        yaw: def.home[2],
        speed: 0,
        bob: idx * 1.3,
        moveBlend: 0,
        lookYaw: 0,
        greet: 0,
        dramaT: 0,
        dramaCd: 0,
        sayTxt: "",
        sayT: 0,
        sayCd: 0,
        actState: def.defaultAct,
        actTimer: 7 + (idx % 5) * 3.5,
        targetPos: null,
        baseYaw: def.home[2],
        wasNear: false,
        mixer: null,
        acts: null,
        bones: null,
        idleQuats: null,
        handProps: null,
        rigWrap: null,
        ring,
        beacon,
        mode: "idle"
      };
      this.npcs.push(actor);

      try {
        const rig = await loadRiggedModel(def.id, this.maxAniso);
        this.portraits.snap(this.renderer, def.id, rig.wrap, def.color);
        this.bindRig(actor, rig, def.color);
      } catch (err) {
        console.warn("Could not load rigged model:", def.id, err);
      }
      loaded++;
      onProgress?.(loaded, total);
    };

    const prioSet = new Set(priorityIds || []);
    const prioList = priorityIds?.length ? CAST.map((d, i) => ({ d, i })).filter(x => prioSet.has(x.d.id)) : CAST.map((d, i) => ({ d, i }));
    const restList = priorityIds?.length ? CAST.map((d, i) => ({ d, i })).filter(x => !prioSet.has(x.d.id)) : [];

    await Promise.all(prioList.map(x => spawnOne(x.d, x.i)));
    if (restList.length) {
      // Stream remaining crew seamlessly in background without blocking play!
      void (async () => {
        for (const x of restList) {
          await spawnOne(x.d, x.i);
        }
      })();
    }
  }

  private bindRig(actor: CharacterActor, rig: LoadedRig, accent: string) {
    actor.group.add(rig.wrap);
    actor.rigWrap = rig.wrap;
    actor.bones = rig.bones;
    actor.idleQuats = rig.idleQuats;
    if (rig.bones.handR) {
      const hp = buildHandProps(accent);
      const ws = new THREE.Vector3();
      rig.root.updateMatrixWorld(true);
      rig.bones.handR.getWorldScale(ws);
      hp.group.scale.setScalar(1 / Math.max(0.005, ws.x || 1));
      rig.bones.handR.add(hp.group);
      actor.handProps = hp;
    }
    if (rig.clips.length) {
      const mixer = new THREE.AnimationMixer(rig.root);
      const walkC = rig.clips.find(c => /walk/i.test(c.name || "")) || rig.clips[0];
      const runC = rig.clips.find(c => /run/i.test(c.name || "")) || walkC;
      const acts: { walk?: THREE.AnimationAction; run?: THREE.AnimationAction } = {};
      if (walkC) {
        acts.walk = mixer.clipAction(walkC);
        acts.walk.play();
        acts.walk.setEffectiveWeight(0);
      }
      if (runC && runC !== walkC) {
        acts.run = mixer.clipAction(runC);
        acts.run.play();
        acts.run.setEffectiveWeight(0);
      }
      mixer.update(0.016);
      actor.mixer = mixer;
      actor.acts = acts;
    }
  }

  public animateActor(
    a: CharacterActor,
    dt: number,
    t: number,
    moving: boolean,
    running: boolean,
    talking: boolean,
    lookTargetYaw: number | null
  ) {
    const drama = a.dramaT > 0;
    const st = a.actState;
    if (a.handProps) {
      const show = !moving && a.greet <= 0 && !talking && !drama ? st : "";
      a.handProps.drink.visible = show === "bar";
      a.handProps.wrench.visible = show === "wrench";
      a.handProps.mic.visible = show === "stage";
    }

    const wantBlend = moving ? 1 : 0;
    a.moveBlend += (wantBlend - a.moveBlend) * (1 - Math.exp(-9.5 * dt));
    if (a.moveBlend < 0.008 && !moving) a.moveBlend = 0;

    if (a.mixer && a.acts) {
      if (moving) {
        const want = running && a.acts.run ? "run" : "walk";
        if (a.mode !== want) {
          if (want === "run" && a.acts.run) {
            a.acts.run.reset().setEffectiveWeight(1).play();
            a.acts.walk?.crossFadeTo(a.acts.run, 0.18, false);
          } else if (a.acts.walk) {
            a.acts.walk.reset().setEffectiveWeight(1).play();
            if (a.mode === "run" && a.acts.run) a.acts.run.crossFadeTo(a.acts.walk, 0.18, false);
          }
          a.mode = want;
        }
        if (want === "walk" && a.acts.walk) {
          a.acts.walk.setEffectiveWeight(Math.max(0.05, a.moveBlend));
          a.acts.walk.timeScale = Math.max(0.75, Math.min(1.55, a.speed / 1.65));
        }
        if (want === "run" && a.acts.run) {
          a.acts.run.setEffectiveWeight(Math.max(0.05, a.moveBlend));
          a.acts.run.timeScale = Math.max(0.85, Math.min(1.45, a.speed / 4.2));
        }
        a.mixer.update(dt);
      } else if (a.moveBlend > 0.008) {
        const act = a.mode === "run" && a.acts.run ? a.acts.run : a.acts.walk;
        act?.setEffectiveWeight(a.moveBlend);
        a.mixer.update(dt * a.moveBlend);
      } else if (a.mode !== "idle") {
        a.acts.walk?.setEffectiveWeight(0);
        a.acts.run?.setEffectiveWeight(0);
        a.mode = "idle";
      }
    }

    // Footstep-synced procedural stride bob & subtle breathing sway so characters NEVER glide like mannequins!
    if (a.rigWrap) {
      const strideFreq = running ? 11.5 : 7.6;
      a.rigWrap.position.y = moving
        ? Math.abs(Math.sin(t * strideFreq + a.bob)) * (running ? 0.065 : 0.038) * a.moveBlend
        : Math.sin(t * 1.9 + a.bob) * 0.009;
      a.rigWrap.rotation.z = moving ? Math.sin(t * strideFreq + a.bob) * 0.025 * a.moveBlend : 0;
    }

    if (a.idleQuats && a.bones) {
      const idleW = a.mixer ? 1 - a.moveBlend : 1;
      const B = a.bones;
      if (idleW > 0.005) {
        for (const [b, iq] of a.idleQuats) {
          if (idleW >= 0.995) b.quaternion.copy(iq);
          else b.quaternion.slerp(iq, idleW);
        }
        a.bob += dt * (st === "stage" ? 5.2 : 1.85);
        const ph = a.bob;
        const br = Math.sin(ph) * idleW;
        const sw = Math.sin(ph * 0.48) * idleW;
        mulBone(B.hips, 0, sw * 0.028, sw * 0.016);
        mulBone(B.spine, br * 0.016, -sw * 0.018, -sw * 0.012);
        mulBone(B.spine1, br * 0.022, 0, 0);
        mulBone(B.spine2, Math.sin(ph - 0.4) * 0.02 * idleW, 0, 0);

        if (drama) {
          mulBone(B.spine2, -0.05 * idleW, 0, 0);
          mulBone(B.head, 0.04 * idleW, Math.sin(t * 8.5) * 0.24 * idleW, 0);
        } else if (st === "wrench") {
          mulBone(B.spine, 0.18 * idleW, 0, 0);
          mulBone(B.foreR, (-0.3 + Math.sin(t * 6.4 + ph) * 0.2) * idleW, 0, 0);
        } else if (st === "stage") {
          const bt = t * 5.4 + ph;
          mulBone(B.spine2, Math.sin(bt) * 0.06 * idleW, Math.cos(bt * 0.5) * 0.05 * idleW, 0);
          mulBone(B.head, Math.sin(bt * 2) * 0.08 * idleW, Math.sin(bt * 0.5) * 0.09 * idleW, 0);
          mulBone(B.foreR, (-0.36 + Math.sin(bt) * 0.1) * idleW, 0, 0);
        } else if (st === "bar") {
          const sip = Math.sin(t * 0.95 + ph) > 0.45 ? 1 : 0;
          mulBone(B.foreR, (-0.28 - sip * 0.22) * idleW, 0, 0);
          mulBone(B.head, (-sip * 0.06 + Math.sin(t * 0.9 + ph) * 0.03) * idleW, Math.sin(t * 0.6 + ph) * 0.16 * idleW, 0);
        } else if (a.greet > 0) {
          const gw = Math.sin(Math.min(1, a.greet) * Math.PI) * idleW;
          mulBone(B.head, 0.07 * gw, 0, 0);
          mulBone(B.foreR, -0.34 * gw, 0, 0.2 * Math.sin(t * 10) * gw);
        } else if (talking) {
          const spk = ttsSpeaking ? 1.85 : 0.75;
          mulBone(B.spine2, Math.sin(t * 3.1 + ph) * 0.03 * spk * idleW, Math.sin(t * 1.6 + ph) * 0.05 * spk * idleW, 0);
          mulBone(B.head, Math.sin(t * 4.2 + ph) * 0.065 * spk * idleW, Math.sin(t * 2.1 + ph) * 0.08 * spk * idleW, 0);
          mulBone(B.foreR, (-0.22 + Math.sin(t * 5.2 + ph) * 0.15 * spk) * idleW, 0, ttsSpeaking ? Math.cos(t * 4.1) * 0.12 * idleW : 0);
        } else {
          mulBone(B.head, Math.sin(ph * 0.7) * 0.025 * idleW, Math.sin(ph * 0.42) * 0.14 * idleW, 0);
        }
      }
      const wantLook = lookTargetYaw !== null ? Math.max(-0.62, Math.min(0.62, angDiff(lookTargetYaw, a.yaw))) : 0;
      a.lookYaw += (wantLook - a.lookYaw) * (1 - Math.exp(-5.5 * dt));
      if (Math.abs(a.lookYaw) > 0.008) {
        mulBone(B.neck, 0, a.lookYaw * 0.38, 0);
        mulBone(B.head, 0, a.lookYaw * 0.62, 0);
      }
    }
  }

  public updateNPCs(
    dt: number,
    t: number,
    world: MiamiWorld,
    playerX: number,
    playerZ: number,
    playerYaw: number,
    playerRiding: boolean,
    rels: Record<string, RelState>
  ): CharacterActor | null {
    let nearest: CharacterActor | null = null;
    let bestD = 3.5;
    const followNpc = this.followId ? this.npcs.find(n => n.id === this.followId) || null : null;

    for (const n of this.npcs) {
      const def = n.def!;
      const isFollow = n.id === this.followId && !playerRiding;
      const dx = playerX - n.x;
      const dz = playerZ - n.z;
      const d = Math.hypot(dx, dz);
      const close = !playerRiding && d < 4.3;

      if (n.sayT > 0) n.sayT = Math.max(0, n.sayT - dt);
      if (n.sayCd > 0) n.sayCd = Math.max(0, n.sayCd - dt);
      if (n.greet > 0) n.greet = Math.max(0, n.greet - dt);
      if (n.dramaT > 0) n.dramaT = Math.max(0, n.dramaT - dt);
      if (n.dramaCd > 0) n.dramaCd = Math.max(0, n.dramaCd - dt);

      const rel = rels[n.id];
      const isClaim = !!(rel && (rel.claim || rel.spark >= 40));

      // Live Emergent Love-Triangle Jealousy!
      if (
        !isFollow && !playerRiding && !this.focusId &&
        isClaim && followNpc && followNpc.id !== n.id && followNpc.def?.rom &&
        d < 6.0 && n.dramaCd <= 0
      ) {
        n.dramaT = 3.6;
        n.dramaCd = 40;
        n.sayTxt = `"Really? Strolling past me with ${followNpc.def.name}?"`;
        n.sayT = 5.4;
        n.sayCd = 14;
        this.onDrama?.(n.id, followNpc.id);
      } else if (close && !n.wasNear && !isFollow && !this.focusId) {
        n.greet = 1.4;
        if (n.sayCd <= 0) {
          n.sayTxt = def.racer && Math.random() < 0.45 ? `"${def.taunt}"` : `"${def.greet}"`;
          n.sayT = 4.6;
          n.sayCd = 16;
        }
      }
      n.wasNear = close;

      let moving = false;
      let running = false;

      if (isFollow && this.focusId !== n.id) {
        const gx = playerX - Math.sin(playerYaw) * 1.1 + Math.cos(playerYaw) * 1.15;
        const gz = playerZ - Math.cos(playerYaw) * 1.1 - Math.sin(playerYaw) * 1.15;
        const fdx = gx - n.x, fdz = gz - n.z, fd = Math.hypot(fdx, fdz);
        if (fd > 0.85) {
          running = fd > 3.4;
          const spd = running ? 5.4 : 3.2;
          const [nx, nz] = world.clampWalk(n.x, n.z, n.x + (fdx / fd) * spd * dt, n.z + (fdz / fd) * spd * dt);
          if (Math.hypot(nx - n.x, nz - n.z) > 0.005) {
            n.x = nx; n.z = nz;
            n.yaw += angDiff(Math.atan2(fdx, fdz), n.yaw) * (1 - Math.exp(-9 * dt));
            n.speed = spd;
            moving = true;
          }
        }
      } else if (def.zone !== "sandbar" && !close && this.focusId !== n.id) {
        if (n.targetPos) {
          const pdx = n.targetPos[0] - n.x, pdz = n.targetPos[1] - n.z, pd = Math.hypot(pdx, pdz);
          if (pd < 0.55) {
            n.targetPos = null;
            n.actTimer = 11 + Math.random() * 10;
          } else {
            const spd = 1.65;
            const [nx, nz] = world.clampWalk(n.x, n.z, n.x + (pdx / pd) * spd * dt, n.z + (pdz / pd) * spd * dt);
            if (Math.hypot(nx - n.x, nz - n.z) > 0.004) {
              n.x = nx; n.z = nz;
              n.yaw += angDiff(Math.atan2(pdx, pdz), n.yaw) * (1 - Math.exp(-7 * dt));
              n.speed = spd;
              moving = true;
            } else {
              n.targetPos = null;
              n.actTimer = 5;
            }
          }
        } else {
          n.actTimer -= dt;
          if (n.actTimer <= 0) {
            const st = MARINA_STATIONS[Math.floor(Math.random() * MARINA_STATIONS.length)];
            n.targetPos = [st.x, st.z];
            n.baseYaw = st.yaw;
            n.actState = st.act;
          }
        }
      }

      if (!moving) {
        n.speed = 0;
        const wantYaw = (close || isFollow || this.focusId === n.id || n.dramaT > 0)
          ? Math.atan2(dx, dz)
          : n.baseYaw + Math.sin(t * 0.55 + n.bob) * 0.2;
        n.yaw += angDiff(wantYaw, n.yaw) * (1 - Math.exp(-(close ? 7 : 2.5) * dt));
      }

      n.group.position.set(n.x, 0, n.z);
      n.group.rotation.y = n.yaw;

      const lookY = d < 7.5 || this.focusId === n.id ? Math.atan2(dx, dz) : null;
      this.animateActor(n, dt, t, moving, running, this.focusId === n.id, lookY);

      if (n.ring) {
        n.ring.visible = !this.focusId;
        const rm = n.ring.material as THREE.MeshBasicMaterial;
        if (n.dramaT > 0) {
          rm.color.set("#ff3b4e");
          rm.opacity = 0.72 + 0.22 * Math.sin(t * 12);
          n.ring.scale.setScalar(1.16 + 0.08 * Math.sin(t * 12));
        } else {
          rm.color.set(def.color);
          const hot = d < 3.5;
          rm.opacity = isFollow ? 0.68 : hot ? 0.56 + 0.18 * Math.sin(t * 4.5) : 0.2;
          n.ring.scale.setScalar(hot ? 1.08 + 0.05 * Math.sin(t * 4.5) : 1);
        }
      }
      if (n.beacon) {
        n.beacon.visible = !this.focusId && (def.racer || !!def.underworld);
        n.beacon.position.y = 2.42 + Math.sin(t * 2.8 + n.bob) * 0.07;
        n.beacon.rotation.y = t * 1.9 + n.bob;
      }

      if (!playerRiding && d < bestD) {
        bestD = d;
        nearest = n;
      }
    }

    return nearest;
  }
}
