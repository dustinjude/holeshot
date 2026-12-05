// ---------- the new courses in 3D ----------
// Palettes and scenery for Plate One's seven courses (courses.js), and night. Joined after r3.js, so PAL3, G, Bld, C3 and
// g3Many are all there. g3Site calls g3Extra(S,P) once a course's land, trees and marks are built; for every older course
// it does nothing beyond clearing the night, so free play looks exactly as it did. Everything here is drawn from code and
// original: no real buildings, boats, brands or logos. It is built for phones: one merged mesh per kind of thing,
// instancing where a shape repeats, and no lights beyond the two every course already has.
PAL3.harbour={zen:'#4a86c2',hor:'#ece2cc',deep:'#0e5566',shal:'#3c9ea2',sand:'#cfc2a6',wet:'#a6977c',top:'#d9ceb4',tree:'#5f8a4a',rock:'#bcae94',far:'#cbbb9e',fog:.00036,cloud:.15,sun:[.2,.78,-.6],sunCol:'#fff1d6'};   // a white noon sky and heat haze
PAL3.olbia={zen:'#2a78c8',hor:'#d8e8ee',deep:'#0a4f70',shal:'#3fb4ba',sand:'#c9aa9c',wet:'#9d857a',top:'#b9a594',tree:'#4f6f3c',rock:'#c98a7a',far:'#8f8a94',fog:.0002,cloud:.3,sun:[-.35,.6,-.72]};
PAL3.quarry={zen:'#3a80d2',hor:'#e3edef',deep:'#1b6a5c',shal:'#52b8a2',sand:'#c2c49e',wet:'#8f9a70',top:'#6fa64a',tree:'#3a7232',rock:'#a3a28a',far:'#9fae6c',fog:.00024,cloud:.65,sun:[.4,.62,-.68]};
PAL3.jomtien={zen:'#3c5fa6',hor:'#f7d6a4',deep:'#17496e',shal:'#3f9aa6',sand:'#ecd9ac',wet:'#c7b080',top:'#5a8f4e',tree:'#2f7d3f',rock:'#7d8a70',far:'#86868c',fog:.00026,cloud:.45,sun:[.92,.17,-.22],sunCol:'#ffb46a',sunI:.56};  // the sun low over the sea
PAL3.toba={zen:'#3d78b8',hor:'#d5e1df',deep:'#113e4b',shal:'#33777a',sand:'#8c7f62',wet:'#5e5644',top:'#5f8f3e',tree:'#2d5a32',rock:'#6f6a5c',far:'#557d48',fog:.00028,cloud:.7,sun:[.3,.56,-.77]};
PAL3.basin={zen:'#2f74c4',hor:'#dcebee',deep:'#0e4f6a',shal:'#36a8b2',sand:'#cfc8b8',wet:'#9a958a',top:'#6f9a5a',tree:'#3f8a4a',rock:'#a8a49a',far:'#8fa0a8',fog:.00024,cloud:.55,sun:[.42,.6,.68]};
PAL3.stpete={zen:'#3485cf',hor:'#dbeef0',deep:'#165a72',shal:'#47b0b0',sand:'#efe4c4',wet:'#cdbf98',top:'#78a45e',tree:'#3f8a4a',rock:'#8a8f80',far:'#7f9a90',fog:.00024,cloud:.5,sun:[.45,.55,-.7]};
// the overhead view's colours, for phones without WebGL
ART.harbour={deep:'#145c6e',shal:'#4fb0b0',wet:'#a6977c',sand:'#cfc2a6',top:'#d9ceb4',tree:'#5f8a4a',kind:'palm',wind:.7,glint:115,trough:74};
ART.olbia={deep:'#0c5576',shal:'#5cc6c8',wet:'#9d857a',sand:'#c9aa9c',top:'#b9a594',tree:'#4f6f3c',kind:'canopy',wind:.5,glint:118,trough:72};
ART.quarry={deep:'#1f7262',shal:'#62c8b0',wet:'#8f9a70',sand:'#c2c49e',top:'#6fa64a',tree:'#3a7232',kind:'canopy',wind:.1,glint:96,trough:60};
ART.jomtien={deep:'#17496e',shal:'#5ab2bc',wet:'#c7b080',sand:'#ecd9ac',top:'#5a8f4e',tree:'#2f7d3f',kind:'palm',wind:.8,glint:125,trough:80};
ART.toba={deep:'#16485a',shal:'#4a8c8c',wet:'#5e5644',sand:'#8c7f62',top:'#5f8f3e',tree:'#2d5a32',kind:'canopy',wind:.9,glint:100,trough:76};
ART.basin={deep:'#0e4f6a',shal:'#4cb4bc',wet:'#9a958a',sand:'#cfc8b8',top:'#6f9a5a',tree:'#3f8a4a',kind:'palm',wind:.3,glint:100,trough:64};
ART.stpete={deep:'#165a72',shal:'#5cc0bc',wet:'#cdbf98',sand:'#efe4c4',top:'#78a45e',tree:'#3f8a4a',kind:'palm',wind:.4,glint:115,trough:70};

