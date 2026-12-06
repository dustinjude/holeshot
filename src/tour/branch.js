// ---------- districts, lanes, five gates, race forks, four endings ----------
// Joined into tour.js at //@branch (docs/tour/handoff/phaseB-design.md).
// Everything here is deterministic: no dice or random draws. Ties break by priority, then id.
// Every getter (BRON, BRR, GR, gateActive, dGate, dShutD, dCond, dCrowd, dYield, endingOf, endingInfo) is pure:
// it reads S directly and never calls whenOk, pp, rvOf or anything that writes to S.
//
// Wrapper stacking order (outermost here, each calling the one before):
//   go            folk.js -> world.js -> conseq.js -> branch.js
//   fixedAt       clock.js -> branch.js
//   playFixed     clock.js -> branch.js
//   nextFixed     clock.js -> branch.js
//   confront      love.js -> branch.js
//   outcome       love.js -> branch.js
//   throwVerdict  money.js -> branch.js
//   bandJudge     money.js -> branch.js
//   weekendBook   race.js -> branch.js
//   SEAM.pre      race.js -> branch.js
//   SEAM.morning  race.js -> branch.js
//   FX.unflag     folk.js -> love.js -> branch.js
//   EV.pinch      law.js -> branch.js
//   HOOK.heartOk  love.js -> conseq.js -> branch.js
// Non-wrappable (registered by reference in dayHook): leakRolls in love.js uses HOOK.noDice.

// Engine-owned route sets, route reads, queued encounter ids, and ending sub-ids (matched to tools/packs.mjs BRANCH_ENGINE).
const BR_ENGINE={
  sets:["g3:leak","g3:ult","g3:honest","g4:fix","g4:cross","g4:miss","g4:clean","g5:crown","g5:phantom","g5:fall","g5:burn"],
  reads:["g1:vos","g1:boyd","g1:indie","g2:expose","g3:leak","g3:ult","g3:honest","g4:fix","g4:cross","g4:miss","g4:clean","g5:crown","g5:phantom","g5:fall","g5:burn"],
  queues:["enc_lane_vos","enc_lane_boyd","enc_lane_indie"],
  subs:{crown:["champ","witness","long"],phantom:["owned","freight","book","envelope"],fall:["indicted","baylost","sold"],burn:["gone"]}
};

const END_FALLBACK={
  crown:{n:"Crown of Biscayne Bay",subs:{champ:"Champion",witness:"Witness",long:"The Long Way"}},
  phantom:{n:"Phantom of the Cut",subs:{owned:"Owned",freight:"Freight",book:"The Book",envelope:"One Envelope"}},
  fall:{n:"The Fall",subs:{indicted:"Indicted",baylost:"Bay 7 Lost",sold:"Sold Off"}},
  burn:{n:"Burn the Boats",subs:{gone:"Gone"}}
};

// ---------- pure readers ----------
const BRCONF=()=>(T&&T.rules&&T.rules.branch)||{};
const BRON=()=>!!BRCONF().on;
const GATE_CFG=g=>(BRCONF().gates||{})[g]||null;
const GATES=()=>(S&&S.gates)||{};
const BRR=()=>(S&&S.br)||{};
const BR=()=>(S.br||(S.br={}));
const GR=g=>((GATES()[g]||{}).r)||"";
const dName=d=>((CITY0&&CITY0.districts&&CITY0.districts[d])||{}).n||d;
const hasInvite=d=>{const inv=BRR().inv;return !!(inv&&inv[d]!=null&&inv[d]>=S.li)};

function routeOne(spec){
  if(typeof spec!=="string")return false;
  const i=spec.indexOf(":");if(i<0)return false;
  const g=spec.slice(0,i),rt=spec.slice(i+1),cur=GR(g);
  if(rt==="-")return !cur;
  if(rt==="*")return !!cur&&cur!=="none";
  return cur===rt;
}
const routeOk=v=>arr(v).some(routeOne);

// Pure condition evaluator for district doors (never calls whenOk, pp or rvOf).
function dCond(c){
  if(!c||typeof c!=="object")return false;
  for(const k in c){
    const v=c[k];
    if(k==="faction"){if(!inr((S&&S.faction)||"none",v))return false}
    else if(k==="fol"){if(((S&&S.fol)||0)<v)return false}
    else if(k==="bars"){if(lightBars()<v)return false}
    else if(k==="debt"){
      const hasD=!!(S&&S.debt&&(S.debt.boyd>0||S.debt.fav>0));
      if(v===true?!hasD:v===false?hasD:!((S&&S.debt&&S.debt.boyd||0)>=v))return false;
    }
    else if(k==="flag"){if(!arr(v).every(flagOn))return false}
    else if(k==="noflag"){if(arr(v).some(flagOn))return false}
    else if(k==="route"){if(!routeOk(v))return false}
    else if(k==="culprit"){const cu=(GATES().g2||{}).c;if(!cu||!inr(cu,v))return false}
    else if(k==="slot"){if(!inr(slotId(S.sl),v))return false}
    else return false;
  }
  return true;
}

// Pure door check for district d. When at is given, places outside gate.at are never gated.
function dGateFor(d,at){
  if(!BRON()||!S||!CITY0||!CITY0.districts||!CITY0.districts[d])return null;
  const g=leg();if(g&&g.kind==="epi")return null;
  const dist=CITY0.districts[d],gt=dist.gate;
  if(!gt)return null;
  if(at!=null&&gt.at&&!arr(gt.at).includes(at))return null;
  const inv=hasInvite(d);
  for(const x of arr(gt.shut)){
    if(dCond(x)&&!(inv&&x.bars==null))return {d,why:gt.whyShut||gt.why||"Closed."};
  }
  if(inv)return null;
  if(slotId(S.sl)==="n"&&gt.night!=null){
    if(!arr(gt.night).some(dCond))return {d,why:gt.whyNight||gt.why||"Not tonight."};
    return null;
  }
  if(gt.open!=null){
    if(!arr(gt.open).some(dCond))return {d,why:gt.why||"Closed."};
  }
  return null;
}

