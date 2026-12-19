// ---------- consequences ----------
// Joined into tour.js at //@conseq (docs/tour/STORY_REHAUL_V2.md 3.1, 4.1, 5.3). What the world does back: the power lane
// you commit to (S.faction), people who stop speaking to you (lockouts) and the ways back, places closed to you (S.bans),
// timed demands (rows of S.ult with kind:"demand", beside love.js's written ultimatums), people's own clocks, schedule
// overrides that bring someone to you, and collisions when you walk into a live tension. All of it is deterministic: no
// dice of its own, and ties break by score, then id.
//
// Nothing here can stop the story: a fixed beat, an engine seam, a beat's own go effect, an arrival, a call and a beat
// played by id never look at a lockout or a ban. A ban only refuses the player's own walk to a place, and yields to a
// beat waiting there, a promise due there today, or a demand from whoever closed the door.
//
// It plugs in by assignment: HOOK.lockOf, HOOK.banAt, HOOK.amends, HOOK.onGrudge, HOOK.resist (whether a push is refused),
// wraps of HOOK.where and HOOK.heartOk, wrappers round go, placeActs and talkMenu, the effects and conditions at the foot
// of the file, and one slot hook (conseqTick).

// ---------- factions ----------
// Three lanes, each a head and its key people (people not loaded are passed over). rules.conseq.factions replaces the
// table, or false turns factions off.
const FAC0={vos:{head:"vos",key:["vale","nadege"]},boyd:{head:"boyd",key:["hap","teo"]},indie:{head:"rory",key:["jali","yanet","chela"]}};
const FAC=()=>{const f=CR().factions;return f===false?{}:f&&typeof f==="object"?f:FAC0};
// Committing is only possible from no lane at all: the other heads lose trust 10, their key people 6, your own gain 4.
function factionSet(t,o={}){
  const F=FAC();if(!F[t]||S.faction)return false;
  const sc=o&&o.scale!=null?o.scale:1;
  S.faction=t;
  for(const id in F){const own=id===t,x=F[id];
    if(P[x.head])trust(x.head,Math.round((own?4:-10)*sc));
    for(const k of arr(x.key))if(P[k])trust(k,Math.round((own?4:-6)*sc))}
  if(o&&o.secret)rumorLog({tag:"faction",target:P[F[t].head]?F[t].head:null,secret:1,witness:P.rory?"rory":false});
  else rumorLog({tag:"faction",target:P[F[t].head]?F[t].head:null,feed:1});
  log("You've picked your lane. The others keep count.");
  return true;
}
// Switching lanes is a betrayal (the betray effect only): the old head is done with you and carries the scar, the old
// key people lose trust 15, and then the lane changes.
function factionBetray(t){
  const F=FAC(),old=S.faction;if(!F[t]||!old||old===t||!F[old])return false;
  const x=F[old];
  if(P[x.head]){scar(x.head,15,10);lockSet(x.head,{ban:1,why:"betray",cost:{b:0,t:0},force:1,quiet:1})}
  for(const k of arr(x.key))if(P[k])trust(k,-15);
  S.faction=t;
  rumorLog({tag:"betray",target:P[x.head]?x.head:null,feed:1});
  log("You changed sides. Nobody on the old one forgets it.");
  return true;
}

