// ---------- the law ----------
// Joined into tour.js at //@law (docs/tour/tech.md 3.7, 4.7; GDD 5.3). Heat 0–100 shown as blue light bars; Miami's heat
// lasts all season, Daytona and Havasu keep local heat that resets on leaving, and abroad there is none. Bars wake things
// as they are reached (a worry, a text, the description going out, a raid, a warrant). The hull description, written by
// a witnessed run, faded by a week with no witness, broken by a respray or the spare. The case: paper, moved only by
// evidence, never by dice. Runs from <c>/runs.json, played through HSX (the racing, once R5 lands), with lawFor's patrols
// less the Havasu cards; their outcomes and each row's own fx. Pinched as a chapter, raids, warrants, impound, Lionel,
// and Brito's pit visits on Florida race mornings.

// ---------- heat ----------
// Raw heat: to whichever heat applies here. Positive heat from what you did goes through crime().
function heatAdd(v){
  const g=leg(),a=lightBars();
  if(g&&g.heat==="local")S.lheat[S.c]=cl((S.lheat[S.c]||0)+v);
  else if(g&&g.heat==="none")return;
  else S.heat=cl(S.heat+v);
  const b=lightBars();if(b>a)barsWake(a,b);
}
// Heat from conduct. o.run marks a night run: from 150k followers you are recognised, and every night run adds +3.
function crime(n,o={}){
  if(!n)return;if(n<0)return heatAdd(n);
  const H=RK("heat");if(o.run&&S.fol>=H.fameFrom)n+=H.fame;
  heatAdd(n);conduct("heat");
  // gossip.js hears of conduct through this: enough of it, and the patrol asking round is news.
  if(HOOK.onCrime)HOOK.onCrime(n);
}
FX.heat=v=>{if(v>0)crime(v);else heatAdd(v)};
FX.lheat=v=>{const g=leg();if(g&&g.heat==="local"){const a=lightBars();S.lheat[S.c]=cl((S.lheat[S.c]||0)+v);const b=lightBars();if(b>a)barsWake(a,b)}};
// What each bar wakes the first time it is reached (GDD 5.3): 2, Reese's worry and Brito's text to Yanet; 3, the
// description goes out and the sponsors' behaviour clauses wake; 4, a raid on Bay 7 (once a leg, in Miami) and each
// sponsor's review; 5, a warrant, served at the airport the next time you land in Miami.
function barsWake(a,b){
  for(let n=a+1;n<=b;n++){
    if(n===2){if(P.reese)fxDo("reese",{wo:10});flagSet("tr_brito_yanet")}
    if(n===3){flagSet("tr_desc_out");K6().wake=1}
    if(n===4){if(S.c==="mia"&&!K6().raided[S.leg])pq("raid");sponsorReview("bars")}
    if(n===5&&!K6().warrant){K6().warrant=1;flagSet("tr_warrant");log("There is a warrant with your plate number on it.")}
  }
}
// The daily decay (−3 a day in Miami, −1 at 3+ bars, −2 away), the description fading after a week with no witness,
// and mood −5 a day at 3+ bars (GDD 5.2).
// Away is anywhere but Miami, and the days of a gap between legs (road.js runs this hook once a day there while S.c is
// still the town left behind).
dayHook(1,"heat",()=>{
  const d=RK("heat").decay,g=leg(),bars=lightBars(),away=S.c!=="mia"||!!(S.trip&&S.trip.st==="gap");
  if(bars>=3)S.mood=cl(S.mood-5);
  S.heat=cl(S.heat-(!away?(bars>=3?d.miami3??1:d.miami??3):d.away??2));
  if(g&&g.heat==="local"&&S.lheat[S.c])S.lheat[S.c]=cl(S.lheat[S.c]-(d.away??2));
  if(S.desc&&S.dn-(S.desc.dn||0)>=RK("heat").descDays){S.desc=null;log("Nobody has seen the ski in a week. The description goes cold.")}
});
// R7 ends with no side picked: the side is "default" and tr_side_default is set (bible 2.7; picking a side sets S.side and
// tr_side_<id>, folk.js FX.side).
LEG6.push(from=>{if(from&&from.id==="R7"&&!S.side){S.side="default";flagSet("tr_side_default")}});
// Local heat resets on leaving; the case's reports land on each US road leg; the impound ends; a warrant is served on
// landing in Miami.
const hasSpare=()=>flagOn("mia_spare_bought")||flagOn("mia_heron_restored");
LEG6.push((from,g)=>{
  if(from&&from.heat==="local")delete S.lheat[from.c];
  if(S.impound){S.impound=0;if(K6().impSpare){S.spare=0;K6().impSpare=0}S.edge=S.edge.filter(e=>e.src!=="impound")}
  if(g&&legIn("usroad",g)&&!flagOn("mia_ronny_paid")&&!flagOn("mia_ronny_false")){caseAdd(RK("case").reports);conduct("case")}
  if(g&&g.c==="mia"&&from&&from.c!=="mia"&&K6().warrant){K6().warrant=0;K6().airport=1;pq("pinch")}
});

