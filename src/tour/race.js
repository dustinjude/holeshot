// ---------- race week ----------
// Joined into tour.js at //@race (docs/tour/tech.md 4.9; GDD 4.2, 4.5, 6). The engine seams of a race week (SEAM: ride,
// dawn, bay7, meeting, quali, practice, hosp, pre, moto1, between, press, morning, moto2, moto, crown, moto3, moto4), the
// moto and weekend calls to window.HS through money.js's adapter (HSX), the reports booked into S.res by leg, the edge
// sheet and the one cap, rides from the story (HOOK.ride, with a choice's win and lose branches), forfeits and missed
// rounds, the podium, the press, the standings card, the med tent and the season's table (S.tab).
//
// What the racing reports is the truth. Every report is booked once, by its seq (S.seq), whether it arrives through an
// open's callbacks or from HS.report after a reload, so a page killed between the flag and the story's done is repaired,
// and a seam that plays again after a reload carries on from what the racing has booked (HS.info). A page killed in the
// middle of a moto starts that moto again from the grid with one line, counted in S.irq (tech S6).
//
// Without the new bridge (no HS.report) every race is rolled here instead, so the story still runs in tests and with the
// old page; the rolled reports carry stub:1.

// ---------- numbers ----------
const RR=()=>(T&&T.rules)||{};
const RN=(k,d)=>Object.assign({},d,RR()[k]||{});
const PURSE=()=>RN("purse",{std:[6000,4200,3200,2400,1900,1600,1300,1100,900,700,550,400],motoWin:500,island:[10000,6000,4000],x:{},crown:12000,season:[25000,12000,6000]});
const WEAR=()=>RN("wear",{moto:8,rough:6,rescue:5,slow:60,bad:85,slowTop:-0.01,badTop:-0.02});
const EDGES=()=>RN("edges",{dawn:0.005,setup:0.01,holder:0.01,rental:-0.01,banged:-0.01});
const ENERGY=()=>RN("energy",{bands:[60,30],pen:[0.01,0.02],fitBand:5,moto:20,hung:0.01});
const SKILLS=()=>RN("skills",{ride:0.005,rideCap:0.02,rentalFree:3});
// Conditions the story chooses for a moto (tech 3.3's table), as {leg, m (the points moto, from 1), flag?, cond}. The first
// row that matches wins; none leaves the calendar's own. rules.cond replaces this table.
const COND0=[{leg:"R4",m:1,flag:"dab_offshore",cond:"offshore"},{leg:"R6",m:2,flag:"gyr_push",cond:"storm"}];
// Conditions read as rough (chop 0.5 or more) and as calm, for the edge sheet's rough-water line.
const ROUGH=["break","maestrale","storm","norwester","pm","surf","rough"],CALM=["am","offshore"];
const BANDS=["win","pod","pts","back","dnf"];
const bandOf=p=>!p?"dnf":p===1?"win":p<=3?"pod":p<=8?"pts":"back";

// ---------- the racing, through the adapter ----------
const hs=(f,...a)=>{try{return HS&&typeof HS[f]==="function"?HS[f](...a):null}catch(e){return null}};
const liveHS=()=>HSX.live();
const K5=()=>S.rk||(S.rk={live:null});
let CAL=null,MERI=null;
const calAll=()=>CAL||(CAL=liveHS()&&arr(hs("calendar")).length?hs("calendar"):[]);
// A race leg's stop as the racing has it, or what its week says: Cayman one moto, Havasu two Crown motos and two more.
function calOf(g){
  const c=calAll().find(x=>x.stop===g.stop)||{};
  const d=g.week==="cayman"?{motos:1,crown:0,laps:1}:g.week==="havasu"?{motos:2,crown:2,laps:3}:{motos:2,crown:0,laps:3};
  return Object.assign(d,c,{crown:c.crown!=null?c.crown|0:d.crown});
}
const meRi=()=>{if(MERI==null){const m=arr(hs("riders")).find(x=>x.me);MERI=m?m.ri:9}return MERI};
const legOfStop=s=>legs().find(g=>g.kind==="race"&&g.stop===s)||null;
const rec=g=>S.res[g.id]||(S.res[g.id]={});
const raceLeg=()=>{const g=leg();return g&&g.kind==="race"?g:null};
// The next race leg from where you are (this one if it is a race leg).
const nextRace=()=>legs().slice(S.li).find(g=>g.kind==="race")||null;
// Points motos booked at a leg: from the racing when it is there, else from the story's own count.
function booked(g){
  const x=rec(g),cal=calOf(g);
  if(!liveHS())return x.pm||0;
  const i=hs("info");if(!i)return x.pm||0;
  if(i.done||i.stop>g.stop)return cal.motos;
  return i.stop===g.stop?Math.max(0,i.m-cal.crown):0;
}
function crownBooked(g){
  const x=rec(g),cal=calOf(g);
  if(!liveHS())return x.cm||0;
  const i=hs("info");if(!i)return x.cm||0;
  if(i.done||i.stop>g.stop)return cal.crown;
  return i.stop===g.stop?Math.min(i.m,cal.crown):0;
}

// The one cap's mode goes to the racing with the story's rules (HS.city). The first HS.city(true) runs before tour.json is
// loaded, so a mode other than the default sum is sent by taking the page back once, before the first race.
let CAPSENT="";
function capSend(){
  const m=RR().capMode==="axis"?"axis":"sum";
  if(CAPSENT===m||!liveHS())return;CAPSENT=m;
  if(m!=="sum"){hs("city",false);hs("city",true,{pro:true,prefix:"pro.",me:9,capMode:m})}
}
{const e0=CITY.enter;CITY.enter=function(){if(T&&RR().capMode==="axis"&&HS&&HS.city){HS.city(true,{capMode:"axis"});CAPSENT="axis"}e0.call(CITY)}}

// Opens the racing: c for HS.open, roll for the stand-in result, cb(result, motoReports) once the screen is the story's.
// Every report that has a seq is booked as it comes (data at the flag); the story stays hidden until exit.
function raceOpen(c,roll,cb){
  capSend();const L=HOOK.livery&&HOOK.livery();if(L&&!c.livery)c.livery=L;
  const moto=[];let rep=null;const k=K5();k.live={leg:S.leg,kind:c.mode,dn:S.dn};save();
  const was=liveHS();if(was)BUSY=1;
  HSX.open(Object.assign({},c,{
    moto:x=>{moto.push(x);apply(x);save()},
    done:x=>{rep=x;if(x&&!moto.includes(x)){apply(x);if(x.kind==="moto")moto.push(x)}},
    exit:()=>{if(was)BUSY=0;K5().live=null;cb(rep,moto)}}),roll);
}

// ---------- booking ----------
// Every report from the racing, once: moto and weekend reports by the stop they belong to, qualifying's grid place.
function apply(rep){
  if(!rep||typeof rep!=="object")return;
  if(rep.seq!=null){if(rep.seq<=S.seq)return;S.seq=rep.seq}
  const g=rep.stop!=null?legOfStop(rep.stop):raceLeg();if(!g)return;
  if(rep.kind==="moto")motoBook(g,rep);
  else if(rep.kind==="weekend")weekendBook(g,rep);
  else if(rep.kind==="quali"&&rep.pos)rec(g).qual=rep.pos;
}
// The reports the racing booked that the story has not (a reload, a skip from law.js), and a racing season that is
// behind the story (a leg left without its weekend) brought up to it with HS.skip.
function sync(){
  if(!liveHS())return;
  for(const rp of arr(hs("report",S.seq)))apply(rp);
  const n=nextRace();let i=hs("info"),guard=12;
  while(n&&i&&!i.done&&i.stop<n.stop&&guard--){const g=legOfStop(i.stop);hs("skip");for(const rp of arr(hs("report",S.seq)))apply(rp);
    if(g&&!rec(g).done)rec(g).done=1;i=hs("info")}
  tabUp();
}
slotHook(4,"race",()=>{sync();if(S.skipr&&S.skipr!==true){const g=legById(S.skipr);if(g&&legIdx(g.id)<S.li&&!rec(g).done)skipNow(g)}});

