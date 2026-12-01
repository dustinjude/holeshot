// Holeshot: Plate One, the story side. One closure of its own, built to js/tour.js, so its names stay out of the racing
// game's scope. It reaches the racing only through window.HS (src/game/bridge.js). The page supplies <div id="tour"> and
// <template id="tourT">. build.mjs joins each part of the story into this file at its own //@name line, in the order of
// docs/tour/tech.md 1.3, so every part shares one scope.
//
// This file is the kernel's frame: the save S, the content tables the packs fill, the dialog queue (modal and draw),
// render, the click router, did1, the adults-only gate and the window.CITY contract with the racing page.
//
// How later parts plug in. The kernel calls what a later package owns through HOOK (below), the event table EV
// (events.js), the condition and effect tables WHEN and FX (folk.js), the seam table SEAM and the hook lists DAY_HOOKS and
// SLOT_HOOKS (clock.js). Each has a working stand-in, so the kernel plays on its own; a package replaces an entry by
// assigning it (HOOK.cut=playCut, FX.sp=sparkFx, EV.leak=confront, SEAM.moto1=motoOne), never by redefining a kernel
// function. A later file joins in by turning its placeholder line below into a marker line (drop the note in brackets).
(()=>{
const host=document.getElementById("tour"),root=host.attachShadow({mode:"open"});
root.appendChild(document.getElementById("tourT").content.cloneNode(true));
const HS=window.HS;
const $=id=>root.getElementById(id);
// The hash of every content pack, filled in by the build, so a changed pack is fetched fresh.
const PACKV={"tr":"f71cbfb32b","mia":"690c22b866","epi":"d839d2d9ee"};

// Saved settings and the save go through try/catch, because localStorage can throw in a private window or with site data
// blocked. The game is still playable then; it just forgets.
const load=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const store=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const adult=()=>load("tour.adult")==="1";
const KEY="tour1";

// Small helpers every part uses.
const cl=(v,a=0,b=100)=>Math.max(a,Math.min(b,v)),r=()=>Math.random(),pick=a=>a[Math.floor(r()*a.length)];
const arr=x=>x==null?[]:Array.isArray(x)?x:[x],inr=(v,a)=>Array.isArray(a)?a.includes(v):v===a;
const $$=n=>(n<0?"-$":"$")+Math.abs(Math.round(n)).toLocaleString("en-US");
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);

// ---------- content ----------
// T is tour.json. PK holds every loaded pack by code; EPI is packs/epi.json (always loaded). P is everyone loaded, each
// with c, the pack they belong to; LN their lines. L, ACTS, DATES and STREET are the current town's tables, and SETS the
// travel sets from tr. folk.js rebuilds its indexes (index()) whenever a pack comes or goes.
let T=null,EPI=null,CITY0={},L={},ACTS=[],DATES={},STREET=[],SETS={};
const PK={},P={},LN={};
let READY=0,BUSY=0;

// What later packages plug in, with the kernel's stand-ins. Each entry says who replaces it.
const HOOK={
  cut:(t,panels,end,o)=>cut0(t,panels,end,o),   // K4 cut.js: the cutscene player (tech 4.11)
  draw:(t,x,ch,o)=>draw0(t,x,ch,o),             // K4: draws one dialog
  shut:()=>{const m=$("kmodal");if(m)m.hidden=true},
  isOpen:()=>{const m=$("kmodal");return !!m&&!m.hidden},
  render:()=>here0(),                           // K4 ui.js: the five tabs and the top bar
  toast:list=>{TOAST=list;if(S&&S.made&&READY)HOOK.render()},   // K4: the pop-ups after a tap
  tok:(s,k)=>tok0(s,k),                         // K3 tokens.js: pronoun and player tokens, as plain text (callers escape)
  castOf:k=>cast0(k),                           // K3 people.js: castings
  where:k=>where0(k),present:at=>present0(at),inTown:k=>inTown0(k),   // K3 people.js (stand-ins in folk.js)
  resolve:x=>resolve0(x),                       // K2 road.js: @role, @shop, <c>:<place> and travel sets to a place
  legCheck:()=>legCheck0(),                     // K2 road.js: departure, gaps, charges, packIn (tech 4.4)
  packIn:c=>packIn0(c),                         // K2 road.js
  ride:(spec,done)=>{log("(A ride: "+(spec&&spec.mode||"practice")+". The racing joins the story with race.js.)");done&&done()},   // K5
  tone:(k,tone)=>tone0(k,tone),                 // K3 love.js: what a tone does to spark
  heartOk:(k,c)=>heartOk0(k,c),                 // K3 love.js: whether a ♥ choice shows
  talk:null,                                    // K8 talk.js: "Say something in your own words"
};

// ---------- the save ----------
// tech 4.1. pp(k) is made on first use, so people from packs loaded later get a record when they are first touched.
// The kernel adds: hub (a hub in progress), sst (the last slot whose hooks ran), drunk (drink chosen tonight), hap (today's
// local happening), owed (a fixed slot whose choice is made but whose scene is not over), d0 (the morning snapshot), hearts (♥ choices made today), aseq (the absolute slot count).
const fresh=()=>{const R=(T&&T.rules)||{},st=R.start||{},g=legs()[0]||{id:"L0",c:"mia",from:"2026-11-01"};return {v:1,seed:Math.floor(r()*1e9),made:0,
  me:{first:"Dustin",last:"Charrier",num:40,liv:{hull:"#1b5fd1",trim:"#f5c518",slash:"#ffffff",plate:"#ffffff",gear:["#1b5fd1","#f5c518"]},eye:"everyone"},
  dn:dnOf(g.from),sl:0,li:0,leg:g.id,c:g.c,wd:1,at:"",lodge:"home",ph:"home",
  en:80,mood:60,sk:{ride:0,wrench:0,charm:0,fit:0,flow:0},hung:0,banged:0,wear:0,spare:0,rental:0,
  cash:st.cash!=null?st.cash:6200,dirty:0,debt:{boyd:0,fav:0,since:null,vos:0},roof:0,wash:{},claims:[],bay7Due:0,parts:[],c14:0,
  heat:0,lheat:{},desc:null,case:0,pin:null,impound:0,
  fol:st.fol!=null?st.fol:2400,clip:null,clips:[],press:[],ep:[],spm:st.spm!=null?st.spm:50,spon:{},mus:{rep:0,tracks:[],label:"",shows:[]},
  rv:{},res:{},tab:{},seq:0,edge:[],rform:{},fear:{},band:null,bets:[],
  pp:{},cast:{},f:{},bt:{},se:{},sec:[],ult:[],prom:[],inbox:[],calls:[],keeps:[],cards:[],side:"",
  adr:0,fly:{},trav:"",hv:[],visited:[],bl:[],log:[],pend:[],cut:null,irq:0,over:0,fin:null,seen1:{},
  hub:null,owed:null,sst:-1,drunk:0,hap:null,d0:null,hearts:{dn:-1,n:0},holder:"",side1:{},qhold:0,runs:[],shows:0,news:[]}};
let S=null;
function loadSave(){
  try{const o=JSON.parse(load(KEY));if(o&&o.v===1){const f=fresh();for(const k in o)f[k]=o[k];return f}}catch(e){}
  return null;
}
const save=()=>{if(S)store(KEY,JSON.stringify(S))};
const mkp=k=>({b:5,t:50,cap:100,met:0,seen:-1,mood:"flat",sp:(P[k]&&P[k].sp0)||0,jl:0,wo:0,st:0,excl:0,hid:0,trav:0,taken:0,cx:-1,
  bid:[0,0],lied:0,told:0,prom:null,ult:null,wait:null,cs:[],dv:[],gl:-1,chat:-1,know:0,mem:[],scar:0,epi:null});
const pp=k=>S.pp[k]||(S.pp[k]=mkp(k));
const log=t=>{S.log.unshift({d:S.dn,s:S.sl,x:String(t)});S.log.length=Math.min(S.log.length,60)};
// The backlog (tech 4.11): what a skipped scene was about, kept to 200 lines.
const blog=t=>{S.bl.push(String(t));if(S.bl.length>200)S.bl.splice(0,S.bl.length-200)};

// ---------- packs ----------
// A pack is fetched from packs/<c>.json (the service worker has it offline), with its build hash so a changed pack is never
// served stale. packAdd registers what it holds; town(c) makes it the current town. K2's packIn builds on these.
async function getJSON(u){const res=await fetch(u);if(!res.ok)throw new Error(u+" "+res.status);return res.json()}
async function packGet(c){
  if(PK[c])return PK[c];
  const v=PACKV&&PACKV[c];
  const b=await getJSON("packs/"+c+".json"+(v?"?v="+v:""));
  packAdd(c,b);return b;
}
function packAdd(c,b){
  PK[c]=b;
  if(c==="epi")EPI=b;
  else{for(const [id,p] of Object.entries(b.people||{}))P[id]=Object.assign({},p,{id,c});
    for(const [id,l] of Object.entries(b.lines||{}))LN[id]=l;
    if(c==="tr")SETS=b.sets||{}}
  index();
}
// Drops a town's people and lines, keeping their saved records. K2 keeps followers and hv_ holders (tech 4.4).
function packDrop(c,keep=[]){
  for(const id in P)if(P[id].c===c&&!keep.includes(id)){delete P[id];delete LN[id]}
  delete PK[c];index();
}
function town(c){
  const b=PK[c]||{};CITY0=b.city||{};L=CITY0.places||{};ACTS=arr(CITY0.acts);
  DATES=Object.assign({},c==="mia"&&b.plans||{},CITY0.dates||{});STREET=arr(b.street);
  if(CITY0.accent)host.style.setProperty("--accent",CITY0.accent);
  if(!L[S.at])S.at=placeOf("stay")||Object.keys(L)[0]||"";
  if(!S.visited.includes(c))S.visited.push(c);
}
async function packIn0(c){await packGet(c);town(c)}

// ---------- dialogs ----------
// One dialog at a time; anything asked for while one is open waits in MQ. lock clears the queue (a scene that must play
// next). o, when given, is a picture panel (tech 4.11). A choice is [label, what it does, disabled].
let MQ=[],TOAST=[],XA=[],AA=[];
const open=()=>HOOK.isOpen();
function modal(t,x,ch,lock,o){
  if(S&&S.over&&!lock)return;
  if(lock)MQ=[];else if(open()){MQ.push([t,x,ch,o]);return}
  draw(t,x,ch,o);
}
function draw(t,x,ch,o){modal.cur=[t,x,ch,o];modal.ch=ch||[];HOOK.draw(t,x,modal.ch,o)}
// The kernel's own dialog, a stand-in until K4's screens: a title, the panel's place and shot as words, the text, buttons.
function draw0(t,x,ch,o){
  let m=$("kmodal");
  if(!m){m=document.createElement("div");m.id="kmodal";m.className="kmodal";m.setAttribute("role","dialog");$("app").appendChild(m)}
  const pic=o&&o.bg?`<p class="kpic">${esc(o.bg==="black"?"":placeName(o.bg))}${o.kind&&o.kind!=="photo"?" · "+esc(o.kind):""}</p>`:"";
  m.innerHTML=`<div class="ksheet"><h3>${esc(t)}</h3>${pic}<div class="kbody">${x||""}</div><div class="kacts">${ch.map((c,i)=>`<button type="button" class="alt" data-ch="${i}"${c[2]?" disabled":""}>${esc(c[0])}</button>`).join("")}</div></div>`;
  m.hidden=false;
}
// The words of a panel, its variant chosen (tech 2.5 v), tokens filled, then escaped. HOOK.tok returns plain text, and
// everything it returns is escaped here afterwards, so a token's expansion (the player's name, a town's name) can never
// carry markup into the page, whoever writes tok.
function panelText(pn,k){
  pn=vary(pn,k);const t=[];
  if(pn.cap)t.push(`<p class="cap">${esc(HOOK.tok(pn.cap,k))}</p>`);
  for(const [w,x] of arr(pn.say))t.push(`<p class="say"><b>${esc(w==="you"?"You":P[w]?P[w].n:w)}</b> ${esc(HOOK.tok(x,k))}</p>`);
  return t.join("");
}
function vary(pn,k){
  for(const v of arr(pn.v))if(whenOk(k,v.when)){const o=Object.assign({},pn);if(v.cap!=null)o.cap=v.cap;if(v.say!=null)o.say=v.say;return o}
  return pn;
}
// Plays panels one dialog each, with Skip and Next; the last carries the choices (end), or a single "Go on". S.cut keeps
// the scene and panel so K4 can resume it after a reload. Skip writes o.summary to the backlog.
function cut(t,panels,end,o){return HOOK.cut(t,panels,end,o||{})}
function cut0(t,panels,end,o){
  panels=arr(panels).filter(Boolean);
  const fin=end&&end.length?end:[["Go on",0]];
  if(!panels.length){modal(t,"",fin,o.lock);return}
  const run=i=>{const pn=panels[i],last=i===panels.length-1,k=pn._k||o.k||null;
    S.cut={src:o.src||t,i};
    const ch=last?fin.map(c=>[c[0],()=>{S.cut=null;c[1]&&c[1]()},c[2]]):[["Skip",()=>{if(o.summary)blog(o.summary);run(panels.length-1)}],["Next",()=>run(i+1)]];
    modal(t,panelText(pn,k),ch,i===0&&o.lock,pn)};
  run(0);
}
const placeName=x=>{const at=String(x).split(":").pop();return (L[at]&&L[at].n)||(SETS[at]&&SETS[at].n)||at};

// ---------- the screen ----------
// render runs the pending events while no dialog is open (tech 4.10), saves, and draws. The kernel's stand-in screen is
// Here only: the clock, the Next line, who is here, what you can do, where you can go, "Skip to …" and Free play.
let GL=null;
function render(){
  if(!READY||!S){show();return}
  while(!open()&&!S.over&&!BUSY&&S.pend.length)dispatch(S.pend.shift());
  save();GL=null;if(S.made)HOOK.render();show();
}
function here0(){
  let v=$("kview");
  if(!v){v=document.createElement("section");v.id="kview";v.className="scr";$("app").appendChild(v)}
  XA=[];AA=[];
  const x=fn=>(XA.push(fn),XA.length-1);
  const g=leg(),nf=nextFixed(),here=HOOK.present(S.at);
  const b=(lab,attr,dis)=>`<button type="button" class="alt" ${attr}${dis?" disabled":""}>${esc(lab)}</button>`;
  const h=[`<p class="eyebrow">${esc(clockLine())}</p>`,`<p class="kline">${esc($$(S.cash))} · energy ${Math.round(S.en)}</p>`];
  if(BUSY){h.push(`<p class="lede">On the way…</p>`);v.innerHTML=h.join("");return}
  if(nf)h.push(`<p class="kline">Next: ${esc(nf.label)}${g&&g.kind==="race"?" · "+daysToLine()+" days to the line":""}</p>`);
  if(S.log[0])h.push(`<p class="lede">${esc(S.log[0].x)}</p>`);
  if(TOAST.length)h.push(`<p class="kline">${esc(TOAST.join(" · "))}</p>`);
  for(const k of here)h.push(b("Talk to "+P[k].n,`data-who="${k}"`));
  for(const a of placeActs(S.at)){AA.push(a);h.push(b(a.label+(a.sub?" · "+a.sub:""),`data-a="${AA.length-1}"`,!a.ok))}
  h.push(b("Rest",`data-x="${x(()=>rest())}"`));
  for(const m of S.inbox)if(TEXTS[m.id])h.push(b("Text from "+(P[TEXTS[m.id].k]||{n:"?"}).n,`data-x="${x(()=>showText(m.id))}"`));
  if(nf)h.push(b("Skip to "+nf.label,`data-x="${x(()=>skipTo())}"`));
  for(const id in L)if(id!==S.at)h.push(b("Go to "+L[id].n,`data-go="${id}"`));
  h.push(`<button type="button" class="alt" id="free">Free play</button>`);
  v.innerHTML=h.join("");
}
// One screen at a time: the gate until the player has said they are an adult, the title screen until a season is
// running, the story after.
function show(){
  const on=adult(),live=on&&READY&&S&&S.made;
  $("gate").hidden=on;$("home").hidden=!on||!!live;
  const v=$("kview");if(v)v.hidden=!live;
  let go=$("begin");
  if(on&&!go){go=document.createElement("button");go.type="button";go.id="begin";go.className="go";$("free").before(go)}
  if(go){go.hidden=!READY;go.textContent=S&&S.made?"Continue the season":"Start the season"}
}
// Every tap that does something is wrapped in a before and after snapshot, so what it changed can pop up (HOOK.toast).
const snap=()=>{const o={cash:S.cash,dirty:S.dirty,en:Math.round(S.en),mood:Math.round(S.mood),heat:S.heat,fol:S.fol,pp:{}};
  for(const k in S.pp)if(S.pp[k].met&&P[k])o.pp[k]=[Math.round(S.pp[k].b),Math.round(S.pp[k].t)];return o};
function deltas(a,b){
  const o=[],d=(n,x,y,f=String)=>{if(Math.round(y-x))o.push(n+" "+(y>x?"+":"")+f(Math.round(y-x)))};
  d("Cash",a.cash,b.cash);d("Dirty",a.dirty,b.dirty);d("Energy",a.en,b.en);d("Mood",a.mood,b.mood);d("Heat",a.heat,b.heat);d("Followers",a.fol,b.fol);
  for(const k in b.pp){const x=a.pp[k]||[b.pp[k][0],b.pp[k][1]];d(P[k].n+" bond",x[0],b.pp[k][0]);d(P[k].n+" trust",x[1],b.pp[k][1])}
  return o;
}
const did1=fn=>{const a=snap();fn();render();HOOK.toast(deltas(a,snap()))};

// ---------- taps ----------
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t)return;
  if(t.id==="adult"){store("tour.adult","1");return boot()}
  if(t.id==="racing"||t.id==="free")return CITY.leave();
  if(t.dataset.ch!=null){const f=modal.ch[+t.dataset.ch];if(!f||f[2])return;HOOK.shut();
    return did1(()=>{f[1]&&f[1]();if(!open()&&MQ.length&&!(S&&S.over))draw(...MQ.shift())})}
  if(open()||!READY||BUSY)return;
  if(t.id==="begin")return did1(begin);
  if(t.dataset.go!=null)return did1(()=>go(t.dataset.go));
  if(t.dataset.who!=null)return did1(()=>talkTo(t.dataset.who));
  if(t.dataset.a!=null){const a=AA[+t.dataset.a];if(a&&a.ok)return did1(a.fn)}
  if(t.dataset.x!=null){const f=XA[+t.dataset.x];if(f)return did1(f)}
});

