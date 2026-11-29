// Checks the city's photographs on the server side (netlify/lib/art.mts) without Netlify or the network: the list of pictures
// and what their prompts must and must not say, that each picture is made once and kept, that an edited picture waits for the
// one it is made from, that a lock stops two makers, that failures stop being retried, and the call to the image model.
//   npm run test:art
import {CATALOG, MOODS, tagOf, make, makeAll, manifest, fetchImg, gemini, enabled, GenError, dailyCap} from '../netlify/lib/art.mts';
const fail = [];
const check = (ok, what) => { if (!ok) fail.push(what); console.log((ok ? '  ok   ' : '  FAIL ') + what); };

// A stand-in for a Netlify Blobs store, with the two conditional writes the lock depends on.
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
// A stand-in for the image model: remembers what it was asked and answers with bytes that name the prompt.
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

console.log('The list');
const keys = Object.keys(CATALOG), scenes = keys.filter(k => /^x-/.test(k)), talks = keys.filter(k => /^t-/.test(k)), places = keys.filter(k => CATALOG[k].ar === '16:9' && !/^[xt]-/.test(k)), faces = keys.filter(k => CATALOG[k].ar === '1:1');
const TOTAL = 165 + talks.length + scenes.length;
check(keys.length === TOTAL && places.length === 50 && faces.length === 115 && talks.length === 112, `${TOTAL} pictures: ${places.length} of places, ${faces.length} of people, ${talks.length} of conversations, ${scenes.length} story panels`);
check(['home0', 'home0f', 'home1', 'home2', 'diner', 'court', 'bar', 'pawn', 'garage', 'docks', 'gym', 'lake', 'wash', 'scrap', 'market', 'club', 'walk', 'marina'].every(p => CATALOG[p + '-day'] && CATALOG[p + '-night']), 'every place, and every home, by day and by night');
check(['rosa', 'nia', 'dex', 'marcus', 'sal', 'june', 'tommy', 'kow', 'lena', 'fitz', 'carol', 'reyes', 'pike', 'theo', 'benny', 'hale', 'winnie', 'ozzie', 'wren', 'lu', 'hutch', 'ines', 'crane', 'cass', 'sera', 'remy', 'dell', 'amos'].every(p => ['flat', ...Object.keys(MOODS)].every(m => CATALOG[p + '-' + m])), 'each of the twenty-eight people of the city has a picture for every mood');
check(['pier', 'rest', 'truck', 'roof', 'river', 'alley', 'apt', 'boat'].every(p => CATALOG[p + '-night']) && CATALOG['county-day'] && CATALOG['office-day'], 'every backdrop for dates and missions has a picture');
check(keys.every(k => !CATALOG[k].from || CATALOG[CATALOG[k].from]) && keys.every(k => /^[a-f0-9]{10}$/.test(tagOf(k))), 'every edited picture names one that exists, and every picture has a tag');
check(new Set(keys.map(tagOf)).size > 40 && tagOf('diner-night') !== tagOf('diner-day') && tagOf('rosa-up') !== tagOf('nia-up'), 'tags differ between pictures, and an edit of one person is not an edit of another');
check(keys.every(k => /^[a-z0-9-]{3,24}$/.test(k)), 'names are safe to put in an address');
// what the prompts must and must not say
const real = /vanjae|vaylon|ramgeet|garrett|loftin|mclean|macclugage|dustin|charrier|deven|\btory\b|andre\b|\bgj\b/i;   // whole word, so "story" and "history" in a panel are not Tory
const brand = /yamaha|sea-?doo|kawasaki|monster|red bull|nike|adidas|coca|pepsi|ford\b|chevy|toyota|honda/i;
const lewd = /nude|naked|lingerie|bikini|sexy|seductive|cleavage|topless|underwear/i;
check(keys.every(k => !real.test(CATALOG[k].p)), 'no racer from the real roster is in any prompt');
check(keys.every(k => !brand.test(CATALOG[k].p) && /logos/.test(CATALOG[k].p) && /watermark/.test(CATALOG[k].p)), 'no brand is named, and every prompt rules out logos and watermarks');
check(keys.every(k => !lewd.test(CATALOG[k].p)), 'nothing sexual is asked for');
const firsts = faces.filter(k => /-flat$/.test(k));
check(firsts.every(k => { const a = /\bof (\d\d)\b/.exec(CATALOG[k].p); return a && +a[1] >= 25 && /invented adult/.test(CATALOG[k].p) && /Not a real person/.test(CATALOG[k].p); }), 'every person is an invented adult with a stated age of 25 or more');
check(faces.filter(k => CATALOG[k].from).every(k => /same invented person/.test(CATALOG[k].p) && /Change only the expression/.test(CATALOG[k].p) && CATALOG[k].from === k.split('-')[0] + '-flat'), 'a mood is an edit of the same person that changes only the expression');
check(places.every(k => /nobody recognizable/.test(CATALOG[k].p)), 'no place shows a recognizable person');
check(scenes.every(k => { const s = CATALOG[k]; return s.ar === '16:9' && (places.includes(s.from) || scenes.includes(s.from) && places.includes(CATALOG[s.from].from)) && s.refs.length <= 3 && !s.refs.includes('crew-flat') && s.refs.every(r => /-flat$/.test(r) && CATALOG[r]) && /invented adult, fully clothed/.test(s.p) && /nothing in it is sexual or suggestive/.test(s.p) && /Not a real person/.test(s.p) && /who is not in the picture/.test(s.p); }), 'a story panel is made from its place, or from its scene\'s first shot, and its people\'s portraits: all adults, fully clothed, nothing sexual, and the player out of shot');
check(scenes.some(k => scenes.includes(CATALOG[k].from)) && scenes.filter(k => scenes.includes(CATALOG[k].from)).every(k => /same scene as the first picture/.test(CATALOG[k].p) && keys.indexOf(CATALOG[k].from) < keys.indexOf(k)), 'a later panel is another shot of the same scene, listed after the shot it is made from');
const people16 = ['rosa', 'nia', 'dex', 'marcus', 'sal', 'june', 'tommy', 'kow', 'lena', 'fitz', 'carol', 'reyes', 'pike', 'theo', 'benny', 'hale', 'winnie', 'ozzie', 'wren', 'lu', 'hutch', 'ines', 'crane', 'cass', 'sera', 'remy', 'dell', 'amos'];
check(people16.every(p => { const f = CATALOG['t-' + p + '-flat']; return f && places.includes(f.from) && f.refs.join() === p + '-flat' && /who is not in the picture/.test(f.p) && Object.keys(MOODS).every(m => { const c = CATALOG['t-' + p + '-' + m]; return c && c.from === 't-' + p + '-flat' && /Change only the expression/.test(c.p); }); }) && talks.every(k => /invented adult, fully clothed/.test(CATALOG[k].p) && /nothing in it is sexual or suggestive/.test(CATALOG[k].p) && /Not a real person/.test(CATALOG[k].p)),
  'each of the twenty-eight has a conversation picture where they usually are, made from the place and their portrait, and one per mood edited from it');
