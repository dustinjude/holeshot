// The water. A fan of triangles round the camera, fine near and coarse far, moved by exactly the waves the hulls ride, and shaded as water: the sky, the city and
// the boats mirrored in it (looked up in the last frame, or in a small cube where that has nothing), the sun's glitter, the sand and weed below, light
// through the thin tops of waves, and foam from a tile that knows how foam opens up as it ages.
import * as THREE from 'three';
import { COMMON, withShared } from './common.ts';
import { WakeMap } from './wakemap.ts';
import { tex } from './tex.ts';
import { type Part, type View } from './stage.ts';
import { FINE, LONG, MID, N, PATCH, PN, type Sea } from '../core/sea.ts';
import { clamp, smooth } from '../core/types.ts';
import { type World } from '../core/world.ts';

/** The surface itself, for any shader that has to know where the water is: seaMove(rest position, distance) gives sideways x, height, sideways z. */
export const SEA_GLSL = /* glsl */`
uniform sampler2D tLongA,tMidA,tPatch,tReach,tSwell,tWakes; uniform vec4 uPhase,uSea,uWm; uniform vec2 uPc;   // uSea: chop, surge, cap of swell 1, cap of swell 2
vec2 reachAt(vec2 p){ return textureLod(tReach,(p+MAP)/(2.*MAP),0.).rg*vec2(1.25,1.)*uSea.x; }
float swellAt(vec2 p){ vec4 s=(textureLod(tSwell,(p+MAP)/(2.*MAP),0.)*255.-128.)/127.; return uSea.y*(uSea.z*dot(s.xy,uPhase.xy)+uSea.w*dot(s.zw,uPhase.zw)); }
float inPatch(vec2 p){ vec2 q=abs(p-uPc)/${(PATCH / 2).toFixed(1)}; return 1.-smoothstep(.93,.99,max(q.x,q.y)); }
vec4 wakesAt(vec2 p){ vec2 q=(p-uWm.xy)/uWm.z; vec2 e=abs(q)*2.; return textureLod(tWakes,q+.5,0.)*(1.-smoothstep(.90,1.,max(e.x,e.y))); }
vec3 seaMove(vec2 p,float d){
  vec2 g=reachAt(p)*vec2(1.-smoothstep(110.,360.,d),1.-smoothstep(14.,46.,d));
  vec3 a=textureLod(tLongA,p/${LONG.toFixed(1)}+${(.5 / N).toFixed(8)},0.).xyz*g.x+textureLod(tMidA,p/${MID.toFixed(1)}+${(.5 / N).toFixed(8)},0.).xyz*g.y;
  a.y+=swellAt(p)*(1.-smoothstep(900.,2600.,d))+textureLod(tPatch,p/${PATCH.toFixed(1)}+${(.5 / PN).toFixed(8)},0.).x*inPatch(p);
  a.y+=wakesAt(p+a.xz).x; return a; }`;

const ANISO = 4; // how far the ripple textures are looked at along the slant: `lodOf` in the shader counts on this number

