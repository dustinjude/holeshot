// Auto difficulty, tried in Node: where the rivals' pace settles, how often you win, and how often a race is a blowout.
// The city always races on Auto, so this is how hard every city race is. `node tools/auto.mjs`.
//
// It works in two parts.
// 1. A table of whole races on core.js, run as tools/sim.mjs runs them: every course, the rivals at each pace from .30 to
//    1.00 in steps of .02, the player's ski steered by a made-up thumb through the game's own playerDrive (hold steering,
//    aids on, a racing line), once on a bare ski and once on a ski built to the Stock limit, against a Stock-class field.
//    Each race gives the thumb's time and every rival's. The table takes a few minutes; --table keeps it in a file.
// 2. City seasons played over the table: nine weekends of two motos on the tour's courses, with two open races on any
//    course between weekends, starting from pace .5 as a new life does. The thumb is the same every race, so each race the
//    player's time is given a person's spread (SPREAD seconds, and now and then a mistake worth 2 to 8 s), and the thumb is
//    made quicker or slower by a fixed amount (SKILL) to stand for a stronger or a weaker player. After every race Auto
//    moves the pace. The rule in shell.js is read from the source, so this measures what ships, and it is measured against
//    the rule it replaced (OLD below), on the same seasons with the same luck.
// Each case prints three rows. "before" is the old rule and "now" the one in shell.js. "held" is one pace kept all season
// that wins as often as "now" does: no rule can do much better than that, because what is left in it is the player's own
// mistakes and the courses that suit the thumb less than the field.
// It ends with four checks, taken over every case together and asked of "now" against "before": finishes 8 s or more
// behind at least halved, 6th or worse down by at least a quarter, wins between 35% and 55%, and in the second half of a
// season a pace that stays within .35 in every case. It exits with 1 if one fails.
//
// Flags:
//   --table file.json  keep the table in this file: it is read if it was made from this core.js and built otherwise.
//                      tests/scratch/ is ignored by git, so tests/scratch/auto-table.json is a good place.
//   --seasons 300      how many seasons each case plays.
//   --aim 1.5          try another AUTO_AIM without editing shell.js.
//   --jobs 3           how many processor cores build the table.
//   --step .02         the table's pace step, in hundredths. A coarser one is quicker and rougher.
//
// What it leaves out: moto 2 lining up in moto 1's finishing order (every race here starts from the front row), the city's
// small edges from driving skill and tiredness, parts above the Stock limit, wear, and items. Rivals' times are their real
// finishing times, where the shell places a rival still racing when you finish by the pace it has held so far, which
// reads a win about 7% bigger. And the player is a thumb with an assumed spread, not a person: how often Dustin should
// win is his call, on his phone.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {cpus} from 'node:os';

const coreSrc=readFileSync(new URL('../src/game/core.js',import.meta.url),'utf8');
const shellSrc=readFileSync(new URL('../src/game/shell.js',import.meta.url),'utf8');
const A=new Function(coreSrc+';return {SITES,PARTS,garageMod,makeWorld,gridUp,simStep,playerDrive,flowStep,angDiff,clamp,MISS_HOLD};')();
const clamp=A.clamp;

