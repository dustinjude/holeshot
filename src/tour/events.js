// ---------- events ----------
// Joined into tour.js at //@events (docs/tour/tech.md 4.10). Things that must come to the player (a beat that finds you,
// a text, a call ringing, the morning recap, an arrival) wait in S.pend as strings, "kind" or "kind:arg", split at the first
// ":" only, so an argument may hold colons itself. render() takes them one at a time, and only while no dialog is open,
// so nothing interrupts a scene.
//
// EV holds what each kind does. The kernel plays beats, texts, calls, the recap, arrivals, and the ev beats of the race
// seams (between, post) and the travel moments (depart, gap, home). The rest are the later packages' (named beside each):
// until they land, each stand-in notes what would have happened in the log, so a season still runs.

const EV={};
const pq=e=>{if(e&&!S.pend.includes(e))S.pend.push(e)};
function dispatch(e){
  const i=e.indexOf(":"),k=i<0?e:e.slice(0,i),a=i<0?"":e.slice(i+1);
  const f=EV[k];
  if(f)f(a);else log("(An event the story does not know yet: "+e+".)");
}
// A stand-in for a package still to come: it says what would happen, once.
const later=(what,pkg)=>a=>log("("+what+(a?" ("+a+")":"")+": "+pkg+".)");

// A part (in:) plays only inside its host, never on its own through a cue.
// A queued beat was picked when it was queued (its chance rolled then), so it is not rolled again here.
EV.beat=id=>{const b=BEAT[id];if(b&&!b.in&&beatLive(b,{any:1,rolled:1}))playBeat(b,{free:1})};
EV.ask=id=>showText(id);
EV.call=id=>ringCall(id);
EV.recap=()=>recap();
// The arrival plays the town's ev:'arrive' beats (the 1m !arrive seam plays at its slot as a fixed beat).
EV.arrive=()=>evFire("arrive");
EV.depart=a=>{evFire("travel");later("Departure","road.js, K2")(a)};
EV.gap=a=>{evFire("gap");later("The gap","road.js, K2")(a)};
EV.home=k=>{evFire("home");if(k)later("A homecoming","love.js, K3")(k)};
EV.between=()=>evFire("between");
EV.post=()=>evFire("post");
EV.leak=later("A confrontation","love.js, K3");
EV.ult=later("An ultimatum","love.js, K3");
EV.nag=later("A nag from someone you have not called","love.js, K3");
EV.end=later("Someone ends it","love.js, K3");
EV.surprise=later("\"Look up.\"","love.js, K3");
EV.pinch=later("Pinched","law.js, K6");
EV.raid=later("A raid","law.js, K6");
EV.brito=later("A pit visit from the law","law.js, K6");
EV.medtent=later("The med tent","race.js, K5");
// The epilogue's stand-in: every card the people you met would give, one after another.
EV.epi=()=>{const cards=folkEpi();cut("The season",cards.length?cards.map(c=>({kind:"card",cap:c.x})):[{kind:"card",cap:"The season is over."}],[["The end",0]],{src:"epi"})};
