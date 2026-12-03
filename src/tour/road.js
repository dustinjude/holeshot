// ---------- the road ----------
// Joined into tour.js at //@road (docs/tour/tech.md 1.3, 4.4; GDD 4.3, 4.4, 5.4). The calendar comes from tour.json's legs;
// this file moves the player from one leg to the next and keeps the right packs in memory while it does.
//
// A trip (S.trip, saved, so a reload picks it up where it stopped) runs in this order:
//   who     "Who drives you to the airport?" on a Miami home leg (spark +5 and bond +3 to the one asked, jealousy +5 to
//           anyone else with a claim on you);
//   choose  for a road leg, freight or a rental ski (where the leg offers one) and the lodging tier, each with its cost;
//   bill    freight or rental, lodging for the leg's nights, the entry and Bay 7's rent for the leg, charged once;
//   fly     the flight (the gate and plane sets), or the road in the truck cab on a US road trip, with the bill on top;
//   gap     the weeks between legs: one panel (the leg's gap text), then "Who did you call most?" (bond +5, spark +3);
//           living costs for the weeks, heat decay for the days, the gap hooks; every contact clock restarts on arrival;
//   in      packOut the town you leave, packIn the next one, commit the leg change, then the arrival.
// Travel only completes once the next pack is in memory. A Miami leg's depart seam plays who to fly inside its slot;
// a race leg's trip starts when its last day is over. A home leg whose departure falls weeks after its last day (L2:
// Noche Buena, then the flight on 10 Jan) plays the gap first, then jumps to the depart slot (GDD 4.3).
//
// What stays loaded (tech 4.4): tour.json, tr, mia and epi.json always; the current town; a follower (pp.trav) and anyone
// holding a "see you at Havasu" promise (hv_<id>) keep their record, lines and pictures all season, wherever their own pack
// went. At the last race leg and at the epilogue every visited pack is guest-loaded: its people, lines and places, without
// touching the town tables, so a <c>:<place> backdrop and a heart from an earlier town still work.
//
// Hooks this file fills: HOOK.legCheck, HOOK.packIn, HOOK.resolve, HOOK.bg (new: a panel backdrop as a place or a set,
// with its pictures, for the cutscene player and photo.js), HOOK.pay (new: a charge, for money.js to take over), SEAM.depart,
// FX.fly, EV.trip, EV.flyin, EV.depart and EV.gap. GAP_HOOKS lets a package advance its own clocks across a gap.

const ALWAYS=["tr","mia","epi"];
const TRIP=["who","choose","bill","fly","gap","in"];
const GAP_HOOKS=[];
// The page reload, kept in a table so the tests can watch it.
const RD={reload:()=>location.reload()};
let SEAMDONE=null;

// ---------- the calendar ----------
const legById=id=>legs().find(g=>g.id===id)||null;
const nextLeg=(g=leg())=>{const i=legs().indexOf(g);return i>=0?legs()[i+1]||null:null};
const finale=()=>legs().filter(g=>g.kind==="race").slice(-1)[0]||null;
const lateLeg=(g=leg())=>!!g&&(g===finale()||g.kind==="epi");
const roadLeg=g=>!!g&&g.kind==="race"&&g.c!=="mia";
// The depart seam of a leg, as {dn, slot, key}, or null. A leg's own depart moves it (clock.js seamsOf).
function departOf(g){
  const s=seamsOf(g).find(x=>x.v==="depart"||x.v==="!depart");if(!s)return null;
  return {dn:legStart(g)+s.wd-1,slot:s.slot,key:slotKey(g,s.wd,s.slot)};
}
// Days spent off the calendar between two legs (the gap), counted from the day after the last one in town.
const gapDays=(g,n,from)=>Math.max(0,legStart(n)-(from!=null?from:legEndDn(g)+1));
const COST=()=>((T&&T.rules)||{}).costs||{};
const isCarib=c=>c==="cay"||/cayman|bahamas|jamaica|caribbean|barbados|aruba/i.test(((PK[c]&&PK[c].city)||{}).country||"");
// How you get from one town to the next (GDD 4.4, 5.1): between two US towns (Miami counts) the hauler is driven, so
// Daytona, the home round and Havasu are reached by truck and Daytona to Miami is too; Olbia to Győr is the ferry and the
// road. MODES names the pairs that are neither flown nor in the US; everything else is a flight.
const MODES={"olb>gyr":"ferry"};
const usC=c=>c==="mia"||isUS(c);
const modeOf=(g,n)=>!g||!n?"fly":MODES[g.c+">"+n.c]||(g.c!==n.c&&usC(g.c)&&usC(n.c)?"truck":"fly");
const byRoad=(g,n)=>modeOf(g,n)!=="fly";

