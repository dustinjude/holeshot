// ---------- living world & anti-repetition engine ----------
// Joined into tour.js at //@world. Expands every town and every character with:
//   1. Role-, mood-, relationship- and town-aware Hangout Activities in talkMenu(k)
//   2. Dynamic Multi-Character Group Scenes when 2+ characters share a place
//   3. Rich non-repeating place flavor + spontaneous drop-ins on generic place actions
//   4. "Work the room / Walk the paddock" exploration encounters that surface unmet locals
//      and keep every visit fresh across the whole season.
// Every hangout & group scene tracks anti-repetition in S.wseen and writes memories via rem(k, ...)
// so Gemini Live Talk naturally remembers what you did together.

const wState=()=>S?(S.wseen||(S.wseen={h:{},g:{},e:[],a:{},arr:[],rc:[],gr:[],grDay:-1,day:0,gn:{},txDay:{},rdDay:{},caDay:{}})):{h:{},g:{},e:[],a:{},arr:[],rc:[],gr:[],grDay:-1,day:0,gn:{},txDay:{},rdDay:{},caDay:{}};
const wCrimeOk=()=>!(CITY0&&CITY0.crime===false);
const wDrinkOk=k=>!shieldK(k,"nightlife")&&!(CITY0&&CITY0.c==="doh");
const wRomSafe=k=>romOk(k)&&!youngK(k)&&!shieldK(k,"romance")&&HOOK.heartOk(k,{heart:true,gate:"flirt"});
const wOtherClaim=k=>{const list=typeof claimsK==="function"?claimsK():claims();return list.some(o=>o!==k)};
const wHeartSpend=()=>{if(S.hearts.dn!==S.dn)S.hearts={dn:S.dn,n:0};S.hearts.n++};
function wJlTell(k){
  if(!romOk(k)||!S.pp[k])return "";
  const j=S.pp[k].jl||0;
  return j>=70?"Ready to blow":j>=50?"Suspicious":j>=25?"On edge":"";
}
const TONE_WORD={bold:"bold",honest:"honest",sweet:"warm",funny:"playful",cool:"unbothered",wild:"wild"};
function wToneHint(k){
  const q=P[k],p=S.pp[k];
  if(!q||!p||p.b<15||!q.tones)return "";
  const love=arr(q.tones.love).map(x=>TONE_WORD[x]||x).filter(Boolean);
  if(!love.length)return "";
  return "Lights up for "+love.slice(0,2).join(" & ")+" energy";
}

// Pull a non-repeating in-character spoken line for k from their own linesOf(k) pools (greet or react).
function wVoiceLine(k,kind="listen"){
  if(!P[k])return "Good to see you.";
  const p=pp(k),ln=linesOf(k)||{};
  const norm=list=>arr(list).filter(x=>typeof x==="string"||(x&&whenOk(k,x.when))).map(x=>typeof x==="string"?x:(x&&x.x)||"").filter(Boolean);
  let pool=[];
  if(kind==="greet"){
    const st=standK(k),g=(ln.greet||{})[st]||{};
    pool=[...norm(g[p.mood]||g[p.mood==="cold"?"down":"flat"]),...norm(g.flat)];
  }
  if(!pool.length){
    const re=(ln.react||{})[kind]||(ln.react||{}).listen||(ln.react||{}).joke||{};
    pool=[...norm(re[p.mood==="cold"?"down":p.mood]||re.flat),...norm(re.flat),...norm(re.up),...norm(re.down)];
  }
  if(!pool.length)return greetOf(k)||"Good timing.";
  const uniq=[...new Set(pool)];
  const rl=p.rl||(p.rl={}),seen=rl[kind]||(rl[kind]=[]);
  let fresh=uniq.filter(x=>!seen.includes(x));
  if(!fresh.length){const last=seen[0];seen.length=0;fresh=uniq.filter(x=>x!==last);if(!fresh.length)fresh=uniq}
  const line=pick(fresh);
  seen.unshift(line);if(seen.length>Math.max(uniq.length,6))seen.length=Math.max(uniq.length,6);
  return line;
}

// Multi-turn choice builder for world.js: applies fx immediately, then opens an in-character spoken reaction
// panel with seamless handoff to Gemini 4 Neon live chat (1 slot total via owe:1).
function wChoices(k,list,title,whoList,followKs,o={}){
  const remote=!!o.remote;
  return arr(list).filter(c=>c&&(!c.ok||c.ok(k))&&(!c.heart||HOOK.heartOk(k,c))).map(c=>[
    HOOK.tok(c.t,k)+(c.cost?" · "+$$(c.cost):"")+(c.heart?" ♥":""),
    ()=>{
      if(c.cost)S.cash-=c.cost;
      if(c.heart)wHeartSpend();
      if(c.drink)S.drunk=1;
      if(c.tone)HOOK.tone(k,c.tone);
      let br=c;
      if(c.odds){
        const od=c.odds,p=P[k]?pp(k):null;let x=od.base!=null?od.base:.5;
        for(const [s,v] of Object.entries(od.lvl||{}))x+=v*lvl(s);
        if(od.b&&p)x+=od.b*p.b;if(od.t&&p)x+=od.t*p.t;
        br=r()<Math.min(.95,x)?c.win||{}:c.lose||{};
      }
      let fx=br.fx;
      if(fx&&(fx.mem||fx.memk)){
        fx=Object.assign({},fx);
        if(typeof fx.mem==="string")fx.mem=HOOK.tok(fx.mem,k);
        if(fx.memk&&typeof fx.memk==="object"){
          const mk={};for(const [mkKey,mv] of Object.entries(fx.memk))mk[mkKey]=typeof mv==="string"?HOOK.tok(mv,mkKey):mv;
          fx.memk=mk;
        }
      }
      fxDo(k,fx);if(S.over)return;
      const resTxt=br.r?HOOK.tok(br.r,k):"";
      if(resTxt)log(resTxt);
      const ks=arr(followKs).filter(x=>P[x]);
      const sp=ks[0]||k;
      const rKind=c.heart?"flirt":c.tone==="funny"?"joke":"listen";
      const spoken=br.say?HOOK.tok(br.say,sp):(P[sp]?wVoiceLine(sp,rKind):"");
      const finCh=[];
      for(const fk of ks.slice(0,2)){
        if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(fk)>0)){
          const label=ks.length>1?"Keep talking with "+P[fk].n:(remote?"Keep chatting on the phone":"Reply in your own words");
          finCh.push([label,()=>HOOK.talk(fk,{remote,seed:spoken||resTxt||"",owe:1})]);
        }
      }
      finCh.push([remote?"Hang up":"Go on",()=>afterScene(1)]);
      const pn=remote
        ?{kind:"phone",who:whoList,say:[[sp,spoken||resTxt||"Talk soon."]]}
        :{bg:S.at,who:whoList,cap:resTxt,say:spoken?[[sp,spoken]]:[]};
      cut(title,[pn],finCh,{src:"wf:"+title+":"+sp,k:sp});
    },
    !needOk(c)
  ]);
}

// Infer coarse character archetype tags from people.json metadata (works for all 70+ existing & new characters).
function wTags(k){
  const q=P[k];if(!q)return [];
  const txt=((q.role||"")+" "+(q.v||"")).toLowerCase(),t=new Set();
  if(q.ri!=null||q.guest||/rival|racer|rider|freestyle|stunt|stand-up|works team|champion/.test(txt))t.add("racer");
  if(/mechanic|wrench|crew chief|fabricator|hull|shop|parts|machinist|builder|dealer|repair|carpenter|shaper|painter|scooter/.test(txt))t.add("wrench");
  if(/music|dj|beat|rap|singer|studio|label|headliner|producer|guitar|club|choir/.test(txt))t.add("music");
  if(/broadcast|camera|docuseries|press|host|radio|reporter|photo|film|stream|dispatch/.test(txt))t.add("press");
  if(/guide|water|dock|harbour|harbor|marina|inlet|lake|sea|boat|fish|sail|inspector|guard|dive|kayak|surf|ferry|reef/.test(txt))t.add("water");
  if(/bar|cafe|coffee|food|cook|taco|diner|restaurant|baker|chef|market|taverna|kitchen|grill|lángos/.test(txt))t.add("food");
  if(/sponsor|promoter|agent|manager|principal|freight|lawyer|founder|owner|boss/.test(txt))t.add("biz");
  if(/carpenter|shaper|painter|weaver|fabricator|guitar|scooter|judge|coach/.test(txt))t.add("craft");
  if(q.town||(!q.tour&&!q.trav))t.add("local");
  if(q.tour||q.trav)t.add("tour");
  return [...t];
}

// Anti-repetition deck picker: avoids anything in `recent` until the pool is exhausted.
function wPickFresh(pool,recent,maxKeep=10){
  if(!pool.length)return null;
  const unseen=pool.filter(x=>!recent.includes(x.id));
  const hit=pick(unseen.length?unseen:pool);
  const idx=recent.indexOf(hit.id);if(idx>=0)recent.splice(idx,1);
  recent.unshift(hit.id);if(recent.length>maxKeep)recent.length=maxKeep;
  return hit;
}

function wSlotName(){const s=slotId(S.sl);return s==="m"?"morning":s==="a"?"afternoon":s==="e"?"evening":"night"}
function wPlaceKind(at){const p=L[at];if(!p)return "street";const rs=arr(p.roles);
  if(rs.includes("pits")||p.venue)return "pits";
  if(rs.includes("bar")||rs.includes("party")||/bar|club|party/.test(p.kind||""))return "bar";
  if(rs.includes("water")||rs.includes("beach")||/dock|marina|water|beach|inlet/.test(p.kind||""))return "water";
  if(rs.includes("eat")||/cafe|food|eat|diner/.test(p.kind||""))return "eat";
  if(rs.includes("work")||/shop|garage|studio/.test(p.kind||""))return "shop";
  if(rs.includes("stay")||p.lodge)return "stay";
  return p.kind||"street";
}

