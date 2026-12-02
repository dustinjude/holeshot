// Whole races with no browser: every course, both directions, rivals at pace 0, 0.5 and 1, ten skis each, the player's
// ski driven by the rival logic. `node tools/sim.mjs` for all courses, `node tools/sim.mjs arena` for one.
// A healthy course shows 0 rescues, 0 DNF and 0 offCourseSteps at every pace.
// Flags, which go with a course name or without one:
//   --grids 0,3,6,9  races each row once for each of these racers as the player (an index into RACERS). The player always
//                    starts on the front row and the rest line up round them, so each is a different grid order. Off-course
//                    counts move a lot with the grid order, so judge a change on 0,3,6,9 (264 races), not on one row.
//   --contacts       after each course: turn-buoy contacts a race (a ski coming within 24.5 of a turn buoy, counted once
//                    per touch), wrong-side passes (crossing the line through a buoy across the course on the inside of
//                    the buoy), both for skis still racing, and every off-course episode with its nearest turn and whether
//                    the ski went off on the inside or the outside of that turn.
//   --line .9        gives the player's bot a racing line, as rivalSpec's line: how far it cuts to the inside of a turn.
//                    Without it the bot keeps to the middle of the lane, because makeSki gives the player line 0.
// With any flag the run ends with a line of totals over every race.
//   --pro            the pro tour instead (tech.md 3.1, 3.8): every PRO_TOUR course (and Miami's fallback) with every one of
//                    its variants, both directions, paces 0, .5 and 1, the twelve-rider field with the player's bot as ri 9.
//                    Reads src/game/courses.js as well, as the game does. A course name narrows it to that course. The field
//                    lines up as qualifying would line it up (by rating, with a small spread), the bot's slot moving a place
//                    each race.
//   --ten            with --pro: today's ten riders on the same grid, without the two rivals, to compare.
//   --rotate         with --pro: the grid turns round by five places a race instead, so every rider starts from every row.
//   --crash          with --pro (or alone, which implies it): the incidents tele.js will read (W.ev), the hard landings and
//                    the hard-crash rate per moto for the player's bot at each pace (tech.md 3.6), and how landings spread.
//   --noaggr         with --pro: the rivals without aggr, to compare.
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const core=readFileSync(new URL('../src/game/core.js',import.meta.url),'utf8');
export const A=new Function(core+';return {SITES,RACERS,CRAFTS,LEVELS,rivalSpec,waveH,makeWorld,gridUp,simStep,playerDrive,flowStep,planThr,angDiff,clamp,DS,MPH,VMAX};')();
// The game with the pro courses joined after core.js, as build.mjs joins them. Built only for --pro, so the default output
// races the eleven courses it always has.
function proGame(){
  const cu=new URL('../src/game/courses.js',import.meta.url);
  const extra=existsSync(cu)?readFileSync(cu,'utf8'):'';
  const names=extra?'PRO_TOUR,VARIANTS,variant,':'';
  return new Function(core+';'+extra+';return {SITES,RIDERS,RIDER_ID,RIDER_REAL,RIVALS,HARD_LAND,makeWorld,gridUp,simStep,'+names+'};')();
}

// The flags, and the course name if one is given.
function args(list){
  const o={only:null,grids:null,contacts:false,line:null,pro:false,crash:false,noaggr:false,rotate:false}, val=(i,k)=>{if(i>=list.length) throw new Error(k+' needs a value'); return list[i];};
  for(let i=0;i<list.length;i++){
    let a=list[i], v=null;
    if(a.startsWith('--')&&a.includes('=')){v=a.slice(a.indexOf('=')+1); a=a.slice(0,a.indexOf('='));}
    if(a==='--grids'){o.grids=(v??val(++i,a)).split(',').map(Number); if(o.grids.some(g=>!Number.isInteger(g)||g<0||g>=A.RACERS.length)) throw new Error('--grids takes racer numbers from 0 to '+(A.RACERS.length-1));}
    else if(a==='--line'){o.line=Number(v??val(++i,a)); if(!Number.isFinite(o.line)) throw new Error('--line takes a number, such as .9');}
    else if(a==='--contacts') o.contacts=true;
    else if(a==='--pro') o.pro=true;
    else if(a==='--crash'){o.crash=true; o.pro=true;}
    else if(a==='--noaggr') o.noaggr=true;
    else if(a==='--rotate') o.rotate=true;
    else if(a==='--ten') o.ten=true;
    else if(a.startsWith('--')) throw new Error('unknown flag '+a);
    else o.only=a;
  }
  return o;
}

