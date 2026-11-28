// Assembles the game into dist/: a plain static folder that any https host can serve and that installs to a phone's
// home screen. No dependencies: `node build.mjs`. With --test it writes dist-test/ instead, with a few test hooks
// exposed on window.__hs (see tests/smoke.mjs).
import {readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join, relative, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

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
let city = trim(read(src('city/city.js'))) + '\n';
for (const k of ['art', 'photo', 'ui', 'hustle', 'life', 'street', 'talk', 'cut', 'folk']) {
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

let html = read(src('index.html'));
if (html.split('/*@css*/').length !== 2) throw new Error('src/index.html needs exactly one /*@css*/');
html = html.replace('/*@css*/', () => trim(read(src('style.css'))));
for (const [mark, file] of [['/*@citycss*/', 'city/city.css'], ['<!--@city-->', 'city/city.html']]) {
  if (html.split(mark).length !== 2) throw new Error(`src/index.html needs exactly one ${mark}`);
  html = html.replace(mark, () => trim(read(src(file))));
}

rmSync(OUT, {recursive: true, force: true});
mkdirSync(join(OUT, 'js'), {recursive: true});
writeFileSync(join(OUT, 'index.html'), html);
writeFileSync(join(OUT, 'js/game.js'), game);
writeFileSync(join(OUT, 'js/city.js'), city);
cpSync(join(ROOT, 'vendor/three.min.js'), join(OUT, 'js/three.min.js'));
cpSync(join(ROOT, 'vendor/GLTFLoader.js'), join(OUT, 'js/GLTFLoader.js'));
cpSync(src('manifest.webmanifest'), join(OUT, 'manifest.webmanifest'));
cpSync(src('icons'), join(OUT, 'icons'), {recursive: true});
cpSync(join(ROOT, 'models'), join(OUT, 'models'), {recursive: true});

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

// Story scenes get a photograph each (netlify/lib/art.mts makes them): for every story beat and every date, the first panel
// with people in it is the shot. Its key goes on that panel, and on the scene's other panels in the same place, as pic; what
// the server needs to make it goes in netlify/lib/scenes.json, which the server reads. Changing a scene's words changes its
// prompt and so its picture.
function scenePics(lines) {
  const SETPIC = {pier: 'pier-night', rest: 'rest-night', truck: 'truck-night', roof: 'roof-night', river: 'river-night', county: 'county-day',
    boat: 'boat-night', office: 'office-day', alley: 'alley-night', apt: 'apt-night'};
  const dark = h => h >= 20 || h < 6;
  // the bar has no windows and is shown open, so it is always its night picture
  const fromOf = (bg, night) => SETPIC[bg] || (bg === 'home' ? 'home0' : bg) + (night || bg === 'bar' ? '-night' : '-day');
  const out = {};
  const shoot = (id, panels, extra, hh) => {
    // not at home: the player's home changes (furnished, moved), so it keeps its own photograph for how it is now
    const i = (panels || []).findIndex(p => p.bg !== 'black' && p.bg !== 'home' && (p.who || []).length);
    if (i < 0) return;
    const p = panels[i], h = p.h != null ? p.h : hh != null ? hh : 21, night = dark(h);
    const key = 'x-' + createHash('sha256').update(id).digest('hex').slice(0, 8);
    const what = (p.cap || (p.say || []).map(([k, x]) => x).join(' ')).replace(/["\u201c\u201d]/g, '').slice(0, 420);
    out[key] = {from: fromOf(p.bg, night), who: p.who, what, night};
    // the shot also stands in for the scene's other panels in the same place, at the same time of day, with nobody else in them
    for (const q of [...panels, ...extra]) if (q.bg === p.bg && (q.h == null || dark(q.h) === night || q.bg === 'bar')
      && (q.who || []).every(([w]) => p.who.some(([x]) => x === w))) q.pic = key;
  };
  for (const [k, d] of Object.entries(lines)) {
    for (const b of d.beats || []) {
      const then = (b.ch || []).flatMap(c => [...(c.then || []), ...((c.win || {}).then || []), ...((c.lose || {}).then || [])]);
      shoot(k + ':' + b.id, b.scene, then, b.h && b.h[0]);
    }
    for (const x of d.dates || []) shoot(k + ':' + x.id, x.scene, [], 21);
  }
  const file = join(ROOT, 'netlify/lib/scenes.json'), next = JSON.stringify(out, Object.keys(out).sort().concat(['from', 'who', 'what', 'night']), 1) + '\n';
  let prev = ''; try { prev = read(file); } catch (e) {}
  if (prev !== next) writeFileSync(file, next);
}
