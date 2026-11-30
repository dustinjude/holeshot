const designs={
  operator: ['#aa7057','#dbdbcc','#25535b','#493e53','#ffce82','bun','dress',1.14,.93],
  mapper:   ['#cb946a','#322d37','#df8546','#354a57','#8ae2cb','part','bag',.88,1.04],
  bender:   ['#84513e','#31333e','#426578','#554439','#ff9875','wrap','apron',1.12,1.01],
  puppeteer:['#c78c69','#28232a','#794a68','#242337','#ecd269','wave','cape',.87,1.09],
  pilot:    ['#996043','#332a30','#1f626c','#263c50','#ffbc48','braid','vest',1.04,1.04],
  tuner:    ['#ab7759','#aaa39b','#a5563d','#314250','#bbd8c8','bald','overalls',1.19,.95],
  tracer:   ['#d99d78','#362d37','#497e78','#403d50','#ffc28b','bob','smock',.91,.98],
  illusionist:['#a56950','#793752','#973d5c','#472c48','#f4ca90','fan','tails',.92,1.07],
  cook:     ['#ad7856','#4a322c','#e7cba1','#46453e','#9cd7c1','scarf','apron',1.22,.95],
  pickler:  ['#c89875','#d3c2a1','#5c7150','#3a4647','#ffbd70','cap','bag',1.03,.94],
  printer:  ['#804934','#282430','#ad604a','#383643','#a8dacf','coils','smock',1.02,1.02],
  postman:  ['#cf906d','#554544','#e0b277','#45445b','#ed91a2','part','waistcoat',.96,1.07],
  caller:   ['#996951','#282230','#864e70','#293e54','#e4b45a','crop','chair',1.04,1],
  coach:    ['#885641','#aeabb0','#447463','#444554','#ffd58f','puff','track',1.12,1.01],
  weigher:  ['#d39872','#654034','#805345','#303f4b','#eade79','helmet','vest',1.06,.98],
  launch:   ['#9a6851','#453833','#3b637d','#574e47','#f2b46c','beanie','coat',.96,1.12],
};
const ink='#302830',cream='#f5debf',metal='#8b9998';
const meshCache=new Map();
export function residentModel(style){
  if(meshCache.has(style))return meshCache.get(style);
  const [skin,hair,shirt,pants,accent,cut,outfit,width,height]=designs[style];
  const faces=[],seat=outfit==='chair',hip=seat?47:78,waist=hip+12,shoulder=hip+46,chin=shoulder+9,eye=chin+13;
  const face=(points,color)=>faces.push({points:points.map(([x,y,z])=>[x,y*height,z]),color});
  const loft=(rows,color,sides=10)=>{
    const rings=rows.map(([y,rx,rz,cx=0,cz=0])=>Array.from({length:sides},(_,index)=>{const angle=(index+.5)*2*Math.PI/sides;return [cx+rx*Math.sin(angle),y,cz+rz*Math.cos(angle)];}));
    for(let row=1;row<rings.length;row++)for(let index=0;index<sides;index++){const next=(index+1)%sides;face([rings[row-1][index],rings[row-1][next],rings[row][next],rings[row][index]],color);}
    face([...rings[0]].reverse(),color);face(rings.at(-1),color);
  };
  const oval=(x,y,z,rx,ry,rz,color)=>loft([[-1,.08],[-.74,.67],[-.26,.97],[.34,.94],[.78,.62],[1,.08]].map(([level,radius])=>[y+ry*level,rx*radius,rz*radius,x,z]),color);
  const panel=(points,color)=>face(points,color);
  const bar=(from,to,rad,color,end=rad)=>{
    const dir=to.map((v,index)=>v-from[index]),len=Math.hypot(...dir),axis=dir.map(v=>v/len),xz=Math.hypot(axis[0],axis[2]);
    const across=xz?[axis[2]/xz,0,-axis[0]/xz]:[1,0,0];const perp=[axis[1]*across[2],axis[2]*across[0]-axis[0]*across[2],-axis[1]*across[0]];
    const rim=(point,radius)=>Array.from({length:8},(_,index)=>point.map((v,dim)=>v+radius*(across[dim]*Math.cos(index*Math.PI/4)+perp[dim]*Math.sin(index*Math.PI/4))));
    const bottom=rim(from,rad),top=rim(to,end);for(let index=0;index<8;index++){const next=(index+1)%8;face([bottom[index],top[index],top[next],bottom[next]],color);}face(top,color);face(bottom,color);
  };
  const box=(x,y,z,rx,ry,rz,color)=>{const layer=dy=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([dx,dz])=>[x+rx*dx,y+dy*ry,z+rz*dz]);const bot=layer(-1),top=layer(1);for(let side=0;side<4;side++){const next=(side+1)%4;face([bot[side],top[side],top[next],bot[next]],color);}face(top,color);face(bot,color);};
  for(const side of [-1,1]){
    const stride=['pilot','coach','puppeteer'].includes(style)?5:style==='postman'?-2:0;
    const thigh=[side*9,hip,0],knee=[side*(10+stride*.4),44,seat?25:side*(2+stride)],ankle=[side*(11+stride),10,seat?27:side*(3+stride)];
    bar(thigh,knee,8.5*width,pants,6.8);bar(knee,ankle,6.8,pants,4.8);oval(ankle[0],6,ankle[2]+4,6.6,5.7,11,ink);
  }
  if(seat){
    box(0,46,-1,17,3,15,ink);box(0,64,-15,17,17,2,shirt);
    for(const side of [-1,1]){const x=side*21;for(let index=0;index<16;index++){const wheel=angle=>[x,27+26*Math.sin(angle),-4+26*Math.cos(angle)];const first=wheel(index*Math.PI/8);bar(first,wheel((index+1)*Math.PI/8),2.4,ink);if(index%2===0)bar([x,27,-4],first,.7,metal);}bar([x,40,1],[x,8,28],2,metal);oval(x,6,28,2.7,5,5,ink);}
  }
  const bust=17*width;
  loft([[hip-4,14*width,9],[waist,13.5*width,9],[shoulder-14,bust,11],[shoulder-3,bust+2,9],[shoulder,9,7]],shirt);
  for(const side of [-1,1]){
    const upper=[side*bust,shoulder-4,0],elbow=[side*(bust+5),waist+10,2],hand=[side*(bust+3),waist+(side===1?2:-8),side===1?14:6];
    if(side===-1){
      if(style==='operator'||style==='pilot'){elbow.splice(0,3,-bust-10,shoulder-18,5);hand.splice(0,3,-12,eye-1,0);}
      if(style==='puppeteer'){elbow.splice(0,3,-bust-8,shoulder-13,8);hand.splice(0,3,-bust-16,shoulder+1,12);}
      if(['mapper','printer','tracer','weigher'].includes(style)){elbow.splice(0,3,-bust-4,waist+3,1);hand.splice(0,3,-3,waist+12,15);}
      if(style==='caller'){elbow.splice(0,3,-bust-6,waist+4,-3);hand.splice(0,3,-20,waist-10,-8);}
      if(['illusionist','coach','launch'].includes(style)){elbow.splice(0,3,-bust-10,waist+8,0);hand.splice(0,3,-bust+3,waist+3,7);}
    }
    bar(upper,elbow,6.2,shirt,5);bar(elbow,hand,4.8,['apron','track','chair'].includes(outfit)?skin:shirt,3.2);oval(hand[0],hand[1]-2,hand[2],3.6,5,3.8,skin);
  }
  if(['dress','coat','cape','tails','smock'].includes(outfit)){
    const long=outfit==='dress'||outfit==='cape',base=hip-(long?33:13);loft([[base,(long?24:20)*width,14],[waist,14*width,10],[waist+3,14.1*width,10]],outfit==='cape'?pants:shirt);
    if(outfit==='cape')panel([[-bust,shoulder,-4],[bust,shoulder,-4],[28,base,-16],[-28,base,-16]],accent);
  }
  const front=(coords,color,depth=11)=>panel(coords.map(([x,y])=>[x,y,depth]),color);
  if(outfit==='apron'||outfit==='overalls'){
    front([[-9,shoulder-10],[9,shoulder-10],[10,waist],[15,hip-17],[-15,hip-17],[-10,waist]],outfit==='apron'?pants:'#536f76',12);
    for(const side of [-1,1])bar([side*8,shoulder-10,12],[side*10,shoulder,6],1.8,accent);
    box(0,waist-3,13,7,4,.7,shirt);
  }else if(outfit==='vest'||outfit==='waistcoat'){
    for(const side of [-1,1]){front([[side*14,shoulder-3],[side*6,shoulder-1],[side,shoulder-17],[side*2,hip+1],[side*14,hip+5]],outfit==='vest'?accent:pants,11.7);if(outfit==='vest')box(side*8,waist+5,12.2,5.7,1.6,.6,cream);}
  }else if(outfit==='bag'){bar([-14,shoulder,8],[15,hip+2,9],2.1,accent);box(15,hip+2,10,8,8,3,pants);box(15,hip+6,14,8,2,.8,accent);}
  else {front([[-11,shoulder-2],[-5,shoulder+1],[0,shoulder-6],[-4,shoulder-12]],accent);front([[11,shoulder-2],[5,shoulder+1],[0,shoulder-6],[4,shoulder-12]],accent);}
  if(style==='mapper')box(17,waist-4,17,4.5,9,1.4,cream);
  if(style==='mapper'){box(-3,waist+14,15.5,7,5,.6,cream);for(let index=0;index<3;index++)bar([-8,waist+12+index*2,16.3],[2,waist+14+index*2,16.3],.32,shirt);}
  if(style==='puppeteer'){
    const x=-bust-17;bar([x,shoulder,12],[x-3,shoulder+14,12],.7,metal);oval(x-3,shoulder+15,12,4.7,3,1.6,ink);
    panel([[x-1,shoulder+15,12],[x-8,shoulder+23,12],[x-6,shoulder+15,12]],ink);bar([x,shoulder+16,12],[x+2,shoulder+21,12],1,ink);oval(x+2,shoulder+21,12,2.1,1.5,1.3,ink);
  }
  if(style==='tracer'){box(-4,waist+12,16,8,3,2.4,cream);box(-3,waist+16,16,7.5,1.1,2,accent);}
  if(style==='printer'){box(-3,waist+11,16,7,1.3,2,metal);for(let index=0;index<5;index++)box(-7+index*2,waist+13,16,1,1,1,ink);}
  if(style==='postman')box(8,shoulder-13,12.6,3.4,1.8,.5,cream);
  if(style==='cook'){bar([-7,waist,14],[-12,hip-15,14],1.5,cream);bar([-4,waist,14],[-9,hip-15,14],.8,accent);}
  if(style==='coach'){bar([0,shoulder-5,11.6],[0,waist,10.2],.8,cream);for(const side of [-1,1])bar([side*10,hip-2,5],[side*13,12,4+side*6],.75,cream);}
  if(style==='bender')bar([bust+2,waist-7,12],[bust+10,waist+20,16],1.2,accent);
  if(style==='tuner'){bar([bust+2,waist,15],[bust+2,waist+12,15],1.1,metal);for(const side of [-1,1])bar([bust+2,waist+11,15],[bust+2+side*2.4,waist+19,15],.9,metal);}
  if(style==='weigher'||style==='launch'){box(bust+2,waist,17,6,9,1,pants);box(bust+2,waist,18.3,4.8,6.8,.4,cream);}
  if(style==='pickler'){loft([[waist-6,4,4,bust,16],[waist+2,4.1,4.1,bust,16],[waist+4,3.4,3.4,bust,16]],'#739053');box(bust,waist+4,16,3.8,1,3.8,accent);}
  if(style==='illusionist')for(let index=-3;index<=3;index++){const tip=[bust+index*4,waist+20-Math.abs(index)*2,16];bar([bust,waist,16],tip,1.8,index%2?cream:accent);}
  if(style==='caller'){bar([19,56,8],[21,shoulder+3,13],1.2,metal);oval(21,shoulder+5,13,3,5,3,ink);}
  if(style==='coach')for(let index=0;index<16;index++){const cord=angle=>[bust+2+7*Math.sin(angle),waist-10+13*Math.cos(angle),16];bar(cord(index*Math.PI/8),cord((index+1)*Math.PI/8),1.1,accent);}
  loft([[shoulder-2,5,5],[chin+4,4.8,5]],skin);const headStart=faces.length;
  const jaw=width*(cut==='part'||cut==='bald'?1.06:.94),fw=11.2*jaw;
  loft([[chin,4.7*jaw,5.4,0,1.9],[chin+3,8*jaw,7.4,0,1.4],[chin+8,fw,9.2],[eye+1,fw*1.07,10],[eye+7,fw,9.9],[eye+13,fw*.8,8],[eye+16,4,4]],skin,12);
  for(const side of [-1,1]){
    oval(side*fw,eye-1,0,2.2,4,2.3,skin);const x=side*fw*.47;
    panel([[x-side*2.8,eye,9.8],[x,eye+1.15,10.1],[x+side*2.8,eye+.45,8.9],[x,eye-1,10.1]],cream);
    oval(x,eye+.1,10.1,.88,1.07,.5,ink);bar([x-side*2.6,eye+2.8,10],[x+side*2.7,eye+3.5,9],.64,hair);
  }
  panel([[-1.5,eye+1,10],[.4,eye+2,10.1],[2.1,eye-4.8,12.4],[-1.9,eye-5,12.5]],skin);bar([-2.6,chin+4.9,8.8],[2.7,chin+5.15,8.8],.52,'#854f49');
  const crown=eye+10;
  if(cut!=='bald')loft([[eye+5.4,fw*1.04,10.4],[crown+3,fw*1.06,10],[crown+7,fw*.77,8],[crown+9,3,3]],hair,12);
  if(['bun','bob','braid','wave','part','coils','puff'].includes(cut)){
    oval(-fw*.57,crown,5.8,fw*.67,4.9,6,hair);oval(fw*.68,crown-1,3,fw*.48,6.2,6,hair);
    if(cut==='bun')oval(0,crown+6,-8,6.4,6.7,6,hair);
    if(cut==='bob')for(const side of [-1,1])oval(side*fw*.83,eye-1,-1,4,11,9,hair);
    if(cut==='braid')for(let index=0;index<5;index++)oval(3+index*1.8,eye+3-index*4.3,-8+index*1.8,4.5-index*.45,4,4,hair);
    if(cut==='wave')oval(-4,crown+6,4,10,6,7,hair);
    if(cut==='coils'||cut==='puff')for(let index=0;index<9;index++){const angle=index*Math.PI*2/9;oval(Math.sin(angle)*10,crown+3+(index%2),Math.cos(angle)*8,5.4,6,5,hair);}
    if(cut==='puff')oval(0,crown+12,-4,8,7,8,hair);
  }
  if(cut==='bald'){for(const side of [-1,1])oval(side*fw*.91,eye+2,-2,2,5.5,6,hair);bar([-3,chin+6,9],[3,chin+6,9],1.1,hair);}
  if(['wrap','scarf','beanie','helmet','cap'].includes(cut)){
    const cloth=['helmet','wrap','scarf'].includes(cut)?accent:shirt;
    loft([[eye+4,fw+1.3,11.4],[crown+1,fw+2,12],[crown+8,fw*.84,8.5],[crown+11,3,3]],cloth);
    if(['cap','helmet'].includes(cut))oval(0,eye+5,cut==='cap'?9:1,fw+3,1.3,cut==='cap'?9:13,cloth);
    if(cut==='wrap'||cut==='scarf')oval(cut==='wrap'?-5:7,crown+8,4.5,5.8,4.8,5,cloth);
  }
  if(cut==='fan')for(let index=-2;index<=2;index++)oval(index*3,crown+8-Math.abs(index)*2,-2,2.8,8-Math.abs(index),2.8,index%2?accent:hair);
  if(['operator','pilot','printer','postman'].includes(style)){
    for(const side of [-1,1]){
      if(style==='operator'||style==='pilot')oval(side*(fw+.6),eye,-.7,2.8,5,4,style==='pilot'?accent:ink);
      else {const lens=(dx,dy)=>[side*5+dx,eye+dy,10.9-Math.abs(side*5+dx)*.1];for(let index=0;index<8;index++){const corner=step=>lens(3.9*Math.cos(step*Math.PI/4),2.8*Math.sin(step*Math.PI/4));bar(corner(index),corner(index+1),.48,ink);}}
    }if(style==='operator')bar([-fw,eye,1],[-4,chin+5,10],.8,ink);
  }
  const yaw=({puppeteer:-.37,operator:-.16,mapper:.18,printer:.21,caller:.17,tracer:-.23,illusionist:.26,launch:-.27})[style]||0;
  if(yaw)for(const part of faces.slice(headStart))for(const point of part.points){const [x,,z]=point;point[0]=x*Math.cos(yaw)+z*Math.sin(yaw);point[2]=z*Math.cos(yaw)-x*Math.sin(yaw);}
  const model={faces,accent,shirt,chin:chin*height,top:(crown+17)*height};meshCache.set(style,model);return model;
}

