const $=id=>document.getElementById(id);
const cv=$('sea'), gcv=$('gl');
let ctx=cv.getContext('2d');
const el={};
for(const id of ['pos','posN','lap','lapN','time','mph','rpm','revFill','flow','flash','pauseBtn','gapA','gapB',
  'banner','banT','banH','start','result','pause','go','quit','again','swap','place','board','sum','stats','setup','resEyebrow',
  'padL','padR','hud','list','rules','panel','ride','modeS','modeT','tabR','tabC','tabS','tabH','optsMore','optsPause',
  'lvLabel','resume','restart','toSetup','garage','tabG','modeD','modeI','modeC','podBtn','cer','cerEyebrow','cerTitle','cerList','cerGo','toCity','startEyebrow']) el[id]=$(id);
const COL={foam:'#f1fbf8',ink:'#06202a',red:'#e4392c',yellow:'#ffc62a'};
const KEY='holeshot.';
const RSTAT=[['launch','Launch',.9,1.16],['corner','Corners',.9,1.16],['chopR','Rough',.9,1.18]];
const CSTAT=[['top','Speed',.94,1.06],['acc','Accel',.8,1.2],['turn','Turn',.8,1.2],['stab','Stable',.75,1.35]];
// The tour is a season of race weekends, ending at Havasu. Each weekend is two motos on the same course: moto points add up to the
// weekend overall, and the weekend overall pays series points on the same scale. Riverfront (round 4) and Glacier Lake
// (round 6) are run in reverse: forward, both give the field 800 m or more flat out before a corner that needs a lift, and
// reversed (with the line moved, see start in SITES) they have a real first turn and go round anticlockwise.
const TOUR=[[6,false],[10,false],[2,false],[9,true],[3,false],[7,true],[4,false],[8,false],[0,false]], PTS=[25,20,16,13,11,9,7,5,3,1], MOTOS=TOUR.length*2;
const PAINTS=['#fcfdfb','#16222a','#ff8a3c','#ff4fa3','#a78bfa','#38c6f4','#2de0b0','#9be23c','#c98a3e'];
const OPTS=[['ctrl','Steering',[['hold','Hold sides'],['slide','Slide']]],
  ['feel','Response',[['low','Calm'],['mid','Normal'],['high','Quick']]],
  ['cam','Camera',[['chase','Chase'],['helmet','Helmet']]],
  ['aids','Rider aids',[['off','Off'],['on','Assist']]],
  ['sound','Sound',[['off','Off'],['on','On']]],
  ['pic','Picture',[['auto','Auto'],['sharp','Sharp']]]];
// Race sound is on unless the player turned it off: a saved o8.sound still wins. In the city it follows the city's speaker (bridge.js).
// Picture on Auto lets the quality governor (govern) lower the resolution on a device that cannot keep up; Sharp keeps the top level.
const opt={ctrl:'hold',feel:'mid',cam:'chase',aids:'off',sound:'on',pic:'auto'};
// for each Response setting: how fast the bars move and how much lock a held side asks for; and how far the thumb slides for full lock
const FEEL={low:[2.6,.8],mid:[3.6,1],high:[5.2,1.15]}, SLIDE={low:74,mid:58,high:44}, STEP=1/120, HELP=.25;
// The gap readouts refresh every quarter second. Their colour compares each with the reading GAP_HIST refreshes (three seconds)
// back, for the same rider, and shows a change of more than GAP_TREND seconds.
const GAP_HIST=12, GAP_TREND=.2;
const calm=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const finePtr=!!(window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches);

let wd=null, site=SITES[0], rev=false, PATH=[], N=0, TURNS=[], LAND=[], LAPS=2, PROPS=[];
let bx0=0,by0=0,bx1=1,by1=1;
const sel={r:0,c:0,s:0,paint:-1};
let tab='r', gmode='single', resAction=null, quitArm=false;
// rivals: 'auto' follows the player's results along the pace scale; '0' to '3' pin it to a named level
const RIV=['auto','0','1','2','3'];
let riv='3', autoPace=.68, racePace=.68;
let tour=freshTour();
let W=0,H=0,DPR=1,hudBottom=84,safeB=0;
let skis=[],ais=[],pl=null,parts=[];
let mode='idle',paused=false,clock=0,countT=0,card=0,finT=0,resAt=0,flashUntil=0;
let lapSeen=0,lapStart=0,bestLap=0,rescSeen=0,landSeen=0,cpSeen=new Set();
// the race clock at each of the player's lap crossings and named checkpoints, the last lap's time, the course record this race
// is measured against (none in item races, crates, runs or drag), and the last three seconds of gap readings
let splits=[],cpT=[],lastLap=0,rec=null,gapH=[];
let stat={vmax:0,clean:0,turns:0,miss:0,off:0,rough:0};
let camX=0,camY=0,camA=0,zoom=.6,shake=0,gapT=0,tagA=null,tagB=null,idleS=0,revShown=-1,flowShown=-1,SK=1;
let QUAL=2,slowT=0,ftAvg=.016,calmT=1,acc=0,padL=false,padR=false,bothT=0,lastSide=0;
// The quality governor (govern) tries each step down as an experiment. It compares the median of Q_N frame intervals before the
// step with the median of Q_N after it, and keeps the step only if frames came at least 10% faster (after <= Q_GAIN of before).
// A step that did not help means the limit is a frame cap (iOS Low Power Mode, heat throttling) or the processor, not pixels, so
// the level goes back up and no step down is tried for Q_HOLD seconds. qRing holds the recent intervals and qProbe the step on trial.
const Q_N=60, Q_GAIN=.9, Q_HOLD=60;
let qRing=[],qProbe=null,qHold=0;
const V={ox:0,oy:0,c:1,s:0,rot:0};
const keys={left:false,right:false,lift:false}, ptrs=new Map(), inp={steer:0,dig:true,brk:0};
let stick=null;
// The race's sound. Besides the audio nodes, it keeps what knocks() needs between steps (see there).
const snd={ac:null,bump:0,kt:0,touchT:-9,ramT:-9,ram:0};

function store(k,v){try{localStorage.setItem(KEY+k,String(v));}catch(e){}}
function load(k){try{return localStorage.getItem(KEY+k);}catch(e){return null;}}
// "1 lap", "3 laps"
function lapsTxt(n){return n+(n===1?' lap':' laps');}
// a time as m:ss.s, rounded to the tenth first so that 59.96 s reads 1:00.0, not 0:60.0, and 9.96 s reads 0:10.0, not 0:010.0
function fmt(t){const r=Math.round(t*10)/10, m=Math.floor(r/60), s=r-m*60; return m+':'+(s<10?'0':'')+s.toFixed(1);}
function set(e,s){if(e._t!==s){e._t=s;e.textContent=s;}}
function ordinal(p){return p+(p===1?'st':p===2?'nd':p===3?'rd':'th');}
function lum(hex){const n=parseInt(hex.slice(1),16); return (.299*(n>>16)+.587*((n>>8)&255)+.114*(n&255))/255;}
function buzz(ms){try{if(navigator.vibrate) navigator.vibrate(ms);}catch(e){}}
function flash(text,cls,ms,sub){
  set(el.flash,text);
  const c='flash on'+(cls?' '+cls:''); if(el.flash.className!==c) el.flash.className=c;
  // an optional smaller second line, such as how far ahead of or behind the record a lap crossing is
  if(sub){if(el.flash.dataset.d!==sub) el.flash.dataset.d=sub;}else if('d' in el.flash.dataset) delete el.flash.dataset.d;
  flashUntil=clock+(ms||1400)/1000;
}
// The ski sits low on the screen with about three and a half seconds of water in view ahead of it at full speed.
function viewZoom(){return clamp(H*.72/(VMAX*3.4),.42,1.15);}
function setLive(b){
  document.body.classList.toggle('live',b);
  if(!b) el.banner.hidden=true;
}

// ---------- course, grid, modes ----------
function inLand(x,y,m){
  for(const b of LAND){const r=b.r-m, dx=x-b.x, dy=y-b.y; if(r>0&&dx*dx+dy*dy<r*r) return true;}
  return false;
}
function buildProps(){
  PROPS=[];
  if(site.shore){
    const sx=site.shore.x, y0=PATH[0].y-1500, y1=PATH[0].y+800; let q=0;
    for(let y=y0;y<y1;y+=56){
      q++;
      const x=sx+150+(hash(q,3,21)-.5)*34, ci=Math.floor(hash(q,5,21)*6);
      if(site.id==='havasu'){
        // pit tents along the sand with the tow rigs parked behind them
        if(hash(q,4,21)<.8&&inLand(x,y,40)) PROPS.push({t:0,x,y,ci,a:(hash(q,6,21)-.5)*.3,s:17});
        const xc=sx+52+(hash(q,10,21)-.5)*36;
        if(hash(q,11,21)<.5&&inLand(xc,y,40)) PROPS.push({t:3,x:xc,y,ci:Math.floor(hash(q,12,21)*6),a:(hash(q,13,21)-.5)*.5,s:1});
      }else if(hash(q,4,21)<.7&&inLand(x,y,28)) PROPS.push({t:1,x,y,ci,a:0,s:13});
      const x2=sx-130+(hash(q,7,21)-.5)*240, y2=y+22;
      if(hash(q,8,21)<.6&&inLand(x2,y2,34)) PROPS.push({t:2,x:x2,y:y2,a:0,s:24+hash(q,9,21)*14});
    }
  }
  if(site.beach){
    const B=site.beach; let q=0;
    for(let y=B.y0;y<B.y1;y+=52){
      q++;
      const x=B.x+80+(hash(q,3,23)-.5)*60, ci=Math.floor(hash(q,5,23)*6);
      if(inLand(x,y,30)) PROPS.push(hash(q,4,23)<.25?{t:0,x,y,ci,a:Math.PI/2+(hash(q,6,23)-.5)*.3,s:17}:{t:1,x,y,ci,a:0,s:13});
    }
  }
  if(site.banks||site.rocks||site.isles||site.island) LAND.forEach((b,i)=>{
    if(b.r<72||!b.top) return;
    const n=site.banks?3:site.isles?4:site.island?1:2;
    for(let k=0;k<n;k++){
      const a=hash(i,k,31)*TAU, d=hash(i,k,32)*(b.r-58);
      PROPS.push({t:2,x:b.x+Math.cos(a)*d,y:b.y+Math.sin(a)*d,a:0,s:(site.banks?30:site.isles?24:20)+hash(i,k,33)*14});
    }
  });
}

// ---------- garage ----------
// Money comes from finishing. It buys part levels for the craft you are on; setup is free; engine, supercharger and pump wear with racing.
const CLASSES=[{name:'Stock',cap:1,pay:1},{name:'Limited',cap:2,pay:1.6},{name:'Open',cap:3,pay:2.4}];
const PURSE=[2000,1500,1150,900,750,620,520,440,380,320], SERVICE=[250,500,300];
let gar={cash:3500,cls:0,crafts:{}};
function money(n){return '$'+Math.round(n).toLocaleString('en-US');}
function myCraft(){return gmode==='tour'&&tourLive()?tour.c:sel.c;}
function build(ci){
  let b=gar.crafts[ci];
  if(!b||!Array.isArray(b.p)||b.p.length!==PARTS.length||!Array.isArray(b.s)||b.s.length!==TUNE.length||!Array.isArray(b.w)||b.w.length!==WEAR.length)
    b=gar.crafts[ci]={p:PARTS.map(()=>0),s:TUNE.map(()=>0),w:WEAR.map(()=>100)};
  if(!Array.isArray(b.d)||b.d.length!==DRAG_PARTS.length) b.d=DRAG_PARTS.map(()=>0);       // drag parts came later: older builds start with none
  return b;
}
//<R2 pro garage>
// the pro garage is the class build and is never saved
function saveGar(){if(HX.pro) return; store(PKEY('garage1'),JSON.stringify(gar));}
//</R2>
function loadGar(){
  // the city's garage holds no cash of its own: its money is the city's, so only the class and the builds are read back
  try{
    const g=JSON.parse(load(PKEY('garage1')));
    if(!g||!(g.cls>=0&&g.cls<CLASSES.length)||!g.crafts||typeof g.crafts!=='object') return;
    if(HX.on){gar.cls=g.cls; gar.crafts=g.crafts;} else if(g.cash>=0) gar=g;
  }catch(e){}
}
function playerMod(){const b=build(myCraft()), cap=CLASSES[gar.cls].cap; const m=garageMod(b.p.map(l=>Math.min(l,cap)),b.s,b.w); m.top*=HX.top; m.turn*=HX.turn; return m;}
// the field is built to the limit of the class
function rivalMod(){const cap=CLASSES[gar.cls].cap; return garageMod(PARTS.map(()=>cap),null,null);}
function serviceCost(k,b){return Math.round((SERVICE[k]+(k===1?250*b.p[3]:0))*HX.svc/10)*10;}
function garChanged(){if(mode==='idle') reset(); summary(); buildGarage();}
// The course the setup is for: the one loaded for the next start, or in the city's garage, where nothing starts, the city's
// next race weekend while the season has one left.
function setupSite(){
  if(HX.on&&HX.kind==='garage') return tour.round<MOTOS?SITES[TOUR[tStop()][0]]:null;
  return wd?wd.site:null;
}
// The water on a course in a few words, from its chop and swell, so the setup can be chosen for it. It says what the water is
// like, not which setting to run.
function waterWords(s){
  const c=s.chop||0, a=s.swell?s.swell.amp||6:0;
  const chop=c<.25?'':(c<.35?'light':c<.55?'moderate':c<.65?'steady':'heavy')+' chop';
  const swell=a?(a>=12?'a big':a>=6?'a rolling':'a gentle')+' swell'+(s.swell2&&s.swell2.amp>=5?' and a cross sea':''):'';
  return chop&&swell?chop+' on '+swell:chop||swell||'flat water';
}
function buildGarage(){
  const box=el.garage, b=build(myCraft()), cap=CLASSES[gar.cls].cap;
  const E=(tag,cls,txt)=>{const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; if(tag==='button') e.type='button'; return e;};
  box.textContent='';
  const top=E('div','gtop'); top.append(E('span','eyebrow','Working on '+CRAFTS[myCraft()].name),E('span','cash',money(gar.cash))); box.appendChild(top);
  const cl=E('div','tabs three');
  CLASSES.forEach((c,i)=>{const t=E('button','tab',c.name); t.id='cls'+i; t.setAttribute('aria-pressed',String(i===gar.cls)); t.addEventListener('click',()=>{gar.cls=i; saveGar(); garChanged();}); cl.appendChild(t);});
  box.append(cl,E('p','fine',CLASSES[gar.cls].name+' class: parts count up to level '+cap+', and the whole field is built to that limit. A win against Pro rivals pays '+money(PURSE[0]*CLASSES[gar.cls].pay)+'.'));
  // in the city, parts are bought at Tommy's Garage only, at whatever price the city has earned there
  box.appendChild(E('div','eyebrow',HX.shop?'Parts'+(HX.disc<1?' · '+Math.round((1-HX.disc)*100)+'% off, shop price':''):'Parts · bought and fitted at Tommy\'s Garage'));
  PARTS.forEach((p,i)=>{
    const row=E('div','grow'), l=b.p[i], left=E('div'), nm=E('b',null,p.name), pips=E('span','pips');
    for(let k=0;k<3;k++){const d=E('i'); if(k<l) d.className=k<cap?'on':'over'; pips.appendChild(d);}
    nm.appendChild(pips);
    left.append(nm,E('small',null,(p.by?p.by+'. ':'')+p.note+'.'+(l>cap?' Above the class limit: level '+l+' does not count here.':'')));
    const bt=E('button','gbtn',l>=3?'Maxed':'Level '+(l+1)+' '+money(pcost(p,l))); bt.id='buy'+i; bt.disabled=l>=3||!HX.shop||gar.cash<pcost(p,l);
    bt.addEventListener('click',()=>{const n=b.p[i]; if(n<3&&HX.shop&&gar.cash>=pcost(p,n)){gar.cash-=pcost(p,n); b.p[i]=n+1; saveGar(); blip(660,.08,'square',.08); garChanged();}});
    row.append(left,bt); box.appendChild(row);
  });
  // drag parts: they only count on the strip, and the class limit does not apply to them
  box.appendChild(E('div','eyebrow','Drag parts'));
  box.appendChild(E('p','fine','Only for the drag strip. Each level is worth about two hundredths over 1,000 feet. Drag rivals run none in the quarterfinal, level 1 in the semifinal and level 2 in the final.'));
  DRAG_PARTS.forEach((p,i)=>{
    const row=E('div','grow'), l=b.d[i], left=E('div'), nm=E('b',null,p.name), pips=E('span','pips');
    for(let k=0;k<3;k++){const d=E('i'); if(k<l) d.className='on'; pips.appendChild(d);}
    nm.appendChild(pips);
    left.append(nm,E('small',null,(p.by?p.by+'. ':'')+p.note+'.'));
    const bt=E('button','gbtn',l>=3?'Maxed':'Level '+(l+1)+' '+money(pcost(p,l))); bt.id='dbuy'+i; bt.disabled=l>=3||!HX.shop||gar.cash<pcost(p,l);
    bt.addEventListener('click',()=>{const n=b.d[i]; if(n<3&&HX.shop&&gar.cash>=pcost(p,n)){gar.cash-=pcost(p,n); b.d[i]=n+1; saveGar(); blip(660,.08,'square',.08); garChanged();}});
    row.append(left,bt); box.appendChild(row);
  });
  box.appendChild(E('div','eyebrow','Setup'));
  const ws=setupSite(); if(ws) box.appendChild(E('p','fine',ws.name+': '+waterWords(ws)+'.'));
  TUNE.forEach((t,i)=>{
    const row=E('div','grow'), st=E('div','steps'), ends=E('div','ends');
    row.appendChild(E('b',null,t.name)); row.appendChild(E('span'));
    for(let v=-2;v<=2;v++){
      const bt=E('button'); bt.id='tune'+i+'_'+(v+2); bt.setAttribute('aria-label',t.name+', step '+(v+3)+' of 5, from '+t.lo+' to '+t.hi); bt.setAttribute('aria-pressed',String(b.s[i]===v));
      bt.addEventListener('click',()=>{b.s[i]=v; saveGar(); garChanged();}); st.appendChild(bt);
    }
    ends.append(E('span',null,t.lo),E('span',null,t.hi)); row.append(st,ends); box.appendChild(row);
  });
  box.appendChild(E('div','eyebrow','Service'));
  WEAR.forEach((w,k)=>{
    const row=E('div','grow'), c=Math.round(b.w[k]), left=E('div'), bar=E('div','cond'), fill=E('i'), cost=serviceCost(k,b);
    left.append(E('b',null,w+' '+c+'%'),E('small',null,c<60?['Down on top speed.','Down on acceleration.','Down on launch and hookup.'][k]:['Plugs and oil.','Rebuild.','Wear ring.'][k]));
    const bt=E('button','gbtn',c>=98?'Fresh':'Service '+money(cost)); bt.id='svc'+k; bt.disabled=c>=98||gar.cash<cost;
    // working on it takes a moment
    bt.addEventListener('click',()=>{if(gar.cash<cost||b.w[k]>=98) return; bt.disabled=true; bt.textContent='Working'; blip(300,.5,'sawtooth',.05);
      setTimeout(()=>{gar.cash-=cost; b.w[k]=100; saveGar(); garChanged();},700);});
    fill.style.width=c+'%'; if(c<60) fill.className='low'; bar.appendChild(fill);
    row.append(left,bt,bar); box.appendChild(row);
  });
}

