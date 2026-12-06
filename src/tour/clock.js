// ---------- the clock ----------
// Joined into tour.js at //@clock (docs/tour/tech.md 4.2, 4.3). Time is days and slots. dn counts days since tour.json's
// epoch (1 Nov 2026, a Sunday, so the weekday is dn % 7). A day has four slots, Morning, Afternoon, Evening and Night, at
// the anchor hours 8, 13, 18 and 22; hours exist only for schedules and the light in photographs (S7).
//
// A slot starts (slotStart): its hooks run, then a fixed item plays if the week or a pack puts one there; otherwise it is a
// free slot and Here offers the choices, with "Skip to …" naming the next fixed item. A slot ends (slotEnd) when what used
// it is over: energy is charged, the game saves, the clock moves on, and after Night comes sleep and the daily hooks.
// What uses a slot: talking to someone, a place action, a beat at a place, a date, a ride, resting. What does not: moving,
// the phone, texts, tabs.

const SL=()=>(T&&T.slots)||[["m","Morning",8],["a","Afternoon",13],["e","Evening",18],["n","Night",22]];
const slotId=i=>SL()[i][0],slotName=i=>SL()[i][1],slotHour=i=>SL()[i][2];
const slotIdx=s=>SL().findIndex(x=>x[0]===s);
const DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const dnOf=iso=>Math.round((Date.parse(iso+"T00:00:00Z")-Date.parse(((T&&T.epoch)||"2026-11-01")+"T00:00:00Z"))/864e5);
const dow=(dn=S.dn)=>((dn%7)+7)%7;
// The absolute slot, for comparing times across days.
const now=()=>S.dn*SL().length+S.sl;
const legs=()=>(T&&T.legs)||[];
const leg=()=>legs()[S.li]||null;
const legStart=g=>dnOf(g.from),legEndDn=g=>legStart(g)+(g.days||1)-1;
const wdNow=()=>{const g=leg();return g?S.dn-legStart(g)+1:1};
const hourNow=()=>slotHour(S.sl);
// Energy a slot spends, and what resting gives back (GDD 5.2: a slot costs 5 to 25).
const EN_SLOT=10,REST=15;

// The round: a race leg's stop + 1; a Miami leg counts as the round before it (tech 2.7 rnd).
function rnd(li=S.li){for(let i=li;i>=0;i--){const g=legs()[i];if(g&&g.kind==="race")return (g.stop||0)+1}return 0}
// The week of a leg as seams {wd, slot, v, story}: the template, with a leg's own depart moving its depart seam.
function seamsOf(g){
  const w=((T&&T.weeks)||{})[g.week]||{},out=[];
  for(const [k,v] of Object.entries(w)){const m=/^(\d+)([a-z])$/.exec(k);if(m&&typeof v==="string")out.push({wd:+m[1],slot:m[2],v,story:v[0]==="!"})}
  if(g.depart){const d=g.depart,wd=d.wd!=null?d.wd:d.date?dnOf(d.date)-legStart(g)+1:null;
    if(wd!=null){for(let i=out.length-1;i>=0;i--)if(out[i].v==="depart")out.splice(i,1);out.push({wd,slot:d.slot||"m",v:"depart",story:false})}}
  return out;
}
const seamAt=(g,wd,s)=>seamsOf(g).find(x=>x.wd===wd&&x.slot===s)||null;
// The first moto's day of a race leg, for the race-day phase and the days to the start line.
function firstMotoWd(g){let w=null;for(const s of seamsOf(g))if(["moto1","moto3","moto","crown"].includes(s.v)&&(w==null||s.wd<w))w=s.wd;return w}
function phase(){
  const g=leg();if(!g)return "home";
  if(g.kind==="epi")return "epi";
  if(S.gapping)return "gap";
  if(g.kind!=="race")return "home";
  if(S.res[g.id]&&S.res[g.id].done)return "post";
  const m=firstMotoWd(g);return m!=null&&S.wd>=m?"raceday":"week";
}
// Days to the next start line: the first moto of this race leg, or of the next one.
function daysToLine(){
  for(let i=S.li;i<legs().length;i++){const g=legs()[i];if(g.kind!=="race")continue;const m=firstMotoWd(g);if(m==null)continue;
    const d=legStart(g)+m-1-S.dn;if(d>=0)return d}
  return 0;
}
const clockLine=()=>{const g=leg();return DOW[dow()]+" · "+slotName(S.sl)+" · "+(CITY0.n||(g&&g.c)||"")};

