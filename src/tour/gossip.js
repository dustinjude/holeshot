// ---------- the gossip and witness bus ----------
// Joined into tour.js at //@gossip (docs/tour/STORY_REHAUL_V2.md 5.2). The town's memory of what you did: S.rumors holds
// up to 40 facts, each {id, tag, actor, target, where, day, slot, at0, witness, secret, leaked, via, knownBy, read, x, w,
// feed, hop, sec, cf, tri, dead}. A public fact travels through people's ties one slot after it happened, the Feed carries
// a feed fact to everyone you have met a slot later, and a second ring follows at four slots. A secret fact goes nowhere
// unless there is evidence: someone in the scene who saw it, a posted clip of the person it is about, or somebody who
// decides to burn you. Nothing here rolls dice.
//
// It plugs in by assignment only: wrappers round FX.secret, FX.debt, post and sign (fame.js, sponsor.js), the hooks
// HOOK.onDate, HOOK.onSt and HOOK.onCrime that love.js, folk.js and law.js call, HOOK.rumorSay for greetings, and the
// effects rumor, hush and spread. conseq.js runs rumorTick from its slot hook.

// The switches and numbers of the consequence spine (tour.json rules.conseq), with these under them.
const CQDEF={factionAuto:false,clocks:true,collide:true,tri:true,banPay:1500,factions:true};
const CR=()=>Object.assign({},CQDEF,(T&&T.rules&&T.rules.conseq)||{});
// The spine's corner of the save, made on first use by whatever writes to it: the fact counter, the day the daily clocks
// last ran, the day the spine first saw this save (so an old save's clocks start from now), the clocks fired per leg,
// schedule overrides, collisions by day, the ban panels shown, the weekend already told, the story gate in play (Phase
// B), the leg of the last tip to the patrol and the demands missed. A reader that must not write uses CQR.
const CQ=()=>S.cq||(S.cq={seq:0,dn:-1,d0:S.dn,clk:{},ov:{},col:{},bp:{},race:"",gate:null,tipLeg:"",miss:{}});
const CQR=()=>(S&&S.cq)||{};

const RUM_MAX=40,RUM_DAYS=21;
const ROMTAG=new Set(["kiss","tryst","date","official","split","seen","clip","drift"]);
const CRIMETAG=new Set(["heat","debt","dirt"]);
// How much a fact matters when a person chooses what to bring up.
const RUM_W={tryst:5,betray:5,kiss:4,official:4,split:4,ban:4,dirt:4,sabotage:4,date:3,seen:3,walkout:3,heat:3,debt:3,win:3,faction:3,defect:3,
  podium:2,dnf:2,clip:2,sponsor:2,apology:2,drift:2,backdown:2,blind:2,loss:1,amend:1};
// What someone who has heard says to your face, one line a tag ({X} is the person the fact is about).
const RUM_SAY={win:"Heard you took it. Don't get comfortable.",podium:"A podium. People noticed. So did I.",
  loss:"Saw the result. You've had better days.",dnf:"Heard you didn't finish. The dock's talking.",
  kiss:"You and {X}. People talk.",tryst:"You and {X}. People talk.",date:"You and {X}. People talk.",seen:"You and {X}. People talk.",
  clip:"You and {X}, all over the Feed. Cute.",drift:"{X} isn't waiting around for you. I saw.",
  official:"So it's official with {X}. Bold.",split:"Heard you and {X} are done.",
  sponsor:"New money on your hull, I hear.",heat:"Patrol's asking about a ski like yours.",debt:"Word is you owe the river.",
  dirt:"Your name came up next to {X}'s. Not kindly.",sabotage:"Word is somebody touched your ski before the moto.",walkout:"{X} isn't speaking to you. Everybody knows.",
  ban:"{X} shut the door on you. I heard.",faction:"You picked a side. People keep count.",betray:"You turned on {X}. That gets around.",
  apology:"Saw you eat it in public. Took nerve.",amend:"Heard you made it right with {X}.",defect:"{X} is taking calls from other teams.",
  backdown:"Heard you walked past {X}. Noted.",blind:"People are saying things about you."};
