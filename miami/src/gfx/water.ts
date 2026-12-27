// The water. A fan of triangles round the camera, fine near and coarse far, moved by exactly the waves the hulls ride, and shaded as water: the sky, the city and
// the boats mirrored in it (looked up in the last frame, or in a small cube where that has nothing), the sun's glitter, the sand and weed below, and foam.
import * as THREE from 'three';
import { COMMON, withShared } from './common.ts';
import { WakeMap, WM } from './wakemap.ts';
import { type Part, type View } from './stage.ts';
import { FINE, LONG, MID, N, PATCH, PN, type Sea } from '../core/sea.ts';
import { rng } from '../core/types.ts';
import { type World } from '../core/world.ts';

/** The surface itself, for any shader that has to know where the water is: seaMove(rest position, distance) gives sideways x, height, sideways z. */
export const SEA_GLSL = /* glsl */`
uniform sampler2D tLongA,tMidA,tPatch,tReach,tSwell,tWakes; uniform vec4 uPhase,uSea,uWm; uniform vec2 uPc;   // uSea: chop, surge, cap of swell 1, cap of swell 2
vec2 reachAt(vec2 p){ return textureLod(tReach,(p+MAP)/(2.*MAP),0.).rg*vec2(1.25,1.)*uSea.x; }
float swellAt(vec2 p){ vec4 s=(textureLod(tSwell,(p+MAP)/(2.*MAP),0.)*255.-128.)/127.; return uSea.y*(uSea.z*dot(s.xy,uPhase.xy)+uSea.w*dot(s.zw,uPhase.zw)); }
float inPatch(vec2 p){ vec2 q=abs(p-uPc)/${(PATCH / 2).toFixed(1)}; return 1.-smoothstep(.93,.99,max(q.x,q.y)); }
vec4 wakesAt(vec2 p){ vec2 q=(p-uWm.xy)/uWm.z; vec2 e=abs(q)*2.; return textureLod(tWakes,q+.5,0.)*(1.-smoothstep(.94,1.,max(e.x,e.y))); }
vec3 seaMove(vec2 p,float d){ vec2 g=reachAt(p)*vec2(1.-smoothstep(110.,420.,d),1.-smoothstep(14.,48.,d)); vec3 a=textureLod(tLongA,p/${LONG.toFixed(1)}+${(.5 / N).toFixed(8)},0.).xyz*g.x+textureLod(tMidA,p/${MID.toFixed(1)}+${(.5 / N).toFixed(8)},0.).xyz*g.y; a.y+=swellAt(p)*(1.-smoothstep(900.,2600.,d))+textureLod(tPatch,p/${PATCH.toFixed(1)}+${(.5 / PN).toFixed(8)},0.).x*inPatch(p); a.y+=wakesAt(p+a.xz).x; return a; }`;