// how far a point is outside the lane (negative inside it), checked every third point of the path
function proGap(x,z){let d=1e9; for(let j=0;j<N;j+=3){const p=PATH[j], e=Math.hypot(p.x-x,p.y-z)-p.w; if(e<d) d=e;} return d;}
// the height of the ground at a point: the land blobs, or the plain behind a beach
function proGround(x,z){return Math.max(0,g3Ground(x,z),site.shore&&x<site.shore.x-600?14:0);}
// a flat ground plane, its own material so g3Clear throws it away with the course
function proPlane(S,col,cx,cz,w,d,y){
  const m=new T3.Mesh(new T3.PlaneGeometry(w,d),new T3.MeshLambertMaterial({color:col})); m.material.userData.own=true;
  m.rotation.x=-Math.PI/2; m.position.set(cx,y,cz); S.add(m); return m;
}
// a box turned to angle a about the vertical, centred at (x, y, z), sx long along a
function proBox(b,x,y,z,sx,sy,sz,a,col){
  const c=Math.cos(a), s=Math.sin(a), P=(u,v,w)=>[x+u*c-w*s,y+v,z+u*s+w*c], hx=sx/2, hy=sy/2, hz=sz/2;
  const q=[P(-hx,-hy,-hz),P(hx,-hy,-hz),P(hx,-hy,hz),P(-hx,-hy,hz),P(-hx,hy,-hz),P(hx,hy,-hz),P(hx,hy,hz),P(-hx,hy,hz)];
  b.quad(q[4],q[5],q[6],q[7],col); b.quad(q[0],q[1],q[5],q[4],col); b.quad(q[1],q[2],q[6],q[5],col); b.quad(q[2],q[3],q[7],q[6],col); b.quad(q[3],q[0],q[4],q[7],col);
}
// the centre of the course, to tell which side of a wall the water is on
function proMid(){return [(bx0+bx1)/2,(by0+by1)/2];}

