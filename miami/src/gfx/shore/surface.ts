// The one material of everything built along the water: concrete, wood, stone, steel, asphalt and paint, aged by the sea.
// The pictures lie in one texture array (colour, and height in the alpha), so that merged geometry can hold any mix of them.
import * as THREE from 'three';
import { COMMON, files, withShared } from '../common.ts';
import { LAYERS } from './kit.ts';

/** The colour pictures with their heights as one texture. A grey stand-in until they have come. */
export const pics = { value: null as THREE.Texture | null };
/** Lamplight on the ground over the whole map, 0 to 1. Filled by lamps.ts. */
export const lampMap = { value: null as THREE.Texture | null };
{
  const d = new Uint8Array(4 * LAYERS.length).fill(158);
  for (let i = 3; i < d.length; i += 4) d[i] = 128;
  const t = new THREE.DataArrayTexture(d, 1, 1, LAYERS.length);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  pics.value = t;
  const z = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
  z.needsUpdate = true;
  lampMap.value = z;
}

export async function loadPics() {
  const N = 1024,
    all = new Uint8Array(4 * N * N * LAYERS.length),
    get = async (n: string) => {
      const r = await fetch(files.base + 'shore/' + n + '.webp');
      if (!r.ok) throw new Error(n + ' ' + r.status);
      return createImageBitmap(await r.blob());
    };
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const im = await Promise.all(LAYERS.map(n => Promise.all([get(n), get(n + '-h')])));
  im.forEach(([a, h], i) => {
    const o = 4 * N * N * i;
    g.drawImage(a, 0, 0, N, N);
    all.set(g.getImageData(0, 0, N, N).data, o);
    g.drawImage(h, 0, 0, N, N);
    const q = g.getImageData(0, 0, N, N).data;
    for (let k = 0; k < 4 * N * N; k += 4) all[o + k + 3] = q[k];
    a.close();
    h.close();
  });
  const t = new THREE.DataArrayTexture(all, N, N, LAYERS.length);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.onUpdate = () => {
    (t.image as { data: unknown }).data = null;
    t.onUpdate = null;
  };
  pics.value?.dispose();
  pics.value = t; // the copy in main memory is not needed once the graphics chip has it
}

/** Shared by this material and the ground's. */
export const PICS = /* glsl */ `
uniform mediump sampler2DArray tPics; uniform sampler2D tLamp;
const vec2 SZ[8]=vec2[8](vec2(3.),vec2(.8,2.4),vec2(3.2),vec2(4.),vec2(5.),vec2(2.4),vec2(3.),vec2(2.6));
const float RISE[8]=float[8](.007,.01,.02,.05,.005,.11,.006,.045);
vec4 pic(vec2 u,int l){ return texture(tPics,vec3(u/SZ[l],float(l))); }
vec3 lamps(vec3 w,vec3 n){ return vec3(1.,.72,.42)*uNight*.85*texture(tLamp,(w.xz+MAP)/(2.*MAP)).r*(.4+.6*max(n.y,0.)); }
// Leans a normal by how much a height changes from this pixel to the next one along (a) and the next one down (b).
vec3 tilt(vec3 n,vec3 w,float a,float b){ vec3 X=dFdx(w),Y=dFdy(w); vec3 p=cross(Y,n),q=cross(n,X); float D=dot(X,p);
    vec3 g=sign(D)*(a*p+b*q); return normalize(abs(D)*n-g); }
// The same from a picture's own height: two more looks at it, one step along and one step down the screen. Smoother than comparing pixels.
vec3 lean(vec3 n,vec3 w,vec2 u,int l,float rise){ vec2 a=dFdx(u)/SZ[l],b=dFdy(u)/SZ[l]; u/=SZ[l];
    float z=float(l),h=textureGrad(tPics,vec3(u,z),a,b).a;
    return tilt(n,w,(textureGrad(tPics,vec3(u+a,z),a,b).a-h)*rise,(textureGrad(tPics,vec3(u+b,z),a,b).a-h)*rise); }
`;

