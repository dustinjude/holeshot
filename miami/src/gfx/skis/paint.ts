// What a ski is made of: lacquered paint with metal in it, matt mats, rubber, plastic and bare metal, all in one material, so that a ski is one thing to draw.
// The shape says what each spot is (the numbers in `_fin` and in its colour), one picture says where the stripes are, how much sky a spot sees and where the
// finish is dull, a second one holds the fine relief. The bars and the nozzle turn in the vertex shader.
import * as THREE from 'three';
import { dress } from '../common.ts';
import { FIT } from './fit.ts';
import { type Look } from './looks.ts';

const plates = new Map<string, THREE.Texture>();
/** The plate of a look: made the first time somebody wears it and kept, because drawing one takes a moment. */
export function plateOf(l: Look) {
  const had = plates.get(l.name);
  if (had) return had;
  const p = plate(l);
  plates.set(l.name, p);
  return p;
}
/** The plate with the racing number (upper half) and the figures of the little screen (lower half), as one small picture. Without a number it is only the colour of the hull. */
function plate(l: Look) {
  const c = document.createElement('canvas'),
    W = 256;
  c.width = c.height = W;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, W);
  g.fillStyle = l.number ? '#f4f4f0' : l.hull;
  g.fillRect(0, 0, W, 128);
  g.fillStyle = l.number === 40 ? l.two : l.hull;
  g.fillRect(0, 116, W, 12);
  g.fillStyle = '#0a0a0c';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = 'italic 900 116px "Helvetica Neue", Arial, sans-serif';
  if (l.number) {
    const t = String(l.number),
      w = g.measureText(t).width;
    g.save();
    g.translate(W / 2 - 4, 103);
    g.scale(Math.min(1.15, 222 / w), 1);
    g.fillText(t, 0, 0);
    g.restore();
  }
  g.fillStyle = '#fff';
  g.font = '900 44px "Helvetica Neue", Arial, sans-serif';
  for (let i = 0; i < 10; i++) g.fillText(String(i), i * 25.6 + 12.8, 174);
  const x = new THREE.CanvasTexture(c);
  x.flipY = false;
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 8;
  return x;
}
const fill = (v: THREE.Vector3, a: number[]) => v.set(a[0], a[1], a[2]);
export interface Paint {
  m: THREE.MeshPhysicalMaterial;
  bars: { value: number };
  nozzle: { value: THREE.Vector2 };
  wet: { value: number };
  dial: { value: THREE.Vector2 };
  /** Paints it in the colours and with the number of another look: nothing is made anew. */
  wear(l: Look): void;
}

