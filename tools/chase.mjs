// Runs from the law with no browser: the player's ski driven by the rival logic at a given skill, on every course a run can use,
// against 1 to 4 patrol skis at each level. Prints how each ends, to tune the chase. `node tools/chase.mjs [site]`.
// `--pro [site]` rides the story's runs instead (tech.md 3.7): what lawFor in src/tour/law.js sends at 1, 2 and 3 light
// bars (one patrol ski; two with a cut-off; two and the boat), with shakes, on a bare ski, on lagoon, river, havasu and
// daytona, both ways round, over a spread of riders and skill. `--list` prints every run. Each course ends with the
// sitting duck: a rider who brakes to a stop 1, 4 or 8 seconds in and stays there, in a chase and on a drop, at every bar
// count. It must never be made: nobody loses the patrol by standing still.
import {readFileSync} from 'node:fs';
const core=readFileSync(new URL('../src/game/core.js',import.meta.url),'utf8');
const A=new Function(core+';return {SITES,PARTS,garageMod,makeWorld,runGrid,chaseStep,simStep,runPro,runSite};')();
if(process.argv.includes('--pro')){pro(); process.exit(0);}
const only=process.argv[2];
for(const id of ['river','bayou','stormhead']){
  if(only&&id!==only) continue;
  const site=A.SITES.find(s=>s.id===id);
  console.log(id);
  for(const parts of [0,1,3]) for(const skill of [.85]){
    let row=`  my parts ${parts} skill ${skill} |`;
    for(const [n,level] of [[1,0],[2,1],[3,2],[4,3]]){
      const W=A.makeWorld(site,false); W.laps=1;
      const pl=A.runGrid(W,5,0,A.garageMod(A.PARTS.map(()=>parts),null,null),n,.3+.15*level,A.garageMod(A.PARTS.map(()=>level),null,null));
      pl.ai=true; pl.skill=skill; W.go=true;
      const dt=1/120; let peak=0, end='lap', nearT=0;
      while(W.t<300&&pl.fin==null){
        W.env.t=W.t; A.simStep(W,dt); A.chaseStep(W,dt); peak=Math.max(peak,W.run.bust); if(W.run.near) nearT+=dt;
        if(W.run.bust>=100){end='BUST'; break;}
      }
      row+=` ${n}xL${level}: ${end} ${W.t.toFixed(0)}s pk${peak.toFixed(0)} near${nearT.toFixed(0)}s h${W.run.hits} c${W.run.cargo} |`;
    }
    console.log(row);
  }
}

