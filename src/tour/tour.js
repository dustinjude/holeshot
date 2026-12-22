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
const PACKV=/*@packv*/null;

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
  opening:null,                                 // K7 open.js: the first ten minutes, before the clock starts
  title:null,                                   // K7 open.js: what the title screen offers beside the season button
  // conseq.js and gossip.js (the consequence spine): whether a person is not speaking to you, whether a place is closed to
  // you, whether a push (a joke, a flirt, a date, a text, a treat) is refused (null: it lands; "": it goes ahead and lands
  // nothing; anything else: refused), what word has reached a person, and the ways back from a lockout. closed says
  // whether a place is closed to you now (a ban the story does not override); cxOff gives love's contact clock back the
  // days someone was not speaking to you; skipStop says why "Skip to …" should stop here (a demand nobody has heard yet),
  // or "" to go on; fits says whether lines fit the caption band (cut.js).
  lockOf:k=>null,banAt:at=>null,resist:()=>null,rumorSay:k=>[],amends:()=>[],closed:at=>false,cxOff:k=>0,skipStop:()=>"",fits:()=>true,
  noDice:null,found:null,lieOk:null,lieLab:null,coin:null,dShut:()=>false,encPost:null,endingPlay:null,endingInfo:null,
};

// ---------- the save ----------
// tech 4.1. pp(k) is made on first use, so people from packs loaded later get a record when they are first touched.
// The kernel adds: hub (a hub in progress), sst (the last slot whose hooks ran), drunk (drink chosen tonight), hap (today's
// local happening), owed (a fixed slot whose choice is made but whose scene is not over), d0 (the morning snapshot), hearts (♥ choices made today), aseq (the absolute slot count).
const fresh=()=>{const R=(T&&T.rules)||{},st=R.start||{},g=legs()[0]||{id:"L0",c:"mia",from:"2026-11-01"};return {v:1,seed:Math.floor(r()*1e9),made:0,
  // The default racer is Dustin Charrier #40 on his own Miami ski (liv.model): black with pink and cyan, as the model is
  // painted, so the colours here are what the law would describe. create.js (K7) is where the player changes any of it.
  me:{first:"Dustin",last:"Charrier",num:40,liv:{hull:"#16171b",trim:"#ff4fa3",slash:"#35d6e8",plate:"#ffffff",gear:["#16171b","#ff4fa3"],model:"miami"},eye:"everyone"},
  dn:dnOf(g.from),sl:0,li:0,leg:g.id,c:g.c,wd:1,at:"",lodge:"home",ph:"home",
  en:80,mood:60,sk:{ride:0,wrench:0,charm:0,fit:0,flow:0},hung:0,banged:0,wear:0,spare:0,rental:0,
  // credit: what a charge could not take from clean money (road.js, HOOK.pay); money.js (K6) settles it.
  cash:st.cash!=null?st.cash:6200,credit:0,dirty:0,debt:{boyd:0,fav:0,since:null,vos:0},roof:0,wash:{},claims:[],bay7Due:0,parts:[],c14:0,
  heat:0,lheat:{},desc:null,case:0,pin:null,impound:0,
  fol:st.fol!=null?st.fol:2400,clip:null,clips:[],press:[],ep:[],spm:st.spm!=null?st.spm:50,spon:{},mus:{rep:0,tracks:[],label:"",shows:[]},
  rv:{},res:{},tab:{},seq:0,edge:[],rform:{},fear:{},band:null,bets:[],
  pp:{},cast:{},f:{},bt:{},se:{},sec:[],ult:[],prom:[],inbox:[],calls:[],keeps:[],cards:[],side:"",
  adr:0,fly:{},trav:"",hv:[],visited:[],bl:[],log:[],pend:[],cut:null,irq:0,over:0,fin:null,seen1:{},
  hub:null,owed:null,sst:-1,drunk:0,hap:null,d0:null,hearts:{dn:-1,n:0},holder:"",side1:{},qhold:0,runs:[],shows:0,news:[],
  // The consequence spine (gossip.js, conseq.js) and branching engine (branch.js): what the town knows, the power lane,
  // places closed to you, five gate records and branching state. An older save gets these empty, as a new season does.
  rumors:[],faction:"",bans:{},gates:{},br:{}}};
