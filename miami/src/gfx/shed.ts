// His shed behind the dock: a bench, one lamp, and the outlines of his parts painted on the wall. The shape comes from shed/build.ts, the light in its corners from public/shed/light.bin.
// Close up it is two draw calls, the parts that hang on the wall being the second; from far away it is one small one.
import * as THREE from 'three';
import { COMMON, files, withShared } from './common.ts';
import { lampMap, pics, PICS } from './shore/surface.ts';
import { buildShed, farShed, LAMP, PLACE } from './shed/build.ts';
import { HUNG } from './shed/hung.ts';
import { type World } from '../core/world.ts';
import { type Part, type View } from './stage.ts';

const NEAR = 110,
  LAND = 1.25,
  HOUSE = 103; // from how far on the small one does, the height of the lawns, and which plot of the map is his

const VERT = /* glsl */ `
attribute vec4 col,ext; varying vec3 vW,vN,vTint; varying vec2 vUv; varying vec3 vLight; flat varying vec3 vKind;
#ifdef BAKED
attribute vec4 light;
#endif
void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vUv=uv; vec3 q=col.rgb/255.; vTint=q*q; vKind=vec3(col.a,ext.x,ext.z);
#ifdef BAKED
  vLight=light.xyz/255.;
#else
  vLight=vec3(ext.y/255.,0.,ext.y<128.&&normal.x>.9?.3:0.); // from far away only the back wall is seen lit
#endif
  gl_Position=projectionMatrix*viewMatrix*w; }`;

const FRAG =
  COMMON +
  PICS +
  /* glsl */ `
uniform vec3 uLamp; varying vec3 vW,vN,vTint; varying vec2 vUv; varying vec3 vLight; flat varying vec3 vKind; // how much sky, how much of the lamp, and how much lamplight from the walls
void main(){
  vec3 n=normalize(vN),v=vW-cameraPosition; float far=length(v); v/=far; int l=int(vKind.x+.5),k=int(vKind.y+.5); float p=vKind.z,shine=0.,rough=.5,on=smoothstep(.35,.7,uNight),near=1.-smoothstep(25.,60.,far);
  vec2 uv=vUv; float w=max(fwidth(uv.x),1e-4); vec4 t=pic(uv,l); vec3 a=vTint*t.rgb*2.78,glow=vec3(0.); float ao=1.;
  if(k==2){ // boards side by side: each its own shade, a dark gap between them, and paint that has gone where the grain stands up
    float id=floor(uv.x/.16),r=hash12(vec2(id,3.)),e=abs(fract(uv.x/.16)-.5)*.16; a*=.74+.5*r; float gap=smoothstep(.0775-w,.0775+w*.5,e)*min(1.,.006/w);
    if(p>.5){ float bare=smoothstep(.62,.8,noise2(uv*vec2(16.,1.6)+id*7.)*.6+t.a*.4+.18*smoothstep(.5,0.,uv.y)); a=mix(vTint*(.8+.3*r)*(.82+.3*t.a),a*vec3(.62,.5,.42),bare); }
    a*=1.-.85*gap; ao*=1.-.3*gap;
  } else if(k==20){ // tin: waves across, streaks and a little rust down the slope
    float x=uv.x*6.2832/.076,d=1.-smoothstep(.012,.035,w); vec3 T=normalize(cross(vec3(0.,1.,0.),vec3(n.x,0.,n.z)+vec3(1e-4,0.,0.))); T=normalize(dFdx(vW)*dFdy(uv.y)-dFdy(vW)*dFdx(uv.y)+1e-7);
    n=normalize(n-T*sign(dFdx(uv.x)*dFdy(uv.y)-dFdy(uv.x)*dFdx(uv.y)+1e-9)*cos(x)*.62*d); ao*=mix(1.,.78+.22*sin(x),d);
    float s=noise2(vec2(uv.x*7.,uv.y*.5)),rust=smoothstep(.6,.86,s*.7+.3*noise2(uv*vec2(23.,2.)));
    a=vTint*(.72+.4*noise2(uv*vec2(1.6,.7)))*mix(vec3(1.),vec3(.62,.36,.2),rust*.7); shine=.09*(1.-rust); rough=.42;
  } else if(k==21){ // brushed on once, and worn where the boards are rough
    float wear=noise2(uv.yx*vec2(38.,30.))*.5+t.a*.5; a=vTint*(.75+.35*t.a); if(wear<.27) discard;
  } else if(k==22){ glow=vTint*mix(.02,26.,on); a=vec3(.6); }
  else if(k==10) a=mix(a,vTint,.8);
  else if(k==6){ // steel, enamel and hard plastic, with the dust and the scratches of use
    float d=noise2(vW.xz*31.+vW.y*23.)*.5+noise2(vW.zy*7.)*.5; a=vTint*(.78+.36*d); shine=vTint.r>.3&&abs(vTint.r-vTint.b)<.03&&p<110.?.34:.045; rough=clamp(p/255.+.25*(d-.5),.08,1.); }
  if(k!=6&&k!=20&&k!=22&&near>.01) n=normalize(mix(n,lean(n,vW,uv,l,RISE[l]*(l==1?1.4:1.)),near));
  // Its own roof keeps the sun out from far away too, where no shadow map reaches.
  float sky=vLight.x,sun=max(dot(n,uSun),0.); if(sun>0.) sun*=sunPast(vW,n)*sunNear(vW,n)*mix(1.,smoothstep(.3,.62,sky),smoothstep(35.,60.,far));
  vec3 L=uLamp-vW; float d2=dot(L,L); L*=inversesqrt(d2); vec3 warm=vec3(1.,.6,.29)*on; float lamp=vLight.y*3.1/(d2+.06),face=max(dot(n,L),0.);
  vec3 c=a*(skyDiffuse(n)*sky*ao+uSunCol*sun+lamps(vW,n)*sky*.6+warm*(lamp*face+vLight.z*vLight.z*3.2*ao))+glow;
  if(shine>.002){ float f=shine+(1.-shine)*pow(1.-clamp(dot(n,-v),0.,1.),5.)*(1.-rough*.8); vec3 r=reflect(v,n); if(shine>.2) c*=.55;
    c=c*(1.-f)+f*(sky*textureLod(tEnv,r,rough*6.).rgb+warm*vLight.z*vLight.z*1.6); float e=mix(1400.,24.,sqrt(rough));
    c+=f*(e+8.)*.04*(uSunCol*sun*pow(max(dot(r,uSun),0.),e)+warm*lamp*pow(max(dot(r,L),0.),e)); }
  gl_FragColor=vec4(haze(c,vW),1.); }`;