const RUM_CLAIM="{X}. I had to hear it from someone else.";
// The same facts as the Feed prints them, for the public seam (CITY.api.rumors).
const RUM_TEXT={win:"You took the win.",podium:"You made the podium.",loss:"A finish off the podium.",dnf:"You did not finish.",
  kiss:"You and {X} were seen close.",tryst:"You and {X} left together.",date:"You and {X} were out together.",
  seen:"You and {X}, caught in one frame.",clip:"A clip of you and {X} is going round.",official:"You and {X} are official.",
  split:"You and {X} are over.",drift:"{X} was seen with someone else.",sponsor:"You signed a new sponsor.",
  heat:"The patrol is asking about your ski.",debt:"You owe money on the river.",dirt:"Your name is tied to {X}'s business.",
  sabotage:"Somebody cut a fuel line in the pits.",
  walkout:"{X} is not speaking to you.",ban:"{X} has shut you out.",faction:"You picked your side.",betray:"You turned on {X}.",
  apology:"You owned it in public.",amend:"You made it right with {X}.",defect:"{X} is talking to another team.",
  backdown:"You walked past {X}'s challenge.",blind:"People are talking about you."};
// A blind item for the Feed: it never names anyone, and a line about crime never prints the player's name.
const RUM_BLIND={love:"Blind item: which rider left the party early, and who left with them?",
  crime:"Blind item: the patrol has a hull colour and is asking round the docks.",
  any:"Blind item: somebody on the tour has a secret, and it is getting loud."};

const rumMet=k=>!!(k&&P[k]&&S.pp[k]&&S.pp[k].met);
const rumName=k=>k&&k!=="you"?whoName(k):"";
const rumFill=(line,f)=>{const n=rumName(f.target);return n?String(line).replace(/\{X\}/g,n):/\{X\}/.test(line)?"":String(line)};
// The people in the panel whose choice is being carried out (tour.js TAPPED), never whoever happens to stand at the place.
const rumScene=()=>{const pn=TAPPED&&TAPPED[3];return pn?[...new Set(arr(pn.who).map(w=>Array.isArray(w)?w[0]:w).filter(k=>typeof k==="string"&&P[k]))]:[]};
const rumTie=(a,b)=>Math.max((P[a]&&P[a].ties&&P[a].ties[b])||0,(P[b]&&P[b].ties&&P[b].ties[a])||0);
const rumAlly=(a,b)=>arr(P[a]&&P[a].allyOf).includes(b)||arr(P[b]&&P[b].allyOf).includes(a);
const rumRival=(a,b)=>arr(P[a]&&P[a].rivalOf).includes(b)||arr(P[b]&&P[b].rivalOf).includes(a);
// The love secrets a fact stands for (S.sec[i].fid is the only link), the first still open, and who each is kept from.
const rumSecs=f=>{const out=[];if(f.sec)arr(S.sec).forEach((s,i)=>{if(s.fid===f.id)out.push(i)});return out};
const rumSecI=f=>{const l=rumSecs(f),i=l.find(j=>!S.sec[j].done);return i!=null?i:l.length?l[0]:-1};
const rumKept=s=>(s.o==="*"?claimsK().filter(o=>o!==s.k):[s.o]).filter(o=>P[o]);
// The Feed's own headlines, kept to the newest forty like the press.
function pressAdd(x,tag){S.press.unshift({x:String(x),src:"blind",tag:tag||"blind",leg:S.leg,dn:S.dn});S.press.length=Math.min(S.press.length,40)}

// ---------- logging a fact ----------
// o is {tag, target, actor, secret, witness, from, x, w, feed, sec, si, ref}. The same tag about the same person on the same
// day is one fact. A fact about romance is only ever about someone who can be romanced (25 or older, not shielded).
// A secret's witness is someone the tapped panel showed, other than the person it is about: first anyone the secret is
// kept from (o.from), else whoever is most tied to one of them, else the lowest id. A pack may name the witness itself.
// With nobody in the panel, the jealous one is the witness: someone it is kept from, with a claim on you and jealousy of
// 60 or more, who is where you are when it happens (the most jealous, then the lowest id).
const rumStalker=from=>from.filter(o=>P[o]&&rumMet(o)&&claimK(o)&&S.pp[o].jl>=60&&HOOK.inTown(o)&&!HOOK.lockOf(o)&&HOOK.where(o)===S.at)
  .sort((a,b)=>S.pp[b].jl-S.pp[a].jl||(a<b?-1:1))[0]||null;
