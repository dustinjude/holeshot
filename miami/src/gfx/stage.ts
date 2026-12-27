// The drawing pipeline. One frame: the parts' own small targets, the shadow map, now and then one side of the reflection cube, the scene into a smoothed high-range
// target, then a half-size copy (which the water also reads in the next frame), glow, how bright it all is, and one last pass onto the page: sharpen, expose, film.
// The size the scene is drawn at can change every frame without making anything anew: it uses a corner of a target that is large enough for the most.
import * as THREE from 'three';
import { COMMON, PROBE, U } from './common.ts';
import { filmCube, FILM_GLSL } from './film.ts';
import { Governor } from './governor.ts';
import { HOURS, type Hour } from './hours.ts';
import { type Band, type Boat, type Craft, type Hit, type Person } from '../core/types.ts';
import { type Sea } from '../core/sea.ts';
import { type World } from '../core/world.ts';
import { cityShade } from './shade.ts';
import { type SkyPart } from './sky.ts';

/** One ski to draw. `look` is a place in LOOKS (gfx/skis/looks.ts): whose colours, and who rides it. */
export interface SkiView {
  craft: Craft; look: number; me: boolean;
  /** Who sits behind the rider: a name in LOOKS. */
  back?: string;
  /** What whoever is on it does; left out, they ride. 'none': nobody is on it. 'wave': sitting on a dead ski with one arm up. */
  does?: 'none' | 'sit' | 'wave';
  /** One arm points that way for as long as this is set: a heading on the map. */
  point?: number;
  /** Only a memory of a run: pale, see-through, throws nothing up and casts nothing. */
  ghost?: boolean;
}
/** A knock, a landing, a slap that happened since the last picture, and which ski it happened to (its place in `skis`). */
export interface Shock extends Hit { ski: number }
/** What a part gets to see each frame. */
export interface View { t: number; dt: number; frame: number; cam: THREE.PerspectiveCamera; x: number; z: number; sea: Sea; world: World; skis: SkiView[]; boats: Boat[]; people: Person[]; bands: Band[];
  shocks: Shock[]; stage: Stage; hour: Hour }
/** One thing on screen: water, sky, city, skis. `object` goes in the scene once. */
export interface Part { name: string; object?: THREE.Object3D; ready?: Promise<unknown>; hour?(h: Hour, s: Stage): void; before?(v: View): void; update(v: View): void }

export const DENSITY = { most: 2.25, least: 1.25, start: 2 };       // pixels drawn for each point on the page
export const SAMPLES = 4;
const NEAR = 10, FAR = 50, TILE = 1536;                             // half the width of the two shadow maps in metres, and their side in texels
const SHADOW = 31;                                                  // the layer that only the sun is on, for the pass that draws nothing but shadows

const quad = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const QV = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const D = new THREE.Vector3(), F = new THREE.Vector3(), AX = new THREE.Vector3(), AY = new THREE.Vector3(), C = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0),
  M4 = new THREE.Matrix4();

export class Stage {
  readonly r: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly cam = new THREE.PerspectiveCamera(66, .46, .25, 9000);
  readonly sun = new THREE.DirectionalLight(0xffffff, 1);
  readonly parts: Part[] = [];
  readonly rt: THREE.WebGLRenderTarget;
  readonly governor: Governor;
  readonly mats: Record<'first' | 'glow' | 'eye' | 'last', THREE.ShaderMaterial>;
  hour: Hour = HOURS.noon;
  frame = 0;
  /** Set by whoever draws water on the lens: rg bends the picture, b is how wet. */
  lens: THREE.Texture | null = null;
  /** How much of the picture spills into its surroundings. */
  bloom = .05;
  /** 0 to 1 pulls the picture at its edges. */
  speed = 0;
  /** True while the browser has taken the graphics away. Drawing stops by itself and goes on when it comes back; `onlost` says which. */
  lost = false;
  onlost: ((lost: boolean) => void) | null = null;

