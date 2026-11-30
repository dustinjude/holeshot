import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {vegasSource} from '../tools/vegas-source.mjs';
import {residentGlb} from '../tools/resident-glb.mjs';
import {locals as P,venues as L,whereabouts,openAt as isOpen} from '../src/vegas/locals.mjs';
import {stories,recollections,afterHours} from '../src/vegas/stories.mjs';
import {modelArt,residentModel} from '../src/vegas/models.mjs';
import {readLife,clamp as cl,hours,hoursAt,work} from '../src/vegas/life.mjs';

const read=path=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
const code=vegasSource(read).replace(/^import .+;$/gm,'');
const classic=JSON.parse(read('city/cast.json'));
assert.equal(Object.keys(P).length,16);assert.deepEqual(Object.values(stories).flatMap(plot=>plot.pair).sort(),Object.keys(P).sort());
const silhouettes=new Set();
for(const [id,person] of Object.entries(P)){
  assert.ok(!Object.hasOwn(classic,id)&&!Object.values(classic).some(old=>old.n===person.n));
  assert.equal(recollections[id].length,2);if(person.rom)assert.ok(afterHours[id]);
  assert.ok(residentModel(person.look).faces.length>250);silhouettes.add(JSON.stringify(residentModel(person.look).faces.map(face=>face.points)));
  assert.notEqual(modelArt(person.look),modelArt(person.look,{angle:1}));assert.ok(!modelArt(person.look).includes('NaN'));assert.ok(L[person.at]&&L[person.off]);
  const glb=residentGlb(person);assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(8),glb.length);const asset=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));assert.equal(asset.nodes[0].name,person.n);assert.ok(asset.accessors[0].max[1]>1);
}
assert.equal(silhouettes.size,16);
function session(saved){
  const dom=new JSDOM('<div id="city" data-vegas hidden></div><template id="cityT">'+read('city/city.html')+'</template>',{url:'https://example.test/',runScripts:'outside-only'}),win=dom.window;
  const hs=win.HS={wallet(get,set){this.purse={get,set};},city(on){win.CITYON=on;},info:()=>({round:0,total:9}),open(config){this.race=config;},resetAll(){}};
  win.localStorage.setItem('shc','classic');if(saved)win.localStorage.setItem('vegas.life',JSON.stringify(saved));
  Object.assign(win,{P,L,whereabouts,isOpen,stories,recollections,afterHours,modelArt,residentModel,readLife,cl,hours,hoursAt,work});
  win.eval(`(()=>{${code}\nwindow.inspectLife={S,render,activities};})()`);
  const root=win.document.getElementById('city').shadowRoot,state=win.inspectLife.S;
  const click=selector=>{const button=root.querySelector(selector);assert.ok(button,selector);button.click();};
  const choose=label=>{const button=[...root.querySelectorAll('#sheet [data-ch]')].find(item=>item.textContent===label);assert.ok(button&&!button.disabled,`Choice ${label}: ${root.querySelector('#sheet').textContent.slice(-220)}`);button.click();};
  const goto=(at,hour)=>{Object.assign(state,{at,h:hour,en:95});win.inspectLife.render();};
  choose("I'm 18 or older");if(!saved?.intro)choose('Explore the city');
  return {win,root,hs,state,click,choose,goto,dom};
}
const play=session({day:4,h:9,cash:820,pp:{sera:{met:true,b:90}},log:[{t:'yesterday',x:'Ruby and Kit'}],f:{vtEnd:'air'},home:{bed:1}});
const {win,root,state,click,choose,goto,hs}=play;
assert.equal(state.cash,820);assert.equal(state.home.bed,1);assert.equal(state.pp.sera,undefined);assert.equal(state.f,undefined);assert.equal(state.log.length,0);assert.equal(win.localStorage.getItem('shc'),'classic');
click('#tabs [data-tab="people"]');assert.equal(root.querySelectorAll('#people [data-who]').length,16);
click('#people [data-who="aster"]');choose('Inspect character model');const front=root.querySelector('#turn-figure').innerHTML;click('[data-turn="1"]');assert.notEqual(root.querySelector('#turn-figure').innerHTML,front);choose('Close');
click('#tabs [data-tab="map"]');assert.equal(root.querySelectorAll('#map [data-go]').length,16);
root.querySelector('#map [data-go="home"]').dispatchEvent(new win.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
click('#here [data-lead="transfer"]');choose('Play this chapter');choose(stories.transfer.leads[0].label);choose('Pocket the lead');
click('#phone');click('#pscreen [data-lead="transfer"]');choose('Travel to Fremont Walk');assert.equal(state.at,'walk');assert.equal(state.h,11);
click('#here [data-lead="transfer"]');choose('Play this chapter');choose(stories.transfer.task);choose('Keep the appointment');
click('#phone');click('#pscreen [data-lead="transfer"]');choose('Travel to Room 17');click('#here [data-lead="transfer"]');choose('Play this chapter');choose(stories.transfer.ends[0].label);choose('Close file');
assert.equal(state.threads.transfer.step,3);
for(const index of [0,1])for(const [id,plot] of Object.entries(stories)){
  const thread=state.threads[id];Object.assign(thread,{step:0,sample:'',worked:0});
  const arrive=speaker=>{const place=P[speaker].at;goto(place,L[place].o[0]+1);click(`#here [data-lead="${id}"]`);choose('Play this chapter');};
  arrive(plot.pair[0]);choose(plot.leads[index].label);choose('Pocket the lead');assert.equal(thread.lead,index);
  arrive(plot.pair[1]);assert.ok(root.querySelector('#sheet').textContent.includes(plot.middle[index]));choose(plot.task);choose('Keep the appointment');
  arrive(plot.pair[0]);if(plot.race){if(index===0){choose('Race Farah for a moving sample');hs.race.exit();assert.equal(thread.sample,'');arrive(plot.pair[0]);choose('Race Farah for a moving sample');hs.race.done({win:false,dnf:1});hs.race.exit();choose('Play this chapter');assert.equal(thread.sample,'field');}else choose('Take a stationary reading');}
  choose(plot.ends[index].label);choose('Close file');assert.equal(thread.step,3);assert.equal(thread.ending,index);
  const ending=plot.ends[index],at=P[ending.who].at;goto(at,L[at].o[0]+1);const job=[...root.querySelectorAll('#here [data-a]')].find(button=>button.textContent.includes(ending.gig));assert.ok(job&&!job.disabled);const before=state.cash;job.click();assert.equal(state.cash,before+ending.pay);assert.equal(win.inspectLife.activities().find(action=>action.title===ending.gig).ok,false);
}
goto('lake',9);click('#here [data-who="farah"]');choose('Talk to Farah');assert.ok(root.querySelector('#sheet').textContent.includes(recollections.farah[1]));choose('Say goodbye');
click('#tabs [data-tab="hustle"]');assert.match(root.querySelector('#hustle').textContent,/Clout & sponsors/);click('#hustle [data-x]');assert.ok(state.gig.runs>=2);click('#tabs [data-tab="here"]');
goto('docks',21);[...root.querySelectorAll('#here [data-a]')].find(button=>button.textContent.includes('Behind the Wheel')).click();choose('Drive the quick drop');assert.ok(root.querySelector('#getaway-board'));choose('Abandon the car');choose('Back to the city');
win.CITY.leave();assert.equal(win.CITYON,false);win.CITY.enter();assert.equal(win.CITYON,true);
const restored=session(JSON.parse(win.localStorage.getItem('vegas.life')));assert.ok(Object.values(restored.state.threads).every(thread=>thread.step===3&&thread.ending===1));assert.equal(restored.state.cash,state.cash);
play.dom.window.close();restored.dom.window.close();console.log('Vegas: 16 unique meshes and locals, 8 branching stories, all endings and unlocks, dispatch, travel, race, getaway and save continuity passed.');
