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
