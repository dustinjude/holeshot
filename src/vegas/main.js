import {locals as P,venues as L,whereabouts,openAt as isOpen} from '../vegas/locals.mjs';
import {stories,recollections,afterHours} from '../vegas/stories.mjs';
import {residentModel,modelArt} from '../vegas/models.mjs';
import {readLife,clamp as cl,hours,hoursAt,work} from '../vegas/life.mjs';

const host=document.getElementById('city'),root=host.attachShadow({mode:'open'}),HS=window.HS,inVegas=true;
root.append(document.getElementById('cityT').content.cloneNode(true));
const $=id=>root.getElementById(id),$$=value=>'$'+Math.round(value).toLocaleString(),open=()=>$('modal').classList.contains('show');
let prior=null;try{prior=JSON.parse(localStorage.getItem('vegas.life'));}catch{}
function loadLife(prior){const state=readLife(prior);state.gig={...freshGig(),...state.gig};state.tn={...freshTn(),...state.tn};state.cl={...freshCl(),...state.cl};if(prior?.edition!==state.edition)state.cl.clip=null;state.z={pad:0,...state.z};return state;}
let S=loadLife(prior),active='here',readyPhotos={},actions=[],lastFocus=null,XA=[],AC=null;
const save=()=>{try{localStorage.setItem('vegas.life',JSON.stringify(S));window.vegasBackup?.();}catch{}};
const pp=id=>S.pp[id],stage=id=>pp(id).t<20?-1:pp(id).b>=60?3:pp(id).b>=35?2:pp(id).b>=15?1:0;
const bond=(id,delta)=>{pp(id).b=cl(pp(id).b+delta);},trust=(id,delta)=>{pp(id).t=cl(pp(id).t+delta);},meet=id=>{pp(id).met=true;};
const rem=(id,text)=>{pp(id).mem=[text,...pp(id).mem.filter(item=>item!==text)].slice(0,4);};
const log=text=>{S.log=[{t:`D${S.day} ${hours(S.h)}`,x:text},...S.log].slice(0,60);};
const xp=(key,delta=1)=>{S.sk[key]=(S.sk[key]||0)+delta;},crime=delta=>{S.heat=cl(S.heat+delta);hot();};
const atPerson=id=>whereabouts(P[id],S.h)===S.at;
const clock=()=>`Day ${S.day} / ${hours(S.h)}`;
const nextRent=()=>S.day+(7-(S.day-1)%7),rent=()=>[400,750,0][cl(S.z?.pad||0,0,2)];
const rentStamp=()=>rent()?`Rent ${$$(rent())} · day ${nextRent()}`:'Home paid off';
const poster=(id,full=false)=>`<img class="resident-art" src="vegas/cast/${id}${full?'-figure':''}.svg" alt="${P[id].n}${full?', full-length model':''}" decoding="async">`;
const number=id=>String(Object.keys(P).indexOf(id)+1).padStart(2,'0');
const entry=id=>Object.entries(stories).find(([,plot])=>plot.pair.includes(id));
const storyAt=id=>P[stories[id].pair[S.threads[id].step===1?1:0]].at;
const steps=['First contact','Follow the lead','Make the call','Filed'];
const shopContact='enzo',r=Math.random,pick=items=>items[Math.floor(r()*items.length)],lvl=key=>Math.min(5,Math.floor((S.sk[key]||0)/3));
const rentDay=day=>day>1&&(day-1)%7===0,hot=()=>{if(S.heat>=100){const fine=Math.min(S.cash,S.home.safe?75:150);S.cash-=fine;S.heat=65;arrested();log(`The city holds your launch permit until you pay a ${$$(fine)} fine.`);}};
const GIG=[{fn:()=>{S.food=cl(S.food+10);log('Saff slips a breakfast tin under the delivery bag. “That one is yours.”');meet('saff');}},{fn:()=>{S.cash+=15;log('Bo pays $15 extra for a detour past the late shuttle.');meet('bo');}},{fn:()=>{S.gig.rate=Math.min(5,S.gig.rate+.1);log('The crew rates the delivery five stars before the first lid even comes off.');}}];
const xa=fn=>XA.push(fn)-1,MQ=[],sndOn=()=>S.sound!==false;
function tone(freq,delay,length,type,gain){if(!AC)return;const oscillator=AC.createOscillator(),volume=AC.createGain(),start=AC.currentTime+delay;oscillator.type=type;oscillator.frequency.value=freq;volume.gain.setValueAtTime(gain,start);volume.gain.exponentialRampToValueAtTime(.001,start+length);oscillator.connect(volume);volume.connect(AC.destination);oscillator.start(start);oscillator.stop(start+length);}

