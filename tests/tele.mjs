// Telemetry and reports (src/game/tele.js, docs/tour/tech.md 3.6), in Node with no browser: `npm run test:tele`.
// Loads core.js, courses.js and tele.js into one scope, the way tools/sim.mjs loads core.js, and:
//  - races full twelve-rider motos on three PRO_TOUR courses and checks the moto report field by field, the passes against
//    the order at each timing point (kept here, separately from tele.js), the holeshot, the points and the weekend report;
//  - checks that a race with tele.js watching comes out exactly as the same race without it;
//  - feeds made-up W.ev lists to the classification rules, and made-up results to the throw's verdict.
import {readFileSync} from 'node:fs';
const rd=f=>readFileSync(new URL('../src/game/'+f,import.meta.url),'utf8');
const G=new Function(rd('core.js')+';'+rd('courses.js')+';'+rd('tele.js')+
  ';return {SITES,RIDERS,RIDER_ID,RIDER_REAL,PRO_TOUR,PRO_PTS,HARD_LAND,FRONT,variant,makeWorld,gridUp,simStep,'+
  'teleBegin,teleStep,teleReport,teleWeekend,teleHud,teleIncidents,teleHard,teleThrow,teleBandText,TELE_HIT,TELE_GAP,tele:()=>TELE};')();

let fails=0, checks=0;
function ok(c,msg){checks++; if(!c){fails++; console.log('  FAIL '+msg);}}
function eq(a,b,msg){ok(JSON.stringify(a)===JSON.stringify(b),msg+': got '+JSON.stringify(a)+', wanted '+JSON.stringify(b));}
const keys=o=>Object.keys(o).sort().join(',');
const ME=9, FIELD=G.RIDERS.map((r,i)=>i), SUM=G.PRO_PTS.reduce((a,b)=>a+b,0);

// tech.md 3.6's shapes. me.mpass is the one field more than the spec lists (passes on marked rivals, res.mpass).
const MOTO='seq,kind,stop,m,site,cond,pace,nopts,grid,ord,rows,holeshot,t1,fast,leaders,changes,passes,inc,me,rivals,band,wk'.split(',').sort().join(',');
const ROW='ri,t,gap,laps,best,fin'.split(',').sort().join(','), PASS='t,lap,at,by,on'.split(',').sort().join(','), INC='t,k,ri,with,by,crash'.split(',').sort().join(',');
const MEK='grid,place,gained,ahead,behind,best,pb,top,clean,passed,passedBy,mpass,resc,crashResc,crash,retired,forfeit'.split(',').sort().join(',');
const RIV='place,dnf,ahead,contact,cleanPass,iStarted'.split(',').sort().join(','), BAND='inBand,lastRatio,lostLast,incLast,verdict'.split(',').sort().join(',');
const WEEK='seq,kind,stop,ord,p1,p2,wk,series,tie,standings,leader,gap,alive,final,champ,skipped,retired,forfeit,band,motos'.split(',').sort().join(',');

// One moto. order: the grid. tele: false races it without tele.js. Gives the world, the report and this file's own record
// of who reached each timing point in what order.
function moto(stop,m,order,pace,o){
  o=o||{};
  const c=G.PRO_TOUR[stop], site=G.variant(G.SITES.find(s=>s.id===c.site),c.cond[m]), W=G.makeWorld(site,c.rev); W.laps=c.laps;
  const pl=G.gridUp(W,ME,0,pace,undefined,undefined,order,{field:FIELD,grid12:true}); pl.ai=true; pl.skill=.9;
  const said=[];
  if(o.tele!==false) G.teleBegin(W,Object.assign({seq:o.seq,stop,m,pace,flash:(t,c)=>said.push({t:W.t,text:t})},o.begin));
  W.go=true;
  // this file's own timing: the same points, kept as a list of riders per point
  const N=W.N, pts=[0].concat(W.turns.map(t=>t.idx)).sort((a,b)=>a-b), M=pts.length, val=g=>Math.floor(g/M)*N+pts[g%M];
  let g0=pts.findIndex(i=>i>G.FRONT); if(g0<0) g0=M;
  const next=W.skis.map(()=>g0), seen=[], end=W.laps*M, dt=1/120;
  while(W.t<600&&W.skis.some(s=>s.fin==null)){
    W.env.t=W.t; G.simStep(W,dt);
    if(o.tele!==false) G.teleStep(W,dt);
    W.skis.forEach((s,i)=>{while(next[i]<=end&&s.lap*N+s.idx>=val(next[i])){(seen[next[i]-g0]||(seen[next[i]-g0]=[])).push(s.ri); next[i]++;}});
  }
  return {W,c,site,seen,M,g0,pts,said,T:o.tele!==false?G.tele():null};
}