export function makeShed(world: World): Part {
  const [x, z, yaw] = world.plots[HOUSE],
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    object = new THREE.Group(),
    lamp = new THREE.Vector3(...LAMP);
  object.position.set(x + c * PLACE.f - s * PLACE.r, LAND + PLACE.floor, z + s * PLACE.f + c * PLACE.r);
  object.rotation.y = -yaw;
  object.updateMatrixWorld(true);
  lamp.applyMatrix4(object.matrixWorld);
  const material = (defines: Record<string, number>) =>
    new THREE.ShaderMaterial({ uniforms: withShared({ tPics: pics, tLamp: lampMap, uLamp: { value: lamp } }), vertexShader: VERT, fragmentShader: FRAG, defines });
  const small = new THREE.Mesh(farShed().geometry(), material({}));
  object.add(small);
  let house: THREE.Mesh | null = null,
    wall: THREE.Mesh | null = null,
    turn = -1,
    lit = false,
    index: Uint32Array | Uint16Array,
    hung: ReturnType<typeof buildShed>['hung'] = [];

  /** Puts the lamp's pool of light into the picture of all lamplight that the ground looks up, once that has been made. */
  const shine = () => {
    const im = lampMap.value?.image as { data: Uint8Array; width: number; height: number } | undefined;
    if (!im || im.width < 100) return;
    lit = true;
    const cell = 4900 / im.width,
      cx = (lamp.x + c * 1.6 + 2450) / cell,
      cz = (lamp.z + s * 1.6 + 2300) / cell;
    for (let j = Math.floor(cz) - 3; j <= cz + 3; j++)
      for (let i = Math.floor(cx) - 3; i <= cx + 3; i++) {
        const d = (Math.hypot(i + 0.5 - cx, j + 0.5 - cz) * cell) / 6.5;
        if (d < 1) im.data[j * im.width + i] = Math.min(255, im.data[j * im.width + i] + 120 * (1 - d) ** 2 * (1 + 2 * d));
      }
    lampMap.value!.needsUpdate = true;
  };
  const build = async () => {
    const got = await fetch(files.base + 'shed/light.bin');
    if (!got.ok) throw new Error('shed light ' + got.status);
    const light = new Uint8Array(await got.arrayBuffer()),
      shed = buildShed(),
      g = shed.kit.geometry();
    hung = shed.hung;
    if (light.length !== 4 * shed.kit.n) throw new Error('shed: run tools/shed/bake.ts again');
    g.setAttribute('light', new THREE.BufferAttribute(light, 4));
    index = g.index!.array as Uint16Array;
    const mat = material({ BAKED: 1 }),
      parts = g.clone();
    parts.setIndex(new THREE.BufferAttribute(index.slice(), 1));
    g.setDrawRange(0, shed.body);
    parts.setDrawRange(0, 0);
    house = new THREE.Mesh(g, mat);
    wall = new THREE.Mesh(parts, mat);
    house.castShadow = true;
    object.add(house, wall);
    for (const m of [small, house, wall]) {
      m.matrixAutoUpdate = false;
      m.updateMatrixWorld(true);
    }
  };
  /** Shows the parts that hang there and leaves out the others. */
  const show = () => {
    if (!wall) return;
    turn = HUNG.turn;
    const a = wall.geometry.index!;
    let n = 0;
    for (const h of hung)
      if (HUNG.keys.includes(h.key)) {
        (a.array as Uint16Array).set(index.subarray(h.from, h.from + h.count), n);
        n += h.count;
      }
    a.needsUpdate = true;
    wall.geometry.setDrawRange(0, n);
  };
  return {
    name: 'shed',
    object,
    ready: build(),
    update(v: View) {
      if (!lit) shine();
      if (!house || !wall) return;
      const near = v.cam.position.distanceTo(object.position) < NEAR;
      small.visible = !near;
      house.visible = near;
      wall.visible = near && HUNG.keys.length > 0;
      if (near && turn !== HUNG.turn) show();
    },
  };
}
