// ---------- photographs ----------
// Joined into tour.js at //@photo (docs/tour/tech.md 4.14, §5, S9, S10, S14, S15). Every picture in the story is drawn by
// kinds.js; this lays photographs over the drawings where they exist. They are made by an image model on the server, once
// each, the first time a screen asks for one or when the server's own filler gets to it (netlify/lib/tourart.mts holds the
// catalog, the prompts and the limits), kept there, and fetched here through Netlify's Image CDN at two shapes: 3:4 at
// 960 x 1280 for panels, kits and places, 1:1 at 256 or 96 for faces. A picture not made yet, not loadable, or switched
// off in You (Drawn) is the drawing, so the story is whole with no connection at all. Nothing here can make a picture
// that is not in the server's catalog, and nothing here splits a key to learn what it is: the pack's tables say.
//
// It plugs into the cutscene player and the screens through HOOK: artHas(key), artMay(key) (true while a picture may still
// come, and asks for it), artImg(key, cls), want(panel, i) (a scene's panels, as it starts), face(k, mood, size, o) (a
// portrait over a face chip; o.vc for the video call's face), kitOf(k, place, light) (the kit behind a phone thread),
// picLate (cut.js's dissolve, called here when pictures arrive) and photoSwitch (the Photos/Drawn switch in You).
//
// Asking (lifted from the old city): what is on screen first, two at a time, then everything else quietly by priority.
// The open scene's pictures (its panels, as it starts, and whatever the panel on screen is waiting for) are a tier of
// their own while the sheet is open, so the everyday wants a render re-ranks never go ahead of them. Nothing is asked
// for, and the server is not polled, before the 18+ answer, while the story is hidden behind a race or free play, with
// Drawn chosen, or offline. Four tries in a row that bring nothing stop the asking for a while. A picture made from a person's portrait
// waits until Dustin has approved (pinned) that portrait, so it is not asked for before then (§5.5).
//
// Castings (S10): cut.js's pickKey takes the entry of a panel's casting map that matches the castings in play now (the
// map is keyed by every two-casting person in the scene's chain, not only those in the panel). A map with no entry for
// them shows the place photo with face chips, never another casting's picture.
//
// Kits (§5.3): a panel with one person in it and no picture of its own (a greeting, a chat line) shows that person's kit
// for the place: the schedule row that puts them there now, in its one light, flat or up, in their casting. A mood with no
// kit (down, cold) is the flat kit with that mood's face chip on it. A traveller has kits only at the pits and the travel
// sets; anywhere else they are a face chip over the place photograph (cut.js's fallback).
//
// The wall (in You) shows every picture made, a pack at a time. With the pin token typed in once (kept as tour.pintoken,
// sent only as x-pin-token to /api/tour-art-pin), each picture gets Approve and Reject, and a pack gets "Approve all shown".

const ART={on:false,ready:{},bad:{},gone:{},seen:{},raw:{},fly:{},tries:{},q:[],rests:{},busys:{},tot:{},listed:{},note:null,
  pause:0,gen:0,sc:0,hid:0,kick:0,tm:0,watch:0,fails:0,nocdn:0,cdnFail:0,dirty:0,down:0,pins:null,rejects:{},pinT:0,c:"",next:{},wall:null};
const AKEY=/^[a-z0-9-]{3,24}$/;
const photoOn=()=>load("tour.photo")!=="0";
const pinTok=()=>load("tour.pintoken")||"";
// A kit shown with a mood's face chip is asked for as "<kit>~<person>~<mood>"; the picture itself is the part before ~.
const kbase=k=>String(k||"").split("~")[0];
const kpre=k=>String(k).slice(0,String(k).indexOf("-"));
const artClean=m=>{const o={};if(m&&typeof m==="object")for(const k in m)if(AKEY.test(k)&&/^[a-f0-9]{6,16}$/.test(m[k]))o[k]=m[k];return o};
const artSave=()=>store("tour.art",JSON.stringify(ART.ready));
try{ART.ready=artClean(JSON.parse(load("tour.art")||"null"))}catch(e){}
// Pictures that ship with the app (photos/, put in by build.mjs): cut, everyone cut out of their portrait, to stand in the
// photograph of a place; face, whole portraits of people the server has none of; tall, the cut-outs whose head touches the
// top of the picture. Each is {portrait key: hash of the file}. They cost nothing and are never asked of the server.
const LOC=/*@people*/null||{cut:{},face:{},tall:[]};
const restHas=k=>Object.values(ART.rests).some(s=>s.has(k));

// bad: pictures that would not load, with when; one is tried again after five minutes.
const isBad=k=>!!ART.bad[k]&&Date.now()-ART.bad[k]<300000;
HOOK.artHas=k=>{k=kbase(k);return photoOn()&&!!(ART.ready[k]||LOC.face[k])&&!isBad(k)};
// True while the picture is still to come, and asks for it at once: the panel on screen wants it now.
HOOK.artMay=k=>{k=kbase(k);if(!photoOn()||!ART.on||ART.ready[k]||ART.gone[k]||!restHas(k))return false;artWant(k,120,1);return true};

