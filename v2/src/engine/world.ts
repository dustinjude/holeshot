import * as THREE from "three";
import type { CourseId, TimeOfDay, WorldSpot } from "../types";
import { waveHeight } from "./waves";

export interface RampSpec {
  x: number;
  z: number;
  yaw: number;
  width: number;
  length: number;
  height: number;
}

export interface TrackSample {
  x: number;
  z: number;
  tx: number;
  tz: number;
  yaw: number;
  k: number; // signed curvature (rad/m, positive = turning right)
  w: number; // lane half-width (meters)
  s: number; // cumulative arc length
}

export interface RaceGate {
  x: number;
  z: number;
  rad: number;
  yaw: number;
  turnDir: "left" | "right" | "start";
  turnSharp: boolean;
  trackIdx: number;
  group: THREE.Group;
  ring: THREE.Mesh;
  skyBeam: THREE.Mesh;
}

export interface BayDrop {
  x: number;
  z: number;
  mesh: THREE.Group;
}

export interface SmashCrate {
  id: number;
  x: number;
  y: number;
  z: number;
  aerial: boolean;
  hit: boolean;
  mesh: THREE.Group;
}

export interface SeaMine {
  id: number;
  x: number;
  z: number;
  hit: boolean;
  mesh: THREE.Group;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function makeWoodTex(repX: number, repY: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#5b422e";
  x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const sh = Math.round((hash("w" + row) - 0.5) * 26);
    x.fillStyle = `rgb(${98 + sh},${71 + sh},${50 + sh})`;
    x.fillRect(0, y + 2, 256, 28);
    x.fillStyle = "rgba(20,12,6,0.16)";
    for (let g = 0; g < 5; g++) x.fillRect(0, y + 5 + g * 5, 256, 1);
    const jx = Math.floor(hash("wj" + row) * 180) + 32;
    x.fillStyle = "#26180f";
    x.fillRect(0, y, 256, 2);
    x.fillRect(jx, y, 2, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 4;
  return t;
}

function makeWoodBumpTex(repX: number, repY: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#c8c8c8";
  x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const shade = 188 + Math.round((hash("wb" + row) - 0.5) * 34);
    x.fillStyle = `rgb(${shade},${shade},${shade})`;
    x.fillRect(0, y + 3, 256, 26);
    x.fillStyle = "rgba(0,0,0,0.18)";
    for (let g = 0; g < 6; g++) x.fillRect(0, y + 4 + g * 4, 256, 1);
    const jx = Math.floor(hash("wj" + row) * 180) + 32;
    x.fillStyle = "#181818";
    x.fillRect(0, y, 256, 3);
    x.fillRect(jx, y, 3, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 4;
  return t;
}

function makeApronTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#48515c";
  x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 360; i++) {
    const gx = hash("ax" + i) * 512, gy = hash("ay" + i) * 256;
    x.fillStyle = i % 2 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
    x.fillRect(gx, gy, 4, 4);
  }
  x.strokeStyle = "rgba(255,209,92,0.72)";
  x.lineWidth = 4;
  x.strokeRect(24, 24, 140, 176);
  x.strokeRect(186, 24, 140, 176);
  x.strokeRect(348, 24, 140, 176);
  x.fillStyle = "#ff4fa3";
  for (let i = 0; i < 16; i++) x.fillRect(10 + i * 32, 224, 18, 12);
  x.fillStyle = "rgba(240,248,255,0.48)";
  x.font = "800 26px Inter, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("PIT 01", 94, 112);
  x.fillText("BAYFRONT", 256, 112);
  x.fillText("GARAGE", 418, 112);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeBannerTex(title: string, sub: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0b1220";
  x.fillRect(0, 0, 512, 128);
  x.fillStyle = accent;
  x.fillRect(0, 0, 512, 10);
  x.fillRect(0, 118, 512, 10);
  x.fillStyle = "#ffffff";
  x.font = "900 34px 'Archivo Black', Impact, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(title, 256, 52);
  x.fillStyle = "#35e2f5";
  x.font = "700 17px Inter, sans-serif";
  x.fillText(sub, 256, 92);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeCrateTex(gold: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = gold ? "#3b2608" : "#0b2236";
  x.fillRect(0, 0, 256, 256);

  // Diagonal hazard border stripes
  x.strokeStyle = gold ? "#ffd15c" : "#35e2f5";
  x.lineWidth = 18;
  x.strokeRect(10, 10, 236, 236);

  // Inner wood/carbon planks & X-bracing
  x.fillStyle = gold ? "#5a3b0f" : "#11324f";
  x.fillRect(28, 28, 200, 200);
  x.strokeStyle = gold ? "rgba(255, 224, 128, 0.85)" : "rgba(92, 238, 255, 0.82)";
  x.lineWidth = 12;
  x.beginPath();
  x.moveTo(32, 32); x.lineTo(224, 224);
  x.moveTo(224, 32); x.lineTo(32, 224);
  x.stroke();

  // Center neon emblem badge
  x.fillStyle = "#08121f";
  x.beginPath();
  x.arc(128, 128, 52, 0, Math.PI * 2);
  x.fill();
  x.lineWidth = 6;
  x.strokeStyle = gold ? "#ffd15c" : "#35e2f5";
  x.stroke();
  x.fillStyle = gold ? "#ffd15c" : "#ffffff";
  x.font = "900 54px 'Archivo Black', Impact, sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(gold ? "★" : "⚡", 128, 132);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class MiamiWorld {
  public readonly group = new THREE.Group();
  public readonly ramps: RampSpec[] = [
    { x: -48, z: 74, yaw: 0.25, width: 6.0, length: 12.5, height: 2.8 },
    { x: 56, z: 112, yaw: -0.42, width: 6.4, length: 13.0, height: 3.1 },
    { x: -18, z: 175, yaw: 0.12, width: 6.4, length: 13.5, height: 3.2 },
    { x: 96, z: 68, yaw: -0.78, width: 6.0, length: 12.0, height: 2.9 }
  ];
  public readonly raceGates: RaceGate[] = [];
  public trackPts: TrackSample[] = [];
  public trackLen = 0;
  public currentCourseId: CourseId = "classic";
  public readonly dropPoints: BayDrop[] = [];
  public readonly crates: SmashCrate[] = [];
  public readonly mines: SeaMine[] = [];
  public readonly bridgePylons: { x: number; z: number; r: number }[] = [];
  public readonly sandbarCenter = new THREE.Vector2(148, 128);
  public readonly sandbarRadius = 21;
  public readonly lanternCenter = new THREE.Vector2(86, 136);
  public readonly stiltsvilleCenter = new THREE.Vector2(-155, 165);
  public readonly lighthouseCenter = new THREE.Vector2(175, 255);
  public readonly slipPos = new THREE.Vector3(0, 0, 14.5);

  public readonly stiltCaches: { id: string; x: number; z: number; mesh: THREE.Group; found: boolean }[] = [];
  public readonly photoPasses: { id: string; x: number; z: number; mesh: THREE.Mesh; cd: number }[] = [];
  public readonly cruisingYachts: { group: THREE.Group; x: number; z: number; dir: number; speed: number; minX: number; maxX: number }[] = [];
  public readonly worldSpots: WorldSpot[] = [
    { id: "bar", title: "BUY ROUND", sub: "Vice Bar · $150 (+6 Bond)", x: -10.3, z: -2.5, rad: 3.6 },
    { id: "vip_lounge", title: "CHAMPAGNE TOAST", sub: "Velvet VIP · $350 (+12 Spark)", x: -11.6, z: 3.8, rad: 3.6 },
    { id: "stage", title: "HYPE CROWD", sub: "Sound Stage · +15 Rep", x: 9.6, z: -4.4, rad: 3.8 },
    { id: "bay7", title: "BAY 7 PATCH", sub: "Tool Chest · Repair Hull", x: -4.4, z: -7.6, rad: 3.4 },
    { id: "campfire", title: "CHILL BY FIRE", sub: "Sandbar · Clear Heat", x: 148, z: 128, rad: 4.5 },
    { id: "tiki_bar", title: "TIKI RUM TOAST", sub: "Sandbar Club · $180 (+10 Spark)", x: 154.5, z: 125.5, rad: 4.2 },
    { id: "jacuzzi", title: "VIP JACUZZI", sub: "The Lantern · $600 (+16 Spark)", x: 86.0, z: 132.2, rad: 4.6 },
    { id: "reef_dice", title: "HIGH-STAKES DICE", sub: "Stiltsville · Play Reef Dice", x: -155.0, z: 164.0, rad: 4.8 },
    { id: "overlook", title: "MOONLIT OVERLOOK", sub: "Lighthouse · +15 Spark & Trust", x: 175.0, z: 241.0, rad: 5.2 }
  ];
  public pulseStageBoost = 0;

  private eqBars: { mesh: THREE.Mesh; phase: number }[] = [];
  private palms: { crown: THREE.Group; phase: number }[] = [];
  private boats: { group: THREE.Group; x: number; z: number; baseRot: number; phase: number }[] = [];
  private torches: { flame: THREE.Mesh; phase: number }[] = [];
  private gulls: { group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh; cx: number; cz: number; rad: number; h: number; spd: number; ph: number }[] = [];
  private lighthouseBeam: THREE.Group | null = null;
  private embers: THREE.BufferAttribute | null = null;
  private emberPoints: THREE.Points | null = null;
  private nightLights: THREE.PointLight[] = [];
  private stageLight: THREE.PointLight | null = null;
  private skylineGlowMats: THREE.MeshBasicMaterial[] = [];
  private woodMats: THREE.MeshStandardMaterial[] = [];
  private towerStrobes: THREE.Mesh[] = [];
  private storyBeacon: THREE.Group | null = null;
  private storyBeaconHalo: THREE.Mesh | null = null;
  private storyBeaconDiamond: THREE.Mesh | null = null;
  private raceRibbon: THREE.Mesh | null = null;
  private raceRibbonPos: Float32Array | null = null;
  private raceRibbonTex: THREE.CanvasTexture | null = null;
  private laneGroup: THREE.Group | null = null;
  private dragStripGroup: THREE.Group | null = null;
  private crateGroup = new THREE.Group();
  private walkRing: THREE.Group | null = null;
  private walkRingOuter: THREE.Mesh | null = null;

  constructor(scene: THREE.Scene) {
    this.buildMarina();
    this.buildVelvetLounge();
    this.buildSkyline();
    this.buildSandbarIsland();
    this.buildTheLanternYacht();
    this.buildStiltsville();
    this.buildCapeFloridaLighthouse();
    this.buildCruisingMegaYachts();
    this.buildCausewayBridge();
    this.buildRamps();
    this.setCourse("classic");
    this.buildRaceRibbon();
    this.buildStoryBeacon();
    this.buildDragStrip();
    this.buildWalkRing();
    this.group.add(this.crateGroup);
    this.buildMidnightDrops();
    this.buildBoats();
    this.buildSeagulls();
    this.buildEmbers();
    scene.add(this.group);
  }

  private cast<T extends THREE.Object3D>(obj: T): T {
    obj.traverse(m => {
      if (m instanceof THREE.Mesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return obj;
  }

  private buildMarina() {
    const woodMat = (rx: number, ry: number) => {
      const m = new THREE.MeshStandardMaterial({
        map: makeWoodTex(rx, ry),
        bumpMap: makeWoodBumpTex(rx, ry),
        bumpScale: 0.036,
        roughness: 0.56,
        metalness: 0.06
      });
      this.woodMats.push(m);
      return m;
    };

    // 4 Connected Walkable Pier Decks
    const deck = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.44, 21.6), woodMat(4, 7));
    deck.position.set(0, -0.22, 1.0);
    deck.receiveShadow = true;
    this.group.add(deck);

    const westDeck = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.44, 16.4), woodMat(2.5, 5));
    westDeck.position.set(-10.8, -0.22, -1.6);
    westDeck.receiveShadow = true;
    this.group.add(westDeck);

    const eastDeck = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.44, 13.0), woodMat(2.2, 4));
    eastDeck.position.set(10.2, -0.22, -3.2);
    eastDeck.receiveShadow = true;
    this.group.add(eastDeck);

    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(31.0, 0.46, 12.6),
      new THREE.MeshStandardMaterial({ map: makeApronTex(), roughness: 0.72, metalness: 0.06 })
    );
    apron.position.set(0, -0.23, -15.6);
    apron.receiveShadow = true;
    this.group.add(apron);

    // Shoreline Seawall & Sand Beach behind the Apron
    const shore = new THREE.Mesh(
      new THREE.BoxGeometry(320, 2.6, 56),
      new THREE.MeshStandardMaterial({ color: "#cbb08a", roughness: 0.92 })
    );
    shore.position.set(0, -1.35, -49);
    shore.receiveShadow = true;
    this.group.add(shore);

