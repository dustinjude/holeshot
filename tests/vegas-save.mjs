import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';

const src=readFileSync(new URL('../src/vegas/save.js',import.meta.url),'utf8').replace("await import('../js/vegas.js');",'');
async function session(initial,remote){
  const {window}=new JSDOM('',{url:'https://game.example/'}),localStorage=window.localStorage,requests=[];
  for(const [key,value] of Object.entries(initial))localStorage.setItem(key,value);
  const fetch=async(_,options)=>{requests.push(options);if(!remote)throw Error('offline');return options.method==='PUT'?Response.json({revision:remote.revision+1}):Response.json(remote);};
  const flush=await runInNewContext(`(async()=>{${src};return flush;})()`,{window,document:window.document,navigator:{onLine:true},localStorage,fetch,AbortSignal,setTimeout});
  return {window,localStorage,requests,flush};
}
const server={'vegas.life':'{"day":12}','holeshot.velvet.tour13':'race data'};
const game=await session({shc:'old city'},{revision:4,snapshot:server});
assert.equal(game.localStorage.getItem('vegas.life'),server['vegas.life']);assert.equal(game.localStorage.getItem('shc'),'old city');
game.localStorage.setItem('vegas.life','{"day":13}');await game.flush();
const upload=JSON.parse(game.requests.at(-1).body);assert.equal(upload.revision,4);assert.equal(upload.snapshot['holeshot.velvet.tour13'],'race data');assert.ok(!('shc' in upload.snapshot));assert.equal(game.localStorage.getItem('vegas.backup.revision'),'5');
const offline=await session({'vegas.life':'offline progress'},null);assert.equal(offline.localStorage.getItem('vegas.life'),'offline progress');
game.window.close();offline.window.close();console.log('Vegas save: restore, revisioned backup, offline fallback and isolation passed.');
