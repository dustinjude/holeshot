// ---------- a bigger city ----------
// Joined into city.js at //@world. The fourth pass made the city larger: six more places, and what there is to do at each.
// The laundromat under your studio (odd jobs, the lost-and-found), the Boardwalk (fishing, the arcade, working the crowd, a
// fortune machine), the Night Market (cheap food, a stall for the night, Mama Lu's circle), Hutch's Yard (picking the stacks,
// stripping wrecks, the dog), Crown Point (yacht work, a charter, an exhibition ride) and the Tide Room, the dance club
// (dancing, dance-offs, lessons, the door, promoting a night). State is in S.w. Everything here is once a day unless it says
// otherwise, so no one place is the answer to every day.

// A function declaration, because the save is first made before this part of the file has run.
function freshW(){return {wash:0,fold:0,job:0,bin:0,fish:0,rod:0,arc:0,busk:0,fort:0,stall:0,ci:{n:0,day:0,got:0},scr:0,pick:0,strip:0,ball:0,part:0,det:0,chart:0,exh:0,dn:0,dance:0,off:0,door:0,promo:0,less:0,owed:0,line:0,boil:0,dw:{}}}
// Dancing is learned on the floor: a level from 0 to 5, like the four skills, kept here because only the club uses it.
const dlvl=()=>Math.min(5,Math.floor(S.w.dn/3));
const dxp=n=>{const a=dlvl();S.w.dn+=n;if(dlvl()>a)log("Dancing went up to level "+dlvl()+".")};
// Clean clothes today: people with money tip better when you don't smell like the lake.
const fresh2=()=>S.w.wash===S.day;
const once=k=>S.w[k]!==S.day;
// The night a small hour belongs to: 2am is still last night at the club and the market, though the date has turned.
const nite=()=>S.day-(S.h<6?1:0);
const onceN=k=>S.w[k]!==nite();
const near=k=>where(k)===S.at&&pp(k).met&&stage(k)>=0;
const ODD=[["Carry a couch up three flights for a man who measured nothing","fight"],["Walk four dogs at once for a woman with a broken ankle","charm"],["Hang flyers for Sunday's second line on every pole for ten blocks","charm"],
 ["Haul storm debris out of a back yard that's had it since the last one","fight"],["Paint a stoop the exact green it already was","wrench"],["Set up two hundred folding chairs for a repast","fight"],
 ["Get a window unit out of a second-floor window without killing anybody","wrench"],["Drive a wedding cake across town in the back of a pickup, slowly","drive"]];
const CATCH=["a speckled trout","a redfish with one spot","a catfish that croaks at you","two blue crabs holding on out of spite","a sheepshead with human teeth"];
const FORTUNE=["The water remembers. So does your landlady.","A stranger will owe you. Collect politely.","Beware a man who counts out loud.","You will be offered a dance. Take it.","The fast way is the wet way.","Someone is feeding the dog behind your back.",
 "What you fix today you will race on tomorrow.","Pay what you owe before the band comes round the corner.","A door man knows your name. That is not always good news.","The thing you are looking for is under something you already moved."];

