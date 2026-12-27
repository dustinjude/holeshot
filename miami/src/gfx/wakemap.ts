// Boats' wakes seen from straight above, drawn into one square round the player: height, two slopes and foam. The same formula the hulls ride (core/wakes.ts).
import * as THREE from 'three';
import { LAT, OLD, POINTS, WAKE_GLSL } from '../core/wakes.ts';
import { type View } from './stage.ts';
export const WM = { size: 320, px: 640 };
const MOST = 14, SIDE = 9; // boats at once, and how many strips the width of a wake is cut into
export class WakeMap {
  readonly rt = new THREE.WebGLRenderTarget(WM.px, WM.px, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  readonly at = new THREE.Vector4(0, 0, WM.size, 0); private geo = new THREE.BufferGeometry(); private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private a: THREE.BufferAttribute; private b: THREE.BufferAttribute; private c: THREE.BufferAttribute; private mat: THREE.ShaderMaterial; private was = 1;
  constructor() {
    const n = MOST * POINTS * SIDE, I: number[] = []; this.a = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.BufferAttribute(new Float32Array(n * 3), 3); for (const q of [this.a, this.b, this.c]) q.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute('position', this.c); this.geo.setAttribute('a', this.a); this.geo.setAttribute('b', this.b);
    for (let k = 0; k < MOST; k++) for (let i = 0; i < POINTS - 1; i++) for (let j = 0; j < SIDE - 1; j++) { const p = (k * POINTS + i) * SIDE + j, q = p + SIDE; I.push(p, p + 1, q, q, p + 1, q + 1); } this.geo.setIndex(I);
    this.mat = new THREE.ShaderMaterial({ uniforms: { w: { value: this.at } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'attribute vec4 a,b; uniform vec4 w; varying vec4 vA,vB; void main(){ vA=a; vB=b; gl_Position=vec4((position.x-w.x)/w.z*2.,(position.z-w.y)/w.z*2.,0.,1.); }',   // a: side, age, speed, height · b: along x, along z, wave length, beam
      fragmentShader: WAKE_GLSL + `varying vec4 vA,vB; void main(){ float y=vA.x,t=vA.y; if(t<0.) discard; float k=min(1.,vA.z/6.)*(1.-smoothstep(${(LAT * .75).toFixed(1)},${LAT.toFixed(1)},abs(y))),A=vA.w*k; float h=wakeShape(y,t,A,vB.z,vB.w),hy=(wakeShape(y+.15,t,A,vB.z,vB.w)-wakeShape(y-.15,t,A,vB.z,vB.w))/.3,ha=(wakeShape(y,t+.03,A,vB.z,vB.w)-h)/.03,al=-ha/max(2.,vA.z); vec2 d=normalize(vB.xy); gl_FragColor=vec4(h,hy*vec2(-d.y,d.x)+al*d,wakeFoam(y,t,A,vB.w,vB.z)*k); }` });
    const m = new THREE.Mesh(this.geo, this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  draw(v: View) {
    const look = v.cam.getWorldDirection(new THREE.Vector3()), l = Math.hypot(look.x, look.z) || 1, s = WM.size / WM.px * 8; this.at.x = Math.round((v.x + look.x / l * WM.size * .3) / s) * s; this.at.y = Math.round((v.z + look.z / l * WM.size * .3) / s) * s;
    const near = v.sea.wakes.tracks.filter(k => k.n > 1 && Math.abs(k.x[k.n - 1] - this.at.x) < WM.size * .5 + 260 && Math.abs(k.z[k.n - 1] - this.at.y) < WM.size * .5 + 260).slice(0, MOST), A = this.a.array as Float32Array, B = this.b.array as Float32Array, C = this.c.array as Float32Array;
    near.forEach((k, q) => { for (let i = 0; i < k.n; i++) { const p = Math.max(0, i - 1), e = Math.min(k.n - 1, i + 1); let tx = k.x[e] - k.x[p], tz = k.z[e] - k.z[p]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; for (let j = 0; j < SIDE; j++) { const y = (j / (SIDE - 1) * 2 - 1) * LAT, o = (q * POINTS + i) * SIDE + j; C[3 * o] = k.x[i] - tz * y; C[3 * o + 2] = k.z[i] + tx * y; A[4 * o] = y; A[4 * o + 1] = v.sea.t - k.t[i]; A[4 * o + 2] = k.v[i]; A[4 * o + 3] = k.amp; B[4 * o] = tx; B[4 * o + 1] = tz; B[4 * o + 2] = k.lam; B[4 * o + 3] = k.beam; } }
      for (let i = k.n; i < POINTS; i++) for (let j = 0; j < SIDE; j++) { const o = (q * POINTS + i) * SIDE + j, f = (q * POINTS + k.n - 1) * SIDE + j; C[3 * o] = C[3 * f]; C[3 * o + 2] = C[3 * f + 2]; } });
    if (near.length || this.was) { for (const q of [this.a, this.b, this.c]) q.needsUpdate = true; this.geo.setDrawRange(0, near.length * (POINTS - 1) * (SIDE - 1) * 6); const r = v.stage.r, old = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(old); r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(); if (near.length) r.render(this.scene, this.cam); r.setClearColor(old, al); } this.was = near.length; void OLD;
  }
}