// ---------- packs ----------
// A pack from packs/<c>.json with its build hash. The service worker answers that request offline; if nothing answers, the
// cache is asked directly (ignoring the ?v=). A pack whose v is not the build's (an old copy served from a stale cache)
// reloads the page, once per build: the new worker then serves the new files.
const STAMP=PACKV?Object.values(PACKV).join(""):"";
function verCheck(c,b){
  const want=PACKV&&PACKV[c];if(!want||!b||b.v===want)return true;
  let done=null;try{done=sessionStorage.getItem("tour.reload")}catch(e){}
  if(done===STAMP)return false;
  try{sessionStorage.setItem("tour.reload",STAMP)}catch(e){}
  RD.reload();return false;
}
async function fetchPack(c){
  const v=PACKV&&PACKV[c];let b=null;
  try{const res=await fetch("packs/"+c+".json"+(v?"?v="+v:""));if(res&&res.ok)b=await res.json()}catch(e){}
  if(!b&&typeof caches!=="undefined")try{const res=await caches.match("packs/"+c+".json",{ignoreSearch:true});if(res)b=await res.json()}catch(e){}
  if(!b)throw new Error("pack "+c+" could not be loaded");
  verCheck(c,b);
  return b;
}
// The current town: its people join P, its tables become the town's (town() in tour.js), S.at goes where you stay.
// With {guest:true} only its people, lines and places come in, and the town tables stay as they are.
async function packIn(c,o={}){
  for(const x of ALWAYS)if(!PK[x])try{packAdd(x,await fetchPack(x))}catch(e){}
  else verCheck(x,PK[x]);
  if(!PK[c])packAdd(c,await fetchPack(c));else verCheck(c,PK[c]);
  if(o.guest){GUEST.add(c);return PK[c]}
  town(c);
  await keptIn();
  if(S&&lateLeg())await guestAll();
  // After a reload in the middle of a trip, the trip carries on once the story is on screen.
  if(S&&S.trip&&!READY&&!S.pend.includes("trip"))S.pend.unshift("trip");
  return PK[c];
}
const GUEST=new Set();
async function guestAll(){
  for(const c of S.visited)if(c!=="tr"&&c!=="mia"&&!PK[c])try{packAdd(c,await fetchPack(c));GUEST.add(c)}catch(e){}
}
// Who a town keeps when you leave it: a follower and anyone holding hv_<id>. S.hv follows the flags, so a heart's beat
// only has to set the flag.
function hvSync(){for(const f in S.f){const m=/^hv_(\w+)$/.exec(f);if(m&&!S.hv.includes(m[1]))S.hv.push(m[1])}}
const keeper=k=>!!S.pp[k]&&(!!S.pp[k].trav||S.hv.includes(k));
function keepersOf(c){hvSync();return Object.keys(P).filter(k=>P[k].c===c&&keeper(k))}
// Every picture key a person needs: their portraits and kits from the pack, and every panel of their lines.
const KEYRE=/^[a-z]{2,3}-[a-z0-9-]{1,21}$/;
function keysIn(o,out,inArt){
  if(!o||typeof o!=="object")return out;
  for(const [k,v] of Object.entries(o)){
    if(typeof v==="string"){if((inArt||k==="pic"||k==="alt"||k==="key")&&KEYRE.test(v))out.add(v)}
    else if(v&&typeof v==="object")keysIn(v,out,inArt||k==="art"||k==="kits"||k==="pic"||k==="alt")}
  return out;
}
function keepKeys(ids,c){
  const out=new Set(),a=(PK[c]&&PK[c].art)||{};
  for(const k of ids){keysIn({art:[a.people&&a.people[k],a.kits&&a.kits[k],P[k]&&P[k].art]},out);keysIn(LN[k],out)}
  keysIn(EPI,out);
  return [...out];
}
// Leaving a town: its people go (their saved records stay), except the keepers, who carry their pictures with them in
// P[k].art. The service worker is told to drop the town's cached pictures except the ones listed (sw.js).
function packOut(c){
  if(!c||c==="tr"||c==="mia"||c==="epi"||!PK[c])return [];
  const keep=keepersOf(c),a=PK[c].art||{},keys=keepKeys(keep,c);
  for(const k of keep){P[k]=Object.assign({},P[k],{art:{people:a.people&&a.people[k],kits:a.kits&&a.kits[k]}});(S.kept||(S.kept={}))[k]=c}
  packDrop(c,keep);GUEST.delete(c);
  prune(c,keys);
  return keys;
}
function prune(c,keep){
  try{const sw=navigator.serviceWorker;if(sw&&sw.controller)sw.controller.postMessage({prune:c,keep})}catch(e){}
}
// After a reload the keepers' own packs are not in memory: each is fetched and only the keeper is taken from it.
async function keptIn(){
  if(!S)return;
  const want={};
  for(const [k,c] of Object.entries(S.kept||{}))if(keeper(k)&&!P[k]&&!PK[c])(want[c]||(want[c]=[])).push(k);
  for(const [c,ids] of Object.entries(want))try{
    const b=await fetchPack(c),a=b.art||{};
    for(const k of ids)if(b.people&&b.people[k]){P[k]=Object.assign({},b.people[k],{id:k,c,art:{people:a.people&&a.people[k],kits:a.kits&&a.kits[k]}});LN[k]=(b.lines||{})[k]||{}}
  }catch(e){}
  index();
}

