// Checks src/city/lines/*.json, the written side of the city's people (read by src/city/folk.js): their shape, that every
// condition and effect is one folk.js understands, that people, places and pictures named exist, sizes, and the content rules:
// no one from the real race roster, no real brands, nothing sexual. `node tools/lines-check.mjs [file...]`, also run by
// `npm run test:lines`. Prints every problem and exits 1 if there are any. --stats prints how much each file holds.
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname, basename} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'src/city/lines');
const CAST = JSON.parse(readFileSync(join(ROOT, 'src/city/cast.json'), 'utf8'));
const args = process.argv.slice(2), STATS = args.includes('--stats');
const files = args.filter(a => !a.startsWith('--'));
const list = files.length ? files : readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => join(DIR, f));

const PLACES = ['home', 'diner', 'court', 'bar', 'pawn', 'garage', 'docks', 'gym', 'lake', 'wash', 'scrap', 'market', 'club', 'walk', 'marina'];
const SETS = ['pier', 'rest', 'truck', 'roof', 'river', 'county', 'boat', 'office', 'alley', 'apt', 'black'];
const FACEONLY = ['vance', 'ia', 'crew'];
const PEOPLE = Object.keys(CAST), WHOK = [...PEOPLE, ...FACEONLY];
const MOODS = ['up', 'flat', 'down', 'cold'];
const SKILLS = ['drive', 'wrench', 'charm', 'fight'];
const NEEDS = ['shift_diner', 'fix_walkin', 'shift_garage', 'help_marcus', 'race', 'train', 'fight', 'nightrun', 'respray', ...PEOPLE.map(k => 'see_' + k)];
const PLANS = ['first', 'pier', 'dinner', 'truck', 'roof', 'ride', 'stay', 'dance'];
const SCENEO = ['closed', 'party', 'fight', 'race', 'boat', 'vance', 'chop', 'lost', 'pad', 'bed', 'tv', 'fridge', 'safe', 'cactus'];

// The content rules. The roster and brand lists match tests/art.mjs.
const ROSTER = /vanjae|vaylon|ramgeet|garrett|loftin|mclean|macclugage|dustin|charrier|deven|\btory\b|\bandre\b|\bgj\b/i;
const BRANDS = /yamaha|sea-?doo|kawasaki|monster energy|red bull|nike|adidas|coca|pepsi|\bford\b|chevy|toyota|honda|rolex|gucci|uber|instagram|tiktok|facebook|venmo|walmart|starbucks|budweiser|jack daniel|hennessy|marlboro/i;
const LEWD = /\bsex\b|\bsexy\b|sexual|nude|naked|lingerie|bikini|seductive|cleavage|topless|underwear|orgasm|\bmoan|breasts?\b|erotic|aroused|horny|condom|\bstrip(ped|s)? (off|down)|undress|in bed together|make love|making love|hook(ed)? up/i;
// The city is modeled on New Orleans but invented: none of its real names may appear.
const REALPLACE = /new orleans|\bnola\b|louisiana|mississippi|bourbon street|french quarter|\btrem[eé]\b|superdome|canal street|frenchmen street|pontchartrain|garden district|jackson square|caf[eé] du monde|bywater|marigny|st\. charles|magazine street|ninth ward|9th ward|congo square|preservation hall|katrina|zulu|rex parade|endymion|bacchus/i;
const DRUGHOW = /\bcook(ing)? (meth|crack)|recipe for|how to (make|cook|build)/i;

let bad = 0;
const err = (f, where, msg) => { bad++; console.log(`${basename(f)} ${where}: ${msg}`); };
const isStr = (x, max) => typeof x === 'string' && x.trim().length > 0 && x.length <= max;
const ID = /^[a-z0-9_]+$/;
const seenIds = new Map();

