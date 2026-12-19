// Live lines and the cloud backup, client side (docs/tour/tech.md §7 K8; 4.15; 1.6), played in jsdom over the real packs
// with a fake fetch: nothing reaches the network or a model. Live lines: the happy path and the fields sent, the clamps
// (a fall steeper than a rise, the day's cap on gains only, the walk-out a day's losses bring), a hostile reply escaped,
// the visit, day and person caps, offline, 429, switched off, the young, the 18+ gate, the crisis message, and leaving
// after live lines spending the slot. What a reply can do against you is checked in tests/conseq.mjs. The cloud: nothing before 18+, the keys sent, no PUT without a
// change, a lost browser restored, a conflict at start and a 409 on a PUT with both answers, offline, no route, the switch.
// One line per check; exits 1 on any failure.
//   node tests/k8.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'k8-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); return pass; };

const {packv} = compile({dir: join(ROOT, 'src/tour/packs'), out: join(TMP, 'packs'), lib: join(TMP, 'lib')});
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
src = src.replace('/*@packv*/null', () => JSON.stringify(packv));
ok(/sayOpen/.test(src) && /cloudFlush/.test(src), 'talk.js and cloud.js are joined at plain //@talk and //@cloud lines');
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;

// The fake server: /api/tour-talk answers with talk(body) -> {status, json}; /api/tour-life keeps one copy with the server's
// revision rule (a PUT on a stale revision is 409). Every call is kept.
function server() {
  const sv = {calls: [], talk: () => ({status: 200, json: {say: 'Fair enough.', bond: 1, trust: 1, mood: 'flat', note: ''}}),
    life: {revision: 0, snapshot: null}, lifeStatus: 0, offline: false};
  sv.fetch = async (u, o = {}) => {
    const url = String(u), method = o.method || 'GET';
    if (url.startsWith('/api/')) sv.calls.push({url, method, body: o.body ? JSON.parse(o.body) : null});
    if (sv.offline && url.startsWith('/api/')) throw new TypeError('offline');
    const res = (status, json) => ({ok: status >= 200 && status < 300, status, json: async () => json});
    if (url === '/api/tour-talk') { const r = sv.talk(JSON.parse(o.body)); return res(r.status, r.json); }
    if (url === '/api/tour-life') {
      if (sv.lifeStatus) return res(sv.lifeStatus, {});
      if (method === 'GET') return res(200, sv.life.snapshot ? {...sv.life} : {revision: sv.life.revision});
      const b = JSON.parse(o.body);
      if (JSON.stringify(b).length > 600000) return res(413, {});
      if (b.revision !== sv.life.revision) return res(409, {});
      sv.life = {revision: b.revision + 1, snapshot: b.snapshot};
      return res(200, {revision: sv.life.revision});
    }
    const f = join(TMP, url.replace(/\?.*$/, ''));
    if (!existsSync(f)) return res(404, {});
    return res(200, JSON.parse(readFileSync(f, 'utf8')));
  };
  return sv;
}
const settle = async (k = 10) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };
const pages = [];
async function page({saved = {}, sv = server(), adult = true, offline = false} = {}) {
  const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, errors = [];
  pages.push(w);
  w.addEventListener('error', e => errors.push(String(e.error || e.message)));
  for (const [k, v] of Object.entries(saved)) w.localStorage.setItem(k, v);
  if (adult) w.localStorage.setItem('tour.adult', '1');
  let off = offline;
  Object.defineProperty(w.navigator, 'onLine', {configurable: true, get: () => !off});
  w.HS = {city(on) { w.CITYON = on; }, wallet() {}, info: () => ({}), skip() {}, racer: () => ({ok: true, me: {num: 40}}), preview: () => true, newSeason: () => true, resetAll: () => true};
  w.__tourTest = 1; w.__reloads = 0; w.__tourReload = () => { w.__reloads++; };
  w.fetch = sv.fetch;
  w.Math.random = () => 0.42;
  try { w.eval(src); } catch (e) { errors.push(String(e)); }
  await settle(30);
  const R = w.document.getElementById('tour').shadowRoot, m = () => R.getElementById('sheet');
  const U = {
    open: () => !!m() && !m().hidden,
    text: () => U.open() ? m().textContent : '',
    html: () => U.open() ? m().innerHTML : '',
    btns: () => U.open() ? [...m().querySelectorAll('[data-ch]')] : [],
    labels: () => U.btns().map(b => b.textContent),
    btn: re => U.btns().find(b => re.test(b.textContent)),
    input: () => R.getElementById('say'),
    type(v) { const el = U.input(); el.value = v; el.dispatchEvent(new w.Event('input', {bubbles: true})); },
    shut() { let g = 20; while (g-- && U.open()) { const b = U.btn(/^(Leave it there|Leave|Go on|Not now)$/) || U.btns().find(x => !x.disabled); if (!b) break; b.click(); } },
  };
  const A = {w, R, U, sv, errors, setOffline: v => { off = v; }, get t() { return w.CITY.t; }, get k() { return w.__k8; }};
  return A;
}
// A season that has started, standing where the save puts it.
function season(A) { const t = A.t; if (!t.S.made) { t.S.made = 1; t.save(); } return t; }
// Says a line to k through the dialog, as a player would.
async function say(A, k, line) {
  const {U} = A;
  if (!U.input()) { U.shut(); A.k.sayOpen(k); }
  U.type(line); U.btn(/^Say it$/).click();
  await settle();
}
const talkCalls = sv => sv.calls.filter(c => c.url === '/api/tour-talk');
const lifeCalls = (sv, m) => sv.calls.filter(c => c.url === '/api/tour-life' && (!m || c.method === m));

