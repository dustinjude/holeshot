// ---------- what people say and do ----------
// Joined into city.js at //@folk. The written side of the city's people lives in src/city/lines/*.json, one file per person
// plus street.json, joined in at /*@lines*/ by the build: how they greet you at each stage and mood, conversations with
// choices, story beats played as cutaways, dates, texts, things that happen on the street, and a line for the epilogue.
// This file reads them. tools/lines-check.mjs checks the files (shape, rules, words) before they can reach a phone.
//
// Conditions ("when") and effects ("fx") are small objects; whenOk and fxDo below are the whole vocabulary, and the checker
// refuses anything else. k is the person a line belongs to (null for the street).

const LN=/*@lines*/null;

const inr=(v,a)=>Array.isArray(a)?a.includes(v):v===a;
const flagOn=x=>S.f[x]!=null;
function whenOk(k,w){
  if(!w)return true;const p=k&&P[k]?pp(k):null;
  for(const c in w){const v=w[c];let ok=true;
    switch(c){
    case"st":ok=!!p&&stage(k)>=v;break;
    case"stx":ok=!!p&&stage(k)<=v;break;
    case"b":ok=!!p&&p.b>=v;break;
    case"bx":ok=!!p&&p.b<=v;break;
    case"t":ok=!!p&&p.t>=v;break;
    case"tx":ok=!!p&&p.t<=v;break;
    case"rom":ok=!!p&&inr(p.rom,v);break;
    case"know":ok=!!p&&p.know>=v;break;
    case"mood":ok=!!p&&inr(p.mood,v);break;
    case"day":ok=S.day>=v;break;
    case"dayx":ok=S.day<=v;break;
    case"h":ok=isOpen(v,S.h);break;
    case"at":ok=inr(S.at,v);break;
    case"heat":ok=S.heat>=v;break;
    case"heatx":ok=S.heat<=v;break;
    case"cash":ok=S.cash>=v;break;
    case"rep":ok=S.rep>=v;break;
    case"repx":ok=S.rep<=v;break;
    case"pmood":ok=S.mood>=v;break;
    case"flag":ok=[].concat(v).every(flagOn);break;
    case"noflag":ok=![].concat(v).some(flagOn);break;
    case"since":ok=Object.entries(v).every(([f,d])=>flagOn(f)&&S.day-S.f[f]>=d);break;
    case"met":ok=[].concat(v).every(x=>P[x]&&pp(x).met&&!gone(x));break;
    case"notmet":ok=![].concat(v).some(x=>P[x]&&pp(x).met);break;
    case"with":ok=[].concat(v).every(x=>P[x]&&where(x)===S.at);break;
    case"seen":ok=[].concat(v).every(x=>S.bt[x]);break;
    case"notseen":ok=![].concat(v).some(x=>S.bt[x]);break;
    case"q":ok=Object.entries(v).every(([q,x])=>inr(S.q[q]||0,x));break;
    case"lvl":ok=Object.entries(v).every(([s,n])=>lvl(s)>=n);break;
    case"sto":ok=Object.entries(v).every(([o,n])=>P[o]&&pp(o).met&&stage(o)>=n);break;
    case"stox":ok=Object.entries(v).every(([o,n])=>!P[o]||!pp(o).met||stage(o)<=n);break;
    case"romo":ok=Object.entries(v).every(([o,x])=>P[o]&&inr(pp(o).rom,x));break;
    case"gar":ok=!!S.gar===!!v;break;
    case"car":ok=!!S.car===!!v;break;
    case"chop":ok=!!S.chop===!!v;break;
    case"piece":ok=!!S.z.piece===!!v;break;
    case"kowGone":ok=!!S.kowGone===!!v;break;
    case"dexDead":ok=!!S.z.dexDead===!!v;break;
    case"booked":ok=!!S.booked===!!v;break;
    case"nurse":ok=!!S.nurse===!!v;break;
    case"dove":ok=!!S.dove===!!v;break;
    case"v":ok=inr(S.z.v,v);break;
    case"pad":ok=inr(S.z.pad,v);break;
    case"hap":ok=hapOn(v);break;
    case"rounds":ok=HS.info().round>=v;break;
    case"mwins":ok=S.mwins>=v;break;
    case"bribes":ok=S.bribes>=v;break;
    case"chance":ok=r()<v;break;
    default:ok=false}
    if(!ok)return false}
  return true;
}
// Effects. Time (hrs) passes last, so nothing that happens overnight lands before the rest.
function fxDo(k,fx){
  if(!fx)return;const p=k&&P[k]?pp(k):null;
  if(p)meet(k);
  for(const c in fx){const v=fx[c];
    switch(c){
    case"b":if(p)bond(k,v);break;
    case"t":if(p)trust(k,v);break;
    case"scar":if(p)scar(k,v[0],v[1]);break;
    case"bk":for(const o in v)if(P[o]&&pp(o).met)bond(o,v[o]);break;
    case"tk":for(const o in v)if(P[o]&&pp(o).met)trust(o,v[o]);break;
    case"cash":S.cash=Math.max(0,S.cash+v);break;
    case"heat":if(v>0)crime(v);else S.heat=cl(S.heat+v);break;
    case"rep":S.rep=cl(S.rep+v);break;
    case"mood":S.mood=cl(S.mood+v);break;
    case"en":S.en=cl(S.en+v);break;
    case"food":S.food=cl(S.food+v);break;
    case"pmood":if(p)p.mood=v;break;
    case"flag":for(const x of [].concat(v))S.f[x]=S.day;break;
    case"unflag":for(const x of [].concat(v))delete S.f[x];break;
    case"mem":if(p)rem(k,v);break;
    case"memk":for(const o in v)if(P[o]&&pp(o).met)rem(o,v[o]);break;
    case"gossip":if(p)gossip(k,v[0],v[1]);break;
    case"rom":if(p){p.rom=v;if(v===2||v===3)p.date=S.day}break;
    case"xp":for(const [s,n] of Object.entries(typeof v==="string"?{[v]:1}:v))xp(s,n);break;
    case"log":log(v);break;
    case"news":news(v);break;
    case"did":did(v);break;
    case"meet":for(const x of [].concat(v))if(P[x])meet(x);break;
    }
    if(S.over)return}
  if(fx.hrs&&!S.over)tick(fx.hrs,!!fx.sleep);
}
// A written choice as a dialog button: [label, what it does, disabled]. cost is cash spent; need is what you must have; odds
// make it a roll ({base, lvl:{skill: per level}, b: per point of bond}) with a win and a lose branch. A branch (or the choice
// itself) is {fx, r, then}: effects, a line for the street log and the screen, and panels to play after. pre runs first: a beat,
// chat or street scene is only marked as used once a choice is made, so a phone that kills the app mid-scene loses nothing.
// A choice that costs nothing never depends on what is in your pocket, so there is always a way out of a scene.
function needOk(c){const n=c.need||{};return (!c.cost||S.cash>=c.cost)&&(!n.cash||S.cash>=n.cash)&&(!n.en||S.en>=n.en)&&(!n.rep||S.rep>=n.rep)&&(!n.piece||!!S.z.piece)&&(!n.car||!!S.car)&&(!n.lvl||Object.entries(n.lvl).every(([s,v])=>lvl(s)>=v))}
function choiceOf(k,c,title,after,pre){
  const n=c.need||{},lab=c.t+(c.cost?" · "+$$(c.cost):"")+(n.lvl?" · "+Object.entries(n.lvl).map(([s,v])=>SK[s]+" "+v).join(", "):"")
   +(c.odds&&c.odds.lvl?" · "+Object.keys(c.odds.lvl).map(s=>SK[s]+" "+lvl(s)).join(", "):"");
  return [lab,()=>{
    if(pre)pre();
    if(c.cost)S.cash-=c.cost;
    let br=c;
    if(c.odds){const o=c.odds,p=k&&P[k]?pp(k):null;let x=o.base||.5;for(const [s,v] of Object.entries(o.lvl||{}))x+=v*lvl(s);if(o.b&&p)x+=o.b*p.b;if(o.piece&&S.z.piece)x+=o.piece;
      br=r()<Math.min(.95,x)?c.win||{}:c.lose||{}}
    fxDo(k,br.fx);if(S.over)return;
    if(br.r)log(br.r.replace(/<[^>]+>/g,""));
    if(br.then&&br.then.length)cut(title,br.then,[[br.k||"Go on",0]]);
    else if(br.r)modal(title,br.r,[[br.k||"Go on",0]],0,after||null);
  },!needOk(c)];
}