export function seaUniforms(sea: Sea, world: World, wm: WakeMap) {
  const tex = (d: Uint16Array, n: number, mips: boolean) => { const t = new THREE.DataTexture(d as unknown as Uint16Array<ArrayBuffer>, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.anisotropy = mips ? 8 : 1; t.needsUpdate = true; return t; };
  const reach = new THREE.DataTexture(world.reach as Uint8Array<ArrayBuffer>, world.rw, world.rh, THREE.RGFormat); reach.minFilter = reach.magFilter = THREE.LinearFilter; reach.unpackAlignment = 1; reach.needsUpdate = true;
  const k = world.sw * world.sh, s = new Uint8Array(4 * k); for (let i = 0; i < k; i++) { s[4 * i] = world.swellA[2 * i] + 128; s[4 * i + 1] = world.swellA[2 * i + 1] + 128; s[4 * i + 2] = world.swellB[2 * i] + 128; s[4 * i + 3] = world.swellB[2 * i + 1] + 128; } const swell = new THREE.DataTexture(s, world.sw, world.sh, THREE.RGBAFormat); swell.minFilter = swell.magFilter = THREE.LinearFilter; swell.needsUpdate = true;
  const surf = new THREE.DataTexture(world.surf as Uint8Array<ArrayBuffer>, world.sw, world.sh, THREE.RedFormat); surf.minFilter = surf.magFilter = THREE.LinearFilter; surf.unpackAlignment = 1; surf.needsUpdate = true;
  return { tLongA: { value: tex(sea.tex.longA, N, false) }, tMidA: { value: tex(sea.tex.midA, N, false) }, tLongT: { value: tex(sea.tex.longT, N, true) }, tMidT: { value: tex(sea.tex.midT, N, true) }, tFineT: { value: tex(sea.tex.fineT, N, true) }, tPatch: { value: tex(sea.tex.patch, PN, false) }, tReach: { value: reach }, tSwell: { value: swell }, tSurf: { value: surf }, tWakes: { value: wm.rt.texture }, uPhase: { value: new THREE.Vector4() }, uSea: { value: new THREE.Vector4(1, 1, world.swell[0].cap, world.swell[1].cap) }, uWm: { value: wm.at }, uPc: { value: new THREE.Vector2() } };
}
// A tile of torn foam, made once: the borders between cells of two sizes.
function foamTile() {
  const F = 256, a = new Uint8Array(F * F), r = rng(7), layers = [[80, 8, 17, .55], [420, 16, 7, .45]].map(([n, c, w, k]) => { const g: number[][][] = Array.from({ length: c * c }, () => []); for (let i = 0; i < n; i++) { const p = [r() * F, r() * F]; g[Math.floor(p[1] / F * c) * c + Math.floor(p[0] / F * c)].push(p); } return { c, g, w, k }; });
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) { let v = 0; for (const { c, g, w, k } of layers) { const s = F / c, cx = Math.floor(x / s), cy = Math.floor(y / s); let p = 1e9, q = 1e9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) for (const o of g[((cy + j + c) % c) * c + (cx + i + c) % c]) { let dx = Math.abs(o[0] - x), dy = Math.abs(o[1] - y); dx = Math.min(dx, F - dx); dy = Math.min(dy, F - dy); const d = dx * dx + dy * dy; if (d < p) { q = p; p = d; } else if (d < q) q = d; } v += (1 - Math.min(1, (Math.sqrt(q) - Math.sqrt(p)) / w)) * k; } a[y * F + x] = 255 * Math.min(1, v); }
  const t = new THREE.DataTexture(a, F, F, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

const FRAG = /* glsl */`
uniform sampler2D tLongT,tMidT,tFineT,tSurf,tFoam,tPrev,tPrevZ; uniform mat4 uPrevVP; uniform vec2 uPrevUV,uNearFar; uniform float uLost[24]; varying vec2 vQ; varying vec3 vW;
float lodOf(vec2 uv){ vec2 a=dFdx(uv)*${N.toFixed(1)},b=dFdy(uv)*${N.toFixed(1)}; float p=dot(a,a),q=dot(b,b); return clamp(.5*log2(max(max(min(p,q),max(p,q)/64.),1e-6)),0.,6.99); } float lostAt(int c,float l){ int i=int(l); return mix(uLost[c*8+i],uLost[c*8+min(i+1,7)],l-float(i)); }
float metres(float z){ return uNearFar.x*uNearFar.y/(uNearFar.y-z*(uNearFar.y-uNearFar.x)); }
// What a ray from the water meets in the last frame: colour, and how sure that is.
vec4 mirror(vec3 p,vec3 R,float soft,float jit){
  float t=.8,was=0.; for(int i=0;i<13;i++){ vec3 q=p+R*t; vec4 c=uPrevVP*vec4(q,1.); if(c.w<uNearFar.x) return vec4(0.); vec2 u=c.xy/c.w*.5+.5; if(u.x<0.||u.x>1.||u.y>1.||u.y<0.) return vec4(0.); float z=metres(textureLod(tPrevZ,u*uPrevUV,0.).r);
    if(c.w>z+.15+t*.004){ if(c.w>z+3.+(t-was)*1.6) { was=t; t*=1.72; continue; } float lo=was,hi=t; for(int k=0;k<4;k++){ float m=(lo+hi)*.5; vec4 e=uPrevVP*vec4(p+R*m,1.); if(e.w>metres(textureLod(tPrevZ,(e.xy/e.w*.5+.5)*uPrevUV,0.).r)+.1) hi=m; else lo=m; } c=uPrevVP*vec4(p+R*hi,1.); u=c.xy/c.w*.5+.5; vec2 e=smoothstep(vec2(0.),vec2(.06),u)*smoothstep(vec2(0.),vec2(.05,.03),1.-u); return vec4(min(textureLod(tPrev,u,soft).rgb,vec3(40.)),e.x*e.y); }
    was=t; t*=1.62+jit*.2; }
  return vec4(0.); }
void main(){
  vec2 Q=vQ,f=fieldAt(Q),g=reachAt(Q),u0=Q/${LONG.toFixed(1)}+${(.5 / N).toFixed(8)},u1=Q/${MID.toFixed(1)}+${(.5 / N).toFixed(8)},u2=Q/${FINE.toFixed(1)}+${(.5 / N).toFixed(8)}; vec4 a=texture(tLongT,u0),b=texture(tMidT,u1),c=texture(tFineT,u2),pt=texture(tPatch,Q/${PATCH.toFixed(1)}+${(.5 / PN).toFixed(8)})*inPatch(Q),wk=wakesAt(vW.xz); float gc=(.3+.7*g.y)*min(1.2,.4+uSea.x*.6);
  vec2 e=vec2(3.,0.),ss=vec2(swellAt(Q+e.xy)-swellAt(Q-e.xy),swellAt(Q+e.yx)-swellAt(Q-e.yx))/6.,s=a.xy*g.x+b.xy*g.y+c.xy*gc+ss+pt.yz+wk.yz; float var=lostAt(0,lodOf(u0))*g.x*g.x+lostAt(1,lodOf(u1))*g.y*g.y+lostAt(2,lodOf(u2))*gc*gc+.0003;
  vec3 V=cameraPosition-vW; float dist=length(V); V/=dist; vec3 n=normalize(vec3(-s.x,1.,-s.y)); float nv=dot(n,V); if(nv<.02){ n=normalize(n+V*(.02-nv)); nv=.02; } float al=sqrt(2.*var),F=.02+.98*pow(1.-nv,5.*exp(-2.69*al))/(1.+22.7*pow(al,1.5));
  vec3 R=reflect(-V,n); R.y=abs(R.y)+al*.1; R=normalize(R); float soft=clamp(log2(al*140.+1.),0.,6.); vec3 refl=textureLod(tEnv,R,max(0.,soft-1.)).rgb; if(F>.035){ vec4 m=mirror(vW+vec3(0.,.05,0.),R,clamp(soft-1.,0.,5.),hash12(gl_FragCoord.xy)); refl=mix(refl,m.rgb,m.a); }
  float sunny=sunPast(vW,vec3(0.,1.,0.))*sunNear(vW,vec3(0.,1.,0.)); vec3 H=normalize(uSun+V); float nh=max(dot(n,H),1e-3),t2=(1.-nh*nh)/(nh*nh),a2=2.*var+.00012,D=exp(-t2/a2)/(3.1416*a2*nh*nh*nh*nh),Fh=.02+.98*pow(1.-max(dot(V,H),0.),5.); vec3 glint=uSunCol*3.1416*min(D*Fh/(4.*max(nv,.12)),50.)*.3*sunny;
  float high=vW.y,deep=max(f.y+high,0.); vec3 Eo=skyDiffuse(vec3(0.,1.,0.))+uSunCol*uSun.y*sunny; float ct=sqrt(1.-(1.-nv*nv)/1.77); vec2 off=-V.xz/max(ct*1.33,.3)*deep*.55,bq=Q+off-n.xz*deep*.25;
  float j1=texture(tMidT,bq/${MID.toFixed(1)}).z,j0=texture(tFineT,bq/${FINE.toFixed(1)}).z,focus=clamp(deep,0.,2.5)*exp(-deep*.35),ca=mix(1.,exp(clamp((1.-j1)*4.2*g.y+(1.-j0)*2.*gc,-1.4,2.2)*focus),sunny); float patchy=texture(tFoam,bq/90.).r*.5+texture(tFoam,bq/37.+.3).r*.5; float ocean=smoothstep(1500.,2000.,Q.x+Q.y*.25);
  vec3 sand=mix(vec3(.62,.55,.42),vec3(.17,.19,.11),smoothstep(.36,.6,patchy)*smoothstep(.5,1.6,f.y)*(1.-ocean)),Kd=mix(vec3(.46,.11,.13),vec3(.38,.07,.055),ocean),Tr=exp(-Kd*deep*(1.1+1./ct)),scat=mix(vec3(.010,.075,.075),vec3(.006,.06,.085),ocean); float sss=pow(max(dot(-V,uSun)*.5+.5,0.),3.)*smoothstep(-.1,.8,high)*.35*sunny; vec3 body=(sand*Tr*ca+scat*(1.-exp(-Kd*deep*2.2))*1.6+vec3(.02,.12,.10)*sss)*Eo*.62;
  float brk=textureLod(tSurf,(Q+MAP)/(2.*MAP),0.).r*2.*smoothstep(-.1,.35,swellAt(Q)+.12)*uSea.y,shore=smoothstep(.34,.05,deep)*.8,fa=clamp(a.w*g.x*.9+b.w*g.y*.25+pt.w*1.15+wk.w+brk+shore,0.,1.),p=texture(tFoam,(vW.xz-ss*4.)/5.3).r*.6+texture(tFoam,(vW.xz+7.)/1.55).r*.4,fm=smoothstep(1.-fa*.92,1.-fa*.92+.28,p+fa*fa*.35)*smoothstep(0.,.12,fa); vec3 foam=vec3(.86,.89,.9)*(skyDiffuse(n)+uSunCol*max(dot(n,uSun),0.)*sunny);
  vec3 col=mix(mix(body,refl,F)+glint*(1.-fm),foam,fm); gl_FragColor=vec4(haze(col,vW),1.); }`;

export function makeWater(sea: Sea, world: World): Part & { wakes: WakeMap; uniforms: ReturnType<typeof seaUniforms> } {
  const wm = new WakeMap(), u = seaUniforms(sea, world, wm), own = { ...u, tFoam: { value: foamTile() }, uLost: { value: lost(sea) }, uO: { value: new THREE.Vector4() } };
  const mat = new THREE.ShaderMaterial({ uniforms: withShared(own), side: THREE.DoubleSide, vertexShader: COMMON + SEA_GLSL + 'uniform vec4 uO; varying vec2 vQ; varying vec3 vW; void main(){ vec2 r=vec2(position.x*uO.z-position.z*uO.w,position.x*uO.w+position.z*uO.z),q=r+uO.xy; float d=length(r); vec3 m=seaMove(q,d); vQ=q; vW=vec3(q.x+m.x,m.y,q.y+m.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }', fragmentShader: COMMON + SEA_GLSL + FRAG });
  const nr = 250, na = 190, P: number[] = [], I: number[] = []; for (let i = 0; i <= nr; i++) { const r = .5 * Math.pow(8600 / .5, i / nr); for (let j = 0; j <= na; j++) { const t = (j / na - .5) * 2.1; P.push(Math.cos(t) * r, 0, Math.sin(t) * r); } } for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 50; let ps = -1, fs = -1;
  return { name: 'water', object: mesh, wakes: wm, uniforms: u, before(v) { wm.draw(v); }, update(v: View) {
    for (const t of [u.tLongA, u.tMidA, u.tLongT, u.tMidT]) t.value.needsUpdate = true; if (ps !== sea.patchStamp) { ps = sea.patchStamp; u.tPatch.value.needsUpdate = true; } if (fs !== sea.fineStamp) { fs = sea.fineStamp; u.tFineT.value.needsUpdate = true; }
    const d = v.cam.getWorldDirection(new THREE.Vector3()), l = Math.hypot(d.x, d.z) || 1; own.uO.value.set(v.cam.position.x, v.cam.position.z, d.x / l, d.z / l); u.uPhase.value.fromArray(sea.phase); u.uSea.value.x = sea.chop; u.uSea.value.y = sea.surge; u.uPc.value.fromArray(sea.centre); void WM; } };
}
// How much slope each step of blur throws away: what distance hides comes back as roughness, so far water is neither a mirror nor a shimmer.
function lost(sea: Sea) {
  const out = new Float32Array(24); [sea.tex.longT, sea.tex.midT, sea.tex.fineT].forEach((t, c) => { let n = N, a = new Float32Array(n * n), b = new Float32Array(n * n); for (let i = 0; i < n * n; i++) { a[i] = THREE.DataUtils.fromHalfFloat(t[4 * i]); b[i] = THREE.DataUtils.fromHalfFloat(t[4 * i + 1]); } const vr = () => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i] + b[i] * b[i]; return s / a.length; }, v0 = vr();
    for (let l = 0; l < 8; l++) { out[c * 8 + l] = Math.max(0, v0 - vr()); if (n > 1) { const m = n >> 1, p = new Float32Array(m * m), q = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const e = j * 2 * n + i * 2; p[j * m + i] = (a[e] + a[e + 1] + a[e + n] + a[e + n + 1]) / 4; q[j * m + i] = (b[e] + b[e + 1] + b[e + n] + b[e + n + 1]) / 4; } a = p; b = q; n = m; } } }); return out;
}
