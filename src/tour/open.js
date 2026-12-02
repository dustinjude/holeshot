// ---------- the opening ----------
// Joined into tour.js at //@open (docs/tour/tech.md 4.13; GDD 2.2). The first ten minutes, after the adults-only gate: the
// flash-forward and its ride on the unmarked matte-black ski, "Four days earlier.", the entry form (create.js), "Last
// October", the dawn match race against Nico, Bay 7 and the sheet, the first choice (who you owe first), Sunday at
// Chela's, and the hook. Every word of it is the packs': the beats with ev:"open" in mia/lines/open.json, played in file
// order. This file only sequences them, and adds the two things that are not scenes: the ride after open_flash and the
// form after open_freeze.
//
// The opening is day one of the first leg. It owns that day's slots (the template's !arrive and bay7 seams, which it
// fills), moves the clock from Morning to Night as its scenes call for, and hands the night to the clock: the player
// sleeps and wakes on day two with the recap, like any other morning. S.made stays 0 until then, so the story's own
// screen never shows between its scenes. S.op = {i} keeps the step, saved after each one, so a page closed in the middle
// comes back to the title with "Continue the season" and picks up at the step it was on.
//
// A pack with no opening beats (the checker's fixture) has no opening: the season then starts as the kernel starts it.

// What the sequence does around a beat, by id: then is what follows it (the ride, the form), sl the slot of day one it
// plays in. A beat not named here plays in the slot the one before it left.
const OPENX={open_flash:{then:"ride"},open_freeze:{then:"create"},open_bay7:{sl:1},open_offers:{sl:1},open_chela:{sl:2},open_hook:{sl:3}};
const openBeats=()=>Object.values(BEAT).filter(b=>b.ev==="open"&&!b.in);
// The steps: every opening beat in file order, the ride and the form where they belong. The form always plays: with no
// open_freeze to follow, it comes first.
function openSteps(){
  const out=[];let made=false;
  for(const b of openBeats()){out.push({id:b.id,b});const x=OPENX[b.id]||{};
    if(x.then==="ride")out.push({id:"ride"});
    if(x.then==="create"){out.push({id:"create"});made=true}}
  if(!made)out.unshift({id:"create"});
  return out;
}
// Day one's fixed slots are the opening's: each slot it leaves is marked filled, so the template's seam never plays there.
const openMark=()=>{const g=leg();if(g)S.bt[slotKey(g,1,slotId(S.sl))]={d:S.dn,l:S.leg}};
// Moves day one on to slot sl, running each slot's hooks as the clock would (calls and texts for that hour still queue;
// they wait until the opening is over, since nothing interrupts a scene).
function openSlotTo(sl){
  while(S.sl<sl&&S.sl<SL().length-1){openMark();S.sl++;save()}
  S.wd=wdNow();S.ph=phase();slotHooks();
  // What the hooks queued (a call, a text's ring) is held back until the opening is over, so it cannot come up between
  // two of its scenes while the racing gives the screen back after the dawn race.
  if(S.pend.length){S.op.pend=arr(S.op.pend).concat(S.pend);S.pend=[]}
}
// The flash-forward's ride (tech 4.13): a chase on the home water at night, one patrol ski, the bust gauge capped, on the
// matte-black ski with blank plates. It writes no heat and no description: it has not happened yet. However it ends
// (lost them, cornered at the cap, given up), the frame freezes and the story goes back four days.
function openRide(nx){
  const row=typeof runRow==="function"?runRow("mia_r_flash"):null,R=((T&&T.rules)||{}).runs||{};
  const liv=(row&&row.livery)||{hull:"#141518",trim:"#1c1e21",slash:"#1c1e21",plate:"#2a2c30",blank:true};
  let went=false;const go=()=>{if(went)return;went=true;nx()};
  const c={mode:"run",run:{type:"chase",name:"Lights off",site:(row&&row.site)||"lagoon",rev:false,laps:1,night:true,cops:1,level:0,pace:.35,
    cap:R.prologueCap||90,shake:true,livery:liv},night:true,livery:liv,done:go,exit:go};
  if(typeof HSX==="object"&&HSX)HSX.open(c,()=>({kind:"run",ok:true,how:"lost",cargo:0,hits:0}));else go();
}
function openRun(){
  const st=openSteps(),i=S.op.i;
  if(i>=st.length)return openEnd();
  const s=st[i],nx=()=>{if(!S.op)return;S.op.i=i+1;save();openRun()};
  if(s.id==="create")return createOpen(nx);
  if(s.id==="ride")return openRide(nx);
  // A beat whose choice was made before the page closed is not played twice.
  if(S.bt[s.id]!=null)return nx();
  // The scenes before the form are a flash-forward: the clock has not started. After it, day one runs.
  // Everyone in those scenes is someone you know by the end of the day (Chela's table, the three offers), so they are on
  // the People tab from day one. Not before the form: meeting someone fixes their casting, and the eye is chosen there.
  if(st.slice(0,i).some(x=>x.id==="create")){
    openSlotTo((OPENX[s.id]||{}).sl||S.sl);
    for(const pn of arr(s.b.scene))for(const w of [...arr(pn.who),...arr(pn.say)])if(w&&P[w[0]])meet(w[0]);
  }
  playBeat(s.b,{done:nx});
}
// The opening is over: the season is made, day one's slots are filled up to now, and the clock takes the rest of the
// day (after the hook, the night: sleep, the daily hooks, the first recap).
function openEnd(){
  const g=leg();
  if(g)for(let i=0;i<=S.sl;i++){const k=slotKey(g,1,slotId(i));if(S.bt[k]==null)S.bt[k]={d:S.dn,l:S.leg}}
  S.pend=arr(S.op&&S.op.pend).concat(S.pend);
  S.op=null;S.made=1;S.at=placeOf("stay")||S.at;
  log("Day one of the season.");
  save();
  next({en:0});
}
// begin() asks here first. True while the opening has the screen.
HOOK.opening=()=>{
  if(!S||S.made||!openBeats().length)return false;
  if(!S.op){S.op={i:0};S.d0=snap();save()}
  openRun();
  return true;
};
// The title screen while an opening is half played: "Continue the season" (the kernel's button), and "Start over" under
// it, which forgets the save and the racing's season and comes back to a clean title.
HOOK.title=()=>{
  const home=$("home");if(!home)return;
  let b=$("again");
  const want=!!(S&&S.op&&!S.made&&READY);
  if(want&&!b){b=document.createElement("button");b.type="button";b.id="again";b.className="alt";b.textContent="Start over";
    const go=$("begin");if(go)go.after(b);else home.appendChild(b)}
  if(b)b.hidden=!want;
};
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t||t.id!=="again"||HOOK.isOpen())return;
  try{if(HS&&HS.resetAll)HS.resetAll()}catch(x){}
  try{localStorage.removeItem(KEY)}catch(x){}
  S=fresh();HOOK.packIn(S.c).catch(()=>{}).then(()=>render());
});
