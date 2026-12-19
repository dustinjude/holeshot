// ---------- what people say and do ----------
// Joined into tour.js at //@folk (docs/tour/tech.md 2.5–2.8, 4.11). The packs hold the words: each person's lines file
// (greetings, chats, reactions, beats, dates, calls, texts, home, morning, leak, ult) and each town's street encounters;
// epi.json holds every dock, epi and follow block. This file reads them: the condition and effect vocabulary (WHEN, FX),
// choices, greetings and the talk menu, chats, beats (var groups, hosts with parts, hubs, ev beats), place actions, dates,
// texts, calls, street encounters, followers and the epilogue cards. tools/pack-check.mjs checks the files before they can
// reach a phone, so this file trusts their shape and is total on content: a missing person or record is simply false.
//
// Systems that later packages own (love K3, road K2, race and rivals K5, money, law, fame, music and sponsors K6) appear
// here as minimal stand-ins: every key of the vocabulary is accepted and does its documented minimal thing, recorded in S,
// and the package replaces the entry (FX.sp=..., WHEN.claim=...) with the real rule.

// ---------- indexes ----------
// Rebuilt whenever a pack comes or goes. BEAT holds every beat by id (k is its person: the beat's own k, else the file's
// owner); PARTS the parts of each host or hub by host id (a var group's name stands for its first beat); VARS the members
// of each var group in file order; FIXED the fixed beats by "leg|wd|slot"; CALLS and TEXTS by id; EPIP each person's
// block from epi.json (dock, epi, follow).
const BEAT={},PARTS={},VARS={},FIXED={},CALLS={},TEXTS={},EPIP={};
const clr=o=>{for(const k in o)delete o[k]};
function index(){
  for(const o of [BEAT,PARTS,VARS,FIXED,CALLS,TEXTS,EPIP])clr(o);
  const add=(o,k,v)=>(o[k]||(o[k]=[])).push(v);
  for(const own in LN){const l=LN[own]||{};
    for(const b0 of arr(l.beats)){const b=Object.assign({},b0,{k:b0.k||own,own});BEAT[b.id]=b;
      if(b.in){add(PARTS,b.in,b);continue}
      if(b.var)add(VARS,b.var,b);
      if(b.fixed)for(const g of arr(b.leg))for(const wd of arr(b.wd))for(const s of arr(b.slot))add(FIXED,g+"|"+wd+"|"+s,b)}
    for(const c of arr(l.calls))CALLS[c.id]=Object.assign({},c,{k:c.k||own});
    for(const t of arr(l.texts))TEXTS[t.id]=Object.assign({},t,{k:t.k||own})}
  if(EPI)for(const c in EPI.people||{})for(const k in EPI.people[c])EPIP[k]=EPI.people[c][k];
  // Postcards (packs.mjs later): a town person's texts on a later leg, from epi.json, offered like any text.
  for(const k in EPIP)for(const t of arr(EPIP[k].later))if(!TEXTS[t.id])TEXTS[t.id]=Object.assign({},t,{k,later:1});
  laterGhosts();
}
// A postcard's sender whose pack is gone is put back in P from the carried record (name, casting, portraits), so the text
// shows their name and face. Only for someone you met; like a keeper, they are never in town.
function laterGhosts(){
  if(!S)return;
  for(const k in EPIP){const e=EPIP[k];if(!arr(e.later).length||P[k]||!S.pp[k]||!S.pp[k].met)continue;
    const c=Object.keys((EPI&&EPI.people)||{}).find(c=>EPI.people[c][k]===e);
    P[k]=Object.assign({},e.who||{},{id:k,c,away:1,art:{people:e.art}})}
}
// A follower out of their own town speaks and keeps hours from their follow block (tech 2.5, 4.4).
const following=k=>!!(S&&S.pp[k]&&S.pp[k].trav&&P[k]&&P[k].c!==S.c&&EPIP[k]&&EPIP[k].follow);
const linesOf=k=>{if(following(k)){const f=EPIP[k].follow;return Object.assign({},LN[k]||{},{greet:f.greet,chats:f.chats,race:f.race})}return LN[k]||{}};

// ---------- people ----------
// stage: trust under 20 is -1; otherwise bond under 15 is 0, under 35 is 1, under 60 is 2, and 60 or more is 3 (tech 4.5).
const stage=k=>{const p=pp(k);return p.t<20?-1:p.b<15?0:p.b<35?1:p.b<60?2:3};
// Where you stand with someone for what they say and offer: someone who is not speaking to you (a lockout, conseq.js)
// stands where "done with you" does, whatever their trust.
const standK=k=>HOOK.lockOf(k)?-1:stage(k);
// How many pushes of one kind (a joke, a flirt, a treat, ...) have been made at someone today: p.rx is {dn, n:{kind:
// count}}, counted by conseq.js as each is made.
const rxN=(k,kind)=>{const x=S&&S.pp[k]&&S.pp[k].rx;return x&&x.dn===S.dn?x.n[kind]||0:0};
const bond=(k,n)=>{if(P[k]){const p=pp(k);p.b=cl(p.b+n)}};
const trust=(k,n)=>{if(P[k]){const p=pp(k);p.t=cl(p.t+n,0,p.cap)}};
const scar=(k,n,c=10)=>{if(P[k]){const p=pp(k);p.cap=Math.max(40,p.cap-c);p.scar++;trust(k,-n)}};
const rem=(k,t)=>{const m=pp(k).mem;if(m[0]!==t)m.unshift(t);m.length=Math.min(m.length,4)};
const flagSet=f=>{S.f[f]={d:S.dn,r:rnd()}};
const flagOn=f=>S.f[f]!=null;
// The first time you speak with anyone the engine sets <pack>_<id>_met, and a two-casting person's casting locks (tech 4.5).
function meet(k){
  if(!P[k])return;const p=pp(k);
  if(!p.met){p.met=1;flagSet(P[k].c+"_"+k+"_met");if(P[k].cast&&!S.cast[k])S.cast[k]=HOOK.castOf(k)}
  p.seen=S.dn;
}
const cast0=k=>S.cast[k]||(P[k]&&P[k].cast?(S.me.eye==="men"?"m":S.me.eye==="women"?"w":P[k].cast.design):null);
// Ties carry gossip between people (people.json ties); a tie to someone out of town counts a tenth (tech 4.5).
function gossip(k,amt,txt){
  for(const [o,w] of Object.entries((P[k]&&P[k].ties)||{})){if(!P[o]||!pp(o).met)continue;const d=amt*w*(HOOK.inTown(o)?1:.1);
    bond(o,d*.5);trust(o,d*.4);if(txt&&Math.abs(d)>=3)rem(o,"Heard "+txt)}
}
// Skill levels from experience (tour.json rules.skills.xp).
const lvl=s=>arr(((T.rules||{}).skills||{}).xp||[30,80,150,250,400]).filter(x=>(S.sk[s]||0)>=x).length;
const xp=(s,n=1)=>{const a=lvl(s);S.sk[s]=(S.sk[s]||0)+n;if(lvl(s)>a)log("Your "+s+" went up to level "+lvl(s)+".")};
// The two rivals' records (and any other rival a pack names): grudge, respect and head-to-head.
const rvOf=k=>S.rv[k]||(S.rv[k]={g:0,r:0,h2h:[0,0]});
// Who has a claim on you: seeing, together, all in, a fling, far away (states 2, 3, 5, 6, 7). K3 owns the real rule.
const CLAIM=[2,3,5,6,7];
const claimOf=k=>!!S.pp[k]&&CLAIM.includes(S.pp[k].st);
const claims=()=>Object.keys(S.pp).filter(claimOf);
const STYLEJ={secure:.7,anxious:1.5,avoidant:1,volatile:1.3};
const jlx=k=>STYLEJ[P[k]&&P[k].style]||1;

// ---------- the calendar in conditions ----------
const isUS=c=>{const ct=PK[c]&&PK[c].city&&PK[c].city.country;return ct?/^(usa|us|u\.s\.|united states)/i.test(ct):["dab","hav"].includes(c)};
// A leg rule: leg ids, or the groups home, road, abroad and usroad (bible 1.11).
function legIn(v,g=leg()){
  if(!g)return false;
  return arr(v).some(x=>x===g.id||(x==="home"&&g.c==="mia"&&g.kind!=="epi")||(x==="road"&&g.kind==="race"&&g.c!=="mia")
    ||(x==="abroad"&&g.kind==="race"&&g.c!=="mia"&&!isUS(g.c))||(x==="usroad"&&g.kind==="race"&&g.c!=="mia"&&isUS(g.c)));
}
const legIdx=id=>legs().findIndex(g=>g.id===id);
const resNow=()=>S.res[S.leg]||{};
const tab=()=>S.tab||{};
const has=(list,v)=>arr(v).every(x=>arr(list).includes(x));
const rng=(n,v)=>Array.isArray(v)?n>=v[0]&&n<=v[1]:n===v;