function motoBook(g,rep){
  const x=rec(g),me=rep.me||{},cal=calOf(g),crown=!!rep.nopts,out=!!(me.out||me.retired||me.forfeit||me.skipped);
  const my=rep.ord&&me.place?rep.ord[me.place-1]:meRi(),rv={},rdnf=[],R=rep.rivals||{};
  for(const k of rivalIds()){const v=R[k];if(v){rv[k]=v.place;if(v.dnf)rdnf.push(k)}}
  (x.mo||(x.mo=[])).push({m:rep.m,crown,p:me.place||null,out,ff:!!me.forfeit,crash:!!me.crash,seq:rep.seq});
  // The Desert Crown's table (Havasu): each rival's place and yours, from the Crown points so far (crownp reads it).
  if(rep.crownPts)x.crown=crownMap(rep.crownPts,rep.ord,my);
  wearAdd(chopOf(g,rep),me.resc||0,me.forfeit||me.skipped);
  if(!me.forfeit&&!me.skipped){const fitSave=lvl("fit")>=3?4:0;S.en=cl(S.en-Math.max(0,(ENERGY().moto||20)-EN_SLOT-fitSave));xp("ride",15)}
  rvMoto(rep);rvMotoDone();edgeSpent();
  if(crown){x.cm=(x.cm||0)+1;return}
  x.pm=(x.pm||0)+1;
  if(x.pm===1)x.m1={p:me.place||null,rv,rdnf,out};
  x.mahead=rivalIds().filter(k=>R[k]&&!R[k].ahead);x.mbehind=rivalIds().filter(k=>R[k]&&R[k].ahead);
  x.contact=rivalIds().filter(k=>R[k]&&R[k].contact);x.holeshot=rep.holeshot!=null&&rep.holeshot===my;
  if(x.holeshot)x.hs1=1;x.rdnfL=rdnf;x.rvL=rv;
  x.mpass=(x.mpass||0)+(me.mpass||0);if(me.crash)x.crash=1;x.rescue=(x.rescue||0)+(me.resc||0);
  if(!out&&me.place===1)HOOK.purse?HOOK.purse(PURSE().motoWin,"moto win"):FX.cash(PURSE().motoWin);
  // The throw (GDD 6.5): the band on this moto is judged from the report (tele.js's verdict), or from the places.
  const b=S.band;
  if(b&&b.leg===g.id&&!b.verdict&&(b.moto==null||+b.moto===rep.m+1)){
    const v=rep.band&&rep.band.verdict||(HOOK.throwVerdict?HOOK.throwVerdict({p:me.place||12,rv,lost:0,inc:false},b):null)||"outside";
    if(HOOK.bandJudge)HOOK.bandJudge(v);else b.verdict=v;
  }
  if(rep.stub&&x.pm>=cal.motos&&!x.done)weekendBook(g,stubWeekend(g,x));
}
function crownMap(pts,ord,my){
  const o=pts.map((v,i)=>i).sort((a,b)=>pts[b]-pts[a]||arr(ord).indexOf(a)-arr(ord).indexOf(b)),m={you:o.indexOf(my)+1};
  for(const k of rivalIds())if(P[k].ri!=null)m[k]=o.indexOf(P[k].ri)+1;
  return m;
}
function weekendBook(g,rep){
  const x=rec(g);if(x.done&&x.p!=null)return;
  const me=rep.me||{},my=meRi(),dns=!!(me.dns||rep.dns||rep.skipped);
  const p=me.place||(rep.ord?rep.ord.indexOf(my)+1:null)||12;
  const lastM=arr(x.mo).filter(m=>!m.crown).slice(-1)[0];
  const dnf=dns||!!(lastM&&lastM.out&&!lastM.ff)||!!rep.retired&&!!(lastM&&lastM.out);
  const band=dnf?"dnf":bandOf(p);
  const rv={};for(const k of rivalIds()){const q=rep.ord&&P[k].ri!=null?rep.ord.indexOf(P[k].ri)+1:(rep.rvp||{})[k];if(q)rv[k]=q}
  const rres={};for(const k in rv)rres[k]=arr(x.rdnfL).includes(k)?"dnf":bandOf(rv[k]);
  const w=rep.ord?rep.ord[0]:null;
  Object.assign(x,{done:1,p,band,dns,skipped:!!rep.skipped,retired:!!rep.retired,forfeit:!!rep.forfeit,rv,rres,
    ahead:Object.keys(rv).filter(k=>rv[k]>p),behind:Object.keys(rv).filter(k=>rv[k]<p),
    winner:w==null?null:w===my?"you":rivalIds().find(k=>P[k].ri===w)||w,seqW:rep.seq||null});
  // The purse: the town's table by place (Cayman's island table for a top three), the round's multiplier; nothing for a
  // DNF or a round not ridden. At the last round, the season's prizes and the Desert Crown's. fame.js pays it with the
  // weekend's booking (res.purse), Rory's share taken.
  const PU=PURSE();let n=0;
  if(!dnf)n=Math.round((g.week==="cayman"&&p<=3&&PU.island?PU.island[p-1]:arr(PU.std)[p-1]||0)*((PU.x||{})[g.id]||1));
  if(rep.crown&&rep.crown.ord){x.crown=crownMap(rep.crown.pts||[],rep.crown.ord,my);x.crownw=rep.crown.ord[0]===my?"win":"lose";if(x.crownw==="win")n+=PU.crown||0}
  if(rep.final){const st=arr(rep.standings),m=st.find(r=>r.me||r.ri===my);x.plate=rep.champ===my?"win":"lose";if(m&&m.pos<=3)n+=arr(PU.season)[m.pos-1]||0}
  x.purse=n;
  tabUp(rep);S.tab.last=p;S.tab.lastBand=band;
  rvWeekend(x);rvWeekDone();
  // Nour's benching lasts one round after it was set (bible 3.8): snapshot for fame.js before clearing it once raced.
  x.nourBenched=flagOn("nour_benched")&&rnd()-(S.f.nour_benched.r||0)>=1?1:0;
  if(x.nourBenched)delete S.f.nour_benched;
  const M=RR().mood||{};if(M[band])S.mood=cl(S.mood+M[band]);
  if(FX.adr)FX.adr(4);
  if(!S.clip&&!dns){if(band==="win")FX.clip([5,"The win, from the start pontoon"]);else if(x.holeshot||x.hs1)FX.clip([3,"The holeshot"]);else if(x.mpass)FX.clip([3,"A pass on a rival"])}
  nwOrdersResolve(g,x);
  stance(x);
}
// A weekend rolled from the motos the story booked itself (no bridge): each rider's mean place, out counting 12th.
function stubWeekend(g,x){
  const mo=arr(x.mo).filter(m=>!m.crown),ps=mo.map(m=>m.out?12:m.p||12),p=Math.max(1,Math.min(12,Math.round(ps.reduce((a,b)=>a+b,0)/Math.max(1,ps.length))));
  const rvp={};for(const k of rivalIds()){let q=1+Math.floor(r()*12);if(q===p)q=q<12?q+1:q-1;rvp[k]=q}
  return {kind:"weekend",stub:1,stop:g.stop,me:{place:p,dns:mo.length>0&&mo.every(m=>m.out&&(m.ff||m.skip))},rvp};
}
// A moto rolled for the stand-in: your place, and each rival's, all different.
function rollMoto(c){
  const g=raceLeg(),x=g?rec(g):{},cal=g?calOf(g):{crown:0},m=(x.cm||0)+(x.pm||0),p=1+Math.floor(r()*12),used=[p],rv={};
  for(const k of rivalIds()){let q=1+Math.floor(r()*12);while(used.includes(q))q=q%12+1;used.push(q);rv[k]={place:q,dnf:false,ahead:q<p,contact:false,cleanPass:false,iStarted:false}}
  return {kind:"moto",stub:1,stop:g?g.stop:null,m,nopts:m<cal.crown,me:{place:p,out:false,crash:false,resc:0,mpass:0},rivals:rv,holeshot:null};
}

// ---------- the table ----------
// S.tab: your place in the series, the gap, the leader (a rival's id, "you", or nobody named), each rival's place, wins,
// podiums, the streak, the champion; rows for the Tour tab. From the weekend report's standings, else HS.standings.
function tabUp(rep){
  const st=arr(rep&&rep.standings).length?rep.standings:arr(hs("standings"));
  const t=S.tab||(S.tab={}),ws=legs().map(g=>S.res[g.id]).filter(x=>x&&x.done&&x.band);
  t.wins=ws.filter(x=>x.band==="win").length;t.pods=ws.filter(x=>x.band==="win"||x.band==="pod").length;
  let k=0;for(let i=ws.length-1;i>=0&&ws[i].band==="win";i--)k++;t.streak=k;
  if(!st.length)return;
  const my=meRi(),me=st.find(r=>r.me||r.ri===my)||{},name=[S.me.first,S.me.last].filter(Boolean).join(" ");
  Object.assign(t,{pos:me.pos||null,gap:me.gap!=null?me.gap:null,pts:me.pts||0,lead:me.pos===1,alive:me.alive!==false,
    leaderk:st[0].ri===my?"you":rivalIds().find(q=>P[q].ri===st[0].ri)||null,rpos:{},
    rows:st.map(r=>({n:r.ri===my?name:r.full||r.name||("#"+r.num),pts:r.pts,me:r.ri===my}))});
  for(const q of rivalIds()){const s=st.find(r=>r.ri===P[q].ri);if(s)t.rpos[q]=s.pos}
  if(rep&&rep.final)t.champ=rep.champ===my;
}

