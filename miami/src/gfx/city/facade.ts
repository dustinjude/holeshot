// The walls. Every building is only its real outline pushed up, but the shader treats each wall as a deep thing: the eye's line is followed into the
// balconies, windows and rooms behind it, and the sun's line back out of them, so slabs shade what is under them and everything shifts as you ride past.
// All of it is worked out as averages over the size of a pixel, so that far towers melt into the right colour instead of flickering.
import * as THREE from 'three';
import { COMMON, PROBE, withShared } from '../common.ts';
import { DECO, GROUND, type Building, type Tier } from './plan.ts';

/** Balconies are real slabs up to here and painted ones beyond; in between they sink into the wall. slabs.ts moves with the same numbers. */
export const RAILS = 450; // the railings are real only this near
export const NEAR: [number, number] = [620, 860];

// One row of four for each kind (see plan.ts for the names).
//  a: width of a cell; solid wall left and right of its opening; solid wall under the opening; and over it
//  b: how deep the opening goes; windows side by side at the back; wall between them; sill height there
//  c: wall over the windows; panes to a window; how much the glass mirrors; 1 if the walls between floors are glass too
//  d: railing (0 none, or the building's own); who lives there (0 homes, 1 offices, 2 hotel, 3 parking, 4 nobody); how many curtains; 1 corrugated, 2 louvres
const STYLE = [
  [3.4, 0.95, 0.95, 0.75, 0.16, 1, 0.1, 0, 0, 2, 0.09, 0, 0, 0, 0.62, 0], // house
  [11, 0.09, 0.3, 0, 1.7, 3, 0.55, 0, 0.3, 2, 0.1, 0, 1, 0, 0.4, 0], // ribbon: balconies all the way along
  [8.2, 1.35, 0.3, 0.3, 1.5, 2, 0.4, 0, 0.2, 2, 0.1, 0, 1, 0, 0.45, 0], // stack: balconies between solid piers
  [6, 0, 0, 0, 0, 4, 0.07, 0.95, 0, 1, 0.3, 1, 0, 1, 0.22, 0], // glass office
  [7.5, 0.16, 1.2, 0.5, 0.35, 5, 0.08, 0, 0, 1, 0.14, 0, 0, 1, 0.4, 0], // strips of windows
  [3.2, 0.36, 0, 0, 0.55, 2, 0.06, 0.7, 0, 1, 0.2, 0, 0, 0, 0.2, 0], // fins
  [3.9, 0.72, 0.95, 0.6, 0.24, 1, 0.12, 0, 0, 3, 0.11, 0, 0, 2, 0.66, 0], // beach hotel
  [8, 0.28, 1.15, 0.45, 9, 1, 0, 0, 0, 1, 0, 0, 0, 3, 0, 0], // parking
  [6, 3, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 1], // shed
  [7, 0.32, 0.3, 0, 7, 1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 0], // still being built
  [3, 1.5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 4, 0, 2], // plant rooms behind louvres
  [4.2, 0.38, 0.5, 0.25, 0.32, 1, 0.1, 0, 0, 2, 0.12, 0, 0, 0, 0.5, 0] // a grid of big windows
];

/** Shader helpers that slabs.ts uses as well. Needs COMMON before it. */
export const CITY = /* glsl */ `
const vec2 NEAR=vec2(${NEAR[0]}.,${NEAR[1]}.);
float standOut(vec3 w){ return 1.-smoothstep(NEAR.x,NEAR.y,distance(w.xz,cameraPosition.xz)); }
float railOut(vec3 w){
  return 1.-smoothstep(${(RAILS * 0.72).toFixed(1)},${RAILS.toFixed(1)},distance(w.xz,cameraPosition.xz));
}
// Sky light, plus what the sunlit ground and the buildings opposite throw back: warm, and strongest on what faces down or sideways.
vec3 cityDiffuse(vec3 n){ return skyDiffuse(n)+uSunCol*vec3(1.,.93,.80)*max(uSun.y,0.)*.062*(1.-.8*max(n.y,0.)); }
// What the glow of streets and lobbies adds after dark: strong at the foot of a building, a little everywhere.
vec3 cityGlow(float y,vec3 n){ return uNight*(vec3(1.,.56,.26)*(.085*exp(-max(y,0.)*.11)+.008)+vec3(.30,.26,.42)*.010); }
vec3 ledColour(float k,float t){
  if(k>5.5) return vec3(1.,.70,.40);
  vec3 a=k<1.5?vec3(1.,.06,.42):k<2.5?vec3(.02,.72,1.):k<3.5?vec3(.45,.12,1.):k<4.5?vec3(1.,.34,.05):vec3(.95,.95,1.);
  vec3 b=k<1.5?vec3(.40,.10,1.):k<2.5?vec3(.05,.25,1.):k<3.5?vec3(1.,.05,.55):k<4.5?vec3(1.,.08,.25):vec3(.35,.75,1.);
  return mix(a,b,.5+.5*sin(t));
}
`;

