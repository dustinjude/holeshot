// ---------- drawn stand-ins ----------
// Joined into tour.js at //@kinds (docs/tour/tech.md 1.3, 4.11). Until a photograph exists (photo.js, P3, lays them over
// these), every picture in the story is drawn here: one 3:4 scene per kind of place (pits, shop, home, hotel, eat, bar,
// club, beach, water, street...) and per travel set (the gate, the plane, the motel, the hauler...), by day or by night,
// plus the drawn panels that never get a photograph (a phone, a ring, a video call, black, the handlebars, an insert,
// the kiss and the morning). Faces are faceStub: initials on the pack's accent, with the mood as the ring's colour.
// Every drawing is an inline SVG with a 300 by 400 view box, scaled to cover its box, so it crops like a photograph.
// The accent is the CSS variable --accent (set by the pack), used through the class "ac" so a town recolours itself.

let KSEQ=0;
// A tiny seeded random, so the same place is drawn the same way every time.
const krng=s=>{let x=(s|0)||1;return ()=>((x=Math.imul(x^x>>>15,2246822519)^Math.imul(x^x>>>13,3266489917),(x>>>0)%10007)/10007)};
const khash=s=>{let h=7;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
// The light a panel is drawn in: its own, else the slot's (Evening and Night are night, as the kits are, tech 5.3).
const lightOf=(pn={})=>pn.light||(S&&S.sl>=2?"night":"day");

// The defs every drawing shares: the sky, the water, two glows and a soft vignette. u keeps the ids unique in the page.
function kdefs(u,n){
  const sky=n?["#050a18","#16233d"]:["#7cc6e0","#e8f2ee"],sea=n?["#0b1d30","#03070d"]:["#2a8aa0","#0d3f52"];
  const rad=(id,c,o)=>`<radialGradient id="${u}${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  return `<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>`+
    `<linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sea[0]}"/><stop offset="1" stop-color="${sea[1]}"/></linearGradient>`+
    rad("y","#ffd27a",.6)+rad("c","#bfe8ff",.5)+rad("a","#fff",.35)+
    `<radialGradient id="${u}v" cx=".5" cy=".42" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>`;
}
// Pieces the scenes are built from.
const K={
  sky:(u,h=400)=>`<rect width="300" height="${h}" fill="url(#${u}k)"/>`,
  sea:(u,y)=>`<rect y="${y}" width="300" height="${400-y}" fill="url(#${u}w)"/><path d="M20 ${y+14}h40M120 ${y+22}h60M220 ${y+12}h50M60 ${y+40}h70M190 ${y+52}h80" stroke="#fff" stroke-opacity=".18" stroke-width="2"/>`,
  stars:(n,seed)=>{if(!n)return "";const q=krng(seed);let t="";for(let i=0;i<26;i++)t+=`<circle cx="${(q()*300).toFixed(0)}" cy="${(q()*120).toFixed(0)}" r="${(.4+q()*.9).toFixed(1)}" fill="#fff" opacity="${(.3+q()*.6).toFixed(2)}"/>`;return t},
  skyline:(y,c,seed,n)=>{const q=krng(seed);let x=0,t="",w="";while(x<300){const bw=14+q()*30,bh=20+q()*70;t+=`<rect x="${x.toFixed(0)}" y="${(y-bh).toFixed(0)}" width="${bw.toFixed(0)}" height="${bh.toFixed(0)}"/>`;
      if(n)for(let i=0;i<4;i++)if(q()<.5)w+=`<rect x="${(x+3+q()*(bw-6)).toFixed(0)}" y="${(y-bh+5+q()*(bh-10)).toFixed(0)}" width="2" height="3"/>`;x+=bw+2}
    return `<g fill="${c}">${t}</g>`+(w?`<g fill="#ffd88a" opacity=".8">${w}</g>`:"")},
  lamp:(u,x,y,r=40,c="y")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u}${c})"/><circle cx="${x}" cy="${y}" r="3" fill="#fff4d6"/>`,
  palm:(x,y,s=1,c="#14281c")=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-3 0q4-60 10-110h4q-4 50-8 110z"/><path d="M8-110q-40-6-60 18q30-14 60-14zM8-110q40-8 62 14q-30-12-62-10zM8-110q-10-30-40-40q26 16 40 42zM8-110q14-30 42-36q-26 14-40 38z"/></g>`,
  boat:(x,y,s=1,c="#e9e6dc")=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-40 0h80l-10 12h-62z" fill="${c}"/><path d="M-20 0v-12h26l8 12z" fill="${c}" opacity=".85"/><path d="M-38 12h76" stroke="#000" stroke-opacity=".25"/></g>`,
  ski:(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-60 0q4-14 30-18h70q20 2 26 14l-6 6h-114z" fill="#e8ecef"/><path d="M-40-16h60l-6 8h-52z" class="ac"/><path d="M10-18l10-16h6l-6 16z" fill="#2b3036"/><path d="M-50 8h104" stroke="#2b3036" stroke-width="4"/><path d="M-40 8l-8 30M40 8l8 30" stroke="#55606a" stroke-width="4"/></g>`,
  canopy:(x,y,w)=>`<g><path d="M${x} ${y}l${w/2} -26l${w/2} 26z" class="ac"/><path d="M${x} ${y}h${w}" stroke="#fff" stroke-opacity=".5"/><path d="M${x+4} ${y}v40M${x+w-4} ${y}v40" stroke="#c9ced3" stroke-width="2"/></g>`,
  table:(x,y,w=70)=>`<g><ellipse cx="${x}" cy="${y}" rx="${w/2}" ry="${w/8}" fill="#e9e3d6"/><path d="M${x} ${y+4}v34" stroke="#3a332c" stroke-width="4"/><path d="M${x-w/2-14} ${y+6}v30M${x+w/2+14} ${y+6}v30" stroke="#4a3f35" stroke-width="5"/></g>`,
  floor:(y,c)=>`<rect y="${y}" width="300" height="${400-y}" fill="${c}"/>`,
  window:(u,x,y,w,h,n,seed)=>`<clipPath id="${u}c${x}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${u}c${x})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${u}k)"/>${K.stars(n,seed)}${K.skyline(y+h,n?"#0b1222":"#7d8ea8",seed,n)}</g>`+
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#1d2228" stroke-width="6"/><path d="M${x+w/2} ${y}v${h}" stroke="#1d2228" stroke-width="3"/>`,
  bulbs:(u,y,seed)=>{const q=krng(seed);let t=`<path d="M0 ${y}q75 20 150 0t150 0" stroke="#2a2a2a" fill="none"/>`;for(let i=0;i<16;i++){const x=i*19+6;t+=`<circle cx="${x}" cy="${(y+10*Math.sin(x/300*Math.PI*2)).toFixed(1)}" r="2.6" fill="${q()<.5?"#ffd88a":"#ffe9b8"}"/>`}return t},
  beams:()=>`<g opacity=".55"><path d="M150 0L60 400h40z" class="ac"/><path d="M150 0L220 400h50z" fill="#8a5cff"/><path d="M150 0L10 260v30z" fill="#ff4fa3"/><path d="M150 0L300 220v40z" class="ac"/></g>`,
};
const kwrap=(u,n,body,dim)=>`<svg class="kart" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${kdefs(u,n)}${body}`+
  `${dim?`<rect width="300" height="400" fill="#04060f" opacity="${dim}"/>`:""}<rect width="300" height="400" fill="url(#${u}v)"/></svg>`;