function rumWitness(who,from){
  const c=who.slice().sort();if(!c.length)return rumStalker(from);
  const hit=c.find(k=>from.includes(k));if(hit)return hit;
  let best=null,bw=0;for(const k of c)for(const o of from){const w=rumTie(k,o);if(w>bw){bw=w;best=k}}
  return best||c[0];
}
function rumorLog(o){
  if(!S||!o||!o.tag)return null;
  const tag=String(o.tag),target=o.target&&P[o.target]?o.target:null;
  if(ROMTAG.has(tag)&&!romOk(target))return null;
  const list=S.rumors||(S.rumors=[]),who=rumScene().filter(k=>k!==target),from=arr(o.from);
  const wit=!o.secret?null:o.witness===false?null:typeof o.witness==="string"?(P[o.witness]?o.witness:null):rumWitness(who,from);
  let f=list.find(x=>!x.dead&&x.tag===tag&&(x.target||null)===target&&x.day===S.dn);
  if(f){
    if(!o.secret&&f.secret&&!f.leaked){f.secret=0;f.at0=now();f.hop=0}
    if(!f.witness&&wit)f.witness=wit;
    if(o.x&&!f.x)f.x=o.x;if(o.feed)f.feed=1;if(o.sec)f.sec=1;
  }else{
    f={id:"f"+(++CQ().seq),tag,actor:o.actor||"you",target,where:S.c+":"+S.at,day:S.dn,slot:slotId(S.sl),at0:now(),witness:wit||null,
      secret:o.secret?1:0,leaked:0,via:null,knownBy:[],read:[],x:o.x||null,w:o.w!=null?o.w:RUM_W[tag]||2,feed:o.feed?1:0,hop:0,sec:o.sec?1:0,
      cf:[],tri:[],dead:0};
    if(o.ref)f.ref=o.ref;
    list.push(f);
  }
  // The love secret this fact stands for is tied to it before anyone learns it, so a witness it is kept from confronts.
  if(o.si!=null&&S.sec[o.si])S.sec[o.si].fid=f.id;
  rumLearn(f,target);rumLearn(f,f.witness);
  if(!f.secret)for(const k of who)rumLearn(f,k);
  rumPrune();
  return f;
}
// k learns a fact: only someone you have met. Learning prices the loyalty triangles once, and someone a love secret is
// kept from confronts you about it, once.
function rumLearn(f,k){
  if(!rumMet(k)||f.knownBy.includes(k))return false;
  f.knownBy.push(k);
  if(k===f.target||k===f.actor)return true;
  rumTri(f,k);
  if(f.sec&&!f.cf.includes(k)){const i=rumSecI(f),s=i>=0?S.sec[i]:null;
    if(s&&!s.done&&s.k!==k&&rumKept(s).includes(k)){f.cf.push(k);pq("conf:"+i+":"+k)}}
  return true;
}
// Facts die three weeks on. Over forty, the dead go first, then the oldest.
function rumPrune(){
  const l=S.rumors;if(!l)return;
  for(const f of l)if(!f.dead&&S.dn-f.day>=RUM_DAYS)f.dead=1;
  while(l.length>RUM_MAX){const i=l.findIndex(f=>f.dead);l.splice(i<0?0:i,1)}
}

// ---------- loyalty triangles ----------
// What a fact costs with a third person, priced once as they learn it (f.tri): signing VOS costs Rory's trust and raises
// the rivals' grudge; being seen with someone makes everyone else with a claim or a crush jealous (unless the scene itself
// already did), and a rival's grudge rises when the someone is a rival; being walked out on, banned or backing down costs
// trust with that person's allies; going official or making up with someone costs trust with their rivals.
function rumTri(f,k){
  if(!CR().tri||f.tri.includes(k)||!P[k])return;
  const p=S.pp[k],X=f.target,isRi=x=>!!P[x]&&P[x].tour&&P[x].ri!=null;let hit=0;
  if(!p)return;
  if(f.tag==="sponsor"&&f.ref==="vos"){
    if(k==="rory"){trust(k,-8);hit=1}
    else if(isRi(k)){const x=rvOf(k);x.g=cl(x.g+6);hit=1}
  }
  if(X&&k!==X&&!f.sec){
    if(["kiss","date","seen"].includes(f.tag)&&(claimK(k)||p.sp>=50)){if(!(p.jlAt!=null&&p.jlAt>=f.at0))jlAdd(k,12);hit=1}
    if(["kiss","date","seen","official"].includes(f.tag)&&isRi(X)&&isRi(k)){const x=rvOf(k);x.g=cl(x.g+8);hit=1}
  }
  if(X&&k!==X){
    if(["walkout","betray","backdown","ban"].includes(f.tag)&&(rumAlly(k,X)||rumTie(k,X)>=3)){trust(k,-4);hit=1}
    if(["official","amend","apology"].includes(f.tag)&&rumRival(k,X)){trust(k,-6);hit=1}
  }
  if(hit)f.tri.push(k);
}