// Quay walls, piers and breakwaters: a dressed stone block over every land blob that lies on one of the site's quay lines,
// so a gap the lane cut through a breakwater stays open. Lamp posts every so often along the top, and nav lights at
// the ends of each gap. Returns the blocks it laid, for whatever wants to stand along them.
function proQuays(S,lit,stone){
  const segs=site.quay||[], b=new Bld(), cap=stone.clone().lerp(C3('#ffffff'),.25), face=stone.clone().multiplyScalar(.72), pole=C3('#5d6468'), out=[];
  const onSeg=(x,y)=>{for(const q of segs){const ex=q[2]-q[0], ey=q[3]-q[1], l2=ex*ex+ey*ey, t=clamp(((x-q[0])*ex+(y-q[1])*ey)/l2,0,1); if(Math.hypot(q[0]+ex*t-x,q[1]+ey*t-y)<6) return q;} return null;};
  LAND.forEach((l,i)=>{
    const q=onSeg(l.x,l.y); if(!q) return;
    const a=Math.atan2(q[3]-q[1],q[2]-q[0]), d=l.r*2+12;
    proBox(b,l.x,-3,l.y,76,22,d,a,face); proBox(b,l.x,9,l.y,77,2.5,d+1,a,cap);
    out.push({x:l.x,z:l.y,a,r:l.r,i});
    if(i%4===0){proBox(b,l.x,25,l.y,1.6,30,1.6,a,pole); proBox(lit,l.x,41,l.y,5,2.2,5,a,C3('#ffe9b0'));}
  });
  // the ends of each gap: a short white light tower, red to one side and green to the other
  for(let k=1;k<out.length;k++){
    const A=out[k-1], B=out[k], g=Math.hypot(A.x-B.x,A.z-B.z);
    if(g>150&&g<700) for(const [E,col] of [[A,'#ff3b30'],[B,'#3bff6a']]){proBox(b,E.x,22,E.z,9,26,9,0,C3('#f2f2ee')); proBox(lit,E.x,38,E.z,7,6,7,0,C3(col));}
  }
  S.add(new T3.Mesh(b.done(),G.mat));
  return out;
}
// a moored boat's shape: a wooden dhow with a raised stern and a short mast, or a white motor yacht
function proDhow(){
  const b=new Bld(), w=C3('#8a5a32'), d=C3('#5d3a1f'), t=C3('#d8c6a0');
  b.wedge(-30,14,9,9,-3,8,-3,8,w); b.wedge(14,34,9,1,-3,8,0,12,w); b.wedge(-36,-30,7,9,-1,14,-3,8,w);
  b.box(-26,15,0,14,6,16,d); b.box(-6,8.5,0,36,1,15,t); b.box(4,30,0,1.4,46,1.4,d); b.limb([4,48,0],[24,14,0],1,1,d);
  return b.done();
}
function proYacht(){
  const b=new Bld(), w=C3('#f4f6f3'), g=C3('#2c3a44'), k=C3('#cfd5d8');
  b.wedge(-60,30,15,15,-4,10,-4,12,w); b.wedge(30,66,15,1.5,-4,12,4,14,w); b.box(-10,16,0,64,10,24,w); b.box(-10,17,0,62,4,24.4,g);
  b.box(-16,25,0,40,8,20,w); b.box(-14,26,0,36,3,20.4,g); b.box(-20,33,0,10,8,2,k);
  return b.done();
}
// a row of buildings along a line, each a box with a darker roof slab, in a set of colours
function proTown(b,x0,z0,x1,z1,n,dep,h0,h1,cols,seed){
  const a=Math.atan2(z1-z0,x1-x0), L=Math.hypot(x1-x0,z1-z0), w=L/n;
  for(let i=0;i<n;i++){
    const t=(i+.5)/n, x=x0+(x1-x0)*t, z=z0+(z1-z0)*t, h=h0+(h1-h0)*hash(i,1,seed), c=C3(cols[Math.floor(hash(i,2,seed)*cols.length)]);
    proBox(b,x,h/2,z,w*.92,h,dep*(.8+.4*hash(i,3,seed)),a,c); proBox(b,x,h+1.5,z,w*.95,3,dep*.9,a,c.clone().multiplyScalar(.7));
    // two rows of windows on the long face
    for(let f=1;f<=Math.min(4,Math.floor(h/26));f++) proBox(b,x,f*24,z,w*.8,4,dep*(.8+.4*hash(i,3,seed))+.6,a,C3('#3b4650'));
  }
}