// ---------- lockouts ----------
// A person who is not speaking to you: until a day (lockUntil), or for good (banned) until you make amends. The record
// holds why, the way back (amend), how many times it has happened (lockN, which lengthens the next one) and the day it
// began. lockOf reads without writing.
const lockOf=k=>{
  const p=S&&S.pp[k];if(!p)return null;
  if(p.banned)return {until:null,banned:1,why:p.lockWhy||"",amend:p.amend||null};
  if(p.lockUntil!=null&&S.dn<p.lockUntil)return {until:p.lockUntil,banned:0,why:p.lockWhy||"",amend:p.amend||null};
  return null;
};
HOOK.lockOf=lockOf;
// The chats written for coming back from "done with you" (st -1) that have been had with k.
const cqSorry=k=>{const cs=(S.pp[k]&&S.pp[k].cs)||[];return arr(linesOf(k).chats).filter(c=>c.st===-1&&cs.includes(c.id)).length};
// Locks someone you have met: days (2 unless given) plus one for each earlier lockout, five at most; ban for good. Their
// mood goes cold, it costs bond and trust (4 each unless given), and the town hears. A ban's way back is paying
// rules.conseq.banPay (and, for a racer, beating them on the water) unless amend says otherwise ("none": no way back by
// a menu). Someone with a claim on you who bans you is on a break.
function lockSet(k,o={}){
  if(!P[k])return false;const p=pp(k);
  if(!p.met&&!o.force)return false;
  const days=o.days!=null?o.days:2,cost=o.cost||{b:4,t:4},n=p.lockN||0;
  // The day this spell of not speaking began (lk0), kept through any lockout added on top of it, for love's contact clock.
  if(!lockOf(k))p.lk0=S.dn;
  if(o.ban){p.banned=1;p.lockUntil=null}
  else if(!p.banned)p.lockUntil=Math.max(p.lockUntil||0,S.dn+Math.min(5,days+n));
  p.lockN=n+1;p.lockDn=S.dn;p.lockCs=cqSorry(k);
  p.lockWhy=o.why||(o.ban?"ban":"walkout");
  if(o.amend!==undefined||o.ban||!p.banned)
    p.amend=o.amend==="none"?"none":o.amend||(o.ban?Object.assign({pay:CR().banPay},P[k].ri!=null||P[k].guest?{race:1}:{}):null);
  p.mood="cold";p.coldDn=S.dn;
  if(cost.b)bond(k,-cost.b);if(cost.t)trust(k,-cost.t);
  if(o.ban&&claimK(k))setSt(k,8);
  rumorLog({tag:o.ban?"ban":"walkout",target:k,actor:k});
  if(!o.quiet)log(P[k].n+(o.ban?" is done with you.":" isn't speaking to you."));
  return true;
}
// Love's contact clock (love.js contactDay) does not run while someone with a claim is not speaking to you, and the days
// they were not do not count against you afterwards. The day of last contact (cx) is never rewritten, since jealousy,
// spark and a "call me" promise read it as the day you really were in touch: instead, when a lockout ends, the days it
// held after that contact are kept beside it (cxLk, [the cx they belong to, days]), and HOOK.cxOff gives them back for as
// long as cx has not moved on.
function cqLockEnd(p){
  const d0=p.lk0!=null?p.lk0:p.lockDn;
  if(d0!=null&&p.cx!=null&&p.cx!==-1){const days=Math.max(0,S.dn-Math.max(d0,p.cx)),o=p.cxLk&&p.cxLk[0]===p.cx?p.cxLk[1]:0;if(days)p.cxLk=[p.cx,o+days]}
  p.lk0=null;
}
HOOK.cxOff=k=>{const p=S&&S.pp[k];return p&&Array.isArray(p.cxLk)&&p.cxLk[0]===p.cx?p.cxLk[1]:0};
// Ends a lockout: trust +4, the cold thaws to down, and any doors they closed open again.
function lockLift(k){
  const p=S.pp[k];if(!p||(!p.banned&&p.lockUntil==null))return false;
  p.banned=0;p.lockUntil=null;p.lockWhy="";p.amend=null;cqLockEnd(p);
  if(P[k]){trust(k,4);p.mood="down"}
  const B=cqBans();for(const key in B)if(B[key].by===k)delete B[key];
  return true;
}
// Every slot: a lock whose days are served ends (cold thaws to down), a locked person stays cold, a "done with you" chat
// had while locked is the apology, and a closed door whose days are up opens.
function lockTick(){
  for(const k of Object.keys(S.pp).sort()){const p=S.pp[k];
    if(p.lockUntil!=null&&!p.banned&&S.dn>=p.lockUntil){p.lockUntil=null;p.lockWhy="";p.amend=null;cqLockEnd(p);if(p.mood==="cold")p.mood="down"}
    if(!(p.banned||p.lockUntil!=null)||!P[k])continue;
    p.mood="cold";
    if(cqSorry(k)>(p.lockCs||0)){lockLift(k);rumorLog({tag:"amend",target:k})}
  }
  const B=cqBans();for(const key in B)if(B[key].until!=null&&S.dn>=B[key].until)delete B[key];
}
const cqCard=(t,k,cap,remote,mood)=>cut(t,[Object.assign({bg:S.at,who:k&&P[k]?[[k,mood||pp(k).mood]]:[],cap},remote?{kind:"phone"}:{})],[["Go on",0]],{src:"cq:"+(k||t),k:k&&P[k]?k:null});
// The ways back from a lockout, as dialog choices ([label, what it does, disabled]); remote is true on the phone, where
// a race cannot be offered. A timed lock with no amend of its own can be owned out loud from the next day (followers
// down 3%, your mood down 5, and the Feed sees it). Nothing here uses the slot but the race.
HOOK.amends=(k,remote)=>{
  const lk=lockOf(k),q=P[k];if(!lk||!q||lk.amend==="none")return [];
  const am=lk.amend||{},p=pp(k),n=q.n,out=[];
  const lift=(tag,cap)=>{lockLift(k);rumorLog({tag,target:k,feed:tag==="apology"?1:0});cqCard(n,k,cap,remote,"down")};
  if(am.pay)out.push(["Pay "+n+" "+$$(am.pay),()=>{S.cash-=am.pay;lift("amend",n+" counts it and nods. You're square.")},S.cash<am.pay]);
  if(am.race&&!remote)out.push(["Settle it on the water",()=>runGrudgeRace(k),!!S.impound||S.en<12||wState().grDay===S.dn]);
  if(am.ditch&&P[am.ditch])out.push(["Cut "+P[am.ditch].n+" loose",()=>{lockSet(am.ditch,{days:3,why:"ditched"});lift("amend",n+" hears it's done. That buys you a word.")}]);
  if(!lk.banned&&!am.pay&&!am.race&&!am.ditch&&S.dn>(p.lockDn!=null?p.lockDn:S.dn))
    out.push(["Own it out loud",()=>{FX.fol(-Math.round(S.fol*.03));S.mood=cl(S.mood-5);lift("apology","You say it where everyone can read it. "+n+" lets it stand.")}]);
  return out;
};
// A grudge race won over someone whose way back is the water ends their lockout, and settles a demand to beat them.
HOOK.onGrudge=(k,won)=>{
  if(!won||!P[k])return;
  const lk=lockOf(k);if(lk&&lk.amend&&lk.amend!=="none"&&lk.amend.race){lockLift(k);rumorLog({tag:"amend",target:k})}
  for(const u of arr(S.ult))if(u.kind==="demand"&&!u.done&&u.tpl==="beat"&&u.o===k)flagSet(u.id);
};

// ---------- resistance ----------
// A push is something you ask of a person: a joke, a flirt, a date, a text, a treat, banter (a round on the 3D dock: a
// word, a wave, something done together), a favour (a hangout: laps, setup help, a coffee), or a deep move (a kiss, a
// night, saying what the two of you are). HOOK.resist(k, kind, mode) says whether it is refused. The first rule that
// holds refuses it:
//   1. they are done with you (trust under 20);
//   2. their mood is cold (a deep move is only stopped by a cold you earned);
//   3. you are under their gate (people.json gate): a flirt, a date, a treat, a favour, a deep move;
//   4. the tone is one they hate: a joke is funny, a flirt is bold;
//   5. conduct they will not stand, from their dealbreaker list (losing_face: your last finish was at the back or a DNF;
//      lying: you have lied to them and their trust is under 50; snitching: the informant flag; begging: the second push
//      of a kind in a day). Without a list, someone whose danger stance is cold will not stand a bad finish;
//   6. the third push of the same kind in a day. The second goes ahead and lands nothing. A deep move is never counted.
// Banter and a favour are never counted either (the dock and the hangouts keep their own once-a-day limits): instead,
// after a shut-down today they are refused straight after rule 1, at no further cost, so a refusal is never bought back
// with a friendly round the same day.
// Listening is never a push: it lands once a day and thaws a cold mood to down.
//
// mode 1 only looks (the reason, or null) and writes nothing. mode 2 applies the shut-down and returns its caption, for
// a text or the 3D dock, where no panel plays and no slot is spent. Otherwise it applies it, plays one panel, spends the
// slot and returns true. Any mode returns null when the push lands and "" when it goes ahead and lands nothing.
const RX_TONE={joke:"funny",flirt:"bold"},RX_GATED=["flirt","date","treat","favour","deep"],RX_ROM=["flirt","date","deep"],RX_SOFT=["banter","favour"];
const RX_STEP=["up","flat","down","cold"];
// What the log says of a shut-down, so the reason can be read ({n} is the person).
const RX_LOG={low:"{n} is done with you. Words won't fix it.",cold:"{n} is cold on you. Listen, or call.",gate:"{n} won't give you the time. Not yet.",
  tone:"Wrong note. {n} hates that tone.",losing_face:"{n} has no time for a bad finish.",lying:"{n} doesn't believe a word. You lied.",
  snitching:"{n} knows who talked.",begging:"{n} can't stand begging.",again:"You pushed {n} too far today.",locked:"{n} isn't speaking to you.",
  shut:"{n} already told you no today."};