// The place kinds, and the travel sets as the kind they look like. Anything unknown is drawn as the street.
const KALIAS={venue:"pits",paddock:"pits",garage:"shop",work:"shop",yard:"shop",techbay:"shop",hauler:"hauler",box:"hauler",house:"home",stay:"home",
  apartment:"home",cafe:"eat",restaurant:"eat",food:"eat",lounge:"bar",party:"club",marina:"water",dock:"water",harbour:"water",harbor:"water",
  pier:"water",river:"water",lake:"water",market:"street",souq:"street",square:"street",church:"street",office:"office",precinct:"office",
  teamhotel:"hotel",lobby:"hotel",crewmotel:"motel",niceplace:"balcony",meeting:"tent",medtent:"tent",grandstand:"pits",boat:"water",studio:"club"};
function kindScene(kind,n,seed){
  const u="k"+(++KSEQ),k=KALIAS[kind]||kind,q=krng(seed),warm=n?"#2b2118":"#cdb79a";
  let b="",dim=0;
  switch(k){
    case "pits":
      b=K.sky(u)+K.stars(n,seed)+K.skyline(205,n?"#0d1526":"#93a3b6",seed,n)+K.sea(u,205)+`<rect y="250" width="300" height="150" fill="${n?"#26292e":"#b9b2a4"}"/>`+
        K.canopy(10,262,90)+K.canopy(110,256,80)+K.canopy(200,262,90)+K.ski(150,350,1.3)+(n?K.lamp(u,60,236,60)+K.lamp(240,240,60):"");break;
    case "shop":case "hauler":
      b=`<rect width="300" height="400" fill="${n?"#1c2228":"#59626a"}"/>`+(k==="shop"?K.window(u,40,60,220,170,n,seed)+`<path d="M40 60h220v40H40z" fill="#3b434a"/>${Array.from({length:6},(_,i)=>`<path d="M40 ${64+i*6}h220" stroke="#2a3036"/>`).join("")}`:
        `<rect x="20" y="40" width="260" height="190" fill="#2f363d"/>${Array.from({length:40},()=>`<rect x="${(30+q()*240).toFixed(0)}" y="${(50+q()*170).toFixed(0)}" width="3" height="${(10+q()*16).toFixed(0)}" fill="#9aa4ad"/>`).join("")}`)+
        K.floor(250,n?"#30363c":"#8c8f8f")+K.ski(150,320,1.5)+`<path d="M150 0v30" stroke="#111"/><path d="M130 30h40l-6 8h-28z" fill="#e8e3d0"/>`+K.lamp(u,150,40,n?90:50,"c");break;
    case "home":
      b=`<rect width="300" height="400" fill="${n?"#2a2420":"#e8dcc6"}"/>`+K.window(u,170,70,100,130,n,seed)+K.stars(0)+K.floor(270,n?"#3a2a1e":"#a77b52")+
        `<path d="M20 250h150a12 12 0 0 1 12 12v40H8v-40a12 12 0 0 1 12-12z" fill="#b7684a"/><rect x="26" y="232" width="138" height="24" rx="10" fill="#c97b5a"/><rect x="40" y="238" width="26" height="20" rx="6" class="ac"/>`+
        `<path d="M250 270c0-30 14-40 14-70m0 70c0-24-10-34-16-50" stroke="#3f8f4f" stroke-width="7" fill="none"/><rect x="238" y="268" width="30" height="24" fill="#c46a3a"/>`+K.lamp(u,40,200,n?70:30);dim=n?.15:0;break;
    case "hotel":
      b=`<rect width="300" height="400" fill="${n?"#1e1a16":"#efe7da"}"/>`+K.window(u,20,40,260,170,n,seed)+`<path d="M20 40v170M107 40v170M193 40v170M280 40v170" stroke="#2c2620" stroke-width="5"/>`+
        K.floor(250,n?"#2c2824":"#d6d0c4")+`<path d="M0 300l300-20M0 340l300-30M0 390l300-40" stroke="#00000018"/><rect x="40" y="250" width="120" height="40" fill="#4a3a2c"/><rect x="36" y="244" width="128" height="8" class="ac"/>`+
        `<rect x="210" y="200" width="20" height="60" rx="8" fill="#2f6b4a"/><rect x="204" y="256" width="32" height="30" fill="#6b5844"/>`+(n?K.lamp(u,100,230,80):"");break;
    case "motel":
      b=`<rect width="300" height="400" fill="${n?"#1d1e22":"#cfc6b4"}"/>`+`<rect x="30" y="60" width="120" height="100" fill="${n?"#f2a64a":"url(#"+u+"k)"}" opacity="${n?.55:1}"/>${Array.from({length:9},(_,i)=>`<path d="M30 ${66+i*11}h120" stroke="#2a2a2a" stroke-width="3"/>`).join("")}`+
        `<rect x="40" y="150" width="60" height="24" fill="#c9c4b6"/>`+K.floor(270,n?"#2a2a30":"#7b6f62")+`<rect x="150" y="220" width="150" height="80" fill="#e6e2d8"/><rect x="150" y="210" width="150" height="16" fill="#b9b1a2"/><rect x="40" y="300" width="70" height="40" rx="6" class="ac"/>`;dim=n?.2:0;break;
    case "balcony":
      b=K.sky(u)+K.stars(n,seed)+K.sea(u,190)+`${Array.from({length:4},(_,i)=>K.boat(40+i*70+q()*20,210+q()*30,.3+q()*.2,n?"#1b2433":"#f4f1e8")).join("")}`+
        `<rect y="290" width="300" height="110" fill="${n?"#2a2420":"#d8cbb4"}"/><path d="M0 260h300" stroke="#e8e4dc" stroke-width="4"/>${Array.from({length:16},(_,i)=>`<path d="M${i*20+6} 260v30" stroke="#e8e4dc" stroke-width="2"/>`).join("")}`+
        `<path d="M0 0q30 140 10 300H0z" fill="#efe9dd" opacity=".8"/><path d="M60 300v-50h40v50M200 300v-50h40v50" stroke="#a37b4e" stroke-width="5" fill="none"/>`+(n?`<path d="M150 255l-4-16h8z" fill="#e8f1ff" opacity=".7"/>`:"");break;
    case "hallway":
      b=`<rect width="300" height="400" fill="${n?"#1b1814":"#cdbfa7"}"/><path d="M0 0l120 150h60L300 0zM0 400l120-150h60l120 150z" fill="${n?"#2a221a":"#a68e6a"}"/><rect x="120" y="150" width="60" height="100" fill="${n?"#0c2a18":"#e8e0cc"}"/>`+
        `${[30,70].map((x,i)=>`<path d="M${x} ${40+i*50}v${300-i*100}" stroke="#4a3a2a" stroke-width="${10-i*4}"/>`).join("")}`+(n?`<rect x="140" y="160" width="20" height="8" fill="#2bd46a"/>`+K.lamp(u,150,200,40,"c"):"");break;
    case "eat":
      b=K.sky(u)+K.stars(n,seed)+K.skyline(200,n?"#0d1526":"#93a3b6",seed,n)+K.sea(u,200)+`<rect y="240" width="300" height="160" fill="${n?"#2a2622":"#c9b89a"}"/>`+
        `<path d="M0 70h300v40H0z" class="ac"/>${Array.from({length:8},(_,i)=>`<path d="M${i*40} 70h20v40h-20z" fill="#fff" opacity=".7"/>`).join("")}<path d="M0 110q15 14 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0" fill="#fff" opacity=".7"/>`+
        K.table(80,300)+K.table(220,310)+(n?K.bulbs(u,130,seed)+K.lamp(u,80,280,50)+K.lamp(u,220,290,50):"");break;
    case "bar":
      b=`<rect width="300" height="400" fill="#1d1410"/><rect y="40" width="300" height="160" fill="#2a1d16"/>${Array.from({length:3},(_,r)=>Array.from({length:12},(_,i)=>`<rect x="${14+i*24}" y="${60+r*44}" width="8" height="${22+q()*8}" rx="2" fill="${["#8a2f3c","#3f6b4a","#c99a3a","#6a7a9a"][(i+r)%4]}"/>`).join("")).join("")}`+
        `<path d="M0 150h300M0 194h300" stroke="#3a281e" stroke-width="4"/><rect y="250" width="300" height="70" fill="#3b2418"/><rect y="244" width="300" height="10" class="ac"/>`+K.floor(320,"#120c0a")+
        [60,150,240].map(x=>`<path d="M${x} 0v40" stroke="#222"/>${K.lamp(u,x,44,46)}`).join("");break;
    case "club":
      b=`<rect width="300" height="400" fill="#0a0612"/>`+K.beams()+`<g fill="#05030a">${Array.from({length:14},()=>{const x=q()*300,y=300+q()*40;return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="14" ry="${(50+q()*20).toFixed(0)}"/><circle cx="${x.toFixed(0)}" cy="${(y-58).toFixed(0)}" r="11"/>`}).join("")}</g>`+
        K.lamp(u,150,20,90,"a");break;
    case "beach":
      b=K.sky(u)+K.stars(n,seed)+(n?"":`<circle cx="230" cy="90" r="26" fill="#fff6d8" opacity=".9"/>`)+K.sea(u,180)+`<path d="M0 260q150-30 300 0v140H0z" fill="${n?"#3a3428":"#e9d7a8"}"/>`+
        K.boat(90,268,.7)+K.boat(200,262,.5,"#d8e4ea")+K.palm(40,330,1.1)+K.palm(270,320,.9)+(n?`<g>${K.lamp(u,150,320,40)}<path d="M140 330l10-18 10 18z" fill="#ff9a3a"/></g>`:"");break;
    case "water":
      b=K.sky(u)+K.stars(n,seed)+K.skyline(170,n?"#0d1526":"#93a3b6",seed,n)+K.sea(u,170)+K.boat(70,210,.6)+K.boat(240,200,.5,"#d8e4ea")+
        `<path d="M110 400L140 230h20L190 400z" fill="${n?"#3a2a1d":"#8a6a4a"}"/>${Array.from({length:12},(_,i)=>{const t=i/11,y=230+t*170;return `<path d="M${140-t*30} ${y}h${20+t*60}" stroke="#2c2018" stroke-width="${1+t*2}"/>`}).join("")}`+
        (n?K.lamp(u,140,226,50):"");break;
    case "office":
      b=`<rect width="300" height="400" fill="${n?"#22262a":"#9aa09a"}"/>`+K.window(u,30,50,140,110,n,seed)+`${Array.from({length:10},(_,i)=>`<path d="M30 ${54+i*10}h140" stroke="#c8ccc4" stroke-width="2"/>`).join("")}`+
        K.floor(270,n?"#2a2e30":"#5a5e58")+`<rect x="40" y="240" width="220" height="14" fill="#6b5a44"/><rect x="40" y="254" width="220" height="60" fill="#5a4a38"/><rect x="200" y="60" width="70" height="170" fill="#6e7468"/>`+K.lamp(u,150,10,80,"c");break;
    case "gate":
      b=K.sky(u)+K.stars(n,seed)+`<path d="M0 230h300" stroke="#4a5058"/><g fill="${n?"#cfd6de":"#f4f6f8"}"><path d="M40 220h180l30-12h-200z"/><path d="M120 214l40-40h14l-20 40z"/><path d="M200 212l20-26h10l-10 26z"/></g>`+
        `<rect y="230" width="300" height="20" fill="${n?"#1e2228":"#9aa0a6"}"/>${[0,75,150,225].map(x=>`<path d="M${x} 0v260" stroke="#2a3038" stroke-width="5"/>`).join("")}<path d="M0 260h300" stroke="#2a3038" stroke-width="6"/>`+
        K.floor(260,n?"#24282e":"#c2c6ca")+`${Array.from({length:6},(_,i)=>`<rect x="${20+i*46}" y="320" width="38" height="16" rx="4" fill="#3c4650"/><rect x="${20+i*46}" y="300" width="38" height="20" rx="4" fill="#4a5560"/>`).join("")}`;break;
    case "plane":
      b=`<rect width="300" height="400" fill="#d9dcdf"/><rect x="50" y="60" width="200" height="270" rx="90" fill="#bfc4c9"/><g><clipPath id="${u}p"><rect x="66" y="78" width="168" height="234" rx="78"/></clipPath>`+
        `<g clip-path="url(#${u}p)">${K.sky(u)}${K.stars(n,seed)}${n?`<g fill="#ffcf7a">${Array.from({length:40},()=>`<circle cx="${(66+q()*168).toFixed(0)}" cy="${(250+q()*60).toFixed(0)}" r="1"/>`).join("")}</g>`:`<path d="M60 250q60-20 120 0t120 0v80H60z" fill="#fff"/>`}`+
        `<path d="M66 230l168-40v14l-168 50z" fill="${n?"#3a3f48":"#e9ecef"}"/>${n?`<circle cx="226" cy="196" r="4" fill="#ff3b3b"/>`:""}</g></g>`;dim=n?.1:0;break;
    case "truckcab":
      b=K.sky(u)+K.stars(n,seed)+`<path d="M0 230h300v170H0z" fill="${n?"#141820":"#7a7f6a"}"/><path d="M130 230h40l80 170H50z" fill="#2c2f36"/><path d="M150 240v12M150 270v18M150 310v26" stroke="#e8c84a" stroke-width="4"/>`+
        `<path d="M0 0h300v40q-150-20-300 0zM0 300q150-30 300 0v100H0z" fill="#16181c"/><circle cx="90" cy="350" r="40" fill="none" stroke="#2c2f36" stroke-width="10"/>`+(n?K.lamp(u,150,250,60,"a"):"");break;
    case "tent":
      b=`<rect width="300" height="400" fill="${n?"#1e2226":"#e9eef0"}"/><path d="M0 0l150 70L300 0v40L150 110 0 40z" class="ac" opacity=".85"/>`+K.floor(270,n?"#2a2e32":"#bfc3c2")+
        `${Array.from({length:3},(_,r)=>Array.from({length:6},(_,i)=>`<path d="M${30+i*44} ${300+r*28}h24v-18" stroke="#4a5058" stroke-width="3" fill="none"/>`).join("")).join("")}<rect x="60" y="200" width="180" height="12" fill="#9aa0a6"/>`;break;
    case "pontoon":
      b=K.sky(u)+K.stars(n,seed)+K.sea(u,190)+`<g>${[60,140,230].map(x=>`<circle cx="${x}" cy="${215+q()*10}" r="6" class="ac"/>`).join("")}</g><path d="M0 300h300v100H0z" fill="${n?"#2a2e30":"#c9ccc8"}"/>`+
        `${Array.from({length:8},(_,i)=>`<path d="M${i*40} 300v100" stroke="#00000022"/>`).join("")}`;break;
    default:
      b=K.sky(u)+K.stars(n,seed)+K.skyline(260,n?"#141c2e":"#8c96a8",seed,n)+`<path d="M0 260h300v140H0z" fill="${n?"#1e2024":"#9b9488"}"/>`+K.palm(50,300,1)+K.palm(250,290,.8)+
        (n?K.bulbs(u,180,seed)+K.lamp(u,150,250,60):"")+`<path d="M120 400l20-140h20l20 140z" fill="${warm}" opacity=".35"/>`;
  }
  return kwrap(u,n,b,dim);
}
// What a backdrop reference is drawn as: its place's kind (looked up in its pack), a travel set by its id, or the street.
function bgKind(x){
  const b=typeof HOOK.bg==="function"?HOOK.bg(x):null;
  if(b&&b.kind==="place"){const pl=(((PK[b.c]||{}).city||{}).places||{})[b.id]||{};return {kind:pl.kind||"street",dim:!!pl.dim,n:b.n,id:b.c+":"+b.id}}
  if(b&&b.kind==="set")return {kind:b.id,n:b.n,id:"tr:"+b.id};
  if(b&&b.kind==="black")return {kind:"black"};
  const at=x&&L[x];return at?{kind:at.kind||"street",dim:!!at.dim,n:at.n,id:x}:{kind:"street",n:"",id:String(x||"")};
}
// The drawn picture of a backdrop in a light.
function drawBg(x,light){
  const b=bgKind(x);if(b.kind==="black")return `<svg class="kart" viewBox="0 0 300 400" aria-hidden="true"><rect width="300" height="400" fill="#000"/></svg>`;
  return kindScene(b.kind,light==="night"||light==="dim",khash(b.id));
}