// ---------- places ----------
// A reference to a place in the current town, as a place id (for presence, moving and conditions): a place id,
// "<c>:<place>" in this town, "@role", "@shop" (Bay 7 in Miami; abroad the box and in the US the hauler, which both stand
// at the venue, S17), or a travel set (lodging sets are the town's lodging; the paddock's sets are at the venue). The gate,
// the plane and the truck cab are nowhere in town.
function resolve(x){
  if(!x||typeof x!=="string")return null;
  if(L[x])return x;
  const m=/^([a-z]{2,3}):(.+)$/.exec(x);
  if(m)return m[1]===S.c&&L[m[2]]?m[2]:null;
  if(x==="@shop")return S.c==="mia"&&L.bay7?"bay7":venue()||placeOf("work")||null;
  if(x[0]==="@"){const role=x.slice(1);return (role==="pits"?venue():placeOf(role))||null}
  if(["crewmotel","teamhotel","niceplace"].includes(x))return Object.keys(L).find(id=>L[id].lodge===x)||placeOf("stay")||null;
  if(x==="hallway")return placeOf("stay")||null;
  if(["box","hauler","techbay","meeting","pontoon","medtent"].includes(x))return venue()||null;
  return null;
}
// What @shop is on this leg (S17): bay7 in Miami, the hauler on a US road leg, the box abroad.
const shopOf=(g=leg())=>!g||g.c==="mia"?"bay7":isUS(g.c)?"hauler":"box";
// A panel's backdrop, for drawing it: {kind:"place", c, id, n, pic} with the place's pictures from its pack (a guest pack
// included), {kind:"set", c:"tr", id, n, pic}, {kind:"black"}, or null.
function bg(x){
  if(!x||typeof x!=="string")return null;
  if(x==="black")return {kind:"black"};
  const place=(c,id)=>{const b=PK[c],pl=b&&b.city&&b.city.places&&b.city.places[id];
    return pl?{kind:"place",c,id,n:pl.n||id,pic:((b.art||{}).places||{})[id]||{}}:null};
  const set=id=>{const s=SETS[id]||((PK.tr||{}).sets||{})[id];
    return s||arr(T&&T.sets).includes(id)?{kind:"set",c:"tr",id,n:(s&&s.n)||id,pic:(((PK.tr||{}).art||{}).sets||{})[id]||{}}:null};
  if(x==="@shop"){const s=shopOf();return s==="bay7"?place("mia","bay7"):set(s)}
  const m=/^([a-z]{2,3}):(.+)$/.exec(x);
  if(m)return place(m[1],m[2]);
  if(x[0]==="@"){const id=resolve(x);return id?place(S.c,id):null}
  if(L[x])return place(S.c,x);
  return set(x);
}