// ---- greetings ----
// What you see when you go up to someone: a line for where you stand with them and how their day is going, never the same
// one twice running. Their own place's line (cast.json) is in the mix when you're there.
// A line that only makes sense in one place is written {x, at} and said only there; SPOT is where the line in cast.json
// belongs for people who keep hours in several places.
const SPOT={pike:"diner",lena:"docks",hale:"docks",crane:"marina",wren:"walk",dell:"market",amos:"scrap",sera:"club",remy:"club",lydia:"vesper",jules:"vesper",silas:"vesper"};
function greetOf(k){
  const p=pp(k),c=P[k],g=LN[k]&&LN[k].greet,st=Math.max(0,stage(k)),pool=(g&&g[st]&&g[st][p.mood]||[]).filter(x=>typeof x==="string"||inr(S.at,x.at)).map(x=>x.x||x);
  if(c.mood&&c.mood[p.mood]&&(SPOT[k]?SPOT[k]===S.at:WHO[S.at]===k||!Object.values(WHO).includes(k)))pool.push(c.mood[p.mood]);
  if(!pool.length)return c.mood?c.mood[p.mood]:"";
  let i=Math.floor(r()*pool.length);if(pool.length>1&&i===p.gl)i=(i+1)%pool.length;p.gl=i;return pool[i];
}

