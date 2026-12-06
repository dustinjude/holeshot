// ---------- in your own words ----------
// Joined into tour.js at //@talk (docs/tour/tech.md 4.15, §7 K8). "Say something in your own words" in a conversation: the
// line goes to /api/tour-talk (netlify/functions/tour-talk.mts), Gemini 4 Neon writes the reply in character, and it comes
// back as {say, bond, trust, spark, mood, note, action}, which lands through the kernel's FX (b, t, sp, mood, mem), clamped
// again here (sayScore). The written choices stay one tap away, and are all there is when live lines cannot be had.
//
// What is sent: the pack and the person, the line typed, the casting met, the place (12 characters), the current town (for
// travellers), the hour and day, the person's mood, stage, bond, trust, how much they have told you, what they remember, the
// last few lines of this conversation, optional compact race/rivalry/relationship signals once active, and—only for someone
// who can be romanced (romOk: 25 or older, not young, not shielded)—romance state, spark as a tell and jealousy. From the
// consequence spine: the two things that have reached this person about you (a tag and an id each, never words), the lane
// you committed to, the deadlines in play, whether you have already pushed them today or are under their gate, and which
// actions against you the game could carry out now (caps.neg, caps.dem, caps.inv). Nothing about the player: no name, no
// number. Nothing is sent before the 18+ answer.
//
// The person is not there to please you (docs/tour/STORY_REHAUL_V2.md 3.2). A line moves bond by -6 to 4, trust by -8 to
// 4 and spark by -5 to 5. Gains are capped at 6 a person a day, so flattery cannot be farmed; losses are never capped, and
// when a day's losses with one person reach trust 16 or bond 12 they walk out. A reply can also act against you (walk
// out, close their place to you, spread a rumour, set a deadline, tip the patrol, end it) or, from someone who can be
// romanced, say where to find them later. The model only asks: whether an action may be taken and has been earned is
// decided here, by the same functions the written game uses (lockSet, banSet, rumorSpread, demandAdd, tipHeat), inside
// did1 like any tap. Nothing the model writes is kept but the line and its note, both shown escaped; every caption, label,
// rumour and demand is the game's own text.
//
// Caps: a visit (one person, one slot) takes 6 lines, a day 30, one person 10 a day. The day's counts live in S.said.
// When it cannot be had: offline, or switched off on the server (503 "off", or 403/404: no such function here) for the rest
// of the session, or after a 429 for a minute. The option is then not offered at all (HOOK.talk is null).
const SAY={url:"/api/tour-talk",visit:6,day:30,person:10,cap:6,wait:15000,off:0,until:0,seq:0,v:null,now:()=>Date.now()};
const sayOn=()=>!SAY.off&&SAY.now()>=SAY.until&&adult()&&typeof fetch==="function"&&globalThis.navigator?.onLine!==false;
Object.defineProperty(HOOK,"talk",{configurable:true,enumerable:true,get:()=>sayOn()?sayOpen:null,set:()=>{}});

// Today's counts: {dn, n (lines today), pp:{k:{n, b, t, sp (the day's gains), lb, lt (its losses, below zero), neg (lines
// that landed badly), acts (what has been done today)}}}.
function said(){if(!S.said||S.said.dn!==S.dn)S.said={dn:S.dn,n:0,pp:{}};return S.said}
const saidK=k=>{const d=said();return d.pp[k]||(d.pp[k]={n:0,b:0,t:0,sp:0,acts:[]})};
// Active plans / invites agreed to inside AI chat (persisted on S.aiPlans across scenes, Here & 3D).
function aiPlans(){
  if(!S)return [];
  if(!Array.isArray(S.aiPlans))S.aiPlans=[];
  // A plan made with someone who has since stopped speaking to you is off.
  S.aiPlans=S.aiPlans.filter(pl=>pl&&P[pl.k]&&(S.dn-(pl.dn||0)<=2)&&(!pl.c||pl.c===S.c||P[pl.k].c==="tr")&&!HOOK.lockOf(pl.k));
  return S.aiPlans;
}
function aiPlanAdd(pl){
  if(!S||!pl||!pl.k||!P[pl.k])return null;
  const list=aiPlans();
  const idx=list.findIndex(x=>x.k===pl.k&&x.kind===pl.kind);
  const rec=Object.assign({id:pl.kind+":"+pl.k,dn:S.dn,c:S.c,at:HOOK.where(pl.k)||S.at||""},pl);
  if(idx>=0)list[idx]=rec;else list.unshift(rec);
  if(list.length>6)list.length=6;
  return rec;
}
function aiPlanDone(id){
  if(!S||!Array.isArray(S.aiPlans))return;
  S.aiPlans=S.aiPlans.filter(x=>x.id!==id);
}
function sayInfer3dAct(k,text){
  const s=String(text||"").toLowerCase();
  const tags=typeof wTags==="function"?wTags(k):[];
  if(/wrench|ski|hull|impeller|tune|setup|plug|pit|bench|shop/.test(s))return "wrench";
  if(/mic|freestyle|beat|music|song|track|stage|jam|rap|verse/.test(s))return "mic";
  if(/sunset|bay|water|overlook|view|quiet|breeze|stars|pier|rail/.test(s))return "lookout";
  if(/drink|bar|round|beer|cocktail|shot|booth|coffee|eat|food/.test(s)&&!(typeof shieldK==="function"&&shieldK(k,"nightlife")))return "bar";
  if(/race|sprint|buoy|grudge|line up|slip/.test(s))return "launch";
  if(tags.includes("wrench"))return "wrench";
  if(tags.includes("music"))return "mic";
  if(typeof wDrinkOk==="function"&&wDrinkOk(k))return "bar";
  return "lookout";
}
function sayActLabel(act,name){
  const map={
    bar:"Grab a drink with "+name,
    wrench:"Wrench on your ski with "+name,
    mic:"Jam at the stage with "+name,
    lookout:"Watch the bay with "+name,
    launch:"Sprint off the slip with "+name
  };
  return map[act]||("Hang out with "+name);
}
// Launch the real gameplay follow-through for an AI-agreed plan (works from 2D chat, Here tab, or 3D hub).
function sayRunPlan(pl,opts){
  if(!pl||!P[pl.k])return false;
  const k=pl.k, q=P[k], p=pp(k), in3d=!!(opts&&opts.in3d);
  // A private invitation taken up from the dock: the dock steps aside, and it runs the way a tap on the plan does.
  if(in3d&&pl.kind==="invite"){if(typeof walk3Close==="function")walk3Close(true);did1(()=>sayRunPlan(pl,{in3d:false}));return true}
  aiPlanDone(pl.id);
  meet(k); p.cx=S.dn;
  // A hangout is a favour asked (on the dock, a friendly round), so it can be refused as the written ones are
  // (conseq.js HOOK.resist): then the plan's own bond and trust do not come with it, and the hangout plays the refusal.
  const soft=pl.kind==="hangout"||pl.kind==="plan";
  if(!(soft&&HOOK.resist(k,in3d?"banter":"favour",1))&&typeof fxDo==="function")fxDo(k,{b:2,t:2});
  // If we're in 2D and the character is somewhere else in town, move there smoothly before starting, unless that place
  // is closed to you (conseq.js venue bans): then it happens where you are.
  const where=HOOK.where(k);
  if(!in3d&&where&&where!==S.at&&L[where]&&pl.kind!=="walk"&&!HOOK.closed(where)&&!HOOK.dShut(where)){S.at=where;}
  if(pl.kind==="date"){
    if(in3d&&typeof walk3Close==="function")walk3Close(true);
    // Prefer a written date for this character if one is available right now, otherwise launch Slip Away if eligible.
    const dList=typeof linesOf==="function"?arr(linesOf(k).dates):[];
    const match=dList.find(d=>{
      const dp=typeof DATES==="object"&&DATES[d.plan];
      return dp&&(!dp.cost||S.cash>=dp.cost)&&!(dp.at&&HOOK.closed(HOOK.resolve(dp.at)||dp.at))&&(!d.when||typeof whenOk!=="function"||whenOk(k,d.when));
    });
    if(match&&typeof playDate==="function"){playDate(k,match,DATES[match.plan]); return true;}
    if((typeof wRelDateOk!=="function"||wRelDateOk(k))&&typeof runRelDate==="function"){runRelDate(k); return true;}
  }
  // A private invitation is kept only while slipping away is still possible (the gates, the hour, the town's limit);
  // otherwise it is a conversation.
  if(pl.kind==="invite"){
    if(typeof wRelDateOk==="function"&&wRelDateOk(k)&&typeof runRelDate==="function"){runRelDate(k); return true;}
  }
  if(pl.kind==="commit"){
    if(in3d&&typeof walk3Close==="function")walk3Close(true);
    if(typeof wRelDefineStep==="function"&&wRelDefineStep(k)&&typeof runRelDefine==="function"){runRelDefine(k); return true;}
  }
  if(pl.kind==="race"){
    if(in3d&&typeof walk3Close==="function")walk3Close(true);
    if(typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k)&&typeof runGrudgeRace==="function"){runGrudgeRace(k); return true;}
    if(HOOK&&HOOK.ride){
      const curSite=typeof calOf==="function"&&typeof leg==="function"&&leg()?calOf(leg()).site:undefined;
      HOOK.ride({mode:"practice",laps:1,site:curSite},()=>{
        if(typeof xp==="function")xp("ride",8);
        if(typeof fxDo==="function")fxDo(k,{b:3,t:2,mem:"Ran a quick water sprint together"});
        log("You and "+q.n+" ripped a fast warm-up sprint off the slip.");
        render();
      });
      return true;
    }
  }
  if(pl.kind==="walk"){
    if(in3d&&typeof walk3Follow==="function"){walk3Follow(k); return true;}
    if(typeof walk3Open==="function"&&(typeof walk3Ok!=="function"||walk3Ok(S.at))){
      HOOK.shut();
      walk3Open(k);
      return true;
    }
  }
  if(pl.kind==="hangout"||pl.kind==="plan"){
    const act=pl.act||sayInfer3dAct(k,pl.label);
    if(in3d&&typeof walk3DoActivity==="function"){walk3DoActivity(k,act); return true;}
    if(typeof HANGOUTS!=="undefined"&&Array.isArray(HANGOUTS)&&typeof runHangout==="function"){
      const tags=typeof wTags==="function"?wTags(k):[];
      const prefMap={bar:["h_nightcap","h_coffee","h_streetfood"],wrench:["h_wrench","h_craft"],mic:["h_freestyle","h_photo"],lookout:["h_dockwalk","h_sunset","h_coffee"],launch:["h_buoys","h_startdrill"]};
      const prefs=prefMap[act]||[];
      let h=HANGOUTS.find(x=>prefs.includes(x.id)&&(!x.ok||x.ok(k)));
      if(!h)h=HANGOUTS.find(x=>x.tags.some(tg=>tags.includes(tg))&&(!x.ok||x.ok(k)));
      if(!h)h=HANGOUTS.find(x=>!x.ok||x.ok(k));
      if(h){runHangout(k,h); return true;}
    }
  }
  if(typeof talkTo==="function"){talkTo(k); return true;}
  return false;
}