check(scenes.every(k => !CATALOG[k].refs.length || tagOf(k) !== tagOf(CATALOG[k].refs[0])), 'a scene has its own tag, which follows its portraits');

console.log('Making and keeping');
let st = new Store(), g = model(), r;
r = await make('diner-day', {store: st, gen: g, on: false});
check(r.status === 503 && r.body.error === 'off' && !g.calls.length, 'switched off: nothing is made');
for (const bad of ['nope', 'constructor', '__proto__', '', '../img', undefined]) { r = await make(bad, {store: st, gen: g, on: true}); if (r.status !== 400) fail.push('made something for ' + bad); }
check(!g.calls.length && !st.m.size, 'a picture not on the list is refused');
r = await make('diner-day', {store: st, gen: g, on: true});
check(r.status === 200 && r.body.ok && r.body.made && r.body.tag === tagOf('diner-day') && g.calls.length === 1 && !g.calls[0].base && st.m.has('img/diner-day.' + tagOf('diner-day')) && ![...st.m.keys()].some(k => k.startsWith('lock/')), 'a picture is made once, kept, and its lock let go');
r = await make('diner-day', {store: st, gen: g, on: true});
const r2 = await make('diner-day', {store: st, gen: g, on: false});
check(r.body.ok && !r.body.made && r2.body.ok && g.calls.length === 1, 'asked again, it is already there: no second call to the model, even switched off');
r = await make('diner-night', {store: st, gen: g, on: true});
check(r.body.ok && r.body.made && g.calls.length === 2 && g.calls[1].base && new TextDecoder().decode(g.calls[1].base.data).startsWith('PIC A photorealistic'), 'the night picture is an edit of the day picture, which is sent with the prompt');
r = await make('rosa-up', {store: st, gen: g, on: true});
check(!r.body.ok && r.body.again && r.body.key === 'rosa-flat' && r.body.tag === tagOf('rosa-flat') && g.calls.length === 3, 'a mood asked for first makes the ordinary face and says ask again');
r = await make('rosa-up', {store: st, gen: g, on: true});
check(r.body.ok && r.body.key === 'rosa-up' && g.calls.length === 4 && g.calls[3].base, 'asked again, the mood is made from that face');
const before = g.calls.length;
r = await makeAll('home0f-night', {store: st, gen: g, on: true});
check(r.body.ok && r.body.key === 'home0f-night' && g.calls.length === before + 3 && ['home0-day', 'home0f-day', 'home0f-night'].every(k => st.m.has('img/' + k + '.' + tagOf(k))), 'a picture two edits deep is made in one go, with both pictures under it');

