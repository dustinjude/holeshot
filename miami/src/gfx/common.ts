// What every material shares: one set of uniforms, and the few shader functions that make them all sit in the same air and light.
// Light is linear and scene-referred. A surface of albedo a in full sun shows a * uSunCol * (n . sun); under the open sky it shows a * skyDiffuse(n).
import * as THREE from 'three';
/** Where models, textures and the map are fetched from. A page in another folder changes it before anything loads. */
export const files = { base: './' };

export const U = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0, 1, 0) },             // toward the sun, or the moon at night
  uSunCol: { value: new THREE.Color(5, 5, 5) },
  tSky: { value: null as THREE.Texture | null },
    // cube: the sky alone, without the sun's disc. Its smaller copies are blurred ones: 256 a side, so level 7 is the average colour
  tEnv: { value: null as THREE.Texture | null },           // cube: sky, city and shore as seen from where the player is, 128 a side
  tField: { value: null as THREE.Texture | null },         // the map: r is the distance to the shore, g the depth. See fieldAt
  tShade: { value: null as THREE.Texture | null },
    // the map, repeating: r how high the shadow of the city reaches at each spot (metres), g how much sun reaches the ground there, b a tile of drifting cloud, a metres back
    // to what casts the shadow
  uHaze: { value: new THREE.Vector4(1 / 5200, 1 / 420, .35, 0) },
    // how thick the air is a metre, how fast it thins with height, how much it glows toward the sun, how much sun a passing cloud takes
  uSh: { value: Array.from({ length: 9 }, () => new THREE.Vector3()) }, // light from the whole sky and the water below, in nine numbers a colour: see skyDiffuse
  uNight: { value: 0 },                                    // 0 by day to 1 in the dark: lamps and windows come on with it
  tNear: { value: null as THREE.Texture | null },          // the real shadow map round the player: a fine one of 20 m on the left, a coarse one of 100 m on the right
  uNearM: { value: new THREE.Matrix4() }, uFarM: { value: new THREE.Matrix4() }, uNearOn: { value: 0 }, // from the world to each of the two, 0 to 1
  tPrev: { value: null as THREE.Texture | null },          // the last frame, half size, with blurred smaller copies
  tPrevZ: { value: null as THREE.Texture | null },         // and its depth, full size
  uPrevVP: { value: new THREE.Matrix4() },
  uPrevUV: { value: new THREE.Vector2(1, 1) },             // how much of those textures is in use
  uNearFar: { value: new THREE.Vector2(.25, 9000) },
};
/** The shared uniforms plus your own, for a ShaderMaterial. The shared ones stay shared. */
export const withShared = <T extends Record<string, THREE.IUniform>>(own: T) => ({ ...U, ...own });