// ---------- the 18+ gate ----------
{
  const sv = server(), A = await page({sv, adult: false});
  ok(!A.errors.length, 'the story loads with K8 joined', A.errors.join(' | '));
  ok(A.t.HOOK.talk === null && sv.calls.length === 0, 'before the 18+ answer nothing is offered and nothing is sent: no talk, no cloud');
  A.R.getElementById('adult').click(); await settle(30);
  ok(lifeCalls(sv, 'GET').length === 1 && typeof A.t.HOOK.talk === 'function', 'after it, the cloud is read once and live lines are offered');
}

// ---------- live lines: the happy path ----------
{
  const sv = server(), A = await page({sv}), {U} = A, t = season(A);
  sv.talk = () => ({status: 200, json: {say: 'You came back. Good.', bond: 2, trust: 1, mood: 'up', note: 'Promised a ride after Havasu'}});
  t.talkTo('ari');
  ok(U.labels().includes('Say something in your own words'), 'a conversation offers "Say something in your own words"', U.labels().join(' | '));
  U.btn(/own words/).click();
  const sayBtn = U.btn(/^Say it$/);
  ok(!!U.input() && sayBtn && sayBtn.disabled && U.btns().find(b => !b.disabled).textContent === 'Leave it there',
    'the dialog has a text box; Say it waits for words, so a bot taking the first live button leaves', U.labels().join(' | '));
  ok(/An AI model reads what you type/.test(U.text()), 'it says an AI model writes the reply');
  const p0 = {...t.pp('ari')}, sl0 = t.S.sl;
  U.type('I am going to win this thing');
  ok(!U.btn(/^Say it$/).disabled, 'typing turns Say it on');
  U.btn(/^Say it$/).click(); await settle();
  const c = talkCalls(sv)[0], b = c && c.body;
  const ALLOWED = new Set(['c', 'who', 'say', 'at', 'hour', 'day', 'mood', 'stage', 'know', 'bond', 'trust', 'wo', 'mem', 'hist', 'remote', 'cast', 'state', 'spark', 'jl', 'town', 'race', 'rv', 'rel',
    'rum', 'fac', 'ults', 'push', 'gate', 'caps']);
  ok(b && Object.keys(b).every(k => ALLOWED.has(k)), 'only the short fields tour-talk.mts reads are sent', b && Object.keys(b).join(','));
  ok(b && b.c === 'mia' && b.who === 'ari' && b.say === 'I am going to win this thing' && /^[mw]$/.test(b.cast) && b.at.length <= 12 &&
    [8, 13, 18, 22].includes(b.hour) && b.day >= 1 && typeof b.remote === 'boolean', 'pack, person, line, casting, place (12), hour, day and remote', JSON.stringify(b));
  ok(b && 'state' in b && 'spark' in b && 'jl' in b && /^(cooling|\d+)$/.test(b.spark), 'someone who can be romanced gets the state, spark as a tell and jealousy');
  const raw = JSON.stringify(b);
  ok(!/Dustin|Charrier|"num"|"first"|"last"/.test(raw), 'nothing about the player is sent: no name, no number');
  const p1 = t.pp('ari');
  ok(/You came back\. Good\./.test(U.text()) && !!U.input(), 'the reply shows in the dialog, and the box is there for the next line', U.text());
  ok(p1.b === p0.b + 2 && p1.t === p0.t + 1 && p1.mood === 'up' && p1.mem[0] === 'Promised a ride after Havasu', 'bond, trust, mood and memory land through FX',
    JSON.stringify({b: [p0.b, p1.b], t: [p0.t, p1.t], m: p1.mood, mem: p1.mem}));
  ok(t.S.said && t.S.said.n === 1 && t.S.said.pp.ari.n === 1 && t.S.sl === sl0, 'the day counts the line; the slot is not spent while talking');
  sv.talk = () => ({status: 200, json: {say: 'Sure.', bond: 0, trust: 0, mood: 'flat', note: 'promised a ride after havasu'}});
  await say(A, 'ari', 'Remember that?');
  const h = talkCalls(sv)[1].body.hist;
  ok(h.length === 2 && h[0].r === 'me' && h[1].r === 'them' && h[1].t === 'You came back. Good.', 'the next line carries the conversation so far', JSON.stringify(h));
  ok(p1.mem.length === 1, 'duplicate memory notes are not saved twice', JSON.stringify(p1.mem));
  // Traveller town + race finish + rivalry snapshot in sayBody
  const r1 = (t.T && t.T.legs || []).find(g => g.kind === 'race') || {id: 'R1'};
  if (r1) t.S.res[r1.id] = {done: 1, p: 1, band: 'win', hs1: 1, ahead: ['nico'], behind: ['camille'], calledout: 'nico'};
  t.S.tab = {pos: 2, gap: 5, leaderk: 'camille', wins: 1, streak: 1};
  t.S.rv.camille = {g: 32, r: 48, h2h: [2, 1]};
  const cb = A.k.sayBody('camille', 'Fast water today.', false);
  ok(cb.town === t.S.c && cb.race && cb.race.p === 1 && cb.race.band === 'win' && cb.race.pos === 2 && cb.rv && cb.rv.r === 48 && cb.rv.w === 2,
    'traveller gets current town plus compact race and rivalry context', JSON.stringify({town: cb.town, race: cb.race, rv: cb.rv}));
  if (r1) delete t.S.res[r1.id];
  t.S.tab = {};
  U.btn(/^Leave it there$/).click(); await settle();
  ok(t.S.sl !== sl0 || t.S.dn !== A.t.S.dn - 1, 'leaving after live lines spends the slot, as a chat does', `${sl0} -> ${t.S.sl}`);

  // ---------- clamps ----------
  const sl1 = t.S.sl;
  t.S.said = null; const q = t.pp('marlo'); q.b = 40; q.t = 50;
  sv.talk = () => ({status: 200, json: {say: 'Ha.', bond: 99, trust: -99, mood: 'furious', note: ''}});
  A.k.SAY.v = null; U.shut(); A.k.sayOpen('marlo');
  await say(A, 'marlo', 'one');
  ok(q.b === 44 && q.t === 42 && q.mood !== 'furious', 'a line lifts bond by 4 at most and drops trust by 8 at most, and an unknown mood is ignored', `${q.b} ${q.t} ${q.mood}`);
  await say(A, 'marlo', 'two');
  ok(q.b === 46 && q.t === 34, 'a day of talk lifts one person by 6 at most, and what it costs is never capped', `${q.b} ${q.t}`);
  ok(!!t.lockOf('marlo') && !U.input() && /done talking to you/.test(U.text()) && U.labels().join() === 'Go on',
    'at a day\'s losses of trust 16 Marlo walks out: locked, the box gone, one panel to leave by', U.text() + ' | ' + U.labels().join(' | '));
  ok(A.k.sayLeft('marlo') === 0, 'and takes no more lines');

  // ---------- a hostile reply ----------
  sv.talk = () => ({status: 200, json: {say: '<img src=x onerror="window.__pwn=1"><b>bold</b>', bond: 0, trust: 0, mood: 'flat', note: '<script>x</script>'}});
  const q2 = t.pp('yoyi'); A.k.SAY.v = null; U.shut(); A.k.sayOpen('yoyi');
  await say(A, 'yoyi', 'hello');
  ok(!A.R.querySelector('#sheet img') && !A.R.querySelector('#sheet .words b + b') && /<img src=x/.test(U.text()) && !A.w.__pwn,
    'a hostile reply is shown as text: no element is made from it', U.html().slice(0, 200));
  ok(!/[<>]/.test(q2.mem[0] || '') && A.R.innerHTML.indexOf('<script>x') < 0, 'its note is kept without markup', JSON.stringify(q2.mem));

  // ---------- caps ----------
  sv.talk = () => ({status: 200, json: {say: 'Mm.', bond: 0, trust: 0, mood: 'flat', note: ''}});
  A.k.SAY.v = null; t.S.said = null; U.shut(); A.k.sayOpen('reese');
  for (let i = 0; i < 6; i++) await say(A, 'reese', 'line ' + i);
  ok(!U.input() && /has said enough/.test(U.text()), 'a visit takes six lines, then the box is gone', U.text());
  A.k.SAY.v = null; t.S.said = {dn: t.S.dn, n: 0, pp: {vale: {n: 10, b: 0, t: 0}}}; U.shut(); A.k.sayOpen('vale');
  ok(!U.input(), 'one person takes ten lines a day');
  A.k.SAY.v = null; t.S.said = {dn: t.S.dn, n: 30, pp: {}}; U.shut(); A.k.sayOpen('sunny');
  ok(!U.input(), 'a day takes thirty lines in all');
  t.S.said = {dn: t.S.dn - 1, n: 30, pp: {}}; A.k.SAY.v = null; U.shut(); A.k.sayOpen('sunny');
  ok(!!U.input(), 'the next day starts again');

  // ---------- spark & the young ----------
  const pSp = t.pp('ari'); const sp0 = pSp.sp || 0;
  t.S.said = null; A.k.SAY.v = null; U.shut(); A.k.sayOpen('ari');
  sv.talk = () => ({status: 200, json: {say: 'Hold that thought.', bond: 1, trust: 0, spark: 9, mood: 'up', note: ''}});
  await say(A, 'ari', 'You stole the show tonight');
  ok(pSp.sp > sp0 && pSp.sp <= sp0 + 6, 'live lines apply clamped spark for romanceable adults', `${sp0} -> ${pSp.sp}`);
  await say(A, 'ari', 'Still thinking about earlier');
  await say(A, 'ari', 'Third flirty line');
  ok(t.S.said.pp.ari.sp <= 6, 'live lines cap per-person daily spark delta at 6', JSON.stringify(t.S.said.pp.ari));

  const n0 = talkCalls(sv).length;
  const rSp0 = t.pp('ronny').sp || 0;
  sv.talk = () => ({status: 200, json: {say: 'Cool run.', bond: 1, trust: 0, spark: 3, mood: 'up', note: ''}});
  A.k.SAY.v = null; t.S.said = null; U.shut(); A.k.sayOpen('ronny');
  await say(A, 'ronny', 'you look great');
  const yb = talkCalls(sv)[n0] && talkCalls(sv)[n0].body;
  ok(yb && yb.who === 'ronny' && !('state' in yb) && !('spark' in yb) && !('jl' in yb) && (t.pp('ronny').sp || 0) === rSp0, 'for a young person no romance field is sent and spark is never applied', JSON.stringify(yb));

  // ---------- the crisis message ----------
  sv.talk = () => ({status: 200, json: {crisis: true, say: 'Stepping out of the game for a second. Call or text 988.', bond: 0, trust: 0, mood: 'flat', note: ''}});
  const q3 = t.pp('dalia'), b3 = q3.b; A.k.SAY.v = null; U.shut(); A.k.sayOpen('dalia');
  await say(A, 'dalia', 'something');
  ok(/out of the game/i.test(U.text()) && /988/.test(U.text()) && q3.b === b3, 'the crisis message is shown as itself, out of character, and moves nothing');
  U.shut();

  // ---------- 429, off, offline ----------
  sv.talk = () => ({status: 429, json: {}});
  A.k.SAY.v = null; A.k.sayOpen('jali');
  await say(A, 'jali', 'hi');
  ok(/Too many lines/.test(U.text()) && U.labels().includes('Back to written choices') && A.t.HOOK.talk === null, 'a 429 falls back to the written choices and rests live lines', U.text());
  U.btn(/Back to written choices/).click();
  ok(U.open() && !U.labels().includes('Say something in your own words') && U.labels().includes('Leave'), 'the written menu comes back, without the live option', U.labels().join(' | '));
  U.shut();
  const now0 = A.k.SAY.now; A.k.SAY.now = () => now0() + 61000;
  ok(typeof A.t.HOOK.talk === 'function', 'a minute later it is offered again');
  A.k.SAY.now = now0; A.k.SAY.until = 0;
  sv.talk = () => ({status: 503, json: {error: 'off'}});
  A.k.SAY.v = null; A.k.sayOpen('jali');
  await say(A, 'jali', 'hi');
  ok(/switched off/.test(U.text()) && A.t.HOOK.talk === null, 'switched off on the server (503): the fallback, and no live option for the session', U.text());
  U.shut();
  A.k.SAY.off = 0; A.setOffline(true);
  ok(A.t.HOOK.talk === null, 'offline: no live option');
  const n1 = sv.calls.length; t.talkTo('ari');
  ok(!U.labels().includes('Say something in your own words') && sv.calls.length === n1, 'offline, a conversation is the written choices only, and nothing is sent', U.labels().join(' | '));
  U.shut(); A.setOffline(false);
  sv.talk = () => { throw new Error('network'); };
  A.k.SAY.v = null; A.k.sayOpen('jali');
  await say(A, 'jali', 'hi');
  ok(/unavailable/.test(U.text()) && typeof A.t.HOOK.talk === 'function', 'a failed call falls back without turning live lines off', U.text());
  ok(!A.errors.length, 'no page errors in the talk checks', A.errors.join(' | '));
}

