// What every material shares: one set of uniforms, and the few shader functions that make them all sit in the same air and light.
// Light is linear and scene-referred. A surface of albedo a in full sun shows a * uSunCol * (n . sun); under the open sky it shows a * skyDiffuse(n).
import * as THREE from 'three';
/** Where models, textures and the map are fetched from. A page in another folder changes it before anything loads. */
export const files = { base: './' };

export const U = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0, 1, 0) },             // toward the sun, or the moon at night
  uSunCol: { value: new THREE.Color(5, 5, 5) },
  tSky: { value: null as THREE.Texture | null },           // cube: the sky alone, without the sun's disc. Its smaller copies are blurred ones: 256 a side, so level 7 is the average colour
  tEnv: { value: null as THREE.Texture | null },           // cube: sky, city and shore as seen from where the player is, 128 a side
  tField: { value: null as THREE.Texture | null },         // the map: r is the distance to the shore, g the depth. See fieldAt
  tShade: { value: null as THREE.Texture | null },         // the map: how high the shadow of the city reaches at each spot, metres
  uHaze: { value: new THREE.Vector4(1 / 5200, 1 / 420, .35, 0) },  // how thick the air is a metre, how fast it thins with height, how much it glows toward the sun
  uNight: { value: 0 },                                    // 0 by day to 1 in the dark: lamps and windows come on with it
  tNear: { value: null as THREE.Texture | null },          // the real shadow map round the player, and how to look things up in it
  uNearM: { value: new THREE.Matrix4() }, uNearOn: { value: 0 },
  tPrev: { value: null as THREE.Texture | null },          // the last frame, half size, with blurred smaller copies
  tPrevZ: { value: null as THREE.Texture | null },         // and its depth, full size
  uPrevVP: { value: new THREE.Matrix4() },
  uPrevUV: { value: new THREE.Vector2(1, 1) },             // how much of those textures is in use
  uNearFar: { value: new THREE.Vector2(.25, 9000) },
};
/** The shared uniforms plus your own, for a ShaderMaterial. The shared ones stay shared. */
export const withShared = <T extends Record<string, THREE.IUniform>>(own: T) => ({ ...U, ...own });

export const COMMON = /* glsl */`
uniform float uTime,uNight; uniform vec3 uSun,uSunCol; uniform samplerCube tSky,tEnv; uniform sampler2D tField,tShade; uniform vec4 uHaze; uniform highp sampler2DShadow tNear; uniform mat4 uNearM; uniform float uNearOn;
const vec2 MAP=vec2(2450.,2300.);
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float noise2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y); }
// The sky in a direction, blurred by level (0 sharp to 8 the average of everything).
vec3 skyAt(vec3 d,float l){ return textureLod(tSky,d,l).rgb; }
// Light from the sky and the lit water on a surface that faces n, to be multiplied by its colour.
vec3 skyDiffuse(vec3 n){ vec3 up=textureLod(tSky,vec3(0.,1.,0.),6.5).rgb,side=textureLod(tSky,vec3(n.x,.22,n.z),5.5).rgb,down=up*.28+uSunCol*max(uSun.y,0.)*.05; return n.y>0.?mix(side*.62+down*.38,up,n.y):mix(side*.62+down*.38,down,-n.y); }
// x: metres to the shore, positive on the water (95 at most). y: metres of water.
vec2 fieldAt(vec2 p){ vec2 t=textureLod(tField,(p+MAP)/(2.*MAP),0.).rg; float s=(t.x*255.-128.)*.75; return vec2(s,min(t.y*t.y*25.,max(0.,s+.8)*.8)); }
// How much of the sun gets past the city to a spot on a surface facing n. Things near the player have a real shadow map as well.
float sunPast(vec3 w,vec3 n){ vec2 q=w.xz+n.xz*4.; float h=textureLod(tShade,(q+MAP)/(2.*MAP),0.).r; return smoothstep(h-2.,h+1.5,w.y+1.+n.y*1.5); }
// How much of the sun gets past the things close to the player (ski, rider, docks, palms, boats): 1 in the open and everywhere beyond the map's 34 m or so.
float sunNear(vec3 w,vec3 n){ if(uNearOn<.5) return 1.; vec3 c=(uNearM*vec4(w+n*.06,1.)).xyz,e=abs(c-.5)*2.; float edge=1.-smoothstep(.86,.98,max(e.x,e.y)); if(edge<=0.||e.z>1.) return 1.; c.z-=.0006; float r=1.3/2048.,s=0.; s+=texture(tNear,c+vec3(-r,-r,0.))+texture(tNear,c+vec3(r,-r,0.))+texture(tNear,c+vec3(-r,r,0.))+texture(tNear,c+vec3(r,r,0.)); return mix(1.,s*.25,edge); }
// The air between the eye and a spot: things fade into the sky behind them, more toward the sun.
vec3 haze(vec3 c,vec3 w){ vec3 d=w-cameraPosition; float l=length(d); vec3 v=d/max(l,1e-3); float hh=max(w.y,0.)*uHaze.y,thick=l*uHaze.x*(hh>1e-3?(1.-exp(-hh))/hh:1.); float k=1.-exp(-thick); vec3 air=textureLod(tSky,vec3(v.x,max(v.y,.02),v.z),3.5).rgb; float g=pow(max(dot(v,uSun),0.),8.); return mix(c,air+uSunCol*g*uHaze.z*.08,k); }
`;

/** Makes one of the library's own materials sit in the same air and city shadow as everything else. Call it once a material, before it is first drawn. */
export function dress<T extends THREE.Material>(m: T, more?: (s: THREE.WebGLProgramParametersWithUniforms) => void): T {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldAt;').replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_BATCHING\nq=batchingMatrix*q;\n#endif\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWorldAt=(modelMatrix*q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldAt;\n' + COMMON).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n{ vec3 gN=inverseTransformDirection(normal,viewMatrix); float p=sunPast(vWorldAt,gN); reflectedLight.directDiffuse*=p; reflectedLight.directSpecular*=p; }').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=haze(gl_FragColor.rgb,vWorldAt);');
    more?.(s);
  };
  m.customProgramCacheKey = () => 'dress' + (more ? more.toString().length + ':' + (more.name || '') : ''); return m;
}
/** Set this on whatever should show in the reflections round the player (sky, city, shore, big boats): object.layers.enable(PROBE). */
export const PROBE = 1;