// The story's runs. One run: bars 1 to 3, shake on or off; returns how it ended.
// sit: the second the rider brakes and stays stopped (null: rides the lap). chase: a chase, which is also made by
// six seconds with nobody in sight, as run.js ends it.
function proRun(site,rev,pr,skill,bars,shake,cards,sit,chase){
  const law=bars>=3?{cops:2,boat:1,cutoff:true,pace:.55,level:2}:bars===2?{cops:2,boat:0,cutoff:true,pace:.45,level:1}:{cops:1,boat:0,cutoff:false,pace:.35,level:0};
  const W=A.makeWorld(A.runSite(site),rev); W.laps=1;
  const pl=A.runGrid(W,pr,0,A.garageMod(A.PARTS.map(()=>0),null,null),law.cops,law.pace,A.garageMod(A.PARTS.map(()=>law.level),null,null));
  A.runPro(W,Object.assign({shake,hold:cards?8*cards:0},law));
  pl.ai=true; pl.skill=skill; W.go=true;
  const dt=1/120, R=W.run; let peak=0, end='made';
  while(W.t<(sit!=null?120:300)&&pl.fin==null){
    if(sit!=null&&W.t>=sit){pl.ai=false; pl.thr=0; pl.brk=1; pl.steer=0;}
    W.env.t=W.t; A.simStep(W,dt); A.chaseStep(W,dt); peak=Math.max(peak,R.bust);
    if(R.bust>=100){end='pinched'; break;}
    if(R.cargo<=0){end='gone'; break;}
    if(chase&&R.clear>=6) break;
  }
  if(sit!=null&&end==='made'&&pl.fin==null&&!(chase&&R.clear>=6)) end='out';     // two minutes sat there and still not caught
  return {end,t:W.t,peak,hits:R.hits,cargo:R.cargo,shakes:R.shakes,seen:R.seen,why:R.clips.map(c=>c.why[0]+(c.boat?'B':'')).join('')};
}
function pro(){
  const only=process.argv.slice(2).find(a=>!a.startsWith('--')), list=process.argv.includes('--list');
  const pct=(a,f)=>a.length?(100*a.filter(f).length/a.length).toFixed(0).padStart(3)+'%':'  - ', ok=r=>r.end==='made', avg=(a,f)=>a.length?(a.reduce((x,r)=>x+f(r),0)/a.length):0;
  const all={}, duck={};
  for(const id of ['lagoon','river','havasu','daytona']){
    if(only&&id!==only) continue;
    const site=A.SITES.find(s=>s.id===id);
    console.log(id+(id==='lagoon'?' (night)':''));
    for(const bars of [1,2,3]) for(const shake of bars===3?[true,false]:[true]){
      const rs=[];
      for(const rev of [false,true]) for(const pr of [0,5,9]) for(const skill of [.75,.8,.85,.9,.95]){
        const r=proRun(site,rev,pr,skill,bars,shake,0); rs.push(r);
        if(list) console.log(`    ${rev?'rev':'fwd'} rider ${pr} skill ${skill}: ${r.end} ${r.t.toFixed(0)}s pk${r.peak.toFixed(0)} h${r.hits} c${r.cargo} shakes ${r.shakes}${r.why?' ('+r.why+')':''} seen ${r.seen.toFixed(0)}s`);
      }
      const k=bars+(shake?'':'x'); (all[k]=all[k]||[]).push(...rs);
      if(shake) for(const type of ['chase','drop']) for(const rev of [false,true]) for(const sit of [1,4,8]){
        const r=proRun(site,rev,9,.9,bars,true,0,sit,type==='chase'); (duck[type+bars]=duck[type+bars]||[]).push(r);
        if(list) console.log(`    sitting duck, ${type}, ${rev?'rev':'fwd'}, brakes at ${sit}s: ${r.end} ${r.t.toFixed(0)}s pk${r.peak.toFixed(0)}`);
      }
      console.log(`  ${bars} bar${bars>1?'s':' '}${shake?'          ':' no shakes'} | made ${pct(rs,ok)} | pinched ${pct(rs,r=>r.end==='pinched')} | peak ${avg(rs,r=>r.peak).toFixed(0).padStart(3)} | rams ${avg(rs,r=>r.hits).toFixed(1)} | load ${avg(rs,r=>r.cargo).toFixed(0).padStart(3)}% | shakes ${avg(rs,r=>r.shakes).toFixed(2)} | in the light ${avg(rs,r=>r.seen).toFixed(1)}s`);
    }
  }
  console.log('sitting duck, all courses (brakes after 1, 4, 8 s and stays stopped): expected made 0%');
  for(const type of ['chase','drop']) for(const bars of [1,2,3]){const rs=duck[type+bars]||[]; console.log(`  ${type.padEnd(5)} ${bars} bar${bars>1?'s':' '} | made ${pct(rs,ok)} | pinched ${pct(rs,r=>r.end==='pinched')} | still out at 2 min ${pct(rs,r=>r.end==='out')} | of ${rs.length} | caught after ${avg(rs.filter(r=>r.end==='pinched'),r=>r.t).toFixed(0)}s`);}
  console.log('all courses, bare ski');
  for(const k of ['1','2','3','3x']){const rs=all[k]; console.log(`  ${k[0]} bar${k[0]>1?'s':' '}${k[1]?' no shakes':'          '} | made ${pct(rs,ok)} of ${rs.length}`);}
  const t=all['3'];
  for(const [name,f] of [['0 shakes ',r=>r.shakes===0],['1 shake  ',r=>r.shakes===1],['2+ shakes',r=>r.shakes>=2]]){const rs=t.filter(f); console.log(`  3 bars, ${name}   | made ${pct(rs,ok)} of ${rs.length}`);}
}
