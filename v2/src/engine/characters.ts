import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { ActivityType, CastDef, CharacterWardrobe, RelState, WeatherMode } from "../types";
import { CAST } from "../data/cast";
import type { MiamiWorld } from "./world";
import { ttsSpeaking } from "./dialogue";
import { applyWardrobeToRig, buildAccessoryPack, defaultWardrobe, listModularGarments, type AccessoryPack } from "./wardrobe";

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
  simIcon: string;
  simIconT: number;
  slotId: string | null;
  chatPartnerId: string | null;
  chatTimer: number;
  needs: { thirst: number; hype: number; social: number };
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
  accPack: AccessoryPack | null;
  modularGarments: string[];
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
      o.frustumCulled = !(o as THREE.SkinnedMesh).isSkinnedMesh;
      o.castShadow = false; // Grounded contact discs avoid 18x expensive skinned shadow-pass skinning on iOS!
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

// Lazy On-Demand 3D Portrait Studio — 0ms instant stylized fallback at boot (ZERO readRenderTargetPixels freezes!),
// snapping real 3D headshots ONLY on-demand when opening Dialogue or Wardrobe!
class PortraitStudio {
  private rt: THREE.WebGLRenderTarget | null = null;
  private scene: THREE.Scene | null = null;
  private cam = new THREE.PerspectiveCamera(28, 1, 0.1, 12);
  private rimLight: THREE.DirectionalLight | null = null;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cache = new Map<string, string>();
  private fallbackCache = new Map<string, string>();
  private pxBuf: Uint8Array | null = null;

  constructor() {
    const size = 160;
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext("2d")!;
  }

  private ensureStudio() {
    if (this.scene) return;
    const size = 160;
    this.rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType });
    this.pxBuf = new Uint8Array(size * size * 4);
    this.scene = new THREE.Scene();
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
    const hit = this.cache.get(id);
    if (hit) return hit;
    const fb = this.fallbackCache.get(id);
    if (fb) return fb;
    const def = CAST.find(c => c.id === id);
    const label = def ? def.name.slice(0, 2).toUpperCase() : id === "player" ? "YOU" : id.slice(0, 2).toUpperCase();
    const accent = def?.color || "#35e2f5";
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 160, 160);
    const g = ctx.createRadialGradient(80, 56, 12, 80, 80, 86);
    g.addColorStop(0, accent);
    g.addColorStop(0.55, "#15253c");
    g.addColorStop(1, "#09101d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 160, 160);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(80, 80, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px 'Archivo Black', Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 80, 84);
    const url = this.canvas.toDataURL("image/png");
    this.fallbackCache.set(id, url);
    return url;
  }

  public hasRealSnap(id: string): boolean {
    return this.cache.has(id);
  }

  public snap(renderer: THREE.WebGLRenderer, id: string, rigWrap: THREE.Group, accentHex: string, force = false) {
    if (!force && this.cache.has(id)) return;
    this.ensureStudio();
    if (!this.scene || !this.rt || !this.pxBuf || !this.rimLight) return;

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
    this.cache.set(id, this.canvas.toDataURL("image/jpeg", 0.86));

    // Restore actor rig cleanly back into world
    this.scene.remove(rigWrap);
    rigWrap.position.copy(prevPos);
    rigWrap.rotation.copy(prevRot);
    rigWrap.visible = prevVis;
    if (prevParent) prevParent.add(rigWrap);
  }
}

interface SmartSlot {
  id: string;
  x: number;
  z: number;
  yaw: number;
  act: ActivityType;
  icon: string;
  shelter: boolean;
  inspectSki?: boolean;
}

const isOffshoreZone = (z?: string): boolean =>
  z === "sandbar" || z === "yacht" || z === "stiltsville" || z === "lighthouse";