// ---------- the edge sheet ----------
// Every story effect on the ski for this ride, each line [label, axis, value], and the total after the one cap
// (tech 0.2): summed across the three axes and scaled down together past rules.edgeCap, or each axis held on its own
// when rules.capMode is "axis". kind: "tour", "quali", "duel", "drag" or "practice"; mi: the points moto (from 1).
function chopOf(g,rep){const c=rep&&rep.cond!==undefined?rep.cond:null;return condChop(g,c)}
function condChop(g,c){
  if(c&&typeof c==="object"&&c.chop!=null)return +c.chop;
  if(typeof c==="string"){if(ROUGH.includes(c))return .7;if(CALM.includes(c))return .3}
  const k=calOf(g||{}).chop;return k!=null?+k:0;
}
function condFor(g,mi){
  for(const row of arr(RR().cond||COND0))if(row.leg===g.id&&row.m===mi&&(!row.flag||flagOn(row.flag))&&whenOk(null,row.when))return row.cond;
  const cal=calOf(g),c=arr(cal.cond)[mi-1];return c==null?undefined:c;
}
function edgePrune(){S.edge=S.edge.filter(e=>!e.until||legIdx(e.until)<0||S.li<=legIdx(e.until))}
// A queued edge without until lasts one moto (the impound lasts the leg: law.js lifts it); it is spent here.
function edgeSpent(){S.edge=S.edge.filter(e=>e.until||e.src==="impound"||e.leg!==S.leg&&legIdx(e.leg)>S.li)}
function edgeFor(kind,mi){
  edgePrune();
  const g=raceLeg(),x=g?rec(g):{},E=EDGES(),EN=ENERGY(),SK=SKILLS(),W=WEAR(),out=[];
  const add=(n,ax,v)=>{if(v)out.push([n,ax,Math.round(v*10000)/10000])};
  const fitDown=(EN.fitBand||0)*lvl("fit"),bd=arr(EN.bands),pn=arr(EN.pen);
  if(S.en<(bd[1]||30)-fitDown)add("Running on empty","top",-(pn[1]||.02));else if(S.en<(bd[0]||60)-fitDown)add("Tired","top",-(pn[0]||.01));
  if(S.hung)add("Hungover","turn",-(EN.hung||.01));
  if(S.banged)add("Banged up","turn",(RR().banged||{}).turn!=null?RR().banged.turn:E.banged);
  const chop=g&&kind==="tour"?condChop(g,condFor(g,mi)):0;
  if(chop>=.5&&lvl("ride"))add("Riding in the rough","turn",Math.min(SK.rideCap||.02,(SK.ride||.005)*lvl("ride")));
  if(kind==="tour"&&S.holder)add("A holder on the stern","launch",E.holder);
  if(x.setup&&kind==="tour")add("Setup matched to the water","turn",E.setup);
  if(S.rental&&lvl("wrench")<(SK.rentalFree||3))add("A rental ski","turn",E.rental);
  if(x.dawn&&(kind==="tour"||kind==="quali"))add("The dawn ride","turn",E.dawn);
  const PT=RR().parts||{};
  if(!S.impound)for(const id of arr(S.parts)){const q=PT[id]||{};for(const ax of ["top","turn","launch"])if(q[ax])add(q.n||id,ax,q[ax])}
  if(S.wear>W.bad)add("Wear: overdue","top",W.badTop);else if(S.wear>W.slow)add("Wear","top",W.slowTop);
  // Havasu's wind (open calls §3): knowing it is worth +0.005 in moto 4, the second points moto.
  if(g&&g.week==="havasu"&&kind==="tour"&&mi===2&&flagOn("hav_wind_known"))add("Reading the afternoon wind","turn",.005);
  for(const e of S.edge){if(e.unless&&whenOk(null,e.unless))continue;for(const ax of ["top","turn","launch"])if(e[ax])add(e.src?whoName(e.src):"Story",ax,e[ax])}
  const raw={top:0,turn:0,launch:0};for(const [,ax,v] of out)raw[ax]+=v;
  const cap=RR().edgeCap!=null?RR().edgeCap:.02,mode=RR().capMode==="axis"?"axis":"sum",e=Object.assign({},raw);let scaled=false;
  if(mode==="axis"){for(const ax in e)if(Math.abs(e[ax])>cap){e[ax]=Math.sign(e[ax])*cap;scaled=true}}
  else{const s=Math.abs(e.top)+Math.abs(e.turn)+Math.abs(e.launch);if(s>cap){for(const ax in e)e[ax]=e[ax]*cap/s;scaled=true}}
  for(const ax in e)e[ax]=Math.round(e[ax]*10000)/10000;
  return {edge:e,raw,lines:out,scaled};
}
const sgn=v=>(v>0?"+":"−")+Math.abs(v).toFixed(3).replace(/0+$/,"").replace(/\.$/,"");
function sheetText(ef){
  if(!ef.lines.length)return "The ski as it comes: nothing on it either way.";
  const t=ef.edge,tot=["top","turn","launch"].filter(a=>t[a]).map(a=>a+" "+sgn(t[a])).join(", ")||"nothing";
  return ef.lines.map(([n,a,v])=>n+": "+a+" "+sgn(v)).join(" · ")+". In all: "+tot+(ef.scaled?" (held to the cap).":".");
}
// Story wear: a moto, rough water, each rescue; a part that slows wear scales it.
function wearAdd(chop,resc,none){
  if(none)return;const W=WEAR(),PT=RR().parts||{};let f=1;for(const id of arr(S.parts))if(PT[id]&&PT[id].wear)f*=PT[id].wear;
  S.wear=cl(S.wear+(W.moto+(chop>=.5?W.rough:0)+resc*W.rescue)*f);
}

// ---------- what the racing is told for a moto ----------
function motoName(g,m){const c=calOf(g);return m<c.crown?"Crown moto "+(m+1):c.motos===1&&!c.crown?"The Island Run":"Moto "+(m+1)}
function motoOpen(g,crown){
  const x=rec(g),cal=calOf(g),mi=crown?0:booked(g)+1,m=crown?crownBooked(g):cal.crown+mi-1,ef=edgeFor("tour",mi),rv=rvOpen();
  const c={mode:"tour",edge:ef.edge,form:rv.form,fear:rv.fear,aggr:rv.aggr,mark:rv.mark,strip:(CITY0.trophy||CITY0.n||"")+" · "+motoName(g,m)};
  const cond=crown?undefined:condFor(g,mi);if(cond!==undefined&&cond!==null)c.cond=cond;
  if(g.id==="R8"&&flagOn("mia_vote_fail")&&cal.alt)c.site=cal.alt;
  const b=S.band;if(!crown&&b&&b.leg===g.id&&!b.verdict&&(b.moto==null||+b.moto===m+1)){c.band={moto:m+1};for(const k of ["lo","hi","vs","behind"])if(b[k]!=null)c.band[k]=b[k]}
  return c;
}

// ---------- small helpers for scenes ----------
const steps=(list,end)=>{let i=0;const go=()=>{const f=list[i++];if(!f)return end&&end();f(go)};go()};
const PITS="@pits";
const card=(t,cap,ch,src)=>cut(t,[{kind:"card",cap}],ch||[["Go on",0]],{src:src||t});
const rName=k=>P[k]?P[k].n:whoName(k);
const ORDN=n=>n?n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th"):"–";
const riderName=ri=>{if(ri===meRi())return "You";const x=arr(hs("riders")).find(q=>q.ri===ri);return x?x.full:"#"+ri};
// The first line of a tour person's seam block whose when holds (grid, scrum), or null.
function seamLine(k,part){for(const e of arr((linesOf(k).seam||{})[part]))if(e&&whenOk(k,e.when))return e.x;return null}
// Tour people with a seam block for a part: the paddock's host (Nour) first, then the rivals.
const seamPeople=part=>Object.keys(P).filter(k=>P[k].tour&&linesOf(k).seam&&linesOf(k).seam[part]).sort((a,b)=>(P[a].ri!=null)-(P[b].ri!=null));
// Nour's benching round (bible 3.8): a stand-in hosts the round after it is set.
const benched=k=>k==="nour"&&flagOn("nour_benched")&&rnd()-S.f.nour_benched.r>=1;
// People with a stake in your result: met, with a danger stance, and with a claim on you or in town now.
const stakers=()=>Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].dz&&(claimOf(k)||HOOK.inTown(k)));
// The race lines of a person for this weekend: ahead of or behind a rival first, then the band, then crash.
function raceLine(k,x){
  const R=linesOf(k).race||{};let pool=null;
  if(x.crash&&arr(R.crash).length)pool=R.crash;
  for(const rv of arr(x.ahead))if(!pool&&R.ahead&&R.ahead[rv]&&arr(R.ahead[rv][x.band]).length)pool=R.ahead[rv][x.band];
  for(const rv of arr(x.behind))if(!pool&&R.behind&&R.behind[rv]&&arr(R.behind[rv][x.band]).length)pool=R.behind[rv][x.band];
  if(!pool)pool=R[x.band];
  return arr(pool).length?pick(arr(pool)):null;
}
// Remote race lines for Sunday-night calls from people not in town (tech 2.5, 4.9).
function remoteRaceLine(k,x){
  const R=(linesOf(k).race||{}).remote||{};let pool=null;
  if(x.crash&&arr(R.crash).length)pool=R.crash;
  if(!pool&&x.band)pool=R[x.band];
  return arr(pool).length?pick(arr(pool)):null;
}
// Up to two met, out-of-town people with a remote race line for this weekend, claims first then bond + spark.
function raceCallPick(x){
  if(!x||!x.done||x.skipped)return [];
  return Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].ri==null&&!HOOK.inTown(k)&&remoteRaceLine(k,x))
    .sort((a,b)=>(claimOf(b)?1:0)-(claimOf(a)?1:0)||((pp(b).b+pp(b).sp)-(pp(a).b+pp(a).sp))).slice(0,2);
}
// Sunday-night call round for remote race lines (never on Havasu R9 after !enddock).
function raceCalls(g,done){
  const x=g?rec(g):null;if(!x||!x.done||x.skipped||x.rcall||g.week==="havasu")return done&&done();
  const ks=raceCallPick(x);x.rcall=1;if(!ks.length)return done&&done();
  steps(ks.map(k=>nx=>{
    const line=remoteRaceLine(k,x),n=rName(k),p=pp(k);
    if(!line)return nx();
    const recC=st=>{const l=S.clog||(S.clog=[]);l.unshift({id:"rcall:"+g.id+":"+k,k,d:S.dn,s:S.sl,st,vm:0,heard:1});l.length=Math.min(l.length,30)};
    const ans=()=>{recC("ans");p.cx=S.dn;cut(n,[{kind:"vc",who:[[k,p.mood]],say:[[k,line]],_k:k}],[["Hang up",nx]],{src:"rcall:"+g.id+":"+k,k})};
    cut("Call from "+n,[{kind:"ring",who:[[k,"flat"]],cap:n+" is calling after the weekend."}],[["Answer",ans],["Can't talk",()=>{recC("cant");nx()}]],{src:"rcall:"+g.id+":"+k,k});
  }),done);
}
EV.racecall=()=>{const g=raceLeg();if(g)raceCalls(g,()=>{})};
slotHook(5.7,"racecall",()=>{
  const g=raceLeg();if(!g||g.week==="havasu"||wdNow()!==7||slotId(S.sl)!=="n")return;
  const x=rec(g);if(x.done&&!x.skipped&&!x.rcall&&raceCallPick(x).length)pq("racecall");
});

