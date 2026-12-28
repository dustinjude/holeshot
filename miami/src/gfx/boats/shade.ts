// One material for everything afloat. Each corner says what it is made of, and the shader draws the rest from where it is on the boat: bottom paint and boot stripe, planks, panes, rows of
// cabins, rust, the ribs of a container. There are no pictures to load. Every pattern is averaged over the width of a pixel, so it goes quiet with distance instead of shimmering.
import * as THREE from 'three';
import { COMMON, withShared } from '../common.ts';

/** Paints for hulls and for what goes with them: name them by number in boats.ts. */
export const PAINTS = [0xf4f3ee, 0x1c3058, 0x8fc1cf, 0x2a333a, 0x0f4a52, 0xb9242a, 0xd9c9a0, 0x6d8b9c, 0x2f6b4a, 0xe27a2b, 0x1f6fb0, 0x8a2433, 0x35465a, 0x4a5a3a, 0xc8d3d6, 0x7a3b2a, 0xe8160f, 0xffc60a, 0xff5c0a, 0xf4f3ee,
  0x8b9291, 0x33413f, 0xf4f3ee, 0xf4f3ee];

const VERT = /* glsl */`
#include <common>
#include <batching_pars_vertex>
attribute vec4 aN,aC; uniform vec3 uPaint[24];
varying vec3 vW,vO,vN,vM; varying float vAo; flat varying vec3 vHull,vTrim; flat varying vec4 vB; flat varying float vMat,vTint; varying vec3 vC;
void main(){
  float id=getIndirectIndex(gl_DrawID); mat4 m=getBatchingMatrix(id); vec4 k=getBatchingColor(id);
  vO=position; vM=aN.xyz; vAo=aN.w; vC=pow(aC.rgb/255.,vec3(2.2)); vTint=floor(aC.a/32.); vMat=aC.a-32.*vTint;
  float t=floor(k.x/32.); vHull=uPaint[int(k.x-32.*t)]; vTrim=uPaint[int(t)]; vB=k;
  mat3 r=mat3(m); vN=normalize(r*aN.xyz); vec4 w=m*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

const FRAG = /* glsl */`
${COMMON}
varying vec3 vW,vO,vN,vM; varying float vAo; flat varying vec3 vHull,vTrim; flat varying vec4 vB; flat varying float vMat,vTint; varying vec3 vC;
// How much of a pixel is covered by a stripe w wide that comes back every 1, at x.
float bars(float x,float w,float f){ f=max(f,1e-4); float a=x-f*.5,b=x+f*.5; return clamp((floor(b)*w+min(fract(b),w)-floor(a)*w-min(fract(a),w))/f,0.,1.); }
// The sea and the sky in a direction, for things that shine. Below the horizon there is water: its own colour, and the sky again in the ripples.
vec3 around(vec3 r,float rough,vec3 w){
  float l=rough*7.; vec3 up=vec3(r.x,abs(r.y)+.02,r.z), e=textureLod(tEnv,up,l).rgb;
  if(r.y>=0.) return e;
  float f=.04+.96*pow(1.-min(1.,-r.y),5.); vec3 sea=uSh[0]*vec3(.10,.24,.26)*1.6; return mix(sea,e,min(1.,f+.06)); }
