// Checks the tour's photographs on the server side (netlify/lib/tourart.mts on the machinery in art.mts) without Netlify or
// the network: the catalog the compiler writes for the count fixtures and the good fixture, the prompts made from it, pins,
// lazy pictures, the fill's tiers, the daily cap, the reference renders, and the machinery as today (made once, one maker,
// strikes). Nothing here calls an image model: a stand-in answers. Today's game is tests/art-old.mjs (test:art:old).
//   npm run test:art
import {mkdtempSync, cpSync, readFileSync, writeFileSync, readdirSync, existsSync, rmSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {compile} from '../tools/packs.mjs';
import {tourArt, loadDir, tour, noteWant, REALPEOPLE, STORE, VER} from '../netlify/lib/tourart.mts';
import {imageGenerator, GenError} from '../netlify/lib/art.mts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const fail = [];
const check = (ok, what) => { if (!ok) fail.push(what); console.log((ok ? '  ok   ' : '  FAIL ') + what); };
const TMP = mkdtempSync(join(tmpdir(), 'tour-art-'));
process.on('exit', () => rmSync(TMP, {recursive: true, force: true}));

// A stand-in for a Netlify Blobs store, with the two conditional writes the lock depends on (as in art-old.mjs).
class Store {
  m = new Map(); n = 0;
  put(k, data, o = {}) {
    const cur = this.m.get(k);
    if (o.onlyIfNew && cur) return {modified: false};
    if (o.onlyIfMatch !== undefined && (!cur || cur.etag !== o.onlyIfMatch)) return {modified: false};
    const etag = 'e' + ++this.n;
    this.m.set(k, {data, metadata: o.metadata || {}, etag});
    return {modified: true, etag};
  }
  async set(k, d, o) { if (!(typeof d === 'string' || d instanceof ArrayBuffer || d instanceof Blob)) throw new Error('Blobs takes a string, an ArrayBuffer or a Blob'); return this.put(k, d instanceof ArrayBuffer ? new Uint8Array(d) : d, o); }
  async setJSON(k, d, o) { return this.put(k, JSON.stringify(d), o); }
  async get(k, o = {}) { const c = this.m.get(k); return !c ? null : o.type === 'json' ? JSON.parse(c.data) : c.data; }
  async getMetadata(k) { const c = this.m.get(k); return c ? {etag: c.etag, metadata: c.metadata} : null; }
  async getWithMetadata(k, o = {}) {
    const c = this.m.get(k); if (!c) return null;
    const data = o.type === 'json' ? JSON.parse(c.data) : o.type === 'arrayBuffer' ? c.data.buffer.slice(c.data.byteOffset, c.data.byteOffset + c.data.byteLength) : o.type === 'stream' ? new Blob([c.data]).stream() : c.data;
    return {data, etag: c.etag, metadata: c.metadata};
  }
  async delete(k) { this.m.delete(k); }
  async list({prefix = ''} = {}) { return {blobs: [...this.m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key, etag: this.m.get(key).etag})), directories: []}; }
}
const bytes = s => new TextEncoder().encode(s.padEnd(3000, '.'));
const model = (how = {}) => {
  const g = async (spec, base, refs) => {
    g.calls.push({spec, base, refs});
    if (how.slow) await new Promise(r => setTimeout(r, how.slow));
    if (how.err) throw how.err;
    return {type: 'image/png', data: bytes('PIC ' + spec.p.slice(0, 40)), model: 'fake'};
  };
  g.calls = [];
  return g;
};
// Puts a picture in the store as if it had been made, and pins it.
const put = async (st, t, k) => st.set('img/' + k + '.' + t.tagOf(k), bytes('X ' + k).buffer, {metadata: {type: 'image/png'}});
const pin = async (st, t, k, tag = t.tagOf(k)) => st.setJSON('pin/' + k, tag);

// Compiles a packs folder into a scratch catalog, the way the build does into netlify/lib.
const build = (dir, name) => { const lib = join(TMP, name, 'lib'), out = join(TMP, name, 'out'); compile({dir, lib, out, skeleton: true, checkOpts: dir === COUNT ? {} : {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]}}); return {lib, out, cat: join(lib, 'catalog')}; };
const readJSON = p => JSON.parse(readFileSync(p, 'utf8'));
const walk = (o, f) => { if (Array.isArray(o)) o.forEach(x => walk(x, f)); else if (o && typeof o === 'object') { f(o); for (const v of Object.values(o)) walk(v, f); } };
const picsOf = p => typeof p === 'string' ? [p] : p && typeof p === 'object' ? Object.values(p) : [];

console.log('The catalog (count fixtures)');
const COUNT = join(ROOT, 'tests/packs-count');
const cb = build(COUNT, 'count');
// The reference renders are read where the build copies them, netlify/lib/refs.
const T = tourArt(loadDir(cb.cat, {refsRoot: join(ROOT, 'netlify/lib')}));
const idx = readJSON(join(cb.cat, 'index.json'));
const K = Object.keys(T.CATALOG), spec = k => T.specs[k], P = k => T.CATALOG[k].p, kind = k => T.META[k].t;
check(T.store === STORE && STORE === 'tour-art' && VER === 't1' && T.cfg.ver === 't1' && T.cfg.dailyDefault === 0, 'the tour uses the store tour-art, version t1 and no daily cap by default');
check(!Object.keys(T.skipped).length, 'nothing in the count fixtures is left out for a missing anchor');
const per = {};
for (const k of K) { const e = per[T.META[k].c] ||= {n: 0, lazy: 0}; T.META[k].lazy ? e.lazy++ : e.n++; }
check(idx.packs.every(p => per[p.c] && per[p.c].n === p.count && per[p.c].lazy === p.lazy) && Object.keys(per).length === idx.packs.length,
  'per-pack counts match the compiler: ' + idx.packs.map(p => `${p.c} ${per[p.c]?.n}+${per[p.c]?.lazy}`).join(', '));
const places = K.filter(k => kind(k) === 'place');
check(places.length > 50 && places.every(k => idx.worlds[spec(k).world] && P(k).includes(idx.worlds[spec(k).world])), `every place prompt carries its pack's world line (${places.length} places)`);
check(K.filter(k => kind(k) === 'anchor').every(k => !P(k).includes(idx.worlds?.[k.split('-')[0]] || '@@')), 'an anchor carries no world line, so a person is the same picture in every town');

