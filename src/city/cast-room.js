const CAST_REFS={
  jules:{name:"Jules · Stage look",file:"jules-stage.webp",alt:"Front-view wardrobe reference: a floor-length gold dress with a side slit and heels",notes:"Jules wears the gold onstage. Odette wears wine satin at the sewing table; the brass tape at her neck is the only gold she needs. Catch her here from 11 p.m. to 3 a.m."},
  swim:{name:"Pier · Swim look",file:"pier-swim.webp",alt:"Front-view wardrobe reference: a green two-piece swimsuit and loosely pinned curls",notes:"Imani takes the sea-glass green to the public ramp: a technical swim top under a sun-bleached linen shirt. Find her at the Lake from 7 to 11 a.m."},
  active:{name:"Boardwalk · Active look",file:"boardwalk-active.webp",alt:"Front-view wardrobe reference: a green palm-print crop top and fitted shorts",notes:"Celeste keeps the palm print on a track jacket, with a recorder strapped to her side. She's on the Boardwalk from 3 to 8 p.m."}
};

const LIGHTS={out:"Blackout",blue:"Blue wash",amber:"Amber special"};
const LIGHT_CUES=[
  {light:"blue",call:"One trumpet note from the wings. Jules steps onto her mark. Silas calls for a cool wash across the whole stage.",hit:"The blue reaches both edges of the stage before her first step.",miss:"Jules holds at the mark until Silas brings up the blue wash."},
  {light:"amber",call:"The trumpet drops out. Jules takes a heel turn at center stage. Silas calls for the warm spot, tight on her mark.",hit:"The rest of the stage falls away. She lands right in the amber.",miss:"The center mark isn't isolated. Jules walks the turn back while Silas brings up the amber."},
  {light:"out",call:"Jules bows. Her heel clears the last board and Silas puts his palm flat: take every light down.",hit:"The stage goes dark just as she clears the wing.",miss:"Silas drops the remaining light himself. The next act was waiting in the wings."}
];

function castFrame(ref,slate,body,light="neutral"){
  return `<div class="cast-frame cast-${light}">
    <figure><img src="./cast-references/${ref.file}" alt="${ref.alt}" decoding="async"></figure>
    <div class="cast-copy" tabindex="-1"><small>${slate}</small><p>${body}</p></div>
  </div>`;
}

function castModal(title,body,choices){
  modal(title,body,choices);
  if(modal.cur?.[1]===body)$("sheet").querySelector(".cast-copy")?.focus({preventScroll:true});
}

function castLookbook(key="jules"){
  const ref=CAST_REFS[key];
  castModal("Cast reference board",castFrame(ref,"Wardrobe &amp; silhouette",`<b>${ref.name}</b><br>${ref.notes}`),[
    ...Object.entries(CAST_REFS).filter(([id])=>id!==key).map(([id,look])=>[look.name,()=>castLookbook(id)]),
    ["Back to rehearsal",rehearseLights],["Leave backstage",0]
  ]);
}

function rehearseLights(){
  castModal("Followspot rehearsal",castFrame(CAST_REFS.jules,"Vesper Pier / Between sets","Jules takes her mark. Silas hands you the board. Listen for the change, then call the light. Three cues; no clock, no cost."),[
    ["Take the board",()=>lightCue(0,0,"out")],["Open cast reference board",()=>castLookbook()],["Leave backstage",0]
  ]);
}

function lightCue(index,score,light){
  const cue=LIGHT_CUES[index],slate=`Cue ${index+1} / ${LIGHT_CUES.length} · ${LIGHTS[light]}`;
  castModal("Followspot rehearsal",castFrame(CAST_REFS.jules,slate,cue.call,light),[
    ...Object.entries(LIGHTS).map(([id,label])=>[label,()=>{
      const hit=id===cue.light,nextScore=score+Number(hit),last=index+1===LIGHT_CUES.length;
      castModal(hit?"Cue called":"Missed cue",castFrame(CAST_REFS.jules,LIGHTS[id],hit?cue.hit:cue.miss,id),[
        last?["See the cue sheet",()=>lightReview(nextScore)]:["Next cue",()=>lightCue(index+1,nextScore,cue.light)],
        ["Leave backstage",0]
      ]);
    }]),["Leave backstage",0]
  ]);
}

function lightReview(score){
  castModal("End of rehearsal",castFrame(CAST_REFS.jules,`${score} / ${LIGHT_CUES.length} cues hit`,score===LIGHT_CUES.length?
    "Silas checks the board, then nods at you without looking up. Jules calls from the wings: ‘Same thing when there's a room full of people.’":
    "Silas sets the faders back to zero. ‘Watch her feet, not the faders. We can run it from the top.’"),[
    ["Rehearse again",rehearseLights],["Open cast reference board",()=>castLookbook()],["Leave backstage",0]
  ]);
}
