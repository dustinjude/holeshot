// ---------- love ----------
// Joined into tour.js at //@love (docs/tour/tech.md 4.6; GDD 5.4; romance brief 2–7; bible 1.13, 4.16). The relationship
// model: spark, jealousy and worry, the states and their claims, the gates, the town limits, locks, the young and the
// shielded, the tones table, secrets and leaks, the confrontation, the contact clock, the bid ledger, homecomings,
// ultimatums, wait clocks, straying by neglect, betrayal candidates, the "Look up." surprise, the morning after, and Vale's
// contract. Numbers come from tour.json rules.love, with the GDD's values as defaults.
//
// It plugs into the kernel by assignment only: HOOK.heartOk and HOOK.tone, the love entries of FX and WHEN, the event
// kinds leak, conf, nag, end, surprise, home, ult, fight, morn, reveal and stray, and its own day and slot hooks. A ♥
// choice that cannot be offered is hidden, never shown disabled. A lock hides ♥ choices only: tones still move spark.

const LDEF={gates:{flirt:[28,15],ask:[35,35],kiss:45,night:[55,40],talk:[60,50,40,3],keys:[80,70,2],fling:[45,20],follow:[50,60]},
  contact:{nag:4,end:10},bids:[0.8,0.5,0.3],bidUp:{b:4,t:2,sp:4},bidDown:{b:-6,jl:10},leakCap:0.4,leakBase:0.05,
  leakSrc:{tie:0.5,clip:0.8,rival:0.5,fling:0.6,lux:0.3,fame:0.1,teamhotel:0.2},weightFall:2,hearts:3,adr:{hours:6,x:1.5},
  style:{secure:0.7,anxious:1.5,avoidant:1,volatile:1.3},flirt:{loved:[4,8],hated:-3},apart:{day:1,max:7},stale:{days:3,day:-1},
  fight:-5,lie:[0.3,0.05,0.004],neglect:{b:60,t:35,days:7},surprise:{b:70,jl:40,chance:0.15},jlx:[30,50,65,85],floor5:25};
const LR=()=>{const R=(T&&T.rules&&T.rules.love)||{},o=Object.assign({},LDEF,R);o.gates=Object.assign({},LDEF.gates,R.gates||{});
  o.leakSrc=Object.assign({},LDEF.leakSrc,R.leakSrc||{});return o};
// Love's own corner of the save: the leg last seen (for arrivals), Vale's deal as last seen, checks done once a leg.
const LV=()=>S.lv||(S.lv={leg:S.leg,dn:S.dn,vdeal:false,vck:{},surp:{},morn:null});
const VALE="vale",VDEAL="mia_vale_deal",VBREACH="mia_vale_breach",VOUT="mia_vale_out";

// ---------- states and claims ----------
// 0 none, 1 flirting, 2 seeing, 3 together, 4 ex, 5 all in, 6 fling, 7 far, 8 on a break (romance brief 2.3). A claim on
// you: seeing, together, all in, far, and a fling you lied to (6.1). On a break is frozen: no claim and no clock.
const CLAIMST=[2,3,5,7];
const claimK=k=>{const p=S.pp[k];return !!p&&(CLAIMST.includes(p.st)||(p.st===6&&p.lied>0))};
const claimsK=()=>Object.keys(S.pp).filter(claimK);
const partnerK=k=>{const p=S.pp[k];return !!p&&(claimK(k)||p.st===6||p.st===8)};
const styleX=k=>(LR().style||{})[P[k]&&P[k].style]||1;
function setSt(k,s){
  const p=pp(k),old=p.st;if(old===s)return;
  p.st=s;p.stDn=S.dn;p.stLi=S.li;
  if((s===3||s===5)&&old!==3&&old!==5)p.togR=rnd();
  if(s===5)p.sp=Math.max(p.sp,LR().floor5);
  if(CLAIMST.includes(s)&&!CLAIMST.includes(old)&&p.cx<0)p.cx=S.dn;
  if(s===4){p.excl=0;p.nagd=null;p.endq=0;
    // A fling that ended badly holding a crime secret about you can reach the case (tech 6.1, tr_case_tip).
    if(P[k]&&P[k].town==="heart"&&S.sec.some(x=>x.k===k&&x.kind==="crime"&&!x.done))flagSet("tr_case_tip")}
  // gossip.js hears a change of state (going official, a split) through this.
  if(HOOK.onSt)HOOK.onSt(k,old,s);
}
// Flirting starts with spark 20+ and bond 28+, and falls back to none when spark drops under 15 (romance brief 2.3).
function stateTick(k){
  const p=S.pp[k];if(!p||!romOk(k))return;
  if(p.st===0&&p.sp>=20&&p.b>=28&&!limitNow().noNew)setSt(k,1);
  else if(p.st===1&&p.sp<15)setSt(k,0);
}