// A cold mood you earned: one a lockout or a shut-down put there today or yesterday, not the day's own weather.
const coldEarned=k=>{const p=S.pp[k];return !!p&&p.mood==="cold"&&p.coldDn!=null&&S.dn-p.coldDn<=1};
const rxAdd=(k,kind)=>{const p=pp(k);if(!p.rx||p.rx.dn!==S.dn)p.rx={dn:S.dn,n:{}};return p.rx.n[kind]=(p.rx.n[kind]||0)+1};
// The conduct of yours that k will not stand right now, or "". n is which push of its kind today this would be.
function conductBad(k,n){
  const q=P[k],p=pp(k),db=q.dealbreaker?arr(q.dealbreaker):q.dz==="cold"?["losing_face"]:[];
  if(db.includes("losing_face")&&["back","dnf"].includes(tab().lastBand))return "losing_face";
  if(db.includes("lying")&&p.lied>0&&p.t<50)return "lying";
  if(db.includes("snitching")&&flagOn("tr_informant"))return "snitching";
  if(db.includes("begging")&&n>=2)return "begging";
  return "";
}
// Why a push would be refused now, or "": the six rules in order. It only reads.
function resistWhy(k,kind,n){
  const q=P[k];if(!q)return "";
  const p=pp(k),deep=kind==="deep",soft=RX_SOFT.includes(kind),tone=RX_TONE[kind];
  if(stage(k)<0)return "low";
  if(soft&&p.shut===S.dn)return "shut";
  if(p.mood==="cold"&&(!deep||coldEarned(k)))return "cold";
  if(RX_GATED.includes(kind)&&!gatePass(k))return "gate";
  if(tone&&(arr(q.tones&&q.tones.hate).includes(tone)||arr(q.dealbreaker).includes(tone)))return "tone";
  return conductBad(k,deep||soft?0:n)||(!deep&&!soft&&n>=3?"again":"");
}
// What a refusal shows: the gate's own line as theirs, else how they are when cold (people.json cold), as a caption.
function shutPanel(k,why){
  const q=P[k],g=q.gate;
  if(why==="gate"&&g&&g.refusal)return {say:[[k,g.refusal]],text:HOOK.tok(g.refusal,k)};
  const cap=q.cold||q.n+" looks straight through you.";
  return {cap,text:HOOK.tok(cap,k)};
}
// The shut-down itself. Nothing the push would have done happens and nothing is charged. It costs bond 2 and trust 1
// (and spark 3 for a flirt, a date or a deep move) and their mood drops a step; reaching cold this way is a cold you
// earned. A second shut-down inside two days is a lockout of two days instead. A cold mood you did not earn costs bond 1
// and is held against nothing: it never counts toward a lockout. Being told no again the same day (banter or a favour
// after a shut-down) costs nothing more.
function shutDown(k,kind,why){
  const p=pp(k);
  log(RX_LOG[why].replace("{n}",P[k].n));
  if(why==="locked"||why==="shut")return;
  if(why==="cold"&&!coldEarned(k)){bond(k,-1);return}
  if(RX_ROM.includes(kind))spAdd(k,-3);
  if(p.shut!=null&&S.dn-p.shut<2){p.shut=S.dn;lockSet(k,{days:2,why:"shutdown"});return}
  p.shut=S.dn;bond(k,-2);trust(k,-1);
  p.mood=RX_STEP[Math.min(3,Math.max(0,RX_STEP.indexOf(p.mood))+1)];if(p.mood==="cold")p.coldDn=S.dn;
}
HOOK.resist=(k,kind,mode)=>{
  if(!S||!P[k])return null;
  if(kind==="listen"){
    if(mode===1)return null;
    const p=pp(k);if(p.mood==="cold"&&!lockOf(k))p.mood="down";
    return rxAdd(k,"listen")>1?"":null;
  }
  const deep=kind==="deep",uncounted=deep||RX_SOFT.includes(kind),n=uncounted?0:rxN(k,kind)+1,why=lockOf(k)?"locked":resistWhy(k,kind,n);
  if(mode===1)return why||null;
  // A push made is a meeting, whatever comes of it.
  meet(k);
  if(!uncounted)rxAdd(k,kind);
  if(!why)return n===2?"":null;
  const pn=shutPanel(k,why);
  shutDown(k,kind,why);
  if(mode===2)return pn.text;
  const o={bg:S.at,who:[[k,pp(k).mood]]};if(pn.say)o.say=pn.say;else o.cap=pn.cap;
  // Pressing someone who already is not speaking to you, or who already told you no today, costs nothing more, not even
  // the slot.
  cut(P[k].n,[o],[["Go on",why==="locked"||why==="shut"?0:()=>afterScene(1)]],{src:"shut:"+k,k});
  return true;
};
// A ♥ choice never shows for someone who is not speaking to you. A deep move (a kiss, a night, saying what you are, a ♥
// choice inside a scene) is hidden while it would be refused; the two front doors, flirting and asking someone out, stay
// on the menu, so the push can be made and shut down.
{const heart1=HOOK.heartOk;HOOK.heartOk=(k,c)=>{
  if(!P[k]||lockOf(k))return false;
  const g=c&&c.gate;
  if(g!=="flirt"&&g!=="ask"&&resistWhy(k,"deep",0))return false;
  return heart1(k,c)}}
