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
  placeActs:at=>S?placeActs(at||S.at).map((a,i)=>({i,label:a.label,sub:a.sub||"",ok:!!a.ok,hot:a.hot||0,id:a.id||null})):[],
  doAct(i,at){if(!apiCan())return false;const a=placeActs(at||S.at)[i];if(!a||!a.ok)return false;did1(a.fn);return true},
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
  // ---------- what the world is doing back (gossip.js, conseq.js) ----------
  // Read-only: each call builds a new copy, so nothing a caller does to the result reaches the save, and none of them
  // writes to it. null or empty before the packs are loaded.
  // The lane you committed to, the light bars, the hull description while it matches the ski, the story gate in play, the
  // districts closed to you, and whether the season has reached its ending.
  worldState(){
    if(!READY||!S)return null;const g=leg();
    return {faction:S.faction||null,heatBars:lightBars(),wantedDesc:S.desc&&descMatch()?descText():null,activeGate:((S.cq||{}).gate)||null,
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
  districts:()=>!READY||!S?[]:apiDistricts()
};
function apiDistricts(){
  const m={},bars=lightBars(),hot=descMatch()?1:0;
  for(const id in L){const d=districtOf(id);(m[d]||(m[d]=[])).push(id)}
  return Object.keys(m).map(d=>{
    const ps=m[d],bans=ps.map(banAt),locked=bans.every(Boolean),b=bans.find(Boolean),who=b&&b.by&&P[b.by]?P[b.by].n:"";
    const wet=ps.some(id=>arr(L[id].roles).some(x=>x==="water"||x==="pits"));
    return {id:d,name:((CITY0.districts||{})[d]||{}).n||(L[d]&&L[d].n)||d,locked,lockReason:locked?(who?who+"'s word":"House rules"):null,
      heatRisk:wet?Math.min(3,bars+hot):Math.max(0,bars-2),present:[...new Set(ps.flatMap(id=>HOOK.present(id)))],places:ps.slice()};
  });
}
