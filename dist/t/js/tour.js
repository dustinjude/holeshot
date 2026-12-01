// Holeshot: Plate One, the story side. One closure of its own, built to js/tour.js, so its names stay out of the racing
// game's scope. It reaches the racing only through window.HS (src/game/bridge.js). The page supplies <div id="tour"> and
// <template id="tourT">. build.mjs joins each part of the story into this file at its own //@name line.
// For now it is a stub: the adults-only gate, then a title screen with Free play.
(()=>{
const host=document.getElementById("tour"),root=host.attachShadow({mode:"open"});
root.appendChild(document.getElementById("tourT").content.cloneNode(true));
const HS=window.HS;
const $=id=>root.getElementById(id);
// The hash of every content pack, filled in by the build, so a changed pack is fetched fresh.
const PACKV={"tr":"f71cbfb32b","mia":"690c22b866","epi":"d839d2d9ee"};

// Saved settings go through try/catch, because localStorage can throw in a private window or with site data blocked.
const load=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const store=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const adult=()=>load("tour.adult")==="1";

// One screen at a time: the gate until the player has said they are an adult, the title screen after.
function show(){$("gate").hidden=adult();$("home").hidden=!adult();}

// The contract with the racing page (shell.js and bridge.js): while the story is on screen window.CITYON is true and the
// race neither runs nor draws. leave() hides the story and shows free play's setup; enter() brings the story back, and is
// what free play's "Back to the tour" button calls.
const CITY=window.CITY={
  enter(){HS.city(true);host.hidden=false;show();host.scrollTop=0;},
  leave(){host.hidden=true;HS.city(false);}
};

root.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t)return;
  if(t.id==="adult"){store("tour.adult","1");show();}
  else if(t.id==="racing"||t.id==="free")CITY.leave();
});

// The app opens in the story.
CITY.enter();
})();