// The menu of someone who is not speaking to you: in person, the "done with you" chats (folk.js chatsFor: only while the
// lock is one an apology can end); a demand of theirs that can still be met; the ways back; and Leave.
function lockedMenu(k,remote){
  const m=remote?[]:chatsFor(k).map(c=>[HOOK.tok(c.ask,k),()=>runChat(k,c)]);
  return [...m,...demandActs(k,!!remote),...HOOK.amends(k,!!remote),["Leave",0]];
}
// The phone to someone who is not speaking to you: a text is left on read and a call rings out. Only the ways back that
// work at a distance are offered. It uses no slot and is no contact.
function lockedPhone(k,how){
  const q=P[k];if(!q)return;
  const ch=lockedMenu(k,true);ch[ch.length-1]=["Put the phone away",0];
  log(RX_LOG.locked.replace("{n}",q.n));
  cut((how==="call"?"Call · ":"Text · ")+q.n,[{kind:"phone",who:[[k,"cold"]],cap:how==="call"?"It rings out.":"Left on read."}],ch,{src:"lock:"+how+":"+k,k});
}

// ---------- venue bans ----------
// S.bans["<town>:<place>"] = {by, until, why}: three days unless given, two a town at most. Never where you stay, the
// pits, the venue, a lodging, a home or Bay 7, and nowhere at all in the epilogue. banAt reads without writing.
const banKey=at=>S.c+":"+at;
// The table itself, made if a save from before the spine reached here without it.
const cqBans=()=>S.bans||(S.bans={});
const banAt=at=>{const b=S&&S.bans&&S.bans[banKey(at)],g=b&&leg();return b&&(b.until==null||S.dn<b.until)&&!(g&&g.kind==="epi")?b:null};
HOOK.banAt=banAt;
const banOk=at=>{const pl=L[at];if(!pl)return false;const rs=arr(pl.roles);
  return !(rs.includes("stay")||rs.includes("pits")||pl.lodge||pl.venue||pl.kind==="home"||at==="bay7"||at===HOOK.resolve("@shop"))};
// The place that is a person's to close: people.json venue, else where a schedule row of 16 hours or more, with no rule
// but its leg, puts them (a home, a yard).
function venueOf(k){
  const q=P[k];if(!q)return null;
  if(q.venue){const at=HOOK.resolve(q.venue);return at&&L[at]?at:null}
  for(const row of arr(q.sched)){const ru=row[3]||{};
    if(row[2]-row[1]>=16&&Object.keys(ru).every(x=>x==="leg"||x==="wear")&&(ru.leg==null||legIn(ru.leg))){const at=HOOK.resolve(row[0]);if(at&&L[at])return at}}
  return null;
}
// Whether a place can be closed to you now: one that may be closed at all, and no more than two closed in a town.
function banCan(at){
  at=HOOK.resolve(at)||at;if(!banOk(at))return false;
  const pre=S.c+":",B=cqBans();
  return !!B[banKey(at)]||Object.keys(B).filter(x=>x.startsWith(pre)&&banAt(x.slice(pre.length))).length<2;
}
// Closes a place to you. If you are standing there, you are walked to where you stay.
function banSet(at,o={}){
  at=HOOK.resolve(at)||at;if(!banCan(at))return false;
  const key=banKey(at),B=cqBans();
  B[key]={by:o.by||"",until:S.dn+(o.days!=null?o.days:3),why:o.why||""};
  rumorLog({tag:"ban",target:o.by&&P[o.by]?o.by:null,actor:o.by&&P[o.by]?o.by:"you"});
  if(S.at===at){const home=placeOf("stay");if(home&&home!==at){S.at=home;log("You're walked out of "+L[at].n+".")}}
  return true;
}
// A closed door yields to the story: a beat waiting there, a promise due there today, a demand from whoever closed it.
const cqDemands=()=>arr(S.ult).filter(u=>u.kind==="demand"&&!u.done);
const placeActsCq0=placeActs;
function banYield(at,b){
  return beatPick(Object.values(BEAT).filter(x=>!x.fixed&&!x.ev&&!x.in&&x.at&&(x.at===at||HOOK.resolve(x.at)===at))).length>0
    ||S.prom.some(p=>!p.kept&&p.at&&(p.at===at||HOOK.resolve(p.at)===at)&&Math.floor(p.due/SL().length)===S.dn)
    ||(!!b.by&&cqDemands().some(u=>u.k===b.by));
}
// Whether a place is closed to you now (a ban the story does not override), for the code that would put you there
// without walking (a plan from a live line, a date).
HOOK.closed=at=>{at=HOOK.resolve(at)||at;const b=L[at]?banAt(at):null;return !!b&&!banYield(at,b)};
// At a closed place only the story beats waiting there are offered.
placeActs=function(at){const out=placeActsCq0(at);return banAt(at)?out.filter(a=>a.id):out};
// Walking to a closed place: you stay where you are, with one panel a place a slot saying whose word it is. No slot is
// used. A move that lands may walk you into something (rollCollision).
const goCq0=go;
go=function(x){
  const to=HOOK.resolve(x)||x,b=L[to]&&to!==S.at?banAt(to):null;
  if(b&&!banYield(to,b)){
    const c=CQ();if(c.bp[to]===now())return;c.bp[to]=now();
    const late=["e","n"].includes(slotId(S.sl));
    cut(L[to].n,[{bg:to,who:[],cap:(late?"Not tonight. ":"Not today. ")+(b.by&&P[b.by]?P[b.by].n+"'s word.":"House rules.")}],[["Go on",0]],{src:"ban:"+to});
    return;
  }
  const was=S.at;goCq0(x);
  if(S.at!==was&&!open())rollCollision(was);
};