const MARINA_SLOTS: SmartSlot[] = [
  { id: "bar-1", x: -10.3, z: -4.1, yaw: -1.55, act: "bar", icon: "🍸", shelter: true },
  { id: "bar-2", x: -10.3, z: -2.5, yaw: -1.55, act: "bar", icon: "🍸", shelter: true },
  { id: "bar-3", x: -10.3, z: -0.9, yaw: -1.55, act: "bar", icon: "🍸", shelter: true },
  { id: "bar-lounge", x: -9.0, z: 2.2, yaw: 0.85, act: "bar", icon: "🍸", shelter: true },
  { id: "vip-1", x: -10.2, z: 4.1, yaw: -1.2, act: "bar", icon: "🥂", shelter: true },
  { id: "vip-2", x: -11.5, z: 5.1, yaw: 2.4, act: "bar", icon: "🥂", shelter: true },
  { id: "bay7-1", x: -4.2, z: -7.5, yaw: 0.25, act: "wrench", icon: "🔧", shelter: true },
  { id: "bay7-2", x: 4.1, z: -7.4, yaw: -0.35, act: "wrench", icon: "🔧", shelter: true },
  { id: "pit-factory", x: 6.4, z: -14.2, yaw: -0.55, act: "wrench", icon: "🏁", shelter: true },
  { id: "stage-1", x: 9.6, z: -5.4, yaw: 1.55, act: "stage", icon: "🎵", shelter: false },
  { id: "stage-2", x: 9.8, z: -3.2, yaw: 1.25, act: "stage", icon: "🎵", shelter: false },
  { id: "stage-3", x: 8.6, z: -1.4, yaw: 1.05, act: "stage", icon: "🎵", shelter: false },
  { id: "stage-vip", x: 8.4, z: -7.8, yaw: -1.15, act: "stage", icon: "🎧", shelter: false },
  { id: "ski-check-1", x: -2.4, z: 9.6, yaw: 0.45, act: "lookout", icon: "🚤", shelter: false, inspectSki: true },
  { id: "ski-check-2", x: 2.6, z: 9.4, yaw: -0.45, act: "lookout", icon: "🚤", shelter: false, inspectSki: true },
  { id: "lookout-1", x: 4.8, z: 5.6, yaw: -2.1, act: "lookout", icon: "🌊", shelter: false },
  { id: "lookout-2", x: -4.5, z: 4.2, yaw: -0.35, act: "lookout", icon: "🌊", shelter: false }
];

// Overheard multi-turn GTA/Sims NPC-to-NPC dialogues around Bayfront Marina!
const PAIR_BANTER: Record<string, [string, string, string]> = {
  "camille:nico": ["You still braking early at buoy three, Nico?", "Check the splits tonight—you're eating my roost.", "⚡"],
  "nico:camille": ["Five grand says your pump fades by lap two.", "Put the cash on the dock and stop talking.", "⚡"],
  "lux:sienna": ["The yacht crowd from Star Island is rolling in.", "Good—I've got a new sunset set loaded on the stage.", "🎵"],
  "sienna:lux": ["Did you see who pulled up on the Vice ski?", "Half the pier noticed. Buy them a drink first.", "🍸"],
  "boyd:quinn": ["Patrol chopper's sweeping north of the Causeway.", "Keep the drops low near Stiltsville pilings.", "🚤"],
  "mateo:rory": ["That supercharger whine sounds lean on top.", "Tell our rookie to swing by Bay 7 before the heat.", "🔧"],
  "dalia:camille": ["Your lower back looked tight coming off turn four.", "Keep your voice down—Marisa's standing ten feet away.", "🔥"],
  "marisa:camille": ["Two tenths off sector two. Do I need to call the board?", "Watch my sunset qualifier and keep your stopwatch ready.", "🏁"],
  "nour:vale": ["Off the record—who's actually leaving Velvet VIP with our wildcard?", "Depends who buys the next bottle of champagne.", "🥂"],
  "yoyi:lux": ["You never credited my four-bar hook on that track, Lux.", "Keep it smooth, Yoyi—tonight's set puts us both on the map.", "🎧"],
  "vale:dalia": ["Heard Marlo's moored aboard The Lantern off Star Island.", "Now that's going to start fireworks on this dock.", "💋"]
};

