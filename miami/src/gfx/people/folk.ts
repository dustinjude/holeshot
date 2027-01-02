// The bodies of everybody who is not riding. They are drawn from one batch: every body in three sizes of detail, one draw call however many people there are, and one more
// for each of the two shadow maps. What makes one of them different (how he stands, his colours, how wet he is) is a row of a small picture that the shader reads.
import * as THREE from 'three';
import { dress } from '../common.ts';
import { tex } from '../tex.ts';
import { SHADE, shapes } from '../skis/body.ts';
import { BONES } from '../skis/rig.ts';
import { type Dress, KINDS } from './looks.ts';
import { type Life } from './life.ts';

export const MOST = 40;
/** 0 close up, 1 a few metres off, 2 far away. */
export const LEVELS = ['near', 'mid', 'far'] as const;
const N = BONES.length + 4, // the rig's, and two more in each sleeve (sleeve.ts)
  COLOURS = N * 3, // where the colours start in a row: behind three numbers of four for every bone
  WIDE = COLOURS + KINDS.length + 3;

/** What the poses have to know about a body: its joints, and how wide and how deep the clothed trunk is at the belt and at the chest. */
export interface Shape {
  joints: Record<string, number[]>;
  knuckles: number[][];
  belt: { side: number; front: number; back: number };
  chest: { side: number; front: number; back: number };
  thigh: number; // how thick it is on top, from the bone, trousers and all
  skirt: boolean; // whoever wears one sits with his knees together
}

const READ = /* glsl */ `#include <common>
uniform highp sampler2D tFolk; attribute vec4 skinIndex,skinWeight; int folk;
vec4 folkAt(int x){ return texelFetch(tFolk,ivec2(x,folk),0); }
mat3x4 folkBone(float b){ int x=int(b+.5)*3; return mat3x4(folkAt(x),folkAt(x+1),folkAt(x+2)); }`;
const TURN = /* glsl */ `#include <batching_vertex>
folk=int(getIndirectIndex(gl_DrawID)+.5);
mat3x4 folkSkin=folkBone(skinIndex.x)*skinWeight.x+folkBone(skinIndex.y)*skinWeight.y+folkBone(skinIndex.z)*skinWeight.z+folkBone(skinIndex.w)*skinWeight.w;`;
const MOVE = '#include <begin_vertex>\ntransformed=vec4(transformed,1.)*folkSkin;';

// Where a triangle only grazes a dot of the screen, what it hands on is taken from inside it (centroid) and not from the middle of the dot, which may lie well past its edge.
const inside = (chunk: string) => chunk.replace('varying vec3 vNormal', 'centroid varying vec3 vNormal');

// What the corners hand on to the dots.
const HANDED = `
centroid varying vec4 vCol,vWhat,vRest; flat varying vec4 vPrint,vMore; flat varying vec3 vSkin; flat varying float vLamp;`;

// In `color`: which of KINDS it is, how much open sky it sees, and a mask (shoes with a light sole, the edge of the hair, the armpits of a shirt).
const material = (rows: THREE.DataTexture, cloth: THREE.Texture, cast: THREE.Texture) =>
  dress(new THREE.MeshStandardMaterial({ metalness: 0, side: THREE.DoubleSide, alphaToCoverage: true }), function folk(s) {
    s.uniforms.tFolk = { value: rows };
    s.uniforms.tCloth = { value: cloth };
    s.uniforms.tCast = { value: cast };
    s.vertexShader = s.vertexShader
      .replace('#include <normal_pars_vertex>', inside(THREE.ShaderChunk.normal_pars_vertex))
      .replace('#include <common>', `${READ}\nattribute vec4 color;${HANDED}`)
      .replace('#include <batching_vertex>', TURN)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(vec4(objectNormal,0.)*folkSkin);')
      .replace(
        '#include <begin_vertex>',
        `${MOVE}
{ float kind=floor(color.r*255./32.+.5); vCol=folkAt(${COLOURS}+int(kind)); vWhat=vec4(kind,color.g,color.b,uv.x+(color.a<.5?2.:0.)); vRest=vec4(position,uv.y);
vPrint=folkAt(${COLOURS + KINDS.length}); vMore=folkAt(${COLOURS + KINDS.length + 1}); vSkin=folkAt(${COLOURS}).rgb; vLamp=folkAt(${COLOURS + KINDS.length + 2}).x;
if(kind==6.&&vMore.z<.5) transformed=vec3(0.); }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_pars_fragment>', inside(THREE.ShaderChunk.normal_pars_fragment))
      .replace('#include <common>', `#include <common>\nuniform sampler2D tCloth,tCast;${HANDED}\nfloat kKind,kSky,kRough,kStrand,kFlesh,kInside,kDeep; vec2 kSlope;`)
      .replace('#include <color_fragment>', CLOTH)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kRough;')
      .replace('#include <normal_fragment_maps>', RELIEF)
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + SKIN)
      .replace('#include <aomap_fragment>', SOFT);
  });