// ---------- travelling ----------
// One ring: everyone tied to someone who knows (a tie to someone out of town carries only at weight 3), their allies and
// rivals, everyone with a claim on you, and the rivals on the water.
function rumRing(f){
  const add=new Set();
  for(const a of f.knownBy.slice()){if(!P[a])continue;
    for(const o in P){if(o===a)continue;const w=rumTie(a,o);
      if((w>0&&(w>=3||HOOK.inTown(o)))||rumAlly(a,o)||rumRival(a,o))add.add(o)}}
  for(const o of claimsK())add.add(o);
  for(const o of rivalIds())add.add(o);
  for(const o of [...add].sort())rumLearn(f,o);
}
// A fact gets out: a love secret through love.js (its confrontation and Vale's contract follow), anything else by mark.
function rumLeak(f,via){
  if(f.dead||(f.secret&&f.leaked)||!f.secret)return false;
  const i=rumSecI(f),s=i>=0?S.sec[i]:null;
  if(s&&!s.out&&!s.done)leakNow(i,via);
  f.leaked=1;f.via=via;f.at1=now();f.hop=0;
  if(s)for(const o of rumKept(s))if(!f.cf.includes(o))f.cf.push(o);
  return true;
}
// A fact that stands for love secrets follows them: all confessed or settled, it is dead; one that got out through love's
// own leaks is out here too (love.js confronts, so nobody confronts twice); and a leak that a lie then covered (love.js
// clears out) is a secret again. A witness's word of mouth never sets out, so a lie does not unsay it.
function rumSync(f){
  const l=rumSecs(f);if(!l.length)return;
  if(l.every(i=>S.sec[i].done)){f.dead=1;return}
  const out=l.find(i=>S.sec[i].out&&S.sec[i].via&&!S.sec[i].done);
  if(out!=null){
    if(!f.leaked||f.via==="witness"){if(!f.leaked){f.at1=now();f.hop=0}f.leaked=1;f.via=S.sec[out].via}
    for(const o of rumKept(S.sec[out]))if(!f.cf.includes(o))f.cf.push(o);
  }else if(f.leaked&&f.via!=="witness"){f.leaked=0;f.via=null;f.hop=0}
}
// How a secret gets out by itself: a clip of the person it is about, posted since; or the witness talks after two slots
// (one if they are done with you). A witness at trust 60 and bond 35 covers for you. Someone the secret is kept from is
// no gossip: they came to you already. Love's own rule holds here too: a weightless secret and Quinn's never leak.
function rumSecret(f,t){
  const i=rumSecI(f),s=i>=0?S.sec[i]:null;
  if(s&&(!s.w||s.k==="quinn"))return;
  // Each clip leaks a secret once (f.cl is the slot of the last one that did), so a lie that held is not undone by the
  // clip that was lied about; a clip from before the spine kept slots counts from the day after it was posted.
  const X=f.target,n4=SL().length,cabs=c=>c.pabs!=null?c.pabs:c.posted*n4;
  const clip=X&&!(X===VALE&&flagOn(VDEAL))?arr(S.clips).filter(c=>c.who===X&&c.posted!=null&&cabs(c)>=f.at0&&cabs(c)>(f.cl!=null?f.cl:-1)).sort((a,b)=>cabs(b)-cabs(a))[0]:null;
  if(clip){f.cl=cabs(clip);rumLeak(f,"clip");return}
  const w=f.witness;if(!w||!P[w])return;
  if(s&&rumKept(s).includes(w))return;
  const p=S.pp[w]||{},tr=p.t!=null?p.t:50,bd=p.b!=null?p.b:5;
  if(tr>=60&&bd>=35)return;
  if(t-f.at0>=(tr<20?1:2)){f.leaked=1;f.via="witness";f.at1=t;f.hop=0}
}
// Every slot: facts age, secrets look for their evidence, and what is public moves on a ring.
function rumorTick(){
  const l=arr(S.rumors);if(!l.length)return;const t=now();
  for(const f of l){
    if(f.dead)continue;
    if(S.dn-f.day>=RUM_DAYS){f.dead=1;continue}
    if(f.sec){rumSync(f);if(f.dead)continue}
    if(f.secret&&!f.leaked)rumSecret(f,t);
    if(f.secret&&!f.leaked)continue;
    const age=t-(f.secret?f.at1!=null?f.at1:t:f.at0);
    if(f.hop<1&&age>=1){rumRing(f);f.hop=1}
    if(f.hop<2&&age>=2){if(f.feed)for(const k of Object.keys(S.pp).sort())rumLearn(f,k);f.hop=2}
    if(f.hop<3&&age>=4){rumRing(f);f.hop=3}
  }
  rumPrune();
}
// Somebody burns you (the spread effect, or a live line): the heaviest secret they know gets out, else word with no
// name on it. Either way the Feed carries a blind item. ok, when given, says which facts this person would ever pass on
// (a live line keeps romance from the young and the shielded, and crime from those shielded from it).
function rumorSpread(k,tag,ok){
  const c=arr(S.rumors).filter(f=>!f.dead&&f.secret&&!f.leaked&&(!tag||f.tag===tag)&&(!k||f.target===k||f.knownBy.includes(k))&&(!ok||ok(f)))
    .sort((a,b)=>b.w-a.w||a.at0-b.at0)[0];
  if(c)rumLeak(c,"rumor");else rumorLog({tag:tag||"blind",actor:k&&P[k]?k:"you",feed:1});
  const t=c?c.tag:tag||"blind";
  pressAdd(RUM_BLIND[ROMTAG.has(t)?"love":CRIMETAG.has(t)?"crime":"any"],"blind");
  return c||null;
}