// ---------- hooks ----------
// The daily hooks run in order after sleep (tech 4.3), the slot hooks at the start of every slot, including the slots that
// "Skip to …" and passing time go through, so no clock is cheated. Each is {n, name, f}: a package adds its own with
// dayHook(n, name, f), and a name already there is replaced. The kernel's own: heat decay (1, a stand-in K6 replaces),
// mood drift (10), texts (11), folkDay (12) and the morning recap (13); calls ringing, the adrenaline window and haps.
const DAY_HOOKS=[],SLOT_HOOKS=[];
function hookAdd(list,n,name,f){const i=list.findIndex(h=>h.name===name);if(i>=0)list.splice(i,1);list.push({n,name,f});list.sort((a,b)=>a.n-b.n)}
const dayHook=(n,name,f)=>hookAdd(DAY_HOOKS,n,name,f),slotHook=(n,name,f)=>hookAdd(SLOT_HOOKS,n,name,f);
// The hooks are time passing, not the tap that set it going: while they run nothing reads the panel just tapped (tour.js
// TAPPED), so what the world does at the turn of a slot or a day has no witnesses from a scene that is already over.
function untapped(f){const tp=TAPPED;TAPPED=null;try{f()}finally{TAPPED=tp}}
function slotHooks(){if(S.sst===now())return;S.sst=now();untapped(()=>{for(const h of SLOT_HOOKS){h.f();if(S.over)return}})}
function dayHooks(){untapped(()=>{for(const h of DAY_HOOKS){h.f();if(S.over)return}})}
dayHook(1,"heat",()=>{const R=(T.rules||{}).heat||{},d=R.decay||{},g=leg(),bars=lightBars();
  S.heat=cl(S.heat-(S.c==="mia"?(bars>=3?d.miami3??1:d.miami??3):d.away??2))});
dayHook(10,"mood",()=>{
  S.mood=cl(S.mood+(S.mood<50?2:S.mood>50?-2:0));
  for(const k in S.pp){const p=S.pp[k],ms=(P[k]&&P[k].moods)||["up","flat","flat","down"];if(p.mood!=="cold"||r()<.3)p.mood=pick(ms)}
});
dayHook(11,"texts",()=>{dawn();morning()});
dayHook(12,"folk",()=>folkDay());
dayHook(13,"recap",()=>pq("recap"));
slotHook(1,"calls",()=>callsDue());
slotHook(2,"adr",()=>{if(S.adr>0)S.adr--});
slotHook(3,"hap",()=>{});

// ---------- slots ----------
// SEAM holds the engine seams of the week templates by name (ride, dawn, bay7, meeting, quali, practice, hosp, pre, moto1,
// between, press, morning, moto2, moto, crown, moto3, moto4, depart): K5's race.js and K2's road.js fill it. A seam is
// called with {g, wd, slot, v, done}, and calls done() when it is over. A seam with no handler plays a stand-in card.
const SEAM={};
const SEAMNAME={ride:"Ride the course",dawn:"The dawn ride",bay7:"Bay 7",meeting:"The riders' meeting",quali:"Qualifying",practice:"Practice",
  hosp:"Sponsor hospitality",pre:"The pre-race beat",moto1:"Moto 1",between:"The pits",press:"The press scrum",morning:"Race morning",
  moto2:"Moto 2",moto:"The Island Run",crown:"The Crown motos",moto3:"Moto 3",moto4:"Moto 4",depart:"The flight"};
