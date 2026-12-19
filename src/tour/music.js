// ---------- music ----------
// Joined into tour.js at //@music (docs/tour/tech.md 4.8; GDD 5.6). The studio (a session is the tap game; its score and
// Flow make a track of quality 1–5, one level better about someone you are drawn to), releases (from 10k followers;
// streams pay $100 × q² a week, falling to nothing over four weeks; a hit is q4+ and a viral roll), shows (the tap game
// on a stage, paid by grade and music rep), Slack Tide Records' call, and its two tracks due by the home round.
//
// Shows are data: a town's city.json "shows" (Miami's too), and the tour's own (the opening slot, label shows) in
// tour.json rules.music.shows, each {label, at, pay:[lo,hi], window?, wmod?:[{when, ms}], great?, ok?, miss?}. fx
// show:"<id>" plays one; the grade's fx (great, ok or miss) applies after.

// ---------- shows ----------
const SHOWS=()=>Object.assign({},RK("music").shows,CITY0.shows||{});
// The pay: within [lo, hi], by the grade (great all of the grade's share, ok half, a miss none) and music rep.
function showPay(s,grade){
  const pr=arr(s.pay).length?s.pay:RK("music").show,lo=pr[0]||0,hi=pr[1]!=null?pr[1]:lo,g={great:1,ok:.5,miss:0}[grade]||0;
  return Math.round((lo+(hi-lo)*(.6*g+.4*Math.min(1,S.mus.rep/100)))/50)*50;
}
function playShow(id,done){
  const s=SHOWS()[id];
  if(!s){S.mus.shows.push(id);note("A show, "+id);return done&&done(null)}
  S.en=cl(S.en-RK("energy").show);
  tapPlay({title:s.label||"The show",at:s.at,window:s.window,wmod:s.wmod,sub:s.sub||"The crowd is yours if you keep the beat."},(p,played)=>{
    const grade=tapGrade(p),cash=showPay(s,grade);
    S.mus.shows.push(id);if(cash)earn(cash,"show");FX.mrep({great:5,ok:2,miss:-2}[grade]);xp("flow",played?6:3);
    // A show ends after 1 a.m.: on the night before a moto it costs edge for that moto.
    if(slotId(S.sl)==="n"&&daysToLine()===1)S.edge.push({src:"show",leg:S.leg,turn:-0.005,launch:-0.005});
    K6().show={id,grade,cash,p,win:tapWin(s),played};
    log((s.label||"The show")+": "+(grade==="great"?"you owned the room":grade==="ok"?"a good night":"a rough night")+(cash?", "+$$(cash):"")+".");
    fxDo(null,s[grade]);if(done)done(grade);
  });
}
FX.show=v=>playShow(v);
FX.mrep=v=>{S.mus.rep=cl(S.mus.rep+v)};

// ---------- the studio ----------
// track: {subject, q?}. With q the track is recorded as given; without, a session plays (the tap game), paid $250 unless
// Yoyi's bond is 60+.
FX.track=v=>{
  v=isObj(v)?v:{subject:v};
  if(v.q!=null)return void recordTrack(v.subject,v.q);
  if(!(S.pp.yoyi&&S.pp.yoyi.b>=RK("music").yoyiFree))pay(RK("costs").studio,"studio");
  tapPlay({title:"The studio",sub:"Lay it down on the beat."},p=>{
    let q=1+Math.round(p*4);if(lvl("flow")>=3)q++;recordTrack(v.subject,q);xp("flow",5)});
};
// A track. About a person (spark 50+ with them adds a level): spark +10 if their danger stance is proud or thrill, else
// bond +5; everyone else with a claim on you hears it, jealousy +15.
function recordTrack(subject,q){
  const M=RK("music"),who=P[subject]?subject:null;
  if(who&&S.pp[who]&&S.pp[who].sp>=50)q++;
  q=cl(Math.round(q),1,5);
  const t={subject:subject||"the water",q,dn:S.dn,rel:null};S.mus.tracks.push(t);
  if(who){fxDo(who,["proud","thrill"].includes(P[who].dz)?{sp:M.song.sp}:{b:M.song.b});for(const o of claimsK())if(o!==who)fxDo(o,{jl:M.song.jl})}
  log("A new track"+(who?" about "+P[who].n:"")+": quality "+q+".");
  return t;
}
// Releasing a track (needs rules.music.release followers): it starts streaming; q4+ with a viral roll is a hit.
function release(i){
  const t=S.mus.tracks[i],M=RK("music");if(!t||t.rel!=null)return false;
  if(S.fol<M.release){note("A release needs "+M.release.toLocaleString("en-US")+" followers");return false}
  t.rel=S.dn;K6().streams.push({i,q:t.q,w:0,paid:0});
  if(t.q>=M.hit.q&&r()<RK("fame").viral.per*t.q){t.hit=1;folAdd(M.hit.fol);FX.mrep(M.hit.mrep);earn(M.hit.cash,"hit");flagSet("tr_hit");log("The track is a hit.")}
  return true;
}
// A week of streams: $100 × q² falling by a quarter each week; while the label is recouping, it keeps them.
function streamWeek(){
  const M=RK("music");let n=0;
  for(const x of K6().streams){if(x.w>=M.decay)continue;const v=Math.round(M.stream*x.q*x.q*(1-x.w/M.decay));x.w++;
    if(flagOn("tr_label_recoup"))continue;x.paid+=v;n+=v}
  if(n)earn(n,"streams");return n;
}
dayHook(8,"streams",()=>{if(dow()===1)streamWeek()});
GAP_HOOKS.push(days=>{for(let i=0;i<Math.floor(days/7);i++)streamWeek()});

// ---------- the label ----------
// Slack Tide calls once Lux follows you (lux_follow played, or its flag) and music rep is 50+: a $20,000 advance and two
// tracks due by the home round. Missed, the label recoups from the streams and Yoyi loses the credit.
const luxFollows=()=>S.bt.lux_follow!=null||flagOn("lux_follow");
slotHook(5.6,"label",()=>{const L=RK("music").label;if(luxFollows()&&S.mus.rep>=L.mrep&&!S.mus.label&&!K6().wd.label){K6().wd.label=S.dn;pq("label")}});
EV.label=()=>{const L=RK("music").label;
  cut("Slack Tide Records",[{kind:"phone",who:[],cap:"A label wants you: "+$$(L.advance)+" up front, "+L.tracks+" tracks by the home round."}],
    [["Sign",()=>{S.mus.label="slack";K6().labelAt=S.mus.tracks.length;earn(L.advance,"advance");flagSet("tr_label")}],["Not yet",0]],{src:"label"})};
LEG6.push((from,g)=>{const L=RK("music").label;
  if(g&&g.id===L.due&&S.mus.label&&S.mus.tracks.length-(K6().labelAt||0)<L.tracks&&!flagOn("tr_label_recoup")){
    flagSet("tr_label_recoup");flagSet("mia_yoyi_nocredit");log("The tracks are late. The label keeps the streams until it is paid back.")}});