// ---------- protests, tech teardowns, and Northwake team orders (GDD 6.6) ----------
const PROTEST=()=>RN("protest",{bond:1000,dq:{spm:-25},legal:{nico:{grudge:5,respect:-5}}});
function protestDue(g,x){
  if(!x||x.band!=="win"||x.protested||x.skipped)return false;
  if(S.parts.includes("illegal"))return true;
  if(P.nico&&!K5().legalProtest&&(rvOf("nico").g>=50||(x.rv&&x.rv.nico===2)))return true;
  return false;
}
function protestFlow(g,x,done){
  x.protested=1;const PR=PROTEST(),bondAmt=PR.bond||1000,ill=S.parts.includes("illegal");
  const pn=[{bg:"techbay",kind:"card",who:P.nico?[["nico","cold"]]:[],cap:"Altamar puts down the "+$$(bondAmt)+" protest bond. Tech rolls your ski into the bay for a teardown."}];
  if(ill){
    S.parts=S.parts.filter(id=>id!=="illegal");
    x.dq=1;x.band="dnf";x.p=12;x.purse=0;S.tab.last=12;S.tab.lastBand="dnf";
    if(PR.dq&&PR.dq.spm)FX.spm(PR.dq.spm);
    flagSet("tr_protest_dq");
    if(typeof conduct==="function")conduct("throwreview");
    log("Disqualified in tech: the river-yard parts come off the ski.");
    pn.push({bg:"techbay",kind:"card",who:P.rory?[["rory","down"]]:[],cap:"They pull the river-yard parts out of the hull. Disqualified. No purse, no points, and the sponsors hear before you leave the tent."});
  }else{
    K5().legalProtest=g.id;
    const lg=(PR.legal&&PR.legal.nico)||{grudge:5,respect:-5};
    if(P.nico){const v=rvOf("nico");if(lg.grudge)v.g=cl(v.g+lg.grudge);if(lg.respect)v.r=cl(v.r+lg.respect)}
    log("Tech clears the ski. Altamar forfeits the "+$$(bondAmt)+" protest bond.");
    pn.push({bg:"techbay",kind:"card",who:P.rory?[["rory","up"]]:[],cap:"Clean to the millimetre. Tech signs the sheet, Altamar forfeits the "+$$(bondAmt)+" bond, and Nico doesn't wait around to watch you bolt the hood back down."});
  }
  cut("Tech teardown",pn,[["Go on",done]],{src:"protest:"+g.id});
}
function canCamilleWin(){
  if(!P.camille)return false;
  const st=arr(hs("standings"));if(!st.length)return true;
  const c=st.find(r=>r.ri===P.camille.ri);
  if(!c)return false;
  return c.alive!==false&&(c.gap==null||c.gap<=25);
}
function nwOrdersDue(g){
  const nw=(RR().sponsors&&RR().sponsors.northwake)||{};
  if(!g||g.id!==(nw.orders||"R9")||booked(g)!==1)return false;
  if(!(S.spon&&S.spon.northwake)&&!flagOn("tr_northwake"))return false;
  if(rec(g).nwOrder)return false;
  return canCamilleWin();
}
function nwOrdersCard(g,done){
  const x=rec(g);
  const pn=[{bg:PITS,who:P.marisa?[["marisa","flat"]]:[],cap:"Your pit radio crackles before moto 4. Marisa Kell's voice is level: \"Camille can still take Plate One. Hold station and let her through.\""}];
  cut("Team orders",pn,[
    ["Obey team orders",()=>{x.nwOrder="obey";flagSet("tr_nw_obeyed");log("You acknowledge Northwake's team orders for moto 4.");done()}],
    ["Refuse — race for the win",()=>{x.nwOrder="refuse";flagSet("tr_nw_refused");log("You tell Marisa you're racing moto 4 to win.");done()}]
  ],{src:"nworders"});
}
function nwOrdersResolve(g,x){
  if(!x||!x.nwOrder||x.nwResolved)return;
  x.nwResolved=1;
  const mHasCam=arr(x.mahead).includes("camille")||arr(x.mbehind).includes("camille"),beatCam=mHasCam?arr(x.mahead).includes("camille"):arr(x.ahead).includes("camille"),cleanBeat=beatCam&&!arr(x.contact).includes("camille");
  if(x.nwOrder==="obey"){
    if(!beatCam){
      if(P.marisa)fxDo("marisa",{t:8,b:5});
      flagSet("marisa_lead_yes");
      log("You held station for Camille. Marisa keeps her word: next season's Northwake lead ride is yours.");
    }else{
      if(typeof drop==="function")drop("northwake","ignored team orders");
      flagSet("tr_nw_dropped");
      if(P.marisa)fxDo("marisa",{t:-10});
      log("You told Marisa you'd obey, then beat Camille anyway. Northwake terminates your deal after Havasu.");
    }
  }else if(x.nwOrder==="refuse"){
    if(typeof drop==="function")drop("northwake","refused team orders");
    flagSet("tr_nw_dropped");
    if(cleanBeat&&P.camille){const v=rvOf("camille");v.r=cl(v.r+10);log("Northwake drops you after Havasu — and Camille respects you for beating her clean (+10).")}
    else log("Northwake drops you after Havasu for refusing team orders.");
  }
}
// GDD 5.4's danger-stance table: how a result lands on everyone with a stake. No romance meter moves for anyone young.
const STANCE={win:{fear:{b:2},thrill:{sp:10},proud:{b:5},cold:{sp:12}},pod:{fear:{b:2},thrill:{sp:6},proud:{b:4},cold:{sp:6}},
  pts:{proud:{b:1},cold:{sp:-4}},dnf:{fear:{b:3},proud:{b:3},cold:{sp:-8}},crash:{fear:{wo:25},thrill:{sp:8},proud:{b:6},cold:{sp:-10}}};
function stance(x){
  const row=STANCE[x.crash?"crash":x.band];if(!row)return;
  for(const k of stakers()){const fx=Object.assign({},row[P[k].dz]||{});if(!Object.keys(fx).length)continue;
    if(P[k].young||(P[k].age!=null&&P[k].age<25)){delete fx.sp;delete fx.wo}
    if(Object.keys(fx).length)fxDo(k,fx)}
}

// ---------- the seams ----------
// ride: free laps in the town's conditions (one full lap at Cayman). dawn: the scouting lap, +0.005 for the weekend.
SEAM.ride=o=>{const g=o.g,cal=calOf(g),laps=cal.laps===1?1:2;
  card("Ride the course",laps===1?"One full lap of the course, alone, before the week gets going.":"Two laps of the course in the town's water, alone.",
    [["Ride it",()=>HOOK.ride({mode:"practice",laps},()=>{xp("ride",10);o.done()})],["Skip it",()=>o.done()]],"ride")};
SEAM.dawn=o=>card("The dawn ride","Sixty seconds of the course before anyone is up. It pays for the weekend.",
  [["Ride the dawn lap",()=>HOOK.ride({mode:"practice",laps:1},rep=>{if(rep&&!rep.quit){rec(o.g).dawn=1;log("You know the water a little better.")}o.done()})],
   ["Sleep in",()=>{S.en=cl(S.en+10);o.done()}]],"dawn");
SEAM.meeting=o=>{const g=o.g,cal=calOf(g),ch=condChop(g,condFor(g,1));
  const base=(cal.name||"The course")+": "+(cal.laps||3)+(cal.laps===1?" lap":" laps")+". The chop forecast: "+(ch>=.5?"big":ch>=.3?"lively":"flat")+".";
  if(S.parts.includes("illegal"))return cut("The riders' meeting and tech",[
    {bg:"meeting",kind:"card",cap:base+" Tech inspection after."},
    {bg:"techbay",kind:"card",who:P.rory?[["rory","down"]]:[],cap:"Tech glances twice at the river-yard hardware in the hull. Pull it now, or bluff through scrutineering and risk a teardown if you win."}
  ],[["Pull the illegal parts",()=>{S.parts=S.parts.filter(id=>id!=="illegal");log("You pull the river-yard parts before tech. The ski clears clean.");o.done()}],
     ["Bluff through tech",()=>{log("You pass scrutineering with the river-yard parts still in the hull.");o.done()}]],{src:"meeting"});
  card("The riders' meeting",base+" Tech clears the ski.",[["Go on",o.done]],"meeting")};
// quali: practice with Rory's setup call (rough or flat; matched to the water, turning +0.01), then the flying lap.
SEAM.quali=o=>{const g=o.g,x=rec(g),rough=condChop(g,condFor(g,1))>=.5;sync();
  if(S.qualdrop===g.id)return card("Qualifying","No flying lap for you this time. The grid goes by the standings.",[["Go on",o.done]],"quali");
  const go=set=>{x.setup=set===(rough?"rough":"flat")?1:0;
    raceOpen({mode:"quali",edge:edgeFor("quali").edge},()=>({kind:"quali",stub:1,stop:g.stop,pos:1+Math.floor(r()*12)}),rep=>{
      if(rep&&rep.pos){x.qual=rep.pos;card("Qualifying","You line up "+ORDN(rep.pos)+" for "+motoName(g,calOf(g).crown)+".",[["Go on",o.done]],"quali")}
      else card("Qualifying","No time set. The grid puts you where the lap left you.",[["Go on",o.done]],"quali")})};
  card("Practice and qualifying","Up to three laps of practice, then one flying lap alone. Rory wants to know: rough setup or flat?",
    [["Rough setup",()=>go("rough")],["Flat setup",()=>go("flat")],["Skip qualifying",()=>{S.qualdrop=g.id;o.done()}]],"quali");
};
// practice: Cayman's Saturday, no qualifying; the Island Run's grid is the standings.
SEAM.practice=o=>card("Practice","Practice only today. The Island Run lines up by the standings.",
  [["Ride a lap",()=>HOOK.ride({mode:"practice",laps:1},()=>o.done())],["Rest instead",()=>{S.en=cl(S.en+10);o.done()}]],"practice");