function text(f, where, x, max) {
  if (!isStr(x, max)) return err(f, where, `needs text of 1 to ${max} characters (got ${typeof x === 'string' ? x.length : typeof x})`);
  if (ROSTER.test(x)) err(f, where, `names someone from the real race roster: "${x.match(ROSTER)[0]}"`);
  if (BRANDS.test(x)) err(f, where, `names a real brand: "${x.match(BRANDS)[0]}"`);
  if (LEWD.test(x)) err(f, where, `sexual wording is not allowed: "${x.match(LEWD)[0]}"`);
  if (REALPLACE.test(x)) err(f, where, `names a real place or thing from New Orleans (the city is invented): "${x.match(REALPLACE)[0]}"`);
  if (DRUGHOW.test(x)) err(f, where, `reads like real-world instructions: "${x.match(DRUGHOW)[0]}"`);
  if (/[<>]/.test(x)) err(f, where, 'no < or > (no HTML)');
  if (/\{|\}/.test(x)) err(f, where, 'no { or } (there are no templates)');
  if (/[—]/.test(x)) err(f, where, 'no em dashes');
}
const keysOnly = (f, where, o, allowed) => { for (const k in o) if (!allowed.includes(k)) err(f, where, `unknown key "${k}"`); };

const WHEN = ['st', 'stx', 'b', 'bx', 't', 'tx', 'rom', 'know', 'mood', 'day', 'dayx', 'h', 'at', 'heat', 'heatx', 'cash', 'rep', 'repx', 'pmood',
  'flag', 'noflag', 'since', 'met', 'notmet', 'with', 'seen', 'notseen', 'q', 'lvl', 'sto', 'stox', 'romo', 'gar', 'car', 'chop', 'piece',
  'kowGone', 'dexDead', 'booked', 'nurse', 'dove', 'v', 'pad', 'hap', 'rounds', 'mwins', 'bribes', 'chance'];
