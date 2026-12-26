// Assembles the app into dist/: a plain static folder that any https host can serve and that installs to a phone's home
// screen. No dependencies: `node build.mjs`.
// Until merge two (docs/tour/tech.md 1.4) the site root keeps today's game: legacy/ is today's built site, frozen, and is
// copied into dist/ unchanged and then checked byte for byte. Holeshot: Plate One is built into dist/t/.
// With --test it writes dist-test/ instead, with Plate One at its root and no legacy copy, and with a few test hooks exposed
// on window.__hs (see tests/smoke.mjs).
import {readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync, existsSync, mkdtempSync, renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join, relative, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {compile} from './tools/packs.mjs';
import {fileURLToPath} from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const TEST = process.argv.includes('--test');
const DIST = join(ROOT, TEST ? 'dist-test' : 'dist');
const LEGACY = join(ROOT, 'legacy');
// where Plate One goes, on disk and as the address it is served at
const OUT = DIST;
const BASE = '/';
const src = p => join(ROOT, 'src', p);
const read = p => readFileSync(p, 'utf8');
const trim = s => s.replace(/\n+$/, '');
// every file under a folder, as paths relative to it with forward slashes, in a stable order
const walk = (top, skip = '') => {
  const out = [];
  (function go(d) {
    for (const f of readdirSync(d).sort()) {
      const p = join(d, f);
      if (skip && p === skip) continue;
      if (statSync(p).isDirectory()) go(p); else out.push(relative(top, p).split('\\').join('/'));
    }
  })(top);
  return out;
};

// The game is one script in one strict-mode scope. core.js goes first, then courses.js; shell.js holds one marker line for
// each other part, which is inserted there. Top-level consts are initialised in this order, so keep it.
let shell = read(src('game/shell.js'));
for (const k of ['tele', 'draw', 'arcade', 'r3', 'pro3', 'party', 'run', 'hub3', 'bridge']) {
  const mark = '//@' + k;
  if (shell.split(mark).length !== 2) throw new Error(`src/game/shell.js needs exactly one "${mark}" line`);
  shell = shell.replace(mark, () => trim(read(src(`game/${k}.js`))));
}
let game = "(()=>{'use strict';\n" + trim(read(src('game/core.js'))) + '\n' + trim(read(src('game/courses.js'))) + '\n' + trim(shell) + '\n})();\n';
if (TEST) {
  // hooks for tests only: read the state, let the player's ski drive itself, run the sim faster than real time
  const hooks = ";window.__hs={state:()=>({mode,gmode,site:site.id,place:place(),lap:pl.lap,laps:LAPS,quality:QUAL,dpr:DPR," +
    "skins:skis.filter(s=>s.skin).length,riders:skis.filter(s=>s.rig&&s.rig.k3).length,resc:pl.resc,fin:pl.fin,paused,t:wd.t,gl:!!G.on,city:HX.on,cityOn:!!window.CITYON,kind:HX.kind,tour:tour.round,cash:gar.cash,run:wd.run?{bust:wd.run.bust,cargo:wd.run.cargo,hits:wd.run.hits,cops:ais.length}:null,band:ST.band,react:ST.react,jumped:ST.jump,late:ST.late,t1:ST.turn1,count:countT,v:pl.v,brk:pl.brk,hold:pl.hold," +
    "splits:splits.slice(),lastLap,lt:pl.lt?pl.lt.slice():null,rec,gapA:el.gapA.textContent,gapB:el.gapB.textContent,gapAc:el.gapA.className,gapBc:el.gapB.className})," +
    // auto(k) rides at skill k (.9 if left out), so a test can have the player finish down the order.
    // a ski on autopilot that is still waiting on the line for a tap leaves .1 s after the band, as every ski did before
    "auto:k=>{pl.ai=true;pl.skill=k>0?k:.9;if(pl.hold>8)pl.hold=Math.max(0,.1-wd.t);}," +
    "run:sec=>{for(let i=0;i<sec*120&&!paused;i++)update(1/120);},pay:n=>{gar.cash+=n;}};\n";
  game = game.replace(/\}\)\(\);\n$/, () => hooks + '})();\n');
}
new Function(game);   // parses only: a syntax error stops the build here instead of on a phone

// The story is a script of its own, so its names stay out of the game's scope. Each of its parts is joined in at its
// //@name line (src/tour/<name>.js). Its styles and markup go into a <template> in the page, which the script copies into
// a shadow root.
let tour = trim(read(src('tour/tour.js'))) + '\n';
{
  const marks = [...tour.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1]);
  for (const k of marks) {
    if (tour.split('//@' + k + '\n').length !== 2) throw new Error(`src/tour/tour.js needs exactly one "//@${k}" line`);
    tour = tour.replace('//@' + k + '\n', () => trim(read(src(`tour/${k}.js`))) + '\n');
  }
}
// The content packs (src/tour/packs) are checked and compiled by tools/packs.mjs: any pack-check error stops the build.
// The packs are written to a scratch folder now and copied in once the output folder exists; the picture catalog and the
// live-line cast go to netlify/lib for the server. packv holds each pack's hash, so the story fetches a changed pack fresh.
const PACKS_TMP = mkdtempSync(join(tmpdir(), 'holeshot-packs-'));
const {packv} = compile({dir: src('tour/packs'), out: PACKS_TMP, lib: join(ROOT, 'netlify/lib'), log: console.log});
// The reference renders some people's anchors are made from are inputs for the art function, never served pictures.
if (existsSync(src('tour/refs'))) cpSync(src('tour/refs'), join(ROOT, 'netlify/lib/refs'), {recursive: true});
if (tour.split('/*@packv*/null').length !== 2) throw new Error('src/tour/tour.js needs exactly one /*@packv*/null');
tour = tour.replace('/*@packv*/null', () => JSON.stringify(packv));
// The people's photographs that ship with the app (photos/, made by tools/photos): photo.js is told which there are.
{
  if (tour.split('/*@people*/null').length !== 2) throw new Error('src/tour/photo.js needs exactly one /*@people*/null');
  const dir = d => existsSync(join(ROOT, 'photos', d)) ? readdirSync(join(ROOT, 'photos', d)).filter(f => /^[a-z0-9-]+\.(webp|jpg)$/.test(f)).sort() : [];
  const map = d => Object.fromEntries(dir(d).map(f => [f.replace(/\.\w+$/, ''), createHash('sha256').update(readFileSync(join(ROOT, 'photos', d, f))).digest('hex').slice(0, 8)]));
  const tall = existsSync(join(ROOT, 'photos/tall.json')) ? JSON.parse(read(join(ROOT, 'photos/tall.json'))) : [];
  tour = tour.replace('/*@people*/null', () => JSON.stringify({cut: map('cut'), face: map('face'), tall}));
}
new Function(tour);