// what must never be in a prompt: each pack's deny list, PROMPTBAN, the real riders
const tourJSON = readJSON(join(COUNT, 'tour.json'));
const deny = readdirSync(COUNT).filter(c => existsSync(join(COUNT, c, 'city.json'))).flatMap(c => readJSON(join(COUNT, c, 'city.json')).deny || []);
const ban = [...(tourJSON.ban?.prompt || []), 'sexy', 'sultry', 'seductive', 'lingerie', 'nude', 'gore', 'corpse', 'in the style of'];
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (ws, f) => new RegExp(`(?<![A-Za-z0-9])(${ws.map(esc).join('|')})(?![A-Za-z0-9])`, f);
const denyRe = wordRe(deny, 'i'), banRe = wordRe(ban, 'i');
const hits = K.filter(k => denyRe.test(P(k)) || banRe.test(P(k)));
check(deny.length > 3 && !hits.length, `no prompt has a deny word (${deny.length}) or a PROMPTBAN word (${ban.length})` + (hits.length ? ': ' + hits.slice(0, 3).map(k => k + ' ' + (P(k).match(denyRe) || P(k).match(banRe))[0]).join(', ') : ''));
const core = readFileSync(join(ROOT, 'src/game/core.js'), 'utf8');
const roster = [...core.slice(core.indexOf('const RACERS'), core.indexOf('//<R1 riders>')).matchAll(/name:'([^']+)'(?:,full:'([^']+)')?/g)].flatMap(m => [m[1], ...(m[2] || '').split(' ')]).filter(Boolean);
check(roster.length >= 10 && roster.every(w => REALPEOPLE.includes(w)), 'REALPEOPLE holds every name and surname in RACERS');
check(!K.some(k => wordRe(REALPEOPLE, '').test(P(k))), 'no prompt names a real rider');

// the load refuses a banned word and a real rider
const tamper = (f, name) => { const src = loadDir(cb.cat, {refsRoot: join(ROOT, 'netlify/lib')}); const pk = src.files.doh; const k = Object.keys(pk).find(k => pk[k].t === 'panel'); pk[k] = {...pk[k], shot: f(pk[k].shot)}; try { tourArt(src); return null; } catch (e) { return e.message; } };
const e1 = tamper(s => s + ' A sultry look.'), e2 = tamper(s => s + ' Garrett waves.'), e3 = tamper(s => s + ' A wet-look sheen.');
check(/PROMPTBAN/.test(e1 || '') && /REALPEOPLE/.test(e2 || '') && /PROMPTBAN/.test(e3 || ''), 'loading a catalog with a PROMPTBAN word or a real rider in a shot throws');
// wear.byLeg: a kit's dress and a panel's dress (by person) replace the anchor's wear in the prompt, and nothing else's.
{
  const src = loadDir(cb.cat, {refsRoot: join(ROOT, 'netlify/lib')});
  let kk = null, pk = null;
  for (const [c, specs] of Object.entries(src.files)) for (const [k, s] of Object.entries(specs)) {
    if (!kk && s.t === 'kit' && !s.edit && s.wear === 'usual' && s.refs?.length) kk = [c, k];
    if (!pk && s.t === 'panel' && s.refs?.length) pk = [c, k];
  }
  src.files[kk[0]][kk[1]] = {...src.files[kk[0]][kk[1]], dress: 'a yellow test raincoat'};
  const who = src.files[pk[0]][pk[1]].refs[0][0];
  src.files[pk[0]][pk[1]] = {...src.files[pk[0]][pk[1]], dress: {[who]: 'a green test raincoat'}};
  const TD = tourArt(src);
  const diff = Object.keys(T.CATALOG).filter(k => TD.CATALOG[k]?.p !== T.CATALOG[k].p);
  check(/wearing a yellow test raincoat/.test(TD.CATALOG[kk[1]].p) && /wearing a green test raincoat/.test(TD.CATALOG[pk[1]].p) && diff.sort().join() === [kk[1], pk[1]].sort().join(),
    'a kit\'s and a panel\'s dress (wear.byLeg) dress them in the prompt, and change no other prompt');
}

const guard = idx.look.guard;
const anchors = K.filter(k => kind(k) === 'anchor');
const rom = new Set(K.filter(k => ['kiss', 'vc'].includes(kind(k))).flatMap(k => T.CATALOG[k].refs));
const ageOf = k => +(/an invented adult, (\d+) years old/.exec(P(k)) || [])[1];
check(anchors.length > 50 && anchors.every(k => /invented adult/.test(P(k)) && ageOf(k) >= 18 && ageOf(k) === spec(k).age), `every anchor says "invented adult" and states the age (${anchors.length} anchors)`);
check(rom.size > 20 && [...rom].every(k => ageOf(k) >= 25), `everyone romanceable (${rom.size} anchors with a kiss or a video call) is stated 25 or older`);
const portraits = K.filter(k => ['anchor', 'mood'].includes(kind(k))), panels = K.filter(k => ['panel', 'kit', 'vc', 'kiss', 'morning', 'rail', 'gear', 'rm', 'insert'].includes(kind(k)));
check(!!guard && [...portraits, ...panels].every(k => P(k).includes(guard)), `the guard clause is in every portrait and panel prompt (${portraits.length + panels.length})`);

// shot, never caption or speech
let seen = 0, bad = [];
for (const f of readdirSync(cb.out).filter(f => f !== 'tour.json')) walk(readJSON(join(cb.out, f)), o => {
  if (!o.pic || !o.shot) return;
  const words = [o.cap, o.say, ...(Array.isArray(o.v) ? o.v.flatMap(v => [v.cap, v.say]) : [])].flat().filter(s => typeof s === 'string' && s.length > 12);
  for (const k of picsOf(o.pic)) {
    if (!T.CATALOG[k] || kind(k) !== 'panel') continue;
    seen++;
    if (!P(k).includes(o.shot.trim().replace(/[.!?]?$/, '')) || words.some(w => P(k).includes(w))) bad.push(k);
  }
});
check(seen > 500 && !bad.length, `a panel's prompt carries its shot and never its caption, speech or variants (${seen} panels)` + (bad.length ? ': ' + bad.slice(0, 3) : ''));

// y chains never start from x pictures
const xs = K.filter(k => /^[a-z]{2,3}-x-/.test(k)), ys = K.filter(k => /^[a-z]{2,3}-y-/.test(k));
const isPlace = k => ['place', 'set'].includes(kind(k));
check(ys.length > 100 && ys.every(k => T.META[k].lazy && (isPlace(T.CATALOG[k].from) || /-y-/.test(T.CATALOG[k].from))) && xs.every(k => !T.META[k].lazy && (isPlace(T.CATALOG[k].from) || /-x-/.test(T.CATALOG[k].from))),
  `a y panel is made from its place or its own y establishing shot, never an x picture (${ys.length} y, ${xs.length} x)`);
check(ys.some(k => /-y-/.test(T.CATALOG[k].from)) && xs.some(k => /-x-/.test(T.CATALOG[k].from)) && K.filter(k => /-[xy]-/.test(T.CATALOG[k].from || '')).every(k => /Another shot from the same scene/.test(P(k))), 'a later panel is another shot of its scene');

