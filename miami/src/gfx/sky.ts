// The sky: a photograph of a real one, with its sun taken out and our own put in, so that light, shadow, glitter and disc agree. Drawn last, behind everything,
// and once more into the cubes that light the rest.
//
// A photograph is two files (tools/light/sky.py makes them): a small smooth picture in half floats, which carries the brightness and has no steps in it, and a large
// eight-bit one with what the clouds add to it. The shader multiplies them. Only the hour on screen is kept.
import * as THREE from 'three';
import { files, PROBE, U } from './common.ts';
import { type Hour } from './hours.ts';
import { type Part, type View } from './stage.ts';

export interface SkyPart extends Part {
  /** Our sun or moon on or off: the cubes are made without it. `lod` is how blurred the clouds are drawn, for small targets. */
  disc(on: boolean, lod?: number): void;
  /** Fetches the photograph for an hour ahead of time. True when it is already here. */
  fetch(h: Hour): true | Promise<unknown>;
}
const BW = 128, BH = 48;
interface Photo { name: string; base: THREE.DataTexture; clouds: THREE.Texture; span: number }

const VERT = /* glsl */`
varying vec3 vD;
void main(){
  vec4 p=vec4(position.xy,1.,1.);
  vec4 v=inverse(projectionMatrix)*p;
  vD=transpose(mat3(viewMatrix))*(v.xyz/v.w);
  gl_Position=vec4(p.xy,.9999999,1.); }`;

const FRAG = /* glsl */`
uniform sampler2D tBase,tClouds; uniform vec3 uSun,uSunCol,uGain,uCity,uSea,uAround; uniform vec4 uDisc,uTo; uniform float uSpan,uLod,uTime,uStars,uTurn; varying vec3 vD;
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
// Stars: the sky is cut into small cells on the sides of a cube, one star at most in each, few of them bright.
vec3 stars(vec3 d){
  vec3 a=abs(d); vec2 q; float f;
  if(a.x>=a.y&&a.x>=a.z){ q=d.yz/a.x; f=d.x>0.?0.:1.; } else if(a.y>=a.z){ q=d.xz/a.y; f=2.; } else { q=d.xy/a.z; f=d.z>0.?3.:4.; }
  vec2 g=q*74.,c=floor(g),px=vec2(length(dFdx(g)),length(dFdy(g))); vec3 r=h33(vec3(c,f*17.+3.));
  float w=max(max(px.x,px.y),.012), l=length(g-c-.25-r.xy*.5)/w;
  float m=pow(r.z,170.)*.75+pow(r.z,22.)*.05; m*=.75+.25*sin(uTime*(2.+r.x*5.)+r.y*40.);
  return mix(vec3(1.,.82,.62),vec3(.72,.85,1.),r.x)*m*exp(-l*l*1.5); }
void main(){
  vec3 d=normalize(vD); float h=max(d.y,0.), el=asin(min(h,1.))*.63662, v=2.*el/(1.+el), az=atan(d.z,d.x)*.159155-uDisc.w+.5;
  vec3 base=textureLod(tBase,vec2(az,v),0.).rgb;
  vec3 k=exp2((textureLod(tClouds,vec2(az+uTurn,v),uLod).rgb-.5)*uSpan);
  vec3 c=base*k*uGain;
  // Cloud is what is brighter or greyer than the clear air behind it.
  float cloud=smoothstep(1.02,1.9,dot(k,vec3(.33)));
  if(uStars>0.){
    float low=exp(-el*9.), to=.5+.5*dot(normalize(d.xz+1e-4),uTo.xy);
    c+=uCity*(low*(.35+.9*to*to)*(1.+1.6*cloud)+cloud*.18*to*(1.-el));
    if(uLod<.5) c+=stars(d)*uStars*(1.-smoothstep(.78,1.08,dot(k,vec3(.33))))*smoothstep(.02,.35,h); }
  float mu=dot(d,uSun); c*=mix(vec3(1.),uAround,exp(-max(1.-mu,0.)*24.));
  if(uDisc.x>0.&&mu>.5){
    // The angle to the middle of the disc, from the distance between the two directions: a cosine this close to 1 has no digits left.
    vec3 off=d-uSun; float a=length(off);
    c+=uSunCol*uDisc.z*(3.*exp(-a*55.)+.5*exp(-a*16.)+.12*exp(-a*4.));
    if(uDisc.y>.5&&uLod<.5){
      float w=max(fwidth(a),1e-5), in1=1.-smoothstep(uDisc.x-w,uDisc.x+w,a); float r=min(a/uDisc.x,1.);
      float face=1.-.35*r*r;
      if(uStars>.5){ vec3 s=normalize(cross(uSun,vec3(0.,1.,0.))); vec2 m=vec2(dot(off,s),off.y)/uDisc.x;
        face=1.-.42*smoothstep(.75,.1,length(m-vec2(-.25,.22)))-.3*smoothstep(.45,.05,length(m-vec2(.3,.35)))-.25*smoothstep(.4,.05,length(m-vec2(.1,-.3))); face*=.95; }
      c=mix(c,uSunCol*uTo.z*face,in1*(uStars>.5?1.-.6*cloud:1.)); } }
  // Below the horizon there is water: what lights a surface from under it. The last degree above it stays sky, so that no line shows where the drawn water ends.
  c=mix(c,uSea,smoothstep(.004,.09,-d.y));
  gl_FragColor=vec4(c,1.); }`;