SEAM.hosp=o=>{const sp=Object.keys(S.spon||{});
  card("Sponsor hospitality",sp.length?"The hospitality tent: drinks, handshakes, the people who pay for the ski.":"The hospitality tent. Nobody's paying for you yet, but the canapés are free.",
    [["Work the room",()=>{FX.spm(2);S.en=cl(S.en-10);o.done()}],["Early night",()=>{S.en=cl(S.en+10);o.done()}]],"hosp")};
// bay7: Bay 7 on a Miami leg's first afternoon: service (wear back to nothing), a part from rules.parts, Rory.
SEAM.bay7=o=>bay7(o.done);
function bay7(done){
  const PT=RR().parts||{},C=RN("costs",{service:[350,900]});
  const wMult=Math.max(.5,1+lvl("wrench")*((RR().skills||{}).wrench||-.1));
  const svc=Math.round((arr(C.service)[0]+(arr(C.service)[1]-arr(C.service)[0])*S.wear/100)*wMult);
  const hc=typeof K6==="function"?Math.max(0,K6().hcredit||0):0;
  const ch=[["Back to work",()=>done()]];
  if(S.wear>0)ch.push(["Service the ski · "+$$(svc),()=>{FX.cash(-svc);S.wear=0;log("Rory services the ski.");bay7(done)},S.cash<svc]);
  for(const [id,q] of Object.entries(PT))if(!q.special&&q.price&&!S.parts.includes(id)){
    const use=Math.min(hc,q.price),due=q.price-use;
    const lab=(q.n||id)+" · "+(use?$$(due)+" ("+$$(use)+" Halyard credit)":$$(q.price));
    ch.push([lab,()=>{if(use>0&&typeof K6==="function")K6().hcredit=Math.max(0,(K6().hcredit||0)-use);if(due>0)FX.cash(-due);FX.part(id);log("Fitted: "+(q.n||id)+".");bay7(done)},S.cash<due]);
  }
  const cap="The shop under the loft. Wear "+Math.round(S.wear)+". "+(S.parts.length?S.parts.length+" story parts on the ski.":"Nothing extra on the ski.")+(hc>0?" Halyard parts credit: "+$$(hc)+".":"");
  modal("Bay 7",`<p class="cap">${esc(cap)}</p>`,ch,0,{bg:"bay7",who:P.rory?[["rory","flat"]]:[]});
}
// pre: race morning's one panel, or the beats due here (ev "pre": sabotage, Brito's pit visit). A pre beat with wd 7 waits
// for the wd7 morning (open calls §3).
function preBeats(wd){
  return beatPick(Object.values(BEAT).filter(b=>b.ev==="pre"&&!b.in&&(wd===7?arr(b.wd).includes(7):b.wd==null||arr(b.wd).includes(wd))),{any:1})
    .filter(b=>b.leg==null||legIn(b.leg)).sort((a,b)=>(b.pri||0)-(a.pri||0));
}
const playList=(bs,done)=>steps(bs.map(b=>nx=>playBeat(b,{done:nx})),done);
SEAM.pre=o=>{const bs=preBeats(o.wd);if(bs.length)return playList(bs,o.done);
  card("Race morning","Covers off, fuel in, the paddock waking up. "+motoName(o.g,calOf(o.g).crown)+" this afternoon.",[["Go on",o.done]],"pre")};
// press: the Saturday scrum where no beat hosts it: Nour's caption (or a stand-in's), the rivals', one choice. It reads moto 1.
SEAM.press=o=>{const g=o.g,x=rec(g),cal=calOf(g),m1Name=motoName(g,cal.crown),m2Name=motoName(g,cal.crown+1),pn=[];
  for(const k of seamPeople("scrum")){const t=seamLine(k,"scrum");if(t)pn.push({bg:PITS,who:benched(k)?[]:[[k,pp(k).mood]],cap:t,_k:k})}
  if(!pn.length)pn.push({bg:PITS,kind:"card",cap:"The press scrum after "+m1Name.toLowerCase()+"."});
  const m1=x.m1||{};pn.push({bg:PITS,kind:"card",cap:m1Name+": you "+(m1.out?"did not finish":ORDN(m1.p))+". The cameras want "+m2Name.toLowerCase()+"."});
  const foe=arr(x.contact)[0]||arr(x.mbehind)[0];
  const ch=[["Keep it about the racing",()=>{FX.spm(1);o.done()}]];
  if(foe)ch.push(["Call out "+rName(foe),()=>{rvCallout(foe);FX.fol(800);o.done()}]);
  ch.push(["Say nothing and walk",()=>o.done()]);
  cut("The press scrum",pn.slice(0,2),ch,{src:"press"});
};
// morning: race morning before the last moto: the wd7 pre beats, then the kiss for luck.
SEAM.morning=o=>{const bs=preBeats(7);playList(bs,()=>luck(o.g,o.done))};
// The kiss for luck (GDD 4.5): whoever in town has the highest spark may come to the pontoon; never hungover; under a
// town's restraint (Doha) a hand on the shoulder. A tour person with a luck block plays it; anyone else the engine's.
function luck(g,done){
  const x=rec(g);
  if(S.hung)return card("Race morning","Hungover. Nobody comes down to the pontoon, and you would not want them to.",[["Go on",done]],"luck");
  const cand=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&HOOK.inTown(k)&&HOOK.heartOk(k,{heart:true,gate:"kiss"})).filter(k=>{
    const L=(linesOf(k).seam||{}).luck;return L?whenOk(k,L.when):pp(k).sp>=30}).sort((a,b)=>pp(b).sp-pp(a).sp);
  const k=cand[0];if(!k)return done();
  const L=(linesOf(k).seam||{}).luck,rest=CITY0.limit==="restraint"||((CITY0.limit||{}).restraint);
  const list=L?arr(L.ch):rest?[{t:"Take the hand on your shoulder",tone:"sweet",fx:{b:2}},{t:"Wave {him:"+k+"} off",tone:"cool",fx:{}}]:
    [{t:"Take the kiss",heart:true,tone:"sweet",fx:{sp:3}},{t:"Wave {him:"+k+"} off. Eyes on the water",tone:"cool",fx:{b:1}},{t:"Kiss {him:"+k+"} in front of everyone",heart:true,tone:"wild",fx:{hid:0,sp:5,fol:1500}}];
  const ch=list.map(c=>choiceOf(k,c,"For luck",()=>{if(c.heart)x.luckk=k;done()})).filter(Boolean);
  const pn=L?{bg:PITS,who:[[k,"up"]],say:L.say,v:L.v,_k:k}:{bg:PITS,who:[[k,"up"]],cap:rName(k)+" comes down to the pontoon before the moto.",_k:k};
  x.luckk=null;cut("For luck",[pn],ch.length?ch:[["Go on",done]],{src:"luck",k});
}

