// Everything thrown up by the skis and boats: jets, the sheets that peel off a hull, crowns, bursts, drops and a little mist.
//
// Four draw calls. Nothing that flies is moved by the CPU: it writes where, when and how fast a thing was thrown into a ring of slots, and the vertex shader
// works out where that is by now (gravity, drag, wind).
//   sheets  curved grids. Each point of a sheet left the hull a known time ago, so the grid is the flight of the water itself and bends with the ski's path.
//   bits    pictures of torn water (public/spray/burst.webp) that fly, stretch along their way and fall apart into drops.
//   drops   thousands of tiny streaks without a picture.
//   mist    a few faint wisps, for the glow against the sun and the rainbow with it.
// The pictures hold one value: how long each pixel of water lasts. A threshold that rises with age tears film into threads and threads into drops.
import * as THREE from 'three';
import { COMMON, files, U, withShared } from './common.ts';
import { makeLens } from './lens.ts';
import { type Part, type Shock, type View } from './stage.ts';
import { type Sea } from '../core/sea.ts';
import { clamp, smooth, type Boat, type Craft, type Water } from '../core/types.ts';
import { type World } from '../core/world.ts';

const DROPS = 7168, BITS = 640, MIST = 56, SHEETS = 40;      // slots in each ring
const ACROSS = 28, ALONG = 9;                                // a sheet's grid: along the hull, and out along the flight
const { sin, cos, min, max, abs, sqrt, hypot, random, PI } = Math;
/** A number about 0, mostly within 1 of it. */
const bell = () => (random() + random() + random()) * 1.15 - 1.725;

// ---- shaders ----------------------------------------------------------------------------------------------------------------------------------------------

// Flight, and light. Light is worked out once a corner: every piece of spray is small.
const FLY = /* glsl */`
uniform vec3 uWind,uCamV; uniform vec2 uPix;
// Where something thrown from p at speed v is after t seconds, when the air holds it back at rate k. vel is its speed then.
vec3 fly(vec3 p,vec3 v,float t,float k,float g,out vec3 vel){ vec3 w=uWind-vec3(0.,g/k,0.); float e=exp(-k*t); vel=w+(v-w)*e; return p+w*t+(v-w)*((1.-e)/k); }
varying vec3 vSun,vTop,vLow,vAir,vRay; varying float vClear;
void light(vec3 w){
  vSun=uSunCol*sunPast(w,vec3(0.,1.,0.)); vTop=skyDiffuse(vec3(0.,1.,0.)); vRay=w-cameraPosition; vLow=skyDiffuse(normalize(vec3(-vRay.x,-.35,-vRay.z)));
  vAir=haze(vec3(0.),w); vClear=haze(vec3(1.),w).g-vAir.g; }`;
const LIT = /* glsl */`
varying vec3 vSun,vTop,vLow,vAir,vRay; varying float vClear;
// How strongly drops throw the sun on toward the eye: hardly at all from the side, very much when it stands behind them.
float onward(float c){ float a=1.6-1.549*c; return min(.1/(a*sqrt(a)),1.5); }
// White water: light that has bounced about inside it (soft, follows the surface a little) and light that went nearly straight through (only where it is thin).
// lit is how much of the sun gets to this part of the cloud of spray, 0 to 1.
vec3 white(vec3 n,float thick,float lit){
  vec3 v=normalize(vRay); float c=dot(v,uSun),l=dot(n,uSun);
  vec3 sun=vSun*((.22+.52*max(l*.6+.4,0.))*(.25+.75*lit)*(.7+.3*thick)+onward(c)*exp(-thick*2.6)*(.4+.6*lit)),sky=mix(vLow,vTop,n.y*.5+.5);
    sky=mix(sky,vec3(dot(sky,vec3(.3,.5,.2))),.22);
  return sun+sky*(.98-.34*thick)*(.7+.3*lit); }
// The bow stands 42 degrees from the point opposite the sun.
vec3 bow(){ float a=acos(clamp(-dot(normalize(vRay),uSun),-1.,1.))*57.3; vec3 q=(vec3(42.6,41.2,39.8)-a)/1.15; return exp(-q*q); }
vec4 done(vec3 c,float a){ return vec4(c*vClear*a+vAir*a,a); }`;

const DROP_V = COMMON + FLY + /* glsl */`
attribute vec4 a,b,c; varying vec3 vS; varying vec2 vL; varying float vA,vG;
void main(){ // a: where and when, b: how fast and how long it lives, c: radius, drag + how sunlit, delay before it shows + its own number, height of the water under it
  float t=uTime-a.w,wait=floor(c.z)*.01,own=fract(c.z),drag=mod(c.y,2.); gl_Position=vec4(2.,2.,2.,1.); vA=0.; if(t<wait||t>b.w) return;
  vL=vec2(floor(c.y*.5)/64.,fract(own*7.3)*.75); vec3 vel,w=fly(a.xyz,b.xyz,t,drag,9.81,vel); if(w.y<c.w-.25) return;
  vec4 e=viewMatrix*vec4(w,1.); float z=-e.z; if(z<.45) return;
  vec3 m=mat3(viewMatrix)*(vel-uCamV); vec2 d=m.xy+e.xy/z*m.z; float s=length(d); vec2 ax=s>.01?d/s:vec2(1.,0.);
  // never thinner than a pixel and a bit: it fades instead, so nothing flickers
  float px=z*uPix.x,r=min(c.x,z*.0026),q=max(r,px*.72),l=min(min(s*.0048,.22)*.5*(.5+own),q*5.);
  vS=vec3(position.x*(q+l)/q,position.y,l/q); e.xy+=ax*position.x*(q+l)+vec2(-ax.y,ax.x)*position.y*q; gl_Position=projectionMatrix*e;
  vA=min(1.,r*r/(q*q)*1.25)*pow(q/(q+l),.45)*smoothstep(.45,2.2,z)*(1.-smoothstep(.8,1.,t/b.w)); if(vA<.02){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vG=own>.80?(own-.80)*5.:0.; light(w); }`;