function dGate(at){
  at=HOOK.resolve(at)||at;
  if(!at||!L[at])return null;
  const d=L[at].district;
  return d?dGateFor(d,at):null;
}
const dShutD=d=>dGateFor(d,null);
HOOK.dShut=at=>!!dGate(HOOK.resolve(at)||at);

function dCrowd(at){
  if(!BRON()||!S||!L[at]||!CITY0||!CITY0.districts)return "";
  const d=L[at].district,D=d&&CITY0.districts[d];
  return (D&&D.crowd&&D.crowd[slotId(S.sl)])||"";
}

// ---------- invites & deterministic headlines ----------
function inviteAdd(d,until){
  if(!d||!S)return;
  let li=-1;
  if(until)li=legIdx(until);
  else{
    const g=leg();
    if(g&&g.c==="mia"&&g.kind!=="epi")li=S.li;
    else li=legs().findIndex((x,j)=>j>S.li&&x.c==="mia"&&x.kind!=="epi");
  }
  if(li<0)li=S.li;
  const b=BR(),inv=b.inv||(b.inv={});
  inv[d]=Math.max(inv[d]!=null?inv[d]:-1,li);
}

function brHead(pool){
  const list=arr((((PK.tr&&PK.tr.press)||{}).tide||{})[pool]);
  if(!list.length)return null;
  const x=HOOK.tok(list[S.li%list.length]);
  const h={x,src:"tide",tag:pool,leg:S.leg,dn:S.dn,crime:0};
  S.press.unshift(h);S.press.length=Math.min(S.press.length,40);
  return h;
}

// ---------- engine scenes (enc) ----------
function encAll(){
  const out=[];
  for(const own in LN){
    for(const e of arr((LN[own]||{}).enc)){
      if(e&&e.id)out.push({e,k:e.k||own,dist:null});
    }
  }
  const D=(CITY0&&CITY0.districts)||{};
  for(const d of Object.keys(D)){
    for(const e of arr((D[d]||{}).enc)){
      if(e&&e.id)out.push({e,k:e.k||null,dist:d});
    }
  }
  return out;
}
function encFind(id){return encAll().find(x=>x.e.id===id)||null}

function encMatch(it,mode,o={}){
  if(!BRON()||!S)return false;
  const e=it.e;
  if((e.on||"walk")!==mode)return false;
  if(e.once!==false&&S.bt["enc:"+e.id]!=null)return false;
  if(e.after){
    const rec=GATES()[e.after];
    if(!rec||!rec.r||rec.r==="none")return false;
    const gi=legIdx(rec.leg);
    if(gi<0||S.li<=gi)return false;
  }
  const g=o.g||leg(),wd=o.wd!=null?o.wd:wdNow(),sl=o.slot!=null?o.slot:slotId(S.sl),dw=o.dow!=null?o.dow:dow();
  if(!o.any){
    if(e.leg!=null&&!legIn(e.leg,g))return false;
    if(e.wd!=null&&!inr(wd,e.wd))return false;
    if(e.slot!=null&&!inr(sl,e.slot))return false;
    if(e.dow!=null&&!inr(dw,e.dow))return false;
  }
  if(mode==="walk"){
    const at=o.at||S.at;
    if(e.at!=null){if(!arr(e.at).some(x=>x===at||HOOK.resolve(x)===at))return false}
    else if(e.district!=null){if(!inr(districtOf(at),e.district))return false}
    else if(it.dist!=null){if(districtOf(at)!==it.dist)return false}
    if(it.k&&!e.meet){if(!P[it.k]||HOOK.where(it.k)!==at)return false}
    if(!o.noCd){
      const ec=(BRR().ec||{})[e.id];
      if(ec!=null&&S.dn-ec<(e.cd!=null?e.cd:3))return false;
    }
  }
  if(!o.stat&&e.when&&!whenOk(it.k&&P[it.k]?it.k:null,e.when))return false;
  return true;
}

const encSort=list=>list.slice().sort((a,b)=>(b.e.pri||0)-(a.e.pri||0)||(a.e.id<b.e.id?-1:a.e.id>b.e.id?1:0));

function encPanel(pn,defK){
  const o=Object.assign({},pn);
  if(o.insert&&!o.kind)o.kind="insert";
  else if(o.phone&&!o.kind)o.kind="phone";
  else if(o.card&&!o.kind)o.kind="card";
  if(!o.bg&&(!o.kind||o.kind==="photo"))o.bg=S.at;
  if(o.who==null){
    if((!o.kind||o.kind==="photo"||o.kind==="phone")&&defK&&P[defK])o.who=[[defK,pp(defK).mood]];
    else o.who=[];
  }
  if(!o._k&&defK)o._k=defK;
  return o;
}

function encChoiceNorm(c,defK){
  const o=Object.assign({},c);
  if(Array.isArray(o.then))o.then=o.then.map(p=>encPanel(p,defK));
  if(o.win&&Array.isArray(o.win.then))o.win=Object.assign({},o.win,{then:o.win.then.map(p=>encPanel(p,defK))});
  if(o.lose&&Array.isArray(o.lose.then))o.lose=Object.assign({},o.lose,{then:o.lose.then.map(p=>encPanel(p,defK))});
  return o;
}