// ---------- the pack's tables ----------
// A person's portraits (anchor, moods, video-call portraits, kiss...) and kits: from their pack, or carried with them when
// their pack is gone (road.js keeps a follower's and an hv_ holder's in P[k].art; folk.js an epilogue guest's).
const packArt=c=>(PK[c]&&PK[c].art)||{};
const peopleArt=k=>{const q=P[k];if(!q)return null;return (q.art&&q.art.people)||(packArt(q.c).people||{})[k]||null};
function kitsOf(k){
  const q=P[k];if(!q)return null;
  const f=following(k)&&EPI&&EPI.art&&EPI.art.kits&&EPI.art.kits[k];
  return f||(q.art&&q.art.kits)||(packArt(q.c).kits||{})[k]||null;
}
const byCast=(v,k)=>typeof v==="string"?v:v&&typeof v==="object"?v[castOfK(k)]||null:null;
// A person's portrait in a mood, in their casting, or null.
const anchorKey=(k,mood)=>{const t=peopleArt(k);return t?byCast(t[mood||"flat"],k):null};
// The schedule row that puts k at bg now (its index), or -1: the first row that covers this hour, as people.js picks it.
function rowNow(k,bg){
  const want=HOOK.resolve(bg),rows=schedRows(k),h=hourNow();
  for(const spec of [true,false])for(let i=0;i<rows.length;i++){const row=rows[i];
    if(Array.isArray(row)&&rowSpec(row)===spec&&rowCovers(k,row,h)){const at=HOOK.resolve(row[0]);if(at)return at===want?i:-1}}
  return -1;
}
// The kit for k at a backdrop in a mood, or null: the row that puts them there now first, then one in the panel's light,
// then any kit at that place.
function kitFor(k,bg,mood,light){
  const tb=kitsOf(k),b=HOOK.bg(bg);if(!tb||!b||!b.pic)return null;
  const pics=typeof b.pic==="string"?[b.pic]:Object.values(b.pic),here=placePic(bg,light),row=rowNow(k,bg);
  let best=null,sc=-1;
  for(const [ri,ent] of Object.entries(tb))for(const [from,kit] of Object.entries(ent||{})){
    if(!pics.includes(from))continue;
    const s=(+ri===row?2:0)+(from===here?1:0);if(s>sc){sc=s;best=kit}}
  if(!best)return null;
  const up=mood==="up",key=byCast(best[up?"up":"flat"],k);
  if(!key)return null;
  return up||!mood||mood==="flat"?key:key+"~"+k+"~"+mood;
}

// ---------- which picture ----------
const KITP=new WeakSet();
// A photo panel with one person and no picture of its own shows their kit (see the top). Worked out again for each scene,
// because the casting, the hour and the mood can all have changed.
function kitSet(pn){
  if(KITP.has(pn)){delete pn.pic;KITP.delete(pn)}
  if(pn.pic||(pn.kind||"photo")!=="photo"||!pn.bg||pn.bg==="black")return;
  const who=arr(pn.who).filter(w=>Array.isArray(w)&&P[w[0]]);if(who.length!==1)return;
  const key=kitFor(who[0][0],pn.bg,who[0][1]||"flat",lightOf(pn));
  if(key){pn.pic=key;KITP.add(pn)}
}
// What each picture is made from that Dustin must approve first: the portraits of who is in it.
const DEP={};
function depSet(key,who,mood){key=kbase(key);if(!key||DEP[key])return;const d=who.map(([k,m])=>anchorKey(k,mood||m)||anchorKey(k,"flat")).filter(Boolean);if(d.length)DEP[key]=d}
// A scene's panels, as it starts (cut.js): each a want in the open scene's tier (ART.sc counts scenes).
HOOK.want=(pn,i)=>{
  if(!pn||typeof pn!=="object")return;
  if(!+i)ART.sc++;
  kitSet(pn);
  if(!photoOn())return;
  const p=100-Math.min(+i||0,40),who=arr(pn.who).filter(w=>Array.isArray(w)&&P[w[0]]),kind=pn.kind||"photo";
  const own=pickKey(pn.pic),alt=pickKey(pn.alt);
  if(own){depSet(own,who,KITP.has(pn)?"flat":kind==="kiss"?"up":kind==="morning"?"flat":null);artWant(kbase(own),p,1);preload(kbase(own))}
  if(alt){artWant(alt,p-2,1);preload(alt)}
  if(kind==="insert"&&pn.insert)artWant("tr-i-"+pn.insert,p,1);
  if(pn.bg&&pn.bg!=="black"){const pl=placePic(pn.bg,lightOf(pn));if(pl){artWant(pl,p-4,1);preload(pl)}}
  for(const [k,m] of who){faceWant(k,m||"flat",p-6,1);const a=cutOf(k);if(a)preSrc(cutSrc(a))}
};
// The kit behind a phone thread from k (cut.js): their flat kit where they are now, when it has been made; else it is
// asked for (it is on screen) and the thread is drawn over the drawing of that place.
HOOK.kitOf=(k,at,light)=>{
  if(!photoOn()||!P[k]||!at)return "";
  const kk=kitFor(k,at,"flat",light);if(!kk)return "";
  if(HOOK.artHas(kk))return kk;
  depSet(kk,[[k,"flat"]],"flat");artWant(kk,110,1);return "";
};