  private w: number; private h: number; private dpr: number; private world: World;
  private one = new THREE.Mesh(quad); private flatScene = new THREE.Scene();
  private half: THREE.WebGLRenderTarget; private glow: THREE.WebGLRenderTarget; private eyes: THREE.WebGLRenderTarget[];
  private skyCube: THREE.WebGLCubeRenderTarget; private envCube: THREE.WebGLCubeRenderTarget; private probe: THREE.CubeCamera; private skyCam: THREE.CubeCamera;
  private pm: THREE.PMREMGenerator; private pmrem: THREE.WebGLRenderTarget | null = null; private pmAt = new THREE.Vector2();
  private shadeScene = new THREE.Scene(); private shadeEye = new THREE.PerspectiveCamera(); private cams: THREE.OrthographicCamera[] = [];
  private cones = [new THREE.Frustum(), new THREE.Frustum()]; private shadeMap: THREE.WebGLRenderTarget;
  private skyScene = new THREE.Scene();
  private skyDirty = true; private settle = 0; private last = 0; private side = 0; private skySide = 0; private asked = 0;

  constructor(canvas: HTMLCanvasElement, world: World, width: number, height: number, o: { dpr?: number; samples?: number } = {}) {
    this.world = world; this.w = width; this.h = height; this.dpr = Math.min(3, o.dpr ?? 2);
    // Never less than two samples: the water reads the last frame's depth while this one is drawn, which only works because the smoothed target is a different one.
    const samples = Math.max(2, o.samples ?? SAMPLES); this.governor = new Governor(DENSITY, samples);
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setPixelRatio(1); r.setSize(Math.round(width * this.dpr), Math.round(height * this.dpr), false);
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; this.onlost?.(true); });
    // Values that are flat across a triangle are the same at all its corners here, so the corner that iPhones like best is as good as any. And three counts textures of both kinds of
    // shader against the limit of one, which fills the console.
    const tune = () => { const gl = r.getContext(), p = gl.getExtension('WEBGL_provoking_vertex'); p?.provokingVertexWEBGL(p.FIRST_VERTEX_CONVENTION_WEBGL);
      (r.capabilities as { maxTextures: number }).maxTextures = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS); }; tune();
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; tune(); this.fresh(); this.onlost?.(false); });

    const [mw, mh] = this.most(), soft = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
    this.rt = new THREE.WebGLRenderTarget(mw, mh,
      { type: THREE.HalfFloatType, samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(mw, mh, THREE.UnsignedIntType) });
    this.half = new THREE.WebGLRenderTarget(mw >> 1, mh >> 1, { ...soft, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.glow = new THREE.WebGLRenderTarget(mw >> 2, mh >> 2, soft);
    this.eyes = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...soft, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));

    const cube = (n: number) => new THREE.WebGLCubeRenderTarget(n,
      { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.skyCube = cube(256); this.envCube = cube(128); this.skyCam = new THREE.CubeCamera(1, 20000, this.skyCube); this.probe = new THREE.CubeCamera(1, 9000, this.envCube);
    this.probe.layers.set(PROBE); this.skyCam.position.set(0, 2, 0);
    this.pm = new THREE.PMREMGenerator(r);

    // Two shadow maps side by side in one texture: a fine one of 20 m round the ski, where a texel is 13 mm, and a coarse one of 100 m for docks, palms and boats, at 65 mm. The
    // library draws them, but only when asked (see `shadows`), and every material looks them up through sunNear, so that the main pass is never interrupted.
    this.shadeMap = new THREE.WebGLRenderTarget(TILE * 2, TILE, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(TILE * 2, TILE, THREE.UnsignedShortType) });
    { const d = this.shadeMap.depthTexture!; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; }
    for (const b of [NEAR, FAR]) { const c = new THREE.OrthographicCamera(-b, b, b, -b, 1, b === NEAR ? 220 : 620); c.layers.mask = 1 | 1 << 30; this.cams.push(c); }
    const s = this.sun.shadow as unknown as { map: THREE.WebGLRenderTarget; mapSize: THREE.Vector2; camera: THREE.Camera; getViewportCount(): number;
      getViewport(i: number): THREE.Vector4; getCamera(i: number): THREE.Camera; getFrustum(i: number): THREE.Frustum; getFrameExtents(): THREE.Vector2; updateMatrices(): void };
    const ports = [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(1, 0, 1, 1)], extent = new THREE.Vector2(2, 1);
    s.map = this.shadeMap; s.mapSize.set(TILE, TILE); s.camera.layers.mask = 1 | 1 << 30; s.getViewportCount = () => 2; s.getViewport = i => ports[i];
    s.getCamera = i => this.cams[i]; s.getFrustum = i => this.cones[i]; s.getFrameExtents = () => extent; s.updateMatrices = () => { /* done in `shadows` */ };
    this.sun.castShadow = false; this.sun.layers.enable(PROBE); this.sun.layers.enable(SHADOW); this.scene.add(this.sun, this.sun.target); this.shadeEye.layers.set(SHADOW);
    this.shadeScene.children = this.scene.children; this.shadeScene.matrixWorldAutoUpdate = false; this.scene.matrixWorldAutoUpdate = false;

    U.tSky.value = this.skyCube.texture; U.tEnv.value = this.envCube.texture; U.tPrev.value = this.half.texture; U.tPrevZ.value = this.rt.depthTexture;
    U.uNearFar.value.set(this.cam.near, this.cam.far); U.tNear.value = this.shadeMap.depthTexture; U.uNearOn.value = 1;
    {
      const n = world.w * world.h, f = new Uint8Array(2 * n); for (let i = 0; i < n; i++) { f[2 * i] = world.sd[i]; f[2 * i + 1] = world.dep[i]; }
      const t = new THREE.DataTexture(f, world.w, world.h, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1;
      t.needsUpdate = true; U.tField.value = t;
    }
    const M = (frag: string, u: Record<string,
      THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: QV, fragmentShader: 'varying vec2 vUv;' + frag, depthTest: false, depthWrite: false });
    const T = () => ({ value: null as THREE.Texture | null }), V2 = () => ({ value: new THREE.Vector2(1, 1) }), V4 = () => ({ value: new THREE.Vector4() });
    this.mats = {
      first: M(FIRST, { t: T(), px: V2(), uv1: V2() }),
      glow: M(GLOW, { t: { value: this.half.texture } }),
      eye: M(EYE, { t: { value: this.half.texture }, was: T(), k: V4() }),
      last: M(LAST, { t: { value: this.rt.texture }, b: { value: this.glow.texture }, h: { value: this.half.texture }, eye: T(), film: { value: null }, lens: T(), uv1: V2(), px: V2(), k: V4(), time: U.uTime,
        wet: { value: 0 } }),
    };
    this.one.frustumCulled = false; this.flatScene.add(this.one); this.cam.aspect = width / height; this.cam.updateProjectionMatrix();
  }

  /** Pixels drawn for each point. Setting it by hand switches the governor off; `governor.on = true` hands it back. */
  get density() { return this.governor.now.density; }
  set density(d: number) { this.governor.on = false; this.governor.now.density = Math.min(DENSITY.most, Math.max(.5, d)); this.governor.now.state = 'held'; }

  private most(): [number, number] { return [Math.ceil(this.w * DENSITY.most), Math.ceil(this.h * DENSITY.most)]; }
  /** The page changed shape. Small changes (a browser bar sliding away) use the targets that are there; only turning the phone makes new ones. */
  size(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h; const [mw, mh] = this.most(), rt = this.rt;
    if (mw > rt.width || mh > rt.height || mw * mh < rt.width * rt.height * .6) { rt.setSize(mw, mh); this.half.setSize(mw >> 1, mh >> 1); this.glow.setSize(mw >> 2, mh >> 2); }
    this.r.setSize(Math.round(w * this.dpr), Math.round(h * this.dpr), false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.settle = 0;
  }
  add(...p: Part[]) { for (const q of p) { this.parts.push(q); if (q.object) this.scene.add(q.object); q.hour?.(this.hour, this);
    if (q.name === 'sky' && q.object) this.skyScene.children = [q.object]; } }
  part<T extends Part>(name: string) { return this.parts.find(p => p.name === name) as T | undefined; }

  /** Changes the light. If the sky of that hour still has to be fetched, everything stays as it is until it is here, so that sky and light change together. */
  light(h: Hour) {
    const ask = ++this.asked, here = this.part<SkyPart>('sky')?.fetch(h) ?? true;
    if (here === true) this.apply(h); else { const go = () => { if (ask === this.asked) this.apply(h); }; here.then(go, go); }
  }
  /** Fetches the sky of an hour that is coming, so that the change is instant. */
  soon(h: Hour) { this.part<SkyPart>('sky')?.fetch(h); }
  private apply(h: Hour) {
    this.hour = h; const a = h.sun[0] * Math.PI / 180, e = h.sun[1] * Math.PI / 180;
    U.uSun.value.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); U.uSunCol.value.setRGB(...h.sunCol); this.sun.color.setRGB(...h.sunCol);
    this.sun.intensity = Math.PI;
    U.uHaze.value.set(h.haze[0], h.haze[1], h.haze[2], h.clouds); U.uNight.value = h.night;
    U.tShade.value = cityShade(this.world, U.uSun.value, U.tShade.value as THREE.DataTexture | null);
    const f = this.mats.last.uniforms.film; f.value = filmCube(h, f.value ?? undefined);
    for (const p of this.parts) p.hour?.(h, this); this.fresh();
  }
  /** True when the light has changed since the last picture: a page that stands still must draw once more. */
  get stale() { return this.skyDirty; }
  /** The sky changed: the cubes are made again before the next picture, and the eye starts afresh. */
  fresh() { this.skyDirty = true; this.settle = 0; }

  private bakeSky(v: View) {
    const r = this.r, sky = this.part<SkyPart>('sky'); this.skyDirty = false; if (!sky?.object) return;
    sky.disc(false, 2.5); this.skyCam.update(r, this.skyScene);
    this.probe.position.set(v.x, 3, v.z); U.tEnv.value = this.skyCube.texture; sky.disc(false, 3); this.probe.update(r, this.scene); U.tEnv.value = this.envCube.texture;
    sky.disc(true);
    this.surround(v);
  }
  // What the library's own materials mirror: the reflection cube, blurred for every roughness. Always into the same target.
  private surround(v: View) { this.pmrem = this.pm.fromCubemap(this.envCube.texture as THREE.CubeTexture, this.pmrem as THREE.WebGLCubeRenderTarget | null);
    this.scene.environment = this.pmrem.texture; this.pmAt.set(v.x, v.z); }
  private face(cam: THREE.CubeCamera, to: THREE.WebGLCubeRenderTarget, side: number, scene: THREE.Scene) {
    const r = this.r; if (cam.coordinateSystem !== r.coordinateSystem) { cam.coordinateSystem = r.coordinateSystem; cam.updateCoordinateSystem(); } cam.updateMatrixWorld();
    to.texture.generateMipmaps = side === 5; r.setRenderTarget(to, side); r.clear(); r.render(scene, cam.children[side] as THREE.Camera); to.texture.generateMipmaps = true;
  }
  // Keeps the reflection cube round the player fresh, one side every other frame, and the cube of the sky, whose clouds hardly move, one side now and then.
  private keepCubes(v: View) {
    const sky = this.part<SkyPart>('sky');
    if (this.frame % 2) {
      this.side = (this.side + 1) % 6; if (this.side === 3) this.side = 4;                      // straight down is only ever water
      if (this.side === 0) this.probe.position.set(v.x, 3, v.z);
      U.tEnv.value = this.skyCube.texture; sky?.disc(false, 3); this.face(this.probe, this.envCube, this.side, this.scene); sky?.disc(true); U.tEnv.value = this.envCube.texture;
    } else if (this.side === 5 && (v.x - this.pmAt.x) ** 2 + (v.z - this.pmAt.y) ** 2 > 200 * 200) this.surround(v);
    else if (this.frame % 24 === 0 && sky) { sky.disc(false, 2.5); this.face(this.skyCam, this.skyCube, this.skySide = (this.skySide + 1) % 6, this.skyScene); sky.disc(true); }
  }

  // Puts the two shadow cameras where they are needed, on whole texels so that no edge crawls, and has the library draw what casts a shadow into them.
  private shadows(v: View) {
    const d = U.uSun.value, r = this.r; this.sun.position.copy(d).multiplyScalar(200); this.sun.updateMatrixWorld();
    AX.crossVectors(d, UP).normalize(); AY.crossVectors(AX, d); this.cam.getWorldDirection(F); F.y = 0; F.normalize();
    for (let i = 0; i < 2; i++) {
      const c = this.cams[i], b = i ? FAR : NEAR, tex = 2 * b / TILE, back = i ? 300 : 90; C.set(v.x, 0, v.z).addScaledVector(F, i ? 26 : 3.5);
      const x = Math.round(C.dot(AX) / tex) * tex, y = Math.round(C.dot(AY) / tex) * tex, z = Math.round(C.dot(d));
      c.position.set(0, 0, 0).addScaledVector(AX, x).addScaledVector(AY, y).addScaledVector(d, z + back);
      c.up.copy(UP); D.copy(c.position).sub(d); c.lookAt(D); c.updateMatrixWorld(); M4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
      this.cones[i].setFromProjectionMatrix(M4);
      (i ? U.uFarM : U.uNearM).value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(M4);
    }
    this.sun.castShadow = true; r.setRenderTarget(this.shadeMap); r.render(this.shadeScene, this.shadeEye); this.sun.castShadow = false;
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.one.material = m; this.r.setRenderTarget(to); this.r.render(this.flatScene, flat); }

  draw(v: View) {
    const now = performance.now(), gap = now - this.last; this.last = now; if (this.lost) return;
    if (this.frame && this.governor.frame(gap) && this.governor.now.samples !== this.rt.samples) { this.rt.dispose(); this.rt.samples = this.governor.now.samples; }
    const r = this.r, rt = this.rt, sw = Math.min(rt.width, Math.round(this.w * this.density)), sh = Math.min(rt.height, Math.round(this.h * this.density)); this.frame++;
    r.info.reset(); U.uTime.value = v.t;
    for (const p of this.parts) p.update(v);
    for (const p of this.parts) p.before?.(v);
    this.scene.updateMatrixWorld(); this.shadows(v);
    if (this.skyDirty) this.bakeSky(v); else this.keepCubes(v);

    // The scene. The whole target is cleared although only a corner may be used: that is the cheap way on a phone, which then need not read back what was there.
    rt.viewport.set(0, 0, sw, sh); rt.scissor.set(0, 0, sw, sh); rt.scissorTest = false; r.setRenderTarget(rt); r.autoClear = true; r.render(this.scene, this.cam); r.autoClear = false;
    const uv = U.uPrevUV.value.set(sw / rt.width, sh / rt.height); U.uPrevVP.value.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse);

    const { first, glow, eye, last } = this.mats, h = this.hour, e0 = this.eyes[this.frame & 1], e1 = this.eyes[this.frame + 1 & 1];
    first.uniforms.t.value = rt.texture; first.uniforms.px.value.set(1 / rt.width, 1 / rt.height); first.uniforms.uv1.value.copy(uv); this.pass(first, this.half);
    this.pass(glow, this.glow);
    eye.uniforms.was.value = e1.texture; eye.uniforms.k.value.set(h.eye / h.exposure, this.settle++ < 6 ? 1 : 1 - Math.exp(-v.dt * 1.8), .28, 0); this.pass(eye, e0);
    const u = last.uniforms; u.eye.value = e0.texture; u.lens.value = this.lens; u.wet.value = this.lens ? 1 : 0; u.uv1.value.copy(uv);
    u.px.value.set(1 / rt.width, 1 / rt.height); u.k.value.set(h.exposure, this.bloom, this.speed, this.cam.aspect); this.pass(last, null);
  }
  /** What the last frame cost, for the read-out. */
  cost() { const i = this.r.info; return { calls: i.render.calls, tris: i.render.triangles, tex: i.memory.textures, geo: i.memory.geometries, programs: i.programs?.length ?? 0 }; }
  /** What the governor is doing, for the read-out. */
  get running() { return this.governor.now; }
}