// ---- conversations ----
// Each person has conversations written for where you stand with them, some only after something has happened. Two you
// have not had come up as things to say; one counts a day per person. Once they are all used, the old ways of talking remain.
function chatsFor(k){
  const p=pp(k),st=stage(k),L0=(LN[k]&&LN[k].chats)||[];
  if(p.chat===S.day)return [];
  // st -1 conversations are for coming back from "done with you", so they are offered only then
  const ok=L0.filter(c=>!p.cs.includes(c.id)&&(c.st===-1?st<0:st>=(c.st||0))&&st<=(c.stx==null?3:c.stx)&&whenOk(k,c.when));
  // something that has just happened comes up first, then the closest you can be
  return ok.sort((a,b)=>(b.when?1:0)-(a.when?1:0)||(b.st||0)-(a.st||0)).slice(0,2);
}
function runChat(k,c){
  const p=pp(k),used=()=>{p.chat=S.day;if(!p.cs.includes(c.id))p.cs.push(c.id);xp("charm")};meet(k);
  const o=talkOpts(k,c.mood||p.mood);
  modal(P[k].n,c.line,c.opts.map(x=>choiceOf(k,x,P[k].n,o,used)),0,o);
}

// ---- story beats ----
// A beat is waiting at a place, at some hours, for someone, when its conditions hold; it shows as something to do there and
// on the map. ev beats come to you instead: they are rolled each morning and turn up as the next dialog.
const BEAT={};
for(const k in LN)for(const b of (LN[k].beats||[]))BEAT[b.id]=Object.assign({k},b);
// what each story-scene photograph is of, for the sheet of every photo (artLabel in photo.js)
const PICNAME={};
{const after=ch=>(ch||[]).flatMap(c=>[...(c.then||[]),...((c.win||{}).then||[]),...((c.lose||{}).then||[])]);
 const name=(who,what,ps)=>{let n=0;for(const x of ps)if(x&&x.pic&&!PICNAME[x.pic]){
   const label=who+" · "+what+(++n>1?" · "+n:"");
   PICNAME[x.pic]=label+(x.otherPic?(x.dn?" · Night":" · Day"):"");
   if(x.otherPic)PICNAME[x.otherPic]=label+(x.dn?" · Day":" · Night");
 }};
 for(const k in LN){const who=P[k]?P[k].n:"The street",d=LN[k];
  for(const b of d.beats||[])name(who,b.label||b.title||"story",b.scene.concat(after(b.ch)));
  for(const x of d.dates||[])name(who,x.plan==="bar"?"after hours":"date"+(x.plan==="first"?", the first":""),x.scene.concat(after(x.ch)));
  for(const c of d.chats||[])name(who,"talk",after(c.opts));
  for(const t of d.texts||[])name(who,"text",after(t.opts));
  for(const e of d.street||[])name(who,e.t,(e.scene||[]).concat(after(e.ch)))}}