function loadSite(i,rv){
  //<R2 conditions>
  // in pro the story sets the water: a variant of the course, or the course by night (proSite). Free play never does.
  wd=makeWorld(proSite(SITES[i]),rv); site=wd.site; rev=wd.rev; PATH=wd.path; N=wd.N; TURNS=wd.turns; LAND=wd.land;
  //</R2>
  bx0=by0=1e9; bx1=by1=-1e9;
  for(const p of PATH){if(p.x<bx0)bx0=p.x;if(p.x>bx1)bx1=p.x;if(p.y<by0)by0=p.y;if(p.y>by1)by1=p.y;}
  buildProps(); if(G.on) g3Site(); else buildArt();
  idleS=0; calmT=1;
  reset();
}
// The grid. Moto 2 of a tour weekend lines up in the order moto 1 finished. A single race, an item race and moto 1 draw the
// rivals' slots, as a moto 1 draw does at a real race, so the same four riders don't own the front row: the player keeps the
// front-row slot they have always started from (gridUp puts the first rider of an order there) and the nine rivals are shuffled
// into the rest. A tour's draw is seeded by the tour and the round, so restarting a moto lines up the same grid. Chases, the drag
// strip and the crate run pass no order and line up as they always have.
let gridO=null;      // the drawn order of a single or item race: kept through resets at the setup plate, drawn again for each race
function gridDraw(rnd){
  const o=RACERS.map((r,i)=>i).filter(i=>i!==sel.r);
  for(let i=o.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [o[i],o[j]]=[o[j],o[i]];}
  return [sel.r].concat(o);
}
// a small seeded generator (mulberry32): the same seed always gives the same numbers
function seeded(a){return ()=>{a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296;};}
function gridOrder(){
  if(gmode==='tour'){
    if(tour.round%2===1) return Array.isArray(tour.m1)&&tour.m1.length===RACERS.length?tour.m1:null;
    // a save from before the draw has no seed, and draws from 0
    return gridDraw(seeded(hash(tour.seed|0,tour.round,41)*4294967296));
  }
  if(gmode==='single'||gmode==='items'){
    if(!gridO||gridO[0]!==sel.r) gridO=gridDraw(Math.random);
    return gridO;
  }
  return null;
}
function reset(){
  cele=null; conf=[];
  // the gap readouts lose their trend colour: the drag and run readouts write the same two spans
  el.gapA.className=el.gapB.className='';
  if(gmode==='drag'){dragReset(); return;}
  const order=gridOrder();
  racePace=pace();
  if(gmode==='run'){const q=HX.run; wd.laps=q.laps||1; pl=runGrid(wd,sel.r,sel.c,playerMod(),q.cops,q.pace,garageMod(PARTS.map(()=>q.level|0),null,null)); runBegin();}
  //<R2 pro grid>
  else if(HX.pro) pl=proGrid();
  //</R2>
  else pl=gridUp(wd,sel.r,sel.c,racePace,playerMod(),rivalMod(),order);
  skis=wd.skis; ais=skis.filter(s=>!s.me);
  for(const s of skis) stampInit(s);
  // where the start is the player's reaction, the rivals react like people too (see BAND_WIN). Patrol skis are never here.
  if(reactStart()) for(const s of ais) s.hold+=RIV_REACT+(Math.random()*2-1)*RIV_JIT;
  if(sel.paint>=0){pl.hull=PAINTS[sel.paint]; pl.trim=lum(pl.hull)>.6?COL.ink:'#fcfdfb';}
  //<R2 pro racer>
  if(HX.pro) proDress(pl);
  //</R2>
  for(const s of skis){s.wx=[];s.wy=[];s.wa=[];s.wnx=[];s.wny=[];s.wm=0;}
  LAPS=wd.laps; set(el.lapN,'/'+LAPS); set(el.posN,'/'+skis.length);
  parts=[]; lapSeen=0; lapStart=0; bestLap=0; rescSeen=0; finT=0; cpSeen=new Set();
  splits=[]; cpT=[]; lastLap=0; gapH=[]; rec=recKeep()?recLoad(site.id,rev):null;
  stat={vmax:0,clean:0,turns:0,miss:0,off:0,rough:0};
  stick=null; ptrs.clear(); ST.id=null; tagA=tagB=null; gapT=0;
  camX=pl.x; camY=pl.y; camA=PATH[(pl.idx+4)%N].h;
  landSeen=0; knockReset();
  if(G.on) g3Skis(); else dressSkis();
  hudLabels();
  if(isArc()) arcadeSetup(); else objs=[];
  if(gmode==='crates'){set(el.posN,'/'+arc.total); set(el.lapN,'');}
  if(gmode==='run'){set(el.posN,''); set(el.lapN,'');}
}
function hudLabels(){const l=document.querySelectorAll('#hud .lbl'), rn=gmode==='run'; l[0].textContent=gmode==='crates'?'Crates':rn?'Law':'Pos'; l[1].textContent=gmode==='crates'?'Lives':rn?(HX.run.type==='chase'?'Patrols':'Load'):'Lap';}

function pace(){return riv==='auto'?autoPace:LEVELS[+riv].pace;}
function paceName(p){return p<.31?'Easy':p<.64?'Medium':p<.89?'Hard':'Pro';}
// Auto: after every race the field moves by how far you finished from the winner, in seconds, so that it settles where you
// finish about AUTO_AIM seconds behind on average. A win never makes it easier and a defeat never makes it quicker. Below
// .7 a win may move it further, so that a strong rider is not left long at the .5 a new life starts on. Above Hard (.78)
// the scale climbs two to four times as steeply (rivalSpec), so steps are halved there.
// AUTO_AIM is the dial, and a first guess until Dustin has raced on it. Measured on Dec 2 2026 with the made-up players of
// tools/auto.mjs: 1.2 wins 50% of races and loses 4.1% of them by 8 s or more, .8 wins 53% and loses 3.6% that heavily,
// 1.5 wins 48% and loses 4.5%, and 2.5 wins 42% and loses 5.9%. The rule before this one won 42% and lost 8.8%.
const AUTO_AIM=1.2;
function autoAdjust(p,margin){
  const e=.012*(margin+AUTO_AIM), was=autoPace;
  let d=p===1?clamp(e,.01,autoPace<.7?.12:.08):clamp(e,-.08,0);
  if(autoPace>.78) d*=.5;
  autoPace=clamp(autoPace+d,0,1); store(PKEY('o8.pace'),autoPace.toFixed(3));
  return autoPace-was;
}

// tour.round counts motos: the weekend is round/2, and an odd round means moto 2 is next
function tourLive(){return tour.round>0&&tour.round<MOTOS;}
function tStop(){return Math.min(TOUR.length-1,Math.floor(tour.round/2));}
// seed: draws each moto 1 grid (gridOrder). fin: for countback, how many times each rider has finished a weekend 1st, 2nd and so on.
function freshTour(){return {round:0,pts:RACERS.map(()=>0),wk:RACERS.map(()=>0),m1:null,m2:null,last:null,hist:[],r:sel.r,c:sel.c,
  seed:(Math.random()*1e9)|0,fin:RACERS.map(()=>PTS.map(()=>0))};}
const finOk=f=>Array.isArray(f)&&f.length===RACERS.length&&f.every(r=>Array.isArray(r)&&r.length===PTS.length&&r.every(n=>Number.isInteger(n)&&n>=0));
function saveTour(){store(PKEY('tour13'),JSON.stringify(tour));}
function loadTour(){
  try{
    const t=JSON.parse(load(PKEY('tour13')));
    if(t&&Array.isArray(t.pts)&&t.pts.length===RACERS.length&&Array.isArray(t.wk)&&t.wk.length===RACERS.length&&Array.isArray(t.hist)&&t.round>=0&&t.round<=MOTOS&&(t.round%2===0||Array.isArray(t.m1))&&
       t.r>=0&&t.r<RACERS.length&&t.c>=0&&t.c<CRAFTS.length){
      // A save from before countback, or one whose counts are the wrong shape, goes without them: the series order then falls to
      // the latest weekend, which is fairer than counts that miss half a season. Before any weekend is booked a zeroed count is exact.
      if(!finOk(t.fin)){if(t.round<2) t.fin=RACERS.map(()=>PTS.map(()=>0)); else delete t.fin;}
      tour=t;
    }
  }catch(e){}
}
// Book one moto. ris: the racers in finishing order. out, if given, is a rider who did not finish and scores nothing.
function tourScore(ris,out){
  const moto=tour.round%2;
  if(moto===0){tour.wk=RACERS.map(()=>0); tour.m1=null; tour.m2=null;}
  ris.forEach((ri,i)=>{if(ri!==out) tour.wk[ri]+=PTS[i];});
  if(moto===0) tour.m1=ris.slice();
  else{
    // the weekend overall: moto points added up, a tie going to whoever finished moto 2 ahead. It pays series points.
    tour.m2=ris.slice();
    const p1=RACERS.map(()=>0), p2=RACERS.map(()=>0);
    tour.m1.forEach((ri,i)=>{p1[ri]=i+1;}); tour.m2.forEach((ri,i)=>{p2[ri]=i+1;});
    const ord=RACERS.map((r,i)=>i).sort((a,b)=>tour.wk[b]-tour.wk[a]||p2[a]-p2[b]);
    ord.forEach((ri,i)=>{tour.pts[ri]+=PTS[i]; if(tour.fin&&tour.fin[ri]) tour.fin[ri][i]++;});
    tour.last={stop:tStop(),ord,wk:tour.wk.slice(),p1,p2};
    tour.hist.push(ord.indexOf(tour.r)+1);
  }
  tour.round++; saveTour();
}
// load the course for whatever is up next
function stage(){
  if(gmode==='drag'){loadDrag(); return;}
  if(gmode==='run'){loadSite(Math.max(0,SITES.findIndex(s=>s.id===HX.run.site)),!!HX.run.rev); return;}
  //<R2 pro stage>
  if(HX.pro){const w=proWhere(); loadSite(w.i,w.rev); return;}
  //</R2>
  if(gmode==='tour'){
    if(tour.round>=MOTOS) tour=freshTour();
    if(tour.round===0){tour.r=sel.r; tour.c=sel.c;}
    const st=TOUR[tStop()]; loadSite(st[0],st[1]);
  }else loadSite(sel.s,false);
}

function hintText(){
  // where the start is the player's, how to start comes first, in place of the line about landings, to keep the banner short
  const rs=reactStart(), air=rs?'':' Off a wave, land with the bars straight.';
  if(finePtr) return (rs?'Press the up arrow the moment the band drops. Press it after the 1 card and before the band and you\'re held. ':'')+
    'Left and right arrows steer. The throttle is automatic. Down arrow brakes.'+air;
  return (rs?'Tap the moment the band drops. Tap after the 1 card and before the band and you\'re held. ':'')+
    (opt.ctrl==='hold'?'Hold the left or right side of the screen to steer. Hold both sides to brake.'
    :'Slide your thumb left or right to steer. A second thumb brakes.')+air;
}
function startCountdown(){
  if(gmode==='drag'){startDrag(); return;}
  el.start.hidden=true; el.result.hidden=true; el.pause.hidden=true; paused=false; resAt=0;
  if(gmode==='tour'){stage(); saveTour();} else reset();
  if(typeof pinInputReset==='function') pinInputReset();
  gridO=null;          // the race has its grid, so the next one draws its own
  mode='count'; countT=0; card=0; tileRush=3; calmT=.8;
  // a fresh start: the band's moment, and the first turn buoy (as gridUp finds it), whose leader takes the holeshot
  const fi=TURNS.findIndex(t=>t.idx>FRONT);
  Object.assign(ST,{band:reactStart()?1.8+BAND_WIN[0]+Math.random()*(BAND_WIN[1]-BAND_WIN[0]):3,taps1:taps,tapsB:taps,go:false,jump:false,late:false,
    react:null,turn1:null,at:TURNS.length?(fi>=0?TURNS[fi].idx:N+TURNS[0].idx):0,id:null});
  setLive(true);
  const what=gmode==='tour'?'Round '+(tStop()+1)+' · Moto '+(tour.round%2+1)+' · ':gmode==='items'?'Item race · ':gmode==='crates'?'Crate run · ':'';
  el.banT.textContent=what+site.name+(rev?' reverse':'')+' · '+lapsTxt(LAPS);
  el.banH.textContent=gmode==='items'?'Drive through item boxes, then tap the item button (or up arrow) to use it. Coins add top speed.':gmode==='crates'?'Smash the crates, hit the ramps, dodge the mines. Three lives.':hintText();
  if(gmode==='crates') el.banT.textContent=what+site.name;
  if(gmode==='run'){el.banT.textContent=(HX.run.name||'Run')+' · '+site.name; el.banH.textContent=(HX.run.type==='chase'?'Get round the lap without letting them pin you. ':'Get the load round the lap. Every ram and every bad landing costs some of it. ')+'The gauge fills while a patrol ski is on you, fastest when you are slow.';}
  //<R2 pro count>
  if(HX.pro) proCount();
  //</R2>
  el.banner.hidden=false;
  audioInit(); audioWake();
}
function backToSetup(){
  mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=false;
  setLive(false); stage(); refreshSetup();
}
function pauseGame(){
  if(paused||(mode!=='race'&&mode!=='count')) return;
  paused=true; stick=null; ptrs.clear(); ST.id=null; el.pause.hidden=false; audioFrame();
}
// Touches made while paused are not a jump or a launch: only fresh taps after the resume count.
// Resume is a tap, so it also brings back sound that the phone stopped while the race was paused.
function resumeGame(){paused=false; el.pause.hidden=true; ST.taps1=ST.tapsB=taps; audioWake();}

function place(){
  const me=pl.lap*N+pl.idx; let p=1;
  for(const a of ais) if(a.fin!=null?(pl.fin==null||a.fin<pl.fin):(pl.fin==null&&a.lap*N+a.idx>me)) p++;
  return p;
}

// ---------- timing ----------
// Every ski keeps the race clock at which it reached each course point on its latest lap (tp), and its finished lap times (lt).
function stampInit(s){s.tp=new Float32Array(N).fill(-1); s.pg=s.lap*N+s.idx; s.ln=s.lap; s.l0=0; s.lt=[];}
// After each step of a race. track() can skip several course points in one step, so every point between the furthest one
// reached before and the one reached now gets this step's time. A ski that has finished keeps its stamps from the race.
function stampSkis(){
  const t=wd.t;
  for(const s of skis){
    if(!s.tp||s.ln>=LAPS) continue;
    const g=s.lap*N+s.idx;
    if(g>s.pg){for(let k=s.pg+1;k<=g;k++) s.tp[((k%N)+N)%N]=t; s.pg=g;}
    if(s.lap>s.ln){s.lt.push(t-s.l0); s.l0=t; s.ln=s.lap;}
  }
}
// The interval between a rider in front and one behind, d course points apart: how long ago the one in front was where the
// other is now. Until the one in front has a stamp there (a rider who started ahead on the grid), it is the distance over the
// player's speed. ok says it came from the stamps. A lap or more apart has no interval: null. A stamp made this very step can
// round up a hair past the race clock in the Float32Array, so the interval is held at zero or more, never shown as '-0.0'.
function interval(front,back,d,sp){
  if(d>=N) return null;
  const st=front.tp?front.tp[back.idx]:-1;
  return st>=0?{v:Math.max(0,wd.t-st),ok:true}:{v:Math.max(0,d)*DS/sp,ok:false};
}
// The record for a course, a direction and a class, kept as {t, lap, sp, cp, d}: the best race time, the best lap seen in any
// counted race, the race clock at each lap crossing and named checkpoint of the best race, and when it was set. Only plain races
// and tour motos count: item races lift top speed, and crates, runs and drag are not races round the course. PKEY keeps the
// city's records apart from free play's, as it does the garage.
function recKeep(){return gmode==='single'||gmode==='tour';}
function recKey(id,r){return PKEY('rec1.'+id+'.'+(r?'r':'f')+'.'+gar.cls);}
function recLoad(id,r){
  try{
    const o=JSON.parse(load(recKey(id,r))), arr=a=>Array.isArray(a)?a.map(Number):[];
    return o&&o.t>0?{t:+o.t,lap:o.lap>0?+o.lap:0,sp:arr(o.sp),cp:arr(o.cp),d:+o.d||0}:null;
  }catch(e){return null;}
}
// how far ahead (-) or behind (+) of the same split of the record race a crossing is, for the second line of its flash. It is
// rounded to the tenth first, so a crossing level with the record reads '0.0' rather than '-0.0' or '+0.0', and is not marked bad.
function recDelta(arr,i,t){
  const r=arr&&arr[i]; if(!(r>0)) return {txt:'',cls:''};
  const d=Math.round((t-r)*10)/10; return {txt:(d<0?'-':d>0?'+':'')+Math.abs(d).toFixed(1),cls:d>0?'bad':''};
}

function board(rows){
  el.board.textContent='';
  rows.forEach((r,i)=>{
    const li=document.createElement('li'); if(r.me) li.className='me';
    const a=document.createElement('span'); a.textContent=String(i+1);
    const b=document.createElement('span'); b.textContent=r.name;
    const sm=document.createElement('small'); sm.textContent=r.craft; b.appendChild(sm);
    const c=document.createElement('span'); c.textContent=r.val;
    if(r.extra){const x=document.createElement('small'); x.textContent=r.extra; c.appendChild(x);}
    li.append(a,b,c); el.board.appendChild(li);
  });
}
// each cell is [label, value], with an optional third entry: a short note in red under the value
function statCells(cells){
  el.stats.textContent=''; el.stats.hidden=!cells.length;
  for(const c of cells){
    const d=document.createElement('div'), s=document.createElement('span'), b=document.createElement('b');
    s.textContent=c[0]; b.textContent=c[1]; d.append(s,b);
    if(c[2]){const n=document.createElement('small'); n.textContent=c[2]; d.appendChild(n);}
    el.stats.appendChild(d);
  }
}

