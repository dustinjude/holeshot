// ---------- runs from the law ----------
// A run is reached only from the story (HS.open with mode 'run'): a lap of a course with a load on the ski, or with nothing to
// lose but the law, while the marine patrol hunts the player. core.js decides it (runGrid, runPro, chaseStep); this is what the
// player sees and hears, and what the story is told. HX.run is what the story asked for (tech.md 3.7):
// {type:'drop' or 'chase', name, site, rev, laps, cops, level (their parts, 0 to 3), pace, and, each optional, night, cap (the
// gauge stops there), shake (patrols can be shaken), cutoff (the second patrol works ahead of you), boat (how many patrol
// boats), hold (seconds every patrol is late leaving the bank)}. A run without the optional keys is the run it always was.
let runSeen={hits:0,near:0,warn:0,sir:0,hi:false,shakes:0,lit:false};
// How loud the siren is with the nearest patrol ski d units away: SIREN_FAR at 520, the edge of hearing it, rising to
// SIREN_FAR+SIREN_UP alongside. It tells the player how close the law is, so it has to stay plainly above the engine: these are
// about five times the levels it had against the old, quieter engine (.02 and .07), on top of what blip() adds to every note.
const SIREN_FAR=.13, SIREN_UP=.3;
function sirenVol(d){return SIREN_FAR+SIREN_UP*(1-d/520);}
function runBegin(){
  const q=HX.run;
  runSeen={hits:0,near:0,warn:0,sir:0,hi:false,shakes:0,lit:false};
  if(runIsPro(q)) runPro(wd,q);
  // A night run on one of the old courses: pro3.js lights its own courses by site.night; the others are darkened here.
  // Loading a course always puts the day back, so nothing has to be undone afterwards.
  if(G.on&&typeof g3Night==='function'&&(q.night||wd.site.night)&&!G.night) g3Night(true);
  if(q.type==='chase') flash(q.shake?'Shake the patrol off':'Stay clear to lose them','',1600);
}
// A story run: one that asks for anything runPro adds. A cap of 100 or more is no cap.
function runIsPro(q){return !!(q&&(q.cap>0&&q.cap<100||q.shake||q.cutoff||q.boat||q.hold));}
// the patrols still hunting: a shaken one is out of it
const runLaw=()=>ais.filter(s=>s.cop&&!s.gone).length;
// One step of a run, after the sim has moved. True once it is over.
function runTick(dt){
  const R=wd.run, q=HX.run;
  chaseStep(wd,dt);
  if(R.hits!==runSeen.hits){runSeen.hits=R.hits; flash('Rammed','bad',650); buzz(30); shake=Math.max(shake,4); blip(110,.18,'sawtooth',.2);}
  if(R.shakes&&R.shakes!==runSeen.shakes){runSeen.shakes=R.shakes; const c=R.clips[R.clips.length-1]; flash(c.boat?'Shook the boat':'Shook one','',900,c.why==='hop'?'Off a wave top':c.why==='buoy'?'Into the buoy':'Into the bank'); buzz(20); blip(880,.25,'triangle',.12);}
  if(!!R.near!==!!runSeen.near){runSeen.near=R.near; if(R.near&&R.bust<45) flash('Patrol on you','bad',700);}
  if(!!R.lit!==runSeen.lit){runSeen.lit=!!R.lit; if(R.lit&&!R.near) flash('In the spotlight','bad',700);}
  const w=R.bust>=75?2:R.bust>=45?1:0;
  if(w>runSeen.warn) flash(w===2?'They nearly have you':'They are closing in','bad',900);
  runSeen.warn=w;
  // a two-tone siren, louder the closer the nearest patrol is
  runSeen.sir-=dt;
  if(R.dist<520&&runSeen.sir<=0){runSeen.sir=.36; runSeen.hi=!runSeen.hi; blip(runSeen.hi?740:560,.3,'triangle',sirenVol(R.dist));}
  if(R.bust>=100){runFinish('pinched'); return true;}
  if(q.type!=='chase'&&R.cargo<=0){runFinish('gone'); return true;}
  if(q.type==='chase'&&R.clear>=6){runFinish('lost'); return true;}
  return false;
}
// The four ways a run ends, in the fence's words (S12): 'made' (Made it: the load is round the lap), 'lost' (Lost them: a
// chase ridden out, or nobody left in sight), 'gone' (Cargo gone: the load is in the water, or was dumped) and 'pinched'
// (Pinched: they have you, or you gave yourself up). The bridge's old words still come in: 'bust' is pinched, and 'quit' is
// the load dumped on a drop and giving yourself up in a chase. A capped run (the prologue) is never Pinched.
const RUN_WORD={made:'Made it',lost:'Lost them',gone:'Cargo gone',pinched:'Pinched'};
function runFinish(how){
  const R=wd.run, q=HX.run, drop=q.type!=='chase', quit=how==='quit';
  if(quit) how=drop?'gone':R.cap?'lost':'pinched';
  else if(how==='bust') how='pinched';
  else if(how==='made'&&!drop) how='lost';
  else if(how==='made'&&R.cargo<=0) how='gone';
  if(how==='pinched'&&R.cap) how=drop?'gone':'lost';
  const ok=how==='made'||how==='lost', law=runLaw(), all=ais.filter(s=>s.cop).length, clean=!law||R.clear>=6;
  mode='done'; finT=wd.t; setLive(false);
  for(const s of ais){s.hunt=false; s.laneT=0;}
  if(ok){pl.ai=true; pl.skill=.8; pl.laneT=0;} else{pl.thr=0; pl.brk=1; pl.steer=0;}
  flash(RUN_WORD[how],ok?'':'bad',1200);
  blip(ok?660:150,.5,'square',.12);
  el.place.textContent=RUN_WORD[how];
  el.resEyebrow.textContent=(q.name||'Run')+' · '+site.name;
  statCells([['Time',fmt(finT)],[drop?'Load intact':'Rammed',drop?Math.round(R.cargo)+'%':R.hits+(R.hits===1?' time':' times')],
    R.shake?['Shaken',(R.shakes|0)+' of '+all]:['Patrols',String(all)],['Fastest',Math.round(stat.vmax*MPH)+' mph']]);
  board([]);
  // a run is hard on the ski: every ram and every rough landing tells
  const gb=build(myCraft());
  gb.w[0]=Math.max(0,gb.w[0]-(3+.2*stat.rough)); gb.w[1]=Math.max(0,gb.w[1]-(2+gb.p[3])); gb.w[2]=Math.max(0,gb.w[2]-(2+1.5*R.hits+stat.off));
  saveGar();
  el.sum.textContent=how==='made'?(R.cargo>=95?'Not a mark on the load.':R.cargo>=60?'The load took some knocks. It will pay less.':'Most of the load is in the water.')
    :how==='lost'?(clean?'Nobody behind you. They will be looking for somebody else tonight.':'You made the slip with them still behind you. They saw the ski.')
    :how==='gone'?(quit?'You put the load over the side and let them go past.':'The last of the load went over the side. Nothing left to deliver.')
    :'They have you, the ski and whatever was on it.';
  el.again.textContent='Back to the city'; resAction=hsExit; el.swap.hidden=true; el.podBtn.hidden=true;
  resAt=clock+1.1;
  // site: the course's id, as in every other report; siteName: its name for showing.
  // seen: whole seconds in the boat's spotlight. shakes: how many patrols were shaken; clips has one {kind:'shake'} for each.
  hsDone({kind:'run',ok,how,cargo:Math.round(R.cargo),hits:R.hits,shakes:R.shakes|0,clips:(R.clips||[]).slice(),seen:Math.round(R.seen||0),
    clean,quit,night:!!(q.night||wd.site.night),t:finT,site:site.id,siteName:site.name});
}
function runHud(){
  const R=wd.run, racing=mode==='race', t=mode==='done'?finT:racing?wd.t:0, drop=HX.run.type!=='chase';
  set(el.pos,Math.round(R.bust)+'%'); set(el.lap,drop?Math.round(R.cargo)+'%':String(runLaw()));
  set(el.time,fmt(t)); set(el.mph,String(Math.round(pl.v*MPH)));
  set(el.rpm,(Math.round(pl.rpm/50)*50).toLocaleString('en-US')+' rpm');
  const f=clamp((pl.rpm-1200)/7700,0,1);
  if(Math.abs(f-revShown)>.004){revShown=f; el.revFill.style.transform='scaleX('+(1-f).toFixed(3)+')';}
  if(pl.flow!==flowShown){flowShown=pl.flow; for(let i=0;i<5;i++) el.flow.children[i+1].className=i<pl.flow?'on':'';}
  set(el.gapA,racing?(R.dist<1e8?'▼ Patrol '+Math.max(0,Math.round((R.dist-34)/26))+' lengths':''):'');
  set(el.gapB,racing?Math.max(0,Math.round((LAPS*N-(pl.lap*N+pl.idx))*DS/260))+' to go':'');
}
// the gauge that decides it, under the top strip: amber while it creeps, red and blue while a patrol ski is on the player
function runOverlay(){
  const R=wd.run; if(!R) return;
  runBoats();
  if(mode==='done') return;
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(R.pro) runCones(R);
  // it sits between the pause button and the course map
  const w=Math.min(200,W-224), x=70, y=hudBottom+10, on=R.near>0, lit=Math.floor(clock*6)%2;
  ctx.fillStyle='rgba(6,32,42,.6)'; ctx.fillRect(x-3,y-3,w+6,16);
  ctx.fillStyle=on?(lit?'#e4392c':'#2f6fe4'):'#f1b53c'; ctx.fillRect(x,y,w*R.bust/100,10);
  ctx.font="800 12px 'Barlow Condensed','Arial Narrow',sans-serif"; ctx.textAlign='left'; ctx.textBaseline='top';
  // a capped run: a tick where the gauge stops
  if(R.cap&&R.cap<100){ctx.fillStyle='rgba(255,255,255,.7)'; ctx.fillRect(x+w*R.cap/100-1,y-2,2,14);}
  ctx.fillStyle='#fff'; ctx.fillText(on?'PATROL ON YOU':R.lit?'IN THE SPOTLIGHT':'MARINE PATROL',x,y+16);
  // a patrol ski that is behind or alongside cannot be seen from the saddle: a marker low on the screen shows which side it is on,
  // bigger the closer it is
  if(R.dist<420&&R.ah<30){
    const mx=W/2+clamp(R.sd/90,-1,1)*(W/2-46), my=H*.76, r=9+10*(1-R.dist/420);
    ctx.fillStyle=lit?'#e4392c':'#2f6fe4'; ctx.beginPath(); ctx.moveTo(mx-r,my-r); ctx.lineTo(mx+r,my-r); ctx.lineTo(mx,my+r*.7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.9)'; ctx.lineWidth=2; ctx.stroke();
  }
  if(on){
    // the lights wash the edges of the screen
    const g=ctx.createLinearGradient(0,0,W,0), a=lit?'228,57,44':'47,111,228', b=lit?'47,111,228':'228,57,44';
    g.addColorStop(0,'rgba('+a+',.34)'); g.addColorStop(.16,'rgba('+a+',0)'); g.addColorStop(.84,'rgba('+b+',0)'); g.addColorStop(1,'rgba('+b+',.34)');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  }
}
// A patrol boat is built as a ski is (g3Skis), with a rider and number plates it has no use for: the first time each one is
// seen they are put away. Its wheel stays, and the two lamps r3.js gives every patrol sit on its console.
function runBoats(){
  if(!G.on) return;
  for(const s of ais){
    if(!s.boat||!s.g3||s.g3.userData.boat) continue;
    s.g3.userData.boat=true;
    const R=s.rig; if(R){R.torso.visible=false; for(const q of R.limbs) q.visible=false;}
  }
}
// The patrol boat's spotlight, drawn over the 3D view: the pool it throws on the water, and the beam down to it when the
// boat itself is in view. The pool lies along the lamp's line at the player's distance, so when it is on the ski the
// player sees the water round them light up. It is brighter at night, and warmer while it has the player.
function runCones(R){
  if(!G.on||typeof g3Proj!=='function') return;
  for(const s of ais){
    if(!s.boat||s.gone||s.lamp==null) continue;
    const d=Math.min(CONE_R,Math.hypot(pl.x-s.x,pl.y-s.y)); if(d<30||Math.hypot(pl.x-s.x,pl.y-s.y)>CONE_R*2.2) continue;
    const c=Math.cos(s.lamp), sn=Math.sin(s.lamp), cx=s.x+c*d, cy=s.y+sn*d, r=Math.max(16,d*Math.tan(CONE_A)), k=(G.night?1.5:1)*(R.lit?1.25:1);
    const pts=[]; let miss=0;
    for(let i=0;i<16;i++){const a=i/16*TAU, x=cx+Math.cos(a)*r, y=cy+Math.sin(a)*r, p=g3Proj(x,g3H(x,y)+.4,y); if(p) pts.push(p); else miss++;}
    if(pts.length<5||miss>8) continue;
    const poly=q=>{ctx.beginPath(); ctx.moveTo(q[0][0],q[0][1]); for(let i=1;i<q.length;i++) ctx.lineTo(q[i][0],q[i][1]); ctx.closePath(); ctx.fill();};
    ctx.fillStyle='rgba(255,246,206,'+(.17*k).toFixed(3)+')'; poly(pts);
    // the beam: from the lamp on the boat to the two sides of the pool
    const a0=g3Proj(s.x+c*20,s.g3?s.g3.position.y+9:9,s.y+sn*20), e1=g3Proj(cx-sn*r,g3H(cx-sn*r,cy+c*r)+.4,cy+c*r), e2=g3Proj(cx+sn*r,g3H(cx+sn*r,cy-c*r)+.4,cy-c*r);
    if(a0&&e1&&e2){
      const g=ctx.createLinearGradient(a0[0],a0[1],(e1[0]+e2[0])/2,(e1[1]+e2[1])/2);
      g.addColorStop(0,'rgba(255,250,224,'+(.42*k).toFixed(3)+')'); g.addColorStop(1,'rgba(255,246,206,'+(.06*k).toFixed(3)+')');
      ctx.fillStyle=g; poly([a0,e1,e2]);
      ctx.fillStyle='rgba(255,252,236,.95)'; ctx.beginPath(); ctx.arc(a0[0],a0[1],3.2,0,TAU); ctx.fill();
    }
  }
  // caught in it: the glare comes down from the top of the screen
  if(R.lit){
    const g=ctx.createLinearGradient(0,0,0,H*.5);
    g.addColorStop(0,'rgba(255,248,214,'+(G.night?.3:.2)+')'); g.addColorStop(1,'rgba(255,248,214,0)');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H*.5);
  }
}
// The patrol boat's hull, for g3Skis (r3.js calls this in place of g3SkiGeo when s.boat): a rigid inflatable with a centre
// console, in the patrol's colours, about 5 metres to a ski's 3. Same parts as g3SkiGeo returns: body (the paint), trim (the
// fittings), bar (the wheel, which turns with the helm), fz (the feet, unused: nobody is drawn aboard) and plate (where the
// number goes, on the console's sides).
function g3BoatGeo2(s){
  const sh=s.sh, L=sh.L, S=sh.S, B=sh.B, g=new Bld(), m=new Bld(), hb=new Bld();
  const hull=C3(s.hull), trim=C3(s.trim), deck=C3('#56616a'), dark=C3('#12181c'), glass=C3('#0b1418'), lampC=C3('#fff3c4'), eng=C3('#1b2228');
  const bar=g3Bar(sh), top=bar[1]+.85, cx0=bar[0]-6, cx1=bar[0]+5;
  // the rigid hull: straight-sided aft, then rising and closing to the stem
  g.wedge(-S,L*.3,B*.74,B*.8,-1.4,4.2,-1.4,4.4,hull);
  g.wedge(L*.3,L*.78,B*.8,B*.46,-1.4,4.4,1,5.2,hull);
  g.wedge(L*.78,L-1,B*.46,B*.1,1,5.2,3.4,6,hull);
  // the collar: a tube down each side that meets at the bow
  for(const sd of [-1,1]){
    g.tube([-S-1,4.9,sd*B*.84],[L*.3,5.1,sd*B*.9],2.2,2.2,trim,8);
    g.tube([L*.3,5.1,sd*B*.9],[L*.78,5.9,sd*B*.54],2.2,2,trim,8);
    g.tube([L*.78,5.9,sd*B*.54],[L,6.7,sd*B*.05],2,1.5,trim,8);
    // a band in the hull colour along the collar, and an outboard each side of the transom
    g.wedge(-S+4,L*.25,.35,.35,4.2,5.9,4.4,6.1,hull,sd*(B*.87+2.1));
    m.box(-S-2.6,6.2,sd*3.2,3.6,5.2,3,eng); m.box(-S-2.9,2.2,sd*3.2,1.6,3.6,1.4,dark);
  }
  m.wedge(-S+.5,L*.74,B*.68,B*.38,4,4.7,4.2,5.5,deck);                                    // deck
  m.wedge(cx0,cx1,4.2,3.7,4.7,top,4.7,top-2.4,trim);                                      // console
  m.wedge(cx1-.6,cx1+1.1,3.5,3.2,top-2.4,top+2.6,top-2.6,top+1.6,glass);                  // windscreen
  m.box(cx0-4.5,6.3,0,4,3.2,7.5,dark);                                                    // helm seat
  // a post on the foredeck with the searchlight on it
  m.tube([L*.5,5.3,0],[L*.5,9.2,0],.4,.4,dark,6); m.box(L*.5+.7,9.9,0,2.4,2,2,lampC);
  hb.tube([0,0,-1.5],[0,0,1.5],.3,.3,dark,6); hb.box(0,0,0,.5,2.6,.5,dark);
  return {body:g.done(),trim:m.done(),bar:hb.done(),fz:3,plate:[bar[0]-.5,(4.7+top)/2+.3,4.32]};
}