// references
const withRefs = K.filter(k => T.CATALOG[k].refs);
check(withRefs.every(k => T.CATALOG[k].refs.length <= 3 && T.CATALOG[k].refs.every(r => /-flat$/.test(r) && kind(r) === 'anchor')), `references are at most 3, and always -flat anchors (${withRefs.length} pictures with references)`);
check(withRefs.every(k => { const first = T.CATALOG[k].from ? 2 : 1; return T.CATALOG[k].refs.every((r, i) => P(k).includes(`${spec(r).n}, is the one in picture ${first + i}`)); }), 'every reference is named, as the one in picture n (the base is picture 1)');
check(K.filter(k => T.CATALOG[k].from && T.CATALOG[k].refs).every(k => T.CATALOG[k].refs.length + 1 <= 4), 'at most 3 named references plus the base');

// shapes
const square = new Set(['anchor', 'mood']);
check(K.every(k => T.CATALOG[k].ar === (square.has(kind(k)) ? '1:1' : '3:4')) && ['place', 'set', 'kit', 'panel', 'insert', 'rm'].every(t => K.some(k => kind(k) === t)), '3:4 for places, sets, kits, panels, inserts and race moments; 1:1 for anchors and moods');
{
  const calls = [], jpeg = Buffer.from(bytes('IMAGE')); jpeg.set([0xff, 0xd8, 0xff]);
  const gen = imageGenerator(n => ({NETLIFY_AI_GATEWAY_URL: 'https://gw.example', NETLIFY_AI_GATEWAY_KEY: 'k'})[n], async p => { calls.push(p); return {candidates: [{content: {parts: [{inlineData: {data: jpeg.toString('base64')}}]}}]}; });
  await gen(T.CATALOG[xs[0]]); await gen(T.CATALOG[anchors[0]]);
  check(calls[0].config.imageConfig.aspectRatio === '3:4' && calls[1].config.imageConfig.aspectRatio === '1:1' && calls[0].contents[0].parts[0].text === P(xs[0]), 'the image call asks for 3:4 or 1:1 with the composed prompt');
}

// kits
const kits = K.filter(k => kind(k) === 'kit'), flatKits = kits.filter(k => !spec(k).edit), upKits = kits.filter(k => spec(k).edit === 'up');
check(flatKits.length > 100 && flatKits.every(f => upKits.filter(u => T.CATALOG[u].from === f).length === 1) && upKits.every(u => flatKits.includes(T.CATALOG[u].from)) && kits.length === flatKits.length + upKits.length,
  `every kit is a flat kit plus one up edit of it (${flatKits.length} flat)`);
check(kits.every(k => ['day', 'night'].includes(spec(k).light) && P(k).length) && flatKits.every(k => P(k).includes(spec(k).light === 'night' ? 'at night' : 'by day')), 'every kit is in one light, day or night');
const byPerson = {};
// a town heart's follow block (epi.json) has its own schedule; the rest are from people.json
for (const k of flatKits.filter(k => !T.META[k].lazy && T.META[k].c !== 'epi')) { const [id] = spec(k).who; (byPerson[id] ||= []).push(T.CATALOG[k].from); }
const people = {};
for (const c of readdirSync(COUNT)) if (existsSync(join(COUNT, c, 'people.json'))) for (const [id, p] of Object.entries(readJSON(join(COUNT, c, 'people.json')))) people[id] = {c, p};
check(Object.entries(byPerson).every(([id, froms]) => new Set(froms).size === froms.length) && Object.entries(byPerson).filter(([id]) => people[id]?.c !== 'tr').every(([id, froms]) => froms.length <= (people[id].p.sched || []).length),
  'one kit per schedule row: never two at one place for a person, never more than their rows');
const venues = new Set(K.filter(k => kind(k) === 'rm').map(k => T.CATALOG[k].from.replace(/-(day|night)$/, '')));
const travellers = Object.keys(people).filter(id => people[id].c === 'tr' || people[id].p.trav === true);
const travKits = flatKits.filter(k => travellers.includes(spec(k).who[0]) || T.META[k].c === 'epi');
check(travKits.length > 10 && travKits.every(k => { const f = T.CATALOG[k].from; return kind(f) === 'set' || venues.has(f.replace(/-(day|night)$/, '')); }), `travellers and followers have kits only at the travel sets and the pits (${travKits.length} flat kits)`);

console.log('Pins');
{
  const st = new Store(), g = model(), now = Date.UTC(2026, 11, 2);
  const x = xs.find(k => T.CATALOG[k].refs?.length === 2 && isPlace(T.CATALOG[k].from)), place = T.CATALOG[x].from, [a1, a2] = T.CATALOG[x].refs;
  await put(st, T, place);
  let r = await T.makeAll(x, {store: st, gen: g, on: true, now});
  check(!r.body.ok && r.body.pin === true && r.body.wait === 3600 && g.calls.length === 1 && st.m.has('img/' + a1 + '.' + T.tagOf(a1)), 'an anchor is made without a pin, and what uses it is refused until it is pinned');
  await pin(st, T, a1); await put(st, T, a2); await pin(st, T, a2, '0000000000');
  r = await T.make(x, {store: st, gen: g, on: true, now});
  check(r.body.pin && g.calls.length === 1, 'a pin of an older tag is no pin');
  await pin(st, T, a2);
  r = await T.make(x, {store: st, gen: g, on: true, now});
  check(r.body.ok && r.body.made && g.calls.length === 2 && g.calls[1].base && g.calls[1].refs.length === 2, 'pinned, the panel is made from its place and both anchors');
  const mood = K.find(k => kind(k) === 'mood' && T.CATALOG[k].from === a1), mood2 = K.find(k => kind(k) === 'mood' && !st.m.has('pin/' + T.CATALOG[k].from));
  r = await T.make(mood2, {store: st, gen: g, on: true, now});
  const r2 = await T.make(mood, {store: st, gen: g, on: true, now});
  check(r.body.again && (await T.make(mood2, {store: st, gen: g, on: true, now})).body.pin && r2.body.made, 'a mood edit waits for its anchor\'s pin too');
  check(await T.pinned(st, a1) && !(await T.pinned(st, mood2)) && T.cfg.needsPin(mood) && !T.cfg.needsPin(place), 'pinned() reads pin/<key> against the current tag');
}