// ---------- WHEN: the condition vocabulary (tech 2.7) ----------
// Each entry is (value, k, p) => true or false, where k is the line's owner and p their record (null for nobody). Every key
// is total: a missing person or record is false. A package replaces an entry to give it its real rule.
const pk_=(k,f)=>!!P[k]&&f(pp(k));
const WHEN={
  // kept from the city
  st:(v,k)=>!!P[k]&&stage(k)>=v, stx:(v,k)=>!!P[k]&&stage(k)<=v,
  b:(v,k)=>pk_(k,p=>p.b>=v), bx:(v,k)=>pk_(k,p=>p.b<=v), t:(v,k)=>pk_(k,p=>p.t>=v), tx:(v,k)=>pk_(k,p=>p.t<=v),
  know:(v,k)=>pk_(k,p=>p.know>=v), mood:(v,k)=>pk_(k,p=>inr(p.mood,v)), cash:v=>S.cash>=v, pmood:v=>S.mood>=v,
  flag:v=>arr(v).every(flagOn), noflag:v=>!arr(v).some(flagOn),
  since:v=>Object.entries(v).every(([f,d])=>flagOn(f)&&S.dn-S.f[f].d>=d),
  met:v=>arr(v).every(x=>!!P[x]&&!!S.pp[x]&&S.pp[x].met), notmet:v=>!arr(v).some(x=>S.pp[x]&&S.pp[x].met),
  with:v=>arr(v).every(x=>!!P[x]&&HOOK.where(x)===S.at),
  seen:v=>arr(v).every(x=>S.bt[x]!=null), notseen:v=>!arr(v).some(x=>S.bt[x]!=null),
  lvl:v=>Object.entries(v).every(([s,n])=>lvl(s)>=n),
  sto:v=>Object.entries(v).every(([o,n])=>!!P[o]&&!!S.pp[o]&&S.pp[o].met&&stage(o)>=n),
  stox:v=>Object.entries(v).every(([o,n])=>!S.pp[o]||!S.pp[o].met||stage(o)<=n),
  romo:v=>Object.entries(v).every(([o,x])=>!!S.pp[o]&&inr(S.pp[o].st,x)),
  hap:v=>!!S.hap&&S.hap.dn===S.dn&&inr(S.hap.id,v), chance:v=>r()<v,
  // calendar
  leg:v=>legIn(v), legx:v=>S.li<=legIdx(v), rnd:v=>rnd()>=v, rndx:v=>rnd()<=v, c:v=>inr(S.c,v),
  wd:v=>inr(wdNow(),v), slot:v=>inr(slotId(S.sl),v), dow:v=>inr(dow(),v), day:v=>S.dn>=v, dayx:v=>S.dn<=v,
  at:v=>arr(v).some(x=>x===S.at||HOOK.resolve(x)===S.at), ph:v=>inr(phase(),v),
  road:v=>legIn("road")===v, home:v=>(S.c==="mia")===v, visited:v=>has(S.visited,v),
  sincer:v=>Object.entries(v).every(([f,n])=>flagOn(f)&&rnd()-S.f[f].r>=n),
  // the person (k)
  sp:(v,k)=>pk_(k,p=>p.sp>=v), spx:(v,k)=>pk_(k,p=>p.sp<=v), jl:(v,k)=>pk_(k,p=>p.jl>=v), jlx:(v,k)=>pk_(k,p=>p.jl<=v),
  wo:(v,k)=>pk_(k,p=>p.wo>=v), wox:(v,k)=>pk_(k,p=>p.wo<=v), rom:(v,k)=>pk_(k,p=>inr(p.st,v)),
  claim:(v,k)=>!!P[k]&&claimOf(k)===v, excl:(v,k)=>pk_(k,p=>!!p.excl===v), hid:(v,k)=>pk_(k,p=>!!p.hid===v),
  trav:(v,k)=>pk_(k,p=>!!p.trav===v), taken:(v,k)=>pk_(k,p=>!!p.taken===v),
  here:(v,k)=>!!P[k]&&!!HOOK.inTown(k)===v, saw:(v,k)=>!!P[k]&&arr(resNow().saw).includes(k)===v,
  sec:(v,k)=>S.sec.some(s=>s.k===k&&!s.out&&s.w>=v), secfrom:(v,k)=>S.sec.some(s=>(s.o===k||s.o==="*")&&s.k!==k&&!s.out&&s.w>=v),
  lied:(v,k)=>pk_(k,p=>p.lied>=v), told:(v,k)=>pk_(k,p=>!!p.told===v),
  bidr:(v,k)=>pk_(k,p=>(p.bid[0]?p.bid[1]/p.bid[0]:1)>=v), cxa:(v,k)=>pk_(k,p=>p.cx<0||S.dn-p.cx>=v),
  // Written ultimatums only: a demand (a row with kind, conseq.js) is read by ultopen.
  ult:(v,k)=>S.ult.some(u=>u.k===k&&!u.kind&&!u.done&&(v===true||u.id===v))===(v!==false),
  ultdue:(v,k)=>S.ult.some(u=>u.k===k&&!u.kind&&!u.done&&u.due===S.dn)===v,
  style:(v,k)=>!!P[k]&&inr(P[k].style,v), dz:(v,k)=>!!P[k]&&inr(P[k].dz,v),
  promise:(v,k)=>pk_(k,p=>!!p.prom&&p.prom.r===rnd()&&p.prom.ok===v),
  cast:(v,k)=>!!P[k]&&inr(HOOK.castOf(k),v),
  // other people
  spo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].sp>=n), jlo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].jl>=n),
  woo:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].wo>=n),
  // Added 1 Dec 2026 (tech 2.7): another person's trust at least n ({rafael:40}), the condition twin of the tk effect.
  tk:v=>Object.entries(v).every(([o,n])=>!!S.pp[o]&&S.pp[o].t>=n),
  // Added 1 Dec 2026 (tech 2.7): at least n dates played with each person named ({ari:3}). dc counts every date played;
  // an older save has only dv, the distinct dates seen, which is a floor.
  dates:v=>Object.entries(v).every(([o,n])=>{const p=S.pp[o];return !!p&&Math.max(p.dc||0,arr(p.dv).length)>=n}),
  // Added 1 Dec 2026 (tech 2.7): you have fitted a part (an id from rules.parts, or a list: any of them), or none of them;
  // your ski is impounded right now (law.js sets S.impound at a pinch; it ends with the leg).
  part:v=>arr(v).some(x=>S.parts.includes(x)), nopart:v=>!arr(v).some(x=>S.parts.includes(x)),
  impound:v=>!!S.impound===v,
  // Added 1 Dec 2026 (tech 2.7): at least n chats had with each person named ({marlo:2}); a chat plays once, so p.cs (the
  // chats had) is the count.
  chats:v=>Object.entries(v).every(([o,n])=>{const p=S.pp[o];return !!p&&arr(p.cs).length>=n}),
  // A love secret about you has leaked (love.js leakNow marks it with via; a confession is not a leak): true for any,
  // false for none, or a person id for one that reached that person (kept from them, or from everyone with a claim).
  // leakd: a love secret has leaked. true or false for any; a person id for a secret involving that person (whoever it
  // reached); {to:id} for one that reached that person (head writer, Dec 1).
  leakd:v=>{const L=S.sec.filter(s=>s.via&&s.kind==="love");if(v===false)return !L.length;if(v===true)return L.length>0;
    if(v&&typeof v==="object"){const o=v.to;return L.some(s=>s.o===o||(s.o==="*"&&s.k!==o))}return L.some(s=>s.k===v)},
  romany:v=>Object.values(S.pp).some(p=>inr(p.st,v)), romn:v=>claims().length>=v, romnx:v=>claims().length<=v,
  // the player and the world
  en:v=>S.en>=v, adr:v=>(S.adr>0)===v, sober:v=>!S.drunk===v, hung:v=>!!S.hung===v, lodge:v=>inr(S.lodge,v),
  dirty:v=>S.dirty>=v, debt:v=>v===true?S.debt.boyd>0||S.debt.fav>0:v===false?!(S.debt.boyd>0||S.debt.fav>0):S.debt.boyd>=v,
  roofp:v=>S.roof>=v, heat:v=>heatNow()>=v, heatx:v=>heatNow()<=v, bars:v=>lightBars()>=v, barsx:v=>lightBars()<=v,
  desc:v=>!!S.desc===v, case:v=>S.case>=v, casex:v=>S.case<=v, fol:v=>S.fol>=v, mrep:v=>S.mus.rep>=v, shows:v=>S.mus.shows.length>=v,
  spm:v=>S.spm>=v, spon:v=>v===true?Object.keys(S.spon).length>0:arr(v).some(x=>!!S.spon[x]),
  nospon:v=>v===true?!Object.keys(S.spon).length:!arr(v).some(x=>!!S.spon[x]),
  card:v=>has(S.cards,v), side:v=>inr(S.side,v), keep:v=>has(S.keeps,v), quinnhold:v=>!!S.qhold===v,
  // racing: from S.res (this leg's weekend record, filled by race.js), S.rv and S.tab (the series, cached from HS)
  raced:v=>!!resNow().done===v,
  res:v=>{const x=resNow();if(!x.done)return false;return (v.band==null||inr(x.band,v.band))&&(v.p==null||x.p>=v.p)&&(v.px==null||x.p<=v.px)
    &&(v.crash==null||!!x.crash===!!v.crash)&&(v.rescue==null||(typeof v.rescue==="number"?(x.rescue||0)>=v.rescue:!!x.rescue===v.rescue))},
  m1:v=>{const x=resNow().m1;return !!x&&(v.p==null||x.p>=v.p)&&(v.px==null||x.p<=v.px)},
  rm1:v=>{const x=(resNow().m1||{}).rv||{};return Object.entries(v).every(([o,q])=>x[o]!=null&&rng(x[o],q))},
  rdnf1:v=>arr(v).every(o=>arr((resNow().m1||{}).rdnf).includes(o)),
  // ["nico","camille"]: this weekend's result has the first ahead of the second ("you" is the player). race.js (K5) fills
  // resNow().rv with each rival's weekend place; until then, or with either place missing, it is false.
  rr:v=>{const x=resNow();if(!x.done||!Array.isArray(v)||v.length!==2)return false;const at=o=>o==="you"?x.p:(x.rv||{})[o];
    const a=at(v[0]),b=at(v[1]);return a!=null&&b!=null&&a<b},
  last:v=>tab().last>=v, lastx:v=>tab().last!=null&&tab().last<=v, lastdnf:v=>(tab().lastBand==="dnf")===v,
  ahead:v=>has(resNow().ahead,v), behind:v=>has(resNow().behind,v), mahead:v=>has(resNow().mahead,v), mbehind:v=>has(resNow().mbehind,v),
  contact:v=>has(resNow().contact,v), holeshot:v=>!!resNow().holeshot===v,
  pos:v=>tab().pos>=v, posx:v=>!!tab().pos&&tab().pos<=v, stand:v=>!!tab().pos&&tab().pos<=v,
  gap:v=>tab().gap>=v, gapx:v=>tab().gap!=null&&tab().gap<=v, lead:v=>!!tab().lead===v, alive:v=>(tab().alive!==false)===v,
  wins:v=>(tab().wins||0)>=v, pods:v=>(tab().pods||0)>=v, streak:v=>(tab().streak||0)>=v, qual:v=>resNow().qual!=null&&resNow().qual<=v,
  rpos:v=>Object.entries(v).every(([o,n])=>((tab().rpos||{})[o]||0)>=n), rposx:v=>Object.entries(v).every(([o,n])=>{const x=(tab().rpos||{})[o];return x!=null&&x<=n}),
  // The Desert Crown's standings at Havasu (two motos on R9 wd4): race.js keeps each rider's Crown place in res.R9.crown.
  crownp:v=>Object.entries(v).every(([o,n])=>{const x=((S.res&&S.res.R9&&S.res.R9.crown)||{})[o];return x!=null&&x<=n}),
  rres:v=>Object.entries(v).every(([o,b])=>inr((resNow().rres||{})[o],b)),
  grudge:v=>Object.entries(v).every(([o,n])=>rvOf(o).g>=n), respect:v=>Object.entries(v).every(([o,n])=>rvOf(o).r>=n),
  h2h:v=>Object.entries(v).every(([o,q])=>rvOf(o).h2h[0]>=q[0]&&rvOf(o).h2h[1]>=q[1]),
  throw:v=>!!S.band&&inr(S.band.verdict,v), crown:v=>inr(resNow().crown,v), plate:v=>inr(resNow().plate,v),
  champ:v=>!!tab().champ===v, wear:v=>S.wear>=v, wearx:v=>S.wear<=v,
  // an id, a list, or null for nobody: arr(null) is empty, so null is wrapped by hand
  luckk:v=>(v===null?[null]:arr(v)).includes(resNow().luckk==null?null:resNow().luckk),
  podk:v=>(v===null?[null]:arr(v)).includes(resNow().podk==null?null:resNow().podk),
};
function whenOk(k,w){
  if(!w)return true;
  for(const c in w){const f=WHEN[c];if(!f||!f(w[c],k,P[k]?pp(k):null))return false}
  return true;
}