// Apply structured gameplay outcome from /api/tour-talk (`action` + `actionTitle`/`actionNote`) and return {badges, plan, cta}.
function sayApplyAction(k,o,opts){
  const res={badges:[],plan:null,cta:null,didFollow:false};
  if(!S||!P[k]||!o)return res;
  const rawIn=String(o.action||"none").toLowerCase().trim();
  const ACT_MAP={grudge_race:"race",side_bet:"race",walk_with_me:"walk",tune_boost:"tune",free_repair:"tune",midnight_run:"hangout",stunt_challenge:"race",sponsor_deal:"plan"};
  const rawAct=ACT_MAP[rawIn]||rawIn;
  if(!rawAct||rawAct==="none")return res;
  const q=P[k], p=pp(k), love=typeof romOk==="function"&&romOk(k), dk=saidK(k);
  const noNew=typeof limitNow==="function"&&!!limitNow().noNew;
  if(!Array.isArray(dk.acts))dk.acts=[];
  const firstAct=!dk.acts.includes(rawAct);
  const note=String(o.actionTitle||o.actionNote||"").replace(/[\u0000-\u001f\u007f<>{}]/g," ").trim().slice(0,45);
  const in3d=!!(opts&&opts.in3d);

  if(rawAct==="date"){
    if(!love)return res;
    // A date said yes to in a live line lands only where the written game would not refuse the same ask (conseq.js:
    // done with you, a cold mood, an unmet gate, conduct they will not stand, a third ask today). It only looks.
    if(HOOK.resist(k,"date",1))return res;
    if(firstAct){
      dk.acts.push(rawAct);
      if(p.st===0&&!noNew){if(typeof setSt==="function")setSt(k,1);else p.st=1; res.badges.push("Flirting");}
      fxDo(k,{b:2,sp:4,mem:note||("Agreed to go out together in "+(townName(S.c)||"town"))});
      res.badges.push("♥ Date Agreed");
    }
    const plan=aiPlanAdd({k,kind:"date",label:note||("Date with "+q.n),act:"lookout"});
    res.plan=plan;
    if(typeof wRelDateOk!=="function"||wRelDateOk(k)){
      res.cta={kind:"date",heart:true,label:"♥ Go on date with "+q.n+" now",run:()=>sayRunPlan(plan,{in3d})};
    }
    log("You and "+q.n+" agreed to go out"+(note?" ("+note+")":"")+".");
    return res;
  }

  // "Find me later, alone." Only from someone who can be romanced, in the Evening or at Night, sober, where the town
  // allows it, when the line itself had spark and slipping away could happen now; once a day. The button runs the same
  // scene the written game does, which checks again and fades at the door.
  if(rawAct==="secret_invite"){
    if(!sayInvOk(k,opts&&opts.sp1!=null?opts.sp1:0))return res;
    dk.acts.push(rawAct);
    fxDo(k,{sp:3});
    const plan=aiPlanAdd({k,kind:"invite",label:"Find "+q.n+" later, alone"});
    res.plan=plan;
    res.badges.push("♥ Private Invite");
    res.cta={kind:"invite",heart:true,label:"♥ Slip away with "+q.n,run:()=>sayRunPlan(plan,{in3d})};
    log(q.n+" told you where to find "+HOOK.tok("{him:"+k+"}",k)+" later.");
    return res;
  }

  if(rawAct==="commit"){
    if(!love)return res;
    if(firstAct){
      dk.acts.push(rawAct);
      if(p.st===8){
        if(typeof setSt==="function")setSt(k,2);else p.st=2;
        if(typeof jlAdd==="function")jlAdd(k,-15);else p.jl=Math.max(0,(p.jl||0)-15);
        fxDo(k,{b:3,t:3,sp:4,mem:"Talked through the break and got back together"});
        res.badges.push("♥ Back Together");
        log("You and "+q.n+" got back on the same page.");
        return res;
      }
      if(p.st===0&&!noNew){
        if(typeof setSt==="function")setSt(k,1);else p.st=1;
      }
      fxDo(k,{b:3,t:3,sp:4,mem:note||"Talked openly about where you stand"});
      res.badges.push("♥ Relationship Deepened");
    }
    const canDef=typeof wRelDefineStep==="function"&&wRelDefineStep(k);
    if(canDef){
      const plan=aiPlanAdd({k,kind:"commit",label:note||("Define things with "+q.n)});
      res.plan=plan;
      res.cta={kind:"commit",heart:true,label:"♥ "+canDef.label,run:()=>sayRunPlan(plan,{in3d})};
      log(q.n+" is ready to take things further with you.");
    }
    return res;
  }

  if(rawAct==="race"){
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:1,mem:note||("Set up a head-to-head water challenge with "+q.n)});
      res.badges.push("⚡ Race Challenge On");
    }
    const plan=aiPlanAdd({k,kind:"race",label:note||("Race vs "+q.n),act:"launch"});
    res.plan=plan;
    const isRacer=typeof wGrudgeOk==="function"&&wGrudgeOk()&&typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k);
    res.cta={kind:"race",label:isRacer?"⚡ Line up grudge race vs "+q.n:"⚡ Run practice sprint with "+q.n,run:()=>sayRunPlan(plan,{in3d})};
    log(q.n+" accepted your challenge on the water.");
    return res;
  }

  if(rawAct==="walk"){
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:1});
    }
    if(in3d&&typeof walk3Follow==="function"){
      walk3Follow(k);
      res.didFollow=true;
      res.badges.push("Walking Together");
      return res;
    }
    const plan=aiPlanAdd({k,kind:"walk",label:note||("Walk the marina with "+q.n)});
    res.plan=plan;
    if(typeof walk3Open==="function"&&(typeof walk3Ok!=="function"||walk3Ok(S.at))){
      res.cta={kind:"walk",label:"Walk the 3D marina with "+q.n,run:()=>sayRunPlan(plan,{in3d:false})};
      res.badges.push("Walking Invite");
    }
    return res;
  }

  if(rawAct==="hangout"){
    const act=sayInfer3dAct(k,(note||"")+" "+(o.say||""));
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:2,mem:note||("Agreed to "+sayActLabel(act,q.n).toLowerCase())});
      res.badges.push("Activity Agreed");
    }
    const plan=aiPlanAdd({k,kind:"hangout",label:note||sayActLabel(act,q.n),act});
    res.plan=plan;
    res.cta={kind:"hangout",label:(in3d?"Do it now: ":"Go now: ")+sayActLabel(act,q.n),run:()=>sayRunPlan(plan,{in3d})};
    log("You and "+q.n+" agreed to "+sayActLabel(act,q.n).toLowerCase()+".");
    return res;
  }

  if(rawAct==="makeup"){
    if(firstAct){
      dk.acts.push(rawAct);
      if(love){
        if(typeof jlAdd==="function")jlAdd(k,-16);else p.jl=Math.max(0,(p.jl||0)-16);
      }
      if(p.mood==="cold")p.mood="flat";
      fxDo(k,{b:2,t:3,mem:note||"Cleared the air and squashed the tension"});
      res.badges.push(love?"Air Cleared · Jealousy Cooled":"Air Cleared · +Trust");
      log("You and "+q.n+" cleared the air.");
    }
    if(love&&p.st===8){
      const plan=aiPlanAdd({k,kind:"commit",label:"Get back together with "+q.n});
      res.plan=plan;
      res.cta={kind:"commit",heart:true,label:"♥ Talk about getting back together",run:()=>sayRunPlan(plan,{in3d})};
    }
    return res;
  }

  if(rawAct==="tune"){
    if(firstAct){
      dk.acts.push(rawAct);
      if(typeof S.wear==="number"&&S.wear>0)S.wear=Math.max(0,S.wear-8);
      if(typeof xp==="function")xp("wrench",4);
      const edgeTag="ai:"+k+":"+S.leg;
      if(Array.isArray(S.edge)&&!S.edge.some(e=>e&&e.src===edgeTag)){
        S.edge.push({src:edgeTag,leg:S.leg,turn:.005});
        res.badges.push("-8% Wear · +Turn Edge");
      }else{
        res.badges.push("-8% Wear · +Wrench XP");
      }
      fxDo(k,{t:1,mem:note||"Shared a useful ski setup tip"});
      log(q.n+"'s setup tip shaved wear and dialed in your cornering.");
    }
    return res;
  }

  if(rawAct==="plan"){
    const act=sayInfer3dAct(k,(note||"")+" "+(o.say||""));
    const plan=aiPlanAdd({k,kind:"plan",label:note||("Meet up with "+q.n),act});
    res.plan=plan;
    if(firstAct){
      dk.acts.push(rawAct);
      fxDo(k,{b:1,t:1,mem:note||("Made plans to meet up with "+q.n)});
      res.badges.push("Plan Saved");
    }
    res.cta={kind:"plan",label:in3d?"Do it now: "+sayActLabel(act,q.n):"Follow through: "+plan.label,run:()=>sayRunPlan(plan,{in3d})};
    log("Saved plan with "+q.n+": "+(plan.label)+".");
    return res;
  }

  return res;
}

