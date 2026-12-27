// The plants themselves: how the sheet of leaves is lit, how the wind moves it, and the three ways a plant is drawn (near, middle, far).
// A leaf seen from the side the sun is on reflects; seen from the other side it glows with the light that comes through it. That is most of what makes a palm look alive.
import * as THREE from 'three';
import { COMMON, files, U, withShared } from '../common.ts';
import { tex } from '../tex.ts';

/** One version of a plant inside trees.bin. */
interface Lod { nv: number; ni: number; scale: number; at: number }
export interface Shape { name: string; near: Lod; mid?: Lod; r: number; top: number; low: number }
interface Cell { px: [number, number][]; size: [number, number]; half: number; lo: number; hi: number }
export interface Trees { shapes: Shape[]; cells: Record<string, Cell>; body: ArrayBuffer }

export async function loadTrees(): Promise<Trees> {
  const r = await fetch(files.base + 'green/trees.bin'); if (!r.ok) throw new Error('trees.bin: ' + r.status);
  const b = await new Response(r.body!.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  const n = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  return { ...h, body: b.slice(4 + n) };
}

/** Where the player's eye is. The camera of a shadow or reflection pass is somewhere else, and must not change which version of a tree is drawn. */
export const uEye = { value: new THREE.Vector3() };
/** 1 in the picture; 0 in the reflections round the player, where every plant is a far one. */
export const uCut = { value: 1 };
export const uLeaf = {
  tLeaf: { value: null as THREE.Texture | null }, tCover: { value: null as THREE.Texture | null }, tLeafN: { value: null as THREE.Texture | null },
};
export async function loadLeaves() {
  const [a, b, c] = await Promise.all([tex('green/leaf.webp', { repeat: false, flip: false, aniso: 4 }), tex('green/cover.webp', { repeat: false, flip: false, data: true, aniso: 4 }), tex('green/leafn.webp', { repeat: false, flip: false, data: true, aniso: 2 })]);
  b.format = THREE.RedFormat; c.format = THREE.RGFormat; // one and two bytes a pixel in memory
  uLeaf.tLeaf.value = a; uLeaf.tCover.value = b; uLeaf.tLeafN.value = c;
}

const WIND = /* glsl */`
// How far the wind pushes a plant: the whole of it slowly, more the higher up; the end of each frond quicker, each in its own time.
vec3 wind(vec3 p,vec3 at,float seed,float along,float ph){ float g=.55+.45*sin(uTime*.37+dot(at.xz,vec2(.011,.017)))*sin(uTime*.23+at.x*.007+1.7),h=max(p.y,0.)/12.;
  vec3 o=vec3(.83,0.,.56)*h*h*(.16+.2*sin(uTime*.95+seed*6.28+dot(at.xz,vec2(.05,.03))))*g; float a=along*along;
  o.y+=a*g*(sin(uTime*2.1+ph*6.28+seed*9.)*.17+sin(uTime*5.7+ph*19.)*.035); o.xz+=vec2(-p.z,p.x)/max(length(p.xz),.4)*a*g*(sin(uTime*1.6+ph*11.+seed*5.)*.13+sin(uTime*6.9+ph*31.)*.03); return o; }
`;
const LEAF = /* glsl */`
uniform sampler2D tLeaf,tCover,tLeafN;
// A spread of values over the pixels that has no pattern the eye picks up: one version of a tree gives way to the next through it.
float grain(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }
// Smaller copies of a leaf picture lose their thin parts, so the edge is moved out to make up for it.
// Once a leaflet is thinner than a pixel it is no longer cut out but counted: so much leaf, so many of the pixel's samples. That keeps a far crown feathery.
float cover(vec2 uv){ vec2 d=fwidth(uv)*2048.; float l=max(0.,log2(max(d.x,d.y))),a=texture2D(tCover,uv).r; return mix(clamp((a-.45)/max(fwidth(a),.02)+.5,0.,1.),clamp(a*1.22-.06,0.,1.),clamp(l*.7-.2,0.,1.)); }
// a colour, n the way it faces, v from the eye, thin how much light comes through, ao how much sky it sees, s how much sun gets here, e the light of the sky on it.
vec3 leaf(vec3 a,vec3 n,vec3 v,float thin,float ao,float s,vec3 e){ float nl=dot(n,uSun),f=clamp(-dot(n,v)*3.,-1.,1.),same=max(nl*f,0.),thru=max(-nl*f,0.); vec3 t=a*vec3(1.1,1.22,.38);
  vec3 c=a*(e*ao+uSunCol*s*(same*.95+.1*ao)); c+=t*uSunCol*s*thin*(thru*.54+.3*pow(max(dot(v,uSun),0.),6.));
  vec3 h=normalize(uSun-v); c+=uSunCol*s*pow(max(abs(dot(n,h)),0.),28.)*.05*thin*max(f*sign(nl),0.); c+=e*thin*ao*.035; return c; }
`;
/** The colours a picture can be turned into: a dead frond, the green shaft under a royal's crown, nuts, flower stalks. trees.py has the same list. */
const TONES = 'vec3 tone(vec3 c,float k){ if(k<.5) return c; float l=dot(c,vec3(.3,.55,.15))*4.; return l*(k<1.5?vec3(.60,.42,.24):k<2.5?vec3(.062,.108,.026):k<3.5?vec3(.13,.15,.026):vec3(.33,.26,.1)); }';

const VERT = /* glsl */`
attribute vec4 ext,iA,iB; uniform float uScale; uniform vec3 uEye; uniform vec4 uBand; varying vec2 vUv; varying vec4 vN; varying vec3 vW,vE; varying vec4 vX; varying vec3 vAir,vGo;
${COMMON}${WIND}
void main(){ if(uBand.y>0.&&distance(uEye,iA.xyz)<uBand.x-1.){ gl_Position=vec4(2.,2.,2.,1.); return; } // it is in the pool only for its shadow
  float c=cos(iB.x),s=sin(iB.x); vec3 p=position*uScale*iA.w,n=normal.xyz; p.y*=iB.z>0.?iB.z:1.; mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c); p=R*p; p+=wind(p,iA.xyz,iB.y,ext.x,ext.y)+iA.xyz; n=normalize(R*n); vW=p; vUv=uv;
#ifdef SHIFT
  float k=floor(iB.w); vUv+=k<.5?vec2(0.):k<1.5?vec2(-.25,0.):k<2.5?vec2(.25,0.):vec2(.5,-.25);
#endif
  vN=vec4(n,thin); vE=skyDiffuse(n); float d=distance(uEye,iA.xyz); vX=vec4(ext.z,floor(ext.w*255.+.5),d,sunPast(p,n));
  vec3 lo=haze(vec3(0.),p),hi=haze(vec3(1.),p); vAir=lo; vGo=hi-lo;
#ifndef SHIFT
  { float up=iB.w*uNight; vE+=vec3(1.,.62,.3)*up*1.6*exp(-max(p.y-1.25,0.)*.16)*(.35+.65*max(0.,.6-n.y)); } // a lamp in the grass that shines up into it
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = /* glsl */`
${COMMON}${LEAF}${TONES}
uniform vec4 uBand; varying vec2 vUv; varying vec4 vN; varying vec3 vW,vE; varying vec4 vX; varying vec3 vAir,vGo;
void main(){ float q=cover(vUv); if(vN.w>.02) q*=smoothstep(.02,.14,abs(dot(normalize(cross(dFdx(vW),dFdy(vW))),normalize(vW-cameraPosition)))); if(q<.12) discard; /* a card seen edge-on would draw a dotted line */ float g=grain(); if(smoothstep(uBand.x,uBand.y,vX.z)<=g&&uBand.y>0.) discard; if(smoothstep(uBand.z,uBand.w,vX.z)>g) discard;
  vec3 a=tone(texture2D(tLeaf,vUv).rgb,vX.y),n=normalize(vN.xyz),v=normalize(vW-cameraPosition);
#ifdef BUMP
  { vec3 px=dFdx(vW),py=dFdy(vW); vec2 ux=dFdx(vUv),uy=dFdy(vUv); vec3 x=cross(py,n),y=cross(n,px),T=x*ux.x+y*uy.x,B=x*ux.y+y*uy.y; float m=max(dot(T,T),dot(B,B)); if(m>0.){ m=inversesqrt(m); vec2 b=texture2D(tLeafN,vUv).rg*2.-1.; n=normalize(n+(T*b.x-B*b.y)*m*mix(.5,.75,vN.w)); } }
#endif
  float s=vX.w;
#ifdef NEAR
  s*=sunNear(vW,n);
#endif
  vec3 c=vN.w>.02?leaf(a,n,v,vN.w,vX.x,s*(.35+.65*vX.x),vE):a*(vE*vX.x+uSunCol*max(dot(n,uSun),0.)*s); gl_FragColor=vec4(c*vGo+vAir,min(q,1.)); }`;
const DEEP = /* glsl */`uniform sampler2D tCover; varying vec2 vUv; void main(){ if(texture2D(tCover,vUv).r<.4) discard; gl_FragColor=vec4(1.); }`;

/** The instances of one mesh, filled again as the player moves. Those that throw a shadow come first, so that each shadow map draws only the ones it needs, and nothing at all if there are none. */
export class Row {
  private n = [0, 0, 0]; private shown = [0, 0, 0]; private some = false; private any = false; private a: Float32Array; private w: number; private most: number; private mesh: THREE.Mesh; private buf: THREE.InstancedInterleavedBuffer;
  /** `each` runs before the mesh is drawn into the picture or a reflection, and says whether it is the picture. */
  constructor(mesh: THREE.Mesh, buf: THREE.InstancedInterleavedBuffer, each?: (cam: THREE.Camera, m: THREE.Material) => boolean) {
    this.mesh = mesh; this.buf = buf; this.a = buf.array as Float32Array; this.w = buf.stride; this.most = this.a.length / this.w; buf.setUsage(THREE.DynamicDrawUsage); const g = mesh.geometry as THREE.InstancedBufferGeometry, k = this.shown; g.instanceCount = 0;
    mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = !!mesh.customDepthMaterial;
    mesh.onBeforeRender = (_r, _s, cam, _g, m) => { g.instanceCount = (each ? each(cam, m as THREE.Material) : true) && !this.any ? 0 : k[2]; };
    mesh.onBeforeShadow = (_r, _o, _c, cam) => { g.instanceCount = (cam as THREE.OrthographicCamera).right < 20 ? k[0] : k[1]; };
  }
  private move(from: number, to: number) { if (from !== to) this.a.copyWithin(to * this.w, from * this.w, (from + 1) * this.w); }
  put(s: Float32Array, i: number, rank: number, seen: boolean) {
    const n = this.n, all = n[0] + n[1] + n[2]; if (all >= this.most) return; let at = all; if (seen) this.some = true;
    if (rank < 2) { this.move(at = n[0] + n[1], all); if (rank < 1) this.move(n[0], at), at = n[0]; } n[rank]++;
    for (let k = 0; k < this.w; k++) this.a[at * this.w + k] = s[i + k];
  }
  private cold = true;
  flush() {
    // In the very first picture, behind the cover, every pool also draws one plant or house of no size: the phone then builds what it needs now and not in the middle of a ride.
    if (this.cold) { this.cold = false; const none = new Float32Array(this.w); none[1] = -50; this.put(none, 0, 0, true); }
    const n = this.n, k = this.shown; k[0] = n[0]; k[1] = n[0] + n[1]; k[2] = k[1] + n[2]; n[0] = n[1] = n[2] = 0; this.any = this.some; this.some = false; this.mesh.visible = k[2] > 0;
    if (k[2]) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.w * k[2]); this.buf.needsUpdate = true; }
  }
}
/** A pool of one version of one plant: `put` what is near, then `flush`. */
export class Pool {
  readonly mesh: THREE.Mesh; private row: Row;
  constructor(t: Trees, l: Lod, mat: THREE.ShaderMaterial, deep: THREE.ShaderMaterial | null, most: number) {
    const g = new THREE.InstancedBufferGeometry(), b = t.body, o = l.at, v = l.nv;
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int16Array(b, o, 4 * v), 4), 3, 0, true));
    const nt = new THREE.InterleavedBuffer(new Int8Array(b, o + 8 * v, 4 * v), 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nt, 3, 0, true)); g.setAttribute('thin', new THREE.InterleavedBufferAttribute(nt, 1, 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, o + 12 * v, 2 * v), 2, true)); g.setAttribute('ext', new THREE.BufferAttribute(new Uint8Array(b, o + 16 * v, 4 * v), 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + 20 * v, l.ni), 1)); const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(8 * most), 8, 1);
    g.setAttribute('iA', new THREE.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(buf, 4, 4));
    const own = (m: THREE.ShaderMaterial) => { const c = new THREE.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, defines: m.defines, side: m.side, alphaToCoverage: m.alphaToCoverage }); c.uniforms = { ...m.uniforms, uScale: { value: l.scale } }; return c; };
    this.mesh = new THREE.Mesh(g, own(mat)); if (deep) this.mesh.customDepthMaterial = own(deep); this.row = new Row(this.mesh, buf);
  }
  /** `rank`: 0 throws a shadow into the sharp map, 1 only into the wide one, 2 into neither. `seen`: this version itself is in the picture, not just its shadow. */
  put(s: Float32Array, i: number, rank: number, seen: boolean) { this.row.put(s, i, rank, seen); }
  flush() { this.row.flush(); }
}

/** The materials: `band` is where this version comes in and where it goes out, in metres from the eye (0, 0 to start at once). */
export function plantMat(band: [number, number, number, number], defs: Record<string, string>) {
  return new THREE.ShaderMaterial({ uniforms: withShared({ ...uLeaf, uEye, uBand: { value: new THREE.Vector4(...band) }, uScale: { value: 1 } }), vertexShader: VERT.replace('attribute vec4 ext', 'attribute float thin; attribute vec4 ext'), fragmentShader: FRAG, defines: defs, side: THREE.DoubleSide, alphaToCoverage: true });
}
export function deepMat(defs: Record<string, string>) {
  const v = `attribute vec4 ext,iA,iB; uniform float uScale,uTime; varying vec2 vUv; ${WIND}
    void main(){ float c=cos(iB.x),s=sin(iB.x); vec3 p=position*uScale*iA.w; p.y*=iB.z>0.?iB.z:1.; p=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*p; p+=wind(p,iA.xyz,iB.y,ext.x,ext.y)+iA.xyz; vUv=uv;
    #ifdef SHIFT
    float k=floor(iB.w); vUv+=k<.5?vec2(0.):k<1.5?vec2(-.25,0.):k<2.5?vec2(.25,0.):vec2(.5,-.25);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
  return new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, tCover: uLeaf.tCover, uScale: { value: 1 } }, vertexShader: v, fragmentShader: DEEP, defines: defs, side: THREE.DoubleSide });
}