function encPlay(e,o={}){
  if(typeof e==="string"){
    const hit=encFind(e);if(!hit)return false;
    e=hit.e;o=Object.assign({k:hit.k},o);
  }
  if(!e)return false;
  const k=e.k&&P[e.k]?e.k:o.k&&P[o.k]?o.k:null;
  if(k)meet(k);
  const title=HOOK.tok(e.title||(k?P[k].n:"Scene"),k);
  const panels=arr(e.panels).map(p=>encPanel(p,k));
  const used=()=>{
    if(S.bt["enc:"+e.id]==null)S.bt["enc:"+e.id]={d:S.dn,l:S.leg};
    if(k&&/(mock|revenge)/.test(e.id)&&BRR().rv&&BRR().rv[k]&&BRR().rv[k].rev)BR().rv[k].rev=0;
  };
  const fin=()=>{if(o.done)o.done();else afterScene(o.free?0:1)};
  if(e.gate){
    const isRoute=c=>!!(c&&c.fx&&c.fx.route&&c.fx.route[e.gate]);
    const showGate=reopen=>{
      const asMap=BRR().as||{};
      const ch=[];
      arr(e.ch).forEach((rawC,idx)=>{
        const c=encChoiceNorm(rawC,k);
        if(isRoute(c)){
          const btn=choiceOf(k,c,title,fin,used);
          if(btn)ch.push(btn);
        }else{
          const akey=e.id+":"+idx;
          if(asMap[akey])return;
          const asidePre=()=>{const b=BR();(b.as||(b.as={}))[akey]=1};
          const btn=choiceOf(k,c,title,()=>showGate(true),asidePre);
          if(btn)ch.push(btn);
        }
      });
      const ps=reopen&&panels.length?[panels[panels.length-1]]:panels;
      cut(title,ps,ch.length?ch:[["Go on",()=>{used();fin()}]],{src:"enc:"+e.id,k,summary:title});
    };
    showGate(false);
    return true;
  }
  const ch=choices(k,arr(e.ch).map(c=>encChoiceNorm(c,k)),title,fin,used);
  cut(title,panels,ch.length?ch:[["Go on",()=>{used();fin()}]],{src:"enc:"+e.id,k,summary:title});
  return true;
}

EV.enc=id=>{
  if(!BRON())return;
  const hit=encFind(id);if(!hit)return;
  if(hit.e.once!==false&&S.bt["enc:"+id]!=null)return;
  if(hit.e.when&&!whenOk(hit.k&&P[hit.k]?hit.k:null,hit.e.when))return;
  encPlay(hit.e,{k:hit.k,free:1});
};

function encRoll(from){
  if(!BRON()||!S||!S.made||S.over||BUSY||open())return false;
  const g=leg();if(!g||g.kind==="epi"||fixedNow())return false;
  if(BRR().encDn===S.dn)return false;
  const hit=encSort(encAll().filter(it=>encMatch(it,"walk",{at:S.at})))[0];
  if(!hit)return false;
  const b=BR();b.encDn=S.dn;(b.ec||(b.ec={}))[hit.e.id]=S.dn;
  encPlay(hit.e,{k:hit.k,free:1});
  return hit.e.id;
}

// ---------- district doors: yield & go wrapper ----------
function dYield(to){
  to=HOOK.resolve(to)||to;
  if(!to||!L[to]||!S)return false;
  if(placeActs(to).some(a=>a.id))return true;
  if(arr(S.prom).some(p=>!p.kept&&p.at&&(p.at===to||HOOK.resolve(p.at)===to)&&Math.floor(p.due/SL().length)===S.dn))return true;
  if(arr(S.aiPlans).some(pl=>pl&&pl.kind==="date"&&(pl.at===to||HOOK.resolve(pl.at)===to)))return true;
  if(cqDemands().some(u=>!u.shown&&P[u.k]&&HOOK.where(u.k)===to))return true;
  if(BRR().encDn!==S.dn&&encAll().some(it=>encMatch(it,"walk",{at:to})))return true;
  return false;
}

const goBr0=go;
go=function(x){
  const to=HOOK.resolve(x)||x,g=BRON()&&L[to]&&to!==S.at?dGate(to):null;
  if(g&&!dYield(to)){
    const c=CQ();if(c.bp["d:"+to]===now())return;c.bp["d:"+to]=now();
    cut(dName(g.d),[{bg:to,who:[],cap:g.why}],[["Go on",0]],{src:"door:"+to});
    return;
  }
  const was=S.at;goBr0(x);
  if(S.at!==was&&!open())encRoll(was);
};

// ---------- slot-mode enc wrappers ----------
const fixedAtBr0=fixedAt;
fixedAt=function(wd,sl){
  const base=fixedAtBr0(wd,sl);
  if(base||!BRON())return base;
  const g=leg();if(!g)return null;
  const s=slotId(sl),skey=slotKey(g,wd,s);
  if(S.bt[skey]!=null)return null;
  const hit=encSort(encAll().filter(it=>encMatch(it,"slot",{g,wd,slot:s})))[0];
  if(!hit)return null;
  return {kind:"enc",key:"enc:"+hit.e.id,e:hit.e,k:hit.k,b:{title:hit.e.title||(hit.k&&P[hit.k]?P[hit.k].n:"Scene")}};
};