// The visit: the same person in the same slot. Leaving and coming back in the slot continues it. pre is how things stood
// when it opened (their trust, where you stood with them, a cold mood you had earned, a shut-down earlier today): what an
// action against you has to rest on, so nothing the model says inside the visit can earn it by itself.
function visit(k){
  const id=k+":"+now();
  if(!SAY.v||SAY.v.id!==id){const p=pp(k);SAY.v={id,k,hist:[],n:0,lastImpact:null,pre:{t:p.t,st:stage(k),cold:coldEarned(k),shut:p.shut===S.dn}}}
  return SAY.v;
}

// ---------- what a reply can do on the person's own account ----------
// Six actions against you, and one invitation (secret_invite, in sayApplyAction). The model only asks. Whether an action
// may be taken, and whether it has been earned, is decided here, twice: sayNeg lists what could land now and goes out with
// the line, so the prompt offers nothing else; the landing (sayScore) asks again. Who takes which: people.json acts when a
// pack has it, otherwise what the person is to you.
//   walk_out          anyone. Earned by how the visit opened (a cold mood you earned, done with you, a shut-down today, a
//                     lie on record with trust under 35, a broken promise, a missed demand) or by the second line today
//                     that landed badly. Two days of not speaking; once a person a day.
//   revoke_access     someone with a place of their own, at trust under 25 or when walking out is earned. Their place is
//                     closed to you and trust drops 3; once a day.
//   spread_rumor      a rival, a partner or an ex, the head of a lane, at trust under 35, a grudge of 50 or a line that
//                     landed badly. A secret they know gets out, else a blind item; once a person in three days.
//   issue_ultimatum   a creditor (pay), someone with a claim on you who knows of another (drop), a racer (beat), with no
//                     demand of theirs open. A demand, as the written game makes them.
//   tip_heat          a rival, an ex or the head of another lane, at trust under 25, where crime exists, with something
//                     to tell (dirty money, a run this leg, a bar showing, money owed on the river). Once a leg in all.
//   defect_or_betray  a partner with cause (a leaked secret kept from them, word since they became your partner of you
//                     with someone else, two lies, a missed demand): love's own ending, and it is final. Or someone close
//                     and neglected on your crew: three days gone, and the town hears. Once a person.
// A request that has not been earned is dropped; revoke_access and defect_or_betray then fall back to walking out.
const SAY_NEG=["walk_out","revoke_access","spread_rumor","issue_ultimatum","tip_heat","defect_or_betray"];
const SAY_MOOD=["up","flat","down","cold"];
const sayWho=(k,act,def)=>Array.isArray(P[k].acts)?P[k].acts.includes(act):!!def;
const sayRival=k=>P[k].ri!=null||!!P[k].guest;
const sayHead=k=>{const F=FAC();return Object.keys(F).find(f=>F[f].head===k)||""};
// Money owed to k: Boyd's, or a debt kept under their id.
const sayOwed=k=>k==="boyd"?S.debt.boyd||0:k!=="fav"&&k!=="since"&&typeof S.debt[k]==="number"?S.debt[k]:0;
// Someone else you are with that k knows of: not hidden, or word of the two of you has reached k. The one with most spark.
const sayOther=k=>Object.keys(S.pp).filter(o=>o!==k&&P[o]&&romOk(o)&&partnerK(o)
    &&(!S.pp[o].hid||arr(S.rumors).some(f=>!f.dead&&ROMTAG.has(f.tag)&&f.target===o&&f.knownBy.includes(k))))
  .sort((a,b)=>(S.pp[b].sp||0)-(S.pp[a].sp||0)||(a<b?-1:1))[0]||null;
