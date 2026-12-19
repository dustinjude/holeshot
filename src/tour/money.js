// ---------- money ----------
// Joined into tour.js at //@money (docs/tour/tech.md 4.8; GDD 5.1, 6.5). Two balances: clean money (S.cash, which the
// racing side sees through HS.wallet) and dirty money (S.dirty, the bag). Charges that clean money cannot cover go on
// credit (Bay 7's rent to S.bay7Due, anything else to S.credit) and are settled from the next clean money that comes in.
// Purses pay Rory his share. The book: bets priced from where the book expects you to finish, and throw bands judged
// after the moto. Washing through a front, Boyd's debt with its interest and favours, VOS's clawback debt, Ronny's $500 a
// leg, the roof clock, and Bank.
//
// This file also holds what the other K6 files share: the rules with the GDD's numbers as defaults (RK), K6's corner of
// the save (K6), the leg-change list (LEG6), and HSX, the small adapter in front of window.HS. The new bridge (R2) is
// recognised by HS.report; until it is there, HSX plays a stand-in that rolls a result, so the story never waits on a race
// that cannot open.

// ---------- rules ----------
// tour.json rules with these defaults under them (the GDD's starting numbers), merged key by key, so a pack that sets
// only some of a table keeps the rest.
const K6DEF={
  costs:{bay7:950,living:200,entry:450,share:0.15,respray:1800,lawyer:[3000,12000],bail:[10000,50000],studio:250},
  money:{seize:20000,spendHeat:10,debt:{interest:0.1,from:"R2"},ronny:500,
    wash:{cap:10000,yoyi:{cut:0.2,bond:50,k:"yoyi"},bay7:{cut:0.25,heat:3,case:2,k:"yanet"},vos:{cut:0.1,caseOnFall:5,k:"vos",fall:"R7"}},
    roof:{cost:18000,due:"2027-09-01",quote:"L4"},ruin:{sale:0.6}},
  bet:{stake:10000,odds:{top3:[1.2,3],win:[2,12]},cap:40000},
  band:{fee:[10000,40000],miss:1.5,lap:0.06,places:2,fine:2000,spm:-15,max:4},
  heat:{bars:[20,40,60,80,95],decay:{miami:3,miami3:1,away:2},night:10,day:20,shake:4,clip:12,review:15,spend:10,fight:5,lawyer:-20,
    inform:-25,respray:-15,fame:3,fameFrom:150000,raid:{bars:4,impound:0.4},descDays:7},
  case:{reports:10,review:10,card:-15,find:40,indict:60,found:10},
  fame:{win:12000,pod:4000,pts:1000,dnf:-1000,holeshot:800,pass:1500,kiss:5000,chase:2500,crash:2000,clip:500,
    viral:{per:0.05,won:0.1,x:10},tiers:{lumen:10000,fathom:50000,known:150000,celeb:500000,stage:1000000},airtime:{b40:500,b60:2,cold:-1}},
  spm:{win:12,pod:6,pts:[0,2],back:-4,dnf:-8,review:{leg:"L7",wd:2,drop:30,boost:70,x:1.25}},
  music:{release:10000,stream:100,decay:4,hit:{q:4,fol:50000,mrep:15,cash:3000},show:[500,5000],window:105,good:95,narrow:20,min:4,
    label:{advance:20000,mrep:50,tracks:2,due:"R8"},song:{sp:10,b:5,jl:15},yoyiFree:60,shows:{}},
  sponsors:{vos:{sign:15000,round:2500,moot:"R6",wrap:{hull:"#d4d9df",trim:"#14171a",slash:"#19c3b1",plate:"#d4d9df",num:"#14171a"},
      c14:{bars:2,first:{withhold:"round",spm:-10},second:{end:true,claw:15000}}},
    halyard:{credit:3000,pod:750,win:1500},lumen:{fol:10000,shoot:3000},fathom:{fol:50000,orWin:true,round:2000,viral:1000,holeshot:500,pole:500},
    northwake:{round:3000,top:5,after:"R4"}},
  runs:{night:1,leg:3,pay:[3000,12000],shake:25,prologueCap:90},
  energy:{run:25,show:30},mood:{low:25,high:75},skills:{flow:10},
};
const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const merge=(d,o)=>{if(!isObj(d)||!isObj(o))return o===undefined?d:o;const out=Object.assign({},d);for(const k in o)out[k]=merge(d[k],o[k]);return out};
const RK=k=>merge(K6DEF[k],((T&&T.rules)||{})[k]);