// ---------- 1. Contextual Hangout Activities ----------
// Each hangout returns {label, sub?, cost?, en?, heart?, run(k)} when eligible for character k right now.
const HANGOUTS=[
  {id:"h_buoys",tags:["racer","water"],slot:["m","a"],
   ok:k=>S.en>=10,
   label:k=>"Run practice buoys with "+P[k].n,sub:"1 slot · Ride XP",
   scene:k=>`You and ${P[k].n} drop in side by side while the water is open. ${P[k].n} points at the outer marker and holds up two fingers — two hot laps, no backing out.`,
   ch:k=>[
     {t:"Push hard inside on turn one",tone:"bold",fx:{b:3,t:1,en:-10,xp:{ride:8},mem:"Pushed hard on a practice buoy session together"},r:"Salt hits your visor as you carve inside. "+P[k].n+" grins across the wake."},
     {t:"Match "+P[k].n+"'s rhythm and study the line",tone:"honest",fx:{b:4,t:3,en:-8,xp:{ride:5,flow:4},mem:"Studied buoy lines together on the water"},r:P[k].n+" nods at the exit speed — you picked up a tenth on the second buoy."},
     {t:"Make it a $50 friendly sprint",tone:"wild",need:{cash:50},cost:50,ok:()=>wCrimeOk()&&!shieldK(k,"betting"),
      odds:{base:.48,lvl:{ride:.09}},
      win:{fx:{cash:100,b:3,xp:{ride:8,charm:3},mem:"Beat them in a friendly practice sprint"},r:"You edge the exit buoy by half a hull. "+P[k].n+" pays up laughing."},
      lose:{fx:{b:4,t:2,xp:{ride:6},mem:"Lost a close practice sprint and took it well"},r:P[k].n+" takes you on the last turn and pockets the fifty with a grin."}}
   ]},
  {id:"h_wrench",tags:["wrench","racer","tour"],slot:["m","a","e"],
   ok:()=>S.en>=8,
   label:k=>"Dial in a setup with "+P[k].n,sub:"1 slot · Wrench XP",
   scene:k=>`${P[k].n} has the hood popped and a tray of plugs laid out on a shop rag. "Fresh eyes," ${P[k].n} says, nodding toward the impeller and trim tabs.`,
   ch:k=>[
     {t:"Get your hands dirty and tune the intake",tone:"honest",fx:{b:4,t:3,en:-8,xp:{wrench:8},wear:-6,mem:"Spent a slot wrenching together"},r:"Two hours of grease and quiet focus. The hull feels tighter already."},
     {t:"Ask how "+P[k].n+" reads rough water setup",tone:"sweet",fx:{b:3,t:4,en:-5,xp:{wrench:5,ride:3},mem:"Traded rough-water setup notes"},r:P[k].n+" sketches the trim angle in dust on the cowling — real paddock gold."},
     {t:"Crack jokes and hand over the cold drinks",tone:"funny",fx:{b:4,pmood:4,en:-4,xp:{charm:4},mem:"Kept the shop loose during a wrench session"},r:"Half the work gets done in half the time when nobody is tight."}
   ]},
  {id:"h_tape",tags:["racer","press","biz","tour"],slot:["a","e","n"],
   ok:()=>true,
   label:k=>"Break down race tape with "+P[k].n,sub:"1 slot · Ride & Flow",
   scene:k=>`You pull up onboard clips from recent motos on a cracked tablet with ${P[k].n}. The chop looks slower on a screen until you freeze-frame the holeshot.`,
   ch:k=>[
     {t:"Freeze-frame your own mistakes first",tone:"honest",fx:{b:3,t:4,xp:{ride:6,flow:3},mem:"Reviewed race footage honestly together"},r:P[k].n+" respects someone who doesn't blame the water."},
     {t:"Study how the rivals set up turn two",tone:"cool",fx:{b:3,t:2,xp:{ride:7},mem:"Scouted rival lines on race tape together"},r:"You spot a late apex nobody else is using. Worth two boat lengths."},
     {t:"Turn it into a highlight clip for your feed",tone:"bold",fx:{b:2,fol:350,xp:{charm:4,flow:3},mem:"Cut a quick paddock clip together"},r:"Thirty seconds of slow-mo spray and a sharp caption — the comments jump."}
   ]},
  {id:"h_coffee",tags:["local","food","press","biz","wrench","water","music","racer"],slot:["m","a"],
   ok:()=>S.cash>=8,
   label:k=>"Grab coffee & gossip with "+P[k].n,sub:"1 slot · $8",
   scene:k=>`Two paper cups on a sun-warmed rail in ${CITY0.n||"town"}. ${P[k].n} leans back and watches the street wake up, finally off the clock for twenty minutes.`,
   ch:k=>[
      {t:"Ask who really runs things in "+(CITY0.n||"this town"),tone:"cool",fx:{cash:-8,b:3,t:3,en:6,xp:{charm:5},mem:"Shared morning coffee and talked local politics"},r:P[k].n+" lowers {his:"+k+"} voice and gives you the map nobody prints."},
      {t:"Tell a story from an earlier stop on tour",tone:"funny",fx:{cash:-8,b:4,t:1,en:6,pmood:3,xp:{charm:6},mem:"Laughed over coffee swapping road stories"},r:P[k].n+" laughs hard enough to spill foam on the table."},
      {t:"Just sit in the sun and catch your breath",tone:"sweet",fx:{cash:-8,b:3,t:3,en:12,pmood:4,mem:"Had a quiet, easy coffee together"},r:"No hustle, no cameras. You both leave lighter."}
    ]},
  {id:"h_streetfood",tags:["local","food","music","racer","wrench","tour"],slot:["a","e","n"],
   ok:()=>S.cash>=18,
   label:k=>"Split local street food with "+P[k].n,sub:"1 slot · $18 · Energy",
   scene:k=>`${P[k].n} knows a window two blocks off the tourist strip where the grill never cools down. Smoke, lime, and greaseproof paper on the hood of a parked car.`,
   ch:k=>[
     {t:"Let "+P[k].n+" order for both of you",tone:"sweet",fx:{cash:-18,b:5,t:2,en:14,pmood:4,mem:"Let {him:"+k+"} pick the best local food spot"},r:P[k].n+" lights up — nobody ever lets {him:"+k+"} order without asking what's in it."},
     {t:"Challenge "+P[k].n+" on the hottest sauce on the counter",tone:"wild",fx:{cash:-18,b:4,en:10,pmood:5,xp:{fit:3,charm:3},mem:"Survived the hottest pepper sauce together"},r:"Eyes watering, laughing on the curb. Instant respect from the cook too."},
     {t:"Pay the tab and ask about home",tone:"honest",fx:{cash:-18,b:4,t:4,en:12,mem:"Opened up over late street food"},r:"The food opens a door — "+P[k].n+" tells you something {he:"+k+"} usually keeps tucked away."}
   ]},
  {id:"h_freestyle",tags:["music","press","local"],slot:["a","e","n"],
   ok:()=>S.en>=6,
   label:k=>"Trade hooks & beats with "+P[k].n,sub:"1 slot · Flow XP",
   scene:k=>`A portable speaker thumps a low bassline on the tailgate while ${P[k].n} nods on the two and four. "Don't overthink it," ${P[k].n} says. "Give me eight bars about the water."`,
   ch:k=>[
     {t:"Spit something raw off the top",tone:"bold",fx:{b:4,t:2,en:-6,xp:{flow:9},mrep:2,mem:"Freestyled together off a portable speaker"},r:"Two lines land cold and "+P[k].n+" hits rewind on the beat immediately."},
     {t:"Build the rhythm together and hum a hook",tone:"sweet",fx:{b:5,t:3,en:-5,xp:{flow:7,charm:3},mrep:1,mem:"Built a hook together out by the water"},r:"It's rough on a phone mic, but the groove sticks in your head all night."},
     {t:"Let "+P[k].n+" play {his:"+k+"} favorite local track",tone:"honest",fx:{b:4,t:4,pmood:5,xp:{flow:4},mem:"Shared favorite tracks on a quiet evening"},r:"You get the whole story behind the song — and a little more of who "+P[k].n+" is."}
   ]},
  {id:"h_workout",tags:["racer","water","tour","wrench"],slot:["m","a"],
   ok:()=>S.en>=12,
   label:k=>"Train & run the seawall with "+P[k].n,sub:"1 slot · Fit XP",
   scene:k=>`Heat already shimmering off the concrete. ${P[k].n} laces up and taps a stopwatch. "Three miles to the point and back — loser buys electrolyte water."`,
   ch:k=>[
     {t:"Set a brutal pace from the first mile",tone:"bold",fx:{b:3,en:-12,xp:{fit:9},mem:"Pushed each other hard on a seawall run"},r:"Lungs burning, sweat pouring — "+P[k].n+" matches your stride the last hundred yards."},
     {t:"Keep an easy conversational pace",tone:"honest",fx:{b:4,t:3,en:-8,pmood:3,xp:{fit:6,charm:2},mem:"Jogged the seawall and talked real life"},r:"Easy miles loosen tongues faster than a bar ever does."},
     {t:"Finish with a cold plunge off the dock",tone:"wild",fx:{b:5,en:-6,pmood:6,xp:{fit:5,flow:3},mem:"Jumped off the dock together after training"},r:"The water shocks the heat right out of both of you."}
   ]},
  {id:"h_dockwalk",tags:["local","water","press","music","racer","wrench","biz"],slot:["e","n"],
   ok:()=>true,
   label:k=>"Walk the quiet docks with "+P[k].n,sub:"1 slot · Bond & Trust",
   scene:k=>`The work lights buzz over black water and moored hulls knock gently against the pilings. ${P[k].n} slows down to match your step away from the paddock noise.`,
   ch:k=>[
     {t:"Ask what "+P[k].n+" really wants after this season",tone:"honest",fx:{b:4,t:5,pmood:3,mem:"Had a real late-night talk out on the docks"},r:"For a minute the armour drops. You remember why you like "+P[k].n+"."},
     {t:"Keep it light and tease about today's drama",tone:"funny",fx:{b:4,t:2,pmood:5,xp:{charm:4},mem:"Traded jokes walking the empty docks"},r:P[k].n+"'s laugh carries across the slips."},
     {t:"Close the distance and let the silence hang",heart:true,tone:"bold",ok:k=>wRomSafe(k),
      fx:{b:3,sp:6,pmood:4,mem:"Shared a charged quiet moment out on the docks"},r:P[k].n+" doesn't step back. The harbour lights blur a little."}
   ]},
  {id:"h_nightcap",tags:["bar","music","press","biz","racer","tour"],slot:["e","n"],
   ok:k=>wDrinkOk(k)&&S.cash>=22,
   label:k=>"Split a round at the back table with "+P[k].n,sub:"1 slot · $22",
   scene:k=>`Low neon, ice clinking, and a booth in the back corner where the crowd can't hear you. ${P[k].n} slides a coaster across the table.`,
   ch:k=>[
     {t:"Toast to surviving the week",tone:"funny",drink:true,fx:{cash:-22,b:4,t:2,pmood:5,xp:{charm:4},mem:"Split a late round in a back booth"},r:"Two glasses touch and the whole week's static drops off your shoulders."},
     {t:"Trade paddock secrets — one for one",tone:"cool",drink:true,fx:{cash:-22,b:3,t:4,xp:{charm:5},mem:"Traded paddock secrets over drinks"},r:P[k].n+" leans in over the table. Now you know who's bluffing before Sunday."},
     {t:"Lean in and keep the conversation just for two",heart:true,tone:"bold",drink:true,ok:k=>wRomSafe(k),
      fx:{cash:-22,b:3,sp:7,pmood:5,mem:"Stayed late together in the corner booth"},r:"The bar thins out and neither of you checks the time."}
   ]},
  {id:"h_sunset",tags:["local","water","racer","music","press","wrench","biz"],slot:["e"],
   ok:k=>wRomSafe(k)&&pp(k).b>=15,
   label:k=>"Catch the sunset away from everyone with "+P[k].n+" ♥",sub:"1 slot · Romance",heart:true,
   scene:k=>`The sky over ${CITY0.n||"the bay"} goes copper and violet. You find a quiet stretch of seawall with ${P[k].n} where nobody is holding a phone or a clipboard.`,
   ch:k=>[
     {t:"Tell "+P[k].n+" straight that you've been thinking about {him:"+k+"}",heart:true,tone:"honest",fx:{b:4,t:3,sp:8,pmood:5,mem:"Watched the sunset together and said what was real"},r:P[k].n+" holds your gaze a beat longer than usual — quiet and completely present."},
     {t:"Dare "+P[k].n+" to skip the paddock dinner and stay out",heart:true,tone:"wild",fx:{b:3,sp:9,pmood:6,xp:{charm:3},mem:"Ditched the crowd at sunset together"},r:"A quick grin, a glance back at the road, and "+P[k].n+" says yes."},
     {t:"Keep it warm and effortless",heart:true,tone:"sweet",fx:{b:5,t:4,sp:6,pmood:5,mem:"Had an easy golden-hour evening together"},r:"Shoulder to shoulder on the warm concrete until the first stars come out."}
   ]},
  {id:"h_photo",tags:["press","music","racer","biz"],slot:["m","a","e"],
   ok:()=>true,
   label:k=>"Shoot a quick dockside reel with "+P[k].n,sub:"1 slot · Followers",
   scene:k=>`${P[k].n} angles the lens against the water glare. "Thirty seconds, zero script — let people see the real paddock, not the brochure."`,
   ch:k=>[
     {t:"Keep it gritty and real — salt, tools, truth",tone:"honest",fx:{b:4,t:3,fol:550,xp:{charm:5},mem:"Shot a raw dockside clip together"},r:"It feels unpolished in the best way. Followers tick up fast."},
     {t:"Hype up "+P[k].n+" on camera instead of yourself",tone:"sweet",fx:{b:6,t:4,fol:300,xp:{charm:4},mem:"Put {him:"+k+"} in the spotlight on camera"},r:P[k].n+" tries to wave you off, smiling the whole time."},
     {t:"Call out the whole grid for Sunday",tone:"bold",fx:{b:2,fol:850,spm:2,xp:{flow:4},mem:"Dropped a bold call-out clip together"},r:"Instant noise in the paddock. Everybody's watching your lane now."}
   ]},
  {id:"h_startdrill",tags:["racer","wrench"],slot:["m","a"],
   ok:()=>S.en>=8,
   label:k=>"Practice rubber-band starts with "+P[k].n,sub:"1 slot · Holeshot edge",
   scene:k=>`${P[k].n} stands knee-deep holding your stern while the idle burbles against the beach. "Watch my hand, not the water. Breathe out, then pin it."`,
   ch:k=>[
     {t:"Nail five launches in a row",tone:"bold",fx:{b:4,t:2,en:-9,xp:{ride:7,fit:3},edge:{launch:.008},mem:"Drilled holeshot launches together"},r:"Every launch snaps cleaner than the last. Your start feels razor sharp."},
     {t:"Swap places and hold "+P[k].n+"'s ski too",tone:"sweet",fx:{b:5,t:4,en:-8,xp:{ride:4,fit:4},mem:"Held starts for each other in the shallows"},r:"Knee-deep in cold wash, trading grins between runs. Real teamwork."}
   ]},
  {id:"h_craft",tags:["craft","wrench"],slot:["m","a","e"],
   ok:()=>S.en>=6,
   label:k=>"Learn a trick of the trade from "+P[k].n,sub:"1 slot · Craft & Wrench",
   scene:k=>`${P[k].n} clears a corner of the bench and sets down two clean tools. "Most people rush this part," ${P[k].n} says. "Watch the hands, not the clock."`,
   ch:k=>[
     {t:"Follow "+P[k].n+"'s technique step by step",tone:"honest",fx:{b:5,t:4,en:-6,xp:{wrench:7,flow:4},wear:-5,mem:"Learned hands-on craft details at {his:"+k+"} bench"},r:"Slow work turns into real touch. "+P[k].n+" nods, genuinely impressed."},
     {t:"Bring your own twist and compare notes",tone:"bold",fx:{b:4,t:3,en:-6,xp:{wrench:5,charm:4},mem:"Traded craft techniques back and forth"},r:"A friendly argument over two ways to solve the same problem — both sharper after."}
   ]},
  {id:"h_weather",tags:["water","local","press"],slot:["m","a"],
   ok:()=>true,
   label:k=>"Scout the wind & chop with "+P[k].n,sub:"1 slot · Track edge",
   scene:k=>`You and ${P[k].n} lean on the rail studying the light bands and foam streaks across ${CITY0.n||"the water"}. ${P[k].n} points past the outer marker before a single flag twitches.`,
   ch:k=>[
     {t:"Memorize the clean pocket "+P[k].n+" points out",tone:"honest",fx:{b:4,t:4,xp:{ride:6},edge:{turn:.006},mem:"Scouted local wind and chop patterns together"},r:"Knowing where the chop softens before race day is pure gold."},
     {t:"Ask how locals read weather without an app",tone:"sweet",fx:{b:5,t:4,pmood:4,xp:{flow:4},mem:"Learned old-school local weather signs together"},r:P[k].n+" lights up explaining cloud edges, birds, and smell on the wind."}
   ]},
  {id:"h_diner",tags:["local","food","racer","wrench","tour"],slot:["e","n"],
   ok:()=>S.cash>=14,
   label:k=>"Late-night plate & stories with "+P[k].n,sub:"1 slot · $14 · Energy",
   scene:k=>`A glowing corner counter after the paddock clears out. ${P[k].n} slides a hot plate across the table and lets out a long breath. "Best hour of the day."`,
   ch:k=>[
     {t:"Trade your favorite road disaster stories",tone:"funny",fx:{cash:-14,b:5,t:2,en:14,pmood:5,xp:{charm:4},mem:"Traded road disaster stories over a late-night plate"},r:"By dessert you're both laughing hard enough the cook asks what happened."},
     {t:"Ask "+P[k].n+" about the life {he:"+k+"} had before all this",tone:"honest",fx:{cash:-14,b:4,t:5,en:12,pmood:3,mem:"Had a real late-night talk over hot food"},r:"Something honest slips out when the neon buzzes low and the street goes quiet."}
   ]},
  {id:"h_playlist",tags:["music","local","press","racer"],slot:["a","e","n"],
   ok:()=>true,
   label:k=>"Swap headphones & local sounds with "+P[k].n,sub:"1 slot · Flow & Mood",
   scene:k=>`${P[k].n} hands you one earbud on a quiet bench overlooking ${placeName(S.at)}. "You can't really know a stop until you hear what people play after midnight here."`,
   ch:k=>[
     {t:"Soak in the track and break down the drums",tone:"honest",fx:{b:5,t:3,pmood:5,xp:{flow:7},mrep:1,mem:"Swapped headphones and local tracks together"},r:"Fresh percussion hits your head immediately — you hum it walking away."},
     {t:"Play one of your own rough Miami demos back",tone:"bold",ok:()=>!!((S.mus&&arr(S.mus.tracks).length)||S.mrep>0),fx:{b:4,t:4,pmood:4,xp:{flow:6,charm:4},mrep:2,mem:"Shared a rough Miami demo on shared headphones"},r:P[k].n+" sits straight up at the hook. 'Wait — run that back.'"}
   ]},
  {id:"h_recovery",tags:["water","craft","local","racer","tour"],slot:["m","a","e"],
   ok:()=>true,
   label:k=>"Take a slow breather & stretch with "+P[k].n,sub:"1 slot · Recovery",
   scene:k=>`Away from the generators and clipboards, ${P[k].n} drops onto a warm seawall step and rolls out tired shoulders. "Ten quiet minutes saves a whole weekend."`,
   ch:k=>[
     {t:"Work through forearm & shoulder mobility together",tone:"honest",fx:{b:4,t:3,en:12,pmood:5,xp:{fit:5},mem:"Took a recovery stretch away from paddock noise"},r:"The tight knots in your wrists unlock before you even notice."},
     {t:"Sit quiet, close your eyes, and recharge",tone:"sweet",fx:{b:3,t:3,en:16,pmood:6,mem:"Shared a quiet breather off the clock"},r:"No talking needed — you both stand up feeling brand new."}
   ]},
  {id:"h_sparring",tags:["racer","biz","tour"],slot:["a","e"],
   ok:()=>true,
   label:k=>"Talk paddock chess & rivals with "+P[k].n,sub:"1 slot · Strategy",
   scene:k=>`${P[k].n} sketches the current points spread on a paper napkin with a borrowed pen. "Speed gets you to turn one," ${P[k].n} says. "Reading heads wins the season."`,
   ch:k=>[
     {t:"Map out who is cracking under pressure this week",tone:"cool",fx:{b:4,t:4,xp:{ride:4,charm:5},spm:1,mem:"Mapped out season points and paddock pressure together"},r:"Seeing the whole board makes Sunday's start feel two seconds slower."},
     {t:"Talk straight about your own pressure",tone:"honest",fx:{b:5,t:5,pmood:5,xp:{flow:4},mem:"Talked honestly about season pressure"},r:P[k].n+" gives a quiet nod. 'Admitting it keeps you sharp.'"}
   ]}
];

function wHangoutsFor(k){
  const q=P[k];if(!q||!S)return [];
  const p=pp(k),st=standK(k);if(st<0)return [];
  const tags=wTags(k),sl=slotId(S.sl),ws=wState();
  const seen=ws.h[k]||(ws.h[k]=[]);
  const cand=HANGOUTS.filter(h=>{
    if(h.slot&&!h.slot.includes(sl))return false;
    if(h.heart&&!wRomSafe(k))return false;
    if(h.ok&&!h.ok(k))return false;
    if(h.tags&&!h.tags.some(tg=>tags.includes(tg)))return false;
    return true;
  });
  if(!cand.length)return [];
  // Prefer unseen hangouts, pick up to 2 varied activities (at most 1 romantic)
  const fresh=cand.filter(h=>!seen.includes(h.id));
  const pool=fresh.length>=2?fresh:[...fresh,...cand.filter(h=>seen.includes(h.id))];
  const chosen=[];
  for(const h of pool){
    if(chosen.length>=2)break;
    if(h.heart&&chosen.some(x=>x.heart))continue;
    chosen.push(h);
  }
  return chosen;
}

function runHangout(k,h){
  // Asking someone to spend time with you is a favour, and can be refused as any push can (conseq.js HOOK.resist): the
  // refusal plays in place of the hangout.
  if(HOOK.resist(k,"favour"))return;
  const ws=wState(),seen=ws.h[k]||(ws.h[k]=[]);
  const idx=seen.indexOf(h.id);if(idx>=0)seen.splice(idx,1);
  seen.unshift(h.id);if(seen.length>6)seen.length=6;
  const p=pp(k);meet(k);p.cx=S.dn;
  const who=[[k,p.mood]];
  const rawCh=h.ch(k).filter(c=>!c.ok||c.ok(k));
  const ch=wChoices(k,rawCh,P[k].n,who,[k]);
  cut(P[k].n,[{bg:S.at,who,cap:h.scene(k)}],ch.length?ch:[["Go on",()=>afterScene(1)]],{src:"wh:"+h.id+":"+k,k});
}

