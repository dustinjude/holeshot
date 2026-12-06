// The consequence spine (src/tour/gossip.js, src/tour/conseq.js): what the town knows and how word travels, people who
// stop speaking to you and the ways back, places closed to you, timed demands, factions, people's own clocks, schedule
// overrides and collisions, the vocabulary the packs get for all of it, and that none of it can stop the story. Played
// on the checker's fixture in jsdom, like tests/kernel.mjs and tests/api.mjs, whose page set-up this file shares. Each
// section starts its own season, so nothing one section does reaches the next. One line per check; exits 1 on any failure.
//   node tests/conseq.mjs
import {readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname, relative} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';
import {check} from '../tools/pack-check.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'conseq-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); };
const J = x => JSON.stringify(x);

// The fixture, compiled as the build compiles the real packs.
const OPTS = {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]};
const {packv} = compile({dir: join(ROOT, 'tests/packs-fixture/good'), out: join(TMP, 'packs'), lib: join(TMP, 'lib'), checkOpts: OPTS});
// js/tour.js, assembled as build.mjs assembles it.
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
src = src.replace('/*@packv*/null', () => JSON.stringify(packv));
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;

// A page with the story in it. saved carries localStorage over from an earlier page (the reload).
async function page(saved = {}) {
  const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, errors = [];
  w.addEventListener('error', e => errors.push(String(e.error || e.message)));
  for (const [k, v] of Object.entries(saved)) w.localStorage.setItem(k, v);
  w.HS = {city(on) { w.CITYON = on; }, wallet() {}, info: () => ({}), open() {}, skip() {}};
  w.__tourTest = 1;
  w.fetch = async u => {
    const f = join(TMP, String(u).replace(/\?.*$/, ''));
    if (!existsSync(f)) return {ok: false, status: 404, json: async () => ({})};
    return {ok: true, status: 200, json: async () => JSON.parse(readFileSync(f, 'utf8'))};
  };
  // The engine's own dice are held still, so every outcome here is the spine's, which has none.
  w.Math.random = () => 0.42;
  try { w.eval(src); } catch (e) { errors.push(String(e)); }
  const R = w.document.getElementById('tour').shadowRoot;
  return {w, R, t: w.CITY.t, api: w.CITY.api, errors};
}
const settle = async (k = 6) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };

// People for the tests, added as a pack of their own. Each travels with you, so each is in town wherever the test is.
const row = at => [[at, 0, 48, {}]];
const who = (name, o = {}) => Object.assign({n: name, full: name, age: 40, g: 'she', trav: true, sched: row('dock')}, o);
const ZZ = {
  zwit: who('Wit', {sched: row('club')}),
  zann: who('Ann', {ties: {marin: 2}}),
  zstr: who('Stranger'),
  zal: who('Al', {allyOf: ['marin']}),
  zfoe: who('Foe', {rivalOf: ['marin']}),
  zcla: who('Clara', {age: 30, rom: 1, style: 'secure'}),
  zriv: who('Riv', {age: 29, tour: true, ri: 11}),
  zven: who('Ven', {venue: 'club', sched: row('club')}),
  zshr: who('Shy', {shield: ['romance']}),
  zshc: who('Clean', {shield: ['crime']}),
  zdeal: who('Deal', {dealbreaker: ['begging', 'snitching']}),
  zgate: who('Gate', {gate: {stat: 'wins', min: 1, refusal: 'Win something first.'}}),
  boyd: who('Boyd', {g: 'he'}), hap: who('Hap', {g: 'he'}), vos: who('Vos', {g: 'he'}), rory: who('Rory', {g: 'he'}),
  vale: who('Vale'), yanet: who('Yanet'),
};

// A season played to its first free slot (L0, day one, Evening), with the test people loaded and met as asked.
async function start(meet = [], saved) {
  const A = await page(saved);
  A.R.getElementById('adult').click(); await settle();
  if (!saved) A.R.getElementById('begin').click();
  const {t, api} = A;
  // Scenes are closed by taking the first choice that can be taken, or one whose label matches.
  A.close = re => { let g = 40; while (g-- && api.hasNext()) api.next(); const s = api.scene(); if (!s) return false;
    const i = re ? s.choices.findIndex(c => re.test(c.label)) : s.choices.findIndex(c => !c.disabled); if (i < 0) throw new Error(`no choice ${re} in "${s.title}": ${s.choices.map(c => c.label).join(' | ')}`);
    return api.pickChoice(i); };
  A.closeAll = () => { let g = 40; const seen = []; while (g-- && api.scene()) { seen.push(api.scene().title); A.close(); } return seen; };
  A.title = () => api.scene() ? api.scene().title : '';
  A.labels = () => { let g = 40; while (g-- && api.hasNext()) api.next(); return api.scene() ? api.scene().choices.map(c => c.label) : []; };
  // A change made the way a tap makes it; one free slot passing (resting), with whatever comes up left open.
  A.tap = fn => t.did1(fn);
  A.rest = (k = 1) => { for (let i = 0; i < k; i++) { A.closeAll(); A.tap(() => t.rest()); } };
  // A day and slot set by hand, for checks that need weeks to pass: the hook runs as it would at that slot's start.
  A.tick = () => A.tap(() => t.conseqTick());
  // Closes whatever is open until a scene with this title is; true if one is. And to the first free slot of day two
  // (Afternoon: the Morning has a fixed beat), from where a section has three free slots in a row and more after.
  A.until = re => { let g = 20; while (g-- && api.scene() && !re.test(A.title())) A.close(); return !!api.scene(); };
  A.day2 = () => { A.rest(2); A.closeAll(); };
  if (!saved) A.closeAll();
  if (meet.length) { t.packAdd('zz', {people: ZZ, lines: {}}); A.tap(() => t.fxDo(null, {meet})); }
  return A;
}
const at = t => `${t.S.leg} wd${t.wdNow()} ${t.slotId(t.S.sl)}`;
const fact = (t, tag, target) => t.S.rumors.find(f => f.tag === tag && (target === undefined || f.target === target) && !f.dead);

// ---------- an old save ----------
{
  const A = await start();
  ok(at(A.t) === 'L0 wd1 e' && !A.api.scene(), 'a season reaches its first free slot', at(A.t));
  A.t.save();
  const old = JSON.parse(A.w.localStorage.getItem('tour1'));
  for (const k of ['rumors', 'faction', 'bans', 'cq']) delete old[k];
  for (const k in old.pp) for (const f of ['lockUntil', 'banned', 'lockWhy', 'amend', 'lockN', 'shut', 'rx', 'coldDn', 'jlAt']) delete old.pp[k][f];
  const B = await start([], {'tour1': J(old), 'tour.adult': '1'});
  const s = B.t.S;
  ok(B.errors.length === 0 && s.made === 1 && Array.isArray(s.rumors) && s.rumors.length === 0 && s.faction === '' && J(s.bans) === '{}',
    'a save from before the spine loads, with the new fields empty', B.errors.join(' | ') + J([s.rumors, s.faction, s.bans]));
  const before = J(s);
  const ws = B.api.worldState(), got = [B.api.rumors(), B.api.ultimatums(), B.api.lockouts(), B.api.districts()];
  ok(ws.faction === null && ws.heatBars === 0 && ws.wantedDesc === null && ws.activeGate === null && J(ws.lockedDistricts) === '[]' && ws.endingReady === false
    && J(got[0]) === '[]' && J(got[1]) === '[]' && J(got[2]) === '{}' && got[3].length === 4, 'the getters give defaults on it', J(ws) + J(got));
  ok(J(B.t.S) === before, 'and reading them writes nothing to the save');
  ok(B.t.lockOf('marin') === null && B.t.banAt('club') === null && B.t.HOOK.rumorSay('marin').length === 0 && B.t.HOOK.amends('marin').length === 0, 'nobody is locked, nowhere is closed, nobody has heard anything');
  B.rest(2);
  ok(B.errors.length === 0 && B.t.S.cq && B.t.S.cq.d0 === s.dn - (at(B.t).includes('wd2') ? 1 : 0), 'the spine starts its own corner of the save on the first slot it sees', J(B.t.S.cq) + B.errors.join(' | '));
}