export function paint(mask: THREE.Texture, relief: THREE.Texture, l: Look): Paint {
  const bars = { value: 0 },
    nozzle = { value: new THREE.Vector2() },
    wet = { value: 0 },
    dial = { value: new THREE.Vector2() },
    rgb = (c: string) => ({ value: new THREE.Color(c) });
  const own = {
    uBars: bars,
    uNozzle: nozzle,
    uWet: wet,
    uDial: dial,
    tMask: { value: mask },
    tPlate: { value: plateOf(l) },
    uHull: rgb(l.hull),
    uOne: rgb(l.one),
    uTwo: rgb(l.two),
    uAxis: { value: fill(new THREE.Vector3(), FIT.bars.axis).normalize() },
    uPivot: { value: fill(new THREE.Vector3(), FIT.bars.pivot) },
    uHinge: { value: fill(new THREE.Vector3(), FIT.nozzle.pivot) },
  };
  const m = dress(
    // Both sides: the parts of the hull only touch, and through the hairlines between them the bright water showed as a row of dots.
    new THREE.MeshPhysicalMaterial({ vertexColors: true, normalMap: relief, metalness: 1, roughness: 1, clearcoat: 1, clearcoatRoughness: 0.045, side: THREE.DoubleSide }),
    function ski(s) {
      Object.assign(s.uniforms, own);
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute vec4 _fin; attribute float _open; uniform float uBars; uniform vec2 uNozzle; uniform vec3 uAxis,uPivot,uHinge; varying vec4 vFin;
  varying vec3 vOn; varying float vOpen; varying vec2 vPic;
vec3 about(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
vFin=_fin; vOpen=_open; vOn=position; vPic=uv; if(_fin.z>.25&&_fin.z<.75) objectNormal=about(objectNormal,uAxis,-uBars);
  else if(_fin.z>.75) objectNormal=about(about(objectNormal,vec3(0,0,1),uNozzle.y),vec3(0,1,0),uNozzle.x);`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
if(_fin.z>.25&&_fin.z<.75) transformed=about(transformed-uPivot,uAxis,-uBars)+uPivot;
  else if(_fin.z>.75) transformed=about(about(transformed-uHinge,vec3(0,0,1),uNozzle.y),vec3(0,1,0),uNozzle.x)+uHinge;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform sampler2D tMask,tPlate; uniform vec3 uHull,uOne,uTwo; uniform float uWet; uniform vec2 uDial; varying vec4 vFin; varying vec3 vOn;
  varying float vOpen; varying vec2 vPic; vec4 kM; float kRough,kMetal,kCoat,kSky; vec3 kGlow;
// The screen: a bar that fills with the revs and the speed in figures.
vec3 screen(vec2 p){ vec3 c=vec3(.004,.010,.014); vec2 q=(p-vec2(.08,.14))/vec2(.84,.16);
  if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){ float k=step(fract(q.x*18.),.72);
  c+=k*(q.x<uDial.x?mix(vec3(.02,.75,.9),vec3(1.,.05,.35),smoothstep(.6,.95,q.x)):vec3(.02,.05,.06)); }
  vec2 d=(p-vec2(.27,.40))/vec2(.155,.50); if(d.x>0.&&d.x<3.&&d.y>0.&&d.y<1.){ float i=floor(d.x),n=floor(mod(uDial.y/pow(10.,2.-i),10.));
    if(i>1.5||uDial.y>=pow(10.,2.-i)) c+=texture2D(tPlate,vec2((n+fract(d.x))*.1,.52+d.y*.19)).g*vec3(.75,.95,1.); } return c; }`,
        )
        .replace(
          '#include <color_fragment>',
          `kM=texture2D(tMask,vNormalMapUv); vec3 col=vColor.rgb*vColor.rgb; kRough=vColor.a; kMetal=vFin.x; kCoat=vFin.y; kSky=vOpen; kGlow=vec3(0.);
if(vFin.w<.25){ float gel=step(.9,vFin.y); col=mix(col,uHull*mix(1.,.55,step(.9,1.-max(uHull.r,max(uHull.g,uHull.b)))),gel);
  col=mix(mix(col,uOne,kM.g),uTwo,kM.r); float d=(kM.a-.5)*2.; col*=1.-max(d,0.)*.55; kRough=clamp(kRough+d*.35,.05,1.); kSky*=kM.b;
  kMetal=max(kMetal,gel*mix(.32,.10,max(kM.r,kM.g)));
  vec2 sp=abs(vNormalMapUv*2048.-vec2(1920.,1980.)); if(max(sp.x,sp.y)<20.) kGlow=uOne*uNight*.55; }
else if(vFin.w<.62) col=texture2D(tPlate,vec2(vPic.x,vPic.y*.5)).rgb*.9;
else if(vFin.w<.9) kGlow=col*uNight*1.6;
else { col=vec3(.004); kGlow=screen(vPic)*mix(1.6,.8,uNight); }
// Wet from riding: the lower hull has water running down it, cloth and rubber are darker and shine a little.
float run=uWet*(1.-smoothstep(-.02,.30,vOn.y+noise2(vOn.xz*7.)*.12)); col*=1.-.42*run*(1.-kMetal*.5)-.22*uWet*step(kCoat,.2)*(1.-kMetal);
  kRough=mix(kRough,min(kRough,.16),run*.85); kRough*=1.-.30*uWet*step(kCoat,.2);
diffuseColor.rgb=col;`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kRough;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kMetal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=kGlow;')
        .replace(
          '#include <normal_fragment_maps>',
          `vec3 mapN=vec3(vFin.w<.25?texture2D(normalMap,vNormalMapUv).rg*2.-1.:vec2(0.),0.); mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));
// Drops of water standing on the paint, only where they are big enough to be seen.
{ vec2 bp=vNormalMapUv*225.; float px=max(fwidth(bp.x),fwidth(bp.y));
  if(uWet>.05&&px<.8&&vFin.w<.25&&kCoat>.6){ vec2 id=floor(bp),f=fract(bp)-.5; vec2 h=hash22(id); float r=.14+.26*h.x*h.x;
  vec2 o=(h-.5)*(1.-2.*r)*.9, e=f-o; float k=length(e)/r; float on=step(hash12(id+7.),.55*uWet)*(1.-smoothstep(.35,.8,px));
  if(k<1.) mapN.xy+=e/r*.75*on; } }
normal=normalize(tbn*mapN);`,
        )
        .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=saturate(max(kCoat,run*.7));')
        .replace(
          '#include <aomap_fragment>',
          `reflectedLight.indirectDiffuse*=kSky; { float o=smoothstep(.0,.75,kSky); reflectedLight.indirectSpecular*=o;
            clearcoatSpecularIndirect*=o; }`,
        );
    },
  );
  const wear = (k: Look) => {
    own.uHull.value.set(k.hull);
    own.uOne.value.set(k.one);
    own.uTwo.value.set(k.two);
    own.tPlate.value = plateOf(k);
  };
  return { m, bars, nozzle, wet, dial, wear };
}