// ---------- the meters ----------
// Spark: ×1.5 inside the adrenaline window; Rory's gains halved until the flag rory_lit is set (the beat sets it, and so
// does rory_hold without playing it); never under 25 when all in; a
// fall marks "Cooling". Nobody young or shielded from romance has spark at all.
function spAdd(k,v){
  const p=S.pp[k];if(!p||!P[k]||!v||youngK(k)||shieldK(k,"romance"))return;
  const R=LR();let d=v;
  if(d>0){if(S.adr>0)d*=(R.adr&&R.adr.x)||1.5;if(k==="rory"&&!flagOn("rory_lit"))d*=.5;if(d>=4)p.lastNew=S.dn}
  else p.cool=S.dn;
  p.sp=cl(p.sp+d);if(p.st===5)p.sp=Math.max(p.sp,R.floor5);
  stateTick(k);
}
// Jealousy only for someone with a claim on you, or a crush (spark 50+), and scaled by their style.
function jlAdd(k,v){
  const p=S.pp[k];if(!p||!P[k]||!v)return;
  // jlAt is the slot jealousy last rose, so the gossip bus does not charge again for a scene that already did.
  if(v>0){if(!(claimK(k)||p.sp>=50)||youngK(k))return;v*=styleX(k);p.jlAt=now()}
  p.jl=cl(p.jl+v);
}
const woAdd=(k,v)=>{const p=S.pp[k];if(p&&P[k])p.wo=cl(p.wo+v)};
FX.sp=(v,k)=>spAdd(k,v);FX.jl=(v,k)=>jlAdd(k,v);FX.wo=(v,k)=>woAdd(k,v);
FX.spk=v=>each(v,(o,n)=>spAdd(o,n));FX.jlk=v=>each(v,(o,n)=>jlAdd(o,n));FX.wok=v=>each(v,(o,n)=>woAdd(o,n));
FX.rom=(v,k)=>{if(!P[k])return;if(v&&v!==4&&!romOk(k)){note(whoName(k)+" is never romanced");return}setSt(k,v)};
FX.romk=v=>each(v,(o,s)=>FX.rom(s,o));
FX.jlall=(v,k)=>{for(const o of claimsK())if(o!==k&&P[o])jlAdd(o,v)};
// A follower is in the paddock from the leg after they joined (people.js inTown).
{const trav0=FX.trav;FX.trav=(v,k,p)=>{trav0(v,k,p);if(p){if(p.trav&&p.travLi==null)p.travLi=S.li;if(!p.trav)p.travLi=null}}}
// A standing promise of no lies is kept until a lie breaks it (Vale's vale_nolies). Like every standing promise it is
// judged per round (tech 2.7 promise): promDay sets it kept again at each new round, so a lie breaks that round only.
{const prom0=FX.promise;FX.promise=(v,k,p)=>{prom0(v,k,p);if(p&&p.prom&&/nolies/.test(p.prom.id))p.prom.ok=true}}
// An overnight with a romanced person: the morning after plays from their lines (tech 2.5 morning).
{const sleep0=FX.sleep;FX.sleep=(v,k,p)=>{sleep0(v,k,p);if(v&&p&&romOk(k)){p.nt=S.dn;if(arr(LN[k]&&LN[k].morning).length)LV().morn=k}}}

// Spark is shown only as tells (GDD 5.4).
function sparkTell(k){
  const p=S.pp[k];if(!p)return "";
  if(p.cool!=null&&S.dn-p.cool<=2&&p.sp<80)return "Cooling";
  const s=p.sp;return s>=80?"Can't keep it off their face":s>=60?"Texts you after midnight":s>=40?"Looks at you a beat too long":s>=20?"Keeps finding reasons to be near you":"";
}

// ---------- the tones table ----------
// A loved tone warms spark by 4 to 8, a hated one cools it by 3, whatever the choice, even while a lock hides the ♥
// choices (GDD 5.4), so a romance can open late without starting from nothing.
HOOK.tone=(k,tone)=>{
  const q=P[k];if(!q||!q.tones||!tone)return;const R=LR();
  if(arr(q.tones.love).includes(tone)){const [lo,hi]=arr(R.flirt.loved);spAdd(k,lo+Math.round(r()*((hi==null?lo:hi)-lo)))}
  else if(arr(q.tones.hate).includes(tone))spAdd(k,R.flirt.hated);
};

// ---------- gates and limits ----------
// A gate opens an option, never an outcome (GDD 5.4). gateOk names: flirt, ask, kiss, night, talk, keys, fling, follow.
function gateOk(k,name){
  const p=pp(k),G=LR().gates,g=x=>arr(x),b=p.b,t=p.t,sp=p.sp,st=p.st;
  switch(name){
    case "flirt":return b>=g(G.flirt)[0]||sp>=g(G.flirt)[1];
    case "ask":return [2,3,5,6,7].includes(st)||(b>=g(G.ask)[0]&&sp>=g(G.ask)[1]);
    case "kiss":return [1,2,3,5,6].includes(st)&&sp>=g(G.kiss)[0];
    case "night":return [2,3,5,6].includes(st)&&sp>=g(G.night)[0]&&t>=g(G.night)[1]&&!S.drunk;
    case "talk":return b>=g(G.talk)[0]&&t>=g(G.talk)[1]&&sp>=g(G.talk)[2]&&p.dv.length>=(g(G.talk)[3]||3);
    case "keys":return st===3&&b>=g(G.keys)[0]&&t>=g(G.keys)[1]&&p.togR!=null&&rnd()-p.togR>=(g(G.keys)[2]||2)&&(p.homes||0)>=1;
    case "fling":return legIn("road")&&sp>=g(G.fling)[0]&&b>=g(G.fling)[1];
    // Following you on the road has no engine threshold: a town week cannot reach bond 50, so the choice's own need and
    // when decide (heartOkK still refuses the young and the town's limits).
    case "follow":return true;
  }
  return true;
}
// The town's limit (GDD 5.4, WRITING 5.5): restraint (Doha: no kiss and no overnight, with anyone), kissOnly (Toba: a
// kiss at most), and no new romance at the finale (the leg whose week holds the End of the Dock).
function limitNow(){
  const g=leg(),c=CITY0||{};
  return {restraint:!!g&&g.limit==="restraint"||c.limit==="restraint",kissOnly:!!g&&g.limit==="kissOnly"||c.kissOnly===true||c.limit==="kissOnly",
    noNew:!!g&&seamsOf(g).some(x=>x.v==="!enddock")};
}
// What a ♥ choice leads to, read from its then panels: an overnight (the night insert) or a kiss.
function choiceKind(c){
  const ps=[...arr(c.then),...arr(c.win&&c.win.then),...arr(c.lose&&c.lose.then)];
  return c.limit==="night"||ps.some(x=>x&&x.night===true)?"night":c.limit==="kiss"||ps.some(x=>x&&x.kind==="kiss")?"kiss":"";
}
// Whether a ♥ choice shows (tech 4.6 Limits): someone romanceable (rom, 25 or older, not young, not shielded), their lock,
// three ♥ a day, sober, the town limit, and the gate for what the choice is (c.gate from the talk menu, else its panels).
function heartOkK(k,c){
  c=c||{};
  if(!P[k]||!romOk(k))return false;
  const q=P[k],p=pp(k),lim=limitNow(),kind=choiceKind(c);
  if(q.lock&&!whenOk(k,q.lock))return false;
  if(S.hearts.dn===S.dn&&S.hearts.n>=(LR().hearts||3))return false;
  if(S.drunk)return false;
  if(lim.noNew&&!p.st)return false;
  if(kind==="kiss"&&(lim.restraint||!gateOk(k,"kiss")))return false;
  if(kind==="night"&&(lim.restraint||lim.kissOnly||!gateOk(k,"night")))return false;
  if(c.gate&&!gateOk(k,c.gate))return false;
  return true;
}
HOOK.heartOk=(k,c)=>heartOkK(k,c);