// ---------- the case ----------
// Only case fx and evidence move it. At 60 the indictment flag.
function caseAdd(v){const a=S.case;S.case=cl(S.case+v);if(S.case>=RK("case").indict&&a<RK("case").indict)flagSet("tr_indict");if(v>0)conduct("case")}
FX.case=v=>caseAdd(v);
// At 40 an inspection or a raid can find something, but only if someone passed the law information (tr_case_tip).
function caseFind(){
  if(S.case<RK("case").find||!flagOn("tr_case_tip"))return false;
  caseAdd(RK("case").found);flagSet("tr_case_found");log("They knew where to look.");return true;
}

// ---------- the description ----------
// The livery on the water now: the chrome wrap while VOS sponsors you, else yours.
const livNow=()=>S.spon&&S.spon.vos?Object.assign({},S.me.liv,RK("sponsors").vos.wrap):S.me.liv;
function descWrite(by){
  const l=livNow(),d=S.desc;
  if(d&&d.hull===l.hull&&d.trim===l.trim){d.dn=S.dn;if(by&&!d.seen.includes(by))d.seen.push(by);return}
  S.desc={hull:l.hull,trim:l.trim,num:S.me.num,seen:by?[by]:[],dn:S.dn};conduct("desc");
}
FX.desc=(v,k)=>{if(v)descWrite(k||"");else S.desc=null};
// The description matches while it names the ski you are racing: the same colours, and not the spare.
const descMatch=()=>{const d=S.desc,l=livNow();return !!d&&!S.spare&&!S.impound&&d.hull===l.hull&&d.trim===l.trim};
// A respray at the river yard: $1,800 dirty, the description cleared, heat −15.
function respray(){
  if(!spendDirty(RK("costs").respray)){note("A respray is paid from the bag");return false}
  S.desc=null;heatAdd(RK("heat").respray);log("The river yard resprays the ski overnight.");return true;
}
FX.respray=()=>respray();

// ---------- the patrols ----------
// Which held cards count on a run (open calls, the Havasu review): the hav_card_ cards only on hav_r_bag, and hav_card_hose
// only for the Brito or Kerr sting (on the boyd or teo sides it does nothing, and so pays nothing); any other pack's cards
// only on that pack's own cards:true runs, told apart by the id's prefix.
const pre=id=>String(id).split("_")[0];
function runCards(row){
  if(!row||!row.cards)return 0;
  return arr(S.cards).filter(c=>{
    if(/^hav_card_/.test(c)){if(row.id!=="hav_r_bag")return false;return c!=="hav_card_hose"||flagOn("tr_side_brito")||flagOn("tr_side_kerr")}
    return pre(c)===pre(row.id);
  }).length;
}
// tech 3.7: 1 bar (or none), one patrol ski; 2, two with a cut-off; 3 and up, two and the boat. 4–5 add consequences, not
// hunters: the inlet is closed, so a run ends at the nearest marina. Each card held takes one patrol off a cards:true run;
// a card with no patrol left to take delays the first launch instead.
function lawFor(bars,cards=0){
  const b=cl(bars,1,5),t=b>=3?{cops:2,boat:1,cutoff:true,pace:.55,level:2}:b===2?{cops:2,boat:0,cutoff:true,pace:.45,level:1}:{cops:1,boat:0,cutoff:false,pace:.35,level:0};
  let off=Math.min(cards,t.cops+t.boat-1),hold=Math.max(0,cards-off)*8;
  while(off-->0){if(t.boat)t.boat=0;else t.cops--}
  if(t.cops<2)t.cutoff=false;
  return Object.assign(t,{hold,inlet:b>=4?"closed":"open"});
}