const playFixedBr0=playFixed;
playFixed=function(it){
  if(it&&it.kind==="enc"){
    PLAY=it.key;
    const rawAt=arr(it.e.at)[0],at=rawAt?(HOOK.resolve(rawAt)||rawAt):null;
    if(at&&L[at])S.at=at;
    encPlay(it.e,{k:it.k,free:1,done:()=>{S.owed=null;PLAY="";afterScene(0)}});
    return;
  }
  return playFixedBr0(it);
};

const nextFixedBr0=nextFixed;
nextFixed=function(){
  const base=nextFixedBr0();
  if(!BRON())return base;
  const g=leg();if(!g)return base;
  const dep=seamsOf(g).find(x=>x.v==="depart");
  const n=SL().length,end=Math.min(base?base.abs:Infinity,(Math.max(legEndDn(g),dep?legStart(g)+dep.wd-1:-1)+1)*n);
  for(let a=now()+1;a<end;a++){
    const dn=Math.floor(a/n),sl=a%n,wd=dn-legStart(g)+1,s=slotId(sl);
    if(S.bt[slotKey(g,wd,s)]!=null)continue;
    const hit=encSort(encAll().filter(it=>encMatch(it,"slot",{g,wd,slot:s,dow:dow(dn)})))[0];
    if(hit)return {abs:a,dn,sl,label:hit.e.title||(hit.k&&P[hit.k]?P[hit.k].n:"the next scene")};
  }
  return base;
};

// ---------- five gates: framework, triggers, Gate 1–5 ----------
function g2Culprit(){
  const cfg=GATE_CFG("g2")||{};
  if(flagOn("nico_exposed"))return "nico";
  if(flagOn("pat_throw_r2_dx"))return "boyd";
  if(S.debt&&S.debt.boyd>0&&S.debt.since!=null&&S.dn-S.debt.since>=(cfg.debtDays!=null?cfg.debtDays:7))return "boyd";
  if((GATES().g1||{}).blood==="won"&&((S.rv&&S.rv.nico&&S.rv.nico.g)||0)>=(cfg.grudge!=null?cfg.grudge:80))return "nico";
  return null;
}

const GATE_ON={
  g1(rt,rec){
    const cfg=GATE_CFG("g1")||{};
    factionSet(rt,{scale:cfg.scale!=null?cfg.scale:0.5,secret:rt==="boyd"});
    const blood=flagOn("mia_nico_dawn_won")?"won":flagOn("mia_nico_owe200")?"lost":"none";
    rec.blood=blood;
    if(blood==="won"&&cfg.blood&&cfg.blood.invite)inviteAdd(cfg.blood.invite,cfg.blood.until);
    brHead("lane_"+rt);
    if(blood==="won"||blood==="lost")brHead("blood_"+blood);
  },
  g2(rt,rec){
    rec.st="done";
    if(rt==="expose"){
      const f=arr(S.rumors).find(x=>x.id===rec.fid);
      if(f)rumLeak(f,"written");
      if(rec.c)brHead("g2_expose_"+rec.c);
      if(rec.c==="boyd"&&P.boyd)demandAdd("boyd",{tpl:"pay",n:2000,stake:"heat"});
    }
  },
  g3(rt,rec){
    const h=rec.holder,w=rec.with;
    if(rt==="honest"){
      if(h&&P[h]){trust(h,3);rem(h,"Told the truth when it counted")}
    }else if(rt==="leak"){
      if(h&&P[h])lockSet(h,{days:5,why:"lied"});
      const f=rec.fid?arr(S.rumors).find(x=>x.id===rec.fid):arr(S.rumors).find(x=>!x.dead&&x.secret&&!x.leaked&&x.target===w&&(x.tag==="kiss"||x.tag==="tryst"));
      if(f)rumLeak(f,"written");
      brHead("g3_leak");
    }else if(rt==="ult"){
      let made=false;
      if(h&&P[h]){
        made=!!ultStart(h);
        if(!made&&w&&claimK(w))made=!!demandAdd(h,{tpl:"drop",o:w});
        if(!made)lockSet(h,{days:3,why:"walkout"});
      }
      const nr=legs().findIndex((g,j)=>(j>S.li||(j===S.li&&!(S.res[g.id]&&S.res[g.id].done)&&wdNow()<(firstMotoWd(g)||6)))&&g.kind==="race");
      if(nr>=0){
        const u=h?arr(S.ult).slice().reverse().find(x=>x.k===h&&!x.done):null;
        BR().g3w={k:h,li:nr,uid:u?u.id:null};
      }
    }
  },
  g4(rt){
    const cfg=GATE_CFG("g4")||{};
    if(rt==="cross"&&P.boyd)demandAdd("boyd",{tpl:"pay",n:cfg.crossPay||5000,stake:"heat"});
    else if(rt==="clean"&&P.rory)trust("rory",4);
  },
  g5(){}
};

function gateSet(g,rt,o={}){
  if(!BRON()||!S)return false;
  const cfg=GATE_CFG(g);
  if(!cfg)return false;
  if(rt!=="none"&&!arr(cfg.routes).includes(rt))return false;
  const gs=S.gates||(S.gates={});
  if(gs[g]&&gs[g].r)return false;
  gs[g]=Object.assign({},gs[g]||{},o,{r:rt,dn:S.dn,leg:S.leg});
  if(g==="g2"&&gs[g].st)gs[g].st="done";
  flagSet("br_"+g+"_"+rt);
  log("Gate "+g+": "+rt+".");
  if(!o.inf&&rt!=="none"&&GATE_ON[g])GATE_ON[g](rt,gs[g]);
  return true;
}