const VERT = /* glsl */ `
uniform vec4 S[${STYLE.length * 4}];
attribute vec4 a;
attribute vec4 b;
attribute vec4 c;
varying vec3 vW,vN,vE;
varying float vU;
flat varying vec4 fL,fA,fB,fC,fD,fO;
flat varying vec3 fWall,fDown;
${COMMON}
${CITY}
void main(){
  int k=int(b.x*255.+.5)*4;
  fA=S[k];
  fB=S[k+1];
  fC=S[k+2];
  fD=S[k+3];
  fL=a.yzwy;
  fL.w=b.z*255.;
  fO=vec4(b.y,floor(b.w*255.+.5),c.a*255.,0.);
  fWall=c.rgb*c.rgb;
  // the railing, and whether real slabs stand in front
  if(fD.x>.5) fD.x=mod(fO.y,4.);
  fO.w=floor(mod(fO.y,8.)/4.);
  vU=a.x;
  vW=position;
  vN=normal;
  vE=cityDiffuse(normal);
  fDown=cityDiffuse(vec3(0.,-1.,0.));
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`;

const FRAG = /* glsl */ `
${COMMON}
${CITY}
varying vec3 vW,vN,vE;
varying float vU;
flat varying vec4 fL,fA,fB,fC,fD,fO;
flat varying vec3 fWall,fDown;
// How much of a stripe from a to b, repeated every t, lies under a pixel w wide.
float stripe(float p,float w,float t,float a,float b){
  vec2 q=(p+vec2(-.5,.5)*w)/t,f=floor(q);
  vec2 i=f*(b-a)+clamp((q-f)*t-a,0.,b-a);
  return clamp((i.y-i.x)/w,0.,1.);
}
// A number for each window that averages out over neighbours as they shrink under a pixel: x is the number, y how far it may still stray from the mean.
float spread(vec2 c,float lod,float seed){
  float k=floor(lod),f=lod-k;
  float s=exp2(k);
  float a=hash12(floor(c/s)+seed*417.+k*7.3)-.5,b=hash12(floor(c/s*.5)+seed*417.+k*7.3+7.3)-.5;
  return mix(a,b*.6,f)*exp2(-k*.72);
}
// what a pane shows: the sky, the water, or the city across the street
vec3 mirror(vec3 R,vec3 w,vec3 side,float blur){
  vec3 s=skyAt(vec3(R.x,max(R.y,.015),R.z),blur);
  vec2 q=w.xz+R.xz*130.;
  float land=step(fieldAt(q).x,0.),h=w.y+R.y*130.,tall=hash12(floor(q/34.)+3.);
  tall=6.+tall*tall*120.;
  float hide=land*(1.-smoothstep(tall-6.,tall+6.,h))*step(abs(q.x),2440.);
  float rows=.75+.25*sin(h*1.9);
  return mix(s,side*vec3(.40,.40,.41)*rows,hide*.88);
}
void main(){
  vec3 n=normalize(vN),e=vW-cameraPosition;
  float dist=length(e);
  vec3 v=e/dist;
  float seed=fO.x;
  if(n.y>.5){
    float m=noise2(vW.xz*.35+seed*50.);
    vec3 c=mix(vec3(.50,.49,.46),vec3(.70,.69,.66),fract(seed*5.3))*(.8+.3*m);
    c*=vE+uSunCol*max(uSun.y,0.)*sunPast(vW,n);
    gl_FragColor=vec4(haze(c+cityGlow(vW.y,n)*c,vW),1.);
    return;
  }
  vec3 t=vec3(-n.z,0.,n.x);
  float vt=dot(v,t),vy=v.y,vi=max(.02,-dot(v,n)),so=dot(uSun,n),st=dot(uSun,t),sy=uSun.y;
  float cw=fL.w/8.,fh=fL.y,X=vU*cw,V=vW.y-fL.x;
  vec2 w=max(vec2(length(vec2(dFdx(X),dFdy(X))),length(vec2(dFdx(V),dFdy(V)))),1e-4);
  float past=so>0.?sunPast(vW,n):0.;
  if(past>0.&&dist<60.) past*=sunNear(vW,n);
  vec3 sun=uSunCol*past,glow=cityGlow(vW.y-${GROUND.toFixed(1)},n),amb=vE*mix(.62,1.,smoothstep(0.,26.,vW.y))+glow;
  float solidWall=step(fL.w,.5);
  if(solidWall>.5){
    cw=1.;
    X=vU*2.;
  }
  vec4 A=fA,B=fB,C=fC,D=fD;
  A.y*=cw/A.x;
  A.x=cw;
  float top=fL.y*fL.z;
  vec3 wall=fWall;
  // The ground floor: taller, set back behind columns, mostly glass.
  float lobby=0.;
  if(fO.y<63.5) V=max(V,0.);
  if(V<0.){
    lobby=1.;
    fh=fL.x-${(GROUND - 0.2).toFixed(1)};
    V+=fh;
    A.y=min(.45,cw*.12);
    A.z=.05;
    A.w=.9;
    B=vec4(1.6,max(1.,floor(cw/2.4)),.09,.1);
    C=vec4(.1,1.,.12,0.);
    D=vec4(0.,1.,.1,0.);
  }
  float cell=floor(X/cw),x=X-cell*cw,fl=floor(V/fh),y=V-fl*fh,H0=A.z,H1=fh-A.w,tallOpen=A.z+A.w<.01?1.:0.;
  float open=stripe(X,w.x,cw,A.y,cw-A.y)*mix(stripe(V,w.y,fh,H0,H1),1.,tallOpen)*(1.-solidWall);
  if(lobby<.5) open*=clamp((top-V)/w.y+.5,0.,1.);
  // real slabs take over the depth near by
  float out1=fO.w>.5&&lobby<.5?standOut(vW):0.,deep=B.x*(1.-out1),lip=B.x*out1;
  float lost=smoothstep(.3,.8,w.y/fh),lostX=smoothstep(.3,.8,w.x/cw);
  vec3 slab=wall;
  // --- into the opening: where the eye's line ends, and how much of each surface a pixel holds
  float tb=deep/vi,xb=x+vt*tb,yb=y+vy*tb,H=H1-H0,run=deep*vy/vi/H;
  float up=mix(smoothstep(H1-w.y*.6,H1+w.y*.6,yb),clamp(run,0.,1.),lost)*(1.-tallOpen),dn=mix(1.-smoothstep(H0-w.y*.6,H0+w.y*.6,yb),clamp(-run,0.,1.),lost)
    *(1.-tallOpen);
  float ww=cw-2.*A.y,sd=mix(smoothstep(cw-A.y-w.x*.6,cw-A.y+w.x*.6,xb)+1.-smoothstep(A.y-w.x*.6,A.y+w.x*.6,xb),clamp(deep*abs(vt)/vi/ww,0.,1.),lostX);
  if(deep<.01){
    up=0.;
    dn=0.;
    sd=0.;
  }
  float Xb=cell*cw+clamp(xb,A.y,cw-A.y),Vb=tallOpen>.5?V+vy*tb:fl*fh+clamp(yb,H0,H1);
  float bw=cw/B.y;
  float win=stripe(Xb,w.x,bw,B.z*.5,bw-B.z*.5)*stripe(Vb,w.y,fh,H0+B.w,H1-C.x);
  float frame=C.y>1.5?1.-stripe(Xb,w.x,bw/C.y,.035,bw/C.y-.035):0.;
  // --- the sun's line back out
  float lit=0.;
  if(so>.001){
    float d=deep+lip,ye=yb+sy/so*d,xe=xb+st/so*d;
    float a=1.-smoothstep(H1-w.y-.04,H1+w.y+.04,ye),b2=smoothstep(A.y-w.x-.04,A.y+w.x+.04,xe)*(1.-smoothstep(cw-A.y-w.x-.04,cw-A.y+w.x+.04,xe));
    a=mix(a,clamp(1.-sy/so*d/H,0.,1.),lost);
    b2=mix(b2,clamp(1.-abs(st)/so*d/ww,0.,1.),lostX);
    if(tallOpen>.5) a=1.;
    if(B.x<.01){
      a=1.;
      b2=1.;
    }
    if(lip>.5&&A.y<.2) b2=1.;
    if(D.x>1.5&&D.x<2.5) a*=mix(smoothstep(H0+1.-w.y,H0+1.+w.y,ye),.6,lost);
    lit=a*b2;
  }
  // less sky gets into a deep opening
  float shut=1.-.60*clamp(B.x/1.8,0.,1.);
  vec3 sunIn=sun*max(so,0.)*lit,ambIn=amb*shut,floorSun=uSunCol*past*max(sy,0.)*.22*clamp(B.x,0.,1.);
  // --- glass at the back
  vec2 pane=vec2(floor(Xb/bw),fl+(lobby>.5?90.:0.));
  float px=max(w.x/bw,w.y/fh),lod=max(0.,log2(px*2.)),close=1.-smoothstep(.12,.5,px);
  vec2 bend=(hash22(pane+seed*311.)-.5)*(C.w>.5?.016:.022);
  float q1=fract(Xb/bw)-.5,q2=fract(Vb/fh)-.5;
  bend+=vec2(q1,q2)*(hash12(pane+seed*77.)-.35)*.02;
  vec3 gn=normalize(n+(t*bend.x+vec3(0.,1.,0.)*bend.y)*close),R=reflect(v,gn);
  float cs=clamp(-dot(v,gn),0.,1.),F=C.z+(1.-C.z)*pow(1.-cs,5.)*.85;
  vec3 tint=fO.z<.5?vec3(.80,.93,1.):fO.z<1.5?vec3(.82,1.,.95):fO.z<2.5?vec3(.95,.97,1.):vec3(1.,.93,.84);
  vec3 deepTint=fO.z<.5?vec3(.038,.058,.076):fO.z<1.5?vec3(.036,.062,.060):fO.z<2.5?vec3(.044,.048,.054):vec3(.062,.050,.040);
  vec3 mir=mirror(R,vW,vE,mix(1.,3.5,lost))*tint;
  float rs=max(dot(R,uSun),0.),hard=mix(260.,2600.,close);
  vec3 flash=uSunCol*past*lit*(min(70.,(hard+8.)*.04)*pow(rs,hard)+.35*pow(rs,40.));
  float r1=spread(pane,lod,seed)+.5,r2=hash12(pane*1.7+seed*53.),flr=spread(vec2(floor(Xb/40.),fl*1.),max(0.,log2(w.y/fh*2.)),seed+.37)+.5;
  float curtain=clamp((D.z-r1)*4.+.5,0.,1.)*mix(D.z,1.,close);
  float drawn=fract(Xb/bw)*(r2>.5?1.:-1.)+(r2>.5?0.:1.);
  curtain*=mix(.6,smoothstep(.0,.05,.25+.8*fract(r2*7.)-drawn),close);
  if(D.y>.5&&D.y<1.5) curtain=mix(D.z,step(fract(Vb/fh),1.)*smoothstep(-.03,.03,fract(Vb/fh)-(1.-.75*fract(flr*9.7+floor(r2*1.3)*.4)*step(.45,fract(flr*5.1)))),
    close)*.8;
  vec3 room=deepTint*(amb*1.3+sunIn*.5);
  // Windows after dark: whole flats and whole office floors, not single panes; dimmer and steadier as they shrink.
  float who=D.y,share=who<.5?.24:who<1.5?.17:who<2.5?.30:who<3.5?1.:.0;
  share*=.45+1.1*fract(seed*3.7);
  share*=.25+1.5*smoothstep(.2,.8,noise2(vec2(pane.x*.19,fl*.13)+seed*60.)); // people go to bed by neighbourhood
  if(lobby>.5) share=.9;
  vec2 unit=vec2(floor(pane.x/(who<1.5&&who>.5?9.:3.)),pane.y);
  float uo=hash12(unit+seed*191.),on=step(uo,share*1.25)*step(.22,r2);
  float far1=clamp(share*(1.+spread(pane,max(lod,1.),seed+.11)*3.2)*(.35+1.3*hash12(vec2(fl,seed*77.))),0.,1.);
  on=mix(on,far1,smoothstep(.25,.9,lod));
  if(lobby>.5) on=(.15+.85*fract(seed*23.1))*(.35+.65*step(.35,hash12(vec2(floor(pane.x/3.),seed*61.))));
  vec3 lamp=who<.5?mix(vec3(1.,.52,.20),vec3(1.,.74,.44),fract(uo*37.)):who<1.5?mix(vec3(.86,.94,1.),vec3(1.,.86,.66),step(.6,fract(seed*17.))):vec3(1.,.60,.28);
  if(who<.5) lamp=mix(lamp,vec3(.42,.60,1.),step(.93,fract(uo*71.)));
  if(lobby>.5) lamp=mix(vec3(1.,.62,.32),vec3(1.,.88,.72),fract(seed*41.));
  vec3 light=lamp*on*smoothstep(.1,.9,uNight+.12)*(lobby>.5?.6:who>.5&&who<1.5?.34:.42)*(.45+1.1*mix(.5,r2,close));
  // Close by there is a room behind the glass.
  float inRoom=1.-smoothstep(.02,.07,w.y/fh);
  if(inRoom>0.&&C.w<2.&&who<2.9){
    float rw=bw*(who>.5&&who<1.5?2.:1.),rd=4.6,qx=mod(Xb,rw),qy=clamp(mod(Vb,fh)-H0,0.,H),tx=(vt>0.?rw-qx:qx)/max(abs(vt),1e-3),ty=(vy>0.?H-qy:qy)/max(abs(vy),1e-3),
      tz=rd/vi,tm=min(tx,min(ty,tz)),dz=tm*vi;
    vec3 h=vec3(qx+vt*tm,qy+vy*tm,dz);
    vec2 id=vec2(floor(Xb/rw),fl);
    float r=hash12(id+seed*19.);
    vec3 c=mix(vec3(.72,.68,.62),mix(vec3(.45,.52,.55),vec3(.66,.50,.40),fract(r*9.)),step(.6,r));
    if(tm==ty) c=vy>0.?vec3(.8):vec3(.34,.26,.19);
    else if(tm==tz){
      float f=step(abs(h.x-rw*(.25+.5*r)),rw*.23)*step(h.y,.85+.5*fract(r*5.));
      c=mix(c,vec3(.12,.11,.12),f);
      c=mix(c,vec3(.25,.35,.4)*(.6+fract(r*31.)),step(abs(h.x-rw*(.7-.4*r)),.45)*step(abs(h.y-1.75),.32));
    }  else c*=.8;
    vec3 day=(amb*.40+sunIn*.10)*exp(-dz*.5);
    vec3 inside=c*(day+light*1.6*(1.-.10*dz)/(1.+.25*max(0.,H-h.y)));
    room=mix(room,inside*tint,inRoom);
    light=mix(light,vec3(0.),inRoom);
  }
  vec3 cloth=mix(vec3(.72,.70,.66),vec3(.66,.60,.52),step(.5,fract(r2*3.)))*(amb*.40+sunIn*.48)+lamp*on*uNight*.16;
  vec3 behind=mix(room+light,cloth,curtain);
  vec3 glass=behind*(1.-F)+(mir+flash)*F;
  if(who>2.5&&lobby<.5) glass=vec3(.05)*amb*exp(-1.);
  vec3 backWall=wall*(ambIn+sunIn);
  if(C.w>.5&&lobby<.5) backWall=mix(deepTint*1.6+wall*.10,vec3(.03),.2)*(amb+sunIn)+(mir+flash)*F*.8;
  else if(A.z+A.w<.01) backWall*=.45;
  vec3 frameC=mix(vec3(.55,.56,.57),vec3(.10,.10,.11),step(.5,fract(seed*9.1)))*(ambIn+sunIn);
  vec3 back=mix(backWall,mix(glass,frameC,frame*step(.001,C.y-1.5)),win);
  if(who>2.5&&lobby<.5) back=vec3(.055)*amb*(who>3.5?1.6:.7);
  // chairs, plants and blinds that people put out there
  if(D.x>.5&&close>.01&&lobby<.5){
    vec2 g=vec2(floor(Xb/1.9),fl);
    float g1=hash12(g+seed*23.),gx=fract(Xb/1.9)-.5,gy=Vb-H0-fl*fh;
    float tall=.45+1.1*fract(g1*13.),body=smoothstep(.05,0.,abs(gx+.06*sin(gy*9.+g1*40.))-(.12+.16*fract(g1*29.)))*smoothstep(.05,0.,gy-tall)*step(g1,.42)*close;
    back=mix(back,mix(vec3(.055,.10,.03),vec3(.30,.27,.24),step(.55,fract(g1*7.)))*(ambIn+sunIn),body);
  }
  // Light has a hard time reaching the inner corners of an opening.
  float corner=B.x*.45+.06,nearSide=min(Xb-cell*cw-A.y,cw-A.y-Xb+cell*cw),nearTop=tallOpen>.5?9.:H1+fl*fh-Vb;
  back*=mix(1.-.42*exp(-max(nearSide,0.)/corner)-.38*exp(-max(nearTop,0.)/corner),.86,max(lost,lostX));
  // --- the sides of the opening
  float inC=clamp((H1-y)/max(vy,.02)*vi,0.,B.x),dark=exp(-inC*(B.x>4.?.33:.42));
  dark=mix(dark,.62,lost);
  vec3 lampUp=light*.10+lamp*on*uNight*.03;
  vec3 ceil=slab*(fDown*.55+amb*.42+floorSun)*dark+slab*lampUp*2.;
  if(who>2.5&&who<3.5){
    float tube=step(.5,uNight*2.+.35)*stripe(X+vt*(H1-y)/max(vy,.02),w.x+.02,cw,cw*.5-.09,cw*.5+.09);
    ceil+=vec3(.80,.92,.86)*(.05+uNight*.55)*(.09+tube*1.6)*(1.-lost*.6);
  }
  vec3 floorC=slab*.7*(vec3(0.)+amb*shut+uSunCol*past*max(sy,0.)*.5),sideC=slab*(ambIn*.85+sun*abs(st)*.35*lit);
  vec3 rec=mix(mix(mix(back,sideC,clamp(sd,0.,1.)),ceil,up),floorC,dn);
  // --- a railing in the plane of the wall, where there is no real one
  float rail1=fO.w>.5?(D.x>1.5&&D.x<2.5?out1:railOut(vW)):0.;
  if(D.x>.5&&rail1<1.){
    float rl=min(1.,stripe(V,w.y,fh,H0,H0+1.08)/max(stripe(V,w.y,fh,H0,H1),.05)),bar=min(1.,stripe(V,w.y,fh,H0+1.02,H0+1.1)/max(stripe(V,w.y,fh,H0,H1),.05));
    vec3 rc;
    float ra;
    if(D.x<1.5){
      rc=(mir+flash)*(.06+.9*pow(1.-cs,5.))+vec3(.55,.68,.70)*(amb+sun*max(so,0.))*.30;
      ra=.42;
    }  else if(D.x<2.5){
      rc=slab*(amb+sun*max(so,0.));
      ra=1.;
    }  else {
      rc=vec3(.62)*(amb+sun*max(so,0.));
      ra=mix(.42,stripe(X,w.x,.14,0.,.05),close);
    }
    rec=mix(rec,rc,rl*ra*(1.-rail1));
    rec=mix(rec,vec3(.7)*(amb+sun*max(so,0.)),bar*(1.-rail1)*.8);
  }
  // --- the wall itself: a little uneven, streaked under every ledge, darker where rain never reaches
  float grain=noise2(vec2(X*.9,V*.22)+seed*90.),streak=noise2(vec2(X*3.1,V*.13)+seed*33.);
  vec3 face=slab*(.93+.10*grain-.10*streak*smoothstep(1.2,0.,w.x)*(.4+.6*smoothstep(0.,6.,vW.y)))*(1.+spread(vec2(cell,fl),max(0.,log2(max(w.x/cw,w.y/fh)*2.)),seed)
    *.05);
  if(D.w>.5&&D.w<1.5){
    float r=stripe(X,w.x,.42,0.,.2);
    face*=mix(.86,1.05,r)*(1.-.25*smoothstep(3.,0.,V)*streak);
    float door=lobby<.5?stripe(X,w.x,cw*2.,cw*.55,cw*1.45)*step(V,4.2)*step(.3,hash12(vec2(floor(X/cw/2.),seed*9.))):0.;
    face=mix(face,mix(vec3(.25,.28,.30),vec3(.5,.52,.52),fract(seed*3.)),door*.8);
  }
  else if(D.w>1.5) face*=mix(.38,1.,stripe(V,w.y,.45,0.,.24));
  if(C.w>.5&&lobby<.5) face=slab*.8;
  float cope=V>top&&lobby<.5?1.:0.;
  face*=1.-.18*cope*step(top+.12,V)*0.;
  vec3 col=mix(face*(amb+sun*max(so,0.)),rec,open);
  // --- slow coloured light on a few towers, along the slabs or up the corners
  float led=mod(floor(fO.y/8.),8.);
  if(led>.5&&uNight>.02&&lobby<.5){
    float h01=clamp((vW.y-20.)/max(20.,top),0.,1.),band=mix(1.-stripe(V,w.y,fh,.2,fh),.1,0.);
    vec3 lc=ledColour(led,uTime*.22-h01*3.+seed*40.);
    float wave=.35+.65*pow(max(0.,.5+.5*sin(uTime*.35-h01*7.+seed*9.)),2.);
    float edge=seed<.5?band:band*smoothstep(.70,1.,h01)*1.6;
    col+=lc*edge*wave*smoothstep(.15,.9,uNight)*(seed<.5?.42:.8);
  }
  gl_FragColor=vec4(haze(col,vW),1.);
}
`;

