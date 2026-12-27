// The drawing pipeline. One frame: the parts' own small targets, one side of the reflection cube, the shadow map, the scene into a smoothed high-range
// target, then bloom, sharpening, exposure and colour onto the page. The size the scene is drawn at can change every frame without making anything anew.
import * as THREE from 'three';
import { COMMON, PROBE, U } from './common.ts';
import { HOURS, type Hour } from './hours.ts';
import { type Boat, type Craft, type Hit } from '../core/types.ts';
import { type Sea } from '../core/sea.ts';
import { type World } from '../core/world.ts';
import { cityShade } from './shade.ts';

/** One ski to draw: how it moves and who is on it (`look` counts through LOOKS in skis.ts). */
export interface SkiView { craft: Craft; look: number; me: boolean }
/** A knock, a landing, a slap that happened since the last picture, and which ski it happened to (its place in `skis`). */
export interface Shock extends Hit { ski: number }
/** What a part gets to see each frame. */
export interface View { t: number; dt: number; frame: number; cam: THREE.PerspectiveCamera; x: number; z: number; sea: Sea; world: World; skis: SkiView[]; boats: Boat[]; shocks: Shock[]; stage: Stage; hour: Hour }
/** One thing on screen: water, sky, city, skis. `object` goes in the scene once. */
export interface Part { name: string; object?: THREE.Object3D; ready?: Promise<unknown>; hour?(h: Hour, s: Stage): void; before?(v: View): void; update(v: View): void }

const quad = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), QV = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export const DENSITY = { most: 2.25, least: 1.25, start: 2 };       // pixels drawn for each point on the page
export const SAMPLES = 4;

export class Stage {
  readonly r: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(66, .46, .25, 9000);
  readonly sun = new THREE.DirectionalLight(0xffffff, 1); readonly parts: Part[] = []; hour: Hour = HOURS.noon; frame = 0;
  readonly rt: THREE.WebGLRenderTarget; private half: THREE.WebGLRenderTarget; private down: THREE.WebGLRenderTarget[] = []; private up: THREE.WebGLRenderTarget[] = [];
  density = DENSITY.start; private w = 1; private h = 1; private world: World; private one = new THREE.Mesh(quad); private flatScene = new THREE.Scene();
  private skyCube: THREE.WebGLCubeRenderTarget; private envCube: THREE.WebGLCubeRenderTarget; private probe: THREE.CubeCamera; private skyCam: THREE.CubeCamera; private pm: THREE.PMREMGenerator; private pmrem: THREE.WebGLRenderTarget | null = null; private skyDirty = true;
  readonly mats: Record<'first' | 'down' | 'up' | 'last', THREE.ShaderMaterial>;
  /** Set by whoever draws water on the lens: rg bends the picture, b is how wet. */ lens: THREE.Texture | null = null;
  bloom = .06; speed = 0; // `speed` 0 to 1 pulls the picture at its edges