// flags the city's own code sets (salCollect in city.js), which the written lines may read
const CODEFLAGS = ['col_tommy', 'col_paid', 'col_warned'];
const Q = {rosa: [0, 1, 2, 3, 5], nia: [0, 1, 2, 3, 4], june: [0, 1, 2], marcus: [0, 2, 3, 4], dex: [0, 2, 3]};
function when(f, where, w, chanceOk) {
  if (w == null) return;
  if (typeof w !== 'object' || Array.isArray(w)) return err(f, where, 'when must be an object');
  keysOnly(f, where + '.when', w, WHEN);
  const ppl = x => [].concat(x).forEach(k => PEOPLE.includes(k) || err(f, where, `unknown person "${k}"`));
  for (const [k, v] of Object.entries(w)) {
    if (['met', 'notmet', 'with'].includes(k)) ppl(v);
    if (['sto', 'stox', 'romo'].includes(k)) ppl(Object.keys(v));
    if (k === 'q') for (const [q, x] of Object.entries(v)) { if (!Q[q]) err(f, where, `unknown quest "${q}"`); else [].concat(x).forEach(n => Q[q].includes(n) || err(f, where, `q.${q} is never ${n}`)); }
    if (k === 'lvl') Object.keys(v).forEach(s => SKILLS.includes(s) || err(f, where, `unknown skill "${s}"`));
    if (k === 'at') [].concat(v).forEach(p => PLACES.includes(p) || err(f, where, `unknown place "${p}"`));
    if (k === 'h' && !(Array.isArray(v) && v.length === 2 && v.every(n => Number.isInteger(n) && n >= 0 && n <= 24))) err(f, where, 'h must be [from, until] hours');
    if (k === 'mood') [].concat(v).forEach(m => ['up', 'flat', 'down'].includes(m) || err(f, where, `unknown mood "${m}"`));
    if (['flag', 'noflag'].includes(k)) [].concat(v).forEach(x => ID.test(x) || err(f, where, `bad flag "${x}"`));
    if (k === 'chance' && !chanceOk) err(f, where, 'chance is only for texts and the street (it would flicker on the map)');
    if (['st', 'stx'].includes(k) && !(Number.isInteger(v) && v >= -1 && v <= 3)) err(f, where, `${k} must be -1 to 3`);
    if (['mwins', 'bribes'].includes(k) && !(Number.isInteger(v) && v >= 1 && v <= 9)) err(f, where, `${k} is a count, 1 to 9`);
  }
}
const FX = ['b', 't', 'scar', 'bk', 'tk', 'cash', 'heat', 'rep', 'mood', 'en', 'food', 'pmood', 'flag', 'unflag', 'mem', 'memk', 'gossip', 'rom', 'xp', 'log', 'news', 'did', 'meet', 'hrs', 'sleep'];
const RANGE = {b: [-30, 25], t: [-30, 20], cash: [-5000, 6000], heat: [-30, 40], rep: [-15, 15], mood: [-30, 30], en: [-50, 40], food: [-30, 60], hrs: [0, 12], rom: [0, 4]};
function fx(f, where, o) {
  if (o == null) return;
  if (typeof o !== 'object' || Array.isArray(o)) return err(f, where, 'fx must be an object');
  keysOnly(f, where + '.fx', o, FX);
  for (const [k, v] of Object.entries(o)) {
    if (RANGE[k] && !(typeof v === 'number' && v >= RANGE[k][0] && v <= RANGE[k][1])) err(f, where, `fx.${k} must be a number from ${RANGE[k][0]} to ${RANGE[k][1]}`);
    if ((k === 'bk' || k === 'tk')) for (const [p, n] of Object.entries(v)) { if (!PEOPLE.includes(p)) err(f, where, `unknown person "${p}"`); if (typeof n !== 'number' || Math.abs(n) > 25) err(f, where, `fx.${k}.${p} out of range`); }
    if (k === 'memk') for (const [p, x] of Object.entries(v)) { if (!PEOPLE.includes(p)) err(f, where, `unknown person "${p}"`); text(f, where + '.memk', x, 90); }
    if (k === 'scar' && !(Array.isArray(v) && v.length === 2 && v[0] <= 60 && v[1] <= 40)) err(f, where, 'fx.scar is [trust lost up to 60, ceiling lowered up to 40]');
    if (k === 'pmood' && !['up', 'flat', 'down'].includes(v)) err(f, where, 'fx.pmood is up, flat or down');
    if (['flag', 'unflag'].includes(k)) [].concat(v).forEach(x => ID.test(x) || err(f, where, `bad flag "${x}"`));
    if (k === 'mem') text(f, where + '.mem', v, 90);
    if (k === 'log' || k === 'news') text(f, where + '.' + k, v, 220);
    if (k === 'gossip' && !(Array.isArray(v) && typeof v[0] === 'number' && Math.abs(v[0]) <= 15)) err(f, where, 'fx.gossip is [amount up to 15, "what they heard"]');
    if (k === 'gossip' && Array.isArray(v)) text(f, where + '.gossip', v[1], 90);
    if (k === 'xp') { const m = typeof v === 'string' ? {[v]: 1} : v; Object.keys(m).forEach(s => SKILLS.includes(s) || err(f, where, `unknown skill "${s}"`)); }
    if (k === 'did' && !NEEDS.includes(v)) err(f, where, `unknown need "${v}"`);
    if (k === 'meet') [].concat(v).forEach(p => PEOPLE.includes(p) || err(f, where, `unknown person "${p}"`));
    if (k === 'sleep' && typeof v !== 'boolean' && v !== 1) err(f, where, 'fx.sleep is true');
  }
}
function panels(f, where, list, min = 1, max = 8) {
  if (!Array.isArray(list) || list.length < min || list.length > max) return err(f, where, `needs ${min} to ${max} panels`);
  list.forEach((p, i) => {
    const w = `${where}[${i}]`;
    keysOnly(f, w, p, ['bg', 'h', 'who', 'cap', 'say', 'o']);
    if (!PLACES.includes(p.bg) && !SETS.includes(p.bg)) err(f, w, `bg must be a place (${PLACES.join(', ')}) or a set (${SETS.join(', ')})`);
    if (p.h != null && !(Number.isInteger(p.h) && p.h >= 0 && p.h <= 23)) err(f, w, 'h is an hour, 0 to 23');
    if (p.o) { keysOnly(f, w + '.o', p.o, SCENEO); if (!PLACES.includes(p.bg)) err(f, w, 'o is only for the nine places'); }
    if (p.who != null) {
      if (!Array.isArray(p.who) || p.who.length > 3) err(f, w, 'who is up to 3 [person, mood] pairs');
      else p.who.forEach(x => { if (!Array.isArray(x) || !WHOK.includes(x[0]) || !MOODS.includes(x[1])) err(f, w, `bad who ${JSON.stringify(x)}`); });
    }
    if (!p.cap && !(p.say && p.say.length)) err(f, w, 'a panel needs a cap or something said');
    if (p.cap != null) text(f, w + '.cap', p.cap, 320);
    if (p.say != null) {
      if (!Array.isArray(p.say) || p.say.length > 4) err(f, w, 'say is up to 4 [who, line] pairs');
      else p.say.forEach((s, j) => { if (!Array.isArray(s) || !(s[0] === 'you' || WHOK.includes(s[0]))) err(f, w, `bad speaker in say[${j}]`); else { text(f, `${w}.say[${j}]`, s[1], 240); if (/^["“]/.test(s[1])) err(f, `${w}.say[${j}]`, 'no quote marks around a said line: the name is shown'); } });
    }
    const n = (p.cap || '').length + (p.say || []).reduce((a, s) => a + ((s && s[1]) || '').length, 0);
    if (n > 560) err(f, w, `too much text for one panel (${n} characters, keep under 560)`);
  });
}
function choice(f, where, c) {
  if (!c || typeof c !== 'object') return err(f, where, 'a choice is an object');
  keysOnly(f, where, c, ['t', 'cost', 'need', 'odds', 'win', 'lose', 'fx', 'r', 'then', 'k']);
  text(f, where + '.t', c.t, 80);
  if (c.cost != null && !(Number.isInteger(c.cost) && c.cost > 0 && c.cost <= 30000)) err(f, where, 'cost is whole dollars');
  if (c.need) { keysOnly(f, where + '.need', c.need, ['cash', 'en', 'rep', 'piece', 'car', 'lvl']); if (c.need.lvl) Object.keys(c.need.lvl).forEach(s => SKILLS.includes(s) || err(f, where, `unknown skill "${s}"`)); }
  const branch = (b, w) => { if (!b) return; keysOnly(f, w, b, ['fx', 'r', 'then', 'k']); fx(f, w, b.fx); if (b.r != null) text(f, w + '.r', b.r, 400); if (b.then != null) panels(f, w + '.then', b.then, 1, 4); if (b.k != null) text(f, w + '.k', b.k, 40); };
  if (c.odds) {
    keysOnly(f, where + '.odds', c.odds, ['base', 'lvl', 'b', 'piece']);
    if (!(c.odds.base > 0 && c.odds.base < 1)) err(f, where, 'odds.base is between 0 and 1');
    if (!c.win || !c.lose) err(f, where, 'a choice with odds needs win and lose');
    if (c.fx || c.r || c.then) err(f, where, 'with odds, effects go in win and lose');
    branch(c.win, where + '.win'); branch(c.lose, where + '.lose');
  } else branch({fx: c.fx, r: c.r, then: c.then, k: c.k}, where);
}
const uniq = (f, where, id, pre) => {
  if (!ID.test(id || '')) return err(f, where, `bad id "${id}"`);
  if (pre && !id.startsWith(pre + '_')) err(f, where, `id "${id}" should start with "${pre}_"`);
  if (seenIds.has(id)) err(f, where, `id "${id}" is also used in ${seenIds.get(id)}`); else seenIds.set(id, basename(f));
};

const stats = [];
for (const f of list) {
  let d; try { d = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err(f, 'file', 'not valid JSON: ' + e.message); continue; }
  const k = basename(f, '.json');
  if (k === 'street') {
    keysOnly(f, 'top', d, ['street']);
    (d.street || []).forEach((e, i) => {
      const w = `street[${i}]`;
      keysOnly(f, w, e, ['id', 't', 'x', 'bg', 'face', 'who', 'scene', 'ch', 'when', 'at', 'gap']);
      uniq(f, w, e.id, 'st'); text(f, w + '.t', e.t, 40); when(f, w, e.when, true);
      if (e.at) [].concat(e.at).forEach(p => PLACES.includes(p) || err(f, w, `unknown place "${p}"`));
      if (e.scene) panels(f, w + '.scene', e.scene, 1, 4); else { text(f, w + '.x', e.x, 360); if (!SETS.includes(e.bg) && !PLACES.includes(e.bg)) err(f, w, 'bg must be a place or a set'); }
      if (e.who && !PEOPLE.includes(e.who)) err(f, w, `unknown person "${e.who}"`);
      if (e.face && !WHOK.includes(e.face)) err(f, w, `unknown face "${e.face}"`);
      if (!Array.isArray(e.ch) || e.ch.length < 2 || e.ch.length > 4) err(f, w, 'needs 2 to 4 choices');
      else { e.ch.forEach((c, j) => choice(f, `${w}.ch[${j}]`, c)); const l = e.ch[e.ch.length - 1]; if (l.cost || l.odds || (l.need && Object.keys(l.need).length)) err(f, w, 'the last choice must be the safe way out: no cost, no roll, no need'); }
    });
    stats.push([k, (d.street || []).length + ' street']);
    continue;
  }
  if (!PEOPLE.includes(k)) { err(f, 'file', `"${k}" is not a person in cast.json`); continue; }
  keysOnly(f, 'top', d, ['greet', 'chats', 'beats', 'dates', 'texts', 'epi']);
  const g = d.greet || {};
  let gn = 0;
  for (const st of ['0', '1', '2', '3']) for (const m of ['up', 'flat', 'down']) {
    const a = (g[st] || {})[m];
    if (!Array.isArray(a) || a.length < 1 || a.length > 5) err(f, `greet.${st}.${m}`, 'needs 1 to 5 lines');
    else {
      // a line tied to a place is {x, at}; every stage and mood needs at least one that can be said anywhere
      a.forEach((x, i) => { const w = `greet.${st}.${m}[${i}]`; gn++;
        if (x && typeof x === 'object') { keysOnly(f, w, x, ['x', 'at']); text(f, w, x.x, 240); const at = [].concat(x.at || []); if (!at.length) err(f, w, 'a greeting written as {x, at} needs at'); at.forEach(p => PLACES.includes(p) || err(f, w, `unknown place "${p}"`)); }
        else text(f, w, x, 240); });
      if (!a.some(x => typeof x === 'string')) err(f, `greet.${st}.${m}`, 'needs at least one line that is not tied to a place');
    }
  }
  (d.chats || []).forEach((c, i) => {
    const w = `chats[${i}]`;
    keysOnly(f, w, c, ['id', 'st', 'stx', 'when', 'ask', 'line', 'opts', 'mood']);
    uniq(f, w, c.id, k); when(f, w, c.when);
    if (c.st != null && !(Number.isInteger(c.st) && c.st >= -1 && c.st <= 3)) err(f, w, 'st is -1 to 3');
    if (c.mood && !MOODS.includes(c.mood)) err(f, w, 'bad mood');
    text(f, w + '.ask', c.ask, 60); text(f, w + '.line', c.line, 420);
    if (!Array.isArray(c.opts) || c.opts.length < 2 || c.opts.length > 3) err(f, w, 'needs 2 or 3 opts');
    else c.opts.forEach((o, j) => { choice(f, `${w}.opts[${j}]`, o); if (!o.r && !(o.then && o.then.length) && !o.odds) err(f, `${w}.opts[${j}]`, 'needs r: how they react'); });
  });
  (d.beats || []).forEach((b, i) => {
    const w = `beats[${i}] ${b.id || ''}`;
    keysOnly(f, w, b, ['id', 'at', 'h', 'label', 'sub', 'when', 'scene', 'ch', 'hrs', 'any', 'ev', 'title', 'hot', 'cost', 'need']);
    uniq(f, w, b.id, k); when(f, w, b.when);
    if (b.ev) { if (b.at || b.label) err(f, w, 'an ev beat comes to you: no at or label'); }
    else {
      if (!b.at) err(f, w, 'needs at (a place), or ev:1');
      else [].concat(b.at).forEach(p => PLACES.includes(p) || err(f, w, `unknown place "${p}"`));
      text(f, w + '.label', b.label, 42); if (b.sub != null) text(f, w + '.sub', b.sub, 34);
      if (b.h && !(Array.isArray(b.h) && b.h.length === 2)) err(f, w, 'h is [from, until]');
    }
    if (b.hrs != null && !(b.hrs >= 0 && b.hrs <= 8)) err(f, w, 'hrs 0 to 8');
    if (b.title != null) text(f, w + '.title', b.title, 40);
    if (!b.when || (b.when.st == null && !b.when.met && !b.when.flag && !b.when.seen)) err(f, w, 'a beat needs a when with at least st, met, flag or seen');
    panels(f, w + '.scene', b.scene, 1, 6);
    if (!Array.isArray(b.ch) || b.ch.length < 1 || b.ch.length > 4) err(f, w, 'needs 1 to 4 choices');
    else { b.ch.forEach((c, j) => choice(f, `${w}.ch[${j}]`, c)); const l = b.ch[b.ch.length - 1]; if (b.ch.length > 1 && (l.cost || l.odds || (l.need && Object.keys(l.need).length))) err(f, w, 'the last choice must be the safe way out: no cost, no roll, no need'); }
  });
  (d.dates || []).forEach((x, i) => {
    const w = `dates[${i}] ${x.id || ''}`;
    keysOnly(f, w, x, ['id', 'plan', 'scene', 'fx', 'when']);
    uniq(f, w, x.id, k); when(f, w, x.when); fx(f, w, x.fx);
    if (!PLANS.includes(x.plan)) err(f, w, `plan is one of ${PLANS.join(', ')}`);
    panels(f, w + '.scene', x.scene, 1, 5);
    if ((x.plan === 'stay' || x.plan === 'first') && Array.isArray(x.scene) && x.scene[x.scene.length - 1].bg !== 'black') err(f, w, 'a night that goes on ends on a black panel: the scene cuts away');
  });
  if ((d.dates || []).length && !CAST[k].rom) err(f, 'dates', `${k} is not someone you can date (rom in cast.json)`);
  (d.texts || []).forEach((t, i) => {
    const w = `texts[${i}] ${t.id || ''}`;
    keysOnly(f, w, t, ['id', 'when', 'text', 'opts', 'need', 'what', 'due', 'rep', 'title', 'win']);
    uniq(f, w, t.id, k); when(f, w, t.when, true); text(f, w + '.text', t.text, 260);
    if (/^["“]/.test(t.text)) err(f, w, 'no quote marks around a text: they are added');
    if (t.opts) { if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 4) err(f, w, '2 to 4 opts'); else t.opts.forEach((o, j) => choice(f, `${w}.opts[${j}]`, o)); }
    else { if (!NEEDS.includes(t.need)) err(f, w, 'a text without opts needs a need (a promise to keep)'); text(f, w + '.what', t.what, 60); if (t.win) { keysOnly(f, w + '.win', t.win, ['fx', 'r']); fx(f, w + '.win', t.win.fx); } }
  });
  (d.epi || []).forEach((e, i) => { keysOnly(f, `epi[${i}]`, e, ['when', 'x']); when(f, `epi[${i}]`, e.when); text(f, `epi[${i}].x`, e.x, 200); });
  stats.push([k, `${gn} greetings, ${(d.chats || []).length} chats, ${(d.beats || []).length} beats, ${(d.dates || []).length} dates, ${(d.texts || []).length} texts, ${(d.epi || []).length} epilogue`]);
}
// flags read somewhere must be set somewhere
{
  const set = new Set(), read = [];
  const walk = (o, path) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) {
    if (k === 'fx' && v && v.flag) [].concat(v.flag).forEach(x => set.add(x));
    if (k === 'when' && v) for (const kk of ['flag', 'noflag']) if (v[kk]) [].concat(v[kk]).forEach(x => read.push([x, path]));
    if (k === 'when' && v && v.since) Object.keys(v.since).forEach(x => read.push([x, path]));
    walk(v, path); } };
  for (const f of list) { try { walk(JSON.parse(readFileSync(f, 'utf8')), basename(f)); } catch (e) {} }
  if (!files.length) for (const [x, p] of read) if (!set.has(x) && !CODEFLAGS.includes(x)) { bad++; console.log(`${p}: flag "${x}" is read but never set by any file`); }
}
if (STATS) for (const [k, s] of stats) console.log(k.padEnd(8), s);
console.log(bad ? `${bad} problem${bad > 1 ? 's' : ''}` : `lines ok (${list.length} file${list.length > 1 ? 's' : ''})`);
process.exit(bad ? 1 : 0);
