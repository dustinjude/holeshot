// ---------- in your own words ----------
// Joined into tour.js at //@talk (docs/tour/tech.md 4.15, §7 K8). "Say something in your own words" in a conversation: the
// line goes to /api/tour-talk (netlify/functions/tour-talk.mts), Gemini 4 Neon writes the reply in character, and it comes
// back as {say, bond, trust, mood, note}, which lands through the kernel's FX (b, t, mood, mem), clamped again here. The
// written choices stay one tap away, and are all there is when live lines cannot be had.
//
// What is sent: the pack and the person, the line typed, the casting met, the place (12 characters), the current town (for
// travellers), the hour and day, the person's mood, stage, bond, trust, how much they have told you, what they remember, the
// last few lines of this conversation, optional compact race/rivalry/relationship signals once active, and—only for someone
// who can be romanced (romOk: 25 or older, not young, not shielded)—romance state, spark as a tell and jealousy. Nothing
// about the player: no name, no number. Nothing is sent before the 18+ answer.
//
// Caps: a visit (one person, one slot) takes 6 lines, a day 30, one person 10 a day; what a day of talk can move one person's
// bond or trust is ±6 in all, so flattery cannot be farmed. The day's counts live in S.said.
// When it cannot be had: offline, or switched off on the server (503 "off", or 403/404: no such function here) for the rest
// of the session, or after a 429 for a minute. The option is then not offered at all (HOOK.talk is null).
const SAY={url:"/api/tour-talk",visit:6,day:30,person:10,cap:6,wait:15000,off:0,until:0,seq:0,v:null,now:()=>Date.now()};
const sayOn=()=>!SAY.off&&SAY.now()>=SAY.until&&adult()&&typeof fetch==="function"&&globalThis.navigator?.onLine!==false;
Object.defineProperty(HOOK,"talk",{configurable:true,enumerable:true,get:()=>sayOn()?sayOpen:null,set:()=>{}});

// Today's counts: {dn, n (lines today), pp:{k:{n, b, t}}}.
function said(){if(!S.said||S.said.dn!==S.dn)S.said={dn:S.dn,n:0,pp:{}};return S.said}
const saidK=k=>{const d=said();return d.pp[k]||(d.pp[k]={n:0,b:0,t:0,sp:0})};
// The visit: the same person in the same slot. Leaving and coming back in the slot continues it.
function visit(k){const id=k+":"+now();if(!SAY.v||SAY.v.id!==id)SAY.v={id,k,hist:[],n:0};return SAY.v}
const sayLeft=k=>{const id=k+":"+now(),vn=SAY.v&&SAY.v.id===id?SAY.v.n:0;return Math.min(SAY.visit-vn,SAY.day-said().n,SAY.person-saidK(k).n)};
const sayRemote=(k,o)=>o&&o.remote!=null?!!o.remote:HOOK.where(k)!==S.at;
// The panel: the place (or the phone) with the person's face, the words over it.
const sayPanel=(k,remote)=>({kind:"card",bg:remote?"black":S.at,who:[[k,pp(k).mood]]});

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
  if(left>0&&sayOn()){
    x+=`<label class="sayl" for="say">${remote?"On the phone with ":"Say something to "}${esc(q.n)}</label>`+
      `<input id="say" class="sayin" type="text" maxlength="200" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" aria-describedby="say-note">`+
      `<p class="fine" id="say-note">An AI model reads what you type and writes ${esc(q.n)}'s reply. Keep it in the story; leave out anything personal.</p>`;
    // Say it waits for words: a tap with nothing typed would only redraw this.
    ch.push(["Say it",()=>saySend(k),true]);
  }else x+=`<p class="cap">${esc(q.n)} has said enough for now.</p>`;
  ch.push(["Leave it there",()=>sayBye(k)]);
  if(!v.owe)ch.push(["Back to written choices",()=>sayBack(k)]);
  modal(q.n,x,ch,0,sayPanel(k,remote));
}
// Typing turns Say it on; Enter sends.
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
// The reply lands: shown escaped, its numbers clamped (−3 to 3 a line, ±6 a day per person), applied through FX.
function sayLand(k,t,o){
  const q=P[k],v=visit(k),say=String(o&&o.say||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,420);
  if(!say||S.over)return sayFail(k,0);
  if(o.crisis){HOOK.shut();modal("A moment out of the game",`<p>${esc(say)}</p>`,[["Back to the game",()=>sayOpen(k,{remote:v.remote})]]);return}
  const d=said(),dk=saidK(k);d.n++;dk.n++;v.n++;
  const lim=(x,sum,lo=-3,hi=3)=>cl(cl(Math.round(+x)||0,lo,hi),-SAY.cap-sum,SAY.cap-sum);
  const gb=lim(o.bond,dk.b),gt=lim(o.trust,dk.t);
  const love=typeof romOk==="function"&&romOk(k);
  const gsp=love&&o.spark?lim(o.spark,dk.sp||0,-2,3):0;
  dk.b+=gb;dk.t+=gt;dk.sp=(dk.sp||0)+gsp;
  const fx={};if(gb)fx.b=gb;if(gt)fx.t=gt;if(gsp)fx.sp=gsp;
  if(["up","flat","down","cold"].includes(o.mood))fx.mood=o.mood;
  const note=String(o.note||"").replace(/[\u0000-\u001f\u007f<>]/g," ").replace(/\s+/g," ").trim().slice(0,90);
  if(note&&!arr(pp(k).mem).some(m=>String(m).toLowerCase()===note.toLowerCase()))fx.mem=note;
  const a=snap(),spBefore=typeof sparkTell==="function"?sparkTell(k):"";
  pp(k).cx=S.dn;
  fxDo(k,fx);
  if(v.n===1)xp("charm");
  v.hist.push({r:"me",t},{r:"them",t:say});v.hist=v.hist.slice(-8);
  log(q.n+": "+say);blog(q.n+": "+say);
  const spAfter=love&&typeof sparkTell==="function"?sparkTell(k):"";
  const ds=deltas(a,snap());
  if(gsp>0&&spAfter&&spAfter!==spBefore)ds.push(q.n+": "+spAfter);
  HOOK.shut();sayOpen(k,{remote:v.remote});render();HOOK.toast(ds);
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
  const v=visit(k),m=talkMenu(k).map(c=>c[0]==="Leave"&&(v.n||v.owe)?["Leave",()=>sayBye(k)]:c);
  modal(P[k].n,"",m,0,{bg:v.remote?"black":S.at,who:[[k,pp(k).mood]]});
}
function sayBye(k){const v=visit(k);if((v.n||v.owe)&&!v.spent){v.spent=1;afterScene(1)}}

if(window.__tourTest)window.__k8=Object.assign(window.__k8||{},{SAY,sayBody,sayOpen,said,visit,sayLeft});