// The kinds of deadline k could set now, inside the caps demands have (one open a person, three in all, two a person a leg).
function sayDems(k){
  if(!S||!P[k])return [];
  const g=leg(),live=cqDemands();
  if((g&&g.kind==="epi")||live.some(u=>u.k===k)||live.length>=3||arr(S.ult).filter(u=>u.kind==="demand"&&u.k===k&&u.leg===S.leg).length>=2)return [];
  const out=[];
  if(sayOwed(k)>=500)out.push("pay");
  if(romOk(k)&&claimK(k)&&sayOther(k))out.push("drop");
  // Beating someone on the water needs a race you could run: a racer who will still race you (world.js wIsGrudgeRacer:
  // not done with you), in town, and your ski not impounded.
  if(wIsGrudgeRacer(k)&&!S.impound&&HOOK.inTown(k))out.push("beat");
  return out;
}
// Word that has reached partner k of you with someone else since k became your partner (gossip.js clAt): a kiss, a night,
// a date, a photo, a clip or going official. A split, a drift, word from before, or word about k never counts.
const SAY_WORD=["kiss","tryst","date","seen","clip","official"];
function sayWord(k){
  const p=pp(k),t0=p.clAt!=null?p.clAt:(p.stDn!=null?p.stDn:S.dn)*SL().length;
  return arr(S.rumors).some(f=>!f.dead&&SAY_WORD.includes(f.tag)&&f.target&&f.target!==k&&f.at0>=t0&&f.knownBy.includes(k));
}
// c is {v (the visit), low (this line landed badly), n (lines today that landed badly, this one counted), dem (the kind of
// deadline asked for)}.
function sayWalkOk(k,c){
  const p=pp(k),pre=c.v.pre||{};
  return !!(pre.cold||pre.st<0||pre.shut||(p.lied>0&&pre.t<35)||(p.prom&&p.prom.ok===false)||(CQR().miss||{})[k]===S.leg||c.n>=2);
}
function sayNegOk(k,act,c){
  const q=P[k],g=leg();if(!S||!q||HOOK.lockOf(k)||(g&&g.kind==="epi"))return false;
  const p=pp(k),pre=c.v.pre||{},did=arr(saidK(k).acts).includes(act);
  switch(act){
    case "walk_out":return sayWho(k,act,true)&&!did&&sayWalkOk(k,c);
    case "revoke_access":{const at=venueOf(k);
      return sayWho(k,act,true)&&!did&&!!at&&!banAt(at)&&banCan(at)&&(pre.t<25||sayWalkOk(k,c))}
    case "spread_rumor":return sayWho(k,act,sayRival(k)||partnerK(k)||p.st===4||!!sayHead(k))&&!(p.sprDn!=null&&S.dn-p.sprDn<3)
      &&(pre.t<35||((S.rv[k]||{}).g||0)>=50||!!c.low||c.n>=2);
    case "issue_ultimatum":{const d=sayDems(k);return sayWho(k,act,true)&&(c.dem?d.includes(c.dem):d.length>0)}
    case "tip_heat":{const head=sayHead(k);
      return sayWho(k,act,sayRival(k)||p.st===4||(!!S.faction&&!!head&&head!==S.faction))&&!shieldK(k,"crime")&&crimeOk()&&pre.t<25
        &&CQR().tipLeg!==S.leg&&tipRoom()>0&&(S.dirty>0||lightBars()>=1||S.debt.boyd>0||arr(S.runs).some(x=>g&&x.dn>=legStart(g)))}
    case "defect_or_betray":
      if(p.defDn!=null||!sayWho(k,act,true))return false;
      if(partnerK(k))return S.sec.some(x=>!x.done&&x.out&&x.k!==k&&rumKept(x).includes(k))||sayWord(k)||p.lied>=2||(CQR().miss||{})[k]===S.leg;
      // Someone on your crew (or travelling with you) who is close and neglected: the same people the poach clock takes.
      return betrayers().includes(k)&&(arr((g||{}).crew).includes(k)||!!q.trav||!!p.trav);
  }
  return false;
}
// What could land now, for the request: each action as if this line were to land badly.
function sayNeg(k){const v=visit(k),c={v,low:true,n:(saidK(k).neg||0)+1};return SAY_NEG.filter(a=>sayNegOk(k,a,c))}
// Whether a private invitation could land: sp1 is the line's own spark (null when only asking whether one could).
function sayInvOk(k,sp1){
  return romOk(k)&&sayWho(k,"secret_invite",true)&&!HOOK.lockOf(k)&&!arr(saidK(k).acts).includes("secret_invite")
    &&["e","n"].includes(slotId(S.sl))&&!S.drunk&&!limitNow().restraint&&wRelDateOk(k)&&(sp1==null||sp1>=2);
}
// Carries out an action against you through the written game's own functions, and returns the caption its panel shows:
// "" if the game could not carry it out after all, and then nothing has changed. forced is the walk-out that a day's
// losses bring by themselves: it costs nothing more than the line already did.
function sayNegDo(k,act,o,forced){
  const q=P[k],p=pp(k),dk=saidK(k),n=q.n;let cap="";
  if(act==="walk_out"){
    if(lockSet(k,forced?{days:2,why:"walkout",cost:{b:0,t:0}}:{days:2,why:"walkout"}))cap=n+" is done talking to you. Give it days, not hours.";
  }else if(act==="revoke_access"){
    const at=venueOf(k);
    if(at&&banSet(at,{by:k,why:"revoked"})){trust(k,-3);cap="You're not welcome at "+L[at].n+". "+n+"'s word."}
  }else if(act==="spread_rumor"){
    // What k would pass on: never romance from the young or the shielded, never crime from someone shielded from it.
    p.sprDn=S.dn;rumorSpread(k,null,f=>rumTalks(k,f));cap=n+" is already talking. The town will hear it.";
  }else if(act==="issue_ultimatum"){
    const tpl=String(o.demand||""),owed=sayOwed(k);
    const u=sayDems(k).includes(tpl)?demandAdd(k,{tpl,o:tpl==="drop"?sayOther(k):tpl==="beat"?k:null,n:tpl==="pay"?cl(owed,500,8000):0,slots:6,shown:1,
      stake:tpl==="pay"&&k==="boyd"&&crimeOk()?"heat":undefined}):null;
    if(u)cap=u.label+".";
  }else if(act==="tip_heat"){
    if(tipHeat(cl(Math.round(+o.heat)||15,15,25))>0){CQ().tipLeg=S.leg;if(lightBars()>=2)descWrite(k);cap=n+" makes a call. The patrol has your hull."}
  }else if(act==="defect_or_betray"){
    if(partnerK(k)){p.defDn=S.dn;p.endLive=now();pq("end:"+k);cap=n+" is ending it."}
    else if(lockSet(k,{days:3,why:"defect"})){p.defDn=S.dn;rumorLog({tag:"defect",target:k});cap=n+" is taking other calls now."}
  }
  if(cap){if(!Array.isArray(dk.acts))dk.acts=[];dk.acts.push(act)}
  return cap;
}
// One reply lands, the same in the dialog and on the dock: the line is counted, its numbers are clamped and applied, the
// mood moves, the note is remembered, and what the reply does is carried out. Gains stop at SAY.cap a person a day; losses
// are never capped. A reply lifts a mood freely (a cold you earned thaws one step only, to down, as listening does),
// lowers it one step, and reaches cold only when the line landed badly, which makes it a cold you earned. Returns
// {gb, gt, gsp, neg, res}: neg is {act, cap} when an action against you landed, and then the conversation is over; res is
// what a deal gave (sayApplyAction).
function sayScore(k,o,in3d){
  const p=pp(k),v=visit(k),d=said(),dk=saidK(k),love=romOk(k);
  d.n++;dk.n++;v.n++;
  meet(k);p.cx=S.dn;
  const int=(x,lo,hi)=>cl(Math.round(+x)||0,lo,hi),room=sum=>Math.max(0,SAY.cap-Math.max(0,sum||0));
  let gb=int(o.bond,-6,4),gt=int(o.trust,-8,4),gsp=love?int(o.spark,-5,5):0;
  const sp1=gsp;
  if(gb>0)gb=Math.min(gb,room(dk.b));if(gt>0)gt=Math.min(gt,room(dk.t));if(gsp>0)gsp=Math.min(gsp,room(dk.sp));
  // A line that landed badly: a falling number, or a reply that asks to act against you.
  const raw=String(o.action||"none").toLowerCase().trim(),asked=SAY_NEG.includes(raw),low=gb<0||gt<0||gsp<0;
  if(low||asked)dk.neg=(dk.neg||0)+1;
  // A reply that asks to act against you is a line that landed badly even when its numbers do not fall, so it is judged
  // as one here, as it was counted as one above.
  const c={v,low:low||asked,n:dk.neg||0,dem:raw==="issue_ultimatum"?String(o.demand||"none"):""};
  let act=null,forced=false;
  if(asked){
    if(sayNegOk(k,raw,c))act=raw;
    else if((raw==="revoke_access"||raw==="defect_or_betray")&&sayNegOk(k,"walk_out",c))act="walk_out";
  }
  // Walking out has its own price (lockSet), in place of the line's bond and trust.
  if(act==="walk_out"){gb=0;gt=0}
  if(gb>0)dk.b=Math.max(0,dk.b||0)+gb;else dk.lb=(dk.lb||0)+gb;
  if(gt>0)dk.t=Math.max(0,dk.t||0)+gt;else dk.lt=(dk.lt||0)+gt;
  if(gsp>0)dk.sp=Math.max(0,dk.sp||0)+gsp;
  const fx={};if(gb)fx.b=gb;if(gt)fx.t=gt;if(gsp)fx.sp=gsp;
  const at=Math.max(0,SAY_MOOD.indexOf(p.mood)),to=SAY_MOOD.indexOf(o.mood);
  let cold=false;
  if(to>=0){
    let i=to<=at?to:at+1;
    if(i<at&&coldEarned(k))i=2;
    if(i===3&&at<3&&!(low||asked))i=2;
    if(i!==at){fx.mood=SAY_MOOD[i];cold=i===3}
  }
  const note=String(o.note||"").replace(/[\u0000-\u001f\u007f<>{}]/g," ").replace(/\s+/g," ").trim().slice(0,90);
  if(note&&!arr(p.mem).some(m=>String(m).toLowerCase()===note.toLowerCase()))fx.mem=note;
  fxDo(k,fx);
  if(cold)p.coldDn=S.dn;
  // A day's losses with one person reaching trust 16 or bond 12: they walk out, whatever the reply asked for.
  const g=leg();
  if(!act&&low&&((dk.lt||0)<=-16||(dk.lb||0)<=-12)&&!HOOK.lockOf(k)&&!(g&&g.kind==="epi")&&!arr(dk.acts).includes("walk_out")){act="walk_out";forced=true}
  let neg=null,res={badges:[],plan:null,cta:null,didFollow:false};
  if(act){const cap=sayNegDo(k,act,o,forced);if(cap)neg={act,cap,forced}}
  if(!neg)res=sayApplyAction(k,o,{in3d:!!in3d,sp1});
  // The word that went out with this line (sayRum) has now been said to your face: the greeting will not repeat it.
  for(const id of arr(v.rum)){const f=arr(S.rumors).find(x=>x.id===id);if(f&&!f.read.includes(k))f.read.push(k)}
  return {gb,gt,gsp,neg,res};
}
// An action against you plays as one panel: what they said, then what it did, in the game's own words. The conversation
// is over, and leaving the panel spends the slot, as leaving any conversation does.
function sayNegScene(k,say,cap){
  const q=P[k],v=visit(k);
  sayVoiceStop();v.lastImpact=null;HOOK.shut();
  modal(q.n,`<p class="say"><b>${esc(q.n)}</b> ${esc(say)}</p><p class="cap">${esc(cap)}</p>`,[["Go on",()=>sayBye(k)]],0,sayPanel(k,!!v.remote));
}
// The lines left to say to k now. Someone who is not speaking to you (a lockout, conseq.js) takes none, which also takes
// "in your own words" off every menu that offers it.
const sayLeft=k=>{if(HOOK.lockOf(k))return 0;const id=k+":"+now(),vn=SAY.v&&SAY.v.id===id?SAY.v.n:0;return Math.min(SAY.visit-vn,SAY.day-said().n,SAY.person-saidK(k).n)};
const sayRemote=(k,o)=>o&&o.remote!=null?!!o.remote:HOOK.where(k)!==S.at;
// The panel: the place (or the phone) with the person's face, the words over it.
const sayPanel=(k,remote)=>({kind:"card",bg:remote?"black":S.at,who:[[k,pp(k).mood]]});