// The motos. upto: how many points motos this seam brings the weekend to (moto 1 and moto 3: one; moto 2, the Island
// Run and moto 4: all). between: the pits after it in the same slot; pre: race morning folded in (Havasu's moto 3).
SEAM.moto1=o=>motoSeam(o,{upto:1,between:1});
SEAM.moto3=o=>motoSeam(o,{upto:1,pre:1});
SEAM.moto2=o=>motoSeam(o,{last:1});
SEAM.moto=o=>motoSeam(o,{last:1});
SEAM.moto4=o=>motoSeam(o,{last:1});
SEAM.between=o=>{sync();between(o.g,o.done)};
SEAM.crown=o=>crownSeam(o);
function motoSeam(o,f){
  const g=o.g,x=rec(g),cal=calOf(g);sync();
  const want=f.upto?Math.min(cal.motos,f.upto):cal.motos;
  const after=()=>{if(f.between&&!x.done)return between(g,o.done);if(f.last)return postFlow(g,o.done);o.done()};
  if(x.done){if(f.last)return x.postd?o.done():postFlow(g,o.done);
    return card(motoName(g,cal.crown+(f.upto||1)-1),x.skipped?"You were not on the grid this weekend.":"Your weekend is already over.",[["Go on",o.done]],"moto")}
  if(S.skipr===g.id){skipNow(g);return motoSeam(o,f)}
  if(booked(g)>=want)return after();
  if(S.forfeit===g.id||S.skiSold){forfeitNow();return motoSeam(o,f)}
  const pre=[];
  const k=K5();if(k.live&&k.live.leg===g.id&&k.live.kind==="tour"){k.live=null;const li=liveHS()?hs("info"):null;
    if(!liveHS()||li&&li.live){S.irq=(S.irq||0)+1;pre.push(nx=>card("Back to the grid","The race was interrupted. Back to the grid.",[["Go on",nx]],"irq"))}}
  if(f.pre)pre.push(nx=>{const bs=preBeats(o.wd);bs.length?playList(bs,nx):nx()});
  if(nwOrdersDue(g))pre.push(nx=>nwOrdersCard(g,nx));
  steps(pre,()=>pontoon(g,false,()=>ride1(g,false,()=>motoSeam(o,f),()=>leftPits(g,()=>motoSeam(o,f)))));
}
// One moto through the racing: cb when it was booked, none when the player came back without racing.
function ride1(g,crown,cb,none){
  const n0=crown?crownBooked(g):booked(g),c=motoOpen(g,crown);
  raceOpen(c,rollMoto,()=>{sync();(crown?crownBooked(g):booked(g))>n0||rec(g).done?cb():none()});
}
// Leaving the pits without racing books nothing (the bridge's rule): back to the line, or give the moto up.
function leftPits(g,again){
  card("The pits","You came back from the pits without racing.",[["Back to the line",()=>pontoon(g,false,()=>ride1(g,false,again,()=>leftPits(g,again)),1)],
    ["Give the moto up",()=>{forfeitNow();again()}]],"pits");
}
// The worth card and the pontoon: what the moto is worth, the edge sheet, then the holder's hands on your stern, a rival's
// helmet beside you, and the grid walk (Nour's caption with her face chip; a rival's line). quick: the pontoon only.
function pontoon(g,crown,go,quick){
  const x=rec(g),mi=booked(g)+1,ef=edgeFor("tour",mi),pn=[];
  if(!quick){const w=worthText(g,ef,crown);S.worth={leg:g.id,text:w.short};pn.push({kind:"card",cap:w.long})}
  const foes=rivalIds().slice().sort((a,b)=>rvOf(b).g-rvOf(a).g),foe=foes[0],hd=S.holder&&P[S.holder]?S.holder:null;
  const lines=[hd?rName(hd)+"'s hands on your stern.":"A local holder on your stern.",foe?rName(foe)+"'s helmet two skis down.":""].filter(Boolean);
  for(const k of seamPeople("grid").filter(k=>P[k].ri!=null)){const t=seamLine(k,"grid");if(t){lines.push(HOOK.tok(t,k));break}}
  pn.push({bg:PITS,who:[hd?[hd,"flat"]:null,foe?[foe,"flat"]:null].filter(Boolean),cap:lines.join(" ")});
  for(const k of seamPeople("grid").filter(k=>P[k].ri==null)){const t=seamLine(k,"grid");if(t)pn.push({bg:PITS,who:benched(k)?[]:[[k,pp(k).mood]],cap:t,_k:k})}
  cut(crown?"The Crown":"The start pontoon",pn,[["To the line",go]],{src:"pontoon"});
}
function worthText(g,ef,crown){
  const PU=PURSE(),x=(PU.x||{})[g.id]||1,win=Math.round((g.week==="cayman"&&PU.island?PU.island[0]:arr(PU.std)[0]||0)*x),out=[];
  out.push(crown?"No series points in a Crown moto. The Desert Crown pays "+$$(PU.crown||0)+".":"The purse: "+$$(win)+" for the win"+(PU.motoWin?", "+$$(PU.motoWin)+" a moto won":"")+".");
  const st=arr(hs("standings")),me=st.find(r=>r.me);
  if(me){out.push("You are "+ORDN(me.pos)+" in the series"+(me.gap?", "+me.gap+" behind the points leader":", leading")+".");
    for(const k of rivalIds()){const q=st.find(r=>r.ri===P[k].ri);if(q){const d=me.pts+25-q.pts;out.push("Win and you "+(d>0?"lead "+rName(k)+" by "+d:"trail "+rName(k)+" by "+(-d))+".")}}}
  for(const k of rivalIds()){const v=rvOf(k);out.push(rName(k)+": grudge "+Math.round(v.g)+", respect "+Math.round(v.r)+".")}
  const bets=S.bets.filter(b=>b.leg===g.id&&b.won==null);if(bets.length)out.push("The book: "+bets.map(b=>$$(b.stake)+" on a "+(b.on==="win"?"win":"top three")).join(", ")+".");
  const b=S.band;if(b&&b.leg===g.id&&!b.verdict)out.push("Boyd's band, moto "+(b.moto||"?")+": "+(b.behind?"behind "+rName(b.behind):(b.vs?rName(b.vs)+" ":"")+b.lo+"–"+b.hi)+".");
  const watch=claims().filter(k=>HOOK.inTown(k));if(watch.length)out.push("Watching: "+watch.map(rName).join(", ")+".");
  if(S.spon&&Object.keys(S.spon).length)out.push("Sponsors on the hull: "+Object.keys(S.spon).length+".");
  out.push("The edge sheet: "+sheetText(ef));
  return {long:out.join(" "),short:out[0]};
}
// The Crown motos (Havasu, Thursday afternoon): two motos with no series points, gridded by the standings, the second in
// the first's order; then the Desert Crown's table so far (crownp reads it from Thursday on).
function crownSeam(o){
  const g=o.g,x=rec(g),cal=calOf(g);sync();
  if(x.done||crownBooked(g)>=cal.crown){const c=x.crown||{};
    return card("The Desert Crown","After the Crown motos: you "+ORDN(c.you)+rivalIds().filter(k=>c[k]).map(k=>", "+rName(k)+" "+ORDN(c[k])).join("")+".",[["Go on",o.done]],"crown")}
  const k=K5();if(k.live&&k.live.leg===g.id){k.live=null;S.irq=(S.irq||0)+1}
  pontoon(g,true,()=>ride1(g,true,()=>crownSeam(o),()=>card("The Crown","You came back without racing. The Crown moto goes on without you.",
    [["Back to the line",()=>crownSeam(o)],["Give it up",()=>{forfeitNow();crownSeam(o)}]],"crown")),crownBooked(g)>0);
}
// Post-moto live mic & paddock call-out moment: lets you fire a shot at a rival, shout out your crew or partner,
// plug your music, or stay ice-cold right as you step off the ski. Feeds into followers, rivalry, edges, and Live Talk.
function paddockMic(g,x,phase,done){
  if(!x||x.skipped)return done();
  const m1=x.m1||{};
  if(phase==="m1"&&m1.ff)return done();
  if(phase==="post"&&x.forfeit)return done();
  const cal=calOf(g),m1Name=motoName(g,cal.crown),m2Name=motoName(g,cal.crown+1);
  const host=P.nour&&!benched("nour")?"nour":P.sienna?"sienna":null;
  const hostWho=host?[[host,pp(host).mood]]:[];
  const town=CITY0.n||"town";
  const foes=rivalIds(),foe=arr(x.contact)[0]||(phase==="m1"?arr(x.mbehind)[0]||arr(x.mahead)[0]:arr(x.behind)[0]||arr(x.ahead)[0])||foes[0]||null;
  const crew=["rory","mateo"].find(k=>P[k]&&S.pp[k]&&S.pp[k].met&&HOOK.inTown(k))||null;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const close=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].ri==null&&!P[k].young)
    .sort((a,b)=>(pp(b).b+(clm(b)?40:0))-(pp(a).b+(clm(a)?40:0)))[0]||null;
  let cap="",ask="";
  if(phase==="m1"){
    if(m1.out||x.crash){cap="A handheld mic catches you still dripping off the ramp.";ask=`"Rough ${m1Name} — can you flip the script in ${m2Name}?"`}
    else if(arr(x.contact).length){cap="A live stream camera swings in before your helmet is even off.";ask=`"You and ${rName(x.contact[0])} traded paint on the water — message sent?"`}
    else if(m1.p===1){cap=`The paddock mic finds you unzipping your vest after taking ${m1Name}.`;ask="\"You owned that moto — is anybody even close to you today?\""}
    else if(m1.p&&m1.p<=3){cap="A lens and a mic step into your path right off the dock.";ask=`"Top three in ${m1Name} — are you gunning for the top step next?"`}
    else{cap="A dockside camera tracks you walking back to the trailer.";ask=`"Heavy traffic in ${m1Name} — what changes before ${m2Name}?"`}
  }else{
    if(x.band==="win"){cap="Live mic shoved under your chin while the crowd is still roaring.";ask=`"Winner in ${town} — who needs to hear you right now?"`}
    else if(x.band==="pod"){cap="The post-race camera locks onto you stepping down from the ramp.";ask=`"Podium in ${town} — what's your message heading to the next stop?"`}
    else if(x.crash||x.band==="dnf"){cap="A reporter steps past the tape as you haul back into the pits.";ask="\"Tough break today — does this shake you for the next round?\""}
    else{cap="A paddock mic catches you wiping salt off your face.";ask=`"Weekend's in the books in ${town} — what do you tell the field?"`}
  }
  const ch=[];
  if(foe){
    ch.push(["Call out "+rName(foe)+" on live mic",()=>{
      rvCallout(foe);
      FX.fol(phase==="post"?1400:1100);
      S.mood=cl(S.mood+4);
      rem(foe,"Called them out on live mic in "+town);
      S.mic={leg:g.id,kind:"callout",who:foe};
      log("You called out "+rName(foe)+" on the paddock mic.");
      const snapLine=phase==="m1"?"\"Keep talking into that camera. See you at turn one.\"":`"Save the speeches. Next stop is mine."`;
      cut("Paddock Mic",[{bg:PITS,who:[[foe,"cold"]],cap:rName(foe)+" hears every word from two tents over and locks eyes with you.",say:[[foe,snapLine]],_k:foe}],[["Go on",done]],{src:"mic:call:"+foe,k:foe});
    }]);
  }
  if(phase==="m1"&&crew){
    ch.push(["Credit "+rName(crew)+" & your pit crew",()=>{
      fxDo(crew,{b:5,t:4,mem:"Credited them on live mic after "+m1Name});
      FX.spm(2);FX.edge({turn:.005});
      S.mic={leg:g.id,kind:"crew",who:crew};
      log("You shouted out "+rName(crew)+" on live mic — the crew fires right up.");
      cut("Paddock Mic",[{bg:PITS,who:[[crew,"up"]],cap:rName(crew)+" grins behind the canopy and immediately grabs the wrench kit for "+m2Name+".",say:[[crew,"\"Say less — I'll have this hull turning on rails in twenty minutes.\""]],_k:crew}],[["Go on",done]],{src:"mic:crew:"+crew,k:crew});
    }]);
  }else if(phase==="post"&&close){
    ch.push(["Shout out "+rName(close)+" on camera",()=>{
      const love=typeof romOk==="function"&&romOk(close);
      fxDo(close,Object.assign({b:6,mem:"Dedicated the post-race interview in "+town+" to them"},love?{sp:4}:{}));
      FX.fol(800);
      S.mic={leg:g.id,kind:"shoutout",who:close};
      log("You gave "+rName(close)+" a real shout-out on the live stream.");
      const hereClose=HOOK.inTown(close);
      const pn=hereClose
        ?{bg:PITS,who:[[close,"up"]],cap:rName(close)+" catches the clip before you even leave the dock.",say:[[close,"\"Heard that. Don't think I'm letting you forget it.\""]],_k:close}
        :{kind:"phone",who:[[close,"up"]],cap:rName(close)+" catches the stream from away and texts before you even leave the dock.",say:[[close,"\"Heard that. Don't think I'm letting you forget it.\""]],_k:close};
      cut("Paddock Mic",[pn],[["Go on",done]],{src:"mic:shout:"+close,k:close});
    }]);
  }
  ch.push(["Plug your music & drop a dockside hook",()=>{
    const bonus=lvl("flow")>=3?650:lvl("flow")>=2?400:0;
    const mrepAdd=(phase==="post"?3:2)+(lvl("flow")>=3?1:0);
    FX.mrep(mrepAdd);FX.fol((phase==="post"?1000:700)+bonus);
    xp("flow",phase==="post"?8:6);S.mood=cl(S.mood+4);
    S.mic={leg:g.id,kind:"music"};
    log("Your dockside hook clips straight onto everyone's feed.");
    cut("Paddock Mic",[{bg:PITS,who:hostWho,cap:"You drop four sharp bars straight down the barrel of the lens. The clip is already circulating before you hit the trailer."}],[["Go on",done]],{src:"mic:music"});
  }]);
  ch.push(["Keep it ice-cold & let the ski talk",()=>{
    FX.spm(2);
    if(phase==="m1"){FX.edge({launch:.005});S.en=cl(S.en+6)}
    if(foe)rvEvent(foe,"pass");
    S.mic={leg:g.id,kind:"cold"};
    log("Short answer, steady eyes. Sponsors and rivals both notice.");
    done();
  }]);
  const pn=host?{bg:PITS,who:hostWho,cap,say:[[host,ask]],_k:host}:{bg:PITS,who:[],cap:cap+" "+ask};
  cut(phase==="m1"?"Dockside Live Mic":"Post-Race Hot Mic",[pn],ch,{src:"mic:"+phase+":"+g.id,k:host});
}
// The pits after moto 1 (between): the leaderboard, Rory's wear call, dockside live mic, then one scene: a pack beat due
// here (ev "between"), otherwise one visitor (someone with a claim on you who is in town, or a rival you touched).
function between(g,done){
  const x=rec(g),m1=x.m1||{},W=WEAR(),C=RN("costs",{service:[350,900]}),m1Name=motoName(g,calOf(g).crown);
  const rv=rivalIds().filter(k=>(m1.rv||{})[k]).map(k=>rName(k)+" "+(arr(m1.rdnf).includes(k)?"out":ORDN(m1.rv[k])));
  const st=[nx=>card("The pits",m1Name+": you "+(m1.out?"out":ORDN(m1.p))+(rv.length?". "+rv.join(", "):"")+".",[["Go on",nx]],"between")];
  if(S.wear>=W.slow){const n=arr(C.service)[1]||900,diy=lvl("wrench")>=3;
    st.push(nx=>{
      const wch=[];
      if(diy)wch.push(["Fix it yourself (Wrench 3+) · Free",()=>{S.wear=Math.max(0,S.wear-40);xp("wrench",5);log("You strip the hull yourself between motos.");nx()}]);
      wch.push(["Fix it now · "+$$(n),()=>{FX.cash(-n);S.wear=Math.max(0,S.wear-40);nx()},S.cash<n]);
      wch.push(["Ride it as it is",nx]);
      cut("The pits",[{bg:"@shop",who:P.rory?[["rory","down"]]:[],cap:HOOK.tok("Rory has {his:rory} head in the hull. \"Wear's showing. Fix it now, or ride it.\"","rory")}],wch,{src:"wear"});
    })}
  if(!m1.ff)st.push(nx=>paddockMic(g,x,"m1",nx));
  st.push(nx=>{
    const b=beatPick(Object.values(BEAT).filter(b=>b.ev==="between"&&!b.in)).sort((a,c)=>(c.pri||0)-(a.pri||0))[0];
    if(b)return playBeat(b,{done:nx});
    const v=claims().find(k=>HOOK.inTown(k)&&!(P[k].ri!=null))||arr(x.contact).find(k=>P[k]);
    if(!v)return nx();
    let line="";try{line=greetOf(v)||""}catch(e){}
    cut("The pits",[{bg:PITS,who:[[v,pp(v).mood]],cap:rName(v)+" finds you at the trailer.",say:line?[[v,line]]:[],_k:v}],[["Go on",nx]],{src:"visitor",k:v});
  });
  steps(st,done);
}
// After the weekend's last moto: the result, the podium and Champagne, the press conference, post-race hot mic, the
// standings card, people's race lines, the med tent after a hard crash (in place of the town's resolution), and the post
// beats (one here; at Havasu up to three, all before the End of the Dock).
function postFlow(g,done){
  const x=rec(g);if(!x.done)return done();
  const hav=g.week==="havasu",st=[];
  st.push(nx=>card((CITY0.trophy||"The weekend"),resultText(g,x),[["Go on",nx]],"result"));
  if(x.skipped)return steps(st,()=>{x.postd=1;save();done()});
  if(protestDue(g,x))st.push(nx=>protestFlow(g,x,nx));
  st.push(nx=>{if(x.band==="win"||x.band==="pod")return podium(g,x,nx);nx()});
  st.push(nx=>pressConf(g,x,nx));
  st.push(nx=>{if(x.forfeit||x.pressPlayed)return nx();paddockMic(g,x,"post",nx)});
  st.push(nx=>card("The standings",standText(g,x),[["Go on",nx]],"standings"));
  st.push(nx=>{const ks=stakers().filter(k=>HOOK.inTown(k)&&P[k].ri==null).map(k=>[k,raceLine(k,x)]).filter(a=>a[1]).slice(0,2);
    if(!ks.length)return nx();cut("After the race",ks.map(([k,l])=>({bg:PITS,who:[[k,pp(k).mood]],say:[[k,l]],_k:k})),[["Go on",nx]],{src:"racelines"})});
  if(x.crash&&!x.med)st.push(nx=>{x.med=1;medTent(()=>{const s=seamsOf(g).find(z=>z.v==="!resolve");if(s)S.bt[slotKey(g,s.wd,s.slot)]={d:S.dn,l:S.leg};nx()})});
  st.push(nx=>HOOK.encPost?HOOK.encPost(g,nx):nx());
  st.push(nx=>{const bs=beatPick(Object.values(BEAT).filter(b=>b.ev==="post"&&!b.in)).sort((a,b)=>(b.pri||0)-(a.pri||0)).slice(0,hav?3:1);playList(bs,nx)});
  steps(st,()=>{x.postd=1;if(!hav&&EV.post)pq("post");save();done()});
}
function resultText(g,x){
  if(x.skipped)return "You were not on the grid this weekend. The field took the points.";
  const mo=arr(x.mo).filter(m=>!m.crown).map(m=>m.out?"out":ORDN(m.p));
  const w=x.winner==="you"?"":x.winner&&P[x.winner]?" "+rName(x.winner)+" takes it.":" The winner takes it.";
  return "You finish "+(x.band==="dnf"?"with a DNF":ORDN(x.p))+(mo.length>1?" (motos "+mo.join(", ")+")":"")+"."+w+(x.purse?" Purse "+$$(x.purse)+".":"");
}
function standText(g,x){
  const t=S.tab||{},rows=arr(t.rows),out=[];
  rows.slice(0,5).forEach((rw,i)=>out.push((i+1)+". "+rw.n+" "+rw.pts));
  if(t.pos>5)out.push(t.pos+". You "+(t.pts||0));
  if(t.gap)out.push((t.alive===false?"Out of the title fight. ":"")+t.gap+" behind the "+(t.leaderk&&t.leaderk!=="you"?rName(t.leaderk):"points leader")+".");
  if(g.week==="havasu"&&x.crownw)out.push("The Desert Crown: "+(x.crownw==="win"?"yours":"not yours")+". Plate One: "+(x.plate==="win"?"yours":"not yours")+".");
  if(g.week==="havasu")for(const k of rvGesture())out.push(rName(k)+" waits at the end of the cool-down lap.");
  if(x&&!x.skipped){
    const wl=[];
    if(x.band==="win")wl.push(t.streak>=2?t.streak+"-round win streak":"Took the top step");
    else if(x.band==="pod")wl.push("Podium surge");
    else if(x.crash)wl.push("Survived heavy water");
    if(x.holeshot||x.hs1)wl.push("holeshot rocket");
    const beat=arr(x.ahead).filter(id=>P[id]).map(rName);
    if(beat.length)wl.push("beat "+beat.join(" & "));
    if(x.calledout&&P[x.calledout])wl.push("called out "+rName(x.calledout)+" on live mic");
    if(wl.length)out.push("Wake Line recap: "+wl.join(" · ")+".");
  }
  return out.join(" · ")||"The table is still settling.";
}
// The podium (GDD 4.5): the trophy, the crowd, the champagne; Champagne: who you bring up (podk), and the photo posts to
// everyone with a claim on you.
function podium(g,x,done){
  const pn=[{bg:PITS,kind:"card",cap:(CITY0.trophy||"The trophy")+" goes up. "+(x.band==="win"?"The top step is yours.":"You are on the podium.")},
    {bg:PITS,cap:"The crowd at the barrier, flags, phones up."}];
  const cand=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&HOOK.inTown(k)&&P[k].ri==null&&!P[k].young&&(claimOf(k)||pp(k).sp>=30)).sort((a,b)=>pp(b).sp-pp(a).sp).slice(0,2);
  const ch=cand.map(k=>["Bring "+rName(k)+" up",()=>{x.podk=k;fxDo(k,{sp:4,b:2,jlall:8});done()}]);
  ch.push(["Champagne with the crew",()=>{x.podk=null;if(P.rory)bond("rory",2);done()}]);
  cut("Champagne",pn,ch,{src:"podium"});
}
// The press conference (GDD 4.5): up to three questions from the tour people's press lines (Nour's), each with its own
// choices; a stand-in asks Nour's while she is benched. Calling a rival out is remembered for the papers.
function pressConf(g,x,done){
  const qs=[];for(const k of seamPeople("press"))for(const q of arr(linesOf(k).seam.press))if(q&&whenOk(k,q.when))qs.push([k,q]);
  if(!qs.length)return done();
  x.pressPlayed=1;
  steps(qs.slice(0,3).map(([k,q])=>nx=>{
    const sub=benched(k),say=arr(q.say).map(([w,t])=>[sub&&w===k?"A stand-in":w,t]),v=arr(q.v).map(e=>Object.assign({},e,{say:e.say&&sub?arr(e.say).map(([w,t])=>[w===k?"A stand-in":w,t]):e.say}));
    const ch=arr(q.ch).map(c=>choiceOf(k,c,"The press conference",()=>{const gr=c.fx&&c.fx.grudge;if(gr)for(const r0 of Object.keys(gr))if(gr[r0]>0)x.calledout=r0;nx()})).filter(Boolean);
    cut("The press conference",[{bg:PITS,who:sub?[]:[[k,pp(k).mood]],say,v,_k:k}],ch.length?ch:[["Go on",nx]],{src:q.id||"press",k});
  }),done);
}
// The med tent (GDD 4.5): whoever in town has the highest bond plus spark is first through the flap; a partner far away
// calls on video.
function medTent(done){
  const here=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&HOOK.inTown(k)&&P[k].ri==null).sort((a,b)=>(pp(b).b+pp(b).sp)-(pp(a).b+pp(a).sp))[0];
  const far=claims().find(k=>!HOOK.inTown(k));const pn=[{bg:"medtent",kind:"card",cap:"The med tent. Ice, a paper cup of water, a medic shining a light in your eyes."}];
  if(here){const l=raceLine(here,{crash:1});pn.push({bg:"medtent",who:[[here,"down"]],cap:rName(here)+" is first through the flap.",say:l?[[here,l]]:[],_k:here});bond(here,3)}
  if(far){pn.push({kind:"vc",who:[[far,"down"]],cap:rName(far)+" on video, from far away.",_k:far});const p=pp(far);p.cx=S.dn}
  cut("The med tent",pn,[["Go on",done]],{src:"medtent"});
}
EV.medtent=()=>medTent(()=>{});

