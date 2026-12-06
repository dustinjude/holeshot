// ---------- walkable 3D paddock hub (story side v5) ----------
// Joined into tour.js at //@hub. Connects Plate One's current location, cast present,
// live standings, rival ski, town travel gates, Walk-With-Me companions, Marina Fast-Walk
// Directory, in-world 3D Co-Op Activities, live NPC invitations, and Gemini Live Talk
// with real gameplay consequences straight to src/game/hub3.js.

let HUB_ON=false, HUB_NEAR=null, HUB_STK=null;
let HUB_ZONE="Main Marina Pier", HUB_COMP=null, HUB_DLG=null, HUB_DIR=false, HUB_PEOPLE=[];
let HUB_INV=null, HUB_COOP=null;

const HUB_ACT_META={
  bar:{title:"Waterfront Bar",verb:"Grab a Drink",walk:"Walking over to the Waterfront Bar with "},
  wrench:{title:"Wrench Bench",verb:"Wrench on Ski",walk:"Heading over to the Wrench Bench with "},
  mic:{title:"East Sound Stage",verb:"Jam at Stage",walk:"Walking over to the East Sound Stage with "},
  lookout:{title:"Waterfront Overlook",verb:"Watch the Bay",walk:"Heading out to the Overlook with "},
  launch:{title:"Launch Slip",verb:"Water Sprint",walk:"Walking down to the Launch Slip with "}
};

function walk3Ok(at){
  const pl=L&&L[at]; if(!pl) return true;
  if(at==="casa") return false;
  const rs=arr(pl.roles), k=String(pl.kind||"");
  if(rs.includes("work")||rs.includes("pits")||rs.includes("water")) return true;
  if(pl.lodge||rs.includes("stay")) return false;
  if(/home|house|room|hotel|studio|office/.test(k)) return false;
  return true;
}

function walk3BoardData(){
  const head=((typeof CITY0==="object"&&CITY0&&CITY0.n)||townName(S.c)||"TOUR").toUpperCase()+" · STANDINGS";
  const sub=typeof nextLine==="function"?nextLine():"Nine Waters World Tour";
  const raw=arr(S&&S.tab&&S.tab.rows);
  let rows=[];
  if(raw.length){
    rows=raw.slice(0,4).map((r,i)=>`${i+1}. ${String(r.n||"Racer").toUpperCase()} — ${r.pts||0} PTS${r.me?" (YOU)":""}`);
  }else{
    const myNum=S&&S.me&&S.me.num?`#${S.me.num}`:"#40";
    rows=[
      "1. CAMILLE — DEFENDING PACE",
      "2. NICO — FACTORY SKI",
      `3. YOU (${myNum}) — CHALLENGER`,
      "4. OPEN FIELD — QUALIFYING"
    ];
  }
  return {head,sub,rows};
}

function walk3RivalSki(){
  const pref=["camille","nico","marco","elena"];
  let rk=pref.find(k=>P&&P[k]&&HOOK&&HOOK.inTown&&HOOK.inTown(k))||pref.find(k=>P&&P[k])||"camille";
  const q=(P&&P[rk])||{n:"Camille"};
  const palettes={
    camille:{hull:"#b82238",trim:"#ffd048",slash:"#f2f6f8"},
    nico:{hull:"#1b4f8c",trim:"#35d6e8",slash:"#ffffff"},
    marco:{hull:"#246b45",trim:"#f0a830",slash:"#eef4f0"},
    elena:{hull:"#5e2d82",trim:"#ff6fa3",slash:"#f5eef8"}
  };
  const pal=palettes[rk]||{hull:"#b82238",trim:"#ffd048",slash:"#f2f6f8"};
  return Object.assign({id:rk,name:`${q.n||"Rival"}'s Factory Ski`},pal);
}

function walk3TravelList(){
  if(!L||!S) return [];
  return Object.keys(L)
    .filter(id=>id!==S.at&&walk3Ok(id))
    .map(id=>{
      const who=(HOOK&&HOOK.present?HOOK.present(id):[])||[];
      return {id,n:L[id].n||placeName(id),count:who.length,names:who.slice(0,3).map(k=>(P[k]&&P[k].n)||k)};
    })
    .sort((a,b)=>b.count-a.count||a.n.localeCompare(b.n))
    .slice(0,5);
}

// Contextual overheard dockside banter lines tailored to each character's role
function walk3BanterLinesFor(k,q){
  const role=String((q&&q.role)||"").toLowerCase();
  const town=townName(S&&S.c)||"town";
  if(/rival|racer|rider|champion/.test(role)||q.ri!=null){
    return [
      `"Buoy two's got a nasty cross-chop today."`,
      `"Heard the factory hulls pulled half a second on the straight."`,
      `"Everybody's talking fast until the band drops in ${town}."`
    ];
  }
  if(/mechanic|wrench|fabricator|hull|shop/.test(role)){
    return [
      `"Salt's eating impellers faster in ${town} than Miami."`,
      `"If they don't re-shim that intake grate before moto two..."`,
      `"Fresh plugs, tight sponsor decals — that's half the paddock."`
    ];
  }
  if(/music|rapper|dj|producer|club|artist/.test(role)){
    return [
      `"That bass off the east jetty carries all the way across the slips."`,
      `"We ought to run a sunset set right off the dock tonight."`,
      `"Half the tour's gonna be at the bar deck after dark."`
    ];
  }
  return [
    `"Best breeze in ${town} right here on the planks."`,
    `"Did you see that practice ski carving the outer turn buoy?"`,
    `"Big energy in the paddock this week."`
  ];
}

// Sync active AI-chat plans and live NPC invitations into 3D HUD & mini-radar
function walk3SyncPlans(){
  const list=typeof aiPlans==="function"?aiPlans():[];
  const hereIds=new Set(HUB_PEOPLE.map(p=>p.id));
  const idsHere=list.filter(pl=>hereIds.has(pl.k)).map(pl=>pl.k);
  if(HS&&typeof HS.hubPlans==="function") HS.hubPlans(idsHere);
  const pill=$("hub-plan");
  if(!pill) return;
  if(HUB_INV&&HUB_INV.exp>Date.now()&&P&&P[HUB_INV.id]&&hereIds.has(HUB_INV.id)){
    const meta=HUB_ACT_META[HUB_INV.act]||HUB_ACT_META.lookout;
    pill.hidden=false;
    pill.className="hub-plan inv";
    pill.textContent=`${P[HUB_INV.id].n}: ${meta.verb} together · Tap to join`;
    return;
  }
  HUB_INV=null;
  const pl=list.find(x=>hereIds.has(x.k))||list.find(x=>HOOK&&HOOK.inTown&&HOOK.inTown(x.k));
  if(pl&&P&&P[pl.k]){
    const icon=pl.kind==="date"||pl.kind==="commit"||pl.kind==="invite"?"♥":pl.kind==="race"?"⚡":"★";
    const hereNow=hereIds.has(pl.k);
    pill.hidden=false;
    pill.className="hub-plan";
    pill.textContent=`${icon} ${pl.label||P[pl.k].n} · ${hereNow?"Tap to go":"Tap to meet"}`;
    return;
  }
  pill.hidden=true;
  pill.textContent="";
}

// Someone who is not speaking to you (a lockout, conseq.js) turns away on the dock: banter, a wave, a flirt, doing
// something together and walking together all get one cold caption, and nothing lands.
const hubLocked=id=>!!(HOOK&&HOOK.lockOf&&HOOK.lockOf(id));
const hubColdLine=id=>{const q=P[id]||{};return HOOK.tok(q.cold||(q.n||"They")+" looks straight through you.",id)};
function hubTurnAway(id){
  if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",hubColdLine(id),"Not speaking to you");
}
// A flirt on the dock can be refused like any other (HOOK.resist, applied the way a tap is, through did1). Returns the
// shut-down's caption when it was refused, "" when it goes ahead and lands nothing, null when it lands, and false when
// the dock has closed: anything it set off that opens a scene (a lockout's own events) makes the dock step aside, as it
// does for every scene, and then the caller stops at once.
function hubFlirtAsk(id){
  let res=null;
  did1(()=>{res=HOOK.resist(id,"flirt",2)});
  if(HOOK.isOpen()) walk3Close(true);
  return HUB_ON?res:false;
}
// A friendly round off the dock (banter, a wave, a drink, the bench, the stage, the rail, a round at the bar) is banter
// to resistance: refused while someone is done with you, has told you no today, is cold on you, or will not stand your
// conduct. Its cost is charged once a day a person (wState().hubRx); after that, and for a round that would land
// nothing anyway, the refusal shows at no cost. It writes the save, so it runs inside a tap. Returns the refusal's
// caption, or null when the round lands.
function hubSoftNo(id){
  if(!HOOK.resist(id,"banter",1)) return null;
  const ws=wState(), rx=ws.hubRx||(ws.hubRx={});
  if(rx[id]===S.dn) return hubColdLine(id);
  rx[id]=S.dn;
  return HOOK.resist(id,"banter",2)||hubColdLine(id);
}
// The same from the dock itself: fresh says whether the round would land anything. Returns the caption, null when it
// lands, or false when the dock has closed and the caller must stop.
function hubAsk(id,fresh){
  if(!HOOK.resist(id,"banter",1)) return null;
  if(!fresh) return hubColdLine(id);
  let res=null;
  did1(()=>{res=hubSoftNo(id)});
  if(HOOK.isOpen()) walk3Close(true);
  return HUB_ON?res:false;
}
// A refusal on the dock: the caption in the dialog (when one is open) and over their head, and nothing of the round.
function hubRefused(id,cap){
  if(HUB_DLG){HUB_DLG.line=cap; HUB_DLG.imp=["Shut down"]; HUB_DLG.done=true;}
  if(HUB_COOP) HUB_COOP.done=true;
  if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",cap,"Shut down");
  if(HUB_DLG) walk3DlgRender();
}