console.log('Reference renders');
{
  const st = new Store(), g = model();
  const withImgs = anchors.filter(k => T.CATALOG[k].imgs);
  check(withImgs.sort().join() === 'mia-vale-w-flat,tr-nour-w-flat,tr-rory-m-flat', 'the castings given renders are made from them (Vale and Nour as women, Rory as a man, by casting): ' + withImgs.join(', '));
  check(T.CATALOG['tr-rory-m-flat'].imgs.join() === 'refs/rory-face.jpg,refs/rory-34.jpg' && !T.CATALOG['tr-rory-w-flat'].imgs, 'refs keyed {m} go to the man casting only');
  await T.make('mia-vale-w-flat', {store: st, gen: g, on: true});
  await T.make('tr-nour-w-flat', {store: st, gen: g, on: true});
  await T.make('mia-vale-m-flat', {store: st, gen: g, on: true});
  const file = f => readFileSync(join(ROOT, 'netlify/lib/refs', f));
  const [vale, nour, valeM] = g.calls;
  check(vale.refs.length === 2 && ['vale-face.jpg', 'vale-34.jpg'].every((f, i) => Buffer.from(vale.refs[i].data).equals(file(f)) && vale.refs[i].type === 'image/jpeg') && !vale.base,
    'Vale\'s woman anchor is sent her face and three-quarter renders, not the full body');
  check(nour.refs.length === 2 && ['nour-face.jpg', 'nour-34.jpg'].every((f, i) => Buffer.from(nour.refs[i].data).equals(file(f))), 'Nour\'s woman anchor is sent her face and three-quarter renders, not the full body');
  check(!valeM.refs && !valeM.base && /renders of this same invented person/.test(vale.spec.p) && !/render/.test(valeM.spec.p), 'the man casting is made from words alone');
  // the renders are in the tag: a changed render makes a new picture
  const alt = join(TMP, 'refs2'); cpSync(join(ROOT, 'netlify/lib/refs'), join(alt, 'refs'), {recursive: true});
  writeFileSync(join(alt, 'refs/vale-34.jpg'), Buffer.concat([file('vale-34.jpg'), Buffer.from('x')]));
  const T2 = tourArt(loadDir(cb.cat, {refsRoot: alt}));
  check(T2.tagOf('mia-vale-w-flat') !== T.tagOf('mia-vale-w-flat') && T2.tagOf('mia-vale-m-flat') === T.tagOf('mia-vale-m-flat'), 'a changed render changes that anchor\'s tag and nothing else\'s');
  let threw = ''; try { tourArt(loadDir(cb.cat, {refsRoot: join(TMP, 'nowhere')})); } catch (e) { threw = e.message; }
  check(/reference render/.test(threw), 'a missing render fails the load');
}

console.log('The fill');
{
  const st = new Store(), now = Date.UTC(2026, 11, 2, 12);
  await st.setJSON('want/gyr', {t: now - 36e5}); await st.setJSON('want/pat', {t: now - 2 * 36e5}); await st.setJSON('want/olb', {t: now - 30 * 36e5});
  const status = await T.manifest(st, true, now);
  const order = await T.fillOrder(status, st, now);
  check(order.length === K.filter(k => !T.META[k].lazy).length && !order.some(k => T.META[k].lazy), 'the fill order holds every picture still to make except the lazy ones');
  const early = ['tr', 'mia', 'doh'], root = T.root;
  const tier = k => { const m = T.META[k]; if (m.t === 'anchor' && early.includes(m.c)) return 0; if (m.t === 'gear' || m.t === 'ski') return 1;
    if (['place', 'set'].includes(m.t) && early.includes(m.c)) return 2 + early.indexOf(m.c); if (root.has(m.c)) return 5;
    if (['kit', 'panel'].includes(m.t) && ['gyr', 'pat'].includes(m.c)) return m.c === 'gyr' ? 6 : 7; if (m.t === 'anchor') return 8; return 9; };
  // A picture is pulled forward to just before the first one made from it, so it counts in that one's tier.
  const eff = {}; for (const k of order) eff[k] = tier(k);
  for (const k of [...order].reverse()) for (const d of [T.CATALOG[k].from, ...(T.CATALOG[k].refs || [])]) if (d in eff) eff[d] = Math.min(eff[d], eff[k]);
  const ts = order.map(k => eff[k]);
  check(order.every(k => [T.CATALOG[k].from, ...(T.CATALOG[k].refs || [])].every(d => !(d in eff) || order.indexOf(d) < order.indexOf(k))), 'whatever a picture is made from comes before it in the order');
  check(ts.every((t, i) => !i || ts[i - 1] <= t) && [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].every(t => ts.includes(t)),
    'tiers in order: anchors of tr, mia and doh; gear and skis; tr sets, Miami\'s places, Doha\'s; the rest through Doha; wanted towns most recent first; later anchors; the rest');
  check([...root].join() === 'tr,mia,doh', 'the root switch waits for tr, Miami and Doha');
  const t9 = order.filter(k => eff[k] === 9), pos = c => T.order.indexOf(c);
  check(t9.every((k, i) => !i || pos(T.META[t9[i - 1]].c) <= pos(T.META[k].c)) && !order.some(k => T.META[k].c === 'olb' && ['kit', 'panel'].includes(T.META[k].t) && eff[k] > 5 && eff[k] < 8), 'the rest go in calendar order, and a want older than a day counts for nothing');
  const RANK = {place: 0, set: 0, rm: 1, anchor: 2, mood: 3, vc: 3, kit: 4, panel: 5};
  const pat = order.filter(k => T.META[k].c === 'pat' && eff[k] === 9 && !T.CATALOG[k].from?.includes('-g-') && T.CATALOG[k].from?.slice(0, 3) !== 'tr-').map(k => RANK[T.META[k].t] ?? 2);
  check(pat.every((r, i) => !i || pat[i - 1] <= r), 'within a pack: places, race moments, then moods, kits and panels');
  check(order.filter(k => /-x-/.test(k) && /-x-/.test(T.CATALOG[k].from)).every(k => order.indexOf(T.CATALOG[k].from) < order.indexOf(k)), 'an establishing shot comes before the panels made from it');
  const first = await T.nextPhoto(st, now, 0);
  check(T.META[first].t === 'anchor' && early.includes(T.META[first].c), 'on an empty store the fill starts with a tier-0 anchor: ' + first);
  // with every non-lazy picture made, the fill has nothing left, though the lazy ones are still to make
  for (const k of K) if (!T.META[k].lazy) await put(st, T, k);
  for (const k of K) if (T.cfg.needsPin(k)) await pin(st, T, k);
  const st2 = await T.manifest(st, true, now);
  check(st2.rest.length === K.filter(k => T.META[k].lazy).length && st2.rest.length > 100 && (await T.nextPhoto(st, now, 0)) === undefined, `lazy pictures are never chosen by the fill (${st2.rest.length} lazy left)`);
}
{
  // a picture waiting for a pin is skipped, not chosen
  const st = new Store(), now = Date.UTC(2026, 11, 2, 12);
  for (const k of K) if (['anchor', 'gear', 'ski', 'place', 'set'].includes(kind(k)) || kind(k) === 'mood') await put(st, T, k);
  const k1 = await T.nextPhoto(st, now, 0);
  check(k1 && !T.CATALOG[k1].refs && !(T.CATALOG[k1].from && ['mood', 'anchor'].includes(kind(T.CATALOG[k1].from))), 'with nothing pinned, the fill skips everything made with a person and goes on: ' + k1 + ' (' + kind(k1) + ')');
  await st.setJSON('note', {t: now, key: 'x', why: 'busy', retryAt: now + 60_000});
  check(await T.nextPhoto(st, now, 0) === undefined, 'a busy gateway pauses the fill');
}