// ---------- forfeits and missed rounds ----------
// forfeit: the next moto of this weekend given up without riding it (Rory's hospital in Doha), through HS.forfeit.
function forfeitNow(){
  const g=raceLeg();if(!g||rec(g).done){note("No moto left to give up");return}
  const x=rec(g),cal=calOf(g);S.forfeit=null;
  if(liveHS()){for(const rp of arr(hs("forfeit")))apply(rp);sync();return}
  const m=(x.cm||0)+(x.pm||0);
  motoBook(g,{kind:"moto",stub:1,stop:g.stop,m,nopts:m<cal.crown,me:{place:12,out:true,forfeit:true},rivals:{}});
}
FX.forfeit=()=>{const g=raceLeg();if(g&&!rec(g).done)forfeitNow();else S.forfeit=(nextRace()||{}).id||null};
// skip: a whole round missed (county time, an ultimatum, an injury) through HS.skip. law.js books its own skip with
// HSX.skip and calls skip(true): the report then comes in through sync, or is rolled here without the bridge.
function skipNow(g){
  const x=rec(g);if(x.done)return;if(S.skipr===g.id)S.skipr=null;
  if(liveHS()){const i=hs("info");if(i&&i.stop===g.stop){hs("skip");sync()}if(!x.done)x.done=1;return}
  weekendBook(g,{kind:"weekend",stub:1,stop:g.stop,skipped:true,me:{place:12,dns:true}});
}
FX.skip=v=>{const g=raceLeg(),t=g&&!rec(g).done?g:legs().slice(S.li+1).find(q=>q.kind==="race");if(!t)return;
  if(v===true){if(!liveHS())weekendBook(t,{kind:"weekend",stub:1,stop:t.stop,skipped:true,me:{place:12,dns:true}});return}
  if(t===g)skipNow(t);else S.skipr=t.id};