// ---------- FX: the effect vocabulary (tech 2.8) ----------
// Each entry is (value, k, p) => nothing, k the line's owner and p their record (null for nobody). Time passing (slots,
// sleep) waits until the scene is over (clock.js ADV). The stand-ins for later systems record the effect in S and, where
// nothing yet plays it, say so in the log in brackets.
const note=t=>log("("+t+")");
const each=(v,f)=>{for(const o in v)if(P[o])f(o,v[o],pp(o))};
const FX={
  // kept from the city
  b:(v,k)=>bond(k,v), t:(v,k)=>trust(k,v), scar:(v,k)=>Array.isArray(v)?scar(k,v[0],v[1]):scar(k,v),
  bk:v=>each(v,(o,n)=>bond(o,n)), tk:v=>each(v,(o,n)=>trust(o,n)),
  cash:v=>{S.cash=Math.max(0,S.cash+v)},
  mood:(v,k,p)=>{if(typeof v==="number")S.mood=cl(S.mood+v);else if(p)p.mood=v},
  pmood:(v,k,p)=>{if(typeof v==="number")S.mood=cl(S.mood+v);else if(p)p.mood=v},
  en:v=>{S.en=cl(S.en+v)},
  flag:v=>{for(const f of arr(v))flagSet(f)}, unflag:v=>{for(const f of arr(v))delete S.f[f]},
  mem:(v,k)=>{if(P[k])rem(k,v)}, memk:v=>each(v,(o,t)=>rem(o,t)),
  gossip:(v,k)=>{if(P[k])gossip(k,v[0],v[1])},
  xp:v=>{for(const [s,n] of Object.entries(typeof v==="string"?{[v]:5}:v))xp(s,n)},
  log:v=>log(v), news:v=>{S.news.push({x:v,dn:S.dn})}, did:v=>promiseKept(v),
  meet:v=>{for(const x of arr(v))meet(x)},
  heat:v=>{S.heat=cl(S.heat+v);if(v>0)note("Heat +"+v)},
  // love (K3 love.js owns the rules: tones, styles, gates, leaks)
  sp:(v,k,p)=>{if(p)p.sp=cl(p.sp+v*(S.adr>0&&v>0?1.5:1))}, jl:(v,k,p)=>{if(p)p.jl=cl(p.jl+v*(v>0?jlx(k):1))}, wo:(v,k,p)=>{if(p)p.wo=cl(p.wo+v)},
  spk:v=>each(v,(o,n,q)=>{q.sp=cl(q.sp+n)}), jlk:v=>each(v,(o,n,q)=>{q.jl=cl(q.jl+n*(n>0?jlx(o):1))}), wok:v=>each(v,(o,n,q)=>{q.wo=cl(q.wo+n)}),
  rom:(v,k,p)=>{if(p)p.st=v}, romk:v=>each(v,(o,s,q)=>{q.st=s}),
  excl:(v,k,p)=>{if(p)p.excl=v?1:0}, hid:(v,k,p)=>{if(p)p.hid=v?1:0},
  trav:(v,k,p)=>{if(!p)return;if(v&&S.trav&&S.trav!==k){note(whoName(S.trav)+" already travels with you");return}p.trav=v?1:0;S.trav=v?k:(S.trav===k?"":S.trav)},
  secret:(v,k)=>{if(v[0]==="told"){const s=S.sec[S.toldi];if(s)s.w+=v[1];return}
    S.sec.push({k,o:v[0],w:v[1],kind:v[2]||"love",day:S.dn,src:[]})},
  reveal:(v,k)=>{for(const s of S.sec)if(!s.out&&(s.o===k||s.o==="*"))s.out=1;note("A confession to "+(P[k]?P[k].n:"someone"))},
  leak:(v,k)=>{const i=v==="told"?S.toldi:S.sec.findIndex(s=>s.k===k&&!s.out);if(i!=null&&i>=0&&S.sec[i]){S.sec[i].out=1;pq("leak:"+i)}},
  jlall:(v,k)=>{for(const o of claims())if(o!==k)FX.jl(v,o,pp(o))},
  know:(v,k,p)=>{if(p)p.know=Math.max(p.know,v)},
  lie:(v,k,p)=>{if(!p)return;p.lied+=typeof v==="number"?v:1;for(const s of S.sec)if(!s.out&&(s.o===k||s.o==="*"))s.w=Math.round(s.w*1.5)},
  told:(v,k,p)=>{if(!p)return;p.told=1;S.sec.push({k,o:"*",w:0,kind:"love",day:S.dn,src:["told"]});S.toldi=S.sec.length-1},
  fly:(v,k)=>{if(!P[k])return;const i=v==="now"?S.li:legs().findIndex((g,j)=>j>S.li&&g.kind==="race"),g=legs()[i];
    if(g){const d=Math.max(S.dn,legStart(g)+3);S.fly[k]={leg:g.id,from:d,to:legEndDn(g)};note(P[k].n+" flies out to you")}},
  call:(v,k)=>{const c={leg:null,wd:null,slot:null,id:null,vc:false};
    for(const x of arr(v)){if(typeof x==="boolean")c.vc=x;else if(typeof x==="number")c.wd=x;else if(slotIdx(x)>=0)c.slot=x;else if(legIdx(x)>=0)c.leg=x;else c.id=x}
    if(c.id)S.calls.push(Object.assign(c,{leg:c.leg||S.leg,k}))},
  text:v=>{for(const id of arr(v))if(!S.inbox.some(m=>m.id===id))S.inbox.push({id,d:S.dn})},
  cx:(v,k,p)=>{if(p)p.cx=S.dn},
  promise:(v,k,p)=>{if(p)p.prom={id:v,r:rnd(),ok:null}},
  ult:(v,k,p)=>{if(!p)return;S.ult.push({k,id:v[0],due:S.dn+(v[1]||3),done:0});p.ult=v[0]},
  adr:v=>{S.adr=typeof v==="number"?v:4},
  pair:v=>{(S.pairs||(S.pairs=[])).push(v)},
  epi:(v,k,p)=>{if(p)p.epi=v},
  keep:v=>{for(const x of arr(v))if(!S.keeps.includes(x))S.keeps.push(x)},
  // time and place
  slots:v=>{ADV.n+=v}, sleep:v=>{if(v)ADV.sleep=1},
  go:v=>{const x=HOOK.resolve(v);if(x)S.at=x},
  cue:v=>{for(const id of arr(v))pq("beat:"+id)},
  skip:()=>{S.skipr=rnd()+1;note("The next round is given up; race.js books it through the racing")},
  forfeit:()=>{S.forfeit=S.leg;note("The next moto is given up; race.js books it")},
  // money (K6 money.js)
  dirty:v=>{S.dirty=Math.max(0,S.dirty+v)},
  // {boyd:n} adds n dollars (negative pays down), {boyd:"favour"} a favour owed, {boyd:"clear"} clears the dollars and the
  // favours owed to that person (Boyd's favours are S.debt.fav; anyone else's S.fav[w]). money.js (K6) keeps the same rule.
  debt:v=>{for(const [w,n] of Object.entries(v)){
    if(n==="clear"){if(w==="boyd"){S.debt.boyd=0;S.debt.fav=0;S.debt.since=null}else{S.debt[w]=0;if(S.fav)delete S.fav[w]}continue}
    if(w==="boyd"){if(n==="favour")S.debt.fav++;else{S.debt.boyd=Math.max(0,S.debt.boyd+n);if(S.debt.since==null&&n>0)S.debt.since=S.dn}}else S.debt[w]=Math.max(0,(S.debt[w]||0)+n)}},
  roof:v=>{const n=Math.min(S.cash,v);S.cash-=n;S.roof+=n},
  claim:v=>{S.claims.push(v)},
  // the law (K6 law.js)
  lheat:v=>{S.lheat[S.c]=cl((S.lheat[S.c]||0)+v)}, case:v=>{S.case=cl(S.case+v)},
  desc:v=>{S.desc=v?{hull:S.me.liv.hull,trim:S.me.liv.trim,num:S.me.num,seen:[],dn:S.dn}:null},
  pinch:()=>pq("pinch"),
  run:v=>{S.runs.push({id:v,dn:S.dn});note("A run, "+v+": law.js plays it through the racing")},
  // fame, music, sponsors (K6)
  fol:v=>{S.fol=Math.max(0,S.fol+v)},
  clip:v=>{S.clip={q:v[0],cap:v[1],heat:v[2]||0,who:v[3]||null,dn:S.dn};S.clips.push(S.clip)},
  post:()=>{if(!S.clip)return;S.fol+=Math.round(250*(S.clip.q||1));S.clip.posted=S.dn;S.clip=null},
  spm:v=>{S.spm=cl(S.spm+v)}, spon:v=>{S.spon[v]={dn:S.dn}}, unspon:v=>{delete S.spon[v]},
  mrep:v=>{S.mus.rep=cl(S.mus.rep+v)}, track:v=>{S.mus.tracks.push(Object.assign({dn:S.dn},v))},
  show:v=>{S.mus.shows.push(v)}, press:v=>{S.press.push({id:v,dn:S.dn})},
  // racing (K5 race.js and rivals.js; edge and rform are clamped when the moto opens)
  edge:(v,k)=>{S.edge.push(Object.assign({src:k||"",leg:S.leg},v))},
  rform:v=>{for(const [o,f] of Object.entries(v))S.rform[o]=Object.assign(S.rform[o]||{},f)},
  fear:v=>{Object.assign(S.fear,v)},
  grudge:v=>{for(const [o,n] of Object.entries(v)){const x=rvOf(o);x.g=cl(x.g+n)}},
  respect:v=>{for(const [o,n] of Object.entries(v)){const x=rvOf(o);x.r=cl(x.r+n)}},
  wear:v=>{S.wear=cl(S.wear+v)}, fix:()=>{S.wear=0},
  part:v=>{if(!S.parts.includes(v))S.parts.push(v)},
  holder:v=>{S.holder=v}, card:v=>{for(const x of arr(v))if(!S.cards.includes(x))S.cards.push(x)}, side:v=>{S.side=v;flagSet("tr_side_"+v)},
  band:v=>{S.band=Object.assign({leg:S.leg,dn:S.dn,verdict:null},v)},
  bet:v=>{S.bets.push(Object.assign({leg:S.leg,dn:S.dn},v))},
  qualdrop:()=>{S.qualdrop=S.leg}, rental:v=>{S.rental=v?1:0},
  ride:v=>HOOK.ride(v),
};
function fxDo(k,fx){
  if(!fx)return;
  if(P[k])meet(k);
  // Effects that give (card, part, keep, flag and the rest) apply before effects that start something (run, ride, show,
  // cue), whatever order the keys are written in, so what was given is in hand when it starts: tamsin_lights'
  // card:"hav_card_lights" is held when run:"hav_r_bag" builds its tiles. Otherwise the written order holds.
  const keys=Object.keys(fx),last=keys.filter(c=>FX_LAST.has(c));
  for(const c of [...keys.filter(c=>!FX_LAST.has(c)),...last]){const f=FX[c];if(f)f(fx[c],k,P[k]?pp(k):null);else note("Unknown effect "+c);if(S.over)return}
}
const FX_LAST=new Set(["run","ride","show","cue"]);