//@icons
//@side-work
//@rhythm

//@talk
//@getaway
//@cards

function tick(count,sleep=false){
  for(let hour=0;hour<count;hour++){
    S.h=(S.h+1)%24;S.en=cl(S.en+(sleep?(S.home.bed?14:11):-2));S.food=cl(S.food-(sleep?1:3));
    if(!S.food)S.mood=cl(S.mood-1);
    if(S.h!==0)continue;
    S.day++;S.heat=cl(S.heat-4);cloutDay();
    for(const rel of Object.values(S.pp)){rel.sayB=0;rel.sayT=0;}
    if((S.day-1)%7===0&&rent()){const paid=Math.min(rent(),S.cash);S.cash-=paid;S.arrears=(S.arrears||0)+rent()-paid;log(paid===rent()?`Weekly rent paid: ${$$(paid)}.`:`Rent short by ${$$(rent()-paid)}. The balance is on your room bill.`);}
    if(S.gar){S.cash+=220;log('Your marine shop cleared $220 overnight.');}
    if(HS.info&&HS.skip){let info=HS.info();for(let missed=0;missed<info.total&&info.round<info.total&&S.day>S.season0+5*(info.round+1);missed++){HS.skip();info=HS.info();}if(info.round===info.total&&S.day>S.season0+5*info.total){S.season0+=5*info.total;HS.newTour();}}
  }
}
function go(at){if(!Object.hasOwn(L,at))return;if(S.at!==at){S.at=at;tick(1);}tab('here');}
function tab(next){active=next;$('app').dataset.tab=next;$('phoneui').hidden=true;render();host.scrollTop=0;}
function did1(fn){if(fn)fn();save();render();}
function modal(title,body,choices){draw(title,body,choices);}
function draw(title,body,choices){
  if(!open())lastFocus=root.activeElement;modal.ch=choices;$('modal').classList.add('show');
  $('sheet').className='sheet night-sheet';$('sheet').setAttribute('role','dialog');$('sheet').setAttribute('aria-modal','true');$('sheet').setAttribute('aria-labelledby','sheet-title');
  $('sheet').innerHTML=`<h3 id="sheet-title" tabindex="-1">${esc(title)}</h3><div class="body">${body}</div><div class="acts">${choices.map(([label,,disabled],index)=>`<button data-ch="${index}" ${disabled?'disabled':''}>${esc(label)}</button>`).join('')}</div>`;
  $('sheet').scrollTop=0;$('sheet-title').focus({preventScroll:true});
}
function closeSheet(){++SAY.seq;$('modal').classList.remove('show');if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});}
function storyCard(id){
  const plot=stories[id],state=S.threads[id],done=state.step===3,place=L[storyAt(id)];
  return `<button class="thread-card" data-lead="${id}">${poster(plot.pair[state.step===1?1:0])}<span><small>${done?'FILE CLOSED':steps[state.step]+' / '+place.n}</small><b>${plot.title}</b><em>${done?esc(plot.ends[state.ending].label):plot.hook}</em></span><i aria-hidden="true">›</i></button>`;
}
function brief(id){
  const plot=stories[id],state=S.threads[id],at=storyAt(id),done=state.step===3,place=L[at];
  if(done){const ending=plot.ends[state.ending];return modal(plot.title,`<p>${ending.after}</p><p class="note">Unlocked: ${ending.gig} at ${L[P[ending.who].at].n} · ${$$(ending.pay)}.</p>`,[['Close file',0]]);}
  const canPlay=S.at===at&&isOpen(place.o,S.h);
  modal(plot.title,`<div class="pair-strip">${plot.pair.map(id=>poster(id)).join('')}</div><p>${plot.hook}</p><p class="note">${steps[state.step]} · ${place.n} · ${hoursAt(place)}</p>`,[[canPlay?'Play this chapter':S.at===at?'Wait until opening':`Travel to ${place.n}`,()=>canPlay?play(id):S.at===at?waitOpen():go(at)],['Close file',0]]);
}
function play(id){
  const plot=stories[id],state=S.threads[id],at=storyAt(id);
  if(state.step>=3||S.at!==at||!isOpen(L[at].o,S.h))return brief(id);
  const speaker=plot.pair[state.step===1?1:0];meet(speaker);
  const slate=`<div class="scene-slate">${poster(speaker)}<span><small>CHAPTER 0${state.step+1} / 03</small><b>${P[speaker].n}</b>${L[at].n}</span></div>`;
  const progress=(step,words)=>{state.step=step;bond(speaker,4);trust(speaker,3);rem(speaker,words);tick(1);log(plot.title+' — '+words);};
  if(state.step===0)return modal(plot.title,slate+`<p>${plot.start}</p>`,[...plot.leads.map((lead,index)=>[lead.label,()=>{state.lead=index;progress(1,lead.label);modal(plot.title,`<p>${lead.reply}</p><p class="note">Next: ${P[plot.pair[1]].n} · ${L[storyAt(id)].n}.</p>`,[['Pocket the lead',0]]);}]),['Leave for now',0]]);
  if(state.step===1)return modal(plot.title,slate+`<p>${plot.middle[state.lead]}</p>`,[[plot.task,()=>{progress(2,plot.task);modal(plot.title,`<p>${plot.discovery}</p><p class="note">Next: ${L[storyAt(id)].n}.</p>`,[['Keep the appointment',0]]);}],['Leave for now',0]]);
  if(plot.race&&!state.sample)return modal(plot.title,slate+'<p>Farah clips the float to your ski. Sample the course at speed or stay at the launch and let the water settle.</p>',[['Race Farah for a moving sample',()=>race('drag',id)],['Take a stationary reading',()=>{state.sample='shore';log('The Quiet Hundred — collected a shore reading.');play(id);}],['Leave for now',0]]);
  const sample={shore:'From the ramp you catch the note as the wake passes.',win:'Your clean pass isolates the note just before the line.',field:'The float caught the trailing wake. It is enough.'};
  return modal(plot.title,slate+`<p>${plot.race?sample[state.sample]+' ':''}${plot.finish}</p>`,[...plot.ends.map((ending,index)=>[ending.label,()=>{state.ending=index;progress(3,ending.label);meet(ending.who);trust(ending.who,7);S.rep=cl(S.rep+4);brief(id);}]),['Decide later',0]]);
}
function race(mode,story){
  let settled=false;host.hidden=true;
  HS.open({mode,level:Math.min(2,Math.floor((S.mwins||0)/2)),purse:mode==='tour'?1:mode==='open'?.3:0,disc:S.gar?.75:1,svc:Math.max(.5,1-.025*(S.sk.wrench||0)),turn:1+Math.min(.04,(S.sk.drive||0)*.002),run:mode==='run'?{type:'drop',name:'Boulder night freight',site:'river',cops:1+Math.floor(S.heat/35),pace:.4}:undefined,
    done(result){if(settled)return;settled=true;if(story){S.threads[story].sample=result.win&&!result.dnf?'win':'field';log('The Quiet Hundred — the listening float is back.');}if(mode==='drag'&&result.win)S.mwins=(S.mwins||0)+1;if(mode==='tour'){S.tourPos=result.tpos;S.lastP=result.p;}if(mode==='open'){S.cash=Math.max(0,S.cash-40);S.openDay=S.day;}if(mode==='run'){if(result.ok)S.cash+=260;crime(result.ok?6:12);}xp('drive');tick(mode==='tour'?6:2);const label={drag:'Drag pass',tour:'Race weekend',open:'Open race',run:'Night freight'}[mode];log(`${label}: ${result.dnf?'retired':result.win?'won':result.p?'place '+result.p:mode==='run'&&!result.ok?'cargo lost':'finished'}.`);if(!result.dnf)clip('race',result.p===1||result.win?5:2,label);save();},
    exit(){host.hidden=false;window.CITYON=true;render();if(story&&settled)brief(story);}});
}
function turntable(id,angle=-.24){
  const paint=()=>{const frame=$('turn-figure');if(frame)frame.innerHTML=modelArt(P[id].look,{angle});};
  modal(P[id].n,`<div class="figure-plate"><div id="turn-figure" role="img" aria-label="Full-length rotating model of ${P[id].n}"></div><div><small>MODEL STUDY / ${number(id)}</small><h4>${P[id].role}</h4><p>${P[id].quote}</p><div class="turn-tools"><button data-turn="-1" aria-label="Rotate model left">↶</button><button data-turn="1" aria-label="Rotate model right">↷</button></div><a class="model-file" href="vegas/cast/${id}.glb" download>Download 3D model</a></div></div>`,[['Back to resident',()=>profile(id)],['Close',0]]);
  paint();$('sheet').querySelectorAll('[data-turn]').forEach(button=>button.onclick=()=>{angle+=Number(button.dataset.turn)*Math.PI/6;paint();});
}
function profile(id){
  const person=P[id],rel=pp(id),[plotId,plot]=entry(id),present=atPerson(id),place=whereabouts(person,S.h)||person.at;
  modal(person.n,`<div class="profile-plate">${poster(id,true)}<div><small>RESIDENT / ${number(id)}</small><h4>${person.role}</h4><p>“${person.quote}”</p><p class="note">${L[place].n} · ${rel.met?'Bond '+rel.b+' / Trust '+rel.t:'Not yet introduced'}</p></div></div>`,[[present?'Talk to '+person.n.split(' ')[0]:`Find at ${L[place].n}`,()=>present?hang(id):go(place)],['Inspect character model',()=>turntable(id)],[plot.title,()=>brief(plotId)],['Close',0]]);
}
function hang(id){
  if(!atPerson(id))return profile(id);meet(id);
  const person=P[id],rel=pp(id),[plotId,plot]=entry(id),state=S.threads[plotId];
  const words=state.step===3?recollections[id][state.ending]:person.quote;
  const choices=[['Ask about the work',()=>{const line=person.know[Math.min(1,rel.know)];if(rel.talk!==S.day){rel.talk=S.day;bond(id,7);trust(id,2);rel.know=Math.min(2,rel.know+1);}tick(1);log(`${person.n}: ${line}`);modal(person.n,`<p>“${line}”</p>`,[['Keep talking',()=>hang(id)],['Head out',0]]);}],[plot.title,()=>brief(plotId)]];
  if(person.rom&&rel.b>=19)choices.push([rel.rom?'Meet for a date · $12':'Ask out for coffee · $12',()=>{S.cash-=12;rel.rom=2;rel.date=S.day;bond(id,6);S.mood=cl(S.mood+12);tick(2);log('Spent the break with '+person.n+'.');modal('Off the clock',`<p>${afterHours[id]}</p>`,[['Walk back together',0]]);},S.cash<12||rel.date===S.day]);
  if(sayOn())choices.push(['Say something in your own words',()=>sayOpen(id)]);choices.push(['View character model',()=>turntable(id)],['Say goodbye',0]);
  modal(person.n,`<div class="scene-slate">${poster(id)}<span><small>${person.role}</small><b>${L[S.at].n}</b>Bond ${rel.b} / Trust ${rel.t}</span></div><p>“${words}”</p>`,choices);
}
function waitOpen(){const place=L[S.at];let wait=1;while(wait<24&&!isOpen(place.o,(S.h+wait)%24))wait++;tick(wait);log(`${place.n} is open.`);}
const upgrades={bed:['A real bed',350],fridge:['A working fridge',250],tv:['A secondhand television',400],safe:['A floor safe',600]};
function activities(){
  const list=[],add=(title,detail,fn,ok=true)=>list.push({title,detail,fn,ok}),at=S.at;
  if(!isOpen(L[at].o,S.h)){add('Wait until opening',hoursAt(L[at]),waitOpen);return list;}
  if(work[at]){const [title,fee,count,skill]=work[at];add(title,`${count} hrs · ${$$(fee)}`,()=>{S.cash+=fee;xp(skill);tick(count);log(`${title}: earned ${$$(fee)}.`);},S.en>=count*3);}
  for(const [id,thread] of Object.entries(S.threads)){if(thread.step!==3)continue;const ending=stories[id].ends[thread.ending];if(P[ending.who].at===at)add(ending.gig,`Story shift · 2 hrs · ${$$(ending.pay)}`,()=>{S.cash+=ending.pay;bond(ending.who,2);tick(2);thread.worked=S.day;log(`${ending.gig}: earned ${$$(ending.pay)}.`);},thread.worked!==S.day&&S.en>=10);}
  if(at==='home'){
    add('Sleep in Room 17','8 hrs · recover energy',()=>{tick(8,true);log('Slept through the traffic change.');});
    add('Fix up the room','Furniture & fittings',()=>modal('Fix up the room','Choose a furnishing to keep in your home.',[...Object.entries(upgrades).filter(([key])=>!S.home[key]).map(([key,[label,price]])=>[`${label} · ${$$(price)}`,()=>{S.home[key]=1;S.cash-=price;log('Bought '+label.toLowerCase()+'.');},S.cash<price]),['Back',0]]));
    if(S.arrears)add('Settle the room bill', $$(S.arrears),()=>{S.cash-=S.arrears;S.arrears=0;log('Room bill paid in full.');},S.cash>=S.arrears);
    if(S.home.tv)add('Watch the late show','2 hrs · mood +15',()=>{S.mood=cl(S.mood+15);tick(2);});
    if(S.z.pad<2){const apartment=S.z.pad===0,price=apartment?1500:28000,name=apartment?'Huntridge one-bedroom':'Lake Mead house';add('Move somewhere better',`${name} · ${$$(price)}`,()=>modal(name,apartment?'A one-bedroom off the court. Weekly rent is $750.':'A house with a slip on Lake Mead. No weekly rent.',[['Sign the papers',()=>{S.cash-=price;S.z.pad++;log('Moved into the '+name+'.');}],['Stay put',0]]),S.cash>=price);}
  }
  if(['diner','home','market','bar'].includes(at)){const price=at==='home'?(S.home.fridge?4:8):14;add(at==='home'?'Make a meal':'Eat the special',`${$$(price)} · 1 hr`,()=>{S.cash-=price;S.food=cl(S.food+55);tick(1);log('A hot meal and a little time off your feet.');},S.cash>=price);}
  if(at==='garage')add('Open the race garage','Parts · setup · service',()=>race('garage'));
  if(at==='garage'){add('Take a tuning job','Wrenching 1 · once a day',tuneJob,(S.gar||lvl('wrench')>=1)&&S.tn.day!==S.day&&S.en>=20);if(!S.gar)add('Buy into the marine shop','$16,000 · $220 daily',()=>{S.cash-=16000;S.gar=1;log('You now own a stake in Dead Reckoning Marine.');},S.cash>=16000);}
  if(at==='lake'){const info=HS.info(),day=S.season0+5*(info.round+1);add('Line up against Farah','1,000-foot drag race',()=>race('drag'));add('Enter an open race','$40 entry',()=>race('open'),S.cash>=40);add('Race the tour weekend',`Round ${info.round+1} · day ${day}`,()=>race('tour'),S.day===day&&info.round<info.total);}
  if(at==='club')add('Play twenty-one','$20 buy-in',vegasCards,S.cash>=20);
  if(at==='lake')add('Film a stunt session','$20 fuel · 2 hrs',stunt,S.cl.stunt!==S.day&&S.en>=25&&S.cash>=20);
  if(at==='club'||at==='gym')add(at==='club'?'Dance the late set':'Run the rope rhythm','Timing game · 1 hr',()=>{try{if(sndOn()&&!AC)AC=new AudioContext();}catch{}tapGame({title:at==='club'?'Eleven seconds to change':'The fifth beat',bpm:104,n:12,skip:'Use the practice count'},score=>{const grade=score??.55;tick(1);xp(at==='club'?'charm':'fight');S.mood=cl(S.mood+Math.round(grade*12));if(grade>=.75)clip('stage',3,'The night-shift rhythm');log('Practice finished. '+Math.round(grade*100)+'% on the beat.');});});
  if(at==='docks')add('Behind the Wheel','2 hrs · street delivery',getawayBrief,S.en>=25);
  if(at==='docks')add('Run night freight by water','$260 on delivery · raises heat',()=>race('run'),S.en>=20);
  if(at==='gym'||at==='court')add('Train on the floor','2 hrs · fighting +1',()=>{xp('fight');S.mood=cl(S.mood+5);tick(2);});
  if(at!=='home')add('Take a break','1 hr · energy +8',()=>{tick(1,true);});
  add('Wait an hour','Watch the city change',()=>tick(1));return list;
}