// ---------- what the shell adds to a race, read from shell.js ----------
function fromShell(re,what){const m=shellSrc.match(re); if(!m) throw new Error('tools/auto.mjs cannot find '+what+' in src/game/shell.js'); return m[1];}
// the tour's courses, the purse by place, and how much later than its launch rating a rival leaves the line
const TOUR=JSON.parse(fromShell(/\bconst TOUR=(\[\[.*?\]\])/,'TOUR')).map(t=>A.SITES[t[0]].id);
const PURSE=JSON.parse(fromShell(/\bconst PURSE=(\[[^\]]*\])/,'PURSE'));
const RIV_REACT=+fromShell(/\bRIV_REACT=([\d.]+)/,'RIV_REACT');
// Auto's rule: autoAdjust with the constants it uses, lifted out of shell.js and given stand-ins for the saving it does.
// aim: another AUTO_AIM to try, or null for the one in shell.js. step(place, margin, pace) gives the change in pace.
function shellAuto(aim){
  const at=shellSrc.indexOf('function autoAdjust(');
  if(at<0) throw new Error('tools/auto.mjs cannot find autoAdjust in src/game/shell.js');
  let end=shellSrc.indexOf('{',at), depth=0;
  do{const c=shellSrc[end++]; if(c==='{') depth++; else if(c==='}') depth--;}while(depth>0&&end<shellSrc.length);
  let consts=(shellSrc.match(/^const AUTO_[A-Z_]+=.*$/gm)||[]).join('\n');
  if(aim!=null){
    if(!/\bAUTO_AIM=/.test(consts)) throw new Error('--aim needs an AUTO_AIM in src/game/shell.js');
    consts=consts.replace(/\bAUTO_AIM=[-\d.]+/,'AUTO_AIM='+aim);
  }
  return new Function('clamp',consts+'\nlet autoPace=.5; const store=()=>{}, PKEY=k=>k;\n'+shellSrc.slice(at,end)+
    '\nreturn {step(p,margin,pace){autoPace=pace; return autoAdjust(p,margin);},aim:typeof AUTO_AIM==="number"?AUTO_AIM:null};')(clamp);
}
// The rule before Dec 2026, kept to measure against: by place, in steps of up to .16, and no move for 2nd or 3rd.
const OLD=(p,m)=>p===1?(m>4?.16:m>1.5?.1:.05):p<=3?0:p<=5?-.06:p<=7?-.11:-.16;

// ---------- part 1: the table ----------
// The thumb: it aims at a point down the lane on a line that cuts to the inside of turns, as a rival with that line would,
// and holds a side whenever the aim is more than `dead` off the bow. react: seconds from the band to its launching tap.
const THUMB={line:.9,gain:2.6,dead:.3,react:.25};
const RIDER=9;                                                      // a new player rides as Dustin, on the first craft
const CFG={aids:true,rate:3.6,lock:1,help:.25};
// The two machines the player is tried on, and the field's: the Stock class builds every rival to level 1 (rivalMod).
const RIVALS=()=>A.garageMod(A.PARTS.map(()=>1),null,null);
const MACH=[
  {id:'bare',name:'bare ski',mod:()=>A.garageMod(A.PARTS.map(()=>0),[0,0,0],[100,100,100])},
  {id:'stock',name:'Stock-built ski',mod:RIVALS}];

// One race, run forward as every round of the tour is. Returns the thumb's time, the rivals' times, and what went wrong
// for anyone on the way.
function race(siteId,pace,pm,rm){
  const site=A.SITES.find(s=>s.id===siteId), W=A.makeWorld(site,false), pl=A.gridUp(W,RIDER,0,pace,pm,rm), N=W.N, path=W.path, dt=1/120;
  const inp={steer:0,dig:true,brk:0};
  // the start as the shell runs a race: three seconds on the line, the rivals react like people, the player goes on a tap
  for(const s of W.skis) if(!s.me) s.hold+=RIV_REACT;
  pl.hold=THUMB.react;
  for(let i=0;i<360;i++){W.env.t=i*dt; pl.steer=0; pl.thr=0; pl.brk=0; A.simStep(W,dt);}
  W.go=true;
  let miss=0, off=0, ln=0;
  while(W.t<400&&W.skis.some(s=>s.fin==null)){
    W.env.t=W.t+3;
    if(pl.fin==null){
      const look=4+Math.floor(pl.v/22), t=path[(pl.idx+look)%N], lm=Math.min(t.w,path[pl.idx].w,path[(pl.idx+look+8)%N].w)-62;
      const tc=path[(pl.idx+look+10)%N].c*THUMB.line;
      ln+=(tc*lm*.8-ln)*Math.min(1,dt*(tc?1.8:.7));
      const l=clamp(ln,-lm,lm), st=clamp(A.angDiff(Math.atan2(t.y+t.tx*l-pl.y,t.x-t.ty*l-pl.x),pl.h)*THUMB.gain,-1,1);
      inp.steer=Math.abs(st)>THUMB.dead?Math.sign(st):0;
      A.playerDrive(pl,W,dt,inp,CFG);
    }
    A.simStep(W,dt);
    if(!pl.ai){
      // as the shell's update does: flow, and the engine held back after a missed buoy
      const f=A.flowStep(pl,W);
      if(f===-2){miss++; pl.miss=A.MISS_HOLD;}
      if(pl.out>0&&pl.out<=dt*1.5) off++;
      // past the flag the rider cruises on round, as finish() has it, out of the way of rivals still racing
      if(pl.fin!=null){pl.ai=true; pl.skill=.8; pl.laneT=0;}
    }
  }
  const riv=W.skis.filter(s=>!s.me);
  return {pl:pl.fin??400,riv:riv.map(s=>s.fin??400),miss,off,resc:W.skis.reduce((a,s)=>a+s.resc,0),dnf:W.skis.filter(s=>s.fin==null).length};
}
// One course on one machine at every pace.
function rowFor(mach,siteId,paces){
  const pm=MACH.find(m=>m.id===mach).mod(), rm=RIVALS(), row={};
  for(const p of paces) row[p.toFixed(2)]=race(siteId,p,pm,rm);
  return row;
}
if(!isMainThread){
  parentPort.on('message',j=>parentPort.postMessage(Object.assign({row:rowFor(j.mach,j.site,workerData.paces)},j)));
}

