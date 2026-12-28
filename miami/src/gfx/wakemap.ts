// Foam and boats' wakes seen from straight above, drawn afresh each frame into two squares that travel with the player.
//   The wide one (320 m, half a metre a dot): r the height of boats' wakes, g and b its two slopes, a foam. The heights are the same formula the hulls ride (core/wakes.ts).
//   The near one (56 m, 11 cm a dot): r foam, g bubbles under the surface. It holds what is looked at closely: skis' trails, foam round posts, walls and hulls.
// A foam value is a share of cover: 1 is solid white, .3 is lace, .05 a few threads. The water turns it into a picture with a tile of real foam.
import * as THREE from 'three';
import { LAT, POINTS, WAKE_GLSL } from '../core/wakes.ts';
import { type Craft } from '../core/types.ts';
import { type View } from './stage.ts';

export const WM = { size: 320, px: 640, near: 56, nearPx: 512 };
const MOST = 14, SIDE = 9;               // boats at once, and how many strips the width of a wake is cut into
const SKIS = 10, SPOTS = 150, LIVE = 15;  // skis at once, how many spots a trail keeps, and how many seconds it can be seen
const HALF = 4.4;                        // half the width of a ski's trail strip, metres
const STAMPS = 260, SPLASHES = 28;       // foam round things, and landings that are remembered

/** Where one ski has been. The newest spot rides along with it. */
class Trail {
  craft: Craft | null = null; n = 0; run = 0; force = 0;
  x = new Float32Array(SPOTS); z = new Float32Array(SPOTS); t = new Float32Array(SPOTS); l = new Float32Array(SPOTS); s = new Float32Array(SPOTS);

  add(x: number, z: number, t: number, s: number) {
    if (this.n === SPOTS) { for (const a of [this.x, this.z, this.t, this.l, this.s]) a.copyWithin(0, 1); this.n--; }
    const i = this.n++; if (i) this.run += Math.hypot(x - this.x[i - 1], z - this.z[i - 1]);
    this.x[i] = x; this.z[i] = z; this.t[i] = t; this.l[i] = this.run; this.s[i] = s;
  }

  follow(c: Craft, t: number, dt: number) {
    const cx = Math.cos(c.yaw), cz = Math.sin(c.yaw), x = c.x - cx * .55, z = c.z - cz * .55, v = Math.hypot(c.vx, c.vz);
    const last = this.n - 1, gone = last < 0 ? 1e9 : Math.hypot(x - this.x[last], z - this.z[last]);
    if (this.craft !== c || gone > 12 + v * .5) { // a new ski, or one that was put down somewhere else: a second of straight running behind it, if it is moving
      this.craft = c; this.n = 0; this.force = v > 4 ? 1 : 0;
      if (v > 4) for (let i = 9; i > 0; i--) this.add(x - c.vx * i * .11, z - c.vz * i * .11, t - i * .11, 1);
      this.add(x, z, t, this.force); this.add(x + cx * .01, z + cz * .01, t, this.force); return;
    }
    const want = c.air > .05 ? 0 : Math.min(1, Math.max(0, (v - 1.5) / 9)) * (.8 + .2 * c.throttle) + Math.min(.25, Math.abs(c.slide) * .05);
    this.force += (Math.min(1, want) - this.force) * Math.min(1, dt * (want < this.force ? 7 : 12));
    const p = this.n - 2, step = Math.hypot(x - this.x[p], z - this.z[p]);
    if (step < Math.max(1.1, v * .11)) { const k = this.n - 1; this.x[k] = x; this.z[k] = z; this.t[k] = t; this.s[k] = this.force; this.l[k] = this.run = this.l[p] + step; }
    else this.add(x, z, t, this.force);
  }
}