// ---------- 2. Multi-Character Group Scenes ----------
// Automatically surfaces when 2+ characters share your current location.
const GROUPS=[
  {id:"g_secret_glance",pri:11,
   ok:(a,b)=>{
     const ca=typeof claimK==="function"?claimK(a):claimOf(a),cb=typeof claimK==="function"?claimK(b):claimOf(b);
     return (ca&&!cb&&wRomSafe(b)&&pp(b).sp>=20)||(cb&&!ca&&wRomSafe(a)&&pp(a).sp>=20);
   },
   label:(a,b)=>`Electric room: ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>{
     const ca=typeof claimK==="function"?claimK(a):claimOf(a);
     const part=ca?a:b,crush=ca?b:a;
     return `${P[part].n} is right beside you, hand resting on the rail — and twenty feet away ${P[crush].n} catches your eye and holds it a full second too long.`;
   },
   ch:(a,b)=>{
     const ca=typeof claimK==="function"?claimK(a):claimOf(a);
     const part=ca?a:b,crush=ca?b:a;
     return [
       {t:"Stay locked in on "+P[part].n+" and shut the room out",tone:"honest",
        fx:{bk:{[part]:4},tk:{[part]:3},jlk:{[part]:-8},spk:{[crush]:-2},memk:{[part]:"Stayed completely locked in on "+P[part].n+" with others watching",[crush]:"Kept your eyes on "+P[part].n+" instead of looking back"}},
        r:P[part].n+" notices immediately and leans a little closer. "+P[crush].n+" looks away with a faint half-smile."},
       {t:"Hold "+P[crush].n+"'s gaze a beat too long",heart:true,tone:"bold",ok:()=>wRomSafe(crush),
        fx:{spk:{[crush]:6},bk:{[crush]:2},jlk:{[part]:8},memk:{[crush]:"Held a charged look across the room while "+P[part].n+" stood right there",[part]:"Caught you looking a beat too long at "+P[crush].n}},
        r:"Nobody says a word, yet the temperature in the room jumps five degrees."},
       {t:"Pull both into an easy joke before the silence gets loud",tone:"funny",odds:{base:.55,lvl:{charm:.08}},
        win:{fx:{bk:{[part]:3,[crush]:2},xp:{charm:6},memk:{[part]:"Kept a tight room relaxed with easy charm",[crush]:"Handled an electric moment smoothly"}},r:"You bridge the air without dropping a beat — though "+P[crush].n+" still smirks when "+P[part].n+" turns away."},
        lose:{fx:{jlk:{[part]:6},pmood:-2,memk:{[part]:"Noticed you acting stiff around "+P[crush].n,[crush]:"Clocked the tension between you and "+P[part].n}},r:"The joke lands half a beat flat. "+P[part].n+"'s jaw tightens just enough for you to catch it."}}
     ];
   }},
  {id:"g_triangle",pri:10,
   ok:(a,b)=>{const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);return wRomSafe(a)&&wRomSafe(b)&&(clm(a)||pp(a).sp>=20)&&(clm(b)||pp(b).sp>=20)},
   label:(a,b)=>`Caught between ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are standing three feet apart when you walk up. Both of them look at you at the exact same second, and the air goes noticeably tighter.`,
   ch:(a,b)=>[
     {t:"Give "+P[a].n+" your full attention",tone:"bold",fx:{bk:{[a]:4,[b]:-1},spk:{[a]:5},jlk:{[b]:6},memk:{[a]:"Chose {his:"+a+"} side when "+P[b].n+" was right there",[b]:"Focused on "+P[a].n+" in front of {him:"+b+"}"}},r:P[a].n+" smiles slow. "+P[b].n+" checks {his:"+b+"} phone like {he:"+b+"} suddenly has somewhere to be."},
     {t:"Give "+P[b].n+" your full attention",tone:"bold",fx:{bk:{[b]:4,[a]:-1},spk:{[b]:5},jlk:{[a]:6},memk:{[b]:"Chose {his:"+b+"} side when "+P[a].n+" was right there",[a]:"Focused on "+P[b].n+" in front of {him:"+a+"}"}},r:P[b].n+" warms right up while "+P[a].n+" goes quiet."},
     {t:"Play it smooth and pull both into the same joke",tone:"funny",odds:{base:.55,lvl:{charm:.08}},
      win:{fx:{bk:{[a]:3,[b]:3},spk:{[a]:3,[b]:3},xp:{charm:6},memk:{[a]:"Smooth-talked a tense moment with "+P[b].n,[b]:"Kept things charming with "+P[a].n+" around"}},r:"Somehow you disarm both of them. Neither one backs off, though."},
      lose:{fx:{jlk:{[a]:4,[b]:4},pmood:-2,memk:{[a]:"Tried to play both sides with "+P[b].n,[b]:"Noticed you playing both sides with "+P[a].n}},r:"They share one dry look that says they both know exactly what you're doing."}}
   ]},
  {id:"g_public_claim",pri:9,
   ok:(a,b)=>{
     const pa=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8;
     const pb=romOk(b)&&pp(b).st>=2&&pp(b).st!==4&&pp(b).st!==8;
     return (pa&&!pb)||(pb&&!pa);
   },
   label:(a,b)=>{
     const part=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8?a:b;
     return `Out in the open with ${P[part].n}`;
   },
   scene:(a,b)=>{
     const part=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8?a:b,wit=part===a?b:a;
     return `${P[wit].n} clocks you and ${P[part].n} standing close near the edge of ${placeName(S.at)} and raises an eyebrow: "Didn't know you two were a package deal now."`;
   },
   ch:(a,b)=>{
     const part=romOk(a)&&pp(a).st>=2&&pp(a).st!==4&&pp(a).st!==8?a:b,wit=part===a?b:a;
     const hid=!!pp(part).hid;
     return [
       {t:"Own it openly in front of "+P[wit].n,tone:"bold",
        fx:hid
          ?{bk:{[part]:2,[wit]:2},tk:{[part]:-2},spk:{[part]:4},fol:250,memk:{[part]:"Claimed {him:"+part+"} openly even though {he:"+part+"} prefers keeping quiet",[wit]:"Confirmed you and "+P[part].n+" are together"}}
          :{bk:{[part]:5,[wit]:2},tk:{[part]:4},spk:{[part]:4},jlk:{},fol:300,jlall:6,memk:{[part]:"Claimed {him:"+part+"} proudly in front of "+P[wit].n,[wit]:"Saw you claim "+P[part].n+" openly"}},
        r:hid?P[part].n+" blinks, caught between a flush and a warning glance, while "+P[wit].n+" grins.":"No hesitation. "+P[part].n+" lights up as "+P[wit].n+(wDrinkOk(wit)?" raises a glass to both of you.":" nods warmly to both of you.")},
       {t:"Keep it smooth and give nothing away",tone:"cool",
        fx:hid
          ?{bk:{[part]:4},tk:{[part]:5},spk:{[part]:3},memk:{[part]:"Protected your privacy smoothly around "+P[wit].n}}
          :{bk:{[part]:1,[wit]:2},xp:{charm:4},memk:{[part]:"Kept things low-key around "+P[wit].n}},
        r:hid?P[part].n+" brushes your wrist gratefully once "+P[wit].n+" looks away.":P[wit].n+" chuckles and drops it, though "+P[part].n+" studies your face for a second."}
     ];
   }},
  {id:"g_wingman",pri:8,
   ok:(a,b)=>{
     const tied=!!((P[a].ties&&P[a].ties[b])||(P[b].ties&&P[b].ties[a]));
     if(!tied)return false;
     return (wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20))||(wRomSafe(a)&&(pp(a).sp>=15||pp(a).b>=20));
   },
   label:(a,b)=>{
     const target=wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20)?b:a,wing=target===a?b:a;
     return `${P[wing].n} puts ${P[target].n} on the spot`;
   },
   scene:(a,b)=>{
     const target=wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20)?b:a,wing=target===a?b:a;
     const hint=wToneHint(target);
     return `${P[wing].n} smirks as you walk up to ${P[target].n}: "Speak of the devil — ${P[target].n} was just pretending not to ask where you were." ${hint?"("+P[target].n+" "+hint.toLowerCase()+".)":""}`;
   },
   ch:(a,b)=>{
     const target=wRomSafe(b)&&(pp(b).sp>=15||pp(b).b>=20)?b:a,wing=target===a?b:a;
     const favTone=arr(P[target].tones&&P[target].tones.love)[0]||"bold";
     return [
       {t:"Match "+P[target].n+"'s energy and turn up the heat",heart:true,tone:favTone,ok:()=>wRomSafe(target),
        fx:{bk:{[target]:4,[wing]:2},spk:{[target]:6},pmood:4,xp:{charm:5},memk:{[target]:"Turned "+P[wing].n+"'s teasing into real sparks",[wing]:"Handled the setup with "+P[target].n+" like a pro"}},
        r:P[target].n+" fails completely to hide a grin while "+P[wing].n+" backs away laughing."},
       {t:"Turn the teasing right back onto "+P[wing].n,tone:"funny",
        fx:{bk:{[target]:3,[wing]:4},tk:{[target]:2},pmood:4,xp:{charm:5},memk:{[target]:"Saved {him:"+target+"} from "+P[wing].n+"'s teasing",[wing]:"Traded sharp banter together"}},
        r:P[target].n+" gives you a grateful look as "+P[wing].n+" throws up both hands."}
     ];
   }},
  {id:"g_rival",pri:9,
   ok:(a,b)=>(P[a].ri!=null||P[b].ri!=null),
   label:(a,b)=>`Step into ${P[a].n} & ${P[b].n}'s argument`,
   scene:(a,b)=>{const r1=P[a].ri!=null?a:b,o1=r1===a?b:a;
     return `${P[r1].n} is dissecting the last moto's water conditions while ${P[o1].n} listens with arms crossed. The second you walk in, ${P[r1].n} flicks a chin your way: "Ask the privateer."`},
   ch:(a,b)=>{const r1=P[a].ri!=null?a:b,o1=r1===a?b:a;return[
     {t:"Talk back and back your own riding",tone:"bold",fx:{respect:{[r1]:4},grudge:{[r1]:3},bk:{[o1]:3},xp:{charm:4},memk:{[r1]:"Stood your ground in front of "+P[o1].n,[o1]:"Held your own trading fire with "+P[r1].n}},r:"The paddock goes half a beat quieter. "+P[r1].n+" actually looks amused."},
     {t:"Agree with "+P[o1].n+" and read the chop",tone:"honest",fx:{bk:{[o1]:5,[r1]:2},tk:{[o1]:3},respect:{[r1]:3},xp:{ride:4},memk:{[o1]:"Backed {his:"+o1+"} read of the water",[r1]:"Talked real water sense with "+P[o1].n}},r:"Real talk beats ego — even "+P[r1].n+" gives a short nod."},
     {t:"Laugh it off and buy the table a round",tone:"funny",drink:true,cost:20,need:{cash:20},ok:()=>wDrinkOk(a)&&wDrinkOk(b),fx:{bk:{[a]:3,[b]:3},pmood:4,xp:{charm:5},memk:{[a]:"Defused paddock tension with a round",[b]:"Bought a round when things got sharp"}},r:"Twenty bucks buys a truce — at least until the next starting band."}
   ]}},
  {id:"g_ties",pri:7,
   ok:(a,b)=>!!((P[a].ties&&P[a].ties[b])||(P[b].ties&&P[b].ties[a])),
   label:(a,b)=>`Join ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are deep in a half-finished conversation that goes back years. When they spot you, ${P[a].n} waves you into the circle.`,
   ch:(a,b)=>[
     {t:"Listen closely and ask the sharp follow-up",tone:"honest",fx:{bk:{[a]:3,[b]:3},tk:{[a]:3,[b]:3},xp:{charm:5},memk:{[a]:"Hung out together with "+P[b].n,[b]:"Hung out together with "+P[a].n}},r:"Both of them open up a notch. Good company pays off twice."},
     {t:"Back "+P[a].n+"'s side of the story",tone:"sweet",fx:{bk:{[a]:5,[b]:1},tk:{[a]:3},memk:{[a]:"Had {his:"+a+"} back in front of "+P[b].n,[b]:"Sided with "+P[a].n+" in a friendly debate"}},r:P[a].n+" grins like {he:"+a+"} won a trophy. "+P[b].n+" rolls {his:"+b+"} eyes good-naturedly."},
     {t:"Pitch an idea that gets both of them talking",tone:"wild",fx:{bk:{[a]:3,[b]:4},pmood:4,xp:{flow:4,charm:3},memk:{[a]:"Sparked a lively brainstorm with "+P[b].n,[b]:"Sparked a lively brainstorm with "+P[a].n}},r:"Half an hour disappears before anybody checks the clock."}
   ]},
  {id:"g_wager",pri:5,
   ok:(a,b)=>wCrimeOk()&&!shieldK(a,"betting")&&!shieldK(b,"betting")&&S.cash>=25,
   label:(a,b)=>`Jump in on ${P[a].n} & ${P[b].n}'s side bet`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are arguing over who's fastest through the inside sweeper on Sunday — twenty-five bucks already folded on the rail.`,
   ch:(a,b)=>[
     {t:"Put $25 on yourself to set the fastest split",tone:"bold",cost:25,need:{cash:25},
      odds:{base:.45,lvl:{ride:.09}},
      win:{fx:{cash:60,bk:{[a]:3,[b]:3},xp:{charm:4,ride:3},memk:{[a]:"Cashed a confident paddock wager",[b]:"Backed yourself in a paddock bet"}},r:"Confidence pays. Both of them watch you walk away shaking their heads."},
      lose:{fx:{bk:{[a]:4,[b]:4},pmood:2,memk:{[a]:"Took a paddock bet loss like a sport",[b]:"Paid up clean on a side bet"}},r:"Easy come, easy go — and both of them like that you put skin in the game."}},
     {t:"Stay out of the money and call the real dark horse",tone:"cool",fx:{bk:{[a]:3,[b]:3},tk:{[a]:2,[b]:2},xp:{ride:4},memk:{[a]:"Talked race odds with "+P[b].n,[b]:"Talked race odds with "+P[a].n}},r:"They both pause and admit you might have the sharpest eye in the pits."}
   ]},
  {id:"g_hang",pri:4,
   ok:()=>true,
   label:(a,b)=>`Hang with ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are killing time at ${placeName(S.at)} in the ${wSlotName()} lull. One chair is still open between them.`,
   ch:(a,b)=>[
     {t:"Pull up a chair and trade stories from the road",tone:"funny",fx:{bk:{[a]:3,[b]:3},pmood:5,en:4,xp:{charm:4},memk:{[a]:"Swapped road stories with "+P[b].n,[b]:"Swapped road stories with "+P[a].n}},r:"Easy laughs and zero pressure. The paddock feels a little more like home."},
     {t:"Ask both for honest advice on your next move",tone:"honest",fx:{bk:{[a]:3,[b]:3},tk:{[a]:3,[b]:3},xp:{flow:3,ride:3},memk:{[a]:"Asked for honest advice alongside "+P[b].n,[b]:"Traded real advice alongside "+P[a].n}},r:"Two different perspectives, and the truth sits right between them."},
     {t:"Snap a quick group clip for the feed",tone:"bold",fx:{bk:{[a]:2,[b]:2},fol:400,xp:{charm:3},memk:{[a]:"Shot a quick paddock clip with "+P[b].n,[b]:"Shot a quick paddock clip with "+P[a].n}},r:"Fans love seeing the behind-the-scenes crew."}
   ]},
  {id:"g_local_tour",pri:8,
   ok:(a,b)=>{const ta=wTags(a),tb=wTags(b);return (ta.includes("local")&&tb.includes("tour"))||(tb.includes("local")&&ta.includes("tour"))},
   label:(a,b)=>`Bridge ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are trading friendly jabs about how ${CITY0.n||"this stop"} compares to the rest of the world tour. Both look over to make you the tiebreaker.`,
   ch:(a,b)=>[
     {t:"Back the local water and earn serious respect",tone:"honest",fx:{bk:{[a]:4,[b]:3},tk:{[a]:3,[b]:2},pmood:4,xp:{charm:5},memk:{[a]:"Defended local water pride alongside "+P[b].n,[b]:"Traded tour-versus-local banter with "+P[a].n}},r:"Both of them laugh — nothing bonds a paddock faster than honest water talk."},
     {t:"Tell them both that Miami still wins on heat",tone:"funny",fx:{bk:{[a]:3,[b]:4},pmood:5,xp:{charm:5},memk:{[a]:"Bragged about Miami heat with "+P[b].n,[b]:"Laughed over hometown bragging rights with "+P[a].n}},r:"Instant groans and grins all round. The ice breaks completely."}
   ]},
  {id:"g_shop_huddle",pri:7,
   ok:(a,b)=>{const ta=wTags(a),tb=wTags(b);return (ta.includes("wrench")||ta.includes("craft"))&&(tb.includes("wrench")||tb.includes("racer")||tb.includes("craft"))},
   label:(a,b)=>`Tech huddle with ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`${P[a].n} and ${P[b].n} are hunched over a spare impeller blade arguing pitch angle in the ${wSlotName()} glare. They wave you over for a third pair of eyes.`,
   ch:(a,b)=>[
     {t:"Diagnose the cavitation mark together",tone:"honest",fx:{bk:{[a]:4,[b]:4},tk:{[a]:3,[b]:3},xp:{wrench:6,ride:4},wear:-5,memk:{[a]:"Broke down impeller setup with "+P[b].n,[b]:"Broke down impeller setup with "+P[a].n}},r:"Three heads find the tiny burr in five minutes. Real paddock craft."},
     {t:"Pitch a bold trim tweak for rough water",tone:"bold",fx:{bk:{[a]:3,[b]:3},xp:{wrench:5,flow:3},edge:{turn:.005},memk:{[a]:"Pitched a bold rough-water trim tweak with "+P[b].n,[b]:"Pitched a bold rough-water trim tweak with "+P[a].n}},r:"Both pause, exchange a glance, and admit it might actually shave half a second."}
   ]},
  {id:"g_music_cypher",pri:8,
   ok:(a,b)=>{const ta=wTags(a),tb=wTags(b);return ta.includes("music")||tb.includes("music")},
   label:(a,b)=>`Late-shift jam with ${P[a].n} & ${P[b].n}`,
   scene:(a,b)=>`Someone starts tapping a rhythm on an upturned cooler while ${P[a].n} and ${P[b].n} trade lines over a low groove. They point straight at you for the next four bars.`,
   ch:(a,b)=>[
     {t:"Jump right in on the beat",tone:"bold",fx:{bk:{[a]:5,[b]:5},pmood:6,xp:{flow:8,charm:3},mrep:2,memk:{[a]:"Jammed spontaneously with "+P[b].n,[b]:"Jammed spontaneously with "+P[a].n}},r:"The pocket locks in tight — by the hook, half the rail is nodding along."},
     {t:"Keep the rhythm steady and hype both of them up",tone:"sweet",fx:{bk:{[a]:5,[b]:5},tk:{[a]:3,[b]:3},pmood:5,xp:{flow:5,charm:5},memk:{[a]:"Hyped up an impromptu session with "+P[b].n,[b]:"Hyped up an impromptu session with "+P[a].n}},r:"Pure joy, zero ego. One of those tour nights you never forget."}
   ]}
];

function wPickGroup(at){
  const here=HOOK.present(at).filter(k=>P[k]&&standK(k)>=0);
  if(here.length<2)return null;
  const ws=wState();
  if(ws.day!==S.dn){ws.day=S.dn;ws.gn={}}
  // Build candidate pairs, prioritizing unseen-today pairs & richer scenes
  let best=null,bestScore=-1;
  for(let i=0;i<here.length;i++)for(let j=i+1;j<here.length;j++){
    const a=here[i],b=here[j],pk=[a,b].sort().join("|");
    if(ws.gn[pk])continue;
    for(const g of GROUPS){
      if(!g.ok(a,b))continue;
      const seen=(ws.g[pk]||[]).includes(g.id)?-4:0;
      const score=g.pri+seen+(pp(a).met?1:0)+(pp(b).met?1:0);
      if(score>bestScore){bestScore=score;best={a,b,pk,g}}
    }
  }
  return best;
}

function runGroup(pickG){
  const {a,b,pk,g}=pickG,ws=wState();
  ws.gn[pk]=1;
  const list=ws.g[pk]||(ws.g[pk]=[]);
  const idx=list.indexOf(g.id);if(idx>=0)list.splice(idx,1);
  list.unshift(g.id);if(list.length>4)list.length=4;
  meet(a);meet(b);pp(a).cx=S.dn;pp(b).cx=S.dn;
  const who=[[a,pp(a).mood],[b,pp(b).mood]];
  const ch=wChoices(a,g.ch(a,b),P[a].n+" & "+P[b].n,who,[a,b]);
  cut(P[a].n+" & "+P[b].n,[{bg:S.at,who,cap:g.scene(a,b)}],
    ch.length?ch:[["Go on",()=>afterScene(1)]],{src:"wg:"+g.id+":"+pk,k:a});
}

// ---------- 3. "Work the Room / Meet the Crowd" Dynamic Encounters ----------
const EXPLORE=[
  {id:"e_unmet",onlyUnmet:true,
   run:k=>{
     const q=P[k];meet(k);
     const at=HOOK.where(k),whereTxt=at&&L[at]?"Usually spotted around "+L[at].n+".":"Moving around "+(CITY0.n||"town")+" this week.";
     const ch=choices(k,[
       {t:"Introduce yourself and shake hands",tone:"honest",fx:{b:4,t:3,xp:{charm:4},mem:"Met naturally while walking around "+(CITY0.n||"town")},r:"You trade names and numbers. Another real face in "+(CITY0.n||"town")+"."},
       {t:"Crack a quick joke about the water here",tone:"funny",fx:{b:5,pmood:3,xp:{charm:5},mem:"Made a fast first impression with a joke"},r:q.n+" laughs and tells you where to find them later."}
     ],q.n,()=>afterScene(1));
     cut("New Face · "+q.n,[{bg:S.at,who:[[k,"flat"]],cap:`You cross paths with ${q.n} — ${q.role||"a familiar face around the docks"}. ${whereTxt}`}],ch,{src:"we:meet:"+k,k});
   }},
  {id:"e_fan",title:"Young Fan on the Rail",
   cap:()=>`A kid wearing a sun-faded cap spots your plate number on your gear bag at ${placeName(S.at)} and holds out a permanent marker.`,
   ch:()=>[
     {t:"Sign the cap and let them sit on the ski",tone:"sweet",fx:{fol:650,pmood:6,spm:2,xp:{charm:4}},r:"The kid's parents film the whole thing. Best press money can't buy."},
     {t:"Give a quick fist bump and a riding tip",tone:"cool",fx:{fol:300,pmood:3,xp:{charm:3}},r:"Short, real, and classy. The kid walks away grinning."}
   ]},
  {id:"e_parts",title:"Back-of-the-Truck Parts",
   cap:()=>`A retired mechanic from two tents over opens a weathered toolbox. "Got a matched set of reeds and fresh gaskets I don't need. Fifty bucks cash."`,
   ch:()=>[
     {t:"Check them over and buy the lot",cost:50,need:{cash:50},fx:{wear:-15,xp:{wrench:6},edge:{turn:.006}},r:"Genuine race-grade stock. Your ski is going to thank you."},
     {t:"Pass, but trade setup stories for twenty minutes",fx:{xp:{wrench:5},pmood:3},r:"Free knowledge beats cheap parts anyway."}
   ]},
  {id:"e_chop",title:"Reading the Wind Shift",
   cap:()=>`Standing by the edge of ${CITY0.n||"the water"}, you watch the afternoon breeze turn fifteen degrees and stack chop along the outside buoy line.`,
   ch:()=>[
     {t:"Time the sets and log the rhythm in your head",fx:{xp:{ride:7,flow:3},edge:{turn:.005}},r:"When the cross-chop builds tomorrow, you'll already know where the clean pocket is."},
     {t:"Film a 20-second water-read clip for your followers",fx:{fol:450,xp:{charm:4}},r:"Riders and fans alike love real track notes."}
   ]},
  {id:"e_busker",title:"Dockside Groove",
   cap:()=>`Someone is testing a battered drum machine and a nylon-string guitar under a shaded awning just off ${placeName(S.at)}. The pocket is surprisingly nasty.`,
   ch:()=>[
     {t:"Drop $10 in the case and ride the groove for a minute",cost:10,need:{cash:10},fx:{xp:{flow:8},mrep:2,pmood:6},r:"You walk away with a fresh cadence stuck in your teeth."},
     {t:"Sit on the curb and soak it in",fx:{en:8,pmood:5,xp:{flow:4}},r:"Best free breather you've had all week."}
   ]},
  {id:"e_rumor",title:"Paddock Whisper",
   cap:()=>`Two crew members near the fuel jugs don't notice you behind the trailer. They're talking loud about who's running a tired impeller heading into Sunday.`,
   ch:()=>[
     {t:"Keep quiet and tuck the intel away",fx:{xp:{ride:4,charm:3},edge:{launch:.005}},r:"Knowing who's nursing hardware changes how you play turn one."},
     {t:"Step out and casually say hello",fx:{pmood:3,xp:{charm:6}},r:"Both of them freeze, laugh awkwardly, and suddenly treat you like an insider."}
   ]},
  {id:"e_localmeal",title:"Off-Menu Lunch",
   cap:()=>`An old-timer running a folding grill near ${placeName(S.at)} waves you over. "You look like you raced hungry. Sit down before it's gone."`,
   ch:()=>[
     {t:"Drop $15 and eat like royalty",cost:15,need:{cash:15},fx:{en:18,pmood:6},r:"Best fifteen dollars spent all trip. Your shoulders drop two inches."},
     {t:"Grab a quick skewer on the move",cost:6,need:{cash:6},fx:{en:10,pmood:3},r:"Hot, salty, fast — right back into the day."}
   ]},
  {id:"e_sponsor",title:"Scout in Sunglasses",
   cap:()=>`A brand rep with a sleek lanyard watches you walk past ${placeName(S.at)} and asks how your season is tracking so far.`,
   ch:()=>[
     {t:"Pitch your story cleanly — speed, music, no fluff",tone:"bold",odds:{base:.5,lvl:{charm:.08,flow:.05}},
      win:{fx:{spm:4,fol:400,xp:{charm:6}},r:"They take your card and actually put it in their front pocket."},
      lose:{fx:{spm:1,xp:{charm:3}},r:"Polite nod — you're on their radar now, at least."}},
     {t:"Keep it humble and point to the water",tone:"honest",fx:{spm:3,pmood:3,xp:{charm:4}},r:"No hard sell. Sometimes letting the ski talk lands harder."}
   ]},
  {id:"e_stretch",title:"Empty Stretch of Sand",
   cap:()=>`You find a quiet gap between two trailers where the ${wSlotName()} air is cool and nobody needs anything from you for thirty minutes.`,
   ch:()=>[
     {t:"Do mobility drills and shake out your forearms",fx:{en:6,xp:{fit:7},pmood:4},r:"Pump-arm won't catch you late in Moto 2 if you stay ahead of it."},
     {t:"Close your eyes and reset your head",fx:{en:14,pmood:5},r:"The noise fades out. You're sharp again."}
   ]}
];