// ---------- the cloud ----------
const madeSave = (dn, extra = {}) => JSON.stringify({v: 1, made: 1, dn, ...extra});
{
  // first save from a phone
  const sv = server(), A = await page({sv, saved: {'holeshot.pro.season': '{"r":2}', 'tour.photo': '1', 'holeshot.o8.pace': '0.5', other: 'x'}});
  const t = season(A), k = A.k;
  ok(lifeCalls(sv, 'GET').length === 1 && k.CLOUD.rev === 0, 'a first visit reads the cloud (revision 0)');
  await k.cloudFlush();
  const put = lifeCalls(sv, 'PUT')[0];
  ok(put && put.body.revision === 0 && Object.keys(put.body.snapshot).sort().join(',') === 'holeshot.pro.season,tour1', 'a PUT carries tour1 and holeshot.pro.* only', put && Object.keys(put.body.snapshot).join(','));
  ok(sv.life.revision === 1 && A.w.localStorage.getItem('tour.cloud.rev') === '1' && k.CLOUD.st === 'saved', 'the server\'s revision is kept');
  await k.cloudFlush();
  ok(lifeCalls(sv, 'PUT').length === 1, 'nothing changed, nothing sent');
  t.S.cash += 5; t.save(); await k.cloudFlush();
  ok(lifeCalls(sv, 'PUT').length === 2 && lifeCalls(sv, 'PUT')[1].body.revision === 1 && sv.life.revision === 2, 'a change goes up on the revision it was built on');
  // the You card
  A.t.S.tab = A.t.S.tab || {};
  const card = k.cloudCard();
  ok(/Cloud backup/.test(card) && /Saved/.test(card) && /data-cloud="sw"/.test(card), 'You has a Cloud backup card with its switch and state');
  // 409: another copy saved since
  sv.life = {revision: 7, snapshot: {tour1: madeSave(30), 'holeshot.pro.season': '{"r":5}'}};
  t.S.cash += 5; t.save(); await k.cloudFlush();
  ok(k.CLOUD.st === 'conflict' && k.CLOUD.remote && k.CLOUD.remote.rev === 7, 'a 409 stops the backup and keeps the saved copy to choose from', k.CLOUD.st);
  ok(/Use the saved copy/.test(k.cloudCard()) && /Keep this one/.test(k.cloudCard()), 'You asks which to keep');
  const nPut = lifeCalls(sv, 'PUT').length; t.S.cash += 1; t.save(); await k.cloudFlush();
  ok(lifeCalls(sv, 'PUT').length === nPut, 'while it waits for the answer nothing is sent');
  k.cloudKeepMine(); await settle();
  const last = lifeCalls(sv, 'PUT').pop();
  ok(last.body.revision === 7 && sv.life.revision === 8 && JSON.parse(sv.life.snapshot.tour1).dn === t.S.dn, '"Keep this one" sends this browser\'s season over the saved one');
  // and the other answer
  sv.life = {revision: 9, snapshot: {tour1: madeSave(31), 'holeshot.pro.x': '1'}};
  t.S.cash += 1; t.save(); await k.cloudFlush();
  k.cloudUseSaved();
  ok(A.w.__reloads === 1 && JSON.parse(A.w.localStorage.getItem('tour1')).dn === 31 && A.w.localStorage.getItem('holeshot.pro.x') === '1' &&
    A.w.localStorage.getItem('holeshot.pro.season') === null && A.w.localStorage.getItem('tour.photo') === '1' && A.w.localStorage.getItem('tour.cloud.rev') === '9',
    '"Use the saved copy" puts it in place of this browser\'s keys (others untouched) and reloads');
  ok(!A.errors.length, 'no page errors in the cloud checks', A.errors.join(' | '));
}
{
  // a lost browser: the saved season comes back by itself
  const sv = server(); sv.life = {revision: 4, snapshot: {tour1: madeSave(12), 'holeshot.pro.season': '{"r":3}'}};
  const A = await page({sv});
  ok(A.w.__reloads === 1 && JSON.parse(A.w.localStorage.getItem('tour1')).dn === 12 && A.w.localStorage.getItem('tour.cloud.rev') === '4',
    'a browser with no season gets the saved one back and reloads');
  // a conflict found at start
  const sv2 = server(); sv2.life = {revision: 6, snapshot: {tour1: madeSave(20)}};
  const B = await page({sv: sv2, saved: {tour1: madeSave(15), 'tour.cloud.rev': '3'}});
  ok(B.w.__reloads === 0 && B.k.CLOUD.st === 'conflict' && JSON.parse(B.w.localStorage.getItem('tour1')).dn !== 20, 'a season here and a later one saved elsewhere: nothing is overwritten, You asks');
  // same revision: just carries on
  const sv3 = server(); sv3.life = {revision: 3, snapshot: {tour1: madeSave(15)}};
  const C = await page({sv: sv3, saved: {tour1: madeSave(15), 'tour.cloud.rev': '3'}});
  ok(C.k.CLOUD.st !== 'conflict' && C.k.CLOUD.rev >= 3 && C.w.__reloads === 0, 'the revision this browser last saw: no question, and it carries on saving', C.k.CLOUD.st + ' ' + C.k.CLOUD.rev);
  // offline, no route, switched off
  const sv4 = server(), D = await page({sv: sv4, offline: true});
  ok(sv4.calls.filter(c => c.url.startsWith('/api/')).length === 0, 'offline: the cloud is not asked');
  D.setOffline(false); D.w.dispatchEvent(new D.w.Event('online')); await settle(20);
  ok(lifeCalls(sv4, 'GET').length === 1, 'back online, it connects');
  const sv5 = server(); sv5.lifeStatus = 404; const E = await page({sv: sv5}); season(E); await E.k.cloudFlush();
  ok(E.k.CLOUD.stop && lifeCalls(sv5).length === 1 && /Not on this site/.test(E.k.cloudCard()), 'no route here (404): it stops for the session');
  const sv6 = server(), F = await page({sv: sv6, saved: {'tour.cloud': '0'}}); season(F); await F.k.cloudFlush();
  ok(lifeCalls(sv6).length === 0 && /Off/.test(F.k.cloudCard()), 'switched off on You: nothing is sent');
}

for (const w of pages) w.close();
rmSync(TMP, {recursive: true, force: true});
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