// Fired by hub3.js when an autonomous NPC proactively walks over and invites the player!
function walk3OnInvite(id,act,line){
  if(!HUB_ON||!S||!P||!P[id]) return;
  if(hubLocked(id)) return;
  // Never invite under-25 / nightlife-shielded characters to the bar
  let safeAct=act||"lookout";
  if(safeAct==="bar"&&((typeof youngK==="function"&&youngK(id))||(typeof wDrinkOk==="function"&&!wDrinkOk(id))||(typeof shieldK==="function"&&shieldK(id,"nightlife")))){
    safeAct="lookout";
  }
  HUB_INV={id,act:safeAct,line:line||"",exp:Date.now()+22000};
  walk3SyncPhone();
  walk3SyncPlans();
}

// Tap on the top-left live invite / AI-plan pill
function walk3PlanTap(){
  if(!HUB_ON||!S) return;
  if(HUB_INV&&P&&P[HUB_INV.id]){
    const inv=HUB_INV;
    HUB_INV=null;
    walk3SyncPlans();
    walk3DoActivity(inv.id,inv.act);
    return;
  }
  const list=typeof aiPlans==="function"?aiPlans():[];
  const hereIds=new Set(HUB_PEOPLE.map(p=>p.id));
  const pl=list.find(x=>hereIds.has(x.k))||list.find(x=>HOOK&&HOOK.inTown&&HOOK.inTown(x.k));
  if(pl&&typeof sayRunPlan==="function"){
    sayRunPlan(pl,{in3d:hereIds.has(pl.k)});
    walk3SyncPlans();
  }
}

function walk3SyncPhone(){
  const ph=$("hub-phone");
  if(!ph||!S) return;
  const n=typeof phoneBadge==="function"?phoneBadge():0;
  ph.innerHTML=`Phone${n?`<i class="badge">${n}</i>`:""}`;
  ph.setAttribute("aria-label",`Phone${n?", "+n+" new":""}`);
}

function walk3UpdateHeader(){
  const atEl=$("hub-at");
  if(!atEl||!S) return;
  const plName=L&&L[S.at]?L[S.at].n:placeName(S.at);
  const castTxt=HUB_PEOPLE.length?` · ${HUB_PEOPLE.length} here`:"";
  atEl.innerHTML=`<b>${esc(plName)}</b><span>${esc(townName(S.c))} · ${esc(slotName(S.sl))}${esc(castTxt)}</span><em>${esc(HUB_ZONE)}</em>`;
  const cp=$("hub-comp");
  if(cp){
    if(HUB_COMP&&P&&P[HUB_COMP]){
      cp.hidden=false;
      cp.textContent=`Walking with ${P[HUB_COMP].n} · Part ways`;
    }else{
      cp.hidden=true;
      cp.textContent="";
    }
  }
  walk3SyncPhone();
  walk3SyncPlans();
}

function walk3Open(keepComp){
  if(HUB_ON||!S||S.over||!HS||typeof HS.hub!=="function") return;
  const here=(HOOK&&HOOK.present?HOOK.present(S.at):[])||[];
  const accent=getComputedStyle(host).getPropertyValue("--accent").trim()||"#ff8a3d";
  const isDry=S.c==="doh";
  const zoneMap=["Main Pier","Main Pier",isDry?"Lounge Deck":"Bar Deck",isDry?"Lounge Deck":"Bar Deck","Paddock","East Stage","Main Pier","Paddock","Paddock","East Stage"];
  const claimSet=new Set(typeof claimsK==="function"?claimsK():[]);
  const people=here.map((k,idx)=>{
    const q=P[k]||{}, p=S.pp&&S.pp[k];
    const hasChat=typeof chatsFor==="function"&&chatsFor(k).length>0;
    const rom=typeof wRomSafe==="function"?wRomSafe(k):false;
    const canDate=typeof wRelDateOk==="function"&&wRelDateOk(k);
    const heart=rom&&p&&(p.st>=2||(p.sp||0)>=25);
    const racer=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k);
    const isClaim=rom&&(claimSet.has(k)||(p&&p.st>=3));
    const isRival=!!(racer||q.ri!=null||(p&&p.grudge));
    const canChat=!!(HOOK&&HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0));
    const canFollow=typeof standK==="function"?standK(k)>=0:true;
    const mark=racer?"⚡":canDate?"♥":hasChat?"!":heart?"♥":q.ri!=null?"⚡":"";
    const greet=typeof wVoiceLine==="function"?wVoiceLine(k,"greet"):"";
    const flirt=rom&&typeof wVoiceLine==="function"?wVoiceLine(k,"flirt"):"";
    const gender=(typeof castOfK==="function"&&castOfK(k))||(q.g==="she"?"w":q.g==="he"?"m":"");
    return {
      id:k,
      name:q.n||k,
      role:q.role||"",
      g:q.g||"",
      gender,
      mark,
      rom,
      canDate,
      hasBeat:hasChat,
      racer,
      isClaim,
      isRival,
      canChat,
      canFollow,
      greet,
      flirt,
      banter:walk3BanterLinesFor(k,q),
      zoneLabel:zoneMap[idx%zoneMap.length],
      color:q.col||(racer?"#ff5a36":canDate||heart?"#ff6fa3":q.ri!=null?"#35d6e8":accent)
    };
  });
  const light=typeof slotName==="function"?slotName(S.sl).toLowerCase():(typeof lightOf==="function"?lightOf({}):"afternoon");
  const gNow=typeof leg==="function"?leg():null;
  const raceDay=!!(gNow&&gNow.kind==="race"&&typeof wdNow==="function"&&wdNow()>=5);
  const me=typeof racerSpec==="function"?racerSpec(S.me):null;
  const plName=L[S.at]?L[S.at].n:placeName(S.at);
  const board=walk3BoardData();
  const rivalSki=walk3RivalSki();
  const travel=walk3TravelList();
  const activePlanIds=(typeof aiPlans==="function"?aiPlans():[]).filter(pl=>here.includes(pl.k)).map(pl=>pl.k);
  HUB_PEOPLE=people;
  HUB_ZONE="Main Marina Pier";
  HUB_COMP=keepComp&&here.includes(keepComp)?keepComp:null;
  HUB_DLG=null;
  HUB_DIR=false;
  HUB_INV=null;
  HUB_COOP=null;

  const ok=HS.hub(true,{
    town:S.c||"mia",
    place:S.at||"",
    placeName:plName,
    placeKind:(L&&L[S.at]&&L[S.at].kind)||"",
    light,
    raceDay,
    accent,
    me,
    people,
    planIds:activePlanIds,
    board,
    rivalSki,
    travel,
    onNear:t=>walk3SyncNear(t),
    onZone:(zId,zName)=>{HUB_ZONE=zName||"Main Marina Pier"; walk3UpdateHeader();},
    onRadarTap:()=>walk3DirToggle(),
    onFocusEnd:()=>walk3DlgClose(),
    onInvite:(id,act,line)=>walk3OnInvite(id,act,line),
    onDrama:(id,compId)=>{
      if(P&&P[id]&&P[compId]){
        const p=pp(id);
        p.mood="cold";
        log(`${P[id].n} clocked you walking the dock with ${P[compId].n}.`);
      }
    },
    onActivityReady:(id,act)=>walk3ActivityReady(id,act),
    onTalk:id=>{walk3Close(true); did1(()=>talkTo(id));},
    onQuick:(id,act)=>walk3Quick(id,act),
    onSki:kind=>{walk3Close(true); did1(()=>{if(typeof wSkiMenu==="function") wSkiMenu(kind); else if(typeof createOpen==="function") createOpen(()=>{render();});});},
    onSpot:(kind,id)=>walk3Spot(kind,id),
    onExit:()=>walk3Close()
  });
  if(!ok){
    log("3D view needs WebGL on this device.");
    render();
    return;
  }
  HUB_ON=true; HUB_NEAR=null; HUB_STK=null;
  if(HUB_COMP&&HS&&HS.hubFollow) HS.hubFollow(HUB_COMP);
  const hv=$("hubv");
  if(hv){
    hv.hidden=false;
    walk3UpdateHeader();
    walk3DirToggle(false);
    walk3DlgClose();
    walk3SyncNear(null);
  }
  const hint=$("hub-hint");
  const isTouch=typeof window!=="undefined"&&window.matchMedia&&window.matchMedia("(pointer: coarse)").matches;
  if(hint) hint.textContent=isTouch?"Tap deck to walk · Drag water to look":"Tap deck to walk · Drag to look · Scroll to zoom · WASD / Stick";
  host.classList.add("hub");
}