// ---------- start ----------
// The content loads after the gate: tour.json, the always-loaded packs (tr, mia, epi) and the town the save is in. If
// the packs cannot be fetched, the title screen stays up with Free play.
async function boot(){
  show();if(READY||boot.on)return;boot.on=1;
  try{
    T=await getJSON("packs/tour.json");
    for(const c of ["tr","mia","epi"])try{await packGet(c)}catch(e){}
    S=loadSave()||fresh();
    await HOOK.packIn(S.c).catch(()=>{});
    READY=1;
    if(HS&&HS.wallet)HS.wallet(()=>S.cash,v=>{S.cash=Math.max(0,Math.round(v));save()});
    if(S.made)resume();
  }catch(e){READY=0}
  boot.on=0;render();
}
// After a reload: a slot whose fixed scene was cut short after its choice (S.owed) is finished, with any time its choice
// passed; otherwise the slot starts again, and a fixed scene whose choice was never made plays again. K4 may resume the
// scene's own panels from S.cut before this.
function resume(){
  const o=S.owed;
  if(!o)return slotStart();
  S.owed=null;S.cut=null;ADV.n=o.n||0;ADV.sleep=o.sleep||0;
  log("The scene was cut short. The day goes on.");
  afterScene(1);
}
// A new season starts on the first leg's first morning. K7's opening (open.js) takes over day 1 once it lands.
function begin(){
  if(!S.made){S.made=1;S.d0=snap();log("Day one of the season.");save();slotStart()}
  else slotStart();
}

// The contract with the racing page (shell.js and bridge.js): while the story is on screen window.CITYON is true and the
// race neither runs nor draws. leave() hides the story and shows free play's setup; enter() brings the story back, and is
// what free play's "Back to the tour" button calls.
const CITY=window.CITY={
  enter(){HS.city(true);host.hidden=false;render();host.scrollTop=0;},
  leave(){host.hidden=true;HS.city(false);}
};

// The kernel's own few styles, for its stand-in screen and dialog; K4's tour.css replaces them.
{const st=document.createElement("style");st.textContent=`.kmodal{position:fixed;inset:0;display:grid;align-items:end;background:#000a;z-index:5}.kmodal[hidden]{display:none}
.ksheet{max-width:560px;margin:0 auto;width:100%;background:var(--bg);border-top:2px solid var(--accent);padding:16px 16px max(16px,env(safe-area-inset-bottom,0px))}
.ksheet h3{margin:0 0 8px;font:400 20px Bungee,sans-serif}.kpic{color:var(--mute);margin:0 0 8px;font-size:13px}.kline{margin:0 0 10px;color:var(--mute)}
.kbody p{margin:0 0 10px}`;root.appendChild(st)}

// ---------- the clock ----------
// Joined into tour.js at //@clock (docs/tour/tech.md 4.2, 4.3). Time is days and slots. dn counts days since tour.json's
// epoch (1 Nov 2026, a Sunday, so the weekday is dn % 7). A day has four slots, Morning, Afternoon, Evening and Night, at
// the anchor hours 8, 13, 18 and 22; hours exist only for schedules and the light in photographs (S7).
//
// A slot starts (slotStart): its hooks run, then a fixed item plays if the week or a pack puts one there; otherwise it is a
// free slot and Here offers the choices, with "Skip to …" naming the next fixed item. A slot ends (slotEnd) when what used
// it is over: energy is charged, the game saves, the clock moves on, and after Night comes sleep and the daily hooks.
// What uses a slot: talking to someone, a place action, a beat at a place, a date, a ride, resting. What does not: moving,
// the phone, texts, tabs.

const SL=()=>(T&&T.slots)||[["m","Morning",8],["a","Afternoon",13],["e","Evening",18],["n","Night",22]];
const slotId=i=>SL()[i][0],slotName=i=>SL()[i][1],slotHour=i=>SL()[i][2];
const slotIdx=s=>SL().findIndex(x=>x[0]===s);
const DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const dnOf=iso=>Math.round((Date.parse(iso+"T00:00:00Z")-Date.parse(((T&&T.epoch)||"2026-11-01")+"T00:00:00Z"))/864e5);
const dow=(dn=S.dn)=>((dn%7)+7)%7;
// The absolute slot, for comparing times across days.
const now=()=>S.dn*SL().length+S.sl;
const legs=()=>(T&&T.legs)||[];
const leg=()=>legs()[S.li]||null;
const legStart=g=>dnOf(g.from),legEndDn=g=>legStart(g)+(g.days||1)-1;
const wdNow=()=>{const g=leg();return g?S.dn-legStart(g)+1:1};
const hourNow=()=>slotHour(S.sl);
// Energy a slot spends, and what resting gives back (GDD 5.2: a slot costs 5 to 25).
const EN_SLOT=10,REST=15;