console.log('One town at a time');
{
  const st = new Store(), now = Date.UTC(2026, 11, 2, 12);
  await put(st, T, 'tr-gate-day'); await put(st, T, K.find(k => T.META[k].c === 'pat' && kind(k) === 'place'));
  const m = await T.manifest(st, true, now, 0, 'doh');
  const scoped = K.filter(k => ['doh', 'tr', 'mia', 'epi'].includes(T.META[k].c));
  check(m.total === scoped.length && m.rest.every(k => scoped.includes(k)) && Object.keys(m.ready).join() === 'tr-gate-day' && m.rest.length === scoped.length - 1, `manifest(c) answers for <c>, tr, mia and epi only (${m.total} of ${K.length})`);
  const full = await T.manifest(st, true, now);
  check(full.total === K.length && Object.keys(full.ready).length === 2, 'without c it answers for the whole catalog');
  await noteWant(st, 'doh', now); await noteWant(st, '../x', now);
  check((await st.get('want/doh', {type: 'json'})).t === now && !st.m.has('want/../x'), 'noteWant writes want/<c> for a pack code only');
}

console.log('The daily cap');
{
  const caps = ['HS_ART_DAILY', undefined, '40', '0', 'lots'].slice(1).map(v => T.dailyCap(n => n === 'HS_ART_DAILY' ? v : undefined));
  check(caps.join() === '0,40,0,0', 'the tour\'s dailyCap is 0 (no limit) when unset, and HS_ART_DAILY still sets it: ' + caps.join(', '));
}

console.log('The machinery, as today');
{
  const place = places[0], night = K.find(k => kind(k) === 'place' && T.CATALOG[k].from === place);
  let st = new Store(), g = model({slow: 20});
  const both = await Promise.all([T.make(place, {store: st, gen: g, on: true}), T.make(place, {store: st, gen: g, on: true})]);
  check(g.calls.length === 1 && both.filter(x => x.body.ok).length === 1 && both.filter(x => x.body.wait).length === 1, 'two asks at once: one makes it, the other is told to wait');
  const again = await T.make(place, {store: st, gen: g, on: false});
  check(again.body.ok && !again.body.made && g.calls.length === 1 && ![...st.m.keys()].some(k => k.startsWith('lock/')), 'made once and kept; asked again it is there, even switched off');
  const r = await T.makeAll(night, {store: st, gen: g, on: true});
  check(r.body.made && g.calls[1].base && /^Edit this photograph/.test(g.calls[1].spec.p) && g.calls[1].spec.p.includes(guard), 'a night picture is an edit of the day one, with the guard clause');
  st = new Store(); g = model({err: new GenError('no picture came back')});
  const tries = []; for (let i = 0; i < 4; i++) { const x = await T.make(place, {store: st, gen: g, on: true, now: 1e12 + i}); tries.push(x.status + (x.body.error || 'wait')); }
  check(tries.join() === '200wait,200wait,410gone,410gone' && g.calls.length === 3, 'three paid failures and it is left alone: ' + tries.join(', '));
  for (const bad of ['nope', 'constructor', '__proto__', '']) if ((await T.make(bad, {store: st, gen: g, on: true})).status !== 400) fail.push('made ' + bad);
  check(g.calls.length === 3, 'a picture not in the catalog is refused');
  const img = await T.fetchImg(new Store(), T.tagOf(place), place);
  // Two keys share a tag only when they would be made identically (the compiler's inherited-casting duplicates, which are lazy).
  const byTag = {}; for (const k of K) (byTag[T.tagOf(k)] ||= []).push(k);
  const same = Object.values(byTag).filter(a => a.length > 1);
  check(img === null && K.every(k => /^[a-f0-9]{10}$/.test(T.tagOf(k))) && same.every(a => a.every(k => T.META[k].lazy && JSON.stringify({...T.CATALOG[k], c: 0}) === JSON.stringify({...T.CATALOG[a[0]], c: 0}))),
    `every picture has a tag that follows how it is made, and nothing is served before it is made (${same.length} pairs of identical lazy panels)`);
}

console.log('Words never change a picture (good fixture)');
{
  const GOOD = join(ROOT, 'tests/packs-fixture/good');
  const copy = name => { const d = join(TMP, name); cpSync(GOOD, join(d, 'packs'), {recursive: true}); cpSync(join(ROOT, 'tests/packs-fixture/refs'), join(d, 'refs'), {recursive: true}); return d; };
  // the first photographed panel with a shot and a caption, in a lines file of the copy
  const findPanel = d => { for (const c of readdirSync(join(d, 'packs'))) { const ld = join(d, 'packs', c, 'lines'); if (!existsSync(ld)) continue;
    for (const f of readdirSync(ld)) { const j = readJSON(join(ld, f)); let hit = null; walk(j, o => { if (!hit && o.shot && o.cap && (o.bg || o.who)) hit = o; }); if (hit) return {file: join(ld, f), j, o: hit}; } } };
  const keyOf = (d, shot) => { const b = build(join(d, 'packs'), 'k' + Math.random().toString(36).slice(2)); let k = null; for (const f of readdirSync(b.out)) walk(readJSON(join(b.out, f)), o => { if (!k && o.shot === shot && o.pic) k = JSON.stringify(o.pic); }); return k; };
  const a = copy('w0'), pa = findPanel(a), k0 = keyOf(a, pa.o.shot);
  const b = copy('w1'), pb = findPanel(b); pb.o.cap = pb.o.cap + ' Fixed a typo'; if (pb.o.say != null) pb.o.say = 'Someone else said it.'; writeFileSync(pb.file, JSON.stringify(pb.j));
  const k1 = keyOf(b, pb.o.shot);
  const c = copy('w2'), pc = findPanel(c); pc.o.shot = pc.o.shot.replace(/\.?$/, ', from lower down.'); writeFileSync(pc.file, JSON.stringify(pc.j));
  const k2 = keyOf(c, pc.o.shot);
  check(!!k0 && k0 === k1, 'changing a panel\'s caption or speaker leaves its key unchanged: ' + k0);
  check(!!k2 && k2 !== k0, 'changing its shot changes the key');
  const G = build(join(a, 'packs'), 'goodcat'), TG = tourArt(loadDir(G.cat, {refsRoot: a}));
  check(Object.keys(TG.CATALOG).length === Object.values(readJSON(join(G.cat, 'index.json')).packs).reduce((s, p) => s + p.count + p.lazy, 0) && !Object.keys(TG.skipped).length && TG.CATALOG['mia-marin-w-flat']?.imgs?.length === 2,
    'the good fixture loads whole, and its two-casting anchor with renders keeps them');
}

