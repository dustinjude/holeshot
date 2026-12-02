// ---------- reports ----------
// Timing points, passes, incidents and the moto and weekend reports for the tour (docs/tour/tech.md 3.6).
// Nothing here changes a race: it only reads the world, apart from making W.ev (the list core.js pushes contacts to once
// it exists) and adding its own 'off' entries to it. It has no DOM in it, so tests/tele.mjs runs it in Node with core.js.
//
// shell.js calls teleBegin(W,o) after gridUp, teleStep(W,dt) after every simStep, and teleReport(x) at the flag.
// teleWeekend(x) builds the weekend report from the motos' orders. teleHud() is what draw.js shows while racing.
// teleIncidents and teleThrow hold the classification rules and work on plain data, so they can be tested alone.

// TELE_WIN: the 2 seconds of "a rescue after a hit", "a clean pass" and "one hit per pair". TELE_HIT: the closing speed
// under which a touch is a rub, not an incident (core.js logs every touch over 20). TELE_OFF: how long a ski is outside
// the lane before it is logged as off course. TELE_GAP: seconds between two "Passed Nico" flashes.
// TELE_LAP and TELE_LOST are the throw's two tests (GDD 6.5): the last lap within 6% of the laps before it, and no more
// than two places lost on the last lap without a logged incident.
const TELE_WIN=2, TELE_HIT=40, TELE_OFF=.5, TELE_GAP=3, TELE_LAP=1.06, TELE_LOST=2, TELE_PASSES=60, TELE_INC=80;
let TELE=null;

// A rider given as a number (ri) or an id ('nico'), as a number; -1 if it is neither.
function teleRi(v){return typeof v==='number'?v:RIDER_ID.indexOf(v);}
function teleR3(v){return Math.round(v*1000)/1000;}

// Start watching a race. Call it after gridUp, before the first step.
// o: {me (the player's ri, W.pl's if left out), mark (riders to flash passes for, by ri or id; the invented rivals if
// left out), band (the throw band, tech.md 2.8), grid (the grid order if it is not W.skis' order), pb (the best lap to
// beat), flash (false for no flashes, or a function to call instead of shell.js's flash),
// and seq, stop, m, cond, pace, nopts, which are copied into the report}.
function teleBegin(W,o){
  o=o||{};
  const N=W.N, me=o.me!=null?teleRi(o.me):W.pl?W.pl.ri:-1;
  // The timing points: the line (at 0) and every turn buoy (at its turn number, from 1), in course order.
  const pts=[{idx:0,at:0}].concat(W.turns.map((t,k)=>({idx:t.idx,at:k+1}))).sort((a,b)=>a.idx-b.idx), M=pts.length;
  // Points are numbered round the laps: g = lap*M + k. Everyone's first is the first one past the front row.
  let g0=pts.findIndex(p=>p.idx>FRONT); if(g0<0) g0=M;
  const grid=(o.grid||W.skis.map(s=>s.ri)).slice(), slot={};
  W.skis.forEach((s,i)=>{slot[s.ri]=i;});
  const mark=(o.mark||W.skis.map(s=>s.ri).filter(ri=>RIDER_REAL[ri]===0&&ri!==me)).map(teleRi).filter(ri=>ri>=0&&ri!==me);
  W.ev=[];
  TELE={W,o,me,N,M,pts,g0,end:W.laps*M,grid,slot,mark,
    // per ski: g the next point, rk its place at the last point (its grid place before the first), tm the time at each
    // point, laps its lap times, lp its place each time over the line, top its highest speed, off whether it is off now
    q:W.skis.map(s=>({ri:s.ri,g:g0,rk:Math.max(0,grid.indexOf(s.ri)),tm:[],laps:[],lapT:0,lp:[],top:0,off:false})),
    cross:[],passes:[],flashes:[],flashT:-9,rep:null};
  return TELE;
}

// How far round the race point g is, in path points.
function teleVal(T,g){return Math.floor(g/T.M)*T.N+T.pts[g%T.M].idx;}