export const COMMON = /* glsl */`
uniform float uTime,uNight; uniform vec3 uSun,uSunCol,uSh[9]; uniform samplerCube tSky,tEnv; uniform sampler2D tField,tShade; uniform vec4 uHaze;
uniform highp sampler2DShadow tNear; uniform mat4 uNearM,uFarM; uniform float uNearOn;
const vec2 MAP=vec2(2450.,2300.);
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float noise2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y); }

// The sky in a direction, blurred by level (0 sharp to 8 the average of everything).
vec3 skyAt(vec3 d,float l){ return textureLod(tSky,d,l).rgb; }

// Light from the sky and the lit water on a surface that faces n, to be multiplied by its colour.
vec3 skyDiffuse(vec3 n){
  vec3 a=uSh[0]+uSh[1]*n.y+uSh[2]*n.z+uSh[3]*n.x;
  vec3 b=uSh[4]*(n.x*n.y)+uSh[5]*(n.y*n.z)+uSh[6]*(3.*n.z*n.z-1.)+uSh[7]*(n.x*n.z)+uSh[8]*(n.x*n.x-n.y*n.y);
  return max(a+b,vec3(0.)); }

// x: metres to the shore, positive on the water (95 at most). y: metres of water.
vec2 fieldAt(vec2 p){ vec2 t=textureLod(tField,(p+MAP)/(2.*MAP),0.).rg; float s=(t.x*255.-128.)*.75; return vec2(s,min(t.y*t.y*25.,max(0.,s+.8)*.8)); }

// How much of the sun gets past the clouds to a spot. The cloud map is a tile 3.4 km across that drifts with the wind; tall things meet it higher up the beam.
float cloudPast(vec3 w){
  if(uHaze.w<.01) return 1.;
  vec2 p=w.xz-uSun.xz/max(uSun.y,.12)*w.y+vec2(4.6,2.1)*uTime;
  return 1.-uHaze.w*textureLod(tShade,p/3400.,0.).b; }

// How much of the sun gets past the city and the clouds to a spot on a surface facing n. Things near the player have a real shadow map as well.
// A tower's shadow is sharp at its foot and soft a kilometre away, because the sun is a disc: on the ground that is worked out beforehand, higher up it is
// the distance back to the tower that sets the width of the edge.
float sunPast(vec3 w,vec3 n){
  vec2 q=clamp((w.xz+n.xz*4.+MAP)/(2.*MAP),.001,.999);
  vec4 s=textureLod(tShade,q,0.);
  float soft=1.2+s.a*.011, y=w.y+n.y*1.5+.6;
  float up=smoothstep(s.r-soft,s.r+soft,y);
  return mix(s.g,up,smoothstep(2.,9.,w.y))*cloudPast(w); }

float shadeTap(vec2 p,float z,float side){ return texture(tNear,vec3((p.x+side)*.5,p.y,z)); }
// How much of the sun gets past the things close to the player (ski, rider, docks, palms, boats): 1 in the open and everywhere beyond some 45 m.
float sunNear(vec3 w,vec3 n){
  if(uNearOn<.5) return 1.;
  vec3 c=(uNearM*vec4(w+n*.03,1.)).xyz; vec2 e=abs(c.xy-.5)*2.;
  float in1=c.z<1.?1.-smoothstep(.86,.95,max(e.x,e.y)):0., s=0.;
  if(in1>0.){
    c.z-=.00016; const float r=.62/1536.;
    s=(shadeTap(c.xy+vec2(-r,-1.7*r),c.z,0.)+shadeTap(c.xy+vec2(1.7*r,-r),c.z,0.)+shadeTap(c.xy+vec2(-1.7*r,r),c.z,0.)+shadeTap(c.xy+vec2(r,1.7*r),c.z,0.))*.25;
    if(in1>=1.) return s; }
  c=(uFarM*vec4(w+n*.13,1.)).xyz; e=abs(c.xy-.5)*2.;
  float in2=c.z<1.?1.-smoothstep(.82,.95,max(e.x,e.y)):0.; if(in2<=0.) return mix(1.,s,in1);
  c.z-=.00035; const float f=.6/1536.;
  float g=(shadeTap(c.xy+vec2(-f,-f),c.z,1.)+shadeTap(c.xy+vec2(f,-f),c.z,1.)+shadeTap(c.xy+vec2(-f,f),c.z,1.)+shadeTap(c.xy+vec2(f,f),c.z,1.))*.25;
  return mix(mix(1.,g,in2),s,in1); }

// The air between the eye and a spot: things fade into the sky behind them, more toward the sun. Humid sea air: the first few hundred metres stay clear, a
// kilometre takes the edge off, and what is left of a far tower is mostly the colour of the horizon. Dark things go blue on the way, because thin air lights up blue first.
vec3 haze(vec3 c,vec3 w){
  vec3 d=w-cameraPosition; float l=length(d); vec3 v=d/max(l,1e-3);
  float hh=max(w.y,0.)*uHaze.y, thick=l*uHaze.x*(hh>1e-3?(1.-exp(-hh))/hh:1.);
  thick*=smoothstep(-250.,1100.,l);
  vec3 k=1.-exp(-thick*vec3(.86,1.,1.16));
  vec3 air=textureLod(tSky,vec3(v.x,max(v.y,.03),v.z),3.5).rgb;
  float g=max(dot(v,uSun),0.); g*=g; g*=g; g*=g;
  return mix(c,air+uSunCol*g*uHaze.z*.08,k); }
`;

/** Makes one of the library's own materials sit in the same air, city shadow and near shadow as everything else. Call it once a material, before it is first drawn.
 *  The library's own shadows are switched off: a material that is not dressed gets none. What casts one is still up to `castShadow`. */
// At the edge of a shape the library works out a slope that already leans away, and mirrors the sky there at full strength: against the sun every edge became a row of bright
// dots. Such slopes are eased back toward the eye.
const EDGE = '{ vec3 e=normalize(vViewPosition); normal=normalize(normal+e*max(0.,.24-dot(normal,e))); }';
export function dress<T extends THREE.Material>(m: T, more?: (s: THREE.WebGLProgramParametersWithUniforms) => void): T {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldAt;').replace('#include <fog_vertex>',
      '#include <fog_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_BATCHING\nq=batchingMatrix*q;\n#endif\n' +
      '#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWorldAt=(modelMatrix*q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldAt;\n' + COMMON).replace('#include <lights_fragment_begin>',
      '#include <lights_fragment_begin>\n{ vec3 gN=inverseTransformDirection(normal,viewMatrix); float p=sunPast(vWorldAt,gN)*sunNear(vWorldAt,gN);' +
      ' reflectedLight.directDiffuse*=p; reflectedLight.directSpecular*=p; }')
      .replace('#include <clearcoat_normal_fragment_begin>', EDGE + '\n#include <clearcoat_normal_fragment_begin>')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=haze(min(gl_FragColor.rgb,vec3(4.)),vWorldAt);');
    more?.(s);
  };
  m.customProgramCacheKey = () => 'dress' + (more ? more.toString() : ''); return m;
}
/** Set this on whatever should show in the reflections round the player (sky, city, shore, big boats): object.layers.enable(PROBE). */
export const PROBE = 1;
