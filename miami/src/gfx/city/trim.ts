// Small solid geometry shared by crowns, roof plant, cranes, containers and the arena: boxes, prisms and tubes with a colour a corner, merged into one mesh.
// Lattice (crane masts and booms) is drawn on plain boxes: the bracing is worked out in the shader and thins to its average when it gets small.
import * as THREE from 'three';
import { COMMON, PROBE, withShared } from '../common.ts';
import { CITY } from './facade.ts';
import { areaOf, type RGB, type Ring } from './plan.ts';

type V3 = [number, number, number];
/** What a surface does besides having a colour: gloss 0 to 1; how brightly it glows after dark; corrugated like a container. */
export interface Look {
  gloss?: number;
  glow?: number;
  ribs?: boolean;
  shade?: number;
  led?: number;
}
export class Trim {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  e: number[] = [];
  i: number[] = [];
  private col: number[] = [0, 0, 0, 0];
  private ex: number[] = [0, 0, 255, 0];
  look(c: RGB, o: Look = {}) {
    this.col = [...c.map(v => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255)), Math.round((o.gloss ?? 0) * 255)];
    this.ex = [Math.round((o.glow ?? 0) * 60), o.ribs ? 255 : 0, Math.round((o.shade ?? 1) * 255), (o.led ?? 0) * 20];
    return this;
  }
  /** A flat piece with four corners, going round against the clock as seen from its front. */
  quad(a: V3, b: V3, c: V3, d: V3, n?: V3) {
    if (!n) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        x = u[1] * v[2] - u[2] * v[1],
        y = u[2] * v[0] - u[0] * v[2],
        z = u[0] * v[1] - u[1] * v[0],
        l = Math.hypot(x, y, z) || 1;
      n = [x / l, y / l, z / l];
    }
    const o = this.p.length / 3,
      m = n.map(v => Math.round(v * 127));
    for (const q of [a, b, c, d]) {
      this.p.push(...q);
      this.n.push(m[0], m[1], m[2], 0);
      this.c.push(...this.col);
      this.e.push(...this.ex);
    }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** A box between two points, `w` wide and `h` high, for beams at any slant. Its own upright stays as near the world's as it can. */
  beam(a: V3, b: V3, w: number, h = w, caps = true) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz) || 1,
      f: V3 = [dx / L, dy / L, dz / L];
    let r: V3 = Math.abs(f[1]) > 0.98 ? [1, 0, 0] : [-f[2], 0, f[0]];
    const rl = Math.hypot(...r);
    r = [r[0] / rl, 0, r[2] / rl];
    const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const at = (q: V3, i: number, j: number): V3 => [
      q[0] + (r[0] * i * w) / 2 + (u[0] * j * h) / 2,
      q[1] + (r[1] * i * w) / 2 + (u[1] * j * h) / 2,
      q[2] + (r[2] * i * w) / 2 + (u[2] * j * h) / 2
    ];
    const turn = (i0: number, j0: number, i1: number, j1: number, n: V3) => this.quad(at(a, i0, j0), at(b, i0, j0), at(b, i1, j1), at(a, i1, j1), n),
      neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
    turn(1, -1, 1, 1, r);
    turn(-1, 1, -1, -1, neg(r));
    turn(1, 1, -1, 1, u);
    turn(-1, -1, 1, -1, neg(u));
    if (caps) {
      this.quad(at(b, -1, -1), at(b, 1, -1), at(b, 1, 1), at(b, -1, 1), f);
      this.quad(at(a, 1, -1), at(a, -1, -1), at(a, -1, 1), at(a, 1, 1), neg(f));
    }
  }
  /** An upright box turned by `ang`, standing from y0 to y1. */
  box(x: number, z: number, ang: number, lx: number, lz: number, y0: number, y1: number, under = false) {
    const c = Math.cos(ang),
      s = Math.sin(ang),
      q = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ].map(([i, j]) => [x + (c * i * lx - s * j * lz) / 2, z + (s * i * lx + c * j * lz) / 2]);
    for (let k = 0; k < 4; k++) {
      const a = q[k],
        b = q[(k + 1) % 4],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]);
    }
    this.quad([q[0][0], y1, q[0][1]], [q[3][0], y1, q[3][1]], [q[2][0], y1, q[2][1]], [q[1][0], y1, q[1][1]], [0, 1, 0]);
    if (under) this.quad([q[0][0], y0, q[0][1]], [q[1][0], y0, q[1][1]], [q[2][0], y0, q[2][1]], [q[3][0], y0, q[3][1]], [0, -1, 0]);
  }
  /** A band round an outline: from one ring up to another with the same number of corners. */
  band(a: Ring, ya: number, b: Ring, yb: number, both = false, smoothly = false) {
    const n = a.x.length,
      nx: number[] = [],
      nz: number[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        dx = a.x[j] - a.x[i],
        dz = a.z[j] - a.z[i],
        l = Math.hypot(dx, dz) || 1;
      nx.push(dz / l);
      nz.push(-dx / l);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        run = (b.x[i] - a.x[i]) * nx[i] + (b.z[i] - a.z[i]) * nz[i],
        rise = yb - ya,
        l = Math.hypot(run, rise) || 1,
        q: V3 = [(nx[i] * rise) / l, -run / l, (nz[i] * rise) / l];
      this.quad([a.x[j], ya, a.z[j]], [a.x[i], ya, a.z[i]], [b.x[i], yb, b.z[i]], [b.x[j], yb, b.z[j]], q);
      const o = this.n.length - 16;
      if (smoothly)
        for (const [k, p, r] of [
          [1, (i + n - 1) % n, i],
          [2, (i + n - 1) % n, i],
          [0, i, j],
          [3, i, j]
        ]) {
          const mx = nx[p] + nx[r],
            mz = nz[p] + nz[r],
            m = Math.hypot(mx, mz) || 1;
          this.n[o + 4 * k] = Math.round((((mx / m) * rise) / l) * 127);
          this.n[o + 4 * k + 2] = Math.round((((mz / m) * rise) / l) * 127);
        }
      if (both) this.quad([a.x[i], ya, a.z[i]], [a.x[j], ya, a.z[j]], [b.x[j], yb, b.z[j]], [b.x[i], yb, b.z[i]], [-q[0], -q[1], -q[2]]);
    }
  }
  /** Closes an outline with a flat lid, facing up or down. */
  lid(r: Ring, y: number, up = true) {
    const pts = r.x.map((x, k) => new THREE.Vector2(x, r.z[k])),
      o = this.p.length / 3;
    for (const q of pts) {
      this.p.push(q.x, y, q.y);
      this.n.push(0, up ? 127 : -127, 0, 0);
      this.c.push(...this.col);
      this.e.push(...this.ex);
    }
    const flip = areaOf(r) > 0 === up;
    for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) this.i.push(o + f[0], o + f[flip ? 2 : 1], o + f[flip ? 1 : 2]);
  }
  mesh(m: THREE.Material, probe = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('c', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setAttribute('e', new THREE.BufferAttribute(new Uint8Array(this.e), 4, true));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m);
    if (probe) o.layers.enable(PROBE);
    return o;
  }
}