export function seaUniforms(sea: Sea, world: World, wm: WakeMap) {
  const live = (d: Uint16Array, n: number, mips: boolean) => {
    const t = new THREE.DataTexture(d as unknown as Uint16Array<ArrayBuffer>, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
    t.generateMipmaps = mips; t.anisotropy = mips ? ANISO : 1; t.needsUpdate = true; return t;
  };
  const map = (d: Uint8Array, w: number, h: number, f: THREE.PixelFormat) => { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, w, h, f);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const k = world.sw * world.sh, s = new Uint8Array(4 * k);
  for (let i = 0; i < k; i++) { s[4 * i] = world.swellA[2 * i] + 128; s[4 * i + 1] = world.swellA[2 * i + 1] + 128; s[4 * i + 2] = world.swellB[2 * i] + 128;
    s[4 * i + 3] = world.swellB[2 * i + 1] + 128; }
  return {
    tLongA: { value: live(sea.tex.longA, N, false) }, tMidA: { value: live(sea.tex.midA, N, false) },
    tLongT: { value: live(sea.tex.longT, N, true) }, tMidT: { value: live(sea.tex.midT, N, true) }, tFineT: { value: live(sea.tex.fineT, N, true) },
    tPatch: { value: live(sea.tex.patch, PN, true) },
    tReach: { value: map(world.reach, world.rw, world.rh, THREE.RGFormat) }, tSwell: { value: map(s, world.sw, world.sh, THREE.RGBAFormat) }, tSurf: {
      value: map(world.surf, world.sw, world.sh, THREE.RedFormat) },
    tWakes: { value: wm.rt.texture }, uPhase: { value: new THREE.Vector4() }, uSea: { value: new THREE.Vector4(1, 1, world.swell[0].cap, world.swell[1].cap) },
    uWm: { value: wm.at }, uPc: { value: new THREE.Vector2() },
  };
}

// What kind of water it is, on a 20 m grid: r how murky (the river and the canals), g how much weed grows below, b how far out in the ocean.
function kinds(world: World) {
  const w = world.rw, h = world.rh, c = world.rcell, d = new Uint8Array(4 * w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + .5) * c - world.hx, z = (j + .5) * c - world.hz, y = world.depth(x, z), o = 4 * (j * w + i), ocean = smooth(1450, 1850, x + z * .2);
    d[o] = 255 * smooth(-1330, -1470, x); d[o + 1] = 255 * clamp((.66 * smooth(.5, 1.7, y) * (1 - .8 * smooth(4.5, 8, y)) + .04) * (1 - ocean * .75), 0, 1);
      d[o + 2] = 255 * ocean; d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const f8 = (v: number) => v.toFixed(8), f1 = (v: number) => v.toFixed(1), half = f8(.5 / N);

const VERT = /* glsl */`
uniform vec4 uO; uniform float uFan; uniform sampler2D tKind,tSurf;
varying vec2 vQ; varying vec3 vW; varying vec4 vA,vB; varying vec3 vC; flat varying vec3 vUp;
void main(){
  float t=position.y*uFan,r=position.x; vec2 a=vec2(cos(t),sin(t))*r,q=vec2(a.x*uO.z-a.y*uO.w,a.x*uO.w+a.y*uO.z)+uO.xy;
  vec3 m=seaMove(q,r); vQ=q; vW=vec3(q.x+m.x,m.y,q.y+m.z);
  // Everything that changes slowly over the map is looked up here, once a corner, and not once a pixel.
  vec2 e=vec2(3.,0.); vA=vec4(swellAt(q+e.xy)-swellAt(q-e.xy),swellAt(q+e.yx)-swellAt(q-e.yx),reachAt(q)); vA.xy/=6.;
  vec2 u=(q+MAP)/(2.*MAP); vB=vec4(textureLod(tKind,u,0.).rgb,textureLod(tSurf,u,0.).r*uSea.y); vC=vec3(swellAt(q),swellAt(q-normalize(vec2(1.,.12))*5.),m.y);
  vUp=skyDiffuse(vec3(0.,1.,0.));
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;

const FRAG = /* glsl */`
uniform sampler2D tLongT,tMidT,tFineT,tFoam,tFloor,tNearF,tPrev,tPrevZ; uniform mat4 uPrevVP; uniform vec2 uPrevUV,uNearFar; uniform vec4 uNf; uniform float uLost[24];
varying vec2 vQ; varying vec3 vW; varying vec4 vA,vB; varying vec3 vC; flat varying vec3 vUp;
// How blurred a repeating patch of n dots comes out here, and how much slope that blur has thrown away.
float lodOf(vec2 dx,vec2 dy,float size){ dx*=${f1(N)}/size; dy*=${f1(N)}/size; float p=dot(dx,dx),q=dot(dy,dy);
  return clamp(.5*log2(max(max(min(p,q),max(p,q)/${f1(ANISO * ANISO)}),1e-6)),0.,6.99); }
float lostAt(int c,float l){ int i=int(l); return mix(uLost[c*8+i],uLost[c*8+min(i+1,7)],l-float(i)); }
float metres(float z){ return uNearFar.x*uNearFar.y/(uNearFar.y-z*(uNearFar.y-uNearFar.x)); }
float zAt(vec2 u){ return metres(textureLod(tPrevZ,u*uPrevUV,0.).r); }
mat2 turn(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }

// What a ray from the water meets in the last frame: colour, and how sure that is. The ray is walked in even steps across the picture, from the spot itself to where it
// points at infinity; \`s\` runs 0 to 1 along that, and the depth of the ray there is w0/(1-s). Whatever a step sees says by its own depth where the ray would meet it
// (\`q\`). If that is about here, the picture is looked at in that very place, and it is a hit if the same thing still stands there. So a step only has to see some part
// of a boat, not its top edge, and the edges in the mirror come out where they belong. Water is never a hit: a ray that grazes the next wave would find black.
vec4 mirror(vec3 p,vec3 R,vec3 Rr,float wide,float tall,float crisp){
  vec4 a=uPrevVP*vec4(p,1.),d=uPrevVP*vec4(R,0.); if(d.w<.05||a.w<uNearFar.x) return vec4(0.);
  vec2 u0=a.xy/a.w*.5+.5,du=d.xy/d.w*.5+.5-u0,room=mix(u0,1.-u0,step(0.,du))/max(abs(du),1e-5); float far=min(1.,min(room.x,room.y)); if(far<.04) return vec4(0.);
  float s0=.02,s=0.,z=0.,sure=0.; vec2 u=u0;
  for(int i=1;i<=7;i++){
    s=i==7?far*.9995:far*float(i)/7.; z=zAt(u0+du*s); float w=a.w/(1.-s),q=1.-a.w/z;
    float y=cameraPosition.y+(p.y+R.y*(w-a.w)/d.w-cameraPosition.y)*z/w;                        // how high the thing seen here stands
    if((y>.45||z>300.)&&q>s0-.03&&q<s+far/7.+.02){
      float q1=clamp(q,s0*.5,far*.9995); z=zAt(u0+du*q1); float q2=1.-a.w/z;
      if(abs(q2-q1)>.012){ q1=clamp(q2,s0*.5,far*.9995); z=zAt(u0+du*q1); q2=1.-a.w/z; }
      sure=1.-smoothstep(.02,.07,abs(q2-q1)); if(sure>0.){ u=u0+du*q1; break; }
    }
    s0=s; }
  if(sure<=0.) return vec4(0.);
  // After dark the ripples break up the lamps of the city, far away; a boat close by stays whole.
  float loose=smoothstep(.3,.75,uNight)*smoothstep(90.,260.,z);
  if(loose>0.){ vec4 r=uPrevVP*vec4(Rr,0.); if(r.w>.05) u+=(r.xy/r.w*.5+.5-u0-du)*s*loose; tall=mix(tall,crisp,loose); }
  vec2 e=smoothstep(vec2(0.),vec2(.16,.04),u)*smoothstep(vec2(0.),vec2(.16,.05),1.-u);
  // Rough water draws things out toward the eye: the look-up is far taller than it is wide. It must not reach below the horizon, where the last frame shows water.
  vec4 l=uPrevVP*vec4(R.x,.004,R.z,0.); float low=min(l.y/l.w*.5+.5,.96),size=float(textureSize(tPrev,0).x),lod=clamp(log2(max(wide,tall*mix(.40,.16,smoothstep(.3,.75,uNight)))*size),0.,5.);
  u.y=max(u.y,low); vec3 c=min(textureLod(tPrev,vec2(u.x,max(u.y-tall*.5,low+.002)),lod).rgb,12.);
  c+=min(textureLod(tPrev,vec2(u.x,u.y+tall*.12),lod).rgb,12.)+min(textureLod(tPrev,vec2(u.x,u.y+tall*.75),lod).rgb,12.);
  c*=.3333; c+=max(c-.02,0.)*4.5*smoothstep(.82,1.,uNight)*step(z,3000.);                    // after dark: lamps are far brighter than a picture of them holds
  return vec4(c,e.x*e.y*sure); }

void main(){
  vec2 Q=vQ,dx=dFdx(Q),dy=dFdy(Q),g=vA.zw; vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
  float murk=clamp(vB.r,0.,1.),ocean=clamp(vB.b,0.,1.);   // at the edge of a triangle seen from the side these can come out far below 0, and the water with them
  vec2 fd=fieldAt(Q); float high=vC.z,deep=max(fd.y+high,0.);

  // Foam laid by skis, boats, walls and posts: the near square where there is one, the wide one beyond it.
  vec2 wq=(vW.xz-uWm.xy)/uWm.z,we=abs(wq)*2.,nq=(vW.xz-uNf.xy)/uNf.z,nx=dFdx(nq),ny=dFdy(nq),ne=abs(nq)*2.;
  vec4 wk=texture(tWakes,wq+.5)*(1.-smoothstep(.90,1.,max(we.x,we.y))); float inN=1.-smoothstep(.82,.98,max(ne.x,ne.y)); vec2 laid=vec2(min(wk.w,1.),min(wk.w*1.2,1.));
    if(inN>0.) laid=mix(laid,textureGrad(tNearF,nq+.5,nx,ny).rg,inN);

  // Slopes. Gusts roughen the water in patches; churned water behind a boat lies flat. Ripples finer than the patches hold are added close to the eye.
  float gust=texture2D(tFloor,(Q-uTime*vec2(2.2,.8))/410.).r; float calm=1.-.55*smoothstep(.1,.7,laid.y);
  float gm=g.y*(.72+.56*gust),gc=(.22+.7*g.y)*min(1.2,.35+uSea.x*.65)*(.45+1.1*gust)*calm;
  float blur=.35+.9*smoothstep(6.,60.,dist);   // a little softer than sharp: a ripple one dot wide throws the mirror about from dot to dot
  vec4 a=texture(tLongT,Q/${f1(LONG)}+${half},blur),b=texture(tMidT,Q/${f1(MID)}+${half},blur),c=texture(tFineT,Q/${f1(FINE)}+${half},blur);
  vec4 pt=texture(tPatch,Q/${f1(PATCH)}+${f8(.5 / PN)})*inPatch(Q);
  vec2 s=a.xy*g.x+b.xy*gm+c.xy*gc+vA.xy+pt.yz+wk.yz; float close=1.-smoothstep(9.,24.,dist),v2=uLost[23]*gc*gc;
  if(close>0.){ mat2 m=turn(.9); vec2 r=textureGrad(tFineT,m*Q*1.13+uTime*vec2(.031,-.017),m*dx*1.13,m*dy*1.13).xy; s+=(r*m)*gc*.62*close; }
  float var=lostAt(0,min(lodOf(dx,dy,${f1(LONG)})+blur,6.99))*g.x*g.x+lostAt(1,min(lodOf(dx,dy,${f1(MID)})+blur,6.99))*gm*gm
    +lostAt(2,min(lodOf(dx,dy,${f1(FINE)})+blur,6.99))*gc*gc+v2*.38*(1.-close)+.00025;
  // what changes from one dot to the next is roughness too: without this every ripple is a hard bright dash
  { vec2 p=dFdx(s),q=dFdy(s); var+=min(.22*(dot(p,p)+dot(q,q)),.05); }
  // sides that lean away are eased round to the edge, not cut off there
  vec3 n=normalize(vec3(-s.x,1.,-s.y)); float na=dot(n,V),nv=.5*(na+sqrt(na*na+.010)); n=normalize(n+V*(nv-na)); nv=clamp(nv,.012,1.);
  float al=sqrt(2.*var),F=.02+.98*pow(1.-nv,5.*exp(-2.69*al))/(1.+15.*pow(al,1.5));
  // The mirror. At a slant one mostly sees the sides of waves that lean this way, so rough water far off mirrors the sky from higher up: that is what makes the sea darker
  // than the horizon.
  vec3 Vh=normalize(vec3(V.x,0.,V.z)),nr=normalize(n+Vh*al*.48*(1.-nv)*(1.-nv)),R=reflect(-V,nr); R.y=abs(R.y)+.012+al*.06; R=normalize(R);
  float soft=clamp(log2(al*90.+1.),0.,5.); vec3 refl=textureLod(tEnv,normalize(R+vec3(0.,.02*soft,0.)),max(0.,soft-1.5)).rgb;
  // The small ripples are left out of the ray that looks for things on the shore and put into the blur: with them, one dot meets a white tower and the next one the
  // sky, which looks like grain. After dark they come back in for what is far off: broken up by them, the lights of the city come all the way to the ski.
  vec4 m=vec4(0.);
  if(F>.03){
    vec2 sm=mix(a.xy*g.x+vA.xy+pt.yz+wk.yz,s,mix(.18,.32,uNight)); vec3 nm=normalize(vec3(-sm.x,1.,-sm.y)); float ma=dot(nm,V); nm=normalize(nm+V*(.5*(ma+sqrt(ma*ma+.010))-ma)); nm=normalize(nm+Vh*al*.48*(1.-nv)*(1.-nv));
    vec3 Rm=reflect(-V,nm); Rm.y=abs(Rm.y)+.012+al*.06; Rm=normalize(Rm); float flat2=(1.-nv)*(1.-nv);
    m=mirror(vW+vec3(0.,.04,0.),Rm,R,.0015+al*(.012+.16*nv),min(.004+(al*.5+length(s-sm)*.35)*flat2,.11),min(.004+al*.5*flat2,.11)); m.rgb*=m.a; }
  // Every dot is averaged with the three it is worked out with, which costs nothing and takes the last grain off the edges. Some machines only know the difference along one
  // row and one column of the four: \`w\` finds that out, and leaves the other dots as they are there.
  vec2 at=mod(floor(gl_FragCoord.xy),2.),w=vec2(at.y<.5?1.:dFdx(at.x*at.y),at.x<.5?1.:dFdy(at.x*at.y)); vec4 m2=m+dFdx(m)*(.5-at.x)*w.x; m=max(m2+dFdy(m2)*(.5-at.y)*w.y,vec4(0.)); refl=refl*(1.-min(m.a,1.))+m.rgb;
  float sunny=sunPast(vW,vec3(0.,1.,0.))*sunNear(vW,vec3(0.,1.,0.));

  // The sun in it.
  vec3 H=normalize(uSun+V); float nh=max(dot(n,H),1e-3),t2=max(1.-nh*nh,0.)/(nh*nh),a2=2.*var+.00016,D=exp(-t2/a2)/(3.1416*a2*nh*nh*nh*nh),Fh=.02+.98*pow(1.-clamp(dot(V,H),0.,1.),5.);
  float ns=max(dot(n,uSun),0.),lob=al*.6+.04; vec3 glint=uSunCol*3.1416*min(D*Fh/(4.*(nv+lob)*(1.+lob/(ns+.05))),14.)*mix(.62,.32,uNight)*sunny;

  // Below the surface. The way down and back up swallows red first; what is left lights sand, ripples and weed, and the water itself gives back a little of its own colour.
  // the water near the surface is lit by the slope the light comes in through, which gives ripples a body
  float form=clamp(1.+(dot(n,uSun)-uSun.y)/(uSun.y+.12)*1.15,.45,1.8);
  vec3 Eo=vUp*(.8+.4*nv)+uSunCol*max(uSun.y,0.)*mix(.12,1.,sunny)*form; float ct=sqrt(1.-(1.-nv*nv)/1.77);
  vec3 Kd=mix(mix(vec3(.46,.116,.088),vec3(.40,.088,.056),ocean),vec3(.85,.62,1.25),murk),Rw=mix(mix(vec3(.008,.044,.063),vec3(.003,.026,.054),ocean),vec3(.030,.040,.014),murk);
  vec3 Tr=exp(-Kd*deep*(1.1+1./ct)),body=Rw*(1.-exp(-Kd*deep*2.6));
  if(Tr.g>.03){
    vec2 bq=Q-V.xz/max(ct*1.33,.35)*deep*.6-n.xz*deep*.32,bx=dx,by=dy; mat2 m=turn(.6);
    vec2 weedy=textureGrad(tFloor,bq/61.,bx/61.,by/61.).rg; vec4 near=textureGrad(tFloor,m*bq/7.4,m*bx/7.4,m*by/7.4);
      float r=weedy.x*.74+near.r*.26,w=smoothstep(1.-vB.g-.07,1.-vB.g+.09,r);
    vec3 sand=vec3(.60,.52,.38)*(.62+.42*near.g+.34*weedy.y),weed=mix(vec3(.050,.072,.022),vec3(.13,.13,.05),near.r*near.g); vec3 floorC=mix(sand,weed,w*.93)*mix(1.,.35,murk);
    float ca=1.,shine=sunny*exp(-deep*.30)*smoothstep(.05,.6,deep)*(1.-smoothstep(25.,70.,dist))*uSun.y;
    if(shine>.02){ vec2 cq=bq+uSun.xz*deep*.5;
      float c1=textureGrad(tFloor,cq/3.9+uTime*vec2(.035,.021),bx/3.9,by/3.9).b,c2=textureGrad(tFloor,m*cq/3.1-uTime*vec2(.018,.039),m*bx/3.1,m*by/3.1).b;
      float q=min(c1,c2); ca=mix(1.,.72+q*q*5.,shine); }
    body+=floorC*Tr*ca; }
  // Bubbles under the surface turn it pale green, in clouds.
  float trail=laid.y*(1.-.5*murk),cloud=trail>.01?textureLod(tFoam,Q/9.,4.).r:0.;
    body=mix(body,mix(vec3(.12,.31,.31),vec3(.20,.22,.12),murk),smoothstep(0.,1.,trail)*(.26+.60*cloud));
  body*=Eo*mix(.56,.17,uNight*uNight);
  // Light that comes through the thin tops of the waves from behind.
  float into=max(dot(-V,normalize(vec3(uSun.x,uSun.y*.4,uSun.z))),0.),thin=smoothstep(-.12,.55,high-vC.x+vC.x*.5),lean=clamp(dot(n,Vh)*2.4+.25,0.,1.);
  vec3 glass=mix(vec3(.015,.115,.090),vec3(.05,.07,.02),murk); body+=glass*(uSunCol*into*into*into*(.35+.65*sunny)*.75+vUp*.28*(1.-.8*uNight))*thin*lean;

  // Foam. Each source says how much of the water it covers; the tile says where. Fresh foam is dense, then it opens into lace, then only threads are left.
  float edge=smoothstep(.34,.04,deep+.10*sin(uTime*.8+dot(Q,vec2(.31,.23)))),swell=smoothstep(-.02,.30,vC.x-vC.y)*.75+smoothstep(.05,.45,vC.x)*.35;
  // breakers are ragged, never one white sheet
  float surf=vB.a; if(surf>.01){ float rag=textureGrad(tFloor,Q/43.+uTime*.004,dx/43.,dy/43.).r*.6+textureGrad(tFloor,Q.yx/17.,dx.yx/17.,dy.yx/17.).r*.4; surf=min(surf*(.30+1.55*swell)*(.42+.95*rag),.80); }
  float fa=max(max(laid.x,a.w*g.x*.62+b.w*g.y*.16),max(surf,edge*.7)); vec3 col=mix(body,refl,F)+glint;
  if(fa>.012){
    fa=min(fa,1.); vec2 fq=Q-(vA.xy)*3.+uTime*vec2(-.05,-.017); mat2 m=turn(2.1); float px=max(length(dx),length(dy));
    vec4 t1=textureGrad(tFoam,fq/5.6,dx/5.6,dy/5.6),t2=textureGrad(tFoam,m*fq/1.9,m*dx/1.9,m*dy/1.9); float old=1.-smoothstep(.10,.42,fa),far=smoothstep(.02,.16,px);
    float net=mix(t1.r*.5+t2.r*.5,t1.g*.6+t2.r*.4,old),over=net-(1.-fa); float wide=mix(mix(.10,.22,old),.5,far),fm=smoothstep(-wide*.35,wide,over+fa*fa*.18);
      fm*=mix(.22,1.,smoothstep(.0,.40,over+fa*fa*.35))*smoothstep(0.,.05,fa);
    float lump=t1.b*.45+t2.b*.55,lit=1.; if(dist<20.){
      vec2 so=normalize(uSun.xz+1e-4)*.022; float l2=textureGrad(tFoam,m*(fq/1.9+so),m*dx/1.9,m*dy/1.9).b;
      lit=1.+clamp((t2.b-l2)*1.5,-.4,.45)*(1.-uSun.y*.5); }
    float wet=mix(.18,.70,smoothstep(.26,.78,lump+fa*.08)); vec3 light=skyDiffuse(n)+uSunCol*(max(dot(n,uSun),0.)*.8+.12*uSun.y)*sunny*lit;
      vec3 foam=vec3(.93,.97,1.)*wet*light;
    col=mix(col,foam+glint*.04,fm*.97); }

  col=haze(col,vW); float rim=smoothstep(500.,5200.,dist); if(rim>0.) col=mix(col,textureLod(tSky,vec3(-V.x,.012,-V.z),2.5).rgb,rim*.72);   // the far edge melts into the air
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
}`;

/** How wide a fan of water the camera can see: the largest angle to either side of where it looks, over every spot on the picture's edge that is not up in the sky. */
function fanOf(cam: THREE.PerspectiveCamera, fx: number, fz: number, p: THREE.Vector3) {
  let most = .3; for (let i = 0; i < 24; i++) {
    const t = (i % 12) / 11 * 2 - 1; p.set(i < 12 ? -1 : 1, t, .5).unproject(cam).sub(cam.position).normalize(); if (p.y > .12) continue;
    most = Math.max(most, Math.abs(Math.atan2(p.z * fx - p.x * fz, p.x * fx + p.z * fz)));
  }
  return Math.min(Math.PI, most * 1.06 + .08);
}

export function makeWater(sea: Sea, world: World): Part & { wakes: WakeMap; uniforms: ReturnType<typeof seaUniforms> } {
  const wm = new WakeMap(), u = seaUniforms(sea, world, wm);
  const own = { ...u, tFoam: wm.foam, tFloor: { value: null as THREE.Texture | null }, tNearF: { value: wm.near.texture }, uNf: { value: wm.nearAt }, tKind: {
    value: kinds(world) }, uLost: { value: lost(sea) }, uO: { value: new THREE.Vector4() }, uFan: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: withShared(own), side: THREE.DoubleSide, vertexShader: COMMON + SEA_GLSL + VERT, fragmentShader: COMMON + SEA_GLSL + FRAG });
  const ready = Promise.all([tex('water/foam.webp', { data: true, aniso: 4 }), tex('water/floor.webp', { data: true, aniso: 4 })]).then(([a, b]) => { wm.foam.value = a;
    own.tFloor.value = b; });

  // The fan: each corner holds how far out it is and where it lies between the two sides (-1 to 1). Rings stand close together where waves still show their shape.
  const rings = [0, .35], P: number[] = [], I: number[] = [], na = 176; while (rings[rings.length - 1] < 8800) { const r = rings[rings.length - 1];
    rings.push(r * (1 + (r < 5 ? .058 : r < 130 ? .030 : .030 + .11 * smooth(130, 900, r)))); }
  for (const r of rings) for (let j = 0; j <= na; j++) P.push(r, j / na * 2 - 1, 0);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 50;
  let patch = -1, fine = -1; const d = new THREE.Vector3(), p = new THREE.Vector3();
  return {
    name: 'water', object: mesh, wakes: wm, uniforms: u, ready,
    // The moving pictures are handed over here, before the first pass. Left to the library they go up in the middle of the main one, which a phone then has to put away and fetch back.
    before(v) { for (const t of [u.tLongA, u.tMidA, u.tLongT, u.tMidT, u.tFineT, u.tPatch]) v.stage.r.initTexture(t.value); wm.draw(v); },
    update(v: View) {
      for (const t of [u.tLongA, u.tMidA, u.tLongT, u.tMidT]) t.value.needsUpdate = true;
      if (patch !== sea.patchStamp) { patch = sea.patchStamp; u.tPatch.value.needsUpdate = true; }
      if (fine !== sea.fineStamp) { fine = sea.fineStamp; u.tFineT.value.needsUpdate = true; }
      v.cam.getWorldDirection(d); const l = Math.hypot(d.x, d.z) || 1; own.uO.value.set(v.cam.position.x, v.cam.position.z, d.x / l, d.z / l);
        own.uFan.value = fanOf(v.cam, d.x / l, d.z / l, p);
      u.uPhase.value.fromArray(sea.phase); u.uSea.value.x = sea.chop; u.uSea.value.y = sea.surge; u.uPc.value.fromArray(sea.centre);
    },
  };
}

// How much slope each step of blur throws away: what distance hides comes back as roughness, so far water is neither a mirror nor a shimmer.
function lost(sea: Sea) {
  const out = new Float32Array(24);
  [sea.tex.longT, sea.tex.midT, sea.tex.fineT].forEach((t, c) => {
    let n = N, a = new Float32Array(n * n), b = new Float32Array(n * n); for (let i = 0; i < n * n; i++) { a[i] = THREE.DataUtils.fromHalfFloat(t[4 * i]);
      b[i] = THREE.DataUtils.fromHalfFloat(t[4 * i + 1]); }
    const power = () => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i] + b[i] * b[i]; return s / a.length; }, all = power();
    for (let l = 0; l < 8; l++) {
      out[c * 8 + l] = Math.max(0, all - power()); if (n === 1) continue;
      const m = n >> 1, p = new Float32Array(m * m), q = new Float32Array(m * m);
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const e = j * 2 * n + i * 2; p[j * m + i] = (a[e] + a[e + 1] + a[e + n] + a[e + n + 1]) / 4;
        q[j * m + i] = (b[e] + b[e + 1] + b[e + n] + b[e + n + 1]) / 4; }
      a = p; b = q; n = m;
    }
  });
  return out;
}