class Shell {
  p: number[] = [];
  n: number[] = [];
  a: number[] = [];
  b: number[] = [];
  c: number[] = [];
  i: number[] = [];
  wall(t: Tier) {
    const col = t.wall.map(v => Math.round(Math.sqrt(v) * 255)),
      flags = t.rail + t.led * 8 + (t.start > t.y0 + 2 ? 64 : 0),
      real = t.slabs && t.style !== DECO;
    let extra = 0;
    const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, cw: number) => {
      this.p.push(x, y, z);
      this.n.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), 0);
      this.a.push(u, t.start, t.floor, t.floors);
      this.b.push(t.style, Math.round(t.seed * 255), cw, flags + extra);
      this.c.push(col[0], col[1], col[2], t.glass);
    };
    for (const c of t.chains) {
      let L = 0;
      for (let k = 1; k < c.x.length; k++) L += Math.hypot(c.x[k] - c.x[k - 1], c.z[k] - c.z[k - 1]);
      const cw = c.cells ? Math.max(1, Math.min(255, Math.round((L / c.cells) * 8))) : 0;
      for (let k = 1; k < c.x.length; k++) {
        const o = this.p.length / 3,
          j = k - 1;
        extra = real && c.seen[j] ? 4 : 0;
        put(c.x[j], t.y0, c.z[j], c.nx[j], 0, c.nz[j], c.u[j], cw);
        put(c.x[k], t.y0, c.z[k], c.nx[k], 0, c.nz[k], c.u[k], cw);
        put(c.x[k], t.y1, c.z[k], c.nx[k], 0, c.nz[k], c.u[k], cw);
        put(c.x[j], t.y1, c.z[j], c.nx[j], 0, c.nz[j], c.u[j], cw);
        this.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
      }
    }
    const pts = t.ring.x.map((x, k) => new THREE.Vector2(x, t.ring.z[k])),
      o = this.p.length / 3;
    for (const q of pts) put(q.x, t.y1, q.y, 0, 1, 0, 0, 0);
    for (const [q, r, s] of THREE.ShapeUtils.triangulateShape(pts, [])) {
      // facing up, whichever way round they come
      const up = (pts[r].x - pts[q].x) * (pts[s].y - pts[q].y) - (pts[r].y - pts[q].y) * (pts[s].x - pts[q].x) < 0;
      this.i.push(o + q, o + (up ? r : s), o + (up ? s : r));
    }
  }
  mesh(m: THREE.Material) {
    const g = new THREE.BufferGeometry(),
      I = this.i;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('a', new THREE.Float32BufferAttribute(this.a, 4));
    g.setAttribute('b', new THREE.BufferAttribute(new Uint8Array(this.b), 4, true));
    g.setAttribute('c', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m);
    o.layers.enable(PROBE);
    return o;
  }
}
/** The walls and roofs of these buildings as one mesh. */
export function shell(list: Building[], m: THREE.Material) {
  const s = new Shell();
  for (const b of list) for (const t of b.tiers) s.wall(t);
  return s.mesh(m);
}
export const facadeMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: withShared({ S: { value: STYLE.flatMap(r => [0, 4, 8, 12].map(k => new THREE.Vector4(r[k], r[k + 1], r[k + 2], r[k + 3]))) } }),
    vertexShader: VERT,
    fragmentShader: FRAG
  });