// ---------- conditions ----------
WHEN.claim=(v,k)=>!!P[k]&&claimK(k)===v;
WHEN.romn=v=>claimsK().length>=v;
WHEN.romnx=v=>claimsK().length<=v;

// ---------- secrets and leaks ----------
// A secret is {k, o, w, kind, day, src}: about k, kept from o ("*" is everyone with a claim), weight w, kind love or crime.
// While Vale's couple deal holds, being seen with her is content: no love secret about her is made (bible 4.16).
FX.secret=(v,k)=>{
  v=arr(v);
  if(v[0]==="told"){const s=S.sec[S.toldi];if(s)s.w+=v[1]||0;return}
  const kind=v[2]||"love";
  if(k===VALE&&kind==="love"&&flagOn(VDEAL)){note("With the couple deal, being seen with Vale is content");return}
  S.sec.push({k,o:v[0],w:v[1]||0,kind,day:S.dn,src:[],c:S.c,night:CHOSEN&&CHOSEN.night?1:0});
};
// The choice being made in this tap (folk.js choiceOf calls HOOK.chosen before anything it does), so a secret knows
// whether it was a night or a kiss: a night is a choice whose then panels hold the night insert. Cleared once the tap's
// work is over.
let CHOSEN=null;
HOOK.chosen=(k,c)=>{CHOSEN={k,night:choiceKind(c||{})==="night"};queueMicrotask(()=>{CHOSEN=null})};
// A written exposure plays now. It counts as public (a post, a broadcast, a photo) for Vale's contract. leak:"told" is the
// secret told recorded; leak:"heaviest" the heaviest open love secret about anyone; anything else, the scene person's.
function heaviestI(){let i=-1;S.sec.forEach((s,j)=>{if(s.kind==="love"&&!s.out&&!s.done&&(i<0||s.w>S.sec[i].w))i=j});return i}
FX.leak=(v,k)=>{const i=v==="told"?S.toldi:v==="heaviest"?heaviestI():S.sec.findIndex(s=>s.k===k&&!s.out);if(i!=null&&i>=0&&S.sec[i])leakNow(i,"written")};
function leakNow(i,via){const s=S.sec[i];s.out=1;s.via=via;s.lday=S.dn;pq("leak:"+i);valeLeak(s);nourBench(s)}
// nour_benched: a love secret involving Nour gets out, so the broadcast stands her down for the following round (a stand-in
// host, K5). Set at any leg but R9, it is cleared on reaching the leg after the next race leg; S.nbench is where it was set.
function nourBench(s){
  if(s.kind!=="love"||s.k!=="nour"||S.leg==="R9")return;
  S.nbench=S.li;flagSet("nour_benched");
}
slotHook(5.05,"nbench",()=>{
  if(S.nbench==null)return;const nx=legs().findIndex((g,j)=>j>S.nbench&&g.kind==="race");
  if(nx<0||S.li>nx){S.nbench=null;delete S.f.nour_benched}
});
// Confessing to k (romance brief 6.5): every open secret kept from k is told, at the confession's price.
FX.reveal=(v,k)=>{
  if(!P[k])return;const own=S.sec.filter(s=>!s.done&&s.k!==k&&(s.o===k||s.o==="*"));
  if(!own.length)return;for(const s of own){s.out=1;s.done=1;s.conf=1}
  outcome(k,"conf");
};
// A lie: one more on k's count, the secrets kept from k grow by half, and a no-lies promise to k is broken.
FX.lie=(v,k,p)=>{
  if(!p)return;p.lied+=typeof v==="number"?v:1;
  for(const s of S.sec)if(!s.out&&(s.o===k||s.o==="*")&&s.k!==k)s.w=Math.round(s.w*1.5);
  if(p.prom&&/nolies/.test(p.prom.id))p.prom.ok=false;
};
// know:n marks k's trust reveal n (trust 30, 50, 70) as learned now and plays it after the scene; a bigger number is a
// trust level as it is.
FX.know=(v,k,p)=>{
  if(!p)return;const n=+v,lv=n>=1&&n<=3?[30,50,70][n-1]:n;p.know=Math.max(p.know,lv);
  if(n>=1&&n<=3&&arr(P[k].know)[n-1])pq("reveal:"+k+":"+n);
};
EV.reveal=a=>{const [k,n]=a.split(":");const q=P[k];if(!q)return;
  cut(q.n,[{bg:S.at,who:[[k,"flat"]],cap:arr(q.know)[+n-1]||""}],[["Go on",0]],{src:"know:"+k,k})};

// The morning roll (tech 4.6 Secrets): chance = w/100 × (0.05 + sources), capped at 0.4. Returns [chance, how it would
// get out]; a leak through a posted clip is public, one through friends is private.
const tie1=(a,b)=>!!((P[a]&&P[a].ties&&P[a].ties[b])||(P[b]&&P[b].ties&&P[b].ties[a]));
function leakChance(s){
  const R=LR(),src=R.leakSrc;if(s.out||s.done||!s.w||s.k==="quinn")return [0,"none"];
  let add=0,via="tie";
  const to=s.o==="*"?claimsK().filter(o=>o!==s.k):[s.o];
  for(const o of to){if(!P[o])continue;if(tie1(s.k,o))add+=src.tie;
    for(const x in P)if(x!==o&&x!==s.k&&tie1(x,s.k)&&tie1(x,o))add+=src.tie*(HOOK.inTown(x)?1:.1)}
  if(!(s.k===VALE&&flagOn(VDEAL))&&S.clips.some(c=>c.who===s.k&&c.posted!=null&&S.dn-c.posted<=3)){add+=src.clip;via="clip"}
  for(const x of arr(s.src))if(/^rival:/.test(x)){const id=x.slice(6);add+=src.rival*(resNow().done&&arr(resNow().ahead).includes(id)?2:1)}
  if(arr(s.src).includes("fling")||(P[s.k]&&P[s.k].town==="heart"&&S.pp[s.k]&&S.pp[s.k].st===4))add+=src.fling;
  if(P.lux&&HOOK.inTown("lux"))add+=src.lux;
  add+=src.fame*Math.floor((S.fol||0)/1e5);
  if(S.lodge==="teamhotel")add+=src.teamhotel;
  let ch=s.w/100*((R.leakBase??0.05)+add);
  if(S.lodge==="niceplace")ch*=.5;
  return [Math.min(R.leakCap,ch),via];
}
function leakRolls(){
  for(let i=0;i<S.sec.length;i++){const s=S.sec[i];if(s.out||s.done)continue;if(HOOK.noDice&&HOOK.noDice(s))continue;const [ch,via]=leakChance(s);if(ch>0&&r()<ch)leakNow(i,via)}
  // Weight falls 2 a week once the town is behind you.
  if(dow()===1)for(const s of S.sec)if(!s.out&&!s.done&&!HOOK.inTown(s.k))s.w=Math.max(0,s.w-LR().weightFall);
}