// ---------- the pictures themselves ----------
// The address of a picture cut to w by h by the Image CDN, and the picture as it was made, tried if the CDN copy will not
// load (the error listener below); after that the drawing.
function artSrc(k,w,h){
  const raw=LOC.face[k]?"/photos/face/"+k+".jpg?v="+LOC.face[k]:"/api/tour-art/"+ART.ready[k]+"/"+k,direct=ART.nocdn||ART.raw[k];
  return [direct?raw:"/.netlify/images?url="+encodeURIComponent(raw)+"&w="+w+"&h="+h+"&fit=cover&fm=webp&q=72",direct?"":raw];
}
function imgTag(k,w,h,cls,lazy){
  const [src,raw]=artSrc(k,w,h),seen=ART.seen[src];
  return `<img class="${cls} ph${seen?" on":""}" src="${esc(src)}"${raw?` data-raw="${esc(raw)}"`:""} data-art="${esc(k)}" alt="" decoding="${seen?"sync":"async"}"${lazy?' loading="lazy"':""} draggable="false">`;
}
// A panel's picture (3:4). A kit with a mood's face chip carries the chip in the corner.
HOOK.artImg=(k,cls)=>{
  const [b,who,mood]=String(k).split("~");
  if(!HOOK.artHas(b))return "";
  return imgTag(b,960,1280,cls||"pic")+(who&&P[who]?`<span class="kchip">${faceStub(who,mood,58)}</span>`:"");
};
// ---------- a person in the place ----------
// A panel with people in it and no picture of its own: whoever is speaking, cut out of their portrait, large, in front of
// the photograph of the place, and one more person behind them. Where the place has no photograph yet, their whole
// portrait fills the picture. {key, html, on: who is in it}, or null when there is nothing to make it from.
const cutOf=k=>{const a=anchorKey(k,"flat");return a&&LOC.cut[a]&&!isBad("cut~"+a)?a:""};
// Whether there is a real picture of them to put in a video call: their cut-out, or a portrait that ships with the app, unless
// their own video-call portrait has been made (♥ roles), which kinds.js draws.
HOOK.inShot=k=>{const t=peopleArt(k)||{},v=t.vc&&byCast(t.vc,k),f=anchorKey(k,"flat");return !(v&&HOOK.artHas(v))&&!!(cutOf(k)||f&&LOC.face[f])};
const cutSrc=a=>"/photos/cut/"+a+".webp?v="+LOC.cut[a];
const cutImg=(a,cls)=>{const s=cutSrc(a),seen=ART.seen[s];
  return `<img class="ppl ${cls}${LOC.tall.includes(a)?" tall":""} ph${seen?" on":""}" src="${esc(s)}" data-art="cut~${esc(a)}" alt="" decoding="${seen?"sync":"async"}" draggable="false">`};
HOOK.stage=pn=>{
  if(!photoOn()||pn.bg==="black")return null;
  const who=[...new Set(arr(pn.who).map(w=>Array.isArray(w)?w[0]:w).filter(k=>P[k]))];if(!who.length)return null;
  const kind=pn.kind||"photo",light=lightOf(pn),sp=((pn._w&&pn._w.say)||[]).map(x=>x[0]).find(k=>who.includes(k));
  const front=sp||who[0],back=who.find(k=>k!==front),pl=placePic(pn.bg||S.at,light),has=!!pl&&HOOK.artHas(pl),a=cutOf(front);
  if(has&&a){
    const b=back&&kind!=="kiss"?cutOf(back):"";
    return {key:"s:"+pl+":"+light+":"+kind+":"+a+(b?":"+b:""),on:b?[front,back]:[front],
      html:`<div class="stg k-${esc(kind)}${light==="night"||light==="dim"?" night":""}${b?" two":""}">${imgTag(pl,960,1280,"pic")}${b?cutImg(b,"b"):""}${cutImg(a,"a")}</div>`};
  }
  const f=has?"":anchorKey(front,"flat");
  const dusk=light==="night"||light==="dim";   // their portrait was taken by day
  return f&&HOOK.artHas(f)?{key:"p:"+f+(dusk?":night":""),on:[front],html:imgTag(f,960,1280,dusk?"pic dusk":"pic")}:null;
};
// Fetched ahead (a scene's next panels), so they are ready, and shown at once, when the panel turns.
function preload(k){
  if(HOOK.artHas(k))preSrc(artSrc(k,960,1280)[0]);
}
function preSrc(src){
  if(ART.seen[src]||preload.on[src])return;
  preload.on[src]=1;const im=new Image();im.onload=()=>{ART.seen[src]=1};im.src=src;
}
preload.on={};
// A portrait over a face chip, in the mood asked for; until the mood's own picture exists their flat one stands in. The
// video call's face (kinds.js marks it o.vc) is a ♥ role's video-call portrait when there is one (§4.11 vc); anyone else's
// is their anchor in the call's mood.
function faceWant(k,mood,p,top){const f=anchorKey(k,"flat"),m=anchorKey(k,mood);if(f)artWant(f,p,top);if(m&&m!==f){if(f)DEP[m]=DEP[m]||[f];artWant(m,p-1,top)}}
HOOK.face=(k,mood,size,o)=>{
  if(!photoOn()||!P[k])return "";
  const t=peopleArt(k)||{};
  if(o&&o.vc&&t.vc){const v=byCast(mood==="up"&&t.vcu?t.vcu:t.vc,k);
    if(v){if(!DEP[v])DEP[v]=[anchorKey(k,"flat")].filter(Boolean);artWant(v,90,1);if(HOOK.artHas(v))return imgTag(v,960,1280,"")}}
  const flat=anchorKey(k,"flat"),want=anchorKey(k,mood)||flat;if(!want)return "";
  faceWant(k,mood,80);
  const use=HOOK.artHas(want)?want:flat&&HOOK.artHas(flat)?flat:"";
  if(!use)return "";
  const px=size<=48?96:size>100?512:256;
  return imgTag(use,px,px,"");
};
root.addEventListener("load",e=>{const t=e.target;if(t.tagName!=="IMG"||!t.dataset.art)return;
  ART.seen[t.getAttribute("src")]=1;t.classList.add("on");
  if(t.dataset.fell){ART.raw[t.dataset.art]=1;if(++ART.cdnFail>=2)ART.nocdn=1}},true);