const slotKey=(g,wd,s)=>"#"+g.id+"|"+wd+"|"+s;
let PLAY="";
// The fixed item at a slot of the current leg: a hub still open, a fixed beat (its var group resolved), or the template's
// seam. A slot whose fixed item has played is marked in S.bt, so a reload never plays it twice.
function fixedAt(wd,sl){
  const g=leg();if(!g)return null;
  const s=slotId(sl),key=slotKey(g,wd,s);
  if(S.bt[key]!=null)return null;
  if(S.hub&&S.hub.dn===S.dn&&wd===wdNow()&&S.hub.slots.includes(s)&&S.hub.n<S.hub.max&&hubLeft().length)return {kind:"hub",key,b:BEAT[S.hub.id]};
  // A fixed beat on an engine seam (the meeting, qualifying, a moto, Bay 7...) plays first and the seam still runs after
  // it in the same slot; only hosp and press are seams whose content a pack beat replaces (nour_hosp, nour_cold).
  const sm=seamAt(g,wd,s),eng=sm&&!sm.story&&!["hosp","press"].includes(sm.v)?{kind:"seam",key,v:sm.v,story:sm.story,g,wd,slot:s}:null;
  const b=fixedBeat(g.id,wd,s);if(b)return {kind:b.hub?"hubopen":"beat",key,b,then:eng};if(sm)return {kind:"seam",key,v:sm.v,story:sm.story,g,wd,slot:s};
  return null;
}
const fixedNow=()=>{const it=fixedAt(wdNow(),S.sl);return it&&it.key===PLAY?null:it};
function fixedLabel(it){
  if(it.kind==="seam")return SEAMNAME[it.v]||(it.story?it.v.slice(1):it.v);
  return it.b.title||it.b.label||"the next scene";
}
function playFixed(it){
  PLAY=it.key;
  // The slot is marked filled as soon as a choice is made (playBeat's used), and S.owed says the slot is still to be
  // spent: a reload in the middle of a choice's then panels finishes the slot (boot) instead of playing the seam again.
  const done=()=>{S.bt[it.key]={d:S.dn,l:S.leg};S.owed=null;PLAY="";afterScene(1)};
  if(it.kind==="beat")return playBeat(it.b,{fixed:1,key:it.key,done:it.then?()=>{const f=SEAM[it.then.v];if(f)f({g:it.then.g,wd:it.then.wd,slot:it.then.slot,v:it.then.v,done});else done()}:done});
  if(it.kind==="hubopen")return hubOpen(it.b,done,it.key);
  if(it.kind==="hub")return hubMenu(done,it.key);
  const f=SEAM[it.v];
  if(f)return f({g:it.g,wd:it.wd,slot:it.slot,v:it.v,done});
  // A seam nobody has built yet, or a story seam the pack has not filled: one card, so the week still runs.
  const t=fixedLabel(it);
  cut(t,[{kind:"card",cap:it.story?"(This story seam has no scene written yet.)":"("+t+" joins the story with a later package.)"}],[["Go on",done]],{src:it.key});
}
function slotStart(){
  if(!READY||!S||S.over||BUSY)return false;
  S.wd=wdNow();S.ph=phase();slotHooks();
  const it=fixedNow();
  if(it){playFixed(it);return true}
  return false;
}
// Ends the slot: o.en is the energy it cost (negative gives energy back, as resting does).
function slotEnd(o={}){
  S.en=cl(S.en-(o.en!=null?o.en:EN_SLOT));
  save();
  S.sl++;
  if(S.sl>=SL().length){S.sl=0;S.dn++;night()}
  S.wd=wdNow();
  HOOK.legCheck();
  if(!BUSY&&!S.over){S.ph=phase();slotHooks()}
}
const next=o=>{slotEnd(o);slotStart()};
// Sleep: energy back by the lodging tier, a drink last night is a hangover this morning, then the daily hooks.
function night(){
  const lo=((T.lodging||{})[S.lodge]||{}).en;S.en=cl(S.en+(lo!=null?lo:50));
  S.hung=S.drunk?1:0;S.drunk=0;S.hearts={dn:S.dn,n:0};
  dayHooks();
}
// Time passing inside a scene (the slots and sleep effects) waits in ADV until the scene is over, so nothing that happens
// overnight lands before the rest of the scene. afterScene(used) then spends the scene's own slot (used) and ADV.
const ADV={n:0,sleep:0};
function afterScene(used){
  const n=(used?1:0)+ADV.n,sl=ADV.sleep;ADV.n=0;ADV.sleep=0;
  if(sl){if(used)slotEnd();sleepNow();return}
  if(n)pass(n);
}
// n slots pass. It stops early at a fixed item, which then plays.
function pass(n,o){for(let i=0;i<n;i++){slotEnd(o);if(BUSY||S.over||(i<n-1&&fixedNow()))break}slotStart()}
// To the next morning, stopping at a fixed item on the way.
function sleepNow(){let g=99;while(S.sl!==0&&g--){slotEnd({en:0});if(BUSY||S.over||fixedNow())break}slotStart()}
// Resting spends the slot and gives energy back.
const rest=()=>{log("You rest.");next({en:-REST})};