// ---------- faces ----------
// faceStub: a round chip with the person's initials on the accent, the ring in the colour of their mood. P3's photo.js
// may lay a portrait over it (HOOK.face). The player has no face. o.vc marks the video call's face, which for a ♥ role is
// their video-call portrait rather than the anchor (tech 4.11 vc).
const MOODC={up:"#ffd166",flat:"#cfd8dc",down:"#6c8ca8",cold:"#8fb3ff"};
const initials=k=>{const n=(P[k]&&(P[k].full||P[k].n))||String(k||"?");const w=n.replace(/[^\p{L}\s'-]/gu,"").split(/\s+/).filter(Boolean);
  return ((w[0]||"?")[0]+(w.length>1?w[w.length-1][0]:"")).toUpperCase()};
function faceSvg(k,mood="flat"){
  const q=(P&&P[k])||{}, u="f"+(++KSEQ), h=khash(String(k||"?")), r=krng(h||7);
  const fem=typeof castOfK==="function"&&q.cast?castOfK(k)==="w":q.g==="she", role=String(q.role||"").toLowerCase();
  const isRacer=/rival|racer|rider|freestyle|champion/.test(role)||q.ri!=null;
  const isWrench=/mechanic|wrench|crew chief|fabricator|hull|shop/.test(role);
  const isMusic=/music|rapper|dj|producer|singer|club|artist/.test(role)||k==="lux"||k==="yoyi";
  const isMedia=/photo|press|host|media|journalist|promoter|agent/.test(role);
  const skins=["#e7bc98","#d49f77","#b57c56","#8a5638","#dfb08a","#c48a62"];
  const hairs=["#1a1513","#382418","#5e3d22","#121318","#7c4324","#a68b67"];
  const shirts=["#265f8f","#b84c37","#227b6c","#6c4a82","#b87a2e","#2f4656"];
  const skin=skins[h%skins.length], hair=hairs[(h>>3)%hairs.length];
  const bgAcc=q.col||shirts[(h>>5)%shirts.length];
  const topCol=isWrench?"#2a333d":isMusic?"#20182b":isMedia?"#28303b":shirts[(h>>7)%shirts.length];
  const hs=(h>>2)%3;
  // Hair back layer (for flowing waves / ponytail)
  let hairBack="";
  if(fem&&hs===0)hairBack=`<circle cx="44" cy="18" r="8" fill="${hair}"/><path d="M44 18q9 10 6 24q-6-2-8-14z" fill="${hair}"/>`;
  else if(fem&&hs===1)hairBack=`<path d="M16 26q0-16 16-17t16 17v21q-5 4-9 2l-2-10h-10l-2 10q-4 2-9-2z" fill="${hair}"/>`;
  else if(fem)hairBack=`<path d="M17 27q0-16 15-17t15 17v11q-4 4-8 2v-8h-14v8q-4 2-8-2z" fill="${hair}"/>`;
  // Outfit & role details on shoulders
  let outfit=`<path d="M10 64q3-16 22-17t22 17z" fill="${topCol}"/>`;
  if(isRacer)outfit+=`<path d="M17 52h30l3 5H14z" fill="#eef4f8" opacity=".88"/><path d="M26 47h12v5H26z" fill="${bgAcc}"/>`;
  else if(isWrench)outfit+=`<path d="M14 51h11v13H14zM39 51h11v13H39z" fill="#1b222a" opacity=".7"/>`;
  else if(isMusic)outfit+=`<path d="M24 49q8 8 16 0" stroke="#f0c85a" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  else if(isMedia)outfit+=`<path d="M24 48l8 12l8-12" stroke="#dce4ec" stroke-width="2" fill="none"/>`;
  // Hair crown / cap
  let hairFront=`<path d="M19 28q2-15 13-16t13 16q-3-7-13-7t-13 7z" fill="${hair}"/>`;
  if(fem&&hs===1)hairFront=`<path d="M18 30q2-16 14-17t14 17q-5-8-14-7t-14 7z" fill="${hair}"/>`;
  else if(!fem&&hs===2&&!isWrench)hairFront=`<path d="M19 27q0-14 13-15t13 15q-3-5-13-5t-13 5z" fill="${hair}"/><ellipse cx="32" cy="14" rx="11" ry="4.5" fill="${hair}"/>`;
  const cap=(isWrench||(!fem&&r()<.24))?`<path d="M18 24q2-12 14-12t14 12z" fill="${topCol}"/><path d="M17 24q15-4 32 0q-2 3-16 2t-16-2z" fill="#13171d"/>`:"";
  const phones=isMusic?`<path d="M17 30q0-16 15-16t15 16" stroke="#181c24" stroke-width="3" fill="none"/><rect x="14" y="25" width="4.5" height="10" rx="2" fill="${bgAcc}"/><rect x="45.5" y="25" width="4.5" height="10" rx="2" fill="${bgAcc}"/>`:"";
  // Eyes or sunglasses
  const shades=isRacer||(isMusic&&!fem)||r()>.76;
  let eyes="";
  if(shades){
    eyes=`<rect x="20" y="27" width="10.5" height="5.2" rx="2" fill="#10151c"/><rect x="33.5" y="27" width="10.5" height="5.2" rx="2" fill="#10151c"/>`+
      `<path d="M30.5 29h3M20 27.6h10.5M33.5 27.6h10.5" stroke="${bgAcc}" stroke-width="1.1"/>`+
      `<path d="M22 28.5l2.5 2M35.5 28.5l2.5 2" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>`;
  }else{
    const bY=mood==="up"?25.2:mood==="down"?26.4:25.8;
    const bL=mood==="cold"?"M21 26.2l8 .9":mood==="down"?"M21 27.4l8-1.5":"M21 "+bY+"q4-1.6 8 0";
    const bR=mood==="cold"?"M43 26.2l-8 .9":mood==="down"?"M43 27.4l-8-1.5":"M43 "+bY+"q-4-1.6-8 0";
    eyes=`<path d="${bL}" stroke="${hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`+
      `<path d="${bR}" stroke="${hair}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`+
      `<circle cx="25.5" cy="30" r="2.1" fill="#15181d"/><circle cx="38.5" cy="30" r="2.1" fill="#15181d"/>`+
      `<circle cx="26.2" cy="29.3" r=".7" fill="#fff"/><circle cx="39.2" cy="29.3" r=".7" fill="#fff"/>`;
  }
  const mouth=mood==="up"?`<path d="M26.5 38.2q5.5 4.4 11 0" stroke="#6c362c" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    :mood==="down"?`<path d="M27.5 40.2q4.5-2.8 9 0" stroke="#6c362c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
    :mood==="cold"?`<path d="M27.5 39.2h9" stroke="#6c362c" stroke-width="1.7" fill="none" stroke-linecap="round"/>`
    :`<path d="M27.5 39q4.5 1.8 9 0" stroke="#6c362c" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  return `<svg class="face-svg" viewBox="0 0 64 64" aria-hidden="true">`+
    `<defs><radialGradient id="${u}b" cx=".38" cy=".28" r=".8"><stop offset="0" stop-color="${bgAcc}" stop-opacity=".85"/><stop offset="1" stop-color="#0d131d"/></radialGradient></defs>`+
    `<rect width="64" height="64" fill="url(#${u}b)"/>`+
    hairBack+outfit+
    `<rect x="27.5" y="40" width="9" height="10" rx="4" fill="${skin}"/>`+
    `<ellipse cx="32" cy="43" rx="5.5" ry="2.2" fill="#000" opacity=".14"/>`+
    `<ellipse cx="18.5" cy="31" rx="2.5" ry="3.5" fill="${skin}"/><ellipse cx="45.5" cy="31" rx="2.5" ry="3.5" fill="${skin}"/>`+
    `<ellipse cx="32" cy="30.5" rx="${fem?12.2:12.8}" ry="${fem?14.2:14.6}" fill="${skin}"/>`+
    `<path d="M32 31.5v3.2q-1.2.8-2.2.2" stroke="#000" stroke-opacity=".16" stroke-width="1.2" fill="none" stroke-linecap="round"/>`+
    eyes+mouth+hairFront+cap+phones+
    `</svg>`;
}
function faceStub(k,mood="flat",size=44,o){
  const ph=HOOK.face?HOOK.face(k,mood,size,o||null):"";
  return `<span class="face m-${esc(mood)}" style="--s:${size}px;--mc:${MOODC[mood]||MOODC.flat}" aria-hidden="true"><b>${esc(initials(k))}</b>${faceSvg(k,mood)}${ph||""}</span>`;
}

// ---------- the drawn panels ----------
// Panels that are always drawn: what each looks like, as the contents of the picture box. who is the panel's [[k, mood]].
// kit is the sender's kit picture for a phone thread (photo.js, via cut.js), drawn blurred in place of their place's drawing.
// A place behind a phone or a call: its photograph when there is one, else its drawing.
const bgPic=(x,light)=>{const p=placePic(x,light);return p&&HOOK.artHas(p)?HOOK.artImg(p,"pic"):drawBg(x,light)};
function drawPanel(pn,light,kit){
  const n=light==="night"||light==="dim",who=arr(pn.who).filter(w=>w&&P[w[0]]),k=who[0]&&who[0][0],m=(who[0]&&who[0][1])||"flat";
  const u="k"+(++KSEQ);
  switch(pn.kind){
    case "phone":{
      // the thread over the sender's kit where they are now (or the drawing of that place), blurred: the phone in the
      // middle, the message in its bubble (and in the caption band below), and the photo a photo text carries as an inset
      const place=k&&HOOK.where(k)||S.at;
      const w=pn._w,msg=w?[w.cap,...w.say.map(x=>x[1])].filter(Boolean).join(" "):"";
      return `<div class="blur">${kit&&HOOK.artImg(kit,"pic")||bgPic(place,light)}</div><div class="phonef"><div class="ph-top">${k?faceStub(k,m,30):""}<b>${esc(k?P[k].n:"Unknown number")}</b></div>`+
        `<i class="bub l s"></i>${pn.insert?`<div class="bub l pic">${drawInsert(pn.insert)}</div>`:""}${msg?`<p class="bub l txt">${esc(msg)}</p>`:`<i class="bub l"></i>`}</div>`}
    case "ring":
      return `<div class="blur">${bgPic(k&&HOOK.where(k)||S.at,light)}</div><div class="ringf">${k?faceStub(k,m,148):""}<i></i><i></i><i></i></div>`;
    case "vc":
      return `<div class="vcf"><div class="vcin">${drawBg(k&&HOOK.where(k)||S.at,"night")}<div class="vcface">${k?faceStub(k,m,170,{vc:1}):""}</div></div><span class="pip">Camera off</span></div>`;
    case "black":return `<div class="blackf"></div>`;
    case "pov":
      return kwrap(u,n,K.sky(u)+K.stars(n,9)+K.sea(u,170)+`<path d="M-20 400q60-140 170-150q110 10 170 150z" fill="#16181c"/><path d="M20 290q130-40 260 0" stroke="#2b3036" stroke-width="14" fill="none" stroke-linecap="round"/>`+
        `<rect x="10" y="276" width="44" height="26" rx="10" fill="#0c0d10"/><rect x="246" y="276" width="44" height="26" rx="10" fill="#0c0d10"/><rect x="132" y="300" width="36" height="20" rx="4" class="ac"/>`);
    case "insert":return `<div class="insf">${drawInsert(pn.insert||"")}</div>`;
    case "kiss":
      return `<div class="kissf">${k?faceStub(k,m,230):""}</div>`;
    case "morning":
      return kwrap(u,0,`<rect width="300" height="400" fill="#efe2cc"/><rect x="170" y="40" width="110" height="150" fill="url(#${u}k)"/><path d="M170 40h110v150H170z" fill="none" stroke="#c9b494" stroke-width="6"/>`+
        `<path d="M0 260h300v140H0z" fill="#b98a5c"/><g>${[110,180].map(x=>`<path d="M${x-18} 250h36l-4 34h-28z" fill="#f6f2ea"/><path d="M${x+18} 258q14 2 10 14q-4 8-12 6" stroke="#f6f2ea" stroke-width="4" fill="none"/><ellipse cx="${x}" cy="251" rx="18" ry="4" fill="#5a3418"/>`).join("")}</g>`+K.lamp(u,225,110,120,"a"));
    case "card":return `<div class="cardf">${bgPic(pn.bg||S.at,light)}</div>`;
  }
  return drawBg(pn.bg||S.at,light);
}
// An insert from the shared library (tr-i-<id>), drawn as one object on a dark surface under a lamp.
function drawInsert(id){
  const u="k"+(++KSEQ),s=String(id);let o;
  if(/phone|burner/.test(s))o=`<rect x="110" y="170" width="80" height="140" rx="12" fill="#111"/><rect x="118" y="182" width="64" height="112" rx="4" fill="#1f3a4a"/>`;
  else if(/card|contract|receipt|napkin|letter|note/.test(s))o=`<rect x="90" y="200" width="120" height="80" rx="4" fill="#f2efe6" transform="rotate(-8 150 240)"/><path d="M104 226h70M104 240h86M104 254h50" stroke="#b9b2a2" stroke-width="3" transform="rotate(-8 150 240)"/>`;
  else if(/bag|case|cash|money/.test(s))o=`<rect x="80" y="200" width="140" height="90" rx="8" fill="#2a2a2e"/><rect x="128" y="186" width="44" height="18" rx="6" fill="none" stroke="#2a2a2e" stroke-width="6"/><path d="M80 236h140" stroke="#444"/>`;
  else if(/trophy|cup|plate/.test(s))o=`<path d="M110 170h80q0 60-40 70q-40-10-40-70z" fill="#d9b44a"/><rect x="140" y="240" width="20" height="30" fill="#c9a43a"/><rect x="120" y="270" width="60" height="16" fill="#3a2a1a"/>`;
  else if(/coffee|cup|glass|drink/.test(s))o=`<path d="M120 210h60l-6 60h-48z" fill="#f6f2ea"/><ellipse cx="150" cy="211" rx="30" ry="6" fill="#5a3418"/>`;
  else if(/key/.test(s))o=`<circle cx="130" cy="240" r="22" fill="none" stroke="#c9a43a" stroke-width="8"/><path d="M150 240h60M190 240v14M204 240v10" stroke="#c9a43a" stroke-width="8"/>`;
  else o=`<rect x="105" y="200" width="90" height="70" rx="10" class="ac"/>`;
  return kwrap(u,1,`<rect width="300" height="400" fill="#17140f"/><ellipse cx="150" cy="280" rx="140" ry="60" fill="#2a241c"/>`+K.lamp(u,150,230,150,"y")+o);
}