// ---------- whole races ----------
const STOPS=[0,5,6];   // Doha Harbour, Győr Quarry Lake, Lake Toba
const grid0=[3,10,11,0,9,1,2,4,5,6,7,8];
let seq=0, weekRep=null;
for(const stop of STOPS){
  const reps=[], orders=[];
  let order=grid0;
  for(let m=0;m<2;m++){
    const pace=m?0:.5, band=m?{moto:2,behind:'nico',fee:10000}:{lo:3,hi:8,moto:1,fee:10000};
    const R=moto(stop,m,order,pace,{seq:++seq,begin:{band,pb:1e9}}), W=R.W, T=R.T, tag=R.c.site+' moto '+(m+1);
    ok(W.skis.every(s=>s.fin!=null),tag+': every rider finishes');
    const fo=W.skis.slice().sort((a,b)=>a.fin-b.fin).map(s=>s.ri);
    const rep=G.teleReport({wk:null});
    console.log(tag+': '+T.passes.length+' passes, '+rep.inc.length+' incidents, holeshot '+G.RIDERS[rep.holeshot].name+', player '+rep.me.grid+' to '+rep.me.place+', band '+rep.band.verdict+', flashes '+R.said.length);

    // shape, field by field
    eq(keys(rep),MOTO,tag+': moto report keys');
    eq([rep.seq,rep.kind,rep.stop,rep.m,rep.site,rep.pace,rep.nopts],[seq,'moto',stop,m,R.c.site,pace,false],tag+': header');
    ok(rep.cond===(R.site.cond||null),tag+': cond');
    eq(rep.grid,order,tag+': grid'); eq(rep.ord,fo,tag+': ord is the finishing order');
    ok(rep.rows.length===12&&rep.rows.every((r,i)=>keys(r)===ROW&&r.ri===fo[i]&&r.fin===true&&r.laps.length===R.c.laps&&Math.abs(r.best-Math.min(...r.laps))<1e-9),tag+': rows');
    ok(rep.rows.every((r,i)=>Math.abs(r.t-W.skis.find(s=>s.ri===r.ri).fin)<.001&&Math.abs(r.gap-(r.t-rep.rows[0].t))<.002&&(i===0||r.t>=rep.rows[i-1].t)),tag+': times and gaps');
    ok(rep.rows.every(r=>Math.abs(r.laps.reduce((a,b)=>a+b,0)-r.t)<.01),tag+': lap times add up to the race time');
    ok(FIELD.includes(rep.holeshot)&&rep.holeshot===R.seen[R.seen.findIndex((row,gi)=>(gi+R.g0)%R.M!==0)][0],tag+': the holeshot is the first rider into turn 1');
    ok(rep.t1.length===4&&new Set(rep.t1).size===4&&rep.t1[0]===rep.holeshot,tag+': t1');
    const fl=rep.rows.reduce((a,r)=>Math.min(a,r.best),1e9);
    ok(keys(rep.fast)==='lap,ri,t'&&Math.abs(rep.fast.t-fl)<1e-9&&rep.rows.find(r=>r.ri===rep.fast.ri).laps[rep.fast.lap-1]===rep.fast.t,tag+': fastest lap');
    eq(rep.leaders,Array.from({length:R.c.laps},(v,l)=>R.seen[(l+1)*R.M-R.g0][0]),tag+': leaders per lap');
    let ch=0; R.seen.forEach((row,i)=>{if(i&&row[0]!==R.seen[i-1][0]) ch++;});
    ok(rep.changes===ch,tag+': lead changes');
    ok(rep.passes.length<=60&&rep.passes.every(p=>keys(p)===PASS),tag+': passes shape');
    ok(rep.inc.length<=80&&rep.inc.every(e=>keys(e)===INC&&['hit','buoy','bank','land','off','rescue'].includes(e.k)),tag+': incidents shape');
    ok(rep.inc.every((e,i)=>!i||e.t>=rep.inc[i-1].t),tag+': incidents in time order');
    eq(keys(rep.me),MEK,tag+': me keys'); eq(keys(rep.rivals),'camille,nico',tag+': rivals');
    ok(keys(rep.rivals.camille)===RIV&&keys(rep.rivals.nico)===RIV,tag+': rival keys');
    eq(keys(rep.band),BAND,tag+': band keys');
    ok(['ok','obvious','outside','dx'].includes(rep.band.verdict),tag+': verdict');

    // passes against the order at each timing point: a rider ahead at one point and behind at the next has been passed
    const want=new Set(), got=new Set(), rank=(row,ri)=>{const i=row.indexOf(ri); return i<0?99:i;};
    R.seen.forEach((row,gi)=>{
      const prev=gi?R.seen[gi-1]:order;
      for(const a of row) for(const b of prev) if(a!==b&&rank(prev,b)<rank(prev,a)&&rank(row,a)<rank(row,b)) want.add(gi+':'+a+'>'+b);
    });
    // each pass's point, found again from its lap and place round the lap
    const kOf=at=>at===0?0:R.pts.indexOf(W.turns[at-1].idx);
    for(const p of T.passes){const k=kOf(p.at), g=(k===0?p.lap:p.lap-1)*R.M+k; got.add((g-R.g0)+':'+p.by+'>'+p.on);}
    ok(want.size===got.size&&[...want].every(k=>got.has(k)),tag+': passes agree with the order changes between timing points ('+got.size+' against '+want.size+')');
    ok(T.passes.length===got.size,tag+': no pass counted twice');
    for(const ri of FIELD){
      const by=T.passes.filter(p=>p.by===ri).length, on=T.passes.filter(p=>p.on===ri).length;
      ok(by-on===order.indexOf(ri)-fo.indexOf(ri),tag+': rider '+ri+' passes made less passes taken is places gained');
    }
    const mine=T.passes.filter(p=>p.by===ME||p.on===ME);
    ok(rep.passes.slice(0,Math.min(60,mine.length)).every(p=>p.by===ME||p.on===ME),tag+': the player\'s passes come first');
    eq(rep.me.passed.slice().sort(),[...new Set(T.passes.filter(p=>p.by===ME).map(p=>p.on))].sort(),tag+': me.passed');
    eq(rep.me.passedBy.slice().sort(),[...new Set(T.passes.filter(p=>p.on===ME).map(p=>p.by))].sort(),tag+': me.passedBy');
    ok(rep.me.mpass===T.passes.filter(p=>p.by===ME&&p.on>=10).length,tag+': me.mpass');

    // the player and the rivals
    const pm=fo.indexOf(ME)+1;
    eq([rep.me.grid,rep.me.place,rep.me.gained],[order.indexOf(ME)+1,pm,order.indexOf(ME)+1-pm],tag+': me grid, place, gained');
    ok(pm===1?rep.me.ahead===null:rep.me.ahead.ri===fo[pm-2]&&rep.me.ahead.gap>=0,tag+': me.ahead');
    ok(pm===12?rep.me.behind===null:rep.me.behind.ri===fo[pm]&&rep.me.behind.gap>=0,tag+': me.behind');
    ok(rep.me.pb===true&&rep.me.top>40&&rep.me.top<90&&rep.me.best===rep.rows[pm-1].best,tag+': me best, pb, top');
    ok(rep.me.resc===W.pl.resc&&rep.me.retired===false&&rep.me.forfeit===false&&typeof rep.me.clean==='boolean'&&typeof rep.me.crash==='boolean',tag+': me rescues and flags');
    ok(rep.me.clean===!rep.inc.some(e=>e.ri===ME||e.with===ME)||rep.inc.length===80,tag+': me.clean');
    for(const id of ['camille','nico']){
      const ri=G.RIDER_ID.indexOf(id), v=rep.rivals[id];
      ok(v.place===fo.indexOf(ri)+1&&v.dnf===false&&v.ahead===(v.place<pm),tag+': '+id+' place and ahead');
      ok(v.contact===rep.inc.some(e=>e.k==='hit'&&[e.ri,e.with].includes(ME)&&[e.ri,e.with].includes(ri))||rep.inc.length===80,tag+': '+id+' contact');
      ok(!v.iStarted||v.contact,tag+': '+id+' iStarted needs contact');
      ok(!v.cleanPass||rep.me.passed.includes(ri),tag+': '+id+' cleanPass needs a pass');
    }
    // the band
    const np=fo.indexOf(11)+1;
    ok(rep.band.inBand===(m?pm>np:pm>=3&&pm<=8),tag+': inBand');
    // flashes: marked rivals only, one every 3 s at most, and each one a pass between the player and that rival
    eq(R.said.map(f=>f.text),T.flashes.map(f=>f.text),tag+': flash() is called for every flash kept');
    ok(T.flashes.every((f,i)=>(!i||f.t-T.flashes[i-1].t>=G.TELE_GAP)&&f.ri>=10&&f.text===(f.k==='passed'?'Passed '+G.RIDERS[f.ri].name:G.RIDERS[f.ri].name+' passed you')&&
      T.passes.some(p=>p.t===f.t&&(f.k==='passed'?p.by===ME&&p.on===f.ri:p.on===ME&&p.by===f.ri))),tag+': flashes');
    // points: this moto's alone when shell.js gives none
    const pts=G.teleReport().wk;
    ok(pts.length===12&&pts.reduce((a,b)=>a+b,0)===SUM&&fo.every((ri,i)=>pts[ri]===G.PRO_PTS[i]),tag+': moto points add up to PRO_PTS');
    // the HUD's data
    const hud=G.teleHud();
    ok(keys(hud)==='band,flash,marks,place'&&hud.place===pm&&hud.marks.length===2&&hud.marks.every(k=>keys(k)==='gap,id,name,place,ri'&&typeof k.gap==='number'),tag+': teleHud');
    ok(hud.marks.every(k=>(k.gap>0)===(k.place<pm)),tag+': a rival ahead has a gap over zero');
    eq(hud.band.text,m?'Behind Nico':'Band 3–8',tag+': chip text');

    // a retirement: the player last, not finished, and a retirement inside a band with no crash is too obvious
    if(m===0){
      const r2=G.teleReport({out:ME,retired:true});
      ok(r2.me.place===12&&r2.me.retired===true&&r2.rows[11].ri===ME&&r2.rows[11].fin===false&&r2.wk[ME]===0&&r2.wk.reduce((a,b)=>a+b,0)===SUM-G.PRO_PTS[11],tag+': a retirement is last with no points');
    }
    // the same race without tele.js comes out the same to the last digit
    if(m===0){
      const P=moto(stop,m,order,pace,{tele:false});
      ok(P.W.ev===undefined,tag+': without tele.js there is no W.ev');
      eq(P.W.skis.map(s=>[s.ri,s.fin,s.x,s.y,s.v]),W.skis.map(s=>[s.ri,s.fin,s.x,s.y,s.v]),tag+': tele.js does not change the race');
    }
    reps.push(G.teleReport()); orders.push(fo); order=fo;
  }
  // the weekend
  const before=FIELD.map(i=>i*3), wr=G.teleWeekend({seq:++seq,stop,mo:orders,pts:before,me:ME,motos:reps.map(r=>r.seq),band:reps[1].band,hist:[]});
  weekRep=wr;
  eq(keys(wr),WEEK,'weekend '+stop+': keys');
  ok(wr.kind==='weekend'&&wr.stop===stop&&wr.motos.length===2&&wr.skipped===false&&wr.retired===false&&wr.forfeit===false,'weekend '+stop+': header');
  ok(wr.wk.reduce((a,b)=>a+b,0)===2*SUM&&FIELD.every(ri=>wr.wk[ri]===G.PRO_PTS[orders[0].indexOf(ri)]+G.PRO_PTS[orders[1].indexOf(ri)]),'weekend '+stop+': weekend points add up to PRO_PTS twice over');
  ok(wr.ord.length===12&&wr.ord.every((ri,i)=>!i||wr.wk[wr.ord[i-1]]>wr.wk[ri]||(wr.wk[wr.ord[i-1]]===wr.wk[ri]&&orders[1].indexOf(wr.ord[i-1])<orders[1].indexOf(ri))),'weekend '+stop+': overall, a tie to the better moto 2');
  ok(FIELD.every(ri=>wr.p1[ri]===orders[0].indexOf(ri)+1&&wr.p2[ri]===orders[1].indexOf(ri)+1),'weekend '+stop+': p1 and p2');
  ok(wr.series.reduce((a,b)=>a+b,0)===before.reduce((a,b)=>a+b,0)+SUM&&wr.ord.every((ri,i)=>wr.series[ri]===before[ri]+G.PRO_PTS[i]),'weekend '+stop+': the overall pays PRO_PTS to the series');
  ok(wr.standings.length===12&&wr.standings.every((s,i)=>s.pos===i+1&&s.pts===wr.series[s.ri]&&(!i||wr.standings[i-1].pts>=s.pts))&&wr.leader===wr.standings[0].ri,'weekend '+stop+': standings');
  ok(wr.gap===wr.series[wr.leader]-wr.series[ME]&&wr.final===(stop===8)&&wr.champ===null&&wr.alive===(25*(8-stop)>=wr.gap),'weekend '+stop+': gap, alive, final');
}