// Town-specific exploration vignettes so every stop on the calendar has its own pulse.
const TOWN_EXPLORE={
  mia:[
    {id:"te_mia_bay",title:"Biscayne Glass",cap:()=>"Early heat rises off the causeway while a pod of tarpon rolls right under the seawall pilings.",
     ch:()=>[{t:"Watch the tide shift and clear your head",tone:"sweet",fx:{en:10,pmood:6},r:"Salt air and home water — reminds you why you started riding."},
            {t:"Sprint two light intervals down the pier",tone:"bold",fx:{en:-6,xp:{fit:7},pmood:3},r:"Forearms warm, lungs open, ready for Bay 7."}]},
    {id:"te_mia_beat",title:"Trunk Bass on the Strip",cap:()=>"Two blocks from the water, a parked hatchback shakes the palm fronds with a raw Miami bass loop.",
     ch:()=>[{t:"Nod to the producer and catch the tempo",tone:"cool",fx:{xp:{flow:7},mrep:1,pmood:4},r:"He raises two fingers off the wheel and turns the low end up."},
            {t:"Keep moving with the groove stuck in your head",fx:{pmood:4,xp:{flow:4}},r:"Already humming a hook before you hit the corner."}]}
  ],
  doh:[
    {id:"te_doh_spice",title:"Cardamom & Cedar",cap:()=>"In the shaded market lanes, open sacks of cardamom and dried lime scent the air while lanterns flicker awake.",
     ch:()=>[{t:"Grab a paper cup of hot spiced karak",cost:3,need:{cash:3},tone:"sweet",fx:{en:10,pmood:6},r:"Sweet, hot, and strong enough to erase jet lag in three sips."},
            {t:"Watch the dhow masts sway past the alley arch",fx:{pmood:5,xp:{flow:4}},r:"Old wood framed against glass towers — Doha sits in two centuries at once."}]},
    {id:"te_doh_rebound",title:"Basin Rebound",cap:()=>"Along the stone quay wall, you spot exactly how wake pulses rebound off the masonry on lap three.",
     ch:()=>[{t:"Time the rebound interval with your watch",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Now you know the exact second the cross-chop flattens out."},
            {t:"Film a quick water-read note for your feed",tone:"bold",fx:{fol:450,xp:{charm:4}},r:"Technical clips always draw sharp eyes from the paddock."}]}
  ],
  pat:[
    {id:"te_pat_garland",title:"Marigold & Diesel",cap:()=>"Fresh marigold garlands hang on every longtail bow along Jomtien while scooters hum past under tangled cables.",
     ch:()=>[{t:"Pick up a small jasmine garland for your trailer",cost:4,need:{cash:4},tone:"sweet",fx:{pmood:6,en:4},r:"Even Rory smiles when you hang it off the canopy pole."},
            {t:"Watch the local fishermen launch straight into the swell",fx:{xp:{ride:6},edge:{launch:.005}},r:"Zero hesitation, clean bow lift — pure coastal mastery."}]} ,
    {id:"te_pat_mango",title:"Sweet Sticky Rice",cap:()=>"A cart under a bare bulb slices golden mangoes at blinding speed beside steaming baskets of sweet coconut rice.",
     ch:()=>[{t:"Grab a box for $5 and refuel properly",cost:5,need:{cash:5},tone:"sweet",fx:{en:16,pmood:5},r:"Best five-dollar recovery meal on the entire world calendar."},
            {t:"Chat with the vendor and learn two Thai words",tone:"honest",fx:{pmood:5,xp:{charm:5}},r:"She laughs and corrects your tone twice until you nail it."}]}
  ],
  cay:[
    {id:"te_cay_iron",title:"Blowhole Spray",cap:()=>"Salt plumes shoot fifteen feet out of black ironshore rock as long cobalt rollers hit East End.",
     ch:()=>[{t:"Time the swell period across the reef ledge",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Every eighth set runs heavier — priceless intel for the island lap."},
            {t:"Stand in the cool salt mist and grin",tone:"wild",fx:{pmood:6,en:6},r:"Salt dries on your cheeks in seconds while the trade wind roars."}]},
    {id:"te_cay_patty",title:"Gas-Station Patties",cap:()=>"A tiny counter tucked behind the fuel pumps slides flaky hot beef patties straight out of a tin warmer.",
     ch:()=>[{t:"Buy two patties and a cold ginger beer",cost:8,need:{cash:8},tone:"sweet",fx:{en:16,pmood:5},r:"Spicy, flaky, blazing hot — real island fuel."},
            {t:"Swap island-lap gossip with the locals waiting in line",tone:"funny",fx:{xp:{charm:6},pmood:4},r:"Half the line remembers Captain Deroy winning in the eighties."}]}
  ],
  dab:[
    {id:"te_dab_sand",title:"Hard-Packed Track",cap:()=>"Tide pulls back leaving a wide bronze highway of hard sand where old stock cars once ran flat out.",
     ch:()=>[{t:"Jog a brisk half-mile along the surf line",tone:"bold",fx:{en:-6,xp:{fit:8},pmood:4},r:"Legs burn clean in sea air — ready to wrestle Atlantic chop."},
            {t:"Watch the shore break stack up by the pilings",fx:{xp:{ride:6},edge:{launch:.005}},r:"You spot a clean pocket twenty yards north of the start flags."}]} ,
    {id:"te_dab_juke",title:"River Jukebox",cap:()=>"Warm bass and steel guitar drift off a weathered wooden deck over the Halifax River while mullet jump below.",
     ch:()=>[{t:"Drop $4 in the jukebox and pick a classic",cost:4,need:{cash:4},tone:"funny",fx:{pmood:6,xp:{flow:5}},r:"Three old-timers on the rail raise their cups in approval."},
            {t:"Lean on the rail and watch the sunset turn coral",fx:{en:10,pmood:5},r:"Old Florida slows your pulse down better than anything."}]}
  ],
  olb:[
    {id:"te_olb_ferry",title:"Ferry Horn",cap:()=>"A towering white ferry backs smoothly into the quay, its low brass horn echoing off pink granite hills.",
     ch:()=>[{t:"Study how its propeller wash bends across the race course",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Tricky cross-current lasts six minutes after every arrival — logged."},
            {t:"Order a crisp counter espresso while it docks",cost:4,need:{cash:4},tone:"cool",fx:{en:10,pmood:5},r:"Three sips standing at marble — sharpens your eyes instantly."}]} ,
    {id:"te_olb_gelato",title:"Granite Square Dusk",cap:()=>"String lights wink on over granite cobbles as families stroll the main street before late Sardinian dinner.",
     ch:()=>[{t:"Grab lemon-basil gelato and soak in the street",cost:6,need:{cash:6},tone:"sweet",fx:{en:10,pmood:6},r:"Cold citrus cuts right through a full day of salt glare."},
            {t:"Capture a golden-hour reel of the old harbour",tone:"bold",fx:{fol:550,xp:{charm:4}},r:"Sardinia light does all the heavy lifting — views surge."}]}
  ],
  gyr:[
    {id:"te_gyr_storm",title:"Plains Thunderhead",cap:()=>"Over the flat sunflower fields, an anvil cloud climbs miles high while the quarry lake stays eerie green glass.",
     ch:()=>[{t:"Watch the pressure shift ripple across the water",tone:"honest",fx:{xp:{ride:6,flow:4},edge:{launch:.005}},r:"Pre-storm wind gusts hit from the poplars first — good to know."},
            {t:"Grab hot garlic lángos before the first raindrops land",cost:5,need:{cash:5},tone:"sweet",fx:{en:15,pmood:6},r:"Warm dough, crisp edges, thunder rolling soft across the plains."}]} ,
    {id:"te_gyr_baroque",title:"Cobbles & Bells",cap:()=>"Evening bells roll off the cathedral hill across pastel baroque balconies and quiet riverside cafes.",
     ch:()=>[{t:"Walk the stone confluence and reset your focus",tone:"sweet",fx:{en:10,pmood:6},r:"Two green rivers meeting quietly under steel — clears every doubt."},
            {t:"Trade jokes with a group of Hungarian race fans",tone:"funny",fx:{fol:400,xp:{charm:6},pmood:4},r:"They know every rider's plate number by heart and ask for a selfie."}]}
  ],
  tob:[
    {id:"te_tob_mist",title:"Caldera Echo",cap:()=>"Morning mist clings to Batak saddle roofs while distant singing from a hillside choir drifts straight across the lake.",
     ch:()=>[{t:"Stand on the grassy bank and listen until the mist parts",tone:"sweet",fx:{en:12,pmood:7,xp:{flow:4}},r:"Nine hundred metres up, the whole tour noise melts away."},
            {t:"Test your breathing in the cool highland air",tone:"honest",fx:{xp:{fit:7},en:4},r:"Deep steady inhales help your lungs adjust before afternoon motos."}]} ,
    {id:"te_tob_coffee",title:"Highland Roast",cap:()=>"A roadside roaster turns dark Sumatran beans over wood embers, filling the shore road with rich smoky aroma.",
     ch:()=>[{t:"Buy a hot black cup and chat with the roaster",cost:4,need:{cash:4},tone:"honest",fx:{en:14,pmood:5,xp:{charm:4}},r:"Earthy, bright, volcanic — strongest coffee on the tour calendar."},
            {t:"Tuck a small bag of beans into your gear pack",cost:12,need:{cash:12},tone:"sweet",fx:{pmood:6,en:6},r:"Chela is going to love these back in Miami."}]}
  ],
  hav:[
    {id:"te_hav_canyon",title:"Copper Mesas",cap:()=>"Red desert rock catches the late sun while tuned hulls echo off the canyon walls across the channel.",
     ch:()=>[{t:"Read the canyon crosswind funneling down the narrows",tone:"honest",fx:{xp:{ride:7},edge:{turn:.005}},r:"Finale week rewards the rider who respects afternoon gusts."},
            {t:"Take a quiet minute under the bridge arches",tone:"sweet",fx:{en:10,pmood:6},r:"Everything from Doha to here comes down to this desert lake."}]} ,
    {id:"te_hav_flake",title:"Channel Chrome",cap:()=>"Custom metal-flake hulls gleam down the gravel ramp like jewels under crisp Arizona sky.",
     ch:()=>[{t:"Swap stories with a veteran privateer cleaning his pump",tone:"honest",fx:{xp:{wrench:6,charm:4},pmood:4},r:"Twenty seasons of desert tricks handed over in ten easy minutes."},
            {t:"Post a finale-week teaser from the water's edge",tone:"bold",fx:{fol:750,pmood:4},r:"Every fan you built all year lights up your feed."}]}
  ]
};

function runExplore(){
  const ws=wState();
  // 48% chance to surface an unmet character currently in town (makes the world feel huge & discoverable!)
  const unmet=Object.keys(P).filter(k=>P[k]&&HOOK.inTown(k)&&(!S.pp[k]||!S.pp[k].met)&&!P[k].away&&P[k].town!=="cameo");
  if(unmet.length&&r()<.48){
    const pickK=pick(unmet);
    return EXPLORE[0].run(pickK);
  }
  const cid=CITY0&&CITY0.c;
  const localPool=(cid&&TOWN_EXPLORE[cid])||[];
  const freshLocal=localPool.filter(x=>!ws.e.includes(x.id));
  const pool=freshLocal.length?freshLocal:[...localPool,...EXPLORE.slice(1)];
  const ev=wPickFresh(pool,ws.e,10);
  const ch=choices(null,ev.ch(),ev.title,()=>afterScene(1));
  cut(ev.title,[{bg:S.at,who:[],cap:ev.cap()}],ch.length?ch:[["Go on",()=>afterScene(1)]],{src:"we:"+ev.id});
}

// ---------- 4. Rich Living Place Flavor (replaces bare "a.label + '.'" on generic actions) ----------
const ACT_FLAVOR={
  pits:[
    "Fuel fumes, zip-ties, and torque wrenches clicking down the row.",
    "Someone fires a tuned hull two tents over and the whole paddock vibrates.",
    "Water drips off fresh hulls onto hot asphalt while crew chiefs check weather apps.",
    "White tents snapping in the breeze, numbers stenciled fresh on the bows."
  ],
  water:[
    "Light breaks across the chop in silver ribs; pelicans ride the thermal overhead.",
    "Warm spray hangs in the air and the tide tugs gently at the dock lines.",
    "You read the wind streaks across the channel while distant hulls hum past the markers.",
    "Salt air clears your head faster than anything on land."
  ],
  bar:[
    "Ice hits glass, bass hums low through the floorboards, and half the paddock is already loose.",
    "Neon reflects off the wet bar top while someone laughs too loud near the corner booth.",
    "Cold air inside, humid street outside, and a dozen half-told race stories floating past."
  ],
  eat:[
    "Steam off the counter, clinking mugs, and regulars arguing like old friends.",
    "Good smells cut right through the salt air; for twenty minutes nobody asks about points.",
    "Paper napkins, loud kitchen talk, and the kind of fuel that actually sticks."
  ],
  shop:[
    "Tools laid out clean on the bench, fans humming, grease under your fingernails.",
    "The quiet rhythm of the shop lets your brain catch up with your hands.",
    "Parts bins, spare cables, and the smell of fiberglass and two-stroke oil."
  ],
  stay:[
    "Curtains half-drawn against the glare, bag unpacked just enough to call it yours for a week.",
    "A quiet room, cold water from the tap, and a rare hour off the clock.",
    "Air conditioner humming steadily while the street softens outside."
  ],
  street:[
    "Heat, horn blasts, and the steady pulse of a town that has its own life beyond the buoys.",
    "Shade shifts across the pavement as locals move through the "+ "afternoon rhythm.",
    "You take the long way round and feel the place settle under your boots."
  ]
};

// ---------- 5. Room Arrival Call-Outs (0 slots — characters notice you walk in!) ----------
const ARRIVAL_SOLO=[
  {id:"ar_spot",cap:(k,pl)=>`${P[k].n} spots you stepping into ${pl} and raises a chin your way.`},
  {id:"ar_wave",cap:(k,pl)=>`You barely cross the threshold at ${pl} before ${P[k].n} calls your name from across the room.`},
  {id:"ar_lean",cap:(k,pl)=>HOOK.tok(`${P[k].n} leans off the rail at ${pl} as soon as {he:${k}} clocks you coming in.`,k)},
  {id:"ar_catch",cap:(k,pl)=>`${P[k].n} catches your eye in the ${wSlotName()} light at ${pl} and motions you over.`}
];
const ARRIVAL_DUO=[
  {id:"ad_break",cap:(a,b,pl)=>`${P[a].n} and ${P[b].n} break off mid-sentence as you walk into ${pl}.`,
   say:(a,b)=>`"Perfect timing — ${P[b].n} and I need a tiebreaker."`},
  {id:"ad_grin",cap:(a,b,pl)=>`${P[a].n} nudges ${P[b].n} the second you step into ${pl}.`,
   say:()=>`"Look who finally showed up. Thought you were hiding from the water."`},
  {id:"ad_chair",cap:(a,b,pl)=>`${P[a].n} kicks out an open chair next to ${P[b].n} at ${pl}.`,
   say:()=>`"Pull up for two minutes — we were just talking about this week's grid."`}
];

function wTryArrival(force=false){
  if(!S||!L[S.at]||HOOK.isOpen())return false;
  if(!force&&(S.se1===now()||r()>=.58))return false;
  const here=(HOOK.present(S.at)||[]).filter(k=>P[k]&&standK(k)>=0);
  if(!here.length)return false;
  const ws=wState();
  const arrSeen=ws.arr||(ws.arr=[]);
  S.se1=now();
  const pl=L[S.at].n||placeName(S.at);
  // 0a. Electric love-triangle arrival when 2+ romantic flames share the room!
  const flames=here.filter(k=>wRomSafe(k)&&((typeof claimK==="function"?claimK(k):claimOf(k))||pp(k).sp>=20));
  if(flames.length>=2){
    const a=flames[0],b=flames[1],who=[[a,pp(a).mood],[b,pp(b).mood]],grp=wPickGroup(S.at);
    const ch=[
      ["Walk over to "+P[a].n,()=>talkTo(a)],
      ["Walk over to "+P[b].n,()=>talkTo(b)]
    ];
    if(grp)ch.unshift([grp.g.label(grp.a,grp.b)+" · 1 slot",()=>runGroup(grp)]);
    ch.push(["Play it cool and keep moving",0]);
    cut(P[a].n+" & "+P[b].n,[{bg:S.at,who,cap:`You step into ${pl} and stop half a beat — ${P[a].n} and ${P[b].n} are both here, and both catch sight of you at once.`,say:[[a,`"Well. Small town."`]]}],ch,{src:"wa:tri:"+a+":"+b,k:a});
    return true;
  }
  // 0b. Charged romantic or tense jealousy arrival with a partner/crush
  const tense=here.find(k=>romOk(k)&&(pp(k).jl>=25||pp(k).st===8)&&!arrSeen.includes("rt:"+k));
  if(tense){
    arrSeen.unshift("rt:"+tense);if(arrSeen.length>8)arrSeen.length=8;
    const p=pp(tense),say=p.st===8?`"Didn't expect to run into you here. Got two minutes?"`:`"You've been busy lately. We should talk."`;
    const ch=[
      ["Clear the air with "+P[tense].n+" · 1 slot",()=>runClearAir(tense)],
      ["Walk over & talk to "+P[tense].n,()=>talkTo(tense)]
    ];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(tense)>0)){
      ch.push(["Answer in your own words",()=>{meet(tense);p.cx=S.dn;HOOK.talk(tense,{seed:say})}]);
    }
    ch.push(["Not right now",()=>{if(typeof jlAdd==="function")jlAdd(tense,4)}]);
    cut(P[tense].n,[{bg:S.at,who:[[tense,"cold"]],cap:HOOK.tok(`${P[tense].n} clocks you walking into ${pl}. The smile doesn't quite reach {his:${tense}} eyes.`,tense),say:[[tense,say]]}],ch,{src:"wa:tense:"+tense,k:tense});
    return true;
  }
  const sparkHit=here.find(k=>wRomSafe(k)&&(pp(k).st>=2||pp(k).sp>=35)&&!arrSeen.includes("rs:"+k));
  if(sparkHit&&r()<.6){
    arrSeen.unshift("rs:"+sparkHit);if(arrSeen.length>8)arrSeen.length=8;
    const p=pp(sparkHit),say=wVoiceLine(sparkHit,"flirt");
    const ch=[];
    if(wRelDateOk(sparkHit))ch.push(["Slip away with "+P[sparkHit].n+" ♥ · 1 slot",()=>runRelDate(sparkHit)]);
    ch.push(["Walk over & talk to "+P[sparkHit].n,()=>talkTo(sparkHit)]);
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(sparkHit)>0)){
      ch.push(["Answer in your own words",()=>{meet(sparkHit);p.cx=S.dn;HOOK.talk(sparkHit,{seed:say})}]);
    }
    ch.push([HOOK.tok("Hold {his:"+sparkHit+"} gaze and smile",sparkHit),()=>{meet(sparkHit);p.cx=S.dn;fxDo(sparkHit,{sp:3,b:1});log("You catch "+P[sparkHit].n+"'s eye across "+pl+".")}]);
    cut(P[sparkHit].n,[{bg:S.at,who:[[sparkHit,"up"]],cap:`${P[sparkHit].n} spots you the second you step into ${pl} and drifts straight out of the crowd toward you.`,say:[[sparkHit,say]]}],ch,{src:"wa:rom:"+sparkHit,k:sparkHit});
    return true;
  }
  // Two-character arrival call-out when 2+ characters are here
  if(here.length>=2&&r()<.45){
    const freshK=here.filter(k=>!arrSeen.includes("p:"+k));
    const pool=freshK.length>=2?freshK:here;
    const a=pick(pool),b=pick(here.filter(x=>x!==a));
    arrSeen.unshift("p:"+a);if(arrSeen.length>8)arrSeen.length=8;
    const tpl=wPickFresh(ARRIVAL_DUO,arrSeen,8);
    const line=tpl.say(a,b);
    const who=[[a,pp(a).mood],[b,pp(b).mood]];
    const grp=wPickGroup(S.at);
    const ch=[
      ["Jump into the banter",()=>{meet(a);meet(b);pp(a).cx=S.dn;pp(b).cx=S.dn;fxDo(a,{b:2});fxDo(b,{b:2});log("You trade a quick round of banter with "+P[a].n+" and "+P[b].n+".")}],
      ["Walk over & talk to "+P[a].n,()=>talkTo(a)]
    ];
    if(grp)ch.splice(1,0,[grp.g.label(grp.a,grp.b)+" · 1 slot",()=>runGroup(grp)]);
    ch.push(["Wave and keep moving",0]);
    cut(P[a].n+" & "+P[b].n,[{bg:S.at,who,cap:tpl.cap(a,b,pl),say:[[a,line]]}],ch,{src:"wa:duo:"+a+":"+b,k:a});
    return true;
  }
  // Single-character arrival call-out
  const freshK=here.filter(k=>!arrSeen.includes("p:"+k));
  const k=pick(freshK.length?freshK:here);
  arrSeen.unshift("p:"+k);if(arrSeen.length>8)arrSeen.length=8;
  const tpl=wPickFresh(ARRIVAL_SOLO,arrSeen,8);
  const p=pp(k),line=wVoiceLine(k,p.met?"listen":"greet");
  const ch=[
    ["Walk over & talk to "+P[k].n,()=>talkTo(k)]
  ];
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Answer in your own words",()=>{meet(k);p.cx=S.dn;HOOK.talk(k,{seed:line})}]);
  }
  ch.push(["Trade a quick word",()=>{meet(k);p.cx=S.dn;fxDo(k,{b:1,t:1});log("You catch up for a second with "+P[k].n+".")}]);
  ch.push(["Wave and keep moving",0]);
  cut(P[k].n,[{bg:S.at,who:[[k,p.mood]],cap:tpl.cap(k,pl),say:[[k,line]]}],ch,{src:"wa:solo:"+k,k});
  return true;
}