// ---- a game of timing ----
// The dance floor is played, not rolled: a ring closes on a pad once a beat and you tap as it lands. o is {title, sub, bpm, n
// (beats that count), skip (the words on the way round it), col}. done(p) is told how it went, 0 to 1, or null when the
// player took the way round; the caller then rolls, as it did before there was a game. Underneath it is an ordinary dialog
// with one ordinary button, so a bot, a test, or anyone who would rather not play can always get past it.
function tapGame(o,done){
  // something else has the screen (a day turned over and wants to say so): no game, just the roll
  if(open()||S.over)return done(null);
  const n=o.n||16,iv=60000/(o.bpm||108),lead=4,hit=new Array(lead+n).fill(null),sheet=$("sheet");
  let start=performance.now()+500,last=start-500,beat=-1,raf=0,over=0,combo=0;
  sheet.className="sheet tapg";
  sheet.innerHTML=`<h3>${o.title}</h3><p class="note">${o.sub||"Tap as each ring lands on the pad."}</p><div class="tgstage" id="tgstage" style="--c:${o.col||"#ff3d7f"}"><div class="tgring" id="tgring"></div><div class="tgpad" id="tgpad"><b id="tgcount"></b></div><div class="tgsay" id="tgsay"></div><div class="tgbar"><i id="tgbar"></i></div></div><div class="acts"><button data-ch="0">${o.skip||"Just dance"}</button></div>`;
  const ring=$("tgring"),pad=$("tgpad"),cnt=$("tgcount"),say=$("tgsay"),bar=$("tgbar");
  const stop=()=>{over=1;cancelAnimationFrame(raf)};
  const tell=(t,c)=>{say.textContent=t;say.className="tgsay "+c};
  const score=()=>hit.slice(lead).reduce((a,b)=>a+(b||0),0)/n;
  // the way round: the dialog's own button, handled like any other choice
  modal.ch=[[o.skip||"Just dance",()=>{stop();done(null)}]];modal.cur=null;
  $("modal").classList.add("show");sheet.scrollTop=0;
  $("tgstage").addEventListener("pointerdown",e=>{
    e.preventDefault();if(over)return;
    const now=performance.now(),j=Math.round((now-start)/iv);
    if(j<lead||j>=lead+n||hit[j]!=null)return;
    const err=Math.abs(now-(start+j*iv));
    hit[j]=err<=105?1:err<=200?.6:0;combo=hit[j]?combo+1:0;
    tell(hit[j]===1?"Perfect":hit[j]?"Good":"Off the beat",hit[j]?"good":"bad");
    pad.classList.add("hit");setTimeout(()=>pad.classList.remove("hit"),90);
    if(hit[j]&&AC&&sndOn())tone(hit[j]===1?880:660,0,.08,"triangle",.05);
  });
  const frame=now=>{
    if(over)return;
    if(now-last>400)start+=now-last;   // the page was in the background: the music waits
    last=now;
    const t=(now-start)/iv,b=Math.floor(t);
    if(b>beat&&b>=0&&b<lead+n){beat=b;
      if(AC&&sndOn()){tone(b%4?70:95,0,.13,"sine",.09);if(b%2)tone(3200,0,.03,"square",.012)}
      cnt.textContent=b<lead-1?String(lead-1-b):b===lead-1?"GO":combo>1?combo:"";
      if(b<lead)tell(b===lead-1?"":"Get ready","")}
    // a beat nobody tapped is a miss once its window has gone by
    for(let j=lead;j<Math.min(lead+n,b+1);j++)if(hit[j]==null&&now>start+j*iv+200){hit[j]=0;combo=0;tell("Missed","bad")}
    const f=t<0?1:1-(t-Math.floor(t));   // 1 just after a beat, 0 as the next one lands
    ring.style.transform="scale("+(1+1.5*f).toFixed(3)+")";ring.style.opacity=(t>=lead+n-1?0:.35+.65*(1-f)).toFixed(2);
    bar.style.width=Math.max(0,Math.min(100,(t-lead+1)/n*100)).toFixed(1)+"%";
    if(t>=lead+n-.5){stop();const p=score(),got=hit.slice(lead).filter(x=>x).length;
      tell(p>=.85?"You owned it":p>=.6?"That'll do":p>=.35?"You survived":"Two left feet",p>=.6?"good":"bad");cnt.textContent=got+"/"+n;
      modal.ch=[["...",0]];sheet.querySelector(".acts").innerHTML="";
      setTimeout(()=>{$("modal").classList.remove("show");did1(()=>{done(p);if(!open()&&MQ.length&&!S.over)draw(...MQ.shift())})},1100);
      return}
    raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
}
// How a turn on the floor went when it was not played: a roll that leans on how well you dance.
const danceRoll=()=>Math.max(0,Math.min(1,.25+.11*dlvl()+r()*.4));

// What the radio says on a morning with no news of yours in it.
const AIR=["Ninety-four today and a heat index nobody wants to hear. Storms after three, same as yesterday, same as tomorrow.","Street flooding uptown after last night's rain. If your corner has a canoe on it, that's the neighbors being funny.",
 "The streetcar's running twenty minutes behind. The streetcar would like you to know it has been running since before you were born.","Second line Sunday steps off at one. Route's on the pole outside wherever you buy your beer.",
 "Red beans in every pot in the city today. If it's not Monday where you are, check your calendar.","Tropical something in the Gulf, eleven days out. Fill your tub, laugh about it, fill it anyway.",
 "The pumps are all working this morning, says the city, in the voice of a man describing his own cooking.","Crawfish are running small and dear this week. The caller on line two has opinions about why.",
 "A brass band was cited for noise at 2 a.m. The band has asked the court what, exactly, the city thinks it is for.","Lake's flat as a plate this morning. Riders call that glass. Fishermen call it Tuesday.",
 "Carnival's months off and somebody on the avenue is already saving their spot with a ladder.","Boil water advisory lifted downriver. Boil your crawfish anyway."];

function worldActs(at,add){
  const w=S.w,ch=lvl("charm"),wr=lvl("wrench"),dr=lvl("drive"),fi=lvl("fight");
  if(at==="vesper"&&isOpen(L.vesper.o,S.h)){
    const night=nite(),show=S.h>=22||S.h<4,shift=S.h>=21||S.h<3,payRate=flagOn("vesper_sponsor")?90:flagOn("vesper_crew")?75:65;
    add("Rehearse the lights with Jules",show?"3 cues · practice only":"Jules gets in at 10pm",show,rehearseLights);
    add("Catch Jules's stage set",w.vesperShow===night?"seen tonight":show?"$15 · 1 hr · mood boost":"first set at 10pm",show&&w.vesperShow!==night&&S.cash>=15&&S.en>=8,()=>{
      const hour=S.h;w.vesperShow=night;S.cash-=15;tick(1);if(S.over)return;
      S.mood=cl(S.mood+14);
      cut("Jules's stage set",[
        {bg:"vesper",h:hour,pic:"stage-blue",o:{set:"blue"},cap:"Blue light finds Jules at center stage. A trumpet sounds once from the wings. She waits through the silence until the room stops fidgeting."},
        {bg:"vesper",h:hour,pic:"stage-amber",o:{set:"amber"},cap:"On the break, she sends her sequined jacket sliding across the boards and catches the last beat on one heel. A glass stops halfway to somebody's mouth."},
        {bg:"vesper",h:hour,pic:"stage-bow",o:{closed:false},who:[["jules","up"]],cap:"The applause starts before the lights come up. Jules looks over the front row, catches your eye, and gives you a quick, crooked grin."}
      ],[["Back to the floor",0]]);
    });
    add("Work a stage crew shift",w.vesperShift===night?"worked tonight":shift?$$(payRate)+" pay · 2 hrs · 18 energy needed":"too late for a shift",shift&&w.vesperShift!==night&&S.en>=18,()=>{
      w.vesperShift=night;tick(2);if(S.over)return;S.cash+=payRate;S.en=cl(S.en-10);xp("wrench");meet("silas");bond("silas",3);trust("silas",2);
      log("You catch a slipping followspot and fix a chair somebody swore was fine. Silas pays you "+$$(payRate)+" and writes your name on next week's crew sheet.");
    });
  }
  if(at==="home"&&w.fish>0)add("Fry up your catch",w.fish+" fish in the cooler · 1 hr",true,()=>{w.fish--;S.food=cl(S.food+60);S.mood=cl(S.mood+6);tick(1);log("Cornmeal, hot oil, a paper towel for a plate. You caught this. It tastes like it.")});

  if(at==="wash"){
    add("Do your laundry","$4 · 1 hr"+(fresh2()?" · done today":""),S.cash>=4&&once("wash"),()=>{S.cash-=4;w.wash=S.day;S.mood=cl(S.mood+8);tick(1);log("An hour of watching your whole wardrobe go round. Clean clothes. People with money will stand closer to you today.")});
    add("Fold for Winnie","2 hrs · ~$30",once("fold")&&S.en>=10&&stage("winnie")>=0,()=>{w.fold=S.day;tick(2);if(S.over)return;const p=pay(26+Math.round(r()*8));S.cash+=p;S.en=cl(S.en-8);meet("winnie");bond("winnie",1.5);
      log("Winnie hands you a mountain of other people's towels and corrects your corners twice. "+$$(p)+", and you now know whose sheets have cartoon ducks on them.")});
    add("Take an odd job off the board","3 hrs · $40 to $90",once("job")&&S.en>=22,()=>{w.job=S.day;const [what,sk]=pick(ODD);tick(3);if(S.over)return;const p=pay(40+Math.round(r()*50));S.cash+=p;S.en=cl(S.en-18);xp(sk);S.rep=cl(S.rep+1);
      log(what+". "+$$(p)+", cash, and a block that knows your face a little better.")});
    add("Dig in the lost-and-found","free",once("bin"),()=>{w.bin=S.day;const x=r();
      if(x<.3){const c=1+Math.floor(r()*14);S.cash+=c;log("A jacket nobody's claimed since spring. "+$$(c)+" in the pocket, and a ticket stub to something that already happened.")}
      else if(x<.5){S.mood=cl(S.mood+6);log("A single glove, a paperback missing its last chapter, and a harmonica. You keep the harmonica. Winnie pretends not to see.")}
      else if(x<.62&&stage("winnie")>=0){S.rep=cl(S.rep+2);meet("winnie");bond("winnie",2);log("A wedding ring in the lint trap of dryer six. You hand it to Winnie. She knows whose it is before you finish the sentence.")}
      else log("Odd socks, all the way down.")});
  }

  if(at==="walk"){
    add("Fish off the rail","$5 bait · 2 hrs"+(w.fish?" · "+w.fish+" in the cooler":""),S.cash>=5&&S.en>=10&&w.fish<6,()=>{S.cash-=5;tick(2);if(S.over)return;S.en=cl(S.en-6);S.mood=cl(S.mood+7);
      const n=r()<.2?0:r()<.7?1:2;w.fish=Math.min(6,w.fish+n);if(near("ozzie")){bond("ozzie",1.5);meet("ozzie")}
      log(n?"Two hours on the rail and you pull up "+pick(CATCH)+(n>1?", and then another one":"")+". Fry it at home, or the Night Market will buy it.":"Two hours on the rail. The lake keeps everything it has. It's still the best two hours of the week.")});
    add("Play Splash Lap at the arcade","$2 · 1 hr"+(dr?" · Riding "+dr:""),S.cash>=2&&once("arc")&&S.h>=10&&S.h<22,()=>{S.cash-=2;w.arc=S.day;tick(1);if(S.over)return;S.mood=cl(S.mood+6);
      if(r()<.25+.14*dr){const p=10+Math.round(r()*20);S.cash+=p;if(r()<.5)xp("drive");if(near("ozzie")){meet("ozzie");bond("ozzie",2)}log("Top of the board on a jet ski cabinet older than you are. The machine pays out in tickets and Ozzie cashes them: "+$$(p)+". Your initials are up there now.")}
      else log("The plastic handlebars have forty years of other people's sweat on them and the second buoy gets you every time. No high score.")});
    add("Work the crowd","2 hrs · tips · Charm "+ch,once("busk")&&S.en>=15,()=>{w.busk=S.day;tick(2);if(S.over)return;S.en=cl(S.en-12);xp("charm");
      const wr2=near("wren"),p=pay(Math.round((14+r()*22)*(1+.22*ch)*(wr2?1.4:1)*(fresh2()?1.15:1)));S.cash+=p;if(wr2){meet("wren");bond("wren",2)}
      log(wr2?"You pass the hat while Wren plays, and tell the tourists her next song is about them. It is now. "+$$(p)+" is your half.":"You juggle, badly, then tell the story of your worst race, well. The hat comes back with "+$$(p)+" in it.")});
    add("Ask Madame Odessa","$1",S.cash>=1&&once("fort"),()=>{S.cash-=1;w.fort=S.day;S.mood=cl(S.mood+3);log("The fortune machine's eyes light up and a card drops out: \""+pick(FORTUNE)+"\"")});
  }

  if(at==="market"){
    add("Mama Lu's noodles","$5 · 1 hr",S.cash>=5,()=>{S.cash-=5;S.food=cl(S.food+58);S.mood=cl(S.mood+5);meet("lu");tick(1);log("A bowl the size of a hubcap, crab in the broth, and Mama Lu watching to see that you finish it.")});
    if(w.fish>0)add("Sell your catch to the stalls",w.fish+" fish · "+$$(w.fish*14),true,()=>{const p=w.fish*14;S.cash+=p;w.fish=0;log("The fry stall takes the lot without looking up. "+$$(p)+".")});
    add("Run a stall for the night","4 hrs · sell what you've got · Charm "+ch,onceN("stall")&&S.en>=24,()=>{w.stall=nite();tick(4);if(S.over)return;S.en=cl(S.en-20);xp("charm");
      const goods=w.fish*20+w.scr*26,p=pay(Math.round((24+r()*22+goods)*(1+.1*ch)));S.cash+=p;const had=w.fish+w.scr;w.fish=0;w.scr=0;S.rep=cl(S.rep+1);
      log(had?"You lay out what the lake and the yard gave you on a borrowed table and talk it into being worth more. "+$$(p)+" by midnight.":"You've got nothing of your own to sell, so you work the snowball stand for a man with a bad back. "+$$(p)+" and a blue tongue.")});
    // The circle: fifty a week, four weeks, and then the pot is yours. Miss a week and you start again, a little less trusted.
    if(pp("lu").met&&stage("lu")>=1&&!w.ci.got&&(w.ci.n||!flagOn("lu_circle"))){const c=w.ci,due=!c.n||S.day-c.day>=6,late=c.n&&S.day-c.day>10;
      add(c.n?"Pay into Mama Lu's circle":"Join Mama Lu's circle","$50 a week · week "+Math.min(4,c.n+1)+" of 4"+(c.n&&!due?" · paid this week":""),due&&S.cash>=50,()=>{
        S.cash-=50;if(late){c.n=0;trust("lu",-3);log("You missed a week. Mama Lu takes the fifty and starts your count again without a word. The without-a-word is the expensive part.")}
        c.n++;c.day=S.day;
        if(c.n>=4){c.got=1;S.cash+=260;trust("lu",5);bond("lu",3);rem("lu","Paid the circle four weeks running");log("Fourth week. Mama Lu counts the pot out on the counter in front of the whole market: $260, and every stall owner watching to see what you do with it.")}
        else if(!late){trust("lu",1.5);log("Fifty in the envelope. Mama Lu writes your name in a notebook older than you are.")}})}
  }

  if(at==="scrap"){
    add("Pick the stacks","2 hrs · Wrenching "+wr+(w.scr?" · "+w.scr+" in the truck":""),once("pick")&&S.en>=16,()=>{w.pick=S.day;tick(2);if(S.over)return;S.en=cl(S.en-14);xp("wrench");
      const n=1+(r()<.4+.1*wr?1:0)+(r()<.15*wr?1:0);w.scr+=n;const hp=S.day-w.part>=6&&r()<.07+.03*wr?HS.offer():null;
      if(hp){w.part=S.day;HS.grant(hp.i);meet("hutch");bond("hutch",2);log("Under a pontoon the storm folded in half: a "+hp.name.toLowerCase()+" that fits your ski, level "+hp.level+", barely used. Hutch looks at it, looks at you, and says the dog found it so it's free.")}
      else log("Two hours up to your elbows in other people's bad luck. "+n+" good piece"+(n>1?"s":"")+" of brass and stainless in the truck. Hutch buys it, or the Night Market does.")});
    if(w.scr>0)add("Sell scrap to Hutch",w.scr+" piece"+(w.scr>1?"s":"")+" · "+$$(w.scr*16),true,()=>{const p=w.scr*16;S.cash+=p;w.scr=0;meet("hutch");log("Hutch weighs it by hand, which is not a real method, and pays "+$$(p)+".")});
    add("Strip a wreck for Hutch","4 hrs · ~$"+(70+10*wr),once("strip")&&S.en>=28&&stage("hutch")>=0,()=>{w.strip=S.day;tick(4);if(S.over)return;const p=pay(62+10*wr+Math.round(r()*16));S.cash+=p;S.en=cl(S.en-24);xp("wrench",2);meet("hutch");bond("hutch",1.5);
      log("Engine out, wiring out, anything brass out. Hutch tells you whose boat it was and how high the water got. "+$$(p)+".")});
    add("Throw the ball for Gasket","1 hr",once("ball"),()=>{w.ball=S.day;tick(1);S.mood=cl(S.mood+10);if(pp("hutch").met)bond("hutch",1.5);log("Three legs, one tennis ball, no brakes. Gasket takes out a stack of hubcaps and looks delighted about it.")});
  }

  if(at==="marina"){
    const in0=pp("ines").met?stage("ines")>=0:true,dress=fresh2()?1:.75;
    add("Detail a yacht","4 hrs · ~$"+(80+8*ch)+(fresh2()?"":" · they'd tip better if you'd done laundry"),once("det")&&S.en>=26&&in0,()=>{w.det=S.day;tick(4);if(S.over)return;const p=pay(Math.round((74+8*ch+r()*20)*dress));S.cash+=p;S.en=cl(S.en-22);xp("charm");meet("ines");bond("ines",1);
      log("Four hours polishing chrome on a boat that has never left the dock. The owner tips like he's paying a toll. "+$$(p)+".")});
    if(S.h>=15&&S.h<19)add("Crew the sunset charter","3 hrs · tips · Charm "+ch,once("chart")&&S.en>=18&&in0,()=>{w.chart=S.day;tick(3);if(S.over)return;const p=pay(Math.round((40+r()*45)*(1+.2*ch)*dress));S.cash+=p;S.en=cl(S.en-14);S.mood=cl(S.mood+6);xp("charm");
      if(r()<.35)clip("boat",2,"Sunset on the lake from the deck of somebody else's boat");log("Pouring drinks for people who clap when the sun goes down. They tip in twenties and compliments. "+$$(p)+".")});
    if(S.h>=10&&S.h<17&&(S.rep>=15||pp("crane").met))add("Ride an exhibition for the members","2 hrs · up to $400 · Riding "+dr,S.day-w.exh>=5&&S.en>=25,()=>{w.exh=S.day;tick(2);if(S.over)return;S.en=cl(S.en-20);xp("drive");
      if(r()<.35+.12*dr){const p=pay(180+Math.round(r()*220));S.cash+=p;S.rep=cl(S.rep+2);clip("stunt",3,"Threw a barrel roll for the yacht club");if(pp("crane").met)bond("crane",2);log("A barrel roll off the wake of a sixty-footer, and the whole clubhouse deck on its feet. "+$$(p)+" in an envelope with the club crest on it.")}
      else{const p=pay(60);S.cash+=p;S.mood=cl(S.mood-5);log("You come off in front of the whole deck and somebody's aunt gets wet. Polite applause. "+$$(p)+" for your trouble.")}});
  }

  if(at==="club"){
    const bn=hapOn("bounce"),free=stage("remy")>=2||stage("cass")>=2||w.door===nite(),ppl=present("club").filter(k=>pp(k).met&&stage(k)>=1),
     // who you can ask to dance: someone you're sweet on or could be, or a friend; not the men you do business with
     partners=ppl.filter(k=>(P[k].rom||stage(k)>=2)&&!["crane","dell","sal","dex","kow"].includes(k));
    add("Hit the dance floor",(free?"no cover for you":"$10 cover")+" · 2 hrs · Dancing "+dlvl()+(bn?" · bounce night":""),(free||S.cash>=10)&&S.en>=14,()=>{w.owed=free?0:10;if(!free)S.cash-=10;w.dance=S.day;tick(2);if(S.over)return;S.en=cl(S.en-12);meet("remy");
      tapGame({title:bn?"Bounce night":"The dance floor",sub:"Tap as each ring lands on the pad. Stay on the beat.",bpm:(bn?122:104)+3*dlvl(),n:16,col:bn?"#3de2ff":"#ff3d7f"},p0=>{
        w.owed=0;const p=p0==null?danceRoll():p0;S.mood=cl(S.mood+(bn?12:8)+Math.round(12*p)+dlvl());dxp((bn?2:1)+(p>=.6?1:0));
        const k=ppl.length?pick(ppl):null;if(k){meet(k);bond(k,1+p)}if(p>=.8&&dlvl()>=2&&r()<.5)clip("party",3,"Owned the floor at the Tide Room");
        log((bn?"Bounce night. The beams shake and the floor is one animal. ":"")+(p>=.85?"You don't miss a beat, and by the second song there's a circle with you in it.":p>=.6?"You find the beat and keep most of it. Somebody nods at you like you belong here.":p>=.35?"You're a half step behind the room all night and having too good a time to care.":"You have two moves. You use both of them, off the beat.")+(k?" "+P[k].n+" finds you in the crowd.":""))})});
    for(const k of partners.slice(0,2))add("Dance with "+P[k].n,"1 hr",w.dw[k]!==nite()&&S.en>=8,()=>{w.dw[k]=nite();tick(1);if(S.over)return;S.en=cl(S.en-6);meet(k);bond(k,2.5+.5*dlvl());S.mood=cl(S.mood+8);dxp(1);did("see_"+k);
      log(dlvl()>=3?"You and "+P[k].n+" take the middle of the floor for three songs. People notice.":P[k].n+" drags you out there. You step on "+(P[k].g==="she"?"her":"his")+" foot once and get laughed at kindly.")});
    if(nite()%3===0&&(S.h>=23||S.h<3))add("Enter the dance-off","$20 · 1 hr · Dancing "+dlvl(),S.cash>=20&&w.off!==nite()&&S.en>=15,()=>{S.cash-=20;w.off=nite();w.owed=20;tick(1);if(S.over)return;S.en=cl(S.en-12);
      tapGame({title:"The dance-off",sub:"The circle's open and the track is down to the drum. Tap as each ring lands. It's faster than the floor.",bpm:126+3*dlvl(),n:20,col:"#ffd27a",skip:"Just go for it"},p0=>{
        // played, it is your timing against hers; rolled, it is the old odds
        w.owed=0;
        const win=p0==null?r()<.12+.16*dlvl()+.03*ch:p0*100+6*dlvl()+r()*10>64+r()*24;
        if(win){const p=120+Math.round(r()*80);S.cash+=p;S.rep=cl(S.rep+3);dxp(2);clip("party",4,"Won the dance-off at the Tide Room");for(const k of ["sera","cass","remy"])if(near(k)){meet(k);bond(k,2)}log("The circle closes, the DJ cuts the track down to the drum, and you do the thing you've been practicing in your kitchen. The room picks you. "+$$(p)+" and a week of strangers nodding at you.")}
        else{dxp(1);S.mood=cl(S.mood-3);log("A woman in work boots takes you apart in eight bars. You shake her hand. You learned something, and it cost twenty dollars.")}})});
    if(near("sera")&&stage("sera")>=1)add("A lesson from Seraphine",(stage("sera")>=2?"free":"$25")+" · 1 hr",w.less!==nite()&&(stage("sera")>=2||S.cash>=25),()=>{if(stage("sera")<2)S.cash-=25;w.less=nite();tick(1);if(S.over)return;dxp(2);meet("sera");bond("sera",1.5);S.en=cl(S.en-8);
      log("Seraphine moves your shoulders with two fingers, like adjusting a picture. \"Again. From the floor up, darling. Everything is from the floor up.\"")});
    if(S.h>=20||S.h<2)add("Work the door with Remy","5 hrs · ~$"+(70+10*fi),onceN("door")&&S.en>=28&&(fi>=1||stage("remy")>=1),()=>{w.door=nite();tick(5);if(S.over)return;const p=pay(64+10*fi+Math.round(r()*14));S.cash+=p;S.en=cl(S.en-24);meet("remy");bond("remy",1.5);
      if(r()<.25){xp("fight");if(r()<.4+.12*fi){S.rep=cl(S.rep+2);log("A man who was turned away comes back with a cousin. You stand where Remy points and they reconsider. "+$$(p)+", and Remy buys your breakfast.")}else{S.en=cl(S.en-12);log("A man who was turned away comes back with a cousin, and the cousin can box. You hold the door. Your ribs file a complaint. "+$$(p)+".")}}
      else log("Five hours on the rope, checking faces against Remy's nod. "+$$(p)+", and you've heard the whole pitch nine times and still want to go in.")});
    if(pp("cass").met&&stage("cass")>=1&&S.cl.f>=500)add("Promote a night for Cass","2 hrs · your name on the flyer",S.day-w.promo>=5,()=>{w.promo=S.day;tick(2);if(S.over)return;const p=pay(Math.round(Math.min(600,40+S.cl.f/25)*(1+.08*ch)));S.cash+=p;const g=Math.round(S.cl.f*.03)+20;S.cl.f+=g;meet("cass");bond("cass",2.5);
      log("Your face on the flyer, your followers at the door. Cass counts the line twice and splits it straight: "+$$(p)+", and "+g.toLocaleString()+" new followers who came for the racing and stayed for the bass.")});
  }

  // what the new happenings add
  if(at==="court"&&hapOn("line"))add("Follow the second line","3 hrs · the whole avenue's moving",S.en>=14&&once("line"),()=>{w.line=S.day;tick(3);if(S.over)return;S.en=cl(S.en-12);S.mood=cl(S.mood+22);S.rep=cl(S.rep+2);dxp(1);
    const k=present("court").filter(x=>pp(x).met&&stage(x)>=0);for(const x of k){bond(x,2);meet(x)}if(r()<.5)clip("party",2,"Caught in the second line");
    log("A sousaphone comes round the corner and the street gets up and goes with it. Umbrellas, handkerchiefs, a man dancing on a porch roof. You're a block along before you decide to join."+(k.length?" "+k.map(x=>P[x].n).join(" and ")+" "+(k.length>1?"are":"is")+" in it too.":""))},2);
  if(at==="scrap"&&hapOn("boil"))add("Eat at Hutch's crawfish boil","$8 · 2 hrs · newspaper on the tables",S.cash>=8&&once("boil"),()=>{S.cash-=8;w.boil=S.day;tick(2);if(S.over)return;S.food=cl(S.food+75);S.mood=cl(S.mood+14);
    const k=present("scrap").filter(x=>pp(x).met&&stage(x)>=0);for(const x of k)bond(x,2);meet("hutch");
    log("A cut-down drum on a burner, forty pounds of crawfish, corn, potatoes, and Hutch refereeing the spice. You eat standing up until your lips go numb. Gasket works the crowd.")},2);
}
