// The houses of the private islands: ten designs, each fitted to the plots it suits, in its own colours, half of them mirrored.
// One shader draws all of them. Every face knows what it is made of; rooms behind the glass are worked out from the direction of the look, so no window is a flat picture.
import * as THREE from 'three';
import { COMMON, files, withShared } from '../common.ts';
import { rng } from '../../core/types.ts';
import { type World } from '../../core/world.ts';
import { uCut, uEye } from './plants.ts';
import { LAND } from './spots.ts';

interface Lod { nv: number; ni: number; scale: number; at: number }
export interface Home { name: string; w: number; d: number; top: number; near: Lod; mid: Lod }
export interface Homes { homes: Home[]; body: ArrayBuffer }
export async function loadHomes(): Promise<Homes> {
  const r = await fetch(files.base + 'green/homes.bin'); if (!r.ok) throw new Error('homes.bin: ' + r.status);
  const b = await new Response(r.body!.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0];
  return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), body: b.slice(4 + n) };
}

/** Which house stands on which plot, and how: twelve numbers each. x, y, z, turn; three sizes and a number of its own; the wall's colour and what the rest is painted. */
export interface Placed { n: number; a: Float32Array; kind: Uint8Array }
const WHITE = [[.80, .78, .74], [.76, .75, .72], [.82, .80, .77]], WARM = [[.80, .74, .62], [.78, .64, .48], [.80, .77, .70], [.79, .62, .52], [.77, .70, .52]], PALE = [[.82, .80, .75], [.80, .72, .66], [.70, .79, .75], [.82, .78, .62], [.68, .76, .80]];
export function placeHomes(world: World, homes: Home[]): Placed {
  const E = world.built.estates, a = new Float32Array(12 * E.length), kind = new Uint8Array(E.length), R = rng(90210); let last = -1, before = -1;
  E.forEach((e, i) => {
    const [x, z, out, front, deep, high] = e; let best = 0, score = 1e9;
    homes.forEach((h, k) => { const s = Math.abs(front / h.w - 1) * 14 + Math.max(0, Math.abs(front / h.w - 1) - .08) * 60 + Math.abs(high - h.top + 1.2) * .12 + (k === last ? 5 : k === before ? 1.6 : 0) + (h.name.startsWith('deco') ? 1.1 : 0) + R() * 1.7; if (s < score) { score = s; best = k; } });
    const h = homes[best], sx = Math.min(1.07, Math.max(.93, front / h.w)), sd = Math.min(1.06, Math.max(.92, deep / h.d)), n = h.name, seed = R(), P = n.startsWith('deco') ? PALE : n === 'villa' || n === 'small' || n === 'palace' ? WARM : WHITE, c = P[Math.floor(R() * P.length)];
    a.set([x, LAND - .02, z, -out, sd, .96 + R() * .08, R() < .5 ? sx : -sx, seed, c[0], c[1], c[2], R()], 12 * i); kind[i] = best; before = last; last = best;
  });
  return { n: E.length, a, kind };
}

const VERT = /* glsl */`
attribute vec4 iA,iB,iC; attribute float mat,ao; uniform vec3 uEye; uniform float uCut; varying vec3 vW,vN,vC,vT; varying vec4 vP; varying float vM,vD,vS; varying vec4 vAir; varying vec3 vE;
${COMMON}
void main(){ float c=cos(iA.w),s=sin(iA.w); vec3 p=position*30.*iB.xyz,n=normalize(normal*vec3(1.,1.,sign(iB.z))),t=normal; mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c); p=R*p+iA.xyz; n=R*n; vW=p; vN=n; vD=distance(uEye,iA.xyz);
  #ifdef FAR
  if(uCut>.5&&vD<NEARBY-2.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  #endif
  vT=vec3(n.z,0.,-n.x)*sign(iB.z); vP=vec4(uv*.01,ao,iB.w); vM=mat; vC=iC.rgb; vS=iC.w; vE=skyDiffuse(n); vec3 lo=haze(vec3(0.),p),hi=haze(vec3(1.),p); vAir=vec4(lo,hi.r-lo.r); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = /* glsl */`
