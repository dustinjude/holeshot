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