// ---------- lockouts ----------
{
  const A = await start(['zann', 'zal', 'zstr']), {t, api} = A, S = () => t.S, p = t.pp('marin');
  p.b = 30; p.t = 50; p.mood = 'up';
  ok(t.lockSet('nobody') === false && t.lockSet('zriv') === false, 'only someone loaded and met can be locked');
  A.tap(() => t.lockSet('marin'));
  const d0 = S().dn;
  ok(p.lockUntil === d0 + 2 && p.mood === 'cold' && p.coldDn === d0 && p.b === 26 && p.t === 46 && p.lockN === 1, 'a lockout: two days, cold, bond and trust down four', J([p.lockUntil, p.mood, p.b, p.t]));
  ok(J(api.lockouts()) === J({marin: {untilDay: d0 + 2, reason: 'walkout', banned: false, amend: null}}), 'lockouts() names it', J(api.lockouts()));
  ok(!!fact(t, 'walkout', 'marin') && fact(t, 'walkout', 'marin').actor === 'marin', 'and the town has a fact of it');
  ok(t.whenOk('marin', {locked: true}) && t.whenOk('marin', {banned: false}) && !t.whenOk('zann', {locked: true}), 'the locked and banned conditions read it');
  ok(t.HOOK.amends('marin').length === 0, 'on the day itself there is no way back yet');
  A.rest(1);
  ok(fact(t, 'walkout', 'marin').knownBy.includes('zal') && t.pp('zal').t === 46 && t.pp('zstr').t === 50, 'one slot on, their ally has heard and trusts you four less; a stranger does not care', J([fact(t, 'walkout', 'marin').knownBy, t.pp('zal').t]));
  A.rest(1);
  ok(S().dn === d0 + 1 && p.mood === 'cold' && !!t.lockOf('marin') && t.pp('zal').t === 46, 'the next morning they are still cold and still locked, and the ally\'s price was paid once', at(t) + ' ' + p.mood);
  A.closeAll();
  // From here the days are moved by hand and the hook run as it would at that slot, so the short home leg is not outrun.
  let am = t.HOOK.amends('marin');
  ok(am.length === 1 && am[0][0] === 'Own it out loud', 'from the next day a timed lock can be owned out loud', am.map(x => x[0]).join(' | '));
  // waiting it out
  A.closeAll(); S().dn = d0 + 2; A.tick();
  ok(t.lockOf('marin') === null && p.lockUntil == null && p.mood === 'down' && J(api.lockouts()) === '{}', 'served, the lock ends and the cold thaws to down', J([p.lockUntil, p.mood]));
  // a second lockout is longer, and the apology lifts it
  A.tap(() => t.lockSet('marin'));
  ok(p.lockUntil === S().dn + 3 && p.lockN === 2, 'a second lockout lasts a day longer', J([p.lockUntil, S().dn]));
  S().dn++; A.tick();
  const fol0 = S().fol, mood0 = S().mood, t0 = p.t;
  am = t.HOOK.amends('marin', true);
  A.tap(() => am.find(x => x[0] === 'Own it out loud')[1]());
  ok(t.lockOf('marin') === null && S().fol === fol0 - Math.round(fol0 * .03) && S().mood === mood0 - 5 && p.t === t0 + 4 && p.mood === 'down',
    'the apology lifts it: followers down 3%, your mood down 5, their trust up 4', J([S().fol, fol0, S().mood, mood0, p.t, t0]));
  ok(api.rumors().some(f => f.tag === 'apology' && f.target === 'marin') && A.title() === 'Marin', 'the Feed sees the apology, and one panel says it landed', J(api.rumors()));
  A.closeAll();
  // a "done with you" chat had while locked is the apology
  A.tap(() => t.lockSet('marin', {days: 2}));
  p.cs.push('marin_c_back'); A.tick();
  ok(t.lockOf('marin') === null, 'a "done with you" chat had while locked counts as the apology');
  // a ban
  S().cash = 5000; p.t = 50; p.lockN = 0;
  A.tap(() => t.lockSet('marin', {ban: 1}));
  ok(p.banned === 1 && J(api.lockouts().marin) === J({untilDay: null, reason: 'ban', banned: true, amend: {pay: 1500}}), 'a ban has no end day and a price', J(api.lockouts()));
  S().dn += 10; A.tick();
  ok(!!t.lockOf('marin') && p.mood === 'cold', 'a ban outlives waiting');
  S().dn -= 10;
  am = t.HOOK.amends('marin', true);
  ok(am.length === 1 && /^Pay Marin \$1,500$/.test(am[0][0]) && !am[0][2], 'by phone the way back is paying', am.map(x => x[0]).join(' | '));
  S().cash = 100;
  ok(t.HOOK.amends('marin', true)[0][2] === true, 'which is disabled without the money');
  S().cash = 5000; A.tap(() => t.HOOK.amends('marin', true)[0][1]());
  ok(t.lockOf('marin') === null && S().cash === 3500 && p.banned === 0, 'paid, the ban is lifted', J([S().cash, p.banned]));
  A.closeAll();
  // other ways back
  A.tap(() => t.lockSet('marin', {ban: 1, amend: {race: 1}}));
  ok(t.HOOK.amends('marin').some(x => x[0] === 'Settle it on the water') && !t.HOOK.amends('marin', true).length, 'a race is offered in person, never by phone');
  A.tap(() => t.HOOK.onGrudge('marin', false));
  ok(!!t.lockOf('marin'), 'losing the race lifts nothing');
  A.tap(() => t.HOOK.onGrudge('marin', true));
  ok(t.lockOf('marin') === null, 'winning it lifts the lock');
  A.tap(() => t.lockSet('marin', {days: 2, amend: {ditch: 'zann'}}));
  A.tap(() => t.HOOK.amends('marin').find(x => x[0] === 'Cut Ann loose')[1]());
  ok(t.lockOf('marin') === null && !!t.lockOf('zann') && t.pp('zann').lockUntil === S().dn + 3, 'cutting someone loose lifts it and locks them for three days', J(api.lockouts()));
  A.closeAll();
  A.tap(() => t.lockSet('marin', {ban: 1, amend: 'none'}));
  ok(t.HOOK.amends('marin').length === 0 && api.lockouts().marin.amend === 'none', 'amend "none" offers no way back by a menu');
  A.tap(() => t.lockLift('marin'));
  // a partner who bans you is on a break, and love's clocks wait while they are not speaking to you
  const k3 = A.w.__k3;
  A.tap(() => { k3.setSt('marin', 3); p.cx = S().dn - 6; t.lockSet('marin', {days: 2}); t.conseqTick(); });
  S().pend = S().pend.filter(e => !/^nag/.test(e)); t.DAY_HOOKS.find(h => h.name === 'contact').f();
  ok(p.cx === S().dn && !S().pend.some(e => /^nag:marin/.test(e)), 'a locked partner does not nag: the contact clock waits', J(S().pend));
  A.tap(() => { t.lockLift('marin'); t.lockSet('marin', {ban: 1}); });
  p.cx = S().dn - 12; S().pend = []; t.DAY_HOOKS.find(h => h.name === 'contact').f();
  ok(p.st === 8 && !S().pend.some(e => /^(nag|end):marin/.test(e)), 'a partner who bans you is on a break, and never nags or ends it by the clock', p.st + J(S().pend));
  ok(A.errors.length === 0, 'no page errors (lockouts)', A.errors.join(' | '));
}