// ----- each course's own things -----
function proHarbour(S,P,lit){
  const [cx,cz]=proMid(), stone=C3('#cbbd9e'), q=proQuays(S,lit,stone), pave=C3('#cdc3ad');
  // the paved quays beyond the walls
  proPlane(S,pave,1855,330-2600,12000,5200,8); proPlane(S,pave,1855,3750+2600,12000,5200,8);
  proPlane(S,pave,260-2600,2040,5200,3420,8); proPlane(S,pave,3450+2600,2040,5200,3420,8);
  // warehouses along the north and east quays, the old port's pastel blocks along the south, and a few glass towers
  const b=new Bld();
  proTown(b,400,180,3300,180,14,120,40,70,['#d9c8a8','#cdb894','#e2d6bc','#bfae8e'],11);
  proTown(b,3820,500,3820,3600,12,150,46,80,['#d9c8a8','#c9b48e','#e6dcc4'],13);
  proTown(b,400,3930,3300,3930,16,110,36,64,['#e8c9b0','#c9d8d0','#e6d7a4','#d6b8c4','#f0e6d0'],17);
  for(let i=0;i<7;i++){const x=-500-hash(i,1,19)*900, z=600+i*480, h=260+hash(i,2,19)*420; proBox(b,x,h/2,z,120,h,110,0,C3(i%2?'#7f98a8':'#5d7a8c')); proBox(b,x,h+4,z,90,8,80,0,C3('#c9d2d8'));}
  // gantry cranes on the east quay
  const cr=C3('#d0612f');
  for(const z of [900,1350,2600]){
    for(const dz of [-34,34]) for(const dx of [40,170]) b.limb([3450+dx,8,z+dz],[3450+dx,150,z+dz],5,5,cr);
    b.box(3500,152,z,320,10,80,cr); b.box(3560,170,z,60,26,40,C3('#e6e1d4'));
  }
  S.add(new T3.Mesh(b.done(),G.mat));
  // dhows moored along the inside of the quays, away from the lane
  const dh=[]; q.forEach((w,k)=>{
    if(hash(k,4,23)>.3) return;
    const nx=-Math.sin(w.a), nz=Math.cos(w.a), sg=(cx-w.x)*nx+(cz-w.z)*nz>0?1:-1, x=w.x+nx*sg*(w.r+26), z=w.z+nz*sg*(w.r+26);
    if(proGap(x,z)<70) return;
    dh.push({x,y:0,z,a:-w.a+(hash(k,5,23)<.5?0:Math.PI),sx:1});
  });
  const geo=dh.length?proDhow():null;
  for(const d of dh){const m=new T3.Mesh(geo,G.mat); m.rotation.y=d.a; S.add(m); G.bob.push({m,x:d.x,z:d.z,k:1});}
}
function proOlbia(S,P,lit){
  const stone=C3('#c9a598'), q=proQuays(S,lit,stone), b=new Bld();
  // the town along the quay at the head of the harbour: three and four storeys, pastel and granite
  proPlane(S,C3('#c3ad9c'),1525,150-2600,9000,5200,8);
  proTown(b,380,-20,2680,-20,18,120,44,96,['#e8c99c','#e3b0a0','#f0e2c0','#d8a48a','#c9b8a8','#efd8b0'],29);
  proTown(b,450,-260,2600,-260,12,140,60,120,['#d9b49a','#eadcc0','#c98a7a'],31);
  S.add(new T3.Mesh(b.done(),G.mat));
  // a ferry the size of a block alongside the east pier, yachts at anchor off the pier heads
  {const f=new Bld(), w=C3('#f4f6f3'), k=C3('#2c3a44'), r=C3('#1f4f8a');
   f.wedge(-170,130,30,30,-6,40,-6,44,w); f.wedge(130,190,30,3,-6,44,10,48,w); f.box(-20,8,0,300,6,60.4,r);
   f.box(-30,58,0,220,28,54,w); f.box(-30,60,0,218,6,54.6,k); f.box(-50,82,0,140,20,46,w); f.box(-50,84,0,138,5,46.6,k); f.box(-110,104,0,22,24,14,r);
   const m=new T3.Mesh(f.done(),G.mat); m.rotation.y=-Math.PI/2; S.add(m); G.bob.push({m,x:2900,z:2200,k:.4});}
  const yg=proYacht(), ySlots=[];
  for(const [x,z,a] of [[700,4500,.4],[2300,4650,2],[1500,4900,1.2]]) if(proGap(x,z)>120){
    const host=new T3.Group(), fb=new T3.Mesh(yg,G.mat);
    host.add(fb); host.rotation.y=a; S.add(host); G.bob.push({m:host,x,z,k:1});
    ySlots.push({host,fb});
  }
  if(ySlots.length&&typeof g3PropLoad==='function'){
    g3PropLoad('models/hub/marina-yacht/').then(src=>{
      if(G.site!==S) return;
      for(const sl of ySlots){const cl=src.clone(true); cl.scale.setScalar(11.5); cl.rotation.y=Math.PI/2; cl.position.y=-2.5; sl.host.add(cl); sl.fb.visible=false;}
    }).catch(()=>{});
  }
  // rows of mussel floats west of the west pier
  const fl=[]; for(let r=0;r<6;r++) for(let i=0;i<22;i++) fl.push({x:-150-r*70,y:1,z:900+i*90,a:0,sx:5,col:C3(i%3?'#2a2f33':'#d8382c')});
  g3Many(S,new T3.SphereGeometry(1,8,6),G.matI,fl);
  // Tavolara across the gulf: a sheer limestone island, a wall of rock rising straight out of the sea
  {const t=new Bld(), hor=C3(P.hor), rk=C3('#9a948c').lerp(hor,.45), tp=C3('#7d8a6a').lerp(hor,.45), x0=3200, z0=9800, L=5200, n=26, ys=[];
   for(let i=0;i<=n;i++){const u=i/n, e=Math.min(1,u*7,(1-u)*5); ys.push(e*(560+90*Math.sin(u*9)+60*Math.sin(u*23)));}
   for(let i=0;i<n;i++){const xa=x0+L*i/n, xb=x0+L*(i+1)/n; t.tri3([xa,-10,z0],[xb,-10,z0],[xb,ys[i+1],z0],rk,rk,tp); t.tri3([xa,-10,z0],[xb,ys[i+1],z0],[xa,ys[i],z0],rk,tp,tp);}
   S.add(new T3.Mesh(t.done(),G.matBack));}
}
function proQuarry(S,P){
  const segs=site.shoreSegs||[], [cx,cz]=proMid(), lawn=C3(P.top);
  // lawns round the lake, the plain beyond: maize and sunflowers in strips
  // (four planes outside the shore line, so the lake itself stays open)
  {const gl=lawn.clone().lerp(C3(P.sand),.2), xs=segs.map(q=>q[0]), ys=segs.map(q=>q[1]), X0=Math.min(...xs)+60, X1=Math.max(...xs)-60, Y0=Math.min(...ys)+60, Y1=Math.max(...ys)-60, F=6000;
   proPlane(S,gl,(X0+X1)/2,Y0-F/2,X1-X0+2*F,F,16); proPlane(S,gl,(X0+X1)/2,Y1+F/2,X1-X0+2*F,F,16);
   proPlane(S,gl,X0-F/2,(Y0+Y1)/2,F,Y1-Y0,16); proPlane(S,gl,X1+F/2,(Y0+Y1)/2,F,Y1-Y0,16);}
  const b=new Bld(), fields=['#c9b23a','#7f9a3e','#e0c23a','#8aa04a','#b8a04a'];
  for(let i=0;i<10;i++){const r=5200+i*900; for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) proBox(b,cx+dx*r,15+i*.1,cz+dz*r,dx?900:12000,1,dx?12000:900,0,C3(fields[(i+(dx+2)*3+dz)%fields.length]));}
  S.add(new T3.Mesh(b.done(),G.mat));
  // poplar windbreaks behind the shore, tall and narrow
  const pop=new Bld(), leaf=C3(P.tree); pop.geo(new T3.CylinderGeometry(.05,.08,.4,5,1,true),C3('#5a4a36'),0,.2,0); pop.geo(new T3.IcosahedronGeometry(.5,1),leaf,0,1.35,0,.32,1.2,.32);
  const list=[];
  segs.forEach((q,s)=>{
    const L=Math.hypot(q[2]-q[0],q[3]-q[1]), nx=-(q[3]-q[1])/L, nz=(q[2]-q[0])/L, sg=(cx-q[0])*nx+(cz-q[1])*nz>0?-1:1;
    for(let t=0;t<L;t+=58){const x=q[0]+(q[2]-q[0])*t/L+nx*sg*260, z=q[1]+(q[3]-q[1])*t/L+nz*sg*260; list.push({x,y:16,z,a:0,sx:46+hash(s,Math.round(t),37)*14});}
  });
  g3Many(S,pop.done(),G.mat,list);
  // parasols and a food stand on the south lawn, by the start
  const um=[], f=PATH[0];
  for(let i=0;i<26;i++){const x=f.x-300+hash(i,1,39)*1400, z=4140+hash(i,2,39)*120; um.push({x,y:16+Math.max(0,g3Ground(x,z)-16),z,a:0,sx:1,col:C3(TENTS[i%TENTS.length])});}
  g3Many(S,g3Umb(),G.matI,um);
  {const k=new Bld(); proBox(k,0,12,0,60,24,30,0,C3('#f4f6f3')); proBox(k,0,26,0,70,4,40,0,C3('#d8382c')); proBox(k,0,14,15.5,50,8,1,0,C3('#3b4650'));
   const m=new T3.Mesh(k.done(),G.mat); m.position.set(f.x+500,16+Math.max(0,g3Ground(f.x+500,4200)-16),4200); S.add(m);}
}
function proJomtien(S,P,lit){
  // condo towers behind the beach road, white and pastel, with balcony bands
  const b=new Bld(), sx=site.shore.x;
  for(let i=0;i<16;i++){
    const x=sx-700-hash(i,1,41)*1600, z=-200+i*360+hash(i,2,41)*120, h=180+hash(i,3,41)*360, w=90+hash(i,4,41)*60, c=C3(['#f4f2ea','#e8e0d0','#f0d8c0','#d8e4e8'][i%4]);
    proBox(b,x,h/2,z,w,h,w*.8,0,c);
    for(let f=24;f<h;f+=30) proBox(b,x,f,z,w+3,3,w*.8+3,0,C3('#9aa6ae'));
  }
  // lamps along the beach road
  for(let z=-300;z<5400;z+=220){proBox(b,sx-610,26,z,1.6,26,1.6,0,C3('#5d6468')); proBox(lit,sx-610,40,z,5,2.4,5,0,C3('#ffe2a0'));}
  S.add(new T3.Mesh(b.done(),G.mat));
}
// A Batak house: a timber body on stilts under a saddle roof whose ridge sweeps up at both ends, the gables carved in
// red, white and black. It points along x.
function proBatak(){
  const b=new Bld(), wood=C3('#4a3020'), red=C3('#8b1e2d'), wht=C3('#efe8dc'), blk=C3('#181412'), roof=C3('#3a3530');
  for(const x of [-11,0,11]) for(const z of [-6,6]) b.box(x,4,z,2.2,8,2.2,wood);
  b.box(0,13,0,28,10,15,wood); b.box(0,15.5,0,28.6,2.6,15.6,red); b.box(0,17.3,0,28.8,1,15.8,wht); b.box(0,11,0,28.6,1.2,15.6,blk);
  const n=10, R=x=>30+13*Math.pow(x/24,2), E=x=>18.5+5*Math.pow(x/19,2);
  for(let i=0;i<n;i++){
    const xa=-24+48*i/n, xb=-24+48*(i+1)/n, ea=xa*19/24, eb=xb*19/24;
    for(const z of [-12,12]) b.quad([xa,R(xa),0],[xb,R(xb),0],[eb,E(eb),z],[ea,E(ea),z],roof);
  }
  // the gables, carved
  for(const sg of [-1,1]){const r=[sg*24,R(24),0], a=[sg*19,E(19),-12], c=[sg*19,E(19),12], m=[sg*20.5,E(19)+5,0]; b.tri(r,a,c,red); b.tri(m,[sg*20.6,E(19)+1,-7],[sg*20.6,E(19)+1,7],wht); b.tri([sg*21,E(19)+9,0],[sg*21,E(19)+6,-3],[sg*21,E(19)+6,3],blk);}
  return b.done();
}
function proToba(S,P,lit){
  // the caldera's walls all round, steep and green with gold where the grass has dried
  const [cx,cz]=proMid(), hor=C3(P.hor), b=new Bld(), M=180, R=7600;
  for(let i=0;i<M;i++){
    const a0=i/M*TAU, a1=(i+1)/M*TAU, h=a=>560+260*Math.sin(a*3+1)+140*Math.sin(a*7+.5)+60*Math.sin(a*17), c0=C3(hash(i,1,43)>.6?'#a59a52':'#4f7a42').lerp(hor,.5), c1=C3('#6f8a5a').lerp(hor,.62);
    b.tri3([cx+Math.cos(a0)*R,-12,cz+Math.sin(a0)*R],[cx+Math.cos(a1)*R,-12,cz+Math.sin(a1)*R],[cx+Math.cos(a1)*R,h(a1),cz+Math.sin(a1)*R],c0,c0,c1);
    b.tri3([cx+Math.cos(a0)*R,-12,cz+Math.sin(a0)*R],[cx+Math.cos(a1)*R,h(a1),cz+Math.sin(a1)*R],[cx+Math.cos(a0)*R,h(a0),cz+Math.sin(a0)*R],c0,c1,c1);
  }
  S.add(new T3.Mesh(b.done(),G.matBack));
  // villages of Batak houses along the shore, family tombs with little roofs in the fields, a white church
  const sx=site.shore.x, hs=[], tb=[];
  for(let i=0;i<34;i++){
    const x=sx-160-hash(i,1,47)*900, z=-200+hash(i,2,47)*4700, y=proGround(x,z);
    if(y<2||proGap(x,z)<60) continue;
    (i%4===3?tb:hs).push({x,y,z,a:Math.PI/2+(hash(i,3,47)-.5)*.5,sx:i%4===3?.55:1});
  }
  const hg=proBatak(); g3Many(S,hg,G.mat,hs); g3Many(S,proBatak(),G.mat,tb);
  const c=new Bld(), w=C3('#f4f2ea'), x=sx-700, z=1500, y=proGround(x,z);
  c.box(x,y+22,z,90,44,48,w); c.box(x-55,y+45,z,24,90,24,w); c.geo(new T3.ConeGeometry(17,44,4),C3('#8b1e2d'),x-55,y+112,z); c.geo(new T3.ConeGeometry(52,26,4),C3('#5f3a2a'),x,y+57,z,1,1,.65);
  // a painted double-deck ferry tied up off the start
  const f=new Bld(), hull=C3('#2b7fd9'), top=C3('#f2b824'), wd=C3('#efe8dc');
  f.wedge(-50,30,13,13,-3,8,-3,9,hull); f.wedge(30,56,13,1.5,-3,9,3,11,hull); f.box(-6,15,0,80,12,24,wd); f.box(-6,22,0,84,2,28,top); f.box(-10,29,0,64,12,22,wd); f.box(-10,36,0,68,2,26,C3('#d8382c'));
  S.add(new T3.Mesh(c.done(),G.mat));
  const p0=PATH[0], fx=sx+250, fz=p0.y+400; if(proGap(fx,fz)>60){const m=new T3.Mesh(f.done(),G.mat); m.rotation.y=Math.PI/2; S.add(m); G.bob.push({m,x:fx,z:fz,k:1});}
}
function proBasin(S,P,lit){
  // the old stadium: one long grandstand of raked concrete along the east side of the basin, its folded-plate roof
  // cantilevered out over the seats, its walls painted over end to end
  const seg=(site.quay||[])[0]; if(!seg) return;
  const x0=seg[0]+58, z0=seg[1]+300, z1=seg[3]-300, L=z1-z0, b=new Bld(), con=C3('#c9c6bc'), con2=C3('#a19e96'), seat=C3('#e8e6de'), people=[];
  const paint=['#ff4fa3','#38c6f4','#ffc62a','#9be23c','#7a5cff','#ff6a3c','#1fd1b0','#f4f6f3'];
  proQuays(S,lit,con2);
  // the front wall at the water's edge, painted in blocks
  for(let z=z0-40;z<z1+40;z+=36) proBox(b,x0,9,z+18,4,20,36,0,C3(paint[Math.floor(hash(Math.round(z),1,53)*paint.length)]).lerp(con,.25));
  for(let k=0;k<12;k++){
    const x=x0+12+k*20, y=14+k*10;
    proBox(b,x,y-5,(z0+z1)/2,20,10,L,0,k%4===3?con2:con);
    proBox(b,x+3,y+1.5,(z0+z1)/2,14,3,L,0,seat);
    for(let z=z0+10;z<z1-10;z+=17){if(hash(Math.round(z),k,59)<.35) continue; people.push({x:x+2,y:y+3,z,a:0,sx:1,col:C3(paint[Math.floor(hash(Math.round(z),k,61)*paint.length)])});}
  }
  const xb=x0+12+12*20, top=14+12*10;
  proBox(b,xb+6,top/2,(z0+z1)/2,12,top+30,L+60,0,con2);
  // graffiti on the back wall and the end walls, big blocks of colour
  for(let z=z0;z<z1;z+=60) proBox(b,xb+12.5,20+hash(Math.round(z),2,53)*60,z+30,1,20+hash(Math.round(z),3,53)*40,40+hash(Math.round(z),4,53)*30,0,C3(paint[Math.floor(hash(Math.round(z),5,53)*paint.length)]));
  for(const zz of [z0-30,z1+30]) for(let k=0;k<6;k++) proBox(b,x0+40+k*40,20+k*14,zz,36,20,1.5,0,C3(paint[(k+(zz>z0?3:0))%paint.length]));
  // the folded-plate roof, on raking columns from the back wall
  const ry=top+40, rx0=x0+30, rx1=xb+10, per=110;
  for(let z=z0;z<z1;z+=per){
    const za=z, zm=z+per/2, zc=Math.min(z1,z+per);
    b.tri([rx1,ry,za],[rx0,ry-10,za],[rx0,ry+12,zm],con); b.tri([rx1,ry,za],[rx0,ry+12,zm],[rx1,ry+16,zm],con);
    b.tri([rx1,ry+16,zm],[rx0,ry+12,zm],[rx0,ry-10,zc],con2); b.tri([rx1,ry+16,zm],[rx0,ry-10,zc],[rx1,ry,zc],con2);
    b.limb([xb,top+30,za],[rx1,ry,za],5,5,con2);
    proBox(lit,rx0+2,ry-12,zm,6,3,40,0,C3('#fff6d8'));
  }
  proPlane(S,C3('#8a9a7a'),seg[0]+2900,(seg[1]+seg[3])/2,5600,12000,8);
  S.add(new T3.Mesh(b.done(),G.mat));
  {const p=new Bld(); p.box(0,4.2,0,3.4,8.4,2.6,C3('#ffffff')); p.box(0,10.2,0,2.6,2.6,2.6,C3('#c9a184')); g3Many(S,p.done(),G.matI,people);}
  // palms at the ends of the stand
  const pl=[]; for(let i=0;i<10;i++){const z=i<5?z0-120-i*70:z1+120+(i-5)*70; pl.push({x:x0+60+hash(i,1,67)*160,y:8,z,a:hash(i,2,67)*TAU,sx:30+hash(i,3,67)*10});}
  g3Many(S,g3Tree('palm',C3(P.tree)),G.mat,pl);
}
function proStpete(S,P,lit){
  // lamps along the pier, the city's low towers behind the beach
  const b=new Bld(), pier=(site.marks||[]).find(m=>m.t==='pier');
  if(pier) for(let x=pier.x+30;x<pier.x2-40;x+=70) for(const z of [-14,14]){b.box(x,30,pier.y+z,1.4,22,1.4,C3('#5d6468')); proBox(lit,x,42,pier.y+z,4,2,4,0,C3('#ffe9b0'));}
  for(let i=0;i<9;i++){const x=site.shore.x-900-hash(i,1,71)*900, z=1200+i*420, h=90+hash(i,2,71)*220; proBox(b,x,h/2,z,110,h,90,0,C3(['#e8e4da','#cfd8dc','#f0e0c8'][i%3]));}
  S.add(new T3.Mesh(b.done(),G.mat));
}
const PRO3={harbour:proHarbour,olbia:proOlbia,quarry:proQuarry,jomtien:proJomtien,toba:proToba,basin:proBasin,stpete:proStpete};