function walk3Close(skipRender){
  if(typeof sayVoiceStop==="function") sayVoiceStop();
  if(!HUB_ON) return;
  HUB_ON=false; HUB_NEAR=null; HUB_STK=null; HUB_COMP=null; HUB_DLG=null; HUB_DIR=false; HUB_INV=null; HUB_COOP=null;
  try{if(HS&&HS.hubStopActivity) HS.hubStopActivity();}catch(e){}
  try{if(HS&&HS.hub) HS.hub(false);}catch(e){}
  const hv=$("hubv"); if(hv) hv.hidden=true;
  const dir=$("hub-dir"); if(dir) dir.hidden=true;
  const dlg=$("hub-dlg"); if(dlg) dlg.hidden=true;
  const ft=$("hub-foot"); if(ft) ft.hidden=false;
  const pill=$("hub-plan"); if(pill) pill.hidden=true;
  host.classList.remove("hub");
  const knob=$("hub-knob"); if(knob) knob.style.transform="";
  if(!skipRender) render();
}

// Toggle Marina Fast-Walk Directory (shows everyone here + all 4-zone hotspots; tapping auto-walks right to them!)
function walk3DirToggle(force){
  const dir=$("hub-dir"); if(!dir) return;
  HUB_DIR=force!=null?!!force:!HUB_DIR;
  if(!HUB_DIR){dir.hidden=true; walk3SyncPlans(); return;}
  const pill=$("hub-plan"); if(pill) pill.hidden=true;
  const planSet=new Set((typeof aiPlans==="function"?aiPlans():[]).map(x=>x.k));
  const pplHtml=HUB_PEOPLE.length
    ? HUB_PEOPLE.map(p=>{
        const tag=planSet.has(p.id)?"★ Plan ready":p.racer?"⚡ Grudge":p.canDate?"♥ Date ready":HUB_COMP===p.id?"With you":p.zoneLabel;
        const mk=planSet.has(p.id)?"★ ":p.mark?`${p.mark} `:"";
        return `<button type="button" class="hub-dir-b" data-hwalk="talk:${esc(p.id)}"><span>${esc(mk+p.name)}</span><small>${esc(tag)}</small></button>`;
      }).join("")
    : `<p class="fine">Quiet right now — check the Town Travel Gate to walk somewhere busier.</p>`;
  const barLabel=S&&S.c==="doh"?"Waterfront Lounge":"Waterfront Bar";
  const spots=[
    ["ski","ski","Your ski","Main Pier"],
    ["bench","bench","Wrench Bench","Main Pier"],
    ["launch","launch","Launch Slip","South Pier"],
    ["bar","bar",barLabel,"West Deck"],
    ["board","board","Standings Board","Paddock"],
    ["rival_ski","rival_ski","Rival Factory Ski","Paddock"],
    ["mic","mic","Dockside Live Mic","East Stage"],
    ["lookout","lookout","Waterfront Overlook","East Jetty"],
    ["travel","travel","Town Travel Gate","Paddock"]
  ];
  const spHtml=spots.map(([k,id,n,z])=>`<button type="button" class="hub-dir-b" data-hwalk="${k}:${id}"><span>${esc(n)}</span><small>${esc(z)}</small></button>`).join("");
  dir.innerHTML=`<div class="hub-dir-h"><b>Walk To · Fast Nav</b><button type="button" class="hub-dir-x" id="hub-dir-x">Close</button></div>`
    +`<div class="hub-dir-sec">People Here (${HUB_PEOPLE.length})</div>${pplHtml}`
    +`<div class="hub-dir-sec">4-Zone Hotspots</div>${spHtml}`;
  dir.hidden=false;
}

// Toggle "Walk With Me" 3D companion
function walk3Follow(id){
  if(!HUB_ON||!S) return;
  if(!id||HUB_COMP===id){
    const prev=HUB_COMP;
    HUB_COMP=null;
    if(HS&&HS.hubFollow) HS.hubFollow(null);
    if(prev&&HS&&HS.hubEmote) HS.hubEmote(prev,"wave",`"Catch you around the pier."`,"");
  }else if(P&&P[id]){
    if(hubLocked(id)){hubTurnAway(id); return;}
    HUB_COMP=id;
    meet(id); pp(id).cx=S.dn;
    if(HS&&HS.hubFollow) HS.hubFollow(id);
    if(HS&&HS.hubEmote) HS.hubEmote(id,"follow",`"Lead the way — I'm right behind you."`,"Walking together");
  }
  walk3UpdateHeader();
  if(HUB_NEAR&&HUB_NEAR.kind==="talk"){
    HUB_NEAR.following=HUB_NEAR.id===HUB_COMP;
    walk3SyncNear(HUB_NEAR);
  }
}

// Close in-world 3D conversation/activity panel and release cinematic focus or co-op camera
function walk3DlgClose(){
  if(typeof sayVoiceStop==="function") sayVoiceStop();
  HUB_DLG=null;
  if(HUB_COOP){
    HUB_COOP=null;
    if(HS&&typeof HS.hubStopActivity==="function") HS.hubStopActivity();
  }
  const dlg=$("hub-dlg"), ft=$("hub-foot");
  if(dlg){dlg.hidden=true; dlg.innerHTML="";}
  if(ft) ft.hidden=false;
  if(HS&&HS.hubFocus) HS.hubFocus(null);
  walk3SyncPhone();
  walk3SyncPlans();
}

// ---------- In-World 3D Co-Op Activities (actually DO stuff with characters right in 3D!) ----------
function walk3DoActivity(id,act){
  if(!HUB_ON||!S||!P||!P[id]) return false;
  if(hubLocked(id)){hubTurnAway(id); return false;}
  let safeAct=HUB_ACT_META[act]?act:"lookout";
  if(safeAct==="bar"&&((typeof youngK==="function"&&youngK(id))||(typeof wDrinkOk==="function"&&!wDrinkOk(id))||(typeof shieldK==="function"&&shieldK(id,"nightlife")))){
    safeAct="lookout";
  }
  meet(id); pp(id).cx=S.dn;
  HUB_INV=null;
  const q=P[id], meta=HUB_ACT_META[safeAct];
  HUB_COOP={id,act:safeAct,arrived:false,done:false};
  HUB_DLG={
    id,
    mode:"coop",
    act:safeAct,
    line:`${meta.walk}${q.n}...`,
    imp:[],
    cta:null,
    busy:false,
    done:false
  };
  if(HS&&typeof HS.hubActivity==="function") HS.hubActivity(id,safeAct);
  walk3SyncPlans();
  walk3DlgRender();
  return true;
}

function walk3ActivityReady(id,act){
  if(!HUB_ON||!HUB_DLG||HUB_DLG.mode!=="coop"||HUB_DLG.id!==id) return;
  if(HUB_COOP) HUB_COOP.arrived=true;
  const q=P[id];
  const arriveLines={
    bar:`You and ${q.n} claim two stools under the west deck lanterns. Music rolls off the water.`,
    wrench:`You and ${q.n} pop the hood by the red tool chest — wrenches clinking, salt crust coming right off.`,
    mic:`The dockside PA hums to life on the east jetty. ${q.n} nods to the beat and waves you up.`,
    lookout:`Salt breeze off the bay, marker buoys swaying in the swell. ${q.n} leans on the rail right beside you.`,
    launch:`Open water right off the south slip. ${q.n} eyes the outer buoy and grins.`
  };
  if(!HUB_DLG.done) HUB_DLG.line=arriveLines[act]||arriveLines.lookout;
  walk3DlgRender();
}