${COMMON}
varying vec3 vW,vN,vC,vT; varying vec4 vP; varying float vM,vD,vS; varying vec4 vAir; varying vec3 vE;
uniform float uCut;
float grain(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }
float seam(float x,float w,float f){ return 1.-smoothstep(0.,1.,(min(x,1.-x)-w)/max(f,1e-4)+.5)*1.; }
const vec3 WARM=vec3(1.,.6,.29);
// What is seen through a window: a room 4.2 m wide, 3 m high and 5 m deep, with a lit ceiling, something on the wall and something on the floor.
vec3 room(vec2 q,vec3 d,float id,float lit){ float cell=floor(q.x/4.2),h=hash12(vec2(cell,floor(q.y/3.3))+id*57.),k=hash12(vec2(cell+31.,id*91.)); vec3 S=vec3(4.2,3.,5.),p=vec3(q.x-cell*4.2,clamp(mod(q.y,3.3),0.02,2.98),0.),g=vec3(d.x>0.?S.x:0.,d.y>0.?S.y:0.,S.z); vec3 t=(g-p)/(d+vec3(1e-4,1e-4,0.)); float m=min(min(t.x,t.y),t.z); vec3 o=p+d*m;
  vec3 wall=mix(vec3(.62,.56,.48),mix(vec3(.30,.36,.36),vec3(.55,.42,.30),step(.5,k)),step(.6,h)),c=wall; float on=step(1.-lit,h*.98+.01);
  if(m==t.y) c=d.y>0.?vec3(.78,.74,.68):vec3(.26,.17,.10); else if(m==t.z){ vec2 f=abs(o.xy-vec2(1.4+k*1.4,1.55)); if(f.x<.75&&f.y<.45) c=mix(vec3(.12,.2,.28),vec3(.6,.25,.15),h); if(o.y<.95&&abs(o.x-2.1)<1.35) c=vec3(.34,.31,.28)*(.6+.4*k); }
  vec3 L=vec3(2.1,2.75,2.6)-o; float l=dot(L,L); vec3 e=WARM*on*(1.9/(1.+l*.55)+.16)*(.05+1.15*uNight)+vE*.10*exp(-o.z*.35); if(m==t.y&&d.y>0.) e+=WARM*on*smoothstep(.30,.22,length(o.xz-vec2(2.1,2.6)))*8.*(.15+uNight);
  float cu=step(.55,k)*step(fract(q.x/4.2),.26)+step(k,.25)*step(.76,fract(q.x/4.2)); if(cu>.5) return vec3(.62,.6,.55)*(.8+.2*sin(q.x*42.))*(vE*.35+WARM*on*(.08+.5*uNight)); return c*e; }