const beatLive=b=>!S.bt[b.id]&&(!b.k||!P[b.k]||!gone(b.k))&&whenOk(P[b.k]?b.k:null,b.when);
function folkActs(at,add){
  for(const id in BEAT){const b=BEAT[id];if(b.ev||!inr(at,b.at)||b.h&&!isOpen(b.h,S.h))continue;
    if(P[b.k]&&!b.any&&where(b.k)!==at)continue;
    if(beatLive(b)){add(b.label,b.sub||"",!b.need||needOk(b),()=>playBeat(id),b.hot==null?2:b.hot);
      // its photograph is asked for now, quietly, so it is likely ready by the time the beat is played
      const pic=(b.scene.find(x=>x.pic)||{}).pic;if(pic&&artUse()&&artMay(pic))artWant(pic,20)}}
  for(const k of present(at))if(P[k].rom&&!LEGACY_ROM.includes(k))romActs(k,add);
}
function playBeat(id){
  const b=BEAT[id],k=P[b.k]?b.k:null,used=()=>{if(S.bt[id])return;S.bt[id]=S.day;if(b.cost)S.cash-=b.cost};
  if(k)meet(k);if(b.hrs)tick(b.hrs);if(S.over)return;
  const t=b.title||(k?P[k].n:"");
  // what follows each choice is asked for too, behind the scene's own panels
  if(artUse())for(const c of b.ch||[])for(const x of [...(c.then||[]),...((c.win||{}).then||[]),...((c.lose||{}).then||[])])if(x.pic&&artMay(x.pic))artWant(x.pic,40);
  cut(t,b.scene,b.ch&&b.ch.length?b.ch.map(c=>choiceOf(k,c,t,null,used)):[["Go on",used]]);
}
EV.beat=id=>{const b=BEAT[id];if(b&&beatLive(b))playBeat(id)};
function folkDay(){
  for(const id in BEAT){const b=BEAT[id];if(b.ev&&!S.pend.includes("beat:"+id)&&beatLive(b)){pq("beat:"+id);break}}
}

// ---- dates ----
// Anyone you can date can be asked out where they are, then taken out. Each plan is a short cutaway, written per person;
// the variations come round in turn. The first date is its own.
const LEGACY_ROM=["nia","june"];   // their date buttons are put at the bar and the gym in A()
const PLANS={pier:["Walk the pier",0,3,5,"pier",21],dinner:["Dinner at Marisol's",60,4,9,"rest",20],truck:["Tacos at the truck",15,2,4,"truck",22],
 roof:["Up on a roof with a bottle",20,3,7,"roof",23],ride:["A night ride on the ski",25,3,8,"river",22],
 bar:["After hours at the Low End",35,3,6,"bar",23],stay:["Stay in at {her} place",30,8,6,"apt",23],dance:["Go dancing at the Tide Room",20,3,7,"club",23]};