// K6's corner of the save, made on first use: the leg last seen, the book's offers, washes per front and leg, Rory's
// share, warrants, raids, run counts, the weekends already booked, sponsor state, streams and the feed.
const K6=()=>S.k6||(S.k6={leg:S.leg,offers:0,wash:{},rory:0,vosW:0,warrant:0,raided:{},rl:{},rn:-1,wk:{},cond:{},led:[],
  tiers:{},wd:{},boost:1,withhold:"",brito:{},streams:[]});
// Something every K6 file wants to note on the current leg's record of conduct (the press reads it). Each tag remembers
// the event that earned it (K6().evNow while one is being booked: a run, an arrest, a reviewed throw), so a headline about
// it is the same scandal for clause 14, not a new one.
const conduct=tag=>{const k=K6(),c=k.cond,a=c[S.leg]||(c[S.leg]=[]);if(!a.includes(tag))a.push(tag);
  if(k.evNow){const e=k.cev||(k.cev={}),x=e[S.leg]||(e[S.leg]={});x[tag]=k.evNow}};
// Books one event: everything it does (heat, tags, the description) carries its key.
function asEvent(key,fn){const k=K6(),o=k.evNow;k.evNow=key;try{return fn()}finally{k.evNow=o}}
const mled=(what,n)=>{const l=K6().led;l.unshift({d:S.dn,w:what,n:Math.round(n)});l.length=Math.min(l.length,30)};

// ---------- the leg change ----------
// Each K6 file adds what happens when a new leg starts (interest, Ronny, the case's reports, sponsors' rounds) to LEG6.
// It runs at the first slot of the new leg, once, with the leg left behind.
const LEG6=[];
slotHook(5,"k6leg",()=>{const k=K6();if(k.leg===S.leg)return;const from=legById(k.leg);k.leg=S.leg;for(const f of LEG6)f(from,leg())});

// ---------- window.HS, through one adapter ----------
// live: the new bridge (R2, tech 3.5), told apart by HS.report. open hides the story while the racing has the screen.
// The bridge's contract: done is data at the flag (the result plate is still up, so the story must not take the screen
// then), moto is moto 1's report, and exit says the screen is the story's again. So the adapter holds the result until
// exit, then shows the story and calls the caller's done with it, and after that the caller's exit if it gave one.
// An open the racing refuses (it returns false) never hides the story: the result is rolled instead, marked refused,
// or reported as {ok:false, refused:true} when there is no roll. stub: a result rolled at once, so runs, shows and
// skipped rounds still move the story without the racing side.
const HSX={
  live:()=>!!(HS&&typeof HS.open==="function"&&typeof HS.report==="function"),
  open(c,roll){
    const stub=why=>{const rep=roll?roll(c):why?{kind:c.mode,ok:false}:{kind:c.mode,ok:true};rep.stub=1;if(why)rep[why]=true;c.done&&c.done(rep);c.exit&&c.exit()};
    if(!HSX.live())return stub();
    let held,got=false,home=false,opened=false;
    const exit=()=>{if(home)return;home=true;host.hidden=false;try{HS.city(true)}catch(e){}did1(()=>{if(got&&c.done)c.done(held);if(c.exit)c.exit()})};
    const o=Object.assign({},c,{done:x=>{held=x;got=true},exit});
    if(c.moto)o.moto=x=>{try{c.moto(x)}catch(e){}};
    try{opened=HS.open(o)!==false}catch(e){host.hidden=false;return stub("failed")}
    if(!opened){host.hidden=false;return stub("refused")}
    if(!home)host.hidden=true;
  },
  skip:()=>{try{return HS&&typeof HS.skip==="function"?HS.skip():null}catch(e){return null}},
};