// Once a step, after simStep. For each ski: has it reached its next timing point, is it off course, how fast is it going.
function teleStep(W,dt){
  const T=TELE;
  if(!T||T.W!==W||!W.go) return;
  const skis=W.skis, t=W.t;
  for(let i=0;i<skis.length;i++){
    const s=skis[i], q=T.q[i];
    if(!q) continue;
    if(q.g<=T.end){
      const pr=s.lap*T.N+s.idx;
      while(q.g<=T.end&&pr>=teleVal(T,q.g)) teleCross(T,i,t);
    }
    if(s.out>TELE_OFF){if(!q.off){q.off=true; if(s.fin==null) W.ev.push({t,k:'off',ri:s.ri});}}
    else if(!(s.out>0)) q.off=false;
    if(s.fin==null&&s.v>q.top) q.top=s.v;
  }
}

// Ski i reaches its next timing point. Every ski that was ahead of it at the point before and has not reached this one
// yet has been passed by it. That is the whole of pass detection: the order at one point against the order at the next.
function teleCross(T,i,t){
  const q=T.q[i], g=q.g, gi=g-T.g0, k=g%T.M, row=T.cross[gi]||(T.cross[gi]=[]);
  if(q.rk>0) for(let j=0;j<T.q.length;j++){
    const p=T.q[j];
    if(j===i||p.g!==g||p.rk>=q.rk) continue;
    // t0: when the passed rider left the point before, the earliest the pass can have begun (0 off the grid)
    const ps={t,lap:Math.max(1,Math.ceil(g/T.M)),at:T.pts[k].at,by:q.ri,on:p.ri,t0:p.tm.length?p.tm[p.tm.length-1]:0};
    if(T.passes.length<4000) T.passes.push(ps);
    telePassFlash(T,ps);
  }
  q.rk=row.length; row.push(q.ri); q.tm.push(t); q.g++;
  if(k===0){q.laps.push(t-q.lapT); q.lapT=t; q.lp.push(q.rk);}
}

// "Passed Nico" and "Nico passed you": for marked rivals only, and no more than one every TELE_GAP seconds.
// Each is kept in TELE.flashes as {t, k:'passed'|'passedBy', ri, text} and shown through shell.js's flash() when it is there.
function telePassFlash(T,ps){
  const mine=ps.by===T.me, ri=mine?ps.on:ps.by;
  if(!(mine||ps.on===T.me)||!T.mark.includes(ri)||ps.t-T.flashT<TELE_GAP||T.o.flash===false) return;
  const r=RIDERS[ri], name=(T.W.skis[T.slot[ri]]||r||{}).name||'', text=mine?'Passed '+name:name+' passed you';
  T.flashT=ps.t;
  T.flashes.push({t:ps.t,k:mine?'passed':'passedBy',ri,text});
  try{
    if(typeof T.o.flash==='function') T.o.flash(text,mine?'':'bad');
    else if(typeof flash==='function') flash(text,mine?'':'bad',1200);
  }catch(e){}
}

