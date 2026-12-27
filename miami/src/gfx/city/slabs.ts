// Real balconies for the towers near the water: slabs that stand out from the wall, floor by floor, with railings. One instance is a stretch of edge
// four floors high, so a whole tower costs a few kilobytes. Far away they sink back into the wall, where the facade shader paints them instead.
import * as THREE from 'three';
import { COMMON, withShared } from '../common.ts';
import { CITY } from './facade.ts';
import { type World } from '../../core/world.ts';
import { DECO, DEEP, STACK, miters, seen, type Building, type Tier } from './plan.ts';

const STEP = 4,
  SLAB = 0.3; // floors to an instance, and how thick a slab is (the same as in STYLE, facade.ts)
class Edges {
  a: number[] = [];
  b: number[] = [];
  m: number[] = [];
  c: number[] = [];
  e: number[] = [];
  /** A stretch of edge from one point to the next, for all the floors of a tier. `thick` is how high its face is. */
  add(
    t: Tier,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    m0x: number,
    m0z: number,
    m1x: number,
    m1z: number,
    floors: number,
    thick: number,
    pane: boolean,
    lift = 0
  ) {
    const k = (v: number) => Math.round(Math.max(-1, Math.min(1, v / 2)) * 127),
      col = t.wall.map(v => Math.round(Math.sqrt(Math.min(1, v * 1.04)) * 255));
    for (let f = 0; f < floors; f += STEP) {
      this.a.push(x0, z0, x1, z1);
      this.b.push(t.start + lift + f * t.floor, t.floor, Math.min(STEP, floors - f), DEEP[t.style]);
      this.m.push(k(m0x), k(m0z), k(m1x), k(m1z));
      this.c.push(col[0], col[1], col[2], t.led * 8 + t.rail);
      this.e.push(
        Math.round(thick * 60),
        Math.round(t.seed * 255),
        pane && f + STEP <= floors ? 255 : pane ? 128 : 0,
        Math.round(Math.min(1, f / Math.max(1, floors)) * 255)
      );
    }
  }
  tier(t: Tier, world: World) {
    const solid = t.rail === 2,
      thick = solid ? SLAB + 1.05 : SLAB,
      pane = !solid;
    if (t.style === STACK) {
      for (const c of t.chains) {
        if (!c.cells || !c.seen[0]) continue;
        let L = 0;
        for (let i = 1; i < c.x.length; i++) L += Math.hypot(c.x[i] - c.x[i - 1], c.z[i] - c.z[i - 1]);
        const side = (1.35 * (L / c.cells / t.cellW)) / (L / c.cells),
          [mx, mz] = miters(c);
        const at = (u: number) => {
          let i = 1;
          while (i < c.u.length - 1 && c.u[i] < u) i++;
          const f = (u - c.u[i - 1]) / (c.u[i] - c.u[i - 1] || 1),
            l = (p: number[]) => p[i - 1] + (p[i] - p[i - 1]) * f;
          return [l(c.x), l(c.z), l(mx), l(mz)];
        };
        for (let k = 0; k < c.cells; k++) {
          const u0 = k + side,
            u1 = k + 1 - side,
            P = [at(u0)];
          for (let i = 0; i < c.u.length; i++) if (c.u[i] > u0 + 0.01 && c.u[i] < u1 - 0.01) P.push([c.x[i], c.z[i], mx[i], mz[i]]);
          P.push(at(u1));
          for (let i = 1; i < P.length; i++)
            this.add(t, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], P[i - 1][2], P[i - 1][3], P[i][2], P[i][3], t.floors + 1, thick, pane);
          const p = P[0],
            q = P[P.length - 1];
          this.add(t, p[0], p[1], p[0], p[1], 0, 0, p[2], p[3], t.floors, thick, pane);
          this.add(t, q[0], q[1], q[0], q[1], q[2], q[3], 0, 0, t.floors, thick, pane);
        }
      }
      return;
    }
    const brow = t.style === DECO,
      n = t.ring.x.length,
      loop = { x: [...t.ring.x, t.ring.x[0]], z: [...t.ring.z, t.ring.z[0]], closed: true },
      [mx, mz] = miters(loop);
    for (let i = 0; i < n; i++)
      if (seen(world, loop.x[i], loop.z[i], loop.x[i + 1], loop.z[i + 1]))
        this.add(
          t,
          loop.x[i],
          loop.z[i],
          loop.x[i + 1],
          loop.z[i + 1],
          mx[i],
          mz[i],
          mx[i + 1],
          mz[i + 1],
          brow ? t.floors : t.floors + 1,
          brow ? 0.16 : thick,
          pane && !brow,
          brow ? t.floor - 0.5 : 0
        ); // a beach hotel has thin brows over its windows instead
    if (brow) return;
    for (const c of t.chains)
      for (let k = c.closed ? 0 : 1; k < c.cells; k++) {
        let i = 1;
        while (i < c.u.length - 1 && c.u[i] < k) i++;
        if (!c.seen[i - 1]) continue;
        const f = (k - c.u[i - 1]) / (c.u[i] - c.u[i - 1] || 1),
          l = (p: number[]) => p[i - 1] + (p[i] - p[i - 1]) * f,
          x = l(c.x),
          z = l(c.z);
        this.add(t, x, z, x, z, 0, 0, l(c.nx), l(c.nz), t.floors, t.floor, false);
      } // screens between neighbours
  }
}

