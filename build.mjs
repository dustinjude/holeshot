// Assembles the game into dist/: a plain static folder that any https host can serve and that installs to a phone's
// home screen. No dependencies: `node build.mjs`. With --test it writes dist-test/ instead, with a few test hooks
// exposed on window.__hs (see tests/smoke.mjs).
import {readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join, relative, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {locals} from './src/vegas/locals.mjs';
import {modelArt} from './src/vegas/models.mjs';
import {vegasSource} from './tools/vegas-source.mjs';
import {residentGlb} from './tools/resident-glb.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const TEST = process.argv.includes('--test');
const OUT = join(ROOT, TEST ? 'dist-test' : 'dist');
const src = p => join(ROOT, 'src', p);
const read = p => readFileSync(p, 'utf8');
const trim = s => s.replace(/\n+$/, '');

// The game is one script in one strict-mode scope. core.js goes first; shell.js holds one marker line for each other
// part, which is inserted there. Top-level consts are initialised in this order, so keep it.
let shell = read(src('game/shell.js'));
for (const k of ['draw', 'arcade', 'r3', 'party', 'run', 'bridge']) {
  const mark = '//@' + k;
  if (shell.split(mark).length !== 2) throw new Error(`src/game/shell.js needs exactly one "${mark}" line`);
  shell = shell.replace(mark, () => trim(read(src(`game/${k}.js`))));
}
let game = "(()=>{'use strict';\n" + trim(read(src('game/core.js'))) + '\n' + trim(shell) + '\n})();\n';
if (TEST) {
  // hooks for tests only: read the state, let the player's ski drive itself, run the sim faster than real time
  const hooks = ";window.__hs={state:()=>({mode,gmode,site:site.id,place:place(),lap:pl.lap,laps:LAPS,quality:QUAL,dpr:DPR," +
    "models:skis.filter(s=>s.model).map(s=>s.ri),gl:!!G.on,city:HX.on,cityOn:!!window.CITYON,kind:HX.kind,tour:tour.round,cash:gar.cash,run:wd.run?{bust:wd.run.bust,cargo:wd.run.cargo,hits:wd.run.hits,cops:ais.length}:null}),auto:()=>{pl.ai=true;pl.skill=.9;}," +
    "run:sec=>{for(let i=0;i<sec*120&&!paused;i++)update(1/120);},pay:n=>{gar.cash+=n;}};\n";
  game = game.replace(/\}\)\(\);\n$/, () => hooks + '})();\n');
}
new Function(game);   // parses only: a syntax error stops the build here instead of on a phone

// Side Hustle City is a script of its own, so its names stay out of the game's scope. Its styles and markup go into a
// <template> in the page, which the script copies into a shadow root.
let city;
if (TEST) {
  city = trim(read(src('city/city.js'))) + '\n';
  for (const k of ['icons','art','photo','ui','side-work','hustle','life','street','getaway','rhythm','world','talk','cut','folk','cast-room']) {
    const mark = '//@' + k;
    if (city.split(mark).length !== 2) throw new Error(`src/city/city.js needs exactly one "${mark}" line`);
    city = city.replace(mark, () => trim(read(src(`city/${k}.js`))));
  }
  if (city.split('/*@cast*/null').length !== 2) throw new Error('src/city/city.js needs exactly one /*@cast*/null');
  city = city.replace('/*@cast*/null', () => JSON.stringify(JSON.parse(read(src('city/cast.json')))));
  // What the people say and do (src/city/lines/<name>.json, read by folk.js), one object keyed by file name.
  {
    const dir = src('city/lines'), lines = {};
    for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
      try { lines[f.slice(0, -5)] = JSON.parse(read(join(dir, f))); } catch (e) { throw new Error(`src/city/lines/${f}: ${e.message}`); }
    }
    scenePics(lines);
    if (city.split('/*@lines*/null').length !== 2) throw new Error('src/city/folk.js needs exactly one /*@lines*/null');
    city = city.replace('/*@lines*/null', () => JSON.stringify(lines));
  }
  new Function(city);
}