root.addEventListener("error",e=>{const t=e.target;if(t.tagName!=="IMG"||!t.dataset.art)return;
  if(t.dataset.raw){const raw=t.dataset.raw;t.removeAttribute("data-raw");t.dataset.fell="1";t.src=raw;return}
  ART.bad[t.dataset.art]=Date.now();
  // a broken picture in the open scene falls back at once to what the panel would show without it
  const lay=t.closest(".cpic .layer");
  if(!(lay&&HOOK.isOpen()&&HOOK.picLate()))t.remove();
  artDirty()},true);
// A finger on the screen: hold off re-drawing until it lifts, so a tap is never lost to a picture arriving.
root.addEventListener("pointerdown",()=>{ART.down=Date.now()},true);
for(const ev of ["pointerup","pointercancel"])window.addEventListener(ev,()=>{ART.down=0},true);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)artKick()});

// Pictures arrived: the open panel works its picture out again and dissolves in a better one (cut.js picLate), and the
// screen redraws at a quiet moment.
function artArrived(){HOOK.picLate();artDirty()}
function artDirty(){
  if(ART.dirty)return;ART.dirty=1;
  const go=()=>{const f=root.activeElement;   // someone typing would lose what they typed
    if(ART.down&&Date.now()-ART.down<4000||HOOK.isOpen()||f&&/^(INPUT|TEXTAREA)$/.test(f.tagName))return setTimeout(go,400);
    ART.dirty=0;if(!host.hidden&&READY&&S&&S.made)HOOK.render()};
  setTimeout(go,60);
}

