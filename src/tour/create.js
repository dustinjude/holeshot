// ---------- creation ----------
// Joined into tour.js at //@create (docs/tour/tech.md 4.13, 3.2; GDD 2.1). The tour entry form: a clipboard on Rory's knee
// in Bay 7. A name, a number, the ski and who catches your eye; no player pronouns, because every line says "you". The
// player's ski turns behind the form on the racing's turntable (HS.preview), repainted as the form changes, and the form
// is signed through HS.racer, which checks the number and saves the racer under pro.racer.
//
// The ski offered first is Dustin's own Miami ski (models/ski-miami/): it keeps its black, pink and cyan paint, and only
// the plates and the name are stamped on it (the racing calls that model:'miami', which rides base 'models/ski-miami/'
// with stamp:true). Choosing colours clears that: the ski is then painted like any other, in the colours chosen.
// The default racer is Dustin Charrier #40, one tap.
//
// While the form is up the story's layer is see-through above it (the host carries the class mk), so the turntable shows
// in the window between the top band, which covers the race page's own header, and the form.

// The number rule (tech 3.2), mirrored from the bridge so the form can say why before it is signed: 2 to 199, and none of
// the nine other roster numbers or the two rivals'. 1 is the champion's.
const MK_TAKEN=[116,3,27,114,88,31,45,96,46,11,7];
// The Miami ski and Factory orange ski as the story describes them, and the colours a painted ski starts from.
const MIAMI={hull:"#16171b",trim:"#ff4fa3",slash:"#35d6e8",plate:"#ffffff",gear:["#16171b","#ff4fa3"],model:"miami"};
const SKI50={hull:"#ff5a1f",trim:"#10151c",slash:"#1b7ef2",plate:"#ffffff",gear:["#16171b","#ff5a1f"],model:"50"};
const PAINT0={hull:"#1f5fd6",trim:"#ffc62a",slash:"#ffffff",plate:"#ffffff",gear:["#1f5fd6","#ffc62a"]};
const MKCOLS=[["hull","Hull"],["trim","Trim"],["slash","Slashes"],["plate","Plates"],["gear0","Gear"],["gear1","Gear trim"]];
const hexOk=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
const nameClean=(v,n)=>String(v==null?"":v).replace(/[\u0000-\u001f<>{}]/g,"").replace(/\s+/g," ").trim().slice(0,n);

// Why a number cannot be carried, or "" when it can. champ lets the number 1 through for a defending champion.
function numWhy(n,champ){
  if(!(n===Math.floor(n))||n<1||n>199)return "A number from 2 to 199.";
  if(n===1)return champ?"":"Number 1 is the prize. Win the tour and it is yours.";
  if(MK_TAKEN.includes(n))return "Number "+n+" is taken on this tour.";
  return "";
}
// The racer as the racing wants it (HS.racer, HS.preview). On the Miami ski the colours sent are the ski's own pink and
// cyan, which the racing uses for the name tag and the map dot (a black dot would be lost on dark water); the paint
// itself is the model's. A painted ski sends its own colours and no model.
function racerSpec(me=S.me){
  const l=me.liv||{},mi=l.model==="miami",s50=l.model==="50",own=mi||s50,g=arr(l.gear);
  return {name:nameClean(me.first,14),full:nameClean(me.first+" "+me.last,32),num:+me.num,hull:mi?MIAMI.trim:s50?SKI50.hull:l.hull,trim:mi?MIAMI.slash:s50?SKI50.slash:l.trim,
    slash:own?null:l.slash||null,plate:own?null:l.plate||null,gear:hexOk(g[0])&&hexOk(g[1])?[g[0],g[1]]:null,craft:0,model:own?l.model:null};
}