function paceGrid(step){const g=[], h=Math.round(step*100); for(let p=30;p<=100;p+=h) g.push(p/100); if(g[g.length-1]<1) g.push(1); return g;}
// The table is only good for the core.js, thumb and start it was made with: this names them.
function tableKey(paces){return createHash('sha1').update(coreSrc).update(JSON.stringify([THUMB,RIDER,CFG,RIV_REACT,paces])).digest('hex').slice(0,16);}
async function buildTable(paces,jobs){
  const T={}, todo=[], t0=Date.now();
  for(const m of MACH){T[m.id]={}; for(const s of A.SITES) todo.push({mach:m.id,site:s.id});}
  const all=todo.length; let done=0;
  process.stderr.write(`building the table: ${all*paces.length} races on ${Math.min(jobs,all)} cores\n`);
  await Promise.all(Array.from({length:Math.min(jobs,all)},()=>new Promise((ok,fail)=>{
    const w=new Worker(fileURLToPath(import.meta.url),{workerData:{paces}});
    const next=()=>{const j=todo.shift(); if(j) w.postMessage(j); else{w.terminate(); ok();}};
    w.on('message',r=>{T[r.mach][r.site]=r.row; process.stderr.write(`  ${++done} of ${all}: ${r.mach} ${r.site} (${((Date.now()-t0)/1000).toFixed(0)} s)\n`); next();});
    w.on('error',fail); next();
  })));
  // in a fixed order whichever core finished first, so the same code always writes the same file
  const S={}; for(const m of MACH){S[m.id]={}; for(const s of A.SITES) S[m.id][s.id]=T[m.id][s.id];}
  return S;
}