// ---------- where things stand on the server ----------
// GET /api/tour-art?c=<c> answers for that town plus tr, Miami and the endings. The current town is asked as the story
// opens and while pictures are awaited; a keeper's town and, from Friday, the next town, now and then.
async function artList(c){
  try{
    const r=await fetch("/api/tour-art?c="+encodeURIComponent(c),{cache:"no-store"});if(!r.ok)throw 0;
    const m=await r.json();if(!m||typeof m.ready!=="object")throw 0;
    const rd=artClean(m.ready),got=[];let news=0;
    for(const k in rd)if(ART.ready[k]!==rd[k]){ART.ready[k]=rd[k];delete ART.bad[k];got.push(k);news=1}
    // a picture of this answer's packs that is no longer listed (remade at a new tag) is forgotten
    for(const k of Object.keys(ART.ready))if(!rd[k]&&[c,"tr","mia"].includes(kpre(k))){delete ART.ready[k];news=1}
    ART.on=!!m.on;ART.tot[c]=+m.total||0;ART.listed[c]=Date.now();
    ART.rests[c]=new Set((Array.isArray(m.rest)?m.rest:[]).filter(k=>AKEY.test(k)));
    ART.busys[c]=new Set(Array.isArray(m.busy)?m.busy:[]);
    for(const k of Array.isArray(m.gone)?m.gone:[])ART.gone[k]=1;
    ART.note=m.note&&typeof m.note.why==="string"?m.note:null;
    if(news){artSave();artArrived()}
    return m;
  }catch(e){return null}
}
// Which pictures are approved: GET /api/tour-art-pin, now and then. Without an answer nothing waits on approval.
async function pinList(tok){
  try{const r=await fetch("/api/tour-art-pin",{cache:"no-store",headers:tok?{"x-pin-token":tok}:{}});if(!r.ok)throw 0;
    const m=await r.json();ART.pins=m&&m.pins&&typeof m.pins==="object"?m.pins:{};ART.rejects=m&&m.rejects||{};ART.pinT=Date.now();artKick();return m}
  catch(e){ART.pinT=Date.now();return null}
}
const live=()=>adult()&&READY&&S&&S.made&&photoOn()&&!host.hidden&&!document.hidden&&navigator.onLine!==false;
// Called after every screen is drawn: keeps the lists fresh and asks quietly for the everyday pictures.
function artFrame(){
  if(!live())return;
  ART.gen++;
  const now=Date.now();
  if(ART.c!==S.c||now-(ART.listed[S.c]||0)>60000){ART.c=S.c;ART.listed[S.c]=now;artList(S.c).then(()=>{artWants();artKick()})}
  for(const c of new Set(Object.values(S.kept||{})))if(c!==S.c&&now-(ART.listed[c]||0)>600000){ART.listed[c]=now;artList(c)}
  if(now-ART.pinT>60000){ART.pinT=now;pinList()}
  nextTown();
  artWants();
  artKick();
}
// The everyday pictures, by priority: the place you are in, who is here (faces and kits), this town's places and people,
// the shared sets and travellers, Miami's faces (the phone), the endings' pictures of people you have met, and from
// Friday of a race week the next town's places and venue.
function artWants(){
  if(!ART.on||!photoOn()||!S)return;
  const light=lightOf({}),pl=placePic(S.at,light);if(pl)artWant(pl,60);
  for(const k of HOOK.present(S.at)){faceWant(k,pp(k).mood||"flat",50);const kk=kitFor(k,S.at,"flat",light);if(kk){depSet(kk,[[k,"flat"]],"flat");artWant(kk,45)}}
  const vals=o=>{const out=[];const w=v=>{if(typeof v==="string")out.push(v);else if(v&&typeof v==="object")Object.values(v).forEach(w)};w(o);return out};
  const town=packArt(S.c);
  for(const id in town.places||{}){const t=town.places[id];vals(t).forEach((k,i)=>artWant(k,(id===S.at?30:20)-i))}
  for(const k in P){if(!HOOK.inTown(k))continue;const f=anchorKey(k,"flat");if(f)artWant(f,P[k].c==="tr"?10:15)}
  vals((packArt("tr").sets)||{}).forEach(k=>artWant(k,10));
  for(const k in P)if(P[k].c==="mia"){const f=anchorKey(k,"flat");if(f)artWant(f,8)}
  if(EPI&&EPI.people)for(const c in EPI.people)for(const [k,e] of Object.entries(EPI.people[c]||{}))if(S.pp[k]&&S.pp[k].met&&e&&e.art){const f=byCast(e.art.flat,k);if(f)artWant(f,5)}
  const nx=ART.next[S.c];if(nx)vals([nx.places,nx.rm]).forEach(k=>artWant(k,2));
}
// From Friday (wd5) of a race week, the next town's places and venue are asked for at low priority, read from its pack
// file without loading its people.
function nextTown(){
  const g=leg(),n=g&&g.kind==="race"&&wdNow()>=5?legs()[S.li+1]:null;
  if(!n||n.c===S.c||ART.next[S.c]!==undefined)return;
  ART.next[S.c]=null;
  const v=PACKV&&PACKV[n.c],own=PK[n.c];
  (own?Promise.resolve(own):fetch("packs/"+n.c+".json"+(v?"?v="+v:"")).then(r=>r.ok?r.json():null)).then(b=>{
    const a=b&&b.art;if(!a)return;ART.next[S.c]={places:a.places||{},rm:a.rm||{}};
    if(Date.now()-(ART.listed[n.c]||0)>600000){ART.listed[n.c]=Date.now();artList(n.c)}
    artWants();artKick()}).catch(()=>{});
}