const DROP_F = COMMON + LIT + /* glsl */`
varying vec3 vS; varying vec2 vL; varying float vA,vG;
void main(){ // a drop caught moving is thickest in the middle and thins out to both ends
  float e=vS.x/(1.+vS.z),k=min(1.,vS.z*.6)*e*e,d=length(vec2(max(abs(vS.x)-vS.z,0.),vS.y/(1.-.62*k))),a=vA*smoothstep(1.,.5,d)*(1.-.75*k); if(a<.01) discard;
  vec3 c=white(vec3(0.,.35-vS.y*.5,0.),vL.y,vL.x)+vSun*vG*1.6*exp(-d*d*5.); gl_FragColor=done(c,a); }`;

const BIT_V = COMMON + FLY + /* glsl */`
attribute vec4 a,b,c,d; varying vec2 vUv; varying vec4 vD; varying vec3 vX,vY,vN; varying float vL;
void main(){ // c: size, growth a second, which picture + its own number, height of the water. d: how solid + how sunlit, drag, delay, tilt
  float t=uTime-a.w; gl_Position=vec4(2.,2.,2.,1.); if(t<d.z||t>b.w) return;
  vec3 vel,w=fly(a.xyz,b.xyz,t,d.y,9.81,vel); vec4 e=viewMatrix*vec4(w,1.); float z=-e.z,age=(t-d.z)/(b.w-d.z); if(z<.8) return;
  vec3 m=mat3(viewMatrix)*(vel-uCamV); vec2 g=m.xy+e.xy/z*m.z; float s=length(g); vec2 ax=s>.01?g/s:vec2(1.,0.); { float q=d.w;
    ax=mat2(cos(q),sin(q),-sin(q),cos(q))*ax; }
  float S=min(c.x*(1.+c.y*t),z*.16),L=S*(1.+min(s*.0062/c.x,.9)); vec2 ay=vec2(-ax.y,ax.x)*(fract(c.z*7.13)>.5?1.:-1.); vec2 o=ax*position.x*L+ay*position.y*S; e.xy+=o;
    gl_Position=projectionMatrix*e;
  mat3 back=transpose(mat3(viewMatrix)); vX=back*vec3(ax,0.); vY=back*vec3(ay,0.); vN=back*vec3(0.,0.,1.); float id=floor(c.z);
    vUv=(vec2(mod(id,4.),3.-floor(id/4.))+position.xy*.5+.5)/4.;
  vD=vec4(mix(id<3.5?.10:.24,.88,pow(age,.7)),mod(d.x,2.)*smoothstep(.8,2.,z)*(1.-smoothstep(.75,1.,age)),w.y+vY.y*position.y*S+vX.y*position.x*L-c.w,age);
    vL=floor(d.x*.5)/64.; light(w); }`;
const BIT_F = COMMON + LIT + /* glsl */`
uniform sampler2D tBurst; varying vec2 vUv; varying vec4 vD; varying vec3 vX,vY,vN; varying float vL;
void main(){ vec4 p=texture(tBurst,vUv); float a=smoothstep(vD.x,vD.x+.20,p.r)*vD.y*smoothstep(-.06,.10,vD.z); if(a<.01) discard;
  vec2 q=(p.gb-.5)*2.; vec3 n=normalize(vX*q.x+vY*q.y+vN*.9+vec3(0.,.35,0.)); float thick=smoothstep(vD.x,vD.x+.55,p.r);
  vec3 r=normalize(vRay),h=normalize(uSun-r); vec3 c=white(n,thick,vL)+vSun*pow(max(dot(n,h),0.),60.)*2.2+vSun*bow()*.10; gl_FragColor=done(c,a*mix(.40,1.,thick)); }`;

const MIST_V = COMMON + FLY + /* glsl */`
attribute vec4 a,b,c,d; varying vec2 vUv; varying vec4 vD;
void main(){ float t=uTime-a.w; gl_Position=vec4(2.,2.,2.,1.); if(t<0.||t>b.w) return; vec3 vel,w=fly(a.xyz,b.xyz,t,d.y,.9,vel); vec4 e=viewMatrix*vec4(w,1.);
  float z=-e.z; if(z<1.6) return;
  float S=min(c.x*(1.+c.y*t),z*.30),r=d.w,age=t/b.w; vec2 o=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*vec2(1.35,.8); e.xy+=o*S; gl_Position=projectionMatrix*e;
    vUv=position.xy;
  vD=vec4(mod(d.x,2.)*smoothstep(0.,.12,age)*(1.-age)*(1.-age)*smoothstep(1.6,5.,z),c.z,z,S); light(w); }`;
const MIST_F = COMMON + LIT + /* glsl */`
uniform sampler2D tSheet; uniform highp sampler2D tPrevZ; uniform vec2 uNearFar; varying vec2 vUv; varying vec4 vD;
void main(){ float q=1.-dot(vUv,vUv); if(q<=0.) discard; float f=textureLod(tSheet,vUv*.17+vD.y,3.2).r*.55+textureLod(tSheet,vUv*.42-vD.y,2.6).r*.45;
  float zb=texelFetch(tPrevZ,ivec2(gl_FragCoord.xy),0).r; zb=uNearFar.x*uNearFar.y/(uNearFar.y-zb*(uNearFar.y-uNearFar.x));
  float a=vD.x*q*q*smoothstep(.22,.62,f+q*.16)*smoothstep(0.,vD.w*.8,zb-vD.z); if(a<.003) discard; vec3 c=white(vec3(0.,.4,0.),.12,.8)+vSun*bow()*.55;
    gl_FragColor=done(c,a); }`;

