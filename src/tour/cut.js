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