// vPrint: the second colour and what is printed in it (1 stripes, 2 flowers). vMore: how large, whether trousers or skirt are of the same cloth, sunglasses, how wet.
// vLamp: light from the lamps of a boat.
// The picture of cloth and faces (tools/people/cloth.py): red and blue are slopes, green is light and dark.
// The four people of the story have a picture of their own (tools/people/cast.py), for whatever has its place in the picture two to the right: faces, eyes and hair are colour there.
// What is seen from behind is the inside of a sleeve or a skirt, and darker. At the edge of a shape, or in a sliver of a triangle, it is only a dot of the far side that peeps
// through, and that has to look like its neighbours: so the slope is never turned round, and only what faces well away counts as inside.
const CLOTH = /* glsl */ `
kInside=gl_FrontFacing?0.:smoothstep(.35,.75,-dot(normalize(vNormal),normalize(vViewPosition)));
kKind=floor(vWhat.x+.5); kSky=vWhat.y*mix(1.,.25,kInside); kRough=vCol.a; kStrand=0.; kFlesh=float(kKind==0.); vec3 col=vCol.rgb;
vec2 at=vec2(vWhat.w,vRest.w); vec3 tx=texture2D(tCloth,at).rgb; bool own=vWhat.w>1.5,face=own&&kKind<2.||own&&kKind==7.;
if(own){ tx=texture2D(tCast,at-vec2(2.,0.)).rgb; if(face){ col=tx*(tx*(tx*.305306011+.682171111)+.012522878); tx=vec3(.502); } }
kSlope=(tx.rb-.502)*2.5; kDeep=min(1.,tx.g*1.992); kDeep*=kDeep*kDeep;
if(vPrint.a>.5&&(kKind==2.||(kKind==3.&&vMore.y>.5))){
  float k; vec2 q=vPrint.a<1.5?vRest.zy/vMore.x:at*vec2(6.,3.)/vMore.x; float w=max(fwidth(q.y),1e-4); // a tile of the picture holds about 1.5 m of cloth
  if(vPrint.a<1.5){ float s=abs(fract(q.y)-.5)*2.; k=mix(smoothstep(.5-w,.5+w,s),.5,smoothstep(.35,.8,w)); }
  else { w+=fwidth(q.x); vec2 i=floor(q),h=hash22(i),f=fract(q)-.5-(h-.5)*.42; float a=atan(f.y,f.x)+h.y*6.28,r=length(f);
    k=1.-smoothstep(-w,w,r-(.25+.09*cos(5.*a))*(.7+.5*h.x)); k*=1.-.6*smoothstep(.09+w,.05-w,r); k=mix(k,.26,smoothstep(.4,1.,w)); }
  col=mix(col,vPrint.rgb,k); }
float cover=1.;
if(face&&kKind==1.){
  kStrand=min(1.,dot(col,vec3(1.5))); vec2 way=(at-vec2(2.,0.))*vec2(2600.,90.); float n=.6*noise2(way)+.4*noise2(way*vec2(.37,.6)+50.); // single hairs, along the strands of the picture
  float w=length(fwidth(way.x)); n=mix(n,.5,smoothstep(.6,2.,w)); cover=smoothstep(.95,.60,vWhat.z-(.5-n)*.9); if(cover<.04) discard; }
else if(kKind==1.){
  // strands run down and back from the crown, with coarser locks among them; where the hair runs out the skin shows between them
  vec2 way=normalize(vec2(vRest.x+.02,vRest.z)+1e-5); float f=1.-smoothstep(.25,.9,length(fwidth(way))*34.),y=vRest.y;
  float s=mix(.5,.65*noise2(way*34.+vec2(0.,y*6.)+80.)+.35*noise2(way*83.+vec2(y*9.,0.)+190.),f),l=noise2(way*9.+vec2(y*16.,0.)+20.);
  float bare=smoothstep(.75,1.,vWhat.z); kStrand=s; kFlesh=smoothstep(.45,.85,vWhat.z+(s-.5)*.7*(1.-bare));
  col=mix(col*(.35+.75*s+.55*l),vSkin*mix(.7,1.,bare),kFlesh); }
else if(kKind==7.&&!face){ float r=length(at-.5)/.45,w=fwidth(r); col=mix(vec3(.5,.46,.42),mix(col,vec3(.004),smoothstep(.2+w,.2-w,r)),smoothstep(.5+w,.5-w,r)); }
else {
  if(kKind==2.) kSlope*=1.-vWhat.z; // in the armpits the picture of folds is squashed
  // wear and folds show less on light cloth; the light sole of a sneaker is plain rubber
  float light=dot(col,vec3(.3,.5,.2)),sole=kKind==4.?vWhat.z*smoothstep(.024,.019,vRest.y):0.;
  if(kKind>2.){ float k=(kKind==3.?.75:1.)*(1.-.6*smoothstep(.2,.6,light))*(1.-sole); tx.g=mix(.502,tx.g,k); kSlope*=mix(.45,1.,k); }
  float tone=tx.g*1.992,white=kKind==0.?smoothstep(1.5,1.7,tone):0.; // from some way off the eyes are in the picture, and tones above 1.5 are their whites
  col=mix(mix(col,vec3(.55),sole)*tone,vec3(.5,.46,.42)*(tone-1.)*1.1,white); }
col*=1.-vMore.w*(kKind==0.?.06:kKind<4.?.45:.2); kRough=mix(kRough,kKind==0.?.42:.38,vMore.w);
diffuseColor=vec4(col*(.55+.45*kSky),cover);`;
// Folds and seams tip the surface along the way their picture runs over the body.
const RELIEF = /* glsl */ `
if(!gl_FrontFacing) normal=-normal;
{ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); vec2 at=vec2(vWhat.w,vRest.w),ux=dFdx(at),uy=dFdy(at);
  if(kKind!=1.&&kKind<5.){ vec3 a=cross(sy,normal),b=cross(normal,sx),T=a*ux.x+b*uy.x,B=a*ux.y+b*uy.y; float m=max(dot(T,T),dot(B,B));
    if(m>1e-20){ m=inversesqrt(m)*faceDirection; normal=normalize(normal+T*m*kSlope.x-B*m*kSlope.y); } } }`;