// ---------- the weekend report on made-up orders ----------
{
  const a=[0,1,2,3,4,5,6,7,8,9,10,11], b=[1,0,2,3,4,5,6,7,8,9,10,11];
  let w=G.teleWeekend({stop:8,mo:[a,b],me:1});
  eq(w.ord.slice(0,2),[1,0],'a weekend tie goes to the better last moto'); ok(w.tie===true,'tie is set when the player was level');
  ok(w.final&&w.champ===1&&w.alive===true&&w.gap===0,'the last stop names the champion');
  w=G.teleWeekend({stop:2,mo:[a],me:9});
  ok(w.p2===null&&w.wk[0]===25&&w.series[0]===25&&w.tie===false,'a one-moto weekend (Cayman): the moto is the overall');
  w=G.teleWeekend({stop:1,mo:[a,a],out:[null,9],me:9,retired:true});
  ok(w.wk[9]===G.PRO_PTS[9]&&w.retired===true,'a rider out of a moto scores nothing for it');
  // countback: 0 and 1 level on points; 1 has the win
  w=G.teleWeekend({stop:1,mo:[[2,0,1,3,4,5,6,7,8,9,10,11]],pts:[5,0,0,0,0,0,0,0,0,0,0,0],hist:[[1,3,0,2,4,5,6,7,8,9,10,11]],me:9});
  // before: rider 0 has 5; this weekend 0 is 2nd (+20 = 25), 2 wins (+25 = 25): level, and 2 has the win
  eq([w.series[0],w.series[2],w.standings[0].ri,w.standings[1].ri],[25,25,2,0],'standings go on countback, not roster order');
  w=G.teleWeekend({stop:3,mo:[a,b],crown:{pts:[1],ord:[0]},skipped:true,wk:new Array(12).fill(7)});
  ok(w.crown&&w.skipped===true&&w.wk[3]===7,'crown and shell.js\'s own numbers pass through');
}

