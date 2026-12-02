// ---------- in your own words ----------
// Joined into tour.js at //@talk (docs/tour/tech.md 4.15, §7 K8). "Say something in your own words" in a conversation: the
// line goes to /api/tour-talk (netlify/functions/tour-talk.mts), Claude writes the reply in character, and it comes back as
// {say, bond, trust, mood, note}, which lands through the kernel's FX (b, t, mood, mem), clamped again here. The written
// choices stay one tap away, and are all there is when live lines cannot be had.
//
// What is sent: the pack and the person, the line typed, the casting met, the place (12 characters), the hour and the day,
// the person's mood, stage, bond, trust, how much they have told you, what they remember and the last few lines of this
// conversation, and, only for someone who can be romanced (romOk: 25 or older, not young, not shielded), the romance state,
// spark as a tell and jealousy. Nothing about the player: no name, no number. Nothing is sent before the 18+ answer.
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
const saidK=k=>{const d=said();return d.pp[k]||(d.pp[k]={n:0,b:0,t:0})};
// The visit: the same person in the same slot. Leaving and coming back in the slot continues it.
function visit(k){const id=k+":"+now();if(!SAY.v||SAY.v.id!==id)SAY.v={id,k,hist:[],n:0};return SAY.v}
const sayLeft=k=>Math.min(SAY.visit-visit(k).n,SAY.day-said().n,SAY.person-saidK(k).n);
const sayRemote=(k,o)=>o&&o.remote!=null?!!o.remote:HOOK.where(k)!==S.at;
// The panel: the place (or the phone) with the person's face, the words over it.
const sayPanel=(k,remote)=>({kind:"card",bg:remote?"black":S.at,who:[[k,pp(k).mood]]});

function sayOpen(k,o){
  if(!P[k])return;
  const v=visit(k),q=P[k],p=pp(k),left=sayLeft(k),remote=sayRemote(k,o);v.remote=remote;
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
  ch.push(["Leave it there",()=>sayBye(k)],["Back to written choices",()=>sayBack(k)]);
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

// The body: short fields only, as tour-talk.mts reads them.
function sayBody(k,t,remote){
  const q=P[k],p=pp(k),v=visit(k),love=typeof romOk==="function"&&romOk(k);
  const place=(L[S.at]&&L[S.at].n)||S.at||"";
  const b={c:q.c,who:k,say:t,at:(place.length<=12?place:S.at||"").slice(0,12),hour:hourNow(),day:Math.max(1,S.dn-dnOf((legs()[0]||{}).from||"2026-11-01")+1),
    mood:p.mood,stage:stage(k),know:p.know|0,bond:Math.round(p.b),trust:Math.round(p.t),wo:Math.round(p.wo||0),
    mem:arr(p.mem).slice(0,4).map(m=>String(m).slice(0,90)),hist:v.hist.slice(-6).map(h=>({r:h.r,t:h.t.slice(0,240)})),remote};
  const c=q.cast?castOfK(k):null;if(c)b.cast=c;
  // Romance goes only with someone who can be romanced; for the young and the shielded nothing of it is sent.
  if(love){const tell=typeof sparkTell==="function"?sparkTell(k):"";
    b.state=p.st|0;b.spark=tell==="Cooling"?"cooling":String([80,60,40,20].find(n=>(p.sp||0)>=n)||0);b.jl=Math.round(p.jl||0)}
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
  const lim=(x,sum)=>cl(cl(Math.round(+x)||0,-3,3),-SAY.cap-sum,SAY.cap-sum),gb=lim(o.bond,dk.b),gt=lim(o.trust,dk.t);
  dk.b+=gb;dk.t+=gt;
  const fx={};if(gb)fx.b=gb;if(gt)fx.t=gt;
  if(["up","flat","down","cold"].includes(o.mood))fx.mood=o.mood;
  const note=String(o.note||"").replace(/[\u0000-\u001f\u007f<>]/g," ").replace(/\s+/g," ").trim().slice(0,90);if(note)fx.mem=note;
  const a=snap();
  fxDo(k,fx);
  if(v.hist.length===0)xp("charm");
  v.hist.push({r:"me",t},{r:"them",t:say});v.hist=v.hist.slice(-8);
  log(q.n+": "+say);blog(q.n+": "+say);
  HOOK.shut();sayOpen(k,{remote:v.remote});render();HOOK.toast(deltas(a,snap()));
}
function sayFail(k,st){
  const v=visit(k);HOOK.shut();
  const why=st===429?"Too many lines too fast. Give it a minute.":SAY.off?"Live dialogue is switched off right now.":"Live dialogue is unavailable right now.";
  modal(P[k].n,`<p class="cap" role="status">${esc(why)} You can keep talking with the written choices.</p>`,
    [["Back to written choices",()=>sayBack(k)],["Leave it there",()=>sayBye(k)]],0,sayPanel(k,!!v.remote));
}
// Back to the menu, the conversation goes on. Leaving after live lines spends the slot, as a chat does; leaving before
// saying anything does not.
function sayBack(k){
  const v=visit(k),m=talkMenu(k).map(c=>c[0]==="Leave"&&v.n?["Leave",()=>sayBye(k)]:c);
  modal(P[k].n,"",m,0,{bg:v.remote?"black":S.at,who:[[k,pp(k).mood]]});
}
function sayBye(k){const v=visit(k);if(v.n&&!v.spent){v.spent=1;afterScene(1)}}

if(window.__tourTest)window.__k8=Object.assign(window.__k8||{},{SAY,sayBody,sayOpen,said,visit,sayLeft});