function gateActive(){
  if(!BRON()||!S)return null;
  const gs=BRCONF().gates||{};
  if(gs.g1&&S.li===0&&S.made&&!GR("g1"))return "g1";
  if(gs.g2&&(GATES().g2||{}).st==="open"&&!GR("g2"))return "g2";
  if(gs.g3&&!GR("g3")){
    const a=legIdx(gs.g3.from),b=legIdx(gs.g3.to);
    if(a>=0&&b>=0&&S.li>=a&&S.li<=b){
      if(arr(S.sec).some(s=>s&&!s.done&&s.kind==="love"&&(s.o==="*"?claimsK().some(o=>o!==s.k):claimK(s.o))))return "g3";
    }
  }
  if(gs.g4&&!GR("g4")&&S.band&&!S.band.verdict){
    const a=legIdx(gs.g4.from),b=legIdx(gs.g4.to);
    if(a>=0&&S.li>=a&&(b<0||S.li<=b))return "g4";
  }
  if(gs.g5&&leg()&&leg().kind==="epi"&&!GR("g5"))return "g5";
  return null;
}

function brTick(){
  if(!BRON()||!S||S.over||BUSY)return;
  if(S.made&&!BR().v)BR().v=1;
  const gs=BRCONF().gates||{};
  for(const [g,cfg] of Object.entries(gs)){
    if(GR(g))continue;
    const toI=legIdx(cfg.to);
    if(toI>=0&&S.li>toI){
      const cur=GATES()[g];
      const opened=g==="g1"?!!S.made:!!(cur&&cur.st==="open");
      gateSet(g,opened&&cfg.def?cfg.def:"none",{inf:1});
    }
  }
  if(gs.g2&&!(S.gates&&S.gates.g2)){
    const op=gs.g2.open||{leg:"R4",wd:6};
    if(S.leg===op.leg&&wdNow()>=(op.wd||6)){
      const c=g2Culprit();
      if(c){
        const f=rumorLog({tag:"sabotage",actor:c,target:null,secret:1,witness:false,x:"Somebody cut the fuel line on your ski."});
        (S.gates||(S.gates={})).g2={st:"open",c,fid:f?f.id:null,ev:0,dn:S.dn,leg:S.leg};
      }else gateSet("g2","none",{inf:1});
    }
  }
  if(gs.g4&&!GR("g4")){
    const fromI=legIdx(gs.g4.from),toI=legIdx(gs.g4.to),fromLeg=fromI>=0?legs()[fromI]:null;
    if(fromLeg&&S.li>=fromI&&(toI<0||S.li<=toI)){
      const d0=legStart(fromLeg);
      if(arr(gs.g4.clean).some(f=>S.f[f]&&S.f[f].d>=d0))gateSet("g4","clean");
    }
  }
  if(S.made&&!BRR().lc&&(!leg()||leg().kind!=="epi")){
    const r1=GR("g1");
    if(r1&&r1!=="none"){
      const id="enc_lane_"+r1;
      if(encFind(id)){BR().lc=1;pq("enc:"+id)}
    }
  }
  CQ().gate=gateActive();
}
slotHook(5.95,"branch",brTick);

// ---------- Gate 3: deterministic love & confrontation ----------
HOOK.noDice=s=>BRON()&&!!s&&s.kind==="love";
HOOK.found=(o,s)=>BRON()&&!!s&&!!arr(S.rumors).find(f=>f.id===s.fid&&arr(f.cf).includes(o));
HOOK.lieOk=(o,s,found)=>BRON()?(!found&&pp(o).t>=50):null;
HOOK.lieLab=(o,s,found)=>BRON()&&found?"Lie to their face":"";
HOOK.coin=o=>BRON()?pp(o).t<60:null;

const heartOkBr0=HOOK.heartOk;
HOOK.heartOk=(k,c)=>{
  if(BRON()&&GR("g3")==="leak"&&(GATES().g3||{}).holder===k)return false;
  return heartOkBr0(k,c);
};

let CONF=null;
function g3EvCaption(o,s,fact){
  const n=P[o]?P[o].n:whoName(o);
  if(s.via==="clip"||(fact&&fact.via==="clip"))return n+" has the clip up on a phone.";
  if(fact&&fact.leaked&&fact.witness&&fact.witness!==o&&P[fact.witness])return P[fact.witness].n+" told "+n+" what they saw.";
  return n+" walked in on it.";
}

const confrontBr0=confront;
confront=function(i,o){
  CONF=null;
  if(!BRON()||!P[o])return confrontBr0(i,o);
  const s=i>=0?S.sec[i]:null;
  if(!s||s.kind!=="love")return confrontBr0(i,o);
  const fact=arr(S.rumors).find(f=>f.id===s.fid)||null;
  const found=!!s.out||!!(fact&&arr(fact.cf).includes(o));
  const cfg=GATE_CFG("g3");
  const a=cfg?legIdx(cfg.from):-1,b=cfg?legIdx(cfg.to):-1;
  const inGate=!!(cfg&&!GR("g3")&&found&&a>=0&&b>=0&&S.li>=a&&S.li<=b);
  CONF={o,with:s.k,fid:s.fid||null,found,inGate,dn:S.dn};
  if(found){
    const cap=g3EvCaption(o,s,fact);
    cut(P[o].n,[{kind:"card",bg:S.at,who:[[o,"cold"]],cap}],[["Go on",()=>confrontBr0(i,o)]],{src:"g3ev:"+o,k:o});
    return;
  }
  return confrontBr0(i,o);
};