// ---------- demands ----------
// A demand is a row of S.ult with kind:"demand": {k, id, due, dueSl, done, shown, tpl, o, n, stake, label, leg}. It is due
// when its slot has passed (love.js ultDue), not at the next dawn. tpl says what meets it: pay (the flag named by its id,
// set by paying; Boyd's is also met by paying his debt down by that much at the bank), drop (o is no longer your
// partner) or beat (a grudge win over o, or o behind you in the weekend's result). One open a person, three open in
// all, two a person a leg; the written ultimatums' own cap of two never counts these.
const DOWL=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const cqWhen=abs=>{const n=SL().length;return DOWL[dow(Math.floor(abs/n))]+" "+slotName(abs%n).toLowerCase()};
const cqDueAbs=u=>u.due*SL().length+u.dueSl;
// What a demand asks, without its day ("Pay Boyd $2,000"); the engine's own label is this, then " by " and the day.
const demandStem=u=>u.tpl==="pay"?"Pay "+(P[u.k]?P[u.k].n:"")+" "+$$(u.n):u.tpl==="drop"?"End it with "+(P[u.o]?P[u.o].n:""):"Beat "+(P[u.o]?P[u.o].n:"")+" on the water";
// A pack's own label (own) is left as written. A row from before own was kept is the engine's when it reads like one.
const demandOwn=u=>u.own!=null?!!u.own:!String(u.label||"").startsWith(demandStem(u)+" by ");
// A demand's day has moved (a gap, time served, or a late first hearing): the engine's label names the new day.
function demandRelabel(u){if(!demandOwn(u))u.label=demandStem(u)+" by "+cqWhen(cqDueAbs(u))}
function demandAdd(k,d={}){
  if(!S||!P[k])return null;const g=leg();if(g&&g.kind==="epi")return null;
  const tpl=d.tpl,o=d.o&&P[d.o]?d.o:null,n=tpl==="pay"?Math.max(0,Math.round(d.n||0)):0,live=cqDemands();
  if(!["pay","drop","beat"].includes(tpl)||(tpl==="pay"&&!n)||(tpl!=="pay"&&!o))return null;
  // Only a lover demands that you drop someone, and only someone who is your partner can be dropped.
  if(tpl==="drop"&&(!romOk(k)||!partnerK(o)))return null;
  if(live.some(u=>u.k===k)||live.length>=3||S.ult.filter(u=>u.kind==="demand"&&u.k===k&&u.leg===S.leg).length>=2)return null;
  const n4=SL().length,sl=Math.max(1,d.slots!=null?d.slots:6),abs=now()+sl;
  // Beating someone needs water to do it on: an Evening or a Night before the demand falls due.
  if(tpl==="beat"){let ok=false;for(let a=now();a<=abs;a++)if(["e","n"].includes(slotId(a%n4)))ok=true;if(!ok)return null}
  // sl is the window it gives and at0 the slot it was made, so one heard late still gets its whole window.
  const u={k,id:d.id||"cq_"+tpl+"_"+k+"_"+(++CQ().seq),due:Math.floor(abs/n4),dueSl:abs%n4,done:0,shown:d.shown?1:0,kind:"demand",tpl,o,n,
    stake:["lock","ban","heat","rumor","break"].includes(d.stake)?d.stake:partnerK(k)?"break":"lock",
    label:d.label?HOOK.tok(d.label,k):"",own:d.label?1:0,sl,at0:now(),leg:S.leg};
  if(!u.own)demandRelabel(u);
  if(tpl==="pay"&&k==="boyd")u.d0=S.debt.boyd;
  S.ult.push(u);pp(k).ult=u.id;
  if(!u.shown)pq("ult:"+k);
  return u;
}
const demandMet=u=>u.tpl==="drop"?!partnerK(u.o):flagOn(u.id)||(u.tpl==="pay"&&u.d0!=null&&S.debt.boyd<=u.d0-u.n);
const DEMAND_SAY={pay:"Don't make me come looking.",drop:"Them, or me. Pick.",beat:"Or stop talking to me about racing."};
// What EV.ult (love.js) plays for a demand: the demand itself the first time (its label, and a line from whoever made
// it), then how it ended.
function demandPlay(u){
  const k=u.k,q=P[k];if(!q)return;
  if(!u.shown){u.shown=1;
    // A demand nobody heard when it was made (it came during "Skip to …", or waited behind a chain of scenes) starts its
    // clock when it is first said: the whole window it was given, counted from now. A row from before at0 was kept
    // counts its window back from its day.
    const late=now()-(u.at0!=null?u.at0:cqDueAbs(u)-(u.sl||6));
    if(late>0){const n4=SL().length;let abs=cqDueAbs(u)+late;
      if(u.tpl==="beat"){let ok=false;for(let a=now();a<=abs;a++)if(["e","n"].includes(slotId(a%n4)))ok=true;while(!ok&&!["e","n"].includes(slotId(abs%n4)))abs++}
      u.due=Math.floor(abs/n4);u.dueSl=abs%n4;u.at0=now();u.ovd=0;demandRelabel(u)}
    cut(q.n,[Object.assign({bg:S.at,who:[[k,"cold"]],cap:u.label+".",say:[[k,DEMAND_SAY[u.tpl]]]},HOOK.where(k)===S.at?{}:{kind:"phone"})],[["Go on",0]],{src:"ult:"+u.id,k});return}
  demandEnd(u,demandMet(u));
}
// Met: bond and trust +6. Missed, by its stake: lock (three days and a scar), ban (and their place closed), heat (a tip to
// the patrol), rumor (a blind item), break (a partner steps back). The miss is kept by leg, for the live lines.
function demandEnd(u,met){
  const k=u.k,q=P[k];u.done=1;u.met=met?1:0;if(!q)return;
  const far=HOOK.where(k)!==S.at;let cap="You did what you said.";
  if(met){bond(k,6);trust(k,6)}
  else{
    CQ().miss[k]=S.leg;cap="The day came. You didn't.";
    if(u.stake==="lock"){lockSet(k,{days:3,why:"demand",cost:{b:0,t:0},quiet:1});scar(k,8,5);cap+=" "+q.n+" is done talking."}
    else if(u.stake==="ban"){lockSet(k,{ban:1,why:"demand",cost:{b:0,t:0},quiet:1});const v=venueOf(k);if(v)banSet(v,{by:k,why:"demand"});cap+=" The door is shut."}
    else if(u.stake==="heat"){if(tipHeat(15))cap+=" Somebody made a call to the patrol."}
    else if(u.stake==="rumor"){rumorLog({tag:"blind",actor:k,feed:1});pressAdd(RUM_BLIND.any,"blind");cap+=" Now the Feed has a blind item."}
    else if(partnerK(k)){setSt(k,8);cap+=" "+q.n+" needs time away from you."}
    else{lockSet(k,{days:3,why:"demand",cost:{b:0,t:0},quiet:1});cap+=" "+q.n+" is done talking."}
  }
  cqCard(q.n,k,cap,far,met?"flat":"cold");
  if(S.ult.some(y=>y.k===k&&!y.done&&ultDue(y)))pq("ult:"+k);
}
// What a person's menu offers toward an open demand: paying the one who asked, or ending it with the one named.
function demandActs(k,remote){
  const out=[];if(!S||!P[k])return out;
  for(const u of cqDemands()){
    if(u.tpl==="pay"&&u.k===k)out.push(["Pay "+P[k].n+" "+$$(u.n),()=>{
      S.cash-=u.n;if(k==="boyd"){if(S.debt.boyd>0)FX.debt({boyd:-Math.min(u.n,S.debt.boyd)})}else if(S.debt[k]>0)FX.debt({[k]:-Math.min(u.n,S.debt[k])});
      flagSet(u.id);demandEnd(u,true)},S.cash<u.n]);
    if(u.tpl==="drop"&&u.o===k&&partnerK(k))out.push(["End it with "+P[k].n,()=>{
      setSt(k,4);bond(k,-6);log("You end it with "+P[k].n+".");cqCard(P[k].n,k,"You say it plainly. It's over.",!!remote,"down");demandEnd(u,true)}]);
  }
  return out;
}
const talkMenuCq0=talkMenu;
talkMenu=function(k){
  if(lockOf(k))return lockedMenu(k,false);
  const m=talkMenuCq0(k),ex=demandActs(k,false);
  if(ex.length){let at=m.findIndex(x=>x&&x[0]==="Leave");if(at<0)at=m.length;m.splice(at,0,...ex)}
  return m;
};
// Every slot: a demand nobody can meet any more is void, with no penalty (the issuer's pack is gone, the season is in
// its epilogue, the one to drop is not loaded, or a race against someone who has left town); one that is met or due
// comes to you.
function ultTick(epi){
  for(const u of cqDemands()){
    if(epi||!P[u.k]||(u.tpl!=="pay"&&!P[u.o])||(u.tpl==="beat"&&!(HOOK.inTown(u.k)&&HOOK.inTown(u.o)))){u.done=1;u.void=1;continue}
    if(demandMet(u)||ultDue(u))pq("ult:"+u.k);
  }
}
// Days that pass off the calendar (a gap between legs, time served) do not count against a demand, and its label names
// the day it now falls due.
GAP_HOOKS.push(days=>{
  const n4=SL().length;
  for(const u of cqDemands()){u.due+=days;if(u.at0!=null)u.at0+=days*n4;demandRelabel(u)}
  if(days>0)CQ().gj=1;
});
// "Skip to …" stops for a demand made on the way that nobody has heard yet, so it is heard in time to meet it. Its scene
// is queued again in case it was lost, so the stop always ends in it being said.
HOOK.skipStop=()=>{const u=cqDemands().find(x=>!x.shown&&P[x.k]);if(!u)return "";pq("ult:"+u.k);return P[u.k].n+" wants a word."};
// A tip to the patrol: heat, but never past one under the fourth bar, and no conduct tag, so never a raid or a warrant.
// tipRoom is how much heat a tip could still add.
const tipRoom=()=>{const bars=arr(((T.rules||{}).heat||{}).bars||[20,40,60,80,95]);return crimeOk()?Math.max(0,(bars[3]!=null?bars[3]:80)-1-heatNow()):0};
function tipHeat(n){
  const d=Math.min(n,tipRoom());
  if(d<=0)return 0;heatAdd(d);return d;
}

