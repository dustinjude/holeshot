// Fixed course dressing. One coloured mesh per static assembly, with no texture fetches.
import * as THREE from 'three';
import { hash, TAU } from '../race/core.generated.js';

type Point = [number, number, number];
const canvas = 0xf2e9d7, orange = 0xff4d22, steel = 0x958f83, black = 0x212427;

class Assembly {
  private pos: number[] = [];
  private rgb: number[] = [];
  private tint = new THREE.Color();

  quad(color: number, a: Point, b: Point, c: Point, d: Point) {
    this.tint.setHex(color);
    const {r,g,b: blue} = this.tint;
    this.pos.push(...a,...b,...c, ...a,...c,...d);
    for (let i = 0; i < 6; i++) this.rgb.push(r,g,blue);
  }

  // Axis-aligned rectangular section, including closed ends.
  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const x0=x-w/2, x1=x+w/2, z0=z-d/2, z1=z+d/2;
    const ring = (v:number): Point[] => [[x0,v,z0],[x1,v,z0],[x1,v,z1],[x0,v,z1]];
    const a=ring(y-h/2), b=ring(y+h/2);
    this.quad(color,a[0],a[1],a[2],a[3]);
    this.quad(color,b[3],b[2],b[1],b[0]);
    for (let i=0; i<4; i++) {
      const j=(i+1)%4;
      this.quad(color,a[i],b[i],b[j],a[j]);
    }
  }

  geometry() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3));
    g.computeVertexNormals();
    return g;
  }

  mesh() {
    return new THREE.Mesh(this.geometry(),new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  }
}

// A bowed trunk with a skirt of old leaves and a folded, irregular crown.
export function datePalm(tree: string) {
  const a=new Assembly();
  const bark=[0x665448,0x736153,0x594b42,0x8c7458];
  const ring=(y:number,r:number):Point[] => Array.from({length:7},(_,i)=>{
    const theta=i*TAU/7;
    return [r*Math.cos(theta)+7*(1-Math.cos(.018*y)), y,r*Math.sin(theta)];
  });
  let last=ring(-6,3.9);
  for (const [h,r] of [[6,2.7],[31,2.15],[59,1.7],[68,3.9],[74,2.5]]) {
    const next=ring(h,r);
    last.forEach((p,i)=>{
      const j=(i+1)%7;
      a.quad(bark[i%4],p,next[i],next[j],last[j]);
    });
    last=next;
  }
  for (let i=0; i<16; i++) {
    const theta=i*2.4, co=Math.cos(theta), si=Math.sin(theta);
    const span=i<4?12:i<13?26+hash(i,8,2)*7:17;
    const drop=i<4?25:i<13?12+hash(i,3,5)*9:1;
    const tone=new THREE.Color(tree).multiplyScalar(.44+hash(i,7,2)*.68);
    if (i<4) tone.lerp(new THREE.Color(0x8b683a),.72);
    const blade=(t:number, s:number):Point=>{
      const w=s*3.25*Math.sin(Math.PI*t);
      return [5+co*span*t-si*w,72+Math.sin(t*2.1)*16-drop*t*t-Math.abs(w)*.6,si*span*t+co*w];
    };
    for (let k=0; k<3; k++) {
      const l=k/3, r=(k+1)/3;
      for (const side of [-1,1]) {
        const color=tone.clone().multiplyScalar(side<0 ? .66 : 1).getHex();
        a.quad(color,blade(l,0),blade(l,side),blade(r-.037,side),blade(r,0));
      }
    }
  }
  return a.geometry();
}

