// ---------- the rivals ----------
// Joined into tour.js at //@rivals (docs/tour/tech.md 1.3, 4.9; GDD 6.2, 6.4, 6.7). The invented rivals on the water are
// the tour people with a racing slot (people.json tour:true and ri): Camille and Nico in the real packs. Each has a record
// in S.rv: grudge (g) and respect (r), 0 to 100, and a head-to-head [ahead, behind] over weekends. The moto reports move
// them (rules.rivals.events), and what the racing is told about a rival comes from here: their story form (rform, which
// race.js clamps with the one cap), Nico's fear (cancelled by fear:{nico:false}), and their aggression against you (aggr:
// raised by grudge, dropped to nothing by respect). The real roster never has a record here: they get no story at all.

// The GDD's starting records (GDD 6.4). Anyone else with a racing slot starts from nothing.
const RV0={camille:{g:10,r:20},nico:{g:40,r:10}};
const RVK=()=>Object.assign({aggr:{camille:0.3,nico:0.75},grudgeHot:60,grudgeAggr:0.2,respectClean:60,
  events:{pass:{respect:3},contact:{grudge:8},ahead:{grudge:2,respect:2},win:{nico:{grudge:6},camille:{respect:6}},callout:{grudge:10},cover:{respect:15}}},
  ((T&&T.rules)||{}).rivals||{});
// The rivals: every loaded person with a racing slot, in their slot order.
const rivalIds=()=>Object.keys(P).filter(k=>P[k].tour&&P[k].ri!=null).sort((a,b)=>P[a].ri-P[b].ri);
// A record is made with its starting numbers the first time it is needed (folk.js's rvOf makes an empty one).
function rvSeed(){for(const k of rivalIds())if(!S.rv[k]){const z=RV0[k]||{g:0,r:0};S.rv[k]={g:z.g,r:z.r,h2h:[0,0]}}}
slotHook(0.5,"rivals",rvSeed);
// An event of GDD 6.4 on a rival: {grudge, respect}, with a per-rival form ({nico:{grudge:6}}) where the table has one.
function rvEvent(k,name){
  const e=RVK().events[name];if(!e)return;const d=e[k]&&typeof e[k]==="object"?e[k]:e.grudge!=null||e.respect!=null?e:null;if(!d)return;
  const x=rvOf(k);if(d.grudge)x.g=cl(x.g+d.grudge);if(d.respect)x.r=cl(x.r+d.respect);
}
// A moto's report on each rival: a clean pass on them earns respect, contact you started earns grudge, and finishing ahead
// of them both (GDD 6.4). A moto you were out of moves nothing but the contact.
function rvMoto(rep){
  rvSeed();const out=!!(rep.me&&rep.me.out);
  for(const k of rivalIds()){const v=(rep.rivals||{})[k];if(!v)continue;
    if(v.cleanPass)rvEvent(k,"pass");
    if(v.iStarted)rvEvent(k,"contact");
    if(!out&&!v.ahead&&!v.dnf)rvEvent(k,"ahead")}
}
// The weekend: head to head, and beating a rival for the win when they were second (Nico's grudge, Camille's respect).
function rvWeekend(x){
  rvSeed();
  for(const k of rivalIds()){const pl=(x.rv||{})[k];if(pl==null||!x.p)continue;const h=rvOf(k).h2h;
    if(x.p<pl)h[0]++;else h[1]++;
    if(x.p===1&&pl===2)rvEvent(k,"win")}
}
// What the racing is told about the rivals for one moto: form (their rform, for the next race), fear (cancelled for the
// next moto by fear:{k:false}), and aggr: each rival's own, +0.2 at grudge 60 or more, nothing at respect 60 or more (they
// race you clean and leave you room). marks: the rivals tagged on the HUD.
function rvOpen(){
  rvSeed();const R=RVK(),form={},aggr={},fear={},mark=[];
  for(const k of rivalIds()){const x=rvOf(k);mark.push(k);
    const f=S.rform[k];if(f&&Object.keys(f).length)form[k]=Object.assign({},f);
    if(S.fear[k]===false)fear[k]=false;
    const a0=R.aggr[k]!=null?R.aggr[k]:null;
    if(x.r>=R.respectClean)aggr[k]=0;else if(x.g>=R.grudgeHot&&a0!=null)aggr[k]=Math.round((a0+R.grudgeAggr)*100)/100}
  return {form,fear,aggr,mark};
}
// The fear cancel lasts one moto; story form lasts the race weekend it was set for.
const rvMotoDone=()=>{S.fear={}};
const rvWeekDone=()=>{S.rform={}};
// The press: calling a rival out (GDD 6.4, +10 grudge) is remembered on the weekend for the papers.
function rvCallout(k){rvEvent(k,"callout");const x=resNow();if(x)x.calledout=k}
// Havasu gestures (GDD 6.7): a rival at respect 60 or more may wait at the end of the cool-down lap. The story reads it
// from the rival's respect (respect:{camille:60}); race.js adds the one line on the standings card at R9.
function rvGesture(){const R=RVK();return rivalIds().filter(k=>rvOf(k).r>=R.respectClean)}