void main(){
  #ifdef FAR
  if(uCut>.5&&smoothstep(NEARBY,NEARBY*1.1,vD)<=grain()) discard;
  #else
  if(smoothstep(NEARBY,NEARBY*1.1,vD)>grain()) discard;
  #endif
  int m=int(vM+.5); vec3 n=normalize(vN),v=normalize(vW-cameraPosition),a; vec2 q=vP.xy,f=max(fwidth(q),vec2(1e-4)); float ao=vP.z,s=sunPast(vW,n)*sunNear(vW,n),night=uNight,alpha=1.,h=vW.y-1.25,up=abs(n.y); vec3 glow=vec3(0.),spec=vec3(0.);
  float far=smoothstep(.02,.12,max(f.x,f.y));
  // Lamps in the flower beds wash the walls from below, light from the rooms spills on terraces and ceilings.
  if(up<.4) glow=WARM*night*(.10+1.5*pow(.5+.5*cos(q.x*1.75),5.)*exp(-h*.42)); else if(n.y<0.) glow=WARM*night*.55; else if(h<1.) glow=WARM*night*.16*ao;
  if(m<=1){ a=vC; if(m==1) a=vS<.35?vec3(.72,.36,.30):vS<.6?vec3(.22,.50,.48):vS<.8?vec3(.80,.62,.30):vec3(.30,.42,.60); if(m==1&&vS>.93) a=vec3(.8); a*=1.-.10*noise2(vec2(q.x*2.3,q.y*.5))*(1.-far)-.10*noise2(q*.55)-.12*smoothstep(1.2,0.,h); }
  else if(m==2){ vec2 g=floor(q/vec2(1.4,3.3)); vec2 w=(hash22(g+vP.w*77.)-.5)*.012; vec3 nn=normalize(n+vT*w.x+vec3(0.,w.y,0.)),R=reflect(v,nn); float F=.05+.95*pow(1.-max(-dot(v,nn),0.),5.); vec3 d=vec3(dot(v,vT),v.y,max(-dot(v,n),.05)); vec3 c=room(q,d,vP.w,.22+.6*night)*.82; c+=textureLod(tEnv,R,1.).rgb*(F*.85+.2)*(.45+.55*ao); c+=uSunCol*s*(pow(max(dot(R,uSun),0.),1800.)*40.)*F; gl_FragColor=vec4(c*vAir.a+vAir.rgb,1.); return; }
  else if(m==3){ a=vec3(.045,.045,.048); glow*=.4; }
  else if(m==4||m==14){ float b=fract(q.y/.16),i=floor(q.y/.16); a=mix(vec3(.30,.155,.07),vec3(.42,.24,.12),hash12(vec2(i,3.)))*(.8+.35*noise2(vec2(q.x*1.6+i*7.,q.y*30.))*(1.-far)); a*=1.-.6*seam(b,.03,f.y/.16)*(1.-far); if(m==14) a*=.4; }
  else if(m==5){ vec2 t=q/vec2(.9,.6); t.x+=.5*mod(floor(t.y),2.); vec2 i=floor(t),b=fract(t); a=vec3(.60,.55,.46)*(.9+.16*hash12(i+7.))*(.93+.12*noise2(q*5.)); a*=1.-.35*max(seam(b.x,.008,f.x/.9),seam(b.y,.012,f.y/.6))*(1.-far); }
  else if(m==6){ float x=q.x/.24,y=q.y/.38,i=floor(x); y+=.3*hash12(vec2(i,1.)); float r=floor(y),k=1.-smoothstep(.04,.13,f.x); vec3 U=normalize(vec3(n.z,0.,-n.x)+1e-5); a=mix(vec3(.47,.175,.075),vec3(.60,.30,.16),vS); a*=.68+.62*hash12(vec2(i,r)+vP.w*9.); a=mix(a,vec3(.30,.20,.14),.4*smoothstep(.5,.9,noise2(q*.6))); float w=sin(x*6.2832); a*=mix(.78,(.55+.45*smoothstep(-.9,.4,w))*(1.-.45*smoothstep(.86,1.,fract(y))),k); n=normalize(n+U*cos(x*6.2832)*.75*k); }
  else if(m==7) a=vec3(.52,.51,.49)*(.9+.2*noise2(q*1.3));
  else if(m==8){ vec2 r=vec2(noise2(q*3.1+uTime*.8)-noise2(q*3.1+vec2(.7,0.)+uTime*.8),noise2(q.yx*3.3-uTime*.7)-noise2(q.yx*3.3+vec2(.7,0.)-uTime*.7))*.10; vec3 nn=normalize(vec3(r.x,1.,r.y)),R=reflect(v,nn); float F=.02+.98*pow(1.-max(-dot(v,nn),0.),5.),l=1.35/max(-v.y,.25); vec2 b=q+v.xz*l*.75+r*3.; vec2 t=fract(b/.3); float ca=pow(noise2(b*2.3+uTime*.5)*noise2(b*2.7-uTime*.4+5.)*2.6,2.); vec3 bed=vec3(.42,.72,.74)*(1.-.12*step(.93,max(t.x,t.y))*(1.-far)); vec3 c=bed*exp(-vec3(.42,.07,.045)*(l+1.))*(vE+uSunCol*max(uSun.y,0.)*s*(.6+ca))+vec3(.03,.62,.78)*night*(.7+.5*ca); R.y=abs(R.y); c=mix(c,textureLod(tEnv,R,1.).rgb,F); gl_FragColor=vec4(c*vAir.a+vAir.rgb,1.); return; }
  else if(m==9){ gl_FragColor=vec4((vec3(.7,.66,.58)*vE*.6+WARM*night*16.)*vAir.a+vAir.rgb,1.); return; }
  else if(m==10){ a=vP.w<.6?vec3(.78,.76,.70):vP.w<.8?vec3(.10,.24,.36):vec3(.70,.32,.22); glow+=max(0.,-dot(n,uSun))*uSunCol*s*.25; }
  else if(m==11){ float r=floor(q.y/.19),x=q.x/.62+hash12(vec2(r,5.))*3.; vec2 b=vec2(fract(x),fract(q.y/.19)); a=mix(vec3(.46,.40,.32),vec3(.62,.56,.47),hash12(vec2(floor(x),r)))*(.86+.25*noise2(q*7.)*(1.-far)); a*=1.-.5*max(seam(b.x,.01,f.x/.62),seam(b.y,.04,f.y/.19))*(1.-far); }
  else if(m==12){ vec3 R=reflect(v,n); float F=.08+.92*pow(1.-abs(dot(v,n)),5.); alpha=.24+.6*F; vec3 c=textureLod(tEnv,R,1.).rgb*(F+.08)/alpha+vec3(.02,.03,.03)*vE; gl_FragColor=vec4(c*vAir.a+vAir.rgb,alpha); return; }
  else { vec2 t=fract(q/.05); a=vec3(.03,.22,.32)*(.7+.6*hash12(floor(q/.05))); glow=vec3(.02,.35,.45)*night; }
  vec3 E=vE*ao+glow+uSunCol*vec3(.13,.12,.09)*ao*max(uSun.y,.05)*(1.-up)*sunPast(vW,vec3(0.,1.,0.)); vec3 c=a*(E+uSunCol*max(dot(n,uSun),0.)*s)+spec; gl_FragColor=vec4(c*vAir.a+vAir.rgb,alpha); }`;
const DEEP = 'attribute vec4 iA,iB,iC; void main(){ float c=cos(iA.w),s=sin(iA.w); vec3 p=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*(position*30.*iB.xyz)+iA.xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }';

/** One design in one of its two versions, drawn as many times as needed. The plain version also throws the shadows, for near houses too. */
export class HomePool {
  readonly mesh: THREE.Mesh; n = 0; private a: Float32Array; private buf: THREE.InstancedInterleavedBuffer; private geo = new THREE.InstancedBufferGeometry(); private most: number;
  constructor(t: Homes, l: Lod, mat: THREE.Material, deep: THREE.Material | null, most: number) {
    const g = this.geo, b = t.body, o = l.at, v = l.nv, p = new THREE.InterleavedBuffer(new Int16Array(b, o, 4 * v), 4), n = new THREE.InterleavedBuffer(new Int8Array(b, o + 8 * v, 4 * v), 4); this.most = most;
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(p, 3, 0, true)); g.setAttribute('ao', new THREE.InterleavedBufferAttribute(p, 1, 3, true)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('mat', new THREE.InterleavedBufferAttribute(n, 1, 3, false));
    g.setAttribute('uv', new THREE.BufferAttribute(new Int16Array(b, o + 12 * v, 2 * v), 2, false)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + 16 * v, l.ni), 1));
    this.a = new Float32Array(12 * most); this.buf = new THREE.InstancedInterleavedBuffer(this.a, 12, 1); this.buf.setUsage(THREE.DynamicDrawUsage); for (const [k, i] of [['iA', 0], ['iB', 4], ['iC', 8]] as const) g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i));
    g.instanceCount = 0; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false; if (deep) { this.mesh.castShadow = true; this.mesh.customDepthMaterial = deep; }
  }
  put(s: Float32Array, i: number) { if (this.n >= this.most) return; const o = 12 * this.n++; for (let k = 0; k < 12; k++) this.a[o + k] = s[i + k]; }
  flush() { const n = this.geo.instanceCount = this.n; this.mesh.visible = n > 0; if (n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, 12 * n); this.buf.needsUpdate = true; } this.n = 0; }
}
export function homeMat(far: boolean, nearby: number) { return new THREE.ShaderMaterial({ uniforms: withShared({ uEye, uCut }), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, alphaToCoverage: true, defines: { NEARBY: nearby.toFixed(1), ...(far ? { FAR: '1' } : {}) } }); }
export function homeDeep() { return new THREE.ShaderMaterial({ vertexShader: DEEP, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: THREE.DoubleSide }); }