// The round: a race leg's stop + 1; a Miami leg counts as the round before it (tech 2.7 rnd).
function rnd(li=S.li){for(let i=li;i>=0;i--){const g=legs()[i];if(g&&g.kind==="race")return (g.stop||0)+1}return 0}
// The week of a leg as seams {wd, slot, v, story}: the template, with a leg's own depart moving its depart seam.
function seamsOf(g){
  const w=((T&&T.weeks)||{})[g.week]||{},out=[];
  for(const [k,v] of Object.entries(w)){const m=/^(\d+)([a-z])$/.exec(k);if(m&&typeof v==="string")out.push({wd:+m[1],slot:m[2],v,story:v[0]==="!"})}
  if(g.depart){const d=g.depart,wd=d.wd!=null?d.wd:d.date?dnOf(d.date)-legStart(g)+1:null;
    if(wd!=null){for(let i=out.length-1;i>=0;i--)if(out[i].v==="depart")out.splice(i,1);out.push({wd,slot:d.slot||"m",v:"depart",story:false})}}
  return out;
}
const seamAt=(g,wd,s)=>seamsOf(g).find(x=>x.wd===wd&&x.slot===s)||null;
// The first moto's day of a race leg, for the race-day phase and the days to the start line.
function firstMotoWd(g){let w=null;for(const s of seamsOf(g))if(["moto1","moto3","moto","crown"].includes(s.v)&&(w==null||s.wd<w))w=s.wd;return w}
function phase(){
  const g=leg();if(!g)return "home";
  if(g.kind==="epi")return "epi";
  if(S.gapping)return "gap";
  if(g.kind!=="race")return "home";
  if(S.res[g.id]&&S.res[g.id].done)return "post";
  const m=firstMotoWd(g);return m!=null&&S.wd>=m?"raceday":"week";
}
// Days to the next start line: the first moto of this race leg, or of the next one.
function daysToLine(){
  for(let i=S.li;i<legs().length;i++){const g=legs()[i];if(g.kind!=="race")continue;const m=firstMotoWd(g);if(m==null)continue;
    const d=legStart(g)+m-1-S.dn;if(d>=0)return d}
  return 0;
}
const clockLine=()=>{const g=leg();return DOW[dow()]+" · "+slotName(S.sl)+" · "+(CITY0.n||(g&&g.c)||"")};

// ---------- hooks ----------
// The daily hooks run in order after sleep (tech 4.3), the slot hooks at the start of every slot, including the slots that
// "Skip to …" and passing time go through, so no clock is cheated. Each is {n, name, f}: a package adds its own with
// dayHook(n, name, f), and a name already there is replaced. The kernel's own: heat decay (1, a stand-in K6 replaces),
// mood drift (10), texts (11), folkDay (12) and the morning recap (13); calls ringing, the adrenaline window and haps.
const DAY_HOOKS=[],SLOT_HOOKS=[];
function hookAdd(list,n,name,f){const i=list.findIndex(h=>h.name===name);if(i>=0)list.splice(i,1);list.push({n,name,f});list.sort((a,b)=>a.n-b.n)}
const dayHook=(n,name,f)=>hookAdd(DAY_HOOKS,n,name,f),slotHook=(n,name,f)=>hookAdd(SLOT_HOOKS,n,name,f);
function slotHooks(){if(S.sst===now())return;S.sst=now();for(const h of SLOT_HOOKS){h.f();if(S.over)return}}
function dayHooks(){for(const h of DAY_HOOKS){h.f();if(S.over)return}}
dayHook(1,"heat",()=>{const R=(T.rules||{}).heat||{},d=R.decay||{},g=leg(),bars=lightBars();
  S.heat=cl(S.heat-(S.c==="mia"?(bars>=3?d.miami3??1:d.miami??3):d.away??2))});
dayHook(10,"mood",()=>{
  S.mood=cl(S.mood+(S.mood<50?2:S.mood>50?-2:0));
  for(const k in S.pp){const p=S.pp[k],ms=(P[k]&&P[k].moods)||["up","flat","flat","down"];if(p.mood!=="cold"||r()<.3)p.mood=pick(ms)}
});
dayHook(11,"texts",()=>{dawn();morning()});
dayHook(12,"folk",()=>folkDay());
dayHook(13,"recap",()=>pq("recap"));
slotHook(1,"calls",()=>callsDue());
slotHook(2,"adr",()=>{if(S.adr>0)S.adr--});
slotHook(3,"hap",()=>{});

// ---------- slots ----------
// SEAM holds the engine seams of the week templates by name (ride, dawn, bay7, meeting, quali, practice, hosp, pre, moto1,
// between, press, morning, moto2, moto, crown, moto3, moto4, depart): K5's race.js and K2's road.js fill it. A seam is
// called with {g, wd, slot, v, done}, and calls done() when it is over. A seam with no handler plays a stand-in card.
const SEAM={};
const SEAMNAME={ride:"Ride the course",dawn:"The dawn ride",bay7:"Bay 7",meeting:"The riders' meeting",quali:"Qualifying",practice:"Practice",
  hosp:"Sponsor hospitality",pre:"The pre-race beat",moto1:"Moto 1",between:"The pits",press:"The press scrum",morning:"Race morning",
  moto2:"Moto 2",moto:"The Island Run",crown:"The Crown motos",moto3:"Moto 3",moto4:"Moto 4",depart:"The flight"};
const slotKey=(g,wd,s)=>"#"+g.id+"|"+wd+"|"+s;
let PLAY="";
// The fixed item at a slot of the current leg: a hub still open, a fixed beat (its var group resolved), or the template's
// seam. A slot whose fixed item has played is marked in S.bt, so a reload never plays it twice.
function fixedAt(wd,sl){
  const g=leg();if(!g)return null;
  const s=slotId(sl),key=slotKey(g,wd,s);
  if(S.bt[key]!=null)return null;
  if(S.hub&&S.hub.dn===S.dn&&wd===wdNow()&&S.hub.slots.includes(s)&&S.hub.n<S.hub.max&&hubLeft().length)return {kind:"hub",key,b:BEAT[S.hub.id]};
  const b=fixedBeat(g.id,wd,s);if(b)return {kind:b.hub?"hubopen":"beat",key,b};
  const sm=seamAt(g,wd,s);if(sm)return {kind:"seam",key,v:sm.v,story:sm.story,g,wd,slot:s};
  return null;
}
const fixedNow=()=>{const it=fixedAt(wdNow(),S.sl);return it&&it.key===PLAY?null:it};
function fixedLabel(it){
  if(it.kind==="seam")return SEAMNAME[it.v]||(it.story?it.v.slice(1):it.v);
  return it.b.title||it.b.label||"the next scene";
}
function playFixed(it){
  PLAY=it.key;
  // The slot is marked filled as soon as a choice is made (playBeat's used), and S.owed says the slot is still to be
  // spent: a reload in the middle of a choice's then panels finishes the slot (boot) instead of playing the seam again.
  const done=()=>{S.bt[it.key]={d:S.dn,l:S.leg};S.owed=null;PLAY="";afterScene(1)};
  if(it.kind==="beat")return playBeat(it.b,{fixed:1,done,key:it.key});
  if(it.kind==="hubopen")return hubOpen(it.b,done,it.key);
  if(it.kind==="hub")return hubMenu(done,it.key);
  const f=SEAM[it.v];
  if(f)return f({g:it.g,wd:it.wd,slot:it.slot,v:it.v,done});
  // A seam nobody has built yet, or a story seam the pack has not filled: one card, so the week still runs.
  const t=fixedLabel(it);
  cut(t,[{kind:"card",cap:it.story?"(This story seam has no scene written yet.)":"("+t+" joins the story with a later package.)"}],[["Go on",done]],{src:it.key});
}
function slotStart(){
  if(!READY||!S||S.over||BUSY)return false;
  S.wd=wdNow();S.ph=phase();slotHooks();
  const it=fixedNow();
  if(it){playFixed(it);return true}
  return false;
}
// Ends the slot: o.en is the energy it cost (negative gives energy back, as resting does).
function slotEnd(o={}){
  S.en=cl(S.en-(o.en!=null?o.en:EN_SLOT));
  save();
  S.sl++;
  if(S.sl>=SL().length){S.sl=0;S.dn++;night()}
  S.wd=wdNow();
  HOOK.legCheck();
  if(!BUSY&&!S.over){S.ph=phase();slotHooks()}
}
const next=o=>{slotEnd(o);slotStart()};
// Sleep: energy back by the lodging tier, a drink last night is a hangover this morning, then the daily hooks.
function night(){
  const lo=((T.lodging||{})[S.lodge]||{}).en;S.en=cl(S.en+(lo!=null?lo:50));
  S.hung=S.drunk?1:0;S.drunk=0;S.hearts={dn:S.dn,n:0};
  dayHooks();
}
// Time passing inside a scene (the slots and sleep effects) waits in ADV until the scene is over, so nothing that happens
// overnight lands before the rest of the scene. afterScene(used) then spends the scene's own slot (used) and ADV.
const ADV={n:0,sleep:0};
function afterScene(used){
  const n=(used?1:0)+ADV.n,sl=ADV.sleep;ADV.n=0;ADV.sleep=0;
  if(sl){if(used)slotEnd();sleepNow();return}
  if(n)pass(n);
}
// n slots pass. It stops early at a fixed item, which then plays.
function pass(n,o){for(let i=0;i<n;i++){slotEnd(o);if(BUSY||S.over||(i<n-1&&fixedNow()))break}slotStart()}
// To the next morning, stopping at a fixed item on the way.
function sleepNow(){let g=99;while(S.sl!==0&&g--){slotEnd({en:0});if(BUSY||S.over||fixedNow())break}slotStart()}
// Resting spends the slot and gives energy back.
const rest=()=>{log("You rest.");next({en:-REST})};

// ---------- Skip to … ----------
// The next fixed item in this leg, as {abs, label}. "Skip to …" spends every free slot before it as rest, taking no offers;
// texts and calls still wait. It never skips past a promise due in between: it stops on that day and says why.
function nextFixed(){
  const g=leg();if(!g)return null;
  const n=SL().length,end=(legEndDn(g)+1)*n;
  for(let a=now()+1;a<end;a++){const dn=Math.floor(a/n),sl=a%n,wd=dn-legStart(g)+1,s=slotId(sl);
    if(S.bt[slotKey(g,wd,s)]!=null)continue;
    const b=fixedBeat(g.id,wd,s,true),sm=seamAt(g,wd,s);
    if(b||sm)return {abs:a,dn,sl,label:b?(b.title||b.label||"the next scene"):SEAMNAME[sm.v]||sm.v.replace("!","")}}
  return null;
}
const promiseToday=()=>S.prom.find(p=>!p.kept&&Math.floor(p.due/SL().length)===S.dn&&now()<=p.due);
function skipTo(){
  const t=nextFixed();if(!t)return;
  let g=400;
  while(now()<t.abs&&!BUSY&&!S.over&&g--){
    slotEnd({en:-REST});
    const pr=promiseToday();
    if(pr&&now()<t.abs){log("Skipping stopped: you promised "+(P[pr.k]?P[pr.k].n:"someone")+" "+(pr.what||"to be somewhere")+" today.");break}
  }
  slotStart();
}

// ---------- legs (stand-in) ----------
// K2's road.js owns travel (tech 4.4): departure, freight and lodging, the gap, packIn and the arrival. Until it lands, a
// leg ends when its last day passes or its depart seam has played, and the next leg starts on its first morning once its
// pack is in memory (travel never completes before that).
function legCheck0(){
  const g=leg();if(!g||BUSY)return;
  if(S.dn>legEndDn(g)||S.left===g.id)legNext();
}
function legNext(){
  const n=legs()[S.li+1];
  if(!n){S.over=S.over||"season";return}
  const arrive=late=>{S.li++;S.leg=n.id;S.c=n.c;S.dn=Math.max(S.dn,legStart(n));S.sl=0;S.wd=1;S.left="";S.hub=null;PLAY="";
    town(n.c);BUSY=0;pq("arrive:"+n.id);S.ph=phase();slotHooks();if(late){slotStart();render()}};
  if(PK[n.c])return arrive(false);
  BUSY=1;
  packGet(n.c).then(()=>arrive(true),()=>{BUSY=0;log("The next town could not be loaded. Try again with a connection.");render()});
}
SEAM.depart=o=>cut("The flight",[{kind:"card",cap:"(Who drives you to the airport, freight and lodging join the story with road.js.)"}],
  [["Board",()=>{S.left=o.g.id;o.done()}]],{src:"depart"});

// The light bars: how many of tour.json's heat bars the heat that applies here has reached.
const heatNow=()=>{const g=leg();return g&&g.heat==="local"?(S.lheat[S.c]||0):S.heat};
const lightBars=()=>arr(((T.rules||{}).heat||{}).bars||[20,40,60,80,95]).filter(x=>heatNow()>=x).length;