// Weather that a condition brings with it: grey storm light over the quarry, a hard clear sky for the maestrale.
function proSky(P){
  const u=G.u;
  if(site.cond==='storm'){u.uZen.value.set('#56626e'); u.uHor.value.set('#a9b0b2'); u.uCloud.value=1; u.uSunCol.value.set('#c9ccd0'); G.sunL.intensity=.48; G.hemi.intensity=.64; if(G.rimL) G.rimL.intensity=.22; G.fog.color.set('#a9b0b2'); G.fog.density=u.uFogD.value=P.fog*1.5; G.r.setClearColor(G.fog.color,1);}
  else if(site.cond==='maestrale'){u.uZen.value.set('#1c66c4'); u.uCloud.value=.1; G.fog.density=u.uFogD.value=P.fog*.7;}
}

function g3Extra(S,P){
  G.night=false; G.proLit=null;
  const f=PRO3[site.id]; if(!f) return;               // the eleven old courses are left exactly as they were
  const lit=new Bld();
  f(S,P,lit);
  if(lit.p.length){
    // lamp heads and nav lights: dim by day, lit at night (g3Night)
    const m=new T3.Mesh(lit.done(),new T3.MeshBasicMaterial({vertexColors:true,color:0x8a8a84})); m.material.userData.own=true; S.add(m); G.proLit=m;
  }
  proSky(P);
  if(site.night) g3Night(true);
}

