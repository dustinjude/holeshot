// What the riders wear. The player's clothes are a picture; a racer's are masks, so one body can wear anybody's colours, number, sleeves and skin.
import * as THREE from 'three';
import { dress } from '../common.ts';
import { type Body } from './body.ts';
import { type Look } from './looks.ts';
import { plateOf } from './paint.ts';
import { BONES } from './rig.ts';

const RELIEF = 'vec3 mapN=vec3(texture2D(normalMap,vNormalMapUv).rg*2.-1.,0.); mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); normal=normalize(tbn*mapN);';
// Skin and cloth let a little light through at the edge of the shadow and catch the sky at a grazing angle.
const SOFT = `#include <aomap_fragment>
{ float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); reflectedLight.indirectDiffuse*=1.+rim*.9; }`;

// A flat hand is a second shape in the mesh: `_open` leads there from the fist, `_openn` does the same for the slopes. How flat each hand is comes with the bones.
const HANDS = (vertex: string) =>
  vertex
    .replace('#include <common>', '#include <common>\nattribute vec3 _open,_openn; float kFlat;')
    .replace(
      '#include <beginnormal_vertex>',
      `{ int wide=textureSize(boneTexture,0).x; vec2 f=texelFetch(boneTexture,ivec2(${BONES.length * 4}%wide,${BONES.length * 4}/wide),0).xy; kFlat=position.z<0.?f.x:f.y; }
#include <beginnormal_vertex>
objectNormal+=_openn*kFlat;`,
    )
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=_open*kFlat;');

/** The player: colour and roughness in one picture, two numbers of the relief in the other. */
export const playerKit = (b: Body) =>
  dress(new THREE.MeshStandardMaterial({ map: b.colour, normalMap: b.relief, metalness: 0, roughness: 1 }), function player(s) {
    s.vertexShader = HANDS(s.vertexShader);
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=diffuseColor.a; diffuseColor.a=1.;')
      .replace('#include <normal_fragment_maps>', RELIEF)
      .replace('#include <aomap_fragment>', SOFT);
  });

const TONES = ['#d9a583', '#c08a63', '#94603d', '#5f3b26', '#3e2619'];
/** The colour of somebody's skin: 0 the lightest there is here, 1 the darkest. */
export const skinTone = (k: number) => {
  const x = Math.min(3.999, Math.max(0, k * 4)),
    i = Math.floor(x);
  return new THREE.Color(TONES[i]).lerp(new THREE.Color(TONES[i + 1]), x - i);
};

/** What a racer wears: the material close up, the plain one for a distance, and a way to change into the colours of another look, which makes nothing anew. */
export interface Kit {
  near: THREE.MeshStandardMaterial;
  far: THREE.MeshStandardMaterial;
  wear(l: Look): void;
}
export function racerKit(b: Body, l: Look): Kit {
  const own = {
    uCloth: { value: new THREE.Color() },
    uOne: { value: new THREE.Color() },
    uTwo: { value: new THREE.Color() },
    uSkin: { value: new THREE.Color() },
    uSleeve: { value: 1 },
    uStout: { value: 0 },
    uNumber: { value: 0 },
    tNumber: { value: plateOf(l) },
  };
  const wear = (k: Look) => {
    own.uCloth.value.set(k.kit[0]);
    own.uOne.value.set(k.kit[1]);
    own.uTwo.value.set(k.kit[2]);
    own.uSkin.value.copy(skinTone(k.skin));
    own.uSleeve.value = k.sleeves ? 1 : 0;
    own.uStout.value = k.stout;
    own.uNumber.value = k.number ? 1 : 0;
    own.tNumber.value = plateOf(k);
  };
  wear(l);
  return { near: racer(b, own, false), far: racer(b, own, true), wear };
}

/** A racer's material. `far` is the plain one for a distance: it keeps the same masks in its corners instead of a picture. */
function racer(b: Body, own: Record<string, THREE.IUniform>, far: boolean) {
  const read = (s: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uStout;\n#ifndef FAR\nattribute vec2 _back; varying vec2 vBack;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*uStout;\n#ifndef FAR\nvBack=_back;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uCloth,uOne,uTwo,uSkin; uniform float uSleeve,uNumber; uniform sampler2D tNumber; float kRough,kSky;
#ifndef FAR
varying vec2 vBack;
#endif`,
      )
      .replace('#include <map_fragment>', '')
      .replace(
        '#include <color_fragment>',
        `
#ifdef FAR
vec4 k=vColor;
#else
vec4 k=texture2D(map,vMapUv); vec2 q=vBack; if(q.x>.02&&q.x<.98&&q.y>.02&&q.y<.98) k.g=max(k.g,(1.-texture2D(tNumber,vec2(q.x,q.y*.43)).r)*(1.-k.r)*uNumber);
#endif
float skin=smoothstep(.70,.86,k.b), shell=smoothstep(.2,.42,k.b)*(1.-smoothstep(.58,.8,k.b));
vec3 col=mix(mix(uCloth,uOne,k.r),uTwo,k.g); vec3 sleeve=mix(mix(uCloth*1.4+.01,uOne,k.r),uTwo,k.g);
col=mix(col,mix(uSkin,sleeve,uSleeve),skin); kSky=k.a; kRough=mix(mix(.74,.17,shell),mix(.48,.74,uSleeve),skin); diffuseColor=vec4(col*(.45+.55*kSky),1.);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kRough;')
      .replace('#include <aomap_fragment>', SOFT + '\nreflectedLight.indirectDiffuse*=kSky; reflectedLight.indirectSpecular*=kSky;');
    if (far) return;
    s.vertexShader = HANDS(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', RELIEF);
  };
  const m = new THREE.MeshStandardMaterial(far ? { vertexColors: true, metalness: 0 } : { map: b.colour, normalMap: b.relief, metalness: 0 });
  if (far) m.defines = { ...m.defines, FAR: 1 };
  return dress(
    m,
    far
      ? function racerFar(s) {
          read(s);
        }
      : function racerNear(s) {
          read(s);
        },
  );
}