// ---------- clean money ----------
// A charge: as much as clean money covers, the rest on credit. Returns the amount charged.
function pay(n,what){
  n=Math.round(n||0);if(n<=0)return 0;
  const p=Math.min(Math.max(0,S.cash),n),rest=n-p;S.cash-=p;mled(what,-n);
  if(rest){if(what==="bay7")S.bay7Due=(S.bay7Due||0)+rest;else S.credit=(S.credit||0)+rest;log(what+": "+$$(rest)+" on credit.")}
  return n;
}
HOOK.pay=(n,what)=>pay(n,what);
// What is owed comes off the next clean money: Bay 7's rent first, then the rest of the credit.
function settle(){
  for(const k of ["bay7Due","credit"]){const d=S[k]||0;if(d<=0||S.cash<=0)continue;const p=Math.min(S.cash,d);S.cash-=p;S[k]=d-p;
    log((k==="bay7Due"?"Bay 7's back rent":"What was on credit")+": "+$$(p)+" paid.")}
}
function earn(n,what){n=Math.round(n||0);if(!n)return 0;S.cash+=n;mled(what||"income",n);settle();return n}
// A purse: Rory takes his share (a partner, not an employee: GDD 5.1), the rest is clean money. Returns what you keep.
function purse(n,what){
  n=Math.round(n||0);if(n<=0)return 0;
  const share=Math.round(n*RK("costs").share);K6().rory+=share;
  earn(n-share,what||"purse");return n-share;
}
HOOK.purse=(n,what)=>purse(n,what);
FX.cash=v=>{if(v>0)earn(v,"cash");else pay(-v,"cash")};

// ---------- dirty money ----------
FX.dirty=v=>{S.dirty=Math.max(0,Math.round(S.dirty+v));if(v>0)mled("dirty",v)};
// Spending dirty money. Where people can see it (seen), heat +10 and a line on the radio (GDD 5.1). False if the bag
// does not hold it.
function spendDirty(n,seen){
  n=Math.round(n||0);if(n>S.dirty)return false;S.dirty-=n;
  if(seen){crime(RK("money").spendHeat);S.news.push({x:"Somebody paid cash for something shiny yesterday. Big stack, small bills. {mynum}, was that you?",dn:S.dn,crime:1});conduct("heat")}
  return true;
}
// A search seizes everything in the bag over $20,000. Returns what was taken.
function seize(){const cap=RK("money").seize,x=Math.max(0,S.dirty-cap);if(x){S.dirty-=x;log("They count the bag and keep "+$$(x)+".")}return x}