// ---------- gossip ----------
{
  const A = await start(['zann', 'zstr', 'zwit', 'zcla', 'zshr', 'zshc', 'zal']), {t, api} = A, S = () => t.S, k3 = A.w.__k3;
  // a public fact
  A.tap(() => t.fxDo('marin', {rumor: 'brawl'}));
  let f = fact(t, 'brawl');
  ok(f && f.target === 'marin' && !f.secret && J(f.knownBy) === '["marin"]' && f.where === 'mia:' + S().at, 'a rumor effect logs a public fact about the owner, known to them', J(f));
  ok(api.rumors()[0].id === f.id && api.rumors()[0].text.length > 0 && t.whenOk(null, {rumor: 'brawl'}) && t.whenOk(null, {rumor: {tag: 'brawl', target: 'marin', leaked: true}}) && !t.whenOk(null, {rumor: 'none'}),
    'rumors() and the rumor condition see it', J(api.rumors()));
  A.rest(1);
  ok(f.knownBy.includes('zann') && !f.knownBy.includes('zstr') && t.whenOk('zann', {heard: 'brawl'}) && !t.whenOk('zstr', {heard: 'brawl'}), 'one slot on, someone tied to a knower has heard; a stranger has not', J(f.knownBy));
  A.rest(4);
  ok(!f.knownBy.includes('zstr') && !f.knownBy.includes('zwit'), 'and a stranger never does, however long it runs', J(f.knownBy));
  A.closeAll();
  A.tap(() => t.fxDo('marin', {rumor: {tag: 'onfeed', feed: true}}));
  A.rest(1); const f2 = fact(t, 'onfeed');
  ok(!f2.knownBy.includes('zstr'), 'a feed fact has not reached a stranger after one slot');
  A.rest(1);
  ok(f2.knownBy.includes('zstr') && f2.knownBy.includes('zwit'), 'after two it has reached everyone you have met', J(f2.knownBy));
  // a secret with no witness
  A.closeAll(); S().rumors.length = 0; S().sec.length = 0;
  A.tap(() => t.fxDo('marin', {secret: ['*', 30, 'love']}));
  f = fact(t, 'kiss', 'marin');
  ok(f && f.secret === 1 && f.sec === 1 && f.witness === null && S().sec[0].fid === f.id && api.rumors().length === 0, 'a love secret made outside a scene has no witness, and rumors() does not show it', J(f));
  A.rest(4);
  ok(!f.leaked && J(f.knownBy) === '["marin"]', 'no witness, no spread', J(f));
  ok(A.errors.length === 0, 'no page errors (gossip, public)', A.errors.join(' | '));
}
{
  // witnesses: the secret is made by a choice in a scene, so the panel's people saw it
  const A = await start(['zann', 'zwit', 'zcla']), {t, api} = A, S = () => t.S, k3 = A.w.__k3;
  const beat = (id, whoList, fx) => ({id, k: 'marin', title: 'A corner', scene: [{bg: 'club', who: whoList, cap: 'Close.'}], ch: [{t: 'Lean in', fx}, {t: 'Leave it', fx: {}}]});
  t.LN.zwit = {beats: [beat('zz_kiss1', [['marin', 'up'], ['zwit', 'flat']], {secret: ['*', 30, 'love']}),
    beat('zz_kiss2', [['marin', 'up'], ['zwit', 'flat']], {secret: ['*', 30, 'love']}),
    beat('zz_kiss3', [['marin', 'up'], ['zcla', 'flat']], {secret: ['zcla', 30, 'love']})]};
  t.packAdd('zz', {people: ZZ, lines: {zwit: t.LN.zwit}});
  A.tap(() => { k3.setSt('zcla', 3); t.pp('zcla').cx = S().dn; });
  ok(k3.claimsK().includes('zcla'), 'Clara has a claim on you');
  A.day2();
  ok(at(t) === 'L0 wd2 a' && !api.scene(), 'day two, Afternoon: three free slots ahead', at(t));
  const pend0 = () => S().pend.filter(e => /^conf/.test(e));
  api.playBeat('zz_kiss1'); A.close(/Lean in/);
  let f = fact(t, 'kiss', 'marin');
  ok(f && f.witness === 'zwit' && f.knownBy.includes('zwit') && !f.knownBy.includes('zann') && t.now() === f.at0 + 1,
    'a secret made in a scene is witnessed by who the panel showed, never by who else is at the place', J(f));
  ok(!f.leaked && !pend0().length && !api.scene(), 'one slot on (the scene\'s own) the witness has said nothing', J(f));
  const press0 = S().press.length;
  A.tap(() => t.rest());
  ok(f.leaked === 1 && f.via === 'witness' && S().sec[0].out == null && !pend0().length && !/Clara/.test(A.title()), 'two slots on the witness talks: word of mouth, with nothing marked out', J([f.leaked, f.via, S().sec[0]]));
  A.closeAll(); A.tap(() => t.rest());
  ok(A.until(/Clara/) && f.knownBy.includes('zcla') && J(f.cf) === '["zcla"]', 'a slot later the one with a claim has heard, and confronts you', A.title() + J(f));
  ok(S().press.length === press0, 'and no press came of it');
  A.close(/Walk out/); A.closeAll();
  A.tap(() => t.rest()); const again = A.until(/Clara/); A.closeAll();
  ok(!again && J(f.cf) === '["zcla"]' && !pend0().length, 'and confronts once');
  // a witness who trusts you covers
  S().rumors.length = 0; S().sec.length = 0;
  Object.assign(t.pp('zwit'), {t: 60, b: 35});
  api.playBeat('zz_kiss2'); A.close(/Lean in/); A.closeAll();
  f = fact(t, 'kiss', 'marin');
  A.rest(3);
  ok(f.witness === 'zwit' && !f.leaked && !f.knownBy.includes('zcla'), 'a witness at trust 60 and bond 35 covers for you', J(f));
  A.closeAll(); t.pp('zwit').t = 10; A.tick();
  ok(f.leaked === 1, 'until they are done with you');
  A.closeAll();
  // a witness the secret is kept from
  S().rumors.length = 0; S().sec.length = 0; A.closeAll();
  api.playBeat('zz_kiss3'); A.close(/Lean in/);
  f = fact(t, 'kiss', 'marin');
  ok(f.witness === 'zcla' && J(f.cf) === '["zcla"]' && /Clara/.test(A.title()), 'a witness the secret is kept from confronts you at once', A.title() + J(f));
  A.close(/Walk out/); A.closeAll();
  A.rest(2); A.closeAll();
  ok(!f.leaked, 'and is no gossip: it goes no further by them');
  ok(A.errors.length === 0, 'no page errors (gossip, witnesses)', A.errors.join(' | '));
}
{
  // a posted clip, a lie that holds, what people bring up, and the caps
  const A = await start(['zann', 'zstr', 'zcla', 'zshr', 'zshc']), {t, api} = A, S = () => t.S, k3 = A.w.__k3;
  A.day2();
  A.tap(() => { k3.setSt('zcla', 3); t.pp('zcla').cx = S().dn; t.pp('zcla').t = 50; });
  A.tap(() => t.fxDo('marin', {secret: ['*', 30, 'love']}));
  let f = fact(t, 'kiss', 'marin');
  A.tap(() => { t.fxDo(null, {clip: [3, 'The two of you', 0, 'marin']}); t.fxDo(null, {post: true}); });
  ok(S().clips[0].posted != null && S().clips[0].pabs === t.now() && !!fact(t, 'clip', 'marin'), 'a posted clip with someone in shot is a fact, and keeps the slot it went up');
  A.tap(() => t.rest());
  ok(A.until(/Clara/) && f.leaked === 1 && f.via === 'clip' && S().sec[0].out === 1 && S().sec[0].via === 'clip', 'a clip of them posted since the secret leaks it, through love\'s own leak and confrontation', A.title() + J([f.leaked, f.via, S().sec[0]]));
  ok(J(f.cf) === '["zcla"]', 'whom love confronts, the bus does not confront again');
  A.close(/^Lie$/);
  ok(S().sec[0].out === 0 && !S().sec[0].done, 'the lie holds (the dice are held still)');
  A.closeAll(); A.tap(() => t.rest());
  ok(f.leaked === 0 && f.via === null && !f.dead && !A.until(/Clara/), 'a lie that held makes the fact a secret again, and the same clip does not undo it', J(f));
  A.closeAll();
  A.tap(() => t.fxDo('zcla', {reveal: true}));
  A.closeAll(); A.tick();
  ok(f.dead === 1, 'a confession ends the fact');
  // what people bring up
  A.closeAll(); S().rumors.length = 0;
  A.tap(() => { for (const tag of ['win', 'heat', 'sponsor']) t.rumorLog({tag}).knownBy.push('zann'); });
  const said = t.HOOK.rumorSay('zann');
  ok(said.length === 2 && said[0] === "Heard you took it. Don't get comfortable." && said[1] === "Patrol's asking about a ski like yours.", 'someone who has heard brings up the two that matter most', J(said));
  ok(J(t.HOOK.rumorSay('zann')) === '["New money on your hull, I hear."]' && t.HOOK.rumorSay('zann').length === 0, 'then the rest, then nothing: each is said once');
  A.tap(() => { t.rumorLog({tag: 'kiss', target: 'marin'}).knownBy.push('zshr', 'zcla', 'marin'); fact(t, 'heat').knownBy.push('zshc'); });
  ok(t.HOOK.rumorSay('zshr').length === 0 && t.HOOK.rumorSay('zshc').length === 0, 'someone shielded from romance never brings up romance, nor someone shielded from crime the patrol');
  ok(J(t.HOOK.rumorSay('zcla')) === '["Marin. I had to hear it from someone else."]', 'someone with a claim says it their own way', J(fact(t, 'kiss')));
  ok(t.HOOK.rumorSay('marin').length === 0, 'and nobody brings up a fact about themselves');
  ok(t.rumorLog({tag: 'kiss', target: 'zstr'}) === null && t.rumorLog({tag: 'date', target: 'zshr'}) === null, 'a fact about romance is never logged about someone who cannot be romanced');
  // caps
  A.tap(() => { for (let i = 0; i < 50; i++) t.rumorLog({tag: 'tag' + i}); for (let i = 0; i < 50; i++) t.rumorSpread(null); });
  ok(S().rumors.length === 40 && S().press.length === 40 && /^Blind item/.test(S().press[0].x), 'forty facts and forty headlines at most', S().rumors.length + ' ' + S().press.length);
  S().dn += 21; A.tick();
  ok(S().rumors.every(x => x.dead) && api.rumors().length === 0, 'three weeks on a fact is dead');
  S().dn -= 21;
  // hush and spread
  S().rumors.length = 0; S().sec.length = 0;
  A.tap(() => { t.fxDo('marin', {rumor: {tag: 'whisper', secret: true}}); t.fxDo('marin', {spread: true}); });
  f = fact(t, 'whisper');
  ok(f.leaked === 1 && f.via === 'rumor', 'the spread effect lets a secret about the owner out');
  A.tap(() => t.fxDo('marin', {hush: true}));
  ok(f.dead === 1, 'and hush stops what is said about them');
  ok(A.errors.length === 0, 'no page errors (gossip, clips and lines)', A.errors.join(' | '));
}
{
  // where facts come from, and what they cost with third people
  const A = await start(['zann', 'zcla', 'zriv', 'rory', 'zfoe', 'vos']), {t, api} = A, S = () => t.S, k3 = A.w.__k3;
  A.tap(() => { k3.setSt('zcla', 3); t.pp('zcla').cx = S().dn; S().rv.zriv = {g: 10, r: 0, h2h: [0, 0]}; });
  const rt = t.pp('rory').t;
  A.tap(() => t.fxDo(null, {spon: 'vos'}));
  let f = fact(t, 'sponsor');
  ok(f && f.ref === 'vos' && f.feed === 1 && S().faction === '', 'signing a sponsor is news; with auto-commit off it picks no lane', J(f));
  A.rest(1);
  ok(S().rv.zriv.g === 16 && t.pp('rory').t === rt, 'one slot on a rival has heard: grudge up six', J([S().rv.zriv.g, t.pp('rory').t]));
  A.rest(1);
  ok(t.pp('rory').t === rt - 8, 'two slots on the Feed has told Rory: trust down eight', J([t.pp('rory').t, rt]));
  // a date in the open
  A.closeAll();
  const jl0 = t.pp('zcla').jl;
  A.tap(() => t.HOOK.onDate('marin'));
  f = fact(t, 'date', 'marin');
  ok(f && !f.secret, 'a date with someone not hidden is seen');
  A.rest(1);
  ok(t.pp('zcla').jl === jl0 + 12 * .7 && f.tri.includes('zcla'), 'the one with a claim hears, and is jealous (twelve, by her style)', J([t.pp('zcla').jl, jl0]));
  A.closeAll();
  A.tap(() => { t.pp('marin').hid = 1; S().rumors.length = 0; t.HOOK.onDate('marin'); k3.setSt('marin', 3); });
  ok(fact(t, 'date', 'marin').secret === 1 && fact(t, 'official', 'marin').secret === 1, 'hidden, a date and going official are secrets');
  A.tap(() => { t.pp('marin').hid = 0; S().rumors.length = 0; t.pp('zfoe').t = 50; k3.setSt('marin', 5); k3.setSt('marin', 4); });
  ok(!fact(t, 'official') && !!fact(t, 'split', 'marin'), 'a split after a claim is a fact; together to all in is not news twice');
  A.tap(() => { S().rumors.length = 0; k3.setSt('marin', 3); });
  ok(t.pp('zfoe').t === 50, 'their rival has not heard yet');
  A.tap(() => { fact(t, 'official', 'marin').at0 = t.now() - 1; t.conseqTick(); });
  ok(fact(t, 'official', 'marin').knownBy.includes('zfoe') && t.pp('zfoe').t === 44, 'a slot on they have, and going official with someone costs trust with that person\'s rivals', '' + t.pp('zfoe').t);
  // heat, debt and the weekend
  A.closeAll(); S().rumors.length = 0;
  A.tap(() => { t.fxDo(null, {heat: 5}); });
  ok(!fact(t, 'heat'), 'a little heat under two bars is not news');
  A.tap(() => { S().heat = 38; t.fxDo(null, {heat: 12}); });
  ok(!!fact(t, 'heat') && t.whenOk(null, {bars: 2}), 'ten or more, with two bars showing after it, has the patrol asking round');
  t.packAdd('zz', {people: ZZ, lines: {}});
  A.tap(() => t.fxDo(null, {debt: {boyd: 3000}}));
  f = fact(t, 'debt');
  ok(f && f.secret === 1 && S().faction === '', 'the first money owed to Boyd is a secret of its own');
  A.tap(() => t.fxDo(null, {debt: {boyd: 500}}));
  ok(S().rumors.filter(x => x.tag === 'debt').length === 1, 'more of it is not a second one');
  A.tap(() => { S().res[S().leg] = {done: 1, band: 'win', p: 1, ahead: ['zriv']}; t.conseqTick(); t.conseqTick(); });
  ok(S().rumors.filter(x => x.tag === 'win').length === 1 && fact(t, 'win').feed === 1 && S().cq.race === S().leg, 'the weekend\'s result is told once');
  ok(A.errors.length === 0, 'no page errors (gossip, sources)', A.errors.join(' | '));
}