// ---------- choices ----------
// A written choice as a dialog button: [label, what it does, disabled], or null when it is a ♥ choice that cannot be
// offered now (hidden, never shown disabled). cost is clean money, dcost dirty; need is a condition; odds make it a roll
// ({base, lvl:{skill: per level}, b, t: per point}) with win and lose branches. A branch is {fx, r, then}. pre runs first,
// so a scene is marked used only once a choice is made; after runs at the very end, once any then panels are over.
// A choice that costs nothing never depends on what is in your pocket, so there is always a way out of a scene.
const needOk=c=>(!c.cost||S.cash>=c.cost)&&(!c.dcost||S.dirty>=c.dcost)&&(typeof c.need!=="object"||whenOk(c._k,c.need));
const whoName=k=>P[k]?P[k].n:String(k).replace(/^./,x=>x.toUpperCase());
function heartOk0(k,c){
  const q=P[k];if(!q||!q.rom||q.young||(q.age!=null&&q.age<25)||arr(q.shield).includes("romance"))return false;
  if(q.lock&&!whenOk(k,q.lock))return false;
  return !(S.hearts.dn===S.dn&&S.hearts.n>=3);
}
// What a tone does: a loved tone warms spark, a hated one cools it, even while a lock hides the ♥ choices (tech 4.6).
function tone0(k,tone){const q=P[k];if(!q||!q.tones||!tone)return;
  if(arr(q.tones.love).includes(tone))FX.sp(5,k,pp(k));else if(arr(q.tones.hate).includes(tone))FX.sp(-3,k,pp(k))}