let html = read(src('index.html'));
if (html.split('/*@css*/').length !== 2) throw new Error('src/index.html needs exactly one /*@css*/');
html = html.replace('/*@css*/', () => trim(read(src('style.css'))));
for (const [mark, file] of [['/*@citycss*/', 'city/city.css'], ['<!--@city-->', 'city/city.html']]) {
  if (html.split(mark).length !== 2) throw new Error(`src/index.html needs exactly one ${mark}`);
  html = html.replace(mark, () => trim(read(src(file))));
}

rmSync(OUT, {recursive: true, force: true});
mkdirSync(join(OUT, 'js'), {recursive: true});
if(TEST){writeFileSync(join(OUT, 'classic.html'), html);writeFileSync(join(OUT,'js/city.js'),city);}
const vegas = html.replace('Side Hustle Mobile','Mile Dispatch').replace('<title>Holeshot</title>', '<title>The Velvet Mile · Holeshot Las Vegas</title>')
  .replace('Jet ski closed-course racing from behind your ski.', 'Build a life in Las Vegas: work the Strip, make rent, fall for the locals and race at Lake Mead.')
  .replace('<div id="city" hidden>', '<div id="city" data-vegas hidden>')
  .replace('<div class="app"', '<div class="mile-head"><small>HOLESHOT &nbsp; / &nbsp; LAS VEGAS, NV</small><strong>The Velvet Mile</strong><span>THE NIGHT SHIFT &nbsp; ♦ &nbsp; RESIDENT EDITION</span></div><div class="app"')
  .replace('<div class="mile-head">', '<link rel="stylesheet" href="vegas/resident.css"><div class="mile-head">')
  .replace('<script src="js/city.js"></script>', '<div id="vegas-loading" role="status" style="position:fixed;inset:0;z-index:21;display:grid;place-content:center;background:#211a22;color:#efca82;font:italic 30px Georgia,serif">Checking in to Las Vegas…</div><script type="module" src="vegas/save.js"></script>');
writeFileSync(join(OUT, 'index.html'), vegas);
mkdirSync(join(OUT, 'vegas'), {recursive:true});
for (const file of ['resident.css','save.js','strip.svg','life.mjs','locals.mjs','stories.mjs','models.mjs']) cpSync(src('vegas/'+file), join(OUT,'vegas',file));
mkdirSync(join(OUT,'vegas/cast'),{recursive:true});
for(const [id,person] of Object.entries(locals)){
  for(const portrait of [true,false])writeFileSync(join(OUT,'vegas/cast',id+(portrait?'':'-figure')+'.svg'),modelArt(person.look,{portrait}));
  writeFileSync(join(OUT,'vegas/cast',id+'.glb'),residentGlb(person));
}
writeFileSync(join(OUT, 'js/game.js'), game);
writeFileSync(join(OUT,'js/vegas.js'),vegasSource(path=>read(src(path))));
cpSync(join(ROOT, 'vendor/three.min.js'), join(OUT, 'js/three.min.js'));
cpSync(join(ROOT, 'vendor/GLTFLoader.js'), join(OUT, 'js/GLTFLoader.js'));
cpSync(src('manifest.webmanifest'), join(OUT, 'manifest.webmanifest'));
cpSync(src('icons'), join(OUT, 'icons'), {recursive: true});
cpSync(join(ROOT, 'models'), join(OUT, 'models'), {recursive: true});
if(TEST){
  cpSync(src('city/references'), join(OUT, 'cast-references'), {recursive: true});
  cpSync(src('city/portraits'), join(OUT, 'cast-portraits'), {recursive: true});
}

// The offline cache lists every file and is named from a hash of their contents, so an installed copy picks up a
// new build by itself.
const files = [];
(function walk(d) {
  for (const f of readdirSync(d).sort()) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p); else files.push(relative(OUT, p).split('\\').join('/'));
  }
})(OUT);
const h = createHash('sha256');
for (const f of files) h.update(f).update(readFileSync(join(OUT, f)));
const version = 'holeshot-' + h.digest('hex').slice(0, 10);
let sw = read(src('sw.js'));
sw = sw.replace("'__VERSION__'", () => JSON.stringify(version)).replace('__FILES__', () => JSON.stringify(['./', ...files]));
writeFileSync(join(OUT, 'sw.js'), sw);

const kb = n => (n / 1024).toFixed(0) + ' KB';
const total = files.reduce((a, f) => a + statSync(join(OUT, f)).size, 0);
console.log(`built ${relative(ROOT, OUT)}/ (${files.length + 1} files, ${kb(total)}), game.js ${kb(game.length)}, cache ${version}`);