let S=null;
function loadSave(){
  try{const o=JSON.parse(load(KEY));if(o&&o.v===1){const f=fresh();for(const k in o)f[k]=o[k];return f}}catch(e){}
  return null;
}
const save=()=>{if(S)store(KEY,JSON.stringify(S))};
// A person who starts with history (people.json start:{b,t,hid}, e.g. an ex) starts from those meters instead.
const st0=k=>(P[k]&&P[k].start)||{};
const mkp=k=>({b:st0(k).b??5,t:st0(k).t??50,cap:100,met:0,seen:-1,mood:"flat",sp:(P[k]&&P[k].sp0)||0,jl:0,wo:0,st:0,excl:0,hid:st0(k).hid??0,trav:0,taken:0,cx:-1,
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
let TITLE3D=false;
function title3d(on){
  if(on===TITLE3D)return;
  if(on){
    if(HS&&typeof HS.preview==="function"&&!host.classList.contains("hub")&&!host.classList.contains("mk")){
      const ok=HS.preview(true,{name:"Dustin",full:"Dustin Charrier",num:40,hull:"#00d4c8",trim:"#ff4fa3",craft:0,model:"miami",avatar:"m1"},{x:.5,y:.66,size:.76});
      if(ok){TITLE3D=true;host.classList.add("title3d");}
    }
  }else{
    TITLE3D=false;host.classList.remove("title3d");
    if(HS&&typeof HS.preview==="function"&&!host.classList.contains("mk")&&!host.classList.contains("hub"))HS.preview(false);
  }
}
// One screen at a time: the gate until the player has said they are an adult, the title screen until a season is
// running, the story after.
function show(){
  const on=adult(),live=on&&READY&&S&&S.made;
  $("gate").hidden=on;$("home").hidden=!on||!!live;
  const v=$("kview");if(v)v.hidden=!live;
  let go=$("begin");
  if(on&&!go){go=document.createElement("button");go.type="button";go.id="begin";go.className="go";$("free").before(go)}
  if(go){go.hidden=!READY;go.textContent=S&&(S.made||S.op)?"Continue the season":"Start the season"}
  if(HOOK.title)HOOK.title();
  title3d(on&&!live&&!HOOK.isOpen()&&!host.hidden);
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
// apiPing is the public seam's (api.js): it is told after everything a tap does, so it can say when a scene has closed.
let apiPing=()=>{};
const did1=fn=>{const a=snap();fn();render();HOOK.toast(deltas(a,snap()));apiPing()};
// The panel whose choice is being carried out, only while that choice runs: gossip.js reads who was in it, so a witness
// is someone the scene showed and never whoever a stale dialog held. pickNow runs a choice of the open dialog under it.
let TAPPED=null;
const pickNow=f=>{TAPPED=modal.cur;try{f[1]&&f[1]()}finally{TAPPED=null}if(!open()&&MQ.length&&!(S&&S.over))draw(...MQ.shift())};

// ---------- taps ----------
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t)return;
  if(t.id==="adult"){store("tour.adult","1");return boot()}
  if(t.id==="racing"||t.id==="free")return CITY.leave();
  if(t.dataset.ch!=null){const f=modal.ch[+t.dataset.ch];if(!f||f[2])return;HOOK.shut();
    return did1(()=>pickNow(f))}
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
const LOADFIX=[];
async function boot(){
  show();if(READY||boot.on)return;boot.on=1;
  try{
    T=await getJSON("packs/tour.json");
    for(const c of ["tr","mia","epi"])try{await packGet(c)}catch(e){}
    S=loadSave()||fresh();
    await HOOK.packIn(S.c).catch(()=>{});
    if(S.made)for(const f of LOADFIX)f(S);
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
// A new season starts on the first leg's first morning. When the packs hold an opening (ev:"open" beats), open.js (K7)
// plays it first, creation included, and hands day one's night to the clock (HOOK.opening returns true while it has it).
function begin(){
  title3d(false);
  if(!S.made&&HOOK.opening&&HOOK.opening())return;
  if(!S.made){S.made=1;S.d0=snap();log("Day one of the season.");save();slotStart()}
  else slotStart();
}

// The contract with the racing page (shell.js and bridge.js): while the story is on screen window.CITYON is true and the
// race neither runs nor draws. leave() hides the story and shows free play's setup; enter() brings the story back, and is
// what free play's "Back to the tour" button calls.
const CITY=window.CITY={
  enter(){HS.city(true);host.hidden=false;render();host.scrollTop=0;},
  leave(){title3d(false);host.hidden=true;HS.city(false);}
};

// The kernel's own few styles, for its stand-in screen and dialog; K4's tour.css replaces them.
{const st=document.createElement("style");st.textContent=`.kmodal{position:fixed;inset:0;display:grid;align-items:end;background:#000a;z-index:5}.kmodal[hidden]{display:none}
.ksheet{max-width:560px;margin:0 auto;width:100%;background:var(--bg);border-top:2px solid var(--accent);padding:16px 16px max(16px,env(safe-area-inset-bottom,0px))}
.ksheet h3{margin:0 0 8px;font:400 20px Bungee,sans-serif}.kpic{color:var(--mute);margin:0 0 8px;font-size:13px}.kline{margin:0 0 10px;color:var(--mute)}
.kbody p{margin:0 0 10px}`;root.appendChild(st)}

//@clock
//@events
//@folk
//@tokens
//@people
//@love
//@road
//@race
//@rivals
//@money
//@law
//@fame
//@music
//@sponsor
//@tap
//@cut
//@ui
//@phone
//@map
//@kinds
//@photo
//@create
//@open
//@epi
//@talk
//@cloud
//@world
//@gossip
//@conseq
//@branch
//@hub
//@api
//@town

// Test hooks for tests/kernel.mjs, only when the page asked for them before this script ran.
if(window.__tourTest)CITY.t={get S(){return S},set S(v){S=v},T:()=>T,P,LN,PK,BEAT,WHEN,FX,EV,HOOK,SEAM,DAY_HOOKS,SLOT_HOOKS,
  boot,begin,render,slotStart,slotEnd,skipTo,nextFixed,fixedNow,talkTo,playBeat,go,rest,whenOk,fxDo,pq,dispatch,showText,morning,
  packAdd,packGet,town,save,loadSave,fresh,leg,now,wdNow,slotId,open,modal,MQ:()=>MQ,cut,beatPick,placeActs,present:at=>HOOK.present(at),where:k=>HOOK.where(k),folkEpi,linesOf,pp,
  // The consequence spine, for tests/conseq.mjs.
  CQ,rumorLog,rumorTick,conseqTick,lockSet,lockOf,lockLift,banSet,banAt,rollCollision,factionSet,factionBetray,demandAdd,tipHeat,
  did1,serve,stage,venueOf,rumorSpread,demandActs,ovSet,GAP_HOOKS,
  // Branching engine, for tests/branch.mjs.
  gateSet,GR,endingOf,dGate,dShutD,dCond,dCrowd,dYield,forkBook,encFind,encPlay,encRoll,branchInfer,brTick,BR_ENGINE,
  brHead,g2Culprit,gateActive,confront,outcome,throwVerdict,bandJudge,weekendBook,pass,sleepNow};

// The app opens in the story.
CITY.enter();
if(adult())boot();
})();