export function makeSky(): SkyPart {
  const own = {
    tBase: { value: null as THREE.Texture | null }, tClouds: { value: null as THREE.Texture | null }, uSpan: { value: 5 }, uLod: { value: 0 }, uTurn: { value: 0 },
    uGain: { value: new THREE.Vector3(1, 1, 1) }, uCity: { value: new THREE.Vector3() }, uSea: { value: new THREE.Vector3() }, uAround: { value: new THREE.Vector3(1, 1, 1) },
      uStars: { value: 0 },
    uDisc: { value: new THREE.Vector4() },          // radius, on or off, glow, the sun's heading in turns
    uTo: { value: new THREE.Vector4(-1, 0, 10, 0) }, // the way to downtown, then how bright the disc is
  };
  const mat = new THREE.ShaderMaterial({ uniforms: { ...own, uSun: U.uSun, uSunCol: U.uSunCol, uTime: U.uTime }, vertexShader: VERT, fragmentShader: FRAG, depthWrite: false,
    side: THREE.DoubleSide });
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), sky = new THREE.Mesh(geo, mat);
  sky.layers.enable(PROBE); sky.renderOrder = 100; sky.frustumCulled = false;
  let here: Photo | null = null, want: Hour | null = null; const coming = new Map<string, Promise<Photo>>();

  const load = (name: string) => {
    let p = coming.get(name); if (p) return p;
    p = (async () => {
      const [raw, clouds] = await Promise.all([fetch(`${files.base}sky/${name}.bin`).then(r => { if (!r.ok) throw new Error(`sky/${name}.bin: ${r.status}`);
        return r.arrayBuffer(); }), new THREE.TextureLoader().loadAsync(`${files.base}sky/${name}.webp`)]);
      clouds.wrapS = THREE.RepeatWrapping; clouds.wrapT = THREE.ClampToEdgeWrapping; clouds.colorSpace = THREE.NoColorSpace; clouds.minFilter = THREE.LinearMipmapLinearFilter;
      clouds.generateMipmaps = true;
      return { name, clouds, ...smooth(raw) };
    })();
    coming.set(name, p); p.catch(e => { coming.delete(name); console.error('the sky did not load: ' + (e as Error).message); }); return p;
  };
  const put = (p: Photo, h: Hour) => {
    if (here && here !== p) { here.base.dispose(); here.clouds.dispose(); coming.delete(here.name); }
    here = p; own.tBase.value = p.base; own.tClouds.value = p.clouds; own.uSpan.value = 2 * p.span; dress(h);
  };
  // Everything about an hour that does not need the photograph, and the light on the world that does.
  const dress = (h: Hour) => {
    const s = h.sky; own.uGain.value.set(...s.tint).multiplyScalar(s.gain); own.uCity.value.set(...s.city); own.uAround.value.set(...s.near); own.uStars.value = s.stars;
    own.uDisc.value.set(s.size * Math.PI / 180, 1, s.glow, h.sun[0] / 360); own.uTo.value.z = s.disc; if (!s.disc) own.uDisc.value.x = 0;
    if (here) light(here.base, h, own.uGain.value, own.uSea.value);
  };
  const part: SkyPart = {
    name: 'sky', object: sky,
    fetch(h) { return here?.name === h.sky.file || load(h.sky.file); },
    disc(on, lod = 0) { own.uDisc.value.y = on ? 1 : 0; own.uLod.value = lod; },
    hour(h, stage) {
      want = h; if (here?.name === h.sky.file) { dress(h); return; }
      part.ready = load(h.sky.file).then(p => { if (want === h) { put(p, h); stage.fresh(); } }, () => { if (!here) { put(plain(), h); stage.fresh(); } });
    },
    update(v: View) {
      own.uTurn.value = Math.sin(v.t * .0021) * .035;
      // the clouds drift a dozen degrees one way and then back, about a pixel a second: they never leave the light they were taken in
      const x = -1650 - v.cam.position.x, z = 330 - v.cam.position.z, l = Math.hypot(x, z) || 1; own.uTo.value.x = x / l; own.uTo.value.y = z / l;
    },
  };
  return part;
}