// ---------- the confrontation ----------
// A leak, or jealousy 65 (romance brief 6.5–6.6; bible 1.13). The confronting person's lines (leak.confront) set the scene;
// the four choices are always Confess, Lie, Blame the moment (a kiss only, never a night) and Walk out, with the written
// choices' labels where they exist. Each plays the matching panels (leak.confess, leak.lie.ok or .fail, leak.blame,
// leak.walk). A confrontation comes to you and uses no slot.
EV.leak=a=>{
  const i=+a,s=S.sec[i];if(!s)return;
  const to=(s.o==="*"?claimsK().filter(o=>o!==s.k):[s.o]).filter(o=>P[o]);
  if(!to.length){log("Word gets out about you and "+whoName(s.k)+".");return}
  for(const o of to.slice(1))pq("conf:"+i+":"+o);
  confront(i,to[0]);
};
EV.conf=a=>{const j=a.indexOf(":"),i=+a.slice(0,j),o=a.slice(j+1);
  confront(i>=0?i:S.sec.findIndex(s=>!s.done&&s.k!==o&&(s.o===o||s.o==="*")),o)};
// A secret about a kiss, not a night, as recorded when it was made.
const kissOnly=s=>!s.night;
function confront(i,o){
  const q=P[o];if(!q)return;const p=pp(o),s=i>=0?S.sec[i]:null,lk=(LN[o]&&LN[o].leak)||{},t=q.n;
  p.cx=S.dn;p.jlt=0;
  const b=arr(lk.confront).find(x=>whenOk(o,x.when))||null,wc=arr(b&&b.ch);
  const scene=b?arr(b.scene).map(pn=>Object.assign({_k:o},pn)):[{bg:S.at,who:[[o,"cold"]],cap:s?t+" knows.":t+" wants to talk. Now."}];
  const isC=x=>!!(x.fx&&x.fx.reveal),isL=x=>!!(x.fx&&x.fx.lie!=null),isW=x=>!isC(x)&&!isL(x);
  const lab=(f,d)=>{const x=wc.find(f);return x?HOOK.tok(x.t,o):d};
  // A written choice's other effects still apply; the engine does the confessing and the lying.
  const extra=f=>{const x=wc.find(f);if(x&&x.fx){const fx=Object.assign({},x.fx);delete fx.reveal;delete fx.lie;fxDo(o,fx)}};
  const then=(ps,fn)=>()=>{fn();cut(t,arr(ps).map(pn=>Object.assign({_k:o},pn)),[["Go on",0]],{src:"conf:"+o,k:o})};
  if(!s){
    // Jealousy with nothing to find: reassurance lands only at trust 50+; below that it reads as lip service.
    cut(t,scene,[["\"You're the one.\"",()=>{const ok=p.t>=50;jlAdd(o,ok?-10:5);log(ok?t+" lets out a breath and lets it go.":t+" hears you, though it doesn't fully land.");cut(t,[{bg:S.at,who:[[o,ok?"flat":"down"]],cap:ok?HOOK.tok(t+" searches your face for a second, then nods and lets {his:"+o+"} shoulders drop.",o):HOOK.tok(t+" doesn't argue, though {he:"+o+"} still isn't completely convinced.",o),_k:o}],[["Go on",0]],{src:"conf:"+o,k:o})}],[lab(isW,"Walk out"),then(lk.walk,()=>{extra(isW);bond(o,-3)})]],{src:"conf:"+o,k:o});
    return;
  }
  const done=()=>{s.done=1;s.out=1},found=!!s.out||!!(HOOK.found&&HOOK.found(o,s)),ch=[];
  ch.push([lab(isC,"Tell the truth"),then(lk.confess,()=>{done();extra(isC);outcome(o,"conf")})]);
  const llab=HOOK.lieLab&&HOOK.lieLab(o,s,found);
  ch.push([llab||lab(isL,"Lie"),()=>{
    const R=LR(),odds=R.lie[0]+R.lie[1]*lvl("charm")+R.lie[2]*p.t,lok=HOOK.lieOk?HOOK.lieOk(o,s,found):null,okd=lok!=null?lok:r()<odds;
    p.lied++;if(p.prom&&/nolies/.test(p.prom.id))p.prom.ok=false;
    if(okd){s.out=0;s.via=null;s.w=Math.round(s.w*1.5);cut(t,arr(lk.lie&&lk.lie.ok).map(pn=>Object.assign({_k:o},pn)),[["Go on",0]],{src:"conf:"+o,k:o})}
    else then(lk.lie&&lk.lie.fail,()=>{done();outcome(o,found?"worse":"found")})()}]);
  if(s.kind==="love"&&kissOnly(s))ch.push(["Blame the moment",then(lk.blame,()=>{done();outcome(o,"blame")})]);
  ch.push([lab(isW,"Walk out"),then(lk.walk,()=>{extra(isW);if(found){done();outcome(o,"found")}else{jlAdd(o,10);bond(o,-5)}})]);
  cut(t,scene,ch,{src:"conf:"+o,k:o});
}
// How bad it is (romance brief 6.6; GDD 5.4), by o's state: confessed, found out, a step worse (a lie that failed), or
// blamed on the moment. A volatile person who stays adds spark +8 making up.
function outcome(o,mode){
  const p=pp(o),st=p.st,sty=P[o]&&P[o].style;
  if(mode==="conf"){
    scar(o,10,5);jlAdd(o,30);
    const brk=HOOK.coin?HOOK.coin(o):null;
    if(st===3){if(sty!=="secure"||(brk!=null?brk:r()>=.5))setSt(o,8)}else if(st===5){scar(o,10,5);setSt(o,8)}else if(st===6)bond(o,-3);
  }else if(mode==="blame"){if(sty==="secure"){jlAdd(o,10);bond(o,-3)}else{scar(o,5,5);jlAdd(o,15)}}
  else{
    const lv=mode==="worse"?([1,2,7].includes(st)?3:st===3?5:st):st;
    if(lv===3){scar(o,30,20);setSt(o,sty==="secure"||sty==="anxious"?8:4)}
    else if(lv===5){scar(o,45,30);setSt(o,4)}
    else if(lv===6){scar(o,20,10);setSt(o,4)}
    else{jlAdd(o,20);bond(o,-5);if(p.excl)scar(o,10,5)}
    if(mode==="worse"&&(st===5||st===6))bond(o,-10);
  }
  if(sty==="volatile"&&(mode==="conf"||mode==="blame")&&p.st!==4)spAdd(o,8);
}