// ---------- classifications, on made-up W.ev ----------
{
  const hit=(t,a,b,by,v)=>({t,k:'hit',a,b,by,v}), inc=(ev,o)=>G.teleIncidents(ev,o);
  // one pair touching three times inside the window is one hit, with the hardest closing speed and the first by
  let r=inc([hit(10,9,11,9,45),hit(10.6,11,9,11,80),hit(11.9,9,11,9,30),hit(14.2,9,11,11,50)]);
  eq(r.inc.map(e=>[e.t,e.ri,e.with,e.by,e.v]),[[10,9,11,9,80],[14.2,9,11,11,50]],'a pair counts once within the window');
  // another pair at the same moment is its own hit
  r=inc([hit(10,9,11,9,45),hit(10.1,9,10,10,45),hit(10.2,3,4,3,45)]);
  ok(r.inc.length===3,'different pairs are different hits');
  // rubs are filtered by closing speed, after the pair is merged
  r=inc([hit(5,9,11,9,25),hit(20,9,11,9,25),hit(20.5,9,11,9,G.TELE_HIT)]);
  eq(r.inc.map(e=>e.t),[20],'a touch under the threshold is a rub, and a pair is as hard as its hardest touch');
  // by and against: who ran into whom
  r=inc([hit(5,9,11,9,60),hit(30,10,9,10,60)]);
  ok(r.inc[0].by===9&&r.inc[1].by===10&&r.inc[1].ri===10&&r.inc[1].with===9,'by is kept for hits by and against the player');
  // a rescue within 2 s after a hit involving the ski is a crash rescue; the other ski's rescue too; a later one is not
  r=inc([hit(5,9,11,11,60),{t:6.5,k:'rescue',ri:9,why:'off'},{t:6.9,k:'rescue',ri:11,why:'stuck'},{t:40,k:'rescue',ri:9,why:'off'},{t:41,k:'rescue',ri:3,why:'wrong'}]);
  eq([r.resc[9],r.crashResc[9],r.crashResc[11],r.resc[3],r.crashResc[3]||0],[2,1,1,1,0],'a crash rescue follows a hit inside 2 s');
  eq(r.inc.map(e=>e.crash),[true,true,true,false,false],'the rescue and its cause carry crash');
  ok(G.teleHard(r.crashResc[9],false)===false&&G.teleHard(r.crashResc[9],true)===true,'one crash rescue is a hard crash only with a DNF or a retirement');
  // 2.1 s after is outside the window; a rub that leads to a rescue still makes it a crash, and stays in the list
  r=inc([hit(5,9,11,11,60),{t:7.1,k:'rescue',ri:9,why:'off'},hit(20,9,4,4,22),{t:21,k:'rescue',ri:9,why:'off'}]);
  eq([r.resc[9],r.crashResc[9]],[2,1],'the window is 2 s'); ok(r.inc.some(e=>e.k==='hit'&&e.t===20&&e.crash),'a soft touch that ends in a rescue is kept');
  // a hard landing (core.js only logs a landing over HARD_LAND) then a rescue: a crash; two in a moto: a hard crash
  r=inc([{t:8,k:'land',ri:9,v:G.HARD_LAND+5},{t:9.2,k:'rescue',ri:9,why:'off'},{t:50,k:'land',ri:9,v:G.HARD_LAND+1},{t:51.9,k:'rescue',ri:9,why:'stuck'},{t:70,k:'land',ri:4,v:60},{t:71,k:'rescue',ri:9,why:'off'}]);
  eq([r.resc[9],r.crashResc[9]],[3,2],'a rescue after the ski\'s own hard landing is a crash rescue; another ski\'s landing is not');
  ok(G.teleHard(r.crashResc[9],false)===true&&r.inc.filter(e=>e.k==='land').map(e=>e.crash).join()==='true,true,false','two crash rescues are a hard crash');
  // a plain spin, a wander off course or a missed buoy is not a crash
  r=inc([{t:3,k:'off',ri:9},{t:5,k:'rescue',ri:9,why:'off'},{t:9,k:'buoy',ri:9,v:90},{t:10,k:'rescue',ri:9,why:'wrong'},{t:12,k:'bank',ri:9,v:.5},{t:13,k:'rescue',ri:9,why:'stuck'}]);
  eq([r.resc[9],r.crashResc[9]||0,r.inc.length],[3,0,6],'rescues with no hit or hard landing are not crashes');
  ok(G.teleHard(0,true)===false,'a DNF with no crash rescue is not a hard crash');
  // what a ski does after its own flag is not logged
  r=inc([hit(100,9,11,9,60),{t:101,k:'buoy',ri:9,v:80},{t:101,k:'rescue',ri:9,why:'off'},hit(102,9,3,9,60)],{fin:{9:99,11:99.5}});
  eq(r.inc.map(e=>[e.k,e.with]),[['hit',3]],'after both flags nothing counts; a finished ski hitting one still racing does');
}