console.log('The committed catalog');
{
  let t = null, err = ''; try { t = tour(); } catch (e) { err = e.message; }
  check(!!t && Object.keys(t.CATALOG).length > 0 && t.store === 'tour-art', 'netlify/lib/catalog loads' + (t ? ` (${Object.keys(t.CATALOG).length} pictures, ${Object.keys(t.skipped).length} waiting for people not written yet)` : ': ' + err));
}

// ---- the four functions (P2), on stand-in stores, with a stand-in image model and a stand-in fetch: nothing leaves the machine
const fnArt = await import('../netlify/functions/tour-art.mts');
const fnMake = await import('../netlify/functions/tour-artmake.mts');
const fnFill = await import('../netlify/functions/tour-art-fill.mts');
const fnPin = await import('../netlify/functions/tour-art-pin.mts');
const ENV = (more = {}) => n => ({NETLIFY_AI_GATEWAY_URL: 'https://gw.example', NETLIFY_AI_GATEWAY_KEY: 'k', ...more})[n];
const art = () => T;

console.log('GET /api/tour-art');
{
  const st = new Store(), now = Date.UTC(2026, 11, 2, 12);
  await put(st, T, 'tr-gate-day');
  const ask = (c, t = now, env = ENV()) => fnArt.handle(new Request('https://site.example/api/tour-art' + (c == null ? '' : '?c=' + c)), {}, {store: st, art, env, now: t});
  let r = await ask('doh'), j = await r.json();
  const scoped = K.filter(k => ['doh', 'tr', 'mia', 'epi'].includes(T.META[k].c));
  check(r.status === 200 && j.c === 'doh' && j.on === true && j.total === scoped.length && j.ready['tr-gate-day'] === T.tagOf('tr-gate-day') && j.rest.length === scoped.length - 1 && r.headers.get('cache-control') === 'no-store',
    `?c=doh answers ready and rest for doh, tr, mia and epi only (${j.total})`);
  const w1 = (await st.get('want/doh', {type: 'json'})).t;
  await ask('doh', now + 9 * 60_000);
  const w2 = (await st.get('want/doh', {type: 'json'})).t;
  await ask('doh', now + 10 * 60_000);
  const w3 = (await st.get('want/doh', {type: 'json'})).t;
  check(w1 === now && w2 === now && w3 === now + 10 * 60_000, 'want/<c> is written on the first ask and then at most every 10 minutes');
  j = await (await ask(null)).json();
  check(j.c === 'tr' && j.total === K.filter(k => ['tr', 'mia', 'epi'].includes(T.META[k].c)).length, 'without c it answers for tr, mia and epi');
  const bad = await Promise.all(['xx', '../a', 'DOH', 'dohx'].map(c => ask(c).then(r => r.status)));
  check(bad.every(s => s === 400) && !st.m.has('want/xx'), 'a c that is not a pack is refused and writes nothing: ' + bad.join(','));
  j = await (await ask('doh', now, ENV({HS_ART: 'off'}))).json();
  check(j.on === false && !('today' in j), 'HS_ART=off shows as on:false, and the tour has no daily count unless HS_ART_DAILY is set');
  const tag = T.tagOf('tr-gate-day');
  r = await fnArt.handle(new Request('https://site.example/api/tour-art/' + tag + '/tr-gate-day'), {tag, key: 'tr-gate-day'}, {store: st, art, env: ENV(), now});
  const body = new Uint8Array(await r.arrayBuffer());
  check(r.status === 200 && r.headers.get('content-type') === 'image/png' && /immutable/.test(r.headers.get('cache-control')) && new TextDecoder().decode(body.slice(0, 11)) === 'X tr-gate-d', 'GET /api/tour-art/<tag>/<key> serves the picture, cached for good');
  const miss = await Promise.all([['0000000000', 'tr-gate-day'], [tag, 'nope'], [T.tagOf(places[0]), places[0]]].map(([t, k]) => fnArt.handle(new Request('https://site.example/x'), {tag: t, key: k}, {store: st, art, env: ENV(), now}).then(r => r.status)));
  check(miss.every(s => s === 404), 'a wrong tag, an unknown key or a picture not made yet is 404');
  check(JSON.stringify(fnArt.config.path) === '["/api/tour-art","/api/tour-art/:tag/:key"]' && fnArt.config.method === 'GET', 'tour-art answers at /api/tour-art and /api/tour-art/:tag/:key');
}

console.log('POST /api/tour-art-make');
{
  const st = new Store(), g = model(), now = Date.UTC(2026, 11, 2, 12);
  const req = (body, origin = 'https://site.example') => new Request('https://site.example/api/tour-art-make', {method: 'POST', headers: origin ? {origin} : {}, body: typeof body === 'string' ? body : JSON.stringify(body)});
  const ask = (body, env = ENV(), origin) => fnMake.ask(req(body, origin), {store: () => st, gen: () => g, art, env, now});
  const place = places[0];
  const out = [await ask({key: place}), await ask({key: place})];
  check(out.join() === 'made,there' && g.calls.length === 1 && st.m.has('img/' + place + '.' + T.tagOf(place)), 'it makes a catalog picture once and keeps it in the stand-in store');
  const refused = [await ask({key: 'mia-nobody-flat'}), await ask({key: '__proto__'}), await ask('{bad'), await ask({key: place}, ENV(), 'https://evil.example'), await ask({key: 'x'.repeat(300)})];
  check(refused.join() === 'unknown picture,bad json,bad json,forbidden,too long' && g.calls.length === 1, 'a key not in the catalog, bad JSON, another site and a long body are refused: ' + refused.join(', '));
  const other = places[1];
  const off = await ask({key: other}, ENV({HS_ART: 'off'}));
  const noGw = await fnMake.ask(req({key: other}), {store: () => st, gen: () => g, art, env: () => undefined, now});
  check(off === 'off' && noGw === 'off' && g.calls.length === 1 && (await ask({key: place}, ENV({HS_ART: 'off'}))) === 'there', 'HS_ART=off (or no gateway) makes nothing; what is kept is still there');
  const x = xs.find(k => T.CATALOG[k].refs?.length && isPlace(T.CATALOG[k].from));
  await put(st, T, T.CATALOG[x].from); for (const a of T.CATALOG[x].refs) await put(st, T, a);
  check((await ask({key: x})) === 'pin' && g.calls.length === 1, 'a panel whose anchors are not pinned waits for the pin');
  check(fnMake.config.background === true && fnMake.config.path === '/api/tour-art-make' && fnMake.config.method === 'POST' && fnMake.config.rateLimit?.windowLimit > 0, 'tour-artmake is a rate-limited background function at /api/tour-art-make');
}