/** Every plant of the map as one card that turns to the eye, showing the photograph of the side it is seen from. One draw, two triangles a plant; those near enough to have a body fold away. */
export function farPlants(t: Trees, all: Float32Array, kind: Uint8Array, order: Uint32Array, bands: [number, number][]) {
  const names = Object.keys(t.cells), rect: THREE.Vector4[] = [], dim: THREE.Vector4[] = [], first = new Map<string, number>();
  for (const n of names) { const c = t.cells[n]; first.set(n, dim.length); dim.push(new THREE.Vector4(c.half, c.lo, c.hi, c.px.length)); for (let s = 0; s < 4; s++) { const [x, y] = c.px[s % c.px.length]; rect.push(new THREE.Vector4((x + 1.5) / 2048, (y + 1.5) / 2048, (c.size[0] - 3) / 2048, (c.size[1] - 3) / 2048)); } }
  const n = order.length, a = new Float32Array(8 * n), k = new Float32Array(2 * n), id = t.shapes.map(s => first.get(s.name) ?? -1); let m = 0;
  for (const i of order) { if (id[kind[i]] < 0) continue; for (let q = 0; q < 8; q++) a[8 * m + q] = all[8 * i + q]; k[2 * m] = id[kind[i]]; k[2 * m + 1] = bands[kind[i]][0]; m++; }
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.InstancedInterleavedBuffer(a, 8, 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(k, 2)); g.instanceCount = m;
  const mat = new THREE.ShaderMaterial({ uniforms: withShared({ ...uLeaf, uEye, uCut, uRect: { value: rect }, uDim: { value: dim } }), side: THREE.DoubleSide, alphaToCoverage: true, defines: { CELLS: String(dim.length) }, vertexShader: /* glsl */`
    attribute vec4 iA,iB; attribute vec2 iK; uniform vec4 uRect[CELLS*4],uDim[CELLS]; uniform vec3 uEye; uniform float uCut; varying vec2 vUv; varying vec3 vW,vE; varying vec4 vX; varying vec3 vAir,vGo; varying vec3 vR;
    ${COMMON}${WIND}
    void main(){ vec3 e=cameraPosition-iA.xyz; float d=distance(uEye,iA.xyz); vec2 h=normalize(e.xz+1e-4); int k=int(iK.x+.5); vec4 D=uDim[k]; float s=iA.w; vec2 c=position.xy; if(uCut>.5&&d<iK.y-1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float co=cos(iB.x),si=sin(iB.x); vec2 l=vec2(co*h.x-si*h.y,si*h.x+co*h.y); int side=int(mod(floor(atan(l.x,l.y)/1.5707963+.5)+4.,4.)); if(D.w<3.) side=l.y>0.?0:1; vec4 r=uRect[k*4+side];
      vec3 R=vec3(h.y,0.,-h.x),p=R*(c.x*D.x*s)+vec3(0.,mix(D.y,D.z,c.y)*s*(iB.z>0.?iB.z:1.),0.); p+=wind(vec3(0.,p.y,0.),iA.xyz,iB.y,0.,0.)+iA.xyz; vUv=r.xy+vec2(c.x*.5+.5,1.-c.y)*r.zw; vW=p; vR=R; vec3 o=normalize(vec3(h.x,.7,h.y)); vE=skyDiffuse(o); vX=vec4(d,iK.y,iB.w*uNight,sunPast(p,o));
      vec3 lo=haze(vec3(0.),p),hi=haze(vec3(1.),p); vAir=lo; vGo=hi-lo; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: /* glsl */`
    ${COMMON}${LEAF} uniform float uCut; varying vec2 vUv; varying vec3 vW,vE; varying vec4 vX; varying vec3 vAir,vGo; varying vec3 vR;
    void main(){ float q=cover(vUv); if(q<.12) discard; if(uCut>.5&&smoothstep(vX.y,vX.y*1.12,vX.x)<=grain()) discard; vec3 a=texture2D(tLeaf,vUv).rgb; vec2 b=texture2D(tLeafN,vUv).rg*2.-1.; vec3 v=normalize(vW-cameraPosition),O=vec3(-vR.z,0.,vR.x); float z=sqrt(max(.04,1.-dot(b,b))); vec3 n=normalize(vR*b.x+vec3(0.,b.y,0.)+O*z);
      float leafy=smoothstep(-.01,.03,a.g-max(a.r,a.b)); a*=mix(vec3(1.),vec3(1.12,1.18,.92),leafy); vec3 e=vE*(.75+.35*n.y)+vec3(1.,.62,.3)*vX.z*1.2*exp(-max(vW.y-1.25,0.)*.16); vec3 c=mix(a*(e+uSunCol*max(dot(n,uSun),0.)*vX.w),leaf(a,n,v,.8,1.,vX.w*.85,e),leafy); gl_FragColor=vec4(c*vGo+vAir,min(q,1.)); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; return mesh;
}