const outcomeBr0=outcome;
outcome=function(o,mode){
  const res=outcomeBr0(o,mode);
  if(BRON()&&CONF&&CONF.inGate&&CONF.o===o&&CONF.dn===S.dn){
    const c=CONF;CONF=null;
    const rt=(mode==="conf"||mode==="blame")?"honest":mode==="worse"?"leak":mode==="found"?"ult":null;
    if(rt)gateSet("g3",rt,{holder:o,with:c.with,fid:c.fid});
  }
  return res;
};

// ---------- Gate 4: band judge wrapper ----------
let BRV=null;
const throwVerdictBr0=throwVerdict;
throwVerdict=function(m,b){
  if(m)BRV={p:m.p,rv:m.rv?Object.assign({},m.rv):{}};
  return throwVerdictBr0(m,b);
};

const bandJudgeBr0=bandJudge;
bandJudge=function(verdict){
  const b=S&&S.band,wasOpen=!!(b&&!b.verdict),snapB=wasOpen?Object.assign({},b):null;
  let brv=BRV;BRV=null;
  if(!brv&&wasOpen){
    const x=resNow(),lm=arr(x.mo).filter(m=>!m.crown).slice(-1)[0];
    if(lm&&lm.p!=null)brv={p:lm.p,rv:x.rvL||{}};
  }
  const res=bandJudgeBr0(verdict);
  if(BRON()&&wasOpen&&GATE_CFG("g4")&&!GR("g4")){
    const cfg=GATE_CFG("g4"),a=legIdx(cfg.from),z=legIdx(cfg.to);
    if(a>=0&&S.li>=a&&(z<0||S.li<=z)){
      let rt=null;
      if(verdict==="ok"||verdict==="obvious")rt="fix";
      else if(verdict==="dx")rt="cross";
      else if(verdict==="outside"){
        let better=false;
        if(brv&&brv.p!=null&&snapB){
          if(snapB.behind){
            const rp=(brv.rv||{})[snapB.behind];
            if(rp!=null&&brv.p<rp)better=true;
          }else if(!snapB.vs&&snapB.lo!=null&&brv.p<snapB.lo){
            better=true;
          }
        }
        rt=better?"cross":"miss";
      }
      if(rt)gateSet("g4",rt,{v:verdict,li:S.li});
    }
  }
  return res;
};

// ---------- race pre / morning / post encs + Gate 3 ultimatum ----------
function g3wStep(nx){
  const w=BRR().g3w;
  if(!w||w.done||w.li!==S.li)return nx();
  if(w.uid&&!arr(S.ult).some(u=>u.id===w.uid&&!u.done)){BR().g3w.done=1;return nx()}
  BR().g3w.done=1;
  S.mood=cl(S.mood-10);
  cut("Race morning",[{kind:"card",bg:S.at,who:P[w.k]?[[w.k,"cold"]]:[],cap:whoName(w.k)+"'s ultimatum sits unanswered on your phone. You ride with it."}],
    [["Go on",nx]],{src:"g3w:"+w.k,k:P[w.k]?w.k:null});
}

const seamPreBr0=SEAM.pre;
SEAM.pre=o=>{
  if(!BRON())return seamPreBr0(o);
  const list=encSort(encAll().filter(it=>encMatch(it,"pre",{g:o.g,wd:o.wd,slot:o.slot})));
  const st=[nx=>g3wStep(nx),...list.map(it=>nx=>encPlay(it.e,{k:it.k,free:1,done:nx}))];
  steps(st,()=>seamPreBr0(o));
};

const seamMornBr0=SEAM.morning;
SEAM.morning=o=>{
  if(!BRON())return seamMornBr0(o);
  const hasPre=seamsOf(o.g).some(x=>x.v==="pre");
  const list=encSort(encAll().filter(it=>encMatch(it,"pre",{g:o.g,wd:o.wd,slot:o.slot})&&(!hasPre||it.e.wd!=null)));
  const st=[...(!hasPre?[nx=>g3wStep(nx)]:[]),...list.map(it=>nx=>encPlay(it.e,{k:it.k,free:1,done:nx}))];
  steps(st,()=>seamMornBr0(o));
};

HOOK.encPost=(g,nx)=>{
  if(!BRON())return nx();
  const list=encSort(encAll().filter(it=>encMatch(it,"post",{g})));
  if(!list.length)return nx();
  steps(list.map(it=>go2=>encPlay(it.e,{k:it.k,free:1,done:go2})),nx);
};

