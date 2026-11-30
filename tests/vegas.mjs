import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {vegasText} from '../src/vegas/edition.mjs';

const read=file=>readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const lines=Object.fromEntries(readdirSync(new URL('../src/city/lines/',import.meta.url)).map(file=>[file.slice(0,-5),JSON.parse(read('city/lines/'+file))]));
const source=vegasText(read('city/city.js').replace(/^\/\/@([\w-]+)$/gm,(_,name)=>read(name==='residency'?'vegas/residency.js':'city/'+name+'.js')).replace('/*@cast*/null',()=>read('city/cast.json')).replace('/*@lines*/null',()=>JSON.stringify(lines)));
const dom=new JSDOM('<div id="city" data-vegas hidden></div><template id="cityT">'+vegasText(read('city/city.html'))+'</template>',{runScripts:'outside-only',url:'https://game.example/',pretendToBeVisual:true});
const win=dom.window,storage=win.localStorage;
storage.setItem('shc',JSON.stringify({cash:98765}));
const hs=win.HS={city(on){win.CITYON=on;},wallet(){},info:()=>({round:0,total:9,next:'Lake Mead',pos:1,pts:0,cls:'Stock',craft:'Ski',wear:100}),open(config){this.race=config;},resetAll(){}};
win.eval('"use strict";'+source.replace(/\}\)\(\);\s*$/, 'window.checkLife={state:()=>S,acts:A,pp,refresh:render,go,tab,places:L};})();'));
const game=win.checkLife,root=win.document.getElementById('city').shadowRoot,state=game.state();
assert.match(root.querySelector('#sheet').textContent,/Welcome to Las Vegas/);
for(let count=0;count<8&&root.querySelector('#modal').classList.contains('show');count++)root.querySelector('[data-ch]').click();
assert.equal(state.cash,200);assert.equal(Object.keys(game.places).length,16);
assert.equal(game.places.home.n,'Room 17');assert.equal(JSON.parse(storage.getItem('shc')).cash,98765);
game.tab('map');assert.equal(root.querySelectorAll('#map [data-go]').length,16);game.tab('here');
const clear=()=>{for(let count=0;count<15&&root.querySelector('#modal').classList.contains('show');count++)root.querySelector('[data-ch]').click();};
const goto=(at,day,h)=>{clear();Object.assign(state,{at,day,h,en:100,food:100});game.refresh();clear();};
function act(label){const action=game.acts().find(item=>item.n===label);assert.ok(action?.ok,label);action.fn();}
function decision(index){root.querySelectorAll('#sheet [data-ch]')[index].click();}
goto('club',1,22);act('Work the showroom door');assert.equal(state.cash,285);assert.equal(state.day,2);
goto('home',2,9);act('Read the offer on your door');decision(1);
goto('wash',2,14);assert.ok(!game.acts().some(item=>item.n==='Sit in on the motel vote'));
goto('wash',3,14);act('Sit in on the motel vote');decision(0);act('Cover a tenant relief shift');assert.equal(game.acts().find(item=>item.n==='Cover a tenant relief shift').ok,false);
goto('club',3,22);act('The missing encore');decision(0);assert.ok(game.pp('sera').met);
goto('bar',4,19);act('Listen to the booth feed');decision(1);
goto('lake',5,12);act('Race Kit for the master');assert.equal(hs.race.mode,'drag');hs.race.exit();assert.equal(state.f.vtRace,undefined);
for(const result of [{win:false,dnf:1},{win:false},{win:true}]){
  goto('lake',5,12);act('Race Kit for the master');hs.race.done({kind:'drag',...result});hs.race.exit();assert.equal(state.f.vtRace,result.win?'master':'feed');
  goto('walk',5,16);act('Decide who gets the encore');decision(1);assert.equal(state.f.vtEnd,'artists');assert.equal(state.over,0);
  assert.equal(JSON.parse(storage.getItem('vegas.life')).f.vtEnd,'artists');delete state.f.vtRace;delete state.f.vtEnd;
}
goto('club',6,20);act('Play twenty-one');if(root.querySelector('#sheet').textContent.includes('Stand'))decision(1);clear();assert.equal(state.h,21);
win.CITY.leave();assert.equal(win.CITYON,false);win.CITY.enter();assert.equal(win.CITYON,true);
dom.window.close();console.log('Vegas: city startup, map, jobs, relationships, story gates, drag outcomes, saves and free racing passed.');