// ---------- demands ----------
{
  const A = await start(['zann', 'zcla', 'zstr', 'boyd']), {t, api} = A, S = () => t.S, k3 = A.w.__k3, p = t.pp('marin');
  A.day2();
  p.b = 30; p.t = 50; S().cash = 5000;
  let u; A.tap(() => { u = t.demandAdd('marin', {tpl: 'pay', n: 200, slots: 2, stake: 'lock', shown: 1}); });
  const n0 = t.now();
  ok(u && u.kind === 'demand' && u.due * 4 + u.dueSl === n0 + 2 && u.stake === 'lock' && /^Pay Marin \$200 by \w+ \w+$/.test(u.label), 'a demand is a row of S.ult timed to a slot', J(u));
  ok(J(api.ultimatums()) === J([{id: u.id, who: 'marin', label: u.label, dueDay: u.due, dueSlot: t.slotId(u.dueSl), stakes: 'lock'}]), 'ultimatums() shows it', J(api.ultimatums()));
  ok(t.whenOk('marin', {ultopen: true}) && t.whenOk('marin', {ultopen: 'pay'}) && !t.whenOk('marin', {ult: true}) && !t.whenOk('zann', {ultopen: true}), 'ultopen reads it; the written-ultimatum condition does not');
  ok(t.demandAdd('marin', {tpl: 'pay', n: 50}) === null, 'one open demand a person');
  A.rest(2);
  ok(!u.done && t.now() === n0 + 2 && !api.scene(), 'on its due slot it is still open', J(u) + A.title());
  A.tap(() => t.rest());
  ok(A.until(/^Marin$/) && u.done === 1 && u.met === 0 && !!t.lockOf('marin') && p.lockUntil === S().dn + 3 && p.t === 42 && p.cap === 95 && S().cq.miss.marin === S().leg,
    'the slot after, it is missed: its stake (a three-day lock and a scar) lands, with one panel', A.title() + J([u, p.lockUntil, p.t, p.cap]));
  A.closeAll(); A.tap(() => t.lockLift('marin'));
  // a partner's missed demand, and one with heat at stake
  A.tap(() => { k3.setSt('zcla', 3); t.pp('zcla').cx = S().dn; S().heat = 30; });
  let u2; A.tap(() => { u = t.demandAdd('zcla', {tpl: 'pay', n: 100, slots: 1, shown: 1}); u2 = t.demandAdd('zann', {tpl: 'pay', n: 100, slots: 1, stake: 'heat', shown: 1}); });
  ok(u.stake === 'break', 'a partner\'s demand defaults to a break');
  A.rest(2); A.closeAll();
  ok(u.done === 1 && u.met === 0 && t.pp('zcla').st === 8, 'missed, the partner steps back', J([u, t.pp('zcla').st]));
  ok(u2.done === 1 && S().heat === 45, 'a missed demand with heat at stake is a tip to the patrol: fifteen', '' + S().heat);
  ok(A.errors.length === 0, 'no page errors (demands, missed)', A.errors.join(' | '));
}
{
  const A = await start(['zann', 'zcla', 'zstr', 'boyd']), {t, api} = A, S = () => t.S, k3 = A.w.__k3, p = t.pp('marin');
  A.day2();
  p.b = 30; p.t = 50; S().cash = 5000;
  // paid from the menu
  let u; A.tap(() => { u = t.demandAdd('marin', {tpl: 'pay', n: 300, slots: 6, stake: 'break', id: 'mia_marin_owed'}); });
  ok(A.title() === 'Marin', 'a demand not said out loud yet comes to you as a scene'); A.closeAll();
  A.tap(() => t.go(t.where('marin')));
  const menu = api.talkMenu('marin').map(m => m.label);
  ok(menu.includes('Pay Marin $300') && menu[menu.length - 1] === 'Leave', 'their menu offers paying it', menu.join(' | '));
  api.talkTo('marin'); A.close(/^Pay Marin/);
  ok(u.done === 1 && u.met === 1 && S().cash === 4700 && p.b === 36 && p.t === 56 && !!S().f.mia_marin_owed, 'paid: the flag named by its id is set, and bond and trust rise six', J([u, S().cash, p.b, p.t]));
  A.closeAll();
  ok(!api.talkMenu('marin').some(m => /^Pay/.test(m.label)) && api.ultimatums().length === 0, 'and the offer is gone');
  // drop
  A.tap(() => { k3.setSt('zcla', 3); k3.setSt('marin', 2); t.pp('zcla').b = 40; t.pp('zcla').t = 50; t.pp('zcla').cx = S().dn; p.b = 30; });
  A.tap(() => { u = t.demandAdd('zcla', {tpl: 'drop', o: 'marin', slots: 6, shown: 1}); });
  ok(u && u.stake === 'break' && /^End it with Marin by/.test(u.label), 'a partner can demand you drop someone', J(u));
  ok(t.demandAdd('zstr', {tpl: 'drop', o: 'zann', shown: 1}) === null, 'nobody can demand you drop someone who is not your partner');
  api.talkTo('marin'); A.close(/^End it with Marin$/);
  ok(p.st === 4 && p.b === 24 && u.done === 1 && u.met === 1 && t.pp('zcla').b === 46 && t.pp('zcla').t === 56, 'ended from their menu: an ex, bond down six, and the demand is met', J([p.st, p.b, u, t.pp('zcla').b]));
  A.closeAll();
  // the caps and the written ultimatums
  A.tap(() => { S().ult.length = 0; });
  ok(!!t.demandAdd('marin', {tpl: 'pay', n: 10, shown: 1}), 'a demand can be made');
  A.tap(() => { for (const id of ['u1', 'u2', 'u3']) t.fxDo('marin', {ult: [id, 1]}); });
  ok(S().ult.filter(x => x.k === 'marin' && !x.kind).length === 2, 'a demand leaves both written ultimatums: their cap of two counts written ones only');
  ok(api.ultimatums().some(x => x.id === 'u1' && x.dueSlot === 'n' && x.stakes === 'break'), 'ultimatums() shows a written one as due at the end of its day, at the price of a break', J(api.ultimatums()));
  A.tap(() => { t.demandAdd('zstr', {tpl: 'pay', n: 10, shown: 1}); t.demandAdd('zann', {tpl: 'pay', n: 10, shown: 1}); });
  ok(S().ult.filter(x => x.kind && !x.done).length === 3 && t.demandAdd('zcla', {tpl: 'pay', n: 10, shown: 1}) === null, 'three open demands at most');
  // a gone pack and the gap
  const open = S().ult.filter(x => x.kind && !x.done), due0 = open.map(x => x.due);
  for (const f of t.GAP_HOOKS) f(5);
  ok(J(open.map(x => x.due)) === J(due0.map(d => d + 5)), 'days off the calendar (a gap, time served) move a demand\'s day with them');
  const gone = open.find(x => x.k === 'zstr'), tz = t.pp('zstr').t;
  delete t.P.zstr; A.tick();
  ok(gone.done === 1 && gone.void === 1 && t.S.pp.zstr.t === tz, 'a demand whose person is gone is void, with no penalty');
  A.closeAll();
  // the object form of the effect, and beating someone
  A.tap(() => { S().ult.length = 0; t.fxDo('zann', {ult: {tpl: 'beat', o: 'marin', slots: 6, stake: 'rumor', id: 'mia_ann_beat'}}); });
  u = S().ult.find(x => x.id === 'mia_ann_beat');
  ok(u && u.tpl === 'beat' && /^Beat Marin on the water by/.test(u.label) && A.title() === 'Ann', 'the ult effect with an object makes a demand', J(u));
  A.closeAll();
  A.tap(() => t.HOOK.onGrudge('marin', true));
  ok(!!S().f.mia_ann_beat, 'a grudge win over the one named sets its flag');
  A.tick();
  ok(A.until(/^Ann$/) && u.done === 1 && u.met === 1, 'and the demand is met without waiting for its day', J(u));
  A.closeAll();
  // Boyd's is also met at the bank
  A.tap(() => { S().debt.boyd = 3000; S().debt.since = S().dn; u = t.demandAdd('boyd', {tpl: 'pay', n: 1000, slots: 6, stake: 'heat', shown: 1}); });
  A.tap(() => t.fxDo(null, {debt: {boyd: -1000}}));
  A.tick();
  ok(u.done === 1 && u.met === 1, 'Boyd\'s demand is met by paying his debt down by that much', J(u));
  ok(A.errors.length === 0, 'no page errors (demands, met)', A.errors.join(' | '));
}

