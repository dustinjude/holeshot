// ---------- the bridge to the story ----------
// The game is Holeshot: Plate One, a story (src/tour) laid over this page. It is a script of its own and reaches the racing
// only through window.HS, below (docs/tour/tech.md 3.5). While the story is on screen window.CITYON is true and nothing here
// runs or draws. The story has the pro season (the save pro.ptour1, in shell.js), its own racer (ME) and one wallet; free
// play keeps its garage, its tour and every one of its saved keys, and nothing in a pro session writes them.
// The three callbacks of one HS.open, and what each may do (tech.md 3.5):
//   done(result): data, at the flag, once. The result plate is still on screen and the player has not left it, so the
//     story books the result and must not take the screen back here (no HS.city(true), nothing shown).
//   moto(report): data. The report of a moto as it is booked; with a whole weekend in one open that is moto 1's, and
//     the weekend's result follows through done when the last moto closes it.
//   exit(): the screen is the story's. The player left the plate or the pits, or retired; the racing is quiet.
// All three are forgotten at exit, so nothing later (HS.forfeit, HS.skip, another open) can call a stale one.
// HX holds what the story asked for. Its first line lasts the session (HS.city); the rest is set afresh by every HS.open.
const HX={on:false,pro:false,prefix:'pro.',me:9,back:'Back to the tour',split:true,capMode:'sum',wget:()=>0,wset:()=>{},
  kind:'',disc:1,svc:1,purse:1,top:1,turn:1,launch:1,edge:null,shop:false,done:null,exit:null,moto:null,won:0,run:null,
  form:null,fear:null,aggr:null,mark:null,band:null,cond:null,night:false,strip:'',grid:null,guest:null,opp:-1,nopts:false,livery:null,seqAt:0,
  site:null,rev:false,laps:0,bet:0,level:0,one:true,look:null};
// Everything one HS.open sets, back to nothing. The purse is the story's in pro (S3), so the racing pays none.
function hxReset(){
  Object.assign(HX,{kind:'',disc:1,svc:1,purse:HX.on?0:1,top:1,turn:1,launch:1,edge:null,shop:false,done:null,exit:null,moto:null,won:0,run:null,
    form:null,fear:null,aggr:null,mark:null,band:null,cond:null,night:false,strip:'',grid:null,guest:null,opp:-1,nopts:false,livery:null,seqAt:0,
    site:null,rev:false,laps:0,bet:0,level:0,one:HX.split,look:null});
}
// Saved keys in a pro session carry the session's prefix; free play's carry none.
const PKEY=k=>HX.on?HX.prefix+k:k;
const pcost=(p,l)=>Math.round(p.cost[l]*HX.disc/10)*10;
// The one cap (tech.md 0.2): every story effect on the player's ski is held to 0.02 in total across top, turn and launch,
// all three scaled down together past it. rules.capMode 'axis' caps each on its own instead. A rival's form goes through
// the same cap in gridUp, with its fear counted inside.
function clampEdge(e){return capForm(e,HX.capMode);}
// A rider named by ri or by id ('nico'): the ri, or -1.
function riOf(v){const i=typeof v==='number'?v:RIDER_ID.indexOf(String(v)); return i>=0&&i<RIDERS.length&&i===Math.floor(i)?i:-1;}
// The other ski on the drag strip or in a duel when it is a guest (a town hero, built from people.json): what shows of it.
function dragRival(){return HX.guest||(HX.opp>=0?RIDERS[HX.opp]:{name:'Rival',full:'Rival',num:0,hull:'#b3261e',trim:'#fcfdfb'});}
let free=null;      // what free play had loaded, kept while the story has the page