  constructor(canvas: HTMLCanvasElement, world: World, width: number, height: number, o: { dpr?: number; samples?: number } = {}) {
    this.world = world; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false }); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.w = width; this.h = height; this.dpr = Math.min(3, o.dpr ?? 2); const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
    const [mw, mh] = this.most(); this.rt = new THREE.WebGLRenderTarget(mw, mh, { type: THREE.HalfFloatType, samples: o.samples ?? SAMPLES, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(mw, mh, THREE.UnsignedIntType) });
    this.half = new THREE.WebGLRenderTarget(mw >> 1, mh >> 1, { ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); for (let i = 0; i < 5; i++) { this.down.push(new THREE.WebGLRenderTarget(Math.max(4, mw >> (i + 2)), Math.max(4, mh >> (i + 2)), half)); this.up.push(new THREE.WebGLRenderTarget(Math.max(4, mw >> (i + 2)), Math.max(4, mh >> (i + 2)), half)); }
    r.setPixelRatio(1); r.setSize(Math.round(width * this.dpr), Math.round(height * this.dpr), false);
    const cube = (n: number) => new THREE.WebGLCubeRenderTarget(n, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.skyCube = cube(256); this.envCube = cube(128); this.skyCam = new THREE.CubeCamera(1, 20000, this.skyCube); this.probe = new THREE.CubeCamera(1, 9000, this.envCube); this.probe.layers.set(PROBE); this.pm = new THREE.PMREMGenerator(r);
    const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.set(2048, 2048); s.camera.near = 1; s.camera.far = 400; s.bias = -.0004; s.normalBias = .03; s.radius = 1.6; const q = s.camera; q.left = q.bottom = -34; q.right = q.top = 34; this.scene.add(this.sun, this.sun.target);
    U.tSky.value = this.skyCube.texture; U.tEnv.value = this.envCube.texture; U.tPrev.value = this.half.texture; U.tPrevZ.value = this.rt.depthTexture; U.uNearFar.value.set(this.cam.near, this.cam.far);
    { const f = new Uint8Array(2 * world.w * world.h); for (let i = 0; i < world.w * world.h; i++) { f[2 * i] = world.sd[i]; f[2 * i + 1] = world.dep[i]; } const t = new THREE.DataTexture(f, world.w, world.h, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.tField.value = t; }
    const M = (frag: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: QV, fragmentShader: 'varying vec2 vUv;' + frag, depthTest: false, depthWrite: false }), T = () => ({ value: null as THREE.Texture | null }), V2 = () => ({ value: new THREE.Vector2(1, 1) });
    this.mats = { // the first step down also takes the sting out of single very bright pixels, which would flicker in the bloom
      first: M('uniform sampler2D t; uniform vec2 px,uv1; vec3 g(vec2 o){ vec3 c=min(texture2D(t,min(vUv*uv1+o*px,uv1-px*.5)).rgb,vec3(60.)); return c; } void main(){ vec3 a=g(vec2(-.5)),b=g(vec2(.5,-.5)),c=g(vec2(-.5,.5)),d=g(vec2(.5)); vec4 w=1./(1.+vec4(max(a.r,max(a.g,a.b)),max(b.r,max(b.g,b.b)),max(c.r,max(c.g,c.b)),max(d.r,max(d.g,d.b)))*.25); gl_FragColor=vec4((a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.)),1.); }', { t: T(), px: V2(), uv1: V2() }),
      down: M('uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+px*vec2(1,1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,-1)).rgb; gl_FragColor=vec4(c/8.,1.); }', { t: T(), px: V2() }),
      up: M('uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ float w=(i==0?2.:1.)*(j==0?2.:1.); c+=texture2D(b,vUv+px*vec2(i,j)).rgb*w; } gl_FragColor=vec4(texture2D(t,vUv).rgb+c/16.*k,1.); }', { t: T(), b: T(), px: V2(), k: { value: 1 } }),
      last: M(LAST, { t: T(), b: T(), lens: T(), uv1: V2(), px: V2(), out1: V2(), k: { value: new THREE.Vector4() }, g: { value: new THREE.Vector4() }, time: U.uTime, wet: { value: 0 } }),
    };
    this.flatScene.add(this.one); this.one.frustumCulled = false; this.size(width, height);
  }
  private dpr: number;
  private most(): [number, number] { return [Math.ceil(this.w * DENSITY.most), Math.ceil(this.h * DENSITY.most)]; }
  /** The page changed shape. */
  size(w: number, h: number) { const turned = w !== this.w || h !== this.h; this.w = w; this.h = h; const [mw, mh] = this.most(); if (turned) { this.rt.setSize(mw, mh); this.half.setSize(mw >> 1, mh >> 1); this.down.forEach((d, i) => { d.setSize(Math.max(4, mw >> (i + 2)), Math.max(4, mh >> (i + 2))); this.up[i].setSize(d.width, d.height); }); this.r.setSize(Math.round(w * this.dpr), Math.round(h * this.dpr), false); } this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  add(...p: Part[]) { for (const q of p) { this.parts.push(q); if (q.object) this.scene.add(q.object); q.hour?.(this.hour, this); } }
  part<T extends Part>(name: string) { return this.parts.find(p => p.name === name) as T | undefined; }

  /** Changes the light. The sky part draws the new sky; the cubes are made again on the next frame. */
  light(h: Hour) {
    this.hour = h; const a = h.sun[0] * Math.PI / 180, e = h.sun[1] * Math.PI / 180; U.uSun.value.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); U.uSunCol.value.setRGB(...h.sunCol); this.sun.color.setRGB(h.sunCol[0], h.sunCol[1], h.sunCol[2]); this.sun.intensity = Math.PI;
    U.uHaze.value.set(h.haze[0], h.haze[1], h.haze[2], 0); U.uNight.value = h.night; (U.tShade.value as THREE.Texture | null)?.dispose(); U.tShade.value = cityShade(this.world, U.uSun.value); for (const p of this.parts) p.hour?.(h, this); this.skyDirty = true;
  }
  private bakeSky(v: View) {
    const sky = this.part('sky'); if (!sky?.object) return; const r = this.r; const seen = this.scene.children.map(c => c.visible); this.scene.children.forEach(c => { c.visible = c === sky.object; }); (sky as Part & { disc?(on: boolean): void }).disc?.(false); this.skyCam.position.set(0, 2, 0); this.skyCam.update(r, this.scene); (sky as Part & { disc?(on: boolean): void }).disc?.(true); this.scene.children.forEach((c, i) => { c.visible = seen[i]; });
    this.probe.position.set(v.x, 3, v.z); this.probe.update(r, this.scene); this.pmrem?.dispose(); this.pmrem = this.pm.fromCubemap(this.envCube.texture as THREE.CubeTexture); this.scene.environment = this.pmrem.texture; this.skyDirty = false;
  }
  private probeSide = 0;
  // Keeps the reflection cube round the player fresh, one side a frame.
  private probeFace(v: View) {
    const r = this.r, side = this.probeSide = (this.probeSide + 1) % 6; if (side === 3) return; // straight down is only ever water
    if (side === 0) this.probe.position.set(v.x, 3, v.z); this.probe.updateMatrixWorld(); if (this.probe.coordinateSystem !== r.coordinateSystem) { this.probe.coordinateSystem = r.coordinateSystem; this.probe.updateCoordinateSystem(); }
    const tx = this.envCube.texture, keep = tx.generateMipmaps; tx.generateMipmaps = side === 5; const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.envCube, side); r.clear(); r.render(this.scene, this.probe.children[side] as THREE.Camera); tx.generateMipmaps = keep; r.shadowMap.autoUpdate = sh;
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.one.material = m; this.r.setRenderTarget(to); this.r.render(this.flatScene, flat); }

  draw(v: View) {
    const r = this.r, sw = Math.round(this.w * this.density), sh = Math.round(this.h * this.density), rt = this.rt; this.frame++; r.info.reset(); U.uTime.value = v.t; // one light follows the player, on whole texels so that its edges do not crawl
    { const s = this.sun.shadow, box = s.camera.right * 2, tex = box / s.mapSize.x, d = U.uSun.value, ax = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), ay = new THREE.Vector3().crossVectors(ax, d), c = new THREE.Vector3(v.x, 0, v.z).addScaledVector(new THREE.Vector3(this.cam.getWorldDirection(new THREE.Vector3()).x, 0, this.cam.getWorldDirection(new THREE.Vector3()).z).normalize(), 14), a = Math.round(c.dot(ax) / tex) * tex, b = Math.round(c.dot(ay) / tex) * tex, e = c.dot(d); c.set(0, 0, 0).addScaledVector(ax, a).addScaledVector(ay, b).addScaledVector(d, e); this.sun.target.position.copy(c); this.sun.position.copy(c).addScaledVector(d, 200); }
    for (const p of this.parts) p.update(v); for (const p of this.parts) p.before?.(v); if (this.skyDirty) this.bakeSky(v); else this.probeFace(v);
    rt.viewport.set(0, 0, sw, sh); rt.scissor.set(0, 0, sw, sh); r.setRenderTarget(rt); r.clear(); r.render(this.scene, this.cam);
    U.tNear.value = this.sun.shadow.map?.depthTexture ?? null; U.uNearOn.value = U.tNear.value ? 1 : 0; U.uNearM.value.copy(this.sun.shadow.matrix);
    const uv = U.uPrevUV.value.set(sw / rt.width, sh / rt.height); U.uPrevVP.value.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse);
    const { first, down, up, last } = this.mats; const hw = Math.ceil(sw / 2), hh = Math.ceil(sh / 2); first.uniforms.t.value = rt.texture; first.uniforms.px.value.set(1 / rt.width, 1 / rt.height); first.uniforms.uv1.value.copy(uv); void hw; void hh; this.pass(first, this.half); // from here on everything fills its target
    U.uPrevUV.value.copy(uv); let src = this.half; this.down.forEach(d => { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.pass(down, d); src = d; });
    for (let i = this.down.length - 2; i >= 0; i--) { up.uniforms.t.value = this.down[i].texture; up.uniforms.b.value = (i === this.down.length - 2 ? this.down[i + 1] : this.up[i + 1]).texture; up.uniforms.px.value.set(1 / this.down[i + 1].width, 1 / this.down[i + 1].height); this.pass(up, this.up[i]); }
    const u = last.uniforms, g = v.hour.grade; u.t.value = rt.texture; u.b.value = this.up[0].texture; u.lens.value = this.lens; u.wet.value = this.lens ? 1 : 0; u.uv1.value.copy(uv); u.px.value.set(1 / rt.width, 1 / rt.height); u.k.value.set(v.hour.exposure, this.bloom, this.speed, this.cam.aspect); u.g.value.set(g.contrast, g.sat, g.warm, g.lift); this.pass(last, null);
  }
  /** What the last frame cost, for the read-out. */
  cost() { const i = this.r.info; return { calls: i.render.calls, tris: i.render.triangles, tex: i.memory.textures, geo: i.memory.geometries, programs: i.programs?.length ?? 0 }; }
}