const roads=[['home','wash','diner','docks'],['walk','pawn','market','garage'],['bar','scrap','court','gym'],['vesper','club','marina','lake']];
const kicker=text=>`<div class="dispatch-kicker">${text}</div>`;
function residentCard(id){const person=P[id];return `<button class="resident-card" data-who="${id}" style="--resident-ink:${residentModel(person.look).accent}">${poster(id)}<span><small>RES. ${number(id)} / ${pp(id).met?'MET':'LOCAL'}</small><b>${person.n}</b><em>${person.role}</em></span></button>`;}
function here(){
  const at=S.at,place=L[at],present=Object.keys(P).filter(atPerson),relevant=Object.keys(stories).filter(id=>S.threads[id].step<3&&storyAt(id)===at);
  const night=S.h>=19||S.h<6,base=at==='home'?[Object.values(S.home).filter(Boolean).length>=2?'home0f':'home0','home1','home2'][S.z.pad]||'home0':at;
  const photoKey=[base+'-'+(night?'night':'day'),base+'-'+(night?'day':'night')].find(key=>/^[a-z0-9]+$/.test(readyPhotos[key]||''));
  const photo=photoKey&&S.photos!==false?`<img class="venue-photo" alt="" src="/.netlify/images?url=${encodeURIComponent('/api/art/'+readyPhotos[photoKey]+'/'+photoKey)}&w=760&h=320&fit=cover">`:'';
  actions=activities();
  $('here').innerHTML=`<div class="venue-sign">${photo}<div>${kicker(place.district+' / LAS VEGAS')}<h2>${place.n}</h2><small>${isOpen(place.o,S.h)?'OPEN NOW':'CLOSED'} &nbsp; · &nbsp; ${hoursAt(place)}</small></div></div><p class="venue-copy">${place.d}</p>`+
    (relevant.length?kicker('On the wire / story leads')+relevant.map(storyCard).join(''):'')+
    (present.length?kicker('On location / tap a local')+`<div class="locals-grid">${present.map(residentCard).join('')}</div>`:'')+
    kicker('Time on the clock')+`<div class="acts">${actions.map((action,index)=>`<button class="act" data-a="${index}" ${action.ok?'':'disabled'}><b>${action.title}</b><small>${action.detail}</small></button>`).join('')}</div>`;
}
function map(){
  const svg=$('map');svg.setAttribute('viewBox','0 0 420 296');svg.innerHTML=`<rect width="420" height="296" rx="4" fill="#2f2730"/><path d="M-10 245Q160 200 240 36T440 -10M-10 260Q160 215 252 45T440 6" fill="none" stroke="#493c46" stroke-width="3"/>`+roads.map((row,rowIndex)=>{
    const y=39+rowIndex*66;return `<path d="M42 ${y}H374" stroke="${['#e7b073','#92bcb3','#df968d','#b9aed2'][rowIndex]}" stroke-width="3"/>`+row.map((id,col)=>{const x=46+col*109,label=L[id].n.replace(/^(The |Dead Reckoning |Silver Dollar )/,'').replace('Room 17','Room 17').split(' ').slice(0,2).join(' ');return `<g class="stop" role="button" tabindex="0" data-go="${id}" aria-label="Travel to ${L[id].n}"><rect x="${x-45}" y="${y-17}" width="90" height="49" fill="transparent"/><circle cx="${x}" cy="${y}" r="${S.at===id?9:6}" fill="${S.at===id?'#f6d59d':'#2f2730'}" stroke="#f0d8b9" stroke-width="2"/><text x="${x}" y="${y+22}" text-anchor="middle" fill="#f4e6d3" font-size="9">${label}</text></g>`;}).join('');}).join('');
  $('mapgoals').innerHTML=kicker('Night dispatch / open case files')+Object.keys(stories).map(storyCard).join('');
}
function phone(){const panel=$('phoneui');panel.hidden=false;$('pscreen').innerHTML=kicker('MILE DISPATCH / '+clock())+`<p>${rentStamp()}. Pick a file to see your next stop.</p>`+Object.keys(stories).map(storyCard).join('');}
function render(){
  $('clock').textContent=clock();$('cash').textContent=$$(S.cash);$('stars').textContent=S.heat>0?'Heat '+S.heat:'';$('phico').textContent='✉';$('badge').textContent=Object.values(S.threads).filter(thread=>thread.step>0&&thread.step<3).length||'';
  $('meters').innerHTML=[['Energy',S.en],['Food',S.food],['Mood',S.mood],['Rep',S.rep],['Heat',S.heat]].map(([label,value])=>`<span class="night-meter">${label} <b>${value}</b><i style="--amount:${value}%"></i></span>`).join('');
  for(const button of $('tabs').querySelectorAll('[data-tab]')){button.setAttribute('aria-pressed',String(active===button.dataset.tab));const icon=button.querySelector('i');if(icon)icon.outerHTML=ico(icon.dataset.i);}
  if(active==='here')here();
  if(active==='map')map();
  if(active==='people')$('people').innerHTML=kicker('The Velvet Mile / resident directory')+`<h2>The night shift</h2><p class="venue-copy">Sixteen locals. Eight stories. Find their shifts, meet them in person, or turn a character model for a closer look.</p><div class="locals-grid">${Object.keys(P).map(residentCard).join('')}</div>`;
  if(active==='hustle')$('hustle').innerHTML=kicker('Mile Dispatch / classified')+'<h2>Shift board</h2><p class="venue-copy">Paid work around the city. Tap a shift to travel there.</p><div class="acts">'+Object.entries(work).map(([id,[title,fee,count]])=>`<button class="act" data-go="${id}"><b>${title}<em>${L[id].n} · ${hoursAt(L[id])}</em></b><small>${count} hrs / ${$$(fee)}</small></button>`).join('')+Object.entries(stories).filter(([id])=>S.threads[id].step===3).map(([id,plot])=>{const ending=plot.ends[S.threads[id].ending];return `<button class="act" data-go="${P[ending.who].at}"><b>${ending.gig}<em>Story shift · ${P[ending.who].n}</em></b><small>2 hrs / ${$$(ending.pay)}</small></button>`;}).join('')+'</div>';
  if(active==='you')$('you').innerHTML=kicker('Resident ledger / Room 17')+`<h2>Your life in Vegas</h2><p>${clock()} · ${rentStamp()}${S.arrears?' · Room balance '+$$(S.arrears):''}</p><p>${Object.values(S.pp).filter(rel=>rel.met).length} / 16 residents met · ${Object.values(S.threads).filter(thread=>thread.step===3).length} / 8 stories filed</p><div class="acts"><button class="act" data-photos>Venue photographs <small>${S.photos!==false?'On':'Off'}</small></button><button class="act" data-free>Standalone racing <small>Separate garage & tour</small></button><button class="act" data-reset>Start a new life</button></div>`+kicker('Your notebook')+S.log.slice(0,12).map(item=>`<p class="ledger-line"><small>${esc(item.t)}</small>${esc(item.x)}</p>`).join('');
  XA=[];
  if(active==='hustle')$('hustle').insertAdjacentHTML('afterbegin',kicker('On your phone / side work')+`<section class="card hc"><h3>Runner</h3>${runnerCard()}</section><section class="card hc"><h3>Clout & sponsors</h3>${cloutCard(true)}</section>`);
  save();
}
function welcome(){
  modal('Welcome to Las Vegas',`<div class="welcome-cast">${['zadie','farah','aster'].map(id=>poster(id)).join('')}</div>${kicker('THE VELVET MILE / NIGHT SHIFT')}<p>Sixteen locals keep this city running after dark. Work a shift, race at Lake Mead, or follow a lead from the switchboard in Room 17.</p><p class="note">This life sim is for adults. Expect gambling, crime and adult themes. Standalone racing is for everyone.</p>`,[["I'm 18 or older",()=>{try{localStorage.setItem('shc.adult','1');}catch{}checkIn();}],['Just the racing',()=>CITY.leave()]]);
}
function checkIn(){if(S.intro)return;modal('A key for Room 17',`<div class="scene-slate">${poster('alma')}<span><small>RESIDENT 01 / FREMONT EAST</small><b>Alma Quill</b>Switchboard operator</span></div><p>“If a phone rings in an empty room, I still have to answer it.” Alma sets down a brass key. A strip of paper curls from her desk to the floor.</p><p class="note">${prior&&prior.edition!=='night-shift'?'Your wallet, room upgrades and race progress carried over. These locals don’t know you yet.':rentStamp()+'. Your cash pays for both your room and your ski.'}</p>`,[['Follow the switchboard lead',()=>{S.intro=true;brief('transfer');}],['Explore the city',()=>{S.intro=true;}]]);}
function enter(){HS.city(true);host.hidden=false;render();let adult=false;try{adult=localStorage.getItem('shc.adult')==='1';}catch{}if(!adult)welcome();else checkIn();}
const CITY=window.CITY={enter,leave(){closeSheet();host.hidden=true;HS.city(false);}};
root.addEventListener('click',event=>{
  const target=event.target.closest?.('button,[data-go]');if(!target||target.disabled)return;
  if('drive' in target.dataset)return driveGetaway(target.dataset.drive);
  if('ch' in target.dataset){const choice=modal.ch?.[Number(target.dataset.ch)];if(!choice||choice[2])return;closeSheet();return did1(choice[1]);}
  if(open())return;
  if(target.dataset.tab)return tab(target.dataset.tab);
  if(target.dataset.go)return go(target.dataset.go);
  if(target.dataset.who)return profile(target.dataset.who);
  if(target.dataset.lead){$('phoneui').hidden=true;return brief(target.dataset.lead);}
  if('a' in target.dataset){const action=actions[Number(target.dataset.a)];if(action?.ok)did1(action.fn);return;}
  if('x' in target.dataset)return did1(XA[Number(target.dataset.x)]);
  if(target.id==='phone')return phone();
  if('pclose' in target.dataset){$('phoneui').hidden=true;return;}
  if('free' in target.dataset)return CITY.leave();
  if('photos' in target.dataset){S.photos=S.photos===false;return render();}
  if('reset' in target.dataset)modal('Start over in Room 17?', 'This resets your Vegas life, relationships and city garage. Standalone racing stays separate.',[['Keep this life',0],['Start over',()=>{S=loadLife(null);prior=null;HS.resetAll();tab('here');checkIn();}]]);
});
root.addEventListener('keydown',event=>{if($('getaway-board')&&GETAWAY_KEYS[event.key]){event.preventDefault();if(!event.repeat)driveGetaway(GETAWAY_KEYS[event.key]);return;}if(event.target.matches('g[data-go]')&&['Enter',' '].includes(event.key)){event.preventDefault();go(event.target.dataset.go);}});
HS.wallet(()=>S.cash,value=>{S.cash=Math.max(0,Math.round(value));save();});enter();
if(typeof fetch==='function')fetch('/api/art',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(data=>{if(data?.ready){readyPhotos=data.ready;if(active==='here')here();}}).catch(()=>{});