function walk3ActivityChoice(choice){
  if(!HUB_ON||!HUB_DLG||HUB_DLG.mode!=="coop"||!S||!P||!P[HUB_DLG.id]) return;
  const id=HUB_DLG.id, act=HUB_DLG.act||"lookout", q=P[id], p=pp(id);
  const romSafe=typeof wRomSafe==="function"&&wRomSafe(id);

  // Special launch-out options that transition cleanly to real racing or Date scenes
  if(choice==="launch_race"){
    const keepC=HUB_COMP||id;
    walk3Close(true);
    did1(()=>{
      if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id)&&typeof runGrudgeRace==="function"){
        runGrudgeRace(id); return;
      }
      if(HOOK&&HOOK.ride){
        const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:undefined;
        HOOK.ride({mode:"practice",laps:1,site:curSite},()=>{
          if(typeof xp==="function") xp("ride",8);
          if(typeof fxDo==="function") fxDo(id,{b:3,t:2,mem:"Ran a quick dockside sprint off the slip"});
          log(`You and ${q.n} ripped a fast warm-up sprint off the slip.`);
          if(!S.over&&walk3Ok(S.at)) walk3Open(keepC); else render();
        });
      }else{
        if(typeof xp==="function") xp("ride",8);
        if(typeof fxDo==="function") fxDo(id,{b:3,t:2,mem:"Ran a quick dockside sprint off the slip"});
        log(`You and ${q.n} ripped a fast warm-up sprint off the slip.`);
        if(!S.over&&walk3Ok(S.at)) walk3Open(keepC); else render();
      }
    });
    return;
  }
  if(choice==="lookout_date"&&romSafe&&(typeof wRelDateOk!=="function"||wRelDateOk(id))){
    walk3Close(true);
    did1(()=>{
      if(typeof runRelDate==="function") runRelDate(id);
      else talkTo(id);
    });
    return;
  }

  const ws=typeof wState==="function"?wState():null;
  const cMap=ws?(ws.hubCoop||(ws.hubCoop={})):null;
  const cKey=`${id}:${act}`;
  const fresh=!cMap||cMap[cKey]!==S.dn;

  let reply="", badges=[], emote="wave", mem="";
  if(hubLocked(id)){
    HUB_DLG.line=hubColdLine(id); HUB_DLG.imp=["Not speaking to you"]; HUB_DLG.done=true;
    if(HUB_COOP) HUB_COOP.done=true;
    hubTurnAway(id); walk3DlgRender();
    return;
  }
  p.cx=S.dn;
  // Leaning in is a flirt, and every other round is banter: either can be shut down, and then nothing of the round
  // lands and it is not used up for the day.
  const flirtRes=act==="bar"&&choice==="flirt"&&romSafe?hubFlirtAsk(id):hubAsk(id,fresh);
  if(flirtRes===false) return;
  if(flirtRes){hubRefused(id,flirtRes); return;}
  if(fresh&&cMap) cMap[cKey]=S.dn;

  if(act==="bar"){
    if(choice==="flirt"&&romSafe){
      emote="flirt";
      reply=typeof wVoiceLine==="function"?wVoiceLine(id,"flirt"):`"Keep pouring like that and we're not leaving this deck early."`;
      if(fresh&&flirtRes===null){
        if(typeof wHeartSpend==="function") wHeartSpend();
        if(typeof fxDo==="function") fxDo(id,{b:2,sp:3,mem:"Shared a close drink under the west deck lanterns"});
        else p.b=Math.min(100,(p.b||0)+2);
        badges=["♥ Spark","+2 Bond"];
      }
    }else if(choice==="talk"){
      reply=typeof wVoiceLine==="function"?wVoiceLine(id,"warm"):`"Half the paddock thinks they're quiet — everybody talks after one drink."`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:1,t:2,mem:"Traded paddock stories over drinks on the bar deck"});
        else{p.b=Math.min(100,(p.b||0)+1); p.t=Math.min(100,(p.t||0)+2);}
        if(typeof xp==="function") xp("charm",3);
        badges=["+2 Trust","+1 Bond","+Charm"];
      }
    }else{
      reply=typeof wVoiceLine==="function"?wVoiceLine(id,"greet"):`"To fast water and clean starts. Glad you walked over."`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:2,mem:"Clinked glasses at the waterfront bar"});
        else p.b=Math.min(100,(p.b||0)+2);
        if(typeof FX!=="undefined"&&FX.en) FX.en(4); else S.en=Math.min(100,(S.en||0)+4);
        badges=["+2 Bond","+4 Energy"];
      }
    }
  }else if(act==="wrench"){
    if(choice==="setup"){
      reply=`${q.n} checks your sponson angle and taps the intake grate: "Drop two ticks on the rear trim — it'll hook hard out of buoy two."`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:2,t:3,mem:"Dialed in rough-water ski setup together at the bench"});
        else{p.b=Math.min(100,(p.b||0)+2); p.t=Math.min(100,(p.t||0)+3);}
        if(typeof xp==="function") xp("ride",4);
        S.wear=Math.max(0,(S.wear||0)-6);
        badges=["+3 Trust","+4 Ride XP","-6% Wear"];
      }
    }else{
      reply=`Sparks off the wrench bench — you and ${q.n} flush the salt line, tighten the mounts, and wipe the hull clean.`;
      if(fresh){
        S.wear=Math.max(0,(S.wear||0)-12);
        if(typeof fxDo==="function") fxDo(id,{b:2,t:1,mem:"Wrenched on the ski together at the paddock bench"});
        else{p.b=Math.min(100,(p.b||0)+2); p.t=Math.min(100,(p.t||0)+1);}
        if(typeof xp==="function") xp("wrench",6);
        badges=["-12% Hull Wear","+6 Wrench XP","+2 Bond"];
      }
    }
  }else if(act==="mic"){
    if(choice==="vibe"){
      reply=`${q.n} drops a heavy dockside loop on the speakers — heads nodding all the way down the pier.`;
      if(fresh){
        if(typeof fxDo==="function") fxDo(id,{b:3,mem:"Vibed to a live set on the east sound stage"});
        else p.b=Math.min(100,(p.b||0)+3);
        if(typeof FX!=="undefined"&&FX.en) FX.en(4); else S.en=Math.min(100,(S.en||0)+4);
        badges=["+3 Bond","+4 Energy"];
      }
    }else{
      reply=`You grab the mic and trade 8 bars with ${q.n} over the bass — phones come up across the marina slips!`;
      if(fresh){
        if(typeof xp==="function") xp("flow",7);
        if(typeof FX!=="undefined"&&FX.fol) FX.fol(350);
        if(typeof fxDo==="function") fxDo(id,{b:2,mem:"Dropped a live dockside freestyle together on stage"});
        else p.b=Math.min(100,(p.b||0)+2);
        badges=["+7 Flow XP","+350 Followers","+2 Bond"];
      }
    }
  }else{
    // lookout
    reply=`Quiet five minutes watching the swell roll past the outer markers with ${q.n}. Shoulders drop, noise fades out.`;
    if(fresh){
      if(typeof FX!=="undefined"&&FX.en) FX.en(8); else S.en=Math.min(100,(S.en||0)+8);
      if(typeof fxDo==="function") fxDo(id,{b:3,t:1,mem:"Watched the water together from the overlook rail"});
      else{p.b=Math.min(100,(p.b||0)+3); p.t=Math.min(100,(p.t||0)+1);}
      badges=["+8 Energy","+3 Bond"];
    }
  }
  if(!fresh) badges=["Good company"];
  mem=badges.join(" · ");
  HUB_DLG.line=reply;
  HUB_DLG.imp=badges;
  HUB_DLG.done=true;
  if(HUB_COOP) HUB_COOP.done=true;
  if(HS&&HS.hubEmote) HS.hubEmote(id,emote,reply,mem);
  log(`${q.n}: ${HUB_ACT_META[act]?HUB_ACT_META[act].title:"Dockside"} together (${mem}).`);
  walk3DlgRender();
}

// Build contextual "Do Together in 3D" buttons for an NPC
function walk3CoopButtonsHtml(id){
  const canDrink=!(typeof youngK==="function"&&youngK(id))&&(typeof wDrinkOk!=="function"||wDrinkOk(id))&&!(typeof shieldK==="function"&&shieldK(id,"nightlife"));
  const canDate=typeof wRelDateOk==="function"&&wRelDateOk(id);
  const canGrudge=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id);
  const acts=[];
  if(canDrink) acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:bar">Grab a Drink</button>`);
  acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:wrench">Wrench on Ski</button>`);
  acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:mic">Jam at Stage</button>`);
  acts.push(`<button type="button" class="hub-dlg-b act" data-hdlg="coop:lookout">Watch the Bay</button>`);
  if(canDate) acts.push(`<button type="button" class="hub-dlg-b rom" data-hdlg="date">♥ Go on Date</button>`);
  if(canGrudge) acts.push(`<button type="button" class="hub-dlg-b hot" data-hdlg="grudge">⚡ Grudge Race</button>`);
  return `<div class="hub-dlg-sec">Do Together in 3D</div><div class="hub-dlg-act">${acts.join("")}</div>`;
}

function hubShortRole(role){
  let s=String(role||"").replace(/\s+/g," ").trim();
  if(!s) return "";
  // Strip internal writer/prompt phrasing so raw meta notes never leak to the player
  s=s.replace(/\bat an? invented\b.*$/i,"").replace(/\bwho\b.*$/i,"").replace(/\bwhose\b.*$/i,"").replace(/[.;].*$/,"").replace(/,.*$/,"").trim();
  s=s.replace(/^(an?|the)\s+/i,"").trim();
  if(!s) return "";
  s=s[0].toUpperCase()+s.slice(1);
  return s.length>38?s.slice(0,37).trimEnd()+"…":s;
}