function choiceOf(k,c,title,after,pre){
  c=Object.assign({_k:k},c);
  if(c.heart&&!HOOK.heartOk(k,c))return null;
  // A choice whose need (a condition) fails is hidden, unless it carries why: then it shows disabled with the reason.
  const needFail=typeof c.need==="object"&&c.need&&!whenOk(k,c.need);
  if(needFail&&!c.why)return null;
  // A shop choice that gives a part you have already fitted (fx.part) is hidden: buying it again would do nothing.
  if(c.fx&&typeof c.fx.part==="string"&&S.parts.includes(c.fx.part))return null;
  const lab=HOOK.tok(c.t,k)+(c.heart?" ♥":"")+(c.cost?" · "+$$(c.cost):"")+(c.dcost?" · "+$$(c.dcost)+" dirty":"")+(needFail&&c.why?" ("+HOOK.tok(c.why,k)+")":"");
  return [lab,()=>{
    // love.js (K3) records which choice this tap made, so a secret it creates knows whether it was a night.
    if(HOOK.chosen)HOOK.chosen(k,c);
    if(pre)pre();
    if(c.cost)S.cash-=c.cost;if(c.dcost)S.dirty-=c.dcost;
    if(c.drink)S.drunk=1;
    if(c.heart){if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++}
    if(c.tone)HOOK.tone(k,c.tone);
    let br=c;
    if(c.odds){const o=c.odds,p=P[k]?pp(k):null;let x=o.base!=null?o.base:.5;
      for(const [s,v] of Object.entries(o.lvl||{}))x+=v*lvl(s);if(o.b&&p)x+=o.b*p.b;if(o.t&&p)x+=o.t*p.t;
      br=r()<Math.min(.95,x)?c.win||{}:c.lose||{}}
    fxDo(k,br.fx);if(S.over)return;
    if(S.owed){S.owed.n=ADV.n;S.owed.sleep=ADV.sleep;save()}
    if(br.r)log(br.r);
    if(c.remember)log(whoName(c.remember)+" will remember that.");
    if(br.then&&br.then.length)cut(title,br.then,[["Go on",()=>after&&after()]],{k,src:(c.t||"")+":then"});
    else if(after)after();
  },!needOk(c)];
}
const choices=(k,list,title,after,pre)=>arr(list).map(c=>choiceOf(k,c,title,after,pre)).filter(Boolean);

// ---------- greetings and the talk menu ----------
// Going up to someone plays their greeting as one panel (a line for where you stand with them and how their day is going,
// never the same one twice running), then the menu: up to two chats you have not had, listen, joke, flirt (♥), a treat,
// a date where one can be had, and live lines once K8 lands. Talking uses the slot; leaving at once does not.
//
// The menu's pushes can be refused (HOOK.resist, conseq.js): a joke, a flirt, a treat or a date asked of someone who is
// cold, who hates the tone, whose gate you are under or who has had enough today is a shut-down, not a line. Someone who
// is not speaking to you turns away with one cold line; that is no contact, and their menu holds only the ways back.
function greetOf(k){
  const p=pp(k),g=linesOf(k).greet||{},st=standK(k),m=p.mood,
    pool0=(g[st]||{})[m]||(g[st]||{})[m==="cold"?"down":"flat"]||[],
    pool=arr(pool0).filter(x=>typeof x==="string"||((!x.at||x.at===S.at||HOOK.resolve(x.at)===S.at)&&whenOk(k,x.when))).map(x=>x.x||x);
  if(!pool.length)return "…";
  let i=Math.floor(r()*pool.length);if(pool.length>1&&i===p.gl)i=(i+1)%pool.length;p.gl=i;return pool[i];
}
function talkTo(k){
  if(!P[k])return;
  meet(k);const p=pp(k),q=P[k],lk=HOOK.lockOf(k),g=greetOf(k);
  if(lk){
    // One cold line (their "done with you" greeting, else how they are when cold), and the day of last contact stays put.
    const pn=g!=="…"?{say:[[k,g]]}:{cap:q.cold||q.n+" looks straight through you."};
    cut(q.n,[Object.assign({bg:S.at,who:[[k,"cold"]]},pn)],talkMenu(k),{src:"greet:"+k,k});return}
  p.cx=S.dn;
  // After the greeting they bring up what has reached them about you: two things at most, each said once (gossip.js),
  // and only as many as fit the caption band with the greeting (cut.js HOOK.fits); the rest wait for the next greeting.
  cut(q.n,[{bg:S.at,who:[[k,p.mood]],say:[[k,g],...HOOK.rumorSay(k,ls=>HOOK.fits([g,...ls])).map(x=>[k,x])]}],talkMenu(k),{src:"greet:"+k,k});
}
function talkMenu(k){
  const p=pp(k),q=P[k],m=[],re=linesOf(k).react||{};
  for(const c of chatsFor(k))m.push([HOOK.tok(c.ask,k),()=>runChat(k,c)]);
  for(const d of dateOpts(k))m.push(d);
  if(HOOK.talk)m.push(["Say something in your own words",()=>HOOK.talk(k)]);
  if(re.listen)m.push(["Listen",()=>react(k,"listen",{b:2,t:1})]);
  if(re.joke)m.push(["Joke",()=>react(k,"joke",{b:1},"funny")]);
  // gate names the love gate (tech 4.6) that love.js applies: flirt here, ask for a date below.
  if(re.flirt&&HOOK.heartOk(k,{heart:true,gate:"flirt"}))m.push(["Flirt ♥",()=>react(k,"flirt",{sp:3},"bold",1)]);
  // One treat a day. A treat that is refused is not charged.
  if(Array.isArray(q.treat)){const [n,c]=q.treat;m.push(["Buy "+n+(c?" · "+$$(c):""),()=>{if(HOOK.resist(k,"treat"))return;
    S.cash-=c||0;fxDo(k,{b:3});log("You buy "+q.n+" "+n+".");afterScene(1)},S.cash<(c||0)||rxN(k,"treat")>0])}
  m.push(["Leave",0]);
  return m;
}
// Conversations for where you stand: one a day per person, st -1 ones only for coming back from "done with you", the ones
// that something has just made possible first, then the closest. Someone who is not speaking to you has only the st -1
// ones, and none at all while the lockout is a ban or has a price of its own: words do not pay that.
function chatsFor(k){
  const p=pp(k),st=standK(k),lk=HOOK.lockOf(k);
  if(p.chat===S.dn||(lk&&(lk.banned||lk.amend)))return [];
  return arr(linesOf(k).chats).filter(c=>!p.cs.includes(c.id)&&(c.st===-1?st<0:st>=(c.st||0))&&st<=(c.stx==null?3:c.stx)&&whenOk(k,c.when))
    .sort((a,b)=>(b.when?1:0)-(a.when?1:0)||(b.st||0)-(a.st||0)).slice(0,2);
}
function runChat(k,c){
  const p=pp(k),t=P[k].n,used=()=>{p.chat=S.dn;if(!p.cs.includes(c.id))p.cs.push(c.id);xp("charm",2)};
  const scene=c.scene||[{bg:S.at,who:[[k,c.mood||p.mood]],say:[[k,c.line]]}];
  const ch=choices(k,c.opts,t,()=>afterScene(1),used);
  cut(t,scene,ch.length?ch:[["Go on",()=>{used();afterScene(1)}]],{src:c.id,k});
}
// Listen, joke and flirt: non-repeating deck from the person's react pools for their mood, with optional live follow-up.
// HOOK.resist is asked first: true means the push was refused and its shut-down has played; "" means it goes ahead but
// lands nothing (the second of its kind today, or a second Listen); null means it lands.
function react(k,kind,fx,tone,heart){
  const res=HOOK.resist(k,kind);if(res)return;
  const lands=res==null;
  const p=pp(k),pools=(linesOf(k).react||{})[kind]||{};
  const norm=list=>arr(list).filter(x=>typeof x==="string"||(x&&whenOk(k,x.when))).map(x=>typeof x==="string"?x:(x&&x.x)||"").filter(Boolean);
  const moodKey=p.mood==="cold"?"down":p.mood;
  const primary=norm(pools[moodKey]||pools.flat);
  const all=[...new Set([...primary,...norm(pools.flat),...norm(pools.up),...norm(pools.down)])];
  const pool=primary.length?primary:all.length?all:["…"];
  const rl=p.rl||(p.rl={}),seen=rl[kind]||(rl[kind]=[]);
  let fresh=pool.filter(x=>!seen.includes(x));
  if(!fresh.length)fresh=all.filter(x=>!seen.includes(x));
  if(!fresh.length){const last=seen[0];seen.length=0;fresh=all.filter(x=>x!==last);if(!fresh.length)fresh=pool}
  const line=pick(fresh);
  const idx=seen.indexOf(line);if(idx>=0)seen.splice(idx,1);
  seen.unshift(line);if(seen.length>Math.max(all.length,6))seen.length=Math.max(all.length,6);
  const apply=()=>{
    if(!lands)return;
    if(heart){if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++}
    fxDo(k,fx);if(tone)HOOK.tone(k,tone);
  };
  const ch=[["Go on",()=>{apply();afterScene(1)}]];
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.unshift(["Reply in your own words",()=>{apply();HOOK.talk(k,{seed:line,owe:1})}]);
  }
  cut(P[k].n,[{bg:S.at,who:[[k,p.mood]],say:[[k,line]]}],ch,{src:kind+":"+k,k});
}

// ---------- beats ----------
// A beat plays at its leg, day and slot (fixed: at the start of the slot, filling a seam), waits at a place (at) as an
// action with its label, or comes to you (ev). once is the default; rep:"day" or rep:"leg" lets it play again.
function seenB(b){const x=S.bt[b.id];if(x==null||b.once===false)return false;
  return b.rep==="day"?x.d===S.dn:b.rep==="leg"?x.l===S.leg:true}