// ---------- rides from the story ----------
// HOOK.ride: a playable ride ({mode: practice, duel or drag, vs or rival, site, laps, cond, rough, level}) through the
// racing, then done(report). A duel or drag against a town hero rides their people.json guest ski; against a rival their
// own. The edge sheet applies; Ride XP for riding. Coming back without riding reports {quit:true}.
HOOK.ride=(spec,done)=>{
  spec=spec||{};const mode=["duel","drag"].includes(spec.mode)?spec.mode:"practice",c={mode,edge:edgeFor(mode).edge};
  for(const k of ["site","laps","level"])if(spec[k]!=null)c[k]=spec[k];if(spec.rev)c.rev=true;if(spec.night)c.night=true;
  if(spec.cond)c.cond=spec.cond;else if(spec.rough)c.cond={name:"rough",chop:.6};
  const vs=spec.vs||spec.rival;
  if(vs&&mode!=="practice"){
    if(P[vs]&&P[vs].guest)c.guest=Object.assign({full:P[vs].full||P[vs].n},P[vs].guest);
    else if(P[vs]&&P[vs].ri!=null){c.rival=vs;c.mark=[vs]}
    else if(P[vs])c.guest={full:P[vs].full||P[vs].n,name:P[vs].n,num:0,hull:P[vs].col||"#c8553d",trim:"#fcfdfb"};
    else c.rival=vs;
  }
  const roll=()=>mode==="practice"?{kind:"practice",best:null,laps:[]}:{kind:mode,win:r()<.5};
  raceOpen(c,roll,rep=>{rep=rep||{kind:mode,quit:true,win:false};if(!rep.quit)xp("ride",5);if(done)done(rep)});
};
// A ride's result as a choice's branch (open calls §3): a duel or drag won takes win; a quit, a loss or a ride given up takes lose.
const rideWon=rep=>!!rep&&!rep.quit&&!rep.forfeit&&(rep.kind==="practice"?true:!!rep.win);
// A choice with fx.ride and win/lose branches and no odds: the choice's own fx (but the ride) apply as they always do,
// then the ride, then the branch its report decides, then panels included. Every other choice is folk.js's as written.
{const co=choiceOf;choiceOf=function(k,c,title,after,pre){
  if(!c||!c.fx||!c.fx.ride||c.odds||!(c.win||c.lose))return co(k,c,title,after,pre);
  const fx=Object.assign({},c.fx),spec=fx.ride;delete fx.ride;
  const c2=Object.assign({},c,{fx});delete c2.win;delete c2.lose;
  return co(k,c2,title,()=>HOOK.ride(spec,rep=>{
    const br=(rideWon(rep)?c.win:c.lose)||{};fxDo(k,br.fx);
    if(S.owed){S.owed.n=ADV.n;S.owed.sleep=ADV.sleep;save()}
    if(br.r)log(br.r);
    if(br.then&&br.then.length)cut(title,br.then,[["Go on",()=>after&&after()]],{k,src:(c.t||"")+":then"});else if(after)after()}),pre)}}

// ---------- the save's leftovers ----------
// A hangover costs 10 energy the morning after (open calls §3); its turning penalty is on the edge sheet that day.
dayHook(1.5,"hung",()=>{if(S.hung)S.en=cl(S.en-10)});
// WHEN.crown reads the Desert Crown's outcome (crownw), since res.R9.crown holds the Crown table for crownp.
WHEN.crown=v=>inr(resNow().crownw,v);

if(window.__tourTest)window.__k5={apply,sync,motoBook,weekendBook,edgeFor,sheetText,worthText,tabUp,forfeitNow,skipNow,rollMoto,stubWeekend,
  calOf,booked,crownBooked,condFor,condChop,rideWon,rvOpen:()=>rvOpen(),rivalIds:()=>rivalIds(),rvOf:k=>rvOf(k),rvMoto:x=>rvMoto(x),K5,bandOf,luck,postFlow,between,
  remoteRaceLine,raceCallPick,raceCalls,protestDue,protestFlow,canCamilleWin,nwOrdersDue,nwOrdersCard,nwOrdersResolve,
  reset:()=>{CAL=null;MERI=null;CAPSENT=""}};