// ---------- asking ----------
// Every picture a screen would like and does not have goes on the list with a priority; the newest screen's wants go
// first. Two are asked for at a time. The server takes the request and makes the picture in its own time (a background
// function), so after asking, the list is looked at every few seconds until the picture is there.
// top marks a want of the open scene (ART.sc): it keeps its own priority, tp, in a tier above everything else while a
// sheet is open, whatever the everyday wants of later renders say.
function artWant(k,p,top){
  if(!k||!AKEY.test(k)||!ART.on||!photoOn()||ART.ready[k]||LOC.face[k]||ART.gone[k]||ART.fly[k])return;
  let x=ART.q.find(y=>y.k===k);
  if(!x){x={k,p,t:0,g:ART.gen,top:-1,tp:0};ART.q.push(x)}
  else if(x.g!==ART.gen){x.g=ART.gen;x.p=p}else if(p>x.p)x.p=p;
  if(top){if(x.top!==ART.sc){x.top=ART.sc;x.tp=p}else if(p>x.tp)x.tp=p}
  artKick();
}
const artRank=x=>x.top===ART.sc&&HOOK.isOpen()?1e6+x.tp:(x.g===ART.gen?1000:0)+x.p;
function artKick(){if(ART.kick)return;ART.kick=1;setTimeout(()=>{ART.kick=0;artPump()},0)}
// A picture made from a portrait Dustin has not approved yet waits; the portrait itself is asked for instead.
function pinWait(k){
  const d=DEP[k];if(!d||!ART.pins)return false;
  const x=ART.q.find(y=>y.k===k)||{p:10,top:-1,tp:0},top=x.top===ART.sc;
  let wait=false;for(const a of d)if(!ART.ready[a]||ART.pins[a]!==ART.ready[a]){wait=true;if(!ART.ready[a])artWant(a,top?x.tp:x.p,top)}
  return wait;
}
function artPump(){
  if(!ART.on||!live())return;
  // back from hidden: watching what is being made starts again
  if(Object.keys(ART.fly).length)artWatch();
  const now=Date.now(),later=ms=>{clearTimeout(ART.tm);ART.tm=setTimeout(artPump,Math.max(200,ms))};
  if(now<ART.pause)return later(ART.pause-now);
  while(Object.keys(ART.fly).length<2){
    const c=ART.q.filter(x=>x.t<=now&&!pinWait(x.k)).sort((a,b)=>artRank(b)-artRank(a))[0];
    if(!c){const nx=Math.min(...ART.q.filter(x=>x.t>now).map(x=>x.t));if(isFinite(nx))later(nx-now);return}
    ART.q.splice(ART.q.indexOf(c),1);
    if(ART.ready[c.k]||ART.gone[c.k])continue;
    artAsk(c);
  }
}
// Ask again later, a little later each time, but not for ever: a picture that will not come is left for the next visit.
function artBack(c,sec){if((ART.tries[c.k]||0)<6){c.t=Date.now()+sec*1000;ART.q.push(c)}else ART.gone[c.k]=1}
async function artAsk(c){
  ART.fly[c.k]={c,idle:Date.now()};ART.tries[c.k]=(ART.tries[c.k]||0)+1;
  let st=0;
  try{st=(await fetch("/api/tour-art-make",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({key:c.k})})).status}catch(e){}
  if(st===202||st===200)return artWatch();
  // not taken: too many asks, no connection, or no such function on this host
  delete ART.fly[c.k];ART.pause=Date.now()+(st===429?60000:30000);artBack(c,45);artPump();
}
function artWatch(){if(!ART.watch)ART.watch=setTimeout(artPoll,4000)}
async function artPoll(){
  ART.watch=0;
  const fly=Object.keys(ART.fly);if(!fly.length)return;
  // nothing is polled while the story is hidden (a race, free play, the page in the background): artPump starts the
  // watch again on the way back, and the time away does not count against a picture being made
  if(!live()){if(!ART.hid)ART.hid=Date.now();return}
  if(ART.hid){const away=Date.now()-ART.hid;ART.hid=0;for(const f of Object.values(ART.fly))f.idle+=away}
  // the current town's answer covers tr, Miami and the endings; a picture of another town is looked up in that town's
  const cs=new Set([ART.c||S.c,...fly.map(kpre).filter(p=>p&&p!=="tr"&&p!=="mia")]);
  let m=null;for(const c of cs){const a=await artList(c);if(c===(ART.c||S.c))m=a}
  const now=Date.now(),busy=k=>Object.values(ART.busys).some(s=>s.has(k));
  for(const k of Object.keys(ART.fly)){
    const f=ART.fly[k];
    if(ART.ready[k]){delete ART.fly[k];ART.fails=0}
    else if(ART.gone[k])delete ART.fly[k];
    else if(busy(k))f.idle=now;
    else if(now-f.idle>20000){   // nobody is making it and it is not there: the try failed
      delete ART.fly[k];artBack(f.c,20*ART.tries[k]);
      // several in a row means something is wrong at the server's end, not with one picture: stop asking for a while
      if(++ART.fails>=4)ART.pause=now+Math.min(30,5*(ART.fails-3))*60000;
    }
  }
  if(m&&!m.on){ART.on=false;ART.q=[];ART.fly={}}
  if(!m)ART.pause=now+30000;
  if(Object.keys(ART.fly).length)artWatch();
  artPump();
}
HOOK.photoSwitch=()=>{if(photoOn()){ART.pause=0;ART.fails=0;artKick()}else{ART.q=[]}};