// Light goes a little way into skin and comes out redder, which is what softens the edge between the bright and the dark side of a face.
// Where the sun only grazes cloth, the shadow map draws a pattern of its own steps: there the light is let go a little earlier.
const SKIN = /* glsl */ `
#if NUM_DIR_LIGHTS>0
{ float nl=dot(geometryNormal,directionalLights[0].direction),soft=max(0.,(nl+.35)/1.35);
  reflectedLight.directDiffuse+=directionalLights[0].color*BRDF_Lambert(diffuseColor.rgb)*max(0.,soft*soft-max(nl,0.))*vec3(.7,.36,.26)*kFlesh;
  float k=mix(smoothstep(.02,.24,nl),1.,kFlesh); reflectedLight.directDiffuse*=k; reflectedLight.directSpecular*=k; }
#endif`;
// Cloth and skin catch the sky at a grazing angle, as the riders' do (skis/kit.ts).
const SOFT = /* glsl */ `#include <aomap_fragment>
{ float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); vec3 n=inverseTransformDirection(normal,viewMatrix);
  float shine=kDeep*(kKind==1.?.15+kStrand:1.); // nothing glints in the bottom of a fold or between the lips, and hair glints in strands
  reflectedLight.indirectDiffuse*=(1.+rim*.9)*kSky; reflectedLight.indirectSpecular*=kSky*shine; reflectedLight.directSpecular*=shine;
  // The light sky and the sea alone would leave the shaded side of everybody cold. Planks, decks and sand throw warm light back up, and skin lets some of what falls on it through.
  reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.26,1.03,.9),kFlesh);
  float bounce=max(uSun.y,0.)*(.52-.36*n.y)*(1.-vMore.w);
  if(bounce>.01) reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSunCol*vec3(1.,.92,.8)*(.3*bounce*mix(.4,1.,kSky)*sunPast(vWorldAt,vec3(0.,1.,0.)));
  // Strings of lamps on the boat he stands on: warm, from all round overhead.
  if(vLamp>0.) reflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*vec3(1.,.62,.3)*(vLamp*kSky*(.4+.6*max(0.,n.y)+.12*n.x+rim*.3)); }`;

