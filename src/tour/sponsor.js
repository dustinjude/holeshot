// ---------- sponsors ----------
// Joined into tour.js at //@sponsor (docs/tour/tech.md 2.2, 4.8; GDD 5.7). Four sponsors and one sponsor mood (0–100):
// Halyard Marine (a parts credit, contingency money for podiums and wins), VOS Capital ($15,000 signing, $2,500 a round, the
// chrome wrap, clause 14), Lumen Eyewear (shoots, from 10k followers) and Fathom Energy ($2,000 a round and clip money,
// from 50k or a win; an arrest ends it). Northwake's team deal replaces Halyard. Payments come with each weekend's booking
// (fame.js weekend6); the review in the May home leg drops the weakest deal at 30 or under, or adds 25% to every deal at
// 70 or more; contingency claims are filed by Rory at his trust 60+, or by you on the night.
//
// VOS clause 14 (rules.sponsors.vos.c14): a crime-tagged headline, a posted chase clip that shows the hull, an arrest or
// a reviewed throw while you are at 2+ bars is a breach. Clause 14 counts events, not headlines: everything one event does
// (a run seen, an arrest, a reviewed throw, a chase clip posted, the papers about any of them) carries the event's key
// (money.js asEvent, conduct), and a key already counted is never a second breach. The first breach withholds that round's
// $2,500 (taken back from clean money if the round has already been paid, the shortfall on credit) and costs sponsor
// mood −10; the second ends the deal and claws back the $15,000 signing from clean money, the shortfall becoming
// debt.vos. From R6, when VOS's payments bounce, it is moot. While VOS sponsors you the chrome wrap is your livery on the
// water and your hull description (HOOK.livery, law.js livNow, tokens.js descText).

const SPN={vos:"VOS Capital",halyard:"Halyard Marine",lumen:"Lumen Eyewear",fathom:"Fathom Energy",northwake:"Northwake"};
const SP=k=>RK("sponsors")[k]||{};
FX.spm=v=>{S.spm=cl(S.spm+v)};
// Signing. VOS pays its signing once a season; Halyard opens its parts credit; Northwake takes Halyard's place.
function sign(k){
  if(!k||S.spon[k])return;
  S.spon[k]={dn:S.dn,leg:S.leg,paid:0};
  if(k==="vos"&&!K6().vosSigned){K6().vosSigned=1;earnSp("vos",SP("vos").sign)}
  if(k==="halyard"&&K6().hcredit==null)K6().hcredit=SP("halyard").credit;
  if(k==="northwake"){drop("halyard");flagSet("tr_northwake")}
  log("Signed with "+(SPN[k]||k)+".");
}
function drop(k,why){if(!S.spon[k])return;delete S.spon[k];log((SPN[k]||k)+" drops you"+(why?": "+why:"")+".")}
FX.spon=v=>sign(v);FX.unspon=v=>drop(v);
// Sponsor money, with the review's boost, booked to the sponsor.
function earnSp(k,n){n=Math.round(n*(K6().boost||1));if(n<=0)return 0;earn(n,SPN[k]||k);if(S.spon[k])S.spon[k].paid+=n;return n}
const vosMoot=()=>{const i=legIdx(SP("vos").moot);return i>=0&&S.li>=i};
HOOK.livery=()=>S.spon&&S.spon.vos?Object.assign({},SP("vos").wrap):null;

// ---------- clause 14 ----------
// why: "headline", "chase", "arrest" or "review"; ev: the event's key (the one being booked, if none is given). One breach
// per event, only at 2+ bars, never once moot.
function sponsorBreach(why,ev){
  const v=SP("vos"),c=v.c14||{},k=K6();ev=ev||k.evNow||why+":"+S.leg+":"+S.dn;
  if(!S.spon.vos||vosMoot()||lightBars()<(c.bars||2))return false;
  const seen=k.c14ev||(k.c14ev={});if(seen[ev])return false;seen[ev]=1;
  S.c14=(S.c14||0)+1;
  if(S.c14===1){FX.spm((c.first||{}).spm??-10);
    const paid=(k.vosPaid||{})[S.leg];
    if(paid){k.vosPaid[S.leg]=0;pay(paid,"VOS clause 14");if(S.spon.vos)S.spon.vos.paid-=paid;log("VOS invokes clause fourteen ("+why+") and takes back this round's "+$$(paid)+".")}
    else{k.withhold=1;log("VOS invokes clause fourteen ("+why+"). This round's money is withheld.")}}
  else{const claw=(c.second||{}).claw??v.sign,take=Math.min(S.cash,claw);S.cash-=take;S.debt.vos=(S.debt.vos||0)+(claw-take);
    delete S.spon.vos;flagSet("tr_vos_out");log("VOS ends the deal under clause fourteen and claws back "+$$(claw)+(claw>take?"; you owe them "+$$(claw-take):"")+".")}
  return true;
}
// Other events sponsors hear about: an arrest (clause 14; Fathom walks), a viral clip (Fathom pays).
function sponsorEvent(e){
  if(e==="arrest"){sponsorBreach("arrest",K6().evNow);drop("fathom","an arrest")}
  if(e==="viral"&&S.spon.fathom){earnSp("fathom",SP("fathom").viral);K6().viral=rnd()}
}