// ---------- factions ----------
{
  const A = await start(['boyd', 'hap', 'vos', 'vale', 'rory', 'yanet']), {t, api} = A, S = () => t.S;
  const T0 = k => t.pp(k).t, was = Object.fromEntries(['boyd', 'hap', 'vos', 'vale', 'rory', 'yanet'].map(k => [k, T0(k)]));
  ok(t.whenOk(null, {faction: 'none'}) && api.worldState().faction === null, 'you start in no lane');
  A.tap(() => t.fxDo(null, {faction: 'boyd'}));
  ok(S().faction === 'boyd' && T0('boyd') === was.boyd + 4 && T0('hap') === was.hap + 4 && T0('vos') === was.vos - 10 && T0('rory') === was.rory - 10 && T0('vale') === was.vale - 6 && T0('yanet') === was.yanet - 6,
    'committing: your own gain four, the other heads lose ten, their key people six', J(Object.fromEntries(Object.keys(was).map(k => [k, T0(k) - was[k]]))));
  ok(t.whenOk(null, {faction: 'boyd'}) && api.worldState().faction === 'boyd' && !!fact(t, 'faction', 'boyd'), 'the condition, worldState() and the town all know');
  const now1 = Object.fromEntries(Object.keys(was).map(k => [k, T0(k)]));
  A.tap(() => t.fxDo(null, {faction: 'vos'}));
  ok(S().faction === 'boyd' && Object.keys(was).every(k => T0(k) === now1[k]), 'a second commitment is refused: nothing moves');
  ok(t.factionBetray('boyd') === false && t.factionBetray('nope') === false, 'betraying into your own lane, or one that does not exist, is nothing');
  A.tap(() => t.fxDo(null, {betray: 'vos'}));
  const pb = t.pp('boyd');
  ok(S().faction === 'vos' && pb.banned === 1 && pb.cap === 90 && pb.t === now1.boyd - 15 && pb.scar === 1 && T0('hap') === now1.hap - 15 && !!fact(t, 'betray', 'boyd'),
    'the betray effect switches lanes: the old head is done with you and scarred, the old key people lose fifteen', J([S().faction, pb.banned, pb.cap, pb.t, T0('hap'), now1]));
  // auto-commit is off unless the rules turn it on
  const B = await start(['boyd', 'vos']);
  B.tap(() => { B.t.fxDo(null, {spon: 'vos'}); B.t.fxDo(null, {debt: {boyd: 100}}); });
  ok(B.t.S.faction === '', 'signing VOS and owing Boyd commit you to nothing by themselves');
  B.t.T().rules.conseq = {factionAuto: true};
  B.tap(() => { B.t.S.debt.boyd = 0; B.t.fxDo(null, {debt: {boyd: 100}}); });
  ok(B.t.S.faction === 'boyd', 'with rules.conseq.factionAuto on, the first money owed to Boyd does');
  ok(A.errors.length === 0 && B.errors.length === 0, 'no page errors (factions)', A.errors.concat(B.errors).join(' | '));
}