// ---------- money ----------
// A charge in clean money. What cannot be paid goes on credit (Bay 7's rent to bay7Due, the rest to credit), so travel is
// always possible (GDD 5.1: Rory drives to Havasu on credit if he must). money.js may replace HOOK.pay.
function pay0(n,what){
  n=Math.round(n||0);if(n<=0)return 0;
  const p=Math.min(S.cash,n),rest=n-p;S.cash-=p;
  if(rest){if(what==="bay7")S.bay7Due=(S.bay7Due||0)+rest;else S.credit=(S.credit||0)+rest;log(what+": "+$$(rest)+" on credit.")}
  return n;
}
HOOK.pay=(n,what)=>pay0(n,what);

// ---------- the trip ----------
// Up to four people for a question: met, not done with you, in P; those with a claim first, then by bond.
const asks=pred=>Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&stage(k)>=0&&pred(k))
  .sort((a,b)=>(claimOf(b)-claimOf(a))||(pp(b).b-pp(a).b)).slice(0,4);
const stayAt=()=>placeOf("stay")||S.at;
function stepTo(st){S.trip.st=st;save();trip()}
function trip(){
  const t=S.trip;if(!t)return;
  const g=legById(t.g),n=legById(t.n);
  if(!g||!n){S.trip=null;return}
  ({who:tripWho,choose:tripChoose,bill:tripBill,fly:tripFly,gap:tripGap,in:tripIn}[t.st]||tripIn)(g,n,t);
}
function tripWho(g,n){
  const ks=g.kind==="home"&&g.c==="mia"&&!byRoad(g,n)?asks(k=>(P[k].c==="mia"||P[k].c==="tr")&&HOOK.inTown(k)):[];
  if(!ks.length)return stepTo("choose");
  const ask=k=>()=>{fxDo(k,{sp:5,b:3});for(const o of claims())if(o!==k&&P[o])fxDo(o,{jl:5});S.trip.drv=k;log(P[k].n+" drives you to the airport.");stepTo("choose")};
  cut("Who drives you to the airport?",[{bg:stayAt(),who:[],cap:"The bags are by the door."}],
    [...ks.map(k=>[P[k].n,ask(k)]),["Get a cab",()=>stepTo("choose")]],{src:"road:who"});
}
function tripChoose(g,n,t){
  if(!roadLeg(n)){t.lodge=arr(n.lodge)[0]||"home";return stepTo("bill")}
  const nights=n.days||7,LO=(T.lodging||{});
  const lodge=()=>{
    const tiers=arr(n.lodge).filter(x=>LO[x]);
    if(tiers.length<2){t.lodge=tiers[0]||arr(n.lodge)[0]||"crewmotel";return stepTo("bill")}
    const low=Math.min(...tiers.map(x=>LO[x].night||0));
    cut("Where do you stay?",[{bg:"teamhotel",who:[],cap:nights+" nights in "+townName(n.c)+"."}],
      tiers.map(x=>{const c=(LO[x].night||0)*nights;return [LODGE[x]+" · "+$$(LO[x].night||0)+" a night · "+$$(c),()=>{t.lodge=x;stepTo("bill")},c>S.cash&&(LO[x].night||0)>low]}),{src:"road:lodge"});
  };
  if(n.rental&&!t.fr)return cut("Freight or a rental?",[{bg:"@shop",who:[],cap:"Ship your own ski, or rent one there (turning a touch worse until Wrench 3)."}],
    [["Ship your ski · "+$$(n.freight||0),()=>{t.fr="freight";lodge()}],["Rent a ski there · "+$$(n.rental),()=>{t.fr="rental";lodge()}]],{src:"road:freight"});
  t.fr=t.fr||"freight";lodge();
}
const LODGE={crewmotel:"The crew motel",teamhotel:"The team hotel",niceplace:"The nice place",hauler:"The hauler",home:"Home"};
// The bill for the next leg, charged once (t.paid) even if the page is reloaded before boarding.
function billOf(g,n,t){
  const C=COST(),LO=(T.lodging||{}),out=[];
  if(n.kind==="race"){const f=t.fr==="rental"?n.rental:n.freight;if(f)out.push([t.fr==="rental"?"Rental ski":"Freight and tickets",f,"freight"])}
  const lo=LO[t.lodge];if(roadLeg(n)&&lo&&lo.night)out.push([LODGE[t.lodge]+", "+(n.days||7)+" nights",lo.night*(n.days||7),"lodging"]);
  if(n.kind==="race"&&C.entry)out.push(["Entry",C.entry,"entry"]);
  if(C.bay7)out.push(["Bay 7 for the leg",C.bay7,"bay7"]);
  return out;
}
function tripBill(g,n,t){
  const items=billOf(g,n,t);
  if(!t.paid){for(const [,c,w] of items)HOOK.pay(c,w);t.paid=1}
  t.bill=items.map(([w,c])=>w+" "+$$(c)).join(" · ");
  stepTo("fly");
}
function tripFly(g,n,t){
  const mode=modeOf(g,n),road=mode!=="fly",seam=t.seam&&SEAMDONE;
  const go=()=>{S.trip.st="gap";pq("depart:"+n.id);
    if(seam){S.left=g.id;const d=SEAMDONE;SEAMDONE=null;save();d()}else{save();trip()}};
  const panels=[];
  if(t.bill)panels.push({kind:"card",cap:t.bill+"."});
  if(mode==="ferry")panels.push({kind:"card",cap:"The night ferry to the mainland, the ski strapped down below."},{bg:"truckcab",who:[],cap:"Then the road north."});
  else if(road)panels.push({bg:"truckcab",who:[],cap:"The trailer behind you, the road ahead."});
  else panels.push({bg:"gate",who:[],cap:"The gate."},{bg:"plane",who:[],cap:"Wheels up."});
  cut(road?"The road":"The flight",panels,[[road?"Drive":"Board",go]],{src:"road:fly"});
}
function tripGap(g,n,t){
  BUSY=1;
  const days=t.gapd?0:gapDays(g,n);
  if(!days)return stepTo("in");
  gapRun(g,days,()=>{t.gapd=1;stepTo("in")},t);
}
// The weeks between legs: living costs, heat decay for each day, the packages' gap hooks, one panel, then the call.
// What it changes happens once (t.gp), even if the page is reloaded on its panel.
function gapRun(g,days,then,t){
  if(!t.gp){t.gp=1;const C=COST();
    // Whole weeks, to the nearest (at least one), so the charge agrees with the gap's words ("Two weeks." for 16 days).
    if(C.living)HOOK.pay(Math.max(1,Math.round(days/7))*C.living,"living");
    const heat=DAY_HOOKS.find(h=>h.name==="heat");if(heat)for(let i=0;i<days;i++)heat.f();
    if(S.desc&&S.dn+days-S.desc.dn>=((((T&&T.rules)||{}).heat||{}).descDays||7))S.desc=null;
    for(const h of GAP_HOOKS)h(days);
    pq("gap:"+g.id);save()}
  const ks=asks(k=>!S.pp[k].trav);
  const call=k=>()=>{fxDo(k,{b:5,sp:3});pp(k).cx=S.dn;log("You called "+P[k].n+" most.");then()};
  const txt=g.gap||days+" days.";
  cut(txt,[{kind:"card",cap:txt},...(ks.length?[{kind:"phone",who:[],cap:"Who did you call most?"}]:[])],
    ks.length?[...ks.map(k=>[P[k].n,call(k)]),["Nobody, really",then]]:[["Go on",then]],{src:"road:gap"});
}
function tripIn(g,n,t){
  BUSY=1;t.st="in";save();
  const from=g.c;
  if(n.c!==from&&n.kind!=="epi")packOut(from);
  packIn(n.c).then(()=>arrive(g,n,t),()=>{
    log("The next town could not be loaded.");
    modal("No connection","<p>The next town could not be loaded. Try again with a connection.</p>",[["Try again",()=>trip()]],1);
  });
}
async function arrive(g,n,t){
  S.li=legs().indexOf(n);S.leg=n.id;S.c=n.c;S.dn=Math.max(S.dn,legStart(n));S.sl=0;S.wd=1;S.left="";S.hub=null;PLAY="";
  S.lodge=t.lodge||arr(n.lodge)[0]||"home";S.rental=t.fr==="rental"?1:0;
  if(lateLeg(n))await guestAll();
  S.at=placeOf("stay")||S.at;
  for(const k of (typeof claimsK==="function"?claimsK():claims()))pp(k).cx=S.dn;
  S.trip=null;BUSY=0;
  if(n.kind==="epi")S.pend=S.pend.filter(e=>e!=="recap");
  else{pq("arrive:"+n.id);if(n.c==="mia"&&g.c!=="mia")pq("home")}
  S.ph=phase();slotHooks();slotStart();render();
}