// Render sleek in-world 3D conversation & co-op activity panel (Banter, Co-Op, or Gemini Live 3D Chat)
function walk3DlgRender(){
  const dlg=$("hub-dlg"), ft=$("hub-foot");
  if(!dlg||!HUB_DLG||!P||!P[HUB_DLG.id]){walk3DlgClose(); return;}
  const id=HUB_DLG.id, q=P[id], p=pp(id);
  const romSafe=typeof wRomSafe==="function"&&wRomSafe(id);
  const canLive=!!(HOOK&&HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(id)>0));
  const activePlan=(typeof aiPlans==="function"?aiPlans():[]).find(x=>x.k===id)||null;
  const spTell=romSafe&&typeof sparkTell==="function"?sparkTell(id):"";
  const stats=`Bond ${Math.round(p.b||0)} · Trust ${Math.round(p.t||0)}${spTell?` · ${spTell}`:""}`;
  const shortRole=hubShortRole(q.role);
  const subTitle=HUB_DLG.mode==="coop"&&HUB_ACT_META[HUB_DLG.act]?HUB_ACT_META[HUB_DLG.act].title:shortRole;
  const vOk=typeof sayVoiceOk==="function"&&sayVoiceOk();
  const vOn=vOk&&typeof sayVoiceOn==="function"&&sayVoiceOn();
  const spkBtn=vOk?`<button type="button" class="say-spk${vOn?" on":""}" data-hdlg="voice" aria-label="${vOn?"Mute character voice":"Speak character replies aloud"}" title="${vOn?"Voice on":"Voice off"}">${vOn?"🔊":"🔇"}</button>`:"";
  const faceHtml=typeof faceStub==="function"?faceStub(id,p.mood||"flat",44):"";
  let body=`<div class="hub-dlg-h"><div class="hub-dlg-hrow"><div class="hub-dlg-who">${faceHtml}<div class="hub-dlg-meta"><div class="hub-dlg-top"><b>${esc(q.n||id)}</b>${subTitle?`<em>${esc(subTitle)}</em>`:""}</div><span>${esc(stats)}</span></div></div>${spkBtn}</div></div>`;
  body+=`<p class="hub-dlg-line">${esc(HUB_DLG.line||"")}</p>`;
  if(Array.isArray(HUB_DLG.imp)&&HUB_DLG.imp.length){
    body+=`<div class="hub-dlg-imp">${HUB_DLG.imp.map(x=>`<span>${esc(x)}</span>`).join("")}</div>`;
  }

  if(HUB_DLG.mode==="coop"){
    const act=HUB_DLG.act||"lookout";
    const btns=[];
    if(!HUB_DLG.done){
      if(act==="bar"){
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="toast">Toast to the week (+2 Bond · +4 Energy)</button>`);
        btns.push(`<button type="button" class="hub-dlg-b" data-hcoop="talk">Swap paddock stories (+2 Trust · +Charm)</button>`);
        if(romSafe) btns.push(`<button type="button" class="hub-dlg-b rom" data-hcoop="flirt">♥ Lean in close (+Spark · +2 Bond)</button>`);
      }else if(act==="wrench"){
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="tune">Wrench on ski together (-12% Wear · +6 Wrench XP)</button>`);
        btns.push(`<button type="button" class="hub-dlg-b" data-hcoop="setup">Dial rough-water setup (+3 Trust · +4 Ride XP)</button>`);
      }else if(act==="mic"){
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="drop">Trade 8 bars live (+7 Flow XP · +350 Followers)</button>`);
        btns.push(`<button type="button" class="hub-dlg-b" data-hcoop="vibe">Catch the beat & vibe (+3 Bond · +4 Energy)</button>`);
      }else if(act==="launch"){
        const isRacer=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id);
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="launch_race">${isRacer?"⚡ Drop in for Grudge Race now":"⚡ Drop in for 3D Practice Sprint"}</button>`);
      }else{
        btns.push(`<button type="button" class="hub-dlg-b go" data-hcoop="rest">Watch the bay together (+8 Energy · +3 Bond)</button>`);
        if(romSafe&&typeof wRelDateOk==="function"&&wRelDateOk(id)){
          btns.push(`<button type="button" class="hub-dlg-b rom" data-hcoop="lookout_date">♥ Slip away on a real Date</button>`);
        }
      }
    }
    if(canLive) btns.push(`<button type="button" class="hub-dlg-b hot" data-hdlg="live3d">Live Chat here</button>`);
    btns.push(`<button type="button" class="hub-dlg-b" data-hdlg="close">Back to walking</button>`);
    body+=`<div class="hub-dlg-ch">${btns.join("")}</div>`;
  }else if(HUB_DLG.mode==="live3d"){
    if(HUB_DLG.busy){
      body+=`<div class="hub-dlg-ch"><button type="button" class="hub-dlg-b" disabled>${esc(q.n)} is thinking...</button><button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button></div>`;
    }else if(canLive){
      if(HUB_DLG.cta){
        const cls=HUB_DLG.cta.heart?"hub-dlg-b rom":"hub-dlg-b go";
        body+=`<div class="hub-dlg-ch" style="margin-bottom:8px"><button type="button" class="${cls}" data-hdlg="cta">${esc(HUB_DLG.cta.label)}</button></div>`;
      }
      const micBtn=typeof sayMicOk==="function"&&sayMicOk()?`<button type="button" class="say-mic" data-hdlg="mic" aria-label="Speak line with microphone" title="Speak with mic">🎙</button>`:"";
      body+=`<form class="hub-dlg-form" id="hub-say-f"><input id="hub-say" class="hub-dlg-in" type="text" maxlength="200" placeholder="Ask ${esc(q.n)} out, to wrench, race, or hang..." autocomplete="off">${micBtn}<button type="submit" class="hub-dlg-b go">Send</button></form>`;
      const chips=typeof sayPrompts==="function"?sayPrompts(id,true):[];
      if(chips.length){
        body+=`<div class="say-chips" aria-label="Quick lines">${chips.map(c=>`<button type="button" class="say-chip${c.cls?" "+c.cls:""}" data-hubchip="${esc(c.t)}">${esc(c.t)}</button>`).join("")}</div>`;
      }
      body+=`<div class="hub-dlg-ch">`
        +`<button type="button" class="hub-dlg-b" data-hdlg="banter">Quick Banter & Activities</button>`
        +`<button type="button" class="hub-dlg-b" data-hdlg="follow">${HUB_COMP===id?"Part ways":"Walk With Me"}</button>`
        +`<button type="button" class="hub-dlg-b" data-hdlg="full">Full Menu</button>`
        +`<button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button>`
        +`</div>`;
    }else{
      body+=`<div class="hub-dlg-ch"><button type="button" class="hub-dlg-b" data-hdlg="banter">Quick Banter</button><button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button></div>`;
    }
  }else{
    // Quick Banter + Do Together in 3D mode (default when tapping an NPC or pressing E!)
    const btns=[];
    if(activePlan){
      const icon=activePlan.kind==="date"||activePlan.kind==="commit"?"♥":activePlan.kind==="race"?"⚡":"★";
      btns.push(`<button type="button" class="hub-dlg-b ${activePlan.kind==="date"||activePlan.kind==="commit"?"rom":"go"}" data-hdlg="runplan">${esc(`${icon} Follow through: ${activePlan.label}`)}</button>`);
    }
    if(!HUB_DLG.done){
      btns.push(`<button type="button" class="hub-dlg-b go" data-hdlg="rep:warm">Keep it real & warm</button>`);
      btns.push(`<button type="button" class="hub-dlg-b" data-hdlg="rep:bold">Trade dockside banter</button>`);
      if(romSafe) btns.push(`<button type="button" class="hub-dlg-b rom" data-hdlg="rep:flirt">♥ Turn up the heat</button>`);
    }
    body+=`<div class="hub-dlg-ch">${btns.join("")}</div>`;
    // Someone who is not speaking to you offers nothing to do together and does not walk with you.
    const shut=hubLocked(id);
    if(!shut) body+=walk3CoopButtonsHtml(id);
    const foot=[];
    if(canLive) foot.push(`<button type="button" class="hub-dlg-b hot" data-hdlg="live3d">Live Chat here</button>`);
    if(!shut) foot.push(`<button type="button" class="hub-dlg-b" data-hdlg="follow">${HUB_COMP===id?"Part ways":"Walk With Me"}</button>`);
    foot.push(`<button type="button" class="hub-dlg-b" data-hdlg="full">Full Story Menu</button>`);
    foot.push(`<button type="button" class="hub-dlg-b" data-hdlg="close">Step back</button>`);
    body+=`<div class="hub-dlg-ch">${foot.join("")}</div>`;
  }
  dlg.innerHTML=body;
  dlg.hidden=false;
  if(ft) ft.hidden=true;
  walk3DirToggle(false);
  if(HUB_DLG.mode==="live3d"&&!HUB_DLG.busy){
    const inp=$("hub-say");
    if(inp) try{inp.focus();}catch(e){}
  }
}

function walk3BanterOpen(id,mode){
  if(!HUB_ON||!S||!P||!P[id]) return;
  if(HUB_COOP){
    HUB_COOP=null;
    if(HS&&typeof HS.hubStopActivity==="function") HS.hubStopActivity();
  }
  if(hubLocked(id)){
    // One cold line and the way to their menu, where the ways back are. It is no contact.
    HUB_DLG={id,mode:"banter",line:hubColdLine(id),imp:["Not speaking to you"],cta:null,busy:false,done:true,locked:true};
    if(HS&&HS.hubFocus) HS.hubFocus(id);
    hubTurnAway(id);
    walk3DlgRender();
    return;
  }
  meet(id); pp(id).cx=S.dn;
  const openLine=typeof wVoiceLine==="function"?wVoiceLine(id,"greet"):`"Good timing — catch me up."`;
  const useLive=mode==="live3d"&&!!(HOOK&&HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(id)>0));
  HUB_DLG={id,mode:useLive?"live3d":"banter",line:openLine,imp:[],cta:null,busy:false,done:false};
  if(HS&&HS.hubFocus) HS.hubFocus(id);
  if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",openLine,"");
  walk3DlgRender();
}