// ---------- the morning recap ----------
// Queued last by the daily hooks: yesterday's money and heat, who moved, a radio line in Miami, today's fixed slots. K4
// draws it as its own card; this is the kernel's version.
function recap(){
  const a=S.d0||snap(),b=snap(),d=deltas(a,b);S.d0=b;
  const g=leg(),today=[];
  if(g)for(let i=0;i<SL().length;i++){const it=fixedAt(wdNow(),i);if(it&&it.kind!=="hub")today.push(slotName(i)+": "+fixedLabel(it))}
  const radio=S.c==="mia"?arr(PK.mia&&PK.mia.radio).filter(x=>whenOk(null,x.when)):[];
  const lines=[d.length?"Yesterday: "+d.join(", ")+".":"A quiet day yesterday."];
  if(radio.length)lines.push("The radio: "+pick(radio).line);
  if(today.length)lines.push("Today: "+today.join("; ")+".");
  cut(DOW[dow()]+" morning",[{kind:"card",cap:lines.join(" ")}],[["Go on",0]],{src:"recap"});
}
// ---------- events ----------
// Joined into tour.js at //@events (docs/tour/tech.md 4.10). Things that must come to the player (a beat that finds you,
// a text, a call ringing, the morning recap, an arrival) wait in S.pend as strings, "kind" or "kind:arg", split at the first
// ":" only, so an argument may hold colons itself. render() takes them one at a time, and only while no dialog is open,
// so nothing interrupts a scene.
//
// EV holds what each kind does. The kernel plays beats, texts, calls, the recap, arrivals, and the ev beats of the race
// seams (between, post) and the travel moments (depart, gap, home). The rest are the later packages' (named beside each):
// until they land, each stand-in notes what would have happened in the log, so a season still runs.

const EV={};
const pq=e=>{if(e&&!S.pend.includes(e))S.pend.push(e)};
function dispatch(e){
  const i=e.indexOf(":"),k=i<0?e:e.slice(0,i),a=i<0?"":e.slice(i+1);
  const f=EV[k];
  if(f)f(a);else log("(An event the story does not know yet: "+e+".)");
}
// A stand-in for a package still to come: it says what would happen, once.
const later=(what,pkg)=>a=>log("("+what+(a?" ("+a+")":"")+": "+pkg+".)");

// A part (in:) plays only inside its host, never on its own through a cue.
EV.beat=id=>{const b=BEAT[id];if(b&&!b.in&&beatLive(b,{any:1}))playBeat(b,{free:1})};
EV.ask=id=>showText(id);
EV.call=id=>ringCall(id);
EV.recap=()=>recap();
// The arrival plays the town's ev:'arrive' beats (the 1m !arrive seam plays at its slot as a fixed beat).
EV.arrive=()=>evFire("arrive");
EV.depart=a=>{evFire("travel");later("Departure","road.js, K2")(a)};
EV.gap=a=>{evFire("gap");later("The gap","road.js, K2")(a)};
EV.home=k=>{evFire("home");if(k)later("A homecoming","love.js, K3")(k)};
EV.between=()=>evFire("between");
EV.post=()=>evFire("post");
EV.leak=later("A confrontation","love.js, K3");
EV.ult=later("An ultimatum","love.js, K3");
EV.nag=later("A nag from someone you have not called","love.js, K3");
EV.end=later("Someone ends it","love.js, K3");
EV.surprise=later("\"Look up.\"","love.js, K3");
EV.pinch=later("Pinched","law.js, K6");
EV.raid=later("A raid","law.js, K6");
EV.brito=later("A pit visit from the law","law.js, K6");
EV.medtent=later("The med tent","race.js, K5");
// The epilogue's stand-in: every card the people you met would give, one after another.
EV.epi=()=>{const cards=folkEpi();cut("The season",cards.length?cards.map(c=>({kind:"card",cap:c.x})):[{kind:"card",cap:"The season is over."}],[["The end",0]],{src:"epi"})};
// ---------- what people say and do ----------
// Joined into tour.js at //@folk (docs/tour/tech.md 2.5–2.8, 4.11). The packs hold the words: each person's lines file
// (greetings, chats, reactions, beats, dates, calls, texts, home, morning, leak, ult) and each town's street encounters;
// epi.json holds every dock, epi and follow block. This file reads them: the condition and effect vocabulary (WHEN, FX),
// choices, greetings and the talk menu, chats, beats (var groups, hosts with parts, hubs, ev beats), place actions, dates,
// texts, calls, street encounters, followers and the epilogue cards. tools/pack-check.mjs checks the files before they can
// reach a phone, so this file trusts their shape and is total on content: a missing person or record is simply false.
//
// Systems that later packages own (love K3, road K2, race and rivals K5, money, law, fame, music and sponsors K6) appear
// here as minimal stand-ins: every key of the vocabulary is accepted and does its documented minimal thing, recorded in S,
// and the package replaces the entry (FX.sp=..., WHEN.claim=...) with the real rule.

// ---------- indexes ----------
// Rebuilt whenever a pack comes or goes. BEAT holds every beat by id (k is its person: the beat's own k, else the file's
// owner); PARTS the parts of each host or hub by host id (a var group's name stands for its first beat); VARS the members
// of each var group in file order; FIXED the fixed beats by "leg|wd|slot"; CALLS and TEXTS by id; EPIP each person's
// block from epi.json (dock, epi, follow).
const BEAT={},PARTS={},VARS={},FIXED={},CALLS={},TEXTS={},EPIP={};
const clr=o=>{for(const k in o)delete o[k]};
function index(){
  for(const o of [BEAT,PARTS,VARS,FIXED,CALLS,TEXTS,EPIP])clr(o);
  const add=(o,k,v)=>(o[k]||(o[k]=[])).push(v);
  for(const own in LN){const l=LN[own]||{};
    for(const b0 of arr(l.beats)){const b=Object.assign({},b0,{k:b0.k||own,own});BEAT[b.id]=b;
      if(b.in){add(PARTS,b.in,b);continue}
      if(b.var)add(VARS,b.var,b);
      if(b.fixed)for(const g of arr(b.leg))for(const wd of arr(b.wd))for(const s of arr(b.slot))add(FIXED,g+"|"+wd+"|"+s,b)}
    for(const c of arr(l.calls))CALLS[c.id]=Object.assign({},c,{k:c.k||own});
    for(const t of arr(l.texts))TEXTS[t.id]=Object.assign({},t,{k:t.k||own})}
  if(EPI)for(const c in EPI.people||{})for(const k in EPI.people[c])EPIP[k]=EPI.people[c][k];
}
// A follower out of their own town speaks and keeps hours from their follow block (tech 2.5, 4.4).
const following=k=>!!(S&&S.pp[k]&&S.pp[k].trav&&P[k]&&P[k].c!==S.c&&EPIP[k]&&EPIP[k].follow);
const linesOf=k=>{if(following(k)){const f=EPIP[k].follow;return Object.assign({},LN[k]||{},{greet:f.greet,chats:f.chats,race:f.race})}return LN[k]||{}};

// ---------- people ----------
// stage: trust under 20 is -1; otherwise bond under 15 is 0, under 35 is 1, under 60 is 2, and 60 or more is 3 (tech 4.5).
const stage=k=>{const p=pp(k);return p.t<20?-1:p.b<15?0:p.b<35?1:p.b<60?2:3};
const bond=(k,n)=>{if(P[k]){const p=pp(k);p.b=cl(p.b+n)}};
const trust=(k,n)=>{if(P[k]){const p=pp(k);p.t=cl(p.t+n,0,p.cap)}};
const scar=(k,n,c=10)=>{if(P[k]){const p=pp(k);p.cap=Math.max(40,p.cap-c);p.scar++;trust(k,-n)}};
const rem=(k,t)=>{const m=pp(k).mem;if(m[0]!==t)m.unshift(t);m.length=Math.min(m.length,4)};
const flagSet=f=>{S.f[f]={d:S.dn,r:rnd()}};
const flagOn=f=>S.f[f]!=null;
// The first time you speak with anyone the engine sets <pack>_<id>_met, and a two-casting person's casting locks (tech 4.5).
function meet(k){
  if(!P[k])return;const p=pp(k);
  if(!p.met){p.met=1;flagSet(P[k].c+"_"+k+"_met");if(P[k].cast&&!S.cast[k])S.cast[k]=HOOK.castOf(k)}
  p.seen=S.dn;
}
const cast0=k=>S.cast[k]||(P[k]&&P[k].cast?(S.me.eye==="men"?"m":S.me.eye==="women"?"w":P[k].cast.design):null);
// Ties carry gossip between people (people.json ties); a tie to someone out of town counts a tenth (tech 4.5).
function gossip(k,amt,txt){
  for(const [o,w] of Object.entries((P[k]&&P[k].ties)||{})){if(!P[o]||!pp(o).met)continue;const d=amt*w*(HOOK.inTown(o)?1:.1);
    bond(o,d*.5);trust(o,d*.4);if(txt&&Math.abs(d)>=3)rem(o,"Heard "+txt)}
}
// Skill levels from experience (tour.json rules.skills.xp).
const lvl=s=>arr(((T.rules||{}).skills||{}).xp||[30,80,150,250,400]).filter(x=>(S.sk[s]||0)>=x).length;
const xp=(s,n=1)=>{const a=lvl(s);S.sk[s]=(S.sk[s]||0)+n;if(lvl(s)>a)log("Your "+s+" went up to level "+lvl(s)+".")};
// The two rivals' records (and any other rival a pack names): grudge, respect and head-to-head.
const rvOf=k=>S.rv[k]||(S.rv[k]={g:0,r:0,h2h:[0,0]});
// Who has a claim on you: seeing, together, all in, a fling, far away (states 2, 3, 5, 6, 7). K3 owns the real rule.
const CLAIM=[2,3,5,6,7];
const claimOf=k=>!!S.pp[k]&&CLAIM.includes(S.pp[k].st);
const claims=()=>Object.keys(S.pp).filter(claimOf);
const STYLEJ={secure:.7,anxious:1.5,avoidant:1,volatile:1.3};
const jlx=k=>STYLEJ[P[k]&&P[k].style]||1;

// ---------- the calendar in conditions ----------
const isUS=c=>{const ct=PK[c]&&PK[c].city&&PK[c].city.country;return ct?/^(usa|us|u\.s\.|united states)/i.test(ct):["dab","hav"].includes(c)};
// A leg rule: leg ids, or the groups home, road, abroad and usroad (bible 1.11).
function legIn(v,g=leg()){
  if(!g)return false;
  return arr(v).some(x=>x===g.id||(x==="home"&&g.c==="mia"&&g.kind!=="epi")||(x==="road"&&g.kind==="race"&&g.c!=="mia")
    ||(x==="abroad"&&g.kind==="race"&&g.c!=="mia"&&!isUS(g.c))||(x==="usroad"&&g.kind==="race"&&g.c!=="mia"&&isUS(g.c)));
}
const legIdx=id=>legs().findIndex(g=>g.id===id);
const resNow=()=>S.res[S.leg]||{};
const tab=()=>S.tab||{};
const has=(list,v)=>arr(v).every(x=>arr(list).includes(x));
const rng=(n,v)=>Array.isArray(v)?n>=v[0]&&n<=v[1]:n===v;

