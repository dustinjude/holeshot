// ---------- people ----------
// Joined into tour.js at //@people (docs/tour/tech.md 4.5, S7, S10, S16). Castings, who is young or shielded, who is in
// town, where each person is in a slot and who is at a place. It replaces the kernel's stand-ins through HOOK.castOf,
// HOOK.inTown, HOOK.where and HOOK.present. The records themselves (pp, stage, bond, trust, scar, meet, gossip) stay the
// kernel's; love.js adds the romance fields to them as it first needs each one.

// ---------- castings ----------
// A two-casting role (cast:{design, both}) is cast by the player's eye setting: "men" casts every role as a man, "women"
// as a woman, "everyone" uses the role's designed casting. S.cast[k] locks at the first meeting (meet in folk.js), and
// before that the casting follows the current setting, so a change in You still shows the right face. Anyone else has
// no casting (null) and their own g.
function castOfK(k){
  const q=P[k];if(!q||!q.cast)return null;
  if(S&&S.cast[k])return S.cast[k];
  const eye=S&&S.me&&S.me.eye,d=q.cast.design==="w"?"w":"m";
  if(q.cast.both===false)return d;
  return eye==="men"?"m":eye==="women"?"w":d;
}
HOOK.castOf=k=>castOfK(k);
// A panel's casting key (S10): the sorted castings of the two-casting people in it, "camille:w,nico:m", or "" when nobody
// in it has two castings. It picks that combination's own picture, establishing shot and chain (photo.js).
const castKey=who=>[...new Set(arr(who).map(w=>Array.isArray(w)?w[0]:w).filter(k=>P[k]&&P[k].cast))].sort().map(k=>k+":"+castOfK(k)).join(",");

// ---------- the young and the shielded (S16) ----------
// young is anyone under 25, whether or not the pack says so: never romanceable, never flirted with, in written lines or
// live ones. shield names the topics a person is kept out of by name (romance, nightlife, betting, crime).
const youngK=k=>{const q=P[k];return !!q&&(q.young===true||(typeof q.age==="number"&&q.age<25))};
const shieldK=(k,topic)=>!!P[k]&&arr(P[k].shield).includes(topic);
// Whether a person can be romanced at all: rom, an adult of 25 or more, and not shielded from romance.
// It fails closed: a romanceable person with no age is not romanced.
const romOk=k=>{const q=P[k];return !!q&&!!q.rom&&typeof q.age==="number"&&q.age>=25&&!youngK(k)&&!shieldK(k,"romance")};

// ---------- schedules (S7) ----------
// A row [place | "@role" | "<c>:<place>" | "<set>", from, to, rule] covers a slot when its hours cover the slot's anchor
// hour (from inclusive, to exclusive, hours past 24 after midnight). Among the rows that cover it, a row with any rule key
// (leg, wd, d, dow, when) beats a row with none, and among rows of the same kind the first listed wins. A row whose place
// does not resolve in this town is passed over, so a follower's @role row falls through to the next one where the town
// has no such role.
function rowCovers(k,row,h){
  const from=row[1],to=row[2],x=row[3]||{};
  if(!((h>=from&&h<to)||(h+24>=from&&h+24<to)))return false;
  return rowRule(k,x);
}
const rowRule=(k,x)=>(x.leg==null||legIn(x.leg))&&(x.wd==null||inr(wdNow(),x.wd))&&(x.dow==null||inr(dow(),x.dow))
  &&(x.d==null||(wdNow()-1)%x.d[0]===x.d[1])&&(x.faction==null||inr((S&&S.faction)||"none",x.faction))&&(x.when==null||whenOk(k,x.when));
// A row's wear (the outfit its kit is dressed in, packs.mjs) is not a rule: a row with only wear is a plain row.
const rowSpec=row=>!!row[3]&&Object.keys(row[3]).some(k=>k!=="wear");
const schedRows=k=>arr(following(k)?EPIP[k].follow.sched:P[k]&&P[k].sched);
function schedOf(k,h=hourNow()){
  const rows=schedRows(k);
  for(const spec of [true,false])for(const row of rows)if(rowSpec(row)===spec&&rowCovers(k,row,h)){const at=HOOK.resolve(row[0]);if(at)return at}
  return null;
}
// Whether any row of a person's schedule can place them in this leg at some hour (a tour person "resolves in this leg").
const schedHere=k=>schedRows(k).some(row=>rowRule(k,row[3]||{})&&!!HOOK.resolve(row[0]));

// ---------- in town, where, present (tech 4.4) ----------
// In town: their own pack is the current town; a tour person whose schedule resolves in this leg; a follower from the
// first leg after they joined (or Rory, who always travels); someone holding a "see you at Havasu" promise on the last
// race leg while both of you are free; a fly-out covering today; this leg's crew.
function inTownK(k){
  const q=P[k];if(!q||!S)return false;const p=S.pp[k],g=leg();
  if(q.c===S.c)return true;
  if(q.trav)return true;
  if(p&&p.trav&&(p.travLi==null||S.li>p.travLi))return true;
  if(S.fly[k]&&S.fly[k].leg===S.leg&&S.dn>=S.fly[k].from&&S.dn<=S.fly[k].to)return true;
  if(g&&arr(g.crew).includes(k))return true;
  if(S.hv.includes(k)&&g&&g===legs().filter(x=>x.kind==="race").slice(-1)[0]&&!(p&&p.taken))return true;
  if(q.tour||q.c==="tr")return schedHere(k);
  return false;
}
// Where someone is this slot, or null (not in town, or on the phone). A person shielded from nightlife is never placed at
// a bar or a party at Night: a place with the bar or party role, as the checker reads it, or of that kind.
function whereK(k){
  if(!HOOK.inTown(k))return null;
  const at=schedOf(k);
  if(at&&slotId(S.sl)==="n"&&shieldK(k,"nightlife")&&L[at]&&(arr(L[at].roles).some(x=>x==="bar"||x==="party")||/bar|party|club/.test(L[at].kind||"")))return null;
  return at;
}
HOOK.inTown=k=>inTownK(k);
HOOK.where=k=>whereK(k);
HOOK.present=at=>Object.keys(P).filter(k=>HOOK.where(k)===at);

// ---------- a person at a glance (for the People tab, K4) ----------
const ROMST=["","Flirting","Seeing","Together","Ex","All in","Fling","Far","On a break"];
function personCard(k){
  const q=P[k];if(!q)return null;const p=pp(k);
  return {k,n:q.n,cast:castOfK(k),stage:stage(k),b:Math.round(p.b),t:Math.round(p.t),met:!!p.met,here:HOOK.inTown(k),at:HOOK.where(k),
    rom:romOk(k),state:ROMST[p.st]||"",tell:typeof sparkTell==="function"?sparkTell(k):"",taken:!!p.taken,hid:!!p.hid,excl:!!p.excl,
    // Not speaking to you (a lockout, conseq.js): the People tab says so on their card.
    lock:HOOK.lockOf(k)?"Not speaking to you":""};
}