// ---------- the book ----------
// The payout is stake × odds, the stake included (what the book hands back on a win, tech 2.2: "the payout (stake × odds,
// dirty) never exceeds cap"), so 3 to 1 on $10,000 returns $30,000.
// Where the book expects you to finish: the mean of your last three weekend overall places, else your standings place,
// else mid-field. The odds run linearly from odds[on][0] at 1st to odds[on][1] at 12th.
function expPlace(){
  const ps=legs().filter(g=>S.res[g.id]&&S.res[g.id].done&&S.res[g.id].p).map(g=>S.res[g.id].p).slice(-3);
  return ps.length>=3?ps.reduce((a,b)=>a+b,0)/ps.length:tab().pos||ps[ps.length-1]||6;
}
function betOdds(on){const o=RK("bet").odds[on]||RK("bet").odds.top3,E=cl(expPlace(),1,12);return Math.round((o[0]+(o[1]-o[0])*(E-1)/11)*100)/100}
// An offer from the book (a bet or a band): at most rules.band.max a season.
const offerOk=()=>K6().offers<RK("band").max;
// bet: {stake, on: "top3" | "win"}, staked from the bag, at most rules.bet.stake; the payout never exceeds rules.bet.cap.
FX.bet=v=>{
  const B=RK("bet"),on=v&&v.on==="win"?"win":"top3";
  if(!offerOk()){note("The book has made its last offer this season");return}
  const stake=Math.min(Math.round((v&&v.stake)||0),B.stake,S.dirty);
  if(stake<=0){note("No stake: the bag is empty");return}
  K6().offers++;S.dirty-=stake;const odds=betOdds(on);
  S.bets.push({leg:S.leg,dn:S.dn,on,stake,odds,pay:Math.min(B.cap,Math.round(stake*odds)),won:null});
  log("A bet with the book: "+$$(stake)+" on a "+(on==="win"?"win":"top three")+" at "+odds+" to 1.");
};
// Settles this leg's bets on your weekend place (race.js calls it; the weekend booking calls it too).
function betJudge(p,legId=S.leg){
  let won=0;
  for(const b of S.bets)if(b.leg===legId&&b.won==null){b.won=p&&(b.on==="win"?p===1:p<=3)?1:0;if(b.won){S.dirty+=b.pay;won+=b.pay;log("The book pays "+$$(b.pay)+".")}}
  return won;
}
HOOK.betJudge=(p,g)=>betJudge(p,g);
// band: {lo, hi, moto, vs?, fee, ok?, review?, out?, cross?}. The fee is held inside rules.band.fee.
FX.band=v=>{
  if(!offerOk()){note("The book has made its last offer this season");return}
  const F=RK("band").fee;K6().offers++;
  S.band=Object.assign({},v,{fee:cl(Math.round((v&&v.fee)||F[0]),F[0],F[1]),leg:S.leg,dn:S.dn,verdict:null});
};
// The verdict on a band from the moto (GDD 6.5). m: {p, rv:{camille:n}, last, avg, lost, inc}: your place, the rivals'
// places, your last lap and average lap, places lost on the last lap, and whether an incident was logged. A band is
// landed when the place is in it: yours ({lo, hi}), the rival's ({vs, lo, hi}), or, for a relative band ({behind:
// "camille"}), yours behind that rival's. Landed, it is clean only if the last lap is within rules.band.lap (6%) of the
// average and no more than rules.band.places (2) were lost on the last lap without an incident, else too obvious, for
// every kind of band. Missed, it is outside; a win when you were paid to finish lower (or behind) is the double-cross.
function throwVerdict(m,b=S.band){
  if(!b||!m)return null;const R=RK("band");
  if(!b.vs&&m.p===1&&(b.behind||b.lo>1))return "dx";
  let landed;
  if(b.behind){const x=(m.rv||{})[b.behind];landed=x!=null&&m.p!=null&&m.p>x}
  else{const at=b.vs?(m.rv||{})[b.vs]:m.p;landed=at!=null&&at>=b.lo&&at<=b.hi}
  if(!landed)return "outside";
  const slow=m.last&&m.avg&&m.last>m.avg*(1+R.lap),dropped=(m.lost||0)>R.places&&!m.inc;
  return slow||dropped?"obvious":"ok";
}
// Judging the open band: the money, the consequences, then the band's own fx for that verdict.
function bandJudge(verdict){
  const b=S.band;if(!b||b.verdict)return;b.verdict=verdict;const R=RK("band");
  asEvent("band:"+b.leg+":"+b.dn,()=>bandMoney(b,verdict,R));
  fxDo(null,b[{ok:"ok",obvious:"review",outside:"out",dx:"cross"}[verdict]]);
}
function bandMoney(b,verdict,R){
  if(verdict==="ok"||verdict==="obvious"){S.dirty+=b.fee;log("Boyd's envelope: "+$$(b.fee)+".");conduct("throw")}
  if(verdict==="obvious"){pay(R.fine,"stewards' fine");FX.spm(R.spm);caseAdd(RK("case").review);crime(RK("heat").review);S.qhold=1;
    conduct("throwreview");sponsorBreach("review",K6().evNow)}
  if(verdict==="outside"){FX.debt({boyd:Math.round(b.fee*R.miss)});log("Outside the band. Boyd wants "+$$(b.fee*R.miss)+".")}
  // The double-cross doubles that win's followers: added now if the weekend is booked, else when it is.
  if(verdict==="dx"){const g=K6().wkFol&&K6().wkFol[b.leg];if(g!=null)FX.fol(g);else K6().dx=b.leg;flagSet("tr_boyd_cross");log("You won when you were paid to lose. Boyd will answer, off the water.")}
}
HOOK.bandJudge=v=>bandJudge(v);HOOK.throwVerdict=(m,b)=>throwVerdict(m,b);