// Watches one race step by step for --contacts: buoy touches, gate crossings at each buoy, and off-course episodes.
function watcher(W,label){
  const T=W.turns, N=W.N, skis=W.skis;
  // each buoy's gate: the line across the course through the buoy, square to the path at the buoy's point. u runs along
  // it toward the inside of the turn, and d is how far inside the path the buoy stands.
  const gates=T.map(t=>{const p=W.path[t.idx], sg=t.right?1:-1; return {p,sg,d:sg*(-(t.x-p.x)*p.ty+(t.y-p.y)*p.tx),nx:-p.ty*sg,ny:p.tx*sg};});
  const touching=skis.map(()=>new Array(T.length).fill(false)), crossed=skis.map(()=>new Array(T.length).fill(-9));
  const prev=skis.map(s=>[s.x,s.y]), open=new Map(), eps=[];
  const r={contacts:0,botContacts:0,passes:0,wrong:0,botWrong:0,eps};
  const near=(a,b)=>{const d=Math.abs(a-b); return Math.min(d,N-d);};
  function nearestTurn(idx){let tn=0,td=1e9; T.forEach((t,k)=>{const d=near(t.idx,idx); if(d<td){td=d; tn=k;}}); return tn;}
  r.step=()=>{
    skis.forEach((s,i)=>{
      const [x0,y0]=prev[i]; prev[i]=[s.x,s.y];
      const racing=s.fin==null;
      for(let k=0;k<T.length;k++){
        const t=T[k];
        if(near(t.idx,s.idx)>40){touching[i][k]=false; continue;}
        const c=Math.hypot(s.x-t.x,s.y-t.y)<24.5;
        if(c&&!touching[i][k]&&racing){r.contacts++; if(s.me) r.botContacts++;}
        touching[i][k]=c;
        if(!racing) continue;
        const g=gates[k], p=g.p, a0=(x0-p.x)*p.tx+(y0-p.y)*p.ty, a1=(s.x-p.x)*p.tx+(s.y-p.y)*p.ty;
        if(!(a0<0&&a1>=0)||Math.hypot(s.x-x0,s.y-y0)>40||W.t-crossed[i][k]<3) continue;
        const f=a0/(a0-a1), u=(x0+(s.x-x0)*f-p.x)*g.nx+(y0+(s.y-y0)*f-p.y)*g.ny;
        if(Math.abs(u)>p.w+60) continue;            // another leg of the course
        crossed[i][k]=W.t; r.passes++;
        if(u>g.d){r.wrong++; if(s.me) r.botWrong++;}
      }
      if(s.out>0){
        let e=open.get(s);
        if(!e){
          const tn=nearestTurn(s.idx), t=T[tn];
          e={label,who:s.me?s.name+' (bot)':s.name,turn:tn,side:Math.sign(s.off)===(t.right?1:-1)?'inside':'outside',steps:0,over:0};
          open.set(s,e); eps.push(e);
        }
        e.steps++; e.over=Math.max(e.over,Math.abs(s.off)-W.path[s.idx].w);
      }else open.delete(s);
    });
  };
  return r;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  let o;
  try{o=args(process.argv.slice(2));}catch(e){console.error(e.message); process.exit(2);}
  if(o.pro){pro(o); process.exit(0);}
  const only=o.only, grids=o.grids||[0], flags=!!(o.grids||o.contacts||o.line!=null);
  const all={races:0,eps:0,out:0,resc:0,dnf:0,contacts:0,botContacts:0,passes:0,wrong:0,botWrong:0};
  for(const site of A.SITES){
    if(only&&site.id!==only) continue;
    const C={races:0,contacts:0,botContacts:0,passes:0,wrong:0,botWrong:0,eps:[]};
    for(const rev of [false,true]){
      const W0=A.makeWorld(site,rev);
      if(!rev) console.log(`${site.id}: lap ${(W0.L).toFixed(0)} units, ${W0.turns.length} turns, ${W0.land.length} land blobs, tightest radius ${(1/Math.max(...W0.path.map(p=>Math.abs(p.k)))).toFixed(0)}`);
      for(const lv of [0,.5,1]) for(const pr of grids){
        const W=A.makeWorld(site,rev), pl=A.gridUp(W,pr,0,lv); pl.ai=true; pl.skill=.9; W.go=true;
        if(o.line!=null) pl.line=o.line;
        const tag=`${rev?'rev':'fwd'} pace ${lv}${o.grids?` grid ${pr}`:''}`, w=o.contacts?watcher(W,tag):null;
        const dt=1/120; let out=0, beach=0, bump=0, steps=0, air=0, maxz=0, land=0, eps=0; const off=new Set();
        while(W.t<400&&W.skis.some(s=>s.fin==null)){
          W.env.t=W.t; A.simStep(W,dt); steps++;
          for(const s of W.skis){if(s.out>0){out++; if(!off.has(s)){eps++; off.add(s);}}else off.delete(s); if(s.beach>0)beach++; if(s.bump>.2)bump++; if(s.air>0){air++; maxz=Math.max(maxz,s.z-s.hw);} if(s.land>0){land=Math.max(land,s.land); s.land=0;}}
          if(w) w.step();
        }
        const o2=W.skis.slice().sort((a,b)=>(a.fin??999)-(b.fin??999));
        const resc=W.skis.reduce((a,s)=>a+s.resc,0), dnf=W.skis.filter(s=>s.fin==null).length;
        console.log(`  ${tag} | bot P${o2.indexOf(pl)+1} ${pl.fin?pl.fin.toFixed(1):'DNF'} | field ${o2[0].fin?.toFixed(1)}..${o2[o2.length-1].fin?.toFixed(1)??'DNF'} | offCourseSteps ${out} rescues ${resc} bankSteps ${beach} bumpSteps ${bump} | hops ${W.skis.reduce((a,s)=>a+s.hops,0)} airShare ${(air/steps/W.skis.length*100).toFixed(1)}% highest ${maxz.toFixed(1)} hardestLanding ${land.toFixed(0)} | DNF ${dnf}`);
        all.races++; all.eps+=eps; all.out+=out; all.resc+=resc; all.dnf+=dnf; C.races++;
        if(w) for(const k of ['contacts','botContacts','passes','wrong','botWrong']){C[k]+=w[k]; all[k]+=w[k];}
        if(w) C.eps.push(...w.eps);
      }
    }
    if(o.contacts){
      const ins=C.eps.filter(e=>e.side==='inside').length;
      console.log(`  ${site.id} over ${C.races} races | buoy contacts ${(C.contacts/C.races).toFixed(1)} a race (bot ${(C.botContacts/C.races).toFixed(1)}) | wrong-side passes ${C.wrong} of ${C.passes} (bot ${C.botWrong}) | off-course episodes ${C.eps.length} (${C.eps.reduce((a,e)=>a+e.steps,0)} steps): ${C.eps.length-ins} outside, ${ins} inside`);
      for(const e of C.eps) console.log(`    ${e.label}: ${e.who} off ${(e.steps/120).toFixed(2)} s at turn ${e.turn}, ${e.side}, up to ${e.over.toFixed(0)} past the edge`);
    }
  }
  if(flags){
    let s=`all: ${all.races} races | off-course episodes ${all.eps}, steps ${all.out} | rescues ${all.resc} | DNF ${all.dnf}`;
    if(o.contacts) s+=` | buoy contacts ${all.contacts} (${(all.contacts/Math.max(1,all.races)).toFixed(2)} a race, bot ${all.botContacts}) | wrong-side passes ${all.wrong} of ${all.passes} (bot ${all.botWrong})`;
    console.log(s);
  }
}