// ---------- race forks (section 5) ----------
function forkBook(g){
  if(!BRON()||!S||!g)return;
  const x=S.res[g.id];
  if(!x||!x.done||x.skipped||x.forfeit||x.dns)return;
  const b=BR(),fk=b.fk||(b.fk={});
  if(fk[g.id])return;
  fk[g.id]=1;
  const F=BRCONF().fork||{},rvs=b.rv||(b.rv={}),stRow=STANCE[x.crash?"crash":x.band]||{};
  if(x.band==="dnf"){
    for(const k of rivalIds()){
      const rec=rvs[k]||(rvs[k]={last:"",leg:"",w:0,l:0,d:0});
      rec.last="dnf";rec.leg=g.id;rec.d++;
    }
    pay(F.bill!=null?F.bill:800,"repairs");
    const woAmt=F.wo!=null?F.wo:20,woUlt=F.woUlt!=null?F.woUlt:70;
    for(const k of claimsK()){
      if(!P[k]||youngK(k)||(P[k].age!=null&&P[k].age<25))continue;
      const stFx=stRow[P[k].dz]||{};
      if(!stFx.wo)woAdd(k,woAmt);
      if(pp(k).wo>=woUlt){if(!ultStart(k))lockSet(k,{days:2,why:"worry"})}
    }
    return;
  }
  const wonList=[],lostList=[];
  for(const k of rivalIds()){
    if((x.rv||{})[k]==null)continue;
    const rec=rvs[k]||(rvs[k]={last:"",leg:"",w:0,l:0,d:0});
    if(arr(x.ahead).includes(k)){
      rec.last="won";rec.leg=g.id;rec.w++;wonList.push(k);
      if(x.winner!=="you"&&F.won&&F.won[k]){
        const d=F.won[k],v=rvOf(k);
        if(d.grudge)v.g=cl(v.g+d.grudge);
        if(d.respect)v.r=cl(v.r+d.respect);
      }
      if(F.invite&&F.invite[k])inviteAdd(F.invite[k]);
    }else if(arr(x.behind).includes(k)){
      rec.last="lost";rec.leg=g.id;rec.l++;rec.rev=1;lostList.push(k);
    }
  }
  if(wonList.length&&!(stRow.thrill&&Object.keys(stRow.thrill).length)){
    const th=F.thrill!=null?F.thrill:6;
    for(const k of claimsK()){
      if(!P[k]||P[k].dz!=="thrill"||youngK(k)||(P[k].age!=null&&P[k].age<25))continue;
      spAdd(k,th);
    }
  }
  if(lostList.length){
    const sh=b.sh||(b.sh={});
    if(!sh[g.id]){
      sh[g.id]=1;
      FX.spm(F.spm!=null?F.spm:-5);
      S.mood=cl(S.mood+(F.mood!=null?F.mood:-5));
    }
  }
  const hp=wonList.includes("nico")?"won_nico":wonList.includes("camille")?"won_camille":lostList.includes("nico")?"lost_nico":lostList.includes("camille")?"lost_camille":null;
  if(hp)brHead(hp);
}

const weekendBookBr0=weekendBook;
weekendBook=function(g,rep){
  const res=weekendBookBr0(g,rep);
  if(BRON())forkBook(g);
  return res;
};

// ---------- Gate 5: four endings (pure resolver + epilogue hook + warrant) ----------
function endingOf(){
  const pin=flagOn("hav_bag_pinched")||!!BRR().epiPinch;
  const r7=legIdx("R7"),side=S.side||(r7>=0&&S.li>r7?"default":"");
  if(pin)return {id:"fall",sub:"indicted"};
  if(flagOn("tr_gone"))return {id:"burn",sub:"gone"};
  if(side==="brito"||side==="kerr")return {id:"crown",sub:"witness"};
  if(flagOn("mia_boyd_book"))return {id:"phantom",sub:"book"};
  if(side==="teo")return {id:"phantom",sub:"freight"};
  if(side==="boyd"&&!flagOn("tr_boyd_fell"))return {id:"phantom",sub:"owned"};
  if(["fix","miss"].includes(GR("g4")))return {id:"phantom",sub:"envelope"};
  if(typeof ruined==="function"&&ruined())return {id:"fall",sub:S.bay7Lost?"baylost":"sold"};
  return {id:"crown",sub:(S.tab&&S.tab.champ)?"champ":"long"};
}

function endingMeta(e){
  const E=(endings()&&endings().ends)||{},fam=E[e.id],fb=END_FALLBACK[e.id]||{n:e.id,subs:{}};
  const n=(fam&&fam.n)||fb.n||e.id;
  const t=(fam&&fam[e.sub]&&fam[e.sub].t)||(fb.subs&&fb.subs[e.sub])||e.sub;
  return {id:e.id,sub:e.sub,n,t};
}

HOOK.endingInfo=any=>{
  if(!BRON()||!S)return null;
  const g5=GATES().g5;
  if(g5&&g5.r&&g5.r!=="none"){const m=endingMeta({id:g5.r,sub:g5.sub||""});return {id:m.id,sub:m.sub,n:m.n}}
  if(!any&&!(leg()&&leg().kind==="epi"))return null;
  const m=endingMeta(endingOf());
  return {id:m.id,sub:m.sub,n:m.n};
};

HOOK.endingPlay=nx=>{
  if(!BRON())return nx();
  const e=endingOf();
  gateSet("g5",e.id,{sub:e.sub});
  const E=(endings()&&endings().ends)||{},fam=E[e.id],sub=fam&&fam[e.sub];
  if(!sub||!arr(sub.panels).length)return nx();
  const title=fam.n||(END_FALLBACK[e.id]&&END_FALLBACK[e.id].n)||e.id;
  const panels=arr(sub.panels).map(p=>encPanel(p,null));
  cut(title,panels,[["Go on",nx]],{src:"epi:ending:"+e.id+":"+e.sub,summary:title});
};

const evPinchBr0=EV.pinch;
EV.pinch=a=>{
  if(BRON()&&leg()&&leg().kind==="epi")BR().epiPinch=1;
  return evPinchBr0(a);
};