// ---------- jealousy over time ----------
// It falls 5 a day spent together, 3 a day you were in touch, 1 otherwise; anxious people fade at half speed. Crossing 30
// brings a pointed text, 50 the "who's that?" call (volatile: a confrontation), 65 a confrontation, 85 they act: an
// ultimatum if they have one left, else they end it. Avoidant people withdraw instead (bond drops) until 85.
function jlDay(){
  const X=LR().jlx;
  for(const k in S.pp){const p=S.pp[k];if(!P[k])continue;
    if(p.jl>0){const f=P[k].style==="anxious"?.5:1,c=p.cx>=S.dn-1;p.jl=Math.max(0,p.jl-(c&&HOOK.inTown(k)?5:c?3:1)*f)}
    if(p.jl<X[0]-5)p.jlt=0;
    if(!(claimK(k)||p.sp>=50))continue;
    const at=[...X].reverse().find(x=>p.jl>=x)||0;
    if(at<=(p.jlt||0))continue;p.jlt=at;
    if(P[k].style==="avoidant"&&at<X[3]){bond(k,-5);log(P[k].n+" goes quiet on you.");continue}
    if(at===X[0])pq("nag:"+k+":jl");
    else if(at===X[1])pq(P[k].style==="volatile"?"conf:-1:"+k:"nag:"+k+":call");
    else if(at===X[2])pq("conf:-1:"+k);
    else if(!ultStart(k))pq("end:"+k);
  }
}

// ---------- the contact clock ----------
// cx is the day of last contact (a call, an answered text, being together, a cx effect). A partner nags after 4 days and,
// from 10, may end it: a roll weighted by style, never certain, always through a scene. Gaps reset it (onLeg).
const ENDP={secure:.08,anxious:.2,avoidant:.25,volatile:.15};
function contactDay(){
  const C=LR().contact;
  for(const k of claimsK()){const p=S.pp[k];if(!P[k])continue;
    if(p.cx==null||p.cx===-1)p.cx=p.stDn!=null?p.stDn:S.dn;
    // Someone who is not speaking to you (conseq.js) does not count the days, and the days they were not are given back.
    if(HOOK.lockOf(k))continue;
    if(p.nagd!=null&&p.cx>=p.nagd)p.nagd=null;
    const d=S.dn-p.cx-HOOK.cxOff(k);
    if(d>=C.nag&&p.nagd==null){p.nagd=S.dn;pq("nag:"+k)}
    if(d>=C.end&&!p.endq&&r()<Math.min(.5,(ENDP[P[k].style]||.15)+.02*(d-C.end))){p.endq=1;pq("end:"+k)}
  }
}
EV.nag=a=>{
  const [k,why]=a.split(":"),q=P[k];if(!q)return;const p=pp(k),d=S.dn-p.cx;
  const say=why==="jl"?"Who were you with last night?":why==="call"?"Who's that in the photo? Call me.":d+" days. Are you alive out there?";
  cut(q.n,[{kind:why==="call"?"ring":"phone",who:[[k,why?"cold":"down"]],say:[[k,say]]}],
    [["Call back now",()=>{p.cx=S.dn;bond(k,1);if(why)jlAdd(k,p.t>=50?-10:-3)}],["Later",()=>jlAdd(k,5)]],{src:"nag:"+k,k});
};
EV.end=k=>{
  const q=P[k];if(!q)return;const p=pp(k);p.endq=0;if(!partnerK(k))return;
  // An ending that began in a live line (talk.js sets endLive to that slot) has already been said: the scene opens on
  // the choice, face to face if they are where you are, without the line about the phone that never rings. The mark is
  // used once, and only within two days of the line.
  const live=p.endLive!=null&&now()-p.endLive<=2*SL().length;p.endLive=null;
  cut(q.n,[live?Object.assign({who:[[k,"cold"]],cap:q.n+" means it. Say something, or let it end."},HOOK.where(k)===S.at?{bg:S.at}:{kind:"phone"})
      :{kind:"phone",who:[[k,"cold"]],say:[[k,"I can't keep waiting on a phone that never rings."]]}],
    // Asking gets a break at trust 50, never from someone who cannot stand begging (people.json dealbreaker). An ending
    // that began in a live line was their decision, made with cause (talk.js defect_or_betray): it is final either way,
    // and it leaves a scar.
    live?[["Ask for one more chance",()=>{p.cx=S.dn;scar(k,10,5);setSt(k,4);log("Asking doesn't change it. "+q.n+" ends it.")}],
          ["Let it end",()=>{scar(k,10,5);setSt(k,4);log(q.n+" ends it.")}]]
    :[["Ask for one more chance",()=>{p.cx=S.dn;if(p.t>=50&&!arr(q.dealbreaker).includes("begging")){setSt(k,8);log(q.n+" agrees to a break, not an ending.")}else{scar(k,10,5);setSt(k,4);log(q.n+" ends it.")}}],
     ["Let it end",()=>{setSt(k,4);log(q.n+" ends it.")}]],{src:"end:"+k,k});
};