// ---------- schedule overrides ----------
// CQ().ov[k] = {at, abs}: k is at that place for that one slot, whatever their schedule says. Refused when the slot has a
// fixed item, for someone who owns a beat that is waiting somewhere, for the slot right after another override, and at a
// bar at Night for someone shielded from nightlife. The wrap of HOOK.where reads it.
let OVLOCK=0;
const cqOwnsBeat=k=>{if(OVLOCK)return false;OVLOCK=1;
  try{return Object.values(BEAT).some(b=>b.k===k&&!b.fixed&&!b.ev&&!b.in&&b.at&&!seenB(b)&&timeOk(b)&&whenOk(b.k,noChance(b.when)))}finally{OVLOCK=0}};
const cqBar=at=>!!L[at]&&(arr(L[at].roles).some(x=>x==="bar"||x==="party")||/bar|party|club/.test(L[at].kind||""));
function ovSet(k,at,abs){
  at=HOOK.resolve(at)||at;if(abs==null)abs=now();
  const g=leg();if(!S||!g||!P[k]||!L[at]||!HOOK.inTown(k)||abs<now())return false;
  const n4=SL().length,s=slotId(abs%n4),wd=Math.floor(abs/n4)-legStart(g)+1,c=CQ(),was=c.ov[k];
  if(fixedBeat(g.id,wd,s,true)||seamAt(g,wd,s))return false;
  if(cqOwnsBeat(k)||(was&&was.abs===abs-1))return false;
  if(s==="n"&&shieldK(k,"nightlife")&&cqBar(at))return false;
  c.ov[k]={at,abs};return true;
}
{const where1=HOOK.where;HOOK.where=k=>{
  const o=S&&S.cq&&S.cq.ov&&S.cq.ov[k];
  if(o&&!OVLOCK&&o.abs===now()&&L[o.at]&&P[k]&&HOOK.inTown(k)&&!cqOwnsBeat(k))return o.at;
  return where1(k)}}
// Every slot: someone with a claim on you at jealousy 60 is at your door in the Morning (once in three days each), and
// whoever made a demand comes to where you stay once on the day it falls due. Overrides more than a slot old are dropped.
function ovTick(){
  const c=CQ(),home=placeOf("stay"),t=now();
  for(const k in c.ov)if(c.ov[k].abs<t-1)delete c.ov[k];
  for(const at in c.bp)if(c.bp[at]!==t)delete c.bp[at];
  if(!home)return;
  if(slotId(S.sl)==="m")for(const k of claimsK().sort()){const p=S.pp[k];
    if(P[k]&&p.jl>=60&&!lockOf(k)&&(p.ovDn==null||S.dn-p.ovDn>=3)&&ovSet(k,home,t))p.ovDn=S.dn}
  for(const u of cqDemands())if(u.due===S.dn&&!u.ovd&&ovSet(u.k,home,t))u.ovd=1;
}