// ---------- venue bans ----------
{
  const A = await start(['zven', 'zann']), {t, api} = A, S = () => t.S;
  ok(t.venueOf('zven') === 'club' && t.venueOf('zann') === 'dock' && t.venueOf('marin') === null, 'a person\'s venue: the one named, else where a plain 16-hour row puts them');
  ok(t.banSet('bay7') === false && t.banSet('casa') === false && t.banSet('nowhere') === false, 'Bay 7 (the pits) and where you stay are never closed to you');
  A.tap(() => t.go('dock'));
  ok(S().at === 'dock', 'you walk to the dock');
  A.tap(() => t.banSet('dock', {by: 'zann'}));
  ok(S().at === 'casa' && !!t.banAt('dock') && t.banAt('dock').until === S().dn + 3, 'a ban while you stand there walks you to where you stay; it lasts three days', S().at + J(S().bans));
  const sl0 = t.now();
  ok(api.go('dock') === false && S().at === 'casa' && A.title() === 'the dock' && t.now() === sl0, 'walking there is refused, with one panel and no slot spent', A.title());
  A.closeAll();
  ok(api.go('dock') === false && !api.scene(), 'the second try in the same slot is refused without the panel');
  ok(t.whenOk(null, {ban: 'dock'}) && !t.whenOk(null, {ban: 'club'}), 'the ban condition reads it');
  const d = api.districts().find(x => x.id === 'dock');
  ok(d && d.locked === true && d.lockReason === "Ann's word" && J(api.worldState().lockedDistricts) === '["dock"]', 'districts() and worldState() show the place closed', J(d));
  // it yields to the story
  t.LN.zann = {beats: [{id: 'zz_wait', at: 'dock', label: 'A word at the dock', scene: [{bg: 'dock', who: [['zann', 'flat']], cap: 'Waiting.'}], ch: [{t: 'Hear it', fx: {}}]}]};
  t.packAdd('zz', {people: ZZ, lines: {zann: t.LN.zann}});
  ok(api.go('dock') === true && S().at === 'dock', 'a beat waiting there opens the door');
  const acts = api.placeActs();
  ok(acts.length === 1 && acts[0].id === 'zz_wait', 'and at a closed place only the story beats are offered', J(acts));
  api.doAct(0); A.close(); A.closeAll();
  A.tap(() => { S().at = 'casa'; });
  ok(api.go('dock') === false, 'the beat played, the door is closed again'); A.closeAll();
  A.tap(() => t.demandAdd('zann', {tpl: 'pay', n: 50, slots: 6, shown: 1}));
  ok(api.go('dock') === true, 'an open demand from whoever closed it opens the door too');
  A.tap(() => { S().ult.length = 0; S().at = 'casa'; S().prom.push({id: 'zp', k: 'zann', at: 'dock', due: S().dn * 4 + 3, what: 'to be there'}); });
  ok(api.go('dock') === true, 'and so does a promise to be there today');
  A.closeAll(); A.tap(() => { S().at = 'casa'; S().prom.length = 0; });
  // the limits
  A.tap(() => t.banSet('club', {by: 'zven'}));
  ok(!!t.banAt('club') && t.banSet('bay7') === false, 'a second place can be closed');
  ok(t.banSet('dock', {by: 'zann'}) === true && Object.keys(S().bans).length === 2, 'closing a closed place again renews it');
  // expiry and lifting
  A.tap(() => t.lockSet('zven', {days: 5}));
  A.tap(() => t.lockLift('zven'));
  ok(!t.banAt('club') && !!t.banAt('dock'), 'ending a lockout opens the doors that person closed');
  S().dn += 3; A.tick();
  ok(!t.banAt('dock') && J(S().bans) === '{}', 'three days on a closed place opens');
  // the effects
  A.tap(() => t.fxDo('zven', {ban: true}));
  ok(!!t.banAt('club') && t.banAt('club').by === 'zven', 'the ban effect closes the owner\'s own place');
  A.tap(() => t.fxDo('zven', {unban: true}));
  ok(!t.banAt('club'), 'and unban opens it');
  ok(A.errors.length === 0, 'no page errors (venue bans)', A.errors.join(' | '));
}