// ---------- spark over time ----------
// Apart, with contact: +1 a day on the road, up to +7 a stretch. Together with nothing new for 3 days: -1 a day.
function sparkDay(){
  const R=LR();
  for(const k of claimsK()){const p=S.pp[k];if(!P[k])continue;
    if(HOOK.inTown(k)){p.apt=0;const n=p.lastNew!=null?p.lastNew:p.stDn!=null?p.stDn:S.dn;if(S.dn-n>R.stale.days)spAdd(k,R.stale.day)}
    else if(p.cx>=S.dn-1&&(p.apt||0)<R.apart.max){p.apt=(p.apt||0)+1;const l=p.lastNew;spAdd(k,R.apart.day);p.lastNew=l}}
}

// ---------- the bid ledger ----------
// Per partner per road leg (romance brief 7): 80%+ answered gives bond +4, trust +2, spark +4; under 50% bond -6 and
// jealousy +10; under 30% two road legs running is a break (an ending for the avoidant).
function ledger(k,road){
  const p=pp(k),R=LR(),[hi,mid,lo]=R.bids,[a,n]=p.bid;p.bid=[0,0];
  if(!road)return;
  const x=a?n/a:1;p.bidLast=x;
  if(x>=hi){bond(k,R.bidUp.b);trust(k,R.bidUp.t);spAdd(k,R.bidUp.sp);p.blow=0;p.blow3=0}
  else if(x<mid){bond(k,R.bidDown.b);jlAdd(k,R.bidDown.jl);p.blow=(p.blow||0)+1;
    if(x<lo){p.blow3=(p.blow3||0)+1;if(p.blow3>=2)setSt(k,P[k]&&P[k].style==="avoidant"?4:8)}else p.blow3=0}
  else{p.blow=0;p.blow3=0}
}

// ---------- homecomings ----------
// On every return to Miami, each partner's homecoming (romance brief 7; GDD 5.4; tech 4.6): suspicious at jealousy 50+,
// idealised at 80%+ of their bids answered, strangers under 50% (with the brief's nag), and 50–80% an ordinary return
// with no change. On a break resolves here, back together or over. The idealisation gap (spark - bond >= 25) queues a
// fight on the second morning. A follower meets the partner here (jealousy +10).
function homeKind(k){const p=pp(k),[hi,mid]=LR().bids,x=p.bidLast;
  return p.jl>=50?"suspicious":x==null?"plain":x>=hi?"ideal":x<mid?"strangers":"plain"}
function playHome(k){
  const q=P[k];if(!q)return;const p=pp(k);
  if(p.st===8)setSt(k,p.b>=50&&p.t>=40?3:4);
  if(p.st===4){log(q.n+" doesn't come to arrivals.");return}
  const kind=homeKind(k);p.homes=(p.homes||0)+1;p.cx=S.dn;p.hk=kind;
  if(p.sp-p.b>=25)p.gapF=S.dn+1;
  if(S.trav&&S.trav!==k&&P[S.trav])jlAdd(k,10);
  if(kind==="strangers")pq("nag:"+k);
  const b=kind==="plain"?null:arr(((LN[k]||{}).home||{})[kind]).find(x=>!seenB(x)&&whenOk(k,x.when));
  if(b)return playBeat(Object.assign({k},b),{free:1});
  cut(q.n,[{bg:S.at,who:[[k,kind==="ideal"?"up":kind==="strangers"||kind==="plain"?"flat":"cold"]],cap:kind==="ideal"?q.n+" is at arrivals.":kind==="plain"?q.n+" picks up where you left off.":kind==="strangers"?"Small talk. It feels like a first date.":q.n+" holds out a hand for your phone."}],[["Go on",0]],{src:"home:"+k,k});
}
EV.home=a=>{if(!a){evFire("home");return}playHome(a)};
EV.fight=k=>{
  const q=P[k];if(!q)return;spAdd(k,LR().fight);
  cut(q.n,[{bg:S.at,who:[[k,"down"]],cap:"The second morning home: a fight about nothing. The dishes."}],
    [["Make up",()=>{if(q.style==="volatile")spAdd(k,8);else bond(k,2)}],["Let it sit",()=>bond(k,-2)]],{src:"fight:"+k,k});
};
// The morning after an overnight: the first of their morning beats whose condition holds.
EV.morn=k=>{const b=arr(LN[k]&&LN[k].morning).find(x=>!seenB(x)&&whenOk(k,x.when))||arr(LN[k]&&LN[k].morning).find(x=>whenOk(k,x.when));
  if(b)playBeat(Object.assign({k},b),{free:1})};