const markB=id=>{S.bt[id]={d:S.dn,l:S.leg}};
const timeOk=b=>(b.leg==null||legIn(b.leg))&&(b.wd==null||inr(wdNow(),b.wd))&&(b.slot==null||inr(slotId(S.sl),b.slot));
// o.rolled: the beat was already picked with its when (a chance rolled once there), so chance is not rolled again.
const noChance=w=>{if(!w||w.chance==null)return w;const x=Object.assign({},w);delete x.chance;return x};
const beatLive=(b,o={})=>!!b&&!seenB(b)&&(o.any||timeOk(b))&&whenOk(b.k,o.rolled?noChance(b.when):b.when);
// A var group plays one member: the first by pri (highest first), then file order, whose when holds. Once one has played
// the whole group is done. A group gate (vgate, the same when on every member that carries one) is read first: when it
// fails no member plays and the slot is free. stat ignores it, as it ignores every condition.
function varPick(name,o={}){
  const ms=VARS[name]||[];
  if(ms.some(m=>S.bt[m.id]!=null&&seenB(m)))return null;
  const gm=ms.find(m=>m.vgate);if(gm&&!o.stat&&!whenOk(gm.k,gm.vgate))return null;
  return ms.map((m,i)=>[m,i]).sort((a,b)=>(b[0].pri||0)-(a[0].pri||0)||a[1]-b[1]).map(x=>x[0]).find(m=>o.stat?true:beatLive(m,o))||null;
}
// Picks what plays among beats offered together: singles as they are, each var group resolved once.
function beatPick(list,o={}){
  const out=[],done=new Set();
  for(const b of list){
    if(b.var){if(done.has(b.var))continue;done.add(b.var);const m=varPick(b.var,o);if(m)out.push(m)}
    else if(o.stat?!seenB(b):beatLive(b,o))out.push(b)}
  return out;
}
// The fixed beat at a slot of a leg, or null. stat (for "Skip to …") ignores conditions, so the label never depends on
// what may change before then.
const fixedBeat=(legId,wd,s,stat)=>beatPick(FIXED[legId+"|"+wd+"|"+s]||[],{stat})[0]||null;
// A host's live parts: their panels are spliced in after the host's and their choices (up to two each) join the host's set.
// A var group's members share their name's parts.
// A part's in may name its var group's id or any member: it joins whichever member plays.
const partsOf=b=>{const ids=b.var?[b.var,...(VARS[b.var]||[]).map(m=>m.id)]:[b.id];
  return [...new Set(ids.flatMap(i=>PARTS[i]||[]))].filter(x=>!seenB(x)&&whenOk(x.k,x.when))};
// One level of nesting: a part (or a hub conversation) may host parts of its own. A host's scene is each live part followed
// by that part's live parts; a part played as a hub conversation brings its own. A nested part plays only inside its
// parent part, so never when the parent did not, and never on its own (cueChain and EV.beat refuse any beat with in).
const sceneParts=b=>b.hub?[]:partsOf(b).flatMap(x=>b.in?[x]:[x,...partsOf(x)]);
// Plays a beat as a cutscene. o.done ends a fixed item; o.free means it uses no slot (a beat that came to you); otherwise
// it uses the slot it was played in. The beat (its parts, and its var group) is marked seen once a choice is made.
function playBeat(b,o={}){
  if(typeof b==="string")b=BEAT[b];if(!b)return;
  // Cues this beat queues (fx cue) play right after it, back to back in the same slot, before its own ending (the slot
  // passing, or a fixed item's done): no slot, recap or call comes between (the finale: hav_res cues hav_shore, which cues
  // enddock). pend0 is what was waiting before, so only this beat's own cues are taken.
  const pend0=new Set(S.pend);
  const k=P[b.k]?b.k:null,t=HOOK.tok(b.title||b.label||(k?P[k].n:""),k),parts=sceneParts(b);
  if(k)meet(k);
  const used=()=>{if(o.key&&S.bt[o.key]==null){S.bt[o.key]={d:S.dn,l:S.leg};S.owed={key:o.key,n:0,sleep:0}}
    if(S.bt[b.id]!=null&&seenB(b))return;markB(b.id);for(const x of parts)markB(x.id);
    if(b.var)for(const m of VARS[b.var]||[])if(S.bt[m.id]==null)markB(m.id);
    if(b.cost)S.cash-=b.cost;if(b.fx)fxDo(k,b.fx);
    // A part's own cost and fx apply as it plays, as its owner's (camille_camp sets camille_saw on the part).
    for(const x of parts){if(x.cost)S.cash-=x.cost;if(x.fx)fxDo(P[x.k]?x.k:null,x.fx)}};
  const fin=()=>{if(o.done)o.done();else afterScene(o.free?0:1)};
  const after=()=>{const ids=[];S.pend=S.pend.filter(e=>{const m=/^beat:(.+)$/.exec(e);if(m&&!pend0.has(e)){ids.push(m[1]);return false}return true});cueChain(ids,fin)};
  const scene=[...arr(b.scene).map(pn=>Object.assign({_k:k},pn)),...parts.flatMap(x=>arr(x.scene).map(pn=>Object.assign({_k:x.k},pn)))];
  const ch=[...choices(k,b.ch,t,after,used),...parts.flatMap(x=>choices(x.k,x.ch,t,after,used).slice(0,2))];
  cut(t,scene,ch.length?ch:[["Go on",()=>{used();after()}]],{src:b.id,k,summary:t});
}
// Plays cued beats one after another, then fin. A part never plays on its own; "enddock" is the End of the Dock.
function cueChain(ids,fin){
  if(!ids.length)return fin();
  const id=ids.shift(),rest=()=>cueChain(ids,fin);
  if(id==="enddock")return HOOK.enddock(rest);
  // A cue may name a var group (its name) or any member: the whole group resolves, and the first passing member by pri plays.
  const g=BEAT[id]&&BEAT[id].var||(VARS[id]?id:null);
  const b=g?varPick(g,{any:1}):BEAT[id];
  if(b&&!b.in&&beatLive(b,{any:1,rolled:!!g}))playBeat(b,{done:rest});else rest();
}
// The End of the Dock as a cue target (tech 2.2: the season's last scene). epi.js (K7) replaces this stand-in: the frame
// from tr/endings.json dock, then the dock variant of whoever waits (the highest bond + trust + spark among your claims),
// then endings.wait; with no claim, endings.alone.
HOOK.enddock=HOOK.enddock||(done=>{
  if(S.bt.enddock!=null)return done();markB("enddock");
  const ks=claims().filter(k=>dockOf(k).length).sort((a,b)=>{const x=pp(a),y=pp(b);return (y.b+y.t+(y.sp||0))-(x.b+x.t+(x.sp||0))});
  const E=(EPI&&EPI.endings)||{},panels=[...arr(E.dock),...(ks[0]?dockOf(ks[0]).map(pn=>Object.assign({_k:ks[0]},pn)):[])];
  // Nobody waiting: the first alone beat whose when holds (the last has none).
  const alone=()=>{const al=arr(E.alone),b=al.find(x=>!x.when||whenOk(null,x.when))||al[al.length-1];
    if(!b)return done();cut("The End of the Dock",arr(b.scene),[["Go on",()=>{if(b.fx)fxDo(null,b.fx);done()}]],{src:"enddock:alone"})};
  // Someone waiting: their dock panels, then wait's scene. Until epi.js, every wait choice is played as walk (turn and alone
  // are K7's: the next claim's dock panels, or the alone beats).
  const w=E.wait;
  if(!ks[0])return panels.length?cut("The End of the Dock",panels,[["Go on",alone]],{src:"enddock"}):alone();
  if(w&&arr(w.ch).length)return cut("The End of the Dock",[...panels,...arr(w.scene).map(pn=>Object.assign({_k:ks[0]},pn))],
    arr(w.ch).map(c=>[c.t,()=>{if(c.fx)fxDo(ks[0],c.fx);done()}]),{src:"enddock",k:ks[0]});
  cut("The End of the Dock",panels.length?panels:[{kind:"card",cap:"The end of the dock."}],[["Go on",done]],{src:"enddock"});
});
// A hub: the opening everyone sees, then a menu of its conversations (parts with in: the hub's id), one per slot it spans,
// at most max. A missed conversation never happens.
function hubOpen(b,done,key){
  S.hub={id:b.id,dn:S.dn,slots:arr(b.hub.slots),max:b.hub.max||2,n:0};markB(b.id);
  const t=HOOK.tok(b.title||b.label||"",b.k);
  cut(t,arr(b.scene).map(pn=>Object.assign({_k:b.k},pn)),[["Find someone to talk to",()=>hubMenu(done,key)]],{src:b.id,k:b.k});
}
const hubLeft=()=>S.hub?(PARTS[S.hub.id]||[]).filter(x=>!seenB(x)&&whenOk(x.k,x.when)):[];
function hubMenu(done,key){
  const h=S.hub,b=BEAT[h.id],left=hubLeft();
  if(!left.length||h.n>=h.max){S.hub=null;return done()}
  const t=HOOK.tok(b.title||b.label||"",b.k);
  modal(t,`<p class="cap">${esc(slotName(S.sl))}: who do you talk to?</p>`,[...left.map(x=>[(P[x.k]?P[x.k].n:"")+(x.label?" · "+x.label:""),()=>{h.n++;playBeat(x,{done,key})}]),
    ["Leave the party",()=>{S.hub=null;done()}]],0,{bg:S.at});
}
// The beats that come to you (ev): am (one a morning, by pri), arrive, pre, between, post, travel, home, gap, call. They
// are queued as beat: events and play when no dialog is open.
function evFire(kind,one){
  const list=beatPick(Object.values(BEAT).filter(b=>b.ev===kind&&!b.in)).sort((a,b)=>(b.pri||0)-(a.pri||0));
  for(const b of one?list.slice(0,1):list)pq("beat:"+b.id);
}
function folkDay(){
  // a new day: people's chats and promises reset there; the am beat for today
  if(!Object.values(BEAT).some(b=>b.ev==="am"&&S.pend.includes("beat:"+b.id)))evFire("am",1);
}