// Half size. Four neighbours each, the brightest held back so that a single glinting pixel does not flash in the glow or in the water.
const FIRST = /* glsl */`
uniform sampler2D t; uniform vec2 px,uv1;
vec4 g(vec2 o){ vec3 c=clamp(texture2D(t,min(vUv*uv1+o*px,uv1-px*.5)).rgb,vec3(0.),vec3(60.)); return vec4(c,1.)/(1.+.25*max(c.r,max(c.g,c.b))); }
void main(){ vec4 s=g(vec2(-.5))+g(vec2(.5,-.5))+g(vec2(-.5,.5))+g(vec2(.5)); gl_FragColor=vec4(s.rgb/s.a,1.); }`;

// The glow of bright things: the half-size copy already has all its smaller, blurrier copies, so one pass at quarter size adds six of them up, each smoothed on the way.
const GLOW = /* glsl */`
uniform sampler2D t;
vec3 soft(float l){
  vec2 s=vec2(textureSize(t,int(l))),p=vUv*s-.5,f=fract(p),i=p-f;
  vec2 f2=f*f,f3=f2*f, w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w3=f3/6., w2=1.-w0-w1-w3, a=w0+w1,b=w2+w3;
  vec2 p0=(i-.5+w1/a)/s,p1=(i+1.5+w3/b)/s;
  return (textureLod(t,p0,l).rgb*a.x+textureLod(t,vec2(p1.x,p0.y),l).rgb*b.x)*a.y+(textureLod(t,vec2(p0.x,p1.y),l).rgb*a.x+textureLod(t,p1,l).rgb*b.x)*b.y; }
void main(){ gl_FragColor=vec4(soft(1.)*.26+soft(2.)*.22+soft(3.)*.18+soft(4.)*.14+soft(5.)*.11+soft(6.)*.09,1.); }`;