// ---------- runs ----------
// A run row from any loaded pack's runs.json.
const runRow=id=>{for(const c in PK){const r=arr(PK[c].runs).find(x=>x.id===id);if(r)return Object.assign({c},r)}return null};
const crimeOk=()=>!(CITY0&&CITY0.crime===false)&&!(leg()&&leg().heat==="none");
FX.run=v=>{S.runs.push({id:v,dn:S.dn});if(!crimeOk()){note("No runs here");return}pq("run:"+v)};
EV.run=id=>runStart(id);
// The ride: the patrols from lawFor, the chrome wrap if VOS sponsors you, night or day, the prologue's cap. The racing's
// report comes back to runEnd; until R5, HSX rolls one from the bars and your Ride skill.
function runStart(id){
  const row=runRow(id);if(!row){note("No run "+id);return}
  const cards=runCards(row),w=lawFor(lightBars(),cards),night=row.night!==false;
  S.en=cl(S.en-RK("energy").run);
  const spec={type:row.kind==="chase"?"chase":"drop",name:row.name||row.cargo||"The run",site:row.site,rev:!!row.rev,laps:row.laps||1,
    cops:w.cops,level:w.level,pace:w.pace,night,cap:row.cap||(row.fixed&&row.fixed.leg==="L0"?RK("runs").prologueCap:undefined),shake:true,cutoff:w.cutoff,boat:w.boat,hold:w.hold,
    inlet:w.inlet};
  K6().run={id,dn:S.dn};const k=K6(),rr=k.rr||(k.rr={}),rk=S.leg+"|"+id;rr[rk]=(rr[rk]||0)+1;
  // The row's own livery (the prologue's matte black) for this ride, else the chrome wrap while VOS sponsors you.
  const liv=row.livery||(S.spon&&S.spon.vos?RK("sponsors").vos.wrap:undefined);
  HSX.open({mode:"run",run:Object.assign(spec,liv?{livery:liv}:{}),night,livery:liv,done:rep=>runEnd(row,rep)},runRoll);
}
// The stand-in roll: Made it more likely with Ride and fewer patrols; a chase can only be Lost them or Pinched, and a
// capped run (the prologue) is never Pinched.
function runRoll(c){
  const s=c.run,x=r(),ok=.55+.06*lvl("ride")-.08*(s.cops+(s.boat?1:0)-1);
  let how=x<ok?"made":x<ok+.2?(s.type==="chase"?"lost":"gone"):"pinched";
  if(s.type==="chase"&&how==="made")how="lost";if(s.cap&&how==="pinched")how=s.type==="chase"?"lost":"gone";
  return {kind:"run",ok:how==="made"||how==="lost",how,cargo:how==="made"?Math.round(60+40*r()):0,hits:how==="made"?0:1,shakes:x<.3?1:0,seen:s.boat?Math.round(5*r()):0};
}
// The old run results (Delivered, Got away, Busted, Quit) read as the fence's four (S12).
const HOWS={made:"made",lost:"lost",gone:"gone",pinched:"pinched",bust:"pinched",quit:"gone"};
const RUNCARD={made:"Made it",lost:"Lost them",gone:"Cargo gone",pinched:"Pinched"};
// Everything a run does is one event for clause 14 (heat, the description, the headlines, a clip, an arrest from it).
function runEnd(row,rep){const key="run:"+row.id+":"+S.dn;K6().lastEv=key;return asEvent(key,()=>runEnd1(row,rep))}
function runEnd1(row,rep){
  rep=rep||{};let how=HOWS[rep.how]||(rep.ok?"made":"pinched");
  if(row.kind==="chase"&&how==="made")how="lost";
  K6().run=null;const H=RK("heat"),R=RK("runs"),night=row.night!==false,shakes=rep.shakes||0;
  crime((night?H.night:H.day)+shakes*H.shake,{run:night});conduct("run");
  if(rep.hits||rep.seen||how==="pinched"||!night)descWrite("marine patrol");
  let paid=0;
  if(how==="made"){const pr=arr(row.pay).length?row.pay:R.pay,base=pr[0]+(pr[1]-pr[0])*(rep.cargo!=null?rep.cargo/100:.7);
    paid=Math.round(base*(1+.1*lightBars())/10)*10;if(pr[1]>0){S.dirty+=paid;mled("run",paid)}}
  if(shakes){FX.clip([Math.min(5,2+shakes),"A chase on the water, lights behind you",H.clip,null]);S.clip.chase=1;S.clip.g=RK("fame").chase}
  // mia_run_any: a Miami run the player chose; the L0 prologue's flash runs do not count.
  if(row.c==="mia"&&row.id!=="mia_r_flash"&&row.id!=="mia_r_flashr")flagSet("mia_run_any");
  (K6().rl[S.leg]=(K6().rl[S.leg]||0)+1);
  // tr_gone: the Havasu bag run made or lost with no side taken (you kept the bag).
  if(row.id==="hav_r_bag"&&(how==="made"||how==="lost")&&S.side==="none")flagSet("tr_gone");
  const fx=row[how];
  cut(RUNCARD[how],[{kind:"card",cap:RUNCARD[how]+(paid?". "+$$(paid)+" in the bag.":".")}],[["Go on",()=>{fxDo(row.who&&P[row.who]?row.who:null,fx);if(how==="pinched")pq("pinch")}]],{src:"run:"+row.id});
}
// Fixed rows play at their slot; Miami's repeatable rows are offered at Night once you have taken anything from Boyd, at
// most rules.runs.night a night and rules.runs.leg a leg.
slotHook(5.1,"runs",()=>{
  if(!crimeOk())return;
  for(const c in PK)for(const row of arr(PK[c].runs)){const f=row.fixed;if(!f||S.bt["run:"+row.id]!=null)continue;
    if(legIn(f.leg)&&(f.wd==null||inr(wdNow(),f.wd))&&(f.slot==null||inr(slotId(S.sl),f.slot))&&whenOk(row.who||null,row.when)){S.bt["run:"+row.id]={d:S.dn,l:S.leg};pq("run:"+row.id)}}
  const k=K6(),R=RK("runs"),took=S.debt.boyd>0||S.debt.fav>0||S.debt.since!=null;
  if(S.c==="mia"&&slotId(S.sl)==="n"&&took&&k.rn!==S.dn&&(k.rl[S.leg]||0)<R.leg&&offerRows().length){k.rn=S.dn;pq("runoffer")}
});
// A row with perleg is offered at most that many times a leg (inside rules.runs.leg).
const offerRows=()=>arr(PK.mia&&PK.mia.runs).filter(x=>!x.fixed&&whenOk(x.who||null,x.when)&&!(x.perleg!=null&&((K6().rr||{})[S.leg+"|"+x.id]||0)>=x.perleg));
EV.runoffer=()=>{
  const rows=offerRows();if(!rows.length)return;const row=pick(rows);
  cut("The burner",[{kind:"phone",who:[],cap:"Tonight. "+(row.cargo?row.cargo[0].toUpperCase()+row.cargo.slice(1)+". ":"")+"Lights off."}],
    [["Take it",()=>runStart(row.id)],["Not tonight",()=>{if(S.pp.boyd)S.pp.boyd.mood="down"}]],{src:"runoffer"});
};