// The incidents of a race, from W.ev. Plain data in, plain data out.
// ev: core.js's entries in time order: {t,k:'hit',a,b,by,v}, {t,k:'buoy'|'bank'|'land',ri,v}, {t,k:'rescue',ri,why}, and
// this file's {t,k:'off',ri}. o: {fin: {ri: finishing time} (what a ski does after its own flag is not the race's),
// hit: the closing speed that makes a touch an incident, win: the window in seconds}.
// Gives {inc: [{t,k,ri,with,by,crash,v}], resc: {ri: rescues}, crashResc: {ri: crash rescues}}.
// - A pair of skis that touch again within the window is one hit, with the hardest closing speed; by is the ski that ran
//   into the other the first time. Hits softer than o.hit are then left out of inc.
// - A rescue is a crash rescue when a hit involving the ski (any touch core.js logged, rubs included), or a hard landing
//   by it, came in the window before it. The rescue and what caused it carry crash:true.
function teleIncidents(ev,o){
  o=o||{};
  const win=o.win!=null?o.win:TELE_WIN, hitV=o.hit!=null?o.hit:TELE_HIT, fin=o.fin||{};
  const racing=(ri,t)=>fin[ri]==null||t<=fin[ri];
  const all=[], last={}, resc={}, crashResc={};
  for(let n=0;n<ev.length;n++){
    const e=ev[n];
    if(e.k==='hit'){
      if(!racing(e.a,e.t)&&!racing(e.b,e.t)) continue;
      const key=Math.min(e.a,e.b)+':'+Math.max(e.a,e.b), p=last[key];
      if(p&&e.t-p.t<=win){if(e.v>p.v) p.v=e.v; continue;}
      all.push(last[key]={t:e.t,k:'hit',ri:e.a,with:e.b,by:e.by,crash:false,v:e.v});
    }else if(e.k==='rescue'){
      if(!racing(e.ri,e.t)) continue;
      const r={t:e.t,k:'rescue',ri:e.ri,with:null,by:null,crash:false,why:e.why};
      // look back through the window for a touch or a hard landing of this ski's
      for(let m=n-1;m>=0&&ev[m].t>=e.t-win;m--){
        const h=ev[m];
        if((h.k==='hit'&&(h.a===e.ri||h.b===e.ri))||(h.k==='land'&&h.ri===e.ri)) r.crash=true;
      }
      if(r.crash) for(let m=all.length-1;m>=0&&all[m].t>=e.t-2*win;m--){
        const h=all[m];
        if(h.t>=e.t-win&&h.t<=e.t&&((h.k==='hit'&&(h.ri===e.ri||h.with===e.ri))||(h.k==='land'&&h.ri===e.ri))) h.crash=true;
      }
      resc[e.ri]=(resc[e.ri]||0)+1;
      if(r.crash) crashResc[e.ri]=(crashResc[e.ri]||0)+1;
      all.push(r);
    }else if(e.k==='buoy'||e.k==='bank'||e.k==='land'||e.k==='off'){
      if(!racing(e.ri,e.t)) continue;
      all.push({t:e.t,k:e.k,ri:e.ri,with:null,by:null,crash:false,v:e.v});
    }
  }
  // a merged hit a rescue pointed at stays in, however soft: it is why the rescue is a crash
  return {inc:all.filter(e=>e.k!=='hit'||e.v>=hitV||e.crash),resc,crashResc};
}

// A hard crash: two or more crash rescues in a moto, or a DNF or a retirement after one (tech.md 3.6).
function teleHard(crashResc,out){return crashResc>=2||(crashResc>=1&&!!out);}

// The throw (GDD 6.5; tech.md 2.8 for the band's forms). Plain data in, plain data out.
// band: {lo,hi,moto} is the player's place; with vs:'camille' it is that rival's place; {moto, behind:'nico'} is landed
// by finishing behind that rival. f: {m (this moto, from 0), place, places: {id: place}, laps: the player's lap times,
// lostLast: places lost on the last lap, incLast: an incident of the player's on the last lap, rescLast: a rescue of the
// player's on the last lap, retired}.
// Gives null when there is no band on this moto, or {inBand, lastRatio, lostLast, incLast, verdict}:
// 'outside' the band; 'dx', the double-cross, outside it by winning the moto you were paid to lose; 'obvious', in the
// band but the last lap was more than 6% slower than the laps before it (a rescue on that lap excuses it: the time went
// somewhere everyone saw), or more than two places went on the last lap with no incident logged, or the player simply
// retired with no crash; otherwise 'ok'.
function teleThrow(band,f){
  if(!band) return null;
  if(band.moto!=null&&f.m!=null&&+band.moto!==f.m+1) return null;
  const places=f.places||{}, rv=band.behind||band.vs, rp=rv!=null?places[rv]:null, lo=band.lo!=null?band.lo:1, hi=band.hi!=null?band.hi:99;
  let inBand;
  if(band.behind!=null) inBand=rp!=null&&f.place>rp;
  else if(band.vs!=null) inBand=rp!=null&&rp>=lo&&rp<=hi;
  else inBand=f.place>=lo&&f.place<=hi;
  const laps=f.laps||[], n=laps.length;
  let lastRatio=1;
  if(n>=2){let a=0; for(let i=0;i<n-1;i++) a+=laps[i]; a/=n-1; if(a>0) lastRatio=teleR3(laps[n-1]/a);}
  const lostLast=Math.max(0,f.lostLast||0), incLast=!!f.incLast;
  // paid to lose means a band on your own result that leaves first place out
  const paidToLose=band.vs==null&&(band.behind!=null||lo>1);
  let verdict='ok';
  if(!inBand) verdict=paidToLose&&f.place===1?'dx':'outside';
  else if((lastRatio>TELE_LAP&&!f.rescLast)||(lostLast>TELE_LOST&&!incLast)||(f.retired&&!f.crash)) verdict='obvious';
  return {inBand,lastRatio,lostLast,incLast,verdict};
}

