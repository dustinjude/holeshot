import type { SprintFilm } from '../race/film.ts';
// Modern Three.js (0.187) ocean, sky dome, wake foam ribbon, racing-line chevrons, and spray particles.
// Uses the exact WAVE_GLSL equation from core.js (waveH) so skis sit directly on the simulated wave height.
import * as THREE from 'three';
import { TAU, VMAX, clamp, hash, waveH, guideLine, type World, type Ski } from '../race/core.generated.js';
import type { CoursePalette } from './palettes.ts';

const WAKE_SPREAD = 20;
const WAKE_FADE = 1.9;
const WAKE_MAX_VERTS = 10 * 44 * 12;
const GUIDE_N = 16;
const SPRAY_MAX = 13400;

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

function makeTurbulence(){
  const D=256, data=new Uint8Array(D*D*4), fade=(x:number)=>x*x*(3-2*x);
  const grid=(x:number,y:number,n:number)=>{
    const u=x*n/D,v=y*n/D,i=u|0,j=v|0,a=fade(u-i),b=fade(v-j);
    const k=(p:number,q:number)=>hash(p%n,q%n,218+n);
    return ((1-a)*k(i,j)+a*k(i+1,j))*(1-b)+((1-a)*k(i,j+1)+a*k(i+1,j+1))*b;
  };
  for(let y=0;y<D;y++) for(let x=0;x<D;x++){
    const i=(x+y*D)*4;
    data[i]=255*(.54*grid(x,y,4)+.29*grid(x,y,8)+.17*grid(x,y,16));
    data[i+1]=255*(.54*grid(x,y,16)+.3*grid(x,y,32)+.16*grid(x,y,64));
    data[i+2]=255*(.65*grid(x,y,64)+.35*hash(x,y,7)); data[i+3]=255;
  }
  const tex=new THREE.DataTexture(data,D,D,THREE.RGBAFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.magFilter=THREE.LinearFilter; tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true; tex.needsUpdate=true; return tex;
}

// The visible skyline and its reflection use one cylindrical projection.
const RANGE_GLSL = /* glsl */ `
uniform sampler2D uRange;
uniform float uHasRange;
uniform bool uDesert;
// Shared airlight keeps the reflected horizon aligned with the sky above it.
vec3 desertSky(float y, float s) {
  vec3 dusk = mix(uHor, vec3(0.13, 0.24, 0.35), smoothstep(0.07, 0.45, y));
  dusk = mix(dusk, uZen, smoothstep(0.31, 0.95, y));
  return dusk + vec3(1.,.45,.14) * (.36*pow(s,6.) + .72*pow(s,67.));
}
vec3 shoreline(vec3 view, vec3 sky, float blur) {
  if (uHasRange < 0.5) return sky;
  float az = atan(view.x, -view.z + 0.00001);
  float x = 1.0 - abs(mod(0.513 + az * 0.63661977, 2.0) - 1.0);
  float y = clamp(view.y, 0.0, 0.999);
  vec2 uv = vec2(x, clamp(0.069 + 2.77 * asin(y), 0.072, 0.997));
  vec3 rangeColor = texture2D(uRange, uv, blur).rgb;
  // The blue channel separates the original daylight sky from the ridgeline.
  // Restrict the matte to the height of the peaks to retain bright rock faces.
  float air = max(smoothstep(.158,.173,y),smoothstep(.08,.10,y)*smoothstep(.48,.62,rangeColor.b));
  float sunward = max(dot(view,uSun),0.);
  vec3 rock = rangeColor * vec3(1.04,.77,.66);
  rock += vec3(.012,.021,.036) + vec3(.16,.065,.021) * pow(sunward,12.);
  float haze = .035 + .055 * smoothstep(.067,.166,y);
  return mix(mix(rock,uHor,haze),sky,air);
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
  private drops = new Float32Array(SPRAY_MAX * 4);
  private seeds = Float32Array.from({length: 2480 * 7}, (_, i) => hash(i,54,178));
  private reflection = new THREE.WebGLRenderTarget(256, 512, {stencilBuffer:false});
  private mirrorCamera = new THREE.PerspectiveCamera();
  private flip = new THREE.Matrix4().makeScale(1,-1,1);
  private clearColor = new THREE.Color();
  private wakes = new WeakMap<Ski, WakeBuf>();
  private guideOffs: Float32Array | null = null;
  private guidePathRef: unknown = null;
  private range: THREE.Texture | null = null;
  private rangeReady = false;
  private havasu = false;
  private turbulence = makeTurbulence();
  private detTex: THREE.CanvasTexture;

  constructor(scene: THREE.Scene) {
    this.detTex = makeDetailTexture();
    const u: Record<string, THREE.IUniform> = {
      uMirror: { value: this.reflection.texture },
      uMirrorVP: { value: new THREE.Matrix4() },
      uMirrorMix: { value: 0 },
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
      uNoise: { value: this.turbulence },
      uRange: { value: null },
      uHasRange: { value: 0 },
      uDesert: { value: false },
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
uniform sampler2D uNoise;
${RANGE_GLSL}
uniform sampler2D uDet;
uniform vec2 uShore;
uniform float uChop, uAmp, uMirrorMix;
uniform sampler2D uMirror;
uniform mat4 uMirrorVP;
varying vec3 vW;
varying float vH;
void main(){
  vec3 V = cameraPosition - vW;
  float d = length(V);
  V /= max(d, 0.001);
  float fd = waveF(vW.xz);
  vec2 slope=waveG(vW.xz)*fd;
  vec2 p=vW.xz;
  // A short wind chop modulates the racing waves. Keep the height field shared
  // with the simulation and let only sub-grid wavelets change the optical normal.
  vec2 axis=mat2(.93969,.34202,-.34202,.93969)*p;
  vec2 l0=axis*vec2(.0047,.0071)+vec2(.0054,-.029)*uT;
  vec2 l1=axis.yx*vec2(.021,.0088)+vec2(.059,-.012)*uT;
  vec3 band0=texture2D(uDet,l0).rgb;
  vec3 band1=texture2D(uDet,l1+.065*band0.gr).rgb;
  vec3 band2=texture2D(uDet,axis*vec2(.029,.059)+.077*band1.rg+vec2(-.03,.127)*uT).rgb;
  vec3 micro=texture2D(uDet,axis*vec2(.051,.168)+.076*band2.rg+vec2(.056,-.32)*uT).rgb;
  vec3 f=texture2D(uNoise,axis*vec2(.003,.008)+.014*uT).rgb;
  vec3 grain=texture2D(uNoise,axis*vec2(.092,.18)+.068*band2.gb+vec2(.03,-.15)*uT).rgb;
  float wind=(.61+.48*f.g)*(.84+.46*uChop)*(1.-.28*smoothstep(150.,880.,d));
  vec2 chop=(band0.rg-.5)*.414+(band1.gr-.5)*.344+(band2.rg-.5)*.264+(micro.rg-.5)*.154;
  vec2 g=.81*slope+wind*(chop+vec2(grain.r-.5,grain.g-.5)*.104);
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float nv=clamp(dot(n,V),0.,1.);
  float fres=.023+.95*pow(1.-nv,4.85);
  vec3 R=reflect(-V,n);
  R.y=abs(R.y);
  float sd=clamp(dot(R,uSun),0.,1.);
  float wave=clamp(vH/uAmp,-1.,1.)*fd;
  float shore=uShore.y*(1.-smoothstep(0.,380.,p.x-uShore.x));
  float depth=clamp(.21+.19*nv+.28*wave+shore*.43+.27*(f.r-.5)+.22*(band1.b-.5),.0,1.);
  vec3 volume=mix(uDeep,uShal,depth);
  float scatter=max(0.,.38*wave+.36*dot(n,uSun)+.25*band0.b-.29);
  volume+=vec3(.039,.137,.146)*scatter;
  vec3 sky=uDesert ? desertSky(R.y,sd) : mix(uHor,uZen,pow(R.y,.48));
  vec3 env=shoreline(R,sky,1.2);
  float fac=clamp(.055+.71*pow(1.-nv,3.32)+.081*fres,0.,.896);
  vec3 col=mix(volume,env,fac);
  if(uMirrorMix>.5){
    vec4 mp=uMirrorVP*vec4(p.x,0.,p.y,1.);
    vec2 uv=mp.xy/mp.w*.5+.5;
    vec2 tangent=normalize(vec2(V.z,-V.x)+.00001);
    vec2 dv=vec2(dot(g,tangent)*.086,dot(g,V.xz)*.217+.0045*vH);
    uv+=dv*min(1.,180./max(1.,d));
    vec2 smear=vec2(.0024,.0054);
    vec4 image=texture2D(uMirror,clamp(uv,.001,.999))*.52+
      texture2D(uMirror,clamp(uv-smear,.001,.999))*.24+texture2D(uMirror,clamp(uv+smear,.001,.999))*.24;
    float mask=smoothstep(.001,.034,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    float mixK=clamp(fac*1.21+.081,0.,.753);
    col=mix(col,mix(volume,image.rgb,.89),image.a*mask*mixK);
  }
  float w=dot(band2.rgb,vec3(.38,.34,.28))+.39*(grain.b-.5);
  float sparkle=pow(sd,330.)*smoothstep(.48,.675,w);
  float flash=pow(sd,3600.)*1.43+pow(sd,105.)*.063+.72*sparkle;
  if (uDesert) {
    // Long glints on the low-angle wave facets and sharp flashes on the caps.
    float stripe=pow(max(0.,dot(normalize(R.xz+.00001),normalize(uSun.xz))),95.);
    col+=vec3(.44,.167,.036)*stripe*exp(-9.*abs(R.y-uSun.y));
    flash=flash*2.4+pow(sd,640.)*.73;
  }
  col+=uSunCol*flash;
  float crest=smoothstep(.46,.87,wave)*smoothstep(.46,.74,w+.28*(f.g-.5));
  col=mix(col,vec3(.79,.85,.865),min(.52,crest));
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
uniform sampler2D uNoise;
${RANGE_GLSL}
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
  float s = clamp(dot(d, uSun), 0.0, 1.0);
  if (uDesert) {
    // Sheared high cirrus with a slow, independent second layer of streamers.
    vec2 p = d.xz / (y+.13) * vec2(.069,.215) + vec2(.00095,.00018)*uT;
    vec3 wind = texture2D(uNoise,p).rgb;
    vec3 wisps = texture2D(uNoise,p*vec2(1.7,2.9)+.12*wind.rg+vec2(.00064,0.)*uT).rgb;
    float density = dot(wind,vec3(.41,.16,.06))+dot(wisps,vec3(.22,.11,.04));
    float cloud = smoothstep(.63-.21*uCloud,.72,density)*smoothstep(.12,.27,y);
    vec3 silk = mix(vec3(.50,.48,.49),vec3(1.74,.92,.41),pow(s,5.));
    col = mix(desertSky(y,s),silk,cloud*.60);
    float disc = 1.-smoothstep(.009,.013,length(d-uSun));
    col += uSunCol*(disc*8.+pow(s,4600.)*1.64+pow(s,460.)*.61)*(1.-.62*cloud);
    col = shoreline(d,col,0.);
  } else {
    col += uSunCol * (pow(s, 6.0) * 0.18 * exp(-y * 3.2));
    col += uSunCol * (pow(s, 2400.0) * 2.5 + pow(s, 180.0) * 0.36 + pow(s, 14.0) * 0.10);
    vec2 p = d.xz / (d.y + 0.16) * 1.5 + vec2(uT * 0.005, 0.0);
    float c = vn(p) * 0.55 + vn(p * 2.1 + 3.0) * 0.28 + vn(p * 4.3 + 7.0) * 0.17;
    float th = 0.74 - 0.24 * uCloud;
    float cm = smoothstep(th, th + 0.16, c) * smoothstep(0.01, 0.17, d.y);
    vec3 cCol = mix(mix(uHor, vec3(0.92, 0.96, 1.0), 0.72), mix(vec3(1.0, 0.99, 0.96), uSunCol, 0.32), clamp(0.45 + 0.55 * pow(s, 3.0), 0.0, 1.0));
    col = shoreline(d, mix(col, cCol, cm * 0.82), 0.0);
  }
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
        depthTest: true,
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
  float e = 1.0 - smoothstep(0.28, 1.0, abs(vA.y));
  float rail = smoothstep(0.45, 0.88, abs(vA.y)) * 0.35;
  float a = vA.x * e * (0.22 + 0.78 * smoothstep(0.36, 0.60, n + 0.14 * vA.x + rail));
  vec3 c = mix(vec3(0.75, 0.95, 1.0), vec3(0.96, 0.99, 1.0), clamp(vA.x * 0.75 + n * 0.35, 0.0, 1.0));
  gl_FragColor = vec4(fogged(c, distance(cameraPosition, vW)), a * 0.67);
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
    pg.setAttribute('aK', new THREE.BufferAttribute(this.drops, 4).setUsage(THREE.DynamicDrawUsage));
    pg.setDrawRange(0,0);
    this.spray = new THREE.Points(
      pg,
      new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
        uniform float uPx;attribute vec4 aK; varying vec3 vK;
        void main(){
          vec4 pos=viewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*pos;
          float d=aK.y*uPx/max(1.,-pos.z);
          gl_PointSize=clamp(d,1.05,52.);
          vK=vec3(aK.x*smoothstep(.13,1.,d)*smoothstep(4.,24.,-pos.z),aK.z,aK.w);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uNoise;uniform vec3 uSunCol;varying vec3 vK;
        void main(){
          vec2 a=gl_PointCoord-.5;
          float d=dot(a,a);if(d>.25)discard;
          float fine=step(.7,vK.z);
          float mask=1.-smoothstep(.0,.249,d);
          float k=1.;
          if(fine<.5){
            vec3 f=texture2D(uNoise,a*.42+vec2(vK.y,vK.y*.37)).rgb;
            k=.10+smoothstep(.34,.72,dot(f,vec3(.34,.39,.27))+.09*(.5-d));
            mask*=mask;
          }
          vec3 c=mix(vec3(.672,.766,.804),vec3(.968,.979,.977),.53*vK.y+.47*fine);
          c*=mix(vec3(1.),uSunCol,.41);
          gl_FragColor=vec4(c,mask*k*vK.x);
        }`,
      })
    );
    this.spray.frustumCulled = false;
    this.spray.renderOrder = 3;
    scene.add(this.spray);
  }

  public syncSite(wd: World, pal: CoursePalette): void {
    const u = this.uniforms;
    this.havasu = wd.site.id === 'havasu';
    u.uDesert.value = this.havasu;
    if (this.havasu && !this.range) {
      this.range = new THREE.TextureLoader().load(new URL('./havasu.jpg',import.meta.url).href, () => {
        this.rangeReady = true;
        u.uHasRange.value = this.havasu ? 1 : 0;
      });
      this.range.colorSpace = THREE.SRGBColorSpace;
      u.uRange.value = this.range;
    }
    u.uHasRange.value = this.havasu && this.rangeReady ? 1 : 0;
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

    this.wakes = new WeakMap();
    this.spray.geometry.setDrawRange(0,0);
    this.guidePathRef = null;
  }

  public waterY(wd: World, x: number, z: number, camX: number, camZ: number, clock: number): number {
    const d = Math.hypot(x - camX, z - camZ);
    const f = d < 900 ? 1 : d > 2800 ? 0 : 1 - (d - 900) / 1900;
    return f > 0 ? waveH(x, z, clock, wd.env.waves, false, wd.env.zones) * (f * f * (3 - 2 * f)) : 0;
  }

  // Project a reflected view through the same wind-distorted normals as the sky.
  mirror(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
         shadows: THREE.Group, active: boolean): void {
    const u = this.uniforms;
    u.uMirrorMix.value = 0;
    if (!active) return;
    const target = this.reflection, m = this.mirrorCamera;
    const tall = camera.aspect < 1;
    target.setSize(tall ? 256 : 512, tall ? 512 : 288);
    m.matrixAutoUpdate = false;
    m.matrix.copy(this.flip).multiply(camera.matrixWorld).multiply(this.flip);
    m.matrixWorld.copy(m.matrix);
    m.matrixWorldInverse.copy(m.matrix).invert();
    m.projectionMatrix.copy(this.flip).multiply(camera.projectionMatrix).multiply(this.flip);
    m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    u.uMirrorVP.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);
    const hidden = [this.water,this.sky,this.guide,this.wake,shadows,this.spray].filter(o=>o.visible);
    const old = gl.getRenderTarget(), alpha = gl.getClearAlpha();
    gl.getClearColor(this.clearColor);
    try {
      for (const o of hidden) o.visible = false;
      gl.setRenderTarget(target);
      gl.setClearColor(0,0);
      gl.render(scene,m);
    } finally {
      gl.setRenderTarget(old);
      gl.setClearColor(this.clearColor,alpha);
      for (const o of hidden) o.visible = true;
    }
    u.uMirrorMix.value = 1;
  }

  public updateEffects(
    wd: World,
    clock: number,
    dt: number,
    camX: number,
    camZ: number,
    showGuide: boolean,
    skiYs: Map<Ski, number>,
    film?: SprintFilm,
    detailed = false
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
      if (film) {
        const trail = wb;
        trail.m = 0;
        film.trail(wd.skis.indexOf(s), (x,z,h,time) => {
          const j = trail.m++;
          const c = Math.cos(h), b = Math.sin(h);
          trail.x[j] = x - c*(s.sh.S+1);
          trail.y[j] = z - b*(s.sh.S+1);
          trail.nx[j] = -b;
          trail.ny[j] = c;
          trail.t[j] = time;
        });
      } else if (s.v > 28 && s.air <= 0 && clock - wb.lastT >= 0.055) {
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

    // Ballistic droplets use the recorded clock, so a paused or rewound spray stays in place.
    const g = this.spray.geometry, positions = g.attributes.position, K = g.attributes.aK;
    const r = this.seeds, hi = detailed;
    let k = 0;
    for (const s of wd.skis) {
      const dist = Math.hypot(s.x-camX,s.y-camZ);
      if (s.v < 26 || dist > 560 || (film && !skiYs.has(s))) continue;
      const c=Math.cos(s.h),b=Math.sin(s.h),v=clamp((s.v-26)/157,0,1);
      const count=hi?(s.me?2450:dist<186?1060:dist<350?510:155):(s.me?1020:dist<200?405:165);
      const clear=s.air>0?Math.min(.65,s.air*2.05):0;
      const h0=(skiYs.get(s) ?? 0)+1.34,impact=clamp(s.soft/.3,0,1)*Math.min(1,s.land/60);
      for(let i=0;i<count&&k<SPRAY_MAX;i++){
        const j=i*7,side=i%2?1:-1;
        const bubble=r[j+5],fine=bubble>.7,jet=r[j+6]>.77;
        const u=(clock*(1.51+r[j])+.131*s.seed+r[j+1])%1;
        if(u<clear)continue;
        const scale=(1-side*s.lean*.7)*(1+.34*impact)*v;
        const age=u*(jet?.58:.51);
        const rate=.56+.54*r[j+3];
        const surf=1+.123*Math.cos((clock-age)*30+side*3.2+s.seed);
        const f=(jet?-17.5:3.1-r[j+2]*15.9)-age*s.v*(jet?.73+.29*r[j+3]:.38+.28*r[j+2]);
        const z=jet?(r[j+2]-.5)*(3.+age*36.):side*(s.sh.B*(.76+.16*r[j])+(4.7+Number(hi)*1.8+age*(32+31*r[j+3]))*age*2.8*scale+age*19.*scale);
        const p=jet?(.62+.42*r[j+4])*39*v:(.45+r[j+4]*.73)*scale*43*(2.-rate);
        const y=(jet?.7:1.31)+age*p*surf-87*age*age;
        if(y<.04)continue;
        const x=s.x+c*f-b*z,zz=s.y+b*f+c*z;
        const sz=fine?.074+.263*r[j+3]:.64+2.56*r[j+4]+5.5*u*u;
        const opacity=(fine?.88:.52)*v*(1-u*u)*(.76+.49*r[j+1])*(hi?1:1.24);
        positions.setXYZ(k,x,h0+y-(s.air>0?Math.max(0,s.z-s.hw):0),zz);
        K.setXYZW(k++,opacity,sz,r[j+3],bubble);
      }
    }
    this.spray.visible = k > 0;
    g.setDrawRange(0,k);
    for (const attr of [positions, K] as THREE.BufferAttribute[]) {
      attr.clearUpdateRanges();
      if (k) {
        attr.addUpdateRange(0, k * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }

  public dispose(): void {
    this.range?.dispose();
    this.turbulence.dispose();
    this.reflection.dispose();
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
