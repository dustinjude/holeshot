// ---------- side hustles ----------
// Joined into city.js at //@hustle. Three legit ways to make money on the side, and the Hustles tab that lists every way you do.
// Clout: post clips from races, runs, fights and stunt sessions, grow a following, and sign sponsors who pay every rent day as
// long as you keep their terms. Runner: delivery shifts on the app from anywhere, on foot or in the truck, with a rating to keep.
// Tuning: reflash customers' skis at Tommy's, from a safe map to a race map, and live with the ones that let go.
const shopContact="tommy";
const GIG=[
 {fn:()=>{S.cash+=40;S.gig.rate=Math.min(5,S.gig.rate+.05);log("A guy in a bathrobe tips $40 on a $12 order and calls you a legend.")}},
 {fn:()=>{S.gig.rate=Math.max(3,S.gig.rate-.25);log("The address is a parking garage. The customer gives you one star and a paragraph.")}},
 {fn:()=>{S.en=cl(S.en-10);log("A pit bull named Princess chases you two blocks. You win. Barely.")}},
 {when:()=>pp("rosa").met&&isOpen(L.diner.o,S.h)&&stage("rosa")>=0,fn:()=>{S.food=cl(S.food+15);bond("rosa",2);log("One pickup is at Lucky's. Rosa throws in a slice of pie \"for the driver\" and watches you eat it.")}},
 {when:()=>pp("marcus").met&&stage("marcus")>=0,fn:()=>{bond("marcus",1);log("You deliver wings to Marcus's crew at the ramp. He tips in trash talk, and then, grudgingly, five bucks.");S.cash+=5}},
 {when:()=>(S.h>=20||S.h<5)&&pp("dex").met&&!S.z.dexDead,fn:()=>modal("Off the app","Your last drop is a motel. The guy at the door doesn't want his food. He wants a shoebox carried across town, off the app, for $150. \"Dex says you're reliable.\"",[
   ["Take the box",()=>{S.cash+=150;bond("dex",2);log("Nobody stops you. The guy at the other end doesn't say thank you either.");crime(8);copRoll(.8)}],["Stick to food",()=>log("You leave the box on the step and the guy shuts the door on you.")]])},
 {when:()=>S.car,fn:()=>modal("Truck trouble","The old pickup coughs, shudders, and dies at a green light. Somebody behind you leans on the horn like that helps.",[
   [lvl("wrench")?"Fix it yourself · Wrenching "+lvl("wrench"):"Fix it yourself (need Wrenching 1)",()=>{tick(1);xp("wrench");log("Corroded battery terminal. A pocketknife and a soda fixes it. You finish the run.")},!lvl("wrench")],
   ["Call a tow · $60",()=>{S.cash=Math.max(0,S.cash-60);S.gig.rate=Math.max(3,S.gig.rate-.1);log("The tow costs $60 and the late order costs you a star.")}]])},
 {when:()=>(S.h>=20||S.h<5)&&S.heat>=40,fn:()=>copRoll(1.2)}];

// ---- what each place adds for the hustles ----
function hustleActs(at,add){
  if(at==="garage"){const ok=S.gar||stage("tommy")>=1&&lvl("wrench")>=1;
    add("Take a tuning job",!ok?(lvl("wrench")<1?"need Wrenching 1":"Tommy has to know you better"):S.tn.day===S.day?"one a day":"reflash a customer's ski · 3 hrs",ok&&S.tn.day!==S.day&&S.en>=20,tuneJob)}
  if(at==="lake")add("Film a stunt session",S.cl.stunt===S.day?"one a day":"$20 fuel · 2 hrs · for Clout",S.cl.stunt!==S.day&&S.en>=25&&S.cash>=20,stunt);
}

// ---- the Hustles tab ----
function hustleView(){
  const I=HS.info(),inc=income(),D=pp("dex"),card=(ic,t,sub,x,go)=>`<section class="card hc"><h3>${ico(ic)}${t}${sub?`<small>${sub}</small>`:""}</h3>${x}${go?`<button class="go" data-go="${go[0]}">${ico("pin")}${go[1]}</button>`:""}</section>`;
  const tn=S.gar||stage("tommy")>=1&&lvl("wrench")>=1;
  let x=`<h2>Hustles</h2><p class="key">${inc?"Coming in every morning: "+$$(inc)+". ":""}Every way you make money, legit or not.</p>`;
  x+=card("trophy","Racing",I.round>=I.total?"season over":"round "+(I.round+1)+" of "+I.total,
    `<div class="row"><span>Series</span><b>${I.round?ord(I.pos)+" on "+I.pts+" pts":"no rounds yet"}</b></div><div class="row"><span>Next</span><b>${I.round<I.total?I.next+", day "+motoDay(I.round):"new season soon"}</b></div><div class="row"><span>Your ski</span><b>${I.craft} · ${I.parts} part level${I.parts===1?"":"s"}${I.wear<60?" · needs service":""}</b></div>`,["lake","Go to the Lake"]);
  x+=card("cam","Clout",S.cl.f?S.cl.f.toLocaleString()+" followers":"post clips, land sponsors",cloutCard(0)+`<button class="go" data-app="clout">${ico("phone")}Open Clout</button>`);
  x+=card("bike","Runner","deliveries on the app",runnerCard());
  x+=card("wrench","Tuning",S.tn.jobs?S.tn.jobs+" jobs · rep "+S.tn.rep:"reflash customers' skis",
    tn?`<p class="note">One job a day at ${S.gar?"your":"Tommy's"} garage. Mild maps are safe money; hot and race maps pay more and sometimes let go.${S.gar?" Your own shop pays 30% more.":""}</p>`:`<p class="note">${lvl("wrench")<1?"You need Wrenching 1 first: work shifts at Tommy's.":"Tommy has to know you better before he lets you near a customer's ski."}</p>`,["garage","Go to Tommy's"]);
  x+=card("case","Shifts","steady money",`<div class="row"><span>Lucky's, on the line</span><b>~$90 · 6 hrs</b></div><div class="row"><span>${S.gar?"Your own bay":"Tommy's, on the tools"}</span><b>~${$$((S.gar?170:130)+15*lvl("wrench"))} · 6 hrs</b></div><div class="row"><span>Fight night, the Iron Den</span><b>after 9pm</b></div><div class="row"><span>Open race, the Lake</span><b>once a day</b></div>`);
  if(D.met&&!S.z.dexDead)x+=card("alert","The street","Dex, after dark",`<div class="row"><span>Crates to Sal</span><b>${S.crates?S.crates+" on you":"$150 from Dex"}</b></div><div class="row"><span>Product</span><b>${held()?held()+" on you":"buy from Dex, sell where it's busy"}</b></div><div class="row"><span>Packages and night runs</span><b>${D.b>=20?"he'll give you work":"he doesn't trust you yet"}</b></div><p class="note">More money, more heat. Heat brings the law, on the street and on the water.</p>`,[where("dex")||"bar","Find Dex"]);
  else if(!D.met&&!S.z.dexDead)x+=card("alert","The street","",`<p class="note">There's a guy in the back booth at the Low End after six, eating sunflower seeds. People say he can get anything.</p>`,["bar","Go to the Low End"]);
  $("hustle").innerHTML=x;
}