// ---------- WHEN: the condition vocabulary (tech 2.7) ----------
// Each entry is (value, k, p) => true or false, where k is the line's owner and p their record (null for nobody). Every key
// is total: a missing person or record is false. A package replaces an entry to give it its real rule.
const pk_=(k,f)=>!!P[k]&&f(pp(k));
const WHEN={
  // kept from the city
  st:(v,k)=>!!P[k]&&stage(k)>=v, stx:(v,k)=>!!P[k]&&stage(k)<=v,
  b:(v,k)=>pk_(k,p=>p.b>=v), bx:(v,k)=>pk_(k,p=>p.b<=v), t:(v,k)=>pk_(k,p=>p.t>=v), tx:(v,k)=>pk_(k,p=>p.t<=v),
  know:(v,k)=>pk_(k,p=>p.know>=v), mood:(v,k)=>pk_(k,p=>inr(p.mood,v)), cash:v=>S.cash>=v, pmood:v=>S.mood>=v,
  flag:v=>arr(v).every(flagOn), noflag:v=>!arr(v).some(flagOn),
  since:v=>Object.entries(v).every(([f,d])=>flagOn(f)&&S.dn-S.f[f].d>=d),
  met:v=>arr(v).every(x=>!!P[x]&&!!S.pp[x]&&S.pp[x].met), notmet:v=>!arr(v).some(x=>S.pp[x]&&S.pp[x].met),
  with:v=>arr(v).every(x=>!!P[x]&&HOOK.where(x)===S.at),
  seen:v=>arr(v).every(x=>S.bt[x]!=null), notseen:v=>!arr(v).some(x=>S.bt[x]!=null),
  lvl:v=>Object.entries(v).every(([s,n])=>lvl(s)>=n),
  sto:v=>Object.entries(v).every(([o,n])=>!!P[o]&&!!S.pp[o]&&S.pp[o].met&&stage(o)>=n),
  stox:v=>Object.entries(v).every(([o,n])=>!S.pp[o]||!S.pp[o].met||stage(o)<=n),
  romo:v=>Object.entries(v).every(([o,x])=>!!S.pp[o]&&inr(S.pp[o].st,x)),
  hap:v=>!!S.hap&&S.hap.dn===S.dn&&inr(S.hap.id,v), chance:v=>r()<v,
  // calendar
  leg:v=>legIn(v), legx:v=>S.li<=legIdx(v), rnd:v=>rnd()>=v, rndx:v=>rnd()<=v, c:v=>inr(S.c,v),
  wd:v=>inr(wdNow(),v), slot:v=>inr(slotId(S.sl),v), dow:v=>inr(dow(),v), day:v=>S.dn>=v, dayx:v=>S.dn<=v,
  at:v=>arr(v).some(x=>x===S.at||HOOK.resolve(x)===S.at), ph:v=>inr(phase(),v),
  road:v=>legIn("road")===v, home:v=>(S.c==="mia")===v, visited:v=>has(S.visited,v),
  sincer:v=>Object.entries(v).every(([f,n])=>flagOn(f)&&rnd()-S.f[f].r>=n),
  // the person (k)
  sp:(v,k)=>pk_(k,p=>p.sp>=v), spx:(v,k)=>pk_(k,p=>p.sp<=v), jl:(v,k)=>pk_(k,p=>p.jl>=v), jlx:(v,k)=>pk_(k,p=>p.jl<=v),
  wo:(v,k)=>pk_(k,p=>p.wo>=v), wox:(v,k)=>pk_(k,p=>p.wo<=v), rom:(v,k)=>pk_(k,p=>inr(p.st,v)),
  claim:(v,k)=>!!P[k]&&claimOf(k)===v, excl:(v,k)=>pk_(k,p=>!!p.excl===v), hid:(v,k)=>pk_(k,p=>!!p.hid===v),
  trav:(v,k)=>pk_(k,p=>!!p.trav===v), taken:(v,k)=>pk_(k,p=>!!p.taken===v),
  here:(v,k)=>!!P[k]&&!!HOOK.inTown(k)===v, saw:(v,k)=>!!P[k]&&arr(resNow().saw).includes(k)===v,
  sec:(v,k)=>S.sec.some(s=>s.k===k&&!s.out&&s.w>=v), secfrom:(v,k)=>S.sec.some(s=>(s.o===k||s.o==="*")&&s.k!==k&&!s.out&&s.w>=v),
  lied:(v,k)=>pk_(k,p=>p.lied>=v), told:(v,k)=>pk_(k,p=>!!p.told===v),
  bidr:(v,k)=>pk_(k,p=>(p.bid[0]?p.bid[1]/p.bid[0]:1)>=v), cxa:(v,k)=>pk_(k,p=>p.cx<0||S.dn-p.cx>=v),
  ult:(v,k)=>S.ult.some(u=>u.k===k&&!u.done&&(v===true||u.id===v))===(v!==false),
  ultdue:(v,k)=>S.ult.some(u=>u.k===k&&!u.done&&u.due===S.dn)===v,
  style:(v,k)=>!!P[k]&&inr(P[k].style,v), dz:(v,k)=>!!P[k]&&inr(P[k].dz,v),
  promise:(v,k)=>pk_(k,p=>!!p.prom&&p.prom.r===rnd()&&p.prom.ok===v),
  cast:(v,k)=>!!P[k]&&inr(HOOK.castOf(k),v),
  // other people
  spo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].sp>=n), jlo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].jl>=n),
  woo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].wo>=n),
  romany:v=>Object.values(S.pp).some(p=>inr(p.st,v)), romn:v=>claims().length>=v, romnx:v=>claims().length<=v,
  // the player and the world
  en:v=>S.en>=v, adr:v=>(S.adr>0)===v, sober:v=>!S.drunk===v, hung:v=>!!S.hung===v, lodge:v=>inr(S.lodge,v),
  dirty:v=>S.dirty>=v, debt:v=>v===true?S.debt.boyd>0||S.debt.fav>0:v===false?!(S.debt.boyd>0||S.debt.fav>0):S.debt.boyd>=v,
  roofp:v=>S.roof>=v, heat:v=>heatNow()>=v, heatx:v=>heatNow()<=v, bars:v=>lightBars()>=v, barsx:v=>lightBars()<=v,
  desc:v=>!!S.desc===v, case:v=>S.case>=v, casex:v=>S.case<=v, fol:v=>S.fol>=v, mrep:v=>S.mus.rep>=v, shows:v=>S.mus.shows.length>=v,
  spm:v=>S.spm>=v, spon:v=>v===true?Object.keys(S.spon).length>0:arr(v).some(x=>!!S.spon[x]),
  nospon:v=>v===true?!Object.keys(S.spon).length:!arr(v).some(x=>!!S.spon[x]),
  card:v=>has(S.cards,v), side:v=>inr(S.side,v), keep:v=>has(S.keeps,v), quinnhold:v=>!!S.qhold===v,
  // racing: from S.res (this leg's weekend record, filled by race.js), S.rv and S.tab (the series, cached from HS)
  raced:v=>!!resNow().done===v,
  res:v=>{const x=resNow();if(!x.done)return false;return (v.band==null||inr(x.band,v.band))&&(v.p==null||x.p>=v.p)&&(v.px==null||x.p<=v.px)
    &&(v.crash==null||!!x.crash===!!v.crash)&&(v.rescue==null||(typeof v.rescue==="number"?(x.rescue||0)>=v.rescue:!!x.rescue===v.rescue))},
  m1:v=>{const x=resNow().m1;return !!x&&(v.p==null||x.p>=v.p)&&(v.px==null||x.p<=v.px)},
  rm1:v=>{const x=(resNow().m1||{}).rv||{};return Object.entries(v).every(([o,q])=>x[o]!=null&&rng(x[o],q))},
  rdnf1:v=>arr(v).every(o=>arr((resNow().m1||{}).rdnf).includes(o)),
  last:v=>tab().last>=v, lastx:v=>tab().last!=null&&tab().last<=v,
  ahead:v=>has(resNow().ahead,v), behind:v=>has(resNow().behind,v), mahead:v=>has(resNow().mahead,v), mbehind:v=>has(resNow().mbehind,v),
  contact:v=>has(resNow().contact,v), holeshot:v=>!!resNow().holeshot===v,
  pos:v=>tab().pos>=v, posx:v=>!!tab().pos&&tab().pos<=v, stand:v=>!!tab().pos&&tab().pos<=v,
  gap:v=>tab().gap>=v, gapx:v=>tab().gap!=null&&tab().gap<=v, lead:v=>!!tab().lead===v, alive:v=>(tab().alive!==false)===v,
  wins:v=>(tab().wins||0)>=v, pods:v=>(tab().pods||0)>=v, streak:v=>(tab().streak||0)>=v, qual:v=>resNow().qual!=null&&resNow().qual<=v,
  rpos:v=>Object.entries(v).every(([o,n])=>((tab().rpos||{})[o]||0)>=n), rposx:v=>Object.entries(v).every(([o,n])=>{const x=(tab().rpos||{})[o];return x!=null&&x<=n}),
  rres:v=>Object.entries(v).every(([o,b])=>inr((resNow().rres||{})[o],b)),
  grudge:v=>Object.entries(v).every(([o,n])=>rvOf(o).g>=n), respect:v=>Object.entries(v).every(([o,n])=>rvOf(o).r>=n),
  h2h:v=>Object.entries(v).every(([o,q])=>rvOf(o).h2h[0]>=q[0]&&rvOf(o).h2h[1]>=q[1]),
  throw:v=>!!S.band&&inr(S.band.verdict,v), crown:v=>inr(resNow().crown,v), plate:v=>inr(resNow().plate,v),
  champ:v=>!!tab().champ===v, wear:v=>S.wear>=v, wearx:v=>S.wear<=v,
  // an id, a list, or null for nobody: arr(null) is empty, so null is wrapped by hand
  luckk:v=>(v===null?[null]:arr(v)).includes(resNow().luckk==null?null:resNow().luckk),
  podk:v=>(v===null?[null]:arr(v)).includes(resNow().podk==null?null:resNow().podk),
};
function whenOk(k,w){
  if(!w)return true;
  for(const c in w){const f=WHEN[c];if(!f||!f(w[c],k,P[k]?pp(k):null))return false}
  return true;
}

