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
