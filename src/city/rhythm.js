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