// ---------- Skip to … ----------
// The next fixed item in this leg, as {abs, label}. "Skip to …" spends every free slot before it as rest, taking no offers;
// texts and calls still wait. It never skips past a promise due in between: it stops on that day and says why. Nor past
// whatever HOOK.skipStop names (conseq.js: a demand made on the way that nobody has heard yet), so it is heard in time.
function nextFixed(){
  const g=leg();if(!g)return null;
  // A departure after the leg's last day (L0's on wd6, L2's on 10 Jan after the gap) is still this leg's: look up to it.
  // Skipping across the last day runs legCheck, which plays L2's gap on the way (road.js).
  const dep=seamsOf(g).find(x=>x.v==="depart");
  const n=SL().length,end=(Math.max(legEndDn(g),dep?legStart(g)+dep.wd-1:-1)+1)*n;
  for(let a=now()+1;a<end;a++){const dn=Math.floor(a/n),sl=a%n,wd=dn-legStart(g)+1,s=slotId(sl);
    if(S.bt[slotKey(g,wd,s)]!=null)continue;
    const b=fixedBeat(g.id,wd,s,true),sm=seamAt(g,wd,s);
    if(b||sm)return {abs:a,dn,sl,label:b?(b.title||b.label||"the next scene"):SEAMNAME[sm.v]||sm.v.replace("!","")}}
  return null;
}
const promiseToday=()=>S.prom.find(p=>!p.kept&&Math.floor(p.due/SL().length)===S.dn&&now()<=p.due);
function skipTo(){
  const t=nextFixed();if(!t)return;
  let g=400;
  while(now()<t.abs&&!BUSY&&!S.over&&g--){
    slotEnd({en:-REST});
    const pr=promiseToday();
    if(pr&&now()<t.abs){log("Skipping stopped: you promised "+(P[pr.k]?P[pr.k].n:"someone")+" "+(pr.what||"to be somewhere")+" today.");break}
    const why=HOOK.skipStop();
    if(why&&now()<t.abs){log("Skipping stopped: "+why);break}
  }
  slotStart();
}

// ---------- legs (stand-in) ----------
// K2's road.js owns travel (tech 4.4): departure, freight and lodging, the gap, packIn and the arrival. Until it lands, a
// leg ends when its last day passes or its depart seam has played, and the next leg starts on its first morning once its
// pack is in memory (travel never completes before that).
function legCheck0(){
  const g=leg();if(!g||BUSY)return;
  if(S.dn>legEndDn(g)||S.left===g.id)legNext();
}
function legNext(){
  const n=legs()[S.li+1];
  if(!n){S.over=S.over||"season";return}
  const arrive=late=>{S.li++;S.leg=n.id;S.c=n.c;S.dn=Math.max(S.dn,legStart(n));S.sl=0;S.wd=1;S.left="";S.hub=null;PLAY="";
    town(n.c);BUSY=0;pq("arrive:"+n.id);S.ph=phase();slotHooks();if(late){slotStart();render()}};
  if(PK[n.c])return arrive(false);
  BUSY=1;
  packGet(n.c).then(()=>arrive(true),()=>{BUSY=0;log("The next town could not be loaded. Try again with a connection.");render()});
}
SEAM.depart=o=>cut("The flight",[{kind:"card",cap:"(Who drives you to the airport, freight and lodging join the story with road.js.)"}],
  [["Board",()=>{S.left=o.g.id;o.done()}]],{src:"depart"});

// The light bars: how many of tour.json's heat bars the heat that applies here has reached.
const heatNow=()=>{const g=leg();return g&&g.heat==="local"?(S.lheat[S.c]||0):S.heat};
const lightBars=()=>arr(((T.rules||{}).heat||{}).bars||[20,40,60,80,95]).filter(x=>heatNow()>=x).length;

// ---------- the morning recap ----------
// Queued last by the daily hooks: yesterday's money and heat, who moved, a radio line in Miami, today's fixed slots. K4
// draws it as its own card; this is the kernel's version.
function recap(){
  const a=S.d0||snap(),b=snap(),d=deltas(a,b);S.d0=b;
  const g=leg(),today=[];
  if(g)for(let i=0;i<SL().length;i++){const it=fixedAt(wdNow(),i);if(it&&it.kind!=="hub")today.push(slotName(i)+": "+fixedLabel(it))}
  const radio=S.c==="mia"?arr(PK.mia&&PK.mia.radio).filter(x=>whenOk(null,x.when)):[];
  const lines=[d.length?"Yesterday: "+d.join(", ")+".":"A quiet day yesterday."];
  if(radio.length)lines.push("The radio: "+pick(radio).line);
  if(today.length)lines.push("Today: "+today.join("; ")+".");
  cut(DOW[dow()]+" morning",[{kind:"card",cap:lines.join(" ")}],[["Go on",0]],{src:"recap"});
}