// ---------- offers ----------
// Lumen at 10k followers, Fathom at 50k or a win: a card with the choice.
function sponsorOffer(k){if(!S.spon[k]&&!K6().wd["offer_"+k]){K6().wd["offer_"+k]=S.dn;pq("offer:"+k)}}
EV.offer=k=>{if(S.spon[k])return;
  cut(SPN[k]||k,[{kind:"phone",who:[],cap:(SPN[k]||k)+" wants you on their list."}],[["Sign",()=>sign(k)],["Not now",0]],{src:"offer:"+k})};

// ---------- the weekend's money ----------
function sponsorWeekend(res){
  const b=res.band,podium=b==="win"||b==="pod";
  if(S.spon.vos&&!vosMoot()){if(K6().withhold){K6().withhold=0;log("VOS withholds the round's payment.")}
    else{const n=earnSp("vos",SP("vos").round),k=K6();(k.vosPaid||(k.vosPaid={}))[S.leg]=n}}
  if(S.spon.fathom)earnSp("fathom",SP("fathom").round);
  if(S.spon.northwake)earnSp("northwake",SP("northwake").round);
  if(b==="win"&&!S.spon.fathom&&SP("fathom").orWin)sponsorOffer("fathom");
  // Contingency claims: Halyard's podium and win money, Fathom's holeshot and pole.
  const cl0=S.claims.length,H=SP("halyard"),Fa=SP("fathom");
  if(S.spon.halyard&&podium)FX.claim({id:"halyard_"+S.leg,t:"Halyard contingency",amt:b==="win"?H.win:H.pod});
  if(S.spon.fathom&&(res.holeshot||res.hs1))FX.claim({id:"fathom_hs_"+S.leg,t:"Fathom holeshot bonus",amt:Fa.holeshot});
  if(S.spon.fathom&&res.qual===1)FX.claim({id:"fathom_pole_"+S.leg,t:"Fathom pole bonus",amt:Fa.pole});
  if(S.claims.length>cl0){if(S.pp.rory&&S.pp.rory.t>=60){for(const c of S.claims)claimFile(c);log("Rory files the claims himself.")}else pq("claims")}
  // Fathom wants one viral-quality clip every two rounds.
  if(S.spon.fathom&&rnd()-(K6().viral||S.spon.fathom.r0||(S.spon.fathom.r0=rnd()))>=2){FX.spm(-5);K6().viral=rnd()}
  // Northwake: top 5 in the standings after Daytona; top 3 by Toba earns next season's lead-ride offer.
  const N=SP("northwake");
  if(S.leg===N.after&&tab().pos&&tab().pos<=N.top)flagSet("tr_northwake_offer");
  if(N.lead&&S.leg===N.lead.by&&tab().pos&&tab().pos<=N.lead.pos)flagSet("tr_northwake_lead");
}
// The Sunday-night choice: file them now (it takes the slot) or leave them for later in Bank.
EV.claims=()=>{const open=S.claims.filter(c=>c.open);if(!open.length)return;
  cut("Contingency claims",[{kind:"card",cap:open.map(c=>(c.t||c.id)+": "+$$(c.amt||0)).join(" · ")}],
    [["File them tonight",()=>{for(const c of open)claimFile(c);ADV.n+=1}],["Later",0]],{src:"claims"})};

// ---------- the review ----------
// The May home leg's review (rules.spm.review), and the review each sponsor runs at 4 bars: at 30 or under the weakest
// deal drops you; at 70 or more (the May review only) every deal pays 25% more.
function sponsorReview(why){
  const R=RK("spm").review;
  if(S.spm<=R.drop){const k=["lumen","halyard","fathom","vos","northwake"].find(x=>S.spon[x]);if(k)drop(k,"the review")}
  else if(why==="may"&&S.spm>=R.boost){K6().boost=R.x;log("The sponsors' review goes well: every deal pays more.")}
}
slotHook(5.5,"sponsors",()=>{
  const R=RK("spm").review;
  if(S.leg===R.leg&&wdNow()===R.wd&&!K6().wd.review){K6().wd.review=S.dn;sponsorReview("may")}
  // Marisa's offer to Rory comes to every player at Győr, Wednesday evening (GDD 5.7).
  if(S.leg==="R6"&&wdNow()===3&&slotId(S.sl)==="e")flagOn("tr_marisa_rory")||flagSet("tr_marisa_rory");
});