// ---------- washing ----------
// One route per front, at most rules.money.wash.cap per front per leg, each wash a crime secret with the front's owner.
// Yoyi's royalties need his bond 50; Bay 7's invoices add heat and case; every dollar through Vos's fund is evidence when
// he falls (case +5 on R7's arrival), and using it marks mia_vos_clean. Returns the clean money it made, or 0.
function wash(front,n){
  const W=RK("money").wash,f=W[front];if(!f||!isObj(f))return 0;
  const key=front+"|"+S.leg,done=K6().wash[key]||0;
  n=Math.min(Math.round(n||0),S.dirty,W.cap-done);if(n<=0){note("Nothing more goes through "+front+" this leg");return 0}
  if(f.bond&&!(S.pp[f.k]&&S.pp[f.k].b>=f.bond)){note(whoName(f.k)+" won't do it yet");return 0}
  S.dirty-=n;K6().wash[key]=done+n;const net=Math.round(n*(1-f.cut));earn(net,"wash");
  if(f.heat)crime(f.heat);if(f.case)caseAdd(f.case);
  if(front==="vos"){K6().vosW+=n;flagSet("mia_vos_clean")}
  S.sec.push({k:f.k,o:"*",w:Math.max(5,Math.round(n/1000)),kind:"crime",day:S.dn,src:["wash"],c:S.c});
  log($$(n)+" through "+front+": "+$$(net)+" comes out clean.");
  return net;
}
LEG6.push((from,g)=>{const f=RK("money").wash.vos;if(g&&g.id===f.fall&&K6().vosW>0&&!K6().vosFell){K6().vosFell=1;caseAdd(f.caseOnFall)}});

// ---------- debts ----------
// {boyd: n | "favour" | -n | "clear"}, or {vos: n}. "clear" zeroes the dollars and the favours owed to that person
// (open calls §3); Boyd's favours are S.debt.fav, anyone else's S.fav[w].
FX.debt=v=>{for(const [w,n] of Object.entries(v||{})){
  if(n==="clear"){if(w==="boyd"){S.debt.boyd=0;S.debt.fav=0;S.debt.since=null}else{S.debt[w]=0;if(S.fav)delete S.fav[w]}continue}
  if(n==="favour"){if(w==="boyd")S.debt.fav++;else{(S.fav||(S.fav={}))[w]=(S.fav[w]||0)+1}continue}
  if(w==="boyd"){S.debt.boyd=Math.max(0,S.debt.boyd+n);if(S.debt.since==null&&n>0)S.debt.since=S.dn}else S.debt[w]=Math.max(0,(S.debt[w]||0)+n)}};
// Boyd's interest: none until rules.money.debt.from, then 10% a leg. Ronny's silence costs $500 a leg while
// mia_ronny_paid holds; the choice that set it paid the first leg's.
LEG6.push((from,g)=>{
  if(!g||g.kind==="epi")return;
  const D=RK("money").debt;
  if(S.debt.boyd>0&&legIdx(g.id)>=legIdx(D.from)&&legIdx(D.from)>=0){const i=Math.round(S.debt.boyd*D.interest);S.debt.boyd+=i;log("Boyd's interest: "+$$(i)+".")}
  if(flagOn("mia_ronny_paid"))pay(RK("money").ronny,"ronny");
});

// ---------- ruin ----------
// GDD 10's money ending: ruined is the ski sold or Bay 7 lost. Judged once, when the epilogue leg arrives: if everything
// owed is more than clean money and the bag, the ski is sold (rules.money.ruin.sale × the ski's value, to what is owed),
// and if Bay 7's rent or the credit is still unpaid after that, Bay 7 goes. S.skiSold and S.bay7Lost hold the day; the
// ruined condition reads them, so a beat can also set them (sold:"ski" or sold:"bay7").
function ruinJudge(){
  const k=K6();if(k.ruinDone)return;k.ruinDone=S.dn;
  if(bank().net>=0)return;
  const v=Math.round(((RK("start")||{}).ski||38000)*RK("money").ruin.sale);
  S.skiSold=S.dn;earn(v,"the ski, sold");log("The ski is sold for "+$$(v)+".");
  if((S.bay7Due||0)>0||(S.credit||0)>0){S.bay7Lost=S.dn;log("Bay 7 goes.")}
}
LEG6.push((from,g)=>{if(g&&g.kind==="epi")ruinJudge()});
const ruined=()=>!!(S.skiSold||S.bay7Lost);
WHEN.ruined=v=>ruined()===!!v;
FX.sold=v=>{if(v==="ski")S.skiSold=S.skiSold||S.dn;else if(v==="bay7")S.bay7Lost=S.bay7Lost||S.dn};

