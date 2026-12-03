// ---------- walkable 3D paddock hub (story side) ----------
// Joined into tour.js at //@hub. Connects Plate One's current location, cast present,
// and custom ski to the Three.js walkable dock/paddock (HS.hub in src/game/hub3.js).

let HUB_ON=false, HUB_NEAR=null, HUB_STK=null;

function walk3Open(){
  if(HUB_ON||!S||S.over||!HS||typeof HS.hub!=="function") return;
  const here=HOOK.present(S.at)||[];
  const people=here.map(k=>{
    let tag="";
    if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k)) tag="grudge";
    else if(typeof wRelDateOk==="function"&&wRelDateOk(k)) tag="heart";
    else if((typeof chatsFor==="function"&&chatsFor(k).length>0)||!(S.pp[k]&&S.pp[k].met)) tag="new";
    return {
      id:k,
      name:(P[k]&&P[k].n)||k,
      role:(P[k]&&P[k].role)||"",
      gender:(typeof castOfK==="function"&&castOfK(k))||(P[k]&&P[k].g==="she"?"w":P[k]&&P[k].g==="he"?"m":""),
      color:(P[k]&&P[k].col)||getComputedStyle(host).getPropertyValue("--accent").trim()||"#ff8a3d",
      tag
    };
  });
  const accent=getComputedStyle(host).getPropertyValue("--accent").trim()||"#ff8a3d";
  const light=typeof slotName==="function"?slotName(S.sl).toLowerCase():(typeof lightOf==="function"?lightOf({}):"afternoon");
  const me=typeof racerSpec==="function"?racerSpec(S.me):null;
  const gNow=typeof leg==="function"?leg():null;
  const raceDay=!!(gNow&&gNow.kind==="race"&&typeof wdNow==="function"&&wdNow()>=5);
  const ok=HS.hub(true,{
    town:S.c||"mia",
    place:S.at||"",
    light,
    accent,
    raceDay,
    me,
    people,
    onNear:t=>walk3SyncNear(t),
    onTalk:id=>{walk3Close(true); did1(()=>talkTo(id));},
    onSki:()=>{walk3Close(true); if(typeof createOpen==="function") createOpen(()=>{render();});},
    onExit:()=>walk3Close()
  });
  if(!ok){
    log("3D view needs WebGL on this device.");
    render();
    return;
  }
  HUB_ON=true; HUB_NEAR=null; HUB_STK=null;
  const hv=$("hubv");
  if(hv){
    hv.hidden=false;
    const plName=L[S.at]?L[S.at].n:placeName(S.at);
    const atEl=$("hub-at");
    if(atEl) atEl.innerHTML=`<b>${esc(plName)}</b><span>${esc(townName(S.c))} · ${esc(slotName(S.sl))}</span>`;
    walk3SyncNear(null);
  }
  host.classList.add("hub");
}

function walk3Close(silent){
  if(!HUB_ON) return;
  HUB_ON=false; HUB_NEAR=null; HUB_STK=null;
  try{if(HS&&HS.hub) HS.hub(false);}catch(e){}
  const hv=$("hubv"); if(hv) hv.hidden=true;
  host.classList.remove("hub");
  const knob=$("hub-knob"); if(knob) knob.style.transform="";
  if(!silent) render();
}

function walk3SyncNear(t){
  HUB_NEAR=t||null;
  const act=$("hub-act"), hint=$("hub-hint");
  if(!act||!hint) return;
  if(!t){
    act.hidden=true;
    hint.hidden=false;
    return;
  }
  hint.hidden=true;
  act.hidden=false;
  if(t.kind==="talk"){
    const sub=t.tag==="grudge"?"Grudge / Talk":t.tag==="heart"?"Slip Away ♥ / Talk":"E / Tap";
    act.innerHTML=`<span>Talk to ${esc(t.name)}</span><small>${esc(sub)}</small>`;
  }else{
    act.innerHTML=`<span>${esc(t.name)}</span><small>Paint & Entry</small>`;
  }
}

// Button taps & touch thumbstick inside the transparent Shadow DOM hub overlay
root.addEventListener("click",e=>{
  if(!HUB_ON) return;
  const b=e.target&&e.target.closest?e.target.closest("#hub-back,#hub-act"):null;
  if(!b) return;
  e.stopPropagation();
  if(b.id==="hub-back") walk3Close();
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