// ---------- people's own clocks ----------
// How many days since day d the spine has seen. The calendar jumps over a gap between legs and over time served, and
// conseqTick keeps each jump in CQ().off as [the last day it skipped, how many], so those days never count here.
function cqAge(d){
  const c=CQ(),b=Math.max(d==null?c.d0:d,c.d0);let a=S.dn-b;
  for(const [e,n] of arr(c.off))if(e>b)a-=Math.min(n,e-b);
  return Math.max(0,a);
}
// Run once a day, each at most once a person a leg, and never on a day the spine did not see (ages are cqAge: from the
// day it first saw this save, skipping the days the calendar jumped over). drift: someone you are flirting with or
// seeing, in town and untouched for four days while your last result was fourth or worse, cools and is at a rival's side
// tonight. collect: Boyd's money, a week old, becomes a demand (never in a town without crime). poach: someone close and
// neglected on your crew takes another team's calls until you pay to keep them.
function clocksDay(){
  if(!CR().clocks)return;const c=CQ(),g=leg();if(!g)return;
  const fired=(id,k)=>c.clk[id+":"+k]===S.leg,mark=(id,k)=>{c.clk[id+":"+k]=S.leg};
  const n4=SL().length,eve=S.dn*n4+Math.max(0,slotIdx("e")),bad=(tab().last!=null&&tab().last>=4)||tab().lastBand==="dnf";
  if(bad)for(const k of Object.keys(S.pp).sort()){const p=S.pp[k];
    if(!P[k]||!p.met||!romOk(k)||(p.st!==1&&p.st!==2)||!HOOK.inTown(k)||lockOf(k)||fired("drift",k)||cqAge(p.cx)<4)continue;
    const rv=rivalIds().filter(o=>o!==k&&HOOK.inTown(o)&&((S.rv[o]||{}).g||0)>=40).sort((a,b)=>S.rv[b].g-S.rv[a].g||(a<b?-1:1))[0];
    if(!rv)continue;
    mark("drift",k);spAdd(k,-8);p.mood="down";
    const at=schedOf(rv,slotHour(Math.max(0,slotIdx("e"))));if(at&&eve>=now())ovSet(k,at,eve);
    rumorLog({tag:"drift",target:k});
  }
  if(crimeOk()&&P.boyd&&S.pp.boyd&&S.pp.boyd.met&&S.debt.boyd>0&&S.debt.since!=null&&cqAge(S.debt.since)>=7&&!fired("collect","boyd")
    &&!cqDemands().some(u=>u.k==="boyd")&&demandAdd("boyd",{tpl:"pay",n:Math.min(S.debt.boyd,2000),slots:8,stake:"heat"}))mark("collect","boyd");
  for(const k of betrayers()){const p=S.pp[k];
    if(!P[k]||!p.met||lockOf(k)||fired("poach",k)||cqAge(p.nb)<LR().neglect.days)continue;
    if(!(arr(g.crew).includes(k)||P[k].trav||p.trav))continue;
    mark("poach",k);lockSet(k,{days:3,amend:{pay:1500},why:"poached"});rumorLog({tag:"defect",target:k});
  }
}

// ---------- collisions ----------
// After a move that landed, with no dialog open and no fixed item waiting: the first live tension you walked into plays,
// at most one a day and each kind once in three days. None uses the slot.
const COLL=[
  // Someone with a claim on you, jealous and elsewhere in town, walks in while you stand with someone you have spark with.
  // What they walk in on is evidence: an open secret about that person, kept from them, is what they confront you with
  // (and, learnt this way, it is not confronted again when word reaches them); with none, it is jealousy with nothing
  // to find.
  ["jealous",()=>{
    const here=HOOK.present(S.at).filter(k=>romOk(k)&&rumMet(k)&&S.pp[k].sp>=30).sort()[0];if(!here)return null;
    const o=claimsK().filter(o=>o!==here&&P[o]&&S.pp[o].jl>=60&&HOOK.inTown(o)&&HOOK.where(o)!==S.at&&!lockOf(o))
      .sort((a,b)=>S.pp[b].jl-S.pp[a].jl||(a<b?-1:1))[0];
    return o?{o,here}:null},
   x=>{const p=pp(x.o),j=p.jlt,i=arr(S.sec).findIndex(s=>!s.done&&s.k===x.here&&rumKept(s).includes(x.o));
     if(i>=0){const f=arr(S.rumors).find(f=>f.id===S.sec[i].fid);if(f){if(!f.cf.includes(x.o))f.cf.push(x.o);rumLearn(f,x.o)}}
     confront(i,x.o);p.jlt=j}],
  // Boyd's money is a week old and nobody has set a date: his man does.
  ["collector",()=>crimeOk()&&P.boyd&&S.pp.boyd&&S.pp.boyd.met&&S.debt.boyd>0&&S.debt.since!=null&&cqAge(S.debt.since)>=7
      &&(S.c==="mia"||HOOK.inTown("boyd"))&&!cqDemands().some(u=>u.k==="boyd")?{}:null,
   ()=>{const n=Math.min(S.debt.boyd,S.cash,1500),due=DOWL[dow(Math.floor((now()+8)/SL().length))];
     cut("Boyd's man",[{bg:S.at,who:[],cap:"A man off Boyd's dock is waiting by your ski. He knows the number to the dollar."}],
       [["Pay now · "+$$(n),()=>{S.cash-=n;FX.debt({boyd:-n});trust("boyd",2)},n<=0],
        ["Give me till "+due,()=>{demandAdd("boyd",{tpl:"pay",n:Math.min(S.debt.boyd,2000),slots:8,stake:"heat",shown:1})}]],{src:"col:collector"})}],
  // Two bars showing, and you walk onto the water or into the pits: the patrol is reading hulls.
  ["sweep",()=>crimeOk()&&lightBars()>=2&&!!L[S.at]&&arr(L[S.at].roles).some(x=>x==="water"||x==="pits")?{}:null,
   (x,from)=>cut("Marine patrol",[{bg:S.at,who:[],cap:"A patrol boat idles off the ramp, lights low. An officer is reading hulls."}],
     [["Hands easy",()=>{if(S.dirty>0)crime(4);else heatAdd(-2)}],["Back out",()=>{if(from&&L[from])S.at=from;crime(2)}]],{src:"col:sweep"})],
  // A rival on the water with a grudge of 60 is standing where you just walked in.
  ["rival",()=>{const k=rivalIds().filter(k=>HOOK.where(k)===S.at&&((S.rv[k]||{}).g||0)>=60&&!lockOf(k)).sort((a,b)=>S.rv[b].g-S.rv[a].g||(a<b?-1:1))[0];return k?{k}:null},
   x=>{const k=x.k;meet(k);
     cut(P[k].n,[{bg:S.at,who:[[k,"cold"]],say:[[k,"You. Water. Now. Unless you'd rather keep walking."]]}],
       [["Take it",()=>runGrudgeRace(k),!!S.impound||S.en<12],["Walk past",()=>{const v=rvOf(k);v.r=cl(v.r-3);rumorLog({tag:"backdown",target:k})}]],{src:"col:rival",k})}],
  // You are known, in a bar, beside someone you are more than friends with: a phone comes up.
  ["paparazzi",()=>{if(S.fol<150000||!cqBar(S.at))return null;
     const k=HOOK.present(S.at).filter(k=>romOk(k)&&rumMet(k)&&S.pp[k].st>=1&&S.pp[k].st!==4).sort((a,b)=>S.pp[b].sp-S.pp[a].sp||(a<b?-1:1))[0];return k?{k}:null},
   x=>{const k=x.k;rumorLog({tag:"seen",target:k,feed:1});if(!S.clip)FX.clip([3,"You and "+P[k].n+", caught in one frame",0,k]);
     cut("Flash",[{bg:S.at,who:[[k,pp(k).mood]],cap:"A phone comes up across the room. Somebody just got the two of you in one frame."}],[["Go on",0]],{src:"col:paparazzi",k})}],
];
function rollCollision(from){
  if(!S||!S.made||S.over||BUSY||open()||!CR().collide)return false;
  const g=leg();if(!g||g.kind==="epi"||fixedNow())return false;
  const c=CQ();if(c.colDn===S.dn)return false;
  for(const [id,when,play] of COLL){
    if(c.col[id]!=null&&S.dn-c.col[id]<3)continue;
    const x=when();if(!x)continue;
    c.col[id]=S.dn;c.colDn=S.dn;play(x,from);return id;
  }
  return false;
}