// Contextual starter prompt chips so players immediately see what live AI chat can trigger (strictly age & shield safe).
function sayPrompts(k,in3d){
  if(!P||!P[k])return [];
  const q=P[k], p=pp(k), love=typeof romOk==="function"&&romOk(k);
  const role=String(q.role||"").toLowerCase();
  const canDrink=!(typeof youngK==="function"&&youngK(k))&&(typeof wDrinkOk!=="function"||wDrinkOk(k))&&!(typeof shieldK==="function"&&shieldK(k,"nightlife"));
  const list=[], push=(t,cls="")=>{if(t&&!list.some(x=>x.t===t))list.push({t,cls});};
  if(love){
    if((p.jl||0)>=20||p.mood==="cold"||p.st===8)push("Stop dodging me — let's clear the air.","rom");
    else if(typeof HOOK.heartOk==="function"&&HOOK.heartOk(k,{heart:true,gate:"ask"}))push("Skip this crowd. Slip away with me tonight?","rom");
    else if((p.sp||0)>=25||(p.b||0)>=35)push("You've been looking at me all night — say it.","rom");
    else push("Meet me by the quiet end of the pier?","rom");
  }
  if(typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k))push("Put money on the buoys — line up against me.","hot");
  if(/mechanic|wrench|fabricator|hull|shop/.test(role)||(S&&(S.wear||0)>=18))push("Dial in my ski — what's hiding half a second?","hot");
  if(/music|rapper|dj|producer|singer|club|artist/.test(role)||k==="lux")push("Drop a late set at the east stage with me?","hot");
  if(canDrink)push("Let me buy you a strong drink at Velvet Tide.");
  if(!in3d&&(typeof walk3Ok!=="function"||walk3Ok(S.at)))push("Walk the dark end of the marina with me.");
  push("Who's talking big in the paddock this week?");
  push("Watch the water with me for a minute?");
  return list.slice(0,3);
}