const GENERIC_DUO: [string, string, string][] = [
  ["The Lantern's anchored off Star Island—Jacuzzi's glowing already.", "Heard Marlo's running the aft deck tonight.", "🥂"],
  ["Who's buying the next champagne round in Velvet VIP?", "Whoever takes first on the Biscayne buoy circuit.", "🍸"],
  ["Teo's running a high-stakes dice table out at Stiltsville.", "Patrol boats can't reach those pilings—easy money.", "🎲"],
  ["Sandbar Tiki Club's going off after sunset.", "I'm grabbing a cold drink and riding out there.", "🔥"],
  ["Best skyline view in Miami is from Cape Florida Overlook.", "Just watch out for Ari if you roar in too loud.", "🌙"]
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
  private savedWardrobes: Record<string, CharacterWardrobe> = {};
  private pairChatCd = 8;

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
      simIcon: "",
      simIconT: 0,
      slotId: null,
      chatPartnerId: null,
      chatTimer: 0,
      needs: { thirst: 20, hype: 50, social: 40 },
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
      accPack: null,
      modularGarments: [],
      rigWrap: null,
      mode: "idle"
    };
  }

  public setSavedWardrobes(w: Record<string, CharacterWardrobe>) {
    this.savedWardrobes = w || {};
    if (this.player.rigWrap && this.savedWardrobes["player"]) {
      applyWardrobeToRig(this.player.rigWrap, this.player.accPack, this.savedWardrobes["player"]);
    }
    for (const n of this.npcs) {
      if (n.rigWrap && this.savedWardrobes[n.id]) {
        applyWardrobeToRig(n.rigWrap, n.accPack, this.savedWardrobes[n.id]);
      }
    }
  }

  public applyCharacterWardrobe(charId: string, wardrobe: CharacterWardrobe) {
    this.savedWardrobes[charId] = wardrobe;
    const actor = charId === "player" ? this.player : this.npcs.find(n => n.id === charId);
    if (!actor || !actor.rigWrap) return;
    applyWardrobeToRig(actor.rigWrap, actor.accPack, wardrobe);
    this.portraits.snap(this.renderer, actor.id, actor.rigWrap, actor.def?.color || "#35e2f5", true);
  }

  public getModularGarments(charId: string): string[] {
    const actor = charId === "player" ? this.player : this.npcs.find(n => n.id === charId);
    return actor?.modularGarments || [];
  }

  public triggerCrowdReaction(
    originX: number,
    originZ: number,
    kind: "bar_round" | "stage_hype" | "ski_roar",
    rels?: Record<string, RelState>
  ): number {
    let reacted = 0;
    const barLines = ["Cheers to that!", "Top-shelf pour, legend!", "Best night at Bayfront!", "I'll drink to your holeshot!"];
    const hypeLines = ["Turn it up!!", "Biscayne's feeling that bass!", "South Beach energy!", "Let's gooo!!"];
    const skiLines = ["Hear that supercharger!", "Clean launch!", "Show-off—love it!", "Rip it past buoy one!"];
    for (const n of this.npcs) {
      if (isOffshoreZone(n.def?.zone) && originZ < 60) continue;
      const dist = Math.hypot(n.x - originX, n.z - originZ);
      if (dist > 22) continue;
      reacted++;
      n.greet = 2.4;
      n.baseYaw = Math.atan2(originX - n.x, originZ - n.z);
      n.simIcon = kind === "bar_round" ? "🍸" : kind === "stage_hype" ? "🎵" : "🔥";
      n.simIconT = 4.2;
      if (kind === "bar_round") {
        n.needs.thirst = 0;
        n.needs.social = 0;
        if (rels?.[n.id]) rels[n.id].bond = Math.min(100, rels[n.id].bond + 6);
        if (Math.random() < 0.7) {
          n.sayTxt = `"${barLines[reacted % barLines.length]}"`;
          n.sayT = 3.8;
        }
      } else if (kind === "stage_hype") {
        n.needs.hype = 0;
        n.actState = "stage";
        if (Math.random() < 0.7) {
          n.sayTxt = `"${hypeLines[reacted % hypeLines.length]}"`;
          n.sayT = 3.6;
        }
      } else {
        if (Math.random() < 0.55) {
          n.sayTxt = `"${skiLines[reacted % skiLines.length]}"`;
          n.sayT = 3.4;
        }
      }
    }
    return reacted;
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

  private loadingIds = new Set<string>();
  private lazyCooldown = 0;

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

  public ensurePortrait(charId: string): string {
    if (this.portraits.hasRealSnap(charId)) return this.portraits.get(charId);
    const actor = charId === "player" ? this.player : this.npcs.find(n => n.id === charId);
    if (actor?.rigWrap) {
      this.portraits.snap(this.renderer, actor.id, actor.rigWrap, actor.def?.color || "#35e2f5");
    }
    return this.portraits.get(charId);
  }

  public async ensureNpcLoaded(npcId: string): Promise<void> {
    const actor = this.npcs.find(n => n.id === npcId);
    if (!actor || actor.rigWrap || this.loadingIds.has(npcId)) return;
    const def = actor.def;
    if (!def) return;
    this.loadingIds.add(npcId);
    try {
      const rig = await loadRiggedModel(def.id, this.maxAniso);
      this.bindRig(actor, rig, def.color);
    } catch (err) {
      console.warn("Could not load rigged model:", def.id, err);
    } finally {
      this.loadingIds.delete(npcId);
    }
  }

  public async spawnCast(onProgress?: (loaded: number, total: number) => void, priorityIds?: string[]) {
    let loaded = 0;
    const total = CAST.length;
    const beaconGeo = new THREE.OctahedronGeometry(0.09, 0);

    // 1. Create all 18 lightweight logical actors immediately (0ms!) so Phone, Map, Story & Pulse work from frame 1!
    for (let idx = 0; idx < CAST.length; idx++) {
      const def = CAST[idx];
      const g = new THREE.Group();
      g.position.set(def.home[0], 0, def.home[1]);
      g.rotation.y = def.home[2];
      g.visible = !isOffshoreZone(def.zone);
      this.addContactDisc(g);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.52, 0.66, 20),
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
      g.visible = false;

      this.scene.add(g);

      this.npcs.push({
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
        simIcon: "",
        simIconT: 0,
        slotId: null,
        chatPartnerId: null,
        chatTimer: 0,
        needs: {
          thirst: 25 + (idx * 17) % 60,
          hype: 20 + (idx * 23) % 65,
          social: 30 + (idx * 13) % 55
        },
        actState: def.defaultAct,
        actTimer: 4 + (idx % 5) * 2.5,
        targetPos: null,
        baseYaw: def.home[2],
        wasNear: false,
        mixer: null,
        acts: null,
        bones: null,
        idleQuats: null,
        handProps: null,
        accPack: null,
        modularGarments: [],
        rigWrap: null,
        ring,
        beacon,
        mode: "idle"
      });
    }

    // 2. ONLY download the priority Bayfront starter cast at boot (~5 models instead of 18 -> 3.5x faster boot, zero stalls!)
    // Remaining local & offshore cast lazy-load seamlessly when the player walks near them or visits their destination!
    const prioList = priorityIds?.length ? priorityIds : ["rory", "mateo", "camille", "nico", "vale"];
    await Promise.all(
      prioList.map(async id => {
        await this.ensureNpcLoaded(id);
        loaded++;
        onProgress?.(loaded, total);
      })
    );
  }

  private bindRig(actor: CharacterActor, rig: LoadedRig, accent: string) {
    actor.group.add(rig.wrap);
    actor.rigWrap = rig.wrap;
    actor.bones = rig.bones;
    actor.idleQuats = rig.idleQuats;
    actor.modularGarments = listModularGarments(rig.wrap);

    // Attach Universal 3D Accessory Pack (works cleanly on BOTH rigged bones AND unrigged 2K Tripo models!)
    const acc = buildAccessoryPack();
    rig.root.updateMatrixWorld(true);
    if (rig.bones.head) {
      const ws = new THREE.Vector3();
      rig.bones.head.getWorldScale(ws);
      acc.headGroup.scale.setScalar(1 / Math.max(0.005, ws.x || 1));
      acc.headGroup.position.set(0, 0.08 / Math.max(0.005, ws.x || 1), 0);
      rig.bones.head.add(acc.headGroup);
    } else {
      acc.headGroup.position.set(0, 1.615, 0.015);
      rig.wrap.add(acc.headGroup);
    }
    if (rig.bones.spine2 || rig.bones.spine1) {
      const sp = (rig.bones.spine2 || rig.bones.spine1)!;
      const ws = new THREE.Vector3();
      sp.getWorldScale(ws);
      acc.torsoGroup.scale.setScalar(1 / Math.max(0.005, ws.x || 1));
      sp.add(acc.torsoGroup);
    } else {
      acc.torsoGroup.position.set(0, 1.32, 0.02);
      rig.wrap.add(acc.torsoGroup);
    }
    actor.accPack = acc;

    // Apply any saved custom Wardrobe immediately
    const savedW = this.savedWardrobes[actor.id] || defaultWardrobe();
    if (savedW.preset !== "original" || savedW.accessories.length || savedW.hiddenMeshes.length) {
      applyWardrobeToRig(rig.wrap, acc, savedW);
    }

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
    rels: Record<string, RelState>,
    weather: WeatherMode = "chop",
    playerHull = 100,
    inWaterEvent = false
  ): CharacterActor | null {
    // During active water events (Race, Drag, Crate Smash, Chase), hide all shore NPCs & skip bone skinning for peak 60fps!
    if (inWaterEvent) {
      for (const n of this.npcs) {
        n.group.visible = false;
      }
      return null;
    }

    let nearest: CharacterActor | null = null;
    let bestD = 3.5;
    const followNpc = this.followId ? this.npcs.find(n => n.id === this.followId) || null : null;
    const stormy = weather === "squall";

    // Gentle proximity lazy-loading on foot (1 character at a time so there is NEVER a download storm or racing hitch!)
    if (!playerRiding && !this.focusId) {
      this.lazyCooldown = Math.max(0, this.lazyCooldown - dt);
      if (this.lazyCooldown <= 0 && this.loadingIds.size === 0) {
        let bestCand: CharacterActor | null = null;
        let bestCandD = 58;
        for (const n of this.npcs) {
          if (n.rigWrap) continue;
          const d = Math.hypot(playerX - n.x, playerZ - n.z);
          if (d < bestCandD) {
            bestCandD = d;
            bestCand = n;
          }
        }
        if (bestCand) {
          this.lazyCooldown = 0.65;
          void this.ensureNpcLoaded(bestCand.id);
        }
      }
    }

    // Schedule spontaneous GTA/Sims NPC-to-NPC overheard conversations every ~11-16s (only while on foot at Marina)
    if (!playerRiding) {
      this.pairChatCd -= dt;
      if (this.pairChatCd <= 0 && !this.focusId) {
        this.pairChatCd = 11 + Math.random() * 6;
        const avail = this.npcs.filter(
          n => !!n.rigWrap && !isOffshoreZone(n.def?.zone) && n.id !== this.followId && !n.chatPartnerId && !n.targetPos && n.sayT <= 0
        );
        if (avail.length >= 2) {
          const a = avail[Math.floor(Math.random() * avail.length)];
          let b: CharacterActor | null = null;
          let bd = 13;
          for (const cand of avail) {
            if (cand.id === a.id) continue;
            const dist = Math.hypot(cand.x - a.x, cand.z - a.z);
            if (dist < bd) { bd = dist; b = cand; }
          }
          if (b) {
            a.chatPartnerId = b.id;
            b.chatPartnerId = a.id;
            a.chatTimer = 9.0;
            b.chatTimer = 9.0;
            const pairKey = `${a.id}:${b.id}`;
            const script = PAIR_BANTER[pairKey] || GENERIC_DUO[Math.floor(Math.random() * GENERIC_DUO.length)];
            a.sayTxt = `"${script[0]}"`;
            a.sayT = 4.2;
            a.simIcon = script[2];
            a.simIconT = 6.5;
            b.simIcon = "💬";
            b.simIconT = 6.5;
            window.setTimeout(() => {
              if (b && b.chatPartnerId === a.id && !this.focusId) {
                b.sayTxt = `"${script[1]}"`;
                b.sayT = 4.4;
                b.simIcon = script[2];
                b.simIconT = 4.8;
                b.greet = 1.6;
              }
            }, 3200);
          }
        }
      }
    }

    const usedSlots = new Set<string>();
    for (const o of this.npcs) {
      if (o.slotId) usedSlots.add(o.slotId);
    }

    const visRange = playerRiding ? 34 : 44;

    for (const n of this.npcs) {
      const def = n.def!;
      const ridingWithPlayer = playerRiding && n.id === this.followId;
      if (ridingWithPlayer) {
        n.group.visible = false;
        n.x = playerX;
        n.z = playerZ;
        continue;
      }

      const isFollow = n.id === this.followId && !playerRiding;
      const dx = playerX - n.x;
      const dz = playerZ - n.z;
      const d = Math.hypot(dx, dz);

      // Strict distance culling: hide & skip all bone skinning/animations for distant NPCs!
      if (!isFollow && this.focusId !== n.id && d > visRange) {
        n.group.visible = false;
        continue;
      }
      n.group.visible = Boolean(n.rigWrap);
      const close = !playerRiding && d < 4.3;

      if (n.sayT > 0) n.sayT = Math.max(0, n.sayT - dt);
      if (n.sayCd > 0) n.sayCd = Math.max(0, n.sayCd - dt);
      if (n.greet > 0) n.greet = Math.max(0, n.greet - dt);
      if (n.dramaT > 0) n.dramaT = Math.max(0, n.dramaT - dt);
      if (n.dramaCd > 0) n.dramaCd = Math.max(0, n.dramaCd - dt);
      if (n.simIconT > 0) n.simIconT = Math.max(0, n.simIconT - dt);
      if (n.chatTimer > 0) {
        n.chatTimer -= dt;
        if (n.chatTimer <= 0) n.chatPartnerId = null;
      }

      // Tick Sims Needs organically
      n.needs.thirst = Math.min(100, n.needs.thirst + dt * 2.2);
      n.needs.hype = Math.min(100, n.needs.hype + dt * 1.9);
      n.needs.social = Math.min(100, n.needs.social + dt * 1.6);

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
        n.simIcon = "💢";
        n.simIconT = 5.4;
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
      const partner = n.chatPartnerId ? this.npcs.find(p => p.id === n.chatPartnerId) || null : null;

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
      } else if (partner && !close && this.focusId !== n.id) {
        // Walk up face-to-face to chat partner!
        const cdx = partner.x - n.x, cdz = partner.z - n.z, cd = Math.hypot(cdx, cdz);
        if (cd > 1.85) {
          const spd = 1.85;
          const [nx, nz] = world.clampWalk(n.x, n.z, n.x + (cdx / cd) * spd * dt, n.z + (cdz / cd) * spd * dt);
          if (Math.hypot(nx - n.x, nz - n.z) > 0.004) {
            n.x = nx; n.z = nz;
            n.yaw += angDiff(Math.atan2(cdx, cdz), n.yaw) * (1 - Math.exp(-8 * dt));
            n.speed = spd;
            moving = true;
          }
        } else {
          n.baseYaw = Math.atan2(cdx, cdz);
        }
      } else if (!isOffshoreZone(def.zone) && !close && this.focusId !== n.id) {
        // Weather Shelter Reaction: during Tropical Squall, sprint under Bar Roof or Bay 7 Canopies!
        const curSlot = n.slotId ? MARINA_SLOTS.find(s => s.id === n.slotId) : null;
        if (stormy && (!curSlot || !curSlot.shelter) && !n.targetPos) {
          const shelters = MARINA_SLOTS.filter(s => s.shelter && !usedSlots.has(s.id));
          const pick = shelters[Math.floor(Math.random() * shelters.length)] || MARINA_SLOTS[0];
          if (n.slotId) usedSlots.delete(n.slotId);
          n.slotId = pick.id;
          usedSlots.add(pick.id);
          n.targetPos = [pick.x, pick.z];
          n.baseYaw = pick.yaw;
          n.actState = pick.act;
          n.simIcon = "☔";
          n.simIconT = 5.0;
          if (n.sayCd <= 0 && Math.random() < 0.35) {
            n.sayTxt = `"Squall's dumping—get under the roof!"`;
            n.sayT = 3.6;
            n.sayCd = 25;
          }
        }

        if (n.targetPos) {
          const pdx = n.targetPos[0] - n.x, pdz = n.targetPos[1] - n.z, pd = Math.hypot(pdx, pdz);
          if (pd < 0.55) {
            n.targetPos = null;
            n.actTimer = 11 + Math.random() * 10;
            const slot = n.slotId ? MARINA_SLOTS.find(s => s.id === n.slotId) : null;
            if (slot) {
              n.simIcon = stormy ? "☔" : slot.icon;
              n.simIconT = 4.2;
              if (slot.act === "bar") n.needs.thirst = 0;
              if (slot.act === "stage") n.needs.hype = 0;
              if (slot.inspectSki && n.sayCd <= 0) {
                n.sayTxt = playerHull < 65
                  ? `"Your hull's chewed up (${Math.round(playerHull)}%)—hit Mateo in Bay 7!"`
                  : `"Clean Vice setup at the slip. Take it out past the mega-yachts."`;
                n.sayT = 4.4;
                n.sayCd = 22;
              }
            }
          } else {
            running = stormy;
            const spd = stormy ? 3.8 : 1.7;
            const [nx, nz] = world.clampWalk(n.x, n.z, n.x + (pdx / pd) * spd * dt, n.z + (pdz / pd) * spd * dt);
            if (Math.hypot(nx - n.x, nz - n.z) > 0.004) {
              n.x = nx; n.z = nz;
              n.yaw += angDiff(Math.atan2(pdx, pdz), n.yaw) * (1 - Math.exp(-7.5 * dt));
              n.speed = spd;
              moving = true;
            } else {
              n.targetPos = null;
              n.actTimer = 4;
            }
          }
        } else {
          n.actTimer -= dt;
          if (n.actTimer <= 0) {
            if (n.slotId) usedSlots.delete(n.slotId);
            // Sims-style need-weighted slot selection!
            const pool = MARINA_SLOTS.filter(s => !usedSlots.has(s.id) && (!stormy || s.shelter));
            const wantAct: ActivityType =
              stormy ? "bar"
              : n.needs.thirst > 72 ? "bar"
              : n.needs.hype > 72 ? "stage"
              : def.id === "mateo" ? "wrench"
              : "lookout";
            const preferred = pool.filter(s => s.act === wantAct);
            const pick =
              preferred.length ? preferred[Math.floor(Math.random() * preferred.length)]
              : pool.length ? pool[Math.floor(Math.random() * pool.length)]
              : MARINA_SLOTS[Math.floor(Math.random() * MARINA_SLOTS.length)];
            n.slotId = pick.id;
            usedSlots.add(pick.id);
            n.targetPos = [pick.x, pick.z];
            n.baseYaw = pick.yaw;
            n.actState = pick.act;
          }
        }
      }

      if (!moving) {
        n.speed = 0;
        const wantYaw = (close || isFollow || this.focusId === n.id || n.dramaT > 0)
          ? Math.atan2(dx, dz)
          : partner
            ? Math.atan2(partner.x - n.x, partner.z - n.z)
            : n.baseYaw + Math.sin(t * 0.55 + n.bob) * 0.16;
        n.yaw += angDiff(wantYaw, n.yaw) * (1 - Math.exp(-(close || partner ? 7 : 2.5) * dt));
      }

      n.group.position.set(n.x, 0, n.z);
      n.group.rotation.y = n.yaw;

      const talkingNow = this.focusId === n.id || (!!partner && n.sayT > 0);
      const lookY =
        d < 7.5 || this.focusId === n.id ? Math.atan2(dx, dz)
        : partner ? Math.atan2(partner.x - n.x, partner.z - n.z)
        : null;
      this.animateActor(n, dt, t, moving, running, talkingNow, lookY);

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