function finish(){
  if(gmode==='crates'){crateFinish(true); return;}
  if(gmode==='run'){runFinish('made'); return;}
  //<R2 pro flag>
  if(HX.pro){proFinish(); return;}
  //</R2>
  mode='done'; finT=pl.fin; setLive(false);
  pl.ai=true; pl.skill=.8; pl.laneT=0;                        // the rider cruises on round while the results are up
  // the last lap's time, and the finish against the record race's
  const df=recDelta(rec&&rec.sp,LAPS-1,finT);
  flash('Checkered flag'+(LAPS>1&&lastLap>0?' · '+fmt(lastLap):''),df.cls,1000,df.txt);
  blip(660,.5,'square',.12);
  const rows=[{ri:pl.ri,name:pl.full+' (you)',craft:pl.craft,t:finT,me:true}];
  for(const a of ais){
    // riders still on course are placed by the pace they have held so far
    const done=Math.max(1,(a.lap*N+a.idx-FRONT)*DS), left=Math.max(0,(LAPS*N-(a.lap*N+a.idx))*DS), pace=Math.max(90,done/Math.max(finT,1));
    rows.push({ri:a.ri,name:a.full,craft:a.craft,t:a.fin!=null?a.fin:finT+left/pace,me:false});
  }
  rows.sort((a,b)=>a.t-b.t);
  const p=rows.findIndex(r=>r.me)+1, inTour=gmode==='tour', moto=tour.round%2, stopNo=tStop()+1, win=rows[0].t;
  lastRows=rows;
  if(inTour) tourScore(rows.map(r=>r.ri));
  el.place.textContent=ordinal(p);
  el.resEyebrow.textContent=(inTour?'Round '+stopNo+' · Moto '+(moto+1):'Checkered flag')+' · '+site.name+(rev?' reverse':'');
  // Where the start was the player's, its cell takes the place of the rivals' level, which moves to the summary with turn 1.
  const rs=reactStart();
  statCells([['Best lap',bestLap>0?fmt(bestLap):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Clean buoys',stat.clean+' of '+stat.turns,stat.miss?stat.miss+' missed':''],rs?['Start',startText()]:['Rivals',paceName(racePace)]]);
  board(rows.map((r,i)=>({name:r.name,craft:r.craft,val:i?'+'+(r.t-win).toFixed(1):fmt(r.t),extra:inTour?'+'+PTS[i]+' pts':'',me:r.me})));
  // The record: a faster counted race replaces it with its splits, and the best lap is kept from any counted race.
  const keep=recKeep(), record=keep&&!(rec&&rec.t<=finT);
  if(keep){
    const r3=v=>Math.round(v*1000)/1000, lap=Math.min(rec&&rec.lap>0?rec.lap:Infinity,bestLap>0?bestLap:Infinity), lapK=lap<Infinity?r3(lap):0;
    if(record) store(recKey(site.id,rev),JSON.stringify({t:r3(finT),lap:lapK,sp:splits.map(r3),cp:cpT.map(r3),d:Date.now()}));
    else if(lapK&&lapK<rec.lap) store(recKey(site.id,rev),JSON.stringify(Object.assign({},rec,{lap:lapK})));
  }
  const recTxt=!keep||!rec?'':record?' New personal best here.':' Best here '+fmt(rec.t)+' (+'+(finT-rec.t).toFixed(1)+').';
  // every lap of the player's race, and the fastest lap anyone finished; a one-lap race has only the race time
  let fl=null;
  for(const s of skis) for(const v of s.lt||[]) if(!fl||v<fl.t) fl={s,t:v};
  const laps=LAPS>1&&pl.lt&&pl.lt.length?' Laps '+pl.lt.map(fmt).join(' · ')+'.'+(fl?' Fastest lap: '+fl.s.name+(fl.s===pl?' (you)':'')+' '+fmt(fl.t)+'.':''):'';
  let tip='';
  const margin=p===1?rows[1].t-win:win-finT;
  if(riv==='auto'){
    const d=autoAdjust(p,margin);
    tip=d>.001?' The rivals will be quicker next time.':d<-.001?' The rivals will ease off a little next time.':'';
  }else if(!inTour&&!stat.miss){
    // after a missed buoy the tip below says why, which matters more than the rival level
    if(p===1&&margin>4&&riv!=='3') tip=' Winning easily? Pick a tougher rival level, or Auto, under More.';
    else if(p>=6&&riv!=='0') tip=' Tough field? Pick a gentler rival level, or Auto, under More.';
  }
  if(!tip&&stat.miss) tip=' Go round the outside of every turn buoy, with the buoy on your inside: one left on the wrong side is a missed buoy, and costs your flow and speed.';
  if(rs&&!tip&&ST.jump) tip=' Wait for the band: a tap after the 1 card and before it holds you on the line.';
  else if(rs&&!tip&&ST.late) tip=' Tap the moment the band drops: wait for the ski and it leaves late.';
  if(!tip&&p>1&&stat.clean<stat.turns/2) tip=' Take the turn buoys close, keeping each buoy on your inside, to build flow and carry more speed.';
  // prize money, and what the race took out of the ski
  const gb=build(myCraft()), prize=Math.round(PURSE[p-1]*CLASSES[gar.cls].pay*(.3+.7*racePace)*HX.purse/10)*10;
  gar.cash+=prize;
  gb.w[0]=Math.max(0,gb.w[0]-(4+.2*stat.rough)); gb.w[1]=Math.max(0,gb.w[1]-(3+1.5*gb.p[3])); gb.w[2]=Math.max(0,gb.w[2]-(3+1.2*stat.off+.1*stat.rough));
  saveGar();
  const tired=Math.min(gb.w[0],gb.w[1],gb.w[2])<60?' Your ski needs work: see the Garage.':'';
  const lvl=paceName(racePace)+' rivals', into=!rs?'':ST.turn1===1?' You took the holeshot against '+lvl+'.':
    ST.turn1!=null?' You were '+ordinal(ST.turn1)+' into turn 1 against '+lvl+'.':' Rivals: '+paceName(racePace)+'.';
  el.sum.textContent='Your time '+fmt(finT)+'.'+recTxt+laps+' Prize '+money(prize)+'.'+into+tired+tip;
  el.podBtn.hidden=inTour;
  if(inTour){el.again.textContent=moto?'Weekend overall':'Weekend standings'; resAction=showWeekend; el.swap.hidden=true;}
  else if(HX.on){el.again.textContent='Back to the city'; resAction=hsExit; el.swap.hidden=true;}
  else{el.again.textContent='Race again'; resAction=startCountdown; el.swap.hidden=false;}
  resAt=clock+(p===1?4.4:1.1);
  if(p===1) celebrate(true);
  // the city hears about an open race at the flag, and about a weekend once moto 2 is in
  if(HX.on){
    HX.won+=prize;
    if(!inTour) hsDone({kind:'open',p,prize,site:site.name,dnf:0});
    else if(moto) hsDone(weekendRes(0));
  }
}

// The series order: points, then countback (most weekend wins, then most 2nds, and so on), then the better place at the latest
// weekend. Roster order settles it only before any weekend has been run, so the player, last on the roster, no longer loses every tie.
// A save from before countback has no fin and goes straight from points to the latest weekend.
function seriesKey(){
  const L=tour.last&&tour.last.ord;
  return {F:finOk(tour.fin)?tour.fin:null,L:Array.isArray(L)&&L.length===RACERS.length?L:null};
}
// [d, why]: d>0 puts b ahead of a; why is what settled it: 'pts', a countback place (0 for wins), 'last' or 'roster'
function seriesCmp(a,b,K){
  const d=tour.pts[b]-tour.pts[a]; if(d) return [d,'pts'];
  if(K.F) for(let k=0;k<PTS.length;k++) if(K.F[a][k]!==K.F[b][k]) return [K.F[b][k]-K.F[a][k],k];
  if(K.L) return [K.L.indexOf(a)-K.L.indexOf(b),'last'];
  return [a-b,'roster'];
}
function tourOrder(){const K=seriesKey(); return RACERS.map((r,i)=>i).sort((a,b)=>seriesCmp(a,b,K)[0]);}
function craftOf(i){return CRAFTS[i===tour.r?tour.c:(i*2+1)%CRAFTS.length].name;}
// the weekend so far: after moto 1, the points it paid; after moto 2, the overall
function showWeekend(){
  el.podBtn.hidden=true; statCells([]);
  const st=TOUR[tour.last&&tour.round%2===0?tour.last.stop:tStop()], S=SITES[st[0]], rv=st[1]?' reverse':'';
  if(tour.round%2===1){
    const p1=RACERS.map(()=>0); tour.m1.forEach((ri,i)=>{p1[ri]=i+1;});
    const ord=RACERS.map((r,i)=>i).sort((a,b)=>tour.wk[b]-tour.wk[a]||p1[a]-p1[b]), pos=ord.indexOf(tour.r)+1, slot=tour.m1.indexOf(tour.r);
    el.place.textContent=ordinal(pos);
    el.resEyebrow.textContent='Weekend after moto 1 · '+S.name+rv;
    board(ord.map(i=>({name:RACERS[i].full+(i===tour.r?' (you)':''),craft:'Moto 1 '+ordinal(p1[i]),val:tour.wk[i]+' pts',extra:'',me:i===tour.r})));
    el.sum.textContent='Moto 2 lines up in the order moto 1 finished: you start on the '+(slot<5?'front':'back')+' row. Points from both motos add up to the weekend overall; a tie goes to moto 2.';
    el.again.textContent='Start moto 2'; resAction=startCountdown; el.swap.hidden=true;
  }else{
    const L=tour.last, pos=L.ord.indexOf(tour.r)+1;
    el.place.textContent=pos===1?'Winner':ordinal(pos);
    el.resEyebrow.textContent='Weekend overall · '+S.name+rv;
    board(L.ord.map((i,n)=>({name:RACERS[i].full+(i===tour.r?' (you)':''),craft:'Motos '+L.p1[i]+'\u2011'+L.p2[i],val:L.wk[i]+' pts',extra:'+'+PTS[n]+' series',me:i===tour.r})));
    el.sum.textContent=(pos===1?'You won the weekend.':RACERS[L.ord[0]].full+' won the weekend. You were '+ordinal(pos)+' overall.')+' The top three go up for the award ceremony.';
    el.again.textContent='Award ceremony'; el.swap.hidden=true;
    resAction=()=>startCeremony({eyebrow:'Award ceremony · '+S.name,title:'Weekend overall',
      rows:L.ord.slice(0,3).map(i=>({ri:i,name:RACERS[i].full+(i===tour.r?' (you)':''),val:L.wk[i]+' pts'})),after:showStandings});
  }
}
function showStandings(){
  const order=tourOrder(), pos=order.indexOf(tour.r)+1, done=tour.round>=MOTOS;
  el.podBtn.hidden=true;
  el.place.textContent=done&&pos===1?'Champion':ordinal(pos);
  el.resEyebrow.textContent=done?'Final series standings':'Series standings after round '+Math.floor(tour.round/2)+' of '+TOUR.length;
  statCells([]);
  board(order.map(i=>({name:RACERS[i].full+(i===tour.r?' (you)':''),craft:craftOf(i),val:tour.pts[i]+' pts',extra:'',me:i===tour.r})));
  if(done){
    el.sum.textContent=pos===1?'You are the series champion.':RACERS[order[0]].full+' won the series. You finished '+ordinal(pos)+'.';
    el.again.textContent='Championship ceremony'; el.swap.hidden=true;
    resAction=()=>startCeremony({eyebrow:'Season finale · '+SITES[TOUR[TOUR.length-1][0]].name,title:'Series champions',
      rows:order.slice(0,3).map(i=>({ri:i,name:RACERS[i].full+(i===tour.r?' (you)':''),val:tour.pts[i]+' pts'})),after:HX.on?hsExit:backToSetup});
  }else{
    const st=TOUR[tStop()];
    el.sum.textContent='Next: round '+(tStop()+1)+' of '+TOUR.length+' at '+SITES[st[0]].name+(st[1]?' reverse':'')+', two motos.';
    el.again.textContent='Next weekend'; resAction=startCountdown; el.swap.hidden=false;
    // in the city the next weekend is five days off, and a lot can happen in five days
    if(HX.on){el.sum.textContent='Next: round '+(tStop()+1)+' of '+TOUR.length+' at '+SITES[st[0]].name+(st[1]?' reverse':'')+', in five days.'; el.again.textContent='Back to the city'; resAction=hsExit; el.swap.hidden=true;}
  }
  el.sum.textContent+=tieLine(order,done);
}
// The board shows only points, so when the top two are level, say what puts the leader ahead.
function tieLine(order,done){
  const a=order[0], b=order[1];
  if(b==null||tour.pts[a]!==tour.pts[b]||!tour.pts[a]) return '';
  const w=seriesCmp(a,b,seriesKey())[1];
  const by=w===0?'on weekend wins':typeof w==='number'?'on weekend '+ordinal(w+1)+'s':w==='last'?'on the latest weekend\'s result':'';
  if(!by) return '';
  return ' Level on points at the top: '+(a===tour.r?'you':RACERS[a].full)+(done?' took the title ':a===tour.r?' are ahead ':' is ahead ')+by+'.';
}

// ---------- drag racing ----------
// A ladder of three rounds. Each run: stage lights, then all three ambers together at a moment you cannot predict, then the green
// four tenths after. Go on the green, or leave on the ambers and time it.
const ROUNDS=['Quarterfinal','Semifinal','Final'], DRAG_PAY=[700,1100,1800];
let ladder={round:0,opp:[]}, dg=null, taps=0;
function newLadder(){
  const o=RACERS.map((r,i)=>i).filter(i=>i!==sel.r);
  for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [o[i],o[j]]=[o[j],o[i]];}
  ladder={round:0,opp:o.slice(0,3)};
}
function loadDrag(){
  //<R2 drag strip>
  const strip=DRAG_SITE;
  //</R2>
  wd=makeWorld(strip,false); site=wd.site; rev=false; PATH=wd.path; N=wd.N; TURNS=wd.turns; LAND=wd.land;
  wd.finIdx=FRONT+Math.round(DRAG_D/DS);
  bx0=by0=1e9; bx1=by1=-1e9;
  for(const p of PATH){if(p.x<bx0)bx0=p.x;if(p.x>bx1)bx1=p.x;if(p.y<by0)by0=p.y;if(p.y>by1)by1=p.y;}
  buildProps(); if(G.on) g3Site(); else buildArt();
  idleS=0; calmT=1;
  dragReset();
}
function dragReset(){
  if(!wd||!wd.site.drag){loadDrag(); return;}
  wd.env.t=clock;
  // your ski with its drag parts; the rival rides the same build with the drag parts of its round
  const base=playerMod(), rl=ladder.round;
  pl=dragGrid(wd,sel.r,sel.c,ladder.opp[rl],dragMod(base,build(myCraft()).d),dragRT(rl,Math.random),dragMod(base,DRAG_PARTS.map(()=>rl)));
  //<R2 drag rival>
  if(HX.on) proDragDress();
  //</R2>
  skis=wd.skis; ais=[skis[1]]; racePace=1; wd.round=rl;
  if(sel.paint>=0){pl.hull=PAINTS[sel.paint]; pl.trim=lum(pl.hull)>.6?COL.ink:'#fcfdfb';}
  for(const s of skis){s.wx=[];s.wy=[];s.wa=[];s.wnx=[];s.wny=[];s.wm=0;}
  LAPS=1; set(el.lapN,'/1'); set(el.posN,'/2');
  parts=[]; finT=0; stat={vmax:0,clean:0,turns:0,miss:0,off:0,rough:0};
  stick=null; ptrs.clear(); tagA=tagB=null; gapT=0;
  // The drag readout is plain. A race retired from the pause plate in the city can leave a trend colour on the shared span,
  // and a drag run reaches here without going through reset().
  el.gapA.className=el.gapB.className='';
  camX=pl.x; camY=pl.y; camA=PATH[(pl.idx+4)%N].h; landSeen=0;
  if(G.on) g3Skis(); else dressSkis();
}
function startDrag(){
  el.start.hidden=true; el.result.hidden=true; el.pause.hidden=true; paused=false; resAt=0;
  dragReset();
  if(typeof pinInputReset==='function') pinInputReset();
  const st=2.2+Math.random()*.4, amb=st+1+Math.random()*1.6;
  dg={tt:0,stage:st,amb,green:amb+TREE,lit:0,done:false,shown:false,tapSeen:taps,trimSeen:0,lostSeen:0};
  wd.t=-(dg.green); mode='count'; calmT=.8; keys.gas=false;
  setLive(true);
  el.banT.textContent=(HX.on?'Grudge run':ROUNDS[ladder.round])+' · you vs '+ais[0].name;
  el.banH.textContent=(finePtr?'Press the up arrow or space':'Tap anywhere')+' on the green: the ambers come four tenths before it. Then tap each green trim light the instant it comes on.';
  el.banner.hidden=false;
  audioInit(); audioWake();
}
function dragUpdate(dt){
  dg.tt+=dt;
  if(mode==='count'){
    if(dg.lit<1&&dg.tt>=dg.stage){dg.lit=1; el.banner.hidden=true; blip(520,.05,'square',.05);}
    if(dg.lit<2&&dg.tt>=dg.amb){dg.lit=2; blip(440,.12,'square',.09);}
    if(dg.tt>=dg.green){mode='race'; dg.lit=3; el.banner.hidden=true; blip(880,.25,'square',.12);}
  }
  // the first touch once the stage lights are on is the launch: anything before is ignored
  const held=ptrs.size>0||!!stick||keys.gas, launch=pl.go!=null||(held&&dg.tt>=dg.stage&&!dg.done);
  const before=pl.go, tapped=taps!==dg.tapSeen; dg.tapSeen=taps;
  dragStep(wd,dt,launch,tapped&&before!=null,Math.random);
  if(pl.trims.length!==dg.trimSeen){
    dg.trimSeen=pl.trims.length; const r=pl.trims[pl.trims.length-1];
    if(pl.lost!==dg.lostSeen){dg.lostSeen=pl.lost; flash('Early tap · trim lost','bad',900); blip(160,.2,'sawtooth',.1);}
    else if(r==null){flash('Missed trim','bad',800); blip(160,.2,'sawtooth',.1);}
    else{flash((r<.17?'Perfect trim ':'Trim ')+r.toFixed(3),r<.17?'':'',800); blip(r<.17?1040:760,.08,'square',.1); buzz(10);}
  }
  if(before==null&&pl.go!=null){
    buzz(25);
    if(pl.go<0){flash('Red light','bad',1600); blip(150,.6,'sawtooth',.14);}
    else flash(pl.go.toFixed(3),'big',800);
    if(mode==='count'){mode='race'; el.banner.hidden=true;}
  }
  const o=ais[0];
  if(o.go!=null&&o.go<0&&!dg.oFoul){dg.oFoul=true; flash(o.name+' red light','',1400);}
  if(pl.v>stat.vmax) stat.vmax=pl.v;
  if(pl.lands!==landSeen){landSeen=pl.lands; shake=Math.max(shake,Math.min(4,pl.land*.06)); splash(pl.land);}
  // the run is over once both are across the line, or one is and the other is well beaten
  const a=pl.fin, b=o.fin;
  if(!dg.done&&(a!=null&&b!=null||a!=null&&wd.t>a+2||b!=null&&wd.t>b+(pl.go==null?1.5:2.5))) dragFinish();
}
function dragFinish(){
  dg.done=true; mode='done'; setLive(false); finT=pl.fin;
  const o=ais[0], pf=pl.go!=null&&pl.go<0, of=o.go<0, round=ladder.round;
  let win;
  if(pf&&of) win=pl.go>o.go;                    // both jumped it: the first to go loses
  else if(pf) win=false; else if(of) win=true;
  else if(pl.fin==null) win=false; else if(o.fin==null) win=true; else win=pl.fin<o.fin;
  const rt=pl.go, et=pl.fin!=null&&rt!=null?pl.fin-Math.max(0,rt):null, mar=pl.fin!=null&&o.fin!=null?Math.abs(o.fin-pl.fin):null;
  el.place.textContent=win?(round===2&&!HX.on?'Winner':'Win'):pf?'Red light':'Loss';
  el.resEyebrow.textContent=(HX.on?'Grudge run':ROUNDS[round])+' · '+site.name;
  statCells([['Reaction',rt==null?'–':rt<0?'Red':rt.toFixed(3)],['1,000 ft',et==null?'–':et.toFixed(2)],['Trap',pl.trap?Math.round(pl.trap*MPH)+' mph':'–'],['Margin',mar==null?'–':mar.toFixed(3)]]);
  const tr=s=>s.trims.length?' · trims '+s.trims.map(x=>x==null?'miss':x.toFixed(2).replace(/^0/,'')).join(' '):'';
  const row=(s,me)=>({name:s.full+(me?' (you)':''),craft:'RT '+(s.go==null?'–':s.go<0?'red light':s.go.toFixed(3))+tr(s),val:s.fin!=null?s.fin.toFixed(3):'–',extra:'',me});
  board(win?[row(pl,true),row(o,false)]:[row(o,false),row(pl,true)]);
  const pay=CLASSES[gar.cls].pay, prize=Math.round((win?DRAG_PAY[round]:150)*pay*HX.purse/10)*10, gb=build(myCraft());
  gar.cash+=prize; gb.w[0]=Math.max(0,gb.w[0]-1.5); gb.w[1]=Math.max(0,gb.w[1]-(1+.6*gb.p[3])); gb.w[2]=Math.max(0,gb.w[2]-1.5); saveGar();
  let tip='';
  if(pf) tip=' You went '+(-rt).toFixed(3)+' before the green.';
  else if(!win&&rt!=null&&pl.trims.some(x=>x==null||x>.3)) tip=pl.lost?' Tap only when the trim light is on: an early tap costs you the next trim.':' Hit the trim lights quicker: each slow or missed one gives away speed for the rest of the run.';
  else if(!win&&rt!=null&&build(myCraft()).d.some(l=>l<ladder.round)) tip=' Your rival had more drag parts. See Drag parts in the Garage.';
  else if(!win&&rt!=null&&rt>.15) tip=' The ambers come exactly four tenths before the green: start your thumb moving on them.';
  else if(!win&&rt!=null) tip=' Close. A few hundredths sooner off the tree wins it.';
  el.sum.textContent=(win&&round===2?'You won the ladder. ':'')+'Prize '+money(prize)+'.'+tip;
  if(HX.on){
    //<R2 drag rival>
    el.sum.textContent=(win?'You beat '+dragRival().name+' to the line.':dragRival().name+' takes it.')+tip;
    el.again.textContent=HX.back; resAction=hsExit; el.swap.hidden=true; el.podBtn.hidden=true; resAt=clock+1.3;
    //</R2>
    hsDone({kind:'drag',win,red:pf,dnf:0}); return;
  }
  if(win&&round<2){ladder.round++; el.again.textContent='Next: '+ROUNDS[ladder.round].toLowerCase()+' vs '+RACERS[ladder.opp[ladder.round]].name; resAction=startDrag;}
  else{el.again.textContent=win?'Run the ladder again':'Start the ladder over'; resAction=()=>{newLadder(); startDrag();};}
  el.swap.hidden=false; el.podBtn.hidden=true;
  resAt=clock+1.3;
  if(win&&round===2){celebrate(false); resAt=clock+3.4;}
}
function dragHud(dt){
  const o=ais[0], t=mode==='done'?(pl.fin!=null?pl.fin:wd.t):Math.max(0,wd.t);
  set(el.pos,String(pl.dist>=o.dist?1:2)); set(el.time,t.toFixed(2)); set(el.lap,'1');
  set(el.mph,String(Math.round(pl.v*MPH)));
  set(el.rpm,(Math.round(pl.rpm/50)*50).toLocaleString('en-US')+' rpm');
  const f=clamp((pl.rpm-1200)/7700,0,1);
  if(Math.abs(f-revShown)>.004){revShown=f; el.revFill.style.transform='scaleX('+(1-f).toFixed(3)+')';}
  gapT-=dt;
  if(gapT<=0){
    gapT=.15;
    const d=(o.dist-pl.dist)/FT;
    if(mode==='race'&&(pl.go!=null||o.go!=null)) set(el.gapA,(d>0?'▲ ':'▼ ')+o.name+' '+Math.round(Math.abs(d))+' ft');
    else set(el.gapA,mode==='count'?'▲ '+o.name+' · next lane':'');
    set(el.gapB,'');
  }
}
// the tree, drawn at the top of the screen: two stage lights, three ambers, green, red. Then the trim light, mid-screen.
function dragOverlay(){
  if(!dg) return;
  dragTreeLights(); dragTrimLight();
}
function dragTreeLights(){
  const fade=mode==='count'?1:clamp(1-(wd.t-.5)/.35,0,1);
  if(fade<=0) return;
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.globalAlpha=fade;
  const x=W/2, y0=hudBottom+40, r=Math.min(16,W*.04), gap=r*2.5, pf=pl.go!=null&&pl.go<0;
  const lights=[['#fff4c0',dg.lit>=1,.65],['#fff4c0',dg.lit>=1,.65],['#ffb020',dg.lit===2,1],['#ffb020',dg.lit===2,1],['#ffb020',dg.lit===2,1],['#36e27a',dg.lit>=3&&!pf,1],['#ff3b30',pf,1]];
  ctx.fillStyle='rgba(6,20,26,.82)'; ctx.beginPath(); ctx.roundRect?ctx.roundRect(x-r*1.9,y0-r*1.6,r*3.8,gap*(lights.length-1)+r*3.2,r):ctx.rect(x-r*1.9,y0-r*1.6,r*3.8,gap*(lights.length-1)+r*3.2); ctx.fill();
  lights.forEach((L,i)=>{
    const y=y0+i*gap, rr=r*L[2];
    ctx.beginPath(); ctx.arc(x,y,rr,0,TAU);
    if(L[1]){ctx.shadowColor=L[0]; ctx.shadowBlur=rr*1.6; ctx.fillStyle=L[0];}
    else{ctx.shadowBlur=0; ctx.fillStyle='rgba(255,255,255,.1)';}
    ctx.fill(); ctx.shadowBlur=0;
  });
  ctx.globalAlpha=1;
}
function dragTrimLight(){
  if(pl.go!=null&&pl.fin==null&&mode!=='idle'){
    ctx.setTransform(DPR,0,0,DPR,0,0);
    const x=W/2, y=H*.56, R=Math.min(46,W*.12), on=pl.ton!=null;
    // three pips: how the trims went
    for(let i=0;i<TRIM_AT.length;i++){
      const r=pl.trims[i], px=x+(i-1)*26, py=y+R+26;
      ctx.beginPath(); ctx.arc(px,py,7,0,TAU);
      ctx.fillStyle=i>=pl.trims.length?'rgba(6,20,26,.5)':r==null?COL.red:r<.17?'#36e27a':COL.yellow; ctx.fill();
      ctx.lineWidth=2; ctx.strokeStyle='rgba(241,251,248,.8)'; ctx.stroke();
    }
    if(on){
      const a=wd.t-pl.ton, k=1-Math.min(1,a/TRIM_LATE);
      ctx.beginPath(); ctx.arc(x,y,R,0,TAU); ctx.fillStyle='rgba(6,20,26,.7)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x,y,R*.82,0,TAU); ctx.shadowColor='#36e27a'; ctx.shadowBlur=R; ctx.fillStyle='#36e27a'; ctx.fill(); ctx.shadowBlur=0;
      // a ring that runs out: the time left to tap
      ctx.beginPath(); ctx.arc(x,y,R+5,-Math.PI/2,-Math.PI/2+TAU*k); ctx.lineWidth=5; ctx.strokeStyle='#f1fbf8'; ctx.stroke();
      ctx.font="italic 800 "+Math.round(R*.62)+"px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#06202a'; ctx.fillText('TAP',x,y+2);
    }
  }
}

//@tele
//@arcade

// ---------- input ----------
function readInput(dt){
  const kS=(keys.right?1:0)-(keys.left?1:0);
  inp.brk=keys.lift?1:0;
  // In Slide the touch that launched the ski off the line is not a braking thumb, even with the steering thumb already down,
  // until it is lifted.
  const more=ptrs.size-(ST.id!=null&&ptrs.has(ST.id)?1:0);
  if(opt.ctrl==='slide'&&stick){
    // the bars follow the thumb: slide it left or right of where it landed. A second thumb is the brake.
    const dx=stick.x-stick.ox, a=Math.abs(dx)-5;
    inp.steer=a>0?clamp((dx<0?-a:a)/(SLIDE[opt.feel]||SLIDE.mid),-1,1):0; inp.dig=false;
    if(more) inp.brk=1;
    return;
  }
  let L=keys.left, R=keys.right;
  if(opt.ctrl==='hold') for(const x of ptrs.values()){if(x<W/2)L=true;else R=true;}
  else if(more) inp.brk=1;
  if(L!==padL){padL=L; el.padL.classList.toggle('on',L);}
  if(R!==padR){padR=R; el.padR.classList.toggle('on',R);}
  // A side held turns that way; both sides together is the brake. Thumbs that overlap for a moment while
  // swapping sides are not braking: until the overlap has lasted, the newer thumb steers.
  if(L&&R){
    bothT+=dt;
    if(bothT>.14){inp.steer=0; inp.brk=1;} else inp.steer=lastSide;
  }else{bothT=0; inp.steer=R?1:L?-1:kS;}
  inp.dig=true;
}

function spray(dt){
  for(const s of skis){
    if(s.v<90||parts.length>150) continue;
    const hard=Math.abs(s.lean)>.55||Math.abs(s.slip)>36, wet=s.rough>.45;
    if(!hard&&!wet) continue;
    if(Math.random()>dt*(hard?34:20)) continue;
    const c=Math.cos(s.h), sn=Math.sin(s.h), out=s.lean>0?-1:1, k=hard?out:(Math.random()<.5?-1:1);
    parts.push({x:s.x-c*12-sn*k*9,y:s.y-sn*12+c*k*9,vx:s.vx*.35-sn*k*70,vy:s.vy*.35+c*k*70,r:3+Math.random()*3,life:1,max:.35+Math.random()*.25});
  }
}

// ---------- the start ----------
// In a race or a tour (and so in the city's open races and race weekends) the start is the player's. The band drops at a
// moment nobody can predict, BAND_WIN seconds after the 1 card, and the ski goes on the first fresh tap or up arrow after
// it. A fresh tap after the 1 card and before the band jumps it: the ski is then held START_JUMP seconds from the band. With
// no tap the ski goes by itself START_LATE seconds after the band. Each rival leaves RIV_REACT later than its launch rating
// alone would say, give or take RIV_JIT each race, which stands for the time a person's eye, thumb and screen take.
// Every other mode keeps the band at 3 s and the ski's own .1 s launch: in items the up arrow is the item button, crates
// are solo, the drag strip has its own tree, and runs from the law are tuned to that launch.
// The window, the jump hold and RIV_REACT are first guesses, for Dustin to set once he has done a few starts on his phone.
const BAND_WIN=[.8,2.0], START_JUMP=1.0, START_LATE=.5, RIV_REACT=.08, RIV_JIT=.04;
//<R2 pro start>
// a pro moto and a duel start on the player's reaction too; qualifying and practice are ridden alone and keep the plain launch
const reactStart=()=>gmode==='single'||gmode==='tour'||gmode==='pro'||gmode==='duel';
//</R2>
// The start as it happens. band: when the band drops, on the countT clock. taps1 and tapsB: the tap count at the 1 card and
// at the band, so that only fresh taps count. go: the ski has been let go. react: seconds from the band to the launching tap.
// jump, late: how it went otherwise. at: how far along the course (lap*N+idx) the first turn buoy is. turn1: the player's
// place when the first ski got round it. tap: the pointer of the latest tap (null for a key). id: the launching pointer.
const ST={band:3,taps1:0,tapsB:0,go:false,jump:false,late:false,react:null,turn1:null,at:0,tap:null,id:null};
function startText(){return ST.jump?'Jump':ST.late?'Late':ST.react!=null?ST.react.toFixed(3).replace(/^0/,''):'–';}

// ---------- frame ----------
const CFG={aids:true,rate:3.6,lock:1,help:HELP};
function update(dt){
  {const f=FEEL[opt.feel]||FEEL.mid; CFG.aids=opt.aids==='on'; CFG.rate=f[0]; CFG.lock=f[1];}
  clock+=dt; wd.env.t=clock;
  if(flashUntil&&clock>flashUntil){el.flash.className='flash';flashUntil=0;}
  if(resAt&&clock>=resAt){resAt=0; if(mode==='done') el.result.hidden=false;}
  // The ski waits on the line for a fresh tap after the band, or goes by itself once START_LATE has run out. This comes
  // before the touches are read, so the launching touch is never taken for a brake, not even for one step.
  if(mode==='race'&&reactStart()&&!ST.go&&pl.hold>8){
    if(taps!==ST.tapsB){
      ST.go=true; ST.react=wd.t; ST.id=ST.tap; pl.hold=0;
      // Any other touch already down (bar Slide's steering thumb) was resting from before: it is forgotten until it is
      // lifted, so it can neither brake with the launching touch nor fight it for the bars.
      for(const id of [...ptrs.keys()]) if(id!==ST.id) ptrs.delete(id);
      flash(ST.react.toFixed(3),'big',700); blip(1040,.08,'square',.1); buzz(20);
    }else if(wd.t>=START_LATE){ST.go=ST.late=true; pl.hold=0; flash('Late off the line','bad',900);}
  }
  readInput(dt);
  if(typeof pinInput==='function'&&(mode==='race'||mode==='count')) pinInput();
  if(cele) celeStep(dt);
  if(gmode==='drag'){if(mode!=='idle') dragUpdate(dt);}
  else{
  if(mode==='count'){
    countT+=dt;
    // as on a real line: the 2 card, the 1 card, then the band goes, at 3 s or, in a race or a tour, when nobody can predict
    if(card<1&&countT>=.7){card=1; flash('2','big',800); blip(440,.12,'square',.1);}
    if(card<2&&countT>=1.8){card=2; flash('1','big',800); blip(440,.12,'square',.1); ST.taps1=taps;}
    // A fresh tap after the 1 card jumps the band. One seen in the step the band falls was made before it could be seen.
    if(reactStart()&&card===2&&!ST.jump&&taps!==ST.taps1){ST.jump=true; flash('Jumped the band','bad',1400); blip(150,.4,'sawtooth',.12); buzz(40);}
    if(countT>=ST.band){
      mode='race'; wd.go=true; el.banner.hidden=true;
      if(reactStart()){
        // a jumper is held from the band; a ski on autopilot (the test hook) goes as it always has; anyone else waits for a tap
        pl.hold=ST.jump?START_JUMP:pl.ai?.1:9; ST.tapsB=taps;
      }
      if(ST.jump) flash('Jumped the band','bad',START_JUMP*1000); else flash('Go','big now',650);
      blip(880,.35,'square',.14); buzz(30);
    }
  }
  if(mode==='podium'){if(cer) cer.t+=dt;}
  else if(mode!=='idle'){
    if(isArc()&&mode==='race') arcadePre(dt);
    if(mode==='race') playerDrive(pl,wd,dt,inp,CFG);
    else if(mode==='count'){pl.steer=0; pl.thr=0; pl.brk=0;}
    simStep(wd,dt);
    if(mode==='race') stampSkis();
    //<R2 pro step>
    if(HX.pro&&mode==='race') proStep(dt);
    //</R2>
    if(isArc()&&mode==='race') arcadeStep(dt);
    if(mode==='race'){
      if(pl.v>stat.vmax) stat.vmax=pl.v;
      // The holeshot: once the first ski is round the first turn buoy, the player's place then is kept and called out.
      if(reactStart()&&ST.turn1==null&&ST.at>0){
        let lead=null;
        for(const s of skis) if(s.lap*N+s.idx>=ST.at&&(!lead||s.lap*N+s.idx>lead.lap*N+lead.idx)) lead=s;
        if(lead){
          ST.turn1=place();
          if(ST.turn1===1){flash('Holeshot','',1400); blip(990,.25,'square',.12); buzz(25);}
          else{let o=null; for(const s of ais) if(!o||s.lap*N+s.idx>o.lap*N+o.idx) o=s; flash(o.name+' holeshot','',1400);}
        }
      }
      // Runs from the law (a getaway line) and the crate run (crates and mines sit across the lane) do not judge missed buoys.
      const f=flowStep(pl,wd,!wd.run&&gmode!=='crates');
      if(f>0||f===-2) stat.turns++;
      if(f===1){
        stat.clean++; blip(700+pl.flow*90,.07,'sine',.07); buzz(8);
        // the first turn buoy's flash is the holeshot call instead
        if(pl.flow>flowShown&&!(reactStart()&&stat.turns===1)) flash(pl.flow===5?'Full flow':'Flow '+pl.flow,'',pl.flow===5?900:550);
      }else if(f===-2){
        // a buoy left on the wrong side: flowStep has taken the flow, and the engine is held back for a while
        stat.miss++; pl.miss=MISS_HOLD; flash('Missed buoy','bad',1100); blip(130,.35,'sawtooth',.14); buzz(30);
      }else if(f<0) blip(200,.2,'sawtooth',.1);
      // off course: the call repeats while it lasts, but not over a missed buoy called in the last 1.1 s
      if(pl.out>0){if(pl.out<=dt*1.5) stat.off++; if(!(pl.miss>MISS_HOLD-1.1)) flash('Off course','bad',300);}
      if(pl.resc!==rescSeen){rescSeen=pl.resc; flash('Back on course','',1100);}
      // a named checkpoint passed: its name and the time so far
      if(wd.cps) for(let i=0;i<wd.cps.length;i++){
        const c=wd.cps[i], k=pl.lap*64+i;
        if(!cpSeen.has(k)&&pl.lap>=0&&(pl.idx-c.idx+N)%N<30){
          cpSeen.add(k); cpT.push(wd.t);
          const d=recDelta(rec&&rec.cp,cpT.length-1,wd.t); flash(c.name+' · '+fmt(wd.t),d.cls,1600,d.txt);
        }
      }
      // a one-lap race is on its last lap from the start: the white flag comes out once the field is under way
      if(LAPS===1&&!isArc()&&!cpSeen.has(-1)&&pl.lap===0&&pl.idx>FRONT+40){cpSeen.add(-1); flash('White flag · one lap','',1600); whiteFlag();}
      // laps count up only: dropping back behind the line and crossing it again is not a lap
      if(pl.lap>lapSeen){
        const lt=wd.t-lapStart; lapStart=wd.t; lastLap=lt; splits.push(wd.t);
        if(!(bestLap>0)||lt<bestLap) bestLap=lt;
        if(pl.lap<LAPS){
          // every crossing shows the lap just finished, and how it stands against the same crossing of the record race
          const d=recDelta(rec&&rec.sp,pl.lap-1,wd.t);
          flash((pl.lap===LAPS-1?'White flag · ':'Lap '+(pl.lap+1)+' · ')+fmt(lt),d.cls,1600,d.txt);
          // a note for each lap crossed, and the white flag's double note for the last lap (the finish has its own)
          if(pl.lap===LAPS-1) whiteFlag(); else blip(660,.12,'square',.09);
        }
        lapSeen=pl.lap;
      }
      knocks(dt);
      if(pl.lands!==landSeen){
        // back on the water: a splash, and a warning if the bars were turned when it came down
        landSeen=pl.lands; shake=Math.max(shake,Math.min(5,pl.land*.07)); splash(pl.land);
        if(pl.land>18&&pl.crook>.7){stat.rough++; flash('Rough landing','bad',700); buzz(18);}
      }
      if(gmode==='run'&&runTick(dt)){}
      else if(pl.fin!=null) finish();
    }
    if(!G.on) spray(dt);
  }
  }

  for(let i=parts.length-1;i>=0;i--){
    const p=parts[i]; p.life-=dt/p.max; p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.life<=0){parts[i]=parts[parts.length-1];parts.pop();}
  }
  for(const g of TURNS) if(g.wob>0) g.wob=Math.max(0,g.wob-dt*2.5);
  shake=calm?0:Math.max(0,shake-dt*22);

  // Camera. The view follows the course, not the bars: the lane ahead always runs up the screen, so left is left and
  // right is right, and a tap on the bars turns the ski without swinging the whole picture.
  const zr=viewZoom(); let zt;
  if(mode==='idle'){
    idleS=(idleS+dt*4)%N;
    const i=Math.floor(idleS), p=PATH[i], f=Math.min(1,dt*2);
    camX+=(p.x-camX)*f; camY+=(p.y-camY)*f; camA+=angDiff(PATH[(i+10)%N].h,camA)*Math.min(1,dt*.9); zt=zr*.8;
  }else{
    const a=PATH[(pl.idx+2+Math.round(pl.v*.4/DS))%N].h, f=Math.min(1,dt*16);
    camA+=angDiff(a,camA)*Math.min(1,dt*2.5);
    camX+=(pl.x-camX)*f; camY+=(pl.y-camY)*f;
    zt=zr*(mode==='count'?.92:1-.04*pl.v/VMAX);
  }
  zoom+=(zt-zoom)*Math.min(1,dt*1.5);
  hud(dt);
}

function hud(dt){
  if(gmode==='drag'){dragHud(dt); return;}
  if(gmode==='run'){runHud(); return;}
  if(gmode==='crates'){set(el.pos,String(arc?arc.got:0)); set(el.lap,String(arc?Math.max(0,arc.lives):3)); set(el.time,fmt(mode==='done'?finT:mode==='race'?wd.t:0)); set(el.mph,String(Math.round(pl.v*MPH))); set(el.gapA,''); set(el.gapB,''); return;}
  const racing=mode==='race', t=mode==='done'?finT:racing?wd.t:0;
  set(el.pos,String(racing||mode==='done'?place():1));
  set(el.time,fmt(t));
  set(el.lap,String(clamp(pl.lap+1,1,LAPS)));
  set(el.mph,String(Math.round(pl.v*MPH)));
  set(el.rpm,(Math.round(pl.rpm/50)*50).toLocaleString('en-US')+' rpm');
  const f=clamp((pl.rpm-1200)/7700,0,1);
  if(Math.abs(f-revShown)>.004){revShown=f; el.revFill.style.transform='scaleX('+(1-f).toFixed(3)+')';}
  if(pl.flow!==flowShown){
    flowShown=pl.flow;
    for(let i=0;i<5;i++) el.flow.children[i+1].className=i<pl.flow?'on':'';
  }
  gapT-=dt;
  if(gapT<=0){
    gapT=.25; tagA=tagB=null;
    let a='',b='',ca='',cb='';
    if(racing){
      // the nearest rider ahead and behind; of riders who have finished, the last one in is the nearest ahead
      const me=pl.lap*N+pl.idx, sp=Math.max(110,pl.v); let ad=1e12, bd=1e12;
      for(const s of ais){
        const d=s.fin!=null?1e9-s.fin:s.lap*N+s.idx-me;
        if(d>0&&d<ad){ad=d;tagA=s;}
        if(d<=0&&-d<bd){bd=-d;tagB=s;}
      }
      // Intervals in seconds: how long ago the rider ahead was where you are, and how long ago you were where the rider behind is.
      // A rider who has finished is as far ahead as where they crossed the line.
      const ia=tagA?interval(tagA,pl,tagA.fin!=null?tagA.pg-me:ad,sp):null, ib=tagB?interval(pl,tagB,bd,sp):null;
      a=tagA?'▲ '+tagA.name+' '+(ia?ia.v.toFixed(1):'+1 lap'):'▲ Leading';
      b=tagB?'▼ '+tagB.name+' '+(ib?ib.v.toFixed(1):'+1 lap'):'';
      // The trend over the last three seconds, for the same rider read from the stamps both times: green when the rider ahead
      // comes back to you or the rider behind drops away, red the other way.
      const o=gapH.length>=GAP_HIST?gapH[0]:null, tr=(x,y)=>x&&y&&x.ok&&y.ok&&Math.abs(x.v-y.v)>GAP_TREND?x.v-y.v:0;
      if(o&&o.a===tagA){const t=tr(ia,o.ia); ca=t<0?'up':t>0?'dn':'';}
      if(o&&o.b===tagB){const t=tr(ib,o.ib); cb=t>0?'up':t<0?'dn':'';}
      gapH.push({a:tagA,ia,b:tagB,ib}); if(gapH.length>GAP_HIST) gapH.shift();
    }
    //<R2 marked rivals>
    // with marked rivals the second line is theirs: each one's gap to you
    if(HX.pro&&racing){const m=proMarkLine(); if(m){b=m; cb='';}}
    //</R2>
    set(el.gapA,a); set(el.gapB,b);
    if(el.gapA.className!==ca) el.gapA.className=ca;
    if(el.gapB.className!==cb) el.gapB.className=cb;
  }
}

//@draw
//@r3
//@pro3
//@party

function resize(){
  // level 3 draws at the screen's full pixel density (3 on recent iPhones); a device that cannot hold the frame rate steps down
  DPR=qDpr(QUAL);
  {const q=document.querySelectorAll('.qnow'), s='Drawing at '+(Math.round(DPR*10)/10)+'x now'; for(let i=0;i<q.length;i++) set(q[i],s);}
  W=cv.clientWidth||window.innerWidth||390; H=cv.clientHeight||window.innerHeight||700;
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR);
  const r=el.hud.getBoundingClientRect(); hudBottom=(r&&r.bottom>20?r.bottom:98)-16;
  // the phone's bottom inset (the home bar), read from where the steering pads sit: 22 px above it, shown or hidden
  safeB=Math.max(0,(parseFloat(getComputedStyle(el.padL).bottom)||22)-22);
  if(G.on){G.r.setPixelRatio(DPR); G.r.setSize(W,H,false); G.cam.aspect=W/H; G.cam.updateProjectionMatrix(); return;}
  // sunlight and vignette are smooth, so they are painted small and stretched over the frame
  {const w=Math.ceil(W/3), h=Math.ceil(H/3), c=mk(w,h), x=c.getContext('2d');
   let g=x.createRadialGradient(w*.1,-h*.06,0,w*.1,-h*.06,Math.hypot(w,h)*.85);
   g.addColorStop(0,'rgba(255,243,212,.26)'); g.addColorStop(.4,'rgba(255,243,212,.07)'); g.addColorStop(1,'rgba(255,243,212,0)');
   x.fillStyle=g; x.fillRect(0,0,w,h);
   g=x.createRadialGradient(w/2,h*.6,Math.min(w,h)*.35,w/2,h*.6,Math.hypot(w,h)*.72);
   g.addColorStop(0,'rgba(6,32,42,0)'); g.addColorStop(1,'rgba(6,32,42,.4)');
   x.fillStyle=g; x.fillRect(0,0,w,h); lightCv=c;}
  // tiles are painted at about the sharpness the race camera shows them
  const ts=clamp(viewZoom()*DPR,.8,1.5);
  if(Math.abs(ts-TS)>.01){TS=ts; tiles.clear();}
}

