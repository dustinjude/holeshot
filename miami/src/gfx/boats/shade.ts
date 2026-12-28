// One material for everything afloat. Each corner says what it is made of, and the shader draws the rest from where it is on the boat: bottom paint and boot stripe, planks, panes, rows of
// cabins, rust, the ribs of a container. There are no pictures to load. Every pattern is averaged over the width of a pixel, so it goes quiet with distance instead of shimmering.
import * as THREE from 'three';
import { COMMON, withShared } from '../common.ts';
import { lettering } from './type.ts';

/** Paints for hulls and for what goes with them: name them by number in boats.ts. */
export const PAINTS = [0xf4f3ee, 0x1c3058, 0x8fc1cf, 0x2a333a, 0x0f4a52, 0xb9242a, 0xd9c9a0, 0x6d8b9c, 0x2f6b4a, 0xe27a2b, 0x1f6fb0, 0x8a2433, 0x35465a, 0x4a5a3a, 0xc8d3d6, 0x7a3b2a, 0xe8160f, 0xffc60a, 0xff5c0a, 0xf4f3ee,
  0xa4aba9, 0x33413f, 0x1b9aa6, 0xf4f3ee];

const VERT = /* glsl */`
#include <common>
#include <batching_pars_vertex>
attribute vec4 aN,aC; uniform vec3 uPaint[24]; uniform float uTime;
varying vec3 vW,vO; centroid varying vec3 vN,vM; varying float vAo; flat varying vec3 vHull,vTrim; flat varying vec4 vB; flat varying float vMat,vTint; varying vec3 vC;
void main(){
  float id=getIndirectIndex(gl_DrawID); mat4 m=getBatchingMatrix(id); vec4 k=getBatchingColor(id);
  vO=position; vM=aN.xyz; vAo=aN.w; vTint=floor(aC.a/32.); vMat=aC.a-32.*vTint;
  vC=vMat>17.5?aC.rgb/255.:pow(aC.rgb/255.,vec3(2.2));          // lettering: not a colour but the spot of the text, and which text it is
  vec3 at=position;
  // People at the rail of a ship (tools/boats/people.py), when there is something to cheer: arms up and a small jump, each in a time of his own.
  // They stand in squares of 1.2 m on storeys of 2.95 m, so the place on the ship says who is who; and shoulders, elbows and hands are told apart by their height.
  if(vMat==10.&&k.w>96.&&position.y>13.){
    float storey=(position.y-14.6)/2.95, who=fract(sin(floor(position.x/1.2)*12.9898+floor(storey)*78.233)*43758.5453), beat=uTime*(4.2+who*1.8)+who*6.2832, up=fract(storey)*2.95-.1;
    at.y+=.2*pow(abs(sin(beat)),1.5);
    if(vTint==5.&&who>.15){ float out1=sign(position.z), side=sign(fract(position.x/1.2)-.5);
      if(up<1.09) at+=vec3(side*(.10+.14*sin(beat*.5)),1.02,-.28*out1); else if(up<1.30) at+=vec3(side*.09,.50,-.12*out1); } }
  float t=floor(k.x/32.); vHull=uPaint[int(k.x-32.*t)]; vTrim=uPaint[int(t)]; vB=k;
  mat3 r=mat3(m); vN=normalize(r*aN.xyz); vec4 w=m*vec4(at,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

const FRAG = /* glsl */`
${COMMON}
varying vec3 vW,vO; centroid varying vec3 vN,vM; varying float vAo; flat varying vec3 vHull,vTrim; flat varying vec4 vB; flat varying float vMat,vTint; varying vec3 vC;
// How much of a pixel is covered by a stripe w wide that comes back every 1, at x.
float bars(float x,float w,float f){ f=max(f,1e-4); float a=x-f*.5,b=x+f*.5; return clamp((floor(b)*w+min(fract(b),w)-floor(a)*w-min(fract(a),w))/f,0.,1.); }
// Lettering (type.ts): p is the spot of the text, from its lower left corner. Text 0 is the number on the bow, "FL 2318 QO", which goes by the boat; text 1 is the word on the patrol boats.
uniform sampler2D tType;
float letters(vec2 p,int text,float seed){
  if(text==1) return texture2D(tType,vec2(p.x,(1.+2.*p.y)/3.)).r;
  float x=p.x*10., c=floor(x), n=floor(fract(seed*51.7)*9000.)+1000.;
  if(c==2.||c==7.) return 0.;
  float sign1=c<2.?10.+c:c>7.?c+4.:mod(floor(n/pow(10.,6.-c)+.001),10.);
  return textureGrad(tType,vec2((sign1+x-c)/16.,p.y/3.),dFdx(vec2(x/16.,p.y/3.)),dFdy(vec2(x/16.,p.y/3.))).r; }