// ---------- legCheck ----------
// Runs after every slot (clock.js slotEnd). A trip under way carries on; a leg whose last day is over starts one, unless
// its depart seam is still to come: then a departure weeks away is reached through the gap first.
function legCheck(){
  const g=leg();if(!g||S.over||BUSY)return;
  const t=S.trip;
  if(t){if(t.g!==g.id){S.trip=null}else{if(t.pre)preGap(g,nextLeg(g),departOf(g));else if(!(t.seam&&TRIP.indexOf(t.st)<TRIP.indexOf("gap")))trip();return}}
  const n=nextLeg(g);
  // The End of the Dock is the season's last scene (GDD 4.5, tech 2.2): once it has played, the story cuts straight to the
  // epilogue, with no flight, no charges, no gap question, and no slot or day hooks in between.
  const ed=seamsOf(g).find(x=>x.v==="!enddock");
  if(ed&&S.bt[slotKey(g,ed.wd,ed.slot)]!=null&&n&&n.kind==="epi"){S.trip={g:g.id,n:n.id,st:"in",epi:1};BUSY=1;return trip()}
  if(S.dn<=legEndDn(g))return;
  const d=departOf(g);
  if(d&&S.bt[d.key]==null&&S.dn<=d.dn){
    if(S.dn<d.dn&&n){S.trip={g:g.id,n:n.id,st:"who",seam:1,gapd:1,pre:1};preGap(g,n,d)}
    return;
  }
  if(!n){S.over=S.over||"season";return}
  // The epilogue is a plain cut (its content is epi.js's): no flight, no bill, no gap question.
  S.trip=n.kind==="epi"?{g:g.id,n:n.id,st:"in",epi:1}:{g:g.id,n:n.id,st:"who"};BUSY=1;trip();
}
// L2: the gap comes before the departure; then the clock jumps to the depart slot and the seam plays there.
function preGap(g,n,d){
  const t=S.trip;if(!n||!d){t.pre=0;return}
  BUSY=1;
  gapRun(g,Math.max(0,d.dn-S.dn),()=>{t.pre=0;BUSY=0;S.dn=Math.max(S.dn,d.dn);S.sl=Math.max(0,slotIdx(d.slot));S.wd=wdNow();
    S.ph=phase();slotHooks();slotStart();render()},t);
}
// The depart seam on a Miami leg: who drives you, the choices, the bill and the flight, all inside its slot; the gap and
// the arrival follow when the slot ends (legCheck).
SEAM.depart=o=>{
  const g=o.g,n=nextLeg(g);
  if(!n)return o.done();
  if(!S.trip||S.trip.g!==g.id)S.trip={g:g.id,n:n.id,st:"who",seam:1};
  S.trip.seam=1;
  if(TRIP.indexOf(S.trip.st)>=TRIP.indexOf("gap")){S.left=g.id;return o.done()}
  SEAMDONE=o.done;trip();
};
// Home-leg arrival fallback when a Miami return leg (L2, L4, L7) has no dedicated 1m pack beat.
SEAM["!arrive"]=o=>{
  const copy={
    L2:["Home for December","Miami air hits warm out of the terminal. Five days home before Christmas, with Bay 7 and Chela's table waiting."],
    L4:["Back on the bay","Long flight home from Pattaya. The salt air feels familiar and the ski is waiting back at Bay 7."],
    L7:["Home before Europe","Back in Miami with Daytona still in your shoulders. One short week at home before the tour heads to Europe."]
  };
  const [title,cap]=copy[o.g.id]||["Back in "+townName(o.g.c),"You drop the bags and catch your breath before the week begins."];
  cut(title,[{bg:stayAt(),who:[],cap}],[["Go on",o.done]],{src:o.v+":"+o.g.id});
};
EV.trip=()=>legCheck();
EV.depart=()=>evFire("travel");
EV.gap=()=>evFire("gap");