export function modelArt(style,{angle=-.24,portrait=false}={}){
  const {faces,accent,shirt,chin,top}=residentModel(style),cos=Math.cos(angle),sin=Math.sin(angle),ratio=portrait?156/(top-chin+15):177/top;
  const floor=portrait?174+(chin-24)*ratio:184,mid=portrait?80:64,w=mid*2,h=portrait?160:192;
  const projected=faces.map(({points,color})=>{
    const pts=points.map(([x,y,z])=>[x*cos+z*sin,y,z*cos-x*sin]);
    const [a,b,c]=pts,ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
    const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];const len=Math.hypot(...normal)||1;
    const dir=normal[2]<0?-1:1,light=.76+.29*dir*(-.6*normal[0]+.65*normal[1]+.46*normal[2])/len;
    const shade='#'+color.slice(1).match(/../g).map(v=>Math.min(255,Math.max(0,Math.round(parseInt(v,16)*light))).toString(16).padStart(2,'0')).join('');
    return {depth:pts.reduce((sum,p)=>sum+p[2]+p[1]*.055,0)/pts.length,svg:`<path fill="${shade}" stroke="${shade}" stroke-width=".22" d="M${pts.map(([x,y,z])=>(mid+x*ratio).toFixed(1)+' '+(floor-(y-z*.055)*ratio).toFixed(1)).join('L')}Z"/>`};
  }).sort((first,second)=>first.depth-second.depth);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" aria-hidden="true"><rect width="${w}" height="${h}" fill="${shirt}"/><path d="M0 0H${w}L0 ${h}Z" fill="#161b29" opacity=".49"/><circle cx="${w*.68}" cy="${h*.35}" r="${w*.46}" fill="${accent}" opacity=".79"/><path d="M0 ${h*.79}l${w} -${h*.15}v${h*.36}H0Z" fill="#28232d" opacity=".5"/>${projected.map(item=>item.svg).join('')}</svg>`;
}