// ---------- the slot hook ----------
// Runs at the start of every slot, after the weekend is booked (5.3): locks, the weekend's fact, the bus, demands, once a
// day the clocks, then the overrides. It only writes the save and queues events; it never opens a dialog itself. In the
// epilogue only locks run, and open demands are void.
function conseqTick(){
  if(!S||S.over||BUSY)return;
  const g=leg(),c=CQ();
  // Days the calendar jumped over (a gap between legs, time served: the gap hooks set gj, or the leg changed) are kept
  // for cqAge. sd and lg are the day and leg this last ran on.
  if(c.sd!=null&&S.dn-c.sd>1&&(c.gj||c.lg!==S.leg)){const o=c.off||(c.off=[]);o.push([S.dn-1,S.dn-c.sd-1]);while(o.length>12)o.shift()}
  c.sd=S.dn;c.lg=S.leg;c.gj=0;
  lockTick();
  if(g&&g.kind==="epi"){ultTick(true);return}
  rumRace();rumorTick();ultTick(false);
  if(c.dn!==S.dn){c.dn=S.dn;clocksDay()}
  ovTick();
}
slotHook(5.9,"conseq",conseqTick);

// ---------- the vocabulary ----------
// What a person's gate asks for (people.json gate {stat, min, refusal}): wins, clout (followers), cash, heat or bond.
function gatePass(k){
  const g=P[k]&&P[k].gate;if(!g||!g.stat)return true;const p=S.pp[k];
  const v=g.stat==="wins"?tab().wins||0:g.stat==="clout"?S.fol:g.stat==="cash"?S.cash:g.stat==="heat"?heatNow():g.stat==="bond"?(p?p.b:st0(k).b??5):0;
  return v>=(g.min||0);
}
// A place's district (city.json places.<id>.district); until a pack names districts, every place is its own.
const districtOf=at=>(L[at]&&L[at].district)||at;
WHEN.faction=v=>inr(S.faction||"none",v);
WHEN.locked=(v,k)=>!!P[k]&&!!lockOf(k)===v;
WHEN.banned=(v,k)=>!!P[k]&&!!(S.pp[k]&&S.pp[k].banned)===v;
WHEN.gate=(v,k)=>!!P[k]&&gatePass(k)===v;
WHEN.ban=v=>arr(v).some(x=>!!banAt(HOOK.resolve(x)||x));
WHEN.ultopen=(v,k)=>{const l=cqDemands().filter(u=>u.k===k);return v===true?l.length>0:v===false?!l.length:l.some(u=>u.id===v||u.tpl===v)};
WHEN.district=v=>inr(districtOf(S.at),v);
WHEN.clock=(v,k)=>{const c=CQR().clk||{};return arr(v).some(id=>c[id+":"+k]===S.leg)};
// faction commits you to a lane (only from none); betray switches lanes. lock: days, "ban", or {days, ban, why, amend}.
// unlock ends it. ban closes a place (true: the owner's own; a place; or {at, days, why}); unban opens it (true: every
// door the owner closed). ov: [place, slots] puts the owner there that many slots from now (the next slot unless given).
// offend: a dealbreaker of the owner's was crossed (three days; snitching is for good). A demand is ult with an object.
FX.faction=v=>{factionSet(v)};
FX.betray=v=>{factionBetray(v)};
FX.lock=(v,k)=>{if(P[k])lockSet(k,typeof v==="number"?{days:v}:v==="ban"?{ban:1}:v&&typeof v==="object"?v:{})};
FX.unlock=(v,k)=>{if(P[k])lockLift(k)};
FX.ban=(v,k)=>{const o=v&&typeof v==="object"?v:{},at=v===true?venueOf(k):typeof v==="string"?v:o.at;if(at)banSet(at,{by:P[k]?k:"",days:o.days,why:o.why})};
FX.unban=(v,k)=>{const B=cqBans();if(v===true){for(const key in B)if(B[key].by===k)delete B[key]}else delete B[banKey(HOOK.resolve(v)||v)]};
FX.ov=(v,k)=>{if(!P[k])return;const a=arr(v);ovSet(k,a[0],now()+(a[1]==null?1:a[1]))};
FX.offend=(v,k)=>{if(!P[k]||!arr(P[k].dealbreaker).includes(v))return;lockSet(k,v==="snitching"?{ban:1,why:v}:{days:3,why:v})};