// ---------- You: the count, the wall, approving ----------
// Drawn after the rest of You, above Free play.
const render1=HOOK.render;
HOOK.render=()=>{render1();if(TAB==="you"&&S)youPhotos();artFrame()};
function youPhotos(){
  const tv=$("tabv"),at=tv&&tv.querySelector("[data-free]");if(!tv||tv.querySelector("#pcard"))return;
  const n=Object.keys(ART.ready).length,tot=ART.tot[S.c]||0,on=photoOn(),tok=pinTok();
  const say=!on?"Drawn pictures. Switch Pictures to Photos in Settings for the real thing."
    :ART.on?(tot&&n>=tot?"All "+n+" photos are made.":n+" photos made so far. The rest are made on the live site, what you are looking at first. Anything missing is drawn until its photo is ready.")
    :n?n+" photos. New ones can't be made right now, so anything missing is drawn.":"Photos need the live site and a connection. Until then the story is drawn.";
  const h=`<div class="card" id="pcard"><p class="eyebrow">Photographs</p><p class="fine">${esc(say)}</p>`+
    (on&&ART.on&&ART.note&&ART.note.ago<900?`<p class="fine">The latest photo didn't come through. It will be tried again.</p>`:"")+
    (n?`<button type="button" class="mini" data-pw="wall">See all ${n}</button>`:"")+
    (tok?`<div class="kv"><span>Approving pictures as the owner</span><button type="button" class="mini" data-pw="forget">Forget key</button></div>`
      :`<p class="fine">Owner only: type the approval key once to approve pictures.</p><div class="pwkey"><input id="pwtok" type="password" autocomplete="off" spellcheck="false" aria-label="Approval key"><button type="button" class="mini" data-pw="key">Save</button></div>`)+`</div>`;
  if(at)at.insertAdjacentHTML("beforebegin",h);else tv.insertAdjacentHTML("beforeend",h);
}
// What a picture is, from the pack tables: {face: 1:1 portrait, label, kind}.
function artIndex(){
  const ix={},nm=k=>P[k]?P[k].n:k,MOOD={flat:"",up:"happy",down:"low",cold:"cold"};
  const put=(v,o,cast)=>{if(typeof v==="string"){if(!ix[v])ix[v]=Object.assign({},o,{label:o.label+(cast?" ("+(cast==="w"?"woman":"man")+")":"")})}
    else if(v&&typeof v==="object")for(const [c,x] of Object.entries(v))put(x,o,c.length===1?c:cast)};
  const all=[...Object.keys(PK).map(c=>[c,PK[c].art]),["epi",EPI&&EPI.art]];
  for(const k in P)if(P[k].art)all.push([P[k].c,{people:{[k]:P[k].art.people},kits:{[k]:P[k].art.kits}}]);
  for(const [c,a] of all){if(!a)continue;
    for(const [k,t] of Object.entries(a.people||{}))for(const [m,v] of Object.entries(t||{})){
      const face=m in MOOD;put(v,{face,kind:face?"face":m,label:nm(k)+(face?MOOD[m]?" · "+MOOD[m]:"":" · "+({vc:"video call",vcu:"video call, happy",kiss:"kiss",morning:"morning",rail:"podium rail",gear:"race gear",ski:"ski"}[m]||m))})}
    for(const [id,t] of Object.entries(a.places||{}))put(t,{kind:"place",label:(((PK[c]||{}).city||{}).places||{})[id]?.n||id})
    for(const [id,t] of Object.entries(a.sets||{}))put(t,{kind:"set",label:(SETS[id]&&SETS[id].n)||id});
    for(const [id,t] of Object.entries(a.rm||{}))put(t,{kind:"race",label:"Race day · "+id});
    for(const [id,t] of Object.entries(a.inserts||{}))put(t,{kind:"insert",label:"Close-up · "+id});
    for(const [k,rows] of Object.entries(a.kits||{}))for(const ent of Object.values(rows||{}))for(const kit of Object.values(ent||{}))put(kit,{kind:"kit",label:nm(k)+" · where they hang out"});
  }
  return ix;
}
function wallOpen(c){
  let w=$("pwall");
  if(!w){w=document.createElement("section");w.id="pwall";w.className="pwall";w.setAttribute("role","dialog");w.setAttribute("aria-label","Photographs");root.appendChild(w)}
  const ix=artIndex(),ks=Object.keys(ART.ready).filter(k=>!isBad(k)),packs=[...new Set(ks.map(kpre))].sort();
  c=ART.wall=c&&packs.includes(c)?c:packs.includes(S.c)?S.c:packs[0]||"";
  const tok=pinTok(),mine=ks.filter(k=>kpre(k)===c).sort((a,b)=>(ix[b]&&ix[b].face?1:0)-(ix[a]&&ix[a].face?1:0)||a.localeCompare(b));
  const pinned=k=>!!ART.pins&&ART.pins[k]===ART.ready[k],rej=k=>!!ART.rejects[k]&&ART.rejects[k].tag===ART.ready[k];
  const waiting=ks.filter(k=>ix[k]&&ix[k].face&&!pinned(k)&&!rej(k));
  const fig=k=>{const o=ix[k]||{label:k},face=!!o.face;
    return `<figure class="${face?"fc":""}${pinned(k)?" pinned":rej(k)?" rej":""}" data-key="${esc(k)}">${face?imgTag(k,256,256,"",1):imgTag(k,960,1280,"",1)}`+
      `<figcaption>${esc(o.label)}${pinned(k)?" · approved":rej(k)?" · rejected":""}</figcaption>`+
      (tok?`<div class="pwb"><button type="button" class="mini" data-pw="ok" data-key="${esc(k)}"${pinned(k)?" disabled":""}>Approve</button><button type="button" class="mini" data-pw="no" data-key="${esc(k)}"${rej(k)?" disabled":""}>Reject</button></div>`:"")+`</figure>`};
  w.innerHTML=`<div class="pwh"><p class="eyebrow">Photographs · ${ks.length}</p><button type="button" class="mini" data-pw="close">Close</button></div>`+
    `<div class="seg">${packs.map(p=>`<button type="button" data-pw="pack" data-c="${esc(p)}" class="${p===c?"on":""}" aria-pressed="${p===c}">${esc(p==="tr"?"Tour":p==="mia"?"Miami":(((PK[p]||{}).city||{}).n)||p)}</button>`).join("")}</div>`+
    (tok?`<p class="fine" id="pwst">${waiting.length} portrait${waiting.length===1?"":"s"} waiting for approval${ART.pins?"":" (approvals not loaded yet)"}.</p>`+
      `<button type="button" class="mini" data-pw="all">Approve all shown</button>`:"")+
    `<div class="wall">${mine.map(fig).join("")||`<p class="fine">Nothing made here yet.</p>`}</div>`;
  w.hidden=false;w.scrollTop=0;
}
const wallMsg=t=>{const s=$("pwst");if(s)s.textContent=t};
// Approve or reject one picture at the tag it is shown at. The token goes only to the pin endpoint, as x-pin-token.
async function pinOne(k,ok){
  const tok=pinTok(),tag=ART.ready[k];if(!tok||!tag)return false;
  let r=null;
  try{r=await fetch("/api/tour-art-pin",{method:"POST",cache:"no-store",headers:{"content-type":"application/json","x-pin-token":tok},body:JSON.stringify({key:k,tag,ok})})}catch(e){}
  if(!r||!r.ok){wallMsg(!r?"No connection.":r.status===403?"The approval key is wrong. Forget it in You and type it again.":r.status===429?"Too many at once. Wait a minute.":"That didn't go through ("+r.status+").");return false}
  ART.pins=ART.pins||{};
  if(ok){ART.pins[k]=tag;delete ART.rejects[k]}else{ART.rejects[k]={tag,note:"",t:Date.now()};if(ART.pins[k]===tag)delete ART.pins[k]}
  return true;
}
root.addEventListener("click",async e=>{
  const t=e.target.closest("[data-pw]");if(!t||!S)return;
  const a=t.dataset.pw,k=t.dataset.key;
  if(a==="key"){const v=($("pwtok")||{}).value||"";if(v.trim())store("tour.pintoken",v.trim());HOOK.render();return}
  if(a==="forget"){try{localStorage.removeItem("tour.pintoken")}catch(e2){}HOOK.render();return}
  if(a==="wall"){wallOpen();if(pinTok())pinList(pinTok()).then(()=>{if(!$("pwall").hidden)wallOpen(ART.wall)});return}
  if(a==="close"){$("pwall").hidden=true;return}
  if(a==="pack"){wallOpen(t.dataset.c);return}
  if(a==="ok"||a==="no"){t.disabled=true;if(await pinOne(k,a==="ok"))wallOpen(ART.wall);else t.disabled=false;return}
  if(a==="all"){
    const ix=artIndex(),list=[...$("pwall").querySelectorAll("figure.fc[data-key]")].map(f=>f.dataset.key).filter(x=>ix[x]&&ix[x].face&&!(ART.pins&&ART.pins[x]===ART.ready[x]));
    t.disabled=true;let n=0;for(const x of list){wallMsg("Approving "+(n+1)+" of "+list.length+"…");if(!await pinOne(x,true))return;n++}
    wallOpen(ART.wall);wallMsg(n+" approved.");
  }
});