// ---------- old saves (1.7) ----------
function branchInfer(s){
  if(!BRON()||!s||!s.made)return;
  const b=s.br||(s.br={});
  if(b.v)return;
  const cfg=BRCONF().gates||{},gs=s.gates||(s.gates={}),fOn=f=>!!(s.f&&s.f[f]!=null);
  if(cfg.g1&&!s.faction){
    s.faction=fOn("mia_vos_signed")?"vos":fOn("mia_boyd_freight")?"boyd":fOn("mia_halyard_signed")?"indie":"indie";
  }
  if(cfg.g1&&!gs.g1){
    const blood=fOn("mia_nico_dawn_won")?"won":fOn("mia_nico_owe200")?"lost":"none";
    gs.g1={r:s.faction||"indie",blood,dn:s.dn,leg:"L0",inf:1};
    if(!s.f["br_g1_"+gs.g1.r])s.f["br_g1_"+gs.g1.r]={d:s.dn,r:rnd(s.li)};
  }
  if(cfg.g2&&!gs.g2){
    const op=cfg.g2.open||{leg:"R4",wd:6},dec=cfg.g2.decide||{leg:"L7",wd:1,slot:"n"};
    const opI=legIdx(op.leg),decI=legIdx(dec.leg),gNow=legs()[s.li];
    const curWd=gNow?s.dn-legStart(gNow)+1:1,decSl=slotIdx(dec.slot||"n");
    const beforeOpen=opI>=0&&(s.li<opI||(s.li===opI&&curWd<(op.wd||6)));
    const pastDec=decI>=0&&(s.li>decI||(s.li===decI&&(curWd>(dec.wd||1)||(curWd===(dec.wd||1)&&s.sl>=decSl))));
    if(!beforeOpen){
      if(pastDec){
        gs.g2={r:"none",dn:s.dn,leg:s.leg,inf:1};
        if(!s.f.br_g2_none)s.f.br_g2_none={d:s.dn,r:rnd(s.li)};
      }else{
        const bt=s.bt||{};
        const sawNico=bt.rory_sabotage_nico!=null||bt["enc:enc_g2_found_nico_a"]!=null||bt["enc:enc_g2_found_nico_b"]!=null;
        const sawDx=bt.rory_sabotage_dx!=null||bt["enc:enc_g2_found_boyd_a"]!=null||bt["enc:enc_g2_found_boyd_b"]!=null;
        if(sawNico||sawDx){
          const c=(fOn("nico_exposed")||sawNico)?"nico":"boyd";
          const ev=(bt.rory_sabotage_nico!=null||bt.rory_sabotage_dx!=null||bt["enc:enc_g2_found_nico_b"]!=null||bt["enc:enc_g2_found_boyd_b"]!=null)?1:0;
          gs.g2={st:"open",c,fid:null,ev,dn:s.dn,leg:s.leg,inf:1};
        }else{
          gs.g2={r:"none",dn:s.dn,leg:s.leg,inf:1};
          if(!s.f.br_g2_none)s.f.br_g2_none={d:s.dn,r:rnd(s.li)};
        }
      }
    }
  }
  if(cfg.g3&&!gs.g3){
    const toI=legIdx(cfg.g3.to);
    if(toI>=0&&s.li>toI){
      gs.g3={r:"none",dn:s.dn,leg:s.leg,inf:1};
      if(!s.f.br_g3_none)s.f.br_g3_none={d:s.dn,r:rnd(s.li)};
    }
  }
  if(cfg.g4&&!gs.g4){
    if(!(s.band&&!s.band.verdict)){
      const fromI=legIdx(cfg.g4.from),toI=legIdx(cfg.g4.to),fromLeg=fromI>=0?legs()[fromI]:null;
      const d0=fromLeg?legStart(fromLeg):0;
      let rt=null;
      if(fOn("tr_boyd_cross"))rt="cross";
      else if((fOn("tr_throw_r5")&&!fOn("tr_throw_r5_dx"))||fOn("tob_band")||fOn("mia_boyd_deal"))rt="fix";
      else if(fromLeg&&arr(cfg.g4.clean).some(f=>s.f[f]&&s.f[f].d>=d0))rt="clean";
      else if(toI>=0&&s.li>toI)rt="none";
      if(rt){
        gs.g4={r:rt,dn:s.dn,leg:s.leg,inf:1};
        if(!s.f["br_g4_"+rt])s.f["br_g4_"+rt]={d:s.dn,r:rnd(s.li)};
      }
    }
  }
  b.v=1;
}
LOADFIX.push(branchInfer);

// ---------- vocabulary (1.3) ----------
WHEN.route=v=>routeOk(v);
WHEN.culprit=v=>{const c=(GATES().g2||{}).c;return !!c&&inr(c,v)};
WHEN.evidence=v=>Object.entries(v||{}).every(([g,want])=>!!(GATES()[g]&&GATES()[g].ev)===!!want);
WHEN.fork=v=>Object.entries(v||{}).every(([k,want])=>{const rv=(BRR().rv||{})[k];return !!rv&&inr(rv.last,want)});
WHEN.invite=v=>arr(v).some(hasInvite);
WHEN.shut=v=>arr(v).some(d=>!!dShutD(d));
WHEN.ending=v=>{const rt=GR("g5")||(leg()&&leg().kind==="epi"?endingOf().id:"");return !!rt&&inr(rt,v)};

FX.route=v=>{if(!v||typeof v!=="object")return;for(const [g,rt] of Object.entries(v))gateSet(g,rt)};
FX.clue=v=>{if(typeof v!=="string")return;const [g,c]=v.split(":"),rec=S.gates&&S.gates[g];if(!rec||(c&&rec.c!==c))return;rec.ev=1};
FX.invite=v=>{if(typeof v==="string")inviteAdd(v);else if(v&&typeof v==="object")inviteAdd(v.d,v.until)};
FX.uninvite=v=>{const inv=BR().inv;if(inv)for(const d of arr(v))delete inv[d]};

const unflagBr0=FX.unflag;
FX.unflag=(v,k,p)=>{
  const keep=arr(v).filter(f=>!/^br_g[1-5]_/.test(String(f)));
  if(keep.length)unflagBr0(keep,k,p);
};
