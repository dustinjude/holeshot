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
