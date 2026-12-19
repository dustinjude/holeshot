// Course scenery renderer for modern Three.js (0.187):
// - Instanced lane floats, terrain mounds/buttes, instanced palms/tents/spectators
// - Giant Turn-Gate Arches placed strictly OUTSIDE the racing lane (zero lane obstructions!)
// - Draw-call-batched Blender race landmarks (finish-gantry, race-tower, lighthouse, pier-pavilion,
//   start-pylon, turn-buoy-red, turn-buoy-yel, marina-yacht) with proper sRGB + PMREM reflections
// - Full GPU resource disposal on every course switch.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FRONT, TAU, clamp, hash, type World } from '../race/core.generated.js';
import { datePalm, gateFrame, paddock } from './paddock.ts';
import type { CoursePalette } from './palettes.ts';
import type { OceanSystem } from './water.ts';

interface FloatPoint {
  x: number;
  z: number;
  s: number;
  col: THREE.Color;
}

interface BobProp {
  obj: THREE.Object3D;
  x: number;
  z: number;
}

function makeArchChevronTex(isRight: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#09141c';
  x.fillRect(0, 0, 512, 128);
  const col = isRight ? '#ffc62a' : '#ff3a2d';
  x.fillStyle = col;
  x.fillRect(0, 0, 512, 10);
  x.fillRect(0, 118, 512, 10);

  x.strokeStyle = col;
  x.lineWidth = 14;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  const dir = isRight ? 1 : -1;
  for (let i = 0; i < 6; i++) {
    const cx = 64 + i * 76;
    x.beginPath();
    x.moveTo(cx - dir * 18, 32);
    x.lineTo(cx + dir * 18, 64);
    x.lineTo(cx - dir * 18, 96);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

function makeCheckerTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f4f6f3';
  x.fillRect(0, 0, 4, 4);
  x.fillStyle = '#10181c';
  x.fillRect(0, 0, 2, 2);
  x.fillRect(2, 2, 2, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function placeAcross(obj: THREE.Object3D, x: number, z: number, h: number): void {
  obj.position.set(x, 0, z);
  obj.rotation.y = -Math.atan2(Math.cos(h), -Math.sin(h));
}

function groundHeight(wd: World, x: number, z: number): number {
  let y = -1;
  for (const b of wd.land) {
    if (b.obj || !b.h3) continue;
    const d = Math.hypot(x - b.x, z - b.y) / b.r;
    if (d >= 1) continue;
    const prof = d < 0.55 ? 1 : d < 0.8 ? 1 - ((d - 0.55) / 0.25) * 0.55 : Math.max(-0.2, 0.45 - ((d - 0.8) / 0.2) * 0.65);
    y = Math.max(y, b.h3 * prof);
  }
  return y;
}

function inLand(wd: World, x: number, z: number, margin: number): boolean {
  for (const b of wd.land) {
    const r = b.r - margin;
    if (r <= 0) continue;
    const dx = x - b.x;
    const dy = z - b.y;
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}

export class CourseRenderer {
  private scene: THREE.Scene;
  private root: THREE.Group | null = null;
  private loader = new GLTFLoader();
  private propCache = new Map<string, Promise<THREE.Object3D>>();
  private envMap: THREE.Texture | null = null;
  private maxAniso = 4;

  private floats: FloatPoint[] = [];
  private floatMesh: THREE.InstancedMesh | null = null;
  private turnGroups: THREE.Group[] = [];
  private bobProps: BobProp[] = [];
  private startBand: THREE.Mesh | null = null;
  private archTexL: THREE.CanvasTexture;
  private archTexR: THREE.CanvasTexture;
  private chkTex: THREE.CanvasTexture;
  private mTmp = new THREE.Matrix4();

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    this.archTexL = makeArchChevronTex(false);
    this.archTexR = makeArchChevronTex(true);
    this.chkTex = makeCheckerTex();
  }

  public setEnv(env: THREE.Texture | null): void {
    this.envMap = env;
  }

  private loadProp(dir: string): Promise<THREE.Object3D> {
    const existing = this.propCache.get(dir);
    if (existing) return existing;
    const p = this.loader
      .loadAsync(dir + 'model.json')
      .then(gl => {
        const obj = gl.scene;
        obj.traverse(o => {
          if (!(o as THREE.Mesh).isMesh) return;
          const m = o as THREE.Mesh;
          if (m.geometry) {
            m.geometry.userData = { ...(m.geometry.userData || {}), shared: true };
          }
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of mats) {
            const sm = mat as THREE.MeshStandardMaterial;
            if (!sm) continue;
            if (sm.map) {
              sm.map.colorSpace = THREE.SRGBColorSpace;
              sm.map.anisotropy = this.maxAniso;
            }
            if (sm.emissiveMap) {
              sm.emissiveMap.colorSpace = THREE.SRGBColorSpace;
              sm.emissiveMap.anisotropy = this.maxAniso;
            }
            if (this.envMap) {
              sm.envMap = this.envMap;
              sm.envMapIntensity = 0.72;
            }
            sm.needsUpdate = true;
          }
        });
        return obj;
      })
      .catch(err => {
        this.propCache.delete(dir);
        throw err;
      });
    this.propCache.set(dir, p);
    return p;
  }

  public build(wd: World, pal: CoursePalette, preview = false): void {
    this.clearSite();
    const S = (this.root = new THREE.Group());
    this.scene.add(S);

    const site = wd.site;
    const N = wd.N;
    const PATH = wd.path;
    const TURNS = wd.turns;
    const LAND = wd.land;

    // 1. Land blobs (sandbar mounds / tropical islands / desert buttes)
    const sandCol = new THREE.Color(pal.sand);
    const topCol = new THREE.Color(pal.top);
    const rockCol = new THREE.Color(pal.rock);
    // Match the groundHeight cross section so poles and awnings meet the sand.
    // Inland banks consist of hundreds of overlapping discs. Keep the fine
    // profile for the open beaches and simplify the distant island infill.
    const moundSegments=site.shore ? 14 : 9;
    const moundProfile=site.shore ? [
      new THREE.Vector2(1,-.2), new THREE.Vector2(.921,.06), new THREE.Vector2(.8,.45),
      new THREE.Vector2(.55,1), new THREE.Vector2(0,1.03)
    ] : [new THREE.Vector2(1,-.2),new THREE.Vector2(.8,.45),
      new THREE.Vector2(.55,1),new THREE.Vector2(0,1.02)];
    const moundGeo = new THREE.LatheGeometry(moundProfile,moundSegments);
    const shoreRGB: number[] = [];
    const wet = new THREE.Color(pal.wet);
    const pos = moundGeo.getAttribute('position');
    for (let i=0;i<pos.count;i++) {
      const j=Math.floor(i/moundProfile.length)%moundSegments, h=pos.getY(i);
      const r=1-.036*hash(j,6,71);
      pos.setXYZ(i,pos.getX(i)*r,h,pos.getZ(i)*r);
      const c=sandCol.clone().lerp(wet,clamp(1-h*2,0,1));
      c.multiplyScalar(.84+.16*hash(j,i%moundProfile.length,81));
      shoreRGB.push(c.r,c.g,c.b);
    }
    moundGeo.setAttribute('color',new THREE.Float32BufferAttribute(shoreRGB,3));
    const butteGeo = new THREE.CylinderGeometry(0.62, 1.0, 1, 10);
    butteGeo.translate(0, 0.45, 0);

    const mA: Array<{ x: number; z: number; sx: number; sy: number; a: number }> = [];
    const mB: Array<{ x: number; z: number; sx: number; sy: number; a: number }> = [];
    const mBu: Array<{ x: number; z: number; sx: number; sy: number; a: number }> = [];

    LAND.forEach((b, i) => {
      if (b.obj) {
        b.h3 = 0;
        b.butte = false;
        return;
      }
      b.butte = !!(site.rocks && b.top);
      if (site.isles || site.island) {
        b.h3 = site.id === 'glacier' ? (b.top ? 16 + b.r * 0.2 : 8 + b.r * 0.08) : b.top ? 9 + b.r * 0.04 : 4 + b.r * 0.01;
        (b.top ? mB : mA).push({ x: b.x, z: b.y, sx: b.r, sy: b.h3, a: hash(i, 1, 71) * TAU });
        return;
      }
      b.h3 = b.butte
        ? 70 + b.r * 0.9 + hash(i, 2, 71) * 50
        : site.rocks
          ? 12 + b.r * 0.28
          : site.banks
            ? 7 + hash(i, 3, 71) * 5
            : b.top
              ? 15 + b.r * 0.05
              : 6 + b.r * 0.012;
      const item = { x: b.x, z: b.y, sx: b.r, sy: b.h3, a: hash(i, 1, 71) * TAU };
      (b.butte ? mBu : b.top ? mB : mA).push(item);
    });

    const addInst = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      list: Array<{ x: number; y?: number; z: number; sx: number; sy?: number; a: number; col?: THREE.Color }>
    ) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      const q = new THREE.Quaternion();
      const v = new THREE.Vector3();
      const sc = new THREE.Vector3();
      const yAxis = new THREE.Vector3(0, 1, 0);
      list.forEach((it, idx) => {
        q.setFromAxisAngle(yAxis, it.a);
        v.set(it.x, it.y ?? 0, it.z);
        sc.set(it.sx, it.sy ?? it.sx, it.sx);
        this.mTmp.compose(v, q, sc);
        im.setMatrixAt(idx, this.mTmp);
        if (it.col) im.setColorAt(idx, it.col);
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      S.add(im);
    };

    const matSand = new THREE.MeshStandardMaterial({ vertexColors:true, roughness: 0.88, metalness: 0.02 });
    const matTop = new THREE.MeshStandardMaterial({ color: sandCol.clone().lerp(topCol, 0.7), roughness: 0.85, metalness: 0.02 });
    const matRock = new THREE.MeshStandardMaterial({ color: rockCol, roughness: 0.9, metalness: 0.05 });
    addInst(moundGeo, matSand, mA);
    addInst(moundGeo, matTop, mB);
    addInst(butteGeo, matRock, mBu);

    if (site.shore) {
      let by0 = 1e9;
      let by1 = -1e9;
      for (const p of PATH) {
        if (p.y < by0) by0 = p.y;
        if (p.y > by1) by1 = p.y;
      }
      const beachBack = new THREE.Mesh(
        new THREE.PlaneGeometry(9000, 16000),
        new THREE.MeshStandardMaterial({ color: topCol.clone().lerp(sandCol, 0.35), roughness: 0.92 })
      );
      beachBack.rotation.x = -Math.PI / 2;
      beachBack.position.set(site.shore.x - 5100, 13, (by0 + by1) * 0.5);
      S.add(beachBack);
    }

    // 2. Distant horizon hills ring
    let cx = 0;
    let cz = 0;
    let maxR = 0;
    for (const p of PATH) {
      cx += p.x;
      cz += p.y;
    }
    cx /= Math.max(1, N);
    cz /= Math.max(1, N);
    for (const p of PATH) maxR = Math.max(maxR, Math.hypot(p.x - cx, p.y - cz));
    const ringR = maxR + (site.banks ? 1600 : 4200);
    const segs = 72;
    const hPos: number[] = [];
    const hCol: number[] = [];
    const farC = new THREE.Color(pal.far);
    const horC = new THREE.Color(pal.hor);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * TAU;
      const a1 = ((i + 1) / segs) * TAU;
      const h0 = site.id === 'havasu' ? 0 : 120 + hash(i, 1, 91) * 260 + Math.sin(a0 * 5) * 85;
      const h1 = site.id === 'havasu' ? 0 : 120 + hash((i + 1) % segs, 1, 91) * 260 + Math.sin(a1 * 5) * 85;
      const x0 = cx + Math.cos(a0) * ringR;
      const z0 = cz + Math.sin(a0) * ringR;
      const x1 = cx + Math.cos(a1) * ringR;
      const z1 = cz + Math.sin(a1) * ringR;
      hPos.push(x0, -20, z0, x1, -20, z1, x1, h1, z1, x0, -20, z0, x1, h1, z1, x0, h0, z0);
      for (const c of [horC, horC, farC, horC, farC, farC]) hCol.push(c.r, c.g, c.b);
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute('position', new THREE.Float32BufferAttribute(hPos, 3));
    bgGeo.setAttribute('color', new THREE.Float32BufferAttribute(hCol, 3));
    S.add(new THREE.Mesh(bgGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));

    // 3. Batched pit crews and instanced palm grove
    if (site.shore) {
      const bays: Array<{x:number,y:number,z:number,id:number}> = [];
      const trees: Array<{ x: number; y: number; z: number; sx: number; a: number }> = [];
      const sx = site.shore.x;
      for (let q=0; q<43; q++) {
        const z = PATH[0].y - 1580 + q*56;
        const x = sx + 125 + (hash(q,3,21)-.5)*22;
        const atLandmark = wd.marks.some(m => m.y != null && Math.abs(m.y-z)<58);
        if (!atLandmark && hash(q,4,21)<.78 && inLand(wd,x,z,68)) {
          bays.push({x,y:Math.max(0,groundHeight(wd,x,z)),z,id:q});
        }
        const tx = sx - 120 + (hash(q,7,21)-.5)*296;
        if (hash(q,8,21)<.68 && inLand(wd,tx,z,34)) {
          trees.push({x:tx,y:Math.max(0,groundHeight(wd,tx,z)),z,
            sx:.69+hash(q,9,21)*.74,a:hash(q,11,21)*TAU});
        }
      }
      if (bays.length) S.add(paddock(bays, (x,z)=>groundHeight(wd,x,z)));
      // A lower, more distant line of fronds breaks up the open inland bank.
      for (let j=0;j<16;j++) {
        const x=sx-310-hash(j,4,15)*190;
        const z=PATH[0].y-1600+j*147+hash(j,3,15)*28;
        if (inLand(wd,x,z,32)) trees.push({x,z,y:groundHeight(wd,x,z),
          sx:.52+hash(j,7,15)*.44,a:hash(j,6,15)*TAU});
      }
      addInst(datePalm(pal.tree), new THREE.MeshLambertMaterial({
        vertexColors:true, side:THREE.DoubleSide
      }),trees);
    }

    // The rotating dock view only needs the coast and the paddock.
    if (preview) return;

    // 4. Lane boundary float lines (single InstancedMesh!)
    const fl: FloatPoint[] = [];
    const cRed = new THREE.Color('#e4392c');
    const cYel = new THREE.Color('#ffc62a');
    const cWht = new THREE.Color('#f6f8f4');
    for (let j = 0; j < N; j += 3) {
      for (const sd of [-1, 1]) {
        const p = PATH[j];
        const lane = p.w;
        if (1 - p.ks * sd * lane < 0.35) continue;
        const col = p.c === sd ? (sd > 0 ? cYel : cRed) : cWht;
        fl.push({ x: p.x - p.ty * sd * lane, z: p.y + p.tx * sd * lane, s: col === cWht ? 5.5 : 7.5, col });
      }
    }
    this.floats = fl;
    // Dark contact strip, welded seam and rounded top, still a single draw.
    const profile = [[.59,-.70,.41],[1,-.04,.25],[.996,.06,.63],[.93,.37,1],[.55,.73,1],[0,.82,.92]];
    const flGeo = new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),7);
    const vinyl = new Float32Array(flGeo.getAttribute('position').count*3);
    for (let i=0;i<vinyl.length;i++) vinyl[i] = profile[Math.floor(i/3)%profile.length][2];
    flGeo.setAttribute('color', new THREE.BufferAttribute(vinyl,3));
    const flMat = new THREE.MeshStandardMaterial({ vertexColors:true, roughness: 0.33, metalness: 0.03 });
    this.floatMesh = new THREE.InstancedMesh(flGeo, flMat, fl.length);
    this.floatMesh.frustumCulled = false;
    fl.forEach((f, i) => this.floatMesh!.setColorAt(i, f.col));
    if (this.floatMesh.instanceColor) this.floatMesh.instanceColor.needsUpdate = true;
    S.add(this.floatMesh);

    // 5. Turn buoys (Blender sculpted glossy red/yellow apex buoys!) + Giant Turn-Gate Arches OUTSIDE the lane!
    const buoySlots: Array<{ host: THREE.Group; fb: THREE.Mesh; right: boolean }> = [];
    this.turnGroups = TURNS.map(g => {
      const host = new THREE.Group();
      const fbGeo = new THREE.CylinderGeometry(9.5, 11.5, 32, 12);
      fbGeo.translate(0, 16, 0);
      const fb = new THREE.Mesh(
        fbGeo,
        new THREE.MeshStandardMaterial({
          color: g.right ? 0xffc62a : 0xe4392c,
          roughness: 0.24,
          emissive: g.right ? 0x3a2a04 : 0x3a0c08,
        })
      );
      host.add(fb);
      host.position.set(g.x, 0, g.y);
      S.add(host);
      buoySlots.push({ host, fb, right: g.right });

      // Giant Turn-Gate Arch straddling cleanly OUTSIDE the racing lane (zero pillars inside lane!)
      const p = PATH[g.idx];
      const halfSpan = p.w + 26;
      const archH = Math.max(76, Math.min(112, p.w * 0.72));
      const arch = new THREE.Group();
      const frame = gateFrame(halfSpan,archH,g.right);
      const signM = new THREE.MeshBasicMaterial({
        map: g.right ? this.archTexR : this.archTexL,
        side: THREE.DoubleSide,
      });
      const bannerF = new THREE.Mesh(new THREE.PlaneGeometry(halfSpan * 1.45, 11.2), signM);
      bannerF.position.set(0, archH + 6, 2.65);
      const bannerB = new THREE.Mesh(new THREE.PlaneGeometry(halfSpan * 1.45, 11.2), signM);
      bannerB.position.set(0, archH + 6, -2.65);
      bannerB.rotation.y = Math.PI;
      arch.add(frame, bannerF, bannerB);
      placeAcross(arch, p.x, p.y, p.h);
      S.add(arch);

      return host;
    });

    for (const right of [false, true]) {
      const list = buoySlots.filter(q => q.right === right);
      if (!list.length) continue;
      this.loadProp(right ? '/models/race/turn-buoy-yel/' : '/models/race/turn-buoy-red/')
        .then(src => {
          if (this.root !== S) return;
          for (const q of list) {
            q.host.add(src.clone(true));
            q.fb.visible = false;
          }
        })
        .catch(() => {});
    }

    // 6. Start Band + Blender Optical Start Gate Pylons
    {
      const p = PATH[(FRONT + 3) % N];
      const w = p.w + 6;
      const poleHost = new THREE.Group();
      placeAcross(poleHost, p.x, p.y, p.h);
      S.add(poleHost);
      const fbMat = new THREE.MeshStandardMaterial({ color: 0xe4392c, roughness: 0.3 });
      const fbGrp = new THREE.Group();
      for (const sd of [-1, 1]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 14, 8), fbMat);
        cyl.position.set(sd * w, 7, 0);
        fbGrp.add(cyl);
      }
      poleHost.add(fbGrp);
      this.loadProp('/models/race/start-pylon/')
        .then(src => {
          if (this.root !== S) return;
          for (const sd of [-1, 1]) {
            const cl = src.clone(true);
            cl.position.set(sd * w, 0, 0);
            poleHost.add(cl);
          }
          fbGrp.visible = false;
        })
        .catch(() => {});

      const band = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 1.4, 1.4), new THREE.MeshBasicMaterial({ color: 0xfdfdf8 }));
      placeAcross(band, p.x, p.y, p.h);
      band.position.y = 5;
      S.add(band);
      this.startBand = band;
    }

    // 7. Finish Line — Blender HOLESHOT FINISH Box-Truss Gantry
    {
      const f = PATH[wd.finIdx || 0];
      const w = f.w + 16;
      const finHost = new THREE.Group();
      finHost.position.set(f.x, 0, f.y);
      finHost.rotation.y = -Math.atan2(f.tx, -f.ty);
      S.add(finHost);
      const fbFinish = new THREE.Group();
      for (const side of [-1,1]) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(4,59,4), new THREE.MeshStandardMaterial({color:0x282827}));
        pole.position.set(side*w,28,0);
        fbFinish.add(pole);
      }
      const fbBanner = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 2, 16),
        new THREE.MeshBasicMaterial({ map: this.chkTex, side: THREE.DoubleSide })
      );
      fbBanner.position.set(0, 54, 0);
      fbFinish.add(fbBanner);
      finHost.add(fbFinish);
      this.loadProp('/models/race/finish-gantry/')
        .then(src => {
          if (this.root !== S) return;
          const cl = src.clone(true);
          const sy = clamp(w / 82, 0.95, 1.55);
          cl.scale.set(w / 50, sy, sy);
          finHost.add(cl);
          fbFinish.visible = false;
        })
        .catch(() => {});
    }

    // 8. Course Scenery Marks (Blender Race Tower, Coastal Lighthouse, Solmar Pier Club, Start Boat & Spectator Yachts!)
    const yachtSlots: Array<{ host: THREE.Group; sc: number }> = [];
    for (const m of wd.marks || []) {
      if (m.t === 'tower' && m.x != null && m.y != null) {
        const y = Math.max(0, groundHeight(wd, m.x, m.y));
        const host = new THREE.Group();
        host.position.set(m.x, y, m.y);
        S.add(host);
        this.loadProp('/models/race/race-tower/')
          .then(src => {
            if (this.root === S) {
              host.add(src.clone(true));
              flag.visible = true;
            }
          })
          .catch(() => {});
        const flag = new THREE.Mesh(
          new THREE.PlaneGeometry(22, 14),
          new THREE.MeshBasicMaterial({ map: this.chkTex, side: THREE.DoubleSide })
        );
        flag.visible = false;
        flag.position.set(m.x + 11, y + 91, m.y);
        S.add(flag);
      } else if (m.t === 'light' && m.x != null && m.y != null) {
        const y = Math.max(0, groundHeight(wd, m.x, m.y)) - 1;
        const host = new THREE.Group();
        host.position.set(m.x, y, m.y);
        S.add(host);
        this.loadProp('/models/race/lighthouse/')
          .then(src => {
            if (this.root === S) host.add(src.clone(true));
          })
          .catch(() => {});
      } else if (m.t === 'pier' && m.x != null && m.y != null && m.x2 != null) {
        const L = m.x2 - m.x;
        const rL = Math.max(20, L - 42);
        const pier = new THREE.Group();
        pier.position.set(m.x, 0, m.y);
        const deckM = new THREE.MeshStandardMaterial({ color: 0xb79a72, roughness: 0.78 });
        const pileM = new THREE.MeshStandardMaterial({ color: 0x6b5843, roughness: 0.85 });
        const railM = new THREE.MeshStandardMaterial({ color: 0xf4f6f3, roughness: 0.4 });
        const deck = new THREE.Mesh(new THREE.BoxGeometry(L, 3, 26), deckM);
        deck.position.set(L * 0.5, 17, 0);
        pier.add(deck);
        for (let x = 10; x < L; x += 48) {
          for (const z of [-10, 10]) {
            const p = new THREE.Mesh(new THREE.BoxGeometry(4, 24, 4), pileM);
            p.position.set(x, 6, z);
            pier.add(p);
          }
        }
        for (const z of [-13, 13]) {
          const r = new THREE.Mesh(new THREE.BoxGeometry(rL, 1.4, 1.4), railM);
          r.position.set(rL * 0.5, 23, z);
          pier.add(r);
        }
        S.add(pier);
        const pavHost = new THREE.Group();
        pavHost.position.set(m.x + L - 22, 18.4, m.y);
        S.add(pavHost);
        this.loadProp('/models/race/pier-pavilion/')
          .then(src => {
            if (this.root === S) pavHost.add(src.clone(true));
          })
          .catch(() => {});
      } else if (m.t === 'startboat' && m.idx != null) {
        const p = PATH[m.idx];
        const x = p.x + p.ty * (p.w + 70);
        const z = p.y - p.tx * (p.w + 70);
        const host = new THREE.Group();
        host.rotation.y = -p.h;
        S.add(host);
        this.bobProps.push({ obj: host, x, z });
        yachtSlots.push({ host, sc: 8.2 });
      }
    }

    // Spectator yachts lying outside the racing lanes
    (site.boats || []).forEach((r, ri) => {
      const sd = wd.rev ? -r[2] : r[2];
      const f0 = wd.rev ? 1 - r[1] : r[0];
      const f1 = wd.rev ? 1 - r[0] : r[1];
      for (let j = Math.round(f0 * N); j < f1 * N && yachtSlots.length < 9; j += 22) {
        const p = PATH[((j % N) + N) % N];
        const off = p.w + 135 + hash(j, ri, 61) * 110;
        const x = p.x - p.ty * sd * off;
        const z = p.y + p.tx * sd * off;
        if (inLand(wd, x, z, -60)) continue;
        const sc = 0.8 + hash(j, ri, 63) * 0.45;
        const host = new THREE.Group();
        host.rotation.y = hash(j, ri, 64) * TAU;
        S.add(host);
        this.bobProps.push({ obj: host, x, z });
        yachtSlots.push({ host, sc: 7.8 * sc });
      }
    });

    if (yachtSlots.length) {
      this.loadProp('/models/hub/marina-yacht/')
        .then(src => {
          if (this.root !== S) return;
          for (const sl of yachtSlots) {
            const cl = src.clone(true);
            cl.scale.setScalar(sl.sc);
            cl.rotation.y = Math.PI / 2;
            cl.position.y = -2;
            sl.host.add(cl);
          }
        })
        .catch(() => {});
    }
  }

  public update(wd: World, ocean: OceanSystem, clock: number, bandT: number, camX: number, camZ: number): void {
    // Scroll turn-gate chevron banners subtly toward the turn direction
    this.archTexR.offset.x = -(clock * 0.45) % 1;
    this.archTexL.offset.x = (clock * 0.45) % 1;

    // Bob lane floats on exact water surface
    if (this.floatMesh) {
      const e = this.mTmp.elements;
      for (let i = 0; i < this.floats.length; i++) {
        const f = this.floats[i];
        this.mTmp.makeScale(f.s, f.s, f.s);
        e[12] = f.x;
        e[13] = ocean.waterY(wd, f.x, f.z, camX, camZ, clock) + f.s * 0.25;
        e[14] = f.z;
        this.floatMesh.setMatrixAt(i, this.mTmp);
      }
      this.floatMesh.instanceMatrix.needsUpdate = true;
    }

    // Bob sculpted apex turn buoys
    for (let i = 0; i < wd.turns.length; i++) {
      const g = wd.turns[i];
      const m = this.turnGroups[i];
      if (!m) continue;
      m.position.y = ocean.waterY(wd, g.x, g.y, camX, camZ, clock) - 1.5;
      m.rotation.z = g.wob * 0.45 * Math.sin(clock * 13);
      m.rotation.x = g.wob * 0.3 * Math.cos(clock * 11);
    }

    // Bob yachts
    for (const o of this.bobProps) {
      o.obj.position.set(o.x, ocean.waterY(wd, o.x, o.z, camX, camZ, clock) * 0.6 - 1, o.z);
      o.obj.rotation.x = Math.sin(clock * 0.9 + o.x) * 0.03;
    }

    // Drop start band on GO!
    if (this.startBand) {
      this.startBand.visible = bandT < 0.55;
      this.startBand.position.y = 5 - bandT * bandT * 220;
      this.startBand.rotation.z = bandT * 1.5;
    }
  }

  public clearSite(): void {
    if (!this.root) return;
    this.root.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.geometry && !(m.geometry.userData && m.geometry.userData.shared)) {
        m.geometry.dispose();
      }
      if ((o as THREE.InstancedMesh).isInstancedMesh) {
        (o as THREE.InstancedMesh).dispose();
      }
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (!mat) continue;
          if (!(m.geometry?.userData?.shared)) mat.dispose();
        }
      }
    });
    this.scene.remove(this.root);
    this.root = null;
    this.floats = [];
    this.floatMesh = null;
    this.turnGroups = [];
    this.bobProps = [];
    this.startBand = null;
  }

  public dispose(): void {
    this.clearSite();
    this.archTexL.dispose();
    this.archTexR.dispose();
    this.chkTex.dispose();
  }
}