const SHEET_V = COMMON + FLY + /* glsl */`
attribute vec4 i0,i1,i2,i3,i4,i5,i6,i7,i8; varying vec4 vP,vQ; varying vec3 vN,vT; varying vec2 vEnds;
// i0 where the hull was at the time in w. i1 its speed (east, south), how fast it turns, its heading. i2, i3 the ends of the line the water leaves from
// (ahead, height, right) and the
// youngest and oldest water in the sheet, seconds. i4, i5 how fast it leaves at both ends (ahead, up, right), and how far the line and the speed bulge
// sideways between them.
// i6 bulge upward, how much water, how white, own number. i7 age of the oldest and of the youngest water there is, how far the pattern has run, how fast it
// runs. i8 pattern across, life, drag.
vec3 at(float s,float r,out float tau){
  tau=mix(i2.w,i3.w,r); float q=uTime-tau-i0.w,h=i1.w+i1.z*q,m=i1.z*q*.5,b=4.*s*(1.-s),run=i7.z-tau*i7.w;
    vec2 c=vec2(cos(h),sin(h)),o=i0.xz+mat2(cos(m),sin(m),-sin(m),cos(m))*i1.xy*q;
  vec3 l=mix(i2.xyz,i3.xyz,s),v=mix(i4.xyz,i5.xyz,s)+vec3(0.,i6.x,i5.w)*b; l.z+=i4.w*b;
  // some of it is thrown harder: that is what makes fingers
  float n=noise2(vec2(s*5.+i6.w*17.,run*1.7)),f=noise2(vec2(s*15.+i6.w*31.,run*2.9)); v*=vec3(.94+.12*n,.55+.65*n+.34*f,.72+.42*n+.22*f);
  vec3 vel; return fly(vec3(o.x+c.x*l.x-c.y*l.z,l.y,o.y+c.y*l.x+c.x*l.z),vec3(c.x*v.x-c.y*v.z,v.y,c.y*v.x+c.x*v.z),tau,i8.z,9.81,vel); }
void main(){ float s=position.x,r=position.y,t,u; vec3 w=at(s,r,t),e=at(s+.035,r,u)-w,d=at(s,r+.08,u)-w; vN=normalize(cross(d,e)+vec3(0.,1e-5,0.));
  vT=normalize(d+vec3(0.,1e-5,0.));
  vP=vec4(s*i8.x+i6.w*3.7,i7.z-t*i7.w,t/i8.y,i6.y); vQ=vec4(i6.z,length(w-cameraPosition),i7.x-t,t-i7.y); vEnds=vec2(s,r); light(w);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const SHEET_F = COMMON + LIT + /* glsl */`
