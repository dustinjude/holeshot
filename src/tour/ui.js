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