const FRAG =
  COMMON +
  PICS +
  /* glsl */ `
varying vec3 vW,vN,vTint; varying vec2 vUv; varying float vAo; flat varying vec3 vKind; // picture, pattern, the pattern's number
#ifdef COVER
varying vec4 vCov;
#endif
void main(){
  vec3 n=normalize(vN),v=vW-cameraPosition; float far=length(v); v/=far; int l=int(vKind.x+.5),k=int(vKind.y+.5);
    float p=vKind.z,ao=vAo,shine=0.,rough=.5; vec3 glow=vec3(0.);
  vec2 uv=vUv,fw=fwidth(vUv); vec4 t=pic(uv,l); float upright=1.-abs(n.y);
  if(l==0||l==4||l==5){ vec4 q=pic(uv.yx*.41+7.3,l); t=mix(t,q,smoothstep(.35,.65,noise2(uv*.23+3.))); } // a second look at another size hides the tiling
  float h=t.a; vec3 a=vTint*t.rgb*2.78; float near=1.-smoothstep(40.,110.,far);
  if(k==1||k==8){ // cast concrete: joints, streaks run down from the top, rust under the drains
    float P=k==1?p*.1:p,x=uv.x,j=abs(fract(x/P+.5)-.5)*P,m=abs(fract(x/P)-.5)*P; float w=max(fw.x,.004),line=(1.-smoothstep(.012,.012+w*1.5,j))*min(1.,.03/w);
    float s=noise2(vec2(x*.7,uv.y*.22))*.5+noise2(vec2(x*2.6,uv.y*.35+7.))*.32+noise2(vec2(x*8.,uv.y*.5+3.))*.18,run=smoothstep(.45,.95,s)*upright;
      if(k==8) run=max(run,exp(-j*1.3)*(.35+.65*noise2(vec2(x*9.,uv.y*.7))))*upright;
    a*=1.-.42*run; a*=mix(vec3(1.),vec3(.86,.78,.66),upright*smoothstep(.3,.8,noise2(vec2(x*.11,uv.y*.2+2.))));
    if(k==1){
        float hole=1.-smoothstep(.045,.06,length(vec2(m,vW.y-.72))),rust=exp(-m*13.)*smoothstep(.74,.66,vW.y)*step(.35,hash12(vec2(floor(x/P),3.)));
        a=mix(a,vec3(.23,.105,.035),rust*.55*upright); a*=1.-.9*hole*near*upright; }
    a*=1.-.72*line; 
  } else if(k==2){ // boards: each its own shade
    // painted boards show little grain
    float id=floor(uv.x/.16); float r=hash12(vec2(id,floor(uv.y/2.4)+floor(vW.x*.02))); a*=mix(1.,.72+.56*r,near*.8+.2);
      a*=mix(.55,1.,smoothstep(.02,.35,h)*near+1.-near); if(p>0.) a=mix(a,vTint*mix(1.,.9+.2*r,near),.78);
  } else if(k==3){ // sheet piling: folded steel gone to rust
    float f=fract(uv.x/.95),e=.5*(smoothstep(.0,.14,f)-smoothstep(.5,.64,f)),s=(smoothstep(.0,.05,f)*(1.-smoothstep(.09,.14,f))-smoothstep(.5,.55,f)*(1.-smoothstep(.59,.64,f)));
      float d=1.-smoothstep(.12,.4,fw.x); vec3 T=normalize(cross(vec3(0.,1.,0.),n)); n=normalize(n+T*s*.95*d); ao*=mix(1.,.62+.76*e,d);
    float r=noise2(vec2(uv.x*3.,uv.y*1.3))*.6+noise2(uv*vec2(11.,4.))*.4; a=mix(vec3(.055,.045,.04),vec3(.27,.115,.045),smoothstep(.3,.75,r))*(.6+t.r*1.1); h=.5;
  } else if(k==4){ // a road: x is metres from its middle, y metres along
    float u=uv.x,s=abs(u),N=mod(p,8.),md=N>1.5?.95:.0,aw=max(fw.x,.01),al=max(fw.y,.02),wear=.55+.45*smoothstep(.2,.5,noise2(uv*2.3));
      float edge=md+3.5*N,ln=0.; vec3 pc=vec3(.62);
    for(int i=1;i<4;i++){ if(float(i)<N-.5){ float d=abs(s-md-3.5*float(i)); float on=smoothstep(3.+al,3.,abs(mod(uv.y,12.)-6.)*2.);
          ln=max(ln,(1.-smoothstep(.07,.07+aw,d))*on); } }
    ln=max(ln,1.-smoothstep(.08,.08+aw,abs(s-edge))); float yl=N>1.5?1.-smoothstep(.08,.08+aw,abs(s-md)):1.-smoothstep(.06,.06+aw,abs(s-.13));
      if(yl>ln){ ln=yl; pc=vec3(.62,.4,.05); }
    float lane=(s-md)/3.5,tr=abs(abs(fract(lane)-.5)*3.5-.85); a*=1.-.22*(1.-smoothstep(.1,.5,tr))*step(s,edge); a*=.85+.3*noise2(uv*vec2(.5,.06));
    if(p>7.5){ float j=abs(fract(uv.y/24.+.5)-.5)*24.; a*=1.-.75*(1.-smoothstep(.06,.06+al,j)); }
    a=mix(a,pc,ln*wear*min(1.,.16/aw));
  } else if(k==5){ glow=vTint*uNight*p*.25; a=mix(a,vec3(.75),.5); }
  else if(k==10||(k==0&&p>0.)) a=mix(a,vTint,.8); // cloth and painted timber
  else if(k==6){ a=vTint; shine=.045; rough=p/255.; h=.5; }
  else if(k==7){ a=vec3(.012,.016,.018); shine=.13; rough=.05; h=.5; }
  else if(k==9){ // a balustrade cast in one piece: a row of round-headed openings
    vec2 q=vec2(fract(uv.x/.5)*.5-.25,uv.y-.42); float d=length(vec2(q.x,q.y>0.?q.y:max(0.,-q.y-.18)*1.2))-.15;
      float o=(1.-smoothstep(-.012,.012+fw.x,d))*min(1.,.25/max(fw.x,.01)); a*=1.-.78*o; ao*=1.-.5*o;
      a*=1.-.35*smoothstep(.5,.85,noise2(vec2(uv.x*2.,uv.y*.4)));
  } else if(k==11){ glow=vec3(1.,.02,.01)*(.12+uNight*p*.2); a=vec3(.25,.01,.01); }
  // the sea's own marks: damp, barnacles, weed
  if(vW.y<1.1&&k!=6){ float slow=(noise2(vW.xz*.31)-.5)*.16,y=vW.y+(noise2(vW.xz*2.1+vW.y*2.)-.5)*.2+slow;
      vec2 side=vec2(vW.x*.8+vW.z*.6,vW.y); vec4 q=textureGrad(tPics,vec3(side*1.55,5.),dFdx(side)*1.55,dFdy(side)*1.55); float fine=q.g*2.2;
    // the green and the black below it
    a*=mix(vec3(1.),vec3(.52,.5,.42),smoothstep(1.,.42,y)); float weed=smoothstep(.46,.16,y+(fine-.8)*.12);
      a=mix(a,mix(vec3(.05,.052,.018),vec3(.022,.026,.012),smoothstep(.25,.0,y))*(.35+fine),weed*.94);
    float shells=smoothstep(.72,.5,y)*smoothstep(.1,.36,y)*smoothstep(.62,1.05,fine)*.62; a=mix(a,vec3(.3,.275,.225)*(.35+fine*.75),shells);
      float wet=smoothstep(.45,.12,y); shine=max(shine,.035*wet); rough=mix(rough,.24,wet); }
  if(k!=6&&k!=7&&near>.01) n=normalize(mix(n,lean(n,vW,uv,l,RISE[l]),near)); ao*=mix(1.,.72+.4*h,near);
  float sun=max(dot(n,uSun),0.); if(sun>0.) sun*=sunPast(vW,n)*sunNear(vW,n);
#ifdef COVER
  if(vCov.w>vW.y){ vec2 o=uSun.xz/max(uSun.y,.02)*(vCov.w-vW.y); sun*=smoothstep(.95,1.03,abs(vCov.z+dot(vCov.xy,o))); // the deck overhead keeps the sun off
    // light thrown up by the water moves over the beams
    vec2 q=vW.xz*.7+n.xz*vW.y*.7; float w=noise2(q+vec2(uTime*.33,uTime*.21))+.5*noise2(q*2.1-vec2(uTime*.4,-uTime*.3)),r=1.-abs(w/1.5*2.-1.);
      glow+=a*uSunCol*max(uSun.y,.06)*pow(r,9.)*.24*exp(-max(vW.y,0.)*.13)*(1.-max(n.y,0.)); }
#endif
  vec3 c=a*(skyDiffuse(n)*ao+uSunCol*sun+lamps(vW,n))+glow; if(k==10) c+=a*uSunCol*max(-dot(n,uSun),0.)*.3*sunPast(vW,n); // cloth lets some through
  if(shine>.002){ float f=shine+(1.-shine)*pow(1.-max(dot(n,-v),0.),5.)*(1.-rough*.8); vec3 r=reflect(v,n);
      c=c*(1.-f)+f*ao*textureLod(tEnv,r,rough*6.).rgb; float e=mix(1400.,24.,sqrt(rough)); c+=uSunCol*sun*f*pow(max(dot(r,uSun),0.),e)*(e+8.)*.04;
      }
  gl_FragColor=vec4(haze(c,vW),1.); }`;

