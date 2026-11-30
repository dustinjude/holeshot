import {locals,venues} from './locals.mjs';
import {stories} from './stories.mjs';

export const hours=hour=>(hour%12||12)+(hour%24<12?'am':'pm');
export const hoursAt=place=>place.o[0]===0&&place.o[1]===24?'24 hours':`${hours(place.o[0])}–${hours(place.o[1])}`;
export const clamp=(value,min=0,max=100)=>Math.max(min,Math.min(max,value));
const record=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
const meter=(value,fallback)=>Number.isFinite(value)?clamp(value):fallback;
export function readLife(saved){
  const prior=record(saved),current=prior.edition==='night-shift',pp={},threads={};
  const carry=current?prior:Object.fromEntries(['gar','car','gig','cl','tn','mwins','openDay','season0','lastP','tourPos'].filter(key=>Object.hasOwn(prior,key)).map(key=>[key,prior[key]]));
  for(const id of Object.keys(locals)){
    const rel=current?record(prior.pp?.[id]):{};
    pp[id]={...rel,b:meter(rel.b,5),t:meter(rel.t,50),met:!!rel.met,mood:['flat','up','down'].includes(rel.mood)?rel.mood:'flat',know:clamp(Math.floor(rel.know||0),0,2),mem:Array.isArray(rel.mem)?rel.mem.slice(0,4):[]};
  }
  for(const [id,plot] of Object.entries(stories)){
    const thread=current?record(prior.threads?.[id]):{};
    const step=Number.isInteger(thread.step)?clamp(thread.step,0,3):0;
    threads[id]={step,lead:thread.lead===1?1:0,ending:thread.ending===1?1:0,sample:plot.race?thread.sample||'':'',worked:thread.worked||0};
  }
  return {...carry,edition:'night-shift',day:Math.max(1,Math.floor(prior.day||1)),h:clamp(Math.floor(prior.h??8),0,23),cash:Math.max(0,Math.round(prior.cash??200)),at:Object.hasOwn(venues,prior.at)?prior.at:'home',en:meter(prior.en,80),food:meter(prior.food,70),mood:meter(prior.mood,60),heat:meter(prior.heat,0),rep:meter(prior.rep,0),home:record(prior.home),sk:record(prior.sk),z:current?record(prior.z):{pad:clamp(Math.floor(prior.z?.pad||0),0,2)},pp,threads,log:current&&Array.isArray(prior.log)?prior.log:[],intro:current&&prior.intro,over:0,race:null,season0:prior.season0||0};
}

export const work={diner:['Work the breakfast line',90,5,'charm'],wash:['Fold the showroom linens',62,3,'charm'],garage:['Bench-test a pump',92,4,'wrench'],walk:['Letter directions for a tour',55,2,'charm'],gym:['Set the practice floor',60,3,'fight'],pawn:['Catalog a type case',66,3,'wrench'],bar:['Cover the early bar',80,4,'charm'],court:['Score a pickup game',52,2,'fight'],scrap:['Sort the glass racks',74,3,'wrench'],docks:['Dispatch a night trailer',112,4,'drive'],market:['Work the pickle counter',70,3,'charm'],club:['Work the showroom door',85,4,'charm'],vesper:['Work the shadow booth',88,3,'charm'],marina:['Turn around a charter',100,4,'drive'],lake:['Tend the launch float',68,3,'drive']};