// ---------- what people bring up ----------
// What k will speak of: nobody young or shielded from romance talks romance, and nobody shielded from crime, or in a town
// without it, talks crime.
const rumTalks=(k,f)=>(!ROMTAG.has(f.tag)||(!youngK(k)&&!shieldK(k,"romance")))&&(!CRIMETAG.has(f.tag)||(!shieldK(k,"crime")&&crimeOk()));
// The two unread facts that matter most to k. Never a fact k did or is the subject of. It only reads: a written greeting
// (HOOK.rumorSay) and a live line (talk.js) mark them read once they have been said.
function rumPick(k){
  if(!S||!P[k])return [];
  const score=f=>f.w+(ROMTAG.has(f.tag)&&claimK(k)?4:0)+(f.target&&rumTie(k,f.target)?2:0)+Math.max(0,3-(S.dn-f.day));
  return arr(S.rumors).filter(f=>!f.dead&&f.knownBy.includes(k)&&!f.read.includes(k)&&f.actor!==k&&f.target!==k&&rumTalks(k,f))
    .sort((a,b)=>score(b)-score(a)||a.at0-b.at0||(a.id<b.id?-1:1)).slice(0,2);
}
// The same two as lines for a greeting, marked read. fit, when given, says whether a list of lines still fits where they
// will be shown (the caption band, cut.js HOOK.fits): lines are added in order while it holds, and only the lines that
// are said are marked read, so one that would not fit waits for the next greeting.
HOOK.rumorSay=(k,fit)=>{
  const line=f=>f.x?HOOK.tok(f.x,k):rumFill(ROMTAG.has(f.tag)&&claimK(k)?RUM_CLAIM:RUM_SAY[f.tag]||RUM_SAY.blind,f)||RUM_SAY.blind;
  const out=[];
  for(const f of rumPick(k)){const l=line(f);if(fit&&!fit([...out,l]))break;out.push(l);f.read.push(k)}
  return out;
};
// The Feed's view of a fact, for the public seam.
const rumText=f=>rumFill(RUM_TEXT[f.tag]||RUM_TEXT.blind,f)||RUM_TEXT.blind;

// ---------- where facts come from ----------
// A secret made in a scene: a night, a kiss, or dirt, with whoever the panel showed as its witness.
{const sec0=FX.secret;FX.secret=(v,k,p)=>{const n=S.sec.length;sec0(v,k,p);if(S.sec.length<=n)return;
  const s=S.sec[S.sec.length-1];rumorLog({tag:s.kind==="crime"?"dirt":s.night?"tryst":"kiss",target:s.k,secret:1,sec:1,si:S.sec.length-1,from:rumKept(s)})}}
// A posted clip with someone in shot is on the Feed, and the slot it went up is kept, so "posted since" can be told.
{const post0=post;post=function(){const c=S.clip,g=post0();
  if(c&&c.posted!=null&&c.pabs==null){c.pabs=now();if(c.who)rumorLog({tag:"clip",target:c.who,feed:1})}return g}}