const VERT = /* glsl */ `
attribute vec4 col,ext; varying vec3 vW,vN,vTint; varying vec2 vUv; varying float vAo; flat varying vec3 vKind;
#ifdef COVER
attribute vec4 cov; varying vec4 vCov;
#endif
void main(){ vW=position; vN=normal; vUv=uv; vec3 q=col.rgb/255.; vTint=q*q; vAo=ext.y/255.; vKind=vec3(col.a,ext.x,ext.z);
#ifdef COVER
  vCov=cov;
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;

/** Reads the shape of small things from a texture: 32 triangles a row, two texels a corner. One draw call then holds things of any shape. See props.ts. */
const PROP = /* glsl */ `
uniform highp sampler2D tKit; attribute vec4 iA,iB,iC; // place and turn; size and which row; colour, pitch, a number of its own, extra light
vec3 three(float q){ return vec3(floor(q/65536.),mod(floor(q/256.),256.),mod(q,256.)); }
vec4 A,B; vec3 atWorld,upNormal;
void fetch(){ int i=gl_VertexID*2,row=int(iB.w+.5); A=texelFetch(tKit,ivec2(i,row),0); B=texelFetch(tKit,ivec2(i+1,row),0);
    vec3 q=A.xyz*iB.xyz,m=(three(A.w)/127.5-1.)/iB.xyz; float c=cos(iC.y),s=sin(iC.y); q=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z);
    m=vec3(m.x*c-m.y*s,m.x*s+m.y*c,m.z); c=cos(iA.w); s=sin(iA.w); atWorld=iA.xyz+vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c);
    upNormal=vec3(m.x*c-m.z*s,m.y,m.x*s+m.z*c); }`;
const PVERT =
  PROP +
  /* glsl */ `