void main(){
  int m=int(vMat+.5),t=int(vTint+.5); float seed=vB.y, len=vB.z;
  // What boats.ts has to say about this boat is packed into one number: how far it has faded in, and then, bit by bit: after somebody, no lights at all, waiting, and how many of its lights are on (0 to 15).
  float code=floor(vB.w*.5+.01), fade=vB.w-2.*code, law=mod(code,2.), power=1.-mod(floor(code*.5+.01),2.), waits=mod(floor(code*.25+.01),2.), full=floor(code*.125+.01)/15., uN=uNight*power;
  vec3 v=normalize(vW-cameraPosition); float dist=length(vW-cameraPosition);
  if(fade<.99&&hash12(gl_FragCoord.xy)>fade) discard;
  vec3 n=normalize(vN),mn=normalize(vM); if(dot(n,v)>0.){ n=-n; mn=-mn; }
  vec3 a=vC,emit=vec3(0.); float rough=.35,f0=.04,metal=0.,ao=vAo,alpha=1.,through=0.;
  if(t==1&&m!=${14}&&m!=${11}&&m!=${13}) a*=vHull/.88; else if(t==2&&m!=${14}) a*=vTrim/.88;
  vec2 q=abs(mn.x)>abs(mn.z)?vO.zy:vO.xy; if(abs(mn.y)>.7) q=vO.xz; vec2 fw=fwidth(q); float far=max(fw.x,fw.y);
  float lit=step(.25,fract(seed*7.31)), h=vO.y;
  if(m==0){ rough=.22; a*=.9; }                                                               // gelcoat
  else if(m==1||(m==12&&t==1)){                                                        // hull: paint above, bottom paint and a stripe at the waterline
    rough=.10; float big=clamp(len/11.,.8,8.), e=fwidth(h)*.75+.002, line=.075*big, boot=.17*big;
    if(m==12){ float s=noise2(vec2(q.x*2.1,q.y*.16))*noise2(vec2(q.x*.7+3.,q.y*.5)), p=noise2(q*.9)*.6+noise2(q*4.)*.4; a=mix(a,vec3(.20,.066,.022),smoothstep(.22,.55,s+.22*p*(1.3-h*.25))); a*=.8+.4*p; rough=.55; }
    vec3 boot3=mix(vTrim,vec3(.012,.016,.022),t==1&&dot(vTrim,vec3(1.))>1.5?1.:0.);
    if(m==1&&len<60.) a=mix(a,boot3,smoothstep(line-e,line+e,h)*(1.-smoothstep(boot-e,boot+e,h)));
    vec3 foul=fract(seed*5.7)<.5?vec3(.035,.045,.07):vec3(.16,.030,.022); a=mix(foul*(.7+.5*noise2(q*2.3)),a,smoothstep(line-e,line+e,h));
    float wet=1.-smoothstep(.10,.34,h-.10*noise2(vec2(q.x*1.7,uTime*.5))*min(big,2.)-.05*big); a*=1.-.42*wet; rough=mix(rough,.05,wet);
    if(len>200.){ float p=bars(q.x/9.,.012,fw.x/9.)+bars(h/2.6,.02,fw.y/2.6); a*=1.-.10*min(1.,p); rough=.3; a=mix(a,a*vec3(.80,.68,.55),smoothstep(.55,.95,noise2(vec2(q.x*.6,h*.05)))*.35); } }
  else if(m==2){                                                                       // dark glass, with a lit cabin behind it at night
    rough=.03; f0=.085; vec2 c=floor(q/vec2(1.9,2.6)); float r=hash12(c+seed*91.); a=mix(a,a*2.4+vec3(.004,.007,.008),.35+.4*r);
    emit=vec3(1.,.62,.30)*uNight*lit*(.35+.9*r)*(len>30.?.5:.45)*(.55+.45*smoothstep(.1,.9,fract(q.y/2.6)))*step(.25,r); }
  else if(m==3){ rough=.02; f0=.06; alpha=.26; a*=.3; }                                // clear screens
  else if(m==4){ metal=1.; rough=.20; }                                                // rails
  else if(m==5&&t==1){ rough=.34; through=.35; emit=vHull*uNight*.55*(.6+.4*smoothstep(-.2,1.2,h)); }   // race buoys: blown up, so the sun comes through them, and lit from inside at night
  else if(m==5||m==15){ rough=.50; }                                                   // upholstery, rubber boats
  if(m==15){ a=vec3(.004); emit=vC*(.45+1.3*uNight)*(.4+.6*step(.35,hash12(floor(q*28.)))); rough=.1; }
  else if(m==6){                                                                       // teak, laid along the boat
    float w=.055, id=floor(vO.z/w), k=hash12(vec2(id,floor(vO.x/2.2+hash12(vec2(id,7.))*3.))); a=vec3(.36,.215,.115)*(.86+.3*k)*(.93+.14*noise2(vec2(vO.x*9.,vO.z*90.))*step(far,.01)); a=mix(a,vec3(.030,.026,.022),bars(vO.z/w,.10,fwidth(vO.z)/w)); rough=.6; }
  else if(m==7){ rough=.55; }                                                          // rubber
  else if(m==10){ rough=.75; }                                                         // skin and clothes
  else if(m==8){ rough=.7; a*=.94+.10*hash12(floor(q*140.))*step(far,.008); }          // painted decks
  else if(m==9){ rough=.85; if(t==0&&h>3.){ through=.5; a*=1.-.10*bars(h/1.15,.03,fwidth(h)/1.15); } }   // cloth; sails let the sun through and have seams
  else if(m==11){                                                                      // lamps
    if(t==1){ float s=step(.5,fract(uTime*2.2+(vO.z>0.?.5:0.))),b=step(.4,fract(uTime*13.)); emit=vC*vC*(.05+law*(.25+s*b*(6.+34.*uNight))); a=vec3(.02,.05,.2); }
    else { emit=vC*vC*(.10+uNight*(len>100.?16.:22.)); a=vC*.6; } }
  else if(m==12){ float s=noise2(vec2(q.x*3.,q.y*.5))*.6+noise2(q*5.)*.4; if(t!=1) a=mix(a,vec3(.19,.066,.024),smoothstep(.50,.78,s)*.75); a*=.82+.3*s; rough=.65; }
  else if(m==13){                                                                      // containers: ribs, corner posts, doors at the ends
    float g=bars(vO.y/2.6+(t==1?0.:.0),.03,fw.y/2.6); if(abs(mn.y)<.5){ float c=sin(q.x*6.2832/.28); float k=1.-smoothstep(.05,.14,fw.x); vec3 along=normalize(cross(vec3(0.,1.,0.),n)); n=normalize(n+along*c*.42*k); } vec3 p=vC;
    if(t==1){ float r=hash12(floor(vec2(vO.y/2.6,floor(vO.x/13.8)))+floor(q.x/12.2)); p=mix(p,r<.3?vec3(.02,.08,.20):r<.55?vec3(.24,.03,.02):r<.75?vec3(.03,.12,.05):vec3(.45,.42,.36),step(.2,r)); } a=p*(.8+.25*noise2(q*.8)); a*=1.-.5*g; rough=.55; }
  else if(m==14){                                                                      // rows of cabins
    float pitch=t==2?3.1:t==5?2.4:t==6?2.75:3.1, floorH=t==2?3.1:2.95, y0=t==2?6.6:t==6?.6:21.; vec2 c=vec2(q.x/pitch,(h-y0)/floorH), cf=fwidth(c); vec2 id=floor(c),u=fract(c); vec3 wall=vC*(t==4||t==6?vec3(1.):vec3(1.)); float r=hash12(id+seed*37.),r2=hash12(id.yx+seed*11.);
    float on=step(r,t==1||t==3?.46:.36)*uNight; vec3 lamp=mix(vec3(1.,.55,.24),vec3(1.,.74,.48),r2)*(.5+1.1*r2); vec3 dark=vec3(.012,.018,.024)+vec3(.10,.095,.085)*step(.62,r2)*.8; float win;
    if(t==1) win=bars(c.x+.40,.80,cf.x)*bars(c.y-.06,.74,cf.y);                        // the wall behind a balcony: a wide glass door, a curtain in some
    else if(t==2) win=bars(c.x+.3,.38,cf.x)*bars(c.y-.34,.34,cf.y)*step(0.,c.y);       // sea-view windows in the hull
    else if(t==3) win=bars(c.x-.04,.92,cf.x)*bars(c.y-.02,.60,cf.y);                   // balconies too far off to be built: the bright edge of the floor, the deep shade above it
    else if(t==4) win=bars(c.x+.1,.78,cf.x)*bars(c.y-.40,.42,cf.y);
    else if(t==6) win=bars(c.x+.25,.42,cf.x)*bars(c.y-.35,.36,cf.y);
    else win=0.;
    if(t==5){ alpha=mix(.38,1.,bars(c.x,.05,cf.x)); a=mix(vC*.5,vec3(.8),bars(c.x,.05,cf.x)); rough=.05; }
    else { if(t==3){ float rail=bars(c.y-.02,.36,cf.y); dark=mix(dark*1.6,vec3(.10,.15,.165),rail*.75); } a=mix(wall,dark,win); f0=mix(.04,.055,win); rough=mix(.4,.08,win); if(t==3) rough=.3; emit=lamp*on*win*(t==3?.36:t==4?.30:.42)*(t==1?.5+.5*step(.3,u.x):1.)*(.75+.5*noise2(c*vec2(3.,2.))); if(t==1) emit+=vec3(1.,.7,.42)*.10*uNight; } }
  else if(m==16){ vec2 p=vO.xz*1.1; float w=noise2(p*2.+uTime)*noise2(p*2.3-uTime*.8+4.); a=vC; rough=.04; emit=vC*uNight*(.9+1.5*w); }
  else if(m==17){ rough=.03; f0=.05; alpha=len>100.?.40:.26; a*=.5; }                  // glass in rails

  // Light: the sun with a real highlight, the sky, and what the surface mirrors.
  float nl=dot(n,uSun), sun=nl>0.||through>0.?sunPast(vW,n):0.; if(sun>0.&&dist<130.) sun*=sunNear(vW,n);
  float nv=clamp(dot(n,-v),.02,1.), ao2=mix(ao,1.,.15); vec3 F=vec3(f0); if(metal>.5){ F=a*.78; a=vec3(0.); }
  // What the sky gives in the shade has bounced about between white decks and houses, so it is a good deal less blue than the open sky.
  vec3 amb=skyDiffuse(n)*ao2; amb=mix(amb,vec3(dot(amb,vec3(.3,.5,.2)))*vec3(1.05,1.,.94),n.y>.5?.55:.3);
  vec3 c=a*(uSunCol*max(nl,0.)*sun*mix(1.,ao,.25)+amb); if(through>0.) c+=a*uSunCol*max(-nl,0.)*sun*through;
  // The sun thrown up by the ripples onto whatever stands over the water: thin wavering threads, strongest at the waterline.
  if(m<=1&&dist<60.&&h<1.6&&n.y<.4&&uNight<.5){ vec2 p=vec2(q.x*1.5,h*9.); float e=noise2(p+uTime*vec2(.9,1.6))-noise2(p*1.3-uTime*vec2(1.1,.7)+7.),k=max(0.,1.-abs(e)*3.4);
    c+=a*uSunCol*uSun.y*k*k*noise2(vec2(q.x*.9-uTime*.4,h*1.6+3.))*.22*smoothstep(1.4,.05,h)*smoothstep(60.,25.,dist); }
  vec3 R=reflect(v,n); float fr=pow(1.-nv,5.)*(1.-.75*rough); vec3 Fs=F+(max(vec3(1.-rough),F)-F)*fr; float occ=mix(smoothstep(.0,.55,ao),1.,.1);
  // Thin bright bars mirror a bit of everything, so they are less blue than the sky.
  vec3 mir=around(R,rough*(metal>.5?.8:1.),vW); if(metal>.5) mir=mix(vec3(dot(mir,vec3(.3,.5,.2))),mir,.35)*1.15+uSunCol*sun*max(nl,0.)*.10; c=c*(1.-(metal>.5?0.:Fs.x))+mir*Fs*occ*(metal>.5?1.:mix(1.,.2,rough*rough*1.6));
  if(nl>0.){ vec3 H=normalize(uSun-v); float nh=max(dot(n,H),0.),al=max(rough*rough,.004)+far*.02; float d=nh*nh*(al*al-1.)+1.,D=al*al/(3.1416*d*d); float g=al*.5; float V=.25/((nv*(1.-g)+g)*(nl*(1.-g)+g)); vec3 fh=F+(1.-F)*pow(1.-clamp(dot(H,-v),0.,1.),5.); c+=uSunCol*nl*sun*min(D*V,60.)*3.1416*.32*fh; }
  if(alpha<.99){ alpha=min(1.,alpha+Fs.x); c=c/max(alpha,.2)*.85; }
  c+=emit; gl_FragColor=vec4(haze(c,vW),alpha); }`;

export function boatMaterial() {
  const m = new THREE.ShaderMaterial({ uniforms: withShared({ uPaint: { value: PAINTS.map(h => new THREE.Color().setHex(h, THREE.SRGBColorSpace).convertSRGBToLinear()) } }), vertexShader: VERT, fragmentShader: FRAG, side: THREE.FrontSide }); m.alphaToCoverage = true; return m;
}
/** What draws the shadows: clear screens and glass rails cast none. */
export function shadeMaterial() {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC; varying float vMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=mod(aC.a,32.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMat;').replace('#include <map_fragment>', 'if(abs(vMat-3.)<.4||abs(vMat-17.)<.4) discard;'); };
  return m;
}

/** Lamps seen from afar: a point that never gets smaller than a pixel or two, brighter the nearer. */
export function glowMaterial() {
  return new THREE.ShaderMaterial({ uniforms: withShared({ uPx: { value: 1000 } }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 aC; uniform float uPx; varying vec3 vC; varying float vS; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float d=max(-p.z,1.),s=aC.a*uPx/d; vS=max(s,3.); vC=aC.rgb*min(1.,s*s/9.+.10)*exp(-d/2600.); gl_PointSize=min(vS,90.); p.z+=.6; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 vC; varying float vS; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; float g=exp(-r*22.)*3.+exp(-r*4.)*.16*(1.-r); gl_FragColor=vec4(vC*g,1.); }' });
}