// The waterside is +X. The canopies open toward the racing field.
export function paddock(bays: {x:number,y:number,z:number,id:number}[], ground:(x:number,z:number)=>number) {
  const a=new Assembly();
  const paints=[black,canvas,0xc83c21,black,0xd8d8cc,0x40515e];
  const shirts=[0xb74e2a,canvas,black,0x536065,0xbc8b50,0x454d63];
  for (const {x,y,z,id} of bays) {
    const roof=paints[id%paints.length], trim=roof===black?orange:black;
    const eave=y+23+hash(id,6,3)*3, half=22;
    // Contact shade underneath the tent, following the slope of the beach.
    const shadow=(dx:number,dz:number):Point=>[x+dx,ground(x+dx,z+dz)+.39,z+dz];
    a.quad(0x8b7457,shadow(-18,-18),shadow(-18,26),shadow(20,26),shadow(20,-18));
    a.quad(0xab916f,shadow(20,-18),shadow(20,26),shadow(28,26),shadow(28,-18));
    // Peaked membrane flares out at the valance.
    const square=(r:number,h:number):Point[]=>[[x-r,h,z-r],[x-r,h,z+r],[x+r,h,z+r],[x+r,h,z-r]];
    const peak=square(1.4,eave+12), mid=square(12,eave+4), edge=square(half,eave);
    for (let i=0; i<4; i++) {
      const j=(i+1)%4, [px,,pz]=edge[i];
      a.quad(roof,edge[i],edge[j],mid[j],mid[i]);
      a.quad(roof,mid[i],mid[j],peak[j],peak[i]);
      a.box(steel,px,y+10,pz,.72,30,.72);
    }
    a.quad(roof,peak[0],peak[1],peak[2],peak[3]);
    a.box(roof,x,eave-2,z,44,4,44);
    a.box(trim,x,eave-4,z,44.1,.82,44.1);
    // Valance tapes and contrasting corner panels.
    for (const sd of [-1,1]) {
      const Z=z+sd*15, X=x+22.14;
      a.quad(trim,[X,eave,Z],[X,eave-3.8,Z+sd*3],[X,eave-3.8,Z+sd*6],[X,eave,Z+sd*3]);
      a.box(trim,x+21.8,y+12,z+sd*22,1.3,18,1.3);
    }
    a.box(0x2c2928,x-21,y+9,z,1,24,43);
    a.box(0x484440,x,y+5,z,13,10,34);
    a.box(steel,x,y+10,z,14,1,35);
    // The trackside fence and fabric sail are set clear of the water.
    a.box(black,x+32,y+2,z,1.2,10,46);
    a.box(trim,x+32,y+7,z,1.5,.8,46);
    for (let i=0;i<3;i++) {
      const X=x+32.7, Z=z+(id%3-1)*10-9+i*5;
      a.quad(i===2?orange:canvas,[X,y,Z],[X,y+6,Z+4],[X,y+6,Z+7],[X,y,Z+3]);
    }
    if (id%2===0) {
      const X=x+29,Z=z-25;
      a.box(black,X,y+24,Z,.56,54,.56);
      const cloth=(h:number,w:number):Point=>[X+Math.sin(h*.15)*w*.17,y+h,Z+w];
      const sections=[[12,0],[18,8],[43,8],[48,7],[51,4],[52,0]];
      for (let k=1;k<sections.length;k++) {
        const [h0,w0]=sections[k-1], [h1,w1]=sections[k];
        a.quad(id%4===0?orange:canvas,cloth(h0,0),cloth(h1,0),cloth(h1,w1),cloth(h0,w0));
      }
      const ink=(h:number,w:number):Point=>[cloth(h,w)[0]+.45,y+h,Z+w];
      for (let h=29;h<38;h+=4) a.quad(black,ink(h,0),ink(h+2,0),ink(h+5,8),ink(h+3,8));
    }
    const people=3+Math.floor(hash(id,7,8)*4);
    for (let i=0;i<people;i++) {
      const X=x+16+hash(i,id,8)*12,Z=z-17+i*6.5;
      const H=y+13+hash(i,id,5)*4;
      const tee=shirts[(id+i)%shirts.length];
      const skin=hash(i,id,3)<.5?0x995d40:0xd39973;
      // Faceted waist, shoulders and head. The crowd faces the water.
      const section=(h:number,w:number,d:number):Point[]=>Array.from({length:5},(_,j)=>{
        const theta=TAU*j/5;
        return [X+d*Math.cos(theta),h,Z+w*Math.sin(theta)];
      });
      let ring=section(y+6,2,1.75);
      for (const [h,w,d,c] of [[H-1,3.1,1.87,tee],[H+.2,1.14,1.23,tee],
        [H+2.8,1.82,1.72,skin],[H+3.9,.42,.71,black]]) {
        const next=section(h,w,d);
        for (let k=0;k<5;k++) {
          const l=(k+1)%5;
          a.quad(c,ring[k],next[k],next[l],ring[l]);
        }
        ring=next;
      }
      const cap=hash(i,id,6)>.34;
      if (cap) a.box(tee,X+.74,H+3.2,Z,4.5,.84,3.16);
      for (const side of [-1,1]) {
        a.box(black,X,y+3,Z+side*1.12,1.8,9,1.38);
        const up=hash(i*side,id,72)>.76;
        const elbow=H+(up?1:-4), end=elbow+(up?4:-2);
        const Z0=Z+2*side,Z1=Z+(up?4.5:3)*side,Z2=Z+(up?5:2.5)*side;
        a.quad(tee,[X,H-2,Z0],[X,H-.9,Z0],[X+.4,elbow+.75,Z1],[X+.4,elbow-.85,Z1]);
        a.quad(skin,[X+.4,elbow,Z1-.67],[X+.4,elbow,Z1+.67],[X+2,end,Z2+.55],[X+2,end,Z2-.55]);
      }
    }
  }
  return a.mesh();
}

// Floating steel truss with reflective sleeves, all outside the lane.
export function gateFrame(span:number,h:number,right:boolean) {
  const a=new Assembly(), accent=right?0xffc12a:0xff4324;
  a.box(black,0,h+6,0,span*2+9,12,5);
  for (const side of [-1,1]) {
    const x=side*span;
    a.box(black,x,1,0,17,8,23);
    a.box(steel,x,5,0,17,1.3,23);
    a.box(accent,x,3,0,17.2,1.1,23.2);
    for (const d of [-1,1]) {
      a.box(black,x+d*3,h/2+3,0,1.8,h,5);
      a.box(accent,x*.86,h+(d<0 ? .35 : 11.65),0,span*.25,.75,5.4);
    }
    for (let j=0;j<10;j++) {
      const X=x+(j%2?3:-3), X1=2*x-X, Y=5+(h-5)*j/10, Y1=Y+(h-5)/10;
      a.quad(steel,[X-.8,Y,0],[X+.8,Y,0],[X1+.8,Y1,0],[X1-.8,Y1,0]);
    }
    a.box(accent,x,h*.67,0,8.2,h*.32,5.2);
    for (let j=0;j<3;j++) a.box(black,x,h*.63+4*j,0,8.38,2,5.4);
  }
  return a.mesh();
}