const shadow = (rows: THREE.DataTexture) => {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.tFolk = { value: rows };
    s.vertexShader = s.vertexShader.replace('#include <common>', READ).replace('#include <batching_vertex>', TURN).replace('#include <begin_vertex>', MOVE);
  };
  m.customProgramCacheKey = () => 'folk-shadow';
  return m;
};

/** A soft dark patch under each pair of feet: what the open sky does not reach. The sun's own shadow comes from the shadow map. */
function patches() {
  const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vP; void main(){ float r=1.-smoothstep(.12,1.,length(vP)); gl_FragColor=vec4(0.,0.,0.,r*r*.62); }',
    }),
    o = new THREE.InstancedMesh(g, m, MOST);
  o.frustumCulled = false;
  o.count = 0;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return o;
}

export class Folk {
  readonly object = new THREE.Group();
  readonly shapes: Record<string, Shape> = {};
  readonly rows: THREE.DataTexture;
  readonly patch = patches();
  private data = new Float32Array(WIDE * MOST * 4);
  private batch!: THREE.BatchedMesh;
  private shade!: THREE.BatchedMesh;
  private ids: Record<string, number[]> = {};
  private dark: Record<string, number> = {};
  private seen = new Uint8Array(MOST);
  private casts = new Uint8Array(MOST);

  constructor() {
    this.rows = new THREE.DataTexture(this.data, WIDE, MOST, THREE.RGBAFormat, THREE.FloatType);
  }

  async load() {
    const pic = (n: string) => tex(`people/${n}.webp`, { data: true, flip: false, aniso: 4 });
    const [{ shapes: all, extras }, cloth, cast] = await Promise.all([shapes('people/folk.glb'), pic('folk'), pic('cast')]),
      names = Object.keys(extras.bodies as object);
    const batch = (list: THREE.BufferGeometry[], m: THREE.Material) => {
      let v = 0,
        i = 0;
      for (const g of list) {
        v += g.attributes.position.count;
        i += g.index!.count;
      }
      const b = new THREE.BatchedMesh(MOST, v, i, m);
      b.frustumCulled = b.perObjectFrustumCulled = b.sortObjects = false;
      this.object.add(b);
      return b;
    };
    this.batch = batch(
      names.flatMap((n) => LEVELS.map((l) => all[`${n}-${l}`])),
      material(this.rows, cloth, cast),
    );
    this.shade = batch(
      names.map((n) => all[n + '-shade']),
      new THREE.MeshBasicMaterial(),
    );
    this.shade.layers.set(SHADE);
    this.shade.castShadow = true;
    this.shade.customDepthMaterial = shadow(this.rows);
    for (const n of names) {
      const b = extras.bodies[n];
      this.ids[n] = LEVELS.map((l) => this.batch.addGeometry(all[`${n}-${l}`]));
      this.dark[n] = this.shade.addGeometry(all[n + '-shade']);
      const mid = all[n + '-mid'];
      const belt = girth(mid, b.joints.Hips[1] + 0.1),
        chest = girth(mid, b.joints.Spine2[1] + 0.06);
      this.shapes[n] = { joints: b.joints, knuckles: b.knuckles, thigh: b.thigh ?? 0.1, skirt: b.skirt, belt, chest };
    }
    for (let i = 0; i < MOST; i++) {
      this.batch.addInstance(this.ids[names[0]][2]);
      this.shade.addInstance(this.dark[names[0]]);
      this.batch.setVisibleAt(i, false);
      this.shade.setVisibleAt(i, false);
    }
    this.object.add(this.patch);
  }

