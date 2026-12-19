// ---------- fame ----------
// Joined into tour.js at //@fame (docs/tour/tech.md 2.9, 4.8; GDD 5.5). Followers and their thresholds, clips and
// posting them (with the viral roll), the weekend's booking (followers, sponsor mood, the book, claims, Nour's airtime and
// three headlines), the press from tr/press.json and the town's own lines, Wake Line's episodes and the Morning Tide.
//
// The one rule the press and the radio keep: a line about crime conduct (a crime-tagged pool, a radio row keyed on heat,
// the bars or the description) never prints {me} or {mylast}, only {mynum} and {desc} (GDD 1.5). The checker refuses such
// lines (CRIMEME); this file drops any that get through, so the player's name can never reach one.

// ---------- followers ----------
function folAdd(v){
  const a=S.fol;S.fol=Math.max(0,Math.round(S.fol+v));
  for(const [t,n] of Object.entries(RK("fame").tiers))if(a<n&&S.fol>=n&&!K6().tiers[t]){K6().tiers[t]=S.dn;flagSet("tr_fol_"+t);tierReached(t)}
}
FX.fol=v=>folAdd(v);
// 10k Lumen, 50k Fathom (sponsor.js offers them), 150k you are known and Lux follows you if she has not yet.
function tierReached(t){
  if(t==="lumen"||t==="fathom")sponsorOffer(t);
  if(t==="known"){log("People know your face now.");if(BEAT.lux_follow&&!seenB(BEAT.lux_follow))pq("beat:lux_follow")}
}

// ---------- clips ----------
// clip: [q, caption, heat?, who?]. q is 1–5; heat, when given, means the clip shows your hull; who is in shot.
// A clip made while an event is being booked (a run's chase) carries its key, so posting it is that event for clause 14.
FX.clip=v=>{v=arr(v);S.clip={q:cl(+v[0]||1,1,5),cap:v[1]||"A clip",t:v[1]||"A clip",heat:v[2]||0,who:v[3]||null,dn:S.dn,ev:K6().evNow||null};
  S.clips.unshift(S.clip);S.clips.length=Math.min(S.clips.length,30)};
// Posting the held clip: followers by its quality (or its own gain), ×10 if it goes viral (5% × quality, +10% in a week
// you won). A clip that shows the hull adds heat and is a clause-14 breach at 2+ bars; whoever is in shot becomes a leak
// source for three days (love.js reads S.clips) and Vale's contract hears about it (love.js valePost).
function post(){
  const c=S.clip;if(!c)return 0;
  valePost(c.who);
  const F=RK("fame"),won=resNow().band==="win",viral=r()<F.viral.per*c.q+(won?F.viral.won:0);
  let gain=c.g||F.clip*c.q;if(viral){gain*=F.viral.x;c.viral=1;log("The clip goes viral.");sponsorEvent("viral")}
  folAdd(gain);c.v=Math.round(gain).toLocaleString("en-US")+" followers";c.posted=S.dn;S.clip=null;
  if(c.heat)asEvent(c.ev||"clip:"+S.dn,()=>{crime(c.heat);descWrite("the feed");conduct("desc");if(c.chase)sponsorBreach("chase")});
  return gain;
}
FX.post=()=>{post()};

// ---------- the press ----------
// The pools: tr/press.json by source (site, town, tide) × band or conduct tag, with the town's own press lines added to
// its town pool.
const CRIME=()=>arr(T&&T.crimeTags).length?T.crimeTags:["throw","throwreview","run","desc","heat","case","raid","pinched"];
const meRe=/\{(me|mylast)\}/;
function pressPool(src,tag){
  let pool=arr(((PK.tr&&PK.tr.press)||{})[src]&&PK.tr.press[src][tag]);
  if(src==="town")pool=pool.concat(arr((CITY0.press||{})[tag]));
  return CRIME().includes(tag)?pool.filter(x=>!meRe.test(x)):pool;
}
// One headline: tokens filled, recorded in S.press, a clause-14 breach when it is about crime at 2+ bars. The breach is
// the event the tag came from (K6().cev), else one per tag a leg, so three papers on one event are one breach.
function headline(src,tag){
  const pool=pressPool(src,tag);if(!pool.length)return null;
  const crimeT=CRIME().includes(tag),x=HOOK.tok(pick(pool));
  const h={x,src,tag,leg:S.leg,dn:S.dn,crime:crimeT?1:0};S.press.unshift(h);S.press.length=Math.min(S.press.length,40);
  if(crimeT)sponsorBreach("headline",((K6().cev||{})[S.leg]||{})[tag]||"press:"+S.leg+":"+tag);
  return h;
}
// Three a weekend, one per source: each takes the first conduct tag (crime first) its pool has and no other source used,
// else the weekend's band.
function pressWeekend(res){
  const tags=[...arr(K6().cond[S.leg]).filter(t=>CRIME().includes(t))];
  if(res.calledout)tags.push("calledout");if(res.crash)tags.push("crash");if(res.luckk||res.podk)tags.push("kiss");
  const used=new Set(),out=[];
  for(const src of ["site","town","tide"]){
    const tag=tags.find(t=>!used.has(t)&&pressPool(src,t).length);if(tag)used.add(tag);
    const h=headline(src,tag||res.band||"pts")||headline(src,res.band||"pts");if(h)out.push(h)}
  return out;
}
HOOK.press=res=>pressWeekend(res||resNow());
// press: a conduct tag or band (one headline from the first source that has it), or a line as written. A tag or band no
// pool has falls back to this weekend's band pool.
const PTAGS=["calledout","kiss","crash","win","pod","pts","back","dnf"];
FX.press=v=>{for(const src of ["site","town","tide"])if(pressPool(src,v).length)return void headline(src,v);
  if(CRIME().includes(v)||PTAGS.includes(v)){const b=resNow().band||"pts";for(const src of ["site","town","tide"])if(pressPool(src,b).length)return void headline(src,b)}
  S.press.unshift({x:HOOK.tok(String(v)),id:v,leg:S.leg,dn:S.dn})};