// ---------- the report's rival fields on a made-up race ----------
// A real grid stepped once, then W.ev and the passes written by hand.
{
  const R=G.PRO_TOUR[5], W=G.makeWorld(G.SITES.find(s=>s.id===R.site),false);
  G.gridUp(W,ME,0,.5,undefined,undefined,grid0,{field:FIELD,grid12:true});
  const T=G.teleBegin(W,{mark:['nico'],flash:false});
  W.t=100;
  T.passes.push({t:20,lap:1,at:2,by:ME,on:11,t0:15},{t:60,lap:2,at:1,by:ME,on:10,t0:55},{t:70,lap:2,at:3,by:10,on:ME,t0:66});
  W.ev.push({t:58,k:'hit',a:ME,b:10,by:ME,v:70},{t:80,k:'hit',a:11,b:ME,by:11,v:25});
  const rep=G.teleReport();
  eq(rep.rivals.nico,{place:rep.rivals.nico.place,dnf:false,ahead:rep.rivals.nico.ahead,contact:false,cleanPass:true,iStarted:false},'a pass with no hit near it is clean, and a rub is not contact');
  eq([rep.rivals.camille.contact,rep.rivals.camille.cleanPass,rep.rivals.camille.iStarted],[true,false,true],'a hit on the stretch the pass was made on: not clean, and the player started it');
  eq([rep.me.passed,rep.me.passedBy,rep.me.mpass,rep.me.clean],[[11,10],[10],1,false],'me.passed, passedBy, mpass (marked rivals only), clean');
  // the flash throttle and the marks, by hand: three passes on Nico inside 3 s flash once; Camille is not marked
  const T2=G.teleBegin(W,{mark:['nico']});
  const said=[]; T2.o.flash=t=>said.push(t);
  // drive the flash through real crossings: put the player behind Nico at one point and ahead at the next
  const N=W.N, me=W.skis[T2.slot[ME]], ni=W.skis[T2.slot[11]], ca=W.skis[T2.slot[10]];
  W.go=true;
  const at=g=>Math.floor(g/T2.M)*N+T2.pts[g%T2.M].idx, put=(s,v)=>{s.lap=Math.floor(v/N); s.idx=v%N;};
  for(const s of W.skis) put(s,0);
  let g=T2.g0;
  const stepAll=t=>{W.t=t; G.teleStep(W,1/120);};
  put(ni,at(g)); put(ca,at(g)); stepAll(1); put(me,at(g)); stepAll(1.5);                     // Nico and Camille lead the player at the first point
  put(me,at(g+1)); stepAll(2);                                                             // the player is first to the next: passes both
  put(ni,at(g+1)); put(ca,at(g+1)); stepAll(2.2);
  put(ni,at(g+2)); stepAll(3); put(me,at(g+2)); stepAll(3.2);                              // Nico back past inside 3 s: no second flash
  put(me,at(g+3)); stepAll(6); put(ni,at(g+3)); stepAll(6.2);                              // and the player past again after it: a flash
  put(ni,at(g+4)); stepAll(9.5); put(me,at(g+4)); stepAll(9.7);                            // Nico past, more than 3 s on
  eq(said,['Passed Nico','Passed Nico','Nico passed you'],'flashes: marked rivals only, one every 3 s at most');
  eq(T2.passes.filter(p=>(p.by===ME&&p.on>=10)||(p.on===ME&&p.by>=10)).map(p=>[p.by,p.on]),[[ME,10],[ME,11],[11,ME],[ME,11],[11,ME]],'the passes behind those flashes are all kept');
}