// ---------- the form ----------
// MK is the form as it stands: the names and number as typed, the eye, the ski mode ("miami", "50", or "paint"), and the
// colours of a painted ski (kept while a preset ski is chosen, so going back to "Paint your own" finds them again).
let MK=null,MKDONE=null,MKT=0;
const mkEl=id=>$("mk-"+id);
const mkChamp=()=>{try{return !!(HS&&HS.racer&&HS.racer().me.num===1)}catch(e){return false}};
function mkFrom(me){
  const l=me.liv||{},mode=l.model==="miami"||l.model==="50"?l.model:"paint",c=mode!=="paint"?PAINT0:l;
  return {first:me.first||"",last:me.last||"",num:String(me.num==null?"":me.num),eye:me.eye||"everyone",ski:mode,
    col:{hull:c.hull||PAINT0.hull,trim:c.trim||PAINT0.trim,slash:c.slash||PAINT0.slash,plate:c.plate||PAINT0.plate,gear0:arr(c.gear)[0]||c.hull||PAINT0.hull,gear1:arr(c.gear)[1]||c.trim||PAINT0.trim}};
}
// The form as a racer record (S.me's shape).
function mkMe(){
  const c=MK.col;
  const liv=MK.ski==="miami"?Object.assign({},MIAMI,{gear:MIAMI.gear.slice()}):MK.ski==="50"?Object.assign({},SKI50,{gear:SKI50.gear.slice()}):{hull:c.hull,trim:c.trim,slash:c.slash,plate:c.plate,gear:[c.gear0,c.gear1]};
  return {first:nameClean(MK.first,14),last:nameClean(MK.last,17),num:parseInt(MK.num,10),eye:MK.eye,liv};
}
// What stops the form being signed: [field, why], or null.
function mkWhy(){
  const me=mkMe();
  if(!me.first)return ["first","A first name, at least."];
  if(!/^\d{1,3}$/.test(MK.num.trim()))return ["num","A number from 2 to 199."];
  const w=numWhy(me.num,mkChamp());if(w)return ["num",w];
  if(MK.ski==="paint")for(const [k] of MKCOLS)if(!hexOk(MK.col[k]))return ["cols","Pick every colour."];
  return null;
}
// Draws the form's state into the page: the fields keep what is typed, so only the parts that follow from it are set.
function mkSync(fill){
  if(fill){mkEl("first").value=MK.first;mkEl("last").value=MK.last;mkEl("num").value=MK.num;
    for(const [k] of MKCOLS){const i=mkEl("c-"+k);if(i)i.value=MK.col[k]}}
  for(const b of root.querySelectorAll("#mk [data-ski]")){const on=b.dataset.ski===MK.ski;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  for(const b of root.querySelectorAll("#mk [data-mkeye]")){const on=b.dataset.mkeye===MK.eye;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)}
  mkEl("cols").hidden=MK.ski!=="paint";
  mkEl("skih").textContent=MK.ski==="miami"?"Black, pink and cyan, as it came out of the crate. Your number goes on the plates.":MK.ski==="50"?"Orange, black and cobalt factory hull, stripped of maker logos. Your number goes on the plates.":"Painted live on the ski above. The law describes what it sees.";
  const w=mkWhy();
  mkEl("numh").textContent=w&&w[0]==="num"&&MK.num.trim()?w[1]:"2 to 199. The roster's numbers and the rivals' 11 and 7 are taken.";
  mkEl("numh").classList.toggle("bad",!!(w&&w[0]==="num"&&MK.num.trim()));
  mkEl("err").textContent="";
}
// Where the ski sits on an upright phone: the middle of the window the form leaves, as fractions of the screen. On a wide
// screen the turntable's own place (to the right of the form) is right, so nothing is passed.
function mkAt(){
  const w=window.innerWidth||0,h=window.innerHeight||0,win=mkEl("win");
  if(!w||!h||w>=h||!win||!win.getBoundingClientRect)return undefined;
  const r=win.getBoundingClientRect();if(!r.height)return {x:.5,y:.25,size:.6};
  return {x:.5,y:cl((r.top+r.height*.52)/h,.12,.5),size:.62};
}
// The turntable follows the form, a quarter of a second after the last change (a colour picker fires on every drag).
// A form that cannot be signed yet (a number half typed) keeps the ski as it last was.
function mkPreview(now1){
  clearTimeout(MKT);
  const go=()=>{if(!MK||mkWhy()||!HS||typeof HS.preview!=="function")return;try{HS.preview(true,racerSpec(mkMe()),mkAt())}catch(e){}};
  if(now1)go();else MKT=setTimeout(go,250);
}
// Opens the form over the turntable. done() is called once it is signed, with S.me set and the racer saved.
function createOpen(done){
  MKDONE=done||null;MK=mkFrom(S.me||fresh().me);
  // a defending champion keeps the 1 the racing gave them
  if(mkChamp())MK.num="1";
  $("mk").hidden=false;host.classList.add("mk");host.scrollTop=0;
  // The top band is made as tall as the race page's own header (only measured, never touched), so none of it shows under.
  try{const h=document.getElementById("hud"),r=h&&h.getBoundingClientRect();$("mk").style.setProperty("--hud",Math.round(r&&r.height?r.bottom:0)+"px")}catch(e){}
  mkSync(1);
  // With no turntable behind it (WebGL off, or the racing without a preview) the layer stays solid.
  let live=false;
  if(HS&&typeof HS.preview==="function")try{live=HS.preview(true,racerSpec(mkWhy()?fresh().me:mkMe()),mkAt())!==false&&window.CITYON===false}catch(e){}
  host.classList.toggle("mk-flat",!live);
}
const createUp=()=>!!MK&&!$("mk").hidden;
function createShut(){
  clearTimeout(MKT);
  if(HS&&typeof HS.preview==="function")try{HS.preview(false)}catch(e){}
  $("mk").hidden=true;host.classList.remove("mk","mk-flat");MK=null;
}
// Signing: the form is checked here, then by the racing (HS.racer), whose answer is final. The racer is saved with the
// story's save, and the opening goes on.
function mkSign(){
  if(!MK)return;
  const w=mkWhy();
  if(w){mkEl("err").textContent=w[1];const f=mkEl(w[0]);if(f&&f.focus)f.focus();return}
  const me=mkMe();
  if(HS&&typeof HS.racer==="function"){
    let r=null;try{r=HS.racer(racerSpec(me))}catch(e){}
    // The racing refuses a 1 it is asked for, even the champion's own: the champion's racer then stays as the racing has it.
    if(r&&!r.ok&&!(r.err==="num"&&me.num===1&&mkChamp())){
      mkEl("err").textContent=r.err==="num"?"That number is taken on this tour.":r.err==="name"?"The form needs a name.":"The form needs every colour.";return}
  }
  S.me=me;save();
  const done=MKDONE;MKDONE=null;createShut();
  if(done)done();
}
// The form's own taps and typing. None of them is the kernel router's: nothing here carries its data- attributes.
root.addEventListener("input",e=>{
  const t=e.target;if(!MK||!t||!t.id||!t.id.startsWith("mk-"))return;
  if(t.id==="mk-first")MK.first=t.value;else if(t.id==="mk-last")MK.last=t.value;
  else if(t.id==="mk-num"){const v=t.value.replace(/\D/g,"").slice(0,3);if(v!==t.value)t.value=v;MK.num=v}
  else if(t.id.startsWith("mk-c-")){MK.col[t.id.slice(5)]=String(t.value).toLowerCase()}
  mkSync(0);mkPreview();
});
root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t||!MK||!$("mk").contains(t))return;
  if(t.id==="mk-dustin"){const d=fresh().me;MK=mkFrom(Object.assign({},d,{eye:MK.eye}));mkSync(1);mkPreview(1);return}
  if(t.dataset.ski){MK.ski=t.dataset.ski;mkSync(1);mkPreview(1);return}
  if(t.dataset.mkeye){MK.eye=t.dataset.mkeye;mkSync(0);return}
  if(t.id==="mk-go"){e.preventDefault();did1(mkSign)}
});
root.addEventListener("submit",e=>{if(e.target&&e.target.id==="mkf"){e.preventDefault();if(MK)did1(mkSign)}});
// A turned phone moves the window, so the ski is placed again.
window.addEventListener("resize",()=>{if(createUp())mkPreview()});