// ---------- overrides, clocks and collisions ----------
{
  const A = await start(['zann', 'zcla', 'zriv', 'boyd']), {t, api} = A, S = () => t.S, k3 = A.w.__k3;
  ok(t.where('zann') === 'dock', 'Ann keeps her hours at the dock');
  ok(t.ovSet('zann', 'club') === true && t.where('zann') === 'club' && api.present('club').includes('zann') && !api.present('dock').includes('zann'), 'an override puts her at the club for this slot');
  A.rest(1);
  ok(t.where('zann') === 'dock', 'and only for that slot');
  ok(t.ovSet('zann', 'casa') === false, 'never two slots running');
  A.rest(1); A.closeAll();
  ok(at(t) === 'L0 wd2 a', 'day two, Afternoon', at(t));
  ok(t.ovSet('zann', 'casa', 4 * 4 + 1) === false, 'no override on a slot the calendar has filled (the departure, day five, Afternoon)');
  ok(t.ovSet('marin', 'casa') === false, 'nor for someone whose own beat is waiting somewhere (Marin\'s, at Bay Seven)');
  A.tap(() => t.fxDo('zann', {ov: ['club', 0]}));
  ok(t.where('zann') === 'club', 'the ov effect sets one');
  // the jealous one at your door, and whoever made a demand on the day it falls due
  A.tap(() => { k3.setSt('zcla', 3); t.pp('zcla').cx = S().dn; t.pp('zcla').jl = 75; });
  let g = 8; while (g-- && at(t) !== 'L0 wd3 m') { A.closeAll(); A.tap(() => t.rest()); }
  ok(at(t) === 'L0 wd3 m' && t.pp('zcla').jl >= 60 && t.where('zcla') === 'casa' && t.pp('zcla').ovDn === S().dn, 'someone with a claim on you at jealousy 60 is at your door in the Morning', at(t) + ' ' + t.where('zcla') + ' ' + t.pp('zcla').jl);
  A.closeAll();
  let u; A.tap(() => { u = t.demandAdd('zann', {tpl: 'pay', n: 10, slots: 5, shown: 1}); });
  ok(u.due === S().dn + 1 && t.where('zann') === 'dock', 'a demand due tomorrow: today its maker keeps her hours');
  A.tap(() => t.rest());
  ok(t.where('zcla') === 'dock', 'by the Afternoon the jealous one is back to her own hours');
  g = 8; while (g-- && at(t) !== 'L0 wd4 m') { A.closeAll(); A.tap(() => t.rest()); }
  ok(at(t) === 'L0 wd4 m' && t.where('zann') === 'casa' && u.ovd === 1 && t.where('zcla') === 'dock', 'on the day it falls due she comes to where you stay; the jealous one, once in three days', at(t) + ' ' + t.where('zann') + ' ' + t.where('zcla'));
  A.closeAll();
  ok(A.errors.length === 0, 'no page errors (overrides)', A.errors.join(' | '));
}
{
  const A = await start(['zann', 'zcla', 'zriv', 'boyd', 'rory']), {t, api} = A, S = () => t.S, k3 = A.w.__k3;
  A.tick();
  const c = t.CQ();
  // collect
  A.tap(() => { S().debt.boyd = 3000; S().debt.since = S().dn - 8; });
  S().dn++; A.tick();
  ok(!S().ult.some(u => u.k === 'boyd'), 'a debt older than the spine has known the save is not collected yet: ages count from when it first saw it');
  c.d0 = S().dn - 9; c.dn = -1; A.tick();
  let u = S().ult.find(x => x.k === 'boyd');
  ok(u && u.tpl === 'pay' && u.n === 2000 && u.stake === 'heat' && c.clk['collect:boyd'] === S().leg && A.title() === 'Boyd', 'Boyd\'s money, a week old, becomes a demand', J(u) + A.title());
  A.closeAll();
  A.tap(() => { S().ult.length = 0; c.dn = -1; t.conseqTick(); });
  ok(!S().ult.length, 'once a leg');
  // drift
  t.P.zcla.sched = row('club');
  A.tap(() => { k3.setSt('zcla', 2); const p = t.pp('zcla'); p.cx = S().dn - 5; p.sp = 40; p.mood = 'up'; S().tab = {last: 5}; S().rv.zriv = {g: 50, r: 0, h2h: [0, 0]}; c.dn = -1; t.conseqTick(); });
  const pm = t.pp('zcla');
  ok(pm.sp === 32 && pm.mood === 'down' && c.clk['drift:zcla'] === S().leg && !!fact(t, 'drift', 'zcla'), 'someone you are seeing, untouched for four days while you lose, cools', J([pm.sp, pm.mood, c.clk]));
  ok(c.ov.zcla && c.ov.zcla.at === 'dock' && c.ov.zcla.abs === S().dn * 4 + 2, 'and is at the rival\'s side this Evening, not where her own hours put her', J(c.ov));
  A.tap(() => { pm.sp = 40; c.dn = -1; t.conseqTick(); });
  ok(pm.sp === 40, 'once a leg');
  A.tap(() => { delete c.clk['drift:zcla']; S().tab = {last: 2}; c.dn = -1; t.conseqTick(); });
  ok(pm.sp === 40, 'not while you are finishing on the podium');
  // poach
  A.tap(() => { const p = t.pp('rory'); p.b = 70; p.t = 30; p.nb = S().dn - 8; c.dn = -1; t.conseqTick(); });
  ok(!!t.lockOf('rory') && J(api.lockouts().rory.amend) === '{"pay":1500}' && t.pp('rory').lockUntil === S().dn + 3 && !!fact(t, 'defect', 'rory'), 'someone close, neglected and on your crew takes another team\'s calls until you pay to keep them', J(api.lockouts()));
  t.T().rules.conseq = {clocks: false};
  A.tap(() => { delete c.clk['drift:zcla']; S().tab = {last: 9}; c.dn = -1; t.conseqTick(); });
  ok(pm.sp === 40, 'rules.conseq.clocks off stops the clocks');
  ok(A.errors.length === 0, 'no page errors (clocks)', A.errors.join(' | '));
}
{
  const A = await start(['zann', 'zcla', 'zriv', 'boyd']), {t, api} = A, S = () => t.S, k3 = A.w.__k3;
  A.tick(); const c = t.CQ();
  ok(api.go('dock') === true && !api.scene() && t.rollCollision() === false, 'with nothing live, a move is just a move');
  // the sweep
  A.tap(() => { S().at = 'casa'; S().heat = 45; });
  ok(api.go('dock') === true && A.title() === 'Marine patrol', 'two bars showing, and walking onto the water meets the patrol', A.title());
  const sl = t.now(); A.close(/Back out/);
  ok(S().at === 'casa' && S().heat === 47 && t.now() === sl, 'backing out puts you back where you were, for two heat and no slot', S().at + ' ' + S().heat);
  ok(api.go('dock') === true && !api.scene(), 'one collision a day');
  c.colDn = -1; A.tap(() => { S().at = 'casa'; });
  ok(api.go('dock') === true && !api.scene(), 'and each kind once in three days');
  // a rival with a grudge
  A.tap(() => { S().at = 'casa'; S().heat = 0; S().rv.zriv = {g: 60, r: 10, h2h: [0, 0]}; c.colDn = -1; });
  ok(api.go('dock') === true && A.title() === 'Riv', 'a rival at grudge 60 stands where you walk in', A.title());
  A.close(/Walk past/);
  ok(S().rv.zriv.r === 7 && !!fact(t, 'backdown', 'zriv'), 'walking past costs respect, and the town hears');
  // the collector
  A.tap(() => { S().at = 'casa'; S().rv.zriv.g = 0; S().debt.boyd = 2500; S().debt.since = S().dn - 8; c.d0 = S().dn - 9; c.colDn = -1; S().cash = 900; });
  ok(api.go('dock') === true && A.title() === "Boyd's man", 'Boyd\'s money a week old, and his man is waiting', A.title());
  A.close(/^Pay now/);
  ok(S().cash === 0 && S().debt.boyd === 1600, 'paying now takes what you carry, up to $1,500', S().cash + ' ' + S().debt.boyd);
  // the jealous one walks in
  A.tap(() => { S().at = 'casa'; S().debt.boyd = 0; k3.setSt('zcla', 3); const p = t.pp('zcla'); p.jl = 70; p.jlt = 65; t.ovSet('zcla', 'casa'); const m = t.pp('marin'); m.sp = 30; c.colDn = -1; });
  A.tap(() => { c.ov.marin = {at: 'dock', abs: t.now()}; c.ov.zcla = {at: 'casa', abs: t.now()}; });
  ok(t.where('marin') === 'dock' && t.where('zcla') === 'casa', 'Marin is at the dock, Clara at home');
  ok(api.go('dock') === true && A.title() === 'Clara' && t.pp('zcla').jlt === 65, 'someone jealous with a claim walks in while you stand with someone else; the jealousy ladder is left as it was', A.title() + ' ' + t.pp('zcla').jlt);
  A.closeAll();
  // the paparazzi
  A.tap(() => { S().at = 'casa'; t.pp('zcla').jl = 0; S().fol = 200000; k3.setSt('marin', 1); c.ov.marin = {at: 'club', abs: t.now()}; c.colDn = -1; S().clip = null; });
  ok(api.go('club') === true && A.title() === 'Flash' && !!fact(t, 'seen', 'marin') && S().clip && S().clip.who === 'marin', 'known, in a bar, beside someone you are flirting with: a phone comes up', A.title());
  A.closeAll();
  t.T().rules.conseq = {collide: false};
  A.tap(() => { S().at = 'casa'; S().heat = 45; c.colDn = -1; c.col = {}; });
  ok(api.go('dock') === true && !api.scene(), 'rules.conseq.collide off stops them');
  // a tip to the patrol never reaches the fourth bar
  A.tap(() => { S().heat = 70; });
  ok(t.tipHeat(25) === 9 && S().heat === 79 && t.tipHeat(25) === 0 && !S().pend.includes('raid'), 'a tip stops one under the fourth bar: never a raid', '' + S().heat);
  ok(A.errors.length === 0, 'no page errors (collisions)', A.errors.join(' | '));
}

// ---------- the rest of the vocabulary ----------
{
  const A = await start(['zdeal', 'zgate', 'zann']), {t, api} = A, S = () => t.S;
  A.tap(() => t.fxDo('zann', {lock: 3}));
  ok(t.pp('zann').lockUntil === S().dn + 3, 'lock: days');
  A.tap(() => t.fxDo('zann', {unlock: true}));
  ok(t.lockOf('zann') === null, 'unlock');
  A.tap(() => t.fxDo('zann', {lock: 'ban'}));
  ok(t.pp('zann').banned === 1, 'lock: "ban"');
  A.tap(() => { t.fxDo('zann', {unlock: true}); t.fxDo('zann', {lock: {days: 2, why: 'lied', amend: {pay: 200}}}); });
  ok(J(api.lockouts().zann) === J({untilDay: S().dn + 4, reason: 'lied', banned: false, amend: {pay: 200}}), 'lock: an object with its reason and its way back (two days, and two for the lockouts before it)', J(api.lockouts()));
  A.tap(() => t.fxDo('zdeal', {offend: 'lying'}));
  ok(t.lockOf('zdeal') === null, 'offend: conduct that is not one of their dealbreakers does nothing');
  A.tap(() => t.fxDo('zdeal', {offend: 'begging'}));
  ok(t.pp('zdeal').lockUntil === S().dn + 3 && api.lockouts().zdeal.reason === 'begging', 'offend: a dealbreaker locks three days');
  A.tap(() => { t.lockLift('zdeal'); t.fxDo('zdeal', {offend: 'snitching'}); });
  ok(t.pp('zdeal').banned === 1, 'offend: snitching is for good');
  ok(!t.whenOk('zgate', {gate: true}) && t.whenOk('zgate', {gate: false}) && t.whenOk('zann', {gate: true}), 'gate: not passed without the wins; someone with no gate is always passed');
  S().tab = {wins: 1};
  ok(t.whenOk('zgate', {gate: true}), 'gate: passed with them');
  ok(t.whenOk(null, {district: S().at}) && !t.whenOk(null, {district: 'nowhere'}), 'district: until a pack names districts, the place you are at');
  ok(t.whenOk('zann', {clock: 'drift'}) === false, 'clock: false until one has run');
  const copy = api.lockouts(); copy.zann.untilDay = 99; delete copy.zdeal;
  ok(api.lockouts().zann.untilDay !== 99 && !!api.lockouts().zdeal, 'what the getters return is a copy, never the save');
  ok(A.errors.length === 0, 'no page errors (vocabulary)', A.errors.join(' | '));
}