// The words on the throw chip: "Band 5–8", "Behind Nico", or the rival's name and places for a band on a rival.
function teleBandText(band){
  if(!band) return '';
  const nm=id=>{const r=RIDERS[teleRi(id)]; return r?r.name:String(id);}, span=band.lo===band.hi?''+band.lo:band.lo+'–'+band.hi;
  return band.behind!=null?'Behind '+nm(band.behind):band.vs!=null?nm(band.vs)+' '+span:'Band '+span;
}

// The field in the order it stands now: the finished by time, then the rest by how far round they are.
function teleNow(T){
  const N=T.N;
  return T.W.skis.slice().sort((a,b)=>a.fin!=null||b.fin!=null?(a.fin!=null?a.fin:1e9)-(b.fin!=null?b.fin:1e9):(b.lap*N+b.idx)-(a.lap*N+a.idx)).map(s=>s.ri);
}
// The seconds from rider a back to rider b at the last timing point both have reached: over zero, a was there first.
function teleGap(T,a,b){
  const qa=T.q[T.slot[a]], qb=T.q[T.slot[b]];
  if(!qa||!qb) return null;
  const c=Math.min(qa.tm.length,qb.tm.length)-1;
  return c<0?null:teleR3(qb.tm[c]-qa.tm[c]);
}

// For the HUD (draw.js): the newest pass flash while it is fresh, each marked rival's place and gap (over zero, the rival
// is ahead of the player by that many seconds), the throw chip and whether the player is in the band as things stand.
function teleHud(){
  const T=TELE;
  if(!T) return null;
  const W=T.W, ord=teleNow(T), place=ord.indexOf(T.me)+1, f=T.flashes[T.flashes.length-1];
  const marks=T.mark.filter(ri=>T.slot[ri]!=null).map(ri=>{
    const g=teleGap(T,ri,T.me);
    return {ri,id:RIDER_ID[ri],name:W.skis[T.slot[ri]].name,place:ord.indexOf(ri)+1,gap:g};
  });
  let band=null;
  const b=T.o.band;
  if(b&&(b.moto==null||T.o.m==null||+b.moto===T.o.m+1)){
    const places={}; ord.forEach((ri,i)=>{places[RIDER_ID[ri]]=i+1;});
    const v=teleThrow(b,{place,places,laps:[]});
    band={text:teleBandText(b),inBand:!!(v&&v.inBand)};
  }
  return {place,flash:f&&W.t-f.t<TELE_GAP?f:null,marks,band};
}