const HEAD = /* glsl */ `
attribute vec4 q;
attribute vec4 ia;
attribute vec4 ib;
attribute vec4 im;
attribute vec4 ic;
attribute vec4 ie;
varying vec3 vW,vN,vE;
varying vec4 vC;
varying vec2 vQ;
flat varying vec4 fI;
${COMMON}
${CITY}
`;
const MOVE = /* glsl */ `
vec2 at=mix(ia.xy,ia.zw,q.x),dir=mix(im.xy,im.zw,q.x)*2.;
float out1=standOut(vec3(at.x,0.,at.y));
if(q.z>=ib.z||out1<=.004){
  gl_Position=vec4(2.,2.,2.,1.);
  return;
}
float D=ib.w*out1,thick=ie.x*255./60.;
vec2 e=(ia.zw+im.zw*2.*D)-(ia.xy+im.xy*2.*D);
vec2 nn=normalize(vec2(e.y,-e.x)+1e-5);
`;
const SOLID_V =
  HEAD +
  /* glsl */ `
void main(){
  ${MOVE}
  float y=ib.x+q.z*ib.y;
  bool flatPart=q.w<0.;
  float over=step(cameraPosition.y,y+thick*.5);
  y+=flatPart?(over>.5?0.:thick):q.w*thick;
  at+=dir*D*(flatPart?q.y:1.);
  vN=flatPart?vec3(0.,over>.5?-1.:1.,0.):vec3(nn.x,0.,nn.y);
  vW=vec3(at.x,y,at.y);
  vec3 col=ic.rgb*ic.rgb;
  float dark=flatPart&&over>.5?mix(.50,1.,q.y):1.;
  vec3 side=cityDiffuse(vec3(nn.x,0.,nn.y));
  vE=(flatPart?(over>.5?skyDiffuse(vN)*.55+side*.42+uSunCol*max(uSun.y,0.)*.05:skyDiffuse(vN)):side)*dark*mix(.62,1.,smoothstep(0.,26.,y))+cityGlow(y,vN)
    *(over>.5&&flatPart?1.8:1.);
  vC=vec4(col,flatPart?0.:1.);
  vQ=vec2(q.w,(ie.w*255.*ib.z+q.z)/max(1.,ib.z));
  fI=vec4(floor(ic.a*255.+.5),ie.y,ib.y,thick);
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}
`;
const SOLID_F = /* glsl */ `
${COMMON}
${CITY}
varying vec3 vW,vN,vE;
varying vec4 vC;
varying vec2 vQ;
flat varying vec4 fI;
// stains that run down the face, and a joint every few metres
void main(){
  vec3 n=normalize(vN);
  if(vC.a>.5&&dot(n,vW-cameraPosition)>0.) n=-n;
  float along=dot(vW,vec3(-n.z,0.,n.x)),wa=max(fwidth(along),1e-3);
  vec3 paint=vC.rgb;
  if(vC.a>.5){
    float m=noise2(vec2(along*2.3,vW.y*.35+fI.y*70.)),big=noise2(vec2(along*.21,vW.y*.31)+9.);
    paint*=(.88+.15*big)*(1.-.16*m*vQ.x*smoothstep(.9,.0,wa));
    paint*=1.-.28*clamp((.018-abs(fract(along/4.6)-.5)*4.6)/wa+.5,0.,1.)*smoothstep(.2,.02,wa);
  }
  float so=max(dot(n,uSun),0.);
  vec3 c=paint*(vE+(so>0.?uSunCol*so*sunPast(vW,n):vec3(0.)));
  float led=floor(fI.x/8.);
  if(led>.5&&fI.y<.5&&vC.a>.5&&fI.w<.5&&uNight>.02){
    float h01=clamp((vW.y-20.)/110.,0.,1.);
    c+=ledColour(led,uTime*.22-h01*3.+fI.y*40.)*(.35+.65*pow(max(0.,.5+.5*sin(uTime*.35-h01*7.+fI.y*9.)),2.))*smoothstep(.15,.9,uNight)*.42;
  }
  gl_FragColor=vec4(haze(c,vW),1.);
}
`;
const PANE_V =
  HEAD +
  /* glsl */ `
void main(){
  ${MOVE} if(ie.z<.3||(ie.z<.8&&q.z>=ib.z-1.)){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float y=ib.x+q.z*ib.y+thick+q.w*1.08;
  at+=dir*D;
  vN=vec3(nn.x,0.,nn.y);
  vW=vec3(at.x,y,at.y);
  vE=cityDiffuse(vN)*mix(.62,1.,smoothstep(0.,26.,y))+cityGlow(y,vN);
  vC=vec4(ic.rgb*ic.rgb,railOut(vW));
  vQ=vec2(q.x*length(e),q.w*1.08);
  fI=vec4(mod(floor(ic.a*255.+.5),8.),ie.y,0.,0.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}
`;
const PANE_F = /* glsl */ `
${COMMON}
${CITY}
varying vec3 vW,vN,vE;
varying vec4 vC;
varying vec2 vQ;
flat varying vec4 fI;
void main(){
  vec3 n=normalize(vN),v=normalize(vW-cameraPosition);
  if(dot(n,v)>0.) n=-n;
  float w=max(fwidth(vQ.y),1e-3),wx=max(fwidth(vQ.x),1e-3),so=max(dot(n,uSun),0.);
  vec3 sun=so>0.?uSunCol*so*sunPast(vW,n):vec3(0.),E=vE+sun;
  float rail=clamp((vQ.y-1.01)/w+.5,0.,1.),bar;
  vec3 c;
  float a;
  if(fI.x>2.5){
    c=vec3(.62)*E;
    float p=abs(fract(vQ.x/.13)-.5)*.13;
    bar=mix(clamp((.017-p)/wx+.5,0.,1.),.30,smoothstep(.05,.13,wx));
    a=max(bar,1.-clamp((vQ.y-.06)/w+.5,0.,1.));
  }
  else {
    vec3 R=reflect(v,n);
    float F=.06+.8*pow(1.-clamp(-dot(v,n),0.,1.),5.);
    vec3 m=skyAt(vec3(R.x,max(R.y,.02),R.z),1.5)+uSunCol*(so>0.?sunPast(vW,n):0.)*8.*pow(max(dot(R,uSun),0.),260.);
    vec3 body=mix(vec3(.50,.66,.70),vec3(.62,.72,.72),fract(fI.y*7.));
    a=.24+F;
    c=(m*F+body*E*.24)/a;
    float p=abs(fract(vQ.x/1.5)-.5)*1.5;
    bar=clamp((.02-p)/wx+.5,0.,1.)*.7;
    c=mix(c,vec3(.6)*E,bar);
    a=max(a,bar);
  }
  c=mix(c,vec3(.72)*E,rail);
  a=max(a,rail)*vC.a;
  gl_FragColor=vec4(haze(c,vW),a);
}
`;

