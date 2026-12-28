// The bands of colour on the posts: whoever was first through there last wears it. View.bands says where.
// Paint that somebody put on with a wide brush, standing on a ski: edges that are not quite straight, the grain of the post and the streaks of the rain in it, rubbed off in
// places, and eaten from below by what grows on the post. All of them are one piece of geometry, made again when the list changes.
import * as THREE from 'three';
import { COMMON, withShared } from './common.ts';
import { CONCRETE, WOOD } from './shore/kit.ts';
import { lampMap, pics, PICS } from './shore/surface.ts';
import { type Part, type View } from './stage.ts';
import { type Band } from '../core/types.ts';
import { type World } from '../core/world.ts';

const MARGIN = .07;                           // the piece is this much taller than the band above and below it, for edges that wander
const SEEN = 900;                             // metres: further off a band is less than a dot

const VERT = /* glsl */ `
attribute vec3 tint; attribute vec4 cover,edge; varying vec3 vW,vN,vTint; varying vec2 vUv; varying vec4 vCov,vEdge;
void main(){ vW=position; vN=normal; vUv=uv; vTint=tint; vCov=cover; vEdge=edge; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;

// The light on it is worked out just as on the post under it (shore/surface.ts), and so are the grain, the streaks and the shells, so that they go on through the paint.
const FRAG = COMMON + PICS + /* glsl */ `
varying vec3 vW,vN,vTint; varying vec2 vUv; varying vec4 vCov,vEdge; // edge: metres in from the lower one, from the upper one, how open to the sky, which picture lies under it
void main(){
  vec3 n=normalize(vN),v=vW-cameraPosition; float far=length(v); v/=far; float near=1.-smoothstep(40.,110.,far),own=vTint.g*17.; int l=int(vEdge.w+.5);
  vec2 uv=vUv,ring=normalize(n.xz)*2.+own+vCov.w; vec4 t=pic(uv,l);
  if(l==0) t=mix(t,pic(uv.yx*.41+7.3,0),smoothstep(.35,.65,noise2(uv*.23+3.)));
  float h=t.a,x=uv.x,y=vW.y;
  // where the paint ends, and where it has come off: in small chips, more of them near the water, and in a few thin lines where something has rubbed along the post
  float low=vEdge.x+(noise2(ring*1.3)-.5)*.06+(noise2(ring*7.)-.5)*.018,high=vEdge.y+(noise2(ring*1.7+9.)-.5)*.05+(noise2(ring*8.+4.)-.5)*.014;
  float on=min(low,high)/.012;
  float worn=noise2(uv*vec2(2.1,2.7)+own)*.24+noise2(uv*vec2(9.,13.)+own)*.3+noise2(uv*vec2(37.,41.))*.24+h*.34;
  on=min(on,(.75-.13*smoothstep(.45,.0,vEdge.x)-worn)*mix(8.,22.,near));
  on=min(on,1.-1.4*smoothstep(.84,.93,noise2(vec2(x*37.+own+.15*noise2(uv*5.),uv.y*2.1)))*smoothstep(.42,.56,noise2(vec2(x*11.,uv.y*13.+own)))*near);
  vec2 side=vec2(vW.x*.8+vW.z*.6,y); float fine=textureGrad(tPics,vec3(side*1.55,5.),dFdx(side)*1.55,dFdy(side)*1.55).g*2.2;
  float line=y+(noise2(vW.xz*2.1+y*2.)-.5)*.2+(noise2(vW.xz*.31)-.5)*.16;
  on=min(on,1.-2.2*smoothstep(.72,.5,line)*smoothstep(.62,1.05,fine)); on=min(on,1.-1.4*smoothstep(.46,.2,line+(fine-.8)*.12));
  if(on<=.02) discard;
  // the paint itself: the marks of the brush run round the post, thinner paint lets the concrete through
  float s=noise2(vec2(x*.7,uv.y*.22))*.5+noise2(vec2(x*2.6,uv.y*.35+7.))*.32+noise2(vec2(x*8.,uv.y*.5+3.))*.18,run=smoothstep(.45,.95,s);
  float brush=noise2(vec2(x*1.1+own,uv.y*52.))*.6+noise2(vec2(x*2.3,uv.y*19.+own))*.4;
  vec3 a=vTint*mix(1.,.86+.26*brush,near); a*=mix(1.,dot(t.rgb,vec3(.3,.6,.1))*2.78,.5); a*=1.-.3*run; a*=mix(vec3(1.),vec3(.7,.68,.62),smoothstep(1.,.42,line));
  float wet=smoothstep(.5,.2,line),shine=.04,rough=mix(.5,.25,wet);
  if(near>.01) n=normalize(mix(n,lean(n,vW,uv,l,RISE[l]*.7),near)); float ao=vEdge.z*mix(1.,.8+.28*h,near);
  float sun=max(dot(n,uSun),0.); if(sun>0.) sun*=sunPast(vW,n)*sunNear(vW,n); vec3 glow=vec3(0.);
  if(vCov.w>y){ vec2 o=uSun.xz/max(uSun.y,.02)*(vCov.w-y); sun*=smoothstep(.95,1.03,abs(vCov.z+dot(vCov.xy,o)));
    vec2 q=vW.xz*.7+n.xz*y*.7; float w=noise2(q+vec2(uTime*.33,uTime*.21))+.5*noise2(q*2.1-vec2(uTime*.4,-uTime*.3)),r=1.-abs(w/1.5*2.-1.);
    glow=a*uSunCol*max(uSun.y,.06)*pow(r,9.)*.24*exp(-max(y,0.)*.13)*(1.-max(n.y,0.)); }
  vec3 c=a*(skyDiffuse(n)*ao+uSunCol*sun+lamps(vW,n))+glow,r=reflect(v,n); float f=shine+(1.-shine)*pow(1.-clamp(dot(n,-v),0.,1.),5.)*(1.-rough*.8),e=mix(1400.,24.,sqrt(rough));
  c=c*(1.-f)+f*ao*textureLod(tEnv,r,rough*6.).rgb+uSunCol*sun*f*pow(max(dot(r,uSun),0.),e)*(e+8.)*.04;
  gl_FragColor=vec4(haze(c,vW),clamp(on,0.,1.)); }`;

/** The road over a spot: the middle of it there, which way is across, half its width, its height, and whether it stands on arches. */
interface Roof { x: number; z: number; nx: number; nz: number; half: number; y: number; arch: boolean }
function roofOver(w: World, x: number, z: number): Roof | null {
  let best = 1e9, out: Roof | null = null;
  for (const b of w.built.bridges) {
    let done = 0;
    for (let i = 1; i < b.p.length; i++) {
      const [ax, az] = b.p[i - 1], dx = b.p[i][0] - ax, dz = b.p[i][1] - az, l = Math.hypot(dx, dz) || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), X = ax + dx * u, Z = az + dz * u, d = Math.hypot(x - X, z - Z);
      if (d < best && d < b.w / 2 + 1) {
        best = d;
        out = { x: X, z: Z, nx: -dz / l, nz: dx / l, half: b.w / 2, y: w.deck(b, (done + l * u) / b.len) + (b.h > 6 ? 1.95 : .62), arch: b.h <= 6 };
      }
      done += l;
    }
  }
  return out;
}

function build(w: World, bands: Band[]) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], tint: number[] = [], cover: number[] = [], edge: number[] = [], idx: number[] = [], C = new THREE.Color();
  for (const q of bands) {
    // The same many-sided posts as in shore/bridges.ts, a hair wider, with the picture lying as it does there.
    const roof = roofOver(w, q.x, q.z), sides = q.r > .6 ? 16 : 12, r = q.r + .004, round = Math.max(.5, Math.round(4 * Math.PI * q.r) / 2), o = pos.length / 3;
    C.set(q.colour).convertSRGBToLinear();
    for (const [y, low, high] of [[q.y - MARGIN, -MARGIN, q.h + MARGIN], [q.y + q.h + MARGIN, q.h + MARGIN, -MARGIN]]) for (let i = 0; i <= sides; i++) {
      const a = i / sides * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), x = q.x + c * r, z = q.z + s * r;
      pos.push(x, y, z); nor.push(c, 0, s); uv.push(i / sides * round, y); tint.push(C.r * .82, C.g * .82, C.b * .82);
      if (roof) cover.push(roof.nx / roof.half, roof.nz / roof.half, ((x - roof.x) * roof.nx + (z - roof.z) * roof.nz) / roof.half, roof.y); else cover.push(0, 0, 0, -99);
      edge.push(low, high, roof?.arch ? 1 - .5 * (y + 4) / (roof.y + 3.6) : 1, roof ? CONCRETE : WOOD);
    }
    for (let i = 0; i < sides; i++) { const a = o + i, b = a + sides + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(), put = (n: string, a: number[], k: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('tint', tint, 3); put('cover', cover, 4); put('edge', edge, 4); g.setIndex(idx);
  return g;
}

export function makeBands(): Part {
  const mat = new THREE.ShaderMaterial({ uniforms: withShared({ tPics: pics, tLamp: lampMap }), vertexShader: VERT, fragmentShader: FRAG, alphaToCoverage: true,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat), shown: Band[] = [];
  mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false;
  return {
    name: 'bands', object: mesh,
    update(v: View) {
      const l = v.bands; let same = l.length === shown.length, near = false;
      for (let i = 0; i < l.length; i++) {
        if (l[i] !== shown[i]) same = false;
        if (Math.abs(l[i].x - v.x) < SEEN && Math.abs(l[i].z - v.z) < SEEN) near = true;
      }
      if (!same) {
        shown.length = 0; for (const q of l) shown.push(q);
        mesh.geometry.dispose(); mesh.geometry = build(v.world, shown);
      }
      mesh.visible = near;
    },
  };
}