{
  // a story scene: its place and its people's portraits are made first, then the scene with all of them sent along
  const sk = Object.keys(CATALOG).find(k => /^x-/.test(k) && CATALOG[k].refs.length >= 2) || Object.keys(CATALOG).find(k => /^x-/.test(k));
  if (sk) {
    const sc = CATALOG[sk], s2 = new Store(), g2 = model();
    const r2 = await makeAll(sk, {store: s2, gen: g2, on: true});
    const last = g2.calls[g2.calls.length - 1];
    check(r2.body.ok && r2.body.key === sk && [sc.from, ...sc.refs].every(k => s2.m.has('img/' + k + '.' + tagOf(k))) && last.base && last.refs.length === sc.refs.length,
      `a story scene (${sk}) is made after its place and its ${sc.refs.length} portrait${sc.refs.length > 1 ? 's' : ''}, all in one call, and gets them all as pictures`);
  }
}

console.log('One maker at a time');
st = new Store(); g = model({slow: 30});
const both = await Promise.all([make('court-day', {store: st, gen: g, on: true}), make('court-day', {store: st, gen: g, on: true})]);
check(g.calls.length === 1 && both.filter(x => x.body.ok).length === 1 && both.filter(x => x.body.wait).length === 1, 'two asks at once: one makes it, the other is told to wait');
st = new Store(); g = model();
const now = 1e12, lock = 'lock/lake-day.' + tagOf('lake-day');
await st.setJSON(lock, {t: now - 10_000});
r = await make('lake-day', {store: st, gen: g, on: true, now});
check(r.body.wait && !g.calls.length, 'a lock ten seconds old is respected');
let mf = await manifest(st, true, now);
check(mf.busy.filter(k => !/^[xt]-/.test(k)).join() === 'lake-night,lake-race,lake-boat,lake-day'.split(',').sort((a, b) => Object.keys(CATALOG).indexOf(a) - Object.keys(CATALOG).indexOf(b)).join() && !mf.gone.length, 'while it is being made, it and everything edited from it are reported busy: ' + mf.busy.join(', '));
r = await make('lake-day', {store: st, gen: g, on: true, now: now + 100_000});
check(r.body.wait && !g.calls.length, 'a lock is still respected after 100 seconds, which a slow picture can take');
r = await make('lake-day', {store: st, gen: g, on: true, now: now + 200_000});
check(r.body.ok && g.calls.length === 1 && !st.m.has(lock), 'a lock left behind by a crash is taken over once it is older than any picture takes');

console.log('When it goes wrong');
st = new Store(); g = model({err: new GenError('no picture came back: SAFETY')});
const tries = []; for (let i = 0; i < 5; i++) { r = await make('bar-night', {store: st, gen: g, on: true, now: now + i}); tries.push(r.status + (r.body.error || (r.body.wait ? 'wait' : ''))); }
check(tries.join(' ') === '200wait 200wait 410gone 410gone 410gone' && g.calls.length === 3 && ![...st.m.keys()].some(k => k.startsWith('lock/')), 'three failures and the picture is left alone: ' + tries.join(', '));
r = await make('bar-day', {store: st, gen: g, on: true, now: now + 9});
check(r.status === 410 && g.calls.length === 3, 'a picture edited from one that has failed is given up on too');
mf = await manifest(st, true, now + 10);
check(mf.gone.filter(k => !/^[xt]-/.test(k)).join() === 'bar-night,bar-day' && Object.keys(CATALOG).filter(k => /^x-/.test(k) && ['bar-night', 'bar-day'].includes(CATALOG[k].from)).every(k => mf.gone.includes(k)) && !mf.busy.length && !mf.ready['bar-night'], 'the list reports it, and what is edited from it, as given up on');
r = await make('bar-night', {store: st, gen: model(), on: true, now: now + 8 * 864e5});
check(r.body.ok, 'after a week it is tried again');
st = new Store(); g = model({err: new GenError('the gateway is rate-limited', true, 60)});
for (let i = 0; i < 5; i++) r = await make('gym-day', {store: st, gen: g, on: true, now: now + i});
check(r.status === 200 && r.body.wait === 60 && g.calls.length === 5 && ![...st.m.keys()].some(k => k.startsWith('fail/')), 'a busy gateway is not counted against the picture');
mf = await manifest(st, true, now + 60_000);
check(mf.note && mf.note.key === 'gym-day' && /rate-limited/.test(mf.note.why) && mf.note.ago === 60 && !mf.gone.length && !(await manifest(st, true, now + 2 * 36e5)).note, 'the latest failure is on the list for an hour, so it can be read without the logs');

