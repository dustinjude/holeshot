// Apex competition bodywork. Geometry is in hull lengths, nose pointing along +X.
import * as T from 'three';
const TAU = 2 * Math.PI;
const {clamp} = T.MathUtils;
const C3 = value => new T.Color(value);
const mk = (width, height) => Object.assign(document.createElement('canvas'), {width, height});

export function factory40(s, maxAniso){
  const root=new T.Group(), groups={}, V=T.Vector3;
  root.name='Factory 40';
  const bars=new T.Group(); bars.position.x=.047; root.add(bars);
  const spec={bars:[.47,.24],paint:[.245,.083],abs:[.40,.086],eva:[.82,.01],metal:[.28,.61],vinyl:[.305,.019]};
  const hue=s.me?C3('#ef3d12'):C3(s.hull).lerp(C3('#192632'),.23);
  const edge=s.me?C3('#ff7622'):C3(s.trim).lerp(C3('#15202a'),.19);
  const red=hue.getHex(),verm=hue.clone().multiplyScalar(.76).getHex(),tangerine=edge.getHex(),orange=hue.clone().lerp(edge,.22).getHex(),
        white=0xfbf9ed, black=0x080c13, shadow=0x030609, steel=0x37414c,
        gun=0x1c2530, rubber=0x0f131b, seam=0x38404a, satin=0xaebfc8;
  const col=n=>new T.Color(n).toArray();
  const geom=k=>groups[k]||(groups[k]={p:[],c:[],uv:[],ix:[]});
  const point=(g,vec,c,uv=[0,0])=>{
    g.p.push(...vec.map(x=>x*.01));g.c.push(...col(c));g.uv.push(...uv);return g.p.length/3-1;
  };
  function strip(k,c,path,reverse=false){
    const g=geom(k);
    let last;
    for(let i=0;i<path.length;i++){
      const section=path[i], tone=typeof c==='function'?c(i):c;
      const x=point(g,section[0],tone,section[2]), y=point(g,section[1],tone,section[3]);
      if(last!=null){
        if(reverse)g.ix.push(last,last+1,x,x,last+1,y);
        else g.ix.push(last,x,last+1,x,y,last+1);
      }
      last=x;
    }
  }
  const quad=(k,c,a,b,d,e,rev=false)=>strip(k,c,[[a,e],[b,d]],rev);
  function plate(rows,palette,side,cap=true){
    const n=rows[0].length;
    for(let j=0;j<n-1;j++){
      const [m,c]=palette[j];
      strip(m,c,rows.map(r=>[r[j],r[j+1]]),side<0);
    }
    if(!cap)return;
    for(const i of [0,rows.length-1]){
      const a=rows[i],g=geom('abs'),c=i?gun:black;
      const mid=a.reduce((p,t)=>p.map((v,j)=>v+t[j]/n),[0,0,0]);
      const ct=point(g,mid,c);
      for(let j=0;j<n;j++){
        const p=point(g,a[j],c),q=point(g,a[(j+1)%n],c);
        if((i===0)===(side>0))g.ix.push(ct,p,q);else g.ix.push(ct,q,p);
      }
    }
  }
  function pin(k,c,a,b,r,r2=r,n=10,close=true){
    const A=new V(...a), B=new V(...b), D=B.clone().sub(A).normalize();
    const X=new V().crossVectors(D,Math.abs(D.y)<.92?new V(0,1,0):new V(1,0,0)).normalize();
    const Y=new V().crossVectors(D,X),g=geom(k),at=g.p.length/3;
    for(let j=0;j<n;j++){
      const d=X.clone().multiplyScalar(Math.cos(j*TAU/n)).addScaledVector(Y,Math.sin(j*TAU/n));
      point(g,A.clone().addScaledVector(d,r).toArray(),c);
      point(g,B.clone().addScaledVector(d,r2).toArray(),c);
      const i=at+2*j,t=at+2*((j+1)%n);
      g.ix.push(i,t,i+1,t,t+1,i+1);
    }
    if(close){
      for(let j=0;j<2;j++){
        const cap=point(g,j?b:a,c);
        for(let h=0;h<n;h++) point(g,g.p.slice(3*(at+2*h+j),3*(at+2*h+j)+3).map(x=>100*x),c);
        for(let h=0;h<n;h++){
          const v=cap+1+h,t=1+cap+(h+1)%n; if(j)g.ix.push(cap,v,t);else g.ix.push(cap,t,v);
        }
      }
    }
  }
  const both=f=>{for(const side of [-1,1])f(side);};
  // Sheer, deck, keel and breadth at the rub rail. A narrow raised rear
  // platform leaves the pump visible just below the grab bar.
  const stations=[
    [-49.2,10.2,12.2,13.6,8.9],[-48.7,12.1,12.1,13.8,7.4],[-46.5,14.35,11.9,14.2,2.6],
    [-42,15.4,11.7,14.5,1.2],[-37,16.1,11.6,15.4,.45],[-30,16.8,11.6,16.2,0],
    [-23,17.2,11.65,16.6,0],[-15,17.48,11.7,17,0],[-7,17.65,11.8,17.4,0],
    [-3,17.76,11.9,17.85,0],[1,17.9,12,18.8,.08],[5,18,12.1,20.45,.2],
    [10,17.9,12.25,21.9,.46],[15,17.5,12.4,22.15,.9],[20,16.75,12.6,21.7,1.63],
    [25,15.58,12.85,21.1,2.9],[30,13.8,13.1,20.65,4.27],[35,11.65,13.5,20.26,6.3],
    [40,8.93,13.95,19.96,8.6],[44,6.3,14.45,19.4,10.6],[47,4.0,15,18.99,12.8],
    [49,2.32,15.5,18.65,14.6],[49.8,.76,15.83,18.27,15.63],[50,.075,16.05,18,15.88]];
  const mix=(a,b,u)=>a+(b-a)*u;
  function sample(list,x){
    let i=1;while(i<list.length-1&&list[i][0]<x)i++;
    const a=list[i-1],b=list[i],t=clamp((x-a[0])/(b[0]-a[0]),0,1);
    return a.map((v,j)=>mix(v,b[j],t));
  }
  const panel=(x,t,sd,off=.02)=>{
    const [,w,r,h]=sample(stations,x);
    return [x,mix(r+1.28,h-.46,t),sd*(w*mix(.987,.902,t)+off)];
  };
  // High-resolution printed side kit. Draw once for both sides, compensating
  // for the opposite reading directions. Each racer's own number stays upright.
  const sheet=s.me?mk(1024,512):mk(512,256),ctx=sheet.getContext('2d');ctx.scale(sheet.width/2048,sheet.width/2048);
  const text=(v,x,y,w,h,fill)=>{
    ctx.fillStyle=fill;ctx.font="italic 800 "+h+"px 'Barlow Condensed',Arial,sans-serif";
    ctx.textBaseline='middle';ctx.textAlign='center';ctx.save();ctx.translate(x,y);
    ctx.scale(w/Math.max(1,ctx.measureText(v).width),1);ctx.fillText(v,0,0);ctx.restore();
  };
  const slant=(x,y,w,h,r,c)=>{
    ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);
    ctx.lineTo(x+w-r,y+h);ctx.lineTo(x-r,y+h);ctx.closePath();ctx.fill();
  };
  const ink='#0b1016',chalk='#f4f1e7',flame='#'+hue.getHexString();
  for(let i=0;i<2;i++){
    ctx.save();ctx.translate(0,i*310);
    ctx.fillStyle=flame;ctx.fillRect(0,0,2048,310);
    ctx.save();
    if(i){ctx.translate(2048,0);ctx.scale(-1,1);}
    slant(180,0,1180,310,320,ink);slant(376,0,315,310,270,'#232e39');
    slant(331,0,28,310,270,'#'+edge.getHexString());slant(390,0,48,310,270,flame);
    slant(625,0,612,310,125,chalk);
    slant(1266,0,46,310,217,flame);
    slant(1545,0,440,310,372,'#'+hue.clone().multiplyScalar(.82).getHexString());slant(1910,0,26,310,370,'#'+edge.getHexString());
    ctx.restore();
    text(''+s.num,i?1183:866,157,376,354,ink);
    text(s.me?'HOLESHOT':s.name.toUpperCase(),i?472:1576,149,560,120,chalk);
    ctx.restore();
  }
  ctx.fillStyle=ink;ctx.fillRect(0,620,2048,404);
  text(''+s.num,302,824,405,419,chalk);
  for(let i=0;i<3;i++)slant(724+69*i,672,46,126,42,flame);
  text('HOLESHOT',1395,744,858,150,chalk);
  text((s.name==='Dustin'?'D. CHARRIER':s.name.toUpperCase()),1164,914,835,126,chalk);
  text('H  /  '+s.num,1813,915,305,99,flame);
  const uv=(x,y)=>[x/2048,1-y/1024];
  both(sd=>{
    const keel=stations.map(([x,w,r,h,b])=>{
      const y=t=>mix(b,r,t), z=t=>sd*w*t;
      return [[x,b,0],[x,y(.27),z(.48)],[x,y(.29),z(.56)],[x,y(.41),z(.63)],
        [x,y(.65),z(.91)],[x,y(.73),z(.925)],[x,y(.77),z(.902)],[x,y(.91),z(.968)],
        [x,r,z(.992)],[x,r+.22,z(1.018)],[x,r+.95,z(1.018)],[x,r+1.28,z(.987)],
        [x,h-.46,z(.902)],[x,h,z(.847)],[x,h+.08,z(.806)],
        [x,h-.22,z(.772)],[x,x>4?h-.7:Math.min(h-.57,13.9+Math.max(0,x+3)*.54),z(.715)],
        [x,x>4?h-.56:Math.min(h-.51,14.05+Math.max(0,x+3)*.54),0]];
    });
    plate(keel,[['abs',gun],['abs',black],['abs',steel],['paint',black],['paint',red],
      ['paint',steel],['paint',gun],['paint',white],['abs',shadow],['eva',rubber],['abs',steel],
      ['paint',i=>i<5?verm:red],['paint',orange],['paint',red],['abs',black],['eva',black],['eva',rubber]],sd);
    const xs=(a,b)=>[a,...stations.map(v=>v[0]).filter(x=>x>a&&x<b),b];
    function label(a,b,y0,y1,u0,u1,t0,t1){
      strip('vinyl',0xffffff,xs(a,b).map(x=>{
        const u=mix(u0,u1,sd>0?(x-a)/(b-a):(b-x)/(b-a));
        return [panel(x,y0,sd,.065),panel(x,y1,sd,.065),uv(u,t1),uv(u,t0)];
      }),sd<0);
    }
    const base=sd>0?310:0;
    label(2,44,.006,.995,4,2044,base+3,base+307);
    label(-40,-18,.06,.94,661,2032,820,1012);
    strip('paint',tangerine,xs(-42,-6).map(x=>[panel(x,.07,sd),panel(x,.22,sd)]),sd<0);
    // Kick pads and raised ribs. Keep the outside channel clear for the boots.
    for(let i=0;i<22;i++){
      const x=-45+i*1.86, y=x<-37?13.99:14.13, w=sample(stations,x)[1];
      const z=sd*(x<-34?1.45:6.0);
      pin('eva',i%5?gun:steel,[x,y,z],[x+.58,y,sd*w*.702],.142,.156,5,false);
    }
    // Bolt-on sponsons with recessed adjusters.
    const spo=[-43,-41,-31,-22,-17].map((x,j)=>{
      const w=sample(stations,x)[1], y=[8.7,8.55,8.4,8.7,9.7][j], z=sd*(w*.94);
      const d=[.55,1.68,1.5,1,.18][j]*sd;
      return [[x,y-1,z-.5*sd],[x,y-1.4,z+d],[x,y-.85,z+d],[x,y+.1,z+.52*d],[x,y+.9,z],[x,y+.9,z-sd]];
    });
    plate(spo,[['abs',black],['paint',red],['abs',gun],['abs',black],['abs',gun]],sd);
    for(const x of [-40,-34,-29,-23]){
      const z=sd*sample(stations,x)[1]*.96;
      pin('metal',satin,[x,8.62,z],[x,8.62,z+sd*.27],.26,.24,6);
    }
  });
  // Bow and scoops. The facets follow an independent top line, leaving
  // a shadow gap between the intake lips and the red fenders.
  const hood=[[-2.8,16,21.7,5.6],[.1,16,24.8,8.9],[4.5,18,27.7,11.4],[8,19,29.4,12.1],
    [11,20,30.3,12.26],[14,20,30.55,12.3],[18,20,30.12,12.05],[23,19.65,28.87,11.7],
    [27,19.6,27.4,11.5],[32,19.35,25.5,10.5],[36,18.9,24.18,9.35],
    [40,18.8,22.8,7.35],[44,18.23,21.42,5.16],[47,18.15,20.13,2.9],[49,17.81,18.81,1.3]];
  function hoodRow([x,b,h,w],sd){
    const p=(z,y)=>[x,mix(b,h,y),sd*w*z];
    return [p(0,-.1),p(.91,0),p(.982,.24),p(1,.39),p(.95,.43),p(.84,.47),
      p(.84,.6),p(.927,.7),p(.953,.76),p(.864,.875),p(.636,.945),p(.575,.902),
      p(.51,.893),p(.477,.945),p(.39,.992),p(.325,1),p(0,1.004)];
  }
  both(sd=>{
    const hoodrows=hood.map(r=>hoodRow(r,sd));
    plate(hoodrows,[['abs',rubber],['paint',verm],['paint',orange],['abs',gun],['abs',shadow],
      ['eva',black],['abs',rubber],['paint',tangerine],['paint',red],['paint',red],['paint',verm],
      ['abs',black],['abs',steel],['paint',white],['paint',white],['paint',black]],sd);
    // Hatch seam, front fasteners, anodised trim and lower fairing.
    for(const x of [14,26,37]){
      const [,b,h,w]=sample(hood,x);
      const p=[x,b+(h-b)*.912,sd*w*.706], q=[x,p[1]+.09,p[2]+sd*.025];
      pin('metal',black,p,q,.291,.295,8);
      pin('metal',satin,q,[x,q[1]+.06,q[2]],.197,.175,6);
    }
    for(const j of [4,10])for(let k=8;k<16;k++){
      const pts=hoodrows[j];
      pin('abs',black,pts[k],pts[k+1],.056,.056,5,false);
    }
    // Adjustable air deflectors.
    for(let j=0;j<6;j++){
      const [x,b,h,w]=sample(hood,9+j*2.5);
      pin('abs',steel,[x,mix(b,h,.43),sd*w*.96],[x-1.28,mix(b,h,.71),sd*w*.942],.13,.16,6,false);
    }
    const ridge=[[-1,16.3,9.6],[2,18.2,13.8],[6,20,14.6],[10,21.26,14.5],[15,21.6,14],
      [23,21.05,13],[31,20.42,10.55],[39,19.75,7.36],[46,18.71,3.25]].map(([x,b,z],i)=>{
      const w=[.1,.45,.83,1,1,.93,.74,.55,.1][i], p=(j,y)=>[x,b+y*w,sd*(z+j*w)];
      return [p(-3.25,-.65),p(1.2,-.52),p(1.25,.08),p(.29,1.57),p(-.38,1.66),p(-2.26,.69),p(-3.25,-.65)];
    });
    plate(ridge,[['abs',gun],['paint',red],['paint',white],['paint',white],['paint',red],['abs',black]],sd);
    const rails=[[-39,14,17.5,4.9],[-35,14,20,6.7],[-27,14,21.5,7.3],[-20,14,20,7],
      [-12,14,19.7,6],[-7,14,20.1,5.9],[-2,14,21.8,6.3],[3,14.2,23.9,8.7],[7,17.1,24.3,9.4]];
    plate(rails.map(([x,b,t,w])=>[[x,b-.9,0],[x,b-.9,sd*w],[x,b+.7,sd*(w+.45)],
      [x,t-1,sd*w],[x,t-.33,sd*(w+.15)],[x,t,sd*w],[x,t,0]]),
      [['abs',black],['abs',shadow],['abs',gun],['paint',verm],['paint',red],['eva',rubber]],sd);
    // Two-level, narrowed competition saddle with contrast piping.
    const seat=[[-37.4,17.1,19.5,4.68],[-36.4,17,22.6,6.45],[-34.8,18,24,7.21],[-31,19,25,7.65],
      [-27,19,25.38,7.5],[-24,18.6,25.83,7],[-22.8,18.6,25.7,6.58],[-21.3,18.2,24.91,6.28],
      [-19.3,18.1,23.1,5.9],[-17.18,18.2,22.33,5.47],[-14.5,18.4,22.22,5.02],[-9,18.9,22.42,4.47],[-4,19.2,22.9,4.1],[0,20,23.86,3.28],[3,21,24.51,2.45]];
    const rows=seat.map(([x,b,h,w])=>{
      const p=(z,y)=>[x,mix(b,h,y),sd*w*z];
      return [p(0,0),p(.86,0),p(.963,.19),p(1,.46),p(.998,.64),p(.955,.79),p(.943,.821),p(.871,.903),p(.714,.963),p(.53,.99),p(.29,1),p(0,1.001)];
    });
    plate(rows,[['abs',black],['abs',rubber],['eva',black],['eva',gun],['eva',gun],['eva',red],['eva',black],['eva',gun],['eva',gun],['eva',i=>i<7?steel:rubber],['eva',i=>i<7?steel:rubber]],sd);
    for(let i=0;i<6;i++){
      const x=-34.7+i*1.79;
      const [,b,h,w]=sample(seat,x);
      pin('eva',gun,[x,h+.021,0],[x+.2,h-.02,sd*w*.51],.096,.103,6,false);
    }
    const flank=[[-36.8,14.3,16.8,5.77],[-33,14.4,17.6,7.42],[-28,14.6,18.2,7.73],[-22,15.5,17.4,7.51],[-18,16.6,16.91,7.17]];
    const stripe=(a,b,clr)=>strip('paint',clr,flank.map(([x,y,h,z])=>[[x,mix(y,h,a),z*sd],[x,mix(y,h,b),z*sd]]),sd<0);
    stripe(0,.16,red);stripe(.16,.81,black);stripe(.81,1,white);
    for(let j=0;j<4;j++){
      const x=-32+j*1.45;
      pin('abs',steel,[x,15.15,sd*7.8],[x+1.2,17.07,sd*7.86],.106,.135,5,false);
    }
    // Rear handholds, tower and race bars.
    const grip=[[-39,18,6],[-37.5,19.6,8],[-33,20.2,8.5],[-28,20.7,8.56],[-25,20,6.62]];
    for(let j=1;j<grip.length;j++){
      const at=i=>[grip[i][0],grip[i][1],sd*grip[i][2]];
      pin('abs',black,at(j-1),at(j),.56,.59,8);
    }
    pin('abs',black,[-39,18,0],[-39,18,sd*6],.6,.59,8);
    pin('bars',steel,[4.7,32.09,sd*1],[3.5,33.7,sd*6.9],.57,.48,9);
    pin('bars',satin,[3.5,33.7,sd*6.9],[2.58,33.85,sd*11.25],.47,.45,10);
    pin('bars',gun,[3.44,33.7,sd*7.05],[3.23,33.7,sd*8.1],1.01,.93,10);
    pin('bars',black,[3.23,33.7,sd*8.1],[2.33,33.85,sd*12.48],.704,.662,12);
    for(const z of [8.44,11.92,12.28])pin('bars',z>12?satin:verm,[4.88-z*.201,33.8,sd*z],[4.85-z*.201,33.8,sd*(z+.12)],.742,.742,10);
    pin('bars',steel,[3.45,33.7,sd*7.5],[5.5,33.8,sd*8.3],.22,.25,8);
    pin('bars',black,[5.5,33.8,sd*8.3],[4.24,33.36,sd*11.66],.26,.14,8);
    // Knurled rings and the end plug turn with each grip.
    for(let i=0;i<8;i++){
      const z=8.86+i*.38, x=4.89-z*.205;
      pin('bars',gun,[x,33.79,sd*z],[x-.02,33.79,sd*(z+.09)],.738,.738,10,false);
    }
    pin('bars',satin,[2.33,33.85,sd*12.47],[2.28,33.85,sd*12.65],.55,.46,10);
    const console=[[-.8,24.1,25.7,2.9],[1.4,23,31.5,3.65],[3.4,23,33.53,4.47],
      [5.6,24,33.8,4.24],[9,25,31.44,3.9],[12,26,31.01,5.3],[15,28,30.8,4.22]];
    plate(console.map(([x,b,h,w])=>[[x,b,0],[x,b,w*.8*sd],[x,h-1.4,w*sd],[x,h-.75,w*.97*sd],[x,h,w*.72*sd],[x,h,0]]),
      [['abs',black],['abs',gun],['paint',red],['abs',black],['abs',rubber]],sd);
    pin('metal',satin,[5,33.4,sd*2.64],[5,33.95,sd*2.64],.275,.27,6);
  });
  // Jet pump, jet nozzle and rear platform.
  pin('abs',black,[-43,7.4,0],[-48,7.4,0],4,3,20);
  pin('metal',steel,[-47.8,7.4,0],[-49.1,7.4,0],3.2,2.82,20);
  pin('metal',satin,[-49.1,7.4,0],[-49.65,7.4,0],2.82,2.74,20);
  pin('abs',shadow,[-49.65,7.4,0],[-49.71,7.4,0],2.41,2.41,20);
  for(const sd of [-1,1]){
    pin('metal',gun,[-46.5,10.8,sd*7.2],[-49.69,10.8,sd*7.2],.9,.84,10);
    pin('metal',satin,[-49.7,10.8,sd*7.2],[-49.76,10.8,sd*7.2],.67,.62,10);
    pin('abs',shadow,[-49.77,10.8,sd*7.2],[-49.82,10.8,sd*7.2],.51,.51,10);
  }
  // Foredeck number and stern lettering.
  strip('vinyl',0xffffff,[19,23,27,29.5].map(x=>{
    const [,b,h,w]=sample(hood,x), y=h+.095;
    const v=mix(628,1016,(x-19)/10.5);
    return [[x,y,-w*.324],[x,y,w*.324],uv(600,v),uv(5,v)];
  }),true);
  strip('vinyl',0xffffff,[[[-49.25,12.19,-8],[-49.25,13.55,-8],uv(661,807),uv(661,638)],
                         [[-49.25,12.19,8],[-49.25,13.55,8],uv(2000,807),uv(2000,638)]]);
  const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,maxAniso);
  let count=0;
  for(const [key,obj] of Object.entries(groups)){
    const geo=new T.BufferGeometry(),[roughness,metalness]=spec[key];
    geo.setAttribute('position',new T.Float32BufferAttribute(obj.p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(obj.c,3));
    if(key==='vinyl')geo.setAttribute('uv',new T.Float32BufferAttribute(obj.uv,2));
    geo.setIndex(obj.ix);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
    const M=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness,map:key==='vinyl'?tex:null,
      envMapIntensity:key==='eva'?.209:.404});
    M.name=key;
    if(key==='paint'||key==='vinyl')hsFinish(M);
    if(key==='eva'||key==='abs'){
      M.customProgramCacheKey=()=>'hs-weave-v1'+key;
      M.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panel=position;');
        shader.fragmentShader='varying vec3 panel;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
          vec2 p=vec2(panel.x+panel.y*.54,panel.z+panel.y*.96);
          float cover=1.-smoothstep(.0008,.0035,length(fwidth(p)));
          float weave=sin((p.x+p.y)*795.)*sin((p.x-p.y)*795.);
          gl_FragColor.rgb*=.95+.105*cover*weave;
          gl_FragColor.rgb*=.73+.27*smoothstep(.115,.21,panel.y);
          #include <tonemapping_fragment>`);
      };

    }
    const part=new T.Mesh(geo,M);part.name='Factory_'+key;
    if(key==='bars'){
      part.position.x=-bars.position.x;
      bars.add(part);
    }else root.add(part);
    count+=obj.ix.length/3;
  }
  return {root,bars,count,label:'Factory 40',on:true,flip:false,number:s.num,name:s.name,
    F:{barX:.029,barY:.355,seatTop:.224,floorY:.142,footZ:.104,gripZ:.10}};
}
function hsFinish(M){
  M.customProgramCacheKey=()=>'hs-factory-gloss-3';
  M.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 coat;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=position;');
    shader.fragmentShader='varying vec3 coat;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
      vec3 v=normalize(vViewPosition);
      vec3 a=inverseTransformDirection(reflect(-v,normal),viewMatrix);
      float edge=pow(1.-clamp(dot(normal,v),0.,1.),4.);
      float horizon=pow(max(0.,1.-abs(a.y-.074)),31.);
      vec3 below=vec3(.022,.066,.078);
      vec3 reflected=mix(below,vec3(.61,.56,.48),smoothstep(-.026,.12,a.y));
      reflected=mix(reflected,vec3(.29,.406,.504),smoothstep(.143,.685,a.y));
      vec3 paint=gl_FragColor.rgb;
      float wear=fract(52.982*fract(dot(floor(vec2(coat.x+.6*coat.z,coat.y+coat.z*.21)*1378.),vec2(.0671,.00584))));
      float ambient=.68+.32*smoothstep(.04,.205,coat.y);
      float seat=1.-.38*(1.-smoothstep(.096,.26,length(vec2(coat.x+.15,coat.z))))*(1.-smoothstep(.209,.263,coat.y));
      gl_FragColor.rgb=mix(paint*ambient*seat,reflected,.043+.183*edge)+vec3(.715,.783,.804)*(.085*horizon+.125*edge)+.013*(wear-.5);
      #include <tonemapping_fragment>`);
  };
}
