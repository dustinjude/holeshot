// ---------- the map and the Tour route ----------
// Joined into tour.js at //@map (docs/tour/tech.md 4.12; GDD 9.2). The Map tab draws the town from its city.json map spec
// (400 wide, h tall: water and land shapes, each place at its map:[x, y]), with the faces of who is at each place this
// slot, a marker where a beat waits, and patrol markers at two or more light bars in Miami and the US towns. A place
// without map coordinates is laid out on the spec's grid (cols and rows), or on a plain grid when there is no spec.
// Tapping a place moves you there (the kernel's go, through data-go) and switches to Here.
// The Tour tab is the season as a vertical route of legs with your results, the standings, the rivals' cards and the next
// round; race.js and rivals.js (K5) fill in what they own (S.tab, S.rv), and until then the tab says what is still to come.

// Real towns by pack code, for legs whose pack is not loaded yet.
const TOWNS={mia:"Miami",doh:"Doha",pat:"Pattaya",cay:"Grand Cayman",dab:"Daytona Beach",olb:"Olbia",gyr:"Győr",tob:"Lake Toba",hav:"Lake Havasu"};
const townName=c=>((PK[c]||{}).city||{}).n||TOWNS[c]||String(c||"").toUpperCase();

function mapSpots(){
  const M=CITY0.map||{},ids=Object.keys(L),W=400,H=M.h||Math.max(360,Math.ceil(ids.length/3)*140);
  const cols=arr(M.cols).length>1?M.cols:[0,133,267,400],rows=arr(M.rows).length?M.rows:Array.from({length:Math.ceil(ids.length/3)},(_,i)=>70+i*130);
  const free=[];for(const y of rows)for(let c=0;c<cols.length-1;c++)free.push([(cols[c]+cols[c+1])/2,y]);
  const used=new Set(ids.filter(id=>Array.isArray(L[id].map)).map(id=>L[id].map.join(",")));
  let fi=0;const spot={};
  for(const id of ids){
    if(Array.isArray(L[id].map)){spot[id]=L[id].map;continue}
    while(fi<free.length&&used.has(free[fi].join(",")))fi++;
    spot[id]=free[fi++]||[60+(fi%3)*140,60+Math.floor(fi/3)*130];
  }
  return {W,H,spot,M};
}
function mapView(){
  const {W,H,spot,M}=mapSpots(),n=lightOf({})==="night";
  const shapes=arr(M.water).map(r=>`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="10" class="wtr"/>`).join("")+
    arr(M.land).map(p=>Array.isArray(p[0])?`<polygon points="${p.map(q=>q.join(",")).join(" ")}" class="lnd"/>`:`<rect x="${p[0]}" y="${p[1]}" width="${p[2]}" height="${p[3]}" class="lnd"/>`).join("");
  // roads: a line from each place to the next, so the town reads as one place
  const ids=Object.keys(L);
  const roads=ids.slice(1).map((id,i)=>{const a=spot[ids[i]],b=spot[id];return `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/>`}).join("");
  const patrol=lightBars()>=2&&(S.c==="mia"||isUS(S.c))?patrols(spot):"";
  const waits=new Set(ids.filter(id=>id!==S.at&&placeActs(id).some(a=>a.id&&a.hot>=2)));
  const pins=ids.map(id=>{const [x,y]=spot[id],ppl=HOOK.present(id),me=id===S.at;
    const dg=!me&&typeof dGate==="function"?dGate(id):null;
    const bn=!me&&typeof banAt==="function"?banAt(id):null;
    const why=dg?dg.why:bn?(bn.by&&P[bn.by]?P[bn.by].n+"'s word":"House rules"):"";
    const closed=!!why;
    const lab=me?"You are here: "+L[id].n:closed?L[id].n+", closed: "+why:"Go to "+L[id].n;
    // Near the left or right edge the label hangs inward from the dot, near the foot it goes above it, so no name is cut
    // off or squeezed to a letter a line. A pin on the right is placed from the right edge, so its box grows leftward.
    const fx=x/W,side=fx<.18?" l":fx>.82?" r":"",up=y/H>.9?" up":"";
    const pos=side===" r"?`right:${((1-fx)*100).toFixed(2)}%`:`left:${(fx*100).toFixed(2)}%`;
    return `<button type="button" class="pin${side}${up}${me?" me":""}${closed?" closed":""}${waits.has(id)?" wait":""}" ${me?"disabled":`data-go="${esc(id)}"`} aria-label="${esc(lab)}" style="${pos};top:${(y/H*100).toFixed(2)}%">`+
      `<i class="dot"></i><span class="pn">${esc(L[id].n)}</span>${ppl.length?`<span class="pf">${ppl.slice(0,3).map(k=>faceStub(k,pp(k).mood,22)).join("")}${ppl.length>3?`<em>+${ppl.length-3}</em>`:""}</span>`:""}</button>`}).join("");
  return `<p class="eyebrow">${esc(townName(S.c))} · ${esc(slotName(S.sl))}</p><div class="map${n?" night":""}" id="map" style="aspect-ratio:${W}/${H}">`+
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><rect width="${W}" height="${H}" class="bgm"/>${shapes}<g class="rd">${roads}</g>${patrol}</svg>${pins}</div>`+
    `<p class="fine">Moving takes no time. Who is where changes with the hour.</p>`;
}
// Patrol markers near two or three places, moved each slot.
function patrols(spot){
  const q=krng(S.dn*7+S.sl+1),ids=Object.keys(spot),n=Math.min(ids.length,1+lightBars()-1);
  let s="";for(let i=0;i<n;i++){const [x,y]=spot[ids[Math.floor(q()*ids.length)]];s+=`<g class="cop" transform="translate(${(x+18+q()*20).toFixed(0)} ${(y-26).toFixed(0)})"><rect x="-10" y="-5" width="20" height="10" rx="3"/><rect x="-6" y="-8" width="5" height="3" class="b1"/><rect x="1" y="-8" width="5" height="3" class="b2"/></g>`}
  return s;
}

// ---------- the Tour tab ----------
const ORD=n=>n+(n%100>10&&n%100<14?"th":n%10===1?"st":n%10===2?"nd":n%10===3?"rd":"th");
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const dateOf=dn=>{const d=new Date(Date.parse(((T&&T.epoch)||"2026-11-01")+"T00:00:00Z")+dn*864e5);return MON[d.getUTCMonth()]+" "+d.getUTCDate()};
function tourView(){
  const h=[],L0=legs();
  // the next round
  const nx=L0.slice(S.li).find(g=>g.kind==="race"&&!(S.res[g.id]&&S.res[g.id].done));
  if(nx)h.push(`<div class="card"><p class="eyebrow">Next round${nx.stop!=null?" · Round "+(nx.stop+1):""}</p><h2 class="big">${esc(townName(nx.c))}</h2>`+
    `<p class="li">${esc(daysToLine())} days to the start line${nx.site?" · "+esc(nx.site):""}${nx.cond?" · "+esc(nx.cond):""}</p>`+
    (S.worth&&S.worth.leg===nx.id?`<p class="li">${esc(S.worth.text||"")}</p>`:"")+`</div>`);
  // the route
  h.push(`<div class="route" id="route">${L0.filter(g=>g.kind!=="epi").map((g,i)=>{const idx=L0.indexOf(g),st=idx<S.li?"done":idx===S.li?"now":"next",r=S.res[g.id]||{};
    const res=r.p?ORD(r.p)+(r.band?" · "+r.band:""):r.done?"Raced":"";
    return `<div class="leg ${st} ${g.kind}"><i></i><div><b>${esc(g.kind==="race"?"Round "+((g.stop||0)+1)+" · "+townName(g.c):"Home · "+townName(g.c))}</b>`+
      `<span>${esc(dateOf(dnOf(g.from)))} – ${esc(dateOf(dnOf(g.from)+(g.days||1)-1))}${res?" · "+esc(res):""}${st==="now"?" · You are here":""}</span></div></div>`}).join("")}</div>`);
  // standings, from race.js (S.tab.rows: [{n, pts, me}]) once a weekend has been raced
  const rows=arr(S.tab&&S.tab.rows);
  h.push(`<div class="card"><p class="eyebrow">Standings</p>${rows.length?`<ol class="stand">${rows.slice(0,12).map(rw=>`<li class="${rw.me?"me":""}"><span>${esc(rw.n)}</span><b>${esc(rw.pts)}</b></li>`).join("")}</ol>`:
    `<p class="li">The table starts after the first weekend.</p>`}</div>`);
  // the rivals
  const rv=Object.keys(P).filter(k=>P[k].c==="tr"&&(P[k].rival||P[k].num||S.rv[k]));
  if(rv.length)h.push(`<div class="cards">${rv.map(k=>{const v=S.rv[k]||{g:0,r:0,h2h:[0,0]};
    return `<div class="pc">${faceStub(k,pp(k).mood,46)}<div class="pc-t"><b>${esc(P[k].n)}${P[k].num?" #"+esc(P[k].num):""}</b><span>Grudge ${Math.round(v.g||0)} · Respect ${Math.round(v.r||0)}</span>`+
      `<span>Head to head ${arr(v.h2h)[0]||0}–${arr(v.h2h)[1]||0}</span></div></div>`}).join("")}</div>`);
  return h.join("");
}