// ---------- fly-outs ----------
// fly:"now" or "next": k flies out to this race leg or the next one, on a ticket priced by where it is (domestic,
// Caribbean or far), arriving Thursday evening (wd4, S5). Meeting them at arrivals is a promise for that evening.
function flyOut(k,v){
  if(!P[k])return null;
  // Arrivals are Thursday evening: a booking for this leg on or after that slot is for the next race leg instead, and
  // with none left it is refused, so no promise is ever made that is already overdue or missed.
  const eve=Math.max(0,slotIdx("e")),n4=SL().length,late=x=>now()>=(legStart(x)+3)*n4+eve;
  let i=v==="now"&&leg()&&leg().kind==="race"&&!late(leg())?S.li:legs().findIndex((x,j)=>j>S.li&&x.kind==="race"&&!late(x));
  const g=legs()[i];
  if(!g){log(P[k].n+" can't fly out: there is no race left to fly to.");return null}
  const C=COST().flyout||{},cls=g.c==="mia"||isUS(g.c)?"dom":isCarib(g.c)?"car":"far";
  HOOK.pay(C[cls]||0,"ticket");
  const from=Math.max(S.dn,legStart(g)+3);
  S.fly[k]={leg:g.id,from,to:legEndDn(g),cls};
  S.prom=S.prom.filter(p=>p.id!=="fly:"+k);
  S.prom.push({id:"fly:"+k,k,at:null,due:from*n4+eve,what:"to meet "+P[k].n+" at arrivals"});
  log(P[k].n+" flies out to "+townName(g.c)+".");
  return S.fly[k];
}
FX.fly=(v,k)=>{flyOut(k,v)};
slotHook(4,"flyin",()=>{for(const [k,f] of Object.entries(S.fly))if(f.leg===S.leg&&S.dn===f.from&&slotId(S.sl)==="e"&&!f.met)pq("flyin:"+k)});
EV.flyin=k=>{
  const f=S.fly[k];if(!f||!P[k]||f.met)return;
  cut("Arrivals",[{bg:"gate",who:[[k,"up"]],cap:P[k].n+" comes through the doors."}],
    [["Meet "+P[k].n,()=>{f.met=1;promiseKept("fly:"+k);if(S.pp[k])pp(k).cx=S.dn}],["Let them find their own way",()=>{f.met=1}]],{src:"flyin:"+k,k});
};

HOOK.legCheck=()=>legCheck();
HOOK.packIn=(c,o)=>packIn(c,o);
HOOK.resolve=x=>resolve(x);
HOOK.bg=x=>bg(x);

// Test hooks for tests/packs.mjs, only when the page asked for them.
if(window.__tourTest)window.__tourRoad={packIn,packOut,guestAll,fetchPack,keepKeys,keepersOf,resolve,bg,shopOf,legCheck,flyOut,billOf,
  departOf,gapDays,modeOf,RD,GUEST,GAP_HOOKS,trip:()=>trip(),busy:()=>BUSY};