function walk3BanterReply(tone){
  if(!HUB_DLG||!S||!P||!P[HUB_DLG.id]) return;
  const id=HUB_DLG.id, romSafe=typeof wRomSafe==="function"&&wRomSafe(id);
  const isFlirt=tone==="flirt"&&romSafe;
  if(hubLocked(id)){
    HUB_DLG.line=hubColdLine(id); HUB_DLG.imp=["Not speaking to you"]; HUB_DLG.done=true;
    hubTurnAway(id); walk3DlgRender();
    return;
  }
  const ws=typeof wState==="function"?wState():null;
  const bMap=ws?(ws.hubBanter||(ws.hubBanter={})):null;
  const fresh=!bMap||bMap[id]!==S.dn;
  // Turning up the heat is a flirt, and any other reply is banter: either can be shut down, and then nothing lands.
  const flirtRes=isFlirt?hubFlirtAsk(id):hubAsk(id,fresh);
  if(flirtRes===false) return;
  if(flirtRes){hubRefused(id,flirtRes); return;}
  const voiceKind=isFlirt?"flirt":tone==="bold"?"rival":"warm";
  const reply=typeof wVoiceLine==="function"
    ? wVoiceLine(id,voiceKind)
    : (isFlirt?`"Careful talking like that on the open dock."`:`"Always good energy when you roll through."`);
  let badge="";
  if(fresh&&flirtRes===null){
    if(bMap) bMap[id]=S.dn;
    const p=pp(id);
    p.cx=S.dn;
    const mNote=`Shared a dockside moment in ${townName(S.c)}`;
    const fx={b:2};
    if(Array.isArray(p.mem)&&!p.mem.includes(mNote)) fx.mem=mNote;
    if(tone==="warm"){fx.t=2; badge="+2 Bond · +2 Trust";}
    else if(isFlirt){
      if(typeof wHeartSpend==="function") wHeartSpend();
      fx.sp=3; badge="♥ Spark · +2 Bond";
    }else{if(typeof xp==="function") xp("charm",2); badge="+2 Bond · +Charm";}
    if(typeof fxDo==="function") fxDo(id,fx);
    else{p.b=Math.min(100,(p.b||0)+2); if(fx.t) p.t=Math.min(100,(p.t||0)+fx.t);}
  }
  HUB_DLG.line=reply;
  HUB_DLG.imp=badge?[badge]:[];
  HUB_DLG.done=true;
  if(HS&&HS.hubEmote) HS.hubEmote(id,isFlirt?"flirt":"wave",reply,badge);
  walk3DlgRender();
}

// Send a live message to /api/tour-talk directly inside the 3D scene — and apply real game consequences!
function walk3Live3dSend(rawText){
  if(!HUB_DLG||HUB_DLG.busy||!S||!P||!P[HUB_DLG.id]) return;
  const id=HUB_DLG.id;
  const text=String(rawText||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,200);
  if(!text) return;
  if(typeof sayOn!=="function"||!sayOn()||typeof sayLeft!=="function"||sayLeft(id)<=0||typeof sayBody!=="function"){
    walk3BanterReply("warm");
    return;
  }
  const v=typeof visit==="function"?visit(id):null;
  const my=++SAY.seq, ctl=typeof AbortController==="function"?new AbortController():null, to=setTimeout(()=>ctl&&ctl.abort(),SAY.wait);
  let st=0;
  HUB_DLG.busy=true;
  HUB_DLG.cta=null;
  HUB_DLG.imp=[];
  HUB_DLG.line=`You: "${text}"`;
  walk3DlgRender();
  fetch(SAY.url,{method:"POST",headers:{"content-type":"application/json"},signal:ctl?ctl.signal:undefined,body:JSON.stringify(sayBody(id,text,false))})
    .then(r=>{st=r.status; if(!r.ok) throw st; return r.json();})
    .then(o=>{
      clearTimeout(to);
      if(my!==SAY.seq||!HUB_ON||!HUB_DLG||HUB_DLG.id!==id) return;
      const say=String(o&&o.say||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,320);
      if(!say) throw 0;
      if(o.crisis){
        walk3Close(true);
        modal("A moment out of the game",`<p>${esc(say)}</p>`,[["Back to the game",()=>walk3Open()]]);
        return;
      }
      // The reply lands the way it does in the dialog (talk.js sayScore), through did1 like any tap: the same clamps,
      // the same day's cap on gains, the same checks on what it may do.
      let r=null;
      did1(()=>{
        r=sayScore(id,o,true);
        if(v){
          v.hist.push({r:"me",t:text},{r:"them",t:say});
          v.hist=v.hist.slice(-8);
        }
        // An action against you ends the conversation: the dock steps aside for its one panel, as it does for any scene.
        if(r.neg){walk3Close(true); sayNegScene(id,say,r.neg.cap);}
      });
      if(r.neg) return;
      // Should anything the reply set off open a scene, the dock steps aside for it too.
      if(HOOK.isOpen()){walk3Close(true); return;}
      const gb=r.gb, gt=r.gt, gsp=r.gsp, actRes=r.res;
      const parts=[];
      if(gb) parts.push((gb>0?"+":"")+gb+" Bond");
      if(gt) parts.push((gt>0?"+":"")+gt+" Trust");
      if(gsp) parts.push(gsp>0?"♥ Spark up":"Spark cooled");
      if(actRes&&Array.isArray(actRes.badges)) parts.push(...actRes.badges);
      HUB_DLG.busy=false;
      HUB_DLG.line=say;
      HUB_DLG.imp=parts;
      HUB_DLG.cta=actRes&&actRes.cta||null;
      if(typeof sayVoiceOn==="function"&&sayVoiceOn()&&typeof saySpeak==="function") saySpeak(id,say);
      if(HS&&HS.hubEmote) HS.hubEmote(id,gsp>0||(actRes&&actRes.cta&&actRes.cta.heart)?"flirt":"wave",say,parts.slice(0,3).join(" · "));
      walk3SyncPlans();
      walk3DlgRender();
    })
    .catch(()=>{
      clearTimeout(to);
      if(my!==SAY.seq) return;
      if(st===403||st===404||st===405||st===503) SAY.off=1;
      else if(st===429) SAY.until=SAY.now()+60000;
      if(!HUB_ON||!HUB_DLG||HUB_DLG.id!==id) return;
      HUB_DLG.busy=false;
      HUB_DLG.mode="banter";
      walk3BanterReply("warm");
    });
}

// Handle in-world 3D character quick actions
function walk3Quick(id,act){
  if(!S||!P||!P[id]) return;
  if(act==="banter"){walk3BanterOpen(id,"banter"); return;}
  if(act==="live3d"){walk3BanterOpen(id,"live3d"); return;}
  if(act==="follow"){walk3Follow(id); return;}
  if(act==="coop"){
    const best=typeof sayInfer3dAct==="function"?sayInfer3dAct(id,""):"lookout";
    walk3DoActivity(id,best);
    return;
  }
  if(act==="chat"){
    walk3Close(true);
    did1(()=>{
      // Someone who is not speaking to you gets no live lines: their own cold line and menu instead.
      if(hubLocked(id)){talkTo(id); return;}
      meet(id); pp(id).cx=S.dn;
      if(HOOK&&HOOK.talk) HOOK.talk(id);
      else talkTo(id);
    });
    return;
  }
  if(act==="grudge"){
    if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(id)&&typeof runGrudgeRace==="function"){
      walk3Close(true);
      did1(()=>runGrudgeRace(id));
    }
    return;
  }
  if(act==="pair"){
    const mateId=HUB_NEAR&&HUB_NEAR.pairWith&&HUB_NEAR.pairWith.id;
    walk3Close(true);
    did1(()=>{
      if(typeof runGroup==="function"){
        let pick=null;
        if(mateId&&P[mateId]&&typeof GROUPS!=="undefined"&&Array.isArray(GROUPS)){
          const g=GROUPS.find(x=>x.ok(id,mateId))||GROUPS[GROUPS.length-1];
          if(g) pick={a:id,b:mateId,pk:[id,mateId].sort().join("|"),g};
        }
        if(!pick&&typeof wPickGroup==="function") pick=wPickGroup(S.at);
        if(pick){runGroup(pick); return;}
      }
      talkTo(id);
    });
    return;
  }
  // In-world 3D Wave / Flirt emote
  const romSafe=typeof wRomSafe==="function"&&wRomSafe(id);
  const isFlirt=act==="flirt"&&romSafe;
  if(hubLocked(id)){hubTurnAway(id); return;}
  const ws=typeof wState==="function"?wState():null;
  const emMap=ws?(ws.hubEmote||(ws.hubEmote={})):null;
  // A flirt can be shut down, and so can a wave: then nothing lands.
  const flirtRes=isFlirt?hubFlirtAsk(id):hubAsk(id,!emMap||emMap[id]!==S.dn);
  if(flirtRes===false) return;
  if(flirtRes){if(HS&&HS.hubEmote) HS.hubEmote(id,"wave",flirtRes,"Shut down"); return;}
  const line=typeof wVoiceLine==="function"
    ? wVoiceLine(id,isFlirt?"flirt":"listen")
    : (isFlirt?`"You always walk up like you own the dock."`:`"Good to see you out here."`);
  let badge="";
  const fresh=(!emMap||emMap[id]!==S.dn)&&flirtRes===null;
  if(fresh){
    if(emMap) emMap[id]=S.dn;
    meet(id);
    const p=pp(id);
    p.cx=S.dn;
    const fx={b:1};
    if(isFlirt){
      if(typeof wHeartSpend==="function") wHeartSpend();
      fx.sp=2;
      badge="♥ Spark · +1 Bond";
    }else{
      badge="+1 Bond";
    }
    if(typeof fxDo==="function") fxDo(id,fx);
    else p.b=Math.min(100,(p.b||0)+1);
  }
  if(HS&&HS.hubEmote) HS.hubEmote(id,isFlirt?"flirt":"wave",line,badge);
}