    // Floating Launch Ramp & Finger Slip
    const rampMat = new THREE.MeshStandardMaterial({ color: "#4e5966", roughness: 0.52, metalness: 0.14 });
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 3.6), rampMat);
    ramp.position.set(0, -0.5, 13.0);
    ramp.rotation.x = 0.34;
    ramp.receiveShadow = true;
    this.group.add(ramp);

    const fpMat = new THREE.MeshStandardMaterial({ color: "#7f8c9a", roughness: 0.48, metalness: 0.2 });
    for (const fx of [-4.6, 4.6]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 6.4), fpMat);
      f.position.set(fx, -0.78, 14.2);
      this.group.add(this.cast(f));
    }

    // Perimeter Pilings + Warm Lanterns
    const timberM = new THREE.MeshStandardMaterial({ color: "#3d2c1e", roughness: 0.78 });
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffd178 });
    const pileGeo = new THREE.CylinderGeometry(0.21, 0.24, 2.6, 10);
    const coords = [
      [-14.9, -8.0], [-14.9, -2.0], [-14.9, 4.0], [-14.9, 6.6], [-10.8, 6.6],
      [-7.0, 11.4], [7.0, 11.4], [7.0, 6.6], [13.8, 3.2], [13.8, -2.5], [13.8, -8.2]
    ];
    coords.forEach(([px, pz], idx) => {
      const p = new THREE.Mesh(pileGeo, timberM);
      p.position.set(px, -0.25, pz);
      this.group.add(this.cast(p));
      if (idx % 2 === 0) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 8), lampM);
        b.position.set(px, 0.96, pz);
        this.group.add(b);
      }
    });

    // Overhead Catenary Festoon String Lights
    const postM = new THREE.MeshStandardMaterial({ color: "#222934", roughness: 0.38, metalness: 0.72 });
    const wireM = new THREE.MeshBasicMaterial({ color: 0x12161e });
    const bulbGeo = new THREE.SphereGeometry(0.08, 6, 5);
    for (const sz of [-3.5, 4.0]) {
      for (const sx of [-6.8, 6.8]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8), postM);
        pole.position.set(sx, 2.6, sz);
        this.group.add(this.cast(pole));
      }
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const bx = -6.8 + u * 13.6;
        const by = 5.15 - Math.sin(u * Math.PI) * 0.62;
        pts.push(new THREE.Vector3(bx, by, sz));
        if (i > 0 && i < 10) {
          const bulb = new THREE.Mesh(bulbGeo, lampM);
          bulb.position.set(bx, by - 0.1, sz);
          this.group.add(bulb);
        }
      }
      this.group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.02, 4, false), wireM));
    }

    // Paddock Entrance Gantry with Glowing Vice Sign
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, -9.4);
    const chromeM = new THREE.MeshStandardMaterial({ color: "#c9d4de", roughness: 0.26, metalness: 0.82 });
    for (const gx of [-4.8, 4.8]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.4, 10), chromeM);
      leg.position.set(gx, 2.2, 0);
      gantry.add(leg);
    }
    const gSign = new THREE.Mesh(
      new THREE.BoxGeometry(10.0, 1.25, 0.26),
      new THREE.MeshStandardMaterial({
        map: makeBannerTex("MIAMI BAYFRONT", "PRO CIRCUIT · OPEN WATER MARINA", "#ff4fa3"),
        roughness: 0.35,
        metalness: 0.12,
        emissive: new THREE.Color("#2a1228"),
        emissiveIntensity: 0.6
      })
    );
    gSign.position.set(0, 4.0, 0);
    gantry.add(gSign);
    this.group.add(this.cast(gantry));

    // Paddock Canopies & Wrench Bay
    const tentColors = ["#ff4fa3", "#2296e8"];
    [-4.3, 4.3].forEach((tx, idx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, -7.0);
      const rM = new THREE.MeshStandardMaterial({ color: tentColors[idx], roughness: 0.7 });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 0.95, 4), rM);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 3.15;
      tg.add(roof);
      for (const lx of [-1.8, 1.8]) {
        for (const lz of [-1.8, 1.8]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 6), chromeM);
          leg.position.set(lx, 1.3, lz);
          tg.add(leg);
        }
      }
      this.group.add(this.cast(tg));
    });

    // Red Mechanic Tool Chest & Fuel Jugs
    const redM = new THREE.MeshStandardMaterial({ color: "#d63228", roughness: 0.32, metalness: 0.52 });
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.58), redM);
    chest.position.set(-4.6, 0.5, -7.8);
    this.group.add(this.cast(chest));

    // West Neon Waterfront Bar & Lounge (Art-Deco Backlit Bottles + Slatted Cedar Pergola)
    const bar = new THREE.Group();
    bar.position.set(-12.4, 0, -2.5);
    const barWood = new THREE.MeshStandardMaterial({ color: "#543824", roughness: 0.62 });
    const barTop = new THREE.MeshStandardMaterial({ color: "#8c613e", roughness: 0.24, metalness: 0.14 });
    const neonPink = new THREE.MeshBasicMaterial({ color: 0xff4fa3 });
    const neonCyan = new THREE.MeshBasicMaterial({ color: 0x35e2f5 });

    const bBase = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.08, 5.4), barWood);
    bBase.position.y = 0.54;
    bar.add(bBase);
    const bCounter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 5.8), barTop);
    bCounter.position.set(0.2, 1.12, 0);
    bar.add(bCounter);

    // Backlit Art-Deco Liquor Wall + Glowing Glass Bottles
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.2, 4.8),
      new THREE.MeshStandardMaterial({ color: "#1c2638", roughness: 0.32, metalness: 0.4 })
    );
    backWall.position.set(-0.92, 1.85, 0);
    bar.add(backWall);
    const glowPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.15, 4.3),
      new THREE.MeshBasicMaterial({ color: 0x26b9d4 })
    );
    glowPanel.position.set(-0.80, 1.95, 0);
    bar.add(glowPanel);
    const bottleCols = [0x35e2f5, 0xff4fa3, 0xffc857, 0x3be38e, 0xd8a8ff, 0xff8040];
    const bottleGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.28, 8);
    for (let row = 0; row < 2; row++) {
      const sy = 1.55 + row * 0.44;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 4.2), barTop);
      shelf.position.set(-0.68, sy, 0);
      bar.add(shelf);
      for (let b = 0; b < 7; b++) {
        const bm = new THREE.MeshStandardMaterial({
          color: bottleCols[(b + row * 3) % bottleCols.length],
          roughness: 0.12,
          metalness: 0.18,
          emissive: new THREE.Color(bottleCols[(b + row * 3) % bottleCols.length]),
          emissiveIntensity: 0.35
        });
        const bottle = new THREE.Mesh(bottleGeo, bm);
        bottle.position.set(-0.66, sy + 0.16, -1.75 + b * 0.58);
        bar.add(bottle);
      }
    }

    for (const px of [-1.05, 1.05]) {
      for (const pz of [-2.55, 2.55]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.2, 8), barWood);
        p.position.set(px, 1.6, pz);
        bar.add(p);
      }
    }
    const bRoof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 6.2), new THREE.MeshStandardMaterial({ color: "#2c2420", roughness: 0.8 }));
    bRoof.position.set(0.15, 3.2, 0);
    bRoof.rotation.z = -0.07;
    bar.add(bRoof);
    // Slatted Cedar Pergola Overhang Beams
    for (let s = 0; s < 6; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.14), barWood);
      slat.position.set(1.65, 3.04, -2.5 + s * 1.0);
      bar.add(slat);
    }
    const bNeon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 5.4), neonPink);
    bNeon.position.set(1.68, 2.98, 0);
    bar.add(bNeon);
    const bStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 5.2), neonCyan);
    bStrip.position.set(1.0, 0.12, 0);
    bar.add(bStrip);
    for (const sz of [-1.6, 0, 1.6]) {
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.72, 8), postM);
      sl.position.set(1.6, 0.36, sz);
      bar.add(sl);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 12), barTop);
      st.position.set(1.6, 0.74, sz);
      bar.add(st);
    }
    this.group.add(this.cast(bar));

    // South Beach VIP Lounge Daybed Cabanas (White Linen + Turquoise/Pink Cushions)
    const linenM = new THREE.MeshStandardMaterial({ color: "#f3f6fa", roughness: 0.78 });
    const cabanaSpecs: [number, number, number, string][] = [
      [-12.4, 4.3, Math.PI / 2, "#35e2f5"],
      [12.0, 1.2, -Math.PI / 2, "#ff4fa3"]
    ];
    for (const [cx, cz, ry, accentCol] of cabanaSpecs) {
      const cab = new THREE.Group();
      cab.position.set(cx, 0, cz);
      cab.rotation.y = ry;
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.5), linenM);
      bed.position.y = 0.24;
      cab.add(bed);
      const accentM = new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.65 });
      for (const px of [-0.55, 0.55]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.32), accentM);
        pil.position.set(px, 0.56, -0.5);
        pil.rotation.x = 0.25;
        cab.add(pil);
      }
      for (const lx of [-1.02, 1.02]) {
        for (const lz of [-0.72, 0.72]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.25, 6), chromeM);
          leg.position.set(lx, 1.12, lz);
          cab.add(leg);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.08, 1.65), linenM);
      canopy.position.y = 2.26;
      cab.add(canopy);
      this.group.add(this.cast(cab));
    }

    // Chrome Dock Mooring Cleats + Coiled Manila Rope Rings along Pier Edges
    const ropeM = new THREE.MeshStandardMaterial({ color: "#c2a67c", roughness: 0.92 });
    for (const [mx, mz] of [[-6.35, 8.8], [6.35, 8.8], [-6.35, 2.8], [6.35, 2.8], [-14.1, -0.4], [13.1, -0.4]]) {
      const cleat = new THREE.Group();
      cleat.position.set(mx, 0.02, mz);
      const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.36), chromeM);
      cBase.position.y = 0.03;
      const cHorn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.54), chromeM);
      cHorn.position.y = 0.11;
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 7, 14), ropeM);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(mx > 0 ? -0.34 : 0.34, 0.045, 0.18);
      cleat.add(cBase, cHorn, coil);
      this.group.add(this.cast(cleat));
    }

    // Flickering Tiki Torches along the Bar Edge
    for (const [tx, tz, ph] of [[-14.3, -6.8, 0], [-14.3, 1.8, 2.1], [-14.3, 5.8, 4.2]]) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.1, 6), timberM);
      pole.position.y = 1.05;
      tg.add(pole);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 7), new THREE.MeshBasicMaterial({ color: 0xffb84d }));
      flame.position.y = 2.3;
      tg.add(flame);
      this.torches.push({ flame, phase: ph });
      this.group.add(tg);
    }

    // East Sound Stage with 7 Audio-Reactive LED Equalizer Bars
    const stage = new THREE.Group();
    stage.position.set(11.6, 0, -5.6);
    const cabM = new THREE.MeshStandardMaterial({ color: "#141a24", roughness: 0.52, metalness: 0.3 });
    const sub = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 1.2), cabM);
    sub.position.y = 0.52;
    stage.add(sub);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 0.96), cabM);
    top.position.y = 1.45;
    stage.add(top);
    const eqColors = [0x35e2f5, 0x5ce8ff, 0xff4fa3, 0xffd15c, 0xff4fa3, 0x5ce8ff, 0x35e2f5];
    for (let i = 0; i < 7; i++) {
      const barM = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.32, 0.09),
        new THREE.MeshBasicMaterial({ color: eqColors[i] })
      );
      barM.position.set(-0.56, 1.82, (i - 3) * 0.13);
      stage.add(barM);
      this.eqBars.push({ mesh: barM, phase: i * 0.95 });
    }
    this.group.add(this.cast(stage));

    // Warm & Neon Night Point Lights (modulated by TimeOfDay)
    const addNL = (col: number, x: number, y: number, z: number, dist: number): THREE.PointLight => {
      const pl = new THREE.PointLight(col, 0, dist, 1.6);
      pl.position.set(x, y, z);
      this.group.add(pl);
      this.nightLights.push(pl);
      return pl;
    };
    addNL(0xff52a8, -10.5, 3.0, -2.5, 22);
    addNL(0xffc268, -2.5, 3.8, -1.5, 24);
    addNL(0xffc268, 3.5, 3.8, 3.5, 24);
    this.stageLight = addNL(0x35e2f5, 10.2, 3.2, -5.2, 20);
    addNL(0x52c8ff, 0.0, 3.5, -14.8, 22);

    // Coastal Palm Trees Framing the Marina
    for (let i = 0; i < 10; i++) {
      const px = -34 + i * 7.6 + (hash("px" + i) - 0.5) * 2.0;
      const pz = -25.5 - hash("pz" + i) * 7.5;
      const palm = this.makePalm(i + 1, 0.95 + hash("ps" + i) * 0.35);
      palm.position.set(px, -0.2, pz);
      this.group.add(palm);
    }
  }

  private makePalm(seed: number, scale: number): THREE.Group {
    const g = new THREE.Group();
    const trunkM = new THREE.MeshStandardMaterial({ color: "#5e4532", roughness: 0.88 });
    const leafM = new THREE.MeshStandardMaterial({ color: "#2d6d3f", roughness: 0.72 });
    const lean = (hash("pl" + seed) - 0.5) * 0.35;
    let cx = 0, cy = 0;
    const segH = 1.25 * scale;
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry((0.21 - i * 0.024) * scale, (0.24 - i * 0.026) * scale, segH * 1.08, 7),
        trunkM
      );
      const ang = lean * (i + 1) * 0.38;
      seg.position.set(cx + Math.sin(ang) * segH * 0.5, cy + Math.cos(ang) * segH * 0.5, 0);
      seg.rotation.z = -ang;
      g.add(seg);
      cx += Math.sin(ang) * segH;
      cy += Math.cos(ang) * segH;
    }
    const crown = new THREE.Group();
    crown.position.set(cx, cy, 0);
    const frondGeo = new THREE.BoxGeometry(0.45 * scale, 0.05 * scale, 2.6 * scale);
    for (let f = 0; f < 7; f++) {
      const fg = new THREE.Group();
      fg.rotation.y = (f / 7) * Math.PI * 2 + hash("pf" + seed + f) * 0.3;
      const inner = new THREE.Mesh(frondGeo, leafM);
      inner.position.set(0, 0.14 * scale, 1.2 * scale);
      inner.rotation.x = 0.32 + (f % 2) * 0.14;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26 * scale, 1.2 * scale, 4), leafM);
      tip.position.set(0, -0.26 * scale, 2.75 * scale);
      tip.rotation.x = Math.PI * 0.66;
      fg.add(inner, tip);
      crown.add(fg);
    }
    g.add(crown);
    this.palms.push({ crown, phase: seed * 1.7 });
    return this.cast(g);
  }

  private makeWindowTex(seed: number, accentHex: string): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#162336";
    x.fillRect(0, 0, 128, 256);
    // Subtle vertical glass mullion lines
    x.fillStyle = "rgba(255,255,255,0.04)";
    for (let col = 0; col < 8; col++) x.fillRect(col * 16, 0, 2, 256);
    // Scattered crisp glowing apartment/office windows
    for (let row = 1; row < 28; row++) {
      for (let col = 0; col < 7; col++) {
        const h = hash(`win${seed}:${row}:${col}`);
        if (h > 0.62) {
          x.fillStyle = h > 0.92 ? accentHex : h > 0.78 ? "#ffe6ad" : "#c8ebff";
          x.globalAlpha = 0.45 + (h - 0.62) * 1.4;
          x.fillRect(8 + col * 16, row * 9, 10, 4);
        }
      }
    }
    x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  private buildSkyline() {
    // Distant Miami Brickell & Art Deco Glass Skyline along Northern Horizon
    const neonCols = ["#35e2f5", "#ff4fa3", "#ffd15c", "#9872ff"];
    const spireM = new THREE.MeshStandardMaterial({ color: "#b6c2d0", roughness: 0.35, metalness: 0.8 });
    const strobeGeo = new THREE.SphereGeometry(0.45, 7, 6);
    for (let i = 0; i < 24; i++) {
      const bx = -240 + i * 21 + (hash("sbx" + i) - 0.5) * 8;
      const bz = -185 - hash("sbz" + i) * 85;
      const bw = 9 + hash("sbw" + i) * 9;
      const bd = 9 + hash("sbd" + i) * 8;
      const bh = 28 + hash("sbh" + i) * 68;
      const winTex = this.makeWindowTex(i, neonCols[i % neonCols.length]);
      const mat = new THREE.MeshStandardMaterial({
        map: winTex,
        emissiveMap: winTex,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0.62,
        roughness: 0.18,
        metalness: 0.68
      });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
      tower.position.set(bx, bh * 0.5 - 2.0, bz);
      this.group.add(tower);

      // Thin architectural neon roofline crown
      const glowM = new THREE.MeshBasicMaterial({ color: neonCols[i % neonCols.length] });
      this.skylineGlowMats.push(glowM);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.35, 0.55, bd + 0.35), glowM);
      crown.position.set(bx, bh - 2.0, bz);
      this.group.add(crown);

      // Blinking Red Rooftop Aviation Warning Strobe on Tall Brickell Towers
      if (bh > 58) {
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 8, 6), spireM);
        spire.position.set(bx, bh + 2.0, bz);
        this.group.add(spire);
        const strobe = new THREE.Mesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0xff2c44 }));
        strobe.position.set(bx, bh + 6.2, bz);
        this.group.add(strobe);
        this.towerStrobes.push(strobe);
      }
    }
  }

  private buildVelvetLounge() {
    // Alluring Velvet VIP Champagne Lounge on Bayfront Marina's southwest waterfront deck
    const vg = new THREE.Group();
    vg.position.set(-11.8, 0, 3.8);

    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.05, 3.8),
      new THREE.MeshStandardMaterial({ color: "#3b102c", roughness: 0.92 })
    );
    rug.position.y = 0.03;
    vg.add(rug);

    // Neon magenta perimeter glow strip
    const neonM = new THREE.MeshBasicMaterial({ color: 0xff4fa3 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, 0.08), neonM);
    strip.position.set(0, 0.06, 1.9);
    vg.add(strip);

    // Plush cream-and-velvet U-lounge sofa
    const sofaM = new THREE.MeshStandardMaterial({ color: "#f2dce8", roughness: 0.72 });
    const baseM = new THREE.MeshStandardMaterial({ color: "#1c1324", roughness: 0.45, metalness: 0.25 });
    const seat1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.44, 0.9), sofaM);
    seat1.position.set(0, 0.24, -1.25);
    const back1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 0.24), sofaM);
    back1.position.set(0, 0.62, -1.6);
    const seat2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.44, 2.3), sofaM);
    seat2.position.set(-1.35, 0.24, 0.15);
    vg.add(this.cast(seat1), this.cast(back1), this.cast(seat2));

    // Glowing onyx cocktail table + silver champagne bucket
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.55, 0.48, 16), baseM);
    tbl.position.set(0.25, 0.24, 0.2);
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.12, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: "#e6edf5", roughness: 0.18, metalness: 0.9 })
    );
    bucket.position.set(0.25, 0.6, 0.2);
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.06, 0.34, 8),
      new THREE.MeshStandardMaterial({ color: "#1c4d2e", roughness: 0.2, metalness: 0.25 })
    );
    bottle.position.set(0.29, 0.72, 0.18);
    bottle.rotation.z = -0.25;
    vg.add(this.cast(tbl), bucket, bottle);

    // Gold velvet rope stanchions
    const goldM = new THREE.MeshStandardMaterial({ color: "#ffd15c", roughness: 0.22, metalness: 0.88 });
    for (const [sx, sz] of [[2.1, -1.5], [2.1, 1.5]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 8), goldM);
      post.position.set(sx, 0.48, sz);
      vg.add(post);
    }

    // Floating illuminated VELVET VIP sign
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.58, 0.1),
      new THREE.MeshStandardMaterial({
        map: makeBannerTex("VELVET VIP", "CHAMPAGNE LOUNGE · BAYFRONT", "#ff4fa3"),
        roughness: 0.35,
        emissive: new THREE.Color("#451030"),
        emissiveIntensity: 0.85
      })
    );
    sign.position.set(-1.95, 1.65, -0.4);
    sign.rotation.y = Math.PI / 2;
    vg.add(sign);

    const vipLight = new THREE.PointLight(0xff5ca8, 0, 14, 1.6);
    vipLight.position.set(0.2, 2.2, 0.2);
    vg.add(vipLight);
    this.nightLights.push(vipLight);

    this.group.add(vg);
  }

  private buildSandbarIsland() {
    // Walkable Offshore Sandbar Party Island & Tiki Rum Club at (148, 128)
    const sg = new THREE.Group();
    sg.position.set(this.sandbarCenter.x, 0, this.sandbarCenter.y);

    const mound = new THREE.Mesh(
      new THREE.CylinderGeometry(16.8, 27, 2.2, 28),
      new THREE.MeshStandardMaterial({ color: "#ebd3a7", roughness: 0.92 })
    );
    mound.position.y = -1.08;
    mound.receiveShadow = true;
    sg.add(mound);

    // Palms + Beach Umbrellas + Glowing Campfire
    for (const [ox, oz, s] of [[-5, -4, 0.95], [6, -6, 1.1], [2, 6, 0.85], [-8, 6, 0.9]]) {
      const p = this.makePalm(50 + ox, s);
      p.position.set(ox, -0.1, oz);
      sg.add(p);
    }
    const poleM = new THREE.MeshStandardMaterial({ color: "#d4dce4", roughness: 0.3, metalness: 0.7 });
    for (const [ux, uz, col] of [[-6, 4, "#ff4fa3"], [7, 2, "#35e2f5"], [-2, 8, "#ffd15c"]] as [number, number, string][]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8), poleM);
      pole.position.set(ux, 1.3, uz);
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.55, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.75 }));
      top.position.set(ux, 2.55, uz);
      sg.add(this.cast(pole), this.cast(top));
    }

    // Thatched Tiki Rum Bar at local (+6.5, -2.5)
    const bambooM = new THREE.MeshStandardMaterial({ color: "#9c7244", roughness: 0.85 });
    const thatchM = new THREE.MeshStandardMaterial({ color: "#c49a52", roughness: 0.95 });
    const tikiG = new THREE.Group();
    tikiG.position.set(6.5, 0, -2.5);
    const barCnt = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.12, 1.25), bambooM);
    barCnt.position.y = 0.56;
    tikiG.add(this.cast(barCnt));
    for (const px of [-1.6, 1.6]) {
      for (const pz of [-0.5, 0.5]) {
        const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.8, 7), bambooM);
        bp.position.set(px, 1.4, pz);
        tikiG.add(bp);
      }
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.2, 6), thatchM);
    roof.position.y = 3.2;
    tikiG.add(this.cast(roof));
    const tikiSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.52, 0.1),
      new THREE.MeshStandardMaterial({
        map: makeBannerTex("TIKI RUM CLUB", "SANDBAR AFTERPARTY", "#ff863b"),
        roughness: 0.35,
        emissive: new THREE.Color("#4a2208"),
        emissiveIntensity: 0.8
      })
    );
    tikiSign.position.set(0, 2.55, 0.7);
    tikiG.add(tikiSign);
    sg.add(tikiG);

    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.0, 7), new THREE.MeshBasicMaterial({ color: 0xff9b38 }));
    fire.position.set(0, 0.48, 0);
    sg.add(fire);
    this.torches.push({ flame: fire, phase: 1.4 });
    const fireL = new THREE.PointLight(0xff9c42, 0, 30, 1.5);
    fireL.position.set(0, 2.4, 0);
    sg.add(fireL);
    this.nightLights.push(fireL);

    // Iconic glowing Sandbar Party beach arch facing the marina
    const archM = new THREE.MeshStandardMaterial({ color: "#6b472b", roughness: 0.78 });
    for (const ax of [-3.4, 3.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.4, 8), archM);
      post.position.set(ax, 2.1, -9.5);
      sg.add(this.cast(post));
    }
    const archSign = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 1.15, 0.24),
      new THREE.MeshStandardMaterial({
        map: makeBannerTex("SANDBAR BEACH CLUB", "TIKI BAR · SUNSET BONFIRE", "#35e2f5"),
        roughness: 0.35,
        emissive: new THREE.Color("#103242"),
        emissiveIntensity: 0.7
      })
    );
    archSign.position.set(0, 4.1, -9.5);
    archSign.rotation.y = Math.PI;
    sg.add(this.cast(archSign));

    this.group.add(sg);
  }

  private buildTheLanternYacht() {
    // Walkable 38m Luxury Charter Mega-Yacht ("THE LANTERN") moored off Star Island at (86, 136)!
    // Marlo's home deck — steaming Jacuzzi, backlit onyx bar, underwater cyan glow, teak boarding tender!
    const yg = new THREE.Group();
    yg.position.set(this.lanternCenter.x, 0, this.lanternCenter.y);

    const hullM = new THREE.MeshStandardMaterial({ color: "#f6f9fc", roughness: 0.2, metalness: 0.18 });
    const teakM = new THREE.MeshStandardMaterial({ map: makeWoodTex(4, 6), roughness: 0.62, metalness: 0.08 });
    const glassM = new THREE.MeshStandardMaterial({ color: "#0b1a2e", roughness: 0.12, metalness: 0.88 });
    const goldM = new THREE.MeshStandardMaterial({ color: "#ffd15c", roughness: 0.22, metalness: 0.86 });
    const pinkNeon = new THREE.MeshBasicMaterial({ color: 0xff4fa3 });
    const cyanNeon = new THREE.MeshBasicMaterial({ color: 0x35e2f5 });

    // Wide walkable aft teak sun-deck & floating tender swim platform at y = 0
    const swimDeck = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.42, 22.0), teakM);
    swimDeck.position.set(0, -0.21, 0);
    swimDeck.receiveShadow = true;
    yg.add(swimDeck);

    // Gleaming white hull skirt & underwater cyan LED glow
    const hull = new THREE.Mesh(new THREE.BoxGeometry(16.6, 1.9, 23.0), hullM);
    hull.position.set(0, -1.15, 0);
    yg.add(hull);
    const ledRing = new THREE.Mesh(new THREE.BoxGeometry(17.1, 0.18, 23.6), cyanNeon);
    ledRing.position.set(0, -0.35, 0);
    yg.add(ledRing);

    // Forward luxury yacht cabin & smoked-glass bridge rising on north end (local z = -10..-18)
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.2, 11.5), hullM);
    cabin.position.set(0, 2.0, -12.5);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.8, 7.6), glassM);
    bridge.position.set(0, 5.2, -13.2);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(6.8, 12.0, 4), hullM);
    bow.rotation.set(-Math.PI / 2, Math.PI / 4, 0);
    bow.position.set(0, 0.8, -23.5);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.24, 8, 20, Math.PI), hullM);
    arch.position.set(0, 6.4, -12.0);
    yg.add(this.cast(cabin), this.cast(bridge), this.cast(bow), arch);

    // Illuminated Steaming Aft-Deck Jacuzzi at local (0, 0, -3.8) -> world (86, 132.2)
    const tubRim = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.6, 0.82, 22), hullM);
    tubRim.position.set(0, 0.41, -3.8);
    const tubWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.12, 2.12, 0.12, 20),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff })
    );
    tubWater.position.set(0, 0.78, -3.8);
    yg.add(this.cast(tubRim), tubWater);

    // Backlit Onyx Champagne Bar on starboard + white leather sun-loungers on port
    const onyxBar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.08, 4.8), glassM);
    onyxBar.position.set(5.4, 0.54, 1.5);
    const barTrim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 4.86), pinkNeon);
    barTrim.position.set(5.4, 1.08, 1.5);
    yg.add(this.cast(onyxBar), barTrim);

    const cushionM = new THREE.MeshStandardMaterial({ color: "#fdf7f2", roughness: 0.72 });
    for (const lz of [-1.2, 2.4, 5.8]) {
      const lounger = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 1.25), cushionM);
      lounger.position.set(-5.2, 0.22, lz);
      yg.add(this.cast(lounger));
    }

    // Illuminated Boarding Arch facing Bayfront Marina
    for (const ax of [-4.2, 4.2]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.6, 8), goldM);
      p.position.set(ax, 2.3, 9.8);
      yg.add(p);
    }
    const ySign = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 1.25, 0.24),
      new THREE.MeshStandardMaterial({
        map: makeBannerTex("THE LANTERN", "STAR ISLAND · PRIVATE YACHT CLUB", "#ff5c8a"),
        roughness: 0.3,
        emissive: new THREE.Color("#4a1228"),
        emissiveIntensity: 0.85
      })
    );
    ySign.position.set(0, 4.3, 9.8);
    yg.add(this.cast(ySign));

    const yLight = new THREE.PointLight(0xff6ba8, 0, 34, 1.4);
    yLight.position.set(0, 3.8, -1.5);
    yg.add(yLight);
    this.nightLights.push(yLight);

    this.group.add(yg);
  }

  private buildCausewayBridge() {
    // Venetian Causeway Bridge spanning z = 225 (weave under pylons to break Marine Patrol!)
    const bg = new THREE.Group();
    const concM = new THREE.MeshStandardMaterial({ color: "#9aa3ad", roughness: 0.82 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(440, 2.4, 14), concM);
    deck.position.set(0, 11.5, 225);
    bg.add(deck);

    const railLightM = new THREE.MeshBasicMaterial({ color: 0xffd178 });
    for (let x = -190; x <= 190; x += 38) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 12.5), concM);
      pylon.position.set(x, 4.0, 225);
      bg.add(pylon);
      this.bridgePylons.push({ x, z: 225, r: 5.5 });

      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), railLightM);
      lamp.position.set(x, 14.2, 219);
      bg.add(lamp);
    }
    this.group.add(bg);
  }

  private buildRamps() {
    const woodM = new THREE.MeshStandardMaterial({ color: "#785134", roughness: 0.72 });
    const neonM = new THREE.MeshBasicMaterial({ color: 0x35e2f5 });
    for (const r of this.ramps) {
      const rg = new THREE.Group();
      rg.position.set(r.x, -1.1, r.z);
      rg.rotation.y = r.yaw;
      const slope = Math.atan2(r.height, r.length);
      const len = Math.hypot(r.length, r.height);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(r.width, 0.35, len), woodM);
      deck.position.set(0, r.height * 0.5, 0);
      deck.rotation.x = -slope;
      rg.add(deck);
      for (const sx of [-r.width * 0.48, r.width * 0.48]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, len), neonM);
        rail.position.set(sx, r.height * 0.5 + 0.24, 0);
        rail.rotation.x = -slope;
        rg.add(rail);
      }
      this.group.add(this.cast(rg));
    }
  }

  private makeArchTex(kind: "start" | "right" | "left"): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const x = c.getContext("2d")!;
    if (kind === "start") {
      const sq = 32;
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 16; col++) {
          x.fillStyle = (r + col) % 2 === 0 ? "#ffffff" : "#0b111c";
          x.fillRect(col * sq, r * sq, sq, sq);
        }
      }
      x.fillStyle = "rgba(8, 14, 24, 0.82)";
      x.fillRect(126, 26, 260, 76);
      x.fillStyle = "#42e88b";
      x.font = "900 44px Inter, sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("START / FINISH", 256, 64);
    } else if (kind === "right") {
      x.fillStyle = "#ff243d";
      x.fillRect(0, 0, 512, 128);
      x.fillStyle = "#ffffff";
      for (let i = 0; i < 6; i++) {
        const bx = 34 + i * 82;
        x.beginPath();
        x.moveTo(bx, 22);
        x.lineTo(bx + 36, 22);
        x.lineTo(bx + 62, 64);
        x.lineTo(bx + 36, 106);
        x.lineTo(bx, 106);
        x.lineTo(bx + 26, 64);
        x.closePath();
        x.fill();
      }
    } else {
      x.fillStyle = "#ffd626";
      x.fillRect(0, 0, 512, 128);
      x.fillStyle = "#0b111c";
      for (let i = 0; i < 6; i++) {
        const bx = 34 + i * 82;
        x.beginPath();
        x.moveTo(bx + 62, 22);
        x.lineTo(bx + 26, 22);
        x.lineTo(bx, 64);
        x.lineTo(bx + 26, 106);
        x.lineTo(bx + 62, 106);
        x.lineTo(bx + 36, 64);
        x.closePath();
        x.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }

  public getStartGridPos(): { x: number; z: number; yaw: number; trackIdx: number } {
    const N = this.trackPts.length;
    if (!N) return { x: 0, z: 36, yaw: 0, trackIdx: 0 };
    // Start 9 spline samples (~26m) before Gate 0, dead center of the lane facing straight at Start/Finish!
    const g0Idx = this.raceGates[0]?.trackIdx ?? 0;
    const idx = (g0Idx - 9 + N) % N;
    const p = this.trackPts[idx];
    return { x: p.x, z: p.z, yaw: p.yaw, trackIdx: idx };
  }

  public findTrackIdx(x: number, z: number, hintIdx = -1): number {
    const pts = this.trackPts;
    const N = pts.length;
    if (!N) return 0;
    let best = 0;
    let bd = Infinity;
    if (hintIdx >= 0 && hintIdx < N) {
      for (let k = -8; k <= 26; k++) {
        const j = (hintIdx + k + N) % N;
        const p = pts[j];
        const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
        if (d < bd) { bd = d; best = j; }
      }
      if (bd < 48 * 48) return best;
    }
    // Global fallback if far from hint
    bd = Infinity;
    for (let i = 0; i < N; i++) {
      const p = pts[i];
      const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  public setCourse(courseId: CourseId) {
    if (this.currentCourseId === courseId && this.raceGates.length > 0 && this.trackPts.length > 0) return;
    this.currentCourseId = courseId;
    for (const old of this.raceGates) {
      this.group.remove(old.group);
    }
    this.raceGates.length = 0;
    if (this.laneGroup) {
      this.group.remove(this.laneGroup);
      this.laneGroup = null;
    }

    // 3 Distinct Non-Intersecting Closed-Loop Biscayne Bay Pro Tour Circuits (clean water clearance around Marina, Lantern, Sandbar & Stiltsville!)
    const COURSE_PTS: Record<CourseId, [number, number][]> = {
      classic: [
        [0, 74],       // Gate 0: Start/Finish Checkered Arch straight off Marina
        [-12, 148],    // Gate 1: Full-boost north straight into Turn 1
        [-74, 196],    // Gate 2: High-speed sweeping right across north bay
        [-116, 156],   // Gate 3: Sharp right hairpin off Stiltsville channel
        [-68, 122],    // Gate 4: Fast left S-bend apex!
        [-106, 72],    // Gate 5: Sweeping right around south reef
        [-46, 34],     // Gate 6: Fast right onto Marina home stretch
        [-4, 42]       // Gate 7: Clean alignment straight into Start/Finish
      ],
      star_island: [
        [0, 72],       // Gate 0: Marina launch straightaway
        [24, 142],     // Gate 1: Fast sweeping left into East Bay
        [52, 196],     // Gate 2: Wide left north of The Lantern yacht
        [120, 194],    // Gate 3: High-speed backstretch above Sandbar
        [124, 146],    // Gate 4: Technical left between Lantern & Sandbar
        [106, 86],     // Gate 5: Fast sweep south of The Lantern
        [48, 52],      // Gate 6: S-bend chicane toward Marina
        [8, 40]        // Gate 7: Home straight entry
      ],
      stiltsville: [
        [0, 72],       // Gate 0: Marina launch
        [-32, 138],    // Gate 1: Fast west channel sweeper
        [-92, 194],    // Gate 2: Outer Causeway approach
        [-138, 206],   // Gate 3: North Stiltsville hairpin
        [-104, 142],   // Gate 4: Technical slalom off Stiltsville pilings
        [-134, 86],    // Gate 5: South Reef hairpin
        [-70, 44],     // Gate 6: Fast bay sweeper
        [-12, 40]      // Gate 7: Final alignment into Start/Finish
      ]
    };

    const pts = COURSE_PTS[courseId] || COURSE_PTS.classic;
    const ctrl = pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(ctrl, true, "centripetal", 0.5);
    const totalLen = curve.getLength();
    this.trackLen = totalLen;

    // Sample ~180 evenly spaced closed-course spline points (step ≈ 2.6..3.2m, just like Claude v1's W.path!)
    const N = 180;
    const rawPts = curve.getSpacedPoints(N).slice(0, N);
    const samples: TrackSample[] = [];
    let cumS = 0;
    for (let i = 0; i < N; i++) {
      const prev = rawPts[(i - 1 + N) % N];
      const cur = rawPts[i];
      const next = rawPts[(i + 1) % N];
      if (i > 0) cumS += cur.distanceTo(rawPts[i - 1]);
      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl;
      tz /= tl;
      const yaw = Math.atan2(tx, tz);
      samples.push({ x: cur.x, z: cur.z, tx, tz, yaw, k: 0, w: 14.0, s: cumS });
    }
    // Compute signed curvature (positive = right turn in XZ) & dynamic lane width (wider on straights, crisp in corners!)
    const stepM = totalLen / N;
    for (let i = 0; i < N; i++) {
      const pA = samples[(i - 3 + N) % N];
      const pB = samples[(i + 3) % N];
      let dYaw = (pB.yaw - pA.yaw) % (Math.PI * 2);
      if (dYaw > Math.PI) dYaw -= Math.PI * 2;
      if (dYaw < -Math.PI) dYaw += Math.PI * 2;
      // Right turn decreases yaw in Three.js XZ (+Z forward, -X right)
      const k = -dYaw / Math.max(1, 6 * stepM);
      samples[i].k = k;
      samples[i].w = Math.abs(k) > 0.022 ? 12.6 : 14.4;
    }
    this.trackPts = samples;

    // Build Continuous Closed-Course Floating Buoy Lane (1 InstancedMesh draw call + 1 translucent rail mesh = ~0ms GPU!)
    const lg = new THREE.Group();
    const buoyStride = 4; // every ~11-12m along both edges of the track!
    const buoyCount = Math.floor(N / buoyStride) * 2;
    const buoyGeo = new THREE.CylinderGeometry(0.46, 0.72, 1.85, 7);
    const buoyMat = new THREE.MeshStandardMaterial({ roughness: 0.34, metalness: 0.08 });
    const buoyInst = new THREE.InstancedMesh(buoyGeo, buoyMat, buoyCount);
    const dummy = new THREE.Object3D();
    const cLeft = new THREE.Color("#ffd626");  // Yellow port/left lane buoys
    const cRight = new THREE.Color("#ff3855"); // Coral-red starboard/right lane buoys
    const cWhite = new THREE.Color("#e8f8ff"); // Crisp white straightaway buoys
    let bi = 0;
    for (let i = 0; i < N && bi + 1 < buoyCount; i += buoyStride) {
      const p = samples[i];
      const rx = -p.tz;
      const rz = p.tx;
      const isCorner = Math.abs(p.k) > 0.015;
      // Left edge buoy (laneOffset = -w)
      dummy.position.set(p.x - rx * p.w, -0.35, p.z - rz * p.w);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.setScalar(isCorner ? 1.15 : 0.92);
      dummy.updateMatrix();
      buoyInst.setMatrixAt(bi, dummy.matrix);
      buoyInst.setColorAt(bi, isCorner && p.k < 0 ? cLeft : cWhite);
      bi++;
      // Right edge buoy (laneOffset = +w)
      dummy.position.set(p.x + rx * p.w, -0.35, p.z + rz * p.w);
      dummy.updateMatrix();
      buoyInst.setMatrixAt(bi, dummy.matrix);
      buoyInst.setColorAt(bi, isCorner && p.k > 0 ? cRight : cWhite);
      bi++;
    }
    buoyInst.instanceMatrix.needsUpdate = true;
    if (buoyInst.instanceColor) buoyInst.instanceColor.needsUpdate = true;
    lg.add(buoyInst);

    // Continuous Floating Translucent Lane Boundary Lines (Left & Right water-surface track borders!)
    const makeRail = (side: -1 | 1, hex: number) => {
      const pos = new Float32Array((N + 1) * 2 * 3);
      const idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const p = samples[i % N];
        const rx = -p.tz;
        const rz = p.tx;
        const cx = p.x + rx * p.w * side;
        const cz = p.z + rz * p.w * side;
        const hw = 0.42;
        pos[i * 6] = cx - rx * hw;
        pos[i * 6 + 1] = -0.58;
        pos[i * 6 + 2] = cz - rz * hw;
        pos[i * 6 + 3] = cx + rx * hw;
        pos[i * 6 + 4] = -0.58;
        pos[i * 6 + 5] = cz + rz * hw;
        if (i < N) {
          const a = i * 2, b = a + 1, cI = a + 2, d = a + 3;
          idx.push(a, b, cI, b, d, cI);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setIndex(idx);
      return new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.46,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
    };
    lg.add(makeRail(-1, 0x35e2f5), makeRail(1, 0xff5a8a));
    this.laneGroup = lg;
    this.group.add(lg);

    const startTex = this.makeArchTex("start");
    const rightTex = this.makeArchTex("right");
    const leftTex = this.makeArchTex("left");

    const n = pts.length;
    pts.forEach(([x, z], idx) => {
      const prev = pts[(idx - 1 + n) % n];
      const next = pts[(idx + 1) % n];
      const inX = x - prev[0], inZ = z - prev[1];
      const outX = next[0] - x, outZ = next[1] - z;
      const inL = Math.max(0.01, Math.hypot(inX, inZ));
      const outL = Math.max(0.01, Math.hypot(outX, outZ));
      const ux1 = inX / inL, uz1 = inZ / inL;
      const ux2 = outX / outL, uz2 = outZ / outL;

      const turnDotRight = outX * (-uz1) + outZ * ux1;
      const cosAng = Math.max(-1, Math.min(1, ux1 * ux2 + uz1 * uz2));
      const turnDeg = (Math.acos(cosAng) * 180) / Math.PI;

      const turnDir: "left" | "right" | "start" = idx === 0 ? "start" : turnDotRight > 0 ? "right" : "left";
      const turnSharp = turnDeg >= 52;

      // Snap each gate cleanly onto its exact spline sample & align perpendicular to the spline tangent!
      const trackIdx = this.findTrackIdx(x, z);
      const sp = samples[trackIdx];
      const gx = sp.x;
      const gz = sp.z;
      const yaw = sp.yaw;

      const g = new THREE.Group();
      g.position.set(gx, -1.0, gz);
      g.rotation.y = yaw;

      const primaryHex = turnDir === "start" ? 0x42e88b : turnDir === "right" ? 0xff2842 : 0xffd626;
      const bannerTex = turnDir === "start" ? startTex : turnDir === "right" ? rightTex : leftTex;

      const pylonMat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        roughness: 0.34,
        metalness: 0.06,
        emissive: new THREE.Color(primaryHex),
        emissiveIntensity: 0.3
      });
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x0e1828,
        roughness: 0.45,
        metalness: 0.2
      });
      const bannerMat = new THREE.MeshBasicMaterial({
        map: bannerTex,
        side: THREE.DoubleSide
      });

      const halfW = sp.w * 0.86;
      for (const sx of [-halfW, halfW]) {
        const pontoon = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 1.4, 10), baseMat);
        pontoon.position.set(sx, 0.5, 0);
        g.add(pontoon);

        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.45, 11.6, 10), pylonMat);
        pylon.position.set(sx, 6.4, 0);
        g.add(pylon);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(1.02, 8, 6), pylonMat);
        cap.position.set(sx, 12.2, 0);
        g.add(cap);

        const collar = new THREE.Mesh(
          new THREE.TorusGeometry(1.22, 0.16, 6, 14),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.set(sx, 5.8, 0);
        g.add(collar);
      }

      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 1.2, 2.75, 1.25), bannerMat);
      crossbar.position.set(0, 12.1, 0);
      g.add(crossbar);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.8, 0.26, 6, 24),
        new THREE.MeshBasicMaterial({ color: primaryHex, transparent: true, opacity: 0.48 })
      );
      ring.position.set(0, 5.8, 0);
      g.add(ring);

      const skyBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 2.8, 72, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: primaryHex,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      skyBeam.position.set(0, 49.5, 0);
      g.add(skyBeam);

      this.group.add(g);
      this.raceGates.push({ x: gx, z: gz, rad: Math.max(15.5, sp.w + 2.5), yaw, turnDir, turnSharp, trackIdx, group: g, ring, skyBeam });
    });
  }

  private buildRaceRibbon() {
    // Animated glowing chevron texture scrolling along live ocean waves
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const x = c.getContext("2d")!;
    x.clearRect(0, 0, 256, 256);

    // Subtle luminous track edge rails
    const grad = x.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, "rgba(53, 226, 245, 0)");
    grad.addColorStop(0.15, "rgba(53, 226, 245, 0.42)");
    grad.addColorStop(0.5, "rgba(255, 214, 64, 0.25)");
    grad.addColorStop(0.85, "rgba(53, 226, 245, 0.42)");
    grad.addColorStop(1, "rgba(53, 226, 245, 0)");
    x.fillStyle = grad;
    x.fillRect(0, 0, 256, 256);

    // Crisp forward chevrons (two per tile)
    for (const cy of [64, 192]) {
      x.fillStyle = "#ffffff";
      x.shadowColor = "#35e2f5";
      x.shadowBlur = 16;
      x.beginPath();
      x.moveTo(128, cy - 38);
      x.lineTo(222, cy + 16);
      x.lineTo(202, cy + 40);
      x.lineTo(128, cy - 2);
      x.lineTo(54, cy + 40);
      x.lineTo(34, cy + 16);
      x.closePath();
      x.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    this.raceRibbonTex = tex;

    const segs = 40;
    const pos = new Float32Array((segs + 1) * 2 * 3);
    const uv = new Float32Array((segs + 1) * 2 * 2);
    const idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      uv[i * 4] = 0;
      uv[i * 4 + 1] = i * 0.42;
      uv[i * 4 + 2] = 1;
      uv[i * 4 + 3] = i * 0.42;
      if (i < segs) {
        const a = i * 2, b = a + 1, cI = a + 2, d = a + 3;
        idx.push(a, b, cI, b, d, cI);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        map: tex,
        color: 0x62f5ff,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    mesh.frustumCulled = false;
    mesh.visible = false;
    this.group.add(mesh);
    this.raceRibbon = mesh;
    this.raceRibbonPos = pos;
  }

  private buildStoryBeacon() {
    // Soft Vertical 3D Gold Beacon marking the player's active Main Story Objective
    const g = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.85, 58, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd15c,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    beam.position.y = 29;
    g.add(beam);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.32, 58, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff0b2,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    core.position.y = 29;
    g.add(core);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.75, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffd15c,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.08;
    g.add(halo);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.58, 0),
      new THREE.MeshBasicMaterial({ color: 0xffdf70 })
    );
    diamond.position.y = 3.2;
    g.add(diamond);

    g.visible = false;
    this.group.add(g);
    this.storyBeacon = g;
    this.storyBeaconHalo = halo;
    this.storyBeaconDiamond = diamond;
  }

  public setStoryBeacon(x: number, z: number, visible: boolean, isWater = false) {
    if (!this.storyBeacon) return;
    this.storyBeacon.visible = visible;
    if (visible) {
      this.storyBeacon.position.set(x, isWater ? -0.5 : 0.02, z);
    }
  }

  private buildDragStrip() {
    // 1,000-ft (305m) Pro Drag Strip centered at x = 0 running north from z = 34 to z = 339!
    // Left lane (Player): x = -1.65 | Center divider: x = 0.0 | Right lane (Rival): x = +1.65
    const dg = new THREE.Group();
    const laneMatL = new THREE.MeshBasicMaterial({ color: 0x35e2f5 });
    const laneMatC = new THREE.MeshBasicMaterial({ color: 0xffd15c });
    const laneMatR = new THREE.MeshBasicMaterial({ color: 0xff4fa3 });
    const outerGeo = new THREE.CylinderGeometry(0.28, 0.44, 1.35, 8);
    const midGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.85, 8);

    for (let z = 48; z <= 339; z += 36) {
      const bL = new THREE.Mesh(outerGeo, laneMatL);
      bL.position.set(-3.65, -0.15, z);
      const bC = new THREE.Mesh(midGeo, laneMatC);
      bC.position.set(0, -0.35, z);
      const bR = new THREE.Mesh(outerGeo, laneMatR);
      bR.position.set(3.65, -0.15, z);
      dg.add(bL, bC, bR);
    }

    // Glowing Twin Lane Water Guides
    const stripGeo = new THREE.PlaneGeometry(0.24, 305);
    for (const [lx, col] of [[-3.65, 0x35e2f5], [0, 0xffd15c], [3.65, 0xff4fa3]] as [number, number][]) {
      const rail = new THREE.Mesh(
        stripGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.46,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      rail.rotation.x = -Math.PI / 2;
      rail.position.set(lx, -0.58, 186.5);
      dg.add(rail);
    }

    // Towering 1,000-FT Checkered Finish Gantry at z = 339 centered on x = 0
    const fin = new THREE.Group();
    fin.position.set(0, -0.8, 339);
    const pylonM = new THREE.MeshStandardMaterial({ color: 0x42e88b, emissive: new THREE.Color(0x42e88b), emissiveIntensity: 0.35, roughness: 0.3 });
    for (const sx of [-6.4, 6.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.2, 12, 10), pylonM);
      p.position.set(sx, 6.0, 0);
      fin.add(p);
    }
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(14.2, 2.8, 1.2),
      new THREE.MeshBasicMaterial({ map: makeBannerTex("1,000 FT FINISH", "PRO DRAG STRIP · BISCAYNE BAY", "#42e88b") })
    );
    bar.position.set(0, 11.6, 0);
    fin.add(bar);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 3.2, 75, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x42e88b, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beam.position.set(0, 50, 0);
    fin.add(beam);
    dg.add(fin);

    dg.visible = false;
    this.group.add(dg);
    this.dragStripGroup = dg;
  }

  public setDragStripVisible(on: boolean) {
    if (this.dragStripGroup) this.dragStripGroup.visible = on;
  }

  public setRaceGatesVisible(on: boolean) {
    for (const g of this.raceGates) {
      g.group.visible = on;
    }
    if (this.laneGroup) this.laneGroup.visible = on;
  }

  public spawnCrateField() {
    this.clearCrateField();
    // 12 Floating Neon Water Crates in an exciting sweeping run across Biscayne Bay
    const waterPts: [number, number][] = [
      [0, 54], [-18, 72], [-36, 94], [-56, 122],
      [-28, 146], [8, 152], [44, 142], [74, 118],
      [62, 86], [28, 104], [-10, 124], [24, 178]
    ];
    const crateGeo = new THREE.BoxGeometry(2.4, 2.4, 2.4);
    const waterTex = makeCrateTex(false);
    const goldTex = makeCrateTex(true);
    const waterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      emissive: new THREE.Color(0x1698c4),
      emissiveIntensity: 0.35,
      roughness: 0.34,
      metalness: 0.18
    });
    const goldMat = new THREE.MeshStandardMaterial({
      map: goldTex,
      emissive: new THREE.Color(0xff9a1a),
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.38
    });
    const ringGeo = new THREE.RingGeometry(1.8, 2.5, 18);

    let nextId = 1;
    for (const [cx, cz] of waterPts) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(crateGeo, waterMat);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.85, 11, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x35e2f5, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      beam.position.y = 6;
      const halo = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x35e2f5, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.8;
      g.add(box, beam, halo);
      g.position.set(cx, 0.2, cz);
      this.crateGroup.add(g);
      this.crates.push({ id: nextId++, x: cx, y: 0.2, z: cz, aerial: false, hit: false, mesh: g });
    }

    // 4 Golden Aerial Crates floating off the lips of the 4 bay stunt ramps (2x bonus points!)
    for (const r of this.ramps) {
      const ax = r.x + Math.sin(r.yaw) * (r.length * 0.68);
      const az = r.z + Math.cos(r.yaw) * (r.length * 0.68);
      const ay = r.height + 1.25;
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.65, 2.65), goldMat);
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 1.15, 16, 8, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffd15c, transparent: true, opacity: 0.3, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      beam.position.y = 8;
      g.add(box, beam);
      g.position.set(ax, ay, az);
      this.crateGroup.add(g);
      this.crates.push({ id: nextId++, x: ax, y: ay, z: az, aerial: true, hit: false, mesh: g });
    }

    // 8 Spiked Crimson Sea Mines bobbing between crate lines!
    const minePts: [number, number][] = [
      [-10, 64], [-42, 108], [-12, 138], [26, 146],
      [62, 130], [46, 98], [8, 114], [-34, 162]
    ];
    const mineBodyMat = new THREE.MeshStandardMaterial({ color: 0x221018, roughness: 0.4, metalness: 0.55 });
    const mineGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2b4a });
    let mId = 1;
    for (const [mx, mz] of minePts) {
      const mg = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 0), mineBodyMat);
      const warnRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.16, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xff2b4a, transparent: true, opacity: 0.8 })
      );
      warnRing.rotation.x = Math.PI / 2;
      const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), mineGlowMat);
      topBeacon.position.y = 1.65;
      mg.add(sphere, warnRing, topBeacon);
      mg.position.set(mx, -0.3, mz);
      this.crateGroup.add(mg);
      this.mines.push({ id: mId++, x: mx, z: mz, hit: false, mesh: mg });
    }
  }

  public clearCrateField() {
    while (this.crateGroup.children.length > 0) {
      this.crateGroup.remove(this.crateGroup.children[0]);
    }
    this.crates.length = 0;
    this.mines.length = 0;
  }

  private buildWalkRing() {
    const wg = new THREE.Group();
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.44, 24),
      new THREE.MeshBasicMaterial({ color: 0x35e2f5, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    inner.rotation.x = -Math.PI / 2;
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.56, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0x7ff5ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    outer.rotation.x = -Math.PI / 2;
    wg.add(inner, outer);
    wg.position.y = 0.06;
    wg.visible = false;
    this.group.add(wg);
    this.walkRing = wg;
    this.walkRingOuter = outer;
  }

  public showWalkRing(x: number, z: number) {
    if (!this.walkRing) return;
    this.walkRing.position.set(x, 0.06, z);
    this.walkRing.visible = true;
  }

  public hideWalkRing() {
    if (this.walkRing) this.walkRing.visible = false;
  }

  private buildMidnightDrops() {
    const coords: [number, number][] = [
      [-115, 148],
      [8, 248],
      [126, 178]
    ];
    for (const [x, z] of coords) {
      const g = new THREE.Group();
      g.position.set(x, -0.5, z);
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 1.4),
        new THREE.MeshStandardMaterial({ color: "#ffd15c", roughness: 0.3, emissive: new THREE.Color("#ff8800"), emissiveIntensity: 0.6 })
      );
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 1.4, 24, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffd15c, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 12;
      g.add(crate, beam);
      g.visible = false;
      this.group.add(g);
      this.dropPoints.push({ x, z, mesh: g });
    }
  }

  private buildBoats() {
    const specs: [number, number, number, boolean][] = [
      [26, 4, -2.3, true],
      [-23, 8, 0.25, false],
      [124, 152, -0.8, true],
      [-76, 48, 1.1, false]
    ];
    for (const [x, z, rot, yacht] of specs) {
      const g = new THREE.Group();
      const whiteM = new THREE.MeshStandardMaterial({ color: "#eef4f8", roughness: 0.25, metalness: 0.12 });
      const darkM = new THREE.MeshStandardMaterial({ color: "#152030", roughness: 0.3, metalness: 0.5 });
      const glowM = new THREE.MeshBasicMaterial({ color: 0xffd178 });
      if (yacht) {
        const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 14.5), whiteM); hull.position.y = 0.6; g.add(hull);
        const bow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.2, 4), whiteM); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.position.set(0, 0.65, 9.3); g.add(bow);
        const d1 = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.3, 8.2), whiteM); d1.position.set(0, 2.0, -0.8); g.add(d1);
        const win = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.5, 6.4), darkM); win.position.set(0, 2.05, -0.4); g.add(win);
        const nav = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), glowM); nav.position.set(0, 3.8, -1.6); g.add(nav);
      } else {
        const hull = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 7.2), whiteM); hull.position.y = 0.35; g.add(hull);
        const bow = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.4, 4), whiteM); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.position.set(0, 0.4, 4.8); g.add(bow);
        const con = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.6), darkM); con.position.set(0, 1.2, 0.2); g.add(con);
      }
      g.position.set(x, -1.0, z);
      g.rotation.y = rot;
      this.group.add(this.cast(g));
      this.boats.push({ group: g, x, z, baseRot: rot, phase: x * 0.13 + z * 0.07 });
    }
  }

  private buildEmbers() {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 28);
    g.addColorStop(0, "rgba(255,235,175,1)");
    g.addColorStop(0.4, "rgba(255,195,95,0.65)");
    g.addColorStop(1, "rgba(255,150,40,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(c);
    glowTex.colorSpace = THREE.SRGBColorSpace;

    const count = 56;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (hash("ex" + i) - 0.5) * 30;
      pos[i * 3 + 1] = 0.5 + hash("ey" + i) * 4.2;
      pos[i * 3 + 2] = -15 + hash("ez" + i) * 26;
    }
    const geo = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(pos, 3);
    geo.setAttribute("position", attr);
    const pts = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: glowTex,
        color: 0xffd584,
        size: 0.34,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.group.add(pts);
    this.embers = attr;
    this.emberPoints = pts;
  }

  private buildStiltsville() {
    // Stiltsville Wooden Reef Houses on shallow slalom pilings at (-155, 165) — Patrol boats cannot enter!
    const sg = new THREE.Group();
    const cx = this.stiltsvilleCenter.x, cz = this.stiltsvilleCenter.y;
    const pilingM = new THREE.MeshStandardMaterial({ color: "#5e4633", roughness: 0.9 });
    const deckM = new THREE.MeshStandardMaterial({ color: "#8c694a", roughness: 0.85 });
    const roofM = new THREE.MeshStandardMaterial({ color: "#3d5564", roughness: 0.72 });
    const houseSpecs: [number, number, string, number][] = [
      [0, 0, "#ffd8b8", 0.15],
      [-26, -18, "#b8efe6", -0.3],
      [24, -14, "#ffc4d8", 0.45],
      [-18, 26, "#fff0c2", -0.2],
      [22, 22, "#c6e4ff", 0.25]
    ];
    for (const [ox, oz, col, rot] of houseSpecs) {
      const hg = new THREE.Group();
      hg.position.set(cx + ox, 0, cz + oz);
      hg.rotation.y = rot;
      const isHeroDeck = ox === 0 && oz === 0;
      const pilingXs = isHeroDeck ? [-4.4, 4.4] : [-3.6, 0, 3.6];
      const pilingZs = isHeroDeck ? [-3.5, 3.5] : [-2.8, 2.8];
      const deckY = isHeroDeck ? 3.3 : 2.6;
      // Slalom wooden pilings (hero deck keeps center 100% open for unobstructed camera & Velvet Dice!)
      for (const px of pilingXs) {
        for (const pz of pilingZs) {
          const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, deckY + 2.6, 7), pilingM);
          pil.position.set(px, deckY - 2.4, pz);
          hg.add(pil);
        }
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(isHeroDeck ? 9.8 : 8.8, 0.32, isHeroDeck ? 8.0 : 7.2), deckM);
      deck.position.y = deckY;
      hg.add(deck);
      const walls = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 5.2), new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 }));
      walls.position.y = deckY + 1.75;
      hg.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.8, 4), roofM);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = deckY + 4.25;
      hg.add(roof);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd178 }));
      lantern.position.set(0, deckY + 1.3, 3.1);
      hg.add(lantern);
      sg.add(this.cast(hg));
    }
    // 3 Hidden Stash Caches tucked between Stiltsville pilings!
    const cachePts: [string, number, number][] = [
      ["stilt-1", cx - 12, cz - 8],
      ["stilt-2", cx + 10, cz + 4],
      ["stilt-3", cx - 4, cz + 22]
    ];
    for (const [id, x, z] of cachePts) {
      const cg = new THREE.Group();
      cg.position.set(x, -0.4, z);
      const box = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshBasicMaterial({ color: 0x42e88b })
      );
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.9, 14, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x42e88b, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 7;
      cg.add(box, beam);
      sg.add(cg);
      this.stiltCaches.push({ id, x, z, mesh: cg, found: false });
    }

    // Walkable Teak Floating Velvet Club Boardwalk & Candlelit Dice Lounge at (-155, 165)
    const clubG = new THREE.Group();
    clubG.position.set(cx, 0, cz);
    const boardDeck = new THREE.Mesh(
      new THREE.BoxGeometry(20.0, 0.36, 20.0),
      new THREE.MeshStandardMaterial({ map: makeWoodTex(4, 4), roughness: 0.72 })
    );
    boardDeck.position.y = -0.18;
    boardDeck.receiveShadow = true;
    clubG.add(boardDeck);

    // Velvet crimson canopy + warm mahogany high-stakes dice & rum table
    const canopyM = new THREE.MeshStandardMaterial({ color: "#6b122a", roughness: 0.8 });
    const diceTbl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.1, 0.92, 16),
      new THREE.MeshStandardMaterial({ color: "#2d1a14", roughness: 0.42 })
    );
    diceTbl.position.set(0, 0.46, -1.0);
    const felt = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: "#0f5e3e", roughness: 0.9 })
    );
    felt.position.set(0, 0.93, -1.0);
    clubG.add(this.cast(diceTbl), felt);

    for (const [px, pz] of [[-4.2, -4.2], [4.2, -4.2], [-4.2, 2.2], [4.2, 2.2]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.4, 7), pilingM);
      p.position.set(px, 1.7, pz);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 6), new THREE.MeshBasicMaterial({ color: 0xffa83c }));
      fl.position.set(px, 3.55, pz);
      this.torches.push({ flame: fl, phase: px + pz });
      clubG.add(p, fl);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 6.8), canopyM);
    canopy.position.set(0, 3.35, -1.0);
    clubG.add(canopy);

    const clubSign = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.1, 0.2),
      new THREE.MeshStandardMaterial({
        map: makeBannerTex("STILTSVILLE VELVET", "REEF BOARDWALK · HIGH-STAKES DICE", "#fb7185"),
        roughness: 0.35,
        emissive: new THREE.Color("#4a1222"),
        emissiveIntensity: 0.85
      })
    );
    clubSign.position.set(0, 4.4, -4.6);
    clubG.add(this.cast(clubSign));

    const clubL = new THREE.PointLight(0xff8a4c, 0, 28, 1.5);
    clubL.position.set(0, 2.8, -1.0);
    clubG.add(clubL);
    this.nightLights.push(clubL);

    sg.add(clubG);
    this.group.add(sg);
  }

  private buildCapeFloridaLighthouse() {
    // Cape Florida Lighthouse & Walkable Biscayne Overlook Pier on Key Biscayne point (175, 255)
    const lg = new THREE.Group();
    const cx = this.lighthouseCenter.x, cz = this.lighthouseCenter.y;
    lg.position.set(cx, 0, cz);

    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(18.5, 29, 2.4, 24),
      new THREE.MeshStandardMaterial({ color: "#dfc8a0", roughness: 0.92 })
    );
    island.position.y = -1.2;
    island.receiveShadow = true;
    lg.add(island);

    // Coastal palms framing the headland
    for (const [px, pz, sc] of [[-11, -3, 1.05], [10, -4, 0.95], [-9, 8, 0.9]]) {
      const palm = this.makePalm(90 + px, sc);
      palm.position.set(px, -0.05, pz);
      lg.add(palm);
    }

    // Walkable Sunset / Moonlit Observation Pier extending south toward the Miami skyline (local z = -19..+1)
    const pierDeck = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.36, 20.5),
      new THREE.MeshStandardMaterial({ map: makeWoodTex(3, 6), roughness: 0.72 })
    );
    pierDeck.position.set(0, -0.18, -10.0);
    pierDeck.receiveShadow = true;
    lg.add(pierDeck);

    // Romantic cedar overlook benches facing the Miami neon skyline + warm pier lanterns
    const benchM = new THREE.MeshStandardMaterial({ color: "#7c5234", roughness: 0.78 });
    for (const bx of [-3.0, 3.0]) {
      const bSeat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.72), benchM);
      bSeat.position.set(bx, 0.24, -15.5);
      lg.add(this.cast(bSeat));
    }
    for (const [lx, lz] of [[-4.8, -18.5], [4.8, -18.5], [-4.8, -9.5], [4.8, -9.5]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 7), benchM);
      post.position.set(lx, 1.1, lz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd782 }));
      bulb.position.set(lx, 2.25, lz);
      lg.add(post, bulb);
    }

    const overlookSign = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.05, 0.2),
      new THREE.MeshStandardMaterial({
        map: makeBannerTex("BISCAYNE OVERLOOK", "CAPE FLORIDA LIGHT · MOONLIT PIER", "#2dd4bf"),
        roughness: 0.35,
        emissive: new THREE.Color("#0c3834"),
        emissiveIntensity: 0.8
      })
    );
    overlookSign.position.set(0, 3.5, -18.8);
    overlookSign.rotation.y = Math.PI;
    lg.add(this.cast(overlookSign));

    const pierL = new THREE.PointLight(0xffe0a6, 0, 28, 1.5);
    pierL.position.set(0, 3.0, -14.5);
    lg.add(pierL);
    this.nightLights.push(pierL);

    const whiteM = new THREE.MeshStandardMaterial({ color: "#f6f8fa", roughness: 0.42 });
    const redM = new THREE.MeshStandardMaterial({ color: "#d93b3b", roughness: 0.48 });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.9, 26, 16), whiteM);
    tower.position.set(0, 13.0, 4.5);
    lg.add(tower);
    for (const ry of [6, 13, 20]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(2.9 - ry * 0.03, 3.1 - ry * 0.03, 2.8, 16), redM);
      band.position.set(0, ry, 4.5);
      lg.add(band);
    }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 2.8, 12), new THREE.MeshBasicMaterial({ color: 0xfff0b8 }));
    lantern.position.set(0, 27.2, 4.5);
    lg.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.5, 2.4, 12), redM);
    cap.position.set(0, 29.8, 4.5);
    lg.add(cap);

    const beamPivot = new THREE.Group();
    beamPivot.position.set(0, 27.2, 4.5);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(9.5, 95, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffe8a8,
        transparent: true,
        opacity: 0.085,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 48;
    beamPivot.add(cone);
    lg.add(beamPivot);
    this.lighthouseBeam = beamPivot;

    this.group.add(this.cast(lg));
  }

  private buildCruisingMegaYachts() {
    // 2 Star Island Cruising Mega-Yachts throwing real rideable V-wakes + 3 Sponsor Photo Passes!
    const specs: [number, number, number, number, number][] = [
      [40, 122, 1, 8.2, -110],
      [95, 192, -1, 7.6, -90]
    ];
    const whiteM = new THREE.MeshStandardMaterial({ color: "#f2f6fa", roughness: 0.22, metalness: 0.14 });
    const glassM = new THREE.MeshStandardMaterial({ color: "#0d1a2c", roughness: 0.15, metalness: 0.85 });
    const cyanNeon = new THREE.MeshBasicMaterial({ color: 0x35e2f5 });
    const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe8f9ff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

    for (const [x, z, dir, speed, minX] of specs) {
      const yg = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.6, 26), whiteM);
      hull.position.y = 1.1;
      yg.add(hull);
      const bow = new THREE.Mesh(new THREE.ConeGeometry(3.1, 7.5, 4), whiteM);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 1.15, 16.5);
      yg.add(bow);
      const deck1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.0, 15.5), whiteM);
      deck1.position.set(0, 3.2, -1.5);
      yg.add(deck1);
      const deck2 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.6, 9.2), whiteM);
      deck2.position.set(0, 4.9, -2.0);
      yg.add(deck2);
      const win = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.75, 12.2), glassM);
      win.position.set(0, 3.3, -0.8);
      yg.add(win);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.16, 24.5), cyanNeon);
      trim.position.set(0, 2.25, 0);
      yg.add(trim);

      // Visible rideable V-wake foam arms trailing behind the stern (-Z in local yacht space)
      for (const side of [-1, 1]) {
        const wArm = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 28), wakeMat);
        wArm.rotation.x = -Math.PI / 2;
        wArm.rotation.z = side * 0.34;
        wArm.position.set(side * 6.8, 0.12, -23.5);
        yg.add(wArm);
      }

      yg.position.set(x, -1.0, z);
      yg.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.group.add(this.cast(yg));
      this.cruisingYachts.push({ group: yg, x, z, dir, speed, minX, maxX: 165 });
    }

    // 3 Sponsor Photo Pass rings along Mega-Yacht Row & Lighthouse
    const passPts: [string, number, number][] = [
      ["photo-1", 114, 140],
      ["photo-2", 132, 196],
      ["photo-3", 156, 232]
    ];
    const ringGeo = new THREE.TorusGeometry(4.6, 0.26, 8, 28);
    for (const [id, x, z] of passPts) {
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0xff4fa3, transparent: true, opacity: 0.72 })
      );
      ring.position.set(x, 3.8, z);
      this.group.add(ring);
      this.photoPasses.push({ id, x, z, mesh: ring, cd: 0 });
    }
  }

  private buildSeagulls() {
    const bodyM = new THREE.MeshBasicMaterial({ color: 0xf6f9fc });
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 5), bodyM);
      body.rotation.x = Math.PI / 2;
      g.add(body);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.22), bodyM);
      wingL.position.set(0.36, 0, 0);
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.04, 0.22), bodyM);
      wingR.position.set(-0.36, 0, 0);
      g.add(wingL, wingR);
      this.group.add(g);
      this.gulls.push({
        group: g,
        wingL,
        wingR,
        cx: (i % 2 === 0 ? 0 : 28) + (hash("gx" + i) - 0.5) * 32,
        cz: 10 + i * 16,
        rad: 18 + (i % 4) * 11,
        h: 11 + (i % 3) * 4.5,
        spd: 0.28 + (i % 3) * 0.08,
        ph: i * 1.15
      });
    }
  }

  private baseNlInt = 0;

  public setTimeOfDay(tod: TimeOfDay, stormy = false) {
    const night = tod === "night" || stormy;
    const dusk = tod === "sunset" || tod === "dawn";
    const nlInt = night ? 2.6 : dusk ? 1.2 : 0.0;
    this.baseNlInt = nlInt;
    for (const l of this.nightLights) l.intensity = nlInt;
    if (this.emberPoints) this.emberPoints.visible = !stormy && (night || tod === "sunset");
    for (const m of this.skylineGlowMats) {
      m.visible = night || dusk;
    }
    // Dynamic Wet-Deck PBR Reflections during Tropical Squall & Neon Harbor Night
    const wetRough = stormy ? 0.18 : tod === "night" ? 0.28 : dusk ? 0.44 : 0.62;
    const wetMetal = stormy ? 0.22 : tod === "night" ? 0.14 : 0.05;
    for (const wm of this.woodMats) {
      wm.roughness = wetRough;
      wm.metalness = wetMetal;
      wm.needsUpdate = true;
    }
  }

  public update(dt: number, t: number, activeGateIdx: number, showGates: boolean, skiX = 0, skiZ = 34, playerTrackIdx = -1) {
    if (this.pulseStageBoost > 0) this.pulseStageBoost = Math.max(0, this.pulseStageBoost - dt);
    const eqBoost = this.pulseStageBoost > 0 ? 1.85 : 1.0;
    for (const eq of this.eqBars) {
      eq.mesh.scale.y = (0.35 + Math.abs(Math.sin(t * 5.8 + eq.phase)) * 1.15 + Math.abs(Math.cos(t * 11.4 + eq.phase)) * 0.45) * eqBoost;
    }
    if (this.stageLight) {
      this.stageLight.intensity = this.pulseStageBoost > 0 ? 3.6 + Math.sin(t * 18) * 1.4 : this.baseNlInt;
    }
    for (let i = 0; i < this.towerStrobes.length; i++) {
      this.towerStrobes[i].visible = Math.sin(t * 3.1 + i * 1.37) > 0.35;
    }
    for (const p of this.palms) {
      p.crown.rotation.z = Math.sin(t * 0.95 + p.phase) * 0.055;
      p.crown.rotation.x = Math.cos(t * 0.72 + p.phase) * 0.035;
    }
    for (const tc of this.torches) {
      const s = 0.88 + Math.sin(t * 11.5 + tc.phase) * 0.18 + Math.cos(t * 17 + tc.phase) * 0.08;
      tc.flame.scale.set(s, s * 1.15, s);
    }
    for (const b of this.boats) {
      const wy = waveHeight(b.x, b.z, t);
      b.group.position.y = wy + 0.08;
      b.group.rotation.z = Math.sin(t * 1.2 + b.phase) * 0.04;
      b.group.rotation.x = Math.cos(t * 0.95 + b.phase) * 0.025;
    }
    // Circling Seagulls
    for (const g of this.gulls) {
      const a = t * g.spd + g.ph;
      const gx = g.cx + Math.cos(a) * g.rad;
      const gz = g.cz + Math.sin(a) * g.rad;
      g.group.position.set(gx, g.h + Math.sin(t * 1.4 + g.ph) * 1.2, gz);
      g.group.rotation.y = -a;
      const flap = Math.sin(t * 6.5 + g.ph * 2) * 0.38;
      g.wingL.rotation.z = flap;
      g.wingR.rotation.z = -flap;
    }
    // Rotating Cape Florida Lighthouse Beam
    if (this.lighthouseBeam) {
      this.lighthouseBeam.rotation.y = t * 0.55;
    }
    // Cruising Star Island Mega-Yachts
    for (const y of this.cruisingYachts) {
      y.x += y.dir * y.speed * dt;
      if (y.x > y.maxX) { y.dir = -1; y.group.rotation.y = -Math.PI / 2; }
      if (y.x < y.minX) { y.dir = 1; y.group.rotation.y = Math.PI / 2; }
      y.group.position.set(y.x, waveHeight(y.x, y.z, t) + 0.05, y.z);
      y.group.rotation.z = Math.sin(t * 0.9 + y.z) * 0.025;
    }
    // Spin Hidden Stiltsville Caches & Sponsor Photo Passes
    for (const c of this.stiltCaches) {
      c.mesh.visible = !c.found;
      if (!c.found) {
        c.mesh.position.y = waveHeight(c.x, c.z, t) + 0.7 + Math.sin(t * 2.8) * 0.25;
        c.mesh.rotation.y = t * 1.8;
      }
    }
    for (const pp of this.photoPasses) {
      if (pp.cd > 0) pp.cd = Math.max(0, pp.cd - dt);
      pp.mesh.visible = pp.cd <= 0;
      pp.mesh.rotation.y = t * 1.4;
      pp.mesh.position.y = waveHeight(pp.x, pp.z, t) + 4.2 + Math.sin(t * 2.2) * 0.3;
    }
    if (this.embers && this.emberPoints?.visible) {
      for (let i = 0; i < this.embers.count; i++) {
        let ex = this.embers.getX(i) + Math.sin(t * 0.7 + i * 1.2) * dt * 0.2;
        let ey = this.embers.getY(i) + dt * (0.16 + (i % 5) * 0.03);
        const ez = this.embers.getZ(i) + Math.cos(t * 0.5 + i) * dt * 0.14;
        if (ey > 4.6) {
          ey = 0.4;
          ex = (hash("rx" + i + Math.floor(t)) - 0.5) * 28;
        }
        this.embers.setXYZ(i, ex, ey, ez);
      }
      this.embers.needsUpdate = true;
    }

    // Animate 3D Gold Story Beacon
    if (this.storyBeacon?.visible) {
      if (this.storyBeaconHalo) {
        const sc = 0.92 + Math.sin(t * 3.8) * 0.16;
        this.storyBeaconHalo.scale.setScalar(sc);
      }
      if (this.storyBeaconDiamond) {
        this.storyBeaconDiamond.rotation.y = t * 2.1;
        this.storyBeaconDiamond.position.y = 3.2 + Math.sin(t * 3.2) * 0.35;
      }
    }

    // Floating Buoy Lane & Giant Pro-Tour Turn-Gate Arches
    if (this.laneGroup) this.laneGroup.visible = showGates;
    const nGates = this.raceGates.length;
    const next2Idx = (activeGateIdx + 1) % nGates;
    this.raceGates.forEach((g, idx) => {
      g.group.position.y = waveHeight(g.x, g.z, t) - 0.15;
      const isNext = showGates && idx === activeGateIdx;
      const isNext2 = showGates && idx === next2Idx;
      g.ring.visible = showGates;
      g.skyBeam.visible = showGates || idx === 0;
      const mat = g.ring.material as THREE.MeshBasicMaterial;
      mat.opacity = isNext ? 0.65 : isNext2 ? 0.30 : 0.10;
      g.ring.scale.setScalar(isNext ? 1.06 + Math.sin(t * 6.5) * 0.06 : 0.86);
      g.ring.rotation.z = t * (isNext ? 2.4 : 0.5);

      const beamMat = g.skyBeam.material as THREE.MeshBasicMaterial;
      beamMat.opacity = isNext ? 0.26 + Math.sin(t * 5) * 0.04 : isNext2 ? 0.14 : showGates ? 0.07 : 0.08;
    });

    // Animated Glowing Water-Surface Racing Ribbon following the TRUE Closed-Course Spline ahead of the player!
    if (this.raceRibbon && this.raceRibbonPos && this.raceRibbonTex) {
      const N = this.trackPts.length;
      this.raceRibbon.visible = showGates && N >= 20 && nGates >= 2;
      if (this.raceRibbon.visible) {
        const g1 = this.raceGates[activeGateIdx % nGates];
        this.raceRibbonTex.offset.y = -(t * 2.1) % 1;
        const rMat = this.raceRibbon.material as THREE.MeshBasicMaterial;
        rMat.color.setHex(g1.turnDir === "right" ? 0xff6278 : g1.turnDir === "left" ? 0xffe45c : 0x56f7ff);

        const baseIdx = playerTrackIdx >= 0 ? playerTrackIdx : this.findTrackIdx(skiX, skiZ);
        const segs = 40;
        const pos = this.raceRibbonPos;
        for (let i = 0; i <= segs; i++) {
          const sp = this.trackPts[(baseIdx + i) % N];
          // Blend first 3 points smoothly from ski position into the centerline spline!
          const blend = i < 3 ? i / 3 : 1;
          const cx = skiX * (1 - blend) + sp.x * blend;
          const cz = skiZ * (1 - blend) + sp.z * blend;
          const halfW = i < 20 ? 2.55 : 2.05;
          const rx = -sp.tz * halfW;
          const rz = sp.tx * halfW;
          const wy = waveHeight(cx, cz, t) + 0.32;

          pos[i * 6] = cx - rx;
          pos[i * 6 + 1] = wy;
          pos[i * 6 + 2] = cz - rz;
          pos[i * 6 + 3] = cx + rx;
          pos[i * 6 + 4] = wy;
          pos[i * 6 + 5] = cz + rz;
        }
        (this.raceRibbon.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    for (const dp of this.dropPoints) {
      if (dp.mesh.visible) {
        dp.mesh.position.y = waveHeight(dp.x, dp.z, t) + 0.45;
        dp.mesh.rotation.y = t * 1.4;
      }
    }

    // Animate Crate Smash crates, Sea Mines, and Tap-to-Walk ring
    for (const cr of this.crates) {
      cr.mesh.visible = !cr.hit;
      if (!cr.hit) {
        cr.mesh.rotation.y = t * (cr.aerial ? 2.4 : 1.5) + cr.id;
        cr.mesh.position.y = cr.aerial
          ? cr.y + Math.sin(t * 3.2 + cr.id) * 0.35
          : waveHeight(cr.x, cr.z, t) + 0.55 + Math.sin(t * 2.6 + cr.id) * 0.16;
      }
    }
    for (const mn of this.mines) {
      mn.mesh.visible = !mn.hit;
      if (!mn.hit) {
        mn.mesh.rotation.y = -t * 1.2 + mn.id;
        mn.mesh.position.y = waveHeight(mn.x, mn.z, t) + 0.25;
        const pulse = 0.92 + Math.sin(t * 7.5 + mn.id) * 0.12;
        mn.mesh.scale.setScalar(pulse);
      }
    }
    if (this.walkRing?.visible && this.walkRingOuter) {
      const s = 0.85 + Math.sin(t * 6.5) * 0.22;
      this.walkRingOuter.scale.setScalar(s);
    }
  }

  // Returns true + launch boost if ski crosses a cruising Star Island Mega-Yacht's V-wake!
  public yachtWakeLift(x: number, z: number): boolean {
    for (const y of this.cruisingYachts) {
      const behindX = (x - y.x) * -y.dir;
      const latZ = Math.abs(z - y.z);
      if (behindX > 10 && behindX < 42 && Math.abs(latZ - behindX * 0.34) < 5.5) {
        return true;
      }
    }
    return false;
  }

  // Walkable surface check across all 5 Grand Miami Destinations:
  // 1) Bayfront Marina & Velvet VIP  2) Sandbar Beach Club  3) The Lantern Mega-Yacht
  // 4) Stiltsville Velvet Reef Deck  5) Cape Florida Lighthouse & Biscayne Overlook Pier
  public isWalkable(x: number, z: number): boolean {
    const inMain = Math.abs(x) <= 6.55 && z >= -9.8 && z <= 11.3;
    const inApron = Math.abs(x) <= 14.8 && z >= -21.2 && z <= -9.2;
    const inWest = x >= -14.5 && x <= -6.2 && z >= -9.8 && z <= 6.4;
    const inEast = x >= 6.2 && x <= 13.5 && z >= -9.8 && z <= 3.0;
    const inSandbar = Math.hypot(x - this.sandbarCenter.x, z - this.sandbarCenter.y) <= 16.0;
    const inLantern =
      Math.abs(x - this.lanternCenter.x) <= 7.4 &&
      z >= this.lanternCenter.y - 6.8 &&
      z <= this.lanternCenter.y + 10.4;
    const inStiltsville =
      Math.abs(x - this.stiltsvilleCenter.x) <= 9.4 &&
      Math.abs(z - this.stiltsvilleCenter.y) <= 9.4;
    const inLighthouseIsland = Math.hypot(x - this.lighthouseCenter.x, z - this.lighthouseCenter.y) <= 16.8;
    const inLighthousePier =
      Math.abs(x - this.lighthouseCenter.x) <= 4.9 &&
      z >= this.lighthouseCenter.y - 19.6 &&
      z <= this.lighthouseCenter.y + 1.0;
    return inMain || inApron || inWest || inEast || inSandbar || inLantern || inStiltsville || inLighthouseIsland || inLighthousePier;
  }

  public clampWalk(oldX: number, oldZ: number, tryX: number, tryZ: number): [number, number] {
    // Keep clear of bar counter, speaker stack, Jacuzzi rim, dice table & lighthouse tower
    const clean = (x: number, z: number): [number, number] => {
      let nx = x, nz = z;
      if (nx < -10.4 && nx > -14.2 && nz > -5.5 && nz < 0.5) nx = -10.4;
      if (Math.hypot(nx - 11.6, nz - -5.6) < 1.35) {
        const a = Math.atan2(nz - -5.6, nx - 11.6);
        nx = 11.6 + Math.cos(a) * 1.35;
        nz = -5.6 + Math.sin(a) * 1.35;
      }
      // The Lantern Jacuzzi rim at (86, 132.2)
      const jd = Math.hypot(nx - this.lanternCenter.x, nz - (this.lanternCenter.y - 3.8));
      if (jd < 2.7 && jd > 0.001) {
        const a = Math.atan2(nz - (this.lanternCenter.y - 3.8), nx - this.lanternCenter.x);
        nx = this.lanternCenter.x + Math.cos(a) * 2.7;
        nz = this.lanternCenter.y - 3.8 + Math.sin(a) * 2.7;
      }
      // Stiltsville Dice Table at (-155, 164)
      const dd = Math.hypot(nx - this.stiltsvilleCenter.x, nz - (this.stiltsvilleCenter.y - 1.0));
      if (dd < 1.65 && dd > 0.001) {
        const a = Math.atan2(nz - (this.stiltsvilleCenter.y - 1.0), nx - this.stiltsvilleCenter.x);
        nx = this.stiltsvilleCenter.x + Math.cos(a) * 1.65;
        nz = this.stiltsvilleCenter.y - 1.0 + Math.sin(a) * 1.65;
      }
      // Cape Florida Lighthouse Tower base at (175, 259.5)
      const td = Math.hypot(nx - this.lighthouseCenter.x, nz - (this.lighthouseCenter.y + 4.5));
      if (td < 4.4 && td > 0.001) {
        const a = Math.atan2(nz - (this.lighthouseCenter.y + 4.5), nx - this.lighthouseCenter.x);
        nx = this.lighthouseCenter.x + Math.cos(a) * 4.4;
        nz = this.lighthouseCenter.y + 4.5 + Math.sin(a) * 4.4;
      }
      return [nx, nz];
    };
    const [aX, aZ] = clean(tryX, tryZ);
    if (this.isWalkable(aX, aZ)) return [aX, aZ];
    const [bX, bZ] = clean(tryX, oldZ);
    if (this.isWalkable(bX, bZ)) return [bX, bZ];
    const [cX, cZ] = clean(oldX, tryZ);
    if (this.isWalkable(cX, cZ)) return [cX, cZ];
    return [oldX, oldZ];
  }

  public getDockingDestination(x: number, z: number): {
    id: "marina" | "sandbar" | "yacht" | "stiltsville" | "lighthouse";
    name: string;
    footPos: [number, number];
    skiPos: [number, number];
    skiYaw: number;
  } | null {
    if (Math.hypot(x - 0, z - 12) < 28) {
      return { id: "marina", name: "Bayfront Marina", footPos: [0, 9.2], skiPos: [0, 14.5], skiYaw: 0 };
    }
    if (Math.hypot(x - this.sandbarCenter.x, z - this.sandbarCenter.y) < 34) {
      return {
        id: "sandbar",
        name: "Sandbar Beach Club",
        footPos: [this.sandbarCenter.x - 4, this.sandbarCenter.y + 4],
        skiPos: [this.sandbarCenter.x - 18, this.sandbarCenter.y + 12],
        skiYaw: -0.8
      };
    }
    if (Math.hypot(x - this.lanternCenter.x, z - this.lanternCenter.y) < 34) {
      return {
        id: "yacht",
        name: "Board The Lantern",
        footPos: [this.lanternCenter.x, this.lanternCenter.y + 5.5],
        skiPos: [this.lanternCenter.x, this.lanternCenter.y + 14.5],
        skiYaw: Math.PI
      };
    }
    if (Math.hypot(x - this.stiltsvilleCenter.x, z - this.stiltsvilleCenter.y) < 34) {
      return {
        id: "stiltsville",
        name: "Stiltsville Velvet Deck",
        footPos: [this.stiltsvilleCenter.x, this.stiltsvilleCenter.y + 5.5],
        skiPos: [this.stiltsvilleCenter.x, this.stiltsvilleCenter.y + 14.5],
        skiYaw: Math.PI
      };
    }
    if (Math.hypot(x - this.lighthouseCenter.x, z - (this.lighthouseCenter.y - 6)) < 38) {
      return {
        id: "lighthouse",
        name: "Cape Florida Overlook",
        footPos: [this.lighthouseCenter.x, this.lighthouseCenter.y - 11.5],
        skiPos: [this.lighthouseCenter.x - 9.5, this.lighthouseCenter.y - 22.5],
        skiYaw: 0.3
      };
    }
    return null;
  }

  public zoneNameAt(x: number, z: number, riding: boolean): string {
    if (Math.hypot(x - this.lanternCenter.x, z - this.lanternCenter.y) < 32) return "THE LANTERN YACHT";
    if (Math.hypot(x - this.sandbarCenter.x, z - this.sandbarCenter.y) < 34) return "SANDBAR BEACH CLUB";
    if (Math.hypot(x - this.stiltsvilleCenter.x, z - this.stiltsvilleCenter.y) < 42) return "STILTSVILLE VELVET";
    if (Math.hypot(x - this.lighthouseCenter.x, z - this.lighthouseCenter.y) < 46) return "CAPE FLORIDA OVERLOOK";
    if (Math.abs(z - 225) < 26) return "VENETIAN CAUSEWAY";
    if (riding && z > 22) return "BISCAYNE BAY";
    if (z < -9.8) return "PADDOCK GARAGE";
    if (x < -9.2 && z > 1.0) return "VELVET VIP LOUNGE";
    if (x < -6.6) return "VICE WATERFRONT BAR";
    if (x > 6.6) return "EAST SOUND STAGE";
    return "BAYFRONT MARINA";
  }

  // Returns ramp height elevation if jet ski is riding up one of the 4 bay stunt ramps
  public rampLift(x: number, z: number): { onRamp: boolean; y: number; launchPitch: number } {
    for (const r of this.ramps) {
      const dx = x - r.x, dz = z - r.z;
      const c = Math.cos(-r.yaw), s = Math.sin(-r.yaw);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) <= r.width * 0.56 && Math.abs(lz) <= r.length * 0.52) {
        const u = (lz + r.length * 0.5) / r.length; // 0 at bottom -> 1 at lip
        return { onRamp: true, y: -1.05 + u * r.height, launchPitch: Math.atan2(r.height, r.length) };
      }
    }
    return { onRamp: false, y: -10, launchPitch: 0 };
  }
}