// ---------- setup plate ----------
function miniBar(v,lo,hi){
  const bar=document.createElement('span'); bar.className='bar';
  const fill=document.createElement('b'); fill.style.width=Math.round(clamp((v-lo)/(hi-lo),.05,1)*100)+'%';
  bar.appendChild(fill); return bar;
}
function summary(){
  //<R2 pro summary>
  if(HX.pro){proSummary(); return;}
  //</R2>
  const r=RACERS[sel.r], c=CRAFTS[sel.c];
  const where=gmode==='drag'?'Drag strip, 1,000 ft':gmode==='crates'?SITES[sel.s].name+' crate run':gmode==='items'?SITES[sel.s].name+' item race':gmode==='tour'?'Tour, round '+(tStop()+1)+' of '+TOUR.length+', moto '+(tour.round%2+1):SITES[sel.s].name;
  set(el.setup,r.full+' #'+r.num+' · '+c.name+' · '+where+' · '+CLASSES[gar.cls].name+' class · '+money(gar.cash));
  // what this rider on this craft adds up to
  el.ride.textContent='';
  const gm=playerMod();
  for(const m of [['Speed',c.top*gm.top,.88,1.12],['Launch',c.acc*r.launch*gm.acc*gm.launch,.7,1.6],['Turning',c.turn*r.corner*gm.turn,.8,1.45],['Rough water',c.stab*r.chopR*gm.stab,.76,1.85]]){
    const d=document.createElement('div'), s=document.createElement('span'); s.textContent=m[0];
    d.append(s,miniBar(m[1],m[2],m[3])); el.ride.appendChild(d);
  }
}
function press(sel0,i){
  const opts=el.list.querySelectorAll(sel0);
  for(let j=0;j<opts.length;j++) opts[j].setAttribute('aria-pressed',String(j===i));
}
function craftIcon(sh){
  const NS='http://www.w3.org/2000/svg', svg=document.createElementNS(NS,'svg'), B=sh.B, b=(B*.84).toFixed(1);
  svg.setAttribute('viewBox','-25 -13 54 26'); svg.setAttribute('class','cf'); svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(NS,'path');
  p.setAttribute('d','M'+sh.L+' 0Q'+sh.bow+' '+(-B)+' -6 '+(-B)+'L'+(-sh.S)+' -'+b+'L'+(-sh.S)+' '+b+'L-6 '+B+'Q'+sh.bow+' '+B+' '+sh.L+' 0Z');
  p.setAttribute('fill','currentColor');
  const r=document.createElementNS(NS,'rect');
  r.setAttribute('x',String(1-sh.seat)); r.setAttribute('y','-4'); r.setAttribute('width',String(sh.seat)); r.setAttribute('height','8');
  svg.append(p,r); return svg;
}
const siteShapes=[];
// a thumbnail of the course for the site list
function siteIcon(i){
  if(!siteShapes[i]){
    const C=buildCourse(SITES[i],false); let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const p of C.path){if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y;}
    const k=46/(y1-y0), pts=[];
    for(let j=0;j<C.N;j+=5){const p=C.path[j]; pts.push(((p.x-x0)*k+3).toFixed(1)+','+((p.y-y0)*k+3).toFixed(1));}
    siteShapes[i]={pts:pts.join(' '),w:Math.ceil((x1-x0)*k+6)};
  }
  const NS='http://www.w3.org/2000/svg', svg=document.createElementNS(NS,'svg'), sh=siteShapes[i];
  svg.setAttribute('viewBox','0 0 '+sh.w+' 52'); svg.setAttribute('class','ci'); svg.setAttribute('aria-hidden','true');
  const pg=document.createElementNS(NS,'polygon');
  pg.setAttribute('points',sh.pts); pg.setAttribute('fill','none'); pg.setAttribute('stroke','currentColor');
  // a wide course is drawn smaller to fit the box, so its line is drawn thicker to stay as bold as the others
  pg.setAttribute('stroke-width',String(3*Math.max(1,sh.w/52))); pg.setAttribute('stroke-linejoin','round');
  svg.appendChild(pg); return svg;
}
function syncOpts(){
  const bs=document.querySelectorAll('[data-k]');
  for(let i=0;i<bs.length;i++) bs[i].setAttribute('aria-pressed',String(opt[bs[i].getAttribute('data-k')]===bs[i].getAttribute('data-v')));
  for(const r of RIV) $('rv'+r).setAttribute('aria-pressed',String(r===riv));
  el.lvLabel.textContent=riv==='auto'?'Rivals: Auto, now at '+paceName(autoPace)+' pace':'Rivals: '+LEVELS[+riv].name;
  document.body.classList.toggle('pads',opt.ctrl==='hold');
}
function setOpt(k,v){
  opt[k]=v;
  // In the city the race's Sound is the city's speaker switch, so a change here shows in You, and free play's choice is left alone.
  //<R2 pro settings>
  // In pro the race's Sound is the tour's own switch (tour.snd), so a change here shows in You, and every other setting made in
  // the pits is saved under the tour's keys: free play's choices are left alone.
  if(k==='sound'&&HX.on){try{localStorage.setItem('tour.snd',v==='on'?'1':'0');}catch(e){}}
  else store(PKEY('o8.'+k),v);
  //</R2>
  if(k==='ctrl'){stick=null; ptrs.clear();}
  if(k==='sound'&&v==='on'){audioInit(); audioWake();}
  // Sharp goes to the top level at once; back on Auto, the level found today (or the top one) is tried again from a fresh start.
  if(k==='pic'){qReset(); QUAL=qLoad(); resize();}
  syncOpts();
}
function buildOpts(box,pre){
  for(const o of OPTS){
    const row=document.createElement('div'); row.className='orow';
    const lab=document.createElement('div'); lab.className='eyebrow'; lab.textContent=o[1];
    const seg=document.createElement('div'); seg.className='tabs '+(o[2].length===3?'three':'two');
    o[2].forEach(c=>{
      const b=document.createElement('button'); b.type='button'; b.className='tab'; b.id=pre+o[0]+c[0];
      b.setAttribute('data-k',o[0]); b.setAttribute('data-v',c[0]); b.textContent=c[1];
      b.addEventListener('click',()=>setOpt(o[0],c[0]));
      seg.appendChild(b);
    });
    row.append(lab,seg);
    // a phone on silent mutes the page's sound whatever this says
    if(o[0]==='sound'){const n=document.createElement('div'); n.className='fine'; n.textContent='Silent mode on the phone mutes it'; row.appendChild(n);}
    // the pixel density the race is drawn at now, kept up to date by resize()
    if(o[0]==='pic'){const n=document.createElement('div'); n.className='fine qnow'; row.appendChild(n);}
    box.appendChild(row);
  }
}
function refreshSetup(){
  const t=gmode==='tour', live=t&&tourLive();
  const dr=gmode==='drag';
  el.modeS.setAttribute('aria-pressed',String(gmode==='single')); el.modeT.setAttribute('aria-pressed',String(t)); el.modeD.setAttribute('aria-pressed',String(dr)); el.modeI.setAttribute('aria-pressed',String(gmode==='items')); el.modeC.setAttribute('aria-pressed',String(gmode==='crates'));
  el.tabS.textContent=t?'Stops':'Site'; el.tabS.disabled=dr;
  el.go.textContent=dr&&HX.on?'Line up against '+dragRival().name:dr?(ladder.round?'Run the '+ROUNDS[ladder.round].toLowerCase()+' vs '+RACERS[ladder.opp[ladder.round]].name:'Start the ladder'):gmode==='items'?'Start item race':gmode==='crates'?'Start crate run':!t?'Start race':live?(tour.round%2?'Start moto 2':'Start round '+(tStop()+1)):'Start tour';
  el.quit.hidden=!live||dr||HX.on; el.quit.textContent='Abandon tour'; quitArm=false;
  // from the city the plate is the pits for one thing: a weekend, an open race, a drag run, or the garage with nothing to start
  el.go.hidden=HX.on&&HX.kind==='garage';
  el.startEyebrow.textContent=!HX.on?'Closed course · 10 riders':HX.kind==='garage'?'Tommy\'s Garage · your ski':t?'Race weekend · 10 riders':dr?'Drag strip · you against '+dragRival().name:'Open race · 10 riders';
  syncOpts(); summary(); showTab(tab);
  //<R2 pro pits>
  if(HX.pro) proSetup();
  //</R2>
}
function setMode(m){
  gmode=m; store('mode',m); hudLabels(); document.body.classList.toggle('drag',m==='drag');
  if(m==='tour'&&tourLive()){sel.r=tour.r; sel.c=tour.c;}
  stage(); refreshSetup();
}
function showTab(t){
  if(gmode==='drag'&&t==='s') t='r';
  tab=t;
  for(const k of ['R','C','G','S','H']) el['tab'+k].setAttribute('aria-pressed',String(k.toLowerCase()===t));
  el.rules.hidden=t!=='h'; el.list.hidden=t==='h'||t==='g'; el.garage.hidden=t!=='g';
  if(t==='g'){buildGarage(); el.panel.scrollTop=0; return;}
  el.list.textContent=''; el.list.className='list'+(t==='c'?' craft':''); el.panel.scrollTop=0;
  if(t==='h') return;
  const inTour=gmode==='tour';
  if(t==='s'&&inTour){
    const cur=Math.floor(tour.round/2);
    TOUR.forEach((st,i)=>{
      const s=SITES[st[0]], d=document.createElement('div'); d.className='opt site'+(i===cur?' cur':'');
      const l=document.createElement('span'); l.textContent=s.name;
      const sm=document.createElement('small'); sm.textContent='Round '+(i+1)+(st[1]?' · reverse':'')+' · two motos · '+lapsTxt(s.laps)+' each'; l.appendChild(sm);
      const n=document.createElement('span'); n.className='laps'; n.textContent=i<cur?(tour.hist[i]?ordinal(tour.hist[i])+' overall':'Done'):i===cur?(tour.round%2?'Moto 2 next':'Next'):'';
      d.append(siteIcon(st[0]),l,n); el.list.appendChild(d);
    });
    if(tour.round>0){
      const p=document.createElement('p'); p.className='fine';
      p.textContent='You are '+ordinal(tourOrder().indexOf(tour.r)+1)+' with '+tour.pts[tour.r]+' points.';
      el.list.appendChild(p);
    }
    return;
  }
  if(t==='s'){
    SITES.forEach((s,i)=>{
      //<R2 pro courses>
      if(s.pro) return;                     // the pro tour's courses stay out of free play's picker (S1)
      //</R2>
      const b=document.createElement('button'); b.type='button'; b.className='opt site'; b.id='optS'+i;
      b.setAttribute('aria-pressed',String(i===sel.s));
      const l=document.createElement('span'); l.textContent=s.name;
      const d=document.createElement('small'); d.textContent=s.sub; l.appendChild(d);
      const n=document.createElement('span'); n.className='laps'; n.textContent=lapsTxt(s.laps);
      // the record in this class: the best race and, where there is more than one lap, the best lap
      const r=recLoad(s.id,false);
      if(r){const sm=document.createElement('small'); sm.textContent='Best '+fmt(r.t)+(r.lap>0&&s.laps>1?' · lap '+fmt(r.lap):''); n.appendChild(sm);}
      b.append(siteIcon(i),l,n);
      b.addEventListener('click',()=>{sel.s=i; store('site',i); press('.opt',i); loadSite(i,false); summary();});
      el.list.appendChild(b);
    });
    return;
  }
  const racer=t==='r', items=racer?RACERS:CRAFTS, stats=racer?RSTAT:CSTAT, cur=racer?sel.r:sel.c, locked=(inTour||HX.on)&&tourLive();
  el.list.style.setProperty('--k',String(stats.length));
  if(locked){
    const p=document.createElement('p'); p.className='fine'; p.textContent='Racer and craft are locked until this tour ends.';
    el.list.appendChild(p);
  }
  const head=document.createElement('div'); head.className='cols';
  head.appendChild(document.createElement('span'));
  for(const st of stats){const s=document.createElement('span'); s.textContent=st[1]; head.appendChild(s);}
  el.list.appendChild(head);
  items.forEach((it,i)=>{
    const b=document.createElement('button'); b.type='button'; b.className='opt'; b.id='opt'+t.toUpperCase()+i;
    b.setAttribute('aria-pressed',String(i===cur)); b.disabled=locked;
    const nm=document.createElement('span'); nm.className='nm';
    if(racer){const sw=document.createElement('i'); sw.className='sw'; sw.style.background=it.hull; nm.appendChild(sw);}
    else nm.appendChild(craftIcon(it.sh));
    nm.appendChild(document.createTextNode(it.name));
    b.appendChild(nm);
    for(const st of stats) b.appendChild(miniBar(it[st[0]],st[2],st[3]));
    b.addEventListener('click',()=>{
      if(racer){sel.r=i; store(PKEY('racer'),i);}else{sel.c=i; store(PKEY('craft'),i);}
      press('.opt',i); summary(); if(mode==='idle') reset();
    });
    el.list.appendChild(b);
  });
  if(!racer){
    // paint for your own hull; the first dab keeps the racer's own colours
    const row=document.createElement('div'); row.className='paint';
    const lab=document.createElement('span'); lab.className='eyebrow'; lab.textContent='Paint'; row.appendChild(lab);
    for(let i=-1;i<PAINTS.length;i++){
      const d=document.createElement('button'); d.type='button'; d.className='dab'; d.id='paint'+(i+1);
      d.setAttribute('aria-pressed',String(i===sel.paint));
      if(i<0){d.textContent='Own'; d.setAttribute('aria-label','Racer colours');}
      else{d.style.background=PAINTS[i]; d.setAttribute('aria-label','Paint '+(i+1));}
      d.addEventListener('click',()=>{sel.paint=i; store(PKEY('paint'),i); press('.dab',i+1); if(mode==='idle') reset();});
      row.appendChild(d);
    }
    el.list.appendChild(row);
  }
}