// The cross-section of a ski's trail. y: metres to the side, a: seconds since the ski was there, l: metres run, s: how hard it churned. Gives foam and bubbles below.
const TRAIL_GLSL = /* glsl */`
vec2 skiTrail(float y,float a,float l,float s){
  float n=texture2D(tFoam,vec2(l/6.1,y/3.7+.21)).r,m=texture2D(tFoam,vec2(l/2.3+.4,y/1.9)).b,q=n*.6+m*.4;
  // It wanders a little as it drifts, and where a ski left the water the foam frays out and does not stop at a line.
  y=abs(y+(sin(l*.31)+.6*sin(l*.83+2.))*.16*min(a,3.)); s=smoothstep(q*.62,q*.62+.34,s);
  float w=.30+.62*(1.-exp(-a*1.6))+.075*a;                                   // the jet's own wash, widening
  float e=y/(w*(.72+.6*q)),core=exp(-e*e*e*e)*exp(-a/4.4)*mix(1.,.40+.95*q,smoothstep(.03,.9,a));
  float o=.50+1.75*(1.-exp(-a*1.05))+.10*a;                                  // where the bow wave falls back in, to each side
  float g=(y-o*(.82+.36*m))/(.09+.20*a),arm=exp(-g*g)*(1.2*q-.18)*exp(-a/1.2)*.62;
  float lace=(1.-smoothstep(o*.45,o*1.15,y))*(.12+.80*n)*exp(-a/3.4)*.60;
  float end=1.-smoothstep(${(LIVE * .7).toFixed(1)},${LIVE.toFixed(1)},a);
  return vec2(max(core,max(arm,lace)),(1.-smoothstep(w*.8,o+.5,y))*exp(-a/8.))*s*end; }`;

const max = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } as const;
const common = { side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true } as const;
const dynamic = (n: number, k: number) => { const a = new THREE.BufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };

export class WakeMap {
  // Both keep smaller copies of themselves, so that wakes and foam far off lie still and do not sparkle.
  readonly rt = new THREE.WebGLRenderTarget(WM.px, WM.px, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true,
    anisotropy: 4, depthBuffer: false });
  readonly near = new THREE.WebGLRenderTarget(WM.nearPx, WM.nearPx, { format: THREE.RGFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true,
    anisotropy: 4, depthBuffer: false });
  readonly at = new THREE.Vector4(0, 0, WM.size, 0);
  readonly nearAt = new THREE.Vector4(0, 0, WM.near, 0);
  /** The tile of foam, once it has loaded. */
  readonly foam = { value: null as THREE.Texture | null };
  private time = { value: 0 };
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private wide = new THREE.Scene(); private close = new THREE.Scene();
  private boats: { mesh: THREE.Mesh; near: THREE.Mesh; p: THREE.BufferAttribute; a: THREE.BufferAttribute; b: THREE.BufferAttribute };
  private trails: { geo: THREE.BufferGeometry; p: THREE.BufferAttribute; a: THREE.BufferAttribute; wide: THREE.Mesh };
  private stamps: { geo: THREE.BufferGeometry; p: THREE.BufferAttribute; a: THREE.BufferAttribute; b: THREE.BufferAttribute };
  private runs = Array.from({ length: SKIS }, () => new Trail());
  private splashes = Array.from({ length: SPLASHES }, () => ({ x: 0, z: 0, t: -99, f: 0 })); private splash = 0;
  private n = 0; private fixed = 0; private fx = 1e9; private fz = 1e9; private look = new THREE.Vector3(); private old = new THREE.Color();

  constructor() {
    const toMap = 'gl_Position=vec4((position.x-w.x)/w.z*2.,(position.z-w.y)/w.z*2.,0.,1.);';
    { // boats: strips laid along the line each has taken
      const n = MOST * POINTS * SIDE, I: number[] = [], geo = new THREE.BufferGeometry(), p = dynamic(n, 3), a = dynamic(n, 4), b = dynamic(n, 4);
      for (let k = 0; k < MOST; k++) for (let i = 0; i < POINTS - 1; i++) for (let j = 0; j < SIDE - 1; j++) { const o = (k * POINTS + i) * SIDE + j, q = o + SIDE;
        I.push(o, o + 1, q, q, o + 1, q + 1); }
      geo.setAttribute('position', p); geo.setAttribute('a', a); geo.setAttribute('b', b); geo.setIndex(I);
      const mat = new THREE.ShaderMaterial({ ...common, uniforms: { w: { value: this.at }, tFoam: this.foam }, blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation,
        // a: side, age, speed, height · b: along x, along z, wave length, beam
        vertexShader: `attribute vec4 a,b; uniform vec4 w; varying vec4 vA,vB; varying vec2 vP; void main(){ vA=a; vB=b; vP=position.xz; ${toMap} }`,
        fragmentShader: '' });
      const frag = 'uniform sampler2D tFoam; varying vec4 vA,vB; varying vec2 vP;' + WAKE_GLSL + /* glsl */`
          // Foam: a broad flat wash down the middle that lasts, brighter at its two edges, and white on the first crest to each side until the wave has spent itself.
          float boatFoam(float y,float t,float amp,float lam,float beam){
            float n=texture2D(tFoam,vP/19.).r,m=texture2D(tFoam,vP/7.3+.4).r,q=n*.55+m*.45; y=abs(y);
            float w=beam*(.42+.030*t)*(.8+.45*q),wash=1.-smoothstep(w*.7,w*1.15,y),d=(y-w*.85)/(beam*.12+.05*t),rim=exp(-d*d);
            float mid=(wash*(.45+.4*q)+rim*.35)*exp(-t/11.);
            float k=6.2831853/lam,o=beam*.55+.5*sqrt(9.81/k)*t,e=(y-o-.04*lam)/(lam*.17),crest=exp(-e*e)*exp(-t*.21)*smoothstep(.10,.42,amp)*(.3+1.1*q);
            return clamp(max(mid,crest)*(1.-exp(-t*5.)),0.,1.); }`;
      mat.fragmentShader = frag + /* glsl */`
          void main(){ float y=vA.x,t=vA.y; if(t<0.) discard;
            float k=min(1.,vA.z/6.)*(1.-smoothstep(${(LAT * .75).toFixed(1)},${LAT.toFixed(1)},abs(y))),A=vA.w*k,h=wakeShape(y,t,A,vB.z,vB.w);
            float hy=(wakeShape(y+.15,t,A,vB.z,vB.w)-wakeShape(y-.15,t,A,vB.z,vB.w))/.3,ha=(wakeShape(y,t+.03,A,vB.z,vB.w)-h)/.03,al=-ha/max(2.,vA.z);
            vec2 d=normalize(vB.xy); gl_FragColor=vec4(h,hy*vec2(-d.y,d.x)+al*d,boatFoam(y,t,vA.w,vB.z,vB.w)*k); }`;
      const near = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...common, uniforms: { w: { value: this.nearAt }, tFoam: this.foam }, ...max, vertexShader: mat.vertexShader,
        fragmentShader: frag + `void main(){ if(vA.y<0.) discard; float f=boatFoam(vA.x,vA.y,vA.w,vB.z,vB.w)*min(1.,vA.z/6.); gl_FragColor=vec4(f,min(1.,f*1.2),0.,1.); }` }));
      near.frustumCulled = false; this.close.add(near);
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; this.wide.add(mesh); this.boats = { mesh, near, p, a, b };
    }
    { // skis' trails: one strip each, drawn into both squares
      const n = SKIS * SPOTS * 2, I: number[] = [], geo = new THREE.BufferGeometry(), p = dynamic(n, 3), a = dynamic(n, 4);
      for (let i = 0; i < SKIS * SPOTS - 1; i++) { const o = i * 2; if ((i + 1) % SPOTS) I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
      geo.setAttribute('position', p); geo.setAttribute('a', a); geo.setIndex(I);
      const vert = `attribute vec4 a; uniform vec4 w; varying vec4 vA; void main(){ vA=a;
        ${toMap} }`, frag = (out: string) => 'uniform sampler2D tFoam; varying vec4 vA;' + TRAIL_GLSL + `void main(){ vec2 f=skiTrail(vA.x,vA.y,vA.w,vA.z);
        gl_FragColor=${out}; }`;
      const wide = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...common, uniforms: { w: {
        value: this.at }, tFoam: this.foam }, vertexShader: vert, fragmentShader: frag('vec4(0.,0.,0.,f.x)'),
        ...max, blendEquation: THREE.AddEquation, blendEquationAlpha: THREE.MaxEquation }));
      const close = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...common, uniforms: { w: { value: this.nearAt }, tFoam: this.foam }, vertexShader: vert,
        fragmentShader: frag('vec4(f,0.,1.)'), ...max }));
      wide.renderOrder = 1; wide.frustumCulled = close.frustumCulled = false; this.wide.add(wide); this.close.add(close); this.trails = { geo, p, a, wide };
    }
    { // foam round things: a square each
      const n = STAMPS * 4, I: number[] = [], geo = new THREE.BufferGeometry(), p = dynamic(n, 3), a = dynamic(n, 4), b = dynamic(n, 4);
      for (let i = 0; i < STAMPS; i++) { const o = 4 * i; I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
      geo.setAttribute('position', p); geo.setAttribute('a', a); geo.setAttribute('b', b); geo.setIndex(I);
      const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...common, uniforms: { w: { value: this.nearAt }, tFoam: this.foam, time: this.time }, ...max,
        // a: where in the square (m), size (m) · b: what it is, how strong, age or a number of its own, spare
        vertexShader: `attribute vec4 a,b; uniform vec4 w; varying vec4 vA,vB; varying vec2 vP; void main(){ vA=a; vB=b; vP=position.xz; ${toMap} }`,
        fragmentShader: /* glsl */`uniform sampler2D tFoam; uniform float time; varying vec4 vA,vB; varying vec2 vP;
          void main(){ float n=texture2D(tFoam,vP/3.1+time*.006).r,m=texture2D(tFoam,vP/7.7-time*.004).g,q=n*.6+m*.4,k=vB.x,d; vec2 f=vec2(0.);
            if(k<.5){ d=length(vA.xy)-vA.z; }                                                                 // a post
            else if(k<1.5) d=vA.y;                                                                            // a wall: straight out from it
            else if(k<2.5){ vec2 e=abs(vA.xy)/vA.zw; d=(pow(pow(e.x,2.4)+pow(e.y,2.4),1./2.4)-1.)*vA.w; }     // a hull
            else { float r=length(vA.xy),g=vB.z,R=vA.z*(1.-exp(-g*2.2)),v=(r-R)/(.25+.22*g),u=exp(-v*v),i=1.-smoothstep(R*.8,R*1.05,r); // where something came down
              f=vec2(max(u*(.4+.9*q)*exp(-g/1.4),i*(.35+.7*q)*exp(-g/3.2)),i*exp(-g/5.))*vB.y*(1.-smoothstep(8.,11.,g)); gl_FragColor=vec4(f,0.,1.); return; }
            float lap=.5+.5*sin(time*1.9+vB.z+m*5.),w=(.10+.26*lap*vB.y)*(.4+1.3*q); f.x=vB.y*exp(-max(d,0.)/w)*(.65+.5*q);
            float ring=(d-.35-.45*fract(time*.31+vB.z*.16))/.09; f.x=max(f.x,exp(-ring*ring)*.16*vB.y*q); f.y=vB.y*exp(-max(d,0.)/.6)*.7; gl_FragColor=vec4(f,0.,1.); }` }));
      mesh.frustumCulled = false; this.close.add(mesh); this.stamps = { geo, p, a, b };
    }
  }

  /** Remembers where each ski is. Called once a frame, and by a test page for every tick it runs without drawing. */
  follow(v: View) {
    const n = Math.min(SKIS, v.skis.length); for (let i = 0; i < n; i++) if (v.skis[i].ghost) this.runs[i].n = 0; else this.runs[i].follow(v.skis[i].craft, v.t, v.dt);
    for (let i = n; i < SKIS; i++) this.runs[i].n = 0;
  }

  draw(v: View) {
    const look = v.cam.getWorldDirection(this.look), l = Math.hypot(look.x, look.z) || 1, put = (at: THREE.Vector4, size: number, px: number,
      ahead: number, every: number) => { const s = size / px * every; at.x = Math.round((v.x + look.x / l * ahead) / s) * s;
      at.y = Math.round((v.z + look.z / l * ahead) / s) * s; };
    // both move by whole dots, so that nothing in them crawls
    put(this.at, WM.size, WM.px, WM.size * .3, 8); put(this.nearAt, WM.near, WM.nearPx, WM.near * .5 - 13, 1); this.time.value = v.t;
    for (const s of v.shocks) if ((s.kind === 'land' || s.kind === 'stuff' || s.kind === 'slap') && s.force > .12) {
      const q = this.splashes[this.splash = (this.splash + 1) % SPLASHES]; q.x = s.x; q.z = s.z; q.t = v.t; q.f = s.force; }
    this.follow(v); this.layBoats(v); this.layTrails(v); this.layStamps(v);
    const r = v.stage.r, al = r.getClearAlpha(); r.getClearColor(this.old); r.setClearColor(0, 0);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.wide, this.cam); r.setRenderTarget(this.near); r.clear(); r.render(this.close, this.cam);
      r.setClearColor(this.old, al);
  }

  private layBoats(v: View) {
    const A = this.boats.a.array as Float32Array, B = this.boats.b.array as Float32Array, C = this.boats.p.array as Float32Array, reach = WM.size * .5 + 260; let q = 0;
    for (const k of v.sea.wakes.tracks) {
      if (q === MOST) break; const e = k.n - 1; if (k.n < 2 || Math.abs(k.x[e] - this.at.x) > reach || Math.abs(k.z[e] - this.at.y) > reach) continue;
      for (let i = 0; i < POINTS; i++) {
        // spots not used yet all lie on the last one
        const m = Math.min(i, e), p = Math.max(0, m - 1), f = Math.min(e, m + 1); let tx = k.x[f] - k.x[p], tz = k.z[f] - k.z[p]; const d = Math.hypot(tx, tz) || 1;
          tx /= d; tz /= d;
        for (let j = 0; j < SIDE; j++) { const y = (j / (SIDE - 1) * 2 - 1) * LAT, o = (q * POINTS + i) * SIDE + j; C[3 * o] = k.x[m] - tz * y;
          C[3 * o + 2] = k.z[m] + tx * y; A[4 * o] = y; A[4 * o + 1] = v.sea.t - k.t[m]; A[4 * o + 2] = k.v[m]; A[4 * o + 3] = k.amp; B[4 * o] = tx; B[4 * o + 1] = tz;
          B[4 * o + 2] = k.lam; B[4 * o + 3] = k.beam; }
      }
      q++;
    }
    this.boats.mesh.visible = this.boats.near.visible = q > 0; if (q) { this.boats.p.needsUpdate = this.boats.a.needsUpdate = this.boats.b.needsUpdate = true;
      this.boats.mesh.geometry.setDrawRange(0, q * (POINTS - 1) * (SIDE - 1) * 6); }
  }

  private layTrails(v: View) {
    const P = this.trails.p.array as Float32Array, A = this.trails.a.array as Float32Array; let top = 0;
    for (let k = 0; k < SKIS; k++) { const r = this.runs[k], n = r.n; if (n > 1) top = k + 1;
      for (let i = 0; i < SPOTS; i++) { const o = (k * SPOTS + i) * 2, m = Math.min(i, n - 1);
        if (n < 2) { P[3 * o] = P[3 * o + 3] = P[3 * o + 2] = P[3 * o + 5] = 1e6; continue; }
        const p = Math.max(0, m - 1), f = Math.min(n - 1, m + 1); let tx = r.x[f] - r.x[p], tz = r.z[f] - r.z[p]; const d = Math.hypot(tx, tz) || 1; tx /= d; tz /= d;
        for (let s = 0; s < 2; s++) { const y = s ? HALF : -HALF, q = o + s; P[3 * q] = r.x[m] - tz * y; P[3 * q + 2] = r.z[m] + tx * y; A[4 * q] = y;
          A[4 * q + 1] = v.t - r.t[m]; A[4 * q + 2] = r.s[m]; A[4 * q + 3] = r.l[m]; } } }
    this.trails.p.needsUpdate = this.trails.a.needsUpdate = true; this.trails.geo.setDrawRange(0, top * (SPOTS - 1) * 6);
  }

  // One square: its middle, which way it lies, how far it goes along and across, then what the shader wants to know.
  private stamp(x: number, z: number, cx: number, cz: number, a0: number, a1: number, b0: number, b1: number, sx: number, sy: number, kind: number,
    strong: number, age: number) {
    if (this.n >= STAMPS) return; const P = this.stamps.p.array as Float32Array, A = this.stamps.a.array as Float32Array, B = this.stamps.b.array as Float32Array;
    for (let i = 0; i < 4; i++) { const o = this.n * 4 + i, a = i === 1 || i === 2 ? a1 : a0, b = i > 1 ? b1 : b0; P[3 * o] = x + cx * a - cz * b;
      P[3 * o + 2] = z + cz * a + cx * b; A[4 * o] = a; A[4 * o + 1] = b; A[4 * o + 2] = sx; A[4 * o + 3] = sy; B[4 * o] = kind; B[4 * o + 1] = strong; B[4 * o + 2] = age;
      B[4 * o + 3] = 0; }
    this.n++;
  }

  private layStamps(v: View) {
    // things that stand still are looked up again only when the square has moved on
    const X = this.nearAt.x, Z = this.nearAt.y, R = WM.near * .72; if (Math.hypot(X - this.fx, Z - this.fz) > 8) {
      this.fx = X; this.fz = Z; this.n = 0; const W = v.world;
      W.near(X, Z, R + 8, (s, i) => { const seed = i * 2.399 % 6.283;
        if (s.kind === 'post') { if (Math.hypot(s.x0 - X, s.z0 - Z) < R + 8) this.stamp(s.x0, s.z0, 1, 0, -s.r - 1.6, s.r + 1.6, -s.r - 1.6, s.r + 1.6, s.r, s.r,
          0, .9, seed); }
        // `out` is the side of the line the water is on
        else if (s.kind === 'wall' || s.kind === 'wild') { const dx = s.x1 - s.x0, dz = s.z1 - s.z0, d = Math.hypot(dx, dz); if (d < .05) return;
          const [lx, lz] = W.landSide(s), out = dx * -lz + dz * lx > 0 ? 1 : -1;
          const cx = dx / d * out, cz = dz / d * out; this.stamp(out > 0 ? s.x0 : s.x1, out > 0 ? s.z0 : s.z1, cx, cz,
            -.4, d + .4, -.5, 2.2, d, 0, 1, s.kind === 'wall' ? .75 : .45, seed); } });
      this.fixed = this.n;
    }
    this.n = this.fixed;
    for (const b of v.boats) {
      if (Math.hypot(b.x - X, b.z - Z) > R + b.len) continue;
      // A fast boat touches the water only behind its bow.
      const plane = b.speed > 6.5 && b.len < 24, off = plane ? -.14 * b.len : 0, h = b.len * (plane ? .36 : .48), c = Math.cos(b.yaw), s = Math.sin(b.yaw);
      this.stamp(b.x + c * off, b.z + s * off, c, s, -h - 1.4, h + 1.4, -b.beam * .5 - 1.4, b.beam * .5 + 1.4, h, b.beam * (plane ? .41 : .47), 2, Math.min(1, .3 + b.speed * .1), b.id);
    }
    for (let i = 0; i < Math.min(SKIS, v.skis.length); i++) { const c = v.skis[i].craft; if (c.air > .05 || v.skis[i].ghost) continue;
      this.stamp(c.x, c.z, Math.cos(c.yaw), Math.sin(c.yaw), -2.4, 2.2, -1.2, 1.2, 1.45, .40, 2, Math.min(.95, .22 + Math.abs(c.speed) * .06), i * 1.7); }
    for (const s of this.splashes) { const age = v.t - s.t; if (age < 0 || age > 11) continue; const r = .9 + 2.1 * s.f;
      this.stamp(s.x, s.z, 1, 0, -r * 2.2, r * 2.2, -r * 2.2, r * 2.2, r, r, 3, .5 + .5 * s.f, age); }
    this.stamps.p.needsUpdate = this.stamps.a.needsUpdate = this.stamps.b.needsUpdate = true; this.stamps.geo.setDrawRange(0, this.n * 6);
  }
}