const datesFor=(k,plan)=>((LN[k]&&LN[k].dates)||[]).filter(d=>d.plan===plan&&whenOk(k,d.when));
function dateScene(k,plan){
  const p=pp(k),all=datesFor(k,plan);
  let d=all.find(x=>!p.dv.includes(x.id))||all.sort((a,b)=>p.dv.indexOf(a.id)-p.dv.indexOf(b.id))[0];
  if(d){p.dv=p.dv.filter(x=>x!==d.id);p.dv.push(d.id)}
  return d;
}
const dateEnd=(k,d,title,fallback)=>d?.ch?.length?d.ch.map(c=>choiceOf(k,c,title)):[[fallback,0]];
function romActs(k,add){const p=pp(k),c=P[k];
  if(p.rom===1&&p.b>=40)add("Ask "+c.n+" out","$60 · 5 hrs",S.cash>=60,()=>{S.cash-=60;p.rom=2;bond(k,8);S.mood=cl(S.mood+30);rem(k,"First date");meet(k);p.date=S.day;
    const d=dateScene(k,"first");tick(5);
    if(d){fxDo(k,d.fx);cut("A first date",d.scene,dateEnd(k,d,"A first date","Not planning on being a stranger"))}
    else modal("Late night",k==="nia"?"Late dinner, too many drinks, a cab back to her place. Morning comes with coffee and a note on the pillow: \"Don't be a stranger.\"":k==="june"?"She takes you to a taco truck behind the gym and out-eats you. Later, her place: fight posters and a cat named Sugar Ray. Morning comes with coffee and \"Don't be late to training.\"":"Dinner, a long walk nowhere in particular, and a goodnight that takes a while.",[["Not planning on it",0]])},1);
  if(p.rom===2||p.rom===3)add("Take "+c.n+" out","pick a plan",true,()=>{
    const go=pl=>()=>{const [nm0,cost,hrs,b,bg,hh]=PLANS[pl],first=p.date!==S.day,nm=nm0.replace("{her}",her(k));
      const barDate=pl==="bar"?dateScene(k,pl):null;if(pl==="bar"&&!barDate)return;S.cash-=cost;
      if(first){bond(k,b+(p.mood==="down"&&pl==="stay"?3:0));trust(k,1)}S.mood=cl(S.mood+(first?15:5));p.date=S.day;meet(k);did("see_"+k);
      const d=barDate||dateScene(k,pl);
      if(d)fxDo(k,d.fx);
      tick(hrs,pl==="stay");if(S.over)return;
      const sc=d?d.scene:[{bg,h:hh,who:[[k,"up"]],cap:{pier:c.n+" steals your jacket by the second bench. You let "+her(k)+".",dinner:"Corner table, two hours, one dessert, two forks. "+c.n+" laughs with "+(c.g==="she"?"her":"his")+" whole face.",truck:"Two plates, one bench, a lot of hot sauce. "+c.n+" eats like it's a contest.",roof:"The city goes quiet one light at a time. Neither of you says much. Neither of you needs to.",ride:"Flat water, no lights, "+c.n+" holding on and laughing at every turn.",stay:"Takeout and a bad movie, and the rest of the night is nobody's business.",dance:"The Tide Room at midnight. "+c.n+" pulls you onto the floor before you've finished saying you can't dance, and for three songs it turns out not to matter."}[pl]}];
      log(nm+" with "+c.n+".");
      const title=nm+" · "+c.n;
      cut(title,sc,dateEnd(k,d,title,pl==="stay"?"Morning":"Walk home"))};
    const plans=Object.keys(PLANS).filter(pl=>pl!=="bar"||datesFor(k,pl).length);
    modal("A night with "+c.n,greetOf(k),plans.map(pl=>{const [nm0,cost,hrs]=PLANS[pl];return [nm0.replace("{her}",her(k))+" · "+(cost?$$(cost):"free")+" · "+hrs+" hrs",go(pl),S.cash<cost]}).concat([["Another night",0]]),0,{bg:S.at,o:placeOpts(S.at),who:[[k,pp(k).mood]]})});
}
// Everyone you're seeing, for the things that happen to all of them (jail, the stranger at the bar, being caught).
const dating=()=>Object.keys(P).filter(k=>pp(k).rom===2||pp(k).rom===3);

// ---- texts ----
// Written texts join the ones in city.js: answered with choices, or a promise to be somewhere (need), kept with did().
for(const k in LN)for(const t of (LN[k].texts||[])){
  ASK[t.id]={who:k,once:!t.rep,title:t.title,when:()=>whenOk(k,t.when),text:t.text,need:t.need,what:t.what,due:t.due,
   win:t.win?()=>{fxDo(k,t.win.fx);if(t.win.r)log(t.win.r)}:null,
   opts:t.opts?()=>t.opts.map(o=>choiceOf(k,o,"Text from "+P[k].n)):null};
  if(!t.opts)delete ASK[t.id].opts;
}

// ---- the street ----
// More of what can happen walking between places, picked with the five in city.js. Each written one comes round at most once
// every few days.
function streetPick(){
  const w=((LN.street&&LN.street.street)||[]).filter(e=>(!S.se[e.id]||S.day-S.se[e.id]>=(e.gap||5))&&(!e.at||inr(S.at,e.at))&&whenOk(null,e.when));
  const all=STREET.length+w.length,i=Math.floor(r()*all);
  if(i<STREET.length)return STREET[i];
  const e=w[i-STREET.length];
  return ()=>{const k=e.who&&P[e.who]?e.who:null,used=()=>{S.se[e.id]=S.day};
    cut(e.t,e.scene||[{bg:e.bg||"alley",who:e.face?[[e.face,"flat"]]:[],cap:e.x}],(e.ch||[]).map(c=>choiceOf(k,c,e.t,null,used)))};
}

// ---- the epilogue ----
function folkEpi(){const o=[];for(const k in LN)if(P[k]&&pp(k).met)for(const e of (LN[k].epi||[]))if(whenOk(k,e.when)){o.push(e.x);break}return o}