// ---------- 6. Remote Phone Check-In (when a place is quiet) ----------
function wPickRemote(){
  if(!S)return null;
  const ws=wState(),rc=ws.rc||(ws.rc=[]);
  const cand=Object.keys(P).filter(k=>P[k]&&S.pp[k]&&S.pp[k].met&&standK(k)>=0&&HOOK.where(k)!==S.at&&(HOOK.inTown(k)||P[k].c==="tr"||P[k].c==="mia"));
  if(!cand.length)return null;
  const fresh=cand.filter(k=>!rc.includes(k));
  const pool=fresh.length?fresh:cand;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  pool.sort((a,b)=>{
    const sa=(clm(a)?30:0)+(P[a].ri!=null?15:0)+pp(a).b;
    const sb=(clm(b)?30:0)+(P[b].ri!=null?15:0)+pp(b).b;
    return sb-sa;
  });
  return pool[0]||null;
}

function runRemoteCheckIn(k){
  if(!P[k])return;
  // Someone who is not speaking to you lets it ring out: only the ways back are offered (conseq.js).
  if(HOOK.lockOf(k))return lockedPhone(k,"call");
  const ws=wState(),rc=ws.rc||(ws.rc=[]);
  const idx=rc.indexOf(k);if(idx>=0)rc.splice(idx,1);
  rc.unshift(k);if(rc.length>5)rc.length=5;
  const p=pp(k),q=P[k];meet(k);p.cx=S.dn;
  // A call is time given, as listening is: it thaws a cold mood to down, so someone far away is never stuck cold.
  if(p.mood==="cold")p.mood="down";
  const where=HOOK.where(k),atTxt=where&&L[where]?" over at "+L[where].n:" across town";
  const opener=wVoiceLine(k,"greet");
  const who=[[k,p.mood]];
  const ch=wChoices(k,[
    {t:"Catch up and see what's moving"+atTxt,tone:"honest",fx:{b:3,t:2,pmood:3,xp:{charm:4},mem:"Called to check in while across town"},r:"A quick voice on the line makes the whole stop feel less lonely."},
    {t:"Tease "+q.n+" and trade today's paddock gossip",tone:"funny",fx:{b:4,pmood:4,xp:{charm:5},mem:"Traded laughs on a quick phone check-in"},r:q.n+" laughs down the line — good energy carried straight through the speaker."}
  ],"Call · "+q.n,who,[k],{remote:true});
  cut("Call · "+q.n,[{kind:"phone",who,say:[[k,opener]]}],ch,{src:"wrc:"+k,k});
}

