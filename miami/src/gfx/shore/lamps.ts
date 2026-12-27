// Lamps after dark: their light on the ground, kept as one small picture of the whole map that every surface looks up, and the glow of each lamp itself.
import * as THREE from 'three';
import { PROBE, withShared } from '../common.ts';
import { lampMap } from './surface.ts';
const W = 1960,
  H = 1840,
  C = 2.5;
export const WARM = [1, 0.7, 0.4] as const,
  COOL = [0.8, 0.92, 1] as const;

export class Lamps {
  private p: number[] = [];
  private c: number[] = [];
  private s: number[] = [];
  private light = new Uint8Array(W * H);
  /** A lamp: where, its colour and strength, how wide it glows, and how far its light reaches on the ground (0 for none). */
  add(x: number, y: number, z: number, col: readonly [number, number, number], power: number, size: number, reach = 0, pool = 1) {
    this.p.push(x, y, z);
    this.c.push(col[0] * power, col[1] * power, col[2] * power);
    this.s.push(size);
    if (!reach) return;
    const i0 = Math.max(0, Math.floor((x - reach + 2450) / C)),
      i1 = Math.min(W - 1, Math.ceil((x + reach + 2450) / C)),
      j0 = Math.max(0, Math.floor((z - reach + 2300) / C)),
      j1 = Math.min(H - 1, Math.ceil((z + reach + 2300) / C));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = Math.hypot((i + 0.5) * C - 2450 - x, (j + 0.5) * C - 2300 - z) / reach;
        if (d < 1) {
          const k = j * W + i;
          this.light[k] = Math.min(255, this.light[k] + 255 * pool * (1 - d) ** 2 * (1 + 2 * d));
        }
      }
  }
  get count() {
    return this.s.length;
  }
  private mat = new THREE.ShaderMaterial({
    uniforms: withShared({ uTall: { value: 1000 } }),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader:
      `attribute vec3 c; attribute float s; uniform float uTall,uNight; uniform vec4 uHaze; varying vec3 vC; void main(){
          vec4 q=viewMatrix*vec4(position,1.); float d=max(.5,-q.z),px=s*projectionMatrix[1][1]*uTall*.5/d,r=clamp(px,3.,220.);
          gl_Position=projectionMatrix*q; gl_PointSize=r; vC=c*uNight*min(1.,px*px/(r*r)*2.5)*exp(-d*uHaze.x*1.3);
          if(uNight<.02) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader:
      'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float g=exp(-d*d*42.)*1.6+.07*pow(max(0.,1.-d),2.5); gl_FragColor=vec4(vC*g,1.); }',
  });
  private points(p: Float32Array, c: Float32Array, s: Float32Array) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('c', new THREE.BufferAttribute(c, 3));
    g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, this.mat),
      v = new THREE.Vector4();
    m.frustumCulled = false;
    m.layers.enable(PROBE);
    m.renderOrder = 200;
    m.onBeforeRender = r => {
      r.getCurrentViewport(v);
      this.mat.uniforms.uTall.value = v.w;
      this.mat.uniformsNeedUpdate = true;
    };
    return m;
  }
  /** All the standing lamps as one draw call. Fills the light map too. */
  still() {
    const t = new THREE.DataTexture(this.light, W, H, THREE.RedFormat);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    lampMap.value = t;
    const m = this.points(new Float32Array(this.p), new Float32Array(this.c), new Float32Array(this.s));
    this.p = [];
    this.c = [];
    return m;
  }
  /** Room for `n` lamps that move. */
  moving(n: number) {
    const m = this.points(new Float32Array(3 * n), new Float32Array(3 * n), new Float32Array(n));
    for (const k of ['position', 'c']) (m.geometry.getAttribute(k) as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    return m;
  }
}