// ---------- FX: the effect vocabulary (tech 2.8) ----------
// Each entry is (value, k, p) => nothing, k the line's owner and p their record (null for nobody). Time passing (slots,
// sleep) waits until the scene is over (clock.js ADV). The stand-ins for later systems record the effect in S and, where
// nothing yet plays it, say so in the log in brackets.
const note=t=>log("("+t+")");
const each=(v,f)=>{for(const o in v)if(P[o])f(o,v[o],pp(o))};
const FX={
  // kept from the city
  b:(v,k)=>bond(k,v), t:(v,k)=>trust(k,v), scar:(v,k)=>Array.isArray(v)?scar(k,v[0],v[1]):scar(k,v),
  bk:v=>each(v,(o,n)=>bond(o,n)), tk:v=>each(v,(o,n)=>trust(o,n)),
  cash:v=>{S.cash=Math.max(0,S.cash+v)},
  mood:(v,k,p)=>{if(typeof v==="number")S.mood=cl(S.mood+v);else if(p)p.mood=v},
  pmood:(v,k,p)=>{if(typeof v==="number")S.mood=cl(S.mood+v);else if(p)p.mood=v},
  en:v=>{S.en=cl(S.en+v)},
  flag:v=>{for(const f of arr(v))flagSet(f)}, unflag:v=>{for(const f of arr(v))delete S.f[f]},
  mem:(v,k)=>{if(P[k])rem(k,v)}, memk:v=>each(v,(o,t)=>rem(o,t)),
  gossip:(v,k)=>{if(P[k])gossip(k,v[0],v[1])},
  xp:v=>{for(const [s,n] of Object.entries(typeof v==="string"?{[v]:5}:v))xp(s,n)},
  log:v=>log(v), news:v=>{S.news.push({x:v,dn:S.dn})}, did:v=>promiseKept(v),
  meet:v=>{for(const x of arr(v))meet(x)},
  heat:v=>{S.heat=cl(S.heat+v);if(v>0)note("Heat +"+v)},
  // love (K3 love.js owns the rules: tones, styles, gates, leaks)
  sp:(v,k,p)=>{if(p)p.sp=cl(p.sp+v*(S.adr>0&&v>0?1.5:1))}, jl:(v,k,p)=>{if(p)p.jl=cl(p.jl+v*(v>0?jlx(k):1))}, wo:(v,k,p)=>{if(p)p.wo=cl(p.wo+v)},
  spk:v=>each(v,(o,n,q)=>{q.sp=cl(q.sp+n)}), jlk:v=>each(v,(o,n,q)=>{q.jl=cl(q.jl+n*(n>0?jlx(o):1))}), wok:v=>each(v,(o,n,q)=>{q.wo=cl(q.wo+n)}),
  rom:(v,k,p)=>{if(p)p.st=v}, romk:v=>each(v,(o,s,q)=>{q.st=s}),
  excl:(v,k,p)=>{if(p)p.excl=v?1:0}, hid:(v,k,p)=>{if(p)p.hid=v?1:0},
  trav:(v,k,p)=>{if(!p)return;if(v&&S.trav&&S.trav!==k){note(whoName(S.trav)+" already travels with you");return}p.trav=v?1:0;S.trav=v?k:(S.trav===k?"":S.trav)},
  secret:(v,k)=>{if(v[0]==="told"){const s=S.sec[S.toldi];if(s)s.w+=v[1];return}
    S.sec.push({k,o:v[0],w:v[1],kind:v[2]||"love",day:S.dn,src:[]})},
  reveal:(v,k)=>{for(const s of S.sec)if(!s.out&&(s.o===k||s.o==="*"))s.out=1;note("A confession to "+(P[k]?P[k].n:"someone"))},
  leak:(v,k)=>{const i=v==="told"?S.toldi:S.sec.findIndex(s=>s.k===k&&!s.out);if(i!=null&&i>=0&&S.sec[i]){S.sec[i].out=1;pq("leak:"+i)}},
  jlall:(v,k)=>{for(const o of claims())if(o!==k)FX.jl(v,o,pp(o))},
  know:(v,k,p)=>{if(p)p.know=Math.max(p.know,v)},
  lie:(v,k,p)=>{if(!p)return;p.lied+=typeof v==="number"?v:1;for(const s of S.sec)if(!s.out&&(s.o===k||s.o==="*"))s.w=Math.round(s.w*1.5)},
  told:(v,k,p)=>{if(!p)return;p.told=1;S.sec.push({k,o:"*",w:0,kind:"love",day:S.dn,src:["told"]});S.toldi=S.sec.length-1},
  fly:(v,k)=>{if(!P[k])return;const i=v==="now"?S.li:legs().findIndex((g,j)=>j>S.li&&g.kind==="race"),g=legs()[i];
    if(g){const d=Math.max(S.dn,legStart(g)+3);S.fly[k]={leg:g.id,from:d,to:legEndDn(g)};note(P[k].n+" flies out to you")}},
  call:(v,k)=>{const c={leg:null,wd:null,slot:null,id:null,vc:false};
    for(const x of arr(v)){if(typeof x==="boolean")c.vc=x;else if(typeof x==="number")c.wd=x;else if(slotIdx(x)>=0)c.slot=x;else if(legIdx(x)>=0)c.leg=x;else c.id=x}
    if(c.id)S.calls.push(Object.assign(c,{leg:c.leg||S.leg,k}))},
  text:v=>{for(const id of arr(v))if(!S.inbox.some(m=>m.id===id))S.inbox.push({id,d:S.dn})},
  cx:(v,k,p)=>{if(p)p.cx=S.dn},
  promise:(v,k,p)=>{if(p)p.prom={id:v,r:rnd(),ok:null}},
  ult:(v,k,p)=>{if(!p)return;S.ult.push({k,id:v[0],due:S.dn+(v[1]||3),done:0});p.ult=v[0]},
  adr:v=>{S.adr=typeof v==="number"?v:4},
  pair:v=>{(S.pairs||(S.pairs=[])).push(v)},
  epi:(v,k,p)=>{if(p)p.epi=v},
  keep:v=>{for(const x of arr(v))if(!S.keeps.includes(x))S.keeps.push(x)},
  // time and place
  slots:v=>{ADV.n+=v}, sleep:v=>{if(v)ADV.sleep=1},
  go:v=>{const x=HOOK.resolve(v);if(x)S.at=x},
  cue:v=>{for(const id of arr(v))pq("beat:"+id)},
  skip:()=>{S.skipr=rnd()+1;note("The next round is given up; race.js books it through the racing")},
  forfeit:()=>{S.forfeit=S.leg;note("The next moto is given up; race.js books it")},
  // money (K6 money.js)
  dirty:v=>{S.dirty=Math.max(0,S.dirty+v)},
  debt:v=>{for(const [w,n] of Object.entries(v)){if(w==="boyd"){if(n==="favour")S.debt.fav++;else{S.debt.boyd=Math.max(0,S.debt.boyd+n);if(S.debt.since==null&&n>0)S.debt.since=S.dn}}else S.debt[w]=Math.max(0,(S.debt[w]||0)+n)}},
  roof:v=>{const n=Math.min(S.cash,v);S.cash-=n;S.roof+=n},
  claim:v=>{S.claims.push(v)},
  // the law (K6 law.js)
  lheat:v=>{S.lheat[S.c]=cl((S.lheat[S.c]||0)+v)}, case:v=>{S.case=cl(S.case+v)},
  desc:v=>{S.desc=v?{hull:S.me.liv.hull,trim:S.me.liv.trim,num:S.me.num,seen:[],dn:S.dn}:null},
  pinch:()=>pq("pinch"),
  run:v=>{S.runs.push({id:v,dn:S.dn});note("A run, "+v+": law.js plays it through the racing")},
  // fame, music, sponsors (K6)
  fol:v=>{S.fol=Math.max(0,S.fol+v)},
  clip:v=>{S.clip={q:v[0],cap:v[1],heat:v[2]||0,who:v[3]||null,dn:S.dn};S.clips.push(S.clip)},
  post:()=>{if(!S.clip)return;S.fol+=Math.round(250*(S.clip.q||1));S.clip.posted=S.dn;S.clip=null},
  spm:v=>{S.spm=cl(S.spm+v)}, spon:v=>{S.spon[v]={dn:S.dn}}, unspon:v=>{delete S.spon[v]},
  mrep:v=>{S.mus.rep=cl(S.mus.rep+v)}, track:v=>{S.mus.tracks.push(Object.assign({dn:S.dn},v))},
  show:v=>{S.mus.shows.push(v)}, press:v=>{S.press.push({id:v,dn:S.dn})},
  // racing (K5 race.js and rivals.js; edge and rform are clamped when the moto opens)
  edge:(v,k)=>{S.edge.push(Object.assign({src:k||"",leg:S.leg},v))},
  rform:v=>{for(const [o,f] of Object.entries(v))S.rform[o]=Object.assign(S.rform[o]||{},f)},
  fear:v=>{Object.assign(S.fear,v)},
  grudge:v=>{for(const [o,n] of Object.entries(v)){const x=rvOf(o);x.g=cl(x.g+n)}},
  respect:v=>{for(const [o,n] of Object.entries(v)){const x=rvOf(o);x.r=cl(x.r+n)}},
  wear:v=>{S.wear=cl(S.wear+v)}, fix:()=>{S.wear=0},
  part:v=>{if(!S.parts.includes(v))S.parts.push(v)},
  holder:v=>{S.holder=v}, card:v=>{for(const x of arr(v))if(!S.cards.includes(x))S.cards.push(x)}, side:v=>{S.side=v},
  band:v=>{S.band=Object.assign({leg:S.leg,dn:S.dn,verdict:null},v)},
  bet:v=>{S.bets.push(Object.assign({leg:S.leg,dn:S.dn},v))},
  qualdrop:()=>{S.qualdrop=S.leg}, rental:v=>{S.rental=v?1:0},
  ride:v=>HOOK.ride(v),
};
function fxDo(k,fx){
  if(!fx)return;
  if(P[k])meet(k);
  for(const c in fx){const f=FX[c];if(f)f(fx[c],k,P[k]?pp(k):null);else note("Unknown effect "+c);if(S.over)return}
}

// ---------- choices ----------
// A written choice as a dialog button: [label, what it does, disabled], or null when it is a ♥ choice that cannot be
// offered now (hidden, never shown disabled). cost is clean money, dcost dirty; need is a condition; odds make it a roll
// ({base, lvl:{skill: per level}, b, t: per point}) with win and lose branches. A branch is {fx, r, then}. pre runs first,
// so a scene is marked used only once a choice is made; after runs at the very end, once any then panels are over.
// A choice that costs nothing never depends on what is in your pocket, so there is always a way out of a scene.
const needOk=c=>(!c.cost||S.cash>=c.cost)&&(!c.dcost||S.dirty>=c.dcost)&&(typeof c.need!=="object"||whenOk(c._k,c.need));
const whoName=k=>P[k]?P[k].n:String(k).replace(/^./,x=>x.toUpperCase());
function heartOk0(k,c){
  const q=P[k];if(!q||!q.rom||q.young||(q.age!=null&&q.age<25)||arr(q.shield).includes("romance"))return false;
  if(q.lock&&!whenOk(k,q.lock))return false;
  return !(S.hearts.dn===S.dn&&S.hearts.n>=3);
}
// What a tone does: a loved tone warms spark, a hated one cools it, even while a lock hides the ♥ choices (tech 4.6).
function tone0(k,tone){const q=P[k];if(!q||!q.tones||!tone)return;
  if(arr(q.tones.love).includes(tone))FX.sp(5,k,pp(k));else if(arr(q.tones.hate).includes(tone))FX.sp(-3,k,pp(k))}
function choiceOf(k,c,title,after,pre){
  c=Object.assign({_k:k},c);
  if(c.heart&&!HOOK.heartOk(k,c))return null;
  const lab=HOOK.tok(c.t,k)+(c.heart?" ♥":"")+(c.cost?" · "+$$(c.cost):"")+(c.dcost?" · "+$$(c.dcost)+" dirty":"");
  return [lab,()=>{
    if(pre)pre();
    if(c.cost)S.cash-=c.cost;if(c.dcost)S.dirty-=c.dcost;
    if(c.drink)S.drunk=1;
    if(c.heart){if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++}
    if(c.tone)HOOK.tone(k,c.tone);
    let br=c;
    if(c.odds){const o=c.odds,p=P[k]?pp(k):null;let x=o.base!=null?o.base:.5;
      for(const [s,v] of Object.entries(o.lvl||{}))x+=v*lvl(s);if(o.b&&p)x+=o.b*p.b;if(o.t&&p)x+=o.t*p.t;
      br=r()<Math.min(.95,x)?c.win||{}:c.lose||{}}
    fxDo(k,br.fx);if(S.over)return;
    if(S.owed){S.owed.n=ADV.n;S.owed.sleep=ADV.sleep;save()}
    if(br.r)log(br.r);
    if(c.remember)log(whoName(c.remember)+" will remember that.");
    if(br.then&&br.then.length)cut(title,br.then,[["Go on",()=>after&&after()]],{k,src:(c.t||"")+":then"});
    else if(after)after();
  },!needOk(c)];
}
const choices=(k,list,title,after,pre)=>arr(list).map(c=>choiceOf(k,c,title,after,pre)).filter(Boolean);