// ---------- 7. After-Hours 1v1 Grudge Races (playable 3D drag & buoy duels via HOOK.ride) ----------
const GRUDGE_TAUNTS=[
  {id:"gt_dock",cap:(k,pl)=>`${P[k].n} idles a tuned hull beside the dark pilings at ${pl}, water slapping the bow under a single amber lamp.`,
   say:k=>P[k].ri!=null?`"No race director, no cameras. Just you, me, and a thousand feet of black water."`:`"Water's glass after dark. Let's see if that ski actually moves."`},
  {id:"gt_bet",cap:(k,pl)=>HOOK.tok(`Down past the quiet end of ${pl}, ${P[k].n} pulls a lanyard onto {his:${k}} wrist and points out past the channel marker.`,k),
   say:k=>P[k].ri!=null?`"Everybody talks loud in the pits. Put your ski in the water right now."`:`"Two markers out and back, winner takes the bragging rights. You in?"`},
  {id:"gt_lamp",cap:(k,pl)=>`${P[k].n} revs twice at the edge of ${pl} — a low two-stroke bark that makes three locals look up from the rail.`,
   say:()=>`"Still got gas in the tank, or are you saving it all for Sunday?"`}
];

function wIsGrudgeRacer(k){
  const q=P[k];if(!q||stage(k)<0)return false;
  if(q.ri!=null||q.guest)return true;
  const tags=wTags(k);
  return tags.includes("racer");
}
function wGrudgeOk(){
  if(!S||S.over||S.impound||S.en<12)return false;
  const sl=slotId(S.sl);if(sl!=="e"&&sl!=="n")return false;
  return wState().grDay!==S.dn;
}
function wGrudgeOpp(at){
  if(!wGrudgeOk())return null;
  const here=(HOOK.present(at)||[]).filter(wIsGrudgeRacer);
  const inT=Object.keys(P).filter(k=>HOOK.inTown(k)&&wIsGrudgeRacer(k));
  const pool=here.length?here:inT;
  if(!pool.length)return null;
  pool.sort((a,b)=>{
    const sa=(P[a].ri!=null?30:0)+(P[a].guest?18:0)+(here.includes(a)?12:0)+(S.pp[a]&&S.pp[a].met?6:0);
    const sb=(P[b].ri!=null?30:0)+(P[b].guest?18:0)+(here.includes(b)?12:0)+(S.pp[b]&&S.pp[b].met?6:0);
    return sb-sa;
  });
  return pool[0]||null;
}

function wGrudgeFinish(k,cfg,rep){
  const q=P[k],p=pp(k),ws=wState();
  if(!rep||rep.quit){
    const taunt=P[k].ri!=null?"\"Backed off the line? Remember that on Sunday.\"":"\"Cold feet? Offer's still open next time.\"";
    return cut("After-Hours · "+q.n,[{bg:S.at,who:[[k,p.mood]],cap:"You throttle back to the dock before the drop.",say:[[k,taunt]]}],[["Go on",0]],{src:"wgr:quit:"+k,k});
  }
  ws.grDay=S.dn;
  const won=typeof rideWon==="function"?rideWon(rep):!!rep.win;
  // conseq.js hears the result through this: a win can end a lockout or settle a demand.
  if(HOOK.onGrudge)HOOK.onGrudge(k,won);
  const g=S.grudge||(S.grudge={w:0,l:0,streak:0,last:null});
  const enCost=lvl("fit")>=3?8:12;
  S.en=cl(S.en-enCost);
  S.wear=cl((S.wear||0)+(cfg.rough?6:4));
  let heatHit=false;
  if(cfg.stake>0&&wCrimeOk()&&r()<cfg.heatChance){
    heatHit=true;
    if(typeof crime==="function")crime(cfg.heat);else S.heat=cl((S.heat||0)+cfg.heat);
  }
  if(won){
    const ridePerk=lvl("ride")>=3;
    const winCash=cfg.stake>0?(ridePerk?Math.round(cfg.winCash*1.15/10)*10:cfg.winCash):0;
    const respGain=(cfg.resp||4)+(ridePerk?2:0);
    g.w++;g.streak=(g.streak||0)+1;g.last={k,won:1,mode:cfg.mode,stake:cfg.stake,leg:S.leg};
    S.adr=Math.max(S.adr||0,2);
    const fx={b:4,fol:cfg.fol,xp:{ride:cfg.xp,flow:3},pmood:5,mem:"Beat "+q.n+" in an after-hours "+cfg.name.toLowerCase()};
    if(cfg.stake>0)fx.cash=winCash;
    if(cfg.edge)fx.edge=cfg.edge;
    if(q.ri!=null){fx.respect={[k]:respGain};fx.grudge={[k]:cfg.stake>=400?4:2}}
    fxDo(k,fx);
    const line=q.ri!=null
      ?"\"Alright. You got that one. Don't expect the same lane on Sunday.\""
      :"\"Damn — that hull hooks up hard in the dark. Respect.\"";
    const cap=(cfg.stake>0?`You edge ${q.n} at the marker and pocket ${$$(winCash-cfg.stake)} profit${ridePerk?" (Ride 3+ side-bet bonus)":""}.`:`You shut ${q.n} down cleanly across the dark water.`)+(heatHit?" Blue lights sweep the seawall as you kill the motor — time to vanish!":"");
    log("After-hours grudge win over "+q.n+(cfg.stake?" (+"+$$(winCash-cfg.stake)+")":"")+"!");
    const ch=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      ch.push(["Talk trash / Reply in your own words",()=>HOOK.talk(k,{seed:line,owe:1})]);
    }
    ch.push(["Go on",()=>afterScene(1)]);
    cut("Grudge Win · "+q.n,[{bg:S.at,who:[[k,"down"]],cap,say:[[k,line]]}],ch,{src:"wgr:win:"+k,k});
  }else{
    g.l++;g.streak=0;g.last={k,won:0,mode:cfg.mode,stake:cfg.stake,leg:S.leg};
    const fx={b:2,xp:{ride:Math.round(cfg.xp*.6)},pmood:-2,mem:"Lost a tight after-hours "+cfg.name.toLowerCase()+" to "+q.n};
    if(q.ri!=null)fx.grudge={[k]:cfg.stake>=400?6:3};
    fxDo(k,fx);
    const line=q.ri!=null
      ?"\"Too slow off the buoy. Better bring more than that this weekend.\""
      :"\"Got you by half a hull! Run it back whenever you want.\"";
    const cap=(cfg.stake>0?`${q.n} takes you at the line and collects the ${$$(cfg.stake)} pot.`:`${q.n} noses ahead right at the final marker.`)+(heatHit?" Distant sirens echo across the bay — everyone scatters fast.":"");
    log("Lost an after-hours grudge race to "+q.n+(cfg.stake?" (-"+$$(cfg.stake)+")":"")+".");
    const ch=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      ch.push(["Reply in your own words",()=>HOOK.talk(k,{seed:line,owe:1})]);
    }
    ch.push(["Go on",()=>afterScene(1)]);
    cut("Grudge Loss · "+q.n,[{bg:S.at,who:[[k,"up"]],cap,say:[[k,line]]}],ch,{src:"wgr:loss:"+k,k});
  }
}

function runGrudgeRace(k){
  if(!P[k])return;
  const q=P[k],p=pp(k),ws=wState();
  const tpl=wPickFresh(GRUDGE_TAUNTS,ws.gr||(ws.gr=[]),4);
  const pl=L[S.at]?L[S.at].n:placeName(S.at);
  const canBet=wCrimeOk()&&!shieldK(k,"betting");
  const rideNote=lvl("ride")>=3&&canBet?" · Ride 3+ side-bet bonus active":"";
  const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:null;
  const launch=cfg=>{
    meet(k);p.cx=S.dn;
    if(cfg.stake>0)S.cash-=cfg.stake;
    const spec={mode:cfg.mode,vs:k,level:cfg.level||1,night:true};
    if(curSite)spec.site=curSite;
    if(cfg.laps)spec.laps=cfg.laps;
    if(cfg.rough)spec.rough=true;
    HOOK.ride(spec,rep=>{
      if((!rep||rep.quit)&&cfg.stake>0)S.cash+=cfg.stake;
      wGrudgeFinish(k,cfg,rep);
    });
  };
  const ch=[
    ["Pride Run · 1,000 ft Drag",()=>launch({name:"Pride Drag",mode:"drag",level:1,stake:0,winCash:0,fol:400,xp:15,resp:4,heat:0,heatChance:0,edge:{launch:.005}})]
  ];
  if(canBet){
    ch.push(["Side Pot · 1v1 Buoy Duel · $150",()=>launch({name:"Buoy Duel",mode:"duel",laps:1,level:1,stake:150,winCash:300,fol:650,xp:18,resp:4,heat:10,heatChance:.25}),S.cash<150]);
    ch.push(["High Stakes · Rough Water · $400",()=>launch({name:"Rough-Water Grudge",mode:"duel",laps:2,rough:true,level:2,stake:400,winCash:850,fol:1200,xp:22,resp:6,heat:18,heatChance:.45,edge:{turn:.008}}),S.cash<400]);
  }
  ch.push(["Walk away",0]);
  cut("After-Hours Grudge · "+q.n,[{bg:S.at,who:[[k,p.mood]],cap:tpl.cap(k,pl)+rideNote,say:[[k,tpl.say(k)]]}],ch,{src:"wgr:open:"+k,k});
}

// ---------- 8. Dynamic Relationship Moves, Milestones, Proactive Texting & Dossier ----------
const REL_SPOTS={
  mia:"the moonlit Biscayne pier",doh:"the lantern-lit corniche walk",pat:"the quiet headland above Jomtien",
  cay:"the warm reef deck",dab:"the empty north surf pier",olb:"a granite terrace over Olbia harbour",
  gyr:"the quiet river footbridge",tob:"the misty caldera overlook",hav:"the warm sandstone cove under the bridge"
};
const wRelSpot=()=>REL_SPOTS[S&&S.c]||"a quiet stretch away from the paddock";

function wRelDateOk(k){
  if(!S||!P[k]||!wRomSafe(k))return false;
  const p=pp(k);if(p.st===4||p.st===8)return false;
  if(!HOOK.heartOk(k,{heart:true,gate:"ask"}))return false;
  // Slipping away is a deep move: it is not offered while it would be refused (conseq.js).
  if(HOOK.resist(k,"deep",1))return false;
  if(!["a","e","n"].includes(slotId(S.sl)))return false;
  const ws=wState(),rd=ws.rdDay||(ws.rdDay={});
  return rd[k]!==S.dn;
}
function runRelDate(k){
  if(!P[k])return;
  const q=P[k],p=pp(k),ws=wState(),rd=ws.rdDay||(ws.rdDay={});
  const spot=wRelSpot(),who=[[k,"up"]],other=wOtherClaim(k);
  const canKiss=HOOK.heartOk(k,{heart:true,limit:"kiss"});
  const canNight=HOOK.heartOk(k,{heart:true,limit:"night"});
  const raw=[
    {t:"Pull "+q.n+" close and talk with the masks off",heart:true,tone:"honest",
     fx:{b:5,t:5,sp:5,pmood:4,mem:"Slipped away to "+spot+" and talked for real"},
     r:q.n+" stays close in the "+wSlotName()+" air. Half the season's noise drops right away."}
  ];
  if(canKiss){
    raw.unshift({
      t:"Close the distance and kiss "+q.n,heart:true,tone:"bold",
      fx:{b:4,sp:7,pmood:5,mem:"Stole a quiet kiss at "+spot},
      r:"No crowd, no cameras — just "+q.n+"'s hand catching your jacket as you pull close."
    });
  }
  if(canNight){
    raw.push({
      t:"Ask "+q.n+" to stay the night",heart:true,tone:"bold",
      fx:{b:6,t:4,sp:8,pmood:6,mem:"Spent the night together after "+spot},
      r:q.n+" doesn't even hesitate. The walk back feels half as long."
    });
  }
  const ch=raw.map((c,idx)=>[
    c.t+" ♥",
    ()=>{
      rd[k]=S.dn;meet(k);p.cx=S.dn;
      wHeartSpend();
      if(c.tone)HOOK.tone(k,c.tone);
      const isNight=canNight&&idx===raw.length-1;
      const isKiss=canKiss&&idx===0;
      if(isNight&&HOOK.chosen)HOOK.chosen(k,{limit:"night"});
      if(p.st<2&&typeof setSt==="function")setSt(k,2);else if(p.st<2)p.st=2;
      p.dc=(p.dc||0)+1;
      fxDo(k,c.fx);
      if(isNight){FX.sleep(1,k,p);if(other)FX.secret(["*",42,"love"],k)}
      else if(isKiss&&other)FX.secret(["*",24,"love"],k);
      if(S.over)return;
      log(c.r);
      const spoken=wVoiceLine(k,"flirt");
      const fin=[];
      if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
        fin.push(["Reply in your own words",()=>HOOK.talk(k,{seed:spoken,owe:1})]);
      }
      fin.push(["Go on",()=>afterScene(1)]);
      const pn=isKiss?{kind:"kiss",bg:S.at,who,cap:c.r,say:[[k,spoken]]}:{bg:S.at,who,cap:c.r,say:[[k,spoken]]};
      cut(q.n,[pn],fin,{src:"wrd:"+k,k});
    }
  ]);
  ch.push(["Head back to the paddock",0]);
  cut("Slip Away · "+q.n,[{bg:S.at,who,cap:`Just you and ${q.n} out by ${spot}. The paddock lights look a mile off from here.`+(S.adr>0?" Your pulse is still humming from the water.":"")}],ch,{src:"wrd:open:"+k,k});
}

function wRelDefineStep(k){
  if(!S||!P[k]||!romOk(k))return null;
  if(!HOOK.heartOk(k,{heart:true}))return null;
  const p=pp(k),n=P[k].n;
  if(typeof limitNow==="function"&&limitNow().noNew&&!p.st)return null;
  if(p.st===1&&p.sp>=30&&p.b>=30)return {next:2,label:"Ask "+n+" to start seeing each other ♥"};
  if(p.st===2&&p.b>=48&&p.t>=38&&p.sp>=42)return {next:3,label:"Make it official with "+n+" ♥"};
  if(p.st===3&&p.b>=72&&p.t>=62&&p.sp>=52)return {next:5,label:"Tell "+n+" you're all in ♥"};
  return null;
}
function runRelDefine(k){
  const step=wRelDefineStep(k);if(!step||!P[k])return;
  const q=P[k],p=pp(k),who=[[k,"up"]],other=wOtherClaim(k);
  const finish=(newSt,excl,fx,capTxt,sayTxt)=>{
    meet(k);p.cx=S.dn;
    wHeartSpend();
    if(typeof setSt==="function")setSt(k,newSt);else p.st=newSt;
    if(excl!=null)p.excl=excl?1:0;
    fxDo(k,fx);
    if(other&&newSt>=3)FX.jlall(12,k);
    log(capTxt);
    const fin=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      fin.push(["Reply in your own words",()=>HOOK.talk(k,{seed:sayTxt,owe:1})]);
    }
    fin.push(["Go on",()=>afterScene(1)]);
    cut(q.n,[{bg:S.at,who,cap:capTxt,say:[[k,sayTxt]]}],fin,{src:"wdef:"+k+":"+newSt,k});
  };
  if(step.next===2){
    const ch=[
      ["Tell "+q.n+" you want to really see each other ♥",()=>finish(2,0,{b:5,t:4,sp:6,pmood:5,mem:"Started seeing each other for real"},"You and "+q.n+" stop pretending it's casual.",wVoiceLine(k,"flirt"))],
      ["Keep it light for now",0]
    ];
    return cut("What Are We? · "+q.n,[{bg:S.at,who,cap:HOOK.tok(`${q.n} catches the quiet between you and tilts {his:${k}} head. "We've been circling this all week. Say what you want."`,k)}],ch,{src:"wdef:open:"+k,k});
  }
  if(step.next===3){
    const ch=[
      ["Make it official & exclusive ♥",()=>finish(3,1,{b:7,t:8,sp:6,pmood:6,mem:"Made it official and exclusive together"},"You and "+q.n+" are officially together — and exclusive.",`"Good. Then I'm not sharing you with the paddock."`)],
      ["Together — no cage, just honest ♥",()=>finish(3,0,{b:5,t:4,sp:5,pmood:5,mem:"Became together on honest terms"},"You and "+q.n+" call it official, keeping it honest.",`"Fair. Just don't make me hear it from somebody else."`)],
      ["Not ready to put a label on it yet",0]
    ];
    return cut("Make It Official · "+q.n,[{bg:S.at,who,cap:`${q.n} looks straight at you, steady and unhurried. "If we're doing this through the whole season, tell me where we stand."`}],ch,{src:"wdef:open:"+k,k});
  }
  const ch=[
    ["Tell "+q.n+" you're all in — after Havasu too ♥",()=>finish(5,1,{b:8,t:8,sp:8,pmood:8,mem:"Went all in together beyond the season"},"You and "+q.n+" are all in.",`"Say that again when the flags drop at Havasu. Because I'm holding you to it."`)],
    ["Wait until the season settles",0]
  ];
  cut("All In · "+q.n,[{bg:S.at,who,cap:`The road has tested everything else, and ${q.n} is still right here. Neither of you has to guess anymore.`}],ch,{src:"wdef:open:"+k,k});
}