  /** What somebody in row `i` wears. */
  wear(i: number, d: Dress) {
    const o = this.data;
    let k = (i * WIDE + COLOURS) * 4;
    for (let c = 0; c < KINDS.length; c++, k += 4) d.colours[c].toArray(o, k), (o[k + 3] = d.rough[c]);
    d.second.toArray(o, k);
    o[k + 3] = d.print;
    o[k + 4] = d.size;
    o[k + 5] = d.all ? 1 : 0;
    o[k + 6] = d.glasses ? 1 : 0;
    o[k + 7] = 0;
  }
  /** How wet he is (0 to 1), whether he has his sunglasses on, and how much light falls on him from lamps overhead. */
  state(i: number, wet: number, glasses: boolean, lamp: number) {
    const k = (i * WIDE + COLOURS + KINDS.length + 1) * 4;
    this.data[k + 2] = glasses ? 1 : 0;
    this.data[k + 3] = wet;
    this.data[k + 4] = lamp;
  }
  /** Copies the bones of somebody into row `i`: three rows of each matrix, which is all a movement needs. */
  bones(i: number, who: Life) {
    this.copy(who.rig.skin, BONES.length, i * WIDE * 4);
    this.copy(who.sleeves.skin, N - BONES.length, (i * WIDE + BONES.length * 3) * 4);
  }
  private copy(skin: Float32Array, n: number, k: number) {
    const o = this.data;
    for (let b = 0; b < n * 16; b += 16)
      for (let r = 0; r < 3; r++, k += 4) {
        o[k] = skin[b + r];
        o[k + 1] = skin[b + 4 + r];
        o[k + 2] = skin[b + 8 + r];
        o[k + 3] = skin[b + 12 + r];
      }
  }
  /** Where row `i` stands, which of the levels it is drawn in (-1: not at all) and whether it casts a shadow. */
  put(i: number, body: string, m: THREE.Matrix4, level: number, casts: boolean) {
    if (level >= 0) {
      this.batch.setGeometryIdAt(i, this.ids[body][level]);
      this.batch.setMatrixAt(i, m);
    }
    if (casts) {
      this.shade.setGeometryIdAt(i, this.dark[body]);
      this.shade.setMatrixAt(i, m);
    }
    if (level >= 0 !== !!this.seen[i]) this.batch.setVisibleAt(i, !!(this.seen[i] = level >= 0 ? 1 : 0));
    if (casts !== !!this.casts[i]) this.shade.setVisibleAt(i, !!(this.casts[i] = casts ? 1 : 0));
  }
  /** Sends what has changed to the graphics chip, before the picture is begun. */
  send(r: THREE.WebGLRenderer) {
    this.rows.needsUpdate = true;
    r.initTexture(this.rows);
  }
}

/** How far the clothed trunk reaches at a height: to the side, ahead and behind. */
function girth(g: THREE.BufferGeometry, y: number) {
  const p = g.attributes.position,
    j = g.attributes.skinIndex,
    w = g.attributes.skinWeight,
    o = { side: 0.12, front: 0.08, back: 0.08 };
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getY(i) - y) > 0.07) continue;
    let trunk = 0;
    for (let k = 0; k < 4; k++) if (j.getComponent(i, k) < 4) trunk += w.getComponent(i, k);
    if (trunk < 0.6) continue;
    o.side = Math.max(o.side, Math.abs(p.getZ(i)));
    o.front = Math.max(o.front, p.getX(i));
    o.back = Math.max(o.back, -p.getX(i));
  }
  return o;
}