// ---------- greetings and the talk menu ----------
// Going up to someone plays their greeting as one panel (a line for where you stand with them and how their day is going,
// never the same one twice running), then the menu: up to two chats you have not had, listen, joke, flirt (♥), a treat,
// a date where one can be had, and live lines once K8 lands. Talking uses the slot; leaving at once does not.
function greetOf(k){
  const p=pp(k),g=linesOf(k).greet||{},st=stage(k),m=p.mood,
    pool0=(g[st]||{})[m]||(g[st]||{})[m==="cold"?"down":"flat"]||[],
    pool=arr(pool0).filter(x=>typeof x==="string"||((!x.at||x.at===S.at||HOOK.resolve(x.at)===S.at)&&whenOk(k,x.when))).map(x=>x.x||x);
  if(!pool.length)return "…";
  let i=Math.floor(r()*pool.length);if(pool.length>1&&i===p.gl)i=(i+1)%pool.length;p.gl=i;return pool[i];
}
function talkTo(k){
  if(!P[k])return;
  meet(k);const p=pp(k);p.cx=S.dn;
  cut(P[k].n,[{bg:S.at,who:[[k,p.mood]],say:[[k,greetOf(k)]]}],talkMenu(k),{src:"greet:"+k,k});
}
function talkMenu(k){
  const p=pp(k),q=P[k],m=[],re=linesOf(k).react||{};
  for(const c of chatsFor(k))m.push([HOOK.tok(c.ask,k),()=>runChat(k,c)]);
  if(re.listen)m.push(["Listen",()=>react(k,"listen",{b:2,t:1})]);
  if(re.joke)m.push(["Joke",()=>react(k,"joke",{b:1},"funny")]);
  if(re.flirt&&HOOK.heartOk(k,{heart:true}))m.push(["Flirt ♥",()=>react(k,"flirt",{sp:3},"bold",1)]);
  if(Array.isArray(q.treat)){const [n,c]=q.treat;m.push(["Buy "+n+(c?" · "+$$(c):""),()=>{S.cash-=c||0;fxDo(k,{b:3});log("You buy "+q.n+" "+n+".");afterScene(1)},S.cash<(c||0)])}
  for(const d of dateOpts(k))m.push(d);
  if(HOOK.talk)m.push(["Say something in your own words",()=>HOOK.talk(k)]);
  m.push(["Leave",0]);
  return m;
}
// Conversations for where you stand: one a day per person, st -1 ones only for coming back from "done with you", the ones
// that something has just made possible first, then the closest.
function chatsFor(k){
  const p=pp(k),st=stage(k);
  if(p.chat===S.dn)return [];
  return arr(linesOf(k).chats).filter(c=>!p.cs.includes(c.id)&&(c.st===-1?st<0:st>=(c.st||0))&&st<=(c.stx==null?3:c.stx)&&whenOk(k,c.when))
    .sort((a,b)=>(b.when?1:0)-(a.when?1:0)||(b.st||0)-(a.st||0)).slice(0,2);
}
function runChat(k,c){
  const p=pp(k),t=P[k].n,used=()=>{p.chat=S.dn;if(!p.cs.includes(c.id))p.cs.push(c.id);xp("charm",2)};
  const scene=c.scene||[{bg:S.at,who:[[k,c.mood||p.mood]],say:[[k,c.line]]}];
  const ch=choices(k,c.opts,t,()=>afterScene(1),used);
  cut(t,scene,ch.length?ch:[["Go on",()=>{used();afterScene(1)}]],{src:c.id,k});
}
// Listen, joke and flirt: one line from the person's react pools for their mood.
function react(k,kind,fx,tone,heart){
  const p=pp(k),pools=(linesOf(k).react||{})[kind]||{},line=pick(arr(pools[p.mood==="cold"?"down":p.mood]||pools.flat||["…"]));
  cut(P[k].n,[{bg:S.at,who:[[k,p.mood]],say:[[k,line]]}],[["Go on",()=>{
    if(heart){if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++}
    fxDo(k,fx);if(tone)HOOK.tone(k,tone);afterScene(1)}]],{src:kind+":"+k,k});
}

// ---------- beats ----------
// A beat plays at its leg, day and slot (fixed: at the start of the slot, filling a seam), waits at a place (at) as an
// action with its label, or comes to you (ev). once is the default; rep:"day" or rep:"leg" lets it play again.
function seenB(b){const x=S.bt[b.id];if(x==null||b.once===false)return false;
  return b.rep==="day"?x.d===S.dn:b.rep==="leg"?x.l===S.leg:true}
const markB=id=>{S.bt[id]={d:S.dn,l:S.leg}};
const timeOk=b=>(b.leg==null||legIn(b.leg))&&(b.wd==null||inr(wdNow(),b.wd))&&(b.slot==null||inr(slotId(S.sl),b.slot));
const beatLive=(b,o={})=>!!b&&!seenB(b)&&(o.any||timeOk(b))&&whenOk(b.k,b.when);
// A var group plays one member: the first by pri (highest first), then file order, whose when holds. Once one has played
// the whole group is done.
function varPick(name,o={}){
  const ms=VARS[name]||[];
  if(ms.some(m=>S.bt[m.id]!=null&&seenB(m)))return null;
  return ms.map((m,i)=>[m,i]).sort((a,b)=>(b[0].pri||0)-(a[0].pri||0)||a[1]-b[1]).map(x=>x[0]).find(m=>o.stat?true:beatLive(m,o))||null;
}
// Picks what plays among beats offered together: singles as they are, each var group resolved once.
function beatPick(list,o={}){
  const out=[],done=new Set();
  for(const b of list){
    if(b.var){if(done.has(b.var))continue;done.add(b.var);const m=varPick(b.var,o);if(m)out.push(m)}
    else if(o.stat?!seenB(b):beatLive(b,o))out.push(b)}
  return out;
}
// The fixed beat at a slot of a leg, or null. stat (for "Skip to …") ignores conditions, so the label never depends on
// what may change before then.
const fixedBeat=(legId,wd,s,stat)=>beatPick(FIXED[legId+"|"+wd+"|"+s]||[],{stat})[0]||null;
// A host's live parts: their panels are spliced in after the host's and their one choice joins the host's set.
const partsOf=b=>[...(PARTS[b.id]||[]),...(b.var&&b.var!==b.id?PARTS[b.var]||[]:[])].filter(x=>!seenB(x)&&whenOk(x.k,x.when));
// Plays a beat as a cutscene. o.done ends a fixed item; o.free means it uses no slot (a beat that came to you); otherwise
// it uses the slot it was played in. The beat (its parts, and its var group) is marked seen once a choice is made.
function playBeat(b,o={}){
  if(typeof b==="string")b=BEAT[b];if(!b)return;
  const k=P[b.k]?b.k:null,t=HOOK.tok(b.title||b.label||(k?P[k].n:""),k),parts=b.hub?[]:partsOf(b);
  if(k)meet(k);
  const used=()=>{if(o.key&&S.bt[o.key]==null){S.bt[o.key]={d:S.dn,l:S.leg};S.owed={key:o.key,n:0,sleep:0}}
    if(S.bt[b.id]!=null&&seenB(b))return;markB(b.id);for(const x of parts)markB(x.id);
    if(b.var)for(const m of VARS[b.var]||[])if(S.bt[m.id]==null)markB(m.id);
    if(b.cost)S.cash-=b.cost;if(b.fx)fxDo(k,b.fx)};
  const after=()=>{if(o.done)o.done();else afterScene(o.free?0:1)};
  const scene=[...arr(b.scene).map(pn=>Object.assign({_k:k},pn)),...parts.flatMap(x=>arr(x.scene).map(pn=>Object.assign({_k:x.k},pn)))];
  const ch=[...choices(k,b.ch,t,after,used),...parts.flatMap(x=>choices(x.k,arr(x.ch).slice(0,1),t,after,used))];
  cut(t,scene,ch.length?ch:[["Go on",()=>{used();after()}]],{src:b.id,k,summary:t});
}
// A hub: the opening everyone sees, then a menu of its conversations (parts with in: the hub's id), one per slot it spans,
// at most max. A missed conversation never happens.
function hubOpen(b,done,key){
  S.hub={id:b.id,dn:S.dn,slots:arr(b.hub.slots),max:b.hub.max||2,n:0};markB(b.id);
  const t=HOOK.tok(b.title||b.label||"",b.k);
  cut(t,arr(b.scene).map(pn=>Object.assign({_k:b.k},pn)),[["Find someone to talk to",()=>hubMenu(done,key)]],{src:b.id,k:b.k});
}
const hubLeft=()=>S.hub?(PARTS[S.hub.id]||[]).filter(x=>!seenB(x)&&whenOk(x.k,x.when)):[];
function hubMenu(done,key){
  const h=S.hub,b=BEAT[h.id],left=hubLeft();
  if(!left.length||h.n>=h.max){S.hub=null;return done()}
  const t=HOOK.tok(b.title||b.label||"",b.k);
  modal(t,`<p class="cap">${esc(slotName(S.sl))}: who do you talk to?</p>`,[...left.map(x=>[(P[x.k]?P[x.k].n:"")+(x.label?" · "+x.label:""),()=>{h.n++;playBeat(x,{done,key})}]),
    ["Leave the party",()=>{S.hub=null;done()}]],0,{bg:S.at});
}
// The beats that come to you (ev): am (one a morning, by pri), arrive, pre, between, post, travel, home, gap, call. They
// are queued as beat: events and play when no dialog is open.
function evFire(kind,one){
  const list=beatPick(Object.values(BEAT).filter(b=>b.ev===kind&&!b.in)).sort((a,b)=>(b.pri||0)-(a.pri||0));
  for(const b of one?list.slice(0,1):list)pq("beat:"+b.id);
}
function folkDay(){
  // a new day: people's chats and promises reset there; the am beat for today
  if(!Object.values(BEAT).some(b=>b.ev==="am"&&S.pend.includes("beat:"+b.id)))evFire("am",1);
}

// ---------- places ----------
// What a place offers in a free slot: its actions from city.json (by slot and condition) and the beats waiting there.
// Each uses the slot. A place action with nobody in it plays one panel of the place.
function placeActs(at){
  const out=[],s=slotId(S.sl);
  for(const a of ACTS)if(a.at===at&&(!a.slot||inr(s,a.slot))&&whenOk(null,a.when))
    out.push({label:a.label,sub:a.cost?$$(a.cost):"",ok:needOk(a)&&(a.en==null||S.en+a.en>=0),fn:()=>doAct(a)});
  const wait=beatPick(Object.values(BEAT).filter(b=>!b.fixed&&!b.ev&&!b.in&&b.at&&(b.at===at||HOOK.resolve(b.at)===at)));
  for(const b of wait)out.push({label:HOOK.tok(b.label||b.title||"",b.k),sub:P[b.k]?P[b.k].n:"",ok:needOk(b),fn:()=>playBeat(b),hot:b.hot==null?2:b.hot,id:b.id});
  return out;
}
function doAct(a){
  if(a.cost)S.cash-=a.cost;if(a.en)S.en=cl(S.en+a.en);
  if(a.xp)FX.xp(a.xp);if(a.fx)fxDo(null,a.fx);
  const fin=()=>afterScene(1);
  cut(a.label,[{bg:a.at,who:[],cap:a.label+"."}],[["Go on",()=>a.ride?HOOK.ride(a.ride,fin):fin()]],{src:a.id});
}
// Moving takes no slot. A promise to be at this place today is kept by arriving, and the street may stop you on the way.
function go(x){
  const to=HOOK.resolve(x)||x;if(!L[to]||to===S.at)return;
  S.at=to;log("You go to "+L[to].n+".");
  for(const p of S.prom)if(!p.kept&&p.at&&(p.at===to||HOOK.resolve(p.at)===to)&&Math.floor(p.due/SL().length)===S.dn)promiseKept(p.id);
  streetRoll();
}

// ---------- where people are (stand-ins for K3's people.js) ----------
// A schedule row [place | "@role" | "<c>:<place>" | "<set>", from, to, rule] puts the person there in a slot when its
// hours cover the slot's anchor hour; a row with a rule (leg, wd, d, dow, when) beats a row without; the first wins (S7).
function rowOk(k,row,h){
  const [,from,to,ru]=row;if(!((h>=from&&h<to)||(h+24>=from&&h+24<to)))return false;const x=ru||{};
  return (x.leg==null||legIn(x.leg))&&(x.wd==null||inr(wdNow(),x.wd))&&(x.dow==null||inr(dow(),x.dow))
    &&(x.d==null||(wdNow()-1)%x.d[0]===x.d[1])&&(x.when==null||whenOk(k,x.when));
}
const spec=row=>!!row[3]&&Object.keys(row[3]).length>0;
function schedAt(k){
  const rows=arr(following(k)?EPIP[k].follow.sched:P[k]&&P[k].sched),h=hourNow();
  const hit=rows.filter(rw=>spec(rw)&&rowOk(k,rw,h))[0]||rows.filter(rw=>!spec(rw)&&rowOk(k,rw,h))[0];
  return hit?HOOK.resolve(hit[0]):null;
}
function inTown0(k){
  const q=P[k];if(!q)return false;const p=S.pp[k],g=leg();
  if(q.c===S.c||(p&&p.trav)||q.trav)return true;
  if(S.fly[k]&&S.fly[k].leg===S.leg&&S.dn>=S.fly[k].from&&S.dn<=S.fly[k].to)return true;
  if(g&&arr(g.crew).includes(k))return true;
  if(S.hv.includes(k)&&g&&g===legs().filter(x=>x.kind==="race").slice(-1)[0])return true;
  if(q.c==="tr")return !!schedAt(k);
  return false;
}
const where0=k=>HOOK.inTown(k)?schedAt(k):null;
const present0=at=>Object.keys(P).filter(k=>HOOK.where(k)===at);
// A place reference to a place in the current town: a place id, "<c>:<place>" in this town, "@role" (@shop is Bay 7 in
// Miami, the hauler in the US and the box abroad, S17), or a travel set (lodging sets are where you stay; the box, the
// hauler and the paddock's tents are at the venue). K2 replaces it.
const placeOf=role=>Object.keys(L).find(id=>arr(L[id].roles).includes(role))||"";
const venue=()=>Object.keys(L).find(id=>L[id].venue)||placeOf("pits");
function resolve0(x){
  if(!x||typeof x!=="string")return null;
  if(L[x])return x;
  if(x.includes(":")){const [c,id]=x.split(":");return c===S.c&&L[id]?id:null}
  if(x[0]==="@"){const role=x.slice(1);if(role==="shop")return S.c==="mia"&&L.bay7?"bay7":venue()||placeOf("work")||null;return placeOf(role)||null}
  if(["crewmotel","teamhotel","niceplace"].includes(x))return Object.keys(L).find(id=>L[id].lodge===x)||placeOf("stay")||null;
  if(["hallway"].includes(x))return placeOf("stay")||null;
  if(["box","hauler","techbay","meeting","pontoon","medtent"].includes(x))return venue()||null;
  return null;
}