let html = read(src('index.html'));
if (html.split('/*@css*/').length !== 2) throw new Error('src/index.html needs exactly one /*@css*/');
html = html.replace('/*@css*/', () => trim(read(src('style.css'))));
for (const [mark, file] of [['/*@tourcss*/', 'tour/tour.css'], ['<!--@tour-->', 'tour/tour.html']]) {
  if (html.split(mark).length !== 2) throw new Error(`src/index.html needs exactly one ${mark}`);
  html = html.replace(mark, () => trim(read(src(file))));
}
// the installed app opens where Plate One is served, and stays there
const manifest = JSON.parse(read(src('manifest.webmanifest')));
manifest.start_url = manifest.scope = BASE;

const STAGE = DIST + '.__tmp';
const OLD = DIST + '.__old';
rmSync(STAGE, {recursive: true, force: true});
rmSync(OLD, {recursive: true, force: true});
mkdirSync(join(STAGE, 'js'), {recursive: true});
writeFileSync(join(STAGE, 'index.html'), html);
writeFileSync(join(STAGE, 'js/game.js'), game);
writeFileSync(join(STAGE, 'js/tour.js'), tour);
writeFileSync(join(STAGE, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
cpSync(join(ROOT, 'vendor/three.min.js'), join(STAGE, 'js/three.min.js'));
cpSync(join(ROOT, 'vendor/GLTFLoader.js'), join(STAGE, 'js/GLTFLoader.js'));
cpSync(src('icons'), join(STAGE, 'icons'), {recursive: true});
if (!TEST && existsSync(join(ROOT, 'tools/next/lod.mjs')) && !existsSync(join(ROOT, 'models/people-lod/nico/12k/model.json'))) {
  execFileSync(process.execPath, [join(ROOT, 'tools/next/lod.mjs'), 'all', '--head-err', '.012'], {cwd: ROOT, stdio: 'inherit'});
}
cpSync(join(ROOT, 'models'), join(STAGE, 'models'), {recursive: true});
for (const d of ['cut', 'face']) if (existsSync(join(ROOT, 'photos', d))) cpSync(join(ROOT, 'photos', d), join(STAGE, 'photos', d), {recursive: true});
if (readdirSync(PACKS_TMP).length) cpSync(PACKS_TMP, join(STAGE, 'packs'), {recursive: true});
rmSync(PACKS_TMP, {recursive: true, force: true});

// The offline cache lists core files Plate One ships (skipping on-demand 3D hub cast, trophy, and optional ski-50)
// and is named from a hash of their contents, so an installed copy picks up a new build by itself.
const allFiles = walk(STAGE);
const swFiles = allFiles.filter(f => !f.startsWith('photos/') && !f.startsWith('models/people/') && !f.startsWith('models/people-lod/') && !f.startsWith('models/hub/') && !f.startsWith('models/sandbar/') && !f.startsWith('models/stiltsville/') && !f.startsWith('models/race/') && !f.startsWith('models/trophy/') && !f.startsWith('models/ski-50/'));
const h = createHash('sha256');
for (const f of swFiles) h.update(f).update(readFileSync(join(STAGE, f)));
const version = 't-files-' + h.digest('hex').slice(0, 10);
let sw = read(src('sw.js'));
if (sw.split("'__VERSION__'").length !== 2 || sw.split('__FILES__').length !== 2) throw new Error('src/sw.js needs one __VERSION__ and one __FILES__');
sw = sw.replace("'__VERSION__'", () => JSON.stringify(version)).replace('__FILES__', () => JSON.stringify(['./', ...swFiles]));
writeFileSync(join(STAGE, 'sw.js'), sw);

const kb = n => (n / 1024).toFixed(0) + ' KB';
const total = allFiles.reduce((a, f) => a + statSync(join(STAGE, f)).size, 0);
if (existsSync(DIST)) renameSync(DIST, OLD);
renameSync(STAGE, DIST);
rmSync(OLD, {recursive: true, force: true});
if (!TEST && existsSync(join(ROOT, 'app/vite.config.ts'))) {
  execFileSync(process.execPath, [join(ROOT, 'tools/next/mkcore.mjs')], {cwd: ROOT, stdio: 'inherit'});
  execFileSync(join(ROOT, 'node_modules/.bin/vite'), ['build', '--config', 'app/vite.config.ts'], {cwd: ROOT, stdio: 'inherit'});
}
console.log(`built ${relative(ROOT, OUT)}/ (${allFiles.length + 1} files, ${kb(total)}), game.js ${kb(game.length)}, tour.js ${kb(tour.length)}, cache ${version}`);