varying vec3 vW,vN,vTint; varying vec2 vUv; varying float vAo; flat varying vec3 vKind;
void main(){ fetch(); vW=atWorld; vN=upNormal; vec3 e=three(B.w); float f=e.x,l=mod(f,8.),own=mod(floor(f/8.),2.),k=floor(f/16.);
    vKind=vec3(l,k,e.z); vAo=e.y/255.; vec3 q=three(B.z)/255.; vTint=q*q; if(own>.5){ vec3 w=three(iC.x)/255.; vTint*=w*w; }
    vUv=B.xy+iC.z*vec2(3.7,1.9); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;

const own = () => withShared({ tPics: pics, tLamp: lampMap });
export function staticMaterial(covered: boolean) {
  return new THREE.ShaderMaterial({ uniforms: own(), vertexShader: VERT, fragmentShader: FRAG, defines: covered ? { COVER: 1 } : {} });
}
/** For the small cube that the water mirrors: plain colours, no pictures. */
export function farMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: withShared({ tLamp: lampMap }),
    vertexShader:
      `attribute vec4 col,ext; varying vec3 vW,vN,vA; varying float vO; void main(){ vW=position; vN=normal; vec3 q=col.rgb/255.; vA=q*q;
          vO=ext.y/255.; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader:
      COMMON +
      `uniform sampler2D tLamp; varying vec3 vW,vN,vA; varying float vO; void main(){ vec3 n=normalize(vN);
          vec3 a=vA*mix(.35,1.,smoothstep(.1,.6,vW.y)); float l=uNight*.6*texture2D(tLamp,(vW.xz+MAP)/(2.*MAP)).r;
          gl_FragColor=vec4(haze(a*(skyDiffuse(n)*vO+uSunCol*max(dot(n,uSun),0.)*sunPast(vW,n)+vec3(1.,.72,.42)*l),vW),1.); }`,
  });
}
export function propMaterials(kit: THREE.Texture) {
  const u = { ...own(), tKit: { value: kit } };
  return {
    draw: new THREE.ShaderMaterial({ uniforms: u, vertexShader: PVERT, fragmentShader: FRAG }),
    depth: new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: PROP + 'void main(){ fetch(); gl_Position=projectionMatrix*viewMatrix*vec4(atWorld,1.); }',
      fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }',
    }),
  };
}