// ---------- Voice-to-Voice Live AI (browser-native SpeechRecognition mic + per-character TTS replies) ----------
const SAY_VOICE={rec:null,recBtn:null,active:false};
const sayMicOk=()=>typeof window!=="undefined"&&!!(window.SpeechRecognition||window.webkitSpeechRecognition);
const sayVoiceOk=()=>typeof window!=="undefined"&&!!window.speechSynthesis&&typeof SpeechSynthesisUtterance==="function";
function sayVoiceOn(){
  if(!sayVoiceOk())return false;
  try{return localStorage.getItem("tour.voice")==="1";}catch(e){return false;}
}
function sayVoiceToggle(){
  if(!sayVoiceOk())return false;
  const next=!sayVoiceOn();
  try{localStorage.setItem("tour.voice",next?"1":"0");}catch(e){}
  if(!next)sayVoiceStop();
  return next;
}
function sayVoiceStop(){
  if(SAY_VOICE.rec){try{SAY_VOICE.rec.abort();}catch(e){} SAY_VOICE.rec=null;}
  if(SAY_VOICE.recBtn){SAY_VOICE.recBtn.classList.remove("live");SAY_VOICE.recBtn=null;}
  SAY_VOICE.active=false;
  if(sayVoiceOk()){try{window.speechSynthesis.cancel();}catch(e){}}
}
function saySpeak(k,text){
  if(!sayVoiceOk()||!text)return;
  const clean=String(text).replace(/[*_`~#<>]/g,"").replace(/\s+/g," ").trim();
  if(!clean)return;
  try{
    const ss=window.speechSynthesis;
    ss.cancel();
    const u=new SpeechSynthesisUtterance(clean);
    const q=(P&&P[k])||{};
    const fem=typeof castOfK==="function"&&q.cast?castOfK(k)==="w":q.g==="she";
    let h=0;for(let i=0;i<String(k||"").length;i++)h=(h*31+String(k).charCodeAt(i))|0;
    const uHash=Math.abs(h);
    const voices=ss.getVoices?ss.getVoices().filter(v=>/^en/i.test(v.lang||"")):[];
    if(voices.length){
      const femRe=/samantha|victoria|karen|moira|tessa|serena|ava|allison|zira|aria|jenny|natasha|female|woman/i;
      const maleRe=/daniel|alex|aaron|fred|oliver|arthur|david|mark|guy|ryan|male|man/i;
      const pref=voices.filter(v=>fem?femRe.test(v.name):maleRe.test(v.name));
      const pool=pref.length?pref:voices;
      u.voice=pool[uHash%pool.length];
    }
    u.pitch=(fem?1.04:0.93)+((uHash%7)-3)*0.025;
    u.rate=0.98+((uHash>>3)%5)*0.02;
    u.volume=0.95;
    ss.speak(u);
  }catch(e){}
}
function sayMicToggle(inpId,btn,onAutoSend){
  if(!sayMicOk())return;
  if(SAY_VOICE.active){sayVoiceStop();return;}
  try{
    if(sayVoiceOk())window.speechSynthesis.cancel();
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    const rec=new SR();
    rec.lang="en-US"; rec.interimResults=true; rec.maxAlternatives=1; rec.continuous=false;
    SAY_VOICE.rec=rec; SAY_VOICE.recBtn=btn||null; SAY_VOICE.active=true;
    if(btn)btn.classList.add("live");
    let finalTxt="";
    rec.onresult=ev=>{
      let txt="";
      for(let i=ev.resultIndex;i<ev.results.length;i++){
        txt+=ev.results[i][0].transcript;
        if(ev.results[i].isFinal)finalTxt=txt;
      }
      const inp=$(inpId);
      if(inp&&txt.trim()){
        inp.value=txt.trim().slice(0,200);
        inp.dispatchEvent(new Event("input",{bubbles:true}));
      }
    };
    const done=()=>{
      const sendTxt=finalTxt.trim();
      SAY_VOICE.rec=null;
      if(SAY_VOICE.recBtn){SAY_VOICE.recBtn.classList.remove("live");SAY_VOICE.recBtn=null;}
      SAY_VOICE.active=false;
      if(sendTxt&&typeof onAutoSend==="function")onAutoSend(sendTxt);
    };
    rec.onerror=done; rec.onend=done;
    rec.start();
  }catch(e){sayVoiceStop();}
}
if(typeof document!=="undefined"){
  document.addEventListener("visibilitychange",()=>{if(document.hidden)sayVoiceStop();});
}

function sayOpen(k,o){
  if(!P[k])return;
  const v=visit(k),q=P[k],p=pp(k),left=sayLeft(k),remote=sayRemote(k,o);v.remote=remote;
  if(o&&o.owe)v.owe=1;
  if(o&&o.seed){
    const sd=String(o.seed).replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,200);
    const last=v.hist[v.hist.length-1];
    if(sd&&(!last||last.r!=="them"||last.t!==sd)){v.hist.push({r:"them",t:sd});v.hist=v.hist.slice(-8)}
  }
  const hist=v.hist.slice(-4).map(h=>`<p class="say${h.r==="me"?" me":""}"><b>${h.r==="me"?"You":esc(q.n)}</b> ${esc(h.t)}</p>`).join("");
  const ch=[];
  let x=hist;
  const imp=v.lastImpact;
  if(imp&&imp.badges&&imp.badges.length){
    x+=`<div class="say-imp">${imp.badges.map(b=>`<span>${esc(b)}</span>`).join("")}</div>`;
  }
  if(left>0&&sayOn()){
    const chips=sayPrompts(k,false);
    const chipHtml=chips.length?`<div class="say-chips" aria-label="Conversation ideas">${chips.map(c=>`<button type="button" class="say-chip${c.cls?" "+c.cls:""}" data-saychip="${esc(c.t)}">${esc(c.t)}</button>`).join("")}</div>`:"";
    const micBtn=sayMicOk()?`<button type="button" class="say-mic" data-saymic="say" aria-label="Speak line with microphone" title="Speak with mic">🎙</button>`:"";
    const vOn=sayVoiceOn();
    const spkBtn=sayVoiceOk()?`<button type="button" class="say-spk${vOn?" on":""}" data-sayvoice="${esc(k)}" aria-label="${vOn?"Mute character voice":"Speak character replies aloud"}" title="${vOn?"Voice on":"Voice off"}">${vOn?"🔊":"🔇"}</button>`:"";
    x+=`<label class="sayl" for="say">${remote?"On the phone with ":"Say something to "}${esc(q.n)}</label>`+
      `<div class="say-in-row"><input id="say" class="sayin" type="text" maxlength="200" autocomplete="off" autocapitalize="sentences" enterkeyhint="send" aria-describedby="say-note">${micBtn}${spkBtn}</div>`+
      chipHtml+
      `<p class="fine" id="say-note">An AI model reads what you type and replies in character. Deals you make carry into the game. So does a line that lands badly.</p>`;
    // Say it waits for words: a tap with nothing typed would only redraw this.
    ch.push(["Say it",()=>saySend(k),true]);
  // Not speaking to you: no words go through. Leaving closes the panel, and spends the slot only if one was owed.
  }else if(HOOK.lockOf(k))x=`<p class="cap">${esc(q.n)} isn't speaking to you.</p>`;
  else x+=`<p class="cap">${esc(q.n)} has said enough for now.</p>`;
  if(imp&&imp.cta&&typeof imp.cta.run==="function"&&!HOOK.lockOf(k)){
    ch.push([imp.cta.label,()=>{const fn=imp.cta.run; v.lastImpact=null; sayVoiceStop(); HOOK.shut(); fn();}]);
  }
  ch.push(["Leave it there",()=>sayBye(k)]);
  if(!v.owe)ch.push(["Back to written choices",()=>sayBack(k)]);
  modal(q.n,x,ch,0,sayPanel(k,remote));
}
// Typing turns Say it on; Enter sends; tapping a starter chip fills #say and enables Say it; mic & voice buttons work inline.
root.addEventListener("click",e=>{
  const mic=e.target&&e.target.closest?e.target.closest("[data-saymic]"):null;
  if(mic){
    e.stopPropagation();
    const inpId=mic.getAttribute("data-saymic")||"say";
    sayMicToggle(inpId,mic,txt=>{
      const b=$("sheet")&&$("sheet").querySelector('[data-ch="0"]');
      if(inpId==="say"&&b&&!b.disabled)b.click();
    });
    return;
  }
  const spk=e.target&&e.target.closest?e.target.closest("[data-sayvoice]"):null;
  if(spk){
    e.stopPropagation();
    const k=spk.getAttribute("data-sayvoice");
    const on=sayVoiceToggle();
    spk.classList.toggle("on",on);
    spk.textContent=on?"🔊":"🔇";
    if(on&&k&&S&&P&&P[k]){
      const v=visit(k),lastThem=[...v.hist].reverse().find(h=>h.r==="them");
      if(lastThem)saySpeak(k,lastThem.t);
    }
    return;
  }
  const chip=e.target&&e.target.closest?e.target.closest("[data-saychip]"):null;
  if(!chip)return;
  const inp=$("say");
  if(!inp)return;
  inp.value=chip.getAttribute("data-saychip")||"";
  inp.dispatchEvent(new Event("input",{bubbles:true}));
  try{inp.focus();}catch(err){}
});
root.addEventListener("input",e=>{
  if(!e.target||e.target.id!=="say"||!modal.ch[0]||modal.ch[0][0]!=="Say it")return;
  const on=!!e.target.value.trim();modal.ch[0][2]=!on;
  const b=$("sheet")&&$("sheet").querySelector('[data-ch="0"]');if(b)b.disabled=!on;
});
root.addEventListener("keydown",e=>{
  if(!e.target||e.target.id!=="say"||e.key!=="Enter")return;
  e.preventDefault();e.stopPropagation();
  const b=$("sheet")&&$("sheet").querySelector('[data-ch="0"]');if(b&&!b.disabled)b.click();
});

// Compact latest race & series context (omitted before any race is run; never carries player name or number).
function sayRace(){
  const ls=legs(),res=S.res||{};let g=null,x=null,mid=0;
  for(let i=ls.length-1;i>=0;i--){const lg=ls[i],r=res[lg.id];if(r&&r.done&&!r.skipped){g=lg;x=r;break}}
  if(!x){const cur=leg(),r=cur&&res[cur.id];if(r&&r.m1){g=cur;x=r;mid=1}}
  const tab=S.tab||{};
  if(!x&&!tab.pos&&!(S.grudge&&(S.grudge.w||S.grudge.l))&&!(S.mic&&S.mic.kind))return null;
  const o={};
  if(x&&g){
    if(g.c)o.leg=g.c;
    if(mid){
      o.mid=1;
      if(x.m1.out)o.band="dnf";else if(x.m1.p)o.p=x.m1.p;
      if(x.crash)o.crash=1;
      if(arr(x.mahead).length)o.beat=arr(x.mahead).slice(0,2);
      if(arr(x.mbehind).length)o.lost=arr(x.mbehind).slice(0,2);
    }else{
      if(x.p)o.p=x.p;if(x.band)o.band=x.band;
      if(x.crash)o.crash=1;if(x.holeshot||x.hs1)o.hs=1;
      if(arr(x.ahead).length)o.beat=arr(x.ahead).slice(0,2);
      if(arr(x.behind).length)o.lost=arr(x.behind).slice(0,2);
    }
    if(x.calledout)o.call=x.calledout;
  }
  if(tab.pos){
    o.pos=tab.pos;
    if(tab.gap)o.gap=tab.gap;
    if(tab.leaderk)o.ldr=tab.leaderk;
    if(tab.wins)o.wins=tab.wins;
    if(tab.streak>=2)o.streak=tab.streak;
  }
  if(S.grudge&&(S.grudge.w||S.grudge.l)){
    o.gr={w:S.grudge.w|0,l:S.grudge.l|0};
    if(S.grudge.last&&S.grudge.last.k)o.gr.vs=S.grudge.last.k;
  }
  if(S.mic&&S.mic.kind)o.mic=S.mic.kind;
  return Object.keys(o).length?o:null;
}
// Compact rivalry snapshot when speaking to a track rival (Camille, Nico).
function sayRv(k){
  const q=P[k],x=q&&q.ri!=null&&S.rv&&S.rv[k];if(!x)return null;
  const o={g:Math.round(x.g||0),r:Math.round(x.r||0)},h=arr(x.h2h);
  if((h[0]||0)+(h[1]||0)>0){o.w=h[0]|0;o.l=h[1]|0}
  return o;
}
// Compact relationship & heat dynamics (omitted when none apply).
function sayRel(k,p,love){
  const q=P[k],o={};
  if(love){
    const clm=typeof claimK==="function"?claimK(k):(typeof claimOf==="function"&&claimOf(k));
    if(clm&&p.cx!=null&&p.cx>=0&&S.dn-p.cx>=3)o.days=S.dn-p.cx;
    const others=(typeof claimsK==="function"?claimsK():typeof claims==="function"?claims():[]).filter(x=>x!==k);
    if((clm||(p.jl||0)>=25)&&others.length)o.other=1;
    if((clm||(p.sp||0)>=25)&&others.some(x=>HOOK.inTown(x)))o.tr=1;
    if(p.st===8)o.brk=1;
    if(p.excl)o.excl=1;
  }
  if(p.lied>0)o.lied=1;
  if(p.prom&&p.prom.ok===false)o.prom="broken";
  const bars=typeof lightBars==="function"?lightBars():0;
  if(bars>=2&&!(CITY0&&CITY0.crime===false)&&!(q&&arr(q.shield).includes("crime")))o.heat=bars;
  return Object.keys(o).length?o:null;
}
// Compact capability flags so Gemini knows what real game outcomes are possible right now: the deals, and what this
// person could do against you (neg), the kinds of deadline (dem) and a private invitation (inv).
function sayCaps(k,love,remote){
  const o={};
  if(love&&typeof HOOK.heartOk==="function"&&HOOK.heartOk(k,{heart:true,gate:"ask"}))o.date=1;
  if(love&&typeof wRelDefineStep==="function"&&wRelDefineStep(k))o.commit=1;
  if(typeof wIsGrudgeRacer==="function"&&wIsGrudgeRacer(k))o.race=1;
  if(!remote&&(typeof walk3Ok!=="function"||walk3Ok(S.at)))o.walk=1;
  const neg=sayNeg(k);if(neg.length)o.neg=neg;
  if(neg.includes("issue_ultimatum"))o.dem=sayDems(k);
  if(love&&sayInvOk(k,null))o.inv=1;
  return Object.keys(o).length?o:null;
}
// The two things that have reached k about you and have not been said yet, as a tag and the id of whoever each is about:
// the server writes the sentence. They are chosen once a visit, so the scene stays the same from line to line.
function sayRum(k,v){
  if(!v.rum)v.rum=rumPick(k).map(f=>f.id);
  return v.rum.map(id=>arr(S.rumors).find(f=>f.id===id&&!f.dead)).filter(Boolean).map(f=>({t:f.tag,o:f.target||""}));
}
// The deadlines k would know of: their own demands and ultimatums, and anyone's demand for money or a race.
function sayUlts(k){
  const n4=SL().length,out=[];
  for(const u of arr(S.ult)){
    if(u.done||out.length>=3)continue;
    const own=u.k===k,t=u.kind==="demand"?u.tpl:"ult";
    if(!own&&t!=="pay"&&t!=="beat")continue;
    const row={t,left:Math.max(0,(u.dueSl!=null?u.due*n4+u.dueSl:(u.due+1)*n4)-now())};
    if(own)row.own=1;if(u.o)row.o=u.o;
    out.push(row);
  }
  return out;
}
// The body: short fields only, as tour-talk.mts reads them.
function sayBody(k,t,remote){
  const q=P[k],p=pp(k),v=visit(k),love=typeof romOk==="function"&&romOk(k);
  const place=(L[S.at]&&L[S.at].n)||S.at||"";
  const seen=new Set(),mem=[];
  for(const m of arr(p.mem)){const s=String(m).slice(0,90),key=s.toLowerCase();if(s&&!seen.has(key)){seen.add(key);mem.push(s);if(mem.length>=4)break}}
  const kn=p.know>=70?3:p.know>=50?2:p.know>=30?1:cl(p.know|0,0,3);
  const b={c:q.c,who:k,say:t,at:(place.length<=12?place:S.at||"").slice(0,12),hour:hourNow(),day:Math.max(1,S.dn-dnOf((legs()[0]||{}).from||"2026-11-01")+1),
    mood:p.mood,stage:stage(k),know:kn,bond:Math.round(p.b),trust:Math.round(p.t),wo:Math.round(p.wo||0),
    mem,hist:v.hist.slice(-6).map(h=>({r:h.r,t:h.t.slice(0,200)})),remote};
  if(S.c&&(q.c==="tr"||S.c!==q.c))b.town=S.c;
  const c=q.cast?castOfK(k):null;if(c)b.cast=c;
  // Romance goes only with someone who can be romanced; for the young and the shielded nothing of it is sent.
  if(love){const tell=typeof sparkTell==="function"?sparkTell(k):"";
    b.state=p.st|0;b.spark=tell==="Cooling"?"cooling":String([80,60,40,20].find(n=>(p.sp||0)>=n)||0);b.jl=Math.round(p.jl||0)}
  const rc=sayRace();if(rc)b.race=rc;
  const rv=sayRv(k);if(rv)b.rv=rv;
  const rl=sayRel(k,p,love);if(rl)b.rel=rl;
  const cp=sayCaps(k,love,remote);if(cp)b.caps=cp;
  // The consequence spine: word that has reached them, your lane and whether it is theirs, deadlines, and whether you
  // have already pushed today (a shut-down, or a second push of a kind) or are under their gate.
  const rum=sayRum(k,v);if(rum.length)b.rum=rum;
  if(S.faction){const F=FAC(),mine=F[S.faction],theirs=Object.keys(F).find(f=>F[f].head===k||arr(F[f].key).includes(k));
    if(mine)b.fac={f:S.faction,own:theirs?(theirs===S.faction?1:-1):0}}
  const ul=sayUlts(k);if(ul.length)b.ults=ul;
  // Listening twice is not pushing: only the pushes resistance counts (conseq.js rxAdd) are read here.
  if(p.shut===S.dn||(p.rx&&p.rx.dn===S.dn&&Object.entries(p.rx.n||{}).some(([kind,x])=>kind!=="listen"&&x>=2)))b.push=1;
  if(!gatePass(k))b.gate=1;
  return b;
}
function saySend(k){
  const el=$("say"),t=(el?el.value:"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,200),v=visit(k),q=P[k],remote=!!v.remote;
  if(!t||sayLeft(k)<=0||!sayOn())return sayOpen(k,{remote});
  const my=++SAY.seq,ctl=typeof AbortController==="function"?new AbortController():null,to=setTimeout(()=>ctl&&ctl.abort(),SAY.wait);
  modal(q.n,`<p class="say me"><b>You</b> ${esc(t)}</p><p class="cap" role="status">${esc(q.n)} thinks about that.</p>`,
    [["Never mind",()=>{SAY.seq++;clearTimeout(to);ctl&&ctl.abort();sayOpen(k,{remote})}]],0,sayPanel(k,remote));
  let st=0;
  fetch(SAY.url,{method:"POST",headers:{"content-type":"application/json"},signal:ctl?ctl.signal:undefined,body:JSON.stringify(sayBody(k,t,remote))})
    .then(r=>{st=r.status;if(!r.ok)throw st;return r.json()})
    .then(o=>{clearTimeout(to);if(my===SAY.seq)sayLand(k,t,o)})
    .catch(()=>{clearTimeout(to);if(my!==SAY.seq)return;
      if(st===403||st===404||st===405||st===503)SAY.off=1;else if(st===429)SAY.until=SAY.now()+60000;
      sayFail(k,st)});
}
// The reply lands: shown escaped, and everything it changes goes the way a tap's changes do (did1): the numbers and what
// the reply does (sayScore), then either the box again for the next line, or, when the reply acted against you, one panel
// that ends the conversation.
function sayLand(k,t,o){
  const q=P[k],v=visit(k),say=String(o&&o.say||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,420);
  if(!say||S.over)return sayFail(k,0);
  if(o.crisis){HOOK.shut();modal("A moment out of the game",`<p>${esc(say)}</p>`,[["Back to the game",()=>sayOpen(k,{remote:v.remote})]]);return}
  const love=typeof romOk==="function"&&romOk(k),more=[];
  did1(()=>{
    const spBefore=love&&typeof sparkTell==="function"?sparkTell(k):"";
    const r=sayScore(k,o,false),gb=r.gb,gt=r.gt,gsp=r.gsp;
    if(v.n===1)xp("charm");
    v.hist.push({r:"me",t},{r:"them",t:say});v.hist=v.hist.slice(-8);
    log(q.n+": "+say);blog(q.n+": "+say);
    if(r.neg){sayNegScene(k,say,r.neg.cap);return}
    const spAfter=love&&typeof sparkTell==="function"?sparkTell(k):"";
    if(gsp>0&&spAfter&&spAfter!==spBefore)more.push(q.n+": "+spAfter);
    const impBadges=[];
    if(gb)impBadges.push((gb>0?"+":"")+gb+" Bond");
    if(gt)impBadges.push((gt>0?"+":"")+gt+" Trust");
    if(gsp)impBadges.push(gsp>0?"♥ Spark up":"Spark cooled");
    for(const b of r.res.badges){impBadges.push(b);more.push(q.n+": "+b)}
    v.lastImpact=(impBadges.length||r.res.cta)?{badges:impBadges,cta:r.res.cta}:null;
    HOOK.shut();sayOpen(k,{remote:v.remote});
  });
  // What changed pops up from did1; the spark tell and what a deal gave are added to it.
  if(more.length)HOOK.toast(more);
  if(sayVoiceOn())saySpeak(k,say);
}
function sayFail(k,st){
  const v=visit(k);HOOK.shut();
  const why=st===429?"Too many lines too fast. Give it a minute.":SAY.off?"Live dialogue is switched off right now.":"Live dialogue is unavailable right now.";
  const ch=[];
  if(!v.owe)ch.push(["Back to written choices",()=>sayBack(k)]);
  ch.push(["Leave it there",()=>sayBye(k)]);
  modal(P[k].n,`<p class="cap" role="status">${esc(why)} You can keep talking with the written choices.</p>`,
    ch,0,sayPanel(k,!!v.remote));
}
// Back to the menu, the conversation goes on. Leaving after live lines spends the slot, as a chat does; leaving before
// saying anything does not.
function sayBack(k){
  sayVoiceStop();
  const v=visit(k),m=talkMenu(k).map(c=>c[0]==="Leave"&&(v.n||v.owe)?["Leave",()=>sayBye(k)]:c);
  modal(P[k].n,"",m,0,{bg:v.remote?"black":S.at,who:[[k,pp(k).mood]]});
}
function sayBye(k){sayVoiceStop();const v=visit(k);if((v.n||v.owe)&&!v.spent){v.spent=1;afterScene(1)}}

if(window.__tourTest)window.__k8=Object.assign(window.__k8||{},{SAY,sayBody,sayOpen,sayPrompts,said,visit,sayLeft,sayLand,sayApplyAction,aiPlans,sayRunPlan,
  sayScore,sayNeg,sayNegOk,sayDems,sayInvOk});