// ---------- the weekend ----------
// Booked once, the first slot after this leg's weekend is done (race.js fills S.res): the purse if race.js left it, the
// book, followers (res.mpass: passes on marked rivals, rules.fame.pass each; a crash clip), sponsor mood, the sponsors' money and claims, Nour's airtime, and the three headlines.
slotHook(5.3,"weekend",()=>{const x=S.res[S.leg];if(x&&x.done&&!K6().wk[S.leg]){K6().wk[S.leg]=S.dn;weekend6(x)}});
function weekend6(res){
  const F=RK("fame"),M=RK("spm"),b=res.band||"pts";
  if(res.purse&&!res.paid){purse(res.purse,"purse");res.paid=1}
  if(!res.dns&&!res.skipped&&!res.forfeit&&b!=="dnf"&&(typeof heatBars==="function"?heatBars():0)<2){
    const stip=S.fol>=50000?2000:S.fol>=10000?1200:S.fol>=5000?600:0;
    if(stip){earn(stip,"appearance fee");log("Promoter appearance fee: "+$$(stip)+".")}
  }
  if(res.p)betJudge(res.p);
  const base=F[b]||0,k=K6();
  folAdd(base+(res.holeshot||res.hs1?F.holeshot:0)+(res.podk?F.kiss:0)+(res.mpass||0)*F.pass);
  // The double-cross doubles that win's followers (money.js bandMoney leaves k.dx when it is judged first).
  (k.wkFol||(k.wkFol={}))[S.leg]=base;if(k.dx===S.leg){k.dx=null;folAdd(base)}
  // A crash makes a clip worth rules.fame.crash when posted (GDD 5.5), unless one is already held.
  if(res.crash&&!S.clip){FX.clip([3,"A crash, from the grandstand"]);S.clip.g=F.crash}
  FX.spm(Array.isArray(M[b])?M[b][res.p&&res.p<=5?1:0]:M[b]||0);
  sponsorWeekend(res);
  // Nour's airtime (GDD 5.5): bond 40+ and not benched, followers +500; bond 60+, sponsor mood +2; done with you, −1.
  const n=S.pp.nour,A=F.airtime;
  const nBench=res.nourBenched!=null?!!res.nourBenched:flagOn("nour_benched");
  if(n&&P.nour&&!nBench){if(n.t<20)FX.spm(A.cold);else{if(n.b>=40)folAdd(A.b40);if(n.b>=60)FX.spm(A.b60)}}
  pressWeekend(res);
}

// ---------- Wake Line ----------
// tr/wakeline.json's episodes play with the post beats of their leg (EPI's finale on arriving there), each once.
const wakeOf=id=>arr(PK.tr&&PK.tr.wakeline).find(e=>e.id===id);
{const post0=EV.post;EV.post=a=>{post0(a);wakeQ()}}
function wakeQ(){for(const e of arr(PK.tr&&PK.tr.wakeline))if(e.leg===S.leg&&S.bt[e.id]==null&&whenOk(e.k||null,e.when))pq("wake:"+e.id)}
slotHook(5.4,"wake",()=>{const g=leg();if(g&&g.kind==="epi")wakeQ();if(arr(PK.mia&&PK.mia.radio).some(x=>x.lines0==null))radioDay()});
EV.wake=id=>{const e=wakeOf(id);if(e&&S.bt[id]==null)playBeat(Object.assign({},e,{k:P[e.k]?e.k:null}),{free:1})};

// ---------- the Morning Tide ----------
// mia/radio.json rows are {when, lines:[...]} (or {line}). Each morning every row gets today's line, tokens filled, so
// anything reading row.line (the recap, the phone's Radio) hears one. A row keyed on heat, the bars or the description is
// about crime: a line with {me} or {mylast} in it is never chosen there.
const radioCrime=x=>!!x.when&&["heat","heatx","bars","barsx","desc","case"].some(k=>k in x.when);
function radioDay(){
  for(const x of arr(PK.mia&&PK.mia.radio)){
    if(x.lines0==null)x.lines0=arr(x.lines).length?arr(x.lines):arr(x.line);
    const pool=x.lines0.filter(l=>!(radioCrime(x)&&meRe.test(l)));
    x.line=pool.length?HOOK.tok(pick(pool)):"";
  }
}
dayHook(12.5,"radio",radioDay);
// Today's Morning Tide: the lines of the rows whose when holds (in Miami).
const radioNow=()=>S.c==="mia"?arr(PK.mia&&PK.mia.radio).filter(x=>x.line&&whenOk(null,x.when)).map(x=>x.line):[];
