// What the riders wear. The player's clothes are a picture; a racer's are masks, so one body can wear anybody's colours, number, sleeves and skin.
import * as THREE from 'three';
import { dress } from '../common.ts';
import { type Body } from './body.ts';
import { type Look } from './looks.ts';

const RELIEF = 'vec3 mapN=vec3(texture2D(normalMap,vNormalMapUv).rg*2.-1.,0.); mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); normal=normalize(tbn*mapN);';
// Skin and cloth let a little light through at the edge of the shadow and catch the sky at a grazing angle.
const SOFT = `#include <aomap_fragment>
{ float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); reflectedLight.indirectDiffuse*=1.+rim*.9; }`;

/** The player: colour and roughness in one picture, two numbers of the relief in the other. */
export const playerKit = (b: Body) =>
  dress(new THREE.MeshStandardMaterial({ map: b.colour, normalMap: b.relief, metalness: 0, roughness: 1 }), function player(s) {
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=diffuseColor.a; diffuseColor.a=1.;')
      .replace('#include <normal_fragment_maps>', RELIEF)
      .replace('#include <aomap_fragment>', SOFT);
  });

const TONES = ['#d9a583', '#c08a63', '#94603d', '#5f3b26', '#3e2619'];
const tone = (k: number) => {
  const x = Math.min(3.999, Math.max(0, k * 4)),
    i = Math.floor(x);
  return new THREE.Color(TONES[i]).lerp(new THREE.Color(TONES[i + 1]), x - i);
};

/** A racer in the colours of a look. `far` is the plain one for a distance: it keeps the same masks in its corners instead of a picture. */
export function racerKit(b: Body, l: Look, number: THREE.Texture, far: boolean) {
  const rgb = (c: string) => ({ value: new THREE.Color(c) }),
    own = {
      uCloth: rgb(l.kit[0]),
      uOne: rgb(l.kit[1]),
      uTwo: rgb(l.kit[2]),
      uSkin: { value: tone(l.skin) },
      uSleeve: { value: l.sleeves ? 1 : 0 },
      uStout: { value: l.stout },
      tNumber: { value: number },
    };
  const read = (s: THREE.WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uStout;\n#ifndef FAR\nattribute vec2 _back; varying vec2 vBack;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=normal*uStout;\n#ifndef FAR\nvBack=_back;\n#endif');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uCloth,uOne,uTwo,uSkin; uniform float uSleeve; uniform sampler2D tNumber; float kRough,kSky;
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
vec4 k=texture2D(map,vMapUv); vec2 q=vBack; if(q.x>.02&&q.x<.98&&q.y>.02&&q.y<.98) k.g=max(k.g,(1.-texture2D(tNumber,vec2(q.x,q.y*.43)).r)*(1.-k.r));
#endif
float skin=smoothstep(.70,.86,k.b), shell=smoothstep(.2,.42,k.b)*(1.-smoothstep(.58,.8,k.b)); vec3 col=mix(mix(uCloth,uOne,k.r),uTwo,k.g); vec3 sleeve=mix(mix(uCloth*1.4+.01,uOne,k.r),uTwo,k.g);
col=mix(col,mix(uSkin,sleeve,uSleeve),skin); kSky=k.a; kRough=mix(mix(.74,.17,shell),mix(.48,.74,uSleeve),skin); diffuseColor=vec4(col*(.45+.55*kSky),1.);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kRough;')
      .replace('#include <aomap_fragment>', SOFT + '\nreflectedLight.indirectDiffuse*=kSky; reflectedLight.indirectSpecular*=kSky;');
    if (!far) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', RELIEF);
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
