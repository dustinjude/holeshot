// Modern Three.js (0.187) ocean, sky dome, wake foam ribbon, racing-line chevrons, and spray particles.
// Uses the exact WAVE_GLSL equation from core.js (waveH) so skis sit directly on the simulated wave height.
import * as THREE from 'three';
import { TAU, VMAX, clamp, hash, waveH, guideLine, type World, type Ski } from '../race/core.generated.js';
import type { CoursePalette } from './palettes.ts';

const WAKE_SPREAD = 20;
const WAKE_FADE = 1.9;
const WAKE_MAX_VERTS = 10 * 44 * 12;
const GUIDE_N = 16;
const SPRAY_MAX = 1200;

const WAVE_GLSL = /* glsl */ `
uniform vec3 uWk[4];
uniform vec2 uWa[4];
uniform vec4 uZ[3];
uniform float uT;
float zoneG(vec2 p){
  float g = 1.0;
  for(int i=0;i<3;i++){
    vec2 d = p - uZ[i].xy;
    g += uZ[i].w * exp(-dot(d,d) * uZ[i].z);
  }
  return g;
}
float waveY(vec2 p){
  float h = 0.0;
  for(int i=0;i<4;i++){
    h += uWa[i].x * sin(uWk[i].x*p.x + uWk[i].y*p.y - uWk[i].z*uT + uWa[i].y);
  }
  return h * zoneG(p);
}
vec2 waveG(vec2 p){
  vec2 g = vec2(0.0);
  for(int i=0;i<4;i++){
    g += uWk[i].xy * (uWa[i].x * cos(uWk[i].x*p.x + uWk[i].y*p.y - uWk[i].z*uT + uWa[i].y));
  }
  return g * zoneG(p);
}
float waveF(vec2 p){
  return 1.0 - smoothstep(900.0, 2800.0, distance(p, cameraPosition.xz));
}
`;

const FOG_GLSL = /* glsl */ `
uniform vec3 uHor;
uniform float uFogD;
vec3 fogged(vec3 c, float d){
  return mix(c, uHor, 1.0 - exp(-uFogD * uFogD * d * d));
}
`;

