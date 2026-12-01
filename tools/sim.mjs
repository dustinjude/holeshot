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
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const core=readFileSync(new URL('../src/game/core.js',import.meta.url),'utf8');
export const A=new Function(core+';return {SITES,RACERS,CRAFTS,LEVELS,rivalSpec,waveH,makeWorld,gridUp,simStep,playerDrive,flowStep,planThr,angDiff,clamp,DS,MPH,VMAX};')();

// The flags, and the course name if one is given.
function args(list){
  const o={only:null,grids:null,contacts:false,line:null}, val=(i,k)=>{if(i>=list.length) throw new Error(k+' needs a value'); return list[i];};
  for(let i=0;i<list.length;i++){
    let a=list[i], v=null;
    if(a.startsWith('--')&&a.includes('=')){v=a.slice(a.indexOf('=')+1); a=a.slice(0,a.indexOf('='));}
    if(a==='--grids'){o.grids=(v??val(++i,a)).split(',').map(Number); if(o.grids.some(g=>!Number.isInteger(g)||g<0||g>=A.RACERS.length)) throw new Error('--grids takes racer numbers from 0 to '+(A.RACERS.length-1));}
    else if(a==='--line'){o.line=Number(v??val(++i,a)); if(!Number.isFinite(o.line)) throw new Error('--line takes a number, such as .9');}
    else if(a==='--contacts') o.contacts=true;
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