// ---------- part 2: seasons ----------
function rng(s){return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
function gauss(r){return Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());}
// A race at any pace, read between the table's two nearest paces. Below the table's slowest pace it is the slowest row.
function look(T,grid,site,pace){
  const p=clamp(pace,grid[0],grid[grid.length-1]);
  let i=0; while(i<grid.length-2&&grid[i+1]<p) i++;
  const a=T[site][grid[i].toFixed(2)], b=T[site][grid[i+1].toFixed(2)], f=(p-grid[i])/(grid[i+1]-grid[i]);
  return {pl:a.pl+(b.pl-a.pl)*f,riv:a.riv.map((x,k)=>x+(b.riv[k]-x)*f)};
}
// A city season: before each weekend OPENS open races on any course, for the city's small purse, then the two motos.
// The city allows an open race a day and has four days between weekends; two is a guess at how many a player runs.
const OPENS=2, OPEN_PURSE=.3;
function season(r,sites){
  const s=[];
  for(const t of TOUR){for(let k=0;k<OPENS;k++) s.push({site:sites[Math.floor(r()*sites.length)],purse:OPEN_PURSE}); s.push({site:t,purse:1},{site:t,purse:1});}
  return s;
}
// The players tried: seconds added to the thumb's time, the sd of its time from race to race, and how often it makes a mistake.
const SKILL=[0,-3,4], SPREAD=[1.5,3], MISTAKE=.15;
// Plays `seasons` seasons under one rule. skill: seconds added to the thumb's time. spread: its sd from race to race.
// from: the pace the season starts at, which is .5 for a new life in the city.
function play(T,grid,rule,skill,spread,seasons,from=.5){
  const sites=Object.keys(T), o={n:0,wins:0,podium:0,close:0,bad:0,blow:0,prize:0,pace:0,lo:1,hi:0,low:0,bySite:{},late:[],settle:[]};
  for(let sd=1;sd<=seasons;sd++){
    const r=rng(sd*7919), seq=season(r,sites), ps=[]; let a=from;
    for(let i=0;i<seq.length;i++){
      const L=look(T,grid,seq[i].site,a);
      let t=L.pl+skill+spread*gauss(r); if(r()<MISTAKE) t+=2+6*r();
      const rv=L.riv.slice().sort((x,y)=>x-y), P=1+rv.filter(x=>x<t).length, m=rv[0]-t;   // m: won by, or minus the gap to the winner
      o.n++; if(P===1) o.wins++; if(P<=3) o.podium++; if(Math.abs(m)<2) o.close++; if(m<=-8) o.blow++;
      if(P>=6){o.bad++; o.bySite[seq[i].site]=(o.bySite[seq[i].site]||0)+1;}
      if(a<grid[0]-1e-9) o.low++;
      o.prize+=Math.round(PURSE[P-1]*(.3+.7*a)*seq[i].purse/10)*10; o.pace+=a; ps.push(a);
      a=clamp(a+rule(P,m,a),0,1);
      if(i>=seq.length/2){o.lo=Math.min(o.lo,a); o.hi=Math.max(o.hi,a);}
    }
    const h=ps.length>>1, lm=ps.slice(h).reduce((x,y)=>x+y,0)/(ps.length-h);
    o.late.push(lm); o.settle.push(ps.findIndex(x=>Math.abs(x-lm)<.05));
  }
  return o;
}
// The one pace that, held all season, wins as often as `o` did: what is left when Auto's wandering is taken away. The bad
// finishes it still has are the player's own mistakes and courses that suit the thumb less than the field (see cayman).
function held(T,grid,o,skill,spread,seasons){
  let lo=0, hi=1, f=null;
  for(let k=0;k<12;k++){const p=(lo+hi)/2; f=play(T,grid,()=>0,skill,spread,seasons,p); if(f.wins/f.n>o.wins/o.n) lo=p; else hi=p;}
  return f;
}
const pct=(a,b,d=0)=>(100*a/Math.max(1,b)).toFixed(d)+'%', med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1], p2=v=>v.toFixed(2).replace(/^0/,'');
function line(tag,o){
  return `  ${tag.padEnd(6)} wins ${pct(o.wins,o.n)} podium ${pct(o.podium,o.n)} | within 2 s ${pct(o.close,o.n)} | 6th or worse ${pct(o.bad,o.n,1)} (cayman ${pct(o.bySite.cayman||0,o.bad)}) | 8 s+ behind ${pct(o.blow,o.n,1)}`+
    ` | pace mean ${p2(o.pace/o.n)}, second half ${p2(o.lo)}-${p2(o.hi)} | prize $${Math.round(o.prize/o.n)} a race | settles in ${med(o.settle)} races${o.low?` | ${pct(o.low,o.n,1)} of races below the table`:''}`;
}
// The four checks on one case or on all of them together. Each is what it found and whether that passes.
function checks(a,b,range){
  const blow=b.blow/b.n/Math.max(1e-9,a.blow/a.n), bad=b.bad/b.n/Math.max(1e-9,a.bad/a.n), wins=b.wins/b.n;
  return [['8 s+ behind x'+blow.toFixed(2)+' (at most .50)',blow<=.5],['6th or worse x'+bad.toFixed(2)+' (at most .75)',bad<=.75],
    ['wins '+(100*wins).toFixed(0)+'% (35 to 55)',wins>=.35&&wins<=.55],['second-half pace within '+p2(range)+' (under .35)',range<.35]];
}