// ---------- places ----------
// What a place offers in a free slot: its actions from city.json (by slot and condition) and the beats waiting there.
// Each uses the slot. A place action with nobody in it plays one panel of the place.
function placeActs(at){
  const out=[],s=slotId(S.sl);
  for(const a of ACTS)if(a.at===at&&(!a.slot||inr(s,a.slot))&&whenOk(null,a.when))
    out.push({label:a.label,sub:a.cost?$$(a.cost):"",ok:needOk(a)&&(a.en==null||S.en+a.en>=0),fn:()=>doAct(a)});
  const wait=beatPick(Object.values(BEAT).filter(b=>!b.fixed&&!b.ev&&!b.in&&b.at&&(b.at===at||HOOK.resolve(b.at)===at)));
  for(const b of wait)out.push({label:HOOK.tok(b.label||b.title||"",b.k),sub:P[b.k]?P[b.k].n:"",ok:needOk(b),fn:()=>playBeat(b),hot:b.hot==null?2:b.hot,id:b.id});
  return out;
}
function doAct(a){
  if(a.cost)S.cash-=a.cost;if(a.en)S.en=cl(S.en+a.en);
  if(a.xp)FX.xp(a.xp);if(a.fx)fxDo(null,a.fx);
  const fin=()=>afterScene(1);
  cut(a.label,[{bg:a.at,who:[],cap:a.label+"."}],[["Go on",()=>a.ride?HOOK.ride(a.ride,fin):fin()]],{src:a.id});
}
// Moving takes no slot. A promise to be at this place today is kept by arriving, and the street may stop you on the way.
function go(x){
  const to=HOOK.resolve(x)||x;if(!L[to]||to===S.at)return;
  S.at=to;log("You go to "+L[to].n+".");
  for(const p of S.prom)if(!p.kept&&p.at&&(p.at===to||HOOK.resolve(p.at)===to)&&Math.floor(p.due/SL().length)===S.dn)promiseKept(p.id);
  streetRoll();
}

// ---------- where people are (stand-ins for K3's people.js) ----------
// A schedule row [place | "@role" | "<c>:<place>" | "<set>", from, to, rule] puts the person there in a slot when its
// hours cover the slot's anchor hour; a row with a rule (leg, wd, d, dow, when) beats a row without; the first wins (S7).
function rowOk(k,row,h){
  const [,from,to,ru]=row;if(!((h>=from&&h<to)||(h+24>=from&&h+24<to)))return false;const x=ru||{};
  return (x.leg==null||legIn(x.leg))&&(x.wd==null||inr(wdNow(),x.wd))&&(x.dow==null||inr(dow(),x.dow))
    &&(x.d==null||(wdNow()-1)%x.d[0]===x.d[1])&&(x.faction==null||inr((S&&S.faction)||"none",x.faction))&&(x.when==null||whenOk(k,x.when));
}
const spec=row=>!!row[3]&&Object.keys(row[3]).length>0;
function schedAt(k){
  const rows=arr(following(k)?EPIP[k].follow.sched:P[k]&&P[k].sched),h=hourNow();
  const hit=rows.filter(rw=>spec(rw)&&rowOk(k,rw,h))[0]||rows.filter(rw=>!spec(rw)&&rowOk(k,rw,h))[0];
  return hit?HOOK.resolve(hit[0]):null;
}
function inTown0(k){
  const q=P[k];if(!q)return false;const p=S.pp[k],g=leg();
  if(q.c===S.c||(p&&p.trav)||q.trav)return true;
  if(S.fly[k]&&S.fly[k].leg===S.leg&&S.dn>=S.fly[k].from&&S.dn<=S.fly[k].to)return true;
  if(g&&arr(g.crew).includes(k))return true;
  if(S.hv.includes(k)&&g&&g===legs().filter(x=>x.kind==="race").slice(-1)[0])return true;
  if(q.c==="tr")return !!schedAt(k);
  return false;
}
const where0=k=>HOOK.inTown(k)?schedAt(k):null;
const present0=at=>Object.keys(P).filter(k=>HOOK.where(k)===at);
// A place reference to a place in the current town: a place id, "<c>:<place>" in this town, "@role" (@shop is Bay 7 in
// Miami, the hauler in the US and the box abroad, S17), or a travel set (lodging sets are where you stay; the box, the
// hauler and the paddock's tents are at the venue). K2 replaces it.
const placeOf=role=>Object.keys(L).find(id=>arr(L[id].roles).includes(role))||"";
const venue=()=>Object.keys(L).find(id=>L[id].venue)||placeOf("pits");
function resolve0(x){
  if(!x||typeof x!=="string")return null;
  if(L[x])return x;
  if(x.includes(":")){const [c,id]=x.split(":");return c===S.c&&L[id]?id:null}
  if(x[0]==="@"){const role=x.slice(1);if(role==="shop")return S.c==="mia"&&L.bay7?"bay7":venue()||placeOf("work")||null;return placeOf(role)||null}
  if(["crewmotel","teamhotel","niceplace"].includes(x))return Object.keys(L).find(id=>L[id].lodge===x)||placeOf("stay")||null;
  if(["hallway"].includes(x))return placeOf("stay")||null;
  if(["box","hauler","techbay","meeting","pontoon","medtent"].includes(x))return venue()||null;
  return null;
}

// ---------- dates ----------
// Someone you can date is taken out from the talk menu: a plan (Miami's plans.json, or the town's city.json dates) for which
// they have a date written, at the plan's slot. The scene is theirs; the date uses the slot and moves you to the plan's place.
function dateOpts(k){
  const p=pp(k),out=[];if(!HOOK.heartOk(k,{heart:true,gate:"ask"}))return out;
  for(const d of arr(linesOf(k).dates)){const pl=DATES[d.plan];if(!pl||(pl.slot&&!inr(slotId(S.sl),pl.slot))||!whenOk(k,d.when))continue;
    // A date at a place that is closed to you (conseq.js venue bans) is not offered: the date would walk you in.
    if(pl.at&&HOOK.closed(HOOK.resolve(pl.at)||pl.at))continue;
    // Asking can be refused: then nothing is paid and no date is had.
    out.push(["Take "+P[k].n+" out: "+pl.label+(pl.cost?" · "+$$(pl.cost):"")+" ♥",()=>{if(HOOK.resist(k,"date"))return;playDate(k,d,pl)},S.cash<(pl.cost||0)])}
  return out;
}
function playDate(k,d,pl){
  const p=pp(k),first=!p.dv.includes(d.id),t=pl.label+" · "+P[k].n;
  S.cash-=pl.cost||0;if(pl.en)S.en=cl(S.en+pl.en);
  if(pl.at&&L[pl.at])S.at=pl.at;
  if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++;
  p.dv=p.dv.filter(x=>x!==d.id);p.dv.push(d.id);p.cx=S.dn;p.dc=(p.dc||0)+1;
  // A played date is seen like a beat, so seen:"ari_d_colada" reads it.
  markB(d.id);
  fxDo(k,Object.assign({sp:first?6:2},d.fx||{}));if(p.st<2){if(typeof setSt==="function")setSt(k,2);else p.st=2}
  // gossip.js hears of the date through this: seen, unless the two of you are hidden.
  if(HOOK.onDate)HOOK.onDate(k);
  const ch=choices(k,d.ch,t,()=>afterScene(1));
  cut(t,arr(d.scene).map(pn=>Object.assign({_k:k},pn)),ch.length?ch:[["Walk home",()=>afterScene(1)]],{src:d.id,k});
}