export const trimMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: withShared({}),
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
attribute vec4 c,e;
varying vec3 vW,vN,vE;
varying vec4 vC,vX;
${COMMON}
${CITY}
void main(){
  vW=position;
  vN=normal;
  vC=vec4(c.rgb*c.rgb,c.a);
  vX=e;
  vE=cityDiffuse(normal)*e.z+cityGlow(position.y,normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`,
    fragmentShader: /* glsl */ `
varying vec3 vW,vN,vE;
varying vec4 vC,vX;
${COMMON}
${CITY}
void main(){
  vec3 n=normalize(vN),v=normalize(vW-cameraPosition);
  if(dot(n,v)>0.) n=-n;
  float so=max(dot(n,uSun),0.),past=so>0.?sunPast(vW,n):0.;
  vec3 a=vC.rgb;
  if(vX.y>.5&&abs(n.y)<.5){
    float p=dot(vW,vec3(-n.z,0.,n.x))/.28,w=fwidth(p);
    float s=sin(p*6.2832)*(1.-smoothstep(.3,.8,w));
    a*=.90+.16*s;
    so*=1.+.35*cos(p*6.2832)*(1.-smoothstep(.3,.8,w));
    a*=.9+.2*noise2(vec2(p*.13,vW.y*1.4));
  }
  vec3 c=a*(vE+uSunCol*so*past);
  if(vC.a>.02){
    vec3 R=reflect(v,n);
    float F=vC.a*(.10+.8*pow(1.-clamp(-dot(v,n),0.,1.),5.));
    c=mix(c,skyAt(vec3(R.x,max(R.y,.02),R.z),2.5),F)+uSunCol*past*vC.a*1.6*pow(max(dot(R,uSun),0.),60.);
  }
  // the sixth is ordinary lamplight, room by room
  vec3 g=a;
  float kind=floor(vX.w*255./20.+.5);
  if(kind>.5){
    g=ledColour(kind,uTime*.3+vW.y*.05+vW.x*.01);
    if(kind>5.5) g*=.35+.9*hash12(floor(vec2(dot(vW,vec3(-n.z,0.,n.x))/4.1,vW.y/3.6)));
  }
  c+=g*vX.x*4.25*smoothstep(.1,.9,uNight);
  gl_FragColor=vec4(haze(c,vW),1.);
}
`
  });

/** Open steelwork: boxes whose sides are bracing. */
export class Lattice {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  t: number[] = [];
  i: number[] = [];
  /** A square truss from a to b, `w` across at one end and `w2` at the other. */
  truss(a: V3, b: V3, w: number, col: RGB, w2 = w) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz),
      f: V3 = [dx / L, dy / L, dz / L];
    let r: V3 = Math.abs(f[1]) > 0.98 ? [1, 0, 0] : [-f[2], 0, f[0]];
    const rl = Math.hypot(...r);
    r = [r[0] / rl, 0, r[2] / rl];
    const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const at = (q: V3, i: number, j: number, k: number): number[] => [
        q[0] + ((r[0] * i + u[0] * j) * k) / 2,
        q[1] + ((r[1] * i + u[1] * j) * k) / 2,
        q[2] + ((r[2] * i + u[2] * j) * k) / 2
      ],
      C = col.map(v => Math.round(Math.sqrt(v) * 255)),
      long = Math.max(1, Math.round(L / (w * 1.05)));
    for (const [i0, j0, i1, j1, n] of [
      [1, -1, 1, 1, r],
      [-1, 1, -1, -1, r.map(v => -v)],
      [1, 1, -1, 1, u],
      [-1, -1, 1, -1, u.map(v => -v)]
    ] as [number, number, number, number, number[]][]) {
      const o = this.p.length / 3;
      this.p.push(...at(a, i0, j0, w), ...at(b, i0, j0, w2), ...at(b, i1, j1, w2), ...at(a, i1, j1, w));
      for (let k = 0; k < 4; k++) {
        this.n.push(...n.map(v => Math.round(v * 127)), 0);
        this.c.push(C[0], C[1], C[2], Math.min(255, Math.round(w * 40)));
      }
      this.t.push(0, 0, long, 0, long, 1, 0, 1);
      this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('c', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setAttribute('t', new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    const m = new THREE.ShaderMaterial({
      uniforms: withShared({}),
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
attribute vec4 c;
attribute vec2 t;
varying vec3 vW,vN,vE;
varying vec4 vC;
varying vec2 vT;
${COMMON}
void main(){
  vW=position;
  vN=normal;
  vC=vec4(c.rgb*c.rgb,c.a*255./40.);
  vT=t;
  vE=skyDiffuse(normal)+vec3(1.,.7,.4)*.03*uNight;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`,
      fragmentShader: /* glsl */ `
varying vec3 vW,vN,vE;
varying vec4 vC;
varying vec2 vT;
${COMMON}
float bar(float d,float w,float px){ return clamp((w-d)/px+.5,0.,1.)*min(1.,2.*w/px+.0); }
// two chords, a crossbar and a diagonal in every square
void main(){
  float wide=vC.a,rod=.075+wide*.022;
  vec2 p=vec2(fract(vT.x),vT.y)*wide;
  float px=max(length(vec2(length(dFdx(vT)),length(dFdy(vT))))*wide*.75,.004);
  float a=max(bar(min(p.y,wide-p.y),rod*1.4,px),max(bar(min(p.x,wide-p.x),rod*.8,px),bar(abs(mod(floor(vT.x),2.)<.5?p.x-p.y:p.x+p.y-wide)*.707,rod*.8,px)));
  float mean=clamp(rod*8./wide,0.,.62);
  a=mix(a,mean,smoothstep(.25,.8,px/wide));
  if(a<.03) discard;
  vec3 n=normalize(vN);
  if(dot(n,vW-cameraPosition)>0.) n=-n;
  float so=max(dot(n,uSun),0.)*.8+.12*step(0.,uSun.y);
  vec3 c=vC.rgb*(vE+uSunCol*so*sunPast(vW,n));
  gl_FragColor=vec4(haze(c,vW),a);
}
`
    });
    m.alphaToCoverage = true;
    return new THREE.Mesh(g, m);
  }
}