function wRelClearOk(k){
  if(!S||!P[k]||!romOk(k))return false;
  const p=pp(k),ws=wState(),ca=ws.caDay||(ws.caDay={});
  if(ca[k]===S.dn)return false;
  return (p.jl||0)>=20||p.st===8;
}
function runClearAir(k){
  if(!P[k])return;
  const q=P[k],p=pp(k),ws=wState(),ca=ws.caDay||(ws.caDay={});
  const onBreak=p.st===8,vol=q.style==="volatile",who=[[k,"cold"]];
  const raw=[
    {t:HOOK.tok("Look "+q.n+" in the eye and reassure {him:"+k+"}",k),tone:"honest",
     fx:p.t>=45?{b:4,t:3,jl:-20,pmood:3,mem:HOOK.tok("Cleared the air and reassured {him:"+k+"}",k)}:{b:2,jl:-10,mem:HOOK.tok("Tried to reassure {him:"+k+"} while trust was thin",k)},
     r:HOOK.tok(p.t>=45?q.n+" lets out a long breath — the wall comes down a notch.":q.n+" listens without interrupting, though {he:"+k+"} is still watching your actions.",k)},
    {t:HOOK.tok("Own what you got wrong, no excuses",k),tone:"sweet",
     fx:{b:3,t:6,jl:-18,pmood:2,mem:HOOK.tok("Owned your mistakes straight to {his:"+k+"} face",k)},
     r:"No spin, no alibis. "+q.n+" respects that more than a smooth answer."}
  ];
  if(lvl("charm")>=3){
    raw.unshift({
      t:"Talk it out smooth (Charm 3+)",tone:"funny",
      fx:{b:4,t:4,jl:-24,pmood:4,xp:{charm:4},mem:"Disarmed a tense moment with steady charm"},
      r:"Half the tension drains out before you finish the second sentence. "+q.n+" almost smiles."
    });
  }
  if(wRomSafe(k)&&!(typeof limitNow==="function"&&limitNow().restraint)&&HOOK.heartOk(k,{heart:true,limit:"kiss"})){
    raw.push({
      t:"Lean into the tension and turn the argument into heat",heart:true,tone:"bold",
      fx:vol?{b:4,sp:10,jl:-14,pmood:4,mem:"Turned a heated fight straight back into sparks"}:{b:2,sp:5,jl:-6,t:-1,mem:"Tried to kiss away an argument"},
      r:vol?"Sparks fly the second you stop apologising — "+q.n+" grabs your collar with a fierce grin.":"It softens the moment, though "+q.n+" makes you promise to finish the real talk."
    });
  }
  const ch=raw.map(c=>[
    c.t+(c.heart?" ♥":""),
    ()=>{
      ca[k]=S.dn;meet(k);p.cx=S.dn;
      if(c.heart)wHeartSpend();
      if(c.tone)HOOK.tone(k,c.tone);
      fxDo(k,c.fx);
      let cap=c.r;
      // Back together takes real trust, and nothing of yours out in the open that was kept from them.
      if(onBreak&&p.b>=38&&p.t>=45&&!S.sec.some(x=>x.out&&x.via&&!x.done&&x.k!==k&&(x.o===k||x.o==="*"))){
        if(typeof setSt==="function")setSt(k,3);else p.st=3;
        cap+=" You're back together.";
        log("You and "+q.n+" made up and are back together.");
      }
      if(S.over)return;
      log(cap);
      const spoken=wVoiceLine(k,c.heart?"flirt":"listen");
      const fin=[];
      if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
        fin.push(["Keep talking in your own words",()=>HOOK.talk(k,{seed:spoken,owe:1})]);
      }
      fin.push(["Go on",()=>afterScene(1)]);
      cut(q.n,[{bg:S.at,who:[[k,p.jl<20?"up":"flat"]],cap,say:[[k,spoken]]}],fin,{src:"wca:"+k,k});
    }
  ]);
  ch.push(["Give it space for now",0]);
  cut("Clear the Air · "+q.n,[{bg:S.at,who,cap:onBreak?`Things have been raw since the break, and ${q.n} finally stops walking long enough to hear you out.`:`You can feel the static coming off ${q.n} before either of you speaks. Better to face it now than let it blow up later.`}],ch,{src:"wca:open:"+k,k});
}

function wCanText(k){
  if(!S||!P[k]||!S.pp[k]||!S.pp[k].met)return false;
  // Someone who is not speaking to you can still be reached, for the ways back; someone done with you cannot be texted.
  if(HOOK.lockOf(k))return true;
  if(stage(k)<0)return false;
  const ws=wState(),tx=ws.txDay||(ws.txDay={});
  return tx[k]!==S.dn;
}
function runSendText(k){
  if(!P[k])return;
  // Someone who is not speaking to you leaves it on read: only the ways back are offered (conseq.js).
  if(HOOK.lockOf(k))return lockedPhone(k,"text");
  const q=P[k],p=pp(k),ws=wState(),tx=ws.txDay||(ws.txDay={});
  const canFlirt=wRomSafe(k),late=["e","n"].includes(slotId(S.sl)),at=HOOK.where(k);
  const send=(kind,fx,sayOut,noteTxt)=>{
    // A text is a push, and a flirt by text is a flirt: refused, it is left on read. It is no contact, nothing lands,
    // and it was still today's text.
    const res=HOOK.resist(k,kind==="flirt"?"flirt":"text",2);
    if(res){tx[k]=S.dn;
      cut("Text · "+q.n,[{kind:"phone",who:[[k,p.mood]],say:[["you",sayOut]],cap:"Left on read."}],[["Put phone away",0]],{src:"wtx:no:"+k,k});return}
    tx[k]=S.dn;meet(k);p.cx=S.dn;
    // The second push of its kind today is answered and lands nothing.
    if(res==null){if(kind==="flirt")wHeartSpend();fxDo(k,fx)}
    log(noteTxt);
    const reply=wVoiceLine(k,kind==="flirt"?"flirt":"listen");
    const fin=[];
    if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
      fin.push(["Keep texting in your own words",()=>HOOK.talk(k,{remote:true,seed:reply})]);
    }
    if(at&&L[at]&&at!==S.at){
      fin.push(["Go meet "+q.n+" at "+L[at].n,()=>{TAB="here";go(at)}]);
    }
    fin.push(["Put phone away",0]);
    cut("Text · "+q.n,[{kind:"phone",who:[[k,p.mood]],say:[["you",sayOut],[k,reply]]}],fin,{src:"wtx:"+k,k});
  };
  const ch=[];
  if(canFlirt){
    ch.push([
      (late?"Send a late-night flirt ♥":"Send a flirty text ♥"),
      ()=>send("flirt",{b:2,sp:late?5:4,pmood:3,mem:HOOK.tok(late?"Sent a late-night text that kept {him:"+k+"} smiling":"Flirted over text between slots",k)},
        late?"Still awake? Can't get you out of my head tonight.":"Quick check — are you free later, or do I have to steal you away?",
        "You sent "+q.n+" a flirty text.")
    ]);
  }
  ch.push([
    HOOK.tok("Check in and keep {him:"+k+"} close",k),
    ()=>send("care",{b:2,t:2,jl:p.jl>0?-6:0,wo:p.wo>0?-6:0,pmood:2,mem:"Checked in by text without waiting to be asked"},
      "Just wanted to check in. Thinking about you today.",
      "You checked in on "+q.n+" by text.")
  ]);
  ch.push([
    at&&L[at]?"Ask what's moving at "+L[at].n:HOOK.tok("Ping {him:"+k+"} for paddock news",k),
    ()=>send("ping",{b:2,pmood:2},
      at&&L[at]?"How's the scene over at "+L[at].n+" right now?":"What's the word around town today?",
      "You pinged "+q.n+" by text.")
  ]);
  // A demand of theirs can be met from here: paying what they asked, or ending it with them.
  ch.push(...demandActs(k,true));
  ch.push(["Cancel",0]);
  cut("Text "+q.n,[{kind:"phone",who:[[k,p.mood]],cap:"0 slots · "+q.n+(at&&L[at]?" is at "+L[at].n:HOOK.inTown(k)?" is around town":" is away from here")+"."}],ch,{src:"wtx:open:"+k,k});
}

function wPersonDossier(k){
  if(!S||!P[k])return;
  const q=P[k],p=pp(k),c=typeof personCard==="function"?personCard(k):{n:q.n,b:Math.round(p.b),t:Math.round(p.t),at:HOOK.where(k),state:"",tell:""};
  const at=c.at,jl=wJlTell(k),hint=wToneHint(k);
  const rows=[];
  if(q.role)rows.push(`<p class="dos-role">${esc(HOOK.tok(q.role,k))}</p>`);
  const badges=[];
  if(c.state)badges.push(`<span class="rtag">${esc(c.state)}${p.excl?" · Exclusive":""}</span>`);
  if(jl)badges.push(`<span class="rtag warn">${esc(jl)}</span>`);
  if(q.ri!=null)badges.push(`<span class="rtag">Rival</span>`);
  if(badges.length)rows.push(`<div class="dos-tags">${badges.join("")}</div>`);
  rows.push(`<div class="dos-stats"><span><b>Bond</b> ${c.b}</span><span><b>Trust</b> ${c.t}</span><span><b>Where</b> ${esc(at?placeName(at):HOOK.inTown(k)?"Around town":"Away")}</span></div>`);
  if(c.tell)rows.push(`<p class="dos-tell">${esc(c.tell)}</p>`);
  if(hint)rows.push(`<p class="dos-hint">${esc(hint)}</p>`);
  const clm=typeof claimK==="function"?claimK(k):claimOf(k);
  if(clm&&p.cx>=0&&S.dn-p.cx>=2)rows.push(`<p class="dos-warn">${S.dn-p.cx} days since you last talked — reach out before things cool.</p>`);
  // Not speaking to you: until when, or for good (conseq.js). The ways back are on their menu and on the phone.
  const lk=HOOK.lockOf(k);
  if(lk)rows.push(`<p class="dos-warn">Not speaking to you${lk.banned?" · for good, unless you make it right":lk.until!=null?" · "+Math.max(1,lk.until-S.dn)+" more day"+(lk.until-S.dn>1?"s":""):""}.</p>`);
  const ult=arr(S.ult).find(u=>u.k===k&&!u.done);
  if(ult)rows.push(`<p class="dos-warn">Active ultimatum due in ${Math.max(0,ult.due-S.dn)} day(s).</p>`);
  const mems=arr(p.mem).slice(0,3);
  if(mems.length)rows.push(`<div class="dos-mem"><b>Remembers</b>${mems.map(m=>`<p>· ${esc(m)}</p>`).join("")}</div>`);
  const ch=[];
  if(at&&at===S.at)ch.push(["Talk to "+q.n,()=>talkTo(k)]);
  else if(at&&L[at])ch.push(["Go see "+q.n+" at "+L[at].n,()=>{TAB="here";go(at)}]);
  if(wCanText(k))ch.push(["Text "+q.n+" · 0 slots",()=>runSendText(k)]);
  if(!at||at!==S.at)ch.push(["Call "+q.n+" · 1 slot",()=>runRemoteCheckIn(k)]);
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Live chat with "+q.n,()=>HOOK.talk(k,{remote:at!==S.at})]);
  }
  ch.push(["Close",0]);
  modal(q.n,`<div class="dos">${rows.join("")}</div>`,ch,0,{kind:"card",bg:at||"black",who:[[k,p.mood]]});
}

// ---------- 9. Ski & Wrench Bench Menu + Studio Track Session ----------
function wSkiMenu(from){
  if(!S)return;
  const ws=wState(),wPct=Math.round(S.wear||0),num=S.me&&S.me.num?"#"+S.me.num:"Your ski";
  const PT=(T&&T.rules&&T.rules.parts)||{};
  const parts=arr(S.parts).map(id=>(PT[id]&&PT[id].n)||id);
  const diy=lvl("wrench")>=3,tunedToday=ws.tuneDay===S.dn;
  const perks=[];
  if(diy)perks.push("Wrench 3+: free DIY tune");
  if(lvl("fit")>=3)perks.push("Fit 3+: low-drain motos");
  if(lvl("ride")>=3)perks.push("Ride 3+: +15% grudge pot");
  const rows=[
    `<div class="ski-m"><b>${esc(num)}</b><span>Wear ${wPct}% · ${S.desc?"Hull description active":"Clean hull"}</span></div>`,
    `<p class="dos-role">${parts.length?"Fitted: "+esc(parts.join(", ")):"Stock hull — no story parts fitted yet."}</p>`
  ];
  if(perks.length)rows.push(`<p class="dos-hint">${esc(perks.join(" · "))}</p>`);
  if(S.desc)rows.push(`<p class="dos-warn">Police have your hull colours. Respray in Miami to clear the mark.</p>`);
  const ch=[];
  if(!tunedToday){
    const cost=diy?0:250;
    const lab=diy?"DIY tune & repair (Wrench 3+) · Free":"Paddock tune & repair · "+$$(cost);
    ch.push([lab,()=>{
      if(cost>0)FX.cash(-cost);
      ws.tuneDay=S.dn;
      S.wear=Math.max(0,(S.wear||0)-20);
      S.edge.push({src:"tune",leg:S.leg,turn:.005});
      xp("wrench",6);
      log(diy?"You tune the pump and pull 20% wear off the hull yourself.":"Paddock tune done — wear down 20% and turn-in sharper.");
      wSkiMenu(from);
    },cost>0&&S.cash<cost]);
  }
  if(S.desc&&S.c==="mia"&&typeof respray==="function"){
    const rc=(RK("costs")||{}).respray||1800;
    ch.push(["River yard respray · "+$$(rc)+" dirty",()=>{if(respray())wSkiMenu(from)},S.dirty<rc]);
  }
  const gk=wGrudgeOpp(S.at);
  if(gk)ch.push(["After-hours grudge vs "+P[gk].n,()=>runGrudgeRace(gk)]);
  if(typeof createOpen==="function")ch.push(["Repaint & edit entry",()=>createOpen(()=>render())]);
  ch.push(["Close",0]);
  modal(from==="bench"?"Wrench Bench":"Your Ski · "+num,`<div class="dos">${rows.join("")}</div>`,ch,0,{kind:"card",bg:S.at||"black"});
}

function runStudioTrack(){
  if(!S)return;
  const M=RK("music"),free=!!(S.pp.yoyi&&S.pp.yoyi.b>=(M.yoyiFree||60)),cost=(RK("costs")||{}).studio||250;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const muses=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&!P[k].young&&(clm(k)||pp(k).sp>=25||pp(k).b>=35))
    .sort((a,b)=>(pp(b).sp+(clm(b)?30:0)+pp(b).b)-(pp(a).sp+(clm(a)?30:0)+pp(a).b)).slice(0,3);
  const goRec=subj=>{
    if(!free&&S.cash<cost){note("Need "+$$(cost)+" for studio time");return}
    if(!free)pay(cost,"studio");
    if(typeof tapPlay==="function"){
      tapPlay({title:"The studio",sub:"Lay it down on the beat."},p=>{
        let q=1+Math.round(p*4);
        if(lvl("flow")>=3)q++;
        recordTrack(subj,q);
        xp("flow",6);
        afterScene(1);
      });
    }else{
      let q=3+(lvl("flow")>=3?1:0);
      recordTrack(subj,q);xp("flow",6);afterScene(1);
    }
  };
  const ch=[["Write about the water & the tour",()=>goRec("the water")]];
  for(const k of muses)ch.push(["Write about "+P[k].n+(pp(k).sp>=50?" (+1 quality)":""),()=>goRec(k)]);
  ch.push(["Not right now",0]);
  const noteLine=(free?"Yoyi lets you run the board for free.":"Studio time is "+$$(cost)+".")+(lvl("flow")>=3?" Flow 3+ adds +1 track quality.":"");
  cut("Studio Session",[{bg:S.at,who:P.yoyi&&HOOK.inTown("yoyi")?[["yoyi",pp("yoyi").mood]]:[],cap:noteLine+" Pick what the track is about."}],ch,{src:"w:studio"});
}