// ---------- the throw ----------
{
  const laps=[40,40,40.8], T=(b,f)=>G.teleThrow(b,Object.assign({m:1,place:6,places:{camille:3,nico:4},laps,lostLast:1,incLast:false},f));
  const b58={lo:5,hi:8,moto:2,fee:20000};
  eq(T(b58),{inBand:true,lastRatio:1.02,lostLast:1,incLast:false,verdict:'ok'},'clean: in the band, the last lap within 6%, two places or fewer lost');
  ok(T(b58,{laps:[40,40,42.3]}).verdict==='ok'&&T(b58,{laps:[40,40,42.5]}).verdict==='obvious','too obvious: the last lap more than 6% off');
  ok(T(b58,{laps:[40,40,46],incLast:true}).verdict==='obvious'&&T(b58,{laps:[40,40,46],incLast:true,rescLast:true}).verdict==='ok','a slow last lap is excused by a rescue on it, not by a buoy');
  ok(T(b58,{lostLast:2}).verdict==='ok'&&T(b58,{lostLast:3}).verdict==='obvious'&&T(b58,{lostLast:3,incLast:true}).verdict==='ok','too obvious: more than two places lost on the last lap with no logged incident');
  ok(T(b58,{retired:true}).verdict==='obvious'&&T(b58,{retired:true,crash:true}).verdict==='ok','retiring into the band with no crash is too obvious');
  eq([T(b58,{place:4}).verdict,T(b58,{place:9}).verdict,T(b58,{place:4}).inBand],['outside','outside',false],'outside the band');
  ok(T(b58,{place:1}).verdict==='dx'&&T({lo:1,hi:3,moto:2},{place:5}).verdict==='outside','the double-cross: winning a moto you were paid to lose');
  ok(T(b58,{m:0})===null&&G.teleThrow(null,{})===null&&T({lo:5,hi:8})!==null,'no band on another moto, or with none open');
  // relative: behind a rival
  const bn={moto:2,behind:'nico',fee:10000};
  eq([T(bn,{place:6}).verdict,T(bn,{place:2}).verdict,T(bn,{place:1}).verdict,T(bn,{place:6,lostLast:4}).verdict],['ok','outside','dx','obvious'],'a behind band: landed by finishing behind that rival, with the lap and places tests as usual');
  // on a rival's result: lo to hi is that rival's place
  const bv={lo:2,hi:12,moto:2,vs:'camille',fee:30000};
  eq([T(bv,{place:1}).verdict,T(bv,{place:1}).inBand,T(bv,{place:5,places:{camille:1,nico:4}}).verdict,T(bv,{place:1,laps:[40,40,44]}).verdict],['ok',true,'outside','obvious'],
    'a vs band: the rival\'s place decides it, and winning yourself is no double-cross');
  eq([G.teleBandText(b58),G.teleBandText(bn),G.teleBandText(bv),G.teleBandText({lo:5,hi:5})],['Band 5–8','Behind Nico','Camille 2–12','Band 5'],'chip text');
  // one-lap races (Cayman) cannot fail the lap test
  ok(T(b58,{laps:[150]}).lastRatio===1,'a one-lap race has no last-lap ratio');
}

console.log(fails?`\ntele: ${fails} of ${checks} checks FAILED`:`\ntele: all ${checks} checks passed`);
process.exit(fails?1:0);