/** Points of light: red warning lights on the roofs, lamps on the port's masts. Never smaller than two pixels; the smaller they should be, the dimmer they get. */
export class Lamps {
  p: number[] = [];
  c: number[] = [];
  s: number[] = [];
  /** size in metres; blink 0 for steady, or a number of its own that sets when it blinks; day: how much of it shows by day. */
  add(x: number, y: number, z: number, c: RGB, size: number, blink = 0, day = 0) {
    this.p.push(x, y, z);
    this.c.push(...c);
    this.s.push(size, blink, day);
  }
  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('c', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('s', new THREE.Float32BufferAttribute(this.s, 3));
    const res = { value: 900 };
    const m = new THREE.ShaderMaterial({
      uniforms: withShared({ res }),
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      vertexShader: /* glsl */ `
attribute vec3 c,s;
uniform float res;
varying vec3 vC;
${COMMON}
void main(){
  vec4 q=viewMatrix*vec4(position,1.);
  float on=s.y>0.?smoothstep(.62,.72,.5+.5*sin(uTime*2.1+s.y*6.28)):1.,power=max(uNight,s.z)*on;
  if(power<.01){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  q.xyz*=1.-1.2/max(2.,-q.z); // a step toward the eye, so that its own roof does not hide it
  gl_Position=projectionMatrix*q;
  float px=s.x*projectionMatrix[1][1]*res/max(1.,-q.z);
  float show=max(px,2.6);
  vC=c*power*min(1.,px*px/(show*show)*1.6+.03)*exp(-length(q.xyz)*uHaze.x*.8);
  gl_PointSize=min(show*1.7,60.);
}
`,
      fragmentShader: /* glsl */ `
varying vec3 vC;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float k=pow(max(0.,1.-d),2.2)*.35+smoothstep(.34,.18,d);
  gl_FragColor=vec4(vC*k,1.);
}
`
    });
    const o = new THREE.Points(g, m);
    o.frustumCulled = false;
    o.onBeforeRender = r => {
      const t = r.getRenderTarget();
      res.value = t ? t.viewport.w * 0.5 : 900;
    };
    return o;
  }
}