// The story takes the page. o: {pro, prefix, me, back, split, capMode}.
function cityOn(o){
  if(HX.on){
    // The story is back on screen while a result or the pits is still up: the racing lets go without a second report,
    // and this open's callbacks are forgotten.
    if(!window.CITYON){HX.done=HX.moto=HX.exit=null; hsQuiet();}
    return;
  }
  o=o||{};
  free={gar,r:sel.r,c:sel.c,paint:sel.paint,riv,autoPace,gmode,ladder,opt:Object.assign({},opt),qual:QUAL};
  Object.assign(HX,{on:true,pro:true,prefix:typeof o.prefix==='string'&&/^[a-z][a-z0-9]*\.$/.test(o.prefix)?o.prefix:'pro.',
    me:o.me>=0&&o.me<RACERS.length?o.me|0:9,back:o.back?String(o.back).slice(0,40):'Back to the tour',split:o.split!==false,capMode:o.capMode==='axis'?'axis':'sum'});
  hxReset();
  loadMe(); loadPro();
  gar=proGarage(); sel.r=HX.me; sel.c=pro.c; sel.paint=-1;
  // the pro field finds its own level, kept apart from free play's
  riv='auto'; {const a=parseFloat(load(PKEY('o8.pace'))); autoPace=a>=0&&a<=1?a:.5;}
  // steering and aids chosen in the pits are the tour's own; until one is, free play's stand
  for(const q of OPTS){const v=load(PKEY('o8.'+q[0])); if(q[0]!=='sound'&&q[2].some(c=>c[0]===v)) opt[q[0]]=v;}
  // the picture level the governor kept for the tour today, never sharper than free play's now
  {const q=qLoad(); if(q<QUAL) QUAL=q;}
  gmode='pro';
  mode='idle'; paused=false; resAt=0; el.start.hidden=true; el.result.hidden=true; el.pause.hidden=true; setLive(false);
  audioFrame(); audioSleep();
  document.body.classList.add('city'); document.body.classList.remove('drag'); el.toSetup.textContent='Retire: counts as a DNF'; el.toCity.textContent=HX.back;
  window.CITYON=true;
}
// Free play takes the page back, exactly as it was left.
function cityOff(){
  if(!HX.on) return;
  // nothing of the season is written here: every booking saved itself
  HX.on=false; HX.pro=false; hxReset();
  gar=free.gar; sel.r=free.r; sel.c=free.c; sel.paint=free.paint; riv=free.riv; autoPace=free.autoPace; gmode=free.gmode; ladder=free.ladder;
  Object.assign(opt,free.opt); QUAL=free.qual; free=null; pro=null;
  cer=null; cele=null; conf=[]; el.cer.hidden=true; document.body.classList.remove('cering','hubing');
  proPlate(false);
  document.body.classList.remove('city'); document.body.classList.toggle('drag',gmode==='drag'); el.toSetup.textContent='Back to setup'; el.toCity.textContent='Back to the tour'; el.go.hidden=false;
  mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=false; setLive(false); hudLabels();
  window.CITYON=false; stage(); refreshSetup(); resize();
}
// A livery for one open: colours as #rrggbb, a number, or blank plates. Anything else is dropped.
function liveryOf(v){
  if(!v||typeof v!=='object') return null;
  const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)?x.toLowerCase():null, n=Math.round(+v.num);
  const L={hull:hex(v.hull),trim:hex(v.trim),slash:hex(v.slash),plate:hex(v.plate),num:n>=0&&n<=199&&v.num!=null&&v.num!==''?n:null,blank:!!v.blank};
  return L.hull||L.trim||L.slash||L.plate||L.num!=null||L.blank?L:null;
}
// A guest ski: a name, a number, colours and ratings, each held to what the roster's own run to.
function guestOf(v){
  if(!v||typeof v!=='object') return null;
  const hex=(x,d)=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)?x.toLowerCase():d, txt=(x,n,d)=>String(x==null?'':x).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n)||d;
  const rate=(x,d)=>x>0?clamp(+x,.9,1.16):d, full=txt(v.full||v.name,32,'Rival'), n=Math.round(+v.num);
  return {name:txt(v.name,14,full.split(' ')[0]),full,num:n>=0&&n<=999?n:0,hull:hex(v.hull,'#b3261e'),trim:hex(v.trim,'#fcfdfb'),
    launch:rate(v.launch,1.03),corner:rate(v.corner,1.03),chopR:rate(v.chopR,1.03),craft:v.craft>=0&&v.craft<CRAFTS.length?v.craft|0:null,team:v.team?txt(v.team,24,''):''};
}
// The story opens the racing: c.mode is 'tour' (the next moto of this stop), 'quali', 'practice', 'duel', 'drag' or 'run'
// (tech.md 3.4). Every other key is optional (tech.md 3.5) and lasts for this open only. A run goes straight to the line;
// the others come up in the pits. False when there is nothing to open.
function hsOpen(c){
  if(!HX.on||!c||['tour','quali','practice','duel','drag','run'].indexOf(c.mode)<0) return false;
  if((c.mode==='tour'||c.mode==='quali')&&proDone()) return false;
  if(window.CITYON===false&&(mode==='race'||mode==='count')) return false;     // one thing at a time
  hxReset();
  const fn=f=>typeof f==='function'?f:null, e=clampEdge(c.edge), run=c.mode==='run';
  // a course or a rider the racing does not know is said out loud: the run falls back to the first course, the grid slot is dropped
  if(run&&c.run&&c.run.site!=null&&!SITES.some(s=>s.id===c.run.site)) console.warn('HS.open: no course "'+c.run.site+'" for a run; riding '+SITES[0].id);
  if(c.site!=null&&!SITES.some(s=>s.id===c.site)) console.warn('HS.open: no course "'+c.site+'"');
  if(Array.isArray(c.grid)) for(const v of c.grid) if(riOf(v)<0) console.warn('HS.open: no rider "'+v+'" in grid');
  const opp=c.guest!=null?c.guest:c.rival, oi=opp!=null&&typeof opp!=='object'?riOf(opp):-1;
  Object.assign(HX,{kind:c.mode,done:fn(c.done),exit:fn(c.exit),moto:fn(c.moto),edge:e,top:1+e.top,turn:1+e.turn,launch:1+e.launch,
    form:c.form&&typeof c.form==='object'?c.form:null,fear:c.fear&&typeof c.fear==='object'?c.fear:null,aggr:c.aggr&&typeof c.aggr==='object'?c.aggr:null,
    mark:Array.isArray(c.mark)?c.mark.map(riOf).filter(i=>i>=0&&i!==HX.me):null,band:c.band&&typeof c.band==='object'?c.band:null,
    cond:c.cond||null,night:!!(c.night||run&&c.run&&c.run.night),strip:c.strip?String(c.strip).slice(0,60):'',grid:Array.isArray(c.grid)?c.grid.map(riOf):null,
    guest:opp&&typeof opp==='object'?guestOf(opp):null,opp:oi>=0&&oi!==HX.me?oi:-1,nopts:!!c.nopts,livery:liveryOf(c.livery||run&&c.run&&c.run.livery),seqAt:pro.seq,
    site:typeof c.site==='string'&&SITES.some(s=>s.id===c.site)?c.site:null,rev:!!c.rev,laps:c.laps>0?Math.min(9,c.laps|0):0,bet:+c.bet||0,level:clamp(c.level|0,0,2),
    one:c.split==null?HX.split:c.split!==false,
    run:run?Object.assign({type:'drop',name:'Run',site:'river',rev:false,laps:1,cops:1,level:0,pace:.3},c.run):null});
  if(HX.kind==='duel'&&!HX.guest&&HX.opp<0) HX.opp=RIDER_ID.indexOf('nico');
  gmode=c.mode==='tour'?'pro':c.mode;
  el.toSetup.textContent=gmode==='run'?(HX.run.type==='chase'?'Give yourself up':'Dump the load and give up'):gmode==='practice'?'Back to the pits':
    gmode==='quali'?'Abandon the lap':gmode==='pro'?'Retire: counts as a DNF':'Give it up';
  hudLabels(); document.body.classList.toggle('drag',gmode==='drag');
  sel.r=HX.me; sel.c=pro.c; sel.paint=-1;
  // the class build, fresh for every open: no wear in pro (S2)
  gar=proGarage();
  if(gmode==='drag'){const o=HX.opp>=0?HX.opp:(sel.r+1)%RACERS.length; ladder={round:HX.level,opp:[o,o,o]};}
  tab='h';
  cer=null; cele=null; conf=[]; el.cer.hidden=true; document.body.classList.remove('cering','hubing');
  mode='idle'; paused=false; resAt=0; resAction=startCountdown; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=false;
  // One sound switch with the tour: its setting in You (tour.snd, on unless '0'), read at every open, since it can change between them.
  opt.sound=(()=>{try{return localStorage.getItem('tour.snd')!=='0';}catch(e){return true;}})()?'on':'off';
  window.CITYON=false; stage(); refreshSetup(); resize();
  if(gmode==='run') startCountdown();
  return true;
}
// The racing lets go of the screen: plates down, sound asleep, nothing running.
function hsQuiet(){
  cer=null; cele=null; conf=[]; el.cer.hidden=true; document.body.classList.remove('cering','hubing');
  mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=true; setLive(false); audioFrame(); audioSleep();
  if(typeof g3Preview==='function'&&HX.kind==='preview') g3Preview(false);
  if(typeof hub3Set==='function'&&HX.kind==='hub') hub3Set(false);
  window.CITYON=true;
}
// back to the story, from the pits or from a result
function hsExit(){
  if(!HX.on) return;
  const f=HX.exit; HX.done=HX.moto=HX.exit=null;
  hsQuiet();
  if(f) try{f();}catch(e){}
}
// the story hears about a race once, when it is decided
function hsDone(res){
  const f=HX.done; HX.done=null;
  if(gmode==='run'&&!el.again.hidden) el.again.textContent=HX.back;
  if(f) try{f(res);}catch(e){}
}
// a moto's report, as soon as it is booked
function hsMoto(rep){const f=HX.moto; if(f) try{f(rep);}catch(e){}}
// Retiring from a started race. A moto is booked with the player out; anything else is reported as given up.
function hsRetire(){
  if(!HX.on||(mode!=='race'&&mode!=='count')) return;
  if(gmode==='run'){runFinish('quit'); el.result.hidden=true;}
  else if(gmode==='drag') hsDone({kind:'drag',win:false,red:false,quit:true,dnf:1});
  else proRetire();
  hsExit();
}
window.HS={
  // on: the story takes the page. o: {pro:true, prefix:'pro.', me:9, back:'Back to the tour', split, capMode}. off: free play.
  city(on,o){if(on) cityOn(o); else cityOff();},
  // clean money is the story's: how to read it and how to set it
  wallet(g,s){if(typeof g==='function') HX.wget=g; if(typeof s==='function') HX.wset=s;},
  // The player's racer: {name, full, num, hull, trim, slash, plate, gear:[a,b], craft}. Checked (the number rule of tech.md 3.2)
  // and saved under pro.racer. Returns {ok, me} or {ok:false, err:'name'|'num'|'colour'}. With no spec: the racer as it stands.
  racer(spec){
    if(spec==null) return {ok:true,me:Object.assign({},ME)};
    const r=meCheck(spec); if(!r.ok) return r;
    ME=r.me; saveMe();
    if(HX.on&&pro&&pro.m===0&&!pro.hist.length){pro.c=ME.craft; savePro();}
    return {ok:true,me:Object.assign({},ME)};
  },
  // The creation turntable: the player's painted ski turning behind the form. r3.js draws it once g3Preview is built (R6);
  // until then the racing shows the home water with the ski in the spec's colours and the idle camera going round.
  preview(on,spec,at){
    if(!HX.on) return false;
    if(!on){if(HX.kind==='preview'){hsQuiet(); HX.kind='';} else document.body.classList.remove('hubing'); return true;}
    const r=spec?meCheck(spec):{ok:true,me:ME}, me=r.ok?r.me:ME;
    hxReset(); HX.kind='preview'; HX.site=PRO_HOME.sites[0]; HX.look=me;
    gmode='practice'; gar=proGarage(); sel.r=HX.me; sel.c=me.craft|0; sel.paint=-1;
    mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=true; setLive(false);
    window.CITYON=false; stage(); resize();
    if(typeof g3Preview==='function') g3Preview(true,me,at);
    document.body.classList.add('hubing');
    return r.ok;
  },
  // The walkable 3D paddock/marina hub in story mode.
  hub(on,opts){
    if(!HX.on||typeof hub3Set!=='function') return false;
    if(!on){if(HX.kind==='hub'){hsQuiet(); HX.kind='';} else document.body.classList.remove('hubing'); return true;}
    if(!G.on) return false;
    hxReset(); HX.kind='hub';
    mode='idle'; paused=false; resAt=0; el.result.hidden=true; el.pause.hidden=true; el.start.hidden=true; setLive(false);
    audioFrame(); audioSleep();
    window.CITYON=false; resize();
    const ok=hub3Set(true,opts);
    document.body.classList.toggle('hubing',!!ok);
    if(!ok){hsQuiet(); HX.kind='';}
    return ok;
  },
  hubStick(x,y,run){if(typeof hub3Stick==='function') hub3Stick(x,y,run);},
  hubAction(actKind){return typeof hub3Trigger==='function'?hub3Trigger(actKind):false;},
  hubEmote(id,kind,line,badge){return typeof hub3Emote==='function'?hub3Emote(id,kind,line,badge):false;},
  hubFollow(id){return typeof hub3Follow==='function'?hub3Follow(id):false;},
  hubFocus(id){return typeof hub3Focus==='function'?hub3Focus(id):false;},
  hubWalkTo(kind,id){return typeof hub3WalkTo==='function'?hub3WalkTo(kind,id):false;},
  hubActivity(npcId,actType){return typeof hub3StartActivity==='function'?hub3StartActivity(npcId,actType):false;},
  hubStopActivity(){return typeof hub3StopActivity==='function'?hub3StopActivity():false;},
  hubPlans(ids){return typeof hub3SetPlans==='function'?hub3SetPlans(ids):false;},
  // the field of twelve, the player's own racer in their slot
  riders(){
    return RIDERS.map((r,i)=>{const me=i===HX.me, q=me?ME:r;
      return {ri:i,id:RIDER_ID[i],name:q.name,full:q.full,num:q.num,hull:q.hull,trim:q.trim,real:!me&&!!RIDER_REAL[i],rival:i>=RACERS.length,me,team:r.team||'',
        launch:r.launch,corner:r.corner,chopR:r.chopR};});
  },
  // the season's stops
  calendar(){
    return PRO_TOUR.map((T,i)=>{const s=SITES.find(x=>x.id===T.site);
      return {stop:i,c:T.c,site:T.site,name:s.name,rev:!!T.rev,laps:T.laps,motos:T.motos,crown:T.crown|0,cond:T.cond.slice(),crownCond:T.crownCond?T.crownCond.slice():null,
        may:T.may.slice(),variants:Object.keys(VARIANTS[T.site]||{}),grid:T.grid,alt:T.alt||null,chop:s.chop};});
  },
  // where the season stands
  info(){
    if(!HX.on||!pro) return null;
    const T=proT(), st=proStandings(), me=st.find(r=>r.me), done=proDone();
    return {stop:pro.stop,m:pro.m,mid:pro.m>0,motos:done?0:proMotos(T),total:PRO_TOUR.length,c:done?'':T.c,site:done?'':T.site,nopts:!done&&proCrown(T,pro.m),
      pts:me.pts,pos:me.pos,gap:me.gap,leader:{ri:st[0].ri,real:st[0].real,me:st[0].me},alive:me.alive,seq:pro.seq,pace:autoPace,done,
      champ:done?{ri:st[0].ri,me:st[0].me}:null,crown:pro.crownRes||null,live:pro.live,grid:!!(pro.grid&&pro.grid.stop===pro.stop),plate:ME.num};
  },
  standings(){return HX.on&&pro?proStandings():[];},
  // each weekend done, in short
  weekends(){
    if(!HX.on||!pro) return [];
    return pro.hist.map(h=>({stop:h.stop,c:PRO_TOUR[h.stop].c,ord:h.ord.slice(),place:h.ord.indexOf(pro.r)+1,m:h.mo.map(o=>o.indexOf(pro.r)+1),wk:h.wk[pro.r],
      series:h.series[pro.r],winner:h.ord[0],skipped:!!h.skipped,retired:!!h.retired,forfeit:!!h.forfeit,band:!!h.band,crown:h.crown?h.crown.ord.indexOf(pro.r)+1:0}));
  },
  // reports booked after seq `since`, oldest first; the last eight are kept, through a reload
  report(since){return HX.on&&pro?pro.rep.filter(r=>r.seq>(+since||0)).map(r=>JSON.parse(JSON.stringify(r))):[];},
  open:hsOpen,
  // gives up the next moto of this stop without riding it; returns its report, and the weekend's if that closed it.
  // forfeit and skip only return their reports: no callback of any open is called
  forfeit(o){return HX.on&&pro&&!proDone()?proForfeit(o||{}):null;},
  // a stop the rider was not at: every moto of it still to run is booked with the player out; returns the weekend's report
  skip(o){return HX.on&&pro&&!proDone()?proSkip(o||{}):null;},
  // after the epilogue: a new season with the same racer; the champion rides with plate 1
  newSeason(o){
    if(!HX.on) return false;
    if(o&&o.champ){if(ME.num!==1) ME.num0=ME.num; ME.num=1;} else if(ME.num===1) ME.num=ME.num0||ME_DEFAULT.num;
    saveMe();
    pro=freshPro(); savePro(); return true;
  },
  // a new season from creation: the racer, the season and the field's level all start over
  resetAll(){
    if(!HX.on) return false;
    ME=Object.assign({},ME_DEFAULT); saveMe();
    pro=freshPro(); savePro(); autoPace=.5; store(PKEY('o8.pace'),'0.500'); return true;
  },
  // for tests: what the racing holds just now, read only
  _peek(){
    return {on:HX.on,pro:HX.pro,prefix:HX.prefix,kind:HX.kind,gmode,mode,edge:HX.edge,top:HX.top,turn:HX.turn,launch:HX.launch,purse:HX.purse,cond:wd&&wd.site.cond||null,
      chop:wd?wd.env.chop:0,night:!!(wd&&wd.site.night),site:site.id,laps:LAPS,pace:autoPace,me:Object.assign({},ME),
      skis:skis.map(s=>({ri:s.ri,me:!!s.me,name:s.name,full:s.full,num:s.num,hull:s.hull,trim:s.trim,slash:s.slash||null,plate:s.plate||null,blank:!!s.blank,base:s.base||null,
        top:s.top,turn:s.turn,launch:s.launch,stab:s.stab,form:s.form||null,fear:!!s.fear,aggr:s.aggr==null?null:s.aggr,idx:s.idx,off:s.off,guest:!!s.guest,team:s.team||'',
        key:typeof g3SkinKey==='function'&&s.sh?g3SkinKey(s,0):'',skin:s.skin||null}))};
  }
};