function smooth(raw: ArrayBuffer): { base: THREE.DataTexture; span: number } {
  const u = new Uint16Array(raw), span = new Float32Array(raw, 0, 1)[0], d = new Uint16Array(BW * BH * 4), one = THREE.DataUtils.toHalfFloat(1);
  for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) { const a = 2 + 3 * (j * BW + i), b = 4 * ((BH - 1 - j) * BW + i); d[b] = u[a]; d[b + 1] = u[a + 1];
    d[b + 2] = u[a + 2]; d[b + 3] = one; } // the file starts at the top of the sky
  const base = new THREE.DataTexture(d, BW, BH, THREE.RGBAFormat, THREE.HalfFloatType); base.wrapS = THREE.RepeatWrapping; base.minFilter = base.magFilter = THREE.LinearFilter;
  base.needsUpdate = true; return { base, span };
}
/** A clear sky without a photograph, for when the files cannot be had. */
function plain(): Photo {
  const u = new Uint16Array(2 + BW * BH * 3), f = new Float32Array(u.buffer, 0, 1); f[0] = 1;
  for (let j = 0; j < BH; j++) { const v = 1 - (j + .5) / BH, s = v / (2 - v), k = Math.pow(1 - s, 3);
    for (let i = 0; i < BW; i++) [.45 + .75 * k, .7 + .6 * k, 1.15 + .4 * k].forEach((c, n) => { u[2 + 3 * (j * BW + i) + n] = THREE.DataUtils.toHalfFloat(c); }); }
  const clouds = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); clouds.needsUpdate = true; return { name: '', clouds, ...smooth(u.buffer) };
}

// Adds up the light of the whole sky and the water under it into nine numbers a colour, from which any surface can tell what reaches it (skyDiffuse in common.ts).
// Also sets `sea`, the colour of the water as a light from below: some sky mirrored, some sun and sky sent back up green.
function light(base: THREE.DataTexture, h: Hour, gain: THREE.Vector3, sea: THREE.Vector3) {
  const d = base.image.data as unknown as Uint16Array, g = [gain.x, gain.y, gain.z], half = THREE.DataUtils.fromHalfFloat, c = Array.from({ length: 9 }, () => [0, 0, 0]);
  const add = (x: number, y: number, z: number, w: number, l: number[]) => { const b = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y];
    for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) c[i][k] += b[i] * l[k] * w; };
  const az = h.sun[0] * Math.PI / 180, flat = [0, 0, 0], l = [0, 0, 0];
  for (let j = 0; j < BH; j++) {
    const at = (v: number) => v / (2 - v) * Math.PI / 2, e0 = at(j / BH), e1 = at((j + 1) / BH), e = (e0 + e1) / 2, w = (Math.sin(e1) - Math.sin(e0)) * 2 * Math.PI / BW,
      y = Math.sin(e), r = Math.cos(e);
    for (let i = 0; i < BW; i++) {
      const a = ((i + .5) / BW - .5) * 2 * Math.PI + az, o = 4 * (j * BW + i), city = Math.exp(-e / (Math.PI / 2) * 9) * .7;
      for (let k = 0; k < 3; k++) { l[k] = half(d[o + k]) * g[k] * 1.06 + h.sky.city[k] * city; flat[k] += l[k] * w * y / Math.PI; }
      add(Math.cos(a) * r, y, Math.sin(a) * r, w, l);
    }
  }
  const up = Math.sin(h.sun[1] * Math.PI / 180), water = [.025, .085, .085];
  const low = [0, 1, 2].map(k => flat[k] * (.08 + water[k]) + h.sunCol[k] * up * (.02 + water[k])); sea.set(low[0], low[1], low[2]);
  for (let j = 0; j < 12; j++) { const y0 = j / 12, y = -(y0 + 1 / 24), r = Math.sqrt(1 - y * y);
    for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * 2 * Math.PI; add(Math.cos(a) * r, y, Math.sin(a) * r, 2 * Math.PI / 24 / 12, low); } }
  // The weights of the first nine spherical harmonics, squared, times how much of each a matt surface keeps.
  const K = new Array(9).fill(0) as number[];
  K[0] = .282095 ** 2; K[1] = K[2] = K[3] = .488603 ** 2 * 2 / 3; K[4] = K[5] = K[7] = 1.092548 ** 2 / 4; K[6] = .315392 ** 2 / 4; K[8] = .546274 ** 2 / 4;
  for (let i = 0; i < 9; i++) U.uSh.value[i].set(c[i][0], c[i][1], c[i][2]).multiplyScalar(K[i]);
}