// ---------- the roof ----------
// $n toward Chela's roof from clean money, or {n, from}: someone else's money, credited without touching yours (Vale's
// vale_fitting).
FX.roof=v=>{
  const o=isObj(v)?v:{n:v},n=Math.round(o.n||o.amt||0);if(n<=0)return;
  if(o.from){S.roof+=n;log(whoName(o.from)+" puts "+$$(n)+" toward the roof.")}
  else{const p=Math.min(S.cash,n);S.cash-=p;S.roof+=p;mled("roof",-p)}
  if(S.roof>=RK("money").roof.cost)flagSet("mia_roof_paid");
};
function roofInfo(){const R=RK("money").roof,due=dnOf(R.due);return {paid:S.roof,cost:R.cost,left:Math.max(0,R.cost-S.roof),due,days:due-S.dn,
  shown:legIdx(R.quote)>=0&&S.li>=legIdx(R.quote)}}

// ---------- claims ----------
// A contingency claim is {id, t, amt, leg, open}. claim:{...} adds one; claim:true files every open claim.
function claimFile(c){if(!c||!c.open)return;c.open=0;c.filed=S.dn;earn(c.amt||0,"claim");log("Claim filed: "+(c.t||c.id)+", "+$$(c.amt||0)+".")}
FX.claim=v=>{if(v===true){for(const c of S.claims)claimFile(c);return}S.claims.push(Object.assign({open:1,leg:S.leg,dn:S.dn},isObj(v)?v:{id:String(v)}))};

// ---------- Bank ----------
// Every balance, what is owed and to whom, the roof, Rory's share and the sponsors' money. net is clean plus the bag less
// everything owed in dollars.
function bank(){
  const owed=(S.credit||0)+(S.bay7Due||0)+(S.debt.boyd||0)+(S.debt.vos||0);
  return {clean:S.cash,dirty:S.dirty,credit:S.credit||0,bay7Due:S.bay7Due||0,boyd:S.debt.boyd||0,fav:S.debt.fav||0,vos:S.debt.vos||0,owed,
    net:S.cash+S.dirty-owed,roof:roofInfo(),rory:K6().rory,claims:S.claims.filter(c=>c.open).reduce((a,c)=>a+(c.amt||0),0),
    spon:Object.keys(S.spon||{}).filter(k=>S.spon[k]),streams:K6().streams.reduce((a,x)=>a+(x.paid||0),0)};
}
// The phone's Bank app (phone.js), replaced by assignment: the same rows, the debts, the roof, and a File button per claim.
appBank=function(){
  const b=bank(),h=[li("Clean",esc($$(b.clean)))];
  if(b.dirty)h.push(li("The bag",esc($$(b.dirty))));
  if(b.credit)h.push(li("On credit",esc($$(b.credit))));
  if(b.bay7Due)h.push(li("Bay 7 rent owed",esc($$(b.bay7Due))));
  if(b.boyd){
    const payAmt=Math.min(1000,b.boyd,b.clean);
    h.push(payAmt>0
      ?`<div class="pl-r"><span>Owed to Boyd · ${esc($$(b.boyd))}</span><button type="button" class="mini" data-x="${xa(()=>{pay(payAmt,"boyd");FX.debt({boyd:-payAmt});render()})}">Pay ${esc($$(payAmt))}</button></div>`
      :li("Owed to Boyd",esc($$(b.boyd))));
  }
  if(b.fav)h.push(li("Favours owed to Boyd",String(b.fav)));
  if(b.vos)h.push(li("Owed to VOS",esc($$(b.vos))));
  if(b.roof.shown){
    const roofAmt=Math.min(1000,b.roof.left,b.clean);
    h.push(b.roof.left>0&&roofAmt>0
      ?`<div class="pl-r"><span>The roof · ${esc($$(b.roof.paid)+" / "+$$(b.roof.cost))}</span><button type="button" class="mini hot" data-x="${xa(()=>{FX.roof(roofAmt);render()})}">Put ${esc($$(roofAmt))}</button></div>`
      :li("The roof",esc($$(b.roof.paid)+" of "+$$(b.roof.cost))));
  }
  if(b.rory)h.push(li("Rory's share this season",esc($$(b.rory))));
  for(const k of b.spon)h.push(li(esc((SPN[k]||k).toString()),"Sponsor"));
  for(const c of S.claims)if(c.open)h.push(`<div class="pl-r"><span>${esc(c.t||"A claim")}</span><button type="button" class="mini hot" data-x="${xa(()=>{claimFile(c)})}">File ${esc($$(c.amt||0))}</button></div>`);
  for(const l of K6().led.slice(0,8))h.push(li(esc(DOW[dow(l.d)]+" · "+l.w),esc((l.n>0?"+":"")+$$(l.n))));
  return h.join("");
};