console.log("The day's limit");
{
  const s3 = new Store(), g3 = model(), D1 = Date.UTC(2026, 10, 29, 12), day = {store: s3, gen: g3, on: true, now: D1, cap: 2};
  const a1 = await make('diner-day', day), a2 = await make('court-day', day), a3 = await make('pawn-day', day);
  check(a1.body.made && a2.body.made && !a3.body.ok && a3.body.capped && a3.status === 200 && g3.calls.length === 2, 'with a limit of two a day, the third picture is not made and no call is paid for');
  const m3 = await manifest(s3, true, D1, 2);
  check(m3.today && m3.today.n === 2 && m3.today.max === 2 && !m3.ready['pawn-day'] && !m3.gone.length, 'the list says the day is spent: ' + JSON.stringify(m3.today));
  check(!(await manifest(s3, true, D1)).today, 'with no limit the list says nothing about the day');
  const a4 = await makeAll('diner-night', day);
  check(!a4.body.ok && a4.body.capped && g3.calls.length === 2, 'a picture edited from one that exists is held back too');
  const a5 = await make('pawn-day', {...day, now: D1 + 864e5});
  check(a5.body.made && g3.calls.length === 3 && (await manifest(s3, true, D1 + 864e5, 2)).today.n === 1, 'the next day it is made, and the count starts again');
  const a6 = await make('gym-day', {...day, cap: 0}), a7 = await make('lake-day', {...day, cap: 0});
  check(a6.body.made && a7.body.made, 'a limit of 0 is no limit');
  const sent = [];
  for (const [k, want] of [['HS_ART_DAILY', undefined], ['x', '40'], ['x', '0'], ['x', 'lots']]) sent.push(dailyCap(n => n === 'HS_ART_DAILY' ? want : undefined));
  check(sent.join() === '150,40,0,150', 'HS_ART_DAILY sets the limit, 150 a day unless it says otherwise: ' + sent.join(', '));
}
console.log('Serving');
st = new Store(); g = model();
await make('diner-day', {store: st, gen: g, on: true}); await make('nia-flat', {store: st, gen: g, on: true});
await st.set('img/diner-day.0000000000', bytes('old').buffer, {}); await st.set('img/junk', bytes('x').buffer, {}); await st.set('img/constructor.abc', bytes('x').buffer, {});
const m = await manifest(st, true);
check(m.on === true && m.total === TOTAL && Object.keys(m.ready).sort().join() === 'diner-day,nia-flat' && m.ready['diner-day'] === tagOf('diner-day') && !m.busy.length && !m.gone.length, 'the list of what exists holds only pictures with their current tag');
check(m.rest.length === TOTAL - 2 && !m.rest.includes('diner-day') && m.rest.every(k => !CATALOG[k].from || m.ready[CATALOG[k].from] || m.rest.indexOf(CATALOG[k].from) < m.rest.indexOf(k)), 'and names every picture still to make, each after the one it is edited from');
const hit = await fetchImg(st, tagOf('nia-flat'), 'nia-flat');
check(hit && hit.type === 'image/png' && (await new Response(hit.data).text()).startsWith('PIC A photorealistic head'), 'a picture is served with its type');
check(await fetchImg(st, '0000000000', 'diner-day') === null && await fetchImg(st, tagOf('rosa-flat'), 'rosa-flat') === null && await fetchImg(st, 'abc', 'constructor') === null, 'an old tag, a picture not made yet and a made-up name all get nothing');