// ---------- dates ----------
// Someone you can date is taken out from the talk menu: a plan (Miami's plans.json, or the town's city.json dates) for which
// they have a date written, at the plan's slot. The scene is theirs; the date uses the slot and moves you to the plan's place.
function dateOpts(k){
  const p=pp(k),out=[];if(!HOOK.heartOk(k,{heart:true}))return out;
  for(const d of arr(linesOf(k).dates)){const pl=DATES[d.plan];if(!pl||(pl.slot&&!inr(slotId(S.sl),pl.slot))||!whenOk(k,d.when))continue;
    out.push(["Take "+P[k].n+" out: "+pl.label+(pl.cost?" · "+$$(pl.cost):"")+" ♥",()=>playDate(k,d,pl),S.cash<(pl.cost||0)])}
  return out;
}
function playDate(k,d,pl){
  const p=pp(k),first=!p.dv.includes(d.id),t=pl.label+" · "+P[k].n;
  S.cash-=pl.cost||0;if(pl.en)S.en=cl(S.en+pl.en);
  if(pl.at&&L[pl.at])S.at=pl.at;
  if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++;
  p.dv=p.dv.filter(x=>x!==d.id);p.dv.push(d.id);p.cx=S.dn;
  fxDo(k,Object.assign({sp:first?6:2},d.fx||{}));if(p.st<2)p.st=2;
  const ch=choices(k,d.ch,t,()=>afterScene(1));
  cut(t,arr(d.scene).map(pn=>Object.assign({_k:k},pn)),ch.length?ch:[["Walk home",()=>afterScene(1)]],{src:d.id,k});
}

// ---------- texts ----------
// Each morning one text may arrive from someone you have met, when its condition holds (no more than three waiting). A text
// takes no slot. bid:true counts as a bid for attention. A text with need (a place) and due (days) asks you to be there:
// saying yes is a promise, kept by going there that day, broken at dawn after it.
function morning(){
  if(S.inbox.length>=3)return;
  const ids=Object.keys(TEXTS).filter(id=>{const t=TEXTS[id];return S.bt[id]==null&&!S.inbox.some(m=>m.id===id)&&P[t.k]&&S.pp[t.k]&&S.pp[t.k].met
    &&(t.leg==null||legIn(t.leg))&&whenOk(t.k,t.when)});
  if(!ids.length)return;
  const id=pick(ids);S.inbox.push({id,d:S.dn});
  if(TEXTS[id].bid)pp(TEXTS[id].k).bid[0]++;
}
function dawn(){
  // kept promises are done; one still to come waits; one whose day has passed is broken
  S.prom=S.prom.filter(p=>{if(p.kept)return false;if(now()<=p.due)return true;
    if(P[p.k]){scar(p.k,8,4);bond(p.k,-5);rem(p.k,"You said you'd be there and you weren't")}log(whoName(p.k)+" waited for you. You never showed.");return false});
  S.inbox=S.inbox.filter(m=>{const t=TEXTS[m.id];if(!t||t.due==null||S.dn-m.d<=t.due)return true;if(P[t.k]){bond(t.k,-2);rem(t.k,"Left on read")}return false});
}
function promiseKept(id){for(const p of S.prom)if(!p.kept&&(p.id===id||p.what===id)){p.kept=1;if(P[p.k]){bond(p.k,3);trust(p.k,3)}log("You kept your word to "+whoName(p.k)+".")}}
function showText(id){
  const t=TEXTS[id];if(!t)return;const k=t.k,n=P[k]?P[k].n:"Unknown number";
  const used=()=>{S.inbox=S.inbox.filter(m=>m.id!==id);markB(id);if(P[k]){meet(k);const p=pp(k);p.cx=S.dn;if(t.bid)p.bid[1]++}};
  let ch=choices(k,t.opts,"Text from "+n,null,used);
  if(t.need&&typeof t.need==="string")ch=[["\"I'll be there.\"",()=>{used();S.prom.push({id,k,at:t.need,due:(S.dn+(t.due||0))*SL().length+SL().length-1,what:t.what||""});log("You told "+n+" you'd be there.")}],
    ["\"Can't, sorry.\"",()=>{used();bond(k,-1)}],...ch];
  if(!ch.length)ch=[["OK",used]];
  cut("Text from "+n,[{kind:"phone",who:[[k,"flat"]],say:[[k,t.text]],insert:t.photo}],ch,{src:id,k});
}

// ---------- calls ----------
// A call rings at the start of its slot when its leg, day, slot and condition hold, or when a call effect queued it. It
// waits for the end of any scene. Answering counts as contact and as meeting; Decline and "Can't talk" leave a bid
// unanswered. A call takes no slot.
function callsDue(){
  const s=slotId(S.sl);
  for(const id in CALLS){const c=CALLS[id];
    if(S.bt[id]!=null||S.pend.includes("call:"+id)||c.slot==null)continue;
    if((c.leg==null||legIn(c.leg))&&(c.wd==null||inr(wdNow(),c.wd))&&inr(s,c.slot)&&whenOk(c.k,c.when))pq("call:"+id)}
  S.calls=S.calls.filter(q=>{if(q.leg===S.leg&&(q.wd==null||q.wd===wdNow())&&(q.slot==null||q.slot===s)){pq("call:"+q.id);return false}return true});
}
function ringCall(id){
  const c=CALLS[id];if(!c||S.bt[id]!=null)return;
  const k=c.k,n=P[k]?P[k].n:"Unknown number",p=P[k]?pp(k):null;
  if(p&&c.bid)p.bid[0]++;
  const ans=()=>{markB(id);if(p){meet(k);p.cx=S.dn;if(c.bid)p.bid[1]++}
    const sc=arr(c.scene).filter(x=>x.kind!=="ring").map(pn=>Object.assign({_k:k},pn)),ch=choices(k,c.ch,n);
    cut(n,sc,ch.length?ch:[["Hang up",0]],{src:id,k})};
  cut("Call from "+n,[{kind:"ring",who:[[k,"flat"]],cap:n+" is calling."}],[["Answer",ans],["Decline",()=>{markB(id);if(p)p.mood=p.mood==="up"?"flat":p.mood}],
    ["Can't talk",()=>{markB(id);log("You let "+n+" know you can't talk.")}]],{src:id,k});
}

// ---------- the street ----------
// On a move, at most once a slot: a written encounter from the town's street.json may stop you, if its place, slot, leg,
// day, gap (days since it last played, 5 unless set) and condition allow. It takes no slot.
function streetRoll(){
  if(S.se1===now()||r()>=.3)return;
  const s=slotId(S.sl),w=STREET.filter(e=>(S.se[e.id]==null||S.dn-S.se[e.id]>=(e.gap||5))&&(!e.at||e.at===S.at||HOOK.resolve(e.at)===S.at)
    &&(!e.slot||inr(s,e.slot))&&(e.leg==null||legIn(e.leg))&&(e.wd==null||inr(wdNow(),e.wd))&&whenOk(null,e.when));
  if(!w.length)return;
  const e=pick(w);S.se1=now();
  const used=()=>{S.se[e.id]=S.dn};
  const ch=choices(null,e.ch,e.title||placeName(S.at),null,used);
  cut(e.title||placeName(S.at),e.scene,ch.length?ch:[["Go on",used]],{src:e.id});
}

// ---------- the epilogue ----------
// Each person you met gives their card: the variant an epi effect picked (an index), else the first whose condition holds.
// K7's epi.js builds the End of the Dock and Noche Buena from these.
function folkEpi(){
  const out=[];
  for(const k in S.pp){if(!S.pp[k].met)continue;const es=arr((EPIP[k]||{}).epi||(LN[k]||{}).epi);if(!es.length)continue;
    const v=S.pp[k].epi,e=typeof v==="number"&&es[v]?es[v]:es.find(x=>whenOk(k,x.when));if(e)out.push(Object.assign({k},e))}
  return out;
}
const dockOf=k=>arr((EPIP[k]||{}).dock);

// ---------- tokens (stand-in for K3's tokens.js) ----------
// Pronoun tokens follow the person's casting ({he:k} and the rest, bible 1.2); player tokens follow the save. Real riders
// never enter story text: {winner} and {leader} are "the winner" and "the points leader" until race.js knows better.
const PRON={m:{he:"he",He:"He",him:"him",his:"his",hers:"his",himself:"himself",man:"man",son:"son",brother:"brother",king:"king",mr:"Mr",nephew:"nephew"},
  w:{he:"she",He:"She",him:"her",his:"her",hers:"hers",himself:"herself",man:"woman",son:"daughter",brother:"sister",king:"queen",mr:"Ms",nephew:"niece"},
  x:{he:"they",He:"They",him:"them",his:"their",hers:"theirs",himself:"themselves",man:"person",son:"child",brother:"sibling",king:"monarch",mr:"Mx",nephew:"nibling"}};
const ord=n=>n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th");
function tok0(s,k){
  return String(s).replace(/\{(\w+)(?::(\w+))?\}/g,(m,a,b)=>{
    if(b){const q=P[b],c=HOOK.castOf(b)||(q&&q.g==="he"?"m":q&&q.g==="she"?"w":"x");return (PRON[c]||PRON.x)[a]||m}
    switch(a){case"me":return S.me.first+" "+S.me.last;case"mylast":return S.me.last;case"mynum":return "Number "+S.me.num;case"desc":return "the ski";
      case"place":return resNow().p?ord(resNow().p):"";case"pos":return tab().pos?ord(tab().pos):"";case"leader":return "the points leader";
      case"winner":return "the winner";case"town":return CITY0.n||"";case"trophy":return CITY0.trophy||"";case"days":return String(daysToLine());default:return m}});
}
//@tokens (K3)
//@people (K3)
//@love (K3)
//@road (K2)
//@race (K5)
//@rivals (K5)
//@money (K6)
//@law (K6)
//@fame (K6)
//@music (K6)
//@sponsor (K6)
//@tap (K6)
//@cut (K4)
//@ui (K4)
//@phone (K4)
//@map (K4)
//@kinds (K4)
//@photo (P3)
//@create (K7)
//@open (K7)
//@epi (K7)
//@talk (K8)
//@cloud (K8)

// Test hooks for tests/kernel.mjs, only when the page asked for them before this script ran.
if(window.__tourTest)CITY.t={get S(){return S},set S(v){S=v},T:()=>T,P,LN,PK,BEAT,WHEN,FX,EV,HOOK,SEAM,DAY_HOOKS,SLOT_HOOKS,
  boot,begin,render,slotStart,slotEnd,skipTo,nextFixed,fixedNow,talkTo,playBeat,go,rest,whenOk,fxDo,pq,dispatch,showText,morning,
  packAdd,packGet,town,save,loadSave,fresh,leg,now,wdNow,slotId,open,modal,MQ:()=>MQ,cut,beatPick,placeActs,present:at=>HOOK.present(at),where:k=>HOOK.where(k),folkEpi,linesOf,pp};

// The app opens in the story.
CITY.enter();
if(adult())boot();
})();
