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
const PACKV={"tr":"1cdb407318","mia":"f5f4d06fd1","doh":"efe71549d2","pat":"bb1ad3cc32","cay":"8d3fc9da4d","dab":"aa5f1cd31b","olb":"fe9d4ad29e","gyr":"1cbc6754a6","tob":"2770273491","hav":"67c788ccad","epi":"ef175c9682"};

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
// The hooks are time passing, not the tap that set it going: while they run nothing reads the panel just tapped (tour.js
// TAPPED), so what the world does at the turn of a slot or a day has no witnesses from a scene that is already over.
function untapped(f){const tp=TAPPED;TAPPED=null;try{f()}finally{TAPPED=tp}}
function slotHooks(){if(S.sst===now())return;S.sst=now();untapped(()=>{for(const h of SLOT_HOOKS){h.f();if(S.over)return}})}
function dayHooks(){untapped(()=>{for(const h of DAY_HOOKS){h.f();if(S.over)return}})}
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
  // A fixed beat on an engine seam (the meeting, qualifying, a moto, Bay 7...) plays first and the seam still runs after
  // it in the same slot; only hosp and press are seams whose content a pack beat replaces (nour_hosp, nour_cold).
  const sm=seamAt(g,wd,s),eng=sm&&!sm.story&&!["hosp","press"].includes(sm.v)?{kind:"seam",key,v:sm.v,story:sm.story,g,wd,slot:s}:null;
  const b=fixedBeat(g.id,wd,s);if(b)return {kind:b.hub?"hubopen":"beat",key,b,then:eng};if(sm)return {kind:"seam",key,v:sm.v,story:sm.story,g,wd,slot:s};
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
  if(it.kind==="beat")return playBeat(it.b,{fixed:1,key:it.key,done:it.then?()=>{const f=SEAM[it.then.v];if(f)f({g:it.then.g,wd:it.then.wd,slot:it.then.slot,v:it.then.v,done});else done()}:done});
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
// texts and calls still wait. It never skips past a promise due in between: it stops on that day and says why. Nor past
// whatever HOOK.skipStop names (conseq.js: a demand made on the way that nobody has heard yet), so it is heard in time.
function nextFixed(){
  const g=leg();if(!g)return null;
  // A departure after the leg's last day (L0's on wd6, L2's on 10 Jan after the gap) is still this leg's: look up to it.
  // Skipping across the last day runs legCheck, which plays L2's gap on the way (road.js).
  const dep=seamsOf(g).find(x=>x.v==="depart");
  const n=SL().length,end=(Math.max(legEndDn(g),dep?legStart(g)+dep.wd-1:-1)+1)*n;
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
    const why=HOOK.skipStop();
    if(why&&now()<t.abs){log("Skipping stopped: "+why);break}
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
// A queued beat was picked when it was queued (its chance rolled then), so it is not rolled again here.
EV.beat=id=>{const b=BEAT[id];if(b&&!b.in&&beatLive(b,{any:1,rolled:1}))playBeat(b,{free:1})};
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
  // Postcards (packs.mjs later): a town person's texts on a later leg, from epi.json, offered like any text.
  for(const k in EPIP)for(const t of arr(EPIP[k].later))if(!TEXTS[t.id])TEXTS[t.id]=Object.assign({},t,{k,later:1});
  laterGhosts();
}
// A postcard's sender whose pack is gone is put back in P from the carried record (name, casting, portraits), so the text
// shows their name and face. Only for someone you met; like a keeper, they are never in town.
function laterGhosts(){
  if(!S)return;
  for(const k in EPIP){const e=EPIP[k];if(!arr(e.later).length||P[k]||!S.pp[k]||!S.pp[k].met)continue;
    const c=Object.keys((EPI&&EPI.people)||{}).find(c=>EPI.people[c][k]===e);
    P[k]=Object.assign({},e.who||{},{id:k,c,away:1,art:{people:e.art}})}
}
// A follower out of their own town speaks and keeps hours from their follow block (tech 2.5, 4.4).
const following=k=>!!(S&&S.pp[k]&&S.pp[k].trav&&P[k]&&P[k].c!==S.c&&EPIP[k]&&EPIP[k].follow);
const linesOf=k=>{if(following(k)){const f=EPIP[k].follow;return Object.assign({},LN[k]||{},{greet:f.greet,chats:f.chats,race:f.race})}return LN[k]||{}};

// ---------- people ----------
// stage: trust under 20 is -1; otherwise bond under 15 is 0, under 35 is 1, under 60 is 2, and 60 or more is 3 (tech 4.5).
const stage=k=>{const p=pp(k);return p.t<20?-1:p.b<15?0:p.b<35?1:p.b<60?2:3};
// Where you stand with someone for what they say and offer: someone who is not speaking to you (a lockout, conseq.js)
// stands where "done with you" does, whatever their trust.
const standK=k=>HOOK.lockOf(k)?-1:stage(k);
// How many pushes of one kind (a joke, a flirt, a treat, ...) have been made at someone today: p.rx is {dn, n:{kind:
// count}}, counted by conseq.js as each is made.
const rxN=(k,kind)=>{const x=S&&S.pp[k]&&S.pp[k].rx;return x&&x.dn===S.dn?x.n[kind]||0:0};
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
  // Written ultimatums only: a demand (a row with kind, conseq.js) is read by ultopen.
  ult:(v,k)=>S.ult.some(u=>u.k===k&&!u.kind&&!u.done&&(v===true||u.id===v))===(v!==false),
  ultdue:(v,k)=>S.ult.some(u=>u.k===k&&!u.kind&&!u.done&&u.due===S.dn)===v,
  style:(v,k)=>!!P[k]&&inr(P[k].style,v), dz:(v,k)=>!!P[k]&&inr(P[k].dz,v),
  promise:(v,k)=>pk_(k,p=>!!p.prom&&p.prom.r===rnd()&&p.prom.ok===v),
  cast:(v,k)=>!!P[k]&&inr(HOOK.castOf(k),v),
  // other people
  spo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].sp>=n), jlo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].jl>=n),
  woo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].wo>=n),
  // Added 1 Dec 2026 (tech 2.7): another person's trust at least n ({rafael:40}), the condition twin of the tk effect.
  tk:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].t>=n),
  // Added 1 Dec 2026 (tech 2.7): at least n dates played with each person named ({ari:3}). dc counts every date played;
  // an older save has only dv, the distinct dates seen, which is a floor.
  dates:v=>Object.entries(v).every(([o,n])=>{const p=S.pp[o];return !!p&&Math.max(p.dc||0,arr(p.dv).length)>=n}),
  // Added 1 Dec 2026 (tech 2.7): you have fitted a part (an id from rules.parts, or a list: any of them), or none of them;
  // your ski is impounded right now (law.js sets S.impound at a pinch; it ends with the leg).
  part:v=>arr(v).some(x=>S.parts.includes(x)), nopart:v=>!arr(v).some(x=>S.parts.includes(x)),
  impound:v=>!!S.impound===v,
  // Added 1 Dec 2026 (tech 2.7): at least n chats had with each person named ({marlo:2}); a chat plays once, so p.cs (the
  // chats had) is the count.
  chats:v=>Object.entries(v).every(([o,n])=>{const p=S.pp[o];return !!p&&arr(p.cs).length>=n}),
  // A love secret about you has leaked (love.js leakNow marks it with via; a confession is not a leak): true for any,
  // false for none, or a person id for one that reached that person (kept from them, or from everyone with a claim).
  // leakd: a love secret has leaked. true or false for any; a person id for a secret involving that person (whoever it
  // reached); {to:id} for one that reached that person (head writer, Dec 1).
  leakd:v=>{const L=S.sec.filter(s=>s.via&&s.kind==="love");if(v===false)return !L.length;if(v===true)return L.length>0;
    if(v&&typeof v==="object"){const o=v.to;return L.some(s=>s.o===o||(s.o==="*"&&s.k!==o))}return L.some(s=>s.k===v)},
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
  // ["nico","camille"]: this weekend's result has the first ahead of the second ("you" is the player). race.js (K5) fills
  // resNow().rv with each rival's weekend place; until then, or with either place missing, it is false.
  rr:v=>{const x=resNow();if(!x.done||!Array.isArray(v)||v.length!==2)return false;const at=o=>o==="you"?x.p:(x.rv||{})[o];
    const a=at(v[0]),b=at(v[1]);return a!=null&&b!=null&&a<b},
  last:v=>tab().last>=v, lastx:v=>tab().last!=null&&tab().last<=v, lastdnf:v=>(tab().lastBand==="dnf")===v,
  ahead:v=>has(resNow().ahead,v), behind:v=>has(resNow().behind,v), mahead:v=>has(resNow().mahead,v), mbehind:v=>has(resNow().mbehind,v),
  contact:v=>has(resNow().contact,v), holeshot:v=>!!resNow().holeshot===v,
  pos:v=>tab().pos>=v, posx:v=>!!tab().pos&&tab().pos<=v, stand:v=>!!tab().pos&&tab().pos<=v,
  gap:v=>tab().gap>=v, gapx:v=>tab().gap!=null&&tab().gap<=v, lead:v=>!!tab().lead===v, alive:v=>(tab().alive!==false)===v,
  wins:v=>(tab().wins||0)>=v, pods:v=>(tab().pods||0)>=v, streak:v=>(tab().streak||0)>=v, qual:v=>resNow().qual!=null&&resNow().qual<=v,
  rpos:v=>Object.entries(v).every(([o,n])=>((tab().rpos||{})[o]||0)>=n), rposx:v=>Object.entries(v).every(([o,n])=>{const x=(tab().rpos||{})[o];return x!=null&&x<=n}),
  // The Desert Crown's standings at Havasu (two motos on R9 wd4): race.js keeps each rider's Crown place in res.R9.crown.
  crownp:v=>Object.entries(v).every(([o,n])=>{const x=((S.res&&S.res.R9&&S.res.R9.crown)||{})[o];return x!=null&&x<=n}),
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
  // {boyd:n} adds n dollars (negative pays down), {boyd:"favour"} a favour owed, {boyd:"clear"} clears the dollars and the
  // favours owed to that person (Boyd's favours are S.debt.fav; anyone else's S.fav[w]). money.js (K6) keeps the same rule.
  debt:v=>{for(const [w,n] of Object.entries(v)){
    if(n==="clear"){if(w==="boyd"){S.debt.boyd=0;S.debt.fav=0;S.debt.since=null}else{S.debt[w]=0;if(S.fav)delete S.fav[w]}continue}
    if(w==="boyd"){if(n==="favour")S.debt.fav++;else{S.debt.boyd=Math.max(0,S.debt.boyd+n);if(S.debt.since==null&&n>0)S.debt.since=S.dn}}else S.debt[w]=Math.max(0,(S.debt[w]||0)+n)}},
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
  holder:v=>{S.holder=v}, card:v=>{for(const x of arr(v))if(!S.cards.includes(x))S.cards.push(x)}, side:v=>{S.side=v;flagSet("tr_side_"+v)},
  band:v=>{S.band=Object.assign({leg:S.leg,dn:S.dn,verdict:null},v)},
  bet:v=>{S.bets.push(Object.assign({leg:S.leg,dn:S.dn},v))},
  qualdrop:()=>{S.qualdrop=S.leg}, rental:v=>{S.rental=v?1:0},
  ride:v=>HOOK.ride(v),
};
function fxDo(k,fx){
  if(!fx)return;
  if(P[k])meet(k);
  // Effects that give (card, part, keep, flag and the rest) apply before effects that start something (run, ride, show,
  // cue), whatever order the keys are written in, so what was given is in hand when it starts: tamsin_lights'
  // card:"hav_card_lights" is held when run:"hav_r_bag" builds its tiles. Otherwise the written order holds.
  const keys=Object.keys(fx),last=keys.filter(c=>FX_LAST.has(c));
  for(const c of [...keys.filter(c=>!FX_LAST.has(c)),...last]){const f=FX[c];if(f)f(fx[c],k,P[k]?pp(k):null);else note("Unknown effect "+c);if(S.over)return}
}
const FX_LAST=new Set(["run","ride","show","cue"]);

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
  // A choice whose need (a condition) fails is hidden, unless it carries why: then it shows disabled with the reason.
  const needFail=typeof c.need==="object"&&c.need&&!whenOk(k,c.need);
  if(needFail&&!c.why)return null;
  // A shop choice that gives a part you have already fitted (fx.part) is hidden: buying it again would do nothing.
  if(c.fx&&typeof c.fx.part==="string"&&S.parts.includes(c.fx.part))return null;
  const lab=HOOK.tok(c.t,k)+(c.heart?" ♥":"")+(c.cost?" · "+$$(c.cost):"")+(c.dcost?" · "+$$(c.dcost)+" dirty":"")+(needFail&&c.why?" ("+HOOK.tok(c.why,k)+")":"");
  return [lab,()=>{
    // love.js (K3) records which choice this tap made, so a secret it creates knows whether it was a night.
    if(HOOK.chosen)HOOK.chosen(k,c);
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
//
// The menu's pushes can be refused (HOOK.resist, conseq.js): a joke, a flirt, a treat or a date asked of someone who is
// cold, who hates the tone, whose gate you are under or who has had enough today is a shut-down, not a line. Someone who
// is not speaking to you turns away with one cold line; that is no contact, and their menu holds only the ways back.
function greetOf(k){
  const p=pp(k),g=linesOf(k).greet||{},st=standK(k),m=p.mood,
    pool0=(g[st]||{})[m]||(g[st]||{})[m==="cold"?"down":"flat"]||[],
    pool=arr(pool0).filter(x=>typeof x==="string"||((!x.at||x.at===S.at||HOOK.resolve(x.at)===S.at)&&whenOk(k,x.when))).map(x=>x.x||x);
  if(!pool.length)return "…";
  let i=Math.floor(r()*pool.length);if(pool.length>1&&i===p.gl)i=(i+1)%pool.length;p.gl=i;return pool[i];
}
function talkTo(k){
  if(!P[k])return;
  meet(k);const p=pp(k),q=P[k],lk=HOOK.lockOf(k),g=greetOf(k);
  if(lk){
    // One cold line (their "done with you" greeting, else how they are when cold), and the day of last contact stays put.
    const pn=g!=="…"?{say:[[k,g]]}:{cap:q.cold||q.n+" looks straight through you."};
    cut(q.n,[Object.assign({bg:S.at,who:[[k,"cold"]]},pn)],talkMenu(k),{src:"greet:"+k,k});return}
  p.cx=S.dn;
  // After the greeting they bring up what has reached them about you: two things at most, each said once (gossip.js),
  // and only as many as fit the caption band with the greeting (cut.js HOOK.fits); the rest wait for the next greeting.
  cut(q.n,[{bg:S.at,who:[[k,p.mood]],say:[[k,g],...HOOK.rumorSay(k,ls=>HOOK.fits([g,...ls])).map(x=>[k,x])]}],talkMenu(k),{src:"greet:"+k,k});
}
function talkMenu(k){
  const p=pp(k),q=P[k],m=[],re=linesOf(k).react||{};
  for(const c of chatsFor(k))m.push([HOOK.tok(c.ask,k),()=>runChat(k,c)]);
  for(const d of dateOpts(k))m.push(d);
  if(HOOK.talk)m.push(["Say something in your own words",()=>HOOK.talk(k)]);
  if(re.listen)m.push(["Listen",()=>react(k,"listen",{b:2,t:1})]);
  if(re.joke)m.push(["Joke",()=>react(k,"joke",{b:1},"funny")]);
  // gate names the love gate (tech 4.6) that love.js applies: flirt here, ask for a date below.
  if(re.flirt&&HOOK.heartOk(k,{heart:true,gate:"flirt"}))m.push(["Flirt ♥",()=>react(k,"flirt",{sp:3},"bold",1)]);
  // One treat a day. A treat that is refused is not charged.
  if(Array.isArray(q.treat)){const [n,c]=q.treat;m.push(["Buy "+n+(c?" · "+$$(c):""),()=>{if(HOOK.resist(k,"treat"))return;
    S.cash-=c||0;fxDo(k,{b:3});log("You buy "+q.n+" "+n+".");afterScene(1)},S.cash<(c||0)||rxN(k,"treat")>0])}
  m.push(["Leave",0]);
  return m;
}
// Conversations for where you stand: one a day per person, st -1 ones only for coming back from "done with you", the ones
// that something has just made possible first, then the closest. Someone who is not speaking to you has only the st -1
// ones, and none at all while the lockout is a ban or has a price of its own: words do not pay that.
function chatsFor(k){
  const p=pp(k),st=standK(k),lk=HOOK.lockOf(k);
  if(p.chat===S.dn||(lk&&(lk.banned||lk.amend)))return [];
  return arr(linesOf(k).chats).filter(c=>!p.cs.includes(c.id)&&(c.st===-1?st<0:st>=(c.st||0))&&st<=(c.stx==null?3:c.stx)&&whenOk(k,c.when))
    .sort((a,b)=>(b.when?1:0)-(a.when?1:0)||(b.st||0)-(a.st||0)).slice(0,2);
}
function runChat(k,c){
  const p=pp(k),t=P[k].n,used=()=>{p.chat=S.dn;if(!p.cs.includes(c.id))p.cs.push(c.id);xp("charm",2)};
  const scene=c.scene||[{bg:S.at,who:[[k,c.mood||p.mood]],say:[[k,c.line]]}];
  const ch=choices(k,c.opts,t,()=>afterScene(1),used);
  cut(t,scene,ch.length?ch:[["Go on",()=>{used();afterScene(1)}]],{src:c.id,k});
}
// Listen, joke and flirt: non-repeating deck from the person's react pools for their mood, with optional live follow-up.
// HOOK.resist is asked first: true means the push was refused and its shut-down has played; "" means it goes ahead but
// lands nothing (the second of its kind today, or a second Listen); null means it lands.
function react(k,kind,fx,tone,heart){
  const res=HOOK.resist(k,kind);if(res)return;
  const lands=res==null;
  const p=pp(k),pools=(linesOf(k).react||{})[kind]||{};
  const norm=list=>arr(list).filter(x=>typeof x==="string"||(x&&whenOk(k,x.when))).map(x=>typeof x==="string"?x:(x&&x.x)||"").filter(Boolean);
  const moodKey=p.mood==="cold"?"down":p.mood;
  const primary=norm(pools[moodKey]||pools.flat);
  const all=[...new Set([...primary,...norm(pools.flat),...norm(pools.up),...norm(pools.down)])];
  const pool=primary.length?primary:all.length?all:["…"];
  const rl=p.rl||(p.rl={}),seen=rl[kind]||(rl[kind]=[]);
  let fresh=pool.filter(x=>!seen.includes(x));
  if(!fresh.length)fresh=all.filter(x=>!seen.includes(x));
  if(!fresh.length){const last=seen[0];seen.length=0;fresh=all.filter(x=>x!==last);if(!fresh.length)fresh=pool}
  const line=pick(fresh);
  const idx=seen.indexOf(line);if(idx>=0)seen.splice(idx,1);
  seen.unshift(line);if(seen.length>Math.max(all.length,6))seen.length=Math.max(all.length,6);
  const apply=()=>{
    if(!lands)return;
    if(heart){if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++}
    fxDo(k,fx);if(tone)HOOK.tone(k,tone);
  };
  const ch=[["Go on",()=>{apply();afterScene(1)}]];
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.unshift(["Reply in your own words",()=>{apply();HOOK.talk(k,{seed:line,owe:1})}]);
  }
  cut(P[k].n,[{bg:S.at,who:[[k,p.mood]],say:[[k,line]]}],ch,{src:kind+":"+k,k});
}

// ---------- beats ----------
// A beat plays at its leg, day and slot (fixed: at the start of the slot, filling a seam), waits at a place (at) as an
// action with its label, or comes to you (ev). once is the default; rep:"day" or rep:"leg" lets it play again.
function seenB(b){const x=S.bt[b.id];if(x==null||b.once===false)return false;
  return b.rep==="day"?x.d===S.dn:b.rep==="leg"?x.l===S.leg:true}
const markB=id=>{S.bt[id]={d:S.dn,l:S.leg}};
const timeOk=b=>(b.leg==null||legIn(b.leg))&&(b.wd==null||inr(wdNow(),b.wd))&&(b.slot==null||inr(slotId(S.sl),b.slot));
// o.rolled: the beat was already picked with its when (a chance rolled once there), so chance is not rolled again.
const noChance=w=>{if(!w||w.chance==null)return w;const x=Object.assign({},w);delete x.chance;return x};
const beatLive=(b,o={})=>!!b&&!seenB(b)&&(o.any||timeOk(b))&&whenOk(b.k,o.rolled?noChance(b.when):b.when);
// A var group plays one member: the first by pri (highest first), then file order, whose when holds. Once one has played
// the whole group is done. A group gate (vgate, the same when on every member that carries one) is read first: when it
// fails no member plays and the slot is free. stat ignores it, as it ignores every condition.
function varPick(name,o={}){
  const ms=VARS[name]||[];
  if(ms.some(m=>S.bt[m.id]!=null&&seenB(m)))return null;
  const gm=ms.find(m=>m.vgate);if(gm&&!o.stat&&!whenOk(gm.k,gm.vgate))return null;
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
// A host's live parts: their panels are spliced in after the host's and their choices (up to two each) join the host's set.
// A var group's members share their name's parts.
// A part's in may name its var group's id or any member: it joins whichever member plays.
const partsOf=b=>{const ids=b.var?[b.var,...(VARS[b.var]||[]).map(m=>m.id)]:[b.id];
  return [...new Set(ids.flatMap(i=>PARTS[i]||[]))].filter(x=>!seenB(x)&&whenOk(x.k,x.when))};
// One level of nesting: a part (or a hub conversation) may host parts of its own. A host's scene is each live part followed
// by that part's live parts; a part played as a hub conversation brings its own. A nested part plays only inside its
// parent part, so never when the parent did not, and never on its own (cueChain and EV.beat refuse any beat with in).
const sceneParts=b=>b.hub?[]:partsOf(b).flatMap(x=>b.in?[x]:[x,...partsOf(x)]);
// Plays a beat as a cutscene. o.done ends a fixed item; o.free means it uses no slot (a beat that came to you); otherwise
// it uses the slot it was played in. The beat (its parts, and its var group) is marked seen once a choice is made.
function playBeat(b,o={}){
  if(typeof b==="string")b=BEAT[b];if(!b)return;
  // Cues this beat queues (fx cue) play right after it, back to back in the same slot, before its own ending (the slot
  // passing, or a fixed item's done): no slot, recap or call comes between (the finale: hav_res cues hav_shore, which cues
  // enddock). pend0 is what was waiting before, so only this beat's own cues are taken.
  const pend0=new Set(S.pend);
  const k=P[b.k]?b.k:null,t=HOOK.tok(b.title||b.label||(k?P[k].n:""),k),parts=sceneParts(b);
  if(k)meet(k);
  const used=()=>{if(o.key&&S.bt[o.key]==null){S.bt[o.key]={d:S.dn,l:S.leg};S.owed={key:o.key,n:0,sleep:0}}
    if(S.bt[b.id]!=null&&seenB(b))return;markB(b.id);for(const x of parts)markB(x.id);
    if(b.var)for(const m of VARS[b.var]||[])if(S.bt[m.id]==null)markB(m.id);
    if(b.cost)S.cash-=b.cost;if(b.fx)fxDo(k,b.fx);
    // A part's own cost and fx apply as it plays, as its owner's (camille_camp sets camille_saw on the part).
    for(const x of parts){if(x.cost)S.cash-=x.cost;if(x.fx)fxDo(P[x.k]?x.k:null,x.fx)}};
  const fin=()=>{if(o.done)o.done();else afterScene(o.free?0:1)};
  const after=()=>{const ids=[];S.pend=S.pend.filter(e=>{const m=/^beat:(.+)$/.exec(e);if(m&&!pend0.has(e)){ids.push(m[1]);return false}return true});cueChain(ids,fin)};
  const scene=[...arr(b.scene).map(pn=>Object.assign({_k:k},pn)),...parts.flatMap(x=>arr(x.scene).map(pn=>Object.assign({_k:x.k},pn)))];
  const ch=[...choices(k,b.ch,t,after,used),...parts.flatMap(x=>choices(x.k,x.ch,t,after,used).slice(0,2))];
  cut(t,scene,ch.length?ch:[["Go on",()=>{used();after()}]],{src:b.id,k,summary:t});
}
// Plays cued beats one after another, then fin. A part never plays on its own; "enddock" is the End of the Dock.
function cueChain(ids,fin){
  if(!ids.length)return fin();
  const id=ids.shift(),rest=()=>cueChain(ids,fin);
  if(id==="enddock")return HOOK.enddock(rest);
  // A cue may name a var group (its name) or any member: the whole group resolves, and the first passing member by pri plays.
  const g=BEAT[id]&&BEAT[id].var||(VARS[id]?id:null);
  const b=g?varPick(g,{any:1}):BEAT[id];
  if(b&&!b.in&&beatLive(b,{any:1,rolled:!!g}))playBeat(b,{done:rest});else rest();
}
// The End of the Dock as a cue target (tech 2.2: the season's last scene). epi.js (K7) replaces this stand-in: the frame
// from tr/endings.json dock, then the dock variant of whoever waits (the highest bond + trust + spark among your claims),
// then endings.wait; with no claim, endings.alone.
HOOK.enddock=HOOK.enddock||(done=>{
  if(S.bt.enddock!=null)return done();markB("enddock");
  const ks=claims().filter(k=>dockOf(k).length).sort((a,b)=>{const x=pp(a),y=pp(b);return (y.b+y.t+(y.sp||0))-(x.b+x.t+(x.sp||0))});
  const E=(EPI&&EPI.endings)||{},panels=[...arr(E.dock),...(ks[0]?dockOf(ks[0]).map(pn=>Object.assign({_k:ks[0]},pn)):[])];
  // Nobody waiting: the first alone beat whose when holds (the last has none).
  const alone=()=>{const al=arr(E.alone),b=al.find(x=>!x.when||whenOk(null,x.when))||al[al.length-1];
    if(!b)return done();cut("The End of the Dock",arr(b.scene),[["Go on",()=>{if(b.fx)fxDo(null,b.fx);done()}]],{src:"enddock:alone"})};
  // Someone waiting: their dock panels, then wait's scene. Until epi.js, every wait choice is played as walk (turn and alone
  // are K7's: the next claim's dock panels, or the alone beats).
  const w=E.wait;
  if(!ks[0])return panels.length?cut("The End of the Dock",panels,[["Go on",alone]],{src:"enddock"}):alone();
  if(w&&arr(w.ch).length)return cut("The End of the Dock",[...panels,...arr(w.scene).map(pn=>Object.assign({_k:ks[0]},pn))],
    arr(w.ch).map(c=>[c.t,()=>{if(c.fx)fxDo(ks[0],c.fx);done()}]),{src:"enddock",k:ks[0]});
  cut("The End of the Dock",panels.length?panels:[{kind:"card",cap:"The end of the dock."}],[["Go on",done]],{src:"enddock"});
});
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
    &&(x.d==null||(wdNow()-1)%x.d[0]===x.d[1])&&(x.faction==null||inr((S&&S.faction)||"none",x.faction))&&(x.when==null||whenOk(k,x.when));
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
  const p=pp(k),out=[];if(!HOOK.heartOk(k,{heart:true,gate:"ask"}))return out;
  for(const d of arr(linesOf(k).dates)){const pl=DATES[d.plan];if(!pl||(pl.slot&&!inr(slotId(S.sl),pl.slot))||!whenOk(k,d.when))continue;
    // A date at a place that is closed to you (conseq.js venue bans) is not offered: the date would walk you in.
    if(pl.at&&HOOK.closed(HOOK.resolve(pl.at)||pl.at))continue;
    // Asking can be refused: then nothing is paid and no date is had.
    out.push(["Take "+P[k].n+" out: "+pl.label+(pl.cost?" · "+$$(pl.cost):"")+" ♥",()=>{if(HOOK.resist(k,"date"))return;playDate(k,d,pl)},S.cash<(pl.cost||0)])}
  return out;
}
function playDate(k,d,pl){
  const p=pp(k),first=!p.dv.includes(d.id),t=pl.label+" · "+P[k].n;
  S.cash-=pl.cost||0;if(pl.en)S.en=cl(S.en+pl.en);
  if(pl.at&&L[pl.at])S.at=pl.at;
  if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++;
  p.dv=p.dv.filter(x=>x!==d.id);p.dv.push(d.id);p.cx=S.dn;p.dc=(p.dc||0)+1;
  // A played date is seen like a beat, so seen:"ari_d_colada" reads it.
  markB(d.id);
  fxDo(k,Object.assign({sp:first?6:2},d.fx||{}));if(p.st<2){if(typeof setSt==="function")setSt(k,2);else p.st=2}
  // gossip.js hears of the date through this: seen, unless the two of you are hidden.
  if(HOOK.onDate)HOOK.onDate(k);
  const ch=choices(k,d.ch,t,()=>afterScene(1));
  cut(t,arr(d.scene).map(pn=>Object.assign({_k:k},pn)),ch.length?ch:[["Walk home",()=>afterScene(1)]],{src:d.id,k});
}

// ---------- texts ----------
// Each morning one text may arrive from someone you have met, when its condition holds (no more than three waiting). A text
// takes no slot. bid:true counts as a bid for attention. A text with need (a place) and due (days) asks you to be there:
// saying yes is a promise, kept by going there that day, broken at dawn after it.
function morning(){
  if(S.inbox.length>=3)return;
  laterGhosts();
  const ids=Object.keys(TEXTS).filter(id=>{const t=TEXTS[id];return !slotText(t)&&textLive(id)});
  if(!ids.length)return;
  const id=pick(ids);S.inbox.push({id,d:S.dn});
  if(TEXTS[id].bid)pp(TEXTS[id].k).bid[0]++;
}
// A text that can arrive now: not seen, not already waiting, from someone met, on its leg, its condition holding. Nothing
// arrives from someone who is not speaking to you; it can still come once they speak to you again.
function textLive(id){const t=TEXTS[id];return S.bt[id]==null&&!S.inbox.some(m=>m.id===id)&&P[t.k]&&S.pp[t.k]&&S.pp[t.k].met
  &&!HOOK.lockOf(t.k)&&(t.leg==null||legIn(t.leg))&&whenOk(t.k,t.when)}
// A text whose condition names a slot (a Sunday-night card text, a goodnight) is not one of the morning's texts: it
// arrives at the start of that slot, every such text whose condition holds, past the morning's limit of three waiting.
const slotText=t=>!!(t&&t.when&&t.when.slot!=null);
function slotTexts(){
  for(const id of Object.keys(TEXTS))if(slotText(TEXTS[id])&&textLive(id)){S.inbox.push({id,d:S.dn});if(TEXTS[id].bid)pp(TEXTS[id].k).bid[0]++}
}
slotHook(6,"slottexts",()=>slotTexts());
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
// ---------- tokens ----------
// Joined into tour.js at //@tokens (docs/tour/tech.md 2.10; WRITING.md 4.1). Fills the text tokens in a line and returns
// plain text: the kernel escapes whatever comes back (panelText, choiceOf), so a player's name or a town's name can never
// carry markup into the page. It replaces the kernel's stand-in through HOOK.tok.
//
// Pronoun tokens ({he:k} and the rest) follow the person's casting (people.js castOf): a two-casting person's locked or
// current casting, else a one-casting person's g. The player has no pronouns. Player tokens follow the save; {me} and
// {mylast} print the racing name (Dustin Charrier by default), and the checker keeps them out of crime and ♥ lines.
// Real riders never enter story text: {leader} and {winner} name a rival or the player, else "the points leader" and
// "the winner". An unknown token, or a pronoun token for someone not loaded, is left as written, so a slip shows instead of vanishing.

const TOKP={m:{he:"he",him:"him",his:"his",hers:"his",himself:"himself",man:"man",son:"son",brother:"brother",king:"king",mr:"Mr",nephew:"nephew"},
  w:{he:"she",him:"her",his:"her",hers:"hers",himself:"herself",man:"woman",son:"daughter",brother:"sister",king:"queen",mr:"Ms",nephew:"niece"},
  x:{he:"they",him:"them",his:"their",hers:"theirs",himself:"themselves",man:"person",son:"child",brother:"sibling",king:"monarch",mr:"Mx",nephew:"nibling"}};
const up1=s=>s?s[0].toUpperCase()+s.slice(1):s;
const ordn=n=>n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th");
// A person's pronoun set: m, w or x (x for anyone unknown, so a token never prints a wrong gender).
const pronOf=k=>{const c=HOOK.castOf(k);if(c==="m"||c==="w")return c;const g=P[k]&&P[k].g;return g==="he"?"m":g==="she"?"w":"x"};

// Colour words for the hull description ("the blue-and-yellow ski"), by the nearest of a few plain colours.
const HUES=[["black",[20,20,20]],["white",[240,240,240]],["grey",[128,128,128]],["silver",[192,192,192]],["red",[200,30,30]],["orange",[240,130,20]],
  ["yellow",[245,200,30]],["green",[30,150,60]],["teal",[0,128,128]],["blue",[30,90,210]],["navy",[20,30,90]],["purple",[120,50,160]],["pink",[240,120,170]],["gold",[200,160,60]]];
function hueName(hex){
  const m=/^#?([0-9a-f]{6})$/i.exec(String(hex||""));if(!m)return "";
  const n=parseInt(m[1],16),c=[n>>16,(n>>8)&255,n&255];let best="",d0=1e9;
  for(const [nm,v] of HUES){const d=(c[0]-v[0])**2+(c[1]-v[1])**2+(c[2]-v[2])**2;if(d<d0){d0=d;best=nm}}
  return best;
}
// {desc}: the chrome wrap while VOS sponsors you (it replaces your livery on the water, tech 2.2), else the description
// the law wrote, else your own livery.
function descText(){
  if(S.spon&&S.spon.vos)return "the chrome ski";
  const d=S.desc||(S.me&&S.me.liv)||{},a=hueName(d.hull),b=hueName(d.trim);
  return a&&b&&a!==b?"the "+a+"-and-"+b+" ski":a?"the "+a+" ski":"the ski";
}
// A rival (a tour person on the water) by name, the player as "you", anyone else as the fallback.
const rivalName=(id,fall)=>id==="me"||id==="you"?"you":P[id]&&P[id].tour?P[id].n:fall;

function tokFill(s,k){
  // Trophy names start with "The" (house style). After a "the " already written, the token drops its own article,
  // so "the {trophy}" never prints "the The ...".
  s=String(s==null?"":s).replace(/\b(the)\s+\{trophy\}/gi,(m,t)=>t+" {trophy:the}");
  return s.replace(/\{(\w+)(?::(\w+))?\}/g,(m,a,b)=>{
    if(a==="trophy"&&b==="the")return String((typeof CITY0!=="undefined"&&CITY0.trophy)||"").replace(/^the\s+/i,"");
    if(b){if(!P[b])return m;const lo=a[0].toLowerCase()+a.slice(1),set=TOKP[pronOf(b)];
      if(set[lo]==null)return m;return a===lo?set[lo]:up1(set[lo])}
    const me=S.me||{};
    switch(a){
      case "me":return [me.first,me.last].filter(Boolean).join(" ");
      case "mylast":return me.last||"";
      case "mynum":return "Number "+me.num;
      case "desc":return descText();
      case "place":{const p=resNow().p;return p?ordn(p):""}
      case "pos":return tab().pos?ordn(tab().pos):"";
      case "leader":return rivalName(tab().leaderk||tab().leader,"the points leader");
      case "winner":return rivalName(resNow().winner,"the winner");
      case "town":return CITY0.n||"";
      case "trophy":return CITY0.trophy||"";
      case "days":return String(daysToLine());
      default:return m}
  });
}
HOOK.tok=(s,k)=>tokFill(s,k);
// ---------- people ----------
// Joined into tour.js at //@people (docs/tour/tech.md 4.5, S7, S10, S16). Castings, who is young or shielded, who is in
// town, where each person is in a slot and who is at a place. It replaces the kernel's stand-ins through HOOK.castOf,
// HOOK.inTown, HOOK.where and HOOK.present. The records themselves (pp, stage, bond, trust, scar, meet, gossip) stay the
// kernel's; love.js adds the romance fields to them as it first needs each one.

// ---------- castings ----------
// A two-casting role (cast:{design, both}) is cast by the player's eye setting: "men" casts every role as a man, "women"
// as a woman, "everyone" uses the role's designed casting. S.cast[k] locks at the first meeting (meet in folk.js), and
// before that the casting follows the current setting, so a change in You still shows the right face. Anyone else has
// no casting (null) and their own g.
function castOfK(k){
  const q=P[k];if(!q||!q.cast)return null;
  if(S&&S.cast[k])return S.cast[k];
  const eye=S&&S.me&&S.me.eye,d=q.cast.design==="w"?"w":"m";
  if(q.cast.both===false)return d;
  return eye==="men"?"m":eye==="women"?"w":d;
}
HOOK.castOf=k=>castOfK(k);
// A panel's casting key (S10): the sorted castings of the two-casting people in it, "camille:w,nico:m", or "" when nobody
// in it has two castings. It picks that combination's own picture, establishing shot and chain (photo.js).
const castKey=who=>[...new Set(arr(who).map(w=>Array.isArray(w)?w[0]:w).filter(k=>P[k]&&P[k].cast))].sort().map(k=>k+":"+castOfK(k)).join(",");

// ---------- the young and the shielded (S16) ----------
// young is anyone under 25, whether or not the pack says so: never romanceable, never flirted with, in written lines or
// live ones. shield names the topics a person is kept out of by name (romance, nightlife, betting, crime).
const youngK=k=>{const q=P[k];return !!q&&(q.young===true||(typeof q.age==="number"&&q.age<25))};
const shieldK=(k,topic)=>!!P[k]&&arr(P[k].shield).includes(topic);
// Whether a person can be romanced at all: rom, an adult of 25 or more, and not shielded from romance.
// It fails closed: a romanceable person with no age is not romanced.
const romOk=k=>{const q=P[k];return !!q&&!!q.rom&&typeof q.age==="number"&&q.age>=25&&!youngK(k)&&!shieldK(k,"romance")};

// ---------- schedules (S7) ----------
// A row [place | "@role" | "<c>:<place>" | "<set>", from, to, rule] covers a slot when its hours cover the slot's anchor
// hour (from inclusive, to exclusive, hours past 24 after midnight). Among the rows that cover it, a row with any rule key
// (leg, wd, d, dow, when) beats a row with none, and among rows of the same kind the first listed wins. A row whose place
// does not resolve in this town is passed over, so a follower's @role row falls through to the next one where the town
// has no such role.
function rowCovers(k,row,h){
  const from=row[1],to=row[2],x=row[3]||{};
  if(!((h>=from&&h<to)||(h+24>=from&&h+24<to)))return false;
  return rowRule(k,x);
}
const rowRule=(k,x)=>(x.leg==null||legIn(x.leg))&&(x.wd==null||inr(wdNow(),x.wd))&&(x.dow==null||inr(dow(),x.dow))
  &&(x.d==null||(wdNow()-1)%x.d[0]===x.d[1])&&(x.faction==null||inr((S&&S.faction)||"none",x.faction))&&(x.when==null||whenOk(k,x.when));
// A row's wear (the outfit its kit is dressed in, packs.mjs) is not a rule: a row with only wear is a plain row.
const rowSpec=row=>!!row[3]&&Object.keys(row[3]).some(k=>k!=="wear");
const schedRows=k=>arr(following(k)?EPIP[k].follow.sched:P[k]&&P[k].sched);
function schedOf(k,h=hourNow()){
  const rows=schedRows(k);
  for(const spec of [true,false])for(const row of rows)if(rowSpec(row)===spec&&rowCovers(k,row,h)){const at=HOOK.resolve(row[0]);if(at)return at}
  return null;
}
// Whether any row of a person's schedule can place them in this leg at some hour (a tour person "resolves in this leg").
const schedHere=k=>schedRows(k).some(row=>rowRule(k,row[3]||{})&&!!HOOK.resolve(row[0]));

// ---------- in town, where, present (tech 4.4) ----------
// In town: their own pack is the current town; a tour person whose schedule resolves in this leg; a follower from the
// first leg after they joined (or Rory, who always travels); someone holding a "see you at Havasu" promise on the last
// race leg while both of you are free; a fly-out covering today; this leg's crew.
function inTownK(k){
  const q=P[k];if(!q||!S)return false;const p=S.pp[k],g=leg();
  if(q.c===S.c)return true;
  if(q.trav)return true;
  if(p&&p.trav&&(p.travLi==null||S.li>p.travLi))return true;
  if(S.fly[k]&&S.fly[k].leg===S.leg&&S.dn>=S.fly[k].from&&S.dn<=S.fly[k].to)return true;
  if(g&&arr(g.crew).includes(k))return true;
  if(S.hv.includes(k)&&g&&g===legs().filter(x=>x.kind==="race").slice(-1)[0]&&!(p&&p.taken))return true;
  if(q.tour||q.c==="tr")return schedHere(k);
  return false;
}
// Where someone is this slot, or null (not in town, or on the phone). A person shielded from nightlife is never placed at
// a bar or a party at Night: a place with the bar or party role, as the checker reads it, or of that kind.
function whereK(k){
  if(!HOOK.inTown(k))return null;
  const at=schedOf(k);
  if(at&&slotId(S.sl)==="n"&&shieldK(k,"nightlife")&&L[at]&&(arr(L[at].roles).some(x=>x==="bar"||x==="party")||/bar|party|club/.test(L[at].kind||"")))return null;
  return at;
}
HOOK.inTown=k=>inTownK(k);
HOOK.where=k=>whereK(k);
HOOK.present=at=>Object.keys(P).filter(k=>HOOK.where(k)===at);

// ---------- a person at a glance (for the People tab, K4) ----------
const ROMST=["","Flirting","Seeing","Together","Ex","All in","Fling","Far","On a break"];
function personCard(k){
  const q=P[k];if(!q)return null;const p=pp(k);
  return {k,n:q.n,cast:castOfK(k),stage:stage(k),b:Math.round(p.b),t:Math.round(p.t),met:!!p.met,here:HOOK.inTown(k),at:HOOK.where(k),
    rom:romOk(k),state:ROMST[p.st]||"",tell:typeof sparkTell==="function"?sparkTell(k):"",taken:!!p.taken,hid:!!p.hid,excl:!!p.excl,
    // Not speaking to you (a lockout, conseq.js): the People tab says so on their card.
    lock:HOOK.lockOf(k)?"Not speaking to you":""};
}
// ---------- love ----------
// Joined into tour.js at //@love (docs/tour/tech.md 4.6; GDD 5.4; romance brief 2–7; bible 1.13, 4.16). The relationship
// model: spark, jealousy and worry, the states and their claims, the gates, the town limits, locks, the young and the
// shielded, the tones table, secrets and leaks, the confrontation, the contact clock, the bid ledger, homecomings,
// ultimatums, wait clocks, straying by neglect, betrayal candidates, the "Look up." surprise, the morning after, and Vale's
// contract. Numbers come from tour.json rules.love, with the GDD's values as defaults.
//
// It plugs into the kernel by assignment only: HOOK.heartOk and HOOK.tone, the love entries of FX and WHEN, the event
// kinds leak, conf, nag, end, surprise, home, ult, fight, morn, reveal and stray, and its own day and slot hooks. A ♥
// choice that cannot be offered is hidden, never shown disabled. A lock hides ♥ choices only: tones still move spark.

const LDEF={gates:{flirt:[28,15],ask:[35,35],kiss:45,night:[55,40],talk:[60,50,40,3],keys:[80,70,2],fling:[45,20],follow:[50,60]},
  contact:{nag:4,end:10},bids:[0.8,0.5,0.3],bidUp:{b:4,t:2,sp:4},bidDown:{b:-6,jl:10},leakCap:0.4,leakBase:0.05,
  leakSrc:{tie:0.5,clip:0.8,rival:0.5,fling:0.6,lux:0.3,fame:0.1,teamhotel:0.2},weightFall:2,hearts:3,adr:{hours:6,x:1.5},
  style:{secure:0.7,anxious:1.5,avoidant:1,volatile:1.3},flirt:{loved:[4,8],hated:-3},apart:{day:1,max:7},stale:{days:3,day:-1},
  fight:-5,lie:[0.3,0.05,0.004],neglect:{b:60,t:35,days:7},surprise:{b:70,jl:40,chance:0.15},jlx:[30,50,65,85],floor5:25};
const LR=()=>{const R=(T&&T.rules&&T.rules.love)||{},o=Object.assign({},LDEF,R);o.gates=Object.assign({},LDEF.gates,R.gates||{});
  o.leakSrc=Object.assign({},LDEF.leakSrc,R.leakSrc||{});return o};
// Love's own corner of the save: the leg last seen (for arrivals), Vale's deal as last seen, checks done once a leg.
const LV=()=>S.lv||(S.lv={leg:S.leg,dn:S.dn,vdeal:false,vck:{},surp:{},morn:null});
const VALE="vale",VDEAL="mia_vale_deal",VBREACH="mia_vale_breach",VOUT="mia_vale_out";

// ---------- states and claims ----------
// 0 none, 1 flirting, 2 seeing, 3 together, 4 ex, 5 all in, 6 fling, 7 far, 8 on a break (romance brief 2.3). A claim on
// you: seeing, together, all in, far, and a fling you lied to (6.1). On a break is frozen: no claim and no clock.
const CLAIMST=[2,3,5,7];
const claimK=k=>{const p=S.pp[k];return !!p&&(CLAIMST.includes(p.st)||(p.st===6&&p.lied>0))};
const claimsK=()=>Object.keys(S.pp).filter(claimK);
const partnerK=k=>{const p=S.pp[k];return !!p&&(claimK(k)||p.st===6||p.st===8)};
const styleX=k=>(LR().style||{})[P[k]&&P[k].style]||1;
function setSt(k,s){
  const p=pp(k),old=p.st;if(old===s)return;
  p.st=s;p.stDn=S.dn;p.stLi=S.li;
  if((s===3||s===5)&&old!==3&&old!==5)p.togR=rnd();
  if(s===5)p.sp=Math.max(p.sp,LR().floor5);
  if(CLAIMST.includes(s)&&!CLAIMST.includes(old)&&p.cx<0)p.cx=S.dn;
  if(s===4){p.excl=0;p.nagd=null;p.endq=0;
    // A fling that ended badly holding a crime secret about you can reach the case (tech 6.1, tr_case_tip).
    if(P[k]&&P[k].town==="heart"&&S.sec.some(x=>x.k===k&&x.kind==="crime"&&!x.done))flagSet("tr_case_tip")}
  // gossip.js hears a change of state (going official, a split) through this.
  if(HOOK.onSt)HOOK.onSt(k,old,s);
}
// Flirting starts with spark 20+ and bond 28+, and falls back to none when spark drops under 15 (romance brief 2.3).
function stateTick(k){
  const p=S.pp[k];if(!p||!romOk(k))return;
  if(p.st===0&&p.sp>=20&&p.b>=28&&!limitNow().noNew)setSt(k,1);
  else if(p.st===1&&p.sp<15)setSt(k,0);
}

// ---------- the meters ----------
// Spark: ×1.5 inside the adrenaline window; Rory's gains halved until the flag rory_lit is set (the beat sets it, and so
// does rory_hold without playing it); never under 25 when all in; a
// fall marks "Cooling". Nobody young or shielded from romance has spark at all.
function spAdd(k,v){
  const p=S.pp[k];if(!p||!P[k]||!v||youngK(k)||shieldK(k,"romance"))return;
  const R=LR();let d=v;
  if(d>0){if(S.adr>0)d*=(R.adr&&R.adr.x)||1.5;if(k==="rory"&&!flagOn("rory_lit"))d*=.5;if(d>=4)p.lastNew=S.dn}
  else p.cool=S.dn;
  p.sp=cl(p.sp+d);if(p.st===5)p.sp=Math.max(p.sp,R.floor5);
  stateTick(k);
}
// Jealousy only for someone with a claim on you, or a crush (spark 50+), and scaled by their style.
function jlAdd(k,v){
  const p=S.pp[k];if(!p||!P[k]||!v)return;
  // jlAt is the slot jealousy last rose, so the gossip bus does not charge again for a scene that already did.
  if(v>0){if(!(claimK(k)||p.sp>=50)||youngK(k))return;v*=styleX(k);p.jlAt=now()}
  p.jl=cl(p.jl+v);
}
const woAdd=(k,v)=>{const p=S.pp[k];if(p&&P[k])p.wo=cl(p.wo+v)};
FX.sp=(v,k)=>spAdd(k,v);FX.jl=(v,k)=>jlAdd(k,v);FX.wo=(v,k)=>woAdd(k,v);
FX.spk=v=>each(v,(o,n)=>spAdd(o,n));FX.jlk=v=>each(v,(o,n)=>jlAdd(o,n));FX.wok=v=>each(v,(o,n)=>woAdd(o,n));
FX.rom=(v,k)=>{if(!P[k])return;if(v&&v!==4&&!romOk(k)){note(whoName(k)+" is never romanced");return}setSt(k,v)};
FX.romk=v=>each(v,(o,s)=>FX.rom(s,o));
FX.jlall=(v,k)=>{for(const o of claimsK())if(o!==k&&P[o])jlAdd(o,v)};
// A follower is in the paddock from the leg after they joined (people.js inTown).
{const trav0=FX.trav;FX.trav=(v,k,p)=>{trav0(v,k,p);if(p){if(p.trav&&p.travLi==null)p.travLi=S.li;if(!p.trav)p.travLi=null}}}
// A standing promise of no lies is kept until a lie breaks it (Vale's vale_nolies). Like every standing promise it is
// judged per round (tech 2.7 promise): promDay sets it kept again at each new round, so a lie breaks that round only.
{const prom0=FX.promise;FX.promise=(v,k,p)=>{prom0(v,k,p);if(p&&p.prom&&/nolies/.test(p.prom.id))p.prom.ok=true}}
// An overnight with a romanced person: the morning after plays from their lines (tech 2.5 morning).
{const sleep0=FX.sleep;FX.sleep=(v,k,p)=>{sleep0(v,k,p);if(v&&p&&romOk(k)){p.nt=S.dn;if(arr(LN[k]&&LN[k].morning).length)LV().morn=k}}}

// Spark is shown only as tells (GDD 5.4).
function sparkTell(k){
  const p=S.pp[k];if(!p)return "";
  if(p.cool!=null&&S.dn-p.cool<=2&&p.sp<80)return "Cooling";
  const s=p.sp;return s>=80?"Can't keep it off their face":s>=60?"Texts you after midnight":s>=40?"Looks at you a beat too long":s>=20?"Keeps finding reasons to be near you":"";
}

// ---------- the tones table ----------
// A loved tone warms spark by 4 to 8, a hated one cools it by 3, whatever the choice, even while a lock hides the ♥
// choices (GDD 5.4), so a romance can open late without starting from nothing.
HOOK.tone=(k,tone)=>{
  const q=P[k];if(!q||!q.tones||!tone)return;const R=LR();
  if(arr(q.tones.love).includes(tone)){const [lo,hi]=arr(R.flirt.loved);spAdd(k,lo+Math.round(r()*((hi==null?lo:hi)-lo)))}
  else if(arr(q.tones.hate).includes(tone))spAdd(k,R.flirt.hated);
};

// ---------- gates and limits ----------
// A gate opens an option, never an outcome (GDD 5.4). gateOk names: flirt, ask, kiss, night, talk, keys, fling, follow.
function gateOk(k,name){
  const p=pp(k),G=LR().gates,g=x=>arr(x),b=p.b,t=p.t,sp=p.sp,st=p.st;
  switch(name){
    case "flirt":return b>=g(G.flirt)[0]||sp>=g(G.flirt)[1];
    case "ask":return [2,3,5,6,7].includes(st)||(b>=g(G.ask)[0]&&sp>=g(G.ask)[1]);
    case "kiss":return [1,2,3,5,6].includes(st)&&sp>=g(G.kiss)[0];
    case "night":return [2,3,5,6].includes(st)&&sp>=g(G.night)[0]&&t>=g(G.night)[1]&&!S.drunk;
    case "talk":return b>=g(G.talk)[0]&&t>=g(G.talk)[1]&&sp>=g(G.talk)[2]&&p.dv.length>=(g(G.talk)[3]||3);
    case "keys":return st===3&&b>=g(G.keys)[0]&&t>=g(G.keys)[1]&&p.togR!=null&&rnd()-p.togR>=(g(G.keys)[2]||2)&&(p.homes||0)>=1;
    case "fling":return legIn("road")&&sp>=g(G.fling)[0]&&b>=g(G.fling)[1];
    // Following you on the road has no engine threshold: a town week cannot reach bond 50, so the choice's own need and
    // when decide (heartOkK still refuses the young and the town's limits).
    case "follow":return true;
  }
  return true;
}
// The town's limit (GDD 5.4, WRITING 5.5): restraint (Doha: no kiss and no overnight, with anyone), kissOnly (Toba: a
// kiss at most), and no new romance at the finale (the leg whose week holds the End of the Dock).
function limitNow(){
  const g=leg(),c=CITY0||{};
  return {restraint:!!g&&g.limit==="restraint"||c.limit==="restraint",kissOnly:!!g&&g.limit==="kissOnly"||c.kissOnly===true||c.limit==="kissOnly",
    noNew:!!g&&seamsOf(g).some(x=>x.v==="!enddock")};
}
// What a ♥ choice leads to, read from its then panels: an overnight (the night insert) or a kiss.
function choiceKind(c){
  const ps=[...arr(c.then),...arr(c.win&&c.win.then),...arr(c.lose&&c.lose.then)];
  return c.limit==="night"||ps.some(x=>x&&x.night===true)?"night":c.limit==="kiss"||ps.some(x=>x&&x.kind==="kiss")?"kiss":"";
}
// Whether a ♥ choice shows (tech 4.6 Limits): someone romanceable (rom, 25 or older, not young, not shielded), their lock,
// three ♥ a day, sober, the town limit, and the gate for what the choice is (c.gate from the talk menu, else its panels).
function heartOkK(k,c){
  c=c||{};
  if(!P[k]||!romOk(k))return false;
  const q=P[k],p=pp(k),lim=limitNow(),kind=choiceKind(c);
  if(q.lock&&!whenOk(k,q.lock))return false;
  if(S.hearts.dn===S.dn&&S.hearts.n>=(LR().hearts||3))return false;
  if(S.drunk)return false;
  if(lim.noNew&&!p.st)return false;
  if(kind==="kiss"&&(lim.restraint||!gateOk(k,"kiss")))return false;
  if(kind==="night"&&(lim.restraint||lim.kissOnly||!gateOk(k,"night")))return false;
  if(c.gate&&!gateOk(k,c.gate))return false;
  return true;
}
HOOK.heartOk=(k,c)=>heartOkK(k,c);

// ---------- conditions ----------
WHEN.claim=(v,k)=>!!P[k]&&claimK(k)===v;
WHEN.romn=v=>claimsK().length>=v;
WHEN.romnx=v=>claimsK().length<=v;

// ---------- secrets and leaks ----------
// A secret is {k, o, w, kind, day, src}: about k, kept from o ("*" is everyone with a claim), weight w, kind love or crime.
// While Vale's couple deal holds, being seen with her is content: no love secret about her is made (bible 4.16).
FX.secret=(v,k)=>{
  v=arr(v);
  if(v[0]==="told"){const s=S.sec[S.toldi];if(s)s.w+=v[1]||0;return}
  const kind=v[2]||"love";
  if(k===VALE&&kind==="love"&&flagOn(VDEAL)){note("With the couple deal, being seen with Vale is content");return}
  S.sec.push({k,o:v[0],w:v[1]||0,kind,day:S.dn,src:[],c:S.c,night:CHOSEN&&CHOSEN.night?1:0});
};
// The choice being made in this tap (folk.js choiceOf calls HOOK.chosen before anything it does), so a secret knows
// whether it was a night or a kiss: a night is a choice whose then panels hold the night insert. Cleared once the tap's
// work is over.
let CHOSEN=null;
HOOK.chosen=(k,c)=>{CHOSEN={k,night:choiceKind(c||{})==="night"};queueMicrotask(()=>{CHOSEN=null})};
// A written exposure plays now. It counts as public (a post, a broadcast, a photo) for Vale's contract. leak:"told" is the
// secret told recorded; leak:"heaviest" the heaviest open love secret about anyone; anything else, the scene person's.
function heaviestI(){let i=-1;S.sec.forEach((s,j)=>{if(s.kind==="love"&&!s.out&&!s.done&&(i<0||s.w>S.sec[i].w))i=j});return i}
FX.leak=(v,k)=>{const i=v==="told"?S.toldi:v==="heaviest"?heaviestI():S.sec.findIndex(s=>s.k===k&&!s.out);if(i!=null&&i>=0&&S.sec[i])leakNow(i,"written")};
function leakNow(i,via){const s=S.sec[i];s.out=1;s.via=via;s.lday=S.dn;pq("leak:"+i);valeLeak(s);nourBench(s)}
// nour_benched: a love secret involving Nour gets out, so the broadcast stands her down for the following round (a stand-in
// host, K5). Set at any leg but R9, it is cleared on reaching the leg after the next race leg; S.nbench is where it was set.
function nourBench(s){
  if(s.kind!=="love"||s.k!=="nour"||S.leg==="R9")return;
  S.nbench=S.li;flagSet("nour_benched");
}
slotHook(5.05,"nbench",()=>{
  if(S.nbench==null)return;const nx=legs().findIndex((g,j)=>j>S.nbench&&g.kind==="race");
  if(nx<0||S.li>nx){S.nbench=null;delete S.f.nour_benched}
});
// Confessing to k (romance brief 6.5): every open secret kept from k is told, at the confession's price.
FX.reveal=(v,k)=>{
  if(!P[k])return;const own=S.sec.filter(s=>!s.done&&s.k!==k&&(s.o===k||s.o==="*"));
  if(!own.length)return;for(const s of own){s.out=1;s.done=1;s.conf=1}
  outcome(k,"conf");
};
// A lie: one more on k's count, the secrets kept from k grow by half, and a no-lies promise to k is broken.
FX.lie=(v,k,p)=>{
  if(!p)return;p.lied+=typeof v==="number"?v:1;
  for(const s of S.sec)if(!s.out&&(s.o===k||s.o==="*")&&s.k!==k)s.w=Math.round(s.w*1.5);
  if(p.prom&&/nolies/.test(p.prom.id))p.prom.ok=false;
};
// know:n marks k's trust reveal n (trust 30, 50, 70) as learned now and plays it after the scene; a bigger number is a
// trust level as it is.
FX.know=(v,k,p)=>{
  if(!p)return;const n=+v,lv=n>=1&&n<=3?[30,50,70][n-1]:n;p.know=Math.max(p.know,lv);
  if(n>=1&&n<=3&&arr(P[k].know)[n-1])pq("reveal:"+k+":"+n);
};
EV.reveal=a=>{const [k,n]=a.split(":");const q=P[k];if(!q)return;
  cut(q.n,[{bg:S.at,who:[[k,"flat"]],cap:arr(q.know)[+n-1]||""}],[["Go on",0]],{src:"know:"+k,k})};

// The morning roll (tech 4.6 Secrets): chance = w/100 × (0.05 + sources), capped at 0.4. Returns [chance, how it would
// get out]; a leak through a posted clip is public, one through friends is private.
const tie1=(a,b)=>!!((P[a]&&P[a].ties&&P[a].ties[b])||(P[b]&&P[b].ties&&P[b].ties[a]));
function leakChance(s){
  const R=LR(),src=R.leakSrc;if(s.out||s.done||!s.w||s.k==="quinn")return [0,"none"];
  let add=0,via="tie";
  const to=s.o==="*"?claimsK().filter(o=>o!==s.k):[s.o];
  for(const o of to){if(!P[o])continue;if(tie1(s.k,o))add+=src.tie;
    for(const x in P)if(x!==o&&x!==s.k&&tie1(x,s.k)&&tie1(x,o))add+=src.tie*(HOOK.inTown(x)?1:.1)}
  if(!(s.k===VALE&&flagOn(VDEAL))&&S.clips.some(c=>c.who===s.k&&c.posted!=null&&S.dn-c.posted<=3)){add+=src.clip;via="clip"}
  for(const x of arr(s.src))if(/^rival:/.test(x)){const id=x.slice(6);add+=src.rival*(resNow().done&&arr(resNow().ahead).includes(id)?2:1)}
  if(arr(s.src).includes("fling")||(P[s.k]&&P[s.k].town==="heart"&&S.pp[s.k]&&S.pp[s.k].st===4))add+=src.fling;
  if(P.lux&&HOOK.inTown("lux"))add+=src.lux;
  add+=src.fame*Math.floor((S.fol||0)/1e5);
  if(S.lodge==="teamhotel")add+=src.teamhotel;
  let ch=s.w/100*((R.leakBase??0.05)+add);
  if(S.lodge==="niceplace")ch*=.5;
  return [Math.min(R.leakCap,ch),via];
}
function leakRolls(){
  for(let i=0;i<S.sec.length;i++){const s=S.sec[i];if(s.out||s.done)continue;if(HOOK.noDice&&HOOK.noDice(s))continue;const [ch,via]=leakChance(s);if(ch>0&&r()<ch)leakNow(i,via)}
  // Weight falls 2 a week once the town is behind you.
  if(dow()===1)for(const s of S.sec)if(!s.out&&!s.done&&!HOOK.inTown(s.k))s.w=Math.max(0,s.w-LR().weightFall);
}

// ---------- the confrontation ----------
// A leak, or jealousy 65 (romance brief 6.5–6.6; bible 1.13). The confronting person's lines (leak.confront) set the scene;
// the four choices are always Confess, Lie, Blame the moment (a kiss only, never a night) and Walk out, with the written
// choices' labels where they exist. Each plays the matching panels (leak.confess, leak.lie.ok or .fail, leak.blame,
// leak.walk). A confrontation comes to you and uses no slot.
EV.leak=a=>{
  const i=+a,s=S.sec[i];if(!s)return;
  const to=(s.o==="*"?claimsK().filter(o=>o!==s.k):[s.o]).filter(o=>P[o]);
  if(!to.length){log("Word gets out about you and "+whoName(s.k)+".");return}
  for(const o of to.slice(1))pq("conf:"+i+":"+o);
  confront(i,to[0]);
};
EV.conf=a=>{const j=a.indexOf(":"),i=+a.slice(0,j),o=a.slice(j+1);
  confront(i>=0?i:S.sec.findIndex(s=>!s.done&&s.k!==o&&(s.o===o||s.o==="*")),o)};
// A secret about a kiss, not a night, as recorded when it was made.
const kissOnly=s=>!s.night;
function confront(i,o){
  const q=P[o];if(!q)return;const p=pp(o),s=i>=0?S.sec[i]:null,lk=(LN[o]&&LN[o].leak)||{},t=q.n;
  p.cx=S.dn;p.jlt=0;
  const b=arr(lk.confront).find(x=>whenOk(o,x.when))||null,wc=arr(b&&b.ch);
  const scene=b?arr(b.scene).map(pn=>Object.assign({_k:o},pn)):[{bg:S.at,who:[[o,"cold"]],cap:s?t+" knows.":t+" wants to talk. Now."}];
  const isC=x=>!!(x.fx&&x.fx.reveal),isL=x=>!!(x.fx&&x.fx.lie!=null),isW=x=>!isC(x)&&!isL(x);
  const lab=(f,d)=>{const x=wc.find(f);return x?HOOK.tok(x.t,o):d};
  // A written choice's other effects still apply; the engine does the confessing and the lying.
  const extra=f=>{const x=wc.find(f);if(x&&x.fx){const fx=Object.assign({},x.fx);delete fx.reveal;delete fx.lie;fxDo(o,fx)}};
  const then=(ps,fn)=>()=>{fn();cut(t,arr(ps).map(pn=>Object.assign({_k:o},pn)),[["Go on",0]],{src:"conf:"+o,k:o})};
  if(!s){
    // Jealousy with nothing to find: reassurance lands only at trust 50+; below that it reads as lip service.
    cut(t,scene,[["\"You're the one.\"",()=>{const ok=p.t>=50;jlAdd(o,ok?-10:5);log(ok?t+" lets out a breath and lets it go.":t+" hears you, though it doesn't fully land.");cut(t,[{bg:S.at,who:[[o,ok?"flat":"down"]],cap:ok?HOOK.tok(t+" searches your face for a second, then nods and lets {his:"+o+"} shoulders drop.",o):HOOK.tok(t+" doesn't argue, though {he:"+o+"} still isn't completely convinced.",o),_k:o}],[["Go on",0]],{src:"conf:"+o,k:o})}],[lab(isW,"Walk out"),then(lk.walk,()=>{extra(isW);bond(o,-3)})]],{src:"conf:"+o,k:o});
    return;
  }
  const done=()=>{s.done=1;s.out=1},found=!!s.out||!!(HOOK.found&&HOOK.found(o,s)),ch=[];
  ch.push([lab(isC,"Tell the truth"),then(lk.confess,()=>{done();extra(isC);outcome(o,"conf")})]);
  const llab=HOOK.lieLab&&HOOK.lieLab(o,s,found);
  ch.push([llab||lab(isL,"Lie"),()=>{
    const R=LR(),odds=R.lie[0]+R.lie[1]*lvl("charm")+R.lie[2]*p.t,lok=HOOK.lieOk?HOOK.lieOk(o,s,found):null,okd=lok!=null?lok:r()<odds;
    p.lied++;if(p.prom&&/nolies/.test(p.prom.id))p.prom.ok=false;
    if(okd){s.out=0;s.via=null;s.w=Math.round(s.w*1.5);cut(t,arr(lk.lie&&lk.lie.ok).map(pn=>Object.assign({_k:o},pn)),[["Go on",0]],{src:"conf:"+o,k:o})}
    else then(lk.lie&&lk.lie.fail,()=>{done();outcome(o,found?"worse":"found")})()}]);
  if(s.kind==="love"&&kissOnly(s))ch.push(["Blame the moment",then(lk.blame,()=>{done();outcome(o,"blame")})]);
  ch.push([lab(isW,"Walk out"),then(lk.walk,()=>{extra(isW);if(found){done();outcome(o,"found")}else{jlAdd(o,10);bond(o,-5)}})]);
  cut(t,scene,ch,{src:"conf:"+o,k:o});
}
// How bad it is (romance brief 6.6; GDD 5.4), by o's state: confessed, found out, a step worse (a lie that failed), or
// blamed on the moment. A volatile person who stays adds spark +8 making up.
function outcome(o,mode){
  const p=pp(o),st=p.st,sty=P[o]&&P[o].style;
  if(mode==="conf"){
    scar(o,10,5);jlAdd(o,30);
    const brk=HOOK.coin?HOOK.coin(o):null;
    if(st===3){if(sty!=="secure"||(brk!=null?brk:r()>=.5))setSt(o,8)}else if(st===5){scar(o,10,5);setSt(o,8)}else if(st===6)bond(o,-3);
  }else if(mode==="blame"){if(sty==="secure"){jlAdd(o,10);bond(o,-3)}else{scar(o,5,5);jlAdd(o,15)}}
  else{
    const lv=mode==="worse"?([1,2,7].includes(st)?3:st===3?5:st):st;
    if(lv===3){scar(o,30,20);setSt(o,sty==="secure"||sty==="anxious"?8:4)}
    else if(lv===5){scar(o,45,30);setSt(o,4)}
    else if(lv===6){scar(o,20,10);setSt(o,4)}
    else{jlAdd(o,20);bond(o,-5);if(p.excl)scar(o,10,5)}
    if(mode==="worse"&&(st===5||st===6))bond(o,-10);
  }
  if(sty==="volatile"&&(mode==="conf"||mode==="blame")&&p.st!==4)spAdd(o,8);
}

// ---------- jealousy over time ----------
// It falls 5 a day spent together, 3 a day you were in touch, 1 otherwise; anxious people fade at half speed. Crossing 30
// brings a pointed text, 50 the "who's that?" call (volatile: a confrontation), 65 a confrontation, 85 they act: an
// ultimatum if they have one left, else they end it. Avoidant people withdraw instead (bond drops) until 85.
function jlDay(){
  const X=LR().jlx;
  for(const k in S.pp){const p=S.pp[k];if(!P[k])continue;
    if(p.jl>0){const f=P[k].style==="anxious"?.5:1,c=p.cx>=S.dn-1;p.jl=Math.max(0,p.jl-(c&&HOOK.inTown(k)?5:c?3:1)*f)}
    if(p.jl<X[0]-5)p.jlt=0;
    if(!(claimK(k)||p.sp>=50))continue;
    const at=[...X].reverse().find(x=>p.jl>=x)||0;
    if(at<=(p.jlt||0))continue;p.jlt=at;
    if(P[k].style==="avoidant"&&at<X[3]){bond(k,-5);log(P[k].n+" goes quiet on you.");continue}
    if(at===X[0])pq("nag:"+k+":jl");
    else if(at===X[1])pq(P[k].style==="volatile"?"conf:-1:"+k:"nag:"+k+":call");
    else if(at===X[2])pq("conf:-1:"+k);
    else if(!ultStart(k))pq("end:"+k);
  }
}

// ---------- the contact clock ----------
// cx is the day of last contact (a call, an answered text, being together, a cx effect). A partner nags after 4 days and,
// from 10, may end it: a roll weighted by style, never certain, always through a scene. Gaps reset it (onLeg).
const ENDP={secure:.08,anxious:.2,avoidant:.25,volatile:.15};
function contactDay(){
  const C=LR().contact;
  for(const k of claimsK()){const p=S.pp[k];if(!P[k])continue;
    if(p.cx==null||p.cx===-1)p.cx=p.stDn!=null?p.stDn:S.dn;
    // Someone who is not speaking to you (conseq.js) does not count the days, and the days they were not are given back.
    if(HOOK.lockOf(k))continue;
    if(p.nagd!=null&&p.cx>=p.nagd)p.nagd=null;
    const d=S.dn-p.cx-HOOK.cxOff(k);
    if(d>=C.nag&&p.nagd==null){p.nagd=S.dn;pq("nag:"+k)}
    if(d>=C.end&&!p.endq&&r()<Math.min(.5,(ENDP[P[k].style]||.15)+.02*(d-C.end))){p.endq=1;pq("end:"+k)}
  }
}
EV.nag=a=>{
  const [k,why]=a.split(":"),q=P[k];if(!q)return;const p=pp(k),d=S.dn-p.cx;
  const say=why==="jl"?"Who were you with last night?":why==="call"?"Who's that in the photo? Call me.":d+" days. Are you alive out there?";
  cut(q.n,[{kind:why==="call"?"ring":"phone",who:[[k,why?"cold":"down"]],say:[[k,say]]}],
    [["Call back now",()=>{p.cx=S.dn;bond(k,1);if(why)jlAdd(k,p.t>=50?-10:-3)}],["Later",()=>jlAdd(k,5)]],{src:"nag:"+k,k});
};
EV.end=k=>{
  const q=P[k];if(!q)return;const p=pp(k);p.endq=0;if(!partnerK(k))return;
  // An ending that began in a live line (talk.js sets endLive to that slot) has already been said: the scene opens on
  // the choice, face to face if they are where you are, without the line about the phone that never rings. The mark is
  // used once, and only within two days of the line.
  const live=p.endLive!=null&&now()-p.endLive<=2*SL().length;p.endLive=null;
  cut(q.n,[live?Object.assign({who:[[k,"cold"]],cap:q.n+" means it. Say something, or let it end."},HOOK.where(k)===S.at?{bg:S.at}:{kind:"phone"})
      :{kind:"phone",who:[[k,"cold"]],say:[[k,"I can't keep waiting on a phone that never rings."]]}],
    // Asking gets a break at trust 50, never from someone who cannot stand begging (people.json dealbreaker). An ending
    // that began in a live line was their decision, made with cause (talk.js defect_or_betray): it is final either way,
    // and it leaves a scar.
    live?[["Ask for one more chance",()=>{p.cx=S.dn;scar(k,10,5);setSt(k,4);log("Asking doesn't change it. "+q.n+" ends it.")}],
          ["Let it end",()=>{scar(k,10,5);setSt(k,4);log(q.n+" ends it.")}]]
    :[["Ask for one more chance",()=>{p.cx=S.dn;if(p.t>=50&&!arr(q.dealbreaker).includes("begging")){setSt(k,8);log(q.n+" agrees to a break, not an ending.")}else{scar(k,10,5);setSt(k,4);log(q.n+" ends it.")}}],
     ["Let it end",()=>{setSt(k,4);log(q.n+" ends it.")}]],{src:"end:"+k,k});
};

// ---------- spark over time ----------
// Apart, with contact: +1 a day on the road, up to +7 a stretch. Together with nothing new for 3 days: -1 a day.
function sparkDay(){
  const R=LR();
  for(const k of claimsK()){const p=S.pp[k];if(!P[k])continue;
    if(HOOK.inTown(k)){p.apt=0;const n=p.lastNew!=null?p.lastNew:p.stDn!=null?p.stDn:S.dn;if(S.dn-n>R.stale.days)spAdd(k,R.stale.day)}
    else if(p.cx>=S.dn-1&&(p.apt||0)<R.apart.max){p.apt=(p.apt||0)+1;const l=p.lastNew;spAdd(k,R.apart.day);p.lastNew=l}}
}

// ---------- the bid ledger ----------
// Per partner per road leg (romance brief 7): 80%+ answered gives bond +4, trust +2, spark +4; under 50% bond -6 and
// jealousy +10; under 30% two road legs running is a break (an ending for the avoidant).
function ledger(k,road){
  const p=pp(k),R=LR(),[hi,mid,lo]=R.bids,[a,n]=p.bid;p.bid=[0,0];
  if(!road)return;
  const x=a?n/a:1;p.bidLast=x;
  if(x>=hi){bond(k,R.bidUp.b);trust(k,R.bidUp.t);spAdd(k,R.bidUp.sp);p.blow=0;p.blow3=0}
  else if(x<mid){bond(k,R.bidDown.b);jlAdd(k,R.bidDown.jl);p.blow=(p.blow||0)+1;
    if(x<lo){p.blow3=(p.blow3||0)+1;if(p.blow3>=2)setSt(k,P[k]&&P[k].style==="avoidant"?4:8)}else p.blow3=0}
  else{p.blow=0;p.blow3=0}
}

// ---------- homecomings ----------
// On every return to Miami, each partner's homecoming (romance brief 7; GDD 5.4; tech 4.6): suspicious at jealousy 50+,
// idealised at 80%+ of their bids answered, strangers under 50% (with the brief's nag), and 50–80% an ordinary return
// with no change. On a break resolves here, back together or over. The idealisation gap (spark - bond >= 25) queues a
// fight on the second morning. A follower meets the partner here (jealousy +10).
function homeKind(k){const p=pp(k),[hi,mid]=LR().bids,x=p.bidLast;
  return p.jl>=50?"suspicious":x==null?"plain":x>=hi?"ideal":x<mid?"strangers":"plain"}
function playHome(k){
  const q=P[k];if(!q)return;const p=pp(k);
  if(p.st===8)setSt(k,p.b>=50&&p.t>=40?3:4);
  if(p.st===4){log(q.n+" doesn't come to arrivals.");return}
  const kind=homeKind(k);p.homes=(p.homes||0)+1;p.cx=S.dn;p.hk=kind;
  if(p.sp-p.b>=25)p.gapF=S.dn+1;
  if(S.trav&&S.trav!==k&&P[S.trav])jlAdd(k,10);
  if(kind==="strangers")pq("nag:"+k);
  const b=kind==="plain"?null:arr(((LN[k]||{}).home||{})[kind]).find(x=>!seenB(x)&&whenOk(k,x.when));
  if(b)return playBeat(Object.assign({k},b),{free:1});
  cut(q.n,[{bg:S.at,who:[[k,kind==="ideal"?"up":kind==="strangers"||kind==="plain"?"flat":"cold"]],cap:kind==="ideal"?q.n+" is at arrivals.":kind==="plain"?q.n+" picks up where you left off.":kind==="strangers"?"Small talk. It feels like a first date.":q.n+" holds out a hand for your phone."}],[["Go on",0]],{src:"home:"+k,k});
}
EV.home=a=>{if(!a){evFire("home");return}playHome(a)};
EV.fight=k=>{
  const q=P[k];if(!q)return;spAdd(k,LR().fight);
  cut(q.n,[{bg:S.at,who:[[k,"down"]],cap:"The second morning home: a fight about nothing. The dishes."}],
    [["Make up",()=>{if(q.style==="volatile")spAdd(k,8);else bond(k,2)}],["Let it sit",()=>bond(k,-2)]],{src:"fight:"+k,k});
};
// The morning after an overnight: the first of their morning beats whose condition holds.
EV.morn=k=>{const b=arr(LN[k]&&LN[k].morning).find(x=>!seenB(x)&&whenOk(k,x.when))||arr(LN[k]&&LN[k].morning).find(x=>whenOk(k,x.when));
  if(b)playBeat(Object.assign({k},b),{free:1})};

// ---------- ultimatums ----------
// At most two per person a season (lines ult: {id, demand, days, when, scene, met, missed}). The demand plays when it is
// made (its scene, or a panel with the demand). The day after it is due it resolves: met when its when holds (heat under
// 20, a forfeit flag, the other an ex, All in...), or, for an ult with no when, when the flag named by its id is set;
// missed otherwise. Without written outcomes, met gives bond and trust +10 and missed is a break.
//
// S.ult also holds demands (conseq.js): rows with kind:"demand", made by an ult effect whose value is an object, timed
// to a slot (dueSl) instead of a dawn, with their own caps and outcomes. The cap of two here counts written ones only.
const ultDue=u=>u.dueSl!=null?now()>u.due*SL().length+u.dueSl:S.dn>u.due;
FX.ult=(v,k,p)=>{
  if(!p)return;
  if(v&&typeof v==="object"&&!Array.isArray(v)){demandAdd(k,v);return}
  v=arr(v);
  if(S.ult.filter(u=>u.k===k&&!u.kind).length>=2){note(whoName(k)+" has made two ultimatums already");return}
  const rec=arr(LN[k]&&LN[k].ult).find(x=>x.id===v[0])||{};
  S.ult.push({k,id:v[0],due:S.dn+(v[1]||rec.days||3),done:0,shown:rec.scene||rec.demand?0:1});p.ult=v[0];
  if(rec.scene||rec.demand)pq("ult:"+k);
};
function ultStart(k){
  if(S.ult.filter(u=>u.k===k&&!u.kind).length>=2)return false;
  const rec=arr(LN[k]&&LN[k].ult).find(x=>!S.ult.some(u=>u.k===k&&u.id===x.id));
  if(!rec)return false;FX.ult([rec.id,rec.days],k,pp(k));return true;
}
EV.ult=k=>{
  const u=S.ult.find(x=>x.k===k&&!x.done&&(!x.shown||ultDue(x)||(x.kind==="demand"&&demandMet(x))));if(!u||!P[k])return;
  // A demand plays and ends by its own rules (conseq.js).
  if(u.kind==="demand")return demandPlay(u);
  const rec=arr(LN[k]&&LN[k].ult).find(x=>x.id===u.id)||{},ps=x=>arr(x).map(pn=>Object.assign({_k:k},pn));
  if(!u.shown){u.shown=1;cut(P[k].n,rec.scene?ps(rec.scene):[{bg:S.at,who:[[k,"cold"]],cap:rec.demand||"An ultimatum."}],[["Go on",0]],{src:"ult:"+u.id,k});return}
  const met=rec.when?whenOk(k,rec.when):flagOn(u.id),x=met?rec.met:rec.missed;u.done=1;u.met=met;
  if(x&&x.fx)fxDo(k,x.fx);else if(met){bond(k,10);trust(k,10)}else if(partnerK(k))setSt(k,8);
  cut(P[k].n,x&&x.scene?ps(x.scene):[{bg:S.at,who:[[k,met?"up":"cold"]],cap:met?"You did what you said.":"The day came. You didn't."}],[["Go on",0]],{src:"ult:"+u.id,k});
  // Two can fall due together: the other resolves next.
  if(S.ult.some(y=>y.k===k&&!y.done&&ultDue(y)))pq("ult:"+k);
};
const ultDay=()=>{for(const u of S.ult)if(!u.done&&ultDue(u)&&!S.pend.includes("ult:"+u.k))pq("ult:"+u.k)};

// ---------- wait clocks ----------
// wait {leg, sp, taken, unless}: by that leg, if your spark with them is under sp and nobody's claim holds them, they
// start seeing someone (taken). While unless holds the wait is skipped, and a skipped wait is checked again on arrival
// at the last race leg (R9): then it stays skipped only if unless still holds (Vale, bible 4.16).
function waitCheck(final){
  for(const k in P){const w=P[k].wait;if(!w||!w.leg)continue;const i=legIdx(w.leg);if(i<0||S.li<i)continue;
    const p=pp(k);if(p.taken||p.wait==="done")continue;
    if(p.wait==="skip"&&!final)continue;
    if(claimK(k)||p.sp>=(w.sp||0)){p.wait="done";continue}
    if(w.unless&&whenOk(k,w.unless)){p.wait="skip";continue}
    p.taken=1;p.wait="done";log(P[k].n+" is seeing "+(w.taken||"someone")+" now.");
  }
}

// ---------- straying by neglect, betrayal candidates ----------
// A partner strays only out of neglect (romance brief 6.7): under half their bids answered two road legs running, spark
// under 30, and someone working on them (an ex's third person, or a romanceable friend). You hear it three days later.
function strayDay(){
  for(const k of claimsK()){const p=S.pp[k],q=P[k];if(!q)continue;
    if(!p.stray&&(p.blow||0)>=2&&p.sp<30&&(p.taken||Object.keys(q.ties||{}).some(o=>o!==k&&P[o]&&P[o].rom)))p.stray=S.dn;
    if(p.stray&&!p.strayq&&S.dn-p.stray>=3){p.strayq=1;pq("stray:"+k)}}
}
EV.stray=k=>{
  const q=P[k];if(!q)return;const p=pp(k),clr=()=>{p.stray=null;p.strayq=0;p.blow=0};
  cut(q.n,[{bg:S.at,who:[[k,"down"]],cap:"A friend says it quietly: "+q.n+" has been seeing someone."}],
    [["Forgive it",()=>{clr();bond(k,2);trust(k,-5)}],["End it",()=>{clr();setSt(k,4)}],["Fight for it",()=>{clr();p.cx=S.dn;spAdd(k,5);bond(k,3)}]],{src:"stray:"+k,k});
};
// Bond 60+ with trust 35 or less for 7 days makes someone a candidate to act against what you built in home-round week
// (GDD 5.4). race.js asks for the strongest (betrayers()[0]); the act itself is that person's beat.
function betrayDay(){const N=LR().neglect;for(const k in S.pp){const p=S.pp[k];if(!P[k])continue;if(p.b>=N.b&&p.t<=N.t){if(p.nb==null)p.nb=S.dn}else p.nb=null}}
const betrayers=()=>Object.keys(S.pp).filter(k=>S.pp[k].nb!=null&&S.dn-S.pp[k].nb>=LR().neglect.days).sort((a,b)=>S.pp[a].nb-S.pp[b].nb);

// ---------- standing promises ----------
// A standing promise (promise fx) is kept or broken every round: it rolls over to each new round, a no-lies promise as
// kept until a lie, a call promise ("call me after every race") kept by contact once the weekend is raced.
function promDay(){
  for(const k in S.pp){const p=S.pp[k],pr=p.prom;if(!pr)continue;
    if(pr.r!==rnd()){pr.r=rnd();pr.ok=/nolies/.test(pr.id)?true:null}
    if(pr.ok==null&&/call/.test(pr.id)&&resNow().done&&p.cx>=S.dn-1)pr.ok=true}
}

// ---------- Vale's contract (bible 4.16; tech 6.1 mia_vale_breach) ----------
// While mia_vale_deal holds, a race-morning kiss with anyone else (luckk), a Champagne pick of anyone else who is
// Flirting or further or at spark 50+ (podk; family and crew, who are never romanced, don't count), a post with another
// ♥ in shot, or a love secret with another ♥ leaking publicly breaches it: mia_vale_breach is set, the deal is cleared,
// and at spark 50+ Vale's jealousy rises 20. Whenever the deal is cleared, by this or any effect, her hid returns to 1
// unless she is Together or All in, or mia_vale_out is set.
function valeHid(){const p=S.pp[VALE];if(!p||flagOn(VDEAL)||p.st===3||p.st===5||flagOn(VOUT))return;p.hid=1}
function breach(why){
  if(!flagOn(VDEAL))return;flagSet(VBREACH);delete S.f[VDEAL];LV().vdeal=false;log("Lumen ends the couple deal: "+why+".");
  const p=S.pp[VALE];if(p&&p.sp>=50)jlAdd(VALE,20);valeHid();
}
const romWith=k=>!!P[k]&&!!P[k].rom&&!!S.pp[k]&&((S.pp[k].st>=1&&S.pp[k].st!==4)||S.pp[k].sp>=50);
function valeLeak(s){if(flagOn(VDEAL)&&s.kind==="love"&&s.k!==VALE&&P[s.k]&&P[s.k].rom&&(s.via==="clip"||s.via==="written"))breach("a leak in public")}
// fame.js calls valePost(who) when it posts, if it replaces FX.post.
const valePost=who=>{if(who&&who!==VALE&&flagOn(VDEAL)&&romWith(who))breach("a post with someone else")};
{const post0=FX.post;FX.post=(v,k,p)=>{valePost(S.clip&&S.clip.who);post0(v,k,p)}}
{const un0=FX.unflag;FX.unflag=(v,k,p)=>{un0(v,k,p);if(arr(v).includes(VDEAL)){LV().vdeal=false;valeHid()}}}
function valeTick(){
  const v=LV(),on=flagOn(VDEAL);
  if(v.vdeal&&!on)valeHid();
  v.vdeal=on;if(!on)return;
  const x=resNow(),c=v.vck[S.leg]||0;
  if(x.luckk&&x.luckk!==VALE&&!(c&1)){v.vck[S.leg]=c|1;breach("a race-morning kiss with someone else");return}
  if(x.podk&&x.podk!==VALE&&romWith(x.podk)&&!(c&2)){v.vck[S.leg]=c|2;breach("the Champagne pick")}
}

// ---------- "Look up." ----------
// On a road leg's Thursday evening, a Miami partner who is not there may surprise you: bond 70+ and either anxious with
// jealousy 40+, or a 15% roll. Once a leg per partner. They stay through the weekend (S.fly).
function surpriseRoll(){
  const g=leg();if(!g||g.kind!=="race"||wdNow()!==4||slotId(S.sl)!=="e")return;
  const R=LR().surprise,v=LV();
  for(const k of claimsK()){const p=S.pp[k],q=P[k];if(!q||q.c!=="mia"||HOOK.inTown(k)||v.surp[S.leg+"|"+k])continue;
    v.surp[S.leg+"|"+k]=1;
    if(p.b>=R.b&&((q.style==="anxious"&&p.jl>=R.jl)||r()<R.chance)){S.fly[k]={leg:S.leg,from:S.dn,to:legEndDn(g)};pq("surprise:"+k)}}
}
EV.surprise=k=>{
  const q=P[k];if(!q)return;const p=pp(k);
  cut(q.n,[{kind:"phone",who:[[k,"up"]],say:[[k,"Look up."]]},{bg:S.at,who:[[k,"up"]],cap:q.n+" is here."}],
    [["Go to "+q.n,()=>{p.cx=S.dn;bond(k,3);spAdd(k,5)}],["Not now",()=>jlAdd(k,10)]],{src:"surprise:"+k,k});
};

// ---------- legs ----------
// Seen at the first slot of a new leg: the ledger for the leg left (road legs only: a race leg away from Miami, so the
// home round R8 is not one), call promises not kept, contact clocks reset after a gap, a homecoming for each partner on
// every return to Miami (a home leg or the home round, R8), and the skipped wait clocks checked again on arriving at
// the last race leg.
const roadOf=g=>!!g&&g.kind==="race"&&g.c!=="mia";
function onLeg(from,jump){
  for(const k in S.pp){const p=S.pp[k];if(!P[k]){p.bid=[0,0];continue}
    ledger(k,roadOf(from)&&partnerK(k));
    if(p.prom&&p.prom.ok==null&&/call/.test(p.prom.id))p.prom.ok=false;
    if(jump&&claimK(k)){p.cx=S.dn;p.nagd=null;p.endq=0;p.apt=0}}
  const g=leg();
  if(g&&g.c==="mia"&&from&&from.c!=="mia")for(const k in S.pp)if(P[k]&&(claimK(k)||S.pp[k].st===8))pq("home:"+k);
  if(g&&g===legs().filter(x=>x.kind==="race").slice(-1)[0])waitCheck(true);
}

// ---------- hooks ----------
dayHook(2,"contact",contactDay);
dayHook(2.1,"morn",()=>{const v=LV();if(v.morn){pq("morn:"+v.morn);v.morn=null}
  for(const k in S.pp)if(S.pp[k].gapF===S.dn&&P[k]){S.pp[k].gapF=null;pq("fight:"+k)}});
dayHook(2.5,"jealousy",jlDay);
dayHook(2.6,"spark",sparkDay);
dayHook(3,"leaks",leakRolls);
dayHook(4,"wait",()=>waitCheck(false));
dayHook(4.5,"ult",ultDay);
dayHook(5,"stray",strayDay);
dayHook(6,"betray",betrayDay);
dayHook(6.5,"promises",promDay);
slotHook(4,"love",()=>{
  const v=LV();
  if(v.leg!==S.leg){const from=legs()[legIdx(v.leg)]||null,jump=v.dn!=null&&S.dn-v.dn>1;v.leg=S.leg;v.dn=S.dn;onLeg(from,jump)}else v.dn=S.dn;
  valeTick();surpriseRoll();
});

// Test hooks for tests/love.mjs, only when the page asked for them.
if(window.__tourTest)window.__k3={castOfK,castKey,youngK,shieldK,romOk,schedOf,inTownK,personCard,tokFill,descText,LR,gateOk,limitNow,choiceKind,
  heartOkK,spAdd,jlAdd,setSt,claimsK,leakChance,leakRolls,confront,outcome,contactDay,jlDay,sparkDay,ledger,playHome,homeKind,waitCheck,ultStart,
  strayDay,betrayDay,betrayers,promDay,valeTick,breach,valePost,sparkTell,onLeg,surpriseRoll,LV};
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
// ---------- race week ----------
// Joined into tour.js at //@race (docs/tour/tech.md 4.9; GDD 4.2, 4.5, 6). The engine seams of a race week (SEAM: ride,
// dawn, bay7, meeting, quali, practice, hosp, pre, moto1, between, press, morning, moto2, moto, crown, moto3, moto4), the
// moto and weekend calls to window.HS through money.js's adapter (HSX), the reports booked into S.res by leg, the edge
// sheet and the one cap, rides from the story (HOOK.ride, with a choice's win and lose branches), forfeits and missed
// rounds, the podium, the press, the standings card, the med tent and the season's table (S.tab).
//
// What the racing reports is the truth. Every report is booked once, by its seq (S.seq), whether it arrives through an
// open's callbacks or from HS.report after a reload, so a page killed between the flag and the story's done is repaired,
// and a seam that plays again after a reload carries on from what the racing has booked (HS.info). A page killed in the
// middle of a moto starts that moto again from the grid with one line, counted in S.irq (tech S6).
//
// Without the new bridge (no HS.report) every race is rolled here instead, so the story still runs in tests and with the
// old page; the rolled reports carry stub:1.

// ---------- numbers ----------
const RR=()=>(T&&T.rules)||{};
const RN=(k,d)=>Object.assign({},d,RR()[k]||{});
const PURSE=()=>RN("purse",{std:[6000,4200,3200,2400,1900,1600,1300,1100,900,700,550,400],motoWin:500,island:[10000,6000,4000],x:{},crown:12000,season:[25000,12000,6000]});
const WEAR=()=>RN("wear",{moto:8,rough:6,rescue:5,slow:60,bad:85,slowTop:-0.01,badTop:-0.02});
const EDGES=()=>RN("edges",{dawn:0.005,setup:0.01,holder:0.01,rental:-0.01,banged:-0.01});
const ENERGY=()=>RN("energy",{bands:[60,30],pen:[0.01,0.02],fitBand:5,moto:20,hung:0.01});
const SKILLS=()=>RN("skills",{ride:0.005,rideCap:0.02,rentalFree:3});
// Conditions the story chooses for a moto (tech 3.3's table), as {leg, m (the points moto, from 1), flag?, cond}. The first
// row that matches wins; none leaves the calendar's own. rules.cond replaces this table.
const COND0=[{leg:"R4",m:1,flag:"dab_offshore",cond:"offshore"},{leg:"R6",m:2,flag:"gyr_push",cond:"storm"}];
// Conditions read as rough (chop 0.5 or more) and as calm, for the edge sheet's rough-water line.
const ROUGH=["break","maestrale","storm","norwester","pm","surf","rough"],CALM=["am","offshore"];
const BANDS=["win","pod","pts","back","dnf"];
const bandOf=p=>!p?"dnf":p===1?"win":p<=3?"pod":p<=8?"pts":"back";

// ---------- the racing, through the adapter ----------
const hs=(f,...a)=>{try{return HS&&typeof HS[f]==="function"?HS[f](...a):null}catch(e){return null}};
const liveHS=()=>HSX.live();
const K5=()=>S.rk||(S.rk={live:null});
let CAL=null,MERI=null;
const calAll=()=>CAL||(CAL=liveHS()&&arr(hs("calendar")).length?hs("calendar"):[]);
// A race leg's stop as the racing has it, or what its week says: Cayman one moto, Havasu two Crown motos and two more.
function calOf(g){
  const c=calAll().find(x=>x.stop===g.stop)||{};
  const d=g.week==="cayman"?{motos:1,crown:0,laps:1}:g.week==="havasu"?{motos:2,crown:2,laps:3}:{motos:2,crown:0,laps:3};
  return Object.assign(d,c,{crown:c.crown!=null?c.crown|0:d.crown});
}
const meRi=()=>{if(MERI==null){const m=arr(hs("riders")).find(x=>x.me);MERI=m?m.ri:9}return MERI};
const legOfStop=s=>legs().find(g=>g.kind==="race"&&g.stop===s)||null;
const rec=g=>S.res[g.id]||(S.res[g.id]={});
const raceLeg=()=>{const g=leg();return g&&g.kind==="race"?g:null};
// The next race leg from where you are (this one if it is a race leg).
const nextRace=()=>legs().slice(S.li).find(g=>g.kind==="race")||null;
// Points motos booked at a leg: from the racing when it is there, else from the story's own count.
function booked(g){
  const x=rec(g),cal=calOf(g);
  if(!liveHS())return x.pm||0;
  const i=hs("info");if(!i)return x.pm||0;
  if(i.done||i.stop>g.stop)return cal.motos;
  return i.stop===g.stop?Math.max(0,i.m-cal.crown):0;
}
function crownBooked(g){
  const x=rec(g),cal=calOf(g);
  if(!liveHS())return x.cm||0;
  const i=hs("info");if(!i)return x.cm||0;
  if(i.done||i.stop>g.stop)return cal.crown;
  return i.stop===g.stop?Math.min(i.m,cal.crown):0;
}

// The one cap's mode goes to the racing with the story's rules (HS.city). The first HS.city(true) runs before tour.json is
// loaded, so a mode other than the default sum is sent by taking the page back once, before the first race.
let CAPSENT="";
function capSend(){
  const m=RR().capMode==="axis"?"axis":"sum";
  if(CAPSENT===m||!liveHS())return;CAPSENT=m;
  if(m!=="sum"){hs("city",false);hs("city",true,{pro:true,prefix:"pro.",me:9,capMode:m})}
}
{const e0=CITY.enter;CITY.enter=function(){if(T&&RR().capMode==="axis"&&HS&&HS.city){HS.city(true,{capMode:"axis"});CAPSENT="axis"}e0.call(CITY)}}

// Opens the racing: c for HS.open, roll for the stand-in result, cb(result, motoReports) once the screen is the story's.
// Every report that has a seq is booked as it comes (data at the flag); the story stays hidden until exit.
function raceOpen(c,roll,cb){
  capSend();const L=HOOK.livery&&HOOK.livery();if(L&&!c.livery)c.livery=L;
  const moto=[];let rep=null;const k=K5();k.live={leg:S.leg,kind:c.mode,dn:S.dn};save();
  const was=liveHS();if(was)BUSY=1;
  HSX.open(Object.assign({},c,{
    moto:x=>{moto.push(x);apply(x);save()},
    done:x=>{rep=x;if(x&&!moto.includes(x)){apply(x);if(x.kind==="moto")moto.push(x)}},
    exit:()=>{if(was)BUSY=0;K5().live=null;cb(rep,moto)}}),roll);
}

// ---------- booking ----------
// Every report from the racing, once: moto and weekend reports by the stop they belong to, qualifying's grid place.
function apply(rep){
  if(!rep||typeof rep!=="object")return;
  if(rep.seq!=null){if(rep.seq<=S.seq)return;S.seq=rep.seq}
  const g=rep.stop!=null?legOfStop(rep.stop):raceLeg();if(!g)return;
  if(rep.kind==="moto")motoBook(g,rep);
  else if(rep.kind==="weekend")weekendBook(g,rep);
  else if(rep.kind==="quali"&&rep.pos)rec(g).qual=rep.pos;
}
// The reports the racing booked that the story has not (a reload, a skip from law.js), and a racing season that is
// behind the story (a leg left without its weekend) brought up to it with HS.skip.
function sync(){
  if(!liveHS())return;
  for(const rp of arr(hs("report",S.seq)))apply(rp);
  const n=nextRace();let i=hs("info"),guard=12;
  while(n&&i&&!i.done&&i.stop<n.stop&&guard--){const g=legOfStop(i.stop);hs("skip");for(const rp of arr(hs("report",S.seq)))apply(rp);
    if(g&&!rec(g).done)rec(g).done=1;i=hs("info")}
  tabUp();
}
slotHook(4,"race",()=>{sync();if(S.skipr&&S.skipr!==true){const g=legById(S.skipr);if(g&&legIdx(g.id)<S.li&&!rec(g).done)skipNow(g)}});

function motoBook(g,rep){
  const x=rec(g),me=rep.me||{},cal=calOf(g),crown=!!rep.nopts,out=!!(me.out||me.retired||me.forfeit||me.skipped);
  const my=rep.ord&&me.place?rep.ord[me.place-1]:meRi(),rv={},rdnf=[],R=rep.rivals||{};
  for(const k of rivalIds()){const v=R[k];if(v){rv[k]=v.place;if(v.dnf)rdnf.push(k)}}
  (x.mo||(x.mo=[])).push({m:rep.m,crown,p:me.place||null,out,ff:!!me.forfeit,crash:!!me.crash,seq:rep.seq});
  // The Desert Crown's table (Havasu): each rival's place and yours, from the Crown points so far (crownp reads it).
  if(rep.crownPts)x.crown=crownMap(rep.crownPts,rep.ord,my);
  wearAdd(chopOf(g,rep),me.resc||0,me.forfeit||me.skipped);
  if(!me.forfeit&&!me.skipped){const fitSave=lvl("fit")>=3?4:0;S.en=cl(S.en-Math.max(0,(ENERGY().moto||20)-EN_SLOT-fitSave));xp("ride",15)}
  rvMoto(rep);rvMotoDone();edgeSpent();
  if(crown){x.cm=(x.cm||0)+1;return}
  x.pm=(x.pm||0)+1;
  if(x.pm===1)x.m1={p:me.place||null,rv,rdnf,out};
  x.mahead=rivalIds().filter(k=>R[k]&&!R[k].ahead);x.mbehind=rivalIds().filter(k=>R[k]&&R[k].ahead);
  x.contact=rivalIds().filter(k=>R[k]&&R[k].contact);x.holeshot=rep.holeshot!=null&&rep.holeshot===my;
  if(x.holeshot)x.hs1=1;x.rdnfL=rdnf;x.rvL=rv;
  x.mpass=(x.mpass||0)+(me.mpass||0);if(me.crash)x.crash=1;x.rescue=(x.rescue||0)+(me.resc||0);
  if(!out&&me.place===1)HOOK.purse?HOOK.purse(PURSE().motoWin,"moto win"):FX.cash(PURSE().motoWin);
  // The throw (GDD 6.5): the band on this moto is judged from the report (tele.js's verdict), or from the places.
  const b=S.band;
  if(b&&b.leg===g.id&&!b.verdict&&(b.moto==null||+b.moto===rep.m+1)){
    const v=rep.band&&rep.band.verdict||(HOOK.throwVerdict?HOOK.throwVerdict({p:me.place||12,rv,lost:0,inc:false},b):null)||"outside";
    if(HOOK.bandJudge)HOOK.bandJudge(v);else b.verdict=v;
  }
  if(rep.stub&&x.pm>=cal.motos&&!x.done)weekendBook(g,stubWeekend(g,x));
}
function crownMap(pts,ord,my){
  const o=pts.map((v,i)=>i).sort((a,b)=>pts[b]-pts[a]||arr(ord).indexOf(a)-arr(ord).indexOf(b)),m={you:o.indexOf(my)+1};
  for(const k of rivalIds())if(P[k].ri!=null)m[k]=o.indexOf(P[k].ri)+1;
  return m;
}
function weekendBook(g,rep){
  const x=rec(g);if(x.done&&x.p!=null)return;
  const me=rep.me||{},my=meRi(),dns=!!(me.dns||rep.dns||rep.skipped);
  const p=me.place||(rep.ord?rep.ord.indexOf(my)+1:null)||12;
  const lastM=arr(x.mo).filter(m=>!m.crown).slice(-1)[0];
  const dnf=dns||!!(lastM&&lastM.out&&!lastM.ff)||!!rep.retired&&!!(lastM&&lastM.out);
  const band=dnf?"dnf":bandOf(p);
  const rv={};for(const k of rivalIds()){const q=rep.ord&&P[k].ri!=null?rep.ord.indexOf(P[k].ri)+1:(rep.rvp||{})[k];if(q)rv[k]=q}
  const rres={};for(const k in rv)rres[k]=arr(x.rdnfL).includes(k)?"dnf":bandOf(rv[k]);
  const w=rep.ord?rep.ord[0]:null;
  Object.assign(x,{done:1,p,band,dns,skipped:!!rep.skipped,retired:!!rep.retired,forfeit:!!rep.forfeit,rv,rres,
    ahead:Object.keys(rv).filter(k=>rv[k]>p),behind:Object.keys(rv).filter(k=>rv[k]<p),
    winner:w==null?null:w===my?"you":rivalIds().find(k=>P[k].ri===w)||w,seqW:rep.seq||null});
  // The purse: the town's table by place (Cayman's island table for a top three), the round's multiplier; nothing for a
  // DNF or a round not ridden. At the last round, the season's prizes and the Desert Crown's. fame.js pays it with the
  // weekend's booking (res.purse), Rory's share taken.
  const PU=PURSE();let n=0;
  if(!dnf)n=Math.round((g.week==="cayman"&&p<=3&&PU.island?PU.island[p-1]:arr(PU.std)[p-1]||0)*((PU.x||{})[g.id]||1));
  if(rep.crown&&rep.crown.ord){x.crown=crownMap(rep.crown.pts||[],rep.crown.ord,my);x.crownw=rep.crown.ord[0]===my?"win":"lose";if(x.crownw==="win")n+=PU.crown||0}
  if(rep.final){const st=arr(rep.standings),m=st.find(r=>r.me||r.ri===my);x.plate=rep.champ===my?"win":"lose";if(m&&m.pos<=3)n+=arr(PU.season)[m.pos-1]||0}
  x.purse=n;
  tabUp(rep);S.tab.last=p;S.tab.lastBand=band;
  rvWeekend(x);rvWeekDone();
  // Nour's benching lasts one round after it was set (bible 3.8): snapshot for fame.js before clearing it once raced.
  x.nourBenched=flagOn("nour_benched")&&rnd()-(S.f.nour_benched.r||0)>=1?1:0;
  if(x.nourBenched)delete S.f.nour_benched;
  const M=RR().mood||{};if(M[band])S.mood=cl(S.mood+M[band]);
  if(FX.adr)FX.adr(4);
  if(!S.clip&&!dns){if(band==="win")FX.clip([5,"The win, from the start pontoon"]);else if(x.holeshot||x.hs1)FX.clip([3,"The holeshot"]);else if(x.mpass)FX.clip([3,"A pass on a rival"])}
  nwOrdersResolve(g,x);
  stance(x);
}
// A weekend rolled from the motos the story booked itself (no bridge): each rider's mean place, out counting 12th.
function stubWeekend(g,x){
  const mo=arr(x.mo).filter(m=>!m.crown),ps=mo.map(m=>m.out?12:m.p||12),p=Math.max(1,Math.min(12,Math.round(ps.reduce((a,b)=>a+b,0)/Math.max(1,ps.length))));
  const rvp={};for(const k of rivalIds()){let q=1+Math.floor(r()*12);if(q===p)q=q<12?q+1:q-1;rvp[k]=q}
  return {kind:"weekend",stub:1,stop:g.stop,me:{place:p,dns:mo.length>0&&mo.every(m=>m.out&&(m.ff||m.skip))},rvp};
}
// A moto rolled for the stand-in: your place, and each rival's, all different.
function rollMoto(c){
  const g=raceLeg(),x=g?rec(g):{},cal=g?calOf(g):{crown:0},m=(x.cm||0)+(x.pm||0),p=1+Math.floor(r()*12),used=[p],rv={};
  for(const k of rivalIds()){let q=1+Math.floor(r()*12);while(used.includes(q))q=q%12+1;used.push(q);rv[k]={place:q,dnf:false,ahead:q<p,contact:false,cleanPass:false,iStarted:false}}
  return {kind:"moto",stub:1,stop:g?g.stop:null,m,nopts:m<cal.crown,me:{place:p,out:false,crash:false,resc:0,mpass:0},rivals:rv,holeshot:null};
}

// ---------- the table ----------
// S.tab: your place in the series, the gap, the leader (a rival's id, "you", or nobody named), each rival's place, wins,
// podiums, the streak, the champion; rows for the Tour tab. From the weekend report's standings, else HS.standings.
function tabUp(rep){
  const st=arr(rep&&rep.standings).length?rep.standings:arr(hs("standings"));
  const t=S.tab||(S.tab={}),ws=legs().map(g=>S.res[g.id]).filter(x=>x&&x.done&&x.band);
  t.wins=ws.filter(x=>x.band==="win").length;t.pods=ws.filter(x=>x.band==="win"||x.band==="pod").length;
  let k=0;for(let i=ws.length-1;i>=0&&ws[i].band==="win";i--)k++;t.streak=k;
  if(!st.length)return;
  const my=meRi(),me=st.find(r=>r.me||r.ri===my)||{},name=[S.me.first,S.me.last].filter(Boolean).join(" ");
  Object.assign(t,{pos:me.pos||null,gap:me.gap!=null?me.gap:null,pts:me.pts||0,lead:me.pos===1,alive:me.alive!==false,
    leaderk:st[0].ri===my?"you":rivalIds().find(q=>P[q].ri===st[0].ri)||null,rpos:{},
    rows:st.map(r=>({n:r.ri===my?name:r.full||r.name||("#"+r.num),pts:r.pts,me:r.ri===my}))});
  for(const q of rivalIds()){const s=st.find(r=>r.ri===P[q].ri);if(s)t.rpos[q]=s.pos}
  if(rep&&rep.final)t.champ=rep.champ===my;
}

// ---------- the edge sheet ----------
// Every story effect on the ski for this ride, each line [label, axis, value], and the total after the one cap
// (tech 0.2): summed across the three axes and scaled down together past rules.edgeCap, or each axis held on its own
// when rules.capMode is "axis". kind: "tour", "quali", "duel", "drag" or "practice"; mi: the points moto (from 1).
function chopOf(g,rep){const c=rep&&rep.cond!==undefined?rep.cond:null;return condChop(g,c)}
function condChop(g,c){
  if(c&&typeof c==="object"&&c.chop!=null)return +c.chop;
  if(typeof c==="string"){if(ROUGH.includes(c))return .7;if(CALM.includes(c))return .3}
  const k=calOf(g||{}).chop;return k!=null?+k:0;
}
function condFor(g,mi){
  for(const row of arr(RR().cond||COND0))if(row.leg===g.id&&row.m===mi&&(!row.flag||flagOn(row.flag))&&whenOk(null,row.when))return row.cond;
  const cal=calOf(g),c=arr(cal.cond)[mi-1];return c==null?undefined:c;
}
function edgePrune(){S.edge=S.edge.filter(e=>!e.until||legIdx(e.until)<0||S.li<=legIdx(e.until))}
// A queued edge without until lasts one moto (the impound lasts the leg: law.js lifts it); it is spent here.
function edgeSpent(){S.edge=S.edge.filter(e=>e.until||e.src==="impound"||e.leg!==S.leg&&legIdx(e.leg)>S.li)}
function edgeFor(kind,mi){
  edgePrune();
  const g=raceLeg(),x=g?rec(g):{},E=EDGES(),EN=ENERGY(),SK=SKILLS(),W=WEAR(),out=[];
  const add=(n,ax,v)=>{if(v)out.push([n,ax,Math.round(v*10000)/10000])};
  const fitDown=(EN.fitBand||0)*lvl("fit"),bd=arr(EN.bands),pn=arr(EN.pen);
  if(S.en<(bd[1]||30)-fitDown)add("Running on empty","top",-(pn[1]||.02));else if(S.en<(bd[0]||60)-fitDown)add("Tired","top",-(pn[0]||.01));
  if(S.hung)add("Hungover","turn",-(EN.hung||.01));
  if(S.banged)add("Banged up","turn",(RR().banged||{}).turn!=null?RR().banged.turn:E.banged);
  const chop=g&&kind==="tour"?condChop(g,condFor(g,mi)):0;
  if(chop>=.5&&lvl("ride"))add("Riding in the rough","turn",Math.min(SK.rideCap||.02,(SK.ride||.005)*lvl("ride")));
  if(kind==="tour"&&S.holder)add("A holder on the stern","launch",E.holder);
  if(x.setup&&kind==="tour")add("Setup matched to the water","turn",E.setup);
  if(S.rental&&lvl("wrench")<(SK.rentalFree||3))add("A rental ski","turn",E.rental);
  if(x.dawn&&(kind==="tour"||kind==="quali"))add("The dawn ride","turn",E.dawn);
  const PT=RR().parts||{};
  if(!S.impound)for(const id of arr(S.parts)){const q=PT[id]||{};for(const ax of ["top","turn","launch"])if(q[ax])add(q.n||id,ax,q[ax])}
  if(S.wear>W.bad)add("Wear: overdue","top",W.badTop);else if(S.wear>W.slow)add("Wear","top",W.slowTop);
  // Havasu's wind (open calls §3): knowing it is worth +0.005 in moto 4, the second points moto.
  if(g&&g.week==="havasu"&&kind==="tour"&&mi===2&&flagOn("hav_wind_known"))add("Reading the afternoon wind","turn",.005);
  for(const e of S.edge){if(e.unless&&whenOk(null,e.unless))continue;for(const ax of ["top","turn","launch"])if(e[ax])add(e.src?whoName(e.src):"Story",ax,e[ax])}
  const raw={top:0,turn:0,launch:0};for(const [,ax,v] of out)raw[ax]+=v;
  const cap=RR().edgeCap!=null?RR().edgeCap:.02,mode=RR().capMode==="axis"?"axis":"sum",e=Object.assign({},raw);let scaled=false;
  if(mode==="axis"){for(const ax in e)if(Math.abs(e[ax])>cap){e[ax]=Math.sign(e[ax])*cap;scaled=true}}
  else{const s=Math.abs(e.top)+Math.abs(e.turn)+Math.abs(e.launch);if(s>cap){for(const ax in e)e[ax]=e[ax]*cap/s;scaled=true}}
  for(const ax in e)e[ax]=Math.round(e[ax]*10000)/10000;
  return {edge:e,raw,lines:out,scaled};
}
const sgn=v=>(v>0?"+":"−")+Math.abs(v).toFixed(3).replace(/0+$/,"").replace(/\.$/,"");
function sheetText(ef){
  if(!ef.lines.length)return "The ski as it comes: nothing on it either way.";
  const t=ef.edge,tot=["top","turn","launch"].filter(a=>t[a]).map(a=>a+" "+sgn(t[a])).join(", ")||"nothing";
  return ef.lines.map(([n,a,v])=>n+": "+a+" "+sgn(v)).join(" · ")+". In all: "+tot+(ef.scaled?" (held to the cap).":".");
}
// Story wear: a moto, rough water, each rescue; a part that slows wear scales it.
function wearAdd(chop,resc,none){
  if(none)return;const W=WEAR(),PT=RR().parts||{};let f=1;for(const id of arr(S.parts))if(PT[id]&&PT[id].wear)f*=PT[id].wear;
  S.wear=cl(S.wear+(W.moto+(chop>=.5?W.rough:0)+resc*W.rescue)*f);
}

// ---------- what the racing is told for a moto ----------
function motoName(g,m){const c=calOf(g);return m<c.crown?"Crown moto "+(m+1):c.motos===1&&!c.crown?"The Island Run":"Moto "+(m+1)}
function motoOpen(g,crown){
  const x=rec(g),cal=calOf(g),mi=crown?0:booked(g)+1,m=crown?crownBooked(g):cal.crown+mi-1,ef=edgeFor("tour",mi),rv=rvOpen();
  const c={mode:"tour",edge:ef.edge,form:rv.form,fear:rv.fear,aggr:rv.aggr,mark:rv.mark,strip:(CITY0.trophy||CITY0.n||"")+" · "+motoName(g,m)};
  const cond=crown?undefined:condFor(g,mi);if(cond!==undefined&&cond!==null)c.cond=cond;
  if(g.id==="R8"&&flagOn("mia_vote_fail")&&cal.alt)c.site=cal.alt;
  const b=S.band;if(!crown&&b&&b.leg===g.id&&!b.verdict&&(b.moto==null||+b.moto===m+1)){c.band={moto:m+1};for(const k of ["lo","hi","vs","behind"])if(b[k]!=null)c.band[k]=b[k]}
  return c;
}

// ---------- small helpers for scenes ----------
const steps=(list,end)=>{let i=0;const go=()=>{const f=list[i++];if(!f)return end&&end();f(go)};go()};
const PITS="@pits";
const card=(t,cap,ch,src)=>cut(t,[{kind:"card",cap}],ch||[["Go on",0]],{src:src||t});
const rName=k=>P[k]?P[k].n:whoName(k);
const ORDN=n=>n?n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th"):"–";
const riderName=ri=>{if(ri===meRi())return "You";const x=arr(hs("riders")).find(q=>q.ri===ri);return x?x.full:"#"+ri};
// The first line of a tour person's seam block whose when holds (grid, scrum), or null.
function seamLine(k,part){for(const e of arr((linesOf(k).seam||{})[part]))if(e&&whenOk(k,e.when))return e.x;return null}
// Tour people with a seam block for a part: the paddock's host (Nour) first, then the rivals.
const seamPeople=part=>Object.keys(P).filter(k=>P[k].tour&&linesOf(k).seam&&linesOf(k).seam[part]).sort((a,b)=>(P[a].ri!=null)-(P[b].ri!=null));
// Nour's benching round (bible 3.8): a stand-in hosts the round after it is set.
const benched=k=>k==="nour"&&flagOn("nour_benched")&&rnd()-S.f.nour_benched.r>=1;
// People with a stake in your result: met, with a danger stance, and with a claim on you or in town now.
const stakers=()=>Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].dz&&(claimOf(k)||HOOK.inTown(k)));
// The race lines of a person for this weekend: ahead of or behind a rival first, then the band, then crash.
function raceLine(k,x){
  const R=linesOf(k).race||{};let pool=null;
  if(x.crash&&arr(R.crash).length)pool=R.crash;
  for(const rv of arr(x.ahead))if(!pool&&R.ahead&&R.ahead[rv]&&arr(R.ahead[rv][x.band]).length)pool=R.ahead[rv][x.band];
  for(const rv of arr(x.behind))if(!pool&&R.behind&&R.behind[rv]&&arr(R.behind[rv][x.band]).length)pool=R.behind[rv][x.band];
  if(!pool)pool=R[x.band];
  return arr(pool).length?pick(arr(pool)):null;
}
// Remote race lines for Sunday-night calls from people not in town (tech 2.5, 4.9).
function remoteRaceLine(k,x){
  const R=(linesOf(k).race||{}).remote||{};let pool=null;
  if(x.crash&&arr(R.crash).length)pool=R.crash;
  if(!pool&&x.band)pool=R[x.band];
  return arr(pool).length?pick(arr(pool)):null;
}
// Up to two met, out-of-town people with a remote race line for this weekend, claims first then bond + spark.
function raceCallPick(x){
  if(!x||!x.done||x.skipped)return [];
  return Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].ri==null&&!HOOK.inTown(k)&&remoteRaceLine(k,x))
    .sort((a,b)=>(claimOf(b)?1:0)-(claimOf(a)?1:0)||((pp(b).b+pp(b).sp)-(pp(a).b+pp(a).sp))).slice(0,2);
}
// Sunday-night call round for remote race lines (never on Havasu R9 after !enddock).
function raceCalls(g,done){
  const x=g?rec(g):null;if(!x||!x.done||x.skipped||x.rcall||g.week==="havasu")return done&&done();
  const ks=raceCallPick(x);x.rcall=1;if(!ks.length)return done&&done();
  steps(ks.map(k=>nx=>{
    const line=remoteRaceLine(k,x),n=rName(k),p=pp(k);
    if(!line)return nx();
    const recC=st=>{const l=S.clog||(S.clog=[]);l.unshift({id:"rcall:"+g.id+":"+k,k,d:S.dn,s:S.sl,st,vm:0,heard:1});l.length=Math.min(l.length,30)};
    const ans=()=>{recC("ans");p.cx=S.dn;cut(n,[{kind:"vc",who:[[k,p.mood]],say:[[k,line]],_k:k}],[["Hang up",nx]],{src:"rcall:"+g.id+":"+k,k})};
    cut("Call from "+n,[{kind:"ring",who:[[k,"flat"]],cap:n+" is calling after the weekend."}],[["Answer",ans],["Can't talk",()=>{recC("cant");nx()}]],{src:"rcall:"+g.id+":"+k,k});
  }),done);
}
EV.racecall=()=>{const g=raceLeg();if(g)raceCalls(g,()=>{})};
slotHook(5.7,"racecall",()=>{
  const g=raceLeg();if(!g||g.week==="havasu"||wdNow()!==7||slotId(S.sl)!=="n")return;
  const x=rec(g);if(x.done&&!x.skipped&&!x.rcall&&raceCallPick(x).length)pq("racecall");
});

// ---------- protests, tech teardowns, and Northwake team orders (GDD 6.6) ----------
const PROTEST=()=>RN("protest",{bond:1000,dq:{spm:-25},legal:{nico:{grudge:5,respect:-5}}});
function protestDue(g,x){
  if(!x||x.band!=="win"||x.protested||x.skipped)return false;
  if(S.parts.includes("illegal"))return true;
  if(P.nico&&!K5().legalProtest&&(rvOf("nico").g>=50||(x.rv&&x.rv.nico===2)))return true;
  return false;
}
function protestFlow(g,x,done){
  x.protested=1;const PR=PROTEST(),bondAmt=PR.bond||1000,ill=S.parts.includes("illegal");
  const pn=[{bg:"techbay",kind:"card",who:P.nico?[["nico","cold"]]:[],cap:"Altamar puts down the "+$$(bondAmt)+" protest bond. Tech rolls your ski into the bay for a teardown."}];
  if(ill){
    S.parts=S.parts.filter(id=>id!=="illegal");
    x.dq=1;x.band="dnf";x.p=12;x.purse=0;S.tab.last=12;S.tab.lastBand="dnf";
    if(PR.dq&&PR.dq.spm)FX.spm(PR.dq.spm);
    flagSet("tr_protest_dq");
    if(typeof conduct==="function")conduct("throwreview");
    log("Disqualified in tech: the river-yard parts come off the ski.");
    pn.push({bg:"techbay",kind:"card",who:P.rory?[["rory","down"]]:[],cap:"They pull the river-yard parts out of the hull. Disqualified. No purse, no points, and the sponsors hear before you leave the tent."});
  }else{
    K5().legalProtest=g.id;
    const lg=(PR.legal&&PR.legal.nico)||{grudge:5,respect:-5};
    if(P.nico){const v=rvOf("nico");if(lg.grudge)v.g=cl(v.g+lg.grudge);if(lg.respect)v.r=cl(v.r+lg.respect)}
    log("Tech clears the ski. Altamar forfeits the "+$$(bondAmt)+" protest bond.");
    pn.push({bg:"techbay",kind:"card",who:P.rory?[["rory","up"]]:[],cap:"Clean to the millimetre. Tech signs the sheet, Altamar forfeits the "+$$(bondAmt)+" bond, and Nico doesn't wait around to watch you bolt the hood back down."});
  }
  cut("Tech teardown",pn,[["Go on",done]],{src:"protest:"+g.id});
}
function canCamilleWin(){
  if(!P.camille)return false;
  const st=arr(hs("standings"));if(!st.length)return true;
  const c=st.find(r=>r.ri===P.camille.ri);
  if(!c)return false;
  return c.alive!==false&&(c.gap==null||c.gap<=25);
}
function nwOrdersDue(g){
  const nw=(RR().sponsors&&RR().sponsors.northwake)||{};
  if(!g||g.id!==(nw.orders||"R9")||booked(g)!==1)return false;
  if(!(S.spon&&S.spon.northwake)&&!flagOn("tr_northwake"))return false;
  if(rec(g).nwOrder)return false;
  return canCamilleWin();
}
function nwOrdersCard(g,done){
  const x=rec(g);
  const pn=[{bg:PITS,who:P.marisa?[["marisa","flat"]]:[],cap:"Your pit radio crackles before moto 4. Marisa Kell's voice is level: \"Camille can still take Plate One. Hold station and let her through.\""}];
  cut("Team orders",pn,[
    ["Obey team orders",()=>{x.nwOrder="obey";flagSet("tr_nw_obeyed");log("You acknowledge Northwake's team orders for moto 4.");done()}],
    ["Refuse — race for the win",()=>{x.nwOrder="refuse";flagSet("tr_nw_refused");log("You tell Marisa you're racing moto 4 to win.");done()}]
  ],{src:"nworders"});
}
function nwOrdersResolve(g,x){
  if(!x||!x.nwOrder||x.nwResolved)return;
  x.nwResolved=1;
  const mHasCam=arr(x.mahead).includes("camille")||arr(x.mbehind).includes("camille"),beatCam=mHasCam?arr(x.mahead).includes("camille"):arr(x.ahead).includes("camille"),cleanBeat=beatCam&&!arr(x.contact).includes("camille");
  if(x.nwOrder==="obey"){
    if(!beatCam){
      if(P.marisa)fxDo("marisa",{t:8,b:5});
      flagSet("marisa_lead_yes");
      log("You held station for Camille. Marisa keeps her word: next season's Northwake lead ride is yours.");
    }else{
      if(typeof drop==="function")drop("northwake","ignored team orders");
      flagSet("tr_nw_dropped");
      if(P.marisa)fxDo("marisa",{t:-10});
      log("You told Marisa you'd obey, then beat Camille anyway. Northwake terminates your deal after Havasu.");
    }
  }else if(x.nwOrder==="refuse"){
    if(typeof drop==="function")drop("northwake","refused team orders");
    flagSet("tr_nw_dropped");
    if(cleanBeat&&P.camille){const v=rvOf("camille");v.r=cl(v.r+10);log("Northwake drops you after Havasu — and Camille respects you for beating her clean (+10).")}
    else log("Northwake drops you after Havasu for refusing team orders.");
  }
}
// GDD 5.4's danger-stance table: how a result lands on everyone with a stake. No romance meter moves for anyone young.
const STANCE={win:{fear:{b:2},thrill:{sp:10},proud:{b:5},cold:{sp:12}},pod:{fear:{b:2},thrill:{sp:6},proud:{b:4},cold:{sp:6}},
  pts:{proud:{b:1},cold:{sp:-4}},dnf:{fear:{b:3},proud:{b:3},cold:{sp:-8}},crash:{fear:{wo:25},thrill:{sp:8},proud:{b:6},cold:{sp:-10}}};
function stance(x){
  const row=STANCE[x.crash?"crash":x.band];if(!row)return;
  for(const k of stakers()){const fx=Object.assign({},row[P[k].dz]||{});if(!Object.keys(fx).length)continue;
    if(P[k].young||(P[k].age!=null&&P[k].age<25)){delete fx.sp;delete fx.wo}
    if(Object.keys(fx).length)fxDo(k,fx)}
}

// ---------- the seams ----------
// ride: free laps in the town's conditions (one full lap at Cayman). dawn: the scouting lap, +0.005 for the weekend.
SEAM.ride=o=>{const g=o.g,cal=calOf(g),laps=cal.laps===1?1:2;
  card("Ride the course",laps===1?"One full lap of the course, alone, before the week gets going.":"Two laps of the course in the town's water, alone.",
    [["Ride it",()=>HOOK.ride({mode:"practice",laps},()=>{xp("ride",10);o.done()})],["Skip it",()=>o.done()]],"ride")};
SEAM.dawn=o=>card("The dawn ride","Sixty seconds of the course before anyone is up. It pays for the weekend.",
  [["Ride the dawn lap",()=>HOOK.ride({mode:"practice",laps:1},rep=>{if(rep&&!rep.quit){rec(o.g).dawn=1;log("You know the water a little better.")}o.done()})],
   ["Sleep in",()=>{S.en=cl(S.en+10);o.done()}]],"dawn");
SEAM.meeting=o=>{const g=o.g,cal=calOf(g),ch=condChop(g,condFor(g,1));
  const base=(cal.name||"The course")+": "+(cal.laps||3)+(cal.laps===1?" lap":" laps")+". The chop forecast: "+(ch>=.5?"big":ch>=.3?"lively":"flat")+".";
  if(S.parts.includes("illegal"))return cut("The riders' meeting and tech",[
    {bg:"meeting",kind:"card",cap:base+" Tech inspection after."},
    {bg:"techbay",kind:"card",who:P.rory?[["rory","down"]]:[],cap:"Tech glances twice at the river-yard hardware in the hull. Pull it now, or bluff through scrutineering and risk a teardown if you win."}
  ],[["Pull the illegal parts",()=>{S.parts=S.parts.filter(id=>id!=="illegal");log("You pull the river-yard parts before tech. The ski clears clean.");o.done()}],
     ["Bluff through tech",()=>{log("You pass scrutineering with the river-yard parts still in the hull.");o.done()}]],{src:"meeting"});
  card("The riders' meeting",base+" Tech clears the ski.",[["Go on",o.done]],"meeting")};
// quali: practice with Rory's setup call (rough or flat; matched to the water, turning +0.01), then the flying lap.
SEAM.quali=o=>{const g=o.g,x=rec(g),rough=condChop(g,condFor(g,1))>=.5;sync();
  if(S.qualdrop===g.id)return card("Qualifying","No flying lap for you this time. The grid goes by the standings.",[["Go on",o.done]],"quali");
  const go=set=>{x.setup=set===(rough?"rough":"flat")?1:0;
    raceOpen({mode:"quali",edge:edgeFor("quali").edge},()=>({kind:"quali",stub:1,stop:g.stop,pos:1+Math.floor(r()*12)}),rep=>{
      if(rep&&rep.pos){x.qual=rep.pos;card("Qualifying","You line up "+ORDN(rep.pos)+" for "+motoName(g,calOf(g).crown)+".",[["Go on",o.done]],"quali")}
      else card("Qualifying","No time set. The grid puts you where the lap left you.",[["Go on",o.done]],"quali")})};
  card("Practice and qualifying","Up to three laps of practice, then one flying lap alone. Rory wants to know: rough setup or flat?",
    [["Rough setup",()=>go("rough")],["Flat setup",()=>go("flat")],["Skip qualifying",()=>{S.qualdrop=g.id;o.done()}]],"quali");
};
// practice: Cayman's Saturday, no qualifying; the Island Run's grid is the standings.
SEAM.practice=o=>card("Practice","Practice only today. The Island Run lines up by the standings.",
  [["Ride a lap",()=>HOOK.ride({mode:"practice",laps:1},()=>o.done())],["Rest instead",()=>{S.en=cl(S.en+10);o.done()}]],"practice");
SEAM.hosp=o=>{const sp=Object.keys(S.spon||{});
  card("Sponsor hospitality",sp.length?"The hospitality tent: drinks, handshakes, the people who pay for the ski.":"The hospitality tent. Nobody's paying for you yet, but the canapés are free.",
    [["Work the room",()=>{FX.spm(2);S.en=cl(S.en-10);o.done()}],["Early night",()=>{S.en=cl(S.en+10);o.done()}]],"hosp")};
// bay7: Bay 7 on a Miami leg's first afternoon: service (wear back to nothing), a part from rules.parts, Rory.
SEAM.bay7=o=>bay7(o.done);
function bay7(done){
  const PT=RR().parts||{},C=RN("costs",{service:[350,900]});
  const wMult=Math.max(.5,1+lvl("wrench")*((RR().skills||{}).wrench||-.1));
  const svc=Math.round((arr(C.service)[0]+(arr(C.service)[1]-arr(C.service)[0])*S.wear/100)*wMult);
  const hc=typeof K6==="function"?Math.max(0,K6().hcredit||0):0;
  const ch=[["Back to work",()=>done()]];
  if(S.wear>0)ch.push(["Service the ski · "+$$(svc),()=>{FX.cash(-svc);S.wear=0;log("Rory services the ski.");bay7(done)},S.cash<svc]);
  for(const [id,q] of Object.entries(PT))if(!q.special&&q.price&&!S.parts.includes(id)){
    const use=Math.min(hc,q.price),due=q.price-use;
    const lab=(q.n||id)+" · "+(use?$$(due)+" ("+$$(use)+" Halyard credit)":$$(q.price));
    ch.push([lab,()=>{if(use>0&&typeof K6==="function")K6().hcredit=Math.max(0,(K6().hcredit||0)-use);if(due>0)FX.cash(-due);FX.part(id);log("Fitted: "+(q.n||id)+".");bay7(done)},S.cash<due]);
  }
  const cap="The shop under the loft. Wear "+Math.round(S.wear)+". "+(S.parts.length?S.parts.length+" story parts on the ski.":"Nothing extra on the ski.")+(hc>0?" Halyard parts credit: "+$$(hc)+".":"");
  modal("Bay 7",`<p class="cap">${esc(cap)}</p>`,ch,0,{bg:"bay7",who:P.rory?[["rory","flat"]]:[]});
}
// pre: race morning's one panel, or the beats due here (ev "pre": sabotage, Brito's pit visit). A pre beat with wd 7 waits
// for the wd7 morning (open calls §3).
function preBeats(wd){
  return beatPick(Object.values(BEAT).filter(b=>b.ev==="pre"&&!b.in&&(wd===7?arr(b.wd).includes(7):b.wd==null||arr(b.wd).includes(wd))),{any:1})
    .filter(b=>b.leg==null||legIn(b.leg)).sort((a,b)=>(b.pri||0)-(a.pri||0));
}
const playList=(bs,done)=>steps(bs.map(b=>nx=>playBeat(b,{done:nx})),done);
SEAM.pre=o=>{const bs=preBeats(o.wd);if(bs.length)return playList(bs,o.done);
  card("Race morning","Covers off, fuel in, the paddock waking up. "+motoName(o.g,calOf(o.g).crown)+" this afternoon.",[["Go on",o.done]],"pre")};
// press: the Saturday scrum where no beat hosts it: Nour's caption (or a stand-in's), the rivals', one choice. It reads moto 1.
SEAM.press=o=>{const g=o.g,x=rec(g),cal=calOf(g),m1Name=motoName(g,cal.crown),m2Name=motoName(g,cal.crown+1),pn=[];
  for(const k of seamPeople("scrum")){const t=seamLine(k,"scrum");if(t)pn.push({bg:PITS,who:benched(k)?[]:[[k,pp(k).mood]],cap:t,_k:k})}
  if(!pn.length)pn.push({bg:PITS,kind:"card",cap:"The press scrum after "+m1Name.toLowerCase()+"."});
  const m1=x.m1||{};pn.push({bg:PITS,kind:"card",cap:m1Name+": you "+(m1.out?"did not finish":ORDN(m1.p))+". The cameras want "+m2Name.toLowerCase()+"."});
  const foe=arr(x.contact)[0]||arr(x.mbehind)[0];
  const ch=[["Keep it about the racing",()=>{FX.spm(1);o.done()}]];
  if(foe)ch.push(["Call out "+rName(foe),()=>{rvCallout(foe);FX.fol(800);o.done()}]);
  ch.push(["Say nothing and walk",()=>o.done()]);
  cut("The press scrum",pn.slice(0,2),ch,{src:"press"});
};
// morning: race morning before the last moto: the wd7 pre beats, then the kiss for luck.
SEAM.morning=o=>{const bs=preBeats(7);playList(bs,()=>luck(o.g,o.done))};
// The kiss for luck (GDD 4.5): whoever in town has the highest spark may come to the pontoon; never hungover; under a
// town's restraint (Doha) a hand on the shoulder. A tour person with a luck block plays it; anyone else the engine's.
function luck(g,done){
  const x=rec(g);
  if(S.hung)return card("Race morning","Hungover. Nobody comes down to the pontoon, and you would not want them to.",[["Go on",done]],"luck");
  const cand=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&HOOK.inTown(k)&&HOOK.heartOk(k,{heart:true,gate:"kiss"})).filter(k=>{
    const L=(linesOf(k).seam||{}).luck;return L?whenOk(k,L.when):pp(k).sp>=30}).sort((a,b)=>pp(b).sp-pp(a).sp);
  const k=cand[0];if(!k)return done();
  const L=(linesOf(k).seam||{}).luck,rest=CITY0.limit==="restraint"||((CITY0.limit||{}).restraint);
  const list=L?arr(L.ch):rest?[{t:"Take the hand on your shoulder",tone:"sweet",fx:{b:2}},{t:"Wave {him:"+k+"} off",tone:"cool",fx:{}}]:
    [{t:"Take the kiss",heart:true,tone:"sweet",fx:{sp:3}},{t:"Wave {him:"+k+"} off. Eyes on the water",tone:"cool",fx:{b:1}},{t:"Kiss {him:"+k+"} in front of everyone",heart:true,tone:"wild",fx:{hid:0,sp:5,fol:1500}}];
  const ch=list.map(c=>choiceOf(k,c,"For luck",()=>{if(c.heart)x.luckk=k;done()})).filter(Boolean);
  const pn=L?{bg:PITS,who:[[k,"up"]],say:L.say,v:L.v,_k:k}:{bg:PITS,who:[[k,"up"]],cap:rName(k)+" comes down to the pontoon before the moto.",_k:k};
  x.luckk=null;cut("For luck",[pn],ch.length?ch:[["Go on",done]],{src:"luck",k});
}

// The motos. upto: how many points motos this seam brings the weekend to (moto 1 and moto 3: one; moto 2, the Island
// Run and moto 4: all). between: the pits after it in the same slot; pre: race morning folded in (Havasu's moto 3).
SEAM.moto1=o=>motoSeam(o,{upto:1,between:1});
SEAM.moto3=o=>motoSeam(o,{upto:1,pre:1});
SEAM.moto2=o=>motoSeam(o,{last:1});
SEAM.moto=o=>motoSeam(o,{last:1});
SEAM.moto4=o=>motoSeam(o,{last:1});
SEAM.between=o=>{sync();between(o.g,o.done)};
SEAM.crown=o=>crownSeam(o);
function motoSeam(o,f){
  const g=o.g,x=rec(g),cal=calOf(g);sync();
  const want=f.upto?Math.min(cal.motos,f.upto):cal.motos;
  const after=()=>{if(f.between&&!x.done)return between(g,o.done);if(f.last)return postFlow(g,o.done);o.done()};
  if(x.done){if(f.last)return x.postd?o.done():postFlow(g,o.done);
    return card(motoName(g,cal.crown+(f.upto||1)-1),x.skipped?"You were not on the grid this weekend.":"Your weekend is already over.",[["Go on",o.done]],"moto")}
  if(S.skipr===g.id){skipNow(g);return motoSeam(o,f)}
  if(booked(g)>=want)return after();
  if(S.forfeit===g.id||S.skiSold){forfeitNow();return motoSeam(o,f)}
  const pre=[];
  const k=K5();if(k.live&&k.live.leg===g.id&&k.live.kind==="tour"){k.live=null;const li=liveHS()?hs("info"):null;
    if(!liveHS()||li&&li.live){S.irq=(S.irq||0)+1;pre.push(nx=>card("Back to the grid","The race was interrupted. Back to the grid.",[["Go on",nx]],"irq"))}}
  if(f.pre)pre.push(nx=>{const bs=preBeats(o.wd);bs.length?playList(bs,nx):nx()});
  if(nwOrdersDue(g))pre.push(nx=>nwOrdersCard(g,nx));
  steps(pre,()=>pontoon(g,false,()=>ride1(g,false,()=>motoSeam(o,f),()=>leftPits(g,()=>motoSeam(o,f)))));
}
// One moto through the racing: cb when it was booked, none when the player came back without racing.
function ride1(g,crown,cb,none){
  const n0=crown?crownBooked(g):booked(g),c=motoOpen(g,crown);
  raceOpen(c,rollMoto,()=>{sync();(crown?crownBooked(g):booked(g))>n0||rec(g).done?cb():none()});
}
// Leaving the pits without racing books nothing (the bridge's rule): back to the line, or give the moto up.
function leftPits(g,again){
  card("The pits","You came back from the pits without racing.",[["Back to the line",()=>pontoon(g,false,()=>ride1(g,false,again,()=>leftPits(g,again)),1)],
    ["Give the moto up",()=>{forfeitNow();again()}]],"pits");
}
// The worth card and the pontoon: what the moto is worth, the edge sheet, then the holder's hands on your stern, a rival's
// helmet beside you, and the grid walk (Nour's caption with her face chip; a rival's line). quick: the pontoon only.
function pontoon(g,crown,go,quick){
  const x=rec(g),mi=booked(g)+1,ef=edgeFor("tour",mi),pn=[];
  if(!quick){const w=worthText(g,ef,crown);S.worth={leg:g.id,text:w.short};pn.push({kind:"card",cap:w.long})}
  const foes=rivalIds().slice().sort((a,b)=>rvOf(b).g-rvOf(a).g),foe=foes[0],hd=S.holder&&P[S.holder]?S.holder:null;
  const lines=[hd?rName(hd)+"'s hands on your stern.":"A local holder on your stern.",foe?rName(foe)+"'s helmet two skis down.":""].filter(Boolean);
  for(const k of seamPeople("grid").filter(k=>P[k].ri!=null)){const t=seamLine(k,"grid");if(t){lines.push(HOOK.tok(t,k));break}}
  pn.push({bg:PITS,who:[hd?[hd,"flat"]:null,foe?[foe,"flat"]:null].filter(Boolean),cap:lines.join(" ")});
  for(const k of seamPeople("grid").filter(k=>P[k].ri==null)){const t=seamLine(k,"grid");if(t)pn.push({bg:PITS,who:benched(k)?[]:[[k,pp(k).mood]],cap:t,_k:k})}
  cut(crown?"The Crown":"The start pontoon",pn,[["To the line",go]],{src:"pontoon"});
}
function worthText(g,ef,crown){
  const PU=PURSE(),x=(PU.x||{})[g.id]||1,win=Math.round((g.week==="cayman"&&PU.island?PU.island[0]:arr(PU.std)[0]||0)*x),out=[];
  out.push(crown?"No series points in a Crown moto. The Desert Crown pays "+$$(PU.crown||0)+".":"The purse: "+$$(win)+" for the win"+(PU.motoWin?", "+$$(PU.motoWin)+" a moto won":"")+".");
  const st=arr(hs("standings")),me=st.find(r=>r.me);
  if(me){out.push("You are "+ORDN(me.pos)+" in the series"+(me.gap?", "+me.gap+" behind the points leader":", leading")+".");
    for(const k of rivalIds()){const q=st.find(r=>r.ri===P[k].ri);if(q){const d=me.pts+25-q.pts;out.push("Win and you "+(d>0?"lead "+rName(k)+" by "+d:"trail "+rName(k)+" by "+(-d))+".")}}}
  for(const k of rivalIds()){const v=rvOf(k);out.push(rName(k)+": grudge "+Math.round(v.g)+", respect "+Math.round(v.r)+".")}
  const bets=S.bets.filter(b=>b.leg===g.id&&b.won==null);if(bets.length)out.push("The book: "+bets.map(b=>$$(b.stake)+" on a "+(b.on==="win"?"win":"top three")).join(", ")+".");
  const b=S.band;if(b&&b.leg===g.id&&!b.verdict)out.push("Boyd's band, moto "+(b.moto||"?")+": "+(b.behind?"behind "+rName(b.behind):(b.vs?rName(b.vs)+" ":"")+b.lo+"–"+b.hi)+".");
  const watch=claims().filter(k=>HOOK.inTown(k));if(watch.length)out.push("Watching: "+watch.map(rName).join(", ")+".");
  if(S.spon&&Object.keys(S.spon).length)out.push("Sponsors on the hull: "+Object.keys(S.spon).length+".");
  out.push("The edge sheet: "+sheetText(ef));
  return {long:out.join(" "),short:out[0]};
}
// The Crown motos (Havasu, Thursday afternoon): two motos with no series points, gridded by the standings, the second in
// the first's order; then the Desert Crown's table so far (crownp reads it from Thursday on).
function crownSeam(o){
  const g=o.g,x=rec(g),cal=calOf(g);sync();
  if(x.done||crownBooked(g)>=cal.crown){const c=x.crown||{};
    return card("The Desert Crown","After the Crown motos: you "+ORDN(c.you)+rivalIds().filter(k=>c[k]).map(k=>", "+rName(k)+" "+ORDN(c[k])).join("")+".",[["Go on",o.done]],"crown")}
  const k=K5();if(k.live&&k.live.leg===g.id){k.live=null;S.irq=(S.irq||0)+1}
  pontoon(g,true,()=>ride1(g,true,()=>crownSeam(o),()=>card("The Crown","You came back without racing. The Crown moto goes on without you.",
    [["Back to the line",()=>crownSeam(o)],["Give it up",()=>{forfeitNow();crownSeam(o)}]],"crown")),crownBooked(g)>0);
}
// Post-moto live mic & paddock call-out moment: lets you fire a shot at a rival, shout out your crew or partner,
// plug your music, or stay ice-cold right as you step off the ski. Feeds into followers, rivalry, edges, and Live Talk.
function paddockMic(g,x,phase,done){
  if(!x||x.skipped)return done();
  const m1=x.m1||{};
  if(phase==="m1"&&m1.ff)return done();
  if(phase==="post"&&x.forfeit)return done();
  const cal=calOf(g),m1Name=motoName(g,cal.crown),m2Name=motoName(g,cal.crown+1);
  const host=P.nour&&!benched("nour")?"nour":P.sienna?"sienna":null;
  const hostWho=host?[[host,pp(host).mood]]:[];
  const town=CITY0.n||"town";
  const foes=rivalIds(),foe=arr(x.contact)[0]||(phase==="m1"?arr(x.mbehind)[0]||arr(x.mahead)[0]:arr(x.behind)[0]||arr(x.ahead)[0])||foes[0]||null;
  const crew=["rory","mateo"].find(k=>P[k]&&S.pp[k]&&S.pp[k].met&&HOOK.inTown(k))||null;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const close=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].ri==null&&!P[k].young)
    .sort((a,b)=>(pp(b).b+(clm(b)?40:0))-(pp(a).b+(clm(a)?40:0)))[0]||null;
  let cap="",ask="";
  if(phase==="m1"){
    if(m1.out||x.crash){cap="A handheld mic catches you still dripping off the ramp.";ask=`"Rough ${m1Name} — can you flip the script in ${m2Name}?"`}
    else if(arr(x.contact).length){cap="A live stream camera swings in before your helmet is even off.";ask=`"You and ${rName(x.contact[0])} traded paint on the water — message sent?"`}
    else if(m1.p===1){cap=`The paddock mic finds you unzipping your vest after taking ${m1Name}.`;ask="\"You owned that moto — is anybody even close to you today?\""}
    else if(m1.p&&m1.p<=3){cap="A lens and a mic step into your path right off the dock.";ask=`"Top three in ${m1Name} — are you gunning for the top step next?"`}
    else{cap="A dockside camera tracks you walking back to the trailer.";ask=`"Heavy traffic in ${m1Name} — what changes before ${m2Name}?"`}
  }else{
    if(x.band==="win"){cap="Live mic shoved under your chin while the crowd is still roaring.";ask=`"Winner in ${town} — who needs to hear you right now?"`}
    else if(x.band==="pod"){cap="The post-race camera locks onto you stepping down from the ramp.";ask=`"Podium in ${town} — what's your message heading to the next stop?"`}
    else if(x.crash||x.band==="dnf"){cap="A reporter steps past the tape as you haul back into the pits.";ask="\"Tough break today — does this shake you for the next round?\""}
    else{cap="A paddock mic catches you wiping salt off your face.";ask=`"Weekend's in the books in ${town} — what do you tell the field?"`}
  }
  const ch=[];
  if(foe){
    ch.push(["Call out "+rName(foe)+" on live mic",()=>{
      rvCallout(foe);
      FX.fol(phase==="post"?1400:1100);
      S.mood=cl(S.mood+4);
      rem(foe,"Called them out on live mic in "+town);
      S.mic={leg:g.id,kind:"callout",who:foe};
      log("You called out "+rName(foe)+" on the paddock mic.");
      const snapLine=phase==="m1"?"\"Keep talking into that camera. See you at turn one.\"":`"Save the speeches. Next stop is mine."`;
      cut("Paddock Mic",[{bg:PITS,who:[[foe,"cold"]],cap:rName(foe)+" hears every word from two tents over and locks eyes with you.",say:[[foe,snapLine]],_k:foe}],[["Go on",done]],{src:"mic:call:"+foe,k:foe});
    }]);
  }
  if(phase==="m1"&&crew){
    ch.push(["Credit "+rName(crew)+" & your pit crew",()=>{
      fxDo(crew,{b:5,t:4,mem:"Credited them on live mic after "+m1Name});
      FX.spm(2);FX.edge({turn:.005});
      S.mic={leg:g.id,kind:"crew",who:crew};
      log("You shouted out "+rName(crew)+" on live mic — the crew fires right up.");
      cut("Paddock Mic",[{bg:PITS,who:[[crew,"up"]],cap:rName(crew)+" grins behind the canopy and immediately grabs the wrench kit for "+m2Name+".",say:[[crew,"\"Say less — I'll have this hull turning on rails in twenty minutes.\""]],_k:crew}],[["Go on",done]],{src:"mic:crew:"+crew,k:crew});
    }]);
  }else if(phase==="post"&&close){
    ch.push(["Shout out "+rName(close)+" on camera",()=>{
      const love=typeof romOk==="function"&&romOk(close);
      fxDo(close,Object.assign({b:6,mem:"Dedicated the post-race interview in "+town+" to them"},love?{sp:4}:{}));
      FX.fol(800);
      S.mic={leg:g.id,kind:"shoutout",who:close};
      log("You gave "+rName(close)+" a real shout-out on the live stream.");
      const hereClose=HOOK.inTown(close);
      const pn=hereClose
        ?{bg:PITS,who:[[close,"up"]],cap:rName(close)+" catches the clip before you even leave the dock.",say:[[close,"\"Heard that. Don't think I'm letting you forget it.\""]],_k:close}
        :{kind:"phone",who:[[close,"up"]],cap:rName(close)+" catches the stream from away and texts before you even leave the dock.",say:[[close,"\"Heard that. Don't think I'm letting you forget it.\""]],_k:close};
      cut("Paddock Mic",[pn],[["Go on",done]],{src:"mic:shout:"+close,k:close});
    }]);
  }
  ch.push(["Plug your music & drop a dockside hook",()=>{
    const bonus=lvl("flow")>=3?650:lvl("flow")>=2?400:0;
    const mrepAdd=(phase==="post"?3:2)+(lvl("flow")>=3?1:0);
    FX.mrep(mrepAdd);FX.fol((phase==="post"?1000:700)+bonus);
    xp("flow",phase==="post"?8:6);S.mood=cl(S.mood+4);
    S.mic={leg:g.id,kind:"music"};
    log("Your dockside hook clips straight onto everyone's feed.");
    cut("Paddock Mic",[{bg:PITS,who:hostWho,cap:"You drop four sharp bars straight down the barrel of the lens. The clip is already circulating before you hit the trailer."}],[["Go on",done]],{src:"mic:music"});
  }]);
  ch.push(["Keep it ice-cold & let the ski talk",()=>{
    FX.spm(2);
    if(phase==="m1"){FX.edge({launch:.005});S.en=cl(S.en+6)}
    if(foe)rvEvent(foe,"pass");
    S.mic={leg:g.id,kind:"cold"};
    log("Short answer, steady eyes. Sponsors and rivals both notice.");
    done();
  }]);
  const pn=host?{bg:PITS,who:hostWho,cap,say:[[host,ask]],_k:host}:{bg:PITS,who:[],cap:cap+" "+ask};
  cut(phase==="m1"?"Dockside Live Mic":"Post-Race Hot Mic",[pn],ch,{src:"mic:"+phase+":"+g.id,k:host});
}
// The pits after moto 1 (between): the leaderboard, Rory's wear call, dockside live mic, then one scene: a pack beat due
// here (ev "between"), otherwise one visitor (someone with a claim on you who is in town, or a rival you touched).
function between(g,done){
  const x=rec(g),m1=x.m1||{},W=WEAR(),C=RN("costs",{service:[350,900]}),m1Name=motoName(g,calOf(g).crown);
  const rv=rivalIds().filter(k=>(m1.rv||{})[k]).map(k=>rName(k)+" "+(arr(m1.rdnf).includes(k)?"out":ORDN(m1.rv[k])));
  const st=[nx=>card("The pits",m1Name+": you "+(m1.out?"out":ORDN(m1.p))+(rv.length?". "+rv.join(", "):"")+".",[["Go on",nx]],"between")];
  if(S.wear>=W.slow){const n=arr(C.service)[1]||900,diy=lvl("wrench")>=3;
    st.push(nx=>{
      const wch=[];
      if(diy)wch.push(["Fix it yourself (Wrench 3+) · Free",()=>{S.wear=Math.max(0,S.wear-40);xp("wrench",5);log("You strip the hull yourself between motos.");nx()}]);
      wch.push(["Fix it now · "+$$(n),()=>{FX.cash(-n);S.wear=Math.max(0,S.wear-40);nx()},S.cash<n]);
      wch.push(["Ride it as it is",nx]);
      cut("The pits",[{bg:"@shop",who:P.rory?[["rory","down"]]:[],cap:HOOK.tok("Rory has {his:rory} head in the hull. \"Wear's showing. Fix it now, or ride it.\"","rory")}],wch,{src:"wear"});
    })}
  if(!m1.ff)st.push(nx=>paddockMic(g,x,"m1",nx));
  st.push(nx=>{
    const b=beatPick(Object.values(BEAT).filter(b=>b.ev==="between"&&!b.in)).sort((a,c)=>(c.pri||0)-(a.pri||0))[0];
    if(b)return playBeat(b,{done:nx});
    const v=claims().find(k=>HOOK.inTown(k)&&!(P[k].ri!=null))||arr(x.contact).find(k=>P[k]);
    if(!v)return nx();
    let line="";try{line=greetOf(v)||""}catch(e){}
    cut("The pits",[{bg:PITS,who:[[v,pp(v).mood]],cap:rName(v)+" finds you at the trailer.",say:line?[[v,line]]:[],_k:v}],[["Go on",nx]],{src:"visitor",k:v});
  });
  steps(st,done);
}
// After the weekend's last moto: the result, the podium and Champagne, the press conference, post-race hot mic, the
// standings card, people's race lines, the med tent after a hard crash (in place of the town's resolution), and the post
// beats (one here; at Havasu up to three, all before the End of the Dock).
function postFlow(g,done){
  const x=rec(g);if(!x.done)return done();
  const hav=g.week==="havasu",st=[];
  st.push(nx=>card((CITY0.trophy||"The weekend"),resultText(g,x),[["Go on",nx]],"result"));
  if(x.skipped)return steps(st,()=>{x.postd=1;save();done()});
  if(protestDue(g,x))st.push(nx=>protestFlow(g,x,nx));
  st.push(nx=>{if(x.band==="win"||x.band==="pod")return podium(g,x,nx);nx()});
  st.push(nx=>pressConf(g,x,nx));
  st.push(nx=>{if(x.forfeit||x.pressPlayed)return nx();paddockMic(g,x,"post",nx)});
  st.push(nx=>card("The standings",standText(g,x),[["Go on",nx]],"standings"));
  st.push(nx=>{const ks=stakers().filter(k=>HOOK.inTown(k)&&P[k].ri==null).map(k=>[k,raceLine(k,x)]).filter(a=>a[1]).slice(0,2);
    if(!ks.length)return nx();cut("After the race",ks.map(([k,l])=>({bg:PITS,who:[[k,pp(k).mood]],say:[[k,l]],_k:k})),[["Go on",nx]],{src:"racelines"})});
  if(x.crash&&!x.med)st.push(nx=>{x.med=1;medTent(()=>{const s=seamsOf(g).find(z=>z.v==="!resolve");if(s)S.bt[slotKey(g,s.wd,s.slot)]={d:S.dn,l:S.leg};nx()})});
  st.push(nx=>HOOK.encPost?HOOK.encPost(g,nx):nx());
  st.push(nx=>{const bs=beatPick(Object.values(BEAT).filter(b=>b.ev==="post"&&!b.in)).sort((a,b)=>(b.pri||0)-(a.pri||0)).slice(0,hav?3:1);playList(bs,nx)});
  steps(st,()=>{x.postd=1;if(!hav&&EV.post)pq("post");save();done()});
}
function resultText(g,x){
  if(x.skipped)return "You were not on the grid this weekend. The field took the points.";
  const mo=arr(x.mo).filter(m=>!m.crown).map(m=>m.out?"out":ORDN(m.p));
  const w=x.winner==="you"?"":x.winner&&P[x.winner]?" "+rName(x.winner)+" takes it.":" The winner takes it.";
  return "You finish "+(x.band==="dnf"?"with a DNF":ORDN(x.p))+(mo.length>1?" (motos "+mo.join(", ")+")":"")+"."+w+(x.purse?" Purse "+$$(x.purse)+".":"");
}
function standText(g,x){
  const t=S.tab||{},rows=arr(t.rows),out=[];
  rows.slice(0,5).forEach((rw,i)=>out.push((i+1)+". "+rw.n+" "+rw.pts));
  if(t.pos>5)out.push(t.pos+". You "+(t.pts||0));
  if(t.gap)out.push((t.alive===false?"Out of the title fight. ":"")+t.gap+" behind the "+(t.leaderk&&t.leaderk!=="you"?rName(t.leaderk):"points leader")+".");
  if(g.week==="havasu"&&x.crownw)out.push("The Desert Crown: "+(x.crownw==="win"?"yours":"not yours")+". Plate One: "+(x.plate==="win"?"yours":"not yours")+".");
  if(g.week==="havasu")for(const k of rvGesture())out.push(rName(k)+" waits at the end of the cool-down lap.");
  if(x&&!x.skipped){
    const wl=[];
    if(x.band==="win")wl.push(t.streak>=2?t.streak+"-round win streak":"Took the top step");
    else if(x.band==="pod")wl.push("Podium surge");
    else if(x.crash)wl.push("Survived heavy water");
    if(x.holeshot||x.hs1)wl.push("holeshot rocket");
    const beat=arr(x.ahead).filter(id=>P[id]).map(rName);
    if(beat.length)wl.push("beat "+beat.join(" & "));
    if(x.calledout&&P[x.calledout])wl.push("called out "+rName(x.calledout)+" on live mic");
    if(wl.length)out.push("Wake Line recap: "+wl.join(" · ")+".");
  }
  return out.join(" · ")||"The table is still settling.";
}
// The podium (GDD 4.5): the trophy, the crowd, the champagne; Champagne: who you bring up (podk), and the photo posts to
// everyone with a claim on you.
function podium(g,x,done){
  const pn=[{bg:PITS,kind:"card",cap:(CITY0.trophy||"The trophy")+" goes up. "+(x.band==="win"?"The top step is yours.":"You are on the podium.")},
    {bg:PITS,cap:"The crowd at the barrier, flags, phones up."}];
  const cand=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&HOOK.inTown(k)&&P[k].ri==null&&!P[k].young&&(claimOf(k)||pp(k).sp>=30)).sort((a,b)=>pp(b).sp-pp(a).sp).slice(0,2);
  const ch=cand.map(k=>["Bring "+rName(k)+" up",()=>{x.podk=k;fxDo(k,{sp:4,b:2,jlall:8});done()}]);
  ch.push(["Champagne with the crew",()=>{x.podk=null;if(P.rory)bond("rory",2);done()}]);
  cut("Champagne",pn,ch,{src:"podium"});
}
// The press conference (GDD 4.5): up to three questions from the tour people's press lines (Nour's), each with its own
// choices; a stand-in asks Nour's while she is benched. Calling a rival out is remembered for the papers.
function pressConf(g,x,done){
  const qs=[];for(const k of seamPeople("press"))for(const q of arr(linesOf(k).seam.press))if(q&&whenOk(k,q.when))qs.push([k,q]);
  if(!qs.length)return done();
  x.pressPlayed=1;
  steps(qs.slice(0,3).map(([k,q])=>nx=>{
    const sub=benched(k),say=arr(q.say).map(([w,t])=>[sub&&w===k?"A stand-in":w,t]),v=arr(q.v).map(e=>Object.assign({},e,{say:e.say&&sub?arr(e.say).map(([w,t])=>[w===k?"A stand-in":w,t]):e.say}));
    const ch=arr(q.ch).map(c=>choiceOf(k,c,"The press conference",()=>{const gr=c.fx&&c.fx.grudge;if(gr)for(const r0 of Object.keys(gr))if(gr[r0]>0)x.calledout=r0;nx()})).filter(Boolean);
    cut("The press conference",[{bg:PITS,who:sub?[]:[[k,pp(k).mood]],say,v,_k:k}],ch.length?ch:[["Go on",nx]],{src:q.id||"press",k});
  }),done);
}
// The med tent (GDD 4.5): whoever in town has the highest bond plus spark is first through the flap; a partner far away
// calls on video.
function medTent(done){
  const here=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&HOOK.inTown(k)&&P[k].ri==null).sort((a,b)=>(pp(b).b+pp(b).sp)-(pp(a).b+pp(a).sp))[0];
  const far=claims().find(k=>!HOOK.inTown(k));const pn=[{bg:"medtent",kind:"card",cap:"The med tent. Ice, a paper cup of water, a medic shining a light in your eyes."}];
  if(here){const l=raceLine(here,{crash:1});pn.push({bg:"medtent",who:[[here,"down"]],cap:rName(here)+" is first through the flap.",say:l?[[here,l]]:[],_k:here});bond(here,3)}
  if(far){pn.push({kind:"vc",who:[[far,"down"]],cap:rName(far)+" on video, from far away.",_k:far});const p=pp(far);p.cx=S.dn}
  cut("The med tent",pn,[["Go on",done]],{src:"medtent"});
}
EV.medtent=()=>medTent(()=>{});

// ---------- forfeits and missed rounds ----------
// forfeit: the next moto of this weekend given up without riding it (Rory's hospital in Doha), through HS.forfeit.
function forfeitNow(){
  const g=raceLeg();if(!g||rec(g).done){note("No moto left to give up");return}
  const x=rec(g),cal=calOf(g);S.forfeit=null;
  if(liveHS()){for(const rp of arr(hs("forfeit")))apply(rp);sync();return}
  const m=(x.cm||0)+(x.pm||0);
  motoBook(g,{kind:"moto",stub:1,stop:g.stop,m,nopts:m<cal.crown,me:{place:12,out:true,forfeit:true},rivals:{}});
}
FX.forfeit=()=>{const g=raceLeg();if(g&&!rec(g).done)forfeitNow();else S.forfeit=(nextRace()||{}).id||null};
// skip: a whole round missed (county time, an ultimatum, an injury) through HS.skip. law.js books its own skip with
// HSX.skip and calls skip(true): the report then comes in through sync, or is rolled here without the bridge.
function skipNow(g){
  const x=rec(g);if(x.done)return;if(S.skipr===g.id)S.skipr=null;
  if(liveHS()){const i=hs("info");if(i&&i.stop===g.stop){hs("skip");sync()}if(!x.done)x.done=1;return}
  weekendBook(g,{kind:"weekend",stub:1,stop:g.stop,skipped:true,me:{place:12,dns:true}});
}
FX.skip=v=>{const g=raceLeg(),t=g&&!rec(g).done?g:legs().slice(S.li+1).find(q=>q.kind==="race");if(!t)return;
  if(v===true){if(!liveHS())weekendBook(t,{kind:"weekend",stub:1,stop:t.stop,skipped:true,me:{place:12,dns:true}});return}
  if(t===g)skipNow(t);else S.skipr=t.id};

// ---------- rides from the story ----------
// HOOK.ride: a playable ride ({mode: practice, duel or drag, vs or rival, site, laps, cond, rough, level}) through the
// racing, then done(report). A duel or drag against a town hero rides their people.json guest ski; against a rival their
// own. The edge sheet applies; Ride XP for riding. Coming back without riding reports {quit:true}.
HOOK.ride=(spec,done)=>{
  spec=spec||{};const mode=["duel","drag"].includes(spec.mode)?spec.mode:"practice",c={mode,edge:edgeFor(mode).edge};
  for(const k of ["site","laps","level"])if(spec[k]!=null)c[k]=spec[k];if(spec.rev)c.rev=true;if(spec.night)c.night=true;
  if(spec.cond)c.cond=spec.cond;else if(spec.rough)c.cond={name:"rough",chop:.6};
  const vs=spec.vs||spec.rival;
  if(vs&&mode!=="practice"){
    if(P[vs]&&P[vs].guest)c.guest=Object.assign({full:P[vs].full||P[vs].n},P[vs].guest);
    else if(P[vs]&&P[vs].ri!=null){c.rival=vs;c.mark=[vs]}
    else if(P[vs])c.guest={full:P[vs].full||P[vs].n,name:P[vs].n,num:0,hull:P[vs].col||"#c8553d",trim:"#fcfdfb"};
    else c.rival=vs;
  }
  const roll=()=>mode==="practice"?{kind:"practice",best:null,laps:[]}:{kind:mode,win:r()<.5};
  raceOpen(c,roll,rep=>{rep=rep||{kind:mode,quit:true,win:false};if(!rep.quit)xp("ride",5);if(done)done(rep)});
};
// A ride's result as a choice's branch (open calls §3): a duel or drag won takes win; a quit, a loss or a ride given up takes lose.
const rideWon=rep=>!!rep&&!rep.quit&&!rep.forfeit&&(rep.kind==="practice"?true:!!rep.win);
// A choice with fx.ride and win/lose branches and no odds: the choice's own fx (but the ride) apply as they always do,
// then the ride, then the branch its report decides, then panels included. Every other choice is folk.js's as written.
{const co=choiceOf;choiceOf=function(k,c,title,after,pre){
  if(!c||!c.fx||!c.fx.ride||c.odds||!(c.win||c.lose))return co(k,c,title,after,pre);
  const fx=Object.assign({},c.fx),spec=fx.ride;delete fx.ride;
  const c2=Object.assign({},c,{fx});delete c2.win;delete c2.lose;
  return co(k,c2,title,()=>HOOK.ride(spec,rep=>{
    const br=(rideWon(rep)?c.win:c.lose)||{};fxDo(k,br.fx);
    if(S.owed){S.owed.n=ADV.n;S.owed.sleep=ADV.sleep;save()}
    if(br.r)log(br.r);
    if(br.then&&br.then.length)cut(title,br.then,[["Go on",()=>after&&after()]],{k,src:(c.t||"")+":then"});else if(after)after()}),pre)}}

// ---------- the save's leftovers ----------
// A hangover costs 10 energy the morning after (open calls §3); its turning penalty is on the edge sheet that day.
dayHook(1.5,"hung",()=>{if(S.hung)S.en=cl(S.en-10)});
// WHEN.crown reads the Desert Crown's outcome (crownw), since res.R9.crown holds the Crown table for crownp.
WHEN.crown=v=>inr(resNow().crownw,v);

if(window.__tourTest)window.__k5={apply,sync,motoBook,weekendBook,edgeFor,sheetText,worthText,tabUp,forfeitNow,skipNow,rollMoto,stubWeekend,
  calOf,booked,crownBooked,condFor,condChop,rideWon,rvOpen:()=>rvOpen(),rivalIds:()=>rivalIds(),rvOf:k=>rvOf(k),rvMoto:x=>rvMoto(x),K5,bandOf,luck,postFlow,between,
  remoteRaceLine,raceCallPick,raceCalls,protestDue,protestFlow,canCamilleWin,nwOrdersDue,nwOrdersCard,nwOrdersResolve,
  reset:()=>{CAL=null;MERI=null;CAPSENT=""}};
// ---------- the rivals ----------
// Joined into tour.js at //@rivals (docs/tour/tech.md 1.3, 4.9; GDD 6.2, 6.4, 6.7). The invented rivals on the water are
// the tour people with a racing slot (people.json tour:true and ri): Camille and Nico in the real packs. Each has a record
// in S.rv: grudge (g) and respect (r), 0 to 100, and a head-to-head [ahead, behind] over weekends. The moto reports move
// them (rules.rivals.events), and what the racing is told about a rival comes from here: their story form (rform, which
// race.js clamps with the one cap), Nico's fear (cancelled by fear:{nico:false}), and their aggression against you (aggr:
// raised by grudge, dropped to nothing by respect). The real roster never has a record here: they get no story at all.

// The GDD's starting records (GDD 6.4). Anyone else with a racing slot starts from nothing.
const RV0={camille:{g:10,r:20},nico:{g:40,r:10}};
const RVK=()=>Object.assign({aggr:{camille:0.3,nico:0.75},grudgeHot:60,grudgeAggr:0.2,respectClean:60,
  events:{pass:{respect:3},contact:{grudge:8},ahead:{grudge:2,respect:2},win:{nico:{grudge:6},camille:{respect:6}},callout:{grudge:10},cover:{respect:15}}},
  ((T&&T.rules)||{}).rivals||{});
// The rivals: every loaded person with a racing slot, in their slot order.
const rivalIds=()=>Object.keys(P).filter(k=>P[k].tour&&P[k].ri!=null).sort((a,b)=>P[a].ri-P[b].ri);
// A record is made with its starting numbers the first time it is needed (folk.js's rvOf makes an empty one).
function rvSeed(){for(const k of rivalIds())if(!S.rv[k]){const z=RV0[k]||{g:0,r:0};S.rv[k]={g:z.g,r:z.r,h2h:[0,0]}}}
slotHook(0.5,"rivals",rvSeed);
// An event of GDD 6.4 on a rival: {grudge, respect}, with a per-rival form ({nico:{grudge:6}}) where the table has one.
function rvEvent(k,name){
  const e=RVK().events[name];if(!e)return;const d=e[k]&&typeof e[k]==="object"?e[k]:e.grudge!=null||e.respect!=null?e:null;if(!d)return;
  const x=rvOf(k);if(d.grudge)x.g=cl(x.g+d.grudge);if(d.respect)x.r=cl(x.r+d.respect);
}
// A moto's report on each rival: a clean pass on them earns respect, contact you started earns grudge, and finishing ahead
// of them both (GDD 6.4). A moto you were out of moves nothing but the contact.
function rvMoto(rep){
  rvSeed();const out=!!(rep.me&&rep.me.out);
  for(const k of rivalIds()){const v=(rep.rivals||{})[k];if(!v)continue;
    if(v.cleanPass)rvEvent(k,"pass");
    if(v.iStarted)rvEvent(k,"contact");
    if(!out&&!v.ahead&&!v.dnf)rvEvent(k,"ahead")}
}
// The weekend: head to head, and beating a rival for the win when they were second (Nico's grudge, Camille's respect).
function rvWeekend(x){
  rvSeed();
  for(const k of rivalIds()){const pl=(x.rv||{})[k];if(pl==null||!x.p)continue;const h=rvOf(k).h2h;
    if(x.p<pl)h[0]++;else h[1]++;
    if(x.p===1&&pl===2)rvEvent(k,"win")}
}
// What the racing is told about the rivals for one moto: form (their rform, for the next race), fear (cancelled for the
// next moto by fear:{k:false}), and aggr: each rival's own, +0.2 at grudge 60 or more, nothing at respect 60 or more (they
// race you clean and leave you room). marks: the rivals tagged on the HUD.
function rvOpen(){
  rvSeed();const R=RVK(),form={},aggr={},fear={},mark=[];
  for(const k of rivalIds()){const x=rvOf(k);mark.push(k);
    const f=S.rform[k];if(f&&Object.keys(f).length)form[k]=Object.assign({},f);
    if(S.fear[k]===false)fear[k]=false;
    const a0=R.aggr[k]!=null?R.aggr[k]:null;
    if(x.r>=R.respectClean)aggr[k]=0;else if(x.g>=R.grudgeHot&&a0!=null)aggr[k]=Math.round((a0+R.grudgeAggr)*100)/100}
  return {form,fear,aggr,mark};
}
// The fear cancel lasts one moto; story form lasts the race weekend it was set for.
const rvMotoDone=()=>{S.fear={}};
const rvWeekDone=()=>{S.rform={}};
// The press: calling a rival out (GDD 6.4, +10 grudge) is remembered on the weekend for the papers.
function rvCallout(k){rvEvent(k,"callout");const x=resNow();if(x)x.calledout=k}
// Havasu gestures (GDD 6.7): a rival at respect 60 or more may wait at the end of the cool-down lap. The story reads it
// from the rival's respect (respect:{camille:60}); race.js adds the one line on the standings card at R9.
function rvGesture(){const R=RVK();return rivalIds().filter(k=>rvOf(k).r>=R.respectClean)}
// ---------- money ----------
// Joined into tour.js at //@money (docs/tour/tech.md 4.8; GDD 5.1, 6.5). Two balances: clean money (S.cash, which the
// racing side sees through HS.wallet) and dirty money (S.dirty, the bag). Charges that clean money cannot cover go on
// credit (Bay 7's rent to S.bay7Due, anything else to S.credit) and are settled from the next clean money that comes in.
// Purses pay Rory his share. The book: bets priced from where the book expects you to finish, and throw bands judged
// after the moto. Washing through a front, Boyd's debt with its interest and favours, VOS's clawback debt, Ronny's $500 a
// leg, the roof clock, and Bank.
//
// This file also holds what the other K6 files share: the rules with the GDD's numbers as defaults (RK), K6's corner of
// the save (K6), the leg-change list (LEG6), and HSX, the small adapter in front of window.HS. The new bridge (R2) is
// recognised by HS.report; until it is there, HSX plays a stand-in that rolls a result, so the story never waits on a race
// that cannot open.

// ---------- rules ----------
// tour.json rules with these defaults under them (the GDD's starting numbers), merged key by key, so a pack that sets
// only some of a table keeps the rest.
const K6DEF={
  costs:{bay7:950,living:200,entry:450,share:0.15,respray:1800,lawyer:[3000,12000],bail:[10000,50000],studio:250},
  money:{seize:20000,spendHeat:10,debt:{interest:0.1,from:"R2"},ronny:500,
    wash:{cap:10000,yoyi:{cut:0.2,bond:50,k:"yoyi"},bay7:{cut:0.25,heat:3,case:2,k:"yanet"},vos:{cut:0.1,caseOnFall:5,k:"vos",fall:"R7"}},
    roof:{cost:18000,due:"2027-09-01",quote:"L4"},ruin:{sale:0.6}},
  bet:{stake:10000,odds:{top3:[1.2,3],win:[2,12]},cap:40000},
  band:{fee:[10000,40000],miss:1.5,lap:0.06,places:2,fine:2000,spm:-15,max:4},
  heat:{bars:[20,40,60,80,95],decay:{miami:3,miami3:1,away:2},night:10,day:20,shake:4,clip:12,review:15,spend:10,fight:5,lawyer:-20,
    inform:-25,respray:-15,fame:3,fameFrom:150000,raid:{bars:4,impound:0.4},descDays:7},
  case:{reports:10,review:10,card:-15,find:40,indict:60,found:10},
  fame:{win:12000,pod:4000,pts:1000,dnf:-1000,holeshot:800,pass:1500,kiss:5000,chase:2500,crash:2000,clip:500,
    viral:{per:0.05,won:0.1,x:10},tiers:{lumen:10000,fathom:50000,known:150000,celeb:500000,stage:1000000},airtime:{b40:500,b60:2,cold:-1}},
  spm:{win:12,pod:6,pts:[0,2],back:-4,dnf:-8,review:{leg:"L7",wd:2,drop:30,boost:70,x:1.25}},
  music:{release:10000,stream:100,decay:4,hit:{q:4,fol:50000,mrep:15,cash:3000},show:[500,5000],window:105,good:95,narrow:20,min:4,
    label:{advance:20000,mrep:50,tracks:2,due:"R8"},song:{sp:10,b:5,jl:15},yoyiFree:60,shows:{}},
  sponsors:{vos:{sign:15000,round:2500,moot:"R6",wrap:{hull:"#d4d9df",trim:"#14171a",slash:"#19c3b1",plate:"#d4d9df",num:"#14171a"},
      c14:{bars:2,first:{withhold:"round",spm:-10},second:{end:true,claw:15000}}},
    halyard:{credit:3000,pod:750,win:1500},lumen:{fol:10000,shoot:3000},fathom:{fol:50000,orWin:true,round:2000,viral:1000,holeshot:500,pole:500},
    northwake:{round:3000,top:5,after:"R4"}},
  runs:{night:1,leg:3,pay:[3000,12000],shake:25,prologueCap:90},
  energy:{run:25,show:30},mood:{low:25,high:75},skills:{flow:10},
};
const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const merge=(d,o)=>{if(!isObj(d)||!isObj(o))return o===undefined?d:o;const out=Object.assign({},d);for(const k in o)out[k]=merge(d[k],o[k]);return out};
const RK=k=>merge(K6DEF[k],((T&&T.rules)||{})[k]);

// K6's corner of the save, made on first use: the leg last seen, the book's offers, washes per front and leg, Rory's
// share, warrants, raids, run counts, the weekends already booked, sponsor state, streams and the feed.
const K6=()=>S.k6||(S.k6={leg:S.leg,offers:0,wash:{},rory:0,vosW:0,warrant:0,raided:{},rl:{},rn:-1,wk:{},cond:{},led:[],
  tiers:{},wd:{},boost:1,withhold:"",brito:{},streams:[]});
// Something every K6 file wants to note on the current leg's record of conduct (the press reads it). Each tag remembers
// the event that earned it (K6().evNow while one is being booked: a run, an arrest, a reviewed throw), so a headline about
// it is the same scandal for clause 14, not a new one.
const conduct=tag=>{const k=K6(),c=k.cond,a=c[S.leg]||(c[S.leg]=[]);if(!a.includes(tag))a.push(tag);
  if(k.evNow){const e=k.cev||(k.cev={}),x=e[S.leg]||(e[S.leg]={});x[tag]=k.evNow}};
// Books one event: everything it does (heat, tags, the description) carries its key.
function asEvent(key,fn){const k=K6(),o=k.evNow;k.evNow=key;try{return fn()}finally{k.evNow=o}}
const mled=(what,n)=>{const l=K6().led;l.unshift({d:S.dn,w:what,n:Math.round(n)});l.length=Math.min(l.length,30)};

// ---------- the leg change ----------
// Each K6 file adds what happens when a new leg starts (interest, Ronny, the case's reports, sponsors' rounds) to LEG6.
// It runs at the first slot of the new leg, once, with the leg left behind.
const LEG6=[];
slotHook(5,"k6leg",()=>{const k=K6();if(k.leg===S.leg)return;const from=legById(k.leg);k.leg=S.leg;for(const f of LEG6)f(from,leg())});

// ---------- window.HS, through one adapter ----------
// live: the new bridge (R2, tech 3.5), told apart by HS.report. open hides the story while the racing has the screen.
// The bridge's contract: done is data at the flag (the result plate is still up, so the story must not take the screen
// then), moto is moto 1's report, and exit says the screen is the story's again. So the adapter holds the result until
// exit, then shows the story and calls the caller's done with it, and after that the caller's exit if it gave one.
// An open the racing refuses (it returns false) never hides the story: the result is rolled instead, marked refused,
// or reported as {ok:false, refused:true} when there is no roll. stub: a result rolled at once, so runs, shows and
// skipped rounds still move the story without the racing side.
const HSX={
  live:()=>!!(HS&&typeof HS.open==="function"&&typeof HS.report==="function"),
  open(c,roll){
    const stub=why=>{const rep=roll?roll(c):why?{kind:c.mode,ok:false}:{kind:c.mode,ok:true};rep.stub=1;if(why)rep[why]=true;c.done&&c.done(rep);c.exit&&c.exit()};
    if(!HSX.live())return stub();
    let held,got=false,home=false,opened=false;
    const exit=()=>{if(home)return;home=true;host.hidden=false;try{HS.city(true)}catch(e){}did1(()=>{if(got&&c.done)c.done(held);if(c.exit)c.exit()})};
    const o=Object.assign({},c,{done:x=>{held=x;got=true},exit});
    if(c.moto)o.moto=x=>{try{c.moto(x)}catch(e){}};
    try{opened=HS.open(o)!==false}catch(e){host.hidden=false;return stub("failed")}
    if(!opened){host.hidden=false;return stub("refused")}
    if(!home)host.hidden=true;
  },
  skip:()=>{try{return HS&&typeof HS.skip==="function"?HS.skip():null}catch(e){return null}},
};

// ---------- clean money ----------
// A charge: as much as clean money covers, the rest on credit. Returns the amount charged.
function pay(n,what){
  n=Math.round(n||0);if(n<=0)return 0;
  const p=Math.min(Math.max(0,S.cash),n),rest=n-p;S.cash-=p;mled(what,-n);
  if(rest){if(what==="bay7")S.bay7Due=(S.bay7Due||0)+rest;else S.credit=(S.credit||0)+rest;log(what+": "+$$(rest)+" on credit.")}
  return n;
}
HOOK.pay=(n,what)=>pay(n,what);
// What is owed comes off the next clean money: Bay 7's rent first, then the rest of the credit.
function settle(){
  for(const k of ["bay7Due","credit"]){const d=S[k]||0;if(d<=0||S.cash<=0)continue;const p=Math.min(S.cash,d);S.cash-=p;S[k]=d-p;
    log((k==="bay7Due"?"Bay 7's back rent":"What was on credit")+": "+$$(p)+" paid.")}
}
function earn(n,what){n=Math.round(n||0);if(!n)return 0;S.cash+=n;mled(what||"income",n);settle();return n}
// A purse: Rory takes his share (a partner, not an employee: GDD 5.1), the rest is clean money. Returns what you keep.
function purse(n,what){
  n=Math.round(n||0);if(n<=0)return 0;
  const share=Math.round(n*RK("costs").share);K6().rory+=share;
  earn(n-share,what||"purse");return n-share;
}
HOOK.purse=(n,what)=>purse(n,what);
FX.cash=v=>{if(v>0)earn(v,"cash");else pay(-v,"cash")};

// ---------- dirty money ----------
FX.dirty=v=>{S.dirty=Math.max(0,Math.round(S.dirty+v));if(v>0)mled("dirty",v)};
// Spending dirty money. Where people can see it (seen), heat +10 and a line on the radio (GDD 5.1). False if the bag
// does not hold it.
function spendDirty(n,seen){
  n=Math.round(n||0);if(n>S.dirty)return false;S.dirty-=n;
  if(seen){crime(RK("money").spendHeat);S.news.push({x:"Somebody paid cash for something shiny yesterday. Big stack, small bills. {mynum}, was that you?",dn:S.dn,crime:1});conduct("heat")}
  return true;
}
// A search seizes everything in the bag over $20,000. Returns what was taken.
function seize(){const cap=RK("money").seize,x=Math.max(0,S.dirty-cap);if(x){S.dirty-=x;log("They count the bag and keep "+$$(x)+".")}return x}

// ---------- the book ----------
// The payout is stake × odds, the stake included (what the book hands back on a win, tech 2.2: "the payout (stake × odds,
// dirty) never exceeds cap"), so 3 to 1 on $10,000 returns $30,000.
// Where the book expects you to finish: the mean of your last three weekend overall places, else your standings place,
// else mid-field. The odds run linearly from odds[on][0] at 1st to odds[on][1] at 12th.
function expPlace(){
  const ps=legs().filter(g=>S.res[g.id]&&S.res[g.id].done&&S.res[g.id].p).map(g=>S.res[g.id].p).slice(-3);
  return ps.length>=3?ps.reduce((a,b)=>a+b,0)/ps.length:tab().pos||ps[ps.length-1]||6;
}
function betOdds(on){const o=RK("bet").odds[on]||RK("bet").odds.top3,E=cl(expPlace(),1,12);return Math.round((o[0]+(o[1]-o[0])*(E-1)/11)*100)/100}
// An offer from the book (a bet or a band): at most rules.band.max a season.
const offerOk=()=>K6().offers<RK("band").max;
// bet: {stake, on: "top3" | "win"}, staked from the bag, at most rules.bet.stake; the payout never exceeds rules.bet.cap.
FX.bet=v=>{
  const B=RK("bet"),on=v&&v.on==="win"?"win":"top3";
  if(!offerOk()){note("The book has made its last offer this season");return}
  const stake=Math.min(Math.round((v&&v.stake)||0),B.stake,S.dirty);
  if(stake<=0){note("No stake: the bag is empty");return}
  K6().offers++;S.dirty-=stake;const odds=betOdds(on);
  S.bets.push({leg:S.leg,dn:S.dn,on,stake,odds,pay:Math.min(B.cap,Math.round(stake*odds)),won:null});
  log("A bet with the book: "+$$(stake)+" on a "+(on==="win"?"win":"top three")+" at "+odds+" to 1.");
};
// Settles this leg's bets on your weekend place (race.js calls it; the weekend booking calls it too).
function betJudge(p,legId=S.leg){
  let won=0;
  for(const b of S.bets)if(b.leg===legId&&b.won==null){b.won=p&&(b.on==="win"?p===1:p<=3)?1:0;if(b.won){S.dirty+=b.pay;won+=b.pay;log("The book pays "+$$(b.pay)+".")}}
  return won;
}
HOOK.betJudge=(p,g)=>betJudge(p,g);
// band: {lo, hi, moto, vs?, fee, ok?, review?, out?, cross?}. The fee is held inside rules.band.fee.
FX.band=v=>{
  if(!offerOk()){note("The book has made its last offer this season");return}
  const F=RK("band").fee;K6().offers++;
  S.band=Object.assign({},v,{fee:cl(Math.round((v&&v.fee)||F[0]),F[0],F[1]),leg:S.leg,dn:S.dn,verdict:null});
};
// The verdict on a band from the moto (GDD 6.5). m: {p, rv:{camille:n}, last, avg, lost, inc}: your place, the rivals'
// places, your last lap and average lap, places lost on the last lap, and whether an incident was logged. A band is
// landed when the place is in it: yours ({lo, hi}), the rival's ({vs, lo, hi}), or, for a relative band ({behind:
// "camille"}), yours behind that rival's. Landed, it is clean only if the last lap is within rules.band.lap (6%) of the
// average and no more than rules.band.places (2) were lost on the last lap without an incident, else too obvious, for
// every kind of band. Missed, it is outside; a win when you were paid to finish lower (or behind) is the double-cross.
function throwVerdict(m,b=S.band){
  if(!b||!m)return null;const R=RK("band");
  if(!b.vs&&m.p===1&&(b.behind||b.lo>1))return "dx";
  let landed;
  if(b.behind){const x=(m.rv||{})[b.behind];landed=x!=null&&m.p!=null&&m.p>x}
  else{const at=b.vs?(m.rv||{})[b.vs]:m.p;landed=at!=null&&at>=b.lo&&at<=b.hi}
  if(!landed)return "outside";
  const slow=m.last&&m.avg&&m.last>m.avg*(1+R.lap),dropped=(m.lost||0)>R.places&&!m.inc;
  return slow||dropped?"obvious":"ok";
}
// Judging the open band: the money, the consequences, then the band's own fx for that verdict.
function bandJudge(verdict){
  const b=S.band;if(!b||b.verdict)return;b.verdict=verdict;const R=RK("band");
  asEvent("band:"+b.leg+":"+b.dn,()=>bandMoney(b,verdict,R));
  fxDo(null,b[{ok:"ok",obvious:"review",outside:"out",dx:"cross"}[verdict]]);
}
function bandMoney(b,verdict,R){
  if(verdict==="ok"||verdict==="obvious"){S.dirty+=b.fee;log("Boyd's envelope: "+$$(b.fee)+".");conduct("throw")}
  if(verdict==="obvious"){pay(R.fine,"stewards' fine");FX.spm(R.spm);caseAdd(RK("case").review);crime(RK("heat").review);S.qhold=1;
    conduct("throwreview");sponsorBreach("review",K6().evNow)}
  if(verdict==="outside"){FX.debt({boyd:Math.round(b.fee*R.miss)});log("Outside the band. Boyd wants "+$$(b.fee*R.miss)+".")}
  // The double-cross doubles that win's followers: added now if the weekend is booked, else when it is.
  if(verdict==="dx"){const g=K6().wkFol&&K6().wkFol[b.leg];if(g!=null)FX.fol(g);else K6().dx=b.leg;flagSet("tr_boyd_cross");log("You won when you were paid to lose. Boyd will answer, off the water.")}
}
HOOK.bandJudge=v=>bandJudge(v);HOOK.throwVerdict=(m,b)=>throwVerdict(m,b);

// ---------- washing ----------
// One route per front, at most rules.money.wash.cap per front per leg, each wash a crime secret with the front's owner.
// Yoyi's royalties need his bond 50; Bay 7's invoices add heat and case; every dollar through Vos's fund is evidence when
// he falls (case +5 on R7's arrival), and using it marks mia_vos_clean. Returns the clean money it made, or 0.
function wash(front,n){
  const W=RK("money").wash,f=W[front];if(!f||!isObj(f))return 0;
  const key=front+"|"+S.leg,done=K6().wash[key]||0;
  n=Math.min(Math.round(n||0),S.dirty,W.cap-done);if(n<=0){note("Nothing more goes through "+front+" this leg");return 0}
  if(f.bond&&!(S.pp[f.k]&&S.pp[f.k].b>=f.bond)){note(whoName(f.k)+" won't do it yet");return 0}
  S.dirty-=n;K6().wash[key]=done+n;const net=Math.round(n*(1-f.cut));earn(net,"wash");
  if(f.heat)crime(f.heat);if(f.case)caseAdd(f.case);
  if(front==="vos"){K6().vosW+=n;flagSet("mia_vos_clean")}
  S.sec.push({k:f.k,o:"*",w:Math.max(5,Math.round(n/1000)),kind:"crime",day:S.dn,src:["wash"],c:S.c});
  log($$(n)+" through "+front+": "+$$(net)+" comes out clean.");
  return net;
}
LEG6.push((from,g)=>{const f=RK("money").wash.vos;if(g&&g.id===f.fall&&K6().vosW>0&&!K6().vosFell){K6().vosFell=1;caseAdd(f.caseOnFall)}});

// ---------- debts ----------
// {boyd: n | "favour" | -n | "clear"}, or {vos: n}. "clear" zeroes the dollars and the favours owed to that person
// (open calls §3); Boyd's favours are S.debt.fav, anyone else's S.fav[w].
FX.debt=v=>{for(const [w,n] of Object.entries(v||{})){
  if(n==="clear"){if(w==="boyd"){S.debt.boyd=0;S.debt.fav=0;S.debt.since=null}else{S.debt[w]=0;if(S.fav)delete S.fav[w]}continue}
  if(n==="favour"){if(w==="boyd")S.debt.fav++;else{(S.fav||(S.fav={}))[w]=(S.fav[w]||0)+1}continue}
  if(w==="boyd"){S.debt.boyd=Math.max(0,S.debt.boyd+n);if(S.debt.since==null&&n>0)S.debt.since=S.dn}else S.debt[w]=Math.max(0,(S.debt[w]||0)+n)}};
// Boyd's interest: none until rules.money.debt.from, then 10% a leg. Ronny's silence costs $500 a leg while
// mia_ronny_paid holds; the choice that set it paid the first leg's.
LEG6.push((from,g)=>{
  if(!g||g.kind==="epi")return;
  const D=RK("money").debt;
  if(S.debt.boyd>0&&legIdx(g.id)>=legIdx(D.from)&&legIdx(D.from)>=0){const i=Math.round(S.debt.boyd*D.interest);S.debt.boyd+=i;log("Boyd's interest: "+$$(i)+".")}
  if(flagOn("mia_ronny_paid"))pay(RK("money").ronny,"ronny");
});

// ---------- ruin ----------
// GDD 10's money ending: ruined is the ski sold or Bay 7 lost. Judged once, when the epilogue leg arrives: if everything
// owed is more than clean money and the bag, the ski is sold (rules.money.ruin.sale × the ski's value, to what is owed),
// and if Bay 7's rent or the credit is still unpaid after that, Bay 7 goes. S.skiSold and S.bay7Lost hold the day; the
// ruined condition reads them, so a beat can also set them (sold:"ski" or sold:"bay7").
function ruinJudge(){
  const k=K6();if(k.ruinDone)return;k.ruinDone=S.dn;
  if(bank().net>=0)return;
  const v=Math.round(((RK("start")||{}).ski||38000)*RK("money").ruin.sale);
  S.skiSold=S.dn;earn(v,"the ski, sold");log("The ski is sold for "+$$(v)+".");
  if((S.bay7Due||0)>0||(S.credit||0)>0){S.bay7Lost=S.dn;log("Bay 7 goes.")}
}
LEG6.push((from,g)=>{if(g&&g.kind==="epi")ruinJudge()});
const ruined=()=>!!(S.skiSold||S.bay7Lost);
WHEN.ruined=v=>ruined()===!!v;
FX.sold=v=>{if(v==="ski")S.skiSold=S.skiSold||S.dn;else if(v==="bay7")S.bay7Lost=S.bay7Lost||S.dn};

// ---------- the roof ----------
// $n toward Chela's roof from clean money, or {n, from}: someone else's money, credited without touching yours (Vale's
// vale_fitting).
FX.roof=v=>{
  const o=isObj(v)?v:{n:v},n=Math.round(o.n||o.amt||0);if(n<=0)return;
  if(o.from){S.roof+=n;log(whoName(o.from)+" puts "+$$(n)+" toward the roof.")}
  else{const p=Math.min(S.cash,n);S.cash-=p;S.roof+=p;mled("roof",-p)}
  if(S.roof>=RK("money").roof.cost)flagSet("mia_roof_paid");
};
function roofInfo(){const R=RK("money").roof,due=dnOf(R.due);return {paid:S.roof,cost:R.cost,left:Math.max(0,R.cost-S.roof),due,days:due-S.dn,
  shown:legIdx(R.quote)>=0&&S.li>=legIdx(R.quote)}}

// ---------- claims ----------
// A contingency claim is {id, t, amt, leg, open}. claim:{...} adds one; claim:true files every open claim.
function claimFile(c){if(!c||!c.open)return;c.open=0;c.filed=S.dn;earn(c.amt||0,"claim");log("Claim filed: "+(c.t||c.id)+", "+$$(c.amt||0)+".")}
FX.claim=v=>{if(v===true){for(const c of S.claims)claimFile(c);return}S.claims.push(Object.assign({open:1,leg:S.leg,dn:S.dn},isObj(v)?v:{id:String(v)}))};

// ---------- Bank ----------
// Every balance, what is owed and to whom, the roof, Rory's share and the sponsors' money. net is clean plus the bag less
// everything owed in dollars.
function bank(){
  const owed=(S.credit||0)+(S.bay7Due||0)+(S.debt.boyd||0)+(S.debt.vos||0);
  return {clean:S.cash,dirty:S.dirty,credit:S.credit||0,bay7Due:S.bay7Due||0,boyd:S.debt.boyd||0,fav:S.debt.fav||0,vos:S.debt.vos||0,owed,
    net:S.cash+S.dirty-owed,roof:roofInfo(),rory:K6().rory,claims:S.claims.filter(c=>c.open).reduce((a,c)=>a+(c.amt||0),0),
    spon:Object.keys(S.spon||{}).filter(k=>S.spon[k]),streams:K6().streams.reduce((a,x)=>a+(x.paid||0),0)};
}
// The phone's Bank app (phone.js), replaced by assignment: the same rows, the debts, the roof, and a File button per claim.
appBank=function(){
  const b=bank(),h=[li("Clean",esc($$(b.clean)))];
  if(b.dirty)h.push(li("The bag",esc($$(b.dirty))));
  if(b.credit)h.push(li("On credit",esc($$(b.credit))));
  if(b.bay7Due)h.push(li("Bay 7 rent owed",esc($$(b.bay7Due))));
  if(b.boyd){
    const payAmt=Math.min(1000,b.boyd,b.clean);
    h.push(payAmt>0
      ?`<div class="pl-r"><span>Owed to Boyd · ${esc($$(b.boyd))}</span><button type="button" class="mini" data-x="${xa(()=>{pay(payAmt,"boyd");FX.debt({boyd:-payAmt});render()})}">Pay ${esc($$(payAmt))}</button></div>`
      :li("Owed to Boyd",esc($$(b.boyd))));
  }
  if(b.fav)h.push(li("Favours owed to Boyd",String(b.fav)));
  if(b.vos)h.push(li("Owed to VOS",esc($$(b.vos))));
  if(b.roof.shown){
    const roofAmt=Math.min(1000,b.roof.left,b.clean);
    h.push(b.roof.left>0&&roofAmt>0
      ?`<div class="pl-r"><span>The roof · ${esc($$(b.roof.paid)+" / "+$$(b.roof.cost))}</span><button type="button" class="mini hot" data-x="${xa(()=>{FX.roof(roofAmt);render()})}">Put ${esc($$(roofAmt))}</button></div>`
      :li("The roof",esc($$(b.roof.paid)+" of "+$$(b.roof.cost))));
  }
  if(b.rory)h.push(li("Rory's share this season",esc($$(b.rory))));
  for(const k of b.spon)h.push(li(esc((SPN[k]||k).toString()),"Sponsor"));
  for(const c of S.claims)if(c.open)h.push(`<div class="pl-r"><span>${esc(c.t||"A claim")}</span><button type="button" class="mini hot" data-x="${xa(()=>{claimFile(c)})}">File ${esc($$(c.amt||0))}</button></div>`);
  for(const l of K6().led.slice(0,8))h.push(li(esc(DOW[dow(l.d)]+" · "+l.w),esc((l.n>0?"+":"")+$$(l.n))));
  return h.join("");
};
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
// ---------- fame ----------
// Joined into tour.js at //@fame (docs/tour/tech.md 2.9, 4.8; GDD 5.5). Followers and their thresholds, clips and
// posting them (with the viral roll), the weekend's booking (followers, sponsor mood, the book, claims, Nour's airtime and
// three headlines), the press from tr/press.json and the town's own lines, Wake Line's episodes and the Morning Tide.
//
// The one rule the press and the radio keep: a line about crime conduct (a crime-tagged pool, a radio row keyed on heat,
// the bars or the description) never prints {me} or {mylast}, only {mynum} and {desc} (GDD 1.5). The checker refuses such
// lines (CRIMEME); this file drops any that get through, so the player's name can never reach one.

// ---------- followers ----------
function folAdd(v){
  const a=S.fol;S.fol=Math.max(0,Math.round(S.fol+v));
  for(const [t,n] of Object.entries(RK("fame").tiers))if(a<n&&S.fol>=n&&!K6().tiers[t]){K6().tiers[t]=S.dn;flagSet("tr_fol_"+t);tierReached(t)}
}
FX.fol=v=>folAdd(v);
// 10k Lumen, 50k Fathom (sponsor.js offers them), 150k you are known and Lux follows you if she has not yet.
function tierReached(t){
  if(t==="lumen"||t==="fathom")sponsorOffer(t);
  if(t==="known"){log("People know your face now.");if(BEAT.lux_follow&&!seenB(BEAT.lux_follow))pq("beat:lux_follow")}
}

// ---------- clips ----------
// clip: [q, caption, heat?, who?]. q is 1–5; heat, when given, means the clip shows your hull; who is in shot.
// A clip made while an event is being booked (a run's chase) carries its key, so posting it is that event for clause 14.
FX.clip=v=>{v=arr(v);S.clip={q:cl(+v[0]||1,1,5),cap:v[1]||"A clip",t:v[1]||"A clip",heat:v[2]||0,who:v[3]||null,dn:S.dn,ev:K6().evNow||null};
  S.clips.unshift(S.clip);S.clips.length=Math.min(S.clips.length,30)};
// Posting the held clip: followers by its quality (or its own gain), ×10 if it goes viral (5% × quality, +10% in a week
// you won). A clip that shows the hull adds heat and is a clause-14 breach at 2+ bars; whoever is in shot becomes a leak
// source for three days (love.js reads S.clips) and Vale's contract hears about it (love.js valePost).
function post(){
  const c=S.clip;if(!c)return 0;
  valePost(c.who);
  const F=RK("fame"),won=resNow().band==="win",viral=r()<F.viral.per*c.q+(won?F.viral.won:0);
  let gain=c.g||F.clip*c.q;if(viral){gain*=F.viral.x;c.viral=1;log("The clip goes viral.");sponsorEvent("viral")}
  folAdd(gain);c.v=Math.round(gain).toLocaleString("en-US")+" followers";c.posted=S.dn;S.clip=null;
  if(c.heat)asEvent(c.ev||"clip:"+S.dn,()=>{crime(c.heat);descWrite("the feed");conduct("desc");if(c.chase)sponsorBreach("chase")});
  return gain;
}
FX.post=()=>{post()};

// ---------- the press ----------
// The pools: tr/press.json by source (site, town, tide) × band or conduct tag, with the town's own press lines added to
// its town pool.
const CRIME=()=>arr(T&&T.crimeTags).length?T.crimeTags:["throw","throwreview","run","desc","heat","case","raid","pinched"];
const meRe=/\{(me|mylast)\}/;
function pressPool(src,tag){
  let pool=arr(((PK.tr&&PK.tr.press)||{})[src]&&PK.tr.press[src][tag]);
  if(src==="town")pool=pool.concat(arr((CITY0.press||{})[tag]));
  return CRIME().includes(tag)?pool.filter(x=>!meRe.test(x)):pool;
}
// One headline: tokens filled, recorded in S.press, a clause-14 breach when it is about crime at 2+ bars. The breach is
// the event the tag came from (K6().cev), else one per tag a leg, so three papers on one event are one breach.
function headline(src,tag){
  const pool=pressPool(src,tag);if(!pool.length)return null;
  const crimeT=CRIME().includes(tag),x=HOOK.tok(pick(pool));
  const h={x,src,tag,leg:S.leg,dn:S.dn,crime:crimeT?1:0};S.press.unshift(h);S.press.length=Math.min(S.press.length,40);
  if(crimeT)sponsorBreach("headline",((K6().cev||{})[S.leg]||{})[tag]||"press:"+S.leg+":"+tag);
  return h;
}
// Three a weekend, one per source: each takes the first conduct tag (crime first) its pool has and no other source used,
// else the weekend's band.
function pressWeekend(res){
  const tags=[...arr(K6().cond[S.leg]).filter(t=>CRIME().includes(t))];
  if(res.calledout)tags.push("calledout");if(res.crash)tags.push("crash");if(res.luckk||res.podk)tags.push("kiss");
  const used=new Set(),out=[];
  for(const src of ["site","town","tide"]){
    const tag=tags.find(t=>!used.has(t)&&pressPool(src,t).length);if(tag)used.add(tag);
    const h=headline(src,tag||res.band||"pts")||headline(src,res.band||"pts");if(h)out.push(h)}
  return out;
}
HOOK.press=res=>pressWeekend(res||resNow());
// press: a conduct tag or band (one headline from the first source that has it), or a line as written. A tag or band no
// pool has falls back to this weekend's band pool.
const PTAGS=["calledout","kiss","crash","win","pod","pts","back","dnf"];
FX.press=v=>{for(const src of ["site","town","tide"])if(pressPool(src,v).length)return void headline(src,v);
  if(CRIME().includes(v)||PTAGS.includes(v)){const b=resNow().band||"pts";for(const src of ["site","town","tide"])if(pressPool(src,b).length)return void headline(src,b)}
  S.press.unshift({x:HOOK.tok(String(v)),id:v,leg:S.leg,dn:S.dn})};

// ---------- the weekend ----------
// Booked once, the first slot after this leg's weekend is done (race.js fills S.res): the purse if race.js left it, the
// book, followers (res.mpass: passes on marked rivals, rules.fame.pass each; a crash clip), sponsor mood, the sponsors' money and claims, Nour's airtime, and the three headlines.
slotHook(5.3,"weekend",()=>{const x=S.res[S.leg];if(x&&x.done&&!K6().wk[S.leg]){K6().wk[S.leg]=S.dn;weekend6(x)}});
function weekend6(res){
  const F=RK("fame"),M=RK("spm"),b=res.band||"pts";
  if(res.purse&&!res.paid){purse(res.purse,"purse");res.paid=1}
  if(!res.dns&&!res.skipped&&!res.forfeit&&b!=="dnf"&&(typeof heatBars==="function"?heatBars():0)<2){
    const stip=S.fol>=50000?2000:S.fol>=10000?1200:S.fol>=5000?600:0;
    if(stip){earn(stip,"appearance fee");log("Promoter appearance fee: "+$$(stip)+".")}
  }
  if(res.p)betJudge(res.p);
  const base=F[b]||0,k=K6();
  folAdd(base+(res.holeshot||res.hs1?F.holeshot:0)+(res.podk?F.kiss:0)+(res.mpass||0)*F.pass);
  // The double-cross doubles that win's followers (money.js bandMoney leaves k.dx when it is judged first).
  (k.wkFol||(k.wkFol={}))[S.leg]=base;if(k.dx===S.leg){k.dx=null;folAdd(base)}
  // A crash makes a clip worth rules.fame.crash when posted (GDD 5.5), unless one is already held.
  if(res.crash&&!S.clip){FX.clip([3,"A crash, from the grandstand"]);S.clip.g=F.crash}
  FX.spm(Array.isArray(M[b])?M[b][res.p&&res.p<=5?1:0]:M[b]||0);
  sponsorWeekend(res);
  // Nour's airtime (GDD 5.5): bond 40+ and not benched, followers +500; bond 60+, sponsor mood +2; done with you, −1.
  const n=S.pp.nour,A=F.airtime;
  const nBench=res.nourBenched!=null?!!res.nourBenched:flagOn("nour_benched");
  if(n&&P.nour&&!nBench){if(n.t<20)FX.spm(A.cold);else{if(n.b>=40)folAdd(A.b40);if(n.b>=60)FX.spm(A.b60)}}
  pressWeekend(res);
}

// ---------- Wake Line ----------
// tr/wakeline.json's episodes play with the post beats of their leg (EPI's finale on arriving there), each once.
const wakeOf=id=>arr(PK.tr&&PK.tr.wakeline).find(e=>e.id===id);
{const post0=EV.post;EV.post=a=>{post0(a);wakeQ()}}
function wakeQ(){for(const e of arr(PK.tr&&PK.tr.wakeline))if(e.leg===S.leg&&S.bt[e.id]==null&&whenOk(e.k||null,e.when))pq("wake:"+e.id)}
slotHook(5.4,"wake",()=>{const g=leg();if(g&&g.kind==="epi")wakeQ();if(arr(PK.mia&&PK.mia.radio).some(x=>x.lines0==null))radioDay()});
EV.wake=id=>{const e=wakeOf(id);if(e&&S.bt[id]==null)playBeat(Object.assign({},e,{k:P[e.k]?e.k:null}),{free:1})};

// ---------- the Morning Tide ----------
// mia/radio.json rows are {when, lines:[...]} (or {line}). Each morning every row gets today's line, tokens filled, so
// anything reading row.line (the recap, the phone's Radio) hears one. A row keyed on heat, the bars or the description is
// about crime: a line with {me} or {mylast} in it is never chosen there.
const radioCrime=x=>!!x.when&&["heat","heatx","bars","barsx","desc","case"].some(k=>k in x.when);
function radioDay(){
  for(const x of arr(PK.mia&&PK.mia.radio)){
    if(x.lines0==null)x.lines0=arr(x.lines).length?arr(x.lines):arr(x.line);
    const pool=x.lines0.filter(l=>!(radioCrime(x)&&meRe.test(l)));
    x.line=pool.length?HOOK.tok(pick(pool)):"";
  }
}
dayHook(12.5,"radio",radioDay);
// Today's Morning Tide: the lines of the rows whose when holds (in Miami).
const radioNow=()=>S.c==="mia"?arr(PK.mia&&PK.mia.radio).filter(x=>x.line&&whenOk(null,x.when)).map(x=>x.line):[];
// ---------- music ----------
// Joined into tour.js at //@music (docs/tour/tech.md 4.8; GDD 5.6). The studio (a session is the tap game; its score and
// Flow make a track of quality 1–5, one level better about someone you are drawn to), releases (from 10k followers;
// streams pay $100 × q² a week, falling to nothing over four weeks; a hit is q4+ and a viral roll), shows (the tap game
// on a stage, paid by grade and music rep), Slack Tide Records' call, and its two tracks due by the home round.
//
// Shows are data: a town's city.json "shows" (Miami's too), and the tour's own (the opening slot, label shows) in
// tour.json rules.music.shows, each {label, at, pay:[lo,hi], window?, wmod?:[{when, ms}], great?, ok?, miss?}. fx
// show:"<id>" plays one; the grade's fx (great, ok or miss) applies after.

// ---------- shows ----------
const SHOWS=()=>Object.assign({},RK("music").shows,CITY0.shows||{});
// The pay: within [lo, hi], by the grade (great all of the grade's share, ok half, a miss none) and music rep.
function showPay(s,grade){
  const pr=arr(s.pay).length?s.pay:RK("music").show,lo=pr[0]||0,hi=pr[1]!=null?pr[1]:lo,g={great:1,ok:.5,miss:0}[grade]||0;
  return Math.round((lo+(hi-lo)*(.6*g+.4*Math.min(1,S.mus.rep/100)))/50)*50;
}
function playShow(id,done){
  const s=SHOWS()[id];
  if(!s){S.mus.shows.push(id);note("A show, "+id);return done&&done(null)}
  S.en=cl(S.en-RK("energy").show);
  tapPlay({title:s.label||"The show",at:s.at,window:s.window,wmod:s.wmod,sub:s.sub||"The crowd is yours if you keep the beat."},(p,played)=>{
    const grade=tapGrade(p),cash=showPay(s,grade);
    S.mus.shows.push(id);if(cash)earn(cash,"show");FX.mrep({great:5,ok:2,miss:-2}[grade]);xp("flow",played?6:3);
    // A show ends after 1 a.m.: on the night before a moto it costs edge for that moto.
    if(slotId(S.sl)==="n"&&daysToLine()===1)S.edge.push({src:"show",leg:S.leg,turn:-0.005,launch:-0.005});
    K6().show={id,grade,cash,p,win:tapWin(s),played};
    log((s.label||"The show")+": "+(grade==="great"?"you owned the room":grade==="ok"?"a good night":"a rough night")+(cash?", "+$$(cash):"")+".");
    fxDo(null,s[grade]);if(done)done(grade);
  });
}
FX.show=v=>playShow(v);
FX.mrep=v=>{S.mus.rep=cl(S.mus.rep+v)};

// ---------- the studio ----------
// track: {subject, q?}. With q the track is recorded as given; without, a session plays (the tap game), paid $250 unless
// Yoyi's bond is 60+.
FX.track=v=>{
  v=isObj(v)?v:{subject:v};
  if(v.q!=null)return void recordTrack(v.subject,v.q);
  if(!(S.pp.yoyi&&S.pp.yoyi.b>=RK("music").yoyiFree))pay(RK("costs").studio,"studio");
  tapPlay({title:"The studio",sub:"Lay it down on the beat."},p=>{
    let q=1+Math.round(p*4);if(lvl("flow")>=3)q++;recordTrack(v.subject,q);xp("flow",5)});
};
// A track. About a person (spark 50+ with them adds a level): spark +10 if their danger stance is proud or thrill, else
// bond +5; everyone else with a claim on you hears it, jealousy +15.
function recordTrack(subject,q){
  const M=RK("music"),who=P[subject]?subject:null;
  if(who&&S.pp[who]&&S.pp[who].sp>=50)q++;
  q=cl(Math.round(q),1,5);
  const t={subject:subject||"the water",q,dn:S.dn,rel:null};S.mus.tracks.push(t);
  if(who){fxDo(who,["proud","thrill"].includes(P[who].dz)?{sp:M.song.sp}:{b:M.song.b});for(const o of claimsK())if(o!==who)fxDo(o,{jl:M.song.jl})}
  log("A new track"+(who?" about "+P[who].n:"")+": quality "+q+".");
  return t;
}
// Releasing a track (needs rules.music.release followers): it starts streaming; q4+ with a viral roll is a hit.
function release(i){
  const t=S.mus.tracks[i],M=RK("music");if(!t||t.rel!=null)return false;
  if(S.fol<M.release){note("A release needs "+M.release.toLocaleString("en-US")+" followers");return false}
  t.rel=S.dn;K6().streams.push({i,q:t.q,w:0,paid:0});
  if(t.q>=M.hit.q&&r()<RK("fame").viral.per*t.q){t.hit=1;folAdd(M.hit.fol);FX.mrep(M.hit.mrep);earn(M.hit.cash,"hit");flagSet("tr_hit");log("The track is a hit.")}
  return true;
}
// A week of streams: $100 × q² falling by a quarter each week; while the label is recouping, it keeps them.
function streamWeek(){
  const M=RK("music");let n=0;
  for(const x of K6().streams){if(x.w>=M.decay)continue;const v=Math.round(M.stream*x.q*x.q*(1-x.w/M.decay));x.w++;
    if(flagOn("tr_label_recoup"))continue;x.paid+=v;n+=v}
  if(n)earn(n,"streams");return n;
}
dayHook(8,"streams",()=>{if(dow()===1)streamWeek()});
GAP_HOOKS.push(days=>{for(let i=0;i<Math.floor(days/7);i++)streamWeek()});

// ---------- the label ----------
// Slack Tide calls once Lux follows you (lux_follow played, or its flag) and music rep is 50+: a $20,000 advance and two
// tracks due by the home round. Missed, the label recoups from the streams and Yoyi loses the credit.
const luxFollows=()=>S.bt.lux_follow!=null||flagOn("lux_follow");
slotHook(5.6,"label",()=>{const L=RK("music").label;if(luxFollows()&&S.mus.rep>=L.mrep&&!S.mus.label&&!K6().wd.label){K6().wd.label=S.dn;pq("label")}});
EV.label=()=>{const L=RK("music").label;
  cut("Slack Tide Records",[{kind:"phone",who:[],cap:"A label wants you: "+$$(L.advance)+" up front, "+L.tracks+" tracks by the home round."}],
    [["Sign",()=>{S.mus.label="slack";K6().labelAt=S.mus.tracks.length;earn(L.advance,"advance");flagSet("tr_label")}],["Not yet",0]],{src:"label"})};
LEG6.push((from,g)=>{const L=RK("music").label;
  if(g&&g.id===L.due&&S.mus.label&&S.mus.tracks.length-(K6().labelAt||0)<L.tracks&&!flagOn("tr_label_recoup")){
    flagSet("tr_label_recoup");flagSet("mia_yoyi_nocredit");log("The tracks are late. The label keeps the streams until it is paid back.")}});
// ---------- sponsors ----------
// Joined into tour.js at //@sponsor (docs/tour/tech.md 2.2, 4.8; GDD 5.7). Four sponsors and one sponsor mood (0–100):
// Halyard Marine (a parts credit, contingency money for podiums and wins), VOS Capital ($15,000 signing, $2,500 a round, the
// chrome wrap, clause 14), Lumen Eyewear (shoots, from 10k followers) and Fathom Energy ($2,000 a round and clip money,
// from 50k or a win; an arrest ends it). Northwake's team deal replaces Halyard. Payments come with each weekend's booking
// (fame.js weekend6); the review in the May home leg drops the weakest deal at 30 or under, or adds 25% to every deal at
// 70 or more; contingency claims are filed by Rory at his trust 60+, or by you on the night.
//
// VOS clause 14 (rules.sponsors.vos.c14): a crime-tagged headline, a posted chase clip that shows the hull, an arrest or
// a reviewed throw while you are at 2+ bars is a breach. Clause 14 counts events, not headlines: everything one event does
// (a run seen, an arrest, a reviewed throw, a chase clip posted, the papers about any of them) carries the event's key
// (money.js asEvent, conduct), and a key already counted is never a second breach. The first breach withholds that round's
// $2,500 (taken back from clean money if the round has already been paid, the shortfall on credit) and costs sponsor
// mood −10; the second ends the deal and claws back the $15,000 signing from clean money, the shortfall becoming
// debt.vos. From R6, when VOS's payments bounce, it is moot. While VOS sponsors you the chrome wrap is your livery on the
// water and your hull description (HOOK.livery, law.js livNow, tokens.js descText).

const SPN={vos:"VOS Capital",halyard:"Halyard Marine",lumen:"Lumen Eyewear",fathom:"Fathom Energy",northwake:"Northwake"};
const SP=k=>RK("sponsors")[k]||{};
FX.spm=v=>{S.spm=cl(S.spm+v)};
// Signing. VOS pays its signing once a season; Halyard opens its parts credit; Northwake takes Halyard's place.
function sign(k){
  if(!k||S.spon[k])return;
  S.spon[k]={dn:S.dn,leg:S.leg,paid:0};
  if(k==="vos"&&!K6().vosSigned){K6().vosSigned=1;earnSp("vos",SP("vos").sign)}
  if(k==="halyard"&&K6().hcredit==null)K6().hcredit=SP("halyard").credit;
  if(k==="northwake"){drop("halyard");flagSet("tr_northwake")}
  log("Signed with "+(SPN[k]||k)+".");
}
function drop(k,why){if(!S.spon[k])return;delete S.spon[k];log((SPN[k]||k)+" drops you"+(why?": "+why:"")+".")}
FX.spon=v=>sign(v);FX.unspon=v=>drop(v);
// Sponsor money, with the review's boost, booked to the sponsor.
function earnSp(k,n){n=Math.round(n*(K6().boost||1));if(n<=0)return 0;earn(n,SPN[k]||k);if(S.spon[k])S.spon[k].paid+=n;return n}
const vosMoot=()=>{const i=legIdx(SP("vos").moot);return i>=0&&S.li>=i};
HOOK.livery=()=>S.spon&&S.spon.vos?Object.assign({},SP("vos").wrap):null;

// ---------- clause 14 ----------
// why: "headline", "chase", "arrest" or "review"; ev: the event's key (the one being booked, if none is given). One breach
// per event, only at 2+ bars, never once moot.
function sponsorBreach(why,ev){
  const v=SP("vos"),c=v.c14||{},k=K6();ev=ev||k.evNow||why+":"+S.leg+":"+S.dn;
  if(!S.spon.vos||vosMoot()||lightBars()<(c.bars||2))return false;
  const seen=k.c14ev||(k.c14ev={});if(seen[ev])return false;seen[ev]=1;
  S.c14=(S.c14||0)+1;
  if(S.c14===1){FX.spm((c.first||{}).spm??-10);
    const paid=(k.vosPaid||{})[S.leg];
    if(paid){k.vosPaid[S.leg]=0;pay(paid,"VOS clause 14");if(S.spon.vos)S.spon.vos.paid-=paid;log("VOS invokes clause fourteen ("+why+") and takes back this round's "+$$(paid)+".")}
    else{k.withhold=1;log("VOS invokes clause fourteen ("+why+"). This round's money is withheld.")}}
  else{const claw=(c.second||{}).claw??v.sign,take=Math.min(S.cash,claw);S.cash-=take;S.debt.vos=(S.debt.vos||0)+(claw-take);
    delete S.spon.vos;flagSet("tr_vos_out");log("VOS ends the deal under clause fourteen and claws back "+$$(claw)+(claw>take?"; you owe them "+$$(claw-take):"")+".")}
  return true;
}
// Other events sponsors hear about: an arrest (clause 14; Fathom walks), a viral clip (Fathom pays).
function sponsorEvent(e){
  if(e==="arrest"){sponsorBreach("arrest",K6().evNow);drop("fathom","an arrest")}
  if(e==="viral"&&S.spon.fathom){earnSp("fathom",SP("fathom").viral);K6().viral=rnd()}
}

// ---------- offers ----------
// Lumen at 10k followers, Fathom at 50k or a win: a card with the choice.
function sponsorOffer(k){if(!S.spon[k]&&!K6().wd["offer_"+k]){K6().wd["offer_"+k]=S.dn;pq("offer:"+k)}}
EV.offer=k=>{if(S.spon[k])return;
  cut(SPN[k]||k,[{kind:"phone",who:[],cap:(SPN[k]||k)+" wants you on their list."}],[["Sign",()=>sign(k)],["Not now",0]],{src:"offer:"+k})};

// ---------- the weekend's money ----------
function sponsorWeekend(res){
  const b=res.band,podium=b==="win"||b==="pod";
  if(S.spon.vos&&!vosMoot()){if(K6().withhold){K6().withhold=0;log("VOS withholds the round's payment.")}
    else{const n=earnSp("vos",SP("vos").round),k=K6();(k.vosPaid||(k.vosPaid={}))[S.leg]=n}}
  if(S.spon.fathom)earnSp("fathom",SP("fathom").round);
  if(S.spon.northwake)earnSp("northwake",SP("northwake").round);
  if(b==="win"&&!S.spon.fathom&&SP("fathom").orWin)sponsorOffer("fathom");
  // Contingency claims: Halyard's podium and win money, Fathom's holeshot and pole.
  const cl0=S.claims.length,H=SP("halyard"),Fa=SP("fathom");
  if(S.spon.halyard&&podium)FX.claim({id:"halyard_"+S.leg,t:"Halyard contingency",amt:b==="win"?H.win:H.pod});
  if(S.spon.fathom&&(res.holeshot||res.hs1))FX.claim({id:"fathom_hs_"+S.leg,t:"Fathom holeshot bonus",amt:Fa.holeshot});
  if(S.spon.fathom&&res.qual===1)FX.claim({id:"fathom_pole_"+S.leg,t:"Fathom pole bonus",amt:Fa.pole});
  if(S.claims.length>cl0){if(S.pp.rory&&S.pp.rory.t>=60){for(const c of S.claims)claimFile(c);log("Rory files the claims himself.")}else pq("claims")}
  // Fathom wants one viral-quality clip every two rounds.
  if(S.spon.fathom&&rnd()-(K6().viral||S.spon.fathom.r0||(S.spon.fathom.r0=rnd()))>=2){FX.spm(-5);K6().viral=rnd()}
  // Northwake: top 5 in the standings after Daytona; top 3 by Toba earns next season's lead-ride offer.
  const N=SP("northwake");
  if(S.leg===N.after&&tab().pos&&tab().pos<=N.top)flagSet("tr_northwake_offer");
  if(N.lead&&S.leg===N.lead.by&&tab().pos&&tab().pos<=N.lead.pos)flagSet("tr_northwake_lead");
}
// The Sunday-night choice: file them now (it takes the slot) or leave them for later in Bank.
EV.claims=()=>{const open=S.claims.filter(c=>c.open);if(!open.length)return;
  cut("Contingency claims",[{kind:"card",cap:open.map(c=>(c.t||c.id)+": "+$$(c.amt||0)).join(" · ")}],
    [["File them tonight",()=>{for(const c of open)claimFile(c);ADV.n+=1}],["Later",0]],{src:"claims"})};

// ---------- the review ----------
// The May home leg's review (rules.spm.review), and the review each sponsor runs at 4 bars: at 30 or under the weakest
// deal drops you; at 70 or more (the May review only) every deal pays 25% more.
function sponsorReview(why){
  const R=RK("spm").review;
  if(S.spm<=R.drop){const k=["lumen","halyard","fathom","vos","northwake"].find(x=>S.spon[x]);if(k)drop(k,"the review")}
  else if(why==="may"&&S.spm>=R.boost){K6().boost=R.x;log("The sponsors' review goes well: every deal pays more.")}
}
slotHook(5.5,"sponsors",()=>{
  const R=RK("spm").review;
  if(S.leg===R.leg&&wdNow()===R.wd&&!K6().wd.review){K6().wd.review=S.dn;sponsorReview("may")}
  // Marisa's offer to Rory comes to every player at Győr, Wednesday evening (GDD 5.7).
  if(S.leg==="R6"&&wdNow()===3&&slotId(S.sl)==="e")flagOn("tr_marisa_rory")||flagSet("tr_marisa_rory");
});
// ---------- the tap game ----------
// Joined into tour.js at //@tap (docs/tour/tech.md 1.3; GDD 5.6), lifted from the city's tapGame (src/city/world.js). A
// ring closes on a pad once a beat; tap as it lands. It plays inside a cutscene panel (the cutscene player draws the
// sheet, this file lays the stage over the picture), and the panel's one choice is the skip button, which rolls the
// result instead: bots, tests and anyone who would rather not play take it.
//
// The window: a tap within the half-width of the beat is perfect, within that plus rules.music.good is good. The
// half-width starts at rules.music.window (105 ms) or the show's own window, gains rules.skills.flow (10 ms) per Flow
// level, narrows by rules.music.narrow when your mood is under 25, and takes each wmod entry whose when holds; it never
// goes under rules.music.min. The score is 0–1 (perfect 1, good 0.6); the grade is great at 0.8, ok at 0.5, else a miss.

let TAPN=0;
function tapWin(o={}){
  const M=RK("music");let w=o.window!=null?+o.window:M.window;
  w+=lvl("flow")*RK("skills").flow;
  if(S.mood<RK("mood").low)w-=M.narrow;
  for(const m of arr(o.wmod))if(m&&whenOk(null,m.when))w+=+m.ms||0;
  return Math.max(M.min,w);
}
const tapGrade=p=>p>=.8?"great":p>=.5?"ok":"miss";
// The roll when the game is skipped: it leans on Flow and on the window, as playing would.
const tapRoll=o=>cl(.2+.1*lvl("flow")+(tapWin(o)-RK("music").window)/250+r()*.45,0,1);
// o: {title, at, sub, window, wmod, n, bpm, skip}. done(score, played).
function tapPlay(o,done){
  const id="tap"+(++TAPN);let fin=0,stop=()=>{};
  const end=(p,played)=>{if(fin)return;fin=1;stop();done(p,!!played)};
  cut(o.title||"On the beat",[{kind:"card",bg:o.at||S.at,cap:o.sub||"Tap as each ring lands on the pad.",tapg:id}],
    [[o.skip||"Skip: let it ride",()=>end(tapRoll(o),false)]],{src:"tap:"+id});
  // The stage goes on once the sheet shows this panel (at once, or when a dialog before it closes).
  const attach=()=>{if(fin)return;const m=$("sheet");
    if(!m||m.hidden||!SH||!SH.o||SH.o.tapg!==id)return void setTimeout(attach,200);
    stop=tapStage(m.querySelector(".cpic")||m,o,p=>{HOOK.shut();did1(()=>{S.cut=null;end(p,true);if(!open()&&MQ.length&&!S.over)draw(...MQ.shift())})})};
  attach();
}
// The stage itself: four beats to count in, then n beats to tap. Returns a function that stops it.
function tapStage(box,o,fin){
  const n=o.n||16,iv=60000/(o.bpm||104),lead=4,hit=new Array(lead+n).fill(null),win=tapWin(o),good=win+RK("music").good;
  const st=document.createElement("div");
  st.setAttribute("style","position:absolute;inset:0;display:grid;place-items:center;touch-action:none;z-index:3");
  st.innerHTML=`<div style="position:absolute;width:96px;height:96px;border-radius:50%;border:3px solid var(--accent)" data-r></div>`+
    `<div style="width:96px;height:96px;border-radius:50%;background:#ffffff22;display:grid;place-items:center;font:400 22px Bungee,sans-serif" data-p><b data-c></b></div>`+
    `<p style="position:absolute;bottom:12%;margin:0;font-weight:700" data-s></p><i style="position:absolute;left:0;bottom:0;height:4px;background:var(--accent);width:0" data-b></i>`;
  box.style.position=box.style.position||"relative";box.appendChild(st);
  const q=s=>st.querySelector("["+s+"]"),ring=q("data-r"),cnt=q("data-c"),say=q("data-s"),bar=q("data-b");
  let start=performance.now()+500,last=start-500,beat=-1,raf=0,over=0,combo=0;
  const stop=()=>{over=1;cancelAnimationFrame(raf);st.remove()};
  st.addEventListener("pointerdown",e=>{
    e.preventDefault();if(over)return;
    const t=performance.now(),j=Math.round((t-start)/iv);
    if(j<lead||j>=lead+n||hit[j]!=null)return;
    const err=Math.abs(t-(start+j*iv));hit[j]=err<=win?1:err<=good?.6:0;combo=hit[j]?combo+1:0;
    say.textContent=hit[j]===1?"Perfect":hit[j]?"Good":"Off the beat";
  });
  const frame=t=>{
    if(over)return;
    if(t-last>400)start+=t-last;last=t;   // the page was in the background: the beat waits
    const x=(t-start)/iv,b=Math.floor(x);
    if(b>beat&&b>=0&&b<lead+n){beat=b;cnt.textContent=b<lead-1?String(lead-1-b):b===lead-1?"GO":combo>1?combo:""}
    for(let j=lead;j<Math.min(lead+n,b+1);j++)if(hit[j]==null&&t>start+j*iv+good){hit[j]=0;combo=0;say.textContent="Missed"}
    const f=x<0?1:1-(x-Math.floor(x));
    ring.style.transform="scale("+(1+1.5*f).toFixed(3)+")";ring.style.opacity=(x>=lead+n-1?0:.35+.65*(1-f)).toFixed(2);
    bar.style.width=cl((x-lead+1)/n*100).toFixed(1)+"%";
    if(x>=lead+n-.5){const p=hit.slice(lead).reduce((a,v)=>a+(v||0),0)/n;over=1;say.textContent=p>=.8?"You owned it":p>=.5?"That'll do":"Rough night";
      setTimeout(()=>{st.remove();fin(p)},900);return}
    raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
  return stop;
}

// Test hooks for tests/k6.mjs, only when the page asked for them.
if(window.__tourTest)window.__k6={RK,K6,HSX,pay,settle,earn,purse,spendDirty,seize,expPlace,betOdds,betJudge,throwVerdict,bandJudge,wash,roofInfo,
  claimFile,bank,heatAdd,crime,caseAdd,caseFind,descWrite,descMatch,respray,lawFor,runRow,runStart,runEnd,runRoll,folAdd,post,pressPool,headline,
  pressWeekend,weekend6,radioDay,radioNow,sign,drop,sponsorBreach,sponsorEvent,sponsorWeekend,sponsorReview,SHOWS,playShow,showPay,recordTrack,
  release,streamWeek,tapWin,tapGrade,tapRoll,tapPlay,LEG6,runCards,asEvent,serve,ruinJudge,ruined,offerRows};
// ---------- the cutscene player ----------
// Joined into tour.js at //@cut (docs/tour/tech.md 4.11; GDD 8.1, 8.3). Every interaction plays here as full-screen panels:
// a 3:4 picture above, the words below, the choices on the last panel. It replaces the kernel's stand-ins through HOOK.cut,
// HOOK.draw, HOOK.shut and HOOK.isOpen, and keeps the kernel's queue: a panel is drawn through modal(), so anything asked
// for while a scene is open waits until it is over, and nothing (a call, an event) interrupts it.
//
// The layout is laid out bottom up in tour.css: the Skip and backlog row (44), the choices (up to 3 × 52; on a panel without
// choices the band keeps its height, empty, and a tap anywhere advances), the caption (52, two lines at 17), the name slate
// (32), and the picture takes whatever height is left, full width, at most 587 (the whole 3:4 at 440 wide), cropped to
// cover with the faces in the upper middle. The safe areas come from env(safe-area-inset-*). Nothing scrolls.
//
// A tap advances; holding fast-forwards at three panels a second; Skip jumps to the last panel and writes the scene's
// summary to the backlog (choices are never skipped); there are no timers. S.cut = {src, i} keeps the scene and panel, so
// the first scene played after a reload starts again on the panel it was on. A picture that arrives while its panel is
// open dissolves in (HOOK.picLate, called by photo.js).
//
// Pictures: photo.js (P3) plugs in HOOK.artHas(key), HOOK.artMay(key), HOOK.artImg(key, cls), HOOK.want(panel, i) and
// HOOK.kitOf(person, place, light); until then every panel shows its drawn stand-in from kinds.js.

HOOK.artHas=HOOK.artHas||(()=>false);
HOOK.artMay=HOOK.artMay||(()=>false);
HOOK.artImg=HOOK.artImg||(()=>"");
HOOK.kitOf=HOOK.kitOf||(()=>"");
let SH=null,CUTBOOT=0,SHUT_T=0;
const sheetEl=()=>$("sheet");
HOOK.isOpen=()=>{const m=sheetEl();return !!m&&!m.hidden};
HOOK.shut=()=>{const m=sheetEl();if(m&&!m.hidden){m.hidden=true;SHUT_T=performance.now()}};
HOOK.draw=(t,x,ch,o)=>drawSheet(t,x,ch,o);
HOOK.cut=(t,panels,end,o)=>playCut(t,panels,end,o||{});

// The words of a panel, its variant chosen (tech 2.5 v) and tokens filled, as plain text: {cap, say:[[k, line]]}.
function panelWords(pn,k){
  pn=vary(pn,k);
  return {cap:pn.cap!=null?HOOK.tok(pn.cap,k):"",say:arr(pn.say).map(([w,x])=>[w,HOOK.tok(x,k)])};
}
const sayName=w=>w==="you"?"You":whoName(w);

function playCut(t,panels,end,o){
  panels=arr(panels).filter(Boolean);
  const fin=end&&end.length?end:[["Go on",0]],src=o.src||t;
  if(!panels.length){modal(t,"",fin,o.lock);return}
  // The first scene after a reload resumes on its panel when it is the scene the save was in.
  let start=0;
  if(!CUTBOOT){CUTBOOT=1;const c=S.cut;if(c&&c.src===src&&c.i>0&&c.i<panels.length)start=c.i}
  if(HOOK.want)panels.forEach((p,i)=>HOOK.want(p,i));
  const run=i=>{
    const pn=panels[i],last=i===panels.length-1,k=pn._k||o.k||null;
    S.cut={src,i};
    const w=panelWords(pn,k);
    const ch=last?fin.map(c=>[c[0],()=>{S.cut=null;c[1]&&c[1]()},c[2]]):[];
    const po=Object.assign({},pn,{_w:w,_k:k,_cut:{i,n:panels.length,last,next:()=>run(i+1),
      // a skipped scene leaves one line in the backlog: its summary, or its title (a greeting, a date, a call)
      skip:()=>{blog("(Skipped) "+(o.summary||t));run(panels.length-1)}}});
    modal(t,"",ch,i===start&&o.lock,po);
  };
  run(start);
}

// The picture of a panel, as {key, html, pend, chips}: key names what is shown (so two panels of the same shot keep the
// same picture and its push-in), pend the panel's own photograph while it is still on its way (picLate dissolves it in
// when it comes, even over an establishing shot or a place photo), chips whether the panel's people go over the picture
// as face chips because they are not in it (a place photo or a drawing).
//
// A casting map (pic, alt) is keyed by every two-casting person in the scene's chain, which can include someone seen
// earlier at the same place and not in this panel, so the entry is the one whose every "person:casting" is the casting in
// play now. With no such entry there is no picture: another casting's picture is never shown (S10).
const castHit=m=>String(m).split(",").every(s=>{if(!s)return true;const i=s.indexOf(":");return i>0&&castOfK(s.slice(0,i))===s.slice(i+1)});
function pickKey(v){
  if(typeof v==="string")return v;
  if(!v||typeof v!=="object"||Array.isArray(v))return null;
  let best=null,n=-1;
  for(const m of Object.keys(v))if(castHit(m)){const c=m?m.split(",").length:0;if(c>n){n=c;best=v[m]}}
  return typeof best==="string"?best:null;
}
// A backdrop's place photographs, by light, and the one for a light.
function placePics(x){
  const b=typeof HOOK.bg==="function"?HOOK.bg(x):null,p=b&&b.pic;
  return !p?[]:typeof p==="string"?[p]:Object.values(p).filter(v=>typeof v==="string");
}
function placePic(x,light){
  const b=typeof HOOK.bg==="function"?HOOK.bg(x):null,p=b&&b.pic;
  if(!p)return null;
  if(typeof p==="string")return p;
  return p[light]||(light==="dim"?p.night:null)||p.day||p.flat||null;
}
const DRAWN=new Set(["phone","ring","vc","black","card"]);
const STAGED=new Set(["photo","pov","kiss","morning"]);
function panelPic(pn){
  const kind=pn.kind||"photo",light=lightOf(pn);
  let pend="";
  const tryKey=key=>{if(!key)return "";if(HOOK.artHas(key))return key;if(!pend&&HOOK.artMay(key))pend=key;return ""};
  if(!DRAWN.has(kind)){
    // a photo panel: its own picture for these castings, else their establishing shot, else the place photo with face
    // chips (S10); an insert, the kiss and the morning have their own keys; else the drawn stand-in. The own picture is
    // tried first, so while something else stands in it is the one asked for and kept pending.
    const own=tryKey(pickKey(pn.pic));
    if(own)return {key:own,html:HOOK.artImg(own,"pic"),pend:"",chips:false};
    const sh=tryKey(pickKey(pn.alt))||(kind==="insert"&&pn.insert?tryKey("tr-i-"+pn.insert):"");
    // an establishing shot that is the place itself (the first panel of a chain) has nobody in it, so the panel's people
    // stand in it (HOOK.stage in photo.js), as they do in a panel with no picture at all; chips go over it if they cannot
    const isPl=!!sh&&pn.bg!=="black"&&placePics(pn.bg).includes(sh);
    const st=(!sh||isPl)&&STAGED.has(kind)&&HOOK.stage?HOOK.stage(pn):null;
    if(st)return {key:st.key,html:st.html,on:st.on,pend,chips:false};
    if(sh)return {key:sh,html:HOOK.artImg(sh,"pic"),pend,chips:isPl};
    if(kind==="photo"&&pn.bg&&pn.bg!=="black"){const pl=tryKey(placePic(pn.bg,light));
      if(pl)return {key:pl,html:HOOK.artImg(pl,"pic"),pend,chips:true}}
  }
  // a phone thread is drawn over the sender's kit where they are now, when photo.js has it (tech 4.11)
  const k0=(arr(pn.who).find(w=>w&&P[w[0]])||[])[0];
  const kit=kind==="phone"&&k0&&HOOK.kitOf?HOOK.kitOf(k0,HOOK.where(k0)||S.at,light)||"":"";
  // a video call: them, where they are, in the phone's frame
  if(kind==="vc"&&k0&&HOOK.inShot&&HOOK.inShot(k0)){
    const st=HOOK.stage({kind,bg:HOOK.where(k0)||S.at,light,who:[k0]});
    if(st)return {key:"vc:"+st.key,html:`<div class="vcf"><div class="vcin">${st.html}</div><span class="pip">Camera off</span></div>`,on:st.on,pend:"",chips:false};
  }
  const key="d:"+kind+":"+(pn.bg||"")+":"+light+":"+(pn.insert||"")+(DRAWN.has(kind)||kind==="kiss"?":"+arr(pn.who).map(w=>w&&w[0]).join(","):"")+(kit?":"+kit:"");
  return {key,html:drawPanel(pn,light,kit),pend,chips:(kind==="photo"||kind==="pov")&&pn.bg!=="black"};
}
// The face chips over the picture, and the others in frame on the slate (only when the picture carries no chips).
function chipsHtml(pic,who){
  return pic.chips&&who.length?`<div class="chips n${who.length}">${who.slice(0,3).map(([k2,md])=>`<span>${faceStub(k2,md||"flat",58)}<b>${esc(P[k2].n)}</b></span>`).join("")}</div>`:"";
}
const othersHtml=(pic,pn,who,sp)=>(pic.chips||(pn.kind||"photo")==="black"||pn.bg==="black"?[]:who.filter(q=>q[0]!==sp&&!(pic.on&&pic.on.includes(q[0])))).map(q=>faceStub(q[0],q[1],24)).join("");

// Draws the sheet for one dialog: a cutscene panel (o is the panel) or a plain dialog (no o), both in the same layout.
function drawSheet(t,x,ch,o){
  const m=sheetEl();if(!m)return;
  const pn=o||{bg:S&&S.at,who:[]},cu=pn._cut||null,kind=pn.kind||"photo";
  const cont=!m.hidden||performance.now()-SHUT_T<120;
  const pic=panelPic(pn);
  const old=cont?m.querySelector(".cpic .layer:not(.old)"):null;
  const who=arr(pn.who).filter(w=>w&&P[w[0]]),w=pn._w;
  // the slate: the first speaker (or the caller, or whoever is in frame) with their mood, and the others as face chips
  const sp=w&&w.say[0]?w.say[0][0]:kind==="ring"||kind==="vc"||kind==="phone"?who[0]&&who[0][0]:"";
  const spm=(who.find(q=>q[0]===sp)||[])[1]||"flat";
  const slate=`<div class="slate"><b>${esc(sp?sayName(sp):"")}</b>${sp&&P[sp]?`<i class="mc" style="--mc:${MOODC[spm]||MOODC.flat}" title="${esc(spm)}"></i>`:""}`+
    `<span class="sl-at">${esc(kind==="photo"&&pn.bg&&pn.bg!=="black"?placeName(pn.bg):"")}</span><span class="sl-who">${othersHtml(pic,pn,who,sp)}</span></div>`;
  let words="";
  if(w){const t2=[];if(w.cap)t2.push(`<p class="cap">${esc(w.cap)}</p>`);
    w.say.forEach(([k2,line],i)=>t2.push(`<p class="say${k2==="you"?" me":""}">${i&&k2!==sp?`<b>${esc(sayName(k2))}</b> `:""}${esc(line)}</p>`));words=t2.join("")}
  else words=x||"";
  if(pn.rows)words+=`<dl class="rows">${arr(pn.rows).map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>`;
  const inPic=kind==="card"||kind==="black";
  const chips=chipsHtml(pic,who);
  const nch=ch.length;
  m.className=`sheet cine full k-${kind}${nch>3?" more":""}${townSees(pn,pic,sp)?" see3d":""}`;
  m.setAttribute("aria-label",t||"");
  m.innerHTML=`<div class="cpic"${pic.pend?` data-pend="${esc(pic.pend)}"`:""}><h3 class="ttl">${esc(t)}</h3>${chips}${inPic?`<div class="words over">${words}</div>`:""}</div>`+
    slate+`<div class="words cband">${inPic?"":words}</div>`+
    `<div class="chs n${Math.min(nch,9)}">${ch.map((c,i)=>chBtn(c,i)).join("")}</div>`+
    `<div class="row"><button type="button" class="lk" data-bl aria-label="Backlog">Backlog</button><span class="dots">${cu&&cu.n>1?`${cu.i+1} / ${cu.n}`:""}</span>`+
    `<button type="button" class="lk" data-skip${cu&&!cu.last?"":" hidden"}>Skip</button><button type="button" class="nx" data-nx${cu&&!cu.last?"":" hidden"}>Next</button></div>`;
  // the inPic words carry the text for card and black panels; the caption band keeps its height, empty
  if(inPic)m.querySelector(".cband").setAttribute("aria-hidden","true");
  const box=m.querySelector(".cpic");
  // The same shot keeps its picture (and its push-in); a new shot dissolves in over the last one for 250 ms.
  if(old&&old.dataset.key===pic.key)box.prepend(old);
  else{const lay=document.createElement("div");lay.className="layer"+(old?" in":"");lay.dataset.key=pic.key;lay.innerHTML=pic.html;box.prepend(lay);
    if(old){old.classList.add("old");box.prepend(old);setTimeout(()=>old.remove(),320)}}
  SH={t,o:pn,cu,nch,sp};
  m.hidden=false;
  if(w&&(w.cap||w.say.length))blog([...(w.cap?[w.cap]:[]),...w.say.map(([k2,l])=>sayName(k2)+": "+l)].join(" "));
  if(kind==="ring")snd("ring");
  townSync();
  fitWords(m.querySelector(".cband"));
}
// A choice button: the words, then the tail that must always show (the ♥, a price), kept apart so a long label can
// shrink a step and then clamp to two lines without losing them. The button's text is the label exactly as given.
const TAILRE=/((?: ♥| · -?\$[\d,]+(?: dirty)?)+)$/;
function chBtn(c,i){
  const lab=String(c[0]),m=TAILRE.exec(lab),main=m?lab.slice(0,m.index):lab,tail=m?m[1]:"";
  return `<button type="button" class="ch${/♥/.test(lab)?" heart":""}${lab.length>30?" long":""}" data-ch="${i}"${c[2]?" disabled":""}>`+
    `<span class="ct">${esc(main)}</span>${tail?`<span class="tl">${esc(tail)}</span>`:""}</button>`;
}
// Whether lines (each its own paragraph) fit the caption band at its smallest size (fitWords' f2: 14px on 17px lines,
// three lines in 52px) on the narrowest phone the game is laid out for (390 wide, so 358px of text), without being
// clamped. Letters are measured by kind (narrow, light, wide, capital or figure, the rest) at Archivo's 14px widths
// rounded up, so the count is never short of what the phone draws: checked against every greeting in the packs.
const BAND_W=358,BAND_N=3;
const bandCh=c=>/[ilj'’.,!:;|`I]/.test(c)?3.3:/[ftr()\[\]{}\- ]/.test(c)?4.6:/[mwMW%@—…]/.test(c)?12.5:/[A-Z0-9&?#~<>=+^]/.test(c)?10:7.9;
function bandLines(t){
  const sp=bandCh(" ");let n=1,cur=0;
  for(const wd of String(t).split(" ")){let w=0;for(const c of wd)w+=bandCh(c);
    if(cur&&cur+sp+w<=BAND_W){cur+=sp+w;continue}
    if(cur)n++;cur=w;while(cur>BAND_W){n++;cur-=BAND_W}}
  return n;
}
HOOK.fits=lines=>arr(lines).reduce((a,l)=>a+bandLines(l),0)<=BAND_N;
// The caption band has a fixed height (two lines at 17 pt). Words that do not fit there take a smaller size, then a
// smaller one that fits three short lines, and only then are clamped; the backlog keeps every word.
function fitWords(b){
  if(!b||!b.textContent.trim())return;
  for(const c of ["","f1","f2"]){b.className="words cband"+(c?" "+c:"");if(b.scrollHeight<=b.clientHeight+1)return}
  b.classList.add("clip");
}

// Pictures arrived while a panel is open (photo.js calls this; tech 4.11, picLate): the panel works its picture out again,
// and when that has changed (its own picture over its establishing shot or the place photo, a place photo over the
// drawing, a kit behind a phone thread) the new one dissolves in over the old for 250 ms, and the face chips and the
// slate follow it. True when the picture changed.
HOOK.picLate=()=>{
  const m=sheetEl();if(!m||m.hidden||!SH||!SH.o)return false;
  const c=m.querySelector(".cpic");if(!c)return false;
  const pn=SH.o,pic=panelPic(pn),old=c.querySelector(".layer:not(.old)");
  if(pic.pend)c.dataset.pend=pic.pend;else c.removeAttribute("data-pend");
  if(old&&old.dataset.key===pic.key)return false;
  for(const e of c.querySelectorAll(".layer.old"))e.remove();
  const who=arr(pn.who).filter(w=>w&&P[w[0]]),lay=document.createElement("div");
  if(!pic.chips&&m.classList.contains("see3d")){m.classList.remove("see3d");TOWN.see=false;townSync()}
  lay.className="layer in";lay.dataset.key=pic.key;lay.innerHTML=pic.html;c.prepend(lay);
  if(old){old.classList.add("old");c.prepend(old);setTimeout(()=>old.remove(),320)}
  const ch=c.querySelector(".chips"),nc=chipsHtml(pic,who);
  if(ch)ch.remove();
  if(nc){const tt=c.querySelector(".ttl");if(tt)tt.insertAdjacentHTML("afterend",nc);else c.insertAdjacentHTML("beforeend",nc)}
  const sw=m.querySelector(".slate .sl-who");if(sw)sw.innerHTML=othersHtml(pic,pn,who,SH.sp);
  return true;
};

// ---------- input ----------
// Advancing never goes through did1: turning a panel changes nothing but S.cut, and the queue must not run between
// panels of one scene.
const canNext=()=>!!(SH&&SH.cu&&!SH.cu.last&&HOOK.isOpen());
function advance(){if(!canNext())return false;const f=SH.cu.next;HOOK.shut();f();save();return true}
function skipScene(){if(!canNext())return;const f=SH.cu.skip;HOOK.shut();f();save()}
const HOLD={t:0,iv:0,on:0,ate:0};
function holdStop(){clearTimeout(HOLD.t);clearInterval(HOLD.iv);HOLD.t=HOLD.iv=0;if(HOLD.on){HOLD.on=0;HOLD.ate=1}}
function holdStart(){
  HOLD.on=1;advance();
  HOLD.iv=setInterval(()=>{if(!advance())holdStop()},333);
}
function backlog(){
  const m=sheetEl();if(!m)return;let b=m.querySelector(".blog");
  if(b){b.remove();return}
  b=document.createElement("div");b.className="blog";b.setAttribute("role","log");
  b.innerHTML=`<p class="eyebrow">Backlog</p>${S.bl.slice(-40).map(l=>`<p>${esc(l)}</p>`).join("")||"<p>Nothing yet.</p>"}`;
  m.appendChild(b);b.scrollTop=b.scrollHeight;
}
root.addEventListener("click",e=>{
  const m=sheetEl();if(!m||m.hidden||!m.contains(e.target))return;
  const t=e.target.closest("button");
  if(t&&t.hasAttribute("data-nx")){advance();return}
  if(t&&t.hasAttribute("data-skip")){skipScene();return}
  if(t&&t.hasAttribute("data-bl")){backlog();return}
  if(t)return;
  if(m.querySelector(".blog")){m.querySelector(".blog").remove();return}
  if(HOLD.ate){HOLD.ate=0;return}
  advance();
});
// A sideways swipe on a panel whose only way on is one button (the morning recap's Go on) takes that button.
let SWX=null;
root.addEventListener("pointerdown",e=>{
  const m=sheetEl();if(!m||m.hidden||!m.contains(e.target)||e.target.closest("button"))return;
  SWX=SH&&SH.nch===1?e.clientX:null;
  if(!canNext())return;
  HOLD.ate=0;clearTimeout(HOLD.t);HOLD.t=setTimeout(holdStart,380);
});
for(const ev of ["pointerup","pointercancel"])root.addEventListener(ev,e=>{
  clearTimeout(HOLD.t);HOLD.t=0;if(HOLD.on){clearInterval(HOLD.iv);HOLD.iv=0;HOLD.on=0;HOLD.ate=1}
  if(ev==="pointerup"&&SWX!=null&&Math.abs(e.clientX-SWX)>70&&HOOK.isOpen()&&SH&&SH.nch===1){const b=sheetEl().querySelector("[data-ch]");if(b&&!b.disabled){HOLD.ate=1;b.click()}}
  SWX=null;
});
window.addEventListener("keydown",e=>{
  if(!HOOK.isOpen()||host.hidden)return;
  if(e.key===" "||e.key==="Enter"||e.key==="ArrowRight"){if(canNext()){e.preventDefault();advance()}}
});
// ---------- the screens ----------
// Joined into tour.js at //@ui (docs/tour/tech.md 4.12; GDD 4.1, 9.1, 9.2). The story's screen: the top bar, five tabs
// (Here, Map, Tour, People, You), "Skip to …" the next fixed beat, the Next line, the pop-ups after a tap, the morning
// recap card and quiet sounds. It replaces the kernel's stand-in screen through HOOK.render and HOOK.toast, and the recap
// through EV.recap. The map and the Tour route are map.js, the phone phone.js, the drawings kinds.js.
//
// The top bar shows the clock, cash and the phone from the start. Every other meter appears the first time it matters
// (energy once the first slot has been spent, mood after the first race, the bag and the light bars when they first
// fill, the description while the law has one), with one line saying what it is; S.seen1 records which have been
// introduced, so each line is said once a season.
//
// Taps: the kernel's router (tour.js) runs data-x, data-a, data-go and data-who inside did1, so their effects pop up.
// data-tab, data-app and the settings that change nothing in the story are handled here and only redraw.

let TAB="here",INTRO=[];
const TABS=[["here","Here"],["map","Map"],["tour","Tour"],["people","People"],["you","You"]];
HOOK.render=()=>renderStory();
HOOK.toast=list=>toastShow(list);

// ---------- sounds ----------
// Quiet synth blips: up and down for pop-ups, a soft ring for a call, a tick for a choice. Off with the switch in You
// (tour.snd). Nothing plays before the first tap (browsers forbid it), and nothing breaks without Web Audio.
let ACX=null;
const sndOn=()=>load("tour.snd")!=="0";
function snd(kind){
  if(!sndOn())return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    ACX=ACX||new C();if(ACX.state==="suspended")ACX.resume();
    const t0=ACX.currentTime,notes={up:[[660,0],[880,.08]],down:[[520,0],[392,.09]],tick:[[1200,0]],intro:[[523,0],[659,.08],[784,.16]],
      ring:[[880,0],[740,.12],[880,.5],[740,.62]]}[kind]||[];
    for(const [f,d] of notes){const o=ACX.createOscillator(),g=ACX.createGain();o.type=kind==="ring"?"triangle":"sine";o.frequency.value=f;
      g.gain.setValueAtTime(0,t0+d);g.gain.linearRampToValueAtTime(kind==="tick"?.02:.05,t0+d+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+d+.22);
      o.connect(g).connect(ACX.destination);o.start(t0+d);o.stop(t0+d+.25)}
  }catch(e){}
}

// ---------- pop-ups ----------
// What a tap changed, as chips under the top bar that fade on their own; the meters' first lines go with them, longer.
// Nothing pops up over a scene: while the cutscene sheet is open the changes wait in TQ and come out when it closes.
// Changes to the same thing are merged (two "Energy -10" are "Energy -20"), at most two show at once and the rest
// follow, and a change to a meter the top bar does not show yet is left out (its first line comes when it is shown).
let TQ=[],TT=0;
const TMETER={Energy:"en",Mood:"mood",Dirty:"bag",Heat:"bars"};
function toastAdd(x,c){
  const m=/^(.*) ([+-])([\d,]+)$/.exec(x);
  if(m&&TMETER[m[1]]&&(!S||S.seen1[TMETER[m[1]]]==null))return;
  if(m){const o=TQ.find(q=>q.k===m[1]);const n=(m[2]==="-"?-1:1)*+m[3].replace(/,/g,"");
    if(o){o.n+=n;return}TQ.push({k:m[1],n,c});return}
  if(!TQ.some(q=>q.x===x))TQ.push({x,c});
}
const toastText=q=>q.k!=null?q.k+" "+(q.n>=0?"+":"-")+Math.abs(q.n).toLocaleString("en-US"):q.x;
function toastShow(list){
  for(const x of INTRO)toastAdd(x,"intro");INTRO=[];
  for(const x of arr(list))toastAdd(x,/[-−]\$?\d/.test(x)?"down":"up");
  toastFlush();
}
// A pop-up is read once: the next tap anywhere puts away whatever is showing (a meter's first line stays six seconds
// otherwise, long enough to follow you across tabs), and what was waiting behind it comes out. A pop-up under 400 ms old
// is left, so the tap that raised it never takes it down.
function toastTap(){
  const box=$("toasts");if(!box||!box.children.length)return;
  const t=performance.now();let gone=0;
  for(const el of [...box.children])if(t-(+el.dataset.t||0)>400){el.remove();gone++}
  if(gone&&TT){clearTimeout(TT);TT=0;if(TQ.length)setTimeout(toastFlush,0)}
}
function toastFlush(){
  const box=$("toasts");if(!box)return;
  if(HOOK.isOpen()||TT)return;
  TQ=TQ.filter(q=>q.k==null||q.n!==0);
  if(!TQ.length)return;
  const now2=TQ.splice(0,Math.max(0,2-box.children.length));
  // With two already up there is no room: look again shortly, or a change queued now would never come out.
  if(!now2.length){TT=setTimeout(()=>{TT=0;toastFlush()},400);return}
  let long=0;
  for(const q of now2){const c=q.c==="intro"?"intro":q.k!=null?(q.n<0?"down":"up"):q.c;
    const el=document.createElement("p");el.className="toast "+c;el.textContent=toastText(q);el.dataset.t=performance.now();box.appendChild(el);
    const life=c==="intro"?6000:2800;long=Math.max(long,life);setTimeout(()=>{el.remove();},life)}
  snd(now2.some(q=>q.c==="intro")?"intro":now2.some(q=>q.k!=null?q.n>0:q.c==="up")?"up":"down");
  // the next two once these have gone
  if(TQ.length)TT=setTimeout(()=>{TT=0;toastFlush()},long+50);
}

// ---------- the top bar ----------
// Each meter after the first three: when it is on, the line that introduces it, and whether it stays once seen (energy
// and mood) or shows only while it holds (the bag, the bars, the description).
const METERS={
  en:{on:()=>S.seen1.t0!=null&&now()>S.seen1.t0,keep:1,line:"Energy: every slot you spend costs some. Rest or sleep to get it back."},
  mood:{on:()=>Object.values(S.res||{}).some(x=>x&&(x.done||x.m1)),keep:1,line:"Mood: how you are carrying the season. Results and people move it."},
  bag:{on:()=>S.dirty>0,line:"The bag: dirty money. It spends, but it can't go in the bank."},
  bars:{on:()=>lightBars()>0,line:"Blue light bars: how hard the law is looking for you here."},
  desc:{on:()=>!!S.desc,line:"The description: the law knows your ski. It fades after a week with no witness."},
};
function metersSeen(){
  if(S.seen1.t0==null)S.seen1.t0=now();
  const on={};
  for(const [k,m] of Object.entries(METERS)){const live=m.on();if(live&&S.seen1[k]==null){S.seen1[k]=S.dn;INTRO.push(m.line)}on[k]=S.seen1[k]!=null&&(m.keep||live)}
  return on;
}
const moodWord=v=>v>=80?"Flying":v>=60?"Good":v>=40?"Steady":v>=20?"Low":"Rock bottom";
function ring(v){const r=11,c=2*Math.PI*r,f=cl(v)/100;
  return `<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="${r}" fill="none" stroke="#ffffff22" stroke-width="4"/><circle cx="14" cy="14" r="${r}" fill="none" stroke="${v<25?"#ff6b5a":"var(--accent)"}" stroke-width="4" stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 14 14)" stroke-linecap="round"/></svg>`}
function hudHTML(on){
  const g=leg(),dl=raceAhead()?daysToLine():null,badge=phoneBadge();
  const row2=[];
  if(on.en)row2.push(`<span class="mt" id="energy" title="Energy">${ring(S.en)}<b>${Math.round(S.en)}</b></span>`);
  if(on.mood)row2.push(`<span class="mt" id="mood" title="Mood">${esc(moodWord(S.mood))}</span>`);
  if(on.bag)row2.push(`<span class="mt bag" id="bag" title="Dirty money">Bag ${esc($$(S.dirty))}</span>`);
  if(on.bars){const n=lightBars();row2.push(`<span class="mt" id="bars" title="${n} light bar${n>1?"s":""}">${Array.from({length:5},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</span>`)}
  if(on.desc)row2.push(`<button type="button" class="mtb" id="desc" data-x="${xa(()=>descTell())}" aria-label="Described: who saw you"><span class="mt dsc">Described</span></button>`);
  const slIdx=S.sl|0, slN=SL().length||4;
  const pips=`<span class="sl-pips" title="Slot ${slIdx+1} of ${slN}: ${esc(slotName(slIdx))}" aria-label="Slot ${slIdx+1} of ${slN}">${Array.from({length:slN},(_,i)=>`<i class="${i<slIdx?"past":i===slIdx?"now":""}"></i>`).join("")}</span>`;
  return `<div class="hr1"><div class="clk" id="clock"><div class="clk-r"><b>${esc(clockLine())}</b>${pips}</div>${dl!=null?`<span>${dl===0?"Race day":dl===1?"1 day to the line":dl+" days to the line"}${g&&g.kind!=="race"?" · "+esc(nextTownName()):""}</span>`:""}</div>`+
    `<span class="cash" id="cash">${esc($$(S.cash))}</span><button type="button" class="phb" id="phone" data-app="" aria-label="Phone${badge?", "+badge+" new":""}">${PHONE_ICON}${badge?`<i class="badge">${badge}</i>`:""}</button></div>`+
    (row2.length?`<div class="hr2">${row2.join("")}</div>`:"");
}
const PHONE_ICON=`<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 18h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const raceAhead=()=>legs().slice(S.li).some(g=>g.kind==="race");
function nextTownName(){const n=legs().slice(S.li+1).find(g=>g.kind==="race");return n?townName(n.c):""}
function descTell(){const d=S.desc||{};log("The law has a description of "+descText()+(d.by?", from "+d.by:"")+".")}

// The kernel's action table (data-x): each render starts it afresh.
const xa=fn=>(XA.push(fn),XA.length-1);

// ---------- the Next line ----------
// goals() is worked out once a render (GL): the single most pressing thing, after the days to the line.
function goals(){
  const out=[],add=(p,x,at)=>out.push({p,x,at});
  for(let i=S.sl;i<SL().length;i++){const it=fixedAt(wdNow(),i);if(it&&it.kind!=="hub"){add(9,(i===S.sl?"Now":slotName(i))+": "+fixedLabel(it));break}}
  for(const p of S.prom)if(!p.kept){const today=Math.floor(p.due/SL().length)===S.dn;add(today?8.5:6,"You promised "+whoName(p.k)+" "+(p.what||"to be there")+(today?" today":""),p.at&&HOOK.resolve(p.at));}
  if(S.pend.some(e=>e.startsWith("call:")))add(8,"A call is waiting");
  if(S.inbox.length){const t=TEXTS[S.inbox[0].id];add(7,"A text from "+whoName(t&&t.k)+" is waiting")}
  const vm=(S.clog||[]).find(c=>c.vm&&!c.heard);if(vm)add(5,"Voicemail from "+whoName(vm.k));
  if(S.debt&&S.debt.boyd>0)add(4,"You owe Boyd "+$$(S.debt.boyd));
  for(const [k,f] of Object.entries(S.fly||{}))if(f&&f.leg===S.leg&&f.from>=S.dn)add(6,whoName(k)+" flies in "+(f.from===S.dn?"today":DOW[dow(f.from)]));
  for(const id in L)if(id!==S.at){const a=placeActs(id).find(x=>x.id&&x.hot>=2&&x.ok);if(a){add(5,a.label+" at "+L[id].n,id);break}}
  return out.sort((a,b)=>b.p-a.p);
}
const goalsNow=()=>GL||(GL=goals());
function nextLine(){
  const g=goalsNow()[0],nf=nextFixed(),dl=raceAhead()?daysToLine():null,parts=[];
  if(dl!=null)parts.push(dl===0?"Race day":dl+(dl===1?" day":" days")+" to the line");
  if(g)parts.push(g.x);else if(nf)parts.push("Next: "+nf.label);
  return parts.join(" · ");
}

// ---------- the screen ----------
function renderStory(){
  const v=$("kview");if(!v||!S)return;
  XA=[];AA=[];
  const on=metersSeen();
  $("hud").innerHTML=hudHTML(on);
  for(const b of root.querySelectorAll("#tabs [data-tab]")){const cur=b.dataset.tab===TAB;b.classList.toggle("on",cur);if(cur)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")}
  v.dataset.tab=TAB;
  sceneSync(TAB==="here"&&!(townLive()&&townHere()));
  const tv=$("tabv");
  tv.innerHTML=TAB==="map"?mapView():TAB==="tour"?tourView():TAB==="people"?peopleView():TAB==="you"?youView():hereView();
  phoneSync();
  if(typeof walk3SyncPhone==="function")walk3SyncPhone();
  toastShow([]);
}
// The place's picture on Here stays on the page while the rest is rebuilt, so one place dissolves into the next.
function sceneSync(show){
  const sc=$("scene");if(!sc)return;sc.hidden=!show;if(!show)return;
  const light=lightOf({}),key=S.at+":"+light+":"+(placePic(S.at,light)&&HOOK.artHas(placePic(S.at,light))?"p":"d");
  const here=HOOK.present(S.at);
  if(sc.dataset.key!==key){
    const pk=placePic(S.at,light),html=pk&&HOOK.artHas(pk)?HOOK.artImg(pk,"pic"):drawBg(S.at,light);
    const lays=sc.querySelector(".lays");for(const e of lays.querySelectorAll(".layer.old"))e.remove();
    const old=lays.querySelector(".layer"),lay=document.createElement("div");lay.className="layer"+(old?" in":"");lay.innerHTML=html;
    lays.appendChild(lay);if(old){old.classList.add("old");setTimeout(()=>old.remove(),320)}
    sc.dataset.key=key;
  }
  const cr=typeof dCrowd==="function"?dCrowd(S.at):"";
  sc.querySelector(".over").innerHTML=`<p class="pl">${esc(L[S.at]?L[S.at].n:placeName(S.at))}</p>${cr?`<p class="crowd">${esc(cr)}</p>`:""}<div class="here-faces">${here.map(k=>
    `<button type="button" class="fc" data-who="${esc(k)}" aria-label="Talk to ${esc(P[k].n)}">${faceStub(k,pp(k).mood,40)}<b>${esc(P[k].n)}</b></button>`).join("")}</div>`;
}
function herePeopleHTML(){
  const here=(HOOK.present(S.at)||[]).filter(k=>P[k]);
  if(here.length){
    const sorted=[...here].sort((a,b)=>{
      const ca=chatsFor(a).length?1:0,cb=chatsFor(b).length?1:0;
      if(cb!==ca)return cb-ca;
      const ma=pp(a).met?1:0,mb=pp(b).met?1:0;
      if(ma!==mb)return ma-mb; // surface unmet locals cleanly
      return pp(b).b-pp(a).b;
    });
    const rows=sorted.slice(0,6).map(k=>{
      const q=P[k],p=pp(k),hasChat=chatsFor(k).length>0,unmet=!p.met;
      const c=typeof personCard==="function"?personCard(k):null;
      const jl=typeof wJlTell==="function"?wJlTell(k):"";
      const role=q.role?String(q.role).replace(/\.$/,""):"";
      const tag=c&&c.lock?`<em class="rtag warn">${esc(c.lock)}</em>`:jl?`<em class="rtag warn">${esc(jl)}</em>`:(c&&c.state?`<em class="rtag">${esc(c.state)}</em>`:"");
      const meta=hasChat?`<span class="hp-new">New conversation${role?" · "+esc(role):""}</span>`
        :unmet?`<span class="hp-new">New face${role?" · "+esc(role):""}</span>`
        :c&&c.tell?`<span class="hp-tell">${esc(c.tell)}</span>`
        :`<span>${esc(role?role+" · Bond "+Math.round(p.b):"Bond "+Math.round(p.b)+" · Trust "+Math.round(p.t))}</span>`;
      const canChat=!!(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0));
      const chatBtn=canChat?`<button type="button" class="mini" data-x="${xa(()=>{meet(k);pp(k).cx=S.dn;HOOK.talk(k)})}" aria-label="Live chat with ${esc(q.n)}">Chat</button>`:"";
      return `<div class="hp-card${hasChat||unmet?" fresh":""}" data-here-who="${esc(k)}">${faceStub(k,p.mood,42)}<div class="hp-info"><div class="hp-top"><b>${esc(q.n)}</b>${tag}</div>${meta}</div><div class="hp-btns">${chatBtn}<button type="button" class="mini${hasChat||unmet?" hot":""}" data-who="${esc(k)}" aria-label="Talk to ${esc(q.n)}">Talk</button></div></div>`;
    });
    return `<div class="here-sec" id="here-people"><p class="sec-h">Right here · ${here.length}</p><div class="hp-list">${rows.join("")}</div></div>`;
  }
  const spots=Object.keys(L).filter(id=>id!==S.at).map(id=>({id,who:(HOOK.present(id)||[]).filter(k=>P[k])}))
    .filter(x=>x.who.length).sort((a,b)=>b.who.length-a.who.length).slice(0,3);
  if(!spots.length)return "";
  const rows=spots.map(sp=>{
    const names=sp.who.slice(0,3).map(k=>P[k].n).join(", ")+(sp.who.length>3?" +"+(sp.who.length-3):"");
    const faces=sp.who.slice(0,3).map(k=>faceStub(k,pp(k).mood,28)).join("");
    return `<button type="button" class="near-row" data-go="${esc(sp.id)}" aria-label="Go to ${esc(L[sp.id].n)} to see ${esc(names)}"><span class="near-t"><b>${esc(L[sp.id].n)}</b><small>${esc(names)}</small></span><span class="near-faces">${faces}</span></button>`;
  });
  return `<div class="here-sec" id="here-nearby"><p class="sec-h">Quiet here · People around town</p><div class="hp-list">${rows.join("")}</div></div>`;
}
function hereView(){
  const h=[];
  if(S.over)return `<p class="lede">The season is over.</p>`;
  if(BUSY)return `<p class="next" id="next">On the way…</p>`;
  const nf=nextFixed();
  if(townLive()&&townHere())return townView(()=>hereBody(nf));
  h.push(`<p class="next" id="next">${esc(nextLine())}</p>`);
  h.push(`<div id="log">${S.log[0]?`<p>${esc(S.log[0].x)}</p>`:""}</div>`);
  // One way into 3D: in Miami the walkable city (town.js) where the place has a set, in the race towns the paddock (hub.js).
  const t3=townOk(),way=townWay(),wait3=TOWN.on&&TOWN.frame&&!TOWN.up;
  if(t3||way||(S.c!=="mia"&&HS&&typeof HS.hub==="function"&&canWalk3())){
    const hereN=(HOOK.present(S.at)||[]).length;
    const verb=way?"3D Miami from "+L[way].n:t3?(wait3?"Loading 3D Miami…":"Step into 3D Miami"):wPlaceKind(S.at)==="pits"?"Step into the 3D Paddock":"Step onto the 3D Dock";
    const wSub=way?"Same season, on foot":(hereN?hereN+" around · ":"")+(t3?"Same season, on foot":"Roam, wrench, hang out & talk live · Free");
    h.push(`<button type="button" class="hub-hero" id="here-walk3" data-x="${xa(()=>{if(way)go(way);walkWith()})}" aria-label="${esc(verb)}"${wait3&&!way?" disabled":""}><span><b>${esc(verb)}</b><small>${esc(wSub)}</small></span><em>3D →</em></button>`);
  }
  h.push(hereBody(nf));
  return h.join("");
}
// What there is to do here: texts and plans waiting, the people, the place's jobs and scenes, resting and skipping.
function hereBody(nf){
  const h=[];
  const wait=[];
  for(const m of S.inbox){const tx=TEXTS[m.id];if(!tx)continue;const k=tx.k;
    wait.push(`<button type="button" class="row-b msg" data-x="${xa(()=>showText(m.id))}" aria-label="Text from ${esc(whoName(k))}">${P[k]?faceStub(k,"flat",30):""}<span>Text from ${esc(whoName(k))}</span></button>`)}
  if(typeof aiPlans==="function"){
    for(const pl of aiPlans()){
      if(!P[pl.k]||!HOOK.inTown(pl.k))continue;
      const q=P[pl.k], where=HOOK.where(pl.k);
      const badge=pl.kind==="date"?"♥ Date Plan":pl.kind==="invite"?"♥ Private Invite":pl.kind==="commit"?"♥ Talk For Real":pl.kind==="race"?"⚡ Water Challenge":pl.kind==="walk"?"Walk Together":"Active Plan";
      const sub=(pl.label||q.n)+(where&&where!==S.at&&L[where]?" · At "+L[where].n:" · Ready now");
      wait.push(`<button type="button" class="row-b new plan-b" data-x="${xa(()=>sayRunPlan(pl))}" aria-label="${esc(badge+" with "+q.n)}">${faceStub(pl.k,pp(pl.k).mood,30)}<span><b>${esc(badge)} · ${esc(q.n)}</b>${esc(sub)}</span></button>`);
    }
  }
  if(wait.length)h.push(`<div class="waits">${wait.join("")}</div>`);
  const pplHtml=herePeopleHTML();
  if(pplHtml)h.push(pplHtml);
  const acts=placeActs(S.at);
  const btn=(lab,attr,sub,dis,cls="")=>`<button type="button" class="act${cls}" ${attr} aria-label="${esc(lab)}"${dis?" disabled":""}><span>${esc(lab)}</span>${sub?`<small>${esc(sub)}</small>`:""}</button>`;
  const list=[];
  if(typeof wSkiMenu==="function"&&typeof wPlaceKind==="function"&&["pits","shop","water"].includes(wPlaceKind(S.at))){
    const num=S.me&&S.me.num?"#"+S.me.num:"Your ski";
    const wPct=Math.round(S.wear||0);
    list.push(btn("Ski & setup",`data-x="${xa(()=>wSkiMenu("hub"))}"`,num+" · Wear "+wPct+"%"+(S.desc?" · Marked":""),false));
  }
  for(const a of acts){AA.push(a);list.push(btn(a.label+(a.sub?" · "+a.sub:""),`data-a="${AA.length-1}"`,"1 slot",!a.ok,a.hot>=2?" hot":""))}
  list.push(btn("Rest",`data-x="${xa(()=>rest())}"`,"1 slot · energy back"));
  h.push(`<div class="acts">${list.join("")}</div>`);
  if(nf)h.push(`<button type="button" class="skipto" id="skipto" data-x="${xa(()=>skipTo())}" aria-label="Skip to ${esc(nf.label)}"><span>Skip to ${esc(nf.label)}</span><small>${esc(skipWhen(nf))}</small></button>`);
  return h.join("");
}
function skipWhen(nf){const d=nf.dn-S.dn;return (d===0?"Today":d===1?"Tomorrow":DOW[dow(nf.dn)])+" "+slotName(nf.sl).toLowerCase()+" · free slots pass as rest"}

// ---------- People ----------
// Everyone you have met, grouped: in this town, on tour, Miami, earlier stops. Bond and trust as numbers, spark only as
// a tell, the state, where they are now, and their clock.
function peopleView(){
  const ks=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met);
  if(!ks.length)return `<p class="lede" id="nobody">Nobody yet. People you meet show up here.</p>`;
  const grp={here:[],tour:[],mia:[],away:[]};
  for(const k of ks){const q=P[k];
    if(q.c==="tr"||S.pp[k].trav)grp.tour.push(k);else if(q.c===S.c)grp.here.push(k);else if(q.c==="mia")grp.mia.push(k);else grp.away.push(k)}
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const score=k=>{const p=pp(k);return (clm(k)?40:0)+(p.st>=2?20:0)+(p.sp||0)*.4+p.b};
  const names={here:"In "+(CITY0.n||"town"),tour:"On tour",mia:"Miami",away:"Earlier stops"};
  return Object.entries(grp).filter(([,l])=>l.length).map(([g,l])=>`<h2 class="gh">${esc(names[g])}</h2><div class="cards">${l.sort((a,b)=>score(b)-score(a)).map(personRow).join("")}</div>`).join("");
}
function personRow(k){
  const c=typeof personCard==="function"?personCard(k):{k,n:P[k].n,b:Math.round(pp(k).b),t:Math.round(pp(k).t),at:HOOK.where(k)},p=pp(k);
  const clm=typeof claimK==="function"?claimK(k):claimOf(k);
  const at=c.at,clock=clm&&p.cx>=0&&S.dn-p.cx>=2?(S.dn-p.cx)+"d quiet":"";
  const jl=typeof wJlTell==="function"?wJlTell(k):"";
  const hint=typeof wToneHint==="function"?wToneHint(k):"";
  const tags=[];
  if(c.lock)tags.push(`<em class="rtag warn">${esc(c.lock)}</em>`);
  if(c.state)tags.push(`<em class="rtag">${esc(c.state)}${p.excl?" · Excl":""}</em>`);
  if(jl)tags.push(`<em class="rtag warn">${esc(jl)}</em>`);
  const btns=[];
  if(at&&at===S.at)btns.push(`<button type="button" class="mini" data-who="${esc(k)}" aria-label="Talk to ${esc(c.n)}">Talk</button>`);
  else if(at&&L[at])btns.push(`<button type="button" class="mini" data-go="${esc(at)}" aria-label="Go to ${esc(c.n)} at ${esc(L[at].n)}">Go</button>`);
  else if(typeof runRemoteCheckIn==="function")btns.push(`<button type="button" class="mini" data-x="${xa(()=>runRemoteCheckIn(k))}" aria-label="Call ${esc(c.n)}">Call</button>`);
  if(typeof wCanText==="function"&&wCanText(k))btns.push(`<button type="button" class="mini hot" data-x="${xa(()=>runSendText(k))}" aria-label="Text ${esc(c.n)}">Text</button>`);
  const mainOpen=typeof wPersonDossier==="function"
    ?`<button type="button" class="pc-main" data-x="${xa(()=>wPersonDossier(k))}" aria-label="Open ${esc(c.n)} relationship details">`
    :`<div class="pc-main">`;
  const mainClose=typeof wPersonDossier==="function"?"</button>":"</div>";
  return `<div class="pc" data-person="${esc(k)}">${mainOpen}${faceStub(k,p.mood,46)}<div class="pc-t">`+
    `<div class="pc-top"><b>${esc(c.n)}</b>${tags.join("")}</div>`+
    `<span>Bond ${c.b} · Trust ${c.t}</span>`+
    `${c.tell?`<span class="tell">${esc(c.tell)}</span>`:""}`+
    `${hint?`<span class="pc-hint">${esc(hint)}</span>`:""}`+
    `<span class="pc-at">${at?esc(placeName(at)):HOOK.inTown(k)?"Around":"Not in town"}${clock?" · "+esc(clock):""}</span>`+
    `</div>${mainClose}${btns.length?`<div class="pc-btns">${btns.join("")}</div>`:""}</div>`;
}

// ---------- You ----------
const SKN={ride:"Riding",wrench:"Wrenching",charm:"Charm",fit:"Fitness",flow:"Flow"};
function youView(){
  const h=[],row=(a,b)=>`<div class="kv"><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
  const me=S.me||{};
  h.push(`<div class="card"><p class="eyebrow">${esc([me.first,me.last].filter(Boolean).join(" "))} · #${esc(me.num)}</p>`);
  if(S.roof>0)h.push(row("The roof",$$(S.roof)));
  if(S.debt&&S.debt.boyd>0)h.push(row("Owed to Boyd",$$(S.debt.boyd)));
  h.push(row("Clean money",$$(S.cash)));
  if(S.seen1.bag!=null)h.push(row("Dirty money",$$(S.dirty)));
  const washMap=typeof K6==="function"?K6().wash:S.wash;
  const washSum=Object.values(washMap||{}).reduce((a,v)=>a+(+v||0),0);if(washSum)h.push(row("Washed",$$(washSum)));
  if(S.credit)h.push(row("On credit",$$(S.credit)));
  if(S.bay7Due)h.push(row("Bay 7 rent owed",$$(S.bay7Due)));
  h.push(`</div><div class="card"><p class="eyebrow">Skills</p>`);
  for(const [s,n] of Object.entries(SKN)){const l=lvl(s);h.push(`<div class="kv"><span>${n}</span><b>${"●".repeat(l)}${"○".repeat(5-l)}</b></div>`)}
  h.push(`</div>`);
  const tracks=arr(S.mus&&S.mus.tracks);
  if(tracks.length){
    const needFol=(typeof RK==="function"&&(RK("music")||{}).release)||2000;
    const rows=tracks.map((t,i)=>{
      const lab=t.t||(P[t.subject]?("Track · "+P[t.subject].n):("Track "+(i+1)));
      if(t.rel!=null)return row(lab,t.hit?"Hit ★":"Released");
      if(typeof release==="function")return `<div class="kv"><span>${esc(lab)} · Unreleased</span><button type="button" class="mini hot" data-x="${xa(()=>{release(i);render()})}"${S.fol<needFol?" disabled":""}>Release</button></div>`;
      return row(lab,"Demo");
    }).join("");
    h.push(`<div class="card"><p class="eyebrow">Music${S.mus&&S.mus.rep?" · Rep "+Math.round(S.mus.rep):""}</p>${rows}${tracks.some(t=>t.rel==null)&&S.fol<needFol?`<p class="fine">Need ${needFol.toLocaleString("en-US")} followers to release a track.</p>`:""}</div>`);
  }
  const sp=Object.keys(S.spon||{}).filter(k=>S.spon[k]);
  if(sp.length)h.push(`<div class="card"><p class="eyebrow">Sponsors</p>${sp.map(k=>row(k.toUpperCase(),"Signed")).join("")}</div>`);
  if(arr(S.cards).length)h.push(`<div class="card"><p class="eyebrow">Cards you hold</p>${arr(S.cards).map(c=>`<p class="li">${esc(String(c).replace(/^[a-z]+_/,"").replace(/_/g," "))}</p>`).join("")}</div>`);
  const sec=arr(S.sec).filter(s=>!s.done&&!s.out);
  if(sec.length)h.push(`<div class="card"><p class="eyebrow">Secrets</p>${sec.map(s=>{const tell=Object.keys(P).filter(x=>x!==s.k&&x!==s.o&&P[x]&&((P[x].ties||{})[s.k]||(P[s.k]&&(P[s.k].ties||{})[x]))).slice(0,4);
    return `<div class="kv"><span>${esc(s.kind==="crime"?"A job":"You and "+whoName(s.k))}</span><span class="sl-who">${tell.map(x=>faceStub(x,"flat",22)).join("")}</span></div>`}).join("")}</div>`);
  if(arr(S.keeps).length)h.push(`<div class="card"><p class="eyebrow">Keepsakes</p>${arr(S.keeps).map(x=>`<p class="li">${esc(x)}</p>`).join("")}</div>`);
  if(S.seen1.case!=null&&S.case)h.push(`<div class="card"><p class="eyebrow">The case</p>${row("How far it has got",S.case+" of 100")}</div>`);
  const photos=load("tour.photo")!=="0",eye=me.eye||"everyone";
  h.push(`<div class="card"><p class="eyebrow">Settings</p>`+
    `<div class="kv"><span>Pictures</span><button type="button" class="mini" data-set="photo">${photos?"Photos":"Drawn"}</button></div>`+
    `<div class="kv"><span>Sound</span><button type="button" class="mini" data-set="snd">${sndOn()?"On":"Off"}</button></div>`+
    `<div class="kv"><span>Who catches your eye</span></div><div class="seg">${[["men","Men"],["women","Women"],["everyone","Everyone"]].map(([v,l])=>
      `<button type="button" class="${v===eye?"on":""}" data-eye="${v}" aria-pressed="${v===eye}">${l}</button>`).join("")}</div>`+
    `<p class="fine">This sets who flirts back. People you have already met stay as they are.</p></div>`);
  h.push(`<button type="button" class="go" data-free>Free play</button>`);
  h.push(`<button type="button" class="alt" data-x="${xa(newSeason)}">New season</button>`);
  return h.join("");
}
function newSeason(){
  // Starting over starts the racing's season over too (HS.resetAll: the racer, the standings, the field's level), or the
  // new story would open on the old season's points.
  modal("New season","<p>Start the season again from day one? This life is gone for good.</p>",[["Start over",()=>{
    setTimeout(()=>{try{if(HS&&HS.resetAll)HS.resetAll()}catch(e){}try{localStorage.removeItem(KEY)}catch(e){}location.reload()},0)}],["Keep playing",0]],1);
}

// ---------- the morning recap ----------
// One card, the place you woke in behind it: yesterday's money and heat, who moved, the radio in Miami, today's fixed
// slots. A swipe or a tap on Go on puts it away.
EV.recap=()=>{
  const a=S.d0||snap(),b=snap(),d=deltas(a,b);S.d0=b;
  const rows=[],money=d.filter(x=>/^(Cash|Dirty)/.test(x)),heat=d.filter(x=>/^Heat/.test(x)),ppl=d.filter(x=>/ (bond|trust) /.test(x));
  rows.push(["Money",money.length?money.join(", "):"No change"]);
  if(heat.length||S.heat)rows.push(["Heat",heat.length?heat.join(", "):"Quiet"]);
  if(ppl.length)rows.push(["People",ppl.slice(0,3).join(", ")+(ppl.length>3?" and more":"")]);
  const radio=S.c==="mia"?arr(PK.mia&&PK.mia.radio).filter(x=>whenOk(null,x.when)):[];
  if(radio.length)rows.push(["The radio",pick(radio).line]);
  const today=[];
  for(let i=0;i<SL().length;i++){const it=fixedAt(wdNow(),i);if(it&&it.kind!=="hub")today.push(slotName(i)+": "+fixedLabel(it))}
  rows.push(["Today",today.length?today.join("; "):"Free. Your call."]);
  cut(DOW[dow()]+" morning",[{kind:"card",bg:S.at,light:"day",rows}],[["Go on",0]],{src:"recap"});
};

// ---------- taps that only redraw ----------
// Tabs, the eye setting, the switches. Capture phase for data-go, so the map hands over to Here before the move redraws.
root.addEventListener("click",e=>{
  toastTap();
  const t=e.target.closest("button");if(!t)return;
  if(t.dataset.go!=null&&!HOOK.isOpen())TAB="here";
},true);
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t||HOOK.isOpen()||!S)return;
  if(t.dataset.tab){TAB=t.dataset.tab;snd("tick");render();$("main").scrollTop=0;return}
  if(t.hasAttribute("data-free"))return CITY.leave();
  if(t.dataset.eye){S.me.eye=t.dataset.eye;render();return}
  if(t.dataset.set==="photo"){store("tour.photo",load("tour.photo")==="0"?"1":"0");if(HOOK.photoSwitch)HOOK.photoSwitch();render();return}
  if(t.dataset.set==="snd"){store("tour.snd",sndOn()?"0":"1");render();snd("tick");return}
});
// ---------- the phone ----------
// Joined into tour.js at //@phone (docs/tour/tech.md 4.12; GDD 9.3). The phone button in the top bar opens it over the
// screen: Messages, Calls, Feed, Radio, Bank, and, once they matter, the Burner (after anything from Boyd) and Lionel (at
// two or more light bars). Using it takes no slot. Reading a text plays it as a phone panel (folk.js showText).
//
// Calls ring through the cutscene player. They are queued at the start of a slot (folk.js callsDue) and the queue only
// runs while no scene is open, so a call never rings in the middle of a scene: it rings at the slot's start, or when the
// scene there is over. EV.call is replaced here so each call is logged (S.clog): answered, declined, or "Can't talk".
// A call you did not answer leaves a voicemail when it had something to say, which Calls plays later (words only: no
// choice, no effect).

let PHAPP=null;
const clog=()=>S.clog||(S.clog=[]);
const burnerOn=()=>!!(S.debt&&(S.debt.boyd>0||S.debt.fav))||Object.keys(S.f).some(f=>/^mia_boyd/.test(f))||S.dirty>0;
const lionelOn=()=>lightBars()>=2;
const phoneBadge=()=>S.inbox.length+clog().filter(c=>c.vm&&!c.heard).length;
const feedBadge=()=>(S.clip?1:0)+arr(S.mus&&S.mus.tracks).filter(t=>t&&t.rel==null&&S.fol>=(typeof RK==="function"?RK("music").release:10000)).length;
const APPS=()=>[["messages","Messages",S.inbox.length],["calls","Calls",clog().filter(c=>c.vm&&!c.heard).length],["feed","Feed",feedBadge()],["radio","Radio",0],["bank","Bank",0],
  ...(burnerOn()?[["burner","Burner",0]]:[]),...(lionelOn()?[["lionel","Lionel",0]]:[])];

function ringK(id){
  const c=CALLS[id];if(!c||S.bt[id]!=null)return;
  const k=c.k,n=P[k]?P[k].n:"Unknown number",p=P[k]?pp(k):null;
  if(p&&c.bid)p.bid[0]++;
  const rec=st=>{const said=arr(c.scene).some(x=>x.kind!=="ring"&&(x.say||x.cap));clog().unshift({id,k,d:S.dn,s:S.sl,st,vm:st!=="ans"&&said?1:0,heard:0});S.clog.length=Math.min(S.clog.length,30)};
  const ans=()=>{rec("ans");markB(id);if(p){meet(k);p.cx=S.dn;if(c.bid)p.bid[1]++}
    // every call is on video with your camera off: a panel with neither a kind nor a shot of its own is a vc panel
    const sc=arr(c.scene).filter(x=>x.kind!=="ring").map(pn=>Object.assign({_k:k},pn,pn.kind||pn.shot?{}:{kind:"vc"})),ch=choices(k,c.ch,n);
    cut(n,sc,ch.length?ch:[["Hang up",0]],{src:id,k})};
  cut("Call from "+n,[{kind:"ring",who:[[k,"flat"]],cap:n+" is calling."}],[["Answer",ans],
    ["Decline",()=>{rec("dec");markB(id);if(p)p.mood=p.mood==="up"?"flat":p.mood}],
    ["Can't talk",()=>{rec("cant");markB(id);log("You let "+n+" know you can't talk.")}]],{src:id,k});
}
EV.call=id=>ringK(id);
function voicemail(i){
  const r=clog()[i];if(!r)return;const c=CALLS[r.id];r.heard=1;
  const n=whoName(r.k),sc=arr(c&&c.scene).filter(x=>x.kind!=="ring").map(pn=>Object.assign({_k:r.k},pn,{kind:"vc"}));
  cut("Voicemail · "+n,sc.length?sc:[{kind:"black",cap:"(No message.)"}],[["Done",0]],{src:"vm:"+r.id,k:r.k});
}

// The overlay is drawn with the screen (renderStory), so its data-x actions share the screen's action table.
function phoneSync(){
  const v=$("phonev");if(!v)return;
  v.hidden=PHAPP==null;if(PHAPP==null){v.innerHTML="";return}
  const app=APPS().find(a=>a[0]===PHAPP),head=`<div class="ph-h"><button type="button" class="lk" data-app="${PHAPP?"":"close"}" aria-label="${PHAPP?"Back":"Close the phone"}">${PHAPP?"‹ Back":"Close"}</button>`+
    `<b>${esc(app?app[1]:slotName(S.sl))}</b><span>${esc(DOW[dow()])}</span></div>`;
  let body="";
  if(!PHAPP||!app)body=`<div class="apps">${APPS().map(([id,lab,nb])=>`<button type="button" class="app a-${id}" data-app="${id}"><i>${esc(lab[0])}</i><span>${esc(lab)}</span>${nb?`<em class="badge">${nb}</em>`:""}</button>`).join("")}</div>`;
  else body=({messages:appMessages,calls:appCalls,feed:appFeed,radio:appRadio,bank:appBank,burner:appBurner,lionel:appLionel}[PHAPP]||(()=>""))();
  v.innerHTML=`<div class="phone" role="dialog" aria-label="Phone">${head}<div class="ph-b">${body}</div></div>`;
}
const li=(a,b,attr="")=>`<div class="pl-r"${attr}><span>${a}</span>${b!=null?`<b>${b}</b>`:""}</div>`;
function phoneLeave3d(close){if(typeof HUB_ON!=="undefined"&&HUB_ON&&typeof walk3Close==="function"){walk3Close(true);PHAPP=null;}else if(close){PHAPP=null;}}
function appMessages(){
  const h=[];
  if(typeof wCanText==="function"&&typeof runSendText==="function"){
    const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
    const reach=Object.keys(P).filter(k=>wCanText(k)).sort((a,b)=>{
      const pa=pp(a),pb=pp(b);
      const oa=clm(a)&&pa.cx>=0&&S.dn-pa.cx>=2?60:0,ob=clm(b)&&pb.cx>=0&&S.dn-pb.cx>=2?60:0;
      // Someone who is not speaking to you comes first: the phone is where some of the ways back are.
      const sa=oa+(clm(a)?35:0)+(pa.st>=2?15:0)+(pa.sp||0)*.5+pa.b+(HOOK.lockOf(a)?200:0);
      const sb=ob+(clm(b)?35:0)+(pb.st>=2?15:0)+(pb.sp||0)*.5+pb.b+(HOOK.lockOf(b)?200:0);
      return sb-sa;
    }).slice(0,4);
    if(reach.length){
      const chips=reach.map(k=>{
        const p=pp(k),due=clm(k)&&p.cx>=0&&S.dn-p.cx>=2;
        const heart=typeof romOk==="function"&&romOk(k)&&(p.st>=1||(p.sp||0)>=15);
        const sub=HOOK.lockOf(k)?"Not speaking":due?(S.dn-p.cx)+"d quiet":heart?"Spark ♥":"Text";
        return `<button type="button" class="ph-chip" data-x="${xa(()=>{phoneLeave3d(true);runSendText(k)})}" aria-label="Text ${esc(whoName(k))}">${faceStub(k,p.mood,28)}<span><b>${esc(whoName(k))}</b><small>${esc(sub)}</small></span></button>`;
      }).join("");
      h.push(`<div class="ph-reach"><p class="sec-h">Reach out · 0 slots</p><div class="ph-chips">${chips}</div></div>`);
    }
  }
  for(const m of S.inbox){const t=TEXTS[m.id];if(!t)continue;
    h.push(`<button type="button" class="row-b msg new" data-x="${xa(()=>{phoneLeave3d();showText(m.id)})}" aria-label="Text from ${esc(whoName(t.k))}">${P[t.k]?faceStub(t.k,"flat",34):""}<span><b>${esc(whoName(t.k))}</b>${esc(HOOK.tok(t.text,t.k))}</span></button>`)}
  const old=Object.keys(TEXTS).filter(id=>S.bt[id]!=null).sort((a,b)=>(S.bt[b].d||0)-(S.bt[a].d||0)).slice(0,20);
  for(const id of old){const t=TEXTS[id];h.push(`<div class="row-b msg">${P[t.k]?faceStub(t.k,"flat",34):""}<span><b>${esc(whoName(t.k))}</b>${esc(HOOK.tok(t.text,t.k))}</span></div>`)}
  return h.join("")||`<p class="fine">No messages.</p>`;
}
function appCalls(){
  const L2={ans:"Answered",dec:"Declined",cant:"Can't talk"};
  return clog().map((r,i)=>`<div class="pl-r">${P[r.k]?faceStub(r.k,"flat",30):""}<span><b>${esc(whoName(r.k))}</b>${esc(DOW[dow(r.d)]+" "+slotName(r.s).toLowerCase()+" · "+L2[r.st])}</span>`+
    (r.vm?`<button type="button" class="mini${r.heard?"":" hot"}" data-x="${xa(()=>{phoneLeave3d();voicemail(i)})}">Voicemail</button>`:"")+`</div>`).join("")||`<p class="fine">No calls yet.</p>`;
}
function appFeed(){
  const h=[li("Followers",esc(Math.round(S.fol).toLocaleString("en-US")))];
  if(S.mus&&S.mus.rep>0)h.push(li("Music rep",esc(String(Math.round(S.mus.rep)))));
  if(S.clip){
    const c=S.clip,warn=[];
    if(c.heat)warn.push("Hull on camera · +heat");
    if(c.who)warn.push("Shows "+whoName(c.who));
    h.push(`<div class="ph-card"><div class="ph-card-h"><b>Held clip</b><span>Q${c.q||1}</span></div><p>${esc(c.cap||c.t||"A clip")}</p>`+
      (warn.length?`<p class="ph-card-warn">${esc(warn.join(" · "))}</p>`:"")+
      `<div class="ph-btns"><button type="button" class="mini hot" data-x="${xa(()=>{if(typeof post==="function"){const g=post();if(g)note("+"+Math.round(g).toLocaleString("en-US")+" followers")}})}">Post clip</button>`+
      `<button type="button" class="mini" data-x="${xa(()=>{S.clip=null;note("Clip discarded")})}">Discard</button></div></div>`);
  }
  const tracks=arr(S.mus&&S.mus.tracks);
  if(tracks.length){
    const need=typeof RK==="function"?RK("music").release:10000;
    h.push(`<p class="sec-h ph-sec">Your tracks</p>`);
    tracks.forEach((t,i)=>{
      const subj=P[t.subject]?P[t.subject].n:(t.subject||"The water");
      const meta="Q"+(t.q||1)+(t.hit?" · Hit ★":t.rel!=null?" · Streaming":" · Unreleased");
      const btn=t.rel==null
        ?`<button type="button" class="mini${S.fol>=need?" hot":""}"${S.fol<need?" disabled":""} data-x="${xa(()=>{if(typeof release==="function"&&release(i))note("Track released")})}">${S.fol>=need?"Release":"Need "+Math.round(need/1000)+"k"}</button>`
        :`<b>${t.hit?"Hit ★":"Live"}</b>`;
      h.push(`<div class="pl-r"><span><b>${esc("Track · "+subj)}</b><small>${esc(meta)}</small></span>${btn}</div>`);
    });
  }
  const posted=arr(S.clips).filter(c=>c!==S.clip).slice(0,10);
  if(posted.length){
    h.push(`<p class="sec-h ph-sec">Feed</p>`);
    for(const c of posted)h.push(li(esc(c.t||c.x||"A clip")+(c.viral?" · Viral":""),c.v!=null?esc(c.v):null));
  }
  const press=arr(S.press).slice(0,10);
  if(press.length){
    h.push(`<p class="sec-h ph-sec">Press</p>`);
    for(const p of press)h.push(`<p class="li">${esc(typeof p==="string"?p:p.x||p.t||"")}</p>`);
  }
  return h.join("")+(S.clip||tracks.length||posted.length||press.length?"":`<p class="fine">Post a clip after a ride and it lands here.</p>`);
}
function appRadio(){
  const lines=[...arr(S.news).slice(0,6).map(x=>typeof x==="string"?x:x.x||""),...(S.c==="mia"?arr(PK.mia&&PK.mia.radio).filter(x=>whenOk(null,x.when)).slice(0,4).map(x=>x.line):[])].filter(Boolean);
  return `<p class="eyebrow">The Morning Tide</p>`+(lines.map(x=>`<p class="li">${esc(HOOK.tok(x))}</p>`).join("")||`<p class="fine">Static. The show is on in Miami.</p>`);
}
function appBank(){
  const h=[li("Clean",esc($$(S.cash)))];
  if(S.credit)h.push(li("On credit",esc($$(S.credit))));
  if(S.bay7Due)h.push(li("Bay 7 rent owed",esc($$(S.bay7Due))));
  for(const c of arr(S.claims))h.push(li(esc(c.t||c.id||"A claim"),c.amt!=null?esc($$(c.amt)):"Open"));
  for(const k of Object.keys(S.spon||{}).filter(k=>S.spon[k]))h.push(li(esc(k.toUpperCase()),"Sponsor"));
  return h.join("");
}
function appBurner(){
  const h=[];
  if(S.dirty>0)h.push(li("The bag",esc($$(S.dirty))));
  if(S.debt&&S.debt.boyd>0)h.push(li("Owed to Boyd",esc($$(S.debt.boyd))));
  if(S.debt&&S.debt.fav)h.push(li("A favour owed","Boyd"));
  if(S.band&&!S.band.verdict)h.push(li("A band is open",esc((S.band.lo||"?")+"–"+(S.band.hi||"?"))));
  if(S.desc)h.push(li("Hull description","Active"));
  if(S.desc&&S.c==="mia"&&typeof respray==="function"){
    const cost=typeof RK==="function"?RK("costs").respray:1800;
    h.push(`<div class="ph-card"><div class="ph-card-h"><b>River yard respray</b><span>${esc($$(cost))} dirty</span></div><p>Clears your hull description overnight and drops heat.</p><div class="ph-btns"><button type="button" class="mini${S.dirty>=cost?" hot":""}"${S.dirty<cost?" disabled":""} data-x="${xa(()=>{if(respray())note("Ski resprayed · description cleared")})}">Respray ski</button></div></div>`);
  }
  if(S.dirty>0&&typeof wash==="function"&&typeof RK==="function"){
    const W=RK("money").wash,k6=typeof K6==="function"?K6():{wash:{}};
    const fronts=[
      {id:"bay7",lab:"Bay 7 invoices",sub:"25% cut · +heat, +case",ok:S.c==="mia"||flagOn("mia_yanet_met")||!!S.pp.yanet},
      {id:"yoyi",lab:"Yoyi royalties",sub:"20% cut · clean",ok:!!(S.pp.yoyi&&S.pp.yoyi.b>=(W.yoyi.bond||50))},
      {id:"vos",lab:"VOS fund",sub:"10% cut · paper trail",ok:!!(S.spon&&S.spon.vos)||flagOn("mia_vos_clean")}
    ];
    const rows=fronts.filter(f=>f.ok).map(f=>{
      const left=Math.max(0,W.cap-((k6.wash||{})[f.id+"|"+S.leg]||0));
      const amt=Math.min(S.dirty,left,2500);
      return `<div class="pl-r"><span><b>${esc(f.lab)}</b><small>${esc(f.sub+(left?" · "+$$(left)+" cap left":" · maxed this leg"))}</small></span><button type="button" class="mini${amt>0?" hot":""}"${amt<=0?" disabled":""} data-x="${xa(()=>{const net=wash(f.id,amt);if(net)note($$(net)+" clean")})}">${amt>0?"Wash "+$$(amt):"Maxed"}</button></div>`;
    });
    if(rows.length)h.push(`<p class="sec-h ph-sec">Clean the bag</p>`+rows.join(""));
  }
  return h.join("")||`<p class="fine">Nothing on it. Keep it that way.</p>`;
}
function appLionel(){
  return `<p class="li">Lionel. Lawyer. Picks up on the second ring.</p>`+
    (HOOK.lionel?`<button type="button" class="go" data-x="${xa(()=>{phoneLeave3d();HOOK.lionel()})}">Call Lionel</button>`:`<p class="fine">He'll call you if it comes to that.</p>`);
}
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t||t.dataset.app==null||!S)return;
  if(HOOK.isOpen())return;
  PHAPP=t.dataset.app==="close"?null:t.dataset.app;
  if(t.id==="phone")PHAPP="";
  snd("tick");render();
});
// ---------- the map and the Tour route ----------
// Joined into tour.js at //@map (docs/tour/tech.md 4.12; GDD 9.2). The Map tab draws the town from its city.json map spec
// (400 wide, h tall: water and land shapes, each place at its map:[x, y]), with the faces of who is at each place this
// slot, a marker where a beat waits, and patrol markers at two or more light bars in Miami and the US towns. A place
// without map coordinates is laid out on the spec's grid (cols and rows), or on a plain grid when there is no spec.
// Tapping a place moves you there (the kernel's go, through data-go) and switches to Here.
// The Tour tab is the season as a vertical route of legs with your results, the standings, the rivals' cards and the next
// round; race.js and rivals.js (K5) fill in what they own (S.tab, S.rv), and until then the tab says what is still to come.

// Real towns by pack code, for legs whose pack is not loaded yet.
const TOWNS={mia:"Miami",doh:"Doha",pat:"Pattaya",cay:"Grand Cayman",dab:"Daytona Beach",olb:"Olbia",gyr:"Győr",tob:"Lake Toba",hav:"Lake Havasu"};
const townName=c=>((PK[c]||{}).city||{}).n||TOWNS[c]||String(c||"").toUpperCase();

function mapSpots(){
  const M=CITY0.map||{},ids=Object.keys(L),W=400,H=M.h||Math.max(360,Math.ceil(ids.length/3)*140);
  const cols=arr(M.cols).length>1?M.cols:[0,133,267,400],rows=arr(M.rows).length?M.rows:Array.from({length:Math.ceil(ids.length/3)},(_,i)=>70+i*130);
  const free=[];for(const y of rows)for(let c=0;c<cols.length-1;c++)free.push([(cols[c]+cols[c+1])/2,y]);
  const used=new Set(ids.filter(id=>Array.isArray(L[id].map)).map(id=>L[id].map.join(",")));
  let fi=0;const spot={};
  for(const id of ids){
    if(Array.isArray(L[id].map)){spot[id]=L[id].map;continue}
    while(fi<free.length&&used.has(free[fi].join(",")))fi++;
    spot[id]=free[fi++]||[60+(fi%3)*140,60+Math.floor(fi/3)*130];
  }
  return {W,H,spot,M};
}
function mapView(){
  const {W,H,spot,M}=mapSpots(),n=lightOf({})==="night";
  const shapes=arr(M.water).map(r=>`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="10" class="wtr"/>`).join("")+
    arr(M.land).map(p=>Array.isArray(p[0])?`<polygon points="${p.map(q=>q.join(",")).join(" ")}" class="lnd"/>`:`<rect x="${p[0]}" y="${p[1]}" width="${p[2]}" height="${p[3]}" class="lnd"/>`).join("");
  // roads: a line from each place to the next, so the town reads as one place
  const ids=Object.keys(L);
  const roads=ids.slice(1).map((id,i)=>{const a=spot[ids[i]],b=spot[id];return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/>`}).join("");
  const patrol=lightBars()>=2&&(S.c==="mia"||isUS(S.c))?patrols(spot):"";
  const waits=new Set(ids.filter(id=>id!==S.at&&placeActs(id).some(a=>a.id&&a.hot>=2)));
  const pins=ids.map(id=>{const [x,y]=spot[id],ppl=HOOK.present(id),me=id===S.at;
    const dg=!me&&typeof dGate==="function"?dGate(id):null;
    const bn=!me&&typeof banAt==="function"?banAt(id):null;
    const why=dg?dg.why:bn?(bn.by&&P[bn.by]?P[bn.by].n+"'s word":"House rules"):"";
    const closed=!!why;
    const lab=me?"You are here: "+L[id].n:closed?L[id].n+", closed: "+why:"Go to "+L[id].n;
    // Near the left or right edge the label hangs inward from the dot, near the foot it goes above it, so no name is cut
    // off or squeezed to a letter a line. A pin on the right is placed from the right edge, so its box grows leftward.
    const fx=x/W,side=fx<.18?" l":fx>.82?" r":"",up=y/H>.9?" up":"";
    const pos=side===" r"?`right:${((1-fx)*100).toFixed(2)}%`:`left:${(fx*100).toFixed(2)}%`;
    return `<button type="button" class="pin${side}${up}${me?" me":""}${closed?" closed":""}${waits.has(id)?" wait":""}" ${me?"disabled":`data-go="${esc(id)}"`} aria-label="${esc(lab)}" style="${pos};top:${(y/H*100).toFixed(2)}%">`+
      `<i class="dot"></i><span class="pn">${esc(L[id].n)}</span>${ppl.length?`<span class="pf">${ppl.slice(0,3).map(k=>faceStub(k,pp(k).mood,22)).join("")}${ppl.length>3?`<em>+${ppl.length-3}</em>`:""}</span>`:""}</button>`}).join("");
  return `<p class="eyebrow">${esc(townName(S.c))} · ${esc(slotName(S.sl))}</p><div class="map${n?" night":""}" id="map" style="aspect-ratio:${W}/${H}">`+
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><rect width="${W}" height="${H}" class="bgm"/>${shapes}<g class="rd">${roads}</g>${patrol}</svg>${pins}</div>`+
    `<p class="fine">Moving takes no time. Who is where changes with the hour.</p>`;
}
// Patrol markers near two or three places, moved each slot.
function patrols(spot){
  const q=krng(S.dn*7+S.sl+1),ids=Object.keys(spot),n=Math.min(ids.length,1+lightBars()-1);
  let s="";for(let i=0;i<n;i++){const [x,y]=spot[ids[Math.floor(q()*ids.length)]];s+=`<g class="cop" transform="translate(${(x+18+q()*20).toFixed(0)} ${(y-26).toFixed(0)})"><rect x="-10" y="-5" width="20" height="10" rx="3"/><rect x="-6" y="-8" width="5" height="3" class="b1"/><rect x="1" y="-8" width="5" height="3" class="b2"/></g>`}
  return s;
}

// ---------- the Tour tab ----------
const ORD=n=>n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th");
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const dateOf=dn=>{const d=new Date(Date.parse(((T&&T.epoch)||"2026-11-01")+"T00:00:00Z")+dn*864e5);return MON[d.getUTCMonth()]+" "+d.getUTCDate()};
function tourView(){
  const h=[],L0=legs();
  // the next round
  const nx=L0.slice(S.li).find(g=>g.kind==="race"&&!(S.res[g.id]&&S.res[g.id].done));
  if(nx)h.push(`<div class="card"><p class="eyebrow">Next round${nx.stop!=null?" · Round "+(nx.stop+1):""}</p><h2 class="big">${esc(townName(nx.c))}</h2>`+
    `<p class="li">${esc(daysToLine())} days to the start line${nx.site?" · "+esc(nx.site):""}${nx.cond?" · "+esc(nx.cond):""}</p>`+
    (S.worth&&S.worth.leg===nx.id?`<p class="li">${esc(S.worth.text||"")}</p>`:"")+`</div>`);
  // the route
  h.push(`<div class="route" id="route">${L0.filter(g=>g.kind!=="epi").map((g,i)=>{const idx=L0.indexOf(g),st=idx<S.li?"done":idx===S.li?"now":"next",r=S.res[g.id]||{};
    const res=r.p?ORD(r.p)+(r.band?" · "+r.band:""):r.done?"Raced":"";
    return `<div class="leg ${st} ${g.kind}"><i></i><div><b>${esc(g.kind==="race"?"Round "+((g.stop||0)+1)+" · "+townName(g.c):"Home · "+townName(g.c))}</b>`+
      `<span>${esc(dateOf(dnOf(g.from)))} – ${esc(dateOf(dnOf(g.from)+(g.days||1)-1))}${res?" · "+esc(res):""}${st==="now"?" · You are here":""}</span></div></div>`}).join("")}</div>`);
  // standings, from race.js (S.tab.rows: [{n, pts, me}]) once a weekend has been raced
  const rows=arr(S.tab&&S.tab.rows);
  h.push(`<div class="card"><p class="eyebrow">Standings</p>${rows.length?`<ol class="stand">${rows.slice(0,12).map(rw=>`<li class="${rw.me?"me":""}"><span>${esc(rw.n)}</span><b>${esc(rw.pts)}</b></li>`).join("")}</ol>`:
    `<p class="li">The table starts after the first weekend.</p>`}</div>`);
  // the rivals
  const rv=Object.keys(P).filter(k=>P[k].c==="tr"&&(P[k].rival||P[k].num||S.rv[k]));
  if(rv.length)h.push(`<div class="cards">${rv.map(k=>{const v=S.rv[k]||{g:0,r:0,h2h:[0,0]};
    return `<div class="pc">${faceStub(k,pp(k).mood,46)}<div class="pc-t"><b>${esc(P[k].n)}${P[k].num?" #"+esc(P[k].num):""}</b><span>Grudge ${Math.round(v.g||0)} · Respect ${Math.round(v.r||0)}</span>`+
      `<span>Head to head ${arr(v.h2h)[0]||0}–${arr(v.h2h)[1]||0}</span></div></div>`}).join("")}</div>`);
  return h.join("");
}
// ---------- drawn stand-ins ----------
// Joined into tour.js at //@kinds (docs/tour/tech.md 1.3, 4.11). Until a photograph exists (photo.js, P3, lays them over
// these), every picture in the story is drawn here: one 3:4 scene per kind of place (pits, shop, home, hotel, eat, bar,
// club, beach, water, street...) and per travel set (the gate, the plane, the motel, the hauler...), by day or by night,
// plus the drawn panels that never get a photograph (a phone, a ring, a video call, black, the handlebars, an insert,
// the kiss and the morning). Faces are faceStub: initials on the pack's accent, with the mood as the ring's colour.
// Every drawing is an inline SVG with a 300 by 400 view box, scaled to cover its box, so it crops like a photograph.
// The accent is the CSS variable --accent (set by the pack), used through the class "ac" so a town recolours itself.

let KSEQ=0;
// A tiny seeded random, so the same place is drawn the same way every time.
const krng=s=>{let x=(s|0)||1;return ()=>((x=Math.imul(x^x>>>15,2246822519)^Math.imul(x^x>>>13,3266489917),(x>>>0)%10007)/10007)};
const khash=s=>{let h=7;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
// The light a panel is drawn in: its own, else the slot's (Evening and Night are night, as the kits are, tech 5.3).
const lightOf=(pn={})=>pn.light||(S&&S.sl>=2?"night":"day");

// The defs every drawing shares: the sky, the water, two glows and a soft vignette. u keeps the ids unique in the page.
function kdefs(u,n){
  const sky=n?["#050a18","#16233d"]:["#7cc6e0","#e8f2ee"],sea=n?["#0b1d30","#03070d"]:["#2a8aa0","#0d3f52"];
  const rad=(id,c,o)=>`<radialGradient id="${u}${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  return `<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>`+
    `<linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sea[0]}"/><stop offset="1" stop-color="${sea[1]}"/></linearGradient>`+
    rad("y","#ffd27a",.6)+rad("c","#bfe8ff",.5)+rad("a","#fff",.35)+
    `<radialGradient id="${u}v" cx=".5" cy=".42" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>`;
}
// Pieces the scenes are built from.
const K={
  sky:(u,h=400)=>`<rect width="300" height="${h}" fill="url(#${u}k)"/>`,
  sea:(u,y)=>`<rect y="${y}" width="300" height="${400-y}" fill="url(#${u}w)"/><path d="M20 ${y+14}h40M120 ${y+22}h60M220 ${y+12}h50M60 ${y+40}h70M190 ${y+52}h80" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>`,
  stars:(n,seed)=>{if(!n)return "";const q=krng(seed);let t="";for(let i=0;i<26;i++)t+=`<circle cx="${(q()*300).toFixed(0)}" cy="${(q()*120).toFixed(0)}" r="${(.4+q()*.9).toFixed(1)}" fill="#fff" opacity="${(.3+q()*.6).toFixed(2)}"/>`;return t},
  skyline:(y,c,seed,n)=>{const q=krng(seed);let x=0,t="",w="";while(x<300){const bw=14+q()*30,bh=20+q()*70;t+=`<rect x="${x.toFixed(0)}" y="${(y-bh).toFixed(0)}" width="${bw.toFixed(0)}" height="${bh.toFixed(0)}"/>`;
      if(n)for(let i=0;i<4;i++)if(q()<.5)w+=`<rect x="${(x+3+q()*(bw-6)).toFixed(0)}" y="${(y-bh+5+q()*(bh-10)).toFixed(0)}" width="2" height="3"/>`;x+=bw+2}
    return `<g fill="${c}">${t}</g>`+(w?`<g fill="#ffd88a" opacity=".8">${w}</g>`:"")},
  lamp:(u,x,y,r=40,c="y")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}${c})"/><circle cx="${x}" cy="${y}" r="3" fill="#fff4d6"/>`,
  palm:(x,y,s=1,c="#14281c")=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-3 0q4-60 10-110h4q-4 50-8 110z"/><path d="M8-110q-40-6-60 18q30-14 60-14zM8-110q40-8 62 14q-30-12-62-10zM8-110q-10-30-40-40q26 16 40 42zM8-110q14-30 42-36q-26 14-40 38z"/></g>`,
  boat:(x,y,s=1,c="#e9e6dc")=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 0h80l-10 12h-62z" fill="${c}"/><path d="M-20 0v-12h26l8 12z" fill="${c}" opacity=".85"/><path d="M-38 12h76" stroke="#000" stroke-opacity=".25"/></g>`,
  ski:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 0q4-14 30-18h70q20 2 26 14l-6 6h-114z" fill="#e8ecef"/><path d="M-40-16h60l-6 8h-52z" class="ac"/><path d="M10-18l10-16h6l-6 16z" fill="#2b3036"/><path d="M-50 8h104" stroke="#2b3036" stroke-width="4"/><path d="M-40 8l-8 30M40 8l8 30" stroke="#55606a" stroke-width="4"/></g>`,
  canopy:(x,y,w)=>`<g><path d="M${x} ${y}l${w/2} -26l${w/2} 26z" class="ac"/><path d="M${x} ${y}h${w}" stroke="#fff" stroke-opacity=".5"/><path d="M${x+4} ${y}v40M${x+w-4} ${y}v40" stroke="#c9ced3" stroke-width="2"/></g>`,
  table:(x,y,w=70)=>`<g><ellipse cx="${x}" cy="${y}" rx="${w/2}" ry="${w/8}" fill="#e9e3d6"/><path d="M${x} ${y+4}v34" stroke="#3a332c" stroke-width="4"/><path d="M${x-w/2-14} ${y+6}v30M${x+w/2+14} ${y+6}v30" stroke="#4a3f35" stroke-width="5"/></g>`,
  floor:(y,c)=>`<rect y="${y}" width="300" height="${400-y}" fill="${c}"/>`,
  window:(u,x,y,w,h,n,seed)=>`<clipPath id="${u}c${x}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${u}c${x})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${u}k)"/>${K.stars(n,seed)}${K.skyline(y+h,n?"#0b1222":"#7d8ea8",seed,n)}</g>`+
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#1d2228" stroke-width="6"/><path d="M${x+w/2} ${y}v${h}" stroke="#1d2228" stroke-width="3"/>`,
  bulbs:(u,y,seed)=>{const q=krng(seed);let t=`<path d="M0 ${y}q75 20 150 0t150 0" stroke="#2a2a2a" fill="none"/>`;for(let i=0;i<16;i++){const x=i*19+6;t+=`<circle cx="${x}" cy="${(y+10*Math.sin(x/300*Math.PI*2)).toFixed(1)}" r="2.6" fill="${q()<.5?"#ffd88a":"#ffe9b8"}"/>`}return t},
  beams:()=>`<g opacity=".55"><path d="M150 0L60 400h40z" class="ac"/><path d="M150 0L220 400h50z" fill="#8a5cff"/><path d="M150 0L10 260v30z" fill="#ff4fa3"/><path d="M150 0L300 220v40z" class="ac"/></g>`,
};
const kwrap=(u,n,body,dim)=>`<svg class="kart" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${kdefs(u,n)}${body}`+
  `${dim?`<rect width="300" height="400" fill="#04060f" opacity="${dim}"/>`:""}<rect width="300" height="400" fill="url(#${u}v)"/></svg>`;

// The place kinds, and the travel sets as the kind they look like. Anything unknown is drawn as the street.
const KALIAS={venue:"pits",paddock:"pits",garage:"shop",work:"shop",yard:"shop",techbay:"shop",hauler:"hauler",box:"hauler",house:"home",stay:"home",
  apartment:"home",cafe:"eat",restaurant:"eat",food:"eat",lounge:"bar",party:"club",marina:"water",dock:"water",harbour:"water",harbor:"water",
  pier:"water",river:"water",lake:"water",market:"street",souq:"street",square:"street",church:"street",office:"office",precinct:"office",
  teamhotel:"hotel",lobby:"hotel",crewmotel:"motel",niceplace:"balcony",meeting:"tent",medtent:"tent",grandstand:"pits",boat:"water",studio:"club"};
function kindScene(kind,n,seed){
  const u="k"+(++KSEQ),k=KALIAS[kind]||kind,q=krng(seed),warm=n?"#2b2118":"#cdb79a";
  let b="",dim=0;
  switch(k){
    case "pits":
      b=K.sky(u)+K.stars(n,seed)+K.skyline(205,n?"#0d1526":"#93a3b6",seed,n)+K.sea(u,205)+`<rect y="250" width="300" height="150" fill="${n?"#26292e":"#b9b2a4"}"/>`+
        K.canopy(10,262,90)+K.canopy(110,256,80)+K.canopy(200,262,90)+K.ski(150,350,1.3)+(n?K.lamp(u,60,236,60)+K.lamp(240,240,60):"");break;
    case "shop":case "hauler":
      b=`<rect width="300" height="400" fill="${n?"#1c2228":"#59626a"}"/>`+(k==="shop"?K.window(u,40,60,220,170,n,seed)+`<path d="M40 60h220v40H40z" fill="#3b434a"/>${Array.from({length:6},(_,i)=>`<path d="M40 ${64+i*6}h220" stroke="#2a3036"/>`).join("")}`:
        `<rect x="20" y="40" width="260" height="190" fill="#2f363d"/>${Array.from({length:40},()=>`<rect x="${(30+q()*240).toFixed(0)}" y="${(50+q()*170).toFixed(0)}" width="3" height="${(10+q()*16).toFixed(0)}" fill="#9aa4ad"/>`).join("")}`)+
        K.floor(250,n?"#30363c":"#8c8f8f")+K.ski(150,320,1.5)+`<path d="M150 0v30" stroke="#111"/><path d="M130 30h40l-6 8h-28z" fill="#e8e3d0"/>`+K.lamp(u,150,40,n?90:50,"c");break;
    case "home":
      b=`<rect width="300" height="400" fill="${n?"#2a2420":"#e8dcc6"}"/>`+K.window(u,170,70,100,130,n,seed)+K.stars(0)+K.floor(270,n?"#3a2a1e":"#a77b52")+
        `<path d="M20 250h150a12 12 0 0 1 12 12v40H8v-40a12 12 0 0 1 12-12z" fill="#b7684a"/><rect x="26" y="232" width="138" height="24" rx="10" fill="#c97b5a"/><rect x="40" y="238" width="26" height="20" rx="6" class="ac"/>`+
        `<path d="M250 270c0-30 14-40 14-70m0 70c0-24-10-34-16-50" stroke="#3f8f4f" stroke-width="7" fill="none"/><rect x="238" y="268" width="30" height="24" fill="#c46a3a"/>`+K.lamp(u,40,200,n?70:30);dim=n?.15:0;break;
    case "hotel":
      b=`<rect width="300" height="400" fill="${n?"#1e1a16":"#efe7da"}"/>`+K.window(u,20,40,260,170,n,seed)+`<path d="M20 40v170M107 40v170M193 40v170M280 40v170" stroke="#2c2620" stroke-width="5"/>`+
        K.floor(250,n?"#2c2824":"#d6d0c4")+`<path d="M0 300l300-20M0 340l300-30M0 390l300-40" stroke="#00000018"/><rect x="40" y="250" width="120" height="40" fill="#4a3a2c"/><rect x="36" y="244" width="128" height="8" class="ac"/>`+
        `<rect x="210" y="200" width="20" height="60" rx="8" fill="#2f6b4a"/><rect x="204" y="256" width="32" height="30" fill="#6b5844"/>`+(n?K.lamp(u,100,230,80):"");break;
    case "motel":
      b=`<rect width="300" height="400" fill="${n?"#1d1e22":"#cfc6b4"}"/>`+`<rect x="30" y="60" width="120" height="100" fill="${n?"#f2a64a":"url(#"+u+"k)"}" opacity="${n?.55:1}"/>${Array.from({length:9},(_,i)=>`<path d="M30 ${66+i*11}h120" stroke="#2a2a2a" stroke-width="3"/>`).join("")}`+
        `<rect x="40" y="150" width="60" height="24" fill="#c9c4b6"/>`+K.floor(270,n?"#2a2a30":"#7b6f62")+`<rect x="150" y="220" width="150" height="80" fill="#e6e2d8"/><rect x="150" y="210" width="150" height="16" fill="#b9b1a2"/><rect x="40" y="300" width="70" height="40" rx="6" class="ac"/>`;dim=n?.2:0;break;
    case "balcony":
      b=K.sky(u)+K.stars(n,seed)+K.sea(u,190)+`${Array.from({length:4},(_,i)=>K.boat(40+i*70+q()*20,210+q()*30,.3+q()*.2,n?"#1b2433":"#f4f1e8")).join("")}`+
        `<rect y="290" width="300" height="110" fill="${n?"#2a2420":"#d8cbb4"}"/><path d="M0 260h300" stroke="#e8e4dc" stroke-width="4"/>${Array.from({length:16},(_,i)=>`<path d="M${i*20+6} 260v30" stroke="#e8e4dc" stroke-width="2"/>`).join("")}`+
        `<path d="M0 0q30 140 10 300H0z" fill="#efe9dd" opacity=".8"/><path d="M60 300v-50h40v50M200 300v-50h40v50" stroke="#a37b4e" stroke-width="5" fill="none"/>`+(n?`<path d="M150 255l-4-16h8z" fill="#e8f1ff" opacity=".7"/>`:"");break;
    case "hallway":
      b=`<rect width="300" height="400" fill="${n?"#1b1814":"#cdbfa7"}"/><path d="M0 0l120 150h60L300 0zM0 400l120-150h60l120 150z" fill="${n?"#2a221a":"#a68e6a"}"/><rect x="120" y="150" width="60" height="100" fill="${n?"#0c2a18":"#e8e0cc"}"/>`+
        `${[30,70].map((x,i)=>`<path d="M${x} ${40+i*50}v${300-i*100}" stroke="#4a3a2a" stroke-width="${10-i*4}"/>`).join("")}`+(n?`<rect x="140" y="160" width="20" height="8" fill="#2bd46a"/>`+K.lamp(u,150,200,40,"c"):"");break;
    case "eat":
      b=K.sky(u)+K.stars(n,seed)+K.skyline(200,n?"#0d1526":"#93a3b6",seed,n)+K.sea(u,200)+`<rect y="240" width="300" height="160" fill="${n?"#2a2622":"#c9b89a"}"/>`+
        `<path d="M0 70h300v40H0z" class="ac"/>${Array.from({length:8},(_,i)=>`<path d="M${i*40} 70h20v40h-20z" fill="#fff" opacity=".7"/>`).join("")}<path d="M0 110q15 14 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0" fill="#fff" opacity=".7"/>`+
        K.table(80,300)+K.table(220,310)+(n?K.bulbs(u,130,seed)+K.lamp(u,80,280,50)+K.lamp(u,220,290,50):"");break;
    case "bar":
      b=`<rect width="300" height="400" fill="#1d1410"/><rect y="40" width="300" height="160" fill="#2a1d16"/>${Array.from({length:3},(_,r)=>Array.from({length:12},(_,i)=>`<rect x="${14+i*24}" y="${60+r*44}" width="8" height="${22+q()*8}" rx="2" fill="${["#8a2f3c","#3f6b4a","#c99a3a","#6a7a9a"][(i+r)%4]}"/>`).join("")).join("")}`+
        `<path d="M0 150h300M0 194h300" stroke="#3a281e" stroke-width="4"/><rect y="250" width="300" height="70" fill="#3b2418"/><rect y="244" width="300" height="10" class="ac"/>`+K.floor(320,"#120c0a")+
        [60,150,240].map(x=>`<path d="M${x} 0v40" stroke="#222"/>${K.lamp(u,x,44,46)}`).join("");break;
    case "club":
      b=`<rect width="300" height="400" fill="#0a0612"/>`+K.beams()+`<g fill="#05030a">${Array.from({length:14},()=>{const x=q()*300,y=300+q()*40;return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="14" ry="${(50+q()*20).toFixed(0)}"/><circle cx="${x.toFixed(0)}" cy="${(y-58).toFixed(0)}" r="11"/>`}).join("")}</g>`+
        K.lamp(u,150,20,90,"a");break;
    case "beach":
      b=K.sky(u)+K.stars(n,seed)+(n?"":`<circle cx="230" cy="90" r="26" fill="#fff6d8" opacity=".9"/>`)+K.sea(u,180)+`<path d="M0 260q150-30 300 0v140H0z" fill="${n?"#3a3428":"#e9d7a8"}"/>`+
        K.boat(90,268,.7)+K.boat(200,262,.5,"#d8e4ea")+K.palm(40,330,1.1)+K.palm(270,320,.9)+(n?`<g>${K.lamp(u,150,320,40)}<path d="M140 330l10-18 10 18z" fill="#ff9a3a"/></g>`:"");break;
    case "water":
      b=K.sky(u)+K.stars(n,seed)+K.skyline(170,n?"#0d1526":"#93a3b6",seed,n)+K.sea(u,170)+K.boat(70,210,.6)+K.boat(240,200,.5,"#d8e4ea")+
        `<path d="M110 400L140 230h20L190 400z" fill="${n?"#3a2a1d":"#8a6a4a"}"/>${Array.from({length:12},(_,i)=>{const t=i/11,y=230+t*170;return `<path d="M${140-t*30} ${y}h${20+t*60}" stroke="#2c2018" stroke-width="${1+t*2}"/>`}).join("")}`+
        (n?K.lamp(u,140,226,50):"");break;
    case "office":
      b=`<rect width="300" height="400" fill="${n?"#22262a":"#9aa09a"}"/>`+K.window(u,30,50,140,110,n,seed)+`${Array.from({length:10},(_,i)=>`<path d="M30 ${54+i*10}h140" stroke="#c8ccc4" stroke-width="2"/>`).join("")}`+
        K.floor(270,n?"#2a2e30":"#5a5e58")+`<rect x="40" y="240" width="220" height="14" fill="#6b5a44"/><rect x="40" y="254" width="220" height="60" fill="#5a4a38"/><rect x="200" y="60" width="70" height="170" fill="#6e7468"/>`+K.lamp(u,150,10,80,"c");break;
    case "gate":
      b=K.sky(u)+K.stars(n,seed)+`<path d="M0 230h300" stroke="#4a5058"/><g fill="${n?"#cfd6de":"#f4f6f8"}"><path d="M40 220h180l30-12h-200z"/><path d="M120 214l40-40h14l-20 40z"/><path d="M200 212l20-26h10l-10 26z"/></g>`+
        `<rect y="230" width="300" height="20" fill="${n?"#1e2228":"#9aa0a6"}"/>${[0,75,150,225].map(x=>`<path d="M${x} 0v260" stroke="#2a3038" stroke-width="5"/>`).join("")}<path d="M0 260h300" stroke="#2a3038" stroke-width="6"/>`+
        K.floor(260,n?"#24282e":"#c2c6ca")+`${Array.from({length:6},(_,i)=>`<rect x="${20+i*46}" y="320" width="38" height="16" rx="4" fill="#3c4650"/><rect x="${20+i*46}" y="300" width="38" height="20" rx="4" fill="#4a5560"/>`).join("")}`;break;
    case "plane":
      b=`<rect width="300" height="400" fill="#d9dcdf"/><rect x="50" y="60" width="200" height="270" rx="90" fill="#bfc4c9"/><g><clipPath id="${u}p"><rect x="66" y="78" width="168" height="234" rx="78"/></clipPath>`+
        `<g clip-path="url(#${u}p)">${K.sky(u)}${K.stars(n,seed)}${n?`<g fill="#ffcf7a">${Array.from({length:40},()=>`<circle cx="${(66+q()*168).toFixed(0)}" cy="${(250+q()*60).toFixed(0)}" r="1"/>`).join("")}</g>`:`<path d="M60 250q60-20 120 0t120 0v80H60z" fill="#fff"/>`}`+
        `<path d="M66 230l168-40v14l-168 50z" fill="${n?"#3a3f48":"#e9ecef"}"/>${n?`<circle cx="226" cy="196" r="4" fill="#ff3b3b"/>`:""}</g></g>`;dim=n?.1:0;break;
    case "truckcab":
      b=K.sky(u)+K.stars(n,seed)+`<path d="M0 230h300v170H0z" fill="${n?"#141820":"#7a7f6a"}"/><path d="M130 230h40l80 170H50z" fill="#2c2f36"/><path d="M150 240v12M150 270v18M150 310v26" stroke="#e8c84a" stroke-width="4"/>`+
        `<path d="M0 0h300v40q-150-20-300 0zM0 300q150-30 300 0v100H0z" fill="#16181c"/><circle cx="90" cy="350" r="40" fill="none" stroke="#2c2f36" stroke-width="10"/>`+(n?K.lamp(u,150,250,60,"a"):"");break;
    case "tent":
      b=`<rect width="300" height="400" fill="${n?"#1e2226":"#e9eef0"}"/><path d="M0 0l150 70L300 0v40L150 110 0 40z" class="ac" opacity=".85"/>`+K.floor(270,n?"#2a2e32":"#bfc3c2")+
        `${Array.from({length:3},(_,r)=>Array.from({length:6},(_,i)=>`<path d="M${30+i*44} ${300+r*28}h24v-18" stroke="#4a5058" stroke-width="3" fill="none"/>`).join("")).join("")}<rect x="60" y="200" width="180" height="12" fill="#9aa0a6"/>`;break;
    case "pontoon":
      b=K.sky(u)+K.stars(n,seed)+K.sea(u,190)+`<g>${[60,140,230].map(x=>`<circle cx="${x}" cy="${215+q()*10}" r="6" class="ac"/>`).join("")}</g><path d="M0 300h300v100H0z" fill="${n?"#2a2e30":"#c9ccc8"}"/>`+
        `${Array.from({length:8},(_,i)=>`<path d="M${i*40} 300v100" stroke="#00000022"/>`).join("")}`;break;
    default:
      b=K.sky(u)+K.stars(n,seed)+K.skyline(260,n?"#141c2e":"#8c96a8",seed,n)+`<path d="M0 260h300v140H0z" fill="${n?"#1e2024":"#9b9488"}"/>`+K.palm(50,300,1)+K.palm(250,290,.8)+
        (n?K.bulbs(u,180,seed)+K.lamp(u,150,250,60):"")+`<path d="M120 400l20-140h20l20 140z" fill="${warm}" opacity=".35"/>`;
  }
  return kwrap(u,n,b,dim);
}
// What a backdrop reference is drawn as: its place's kind (looked up in its pack), a travel set by its id, or the street.
function bgKind(x){
  const b=typeof HOOK.bg==="function"?HOOK.bg(x):null;
  if(b&&b.kind==="place"){const pl=(((PK[b.c]||{}).city||{}).places||{})[b.id]||{};return {kind:pl.kind||"street",dim:!!pl.dim,n:b.n,id:b.c+":"+b.id}}
  if(b&&b.kind==="set")return {kind:b.id,n:b.n,id:"tr:"+b.id};
  if(b&&b.kind==="black")return {kind:"black"};
  const at=x&&L[x];return at?{kind:at.kind||"street",dim:!!at.dim,n:at.n,id:x}:{kind:"street",n:"",id:String(x||"")};
}
// The drawn picture of a backdrop in a light.
function drawBg(x,light){
  const b=bgKind(x);if(b.kind==="black")return `<svg class="kart" viewBox="0 0 300 400" aria-hidden="true"><rect width="300" height="400" fill="#000"/></svg>`;
  return kindScene(b.kind,light==="night"||light==="dim",khash(b.id));
}

// ---------- faces ----------
// faceStub: a round chip with the person's initials on the accent, the ring in the colour of their mood. P3's photo.js
// may lay a portrait over it (HOOK.face). The player has no face. o.vc marks the video call's face, which for a ♥ role is
// their video-call portrait rather than the anchor (tech 4.11 vc).
const MOODC={up:"#ffd166",flat:"#cfd8dc",down:"#6c8ca8",cold:"#8fb3ff"};
const initials=k=>{const n=(P[k]&&(P[k].full||P[k].n))||String(k||"?");const w=n.replace(/[^\p{L}\s'-]/gu,"").split(/\s+/).filter(Boolean);
  return ((w[0]||"?")[0]+(w.length>1?w[w.length-1][0]:"")).toUpperCase()};
function faceSvg(k,mood="flat"){
  const q=(P&&P[k])||{}, u="f"+(++KSEQ), h=khash(String(k||"?")), r=krng(h||7);
  const fem=typeof castOfK==="function"&&q.cast?castOfK(k)==="w":q.g==="she", role=String(q.role||"").toLowerCase();
  const isRacer=/rival|racer|rider|freestyle|champion/.test(role)||q.ri!=null;
  const isWrench=/mechanic|wrench|crew chief|fabricator|hull|shop/.test(role);
  const isMusic=/music|rapper|dj|producer|singer|club|artist/.test(role)||k==="lux"||k==="yoyi";
  const isMedia=/photo|press|host|media|journalist|promoter|agent/.test(role);
  const skins=["#e7bc98","#d49f77","#b57c56","#8a5638","#dfb08a","#c48a62"];
  const hairs=["#1a1513","#382418","#5e3d22","#121318","#7c4324","#a68b67"];
  const shirts=["#265f8f","#b84c37","#227b6c","#6c4a82","#b87a2e","#2f4656"];
  const skin=skins[h%skins.length], hair=hairs[(h>>3)%hairs.length];
  const bgAcc=q.col||shirts[(h>>5)%shirts.length];
  const topCol=isWrench?"#2a333d":isMusic?"#20182b":isMedia?"#28303b":shirts[(h>>7)%shirts.length];
  const hs=(h>>2)%3;
  // Hair back layer (for flowing waves / ponytail)
  let hairBack="";
  if(fem&&hs===0)hairBack=`<circle cx="44" cy="18" r="8" fill="${hair}"/><path d="M44 18q9 10 6 24q-6-2-8-14z" fill="${hair}"/>`;
  else if(fem&&hs===1)hairBack=`<path d="M16 26q0-16 16-17t16 17v21q-5 4-9 2l-2-10h-10l-2 10q-4 2-9-2z" fill="${hair}"/>`;
  else if(fem)hairBack=`<path d="M17 27q0-16 15-17t15 17v11q-4 4-8 2v-8h-14v8q-4 2-8-2z" fill="${hair}"/>`;
  // Outfit & role details on shoulders
  let outfit=`<path d="M10 64q3-16 22-17t22 17z" fill="${topCol}"/>`;
  if(isRacer)outfit+=`<path d="M17 52h30l3 5H14z" fill="#eef4f8" opacity=".88"/><path d="M26 47h12v5H26z" fill="${bgAcc}"/>`;
  else if(isWrench)outfit+=`<path d="M14 51h11v13H14zM39 51h11v13H39z" fill="#1b222a" opacity=".7"/>`;
  else if(isMusic)outfit+=`<path d="M24 49q8 8 16 0" stroke="#f0c85a" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  else if(isMedia)outfit+=`<path d="M24 48l8 12l8-12" stroke="#dce4ec" stroke-width="2" fill="none"/>`;
  // Hair crown / cap
  let hairFront=`<path d="M19 28q2-15 13-16t13 16q-3-7-13-7t-13 7z" fill="${hair}"/>`;
  if(fem&&hs===1)hairFront=`<path d="M18 30q2-16 14-17t14 17q-5-8-14-7t-14 7z" fill="${hair}"/>`;
  else if(!fem&&hs===2&&!isWrench)hairFront=`<path d="M19 27q0-14 13-15t13 15q-3-5-13-5t-13 5z" fill="${hair}"/><ellipse cx="32" cy="14" rx="11" ry="4.5" fill="${hair}"/>`;
  const cap=(isWrench||(!fem&&r()<.24))?`<path d="M18 24q2-12 14-12t14 12z" fill="${topCol}"/><path d="M17 24q15-4 32 0q-2 3-16 2t-16-2z" fill="#13171d"/>`:"";
  const phones=isMusic?`<path d="M17 30q0-16 15-16t15 16" stroke="#181c24" stroke-width="3" fill="none"/><rect x="14" y="25" width="4.5" height="10" rx="2" fill="${bgAcc}"/><rect x="45.5" y="25" width="4.5" height="10" rx="2" fill="${bgAcc}"/>`:"";
  // Eyes or sunglasses
  const shades=isRacer||(isMusic&&!fem)||r()>.76;
  let eyes="";
  if(shades){
    eyes=`<rect x="20" y="27" width="10.5" height="5.2" rx="2" fill="#10151c"/><rect x="33.5" y="27" width="10.5" height="5.2" rx="2" fill="#10151c"/>`+
      `<path d="M30.5 29h3M20 27.6h10.5M33.5 27.6h10.5" stroke="${bgAcc}" stroke-width="1.1"/>`+
      `<path d="M22 28.5l2.5 2M35.5 28.5l2.5 2" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>`;
  }else{
    const bY=mood==="up"?25.2:mood==="down"?26.4:25.8;
    const bL=mood==="cold"?"M21 26.2l8 .9":mood==="down"?"M21 27.4l8-1.5":"M21 "+bY+"q4-1.6 8 0";
    const bR=mood==="cold"?"M43 26.2l-8 .9":mood==="down"?"M43 27.4l-8-1.5":"M43 "+bY+"q-4-1.6-8 0";
    eyes=`<path d="${bL}" stroke="${hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`+
      `<path d="${bR}" stroke="${hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`+
      `<circle cx="25.5" cy="30" r="2.1" fill="#15181d"/><circle cx="38.5" cy="30" r="2.1" fill="#15181d"/>`+
      `<circle cx="26.2" cy="29.3" r=".7" fill="#fff"/><circle cx="39.2" cy="29.3" r=".7" fill="#fff"/>`;
  }
  const mouth=mood==="up"?`<path d="M26.5 38.2q5.5 4.4 11 0" stroke="#6c362c" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    :mood==="down"?`<path d="M27.5 40.2q4.5-2.8 9 0" stroke="#6c362c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
    :mood==="cold"?`<path d="M27.5 39.2h9" stroke="#6c362c" stroke-width="1.7" fill="none" stroke-linecap="round"/>`
    :`<path d="M27.5 39q4.5 1.8 9 0" stroke="#6c362c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  return `<svg class="face-svg" viewBox="0 0 64 64" aria-hidden="true">`+
    `<defs><radialGradient id="${u}b" cx=".38" cy=".28" r=".8"><stop offset="0" stop-color="${bgAcc}" stop-opacity=".85"/><stop offset="1" stop-color="#0d131d"/></radialGradient></defs>`+
    `<rect width="64" height="64" fill="url(#${u}b)"/>`+
    hairBack+outfit+
    `<rect x="27.5" y="40" width="9" height="10" rx="4" fill="${skin}"/>`+
    `<ellipse cx="32" cy="43" rx="5.5" ry="2.2" fill="#000" opacity=".14"/>`+
    `<ellipse cx="18.5" cy="31" rx="2.5" ry="3.5" fill="${skin}"/><ellipse cx="45.5" cy="31" rx="2.5" ry="3.5" fill="${skin}"/>`+
    `<ellipse cx="32" cy="30.5" rx="${fem?12.2:12.8}" ry="${fem?14.2:14.6}" fill="${skin}"/>`+
    `<path d="M32 31.5v3.2q-1.2.8-2.2.2" stroke="#000" stroke-opacity=".16" stroke-width="1.2" fill="none" stroke-linecap="round"/>`+
    eyes+mouth+hairFront+cap+phones+
    `</svg>`;
}
function faceStub(k,mood="flat",size=44,o){
  const ph=HOOK.face?HOOK.face(k,mood,size,o||null):"";
  return `<span class="face m-${esc(mood)}" style="--s:${size}px;--mc:${MOODC[mood]||MOODC.flat}" aria-hidden="true"><b>${esc(initials(k))}</b>${faceSvg(k,mood)}${ph||""}</span>`;
}

// ---------- the drawn panels ----------
// Panels that are always drawn: what each looks like, as the contents of the picture box. who is the panel's [[k, mood]].
// kit is the sender's kit picture for a phone thread (photo.js, via cut.js), drawn blurred in place of their place's drawing.
// A place behind a phone or a call: its photograph when there is one, else its drawing.
const bgPic=(x,light)=>{const p=placePic(x,light);return p&&HOOK.artHas(p)?HOOK.artImg(p,"pic"):drawBg(x,light)};
function drawPanel(pn,light,kit){
  const n=light==="night"||light==="dim",who=arr(pn.who).filter(w=>w&&P[w[0]]),k=who[0]&&who[0][0],m=(who[0]&&who[0][1])||"flat";
  const u="k"+(++KSEQ);
  switch(pn.kind){
    case "phone":{
      // the thread over the sender's kit where they are now (or the drawing of that place), blurred: the phone in the
      // middle, the message in its bubble (and in the caption band below), and the photo a photo text carries as an inset
      const place=k&&HOOK.where(k)||S.at;
      const w=pn._w,msg=w?[w.cap,...w.say.map(x=>x[1])].filter(Boolean).join(" "):"";
      return `<div class="blur">${kit&&HOOK.artImg(kit,"pic")||bgPic(place,light)}</div><div class="phonef"><div class="ph-top">${k?faceStub(k,m,30):""}<b>${esc(k?P[k].n:"Unknown number")}</b></div>`+
        `<i class="bub l s"></i>${pn.insert?`<div class="bub l pic">${drawInsert(pn.insert)}</div>`:""}${msg?`<p class="bub l txt">${esc(msg)}</p>`:`<i class="bub l"></i>`}</div>`}
    case "ring":
      return `<div class="blur">${bgPic(k&&HOOK.where(k)||S.at,light)}</div><div class="ringf">${k?faceStub(k,m,148):""}<i></i><i></i><i></i></div>`;
    case "vc":
      return `<div class="vcf"><div class="vcin">${drawBg(k&&HOOK.where(k)||S.at,"night")}<div class="vcface">${k?faceStub(k,m,170,{vc:1}):""}</div></div><span class="pip">Camera off</span></div>`;
    case "black":return `<div class="blackf"></div>`;
    case "pov":
      return kwrap(u,n,K.sky(u)+K.stars(n,9)+K.sea(u,170)+`<path d="M-20 400q60-140 170-150q110 10 170 150z" fill="#16181c"/><path d="M20 290q130-40 260 0" stroke="#2b3036" stroke-width="14" fill="none" stroke-linecap="round"/>`+
        `<rect x="10" y="276" width="44" height="26" rx="10" fill="#0c0d10"/><rect x="246" y="276" width="44" height="26" rx="10" fill="#0c0d10"/><rect x="132" y="300" width="36" height="20" rx="4" class="ac"/>`);
    case "insert":return `<div class="insf">${drawInsert(pn.insert||"")}</div>`;
    case "kiss":
      return `<div class="kissf">${k?faceStub(k,m,230):""}</div>`;
    case "morning":
      return kwrap(u,0,`<rect width="300" height="400" fill="#efe2cc"/><rect x="170" y="40" width="110" height="150" fill="url(#${u}k)"/><path d="M170 40h110v150H170z" fill="none" stroke="#c9b494" stroke-width="6"/>`+
        `<path d="M0 260h300v140H0z" fill="#b98a5c"/><g>${[110,180].map(x=>`<path d="M${x-18} 250h36l-4 34h-28z" fill="#f6f2ea"/><path d="M${x+18} 258q14 2 10 14q-4 8-12 6" stroke="#f6f2ea" stroke-width="4" fill="none"/><ellipse cx="${x}" cy="251" rx="18" ry="4" fill="#5a3418"/>`).join("")}</g>`+K.lamp(u,225,110,120,"a"));
    case "card":return `<div class="cardf">${bgPic(pn.bg||S.at,light)}</div>`;
  }
  return drawBg(pn.bg||S.at,light);
}
// An insert from the shared library (tr-i-<id>), drawn as one object on a dark surface under a lamp.
function drawInsert(id){
  const u="k"+(++KSEQ),s=String(id);let o;
  if(/phone|burner/.test(s))o=`<rect x="110" y="170" width="80" height="140" rx="12" fill="#111"/><rect x="118" y="182" width="64" height="112" rx="4" fill="#1f3a4a"/>`;
  else if(/card|contract|receipt|napkin|letter|note/.test(s))o=`<rect x="90" y="200" width="120" height="80" rx="4" fill="#f2efe6" transform="rotate(-8 150 240)"/><path d="M104 226h70M104 240h86M104 254h50" stroke="#b9b2a2" stroke-width="3" transform="rotate(-8 150 240)"/>`;
  else if(/bag|case|cash|money/.test(s))o=`<rect x="80" y="200" width="140" height="90" rx="8" fill="#2a2a2e"/><rect x="128" y="186" width="44" height="18" rx="6" fill="none" stroke="#2a2a2e" stroke-width="6"/><path d="M80 236h140" stroke="#444"/>`;
  else if(/trophy|cup|plate/.test(s))o=`<path d="M110 170h80q0 60-40 70q-40-10-40-70z" fill="#d9b44a"/><rect x="140" y="240" width="20" height="30" fill="#c9a43a"/><rect x="120" y="270" width="60" height="16" fill="#3a2a1a"/>`;
  else if(/coffee|cup|glass|drink/.test(s))o=`<path d="M120 210h60l-6 60h-48z" fill="#f6f2ea"/><ellipse cx="150" cy="211" rx="30" ry="6" fill="#5a3418"/>`;
  else if(/key/.test(s))o=`<circle cx="130" cy="240" r="22" fill="none" stroke="#c9a43a" stroke-width="8"/><path d="M150 240h60M190 240v14M204 240v10" stroke="#c9a43a" stroke-width="8"/>`;
  else o=`<rect x="105" y="200" width="90" height="70" rx="10" class="ac"/>`;
  return kwrap(u,1,`<rect width="300" height="400" fill="#17140f"/><ellipse cx="150" cy="280" rx="140" ry="60" fill="#2a241c"/>`+K.lamp(u,150,230,150,"y")+o);
}
// ---------- photographs ----------
// Joined into tour.js at //@photo (docs/tour/tech.md 4.14, §5, S9, S10, S14, S15). Every picture in the story is drawn by
// kinds.js; this lays photographs over the drawings where they exist. They are made by an image model on the server, once
// each, the first time a screen asks for one or when the server's own filler gets to it (netlify/lib/tourart.mts holds the
// catalog, the prompts and the limits), kept there, and fetched here through Netlify's Image CDN at two shapes: 3:4 at
// 960 x 1280 for panels, kits and places, 1:1 at 256 or 96 for faces. A picture not made yet, not loadable, or switched
// off in You (Drawn) is the drawing, so the story is whole with no connection at all. Nothing here can make a picture
// that is not in the server's catalog, and nothing here splits a key to learn what it is: the pack's tables say.
//
// It plugs into the cutscene player and the screens through HOOK: artHas(key), artMay(key) (true while a picture may still
// come, and asks for it), artImg(key, cls), want(panel, i) (a scene's panels, as it starts), face(k, mood, size, o) (a
// portrait over a face chip; o.vc for the video call's face), kitOf(k, place, light) (the kit behind a phone thread),
// picLate (cut.js's dissolve, called here when pictures arrive) and photoSwitch (the Photos/Drawn switch in You).
//
// Asking (lifted from the old city): what is on screen first, two at a time, then everything else quietly by priority.
// The open scene's pictures (its panels, as it starts, and whatever the panel on screen is waiting for) are a tier of
// their own while the sheet is open, so the everyday wants a render re-ranks never go ahead of them. Nothing is asked
// for, and the server is not polled, before the 18+ answer, while the story is hidden behind a race or free play, with
// Drawn chosen, or offline. Four tries in a row that bring nothing stop the asking for a while. A picture made from a person's portrait
// waits until Dustin has approved (pinned) that portrait, so it is not asked for before then (§5.5).
//
// Castings (S10): cut.js's pickKey takes the entry of a panel's casting map that matches the castings in play now (the
// map is keyed by every two-casting person in the scene's chain, not only those in the panel). A map with no entry for
// them shows the place photo with face chips, never another casting's picture.
//
// Kits (§5.3): a panel with one person in it and no picture of its own (a greeting, a chat line) shows that person's kit
// for the place: the schedule row that puts them there now, in its one light, flat or up, in their casting. A mood with no
// kit (down, cold) is the flat kit with that mood's face chip on it. A traveller has kits only at the pits and the travel
// sets; anywhere else they are a face chip over the place photograph (cut.js's fallback).
//
// The wall (in You) shows every picture made, a pack at a time. With the pin token typed in once (kept as tour.pintoken,
// sent only as x-pin-token to /api/tour-art-pin), each picture gets Approve and Reject, and a pack gets "Approve all shown".

const ART={on:false,ready:{},bad:{},gone:{},seen:{},raw:{},fly:{},tries:{},q:[],rests:{},busys:{},tot:{},listed:{},note:null,
  pause:0,gen:0,sc:0,hid:0,kick:0,tm:0,watch:0,fails:0,nocdn:0,cdnFail:0,dirty:0,down:0,pins:null,rejects:{},pinT:0,c:"",next:{},wall:null};
const AKEY=/^[a-z0-9-]{3,24}$/;
const photoOn=()=>load("tour.photo")!=="0";
const pinTok=()=>load("tour.pintoken")||"";
// A kit shown with a mood's face chip is asked for as "<kit>~<person>~<mood>"; the picture itself is the part before ~.
const kbase=k=>String(k||"").split("~")[0];
const kpre=k=>String(k).slice(0,String(k).indexOf("-"));
const artClean=m=>{const o={};if(m&&typeof m==="object")for(const k in m)if(AKEY.test(k)&&/^[a-f0-9]{6,16}$/.test(m[k]))o[k]=m[k];return o};
const artSave=()=>store("tour.art",JSON.stringify(ART.ready));
try{ART.ready=artClean(JSON.parse(load("tour.art")||"null"))}catch(e){}
// Pictures that ship with the app (photos/, put in by build.mjs): cut, everyone cut out of their portrait, to stand in the
// photograph of a place; face, whole portraits of people the server has none of; tall, the cut-outs whose head touches the
// top of the picture. Each is {portrait key: hash of the file}. They cost nothing and are never asked of the server.
const LOC={"cut":{"mia-ari-m-flat":"13caad76","mia-ari-w-flat":"a0b386a2","mia-boyd-flat":"32c35455","mia-brito-flat":"8588aa03","mia-chela-flat":"85e8e8c2","mia-dalia-m-flat":"ac281354","mia-dalia-w-flat":"40ed1a72","mia-hap-flat":"3b440260","mia-jali-m-flat":"f6af85ef","mia-jali-w-flat":"1fc8f62e","mia-kerr-flat":"3b1c8661","mia-kiko-flat":"24b0bac8","mia-lionel-flat":"49fbea5b","mia-lourdes-flat":"e0aa40db","mia-mallory-flat":"ec307cf2","mia-marlo-m-flat":"f10eb346","mia-marlo-w-flat":"61924a4f","mia-nadege-flat":"b3c631bd","mia-rafael-flat":"989e579b","mia-reese-m-flat":"3b385faa","mia-reese-w-flat":"b2adff07","mia-ronny-flat":"35071107","mia-sunny-m-flat":"72e2b931","mia-sunny-w-flat":"3ac646d3","mia-vale-m-flat":"d05832b8","mia-vale-w-flat":"bf06aac3","mia-vos-flat":"a2d17bd5","mia-yanet-flat":"a4dd2647","mia-yoyi-m-flat":"831202ba","mia-yoyi-w-flat":"77f296b5","tr-camille-m-flat":"3624847e","tr-camille-w-flat":"0eae07d4","tr-lux-m-flat":"b61e40da","tr-lux-w-flat":"25a9dc4c","tr-marisa-flat":"4e90ebb7","tr-mateo-m-flat":"ad7d59e7","tr-mateo-w-flat":"28852e53","tr-nico-m-flat":"1a127065","tr-nico-w-flat":"edd9e186","tr-nour-m-flat":"5b306438","tr-nour-w-flat":"76f34d6f","tr-quinn-m-flat":"39c87dbb","tr-quinn-w-flat":"21d7339d","tr-rory-m-flat":"decc0b31","tr-rory-w-flat":"1b1e5893","tr-sienna-m-flat":"36b16163","tr-sienna-w-flat":"e34877b1","tr-teo-flat":"a05c1e8b"},"face":{"cay-clive-flat":"81d617c8","cay-jody-m-flat":"301382c9","cay-jody-w-flat":"2f4c2e1c","cay-verna-flat":"2f9b2f4f","dab-cody-flat":"97371e86","dab-dee-flat":"52d3e9ca","dab-hollins-flat":"157c9115","dab-jordan-w-flat":"ff9b102a","dab-shelby-flat":"c01b1f2f","dab-walt-flat":"cd5e8b63","doh-anil-flat":"222974e1","doh-faisal-flat":"5e004ab3","doh-hamad-flat":"66fe46e6","doh-joy-flat":"53cbd46b","doh-sacha-m-flat":"05cee69c","doh-sacha-w-flat":"642086d4","doh-tariq-flat":"116a864c","olb-andrea-m-flat":"cba36457","olb-andrea-w-flat":"33b0364c","olb-bastianu-flat":"a618a301","olb-efisio-flat":"720d8d87","pat-mee-flat":"cf0fbdbd","pat-ying-flat":"660188e2"},"tall":["mia-boyd-flat"]}||{cut:{},face:{},tall:[]};
const restHas=k=>Object.values(ART.rests).some(s=>s.has(k));

// bad: pictures that would not load, with when; one is tried again after five minutes.
const isBad=k=>!!ART.bad[k]&&Date.now()-ART.bad[k]<300000;
HOOK.artHas=k=>{k=kbase(k);return photoOn()&&!!(ART.ready[k]||LOC.face[k])&&!isBad(k)};
// True while the picture is still to come, and asks for it at once: the panel on screen wants it now.
HOOK.artMay=k=>{k=kbase(k);if(!photoOn()||!ART.on||ART.ready[k]||ART.gone[k]||!restHas(k))return false;artWant(k,120,1);return true};

// ---------- the pack's tables ----------
// A person's portraits (anchor, moods, video-call portraits, kiss...) and kits: from their pack, or carried with them when
// their pack is gone (road.js keeps a follower's and an hv_ holder's in P[k].art; folk.js an epilogue guest's).
const packArt=c=>(PK[c]&&PK[c].art)||{};
const peopleArt=k=>{const q=P[k];if(!q)return null;return (q.art&&q.art.people)||(packArt(q.c).people||{})[k]||null};
function kitsOf(k){
  const q=P[k];if(!q)return null;
  const f=following(k)&&EPI&&EPI.art&&EPI.art.kits&&EPI.art.kits[k];
  return f||(q.art&&q.art.kits)||(packArt(q.c).kits||{})[k]||null;
}
const byCast=(v,k)=>typeof v==="string"?v:v&&typeof v==="object"?v[castOfK(k)]||null:null;
// A person's portrait in a mood, in their casting, or null.
const anchorKey=(k,mood)=>{const t=peopleArt(k);return t?byCast(t[mood||"flat"],k):null};
// The schedule row that puts k at bg now (its index), or -1: the first row that covers this hour, as people.js picks it.
function rowNow(k,bg){
  const want=HOOK.resolve(bg),rows=schedRows(k),h=hourNow();
  for(const spec of [true,false])for(let i=0;i<rows.length;i++){const row=rows[i];
    if(Array.isArray(row)&&rowSpec(row)===spec&&rowCovers(k,row,h)){const at=HOOK.resolve(row[0]);if(at)return at===want?i:-1}}
  return -1;
}
// The kit for k at a backdrop in a mood, or null: the row that puts them there now first, then one in the panel's light,
// then any kit at that place.
function kitFor(k,bg,mood,light){
  const tb=kitsOf(k),b=HOOK.bg(bg);if(!tb||!b||!b.pic)return null;
  const pics=typeof b.pic==="string"?[b.pic]:Object.values(b.pic),here=placePic(bg,light),row=rowNow(k,bg);
  let best=null,sc=-1;
  for(const [ri,ent] of Object.entries(tb))for(const [from,kit] of Object.entries(ent||{})){
    if(!pics.includes(from))continue;
    const s=(+ri===row?2:0)+(from===here?1:0);if(s>sc){sc=s;best=kit}}
  if(!best)return null;
  const up=mood==="up",key=byCast(best[up?"up":"flat"],k);
  if(!key)return null;
  return up||!mood||mood==="flat"?key:key+"~"+k+"~"+mood;
}

// ---------- which picture ----------
const KITP=new WeakSet();
// A photo panel with one person and no picture of its own shows their kit (see the top). Worked out again for each scene,
// because the casting, the hour and the mood can all have changed.
function kitSet(pn){
  if(KITP.has(pn)){delete pn.pic;KITP.delete(pn)}
  if(pn.pic||(pn.kind||"photo")!=="photo"||!pn.bg||pn.bg==="black")return;
  const who=arr(pn.who).filter(w=>Array.isArray(w)&&P[w[0]]);if(who.length!==1)return;
  const key=kitFor(who[0][0],pn.bg,who[0][1]||"flat",lightOf(pn));
  if(key){pn.pic=key;KITP.add(pn)}
}
// What each picture is made from that Dustin must approve first: the portraits of who is in it.
const DEP={};
function depSet(key,who,mood){key=kbase(key);if(!key||DEP[key])return;const d=who.map(([k,m])=>anchorKey(k,mood||m)||anchorKey(k,"flat")).filter(Boolean);if(d.length)DEP[key]=d}
// A scene's panels, as it starts (cut.js): each a want in the open scene's tier (ART.sc counts scenes).
HOOK.want=(pn,i)=>{
  if(!pn||typeof pn!=="object")return;
  if(!+i)ART.sc++;
  kitSet(pn);
  if(!photoOn())return;
  const p=100-Math.min(+i||0,40),who=arr(pn.who).filter(w=>Array.isArray(w)&&P[w[0]]),kind=pn.kind||"photo";
  const own=pickKey(pn.pic),alt=pickKey(pn.alt);
  if(own){depSet(own,who,KITP.has(pn)?"flat":kind==="kiss"?"up":kind==="morning"?"flat":null);artWant(kbase(own),p,1);preload(kbase(own))}
  if(alt){artWant(alt,p-2,1);preload(alt)}
  if(kind==="insert"&&pn.insert)artWant("tr-i-"+pn.insert,p,1);
  if(pn.bg&&pn.bg!=="black"){const pl=placePic(pn.bg,lightOf(pn));if(pl){artWant(pl,p-4,1);preload(pl)}}
  for(const [k,m] of who){faceWant(k,m||"flat",p-6,1);const a=cutOf(k);if(a)preSrc(cutSrc(a))}
};
// The kit behind a phone thread from k (cut.js): their flat kit where they are now, when it has been made; else it is
// asked for (it is on screen) and the thread is drawn over the drawing of that place.
HOOK.kitOf=(k,at,light)=>{
  if(!photoOn()||!P[k]||!at)return "";
  const kk=kitFor(k,at,"flat",light);if(!kk)return "";
  if(HOOK.artHas(kk))return kk;
  depSet(kk,[[k,"flat"]],"flat");artWant(kk,110,1);return "";
};

// ---------- the pictures themselves ----------
// The address of a picture cut to w by h by the Image CDN, and the picture as it was made, tried if the CDN copy will not
// load (the error listener below); after that the drawing.
function artSrc(k,w,h){
  const raw=LOC.face[k]?"/photos/face/"+k+".jpg?v="+LOC.face[k]:"/api/tour-art/"+ART.ready[k]+"/"+k,direct=ART.nocdn||ART.raw[k];
  return [direct?raw:"/.netlify/images?url="+encodeURIComponent(raw)+"&w="+w+"&h="+h+"&fit=cover&fm=webp&q=72",direct?"":raw];
}
function imgTag(k,w,h,cls,lazy){
  const [src,raw]=artSrc(k,w,h),seen=ART.seen[src];
  return `<img class="${cls} ph${seen?" on":""}" src="${esc(src)}"${raw?` data-raw="${esc(raw)}"`:""} data-art="${esc(k)}" alt="" decoding="${seen?"sync":"async"}"${lazy?' loading="lazy"':""} draggable="false">`;
}
// A panel's picture (3:4). A kit with a mood's face chip carries the chip in the corner.
HOOK.artImg=(k,cls)=>{
  const [b,who,mood]=String(k).split("~");
  if(!HOOK.artHas(b))return "";
  return imgTag(b,960,1280,cls||"pic")+(who&&P[who]?`<span class="kchip">${faceStub(who,mood,58)}</span>`:"");
};
// ---------- a person in the place ----------
// A panel with people in it and no picture of its own: whoever is speaking, cut out of their portrait, large, in front of
// the photograph of the place, and one more person behind them. Where the place has no photograph yet, their whole
// portrait fills the picture. {key, html, on: who is in it}, or null when there is nothing to make it from.
const cutOf=k=>{const a=anchorKey(k,"flat");return a&&LOC.cut[a]&&!isBad("cut~"+a)?a:""};
// Whether there is a real picture of them to put in a video call: their cut-out, or a portrait that ships with the app, unless
// their own video-call portrait has been made (♥ roles), which kinds.js draws.
HOOK.inShot=k=>{const t=peopleArt(k)||{},v=t.vc&&byCast(t.vc,k),f=anchorKey(k,"flat");return !(v&&HOOK.artHas(v))&&!!(cutOf(k)||f&&LOC.face[f])};
const cutSrc=a=>"/photos/cut/"+a+".webp?v="+LOC.cut[a];
const cutImg=(a,cls)=>{const s=cutSrc(a),seen=ART.seen[s];
  return `<img class="ppl ${cls}${LOC.tall.includes(a)?" tall":""} ph${seen?" on":""}" src="${esc(s)}" data-art="cut~${esc(a)}" alt="" decoding="${seen?"sync":"async"}" draggable="false">`};
HOOK.stage=pn=>{
  if(!photoOn()||pn.bg==="black")return null;
  const who=[...new Set(arr(pn.who).map(w=>Array.isArray(w)?w[0]:w).filter(k=>P[k]))];if(!who.length)return null;
  const kind=pn.kind||"photo",light=lightOf(pn),sp=((pn._w&&pn._w.say)||[]).map(x=>x[0]).find(k=>who.includes(k));
  const front=sp||who[0],back=who.find(k=>k!==front),pl=placePic(pn.bg||S.at,light),has=!!pl&&HOOK.artHas(pl),a=cutOf(front);
  if(has&&a){
    const b=back&&kind!=="kiss"?cutOf(back):"";
    return {key:"s:"+pl+":"+light+":"+kind+":"+a+(b?":"+b:""),on:b?[front,back]:[front],
      html:`<div class="stg k-${esc(kind)}${light==="night"||light==="dim"?" night":""}${b?" two":""}">${imgTag(pl,960,1280,"pic")}${b?cutImg(b,"b"):""}${cutImg(a,"a")}</div>`};
  }
  const f=has?"":anchorKey(front,"flat");
  const dusk=light==="night"||light==="dim";   // their portrait was taken by day
  return f&&HOOK.artHas(f)?{key:"p:"+f+(dusk?":night":""),on:[front],html:imgTag(f,960,1280,dusk?"pic dusk":"pic")}:null;
};
// Fetched ahead (a scene's next panels), so they are ready, and shown at once, when the panel turns.
function preload(k){
  if(HOOK.artHas(k))preSrc(artSrc(k,960,1280)[0]);
}
function preSrc(src){
  if(ART.seen[src]||preload.on[src])return;
  preload.on[src]=1;const im=new Image();im.onload=()=>{ART.seen[src]=1};im.src=src;
}
preload.on={};
// A portrait over a face chip, in the mood asked for; until the mood's own picture exists their flat one stands in. The
// video call's face (kinds.js marks it o.vc) is a ♥ role's video-call portrait when there is one (§4.11 vc); anyone else's
// is their anchor in the call's mood.
function faceWant(k,mood,p,top){const f=anchorKey(k,"flat"),m=anchorKey(k,mood);if(f)artWant(f,p,top);if(m&&m!==f){if(f)DEP[m]=DEP[m]||[f];artWant(m,p-1,top)}}
HOOK.face=(k,mood,size,o)=>{
  if(!photoOn()||!P[k])return "";
  const t=peopleArt(k)||{};
  if(o&&o.vc&&t.vc){const v=byCast(mood==="up"&&t.vcu?t.vcu:t.vc,k);
    if(v){if(!DEP[v])DEP[v]=[anchorKey(k,"flat")].filter(Boolean);artWant(v,90,1);if(HOOK.artHas(v))return imgTag(v,960,1280,"")}}
  const flat=anchorKey(k,"flat"),want=anchorKey(k,mood)||flat;if(!want)return "";
  faceWant(k,mood,80);
  const use=HOOK.artHas(want)?want:flat&&HOOK.artHas(flat)?flat:"";
  if(!use)return "";
  const px=size<=48?96:size>100?512:256;
  return imgTag(use,px,px,"");
};
root.addEventListener("load",e=>{const t=e.target;if(t.tagName!=="IMG"||!t.dataset.art)return;
  ART.seen[t.getAttribute("src")]=1;t.classList.add("on");
  if(t.dataset.fell){ART.raw[t.dataset.art]=1;if(++ART.cdnFail>=2)ART.nocdn=1}},true);
root.addEventListener("error",e=>{const t=e.target;if(t.tagName!=="IMG"||!t.dataset.art)return;
  if(t.dataset.raw){const raw=t.dataset.raw;t.removeAttribute("data-raw");t.dataset.fell="1";t.src=raw;return}
  ART.bad[t.dataset.art]=Date.now();
  // a broken picture in the open scene falls back at once to what the panel would show without it
  const lay=t.closest(".cpic .layer");
  if(!(lay&&HOOK.isOpen()&&HOOK.picLate()))t.remove();
  artDirty()},true);
// A finger on the screen: hold off re-drawing until it lifts, so a tap is never lost to a picture arriving.
root.addEventListener("pointerdown",()=>{ART.down=Date.now()},true);
for(const ev of ["pointerup","pointercancel"])window.addEventListener(ev,()=>{ART.down=0},true);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)artKick()});

// Pictures arrived: the open panel works its picture out again and dissolves in a better one (cut.js picLate), and the
// screen redraws at a quiet moment.
function artArrived(){HOOK.picLate();artDirty()}
function artDirty(){
  if(ART.dirty)return;ART.dirty=1;
  const go=()=>{const f=root.activeElement;   // someone typing would lose what they typed
    if(ART.down&&Date.now()-ART.down<4000||HOOK.isOpen()||f&&/^(INPUT|TEXTAREA)$/.test(f.tagName))return setTimeout(go,400);
    ART.dirty=0;if(!host.hidden&&READY&&S&&S.made)HOOK.render()};
  setTimeout(go,60);
}

// ---------- where things stand on the server ----------
// GET /api/tour-art?c=<c> answers for that town plus tr, Miami and the endings. The current town is asked as the story
// opens and while pictures are awaited; a keeper's town and, from Friday, the next town, now and then.
async function artList(c){
  try{
    const r=await fetch("/api/tour-art?c="+encodeURIComponent(c),{cache:"no-store"});if(!r.ok)throw 0;
    const m=await r.json();if(!m||typeof m.ready!=="object")throw 0;
    const rd=artClean(m.ready),got=[];let news=0;
    for(const k in rd)if(ART.ready[k]!==rd[k]){ART.ready[k]=rd[k];delete ART.bad[k];got.push(k);news=1}
    // a picture of this answer's packs that is no longer listed (remade at a new tag) is forgotten
    for(const k of Object.keys(ART.ready))if(!rd[k]&&[c,"tr","mia"].includes(kpre(k))){delete ART.ready[k];news=1}
    ART.on=!!m.on;ART.tot[c]=+m.total||0;ART.listed[c]=Date.now();
    ART.rests[c]=new Set((Array.isArray(m.rest)?m.rest:[]).filter(k=>AKEY.test(k)));
    ART.busys[c]=new Set(Array.isArray(m.busy)?m.busy:[]);
    for(const k of Array.isArray(m.gone)?m.gone:[])ART.gone[k]=1;
    ART.note=m.note&&typeof m.note.why==="string"?m.note:null;
    if(news){artSave();artArrived()}
    return m;
  }catch(e){return null}
}
// Which pictures are approved: GET /api/tour-art-pin, now and then. Without an answer nothing waits on approval.
async function pinList(tok){
  try{const r=await fetch("/api/tour-art-pin",{cache:"no-store",headers:tok?{"x-pin-token":tok}:{}});if(!r.ok)throw 0;
    const m=await r.json();ART.pins=m&&m.pins&&typeof m.pins==="object"?m.pins:{};ART.rejects=m&&m.rejects||{};ART.pinT=Date.now();artKick();return m}
  catch(e){ART.pinT=Date.now();return null}
}
const live=()=>adult()&&READY&&S&&S.made&&photoOn()&&!host.hidden&&!document.hidden&&navigator.onLine!==false;
// Called after every screen is drawn: keeps the lists fresh and asks quietly for the everyday pictures.
function artFrame(){
  if(!live())return;
  ART.gen++;
  const now=Date.now();
  if(ART.c!==S.c||now-(ART.listed[S.c]||0)>60000){ART.c=S.c;ART.listed[S.c]=now;artList(S.c).then(()=>{artWants();artKick()})}
  for(const c of new Set(Object.values(S.kept||{})))if(c!==S.c&&now-(ART.listed[c]||0)>600000){ART.listed[c]=now;artList(c)}
  if(now-ART.pinT>60000){ART.pinT=now;pinList()}
  nextTown();
  artWants();
  artKick();
}
// The everyday pictures, by priority: the place you are in, who is here (faces and kits), this town's places and people,
// the shared sets and travellers, Miami's faces (the phone), the endings' pictures of people you have met, and from
// Friday of a race week the next town's places and venue.
function artWants(){
  if(!ART.on||!photoOn()||!S)return;
  const light=lightOf({}),pl=placePic(S.at,light);if(pl)artWant(pl,60);
  for(const k of HOOK.present(S.at)){faceWant(k,pp(k).mood||"flat",50);const kk=kitFor(k,S.at,"flat",light);if(kk){depSet(kk,[[k,"flat"]],"flat");artWant(kk,45)}}
  const vals=o=>{const out=[];const w=v=>{if(typeof v==="string")out.push(v);else if(v&&typeof v==="object")Object.values(v).forEach(w)};w(o);return out};
  const town=packArt(S.c);
  for(const id in town.places||{}){const t=town.places[id];vals(t).forEach((k,i)=>artWant(k,(id===S.at?30:20)-i))}
  for(const k in P){if(!HOOK.inTown(k))continue;const f=anchorKey(k,"flat");if(f)artWant(f,P[k].c==="tr"?10:15)}
  vals((packArt("tr").sets)||{}).forEach(k=>artWant(k,10));
  for(const k in P)if(P[k].c==="mia"){const f=anchorKey(k,"flat");if(f)artWant(f,8)}
  if(EPI&&EPI.people)for(const c in EPI.people)for(const [k,e] of Object.entries(EPI.people[c]||{}))if(S.pp[k]&&S.pp[k].met&&e&&e.art){const f=byCast(e.art.flat,k);if(f)artWant(f,5)}
  const nx=ART.next[S.c];if(nx)vals([nx.places,nx.rm]).forEach(k=>artWant(k,2));
}
// From Friday (wd5) of a race week, the next town's places and venue are asked for at low priority, read from its pack
// file without loading its people.
function nextTown(){
  const g=leg(),n=g&&g.kind==="race"&&wdNow()>=5?legs()[S.li+1]:null;
  if(!n||n.c===S.c||ART.next[S.c]!==undefined)return;
  ART.next[S.c]=null;
  const v=PACKV&&PACKV[n.c],own=PK[n.c];
  (own?Promise.resolve(own):fetch("packs/"+n.c+".json"+(v?"?v="+v:"")).then(r=>r.ok?r.json():null)).then(b=>{
    const a=b&&b.art;if(!a)return;ART.next[S.c]={places:a.places||{},rm:a.rm||{}};
    if(Date.now()-(ART.listed[n.c]||0)>600000){ART.listed[n.c]=Date.now();artList(n.c)}
    artWants();artKick()}).catch(()=>{});
}

// ---------- asking ----------
// Every picture a screen would like and does not have goes on the list with a priority; the newest screen's wants go
// first. Two are asked for at a time. The server takes the request and makes the picture in its own time (a background
// function), so after asking, the list is looked at every few seconds until the picture is there.
// top marks a want of the open scene (ART.sc): it keeps its own priority, tp, in a tier above everything else while a
// sheet is open, whatever the everyday wants of later renders say.
function artWant(k,p,top){
  if(!k||!AKEY.test(k)||!ART.on||!photoOn()||ART.ready[k]||LOC.face[k]||ART.gone[k]||ART.fly[k])return;
  let x=ART.q.find(y=>y.k===k);
  if(!x){x={k,p,t:0,g:ART.gen,top:-1,tp:0};ART.q.push(x)}
  else if(x.g!==ART.gen){x.g=ART.gen;x.p=p}else if(p>x.p)x.p=p;
  if(top){if(x.top!==ART.sc){x.top=ART.sc;x.tp=p}else if(p>x.tp)x.tp=p}
  artKick();
}
const artRank=x=>x.top===ART.sc&&HOOK.isOpen()?1e6+x.tp:(x.g===ART.gen?1000:0)+x.p;
function artKick(){if(ART.kick)return;ART.kick=1;setTimeout(()=>{ART.kick=0;artPump()},0)}
// A picture made from a portrait Dustin has not approved yet waits; the portrait itself is asked for instead.
function pinWait(k){
  const d=DEP[k];if(!d||!ART.pins)return false;
  const x=ART.q.find(y=>y.k===k)||{p:10,top:-1,tp:0},top=x.top===ART.sc;
  let wait=false;for(const a of d)if(!ART.ready[a]||ART.pins[a]!==ART.ready[a]){wait=true;if(!ART.ready[a])artWant(a,top?x.tp:x.p,top)}
  return wait;
}
function artPump(){
  if(!ART.on||!live())return;
  // back from hidden: watching what is being made starts again
  if(Object.keys(ART.fly).length)artWatch();
  const now=Date.now(),later=ms=>{clearTimeout(ART.tm);ART.tm=setTimeout(artPump,Math.max(200,ms))};
  if(now<ART.pause)return later(ART.pause-now);
  while(Object.keys(ART.fly).length<2){
    const c=ART.q.filter(x=>x.t<=now&&!pinWait(x.k)).sort((a,b)=>artRank(b)-artRank(a))[0];
    if(!c){const nx=Math.min(...ART.q.filter(x=>x.t>now).map(x=>x.t));if(isFinite(nx))later(nx-now);return}
    ART.q.splice(ART.q.indexOf(c),1);
    if(ART.ready[c.k]||ART.gone[c.k])continue;
    artAsk(c);
  }
}
// Ask again later, a little later each time, but not for ever: a picture that will not come is left for the next visit.
function artBack(c,sec){if((ART.tries[c.k]||0)<6){c.t=Date.now()+sec*1000;ART.q.push(c)}else ART.gone[c.k]=1}
async function artAsk(c){
  ART.fly[c.k]={c,idle:Date.now()};ART.tries[c.k]=(ART.tries[c.k]||0)+1;
  let st=0;
  try{st=(await fetch("/api/tour-art-make",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({key:c.k})})).status}catch(e){}
  if(st===202||st===200)return artWatch();
  // not taken: too many asks, no connection, or no such function on this host
  delete ART.fly[c.k];ART.pause=Date.now()+(st===429?60000:30000);artBack(c,45);artPump();
}
function artWatch(){if(!ART.watch)ART.watch=setTimeout(artPoll,4000)}
async function artPoll(){
  ART.watch=0;
  const fly=Object.keys(ART.fly);if(!fly.length)return;
  // nothing is polled while the story is hidden (a race, free play, the page in the background): artPump starts the
  // watch again on the way back, and the time away does not count against a picture being made
  if(!live()){if(!ART.hid)ART.hid=Date.now();return}
  if(ART.hid){const away=Date.now()-ART.hid;ART.hid=0;for(const f of Object.values(ART.fly))f.idle+=away}
  // the current town's answer covers tr, Miami and the endings; a picture of another town is looked up in that town's
  const cs=new Set([ART.c||S.c,...fly.map(kpre).filter(p=>p&&p!=="tr"&&p!=="mia")]);
  let m=null;for(const c of cs){const a=await artList(c);if(c===(ART.c||S.c))m=a}
  const now=Date.now(),busy=k=>Object.values(ART.busys).some(s=>s.has(k));
  for(const k of Object.keys(ART.fly)){
    const f=ART.fly[k];
    if(ART.ready[k]){delete ART.fly[k];ART.fails=0}
    else if(ART.gone[k])delete ART.fly[k];
    else if(busy(k))f.idle=now;
    else if(now-f.idle>20000){   // nobody is making it and it is not there: the try failed
      delete ART.fly[k];artBack(f.c,20*ART.tries[k]);
      // several in a row means something is wrong at the server's end, not with one picture: stop asking for a while
      if(++ART.fails>=4)ART.pause=now+Math.min(30,5*(ART.fails-3))*60000;
    }
  }
  if(m&&!m.on){ART.on=false;ART.q=[];ART.fly={}}
  if(!m)ART.pause=now+30000;
  if(Object.keys(ART.fly).length)artWatch();
  artPump();
}
HOOK.photoSwitch=()=>{if(photoOn()){ART.pause=0;ART.fails=0;artKick()}else{ART.q=[]}};

// ---------- You: the count, the wall, approving ----------
// Drawn after the rest of You, above Free play.
const render1=HOOK.render;
HOOK.render=()=>{render1();if(TAB==="you"&&S)youPhotos();artFrame()};
function youPhotos(){
  const tv=$("tabv"),at=tv&&tv.querySelector("[data-free]");if(!tv||tv.querySelector("#pcard"))return;
  const n=Object.keys(ART.ready).length,tot=ART.tot[S.c]||0,on=photoOn(),tok=pinTok();
  const say=!on?"Drawn pictures. Switch Pictures to Photos in Settings for the real thing."
    :ART.on?(tot&&n>=tot?"All "+n+" photos are made.":n+" photos made so far. The rest are made on the live site, what you are looking at first. Anything missing is drawn until its photo is ready.")
    :n?n+" photos. New ones can't be made right now, so anything missing is drawn.":"Photos need the live site and a connection. Until then the story is drawn.";
  const h=`<div class="card" id="pcard"><p class="eyebrow">Photographs</p><p class="fine">${esc(say)}</p>`+
    (on&&ART.on&&ART.note&&ART.note.ago<900?`<p class="fine">The latest photo didn't come through. It will be tried again.</p>`:"")+
    (n?`<button type="button" class="mini" data-pw="wall">See all ${n}</button>`:"")+
    (tok?`<div class="kv"><span>Approving pictures as the owner</span><button type="button" class="mini" data-pw="forget">Forget key</button></div>`
      :`<p class="fine">Owner only: type the approval key once to approve pictures.</p><div class="pwkey"><input id="pwtok" type="password" autocomplete="off" spellcheck="false" aria-label="Approval key"><button type="button" class="mini" data-pw="key">Save</button></div>`)+`</div>`;
  if(at)at.insertAdjacentHTML("beforebegin",h);else tv.insertAdjacentHTML("beforeend",h);
}
// What a picture is, from the pack tables: {face: 1:1 portrait, label, kind}.
function artIndex(){
  const ix={},nm=k=>P[k]?P[k].n:k,MOOD={flat:"",up:"happy",down:"low",cold:"cold"};
  const put=(v,o,cast)=>{if(typeof v==="string"){if(!ix[v])ix[v]=Object.assign({},o,{label:o.label+(cast?" ("+(cast==="w"?"woman":"man")+")":"")})}
    else if(v&&typeof v==="object")for(const [c,x] of Object.entries(v))put(x,o,c.length===1?c:cast)};
  const all=[...Object.keys(PK).map(c=>[c,PK[c].art]),["epi",EPI&&EPI.art]];
  for(const k in P)if(P[k].art)all.push([P[k].c,{people:{[k]:P[k].art.people},kits:{[k]:P[k].art.kits}}]);
  for(const [c,a] of all){if(!a)continue;
    for(const [k,t] of Object.entries(a.people||{}))for(const [m,v] of Object.entries(t||{})){
      const face=m in MOOD;put(v,{face,kind:face?"face":m,label:nm(k)+(face?MOOD[m]?" · "+MOOD[m]:"":" · "+({vc:"video call",vcu:"video call, happy",kiss:"kiss",morning:"morning",rail:"podium rail",gear:"race gear",ski:"ski"}[m]||m))})}
    for(const [id,t] of Object.entries(a.places||{}))put(t,{kind:"place",label:(((PK[c]||{}).city||{}).places||{})[id]?.n||id})
    for(const [id,t] of Object.entries(a.sets||{}))put(t,{kind:"set",label:(SETS[id]&&SETS[id].n)||id});
    for(const [id,t] of Object.entries(a.rm||{}))put(t,{kind:"race",label:"Race day · "+id});
    for(const [id,t] of Object.entries(a.inserts||{}))put(t,{kind:"insert",label:"Close-up · "+id});
    for(const [k,rows] of Object.entries(a.kits||{}))for(const ent of Object.values(rows||{}))for(const kit of Object.values(ent||{}))put(kit,{kind:"kit",label:nm(k)+" · where they hang out"});
  }
  return ix;
}
function wallOpen(c){
  let w=$("pwall");
  if(!w){w=document.createElement("section");w.id="pwall";w.className="pwall";w.setAttribute("role","dialog");w.setAttribute("aria-label","Photographs");root.appendChild(w)}
  const ix=artIndex(),ks=Object.keys(ART.ready).filter(k=>!isBad(k)),packs=[...new Set(ks.map(kpre))].sort();
  c=ART.wall=c&&packs.includes(c)?c:packs.includes(S.c)?S.c:packs[0]||"";
  const tok=pinTok(),mine=ks.filter(k=>kpre(k)===c).sort((a,b)=>(ix[b]&&ix[b].face?1:0)-(ix[a]&&ix[a].face?1:0)||a.localeCompare(b));
  const pinned=k=>!!ART.pins&&ART.pins[k]===ART.ready[k],rej=k=>!!ART.rejects[k]&&ART.rejects[k].tag===ART.ready[k];
  const waiting=ks.filter(k=>ix[k]&&ix[k].face&&!pinned(k)&&!rej(k));
  const fig=k=>{const o=ix[k]||{label:k},face=!!o.face;
    return `<figure class="${face?"fc":""}${pinned(k)?" pinned":rej(k)?" rej":""}" data-key="${esc(k)}">${face?imgTag(k,256,256,"",1):imgTag(k,960,1280,"",1)}`+
      `<figcaption>${esc(o.label)}${pinned(k)?" · approved":rej(k)?" · rejected":""}</figcaption>`+
      (tok?`<div class="pwb"><button type="button" class="mini" data-pw="ok" data-key="${esc(k)}"${pinned(k)?" disabled":""}>Approve</button><button type="button" class="mini" data-pw="no" data-key="${esc(k)}"${rej(k)?" disabled":""}>Reject</button></div>`:"")+`</figure>`};
  w.innerHTML=`<div class="pwh"><p class="eyebrow">Photographs · ${ks.length}</p><button type="button" class="mini" data-pw="close">Close</button></div>`+
    `<div class="seg">${packs.map(p=>`<button type="button" data-pw="pack" data-c="${esc(p)}" class="${p===c?"on":""}" aria-pressed="${p===c}">${esc(p==="tr"?"Tour":p==="mia"?"Miami":(((PK[p]||{}).city||{}).n)||p)}</button>`).join("")}</div>`+
    (tok?`<p class="fine" id="pwst">${waiting.length} portrait${waiting.length===1?"":"s"} waiting for approval${ART.pins?"":" (approvals not loaded yet)"}.</p>`+
      `<button type="button" class="mini" data-pw="all">Approve all shown</button>`:"")+
    `<div class="wall">${mine.map(fig).join("")||`<p class="fine">Nothing made here yet.</p>`}</div>`;
  w.hidden=false;w.scrollTop=0;
}
const wallMsg=t=>{const s=$("pwst");if(s)s.textContent=t};
// Approve or reject one picture at the tag it is shown at. The token goes only to the pin endpoint, as x-pin-token.
async function pinOne(k,ok){
  const tok=pinTok(),tag=ART.ready[k];if(!tok||!tag)return false;
  let r=null;
  try{r=await fetch("/api/tour-art-pin",{method:"POST",cache:"no-store",headers:{"content-type":"application/json","x-pin-token":tok},body:JSON.stringify({key:k,tag,ok})})}catch(e){}
  if(!r||!r.ok){wallMsg(!r?"No connection.":r.status===403?"The approval key is wrong. Forget it in You and type it again.":r.status===429?"Too many at once. Wait a minute.":"That didn't go through ("+r.status+").");return false}
  ART.pins=ART.pins||{};
  if(ok){ART.pins[k]=tag;delete ART.rejects[k]}else{ART.rejects[k]={tag,note:"",t:Date.now()};if(ART.pins[k]===tag)delete ART.pins[k]}
  return true;
}
root.addEventListener("click",async e=>{
  const t=e.target.closest("[data-pw]");if(!t||!S)return;
  const a=t.dataset.pw,k=t.dataset.key;
  if(a==="key"){const v=($("pwtok")||{}).value||"";if(v.trim())store("tour.pintoken",v.trim());HOOK.render();return}
  if(a==="forget"){try{localStorage.removeItem("tour.pintoken")}catch(e2){}HOOK.render();return}
  if(a==="wall"){wallOpen();if(pinTok())pinList(pinTok()).then(()=>{if(!$("pwall").hidden)wallOpen(ART.wall)});return}
  if(a==="close"){$("pwall").hidden=true;return}
  if(a==="pack"){wallOpen(t.dataset.c);return}
  if(a==="ok"||a==="no"){t.disabled=true;if(await pinOne(k,a==="ok"))wallOpen(ART.wall);else t.disabled=false;return}
  if(a==="all"){
    const ix=artIndex(),list=[...$("pwall").querySelectorAll("figure.fc[data-key]")].map(f=>f.dataset.key).filter(x=>ix[x]&&ix[x].face&&!(ART.pins&&ART.pins[x]===ART.ready[x]));
    t.disabled=true;let n=0;for(const x of list){wallMsg("Approving "+(n+1)+" of "+list.length+"…");if(!await pinOne(x,true))return;n++}
    wallOpen(ART.wall);wallMsg(n+" approved.");
  }
});

{const st=document.createElement("style");st.textContent=`.ph{opacity:0;transition:opacity .3s}.ph.on{opacity:1}
.kchip{position:absolute;left:14px;bottom:14px;z-index:2}
.pwkey{display:flex;gap:8px;align-items:center}.pwkey input{flex:1;-webkit-user-select:text;user-select:text;min-height:40px;border-radius:10px;border:1px solid #ffffff2a;background:#0006;color:var(--ink);padding:0 10px;font:16px Archivo,sans-serif}
.pwkey button{width:auto;margin:0}
.pwall{position:fixed;inset:0;z-index:30;overflow-y:auto;overflow-x:hidden;background:var(--bg);padding:calc(env(safe-area-inset-top,0px) + 12px) 16px calc(env(safe-area-inset-bottom,0px) + 16px)}
.pwh{display:flex;justify-content:space-between;align-items:center;gap:8px}.pwh button{width:auto;margin:0}
.pwall .seg{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pwall .seg button{width:auto;min-height:36px;margin:0;padding:0 12px;border:1px solid #ffffff2a;background:none;font-size:14px}
.pwall .seg button.on{border-color:var(--accent);color:var(--accent)}
.wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin-top:10px}
.wall figure{margin:0;display:flex;flex-direction:column;gap:4px}.wall img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px;background:#ffffff0d}
.wall figure.fc img{aspect-ratio:1;border-radius:50%}.wall figure.pinned img{box-shadow:0 0 0 2px #5bd38a}.wall figure.rej img{box-shadow:0 0 0 2px #ff6b6b;opacity:.6}
.wall figcaption{font-size:12px;color:var(--mute);overflow-wrap:anywhere}.pwb{display:flex;gap:4px}.pwb button{min-height:34px;margin:0;font-size:12px;padding:0 4px}`;root.appendChild(st)}

// Test hooks for tests/photo.mjs, only when the page asked for them.
if(window.__tourTest)window.__tourPhoto={ART,kitFor,anchorKey,kitsOf,artRank,artList,artFrame,pinWait,DEP,wallOpen};
// ---------- creation ----------
// Joined into tour.js at //@create (docs/tour/tech.md 4.13, 3.2; GDD 2.1). The tour entry form: a clipboard on Rory's knee
// in Bay 7. A name, a number, the ski and who catches your eye; no player pronouns, because every line says "you". The
// player's ski turns behind the form on the racing's turntable (HS.preview), repainted as the form changes, and the form
// is signed through HS.racer, which checks the number and saves the racer under pro.racer.
//
// The ski offered first is Dustin's own Miami ski (models/ski-miami/): it keeps its black, pink and cyan paint, and only
// the plates and the name are stamped on it (the racing calls that model:'miami', which rides base 'models/ski-miami/'
// with stamp:true). Choosing colours clears that: the ski is then painted like any other, in the colours chosen.
// The default racer is Dustin Charrier #40, one tap.
//
// While the form is up the story's layer is see-through above it (the host carries the class mk), so the turntable shows
// in the window between the top band, which covers the race page's own header, and the form.

// The number rule (tech 3.2), mirrored from the bridge so the form can say why before it is signed: 2 to 199, and none of
// the nine other roster numbers or the two rivals'. 1 is the champion's.
const MK_TAKEN=[116,3,27,114,88,31,45,96,46,11,7];
// The Miami, Apex Carbon, and Viper Race sit-down runabouts, and the colours a custom painted runabout starts from.
const MIAMI={hull:"#16171b",trim:"#ff4fa3",slash:"#35d6e8",plate:"#ffffff",gear:["#16171b","#ff4fa3"],model:"miami"};
const APEX={hull:"#13181a",trim:"#0ea87d",slash:"#e5b93c",plate:"#ffffff",gear:["#13181a","#0ea87d"],model:"apex"};
const VIPER={hull:"#f0f4f8",trim:"#d92b34",slash:"#1a65e8",plate:"#ffffff",gear:["#10151c","#d92b34"],model:"viper"};
const PRESETS={miami:MIAMI,apex:APEX,viper:VIPER};
const PAINT0={hull:"#1f5fd6",trim:"#ffc62a",slash:"#ffffff",plate:"#ffffff",gear:["#1f5fd6","#ffc62a"]};
const MKCOLS=[["hull","Hull"],["trim","Trim"],["slash","Graphics"],["plate","Plates"],["gear0","Gear"],["gear1","Gear trim"]];
const hexOk=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
const nameClean=(v,n)=>String(v==null?"":v).replace(/[\u0000-\u001f<>{}]/g,"").replace(/\s+/g," ").trim().slice(0,n);

// Why a number cannot be carried, or "" when it can. champ lets the number 1 through for a defending champion.
function numWhy(n,champ){
  if(!(n===Math.floor(n))||n<1||n>199)return "A number from 2 to 199.";
  if(n===1)return champ?"":"Number 1 is the prize. Win the tour and it is yours.";
  if(MK_TAKEN.includes(n))return "Number "+n+" is taken on this tour.";
  return "";
}
// The racer as the racing wants it (HS.racer, HS.preview). On stamped factory runabouts the colours sent are the ski's
// signature accents for the name tag and map dot; the hull keeps its own factory wrap. A painted ski sends its own colours,
// chosen sit-down hull (craft), and graphic wrap.
function racerSpec(me=S.me){
  const l=me.liv||{},pre=PRESETS[l.model]||null,g=arr(l.gear);
  const spec={name:nameClean(me.first,14),full:nameClean(me.first+" "+me.last,32),num:+me.num,
    hull:pre?(l.model==="miami"?MIAMI.trim:pre.hull):l.hull,
    trim:pre?(l.model==="miami"?MIAMI.slash:pre.trim):l.trim,
    slash:pre?null:l.slash||null,plate:pre?null:l.plate||null,
    gear:hexOk(g[0])&&hexOk(g[1])?[g[0],g[1]]:null,
    craft:pre?0:(l.craft|0),model:pre?l.model:null};
  if(me.avatar&&/^(m1|f1|m2|f2)$/.test(me.avatar)) spec.avatar=me.avatar;
  if(!pre&&l.wrap&&/^(slash|check|wave|split)$/.test(l.wrap)) spec.wrap=l.wrap;
  return spec;
}

// ---------- the form ----------
// MK is the form as it stands: names, number, chosen rider avatar, eye, sit-down runabout preset or custom paint, hull,
// graphic wrap, and colours (kept while a preset is chosen, so going back to "Paint your own" finds them again).
let MK=null,MKDONE=null,MKT=0;
const mkEl=id=>$("mk-"+id);
const mkChamp=()=>{try{return !!(HS&&HS.racer&&HS.racer().me.num===1)}catch(e){return false}};
function mkFrom(me){
  const l=me.liv||{},mode=PRESETS[l.model]?l.model:"paint",c=mode!=="paint"?PAINT0:l;
  return {first:me.first||"",last:me.last||"",num:String(me.num==null?"":me.num),
    avatar:/^(m1|f1|m2|f2)$/.test(me.avatar||"")?me.avatar:"m1",
    eye:me.eye||"everyone",ski:mode,hull:String(l.craft===1||l.craft===3?l.craft:0),wrap:/^(slash|check|wave|split)$/.test(l.wrap||"")?l.wrap:"slash",
    col:{hull:c.hull||PAINT0.hull,trim:c.trim||PAINT0.trim,slash:c.slash||PAINT0.slash,plate:c.plate||PAINT0.plate,gear0:arr(c.gear)[0]||c.hull||PAINT0.hull,gear1:arr(c.gear)[1]||c.trim||PAINT0.trim}};
}
// The form as a racer record (S.me's shape).
function mkMe(){
  const c=MK.col,pre=PRESETS[MK.ski];
  const liv=pre?Object.assign({},pre,{gear:pre.gear.slice()}):{hull:c.hull,trim:c.trim,slash:c.slash,plate:c.plate,gear:[c.gear0,c.gear1],craft:parseInt(MK.hull,10)||0,wrap:MK.wrap||"slash"};
  const out={first:nameClean(MK.first,14),last:nameClean(MK.last,17),num:parseInt(MK.num,10),eye:MK.eye,liv};
  if(MK.avatar&&MK.avatar!=="m1") out.avatar=MK.avatar;
  return out;
}
// What stops the form being signed: [field, why], or null.
function mkWhy(){
  const me=mkMe();
  if(!me.first)return ["first","A first name, at least."];
  if(!/^\d{1,3}$/.test(MK.num.trim()))return ["num","A number from 2 to 199."];
  const w=numWhy(me.num,mkChamp());if(w)return ["num",w];
  if(MK.ski==="paint")for(const [k] of MKCOLS)if(!hexOk(MK.col[k]))return ["cols","Pick every colour."];
  return null;
}
// Draws the form's state into the page: the fields keep what is typed, so only the parts that follow from it are set.
function mkSync(fill){
  if(fill){mkEl("first").value=MK.first;mkEl("last").value=MK.last;mkEl("num").value=MK.num;
    for(const [k] of MKCOLS){const i=mkEl("c-"+k);if(i)i.value=MK.col[k]}}
  for(const b of root.querySelectorAll("#mk [data-av]")){const on=b.dataset.av===MK.avatar;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  for(const b of root.querySelectorAll("#mk [data-ski]")){const on=b.dataset.ski===MK.ski;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  for(const b of root.querySelectorAll("#mk [data-hull]")){const on=b.dataset.hull===MK.hull;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  for(const b of root.querySelectorAll("#mk [data-wrap]")){const on=b.dataset.wrap===MK.wrap;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  for(const b of root.querySelectorAll("#mk [data-mkeye]")){const on=b.dataset.mkeye===MK.eye;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  const custom=MK.ski==="paint";
  if(mkEl("custom")) mkEl("custom").hidden=!custom;
  mkEl("cols").hidden=!custom;
  mkEl("skih").textContent=MK.ski==="miami"?"Black, pink and cyan sit-down runabout, as it came out of the crate. Your number goes on the plates."
    :MK.ski==="apex"?"Carbon-black, emerald-teal and gold offshore sit-down runabout. Your number goes on the plates."
    :MK.ski==="viper"?"Pearl-white, crimson and cobalt closed-course sit-down runabout. Your number goes on the plates."
    :"Painted live on your chosen sit-down runabout hull with your graphic wrap. The law describes what it sees.";
  const w=mkWhy();
  mkEl("numh").textContent=w&&w[0]==="num"&&MK.num.trim()?w[1]:"2 to 199. The roster's numbers and the rivals' 11 and 7 are taken.";
  mkEl("numh").classList.toggle("bad",!!(w&&w[0]==="num"&&MK.num.trim()));
  mkEl("err").textContent="";
}
// Where the ski sits on an upright phone: the middle of the window the form leaves, as fractions of the screen. On a wide
// screen the turntable's own place (to the right of the form) is right, so nothing is passed.
function mkAt(){
  const w=window.innerWidth||0,h=window.innerHeight||0,win=mkEl("win");
  if(!w||!h||w>=h||!win||!win.getBoundingClientRect)return undefined;
  const r=win.getBoundingClientRect();if(!r.height)return {x:.5,y:.25,size:.6};
  return {x:.5,y:cl((r.top+r.height*.52)/h,.12,.5),size:.62};
}
// The turntable follows the form, a quarter of a second after the last change (a colour picker fires on every drag).
// A form that cannot be signed yet (a number half typed) keeps the ski as it last was.
function mkPreview(now1){
  clearTimeout(MKT);
  const go=()=>{if(!MK||mkWhy()||!HS||typeof HS.preview!=="function")return;try{HS.preview(true,racerSpec(mkMe()),mkAt())}catch(e){}};
  if(now1)go();else MKT=setTimeout(go,250);
}
// Opens the form over the turntable. done() is called once it is signed, with S.me set and the racer saved.
function createOpen(done){
  MKDONE=done||null;MK=mkFrom(S.me||fresh().me);
  // a defending champion keeps the 1 the racing gave them
  if(mkChamp())MK.num="1";
  $("mk").hidden=false;host.classList.add("mk");host.scrollTop=0;
  // The top band is made as tall as the race page's own header (only measured, never touched), so none of it shows under.
  try{const h=document.getElementById("hud"),r=h&&h.getBoundingClientRect();$("mk").style.setProperty("--hud",Math.round(r&&r.height?r.bottom:0)+"px")}catch(e){}
  mkSync(1);
  // With no turntable behind it (WebGL off, or the racing without a preview) the layer stays solid.
  let live=false;
  if(HS&&typeof HS.preview==="function")try{live=HS.preview(true,racerSpec(mkWhy()?fresh().me:mkMe()),mkAt())!==false&&window.CITYON===false}catch(e){}
  host.classList.toggle("mk-flat",!live);
}
const createUp=()=>!!MK&&!$("mk").hidden;
function createShut(){
  clearTimeout(MKT);
  if(HS&&typeof HS.preview==="function")try{HS.preview(false)}catch(e){}
  $("mk").hidden=true;host.classList.remove("mk","mk-flat");MK=null;
}
// Signing: the form is checked here, then by the racing (HS.racer), whose answer is final. The racer is saved with the
// story's save, and the opening goes on.
function mkSign(){
  if(!MK)return;
  const w=mkWhy();
  if(w){mkEl("err").textContent=w[1];const f=mkEl(w[0]);if(f&&f.focus)f.focus();return}
  const me=mkMe();
  if(HS&&typeof HS.racer==="function"){
    let r=null;try{r=HS.racer(racerSpec(me))}catch(e){}
    // The racing refuses a 1 it is asked for, even the champion's own: the champion's racer then stays as the racing has it.
    if(r&&!r.ok&&!(r.err==="num"&&me.num===1&&mkChamp())){
      mkEl("err").textContent=r.err==="num"?"That number is taken on this tour.":r.err==="name"?"The form needs a name.":"The form needs every colour.";return}
  }
  S.me=me;save();
  const done=MKDONE;MKDONE=null;createShut();
  if(done)done();
}
// The form's own taps and typing. None of them is the kernel router's: nothing here carries its data- attributes.
root.addEventListener("input",e=>{
  const t=e.target;if(!MK||!t||!t.id||!t.id.startsWith("mk-"))return;
  if(t.id==="mk-first")MK.first=t.value;else if(t.id==="mk-last")MK.last=t.value;
  else if(t.id==="mk-num"){const v=t.value.replace(/\D/g,"").slice(0,3);if(v!==t.value)t.value=v;MK.num=v}
  else if(t.id.startsWith("mk-c-")){MK.col[t.id.slice(5)]=String(t.value).toLowerCase()}
  mkSync(0);mkPreview();
});
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t||!MK||!$("mk").contains(t))return;
  if(t.id==="mk-dustin"){const d=fresh().me;MK=mkFrom(Object.assign({},d,{eye:MK.eye,avatar:"m1"}));mkSync(1);mkPreview(1);return}
  if(t.dataset.av){MK.avatar=t.dataset.av;mkSync(0);mkPreview(1);return}
  if(t.dataset.ski){MK.ski=t.dataset.ski;mkSync(1);mkPreview(1);return}
  if(t.dataset.hull){MK.hull=t.dataset.hull;mkSync(0);mkPreview(1);return}
  if(t.dataset.wrap){MK.wrap=t.dataset.wrap;mkSync(0);mkPreview(1);return}
  if(t.dataset.mkeye){MK.eye=t.dataset.mkeye;mkSync(0);return}
  if(t.id==="mk-go"){e.preventDefault();did1(mkSign)}
});
root.addEventListener("submit",e=>{if(e.target&&e.target.id==="mkf"){e.preventDefault();if(MK)did1(mkSign)}});
// A turned phone moves the window, so the ski is placed again.
window.addEventListener("resize",()=>{if(createUp())mkPreview()});
// ---------- the opening ----------
// Joined into tour.js at //@open (docs/tour/tech.md 4.13; GDD 2.2). The first ten minutes, after the adults-only gate: the
// flash-forward and its ride on the unmarked matte-black ski, "Four days earlier.", the entry form (create.js), "Last
// October", the dawn match race against Nico, Bay 7 and the sheet, the first choice (who you owe first), Sunday at
// Chela's, and the hook. Every word of it is the packs': the beats with ev:"open" in mia/lines/open.json, played in file
// order. This file only sequences them, and adds the two things that are not scenes: the ride after open_flash and the
// form after open_freeze.
//
// The opening is day one of the first leg. It owns that day's slots (the template's !arrive and bay7 seams, which it
// fills), moves the clock from Morning to Night as its scenes call for, and hands the night to the clock: the player
// sleeps and wakes on day two with the recap, like any other morning. S.made stays 0 until then, so the story's own
// screen never shows between its scenes. S.op = {i} keeps the step, saved after each one, so a page closed in the middle
// comes back to the title with "Continue the season" and picks up at the step it was on.
//
// A pack with no opening beats (the checker's fixture) has no opening: the season then starts as the kernel starts it.

// What the sequence does around a beat, by id: then is what follows it (the ride, the form), sl the slot of day one it
// plays in. A beat not named here plays in the slot the one before it left.
const OPENX={open_flash:{then:"ride"},open_freeze:{then:"create"},open_bay7:{sl:1},open_offers:{sl:1},open_chela:{sl:2},open_hook:{sl:3}};
const openBeats=()=>Object.values(BEAT).filter(b=>b.ev==="open"&&!b.in);
// The steps: every opening beat in file order, the ride and the form where they belong. The form always plays: with no
// open_freeze to follow, it comes first.
function openSteps(){
  const out=[];let made=false;
  for(const b of openBeats()){out.push({id:b.id,b});const x=OPENX[b.id]||{};
    if(x.then==="ride")out.push({id:"ride"});
    if(x.then==="create"){out.push({id:"create"});made=true}}
  if(!made)out.unshift({id:"create"});
  return out;
}
// Day one's fixed slots are the opening's: each slot it leaves is marked filled, so the template's seam never plays there.
const openMark=()=>{const g=leg();if(g)S.bt[slotKey(g,1,slotId(S.sl))]={d:S.dn,l:S.leg}};
// Moves day one on to slot sl, running each slot's hooks as the clock would (calls and texts for that hour still queue;
// they wait until the opening is over, since nothing interrupts a scene).
function openSlotTo(sl){
  while(S.sl<sl&&S.sl<SL().length-1){openMark();S.sl++;save()}
  S.wd=wdNow();S.ph=phase();slotHooks();
  // What the hooks queued (a call, a text's ring) is held back until the opening is over, so it cannot come up between
  // two of its scenes while the racing gives the screen back after the dawn race.
  if(S.pend.length){S.op.pend=arr(S.op.pend).concat(S.pend);S.pend=[]}
}
// The flash-forward's ride (tech 4.13): a chase on the home water at night, one patrol ski, the bust gauge capped, on the
// matte-black ski with blank plates. It writes no heat and no description: it has not happened yet. However it ends
// (lost them, cornered at the cap, given up), the frame freezes and the story goes back four days.
function openRide(nx){
  const row=typeof runRow==="function"?runRow("mia_r_flash"):null,R=((T&&T.rules)||{}).runs||{};
  const liv=(row&&row.livery)||{hull:"#141518",trim:"#1c1e21",slash:"#1c1e21",plate:"#2a2c30",blank:true};
  let went=false;const go=()=>{if(went)return;went=true;nx()};
  const c={mode:"run",run:{type:"chase",name:"Lights off",site:(row&&row.site)||"lagoon",rev:false,laps:1,night:true,cops:1,level:0,pace:.35,
    cap:R.prologueCap||90,shake:true,livery:liv},night:true,livery:liv,done:go,exit:go};
  if(typeof HSX==="object"&&HSX)HSX.open(c,()=>({kind:"run",ok:true,how:"lost",cargo:0,hits:0}));else go();
}
function openRun(){
  const st=openSteps(),i=S.op.i;
  if(i>=st.length)return openEnd();
  const s=st[i],nx=()=>{if(!S.op)return;S.op.i=i+1;save();openRun()};
  if(s.id==="create")return createOpen(nx);
  if(s.id==="ride")return openRide(nx);
  // A beat whose choice was made before the page closed is not played twice.
  if(S.bt[s.id]!=null)return nx();
  // The scenes before the form are a flash-forward: the clock has not started. After it, day one runs.
  // Everyone in those scenes is someone you know by the end of the day (Chela's table, the three offers), so they are on
  // the People tab from day one. Not before the form: meeting someone fixes their casting, and the eye is chosen there.
  if(st.slice(0,i).some(x=>x.id==="create")){
    openSlotTo((OPENX[s.id]||{}).sl||S.sl);
    for(const pn of arr(s.b.scene))for(const w of [...arr(pn.who),...arr(pn.say)])if(w&&P[w[0]])meet(w[0]);
  }
  playBeat(s.b,{done:nx});
}
// The opening is over: the season is made, day one's slots are filled up to now, and the clock takes the rest of the
// day (after the hook, the night: sleep, the daily hooks, the first recap).
function openEnd(){
  const g=leg();
  if(g)for(let i=0;i<=S.sl;i++){const k=slotKey(g,1,slotId(i));if(S.bt[k]==null)S.bt[k]={d:S.dn,l:S.leg}}
  S.pend=arr(S.op&&S.op.pend).concat(S.pend);
  S.op=null;S.made=1;S.at=placeOf("stay")||S.at;
  log("Day one of the season.");
  save();
  next({en:0});
}
// begin() asks here first. True while the opening has the screen.
HOOK.opening=()=>{
  if(!S||S.made||!openBeats().length)return false;
  if(!S.op){S.op={i:0};S.d0=snap();save()}
  openRun();
  return true;
};
// The title screen while an opening is half played: "Continue the season" (the kernel's button), and "Start over" under
// it, which forgets the save and the racing's season and comes back to a clean title.
HOOK.title=()=>{
  const home=$("home");if(!home)return;
  let b=$("again");
  const want=!!(S&&S.op&&!S.made&&READY);
  if(want&&!b){b=document.createElement("button");b.type="button";b.id="again";b.className="alt";b.textContent="Start over";
    const go=$("begin");if(go)go.after(b);else home.appendChild(b)}
  if(b)b.hidden=!want;
};
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t||t.id!=="again"||HOOK.isOpen())return;
  try{if(HS&&HS.resetAll)HS.resetAll()}catch(x){}
  try{localStorage.removeItem(KEY)}catch(x){}
  S=fresh();HOOK.packIn(S.c).catch(()=>{}).then(()=>render());
});
// ---------- endings and the epilogue ----------
// Joined into tour.js at //@epi (docs/tour/tech.md 4.13, 2.1; GDD 10; open-calls.md §3). The End of the Dock, Noche Buena,
// the cards, the verdict, next season's first text and the end card. The words are the packs': packs/epi.json holds
// tr/endings.json (dock, wait, alone, noche, next) and every person's dock and epi blocks. This file decides who waits,
// plays the frames in order, and works out the four axes.
//
// The End of the Dock (HOOK.enddock, cued by the finale's chain on R9 Sunday evening): the dock frame; then whoever with
// a claim and a dock block has the highest bond + trust + spark is waiting, and their dock panels play, then endings.wait
// with its three choices: walk (to them), turn (to the next-highest claim with a dock block, whose dock panels then
// play), alone. With nobody waiting, or alone chosen, the first endings.alone beat whose condition holds plays (the last
// has none); its effects (the flag tr_alone) are set there, so Noche Buena reads them.
//
// The epilogue (EV.epi, on arriving at the EPI leg): endings.noche in file order, where a var group plays its first
// passing member by pri (the last has no condition) and an entry without var plays if its condition holds; the cards of
// everyone you met come after the opening group and before Hap's ashes, the plate and the last panel, with Wake Line's
// finale after the cards. Then the verdict, the first of endings.next whose condition holds, and the end card.
// S.fin = {love, how, left, did:[step ids], next, done} keeps what was decided and how far the epilogue has played, so
// a page closed in the middle picks it up at the step it was on.

const endings=()=>(EPI&&EPI.endings)||{};
const fin=()=>S.fin||(S.fin={love:"",how:"",did:[]});
// R7 ended with no side picked: Boyd's is the side you are on (open-calls §3).
function sideFix(){if(flagOn("tr_side_default")&&(!S.side||S.side==="default"))S.side="boyd"}
// The people who could be waiting: a claim, a dock block, and loaded; the highest bond + trust + spark first.
const dockScore=k=>{const p=pp(k);return p.b+p.t+(p.sp||0)};
const dockRank=()=>claims().filter(k=>P[k]&&dockOf(k).length).sort((a,b)=>dockScore(b)-dockScore(a));
const withK=(panels,k)=>arr(panels).map(pn=>Object.assign({_k:k},pn));
const DOCKT="The End of the Dock";

function endDock(done){
  if(S.bt.enddock!=null)return done();
  markB("enddock");sideFix();
  const E=endings(),ks=dockRank(),W=ks[0]||null,f=fin();
  const end=(k,how)=>{f.love=k||"";f.how=how;if(W&&k!==W)f.left=W;save();done()};
  // Alone: because nobody waits ("none"), or because you chose it ("alone").
  const alone=how=>{
    const al=arr(E.alone),b=al.find(x=>!x.when||whenOk(P[x.k]?x.k:null,x.when))||al[al.length-1];
    if(!b)return end("",how);
    playBeat(Object.assign({title:"Alone"},b),{done:()=>end("",how)});
  };
  const frame=withK(E.dock,W);
  if(!W)return frame.length?cut(DOCKT,frame,[["Go on",()=>alone("none")]],{src:"enddock",summary:DOCKT}):alone("none");
  // Turning back plays the next claim's dock panels: you walked to someone else.
  const turn=()=>{const k2=ks[1];cut(DOCKT,withK(dockOf(k2),k2),[["Go on",()=>end(k2,"turn")]],{src:"enddock:turn",k:k2,summary:DOCKT})};
  const w=E.wait||{},ch=[];
  for(const c of arr(w.ch)){
    // turn needs someone to turn to: a second claim with a dock block of their own
    if(c.turn&&!ks[1])continue;
    const b=choiceOf(W,c,DOCKT,c.turn?turn:c.alone?()=>alone("alone"):()=>end(W,"walk"),null);if(b)ch.push(b)}
  if(!ch.length)ch.push(["Walk out to the end",()=>end(W,"walk")]);
  cut(DOCKT,[...frame,...withK(dockOf(W),W),...withK(w.scene,W)],ch,{src:"enddock",k:W,summary:DOCKT});
}
HOOK.enddock=done=>endDock(done);

// ---------- the four axes (GDD 10) ----------
// Titles, love, money and freedom, each worked out on its own from the save, and the named frame the ending card carries.
// Nothing here names the player: the card is read beside lines about the bag and the law.
const FRAMES={
  "Plate One":"Champion of the Nine Waters. Clean, broke, and the number one is yours.",
  "Bought and Paid":"Champion, with the book behind you. Somebody else knows what it cost.",
  "Witness":"You kept your name. Somebody else lost theirs.",
  "Pinched":"The season ends in an interview room.",
  "Gone":"A far beach, one bag, no forwarding address.",
  "Desert Crown":"The Crown without the tour. Which one counts?",
  "The Long Way":"No title. Alive, free, and not finished.",
};
function verdict(){
  sideFix();
  const f=fin(),tb=tab(),fg=typeof finale==="function"?finale():null,last=(fg&&S.res[fg.id])||{};
  const champ=!!tb.champ,crown=last.crownw==="win"||(last.crown&&last.crown.you===1)||last.crown==="win"||last.crown===1,pos=tb.pos||null;
  const pinched=flagOn("hav_bag_pinched")||!!(S.br&&S.br.epiPinch),gone=flagOn("tr_gone"),side=S.side||"";
  const free=pinched?"Pinched":gone?"Gone":side==="brito"||side==="kerr"?"Witness":side==="teo"?"Freight":side==="boyd"&&!flagOn("tr_boyd_fell")?"Owned":"Free and clean";
  const broke=typeof ruined==="function"&&ruined(),richAt=(((T&&T.rules)||{}).money||{}).rich||150000;
  const money=broke?"Ruined":S.cash>=richAt||!!(S.mus&&S.mus.label&&!flagOn("tr_label_recoup"))||!!(S.spon&&S.spon.northwake)?"Rich":"Getting by";
  const love=gone?"":f.love||"";
  const frame=pinched?"Pinched":gone?"Gone":free==="Witness"?"Witness":champ&&free==="Owned"?"Bought and Paid":champ?"Plate One":crown?"Desert Crown":"The Long Way";
  const titles=champ&&crown?"Plate One and the Desert Crown":champ?"Plate One":(crown?"The Desert Crown":"No title")+(pos?", "+ORD(pos)+" on the tour":"");
  const ending=HOOK.endingInfo?HOOK.endingInfo(true):null;
  return {frame,line:FRAMES[frame],champ,crown,pos,free,money,love,ending,
    rows:[["Titles",titles],["Love",love&&P[love]?P[love].n:gone?"Nobody goes where you went":"Your own company"],
      ["Money",money+" · "+$$(S.cash)],["Freedom",free]]};
}

// ---------- the cards ----------
// Everyone you met gives one card: their epilogue line and the card's two lines, under their face and where they are
// now. The person you walked to comes first, then your other claims, then everyone else by bond. Someone from a town you
// left, who is not travelling with you, sends theirs as a postcard (their later block is why the build kept their name).
function epiWhere(k){
  const q=P[k]||{},p=pp(k),f=fin();
  if(f.love===k)return "With you";
  if(f.left===k)return "The one you turned from";
  if(q.c==="tr")return "On tour";
  if(q.c==="mia")return "Miami";
  if(p.trav||S.hv.includes(k))return "Flew in from "+townName(q.c);
  return (arr((EPIP[k]||{}).later).length?"A postcard from ":"")+townName(q.c);
}
function epiCards(){
  const f=fin(),rank=k=>(f.love===k?1e6:0)+(claimOf(k)?1e4:0)+pp(k).b;
  return folkEpi().filter(e=>P[e.k]).sort((a,b)=>rank(b.k)-rank(a.k)).map(e=>{
    const k=e.k,c=e.card||{},x=HOOK.tok(e.x||"",k),lines=arr(c.lines).map(l=>HOOK.tok(l,k)),key=pickKey(c.key||c.pic);
    const pic=key&&HOOK.artHas(key)?`<div class="ec-pic">${HOOK.artImg(key,"pic")}</div>`:"";
    return {k,log:P[k].n+": "+[x,...lines].join(" "),html:`<div class="ecard" data-epi="${esc(k)}"><div class="ec-h">${faceStub(k,pp(k).mood==="cold"?"cold":"flat",56)}`+
      `<span><b>${esc(P[k].n)}</b><span>${esc(epiWhere(k))}</span></span></div>${pic}${x?`<p class="cap">${esc(x)}</p>`:""}${lines.map(l=>`<p>${esc(l)}</p>`).join("")}</div>`};
  });
}
// Plays cards one a panel on the cutscene sheet, with its tap, hold, Skip and Next; the last carries "Go on".
function deck(title,cards,done,bg){
  if(!cards.length)return done();
  const run=i=>{const c=cards[i],last=i===cards.length-1;
    if(c.log)blog(c.log);
    modal(title,c.html,last?[["Go on",done]]:[],0,{kind:"card",bg,light:"night",_cut:{i,n:cards.length,last,next:()=>run(i+1),skip:()=>run(cards.length-1)}})};
  run(0);
}

// ---------- the epilogue ----------
// A noche var group's member: the highest pri whose condition holds, then file order; the last has no condition.
function nochePick(name){
  const ms=arr(endings().noche).filter(b=>b.var===name);
  return ms.map((m,i)=>[m,i]).sort((a,b)=>(b[0].pri||0)-(a[0].pri||0)||a[1]-b[1]).map(x=>x[0]).find(m=>!m.when||whenOk(P[m.k]?m.k:null,m.when))||null;
}
// The steps, by id. Wake Line's finale was queued for this leg by fame.js; it is taken into the sequence here (S.fin.wake)
// so it plays after the cards and not in front of Chela's table.
function epiSteps(){
  const out=[],seen=new Set(),f=fin();let first=true;
  const people=()=>{out.push({id:"cards"});for(const id of arr(f.wake))out.push({id:"wake:"+id,wake:id})};
  for(const b of arr(endings().noche)){
    if(b.var){if(seen.has(b.var))continue;seen.add(b.var);out.push({id:"n:"+b.var,v:b.var})}
    else out.push({id:"n:"+b.id,b});
    if(first){first=false;people()}
  }
  if(first)people();
  out.push({id:"ending"},{id:"verdict"},{id:"next"},{id:"end"});
  return out;
}
function epiWake(){
  const f=fin(),ids=[];
  S.pend=S.pend.filter(e=>{const m=/^wake:(.+)$/.exec(e);if(m){ids.push(m[1]);return false}return true});
  if(ids.length)f.wake=[...new Set([...arr(f.wake),...ids])];
}
function epilogue(){
  const f=fin();
  if(f.done)return endCard();
  sideFix();epiWake();
  if(!f.did)f.did=[];
  const s=epiSteps().find(x=>!f.did.includes(x.id));
  if(!s)return endCard();
  const nx=()=>{if(!f.did.includes(s.id))f.did.push(s.id);save();epilogue()};
  if(s.id==="cards")return deck("Noche Buena",epiCards(),nx,HOOK.resolve("mia:casa")?"mia:casa":S.at);
  if(s.wake){const e=typeof wakeOf==="function"?wakeOf(s.wake):null;
    return e&&S.bt[e.id]==null?playBeat(Object.assign({},e,{k:P[e.k]?e.k:null}),{done:nx}):nx()}
  if(s.id==="ending")return HOOK.endingPlay?HOOK.endingPlay(nx):nx();
  if(s.id==="verdict"){const v=verdict();
    return cut(v.frame,[{kind:"card",bg:HOOK.resolve("mia:bay7")?"mia:bay7":S.at,light:"day",cap:v.line,rows:v.rows}],[["Go on",nx]],{src:"epi:verdict",summary:v.frame})}
  if(s.id==="next")return nextText(nx);
  if(s.id==="end"){f.done=S.dn;S.over=S.over||"season";save();return endCard()}
  const b=s.v?nochePick(s.v):(!s.b.when||whenOk(P[s.b.k]?s.b.k:null,s.b.when)?s.b:null);
  if(!b||(S.bt[b.id]!=null&&seenB(b)))return nx();
  playBeat(Object.assign({title:"Noche Buena"},b),{done:nx});
}
// Next season's first text: the first whose condition holds. A sender the packs do not know is an unknown number.
function nextText(nx){
  const t=arr(endings().next).find(x=>!x.when||whenOk(P[x.k]?x.k:null,x.when));
  if(!t)return nx();
  const k=P[t.k]?t.k:null,title=k?"Text from "+P[k].n:"Unknown number";
  fin().next=t.id;
  if(k)meet(k);
  const ch=choices(k,t.opts,title,nx,null);
  cut(title,[k?{kind:"phone",who:[[k,"flat"]],say:[[k,t.text]]}:{kind:"phone",who:[],cap:t.text}],ch.length?ch:[["Go on",nx]],{src:t.id,k,summary:title});
}
// The end card: the frame and the four axes again, the credits, and the ways on. It is the season's last screen and comes
// back whenever the story is opened on a finished season. A new season keeps the racer (the champion carries the 1,
// HS.newSeason), forgets this life and returns to the title.
const CREDITS="Holeshot: Plate One. Dean Strong Watercraft Performance. The riders on the water are real. Everyone else, and every business, is invented.";
let ENDUP=0;
function endCard(){
  const v=verdict();ENDUP=1;
  const em=v.ending&&typeof endingMeta==="function"?endingMeta(v.ending):null;
  const rows=em?[...v.rows,["Ending",em.n+(em.t?" · "+em.t:"")],["Credits",CREDITS]]:[...v.rows,["Credits",CREDITS]];
  modal(v.frame,`<p class="cap">${esc(v.line)}</p>`,[
    ["New season",()=>{try{if(HS&&HS.newSeason)HS.newSeason({champ:v.champ})}catch(e){}
      setTimeout(()=>{try{localStorage.removeItem(KEY)}catch(e){}RD.reload()},0)}],
    ["Free play",()=>{ENDUP=0;CITY.leave()}],
    ["Look back at the season",0]],1,{kind:"card",bg:HOOK.resolve("mia:bay7")?"mia:bay7":S.at,light:"day",rows});
}
EV.epi=()=>epilogue();
// On arriving at the epilogue leg, and on every slot there until it is done.
const epiDue=()=>{const g=leg();return !!(S&&S.made&&g&&g.kind==="epi"&&!fin().done)};
slotHook(5.6,"epi",()=>{if(epiDue()){epiWake();pq("epi")}});
// A page reopened in the middle of the epilogue has no slot hook to wake it (its slot has started already), and a
// finished season shows its end card once each time the story comes up: both are picked up after a draw.
{const r0=HOOK.render;HOOK.render=()=>{r0();
  if(!S||BUSY||HOOK.isOpen())return;
  if(epiDue()&&!S.pend.includes("epi"))return epilogue();
  const g=leg();if(S.fin&&S.fin.done&&g&&g.kind==="epi"&&!ENDUP)endCard()}}

if(window.__tourTest)window.__k7={MK_TAKEN,MIAMI,PAINT0,numWhy,racerSpec,mkFrom,mkMe,mkWhy,createOpen,createShut,createUp,mkSign,get MK(){return MK},
  OPENX,openBeats,openSteps,openRun,openEnd,endings,endDock,dockRank,verdict,epiCards,epiSteps,nochePick,epilogue,nextText,endCard,epiWhere,fin};
// ---------- in your own words ----------
// Joined into tour.js at //@talk (docs/tour/tech.md 4.15, §7 K8). "Say something in your own words" in a conversation: the
// line goes to /api/tour-talk (netlify/functions/tour-talk.mts), Gemini 4 Neon writes the reply in character, and it comes
// back as {say, bond, trust, spark, mood, note, action}, which lands through the kernel's FX (b, t, sp, mood, mem), clamped
// again here (sayScore). The written choices stay one tap away, and are all there is when live lines cannot be had.
//
// What is sent: the pack and the person, the line typed, the casting met, the place (12 characters), the current town (for
// travellers), the hour and day, the person's mood, stage, bond, trust, how much they have told you, what they remember, the
// last few lines of this conversation, optional compact race/rivalry/relationship signals once active, and—only for someone
// who can be romanced (romOk: 25 or older, not young, not shielded)—romance state, spark as a tell and jealousy. From the
// consequence spine: the two things that have reached this person about you (a tag and an id each, never words), the lane
// you committed to, the deadlines in play, whether you have already pushed them today or are under their gate, and which
// actions against you the game could carry out now (caps.neg, caps.dem, caps.inv). Nothing about the player: no name, no
// number. Nothing is sent before the 18+ answer.
//
// The person is not there to please you (docs/tour/STORY_REHAUL_V2.md 3.2). A line moves bond by -6 to 4, trust by -8 to
// 4 and spark by -5 to 5. Gains are capped at 6 a person a day, so flattery cannot be farmed; losses are never capped, and
// when a day's losses with one person reach trust 16 or bond 12 they walk out. A reply can also act against you (walk
// out, close their place to you, spread a rumour, set a deadline, tip the patrol, end it) or, from someone who can be
// romanced, say where to find them later. The model only asks: whether an action may be taken and has been earned is
// decided here, by the same functions the written game uses (lockSet, banSet, rumorSpread, demandAdd, tipHeat), inside
// did1 like any tap. Nothing the model writes is kept but the line and its note, both shown escaped; every caption, label,
// rumour and demand is the game's own text.
//
// Caps: a visit (one person, one slot) takes 6 lines, a day 30, one person 10 a day. The day's counts live in S.said.
// When it cannot be had: offline, or switched off on the server (503 "off", or 403/404: no such function here) for the rest
// of the session, or after a 429 for a minute. The option is then not offered at all (HOOK.talk is null).
const SAY={url:"/api/tour-talk",visit:6,day:30,person:10,cap:6,wait:15000,off:0,until:0,seq:0,v:null,now:()=>Date.now()};
const sayOn=()=>!SAY.off&&SAY.now()>=SAY.until&&adult()&&typeof fetch==="function"&&globalThis.navigator?.onLine!==false;
Object.defineProperty(HOOK,"talk",{configurable:true,enumerable:true,get:()=>sayOn()?sayOpen:null,set:()=>{}});

// Today's counts: {dn, n (lines today), pp:{k:{n, b, t, sp (the day's gains), lb, lt (its losses, below zero), neg (lines
// that landed badly), acts (what has been done today)}}}.
function said(){if(!S.said||S.said.dn!==S.dn)S.said={dn:S.dn,n:0,pp:{}};return S.said}
const saidK=k=>{const d=said();return d.pp[k]||(d.pp[k]={n:0,b:0,t:0,sp:0,acts:[]})};
// Active plans / invites agreed to inside AI chat (persisted on S.aiPlans across scenes, Here & 3D).
function aiPlans(){
  if(!S)return [];
  if(!Array.isArray(S.aiPlans))S.aiPlans=[];
  // A plan made with someone who has since stopped speaking to you is off.
  S.aiPlans=S.aiPlans.filter(pl=>pl&&P[pl.k]&&(S.dn-(pl.dn||0)<=2)&&(!pl.c||pl.c===S.c||P[pl.k].c==="tr")&&!HOOK.lockOf(pl.k));
  return S.aiPlans;
}
function aiPlanAdd(pl){
  if(!S||!pl||!pl.k||!P[pl.k])return null;
  const list=aiPlans();
  const idx=list.findIndex(x=>x.k===pl.k&&x.kind===pl.kind);
  const rec=Object.assign({id:pl.kind+":"+pl.k,dn:S.dn,c:S.c,at:HOOK.where(pl.k)||S.at||""},pl);
  if(idx>=0)list[idx]=rec;else list.unshift(rec);
  if(list.length>6)list.length=6;
  return rec;
}
function aiPlanDone(id){
  if(!S||!Array.isArray(S.aiPlans))return;
  S.aiPlans=S.aiPlans.filter(x=>x.id!==id);
}
function sayInfer3dAct(k,text){
  const s=String(text||"").toLowerCase();
  const tags=typeof wTags==="function"?wTags(k):[];
  if(/wrench|ski|hull|impeller|tune|setup|plug|pit|bench|shop/.test(s))return "wrench";
  if(/mic|freestyle|beat|music|song|track|stage|jam|rap|verse/.test(s))return "mic";
  if(/sunset|bay|water|overlook|view|quiet|breeze|stars|pier|rail/.test(s))return "lookout";
  if(/drink|bar|round|beer|cocktail|shot|booth|coffee|eat|food/.test(s)&&!(typeof shieldK==="function"&&shieldK(k,"nightlife")))return "bar";
  if(/race|sprint|buoy|grudge|line up|slip/.test(s))return "launch";
  if(tags.includes("wrench"))return "wrench";
  if(tags.includes("music"))return "mic";
  if(typeof wDrinkOk==="function"&&wDrinkOk(k))return "bar";
  return "lookout";
}
function sayActLabel(act,name){
  const map={
    bar:"Grab a drink with "+name,
    wrench:"Wrench on your ski with "+name,
    mic:"Jam at the stage with "+name,
    lookout:"Watch the bay with "+name,
    launch:"Sprint off the slip with "+name
  };
  return map[act]||("Hang out with "+name);
}
// Launch the real gameplay follow-through for an AI-agreed plan (works from 2D chat, Here tab, or 3D hub).
function sayRunPlan(pl,opts){
  if(!pl||!P[pl.k])return false;
  const k=pl.k, q=P[k], p=pp(k), in3d=!!(opts&&opts.in3d);
  // A private invitation taken up from the dock: the dock steps aside, and it runs the way a tap on the plan does.
  if(in3d&&pl.kind==="invite"){if(typeof walk3Close==="function")walk3Close(true);did1(()=>sayRunPlan(pl,{in3d:false}));return true}
  aiPlanDone(pl.id);
  meet(k); p.cx=S.dn;
  // A hangout is a favour asked (on the dock, a friendly round), so it can be refused as the written ones are
  // (conseq.js HOOK.resist): then the plan's own bond and trust do not come with it, and the hangout plays the refusal.
  const soft=pl.kind==="hangout"||pl.kind==="plan";
  if(!(soft&&HOOK.resist(k,in3d?"banter":"favour",1))&&typeof fxDo==="function")fxDo(k,{b:2,t:2});
  // If we're in 2D and the character is somewhere else in town, move there smoothly before starting, unless that place
  // is closed to you (conseq.js venue bans): then it happens where you are.
  const where=HOOK.where(k);
  if(!in3d&&where&&where!==S.at&&L[where]&&pl.kind!=="walk"&&!HOOK.closed(where)&&!HOOK.dShut(where)){S.at=where;}
  if(pl.kind==="date"){
    if(in3d&&typeof walk3Close==="function")walk3Close(true);
    // Prefer a written date for this character if one is available right now, otherwise launch Slip Away if eligible.
    const dList=typeof linesOf==="function"?arr(linesOf(k).dates):[];
    const match=dList.find(d=>{
      const dp=typeof DATES==="object"&&DATES[d.plan];
      return dp&&(!dp.cost||S.cash>=dp.cost)&&!(dp.at&&HOOK.closed(HOOK.resolve(dp.at)||dp.at))&&(!d.when||typeof whenOk!=="function"||whenOk(k,d.when));
    });
    if(match&&typeof playDate==="function"){playDate(k,match,DATES[match.plan]); return true;}
    if((typeof wRelDateOk!=="function"||wRelDateOk(k))&&typeof runRelDate==="function"){runRelDate(k); return true;}
  }
  // A private invitation is kept only while slipping away is still possible (the gates, the hour, the town's limit);
  // otherwise it is a conversation.
  if(pl.kind==="invite"){
    if(typeof wRelDateOk==="function"&&wRelDateOk(k)&&typeof runRelDate==="function"){runRelDate(k); return true;}
  }
  if(pl.kind==="commit"){
    if(in3d&&typeof walk3Close==="function")walk3Close(true);
    if(typeof wRelDefineStep==="function"&&wRelDefineStep(k)&&typeof runRelDefine==="function"){runRelDefine(k); return true;}
  }
  if(pl.kind==="race"){
    if(in3d&&typeof walk3Close==="function")walk3Close(true);
    if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k)&&typeof runGrudgeRace==="function"){runGrudgeRace(k); return true;}
    if(HOOK&&HOOK.ride){
      const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:undefined;
      HOOK.ride({mode:"practice",laps:1,site:curSite},()=>{
        if(typeof xp==="function")xp("ride",8);
        if(typeof fxDo==="function")fxDo(k,{b:3,t:2,mem:"Ran a quick water sprint together"});
        log("You and "+q.n+" ripped a fast warm-up sprint off the slip.");
        render();
      });
      return true;
    }
  }
  if(pl.kind==="walk"){
    if(in3d&&typeof walk3Follow==="function"){walk3Follow(k); return true;}
    if(canWalk3()){
      HOOK.shut();
      walkWith(k);
      return true;
    }
  }
  if(pl.kind==="hangout"||pl.kind==="plan"){
    const act=pl.act||sayInfer3dAct(k,pl.label);
    if(in3d&&typeof walk3DoActivity==="function"){walk3DoActivity(k,act); return true;}
    if(typeof HANGOUTS!=="undefined"&&Array.isArray(HANGOUTS)&&typeof runHangout==="function"){
      const tags=typeof wTags==="function"?wTags(k):[];
      const prefMap={bar:["h_nightcap","h_coffee","h_streetfood"],wrench:["h_wrench","h_craft"],mic:["h_freestyle","h_photo"],lookout:["h_dockwalk","h_sunset","h_coffee"],launch:["h_buoys","h_startdrill"]};
      const prefs=prefMap[act]||[];
      let h=HANGOUTS.find(x=>prefs.includes(x.id)&&(!x.ok||x.ok(k)));
      if(!h)h=HANGOUTS.find(x=>x.tags.some(tg=>tags.includes(tg))&&(!x.ok||x.ok(k)));
      if(!h)h=HANGOUTS.find(x=>!x.ok||x.ok(k));
      if(h){runHangout(k,h); return true;}
    }
  }
  if(typeof talkTo==="function"){talkTo(k); return true;}
  return false;
}

// Apply structured gameplay outcome from /api/tour-talk (`action` + `actionTitle`/`actionNote`) and return {badges, plan, cta}.
function sayApplyAction(k,o,opts){
  const res={badges:[],plan:null,cta:null,didFollow:false};
  if(!S||!P[k]||!o)return res;
  const rawIn=String(o.action||"none").toLowerCase().trim();
  const ACT_MAP={grudge_race:"race",side_bet:"race",walk_with_me:"walk",tune_boost:"tune",free_repair:"tune",midnight_run:"hangout",stunt_challenge:"race",sponsor_deal:"plan"};
  const rawAct=ACT_MAP[rawIn]||rawIn;
  if(!rawAct||rawAct==="none")return res;
  const q=P[k], p=pp(k), love=typeof romOk==="function"&&romOk(k), dk=saidK(k);
  const noNew=typeof limitNow==="function"&&!!limitNow().noNew;
  if(!Array.isArray(dk.acts))dk.acts=[];
  const firstAct=!dk.acts.includes(rawAct);
  const note=String(o.actionTitle||o.actionNote||"").replace(/[\u0000-\u001f\u007f<>{}]/g," ").trim().slice(0,45);
  const in3d=!!(opts&&opts.in3d);

  if(rawAct==="date"){
    if(!love)return res;
    // A date said yes to in a live line lands only where the written game would not refuse the same ask (conseq.js:
    // done with you, a cold mood, an unmet gate, conduct they will not stand, a third ask today). It only looks.
    if(HOOK.resist(k,"date",1))return res;
    if(firstAct){
      dk.acts.push(rawAct);
      if(p.st===0&&!noNew){if(typeof setSt==="function")setSt(k,1);else p.st=1; res.badges.push("Flirting");}
      fxDo(k,{b:2,sp:4,mem:note||("Agreed to go out together in "+(townName(S.c)||"town"))});
      res.badges.push("♥ Date Agreed");
    }
    const plan=aiPlanAdd({k,kind:"date",label:note||("Date with "+q.n),act:"lookout"});
    res.plan=plan;
    if(typeof wRelDateOk!=="function"||wRelDateOk(k)){
      res.cta={kind:"date",heart:true,label:"♥ Go on date with "+q.n+" now",run:()=>sayRunPlan(plan,{in3d})};
    }
    log("You and "+q.n+" agreed to go out"+(note?" ("+note+")":"")+".");
    return res;
  }

  // "Find me later, alone." Only from someone who can be romanced, in the Evening or at Night, sober, where the town
  // allows it, when the line itself had spark and slipping away could happen now; once a day. The button runs the same
  // scene the written game does, which checks again and fades at the door.
  if(rawAct==="secret_invite"){
    if(!sayInvOk(k,opts&&opts.sp1!=null?opts.sp1:0))return res;
    dk.acts.push(rawAct);
    fxDo(k,{sp:3});
    const plan=aiPlanAdd({k,kind:"invite",label:"Find "+q.n+" later, alone"});
    res.plan=plan;
    res.badges.push("♥ Private Invite");
    res.cta={kind:"invite",heart:true,label:"♥ Slip away with "+q.n,run:()=>sayRunPlan(plan,{in3d})};
    log(q.n+" told you where to find "+HOOK.tok("{him:"+k+"}",k)+" later.");
    return res;
  }

  if(rawAct==="commit"){
    if(!love)return res;
    if(firstAct){
      dk.acts.push(rawAct);
      if(p.st===8){
        if(typeof setSt==="function")setSt(k,2);else p.st=2;
        if(typeof jlAdd==="function")jlAdd(k,-15);else p.jl=Math.max(0,(p.jl||0)-15);
        fxDo(k,{b:3,t:3,sp:4,mem:"Talked through the break and got back together"});
        res.badges.push("♥ Back Together");
        log("You and "+q.n+" got back on the same page.");
        return res;
      }
      if(p.st===0&&!noNew){
        if(typeof setSt==="function")setSt(k,1);else p.st=1;
      }
      fxDo(k,{b:3,t:3,sp:4,mem:note||"Talked openly about where you stand"});
      res.badges.push("♥ Relationship Deepened");
    }
    const canDef=typeof wRelDefineStep==="function"&&wRelDefineStep(k);
    if(canDef){
      const plan=aiPlanAdd({k,kind:"commit",label:note||("Define things with "+q.n)});
      res.plan=plan;
      res.cta={kind:"commit",heart:true,label:"♥ "+canDef.label,run:()=>sayRunPlan(plan,{in3d})};
      log(q.n+" is ready to take things further with you.");
    }
    return res;
  }

  if(rawAct==="race"){
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:1,mem:note||("Set up a head-to-head water challenge with "+q.n)});
      res.badges.push("⚡ Race Challenge On");
    }
    const plan=aiPlanAdd({k,kind:"race",label:note||("Race vs "+q.n),act:"launch"});
    res.plan=plan;
    const isRacer=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k);
    res.cta={kind:"race",label:isRacer?"⚡ Line up grudge race vs "+q.n:"⚡ Run practice sprint with "+q.n,run:()=>sayRunPlan(plan,{in3d})};
    log(q.n+" accepted your challenge on the water.");
    return res;
  }

  if(rawAct==="walk"){
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:1});
    }
    if(in3d&&typeof walk3Follow==="function"){
      walk3Follow(k);
      res.didFollow=true;
      res.badges.push("Walking Together");
      return res;
    }
    const plan=aiPlanAdd({k,kind:"walk",label:note||("Walk the marina with "+q.n)});
    res.plan=plan;
    if(canWalk3()){
      res.cta={kind:"walk",label:"Walk the 3D marina with "+q.n,run:()=>sayRunPlan(plan,{in3d:false})};
      res.badges.push("Walking Invite");
    }
    return res;
  }

  if(rawAct==="hangout"){
    const act=sayInfer3dAct(k,(note||"")+" "+(o.say||""));
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:2,mem:note||("Agreed to "+sayActLabel(act,q.n).toLowerCase())});
      res.badges.push("Activity Agreed");
    }
    const plan=aiPlanAdd({k,kind:"hangout",label:note||sayActLabel(act,q.n),act});
    res.plan=plan;
    res.cta={kind:"hangout",label:(in3d?"Do it now: ":"Go now: ")+sayActLabel(act,q.n),run:()=>sayRunPlan(plan,{in3d})};
    log("You and "+q.n+" agreed to "+sayActLabel(act,q.n).toLowerCase()+".");
    return res;
  }

  if(rawAct==="makeup"){
    if(firstAct){
      dk.acts.push(rawAct);
      if(love){
        if(typeof jlAdd==="function")jlAdd(k,-16);else p.jl=Math.max(0,(p.jl||0)-16);
      }
      if(p.mood==="cold")p.mood="flat";
      fxDo(k,{b:2,t:3,mem:note||"Cleared the air and squashed the tension"});
      res.badges.push(love?"Air Cleared · Jealousy Cooled":"Air Cleared · +Trust");
      log("You and "+q.n+" cleared the air.");
    }
    if(love&&p.st===8){
      const plan=aiPlanAdd({k,kind:"commit",label:"Get back together with "+q.n});
      res.plan=plan;
      res.cta={kind:"commit",heart:true,label:"♥ Talk about getting back together",run:()=>sayRunPlan(plan,{in3d})};
    }
    return res;
  }

  if(rawAct==="tune"){
    if(firstAct){
      dk.acts.push(rawAct);
      if(typeof S.wear==="number"&&S.wear>0)S.wear=Math.max(0,S.wear-8);
      if(typeof xp==="function")xp("wrench",4);
      const edgeTag="ai:"+k+":"+S.leg;
      if(Array.isArray(S.edge)&&!S.edge.some(e=>e&&e.src===edgeTag)){
        S.edge.push({src:edgeTag,leg:S.leg,turn:.005});
        res.badges.push("-8% Wear · +Turn Edge");
      }else{
        res.badges.push("-8% Wear · +Wrench XP");
      }
      fxDo(k,{t:1,mem:note||"Shared a useful ski setup tip"});
      log(q.n+"'s setup tip shaved wear and dialed in your cornering.");
    }
    return res;
  }

  if(rawAct==="plan"){
    const act=sayInfer3dAct(k,(note||"")+" "+(o.say||""));
    const plan=aiPlanAdd({k,kind:"plan",label:note||("Meet up with "+q.n),act});
    res.plan=plan;
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:1,t:1,mem:note||("Made plans to meet up with "+q.n)});
      res.badges.push("Plan Saved");
    }
    res.cta={kind:"plan",label:in3d?"Do it now: "+sayActLabel(act,q.n):"Follow through: "+plan.label,run:()=>sayRunPlan(plan,{in3d})};
    log("Saved plan with "+q.n+": "+(plan.label)+".");
    return res;
  }

  return res;
}

// The visit: the same person in the same slot. Leaving and coming back in the slot continues it. pre is how things stood
// when it opened (their trust, where you stood with them, a cold mood you had earned, a shut-down earlier today): what an
// action against you has to rest on, so nothing the model says inside the visit can earn it by itself.
function visit(k){
  const id=k+":"+now();
  if(!SAY.v||SAY.v.id!==id){const p=pp(k);SAY.v={id,k,hist:[],n:0,lastImpact:null,pre:{t:p.t,st:stage(k),cold:coldEarned(k),shut:p.shut===S.dn}}}
  return SAY.v;
}

// ---------- what a reply can do on the person's own account ----------
// Six actions against you, and one invitation (secret_invite, in sayApplyAction). The model only asks. Whether an action
// may be taken, and whether it has been earned, is decided here, twice: sayNeg lists what could land now and goes out with
// the line, so the prompt offers nothing else; the landing (sayScore) asks again. Who takes which: people.json acts when a
// pack has it, otherwise what the person is to you.
//   walk_out          anyone. Earned by how the visit opened (a cold mood you earned, done with you, a shut-down today, a
//                     lie on record with trust under 35, a broken promise, a missed demand) or by the second line today
//                     that landed badly. Two days of not speaking; once a person a day.
//   revoke_access     someone with a place of their own, at trust under 25 or when walking out is earned. Their place is
//                     closed to you and trust drops 3; once a day.
//   spread_rumor      a rival, a partner or an ex, the head of a lane, at trust under 35, a grudge of 50 or a line that
//                     landed badly. A secret they know gets out, else a blind item; once a person in three days.
//   issue_ultimatum   a creditor (pay), someone with a claim on you who knows of another (drop), a racer (beat), with no
//                     demand of theirs open. A demand, as the written game makes them.
//   tip_heat          a rival, an ex or the head of another lane, at trust under 25, where crime exists, with something
//                     to tell (dirty money, a run this leg, a bar showing, money owed on the river). Once a leg in all.
//   defect_or_betray  a partner with cause (a leaked secret kept from them, word since they became your partner of you
//                     with someone else, two lies, a missed demand): love's own ending, and it is final. Or someone close
//                     and neglected on your crew: three days gone, and the town hears. Once a person.
// A request that has not been earned is dropped; revoke_access and defect_or_betray then fall back to walking out.
const SAY_NEG=["walk_out","revoke_access","spread_rumor","issue_ultimatum","tip_heat","defect_or_betray"];
const SAY_MOOD=["up","flat","down","cold"];
const sayWho=(k,act,def)=>Array.isArray(P[k].acts)?P[k].acts.includes(act):!!def;
const sayRival=k=>P[k].ri!=null||!!P[k].guest;
const sayHead=k=>{const F=FAC();return Object.keys(F).find(f=>F[f].head===k)||""};
// Money owed to k: Boyd's, or a debt kept under their id.
const sayOwed=k=>k==="boyd"?S.debt.boyd||0:k!=="fav"&&k!=="since"&&typeof S.debt[k]==="number"?S.debt[k]:0;
// Someone else you are with that k knows of: not hidden, or word of the two of you has reached k. The one with most spark.
const sayOther=k=>Object.keys(S.pp).filter(o=>o!==k&&P[o]&&romOk(o)&&partnerK(o)
    &&(!S.pp[o].hid||arr(S.rumors).some(f=>!f.dead&&ROMTAG.has(f.tag)&&f.target===o&&f.knownBy.includes(k))))
  .sort((a,b)=>(S.pp[b].sp||0)-(S.pp[a].sp||0)||(a<b?-1:1))[0]||null;
// The kinds of deadline k could set now, inside the caps demands have (one open a person, three in all, two a person a leg).
function sayDems(k){
  if(!S||!P[k])return [];
  const g=leg(),live=cqDemands();
  if((g&&g.kind==="epi")||live.some(u=>u.k===k)||live.length>=3||arr(S.ult).filter(u=>u.kind==="demand"&&u.k===k&&u.leg===S.leg).length>=2)return [];
  const out=[];
  if(sayOwed(k)>=500)out.push("pay");
  if(romOk(k)&&claimK(k)&&sayOther(k))out.push("drop");
  // Beating someone on the water needs a race you could run: a racer who will still race you (world.js wIsGrudgeRacer:
  // not done with you), in town, and your ski not impounded.
  if(wIsGrudgeRacer(k)&&!S.impound&&HOOK.inTown(k))out.push("beat");
  return out;
}
// Word that has reached partner k of you with someone else since k became your partner (gossip.js clAt): a kiss, a night,
// a date, a photo, a clip or going official. A split, a drift, word from before, or word about k never counts.
const SAY_WORD=["kiss","tryst","date","seen","clip","official"];
function sayWord(k){
  const p=pp(k),t0=p.clAt!=null?p.clAt:(p.stDn!=null?p.stDn:S.dn)*SL().length;
  return arr(S.rumors).some(f=>!f.dead&&SAY_WORD.includes(f.tag)&&f.target&&f.target!==k&&f.at0>=t0&&f.knownBy.includes(k));
}
// c is {v (the visit), low (this line landed badly), n (lines today that landed badly, this one counted), dem (the kind of
// deadline asked for)}.
function sayWalkOk(k,c){
  const p=pp(k),pre=c.v.pre||{};
  return !!(pre.cold||pre.st<0||pre.shut||(p.lied>0&&pre.t<35)||(p.prom&&p.prom.ok===false)||(CQR().miss||{})[k]===S.leg||c.n>=2);
}
function sayNegOk(k,act,c){
  const q=P[k],g=leg();if(!S||!q||HOOK.lockOf(k)||(g&&g.kind==="epi"))return false;
  const p=pp(k),pre=c.v.pre||{},did=arr(saidK(k).acts).includes(act);
  switch(act){
    case "walk_out":return sayWho(k,act,true)&&!did&&sayWalkOk(k,c);
    case "revoke_access":{const at=venueOf(k);
      return sayWho(k,act,true)&&!did&&!!at&&!banAt(at)&&banCan(at)&&(pre.t<25||sayWalkOk(k,c))}
    case "spread_rumor":return sayWho(k,act,sayRival(k)||partnerK(k)||p.st===4||!!sayHead(k))&&!(p.sprDn!=null&&S.dn-p.sprDn<3)
      &&(pre.t<35||((S.rv[k]||{}).g||0)>=50||!!c.low||c.n>=2);
    case "issue_ultimatum":{const d=sayDems(k);return sayWho(k,act,true)&&(c.dem?d.includes(c.dem):d.length>0)}
    case "tip_heat":{const head=sayHead(k);
      return sayWho(k,act,sayRival(k)||p.st===4||(!!S.faction&&!!head&&head!==S.faction))&&!shieldK(k,"crime")&&crimeOk()&&pre.t<25
        &&CQR().tipLeg!==S.leg&&tipRoom()>0&&(S.dirty>0||lightBars()>=1||S.debt.boyd>0||arr(S.runs).some(x=>g&&x.dn>=legStart(g)))}
    case "defect_or_betray":
      if(p.defDn!=null||!sayWho(k,act,true))return false;
      if(partnerK(k))return S.sec.some(x=>!x.done&&x.out&&x.k!==k&&rumKept(x).includes(k))||sayWord(k)||p.lied>=2||(CQR().miss||{})[k]===S.leg;
      // Someone on your crew (or travelling with you) who is close and neglected: the same people the poach clock takes.
      return betrayers().includes(k)&&(arr((g||{}).crew).includes(k)||!!q.trav||!!p.trav);
  }
  return false;
}
// What could land now, for the request: each action as if this line were to land badly.
function sayNeg(k){const v=visit(k),c={v,low:true,n:(saidK(k).neg||0)+1};return SAY_NEG.filter(a=>sayNegOk(k,a,c))}
// Whether a private invitation could land: sp1 is the line's own spark (null when only asking whether one could).
function sayInvOk(k,sp1){
  return romOk(k)&&sayWho(k,"secret_invite",true)&&!HOOK.lockOf(k)&&!arr(saidK(k).acts).includes("secret_invite")
    &&["e","n"].includes(slotId(S.sl))&&!S.drunk&&!limitNow().restraint&&wRelDateOk(k)&&(sp1==null||sp1>=2);
}
// Carries out an action against you through the written game's own functions, and returns the caption its panel shows:
// "" if the game could not carry it out after all, and then nothing has changed. forced is the walk-out that a day's
// losses bring by themselves: it costs nothing more than the line already did.
function sayNegDo(k,act,o,forced){
  const q=P[k],p=pp(k),dk=saidK(k),n=q.n;let cap="";
  if(act==="walk_out"){
    if(lockSet(k,forced?{days:2,why:"walkout",cost:{b:0,t:0}}:{days:2,why:"walkout"}))cap=n+" is done talking to you. Give it days, not hours.";
  }else if(act==="revoke_access"){
    const at=venueOf(k);
    if(at&&banSet(at,{by:k,why:"revoked"})){trust(k,-3);cap="You're not welcome at "+L[at].n+". "+n+"'s word."}
  }else if(act==="spread_rumor"){
    // What k would pass on: never romance from the young or the shielded, never crime from someone shielded from it.
    p.sprDn=S.dn;rumorSpread(k,null,f=>rumTalks(k,f));cap=n+" is already talking. The town will hear it.";
  }else if(act==="issue_ultimatum"){
    const tpl=String(o.demand||""),owed=sayOwed(k);
    const u=sayDems(k).includes(tpl)?demandAdd(k,{tpl,o:tpl==="drop"?sayOther(k):tpl==="beat"?k:null,n:tpl==="pay"?cl(owed,500,8000):0,slots:6,shown:1,
      stake:tpl==="pay"&&k==="boyd"&&crimeOk()?"heat":undefined}):null;
    if(u)cap=u.label+".";
  }else if(act==="tip_heat"){
    if(tipHeat(cl(Math.round(+o.heat)||15,15,25))>0){CQ().tipLeg=S.leg;if(lightBars()>=2)descWrite(k);cap=n+" makes a call. The patrol has your hull."}
  }else if(act==="defect_or_betray"){
    if(partnerK(k)){p.defDn=S.dn;p.endLive=now();pq("end:"+k);cap=n+" is ending it."}
    else if(lockSet(k,{days:3,why:"defect"})){p.defDn=S.dn;rumorLog({tag:"defect",target:k});cap=n+" is taking other calls now."}
  }
  if(cap){if(!Array.isArray(dk.acts))dk.acts=[];dk.acts.push(act)}
  return cap;
}
// One reply lands, the same in the dialog and on the dock: the line is counted, its numbers are clamped and applied, the
// mood moves, the note is remembered, and what the reply does is carried out. Gains stop at SAY.cap a person a day; losses
// are never capped. A reply lifts a mood freely (a cold you earned thaws one step only, to down, as listening does),
// lowers it one step, and reaches cold only when the line landed badly, which makes it a cold you earned. Returns
// {gb, gt, gsp, neg, res}: neg is {act, cap} when an action against you landed, and then the conversation is over; res is
// what a deal gave (sayApplyAction).
function sayScore(k,o,in3d){
  const p=pp(k),v=visit(k),d=said(),dk=saidK(k),love=romOk(k);
  d.n++;dk.n++;v.n++;
  meet(k);p.cx=S.dn;
  const int=(x,lo,hi)=>cl(Math.round(+x)||0,lo,hi),room=sum=>Math.max(0,SAY.cap-Math.max(0,sum||0));
  let gb=int(o.bond,-6,4),gt=int(o.trust,-8,4),gsp=love?int(o.spark,-5,5):0;
  const sp1=gsp;
  if(gb>0)gb=Math.min(gb,room(dk.b));if(gt>0)gt=Math.min(gt,room(dk.t));if(gsp>0)gsp=Math.min(gsp,room(dk.sp));
  // A line that landed badly: a falling number, or a reply that asks to act against you.
  const raw=String(o.action||"none").toLowerCase().trim(),asked=SAY_NEG.includes(raw),low=gb<0||gt<0||gsp<0;
  if(low||asked)dk.neg=(dk.neg||0)+1;
  // A reply that asks to act against you is a line that landed badly even when its numbers do not fall, so it is judged
  // as one here, as it was counted as one above.
  const c={v,low:low||asked,n:dk.neg||0,dem:raw==="issue_ultimatum"?String(o.demand||"none"):""};
  let act=null,forced=false;
  if(asked){
    if(sayNegOk(k,raw,c))act=raw;
    else if((raw==="revoke_access"||raw==="defect_or_betray")&&sayNegOk(k,"walk_out",c))act="walk_out";
  }
  // Walking out has its own price (lockSet), in place of the line's bond and trust.
  if(act==="walk_out"){gb=0;gt=0}
  if(gb>0)dk.b=Math.max(0,dk.b||0)+gb;else dk.lb=(dk.lb||0)+gb;
  if(gt>0)dk.t=Math.max(0,dk.t||0)+gt;else dk.lt=(dk.lt||0)+gt;
  if(gsp>0)dk.sp=Math.max(0,dk.sp||0)+gsp;
  const fx={};if(gb)fx.b=gb;if(gt)fx.t=gt;if(gsp)fx.sp=gsp;
  const at=Math.max(0,SAY_MOOD.indexOf(p.mood)),to=SAY_MOOD.indexOf(o.mood);
  let cold=false;
  if(to>=0){
    let i=to<=at?to:at+1;
    if(i<at&&coldEarned(k))i=2;
    if(i===3&&at<3&&!(low||asked))i=2;
    if(i!==at){fx.mood=SAY_MOOD[i];cold=i===3}
  }
  const note=String(o.note||"").replace(/[\u0000-\u001f\u007f<>{}]/g," ").replace(/\s+/g," ").trim().slice(0,90);
  if(note&&!arr(p.mem).some(m=>String(m).toLowerCase()===note.toLowerCase()))fx.mem=note;
  fxDo(k,fx);
  if(cold)p.coldDn=S.dn;
  // A day's losses with one person reaching trust 16 or bond 12: they walk out, whatever the reply asked for.
  const g=leg();
  if(!act&&low&&((dk.lt||0)<=-16||(dk.lb||0)<=-12)&&!HOOK.lockOf(k)&&!(g&&g.kind==="epi")&&!arr(dk.acts).includes("walk_out")){act="walk_out";forced=true}
  let neg=null,res={badges:[],plan:null,cta:null,didFollow:false};
  if(act){const cap=sayNegDo(k,act,o,forced);if(cap)neg={act,cap,forced}}
  if(!neg)res=sayApplyAction(k,o,{in3d:!!in3d,sp1});
  // The word that went out with this line (sayRum) has now been said to your face: the greeting will not repeat it.
  for(const id of arr(v.rum)){const f=arr(S.rumors).find(x=>x.id===id);if(f&&!f.read.includes(k))f.read.push(k)}
  return {gb,gt,gsp,neg,res};
}
// An action against you plays as one panel: what they said, then what it did, in the game's own words. The conversation
// is over, and leaving the panel spends the slot, as leaving any conversation does.
function sayNegScene(k,say,cap){
  const q=P[k],v=visit(k);
  sayVoiceStop();v.lastImpact=null;HOOK.shut();
  modal(q.n,`<p class="say"><b>${esc(q.n)}</b> ${esc(say)}</p><p class="cap">${esc(cap)}</p>`,[["Go on",()=>sayBye(k)]],0,sayPanel(k,!!v.remote));
}
// The lines left to say to k now. Someone who is not speaking to you (a lockout, conseq.js) takes none, which also takes
// "in your own words" off every menu that offers it.
const sayLeft=k=>{if(HOOK.lockOf(k))return 0;const id=k+":"+now(),vn=SAY.v&&SAY.v.id===id?SAY.v.n:0;return Math.min(SAY.visit-vn,SAY.day-said().n,SAY.person-saidK(k).n)};
const sayRemote=(k,o)=>o&&o.remote!=null?!!o.remote:HOOK.where(k)!==S.at;
// The panel: the place (or the phone) with the person's face, the words over it.
const sayPanel=(k,remote)=>({kind:"card",bg:remote?"black":S.at,who:[[k,pp(k).mood]]});

// Contextual starter prompt chips so players immediately see what live AI chat can trigger (strictly age & shield safe).
function sayPrompts(k,in3d){
  if(!P||!P[k])return [];
  const q=P[k], p=pp(k), love=typeof romOk==="function"&&romOk(k);
  const role=String(q.role||"").toLowerCase();
  const canDrink=!(typeof youngK==="function"&&youngK(k))&&(typeof wDrinkOk!=="function"||wDrinkOk(k))&&!(typeof shieldK==="function"&&shieldK(k,"nightlife"));
  const list=[], push=(t,cls="")=>{if(t&&!list.some(x=>x.t===t))list.push({t,cls});};
  if(love){
    if((p.jl||0)>=20||p.mood==="cold"||p.st===8)push("Stop dodging me — let's clear the air.","rom");
    else if(typeof HOOK.heartOk==="function"&&HOOK.heartOk(k,{heart:true,gate:"ask"}))push("Skip this crowd. Slip away with me tonight?","rom");
    else if((p.sp||0)>=25||(p.b||0)>=35)push("You've been looking at me all night — say it.","rom");
    else push("Meet me by the quiet end of the pier?","rom");
  }
  if(typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k))push("Put money on the buoys — line up against me.","hot");
  if(/mechanic|wrench|fabricator|hull|shop/.test(role)||(S&&(S.wear||0)>=18))push("Dial in my ski — what's hiding half a second?","hot");
  if(/music|rapper|dj|producer|singer|club|artist/.test(role)||k==="lux")push("Drop a late set at the east stage with me?","hot");
  if(canDrink)push("Let me buy you a strong drink at Velvet Tide.");
  if(!in3d&&canWalk3())push("Walk the dark end of the marina with me.");
  push("Who's talking big in the paddock this week?");
  push("Watch the water with me for a minute?");
  return list.slice(0,3);
}

// ---------- Voice-to-Voice Live AI (browser-native SpeechRecognition mic + per-character TTS replies) ----------
const SAY_VOICE={rec:null,recBtn:null,active:false};
const sayMicOk=()=>typeof window!=="undefined"&&!!(window.SpeechRecognition||window.webkitSpeechRecognition);
const sayVoiceOk=()=>typeof window!=="undefined"&&!!window.speechSynthesis&&typeof SpeechSynthesisUtterance==="function";
function sayVoiceOn(){
  if(!sayVoiceOk())return false;
  try{return localStorage.getItem("tour.voice")==="1";}catch(e){return false;}
}
function sayVoiceToggle(){
  if(!sayVoiceOk())return false;
  const next=!sayVoiceOn();
  try{localStorage.setItem("tour.voice",next?"1":"0");}catch(e){}
  if(!next)sayVoiceStop();
  return next;
}
function sayVoiceStop(){
  if(SAY_VOICE.rec){try{SAY_VOICE.rec.abort();}catch(e){} SAY_VOICE.rec=null;}
  if(SAY_VOICE.recBtn){SAY_VOICE.recBtn.classList.remove("live");SAY_VOICE.recBtn=null;}
  SAY_VOICE.active=false;
  if(sayVoiceOk()){try{window.speechSynthesis.cancel();}catch(e){}}
}
function saySpeak(k,text){
  if(!sayVoiceOk()||!text)return;
  const clean=String(text).replace(/[*_`~#<>]/g,"").replace(/\s+/g," ").trim();
  if(!clean)return;
  try{
    const ss=window.speechSynthesis;
    ss.cancel();
    const u=new SpeechSynthesisUtterance(clean);
    const q=(P&&P[k])||{};
    const fem=typeof castOfK==="function"&&q.cast?castOfK(k)==="w":q.g==="she";
    let h=0;for(let i=0;i<String(k||"").length;i++)h=(h*31+String(k).charCodeAt(i))|0;
    const uHash=Math.abs(h);
    const voices=ss.getVoices?ss.getVoices().filter(v=>/^en/i.test(v.lang||"")):[];
    if(voices.length){
      const femRe=/samantha|victoria|karen|moira|tessa|serena|ava|allison|zira|aria|jenny|natasha|female|woman/i;
      const maleRe=/daniel|alex|aaron|fred|oliver|arthur|david|mark|guy|ryan|male|man/i;
      const pref=voices.filter(v=>fem?femRe.test(v.name):maleRe.test(v.name));
      const pool=pref.length?pref:voices;
      u.voice=pool[uHash%pool.length];
    }
    u.pitch=(fem?1.04:0.93)+((uHash%7)-3)*0.025;
    u.rate=0.98+((uHash>>3)%5)*0.02;
    u.volume=0.95;
    ss.speak(u);
  }catch(e){}
}
function sayMicToggle(inpId,btn,onAutoSend){
  if(!sayMicOk())return;
  if(SAY_VOICE.active){sayVoiceStop();return;}
  try{
    if(sayVoiceOk())window.speechSynthesis.cancel();
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const rec=new SR();
    rec.lang="en-US"; rec.interimResults=true; rec.maxAlternatives=1; rec.continuous=false;
    SAY_VOICE.rec=rec; SAY_VOICE.recBtn=btn||null; SAY_VOICE.active=true;
    if(btn)btn.classList.add("live");
    let finalTxt="";
    rec.onresult=ev=>{
      let txt="";
      for(let i=ev.resultIndex;i<ev.results.length;i++){
        txt+=ev.results[i][0].transcript;
        if(ev.results[i].isFinal)finalTxt=txt;
      }
      const inp=$(inpId);
      if(inp&&txt.trim()){
        inp.value=txt.trim().slice(0,200);
        inp.dispatchEvent(new Event("input",{bubbles:true}));
      }
    };
    const done=()=>{
      const sendTxt=finalTxt.trim();
      SAY_VOICE.rec=null;
      if(SAY_VOICE.recBtn){SAY_VOICE.recBtn.classList.remove("live");SAY_VOICE.recBtn=null;}
      SAY_VOICE.active=false;
      if(sendTxt&&typeof onAutoSend==="function")onAutoSend(sendTxt);
    };
    rec.onerror=done; rec.onend=done;
    rec.start();
  }catch(e){sayVoiceStop();}
}
if(typeof document!=="undefined"){
  document.addEventListener("visibilitychange",()=>{if(document.hidden)sayVoiceStop();});
}

function sayOpen(k,o){
  if(!P[k])return;
  const v=visit(k),q=P[k],p=pp(k),left=sayLeft(k),remote=sayRemote(k,o);v.remote=remote;
  if(o&&o.owe)v.owe=1;
  if(o&&o.seed){
    const sd=String(o.seed).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,200);
    const last=v.hist[v.hist.length-1];
    if(sd&&(!last||last.r!=="them"||last.t!==sd)){v.hist.push({r:"them",t:sd});v.hist=v.hist.slice(-8)}
  }
  const hist=v.hist.slice(-4).map(h=>`<p class="say${h.r==="me"?" me":""}"><b>${h.r==="me"?"You":esc(q.n)}</b> ${esc(h.t)}</p>`).join("");
  const ch=[];
  let x=hist;
  const imp=v.lastImpact;
  if(imp&&imp.badges&&imp.badges.length){
    x+=`<div class="say-imp">${imp.badges.map(b=>`<span>${esc(b)}</span>`).join("")}</div>`;
  }
  if(left>0&&sayOn()){
    const chips=sayPrompts(k,false);
    const chipHtml=chips.length?`<div class="say-chips" aria-label="Conversation ideas">${chips.map(c=>`<button type="button" class="say-chip${c.cls?" "+c.cls:""}" data-saychip="${esc(c.t)}">${esc(c.t)}</button>`).join("")}</div>`:"";
    const micBtn=sayMicOk()?`<button type="button" class="say-mic" data-saymic="say" aria-label="Speak line with microphone" title="Speak with mic">🎙</button>`:"";
    const vOn=sayVoiceOn();
    const spkBtn=sayVoiceOk()?`<button type="button" class="say-spk${vOn?" on":""}" data-sayvoice="${esc(k)}" aria-label="${vOn?"Mute character voice":"Speak character replies aloud"}" title="${vOn?"Voice on":"Voice off"}">${vOn?"🔊":"🔇"}</button>`:"";
    x+=`<label class="sayl" for="say">${remote?"On the phone with ":"Say something to "}${esc(q.n)}</label>`+
      `<div class="say-in-row"><input id="say" class="sayin" type="text" maxlength="200" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" aria-describedby="say-note">${micBtn}${spkBtn}</div>`+
      chipHtml+
      `<p class="fine" id="say-note">An AI model reads what you type and replies in character. Deals you make carry into the game. So does a line that lands badly.</p>`;
    // Say it waits for words: a tap with nothing typed would only redraw this.
    ch.push(["Say it",()=>saySend(k),true]);
  // Not speaking to you: no words go through. Leaving closes the panel, and spends the slot only if one was owed.
  }else if(HOOK.lockOf(k))x=`<p class="cap">${esc(q.n)} isn't speaking to you.</p>`;
  else x+=`<p class="cap">${esc(q.n)} has said enough for now.</p>`;
  if(imp&&imp.cta&&typeof imp.cta.run==="function"&&!HOOK.lockOf(k)){
    ch.push([imp.cta.label,()=>{const fn=imp.cta.run; v.lastImpact=null; sayVoiceStop(); HOOK.shut(); fn();}]);
  }
  ch.push(["Leave it there",()=>sayBye(k)]);
  if(!v.owe)ch.push(["Back to written choices",()=>sayBack(k)]);
  modal(q.n,x,ch,0,sayPanel(k,remote));
}
// Typing turns Say it on; Enter sends; tapping a starter chip fills #say and enables Say it; mic & voice buttons work inline.
root.addEventListener("click",e=>{
  const mic=e.target&&e.target.closest?e.target.closest("[data-saymic]"):null;
  if(mic){
    e.stopPropagation();
    const inpId=mic.getAttribute("data-saymic")||"say";
    sayMicToggle(inpId,mic,txt=>{
      const b=$("sheet")&&$("sheet").querySelector('[data-ch="0"]');
      if(inpId==="say"&&b&&!b.disabled)b.click();
    });
    return;
  }
  const spk=e.target&&e.target.closest?e.target.closest("[data-sayvoice]"):null;
  if(spk){
    e.stopPropagation();
    const k=spk.getAttribute("data-sayvoice");
    const on=sayVoiceToggle();
    spk.classList.toggle("on",on);
    spk.textContent=on?"🔊":"🔇";
    if(on&&k&&S&&P&&P[k]){
      const v=visit(k),lastThem=[...v.hist].reverse().find(h=>h.r==="them");
      if(lastThem)saySpeak(k,lastThem.t);
    }
    return;
  }
  const chip=e.target&&e.target.closest?e.target.closest("[data-saychip]"):null;
  if(!chip)return;
  const inp=$("say");
  if(!inp)return;
  inp.value=chip.getAttribute("data-saychip")||"";
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  try{inp.focus();}catch(err){}
});
root.addEventListener("input",e=>{
  if(!e.target||e.target.id!=="say"||!modal.ch[0]||modal.ch[0][0]!=="Say it")return;
  const on=!!e.target.value.trim();modal.ch[0][2]=!on;
  const b=$("sheet")&&$("sheet").querySelector('[data-ch="0"]');if(b)b.disabled=!on;
});
root.addEventListener("keydown",e=>{
  if(!e.target||e.target.id!=="say"||e.key!=="Enter")return;
  e.preventDefault();e.stopPropagation();
  const b=$("sheet")&&$("sheet").querySelector('[data-ch="0"]');if(b&&!b.disabled)b.click();
});

// Compact latest race & series context (omitted before any race is run; never carries player name or number).
function sayRace(){
  const ls=legs(),res=S.res||{};let g=null,x=null,mid=0;
  for(let i=ls.length-1;i>=0;i--){const lg=ls[i],r=res[lg.id];if(r&&r.done&&!r.skipped){g=lg;x=r;break}}
  if(!x){const cur=leg(),r=cur&&res[cur.id];if(r&&r.m1){g=cur;x=r;mid=1}}
  const tab=S.tab||{};
  if(!x&&!tab.pos&&!(S.grudge&&(S.grudge.w||S.grudge.l))&&!(S.mic&&S.mic.kind))return null;
  const o={};
  if(x&&g){
    if(g.c)o.leg=g.c;
    if(mid){
      o.mid=1;
      if(x.m1.out)o.band="dnf";else if(x.m1.p)o.p=x.m1.p;
      if(x.crash)o.crash=1;
      if(arr(x.mahead).length)o.beat=arr(x.mahead).slice(0,2);
      if(arr(x.mbehind).length)o.lost=arr(x.mbehind).slice(0,2);
    }else{
      if(x.p)o.p=x.p;if(x.band)o.band=x.band;
      if(x.crash)o.crash=1;if(x.holeshot||x.hs1)o.hs=1;
      if(arr(x.ahead).length)o.beat=arr(x.ahead).slice(0,2);
      if(arr(x.behind).length)o.lost=arr(x.behind).slice(0,2);
    }
    if(x.calledout)o.call=x.calledout;
  }
  if(tab.pos){
    o.pos=tab.pos;
    if(tab.gap)o.gap=tab.gap;
    if(tab.leaderk)o.ldr=tab.leaderk;
    if(tab.wins)o.wins=tab.wins;
    if(tab.streak>=2)o.streak=tab.streak;
  }
  if(S.grudge&&(S.grudge.w||S.grudge.l)){
    o.gr={w:S.grudge.w|0,l:S.grudge.l|0};
    if(S.grudge.last&&S.grudge.last.k)o.gr.vs=S.grudge.last.k;
  }
  if(S.mic&&S.mic.kind)o.mic=S.mic.kind;
  return Object.keys(o).length?o:null;
}
// Compact rivalry snapshot when speaking to a track rival (Camille, Nico).
function sayRv(k){
  const q=P[k],x=q&&q.ri!=null&&S.rv&&S.rv[k];if(!x)return null;
  const o={g:Math.round(x.g||0),r:Math.round(x.r||0)},h=arr(x.h2h);
  if((h[0]||0)+(h[1]||0)>0){o.w=h[0]|0;o.l=h[1]|0}
  return o;
}
// Compact relationship & heat dynamics (omitted when none apply).
function sayRel(k,p,love){
  const q=P[k],o={};
  if(love){
    const clm=typeof claimK==="function"?claimK(k):(typeof claimOf==="function"&&claimOf(k));
    if(clm&&p.cx!=null&&p.cx>=0&&S.dn-p.cx>=3)o.days=S.dn-p.cx;
    const others=(typeof claimsK==="function"?claimsK():typeof claims==="function"?claims():[]).filter(x=>x!==k);
    if((clm||(p.jl||0)>=25)&&others.length)o.other=1;
    if((clm||(p.sp||0)>=25)&&others.some(x=>HOOK.inTown(x)))o.tr=1;
    if(p.st===8)o.brk=1;
    if(p.excl)o.excl=1;
  }
  if(p.lied>0)o.lied=1;
  if(p.prom&&p.prom.ok===false)o.prom="broken";
  const bars=typeof lightBars==="function"?lightBars():0;
  if(bars>=2&&!(CITY0&&CITY0.crime===false)&&!(q&&arr(q.shield).includes("crime")))o.heat=bars;
  return Object.keys(o).length?o:null;
}
// Compact capability flags so Gemini knows what real game outcomes are possible right now: the deals, and what this
// person could do against you (neg), the kinds of deadline (dem) and a private invitation (inv).
function sayCaps(k,love,remote){
  const o={};
  if(love&&typeof HOOK.heartOk==="function"&&HOOK.heartOk(k,{heart:true,gate:"ask"}))o.date=1;
  if(love&&typeof wRelDefineStep==="function"&&wRelDefineStep(k))o.commit=1;
  if(typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k))o.race=1;
  if(!remote&&canWalk3())o.walk=1;
  const neg=sayNeg(k);if(neg.length)o.neg=neg;
  if(neg.includes("issue_ultimatum"))o.dem=sayDems(k);
  if(love&&sayInvOk(k,null))o.inv=1;
  return Object.keys(o).length?o:null;
}
// The two things that have reached k about you and have not been said yet, as a tag and the id of whoever each is about:
// the server writes the sentence. They are chosen once a visit, so the scene stays the same from line to line.
function sayRum(k,v){
  if(!v.rum)v.rum=rumPick(k).map(f=>f.id);
  return v.rum.map(id=>arr(S.rumors).find(f=>f.id===id&&!f.dead)).filter(Boolean).map(f=>({t:f.tag,o:f.target||""}));
}
// The deadlines k would know of: their own demands and ultimatums, and anyone's demand for money or a race.
function sayUlts(k){
  const n4=SL().length,out=[];
  for(const u of arr(S.ult)){
    if(u.done||out.length>=3)continue;
    const own=u.k===k,t=u.kind==="demand"?u.tpl:"ult";
    if(!own&&t!=="pay"&&t!=="beat")continue;
    const row={t,left:Math.max(0,(u.dueSl!=null?u.due*n4+u.dueSl:(u.due+1)*n4)-now())};
    if(own)row.own=1;if(u.o)row.o=u.o;
    out.push(row);
  }
  return out;
}
// The body: short fields only, as tour-talk.mts reads them.
function sayBody(k,t,remote){
  const q=P[k],p=pp(k),v=visit(k),love=typeof romOk==="function"&&romOk(k);
  const place=(L[S.at]&&L[S.at].n)||S.at||"";
  const seen=new Set(),mem=[];
  for(const m of arr(p.mem)){const s=String(m).slice(0,90),key=s.toLowerCase();if(s&&!seen.has(key)){seen.add(key);mem.push(s);if(mem.length>=4)break}}
  const kn=p.know>=70?3:p.know>=50?2:p.know>=30?1:cl(p.know|0,0,3);
  const b={c:q.c,who:k,say:t,at:(place.length<=12?place:S.at||"").slice(0,12),hour:hourNow(),day:Math.max(1,S.dn-dnOf((legs()[0]||{}).from||"2026-11-01")+1),
    mood:p.mood,stage:stage(k),know:kn,bond:Math.round(p.b),trust:Math.round(p.t),wo:Math.round(p.wo||0),
    mem,hist:v.hist.slice(-6).map(h=>({r:h.r,t:h.t.slice(0,200)})),remote};
  if(S.c&&(q.c==="tr"||S.c!==q.c))b.town=S.c;
  const c=q.cast?castOfK(k):null;if(c)b.cast=c;
  // Romance goes only with someone who can be romanced; for the young and the shielded nothing of it is sent.
  if(love){const tell=typeof sparkTell==="function"?sparkTell(k):"";
    b.state=p.st|0;b.spark=tell==="Cooling"?"cooling":String([80,60,40,20].find(n=>(p.sp||0)>=n)||0);b.jl=Math.round(p.jl||0)}
  const rc=sayRace();if(rc)b.race=rc;
  const rv=sayRv(k);if(rv)b.rv=rv;
  const rl=sayRel(k,p,love);if(rl)b.rel=rl;
  const cp=sayCaps(k,love,remote);if(cp)b.caps=cp;
  // The consequence spine: word that has reached them, your lane and whether it is theirs, deadlines, and whether you
  // have already pushed today (a shut-down, or a second push of a kind) or are under their gate.
  const rum=sayRum(k,v);if(rum.length)b.rum=rum;
  if(S.faction){const F=FAC(),mine=F[S.faction],theirs=Object.keys(F).find(f=>F[f].head===k||arr(F[f].key).includes(k));
    if(mine)b.fac={f:S.faction,own:theirs?(theirs===S.faction?1:-1):0}}
  const ul=sayUlts(k);if(ul.length)b.ults=ul;
  // Listening twice is not pushing: only the pushes resistance counts (conseq.js rxAdd) are read here.
  if(p.shut===S.dn||(p.rx&&p.rx.dn===S.dn&&Object.entries(p.rx.n||{}).some(([kind,x])=>kind!=="listen"&&x>=2)))b.push=1;
  if(!gatePass(k))b.gate=1;
  return b;
}
function saySend(k){
  const el=$("say"),t=(el?el.value:"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,200),v=visit(k),q=P[k],remote=!!v.remote;
  if(!t||sayLeft(k)<=0||!sayOn())return sayOpen(k,{remote});
  const my=++SAY.seq,ctl=typeof AbortController==="function"?new AbortController():null,to=setTimeout(()=>ctl&&ctl.abort(),SAY.wait);
  modal(q.n,`<p class="say me"><b>You</b> ${esc(t)}</p><p class="cap" role="status">${esc(q.n)} thinks about that.</p>`,
    [["Never mind",()=>{SAY.seq++;clearTimeout(to);ctl&&ctl.abort();sayOpen(k,{remote})}]],0,sayPanel(k,remote));
  let st=0;
  fetch(SAY.url,{method:"POST",headers:{"content-type":"application/json"},signal:ctl?ctl.signal:undefined,body:JSON.stringify(sayBody(k,t,remote))})
    .then(r=>{st=r.status;if(!r.ok)throw st;return r.json()})
    .then(o=>{clearTimeout(to);if(my===SAY.seq)sayLand(k,t,o)})
    .catch(()=>{clearTimeout(to);if(my!==SAY.seq)return;
      if(st===403||st===404||st===405||st===503)SAY.off=1;else if(st===429)SAY.until=SAY.now()+60000;
      sayFail(k,st)});
}
// The reply lands: shown escaped, and everything it changes goes the way a tap's changes do (did1): the numbers and what
// the reply does (sayScore), then either the box again for the next line, or, when the reply acted against you, one panel
// that ends the conversation.
function sayLand(k,t,o){
  const q=P[k],v=visit(k),say=String(o&&o.say||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,420);
  if(!say||S.over)return sayFail(k,0);
  if(o.crisis){HOOK.shut();modal("A moment out of the game",`<p>${esc(say)}</p>`,[["Back to the game",()=>sayOpen(k,{remote:v.remote})]]);return}
  const love=typeof romOk==="function"&&romOk(k),more=[];
  did1(()=>{
    const spBefore=love&&typeof sparkTell==="function"?sparkTell(k):"";
    const r=sayScore(k,o,false),gb=r.gb,gt=r.gt,gsp=r.gsp;
    if(v.n===1)xp("charm");
    v.hist.push({r:"me",t},{r:"them",t:say});v.hist=v.hist.slice(-8);
    log(q.n+": "+say);blog(q.n+": "+say);
    if(r.neg){sayNegScene(k,say,r.neg.cap);return}
    const spAfter=love&&typeof sparkTell==="function"?sparkTell(k):"";
    if(gsp>0&&spAfter&&spAfter!==spBefore)more.push(q.n+": "+spAfter);
    const impBadges=[];
    if(gb)impBadges.push((gb>0?"+":"")+gb+" Bond");
    if(gt)impBadges.push((gt>0?"+":"")+gt+" Trust");
    if(gsp)impBadges.push(gsp>0?"♥ Spark up":"Spark cooled");
    for(const b of r.res.badges){impBadges.push(b);more.push(q.n+": "+b)}
    v.lastImpact=(impBadges.length||r.res.cta)?{badges:impBadges,cta:r.res.cta}:null;
    HOOK.shut();sayOpen(k,{remote:v.remote});
  });
  // What changed pops up from did1; the spark tell and what a deal gave are added to it.
  if(more.length)HOOK.toast(more);
  if(sayVoiceOn())saySpeak(k,say);
}
function sayFail(k,st){
  const v=visit(k);HOOK.shut();
  const why=st===429?"Too many lines too fast. Give it a minute.":SAY.off?"Live dialogue is switched off right now.":"Live dialogue is unavailable right now.";
  const ch=[];
  if(!v.owe)ch.push(["Back to written choices",()=>sayBack(k)]);
  ch.push(["Leave it there",()=>sayBye(k)]);
  modal(P[k].n,`<p class="cap" role="status">${esc(why)} You can keep talking with the written choices.</p>`,
    ch,0,sayPanel(k,!!v.remote));
}
// Back to the menu, the conversation goes on. Leaving after live lines spends the slot, as a chat does; leaving before
// saying anything does not.
function sayBack(k){
  sayVoiceStop();
  const v=visit(k),m=talkMenu(k).map(c=>c[0]==="Leave"&&(v.n||v.owe)?["Leave",()=>sayBye(k)]:c);
  modal(P[k].n,"",m,0,{bg:v.remote?"black":S.at,who:[[k,pp(k).mood]]});
}
function sayBye(k){sayVoiceStop();const v=visit(k);if((v.n||v.owe)&&!v.spent){v.spent=1;afterScene(1)}}

if(window.__tourTest)window.__k8=Object.assign(window.__k8||{},{SAY,sayBody,sayOpen,sayPrompts,said,visit,sayLeft,sayLand,sayApplyAction,aiPlans,sayRunPlan,
  sayScore,sayNeg,sayNegOk,sayDems,sayInvOk});
// ---------- the cloud backup ----------
// Joined into tour.js at //@cloud (docs/tour/tech.md 1.3, 1.6, §7 K8). A copy of the season on this site's server, through
// /api/tour-life (netlify/server/index.ts): the save tour1 and the pro racing's keys (holeshot.pro.*), nothing else. There
// is no account and no code to type: the server gives this browser a random id in an HttpOnly cookie (__Host-tour) on the
// first GET, and the copy belongs to that id. It brings a season back on this browser after its site data is lost, and it
// is never read by anyone else.
//
// Revisions: every PUT names the revision it was built on, and the server refuses a stale one with 409. The rule here:
//  - at start, if the server holds a season and this browser has none (no tour1, or one that never started), the server's is
//    put back and the page reloads;
//  - if the server holds a later revision than the one this browser last saw, or a PUT comes back 409, another copy of the
//    game saved since. Backing up stops and You asks which to keep: the saved copy (put back, reload) or this one (sent over
//    the saved one with the revision just read);
//  - otherwise a PUT goes up whenever the save has changed: every 30 s while playing, and when the page is hidden.
// Offline it waits; a 403, 404 or 405 (no such route here) stops it for the session. Nothing is asked before the 18+
// answer, and the switch on You (tour.cloud = "0") turns it off.
const CLOUD={url:"/api/tour-life",rk:"tour.cloud.rev",rev:null,last:"",busy:0,stop:0,st:"",at:0,remote:null,iv:0,
  reload:()=>window.__tourReload?window.__tourReload():location.reload(),every:30000,max:590000};
const cloudOn=()=>load("tour.cloud")!=="0";
const cloudKey=k=>k===KEY||/^holeshot\.pro\.[\w.]+$/.test(k);
function cloudSnap(){const o={};try{for(const k of Object.keys(localStorage).filter(cloudKey).sort())o[k]=localStorage.getItem(k)}catch(e){}return o}
const madeOf=x=>{try{const o=JSON.parse(x);return !!(o&&o.made)}catch(e){return false}};
const cloudOk=()=>cloudOn()&&adult()&&!CLOUD.stop&&typeof fetch==="function"&&globalThis.navigator?.onLine!==false;
const timeout=ms=>typeof AbortSignal!=="undefined"&&AbortSignal.timeout?AbortSignal.timeout(ms):undefined;

// Reads the server's copy. Returns false when the cloud cannot be used now.
async function cloudGet(){
  const r=await fetch(CLOUD.url,{cache:"no-store",credentials:"same-origin",signal:timeout(4000)});
  if(r.status===403||r.status===404||r.status===405){CLOUD.stop=1;CLOUD.st="off";return null}
  if(!r.ok)throw r.status;
  const o=await r.json();
  if(!o||!Number.isSafeInteger(o.revision))throw 0;
  return o;
}
async function cloudConnect(){
  const o=await cloudGet();if(!o)return false;
  const mine=Number(load(CLOUD.rk)||0),snap=o.snapshot&&typeof o.snapshot==="object"?o.snapshot:null;
  if(snap&&typeof snap[KEY]==="string"&&o.revision>mine){
    const here=load(KEY),started=madeOf(here)||!!(S&&S.made);
    if(!started&&madeOf(snap[KEY])){cloudPut(snap,o.revision);CLOUD.st="restored";CLOUD.reload();return false}
    if(started&&here!==snap[KEY]){CLOUD.remote={rev:o.revision,snap};CLOUD.stop=1;CLOUD.st="conflict";return false}
  }
  CLOUD.rev=o.revision;store(CLOUD.rk,String(o.revision));
  return true;
}
// Puts a saved copy back in place of this browser's.
function cloudPut(snap,rev){
  try{for(const k of Object.keys(localStorage).filter(cloudKey))localStorage.removeItem(k)}catch(e){}
  for(const [k,v] of Object.entries(snap))if(cloudKey(k)&&typeof v==="string")store(k,v);
  store(CLOUD.rk,String(rev));CLOUD.last="";
}
async function cloudFlush(){
  if(CLOUD.busy||!cloudOk())return;
  CLOUD.busy=1;
  try{
    if(CLOUD.rev==null&&!await cloudConnect())return;
    const data=cloudSnap(),txt=JSON.stringify(data);
    if(!data[KEY]||!madeOf(data[KEY])||txt===CLOUD.last)return;
    if(txt.length>CLOUD.max){CLOUD.st="big";return}
    const r=await fetch(CLOUD.url,{method:"PUT",credentials:"same-origin",headers:{"content-type":"application/json"},
      body:JSON.stringify({revision:CLOUD.rev,snapshot:data}),signal:timeout(8000)});
    if(r.status===409){CLOUD.rev=null;const o=await cloudGet().catch(()=>null);
      if(o&&o.snapshot)CLOUD.remote={rev:o.revision,snap:o.snapshot};CLOUD.stop=1;CLOUD.st="conflict";return}
    if(r.status===413){CLOUD.st="big";return}
    if(r.status===403||r.status===404||r.status===405){CLOUD.stop=1;CLOUD.st="off";return}
    if(!r.ok)throw r.status;
    const o=await r.json();if(!Number.isSafeInteger(o&&o.revision))throw 0;
    CLOUD.rev=o.revision;store(CLOUD.rk,String(o.revision));CLOUD.last=txt;CLOUD.st="saved";CLOUD.at=Date.now();
  }catch(e){CLOUD.st=CLOUD.st==="conflict"?"conflict":"wait"}
  finally{CLOUD.busy=0}
}
function cloudStart(){
  if(!cloudOk()||CLOUD.iv)return;
  cloudFlush().then(()=>{if(!CLOUD.stop&&!CLOUD.iv&&typeof setInterval==="function")CLOUD.iv=setInterval(()=>{if(!document.hidden)cloudFlush()},CLOUD.every)});
}
// The two answers to a conflict.
function cloudUseSaved(){const x=CLOUD.remote;if(!x)return;cloudPut(x.snap,x.rev);CLOUD.remote=null;CLOUD.reload()}
function cloudKeepMine(){const x=CLOUD.remote;CLOUD.rev=x?x.rev:null;CLOUD.remote=null;CLOUD.stop=0;CLOUD.st="";CLOUD.last="";
  if(x)store(CLOUD.rk,String(x.rev));cloudStart();cloudFlush()}

// The card on You: the switch, how it stands, and the conflict's two answers.
function cloudCard(){
  const on=cloudOn(),x=CLOUD.remote,day=s=>{try{const o=JSON.parse(s);return "day "+(o.dn-dnOf((legs()[0]||{}).from||"2026-11-01")+1)}catch(e){return "a season"}};
  const st=!on?"Off":!adult()?"":CLOUD.st==="saved"?"Saved "+new Date(CLOUD.at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})
    :CLOUD.st==="conflict"?"Another copy saved since":CLOUD.st==="off"?"Not on this site":CLOUD.st==="big"?"Too big to send"
    :globalThis.navigator?.onLine===false?"Offline: waits":CLOUD.st==="wait"?"Will try again":"On";
  let h=`<div class="card cloud"><p class="eyebrow">Cloud backup</p><div class="kv"><span>${esc(st)}</span>`+
    `<button type="button" class="mini" data-cloud="sw" aria-pressed="${on}">${on?"On":"Off"}</button></div>`;
  if(on&&x)h+=`<p class="fine">This browser's season is at ${esc(day(load(KEY)))}; the saved copy is at ${esc(day(x.snap[KEY]))}. Keep one; the other is gone.</p>`+
    `<div class="seg two"><button type="button" data-cloud="saved">Use the saved copy</button><button type="button" data-cloud="mine">Keep this one</button></div>`;
  h+=`<p class="fine">Keeps this season and your racing on this site's server, tied to this browser by a cookie. Nothing else is sent.</p></div>`;
  return h;
}
// You is ui.js's (K4); the card goes in before its Free play button.
{const you0=youView;youView=()=>{const h=you0(),c=cloudCard(),i=h.indexOf('<button type="button" class="go" data-free');return i<0?h+c:h.slice(0,i)+c+h.slice(i)}}
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t)return;
  if(t.id==="adult"){setTimeout(cloudStart,0);return}
  const c=t.dataset.cloud;if(!c||HOOK.isOpen())return;
  if(c==="sw"){store("tour.cloud",cloudOn()?"0":"1");if(cloudOn()){CLOUD.stop=0;cloudStart()}else{clearInterval(CLOUD.iv);CLOUD.iv=0}render();return}
  if(c==="saved")return modal("Use the saved copy",`<p>This browser's season is replaced by the saved one, and the page reloads.</p>`,[["Use it",cloudUseSaved],["Not now",0]]);
  if(c==="mine")return modal("Keep this one",`<p>The saved copy is replaced by this browser's season.</p>`,[["Keep this one",()=>{cloudKeepMine();setTimeout(render,0)}],["Not now",0]]);
});
if(typeof document!=="undefined"){
  document.addEventListener("visibilitychange",()=>{if(document.hidden)cloudFlush()});
  window.addEventListener("pagehide",()=>cloudFlush());
  window.addEventListener("online",()=>cloudStart());
}
cloudStart();

if(window.__tourTest)window.__k8=Object.assign(window.__k8||{},{CLOUD,cloudFlush,cloudConnect,cloudStart,cloudSnap,cloudCard,cloudUseSaved,cloudKeepMine});
// ---------- living world & anti-repetition engine ----------
// Joined into tour.js at //@world. Expands every town and every character with:
//   1. Role-, mood-, relationship- and town-aware Hangout Activities in talkMenu(k)
//   2. Dynamic Multi-Character Group Scenes when 2+ characters share a place
//   3. Rich non-repeating place flavor + spontaneous drop-ins on generic place actions
//   4. "Work the room / Walk the paddock" exploration encounters that surface unmet locals
//      and keep every visit fresh across the whole season.
// Every hangout & group scene tracks anti-repetition in S.wseen and writes memories via rem(k, ...)
// so Gemini Live Talk naturally remembers what you did together.

const wState=()=>S?(S.wseen||(S.wseen={h:{},g:{},e:[],a:{},arr:[],rc:[],gr:[],grDay:-1,day:0,gn:{},txDay:{},rdDay:{},caDay:{}})):{h:{},g:{},e:[],a:{},arr:[],rc:[],gr:[],grDay:-1,day:0,gn:{},txDay:{},rdDay:{},caDay:{}};
const wCrimeOk=()=>!(CITY0&&CITY0.crime===false);
const wDrinkOk=k=>!shieldK(k,"nightlife")&&!(CITY0&&CITY0.c==="doh");
const wRomSafe=k=>romOk(k)&&!youngK(k)&&!shieldK(k,"romance")&&HOOK.heartOk(k,{heart:true,gate:"flirt"});
const wOtherClaim=k=>{const list=typeof claimsK==="function"?claimsK():claims();return list.some(o=>o!==k)};
const wHeartSpend=()=>{if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++};
function wJlTell(k){
  if(!romOk(k)||!S.pp[k])return "";
  const j=S.pp[k].jl||0;
  return j>=70?"Ready to blow":j>=50?"Suspicious":j>=25?"On edge":"";
}
const TONE_WORD={bold:"bold",honest:"honest",sweet:"warm",funny:"playful",cool:"unbothered",wild:"wild"};
function wToneHint(k){
  const q=P[k],p=S.pp[k];
  if(!q||!p||p.b<15||!q.tones)return "";
  const love=arr(q.tones.love).map(x=>TONE_WORD[x]||x).filter(Boolean);
  if(!love.length)return "";
  return "Lights up for "+love.slice(0,2).join(" & ")+" energy";
}

// Pull a non-repeating in-character spoken line for k from their own linesOf(k) pools (greet or react).
function wVoiceLine(k,kind="listen"){
  if(!P[k])return "Good to see you.";
  const p=pp(k),ln=linesOf(k)||{};
  const norm=list=>arr(list).filter(x=>typeof x==="string"||(x&&whenOk(k,x.when))).map(x=>typeof x==="string"?x:(x&&x.x)||"").filter(Boolean);
  let pool=[];
  if(kind==="greet"){
    const st=standK(k),g=(ln.greet||{})[st]||{};
    pool=[...norm(g[p.mood]||g[p.mood==="cold"?"down":"flat"]),...norm(g.flat)];
  }
  if(!pool.length){
    const re=(ln.react||{})[kind]||(ln.react||{}).listen||(ln.react||{}).joke||{};
    pool=[...norm(re[p.mood==="cold"?"down":p.mood]||re.flat),...norm(re.flat),...norm(re.up),...norm(re.down)];
  }
  if(!pool.length)return greetOf(k)||"Good timing.";
  const uniq=[...new Set(pool)];
  const rl=p.rl||(p.rl={}),seen=rl[kind]||(rl[kind]=[]);
  let fresh=uniq.filter(x=>!seen.includes(x));
  if(!fresh.length){const last=seen[0];seen.length=0;fresh=uniq.filter(x=>x!==last);if(!fresh.length)fresh=uniq}
  const line=pick(fresh);
  seen.unshift(line);if(seen.length>Math.max(uniq.length,6))seen.length=Math.max(uniq.length,6);
  return line;
}

// Multi-turn choice builder for world.js: applies fx immediately, then opens an in-character spoken reaction
// panel with seamless handoff to Gemini 4 Neon live chat (1 slot total via owe:1).
function wChoices(k,list,title,whoList,followKs,o={}){
  const remote=!!o.remote;
  return arr(list).filter(c=>c&&(!c.ok||c.ok(k))&&(!c.heart||HOOK.heartOk(k,c))).map(c=>[
    HOOK.tok(c.t,k)+(c.cost?" · "+$$(c.cost):"")+(c.heart?" ♥":""),
    ()=>{
      if(c.cost)S.cash-=c.cost;
      if(c.heart)wHeartSpend();
      if(c.drink)S.drunk=1;
      if(c.tone)HOOK.tone(k,c.tone);
      let br=c;
      if(c.odds){
        const od=c.odds,p=P[k]?pp(k):null;let x=od.base!=null?od.base:.5;
        for(const [s,v] of Object.entries(od.lvl||{}))x+=v*lvl(s);
        if(od.b&&p)x+=od.b*p.b;if(od.t&&p)x+=od.t*p.t;
        br=r()<Math.min(.95,x)?c.win||{}:c.lose||{};
      }
      let fx=br.fx;
      if(fx&&(fx.mem||fx.memk)){
        fx=Object.assign({},fx);
        if(typeof fx.mem==="string")fx.mem=HOOK.tok(fx.mem,k);
        if(fx.memk&&typeof fx.memk==="object"){
          const mk={};for(const [mkKey,mv] of Object.entries(fx.memk))mk[mkKey]=typeof mv==="string"?HOOK.tok(mv,mkKey):mv;
          fx.memk=mk;
        }
      }
      fxDo(k,fx);if(S.over)return;
      const resTxt=br.r?HOOK.tok(br.r,k):"";
      if(resTxt)log(resTxt);
      const ks=arr(followKs).filter(x=>P[x]);
      const sp=ks[0]||k;
      const rKind=c.heart?"flirt":c.tone==="funny"?"joke":"listen";
      const spoken=br.say?HOOK.tok(br.say,sp):(P[sp]?wVoiceLine(sp,rKind):"");
      const finCh=[];
      for(const fk of ks.slice(0,2)){
        if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(fk)>0)){
          const label=ks.length>1?"Keep talking with "+P[fk].n:(remote?"Keep chatting on the phone":"Reply in your own words");
          finCh.push([label,()=>HOOK.talk(fk,{remote,seed:spoken||resTxt||"",owe:1})]);
        }
      }
      finCh.push([remote?"Hang up":"Go on",()=>afterScene(1)]);
      const pn=remote
        ?{kind:"phone",who:whoList,say:[[sp,spoken||resTxt||"Talk soon."]]}
        :{bg:S.at,who:whoList,cap:resTxt,say:spoken?[[sp,spoken]]:[]};
      cut(title,[pn],finCh,{src:"wf:"+title+":"+sp,k:sp});
    },
    !needOk(c)
  ]);
}

// Infer coarse character archetype tags from people.json metadata (works for all 70+ existing & new characters).
function wTags(k){
  const q=P[k];if(!q)return [];
  const txt=((q.role||"")+" "+(q.v||"")).toLowerCase(),t=new Set();
  if(q.ri!=null||q.guest||/rival|racer|rider|freestyle|stunt|stand-up|works team|champion/.test(txt))t.add("racer");
  if(/mechanic|wrench|crew chief|fabricator|hull|shop|parts|machinist|builder|dealer|repair|carpenter|shaper|painter|scooter/.test(txt))t.add("wrench");
  if(/music|dj|beat|rap|singer|studio|label|headliner|producer|guitar|club|choir/.test(txt))t.add("music");
  if(/broadcast|camera|docuseries|press|host|radio|reporter|photo|film|stream|dispatch/.test(txt))t.add("press");
  if(/guide|water|dock|harbour|harbor|marina|inlet|lake|sea|boat|fish|sail|inspector|guard|dive|kayak|surf|ferry|reef/.test(txt))t.add("water");
  if(/bar|cafe|coffee|food|cook|taco|diner|restaurant|baker|chef|market|taverna|kitchen|grill|lángos/.test(txt))t.add("food");
  if(/sponsor|promoter|agent|manager|principal|freight|lawyer|founder|owner|boss/.test(txt))t.add("biz");
  if(/carpenter|shaper|painter|weaver|fabricator|guitar|scooter|judge|coach/.test(txt))t.add("craft");
  if(q.town||(!q.tour&&!q.trav))t.add("local");
  if(q.tour||q.trav)t.add("tour");
  return [...t];
}

// Anti-repetition deck picker: avoids anything in `recent` until the pool is exhausted.
function wPickFresh(pool,recent,maxKeep=10){
  if(!pool.length)return null;
  const unseen=pool.filter(x=>!recent.includes(x.id));
  const hit=pick(unseen.length?unseen:pool);
  const idx=recent.indexOf(hit.id);if(idx>=0)recent.splice(idx,1);
  recent.unshift(hit.id);if(recent.length>maxKeep)recent.length=maxKeep;
  return hit;
}

function wSlotName(){const s=slotId(S.sl);return s==="m"?"morning":s==="a"?"afternoon":s==="e"?"evening":"night"}
function wPlaceKind(at){const p=L[at];if(!p)return "street";const rs=arr(p.roles);
  if(rs.includes("pits")||p.venue)return "pits";
  if(rs.includes("bar")||rs.includes("party")||/bar|club|party/.test(p.kind||""))return "bar";
  if(rs.includes("water")||rs.includes("beach")||/dock|marina|water|beach|inlet/.test(p.kind||""))return "water";
  if(rs.includes("eat")||/cafe|food|eat|diner/.test(p.kind||""))return "eat";
  if(rs.includes("work")||/shop|garage|studio/.test(p.kind||""))return "shop";
  if(rs.includes("stay")||p.lodge)return "stay";
  return p.kind||"street";
}

// ---------- 1. Contextual Hangout Activities ----------
// Each hangout returns {label, sub?, cost?, en?, heart?, run(k)} when eligible for character k right now.
const HANGOUTS=[
  {id:"h_buoys",tags:["racer","water"],slot:["m","a"],
   ok:k=>S.en>=10,
   label:k=>"Run practice buoys with "+P[k].n,sub:"1 slot · Ride XP",
   scene:k=>`You and ${P[k].n} drop in side by side while the water is open. ${P[k].n} points at the outer marker and holds up two fingers — two hot laps, no backing out.`,
   ch:k=>[
     {t:"Push hard inside on turn one",tone:"bold",fx:{b:3,t:1,en:-10,xp:{ride:8},mem:"Pushed hard on a practice buoy session together"},r:"Salt hits your visor as you carve inside. "+P[k].n+" grins across the wake."},
     {t:"Match "+P[k].n+"'s rhythm and study the line",tone:"honest",fx:{b:4,t:3,en:-8,xp:{ride:5,flow:4},mem:"Studied buoy lines together on the water"},r:P[k].n+" nods at the exit speed — you picked up a tenth on the second buoy."},
     {t:"Make it a $50 friendly sprint",tone:"wild",need:{cash:50},cost:50,ok:()=>wCrimeOk()&&!shieldK(k,"betting"),
      odds:{base:.48,lvl:{ride:.09}},
      win:{fx:{cash:100,b:3,xp:{ride:8,charm:3},mem:"Beat them in a friendly practice sprint"},r:"You edge the exit buoy by half a hull. "+P[k].n+" pays up laughing."},
      lose:{fx:{b:4,t:2,xp:{ride:6},mem:"Lost a close practice sprint and took it well"},r:P[k].n+" takes you on the last turn and pockets the fifty with a grin."}}
   ]},
  {id:"h_wrench",tags:["wrench","racer","tour"],slot:["m","a","e"],
   ok:()=>S.en>=8,
   label:k=>"Dial in a setup with "+P[k].n,sub:"1 slot · Wrench XP",
   scene:k=>`${P[k].n} has the hood popped and a tray of plugs laid out on a shop rag. "Fresh eyes," ${P[k].n} says, nodding toward the impeller and trim tabs.`,
   ch:k=>[
     {t:"Get your hands dirty and tune the intake",tone:"honest",fx:{b:4,t:3,en:-8,xp:{wrench:8},wear:-6,mem:"Spent a slot wrenching together"},r:"Two hours of grease and quiet focus. The hull feels tighter already."},
     {t:"Ask how "+P[k].n+" reads rough water setup",tone:"sweet",fx:{b:3,t:4,en:-5,xp:{wrench:5,ride:3},mem:"Traded rough-water setup notes"},r:P[k].n+" sketches the trim angle in dust on the cowling — real paddock gold."},
     {t:"Crack jokes and hand over the cold drinks",tone:"funny",fx:{b:4,pmood:4,en:-4,xp:{charm:4},mem:"Kept the shop loose during a wrench session"},r:"Half the work gets done in half the time when nobody is tight."}
   ]},
  {id:"h_tape",tags:["racer","press","biz","tour"],slot:["a","e","n"],
   ok:()=>true,
   label:k=>"Break down race tape with "+P[k].n,sub:"1 slot · Ride & Flow",
   scene:k=>`You pull up onboard clips from recent motos on a cracked tablet with ${P[k].n}. The chop looks slower on a screen until you freeze-frame the holeshot.`,
   ch:k=>[
     {t:"Freeze-frame your own mistakes first",tone:"honest",fx:{b:3,t:4,xp:{ride:6,flow:3},mem:"Reviewed race footage honestly together"},r:P[k].n+" respects someone who doesn't blame the water."},
     {t:"Study how the rivals set up turn two",tone:"cool",fx:{b:3,t:2,xp:{ride:7},mem:"Scouted rival lines on race tape together"},r:"You spot a late apex nobody else is using. Worth two boat lengths."},
     {t:"Turn it into a highlight clip for your feed",tone:"bold",fx:{b:2,fol:350,xp:{charm:4,flow:3},mem:"Cut a quick paddock clip together"},r:"Thirty seconds of slow-mo spray and a sharp caption — the comments jump."}
   ]},
  {id:"h_coffee",tags:["local","food","press","biz","wrench","water","music","racer"],slot:["m","a"],
   ok:()=>S.cash>=8,
   label:k=>"Grab coffee & gossip with "+P[k].n,sub:"1 slot · $8",
   scene:k=>`Two paper cups on a sun-warmed rail in ${CITY0.n||"town"}. ${P[k].n} leans back and watches the street wake up, finally off the clock for twenty minutes.`,
   ch:k=>[
      {t:"Ask who really runs things in "+(CITY0.n||"this town"),tone:"cool",fx:{cash:-8,b:3,t:3,en:6,xp:{charm:5},mem:"Shared morning coffee and talked local politics"},r:P[k].n+" lowers {his:"+k+"} voice and gives you the map nobody prints."},
      {t:"Tell a story from an earlier stop on tour",tone:"funny",fx:{cash:-8,b:4,t:1,en:6,pmood:3,xp:{charm:6},mem:"Laughed over coffee swapping road stories"},r:P[k].n+" laughs hard enough to spill foam on the table."},
      {t:"Just sit in the sun and catch your breath",tone:"sweet",fx:{cash:-8,b:3,t:3,en:12,pmood:4,mem:"Had a quiet, easy coffee together"},r:"No hustle, no cameras. You both leave lighter."}
    ]},
  {id:"h_streetfood",tags:["local","food","music","racer","wrench","tour"],slot:["a","e","n"],
   ok:()=>S.cash>=18,
   label:k=>"Split local street food with "+P[k].n,sub:"1 slot · $18 · Energy",
   scene:k=>`${P[k].n} knows a window two blocks off the tourist strip where the grill never cools down. Smoke, lime, and greaseproof paper on the hood of a parked car.`,
   ch:k=>[
     {t:"Let "+P[k].n+" order for both of you",tone:"sweet",fx:{cash:-18,b:5,t:2,en:14,pmood:4,mem:"Let {him:"+k+"} pick the best local food spot"},r:P[k].n+" lights up — nobody ever lets {him:"+k+"} order without asking what's in it."},
     {t:"Challenge "+P[k].n+" on the hottest sauce on the counter",tone:"wild",fx:{cash:-18,b:4,en:10,pmood:5,xp:{fit:3,charm:3},mem:"Survived the hottest pepper sauce together"},r:"Eyes watering, laughing on the curb. Instant respect from the cook too."},
     {t:"Pay the tab and ask about home",tone:"honest",fx:{cash:-18,b:4,t:4,en:12,mem:"Opened up over late street food"},r:"The food opens a door — "+P[k].n+" tells you something {he:"+k+"} usually keeps tucked away."}
   ]},
  {id:"h_freestyle",tags:["music","press","local"],slot:["a","e","n"],
   ok:()=>S.en>=6,
   label:k=>"Trade hooks & beats with "+P[k].n,sub:"1 slot · Flow XP",
   scene:k=>`A portable speaker thumps a low bassline on the tailgate while ${P[k].n} nods on the two and four. "Don't overthink it," ${P[k].n} says. "Give me eight bars about the water."`,
   ch:k=>[
     {t:"Spit something raw off the top",tone:"bold",fx:{b:4,t:2,en:-6,xp:{flow:9},mrep:2,mem:"Freestyled together off a portable speaker"},r:"Two lines land cold and "+P[k].n+" hits rewind on the beat immediately."},
     {t:"Build the rhythm together and hum a hook",tone:"sweet",fx:{b:5,t:3,en:-5,xp:{flow:7,charm:3},mrep:1,mem:"Built a hook together out by the water"},r:"It's rough on a phone mic, but the groove sticks in your head all night."},
     {t:"Let "+P[k].n+" play {his:"+k+"} favorite local track",tone:"honest",fx:{b:4,t:4,pmood:5,xp:{flow:4},mem:"Shared favorite tracks on a quiet evening"},r:"You get the whole story behind the song — and a little more of who "+P[k].n+" is."}
   ]},
  {id:"h_workout",tags:["racer","water","tour","wrench"],slot:["m","a"],
   ok:()=>S.en>=12,
   label:k=>"Train & run the seawall with "+P[k].n,sub:"1 slot · Fit XP",
   scene:k=>`Heat already shimmering off the concrete. ${P[k].n} laces up and taps a stopwatch. "Three miles to the point and back — loser buys electrolyte water."`,
   ch:k=>[
     {t:"Set a brutal pace from the first mile",tone:"bold",fx:{b:3,en:-12,xp:{fit:9},mem:"Pushed each other hard on a seawall run"},r:"Lungs burning, sweat pouring — "+P[k].n+" matches your stride the last hundred yards."},
     {t:"Keep an easy conversational pace",tone:"honest",fx:{b:4,t:3,en:-8,pmood:3,xp:{fit:6,charm:2},mem:"Jogged the seawall and talked real life"},r:"Easy miles loosen tongues faster than a bar ever does."},
     {t:"Finish with a cold plunge off the dock",tone:"wild",fx:{b:5,en:-6,pmood:6,xp:{fit:5,flow:3},mem:"Jumped off the dock together after training"},r:"The water shocks the heat right out of both of you."}
   ]},
  {id:"h_dockwalk",tags:["local","water","press","music","racer","wrench","biz"],slot:["e","n"],
   ok:()=>true,
   label:k=>"Walk the quiet docks with "+P[k].n,sub:"1 slot · Bond & Trust",
   scene:k=>`The work lights buzz over black water and moored hulls knock gently against the pilings. ${P[k].n} slows down to match your step away from the paddock noise.`,
   ch:k=>[
     {t:"Ask what "+P[k].n+" really wants after this season",tone:"honest",fx:{b:4,t:5,pmood:3,mem:"Had a real late-night talk out on the docks"},r:"For a minute the armour drops. You remember why you like "+P[k].n+"."},
     {t:"Keep it light and tease about today's drama",tone:"funny",fx:{b:4,t:2,pmood:5,xp:{charm:4},mem:"Traded jokes walking the empty docks"},r:P[k].n+"'s laugh carries across the slips."},
     {t:"Close the distance and let the silence hang",heart:true,tone:"bold",ok:k=>wRomSafe(k),
      fx:{b:3,sp:6,pmood:4,mem:"Shared a charged quiet moment out on the docks"},r:P[k].n+" doesn't step back. The harbour lights blur a little."}
   ]},
  {id:"h_nightcap",tags:["bar","music","press","biz","racer","tour"],slot:["e","n"],
   ok:k=>wDrinkOk(k)&&S.cash>=22,
   label:k=>"Split a round at the back table with "+P[k].n,sub:"1 slot · $22",
   scene:k=>`Low neon, ice clinking, and a booth in the back corner where the crowd can't hear you. ${P[k].n} slides a coaster across the table.`,
   ch:k=>[
     {t:"Toast to surviving the week",tone:"funny",drink:true,fx:{cash:-22,b:4,t:2,pmood:5,xp:{charm:4},mem:"Split a late round in a back booth"},r:"Two glasses touch and the whole week's static drops off your shoulders."},
     {t:"Trade paddock secrets — one for one",tone:"cool",drink:true,fx:{cash:-22,b:3,t:4,xp:{charm:5},mem:"Traded paddock secrets over drinks"},r:P[k].n+" leans in over the table. Now you know who's bluffing before Sunday."},
     {t:"Lean in and keep the conversation just for two",heart:true,tone:"bold",drink:true,ok:k=>wRomSafe(k),
      fx:{cash:-22,b:3,sp:7,pmood:5,mem:"Stayed late together in the corner booth"},r:"The bar thins out and neither of you checks the time."}
   ]},
  {id:"h_sunset",tags:["local","water","racer","music","press","wrench","biz"],slot:["e"],
   ok:k=>wRomSafe(k)&&pp(k).b>=15,
   label:k=>"Catch the sunset away from everyone with "+P[k].n+" ♥",sub:"1 slot · Romance",heart:true,
   scene:k=>`The sky over ${CITY0.n||"the bay"} goes copper and violet. You find a quiet stretch of seawall with ${P[k].n} where nobody is holding a phone or a clipboard.`,
   ch:k=>[
     {t:"Tell "+P[k].n+" straight that you've been thinking about {him:"+k+"}",heart:true,tone:"honest",fx:{b:4,t:3,sp:8,pmood:5,mem:"Watched the sunset together and said what was real"},r:P[k].n+" holds your gaze a beat longer than usual — quiet and completely present."},
     {t:"Dare "+P[k].n+" to skip the paddock dinner and stay out",heart:true,tone:"wild",fx:{b:3,sp:9,pmood:6,xp:{charm:3},mem:"Ditched the crowd at sunset together"},r:"A quick grin, a glance back at the road, and "+P[k].n+" says yes."},
     {t:"Keep it warm and effortless",heart:true,tone:"sweet",fx:{b:5,t:4,sp:6,pmood:5,mem:"Had an easy golden-hour evening together"},r:"Shoulder to shoulder on the warm concrete until the first stars come out."}
   ]},
  {id:"h_photo",tags:["press","music","racer","biz"],slot:["m","a","e"],
   ok:()=>true,
   label:k=>"Shoot a quick dockside reel with "+P[k].n,sub:"1 slot · Followers",
   scene:k=>`${P[k].n} angles the lens against the water glare. "Thirty seconds, zero script — let people see the real paddock, not the brochure."`,
   ch:k=>[
     {t:"Keep it gritty and real — salt, tools, truth",tone:"honest",fx:{b:4,t:3,fol:550,xp:{charm:5},mem:"Shot a raw dockside clip together"},r:"It feels unpolished in the best way. Followers tick up fast."},
     {t:"Hype up "+P[k].n+" on camera instead of yourself",tone:"sweet",fx:{b:6,t:4,fol:300,xp:{charm:4},mem:"Put {him:"+k+"} in the spotlight on camera"},r:P[k].n+" tries to wave you off, smiling the whole time."},
     {t:"Call out the whole grid for Sunday",tone:"bold",fx:{b:2,fol:850,spm:2,xp:{flow:4},mem:"Dropped a bold call-out clip together"},r:"Instant noise in the paddock. Everybody's watching your lane now."}
   ]},
  {id:"h_startdrill",tags:["racer","wrench"],slot:["m","a"],
   ok:()=>S.en>=8,
   label:k=>"Practice rubber-band starts with "+P[k].n,sub:"1 slot · Holeshot edge",
   scene:k=>`${P[k].n} stands knee-deep holding your stern while the idle burbles against the beach. "Watch my hand, not the water. Breathe out, then pin it."`,
   ch:k=>[
     {t:"Nail five launches in a row",tone:"bold",fx:{b:4,t:2,en:-9,xp:{ride:7,fit:3},edge:{launch:.008},mem:"Drilled holeshot launches together"},r:"Every launch snaps cleaner than the last. Your start feels razor sharp."},
     {t:"Swap places and hold "+P[k].n+"'s ski too",tone:"sweet",fx:{b:5,t:4,en:-8,xp:{ride:4,fit:4},mem:"Held starts for each other in the shallows"},r:"Knee-deep in cold wash, trading grins between runs. Real teamwork."}
   ]},
  {id:"h_craft",tags:["craft","wrench"],slot:["m","a","e"],
   ok:()=>S.en>=6,
   label:k=>"Learn a trick of the trade from "+P[k].n,sub:"1 slot · Craft & Wrench",
   scene:k=>`${P[k].n} clears a corner of the bench and sets down two clean tools. "Most people rush this part," ${P[k].n} says. "Watch the hands, not the clock."`,
   ch:k=>[
     {t:"Follow "+P[k].n+"'s technique step by step",tone:"honest",fx:{b:5,t:4,en:-6,xp:{wrench:7,flow:4},wear:-5,mem:"Learned hands-on craft details at {his:"+k+"} bench"},r:"Slow work turns into real touch. "+P[k].n+" nods, genuinely impressed."},
     {t:"Bring your own twist and compare notes",tone:"bold",fx:{b:4,t:3,en:-6,xp:{wrench:5,charm:4},mem:"Traded craft techniques back and forth"},r:"A friendly argument over two ways to solve the same problem — both sharper after."}
   ]},
  {id:"h_weather",tags:["water","local","press"],slot:["m","a"],
   ok:()=>true,
   label:k=>"Scout the wind & chop with "+P[k].n,sub:"1 slot · Track edge",
   scene:k=>`You and ${P[k].n} lean on the rail studying the light bands and foam streaks across ${CITY0.n||"the water"}. ${P[k].n} points past the outer marker before a single flag twitches.`,
   ch:k=>[
     {t:"Memorize the clean pocket "+P[k].n+" points out",tone:"honest",fx:{b:4,t:4,xp:{ride:6},edge:{turn:.006},mem:"Scouted local wind and chop patterns together"},r:"Knowing where the chop softens before race day is pure gold."},
     {t:"Ask how locals read weather without an app",tone:"sweet",fx:{b:5,t:4,pmood:4,xp:{flow:4},mem:"Learned old-school local weather signs together"},r:P[k].n+" lights up explaining cloud edges, birds, and smell on the wind."}
   ]},
  {id:"h_diner",tags:["local","food","racer","wrench","tour"],slot:["e","n"],
   ok:()=>S.cash>=14,
   label:k=>"Late-night plate & stories with "+P[k].n,sub:"1 slot · $14 · Energy",
   scene:k=>`A glowing corner counter after the paddock clears out. ${P[k].n} slides a hot plate across the table and lets out a long breath. "Best hour of the day."`,
   ch:k=>[
     {t:"Trade your favorite road disaster stories",tone:"funny",fx:{cash:-14,b:5,t:2,en:14,pmood:5,xp:{charm:4},mem:"Traded road disaster stories over a late-night plate"},r:"By dessert you're both laughing hard enough the cook asks what happened."},
     {t:"Ask "+P[k].n+" about the life {he:"+k+"} had before all this",tone:"honest",fx:{cash:-14,b:4,t:5,en:12,pmood:3,mem:"Had a real late-night talk over hot food"},r:"Something honest slips out when the neon buzzes low and the street goes quiet."}
   ]},
  {id:"h_playlist",tags:["music","local","press","racer"],slot:["a","e","n"],
   ok:()=>true,
   label:k=>"Swap headphones & local sounds with "+P[k].n,sub:"1 slot · Flow & Mood",
   scene:k=>`${P[k].n} hands you one earbud on a quiet bench overlooking ${placeName(S.at)}. "You can't really know a stop until you hear what people play after midnight here."`,
   ch:k=>[
     {t:"Soak in the track and break down the drums",tone:"honest",fx:{b:5,t:3,pmood:5,xp:{flow:7},mrep:1,mem:"Swapped headphones and local tracks together"},r:"Fresh percussion hits your head immediately — you hum it walking away."},
     {t:"Play one of your own rough Miami demos back",tone:"bold",ok:()=>!!((S.mus&&arr(S.mus.tracks).length)||S.mrep>0),fx:{b:4,t:4,pmood:4,xp:{flow:6,charm:4},mrep:2,mem:"Shared a rough Miami demo on shared headphones"},r:P[k].n+" sits straight up at the hook. 'Wait — run that back.'"}
   ]},
  {id:"h_recovery",tags:["water","craft","local","racer","tour"],slot:["m","a","e"],
   ok:()=>true,
   label:k=>"Take a slow breather & stretch with "+P[k].n,sub:"1 slot · Recovery",
   scene:k=>`Away from the generators and clipboards, ${P[k].n} drops onto a warm seawall step and rolls out tired shoulders. "Ten quiet minutes saves a whole weekend."`,
   ch:k=>[
     {t:"Work through forearm & shoulder mobility together",tone:"honest",fx:{b:4,t:3,en:12,pmood:5,xp:{fit:5},mem:"Took a recovery stretch away from paddock noise"},r:"The tight knots in your wrists unlock before you even notice."},
     {t:"Sit quiet, close your eyes, and recharge",tone:"sweet",fx:{b:3,t:3,en:16,pmood:6,mem:"Shared a quiet breather off the clock"},r:"No talking needed — you both stand up feeling brand new."}
   ]},
  {id:"h_sparring",tags:["racer","biz","tour"],slot:["a","e"],
   ok:()=>true,
   label:k=>"Talk paddock chess & rivals with "+P[k].n,sub:"1 slot · Strategy",
   scene:k=>`${P[k].n} sketches the current points spread on a paper napkin with a borrowed pen. "Speed gets you to turn one," ${P[k].n} says. "Reading heads wins the season."`,
   ch:k=>[
     {t:"Map out who is cracking under pressure this week",tone:"cool",fx:{b:4,t:4,xp:{ride:4,charm:5},spm:1,mem:"Mapped out season points and paddock pressure together"},r:"Seeing the whole board makes Sunday's start feel two seconds slower."},
     {t:"Talk straight about your own pressure",tone:"honest",fx:{b:5,t:5,pmood:5,xp:{flow:4},mem:"Talked honestly about season pressure"},r:P[k].n+" gives a quiet nod. 'Admitting it keeps you sharp.'"}
   ]}
];

function wHangoutsFor(k){
  const q=P[k];if(!q||!S)return [];
  const p=pp(k),st=standK(k);if(st<0)return [];
  const tags=wTags(k),sl=slotId(S.sl),ws=wState();
  const seen=ws.h[k]||(ws.h[k]=[]);
  const cand=HANGOUTS.filter(h=>{
    if(h.slot&&!h.slot.includes(sl))return false;
    if(h.heart&&!wRomSafe(k))return false;
    if(h.ok&&!h.ok(k))return false;
    if(h.tags&&!h.tags.some(tg=>tags.includes(tg)))return false;
    return true;
  });
  if(!cand.length)return [];
  // Prefer unseen hangouts, pick up to 2 varied activities (at most 1 romantic)
  const fresh=cand.filter(h=>!seen.includes(h.id));
  const pool=fresh.length>=2?fresh:[...fresh,...cand.filter(h=>seen.includes(h.id))];
  const chosen=[];
  for(const h of pool){
    if(chosen.length>=2)break;
    if(h.heart&&chosen.some(x=>x.heart))continue;
    chosen.push(h);
  }
  return chosen;
}

function runHangout(k,h){
  // Asking someone to spend time with you is a favour, and can be refused as any push can (conseq.js HOOK.resist): the
  // refusal plays in place of the hangout.
  if(HOOK.resist(k,"favour"))return;
  const ws=wState(),seen=ws.h[k]||(ws.h[k]=[]);
  const idx=seen.indexOf(h.id);if(idx>=0)seen.splice(idx,1);
  seen.unshift(h.id);if(seen.length>6)seen.length=6;
  const p=pp(k);meet(k);p.cx=S.dn;
  const who=[[k,p.mood]];
  const rawCh=h.ch(k).filter(c=>!c.ok||c.ok(k));
  const ch=wChoices(k,rawCh,P[k].n,who,[k]);
  cut(P[k].n,[{bg:S.at,who,cap:h.scene(k)}],ch.length?ch:[["Go on",()=>afterScene(1)]],{src:"wh:"+h.id+":"+k,k});
}

// ---------- 2. Multi-Character Group Scenes ----------
// Automatically surfaces when 2+ characters share your current location.
const GROUPS=[
  {id:"g_secret_glance",pri:11,
   ok:(a,b)=>{
     const ca=typeof claimK==="function"?claimK(a):claimOf(a),cb=typeof claimK==="function"?claimK(b):claimOf(b);
     return (ca&&!cb&&wRomSafe(b)&&pp(b).sp>=20)||(cb&&!ca&&wRomSafe(a)&&pp(a).sp>=20);
   },
   label:(a,b)=>`Electric room: ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>{
     const ca=typeof claimK==="function"?claimK(a):claimOf(a);
     const part=ca?a:b,crush=ca?b:a;
     return `${P[part].n} is right beside you, hand resting on the rail — and twenty feet away ${P[crush].n} catches your eye and holds it a full second too long.`;
   },
   ch:(a,b)=>{
     const ca=typeof claimK==="function"?claimK(a):claimOf(a);
     const part=ca?a:b,crush=ca?b:a;
     return [
       {t:"Stay locked in on "+P[part].n+" and shut the room out",tone:"honest",
        fx:{bk:{[part]:4},tk:{[part]:3},jlk:{[part]:-8},spk:{[crush]:-2},memk:{[part]:"Stayed completely locked in on "+P[part].n+" with others watching",[crush]:"Kept your eyes on "+P[part].n+" instead of looking back"}},
        r:P[part].n+" notices immediately and leans a little closer. "+P[crush].n+" looks away with a faint half-smile."},
       {t:"Hold "+P[crush].n+"'s gaze a beat too long",heart:true,tone:"bold",ok:()=>wRomSafe(crush),
        fx:{spk:{[crush]:6},bk:{[crush]:2},jlk:{[part]:8},memk:{[crush]:"Held a charged look across the room while "+P[part].n+" stood right there",[part]:"Caught you looking a beat too long at "+P[crush].n}},
        r:"Nobody says a word, yet the temperature in the room jumps five degrees."},
       {t:"Pull both into an easy joke before the silence gets loud",tone:"funny",odds:{base:.55,lvl:{charm:.08}},
        win:{fx:{bk:{[part]:3,[crush]:2},xp:{charm:6},memk:{[part]:"Kept a tight room relaxed with easy charm",[crush]:"Handled an electric moment smoothly"}},r:"You bridge the air without dropping a beat — though "+P[crush].n+" still smirks when "+P[part].n+" turns away."},
        lose:{fx:{jlk:{[part]:6},pmood:-2,memk:{[part]:"Noticed you acting stiff around "+P[crush].n,[crush]:"Clocked the tension between you and "+P[part].n}},r:"The joke lands half a beat flat. "+P[part].n+"'s jaw tightens just enough for you to catch it."}}
     ];
   }},
  {id:"g_triangle",pri:10,
   ok:(a,b)=>{const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);return wRomSafe(a)&&wRomSafe(b)&&(clm(a)||pp(a).sp>=20)&&(clm(b)||pp(b).sp>=20)},
   label:(a,b)=>`Caught between ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are standing three feet apart when you walk up. Both of them look at you at the exact same second, and the air goes noticeably tighter.`,
   ch:(a,b)=>[
     {t:"Give "+P[a].n+" your full attention",tone:"bold",fx:{bk:{[a]:4,[b]:-1},spk:{[a]:5},jlk:{[b]:6},memk:{[a]:"Chose {his:"+a+"} side when "+P[b].n+" was right there",[b]:"Focused on "+P[a].n+" in front of {him:"+b+"}"}},r:P[a].n+" smiles slow. "+P[b].n+" checks {his:"+b+"} phone like {he:"+b+"} suddenly has somewhere to be."},
     {t:"Give "+P[b].n+" your full attention",tone:"bold",fx:{bk:{[b]:4,[a]:-1},spk:{[b]:5},jlk:{[a]:6},memk:{[b]:"Chose {his:"+b+"} side when "+P[a].n+" was right there",[a]:"Focused on "+P[b].n+" in front of {him:"+a+"}"}},r:P[b].n+" warms right up while "+P[a].n+" goes quiet."},
     {t:"Play it smooth and pull both into the same joke",tone:"funny",odds:{base:.55,lvl:{charm:.08}},
      win:{fx:{bk:{[a]:3,[b]:3},spk:{[a]:3,[b]:3},xp:{charm:6},memk:{[a]:"Smooth-talked a tense moment with "+P[b].n,[b]:"Kept things charming with "+P[a].n+" around"}},r:"Somehow you disarm both of them. Neither one backs off, though."},
      lose:{fx:{jlk:{[a]:4,[b]:4},pmood:-2,memk:{[a]:"Tried to play both sides with "+P[b].n,[b]:"Noticed you playing both sides with "+P[a].n}},r:"They share one dry look that says they both know exactly what you're doing."}}
   ]},
  {id:"g_public_claim",pri:9,
   ok:(a,b)=>{
     const pa=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8;
     const pb=romOk(b)&&pp(b).st>=2&&pp(b).st!==4&&pp(b).st!==8;
     return (pa&&!pb)||(pb&&!pa);
   },
   label:(a,b)=>{
     const part=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8?a:b;
     return `Out in the open with ${P[part].n}`;
   },
   scene:(a,b)=>{
     const part=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8?a:b,wit=part===a?b:a;
     return `${P[wit].n} clocks you and ${P[part].n} standing close near the edge of ${placeName(S.at)} and raises an eyebrow: "Didn't know you two were a package deal now."`;
   },
   ch:(a,b)=>{
     const part=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8?a:b,wit=part===a?b:a;
     const hid=!!pp(part).hid;
     return [
       {t:"Own it openly in front of "+P[wit].n,tone:"bold",
        fx:hid
          ?{bk:{[part]:2,[wit]:2},tk:{[part]:-2},spk:{[part]:4},fol:250,memk:{[part]:"Claimed {him:"+part+"} openly even though {he:"+part+"} prefers keeping quiet",[wit]:"Confirmed you and "+P[part].n+" are together"}}
          :{bk:{[part]:5,[wit]:2},tk:{[part]:4},spk:{[part]:4},jlk:{},fol:300,jlall:6,memk:{[part]:"Claimed {him:"+part+"} proudly in front of "+P[wit].n,[wit]:"Saw you claim "+P[part].n+" openly"}},
        r:hid?P[part].n+" blinks, caught between a flush and a warning glance, while "+P[wit].n+" grins.":"No hesitation. "+P[part].n+" lights up as "+P[wit].n+(wDrinkOk(wit)?" raises a glass to both of you.":" nods warmly to both of you.")},
       {t:"Keep it smooth and give nothing away",tone:"cool",
        fx:hid
          ?{bk:{[part]:4},tk:{[part]:5},spk:{[part]:3},memk:{[part]:"Protected your privacy smoothly around "+P[wit].n}}
          :{bk:{[part]:1,[wit]:2},xp:{charm:4},memk:{[part]:"Kept things low-key around "+P[wit].n}},
        r:hid?P[part].n+" brushes your wrist gratefully once "+P[wit].n+" looks away.":P[wit].n+" chuckles and drops it, though "+P[part].n+" studies your face for a second."}
     ];
   }},
  {id:"g_wingman",pri:8,
   ok:(a,b)=>{
     const tied=!!((P[a].ties&&P[a].ties[b])||(P[b].ties&&P[b].ties[a]));
     if(!tied)return false;
     return (wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20))||(wRomSafe(a)&&(pp(a).sp>=15||pp(a).b>=20));
   },
   label:(a,b)=>{
     const target=wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20)?b:a,wing=target===a?b:a;
     return `${P[wing].n} puts ${P[target].n} on the spot`;
   },
   scene:(a,b)=>{
     const target=wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20)?b:a,wing=target===a?b:a;
     const hint=wToneHint(target);
     return `${P[wing].n} smirks as you walk up to ${P[target].n}: "Speak of the devil — ${P[target].n} was just pretending not to ask where you were." ${hint?"("+P[target].n+" "+hint.toLowerCase()+".)":""}`;
   },
   ch:(a,b)=>{
     const target=wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20)?b:a,wing=target===a?b:a;
     const favTone=arr(P[target].tones&&P[target].tones.love)[0]||"bold";
     return [
       {t:"Match "+P[target].n+"'s energy and turn up the heat",heart:true,tone:favTone,ok:()=>wRomSafe(target),
        fx:{bk:{[target]:4,[wing]:2},spk:{[target]:6},pmood:4,xp:{charm:5},memk:{[target]:"Turned "+P[wing].n+"'s teasing into real sparks",[wing]:"Handled the setup with "+P[target].n+" like a pro"}},
        r:P[target].n+" fails completely to hide a grin while "+P[wing].n+" backs away laughing."},
       {t:"Turn the teasing right back onto "+P[wing].n,tone:"funny",
        fx:{bk:{[target]:3,[wing]:4},tk:{[target]:2},pmood:4,xp:{charm:5},memk:{[target]:"Saved {him:"+target+"} from "+P[wing].n+"'s teasing",[wing]:"Traded sharp banter together"}},
        r:P[target].n+" gives you a grateful look as "+P[wing].n+" throws up both hands."}
     ];
   }},
  {id:"g_rival",pri:9,
   ok:(a,b)=>(P[a].ri!=null||P[b].ri!=null),
   label:(a,b)=>`Step into ${P[a].n} & ${P[b].n}'s argument`,
   scene:(a,b)=>{const r1=P[a].ri!=null?a:b,o1=r1===a?b:a;
     return `${P[r1].n} is dissecting the last moto's water conditions while ${P[o1].n} listens with arms crossed. The second you walk in, ${P[r1].n} flicks a chin your way: "Ask the privateer."`},
   ch:(a,b)=>{const r1=P[a].ri!=null?a:b,o1=r1===a?b:a;return[
     {t:"Talk back and back your own riding",tone:"bold",fx:{respect:{[r1]:4},grudge:{[r1]:3},bk:{[o1]:3},xp:{charm:4},memk:{[r1]:"Stood your ground in front of "+P[o1].n,[o1]:"Held your own trading fire with "+P[r1].n}},r:"The paddock goes half a beat quieter. "+P[r1].n+" actually looks amused."},
     {t:"Agree with "+P[o1].n+" and read the chop",tone:"honest",fx:{bk:{[o1]:5,[r1]:2},tk:{[o1]:3},respect:{[r1]:3},xp:{ride:4},memk:{[o1]:"Backed {his:"+o1+"} read of the water",[r1]:"Talked real water sense with "+P[o1].n}},r:"Real talk beats ego — even "+P[r1].n+" gives a short nod."},
     {t:"Laugh it off and buy the table a round",tone:"funny",drink:true,cost:20,need:{cash:20},ok:()=>wDrinkOk(a)&&wDrinkOk(b),fx:{bk:{[a]:3,[b]:3},pmood:4,xp:{charm:5},memk:{[a]:"Defused paddock tension with a round",[b]:"Bought a round when things got sharp"}},r:"Twenty bucks buys a truce — at least until the next starting band."}
   ]}},
  {id:"g_ties",pri:7,
   ok:(a,b)=>!!((P[a].ties&&P[a].ties[b])||(P[b].ties&&P[b].ties[a])),
   label:(a,b)=>`Join ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are deep in a half-finished conversation that goes back years. When they spot you, ${P[a].n} waves you into the circle.`,
   ch:(a,b)=>[
     {t:"Listen closely and ask the sharp follow-up",tone:"honest",fx:{bk:{[a]:3,[b]:3},tk:{[a]:3,[b]:3},xp:{charm:5},memk:{[a]:"Hung out together with "+P[b].n,[b]:"Hung out together with "+P[a].n}},r:"Both of them open up a notch. Good company pays off twice."},
     {t:"Back "+P[a].n+"'s side of the story",tone:"sweet",fx:{bk:{[a]:5,[b]:1},tk:{[a]:3},memk:{[a]:"Had {his:"+a+"} back in front of "+P[b].n,[b]:"Sided with "+P[a].n+" in a friendly debate"}},r:P[a].n+" grins like {he:"+a+"} won a trophy. "+P[b].n+" rolls {his:"+b+"} eyes good-naturedly."},
     {t:"Pitch an idea that gets both of them talking",tone:"wild",fx:{bk:{[a]:3,[b]:4},pmood:4,xp:{flow:4,charm:3},memk:{[a]:"Sparked a lively brainstorm with "+P[b].n,[b]:"Sparked a lively brainstorm with "+P[a].n}},r:"Half an hour disappears before anybody checks the clock."}
   ]},
  {id:"g_wager",pri:5,
   ok:(a,b)=>wCrimeOk()&&!shieldK(a,"betting")&&!shieldK(b,"betting")&&S.cash>=25,
   label:(a,b)=>`Jump in on ${P[a].n} & ${P[b].n}'s side bet`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are arguing over who's fastest through the inside sweeper on Sunday — twenty-five bucks already folded on the rail.`,
   ch:(a,b)=>[
     {t:"Put $25 on yourself to set the fastest split",tone:"bold",cost:25,need:{cash:25},
      odds:{base:.45,lvl:{ride:.09}},
      win:{fx:{cash:60,bk:{[a]:3,[b]:3},xp:{charm:4,ride:3},memk:{[a]:"Cashed a confident paddock wager",[b]:"Backed yourself in a paddock bet"}},r:"Confidence pays. Both of them watch you walk away shaking their heads."},
      lose:{fx:{bk:{[a]:4,[b]:4},pmood:2,memk:{[a]:"Took a paddock bet loss like a sport",[b]:"Paid up clean on a side bet"}},r:"Easy come, easy go — and both of them like that you put skin in the game."}},
     {t:"Stay out of the money and call the real dark horse",tone:"cool",fx:{bk:{[a]:3,[b]:3},tk:{[a]:2,[b]:2},xp:{ride:4},memk:{[a]:"Talked race odds with "+P[b].n,[b]:"Talked race odds with "+P[a].n}},r:"They both pause and admit you might have the sharpest eye in the pits."}
   ]},
  {id:"g_hang",pri:4,
   ok:()=>true,
   label:(a,b)=>`Hang with ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are killing time at ${placeName(S.at)} in the ${wSlotName()} lull. One chair is still open between them.`,
   ch:(a,b)=>[
     {t:"Pull up a chair and trade stories from the road",tone:"funny",fx:{bk:{[a]:3,[b]:3},pmood:5,en:4,xp:{charm:4},memk:{[a]:"Swapped road stories with "+P[b].n,[b]:"Swapped road stories with "+P[a].n}},r:"Easy laughs and zero pressure. The paddock feels a little more like home."},
     {t:"Ask both for honest advice on your next move",tone:"honest",fx:{bk:{[a]:3,[b]:3},tk:{[a]:3,[b]:3},xp:{flow:3,ride:3},memk:{[a]:"Asked for honest advice alongside "+P[b].n,[b]:"Traded real advice alongside "+P[a].n}},r:"Two different perspectives, and the truth sits right between them."},
     {t:"Snap a quick group clip for the feed",tone:"bold",fx:{bk:{[a]:2,[b]:2},fol:400,xp:{charm:3},memk:{[a]:"Shot a quick paddock clip with "+P[b].n,[b]:"Shot a quick paddock clip with "+P[a].n}},r:"Fans love seeing the behind-the-scenes crew."}
   ]},
  {id:"g_local_tour",pri:8,
   ok:(a,b)=>{const ta=wTags(a),tb=wTags(b);return (ta.includes("local")&&tb.includes("tour"))||(tb.includes("local")&&ta.includes("tour"))},
   label:(a,b)=>`Bridge ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are trading friendly jabs about how ${CITY0.n||"this stop"} compares to the rest of the world tour. Both look over to make you the tiebreaker.`,
   ch:(a,b)=>[
     {t:"Back the local water and earn serious respect",tone:"honest",fx:{bk:{[a]:4,[b]:3},tk:{[a]:3,[b]:2},pmood:4,xp:{charm:5},memk:{[a]:"Defended local water pride alongside "+P[b].n,[b]:"Traded tour-versus-local banter with "+P[a].n}},r:"Both of them laugh — nothing bonds a paddock faster than honest water talk."},
     {t:"Tell them both that Miami still wins on heat",tone:"funny",fx:{bk:{[a]:3,[b]:4},pmood:5,xp:{charm:5},memk:{[a]:"Bragged about Miami heat with "+P[b].n,[b]:"Laughed over hometown bragging rights with "+P[a].n}},r:"Instant groans and grins all round. The ice breaks completely."}
   ]},
  {id:"g_shop_huddle",pri:7,
   ok:(a,b)=>{const ta=wTags(a),tb=wTags(b);return (ta.includes("wrench")||ta.includes("craft"))&&(tb.includes("wrench")||tb.includes("racer")||tb.includes("craft"))},
   label:(a,b)=>`Tech huddle with ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are hunched over a spare impeller blade arguing pitch angle in the ${wSlotName()} glare. They wave you over for a third pair of eyes.`,
   ch:(a,b)=>[
     {t:"Diagnose the cavitation mark together",tone:"honest",fx:{bk:{[a]:4,[b]:4},tk:{[a]:3,[b]:3},xp:{wrench:6,ride:4},wear:-5,memk:{[a]:"Broke down impeller setup with "+P[b].n,[b]:"Broke down impeller setup with "+P[a].n}},r:"Three heads find the tiny burr in five minutes. Real paddock craft."},
     {t:"Pitch a bold trim tweak for rough water",tone:"bold",fx:{bk:{[a]:3,[b]:3},xp:{wrench:5,flow:3},edge:{turn:.005},memk:{[a]:"Pitched a bold rough-water trim tweak with "+P[b].n,[b]:"Pitched a bold rough-water trim tweak with "+P[a].n}},r:"Both pause, exchange a glance, and admit it might actually shave half a second."}
   ]},
  {id:"g_music_cypher",pri:8,
   ok:(a,b)=>{const ta=wTags(a),tb=wTags(b);return ta.includes("music")||tb.includes("music")},
   label:(a,b)=>`Late-shift jam with ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`Someone starts tapping a rhythm on an upturned cooler while ${P[a].n} and ${P[b].n} trade lines over a low groove. They point straight at you for the next four bars.`,
   ch:(a,b)=>[
     {t:"Jump right in on the beat",tone:"bold",fx:{bk:{[a]:5,[b]:5},pmood:6,xp:{flow:8,charm:3},mrep:2,memk:{[a]:"Jammed spontaneously with "+P[b].n,[b]:"Jammed spontaneously with "+P[a].n}},r:"The pocket locks in tight — by the hook, half the rail is nodding along."},
     {t:"Keep the rhythm steady and hype both of them up",tone:"sweet",fx:{bk:{[a]:5,[b]:5},tk:{[a]:3,[b]:3},pmood:5,xp:{flow:5,charm:5},memk:{[a]:"Hyped up an impromptu session with "+P[b].n,[b]:"Hyped up an impromptu session with "+P[a].n}},r:"Pure joy, zero ego. One of those tour nights you never forget."}
   ]}
];

function wPickGroup(at){
  const here=HOOK.present(at).filter(k=>P[k]&&standK(k)>=0);
  if(here.length<2)return null;
  const ws=wState();
  if(ws.day!==S.dn){ws.day=S.dn;ws.gn={}}
  // Build candidate pairs, prioritizing unseen-today pairs & richer scenes
  let best=null,bestScore=-1;
  for(let i=0;i<here.length;i++)for(let j=i+1;j<here.length;j++){
    const a=here[i],b=here[j],pk=[a,b].sort().join("|");
    if(ws.gn[pk])continue;
    for(const g of GROUPS){
      if(!g.ok(a,b))continue;
      const seen=(ws.g[pk]||[]).includes(g.id)?-4:0;
      const score=g.pri+seen+(pp(a).met?1:0)+(pp(b).met?1:0);
      if(score>bestScore){bestScore=score;best={a,b,pk,g}}
    }
  }
  return best;
}

function runGroup(pickG){
  const {a,b,pk,g}=pickG,ws=wState();
  ws.gn[pk]=1;
  const list=ws.g[pk]||(ws.g[pk]=[]);
  const idx=list.indexOf(g.id);if(idx>=0)list.splice(idx,1);
  list.unshift(g.id);if(list.length>4)list.length=4;
  meet(a);meet(b);pp(a).cx=S.dn;pp(b).cx=S.dn;
  const who=[[a,pp(a).mood],[b,pp(b).mood]];
  const ch=wChoices(a,g.ch(a,b),P[a].n+" & "+P[b].n,who,[a,b]);
  cut(P[a].n+" & "+P[b].n,[{bg:S.at,who,cap:g.scene(a,b)}],
    ch.length?ch:[["Go on",()=>afterScene(1)]],{src:"wg:"+g.id+":"+pk,k:a});
}

// ---------- 3. "Work the Room / Meet the Crowd" Dynamic Encounters ----------
const EXPLORE=[
  {id:"e_unmet",onlyUnmet:true,
   run:k=>{
     const q=P[k];meet(k);
     const at=HOOK.where(k),whereTxt=at&&L[at]?"Usually spotted around "+L[at].n+".":"Moving around "+(CITY0.n||"town")+" this week.";
     const ch=choices(k,[
       {t:"Introduce yourself and shake hands",tone:"honest",fx:{b:4,t:3,xp:{charm:4},mem:"Met naturally while walking around "+(CITY0.n||"town")},r:"You trade names and numbers. Another real face in "+(CITY0.n||"town")+"."},
       {t:"Crack a quick joke about the water here",tone:"funny",fx:{b:5,pmood:3,xp:{charm:5},mem:"Made a fast first impression with a joke"},r:q.n+" laughs and tells you where to find them later."}
     ],q.n,()=>afterScene(1));
     cut("New Face · "+q.n,[{bg:S.at,who:[[k,"flat"]],cap:`You cross paths with ${q.n} — ${q.role||"a familiar face around the docks"}. ${whereTxt}`}],ch,{src:"we:meet:"+k,k});
   }},
  {id:"e_fan",title:"Young Fan on the Rail",
   cap:()=>`A kid wearing a sun-faded cap spots your plate number on your gear bag at ${placeName(S.at)} and holds out a permanent marker.`,
   ch:()=>[
     {t:"Sign the cap and let them sit on the ski",tone:"sweet",fx:{fol:650,pmood:6,spm:2,xp:{charm:4}},r:"The kid's parents film the whole thing. Best press money can't buy."},
     {t:"Give a quick fist bump and a riding tip",tone:"cool",fx:{fol:300,pmood:3,xp:{charm:3}},r:"Short, real, and classy. The kid walks away grinning."}
   ]},
  {id:"e_parts",title:"Back-of-the-Truck Parts",
   cap:()=>`A retired mechanic from two tents over opens a weathered toolbox. "Got a matched set of reeds and fresh gaskets I don't need. Fifty bucks cash."`,
   ch:()=>[
     {t:"Check them over and buy the lot",cost:50,need:{cash:50},fx:{wear:-15,xp:{wrench:6},edge:{turn:.006}},r:"Genuine race-grade stock. Your ski is going to thank you."},
     {t:"Pass, but trade setup stories for twenty minutes",fx:{xp:{wrench:5},pmood:3},r:"Free knowledge beats cheap parts anyway."}
   ]},
  {id:"e_chop",title:"Reading the Wind Shift",
   cap:()=>`Standing by the edge of ${CITY0.n||"the water"}, you watch the afternoon breeze turn fifteen degrees and stack chop along the outside buoy line.`,
   ch:()=>[
     {t:"Time the sets and log the rhythm in your head",fx:{xp:{ride:7,flow:3},edge:{turn:.005}},r:"When the cross-chop builds tomorrow, you'll already know where the clean pocket is."},
     {t:"Film a 20-second water-read clip for your followers",fx:{fol:450,xp:{charm:4}},r:"Riders and fans alike love real track notes."}
   ]},
  {id:"e_busker",title:"Dockside Groove",
   cap:()=>`Someone is testing a battered drum machine and a nylon-string guitar under a shaded awning just off ${placeName(S.at)}. The pocket is surprisingly nasty.`,
   ch:()=>[
     {t:"Drop $10 in the case and ride the groove for a minute",cost:10,need:{cash:10},fx:{xp:{flow:8},mrep:2,pmood:6},r:"You walk away with a fresh cadence stuck in your teeth."},
     {t:"Sit on the curb and soak it in",fx:{en:8,pmood:5,xp:{flow:4}},r:"Best free breather you've had all week."}
   ]},
  {id:"e_rumor",title:"Paddock Whisper",
   cap:()=>`Two crew members near the fuel jugs don't notice you behind the trailer. They're talking loud about who's running a tired impeller heading into Sunday.`,
   ch:()=>[
     {t:"Keep quiet and tuck the intel away",fx:{xp:{ride:4,charm:3},edge:{launch:.005}},r:"Knowing who's nursing hardware changes how you play turn one."},
     {t:"Step out and casually say hello",fx:{pmood:3,xp:{charm:6}},r:"Both of them freeze, laugh awkwardly, and suddenly treat you like an insider."}
   ]},
  {id:"e_localmeal",title:"Off-Menu Lunch",
   cap:()=>`An old-timer running a folding grill near ${placeName(S.at)} waves you over. "You look like you raced hungry. Sit down before it's gone."`,
   ch:()=>[
     {t:"Drop $15 and eat like royalty",cost:15,need:{cash:15},fx:{en:18,pmood:6},r:"Best fifteen dollars spent all trip. Your shoulders drop two inches."},
     {t:"Grab a quick skewer on the move",cost:6,need:{cash:6},fx:{en:10,pmood:3},r:"Hot, salty, fast — right back into the day."}
   ]},
  {id:"e_sponsor",title:"Scout in Sunglasses",
   cap:()=>`A brand rep with a sleek lanyard watches you walk past ${placeName(S.at)} and asks how your season is tracking so far.`,
   ch:()=>[
     {t:"Pitch your story cleanly — speed, music, no fluff",tone:"bold",odds:{base:.5,lvl:{charm:.08,flow:.05}},
      win:{fx:{spm:4,fol:400,xp:{charm:6}},r:"They take your card and actually put it in their front pocket."},
      lose:{fx:{spm:1,xp:{charm:3}},r:"Polite nod — you're on their radar now, at least."}},
     {t:"Keep it humble and point to the water",tone:"honest",fx:{spm:3,pmood:3,xp:{charm:4}},r:"No hard sell. Sometimes letting the ski talk lands harder."}
   ]},
  {id:"e_stretch",title:"Empty Stretch of Sand",
   cap:()=>`You find a quiet gap between two trailers where the ${wSlotName()} air is cool and nobody needs anything from you for thirty minutes.`,
   ch:()=>[
     {t:"Do mobility drills and shake out your forearms",fx:{en:6,xp:{fit:7},pmood:4},r:"Pump-arm won't catch you late in Moto 2 if you stay ahead of it."},
     {t:"Close your eyes and reset your head",fx:{en:14,pmood:5},r:"The noise fades out. You're sharp again."}
   ]}
];

// Town-specific exploration vignettes so every stop on the calendar has its own pulse.
const TOWN_EXPLORE={
  mia:[
    {id:"te_mia_bay",title:"Biscayne Glass",cap:()=>"Early heat rises off the causeway while a pod of tarpon rolls right under the seawall pilings.",
     ch:()=>[{t:"Watch the tide shift and clear your head",tone:"sweet",fx:{en:10,pmood:6},r:"Salt air and home water — reminds you why you started riding."},
            {t:"Sprint two light intervals down the pier",tone:"bold",fx:{en:-6,xp:{fit:7},pmood:3},r:"Forearms warm, lungs open, ready for Bay 7."}]},
    {id:"te_mia_beat",title:"Trunk Bass on the Strip",cap:()=>"Two blocks from the water, a parked hatchback shakes the palm fronds with a raw Miami bass loop.",
     ch:()=>[{t:"Nod to the producer and catch the tempo",tone:"cool",fx:{xp:{flow:7},mrep:1,pmood:4},r:"He raises two fingers off the wheel and turns the low end up."},
            {t:"Keep moving with the groove stuck in your head",fx:{pmood:4,xp:{flow:4}},r:"Already humming a hook before you hit the corner."}]}
  ],
  doh:[
    {id:"te_doh_spice",title:"Cardamom & Cedar",cap:()=>"In the shaded market lanes, open sacks of cardamom and dried lime scent the air while lanterns flicker awake.",
     ch:()=>[{t:"Grab a paper cup of hot spiced karak",cost:3,need:{cash:3},tone:"sweet",fx:{en:10,pmood:6},r:"Sweet, hot, and strong enough to erase jet lag in three sips."},
            {t:"Watch the dhow masts sway past the alley arch",fx:{pmood:5,xp:{flow:4}},r:"Old wood framed against glass towers — Doha sits in two centuries at once."}]},
    {id:"te_doh_rebound",title:"Basin Rebound",cap:()=>"Along the stone quay wall, you spot exactly how wake pulses rebound off the masonry on lap three.",
     ch:()=>[{t:"Time the rebound interval with your watch",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Now you know the exact second the cross-chop flattens out."},
            {t:"Film a quick water-read note for your feed",tone:"bold",fx:{fol:450,xp:{charm:4}},r:"Technical clips always draw sharp eyes from the paddock."}]}
  ],
  pat:[
    {id:"te_pat_garland",title:"Marigold & Diesel",cap:()=>"Fresh marigold garlands hang on every longtail bow along Jomtien while scooters hum past under tangled cables.",
     ch:()=>[{t:"Pick up a small jasmine garland for your trailer",cost:4,need:{cash:4},tone:"sweet",fx:{pmood:6,en:4},r:"Even Rory smiles when you hang it off the canopy pole."},
            {t:"Watch the local fishermen launch straight into the swell",fx:{xp:{ride:6},edge:{launch:.005}},r:"Zero hesitation, clean bow lift — pure coastal mastery."}]} ,
    {id:"te_pat_mango",title:"Sweet Sticky Rice",cap:()=>"A cart under a bare bulb slices golden mangoes at blinding speed beside steaming baskets of sweet coconut rice.",
     ch:()=>[{t:"Grab a box for $5 and refuel properly",cost:5,need:{cash:5},tone:"sweet",fx:{en:16,pmood:5},r:"Best five-dollar recovery meal on the entire world calendar."},
            {t:"Chat with the vendor and learn two Thai words",tone:"honest",fx:{pmood:5,xp:{charm:5}},r:"She laughs and corrects your tone twice until you nail it."}]}
  ],
  cay:[
    {id:"te_cay_iron",title:"Blowhole Spray",cap:()=>"Salt plumes shoot fifteen feet out of black ironshore rock as long cobalt rollers hit East End.",
     ch:()=>[{t:"Time the swell period across the reef ledge",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Every eighth set runs heavier — priceless intel for the island lap."},
            {t:"Stand in the cool salt mist and grin",tone:"wild",fx:{pmood:6,en:6},r:"Salt dries on your cheeks in seconds while the trade wind roars."}]},
    {id:"te_cay_patty",title:"Gas-Station Patties",cap:()=>"A tiny counter tucked behind the fuel pumps slides flaky hot beef patties straight out of a tin warmer.",
     ch:()=>[{t:"Buy two patties and a cold ginger beer",cost:8,need:{cash:8},tone:"sweet",fx:{en:16,pmood:5},r:"Spicy, flaky, blazing hot — real island fuel."},
            {t:"Swap island-lap gossip with the locals waiting in line",tone:"funny",fx:{xp:{charm:6},pmood:4},r:"Half the line remembers Captain Deroy winning in the eighties."}]}
  ],
  dab:[
    {id:"te_dab_sand",title:"Hard-Packed Track",cap:()=>"Tide pulls back leaving a wide bronze highway of hard sand where old stock cars once ran flat out.",
     ch:()=>[{t:"Jog a brisk half-mile along the surf line",tone:"bold",fx:{en:-6,xp:{fit:8},pmood:4},r:"Legs burn clean in sea air — ready to wrestle Atlantic chop."},
            {t:"Watch the shore break stack up by the pilings",fx:{xp:{ride:6},edge:{launch:.005}},r:"You spot a clean pocket twenty yards north of the start flags."}]} ,
    {id:"te_dab_juke",title:"River Jukebox",cap:()=>"Warm bass and steel guitar drift off a weathered wooden deck over the Halifax River while mullet jump below.",
     ch:()=>[{t:"Drop $4 in the jukebox and pick a classic",cost:4,need:{cash:4},tone:"funny",fx:{pmood:6,xp:{flow:5}},r:"Three old-timers on the rail raise their cups in approval."},
            {t:"Lean on the rail and watch the sunset turn coral",fx:{en:10,pmood:5},r:"Old Florida slows your pulse down better than anything."}]}
  ],
  olb:[
    {id:"te_olb_ferry",title:"Ferry Horn",cap:()=>"A towering white ferry backs smoothly into the quay, its low brass horn echoing off pink granite hills.",
     ch:()=>[{t:"Study how its propeller wash bends across the race course",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Tricky cross-current lasts six minutes after every arrival — logged."},
            {t:"Order a crisp counter espresso while it docks",cost:4,need:{cash:4},tone:"cool",fx:{en:10,pmood:5},r:"Three sips standing at marble — sharpens your eyes instantly."}]} ,
    {id:"te_olb_gelato",title:"Granite Square Dusk",cap:()=>"String lights wink on over granite cobbles as families stroll the main street before late Sardinian dinner.",
     ch:()=>[{t:"Grab lemon-basil gelato and soak in the street",cost:6,need:{cash:6},tone:"sweet",fx:{en:10,pmood:6},r:"Cold citrus cuts right through a full day of salt glare."},
            {t:"Capture a golden-hour reel of the old harbour",tone:"bold",fx:{fol:550,xp:{charm:4}},r:"Sardinia light does all the heavy lifting — views surge."}]}
  ],
  gyr:[
    {id:"te_gyr_storm",title:"Plains Thunderhead",cap:()=>"Over the flat sunflower fields, an anvil cloud climbs miles high while the quarry lake stays eerie green glass.",
     ch:()=>[{t:"Watch the pressure shift ripple across the water",tone:"honest",fx:{xp:{ride:6,flow:4},edge:{launch:.005}},r:"Pre-storm wind gusts hit from the poplars first — good to know."},
            {t:"Grab hot garlic lángos before the first raindrops land",cost:5,need:{cash:5},tone:"sweet",fx:{en:15,pmood:6},r:"Warm dough, crisp edges, thunder rolling soft across the plains."}]} ,
    {id:"te_gyr_baroque",title:"Cobbles & Bells",cap:()=>"Evening bells roll off the cathedral hill across pastel baroque balconies and quiet riverside cafes.",
     ch:()=>[{t:"Walk the stone confluence and reset your focus",tone:"sweet",fx:{en:10,pmood:6},r:"Two green rivers meeting quietly under steel — clears every doubt."},
            {t:"Trade jokes with a group of Hungarian race fans",tone:"funny",fx:{fol:400,xp:{charm:6},pmood:4},r:"They know every rider's plate number by heart and ask for a selfie."}]}
  ],
  tob:[
    {id:"te_tob_mist",title:"Caldera Echo",cap:()=>"Morning mist clings to Batak saddle roofs while distant singing from a hillside choir drifts straight across the lake.",
     ch:()=>[{t:"Stand on the grassy bank and listen until the mist parts",tone:"sweet",fx:{en:12,pmood:7,xp:{flow:4}},r:"Nine hundred metres up, the whole tour noise melts away."},
            {t:"Test your breathing in the cool highland air",tone:"honest",fx:{xp:{fit:7},en:4},r:"Deep steady inhales help your lungs adjust before afternoon motos."}]} ,
    {id:"te_tob_coffee",title:"Highland Roast",cap:()=>"A roadside roaster turns dark Sumatran beans over wood embers, filling the shore road with rich smoky aroma.",
     ch:()=>[{t:"Buy a hot black cup and chat with the roaster",cost:4,need:{cash:4},tone:"honest",fx:{en:14,pmood:5,xp:{charm:4}},r:"Earthy, bright, volcanic — strongest coffee on the tour calendar."},
            {t:"Tuck a small bag of beans into your gear pack",cost:12,need:{cash:12},tone:"sweet",fx:{pmood:6,en:6},r:"Chela is going to love these back in Miami."}]}
  ],
  hav:[
    {id:"te_hav_canyon",title:"Copper Mesas",cap:()=>"Red desert rock catches the late sun while tuned hulls echo off the canyon walls across the channel.",
     ch:()=>[{t:"Read the canyon crosswind funneling down the narrows",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Finale week rewards the rider who respects afternoon gusts."},
            {t:"Take a quiet minute under the bridge arches",tone:"sweet",fx:{en:10,pmood:6},r:"Everything from Doha to here comes down to this desert lake."}]} ,
    {id:"te_hav_flake",title:"Channel Chrome",cap:()=>"Custom metal-flake hulls gleam down the gravel ramp like jewels under crisp Arizona sky.",
     ch:()=>[{t:"Swap stories with a veteran privateer cleaning his pump",tone:"honest",fx:{xp:{wrench:6,charm:4},pmood:4},r:"Twenty seasons of desert tricks handed over in ten easy minutes."},
            {t:"Post a finale-week teaser from the water's edge",tone:"bold",fx:{fol:750,pmood:4},r:"Every fan you built all year lights up your feed."}]}
  ]
};

function runExplore(){
  const ws=wState();
  // 48% chance to surface an unmet character currently in town (makes the world feel huge & discoverable!)
  const unmet=Object.keys(P).filter(k=>P[k]&&HOOK.inTown(k)&&(!S.pp[k]||!S.pp[k].met)&&!P[k].away&&P[k].town!=="cameo");
  if(unmet.length&&r()<.48){
    const pickK=pick(unmet);
    return EXPLORE[0].run(pickK);
  }
  const cid=CITY0&&CITY0.c;
  const localPool=(cid&&TOWN_EXPLORE[cid])||[];
  const freshLocal=localPool.filter(x=>!ws.e.includes(x.id));
  const pool=freshLocal.length?freshLocal:[...localPool,...EXPLORE.slice(1)];
  const ev=wPickFresh(pool,ws.e,10);
  const ch=choices(null,ev.ch(),ev.title,()=>afterScene(1));
  cut(ev.title,[{bg:S.at,who:[],cap:ev.cap()}],ch.length?ch:[["Go on",()=>afterScene(1)]],{src:"we:"+ev.id});
}

// ---------- 4. Rich Living Place Flavor (replaces bare "a.label + '.'" on generic actions) ----------
const ACT_FLAVOR={
  pits:[
    "Fuel fumes, zip-ties, and torque wrenches clicking down the row.",
    "Someone fires a tuned hull two tents over and the whole paddock vibrates.",
    "Water drips off fresh hulls onto hot asphalt while crew chiefs check weather apps.",
    "White tents snapping in the breeze, numbers stenciled fresh on the bows."
  ],
  water:[
    "Light breaks across the chop in silver ribs; pelicans ride the thermal overhead.",
    "Warm spray hangs in the air and the tide tugs gently at the dock lines.",
    "You read the wind streaks across the channel while distant hulls hum past the markers.",
    "Salt air clears your head faster than anything on land."
  ],
  bar:[
    "Ice hits glass, bass hums low through the floorboards, and half the paddock is already loose.",
    "Neon reflects off the wet bar top while someone laughs too loud near the corner booth.",
    "Cold air inside, humid street outside, and a dozen half-told race stories floating past."
  ],
  eat:[
    "Steam off the counter, clinking mugs, and regulars arguing like old friends.",
    "Good smells cut right through the salt air; for twenty minutes nobody asks about points.",
    "Paper napkins, loud kitchen talk, and the kind of fuel that actually sticks."
  ],
  shop:[
    "Tools laid out clean on the bench, fans humming, grease under your fingernails.",
    "The quiet rhythm of the shop lets your brain catch up with your hands.",
    "Parts bins, spare cables, and the smell of fiberglass and two-stroke oil."
  ],
  stay:[
    "Curtains half-drawn against the glare, bag unpacked just enough to call it yours for a week.",
    "A quiet room, cold water from the tap, and a rare hour off the clock.",
    "Air conditioner humming steadily while the street softens outside."
  ],
  street:[
    "Heat, horn blasts, and the steady pulse of a town that has its own life beyond the buoys.",
    "Shade shifts across the pavement as locals move through the "+ "afternoon rhythm.",
    "You take the long way round and feel the place settle under your boots."
  ]
};

// ---------- 5. Room Arrival Call-Outs (0 slots — characters notice you walk in!) ----------
const ARRIVAL_SOLO=[
  {id:"ar_spot",cap:(k,pl)=>`${P[k].n} spots you stepping into ${pl} and raises a chin your way.`},
  {id:"ar_wave",cap:(k,pl)=>`You barely cross the threshold at ${pl} before ${P[k].n} calls your name from across the room.`},
  {id:"ar_lean",cap:(k,pl)=>HOOK.tok(`${P[k].n} leans off the rail at ${pl} as soon as {he:${k}} clocks you coming in.`,k)},
  {id:"ar_catch",cap:(k,pl)=>`${P[k].n} catches your eye in the ${wSlotName()} light at ${pl} and motions you over.`}
];
const ARRIVAL_DUO=[
  {id:"ad_break",cap:(a,b,pl)=>`${P[a].n} and ${P[b].n} break off mid-sentence as you walk into ${pl}.`,
   say:(a,b)=>`"Perfect timing — ${P[b].n} and I need a tiebreaker."`},
  {id:"ad_grin",cap:(a,b,pl)=>`${P[a].n} nudges ${P[b].n} the second you step into ${pl}.`,
   say:()=>`"Look who finally showed up. Thought you were hiding from the water."`},
  {id:"ad_chair",cap:(a,b,pl)=>`${P[a].n} kicks out an open chair next to ${P[b].n} at ${pl}.`,
   say:()=>`"Pull up for two minutes — we were just talking about this week's grid."`}
];

function wTryArrival(force=false){
  if(!S||!L[S.at]||HOOK.isOpen())return false;
  if(!force&&(S.se1===now()||r()>=.58))return false;
  const here=(HOOK.present(S.at)||[]).filter(k=>P[k]&&standK(k)>=0);
  if(!here.length)return false;
  const ws=wState();
  const arrSeen=ws.arr||(ws.arr=[]);
  S.se1=now();
  const pl=L[S.at].n||placeName(S.at);
  // 0a. Electric love-triangle arrival when 2+ romantic flames share the room!
  const flames=here.filter(k=>wRomSafe(k)&&((typeof claimK==="function"?claimK(k):claimOf(k))||pp(k).sp>=20));
  if(flames.length>=2){
    const a=flames[0],b=flames[1],who=[[a,pp(a).mood],[b,pp(b).mood]],grp=wPickGroup(S.at);
    const ch=[
      ["Walk over to "+P[a].n,()=>talkTo(a)],
      ["Walk over to "+P[b].n,()=>talkTo(b)]
    ];
    if(grp)ch.unshift([grp.g.label(grp.a,grp.b)+" · 1 slot",()=>runGroup(grp)]);
    ch.push(["Play it cool and keep moving",0]);
    cut(P[a].n+" & "+P[b].n,[{bg:S.at,who,cap:`You step into ${pl} and stop half a beat — ${P[a].n} and ${P[b].n} are both here, and both catch sight of you at once.`,say:[[a,`"Well. Small town."`]]}],ch,{src:"wa:tri:"+a+":"+b,k:a});
    return true;
  }
  // 0b. Charged romantic or tense jealousy arrival with a partner/crush
  const tense=here.find(k=>romOk(k)&&(pp(k).jl>=25||pp(k).st===8)&&!arrSeen.includes("rt:"+k));
  if(tense){
    arrSeen.unshift("rt:"+tense);if(arrSeen.length>8)arrSeen.length=8;
    const p=pp(tense),say=p.st===8?`"Didn't expect to run into you here. Got two minutes?"`:`"You've been busy lately. We should talk."`;
    const ch=[
      ["Clear the air with "+P[tense].n+" · 1 slot",()=>runClearAir(tense)],
      ["Walk over & talk to "+P[tense].n,()=>talkTo(tense)]
    ];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(tense)>0)){
      ch.push(["Answer in your own words",()=>{meet(tense);p.cx=S.dn;HOOK.talk(tense,{seed:say})}]);
    }
    ch.push(["Not right now",()=>{if(typeof jlAdd==="function")jlAdd(tense,4)}]);
    cut(P[tense].n,[{bg:S.at,who:[[tense,"cold"]],cap:HOOK.tok(`${P[tense].n} clocks you walking into ${pl}. The smile doesn't quite reach {his:${tense}} eyes.`,tense),say:[[tense,say]]}],ch,{src:"wa:tense:"+tense,k:tense});
    return true;
  }
  const sparkHit=here.find(k=>wRomSafe(k)&&(pp(k).st>=2||pp(k).sp>=35)&&!arrSeen.includes("rs:"+k));
  if(sparkHit&&r()<.6){
    arrSeen.unshift("rs:"+sparkHit);if(arrSeen.length>8)arrSeen.length=8;
    const p=pp(sparkHit),say=wVoiceLine(sparkHit,"flirt");
    const ch=[];
    if(wRelDateOk(sparkHit))ch.push(["Slip away with "+P[sparkHit].n+" ♥ · 1 slot",()=>runRelDate(sparkHit)]);
    ch.push(["Walk over & talk to "+P[sparkHit].n,()=>talkTo(sparkHit)]);
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(sparkHit)>0)){
      ch.push(["Answer in your own words",()=>{meet(sparkHit);p.cx=S.dn;HOOK.talk(sparkHit,{seed:say})}]);
    }
    ch.push([HOOK.tok("Hold {his:"+sparkHit+"} gaze and smile",sparkHit),()=>{meet(sparkHit);p.cx=S.dn;fxDo(sparkHit,{sp:3,b:1});log("You catch "+P[sparkHit].n+"'s eye across "+pl+".")}]);
    cut(P[sparkHit].n,[{bg:S.at,who:[[sparkHit,"up"]],cap:`${P[sparkHit].n} spots you the second you step into ${pl} and drifts straight out of the crowd toward you.`,say:[[sparkHit,say]]}],ch,{src:"wa:rom:"+sparkHit,k:sparkHit});
    return true;
  }
  // Two-character arrival call-out when 2+ characters are here
  if(here.length>=2&&r()<.45){
    const freshK=here.filter(k=>!arrSeen.includes("p:"+k));
    const pool=freshK.length>=2?freshK:here;
    const a=pick(pool),b=pick(here.filter(x=>x!==a));
    arrSeen.unshift("p:"+a);if(arrSeen.length>8)arrSeen.length=8;
    const tpl=wPickFresh(ARRIVAL_DUO,arrSeen,8);
    const line=tpl.say(a,b);
    const who=[[a,pp(a).mood],[b,pp(b).mood]];
    const grp=wPickGroup(S.at);
    const ch=[
      ["Jump into the banter",()=>{meet(a);meet(b);pp(a).cx=S.dn;pp(b).cx=S.dn;fxDo(a,{b:2});fxDo(b,{b:2});log("You trade a quick round of banter with "+P[a].n+" and "+P[b].n+".")}],
      ["Walk over & talk to "+P[a].n,()=>talkTo(a)]
    ];
    if(grp)ch.splice(1,0,[grp.g.label(grp.a,grp.b)+" · 1 slot",()=>runGroup(grp)]);
    ch.push(["Wave and keep moving",0]);
    cut(P[a].n+" & "+P[b].n,[{bg:S.at,who,cap:tpl.cap(a,b,pl),say:[[a,line]]}],ch,{src:"wa:duo:"+a+":"+b,k:a});
    return true;
  }
  // Single-character arrival call-out
  const freshK=here.filter(k=>!arrSeen.includes("p:"+k));
  const k=pick(freshK.length?freshK:here);
  arrSeen.unshift("p:"+k);if(arrSeen.length>8)arrSeen.length=8;
  const tpl=wPickFresh(ARRIVAL_SOLO,arrSeen,8);
  const p=pp(k),line=wVoiceLine(k,p.met?"listen":"greet");
  const ch=[
    ["Walk over & talk to "+P[k].n,()=>talkTo(k)]
  ];
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Answer in your own words",()=>{meet(k);p.cx=S.dn;HOOK.talk(k,{seed:line})}]);
  }
  ch.push(["Trade a quick word",()=>{meet(k);p.cx=S.dn;fxDo(k,{b:1,t:1});log("You catch up for a second with "+P[k].n+".")}]);
  ch.push(["Wave and keep moving",0]);
  cut(P[k].n,[{bg:S.at,who:[[k,p.mood]],cap:tpl.cap(k,pl),say:[[k,line]]}],ch,{src:"wa:solo:"+k,k});
  return true;
}

// ---------- 6. Remote Phone Check-In (when a place is quiet) ----------
function wPickRemote(){
  if(!S)return null;
  const ws=wState(),rc=ws.rc||(ws.rc=[]);
  const cand=Object.keys(P).filter(k=>P[k]&&S.pp[k]&&S.pp[k].met&&standK(k)>=0&&HOOK.where(k)!==S.at&&(HOOK.inTown(k)||P[k].c==="tr"||P[k].c==="mia"));
  if(!cand.length)return null;
  const fresh=cand.filter(k=>!rc.includes(k));
  const pool=fresh.length?fresh:cand;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  pool.sort((a,b)=>{
    const sa=(clm(a)?30:0)+(P[a].ri!=null?15:0)+pp(a).b;
    const sb=(clm(b)?30:0)+(P[b].ri!=null?15:0)+pp(b).b;
    return sb-sa;
  });
  return pool[0]||null;
}

function runRemoteCheckIn(k){
  if(!P[k])return;
  // Someone who is not speaking to you lets it ring out: only the ways back are offered (conseq.js).
  if(HOOK.lockOf(k))return lockedPhone(k,"call");
  const ws=wState(),rc=ws.rc||(ws.rc=[]);
  const idx=rc.indexOf(k);if(idx>=0)rc.splice(idx,1);
  rc.unshift(k);if(rc.length>5)rc.length=5;
  const p=pp(k),q=P[k];meet(k);p.cx=S.dn;
  // A call is time given, as listening is: it thaws a cold mood to down, so someone far away is never stuck cold.
  if(p.mood==="cold")p.mood="down";
  const where=HOOK.where(k),atTxt=where&&L[where]?" over at "+L[where].n:" across town";
  const opener=wVoiceLine(k,"greet");
  const who=[[k,p.mood]];
  const ch=wChoices(k,[
    {t:"Catch up and see what's moving"+atTxt,tone:"honest",fx:{b:3,t:2,pmood:3,xp:{charm:4},mem:"Called to check in while across town"},r:"A quick voice on the line makes the whole stop feel less lonely."},
    {t:"Tease "+q.n+" and trade today's paddock gossip",tone:"funny",fx:{b:4,pmood:4,xp:{charm:5},mem:"Traded laughs on a quick phone check-in"},r:q.n+" laughs down the line — good energy carried straight through the speaker."}
  ],"Call · "+q.n,who,[k],{remote:true});
  cut("Call · "+q.n,[{kind:"phone",who,say:[[k,opener]]}],ch,{src:"wrc:"+k,k});
}

// ---------- 7. After-Hours 1v1 Grudge Races (playable 3D drag & buoy duels via HOOK.ride) ----------
const GRUDGE_TAUNTS=[
  {id:"gt_dock",cap:(k,pl)=>`${P[k].n} idles a tuned hull beside the dark pilings at ${pl}, water slapping the bow under a single amber lamp.`,
   say:k=>P[k].ri!=null?`"No race director, no cameras. Just you, me, and a thousand feet of black water."`:`"Water's glass after dark. Let's see if that ski actually moves."`},
  {id:"gt_bet",cap:(k,pl)=>HOOK.tok(`Down past the quiet end of ${pl}, ${P[k].n} pulls a lanyard onto {his:${k}} wrist and points out past the channel marker.`,k),
   say:k=>P[k].ri!=null?`"Everybody talks loud in the pits. Put your ski in the water right now."`:`"Two markers out and back, winner takes the bragging rights. You in?"`},
  {id:"gt_lamp",cap:(k,pl)=>`${P[k].n} revs twice at the edge of ${pl} — a low two-stroke bark that makes three locals look up from the rail.`,
   say:()=>`"Still got gas in the tank, or are you saving it all for Sunday?"`}
];

function wIsGrudgeRacer(k){
  const q=P[k];if(!q||stage(k)<0)return false;
  if(q.ri!=null||q.guest)return true;
  const tags=wTags(k);
  return tags.includes("racer");
}
function wGrudgeOk(){
  if(!S||S.over||S.impound||S.en<12)return false;
  const sl=slotId(S.sl);if(sl!=="e"&&sl!=="n")return false;
  return wState().grDay!==S.dn;
}
function wGrudgeOpp(at){
  if(!wGrudgeOk())return null;
  const here=(HOOK.present(at)||[]).filter(wIsGrudgeRacer);
  const inT=Object.keys(P).filter(k=>HOOK.inTown(k)&&wIsGrudgeRacer(k));
  const pool=here.length?here:inT;
  if(!pool.length)return null;
  pool.sort((a,b)=>{
    const sa=(P[a].ri!=null?30:0)+(P[a].guest?18:0)+(here.includes(a)?12:0)+(S.pp[a]&&S.pp[a].met?6:0);
    const sb=(P[b].ri!=null?30:0)+(P[b].guest?18:0)+(here.includes(b)?12:0)+(S.pp[b]&&S.pp[b].met?6:0);
    return sb-sa;
  });
  return pool[0]||null;
}

function wGrudgeFinish(k,cfg,rep){
  const q=P[k],p=pp(k),ws=wState();
  if(!rep||rep.quit){
    const taunt=P[k].ri!=null?"\"Backed off the line? Remember that on Sunday.\"":"\"Cold feet? Offer's still open next time.\"";
    return cut("After-Hours · "+q.n,[{bg:S.at,who:[[k,p.mood]],cap:"You throttle back to the dock before the drop.",say:[[k,taunt]]}],[["Go on",0]],{src:"wgr:quit:"+k,k});
  }
  ws.grDay=S.dn;
  const won=typeof rideWon==="function"?rideWon(rep):!!rep.win;
  // conseq.js hears the result through this: a win can end a lockout or settle a demand.
  if(HOOK.onGrudge)HOOK.onGrudge(k,won);
  const g=S.grudge||(S.grudge={w:0,l:0,streak:0,last:null});
  const enCost=lvl("fit")>=3?8:12;
  S.en=cl(S.en-enCost);
  S.wear=cl((S.wear||0)+(cfg.rough?6:4));
  let heatHit=false;
  if(cfg.stake>0&&wCrimeOk()&&r()<cfg.heatChance){
    heatHit=true;
    if(typeof crime==="function")crime(cfg.heat);else S.heat=cl((S.heat||0)+cfg.heat);
  }
  if(won){
    const ridePerk=lvl("ride")>=3;
    const winCash=cfg.stake>0?(ridePerk?Math.round(cfg.winCash*1.15/10)*10:cfg.winCash):0;
    const respGain=(cfg.resp||4)+(ridePerk?2:0);
    g.w++;g.streak=(g.streak||0)+1;g.last={k,won:1,mode:cfg.mode,stake:cfg.stake,leg:S.leg};
    S.adr=Math.max(S.adr||0,2);
    const fx={b:4,fol:cfg.fol,xp:{ride:cfg.xp,flow:3},pmood:5,mem:"Beat "+q.n+" in an after-hours "+cfg.name.toLowerCase()};
    if(cfg.stake>0)fx.cash=winCash;
    if(cfg.edge)fx.edge=cfg.edge;
    if(q.ri!=null){fx.respect={[k]:respGain};fx.grudge={[k]:cfg.stake>=400?4:2}}
    fxDo(k,fx);
    const line=q.ri!=null
      ?"\"Alright. You got that one. Don't expect the same lane on Sunday.\""
      :"\"Damn — that hull hooks up hard in the dark. Respect.\"";
    const cap=(cfg.stake>0?`You edge ${q.n} at the marker and pocket ${$$(winCash-cfg.stake)} profit${ridePerk?" (Ride 3+ side-bet bonus)":""}.`:`You shut ${q.n} down cleanly across the dark water.`)+(heatHit?" Blue lights sweep the seawall as you kill the motor — time to vanish!":"");
    log("After-hours grudge win over "+q.n+(cfg.stake?" (+"+$$(winCash-cfg.stake)+")":"")+"!");
    const ch=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      ch.push(["Talk trash / Reply in your own words",()=>HOOK.talk(k,{seed:line,owe:1})]);
    }
    ch.push(["Go on",()=>afterScene(1)]);
    cut("Grudge Win · "+q.n,[{bg:S.at,who:[[k,"down"]],cap,say:[[k,line]]}],ch,{src:"wgr:win:"+k,k});
  }else{
    g.l++;g.streak=0;g.last={k,won:0,mode:cfg.mode,stake:cfg.stake,leg:S.leg};
    const fx={b:2,xp:{ride:Math.round(cfg.xp*.6)},pmood:-2,mem:"Lost a tight after-hours "+cfg.name.toLowerCase()+" to "+q.n};
    if(q.ri!=null)fx.grudge={[k]:cfg.stake>=400?6:3};
    fxDo(k,fx);
    const line=q.ri!=null
      ?"\"Too slow off the buoy. Better bring more than that this weekend.\""
      :"\"Got you by half a hull! Run it back whenever you want.\"";
    const cap=(cfg.stake>0?`${q.n} takes you at the line and collects the ${$$(cfg.stake)} pot.`:`${q.n} noses ahead right at the final marker.`)+(heatHit?" Distant sirens echo across the bay — everyone scatters fast.":"");
    log("Lost an after-hours grudge race to "+q.n+(cfg.stake?" (-"+$$(cfg.stake)+")":"")+".");
    const ch=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      ch.push(["Reply in your own words",()=>HOOK.talk(k,{seed:line,owe:1})]);
    }
    ch.push(["Go on",()=>afterScene(1)]);
    cut("Grudge Loss · "+q.n,[{bg:S.at,who:[[k,"up"]],cap,say:[[k,line]]}],ch,{src:"wgr:loss:"+k,k});
  }
}

function runGrudgeRace(k){
  if(!P[k])return;
  const q=P[k],p=pp(k),ws=wState();
  const tpl=wPickFresh(GRUDGE_TAUNTS,ws.gr||(ws.gr=[]),4);
  const pl=L[S.at]?L[S.at].n:placeName(S.at);
  const canBet=wCrimeOk()&&!shieldK(k,"betting");
  const rideNote=lvl("ride")>=3&&canBet?" · Ride 3+ side-bet bonus active":"";
  const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:null;
  const launch=cfg=>{
    meet(k);p.cx=S.dn;
    if(cfg.stake>0)S.cash-=cfg.stake;
    const spec={mode:cfg.mode,vs:k,level:cfg.level||1,night:true};
    if(curSite)spec.site=curSite;
    if(cfg.laps)spec.laps=cfg.laps;
    if(cfg.rough)spec.rough=true;
    HOOK.ride(spec,rep=>{
      if((!rep||rep.quit)&&cfg.stake>0)S.cash+=cfg.stake;
      wGrudgeFinish(k,cfg,rep);
    });
  };
  const ch=[
    ["Pride Run · 1,000 ft Drag",()=>launch({name:"Pride Drag",mode:"drag",level:1,stake:0,winCash:0,fol:400,xp:15,resp:4,heat:0,heatChance:0,edge:{launch:.005}})]
  ];
  if(canBet){
    ch.push(["Side Pot · 1v1 Buoy Duel · $150",()=>launch({name:"Buoy Duel",mode:"duel",laps:1,level:1,stake:150,winCash:300,fol:650,xp:18,resp:4,heat:10,heatChance:.25}),S.cash<150]);
    ch.push(["High Stakes · Rough Water · $400",()=>launch({name:"Rough-Water Grudge",mode:"duel",laps:2,rough:true,level:2,stake:400,winCash:850,fol:1200,xp:22,resp:6,heat:18,heatChance:.45,edge:{turn:.008}}),S.cash<400]);
  }
  ch.push(["Walk away",0]);
  cut("After-Hours Grudge · "+q.n,[{bg:S.at,who:[[k,p.mood]],cap:tpl.cap(k,pl)+rideNote,say:[[k,tpl.say(k)]]}],ch,{src:"wgr:open:"+k,k});
}

// ---------- 8. Dynamic Relationship Moves, Milestones, Proactive Texting & Dossier ----------
const REL_SPOTS={
  mia:"the moonlit Biscayne pier",doh:"the lantern-lit corniche walk",pat:"the quiet headland above Jomtien",
  cay:"the warm reef deck",dab:"the empty north surf pier",olb:"a granite terrace over Olbia harbour",
  gyr:"the quiet river footbridge",tob:"the misty caldera overlook",hav:"the warm sandstone cove under the bridge"
};
const wRelSpot=()=>REL_SPOTS[S&&S.c]||"a quiet stretch away from the paddock";

function wRelDateOk(k){
  if(!S||!P[k]||!wRomSafe(k))return false;
  const p=pp(k);if(p.st===4||p.st===8)return false;
  if(!HOOK.heartOk(k,{heart:true,gate:"ask"}))return false;
  // Slipping away is a deep move: it is not offered while it would be refused (conseq.js).
  if(HOOK.resist(k,"deep",1))return false;
  if(!["a","e","n"].includes(slotId(S.sl)))return false;
  const ws=wState(),rd=ws.rdDay||(ws.rdDay={});
  return rd[k]!==S.dn;
}
function runRelDate(k){
  if(!P[k])return;
  const q=P[k],p=pp(k),ws=wState(),rd=ws.rdDay||(ws.rdDay={});
  const spot=wRelSpot(),who=[[k,"up"]],other=wOtherClaim(k);
  const canKiss=HOOK.heartOk(k,{heart:true,limit:"kiss"});
  const canNight=HOOK.heartOk(k,{heart:true,limit:"night"});
  const raw=[
    {t:"Pull "+q.n+" close and talk with the masks off",heart:true,tone:"honest",
     fx:{b:5,t:5,sp:5,pmood:4,mem:"Slipped away to "+spot+" and talked for real"},
     r:q.n+" stays close in the "+wSlotName()+" air. Half the season's noise drops right away."}
  ];
  if(canKiss){
    raw.unshift({
      t:"Close the distance and kiss "+q.n,heart:true,tone:"bold",
      fx:{b:4,sp:7,pmood:5,mem:"Stole a quiet kiss at "+spot},
      r:"No crowd, no cameras — just "+q.n+"'s hand catching your jacket as you pull close."
    });
  }
  if(canNight){
    raw.push({
      t:"Ask "+q.n+" to stay the night",heart:true,tone:"bold",
      fx:{b:6,t:4,sp:8,pmood:6,mem:"Spent the night together after "+spot},
      r:q.n+" doesn't even hesitate. The walk back feels half as long."
    });
  }
  const ch=raw.map((c,idx)=>[
    c.t+" ♥",
    ()=>{
      rd[k]=S.dn;meet(k);p.cx=S.dn;
      wHeartSpend();
      if(c.tone)HOOK.tone(k,c.tone);
      const isNight=canNight&&idx===raw.length-1;
      const isKiss=canKiss&&idx===0;
      if(isNight&&HOOK.chosen)HOOK.chosen(k,{limit:"night"});
      if(p.st<2&&typeof setSt==="function")setSt(k,2);else if(p.st<2)p.st=2;
      p.dc=(p.dc||0)+1;
      fxDo(k,c.fx);
      if(isNight){FX.sleep(1,k,p);if(other)FX.secret(["*",42,"love"],k)}
      else if(isKiss&&other)FX.secret(["*",24,"love"],k);
      if(S.over)return;
      log(c.r);
      const spoken=wVoiceLine(k,"flirt");
      const fin=[];
      if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
        fin.push(["Reply in your own words",()=>HOOK.talk(k,{seed:spoken,owe:1})]);
      }
      fin.push(["Go on",()=>afterScene(1)]);
      const pn=isKiss?{kind:"kiss",bg:S.at,who,cap:c.r,say:[[k,spoken]]}:{bg:S.at,who,cap:c.r,say:[[k,spoken]]};
      cut(q.n,[pn],fin,{src:"wrd:"+k,k});
    }
  ]);
  ch.push(["Head back to the paddock",0]);
  cut("Slip Away · "+q.n,[{bg:S.at,who,cap:`Just you and ${q.n} out by ${spot}. The paddock lights look a mile off from here.`+(S.adr>0?" Your pulse is still humming from the water.":"")}],ch,{src:"wrd:open:"+k,k});
}

function wRelDefineStep(k){
  if(!S||!P[k]||!romOk(k))return null;
  if(!HOOK.heartOk(k,{heart:true}))return null;
  const p=pp(k),n=P[k].n;
  if(typeof limitNow==="function"&&limitNow().noNew&&!p.st)return null;
  if(p.st===1&&p.sp>=30&&p.b>=30)return {next:2,label:"Ask "+n+" to start seeing each other ♥"};
  if(p.st===2&&p.b>=48&&p.t>=38&&p.sp>=42)return {next:3,label:"Make it official with "+n+" ♥"};
  if(p.st===3&&p.b>=72&&p.t>=62&&p.sp>=52)return {next:5,label:"Tell "+n+" you're all in ♥"};
  return null;
}
function runRelDefine(k){
  const step=wRelDefineStep(k);if(!step||!P[k])return;
  const q=P[k],p=pp(k),who=[[k,"up"]],other=wOtherClaim(k);
  const finish=(newSt,excl,fx,capTxt,sayTxt)=>{
    meet(k);p.cx=S.dn;
    wHeartSpend();
    if(typeof setSt==="function")setSt(k,newSt);else p.st=newSt;
    if(excl!=null)p.excl=excl?1:0;
    fxDo(k,fx);
    if(other&&newSt>=3)FX.jlall(12,k);
    log(capTxt);
    const fin=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      fin.push(["Reply in your own words",()=>HOOK.talk(k,{seed:sayTxt,owe:1})]);
    }
    fin.push(["Go on",()=>afterScene(1)]);
    cut(q.n,[{bg:S.at,who,cap:capTxt,say:[[k,sayTxt]]}],fin,{src:"wdef:"+k+":"+newSt,k});
  };
  if(step.next===2){
    const ch=[
      ["Tell "+q.n+" you want to really see each other ♥",()=>finish(2,0,{b:5,t:4,sp:6,pmood:5,mem:"Started seeing each other for real"},"You and "+q.n+" stop pretending it's casual.",wVoiceLine(k,"flirt"))],
      ["Keep it light for now",0]
    ];
    return cut("What Are We? · "+q.n,[{bg:S.at,who,cap:HOOK.tok(`${q.n} catches the quiet between you and tilts {his:${k}} head. "We've been circling this all week. Say what you want."`,k)}],ch,{src:"wdef:open:"+k,k});
  }
  if(step.next===3){
    const ch=[
      ["Make it official & exclusive ♥",()=>finish(3,1,{b:7,t:8,sp:6,pmood:6,mem:"Made it official and exclusive together"},"You and "+q.n+" are officially together — and exclusive.",`"Good. Then I'm not sharing you with the paddock."`)],
      ["Together — no cage, just honest ♥",()=>finish(3,0,{b:5,t:4,sp:5,pmood:5,mem:"Became together on honest terms"},"You and "+q.n+" call it official, keeping it honest.",`"Fair. Just don't make me hear it from somebody else."`)],
      ["Not ready to put a label on it yet",0]
    ];
    return cut("Make It Official · "+q.n,[{bg:S.at,who,cap:`${q.n} looks straight at you, steady and unhurried. "If we're doing this through the whole season, tell me where we stand."`}],ch,{src:"wdef:open:"+k,k});
  }
  const ch=[
    ["Tell "+q.n+" you're all in — after Havasu too ♥",()=>finish(5,1,{b:8,t:8,sp:8,pmood:8,mem:"Went all in together beyond the season"},"You and "+q.n+" are all in.",`"Say that again when the flags drop at Havasu. Because I'm holding you to it."`)],
    ["Wait until the season settles",0]
  ];
  cut("All In · "+q.n,[{bg:S.at,who,cap:`The road has tested everything else, and ${q.n} is still right here. Neither of you has to guess anymore.`}],ch,{src:"wdef:open:"+k,k});
}

function wRelClearOk(k){
  if(!S||!P[k]||!romOk(k))return false;
  const p=pp(k),ws=wState(),ca=ws.caDay||(ws.caDay={});
  if(ca[k]===S.dn)return false;
  return (p.jl||0)>=20||p.st===8;
}
function runClearAir(k){
  if(!P[k])return;
  const q=P[k],p=pp(k),ws=wState(),ca=ws.caDay||(ws.caDay={});
  const onBreak=p.st===8,vol=q.style==="volatile",who=[[k,"cold"]];
  const raw=[
    {t:HOOK.tok("Look "+q.n+" in the eye and reassure {him:"+k+"}",k),tone:"honest",
     fx:p.t>=45?{b:4,t:3,jl:-20,pmood:3,mem:HOOK.tok("Cleared the air and reassured {him:"+k+"}",k)}:{b:2,jl:-10,mem:HOOK.tok("Tried to reassure {him:"+k+"} while trust was thin",k)},
     r:HOOK.tok(p.t>=45?q.n+" lets out a long breath — the wall comes down a notch.":q.n+" listens without interrupting, though {he:"+k+"} is still watching your actions.",k)},
    {t:HOOK.tok("Own what you got wrong, no excuses",k),tone:"sweet",
     fx:{b:3,t:6,jl:-18,pmood:2,mem:HOOK.tok("Owned your mistakes straight to {his:"+k+"} face",k)},
     r:"No spin, no alibis. "+q.n+" respects that more than a smooth answer."}
  ];
  if(lvl("charm")>=3){
    raw.unshift({
      t:"Talk it out smooth (Charm 3+)",tone:"funny",
      fx:{b:4,t:4,jl:-24,pmood:4,xp:{charm:4},mem:"Disarmed a tense moment with steady charm"},
      r:"Half the tension drains out before you finish the second sentence. "+q.n+" almost smiles."
    });
  }
  if(wRomSafe(k)&&!(typeof limitNow==="function"&&limitNow().restraint)&&HOOK.heartOk(k,{heart:true,limit:"kiss"})){
    raw.push({
      t:"Lean into the tension and turn the argument into heat",heart:true,tone:"bold",
      fx:vol?{b:4,sp:10,jl:-14,pmood:4,mem:"Turned a heated fight straight back into sparks"}:{b:2,sp:5,jl:-6,t:-1,mem:"Tried to kiss away an argument"},
      r:vol?"Sparks fly the second you stop apologising — "+q.n+" grabs your collar with a fierce grin.":"It softens the moment, though "+q.n+" makes you promise to finish the real talk."
    });
  }
  const ch=raw.map(c=>[
    c.t+(c.heart?" ♥":""),
    ()=>{
      ca[k]=S.dn;meet(k);p.cx=S.dn;
      if(c.heart)wHeartSpend();
      if(c.tone)HOOK.tone(k,c.tone);
      fxDo(k,c.fx);
      let cap=c.r;
      // Back together takes real trust, and nothing of yours out in the open that was kept from them.
      if(onBreak&&p.b>=38&&p.t>=45&&!S.sec.some(x=>x.out&&x.via&&!x.done&&x.k!==k&&(x.o===k||x.o==="*"))){
        if(typeof setSt==="function")setSt(k,3);else p.st=3;
        cap+=" You're back together.";
        log("You and "+q.n+" made up and are back together.");
      }
      if(S.over)return;
      log(cap);
      const spoken=wVoiceLine(k,c.heart?"flirt":"listen");
      const fin=[];
      if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
        fin.push(["Keep talking in your own words",()=>HOOK.talk(k,{seed:spoken,owe:1})]);
      }
      fin.push(["Go on",()=>afterScene(1)]);
      cut(q.n,[{bg:S.at,who:[[k,p.jl<20?"up":"flat"]],cap,say:[[k,spoken]]}],fin,{src:"wca:"+k,k});
    }
  ]);
  ch.push(["Give it space for now",0]);
  cut("Clear the Air · "+q.n,[{bg:S.at,who,cap:onBreak?`Things have been raw since the break, and ${q.n} finally stops walking long enough to hear you out.`:`You can feel the static coming off ${q.n} before either of you speaks. Better to face it now than let it blow up later.`}],ch,{src:"wca:open:"+k,k});
}

function wCanText(k){
  if(!S||!P[k]||!S.pp[k]||!S.pp[k].met)return false;
  // Someone who is not speaking to you can still be reached, for the ways back; someone done with you cannot be texted.
  if(HOOK.lockOf(k))return true;
  if(stage(k)<0)return false;
  const ws=wState(),tx=ws.txDay||(ws.txDay={});
  return tx[k]!==S.dn;
}
function runSendText(k){
  if(!P[k])return;
  // Someone who is not speaking to you leaves it on read: only the ways back are offered (conseq.js).
  if(HOOK.lockOf(k))return lockedPhone(k,"text");
  const q=P[k],p=pp(k),ws=wState(),tx=ws.txDay||(ws.txDay={});
  const canFlirt=wRomSafe(k),late=["e","n"].includes(slotId(S.sl)),at=HOOK.where(k);
  const send=(kind,fx,sayOut,noteTxt)=>{
    // A text is a push, and a flirt by text is a flirt: refused, it is left on read. It is no contact, nothing lands,
    // and it was still today's text.
    const res=HOOK.resist(k,kind==="flirt"?"flirt":"text",2);
    if(res){tx[k]=S.dn;
      cut("Text · "+q.n,[{kind:"phone",who:[[k,p.mood]],say:[["you",sayOut]],cap:"Left on read."}],[["Put phone away",0]],{src:"wtx:no:"+k,k});return}
    tx[k]=S.dn;meet(k);p.cx=S.dn;
    // The second push of its kind today is answered and lands nothing.
    if(res==null){if(kind==="flirt")wHeartSpend();fxDo(k,fx)}
    log(noteTxt);
    const reply=wVoiceLine(k,kind==="flirt"?"flirt":"listen");
    const fin=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      fin.push(["Keep texting in your own words",()=>HOOK.talk(k,{remote:true,seed:reply})]);
    }
    if(at&&L[at]&&at!==S.at){
      fin.push(["Go meet "+q.n+" at "+L[at].n,()=>{TAB="here";go(at)}]);
    }
    fin.push(["Put phone away",0]);
    cut("Text · "+q.n,[{kind:"phone",who:[[k,p.mood]],say:[["you",sayOut],[k,reply]]}],fin,{src:"wtx:"+k,k});
  };
  const ch=[];
  if(canFlirt){
    ch.push([
      (late?"Send a late-night flirt ♥":"Send a flirty text ♥"),
      ()=>send("flirt",{b:2,sp:late?5:4,pmood:3,mem:HOOK.tok(late?"Sent a late-night text that kept {him:"+k+"} smiling":"Flirted over text between slots",k)},
        late?"Still awake? Can't get you out of my head tonight.":"Quick check — are you free later, or do I have to steal you away?",
        "You sent "+q.n+" a flirty text.")
    ]);
  }
  ch.push([
    HOOK.tok("Check in and keep {him:"+k+"} close",k),
    ()=>send("care",{b:2,t:2,jl:p.jl>0?-6:0,wo:p.wo>0?-6:0,pmood:2,mem:"Checked in by text without waiting to be asked"},
      "Just wanted to check in. Thinking about you today.",
      "You checked in on "+q.n+" by text.")
  ]);
  ch.push([
    at&&L[at]?"Ask what's moving at "+L[at].n:HOOK.tok("Ping {him:"+k+"} for paddock news",k),
    ()=>send("ping",{b:2,pmood:2},
      at&&L[at]?"How's the scene over at "+L[at].n+" right now?":"What's the word around town today?",
      "You pinged "+q.n+" by text.")
  ]);
  // A demand of theirs can be met from here: paying what they asked, or ending it with them.
  ch.push(...demandActs(k,true));
  ch.push(["Cancel",0]);
  cut("Text "+q.n,[{kind:"phone",who:[[k,p.mood]],cap:"0 slots · "+q.n+(at&&L[at]?" is at "+L[at].n:HOOK.inTown(k)?" is around town":" is away from here")+"."}],ch,{src:"wtx:open:"+k,k});
}

function wPersonDossier(k){
  if(!S||!P[k])return;
  const q=P[k],p=pp(k),c=typeof personCard==="function"?personCard(k):{n:q.n,b:Math.round(p.b),t:Math.round(p.t),at:HOOK.where(k),state:"",tell:""};
  const at=c.at,jl=wJlTell(k),hint=wToneHint(k);
  const rows=[];
  if(q.role)rows.push(`<p class="dos-role">${esc(HOOK.tok(q.role,k))}</p>`);
  const badges=[];
  if(c.state)badges.push(`<span class="rtag">${esc(c.state)}${p.excl?" · Exclusive":""}</span>`);
  if(jl)badges.push(`<span class="rtag warn">${esc(jl)}</span>`);
  if(q.ri!=null)badges.push(`<span class="rtag">Rival</span>`);
  if(badges.length)rows.push(`<div class="dos-tags">${badges.join("")}</div>`);
  rows.push(`<div class="dos-stats"><span><b>Bond</b> ${c.b}</span><span><b>Trust</b> ${c.t}</span><span><b>Where</b> ${esc(at?placeName(at):HOOK.inTown(k)?"Around town":"Away")}</span></div>`);
  if(c.tell)rows.push(`<p class="dos-tell">${esc(c.tell)}</p>`);
  if(hint)rows.push(`<p class="dos-hint">${esc(hint)}</p>`);
  const clm=typeof claimK==="function"?claimK(k):claimOf(k);
  if(clm&&p.cx>=0&&S.dn-p.cx>=2)rows.push(`<p class="dos-warn">${S.dn-p.cx} days since you last talked — reach out before things cool.</p>`);
  // Not speaking to you: until when, or for good (conseq.js). The ways back are on their menu and on the phone.
  const lk=HOOK.lockOf(k);
  if(lk)rows.push(`<p class="dos-warn">Not speaking to you${lk.banned?" · for good, unless you make it right":lk.until!=null?" · "+Math.max(1,lk.until-S.dn)+" more day"+(lk.until-S.dn>1?"s":""):""}.</p>`);
  const ult=arr(S.ult).find(u=>u.k===k&&!u.done);
  if(ult)rows.push(`<p class="dos-warn">Active ultimatum due in ${Math.max(0,ult.due-S.dn)} day(s).</p>`);
  const mems=arr(p.mem).slice(0,3);
  if(mems.length)rows.push(`<div class="dos-mem"><b>Remembers</b>${mems.map(m=>`<p>· ${esc(m)}</p>`).join("")}</div>`);
  const ch=[];
  if(at&&at===S.at)ch.push(["Talk to "+q.n,()=>talkTo(k)]);
  else if(at&&L[at])ch.push(["Go see "+q.n+" at "+L[at].n,()=>{TAB="here";go(at)}]);
  if(wCanText(k))ch.push(["Text "+q.n+" · 0 slots",()=>runSendText(k)]);
  if(!at||at!==S.at)ch.push(["Call "+q.n+" · 1 slot",()=>runRemoteCheckIn(k)]);
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Live chat with "+q.n,()=>HOOK.talk(k,{remote:at!==S.at})]);
  }
  ch.push(["Close",0]);
  modal(q.n,`<div class="dos">${rows.join("")}</div>`,ch,0,{kind:"card",bg:at||"black",who:[[k,p.mood]]});
}

// ---------- 9. Ski & Wrench Bench Menu + Studio Track Session ----------
function wSkiMenu(from){
  if(!S)return;
  const ws=wState(),wPct=Math.round(S.wear||0),num=S.me&&S.me.num?"#"+S.me.num:"Your ski";
  const PT=(T&&T.rules&&T.rules.parts)||{};
  const parts=arr(S.parts).map(id=>(PT[id]&&PT[id].n)||id);
  const diy=lvl("wrench")>=3,tunedToday=ws.tuneDay===S.dn;
  const perks=[];
  if(diy)perks.push("Wrench 3+: free DIY tune");
  if(lvl("fit")>=3)perks.push("Fit 3+: low-drain motos");
  if(lvl("ride")>=3)perks.push("Ride 3+: +15% grudge pot");
  const rows=[
    `<div class="ski-m"><b>${esc(num)}</b><span>Wear ${wPct}% · ${S.desc?"Hull description active":"Clean hull"}</span></div>`,
    `<p class="dos-role">${parts.length?"Fitted: "+esc(parts.join(", ")):"Stock hull — no story parts fitted yet."}</p>`
  ];
  if(perks.length)rows.push(`<p class="dos-hint">${esc(perks.join(" · "))}</p>`);
  if(S.desc)rows.push(`<p class="dos-warn">Police have your hull colours. Respray in Miami to clear the mark.</p>`);
  const ch=[];
  if(!tunedToday){
    const cost=diy?0:250;
    const lab=diy?"DIY tune & repair (Wrench 3+) · Free":"Paddock tune & repair · "+$$(cost);
    ch.push([lab,()=>{
      if(cost>0)FX.cash(-cost);
      ws.tuneDay=S.dn;
      S.wear=Math.max(0,(S.wear||0)-20);
      S.edge.push({src:"tune",leg:S.leg,turn:.005});
      xp("wrench",6);
      log(diy?"You tune the pump and pull 20% wear off the hull yourself.":"Paddock tune done — wear down 20% and turn-in sharper.");
      wSkiMenu(from);
    },cost>0&&S.cash<cost]);
  }
  if(S.desc&&S.c==="mia"&&typeof respray==="function"){
    const rc=(RK("costs")||{}).respray||1800;
    ch.push(["River yard respray · "+$$(rc)+" dirty",()=>{if(respray())wSkiMenu(from)},S.dirty<rc]);
  }
  const gk=wGrudgeOpp(S.at);
  if(gk)ch.push(["After-hours grudge vs "+P[gk].n,()=>runGrudgeRace(gk)]);
  if(typeof createOpen==="function")ch.push(["Repaint & edit entry",()=>createOpen(()=>render())]);
  ch.push(["Close",0]);
  modal(from==="bench"?"Wrench Bench":"Your Ski · "+num,`<div class="dos">${rows.join("")}</div>`,ch,0,{kind:"card",bg:S.at||"black"});
}

function runStudioTrack(){
  if(!S)return;
  const M=RK("music"),free=!!(S.pp.yoyi&&S.pp.yoyi.b>=(M.yoyiFree||60)),cost=(RK("costs")||{}).studio||250;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const muses=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&!P[k].young&&(clm(k)||pp(k).sp>=25||pp(k).b>=35))
    .sort((a,b)=>(pp(b).sp+(clm(b)?30:0)+pp(b).b)-(pp(a).sp+(clm(a)?30:0)+pp(a).b)).slice(0,3);
  const goRec=subj=>{
    if(!free&&S.cash<cost){note("Need "+$$(cost)+" for studio time");return}
    if(!free)pay(cost,"studio");
    if(typeof tapPlay==="function"){
      tapPlay({title:"The studio",sub:"Lay it down on the beat."},p=>{
        let q=1+Math.round(p*4);
        if(lvl("flow")>=3)q++;
        recordTrack(subj,q);
        xp("flow",6);
        afterScene(1);
      });
    }else{
      let q=3+(lvl("flow")>=3?1:0);
      recordTrack(subj,q);xp("flow",6);afterScene(1);
    }
  };
  const ch=[["Write about the water & the tour",()=>goRec("the water")]];
  for(const k of muses)ch.push(["Write about "+P[k].n+(pp(k).sp>=50?" (+1 quality)":""),()=>goRec(k)]);
  ch.push(["Not right now",0]);
  const noteLine=(free?"Yoyi lets you run the board for free.":"Studio time is "+$$(cost)+".")+(lvl("flow")>=3?" Flow 3+ adds +1 track quality.":"");
  cut("Studio Session",[{bg:S.at,who:P.yoyi&&HOOK.inTown("yoyi")?[["yoyi",pp("yoyi").mood]]:[],cap:noteLine+" Pick what the track is about."}],ch,{src:"w:studio"});
}

// ---------- 10. Story Pacing: Arrival Episode Card, Mid-Week Road Calls, Post-Moto Drama & Havasu Eve ----------
function wPickHomeTie(){
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const pool=["ari","vale","marlo","chela","yanet","yoyi"].filter(k=>P[k]&&S.pp[k]&&S.pp[k].met&&standK(k)>=0&&!HOOK.inTown(k));
  if(!pool.length)return null;
  pool.sort((a,b)=>{
    const sa=(clm(a)?60:0)+(pp(a).st>=2?25:0)+(pp(a).sp||0)*.5+pp(a).b;
    const sb=(clm(b)?60:0)+(pp(b).st>=2?25:0)+(pp(b).sp||0)*.5+pp(b).b;
    return sb-sa;
  });
  return pool[0]||null;
}

EV.w_arrive=()=>{
  const ws=wState();ws.legCard=S.leg;
  const g=leg(),t=S.tab||{},town=CITY0.n||"Town";
  const stand=t.pos?"Series: "+t.pos+(t.pos===1?"st (leading)":t.gap?" ("+t.gap+" pts back)":""):"Series: opening week";
  const topRv=rivalIds().slice().sort((a,b)=>rvOf(b).g-rvOf(a).g)[0];
  const rvTxt=topRv?P[topRv].n+": grudge "+Math.round(rvOf(topRv).g)+", respect "+Math.round(rvOf(topRv).r):"Field: wide open";
  const ties=typeof claimsK==="function"?claimsK():claims();
  const relTxt=ties.length?"Heart on the line: "+ties.map(k=>P[k].n).join(", "):"No claim holding you back yet";
  const hullTxt="Cash "+$$(S.cash)+" · Wear "+Math.round(S.wear||0)+"%"+(S.heat>=20?" · Heat "+Math.round(S.heat):"");
  cut("Arriving in "+town,[{kind:"card",cap:[stand,rvTxt,relTxt,hullTxt].join(" · ")}],[["Hit the docks",0]],{src:"w:arrive:"+S.leg});
};

EV.w_roadcall=()=>{
  const ws=wState();ws.rcLeg=S.leg;
  const k=wPickHomeTie();if(!k)return;
  const q=P[k],p=pp(k);meet(k);p.cx=S.dn;
  const clm=typeof claimK==="function"?claimK(k):claimOf(k);
  const town=CITY0.n||"the road",isLove=wRomSafe(k)&&(clm||p.sp>=30);
  const line=isLove?`"Missed your face on the feed. How's ${town} treating you — and who's hovering around your tent?"`:`"Miami's still humid, Bay 7's still standing. Tell me you're keeping the ski in one piece out in ${town}."`;
  const ch=[];
  if(isLove){
    ch.push([HOOK.tok("Tell "+q.n+" you miss {him:"+k+"} — nobody else compares ♥",k),()=>{wHeartSpend();fxDo(k,{b:4,t:3,sp:5,jl:-10,pmood:4,mem:HOOK.tok("Called from "+town+" and kept {him:"+k+"} close",k)});log("Miami feels closer after talking to "+q.n+".")}]);
  }
  ch.push(["Give "+q.n+" the real rundown on "+town,()=>{fxDo(k,{b:4,t:3,wo:p.wo>0?-8:0,pmood:3,mem:"Checked in from "+town+" mid-week"});log("You caught "+q.n+" up from "+town+".")}]);
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Keep talking in your own words",()=>HOOK.talk(k,{remote:true,seed:line})]);
  }
  ch.push(["Keep it short — race week's loud",()=>{fxDo(k,{b:1});log("Quick wave to Miami, back to the paddock.")}]);
  cut("Miami on the Line · "+q.n,[{kind:"vc",who:[[k,p.mood]],cap:q.n+" calls from Miami while the evening cools in "+town+".",say:[[k,line]]}],ch,{src:"w:rc:"+S.leg+":"+k,k});
};

EV.w_contact=()=>{
  const ws=wState();ws.conLeg=S.leg;
  const x=S.res[S.leg]||{},k=arr(x.contact).find(id=>P[id]&&P[id].ri!=null);
  if(!k)return;
  const q=P[k],p=pp(k);meet(k);p.cx=S.dn;
  const line=`"You ran me wide on the buoy and you know it. Next moto I'm not lifting."`;
  const ch=[
    [HOOK.tok("Stand your ground — tell "+q.n+" to hold {his:"+k+"} line",k),()=>{rvEvent(k,"callout");FX.fol(600);fxDo(k,{b:1,mem:"Stood your ground after rubbing hulls on the water"});log(q.n+" backs off a step, jaw tight.")}],
    ["Own the bump and keep it racer-to-racer",()=>{rvOf(k).r=cl((rvOf(k).r||0)+6);rvOf(k).g=cl((rvOf(k).g||0)-4);fxDo(k,{b:3,t:2,mem:"Kept it straight after trading paint"});log(q.n+" gives a sharp nod. Respect earned.")}]
  ];
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Answer in your own words",()=>HOOK.talk(k,{seed:line})]);
  }
  cut("Paddock Heat · "+q.n,[{bg:S.at,who:[[k,"cold"]],cap:HOOK.tok(q.n+" catches you beside the trailer with salt still drying on {his:"+k+"} vest.",k),say:[[k,line]]}],ch,{src:"w:con:"+S.leg+":"+k,k});
};

EV.w_wear=()=>{
  const ws=wState();ws.wearLeg=S.leg;
  const k=["rory","mateo"].find(id=>P[id]&&HOOK.inTown(id)&&!HOOK.lockOf(id))||"rory";
  if(!P[k]||HOOK.lockOf(k))return;
  const diy=lvl("wrench")>=3,wPct=Math.round(S.wear||0);
  const line=`"Wear's sitting at ${wPct}%. Run it like this tomorrow and you're giving away top speed on the back straight."`;
  const ch=[];
  if(diy){
    ch.push(["Tear it down together (Wrench 3+) · Free",()=>{S.wear=Math.max(0,S.wear-35);xp("wrench",6);fxDo(k,{b:3,t:2});log("Late lamp, clean pump — wear pulled back down.")}]);
  }
  ch.push(["Buy rush parts & fix it now · $250",()=>{FX.cash(-250);S.wear=Math.max(0,S.wear-35);fxDo(k,{b:2});log("Fresh seals and bearings in before race morning.")},S.cash<250]);
  ch.push(["Leave it — I'll ride around it",()=>{S.mood=cl(S.mood+2);log("You close the cowling and bet on your hands.")}]);
  cut("Late Lamp · "+P[k].n,[{bg:S.at,who:[[k,"down"]],cap:P[k].n+" taps a flashlight against your intake grate.",say:[[k,line]]}],ch,{src:"w:wear:"+S.leg,k});
};

EV.w_havasu=()=>{
  const ws=wState();ws.havEve=1;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const topRv=rivalIds().slice().sort((a,b)=>rvOf(b).g-rvOf(a).g)[0];
  const close=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].ri==null&&!P[k].young&&!HOOK.lockOf(k))
    .sort((a,b)=>(pp(b).b+(clm(b)?50:0)+pp(b).sp*.4)-(pp(a).b+(clm(a)?50:0)+pp(a).sp*.4))[0];
  const pn=[];
  if(topRv){
    pn.push({bg:S.at,who:[[topRv,"flat"]],cap:"Sunset turns the Havasu channel copper. "+P[topRv].n+" stands by the bridge railing watching the empty buoys.",say:[[topRv,`"Every mile from Miami comes down to this water. Don't leave anything on the beach."`]]});
  }
  if(close){
    pn.push({kind:HOOK.inTown(close)?undefined:"vc",bg:S.at,who:[[close,"up"]],cap:HOOK.inTown(close)?P[close].n+" finds you after the crowd clears.":P[close].n+" lights up your screen from across the map.",say:[[close,`"Whatever Plate One says Sunday — remember who was in your corner before the noise."`]]});
  }
  if(!pn.length)pn.push({kind:"card",cap:"Havasu eve. The channel goes still under the bridge. Tomorrow the season decides itself."});
  const ch=[
    ["Lock in for Plate One (+launch edge)",()=>{S.edge.push({src:"havasu",leg:S.leg,launch:.006});S.mood=cl(S.mood+5);log("Quiet pulse. Ready for the Crown and Plate One.")}],
    ["Take a breath and stay close to "+((close&&P[close].n)||"your crew"),()=>{if(close)fxDo(close,{b:4,t:3,sp:wRomSafe(close)?4:0});S.en=cl(S.en+10);log("You step back from the noise and sleep steady.")}]
  ];
  cut("Championship Eve · Havasu",pn,ch,{src:"w:havasu"});
};

slotHook(6.8,"world",()=>{
  if(!S||S.over||BUSY)return;
  const g=leg(),ws=wState(),sl=slotId(S.sl),d=wdNow();
  if(!g)return;
  if(S.c!=="mia"&&g.kind==="race"&&d===1&&ws.legCard!==S.leg){ws.legCard=S.leg;pq("w_arrive");return}
  const rx=S.res[S.leg];
  if(rx&&arr(rx.contact).some(id=>P[id]&&P[id].ri!=null)&&ws.conLeg!==S.leg){ws.conLeg=S.leg;pq("w_contact");return}
  if(S.c==="hav"&&d===3&&sl==="e"&&!ws.havEve){ws.havEve=1;pq("w_havasu");return}
  if(S.c!=="mia"&&S.c!=="hav"&&g.kind==="race"&&d===3&&sl==="e"&&ws.rcLeg!==S.leg&&wPickHomeTie()){ws.rcLeg=S.leg;pq("w_roadcall");return}
  if(g.kind==="race"&&S.wear>=60&&d>=4&&sl==="e"&&ws.wearLeg!==S.leg){ws.wearLeg=S.leg;pq("w_wear");return}
});

// ---------- Wire cleanly into talkMenu, placeActs, doAct, and go ----------
const _talkMenu0=talkMenu;
talkMenu=function(k){
  const m=_talkMenu0(k);
  const extras=[];
  if(wRelClearOk(k)){
    extras.push(["Clear the air with "+P[k].n+" · 1 slot",()=>runClearAir(k)]);
  }
  const def=wRelDefineStep(k);
  if(def){
    extras.push([def.label+" · 1 slot",()=>runRelDefine(k)]);
  }
  if(wRelDateOk(k)){
    extras.push(["Slip away with "+P[k].n+" ♥ · 1 slot",()=>runRelDate(k)]);
  }
  if(wGrudgeOk()&&wIsGrudgeRacer(k)){
    extras.push(["Challenge "+P[k].n+" to an after-hours grudge race · 1 slot",()=>runGrudgeRace(k)]);
  }
  const baseCount=m.filter(x=>x&&!/Say something|Listen|Leave/.test(String(x[0]||""))).length;
  const maxHangs=baseCount>=5?1:2;
  const hangs=wHangoutsFor(k).slice(0,maxHangs);
  for(const h of hangs)extras.push([h.label(k)+(h.sub?" · "+h.sub:""),()=>runHangout(k,h)]);
  if(!extras.length)return m;
  // Insert relationship moves, grudge challenge & hangouts right after scripted chats/dates and before "Say something" / "Listen" / "Leave"
  let at=m.findIndex(x=>x&&/Say something|Listen|Leave/.test(String(x[0]||"")));
  if(at<0)at=m.length;
  m.splice(at,0,...extras);
  return m;
};

const _placeActs0=placeActs;
placeActs=function(at){
  const out=_placeActs0(at);
  if(!S||!L[at])return out;
  const kind=wPlaceKind(at);
  // 0a. Studio track session in Miami (at studio/shop when Yoyi is met or at studio)
  if(S.c==="mia"&&(at==="studio"||(kind==="shop"&&S.pp.yoyi&&S.pp.yoyi.met))){
    const M=RK("music"),free=!!(S.pp.yoyi&&S.pp.yoyi.b>=(M.yoyiFree||60)),cost=(RK("costs")||{}).studio||250;
    out.push({label:"Record a track",sub:free?"Free (Yoyi) · Studio":$$(cost)+" · Studio",ok:free||S.cash>=cost,hot:1,fn:()=>runStudioTrack()});
  }
  // 0b. River yard respray in Miami when hull description is active
  if(S.c==="mia"&&S.desc&&["shop","water"].includes(kind)&&typeof respray==="function"){
    const rc=(RK("costs")||{}).respray||1800;
    out.push({label:"River yard respray",sub:$$(rc)+" dirty · Clears hull",ok:S.dirty>=rc,hot:2,fn:()=>{if(respray())afterScene(1)}});
  }
  // 1. After-Hours 1v1 Grudge Race challenge during Evening/Night at water/pits/bar/shop/street spots
  if(["water","pits","bar","shop","street"].includes(kind)){
    const gk=wGrudgeOpp(at);
    if(gk)out.push({label:"After-hours grudge race vs "+P[gk].n,sub:"1v1 3D Race · 1 slot",ok:S.en>=12,hot:2,fn:()=>runGrudgeRace(gk)});
  }
  // 2. Dynamic multi-character group scene when 2+ characters are here
  const grp=wPickGroup(at);
  if(grp){
    out.push({label:grp.g.label(grp.a,grp.b),sub:"Group · 1 slot",ok:true,hot:1,fn:()=>runGroup(grp)});
  }
  // 3. When nobody is here, offer a quick phone check-in with someone you know so you're never stuck alone
  const here=(HOOK.present(at)||[]).filter(k=>P[k]);
  if(!here.length){
    const rk=wPickRemote();
    if(rk)out.push({label:"Check in with "+P[rk].n,sub:"Phone · 1 slot",ok:true,hot:1,fn:()=>runRemoteCheckIn(rk)});
  }
  // 4. Living exploration / meet-locals action at social spots
  const unmetCount=Object.keys(P).filter(k=>P[k]&&HOOK.inTown(k)&&(!S.pp[k]||!S.pp[k].met)&&!P[k].away&&P[k].town!=="cameo").length;
  if(["pits","water","bar","eat","shop","street"].includes(kind)){
    const lab=kind==="pits"?"Walk the paddock":kind==="water"?"Walk the docks":kind==="bar"?"Work the room":"Explore "+(CITY0.n||"town");
    out.push({label:lab,sub:unmetCount?unmetCount+" new face"+(unmetCount>1?"s":"")+" in town":"Fresh encounter",ok:true,hot:0,fn:()=>runExplore()});
  }
  return out;
};

const _doAct0=doAct;
doAct=function(a){
  if(!a||a.ride)return _doAct0(a);
  if(a.cost)S.cash-=a.cost;if(a.en)S.en=cl(S.en+a.en);
  if(a.xp)FX.xp(a.xp);if(a.fx)fxDo(null,a.fx);
  const ws=wState(),kind=wPlaceKind(a.at),pool=ACT_FLAVOR[kind]||ACT_FLAVOR.street;
  const recent=ws.a[kind]||(ws.a[kind]=[]);
  const flav=wPickFresh(pool.map((x,i)=>({id:kind+i,x})),recent,3);
  const here=HOOK.present(a.at).filter(k=>P[k]&&standK(k)>=0);
  const fin=()=>afterScene(1);
  // 42% chance someone currently at this spot drops by during your activity!
  if(here.length&&r()<.42){
    const k=pick(here);meet(k);
    const q=P[k],p=pp(k),who=[[k,p.mood]];
    const ch=wChoices(k,[
      {t:"Trade a few words with "+q.n,tone:"honest",fx:{b:2,t:1,mem:"Crossed paths during "+a.label.toLowerCase()},r:q.n+" lingers a minute before heading back."},
      {t:"Give "+q.n+" a quick nod and stay focused",tone:"cool",fx:{b:1,pmood:2},r:"Good rhythm — no time wasted."}
    ],a.label,who,[k]);
    return cut(a.label,[{bg:a.at,who,cap:a.label+". "+flav.x+" "+q.n+" notices you and drifts over."}],ch,{src:a.id+":drop:"+k,k});
  }
  cut(a.label,[{bg:a.at,who:[],cap:a.label+". "+flav.x}],[["Go on",fin]],{src:a.id});
};

const _go0=go;
go=function(x){
  const before=S&&S.at;
  _go0(x);
  if(S&&S.at!==before&&!HOOK.isOpen()&&!(typeof window!=="undefined"&&window.__tourTest))wTryArrival(false);
};

// Expose hooks for tests
if(typeof window!=="undefined"&&window.__tourTest)window.__world={wHangoutsFor,wPickGroup,wTags,wVoiceLine,wTryArrival,wPickRemote,runRemoteCheckIn,wIsGrudgeRacer,wGrudgeOpp,runGrudgeRace,runExplore,wRelDateOk,runRelDate,wRelDefineStep,runRelDefine,wRelClearOk,runClearAir,wCanText,runSendText,wPersonDossier,wJlTell,wToneHint,wSkiMenu,runStudioTrack,wPickHomeTie,places:()=>Object.keys(L),HANGOUTS,GROUPS,EXPLORE,TOWN_EXPLORE};
// ---------- the gossip and witness bus ----------
// Joined into tour.js at //@gossip (docs/tour/STORY_REHAUL_V2.md 5.2). The town's memory of what you did: S.rumors holds
// up to 40 facts, each {id, tag, actor, target, where, day, slot, at0, witness, secret, leaked, via, knownBy, read, x, w,
// feed, hop, sec, cf, tri, dead}. A public fact travels through people's ties one slot after it happened, the Feed carries
// a feed fact to everyone you have met a slot later, and a second ring follows at four slots. A secret fact goes nowhere
// unless there is evidence: someone in the scene who saw it, a posted clip of the person it is about, or somebody who
// decides to burn you. Nothing here rolls dice.
//
// It plugs in by assignment only: wrappers round FX.secret, FX.debt, post and sign (fame.js, sponsor.js), the hooks
// HOOK.onDate, HOOK.onSt and HOOK.onCrime that love.js, folk.js and law.js call, HOOK.rumorSay for greetings, and the
// effects rumor, hush and spread. conseq.js runs rumorTick from its slot hook.

// The switches and numbers of the consequence spine (tour.json rules.conseq), with these under them.
const CQDEF={factionAuto:false,clocks:true,collide:true,tri:true,banPay:1500,factions:true};
const CR=()=>Object.assign({},CQDEF,(T&&T.rules&&T.rules.conseq)||{});
// The spine's corner of the save, made on first use by whatever writes to it: the fact counter, the day the daily clocks
// last ran, the day the spine first saw this save (so an old save's clocks start from now), the clocks fired per leg,
// schedule overrides, collisions by day, the ban panels shown, the weekend already told, the story gate in play (Phase
// B), the leg of the last tip to the patrol and the demands missed. A reader that must not write uses CQR.
const CQ=()=>S.cq||(S.cq={seq:0,dn:-1,d0:S.dn,clk:{},ov:{},col:{},bp:{},race:"",gate:null,tipLeg:"",miss:{}});
const CQR=()=>(S&&S.cq)||{};

const RUM_MAX=40,RUM_DAYS=21;
const ROMTAG=new Set(["kiss","tryst","date","official","split","seen","clip","drift"]);
const CRIMETAG=new Set(["heat","debt","dirt"]);
// How much a fact matters when a person chooses what to bring up.
const RUM_W={tryst:5,betray:5,kiss:4,official:4,split:4,ban:4,dirt:4,sabotage:4,date:3,seen:3,walkout:3,heat:3,debt:3,win:3,faction:3,defect:3,
  podium:2,dnf:2,clip:2,sponsor:2,apology:2,drift:2,backdown:2,blind:2,loss:1,amend:1};
// What someone who has heard says to your face, one line a tag ({X} is the person the fact is about).
const RUM_SAY={win:"Heard you took it. Don't get comfortable.",podium:"A podium. People noticed. So did I.",
  loss:"Saw the result. You've had better days.",dnf:"Heard you didn't finish. The dock's talking.",
  kiss:"You and {X}. People talk.",tryst:"You and {X}. People talk.",date:"You and {X}. People talk.",seen:"You and {X}. People talk.",
  clip:"You and {X}, all over the Feed. Cute.",drift:"{X} isn't waiting around for you. I saw.",
  official:"So it's official with {X}. Bold.",split:"Heard you and {X} are done.",
  sponsor:"New money on your hull, I hear.",heat:"Patrol's asking about a ski like yours.",debt:"Word is you owe the river.",
  dirt:"Your name came up next to {X}'s. Not kindly.",sabotage:"Word is somebody touched your ski before the moto.",walkout:"{X} isn't speaking to you. Everybody knows.",
  ban:"{X} shut the door on you. I heard.",faction:"You picked a side. People keep count.",betray:"You turned on {X}. That gets around.",
  apology:"Saw you eat it in public. Took nerve.",amend:"Heard you made it right with {X}.",defect:"{X} is taking calls from other teams.",
  backdown:"Heard you walked past {X}. Noted.",blind:"People are saying things about you."};
const RUM_CLAIM="{X}. I had to hear it from someone else.";
// The same facts as the Feed prints them, for the public seam (CITY.api.rumors).
const RUM_TEXT={win:"You took the win.",podium:"You made the podium.",loss:"A finish off the podium.",dnf:"You did not finish.",
  kiss:"You and {X} were seen close.",tryst:"You and {X} left together.",date:"You and {X} were out together.",
  seen:"You and {X}, caught in one frame.",clip:"A clip of you and {X} is going round.",official:"You and {X} are official.",
  split:"You and {X} are over.",drift:"{X} was seen with someone else.",sponsor:"You signed a new sponsor.",
  heat:"The patrol is asking about your ski.",debt:"You owe money on the river.",dirt:"Your name is tied to {X}'s business.",
  sabotage:"Somebody cut a fuel line in the pits.",
  walkout:"{X} is not speaking to you.",ban:"{X} has shut you out.",faction:"You picked your side.",betray:"You turned on {X}.",
  apology:"You owned it in public.",amend:"You made it right with {X}.",defect:"{X} is talking to another team.",
  backdown:"You walked past {X}'s challenge.",blind:"People are talking about you."};
// A blind item for the Feed: it never names anyone, and a line about crime never prints the player's name.
const RUM_BLIND={love:"Blind item: which rider left the party early, and who left with them?",
  crime:"Blind item: the patrol has a hull colour and is asking round the docks.",
  any:"Blind item: somebody on the tour has a secret, and it is getting loud."};

const rumMet=k=>!!(k&&P[k]&&S.pp[k]&&S.pp[k].met);
const rumName=k=>k&&k!=="you"?whoName(k):"";
const rumFill=(line,f)=>{const n=rumName(f.target);return n?String(line).replace(/\{X\}/g,n):/\{X\}/.test(line)?"":String(line)};
// The people in the panel whose choice is being carried out (tour.js TAPPED), never whoever happens to stand at the place.
const rumScene=()=>{const pn=TAPPED&&TAPPED[3];return pn?[...new Set(arr(pn.who).map(w=>Array.isArray(w)?w[0]:w).filter(k=>typeof k==="string"&&P[k]))]:[]};
const rumTie=(a,b)=>Math.max((P[a]&&P[a].ties&&P[a].ties[b])||0,(P[b]&&P[b].ties&&P[b].ties[a])||0);
const rumAlly=(a,b)=>arr(P[a]&&P[a].allyOf).includes(b)||arr(P[b]&&P[b].allyOf).includes(a);
const rumRival=(a,b)=>arr(P[a]&&P[a].rivalOf).includes(b)||arr(P[b]&&P[b].rivalOf).includes(a);
// The love secrets a fact stands for (S.sec[i].fid is the only link), the first still open, and who each is kept from.
const rumSecs=f=>{const out=[];if(f.sec)arr(S.sec).forEach((s,i)=>{if(s.fid===f.id)out.push(i)});return out};
const rumSecI=f=>{const l=rumSecs(f),i=l.find(j=>!S.sec[j].done);return i!=null?i:l.length?l[0]:-1};
const rumKept=s=>(s.o==="*"?claimsK().filter(o=>o!==s.k):[s.o]).filter(o=>P[o]);
// The Feed's own headlines, kept to the newest forty like the press.
function pressAdd(x,tag){S.press.unshift({x:String(x),src:"blind",tag:tag||"blind",leg:S.leg,dn:S.dn});S.press.length=Math.min(S.press.length,40)}

// ---------- logging a fact ----------
// o is {tag, target, actor, secret, witness, from, x, w, feed, sec, si, ref}. The same tag about the same person on the same
// day is one fact. A fact about romance is only ever about someone who can be romanced (25 or older, not shielded).
// A secret's witness is someone the tapped panel showed, other than the person it is about: first anyone the secret is
// kept from (o.from), else whoever is most tied to one of them, else the lowest id. A pack may name the witness itself.
// With nobody in the panel, the jealous one is the witness: someone it is kept from, with a claim on you and jealousy of
// 60 or more, who is where you are when it happens (the most jealous, then the lowest id).
const rumStalker=from=>from.filter(o=>P[o]&&rumMet(o)&&claimK(o)&&S.pp[o].jl>=60&&HOOK.inTown(o)&&!HOOK.lockOf(o)&&HOOK.where(o)===S.at)
  .sort((a,b)=>S.pp[b].jl-S.pp[a].jl||(a<b?-1:1))[0]||null;
function rumWitness(who,from){
  const c=who.slice().sort();if(!c.length)return rumStalker(from);
  const hit=c.find(k=>from.includes(k));if(hit)return hit;
  let best=null,bw=0;for(const k of c)for(const o of from){const w=rumTie(k,o);if(w>bw){bw=w;best=k}}
  return best||c[0];
}
function rumorLog(o){
  if(!S||!o||!o.tag)return null;
  const tag=String(o.tag),target=o.target&&P[o.target]?o.target:null;
  if(ROMTAG.has(tag)&&!romOk(target))return null;
  const list=S.rumors||(S.rumors=[]),who=rumScene().filter(k=>k!==target),from=arr(o.from);
  const wit=!o.secret?null:o.witness===false?null:typeof o.witness==="string"?(P[o.witness]?o.witness:null):rumWitness(who,from);
  let f=list.find(x=>!x.dead&&x.tag===tag&&(x.target||null)===target&&x.day===S.dn);
  if(f){
    if(!o.secret&&f.secret&&!f.leaked){f.secret=0;f.at0=now();f.hop=0}
    if(!f.witness&&wit)f.witness=wit;
    if(o.x&&!f.x)f.x=o.x;if(o.feed)f.feed=1;if(o.sec)f.sec=1;
  }else{
    f={id:"f"+(++CQ().seq),tag,actor:o.actor||"you",target,where:S.c+":"+S.at,day:S.dn,slot:slotId(S.sl),at0:now(),witness:wit||null,
      secret:o.secret?1:0,leaked:0,via:null,knownBy:[],read:[],x:o.x||null,w:o.w!=null?o.w:RUM_W[tag]||2,feed:o.feed?1:0,hop:0,sec:o.sec?1:0,
      cf:[],tri:[],dead:0};
    if(o.ref)f.ref=o.ref;
    list.push(f);
  }
  // The love secret this fact stands for is tied to it before anyone learns it, so a witness it is kept from confronts.
  if(o.si!=null&&S.sec[o.si])S.sec[o.si].fid=f.id;
  rumLearn(f,target);rumLearn(f,f.witness);
  if(!f.secret)for(const k of who)rumLearn(f,k);
  rumPrune();
  return f;
}
// k learns a fact: only someone you have met. Learning prices the loyalty triangles once, and someone a love secret is
// kept from confronts you about it, once.
function rumLearn(f,k){
  if(!rumMet(k)||f.knownBy.includes(k))return false;
  f.knownBy.push(k);
  if(k===f.target||k===f.actor)return true;
  rumTri(f,k);
  if(f.sec&&!f.cf.includes(k)){const i=rumSecI(f),s=i>=0?S.sec[i]:null;
    if(s&&!s.done&&s.k!==k&&rumKept(s).includes(k)){f.cf.push(k);pq("conf:"+i+":"+k)}}
  return true;
}
// Facts die three weeks on. Over forty, the dead go first, then the oldest.
function rumPrune(){
  const l=S.rumors;if(!l)return;
  for(const f of l)if(!f.dead&&S.dn-f.day>=RUM_DAYS)f.dead=1;
  while(l.length>RUM_MAX){const i=l.findIndex(f=>f.dead);l.splice(i<0?0:i,1)}
}

// ---------- loyalty triangles ----------
// What a fact costs with a third person, priced once as they learn it (f.tri): signing VOS costs Rory's trust and raises
// the rivals' grudge; being seen with someone makes everyone else with a claim or a crush jealous (unless the scene itself
// already did), and a rival's grudge rises when the someone is a rival; being walked out on, banned or backing down costs
// trust with that person's allies; going official or making up with someone costs trust with their rivals.
function rumTri(f,k){
  if(!CR().tri||f.tri.includes(k)||!P[k])return;
  const p=S.pp[k],X=f.target,isRi=x=>!!P[x]&&P[x].tour&&P[x].ri!=null;let hit=0;
  if(!p)return;
  if(f.tag==="sponsor"&&f.ref==="vos"){
    if(k==="rory"){trust(k,-8);hit=1}
    else if(isRi(k)){const x=rvOf(k);x.g=cl(x.g+6);hit=1}
  }
  if(X&&k!==X&&!f.sec){
    if(["kiss","date","seen"].includes(f.tag)&&(claimK(k)||p.sp>=50)){if(!(p.jlAt!=null&&p.jlAt>=f.at0))jlAdd(k,12);hit=1}
    if(["kiss","date","seen","official"].includes(f.tag)&&isRi(X)&&isRi(k)){const x=rvOf(k);x.g=cl(x.g+8);hit=1}
  }
  if(X&&k!==X){
    if(["walkout","betray","backdown","ban"].includes(f.tag)&&(rumAlly(k,X)||rumTie(k,X)>=3)){trust(k,-4);hit=1}
    if(["official","amend","apology"].includes(f.tag)&&rumRival(k,X)){trust(k,-6);hit=1}
  }
  if(hit)f.tri.push(k);
}

// ---------- travelling ----------
// One ring: everyone tied to someone who knows (a tie to someone out of town carries only at weight 3), their allies and
// rivals, everyone with a claim on you, and the rivals on the water.
function rumRing(f){
  const add=new Set();
  for(const a of f.knownBy.slice()){if(!P[a])continue;
    for(const o in P){if(o===a)continue;const w=rumTie(a,o);
      if((w>0&&(w>=3||HOOK.inTown(o)))||rumAlly(a,o)||rumRival(a,o))add.add(o)}}
  for(const o of claimsK())add.add(o);
  for(const o of rivalIds())add.add(o);
  for(const o of [...add].sort())rumLearn(f,o);
}
// A fact gets out: a love secret through love.js (its confrontation and Vale's contract follow), anything else by mark.
function rumLeak(f,via){
  if(f.dead||(f.secret&&f.leaked)||!f.secret)return false;
  const i=rumSecI(f),s=i>=0?S.sec[i]:null;
  if(s&&!s.out&&!s.done)leakNow(i,via);
  f.leaked=1;f.via=via;f.at1=now();f.hop=0;
  if(s)for(const o of rumKept(s))if(!f.cf.includes(o))f.cf.push(o);
  return true;
}
// A fact that stands for love secrets follows them: all confessed or settled, it is dead; one that got out through love's
// own leaks is out here too (love.js confronts, so nobody confronts twice); and a leak that a lie then covered (love.js
// clears out) is a secret again. A witness's word of mouth never sets out, so a lie does not unsay it.
function rumSync(f){
  const l=rumSecs(f);if(!l.length)return;
  if(l.every(i=>S.sec[i].done)){f.dead=1;return}
  const out=l.find(i=>S.sec[i].out&&S.sec[i].via&&!S.sec[i].done);
  if(out!=null){
    if(!f.leaked||f.via==="witness"){if(!f.leaked){f.at1=now();f.hop=0}f.leaked=1;f.via=S.sec[out].via}
    for(const o of rumKept(S.sec[out]))if(!f.cf.includes(o))f.cf.push(o);
  }else if(f.leaked&&f.via!=="witness"){f.leaked=0;f.via=null;f.hop=0}
}
// How a secret gets out by itself: a clip of the person it is about, posted since; or the witness talks after two slots
// (one if they are done with you). A witness at trust 60 and bond 35 covers for you. Someone the secret is kept from is
// no gossip: they came to you already. Love's own rule holds here too: a weightless secret and Quinn's never leak.
function rumSecret(f,t){
  const i=rumSecI(f),s=i>=0?S.sec[i]:null;
  if(s&&(!s.w||s.k==="quinn"))return;
  // Each clip leaks a secret once (f.cl is the slot of the last one that did), so a lie that held is not undone by the
  // clip that was lied about; a clip from before the spine kept slots counts from the day after it was posted.
  const X=f.target,n4=SL().length,cabs=c=>c.pabs!=null?c.pabs:c.posted*n4;
  const clip=X&&!(X===VALE&&flagOn(VDEAL))?arr(S.clips).filter(c=>c.who===X&&c.posted!=null&&cabs(c)>=f.at0&&cabs(c)>(f.cl!=null?f.cl:-1)).sort((a,b)=>cabs(b)-cabs(a))[0]:null;
  if(clip){f.cl=cabs(clip);rumLeak(f,"clip");return}
  const w=f.witness;if(!w||!P[w])return;
  if(s&&rumKept(s).includes(w))return;
  const p=S.pp[w]||{},tr=p.t!=null?p.t:50,bd=p.b!=null?p.b:5;
  if(tr>=60&&bd>=35)return;
  if(t-f.at0>=(tr<20?1:2)){f.leaked=1;f.via="witness";f.at1=t;f.hop=0}
}
// Every slot: facts age, secrets look for their evidence, and what is public moves on a ring.
function rumorTick(){
  const l=arr(S.rumors);if(!l.length)return;const t=now();
  for(const f of l){
    if(f.dead)continue;
    if(S.dn-f.day>=RUM_DAYS){f.dead=1;continue}
    if(f.sec){rumSync(f);if(f.dead)continue}
    if(f.secret&&!f.leaked)rumSecret(f,t);
    if(f.secret&&!f.leaked)continue;
    const age=t-(f.secret?f.at1!=null?f.at1:t:f.at0);
    if(f.hop<1&&age>=1){rumRing(f);f.hop=1}
    if(f.hop<2&&age>=2){if(f.feed)for(const k of Object.keys(S.pp).sort())rumLearn(f,k);f.hop=2}
    if(f.hop<3&&age>=4){rumRing(f);f.hop=3}
  }
  rumPrune();
}
// Somebody burns you (the spread effect, or a live line): the heaviest secret they know gets out, else word with no
// name on it. Either way the Feed carries a blind item. ok, when given, says which facts this person would ever pass on
// (a live line keeps romance from the young and the shielded, and crime from those shielded from it).
function rumorSpread(k,tag,ok){
  const c=arr(S.rumors).filter(f=>!f.dead&&f.secret&&!f.leaked&&(!tag||f.tag===tag)&&(!k||f.target===k||f.knownBy.includes(k))&&(!ok||ok(f)))
    .sort((a,b)=>b.w-a.w||a.at0-b.at0)[0];
  if(c)rumLeak(c,"rumor");else rumorLog({tag:tag||"blind",actor:k&&P[k]?k:"you",feed:1});
  const t=c?c.tag:tag||"blind";
  pressAdd(RUM_BLIND[ROMTAG.has(t)?"love":CRIMETAG.has(t)?"crime":"any"],"blind");
  return c||null;
}

// ---------- what people bring up ----------
// What k will speak of: nobody young or shielded from romance talks romance, and nobody shielded from crime, or in a town
// without it, talks crime.
const rumTalks=(k,f)=>(!ROMTAG.has(f.tag)||(!youngK(k)&&!shieldK(k,"romance")))&&(!CRIMETAG.has(f.tag)||(!shieldK(k,"crime")&&crimeOk()));
// The two unread facts that matter most to k. Never a fact k did or is the subject of. It only reads: a written greeting
// (HOOK.rumorSay) and a live line (talk.js) mark them read once they have been said.
function rumPick(k){
  if(!S||!P[k])return [];
  const score=f=>f.w+(ROMTAG.has(f.tag)&&claimK(k)?4:0)+(f.target&&rumTie(k,f.target)?2:0)+Math.max(0,3-(S.dn-f.day));
  return arr(S.rumors).filter(f=>!f.dead&&f.knownBy.includes(k)&&!f.read.includes(k)&&f.actor!==k&&f.target!==k&&rumTalks(k,f))
    .sort((a,b)=>score(b)-score(a)||a.at0-b.at0||(a.id<b.id?-1:1)).slice(0,2);
}
// The same two as lines for a greeting, marked read. fit, when given, says whether a list of lines still fits where they
// will be shown (the caption band, cut.js HOOK.fits): lines are added in order while it holds, and only the lines that
// are said are marked read, so one that would not fit waits for the next greeting.
HOOK.rumorSay=(k,fit)=>{
  const line=f=>f.x?HOOK.tok(f.x,k):rumFill(ROMTAG.has(f.tag)&&claimK(k)?RUM_CLAIM:RUM_SAY[f.tag]||RUM_SAY.blind,f)||RUM_SAY.blind;
  const out=[];
  for(const f of rumPick(k)){const l=line(f);if(fit&&!fit([...out,l]))break;out.push(l);f.read.push(k)}
  return out;
};
// The Feed's view of a fact, for the public seam.
const rumText=f=>rumFill(RUM_TEXT[f.tag]||RUM_TEXT.blind,f)||RUM_TEXT.blind;

// ---------- where facts come from ----------
// A secret made in a scene: a night, a kiss, or dirt, with whoever the panel showed as its witness.
{const sec0=FX.secret;FX.secret=(v,k,p)=>{const n=S.sec.length;sec0(v,k,p);if(S.sec.length<=n)return;
  const s=S.sec[S.sec.length-1];rumorLog({tag:s.kind==="crime"?"dirt":s.night?"tryst":"kiss",target:s.k,secret:1,sec:1,si:S.sec.length-1,from:rumKept(s)})}}
// A posted clip with someone in shot is on the Feed, and the slot it went up is kept, so "posted since" can be told.
{const post0=post;post=function(){const c=S.clip,g=post0();
  if(c&&c.posted!=null&&c.pabs==null){c.pabs=now();if(c.who)rumorLog({tag:"clip",target:c.who,feed:1})}return g}}
// A new sponsor is news. With rules.conseq.factionAuto on, signing VOS commits you to that lane (an event, never a scan
// of a loaded save).
{const sign0=sign;sign=function(k){const had=!!(k&&S.spon[k]);sign0(k);
  if(k&&!had&&S.spon[k]){rumorLog({tag:"sponsor",target:P[k]?k:null,ref:k,feed:1});if(k==="vos"&&CR().factionAuto&&!S.faction)factionSet("vos")}}}
// The first dollars owed to Boyd are a secret of their own; with factionAuto on they commit you to the river.
{const debt0=FX.debt;FX.debt=(v,k,p)=>{const was=S.debt.boyd>0;debt0(v,k,p);
  if(!was&&S.debt.boyd>0){rumorLog({tag:"debt",target:P.boyd?"boyd":null,secret:1});if(CR().factionAuto&&!S.faction)factionSet("boyd")}}}
// A date is seen unless the two of you are hidden; going official and splitting up likewise.
HOOK.onDate=k=>{if(P[k])rumorLog({tag:"date",target:k,secret:pp(k).hid?1:0})};
// clAt is the slot someone became your partner (any of love's partner states, from none of them): only word that came
// after it gives a partner cause to end it (talk.js defect_or_betray).
const RUM_PARTNER=[2,3,5,6,7,8];
HOOK.onSt=(k,old,s)=>{
  if(!P[k])return;const hid=pp(k).hid?1:0;
  if(RUM_PARTNER.includes(s)&&!RUM_PARTNER.includes(old))pp(k).clAt=now();
  if((s===3||s===5)&&old!==3&&old!==5)rumorLog({tag:"official",target:k,secret:hid});
  else if(s===4&&(CLAIMST.includes(old)||old===8))rumorLog({tag:"split",target:k,secret:hid});
};
// Conduct worth ten heat or more, with two bars showing after it, has the patrol asking round.
HOOK.onCrime=n=>{if(n>=10&&crimeOk()&&lightBars()>=2)rumorLog({tag:"heat"})};
// The weekend's result, told once when it is booked. It also settles a demand to beat someone they finished behind you.
function rumRace(){
  const x=S.res[S.leg];if(!x||!x.done||CQR().race===S.leg)return;
  CQ().race=S.leg;
  rumorLog({tag:x.band==="win"?"win":x.band==="pod"?"podium":x.band==="dnf"?"dnf":"loss",feed:1});
  for(const u of arr(S.ult))if(u.kind==="demand"&&!u.done&&u.tpl==="beat"&&arr(x.ahead).includes(u.o))flagSet(u.id);
}

// ---------- the vocabulary ----------
// rumor: a tag, or {tag, x, secret, witness, about, w, feed}; it is about the line's owner unless about names someone
// (or nobody, with about:null). hush: the facts about the owner stop travelling (true: all of them; a tag: those).
// spread: a secret about or known to the owner gets out (true: the heaviest; a tag: that one), with a blind item.
FX.rumor=(v,k)=>{const o=typeof v==="string"?{tag:v}:v||{};
  rumorLog({tag:o.tag,target:o.about!==undefined?o.about:P[k]?k:null,x:o.x,secret:o.secret?1:0,witness:o.witness,w:o.w,feed:o.feed?1:0})};
FX.hush=(v,k)=>{if(v===true&&!P[k])return;for(const f of arr(S.rumors))if(!f.dead&&(!P[k]||f.target===k)&&(v===true||f.tag===v))f.dead=1};
FX.spread=(v,k)=>{rumorSpread(P[k]?k:null,v===true?null:v)};
// heard: the owner has heard a fact with one of these tags. rumor: such a fact is alive at all (a tag, or {tag, target,
// leaked}: leaked true for one that is out, false for one still secret).
WHEN.heard=(v,k)=>!!P[k]&&arr(S.rumors).some(f=>!f.dead&&arr(v).includes(f.tag)&&f.knownBy.includes(k));
WHEN.rumor=v=>{const o=typeof v==="string"?{tag:v}:v||{};
  return arr(S.rumors).some(f=>!f.dead&&(o.tag==null||inr(f.tag,o.tag))&&(o.target==null||f.target===o.target)&&(o.leaked==null||(!f.secret||!!f.leaked)===o.leaked))};
// ---------- consequences ----------
// Joined into tour.js at //@conseq (docs/tour/STORY_REHAUL_V2.md 3.1, 4.1, 5.3). What the world does back: the power lane
// you commit to (S.faction), people who stop speaking to you (lockouts) and the ways back, places closed to you (S.bans),
// timed demands (rows of S.ult with kind:"demand", beside love.js's written ultimatums), people's own clocks, schedule
// overrides that bring someone to you, and collisions when you walk into a live tension. All of it is deterministic: no
// dice of its own, and ties break by score, then id.
//
// Nothing here can stop the story: a fixed beat, an engine seam, a beat's own go effect, an arrival, a call and a beat
// played by id never look at a lockout or a ban. A ban only refuses the player's own walk to a place, and yields to a
// beat waiting there, a promise due there today, or a demand from whoever closed the door.
//
// It plugs in by assignment: HOOK.lockOf, HOOK.banAt, HOOK.amends, HOOK.onGrudge, HOOK.resist (whether a push is refused),
// wraps of HOOK.where and HOOK.heartOk, wrappers round go, placeActs and talkMenu, the effects and conditions at the foot
// of the file, and one slot hook (conseqTick).

// ---------- factions ----------
// Three lanes, each a head and its key people (people not loaded are passed over). rules.conseq.factions replaces the
// table, or false turns factions off.
const FAC0={vos:{head:"vos",key:["vale","nadege"]},boyd:{head:"boyd",key:["hap","teo"]},indie:{head:"rory",key:["jali","yanet","chela"]}};
const FAC=()=>{const f=CR().factions;return f===false?{}:f&&typeof f==="object"?f:FAC0};
// Committing is only possible from no lane at all: the other heads lose trust 10, their key people 6, your own gain 4.
function factionSet(t,o={}){
  const F=FAC();if(!F[t]||S.faction)return false;
  const sc=o&&o.scale!=null?o.scale:1;
  S.faction=t;
  for(const id in F){const own=id===t,x=F[id];
    if(P[x.head])trust(x.head,Math.round((own?4:-10)*sc));
    for(const k of arr(x.key))if(P[k])trust(k,Math.round((own?4:-6)*sc))}
  if(o&&o.secret)rumorLog({tag:"faction",target:P[F[t].head]?F[t].head:null,secret:1,witness:P.rory?"rory":false});
  else rumorLog({tag:"faction",target:P[F[t].head]?F[t].head:null,feed:1});
  log("You've picked your lane. The others keep count.");
  return true;
}
// Switching lanes is a betrayal (the betray effect only): the old head is done with you and carries the scar, the old
// key people lose trust 15, and then the lane changes.
function factionBetray(t){
  const F=FAC(),old=S.faction;if(!F[t]||!old||old===t||!F[old])return false;
  const x=F[old];
  if(P[x.head]){scar(x.head,15,10);lockSet(x.head,{ban:1,why:"betray",cost:{b:0,t:0},force:1,quiet:1})}
  for(const k of arr(x.key))if(P[k])trust(k,-15);
  S.faction=t;
  rumorLog({tag:"betray",target:P[x.head]?x.head:null,feed:1});
  log("You changed sides. Nobody on the old one forgets it.");
  return true;
}

// ---------- lockouts ----------
// A person who is not speaking to you: until a day (lockUntil), or for good (banned) until you make amends. The record
// holds why, the way back (amend), how many times it has happened (lockN, which lengthens the next one) and the day it
// began. lockOf reads without writing.
const lockOf=k=>{
  const p=S&&S.pp[k];if(!p)return null;
  if(p.banned)return {until:null,banned:1,why:p.lockWhy||"",amend:p.amend||null};
  if(p.lockUntil!=null&&S.dn<p.lockUntil)return {until:p.lockUntil,banned:0,why:p.lockWhy||"",amend:p.amend||null};
  return null;
};
HOOK.lockOf=lockOf;
// The chats written for coming back from "done with you" (st -1) that have been had with k.
const cqSorry=k=>{const cs=(S.pp[k]&&S.pp[k].cs)||[];return arr(linesOf(k).chats).filter(c=>c.st===-1&&cs.includes(c.id)).length};
// Locks someone you have met: days (2 unless given) plus one for each earlier lockout, five at most; ban for good. Their
// mood goes cold, it costs bond and trust (4 each unless given), and the town hears. A ban's way back is paying
// rules.conseq.banPay (and, for a racer, beating them on the water) unless amend says otherwise ("none": no way back by
// a menu). Someone with a claim on you who bans you is on a break.
function lockSet(k,o={}){
  if(!P[k])return false;const p=pp(k);
  if(!p.met&&!o.force)return false;
  const days=o.days!=null?o.days:2,cost=o.cost||{b:4,t:4},n=p.lockN||0;
  // The day this spell of not speaking began (lk0), kept through any lockout added on top of it, for love's contact clock.
  if(!lockOf(k))p.lk0=S.dn;
  if(o.ban){p.banned=1;p.lockUntil=null}
  else if(!p.banned)p.lockUntil=Math.max(p.lockUntil||0,S.dn+Math.min(5,days+n));
  p.lockN=n+1;p.lockDn=S.dn;p.lockCs=cqSorry(k);
  p.lockWhy=o.why||(o.ban?"ban":"walkout");
  if(o.amend!==undefined||o.ban||!p.banned)
    p.amend=o.amend==="none"?"none":o.amend||(o.ban?Object.assign({pay:CR().banPay},P[k].ri!=null||P[k].guest?{race:1}:{}):null);
  p.mood="cold";p.coldDn=S.dn;
  if(cost.b)bond(k,-cost.b);if(cost.t)trust(k,-cost.t);
  if(o.ban&&claimK(k))setSt(k,8);
  rumorLog({tag:o.ban?"ban":"walkout",target:k,actor:k});
  if(!o.quiet)log(P[k].n+(o.ban?" is done with you.":" isn't speaking to you."));
  return true;
}
// Love's contact clock (love.js contactDay) does not run while someone with a claim is not speaking to you, and the days
// they were not do not count against you afterwards. The day of last contact (cx) is never rewritten, since jealousy,
// spark and a "call me" promise read it as the day you really were in touch: instead, when a lockout ends, the days it
// held after that contact are kept beside it (cxLk, [the cx they belong to, days]), and HOOK.cxOff gives them back for as
// long as cx has not moved on.
function cqLockEnd(p){
  const d0=p.lk0!=null?p.lk0:p.lockDn;
  if(d0!=null&&p.cx!=null&&p.cx!==-1){const days=Math.max(0,S.dn-Math.max(d0,p.cx)),o=p.cxLk&&p.cxLk[0]===p.cx?p.cxLk[1]:0;if(days)p.cxLk=[p.cx,o+days]}
  p.lk0=null;
}
HOOK.cxOff=k=>{const p=S&&S.pp[k];return p&&Array.isArray(p.cxLk)&&p.cxLk[0]===p.cx?p.cxLk[1]:0};
// Ends a lockout: trust +4, the cold thaws to down, and any doors they closed open again.
function lockLift(k){
  const p=S.pp[k];if(!p||(!p.banned&&p.lockUntil==null))return false;
  p.banned=0;p.lockUntil=null;p.lockWhy="";p.amend=null;cqLockEnd(p);
  if(P[k]){trust(k,4);p.mood="down"}
  const B=cqBans();for(const key in B)if(B[key].by===k)delete B[key];
  return true;
}
// Every slot: a lock whose days are served ends (cold thaws to down), a locked person stays cold, a "done with you" chat
// had while locked is the apology, and a closed door whose days are up opens.
function lockTick(){
  for(const k of Object.keys(S.pp).sort()){const p=S.pp[k];
    if(p.lockUntil!=null&&!p.banned&&S.dn>=p.lockUntil){p.lockUntil=null;p.lockWhy="";p.amend=null;cqLockEnd(p);if(p.mood==="cold")p.mood="down"}
    if(!(p.banned||p.lockUntil!=null)||!P[k])continue;
    p.mood="cold";
    if(cqSorry(k)>(p.lockCs||0)){lockLift(k);rumorLog({tag:"amend",target:k})}
  }
  const B=cqBans();for(const key in B)if(B[key].until!=null&&S.dn>=B[key].until)delete B[key];
}
const cqCard=(t,k,cap,remote,mood)=>cut(t,[Object.assign({bg:S.at,who:k&&P[k]?[[k,mood||pp(k).mood]]:[],cap},remote?{kind:"phone"}:{})],[["Go on",0]],{src:"cq:"+(k||t),k:k&&P[k]?k:null});
// The ways back from a lockout, as dialog choices ([label, what it does, disabled]); remote is true on the phone, where
// a race cannot be offered. A timed lock with no amend of its own can be owned out loud from the next day (followers
// down 3%, your mood down 5, and the Feed sees it). Nothing here uses the slot but the race.
HOOK.amends=(k,remote)=>{
  const lk=lockOf(k),q=P[k];if(!lk||!q||lk.amend==="none")return [];
  const am=lk.amend||{},p=pp(k),n=q.n,out=[];
  const lift=(tag,cap)=>{lockLift(k);rumorLog({tag,target:k,feed:tag==="apology"?1:0});cqCard(n,k,cap,remote,"down")};
  if(am.pay)out.push(["Pay "+n+" "+$$(am.pay),()=>{S.cash-=am.pay;lift("amend",n+" counts it and nods. You're square.")},S.cash<am.pay]);
  if(am.race&&!remote)out.push(["Settle it on the water",()=>runGrudgeRace(k),!!S.impound||S.en<12||wState().grDay===S.dn]);
  if(am.ditch&&P[am.ditch])out.push(["Cut "+P[am.ditch].n+" loose",()=>{lockSet(am.ditch,{days:3,why:"ditched"});lift("amend",n+" hears it's done. That buys you a word.")}]);
  if(!lk.banned&&!am.pay&&!am.race&&!am.ditch&&S.dn>(p.lockDn!=null?p.lockDn:S.dn))
    out.push(["Own it out loud",()=>{FX.fol(-Math.round(S.fol*.03));S.mood=cl(S.mood-5);lift("apology","You say it where everyone can read it. "+n+" lets it stand.")}]);
  return out;
};
// A grudge race won over someone whose way back is the water ends their lockout, and settles a demand to beat them.
HOOK.onGrudge=(k,won)=>{
  if(!won||!P[k])return;
  const lk=lockOf(k);if(lk&&lk.amend&&lk.amend!=="none"&&lk.amend.race){lockLift(k);rumorLog({tag:"amend",target:k})}
  for(const u of arr(S.ult))if(u.kind==="demand"&&!u.done&&u.tpl==="beat"&&u.o===k)flagSet(u.id);
};

// ---------- resistance ----------
// A push is something you ask of a person: a joke, a flirt, a date, a text, a treat, banter (a round on the 3D dock: a
// word, a wave, something done together), a favour (a hangout: laps, setup help, a coffee), or a deep move (a kiss, a
// night, saying what the two of you are). HOOK.resist(k, kind, mode) says whether it is refused. The first rule that
// holds refuses it:
//   1. they are done with you (trust under 20);
//   2. their mood is cold (a deep move is only stopped by a cold you earned);
//   3. you are under their gate (people.json gate): a flirt, a date, a treat, a favour, a deep move;
//   4. the tone is one they hate: a joke is funny, a flirt is bold;
//   5. conduct they will not stand, from their dealbreaker list (losing_face: your last finish was at the back or a DNF;
//      lying: you have lied to them and their trust is under 50; snitching: the informant flag; begging: the second push
//      of a kind in a day). Without a list, someone whose danger stance is cold will not stand a bad finish;
//   6. the third push of the same kind in a day. The second goes ahead and lands nothing. A deep move is never counted.
// Banter and a favour are never counted either (the dock and the hangouts keep their own once-a-day limits): instead,
// after a shut-down today they are refused straight after rule 1, at no further cost, so a refusal is never bought back
// with a friendly round the same day.
// Listening is never a push: it lands once a day and thaws a cold mood to down.
//
// mode 1 only looks (the reason, or null) and writes nothing. mode 2 applies the shut-down and returns its caption, for
// a text or the 3D dock, where no panel plays and no slot is spent. Otherwise it applies it, plays one panel, spends the
// slot and returns true. Any mode returns null when the push lands and "" when it goes ahead and lands nothing.
const RX_TONE={joke:"funny",flirt:"bold"},RX_GATED=["flirt","date","treat","favour","deep"],RX_ROM=["flirt","date","deep"],RX_SOFT=["banter","favour"];
const RX_STEP=["up","flat","down","cold"];
// What the log says of a shut-down, so the reason can be read ({n} is the person).
const RX_LOG={low:"{n} is done with you. Words won't fix it.",cold:"{n} is cold on you. Listen, or call.",gate:"{n} won't give you the time. Not yet.",
  tone:"Wrong note. {n} hates that tone.",losing_face:"{n} has no time for a bad finish.",lying:"{n} doesn't believe a word. You lied.",
  snitching:"{n} knows who talked.",begging:"{n} can't stand begging.",again:"You pushed {n} too far today.",locked:"{n} isn't speaking to you.",
  shut:"{n} already told you no today."};
// A cold mood you earned: one a lockout or a shut-down put there today or yesterday, not the day's own weather.
const coldEarned=k=>{const p=S.pp[k];return !!p&&p.mood==="cold"&&p.coldDn!=null&&S.dn-p.coldDn<=1};
const rxAdd=(k,kind)=>{const p=pp(k);if(!p.rx||p.rx.dn!==S.dn)p.rx={dn:S.dn,n:{}};return p.rx.n[kind]=(p.rx.n[kind]||0)+1};
// The conduct of yours that k will not stand right now, or "". n is which push of its kind today this would be.
function conductBad(k,n){
  const q=P[k],p=pp(k),db=q.dealbreaker?arr(q.dealbreaker):q.dz==="cold"?["losing_face"]:[];
  if(db.includes("losing_face")&&["back","dnf"].includes(tab().lastBand))return "losing_face";
  if(db.includes("lying")&&p.lied>0&&p.t<50)return "lying";
  if(db.includes("snitching")&&flagOn("tr_informant"))return "snitching";
  if(db.includes("begging")&&n>=2)return "begging";
  return "";
}
// Why a push would be refused now, or "": the six rules in order. It only reads.
function resistWhy(k,kind,n){
  const q=P[k];if(!q)return "";
  const p=pp(k),deep=kind==="deep",soft=RX_SOFT.includes(kind),tone=RX_TONE[kind];
  if(stage(k)<0)return "low";
  if(soft&&p.shut===S.dn)return "shut";
  if(p.mood==="cold"&&(!deep||coldEarned(k)))return "cold";
  if(RX_GATED.includes(kind)&&!gatePass(k))return "gate";
  if(tone&&(arr(q.tones&&q.tones.hate).includes(tone)||arr(q.dealbreaker).includes(tone)))return "tone";
  return conductBad(k,deep||soft?0:n)||(!deep&&!soft&&n>=3?"again":"");
}
// What a refusal shows: the gate's own line as theirs, else how they are when cold (people.json cold), as a caption.
function shutPanel(k,why){
  const q=P[k],g=q.gate;
  if(why==="gate"&&g&&g.refusal)return {say:[[k,g.refusal]],text:HOOK.tok(g.refusal,k)};
  const cap=q.cold||q.n+" looks straight through you.";
  return {cap,text:HOOK.tok(cap,k)};
}
// The shut-down itself. Nothing the push would have done happens and nothing is charged. It costs bond 2 and trust 1
// (and spark 3 for a flirt, a date or a deep move) and their mood drops a step; reaching cold this way is a cold you
// earned. A second shut-down inside two days is a lockout of two days instead. A cold mood you did not earn costs bond 1
// and is held against nothing: it never counts toward a lockout. Being told no again the same day (banter or a favour
// after a shut-down) costs nothing more.
function shutDown(k,kind,why){
  const p=pp(k);
  log(RX_LOG[why].replace("{n}",P[k].n));
  if(why==="locked"||why==="shut")return;
  if(why==="cold"&&!coldEarned(k)){bond(k,-1);return}
  if(RX_ROM.includes(kind))spAdd(k,-3);
  if(p.shut!=null&&S.dn-p.shut<2){p.shut=S.dn;lockSet(k,{days:2,why:"shutdown"});return}
  p.shut=S.dn;bond(k,-2);trust(k,-1);
  p.mood=RX_STEP[Math.min(3,Math.max(0,RX_STEP.indexOf(p.mood))+1)];if(p.mood==="cold")p.coldDn=S.dn;
}
HOOK.resist=(k,kind,mode)=>{
  if(!S||!P[k])return null;
  if(kind==="listen"){
    if(mode===1)return null;
    const p=pp(k);if(p.mood==="cold"&&!lockOf(k))p.mood="down";
    return rxAdd(k,"listen")>1?"":null;
  }
  const deep=kind==="deep",uncounted=deep||RX_SOFT.includes(kind),n=uncounted?0:rxN(k,kind)+1,why=lockOf(k)?"locked":resistWhy(k,kind,n);
  if(mode===1)return why||null;
  // A push made is a meeting, whatever comes of it.
  meet(k);
  if(!uncounted)rxAdd(k,kind);
  if(!why)return n===2?"":null;
  const pn=shutPanel(k,why);
  shutDown(k,kind,why);
  if(mode===2)return pn.text;
  const o={bg:S.at,who:[[k,pp(k).mood]]};if(pn.say)o.say=pn.say;else o.cap=pn.cap;
  // Pressing someone who already is not speaking to you, or who already told you no today, costs nothing more, not even
  // the slot.
  cut(P[k].n,[o],[["Go on",why==="locked"||why==="shut"?0:()=>afterScene(1)]],{src:"shut:"+k,k});
  return true;
};
// A ♥ choice never shows for someone who is not speaking to you. A deep move (a kiss, a night, saying what you are, a ♥
// choice inside a scene) is hidden while it would be refused; the two front doors, flirting and asking someone out, stay
// on the menu, so the push can be made and shut down.
{const heart1=HOOK.heartOk;HOOK.heartOk=(k,c)=>{
  if(!P[k]||lockOf(k))return false;
  const g=c&&c.gate;
  if(g!=="flirt"&&g!=="ask"&&resistWhy(k,"deep",0))return false;
  return heart1(k,c)}}
// The menu of someone who is not speaking to you: in person, the "done with you" chats (folk.js chatsFor: only while the
// lock is one an apology can end); a demand of theirs that can still be met; the ways back; and Leave.
function lockedMenu(k,remote){
  const m=remote?[]:chatsFor(k).map(c=>[HOOK.tok(c.ask,k),()=>runChat(k,c)]);
  return [...m,...demandActs(k,!!remote),...HOOK.amends(k,!!remote),["Leave",0]];
}
// The phone to someone who is not speaking to you: a text is left on read and a call rings out. Only the ways back that
// work at a distance are offered. It uses no slot and is no contact.
function lockedPhone(k,how){
  const q=P[k];if(!q)return;
  const ch=lockedMenu(k,true);ch[ch.length-1]=["Put the phone away",0];
  log(RX_LOG.locked.replace("{n}",q.n));
  cut((how==="call"?"Call · ":"Text · ")+q.n,[{kind:"phone",who:[[k,"cold"]],cap:how==="call"?"It rings out.":"Left on read."}],ch,{src:"lock:"+how+":"+k,k});
}

// ---------- venue bans ----------
// S.bans["<town>:<place>"] = {by, until, why}: three days unless given, two a town at most. Never where you stay, the
// pits, the venue, a lodging, a home or Bay 7, and nowhere at all in the epilogue. banAt reads without writing.
const banKey=at=>S.c+":"+at;
// The table itself, made if a save from before the spine reached here without it.
const cqBans=()=>S.bans||(S.bans={});
const banAt=at=>{const b=S&&S.bans&&S.bans[banKey(at)],g=b&&leg();return b&&(b.until==null||S.dn<b.until)&&!(g&&g.kind==="epi")?b:null};
HOOK.banAt=banAt;
const banOk=at=>{const pl=L[at];if(!pl)return false;const rs=arr(pl.roles);
  return !(rs.includes("stay")||rs.includes("pits")||pl.lodge||pl.venue||pl.kind==="home"||at==="bay7"||at===HOOK.resolve("@shop"))};
// The place that is a person's to close: people.json venue, else where a schedule row of 16 hours or more, with no rule
// but its leg, puts them (a home, a yard).
function venueOf(k){
  const q=P[k];if(!q)return null;
  if(q.venue){const at=HOOK.resolve(q.venue);return at&&L[at]?at:null}
  for(const row of arr(q.sched)){const ru=row[3]||{};
    if(row[2]-row[1]>=16&&Object.keys(ru).every(x=>x==="leg"||x==="wear")&&(ru.leg==null||legIn(ru.leg))){const at=HOOK.resolve(row[0]);if(at&&L[at])return at}}
  return null;
}
// Whether a place can be closed to you now: one that may be closed at all, and no more than two closed in a town.
function banCan(at){
  at=HOOK.resolve(at)||at;if(!banOk(at))return false;
  const pre=S.c+":",B=cqBans();
  return !!B[banKey(at)]||Object.keys(B).filter(x=>x.startsWith(pre)&&banAt(x.slice(pre.length))).length<2;
}
// Closes a place to you. If you are standing there, you are walked to where you stay.
function banSet(at,o={}){
  at=HOOK.resolve(at)||at;if(!banCan(at))return false;
  const key=banKey(at),B=cqBans();
  B[key]={by:o.by||"",until:S.dn+(o.days!=null?o.days:3),why:o.why||""};
  rumorLog({tag:"ban",target:o.by&&P[o.by]?o.by:null,actor:o.by&&P[o.by]?o.by:"you"});
  if(S.at===at){const home=placeOf("stay");if(home&&home!==at){S.at=home;log("You're walked out of "+L[at].n+".")}}
  return true;
}
// A closed door yields to the story: a beat waiting there, a promise due there today, a demand from whoever closed it.
const cqDemands=()=>arr(S.ult).filter(u=>u.kind==="demand"&&!u.done);
const placeActsCq0=placeActs;
function banYield(at,b){
  return beatPick(Object.values(BEAT).filter(x=>!x.fixed&&!x.ev&&!x.in&&x.at&&(x.at===at||HOOK.resolve(x.at)===at))).length>0
    ||S.prom.some(p=>!p.kept&&p.at&&(p.at===at||HOOK.resolve(p.at)===at)&&Math.floor(p.due/SL().length)===S.dn)
    ||(!!b.by&&cqDemands().some(u=>u.k===b.by));
}
// Whether a place is closed to you now (a ban the story does not override), for the code that would put you there
// without walking (a plan from a live line, a date).
HOOK.closed=at=>{at=HOOK.resolve(at)||at;const b=L[at]?banAt(at):null;return !!b&&!banYield(at,b)};
// At a closed place only the story beats waiting there are offered.
placeActs=function(at){const out=placeActsCq0(at);return banAt(at)?out.filter(a=>a.id):out};
// Walking to a closed place: you stay where you are, with one panel a place a slot saying whose word it is. No slot is
// used. A move that lands may walk you into something (rollCollision).
const goCq0=go;
go=function(x){
  const to=HOOK.resolve(x)||x,b=L[to]&&to!==S.at?banAt(to):null;
  if(b&&!banYield(to,b)){
    const c=CQ();if(c.bp[to]===now())return;c.bp[to]=now();
    const late=["e","n"].includes(slotId(S.sl));
    cut(L[to].n,[{bg:to,who:[],cap:(late?"Not tonight. ":"Not today. ")+(b.by&&P[b.by]?P[b.by].n+"'s word.":"House rules.")}],[["Go on",0]],{src:"ban:"+to});
    return;
  }
  const was=S.at;goCq0(x);
  if(S.at!==was&&!open())rollCollision(was);
};

// ---------- demands ----------
// A demand is a row of S.ult with kind:"demand": {k, id, due, dueSl, done, shown, tpl, o, n, stake, label, leg}. It is due
// when its slot has passed (love.js ultDue), not at the next dawn. tpl says what meets it: pay (the flag named by its id,
// set by paying; Boyd's is also met by paying his debt down by that much at the bank), drop (o is no longer your
// partner) or beat (a grudge win over o, or o behind you in the weekend's result). One open a person, three open in
// all, two a person a leg; the written ultimatums' own cap of two never counts these.
const DOWL=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const cqWhen=abs=>{const n=SL().length;return DOWL[dow(Math.floor(abs/n))]+" "+slotName(abs%n).toLowerCase()};
const cqDueAbs=u=>u.due*SL().length+u.dueSl;
// What a demand asks, without its day ("Pay Boyd $2,000"); the engine's own label is this, then " by " and the day.
const demandStem=u=>u.tpl==="pay"?"Pay "+(P[u.k]?P[u.k].n:"")+" "+$$(u.n):u.tpl==="drop"?"End it with "+(P[u.o]?P[u.o].n:""):"Beat "+(P[u.o]?P[u.o].n:"")+" on the water";
// A pack's own label (own) is left as written. A row from before own was kept is the engine's when it reads like one.
const demandOwn=u=>u.own!=null?!!u.own:!String(u.label||"").startsWith(demandStem(u)+" by ");
// A demand's day has moved (a gap, time served, or a late first hearing): the engine's label names the new day.
function demandRelabel(u){if(!demandOwn(u))u.label=demandStem(u)+" by "+cqWhen(cqDueAbs(u))}
function demandAdd(k,d={}){
  if(!S||!P[k])return null;const g=leg();if(g&&g.kind==="epi")return null;
  const tpl=d.tpl,o=d.o&&P[d.o]?d.o:null,n=tpl==="pay"?Math.max(0,Math.round(d.n||0)):0,live=cqDemands();
  if(!["pay","drop","beat"].includes(tpl)||(tpl==="pay"&&!n)||(tpl!=="pay"&&!o))return null;
  // Only a lover demands that you drop someone, and only someone who is your partner can be dropped.
  if(tpl==="drop"&&(!romOk(k)||!partnerK(o)))return null;
  if(live.some(u=>u.k===k)||live.length>=3||S.ult.filter(u=>u.kind==="demand"&&u.k===k&&u.leg===S.leg).length>=2)return null;
  const n4=SL().length,sl=Math.max(1,d.slots!=null?d.slots:6),abs=now()+sl;
  // Beating someone needs water to do it on: an Evening or a Night before the demand falls due.
  if(tpl==="beat"){let ok=false;for(let a=now();a<=abs;a++)if(["e","n"].includes(slotId(a%n4)))ok=true;if(!ok)return null}
  // sl is the window it gives and at0 the slot it was made, so one heard late still gets its whole window.
  const u={k,id:d.id||"cq_"+tpl+"_"+k+"_"+(++CQ().seq),due:Math.floor(abs/n4),dueSl:abs%n4,done:0,shown:d.shown?1:0,kind:"demand",tpl,o,n,
    stake:["lock","ban","heat","rumor","break"].includes(d.stake)?d.stake:partnerK(k)?"break":"lock",
    label:d.label?HOOK.tok(d.label,k):"",own:d.label?1:0,sl,at0:now(),leg:S.leg};
  if(!u.own)demandRelabel(u);
  if(tpl==="pay"&&k==="boyd")u.d0=S.debt.boyd;
  S.ult.push(u);pp(k).ult=u.id;
  if(!u.shown)pq("ult:"+k);
  return u;
}
const demandMet=u=>u.tpl==="drop"?!partnerK(u.o):flagOn(u.id)||(u.tpl==="pay"&&u.d0!=null&&S.debt.boyd<=u.d0-u.n);
const DEMAND_SAY={pay:"Don't make me come looking.",drop:"Them, or me. Pick.",beat:"Or stop talking to me about racing."};
// What EV.ult (love.js) plays for a demand: the demand itself the first time (its label, and a line from whoever made
// it), then how it ended.
function demandPlay(u){
  const k=u.k,q=P[k];if(!q)return;
  if(!u.shown){u.shown=1;
    // A demand nobody heard when it was made (it came during "Skip to …", or waited behind a chain of scenes) starts its
    // clock when it is first said: the whole window it was given, counted from now. A row from before at0 was kept
    // counts its window back from its day.
    const late=now()-(u.at0!=null?u.at0:cqDueAbs(u)-(u.sl||6));
    if(late>0){const n4=SL().length;let abs=cqDueAbs(u)+late;
      if(u.tpl==="beat"){let ok=false;for(let a=now();a<=abs;a++)if(["e","n"].includes(slotId(a%n4)))ok=true;while(!ok&&!["e","n"].includes(slotId(abs%n4)))abs++}
      u.due=Math.floor(abs/n4);u.dueSl=abs%n4;u.at0=now();u.ovd=0;demandRelabel(u)}
    cut(q.n,[Object.assign({bg:S.at,who:[[k,"cold"]],cap:u.label+".",say:[[k,DEMAND_SAY[u.tpl]]]},HOOK.where(k)===S.at?{}:{kind:"phone"})],[["Go on",0]],{src:"ult:"+u.id,k});return}
  demandEnd(u,demandMet(u));
}
// Met: bond and trust +6. Missed, by its stake: lock (three days and a scar), ban (and their place closed), heat (a tip to
// the patrol), rumor (a blind item), break (a partner steps back). The miss is kept by leg, for the live lines.
function demandEnd(u,met){
  const k=u.k,q=P[k];u.done=1;u.met=met?1:0;if(!q)return;
  const far=HOOK.where(k)!==S.at;let cap="You did what you said.";
  if(met){bond(k,6);trust(k,6)}
  else{
    CQ().miss[k]=S.leg;cap="The day came. You didn't.";
    if(u.stake==="lock"){lockSet(k,{days:3,why:"demand",cost:{b:0,t:0},quiet:1});scar(k,8,5);cap+=" "+q.n+" is done talking."}
    else if(u.stake==="ban"){lockSet(k,{ban:1,why:"demand",cost:{b:0,t:0},quiet:1});const v=venueOf(k);if(v)banSet(v,{by:k,why:"demand"});cap+=" The door is shut."}
    else if(u.stake==="heat"){if(tipHeat(15))cap+=" Somebody made a call to the patrol."}
    else if(u.stake==="rumor"){rumorLog({tag:"blind",actor:k,feed:1});pressAdd(RUM_BLIND.any,"blind");cap+=" Now the Feed has a blind item."}
    else if(partnerK(k)){setSt(k,8);cap+=" "+q.n+" needs time away from you."}
    else{lockSet(k,{days:3,why:"demand",cost:{b:0,t:0},quiet:1});cap+=" "+q.n+" is done talking."}
  }
  cqCard(q.n,k,cap,far,met?"flat":"cold");
  if(S.ult.some(y=>y.k===k&&!y.done&&ultDue(y)))pq("ult:"+k);
}
// What a person's menu offers toward an open demand: paying the one who asked, or ending it with the one named.
function demandActs(k,remote){
  const out=[];if(!S||!P[k])return out;
  for(const u of cqDemands()){
    if(u.tpl==="pay"&&u.k===k)out.push(["Pay "+P[k].n+" "+$$(u.n),()=>{
      S.cash-=u.n;if(k==="boyd"){if(S.debt.boyd>0)FX.debt({boyd:-Math.min(u.n,S.debt.boyd)})}else if(S.debt[k]>0)FX.debt({[k]:-Math.min(u.n,S.debt[k])});
      flagSet(u.id);demandEnd(u,true)},S.cash<u.n]);
    if(u.tpl==="drop"&&u.o===k&&partnerK(k))out.push(["End it with "+P[k].n,()=>{
      setSt(k,4);bond(k,-6);log("You end it with "+P[k].n+".");cqCard(P[k].n,k,"You say it plainly. It's over.",!!remote,"down");demandEnd(u,true)}]);
  }
  return out;
}
const talkMenuCq0=talkMenu;
talkMenu=function(k){
  if(lockOf(k))return lockedMenu(k,false);
  const m=talkMenuCq0(k),ex=demandActs(k,false);
  if(ex.length){let at=m.findIndex(x=>x&&x[0]==="Leave");if(at<0)at=m.length;m.splice(at,0,...ex)}
  return m;
};
// Every slot: a demand nobody can meet any more is void, with no penalty (the issuer's pack is gone, the season is in
// its epilogue, the one to drop is not loaded, or a race against someone who has left town); one that is met or due
// comes to you.
function ultTick(epi){
  for(const u of cqDemands()){
    if(epi||!P[u.k]||(u.tpl!=="pay"&&!P[u.o])||(u.tpl==="beat"&&!(HOOK.inTown(u.k)&&HOOK.inTown(u.o)))){u.done=1;u.void=1;continue}
    if(demandMet(u)||ultDue(u))pq("ult:"+u.k);
  }
}
// Days that pass off the calendar (a gap between legs, time served) do not count against a demand, and its label names
// the day it now falls due.
GAP_HOOKS.push(days=>{
  const n4=SL().length;
  for(const u of cqDemands()){u.due+=days;if(u.at0!=null)u.at0+=days*n4;demandRelabel(u)}
  if(days>0)CQ().gj=1;
});
// "Skip to …" stops for a demand made on the way that nobody has heard yet, so it is heard in time to meet it. Its scene
// is queued again in case it was lost, so the stop always ends in it being said.
HOOK.skipStop=()=>{const u=cqDemands().find(x=>!x.shown&&P[x.k]);if(!u)return "";pq("ult:"+u.k);return P[u.k].n+" wants a word."};
// A tip to the patrol: heat, but never past one under the fourth bar, and no conduct tag, so never a raid or a warrant.
// tipRoom is how much heat a tip could still add.
const tipRoom=()=>{const bars=arr(((T.rules||{}).heat||{}).bars||[20,40,60,80,95]);return crimeOk()?Math.max(0,(bars[3]!=null?bars[3]:80)-1-heatNow()):0};
function tipHeat(n){
  const d=Math.min(n,tipRoom());
  if(d<=0)return 0;heatAdd(d);return d;
}

// ---------- schedule overrides ----------
// CQ().ov[k] = {at, abs}: k is at that place for that one slot, whatever their schedule says. Refused when the slot has a
// fixed item, for someone who owns a beat that is waiting somewhere, for the slot right after another override, and at a
// bar at Night for someone shielded from nightlife. The wrap of HOOK.where reads it.
let OVLOCK=0;
const cqOwnsBeat=k=>{if(OVLOCK)return false;OVLOCK=1;
  try{return Object.values(BEAT).some(b=>b.k===k&&!b.fixed&&!b.ev&&!b.in&&b.at&&!seenB(b)&&timeOk(b)&&whenOk(b.k,noChance(b.when)))}finally{OVLOCK=0}};
const cqBar=at=>!!L[at]&&(arr(L[at].roles).some(x=>x==="bar"||x==="party")||/bar|party|club/.test(L[at].kind||""));
function ovSet(k,at,abs){
  at=HOOK.resolve(at)||at;if(abs==null)abs=now();
  const g=leg();if(!S||!g||!P[k]||!L[at]||!HOOK.inTown(k)||abs<now())return false;
  const n4=SL().length,s=slotId(abs%n4),wd=Math.floor(abs/n4)-legStart(g)+1,c=CQ(),was=c.ov[k];
  if(fixedBeat(g.id,wd,s,true)||seamAt(g,wd,s))return false;
  if(cqOwnsBeat(k)||(was&&was.abs===abs-1))return false;
  if(s==="n"&&shieldK(k,"nightlife")&&cqBar(at))return false;
  c.ov[k]={at,abs};return true;
}
{const where1=HOOK.where;HOOK.where=k=>{
  const o=S&&S.cq&&S.cq.ov&&S.cq.ov[k];
  if(o&&!OVLOCK&&o.abs===now()&&L[o.at]&&P[k]&&HOOK.inTown(k)&&!cqOwnsBeat(k))return o.at;
  return where1(k)}}
// Every slot: someone with a claim on you at jealousy 60 is at your door in the Morning (once in three days each), and
// whoever made a demand comes to where you stay once on the day it falls due. Overrides more than a slot old are dropped.
function ovTick(){
  const c=CQ(),home=placeOf("stay"),t=now();
  for(const k in c.ov)if(c.ov[k].abs<t-1)delete c.ov[k];
  for(const at in c.bp)if(c.bp[at]!==t)delete c.bp[at];
  if(!home)return;
  if(slotId(S.sl)==="m")for(const k of claimsK().sort()){const p=S.pp[k];
    if(P[k]&&p.jl>=60&&!lockOf(k)&&(p.ovDn==null||S.dn-p.ovDn>=3)&&ovSet(k,home,t))p.ovDn=S.dn}
  for(const u of cqDemands())if(u.due===S.dn&&!u.ovd&&ovSet(u.k,home,t))u.ovd=1;
}

// ---------- people's own clocks ----------
// How many days since day d the spine has seen. The calendar jumps over a gap between legs and over time served, and
// conseqTick keeps each jump in CQ().off as [the last day it skipped, how many], so those days never count here.
function cqAge(d){
  const c=CQ(),b=Math.max(d==null?c.d0:d,c.d0);let a=S.dn-b;
  for(const [e,n] of arr(c.off))if(e>b)a-=Math.min(n,e-b);
  return Math.max(0,a);
}
// Run once a day, each at most once a person a leg, and never on a day the spine did not see (ages are cqAge: from the
// day it first saw this save, skipping the days the calendar jumped over). drift: someone you are flirting with or
// seeing, in town and untouched for four days while your last result was fourth or worse, cools and is at a rival's side
// tonight. collect: Boyd's money, a week old, becomes a demand (never in a town without crime). poach: someone close and
// neglected on your crew takes another team's calls until you pay to keep them.
function clocksDay(){
  if(!CR().clocks)return;const c=CQ(),g=leg();if(!g)return;
  const fired=(id,k)=>c.clk[id+":"+k]===S.leg,mark=(id,k)=>{c.clk[id+":"+k]=S.leg};
  const n4=SL().length,eve=S.dn*n4+Math.max(0,slotIdx("e")),bad=(tab().last!=null&&tab().last>=4)||tab().lastBand==="dnf";
  if(bad)for(const k of Object.keys(S.pp).sort()){const p=S.pp[k];
    if(!P[k]||!p.met||!romOk(k)||(p.st!==1&&p.st!==2)||!HOOK.inTown(k)||lockOf(k)||fired("drift",k)||cqAge(p.cx)<4)continue;
    const rv=rivalIds().filter(o=>o!==k&&HOOK.inTown(o)&&((S.rv[o]||{}).g||0)>=40).sort((a,b)=>S.rv[b].g-S.rv[a].g||(a<b?-1:1))[0];
    if(!rv)continue;
    mark("drift",k);spAdd(k,-8);p.mood="down";
    const at=schedOf(rv,slotHour(Math.max(0,slotIdx("e"))));if(at&&eve>=now())ovSet(k,at,eve);
    rumorLog({tag:"drift",target:k});
  }
  if(crimeOk()&&P.boyd&&S.pp.boyd&&S.pp.boyd.met&&S.debt.boyd>0&&S.debt.since!=null&&cqAge(S.debt.since)>=7&&!fired("collect","boyd")
    &&!cqDemands().some(u=>u.k==="boyd")&&demandAdd("boyd",{tpl:"pay",n:Math.min(S.debt.boyd,2000),slots:8,stake:"heat"}))mark("collect","boyd");
  for(const k of betrayers()){const p=S.pp[k];
    if(!P[k]||!p.met||lockOf(k)||fired("poach",k)||cqAge(p.nb)<LR().neglect.days)continue;
    if(!(arr(g.crew).includes(k)||P[k].trav||p.trav))continue;
    mark("poach",k);lockSet(k,{days:3,amend:{pay:1500},why:"poached"});rumorLog({tag:"defect",target:k});
  }
}

// ---------- collisions ----------
// After a move that landed, with no dialog open and no fixed item waiting: the first live tension you walked into plays,
// at most one a day and each kind once in three days. None uses the slot.
const COLL=[
  // Someone with a claim on you, jealous and elsewhere in town, walks in while you stand with someone you have spark with.
  // What they walk in on is evidence: an open secret about that person, kept from them, is what they confront you with
  // (and, learnt this way, it is not confronted again when word reaches them); with none, it is jealousy with nothing
  // to find.
  ["jealous",()=>{
    const here=HOOK.present(S.at).filter(k=>romOk(k)&&rumMet(k)&&S.pp[k].sp>=30).sort()[0];if(!here)return null;
    const o=claimsK().filter(o=>o!==here&&P[o]&&S.pp[o].jl>=60&&HOOK.inTown(o)&&HOOK.where(o)!==S.at&&!lockOf(o))
      .sort((a,b)=>S.pp[b].jl-S.pp[a].jl||(a<b?-1:1))[0];
    return o?{o,here}:null},
   x=>{const p=pp(x.o),j=p.jlt,i=arr(S.sec).findIndex(s=>!s.done&&s.k===x.here&&rumKept(s).includes(x.o));
     if(i>=0){const f=arr(S.rumors).find(f=>f.id===S.sec[i].fid);if(f){if(!f.cf.includes(x.o))f.cf.push(x.o);rumLearn(f,x.o)}}
     confront(i,x.o);p.jlt=j}],
  // Boyd's money is a week old and nobody has set a date: his man does.
  ["collector",()=>crimeOk()&&P.boyd&&S.pp.boyd&&S.pp.boyd.met&&S.debt.boyd>0&&S.debt.since!=null&&cqAge(S.debt.since)>=7
      &&(S.c==="mia"||HOOK.inTown("boyd"))&&!cqDemands().some(u=>u.k==="boyd")?{}:null,
   ()=>{const n=Math.min(S.debt.boyd,S.cash,1500),due=DOWL[dow(Math.floor((now()+8)/SL().length))];
     cut("Boyd's man",[{bg:S.at,who:[],cap:"A man off Boyd's dock is waiting by your ski. He knows the number to the dollar."}],
       [["Pay now · "+$$(n),()=>{S.cash-=n;FX.debt({boyd:-n});trust("boyd",2)},n<=0],
        ["Give me till "+due,()=>{demandAdd("boyd",{tpl:"pay",n:Math.min(S.debt.boyd,2000),slots:8,stake:"heat",shown:1})}]],{src:"col:collector"})}],
  // Two bars showing, and you walk onto the water or into the pits: the patrol is reading hulls.
  ["sweep",()=>crimeOk()&&lightBars()>=2&&!!L[S.at]&&arr(L[S.at].roles).some(x=>x==="water"||x==="pits")?{}:null,
   (x,from)=>cut("Marine patrol",[{bg:S.at,who:[],cap:"A patrol boat idles off the ramp, lights low. An officer is reading hulls."}],
     [["Hands easy",()=>{if(S.dirty>0)crime(4);else heatAdd(-2)}],["Back out",()=>{if(from&&L[from])S.at=from;crime(2)}]],{src:"col:sweep"})],
  // A rival on the water with a grudge of 60 is standing where you just walked in.
  ["rival",()=>{const k=rivalIds().filter(k=>HOOK.where(k)===S.at&&((S.rv[k]||{}).g||0)>=60&&!lockOf(k)).sort((a,b)=>S.rv[b].g-S.rv[a].g||(a<b?-1:1))[0];return k?{k}:null},
   x=>{const k=x.k;meet(k);
     cut(P[k].n,[{bg:S.at,who:[[k,"cold"]],say:[[k,"You. Water. Now. Unless you'd rather keep walking."]]}],
       [["Take it",()=>runGrudgeRace(k),!!S.impound||S.en<12],["Walk past",()=>{const v=rvOf(k);v.r=cl(v.r-3);rumorLog({tag:"backdown",target:k})}]],{src:"col:rival",k})}],
  // You are known, in a bar, beside someone you are more than friends with: a phone comes up.
  ["paparazzi",()=>{if(S.fol<150000||!cqBar(S.at))return null;
     const k=HOOK.present(S.at).filter(k=>romOk(k)&&rumMet(k)&&S.pp[k].st>=1&&S.pp[k].st!==4).sort((a,b)=>S.pp[b].sp-S.pp[a].sp||(a<b?-1:1))[0];return k?{k}:null},
   x=>{const k=x.k;rumorLog({tag:"seen",target:k,feed:1});if(!S.clip)FX.clip([3,"You and "+P[k].n+", caught in one frame",0,k]);
     cut("Flash",[{bg:S.at,who:[[k,pp(k).mood]],cap:"A phone comes up across the room. Somebody just got the two of you in one frame."}],[["Go on",0]],{src:"col:paparazzi",k})}],
];
function rollCollision(from){
  if(!S||!S.made||S.over||BUSY||open()||!CR().collide)return false;
  const g=leg();if(!g||g.kind==="epi"||fixedNow())return false;
  const c=CQ();if(c.colDn===S.dn)return false;
  for(const [id,when,play] of COLL){
    if(c.col[id]!=null&&S.dn-c.col[id]<3)continue;
    const x=when();if(!x)continue;
    c.col[id]=S.dn;c.colDn=S.dn;play(x,from);return id;
  }
  return false;
}

// ---------- the slot hook ----------
// Runs at the start of every slot, after the weekend is booked (5.3): locks, the weekend's fact, the bus, demands, once a
// day the clocks, then the overrides. It only writes the save and queues events; it never opens a dialog itself. In the
// epilogue only locks run, and open demands are void.
function conseqTick(){
  if(!S||S.over||BUSY)return;
  const g=leg(),c=CQ();
  // Days the calendar jumped over (a gap between legs, time served: the gap hooks set gj, or the leg changed) are kept
  // for cqAge. sd and lg are the day and leg this last ran on.
  if(c.sd!=null&&S.dn-c.sd>1&&(c.gj||c.lg!==S.leg)){const o=c.off||(c.off=[]);o.push([S.dn-1,S.dn-c.sd-1]);while(o.length>12)o.shift()}
  c.sd=S.dn;c.lg=S.leg;c.gj=0;
  lockTick();
  if(g&&g.kind==="epi"){ultTick(true);return}
  rumRace();rumorTick();ultTick(false);
  if(c.dn!==S.dn){c.dn=S.dn;clocksDay()}
  ovTick();
}
slotHook(5.9,"conseq",conseqTick);

// ---------- the vocabulary ----------
// What a person's gate asks for (people.json gate {stat, min, refusal}): wins, clout (followers), cash, heat or bond.
function gatePass(k){
  const g=P[k]&&P[k].gate;if(!g||!g.stat)return true;const p=S.pp[k];
  const v=g.stat==="wins"?tab().wins||0:g.stat==="clout"?S.fol:g.stat==="cash"?S.cash:g.stat==="heat"?heatNow():g.stat==="bond"?(p?p.b:st0(k).b??5):0;
  return v>=(g.min||0);
}
// A place's district (city.json places.<id>.district); until a pack names districts, every place is its own.
const districtOf=at=>(L[at]&&L[at].district)||at;
WHEN.faction=v=>inr(S.faction||"none",v);
WHEN.locked=(v,k)=>!!P[k]&&!!lockOf(k)===v;
WHEN.banned=(v,k)=>!!P[k]&&!!(S.pp[k]&&S.pp[k].banned)===v;
WHEN.gate=(v,k)=>!!P[k]&&gatePass(k)===v;
WHEN.ban=v=>arr(v).some(x=>!!banAt(HOOK.resolve(x)||x));
WHEN.ultopen=(v,k)=>{const l=cqDemands().filter(u=>u.k===k);return v===true?l.length>0:v===false?!l.length:l.some(u=>u.id===v||u.tpl===v)};
WHEN.district=v=>inr(districtOf(S.at),v);
WHEN.clock=(v,k)=>{const c=CQR().clk||{};return arr(v).some(id=>c[id+":"+k]===S.leg)};
// faction commits you to a lane (only from none); betray switches lanes. lock: days, "ban", or {days, ban, why, amend}.
// unlock ends it. ban closes a place (true: the owner's own; a place; or {at, days, why}); unban opens it (true: every
// door the owner closed). ov: [place, slots] puts the owner there that many slots from now (the next slot unless given).
// offend: a dealbreaker of the owner's was crossed (three days; snitching is for good). A demand is ult with an object.
FX.faction=v=>{factionSet(v)};
FX.betray=v=>{factionBetray(v)};
FX.lock=(v,k)=>{if(P[k])lockSet(k,typeof v==="number"?{days:v}:v==="ban"?{ban:1}:v&&typeof v==="object"?v:{})};
FX.unlock=(v,k)=>{if(P[k])lockLift(k)};
FX.ban=(v,k)=>{const o=v&&typeof v==="object"?v:{},at=v===true?venueOf(k):typeof v==="string"?v:o.at;if(at)banSet(at,{by:P[k]?k:"",days:o.days,why:o.why})};
FX.unban=(v,k)=>{const B=cqBans();if(v===true){for(const key in B)if(B[key].by===k)delete B[key]}else delete B[banKey(HOOK.resolve(v)||v)]};
FX.ov=(v,k)=>{if(!P[k])return;const a=arr(v);ovSet(k,a[0],now()+(a[1]==null?1:a[1]))};
FX.offend=(v,k)=>{if(!P[k]||!arr(P[k].dealbreaker).includes(v))return;lockSet(k,v==="snitching"?{ban:1,why:v}:{days:3,why:v})};
// ---------- districts, lanes, five gates, race forks, four endings ----------
// Joined into tour.js at //@branch (docs/tour/handoff/phaseB-design.md).
// Everything here is deterministic: no dice or random draws. Ties break by priority, then id.
// Every getter (BRON, BRR, GR, gateActive, dGate, dShutD, dCond, dCrowd, dYield, endingOf, endingInfo) is pure:
// it reads S directly and never calls whenOk, pp, rvOf or anything that writes to S.
//
// Wrapper stacking order (outermost here, each calling the one before):
//   go            folk.js -> world.js -> conseq.js -> branch.js
//   fixedAt       clock.js -> branch.js
//   playFixed     clock.js -> branch.js
//   nextFixed     clock.js -> branch.js
//   confront      love.js -> branch.js
//   outcome       love.js -> branch.js
//   throwVerdict  money.js -> branch.js
//   bandJudge     money.js -> branch.js
//   weekendBook   race.js -> branch.js
//   SEAM.pre      race.js -> branch.js
//   SEAM.morning  race.js -> branch.js
//   FX.unflag     folk.js -> love.js -> branch.js
//   EV.pinch      law.js -> branch.js
//   HOOK.heartOk  love.js -> conseq.js -> branch.js
// Non-wrappable (registered by reference in dayHook): leakRolls in love.js uses HOOK.noDice.

// Engine-owned route sets, route reads, queued encounter ids, and ending sub-ids (matched to tools/packs.mjs BRANCH_ENGINE).
const BR_ENGINE={
  sets:["g3:leak","g3:ult","g3:honest","g4:fix","g4:cross","g4:miss","g4:clean","g5:crown","g5:phantom","g5:fall","g5:burn"],
  reads:["g1:vos","g1:boyd","g1:indie","g2:expose","g3:leak","g3:ult","g3:honest","g4:fix","g4:cross","g4:miss","g4:clean","g5:crown","g5:phantom","g5:fall","g5:burn"],
  queues:["enc_lane_vos","enc_lane_boyd","enc_lane_indie"],
  subs:{crown:["champ","witness","long"],phantom:["owned","freight","book","envelope"],fall:["indicted","baylost","sold"],burn:["gone"]}
};

const END_FALLBACK={
  crown:{n:"Crown of Biscayne Bay",subs:{champ:"Champion",witness:"Witness",long:"The Long Way"}},
  phantom:{n:"Phantom of the Cut",subs:{owned:"Owned",freight:"Freight",book:"The Book",envelope:"One Envelope"}},
  fall:{n:"The Fall",subs:{indicted:"Indicted",baylost:"Bay 7 Lost",sold:"Sold Off"}},
  burn:{n:"Burn the Boats",subs:{gone:"Gone"}}
};

// ---------- pure readers ----------
const BRCONF=()=>(T&&T.rules&&T.rules.branch)||{};
const BRON=()=>!!BRCONF().on;
const GATE_CFG=g=>(BRCONF().gates||{})[g]||null;
const GATES=()=>(S&&S.gates)||{};
const BRR=()=>(S&&S.br)||{};
const BR=()=>(S.br||(S.br={}));
const GR=g=>((GATES()[g]||{}).r)||"";
const dName=d=>((CITY0&&CITY0.districts&&CITY0.districts[d])||{}).n||d;
const hasInvite=d=>{const inv=BRR().inv;return !!(inv&&inv[d]!=null&&inv[d]>=S.li)};

function routeOne(spec){
  if(typeof spec!=="string")return false;
  const i=spec.indexOf(":");if(i<0)return false;
  const g=spec.slice(0,i),rt=spec.slice(i+1),cur=GR(g);
  if(rt==="-")return !cur;
  if(rt==="*")return !!cur&&cur!=="none";
  return cur===rt;
}
const routeOk=v=>arr(v).some(routeOne);

// Pure condition evaluator for district doors (never calls whenOk, pp or rvOf).
function dCond(c){
  if(!c||typeof c!=="object")return false;
  for(const k in c){
    const v=c[k];
    if(k==="faction"){if(!inr((S&&S.faction)||"none",v))return false}
    else if(k==="fol"){if(((S&&S.fol)||0)<v)return false}
    else if(k==="bars"){if(lightBars()<v)return false}
    else if(k==="debt"){
      const hasD=!!(S&&S.debt&&(S.debt.boyd>0||S.debt.fav>0));
      if(v===true?!hasD:v===false?hasD:!((S&&S.debt&&S.debt.boyd||0)>=v))return false;
    }
    else if(k==="flag"){if(!arr(v).every(flagOn))return false}
    else if(k==="noflag"){if(arr(v).some(flagOn))return false}
    else if(k==="route"){if(!routeOk(v))return false}
    else if(k==="culprit"){const cu=(GATES().g2||{}).c;if(!cu||!inr(cu,v))return false}
    else if(k==="slot"){if(!inr(slotId(S.sl),v))return false}
    else return false;
  }
  return true;
}

// Pure door check for district d. When at is given, places outside gate.at are never gated.
function dGateFor(d,at){
  if(!BRON()||!S||!CITY0||!CITY0.districts||!CITY0.districts[d])return null;
  const g=leg();if(g&&g.kind==="epi")return null;
  const dist=CITY0.districts[d],gt=dist.gate;
  if(!gt)return null;
  if(at!=null&&gt.at&&!arr(gt.at).includes(at))return null;
  const inv=hasInvite(d);
  for(const x of arr(gt.shut)){
    if(dCond(x)&&!(inv&&x.bars==null))return {d,why:gt.whyShut||gt.why||"Closed."};
  }
  if(inv)return null;
  if(slotId(S.sl)==="n"&&gt.night!=null){
    if(!arr(gt.night).some(dCond))return {d,why:gt.whyNight||gt.why||"Not tonight."};
    return null;
  }
  if(gt.open!=null){
    if(!arr(gt.open).some(dCond))return {d,why:gt.why||"Closed."};
  }
  return null;
}

function dGate(at){
  at=HOOK.resolve(at)||at;
  if(!at||!L[at])return null;
  const d=L[at].district;
  return d?dGateFor(d,at):null;
}
const dShutD=d=>dGateFor(d,null);
HOOK.dShut=at=>!!dGate(HOOK.resolve(at)||at);

function dCrowd(at){
  if(!BRON()||!S||!L[at]||!CITY0||!CITY0.districts)return "";
  const d=L[at].district,D=d&&CITY0.districts[d];
  return (D&&D.crowd&&D.crowd[slotId(S.sl)])||"";
}

// ---------- invites & deterministic headlines ----------
function inviteAdd(d,until){
  if(!d||!S)return;
  let li=-1;
  if(until)li=legIdx(until);
  else{
    const g=leg();
    if(g&&g.c==="mia"&&g.kind!=="epi")li=S.li;
    else li=legs().findIndex((x,j)=>j>S.li&&x.c==="mia"&&x.kind!=="epi");
  }
  if(li<0)li=S.li;
  const b=BR(),inv=b.inv||(b.inv={});
  inv[d]=Math.max(inv[d]!=null?inv[d]:-1,li);
}

function brHead(pool){
  const list=arr((((PK.tr&&PK.tr.press)||{}).tide||{})[pool]);
  if(!list.length)return null;
  const x=HOOK.tok(list[S.li%list.length]);
  const h={x,src:"tide",tag:pool,leg:S.leg,dn:S.dn,crime:0};
  S.press.unshift(h);S.press.length=Math.min(S.press.length,40);
  return h;
}

// ---------- engine scenes (enc) ----------
function encAll(){
  const out=[];
  for(const own in LN){
    for(const e of arr((LN[own]||{}).enc)){
      if(e&&e.id)out.push({e,k:e.k||own,dist:null});
    }
  }
  const D=(CITY0&&CITY0.districts)||{};
  for(const d of Object.keys(D)){
    for(const e of arr((D[d]||{}).enc)){
      if(e&&e.id)out.push({e,k:e.k||null,dist:d});
    }
  }
  return out;
}
function encFind(id){return encAll().find(x=>x.e.id===id)||null}

function encMatch(it,mode,o={}){
  if(!BRON()||!S)return false;
  const e=it.e;
  if((e.on||"walk")!==mode)return false;
  if(e.once!==false&&S.bt["enc:"+e.id]!=null)return false;
  if(e.after){
    const rec=GATES()[e.after];
    if(!rec||!rec.r||rec.r==="none")return false;
    const gi=legIdx(rec.leg);
    if(gi<0||S.li<=gi)return false;
  }
  const g=o.g||leg(),wd=o.wd!=null?o.wd:wdNow(),sl=o.slot!=null?o.slot:slotId(S.sl),dw=o.dow!=null?o.dow:dow();
  if(!o.any){
    if(e.leg!=null&&!legIn(e.leg,g))return false;
    if(e.wd!=null&&!inr(wd,e.wd))return false;
    if(e.slot!=null&&!inr(sl,e.slot))return false;
    if(e.dow!=null&&!inr(dw,e.dow))return false;
  }
  if(mode==="walk"){
    const at=o.at||S.at;
    if(e.at!=null){if(!arr(e.at).some(x=>x===at||HOOK.resolve(x)===at))return false}
    else if(e.district!=null){if(!inr(districtOf(at),e.district))return false}
    else if(it.dist!=null){if(districtOf(at)!==it.dist)return false}
    if(it.k&&!e.meet){if(!P[it.k]||HOOK.where(it.k)!==at)return false}
    if(!o.noCd){
      const ec=(BRR().ec||{})[e.id];
      if(ec!=null&&S.dn-ec<(e.cd!=null?e.cd:3))return false;
    }
  }
  if(!o.stat&&e.when&&!whenOk(it.k&&P[it.k]?it.k:null,e.when))return false;
  return true;
}

const encSort=list=>list.slice().sort((a,b)=>(b.e.pri||0)-(a.e.pri||0)||(a.e.id<b.e.id?-1:a.e.id>b.e.id?1:0));

function encPanel(pn,defK){
  const o=Object.assign({},pn);
  if(o.insert&&!o.kind)o.kind="insert";
  else if(o.phone&&!o.kind)o.kind="phone";
  else if(o.card&&!o.kind)o.kind="card";
  if(!o.bg&&(!o.kind||o.kind==="photo"))o.bg=S.at;
  if(o.who==null){
    if((!o.kind||o.kind==="photo"||o.kind==="phone")&&defK&&P[defK])o.who=[[defK,pp(defK).mood]];
    else o.who=[];
  }
  if(!o._k&&defK)o._k=defK;
  return o;
}

function encChoiceNorm(c,defK){
  const o=Object.assign({},c);
  if(Array.isArray(o.then))o.then=o.then.map(p=>encPanel(p,defK));
  if(o.win&&Array.isArray(o.win.then))o.win=Object.assign({},o.win,{then:o.win.then.map(p=>encPanel(p,defK))});
  if(o.lose&&Array.isArray(o.lose.then))o.lose=Object.assign({},o.lose,{then:o.lose.then.map(p=>encPanel(p,defK))});
  return o;
}

function encPlay(e,o={}){
  if(typeof e==="string"){
    const hit=encFind(e);if(!hit)return false;
    e=hit.e;o=Object.assign({k:hit.k},o);
  }
  if(!e)return false;
  const k=e.k&&P[e.k]?e.k:o.k&&P[o.k]?o.k:null;
  if(k)meet(k);
  const title=HOOK.tok(e.title||(k?P[k].n:"Scene"),k);
  const panels=arr(e.panels).map(p=>encPanel(p,k));
  const used=()=>{
    if(S.bt["enc:"+e.id]==null)S.bt["enc:"+e.id]={d:S.dn,l:S.leg};
    if(k&&/(mock|revenge)/.test(e.id)&&BRR().rv&&BRR().rv[k]&&BRR().rv[k].rev)BR().rv[k].rev=0;
  };
  const fin=()=>{if(o.done)o.done();else afterScene(o.free?0:1)};
  if(e.gate){
    const isRoute=c=>!!(c&&c.fx&&c.fx.route&&c.fx.route[e.gate]);
    const showGate=reopen=>{
      const asMap=BRR().as||{};
      const ch=[];
      arr(e.ch).forEach((rawC,idx)=>{
        const c=encChoiceNorm(rawC,k);
        if(isRoute(c)){
          const btn=choiceOf(k,c,title,fin,used);
          if(btn)ch.push(btn);
        }else{
          const akey=e.id+":"+idx;
          if(asMap[akey])return;
          const asidePre=()=>{const b=BR();(b.as||(b.as={}))[akey]=1};
          const btn=choiceOf(k,c,title,()=>showGate(true),asidePre);
          if(btn)ch.push(btn);
        }
      });
      const ps=reopen&&panels.length?[panels[panels.length-1]]:panels;
      cut(title,ps,ch.length?ch:[["Go on",()=>{used();fin()}]],{src:"enc:"+e.id,k,summary:title});
    };
    showGate(false);
    return true;
  }
  const ch=choices(k,arr(e.ch).map(c=>encChoiceNorm(c,k)),title,fin,used);
  cut(title,panels,ch.length?ch:[["Go on",()=>{used();fin()}]],{src:"enc:"+e.id,k,summary:title});
  return true;
}

EV.enc=id=>{
  if(!BRON())return;
  const hit=encFind(id);if(!hit)return;
  if(hit.e.once!==false&&S.bt["enc:"+id]!=null)return;
  if(hit.e.when&&!whenOk(hit.k&&P[hit.k]?hit.k:null,hit.e.when))return;
  encPlay(hit.e,{k:hit.k,free:1});
};

function encRoll(from){
  if(!BRON()||!S||!S.made||S.over||BUSY||open())return false;
  const g=leg();if(!g||g.kind==="epi"||fixedNow())return false;
  if(BRR().encDn===S.dn)return false;
  const hit=encSort(encAll().filter(it=>encMatch(it,"walk",{at:S.at})))[0];
  if(!hit)return false;
  const b=BR();b.encDn=S.dn;(b.ec||(b.ec={}))[hit.e.id]=S.dn;
  encPlay(hit.e,{k:hit.k,free:1});
  return hit.e.id;
}

// ---------- district doors: yield & go wrapper ----------
function dYield(to){
  to=HOOK.resolve(to)||to;
  if(!to||!L[to]||!S)return false;
  if(placeActs(to).some(a=>a.id))return true;
  if(arr(S.prom).some(p=>!p.kept&&p.at&&(p.at===to||HOOK.resolve(p.at)===to)&&Math.floor(p.due/SL().length)===S.dn))return true;
  if(arr(S.aiPlans).some(pl=>pl&&pl.kind==="date"&&(pl.at===to||HOOK.resolve(pl.at)===to)))return true;
  if(cqDemands().some(u=>!u.shown&&P[u.k]&&HOOK.where(u.k)===to))return true;
  if(BRR().encDn!==S.dn&&encAll().some(it=>encMatch(it,"walk",{at:to})))return true;
  return false;
}

const goBr0=go;
go=function(x){
  const to=HOOK.resolve(x)||x,g=BRON()&&L[to]&&to!==S.at?dGate(to):null;
  if(g&&!dYield(to)){
    const c=CQ();if(c.bp["d:"+to]===now())return;c.bp["d:"+to]=now();
    cut(dName(g.d),[{bg:to,who:[],cap:g.why}],[["Go on",0]],{src:"door:"+to});
    return;
  }
  const was=S.at;goBr0(x);
  if(S.at!==was&&!open())encRoll(was);
};

// ---------- slot-mode enc wrappers ----------
const fixedAtBr0=fixedAt;
fixedAt=function(wd,sl){
  const base=fixedAtBr0(wd,sl);
  if(base||!BRON())return base;
  const g=leg();if(!g)return null;
  const s=slotId(sl),skey=slotKey(g,wd,s);
  if(S.bt[skey]!=null)return null;
  const hit=encSort(encAll().filter(it=>encMatch(it,"slot",{g,wd,slot:s})))[0];
  if(!hit)return null;
  return {kind:"enc",key:"enc:"+hit.e.id,e:hit.e,k:hit.k,b:{title:hit.e.title||(hit.k&&P[hit.k]?P[hit.k].n:"Scene")}};
};

const playFixedBr0=playFixed;
playFixed=function(it){
  if(it&&it.kind==="enc"){
    PLAY=it.key;
    const rawAt=arr(it.e.at)[0],at=rawAt?(HOOK.resolve(rawAt)||rawAt):null;
    if(at&&L[at])S.at=at;
    encPlay(it.e,{k:it.k,free:1,done:()=>{S.owed=null;PLAY="";afterScene(0)}});
    return;
  }
  return playFixedBr0(it);
};

const nextFixedBr0=nextFixed;
nextFixed=function(){
  const base=nextFixedBr0();
  if(!BRON())return base;
  const g=leg();if(!g)return base;
  const dep=seamsOf(g).find(x=>x.v==="depart");
  const n=SL().length,end=Math.min(base?base.abs:Infinity,(Math.max(legEndDn(g),dep?legStart(g)+dep.wd-1:-1)+1)*n);
  for(let a=now()+1;a<end;a++){
    const dn=Math.floor(a/n),sl=a%n,wd=dn-legStart(g)+1,s=slotId(sl);
    if(S.bt[slotKey(g,wd,s)]!=null)continue;
    const hit=encSort(encAll().filter(it=>encMatch(it,"slot",{g,wd,slot:s,dow:dow(dn)})))[0];
    if(hit)return {abs:a,dn,sl,label:hit.e.title||(hit.k&&P[hit.k]?P[hit.k].n:"the next scene")};
  }
  return base;
};

// ---------- five gates: framework, triggers, Gate 1–5 ----------
function g2Culprit(){
  const cfg=GATE_CFG("g2")||{};
  if(flagOn("nico_exposed"))return "nico";
  if(flagOn("pat_throw_r2_dx"))return "boyd";
  if(S.debt&&S.debt.boyd>0&&S.debt.since!=null&&S.dn-S.debt.since>=(cfg.debtDays!=null?cfg.debtDays:7))return "boyd";
  if((GATES().g1||{}).blood==="won"&&((S.rv&&S.rv.nico&&S.rv.nico.g)||0)>=(cfg.grudge!=null?cfg.grudge:80))return "nico";
  return null;
}

const GATE_ON={
  g1(rt,rec){
    const cfg=GATE_CFG("g1")||{};
    factionSet(rt,{scale:cfg.scale!=null?cfg.scale:0.5,secret:rt==="boyd"});
    const blood=flagOn("mia_nico_dawn_won")?"won":flagOn("mia_nico_owe200")?"lost":"none";
    rec.blood=blood;
    if(blood==="won"&&cfg.blood&&cfg.blood.invite)inviteAdd(cfg.blood.invite,cfg.blood.until);
    brHead("lane_"+rt);
    if(blood==="won"||blood==="lost")brHead("blood_"+blood);
  },
  g2(rt,rec){
    rec.st="done";
    if(rt==="expose"){
      const f=arr(S.rumors).find(x=>x.id===rec.fid);
      if(f)rumLeak(f,"written");
      if(rec.c)brHead("g2_expose_"+rec.c);
      if(rec.c==="boyd"&&P.boyd)demandAdd("boyd",{tpl:"pay",n:2000,stake:"heat"});
    }
  },
  g3(rt,rec){
    const h=rec.holder,w=rec.with;
    if(rt==="honest"){
      if(h&&P[h]){trust(h,3);rem(h,"Told the truth when it counted")}
    }else if(rt==="leak"){
      if(h&&P[h])lockSet(h,{days:5,why:"lied"});
      const f=rec.fid?arr(S.rumors).find(x=>x.id===rec.fid):arr(S.rumors).find(x=>!x.dead&&x.secret&&!x.leaked&&x.target===w&&(x.tag==="kiss"||x.tag==="tryst"));
      if(f)rumLeak(f,"written");
      brHead("g3_leak");
    }else if(rt==="ult"){
      let made=false;
      if(h&&P[h]){
        made=!!ultStart(h);
        if(!made&&w&&claimK(w))made=!!demandAdd(h,{tpl:"drop",o:w});
        if(!made)lockSet(h,{days:3,why:"walkout"});
      }
      const nr=legs().findIndex((g,j)=>(j>S.li||(j===S.li&&!(S.res[g.id]&&S.res[g.id].done)&&wdNow()<(firstMotoWd(g)||6)))&&g.kind==="race");
      if(nr>=0){
        const u=h?arr(S.ult).slice().reverse().find(x=>x.k===h&&!x.done):null;
        BR().g3w={k:h,li:nr,uid:u?u.id:null};
      }
    }
  },
  g4(rt){
    const cfg=GATE_CFG("g4")||{};
    if(rt==="cross"&&P.boyd)demandAdd("boyd",{tpl:"pay",n:cfg.crossPay||5000,stake:"heat"});
    else if(rt==="clean"&&P.rory)trust("rory",4);
  },
  g5(){}
};

function gateSet(g,rt,o={}){
  if(!BRON()||!S)return false;
  const cfg=GATE_CFG(g);
  if(!cfg)return false;
  if(rt!=="none"&&!arr(cfg.routes).includes(rt))return false;
  const gs=S.gates||(S.gates={});
  if(gs[g]&&gs[g].r)return false;
  gs[g]=Object.assign({},gs[g]||{},o,{r:rt,dn:S.dn,leg:S.leg});
  if(g==="g2"&&gs[g].st)gs[g].st="done";
  flagSet("br_"+g+"_"+rt);
  log("Gate "+g+": "+rt+".");
  if(!o.inf&&rt!=="none"&&GATE_ON[g])GATE_ON[g](rt,gs[g]);
  return true;
}

function gateActive(){
  if(!BRON()||!S)return null;
  const gs=BRCONF().gates||{};
  if(gs.g1&&S.li===0&&S.made&&!GR("g1"))return "g1";
  if(gs.g2&&(GATES().g2||{}).st==="open"&&!GR("g2"))return "g2";
  if(gs.g3&&!GR("g3")){
    const a=legIdx(gs.g3.from),b=legIdx(gs.g3.to);
    if(a>=0&&b>=0&&S.li>=a&&S.li<=b){
      if(arr(S.sec).some(s=>s&&!s.done&&s.kind==="love"&&(s.o==="*"?claimsK().some(o=>o!==s.k):claimK(s.o))))return "g3";
    }
  }
  if(gs.g4&&!GR("g4")&&S.band&&!S.band.verdict){
    const a=legIdx(gs.g4.from),b=legIdx(gs.g4.to);
    if(a>=0&&S.li>=a&&(b<0||S.li<=b))return "g4";
  }
  if(gs.g5&&leg()&&leg().kind==="epi"&&!GR("g5"))return "g5";
  return null;
}

function brTick(){
  if(!BRON()||!S||S.over||BUSY)return;
  if(S.made&&!BR().v)BR().v=1;
  const gs=BRCONF().gates||{};
  for(const [g,cfg] of Object.entries(gs)){
    if(GR(g))continue;
    const toI=legIdx(cfg.to);
    if(toI>=0&&S.li>toI){
      const cur=GATES()[g];
      const opened=g==="g1"?!!S.made:!!(cur&&cur.st==="open");
      gateSet(g,opened&&cfg.def?cfg.def:"none",{inf:1});
    }
  }
  if(gs.g2&&!(S.gates&&S.gates.g2)){
    const op=gs.g2.open||{leg:"R4",wd:6};
    if(S.leg===op.leg&&wdNow()>=(op.wd||6)){
      const c=g2Culprit();
      if(c){
        const f=rumorLog({tag:"sabotage",actor:c,target:null,secret:1,witness:false,x:"Somebody cut the fuel line on your ski."});
        (S.gates||(S.gates={})).g2={st:"open",c,fid:f?f.id:null,ev:0,dn:S.dn,leg:S.leg};
      }else gateSet("g2","none",{inf:1});
    }
  }
  if(gs.g4&&!GR("g4")){
    const fromI=legIdx(gs.g4.from),toI=legIdx(gs.g4.to),fromLeg=fromI>=0?legs()[fromI]:null;
    if(fromLeg&&S.li>=fromI&&(toI<0||S.li<=toI)){
      const d0=legStart(fromLeg);
      if(arr(gs.g4.clean).some(f=>S.f[f]&&S.f[f].d>=d0))gateSet("g4","clean");
    }
  }
  if(S.made&&!BRR().lc&&(!leg()||leg().kind!=="epi")){
    const r1=GR("g1");
    if(r1&&r1!=="none"){
      const id="enc_lane_"+r1;
      if(encFind(id)){BR().lc=1;pq("enc:"+id)}
    }
  }
  CQ().gate=gateActive();
}
slotHook(5.95,"branch",brTick);

// ---------- Gate 3: deterministic love & confrontation ----------
HOOK.noDice=s=>BRON()&&!!s&&s.kind==="love";
HOOK.found=(o,s)=>BRON()&&!!s&&!!arr(S.rumors).find(f=>f.id===s.fid&&arr(f.cf).includes(o));
HOOK.lieOk=(o,s,found)=>BRON()?(!found&&pp(o).t>=50):null;
HOOK.lieLab=(o,s,found)=>BRON()&&found?"Lie to their face":"";
HOOK.coin=o=>BRON()?pp(o).t<60:null;

const heartOkBr0=HOOK.heartOk;
HOOK.heartOk=(k,c)=>{
  if(BRON()&&GR("g3")==="leak"&&(GATES().g3||{}).holder===k)return false;
  return heartOkBr0(k,c);
};

let CONF=null;
function g3EvCaption(o,s,fact){
  const n=P[o]?P[o].n:whoName(o);
  if(s.via==="clip"||(fact&&fact.via==="clip"))return n+" has the clip up on a phone.";
  if(fact&&fact.leaked&&fact.witness&&fact.witness!==o&&P[fact.witness])return P[fact.witness].n+" told "+n+" what they saw.";
  return n+" walked in on it.";
}

const confrontBr0=confront;
confront=function(i,o){
  CONF=null;
  if(!BRON()||!P[o])return confrontBr0(i,o);
  const s=i>=0?S.sec[i]:null;
  if(!s||s.kind!=="love")return confrontBr0(i,o);
  const fact=arr(S.rumors).find(f=>f.id===s.fid)||null;
  const found=!!s.out||!!(fact&&arr(fact.cf).includes(o));
  const cfg=GATE_CFG("g3");
  const a=cfg?legIdx(cfg.from):-1,b=cfg?legIdx(cfg.to):-1;
  const inGate=!!(cfg&&!GR("g3")&&found&&a>=0&&b>=0&&S.li>=a&&S.li<=b);
  CONF={o,with:s.k,fid:s.fid||null,found,inGate,dn:S.dn};
  if(found){
    const cap=g3EvCaption(o,s,fact);
    cut(P[o].n,[{kind:"card",bg:S.at,who:[[o,"cold"]],cap}],[["Go on",()=>confrontBr0(i,o)]],{src:"g3ev:"+o,k:o});
    return;
  }
  return confrontBr0(i,o);
};

const outcomeBr0=outcome;
outcome=function(o,mode){
  const res=outcomeBr0(o,mode);
  if(BRON()&&CONF&&CONF.inGate&&CONF.o===o&&CONF.dn===S.dn){
    const c=CONF;CONF=null;
    const rt=(mode==="conf"||mode==="blame")?"honest":mode==="worse"?"leak":mode==="found"?"ult":null;
    if(rt)gateSet("g3",rt,{holder:o,with:c.with,fid:c.fid});
  }
  return res;
};

// ---------- Gate 4: band judge wrapper ----------
let BRV=null;
const throwVerdictBr0=throwVerdict;
throwVerdict=function(m,b){
  if(m)BRV={p:m.p,rv:m.rv?Object.assign({},m.rv):{}};
  return throwVerdictBr0(m,b);
};

const bandJudgeBr0=bandJudge;
bandJudge=function(verdict){
  const b=S&&S.band,wasOpen=!!(b&&!b.verdict),snapB=wasOpen?Object.assign({},b):null;
  let brv=BRV;BRV=null;
  if(!brv&&wasOpen){
    const x=resNow(),lm=arr(x.mo).filter(m=>!m.crown).slice(-1)[0];
    if(lm&&lm.p!=null)brv={p:lm.p,rv:x.rvL||{}};
  }
  const res=bandJudgeBr0(verdict);
  if(BRON()&&wasOpen&&GATE_CFG("g4")&&!GR("g4")){
    const cfg=GATE_CFG("g4"),a=legIdx(cfg.from),z=legIdx(cfg.to);
    if(a>=0&&S.li>=a&&(z<0||S.li<=z)){
      let rt=null;
      if(verdict==="ok"||verdict==="obvious")rt="fix";
      else if(verdict==="dx")rt="cross";
      else if(verdict==="outside"){
        let better=false;
        if(brv&&brv.p!=null&&snapB){
          if(snapB.behind){
            const rp=(brv.rv||{})[snapB.behind];
            if(rp!=null&&brv.p<rp)better=true;
          }else if(!snapB.vs&&snapB.lo!=null&&brv.p<snapB.lo){
            better=true;
          }
        }
        rt=better?"cross":"miss";
      }
      if(rt)gateSet("g4",rt,{v:verdict,li:S.li});
    }
  }
  return res;
};

// ---------- race pre / morning / post encs + Gate 3 ultimatum ----------
function g3wStep(nx){
  const w=BRR().g3w;
  if(!w||w.done||w.li!==S.li)return nx();
  if(w.uid&&!arr(S.ult).some(u=>u.id===w.uid&&!u.done)){BR().g3w.done=1;return nx()}
  BR().g3w.done=1;
  S.mood=cl(S.mood-10);
  cut("Race morning",[{kind:"card",bg:S.at,who:P[w.k]?[[w.k,"cold"]]:[],cap:whoName(w.k)+"'s ultimatum sits unanswered on your phone. You ride with it."}],
    [["Go on",nx]],{src:"g3w:"+w.k,k:P[w.k]?w.k:null});
}

const seamPreBr0=SEAM.pre;
SEAM.pre=o=>{
  if(!BRON())return seamPreBr0(o);
  const list=encSort(encAll().filter(it=>encMatch(it,"pre",{g:o.g,wd:o.wd,slot:o.slot})));
  const st=[nx=>g3wStep(nx),...list.map(it=>nx=>encPlay(it.e,{k:it.k,free:1,done:nx}))];
  steps(st,()=>seamPreBr0(o));
};

const seamMornBr0=SEAM.morning;
SEAM.morning=o=>{
  if(!BRON())return seamMornBr0(o);
  const hasPre=seamsOf(o.g).some(x=>x.v==="pre");
  const list=encSort(encAll().filter(it=>encMatch(it,"pre",{g:o.g,wd:o.wd,slot:o.slot})&&(!hasPre||it.e.wd!=null)));
  const st=[...(!hasPre?[nx=>g3wStep(nx)]:[]),...list.map(it=>nx=>encPlay(it.e,{k:it.k,free:1,done:nx}))];
  steps(st,()=>seamMornBr0(o));
};

HOOK.encPost=(g,nx)=>{
  if(!BRON())return nx();
  const list=encSort(encAll().filter(it=>encMatch(it,"post",{g})));
  if(!list.length)return nx();
  steps(list.map(it=>go2=>encPlay(it.e,{k:it.k,free:1,done:go2})),nx);
};

// ---------- race forks (section 5) ----------
function forkBook(g){
  if(!BRON()||!S||!g)return;
  const x=S.res[g.id];
  if(!x||!x.done||x.skipped||x.forfeit||x.dns)return;
  const b=BR(),fk=b.fk||(b.fk={});
  if(fk[g.id])return;
  fk[g.id]=1;
  const F=BRCONF().fork||{},rvs=b.rv||(b.rv={}),stRow=STANCE[x.crash?"crash":x.band]||{};
  if(x.band==="dnf"){
    for(const k of rivalIds()){
      const rec=rvs[k]||(rvs[k]={last:"",leg:"",w:0,l:0,d:0});
      rec.last="dnf";rec.leg=g.id;rec.d++;
    }
    pay(F.bill!=null?F.bill:800,"repairs");
    const woAmt=F.wo!=null?F.wo:20,woUlt=F.woUlt!=null?F.woUlt:70;
    for(const k of claimsK()){
      if(!P[k]||youngK(k)||(P[k].age!=null&&P[k].age<25))continue;
      const stFx=stRow[P[k].dz]||{};
      if(!stFx.wo)woAdd(k,woAmt);
      if(pp(k).wo>=woUlt){if(!ultStart(k))lockSet(k,{days:2,why:"worry"})}
    }
    return;
  }
  const wonList=[],lostList=[];
  for(const k of rivalIds()){
    if((x.rv||{})[k]==null)continue;
    const rec=rvs[k]||(rvs[k]={last:"",leg:"",w:0,l:0,d:0});
    if(arr(x.ahead).includes(k)){
      rec.last="won";rec.leg=g.id;rec.w++;wonList.push(k);
      if(x.winner!=="you"&&F.won&&F.won[k]){
        const d=F.won[k],v=rvOf(k);
        if(d.grudge)v.g=cl(v.g+d.grudge);
        if(d.respect)v.r=cl(v.r+d.respect);
      }
      if(F.invite&&F.invite[k])inviteAdd(F.invite[k]);
    }else if(arr(x.behind).includes(k)){
      rec.last="lost";rec.leg=g.id;rec.l++;rec.rev=1;lostList.push(k);
    }
  }
  if(wonList.length&&!(stRow.thrill&&Object.keys(stRow.thrill).length)){
    const th=F.thrill!=null?F.thrill:6;
    for(const k of claimsK()){
      if(!P[k]||P[k].dz!=="thrill"||youngK(k)||(P[k].age!=null&&P[k].age<25))continue;
      spAdd(k,th);
    }
  }
  if(lostList.length){
    const sh=b.sh||(b.sh={});
    if(!sh[g.id]){
      sh[g.id]=1;
      FX.spm(F.spm!=null?F.spm:-5);
      S.mood=cl(S.mood+(F.mood!=null?F.mood:-5));
    }
  }
  const hp=wonList.includes("nico")?"won_nico":wonList.includes("camille")?"won_camille":lostList.includes("nico")?"lost_nico":lostList.includes("camille")?"lost_camille":null;
  if(hp)brHead(hp);
}

const weekendBookBr0=weekendBook;
weekendBook=function(g,rep){
  const res=weekendBookBr0(g,rep);
  if(BRON())forkBook(g);
  return res;
};

// ---------- Gate 5: four endings (pure resolver + epilogue hook + warrant) ----------
function endingOf(){
  const pin=flagOn("hav_bag_pinched")||!!BRR().epiPinch;
  const r7=legIdx("R7"),side=S.side||(r7>=0&&S.li>r7?"default":"");
  if(pin)return {id:"fall",sub:"indicted"};
  if(flagOn("tr_gone"))return {id:"burn",sub:"gone"};
  if(side==="brito"||side==="kerr")return {id:"crown",sub:"witness"};
  if(flagOn("mia_boyd_book"))return {id:"phantom",sub:"book"};
  if(side==="teo")return {id:"phantom",sub:"freight"};
  if(side==="boyd"&&!flagOn("tr_boyd_fell"))return {id:"phantom",sub:"owned"};
  if(["fix","miss"].includes(GR("g4")))return {id:"phantom",sub:"envelope"};
  if(typeof ruined==="function"&&ruined())return {id:"fall",sub:S.bay7Lost?"baylost":"sold"};
  return {id:"crown",sub:(S.tab&&S.tab.champ)?"champ":"long"};
}

function endingMeta(e){
  const E=(endings()&&endings().ends)||{},fam=E[e.id],fb=END_FALLBACK[e.id]||{n:e.id,subs:{}};
  const n=(fam&&fam.n)||fb.n||e.id;
  const t=(fam&&fam[e.sub]&&fam[e.sub].t)||(fb.subs&&fb.subs[e.sub])||e.sub;
  return {id:e.id,sub:e.sub,n,t};
}

HOOK.endingInfo=any=>{
  if(!BRON()||!S)return null;
  const g5=GATES().g5;
  if(g5&&g5.r&&g5.r!=="none"){const m=endingMeta({id:g5.r,sub:g5.sub||""});return {id:m.id,sub:m.sub,n:m.n}}
  if(!any&&!(leg()&&leg().kind==="epi"))return null;
  const m=endingMeta(endingOf());
  return {id:m.id,sub:m.sub,n:m.n};
};

HOOK.endingPlay=nx=>{
  if(!BRON())return nx();
  const e=endingOf();
  gateSet("g5",e.id,{sub:e.sub});
  const E=(endings()&&endings().ends)||{},fam=E[e.id],sub=fam&&fam[e.sub];
  if(!sub||!arr(sub.panels).length)return nx();
  const title=fam.n||(END_FALLBACK[e.id]&&END_FALLBACK[e.id].n)||e.id;
  const panels=arr(sub.panels).map(p=>encPanel(p,null));
  cut(title,panels,[["Go on",nx]],{src:"epi:ending:"+e.id+":"+e.sub,summary:title});
};

const evPinchBr0=EV.pinch;
EV.pinch=a=>{
  if(BRON()&&leg()&&leg().kind==="epi")BR().epiPinch=1;
  return evPinchBr0(a);
};

// ---------- old saves (1.7) ----------
function branchInfer(s){
  if(!BRON()||!s||!s.made)return;
  const b=s.br||(s.br={});
  if(b.v)return;
  const cfg=BRCONF().gates||{},gs=s.gates||(s.gates={}),fOn=f=>!!(s.f&&s.f[f]!=null);
  if(cfg.g1&&!s.faction){
    s.faction=fOn("mia_vos_signed")?"vos":fOn("mia_boyd_freight")?"boyd":fOn("mia_halyard_signed")?"indie":"indie";
  }
  if(cfg.g1&&!gs.g1){
    const blood=fOn("mia_nico_dawn_won")?"won":fOn("mia_nico_owe200")?"lost":"none";
    gs.g1={r:s.faction||"indie",blood,dn:s.dn,leg:"L0",inf:1};
    if(!s.f["br_g1_"+gs.g1.r])s.f["br_g1_"+gs.g1.r]={d:s.dn,r:rnd(s.li)};
  }
  if(cfg.g2&&!gs.g2){
    const op=cfg.g2.open||{leg:"R4",wd:6},dec=cfg.g2.decide||{leg:"L7",wd:1,slot:"n"};
    const opI=legIdx(op.leg),decI=legIdx(dec.leg),gNow=legs()[s.li];
    const curWd=gNow?s.dn-legStart(gNow)+1:1,decSl=slotIdx(dec.slot||"n");
    const beforeOpen=opI>=0&&(s.li<opI||(s.li===opI&&curWd<(op.wd||6)));
    const pastDec=decI>=0&&(s.li>decI||(s.li===decI&&(curWd>(dec.wd||1)||(curWd===(dec.wd||1)&&s.sl>=decSl))));
    if(!beforeOpen){
      if(pastDec){
        gs.g2={r:"none",dn:s.dn,leg:s.leg,inf:1};
        if(!s.f.br_g2_none)s.f.br_g2_none={d:s.dn,r:rnd(s.li)};
      }else{
        const bt=s.bt||{};
        const sawNico=bt.rory_sabotage_nico!=null||bt["enc:enc_g2_found_nico_a"]!=null||bt["enc:enc_g2_found_nico_b"]!=null;
        const sawDx=bt.rory_sabotage_dx!=null||bt["enc:enc_g2_found_boyd_a"]!=null||bt["enc:enc_g2_found_boyd_b"]!=null;
        if(sawNico||sawDx){
          const c=(fOn("nico_exposed")||sawNico)?"nico":"boyd";
          const ev=(bt.rory_sabotage_nico!=null||bt.rory_sabotage_dx!=null||bt["enc:enc_g2_found_nico_b"]!=null||bt["enc:enc_g2_found_boyd_b"]!=null)?1:0;
          gs.g2={st:"open",c,fid:null,ev,dn:s.dn,leg:s.leg,inf:1};
        }else{
          gs.g2={r:"none",dn:s.dn,leg:s.leg,inf:1};
          if(!s.f.br_g2_none)s.f.br_g2_none={d:s.dn,r:rnd(s.li)};
        }
      }
    }
  }
  if(cfg.g3&&!gs.g3){
    const toI=legIdx(cfg.g3.to);
    if(toI>=0&&s.li>toI){
      gs.g3={r:"none",dn:s.dn,leg:s.leg,inf:1};
      if(!s.f.br_g3_none)s.f.br_g3_none={d:s.dn,r:rnd(s.li)};
    }
  }
  if(cfg.g4&&!gs.g4){
    if(!(s.band&&!s.band.verdict)){
      const fromI=legIdx(cfg.g4.from),toI=legIdx(cfg.g4.to),fromLeg=fromI>=0?legs()[fromI]:null;
      const d0=fromLeg?legStart(fromLeg):0;
      let rt=null;
      if(fOn("tr_boyd_cross"))rt="cross";
      else if((fOn("tr_throw_r5")&&!fOn("tr_throw_r5_dx"))||fOn("tob_band")||fOn("mia_boyd_deal"))rt="fix";
      else if(fromLeg&&arr(cfg.g4.clean).some(f=>s.f[f]&&s.f[f].d>=d0))rt="clean";
      else if(toI>=0&&s.li>toI)rt="none";
      if(rt){
        gs.g4={r:rt,dn:s.dn,leg:s.leg,inf:1};
        if(!s.f["br_g4_"+rt])s.f["br_g4_"+rt]={d:s.dn,r:rnd(s.li)};
      }
    }
  }
  b.v=1;
}
LOADFIX.push(branchInfer);

// ---------- vocabulary (1.3) ----------
WHEN.route=v=>routeOk(v);
WHEN.culprit=v=>{const c=(GATES().g2||{}).c;return !!c&&inr(c,v)};
WHEN.evidence=v=>Object.entries(v||{}).every(([g,want])=>!!(GATES()[g]&&GATES()[g].ev)===!!want);
WHEN.fork=v=>Object.entries(v||{}).every(([k,want])=>{const rv=(BRR().rv||{})[k];return !!rv&&inr(rv.last,want)});
WHEN.invite=v=>arr(v).some(hasInvite);
WHEN.shut=v=>arr(v).some(d=>!!dShutD(d));
WHEN.ending=v=>{const rt=GR("g5")||(leg()&&leg().kind==="epi"?endingOf().id:"");return !!rt&&inr(rt,v)};

FX.route=v=>{if(!v||typeof v!=="object")return;for(const [g,rt] of Object.entries(v))gateSet(g,rt)};
FX.clue=v=>{if(typeof v!=="string")return;const [g,c]=v.split(":"),rec=S.gates&&S.gates[g];if(!rec||(c&&rec.c!==c))return;rec.ev=1};
FX.invite=v=>{if(typeof v==="string")inviteAdd(v);else if(v&&typeof v==="object")inviteAdd(v.d,v.until)};
FX.uninvite=v=>{const inv=BR().inv;if(inv)for(const d of arr(v))delete inv[d]};

const unflagBr0=FX.unflag;
FX.unflag=(v,k,p)=>{
  const keep=arr(v).filter(f=>!/^br_g[1-5]_/.test(String(f)));
  if(keep.length)unflagBr0(keep,k,p);
};
// ---------- walkable 3D paddock hub (story side v5) ----------
// Joined into tour.js at //@hub. Connects Plate One's current location, cast present,
// live standings, rival ski, town travel gates, Walk-With-Me companions, Marina Fast-Walk
// Directory, in-world 3D Co-Op Activities, live NPC invitations, and Gemini Live Talk
// with real gameplay consequences straight to src/game/hub3.js.

let HUB_ON=false, HUB_NEAR=null, HUB_STK=null;
let HUB_ZONE="Main Marina Pier", HUB_COMP=null, HUB_DLG=null, HUB_DIR=false, HUB_PEOPLE=[];
let HUB_INV=null, HUB_COOP=null;

const HUB_ACT_META={
  bar:{title:"Waterfront Bar",verb:"Grab a Drink",walk:"Walking over to the Waterfront Bar with "},
  wrench:{title:"Wrench Bench",verb:"Wrench on Ski",walk:"Heading over to the Wrench Bench with "},
  mic:{title:"East Sound Stage",verb:"Jam at Stage",walk:"Walking over to the East Sound Stage with "},
  lookout:{title:"Waterfront Overlook",verb:"Watch the Bay",walk:"Heading out to the Overlook with "},
  launch:{title:"Launch Slip",verb:"Water Sprint",walk:"Walking down to the Launch Slip with "}
};

function walk3Ok(at){
  const pl=L&&L[at]; if(!pl) return true;
  if(at==="casa") return false;
  const rs=arr(pl.roles), k=String(pl.kind||"");
  if(rs.includes("work")||rs.includes("pits")||rs.includes("water")) return true;
  if(pl.lodge||rs.includes("stay")) return false;
  if(/home|house|room|hotel|studio|office/.test(k)) return false;
  return true;
}

function walk3BoardData(){
  const head=((typeof CITY0==="object"&&CITY0&&CITY0.n)||townName(S.c)||"TOUR").toUpperCase()+" · STANDINGS";
  const sub=typeof nextLine==="function"?nextLine():"Nine Waters World Tour";
  const raw=arr(S&&S.tab&&S.tab.rows);
  let rows=[];
  if(raw.length){
    rows=raw.slice(0,4).map((r,i)=>`${i+1}. ${String(r.n||"Racer").toUpperCase()} — ${r.pts||0} PTS${r.me?" (YOU)":""}`);
  }else{
    const myNum=S&&S.me&&S.me.num?`#${S.me.num}`:"#40";
    rows=[
      "1. CAMILLE — DEFENDING PACE",
      "2. NICO — FACTORY SKI",
      `3. YOU (${myNum}) — CHALLENGER`,
      "4. OPEN FIELD — QUALIFYING"
    ];
  }
  return {head,sub,rows};
}

function walk3RivalSki(){
  const pref=["camille","nico","marco","elena"];
  let rk=pref.find(k=>P&&P[k]&&HOOK&&HOOK.inTown&&HOOK.inTown(k))||pref.find(k=>P&&P[k])||"camille";
  const q=(P&&P[rk])||{n:"Camille"};
  const palettes={
    camille:{hull:"#b82238",trim:"#ffd048",slash:"#f2f6f8"},
    nico:{hull:"#1b4f8c",trim:"#35d6e8",slash:"#ffffff"},
    marco:{hull:"#246b45",trim:"#f0a830",slash:"#eef4f0"},
    elena:{hull:"#5e2d82",trim:"#ff6fa3",slash:"#f5eef8"}
  };
  const pal=palettes[rk]||{hull:"#b82238",trim:"#ffd048",slash:"#f2f6f8"};
  return Object.assign({id:rk,name:`${q.n||"Rival"}'s Factory Ski`},pal);
}

function walk3TravelList(){
  if(!L||!S) return [];
  return Object.keys(L)
    .filter(id=>id!==S.at&&walk3Ok(id))
    .map(id=>{
      const who=(HOOK&&HOOK.present?HOOK.present(id):[])||[];
      return {id,n:L[id].n||placeName(id),count:who.length,names:who.slice(0,3).map(k=>(P[k]&&P[k].n)||k)};
    })
    .sort((a,b)=>b.count-a.count||a.n.localeCompare(b.n))
    .slice(0,5);
}

// Contextual overheard dockside banter lines tailored to each character's role
function walk3BanterLinesFor(k,q){
  const role=String((q&&q.role)||"").toLowerCase();
  const town=townName(S&&S.c)||"town";
  if(/rival|racer|rider|champion/.test(role)||q.ri!=null){
    return [
      `"Buoy two's got a nasty cross-chop today."`,
      `"Heard the factory hulls pulled half a second on the straight."`,
      `"Everybody's talking fast until the band drops in ${town}."`
    ];
  }
  if(/mechanic|wrench|fabricator|hull|shop/.test(role)){
    return [
      `"Salt's eating impellers faster in ${town} than Miami."`,
      `"If they don't re-shim that intake grate before moto two..."`,
      `"Fresh plugs, tight sponsor decals — that's half the paddock."`
    ];
  }
  if(/music|rapper|dj|producer|club|artist/.test(role)){
    return [
      `"That bass off the east jetty carries all the way across the slips."`,
      `"We ought to run a sunset set right off the dock tonight."`,
      `"Half the tour's gonna be at the bar deck after dark."`
    ];
  }
  return [
    `"Best breeze in ${town} right here on the planks."`,
    `"Did you see that practice ski carving the outer turn buoy?"`,
    `"Big energy in the paddock this week."`
  ];
}

// Sync active AI-chat plans and live NPC invitations into 3D HUD & mini-radar
function walk3SyncPlans(){
  const list=typeof aiPlans==="function"?aiPlans():[];
  const hereIds=new Set(HUB_PEOPLE.map(p=>p.id));
  const idsHere=list.filter(pl=>hereIds.has(pl.k)).map(pl=>pl.k);
  if(HS&&typeof HS.hubPlans==="function") HS.hubPlans(idsHere);
  const pill=$("hub-plan");
  if(!pill) return;
  if(HUB_INV&&HUB_INV.exp>Date.now()&&P&&P[HUB_INV.id]&&hereIds.has(HUB_INV.id)){
    const meta=HUB_ACT_META[HUB_INV.act]||HUB_ACT_META.lookout;
    pill.hidden=false;
    pill.className="hub-plan inv";
    pill.textContent=`${P[HUB_INV.id].n}: ${meta.verb} together · Tap to join`;
    return;
  }
  HUB_INV=null;
  const pl=list.find(x=>hereIds.has(x.k))||list.find(x=>HOOK&&HOOK.inTown&&HOOK.inTown(x.k));
  if(pl&&P&&P[pl.k]){
    const icon=pl.kind==="date"||pl.kind==="commit"||pl.kind==="invite"?"♥":pl.kind==="race"?"⚡":"★";
    const hereNow=hereIds.has(pl.k);
    pill.hidden=false;
    pill.className="hub-plan";
    pill.textContent=`${icon} ${pl.label||P[pl.k].n} · ${hereNow?"Tap to go":"Tap to meet"}`;
    return;
  }
  pill.hidden=true;
  pill.textContent="";
}

// Someone who is not speaking to you (a lockout, conseq.js) turns away on the dock: banter, a wave, a flirt, doing
// something together and walking together all get one cold caption, and nothing lands.
const hubLocked=id=>!!(HOOK&&HOOK.lockOf&&HOOK.lockOf(id));
const hubColdLine=id=>{const q=P[id]||{};return HOOK.tok(q.cold||(q.n||"They")+" looks straight through you.",id)};
function hubTurnAway(id){
  if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",hubColdLine(id),"Not speaking to you");
}
// A flirt on the dock can be refused like any other (HOOK.resist, applied the way a tap is, through did1). Returns the
// shut-down's caption when it was refused, "" when it goes ahead and lands nothing, null when it lands, and false when
// the dock has closed: anything it set off that opens a scene (a lockout's own events) makes the dock step aside, as it
// does for every scene, and then the caller stops at once.
function hubFlirtAsk(id){
  let res=null;
  did1(()=>{res=HOOK.resist(id,"flirt",2)});
  if(HOOK.isOpen()) walk3Close(true);
  return HUB_ON?res:false;
}
// A friendly round off the dock (banter, a wave, a drink, the bench, the stage, the rail, a round at the bar) is banter
// to resistance: refused while someone is done with you, has told you no today, is cold on you, or will not stand your
// conduct. Its cost is charged once a day a person (wState().hubRx); after that, and for a round that would land
// nothing anyway, the refusal shows at no cost. It writes the save, so it runs inside a tap. Returns the refusal's
// caption, or null when the round lands.
function hubSoftNo(id){
  if(!HOOK.resist(id,"banter",1)) return null;
  const ws=wState(), rx=ws.hubRx||(ws.hubRx={});
  if(rx[id]===S.dn) return hubColdLine(id);
  rx[id]=S.dn;
  return HOOK.resist(id,"banter",2)||hubColdLine(id);
}
// The same from the dock itself: fresh says whether the round would land anything. Returns the caption, null when it
// lands, or false when the dock has closed and the caller must stop.
function hubAsk(id,fresh){
  if(!HOOK.resist(id,"banter",1)) return null;
  if(!fresh) return hubColdLine(id);
  let res=null;
  did1(()=>{res=hubSoftNo(id)});
  if(HOOK.isOpen()) walk3Close(true);
  return HUB_ON?res:false;
}
// A refusal on the dock: the caption in the dialog (when one is open) and over their head, and nothing of the round.
function hubRefused(id,cap){
  if(HUB_DLG){HUB_DLG.line=cap; HUB_DLG.imp=["Shut down"]; HUB_DLG.done=true;}
  if(HUB_COOP) HUB_COOP.done=true;
  if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",cap,"Shut down");
  if(HUB_DLG) walk3DlgRender();
}

// Fired by hub3.js when an autonomous NPC proactively walks over and invites the player!
function walk3OnInvite(id,act,line){
  if(!HUB_ON||!S||!P||!P[id]) return;
  if(hubLocked(id)) return;
  // Never invite under-25 / nightlife-shielded characters to the bar
  let safeAct=act||"lookout";
  if(safeAct==="bar"&&((typeof youngK==="function"&&youngK(id))||(typeof wDrinkOk==="function"&&!wDrinkOk(id))||(typeof shieldK==="function"&&shieldK(id,"nightlife")))){
    safeAct="lookout";
  }
  HUB_INV={id,act:safeAct,line:line||"",exp:Date.now()+22000};
  walk3SyncPhone();
  walk3SyncPlans();
}

// Tap on the top-left live invite / AI-plan pill
function walk3PlanTap(){
  if(!HUB_ON||!S) return;
  if(HUB_INV&&P&&P[HUB_INV.id]){
    const inv=HUB_INV;
    HUB_INV=null;
    walk3SyncPlans();
    walk3DoActivity(inv.id,inv.act);
    return;
  }
  const list=typeof aiPlans==="function"?aiPlans():[];
  const hereIds=new Set(HUB_PEOPLE.map(p=>p.id));
  const pl=list.find(x=>hereIds.has(x.k))||list.find(x=>HOOK&&HOOK.inTown&&HOOK.inTown(x.k));
  if(pl&&typeof sayRunPlan==="function"){
    sayRunPlan(pl,{in3d:hereIds.has(pl.k)});
    walk3SyncPlans();
  }
}

function walk3SyncPhone(){
  const ph=$("hub-phone");
  if(!ph||!S) return;
  const n=typeof phoneBadge==="function"?phoneBadge():0;
  ph.innerHTML=`Phone${n?`<i class="badge">${n}</i>`:""}`;
  ph.setAttribute("aria-label",`Phone${n?", "+n+" new":""}`);
}

function walk3UpdateHeader(){
  const atEl=$("hub-at");
  if(!atEl||!S) return;
  const plName=L&&L[S.at]?L[S.at].n:placeName(S.at);
  const castTxt=HUB_PEOPLE.length?` · ${HUB_PEOPLE.length} here`:"";
  atEl.innerHTML=`<b>${esc(plName)}</b><span>${esc(townName(S.c))} · ${esc(slotName(S.sl))}${esc(castTxt)}</span><em>${esc(HUB_ZONE)}</em>`;
  const cp=$("hub-comp");
  if(cp){
    if(HUB_COMP&&P&&P[HUB_COMP]){
      cp.hidden=false;
      cp.textContent=`Walking with ${P[HUB_COMP].n} · Part ways`;
    }else{
      cp.hidden=true;
      cp.textContent="";
    }
  }
  walk3SyncPhone();
  walk3SyncPlans();
}

function walk3Open(keepComp){
  if(HUB_ON||!S||S.over||!HS||typeof HS.hub!=="function") return;
  const here=(HOOK&&HOOK.present?HOOK.present(S.at):[])||[];
  const accent=getComputedStyle(host).getPropertyValue("--accent").trim()||"#ff8a3d";
  const isDry=S.c==="doh";
  const zoneMap=["Main Pier","Main Pier",isDry?"Lounge Deck":"Bar Deck",isDry?"Lounge Deck":"Bar Deck","Paddock","East Stage","Main Pier","Paddock","Paddock","East Stage"];
  const claimSet=new Set(typeof claimsK==="function"?claimsK():[]);
  const people=here.map((k,idx)=>{
    const q=P[k]||{}, p=S.pp&&S.pp[k];
    const hasChat=typeof chatsFor==="function"&&chatsFor(k).length>0;
    const rom=typeof wRomSafe==="function"?wRomSafe(k):false;
    const canDate=typeof wRelDateOk==="function"&&wRelDateOk(k);
    const heart=rom&&p&&(p.st>=2||(p.sp||0)>=25);
    const racer=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k);
    const isClaim=rom&&(claimSet.has(k)||(p&&p.st>=3));
    const isRival=!!(racer||q.ri!=null||(p&&p.grudge));
    const canChat=!!(HOOK&&HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0));
    const canFollow=typeof standK==="function"?standK(k)>=0:true;
    const mark=racer?"⚡":canDate?"♥":hasChat?"!":heart?"♥":q.ri!=null?"⚡":"";
    const greet=typeof wVoiceLine==="function"?wVoiceLine(k,"greet"):"";
    const flirt=rom&&typeof wVoiceLine==="function"?wVoiceLine(k,"flirt"):"";
    const gender=(typeof castOfK==="function"&&castOfK(k))||(q.g==="she"?"w":q.g==="he"?"m":"");
    return {
      id:k,
      name:q.n||k,
      role:q.role||"",
      g:q.g||"",
      gender,
      mark,
      rom,
      canDate,
      hasBeat:hasChat,
      racer,
      isClaim,
      isRival,
      canChat,
      canFollow,
      greet,
      flirt,
      banter:walk3BanterLinesFor(k,q),
      zoneLabel:zoneMap[idx%zoneMap.length],
      color:q.col||(racer?"#ff5a36":canDate||heart?"#ff6fa3":q.ri!=null?"#35d6e8":accent)
    };
  });
  const light=typeof slotName==="function"?slotName(S.sl).toLowerCase():(typeof lightOf==="function"?lightOf({}):"afternoon");
  const gNow=typeof leg==="function"?leg():null;
  const raceDay=!!(gNow&&gNow.kind==="race"&&typeof wdNow==="function"&&wdNow()>=5);
  const me=typeof racerSpec==="function"?racerSpec(S.me):null;
  const plName=L[S.at]?L[S.at].n:placeName(S.at);
  const board=walk3BoardData();
  const rivalSki=walk3RivalSki();
  const travel=walk3TravelList();
  const activePlanIds=(typeof aiPlans==="function"?aiPlans():[]).filter(pl=>here.includes(pl.k)).map(pl=>pl.k);
  HUB_PEOPLE=people;
  HUB_ZONE="Main Marina Pier";
  HUB_COMP=keepComp&&here.includes(keepComp)?keepComp:null;
  HUB_DLG=null;
  HUB_DIR=false;
  HUB_INV=null;
  HUB_COOP=null;

  const ok=HS.hub(true,{
    town:S.c||"mia",
    place:S.at||"",
    placeName:plName,
    placeKind:(L&&L[S.at]&&L[S.at].kind)||"",
    light,
    raceDay,
    accent,
    me,
    people,
    planIds:activePlanIds,
    board,
    rivalSki,
    travel,
    onNear:t=>walk3SyncNear(t),
    onZone:(zId,zName)=>{HUB_ZONE=zName||"Main Marina Pier"; walk3UpdateHeader();},
    onRadarTap:()=>walk3DirToggle(),
    onFocusEnd:()=>walk3DlgClose(),
    onInvite:(id,act,line)=>walk3OnInvite(id,act,line),
    onDrama:(id,compId)=>{
      if(P&&P[id]&&P[compId]){
        const p=pp(id);
        p.mood="cold";
        log(`${P[id].n} clocked you walking the dock with ${P[compId].n}.`);
      }
    },
    onActivityReady:(id,act)=>walk3ActivityReady(id,act),
    onTalk:id=>{walk3Close(true); did1(()=>talkTo(id));},
    onQuick:(id,act)=>walk3Quick(id,act),
    onSki:kind=>{walk3Close(true); did1(()=>{if(typeof wSkiMenu==="function") wSkiMenu(kind); else if(typeof createOpen==="function") createOpen(()=>{render();});});},
    onSpot:(kind,id)=>walk3Spot(kind,id),
    onExit:()=>walk3Close()
  });
  if(!ok){
    log("3D view needs WebGL on this device.");
    render();
    return;
  }
  HUB_ON=true; HUB_NEAR=null; HUB_STK=null;
  if(HUB_COMP&&HS&&HS.hubFollow) HS.hubFollow(HUB_COMP);
  const hv=$("hubv");
  if(hv){
    hv.hidden=false;
    walk3UpdateHeader();
    walk3DirToggle(false);
    walk3DlgClose();
    walk3SyncNear(null);
  }
  const hint=$("hub-hint");
  const isTouch=typeof window!=="undefined"&&window.matchMedia&&window.matchMedia("(pointer: coarse)").matches;
  if(hint) hint.textContent=isTouch?"Tap deck to walk · Drag water to look":"Tap deck to walk · Drag to look · Scroll to zoom · WASD / Stick";
  host.classList.add("hub");
}

function walk3Close(skipRender){
  if(typeof sayVoiceStop==="function") sayVoiceStop();
  if(!HUB_ON) return;
  HUB_ON=false; HUB_NEAR=null; HUB_STK=null; HUB_COMP=null; HUB_DLG=null; HUB_DIR=false; HUB_INV=null; HUB_COOP=null;
  try{if(HS&&HS.hubStopActivity) HS.hubStopActivity();}catch(e){}
  try{if(HS&&HS.hub) HS.hub(false);}catch(e){}
  const hv=$("hubv"); if(hv) hv.hidden=true;
  const dir=$("hub-dir"); if(dir) dir.hidden=true;
  const dlg=$("hub-dlg"); if(dlg) dlg.hidden=true;
  const ft=$("hub-foot"); if(ft) ft.hidden=false;
  const pill=$("hub-plan"); if(pill) pill.hidden=true;
  host.classList.remove("hub");
  const knob=$("hub-knob"); if(knob) knob.style.transform="";
  if(!skipRender) render();
}

// Toggle Marina Fast-Walk Directory (shows everyone here + all 4-zone hotspots; tapping auto-walks right to them!)
function walk3DirToggle(force){
  const dir=$("hub-dir"); if(!dir) return;
  HUB_DIR=force!=null?!!force:!HUB_DIR;
  if(!HUB_DIR){dir.hidden=true; walk3SyncPlans(); return;}
  const pill=$("hub-plan"); if(pill) pill.hidden=true;
  const planSet=new Set((typeof aiPlans==="function"?aiPlans():[]).map(x=>x.k));
  const pplHtml=HUB_PEOPLE.length
    ? HUB_PEOPLE.map(p=>{
        const tag=planSet.has(p.id)?"★ Plan ready":p.racer?"⚡ Grudge":p.canDate?"♥ Date ready":HUB_COMP===p.id?"With you":p.zoneLabel;
        const mk=planSet.has(p.id)?"★ ":p.mark?`${p.mark} `:"";
        return `<button type="button" class="hub-dir-b" data-hwalk="talk:${esc(p.id)}"><span>${esc(mk+p.name)}</span><small>${esc(tag)}</small></button>`;
      }).join("")
    : `<p class="fine">Quiet right now — check the Town Travel Gate to walk somewhere busier.</p>`;
  const barLabel=S&&S.c==="doh"?"Waterfront Lounge":"Waterfront Bar";
  const spots=[
    ["ski","ski","Your ski","Main Pier"],
    ["bench","bench","Wrench Bench","Main Pier"],
    ["launch","launch","Launch Slip","South Pier"],
    ["bar","bar",barLabel,"West Deck"],
    ["board","board","Standings Board","Paddock"],
    ["rival_ski","rival_ski","Rival Factory Ski","Paddock"],
    ["mic","mic","Dockside Live Mic","East Stage"],
    ["lookout","lookout","Waterfront Overlook","East Jetty"],
    ["travel","travel","Town Travel Gate","Paddock"]
  ];
  const spHtml=spots.map(([k,id,n,z])=>`<button type="button" class="hub-dir-b" data-hwalk="${k}:${id}"><span>${esc(n)}</span><small>${esc(z)}</small></button>`).join("");
  dir.innerHTML=`<div class="hub-dir-h"><b>Walk To · Fast Nav</b><button type="button" class="hub-dir-x" id="hub-dir-x">Close</button></div>`
    +`<div class="hub-dir-sec">People Here (${HUB_PEOPLE.length})</div>${pplHtml}`
    +`<div class="hub-dir-sec">4-Zone Hotspots</div>${spHtml}`;
  dir.hidden=false;
}

// Toggle "Walk With Me" 3D companion
function walk3Follow(id){
  if(!HUB_ON||!S) return;
  if(!id||HUB_COMP===id){
    const prev=HUB_COMP;
    HUB_COMP=null;
    if(HS&&HS.hubFollow) HS.hubFollow(null);
    if(prev&&HS&&HS.hubEmote) HS.hubEmote(prev,"wave",`"Catch you around the pier."`,"");
  }else if(P&&P[id]){
    if(hubLocked(id)){hubTurnAway(id); return;}
    HUB_COMP=id;
    meet(id); pp(id).cx=S.dn;
    if(HS&&HS.hubFollow) HS.hubFollow(id);
    if(HS&&HS.hubEmote) HS.hubEmote(id,"follow",`"Lead the way — I'm right behind you."`,"Walking together");
  }
  walk3UpdateHeader();
  if(HUB_NEAR&&HUB_NEAR.kind==="talk"){
    HUB_NEAR.following=HUB_NEAR.id===HUB_COMP;
    walk3SyncNear(HUB_NEAR);
  }
}

// Close in-world 3D conversation/activity panel and release cinematic focus or co-op camera
function walk3DlgClose(){
  if(typeof sayVoiceStop==="function") sayVoiceStop();
  HUB_DLG=null;
  if(HUB_COOP){
    HUB_COOP=null;
    if(HS&&typeof HS.hubStopActivity==="function") HS.hubStopActivity();
  }
  const dlg=$("hub-dlg"), ft=$("hub-foot");
  if(dlg){dlg.hidden=true; dlg.innerHTML="";}
  if(ft) ft.hidden=false;
  if(HS&&HS.hubFocus) HS.hubFocus(null);
  walk3SyncPhone();
  walk3SyncPlans();
}

// ---------- In-World 3D Co-Op Activities (actually DO stuff with characters right in 3D!) ----------
function walk3DoActivity(id,act){
  if(!HUB_ON||!S||!P||!P[id]) return false;
  if(hubLocked(id)){hubTurnAway(id); return false;}
  let safeAct=HUB_ACT_META[act]?act:"lookout";
  if(safeAct==="bar"&&((typeof youngK==="function"&&youngK(id))||(typeof wDrinkOk==="function"&&!wDrinkOk(id))||(typeof shieldK==="function"&&shieldK(id,"nightlife")))){
    safeAct="lookout";
  }
  meet(id); pp(id).cx=S.dn;
  HUB_INV=null;
  const q=P[id], meta=HUB_ACT_META[safeAct];
  HUB_COOP={id,act:safeAct,arrived:false,done:false};
  HUB_DLG={
    id,
    mode:"coop",
    act:safeAct,
    line:`${meta.walk}${q.n}...`,
    imp:[],
    cta:null,
    busy:false,
    done:false
  };
  if(HS&&typeof HS.hubActivity==="function") HS.hubActivity(id,safeAct);
  walk3SyncPlans();
  walk3DlgRender();
  return true;
}

function walk3ActivityReady(id,act){
  if(!HUB_ON||!HUB_DLG||HUB_DLG.mode!=="coop"||HUB_DLG.id!==id) return;
  if(HUB_COOP) HUB_COOP.arrived=true;
  const q=P[id];
  const arriveLines={
    bar:`You and ${q.n} claim two stools under the west deck lanterns. Music rolls off the water.`,
    wrench:`You and ${q.n} pop the hood by the red tool chest — wrenches clinking, salt crust coming right off.`,
    mic:`The dockside PA hums to life on the east jetty. ${q.n} nods to the beat and waves you up.`,
    lookout:`Salt breeze off the bay, marker buoys swaying in the swell. ${q.n} leans on the rail right beside you.`,
    launch:`Open water right off the south slip. ${q.n} eyes the outer buoy and grins.`
  };
  if(!HUB_DLG.done) HUB_DLG.line=arriveLines[act]||arriveLines.lookout;
  walk3DlgRender();
}

function walk3ActivityChoice(choice){
  if(!HUB_ON||!HUB_DLG||HUB_DLG.mode!=="coop"||!S||!P||!P[HUB_DLG.id]) return;
  const id=HUB_DLG.id, act=HUB_DLG.act||"lookout", q=P[id], p=pp(id);
  const romSafe=typeof wRomSafe==="function"&&wRomSafe(id);

  // Special launch-out options that transition cleanly to real racing or Date scenes
  if(choice==="launch_race"){
    const keepC=HUB_COMP||id;
    walk3Close(true);
    did1(()=>{
      if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id)&&typeof runGrudgeRace==="function"){
        runGrudgeRace(id); return;
      }
      if(HOOK&&HOOK.ride){
        const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:undefined;
        HOOK.ride({mode:"practice",laps:1,site:curSite},()=>{
          if(typeof xp==="function") xp("ride",8);
          if(typeof fxDo==="function") fxDo(id,{b:3,t:2,mem:"Ran a quick dockside sprint off the slip"});
          log(`You and ${q.n} ripped a fast warm-up sprint off the slip.`);
          if(!S.over&&walk3Ok(S.at)) walk3Open(keepC); else render();
        });
      }else{
        if(typeof xp==="function") xp("ride",8);
        if(typeof fxDo==="function") fxDo(id,{b:3,t:2,mem:"Ran a quick dockside sprint off the slip"});
        log(`You and ${q.n} ripped a fast warm-up sprint off the slip.`);
        if(!S.over&&walk3Ok(S.at)) walk3Open(keepC); else render();
      }
    });
    return;
  }
  if(choice==="lookout_date"&&romSafe&&(typeof wRelDateOk!=="function"||wRelDateOk(id))){
    walk3Close(true);
    did1(()=>{
      if(typeof runRelDate==="function") runRelDate(id);
      else talkTo(id);
    });
    return;
  }

  const ws=typeof wState==="function"?wState():null;
  const cMap=ws?(ws.hubCoop||(ws.hubCoop={})):null;
  const cKey=`${id}:${act}`;
  const fresh=!cMap||cMap[cKey]!==S.dn;

  let reply="", badges=[], emote="wave", mem="";
  if(hubLocked(id)){
    HUB_DLG.line=hubColdLine(id); HUB_DLG.imp=["Not speaking to you"]; HUB_DLG.done=true;
    if(HUB_COOP) HUB_COOP.done=true;
    hubTurnAway(id); walk3DlgRender();
    return;
  }
  p.cx=S.dn;
  // Leaning in is a flirt, and every other round is banter: either can be shut down, and then nothing of the round
  // lands and it is not used up for the day.
  const flirtRes=act==="bar"&&choice==="flirt"&&romSafe?hubFlirtAsk(id):hubAsk(id,fresh);
  if(flirtRes===false) return;
  if(flirtRes){hubRefused(id,flirtRes); return;}
  if(fresh&&cMap) cMap[cKey]=S.dn;

  if(act==="bar"){
    if(choice==="flirt"&&romSafe){
      emote="flirt";
      reply=typeof wVoiceLine==="function"?wVoiceLine(id,"flirt"):`"Keep pouring like that and we're not leaving this deck early."`;
      if(fresh&&flirtRes===null){
        if(typeof wHeartSpend==="function") wHeartSpend();
        if(typeof fxDo==="function") fxDo(id,{b:2,sp:3,mem:"Shared a close drink under the west deck lanterns"});
        else p.b=Math.min(100,(p.b||0)+2);
        badges=["♥ Spark","+2 Bond"];
      }
    }else if(choice==="talk"){
      reply=typeof wVoiceLine==="function"?wVoiceLine(id,"warm"):`"Half the paddock thinks they're quiet — everybody talks after one drink."`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:1,t:2,mem:"Traded paddock stories over drinks on the bar deck"});
        else{p.b=Math.min(100,(p.b||0)+1); p.t=Math.min(100,(p.t||0)+2);}
        if(typeof xp==="function") xp("charm",3);
        badges=["+2 Trust","+1 Bond","+Charm"];
      }
    }else{
      reply=typeof wVoiceLine==="function"?wVoiceLine(id,"greet"):`"To fast water and clean starts. Glad you walked over."`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:2,mem:"Clinked glasses at the waterfront bar"});
        else p.b=Math.min(100,(p.b||0)+2);
        if(typeof FX!=="undefined"&&FX.en) FX.en(4); else S.en=Math.min(100,(S.en||0)+4);
        badges=["+2 Bond","+4 Energy"];
      }
    }
  }else if(act==="wrench"){
    if(choice==="setup"){
      reply=`${q.n} checks your sponson angle and taps the intake grate: "Drop two ticks on the rear trim — it'll hook hard out of buoy two."`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:2,t:3,mem:"Dialed in rough-water ski setup together at the bench"});
        else{p.b=Math.min(100,(p.b||0)+2); p.t=Math.min(100,(p.t||0)+3);}
        if(typeof xp==="function") xp("ride",4);
        S.wear=Math.max(0,(S.wear||0)-6);
        badges=["+3 Trust","+4 Ride XP","-6% Wear"];
      }
    }else{
      reply=`Sparks off the wrench bench — you and ${q.n} flush the salt line, tighten the mounts, and wipe the hull clean.`;
      if(fresh){
        S.wear=Math.max(0,(S.wear||0)-12);
        if(typeof fxDo==="function") fxDo(id,{b:2,t:1,mem:"Wrenched on the ski together at the paddock bench"});
        else{p.b=Math.min(100,(p.b||0)+2); p.t=Math.min(100,(p.t||0)+1);}
        if(typeof xp==="function") xp("wrench",6);
        badges=["-12% Hull Wear","+6 Wrench XP","+2 Bond"];
      }
    }
  }else if(act==="mic"){
    if(choice==="vibe"){
      reply=`${q.n} drops a heavy dockside loop on the speakers — heads nodding all the way down the pier.`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:3,mem:"Vibed to a live set on the east sound stage"});
        else p.b=Math.min(100,(p.b||0)+3);
        if(typeof FX!=="undefined"&&FX.en) FX.en(4); else S.en=Math.min(100,(S.en||0)+4);
        badges=["+3 Bond","+4 Energy"];
      }
    }else{
      reply=`You grab the mic and trade 8 bars with ${q.n} over the bass — phones come up across the marina slips!`;
      if(fresh){
        if(typeof xp==="function") xp("flow",7);
        if(typeof FX!=="undefined"&&FX.fol) FX.fol(350);
        if(typeof fxDo==="function") fxDo(id,{b:2,mem:"Dropped a live dockside freestyle together on stage"});
        else p.b=Math.min(100,(p.b||0)+2);
        badges=["+7 Flow XP","+350 Followers","+2 Bond"];
      }
    }
  }else{
    // lookout
    reply=`Quiet five minutes watching the swell roll past the outer markers with ${q.n}. Shoulders drop, noise fades out.`;
    if(fresh){
      if(typeof FX!=="undefined"&&FX.en) FX.en(8); else S.en=Math.min(100,(S.en||0)+8);
      if(typeof fxDo==="function") fxDo(id,{b:3,t:1,mem:"Watched the water together from the overlook rail"});
      else{p.b=Math.min(100,(p.b||0)+3); p.t=Math.min(100,(p.t||0)+1);}
      badges=["+8 Energy","+3 Bond"];
    }
  }
  if(!fresh) badges=["Good company"];
  mem=badges.join(" · ");
  HUB_DLG.line=reply;
  HUB_DLG.imp=badges;
  HUB_DLG.done=true;
  if(HUB_COOP) HUB_COOP.done=true;
  if(HS&&HS.hubEmote) HS.hubEmote(id,emote,reply,mem);
  log(`${q.n}: ${HUB_ACT_META[act]?HUB_ACT_META[act].title:"Dockside"} together (${mem}).`);
  walk3DlgRender();
}

// Build contextual "Do Together in 3D" buttons for an NPC
function walk3CoopButtonsHtml(id){
  const canDrink=!(typeof youngK==="function"&&youngK(id))&&(typeof wDrinkOk!=="function"||wDrinkOk(id))&&!(typeof shieldK==="function"&&shieldK(id,"nightlife"));
  const canDate=typeof wRelDateOk==="function"&&wRelDateOk(id);
  const canGrudge=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id);
  const acts=[];
  if(canDrink) acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:bar">Grab a Drink</button>`);
  acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:wrench">Wrench on Ski</button>`);
  acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:mic">Jam at Stage</button>`);
  acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:lookout">Watch the Bay</button>`);
  if(canDate) acts.push(`<button type="button" class="hub-dlg-b rom" data-hdlg="date">♥ Go on Date</button>`);
  if(canGrudge) acts.push(`<button type="button" class="hub-dlg-b hot" data-hdlg="grudge">⚡ Grudge Race</button>`);
  return `<div class="hub-dlg-sec">Do Together in 3D</div><div class="hub-dlg-act">${acts.join("")}</div>`;
}

function hubShortRole(role){
  let s=String(role||"").replace(/\s+/g," ").trim();
  if(!s) return "";
  // Strip internal writer/prompt phrasing so raw meta notes never leak to the player
  s=s.replace(/\bat an? invented\b.*$/i,"").replace(/\bwho\b.*$/i,"").replace(/\bwhose\b.*$/i,"").replace(/[.;].*$/,"").replace(/,.*$/,"").trim();
  s=s.replace(/^(an?|the)\s+/i,"").trim();
  if(!s) return "";
  s=s[0].toUpperCase()+s.slice(1);
  return s.length>38?s.slice(0,37).trimEnd()+"…":s;
}

// Render sleek in-world 3D conversation & co-op activity panel (Banter, Co-Op, or Gemini Live 3D Chat)
function walk3DlgRender(){
  const dlg=$("hub-dlg"), ft=$("hub-foot");
  if(!dlg||!HUB_DLG||!P||!P[HUB_DLG.id]){walk3DlgClose(); return;}
  const id=HUB_DLG.id, q=P[id], p=pp(id);
  const romSafe=typeof wRomSafe==="function"&&wRomSafe(id);
  const canLive=!!(HOOK&&HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(id)>0));
  const activePlan=(typeof aiPlans==="function"?aiPlans():[]).find(x=>x.k===id)||null;
  const spTell=romSafe&&typeof sparkTell==="function"?sparkTell(id):"";
  const stats=`Bond ${Math.round(p.b||0)} · Trust ${Math.round(p.t||0)}${spTell?` · ${spTell}`:""}`;
  const shortRole=hubShortRole(q.role);
  const subTitle=HUB_DLG.mode==="coop"&&HUB_ACT_META[HUB_DLG.act]?HUB_ACT_META[HUB_DLG.act].title:shortRole;
  const vOk=typeof sayVoiceOk==="function"&&sayVoiceOk();
  const vOn=vOk&&typeof sayVoiceOn==="function"&&sayVoiceOn();
  const spkBtn=vOk?`<button type="button" class="say-spk${vOn?" on":""}" data-hdlg="voice" aria-label="${vOn?"Mute character voice":"Speak character replies aloud"}" title="${vOn?"Voice on":"Voice off"}">${vOn?"🔊":"🔇"}</button>`:"";
  const faceHtml=typeof faceStub==="function"?faceStub(id,p.mood||"flat",44):"";
  let body=`<div class="hub-dlg-h"><div class="hub-dlg-hrow"><div class="hub-dlg-who">${faceHtml}<div class="hub-dlg-meta"><div class="hub-dlg-top"><b>${esc(q.n||id)}</b>${subTitle?`<em>${esc(subTitle)}</em>`:""}</div><span>${esc(stats)}</span></div></div>${spkBtn}</div></div>`;
  body+=`<p class="hub-dlg-line">${esc(HUB_DLG.line||"")}</p>`;
  if(Array.isArray(HUB_DLG.imp)&&HUB_DLG.imp.length){
    body+=`<div class="hub-dlg-imp">${HUB_DLG.imp.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`;
  }

  if(HUB_DLG.mode==="coop"){
    const act=HUB_DLG.act||"lookout";
    const btns=[];
    if(!HUB_DLG.done){
      if(act==="bar"){
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="toast">Toast to the week (+2 Bond · +4 Energy)</button>`);
        btns.push(`<button type="button" class="hub-dlg-b" data-hcoop="talk">Swap paddock stories (+2 Trust · +Charm)</button>`);
        if(romSafe) btns.push(`<button type="button" class="hub-dlg-b rom" data-hcoop="flirt">♥ Lean in close (+Spark · +2 Bond)</button>`);
      }else if(act==="wrench"){
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="tune">Wrench on ski together (-12% Wear · +6 Wrench XP)</button>`);
        btns.push(`<button type="button" class="hub-dlg-b" data-hcoop="setup">Dial rough-water setup (+3 Trust · +4 Ride XP)</button>`);
      }else if(act==="mic"){
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="drop">Trade 8 bars live (+7 Flow XP · +350 Followers)</button>`);
        btns.push(`<button type="button" class="hub-dlg-b" data-hcoop="vibe">Catch the beat & vibe (+3 Bond · +4 Energy)</button>`);
      }else if(act==="launch"){
        const isRacer=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id);
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="launch_race">${isRacer?"⚡ Drop in for Grudge Race now":"⚡ Drop in for 3D Practice Sprint"}</button>`);
      }else{
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="rest">Watch the bay together (+8 Energy · +3 Bond)</button>`);
        if(romSafe&&typeof wRelDateOk==="function"&&wRelDateOk(id)){
          btns.push(`<button type="button" class="hub-dlg-b rom" data-hcoop="lookout_date">♥ Slip away on a real Date</button>`);
        }
      }
    }
    if(canLive) btns.push(`<button type="button" class="hub-dlg-b hot" data-hdlg="live3d">Live Chat here</button>`);
    btns.push(`<button type="button" class="hub-dlg-b" data-hdlg="close">Back to walking</button>`);
    body+=`<div class="hub-dlg-ch">${btns.join("")}</div>`;
  }else if(HUB_DLG.mode==="live3d"){
    if(HUB_DLG.busy){
      body+=`<div class="hub-dlg-ch"><button type="button" class="hub-dlg-b" disabled>${esc(q.n)} is thinking...</button><button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button></div>`;
    }else if(canLive){
      if(HUB_DLG.cta){
        const cls=HUB_DLG.cta.heart?"hub-dlg-b rom":"hub-dlg-b go";
        body+=`<div class="hub-dlg-ch" style="margin-bottom:8px"><button type="button" class="${cls}" data-hdlg="cta">${esc(HUB_DLG.cta.label)}</button></div>`;
      }
      const micBtn=typeof sayMicOk==="function"&&sayMicOk()?`<button type="button" class="say-mic" data-hdlg="mic" aria-label="Speak line with microphone" title="Speak with mic">🎙</button>`:"";
      body+=`<form class="hub-dlg-form" id="hub-say-f"><input id="hub-say" class="hub-dlg-in" type="text" maxlength="200" placeholder="Ask ${esc(q.n)} out, to wrench, race, or hang..." autocomplete="off">${micBtn}<button type="submit" class="hub-dlg-b go">Send</button></form>`;
      const chips=typeof sayPrompts==="function"?sayPrompts(id,true):[];
      if(chips.length){
        body+=`<div class="say-chips" aria-label="Quick lines">${chips.map(c=>`<button type="button" class="say-chip${c.cls?" "+c.cls:""}" data-hubchip="${esc(c.t)}">${esc(c.t)}</button>`).join("")}</div>`;
      }
      body+=`<div class="hub-dlg-ch">`
        +`<button type="button" class="hub-dlg-b" data-hdlg="banter">Quick Banter & Activities</button>`
        +`<button type="button" class="hub-dlg-b" data-hdlg="follow">${HUB_COMP===id?"Part ways":"Walk With Me"}</button>`
        +`<button type="button" class="hub-dlg-b" data-hdlg="full">Full Menu</button>`
        +`<button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button>`
        +`</div>`;
    }else{
      body+=`<div class="hub-dlg-ch"><button type="button" class="hub-dlg-b" data-hdlg="banter">Quick Banter</button><button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button></div>`;
    }
  }else{
    // Quick Banter + Do Together in 3D mode (default when tapping an NPC or pressing E!)
    const btns=[];
    if(activePlan){
      const icon=activePlan.kind==="date"||activePlan.kind==="commit"?"♥":activePlan.kind==="race"?"⚡":"★";
      btns.push(`<button type="button" class="hub-dlg-b ${activePlan.kind==="date"||activePlan.kind==="commit"?"rom":"go"}" data-hdlg="runplan">${esc(`${icon} Follow through: ${activePlan.label}`)}</button>`);
    }
    if(!HUB_DLG.done){
      btns.push(`<button type="button" class="hub-dlg-b go" data-hdlg="rep:warm">Keep it real & warm</button>`);
      btns.push(`<button type="button" class="hub-dlg-b" data-hdlg="rep:bold">Trade dockside banter</button>`);
      if(romSafe) btns.push(`<button type="button" class="hub-dlg-b rom" data-hdlg="rep:flirt">♥ Turn up the heat</button>`);
    }
    body+=`<div class="hub-dlg-ch">${btns.join("")}</div>`;
    // Someone who is not speaking to you offers nothing to do together and does not walk with you.
    const shut=hubLocked(id);
    if(!shut) body+=walk3CoopButtonsHtml(id);
    const foot=[];
    if(canLive) foot.push(`<button type="button" class="hub-dlg-b hot" data-hdlg="live3d">Live Chat here</button>`);
    if(!shut) foot.push(`<button type="button" class="hub-dlg-b" data-hdlg="follow">${HUB_COMP===id?"Part ways":"Walk With Me"}</button>`);
    foot.push(`<button type="button" class="hub-dlg-b" data-hdlg="full">Full Story Menu</button>`);
    foot.push(`<button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button>`);
    body+=`<div class="hub-dlg-ch">${foot.join("")}</div>`;
  }
  dlg.innerHTML=body;
  dlg.hidden=false;
  if(ft) ft.hidden=true;
  walk3DirToggle(false);
  if(HUB_DLG.mode==="live3d"&&!HUB_DLG.busy){
    const inp=$("hub-say");
    if(inp) try{inp.focus();}catch(e){}
  }
}

function walk3BanterOpen(id,mode){
  if(!HUB_ON||!S||!P||!P[id]) return;
  if(HUB_COOP){
    HUB_COOP=null;
    if(HS&&typeof HS.hubStopActivity==="function") HS.hubStopActivity();
  }
  if(hubLocked(id)){
    // One cold line and the way to their menu, where the ways back are. It is no contact.
    HUB_DLG={id,mode:"banter",line:hubColdLine(id),imp:["Not speaking to you"],cta:null,busy:false,done:true,locked:true};
    if(HS&&HS.hubFocus) HS.hubFocus(id);
    hubTurnAway(id);
    walk3DlgRender();
    return;
  }
  meet(id); pp(id).cx=S.dn;
  const openLine=typeof wVoiceLine==="function"?wVoiceLine(id,"greet"):`"Good timing — catch me up."`;
  const useLive=mode==="live3d"&&!!(HOOK&&HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(id)>0));
  HUB_DLG={id,mode:useLive?"live3d":"banter",line:openLine,imp:[],cta:null,busy:false,done:false};
  if(HS&&HS.hubFocus) HS.hubFocus(id);
  if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",openLine,"");
  walk3DlgRender();
}

function walk3BanterReply(tone){
  if(!HUB_DLG||!S||!P||!P[HUB_DLG.id]) return;
  const id=HUB_DLG.id, romSafe=typeof wRomSafe==="function"&&wRomSafe(id);
  const isFlirt=tone==="flirt"&&romSafe;
  if(hubLocked(id)){
    HUB_DLG.line=hubColdLine(id); HUB_DLG.imp=["Not speaking to you"]; HUB_DLG.done=true;
    hubTurnAway(id); walk3DlgRender();
    return;
  }
  const ws=typeof wState==="function"?wState():null;
  const bMap=ws?(ws.hubBanter||(ws.hubBanter={})):null;
  const fresh=!bMap||bMap[id]!==S.dn;
  // Turning up the heat is a flirt, and any other reply is banter: either can be shut down, and then nothing lands.
  const flirtRes=isFlirt?hubFlirtAsk(id):hubAsk(id,fresh);
  if(flirtRes===false) return;
  if(flirtRes){hubRefused(id,flirtRes); return;}
  const voiceKind=isFlirt?"flirt":tone==="bold"?"rival":"warm";
  const reply=typeof wVoiceLine==="function"
    ? wVoiceLine(id,voiceKind)
    : (isFlirt?`"Careful talking like that on the open dock."`:`"Always good energy when you roll through."`);
  let badge="";
  if(fresh&&flirtRes===null){
    if(bMap) bMap[id]=S.dn;
    const p=pp(id);
    p.cx=S.dn;
    const mNote=`Shared a dockside moment in ${townName(S.c)}`;
    const fx={b:2};
    if(Array.isArray(p.mem)&&!p.mem.includes(mNote)) fx.mem=mNote;
    if(tone==="warm"){fx.t=2; badge="+2 Bond · +2 Trust";}
    else if(isFlirt){
      if(typeof wHeartSpend==="function") wHeartSpend();
      fx.sp=3; badge="♥ Spark · +2 Bond";
    }else{if(typeof xp==="function") xp("charm",2); badge="+2 Bond · +Charm";}
    if(typeof fxDo==="function") fxDo(id,fx);
    else{p.b=Math.min(100,(p.b||0)+2); if(fx.t) p.t=Math.min(100,(p.t||0)+fx.t);}
  }
  HUB_DLG.line=reply;
  HUB_DLG.imp=badge?[badge]:[];
  HUB_DLG.done=true;
  if(HS&&HS.hubEmote) HS.hubEmote(id,isFlirt?"flirt":"wave",reply,badge);
  walk3DlgRender();
}

// Send a live message to /api/tour-talk directly inside the 3D scene — and apply real game consequences!
function walk3Live3dSend(rawText){
  if(!HUB_DLG||HUB_DLG.busy||!S||!P||!P[HUB_DLG.id]) return;
  const id=HUB_DLG.id;
  const text=String(rawText||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,200);
  if(!text) return;
  if(typeof sayOn!=="function"||!sayOn()||typeof sayLeft!=="function"||sayLeft(id)<=0||typeof sayBody!=="function"){
    walk3BanterReply("warm");
    return;
  }
  const v=typeof visit==="function"?visit(id):null;
  const my=++SAY.seq, ctl=typeof AbortController==="function"?new AbortController():null, to=setTimeout(()=>ctl&&ctl.abort(),SAY.wait);
  let st=0;
  HUB_DLG.busy=true;
  HUB_DLG.cta=null;
  HUB_DLG.imp=[];
  HUB_DLG.line=`You: "${text}"`;
  walk3DlgRender();
  fetch(SAY.url,{method:"POST",headers:{"content-type":"application/json"},signal:ctl?ctl.signal:undefined,body:JSON.stringify(sayBody(id,text,false))})
    .then(r=>{st=r.status; if(!r.ok) throw st; return r.json();})
    .then(o=>{
      clearTimeout(to);
      if(my!==SAY.seq||!HUB_ON||!HUB_DLG||HUB_DLG.id!==id) return;
      const say=String(o&&o.say||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,320);
      if(!say) throw 0;
      if(o.crisis){
        walk3Close(true);
        modal("A moment out of the game",`<p>${esc(say)}</p>`,[["Back to the game",()=>walk3Open()]]);
        return;
      }
      // The reply lands the way it does in the dialog (talk.js sayScore), through did1 like any tap: the same clamps,
      // the same day's cap on gains, the same checks on what it may do.
      let r=null;
      did1(()=>{
        r=sayScore(id,o,true);
        if(v){
          v.hist.push({r:"me",t:text},{r:"them",t:say});
          v.hist=v.hist.slice(-8);
        }
        // An action against you ends the conversation: the dock steps aside for its one panel, as it does for any scene.
        if(r.neg){walk3Close(true); sayNegScene(id,say,r.neg.cap);}
      });
      if(r.neg) return;
      // Should anything the reply set off open a scene, the dock steps aside for it too.
      if(HOOK.isOpen()){walk3Close(true); return;}
      const gb=r.gb, gt=r.gt, gsp=r.gsp, actRes=r.res;
      const parts=[];
      if(gb) parts.push((gb>0?"+":"")+gb+" Bond");
      if(gt) parts.push((gt>0?"+":"")+gt+" Trust");
      if(gsp) parts.push(gsp>0?"♥ Spark up":"Spark cooled");
      if(actRes&&Array.isArray(actRes.badges)) parts.push(...actRes.badges);
      HUB_DLG.busy=false;
      HUB_DLG.line=say;
      HUB_DLG.imp=parts;
      HUB_DLG.cta=actRes&&actRes.cta||null;
      if(typeof sayVoiceOn==="function"&&sayVoiceOn()&&typeof saySpeak==="function") saySpeak(id,say);
      if(HS&&HS.hubEmote) HS.hubEmote(id,gsp>0||(actRes&&actRes.cta&&actRes.cta.heart)?"flirt":"wave",say,parts.slice(0,3).join(" · "));
      walk3SyncPlans();
      walk3DlgRender();
    })
    .catch(()=>{
      clearTimeout(to);
      if(my!==SAY.seq) return;
      if(st===403||st===404||st===405||st===503) SAY.off=1;
      else if(st===429) SAY.until=SAY.now()+60000;
      if(!HUB_ON||!HUB_DLG||HUB_DLG.id!==id) return;
      HUB_DLG.busy=false;
      HUB_DLG.mode="banter";
      walk3BanterReply("warm");
    });
}

// Handle in-world 3D character quick actions
function walk3Quick(id,act){
  if(!S||!P||!P[id]) return;
  if(act==="banter"){walk3BanterOpen(id,"banter"); return;}
  if(act==="live3d"){walk3BanterOpen(id,"live3d"); return;}
  if(act==="follow"){walk3Follow(id); return;}
  if(act==="coop"){
    const best=typeof sayInfer3dAct==="function"?sayInfer3dAct(id,""):"lookout";
    walk3DoActivity(id,best);
    return;
  }
  if(act==="chat"){
    walk3Close(true);
    did1(()=>{
      // Someone who is not speaking to you gets no live lines: their own cold line and menu instead.
      if(hubLocked(id)){talkTo(id); return;}
      meet(id); pp(id).cx=S.dn;
      if(HOOK&&HOOK.talk) HOOK.talk(id);
      else talkTo(id);
    });
    return;
  }
  if(act==="grudge"){
    if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id)&&typeof runGrudgeRace==="function"){
      walk3Close(true);
      did1(()=>runGrudgeRace(id));
    }
    return;
  }
  if(act==="pair"){
    const mateId=HUB_NEAR&&HUB_NEAR.pairWith&&HUB_NEAR.pairWith.id;
    walk3Close(true);
    did1(()=>{
      if(typeof runGroup==="function"){
        let pick=null;
        if(mateId&&P[mateId]&&typeof GROUPS!=="undefined"&&Array.isArray(GROUPS)){
          const g=GROUPS.find(x=>x.ok(id,mateId))||GROUPS[GROUPS.length-1];
          if(g) pick={a:id,b:mateId,pk:[id,mateId].sort().join("|"),g};
        }
        if(!pick&&typeof wPickGroup==="function") pick=wPickGroup(S.at);
        if(pick){runGroup(pick); return;}
      }
      talkTo(id);
    });
    return;
  }
  // In-world 3D Wave / Flirt emote
  const romSafe=typeof wRomSafe==="function"&&wRomSafe(id);
  const isFlirt=act==="flirt"&&romSafe;
  if(hubLocked(id)){hubTurnAway(id); return;}
  const ws=typeof wState==="function"?wState():null;
  const emMap=ws?(ws.hubEmote||(ws.hubEmote={})):null;
  // A flirt can be shut down, and so can a wave: then nothing lands.
  const flirtRes=isFlirt?hubFlirtAsk(id):hubAsk(id,!emMap||emMap[id]!==S.dn);
  if(flirtRes===false) return;
  if(flirtRes){if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",flirtRes,"Shut down"); return;}
  const line=typeof wVoiceLine==="function"
    ? wVoiceLine(id,isFlirt?"flirt":"listen")
    : (isFlirt?`"You always walk up like you own the dock."`:`"Good to see you out here."`);
  let badge="";
  const fresh=(!emMap||emMap[id]!==S.dn)&&flirtRes===null;
  if(fresh){
    if(emMap) emMap[id]=S.dn;
    meet(id);
    const p=pp(id);
    p.cx=S.dn;
    const fx={b:1};
    if(isFlirt){
      if(typeof wHeartSpend==="function") wHeartSpend();
      fx.sp=2;
      badge="♥ Spark · +1 Bond";
    }else{
      badge="+1 Bond";
    }
    if(typeof fxDo==="function") fxDo(id,fx);
    else p.b=Math.min(100,(p.b||0)+1);
  }
  if(HS&&HS.hubEmote) HS.hubEmote(id,isFlirt?"flirt":"wave",line,badge);
}

// Handle interactive 3D world hotspots across all 4 zones (with Walking Companion bonuses!)
function walk3Spot(kind){
  if(!S) return;
  const comp=HUB_COMP&&P&&P[HUB_COMP]?HUB_COMP:null;
  if(kind==="bar"){
    walk3Close(true);
    did1(()=>{
      if(comp){
        const q=P[comp], ws=typeof wState==="function"?wState():null;
        const barUsed=ws&&ws.hubBarDay===S.dn;
        const canDrink=!(typeof youngK==="function"&&youngK(comp))&&(typeof wDrinkOk!=="function"||wDrinkOk(comp))&&!(typeof shieldK==="function"&&shieldK(comp,"nightlife"));
        const body=`<div class="dos"><p class="dos-role">You and ${esc(q.n)} pull up two stools at the waterfront lounge under the lanterns.</p></div>`;
        const ch=[];
        if(!barUsed&&canDrink){
          ch.push([`Grab a round with ${q.n} (+2 Bond · Free)`,()=>{
            // A round is banter to resistance (hubSoftNo): refused, nothing of it lands and the bar is not used up.
            if(hubSoftNo(comp)){walk3Open(comp); return;}
            if(ws) ws.hubBarDay=S.dn;
            pp(comp).cx=S.dn;
            const rom=typeof wRomSafe==="function"&&wRomSafe(comp);
            if(typeof fxDo==="function") fxDo(comp,Object.assign({b:2},rom?{sp:2}:{}));
            else pp(comp).b=Math.min(100,(pp(comp).b||0)+2);
            log(`Shared a dockside round with ${q.n} on the west deck.`);
            walk3Open(comp);
          }]);
        }
        ch.push(["Work the room (1 slot)",()=>{if(typeof runExplore==="function") runExplore(); else render();}]);
        ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
        modal(S.c==="doh"?"Waterfront Lounge":"Waterfront Bar",body,ch,0,{kind:"card",bg:S.at||"black"});
        return;
      }
      if(typeof runExplore==="function") runExplore();
      else render();
    });
    return;
  }
  if(kind==="mic"){
    walk3Close(true);
    did1(()=>{
      if(S.c==="mia"&&typeof runStudioTrack==="function"){
        runStudioTrack();
        return;
      }
      const fLvl=typeof lvl==="function"?lvl("flow"):0;
      const body=`<div class="dos"><p class="dos-role">A portable dockside PA stack is plugged in by the sound jetty. Grab the mic and drop a live set for the marina crowd.</p><p class="dos-hint">1 slot · +7 Flow XP · +Music Rep · +Followers${fLvl>=3?" · Flow 3+ crowd bonus active":""}</p></div>`;
      modal("Dockside Live Mic",body,[
        ["Drop a live freestyle (1 slot)",()=>{
          if(typeof xp==="function") xp("flow",7);
          const bonus=fLvl>=3?2:1;
          if(typeof FX!=="undefined"&&FX.mrep) FX.mrep(2*bonus);
          if(typeof FX!=="undefined"&&FX.fol) FX.fol(320*bonus);
          log(fLvl>=3?"You shut down the waterfront mic — phones up across the whole pier.":"You drop a tight 16 bars by the slips and turn heads across the dock.");
          afterScene(1);
        }],
        ["Back to 3D dock",()=>walk3Open(comp)]
      ],0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="board"){
    walk3Close(true);
    did1(()=>{
      const bd=walk3BoardData();
      const list=bd.rows.map(r=>`<div class="ski-m"><b>${esc(r)}</b></div>`).join("");
      const body=`<div class="dos"><p class="dos-role">${esc(bd.sub)}</p>${list}</div>`;
      modal("Tour Standings Board",body,[
        ["Open Tour tab",()=>{TAB="tour"; render();}],
        ["Back to 3D dock",()=>walk3Open(comp)]
      ],0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="rival_ski"){
    walk3Close(true);
    did1(()=>{
      const rv=walk3RivalSki();
      const q=(P&&P[rv.id])||{n:"Rival",role:"Pro Tour Rival"};
      const p=S.pp&&S.pp[rv.id];
      const relTxt=p?`Bond ${Math.round(p.b||0)} · Trust ${Math.round(p.t||0)}`:"Factory team rig parked under the paddock canopy.";
      const body=`<div class="dos"><div class="ski-m"><b>${esc(rv.name)}</b><span>${esc(hubShortRole(q.role)||"Tour Racer")}</span></div><p class="dos-role">${esc(relTxt)}</p><p class="dos-hint">Carbon intake grate, custom sponson cut, and fresh race gas in the tank.</p></div>`;
      const ch=[];
      if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(rv.id)&&typeof runGrudgeRace==="function"){
        ch.push([`Call out ${q.n} for After-Hours Grudge`,()=>runGrudgeRace(rv.id)]);
      }
      ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
      modal("Rival Factory Ski",body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="launch"){
    walk3Close(true);
    did1(()=>{
      const gk=typeof wGrudgeOpp==="function"?wGrudgeOpp(S.at):null;
      const body=`<div class="dos"><p class="dos-role">The south slip is open water. Drop your ski off the ramp for warm-up laps or line up a side-pot grudge run.</p><p class="dos-hint">Practice laps are free (0 slots) and sharpen Ride XP.</p></div>`;
      const ch=[
        ["Run Practice Laps (Free · +8 Ride XP)",()=>{
          if(HOOK&&HOOK.ride){
            const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:undefined;
            HOOK.ride({mode:"practice",laps:1,site:curSite},()=>{
              if(typeof xp==="function") xp("ride",8);
              log("Clean warm-up laps off the slip — throttle hand dialed in.");
              if(!S.over&&walk3Ok(S.at)) walk3Open(comp); else render();
            });
          }else{
            if(typeof xp==="function") xp("ride",8);
            log("Clean warm-up laps off the slip — throttle hand dialed in.");
            if(!S.over&&walk3Ok(S.at)) walk3Open(comp); else render();
          }
        }]
      ];
      if(gk&&typeof runGrudgeRace==="function"){
        ch.push([`After-Hours Grudge vs ${P[gk].n}`,()=>runGrudgeRace(gk)]);
      }
      ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
      modal("Launch Ramp & Slip",body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="lookout"){
    walk3Close(true);
    did1(()=>{
      const ws=typeof wState==="function"?wState():null;
      const rested=ws&&ws.lookDay===S.dn;
      const here=(HOOK&&HOOK.present?HOOK.present(S.at):[])||[];
      const flame=(comp&&typeof wRelDateOk==="function"&&wRelDateOk(comp))
        ? comp
        : here.find(k=>typeof wRelDateOk==="function"&&wRelDateOk(k));
      const intro=comp
        ? `Salt breeze off the bay, distant buoys rocking in the swell. ${esc(P[comp].n)} leans on the rail right beside you.`
        : "Salt breeze off the bay, distant buoys rocking in the swell. A quiet corner away from the paddock noise.";
      const body=`<div class="dos"><p class="dos-role">${intro}</p></div>`;
      const ch=[];
      if(!rested){
        const lab=comp
          ? `Watch the bay with ${P[comp].n} (+6 Energy · +2 Bond · Free)`
          : "Catch your breath (+6 Energy · Free)";
        ch.push([lab,()=>{
          if(ws) ws.lookDay=S.dn;
          if(typeof FX!=="undefined"&&FX.en) FX.en(6);
          else if(S) S.en=Math.min(100,(S.en||0)+6);
          if(comp){
            const p=pp(comp); p.b=Math.min(100,(p.b||0)+2); p.cx=S.dn;
            log(`Quiet five minutes at the overlook with ${P[comp].n}.`);
          }else{
            log("Five quiet minutes overlooking the water. Shoulders drop, head clears.");
          }
          walk3Open(comp);
        }]);
      }
      if(flame&&typeof runRelDate==="function"){
        ch.push([`Slip away with ${P[flame].n} ♥`,()=>runRelDate(flame)]);
      }
      ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
      modal("Waterfront Overlook",body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="travel"){
    walk3Close(true);
    did1(()=>{
      const dests=walk3TravelList();
      if(!dests.length){walk3Open(comp); return;}
      const body=`<div class="dos"><p class="dos-role">Head straight across ${esc(townName(S.c))} to another walkable waterfront or paddock spot.</p></div>`;
      const ch=dests.map(d=>{
        const whoTxt=d.count?` · ${d.count} here (${d.names.join(", ")})`:" · Quiet";
        return [`${d.n}${whoTxt}`,()=>{
          if(typeof go==="function") go(d.id);
          walk3Open(comp);
        }];
      });
      ch.push(["Stay here (Back to 3D)",()=>walk3Open(comp)]);
      modal(`Walk Around ${townName(S.c)}`,body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  walk3Close();
}

function walk3SyncNear(t){
  HUB_NEAR=t||null;
  const act=$("hub-act"), hint=$("hub-hint"), qRow=$("hub-q");
  if(!act||!hint) return;
  if(!t){
    act.hidden=true;
    if(qRow){qRow.hidden=true; qRow.innerHTML="";}
    hint.hidden=false;
    return;
  }
  hint.hidden=true;
  act.hidden=false;
  const labels={
    talk:[`Interact with ${t.name}`,"Talk & Do Stuff · E"],
    bench:[t.name||"Wrench Bench","Tune & Repair"],
    ski:[t.name||"Your Ski","Ski Menu · Tune & Paint"],
    bar:[S&&S.c==="doh"?"Waterfront Lounge":"Waterfront Bar",HUB_COMP?(S&&S.c==="doh"?"Tea Lounge / Work Room":"Drinks Together / Work Room"):"Work the Room"],
    mic:["Dockside Live Mic",S&&S.c==="mia"?"Studio Session":"Live Freestyle"],
    board:["Tour Standings","Live Table & Schedule"],
    rival_ski:[t.name||"Rival Ski","Inspect & Call Out"],
    launch:["Launch Slip","Practice Laps / Grudge"],
    lookout:["Waterfront Overlook",HUB_COMP?"Watch Bay Together":"Catch Breath / Slip Away"],
    travel:["Town Travel Gate","Walk to Another Spot"]
  };
  const pair=labels[t.kind]||[t.name||"Interact","E / Tap"];
  act.innerHTML=`<span>${esc(pair[0])}</span><small>${esc(pair[1])}</small>`;

  if(qRow){
    if(t.kind==="talk"){
      const btns=[];
      btns.push(`<button type="button" class="hub-qb" data-hq="banter">Banter</button>`);
      btns.push(`<button type="button" class="hub-qb pair" data-hq="coop">Do Together</button>`);
      if(t.canChat) btns.push(`<button type="button" class="hub-qb hot" data-hq="live3d">Say... (C)</button>`);
      if(t.rom) btns.push(`<button type="button" class="hub-qb rom" data-hq="flirt">♥ Flirt (Q)</button>`);
      else btns.push(`<button type="button" class="hub-qb" data-hq="emote">Wave (Q)</button>`);
      if(t.canFollow) btns.push(`<button type="button" class="hub-qb pair" data-hq="follow">${t.following?"Part Ways":"Walk With Me"}</button>`);
      if(t.racer) btns.push(`<button type="button" class="hub-qb hot" data-hq="grudge">⚡ Grudge</button>`);
      if(t.pairWith&&t.pairWith.name) btns.push(`<button type="button" class="hub-qb pair" data-hq="pair">Join ${esc(t.pairWith.name)}</button>`);
      qRow.innerHTML=btns.join("");
      qRow.hidden=!btns.length;
    }else{
      qRow.hidden=true;
      qRow.innerHTML="";
    }
  }
}

// Button taps, in-world dialogue form, co-op activities, directory navigation & touch thumbstick inside Shadow DOM
root.addEventListener("submit",e=>{
  if(!HUB_ON||!e.target||e.target.id!=="hub-say-f") return;
  e.preventDefault(); e.stopPropagation();
  const inp=$("hub-say");
  if(inp&&inp.value.trim()){const txt=inp.value; inp.value=""; walk3Live3dSend(txt);}
});

root.addEventListener("click",e=>{
  if(!HUB_ON) return;
  const tg=e.target;
  if(!tg||!tg.closest) return;

  const hc=tg.closest("[data-hubchip]");
  if(hc){
    e.stopPropagation();
    const txt=hc.getAttribute("data-hubchip")||"";
    if(txt) walk3Live3dSend(txt);
    return;
  }

  const cp=tg.closest("[data-hcoop]");
  if(cp){
    e.stopPropagation();
    walk3ActivityChoice(cp.getAttribute("data-hcoop"));
    return;
  }

  const dl=tg.closest("[data-hdlg]");
  if(dl){
    e.stopPropagation();
    const act=dl.getAttribute("data-hdlg");
    if(act==="close") walk3DlgClose();
    else if(act==="voice"&&HUB_DLG){
      if(typeof sayVoiceToggle==="function"){
        const on=sayVoiceToggle();
        dl.classList.toggle("on",on);
        dl.textContent=on?"🔊":"🔇";
        if(on&&HUB_DLG.line&&typeof saySpeak==="function") saySpeak(HUB_DLG.id,HUB_DLG.line);
      }
    }
    else if(act==="mic"&&HUB_DLG){
      if(typeof sayMicToggle==="function") sayMicToggle("hub-say",dl,txt=>walk3Live3dSend(txt));
    }
    else if(act==="banter"&&HUB_DLG){HUB_DLG.mode="banter"; walk3DlgRender();}
    else if(act==="live3d"&&HUB_DLG){HUB_DLG.mode="live3d"; walk3DlgRender();}
    else if(act==="follow"&&HUB_DLG){const id=HUB_DLG.id; walk3DlgClose(); walk3Follow(id);}
    else if(act==="full"&&HUB_DLG){const id=HUB_DLG.id; walk3Close(true); did1(()=>talkTo(id));}
    else if(act==="date"&&HUB_DLG){const id=HUB_DLG.id; walk3Close(true); did1(()=>{if(typeof runRelDate==="function") runRelDate(id); else talkTo(id);});}
    else if(act==="grudge"&&HUB_DLG){const id=HUB_DLG.id; walk3Quick(id,"grudge");}
    else if(act==="cta"&&HUB_DLG&&HUB_DLG.cta&&typeof HUB_DLG.cta.run==="function"){
      const fn=HUB_DLG.cta.run; HUB_DLG.cta=null; fn();
    }
    else if(act==="runplan"&&HUB_DLG){
      const pl=(typeof aiPlans==="function"?aiPlans():[]).find(x=>x.k===HUB_DLG.id);
      if(pl&&typeof sayRunPlan==="function") sayRunPlan(pl,{in3d:true});
    }
    else if(act&&act.startsWith("coop:")&&HUB_DLG) walk3DoActivity(HUB_DLG.id,act.slice(5));
    else if(act&&act.startsWith("rep:")) walk3BanterReply(act.slice(4));
    return;
  }

  const hw=tg.closest("[data-hwalk]");
  if(hw){
    e.stopPropagation();
    const [k,id]=String(hw.getAttribute("data-hwalk")||"").split(":");
    walk3DirToggle(false);
    if(k&&HS&&HS.hubWalkTo) HS.hubWalkTo(k,id);
    return;
  }

  const qb=tg.closest("[data-hq]");
  if(qb){
    e.stopPropagation();
    const act=qb.getAttribute("data-hq");
    if(act&&HS&&HS.hubAction) HS.hubAction(act);
    return;
  }

  const b=tg.closest("#hub-back,#hub-act,#hub-map,#hub-dir-x,#hub-comp,#hub-plan,#hub-pin");
  if(!b) return;
  e.stopPropagation();
  if(b.id==="hub-back") walk3Close();
  else if(b.id==="hub-pin"){if(HS&&typeof HS.pinOpen==="function") HS.pinOpen();}
  else if(b.id==="hub-map") walk3DirToggle();
  else if(b.id==="hub-dir-x") walk3DirToggle(false);
  else if(b.id==="hub-comp") walk3Follow(null);
  else if(b.id==="hub-plan") walk3PlanTap();
  else if(b.id==="hub-act"&&HS&&HS.hubAction) HS.hubAction();
});

{
  const padMove=e=>{
    if(!HUB_STK||e.pointerId!==HUB_STK.id) return;
    const dx=e.clientX-HUB_STK.cx, dy=e.clientY-HUB_STK.cy;
    const r=HUB_STK.r||42, d=Math.hypot(dx,dy), cld=Math.min(d,r);
    const ux=d>1?dx/d*(cld/r):0, uy=d>1?dy/d*(cld/r):0;
    const knob=$("hub-knob");
    if(knob) knob.style.transform=`translate(${(ux*r*.65).toFixed(1)}px,${(uy*r*.65).toFixed(1)}px)`;
    if(HS&&HS.hubStick) HS.hubStick(ux,uy,cld/r>.86);
  };
  const padEnd=e=>{
    if(!HUB_STK||e.pointerId!==HUB_STK.id) return;
    HUB_STK=null;
    const knob=$("hub-knob"); if(knob) knob.style.transform="";
    if(HS&&HS.hubStick) HS.hubStick(0,0,false);
  };
  root.addEventListener("pointerdown",e=>{
    if(!HUB_ON) return;
    const pad=e.target&&e.target.closest?e.target.closest("#hub-pad"):null;
    if(!pad) return;
    const rc=pad.getBoundingClientRect();
    HUB_STK={id:e.pointerId,cx:rc.left+rc.width/2,cy:rc.top+rc.height/2,r:rc.width/2};
    try{pad.setPointerCapture(e.pointerId);}catch(err){}
    padMove(e);
    e.preventDefault();
  });
  root.addEventListener("pointermove",padMove);
  root.addEventListener("pointerup",padEnd);
  root.addEventListener("pointercancel",padEnd);
}

if(typeof window!=="undefined"&&window.__tourTest){
  window.__hub3={
    walk3Ok,walk3Open,walk3Close,walk3Quick,walk3Spot,walk3SyncNear,walk3SyncPhone,
    walk3BoardData,walk3RivalSki,walk3TravelList,walk3Follow,walk3DirToggle,
    walk3BanterOpen,walk3BanterReply,walk3DlgClose,
    walk3DoActivity,walk3ActivityReady,walk3ActivityChoice,walk3OnInvite,walk3PlanTap,walk3Live3dSend,
    isOn:()=>HUB_ON,comp:()=>HUB_COMP
  };
}
// ---------- the public seam ----------
// Joined into tour.js at //@api. A walkable world (the app under app/, served at /n/) drives the story through this instead
// of the story's own Here and Map tabs: who is at a place, what can be done with a person or at a place, do it, pick a choice
// in the open scene, move, and be told when a scene has closed. Everything that changes the save goes through did1, exactly as
// a tap on the story's own buttons does, and is refused in the same cases (not loaded, busy, a scene already open). Nothing
// here is used by Plate One's own screen, so leaving it uncalled changes nothing.
const API={subs:{closed:[],change:[]},was:false,headless:false};
const apiCan=()=>!!(READY&&S&&S.made&&!BUSY&&!open());
const apiEmit=(ev,x)=>{for(const f of API.subs[ev].slice())try{f(x)}catch(e){}};
const apiState=()=>S?{town:S.c,at:S.at,day:S.dn,slot:slotId(S.sl),cash:S.cash,energy:S.en,open:open(),over:!!S.over}:null;
// Called after everything a tap does (see did1 in tour.js): a scene that was open and is not any more has closed.
apiPing=()=>{
  if(!S)return;
  const o=open();
  if(API.was&&!o)apiEmit("closed",apiState());
  API.was=o;apiEmit("change",apiState());
};
const apiSub=(ev,fn)=>{if(typeof fn!=="function")return()=>{};API.subs[ev].push(fn);return()=>{const i=API.subs[ev].indexOf(fn);if(i>=0)API.subs[ev].splice(i,1)}};
// With the story's own screen hidden, only its scene sheet, entry form and pop-ups are drawn, over whatever is behind.
{const st=document.createElement("style");st.textContent=`:host(.api-headless){background:transparent!important;pointer-events:none!important;overflow:visible!important}
:host(.api-headless) #app,:host(.api-headless) #tabs,:host(.api-headless) #kview,:host(.api-headless) #top,:host(.api-headless) #hub3{display:none!important}
:host(.api-headless) #sheet:not([hidden]),:host(.api-headless) #kmodal:not([hidden]),:host(.api-headless) #mk:not([hidden]),:host(.api-headless) #toasts{pointer-events:auto}`;root.appendChild(st)}
CITY.api={
  // True once the packs are loaded and a season has begun.
  ready:()=>!!(READY&&S&&S.made),
  state:apiState,
  // The ids of the people at a place now (the place you are at when none is given), and a person's name and mood.
  present:at=>S?HOOK.present(at||S.at):[],
  person:k=>P[k]&&S?{id:k,name:P[k].n,mood:pp(k).mood,at:HOOK.where(k),met:!!pp(k).met}:null,
  places:()=>Object.keys(L).map(id=>({id,name:L[id].n})),
  // What talking to this person would offer after the greeting, as labels; talkTo opens the greeting and the menu itself.
  talkMenu:k=>P[k]&&S?talkMenu(k).map((c,i)=>({i,label:c[0],disabled:!!c[2]})):[],
  chatsFor:k=>P[k]&&S?chatsFor(k).map(c=>({id:c.id,ask:HOOK.tok(c.ask,k)})):[],
  // What can be done at a place now: its jobs and the story scenes waiting there. doAct runs one by its index.
  placeActs:at=>S?apiPlaceActs(at).map((a,i)=>({i,label:a.label,sub:a.sub||"",ok:!!a.ok,hot:a.hot||0,id:a.id||null})):[],
  doAct(i,at){if(!apiCan())return false;const a=apiPlaceActs(at)[i];if(!a||!a.ok)return false;did1(a.fn);return true},
  talkTo(k){if(!apiCan()||!P[k])return false;did1(()=>talkTo(k));return true},
  playBeat(id){if(!apiCan())return false;const b=BEAT[id];if(!b)return false;did1(()=>playBeat(b));return true},
  go(x){if(!apiCan())return false;const was=S.at;did1(()=>go(x));return S.at!==was},
  // The scene that is open: its title and the choices on its last panel (empty while Next is still to be pressed).
  scene:()=>open()?{title:modal.cur?modal.cur[0]:"",more:typeof canNext==="function"&&canNext(),choices:(typeof canNext==="function"&&canNext())?[]:modal.ch.map((c,i)=>({i,label:c[0],disabled:!!c[2]}))}:null,
  // Moves the open scene on one panel, as Next does; false on its last panel, where pickChoice takes over.
  next(){if(!open()||typeof advance!=="function")return false;const r=advance();apiPing();return r},
  hasNext:()=>typeof canNext==="function"&&canNext(),
  // Picks a choice of the open scene, as a tap on its button does.
  pickChoice(i){
    if(!open())return false;const f=modal.ch[i];if(!f||f[2])return false;HOOK.shut();
    did1(()=>pickNow(f));return true;
  },
  // fn(state) each time a scene has closed with nothing following it; returns a function that stops the calls.
  onSceneClosed:fn=>apiSub("closed",fn),
  onChange:fn=>apiSub("change",fn),
  // Hides the story's own tabs and screen and leaves its scene sheet as an overlay; headless(false) puts them back.
  headless(on){API.headless=on!==false;host.classList.toggle("api-headless",API.headless);return API.headless},
  isHeadless:()=>API.headless,
  // ---------- what the world is doing back (gossip.js, conseq.js, branch.js) ----------
  // Read-only: each call builds a new copy, so nothing a caller does to the result reaches the save, and none of them
  // writes to it. null or empty before the packs are loaded.
  // The lane you committed to, the light bars, the hull description while it matches the ski, the story gate in play, the
  // districts closed to you, and whether the season has reached its ending.
  worldState(){
    if(!READY||!S)return null;const g=leg();
    return {faction:S.faction||null,heatBars:lightBars(),wantedDesc:S.desc&&descMatch()?descText():null,
      activeGate:typeof gateActive==="function"?gateActive():((S.cq||{}).gate)||null,
      lockedDistricts:apiDistricts().filter(d=>d.locked).map(d=>d.id),endingReady:!!S.over||!!(g&&g.kind==="epi")};
  },
  // The newest facts the town can see (public, or leaked), for a feed and ambient chatter. A town without crime shows
  // none about it.
  rumors(limit=10){
    if(!READY||!S)return [];
    const crim=crimeOk();
    return arr(S.rumors).filter(f=>!f.dead&&(!f.secret||f.leaked)&&(crim||!CRIMETAG.has(f.tag))).sort((a,b)=>b.at0-a.at0).slice(0,Math.max(0,limit))
      .map(f=>({id:f.id,tag:f.tag,text:rumText(f),actor:f.actor,target:f.target||null,where:f.where,day:f.day,slot:f.slot,leaked:!!f.leaked}));
  },
  // Open ultimatums and demands. A written ultimatum falls due at the end of its day and its price is a break.
  ultimatums(){
    if(!READY||!S)return [];
    return arr(S.ult).filter(u=>!u.done).map(u=>{const rec=arr(LN[u.k]&&LN[u.k].ult).find(x=>x.id===u.id)||{};
      return {id:u.id,who:u.k,label:u.kind==="demand"?u.label:rec.demand?HOOK.tok(rec.demand,u.k):"An ultimatum",dueDay:u.due,
        dueSlot:u.dueSl!=null?slotId(u.dueSl):"n",stakes:u.kind==="demand"?u.stake:"break"}});
  },
  // Who is not speaking to you: until a day, or for good (untilDay null), why, and the way back.
  lockouts(){
    const out={};if(!READY||!S)return out;
    for(const k in S.pp){const lk=lockOf(k);if(lk)out[k]={untilDay:lk.until,reason:lk.why,banned:!!lk.banned,amend:lk.amend&&typeof lk.amend==="object"?Object.assign({},lk.amend):lk.amend||null}}
    return out;
  },
  // The town by district: closed when every place in it is closed to you, how likely the patrol is there (0 to 3), who is
  // in it now, and its places. Until a pack names districts, each place is its own.
  districts:()=>!READY||!S?[]:apiDistricts(),
  // One district in detail: base fields plus its door state, crowd line and patrol risk.
  district(id){
    if(!READY||!S||!id)return null;
    const base=apiDistricts().find(d=>d.id===id);
    if(!base)return null;
    const D=(CITY0.districts||{})[id];
    if(!D)return Object.assign({},base,{door:null,crowd:null,risk:0});
    const ds=typeof dShutD==="function"?dShutD(id):null,gt=D.gate||null;
    const door=gt?{shut:!!ds,why:ds?ds.why:null,invite:typeof hasInvite==="function"?hasInvite(id):false,at:gt.at?arr(gt.at).slice():null}:null;
    const crowd=D.crowd?(D.crowd[slotId(S.sl)]||null):null;
    return Object.assign({},base,{door,crowd,risk:D.risk||0});
  },
  // Branching state: lane, decided/open gates, ending, live district invites, and rival race forks.
  branch(){
    if(!READY||!S)return null;
    const gates={};
    for(const [g,rec] of Object.entries(S.gates||{})){
      if(!rec)continue;
      const o={route:rec.r||null};
      if(rec.st)o.st=rec.st;
      if(rec.blood)o.blood=rec.blood;
      if(rec.c)o.culprit=rec.c;
      if(rec.ev)o.evidence=true;
      if(rec.holder)o.holder=rec.holder;
      if(rec.with)o.with=rec.with;
      if(rec.sub)o.sub=rec.sub;
      if(rec.dn!=null)o.dn=rec.dn;
      if(rec.leg)o.leg=rec.leg;
      gates[g]=o;
    }
    const b=S.br||{},inv=b.inv||{};
    const invites=Object.keys(inv).filter(d=>inv[d]!=null&&inv[d]>=S.li);
    const forks={};
    for(const [k,v] of Object.entries(b.rv||{}))if(v)forks[k]={last:v.last||null,w:v.w||0,l:v.l||0,d:v.d||0};
    const end=HOOK.endingInfo?HOOK.endingInfo(false):null;
    return {faction:S.faction||null,gates,ending:end?Object.assign({},end):null,invites,forks};
  }
};
function apiPlaceActs(at){
  const p=at||S.at,list=placeActs(p);
  return p!==S.at&&HOOK.dShut(p)?list.filter(a=>a.id):list;
}
function apiDistricts(){
  const bars=lightBars(),hot=descMatch()?1:0,D=CITY0&&CITY0.districts;
  if(D&&typeof D==="object"&&Object.keys(D).length){
    return Object.keys(D).map(d=>{
      const ps=Object.keys(L).filter(id=>L[id]&&L[id].district===d);
      const ds=typeof dShutD==="function"?dShutD(d):null;
      const bans=ps.map(banAt),allBan=ps.length>0&&bans.every(Boolean),locked=!!ds||allBan;
      const b=bans.find(Boolean),who=b&&b.by&&P[b.by]?P[b.by].n:"";
      const lockReason=ds?ds.why:allBan?(who?who+"'s word":"House rules"):null;
      const wet=ps.some(id=>arr(L[id].roles).some(x=>x==="water"||x==="pits"));
      const baseRisk=wet?Math.min(3,bars+hot):Math.max(0,bars-2);
      const heatRisk=Math.min(3,baseRisk+(bars>=1?(D[d].risk||0):0));
      return {id:d,name:D[d].n||d,locked,lockReason,heatRisk,present:[...new Set(ps.flatMap(id=>HOOK.present(id)))],places:ps.slice()};
    });
  }
  const m={};
  for(const id in L){const d=districtOf(id);(m[d]||(m[d]=[])).push(id)}
  return Object.keys(m).map(d=>{
    const ps=m[d],bans=ps.map(banAt),locked=bans.every(Boolean),b=bans.find(Boolean),who=b&&b.by&&P[b.by]?P[b.by].n:"";
    const wet=ps.some(id=>arr(L[id].roles).some(x=>x==="water"||x==="pits"));
    return {id:d,name:((CITY0.districts||{})[d]||{}).n||(L[d]&&L[d].n)||d,locked,lockReason:locked?(who?who+"'s word":"House rules"):null,
      heatRisk:wet?Math.min(3,bars+hot):Math.max(0,bars-2),present:[...new Set(ps.flatMap(id=>HOOK.present(id)))],places:ps.slice()};
  });
}
// ---------- the walkable city ----------
// Joined into tour.js at //@town. The 3D Miami (the app under app/, built to /n/) is a view of this story, not a story of
// its own: it runs in a frame under the story's screen, asks CITY.town who is where and what is going on, and sends every
// tap back here, so there is one save, one wallet, one calendar and one set of people. While it is up the Here tab is the
// 3D place with a strip at its foot; Map, Tour, People, You, the phone and the scenes are the story's own, over it.
//
// Four sets stand for the places that have one (TOWNSET); anywhere else Here is the photograph as before, and the frame is
// hidden and stops drawing. The frame is taken off the page while the racing has the screen, because a phone cannot hold
// both, and is put back after. Your choice of view is a per-device convenience (tour.view3d).
const TOWNSET={basin:["basin","bay7","window","floodgate"],sandbar:["dock"],stiltsville:["stilt","stilts"]};
const TOWN={on:false,frame:null,up:false,seen:false,loc:"",comp:null,at0:-1,panel:false,full:false,bodies:{},guests:[],look:null,see:false,t:0,sig:""};
const townSetOf=at=>Object.keys(TOWNSET).find(l=>TOWNSET[l].includes(at))||"";
const townWant=()=>TOWN.on&&!!S&&S.made&&!S.over&&S.c==="mia"&&!!townSetOf(S.at);
const townHere=()=>townWant()&&!BUSY&&TAB==="here"&&!host.hidden;
const townLive=()=>TOWN.up&&townWant();
const townOk=at=>!!S&&S.c==="mia"&&!!townSetOf(at||S.at)&&!!(HS&&typeof HS.hub==="function");
// Walking somewhere in 3D: Miami is this, the race towns' paddocks are the older dock in hub.js.
const canWalk3=()=>S.c==="mia"?townOk():walk3Ok(S.at);
const walkWith=k=>S.c==="mia"?townOpen(k):walk3Open(k);
// The first of a set's places that is open to you, and the way into 3D from a place in Miami that has no set: the Basin's.
const townDoor=loc=>arr(TOWNSET[loc]).find(x=>L[x]&&!HOOK.dShut(x)&&!(typeof banAt==="function"&&banAt(x)))||"";
const townWay=()=>S.c==="mia"&&!townSetOf(S.at)&&HS&&typeof HS.hub==="function"?townDoor("basin"):"";
// Whether someone has a body in 3D that is theirs: a person whose casting you chose the other way has only their face.
const townBody=k=>{const g=TOWN.bodies[k],q=P[k];if(!g||!q)return false;
  const c=(typeof castOfK==="function"&&castOfK(k))||(q.g==="he"?"m":q.g==="she"?"w":"");return !c||c===g};
const townBeat=k=>placeActs(HOOK.where(k)||S.at).find(a=>a.id&&BEAT[a.id]&&BEAT[a.id].k===k&&a.ok);

function townOpen(k){
  if(!S||S.over||!townOk())return false;
  TOWN.on=true;store("tour.view3d","1");TAB="here";TOWN.panel=false;
  if(k&&P[k])townFollow(k);
  townSync();return true;
}
function townClose(){TOWN.on=false;TOWN.panel=false;store("tour.view3d","0");townSync();HOOK.render()}
// Someone walks with you until the hour changes or you leave them. Someone not speaking to you does not come.
function townFollow(k){
  if(!k){TOWN.comp=null;return true}
  if(!P[k]||!pp(k).met||standK(k)<0||!townBody(k))return false;
  pp(k).cx=S.dn;TOWN.comp=k;TOWN.at0=now();return true;
}
// The frame is made the first time it is wanted and dropped when the racing (or free play) takes the screen.
function townSync(){
  if(TOWN.comp&&(TOWN.at0!==now()||HOOK.lockOf(TOWN.comp)))TOWN.comp=null;
  if(!open()){TOWN.guests=[];TOWN.look=null;TOWN.see=false}
  const want=townWant()&&!host.hidden;
  if(want&&!TOWN.frame){
    const f=document.createElement("iframe");f.id="town3";f.title="Miami";f.setAttribute("allow","autoplay");
    f.style.cssText="position:fixed;inset:0;width:100%;height:100%;border:0;z-index:19;background:#071824";
    f.src="/n/?city=1";document.body.appendChild(f);TOWN.frame=f;TOWN.up=false;TOWN.sig="";
    clearTimeout(TOWN.t);TOWN.t=setTimeout(()=>{if(TOWN.frame===f&&!TOWN.up){townDrop();TOWN.on=false;log("3D Miami did not load. Check the signal and try again.");HOOK.render()}},60000);
  }
  if(!want&&TOWN.frame&&host.hidden)townDrop();
  const live=townLive()&&townHere();
  host.classList.toggle("town3d",live);host.classList.toggle("town3full",live&&TOWN.full);host.classList.toggle("t3talk",live&&TOWN.see);
  if(TOWN.frame){TOWN.frame.style.visibility=live?"visible":"hidden";try{const w=TOWN.frame.contentWindow;if(TOWN.up&&w&&w.__town)w.__town.sync()}catch(e){}}
}
function townDrop(){if(TOWN.frame)TOWN.frame.remove();TOWN.frame=null;TOWN.up=false;TOWN.full=false;clearTimeout(TOWN.t)}
if(typeof MutationObserver==="function")new MutationObserver(()=>townSync()).observe(host,{attributes:true,attributeFilter:["hidden"]});

// A scene set where you stand, with everyone in it able to stand there in 3D, is played in front of the 3D place instead
// of the drawn stand-in or the empty place photo. A panel with a photograph of its own keeps it.
function townSees(pn,pic,sp){
  TOWN.see=false;TOWN.guests=[];TOWN.look=null;
  if(!townLive()||!townHere()||!pic.chips||(pn.kind||"photo")!=="photo"||(HOOK.resolve(pn.bg)||pn.bg)!==S.at)return false;
  const who=arr(pn.who).filter(w=>w&&P[w[0]]).map(w=>w[0]);
  if(!who.length||!who.every(townBody))return false;
  TOWN.see=true;TOWN.guests=who;TOWN.look=sp&&who.includes(sp)?sp:who[0];return true;
}

// The strip at the foot of the 3D place: what is next, and everything there is to do here that is not a person in view.
function townView(body){
  const n=placeActs(S.at).filter(a=>a.hot>=2).length+S.inbox.length;
  return `<div class="t3bar"><button type="button" class="t3next" data-x="${xa(()=>{TOWN.panel=!TOWN.panel})}" aria-expanded="${TOWN.panel}" aria-label="What there is to do at ${esc(L[S.at].n)}">`+
    `<span><small>${esc(L[S.at].n)}</small><b id="next">${esc(nextLine())}</b></span><em>${TOWN.panel?"Close":"To do"}${n&&!TOWN.panel?`<i class="badge">${n}</i>`:""}</em></button></div>`+
    (TOWN.panel?`<div class="t3sheet">${body()}<button type="button" class="alt" id="t3off" data-x="${xa(()=>townClose())}">Leave 3D</button></div>`:"");
}
{const st=document.createElement("style");st.textContent=`:host(.town3d){background:none!important;pointer-events:none;overflow:hidden}
:host(.town3d) .story{background:none;pointer-events:none}
:host(.town3d) .top,:host(.town3d) .tabs,:host(.town3d) .t3bar,:host(.town3d) .t3sheet,:host(.town3d) .sheet,:host(.town3d) .phonev,:host(.town3d) .kmodal{pointer-events:auto}
:host(.town3d) .main{pointer-events:none;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;padding:0 10px 8px}
:host(.town3d) #tabv{display:flex;flex-direction:column-reverse;gap:8px;min-height:0;max-height:100%}
:host(.town3full) .story{display:none}
.t3next{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;margin:0;padding:8px 14px;text-align:left;border:1px solid #ffffff26;border-radius:14px;background:#080c10ee}
.t3next span{min-width:0}.t3next small{display:block;color:var(--mute);font:600 12px Archivo,sans-serif}
.t3next b{display:block;font:700 14px/1.25 Archivo,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t3next em{position:relative;flex:none;padding:9px 12px;border-radius:10px;background:var(--accent);color:#140b04;font:800 13px/1 Archivo,sans-serif;font-style:normal}
.t3bar{flex:none}
.t3sheet{overflow-y:auto;overscroll-behavior:contain;min-height:0;padding:12px;border:1px solid #ffffff26;border-radius:16px;background:#0b1014f5}
.t3sheet .alt{margin:12px 0 0}
.sheet.see3d{background:linear-gradient(#0000 38%,#05080bf2 62%)}
:host(.t3talk) .t3bar,:host(.t3talk) .tabs{visibility:hidden}
.sheet.see3d .cpic{background:none}.sheet.see3d .cpic .layer,.sheet.see3d .cpic .chips{display:none}`;root.appendChild(st)}

const townPx=el=>{const r=el&&el.getBoundingClientRect?el.getBoundingClientRect():null;return r||{top:0,bottom:0,height:0}};
CITY.town={
  // The app has loaded: which people it has a body for ({id:"m"|"w"}).
  ready(bodies){TOWN.bodies=bodies||{};TOWN.up=true;clearTimeout(TOWN.t);HOOK.render();return true},
  // Everything the 3D place shows, worked out from the save each time it is asked for. Changing the copy changes nothing.
  scene(){
    if(!S)return null;
    const loc=townSetOf(S.at)||"basin",places={},people=[];
    for(const at of TOWNSET[loc])if(L[at]&&!HOOK.dShut(at))places[at]=L[at].n;
    const add=(k,at)=>{
      if(!townBody(k)||people.some(p=>p.id===k))return;
      const beat=townBeat(k),q=P[k],lk=HOOK.lockOf(k),chat=!lk&&chatsFor(k).length>0;
      people.push({id:k,name:q.n,role:HOOK.tok(String(q.role||""),k).replace(/\.$/,""),at,cold:!!lk,met:!!pp(k).met,beat:beat?beat.label:null,chat,
        banter:lk?[]:walk3BanterLinesFor(k,q).map(x=>x.replace(/^"|"$/g,""))});
    };
    for(const at in places)for(const k of HOOK.present(at))add(k,at);
    if(TOWN.comp)add(TOWN.comp,S.at);
    for(const k of TOWN.guests)add(k,S.at);
    const top=root.querySelector(".top"),strip=root.querySelector(".t3bar"),tabs=root.querySelector(".tabs"),vh=window.innerHeight,t=townPx(strip).top||townPx(tabs).top||vh;
    const wins=Object.values(S.res||{}).filter(r=>r&&r.p===1).length;
    return {loc,at:S.at,day:S.dn,slot:slotId(S.sl),places,people,comp:TOWN.comp,look:TOWN.look,seen:townHere()&&(!open()||TOWN.see),busy:open()||BUSY>0||TOWN.panel,
      num:S.me&&S.me.num||40,hero:/^f/.test(String(S.me&&S.me.avatar||""))?"w":"m",wear:Math.round(S.wear||0),wins,
      top:Math.round(townPx(top).bottom),bottom:Math.max(0,Math.round(vh-t)),snd:sndOn()};
  },
  // A tap on someone: the story scene they are waiting with, else a word with them. They may be a few steps away, at
  // another place in the same set, so you go there first, and the street may have something to say about that.
  talk(k){
    if(!apiCan()||!P[k])return false;
    did1(()=>{const at=HOOK.where(k);if(at&&at!==S.at&&k!==TOWN.comp&&townSetOf(at)===townSetOf(S.at)){go(at);if(open()||S.at!==at)return}
      const b=townBeat(k);if(b)b.fn();else talkTo(k)});
    return true;
  },
  // Walking into another place of the same set moves you there, as a tap on the map would.
  walk(at){if(!apiCan()||S.at===at||townSetOf(at)!==townSetOf(S.at)||HOOK.dShut(at))return false;did1(()=>go(at));return S.at===at},
  // Riding to another set: the first of its places that is open to you.
  ride(loc){
    if(!apiCan()||S.c!=="mia")return false;
    if(townSetOf(S.at)===loc)return true;
    const at=townDoor(loc);if(!at)return false;
    did1(()=>go(at));return S.at===at;
  },
  follow(k){if(!apiCan())return false;const r=townFollow(k);townSync();return r},
  ski(){if(!apiCan())return false;did1(()=>wSkiMenu("hub"));return true},
  rest(){if(!apiCan())return false;did1(()=>rest());return true},
  panel(){if(!apiCan())return false;TOWN.panel=true;HOOK.render();return true},
  map(){if(!apiCan())return false;TAB="map";HOOK.render();return true},
  // The bay and a free race are the app's own screens: the story's bars step aside for them.
  full(on){TOWN.full=!!on;townSync()},
  open:k=>townOpen(k),close:()=>townClose()
};
TOWN.on=load("tour.view3d")==="1";
// A link to 3D Miami (/n/ sends everyone here) turns the view on for this device.
if(/[?&]go=3d\b/.test(location.search)){TOWN.on=true;try{history.replaceState(null,"",location.pathname)}catch(e){}}
{const r0=HOOK.render;HOOK.render=()=>{r0();townSync()}}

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