console.log('The call to the image model');
const env = o => k => o[k];
const E = {GOOGLE_GEMINI_BASE_URL: 'https://gw.example/gemini', GEMINI_API_KEY: 'k'};
check(enabled(env(E)) && !enabled(env({...E, HS_ART: 'off'})) && !enabled(env({...E, HS_ART: 'OFF'})) && !enabled(env({GEMINI_API_KEY: 'k'})) && !enabled(env({})), 'making needs the gateway, and HS_ART=off stops it');
const png = Buffer.from(bytes('IMAGE')).toString('base64');
const good = parts => new Response(JSON.stringify({candidates: [{content: {parts}}]}), {status: 200});
const net = answers => { const f = async (url, init) => { f.calls.push({url, init, body: JSON.parse(init.body)}); const a = answers[Math.min(f.calls.length - 1, answers.length - 1)]; return typeof a === 'function' ? a() : a; }; f.calls = []; return f; };
let f = net([() => good([{thought: true, inlineData: {mimeType: 'image/png', data: Buffer.from(bytes('SKETCH')).toString('base64')}}, {text: 'here'}, {inlineData: {mimeType: 'image/jpeg', data: png}}])]);
let img = await gemini(env(E), f)(CATALOG['diner-day']);
let c = f.calls[0];
check((await (async () => { const f2 = net([() => good([{inlineData: {mimeType: 'image/png', data: png}}])]); await gemini(env({...E, GOOGLE_GEMINI_BASE_URL: 'https://gw.example/gemini/'}), f2)(CATALOG['diner-day']); return f2.calls[0].url; })()) === c.url, 'a gateway address that ends in a slash gives the same request');
check(c.url === 'https://gw.example/gemini/v1beta/models/gemini-3.1-flash-image:generateContent' && c.init.headers['x-goog-api-key'] === 'k' && c.init.method === 'POST', 'it asks the gateway, with the gateway\'s key, for the first model on the list');
check(c.body.generationConfig.responseModalities.join() === 'IMAGE' && c.body.generationConfig.imageConfig.aspectRatio === '16:9' && c.body.generationConfig.imageConfig.imageSize === '1K' && c.body.contents[0].parts.length === 1 && c.body.contents[0].parts[0].text === CATALOG['diner-day'].p, 'a wide picture at 1K, pictures only, and the prompt as written');
check(img.type === 'image/jpeg' && new TextDecoder().decode(img.data).startsWith('IMAGE') && img.model === 'gemini-3.1-flash-image', 'the picture is the last part that is not a sketch');
f = net([() => good([{inlineData: {mimeType: 'image/png', data: png}}])]);
await gemini(env(E), f)(CATALOG['rosa-up'], {type: 'image/png', data: bytes('BASE')});
c = f.calls[0].body.contents[0].parts;
check(c.length === 2 && c[0].inlineData.mimeType === 'image/png' && Buffer.from(c[0].inlineData.data, 'base64').toString().startsWith('BASE') && /Change only the expression/.test(c[1].text) && f.calls[0].body.generationConfig.imageConfig.aspectRatio === '1:1', 'an edit sends the first picture ahead of the words, square');
f = net([() => new Response('{"error":{"message":"model not found"}}', {status: 404}), () => good([{inlineData: {mimeType: 'image/png', data: png}}])]);
let gen = gemini(env(E), f);
img = await gen(CATALOG['diner-day']); await gen(CATALOG['court-day']);
check(img.model === 'gemini-2.5-flash-image' && f.calls.length === 3 && /gemini-2\.5-flash-image/.test(f.calls[2].url), 'a model the gateway does not have is skipped, and stays skipped');
f = net([() => good([{inlineData: {mimeType: 'image/png', data: png}}])]);
await gemini(env({...E, HS_ART_MODEL: 'gemini-3-pro-image'}), f)(CATALOG['diner-day']);
check(/models\/gemini-3-pro-image:/.test(f.calls[0].url), 'HS_ART_MODEL goes first');
const no = () => new Response('{"error":{"message":"unknown field"}}', {status: 400});
f = net([no, () => good([{inlineData: {mimeType: 'image/png', data: png}}])]);
img = await gemini(env(E), f)(CATALOG['diner-day']);
check(f.calls.length === 2 && f.calls[1].body.generationConfig.imageConfig.aspectRatio === '16:9' && !('imageSize' in f.calls[1].body.generationConfig.imageConfig) && img.model === 'gemini-3.1-flash-image', 'a model that refuses the size setting is asked again with the shape only');
f = net([no, no, () => good([{inlineData: {mimeType: 'image/png', data: png}}])]);
img = await gemini(env(E), f)(CATALOG['diner-day']);
check(f.calls.length === 3 && !f.calls[2].body.generationConfig.imageConfig && f.calls[2].body.generationConfig.responseModalities.join() === 'TEXT,IMAGE' && img.model === 'gemini-3.1-flash-image', 'and one that refuses the shape too is asked in the plainest form');
const threw = async (answers, spec = CATALOG['diner-day']) => { try { await gemini(env(E), net(answers))(spec); return null; } catch (e) { return e; } };
let e = await threw([() => new Response('slow down', {status: 429})]);
check(e instanceof GenError && e.soft && e.wait === 60, 'a rate limit is a soft failure');
e = await threw([() => new Response('{"error":{"message":"bad request"}}', {status: 400})]);
check(e instanceof GenError && e.soft && e.wait >= 300 && /gateway 400 from gemini-2\.5-flash-image/.test(e.message), 'a request the gateway refuses outright costs nothing, so it is soft, with a long wait: ' + e.message.slice(0, 50));
e = await threw([() => new Response('boom', {status: 500})]);
check(e instanceof GenError && e.soft, 'so is a gateway that is broken');
// every model on the list has been retired: the gateway's own list is asked once
const calls = [];
const retired = async (url, init) => { calls.push(String(url)); if (/providers\/detailed/.test(url)) return new Response('{"models":["gemini-9-pro-image","gemini-9-flash-image","gemini-9-flash","gemini-2.5-flash-image"]}'); return /gemini-9-flash-image:/.test(url) ? good([{inlineData: {mimeType: 'image/png', data: png}}]) : new Response('{"error":{"message":"no such model"}}', {status: 404}); };
gen = gemini(env(E), retired); img = await gen(CATALOG['diner-day']); await gen(CATALOG['court-day']);
check(img.model === 'gemini-9-flash-image' && calls.filter(u => /providers/.test(u)).length === 1 && calls.length === 5, 'when every model on the list is gone the gateway is asked what it has, once, and a cheaper picture model is preferred: ' + img.model);
e = await threw([() => new Response(JSON.stringify({promptFeedback: {blockReason: 'SAFETY'}}), {status: 200})]);
check(e instanceof GenError && !e.soft && /SAFETY/.test(e.message), 'a refused prompt is a hard failure that says why');
e = await threw([() => good([{text: 'I cannot draw that'}])]);
check(e instanceof GenError && !e.soft, 'an answer with no picture in it is a hard failure');
e = await threw([() => { throw Object.assign(new Error('timed out'), {name: 'TimeoutError'}); }]);
check(e instanceof GenError && e.soft, 'no answer at all is a soft failure');