// ---------- ultimatums ----------
// At most two per person a season (lines ult: {id, demand, days, when, scene, met, missed}). The demand plays when it is
// made (its scene, or a panel with the demand). The day after it is due it resolves: met when its when holds (heat under
// 20, a forfeit flag, the other an ex, All in...), or, for an ult with no when, when the flag named by its id is set;
// missed otherwise. Without written outcomes, met gives bond and trust +10 and missed is a break.
//
// S.ult also holds demands (conseq.js): rows with kind:"demand", made by an ult effect whose value is an object, timed
// to a slot (dueSl) instead of a dawn, with their own caps and outcomes. The cap of two here counts written ones only.
const ultDue=u=>u.dueSl!=null?now()>u.due*SL().length+u.dueSl:S.dn>u.due;
FX.ult=(v,k,p)=>{
  if(!p)return;
  if(v&&typeof v==="object"&&!Array.isArray(v)){demandAdd(k,v);return}
  v=arr(v);
  if(S.ult.filter(u=>u.k===k&&!u.kind).length>=2){note(whoName(k)+" has made two ultimatums already");return}
  const rec=arr(LN[k]&&LN[k].ult).find(x=>x.id===v[0])||{};
  S.ult.push({k,id:v[0],due:S.dn+(v[1]||rec.days||3),done:0,shown:rec.scene||rec.demand?0:1});p.ult=v[0];
  if(rec.scene||rec.demand)pq("ult:"+k);
};
function ultStart(k){
  if(S.ult.filter(u=>u.k===k&&!u.kind).length>=2)return false;
  const rec=arr(LN[k]&&LN[k].ult).find(x=>!S.ult.some(u=>u.k===k&&u.id===x.id));
  if(!rec)return false;FX.ult([rec.id,rec.days],k,pp(k));return true;
}
EV.ult=k=>{
  const u=S.ult.find(x=>x.k===k&&!x.done&&(!x.shown||ultDue(x)||(x.kind==="demand"&&demandMet(x))));if(!u||!P[k])return;
  // A demand plays and ends by its own rules (conseq.js).
  if(u.kind==="demand")return demandPlay(u);
  const rec=arr(LN[k]&&LN[k].ult).find(x=>x.id===u.id)||{},ps=x=>arr(x).map(pn=>Object.assign({_k:k},pn));
  if(!u.shown){u.shown=1;cut(P[k].n,rec.scene?ps(rec.scene):[{bg:S.at,who:[[k,"cold"]],cap:rec.demand||"An ultimatum."}],[["Go on",0]],{src:"ult:"+u.id,k});return}
  const met=rec.when?whenOk(k,rec.when):flagOn(u.id),x=met?rec.met:rec.missed;u.done=1;u.met=met;
  if(x&&x.fx)fxDo(k,x.fx);else if(met){bond(k,10);trust(k,10)}else if(partnerK(k))setSt(k,8);
  cut(P[k].n,x&&x.scene?ps(x.scene):[{bg:S.at,who:[[k,met?"up":"cold"]],cap:met?"You did what you said.":"The day came. You didn't."}],[["Go on",0]],{src:"ult:"+u.id,k});
  // Two can fall due together: the other resolves next.
  if(S.ult.some(y=>y.k===k&&!y.done&&ultDue(y)))pq("ult:"+k);
};
const ultDay=()=>{for(const u of S.ult)if(!u.done&&ultDue(u)&&!S.pend.includes("ult:"+u.k))pq("ult:"+u.k)};

// ---------- wait clocks ----------
// wait {leg, sp, taken, unless}: by that leg, if your spark with them is under sp and nobody's claim holds them, they
// start seeing someone (taken). While unless holds the wait is skipped, and a skipped wait is checked again on arrival
// at the last race leg (R9): then it stays skipped only if unless still holds (Vale, bible 4.16).
function waitCheck(final){
  for(const k in P){const w=P[k].wait;if(!w||!w.leg)continue;const i=legIdx(w.leg);if(i<0||S.li<i)continue;
    const p=pp(k);if(p.taken||p.wait==="done")continue;
    if(p.wait==="skip"&&!final)continue;
    if(claimK(k)||p.sp>=(w.sp||0)){p.wait="done";continue}
    if(w.unless&&whenOk(k,w.unless)){p.wait="skip";continue}
    p.taken=1;p.wait="done";log(P[k].n+" is seeing "+(w.taken||"someone")+" now.");
  }
}

// ---------- straying by neglect, betrayal candidates ----------
// A partner strays only out of neglect (romance brief 6.7): under half their bids answered two road legs running, spark
// under 30, and someone working on them (an ex's third person, or a romanceable friend). You hear it three days later.
function strayDay(){
  for(const k of claimsK()){const p=S.pp[k],q=P[k];if(!q)continue;
    if(!p.stray&&(p.blow||0)>=2&&p.sp<30&&(p.taken||Object.keys(q.ties||{}).some(o=>o!==k&&P[o]&&P[o].rom)))p.stray=S.dn;
    if(p.stray&&!p.strayq&&S.dn-p.stray>=3){p.strayq=1;pq("stray:"+k)}}
}
EV.stray=k=>{
  const q=P[k];if(!q)return;const p=pp(k),clr=()=>{p.stray=null;p.strayq=0;p.blow=0};
  cut(q.n,[{bg:S.at,who:[[k,"down"]],cap:"A friend says it quietly: "+q.n+" has been seeing someone."}],
    [["Forgive it",()=>{clr();bond(k,2);trust(k,-5)}],["End it",()=>{clr();setSt(k,4)}],["Fight for it",()=>{clr();p.cx=S.dn;spAdd(k,5);bond(k,3)}]],{src:"stray:"+k,k});
};
// Bond 60+ with trust 35 or less for 7 days makes someone a candidate to act against what you built in home-round week
// (GDD 5.4). race.js asks for the strongest (betrayers()[0]); the act itself is that person's beat.
function betrayDay(){const N=LR().neglect;for(const k in S.pp){const p=S.pp[k];if(!P[k])continue;if(p.b>=N.b&&p.t<=N.t){if(p.nb==null)p.nb=S.dn}else p.nb=null}}
const betrayers=()=>Object.keys(S.pp).filter(k=>S.pp[k].nb!=null&&S.dn-S.pp[k].nb>=LR().neglect.days).sort((a,b)=>S.pp[a].nb-S.pp[b].nb);

// ---------- standing promises ----------
// A standing promise (promise fx) is kept or broken every round: it rolls over to each new round, a no-lies promise as
// kept until a lie, a call promise ("call me after every race") kept by contact once the weekend is raced.
function promDay(){
  for(const k in S.pp){const p=S.pp[k],pr=p.prom;if(!pr)continue;
    if(pr.r!==rnd()){pr.r=rnd();pr.ok=/nolies/.test(pr.id)?true:null}
    if(pr.ok==null&&/call/.test(pr.id)&&resNow().done&&p.cx>=S.dn-1)pr.ok=true}
}