// How steeply the scale climbs: the first rival home, averaged over every course, at each tenth of pace, how many seconds
// quicker than a tenth below, and where the thumb finishes with no spread added.
function scale(T,grid,name){
  const sites=Object.keys(T), avg=a=>a.reduce((x,y)=>x+y,0)/a.length, at=p=>avg(sites.map(s=>Math.min(...look(T,grid,s,p).riv)));
  console.log(`the scale, ${name}: pace | first rival home | s quicker than .1 below | the thumb's place, wins, median gap to the winner | at cayman`);
  for(let p=.4;p<=1.0001;p+=.1){
    const P=sites.map(s=>{const L=look(T,grid,s,p); return 1+L.riv.filter(x=>x<L.pl).length;}), g=sites.map(s=>{const L=look(T,grid,s,p); return Math.min(...L.riv)-L.pl;});
    const c=look(T,grid,'cayman',p);
    console.log(`  ${p.toFixed(2)} | ${at(p).toFixed(1)} | ${(at(p-.1)-at(p)).toFixed(2)} | P${avg(P).toFixed(1)}, ${P.filter(x=>x===1).length} of ${sites.length}, ${med(g).toFixed(1)} s | P${1+c.riv.filter(x=>x<c.pl).length}`);
  }
  const lowS=(at(.5)-at(.78))/2.8, topS=(at(.78)-at(1))/2.2;
  console.log(`  from .50 to .78 the field gains ${lowS.toFixed(2)} s per .1 of pace; from .78 to 1.00, ${topS.toFixed(2)} s: ${(topS/lowS).toFixed(1)} times as steep`);
}

function args(list){
  const o={table:null,seasons:300,aim:null,jobs:Math.max(1,Math.min(3,cpus().length-1)),step:.02};
  for(let i=0;i<list.length;i++){
    let a=list[i], v=null;
    if(a.startsWith('--')&&a.includes('=')){v=a.slice(a.indexOf('=')+1); a=a.slice(0,a.indexOf('='));}
    const val=()=>{if(v!=null) return v; if(++i>=list.length) throw new Error(a+' needs a value'); return list[i];};
    if(a==='--table') o.table=val();
    else if(a==='--seasons'||a==='--aim'||a==='--jobs'||a==='--step'){const n=Number(val()); if(!Number.isFinite(n)) throw new Error(a+' takes a number'); o[a.slice(2)]=n;}
    else throw new Error('unknown flag '+a);
  }
  if(!(o.seasons>=1)||!(o.jobs>=1)||!(o.step>=.01&&o.step<=.1)) throw new Error('--seasons and --jobs are at least 1, and --step is from .01 to .1, in hundredths');
  return o;
}

