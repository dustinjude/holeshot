// ---------- cutaway scenes ----------
// Joined into city.js at //@cut. A dialog can carry a picture: the place it happens, lit for the hour, with the faces of who is
// in it. A cutaway is a run of those, one panel after another, for dates, story beats and the big moments of a mission. Every
// picture is drawn here first; where a photograph of the place exists (photo.js) it fades in over the drawing.
// A panel is {bg, h, who:[[person, mood]], cap, say:[[person|"you", line]], o}: bg is one of the nine places (L) or one of the
// SETS below, h the hour (the clock's if left out), o the place's scene options, cap a line of narration.

// Places that are not on the map, where dates and missions happen. Each is drawn for any hour; the photograph is of one time.
const SETS={pier:"The pier",rest:"Marisol's",truck:"The taco truck",roof:"A rooftop",river:"The river",county:"County",boat:"Hale's boat",office:"The precinct",alley:"An alley",apt:"An apartment",black:""};
const artMay=k=>!!ART.ready[k]||ART.rest.includes(k);
const panelPic=(o,h)=>o.dn==null||!!o.dn===dark(h)?o.pic:o.otherPic;

// 400 by 150, like scene(): the sky follows the clock, and after dark only what glows stays bright.
function setArt(k,h){
  const n=dark(h),u="st"+(++SCN),p=[],g=[],[ska,skb]=skyAt(h),SKY=`url(#${u}k)`,WATER=`url(#${u}w)`,GLOW=`filter="url(#${u}g)"`;
  const lamp=(x,y,c,r)=>`<circle cx="${x}" cy="${y}" r="${(r||28)*(n?1:.6)}" fill="url(#${u}${c||"y"})"/><circle cx="${x}" cy="${y}" r="2.6" fill="#fff6dc"/>`;
  const stars=seed=>{if(!n)return "";const q=rng(seed);let t="";for(let i=0;i<30;i++)t+=`<circle cx="${(q()*400).toFixed(0)}" cy="${(q()*58).toFixed(0)}" r="${(.4+q()*.8).toFixed(1)}" fill="#fff" opacity="${(.3+q()*.6).toFixed(2)}"/>`;return t};
  const bulbs=(y,amp,seed)=>{const q=rng(seed);return `<path d="M0 ${y}q50 ${amp} 100 0t100 0 100 0 100 0" stroke="#2a2a2a" fill="none"/>`+Array.from({length:22},(_,i)=>{const x=i*19+4,yy=y+amp/2*Math.sin((x%100)/100*Math.PI);return `<circle cx="${x}" cy="${yy.toFixed(1)}" r="2.3" fill="${q()<.5?"#ffd88a":"#ffe9b8"}" ${GLOW}/>`}).join("")};
  const moon=(x,y)=>n?`<circle cx="${x}" cy="${y}" r="9" fill="#f4f1de"/><circle cx="${x}" cy="${y}" r="22" fill="url(#${u}c)"/>`:"";
  let inside=1;
  if(k==="pier"){inside=0;
    p.push(`<rect width="400" height="150" fill="${SKY}"/>${stars(31)}${moon(330,26)}${skyline(78,n?"#10142a":"#7d8aa6",41,h,0,250)}<rect y="76" width="400" height="74" fill="${WATER}"/>`);
    if(n)g.push(`<path d="M318 84h24M314 92h32M320 100h20M316 108h28" stroke="#f4f1de" stroke-width="1.3" opacity=".45"/>`);
    // the boardwalk runs away from the camera to the left
    p.push(`<path d="M0 150V104L230 84h14L40 150z" fill="#6b4c33"/><g stroke="#4a3322" stroke-width="1.2">${Array.from({length:12},(_,i)=>{const t=i/11,y=104-t*20+46*(1-t)*.0,x0=0+t*230,x1=40+t*204;return `<path d="M${x0.toFixed(0)} ${(104-t*20).toFixed(1)}L${(x1).toFixed(0)} ${(150-t*66).toFixed(1)}"/>`}).join("")}</g>`);
    p.push(`<path d="M40 150L244 84" stroke="#3a2a1d" stroke-width="3"/><path d="M60 118L246 78" stroke="#2c2018" stroke-width="2.4"/>${[70,120,165,200,225].map((x,i)=>`<path d="M${x} ${144-i*14}v${-26+i*4}" stroke="#2c2018" stroke-width="${3.4-i*.5}"/>`).join("")}`);
    p.push(`<path d="M96 130h44l-4 6H100z" fill="#4a3322"/><path d="M98 124h40v4H98z" fill="#5a3f2a"/>`);
    g.push(`<path d="M70 118l176-40" stroke="#333" stroke-width=".8" fill="none"/>`+[0,1,2,3,4,5,6,7,8,9,10].map(i=>{const t=i/10,x=70+t*176,y=118-t*40+3;return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(1)}" r="${(2.6-t*1.4).toFixed(1)}" fill="#ffd88a" ${GLOW}/>`}).join("")+(n?lamp(120,100,"y",30):""));
  }
  if(k==="rest"){
    p.push(`<rect width="400" height="150" fill="#5a2a22"/><rect y="0" width="400" height="60" fill="#6e3a2c"/><path d="M0 60h400" stroke="#3a1a14" stroke-width="3"/>`);
    p.push(`<rect x="230" y="12" width="150" height="80" fill="${SKY}"/>${skyline(92,"#0e1220",51,h,230,380,30)}<rect x="230" y="12" width="150" height="80" fill="none" stroke="#2a140f" stroke-width="6"/><path d="M305 12v80" stroke="#2a140f" stroke-width="4"/>`);
    p.push(`<g fill="#3a2a22">${[30,58,86,114].map(x=>`<rect x="${x}" y="24" width="18" height="26" rx="2"/>`).join("")}</g><g fill="#8a2f3c">${[34,62,90,118].map(x=>`<rect x="${x}" y="30" width="4" height="16" rx="1.5"/><rect x="${x+8}" y="32" width="4" height="14" rx="1.5" fill="#3f6b4a"/>`).join("")}</g>`);
    p.push(`<path d="M60 112h200l14 38H46z" fill="#f2ede4"/><path d="M60 112h200" stroke="#d6cfc2" stroke-width="2"/><rect x="40" y="96" width="34" height="54" rx="6" fill="#3a1a1f"/><rect x="246" y="96" width="34" height="54" rx="6" fill="#3a1a1f"/>`);
    p.push(`<path d="M138 112l-3-14h10l-3 14z" fill="#e8f1ff" opacity=".6"/><path d="M176 112l-3-14h10l-3 14z" fill="#e8f1ff" opacity=".6"/><rect x="152" y="100" width="12" height="12" rx="2" fill="#c9b37a"/>`);
    g.push(`<path d="M158 100v-6" stroke="#ffb54a" stroke-width="2.4" ${GLOW}/>`+lamp(158,94,"y",36)+`<path d="M200 0v10" stroke="#222"/><path d="M188 18q12-12 24 0z" fill="#d9a03a"/>`+lamp(200,18,"y",30));
  }
  if(k==="truck"){inside=0;
    p.push(`<rect width="400" height="150" fill="${SKY}"/>${stars(61)}${skyline(98,n?"#121826":"#7f8fa8",63,h)}<rect y="98" width="400" height="52" fill="#34373e"/><path d="M0 128h400" stroke="#e8c84a" stroke-width="2" stroke-dasharray="18 14" opacity=".6"/>`);
    p.push(`<rect x="120" y="44" width="190" height="62" rx="8" fill="#e8e2d4"/><rect x="290" y="56" width="50" height="50" rx="6" fill="#d9d2c2"/><rect x="300" y="62" width="30" height="20" rx="3" fill="#1b2230"/>${[160,300].map(x=>`<circle cx="${x}" cy="108" r="10" fill="#15161a"/><circle cx="${x}" cy="108" r="4" fill="#5a5e66"/>`).join("")}`);
    p.push(`<path d="M132 52h144v34H132z" fill="#2a1f18"/><path d="M124 46h160l8 8H116z" fill="#c2492f"/><path d="M124 46h160" stroke="#fff" stroke-width="2" stroke-dasharray="8 8"/><rect x="138" y="88" width="132" height="5" fill="#9a9a96"/>`);
    p.push(`<rect x="40" y="116" width="50" height="5" fill="#c9ccd1"/><path d="M46 121v18M84 121v18" stroke="#9a9ea6" stroke-width="2"/><rect x="330" y="118" width="46" height="5" fill="#c9ccd1"/><path d="M336 123v16M370 123v16" stroke="#9a9ea6" stroke-width="2"/>`);
    g.push(`<rect x="134" y="54" width="140" height="30" fill="#ffcf7a" opacity="${n?.75:.35}"/>`+bulbs(30,14,67)+(n?lamp(204,70,"y",60):""));
  }
  if(k==="roof"){inside=0;
    p.push(`<rect width="400" height="150" fill="${SKY}"/>${stars(71)}${moon(60,24)}${skyline(110,n?"#151a30":"#8796b0",73,h,0,400,30)}${skyline(118,n?"#0c0f1e":"#66748e",79,h,0,400,50)}`);
    p.push(`<path d="M300 100V40h40v60" fill="#4a3a2c"/><path d="M296 40h48l-24-16z" fill="#3a2c22"/><path d="M304 100v20M336 100v20" stroke="#3a2c22" stroke-width="3"/>`);
    p.push(`<rect y="118" width="400" height="32" fill="#3b3a40"/><rect y="112" width="400" height="8" fill="#55545c"/><rect x="120" y="124" width="30" height="16" fill="#6b4a2e"/><rect x="170" y="124" width="30" height="16" fill="#6b4a2e"/><rect x="152" y="128" width="16" height="12" rx="2" fill="#2f2f36"/>`);
    g.push(bulbs(70,16,77));
  }
  if(k==="river"){inside=0;
    p.push(`<rect width="400" height="150" fill="${SKY}"/>${stars(81)}<path d="M0 84l60-6 80 4 100-8 160 6v14H0z" fill="${n?"#0f1222":"#4f5a48"}"/><rect y="90" width="400" height="60" fill="${WATER}"/>`);
    // a steel rail bridge across the river
    p.push(`<path d="M0 52h400v6H0z" fill="#3a3f48"/><path d="M0 72h400v4H0z" fill="#2c3038"/>${Array.from({length:10},(_,i)=>`<path d="M${i*44} 52l22 20M${i*44+44} 52l-22 20" stroke="#3a3f48" stroke-width="2"/>`).join("")}${[60,200,340].map(x=>`<rect x="${x-6}" y="76" width="12" height="40" fill="#2a2d33"/>`).join("")}`);
    p.push(`${skiSide(240,120,.5,"#ff3d7f")}<path d="M150 124q40-8 70-2" stroke="#e8f7ff" stroke-width="2.2" fill="none" opacity=".7"/><path d="M120 128q50-6 96 0" stroke="#e8f7ff" stroke-width="1.2" fill="none" opacity=".4"/>`);
    g.push(n?`<path d="M0 110h400" stroke="#ffd27a" stroke-width="1" opacity=".18"/>`+lamp(200,60,"y",26):"");
  }
  if(k==="county"){
    p.push(`<rect width="400" height="150" fill="#5e646b"/><rect y="118" width="400" height="32" fill="#4a4f55"/><rect x="40" y="94" width="200" height="12" fill="#3a3e44"/><path d="M50 106v12M230 106v12" stroke="#2c3036" stroke-width="5"/>`);
    p.push(`<rect x="270" y="30" width="80" height="88" fill="#3a3e44"/><rect x="278" y="38" width="64" height="40" fill="#6a7078"/>`);
    p.push(`<g stroke="#1e2126" stroke-width="5">${Array.from({length:17},(_,i)=>`<path d="M${12+i*24} 0v150"/>`).join("")}</g><path d="M0 20h400M0 130h400" stroke="#1e2126" stroke-width="6"/>`);
    g.push(`<rect x="150" y="2" width="100" height="5" fill="#eef4ff" opacity=".9"/>`+lamp(200,8,"c",60));
  }
  if(k==="boat"){
    p.push(`<rect width="400" height="150" fill="#5a3f2a"/>${Array.from({length:16},(_,i)=>`<path d="M0 ${i*10}h400" stroke="#00000022"/>`).join("")}`);
    p.push(`${[80,320].map(x=>`<circle cx="${x}" cy="54" r="22" fill="#2a1d14"/><circle cx="${x}" cy="54" r="17" fill="${SKY}"/>`).join("")}<rect y="116" width="400" height="34" fill="#3a2a1d"/>`);
    p.push(`<rect x="140" y="88" width="130" height="30" rx="4" fill="#6a7a6e"/><rect x="146" y="82" width="40" height="10" rx="4" fill="#d8d4ca"/><rect x="300" y="86" width="40" height="30" fill="#e8e4da"/><path d="M314 96h12M320 90v12" stroke="#c2392b" stroke-width="3"/><rect x="30" y="80" width="60" height="36" fill="#4a3322"/><rect x="36" y="70" width="10" height="10" fill="#9ab"/><rect x="52" y="72" width="8" height="8" fill="#c9a"/>`);
    g.push(`<path d="M220 0v30" stroke="#222"/><path d="M210 36q10-10 20 0z" fill="#e0b050"/>`+lamp(220,36,"y",46));
  }
  if(k==="office"){
    p.push(`<rect width="400" height="150" fill="#8a8f86"/><rect y="0" width="400" height="16" fill="#d8dcd4"/><rect x="20" y="24" width="150" height="66" fill="${SKY}"/>${skyline(90,"#3a4150",91,h,20,170,40)}<g stroke="#c8ccc4" stroke-width="2">${Array.from({length:11},(_,i)=>`<path d="M20 ${28+i*6}h150"/>`).join("")}</g>`);
    p.push(`<rect x="210" y="30" width="34" height="80" fill="#6e7468"/>${[0,1,2,3].map(i=>`<rect x="214" y="${34+i*19}" width="26" height="15" fill="#7c8276"/><rect x="223" y="${39+i*19}" width="8" height="3" fill="#cfd3c8"/>`).join("")}<rect x="270" y="48" width="110" height="60" fill="#e8e6dc"/><rect x="276" y="54" width="20" height="14" fill="#c9c5b6"/><rect x="300" y="54" width="20" height="14" fill="#c9c5b6"/>`);
    p.push(`<rect y="104" width="400" height="46" fill="#5a5e58"/><rect x="40" y="96" width="220" height="10" fill="#6b5a44"/><rect x="40" y="106" width="220" height="40" fill="#5a4a38"/><rect x="70" y="84" width="40" height="12" fill="#e8e6dc"/><rect x="150" y="86" width="8" height="10" rx="2" fill="#f2f0ea"/>`);
    g.push(`<rect x="60" y="2" width="120" height="5" fill="#eef4ff" opacity=".9"/><rect x="240" y="2" width="120" height="5" fill="#eef4ff" opacity=".9"/>`+(n?lamp(120,8,"c",44)+lamp(300,8,"c",44):""));
  }
  if(k==="alley"){inside=0;
    let br="";for(let i=0;i<140;i++)br+=`<path d="M${(i%14)*10+(Math.floor(i/14)%2?5:0)} ${Math.floor(i/14)*15}v7"/>`;
    p.push(`<rect width="400" height="150" fill="${SKY}"/>${stars(97)}<path d="M0 0h140v150H0z" fill="#4a2a24"/><path d="M260 0h140v150H260z" fill="#3e2420"/><g stroke="#00000033">${br}</g><path d="M140 0l40 40v110h-40z" fill="#2e1a16"/><path d="M260 0l-40 40v110h40z" fill="#2a1814"/>`);
    p.push(`${skyline(40,n?"#0e1220":"#6a7690",99,h,180,220)}<rect x="180" y="40" width="40" height="110" fill="#1e1e24"/><path d="M0 150l180-40h40l180 40z" fill="#2a2c32"/>`);
    p.push(`<rect x="292" y="104" width="70" height="34" rx="2" fill="#2f5f46"/><rect x="288" y="100" width="78" height="6" fill="#244a37"/><g stroke="#1a1a1e" stroke-width="2.4" fill="none"><path d="M30 20h70v24H30zM30 60h70v24H30z"/><path d="M40 44l14 16M90 44l-14 16"/></g>`);
    g.push(`<path d="M120 0v40" stroke="#222"/>`+lamp(120,44,"y",36)+(n?`<path d="M150 140h60" stroke="#ffd27a" stroke-width="1.4" opacity=".3"/>`:""));
  }
  if(k==="apt"){
    p.push(`<rect width="400" height="150" fill="#3e4a5a"/><rect y="116" width="400" height="34" fill="#5a4030"/>`);
    p.push(`<rect x="250" y="14" width="126" height="84" fill="${SKY}"/>${stars(107)}${skyline(98,"#0e1220",109,h,250,376,40)}<rect x="250" y="14" width="126" height="84" fill="none" stroke="#2a2f38" stroke-width="5"/><path d="M313 14v84" stroke="#2a2f38" stroke-width="3"/>`);
    p.push(`<path d="M30 96h170a10 10 0 0 1 10 10v24H20v-24a10 10 0 0 1 10-10z" fill="#c97b4a"/><rect x="36" y="84" width="158" height="16" rx="7" fill="#d98c5a"/><rect x="60" y="88" width="24" height="16" rx="5" fill="#2f6b6f"/>`);
    p.push(`<rect x="214" y="104" width="30" height="26" fill="#3a2c22"/><circle cx="229" cy="100" r="11" fill="#111"/><circle cx="229" cy="100" r="3" fill="#c2492f"/><path d="M380 118c0-16 8-22 8-38m0 38c0-14-6-20-10-28" stroke="#3f8f4f" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="372" y="114" width="22" height="16" fill="#c46a3a"/>`);
    g.push(`<path d="M18 40v54" stroke="#2a2a2a" stroke-width="2"/><path d="M8 40h20l-4-12H12z" fill="#e8c88a"/>`+lamp(18,36,"y",42));
  }
  if(k==="black")return `<svg class="scene-art" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="150" fill="#000"/></svg>`;
  const dim=n?(inside?.36:.26):h<7||h>=18?.12:0;
  if(dim)p.push(`<rect width="400" height="150" fill="#05071a" opacity="${dim}"/>`);
  const rad=(id,c)=>`<radialGradient id="${u}${id}"><stop offset="0" stop-color="${c}" stop-opacity=".55"/><stop offset=".35" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const defs=`<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ska}"/><stop offset="1" stop-color="${skb}"/></linearGradient><linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${n?"#0d2236":"#1f7c94"}"/><stop offset="1" stop-color="${n?"#050b14":"#0b3f52"}"/></linearGradient>${rad("y","#ffd27a")}${rad("c","#bfe8ff")}<filter id="${u}g" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="${n?2.4:1.1}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  return `<svg class="scene-art" viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs}${p.join("")}${g.join("")}</svg>`;
}

// The picture for a panel: the drawing, with the photograph of the place laid over it when there is one.
function picHTML(o){
  const bg=o.bg,h=o.h==null?S.h:o.h;
  PICPEND="";
  if(bg==="black")return setArt("black",h);
  const shot=panelPic(o,h),alt=shot===o.pic?o.alt:"";
  // A conversation can hold its establishing shot (alt); cutaways use the current panel's illustrated cast until its own photo arrives.
  if(shot&&artUse()&&(artMay(shot)||alt&&artHas(alt))){
    if(artMay(shot))artWant(shot,99);
    const use=artHas(shot)?shot:!o.full&&alt&&artHas(alt)?alt:"";
    if(use!==shot&&artMay(shot))PICPEND=shot;
    if(use)return (L[bg]?scene(bg,h,o.o||(bg===S.at?placeOpts(bg):{})):setArt(SETS[bg]!==undefined?bg:"alley",h))+artImg(use,960,540,"cine-img scn");
  }
  // a place without options of its own is shown as it is now: your home furnished, the party on, the chop shop running
  if(L[bg]){const so=o.o||(bg===S.at||bg==="home"?placeOpts(bg):{}),ph=so.set?null:photoPick(bg,h,so);
    return scene(bg,h,so)+(ph?artImg(ph.k,960,720,"cine-img"+ph.fx):"")+(ph&&ph.tint?`<i class="tint ${ph.tint}"></i>`:"")}
  const key=(SETS[bg]!==undefined?bg:"alley")+(dark(h)?"-night":"-day");
  let ph="";if(artUse()&&artMay(key)){artWant(key,95);if(artHas(key))ph=artImg(key,960,720,"cine-img")}
  return setArt(SETS[bg]!==undefined?bg:"alley",h)+ph;
}
let PICPEND="";
// The photograph the open dialog was waiting for has been made: lay it over what is showing, and it fades in.
function picLate(){
  const c=$("sheet").querySelector(".cpic[data-pend]");if(!c||!open())return;
  const k=c.dataset.pend;if(!artHas(k))return;
  c.removeAttribute("data-pend");
  const t=document.createElement("template");t.innerHTML=artImg(k,960,540,"cine-img scn");
  c.insertBefore(t.content.firstChild,c.querySelector(".cwho, .cslate"));
}
// What a picture dialog shows above its words: the picture, and the faces of who is in it along the bottom.
function cineHead(o){
  const w=(o.who||[]).filter(x=>x&&(P[x[0]]||FACE[x[0]])).slice(0,3),n=w.length;
  const fs=o.full?240:n>=3?76:n===2?92:104;
  const pic=picHTML(o);
  const where=L[o.bg]?.n||SETS[o.bg]||"";
  const slate=o.full?`<div class="cslate" id="shot-slate">${where?`<span>${esc(where)}</span>`:""}<span>Shot ${o.frame+1} / ${o.frames}</span><i aria-hidden="true" style="--progress:${(o.frame+1)/o.frames}"></i></div>`:"";
  return `<div class="cpic${o.bg==="black"?" blk":""}${o.full&&o.frame%2?" reverse":""}"${PICPEND?` data-pend="${PICPEND}"`:""}>${pic}${n?`<div class="cwho n${n}">${w.map(([k,m])=>`<span>${face(k,m||(P[k]?moodOf(k):"flat"),fs)}<b>${esc(nm(k))}</b></span>`).join("")}</div>`:""}${slate}</div>`;
}
// The words of a panel: narration, then who says what.
const nm=k=>k==="you"?"You":P[k]?P[k].n:({reyes:"Reyes",vance:"Vance",lena:"Lena",fitz:"Fitz",carol:"Carol",ia:"Gray suit",crew:"Him"})[k]||"";
function panelText(pn){
  let i=0;const t=[];
  if(pn.cap)t.push(`<p class="cap" style="--d:${i++}">${pn.cap}</p>`);
  for(const [k,x] of pn.say||[])t.push(`<p class="say${k==="you"?" me":""}" style="--d:${i++}">${nm(k)?`<b>${esc(nm(k))}</b>`:""}${x}</p>`);
  return t.join("");
}
// Plays panels one after another. The last one carries the choices (end); with none, a single button closes it.
// Each step is an ordinary dialog, so a choice can open the next one and anything queued waits until the scene is over.
function cut(t,panels,end,lock){
  panels=(panels||[]).filter(Boolean);if(!panels.length){if(end&&end.length)modal(t,"",end,lock);return}
  // every panel's photograph is asked for as the scene opens, in order, so the later ones are being made while the first are read
  if(artUse())panels.forEach((p,i)=>{const shot=panelPic(p,p.h==null?S.h:p.h);if(shot&&artMay(shot))artWant(shot,90-i)});
  const run=i=>{const pn=panels[i],last=i===panels.length-1;
    const ch=last?(end&&end.length?end:[["Go on",0]]):[["Skip",()=>run(panels.length-1)],["Next",()=>run(i+1)]];
    modal(t,panelText(pn),ch,i===0&&lock,{...pn,full:1,frame:i,frames:panels.length});
    if(i>0)$('sheet').querySelector('h3[tabindex]')?.focus({preventScroll:true})};
  run(0);
}

// Story dialogs written before cutaways existed get a picture from their title: where it happens, at what hour, and who.
// h -1 means the clock's hour. The title lookup uses the part before " · ", like the faces in whoOf.
const CINE={
 "Pier 4":{bg:"docks",h:2,o:{vance:1}},"Tuesday":{bg:"docks",h:6,o:{vance:1}},"The ledger":{bg:"office",h:-1},"By the book":{bg:"office",h:-1,who:[["kow","flat"]]},
 "County":{bg:"county",h:10},"6 a.m.":{bg:"home",h:6},"Delivered":{bg:"river",h:-1},"In the river":{bg:"river",h:-1},"Clean away":{bg:"river",h:-1},"Got away":{bg:"river",h:-1},
 "Load's in":{bg:"docks",h:3},"The Second Wind":{bg:"docks",h:1},"Blown":{bg:"docks",h:2},"The marina job":{bg:"lake",h:-1},"Last call":{bg:"bar",h:1},
 "Fight night":{bg:"gym",h:22,o:{fight:1}},"The drag strip":{bg:"lake",h:-1},"Pink slips":{bg:"lake",h:-1},"Red and blue":{bg:"alley",h:-1},"Jumped":{bg:"alley",h:-1},
 "Company":{bg:"home",h:-1},"Two detectives":{bg:"home",h:8},"Inspection":{bg:"garage",h:-1,o:{chop:1}},"Lucky's":{bg:"diner",h:-1,o:{lost:1}},"Owner":{bg:"garage",h:-1},
 "Both of them":{bg:"home",h:-1},"The warehouse job":{bg:"docks",h:23},"Inside":{bg:"docks",h:23},"It goes sideways":{bg:"alley",h:-1},"The back room":{bg:"bar",h:-1},
 "Blackjack":{bg:"bar",h:-1},"A van":{bg:"alley",h:-1},"Wrong corner":{bg:"alley",h:-1},"Gray suit":{bg:"diner",h:-1},"Move somewhere better":{bg:"home",h:-1},
 "Word gets out":{bg:"lake",h:-1},"Swim":{bg:"river",h:3},"Pickup":{bg:"alley",h:-1}};
function cineOf(t){const c=CINE[String(t).split(" · ")[0]];if(!c)return null;const o=Object.assign({},c);if(o.h===-1)o.h=S.h;return o}