// The moto report (tech.md 3.6), built at the flag.
// x: {ord (the finishing order shell.js booked; worked out here if left out), rows ([{ri,t}], the board's times, for
// riders still on course), out (a rider, or riders, who did not finish: last, and no points), retired, forfeit,
// wk (weekend points so far, after this moto), seq, stop, m, cond, pace, nopts (these over teleBegin's)}.
function teleReport(x){
  const T=TELE;
  if(!T) return null;
  x=x||{};
  const W=T.W, o=T.o, N=T.N, M=T.M, me=T.me, skis=W.skis, pick=k=>x[k]!==undefined?x[k]:o[k]!==undefined?o[k]:null;
  const outs=x.out==null?[]:[].concat(x.out).map(teleRi), given={};
  for(const r of x.rows||[]) given[r.ri]=r.t;
  // A rider still on course is timed by the pace held so far, as shell.js's board does it.
  const ref=W.pl&&W.pl.fin!=null?W.pl.fin:W.t;
  const time=s=>{
    if(given[s.ri]!=null) return given[s.ri];
    if(s.fin!=null) return s.fin;
    const at=s.lap*N+s.idx, done=Math.max(1,(at-FRONT)*DS), left=Math.max(0,(W.laps*N-at)*DS);
    return ref+left/Math.max(90,done/Math.max(ref,1));
  };
  const tOf={}; for(const s of skis) tOf[s.ri]=time(s);
  const ord=x.ord?x.ord.slice():skis.map(s=>s.ri).sort((a,b)=>(outs.includes(a)?1:0)-(outs.includes(b)?1:0)||tOf[a]-tOf[b]);
  const win=tOf[ord[0]];
  const rows=ord.map(ri=>{
    const q=T.q[T.slot[ri]], s=skis[T.slot[ri]], laps=q?q.laps.map(teleR3):[];
    return {ri,t:teleR3(tOf[ri]),gap:teleR3(Math.max(0,tOf[ri]-win)),laps,best:laps.length?Math.min(...laps):null,fin:!!(s&&s.fin!=null)&&!outs.includes(ri)};
  });
  // turn 1 is the first timing point that is a buoy; the leaders are the first over the line each lap
  let h=T.cross.findIndex((row,gi)=>row&&(gi+T.g0)%M!==0); if(h<0) h=0;
  const first=T.cross[h]||[], leaders=[];
  for(let l=1;l<=W.laps;l++){const row=T.cross[l*M-T.g0]; if(row&&row.length) leaders.push(row[0]);}
  let changes=0, lead=null;
  for(const row of T.cross){if(!row||!row.length) continue; if(lead!=null&&row[0]!==lead) changes++; lead=row[0];}
  let fast=null;
  for(const q of T.q) q.laps.forEach((v,l)=>{if(!fast||v<fast.t) fast={ri:q.ri,t:teleR3(v),lap:l+1};});

  // incidents: what a ski did after its own flag is left out
  const fin={}; for(const s of skis) if(s.fin!=null) fin[s.ri]=s.fin;
  const I=teleIncidents(W.ev||[],{fin}), mine=e=>e.ri===me||e.with===me, theirs=e=>T.mark.includes(e.ri)||T.mark.includes(e.with);
  const keep=tele1st(I.inc,TELE_INC,mine,theirs).sort((a,b)=>a.t-b.t);
  const inc=keep.map(e=>({t:teleR3(e.t),k:e.k,ri:e.ri,with:e.with,by:e.by,crash:e.crash}));
  // passes: the player's first, then the marked rivals', then the rest, each in time order
  const pmine=p=>p.by===me||p.on===me, ptheirs=p=>T.mark.includes(p.by)||T.mark.includes(p.on);
  const passes=tele1st(T.passes,TELE_PASSES,pmine,ptheirs).map(p=>({t:teleR3(p.t),lap:p.lap,at:p.at,by:p.by,on:p.on}));

  // the player
  const mq=T.q[T.slot[me]], place=ord.indexOf(me)+1, grid=T.grid.indexOf(me)+1, retired=!!x.retired, forfeit=!!x.forfeit;
  const near=d=>{const ri=ord[place-1+d]; return place>0&&ri!=null?{ri,gap:teleR3(Math.abs(tOf[ri]-tOf[me]))}:null;};
  const uniq=a=>a.filter((v,i)=>a.indexOf(v)===i);
  const myPass=T.passes.filter(p=>p.by===me), myInc=I.inc.filter(mine), cr=I.crashResc[me]||0, mlaps=mq?mq.laps:[], best=mlaps.length?teleR3(Math.min(...mlaps)):null;
  const meOut=retired||outs.includes(me);
  const hitWith=ri=>I.inc.filter(e=>e.k==='hit'&&((e.ri===me&&e.with===ri)||(e.ri===ri&&e.with===me)));
  const rep={seq:pick('seq'),kind:'moto',stop:pick('stop'),m:pick('m'),site:W.site.id,cond:x.cond!==undefined?x.cond:o.cond!==undefined?o.cond:W.site.cond||null,
    pace:pick('pace'),nopts:!!pick('nopts'),grid:T.grid.slice(),ord,rows,
    holeshot:first.length?first[0]:null,t1:first.slice(0,4),fast,leaders,changes,passes,inc,
    me:mq?{grid,place,gained:grid-place,ahead:near(-1),behind:near(1),best,pb:best!=null&&o.pb>0&&best<o.pb,top:Math.round(mq.top*MPH),
      clean:myInc.length===0,passed:uniq(myPass.map(p=>p.on)),passedBy:uniq(T.passes.filter(p=>p.on===me).map(p=>p.by)),
      // mpass: passes made on marked rivals, for the story's fame (res.mpass); not in tech.md 3.6's list
      mpass:myPass.filter(p=>T.mark.includes(p.on)).length,
      resc:I.resc[me]||0,crashResc:cr,crash:teleHard(cr,meOut||(skis[T.slot[me]].fin==null&&x.dnf===true)),retired,forfeit}:null,
    rivals:{},band:null,wk:null};
  // the invented rivals in the field, and any other marked rider
  const places={}; ord.forEach((ri,i)=>{places[RIDER_ID[ri]!=null?RIDER_ID[ri]:ri]=i+1;});
  for(const ri of uniq(skis.map(s=>s.ri).filter(r=>RIDER_REAL[r]===0&&r!==me).concat(T.mark))){
    if(T.slot[ri]==null) continue;
    const hits=hitWith(ri), ps=myPass.filter(p=>p.on===ri);
    // a pass is clean when the pair did not touch from 2 s before the stretch it was made on to 2 s after it
    const dirty=p=>hits.some(e=>e.t>=p.t0-TELE_WIN&&e.t<=p.t+TELE_WIN);
    rep.rivals[RIDER_ID[ri]!=null?RIDER_ID[ri]:ri]={place:ord.indexOf(ri)+1,dnf:outs.includes(ri),ahead:ord.indexOf(ri)<ord.indexOf(me),
      contact:hits.length>0,cleanPass:ps.length>0&&!ps.some(dirty),iStarted:hits.some(e=>e.by===me)};
  }
  // the throw: the last lap begins the last time over the line before the flag (halfway round, in a one-lap race)
  if(o.band&&mq){
    const L=mq.laps.length, t0=L>=2?mq.tm[mq.tm.length-1]-mq.laps[L-1]:mq.tm.length?mq.tm[mq.tm.length>>1]:0;
    const p0=L>=2?mq.lp[L-2]+1:place, last=myInc.filter(e=>e.t>=t0);
    rep.band=teleThrow(o.band,{m:rep.m,place,places,laps:mlaps,lostLast:place-p0,incLast:last.length>0,rescLast:last.some(e=>e.k==='rescue'),retired,crash:rep.me.crash});
  }
  // weekend points so far: shell.js's own count if it gave one, or this moto's alone
  rep.wk=x.wk?x.wk.slice():telePts([ord],[outs],rep.nopts);
  T.rep=rep;
  return rep;
}