console.log('The scheduled fill');
{
  const now = Date.UTC(2026, 11, 2, 12);
  const fakeFetch = (status = 202) => { const f = async (url, o) => { f.calls.push({url: String(url), o, key: JSON.parse(o.body).key}); return new Response(null, {status}); }; f.calls = []; return f; };
  let st = new Store(), f = fakeFetch();
  let r = await fnFill.tick({store: st, art, env: ENV(), site: 'https://site.example', fetch: f, now});
  check(r.sent.length === 2 && f.calls.length === 2 && new Set(r.sent).size === 2 && f.calls.every(c => c.url === 'https://site.example/api/tour-art-make' && c.o.method === 'POST' && c.o.headers.origin === 'https://site.example'),
    'a tick asks /api/tour-art-make for 2 different pictures by default: ' + r.sent.join(', '));
  check(r.sent.every(k => T.META[k].t === 'anchor' && ['tr', 'mia', 'doh'].includes(T.META[k].c)), 'on an empty store it starts with tier 0, the anchors of tr, mia and doh');
  f = fakeFetch();
  r = await fnFill.tick({store: st, art, env: ENV({HS_ART_FILL: '5'}), site: 'https://site.example', fetch: f, now});
  check(r.sent.length === 5 && new Set(r.sent).size === 5, 'HS_ART_FILL sets how many a tick asks for');
  // a picture being made counts, and so does a picture this tick asked for: never the same one twice, nor one made from it
  st = new Store(); f = fakeFetch();
  const place = places[0], night = K.find(k => kind(k) === 'place' && T.CATALOG[k].from === place);
  for (const k of K) if (['anchor', 'mood', 'gear', 'ski'].includes(kind(k))) { await put(st, T, k); if (T.cfg.needsPin(k)) await pin(st, T, k); }
  r = await fnFill.tick({store: st, art, env: ENV({HS_ART_FILL: '20'}), site: 'https://site.example', fetch: f, now});
  check(r.sent.length === 20 && new Set(r.sent).size === 20 && r.sent.every(k => !r.sent.includes(T.CATALOG[k].from)), 'within a tick nothing is asked for twice, nor anything made from what was just asked for');
  for (let i = 0; i < 4; i++) await st.setJSON('lock/' + places[i] + '.' + T.tagOf(places[i]), {t: now - 1000});
  f = fakeFetch();
  r = await fnFill.tick({store: st, art, env: ENV(), site: 'https://site.example', fetch: f, now});
  const at4 = r.sent.length;
  await st.setJSON('lock/' + places[4] + '.' + T.tagOf(places[4]), {t: now - 1000});
  await st.setJSON('lock/' + places[5] + '.' + T.tagOf(places[5]), {t: now - 10 * 60_000});   // left behind by a crash: does not count
  f = fakeFetch();
  const r5 = await fnFill.tick({store: st, art, env: ENV(), site: 'https://site.example', fetch: f, now});
  const r5b = await fnFill.tick({store: st, art, env: ENV({HS_ART_FILL_BUSY: '9'}), site: 'https://site.example', fetch: fakeFetch(), now});
  check(at4 === 2 && r5.why === 'busy' && !f.calls.length && r5b.sent.length === 2 && (await fnFill.making(st, now)) === 5, 'with 4 being made it still asks; with 5 (more than HS_ART_FILL_BUSY) it skips the tick; a stale lock does not count');
  // lazy pictures are never asked for, even with everything else made
  st = new Store();
  for (const k of K) if (!T.META[k].lazy) { await put(st, T, k); if (T.cfg.needsPin(k)) await pin(st, T, k); }
  f = fakeFetch();
  r = await fnFill.tick({store: st, art, env: ENV({HS_ART_FILL: '20'}), site: 'https://site.example', fetch: f, now});
  check(!r.sent.length && !f.calls.length && r.why === 'nothing to make', 'lazy pictures are never asked for by the fill');
  st = new Store(); f = fakeFetch();
  const offs = [await fnFill.tick({store: st, art, env: ENV({HS_ART: 'off'}), site: 'https://site.example', fetch: f, now}), await fnFill.tick({store: st, art, env: () => undefined, site: 'https://site.example', fetch: f, now}),
    await fnFill.tick({store: st, art, env: ENV({HS_ART_FILL: '0'}), site: 'https://site.example', fetch: f, now})];
  check(offs.every(o => !o.sent.length) && !f.calls.length && offs[0].why === 'off', 'HS_ART=off, no gateway or HS_ART_FILL=0: the fill asks for nothing');
  f = fakeFetch(500);
  r = await fnFill.tick({store: st, art, env: ENV({HS_ART_FILL: '5'}), site: 'https://site.example', fetch: f, now});
  check(f.calls.length === 1, 'a request that is not queued stops the tick');
  check(fnFill.config.schedule === '* * * * *', 'the fill runs every minute');
}