// ---------- texts ----------
// Each morning one text may arrive from someone you have met, when its condition holds (no more than three waiting). A text
// takes no slot. bid:true counts as a bid for attention. A text with need (a place) and due (days) asks you to be there:
// saying yes is a promise, kept by going there that day, broken at dawn after it.
function morning(){
  if(S.inbox.length>=3)return;
  laterGhosts();
  const ids=Object.keys(TEXTS).filter(id=>{const t=TEXTS[id];return !slotText(t)&&textLive(id)});
  if(!ids.length)return;
  const id=pick(ids);S.inbox.push({id,d:S.dn});
  if(TEXTS[id].bid)pp(TEXTS[id].k).bid[0]++;
}
// A text that can arrive now: not seen, not already waiting, from someone met, on its leg, its condition holding. Nothing
// arrives from someone who is not speaking to you; it can still come once they speak to you again.
function textLive(id){const t=TEXTS[id];return S.bt[id]==null&&!S.inbox.some(m=>m.id===id)&&P[t.k]&&S.pp[t.k]&&S.pp[t.k].met
  &&!HOOK.lockOf(t.k)&&(t.leg==null||legIn(t.leg))&&whenOk(t.k,t.when)}
// A text whose condition names a slot (a Sunday-night card text, a goodnight) is not one of the morning's texts: it
// arrives at the start of that slot, every such text whose condition holds, past the morning's limit of three waiting.
const slotText=t=>!!(t&&t.when&&t.when.slot!=null);
function slotTexts(){
  for(const id of Object.keys(TEXTS))if(slotText(TEXTS[id])&&textLive(id)){S.inbox.push({id,d:S.dn});if(TEXTS[id].bid)pp(TEXTS[id].k).bid[0]++}
}
slotHook(6,"slottexts",()=>slotTexts());
function dawn(){
  // kept promises are done; one still to come waits; one whose day has passed is broken
  S.prom=S.prom.filter(p=>{if(p.kept)return false;if(now()<=p.due)return true;
    if(P[p.k]){scar(p.k,8,4);bond(p.k,-5);rem(p.k,"You said you'd be there and you weren't")}log(whoName(p.k)+" waited for you. You never showed.");return false});
  S.inbox=S.inbox.filter(m=>{const t=TEXTS[m.id];if(!t||t.due==null||S.dn-m.d<=t.due)return true;if(P[t.k]){bond(t.k,-2);rem(t.k,"Left on read")}return false});
}
function promiseKept(id){for(const p of S.prom)if(!p.kept&&(p.id===id||p.what===id)){p.kept=1;if(P[p.k]){bond(p.k,3);trust(p.k,3)}log("You kept your word to "+whoName(p.k)+".")}}
function showText(id){
  const t=TEXTS[id];if(!t)return;const k=t.k,n=P[k]?P[k].n:"Unknown number";
  const used=()=>{S.inbox=S.inbox.filter(m=>m.id!==id);markB(id);if(P[k]){meet(k);const p=pp(k);p.cx=S.dn;if(t.bid)p.bid[1]++}};
  let ch=choices(k,t.opts,"Text from "+n,null,used);
  if(t.need&&typeof t.need==="string")ch=[["\"I'll be there.\"",()=>{used();S.prom.push({id,k,at:t.need,due:(S.dn+(t.due||0))*SL().length+SL().length-1,what:t.what||""});log("You told "+n+" you'd be there.")}],
    ["\"Can't, sorry.\"",()=>{used();bond(k,-1)}],...ch];
  if(!ch.length)ch=[["OK",used]];
  cut("Text from "+n,[{kind:"phone",who:[[k,"flat"]],say:[[k,t.text]],insert:t.photo}],ch,{src:id,k});
}

// ---------- calls ----------
// A call rings at the start of its slot when its leg, day, slot and condition hold, or when a call effect queued it. It
// waits for the end of any scene. Answering counts as contact and as meeting; Decline and "Can't talk" leave a bid
// unanswered. A call takes no slot.
function callsDue(){
  const s=slotId(S.sl);
  for(const id in CALLS){const c=CALLS[id];
    if(S.bt[id]!=null||S.pend.includes("call:"+id)||c.slot==null)continue;
    if((c.leg==null||legIn(c.leg))&&(c.wd==null||inr(wdNow(),c.wd))&&inr(s,c.slot)&&whenOk(c.k,c.when))pq("call:"+id)}
  S.calls=S.calls.filter(q=>{if(q.leg===S.leg&&(q.wd==null||q.wd===wdNow())&&(q.slot==null||q.slot===s)){pq("call:"+q.id);return false}return true});
}
function ringCall(id){
  const c=CALLS[id];if(!c||S.bt[id]!=null)return;
  const k=c.k,n=P[k]?P[k].n:"Unknown number",p=P[k]?pp(k):null;
  if(p&&c.bid)p.bid[0]++;
  const ans=()=>{markB(id);if(p){meet(k);p.cx=S.dn;if(c.bid)p.bid[1]++}
    const sc=arr(c.scene).filter(x=>x.kind!=="ring").map(pn=>Object.assign({_k:k},pn)),ch=choices(k,c.ch,n);
    cut(n,sc,ch.length?ch:[["Hang up",0]],{src:id,k})};
  cut("Call from "+n,[{kind:"ring",who:[[k,"flat"]],cap:n+" is calling."}],[["Answer",ans],["Decline",()=>{markB(id);if(p)p.mood=p.mood==="up"?"flat":p.mood}],
    ["Can't talk",()=>{markB(id);log("You let "+n+" know you can't talk.")}]],{src:id,k});
}

// ---------- the street ----------
// On a move, at most once a slot: a written encounter from the town's street.json may stop you, if its place, slot, leg,
// day, gap (days since it last played, 5 unless set) and condition allow. It takes no slot.
function streetRoll(){
  if(S.se1===now()||r()>=.3)return;
  const s=slotId(S.sl),w=STREET.filter(e=>(S.se[e.id]==null||S.dn-S.se[e.id]>=(e.gap||5))&&(!e.at||e.at===S.at||HOOK.resolve(e.at)===S.at)
    &&(!e.slot||inr(s,e.slot))&&(e.leg==null||legIn(e.leg))&&(e.wd==null||inr(wdNow(),e.wd))&&whenOk(null,e.when));
  if(!w.length)return;
  const e=pick(w);S.se1=now();
  const used=()=>{S.se[e.id]=S.dn};
  const ch=choices(null,e.ch,e.title||placeName(S.at),null,used);
  cut(e.title||placeName(S.at),e.scene,ch.length?ch:[["Go on",used]],{src:e.id});
}

// ---------- the epilogue ----------
// Each person you met gives their card: the variant an epi effect picked (an index), else the first whose condition holds.
// K7's epi.js builds the End of the Dock and Noche Buena from these.
function folkEpi(){
  const out=[];
  for(const k in S.pp){if(!S.pp[k].met)continue;const es=arr((EPIP[k]||{}).epi||(LN[k]||{}).epi);if(!es.length)continue;
    const v=S.pp[k].epi,e=typeof v==="number"&&es[v]?es[v]:es.find(x=>whenOk(k,x.when));if(e)out.push(Object.assign({k},e))}
  return out;
}
const dockOf=k=>arr((EPIP[k]||{}).dock);

// ---------- tokens (stand-in for K3's tokens.js) ----------
// Pronoun tokens follow the person's casting ({he:k} and the rest, bible 1.2); player tokens follow the save. Real riders
// never enter story text: {winner} and {leader} are "the winner" and "the points leader" until race.js knows better.
const PRON={m:{he:"he",He:"He",him:"him",his:"his",hers:"his",himself:"himself",man:"man",son:"son",brother:"brother",king:"king",mr:"Mr",nephew:"nephew"},
  w:{he:"she",He:"She",him:"her",his:"her",hers:"hers",himself:"herself",man:"woman",son:"daughter",brother:"sister",king:"queen",mr:"Ms",nephew:"niece"},
  x:{he:"they",He:"They",him:"them",his:"their",hers:"theirs",himself:"themselves",man:"person",son:"child",brother:"sibling",king:"monarch",mr:"Mx",nephew:"nibling"}};
const ord=n=>n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th");
function tok0(s,k){
  return String(s).replace(/\{(\w+)(?::(\w+))?\}/g,(m,a,b)=>{
    if(b){const q=P[b],c=HOOK.castOf(b)||(q&&q.g==="he"?"m":q&&q.g==="she"?"w":"x");return (PRON[c]||PRON.x)[a]||m}
    switch(a){case"me":return S.me.first+" "+S.me.last;case"mylast":return S.me.last;case"mynum":return "Number "+S.me.num;case"desc":return "the ski";
      case"place":return resNow().p?ord(resNow().p):"";case"pos":return tab().pos?ord(tab().pos):"";case"leader":return "the points leader";
      case"winner":return "the winner";case"town":return CITY0.n||"";case"trophy":return CITY0.trophy||"";case"days":return String(daysToLine());default:return m}});
}