// Every panel of a story gets a photograph (netlify/lib/art.mts makes them): story beats and what follows a choice, dates,
// things that happen on the street, and the panels after a choice in a conversation or a text. In each scene the first panel
// in a place is the establishing shot, made from the place's photograph and the portraits of who is in it. Every later panel
// in that place is made from that shot (of), so the room, the light and what people are wearing stay put while the moment
// changes; until its own picture exists a later panel shows the establishing shot (alt) when nobody new has walked in. A
// panel's key goes on it as pic; what the server needs goes in netlify/lib/scenes.json. A key is a hash of the scene and
// the panel's words, so changing a panel's words remakes that picture and adding a panel disturbs no other.
function scenePics(lines) {
  const dark = h => h >= 20 || h < 6;
  // the bar has no windows and is shown open, so it is always its night picture; the club and the night market likewise
  const DIM = ['bar', 'club', 'market', 'vesper'];
  const fromOf = (bg, night) => bg + (night || DIM.includes(bg) ? '-night' : '-day');
  const hash = x => 'x-' + createHash('sha256').update(x).digest('hex').slice(0, 8);
  const out = {};
  const shoot = (id, panels, hh, alternate = false) => {
    const lead = {};
    (panels || []).forEach(p => {
      // not at home: the player's home changes (furnished, moved), so it keeps its own photograph for how it is now
      if (!p || p.bg === 'black' || p.bg === 'home') return;
      if (alternate && (p.h != null || DIM.includes(p.bg))) return;
      const h = p.h != null ? p.h : hh != null ? hh : 21, night = dark(h) || p.bg === 'vesper', who = p.who || [];
      const what = (p.cap || (p.say || []).map(([k, x]) => x).join(' ')).replace(/["“”]/g, '').slice(0, 420);
      const grp = p.bg + (night || DIM.includes(p.bg) ? '|n' : '|d'), first = lead[grp];
      // the scene's opening shot keeps the scene's own key
      const key = !Object.keys(lead).length ? hash(id) : hash(id + '|' + p.bg + '|' + who.join(';') + '|' + what);
      if (alternate) p.otherPic = key;
      else p.pic = key;
      if (!first) { lead[grp] = {key, who}; out[key] = {from: fromOf(p.bg, night), who, what, night}; return; }
      if (key !== first.key) out[key] = {from: fromOf(p.bg, night), of: first.key, who, what, night};
      if (!alternate && key !== first.key && who.every(([w]) => first.who.some(([x]) => x === w))) p.alt = first.key;
    });
  };
  const anytime = (id, panels, hour) => {
    shoot(id, panels, hour);
    shoot(id + ':other-light', panels, dark(hour) ? 14 : 22, true);
    for (const panel of panels) if (panel?.otherPic) panel.dn = dark(hour) ? 1 : 0;
  };
  const after = ch => (ch || []).flatMap(c => [...(c.then || []), ...((c.win || {}).then || []), ...((c.lose || {}).then || [])]);
  for (const [k, d] of Object.entries(lines)) {
    for (const b of d.beats || []) shoot(k + ':' + b.id, [...b.scene, ...after(b.ch)], b.h && b.h[0]);
    for (const x of d.dates || []) shoot(k + ':' + x.id, [...x.scene, ...after(x.ch)], 21);
    for (const c of d.chats || []) anytime(k + ':' + c.id, after(c.opts), 14);
    for (const t of d.texts || []) anytime(k + ':' + t.id, after(t.opts), 14);
    for (const e of d.street || []) {
      // a street encounter written as one paragraph is one panel: where it happens and whose face it shows
      if (!e.scene) e.scene = [{bg: e.bg || 'alley', who: e.face ? [[e.face, 'flat']] : [], cap: e.x}];
      anytime(k + ':' + e.id, [...e.scene, ...after(e.ch)], e.when && e.when.h ? e.when.h[0] : 14);
    }
  }
  const file = join(ROOT, 'netlify/lib/scenes.json'), next = JSON.stringify(out, Object.keys(out).sort().concat(['from', 'of', 'who', 'what', 'night']), 1) + '\n';
  let prev = ''; try { prev = read(file); } catch (e) {}
  if (prev !== next) writeFileSync(file, next);
}
