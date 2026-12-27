// The ground itself: one mesh for the whole map, coloured from the paint grid, with ragged edges between grass, sand, asphalt and paving, and a beach that gets wet.
import * as THREE from 'three';
import { COMMON, withShared } from '../common.ts';
import { rings } from './plan.ts';
import { smoothBeaches } from './sand.ts';
import { lampMap, pics, PICS } from './surface.ts';
import { type World } from '../../core/world.ts';

const FRAG =
  COMMON +
  PICS +
  /* glsl */ `
uniform sampler2D tPaint; varying vec3 vW,vN;
float kindAt(ivec2 c){ return floor(texelFetch(tPaint,clamp(c,ivec2(0),ivec2(1959,1839)),0).r*255.+.5); }
vec4 two(vec2 u,int l){ vec4 a=pic(u,l),b=pic(u.yx*.31+5.,l); return mix(a,b,smoothstep(.3,.7,noise2(u*.17))); } // two sizes of one picture, so it never repeats
// The colour of one kind of ground and, in the alpha, its height. d: metres in from the water's edge.
vec4 ground(float k,vec2 p,float d,float far){
  float big=noise2(p*.045),mid=noise2(p*.23+9.);
  bool quiet=p.x>-1250.&&p.x<700.&&p.y>-1150.&&p.y<570.; // the port and the private islands have no walk along the water
  if(!quiet&&d<4.6&&d>.2&&(k<2.5||k>5.5)){ vec4 t=pic(p,6); return vec4(t.rgb*2.78*mix(vec3(.38,.32,.26),vec3(.33,.31,.285),big)*(.85+.3*mid),t.a); }
  if(k<1.5){ vec4 t=two(p,5); return vec4(t.rgb*2.78*mix(vec3(.34,.3,.23),vec3(.2,.2,.12),smoothstep(.4,.8,mid)),t.a); }
  if(k<2.5){ vec4 t=two(p,3); float path=quiet?0.:(1.-smoothstep(1.,1.15,abs(d-13.-3.*sin(p.x*.03+p.y*.05))));
      vec3 g=mix(vec3(.075,.135,.032),vec3(.145,.17,.055),big*.7+mid*.4)*(.7+.6*t.a); vec4 c=vec4(t.rgb*2.78*g,t.a); vec4 q=pic(p,0);
      return mix(c,vec4(q.rgb*2.78*.4,q.a),path); }
  if(k<3.5){ vec4 t=two(p*1.3,3); return vec4(t.rgb*2.78*mix(vec3(.05,.055,.026),vec3(.1,.085,.05),mid),t.a); }
  if(k<4.5) return vec4(0.);
  if(k<5.5){ vec4 t=two(p,4); return vec4(t.rgb*2.78*vec3(.1,.1,.104)*(.75+.5*big),t.a); }
  vec2 lot=floor(p/62.); float h=hash12(lot); // paved: concrete slabs, or a car park
  if(k<6.5&&h>.6&&d>9.){ vec4 t=two(p,4); vec2 q=mod(p,vec2(2.7,18.));
      float w=max(fwidth(p.x),.02),line=(1.-smoothstep(.05,.05+w,abs(q.x-1.35)))*step(q.y,10.4)*step(.2,q.y)*min(1.,.1/w);
      return vec4(mix(t.rgb*2.78*vec3(.115,.115,.118)*(.75+.5*mid),vec3(.5),line*(.5+.4*big)),t.a); }
  vec4 t=two(p,0); vec2 s=abs(fract(p/4.5+.5)-.5)*4.5;
    float w=max(fwidth(p.x)+fwidth(p.y),.01),j=(1.-smoothstep(.012,.012+w,min(s.x,s.y)))*min(1.,.02/w);
    return vec4(t.rgb*2.78*mix(vec3(.32,.305,.28),vec3(.24,.232,.22),big)*(1.-.6*j)*(.85+.3*mid),t.a-j*.5); }
vec4 sand(vec3 w,float far,out float wet){ // dry and trodden at the top, dark and smooth where the waves reach
  vec2 p=w.xz; float edge=.24+.16*(noise2(p*.09)-.5)+.05*sin(uTime*.6+noise2(p*.05)*9.); wet=smoothstep(edge+.09,edge-.05,w.y);
    float dry=smoothstep(.42,.9,w.y+.3*(noise2(p*.4)-.5));
  vec4 a=pic(p,2),b=pic(p.yx*.27+3.,2); vec4 t=mix(a,b,.45); float s=.35,h=t.a;
  // feet have been here
  if(dry>0.){ vec2 q=p*2.6,c=floor(q),m=vec2(0.); float dm=9.; for(int i=0;i<4;i++){ vec2 o=c+vec2(i&1,i>>1)-step(fract(q),vec2(.5))*vec2(1.);
        vec2 r=(o+.5+.6*(hash22(o)-.5)-q); r=mat2(.8,.6,-.6,.8)*r; r.x*=1.7; dm=min(dm,dot(r,r)); }
      h=mix(h,smoothstep(0.,.32,dm)*.75+t.a*.35,dry*(1.-smoothstep(25.,60.,far))); }
  float weed=smoothstep(.6,.75,noise2(p*vec2(1.7,1.9)))*smoothstep(.1,.0,abs(w.y-.5-.14*(noise2(p*.12)-.5)))*smoothstep(.35,.6,noise2(p*.06));
  vec3 c=mix(vec3(.5,.42,.3),vec3(.58,.5,.375),noise2(p*.05))*t.rgb*2.78*(.8+.35*h); c*=mix(1.,.5,wet); c=mix(c,vec3(.06,.045,.02),weed*.75);
    if(w.y<0.) c*=mix(1.,.72,smoothstep(0.,-.8,w.y)); return vec4(c,mix(h,.4,wet*.8)*s); }
void main(){
  vec3 n=normalize(vN),v=vW-cameraPosition; if(n.y<0.) n=-n; float far=length(v); v/=far; vec2 p=vW.xz; vec4 m=vec4(0.);
    float wet=0.,near=1.-smoothstep(35.,90.,far),sandy=1.-smoothstep(1.17,1.23,vW.y),rise=.03;
  if(sandy<1.){ float d=-(textureLod(tField,(p+MAP)/(2.*MAP),0.).r*255.-128.)*.75;
      vec2 g=(p+MAP)/2.5-.5+(vec2(noise2(p*.9),noise2(p*.9+31.))-.5)*.55+(vec2(noise2(p*4.),noise2(p*4.+31.))-.5)*.14,f=fract(g);
      ivec2 c=ivec2(floor(g));
      vec4 k=vec4(kindAt(c),kindAt(c+ivec2(1,0)),kindAt(c+ivec2(0,1)),kindAt(c+ivec2(1,1))),w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
    k=mix(k,vec4(6.),vec4(lessThan(k,vec4(.5)))); float b0=-1.,b1=-1.,k0=6.,k1=6.; for(int i=0;i<4;i++){
        float s=dot(w,vec4(equal(k,vec4(k[i])))); if(s>b0){ if(k0!=k[i]){ b1=b0; k1=k0; } b0=s; k0=k[i]; } else if(s>b1&&k[i]!=k0){ b1=s; k1=k[i]; }
        }
    float q; vec4 A=k0>3.5&&k0<4.5?sand(vec3(p.x,1.25,p.y).xyz,far,q):ground(k0,p,d,far); if(b1>.12){
        vec4 B=k1>3.5&&k1<4.5?sand(vec3(p.x,1.25,p.y),far,q):ground(k1,p,d,far); A=mix(A,B,smoothstep(.12,-.12,(b0-b1)+(A.a-B.a)*.25)*.98); } m=A; }
  if(sandy>0.) m=mix(m,sand(vW,far,wet),sandy); wet*=sandy;
  near*=1.-smoothstep(.05,.17,length(fwidth(p))); // no bumps where one pixel is wider than a foot mark
  n=normalize(mix(n,tilt(n,vW,dFdx(m.a)*mix(.035,.11,sandy),dFdy(m.a)*mix(.035,.11,sandy)),near)); float sun=max(dot(n,uSun),0.);
    if(sun>0.) sun*=sunPast(vW,n)*sunNear(vW,n);
  vec3 c=m.rgb*(skyDiffuse(n)+uSunCol*sun+lamps(vW,n));
  if(wet>.02){ vec3 u=normalize(mix(n,vec3(0.,1.,0.),.6)); float f=(.025+.6*pow(1.-clamp(dot(u,-v),0.,1.),5.))*wet; vec3 r=reflect(v,u);
      r.y=abs(r.y); c=c*(1.-f)+f*textureLod(tEnv,r,1.5).rgb+uSunCol*sun*f*pow(max(dot(r,uSun),0.),220.)*8.; }
  gl_FragColor=vec4(haze(c,vW),1.); }`;

export function makeGround(world: World) {
  const g = new THREE.BufferGeometry();
  const land = smoothBeaches(world, rings(world));
  g.setAttribute('position', new THREE.BufferAttribute(land.pos, 3));
  g.setIndex(new THREE.BufferAttribute(land.index, 1));
  g.computeVertexNormals();
  const t = new THREE.DataTexture(world.paint as Uint8Array<ArrayBuffer>, world.w, world.h, THREE.RedFormat);
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  const m = new THREE.ShaderMaterial({
    uniforms: withShared({ tPaint: { value: t }, tPics: pics, tLamp: lampMap }),
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW,vN; void main(){ vW=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: FRAG,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return mesh;
}