// ---------- the checker knows the vocabulary ----------
{
  const GOOD = join(ROOT, 'tests/packs-fixture/good');
  const readAll = dir => { const out = {};
    (function walk(d) { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.json')) out[relative(dir, p)] = JSON.parse(readFileSync(p, 'utf8')); } })(dir); return out; };
  const base = readAll(GOOD);
  let i = 0;
  const run = mutate => { const files = JSON.parse(J(base)); mutate(files);
    const root = join(TMP, 'chk' + (i++)), dir = join(root, 'packs');
    for (const [rel, v] of Object.entries(files)) { const p = join(dir, rel); mkdirSync(dirname(p), {recursive: true}); writeFileSync(p, J(v)); }
    cpSync(join(ROOT, 'tests/packs-fixture/refs'), join(root, 'refs'), {recursive: true});
    return check(dir, Object.assign({bible: false}, OPTS)); };
  const beat = (f, id) => f['mia/lines/marin.json'].beats.find(b => b.id === id);
  const good = run(f => {
    Object.assign(f['mia/people.json'].marin, {agenda: 'A boat of their own, with or without you.', gate: {stat: 'wins', min: 1, refusal: 'Win something first.'},
      turnOn: ['bold', 'status'], dealbreaker: ['begging', 'lying'], allyOf: [], rivalOf: [], venue: 'club', acts: ['walk_out', 'secret_invite']});
    f['mia/city.json'].places.club.district = 'strip';
    Object.assign(beat(f, 'marin_dark').ch[0].fx, {rumor: {tag: 'brawl', x: 'Heard about the club.', feed: true}, lock: 2, ov: ['club', 1], ban: true,
      ult: {tpl: 'pay', n: 500, slots: 6, stake: 'lock', id: 'mia_marin_owes', label: 'Pay Marin back'}});
    Object.assign(beat(f, 'marin_dark').ch[1].fx, {faction: 'indie', hush: true, spread: 'brawl', unlock: true, unban: 'club', offend: 'begging', lock: {days: 3, amend: {pay: 200}}});
    beat(f, 'marin_fish').scene[0].v = [{when: {faction: 'none', locked: false, banned: false, heard: 'brawl', gate: true, ban: 'club', rumor: {tag: 'brawl', leaked: true}, ultopen: 'pay', district: 'strip', clock: 'drift', flag: 'mia_marin_owes'}, cap: 'x'}];
  });
  ok(good.errors.length === 0, 'the checker accepts the new people fields, the district, every new effect and every new condition', good.errors.slice(0, 6).map(e => `${e.code} ${e.path} ${e.msg}`).join(' | '));
  const bad = (name, code, mutate) => { const r = run(mutate); ok(r.errors.some(e => e.code === code), `the checker refuses ${name} (${code})`, r.errors.map(e => e.code).join(', ') || 'no error'); };
  const fx = f => beat(f, 'marin_dark').ch[0].fx, pn = (f, w) => { beat(f, 'marin_fish').scene[0].v = [{when: w, cap: 'x'}]; };
  bad('an unknown faction', 'WHEN', f => pn(f, {faction: 'pirates'}));
  bad('an unknown clock', 'WHEN', f => pn(f, {clock: 'tides'}));
  bad('a ban on a place that does not exist', 'REF', f => pn(f, {ban: 'lighthouse'}));
  bad('a lock of nine days', 'FX', f => { fx(f).lock = 9; });
  bad('an amend it does not know', 'FX', f => { fx(f).lock = {days: 2, amend: {grovel: 1}}; });
  bad('an offence that is not a dealbreaker', 'FX', f => { fx(f).offend = 'rude'; });
  bad('a rumour line with the player\'s name', 'CRIMEME', f => { fx(f).rumor = {tag: 'brawl', x: '{me} was there.'}; });
  bad('a romance rumour about someone young', 'YOUNG', f => { fx(f).rumor = {tag: 'kiss', about: 'tavi'}; });
  bad('an override to a place that does not exist', 'REF', f => { fx(f).ov = ['lighthouse', 1]; });
  bad('a demand with no template', 'FX', f => { fx(f).ult = {tpl: 'kneel', n: 5}; });
  bad('a demand to drop nobody', 'REF', f => { fx(f).ult = {tpl: 'drop', o: 'ghost'}; });
  bad('a gate on an unknown stat', 'SHAPE', f => { f['mia/people.json'].marin.gate = {stat: 'charm', min: 1, refusal: 'No.'}; });
  bad('a dealbreaker it does not know', 'SHAPE', f => { f['mia/people.json'].marin.dealbreaker = ['rude']; });
  bad('a venue that is not a place', 'REF', f => { f['mia/people.json'].marin.venue = 'lighthouse'; });
  bad('an ally who does not exist', 'REF', f => { f['mia/people.json'].marin.allyOf = ['ghost']; });
  bad('a live action it does not know', 'SHAPE', f => { f['mia/people.json'].marin.acts = ['vanish']; });
  bad('a gate refusal that says jet ski', 'JETSKI', f => { f['mia/people.json'].marin.gate = {stat: 'wins', min: 1, refusal: 'Nice jet ski.'}; });
  // the compiler carries the live-line fields
  const lib = join(TMP, 'lib2'), files = JSON.parse(J(base));
  Object.assign(files['mia/people.json'].marin, {agenda: 'A boat of their own.', gate: {stat: 'wins', min: 1, refusal: 'Win something first.'}, turnOn: ['bold'], dealbreaker: ['begging']});
  const root = join(TMP, 'cmp'), dir = join(root, 'packs');
  for (const [rel, v] of Object.entries(files)) { const p = join(dir, rel); mkdirSync(dirname(p), {recursive: true}); writeFileSync(p, J(v)); }
  cpSync(join(ROOT, 'tests/packs-fixture/refs'), join(root, 'refs'), {recursive: true});
  compile({dir, out: join(TMP, 'packs2'), lib, checkOpts: OPTS});
  const tc = JSON.parse(readFileSync(join(lib, 'talkcast.json'), 'utf8')).mia.marin, pk = JSON.parse(readFileSync(join(TMP, 'packs2', 'mia.json'), 'utf8')).people.marin;
  ok(tc.agenda === 'A boat of their own.' && tc.gate.stat === 'wins' && J(tc.turnOn) === '["bold"]' && J(tc.dealbreaker) === '["begging"]' && pk.gate.refusal === 'Win something first.',
    'the compiler carries agenda, gate, turnOn and dealbreaker to the live lines and the pack', J(tc));
}

// ---------- nothing here can stop the story ----------
{
  const A = await start(['zann']), {t, api} = A, S = () => t.S;
  const seen = [];
  A.tap(() => { t.lockSet('marin', {ban: 1, amend: 'none'}); t.banSet('club', {by: 'marin', days: 30}); t.banSet('dock', {by: 'marin', days: 30}); t.demandAdd('zann', {tpl: 'pay', n: 99999, slots: 3, stake: 'ban', shown: 1}); });
  ok(!!t.lockOf('marin') && !!t.banAt('club') && !!t.banAt('dock') && api.ultimatums().length === 1, 'Marin is done with you for good, the club and the dock are closed, and a demand is open');
  // to the next fixed item: marin_hap, at the closed dock, owned by someone who is done with you
  A.tap(() => t.skipTo());
  ok(at(t) === 'L0 wd2 m' && A.title() === 'Marin' && !!api.scene(), 'the fixed beat at the closed dock still plays', at(t) + ' ' + A.title());
  A.close(); A.closeAll();
  ok(S().bt.marin_hap != null, 'and is booked');
  // three days served
  A.tap(() => t.serve(3));
  A.closeAll();
  // a bot plays on: scenes by their first choice, free slots skipped to the next fixed item
  const legs = new Set([S().leg]);
  let guard = 900;
  while (guard-- && S().leg !== 'L2' && !S().over) {
    await settle(2);
    if (api.scene()) { seen.push(A.title()); A.close(); continue; }
    if (t.nextFixed()) A.tap(() => t.skipTo()); else A.tap(() => t.rest());
    legs.add(S().leg);
  }
  ok(seen.includes('The flight') || seen.some(x => /flight|road|airport/i.test(x)), 'the departure and the trip still play', [...new Set(seen)].slice(0, 30).join(' | '));
  ok(legs.has('R1') && S().leg === 'L2', 'and the bot reaches the fixture\'s last leg', [...legs].join(' ') + ' at ' + at(t) + ' guard ' + guard);
  ok(!!t.lockOf('marin'), 'with Marin still not speaking to you');
  ok(A.errors.length === 0, 'no page errors (the whole season)', A.errors.join(' | '));
}

rmSync(TMP, {recursive: true, force: true});
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