// ---------- sound ----------
// How many cylinders each craft's engine has. A four-stroke fires on half its cylinders each turn, so at the same revs the
// Yamaha and Kawasaki fours sound a third higher than the Sea-Doo threes. Only the sound reads this, so it lives here, not in CRAFTS.
const CYL={'Sea-Doo 325':3,'Sea-Doo 350':3,'Yamaha GP1800':4,'Yamaha FX SVHO':4,'Kawasaki Ultra':4};
// Out of the water the engine flares at once: the note jumps this much (one and a half semitones) on top of the slower rise in
// rpm that core.js models, and the sound brightens and roughens with it.
const AIR_REV=Math.pow(2,1.5/12);
// Levels, set from offline renders through a model of a phone speaker (nothing much under 300 Hz) and still to be judged by ear on
// Dustin's phone. The engine plays at ENG_G idling and ENG_THR more at full throttle. WATER_G is the hull's hiss at top speed on
// flat water, as it was before the engine was made louder, so it now sits well under the engine. CUE_G turns up every note the race
// plays (blip: the countdown, the lap and flag notes, a clean buoy, the arcade's, the fanfares, the siren). Those notes were set
// against an engine about 16 dB quieter on a phone; left alone, a lap note is 17 dB under this one and the countdown is under the
// idling engine. At 2.5 a lap note is about 9 dB under the racing engine and the countdown 4 dB over the idling one.
const ENG_G=.2, ENG_THR=.1, WATER_G=.06, CUE_G=2.5;
function audioInit(){
  if(snd.ac||opt.sound!=='on') return;
  // On an iPhone this states what Web Audio does there anyway: it plays alongside the player's music and the silent switch mutes it.
  try{if(navigator.audioSession) navigator.audioSession.type='ambient';}catch(e){}
  try{
    const AC=window.AudioContext||window.webkitAudioContext, ac=new AC();
    // Everything leaves through a compressor, so the race can play loud on a phone speaker and a splash or a fanfare on top of the
    // engine is held down instead of clipping. The compressor also adds some make-up gain of its own.
    const master=ac.createGain(), comp=ac.createDynamicsCompressor();
    master.gain.value=.8; comp.threshold.value=-18; comp.knee.value=8; comp.ratio.value=4; comp.attack.value=.004; comp.release.value=.2;
    master.connect(comp); comp.connect(ac.destination);
    // The engine's level and the water's. They are made straight after the master, so a check that reads the context's gains in
    // the order they were made still finds them second and third.
    const eg=ac.createGain(), wg=ac.createGain(); eg.gain.value=0; wg.gain.value=0;
    // The engine: a sawtooth at the firing rate and a quieter square a hair above it, so the two beat slowly. Nothing plays below
    // the firing rate, where a phone speaker plays almost nothing. A soft clipper (tanh) then adds the upper harmonics that carry
    // the note on a phone, more of them the harder it is driven, so throttle and air make it bark. Last, a resonant low-pass that
    // opens with the revs, and a lift round 1.1 kHz, where a phone speaker is at its best.
    const o1=ac.createOscillator(), o2=ac.createOscillator(), g2=ac.createGain(), drive=ac.createGain(), clip=ac.createWaveShaper();
    const lp=ac.createBiquadFilter(), pk=ac.createBiquadFilter(), curve=new Float32Array(1024);
    for(let i=0;i<1024;i++) curve[i]=Math.tanh(2*(i/511.5-1))/Math.tanh(2);
    o1.type='sawtooth'; o2.type='square'; g2.gain.value=.35; drive.gain.value=.6; clip.curve=curve; clip.oversample='2x';
    lp.type='lowpass'; lp.frequency.value=1000; lp.Q.value=2;
    pk.type='peaking'; pk.frequency.value=1100; pk.Q.value=.8; pk.gain.value=6;
    o1.connect(drive); o2.connect(g2); g2.connect(drive); drive.connect(clip); clip.connect(lp); lp.connect(pk); pk.connect(eg);
    eg.connect(master); o1.start(); o2.start();
    // A second of noise: the hiss of the hull on the water, and every splash, knock and scrape (hit) plays a piece of it.
    const len=ac.sampleRate, buf=ac.createBuffer(1,len,ac.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    const ns=ac.createBufferSource(); ns.buffer=buf; ns.loop=true;
    const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1800; bp.Q.value=.6;
    ns.connect(bp); bp.connect(wg); wg.connect(master); ns.start();
    snd.ac=ac; snd.master=master; snd.buf=buf; snd.o1=o1; snd.o2=o2; snd.drive=drive; snd.lp=lp; snd.eg=eg; snd.wg=wg;
  }catch(e){snd.ac=null;}
}
// iOS stops a page's sound for a call, Siri, the app switcher or a lock, and lets it start again only inside a tap. So the race
// wakes its sound at every start, at Resume, and on any lifted finger or key while the city is not on screen.
function audioWake(){
  const ac=snd.ac;
  if(!ac||opt.sound!=='on'||window.CITYON||ac.state==='running') return;
  try{const p=ac.resume(); if(p&&p.catch) p.catch(()=>{});}catch(e){}
}
// The city has the screen: the race's sound stops there, and the next start wakes it. Results and pause keep it, for the fanfare.
// The engine and the water are set to nothing first, or a later wake would start with a burst of the last race's engine.
function audioSleep(){
  const ac=snd.ac;
  if(!ac) return;
  try{const t=ac.currentTime; snd.eg.gain.setValueAtTime(0,t); snd.wg.gain.setValueAtTime(0,t);}catch(e){}
  // It is suspended whatever state it reports. The tap that brings the city back has already asked for a resume on its lifted
  // finger, and that resume is still on its way, so the context reads 'suspended' here and would start running under the city.
  // On an iPhone an interrupted context would also start again by itself once the interruption ends.
  if(ac.state==='closed') return;
  try{const p=ac.suspend(); if(p&&p.catch) p.catch(()=>{});}catch(e){}
}
// How slowly (time constants in seconds) the engine fades. ROLL_OUT is for the engine and the water once the results plate is up
// after the flag: at .25 a cruising engine (gain about .23) is below .001 about 1.4 s after the plate. CUT is for a pause, a
// hidden page or Sound turned off: at .04 a full-throttle engine (.3) is below .001 in under a quarter of a second. Both were
// shortened when the engine was made louder, so it is gone as soon after the plate or a pause as the quieter one was.
const ROLL_OUT=.25, CUT=.04;
function audioFrame(){
  if(!snd.ac) return;
  try{
    // The ski still runs after the flag (cruising, or the win donut), so the engine plays on until the results plate shows,
    // then rolls away. A pause, a hidden page or Sound turned off silence it at once.
    const live=opt.sound==='on'&&!paused&&!document.hidden&&(mode==='race'||mode==='count'||(mode==='done'&&resAt>0));
    const roll=!live&&mode==='done'&&opt.sound==='on'&&!document.hidden;
    const t=snd.ac.currentTime, air=pl.air>0, f=pl.rpm/60*(CYL[pl.craft]||3)/2*(air?AIR_REV:1);
    snd.o1.frequency.setTargetAtTime(f,t,.04); snd.o2.frequency.setTargetAtTime(f*1.003,t,.04);
    // more throttle drives the clipper harder and opens the filter with the revs; in the air both go further
    snd.drive.gain.setTargetAtTime(.6+1.2*pl.thr+(air?.5:0),t,.05);
    snd.lp.frequency.setTargetAtTime((600+pl.rpm*.25)*(air?1.4:1),t,.05);
    snd.eg.gain.setTargetAtTime(live?ENG_G+ENG_THR*pl.thr:0,t,roll?ROLL_OUT:live?.06:CUT);
    // The hull's hiss stops within a few hundredths of a second of leaving the water, and comes back on landing.
    snd.wg.gain.setTargetAtTime(live&&!air?WATER_G*Math.min(1,pl.v/VMAX)*(1+pl.rough):0,t,roll?ROLL_OUT:air?.02:.1);
    // Supercharger bypass chirp on sharp off-throttle lift or airborne unload off a wave crest
    if(live&&(!snd.bovT||t-snd.bovT>.55)){
      if((snd.prevThr>.72&&pl.thr<.28&&pl.rpm>5000)||(!snd.prevAir&&air&&pl.v>145)){
        snd.bovT=t; bovChirp();
      }
    }
    snd.prevThr=pl.thr; snd.prevAir=air;
  }catch(e){}
}
// Supercharger blow-off valve flutter/chirp on boost release
function bovChirp(){
  if(!snd.ac||opt.sound!=='on') return;
  hit({f:2600,q:4.5,g:.22,att:.005,dec:.095,f0:1750,f1:980,sw:.075,sg:.045});
}
// One note: vol is its level among the race's notes, before CUE_G.
function blip(freq,dur,type,vol){
  if(!snd.ac||opt.sound!=='on') return;
  try{
    const ac=snd.ac, t=ac.currentTime, o=ac.createOscillator(), g=ac.createGain();
    o.type=type||'sine'; o.frequency.value=freq;
    g.gain.setValueAtTime((vol||.2)*CUE_G,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
    o.connect(g); g.connect(snd.master); o.start(t); o.stop(t+dur+.02);
  }catch(e){}
}
// One splash, knock or scrape: a piece of the stored noise from a random place in it, through a band-pass at f (Q q), rising to
// gain g in att seconds and dying away over dec, panned when pan is given (-1 left to 1 right). With f0 it also plays a sine that
// falls from f0 to f1 Hz over sw seconds at gain sg, for the body of a knock. Every source is stopped when its sound is over.
function hit(o){
  if(!snd.ac||opt.sound!=='on') return;
  try{
    const ac=snd.ac, t=ac.currentTime, att=o.att||.004;
    let out=snd.master;
    if(o.pan&&ac.createStereoPanner){const p=ac.createStereoPanner(); p.pan.value=clamp(o.pan,-1,1); p.connect(out); out=p;}
    if(o.g>0){
      const s=ac.createBufferSource(), b=ac.createBiquadFilter(), g=ac.createGain(), end=t+att+o.dec;
      s.buffer=snd.buf; s.loop=true; b.type='bandpass'; b.frequency.value=o.f; b.Q.value=o.q||1;
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(o.g,t+att); g.gain.exponentialRampToValueAtTime(.001,end);
      s.connect(b); b.connect(g); g.connect(out); s.start(t,Math.random()*.9); s.stop(end+.02);
    }
    if(o.f0&&o.sg>0){
      const w=ac.createOscillator(), g=ac.createGain(), end=t+o.sw+.04;
      w.type='sine'; w.frequency.setValueAtTime(o.f0,t); w.frequency.exponentialRampToValueAtTime(o.f1,t+o.sw);
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(o.sg,t+.004); g.gain.exponentialRampToValueAtTime(.001,end);
      w.connect(g); g.connect(out); w.start(t); w.stop(end+.02);
    }
  }catch(e){}
}
// A landing. pl.land says how hard the hull came down: about 23 is a typical landing, over 40 a big one (about one in five).
// The splash grows and lasts longer with it; only a big landing adds the low slap of the hull coming down flat, or the slaps
// would come every few seconds on rough water. SPLASH_G is set from an offline render through a phone-speaker model: a typical
// landing about 11 dB under the engine, a big one within about 6 dB of it. Dustin's ear on his phone has the last word.
const SPLASH_G=1.1, SLAP_G=.3;
function splash(land){
  if(typeof spawnSpray==='function') spawnSpray(clamp(Math.round(land/8),2,8));
  const k=clamp(land/40,.3,1.5);
  hit({f:900,q:.7,g:SPLASH_G*k,att:.006,dec:.18+.004*land,f0:land>40?190:0,f1:70,sw:.09,sg:SLAP_G*Math.min(1,k)});
}
// A turn buoy or a bank: a hollow knock, a falling note with some noise on it. A ski against the player's is a contact instead.
const BONK_G=2.5, BONK_TONE=.6;
function bonk(){hit({f:600,q:1,g:BONK_G,att:.003,dec:.14,f0:240,f1:150,sw:.08,sg:BONK_TONE});}
// Another ski against the player's: a short scrape and a knock, from the side it is on (at most .6 of the way to one ear, so both
// still hear it). A rub that goes on repeats it about four times a second, so a repeat is the scrape alone, and quieter.
const RUB_G=1.4, RUB_TONE=.8;
function rub(pan,again){hit({f:1500,q:1,g:again?RUB_G*.5:RUB_G,att:.003,dec:.06,pan,f0:again?0:250,f1:220,sw:.04,sg:RUB_TONE});}
// What the player's ski runs into, checked on every step of a race; it shakes the view even with the sound off.
// A contact is another ski within TOUCH_R that is still closing on the player at TOUCH_V or more, the closing speed collide() in
// core.js counts as a contact, heard at most every TOUCH_GAP seconds (core.js counts one at most every quarter second too).
// A buoy or a bank sets pl.bump to .3, which then counts down: the knock plays on the step it rises, not on every step it is
// high. A ski that close is a contact rather than a buoy, and a ram in a run from the law already has its own sound (run.js), so
// neither plays a knock; nothing plays for TOUCH_AGAIN seconds after a ram.
const TOUCH_R=36, TOUCH_V=50, TOUCH_GAP=.25, TOUCH_AGAIN=.4;
function knockReset(){snd.bump=pl.bump; snd.kt=0; snd.touchT=snd.ramT=-9; snd.ram=wd.run?wd.run.hits:0;}
function knocks(dt){
  snd.kt+=dt;
  if(wd.run&&wd.run.hits!==snd.ram){snd.ram=wd.run.hits; snd.ramT=snd.kt;}
  const ram=snd.kt-snd.ramT<TOUCH_AGAIN;
  let o=null, od=1e9, touch=false;
  for(const s of skis) if(s!==pl){const d=Math.hypot(s.x-pl.x,s.y-pl.y); if(d<od){od=d; o=s;}}
  if(o&&od<TOUCH_R){
    const dx=o.x-pl.x, dy=o.y-pl.y, cl=-((o.vx-pl.vx)*dx+(o.vy-pl.vy)*dy)/(od||1);
    if(cl>=TOUCH_V&&snd.kt-snd.touchT>=TOUCH_GAP){
      const again=snd.kt-snd.touchT<TOUCH_AGAIN, side=(dy*Math.cos(pl.h)-dx*Math.sin(pl.h))/(od||1);
      touch=true; snd.touchT=snd.kt;
      if(!ram) rub(clamp(side,-1,1)*.6,again);
      if(!calm) shake=Math.max(shake,1.2);
    }
  }
  if(pl.bump>snd.bump+.01&&pl.bump>.27){
    shake=Math.max(shake,2.2);
    if(!touch&&od>=TOUCH_R&&!ram) bonk();
  }
  snd.bump=pl.bump;
}
// the white flag: two short high notes 150 ms apart
function whiteFlag(){blip(990,.1,'square',.1); setTimeout(()=>blip(990,.1,'square',.1),150);}

// ---------- the picture quality governor ----------
// The local day number, so a level the governor settled on is used only on the day it was found.
function qDay(){const d=new Date(); return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);}
function qMed(a){const b=a.slice().sort((x,y)=>x-y); return b[b.length>>1];}
// The top level is 3 in 3D (the screen's full pixel density) and 2 on the flat view.
function qTop(){return G.on?3:2;}
// The pixel density a level draws at on this screen: never more than the screen's own.
function qDpr(q){return Math.min(q>2?3:q>1?2:q?1.5:G.on?1:1.1,window.devicePixelRatio||1);}
// The level a step down goes to: the next one down that draws less. On a 2x screen levels 3 and 2 both draw at 2x, so a trial of
// that step could never show a gain and the phone would never get below 2x; the step goes straight to 1.5x. On the flat view a step
// below level 2 also drops the moving ripples. -1 when no lower level draws less, as on a 1x screen in 3D.
function qNext(){
  for(let q=QUAL-1;q>=0;q--) if(qDpr(q)<qDpr(QUAL)||(!G.on&&QUAL>1&&q<2)) return q;
  return -1;
}
// A level the governor kept is saved with its day (o18.q in 3D, o18.q2 on the flat view), so one slow day, or a phone stuck by an
// older version (o17.q, o8.q), does not keep the picture soft for good. On Sharp, or with nothing saved today, it is the top level.
function qLoad(){
  const top=qTop(), v=String(load(PKEY(G.on?'o18.q':'o18.q2'))||'').split(','), q=parseInt(v[0],10);
  return opt.pic!=='sharp'&&+v[1]===qDay()&&q>=0&&q<=top?q:top;
}
//<R2 pro quality> a level kept during the pro season is saved under the tour's key, not free play's
function qSave(){store(PKEY(G.on?'o18.q':'o18.q2'),QUAL+','+qDay());}
//</R2>
// forgets any step on trial and the frames seen so far, and waits a moment before sampling again
function qReset(){qRing=[]; qProbe=null; qHold=0; slowT=0; ftAvg=.016; calmT=Math.max(calmT,.7);}
// Called once a frame with raw, the frame's time as the race uses it (at most .1 s), and gap, the time since the last frame (at
// most 5 s), which the trial compares: raw would hide whether a step down helped a device slower than ten frames a second, and
// one long gap, such as a page coming back from the background, cannot move a median. It never steps up on its own, in a race
// or out of one: a level is only raised to undo its own step down that did not help.
function govern(raw,gap){
  // No samples while skis are being painted: handing a finished ski to the screen can cost a frame, which says nothing about the device.
  if(G.skinBusy) calmT=Math.max(calmT,.5);
  if(paused||opt.pic==='sharp') return;
  if(qHold>0) qHold-=raw;
  if(calmT>0){calmT-=raw; return;}               // a course that has just loaded is still painting its tiles: not a fair sample
  qRing.push(gap); if(qRing.length>Q_N) qRing.shift();
  if(qProbe){
    // a step on trial is judged once Q_N frames have been seen at the lower level
    if(qRing.length<Q_N) return;
    if(qMed(qRing)>qProbe.med*Q_GAIN){QUAL=qProbe.from; qHold=Q_HOLD; calmT=.7; resize();}
    else qSave();
    qProbe=null; qRing=[]; slowT=0; ftAvg=.016;
    return;
  }
  ftAvg+=(raw-ftAvg)*.05;
  if(QUAL<1||qHold>0){slowT=0; return;}
  slowT=ftAvg>(mode==='race'?.022:.02)?slowT+raw:0;
  if(slowT>1.1){
    const q=qNext(); slowT=0; ftAvg=.016;
    if(q<0) return;                                // nothing lower draws less, so there is nothing to try
    qProbe={from:QUAL,med:qMed(qRing)}; qRing=[]; QUAL=q; calmT=.7; resize();
  }
}

// ---------- helmet-visor water spray droplets (3D racing overlay, off when reduced motion / calm is on) ----------
const SPRAY=[];
function spawnSpray(n){
  if(!G.on||calm||mode!=='race') return;
  for(let i=0;i<n;i++){
    if(SPRAY.length>=28) SPRAY.shift();
    const edge=Math.random()<.5?Math.random()*.28:1-Math.random()*.28;
    SPRAY.push({
      x:edge*W,
      y:(.16+Math.random()*.64)*H,
      r:2.2+Math.random()*4.2,
      vy:14+Math.random()*26,
      life:1.1+Math.random()*.8,
      max:1.9
    });
  }
}
function sprayOverlay(dt){
  if(!G.on||calm||mode!=='race'){SPRAY.length=0; return;}
  // Subtle carving spray when leaning hard at speed or trailing closely behind a rival's wake
  if(pl.air<=0&&pl.v>155&&Math.abs(pl.steer)>.68&&Math.random()<dt*4.5) spawnSpray(1);
  if(!SPRAY.length) return;
  ctx.save();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  for(let i=SPRAY.length-1;i>=0;i--){
    const d=SPRAY[i];
    d.life-=dt;
    if(d.life<=0){SPRAY.splice(i,1); continue;}
    d.y+=d.vy*dt;
    const a=clamp(d.life/d.max,.05,1)*.34;
    ctx.fillStyle=`rgba(218,246,255,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.ellipse(d.x,d.y,d.r*.78,d.r*1.28,0,0,TAU); ctx.fill();
    ctx.fillStyle=`rgba(255,255,255,${(a*1.15).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(d.x-d.r*.22,d.y-d.r*.32,d.r*.28,0,TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- loop and listeners ----------
let last=0;
function frame(ts){
  if(window.CITYON){last=ts; requestAnimationFrame(frame); return;}          // nothing runs or draws while the city is on screen
  const dt=(ts-last)/1000, raw=Math.min(.1,dt||.016); last=ts;
  if(typeof PIN!=='undefined'&&PIN.open){requestAnimationFrame(frame); return;}
  if(typeof HUB!=='undefined'&&HUB.on){hub3Frame(raw); if(typeof pinTick==='function') pinTick(raw); requestAnimationFrame(frame); return;}
  // A device that cannot hold the frame rate loses the moving shimmer and some sharpness, a step at a time, if a step helps.
  // This is watched from the setup screen on, so the picture has usually settled before the first race.
  govern(raw,Math.min(5,dt||.016));
  if(!paused){
    // the race always advances in the same small steps, so the ski handles the same at any frame rate
    acc+=raw; let n=0;
    while(acc>=STEP&&n<12){update(STEP); acc-=STEP; n++;}
    if(acc>=STEP) acc=0;
    audioFrame();
  }
  if(G.on) render3(); else render();
  if(G.on&&!paused) sprayOverlay(raw);
  if(gmode==='drag'&&mode!=='idle') dragOverlay();
  if(isArc()&&mode!=='idle') arcadeOverlay();
  if(gmode==='run'&&mode!=='idle') runOverlay();
  if(typeof pinTick==='function') pinTick(raw);
  requestAnimationFrame(frame);
}
function key(e,d){
  if(window.CITYON) return;
  //<R2 keys>
  // The creation turntable is behind a form: no key is the racing's while it is up. And a key typed into a field or a
  // list anywhere is that field's, never the ski's (the story's fields are in a shadow root, so the event's path is read).
  if(HX.kind==='preview') return;
  {const cp=e.composedPath?e.composedPath():null, t=cp&&cp.length?cp[0]:e.target; if(t&&t.nodeType===1&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable)) return;}
  if(typeof HUB!=='undefined'&&HUB.on){hub3Key(e,d); return;}
  //</R2>
  const k=e.key;
  if(k==='ArrowLeft'||k==='a'||k==='A'){keys.left=d; if(d) lastSide=-1;}
  else if(k==='ArrowRight'||k==='d'||k==='D'){keys.right=d; if(d) lastSide=1;}
  else if(k==='ArrowDown'||k==='s'||k==='S') keys.lift=d;
  else if(gmode==='items'&&(k==='ArrowUp'||k==='w'||k==='W'||k===' ')){if(d&&!e.repeat&&mode==='race') useItem(pl); if(mode==='race'||mode==='count'){e.preventDefault(); return;}}
  else if(k==='ArrowUp'||k==='w'||k==='W'||(k===' '&&gmode==='drag'&&(mode==='count'||mode==='race'))){if(d&&!e.repeat&&!keys.gas){taps++; ST.tap=null;} keys.gas=d;}
  else if(d&&(k==='v'||k==='V')&&(mode==='race'||mode==='count')){opt.cam=opt.cam==='helmet'?'chase':'helmet'; store('o8.cam',opt.cam); flash(opt.cam==='helmet'?'Helmet cam':'Chase cam','',700); return;}
  else if(d&&(k==='p'||k==='P'||k==='Escape')){if(paused) resumeGame(); else pauseGame(); return;}
  else if(d&&(k===' '||k==='Enter')){
    if(e.target&&e.target.tagName==='BUTTON') return;
    if(mode==='podium'){e.preventDefault(); endCeremony();}
    else if(mode==='idle'&&el.go.hidden) return;
    else if(mode==='idle'||mode==='done'){e.preventDefault(); if(mode==='done'&&resAction) resAction(); else startCountdown();}
    return;
  }else return;
  e.preventDefault();
}
window.addEventListener('keydown',e=>key(e,true));
window.addEventListener('keyup',e=>key(e,false));
window.addEventListener('blur',()=>{
  keys.left=keys.right=keys.lift=keys.gas=false; ptrs.clear(); stick=null; ST.id=null;
  if(typeof HUB!=='undefined'){HUB.keys={w:0,s:0,a:0,d:0,run:0}; HUB.stick={x:0,y:0,run:false}; HUB.drag=null;}
});
// A hidden page stops drawing frames, so the sound is set silent here: the ski after the flag would otherwise keep its engine going.
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(typeof HUB!=='undefined'){HUB.keys={w:0,s:0,a:0,d:0,run:0}; HUB.stick={x:0,y:0,run:false}; HUB.drag=null;}
    pauseGame(); audioFrame();
  }
});
// A lifted finger or a key is a tap iOS accepts for starting sound again (a finger going down is not), wherever it lands.
for(const t of ['pointerup','touchend','keydown']) window.addEventListener(t,audioWake,{capture:true,passive:true});
cv.addEventListener('pointerdown',e=>{
  if(typeof HUB!=='undefined'&&HUB.on){
    HUB.drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:0};
    try{cv.setPointerCapture(e.pointerId);}catch(err){}
    e.preventDefault(); return;
  }
  if(gmode==='items'&&mode==='race'){const b=itemBtn(); if(Math.hypot(e.clientX-b.x,e.clientY-b.y)<b.r+10){useItem(pl); e.preventDefault(); return;}}
  if(mode==='race'||mode==='count'){
    taps++; ST.tap=e.pointerId;
    if(opt.ctrl==='slide'&&!stick) stick={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX};
    else{ptrs.set(e.pointerId,e.clientX); lastSide=e.clientX<W/2?-1:1;}
  }
  try{cv.setPointerCapture(e.pointerId);}catch(err){}
  e.preventDefault();
});
cv.addEventListener('pointermove',e=>{
  if(typeof HUB!=='undefined'&&HUB.on&&HUB.drag&&e.pointerId===HUB.drag.id){
    const dx=e.clientX-HUB.drag.x, dy=e.clientY-HUB.drag.y;
    HUB.drag.moved=Math.max(HUB.drag.moved,Math.hypot(e.clientX-HUB.drag.sx,e.clientY-HUB.drag.sy));
    hub3Orbit(dx,dy); HUB.drag.x=e.clientX; HUB.drag.y=e.clientY; return;
  }
  if(stick&&e.pointerId===stick.id){
    stick.x=e.clientX;
    // the track follows a thumb that slides past its end, so coming back steers at once
    const R=(SLIDE[opt.feel]||SLIDE.mid)+5, dx=stick.x-stick.ox;
    if(dx>R) stick.ox=stick.x-R; else if(dx<-R) stick.ox=stick.x+R;
  }else if(ptrs.has(e.pointerId)) ptrs.set(e.pointerId,e.clientX);
});
for(const t of ['pointerup','pointercancel','lostpointercapture']) cv.addEventListener(t,e=>{
  if(typeof HUB!=='undefined'&&HUB.drag&&e.pointerId===HUB.drag.id){
    const d=HUB.drag; HUB.drag=null;
    if(t==='pointerup'&&HUB.on&&d.moved<8&&typeof hub3Tap==='function') hub3Tap(e.clientX,e.clientY);
  }
  if(stick&&e.pointerId===stick.id) stick=null;
  if(e.pointerId===ST.id) ST.id=null;
  ptrs.delete(e.pointerId);
});
cv.addEventListener('wheel',e=>{
  if(typeof HUB!=='undefined'&&HUB.on&&typeof hub3Zoom==='function'){hub3Zoom(e.deltaY); e.preventDefault();}
},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
el.go.addEventListener('click',startCountdown);
el.again.addEventListener('click',()=>resAction());
el.swap.addEventListener('click',backToSetup);
el.podBtn.addEventListener('click',racePodium);
el.cerGo.addEventListener('click',endCeremony);
el.pauseBtn.addEventListener('click',pauseGame);
el.resume.addEventListener('click',resumeGame);
el.restart.addEventListener('click',startCountdown);
el.toSetup.addEventListener('click',()=>{if(HX.on) hsRetire(); else backToSetup();});
// from free play the button goes to the city; from the city's pits it goes back to it
el.toCity.addEventListener('click',()=>{if(HX.on) hsExit(); else if(window.CITY) window.CITY.enter();});
el.modeS.addEventListener('click',()=>setMode('single'));
el.modeT.addEventListener('click',()=>setMode('tour'));
el.modeD.addEventListener('click',()=>setMode('drag'));
el.modeI.addEventListener('click',()=>setMode('items'));
el.modeC.addEventListener('click',()=>setMode('crates'));
el.quit.addEventListener('click',()=>{
  if(!quitArm){quitArm=true; el.quit.textContent='Tap again to abandon'; return;}
  tour=freshTour(); saveTour(); stage(); refreshSetup();
});
for(const k of ['r','c','g','s','h']) el['tab'+k.toUpperCase()].addEventListener('click',()=>showTab(k));
for(const r of RIV) $('rv'+r).addEventListener('click',()=>{
  riv=r; if(!HX.on) store('o10.riv',r); syncOpts(); if(mode==='idle') reset();
});
window.addEventListener('resize',resize);

//<R2 pro season>
// ---------- the pro season ----------
// Holeshot: Plate One's racing (docs/tour/tech.md 3.2 to 3.5): a season of nine stops for a field of twelve, reached only
// from the story through window.HS (bridge.js). It has its own save, pro.ptour1, and never reads or writes free play's
// tour, garage or settings. A weekend is split across visits: a moto is ridden and booked, the story plays, and the story
// opens the next. The racing pays no purse and holds no ceremony here: the story does both.
// The player rides in slot HX.me (ri 9) as ME, a display override that never changes RACERS. In pro every ski is the class
// build (all parts at level 3, no setup, no wear); what the story adds comes as edge, under the one cap.
const PRO_N=RIDERS.length, ME_TAKEN=[116,3,27,114,88,31,45,96,46,11,7];
// The default racer is Dustin Charrier #40 on his own Miami ski. model 'miami' is a hook for r3.js (R6): the player's ski
// then carries base 'models/ski-miami/' and stamp:true, which asks for that model with its own texture kept and only the
// plates and the name stamped on. Until R6 reads it, the ski is painted in the hull and trim colours like any other.
const ME_DEFAULT={name:'Dustin',full:'Dustin Charrier',num:40,hull:'#1f5fd6',trim:'#ffc62a',slash:null,plate:null,gear:null,craft:0,model:'miami'};
let ME=Object.assign({},ME_DEFAULT), pro=null, PT=null;
// Every name in pro goes through these: the player's own for their slot, the rider's for the rest.
function who(ri){return HX.pro&&ri===HX.me?ME.full:(RIDERS[ri]||RIDERS[0]).full;}
function whoShort(ri){return HX.pro&&ri===HX.me?ME.name:(RIDERS[ri]||RIDERS[0]).name;}
// A racer spec checked: a name, a number from 2 to 199 that nobody in the field carries (1 is the champion's, lax lets it
// through for a saved racer), colours as #rrggbb. Returns {ok, me} or {ok:false, err}.
function meCheck(q,lax){
  if(!q||typeof q!=='object') return {ok:false,err:'name'};
  const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():null;
  const txt=(v,n)=>String(v==null?'':v).replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
  const full=txt(q.full||q.name,32), name=txt(q.name,14)||full.split(' ')[0].slice(0,14);
  if(!full||!name) return {ok:false,err:'name'};
  const num=+q.num;
  if(num!==Math.floor(num)||!((num>=2&&num<=199&&ME_TAKEN.indexOf(num)<0)||(lax&&num===1))) return {ok:false,err:'num'};
  const hull=hex(q.hull), trim=hex(q.trim);
  if(!hull||!trim) return {ok:false,err:'colour'};
  const slash=hex(q.slash), plate=hex(q.plate), gear=Array.isArray(q.gear)&&hex(q.gear[0])&&hex(q.gear[1])?[hex(q.gear[0]),hex(q.gear[1])]:null;
  const stock=hull===ME_DEFAULT.hull&&trim===ME_DEFAULT.trim&&!slash&&!plate;
  const modelOk=v=>v==='miami'||v==='apex'||v==='viper';
  const me={name,full,num,hull,trim,slash,plate,gear,craft:q.craft>=0&&q.craft<CRAFTS.length?q.craft|0:0,model:modelOk(q.model)?q.model:(q.model===undefined&&stock)?'miami':null};
  if(q.avatar&&/^(m1|f1|m2|f2)$/.test(q.avatar)) me.avatar=q.avatar;
  if(q.wrap&&/^(slash|check|wave|split)$/.test(q.wrap)) me.wrap=q.wrap;
  if(q.num0>=2&&q.num0<=199) me.num0=q.num0|0;
  return {ok:true,me};
}
function saveMe(){store(HX.prefix+'racer',JSON.stringify(ME));}
function loadMe(){
  ME=Object.assign({},ME_DEFAULT);
  try{const r=meCheck(JSON.parse(load(HX.prefix+'racer')),true); if(r.ok) ME=r.me;}catch(e){}
}
// The class build for every craft, with the story's wallet behind its cash. It is never saved.
function proGarage(){
  const g={cls:CLASSES.length-1,crafts:{}};
  Object.defineProperty(g,'cash',{get(){return HX.wget();},set(v){HX.wset(v);}});
  CRAFTS.forEach((c,i)=>{g.crafts[i]={p:PARTS.map(()=>3),s:TUNE.map(()=>0),w:WEAR.map(()=>100),d:DRAG_PARTS.map(()=>0)};});
  return g;
}
// the player's ski in pro: the class build with the story's edge on top, turn and launch
function proMod(){const m=playerMod(); m.launch*=HX.launch; return m;}

// The save. stop: the next stop in PRO_TOUR; m: the next moto of it, Crown motos first where a stop has them. pts: the
// series; wk and mo: this stop's moto points and finishing orders; ox: who was out of each moto booked at this stop (-1
// for nobody); crown: the Crown table of a stop that has one; grid: qualifying, {stop, ord, times}; hist: a record per
// stop done; rep: the last eight reports, each with its seq; live: a moto under way, so a page killed in one can be told
// (S6); fl: what this stop has seen that keeps Auto still (a throw band, a forfeit, a retirement, a skip); seed: this
// season's lots.
const z12=()=>RIDERS.map(()=>0);
function freshPro(){
  return {v:1,stop:0,m:0,r:HX.me,c:ME.craft|0,pts:z12(),wk:z12(),mo:[],ox:[],crown:{pts:z12(),mo:[]},grid:null,hist:[],seq:0,rep:[],live:null,fl:{},
    seed:(Math.random()*1e6)|0,crownRes:null,pb:{}};
}
function savePro(){if(pro) store(HX.prefix+'ptour1',JSON.stringify(pro));}
function loadPro(){
  pro=null;
  try{
    const t=JSON.parse(load(HX.prefix+'ptour1')), a12=a=>Array.isArray(a)&&a.length===PRO_N;
    if(t&&t.v===1&&t.stop>=0&&t.stop<=PRO_TOUR.length&&t.m>=0&&a12(t.pts)&&a12(t.wk)&&Array.isArray(t.mo)&&Array.isArray(t.ox)&&t.crown&&a12(t.crown.pts)&&Array.isArray(t.crown.mo)&&
       Array.isArray(t.hist)&&Array.isArray(t.rep)&&t.seq>=0&&t.r===HX.me&&t.c>=0&&t.c<CRAFTS.length&&t.fl&&typeof t.fl==='object'&&
       (t.stop>=PRO_TOUR.length||t.m<proMotos(PRO_TOUR[t.stop]))) pro=t;
  }catch(e){}
  if(!pro) pro=freshPro();
  if(!pro.pb||typeof pro.pb!=='object') pro.pb={};
}
const proDone=()=>pro.stop>=PRO_TOUR.length;
const proT=()=>PRO_TOUR[Math.min(pro.stop,PRO_TOUR.length-1)];
const proMotos=T=>(T.crown|0)+T.motos;
const proCrown=(T,m)=>m<(T.crown|0);
// "Moto 1", "Crown moto 2"; Havasu's points motos are its motos 3 and 4
function proMotoName(T,m){return proCrown(T,m)?'Crown moto '+(m+1):T.motos===1&&!T.crown?'The moto':'Moto '+(m+1);}
// the condition a moto runs in: what the story asked for, else the calendar's
function proCond(){
  let c=HX.cond;
  if(gmode!=='pro') return c||null;
  const T=proT(), k=T.crown|0;
  if(Array.isArray(c)) c=c[pro.m];
  return c||(pro.m<k?(T.crownCond||[])[pro.m]:T.cond[pro.m-k])||null;
}
// The course as this open rides it: a named variant (courses.js), or the story's own chop, swell, zones and night.
function proSite(s){
  if(!HX.on) return s;
  const c=proCond(); let v=s;
  if(typeof c==='string') v=variant(s,c);
  else if(c&&typeof c==='object'){
    v=Object.assign({},s,{cond:typeof c.name==='string'?c.name.slice(0,20):'custom'});
    if(c.chop>=0&&c.chop<=1) v.chop=+c.chop;
    if(c.swell===null||(c.swell&&typeof c.swell==='object')) v.swell=c.swell;
    if(Array.isArray(c.zones)) v.zones=c.zones;
    if(c.night) v.night=true;
  }
  if(HX.night&&!v.night) v=Object.assign({},v,{night:true});
  // a story run on a flat course has its broken water (core.js, RUN_CHOP), so the 3D water and the map show it
  if(gmode==='run'&&runIsPro(HX.run)) v=runSite(v);
  return v;
}
// which course, which way round and how many laps this open runs
function proWhere(){
  const T=proT(), tour=gmode==='pro';
  const id=tour?(HX.site&&HX.site===T.alt?T.alt:T.site):HX.site||(proDone()?PRO_HOME.sites[0]:T.site);
  return {i:Math.max(0,SITES.findIndex(s=>s.id===id)),rev:tour?!!T.rev:HX.rev,laps:tour?T.laps:gmode==='quali'?2:gmode==='duel'?HX.laps||1:HX.laps||2};
}

// Standings: points, then countback (most weekend wins, then most seconds, and so on), then the better place at the latest
// weekend; before any weekend has run, by this season's lots. Never by roster order (GDD 6.1; the rule RA-13 gives free play).
function proOrder(){
  const F=RIDERS.map(()=>PRO_PTS.map(()=>0)), L=pro.hist.length?pro.hist[pro.hist.length-1].ord:null, sd=pro.seed%9973;
  for(const h of pro.hist) h.ord.forEach((ri,i)=>{if(h.series[ri]>0||i<PRO_PTS.length&&h.dns!==ri) F[ri][i]++;});
  const cb=(a,b)=>{for(let k=0;k<PRO_PTS.length;k++) if(F[a][k]!==F[b][k]) return F[b][k]-F[a][k]; return 0;};
  return RIDERS.map((r,i)=>i).sort((a,b)=>pro.pts[b]-pro.pts[a]||cb(a,b)||(L?L.indexOf(a)-L.indexOf(b):hash(a,sd,43)-hash(b,sd,43)));
}
// alive: the points still to be won are at least the gap to the leader
function proStandings(){
  const ord=proOrder(), top=pro.pts[ord[0]], left=PRO_PTS[0]*Math.max(0,PRO_TOUR.length-pro.stop), L=pro.hist.length?pro.hist[pro.hist.length-1]:null;
  return ord.map((ri,i)=>{
    const me=ri===HX.me, q=me?ME:RIDERS[ri]; let wins=0, pods=0;
    for(const h of pro.hist){const p=h.ord.indexOf(ri); if(h.dns===ri) continue; if(p===0) wins++; if(p<3) pods++;}
    return {pos:i+1,ri,id:RIDER_ID[ri],name:q.name,full:q.full,num:q.num,real:!me&&!!RIDER_REAL[ri],me,team:RIDERS[ri].team||'',pts:pro.pts[ri],wins,pods,
      last:L&&L.dns!==ri?L.ord.indexOf(ri)+1:0,gap:top-pro.pts[ri],alive:left>=top-pro.pts[ri]};
  });
}
// The field without the player, in the order a moto nobody watched would have finished: each rider's three ratings added
// up, any form (and Nico's fear in rough water), and luck.
function proLots(o){
  const T=proT(), s0=SITES.find(s=>s.id===T.site), s=proSite(s0), salt=pro.stop*8+pro.m+pro.seed%9973;
  const sc=i=>{
    const r=RIDERS[i], f=Object.assign({top:0,turn:0,launch:0},byRider(o&&o.form,i));
    if(r.fear&&s.chop>=r.fear.chop&&byRider(o&&o.fear,i)!==false) f.turn+=r.fear.turn;
    const c=capForm(f,HX.capMode);
    return r.launch+r.corner+r.chopR+c.top+c.turn+c.launch+hash(i,salt,57)*.3;
  };
  return RIDERS.map((r,i)=>i).filter(i=>i!==pro.r).sort((a,b)=>sc(b)-sc(a));
}
// Where a moto lines up. Crown moto 1 and a stop with no qualifying go by the standings; a stop's first points moto by
// qualifying (or the grid the story gives, or the standings if qualifying never ran); any later moto in the order the one
// before it finished.
function proGridOrder(){
  const T=proT(), k=T.crown|0, m=pro.m, ok=g=>Array.isArray(g)&&g.length===PRO_N&&new Set(g).size===PRO_N&&g.every(i=>i>=0&&i<PRO_N&&i===Math.floor(i));
  if(m>0&&m!==k){const prev=m<k?pro.crown.mo[m-1]:pro.mo[m-k-1]; if(ok(prev)) return prev.slice();}
  if(ok(HX.grid)) return HX.grid.slice();
  if(m===k&&T.grid==='quali'&&pro.grid&&pro.grid.stop===pro.stop&&ok(pro.grid.ord)) return pro.grid.ord.slice();
  return proOrder();
}
// Qualifying for everyone but the player: the course's reference lap, quicker for a better rider and a rider in form, at
// the field's pace, with a little luck (tech.md 3.4). QREF is the winner's lap at pace 1, so the pace term is measured
// from there. t: the player's flying lap, or null. Stored as the grid for the stop's first points moto.
function proQualiGrid(t){
  const T=proT(), q=QREF[site.id]||{}, ref=q[site.cond||'base']||q.base||60, lv=rivalSpec(1).top/rivalSpec(racePace).top, salt=pro.stop+pro.seed%9973;
  const times={};
  RIDERS.forEach((r,i)=>{
    if(i===pro.r) return;
    const f=Object.assign({top:0,turn:0,launch:0},byRider(HX.form,i));
    if(r.fear&&wd.env.chop>=r.fear.chop&&byRider(HX.fear,i)!==false) f.turn+=r.fear.turn;
    const c=capForm(f,HX.capMode);
    times[i]=Math.round(ref*(1-.6*((r.launch+r.corner+r.chopR)/3-1.03))*(1-(c.top+c.turn))*lv*(1+(hash(i,salt,91)*2-1)*.004)*1000)/1000;
  });
  const ord=Object.keys(times).map(Number).sort((a,b)=>times[a]-times[b]);
  if(t>0){times[pro.r]=Math.round(t*1000)/1000; const at=ord.findIndex(i=>times[i]>t); ord.splice(at<0?ord.length:at,0,pro.r);}
  else ord.push(pro.r);
  pro.grid={stop:pro.stop,ord,times};
  return {kind:'quali',stop:pro.stop,site:site.id,cond:site.cond||null,pace:racePace,grid:ord.slice(),pos:ord.indexOf(pro.r)+1,time:t>0?times[pro.r]:null,times};
}

// Book one moto. order: the twelve in finishing order; out: a rider who did not finish or did not start, who scores
// nothing. A Crown moto (Havasu's first two) pays into the Crown table only. Every Havasu moto counts for the Desert
// Crown: the best Crown total over all four, a tie going to moto 4. After the stop's last moto the weekend overall is the
// moto points added up, a tie going to the better last moto, and it pays series points on the same scale, never doubled.
// A rider out of every points moto of a stop takes no series points from it. auto: the player's place and margin in the
// last moto, for the field's pace. Returns the stop's record once it is closed.
function proScore(order,out,auto){
  const T=proT(), crown=proCrown(T,pro.m), sp=pro.stop;
  order.forEach((ri,i)=>{
    if(ri===out) return;
    if(T.crown) pro.crown.pts[ri]+=PRO_PTS[i];
    if(!crown) pro.wk[ri]+=PRO_PTS[i];
  });
  if(T.crown) pro.crown.mo.push(order.slice());
  if(!crown) pro.mo.push(order.slice());
  pro.ox.push(out==null?-1:out); pro.m++; pro.live=null;
  if(pro.m<proMotos(T)){savePro(); return null;}
  const last=pro.mo[pro.mo.length-1], outs=pro.ox.slice(T.crown|0), dns=outs.every(x=>x===pro.r)?pro.r:-1;
  const ord=RIDERS.map((r,i)=>i).sort((a,b)=>(a===dns)-(b===dns)||pro.wk[b]-pro.wk[a]||last.indexOf(a)-last.indexOf(b)), series=z12();
  ord.forEach((ri,i)=>{if(ri!==dns){series[ri]=PRO_PTS[i]; pro.pts[ri]+=PRO_PTS[i];}});
  const mp=ord.indexOf(pro.r), nb=[ord[mp-1],ord[mp+1]].filter(i=>i!=null&&i!==dns);
  const h={stop:sp,ord,mo:pro.mo,ox:outs,wk:pro.wk,series,dns,tie:dns<0&&nb.some(i=>pro.wk[i]===pro.wk[pro.r]),
    skipped:!!pro.fl.skipped,retired:!!pro.fl.retired,forfeit:!!pro.fl.forfeit,band:!!pro.fl.band,bv:pro.fl.bv||null};
  if(T.crown){
    const l4=pro.crown.mo[pro.crown.mo.length-1], cp=pro.crown.pts;
    h.crown={pts:cp,ord:RIDERS.map((r,i)=>i).sort((a,b)=>cp[b]-cp[a]||l4.indexOf(a)-l4.indexOf(b))};
    pro.crownRes={stop:sp,pts:cp.slice(),ord:h.crown.ord.slice()};
  }
  pro.hist.push(h);
  // Auto moves once a stop, after its last moto, and not at all after a stop with a throw band, a forfeit, a retirement
  // or a skip, so throwing a race never makes the next ones easier.
  if(auto&&!(pro.fl.band||pro.fl.forfeit||pro.fl.retired||pro.fl.skipped)) autoAdjust(auto.p,auto.margin);
  pro.stop++; pro.m=0; pro.wk=z12(); pro.mo=[]; pro.ox=[]; pro.crown={pts:z12(),mo:[]}; pro.grid=null; pro.fl={};
  savePro();
  return h;
}
// A report gets the next seq and is kept, the last eight of them, so the story can ask again after a reload.
function proKeep(rep){rep.seq=++pro.seq; pro.rep.push(rep); while(pro.rep.length>8) pro.rep.shift(); savePro(); return rep;}
// The weekend's report, from the stop's record (tech.md 3.6). tele.js lays it out where it is built in, from the season's
// own numbers: series is every rider's points after the weekend, paid what this weekend added, leader and champ a ri.
function proWeekendRep(h,motoSeqs){
  const st=proStandings(), me=st.find(r=>r.me), pl2=o=>{const a=z12(); if(o) o.forEach((ri,i)=>{a[ri]=i+1;}); return a;}, fin=proDone();
  const x={stop:h.stop,ord:h.ord.slice(),p1:pl2(h.mo[0]),p2:h.mo[1]?pl2(h.mo[1]):null,wk:h.wk.slice(),series:pro.pts.slice(),tie:!!h.tie,
    standings:st,leader:st[0].ri,gap:me.gap,alive:me.alive,final:fin,champ:fin?st[0].ri:null,
    crown:h.crown?{pts:h.crown.pts.slice(),ord:h.crown.ord.slice()}:null,skipped:h.skipped,retired:h.retired,forfeit:h.forfeit,band:h.bv||null,motos:motoSeqs||[]};
  let t=null;
  if(typeof teleWeekend==='function') try{t=teleWeekend(Object.assign({mo:h.mo,out:h.ox,me:pro.r,total:PRO_TOUR.length},x));}catch(e){t=null;}
  return Object.assign(t||{kind:'weekend'},x,{kind:'weekend',c:PRO_TOUR[h.stop].c,paid:h.series.slice(),banded:h.band,dns:h.dns===pro.r,
    me:{place:h.ord.indexOf(pro.r)+1,dns:h.dns===pro.r,m:h.mo.map(o=>o.indexOf(pro.r)+1),out:h.ox.map(o=>o===pro.r),wk:h.wk[pro.r],paid:h.series[pro.r],pts:me.pts,pos:me.pos}});
}
// The moto's report: the booking's own facts here, and everything tele.js timed and saw (tech.md 3.6) where it is built
// in. rows: the board, in finishing order. x: {retired, forfeit, skipped}.
function proMotoRep(order,rows,x){
  const T=proT(), mi=order.indexOf(pro.r), out=x.retired||x.forfeit||x.skipped, win=rows&&rows.length?rows[0].t:0;
  const base={kind:'moto',stop:pro.stop,c:T.c,m:pro.m,site:rows?site.id:T.site,cond:rows?site.cond||null:null,pace:rows?racePace:autoPace,nopts:proCrown(T,pro.m),
    grid:PT&&PT.grid?PT.grid.slice():[],ord:order.slice()};
  let t=null;
  if(rows&&typeof teleReport==='function') try{t=teleReport(Object.assign({rows:x.retired?undefined:rows.map(r=>({ri:r.ri,t:r.t})),out:out?pro.r:null,retired:!!x.retired,forfeit:!!x.forfeit},base));}catch(e){t=null;}
  const rep=Object.assign({},t||{},base), me0={grid:base.grid.indexOf(pro.r)+1,place:mi+1,out:!!out,retired:!!x.retired,forfeit:!!x.forfeit,skipped:!!x.skipped};
  if(!rep.rows) rep.rows=(rows||[]).map(r=>{const s=skis.find(k=>k.ri===r.ri); return {ri:r.ri,t:Math.round(r.t*1000)/1000,gap:Math.round((r.t-win)*1000)/1000,
    laps:s&&s.lt?s.lt.map(v=>Math.round(v*1000)/1000):[],best:s&&s.lt&&s.lt.length?Math.round(Math.min(...s.lt)*1000)/1000:null,fin:!!(s&&s.fin!=null)};});
  if(rows&&PT){
    // what the shell itself saw, for a build without tele.js: the holeshot, the leader at each lap, the fastest lap
    if(rep.holeshot==null) rep.holeshot=PT.t1.length?PT.t1[0]:null;
    if(!rep.t1) rep.t1=PT.t1.slice(0,4);
    if(!rep.leaders) rep.leaders=PT.leaders.slice();
    if(rep.changes==null) rep.changes=PT.changes;
    if(!rep.fast){let fl=null; for(const s of skis) (s.lt||[]).forEach((v,i)=>{if(!fl||v<fl.t) fl={ri:s.ri,t:Math.round(v*1000)/1000,lap:i+1};}); rep.fast=fl;}
    if(!rep.passes) rep.passes=[];
    if(!rep.inc) rep.inc=[];
    const ah=rows[mi-1], bh=rows[mi+1], mt=rows[mi].t;
    Object.assign(me0,{gained:me0.grid?me0.grid-(mi+1):0,ahead:!out&&ah?{ri:ah.ri,gap:Math.round((mt-ah.t)*1000)/1000}:null,behind:!out&&bh?{ri:bh.ri,gap:Math.round((bh.t-mt)*1000)/1000}:null,
      best:bestLap>0?Math.round(bestLap*1000)/1000:null,top:Math.round(stat.vmax*MPH),clean:stat.clean,turns:stat.turns,miss:stat.miss,resc:pl.resc,start:startText()});
  }
  rep.me=Object.assign(me0,t&&t.me||{},{place:mi+1,out:!!out,retired:!!x.retired,forfeit:!!x.forfeit,skipped:!!x.skipped});
  const rv=Object.assign({},t&&t.rivals||{});
  RIDERS.forEach((r,i)=>{
    if(i<RACERS.length) return;
    const id=RIDER_ID[i], p=order.indexOf(i)+1, s=rows?skis.find(k=>k.ri===i):null;
    rv[id]=Object.assign({place:p,dnf:!!(rows&&s&&s.fin==null&&s.lap<LAPS-1),ahead:out||p<mi+1,contact:!!(PT&&PT.hit[i]),cleanPass:false,iStarted:false,fear:!!(s&&s.fear)},rv[id]||{});
  });
  rep.rivals=rv;
  if(HX.band&&rows&&!rep.band){
    // without tele.js: only whether the finish landed in the band
    const b=HX.band, vs=riOf(b.vs!=null?b.vs:b.behind), p=mi+1, inBand=!out&&(b.behind!=null?vs>=0&&order.indexOf(vs)<mi:p>=(b.lo||1)&&p<=(b.hi||PRO_N));
    rep.band={inBand,verdict:inBand?'ok':'outside',lo:b.lo||null,hi:b.hi||null,vs:vs>=0?RIDER_ID[vs]:null};
  }
  return rep;
}
// Booking a moto and telling the story: the moto's report always, and the weekend's when the moto closed it. Returns both.
function proBook(order,out,rows,x,auto){
  const rep=proMotoRep(order,rows,x), sq=pro.rep.filter(r=>r.kind==='moto'&&r.stop===pro.stop).map(r=>r.seq);
  if(x.retired) pro.fl.retired=1;
  if(x.forfeit) pro.fl.forfeit=1;
  if(x.skipped) pro.fl.skipped=1;
  if(rep.band) pro.fl.bv=rep.band;
  if(rows&&rep.me.best>0){const k=site.id+'|'+(site.cond||'')+(rev?'|r':''); if(!(pro.pb[k]>0)||rep.me.best<pro.pb[k]) pro.pb[k]=rep.me.best;}
  const T=proT(), h=proScore(order,out,auto);
  rep.wk=(h?h.wk:pro.wk).slice(); if(T.crown) rep.crownPts=(h?h.crown.pts:pro.crown.pts).slice();
  proKeep(rep);
  const wk=h?proKeep(proWeekendRep(h,sq.concat(rep.seq))):null;
  return {moto:rep,weekend:wk};
}
// A moto given up without riding it (tech.md 3.3): the player is a non-start with no points for it, the rest of the field
// finishes as proLots says. If it was the stop's last moto the weekend closes on the motos actually ridden.
function proForfeit(o){
  const b=proBook(proLots(o).concat(pro.r),pro.r,null,{forfeit:true},null);
  // the reports are returned, and kept for HS.report: no callback is called, since any still held belongs to an open that is over
  return b.weekend?[b.moto,b.weekend]:[b.moto];
}
// A missed stop: every moto of it still to run is booked with the player out. Returns the weekend's report.
function proSkip(o){
  let b=null;
  const sp=pro.stop;
  while(!proDone()&&pro.stop===sp) b=proBook(proLots(o).concat(pro.r),pro.r,null,{skipped:true},null);
  return b&&b.weekend;
}

// ---------- pro on the water ----------
// The grid for whatever the story opened: the twelve for a moto, the player alone for qualifying and practice, the
// player and one other for a duel. Called by reset().
function proGrid(){
  const w=proWhere(), me=HX.me, o={form:HX.form,fear:HX.fear,aggr:HX.aggr,capMode:HX.capMode,grid12:gmode==='pro'};
  let order=null;
  wd.laps=w.laps;
  if(gmode==='pro'){o.field=RIDERS.map((r,i)=>i); order=proGridOrder();}
  else if(gmode==='duel') o.field=[me,HX.guest?(me+1)%RACERS.length:HX.opp];
  else o.field=[me];
  const p=gridUp(wd,me,sel.c,racePace,proMod(),rivalMod(),order,o);
  if(gmode==='duel'&&HX.guest){
    // a guest rides a roster slot's physics with its own name, colours, ratings and craft laid over (as the drag rival is)
    const s=wd.skis.find(k=>!k.me), g=HX.guest, r=RIDERS[s.ri], c0=CRAFTS.find(c=>c.name===s.craft)||CRAFTS[0], c1=g.craft!=null?CRAFTS[g.craft]:c0;
    Object.assign(s,{name:g.name,full:g.full,num:g.num,hull:g.hull,trim:g.trim,guest:true,team:g.team||'',craft:c1.name,sh:c1.sh});
    s.top*=c1.top/c0.top; s.acc*=c1.acc/c0.acc; s.turn*=c1.turn/c0.turn*g.corner/r.corner; s.stab*=c1.stab/c0.stab*g.chopR/r.chopR; s.launch*=g.launch/r.launch;
    s.hold+=(Math.max(0,1.16-g.launch)-Math.max(0,1.16-r.launch))*.8;
  }
  PT={grid:(order||o.field).slice(),t1:[],leaders:[],lead:-1,changes:0,hit:{},ev:0};
  wd.ev=null;
  // tele.js (R3) times and watches the race from here on; without it the shell keeps the little it needs
  if(gmode!=='practice'&&typeof teleBegin==='function'){
    const t={me,grid:PT.grid.slice(),band:gmode==='pro'?HX.band:null,pb:pro.pb[wd.site.id+'|'+(wd.site.cond||'')+(wd.rev?'|r':'')]||0,
      seq:pro.seq+1,stop:pro.stop,m:pro.m,cond:wd.site.cond||null,pace:racePace,nopts:gmode==='pro'&&proCrown(proT(),pro.m)};
    if(HX.mark) t.mark=HX.mark.slice();
    try{teleBegin(wd,t);}catch(e){}
  }
  if(!wd.ev&&gmode!=='practice'&&gmode!=='quali') wd.ev=[];
  return p;
}
// The player's ski as the story has it: ME's name, number and colours, then this open's livery over them. Painting reads
// name, num, hull and trim from the ski, so the livery paints with no more said. slash, plate, gear, blank, base and stamp
// are for r3.js (R6): slash and plate colours, rider gear, a ski with no number or name on it, and Dustin's own model.
function proDress(s){
  const L=HX.livery||{}, q=HX.look||ME;
  s.name=q.name; s.full=q.full; s.num=L.blank?'':L.num!=null?L.num:q.num; s.hull=L.hull||q.hull; s.trim=L.trim||q.trim;
  s.slash=L.slash||(L.hull?null:q.slash)||null; s.plate=L.plate||(L.hull?null:q.plate)||null; s.gear=q.gear||null; s.blank=!!L.blank;
  s.wrap=(!HX.livery&&q.wrap)||'slash'; s.avatar=q.avatar||'m1';
  if(q.model&&!HX.livery){s.base='models/ski-'+q.model+'/'; s.stamp=true;}
}
// the other ski on the drag strip, when the story sent a guest
function proDragDress(){
  proDress(pl);
  const g=HX.guest; if(g) Object.assign(wd.skis[1],{name:g.name,full:g.full,num:g.num,hull:g.hull,trim:g.trim,guest:true});
}
// Each step of a pro race. Until tele.js is built in this keeps the holeshot, the first four into turn 1, the leader at
// each lap and whether a marked rival and the player touched.
function proStep(dt){
  if(gmode==='practice') return;
  if(typeof teleStep==='function') try{teleStep(wd,dt);}catch(e){}
  const T=PT; if(!T) return;
  let lead=null;
  for(const s of skis){
    const g=s.fin!=null?1e9-s.fin:s.lap*N+s.idx;
    if(!lead||g>lead.g) lead={s,g};
    if(ST.at>0&&!s.t1&&g>=ST.at){s.t1=1; T.t1.push(s.ri);}
  }
  if(lead&&T.t1.length){
    if(T.lead>=0&&lead.s.ri!==T.lead) T.changes++;
    T.lead=lead.s.ri;
    if(lead.s.lap>T.leaders.length&&T.leaders.length<LAPS) T.leaders.push(lead.s.ri);
  }
  const ev=wd.ev;
  if(ev&&ev.length>T.ev){
    for(let i=T.ev;i<ev.length;i++){const e=ev[i]; if(e.k==='hit'&&(e.a===pl.ri||e.b===pl.ri)) T.hit[e.a===pl.ri?e.b:e.a]=1;}
    T.ev=ev.length;
    // nobody else reads the list without tele.js, so it is not left to grow
    if(typeof teleStep!=='function'&&ev.length>600){ev.length=0; T.ev=0;}
  }
}
// The sub-HUD line for marked rivals: "Camille +1.2 · Nico -0.8", seconds by where each is on the course; + is ahead of you.
function proMarkLine(){
  if(!HX.mark||!HX.mark.length) return '';
  const me=pl.lap*N+pl.idx, sp=Math.max(110,pl.v), out=[];
  for(const ri of HX.mark){
    const s=skis.find(k=>k.ri===ri&&!k.me); if(!s) continue;
    const d=s.fin!=null?1e6:s.lap*N+s.idx-me, iv=d>0?interval(s,pl,s.fin!=null?s.pg-me:d,sp):interval(pl,s,-d,sp);
    out.push(s.name+' '+(iv?(d>0?'+':'−')+iv.v.toFixed(1):(d>0?'+':'−')+'1 lap'));
  }
  return out.join(' · ');
}
// the banner as the count starts, and the mark that a moto is under way
function proCount(){
  if(gmode==='run'||gmode==='drag') return;
  el.banT.textContent=proTitle()+' · '+site.name+' · '+lapsTxt(LAPS);
  if(gmode==='quali') el.banH.textContent='Two laps alone. The second is the flying lap, and its time is your place on the grid. '+hintText();
  else if(gmode==='practice') el.banH.textContent='The course to yourself. '+hintText();
  if(gmode==='pro'){pro.live={stop:pro.stop,m:pro.m}; if(HX.band) pro.fl.band=1; savePro();}
}
function proTitle(){
  if(HX.strip) return HX.strip;
  const T=proT();
  return gmode==='pro'?'Round '+(pro.stop+1)+' · '+proMotoName(T,pro.m):gmode==='quali'?'Qualifying':gmode==='practice'?'Practice':gmode==='duel'?'Match race':gmode==='drag'?'Drag run':'';
}
// the rows of a finished race, as finish() builds them: riders still on course are placed by the pace they have held
function proRows(){
  const rows=[{ri:pl.ri,s:pl,t:finT,me:true}];
  for(const a of ais){
    const done=Math.max(1,(a.lap*N+a.idx-FRONT)*DS), left=Math.max(0,(LAPS*N-(a.lap*N+a.idx))*DS), pc=Math.max(90,done/Math.max(finT,1));
    rows.push({ri:a.ri,s:a,t:a.fin!=null?a.fin:finT+left/pc,me:false});
  }
  return rows.sort((a,b)=>a.t-b.t);
}
// what the board says under a name in pro: the player's own number (the name already says "(you)"), a rival's team, a real rider's number. No manufacturer's name.
function proTag(s){return s.me?'#'+s.num:s.guest?(s.team||'#'+s.num):s.ri>=RACERS.length?s.team||'#'+s.num:'#'+s.num;}
function proBoard(rows,extra){
  const win=rows[0].t;
  board(rows.map((r,i)=>({name:r.s.full+(r.me?' (you)':''),craft:proTag(r.s),val:i?'+'+(r.t-win).toFixed(1):fmt(r.t),extra:extra?extra(i,r):'',me:r.me})));
}
// The flag in pro. A moto is booked and reported, and the plate sends the rider to the pits or the podium: the story
// holds the ceremony and pays the purse. Qualifying, practice and a duel report and go back.
function proFinish(){
  mode='done'; finT=pl.fin; setLive(false);
  pl.ai=true; pl.skill=.8; pl.laneT=0;
  flash('Checkered flag'+(LAPS>1&&lastLap>0?' · '+fmt(lastLap):''),'',1000);
  blip(660,.5,'square',.12);
  const rows=proRows(), p=rows.findIndex(r=>r.me)+1, win=rows[0].t, T=proT(), title=proTitle();
  lastRows=rows.map(r=>({ri:r.ri,name:r.s.full,t:r.t}));
  el.podBtn.hidden=true; el.swap.hidden=true; resAction=hsExit; el.again.textContent=HX.back;
  el.resEyebrow.textContent=title+' · '+site.name+(rev?' reverse':'');
  const lapsTx=LAPS>1&&pl.lt&&pl.lt.length?' Laps '+pl.lt.map(fmt).join(' · ')+'.':'';
  if(gmode==='quali'){
    const t=pl.lt&&pl.lt.length>1?pl.lt[1]:0, q=proKeep(proQualiGrid(t));
    el.place.textContent=ordinal(q.pos);
    statCells([['Flying lap',t>0?fmt(t):'–'],['Out lap',pl.lt&&pl.lt[0]>0?fmt(pl.lt[0]):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Pole',fmt(q.times[q.grid[0]])]]);
    board(q.grid.map((ri,i)=>({name:who(ri)+(ri===pro.r?' (you)':''),craft:ri===pro.r?'#'+ME.num:RIDERS[ri].team||'#'+RIDERS[ri].num,
      val:q.times[ri]!=null?(i?'+'+(q.times[ri]-q.times[q.grid[0]]).toFixed(2):fmt(q.times[ri])):'No time',extra:'',me:ri===pro.r})));
    el.sum.textContent='You line up '+ordinal(q.pos)+' of '+PRO_N+', on the '+(q.pos<=4?'front':q.pos<=8?'second':'third')+' row.';
    resAt=clock+1.1; hsDone(q); return;
  }
  if(gmode==='practice'){
    const lt=pl.lt||[], best=lt.length?Math.min(...lt):0;
    el.place.textContent=best>0?fmt(best):'Done';
    statCells([['Best lap',best>0?fmt(best):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Clean buoys',stat.clean+' of '+stat.turns,stat.miss?stat.miss+' missed':''],['Laps',String(lt.length)]]);
    board([]); el.sum.textContent='Your time '+fmt(finT)+'.'+lapsTx;
    resAt=clock+1.1; hsDone({kind:'practice',site:site.id,cond:site.cond||null,best:best>0?Math.round(best*1000)/1000:null,laps:lt.map(v=>Math.round(v*1000)/1000),resc:pl.resc,
      t:Math.round(finT*1000)/1000,top:Math.round(stat.vmax*MPH),clean:stat.clean,turns:stat.turns}); return;
  }
  if(gmode==='duel'){
    const o=rows.find(r=>!r.me), won=p===1, margin=Math.round(Math.abs(o.t-finT)*1000)/1000, contact=!!(PT&&PT.hit[o.ri]);
    let t=null;
    if(typeof teleReport==='function') try{t=teleReport({ord:rows.map(r=>r.ri),rows:rows.map(r=>({ri:r.ri,t:r.t}))});}catch(e){t=null;}
    const touch=t&&t.inc?t.inc.some(e=>e.k==='hit'&&(e.ri===pl.ri||e.with===pl.ri)):contact;
    el.place.textContent=won?'Win':'Loss';
    statCells([['Margin',margin.toFixed(2)],['Best lap',bestLap>0?fmt(bestLap):'–'],['Fastest',Math.round(stat.vmax*MPH)+' mph'],['Start',startText()]]);
    proBoard(rows);
    el.sum.textContent=(won?'You beat '+o.s.name+' to the line.':o.s.name+' takes it.')+' Your time '+fmt(finT)+'.';
    resAt=clock+(won?4.4:1.1); if(won) celebrate(true);
    hsDone({kind:'duel',win:won,margin,contact:touch,iStarted:!!(t&&t.inc&&t.inc.some(e=>e.k==='hit'&&e.by===pl.ri)),site:site.id,cond:site.cond||null,
      vs:o.s.guest?'guest':RIDER_ID[o.ri],t:Math.round(finT*1000)/1000,holeshot:t&&t.holeshot!=null?t.holeshot===pl.ri:PT&&PT.t1.length?PT.t1[0]===pl.ri:null,
      crash:!!(t&&t.me&&t.me.crash),resc:pl.resc}); return;
  }
  // a moto
  const m=pro.m, crown=proCrown(T,m), margin=p===1?rows[1].t-win:win-finT;
  const b=proBook(rows.map(r=>r.ri),null,rows,{},{p,margin}), rep=b.moto, closed=!!b.weekend;
  el.place.textContent=ordinal(p);
  const hs=rep.holeshot!=null?skis.find(s=>s.ri===rep.holeshot):null, fl=rep.fast?skis.find(s=>s.ri===rep.fast.ri):null;
  const mk=HX.mark&&HX.mark.length?rows.find(r=>r.ri===HX.mark[0]):null;
  statCells([['Holeshot',hs?(hs.me?'You':hs.name):'–'],['Fastest lap',fl?(fl.me?'You':fl.name)+' '+fmt(rep.fast.t):'–'],
    mk?['vs '+mk.s.name,(finT<=mk.t?'+':'−')+Math.abs(mk.t-finT).toFixed(1)]:['Best lap',bestLap>0?fmt(bestLap):'–'],['Start',startText()]]);
  proBoard(rows,i=>'+'+PRO_PTS[i]+(crown?' Crown':' pts'));
  const next=closed?'':' '+proMotoName(T,m+1)+(m+1===(T.crown|0)?' lines up by qualifying.':' lines up in this order.');
  el.sum.textContent='Your time '+fmt(finT)+'.'+lapsTx+(crown?' The Crown motos pay no series points.':'')+next;
  if(closed||HX.one){el.again.textContent=closed?'To the podium':'To the pits'; resAction=hsExit;}
  else{el.again.textContent='Line up for '+proMotoName(T,m+1).toLowerCase(); resAction=startCountdown;}
  resAt=clock+(p===1?4.4:1.1);
  if(p===1) celebrate(true);
  hsMoto(rep);
  if(closed) hsDone(b.weekend);
}
// Retiring from a started pro race. A moto is booked with the player out: in the first, the next is still offered; in the
// stop's last, the weekend closes. Either way the report says retired. Anything else is reported as given up.
function proRetire(){
  if(gmode==='pro'){
    const o=ais.slice().sort((a,b)=>(b.fin!=null?1e9-b.fin:b.lap*N+b.idx)-(a.fin!=null?1e9-a.fin:a.lap*N+a.idx)).map(s=>s.ri);
    finT=wd.t;
    const rows=o.map((ri,i)=>({ri,s:skis.find(s=>s.ri===ri),t:wd.t+i,me:false})).concat({ri:pl.ri,s:pl,t:wd.t+99,me:true});
    const b=proBook(o.concat(pro.r),pro.r,rows,{retired:true},null);
    hsMoto(b.moto); if(b.weekend) hsDone(b.weekend);
  }else if(gmode==='quali') hsDone(Object.assign(proKeep(proQualiGrid(0)),{retired:true}));
  else if(gmode==='practice') hsDone({kind:'practice',site:site.id,cond:site.cond||null,best:pl.lt&&pl.lt.length?Math.round(Math.min(...pl.lt)*1000)/1000:null,
    laps:(pl.lt||[]).map(v=>Math.round(v*1000)/1000),resc:pl.resc,quit:true});
  else hsDone({kind:gmode,win:false,margin:null,contact:!!(PT&&Object.keys(PT.hit).length),quit:true,site:site.id});
}
// The pits in pro: the racer, the craft, the garage and the course are the story's, so only the settings show.
function proPlate(on){
  el.tabR.parentElement.hidden=on; el.lvLabel.parentElement.hidden=on;
  for(const p of el.rules.querySelectorAll('.rules,p')) p.hidden=on;
}
function proSetup(){
  proPlate(true);
  const T=proT(), dr=gmode==='drag', n=gmode==='pro'?PRO_N:gmode==='duel'||dr?2:1;
  el.startEyebrow.textContent=proTitle()+(n>2?' · '+n+' riders':n===2?' · you against '+dragRival().name:'');
  el.go.hidden=false; el.quit.hidden=true;
  el.go.textContent=dr?'Line up against '+dragRival().name:gmode==='quali'?'Go out for your lap':gmode==='practice'?'Ride':'To the line';
  el.toCity.textContent=HX.back;
}
function proSummary(){
  const w=proWhere(), s=wd.site;
  set(el.setup,ME.full+' #'+ME.num+' · '+(gmode==='drag'?'Drag strip, 1,000 ft':s.name+' · '+lapsTxt(w.laps)+(s.cond?' · '+s.cond:'')));
  el.ride.textContent='';
}
//</R2>

//@run
//@hub3
//@bridge

const pick=(k,n,dflt)=>{const v=parseInt(load(k),10); return v>=0&&v<n?v:dflt;};
sel.r=pick('racer',RACERS.length,RACERS.length-1);   // a new player rides as Dustin
sel.c=pick('craft',CRAFTS.length,0); sel.s=pick('site',SITES.length,0);
//<R2 pro courses>
if(SITES[sel.s].pro) sel.s=0;
//</R2>
sel.paint=pick('paint',PAINTS.length,-1);
{const r=load('o10.riv'), a=parseFloat(load('o8.pace')); if(RIV.indexOf(r)>=0) riv=r; if(a>=0&&a<=1) autoPace=a;}
for(const o of OPTS){const v=load('o8.'+o[0]); if(o[2].some(c=>c[0]===v)) opt[o[0]]=v;}
loadTour(); loadGar();
{const m=load('mode'); gmode=['tour','drag','items','crates'].indexOf(m)>=0?m:'single';}
document.body.classList.toggle('drag',gmode==='drag'); newLadder();
if(gmode==='tour'&&tourLive()){sel.r=tour.r; sel.c=tour.c;}
buildOpts(el.optsMore,'m'); buildOpts(el.optsPause,'p');
resAction=startCountdown;
G.on=g3Init(); gcv.hidden=!G.on; if(G.on) g3Models(); QUAL=qLoad();
if(!G.on) buildSprites();
resize(); stage(); refreshSetup(); resize();
requestAnimationFrame(frame);