// ---------- Pinched ----------
// A chapter, not a reload (GDD 5.3): the search (the bag over $20,000 is seized), the impound (you race the spare, or a
// demo ski at top −0.01 if there is no spare (mia_spare_bought or mia_heron_restored), until the next leg), the one call,
// then the way out: Lionel, a favour for the task force, or the time. A bust never ends the season. S.pinched holds from
// the arrest until you are out (the pinched condition). An arrest after a run is that run's event for clause 14.
WHEN.pinched=v=>!!S.pinched===!!v;
const unpinch=()=>{S.pinched=0};
// The time served: each day's decay and clocks (the heat hook) and the packages' gap clocks for the days skipped.
function serve(days){const h=DAY_HOOKS.find(x=>x.name==="heat");for(let i=0;i<days;i++){S.dn++;if(h)h.f()}for(const f of GAP_HOOKS)f(days)}
function pinchedOne(){
  const ks=Object.keys(S.pp).filter(k=>P[k]&&S.pp[k].met&&!P[k].young).sort((a,b)=>S.pp[b].t-S.pp[a].t);
  return ks[0]||null;
}
EV.pinch=()=>{
  const air=K6().airport,ev=air||!K6().lastEv?"pinch:"+S.dn:K6().lastEv;K6().airport=0;K6().lastEv=null;S.pinched=1;
  if(!flagOn("tr_pinched_once"))flagSet("tr_pinched_once");
  asEvent(ev,()=>{conduct("pinched");flagSet("tr_pinched");
    seize();caseFind();S.impound=1;
    if(hasSpare()){S.spare=1;K6().impSpare=1}
    else{const pen=(T&&T.rules&&T.rules.edges&&T.rules.edges.demo!=null)?T.rules.edges.demo:-0.01;S.edge.push({src:"impound",leg:S.leg,top:pen})}
    sponsorEvent("arrest")});
  const one=pinchedOne(),fee=Math.round(RK("costs").lawyer[0]+(RK("costs").lawyer[1]-RK("costs").lawyer[0])*S.case/100);
  const impLine=flagOn("mia_heron_restored")?" Your ski is impounded — you'll race the Heron until next leg.":flagOn("mia_spare_bought")?" Your ski is impounded — you'll race the spare until next leg.":" Your ski is impounded — a demo ski until next leg.";
  const out=[
    ["Lionel · "+$$(fee),()=>{unpinch();pay(fee,"lawyer");log("Lionel Achter gets you out by morning.")},S.cash<fee],
    ["A favour for the task force",()=>{unpinch();flagSet("tr_informant");heatAdd(RK("heat").inform);log("You make a deal. You'll be hearing from them.")}],
    ["Do the time",()=>{const days=3,g=leg();serve(days);unpinch();log(days+" days in county.");
      const next=legs().slice(S.li+1).find(x=>x.kind==="race");if(next&&S.dn>=legStart(next)){FX.skip(true);HSX.skip()}else if(g&&g.kind==="race"&&!(S.res[g.id]&&S.res[g.id].done)&&S.dn>legEndDn(g)-2){FX.skip(true);HSX.skip()}}],
  ];
  cut("Pinched",[{kind:"card",cap:(air?"The airport. Two officers at the jet bridge, and your plate number on a printout.":"Lights, a swim deck, cuffs.")+impLine},
    {kind:"phone",who:one?[[one,"down"]]:[],cap:"One call."+(one?" You call "+whoName(one)+".":"")}],out,{src:"pinch"});
};
// A raid on Bay 7 at 4 bars: 40% of the bag impounded, a free slot lost, and the case can find something.
EV.raid=()=>{
  const k=K6();if(k.raided[S.leg])return;k.raided[S.leg]=1;conduct("raid");
  const x=Math.round(S.dirty*RK("heat").raid.impound);S.dirty-=x;caseFind();
  cut("A raid",[{bg:"@shop",who:[],cap:"Officers at Bay 7 with a warrant and a box of evidence bags."+(x?" They take "+$$(x)+" from the bag.":"")}],
    [["Go on",()=>{ADV.n+=1}]],{src:"raid"});
};
// Lionel, from the phone at 2+ bars: the heat down for $3,000, or a fight with VOS over its clawback.
HOOK.lionel=()=>{
  const L=RK("costs").lawyer[0],ch=[[ "Make the heat go away · "+$$(L),()=>{pay(L,"lawyer");heatAdd(RK("heat").lawyer)},S.cash<L]];
  if(S.debt.vos>L&&!K6().vosFought)ch.push(["Fight VOS's claim · "+$$(L),()=>{pay(L,"lawyer");K6().vosFought=1;S.debt.vos=Math.round(S.debt.vos/2);log("Lionel gets VOS's claim cut in half.")},S.cash<L]);
  ch.push(["Just checking in",0]);
  cut("Lionel Achter",[{kind:"vc",who:P.lionel?[["lionel","up"]]:[],say:P.lionel?[["lionel","Talk to me. Slowly."]]:[],cap:P.lionel?"":"Lionel picks up on the second ring."}],ch,{src:"lionel"});
};

// ---------- Brito's pit visits ----------
// On a Florida race morning (Daytona, the home round) with a description that matches the ski, the county marine unit
// comes to your pit: the town's own ev:"pre" scene if it has one (an id naming brito or hollins), else a short card.
const florida=g=>!!g&&g.kind==="race"&&(g.c==="mia"||g.c==="dab");
slotHook(5.2,"brito",()=>{
  const g=leg(),m=g&&firstMotoWd(g);
  if(!florida(g)||m==null||wdNow()!==m||slotId(S.sl)!=="m"||K6().brito[S.leg]||!descMatch())return;
  K6().brito[S.leg]=1;
  const b=Object.values(BEAT).find(x=>x.ev==="pre"&&/brito|hollins/.test(x.id)&&!seenB(x));
  pq(b?"beat:"+b.id:"brito");
});
EV.brito=()=>cut("A visit in the pits",[{bg:"@pits",who:P.brito?[["brito","cold"]]:[],cap:"A county marine unit sergeant walks the paddock, slows at your ski and reads the hull."}],
  [["Let him look",()=>{S.mood=cl(S.mood-3)}],["Point him at the paperwork",()=>{FX.spm(-2)}]],{src:"brito"});