const part = (faces: number[][]) => {
  const q: number[] = [],
    I: number[] = [];
  for (let k = 0; k < STEP; k++)
    for (const f of faces) {
      const o = q.length / 4;
      for (let i = 0; i < 4; i++) q.push(f[3 * i], f[3 * i + 1], k, f[3 * i + 2]);
      I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  return { q: new THREE.Float32BufferAttribute(q, 4), i: new THREE.Uint16BufferAttribute(I, 1) };
};
const FACE = [0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1],
  UNDER = [0, 0, -1, 1, 0, -1, 1, 1, -1, 0, 1, -1];

export const slabMaterials = () => [
  new THREE.ShaderMaterial({ uniforms: withShared({}), vertexShader: SOLID_V, fragmentShader: SOLID_F, side: THREE.DoubleSide }),
  new THREE.ShaderMaterial({
    uniforms: withShared({}),
    vertexShader: PANE_V,
    fragmentShader: PANE_F,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false
  })
];
/** Slabs and railings for these buildings: two meshes that share their numbers. Null when none has balconies. */
export function slabs(world: World, list: Building[], mats: THREE.Material[]) {
  const e = new Edges();
  let x0 = 1e9,
    x1 = -1e9,
    z0 = 1e9,
    z1 = -1e9,
    top = 0;
  for (const b of list)
    for (const t of b.tiers)
      if (t.slabs) {
        e.tier(t, world);
        x0 = Math.min(x0, b.x - b.r);
        x1 = Math.max(x1, b.x + b.r);
        z0 = Math.min(z0, b.z - b.r);
        z1 = Math.max(z1, b.z + b.r);
        top = Math.max(top, t.y1);
      }
  if (!e.a.length) return null;
  const n = e.a.length / 4,
    at = {
      ia: new THREE.InstancedBufferAttribute(new Float32Array(e.a), 4),
      ib: new THREE.InstancedBufferAttribute(new Float32Array(e.b), 4),
      im: new THREE.InstancedBufferAttribute(new Int8Array(e.m), 4, true),
      ic: new THREE.InstancedBufferAttribute(new Uint8Array(e.c), 4, true),
      ie: new THREE.InstancedBufferAttribute(new Uint8Array(e.e), 4, true)
    };
  const sphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, top / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0, top) / 2 + 3),
    group = new THREE.Group();
  [[FACE, UNDER], [FACE]].forEach((f, k) => {
    const g = new THREE.InstancedBufferGeometry(),
      p = part(f);
    g.setAttribute('q', p.q);
    g.setAttribute('position', p.q);
    g.setIndex(p.i);
    for (const [name, v] of Object.entries(at)) g.setAttribute(name, v);
    g.instanceCount = n;
    g.boundingSphere = sphere;
    group.add(new THREE.Mesh(g, mats[k]));
  });
  return { group, x0, x1, z0, z1, n, panes: group.children[1] };
}