uniform sampler2D tSheet; varying vec4 vP,vQ; varying vec3 vN,vT; varying vec2 vEnds;
// stretched along the flight: fingers, not lace
void main(){ vec2 u=vP.xy; u.x+=(noise2(vP.xy*vec2(2.3,1.1))-.5)*.35; vec4 p=texture(tSheet,u*vec2(1.,.42)),q=texture(tSheet,u*vec2(3.7,1.5)+.37);
  float f=p.r*.48+q.r*.52,age=clamp(vP.z,0.,1.);
  float end=min(vEnds.x,1.-vEnds.x),th=.02+.30*noise2(vec2(vEnds.x*2.2+vP.x*.13,vP.y*.55))+.80*pow(age,.8)*.85+(1.-vP.w)*.40+.55*(1.-smoothstep(0.,.20,end))+
    .5*(1.-smoothstep(.0,.05,vQ.z))+.5*(1.-smoothstep(0.,.03,vQ.w));
  float film=smoothstep(th,th+.17,f); if(film<.01||vQ.z<0.||vQ.w<0.) discard;
    float rim=1.-smoothstep(th+.05,th+.30,f),near=smoothstep(.7,2.2,vQ.y)*smoothstep(0.,.05,vEnds.y);
  vec3 v=normalize(vRay),n=vN*(dot(vN,v)>0.?-1.:1.); vec2 g=(p.gb-.5)*1.5+(q.gb-.5)*.9; vec3 side=normalize(cross(vT,vN));
    n=normalize(n+(side*g.x+vT*g.y)*(.9-.35*vQ.x));
  float w=clamp(vQ.x+rim*.28+age*age*.85+smoothstep(.6,.95,f)*.25,0.,1.),F=.03+.97*pow(1.-min(abs(dot(n,v)),1.),5.),thick=smoothstep(th,th+.6,f);
  vec3 h=normalize(uSun-v); float gl=pow(max(dot(n,h),0.),140.)*7.+pow(max(dot(n,h),0.),24.)*.5; vec3 R=reflect(v,n); R.y=abs(R.y);
  vec3 glass=skyAt(R,2.5)*F+vec3(.10,.20,.19)*(vTop+vSun*(.35+onward(dot(v,uSun))*1.4)); float ga=clamp(.20+F*.8,0.,.85);
  vec3 c=mix(glass/ max(ga,.2)*.55,white(n,thick*.9,mix(.45,1.,q.r)),w); float a=film*mix(ga,mix(.42,.93,thick),w)*near; vec4 o=done(c,a);
    o.rgb+=vSun*gl*film*near*vClear*(1.-w*.6); gl_FragColor=o; }`;

// ---- the pictures -----------------------------------------------------------------------------------------------------------------------------------------

// Loads a picture of how long water lasts, and works out from it which way the water's surface faces (green, blue). Its smaller copies keep the thin bright
// threads, which plain averaging would lose: spray far away must not melt into fog.
async function water(name: string, wrap: boolean) {
  const img = new Image(); img.src = files.base + 'spray/' + name; await img.decode();
  const n = img.width, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, n, n).data; let f = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f[(n - 1 - y) * n + x] = px[4 * (y * n + x)];
  const mips: { data: Uint8Array<ArrayBuffer>; width: number; height: number }[] = [];
  for (let m = n; m >= 1; m >>= 1) {
    const d = new Uint8Array(4 * m * m), k = 1.6 * Math.min(4, n / m); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
      const i = y * m + x, l = y * m + ((x + m - 1) % m), r = y * m + ((x + 1) % m), u = ((y + 1) % m) * m + x, b = ((y + m - 1) % m) * m + x; d[4 * i] = f[i];
      d[4 * i + 1] = clamp(128 + (f[l] - f[r]) * k, 0, 255); d[4 * i + 2] = clamp(128 + (f[b] - f[u]) * k, 0, 255); d[4 * i + 3] = 255; }
    mips.push({ data: d, width: m, height: m }); const h = m >> 1; if (!h) break; const q = new Float32Array(h * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const i = 2 * y * m + 2 * x, a = f[i], b = f[i + 1], e = f[i + m], o = f[i + m + 1];
      q[y * h + x] = (a + b + e + o) * .15 + max(a, b, e, o) * .4; } f = q;
  }
  const out = new THREE.DataTexture(mips[0].data, n, n, THREE.RGBAFormat); out.mipmaps = mips as unknown as THREE.DataTexture['mipmaps']; out.generateMipmaps = false;
    out.minFilter = THREE.LinearMipmapLinearFilter; out.magFilter = THREE.LinearFilter;
  out.wrapS = out.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; out.anisotropy = wrap ? 4 : 1; out.needsUpdate = true; return out;
}

// ---- slots ------------------------------------------------------------------------------------------------------------------------------------------------

/** A ring of slots on the graphics card. New things overwrite the oldest; only what changed is sent. */
class Ring {
  readonly data: Float32Array<ArrayBuffer>; readonly mesh: THREE.Mesh; readonly buf: THREE.InstancedInterleavedBuffer; private at = 0; private from = 0;
    private fresh = 0;
  private r1 = { start: 0, count: 0 }; private r2 = { start: 0, count: 0 }; readonly n: number; readonly w: number;
  constructor(n: number, names: string[], mat: THREE.Material, order: number) {
    this.n = n; this.w = names.length * 4; this.data = new Float32Array(n * this.w); for (let i = 0; i < n; i++) this.data[i * this.w + 3] = -1e6;
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, this.w, 1); this.buf.setUsage(THREE.DynamicDrawUsage); const g = new THREE.InstancedBufferGeometry();
      g.instanceCount = n;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      names.forEach((s, i) => g.setAttribute(s, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
  }
  /** The place in `data` to write the next one. */
  next() { const i = this.at * this.w; if (++this.at === this.n) this.at = 0; if (this.fresh < this.n) this.fresh++; return i; }
  send() {
    if (!this.fresh) return; const w = this.w, u = this.buf.updateRanges, end = this.from + this.fresh; u.length = 0;
    this.r1.start = this.from * w; this.r1.count = (min(end, this.n) - this.from) * w; u.push(this.r1); if (end > this.n) { this.r2.start = 0;
      this.r2.count = (end - this.n) * w; u.push(this.r2); }
    this.buf.needsUpdate = true; this.from = this.at; this.fresh = 0;
  }
}

/** What is known about one ski from picture to picture. */
interface Mem { jetOn: number; jetOff: number; hullOn: number; hullOff: number; run: number[]; load: number[]; push: number; debt: number[]; slap: number;
  seed: number }
const memory = (): Mem => ({ jetOn: -9, jetOff: -9, hullOn: -9, hullOff: -9, run: [0, 0, 0], load: [0, 0], push: 0, debt: [0, 0, 0, 0, 0, 0], slap: -9,
  seed: random() });
/** A one-off sheet in flight: 36 numbers as the shader wants them, when it began, how long the water kept coming, and how long it lasts. */
interface Burst { d: Float32Array; t: number; feed: number; life: number }

export function makeSpray(sea: Sea, world: World): Part {
  void world; const own = { uWind: { value: new THREE.Vector3(cos(sea.wind) * 3.2, 0, sin(sea.wind) * 3.2) }, uCamV: { value: new THREE.Vector3() }, uPix: {
    value: new THREE.Vector2(.002, 0) }, tSheet: { value: null as THREE.Texture | null }, tBurst: { value: null as THREE.Texture | null } };
  const mat = (vertexShader: string, fragmentShader: string) => new THREE.ShaderMaterial({
    uniforms: withShared(own), vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const G = new THREE.Group(), drops = new Ring(DROPS, ['a', 'b', 'c'], mat(DROP_V, DROP_F), 204), bits = new Ring(BITS, ['a', 'b', 'c', 'd'], mat(BIT_V, BIT_F), 203),
    mist = new Ring(MIST, ['a', 'b', 'c', 'd'], mat(MIST_V, MIST_F), 201);
  // The sheets are few, so they are simply written anew every picture.
  const sd = new Float32Array(SHEETS * 36), sb = new THREE.InstancedInterleavedBuffer(sd, 36, 1), sg = new THREE.InstancedBufferGeometry();
    sb.setUsage(THREE.DynamicDrawUsage); const sr = { start: 0, count: 0 }; let sn = 0;
  { const P: number[] = [], I: number[] = []; for (let j = 0; j <= ALONG; j++) for (let i = 0; i <= ACROSS; i++) P.push(i / ACROSS, Math.pow(j / ALONG, 1.25), 0);
    for (let j = 0; j < ALONG; j++) for (let i = 0; i < ACROSS; i++) { const a = j * (ACROSS + 1) + i, b = a + ACROSS + 1; I.push(a, a + 1, b, b, a + 1, b + 1);
    } sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setIndex(I);
    for (let i = 0; i < 9; i++) sg.setAttribute('i' + i, new THREE.InterleavedBufferAttribute(sb, 4, i * 4)); sg.instanceCount = 0; }
  const sheets = new THREE.Mesh(sg, mat(SHEET_V, SHEET_F)); sheets.frustumCulled = false; sheets.renderOrder = 202; G.add(mist.mesh, sheets, bits.mesh, drops.mesh);
  const lens = makeLens(), bursts: Burst[] = Array.from({ length: 12 }, () => ({ d: new Float32Array(36), t: -9, feed: .1, life: 0 })); let nextBurst = 0;
  const mem: Mem[] = [], boatRun = new Map<number, number>(), W: Water & { p?: number } = { y: 0, sx: 0, sz: 0, vy: 0, p: 0 }; let last = -1, T = 0, DT = 0;
    const camWas = new THREE.Vector3();
  const seaY = (x: number, z: number) => { sea.at(x, z, W, 1); return W.y; };

  // The writers. Positions in the world, `back` is how long ago within this picture it was thrown.
  const drop = (x: number, y: number, z: number, vx: number, vy: number, vz: number, back: number, life: number, r: number, drag: number, wait: number, floor: number,
    lit = .8) => {
    const d = drops.data, i = drops.next(); d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = T - back; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life;
      d[i + 8] = r; d[i + 9] = Math.floor(lit * 63) * 2 + drag; d[i + 10] = Math.floor(wait * 100) + random() * .999; d[i + 11] = floor; };
  const put = (R: Ring, x: number, y: number, z: number, vx: number, vy: number, vz: number, back: number, life: number, size: number, grow: number, pic: number,
    solid: number, drag: number, wait: number, floor: number, tilt: number, lit = .8) => {
    const d = R.data, i = R.next(); d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = T - back; d[i + 4] = vx; d[i + 5] = vy; d[i + 6] = vz; d[i + 7] = life;
      d[i + 8] = size; d[i + 9] = grow; d[i + 10] = pic + random() * .999; d[i + 11] = floor; d[i + 12] = Math.floor(lit * 63) * 2 + solid; d[i + 13] = drag;
      d[i + 14] = wait; d[i + 15] = tilt; };
  /** One picture out of a row of the atlas. */ const pic = (row: number) => row * 4 + ((random() * 4) | 0);
  /** How many to throw this picture when `rate` a second are due; what is left over waits for the next. */
  const due = (m: Mem, k: number, rate: number) => { const v = m.debt[k] + rate * DT, n = v | 0; m.debt[k] = v - n; return n; };

  // The ski being worked on: its middle, heading, own axes and speeds, now.
  let X = 0, Z = 0, VX = 0, VZ = 0, C = 1, S = 0, YAW = 0, TURN = 0;
  const A = { x: 0, y: 0, z: 0 }; /** A spot on the hull (ahead, right, up) in the world. */
  const spot = (c: Craft, a: number, b: number, e: number) => { const ct = cos(c.pitch), st = sin(c.pitch), cp = cos(c.roll), sp = sin(c.roll), u1 = e * cp - b * sp,
    ahead = ct * a - st * u1, right = b * cp + e * sp; A.x = X + C * ahead - S * right; A.y = c.y + st * a + ct * u1; A.z = Z + S * ahead + C * right; };
  const sheet = (d: Float32Array, o: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, young: number, old: number, va: number, ua: number,
    ra: number, vb: number, ub: number, rb: number, fold: number, bulge: number, rise: number, much: number, white: number, seed: number, most: number, least: number,
    run: number, rate: number, tiles: number, life: number, drag: number) => {
    d[o] = X; d[o + 1] = 0; d[o + 2] = Z; d[o + 3] = T; d[o + 4] = VX; d[o + 5] = VZ; d[o + 6] = TURN; d[o + 7] = YAW; d[o + 8] = ax; d[o + 9] = ay; d[o + 10] = az;
      d[o + 11] = young; d[o + 12] = bx; d[o + 13] = by; d[o + 14] = bz; d[o + 15] = old;
    d[o + 16] = va; d[o + 17] = ua; d[o + 18] = ra; d[o + 19] = fold; d[o + 20] = vb; d[o + 21] = ub; d[o + 22] = rb; d[o + 23] = bulge; d[o + 24] = rise;
      d[o + 25] = much; d[o + 26] = white; d[o + 27] = seed; d[o + 28] = most; d[o + 29] = least; d[o + 30] = run; d[o + 31] = rate; d[o + 32] = tiles;
      d[o + 33] = life; d[o + 34] = drag; d[o + 35] = 0; };
  /** How sunlit the part of a jet is that flies `r` to the right of its middle and `u` above it: the sun comes in from its own side. */
  const sunny = (r: number, u: number) => { const s = U.uSun.value, l = hypot(r, u) || 1;
    return clamp(.5 + .5 * ((-S * r * s.x + C * r * s.z) + u * s.y) / l * min(1, l * 9), 0, 1); };
  const slot = () => sn < SHEETS ? 36 * sn++ : -1;

  // One ski for one picture. `k` is how much of the full show it gets: 1 for the player, less with distance. `draw` is false while the past is being filled in.
  function ski(c: Craft, m: Mem, k: number, draw: boolean) {
    const v = max(0, c.speed), v1 = smooth(4, 30, v), wet = c.air < .03, fine = k > .3, big = k > .3 ? 1 : k > .1 ? 1.5 : 2.4; // far away: fewer, larger pieces
    // The jet. It stops as the pump sucks air and comes back with a kick.
    const J = wet ? c.throttle : 0, on = J > .07; if (on && m.jetOff >= m.jetOn) m.jetOn = T - DT; if (!on && m.jetOn > m.jetOff) m.jetOff = T - DT;
      const kick = on ? 1 + .5 * max(0, 1 - (T - m.jetOn) / .5) : 0; m.push += ((on ? J : 0) - m.push) * min(1, DT * 10);
    const out = 9 + 25 * m.push, turn = c.steer * .40, up = clamp(.15 + .07 * m.push - c.pitch * .35, .08, .30) + (1 - v1) * .10; spot(c, -1.55, 0, -.1);
      const nx = A.x, nz = A.z, ns = seaY(nx, nz), ny = max(A.y, ns + .04);
    // straight back is -(C, S); turning right swings the jet to the right, which is (-S, C)
    if (on) {
      const n = due(m, 0, 4800 * k * J * kick);
      for (let i = 0; i < n; i++) { const b = random() * DT, e = up - .07 + random() * .10 + abs(bell()) * .11 * (random() < .3 ? 1.8 : 1), w = turn + bell() * .12,
        s = out * (.62 + random() * .45), f = -cos(w) * s * cos(e), r = sin(w) * s * cos(e);
        drop(nx - VX * b, ny + bell() * .04, nz - VZ * b, VX + C * f - S * r, s * sin(e), VZ + S * f + C * r, b, .45 + random() * .75,
        (.003 + .009 * random() ** 4) * big, .55 + random() * .7, .012 + random() * .05, ns, sunny(w - turn, e - up)); }
      const q = due(m, 1, (fine ? 150 : 90 * sqrt(k)) * (.35 + .65 * J) * kick);
      for (let i = 0; i < q; i++) { const b = random() * DT, e = up + bell() * .08 + .03, w = turn + bell() * .085, s = out * (.72 + random() * .3),
        f = -cos(w) * s * cos(e), r = sin(w) * s * cos(e); put(bits, nx - VX * b, ny, nz - VZ * b, VX + C * f - S * r, s * sin(e), VZ + S * f + C * r, b,
        .34 + random() * .4, (.15 + .13 * random()) * big, 3.2, pic(random() < .62 ? 0 : random() < .5 ? 3 : 2), .5 + .4 * J, 1.1, 0, ns, bell() * .12,
        sunny(w - turn, e - up)); }
      const f = due(m, 2, 9 * min(1, k * 1.6) * J * kick); for (let i = 0; i < f; i++) { const b = random() * DT, a = .1 + random() * .25, s = out * .8;
        put(mist, nx - VX * b + (VX - C * s) * a, ny + s * .13 * a + .1, nz - VZ * b + (VZ - S * s) * a, (VX - C * s) * .3, 1.1 + random(), (VZ - S * s) * .3, b,
        1.1 + random() * .8, .45 + random() * .3, 1.1, random() * 9, .10, 1.6, 0, ns, bell() * .5); }
    }
    m.run[0] = (m.run[0] + out / 2.6 * DT) % 4096;
    if (draw && (on || T - m.jetOff < .3) && k > .04) { const o = slot(), y = ny - .02, s = out * cos(up), h = out * sin(up), a = turn - .10, b = turn + .10,
      w = (on ? .45 + .35 * J : .6); if (o >= 0) sheet(sd, o, -1.5, y, -.075, -1.5, y, .075, 0, .24, v - cos(a) * s, h * .7, sin(a) * s, v - cos(b) * s, h * .7,
      sin(b) * s, 0, 0, h * .55, w, .85, m.seed, T - m.jetOn, on ? 0 : T - m.jetOff, m.run[0], out / 2.6, 1.0, .20, .9); }

    // The hull. Water leaves along the chine on each side, more on the side the hull is being pushed toward: the outside of a turn, the leading side of a slide.
    if (wet && m.hullOff >= m.hullOn) m.hullOn = T - DT; if (!wet && m.hullOn > m.hullOff) m.hullOff = T - DT;
      const g = c.vyaw * v / 9.81, stern = c.slide - c.vyaw * .9, rel = max(4, v * .62), rate = rel / 1.8; m.run[1] = (m.run[1] + rate * DT) % 4096;
      if (v < 2.5) return;
    for (let q = 0; q < 2; q++) {
      const R = q ? 1 : -1, want = clamp(max(0, -g * R) * .42 + max(0, stern * R) * .13 + max(0, c.roll * R) * .22 + max(0, c.load - 1.15) * .16, 0, 1.5) * smooth(3,
        14, v); m.load[q] += (want - m.load[q]) * min(1, DT * 9); const L = m.load[q], away = v1 * (.42 + .2 * min(1, v / 34)) + L * .62; if (away < .05) continue;
      const front = .95 - .5 * v1 - .28 * L, lift = 1 + 1.5 * v1 + 5.6 * L, wide = 1.6 + 4.2 * v1 + 4.6 * L, lead = v * (.52 - .10 * min(1, L)),
        life = .20 + .10 * v1 + .36 * min(1, L), much = min(1, .48 + away * .75);
      const x0 = X + C * front - S * R * .44, z0 = Z + S * front + C * R * .44, x1 = X - C * .95 - S * R * .56, z1 = Z - S * .95 + C * R * .56,
        y0 = fine || draw ? seaY(x0, z0) : ns, y1 = fine ? seaY(x1, z1) : ns;
      if (draw && k > .04) { const o = slot(); if (o >= 0) sheet(sd, o, front, y0 - .01, R * .44, -.95, y1 - .01, R * .56, 0, life, lead * 1.06, lift * .75,
        R * wide * .85, lead * .7, lift * .55, R * wide * .42, 0, R * wide * .15, lift * .30, wet ? much : m.load[q] + .5, .06 + .3 * min(1, L), m.seed + q * .37,
        T - m.hullOn, wet ? 0 : T - m.hullOff, m.run[1], rate, 2.6, life, .8); }
      if (!wet) continue;
      const n = due(m, 3 + q, (820 * v1 + 2000 * L) * k); for (let i = 0; i < n; i++) {
        const b = random() * DT, s = random(), a = front + (-.95 - front) * s, r = .44 + .12 * s, h = .72 + random() * .62, z = 1 - .5 * s,
        f = lead * (.80 + random() * .3), u = lift * h * z * (.8 + .5 * random()), e = R * wide * h * z * (.7 + .4 * random());
        drop(X + C * a - S * R * r - VX * b, y0 + (y1 - y0) * s, Z + S * a + C * R * r - VZ * b, C * f - S * e, u, S * f + C * e, b, .4 + random() * .7 + L * .3,
        (.003 + .010 * random() ** 4) * big, .5 + random() * .8, life * (.25 + random() * .55), y0); }
      if (random() < DT * (40 * v1 + 95 * L) * (fine ? 1 : sqrt(k))) { const b = random() * DT, s = random(), a = front + (-.95 - front) * s,
        f = lead * (.9 + random() * .2), h = (.75 + random() * .45) * (1 - .45 * s);
        put(bits, X + C * a - S * R * .5 - VX * b, y0 + (y1 - y0) * s, Z + S * a + C * R * .5 - VZ * b, C * f - S * R * wide * h, lift * h * 1.05,
        S * f + C * R * wide * h, b, life * 1.2 + .25 + random() * .3 + L * .15, (.11 + .12 * random() + .07 * L) * big, 1.5,
        pic(random() < .16 + L * .3 ? 1 : random() < .6 ? 2 : 3), .8, .9, life * .35, y0, bell() * .3); }
      if (L > .3 && random() < DT * 9 * L * min(1, k * 2)) put(mist, X - C * .5 - S * R * 1.4, y0 + .5, Z - S * .5 + C * R * 1.4, C * lead * .6 - S * R * wide * .5,
        lift * .35, S * lead * .6 + C * R * wide * .5, 0, 1.2 + random(), .6 + random() * .4, .9, random() * 9, .12, 1.8, 0, y0, bell() * .4);
    }
  }
  const pose = (c: Craft, x: number, z: number, vx: number, vz: number, yaw: number) => { X = x; Z = z; VX = vx; VZ = vz; YAW = yaw; TURN = c.vyaw; C = cos(yaw);
    S = sin(yaw); };

  // A one-off sheet: water keeps coming for `feed` seconds, then the whole of it flies on by itself.
  const burst = (feed: number, life: number) => { const b = bursts[nextBurst]; nextBurst = (nextBurst + 1) % bursts.length; b.t = T; b.feed = feed; b.life = life;
    return b.d; };
  function knock(h: Shock, v: View) {
    const s = v.skis[h.ski]; if (!s) return; const c = s.craft, d = hypot(c.x - v.cam.position.x, c.z - v.cam.position.z),
      k = d < 25 ? 1 : d < 90 ? .4 : d < 250 ? .12 : 0; if (!k) return; const m = mem[h.ski]; pose(c, c.x, c.z, c.vx, c.vz, c.yaw); const sp = max(0, c.speed);
      let f = h.force;
    if (h.kind === 'slap') { if (T - m.slap < .28 || f < .34) return; f = .06 + (f - .34) * .5; m.slap = T; } else if (f < .05) return;
    if (h.kind === 'land' || h.kind === 'slap' || h.kind === 'stuff') { // a crown all round the hull, more to the front when the nose goes in
      const nose = h.kind === 'stuff' ? 1 : 0, flat = h.kind === 'slap' ? 1 : 0, y = h.y, up = 1.3 + 5.4 * f, wide = 1.6 + 5 * f, lead = sp * .62,
        front = flat ? 1.1 : 1.45, back = flat ? -.3 : -1.6, life = .34 + .5 * f;
      if (k > .3) for (let R = -1; R < 2; R += 2) sheet(burst(.05 + .10 * f, life), 0, front, y - .03, R * .1, back, y - .03, R * .35, 0, 1,
        lead + 1.4 + 2 * f + nose * 3, up * (.8 + nose * .5), R * wide * .35, lead - 1.5 - 1.5 * f, up * .85, R * wide * .55, R * .42, R * wide * .55, up * .30,
        .55 + .45 * f, .5, random(), 9, 0, 0, 8, 3.6, life, .8);
      const n = 420 * f * k; for (let i = 0; i < n; i++) { const a = random() * 2 * PI, q = .55 + random() * .75, ca = cos(a), sa = sin(a), px = ca * 1.35 - .1,
        pz = sa * .5, vf = lead + ca * wide * .5 * q, vr = sa * wide * q;
        drop(X + C * px - S * pz, y, Z + S * px + C * pz, C * vf - S * vr, up * q * 1.1, S * vf + C * vr, 0, .5 + random() * .9, .004 + .013 * random() ** 3,
        .5 + random() * .7, random() * .12, y); }
      const q = (6 + 26 * f) * k * (flat ? .5 : 1); for (let i = 0; i < q; i++) {
        const a = random() * 2 * PI, u = .6 + random() * .55, ca = cos(a), sa = sin(a), px = ca * 1.2 - .1, pz = sa * .5, vf = lead + ca * wide * .45 * u,
        vr = sa * wide * u; put(bits, X + C * px - S * pz, y, Z + S * px + C * pz, C * vf - S * vr, up * u, S * vf + C * vr, 0, .4 + random() * .4 + f * .3,
        .18 + .22 * random() * (1 + f), 1.5, pic(1 + ((random() * 3) | 0)), .9, .9, random() * .05, y, bell() * .3); }
      if (f > .3) for (let i = 0; i < 3 * k; i++) { const r = (i & 1 ? 1 : -1) * (1.3 + random());
        put(mist, X - S * r + bell(), y + .4, Z + C * r + bell(), VX * .5 - S * r, up * .3, VZ * .5 + C * r, 0, 1.3 + random(), .6 + .4 * f, .8, random() * 9, .09 * f,
        1.8, 0, y, bell() * .4); }
    } else { // off a wall, a post, a boat: up its face and back
      const y = seaY(h.x, h.z), up = 2 + 6.5 * f, n = 260 * f * k, tx = -h.nz, tz = h.nx, q = (4 + 16 * f) * k;
      for (let i = 0; i < n; i++) { const e = bell(), b = random(), u = up * (.35 + .8 * random());
        drop(h.x + tx * e * .5, y + .1, h.z + tz * e * .5, h.nx * (1 + 3 * b) + tx * e * 3 * f + VX * .25, u, h.nz * (1 + 3 * b) + tz * e * 3 * f + VZ * .25, 0,
        .5 + random() * .9, .004 + .014 * random() ** 3, .5 + random() * .7, 0, y); }
      for (let i = 0; i < q; i++) { const e = bell(), u = up * (.4 + .6 * random());
        put(bits, h.x + tx * e * .5, y + .1, h.z + tz * e * .5, h.nx * 2 * random() + tx * e * 2.6 * f + VX * .25, u, h.nz * 2 * random() + tz * e * 2.6 * f + VZ * .25,
        0, .5 + random() * .5, .2 + .3 * random(), 1.4, pic(1 + ((random() * 3) | 0)), .9, .9, 0, y, bell() * .3); }
    }
  }

  // Boats under way: sheets from both sides of the bow, white water behind the propellers.
  function boat(b: Boat, d: number) {
    const v = b.speed, L = b.len, B = b.beam, quick = v > 6.5 && L < 24, k = d < 45 ? 1 : d < 130 ? .45 : .16, c = cos(b.yaw), s = sin(b.yaw); X = b.x; Z = b.z;
      VX = c * v; VZ = s * v; YAW = b.yaw; TURN = 0; C = c; S = s; const rate = v * .6 / 3.4, run = ((boatRun.get(b.id) ?? random() * 50) + rate * DT) % 4096;
      boatRun.set(b.id, run);
    // Where the water meets the hull: measured on the models, a planing boat rides on the part behind .22 of its length.
    const f = quick ? .22 : .31, e = quick ? -.25 : 0, y = seaY(X + c * f * L, Z + s * f * L), y1 = seaY(X + c * e * L, Z + s * e * L),
      w0 = B * .05, w1 = quick ? B * .35 : B * .38, up = quick ? 1.5 + v * .24 : .9 + v * .30, wide = quick ? 1.6 + v * .30 : .8 + v * .30,
      life = quick ? .75 : .8;
    for (let R = -1; R < 2; R += 2) { const o = slot(); if (o >= 0) sheet(sd, o, f * L, y + .02, R * w0, e * L, y1 + .02, R * w1, 0, life, v * .55, up * .9,
      R * wide * .8, v * .5, up * .7, R * wide * .9, 0, R * wide * .2, up * .4, clamp(.45 + v * .045, 0, 1), .6, (b.id * .137 + R * .2) % 1 + 1, 9, 0, run, rate,
      L * .3, life, .7);
      if (random() < DT * 48 * k) { const q = random(), a = (f + (e - f) * q) * L, r = R * (w0 + (w1 - w0) * q), h = .7 + random() * .5;
        put(bits, X + c * a - s * r, y, Z + s * a + c * r, c * v * .52 - s * R * wide * h, up * h, s * v * .52 + c * R * wide * h, 0, .7 + random() * .5,
        (.3 + .3 * random()) * (k < .3 ? 2 : 1.2), 1.3, pic(1 + ((random() * 3) | 0)), .85, .8, .12, y, bell() * .3); } }
    if (d < 70) { const n = (1100 * k * DT * min(1, v / 8) + random()) | 0;
      for (let i = 0; i < n; i++) { const q = random(), R = random() < .5 ? -1 : 1, a = (f + (e - f) * q) * L, r = R * (w0 + (w1 - w0) * q), h = .7 + random() * .7;
      drop(X + c * a - s * r, y, Z + s * a + c * r, c * v * .52 - s * R * wide * h, up * h * 1.1, s * v * .52 + c * R * wide * h, random() * DT, .6 + random() * .8,
      .006 + .014 * random() ** 3, .6 + random() * .6, life * random() * .6, y); } }
    const ys = seaY(X - c * L * .5, Z - s * L * .5); if (random() < DT * (quick ? 55 : 30) * (k > .3 ? 1 : .5)) {
      const r = bell() * B * .28, q = quick ? 1.3 + v * .12 : .7; put(bits, X - c * L * .49 - s * r, ys, Z - s * L * .49 + c * r, c * v * .25 + bell(),
      q * (.7 + random() * .7), s * v * .25 + bell(), random() * DT, .45 + random() * .4, (.35 + .35 * random()) * (k < .3 ? 1.6 : 1), 1.5, pic(random() < .5 ? 0 : 1),
      .7, 1, 0, ys, bell() * .6); }
  }

  const ghost = {} as Craft;
  const ready = Promise.all([water('sheet.webp', true), water('burst.webp', false)]).then(([s, b]) => { own.tSheet.value = s; own.tBurst.value = b; }).catch(e => {
    G.visible = false; console.error('spray pictures did not load: ' + (e as Error).message); });
  return { name: 'spray', object: G, ready, before(v: View) { lens.draw(v); }, update(v: View) {
    const cam = v.cam.position, first = last < 0 || v.t < last || v.t - last > .5; DT = first ? 1 / 60 : v.t - last; T = v.t; last = T; sn = 0;
    own.uPix.value.x = 2 * Math.tan(v.cam.fov * PI / 360) / max(1, U.uPrevUV.value.y * v.stage.rt.height); // metres a pixel, a metre away
    if (v.dt > 0) { const u = own.uCamV.value, m = v.skis[0]?.craft; if (first || camWas.distanceToSquared(cam) > 25) { if (m) u.set(m.vx, 0, m.vz);
      } else { const e = min(1, v.dt * 14); u.x += ((cam.x - camWas.x) / v.dt - u.x) * e; u.y += ((cam.y - camWas.y) / v.dt - u.y) * e;
      u.z += ((cam.z - camWas.z) / v.dt - u.z) * e; } camWas.copy(cam); }
    if (DT > 0) {
      for (let i = 0; i < v.skis.length; i++) { const s = v.skis[i], c = s.craft, m = mem[i] ??= memory(), d = hypot(c.x - cam.x, c.y - cam.y, c.z - cam.z),
        k = s.me ? 1 : d < 14 ? .55 : d < 35 ? .32 : d < 90 ? .13 : d < 260 ? .045 : 0; if (!k || s.ghost) continue;
        if (first) { // no past yet: pretend the ski has been going round this same curve for a second, so that it does not start with a bare stern
          const now = T; Object.assign(ghost, c); ghost.air = 0; if (c.speed > 3) for (let j = 54; j > c.air * 60; j--) {
            const q = -j / 60, h = c.vyaw * q * .5, r = c.vyaw * q; T = now + q; const vx = c.vx * cos(h) - c.vz * sin(h), vz = c.vx * sin(h) + c.vz * cos(h);
            pose(c, c.x + vx * q, c.z + vz * q, c.vx * cos(r) - c.vz * sin(r), c.vx * sin(r) + c.vz * cos(r), c.yaw + r); ski(ghost, m, k, false); } T = now; }
        pose(c, c.x, c.z, c.vx, c.vz, c.yaw); ski(c, m, k, true); }
      for (const h of v.shocks) if (mem[h.ski]) knock(h, v);
      for (const b of v.boats) { if (b.speed < 2) continue; const d = hypot(b.x - cam.x, b.z - cam.z); if (d < 380) boat(b, d); }
    }
    for (const b of bursts) { const a = T - b.t; if (a < 0 || a > b.life) continue; const o = slot(); if (o < 0) break; sd.set(b.d, o); sd[o + 11] = max(0, a - b.feed);
      sd[o + 15] = max(a, .004); sd[o + 28] = a + .06; sd[o + 30] = b.d[27] * 40 + a * b.d[31]; }
    sg.instanceCount = sn; if (sn) { sr.start = 0; sr.count = sn * 36; sb.updateRanges.length = 0; sb.updateRanges.push(sr); sb.needsUpdate = true;
      } sheets.visible = sn > 0;
    drops.send(); bits.send(); mist.send(); lens.update(v, world);
  } };
}