// One pixel that holds how much the eye has opened or closed. It looks at the middle of the picture more than at its rim, counts stops and not brightness, moves slowly, and
// never by more than a stop: enough to feel a bridge overhead or the sun ahead, too little to be noticed.
const EYE = /* glsl */`
uniform sampler2D t,was; uniform vec4 k;
void main(){
  float s=0.,w=0.;
  for(int j=0;j<7;j++) for(int i=0;i<4;i++){ vec2 p=(vec2(i,j)+.5)/vec2(4.,7.),c=p-.5; float g=exp(-dot(c,c)*5.);
    s+=g*log2(dot(textureLod(t,p,5.).rgb,vec3(.2126,.7152,.0722))+1e-4); w+=g; }
  float e=clamp(exp2((log2(k.x)-s/w)*k.z),.72,1.5), b=texelFetch(was,ivec2(0),0).r; gl_FragColor=vec4(mix(b>0.?b:e,e,k.y)); }`;

// The last pass: bend by water on the lens, sharpen, pull at the edges with speed, glow, expose, film, and a little noise against steps in the sky.
const LAST = /* glsl */`
uniform sampler2D t,b,h,lens,eye; uniform highp sampler3D film; uniform vec2 uv1,px; uniform vec4 k; uniform float time,wet;
${FILM_GLSL}
vec3 get(vec2 p){ return texture2D(t,clamp(p*uv1,px*.5,uv1-px*.5)).rgb; }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec2 p=vUv,c=p-.5; vec3 l=vec3(.5,.5,0.); if(wet>.5){ l=texture2D(lens,p).rgb; p+=(l.rg-.5)*.09*l.b; }
  float open=texelFetch(eye,ivec2(0),0).r*k.x;
  // Sharpen by the contrast there already is: soft detail gets more, hard edges nothing, so that no edge grows a halo. Judged on exposed light, where the eye would.
  vec2 e=px/uv1; vec3 m=get(p),n=get(p+vec2(0.,e.y)),s=get(p-vec2(0.,e.y)),w=get(p-vec2(e.x,0.)),r=get(p+vec2(e.x,0.));
  vec3 lo=min(m,min(min(n,s),min(w,r))),hi=max(m,max(max(n,s),max(w,r)));
  vec3 a=sqrt(clamp(lo/max(hi,1e-4),0.,1.))*clamp(1.6-hi*open,0.,1.)*-.13; vec3 x=(m+a*(n+s+w+r))/(1.+4.*a);
  vec2 q2=c*vec2(min(1.,k.w*1.6),1.); float q=dot(q2,q2);
  if(k.z>.01&&q>.07){ float j=hash(gl_FragCoord.xy+fract(time)*37.)*.9+.1,g=smoothstep(.07,.32,q)*(1.-.75*smoothstep(.1,.4,c.y)); vec3 z=x;
    for(int i=0;i<4;i++) z+=get(p-c*(float(i)+j)*.0065*k.z*g); x=mix(x,z*.2,min(1.,g*3.)); }
  if(l.b>.02) x=mix(x,textureLod(h,p,2.2).rgb,smoothstep(.02,.6,l.b));                    // drops sit on the glass, far too near to be sharp
  x=mix(x,texture2D(b,p).rgb,k.y)*open*(1.-q*.32);
  { float rim=length(l.rg-.5)*2.*l.b; x*=1.-.28*rim; x+=x*max(0.,(l.g-.5)-(l.r-.5))*l.b*.5; } // a drop is darker round its rim and lit from above on one side
  x=filmed(x);
  float g1=hash(gl_FragCoord.xy+fract(time*7.13)*vec2(61.7,29.3)),g2=hash(gl_FragCoord.yx+fract(time*5.77)*vec2(17.3,83.1));
  gl_FragColor=vec4(x+(g1+g2-1.)*(1./255.+.006*x*(1.-x)),1.); }`;
void COMMON;