// A new sponsor is news. With rules.conseq.factionAuto on, signing VOS commits you to that lane (an event, never a scan
// of a loaded save).
{const sign0=sign;sign=function(k){const had=!!(k&&S.spon[k]);sign0(k);
  if(k&&!had&&S.spon[k]){rumorLog({tag:"sponsor",target:P[k]?k:null,ref:k,feed:1});if(k==="vos"&&CR().factionAuto&&!S.faction)factionSet("vos")}}}
// The first dollars owed to Boyd are a secret of their own; with factionAuto on they commit you to the river.
{const debt0=FX.debt;FX.debt=(v,k,p)=>{const was=S.debt.boyd>0;debt0(v,k,p);
  if(!was&&S.debt.boyd>0){rumorLog({tag:"debt",target:P.boyd?"boyd":null,secret:1});if(CR().factionAuto&&!S.faction)factionSet("boyd")}}}
// A date is seen unless the two of you are hidden; going official and splitting up likewise.
HOOK.onDate=k=>{if(P[k])rumorLog({tag:"date",target:k,secret:pp(k).hid?1:0})};
// clAt is the slot someone became your partner (any of love's partner states, from none of them): only word that came
// after it gives a partner cause to end it (talk.js defect_or_betray).
const RUM_PARTNER=[2,3,5,6,7,8];
HOOK.onSt=(k,old,s)=>{
  if(!P[k])return;const hid=pp(k).hid?1:0;
  if(RUM_PARTNER.includes(s)&&!RUM_PARTNER.includes(old))pp(k).clAt=now();
  if((s===3||s===5)&&old!==3&&old!==5)rumorLog({tag:"official",target:k,secret:hid});
  else if(s===4&&(CLAIMST.includes(old)||old===8))rumorLog({tag:"split",target:k,secret:hid});
};
// Conduct worth ten heat or more, with two bars showing after it, has the patrol asking round.
HOOK.onCrime=n=>{if(n>=10&&crimeOk()&&lightBars()>=2)rumorLog({tag:"heat"})};
// The weekend's result, told once when it is booked. It also settles a demand to beat someone they finished behind you.
function rumRace(){
  const x=S.res[S.leg];if(!x||!x.done||CQR().race===S.leg)return;
  CQ().race=S.leg;
  rumorLog({tag:x.band==="win"?"win":x.band==="pod"?"podium":x.band==="dnf"?"dnf":"loss",feed:1});
  for(const u of arr(S.ult))if(u.kind==="demand"&&!u.done&&u.tpl==="beat"&&arr(x.ahead).includes(u.o))flagSet(u.id);
}

// ---------- the vocabulary ----------
// rumor: a tag, or {tag, x, secret, witness, about, w, feed}; it is about the line's owner unless about names someone
// (or nobody, with about:null). hush: the facts about the owner stop travelling (true: all of them; a tag: those).
// spread: a secret about or known to the owner gets out (true: the heaviest; a tag: that one), with a blind item.
FX.rumor=(v,k)=>{const o=typeof v==="string"?{tag:v}:v||{};
  rumorLog({tag:o.tag,target:o.about!==undefined?o.about:P[k]?k:null,x:o.x,secret:o.secret?1:0,witness:o.witness,w:o.w,feed:o.feed?1:0})};
FX.hush=(v,k)=>{if(v===true&&!P[k])return;for(const f of arr(S.rumors))if(!f.dead&&(!P[k]||f.target===k)&&(v===true||f.tag===v))f.dead=1};
FX.spread=(v,k)=>{rumorSpread(P[k]?k:null,v===true?null:v)};
// heard: the owner has heard a fact with one of these tags. rumor: such a fact is alive at all (a tag, or {tag, target,
// leaked}: leaked true for one that is out, false for one still secret).
WHEN.heard=(v,k)=>!!P[k]&&arr(S.rumors).some(f=>!f.dead&&arr(v).includes(f.tag)&&f.knownBy.includes(k));
WHEN.rumor=v=>{const o=typeof v==="string"?{tag:v}:v||{};
  return arr(S.rumors).some(f=>!f.dead&&(o.tag==null||inr(f.tag,o.tag))&&(o.target==null||f.target===o.target)&&(o.leaked==null||(!f.secret||!!f.leaked)===o.leaked))};