// The sea and the sky in a direction, for things that shine. Below the horizon there is water: its own colour, and the sky again in the ripples.
vec3 around(vec3 r,float rough,vec3 w){
  float l=rough*7.; vec3 up=vec3(r.x,abs(r.y)+.02,r.z), e=textureLod(tEnv,up,l).rgb;
  if(r.y>=0.) return e;
  float f=.04+.96*pow(1.-min(1.,-r.y),5.); vec3 sea=uSh[0]*vec3(.10,.24,.26)*1.6; return mix(sea,e,min(1.,f+.06)); }
// A lamp that turns, as seen in the direction d: gfx/boats.ts has the same line.
float turning(float turns,float seed,vec2 d){ float a=(uTime*turns+seed)*6.2832; return pow(max(0.,dot(vec2(cos(a),sin(a)),d)),6.); }
// Two quick flashes on one side, then two on the other.
float flashing(float right){ float p=fract(uTime*1.5+.5*right); return max(step(p,.1),step(.18,p)*step(p,.28)); }
// The cabins of a ship: which one a spot belongs to, whether somebody has a light on in there, and what kind of light.
const vec2 CABIN=vec2(3.1,2.95);
vec3 cabin(vec2 id,float seed,float share){
  float r=hash12(id+seed*37.),q=hash12(id.yx+seed*11.);
  vec3 lamp=mix(vec3(1.,.47,.17),vec3(1.,.72,.44),q)*(.35+1.35*q*q);
  if(q>.94) lamp=vec3(.42,.60,1.)*(.35+.3*noise2(vec2(uTime*3.,id.x*7.)));              // the television is on
  return lamp*step(r,share); }
// Somebody standing in front of a light: 1 inside the outline. p is in metres, from between the feet.
float man(vec2 p){
  float x=abs(p.x), body=step(p.y,1.46)*step(.86,p.y)*step(x,mix(.13,.21,smoothstep(.86,1.36,p.y))), legs=step(0.,p.y)*step(p.y,.9)*step(abs(x-.085),.065);
  return max(max(body,legs),step(length(vec2(x,(p.y-1.66)*.85)),.105)); }
// One window, w by h metres with round corners, u metres from its middle: how much of the pixel it covers.
float pane(vec2 u,vec2 size,float r,float f){ vec2 d=abs(u)-size*.5+r; return 1.-smoothstep(-f*.6,f*.6,length(max(d,0.))+min(max(d.x,d.y),0.)-r); }
// The two shafts of glass in the side of a cruise ship: is this one of them, and what is to be seen in it: floor above floor, small lamps under each, people at the glass, and lifts going up and down.
bool shaft(float u){ return (u>-.21&&u<-.165)||(u>.095&&u<.13); }
vec3 shaftLight(float x,float h,float len,float top){
  bool aft=x<0.; float storey=(h-21.)/2.95, v=fract(storey), id=floor(storey), wide=len*(aft?.045:.035), q=(x-len*(aft?-.21:.095))/wide*4., f=fwidth(x), near=1.-smoothstep(.25,.7,f);
  vec3 l=vec3(1.,.64,.33)*(.30+.75*v*v)*(.8+.4*hash12(vec2(id,aft?1.:2.)));
  l+=vec3(1.,.84,.60)*1.7*bars(x/1.07,.22,f/1.07)*bars(storey+.16,.07,fwidth(storey));
  float r=hash12(vec2(floor(x/1.3),id*3.+7.));
  if(r>.70) l*=1.-.85*near*man(vec2((fract(x/1.3)-.5)*1.3+(r-.85)*2.4,(v*2.95-.32)*(.92+.5*(r-.7))));
  l*=1.-.86*bars(storey,.11,fwidth(storey));
  float lane=floor(q); if(lane==1.||lane==2.){                                            // the cage of a lift, brighter than what is round it
    float go=smoothstep(.10,.90,abs(fract(uTime*.045+lane*.37+(aft?.0:.21))*2.-1.)); vec2 c=vec2((fract(q)-.5)*wide*.25,h-21.-go*(top-24.6));
    if(abs(c.x)<1.05&&c.y>0.&&c.y<2.6){ l=vec3(1.,.70,.40)*(.9+.35*c.y)*step(abs(c.x),.98)*step(.10,c.y); l*=1.-.85*near*max(man(vec2(c.x-.42,c.y-.12)),max(man(vec2(c.x+.12,(c.y-.12)*1.08)),man(vec2(c.x+.60,c.y-.12)))); } }
  return l; }