console.log('The functions');
const a = await import('../netlify/functions/art.mts'), b = await import('../netlify/functions/artmake.mts');
check(a.config.path.join() === '/api/art,/api/art/:tag/:key' && a.config.method === 'GET' && typeof a.default === 'function', 'art.mts answers GET /api/art and /api/art/<tag>/<picture>');
check(b.config.path === '/api/art-make' && b.config.method === 'POST' && b.config.background === true && b.config.rateLimit.windowLimit <= 60 && typeof b.default === 'function', 'artmake.mts answers POST /api/art-make in the background, with a limit per visitor');
st = new Store(); g = model();
const post = (body, headers = {}) => b.ask(new Request('https://x.test/api/art-make', {method: 'POST', headers, body}), {store: () => st, gen: () => g, on: true});
const said = [await post('{"key":"diner-day"}', {origin: 'https://evil.test'}), await post('x'.repeat(500)), await post('{"key":5}'), await post('not json'), await post('{"key":"nope"}')];
check(said.join() === 'forbidden,too long,bad json,bad json,unknown picture' && !g.calls.length && !st.m.size, 'another site, a long body, a body that is not a name and a name not on the list all make nothing: ' + said.join(', '));
const made = [await post('{"key":"june-cold"}', {origin: 'https://x.test'}), await post('{"key":"june-cold"}')];
check(made.join() === 'made,there' && g.calls.length === 2 && st.m.has('img/june-cold.' + tagOf('june-cold')) && st.m.has('img/june-flat.' + tagOf('june-flat')), 'one ask from the site itself makes the face and then the mood; a second ask finds it there');
let threwOut = false; try { await b.default(new Request('https://x.test/api/art-make', {method: 'POST', body: '{"key":"diner-day"}'})); } catch (err) { threwOut = true; }
check(!threwOut, 'the function itself never throws, so Netlify has no reason to run it twice');

if (fail.length) { console.log('FAILED\n' + fail.join('\n')); process.exit(1); }
console.log('OK');