console.log('POST /api/tour-art-pin');
{
  const st = new Store(), now = Date.UTC(2026, 11, 2, 12), TOKEN = 'correct horse battery staple 42';
  const a = anchors[0], tag = T.tagOf(a);
  const post = (body, token = TOKEN, env = ENV({HS_PIN_TOKEN: TOKEN})) => fnPin.handle(new Request('https://site.example/api/tour-art-pin', {method: 'POST', headers: token == null ? {} : {'x-pin-token': token}, body: JSON.stringify(body)}), {store: st, art, env, now});
  const unset = await post({key: a, tag, ok: true}, TOKEN, ENV());
  const wrong = await Promise.all([null, '', 'wrong', TOKEN + 'x', TOKEN.slice(0, -1)].map(t => post({key: a, tag, ok: true}, t).then(r => r.status)));
  check(unset.status === 503 && wrong.every(s => s === 403) && ![...st.m.keys()].some(k => /^(pin|reject)\//.test(k)), 'with HS_PIN_TOKEN unset, or a missing or wrong token, nothing is written: ' + [unset.status, ...wrong].join(','));
  check(fnPin.tokenOk(TOKEN, TOKEN) && !fnPin.tokenOk(TOKEN, undefined) && !fnPin.tokenOk(undefined, TOKEN) && !fnPin.tokenOk('', '') && !fnPin.tokenOk('a'.repeat(5000), TOKEN), 'tokenOk is true only for the token that is set');
  const srcPin = readFileSync(join(ROOT, 'netlify/functions/tour-art-pin.mts'), 'utf8');
  const fn = srcPin.slice(srcPin.indexOf('export function tokenOk'), srcPin.indexOf('export type PinDeps'));
  check(/timingSafeEqual\(a, b\)/.test(fn) && /createHash\("sha256"\)\.update\(String\(given/.test(fn) && /createHash\("sha256"\)\.update\(want/.test(fn) && !/given\s*===|===\s*want|want\s*===|given\.length/.test(fn) && !/["'`]x-pin-token["'`]\)\s*===/.test(srcPin),
    'the token is compared in constant time: both sides hashed to 32 bytes, then timingSafeEqual, never ===');
  let r = await post({key: a, tag, ok: true});
  check(r.status === 409 && !st.m.has('pin/' + a), 'a picture that has not been made at that tag cannot be approved');
  await put(st, T, a);
  r = await post({key: a, tag, ok: true});
  let j = await r.json();
  check(r.status === 200 && j.pinned && j.current && await T.pinned(st, a), 'the right token pins pin/<key> to the tag, and the machinery reads it as pinned');
  const bads = await Promise.all([{key: 'nope-flat', tag, ok: true}, {key: a, tag: 'zz', ok: true}, {key: a, tag}, {key: '__proto__', tag, ok: true}].map(b => post(b).then(r => r.status)));
  check(bads.every(s => s === 400), 'an unknown key, a bad tag or no ok is refused');
  r = await post({key: a, tag, ok: false, note: '  Too old for the part. ' + 'x'.repeat(400)});
  const rej = await st.get('reject/' + a, {type: 'json'});
  check(r.status === 200 && rej.tag === tag && rej.note.startsWith('Too old for the part.') && rej.note.length === 300 && !st.m.has('pin/' + a) && !(await T.pinned(st, a)), 'a reject writes reject/<key> with the note and takes back a pin of that tag');
  const b = anchors[1]; await put(st, T, b); await post({key: b, tag: T.tagOf(b), ok: true});
  await st.setJSON('pin/' + anchors[2], '1234567890');
  j = await (await fnPin.handle(new Request('https://site.example/api/tour-art-pin'), {store: st, art, env: ENV({HS_PIN_TOKEN: TOKEN}), now})).json();
  check(j.pins[b] === T.tagOf(b) && j.pins[anchors[2]] === '1234567890' && !j.pins[a] && j.rejects[a].tag === tag && j.rejects[a].note === '', 'GET lists pins and rejects without the token, but leaves out the reject notes');
  j = await (await fnPin.handle(new Request('https://site.example/api/tour-art-pin', {headers: {'x-pin-token': TOKEN}}), {store: st, art, env: ENV({HS_PIN_TOKEN: TOKEN}), now})).json();
  check(/Too old/.test(j.rejects[a].note), 'with the token, GET includes the reject notes');
  const short = await fnPin.handle(new Request('https://site.example/api/tour-art-pin', {method: 'POST', headers: {'x-pin-token': 'short'}, body: JSON.stringify({key: b, tag: T.tagOf(b), ok: true})}), {store: st, art, env: ENV({HS_PIN_TOKEN: 'short'}), now});
  check(short.status === 503, 'a token shorter than 20 characters leaves pinning off');
  r = await post({key: a, tag, ok: true});
  check(r.status === 200 && !st.m.has('reject/' + a) && await T.pinned(st, a), 'approving it later clears the reject');
  const put405 = await fnPin.handle(new Request('https://site.example/api/tour-art-pin', {method: 'DELETE'}), {store: st, art, env: ENV({HS_PIN_TOKEN: TOKEN}), now});
  check(put405.status === 405 && fnPin.config.path === '/api/tour-art-pin' && fnPin.config.rateLimit?.windowLimit > 0 && fnPin.config.rateLimit.windowLimit <= 60, 'other methods are refused, and the endpoint is rate-limited');

  console.log('tools/pins.mjs');
  const {createServer} = await import('node:http');
  const {exportPins} = await import('../tools/pins.mjs');
  const {spawnSync, execFile} = await import('node:child_process');
  // a stand-in site on this machine, answering GET /api/tour-art-pin from the pin function and the stand-in store
  let hits = 0;
  const srv = createServer(async (q, s) => { hits++; const res = await fnPin.handle(new Request('http://127.0.0.1' + q.url, {method: q.method}), {store: st, art, env: ENV(), now}); s.writeHead(res.status, {'content-type': 'application/json'}); s.end(await res.text()); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const from = 'http://127.0.0.1:' + srv.address().port, outA = join(TMP, 'pins-a.json'), outB = join(TMP, 'pins-b.json');
  const got = await exportPins({from, out: outA});
  const file = readJSON(outA);
  check(file.pins[a] === tag && file.pins[b] === T.tagOf(b) && Object.keys(file.pins).join() === Object.keys(file.pins).sort().join() && !file.rejects[a] && JSON.stringify(got) === JSON.stringify(file), 'exportPins writes the site\'s pins, sorted, to the file it is given');
  const cli = await new Promise(ok => execFile(process.execPath, [join(ROOT, 'tools/pins.mjs'), '--from', from, '--out', outB], (e, so, se) => ok({e, so, se})));
  const none = spawnSync(process.execPath, [join(ROOT, 'tools/pins.mjs'), '--out', join(TMP, 'pins-c.json')], {encoding: 'utf8'});
  srv.close();
  check(!cli.e && readFileSync(outB, 'utf8') === readFileSync(outA, 'utf8') && /pinned/.test(cli.so), 'the command line, with --from and --out, writes the same file');
  check(none.status === 2 && !existsSync(join(TMP, 'pins-c.json')) && /--from/.test(none.stderr) && hits === 2, 'without --from it reaches nothing and writes nothing');
  check(!/netlify\.app|https:\/\/holeshot/.test(readFileSync(join(ROOT, 'tools/pins.mjs'), 'utf8')), 'tools/pins.mjs names no site of its own');
  const cat2 = join(TMP, 'cat-pins'); cpSync(cb.cat, cat2, {recursive: true}); cpSync(outA, join(cat2, 'pins.json'));
  const withPins = loadDir(cat2, {refsRoot: join(ROOT, 'netlify/lib')});
  check(!('pins' in withPins.files) && Object.keys(tourArt(withPins).CATALOG).length === K.length, 'pins.json beside the catalog is not read as a catalog file');
}

console.log('netlify.toml');
{
  const toml = readFileSync(join(ROOT, 'netlify.toml'), 'utf8');
  const fns = ['tour-art', 'tour-artmake', 'tour-art-fill', 'tour-art-pin'];
  check(fns.every(f => new RegExp(`\\[functions\\."${f}"\\]\\s*\\n\\s*included_files = \\["netlify/lib/catalog/\\*\\*", "netlify/lib/refs/\\*\\*"\\]`).test(toml)) && !/^\[functions\]/m.test(toml) && fns.every(f => existsSync(join(ROOT, 'netlify/functions', f + '.mts'))),
    'the four tour functions, and only they, bundle the catalog and the reference renders');
}

if (fail.length) { console.log('FAILED\n' + fail.join('\n')); process.exit(1); }
console.log('OK');