// Up to n of list: those a() picks first, then those b() picks, then the rest, each group in the order it came.
function tele1st(list,n,a,b){
  const A=[], B=[], C=[];
  for(const e of list) (a(e)?A:b(e)?B:C).push(e);
  return A.concat(B,C).slice(0,n);
}
// Moto points by rider for a list of finishing orders. outs[m]: who scores nothing in moto m.
function telePts(mo,outs,nopts){
  const wk=RIDERS.map(()=>0);
  if(!nopts) mo.forEach((ord,m)=>{const out=outs&&outs[m]!=null?[].concat(outs[m]).map(teleRi):[]; ord.forEach((ri,i)=>{if(!out.includes(ri)) wk[ri]+=PRO_PTS[i]||0;});});
  return wk;
}

// The weekend report (tech.md 3.6), from the stop's motos.
// x: {mo: the finishing orders of the motos that count, out: per moto who scored nothing (a rider, a list, or null),
// pts: series points before this weekend, hist: the overall orders of the weekends before it (for countback),
// me, stop, total (stops in the season, PRO_TOUR's if left out), seq, motos: the moto reports' seq numbers,
// crown, skipped, retired, forfeit, band (the weekend's throw verdict, from the moto report that had one)}.
// Any of the report's own fields given in x (wk, ord, series, standings and the rest) is used as given: shell.js books
// the season and its numbers win.
// The overall is the motos' points added up, a tie going to the better last moto, and it pays PRO_PTS to the series.
// The standings go on countback (more wins, then more seconds, and so on, then the better latest weekend).
function teleWeekend(x){
  x=x||{};
  const mo=x.mo||[], n=RIDERS.length, me=x.me!=null?teleRi(x.me):TELE?TELE.me:9, lastM=mo[mo.length-1]||[];
  const field=[]; for(const ord of mo) for(const ri of ord) if(!field.includes(ri)) field.push(ri);
  const wk=x.wk?x.wk.slice():telePts(mo,x.out,false);
  const pl=ord=>{const p=new Array(n).fill(0); (ord||[]).forEach((ri,i)=>{p[ri]=i+1;}); return p;};
  const p1=pl(mo[0]), p2=mo.length>1?pl(lastM):null, pL=pl(lastM);
  const ord=x.ord?x.ord.slice():field.slice().sort((a,b)=>wk[b]-wk[a]||pL[a]-pL[b]);
  const before=x.pts||new Array(n).fill(0), series=x.series?x.series.slice():before.map((v,ri)=>v+(ord.indexOf(ri)>=0?PRO_PTS[ord.indexOf(ri)]||0:0));
  // countback: how many firsts, seconds and so on each rider has over the season's weekends, this one included
  const hist=(x.hist||[]).concat([ord]), cnt=RIDERS.map(()=>new Array(n).fill(0)), latest=new Array(n).fill(n+1);
  for(const w of hist) w.forEach((ri,i)=>{cnt[ri][i]++;});
  ord.forEach((ri,i)=>{latest[ri]=i;});
  const all=[]; for(let ri=0;ri<n;ri++) if(series[ri]>0||field.includes(ri)||hist.some(w=>w.includes(ri))) all.push(ri);
  all.sort((a,b)=>{
    if(series[b]!==series[a]) return series[b]-series[a];
    for(let i=0;i<n;i++) if(cnt[a][i]!==cnt[b][i]) return cnt[b][i]-cnt[a][i];
    return latest[a]-latest[b]||a-b;
  });
  const top=all.length?series[all[0]]:0;
  const standings=x.standings||all.map((ri,i)=>({pos:i+1,ri,id:RIDER_ID[ri],pts:series[ri],wins:cnt[ri][0],pods:cnt[ri][0]+cnt[ri][1]+cnt[ri][2],last:latest[ri]<=n?latest[ri]+1:null,gap:top-series[ri]}));
  const total=x.total!=null?x.total:typeof PRO_TOUR!=='undefined'?PRO_TOUR.length:9, stop=x.stop!=null?x.stop:null, left=Math.max(0,total-1-(stop||0));
  const leader=x.leader!==undefined?x.leader:all.length?all[0]:null, gap=x.gap!==undefined?x.gap:top-(series[me]||0), final=x.final!==undefined?!!x.final:left===0;
  const rep={seq:x.seq!=null?x.seq:null,kind:'weekend',stop,ord,p1,p2,wk,series,
    // tie: the player's weekend total was level with another rider's, so the last moto decided between them
    tie:x.tie!==undefined?!!x.tie:field.some(ri=>ri!==me&&field.includes(me)&&wk[ri]===wk[me]),
    standings,leader,gap,alive:x.alive!==undefined?!!x.alive:PRO_PTS[0]*left>=gap,final,champ:x.champ!==undefined?x.champ:final?leader:null,
    skipped:!!x.skipped,retired:!!x.retired,forfeit:!!x.forfeit,band:x.band||null,motos:(x.motos||[]).slice()};
  if(x.crown) rep.crown=x.crown;
  return rep;
}