void main(){
  int m=int(vMat+.5),t=int(vTint+.5); float seed=vB.y, len=vB.z;
  // What boats.ts has to say about this boat is packed into one number: how far it has faded in, and then, bit by bit: after somebody, no lights at all, waiting,
  // and how many of its lights are on (0 to 15, 12 being all of them).
  float code=floor(vB.w*.5+.01), fade=vB.w-2.*code, law=mod(code,2.), power=1.-mod(floor(code*.5+.01),2.), waits=mod(floor(code*.25+.01),2.), full=floor(code*.125+.01)/12.;
  float night=max(uNight,.5*min(full,1.))*power;
  vec3 v=normalize(vW-cameraPosition); float dist=length(vW-cameraPosition);
  if(fade<.99&&hash12(gl_FragCoord.xy)>fade) discard;
  vec3 n=normalize(vN),mn=normalize(vM); if(dot(n,v)>0.){ n=-n; mn=-mn; }
  vec3 a=vC,emit=vec3(0.); float rough=.35,f0=.04,metal=0.,ao=vAo,alpha=1.,through=0.,ink=1.;
  if((t==1||t==4&&m==1)&&m!=${14}&&m!=${11}&&m!=${13}) a*=vHull/.88; else if(t==2&&m!=${14}) a*=vTrim/.88;
  vec2 q=abs(mn.x)>abs(mn.z)?vO.zy:vO.xy; if(abs(mn.y)>.7) q=vO.xz; vec2 fw=fwidth(q); float far=max(fw.x,fw.y);
  float lit=max(step(.25,fract(seed*7.31)),full), h=vO.y;
  // The two cruise ships, in the measures of tools/boats/ships.py: where the top deck is, and how far out their sides are.
  bool cruise=len>250.; float top=len>300.?53.45:47.55, side0=len>300.?20.5:18.;
  vec3 WARM=vec3(1.,.60,.27);
  if(m==18){                                                                           // letters: the paint round them is left out
    ink=letters(vC.xy,int(vC.z*255.+.5),seed); ink=clamp((ink-.5)/max(fwidth(ink),.02)+.5,0.,1.); if(ink<.02) discard;
    a=t==1?vec3(.80):t==2?vTrim:vec3(.012,.022,.050); rough=.25; }
  else if(m==0){ rough=.22; a*=.9; }                                                          // gelcoat
  else if(m==1||(m==12&&t==1)){                                                        // hull: paint above, bottom paint and a stripe at the waterline
    rough=.10; float big=clamp(len/11.,.8,8.), e=fwidth(h)*.75+.002, line=.075*big, boot=.17*big;
    if(m==12){ float s=noise2(vec2(q.x*2.1,q.y*.16))*noise2(vec2(q.x*.7+3.,q.y*.5)), p=noise2(q*.9)*.6+noise2(q*4.)*.4; a=mix(a,vec3(.20,.066,.022),smoothstep(.22,.55,s+.22*p*(1.3-h*.25))); a*=.8+.4*p; rough=.55; }
    vec3 boot3=mix(vTrim,vec3(.012,.016,.022),t==1&&dot(vTrim,vec3(1.))>1.5?1.:0.);
    if(m==1&&len<60.) a=mix(a,boot3,smoothstep(line-e,line+e,h)*(1.-smoothstep(boot-e,boot+e,h)));
    vec3 foul=fract(seed*5.7)<.5?vec3(.035,.045,.07):vec3(.16,.030,.022); a=mix(foul*(.7+.5*noise2(q*2.3)),a,smoothstep(line-e,line+e,h));
    if(t==4){                                                                          // paint that has seen some years: dull, with streaks below the rail
      float y=noise2(vec2(q.x*7.,h*.7))*.6+noise2(vec2(q.x*2.3+5.,h*.4))*.4; rough=.42; a*=.84+.26*noise2(q*vec2(.9,1.6)); a=mix(a,a*vec3(.62,.54,.45),smoothstep(.52,.86,y)*smoothstep(.1,.9,h)*.7); }
    float wet=1.-smoothstep(.10,.34,h-.10*noise2(vec2(q.x*1.7,uTime*.5))*min(big,2.)-.05*big); a*=1.-.42*wet; rough=mix(rough,.05,wet);
    if(len>200.){ float p=bars(q.x/9.,.012,fw.x/9.)+bars(h/2.6,.02,fw.y/2.6); a*=1.-.10*min(1.,p); rough=.3; a=mix(a,a*vec3(.80,.68,.55),smoothstep(.55,.95,noise2(vec2(q.x*.6,h*.05)))*.35); }
    if(cruise&&m==1){
      // A sweep of colour that rises to the bow, with a thin line over it.
      float s=clamp((vO.x-len*.02)/(len*.46),0.,1.), y=h-(1.9+12.6*pow(s,1.7)), grow=smoothstep(0.,.22,s), w=.2*grow+2.9*s*s*(1.35-s), e1=fwidth(y)*.7+.01, thin=(.10+.16*s)*grow;
      a=mix(a,vTrim,step(.001,s)*smoothstep(w+e1,w-e1,abs(y))); a=mix(a,vec3(.86,.44,.20),step(.02,s)*smoothstep(thin+e1,thin-e1,abs(y-w-.45*grow-.5*s)));
      // Two rows of windows; at the stern, the openings of the deck where her ropes are.
      vec2 c=vec2(vO.x/CABIN.x,(h-6.6)/3.1), u=(fract(c)-vec2(.5,.52))*3.1; float f=max(fwidth(vO.x),fwidth(h)), win=0.; vec3 in1=vec3(0.);
      if(vO.x<-len*.5+.2){
        vec2 z=vec2((fract(vO.z/7.2+.5)-.5)*7.2,h-9.7); f=max(fwidth(vO.z),fwidth(h)); win=pane(z,vec2(5.4,2.7),.5,f)*step(abs(vO.z),14.4);
        in1=WARM*(.05+.55*exp(-pow((h-11.)*1.2,2.))*(.35+exp(-pow((fract(z.x/1.8)-.5)*4.,2.))));
        in1*=1.-.85*max(step(abs(z.y+.45),.035),max(step(abs(z.y+.85),.035),step(length(vec2(abs(z.x)-1.5,(z.y+1.3)*.8)),.42)));      // rails, and what the ropes are made fast to
      } else if(h>6.6&&h<12.8&&vO.x>-len*.47&&vO.x<len*.37&&abs(mn.x)<.7){
        win=pane(u,vec2(1.12,1.12),.22,f); in1=cabin(floor(c),seed,.80)*(.45+.55*smoothstep(-.6,.5,u.y))*(hash12(floor(c)*3.1)<.4?mix(1.,.45,step(0.,u.x)):1.);
        a*=1.-.35*(pane(u,vec2(1.34,1.34),.3,f)-win); }
      a=mix(a,vec3(.010,.014,.020),win); rough=mix(rough,.08,win);
      // Lamps under the rim of the open gallery wash down her side.
      float d=max(0.,14.9-h), x=abs(fract((vO.x+128.)/10.6+.5)-.5)*10.6;
      emit=in1*win*night+(1.-win)*a*vec3(1.,.66,.36)*night*1.25*exp(-d*.15)*(.30+.9*exp(-x*x/(1.6+d*1.5)))*smoothstep(len*.36,len*.29,vO.x)*smoothstep(-len*.5,-len*.47,vO.x); } }
  else if(m==2){                                                                       // dark glass, with a lit cabin behind it at night
    rough=.03; f0=.085; vec2 c=floor(q/vec2(1.9,2.6)); float r=hash12(c+seed*91.);
    if(len<30.){                                                                       // one long cabin, a lamp every two metres under its ceiling; the small boats have no lights in there
      float x=(fract(q.x/2.1+seed)-.5)*2.1; a*=1.-bars(q.x/1.05,.012,fwidth(q.x)/1.05); emit=len<12.?vec3(0.):vec3(1.,.60,.28)*night*lit*(.20+.32*exp(-x*x*1.8))*(1.-bars(q.x/1.05,.014,fwidth(q.x)/1.05));
    } else {
      a=mix(a,a*2.4+vec3(.004,.007,.008),.35+.4*r);
      emit=vec3(1.,.62,.30)*night*lit*(.35+.9*r)*.5*(.55+.45*smoothstep(.1,.9,fract(q.y/2.6)))*max(step(.25,r),step(.01,full)); }
    if(cruise&&h>20.6&&h<top){
      if(vO.x>len*.25) emit=vec3(.10,.22,.16)*night*(.15+.25*step(.7,r));                                 // on the bridge they keep it dark, to see out
      else if(shaft(vO.x/len)){ emit=shaftLight(vO.x,h,len,top)*night*.8; a=vec3(.02,.025,.03); } } }
  else if(m==3){ rough=.02; f0=.06; alpha=t==3?.44:.26; a*=.3; }                       // clear screens, and the tinted windows of a cabin one can see into
  else if(m==4){ metal=1.; rough=mix(.24,.5,smoothstep(3.,18.,dist)); }               // rails: thin bars a little way off mirror a blur, not a row of sparks
  else if(m==5&&t==1){ rough=.34; through=.35; emit=vHull*night*.55*(.6+.4*smoothstep(-.2,1.2,h)); }   // race buoys: blown up, so the sun comes through them, and lit from inside at night
  else if(m==5||m==15){ rough=.50; }                                                   // upholstery, rubber boats
  if(m==15){ a=vec3(.004); emit=vC*(.45+1.3*uNight)*power*(.4+.6*step(.35,hash12(floor(q*28.)))); rough=.1; }
  else if(m==6){                                                                       // teak, laid along the boat
    float w=.055, id=floor(vO.z/w), k=hash12(vec2(id,floor(vO.x/2.2+hash12(vec2(id,7.))*3.))); a=vec3(.36,.215,.115)*(.86+.3*k)*(.93+.14*noise2(vec2(vO.x*9.,vO.z*90.))*step(far,.01)); a=mix(a,vec3(.030,.026,.022),bars(vO.z/w,.10,fwidth(vO.z)/w)); rough=.6; }
  else if(m==7){ rough=.55; }                                                          // rubber
  else if(m==10){ rough=.75; }                                                         // skin and clothes
  else if(m==8){ rough=.7; a*=.94+.10*hash12(floor(q*140.))*step(far,.008); }          // painted decks
  else if(m==9){ rough=.85; if(t==0&&h>3.){ through=.5; a*=1.-.10*bars(h/1.15,.03,fwidth(h)/1.15); } }   // cloth; sails let the sun through and have seams
  else if(m==11){                                                                      // lamps
    vec2 d=normalize(cameraPosition.xz-vW.xz);
    if(t==1){ emit=vC*vC*(.05+law*(.25+(waits>.5?turning(.55,seed,d):flashing(step(0.,vO.z)))*(9.+16.*uNight))); a=vec3(.02,.05,.2); }
    else if(t==2){ emit=vC*vC*(.05+law*(.25+turning(waits>.5?.55:1.5,seed,d)*(9.+16.*uNight))); a=vec3(.02,.05,.2); }      // the one lamp of the old boat
    else if(t==3){ emit=vC*vC*(.08+power*turning(.7,seed,d)*(5.+14.*uNight)); a=vC*.5; }                                    // the amber one of the tow boat
    else { emit=vC*vC*(.10+night*(len>100.?16.:22.)); a=vC*.6; } }
  else if(m==12){ float s=noise2(vec2(q.x*3.,q.y*.5))*.6+noise2(q*5.)*.4; if(t!=1) a=mix(a,vec3(.19,.066,.024),smoothstep(.50,.78,s)*.75); a*=.82+.3*s; rough=.65; }
  else if(m==13){                                                                      // containers: ribs, corner posts, doors at the ends
    float g=bars(vO.y/2.6+(t==1?0.:.0),.03,fw.y/2.6); if(abs(mn.y)<.5){ float c=sin(q.x*6.2832/.28); float k=1.-smoothstep(.05,.14,fw.x); vec3 along=normalize(cross(vec3(0.,1.,0.),n)); n=normalize(n+along*c*.42*k); } vec3 p=vC;
    if(t==1){ float r=hash12(floor(vec2(vO.y/2.6,floor(vO.x/13.8)))+floor(q.x/12.2)); p=mix(p,r<.3?vec3(.02,.08,.20):r<.55?vec3(.24,.03,.02):r<.75?vec3(.03,.12,.05):vec3(.45,.42,.36),step(.2,r)); } a=p*(.8+.25*noise2(q*.8)); a*=1.-.5*g; rough=.55; }
  else if(m==14){                                                                      // rows of cabins
    float pitch=t==5?2.4:t==6?2.75:CABIN.x, y0=t==6?.6:21.;
    vec2 c=vec2(q.x/pitch,(h-y0)/CABIN.y), cf=fwidth(c), id=floor(c), u=fract(c); vec3 wall=vC;
    float r2=hash12(id.yx+seed*11.),r3=hash12(id*1.7+seed*5.), win=0.;
    if(t==1) win=bars(c.x-.10,.80,cf.x)*bars(c.y-.06,.74,cf.y);                        // the wall behind a balcony: a wide glass door
    else if(t==3) win=bars(c.x-.04,.92,cf.x)*bars(c.y-.02,.60,cf.y);                   // balconies too far off to be built: the bright edge of the floor, the deep shade above it
    else if(t==4) win=bars(c.x+.1,.78,cf.x)*bars(c.y-.40,.42,cf.y);
    else if(t==6) win=bars(c.x+.25,.42,cf.x)*bars(c.y-.35,.36,cf.y);
    if(t==5){ alpha=mix(.38,1.,bars(c.x,.05,cf.x)); a=mix(vC*.5,vec3(.8),bars(c.x,.05,cf.x)); rough=.05; }
    else {
      vec3 dark=vec3(.012,.018,.024)+vec3(.10,.095,.085)*step(.62,r2)*.8, lamp=cabin(id,seed,t==6?.45:.80)*night;
      if(t==3){ float rail=bars(c.y-.02,.36,cf.y); dark=mix(dark*1.6,vec3(.10,.15,.165),rail*.75); }
      a=mix(wall,dark,win); f0=mix(.04,.055,win); rough=t==3?.3:mix(.4,.08,win);
      float k=t==3?.62:t==4?.45:.70;
      if(t==1||t==4) k*=.45+.75*smoothstep(.0,.6,(u.y-.06)*1.35);                      // lamps under the ceiling, and a bed and a chair in front of them
      if(t==1&&r3<.45) k*=mix(1.,.62+.18*sin(q.x*38.)*step(cf.x,.03),step(u.x,.2+.9*r3)); // a curtain drawn over part of the door
      // In a few of them somebody walks to and fro in front of the lamp.
      if(r3>.90&&cf.x<.12){ float x=u.x-.5-.28*sin(uTime*(.22+.3*r2)+r2*40.),y=(u.y-.06)*2.95;
        k*=1.-.88*man(vec2(x*pitch,y)); }
      // Far off the lit doors are a third of the wall, and brighter than they average out to.
      emit=lamp*win*k*(.75+.5*noise2(c*vec2(3.,2.)))*(1.+.5*smoothstep(.2,1.,max(cf.x,cf.y)));
      if(t==1) emit+=a*WARM*.22*night;
      if(t==3&&shaft(vO.x/len)){ float post=bars((vO.x-len*(vO.x<0.?-.21:.095))/(len*(vO.x<0.?.045:.035))*4.+.05,.1,fwidth(vO.x)/2.8); a=mix(vec3(.02,.025,.03),vC,post); emit=shaftLight(vO.x,h,len,top)*night*.8*(1.-post); } } }
  else if(m==16){ vec2 p=vO.xz*1.1; float w=noise2(p*2.+uTime)*noise2(p*2.3-uTime*.8+4.); a=vC; rough=.04; emit=vC*night*(.9+1.5*w); }
  else if(m==17){ rough=.03; f0=.05; alpha=len>100.?.40:.26; a*=.5; }                  // glass in rails
  // A cabin with its lamps on; and the cockpit of the white cruiser, under the lamp in its roof.
  if(t==7) emit+=a*vec3(1.,.70,.42)*night*lit*(.20+.70*ao);
  if(len>15.9&&len<16.1&&vO.x<-3.3&&h>.4&&m!=11){
    vec3 L=vec3(-4.6,3.2,0.)-vO; float d2=dot(L,L);
    emit+=a*vec3(1.,.70,.42)*night*max(full,lit*step(.45,seed))*max(0.,dot(mn,L)/sqrt(d2)+.25)*1.5/(1.+.50*d2); }
  // What the lamps of a cruise ship fall on.
  if(cruise&&night>.01&&(m==0||m==8)){
    float side=abs(vO.z), storey=floor((h-21.+(mn.y>.5?.1:0.))/CABIN.y);
    if(h>top-.2) emit+=t==2?a*vec3(1.,.86,.66)*night*1.1*exp(-(h-top)*.05)*(.5+.5*abs(mn.z)):mn.y<.3?a*WARM*night*.35:vec3(0.);       // her funnel, lit from below, and the houses on the top deck
    else if(h>20.6){
      // A balcony in the light of its own cabin: the ceiling most, brighter towards the door and round its lamp. At the stern the terraces lie the other way.
      float decks=len>300.?11.:9., wall=-len*.465+max(0.,storey-decks+4.)*4.2; bool aft=vO.x<wall-.02;
      float out1=side0-.05+(storey>1.&&vO.x>-len*.165&&vO.x<len*.095?1.1:0.), deep=aft?clamp((vO.x-wall)/2.8+1.,0.,1.):clamp((out1-side)/1.9,0.,1.);
      float x=(aft?vO.z:vO.x+(abs(mn.x)>.5?mn.x*.3:0.))/CABIN.x; vec3 l=cabin(vec2(floor(x),storey),seed,.80); if(l.b>l.r) l*=.35;
      vec2 spot=vec2((fract(x)-.5)*CABIN.x,(deep-.5)*1.9);
      emit+=a*night*(l*(mn.y<-.5?.10+.75*deep*deep+.9*exp(-dot(spot,spot)*3.5):.06+.45*deep*deep)+WARM*.07*deep);
    } else if(h>14.4&&side>side0-4.6&&abs(mn.x)<.9||h>14.4&&vO.x<-len*.4){                 // the gallery with the lifeboats, under a lamp every seven metres; and the open deck behind it
      float x=abs(fract((vO.x+len*.465-8.)/7.+.5)-.5)*7.;
      emit+=a*WARM*night*(mn.y<-.5?1.5*exp(-x*x*.35)+.35:.20+.5*smoothstep(15.,20.5,h)*exp(-x*x*.12)); } }

  // Light: the sun with a real highlight, the sky, and what the surface mirrors.
  float nl=dot(n,uSun), sun=nl>0.||through>0.?sunPast(vW,n):0.; if(sun>0.&&dist<130.) sun*=sunNear(vW,n);
  float nv=clamp(dot(n,-v),.02,1.), ao2=mix(ao,1.,.15); vec3 F=vec3(f0); if(metal>.5){ F=a*.78; a=vec3(0.); }
  // What the sky gives in the shade has bounced about between white decks and houses, so it is a good deal less blue than the open sky.
  vec3 amb=skyDiffuse(n)*ao2; amb=mix(amb,vec3(dot(amb,vec3(.3,.5,.2)))*vec3(1.05,1.,.94),n.y>.5?.55:.3);
  vec3 c=a*(uSunCol*max(nl,0.)*sun*mix(1.,ao,.25)+amb); if(through>0.) c+=a*uSunCol*max(-nl,0.)*sun*through;
  // The sun thrown up by the ripples onto whatever stands over the water: thin wavering threads, strongest at the waterline.
  if(m<=1&&dist<60.&&h<1.6&&n.y<.4&&uNight<.5){ vec2 p=vec2(q.x*1.5,h*9.); float e=noise2(p+uTime*vec2(.9,1.6))-noise2(p*1.3-uTime*vec2(1.1,.7)+7.),k=max(0.,1.-abs(e)*3.4);
    c+=a*uSunCol*uSun.y*k*k*noise2(vec2(q.x*.9-uTime*.4,h*1.6+3.))*.22*smoothstep(1.4,.05,h)*smoothstep(60.,25.,dist); }
  // The water that a shiny hull mirrors is never still.
  vec3 R=reflect(v,n); if(m<=1&&dist<70.&&h<3.) R.y+=(noise2(vec2(q.x*.55+uTime*.35,h*7.-uTime*.8))-.5)*.16*smoothstep(3.,.3,h)*smoothstep(60.,20.,dist);
  float fr=pow(1.-nv,5.)*(1.-.75*rough); vec3 Fs=F+(max(vec3(1.-rough),F)-F)*fr; float occ=mix(smoothstep(.0,.55,ao),1.,.1);
  // Thin bright bars mirror a bit of everything, so they are less blue than the sky.
  vec3 mir=around(R,rough*(metal>.5?.8:1.),vW); if(metal>.5) mir=mix(vec3(dot(mir,vec3(.3,.5,.2))),mir,.35)*1.15+uSunCol*sun*max(nl,0.)*.10; c=c*(1.-(metal>.5?0.:Fs.x))+mir*Fs*occ*(metal>.5?1.:mix(1.,.2,rough*rough*1.6));
  if(nl>0.){ vec3 H=normalize(uSun-v); float nh=max(dot(n,H),0.),al=max(rough*rough,.004)+far*.02; float d=nh*nh*(al*al-1.)+1.,D=al*al/(3.1416*d*d); float g=al*.5; float V=.25/((nv*(1.-g)+g)*(nl*(1.-g)+g)); vec3 fh=F+(1.-F)*pow(1.-clamp(dot(H,-v),0.,1.),5.); c+=uSunCol*nl*sun*min(D*V,60.)*3.1416*.32*fh; }
  // The blue lamps over the wheelhouse fall on the boat's own decks and on the people on them.
  if(law>.5&&uNight>.1&&m!=11){
    vec3 L=vec3(-.1,3.1,0.)-vO; float d2=dot(L,L), on=waits>.5?pow(max(0.,cos(atan(vO.z,vO.x+.1)-uTime*3.456)),4.):flashing(step(0.,vO.z));
    c+=vec3(.08,.30,2.1)*(a+.03)*on*max(0.,dot(mn,L)/sqrt(d2)+.15)/(.5+.35*d2)*1.6*uNight; }
  if(alpha<.99){ alpha=min(1.,alpha+Fs.x); c=c/max(alpha,.2)*.85; }
  c+=emit; gl_FragColor=vec4(haze(c,vW),alpha*ink); }`;

export function boatMaterial() {
  const m = new THREE.ShaderMaterial({ uniforms: withShared({ uPaint: { value: PAINTS.map(h => new THREE.Color().setHex(h, THREE.SRGBColorSpace).convertSRGBToLinear()) }, tType: { value: lettering() } }), vertexShader: VERT, fragmentShader: FRAG, side: THREE.FrontSide }); m.alphaToCoverage = true; return m;
}
/** What draws the shadows: clear screens and glass rails cast none. */
export function shadeMaterial() {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC; varying float vMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=mod(aC.a,32.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMat;').replace('#include <map_fragment>', 'if(abs(vMat-3.)<.4||abs(vMat-17.)<.4) discard;'); };
  return m;
}

/** Lamps seen from afar: a point that never gets smaller than a pixel or two, brighter the nearer. They only add light, which is nothing in front of a bright sky: by day the blue
 *  lamps of a patrol boat cover what is behind them as well, or they would be white dots. */
export function glowMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: withShared({ uPx: { value: 1000 } }), transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `
      attribute vec4 aC; uniform float uPx,uNight; varying vec3 vC; varying float vCover;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.); float d=max(-p.z,1.), s=aC.a*uPx/d, size=max(s,3.);
        vC=aC.rgb*min(1.,size*size/9.+.10)*exp(-d/2600.); vCover=(1.-uNight)*step(15.*aC.r,aC.b)*.92;
        gl_PointSize=min(size,90.); p.xyz*=1.-min(.6/d,.5); gl_Position=projectionMatrix*p; }`,
    fragmentShader: `
      varying vec3 vC; varying float vCover;
      void main(){
        vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard;
        gl_FragColor=vec4(vC*(exp(-r*22.)*3.+exp(-r*4.)*(.16+.5*vCover)*(1.-r)),vCover*smoothstep(.8,.2,r)); }` });
}