// Night: a dark sky and fog, the sun swapped for a pale moon, the land and skis lit low, the lamps and nav lights on.
// g3Site sets every course up by day, so loading a course always clears it; g3Night(false) puts the day back by hand.
function g3Night(on){
  if(!G.on||!G.P) return;
  const P=G.P, u=G.u; G.night=!!on;
  if(on){
    u.uZen.value.set('#03070f'); u.uHor.value.set('#142033'); u.uDeep.value.set('#04141c'); u.uShal.value.set('#0d3038');
    u.uSun.value.set(-.35,.42,.6).normalize(); u.uSunCol.value.set('#7f93b8'); u.uCloud.value=-1;
    G.fog.color.set('#142033'); G.fog.density=u.uFogD.value=P.fog*1.6; G.r.setClearColor(G.fog.color,1);
    G.sunL.position.copy(u.uSun.value); G.sunL.color.set('#8fa6cc'); G.sunL.intensity=.38; G.hemi.intensity=.36; G.hemi.groundColor.set('#0d2030');
    if(G.rimL){G.rimL.position.set(-u.uSun.value.x,.55,-u.uSun.value.z).normalize(); G.rimL.color.set('#3b6fa8'); G.rimL.intensity=.22;}
  }else{
    u.uDeep.value.set(P.deep); u.uShal.value.set(P.shal); u.uZen.value.set(P.zen); u.uHor.value.set(P.hor);
    u.uSun.value.set(P.sun[0],P.sun[1],P.sun[2]).normalize(); u.uFogD.value=P.fog; u.uCloud.value=P.cloud;
    G.fog.color.set(P.hor); G.fog.density=P.fog; G.r.setClearColor(G.fog.color,1);
    G.sunL.position.copy(u.uSun.value); u.uSunCol.value.set(P.sunCol||'#fff2d8'); G.sunL.color.set(P.sunCol||'#fff2d8'); G.sunL.intensity=(P.sunI||.6)*1.42; G.hemi.intensity=(P.hemiI||.66)*1.08; G.hemi.groundColor.set(P.shal).lerp(C3('#ffffff'),.35);
    if(G.rimL){G.rimL.position.set(-u.uSun.value.x,.48,-u.uSun.value.z).normalize(); G.rimL.color.set('#a8e4ff'); G.rimL.intensity=.36;}
  }
  if(G.proLit) G.proLit.material.color.set(on?0xffffff:0x8a8a84);
  if(G.backdrop) G.backdrop.material.color.set(on?0x182538:0xffffff);
}
