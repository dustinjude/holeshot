// ---------- the tap game ----------
// Joined into tour.js at //@tap (docs/tour/tech.md 1.3; GDD 5.6), lifted from the city's tapGame (src/city/world.js). A
// ring closes on a pad once a beat; tap as it lands. It plays inside a cutscene panel (the cutscene player draws the
// sheet, this file lays the stage over the picture), and the panel's one choice is the skip button, which rolls the
// result instead: bots, tests and anyone who would rather not play take it.
//
// The window: a tap within the half-width of the beat is perfect, within that plus rules.music.good is good. The
// half-width starts at rules.music.window (105 ms) or the show's own window, gains rules.skills.flow (10 ms) per Flow
// level, narrows by rules.music.narrow when your mood is under 25, and takes each wmod entry whose when holds; it never
// goes under rules.music.min. The score is 0–1 (perfect 1, good 0.6); the grade is great at 0.8, ok at 0.5, else a miss.

let TAPN=0;
function tapWin(o={}){
  const M=RK("music");let w=o.window!=null?+o.window:M.window;
  w+=lvl("flow")*RK("skills").flow;
  if(S.mood<RK("mood").low)w-=M.narrow;
  for(const m of arr(o.wmod))if(m&&whenOk(null,m.when))w+=+m.ms||0;
  return Math.max(M.min,w);
}
const tapGrade=p=>p>=.8?"great":p>=.5?"ok":"miss";
// The roll when the game is skipped: it leans on Flow and on the window, as playing would.
const tapRoll=o=>cl(.2+.1*lvl("flow")+(tapWin(o)-RK("music").window)/250+r()*.45,0,1);
// o: {title, at, sub, window, wmod, n, bpm, skip}. done(score, played).
function tapPlay(o,done){
  const id="tap"+(++TAPN);let fin=0,stop=()=>{};
  const end=(p,played)=>{if(fin)return;fin=1;stop();done(p,!!played)};
  cut(o.title||"On the beat",[{kind:"card",bg:o.at||S.at,cap:o.sub||"Tap as each ring lands on the pad.",tapg:id}],
    [[o.skip||"Skip: let it ride",()=>end(tapRoll(o),false)]],{src:"tap:"+id});
  // The stage goes on once the sheet shows this panel (at once, or when a dialog before it closes).
  const attach=()=>{if(fin)return;const m=$("sheet");
    if(!m||m.hidden||!SH||!SH.o||SH.o.tapg!==id)return void setTimeout(attach,200);
    stop=tapStage(m.querySelector(".cpic")||m,o,p=>{HOOK.shut();did1(()=>{S.cut=null;end(p,true);if(!open()&&MQ.length&&!S.over)draw(...MQ.shift())})})};
  attach();
}
// The stage itself: four beats to count in, then n beats to tap. Returns a function that stops it.
function tapStage(box,o,fin){
  const n=o.n||16,iv=60000/(o.bpm||104),lead=4,hit=new Array(lead+n).fill(null),win=tapWin(o),good=win+RK("music").good;
  const st=document.createElement("div");
  st.setAttribute("style","position:absolute;inset:0;display:grid;place-items:center;touch-action:none;z-index:3");
  st.innerHTML=`<div style="position:absolute;width:96px;height:96px;border-radius:50%;border:3px solid var(--accent)" data-r></div>`+
    `<div style="width:96px;height:96px;border-radius:50%;background:#ffffff22;display:grid;place-items:center;font:400 22px Bungee,sans-serif" data-p><b data-c></b></div>`+
    `<p style="position:absolute;bottom:12%;margin:0;font-weight:700" data-s></p><i style="position:absolute;left:0;bottom:0;height:4px;background:var(--accent);width:0" data-b></i>`;
  box.style.position=box.style.position||"relative";box.appendChild(st);
  const q=s=>st.querySelector("["+s+"]"),ring=q("data-r"),cnt=q("data-c"),say=q("data-s"),bar=q("data-b");
  let start=performance.now()+500,last=start-500,beat=-1,raf=0,over=0,combo=0;
  const stop=()=>{over=1;cancelAnimationFrame(raf);st.remove()};
  st.addEventListener("pointerdown",e=>{
    e.preventDefault();if(over)return;
    const t=performance.now(),j=Math.round((t-start)/iv);
    if(j<lead||j>=lead+n||hit[j]!=null)return;
    const err=Math.abs(t-(start+j*iv));hit[j]=err<=win?1:err<=good?.6:0;combo=hit[j]?combo+1:0;
    say.textContent=hit[j]===1?"Perfect":hit[j]?"Good":"Off the beat";
  });
  const frame=t=>{
    if(over)return;
    if(t-last>400)start+=t-last;last=t;   // the page was in the background: the beat waits
    const x=(t-start)/iv,b=Math.floor(x);
    if(b>beat&&b>=0&&b<lead+n){beat=b;cnt.textContent=b<lead-1?String(lead-1-b):b===lead-1?"GO":combo>1?combo:""}
    for(let j=lead;j<Math.min(lead+n,b+1);j++)if(hit[j]==null&&t>start+j*iv+good){hit[j]=0;combo=0;say.textContent="Missed"}
    const f=x<0?1:1-(x-Math.floor(x));
    ring.style.transform="scale("+(1+1.5*f).toFixed(3)+")";ring.style.opacity=(x>=lead+n-1?0:.35+.65*(1-f)).toFixed(2);
    bar.style.width=cl((x-lead+1)/n*100).toFixed(1)+"%";
    if(x>=lead+n-.5){const p=hit.slice(lead).reduce((a,v)=>a+(v||0),0)/n;over=1;say.textContent=p>=.8?"You owned it":p>=.5?"That'll do":"Rough night";
      setTimeout(()=>{st.remove();fin(p)},900);return}
    raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
  return stop;
}

// Test hooks for tests/k6.mjs, only when the page asked for them.
if(window.__tourTest)window.__k6={RK,K6,HSX,pay,settle,earn,purse,spendDirty,seize,expPlace,betOdds,betJudge,throwVerdict,bandJudge,wash,roofInfo,
  claimFile,bank,heatAdd,crime,caseAdd,caseFind,descWrite,descMatch,respray,lawFor,runRow,runStart,runEnd,runRoll,folAdd,post,pressPool,headline,
  pressWeekend,weekend6,radioDay,radioNow,sign,drop,sponsorBreach,sponsorEvent,sponsorWeekend,sponsorReview,SHOWS,playShow,showPay,recordTrack,
  release,streamWeek,tapWin,tapGrade,tapRoll,tapPlay,LEG6,runCards,asEvent,serve,ruinJudge,ruined,offerRows};