// ---------- Vale's contract (bible 4.16; tech 6.1 mia_vale_breach) ----------
// While mia_vale_deal holds, a race-morning kiss with anyone else (luckk), a Champagne pick of anyone else who is
// Flirting or further or at spark 50+ (podk; family and crew, who are never romanced, don't count), a post with another
// ♥ in shot, or a love secret with another ♥ leaking publicly breaches it: mia_vale_breach is set, the deal is cleared,
// and at spark 50+ Vale's jealousy rises 20. Whenever the deal is cleared, by this or any effect, her hid returns to 1
// unless she is Together or All in, or mia_vale_out is set.
function valeHid(){const p=S.pp[VALE];if(!p||flagOn(VDEAL)||p.st===3||p.st===5||flagOn(VOUT))return;p.hid=1}
function breach(why){
  if(!flagOn(VDEAL))return;flagSet(VBREACH);delete S.f[VDEAL];LV().vdeal=false;log("Lumen ends the couple deal: "+why+".");
  const p=S.pp[VALE];if(p&&p.sp>=50)jlAdd(VALE,20);valeHid();
}
const romWith=k=>!!P[k]&&!!P[k].rom&&!!S.pp[k]&&((S.pp[k].st>=1&&S.pp[k].st!==4)||S.pp[k].sp>=50);
function valeLeak(s){if(flagOn(VDEAL)&&s.kind==="love"&&s.k!==VALE&&P[s.k]&&P[s.k].rom&&(s.via==="clip"||s.via==="written"))breach("a leak in public")}
// fame.js calls valePost(who) when it posts, if it replaces FX.post.
const valePost=who=>{if(who&&who!==VALE&&flagOn(VDEAL)&&romWith(who))breach("a post with someone else")};
{const post0=FX.post;FX.post=(v,k,p)=>{valePost(S.clip&&S.clip.who);post0(v,k,p)}}
{const un0=FX.unflag;FX.unflag=(v,k,p)=>{un0(v,k,p);if(arr(v).includes(VDEAL)){LV().vdeal=false;valeHid()}}}
function valeTick(){
  const v=LV(),on=flagOn(VDEAL);
  if(v.vdeal&&!on)valeHid();
  v.vdeal=on;if(!on)return;
  const x=resNow(),c=v.vck[S.leg]||0;
  if(x.luckk&&x.luckk!==VALE&&!(c&1)){v.vck[S.leg]=c|1;breach("a race-morning kiss with someone else");return}
  if(x.podk&&x.podk!==VALE&&romWith(x.podk)&&!(c&2)){v.vck[S.leg]=c|2;breach("the Champagne pick")}
}

// ---------- "Look up." ----------
// On a road leg's Thursday evening, a Miami partner who is not there may surprise you: bond 70+ and either anxious with
// jealousy 40+, or a 15% roll. Once a leg per partner. They stay through the weekend (S.fly).
function surpriseRoll(){
  const g=leg();if(!g||g.kind!=="race"||wdNow()!==4||slotId(S.sl)!=="e")return;
  const R=LR().surprise,v=LV();
  for(const k of claimsK()){const p=S.pp[k],q=P[k];if(!q||q.c!=="mia"||HOOK.inTown(k)||v.surp[S.leg+"|"+k])continue;
    v.surp[S.leg+"|"+k]=1;
    if(p.b>=R.b&&((q.style==="anxious"&&p.jl>=R.jl)||r()<R.chance)){S.fly[k]={leg:S.leg,from:S.dn,to:legEndDn(g)};pq("surprise:"+k)}}
}
EV.surprise=k=>{
  const q=P[k];if(!q)return;const p=pp(k);
  cut(q.n,[{kind:"phone",who:[[k,"up"]],say:[[k,"Look up."]]},{bg:S.at,who:[[k,"up"]],cap:q.n+" is here."}],
    [["Go to "+q.n,()=>{p.cx=S.dn;bond(k,3);spAdd(k,5)}],["Not now",()=>jlAdd(k,10)]],{src:"surprise:"+k,k});
};

// ---------- legs ----------
// Seen at the first slot of a new leg: the ledger for the leg left (road legs only: a race leg away from Miami, so the
// home round R8 is not one), call promises not kept, contact clocks reset after a gap, a homecoming for each partner on
// every return to Miami (a home leg or the home round, R8), and the skipped wait clocks checked again on arriving at
// the last race leg.
const roadOf=g=>!!g&&g.kind==="race"&&g.c!=="mia";
function onLeg(from,jump){
  for(const k in S.pp){const p=S.pp[k];if(!P[k]){p.bid=[0,0];continue}
    ledger(k,roadOf(from)&&partnerK(k));
    if(p.prom&&p.prom.ok==null&&/call/.test(p.prom.id))p.prom.ok=false;
    if(jump&&claimK(k)){p.cx=S.dn;p.nagd=null;p.endq=0;p.apt=0}}
  const g=leg();
  if(g&&g.c==="mia"&&from&&from.c!=="mia")for(const k in S.pp)if(P[k]&&(claimK(k)||S.pp[k].st===8))pq("home:"+k);
  if(g&&g===legs().filter(x=>x.kind==="race").slice(-1)[0])waitCheck(true);
}

// ---------- hooks ----------
dayHook(2,"contact",contactDay);
dayHook(2.1,"morn",()=>{const v=LV();if(v.morn){pq("morn:"+v.morn);v.morn=null}
  for(const k in S.pp)if(S.pp[k].gapF===S.dn&&P[k]){S.pp[k].gapF=null;pq("fight:"+k)}});
dayHook(2.5,"jealousy",jlDay);
dayHook(2.6,"spark",sparkDay);
dayHook(3,"leaks",leakRolls);
dayHook(4,"wait",()=>waitCheck(false));
dayHook(4.5,"ult",ultDay);
dayHook(5,"stray",strayDay);
dayHook(6,"betray",betrayDay);
dayHook(6.5,"promises",promDay);
slotHook(4,"love",()=>{
  const v=LV();
  if(v.leg!==S.leg){const from=legs()[legIdx(v.leg)]||null,jump=v.dn!=null&&S.dn-v.dn>1;v.leg=S.leg;v.dn=S.dn;onLeg(from,jump)}else v.dn=S.dn;
  valeTick();surpriseRoll();
});

// Test hooks for tests/love.mjs, only when the page asked for them.
if(window.__tourTest)window.__k3={castOfK,castKey,youngK,shieldK,romOk,schedOf,inTownK,personCard,tokFill,descText,LR,gateOk,limitNow,choiceKind,
  heartOkK,spAdd,jlAdd,setSt,claimsK,leakChance,leakRolls,confront,outcome,contactDay,jlDay,sparkDay,ledger,playHome,homeKind,waitCheck,ultStart,
  strayDay,betrayDay,betrayers,promDay,valeTick,breach,valePost,sparkTell,onLeg,surpriseRoll,LV};