// The last step: sharpen, bend by water on the lens, bloom, expose, a film curve, colour, a little grain against banding, then to the page's own encoding.
const LAST = /* glsl */`
uniform sampler2D t,b,lens; uniform vec2 uv1,px; uniform vec4 k,g; uniform float time,wet;
vec3 get(vec2 p){ return texture2D(t,clamp(p*uv1,px*.5,uv1-px*.5)).rgb; }
vec3 film(vec3 x){ x=max(vec3(0.),x); mat3 i=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=i*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(o*x,0.,1.); }
void main(){ vec2 p=vUv,c=p-.5; if(wet>.5){ vec3 l=texture2D(lens,p).rgb; p+=(l.rg-.5)*.09*l.b; }
  vec2 e=px/uv1; vec3 m=get(p),n=get(p+vec2(0.,e.y)),s=get(p-vec2(0.,e.y)),w=get(p-vec2(e.x,0.)),r=get(p+vec2(e.x,0.)); vec3 lo=min(m,min(min(n,s),min(w,r))),hi=max(m,max(max(n,s),max(w,r))); vec3 a=sqrt(clamp(min(lo,4.-hi)/max(hi,1e-3),0.,1.))*-.14; vec3 x=(m+a*(n+s+w+r))/(1.+4.*a);
  float q=dot(c*vec2(min(1.,k.w*1.6),1.),c*vec2(min(1.,k.w*1.6),1.)); if(k.z>.01){ vec3 z=x; for(int i=1;i<5;i++) z+=get(p-c*float(i)*.012*k.z*smoothstep(.06,.3,q)); x=mix(x,z/5.,smoothstep(.06,.2,q)); }
  x=mix(x,texture2D(b,p).rgb/4.,k.y); x*=k.x*(1.-q*.55); x*=vec3(1.+g.z,1.,1.-g.z); x=film(x); float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(vec3(l),x,g.y); x=(x-.5)*g.x+.5+g.w; x=clamp(x,0.,1.); x=mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));
  float gr=fract(sin(dot(gl_FragCoord.xy+fract(time)*61.7,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(x+(gr-.5)/200.,1.); }`;
void COMMON;