{const st=document.createElement("style");st.textContent=`.ph{opacity:0;transition:opacity .3s}.ph.on{opacity:1}
.kchip{position:absolute;left:14px;bottom:14px;z-index:2}
.pwkey{display:flex;gap:8px;align-items:center}.pwkey input{flex:1;-webkit-user-select:text;user-select:text;min-height:40px;border-radius:10px;border:1px solid #ffffff2a;background:#0006;color:var(--ink);padding:0 10px;font:16px Archivo,sans-serif}
.pwkey button{width:auto;margin:0}
.pwall{position:fixed;inset:0;z-index:30;overflow-y:auto;overflow-x:hidden;background:var(--bg);padding:calc(env(safe-area-inset-top,0px) + 12px) 16px calc(env(safe-area-inset-bottom,0px) + 16px)}
.pwh{display:flex;justify-content:space-between;align-items:center;gap:8px}.pwh button{width:auto;margin:0}
.pwall .seg{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pwall .seg button{width:auto;min-height:36px;margin:0;padding:0 12px;border:1px solid #ffffff2a;background:none;font-size:14px}
.pwall .seg button.on{border-color:var(--accent);color:var(--accent)}
.wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin-top:10px}
.wall figure{margin:0;display:flex;flex-direction:column;gap:4px}.wall img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:8px;background:#ffffff0d}
.wall figure.fc img{aspect-ratio:1;border-radius:50%}.wall figure.pinned img{box-shadow:0 0 0 2px #5bd38a}.wall figure.rej img{box-shadow:0 0 0 2px #ff6b6b;opacity:.6}
.wall figcaption{font-size:12px;color:var(--mute);overflow-wrap:anywhere}.pwb{display:flex;gap:4px}.pwb button{min-height:34px;margin:0;font-size:12px;padding:0 4px}`;root.appendChild(st)}

// Test hooks for tests/photo.mjs, only when the page asked for them.
if(window.__tourTest)window.__tourPhoto={ART,kitFor,anchorKey,kitsOf,artRank,artList,artFrame,pinWait,DEP,wallOpen};
