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
// Pictures: photo.js (P3) plugs in HOOK.artHas(key), HOOK.artMay(key), HOOK.artImg(key, cls) and HOOK.want(panel, i);
// until then every panel shows its drawn stand-in from kinds.js.

HOOK.artHas=HOOK.artHas||(()=>false);
HOOK.artMay=HOOK.artMay||(()=>false);
HOOK.artImg=HOOK.artImg||(()=>"");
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

// The picture of a panel, as {key, html, pend}: key names what is shown (so two panels of the same shot keep the same
// picture and its push-in), pend the photograph still on its way.
const pickKey=(v,ck)=>typeof v==="string"?v:v&&typeof v==="object"?v[ck]||null:null;
function placePic(x,light){
  const b=typeof HOOK.bg==="function"?HOOK.bg(x):null,p=b&&b.pic;
  if(!p)return null;
  if(typeof p==="string")return p;
  return p[light]||(light==="dim"?p.night:null)||p.day||p.flat||null;
}
const DRAWN=new Set(["phone","ring","vc","black","card"]);
function panelPic(pn){
  const kind=pn.kind||"photo",light=lightOf(pn),ck=castKey(pn.who);
  let pend="";
  const tryKey=key=>{if(!key)return "";if(HOOK.artHas(key))return key;if(!pend&&HOOK.artMay(key))pend=key;return ""};
  if(!DRAWN.has(kind)){
    // a photo panel: its own picture for this casting, else this casting's establishing shot, else the place photo with
    // face chips (S10); an insert, the kiss and the morning have their own keys; else the drawn stand-in
    const own=tryKey(pickKey(pn.pic,ck))||tryKey(pickKey(pn.alt,ck))||(kind==="insert"&&pn.insert?tryKey("tr-i-"+pn.insert):"");
    if(own)return {key:own,html:HOOK.artImg(own,"pic"),pend:"",chips:false};
    if(kind==="photo"&&pn.bg&&pn.bg!=="black"){const pl=tryKey(placePic(pn.bg,light));
      if(pl)return {key:pl,html:HOOK.artImg(pl,"pic"),pend,chips:true}}
  }
  const key="d:"+kind+":"+(pn.bg||"")+":"+light+":"+(pn.insert||"")+(DRAWN.has(kind)||kind==="kiss"?":"+arr(pn.who).map(w=>w&&w[0]).join(","):"");
  return {key,html:drawPanel(pn,light),pend,chips:(kind==="photo"||kind==="pov")&&pn.bg!=="black"};
}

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
  // the others in frame go on the slate only when the picture does not already carry their chips
  const others=pic.chips||kind==="black"||pn.bg==="black"?[]:who.filter(q=>q[0]!==sp);
  const slate=`<div class="slate"><b>${esc(sp?sayName(sp):"")}</b>${sp&&P[sp]?`<i class="mc" style="--mc:${MOODC[spm]||MOODC.flat}" title="${esc(spm)}"></i>`:""}`+
    `<span class="sl-at">${esc(kind==="photo"&&pn.bg&&pn.bg!=="black"?placeName(pn.bg):"")}</span><span class="sl-who">${others.map(q=>faceStub(q[0],q[1],24)).join("")}</span></div>`;
  let words="";
  if(w){const t2=[];if(w.cap)t2.push(`<p class="cap">${esc(w.cap)}</p>`);
    w.say.forEach(([k2,line],i)=>t2.push(`<p class="say${k2==="you"?" me":""}">${i&&k2!==sp?`<b>${esc(sayName(k2))}</b> `:""}${esc(line)}</p>`));words=t2.join("")}
  else words=x||"";
  if(pn.rows)words+=`<dl class="rows">${arr(pn.rows).map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>`;
  const inPic=kind==="card"||kind==="black";
  const chips=pic.chips&&who.length?`<div class="chips n${who.length}">${who.slice(0,3).map(([k2,md])=>`<span>${faceStub(k2,md||"flat",58)}<b>${esc(P[k2].n)}</b></span>`).join("")}</div>`:"";
  const nch=ch.length;
  m.className=`sheet cine full k-${kind}${nch>3?" more":""}`;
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
  SH={t,o:pn,cu,nch};
  m.hidden=false;
  if(w&&(w.cap||w.say.length))blog([...(w.cap?[w.cap]:[]),...w.say.map(([k2,l])=>sayName(k2)+": "+l)].join(" "));
  if(kind==="ring")snd("ring");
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
// The caption band has a fixed height (two lines at 17 pt). Words that do not fit there take a smaller size, then a
// smaller one that fits three short lines, and only then are clamped; the backlog keeps every word.
function fitWords(b){
  if(!b||!b.textContent.trim())return;
  for(const c of ["","f1","f2"]){b.className="words cband"+(c?" "+c:"");if(b.scrollHeight<=b.clientHeight+1)return}
  b.classList.add("clip");
}

// A picture made while its panel is open dissolves in over the drawing (tech 4.11, picLate).
HOOK.picLate=key=>{
  const m=sheetEl();if(!m||m.hidden)return;const c=m.querySelector(".cpic[data-pend]");
  if(!c||c.dataset.pend!==key||!HOOK.artHas(key))return;
  c.removeAttribute("data-pend");
  const old=c.querySelector(".layer:not(.old)"),lay=document.createElement("div");
  lay.className="layer in";lay.dataset.key=key;lay.innerHTML=HOOK.artImg(key,"pic");c.prepend(lay);
  if(old){old.classList.add("old");c.prepend(old);setTimeout(()=>old.remove(),320)}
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