// Handle interactive 3D world hotspots across all 4 zones (with Walking Companion bonuses!)
function walk3Spot(kind){
  if(!S) return;
  const comp=HUB_COMP&&P&&P[HUB_COMP]?HUB_COMP:null;
  if(kind==="bar"){
    walk3Close(true);
    did1(()=>{
      if(comp){
        const q=P[comp], ws=typeof wState==="function"?wState():null;
        const barUsed=ws&&ws.hubBarDay===S.dn;
        const canDrink=!(typeof youngK==="function"&&youngK(comp))&&(typeof wDrinkOk!=="function"||wDrinkOk(comp))&&!(typeof shieldK==="function"&&shieldK(comp,"nightlife"));
        const body=`<div class="dos"><p class="dos-role">You and ${esc(q.n)} pull up two stools at the waterfront lounge under the lanterns.</p></div>`;
        const ch=[];
        if(!barUsed&&canDrink){
          ch.push([`Grab a round with ${q.n} (+2 Bond · Free)`,()=>{
            // A round is banter to resistance (hubSoftNo): refused, nothing of it lands and the bar is not used up.
            if(hubSoftNo(comp)){walk3Open(comp); return;}
            if(ws) ws.hubBarDay=S.dn;
            pp(comp).cx=S.dn;
            const rom=typeof wRomSafe==="function"&&wRomSafe(comp);
            if(typeof fxDo==="function") fxDo(comp,Object.assign({b:2},rom?{sp:2}:{}));
            else pp(comp).b=Math.min(100,(pp(comp).b||0)+2);
            log(`Shared a dockside round with ${q.n} on the west deck.`);
            walk3Open(comp);
          }]);
        }
        ch.push(["Work the room (1 slot)",()=>{if(typeof runExplore==="function") runExplore(); else render();}]);
        ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
        modal(S.c==="doh"?"Waterfront Lounge":"Waterfront Bar",body,ch,0,{kind:"card",bg:S.at||"black"});
        return;
      }
      if(typeof runExplore==="function") runExplore();
      else render();
    });
    return;
  }
  if(kind==="mic"){
    walk3Close(true);
    did1(()=>{
      if(S.c==="mia"&&typeof runStudioTrack==="function"){
        runStudioTrack();
        return;
      }
      const fLvl=typeof lvl==="function"?lvl("flow"):0;
      const body=`<div class="dos"><p class="dos-role">A portable dockside PA stack is plugged in by the sound jetty. Grab the mic and drop a live set for the marina crowd.</p><p class="dos-hint">1 slot · +7 Flow XP · +Music Rep · +Followers${fLvl>=3?" · Flow 3+ crowd bonus active":""}</p></div>`;
      modal("Dockside Live Mic",body,[
        ["Drop a live freestyle (1 slot)",()=>{
          if(typeof xp==="function") xp("flow",7);
          const bonus=fLvl>=3?2:1;
          if(typeof FX!=="undefined"&&FX.mrep) FX.mrep(2*bonus);
          if(typeof FX!=="undefined"&&FX.fol) FX.fol(320*bonus);
          log(fLvl>=3?"You shut down the waterfront mic — phones up across the whole pier.":"You drop a tight 16 bars by the slips and turn heads across the dock.");
          afterScene(1);
        }],
        ["Back to 3D dock",()=>walk3Open(comp)]
      ],0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="board"){
    walk3Close(true);
    did1(()=>{
      const bd=walk3BoardData();
      const list=bd.rows.map(r=>`<div class="ski-m"><b>${esc(r)}</b></div>`).join("");
      const body=`<div class="dos"><p class="dos-role">${esc(bd.sub)}</p>${list}</div>`;
      modal("Tour Standings Board",body,[
        ["Open Tour tab",()=>{TAB="tour"; render();}],
        ["Back to 3D dock",()=>walk3Open(comp)]
      ],0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="rival_ski"){
    walk3Close(true);
    did1(()=>{
      const rv=walk3RivalSki();
      const q=(P&&P[rv.id])||{n:"Rival",role:"Pro Tour Rival"};
      const p=S.pp&&S.pp[rv.id];
      const relTxt=p?`Bond ${Math.round(p.b||0)} · Trust ${Math.round(p.t||0)}`:"Factory team rig parked under the paddock canopy.";
      const body=`<div class="dos"><div class="ski-m"><b>${esc(rv.name)}</b><span>${esc(hubShortRole(q.role)||"Tour Racer")}</span></div><p class="dos-role">${esc(relTxt)}</p><p class="dos-hint">Carbon intake grate, custom sponson cut, and fresh race gas in the tank.</p></div>`;
      const ch=[];
      if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(rv.id)&&typeof runGrudgeRace==="function"){
        ch.push([`Call out ${q.n} for After-Hours Grudge`,()=>runGrudgeRace(rv.id)]);
      }
      ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
      modal("Rival Factory Ski",body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="launch"){
    walk3Close(true);
    did1(()=>{
      const gk=typeof wGrudgeOpp==="function"?wGrudgeOpp(S.at):null;
      const body=`<div class="dos"><p class="dos-role">The south slip is open water. Drop your ski off the ramp for warm-up laps or line up a side-pot grudge run.</p><p class="dos-hint">Practice laps are free (0 slots) and sharpen Ride XP.</p></div>`;
      const ch=[
        ["Run Practice Laps (Free · +8 Ride XP)",()=>{
          if(HOOK&&HOOK.ride){
            const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:undefined;
            HOOK.ride({mode:"practice",laps:1,site:curSite},()=>{
              if(typeof xp==="function") xp("ride",8);
              log("Clean warm-up laps off the slip — throttle hand dialed in.");
              if(!S.over&&walk3Ok(S.at)) walk3Open(comp); else render();
            });
          }else{
            if(typeof xp==="function") xp("ride",8);
            log("Clean warm-up laps off the slip — throttle hand dialed in.");
            if(!S.over&&walk3Ok(S.at)) walk3Open(comp); else render();
          }
        }]
      ];
      if(gk&&typeof runGrudgeRace==="function"){
        ch.push([`After-Hours Grudge vs ${P[gk].n}`,()=>runGrudgeRace(gk)]);
      }
      ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
      modal("Launch Ramp & Slip",body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="lookout"){
    walk3Close(true);
    did1(()=>{
      const ws=typeof wState==="function"?wState():null;
      const rested=ws&&ws.lookDay===S.dn;
      const here=(HOOK&&HOOK.present?HOOK.present(S.at):[])||[];
      const flame=(comp&&typeof wRelDateOk==="function"&&wRelDateOk(comp))
        ? comp
        : here.find(k=>typeof wRelDateOk==="function"&&wRelDateOk(k));
      const intro=comp
        ? `Salt breeze off the bay, distant buoys rocking in the swell. ${esc(P[comp].n)} leans on the rail right beside you.`
        : "Salt breeze off the bay, distant buoys rocking in the swell. A quiet corner away from the paddock noise.";
      const body=`<div class="dos"><p class="dos-role">${intro}</p></div>`;
      const ch=[];
      if(!rested){
        const lab=comp
          ? `Watch the bay with ${P[comp].n} (+6 Energy · +2 Bond · Free)`
          : "Catch your breath (+6 Energy · Free)";
        ch.push([lab,()=>{
          if(ws) ws.lookDay=S.dn;
          if(typeof FX!=="undefined"&&FX.en) FX.en(6);
          else if(S) S.en=Math.min(100,(S.en||0)+6);
          if(comp){
            const p=pp(comp); p.b=Math.min(100,(p.b||0)+2); p.cx=S.dn;
            log(`Quiet five minutes at the overlook with ${P[comp].n}.`);
          }else{
            log("Five quiet minutes overlooking the water. Shoulders drop, head clears.");
          }
          walk3Open(comp);
        }]);
      }
      if(flame&&typeof runRelDate==="function"){
        ch.push([`Slip away with ${P[flame].n} ♥`,()=>runRelDate(flame)]);
      }
      ch.push(["Back to 3D dock",()=>walk3Open(comp)]);
      modal("Waterfront Overlook",body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  if(kind==="travel"){
    walk3Close(true);
    did1(()=>{
      const dests=walk3TravelList();
      if(!dests.length){walk3Open(comp); return;}
      const body=`<div class="dos"><p class="dos-role">Head straight across ${esc(townName(S.c))} to another walkable waterfront or paddock spot.</p></div>`;
      const ch=dests.map(d=>{
        const whoTxt=d.count?` · ${d.count} here (${d.names.join(", ")})`:" · Quiet";
        return [`${d.n}${whoTxt}`,()=>{
          if(typeof go==="function") go(d.id);
          walk3Open(comp);
        }];
      });
      ch.push(["Stay here (Back to 3D)",()=>walk3Open(comp)]);
      modal(`Walk Around ${townName(S.c)}`,body,ch,0,{kind:"card",bg:S.at||"black"});
    });
    return;
  }
  walk3Close();
}

function walk3SyncNear(t){
  HUB_NEAR=t||null;
  const act=$("hub-act"), hint=$("hub-hint"), qRow=$("hub-q");
  if(!act||!hint) return;
  if(!t){
    act.hidden=true;
    if(qRow){qRow.hidden=true; qRow.innerHTML="";}
    hint.hidden=false;
    return;
  }
  hint.hidden=true;
  act.hidden=false;
  const labels={
    talk:[`Interact with ${t.name}`,"Talk & Do Stuff · E"],
    bench:[t.name||"Wrench Bench","Tune & Repair"],
    ski:[t.name||"Your Ski","Ski Menu · Tune & Paint"],
    bar:[S&&S.c==="doh"?"Waterfront Lounge":"Waterfront Bar",HUB_COMP?(S&&S.c==="doh"?"Tea Lounge / Work Room":"Drinks Together / Work Room"):"Work the Room"],
    mic:["Dockside Live Mic",S&&S.c==="mia"?"Studio Session":"Live Freestyle"],
    board:["Tour Standings","Live Table & Schedule"],
    rival_ski:[t.name||"Rival Ski","Inspect & Call Out"],
    launch:["Launch Slip","Practice Laps / Grudge"],
    lookout:["Waterfront Overlook",HUB_COMP?"Watch Bay Together":"Catch Breath / Slip Away"],
    travel:["Town Travel Gate","Walk to Another Spot"]
  };
  const pair=labels[t.kind]||[t.name||"Interact","E / Tap"];
  act.innerHTML=`<span>${esc(pair[0])}</span><small>${esc(pair[1])}</small>`;

  if(qRow){
    if(t.kind==="talk"){
      const btns=[];
      btns.push(`<button type="button" class="hub-qb" data-hq="banter">Banter</button>`);
      btns.push(`<button type="button" class="hub-qb pair" data-hq="coop">Do Together</button>`);
      if(t.canChat) btns.push(`<button type="button" class="hub-qb hot" data-hq="live3d">Say... (C)</button>`);
      if(t.rom) btns.push(`<button type="button" class="hub-qb rom" data-hq="flirt">♥ Flirt (Q)</button>`);
      else btns.push(`<button type="button" class="hub-qb" data-hq="emote">Wave (Q)</button>`);
      if(t.canFollow) btns.push(`<button type="button" class="hub-qb pair" data-hq="follow">${t.following?"Part Ways":"Walk With Me"}</button>`);
      if(t.racer) btns.push(`<button type="button" class="hub-qb hot" data-hq="grudge">⚡ Grudge</button>`);
      if(t.pairWith&&t.pairWith.name) btns.push(`<button type="button" class="hub-qb pair" data-hq="pair">Join ${esc(t.pairWith.name)}</button>`);
      qRow.innerHTML=btns.join("");
      qRow.hidden=!btns.length;
    }else{
      qRow.hidden=true;
      qRow.innerHTML="";
    }
  }
}

// Button taps, in-world dialogue form, co-op activities, directory navigation & touch thumbstick inside Shadow DOM
root.addEventListener("submit",e=>{
  if(!HUB_ON||!e.target||e.target.id!=="hub-say-f") return;
  e.preventDefault(); e.stopPropagation();
  const inp=$("hub-say");
  if(inp&&inp.value.trim()){const txt=inp.value; inp.value=""; walk3Live3dSend(txt);}
});

root.addEventListener("click",e=>{
  if(!HUB_ON) return;
  const tg=e.target;
  if(!tg||!tg.closest) return;

  const hc=tg.closest("[data-hubchip]");
  if(hc){
    e.stopPropagation();
    const txt=hc.getAttribute("data-hubchip")||"";
    if(txt) walk3Live3dSend(txt);
    return;
  }

  const cp=tg.closest("[data-hcoop]");
  if(cp){
    e.stopPropagation();
    walk3ActivityChoice(cp.getAttribute("data-hcoop"));
    return;
  }

  const dl=tg.closest("[data-hdlg]");
  if(dl){
    e.stopPropagation();
    const act=dl.getAttribute("data-hdlg");
    if(act==="close") walk3DlgClose();
    else if(act==="voice"&&HUB_DLG){
      if(typeof sayVoiceToggle==="function"){
        const on=sayVoiceToggle();
        dl.classList.toggle("on",on);
        dl.textContent=on?"🔊":"🔇";
        if(on&&HUB_DLG.line&&typeof saySpeak==="function") saySpeak(HUB_DLG.id,HUB_DLG.line);
      }
    }
    else if(act==="mic"&&HUB_DLG){
      if(typeof sayMicToggle==="function") sayMicToggle("hub-say",dl,txt=>walk3Live3dSend(txt));
    }
    else if(act==="banter"&&HUB_DLG){HUB_DLG.mode="banter"; walk3DlgRender();}
    else if(act==="live3d"&&HUB_DLG){HUB_DLG.mode="live3d"; walk3DlgRender();}
    else if(act==="follow"&&HUB_DLG){const id=HUB_DLG.id; walk3DlgClose(); walk3Follow(id);}
    else if(act==="full"&&HUB_DLG){const id=HUB_DLG.id; walk3Close(true); did1(()=>talkTo(id));}
    else if(act==="date"&&HUB_DLG){const id=HUB_DLG.id; walk3Close(true); did1(()=>{if(typeof runRelDate==="function") runRelDate(id); else talkTo(id);});}
    else if(act==="grudge"&&HUB_DLG){const id=HUB_DLG.id; walk3Quick(id,"grudge");}
    else if(act==="cta"&&HUB_DLG&&HUB_DLG.cta&&typeof HUB_DLG.cta.run==="function"){
      const fn=HUB_DLG.cta.run; HUB_DLG.cta=null; fn();
    }
    else if(act==="runplan"&&HUB_DLG){
      const pl=(typeof aiPlans==="function"?aiPlans():[]).find(x=>x.k===HUB_DLG.id);
      if(pl&&typeof sayRunPlan==="function") sayRunPlan(pl,{in3d:true});
    }
    else if(act&&act.startsWith("coop:")&&HUB_DLG) walk3DoActivity(HUB_DLG.id,act.slice(5));
    else if(act&&act.startsWith("rep:")) walk3BanterReply(act.slice(4));
    return;
  }

  const hw=tg.closest("[data-hwalk]");
  if(hw){
    e.stopPropagation();
    const [k,id]=String(hw.getAttribute("data-hwalk")||"").split(":");
    walk3DirToggle(false);
    if(k&&HS&&HS.hubWalkTo) HS.hubWalkTo(k,id);
    return;
  }

  const qb=tg.closest("[data-hq]");
  if(qb){
    e.stopPropagation();
    const act=qb.getAttribute("data-hq");
    if(act&&HS&&HS.hubAction) HS.hubAction(act);
    return;
  }

  const b=tg.closest("#hub-back,#hub-act,#hub-map,#hub-dir-x,#hub-comp,#hub-plan,#hub-pin");
  if(!b) return;
  e.stopPropagation();
  if(b.id==="hub-back") walk3Close();
  else if(b.id==="hub-pin"){if(HS&&typeof HS.pinOpen==="function") HS.pinOpen();}
  else if(b.id==="hub-map") walk3DirToggle();
  else if(b.id==="hub-dir-x") walk3DirToggle(false);
  else if(b.id==="hub-comp") walk3Follow(null);
  else if(b.id==="hub-plan") walk3PlanTap();
  else if(b.id==="hub-act"&&HS&&HS.hubAction) HS.hubAction();
});

{
  const padMove=e=>{
    if(!HUB_STK||e.pointerId!==HUB_STK.id) return;
    const dx=e.clientX-HUB_STK.cx, dy=e.clientY-HUB_STK.cy;
    const r=HUB_STK.r||42, d=Math.hypot(dx,dy), cld=Math.min(d,r);
    const ux=d>1?dx/d*(cld/r):0, uy=d>1?dy/d*(cld/r):0;
    const knob=$("hub-knob");
    if(knob) knob.style.transform=`translate(${(ux*r*.65).toFixed(1)}px,${(uy*r*.65).toFixed(1)}px)`;
    if(HS&&HS.hubStick) HS.hubStick(ux,uy,cld/r>.86);
  };
  const padEnd=e=>{
    if(!HUB_STK||e.pointerId!==HUB_STK.id) return;
    HUB_STK=null;
    const knob=$("hub-knob"); if(knob) knob.style.transform="";
    if(HS&&HS.hubStick) HS.hubStick(0,0,false);
  };
  root.addEventListener("pointerdown",e=>{
    if(!HUB_ON) return;
    const pad=e.target&&e.target.closest?e.target.closest("#hub-pad"):null;
    if(!pad) return;
    const rc=pad.getBoundingClientRect();
    HUB_STK={id:e.pointerId,cx:rc.left+rc.width/2,cy:rc.top+rc.height/2,r:rc.width/2};
    try{pad.setPointerCapture(e.pointerId);}catch(err){}
    padMove(e);
    e.preventDefault();
  });
  root.addEventListener("pointermove",padMove);
  root.addEventListener("pointerup",padEnd);
  root.addEventListener("pointercancel",padEnd);
}

if(typeof window!=="undefined"&&window.__tourTest){
  window.__hub3={
    walk3Ok,walk3Open,walk3Close,walk3Quick,walk3Spot,walk3SyncNear,walk3SyncPhone,
    walk3BoardData,walk3RivalSki,walk3TravelList,walk3Follow,walk3DirToggle,
    walk3BanterOpen,walk3BanterReply,walk3DlgClose,
    walk3DoActivity,walk3ActivityReady,walk3ActivityChoice,walk3OnInvite,walk3PlanTap,walk3Live3dSend,
    isOn:()=>HUB_ON,comp:()=>HUB_COMP
  };
}