function makeDetailTexture(): THREE.CanvasTexture {
  const n = 128;
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const x = c.getContext('2d')!;
  const im = x.createImageData(n, n);
  const w: Array<[number, number, number, number]> = [];
  const gx = new Float32Array(n * n);
  const gy = new Float32Array(n * n);
  const hh = new Float32Array(n * n);
  for (let i = 0; i < 18; i++) {
    const kx = Math.round((hash(i, 1, 77) - 0.5) * 18);
    const ky = Math.round((hash(i, 2, 77) - 0.5) * 18);
    if (!kx && !ky) continue;
    w.push([kx, ky, hash(i, 3, 77) * TAU, 1 / Math.pow(Math.hypot(kx, ky), 0.8)]);
  }
  let gm = 1e-6;
  let hm = 1e-6;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let a = 0;
      let b = 0;
      let h = 0;
      for (const q of w) {
        const p = (TAU * (q[0] * i + q[1] * j)) / n + q[2];
        const cs = Math.cos(p) * q[3];
        a += cs * q[0];
        b += cs * q[1];
        h += Math.sin(p) * q[3];
      }
      const k = j * n + i;
      gx[k] = a;
      gy[k] = b;
      hh[k] = h;
      gm = Math.max(gm, Math.abs(a), Math.abs(b));
      hm = Math.max(hm, Math.abs(h));
    }
  }
  for (let k = 0; k < n * n; k++) {
    im.data[k * 4] = 127.5 + (127.5 * gx[k]) / gm;
    im.data[k * 4 + 1] = 127.5 + (127.5 * gy[k]) / gm;
    im.data[k * 4 + 2] = 127.5 + (127.5 * hh[k]) / hm;
    im.data[k * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

function makeWaterGeo(): THREE.BufferGeometry {
  const rad = [0];
  const SEG = 84;
  const pos: number[] = [];
  const idx: number[] = [];
  let r = 0;
  while (r < 300) {
    r += 7;
    rad.push(r);
  }
  while (r < 10000) {
    r *= 1.11;
    rad.push(r);
  }
  for (const q of rad) {
    for (let j = 0; j < SEG; j++) {
      const a = (j / SEG) * TAU;
      pos.push(Math.cos(a) * q, 0, Math.sin(a) * q);
    }
  }
  for (let i = 0; i < rad.length - 1; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * SEG + j;
      const b = i * SEG + ((j + 1) % SEG);
      idx.push(a, a + SEG, b, b, a + SEG, b + SEG);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

interface WakeBuf {
  x: Float32Array;
  y: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  t: Float32Array;
  m: number;
  lastT: number;
}

export class OceanSystem {
  public readonly uniforms: Record<string, THREE.IUniform>;
  public readonly water: THREE.Mesh;
  public readonly sky: THREE.Mesh;
  public readonly wake: THREE.Mesh;
  public readonly guide: THREE.Mesh;
  public readonly spray: THREE.Points;

  private wp = new Float32Array(WAKE_MAX_VERTS * 3);
  private wa = new Float32Array(WAKE_MAX_VERTS * 2);
  private gp = new Float32Array(GUIDE_N * 12 * 3);
  private gc = new Float32Array(GUIDE_N * 12 * 4);
  private pp = new Float32Array(SPRAY_MAX * 3);
  private ps = new Float32Array(SPRAY_MAX);
  private pa = new Float32Array(SPRAY_MAX);
  private pv = new Float32Array(SPRAY_MAX * 3);
  private pl = new Float32Array(SPRAY_MAX);
  private pm = new Float32Array(SPRAY_MAX);
  private pz = new Float32Array(SPRAY_MAX * 2);
  private pk = new Float32Array(SPRAY_MAX);
  private pi = 0;
  private wakes = new WeakMap<Ski, WakeBuf>();
  private lastLands = new WeakMap<Ski, number>();
  private guideOffs: Float32Array | null = null;
  private guidePathRef: unknown = null;
  private detTex: THREE.CanvasTexture;

  constructor(scene: THREE.Scene) {
    this.detTex = makeDetailTexture();
    const u: Record<string, THREE.IUniform> = {
      uT: { value: 0 },
      uWk: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      uWa: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] },
      uZ: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] },
      uAmp: { value: 1 },
      uChop: { value: 0.25 },
      uCloud: { value: 0.5 },
      uDeep: { value: new THREE.Color('#073c60') },
      uShal: { value: new THREE.Color('#1eb2c2') },
      uZen: { value: new THREE.Color('#195ec0') },
      uHor: { value: new THREE.Color('#d6ecf2') },
      uSun: { value: new THREE.Vector3(-0.5, 0.52, -0.7).normalize() },
      uSunCol: { value: new THREE.Color('#fff4de') },
      uFogD: { value: 0.00021 },
      uDet: { value: this.detTex },
      uShore: { value: new THREE.Vector2(0, 0) },
      uPx: { value: 600 },
    };
    this.uniforms = u;

    // Ocean water (output linear color so renderer ACESFilmicToneMapping + sRGB encoding handles final tone curve!)
    this.water = new THREE.Mesh(
      makeWaterGeo(),
      new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.DoubleSide,
        vertexShader:
          WAVE_GLSL +
          /* glsl */ `
varying vec3 vW;
varying float vH;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vH = waveY(w.xz);
  w.y = vH * waveF(w.xz);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
        fragmentShader:
          WAVE_GLSL +
          FOG_GLSL +
          /* glsl */ `
uniform vec3 uDeep, uShal, uZen, uSun, uSunCol;
uniform sampler2D uDet;
uniform vec2 uShore;
uniform float uChop, uAmp;
varying vec3 vW;
varying float vH;
void main(){
  vec3 V = cameraPosition - vW;
  float d = length(V);
  V /= max(d, 0.001);
  float fd = waveF(vW.xz);
  vec2 g = waveG(vW.xz) * fd;
  vec3 t1 = texture2D(uDet, vW.xz * 0.0135 + vec2(uT * 0.048, uT * 0.032)).rgb;
  vec3 t2 = texture2D(uDet, vW.zx * 0.0044 + vec2(-uT * 0.022, uT * 0.015)).rgb;
  vec3 t3 = texture2D(uDet, vW.xz * 0.0310 + vec2(uT * 0.075, -uT * 0.045)).rgb;
  float nearM = 1.0 - smoothstep(220.0, 1150.0, d);
  g += ((t1.rg - 0.5) * 0.54 + (t2.rg - 0.5) * 0.78 + (t3.rg - 0.5) * 0.34 * nearM) * (0.46 + uChop);
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  float nv = max(dot(n, V), 0.0);
  float fres = 0.03 + 0.97 * pow(1.0 - nv, 4.6);
  vec3 R = reflect(-V, n);
  R.y = abs(R.y);
  vec3 sky = mix(uHor, uZen, pow(R.y, 0.52));
  float sh = uShore.y * smoothstep(560.0, 40.0, vW.x - uShore.x);
  float crest = clamp(vH / max(uAmp, 1.0), -1.0, 1.0);
  vec3 body = mix(uDeep, uShal, clamp(0.14 + 0.54 * nv * nv + 0.58 * sh + 0.16 * max(0.0, crest) * fd, 0.0, 1.0));
  float sss = pow(max(dot(V, -uSun), 0.0), 3.0) * 0.35 + max(0.0, crest) * 0.55;
  body += mix(uShal, vec3(0.08, 0.85, 0.82), 0.45) * clamp(sss * fd * (0.28 + 0.36 * uChop), 0.0, 0.42);
  vec3 col = mix(body, sky, fres * 0.86);
  float sd = max(dot(R, uSun), 0.0);
  col += uSunCol * (pow(sd, 560.0) * 2.2 + pow(sd, 64.0) * 0.30 + pow(sd, 14.0) * 0.08);
  float lace = t1.b * 0.52 + t2.b * 0.30 + t3.b * 0.18;
  float foam = (smoothstep(0.36, 0.90, crest) * smoothstep(0.45, 0.65, lace) * (0.35 + uChop * 1.15) + smoothstep(0.64, 0.82, lace) * uChop * 0.30) * fd;
  col = mix(col, vec3(0.92, 0.97, 1.0), clamp(foam, 0.0, 0.84));
  gl_FragColor = vec4(fogged(col, d), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      })
    );
    this.water.frustumCulled = false;
    this.water.renderOrder = -5;
    scene.add(this.water);

    // Coastal sky dome
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(5200, 24, 12),
      new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        vertexShader: /* glsl */ `
varying vec3 vD;
void main(){
  vD = position;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`,
        fragmentShader: /* glsl */ `
uniform vec3 uZen, uHor, uSun, uSunCol;
uniform float uT, uCloud;
varying vec3 vD;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main(){
  vec3 d = normalize(vD);
  float y = max(d.y, 0.0);
  vec3 col = mix(uHor, uZen, pow(y, 0.48));
  float s = max(dot(d, uSun), 0.0);
  col += uSunCol * (pow(s, 6.0) * 0.18 * exp(-y * 3.2));
  col += uSunCol * (pow(s, 2400.0) * 2.5 + pow(s, 180.0) * 0.36 + pow(s, 14.0) * 0.10);
  vec2 p = d.xz / (d.y + 0.16) * 1.5 + vec2(uT * 0.005, 0.0);
  float c = vn(p) * 0.55 + vn(p * 2.1 + 3.0) * 0.28 + vn(p * 4.3 + 7.0) * 0.17;
  float th = 0.74 - 0.24 * uCloud;
  float cm = smoothstep(th, th + 0.16, c) * smoothstep(0.01, 0.17, d.y);
  vec3 cCol = mix(mix(uHor, vec3(0.92, 0.96, 1.0), 0.72), mix(vec3(1.0, 0.99, 0.96), uSunCol, 0.32), clamp(0.45 + 0.55 * pow(s, 3.0), 0.0, 1.0));
  col = mix(col, cCol, cm * 0.82);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      })
    );
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    // Aerated wake foam ribbons riding the exact wave surface
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.BufferAttribute(this.wp, 3).setUsage(THREE.DynamicDrawUsage));
    wg.setAttribute('aA', new THREE.BufferAttribute(this.wa, 2).setUsage(THREE.DynamicDrawUsage));
    this.wake = new THREE.Mesh(
      wg,
      new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.DoubleSide,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader:
          WAVE_GLSL +
          /* glsl */ `
attribute vec2 aA;
varying vec2 vA;
varying vec3 vW;
void main(){
  vec4 w = vec4(position, 1.0);
  w.y = waveY(w.xz) * waveF(w.xz) + 0.45;
  vA = aA;
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
        fragmentShader:
          FOG_GLSL +
          /* glsl */ `
uniform sampler2D uDet;
varying vec2 vA;
varying vec3 vW;
void main(){
  float n = texture2D(uDet, vW.xz * 0.025).b * 0.58 + texture2D(uDet, vW.zx * 0.074).b * 0.42;
  float e = smoothstep(1.0, 0.28, abs(vA.y));
  float rail = smoothstep(0.45, 0.88, abs(vA.y)) * 0.35;
  float a = vA.x * e * (0.22 + 0.78 * smoothstep(0.36, 0.60, n + 0.14 * vA.x + rail));
  vec3 c = mix(vec3(0.75, 0.95, 1.0), vec3(0.96, 0.99, 1.0), clamp(vA.x * 0.75 + n * 0.35, 0.0, 1.0));
  gl_FragColor = vec4(fogged(c, distance(cameraPosition, vW)), a * 0.82);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      })
    );
    this.wake.frustumCulled = false;
    this.wake.renderOrder = -4;
    scene.add(this.wake);

    // Rider-aid racing-line chevrons
    const gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.BufferAttribute(this.gp, 3).setUsage(THREE.DynamicDrawUsage));
    gg.setAttribute('aC', new THREE.BufferAttribute(this.gc, 4).setUsage(THREE.DynamicDrawUsage));
    this.guide = new THREE.Mesh(
      gg,
      new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.DoubleSide,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        vertexShader:
          WAVE_GLSL +
          /* glsl */ `
attribute vec4 aC;
varying vec4 vC;
void main(){
  vec4 w = vec4(position, 1.0);
  w.y = waveY(w.xz) * waveF(w.xz) + 0.55;
  vC = aC;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
        fragmentShader: /* glsl */ `
varying vec4 vC;
void main(){ gl_FragColor = vC; }`,
      })
    );
    this.guide.frustumCulled = false;
    this.guide.renderOrder = -4;
    scene.add(this.guide);

    // Spray particles
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('aS', new THREE.BufferAttribute(this.ps, 1).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('aA', new THREE.BufferAttribute(this.pa, 1).setUsage(THREE.DynamicDrawUsage));
    this.spray = new THREE.Points(
      pg,
      new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
attribute float aS, aA;
uniform float uPx;
varying float vA;
void main(){
  vec4 mv = viewMatrix * vec4(position, 1.0);
  float d = max(1.0, -mv.z);
  float ps = aS * uPx / d;
  vA = aA * clamp(0.093 * d / max(aS, 0.1), 0.25, 1.0);
  gl_PointSize = min(ps, uPx * 0.20);
  gl_Position = projectionMatrix * mv;
}`,
        fragmentShader: /* glsl */ `
varying float vA;
void main(){
  float r = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(0.95, 0.985, 1.0, vA * smoothstep(0.5, 0.12, r));
}`,
      })
    );
    this.spray.frustumCulled = false;
    this.spray.renderOrder = 3;
    scene.add(this.spray);
  }

  public syncSite(wd: World, pal: CoursePalette): void {
    const u = this.uniforms;
    (u.uDeep.value as THREE.Color).set(pal.deep);
    (u.uShal.value as THREE.Color).set(pal.shal);
    (u.uZen.value as THREE.Color).set(pal.zen);
    (u.uHor.value as THREE.Color).set(pal.hor);
    (u.uSun.value as THREE.Vector3).set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
    (u.uSunCol.value as THREE.Color).set(pal.sunCol || '#fff4de');
    u.uFogD.value = pal.fog;
    u.uCloud.value = pal.cloud;
    u.uChop.value = 0.15 + wd.site.chop;
    (u.uShore.value as THREE.Vector2).set(wd.site.shore ? wd.site.shore.x + 250 : 0, wd.site.shore ? 1 : 0);

    const wv = wd.env.waves;
    let amp = 0;
    const wk = u.uWk.value as THREE.Vector3[];
    const wa = u.uWa.value as THREE.Vector2[];
    for (let i = 0; i < 4; i++) {
      const w = wv[i];
      if (w) {
        wk[i].set(w[0], w[1], w[2]);
        wa[i].set(w[3], w[4]);
        amp += w[3];
      } else {
        wk[i].set(0, 0, 0);
        wa[i].set(0, 0);
      }
    }
    u.uAmp.value = Math.max(1, amp);

    const uz = u.uZ.value as THREE.Vector4[];
    for (let i = 0; i < 3; i++) {
      const z = (wd.env.zones || [])[i];
      if (z) uz[i].set(z[0], z[1], 1 / (z[2] * z[2]), z[3]);
      else uz[i].set(0, 0, 1, 0);
    }

    this.pa.fill(0);
    this.ps.fill(0);
    this.pl.fill(0);
    this.guidePathRef = null;
  }

  public waterY(wd: World, x: number, z: number, camX: number, camZ: number, clock: number): number {
    const d = Math.hypot(x - camX, z - camZ);
    const f = d < 900 ? 1 : d > 2800 ? 0 : 1 - (d - 900) / 1900;
    return f > 0 ? waveH(x, z, clock, wd.env.waves, false, wd.env.zones) * (f * f * (3 - 2 * f)) : 0;
  }

  private emitSpray(x: number, y: number, z: number, vx: number, vy: number, vz: number, s0: number, s1: number, life: number, a: number): void {
    const i = (this.pi = (this.pi + 1) % SPRAY_MAX);
    this.pp[i * 3] = x;
    this.pp[i * 3 + 1] = y;
    this.pp[i * 3 + 2] = z;
    this.pv[i * 3] = vx;
    this.pv[i * 3 + 1] = vy;
    this.pv[i * 3 + 2] = vz;
    this.pz[i * 2] = s0;
    this.pz[i * 2 + 1] = s1;
    this.pl[i] = 1;
    this.pm[i] = life;
    this.pk[i] = a;
  }

  public updateEffects(
    wd: World,
    clock: number,
    dt: number,
    camX: number,
    camZ: number,
    showGuide: boolean,
    skiYs: Map<Ski, number>
  ): void {
    this.uniforms.uT.value = clock;
    this.water.position.set(camX, 0, camZ);

    // 1. Wakes
    const P = this.wp;
    const A = this.wa;
    let n = 0;
    const L = 2.4;
    for (const s of wd.skis) {
      let wb = this.wakes.get(s);
      if (!wb) {
        wb = {
          x: new Float32Array(42),
          y: new Float32Array(42),
          nx: new Float32Array(42),
          ny: new Float32Array(42),
          t: new Float32Array(42),
          m: 0,
          lastT: -9,
        };
        this.wakes.set(s, wb);
      }
      if (s.v > 28 && s.air <= 0 && clock - wb.lastT >= 0.055) {
        wb.lastT = clock;
        const c = Math.cos(s.h);
        const sn = Math.sin(s.h);
        const m = Math.min(wb.m, 41);
        for (let i = m; i > 0; i--) {
          wb.x[i] = wb.x[i - 1];
          wb.y[i] = wb.y[i - 1];
          wb.nx[i] = wb.nx[i - 1];
          wb.ny[i] = wb.ny[i - 1];
          wb.t[i] = wb.t[i - 1];
        }
        wb.x[0] = s.x - c * (s.sh.S + 1);
        wb.y[0] = s.y - sn * (s.sh.S + 1);
        wb.nx[0] = -sn;
        wb.ny[0] = c;
        wb.t[0] = clock;
        wb.m = m + 1;
      }
      while (wb.m > 0 && clock - wb.t[wb.m - 1] > L) wb.m--;
      for (let i = 0; i < wb.m - 1 && n < WAKE_MAX_VERTS - 12; i++) {
        const u0 = clamp((clock - wb.t[i]) / L, 0, 1);
        const u1 = clamp((clock - wb.t[i + 1]) / L, 0, 1);
        const w0 = 4 + WAKE_SPREAD * Math.pow(u0, 0.6);
        const w1 = 4 + WAKE_SPREAD * Math.pow(u1, 0.6);
        const a0 = Math.pow(1 - u0, WAKE_FADE);
        const a1 = Math.pow(1 - u1, WAKE_FADE);
        const q: Array<[number, number, number, number]> = [
          [wb.x[i] + wb.nx[i] * w0, wb.y[i] + wb.ny[i] * w0, a0, 1],
          [wb.x[i] - wb.nx[i] * w0, wb.y[i] - wb.ny[i] * w0, a0, -1],
          [wb.x[i + 1] + wb.nx[i + 1] * w1, wb.y[i + 1] + wb.ny[i + 1] * w1, a1, 1],
          [wb.x[i + 1] - wb.nx[i + 1] * w1, wb.y[i + 1] - wb.ny[i + 1] * w1, a1, -1],
          [wb.x[i], wb.y[i], a0, 0],
          [wb.x[i + 1], wb.y[i + 1], a1, 0],
        ];
        for (const k of [0, 4, 2, 2, 4, 5, 4, 1, 5, 5, 1, 3]) {
          P[n * 3] = q[k][0];
          P[n * 3 + 1] = 0;
          P[n * 3 + 2] = q[k][1];
          A[n * 2] = q[k][2];
          A[n * 2 + 1] = q[k][3];
          n++;
        }
      }
    }
    const wg = this.wake.geometry;
    wg.setDrawRange(0, n);
    (wg.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (wg.attributes.aA as THREE.BufferAttribute).needsUpdate = true;

    // 2. Guide chevrons along core.js racing line
    this.guide.visible = showGuide && wd.pl.out <= 0;
    if (this.guide.visible) {
      if (this.guidePathRef !== wd.path) {
        this.guidePathRef = wd.path;
        this.guideOffs = guideLine(wd.path, wd.turns, wd.N);
      }
      const go = this.guideOffs!;
      const N = wd.N;
      const path = wd.path;
      let gn = 0;
      for (let k = 0; k < GUIDE_N; k++) {
        const j = (wd.pl.idx + 5 + k * 3) % N;
        const p0 = path[j];
        const q0 = path[(j - 1 + N) % N];
        const q1 = path[(j + 1) % N];
        const o0 = go[(j - 1 + N) % N];
        const o1 = go[(j + 1) % N];
        const o = go[j];
        const ex = q1.x - q1.ty * o1 - q0.x + q0.ty * o0;
        const ey = q1.y + q1.tx * o1 - q0.y - q0.tx * o0;
        const el = Math.hypot(ex, ey) || 1;
        const px = p0.x - p0.ty * o;
        const py = p0.y + p0.tx * o;
        const tx = ex / el;
        const ty = ey / el;

        const pulse = 0.78 + 0.22 * Math.sin(clock * 6.5 - k * 0.65);
        const a = 0.74 * pulse * Math.min(1, k / 1.8) * Math.min(1, (GUIDE_N - k) / 4.5);
        const col: [number, number, number] = p0.c > 0 ? [1, 0.82, 0.18] : p0.c < 0 ? [1, 0.28, 0.22] : [0.35, 0.94, 1];
        const w = Math.min(34, p0.w * 0.22);
        const T: [number, number] = [px + tx * 18, py + ty * 18];
        const T2: [number, number] = [px + tx * 4, py + ty * 4];
        for (const sd of [-1, 1]) {
          const L1: [number, number] = [px - ty * sd * w - tx * 13, py + tx * sd * w - ty * 13];
          const L2: [number, number] = [L1[0] + tx * 13, L1[1] + ty * 13];
          for (const q of [T, L2, L1, T, L1, T2]) {
            this.gp[gn * 3] = q[0];
            this.gp[gn * 3 + 1] = 0;
            this.gp[gn * 3 + 2] = q[1];
            this.gc[gn * 4] = col[0];
            this.gc[gn * 4 + 1] = col[1];
            this.gc[gn * 4 + 2] = col[2];
            this.gc[gn * 4 + 3] = a;
            gn++;
          }
        }
      }
      const gg = this.guide.geometry;
      gg.setDrawRange(0, gn);
      (gg.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (gg.attributes.aC as THREE.BufferAttribute).needsUpdate = true;
    }

    // 3. Spray particles (roost + carve sheets + landing burst)
    if (dt > 0) {
      for (const s of wd.skis) {
        const dx = s.x - camX;
        const dz = s.y - camZ;
        if (dx * dx + dz * dz > 1300 * 1300) continue;
        const c = Math.cos(s.h);
        const sn = Math.sin(s.h);
        const q = Math.min(1, s.v / VMAX);
        const y = skiYs.get(s) ?? 0;
        const prevLand = this.lastLands.get(s) ?? s.lands;
        if (s.lands !== prevLand) {
          this.lastLands.set(s, s.lands);
          const count = Math.min(26, Math.round(8 + s.land * 0.4));
          for (let k = 0; k < count; k++) {
            const ang = (k / count) * TAU + (Math.random() - 0.5) * 0.3;
            const spd = 25 + Math.random() * (25 + s.land * 0.9);
            this.emitSpray(
              s.x + Math.cos(ang) * 7,
              y + 1,
              s.y + Math.sin(ang) * 7,
              s.vx * 0.35 + Math.cos(ang) * spd,
              22 + Math.random() * (18 + s.land * 0.5),
              s.vy * 0.35 + Math.sin(ang) * spd,
              5,
              19,
              0.42 + Math.random() * 0.25,
              0.55
            );
          }
        }
        if (s.air <= 0 && s.v > 45) {
          // Pump rooster tail
          if (Math.random() < dt * (24 + 34 * q * s.thr)) {
            this.emitSpray(
              s.x - c * (s.sh.S + 2),
              y + 1.5,
              s.y - sn * (s.sh.S + 2),
              s.vx * 0.2 - c * (30 + 60 * q),
              12 + 22 * q * s.thr + Math.random() * 8,
              s.vy * 0.2 - sn * (30 + 60 * q),
              3.6,
              14,
              0.32 + Math.random() * 0.2,
              0.44
            );
          }
          // Carve wall spray on outside chine
          if (Math.abs(s.lean) > 0.35 && Math.random() < dt * 55 * Math.abs(s.lean)) {
            const out = s.lean > 0 ? -1 : 1;
            const nx = -sn * out;
            const ny = c * out;
            this.emitSpray(
              s.x - c * 4 + nx * s.sh.B,
              y + 1,
              s.y - sn * 4 + ny * s.sh.B,
              s.vx * 0.3 + nx * (45 + 55 * q),
              18 + 20 * q,
              s.vy * 0.3 + ny * (45 + 55 * q),
              4.2,
              16,
              0.36 + Math.random() * 0.2,
              0.52
            );
          }
        }
      }

      for (let i = 0; i < SPRAY_MAX; i++) {
        if (this.pl[i] <= 0) continue;
        this.pl[i] -= dt / Math.max(0.05, this.pm[i]);
        if (this.pl[i] <= 0) {
          this.pa[i] = 0;
          this.ps[i] = 0;
          continue;
        }
        this.pv[i * 3 + 1] -= 95 * dt;
        this.pp[i * 3] += this.pv[i * 3] * dt;
        this.pp[i * 3 + 1] += this.pv[i * 3 + 1] * dt;
        this.pp[i * 3 + 2] += this.pv[i * 3 + 2] * dt;
        const u = 1 - this.pl[i];
        this.ps[i] = this.pz[i * 2] + (this.pz[i * 2 + 1] - this.pz[i * 2]) * u;
        this.pa[i] = this.pk[i] * Math.sin(Math.min(1, u * 4) * Math.PI * 0.5) * this.pl[i];
      }
      const pg = this.spray.geometry;
      (pg.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (pg.attributes.aS as THREE.BufferAttribute).needsUpdate = true;
      (pg.attributes.aA as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  public dispose(): void {
    this.detTex.dispose();
    this.water.geometry.dispose();
    (this.water.material as THREE.Material).dispose();
    this.sky.geometry.dispose();
    (this.sky.material as THREE.Material).dispose();
    this.wake.geometry.dispose();
    (this.wake.material as THREE.Material).dispose();
    this.guide.geometry.dispose();
    (this.guide.material as THREE.Material).dispose();
    this.spray.geometry.dispose();
    (this.spray.material as THREE.Material).dispose();
  }
}