// ---------- --pro and --crash (R1) ----------
// a fixed spread from 0 to 1 for a race and a rider
function hashf(i,j){let h=Math.imul(i+1,374761393)+Math.imul(j+1,668265263)|0; h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296;}
// The pro tour's field of twelve on every course and condition the season can race. Prints one line a race, then a table
// a course, the field's average places at each pace, the rivals' gate, and with --crash the incident and crash rates.
function pro(o){
  const G=proGame(), out=console.log;
  if(!G.PRO_TOUR){out('no src/game/courses.js: nothing to race'); return;}
  const ME=9, CAM=G.RIDER_ID.indexOf('camille'), NICO=G.RIDER_ID.indexOf('nico'), n=G.RIDERS.length;
  // the courses: each stop's course and its fallback, every variant the course has, laps as the stop races them
  const list=[], seen=new Set();
  for(const st of G.PRO_TOUR) for(const id of [st.site].concat(st.alt?[st.alt]:[])){
    if(seen.has(id)||(o.only&&o.only!==id)) continue; seen.add(id);
    list.push({id,laps:st.laps,conds:[null].concat(Object.keys(G.VARIANTS[id]||{}))});
  }
  const paces=[0,.5,1], place={}, crash={}, courses=[], landAll=[];
  for(const lv of paces){place[lv]=new Array(n).fill(0); crash[lv]={motos:0,hard:0,crashResc:0,resc:0,hardLand:0,hits:0,started:0,fieldHard:0,fieldHardLand:0};}
  let races={};
  for(const c of list){
    const base=G.SITES.find(s=>s.id===c.id), C={id:c.id,races:0,out:0,eps:0,resc:0,dnf:0,hits:0,buoys:0,banks:0,lands:0};
    courses.push(C);
    for(const cond of c.conds){
      const site=G.variant(base,cond);
      for(const rev of [false,true]) for(const lv of paces){
        const W=G.makeWorld(site,rev); W.laps=c.laps; W.ev=[]; if(o.crash) W.landLog=[];
        const opt={field:G.RIDERS.map((r,i)=>i).filter(i=>!o.ten||i<10),grid12:true}; if(o.noaggr) opt.aggr={camille:0,nico:0};
        const ix=races[lv]||0;
        let order;
        if(o.rotate){
          // the grid turns round by five places a race, so over a course every rider starts from every row
          const rot=(ix*5)%opt.field.length; order=opt.field.slice(rot).concat(opt.field.slice(0,rot));
        }else{
          // qualifying as tech.md 3.4 has it: the rest of the field by rating, each with its own small spread (the 0.4% of
          // lap time), and the player's bot, who qualifies on its own lap, dropped into a slot that moves on a place a race
          const q=ri=>{const r=G.RIDERS[ri]; return .6*((r.launch+r.corner+r.chopR)/3-1.03)+(hashf(ix,ri)*2-1)*.004;};
          order=opt.field.filter(ri=>ri!==ME).sort((a,b)=>q(b)-q(a)); order.splice(ix%opt.field.length,0,ME);
        }
        const pl=G.gridUp(W,ME,0,lv,undefined,undefined,order,opt); pl.ai=true; pl.skill=.9; W.go=true;
        const dt=1/120, wa=watcher(W,''); let off=0, eps=0; const offs=new Set();
        while(W.t<600&&W.skis.some(s=>s.fin==null)){
          W.env.t=W.t; G.simStep(W,dt); wa.step();
          for(const s of W.skis){if(s.out>0){off++; if(!offs.has(s)){eps++; offs.add(s);}}else offs.delete(s);}
        }
        const ord=W.skis.slice().sort((a,b)=>(a.fin??1e9)-(b.fin??1e9)), resc=W.skis.reduce((a,s)=>a+s.resc,0), dnf=W.skis.filter(s=>s.fin==null).length;
        ord.forEach((s,i)=>{place[lv][s.ri]+=i+1;});
        races[lv]=(races[lv]||0)+1;
        const ev=W.ev, k=t=>ev.filter(e=>e.k===t).length;
        C.races++; C.out+=off; C.eps+=eps; C.resc+=resc; C.dnf+=dnf; C.hits+=k('hit'); C.buoys+=k('buoy'); C.banks+=k('bank'); C.lands+=k('land');
        // crash rescues (tech.md 3.6): a rescue within 2 s after a hit involving the ski or a hard landing by it
        const K=crash[lv]; K.motos++;
        for(const s of W.skis){
          const cr=ev.filter(e=>e.k==='rescue'&&e.ri===s.ri&&ev.some(h=>h.t<=e.t&&h.t>=e.t-2&&((h.k==='hit'&&(h.a===s.ri||h.b===s.ri))||(h.k==='land'&&h.ri===s.ri)))).length;
          const hard=cr>=2||(cr>=1&&s.fin==null), hl=ev.filter(e=>e.k==='land'&&e.ri===s.ri).length;
          K.started++; K.fieldHard+=hard?1:0; K.fieldHardLand+=hl;
          if(s.ri===ME){K.crashResc+=cr; K.resc+=s.resc; K.hard+=hard?1:0; K.hardLand+=hl; K.hits+=ev.filter(e=>e.k==='hit'&&(e.a===ME||e.b===ME)).length;}
        }
        if(W.landLog) landAll.push(...W.landLog);
        const pos=ri=>'P'+(ord.findIndex(s=>s.ri===ri)+1);
        out(`  ${c.id}${cond?' '+cond:''} ${rev?'rev':'fwd'} pace ${lv} | bot ${pos(ME)} | field ${ord[0].fin?.toFixed(1)}..${ord[ord.length-1].fin?.toFixed(1)??'DNF'} | offCourseSteps ${off} rescues ${resc} | hits ${k('hit')} buoys ${k('buoy')} banks ${k('bank')} hardLandings ${k('land')} | Camille ${pos(CAM)} Nico ${pos(NICO)}${(W.skis.find(s=>s.ri===NICO)||{}).fear?' (fear)':''} | DNF ${dnf}`);
        for(const e of wa.eps) out(`    ${e.who} off ${(e.steps/120).toFixed(2)} s at turn ${e.turn}, ${e.side}, up to ${e.over.toFixed(0)} past the edge`);
      }
    }
  }
  out('');
  out('course     races  offCourse(steps/episodes)  rescues  DNF  | a race: hits  buoys  banks  hardLandings');
  for(const C of courses) out(`${C.id.padEnd(10)} ${String(C.races).padStart(5)}  ${String(C.out).padStart(9)} / ${String(C.eps).padEnd(13)} ${String(C.resc).padStart(7)}  ${String(C.dnf).padStart(3)}  |        ${(C.hits/C.races).toFixed(1).padStart(4)}  ${(C.buoys/C.races).toFixed(1).padStart(5)}  ${(C.banks/C.races).toFixed(1).padStart(5)}  ${(C.lands/C.races).toFixed(2).padStart(12)}`);
  const T=courses.reduce((a,C)=>({races:a.races+C.races,out:a.out+C.out,resc:a.resc+C.resc,dnf:a.dnf+C.dnf}),{races:0,out:0,resc:0,dnf:0});
  out(`all: ${T.races} races | off-course steps ${T.out} | rescues ${T.resc} | DNF ${T.dnf}`);
  out('');
  out('average place by pace (the player\'s bot is Dustin, ri 9)');
  for(const lv of paces){
    const avg=place[lv].map((p,ri)=>({ri,a:p/races[lv]})).sort((a,b)=>a.a-b.a);
    out(`  pace ${lv}: `+avg.map(x=>`${G.RIDERS[x.ri].name} ${x.a.toFixed(2)}`).join(', '));
  }
  // the rivals' gate (tech.md 6.2): both in the top four on average at pace 1, and neither more than one place better than
  // the best-rated real rider (Vanjae, whose ratings sum to 3.16, the roster's ceiling)
  if(races[1]){
    const a=ri=>place[1][ri]/races[1], top=G.RIDER_ID.indexOf('vanjae');
    const ok1=a(CAM)<=4&&a(NICO)<=4, ok2=a(CAM)>=a(top)-1&&a(NICO)>=a(top)-1;
    out(`rivals at pace 1: Camille ${a(CAM).toFixed(2)}, Nico ${a(NICO).toFixed(2)}, Vanjae ${a(top).toFixed(2)} | top 4 on average: ${ok1?'yes':'NO'} | neither more than a place better than Vanjae: ${ok2?'yes':'NO'}`);
  }
  if(o.crash){
    out('');
    out(`hard landings: speed lost over HARD_LAND=${G.HARD_LAND} units a second`);
    for(const lv of paces){
      const K=crash[lv];
      out(`  pace ${lv}: bot ${K.motos} motos | rescues ${K.resc}, crash rescues ${K.crashResc}, hard crashes ${K.hard} (${(K.hard/K.motos).toFixed(3)} a moto) | hard landings ${(K.hardLand/K.motos).toFixed(2)} a moto | hits ${(K.hits/K.motos).toFixed(1)} a moto || field: hard crashes ${K.fieldHard} in ${K.started} rider-motos (${(K.fieldHard/K.started).toFixed(4)}), hard landings ${(K.fieldHardLand/K.started).toFixed(3)} a rider-moto`);
    }
    if(landAll.length){
      const L=landAll.slice().sort((a,b)=>a-b), q=f=>L[Math.min(L.length-1,Math.floor(f*L.length))].toFixed(1);
      out(`landings: ${L.length} | speed lost p50 ${q(.5)} p90 ${q(.9)} p99 ${q(.99)} p99.9 ${q(.999)} max ${L[L.length-1].toFixed(1)} | over HARD_LAND ${L.filter(x=>x>G.HARD_LAND).length} (${(L.filter(x=>x>G.HARD_LAND).length/L.length*100).toFixed(2)}%)`);
    }
  }
}