// ---------- 10. Story Pacing: Arrival Episode Card, Mid-Week Road Calls, Post-Moto Drama & Havasu Eve ----------
function wPickHomeTie(){
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const pool=["ari","vale","marlo","chela","yanet","yoyi"].filter(k=>P[k]&&S.pp[k]&&S.pp[k].met&&standK(k)>=0&&!HOOK.inTown(k));
  if(!pool.length)return null;
  pool.sort((a,b)=>{
    const sa=(clm(a)?60:0)+(pp(a).st>=2?25:0)+(pp(a).sp||0)*.5+pp(a).b;
    const sb=(clm(b)?60:0)+(pp(b).st>=2?25:0)+(pp(b).sp||0)*.5+pp(b).b;
    return sb-sa;
  });
  return pool[0]||null;
}

EV.w_arrive=()=>{
  const ws=wState();ws.legCard=S.leg;
  const g=leg(),t=S.tab||{},town=CITY0.n||"Town";
  const stand=t.pos?"Series: "+t.pos+(t.pos===1?"st (leading)":t.gap?" ("+t.gap+" pts back)":""):"Series: opening week";
  const topRv=rivalIds().slice().sort((a,b)=>rvOf(b).g-rvOf(a).g)[0];
  const rvTxt=topRv?P[topRv].n+": grudge "+Math.round(rvOf(topRv).g)+", respect "+Math.round(rvOf(topRv).r):"Field: wide open";
  const ties=typeof claimsK==="function"?claimsK():claims();
  const relTxt=ties.length?"Heart on the line: "+ties.map(k=>P[k].n).join(", "):"No claim holding you back yet";
  const hullTxt="Cash "+$$(S.cash)+" · Wear "+Math.round(S.wear||0)+"%"+(S.heat>=20?" · Heat "+Math.round(S.heat):"");
  cut("Arriving in "+town,[{kind:"card",cap:[stand,rvTxt,relTxt,hullTxt].join(" · ")}],[["Hit the docks",0]],{src:"w:arrive:"+S.leg});
};

EV.w_roadcall=()=>{
  const ws=wState();ws.rcLeg=S.leg;
  const k=wPickHomeTie();if(!k)return;
  const q=P[k],p=pp(k);meet(k);p.cx=S.dn;
  const clm=typeof claimK==="function"?claimK(k):claimOf(k);
  const town=CITY0.n||"the road",isLove=wRomSafe(k)&&(clm||p.sp>=30);
  const line=isLove?`"Missed your face on the feed. How's ${town} treating you — and who's hovering around your tent?"`:`"Miami's still humid, Bay 7's still standing. Tell me you're keeping the ski in one piece out in ${town}."`;
  const ch=[];
  if(isLove){
    ch.push([HOOK.tok("Tell "+q.n+" you miss {him:"+k+"} — nobody else compares ♥",k),()=>{wHeartSpend();fxDo(k,{b:4,t:3,sp:5,jl:-10,pmood:4,mem:HOOK.tok("Called from "+town+" and kept {him:"+k+"} close",k)});log("Miami feels closer after talking to "+q.n+".")}]);
  }
  ch.push(["Give "+q.n+" the real rundown on "+town,()=>{fxDo(k,{b:4,t:3,wo:p.wo>0?-8:0,pmood:3,mem:"Checked in from "+town+" mid-week"});log("You caught "+q.n+" up from "+town+".")}]);
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Keep talking in your own words",()=>HOOK.talk(k,{remote:true,seed:line})]);
  }
  ch.push(["Keep it short — race week's loud",()=>{fxDo(k,{b:1});log("Quick wave to Miami, back to the paddock.")}]);
  cut("Miami on the Line · "+q.n,[{kind:"vc",who:[[k,p.mood]],cap:q.n+" calls from Miami while the evening cools in "+town+".",say:[[k,line]]}],ch,{src:"w:rc:"+S.leg+":"+k,k});
};

EV.w_contact=()=>{
  const ws=wState();ws.conLeg=S.leg;
  const x=S.res[S.leg]||{},k=arr(x.contact).find(id=>P[id]&&P[id].ri!=null);
  if(!k)return;
  const q=P[k],p=pp(k);meet(k);p.cx=S.dn;
  const line=`"You ran me wide on the buoy and you know it. Next moto I'm not lifting."`;
  const ch=[
    [HOOK.tok("Stand your ground — tell "+q.n+" to hold {his:"+k+"} line",k),()=>{rvEvent(k,"callout");FX.fol(600);fxDo(k,{b:1,mem:"Stood your ground after rubbing hulls on the water"});log(q.n+" backs off a step, jaw tight.")}],
    ["Own the bump and keep it racer-to-racer",()=>{rvOf(k).r=cl((rvOf(k).r||0)+6);rvOf(k).g=cl((rvOf(k).g||0)-4);fxDo(k,{b:3,t:2,mem:"Kept it straight after trading paint"});log(q.n+" gives a sharp nod. Respect earned.")}]
  ];
  if(HOOK.talk&&(typeof sayLeft!=="function"||sayLeft(k)>0)){
    ch.push(["Answer in your own words",()=>HOOK.talk(k,{seed:line})]);
  }
  cut("Paddock Heat · "+q.n,[{bg:S.at,who:[[k,"cold"]],cap:HOOK.tok(q.n+" catches you beside the trailer with salt still drying on {his:"+k+"} vest.",k),say:[[k,line]]}],ch,{src:"w:con:"+S.leg+":"+k,k});
};

EV.w_wear=()=>{
  const ws=wState();ws.wearLeg=S.leg;
  const k=["rory","mateo"].find(id=>P[id]&&HOOK.inTown(id)&&!HOOK.lockOf(id))||"rory";
  if(!P[k]||HOOK.lockOf(k))return;
  const diy=lvl("wrench")>=3,wPct=Math.round(S.wear||0);
  const line=`"Wear's sitting at ${wPct}%. Run it like this tomorrow and you're giving away top speed on the back straight."`;
  const ch=[];
  if(diy){
    ch.push(["Tear it down together (Wrench 3+) · Free",()=>{S.wear=Math.max(0,S.wear-35);xp("wrench",6);fxDo(k,{b:3,t:2});log("Late lamp, clean pump — wear pulled back down.")}]);
  }
  ch.push(["Buy rush parts & fix it now · $250",()=>{FX.cash(-250);S.wear=Math.max(0,S.wear-35);fxDo(k,{b:2});log("Fresh seals and bearings in before race morning.")},S.cash<250]);
  ch.push(["Leave it — I'll ride around it",()=>{S.mood=cl(S.mood+2);log("You close the cowling and bet on your hands.")}]);
  cut("Late Lamp · "+P[k].n,[{bg:S.at,who:[[k,"down"]],cap:P[k].n+" taps a flashlight against your intake grate.",say:[[k,line]]}],ch,{src:"w:wear:"+S.leg,k});
};

EV.w_havasu=()=>{
  const ws=wState();ws.havEve=1;
  const clm=k=>typeof claimK==="function"?claimK(k):claimOf(k);
  const topRv=rivalIds().slice().sort((a,b)=>rvOf(b).g-rvOf(a).g)[0];
  const close=Object.keys(P).filter(k=>S.pp[k]&&S.pp[k].met&&P[k].ri==null&&!P[k].young&&!HOOK.lockOf(k))
    .sort((a,b)=>(pp(b).b+(clm(b)?50:0)+pp(b).sp*.4)-(pp(a).b+(clm(a)?50:0)+pp(a).sp*.4))[0];
  const pn=[];
  if(topRv){
    pn.push({bg:S.at,who:[[topRv,"flat"]],cap:"Sunset turns the Havasu channel copper. "+P[topRv].n+" stands by the bridge railing watching the empty buoys.",say:[[topRv,`"Every mile from Miami comes down to this water. Don't leave anything on the beach."`]]});
  }
  if(close){
    pn.push({kind:HOOK.inTown(close)?undefined:"vc",bg:S.at,who:[[close,"up"]],cap:HOOK.inTown(close)?P[close].n+" finds you after the crowd clears.":P[close].n+" lights up your screen from across the map.",say:[[close,`"Whatever Plate One says Sunday — remember who was in your corner before the noise."`]]});
  }
  if(!pn.length)pn.push({kind:"card",cap:"Havasu eve. The channel goes still under the bridge. Tomorrow the season decides itself."});
  const ch=[
    ["Lock in for Plate One (+launch edge)",()=>{S.edge.push({src:"havasu",leg:S.leg,launch:.006});S.mood=cl(S.mood+5);log("Quiet pulse. Ready for the Crown and Plate One.")}],
    ["Take a breath and stay close to "+((close&&P[close].n)||"your crew"),()=>{if(close)fxDo(close,{b:4,t:3,sp:wRomSafe(close)?4:0});S.en=cl(S.en+10);log("You step back from the noise and sleep steady.")}]
  ];
  cut("Championship Eve · Havasu",pn,ch,{src:"w:havasu"});
};

slotHook(6.8,"world",()=>{
  if(!S||S.over||BUSY)return;
  const g=leg(),ws=wState(),sl=slotId(S.sl),d=wdNow();
  if(!g)return;
  if(S.c!=="mia"&&g.kind==="race"&&d===1&&ws.legCard!==S.leg){ws.legCard=S.leg;pq("w_arrive");return}
  const rx=S.res[S.leg];
  if(rx&&arr(rx.contact).some(id=>P[id]&&P[id].ri!=null)&&ws.conLeg!==S.leg){ws.conLeg=S.leg;pq("w_contact");return}
  if(S.c==="hav"&&d===3&&sl==="e"&&!ws.havEve){ws.havEve=1;pq("w_havasu");return}
  if(S.c!=="mia"&&S.c!=="hav"&&g.kind==="race"&&d===3&&sl==="e"&&ws.rcLeg!==S.leg&&wPickHomeTie()){ws.rcLeg=S.leg;pq("w_roadcall");return}
  if(g.kind==="race"&&S.wear>=60&&d>=4&&sl==="e"&&ws.wearLeg!==S.leg){ws.wearLeg=S.leg;pq("w_wear");return}
});

// ---------- Wire cleanly into talkMenu, placeActs, doAct, and go ----------
const _talkMenu0=talkMenu;
talkMenu=function(k){
  const m=_talkMenu0(k);
  const extras=[];
  if(wRelClearOk(k)){
    extras.push(["Clear the air with "+P[k].n+" · 1 slot",()=>runClearAir(k)]);
  }
  const def=wRelDefineStep(k);
  if(def){
    extras.push([def.label+" · 1 slot",()=>runRelDefine(k)]);
  }
  if(wRelDateOk(k)){
    extras.push(["Slip away with "+P[k].n+" ♥ · 1 slot",()=>runRelDate(k)]);
  }
  if(wGrudgeOk()&&wIsGrudgeRacer(k)){
    extras.push(["Challenge "+P[k].n+" to an after-hours grudge race · 1 slot",()=>runGrudgeRace(k)]);
  }
  const baseCount=m.filter(x=>x&&!/Say something|Listen|Leave/.test(String(x[0]||""))).length;
  const maxHangs=baseCount>=5?1:2;
  const hangs=wHangoutsFor(k).slice(0,maxHangs);
  for(const h of hangs)extras.push([h.label(k)+(h.sub?" · "+h.sub:""),()=>runHangout(k,h)]);
  if(!extras.length)return m;
  // Insert relationship moves, grudge challenge & hangouts right after scripted chats/dates and before "Say something" / "Listen" / "Leave"
  let at=m.findIndex(x=>x&&/Say something|Listen|Leave/.test(String(x[0]||"")));
  if(at<0)at=m.length;
  m.splice(at,0,...extras);
  return m;
};

const _placeActs0=placeActs;
placeActs=function(at){
  const out=_placeActs0(at);
  if(!S||!L[at])return out;
  const kind=wPlaceKind(at);
  // 0a. Studio track session in Miami (at studio/shop when Yoyi is met or at studio)
  if(S.c==="mia"&&(at==="studio"||(kind==="shop"&&S.pp.yoyi&&S.pp.yoyi.met))){
    const M=RK("music"),free=!!(S.pp.yoyi&&S.pp.yoyi.b>=(M.yoyiFree||60)),cost=(RK("costs")||{}).studio||250;
    out.push({label:"Record a track",sub:free?"Free (Yoyi) · Studio":$$(cost)+" · Studio",ok:free||S.cash>=cost,hot:1,fn:()=>runStudioTrack()});
  }
  // 0b. River yard respray in Miami when hull description is active
  if(S.c==="mia"&&S.desc&&["shop","water"].includes(kind)&&typeof respray==="function"){
    const rc=(RK("costs")||{}).respray||1800;
    out.push({label:"River yard respray",sub:$$(rc)+" dirty · Clears hull",ok:S.dirty>=rc,hot:2,fn:()=>{if(respray())afterScene(1)}});
  }
  // 1. After-Hours 1v1 Grudge Race challenge during Evening/Night at water/pits/bar/shop/street spots
  if(["water","pits","bar","shop","street"].includes(kind)){
    const gk=wGrudgeOpp(at);
    if(gk)out.push({label:"After-hours grudge race vs "+P[gk].n,sub:"1v1 3D Race · 1 slot",ok:S.en>=12,hot:2,fn:()=>runGrudgeRace(gk)});
  }
  // 2. Dynamic multi-character group scene when 2+ characters are here
  const grp=wPickGroup(at);
  if(grp){
    out.push({label:grp.g.label(grp.a,grp.b),sub:"Group · 1 slot",ok:true,hot:1,fn:()=>runGroup(grp)});
  }
  // 3. When nobody is here, offer a quick phone check-in with someone you know so you're never stuck alone
  const here=(HOOK.present(at)||[]).filter(k=>P[k]);
  if(!here.length){
    const rk=wPickRemote();
    if(rk)out.push({label:"Check in with "+P[rk].n,sub:"Phone · 1 slot",ok:true,hot:1,fn:()=>runRemoteCheckIn(rk)});
  }
  // 4. Living exploration / meet-locals action at social spots
  const unmetCount=Object.keys(P).filter(k=>P[k]&&HOOK.inTown(k)&&(!S.pp[k]||!S.pp[k].met)&&!P[k].away&&P[k].town!=="cameo").length;
  if(["pits","water","bar","eat","shop","street"].includes(kind)){
    const lab=kind==="pits"?"Walk the paddock":kind==="water"?"Walk the docks":kind==="bar"?"Work the room":"Explore "+(CITY0.n||"town");
    out.push({label:lab,sub:unmetCount?unmetCount+" new face"+(unmetCount>1?"s":"")+" in town":"Fresh encounter",ok:true,hot:0,fn:()=>runExplore()});
  }
  return out;
};

const _doAct0=doAct;
doAct=function(a){
  if(!a||a.ride)return _doAct0(a);
  if(a.cost)S.cash-=a.cost;if(a.en)S.en=cl(S.en+a.en);
  if(a.xp)FX.xp(a.xp);if(a.fx)fxDo(null,a.fx);
  const ws=wState(),kind=wPlaceKind(a.at),pool=ACT_FLAVOR[kind]||ACT_FLAVOR.street;
  const recent=ws.a[kind]||(ws.a[kind]=[]);
  const flav=wPickFresh(pool.map((x,i)=>({id:kind+i,x})),recent,3);
  const here=HOOK.present(a.at).filter(k=>P[k]&&standK(k)>=0);
  const fin=()=>afterScene(1);
  // 42% chance someone currently at this spot drops by during your activity!
  if(here.length&&r()<.42){
    const k=pick(here);meet(k);
    const q=P[k],p=pp(k),who=[[k,p.mood]];
    const ch=wChoices(k,[
      {t:"Trade a few words with "+q.n,tone:"honest",fx:{b:2,t:1,mem:"Crossed paths during "+a.label.toLowerCase()},r:q.n+" lingers a minute before heading back."},
      {t:"Give "+q.n+" a quick nod and stay focused",tone:"cool",fx:{b:1,pmood:2},r:"Good rhythm — no time wasted."}
    ],a.label,who,[k]);
    return cut(a.label,[{bg:a.at,who,cap:a.label+". "+flav.x+" "+q.n+" notices you and drifts over."}],ch,{src:a.id+":drop:"+k,k});
  }
  cut(a.label,[{bg:a.at,who:[],cap:a.label+". "+flav.x}],[["Go on",fin]],{src:a.id});
};

const _go0=go;
go=function(x){
  const before=S&&S.at;
  _go0(x);
  if(S&&S.at!==before&&!HOOK.isOpen()&&!(typeof window!=="undefined"&&window.__tourTest))wTryArrival(false);
};

// Expose hooks for tests
if(typeof window!=="undefined"&&window.__tourTest)window.__world={wHangoutsFor,wPickGroup,wTags,wVoiceLine,wTryArrival,wPickRemote,runRemoteCheckIn,wIsGrudgeRacer,wGrudgeOpp,runGrudgeRace,runExplore,wRelDateOk,runRelDate,wRelDefineStep,runRelDefine,wRelClearOk,runClearAir,wCanText,runSendText,wPersonDossier,wJlTell,wToneHint,wSkiMenu,runStudioTrack,wPickHomeTie,places:()=>Object.keys(L),HANGOUTS,GROUPS,EXPLORE,TOWN_EXPLORE};