if(isMainThread&&process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  let o;
  try{o=args(process.argv.slice(2));}catch(e){console.error(e.message); process.exit(2);}
  const grid=paceGrid(o.step), key=tableKey(grid);
  let T=null;
  if(o.table&&existsSync(o.table)){
    const f=JSON.parse(readFileSync(o.table,'utf8'));
    if(f.key===key) T=f.T; else process.stderr.write(o.table+' was made from another core.js or another set of paces: building it again\n');
  }
  if(!T){T=await buildTable(grid,o.jobs); if(o.table) writeFileSync(o.table,JSON.stringify({key,T}));}

  // the table's health: nobody should need a rescue or fail to finish, and the thumb should not be missing buoys
  for(const m of MACH){
    const rows=Object.values(T[m.id]).flatMap(r=>Object.values(r)), sum=k=>rows.reduce((a,r)=>a+r[k],0);
    console.log(`table, ${m.name}: ${rows.length} races | rescues ${sum('resc')} | DNF ${sum('dnf')} | the thumb missed ${sum('miss')} buoys and left the course ${sum('off')} times`);
  }
  for(const m of MACH) scale(T[m.id],grid,m.name);

  const now=shellAuto(o.aim), rule=(p,m,a)=>now.step(p,m,a);
  console.log(`\n${o.seasons} city seasons a case, ${TOUR.length*(OPENS+2)} races each. "before" is the rule before Dec 2026; "now" is autoAdjust in shell.js${now.aim!=null?', AUTO_AIM '+now.aim:''}.`);
  // the cases added together, one sum for each row
  const tot={a:null,b:null,h:null}, passed=[0,0,0,0]; let cases=0, widest=0;
  const add=(t,x)=>{
    if(!t) return Object.assign({},x,{bySite:Object.assign({},x.bySite)});
    for(const k of ['n','wins','podium','close','bad','blow','prize','pace']) t[k]+=x[k];
    for(const k in x.bySite) t.bySite[k]=(t.bySite[k]||0)+x.bySite[k];
    return t;
  };
  for(const m of MACH) for(const sk of SKILL) for(const sp of SPREAD){
    const a=play(T[m.id],grid,OLD,sk,sp,o.seasons), b=play(T[m.id],grid,rule,sk,sp,o.seasons), c=checks(a,b,b.hi-b.lo), h=held(T[m.id],grid,b,sk,sp,o.seasons);
    console.log(`${m.name}, thumb ${sk?(sk<0?-sk+' s quicker':sk+' s slower'):'as it is'}, spread ${sp} s`);
    console.log(line('before',a)); console.log(line('now',b));
    console.log(`  held   at pace ${p2(h.pace/h.n)} all season, for the same wins: 6th or worse ${pct(h.bad,h.n,1)} (cayman ${pct(h.bySite.cayman||0,h.bad)}) | 8 s+ behind ${pct(h.blow,h.n,1)}`);
    console.log('  '+c.map(x=>(x[1]?'ok ':'NO ')+x[0]).join(' | '));
    c.forEach((x,i)=>{if(x[1]) passed[i]++;}); cases++; widest=Math.max(widest,b.hi-b.lo);
    tot.a=add(tot.a,a); tot.b=add(tot.b,b); tot.h=add(tot.h,h);
  }
  console.log(`\nall ${cases} cases together`);
  for(const [tag,t] of [['before',tot.a],['now',tot.b]]){
    const sites=Object.keys(t.bySite).sort((x,y)=>t.bySite[y]-t.bySite[x]);
    console.log(`  ${tag.padEnd(6)} wins ${pct(t.wins,t.n)} podium ${pct(t.podium,t.n)} | within 2 s ${pct(t.close,t.n)} | 6th or worse ${pct(t.bad,t.n,1)} | 8 s+ behind ${pct(t.blow,t.n,1)} | pace mean ${p2(t.pace/t.n)} | prize $${Math.round(t.prize/t.n)} a race`);
    console.log(`         6th or worse by course: ${sites.map(s=>s+' '+pct(t.bySite[s],t.bad)).join(', ')}`);
  }
  console.log(`  held   each case at its one pace for the same wins: 6th or worse ${pct(tot.h.bad,tot.h.n,1)} | 8 s+ behind ${pct(tot.h.blow,tot.h.n,1)}`);
  console.log(`  prize money a race: ${(100*(tot.b.prize/tot.a.prize-1)).toFixed(1)}% against before`);
  // the widest second half of any case stands for the range, since the cases settle at different paces
  const c=checks(tot.a,tot.b,widest);
  c.forEach((x,i)=>console.log(`  ${x[1]?'ok':'NO'}  ${x[0]}${i<3?'':', the widest case'} | ${passed[i]} of ${cases} cases pass alone`));
  if(c.some(x=>!x[1])) process.exitCode=1;
}
