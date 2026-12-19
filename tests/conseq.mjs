// The consequence spine (src/tour/gossip.js, src/tour/conseq.js): what the town knows and how word travels, people who
// stop speaking to you and the ways back, places closed to you, timed demands, factions, people's own clocks, schedule
// overrides and collisions, resistance in the written conversations (pushes that are refused, a locked-out person on the
// dock and on the phone), the vocabulary the packs get for all of it, and that none of it can stop the story. Played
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
  // for the resistance checks
  zhate: who('Hale', {tones: {love: ['honest'], hate: ['funny']}, cold: 'Arms folded. Nothing for you.'}),
  zfrost: who('Frost', {dz: 'cold'}),
  zgia: who('Gia', {age: 30, rom: 1, style: 'secure', gate: {stat: 'wins', min: 1, refusal: 'Win something first.'}}),
  zliar: who('Lyle', {g: 'he', dealbreaker: ['lying']}),
  zbeg: who('Bea', {age: 30, rom: 1, style: 'secure', dealbreaker: ['begging']}),
  ztreat: who('Tess', {treat: ['a cold soda', 3]}),
  // for the live lines: someone who keeps no place of their own (no long row in the schedule)
  zrov: who('Rove', {sched: [['dock', 0, 12, {}], ['club', 12, 24, {}], ['dock', 24, 36, {}], ['club', 36, 48, {}]]}),
};
// Lines for a test person: the three reaction pools, so their menu has Listen, Joke and Flirt.
const REACT = {react: {listen: {flat: ['Hm.']}, joke: {flat: ['Ha.']}, flirt: {flat: ['Oh?']}}};
const linesFor = ks => Object.fromEntries(ks.map(k => [k, REACT]));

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
  // The night's own weather would lift a cold mood on these dice (clock.js: a cold mood is re-rolled under .3): only the
  // lock keeps it cold.
  A.w.Math.random = () => 0.1; A.rest(1); A.w.Math.random = () => 0.42;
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
  A.tap(() => { k3.setSt('marin', 3); p.cx = S().dn - 6; p.jl = 20; t.lockSet('marin', {days: 2}); t.conseqTick(); });
  S().pend = S().pend.filter(e => !/^nag/.test(e)); t.DAY_HOOKS.find(h => h.name === 'contact').f();
  ok(p.cx === S().dn - 6 && !S().pend.some(e => /^nag:marin/.test(e)), 'a locked partner does not nag: the contact clock waits, and the day of last contact is never rewritten', J([p.cx, S().pend]));
  const jf = t.P.marin.style === 'anxious' ? .5 : 1;
  A.tap(() => t.DAY_HOOKS.find(h => h.name === 'jealousy').f());
  ok(p.jl === 20 - jf, 'while they are not speaking to you their jealousy eases at the rate of silence, not of contact', String(p.jl));
  // The lock ends when its days are served: those days are given back to the contact clock, the six before it are not.
  const lu = p.lockUntil - S().dn;
  S().dn += lu; A.tap(() => t.conseqTick());
  ok(lu >= 2 && !t.lockOf('marin') && p.cx === S().dn - 6 - lu && t.HOOK.cxOff('marin') === lu, 'when the lock ends the days it lasted are given back, and only those', J([lu, p.cx, p.cxLk, t.HOOK.cxOff('marin')]));
  S().pend = S().pend.filter(e => !/^(nag|end)/.test(e)); p.nagd = null;
  A.tap(() => t.DAY_HOOKS.find(h => h.name === 'contact').f());
  const C = k3.LR().contact;
  ok(C.nag <= 6 && C.end > 6 && p.nagd === S().dn && !p.endq, 'after it, the contact clock counts the six days of silence before the lock, not the days of it', J([C, p.nagd, p.endq]));
  A.closeAll();
  A.tap(() => { p.cx = S().dn - 3; p.nagd = null; });
  A.tap(() => t.DAY_HOOKS.find(h => h.name === 'contact').f());
  ok(p.nagd == null, 'three days of silence since, and no nag yet', J(p.nagd));
  A.closeAll();
  A.tap(() => { p.cx = S().dn; });
  ok(t.HOOK.cxOff('marin') === 0, 'and a new contact starts the clock clean');
  A.tap(() => { t.lockLift('marin'); t.lockSet('marin', {ban: 1}); });
  p.cx = S().dn - 12; S().pend = []; t.DAY_HOOKS.find(h => h.name === 'contact').f();
  ok(p.st === 8 && !S().pend.some(e => /^(nag|end):marin/.test(e)), 'a partner who bans you is on a break, and never nags or ends it by the clock', p.st + J(S().pend));
  ok(A.errors.length === 0, 'no page errors (lockouts)', A.errors.join(' | '));
}

// ---------- a lockout in the written conversations ----------
{
  const A = await start(['zann', 'zcla']), {t, api} = A, S = () => t.S, p = t.pp('marin'), k8 = A.w.__k8, W = A.w.__world, k3 = A.w.__k3;
  const panel = () => t.modal.cur && t.modal.cur[3];
  p.b = 30; p.t = 50;
  // a greeting, and what has reached them
  A.tap(() => { t.rumorLog({tag: 'win'}).knownBy.push('marin'); });
  api.talkTo('marin');
  ok(panel().say.length === 2 && panel().say[1][1] === "Heard you took it. Don't get comfortable." && p.cx === S().dn, 'after the greeting someone brings up what has reached them, and talking is contact', J(panel().say));
  const menu0 = A.labels();
  ok(menu0.includes('Listen') && menu0.includes('Joke') && menu0.includes('Flirt ♥') && menu0[menu0.length - 1] === 'Leave', 'their menu has Listen, Joke and Flirt', menu0.join(' | '));
  A.close(/^Leave$/);
  api.talkTo('marin');
  ok(panel().say.length === 1, 'and each thing is brought up once', J(panel().say));
  A.close(/^Leave$/);
  // Only what fits the caption band with the greeting is said (three short lines at its smallest size on a 390 phone);
  // what is not said is not marked heard, and comes up next time.
  ok(t.HOOK.fits(['Busy day. Make it quick.', "Heard you took it. Don't get comfortable.", 'Saw the result. You\'ve had better days.'])
    && !t.HOOK.fits(['Busy day out on the ramp, and the coffee at this place is somehow worse than it was yesterday.', "Heard you took it. Don't get comfortable.", 'Saw the result. You\'ve had better days.']),
    'three short lines fit the band; a long greeting and two more do not');
  {
    const st = t.stage('marin'), G = t.LN.marin.greet, keep = J(G[st]), long = 'Busy day out on the ramp, and the coffee at this place is somehow worse than it was yesterday.';
    G[st] = {flat: [long], up: [long], down: [long]}; p.mood = 'flat';
    A.tap(() => { for (const tag of ['podium', 'loss']) t.rumorLog({tag}).knownBy.push('marin'); });
    api.talkTo('marin');
    const said1 = panel().say.slice(1).map(x => x[1]), unsaid = t.S.rumors.filter(f => ['podium', 'loss'].includes(f.tag) && !f.read.includes('marin'));
    ok(panel().say[0][1] === long && said1.length === 1 && unsaid.length === 1 && t.HOOK.fits([long, ...said1]), 'after a long greeting only one more line fits, and the other is kept for later', J([said1, unsaid.map(f => f.tag)]));
    A.close(/^Leave$/);
    api.talkTo('marin');
    ok(panel().say.length === 2 && unsaid[0].read.includes('marin'), 'the next greeting brings it up', J(panel().say));
    A.close(/^Leave$/);
    G[st] = JSON.parse(keep);
  }
  // not speaking to you
  S().inbox.length = 0;
  A.tap(() => t.morning());
  ok(S().inbox.some(m => m.id === 'marin_t_miss'), 'a text from Marin can arrive', J(S().inbox));
  S().inbox.length = 0; p.cx = -5;
  A.tap(() => t.lockSet('marin'));
  const sl0 = t.now(), b0 = p.b, t0 = p.t;
  api.talkTo('marin');
  const pn = panel();
  ok(A.title() === 'Marin' && pn.say.length === 1 && ['Busy day. Make it quick.', 'There you are.', 'Long week, this one.'].includes(pn.say[0][1]) && pn.who[0][1] === 'cold',
    'someone who is not speaking to you turns away with one cold line: their "done with you" greeting', J(pn));
  ok(J(A.labels()) === J(['Say sorry', 'Leave']), 'their menu holds only the way back and Leave', A.labels().join(' | '));
  A.close(/^Leave$/);
  ok(p.cx === -5 && t.now() === sl0 && !api.scene() && p.b === b0 && p.t === t0, 'it is no contact, costs nothing more and spends no slot', J([p.cx, t.now(), sl0]));
  ok(k8.sayLeft('marin') === 0 && k8.sayLeft('zann') > 0, 'no line in your own words reaches them');
  ok(t.HOOK.heartOk('marin', {heart: true, gate: 'flirt'}) === false && t.HOOK.resist('marin', 'joke', 1) === 'locked', 'no ♥ choice shows for them, and any push would be refused');
  ok(k3.personCard('marin').lock === 'Not speaking to you' && k3.personCard('zann').lock === '', 'the People card says so');
  A.tap(() => t.morning());
  ok(!S().inbox.some(m => m.id === 'marin_t_miss'), 'no text arrives from them', J(S().inbox));
  // by phone
  ok(W.wCanText('marin') === true, 'they can still be reached by phone, for the ways back');
  A.tap(() => W.runSendText('marin'));
  ok(A.title() === 'Text · Marin' && panel().cap === 'Left on read.' && J(A.labels()) === J(['Put the phone away']), 'a text is left on read; on the day itself there is nothing else to do', A.title() + ' ' + A.labels().join(' | '));
  A.close();
  A.tap(() => W.runRemoteCheckIn('marin'));
  ok(A.title() === 'Call · Marin' && panel().cap === 'It rings out.' && p.cx === -5 && t.now() === sl0, 'a call rings out: no contact, no slot', A.title());
  A.close();
  S().dn++; A.tick(); A.closeAll();
  A.tap(() => t.demandAdd('marin', {tpl: 'pay', n: 200, slots: 6, shown: 1}));
  A.tap(() => W.runSendText('marin'));
  ok(J(A.labels()) === J(['Pay Marin $200', 'Own it out loud', 'Put the phone away']), 'from the next day the phone offers the ways back, and a demand of theirs can still be paid', A.labels().join(' | '));
  A.close(/^Own it out loud$/);
  ok(t.lockOf('marin') === null && p.mood === 'down', 'owning it by phone ends the lockout');
  A.closeAll();
  A.tap(() => t.morning());
  ok(S().inbox.some(m => m.id === 'marin_t_miss'), 'and their texts arrive again', J(S().inbox));
  api.talkTo('marin');
  ok(A.labels().includes('Listen') && A.labels().includes('Pay Marin $200'), 'and their menu is back'); A.close(/^Leave$/);
  // a ban: no "done with you" chat, only the price
  S().cash = 100;
  A.tap(() => t.lockSet('marin', {ban: 1}));
  api.talkTo('marin');
  const ban = api.scene().choices;
  ok(J(ban.map(c => c.label)) === J(['Pay Marin $200', 'Pay Marin $1,500', 'Leave']) && ban[1].disabled === true && ban[0].disabled === true, 'a ban\'s menu: the price (not offered without the money), never the apology', J(ban));
  A.close(/^Leave$/);
  // the "done with you" chat is the apology of a timed lock
  A.tap(() => { t.lockLift('marin'); S().ult.length = 0; p.t = 50; p.chat = -1; t.lockSet('marin', {days: 2}); });
  api.talkTo('marin'); A.close(/^Say sorry$/); A.close(/^Mean it$/); A.closeAll();
  ok(t.lockOf('marin') === null && p.cs.includes('marin_c_back'), 'saying sorry (their "done with you" chat) ends a timed lockout', J([p.lockUntil, p.cs]));
  // plans made in your own words, and the live panel itself
  S().aiPlans = [{id: 'plan:marin', k: 'marin', kind: 'plan', dn: S().dn, c: 'mia', label: 'Meet up'}];
  ok(k8.aiPlans().length === 1, 'a plan made with Marin stands');
  A.tap(() => t.lockSet('marin'));
  ok(k8.aiPlans().length === 0, 'and is off once Marin is not speaking to you');
  A.tap(() => k8.sayOpen('marin', {owe: 1}));
  ok(J(A.labels()) === J(['Leave it there']) && /isn't speaking to you/.test(t.modal.cur[1]) && !/id="say"/.test(t.modal.cur[1]), 'the live panel takes no words from you', A.labels().join(' | ') + t.modal.cur[1]);
  const sl1 = t.now(); A.close();
  ok(t.now() === sl1 + 1, 'and leaving it spends the slot that was owed');
  ok(A.errors.length === 0, 'no page errors (a lockout in conversation)', A.errors.join(' | '));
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
  // With nobody in the panel the jealous one is the witness: someone it is kept from, with a claim on you and jealousy
  // of 60 or more, standing where you are.
  S().rumors.length = 0; S().sec.length = 0; A.closeAll();
  A.tap(() => { t.pp('zcla').jl = 50; t.ovSet('zcla', S().at); });
  A.tap(() => t.fxDo('marin', {secret: ['zcla', 30, 'love']}));
  f = fact(t, 'kiss', 'marin');
  ok(t.where('zcla') === S().at && f.witness === null && !f.knownBy.includes('zcla') && !api.scene(), 'beside you under jealousy 60, they see nothing', J(f));
  S().rumors.length = 0; S().sec.length = 0;
  A.tap(() => { t.pp('zcla').jl = 70; });
  A.tap(() => t.fxDo('marin', {secret: ['zcla', 30, 'love']}));
  f = fact(t, 'kiss', 'marin');
  ok(f.witness === 'zcla' && J(f.cf) === '["zcla"]' && /Clara/.test(A.title()) && A.labels().includes('Tell the truth'), 'at 60 or more, where you are, they are its witness and confront you with it at once', A.title() + J(f));
  A.close(/Walk out/); A.closeAll();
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

{
  // What the world does at the turn of a slot is not seen by the people of the scene whose choice passed the slot.
  const A = await start(['zann', 'zstr']), {t, api} = A, S = () => t.S;
  A.day2();
  const hook = {name: 'zprobe', f: () => t.rumorLog({tag: 'probe', target: 'zann'})};
  t.SLOT_HOOKS.push(hook);
  A.tap(() => t.cut('A table', [{bg: S().at, who: [['zstr', 'flat']], cap: 'Stranger is right there.'}], [['Sit a while', () => { t.rumorLog({tag: 'said', target: 'zann'}); t.rest(); }]]));
  A.close(/^Sit a while$/);
  t.SLOT_HOOKS.splice(t.SLOT_HOOKS.indexOf(hook), 1);
  const said = fact(t, 'said', 'zann'), probe = fact(t, 'probe', 'zann');
  ok(!!said && said.knownBy.includes('zstr'), 'what the choice itself makes public, the panel\'s people know', J(said));
  ok(!!probe && !probe.knownBy.includes('zstr') && probe.witness === null, 'what the turn of the slot it passed brings, they do not', J(probe));
  A.closeAll();
  ok(A.errors.length === 0, 'no page errors (gossip, the turn of a slot)', A.errors.join(' | '));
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
  const open = S().ult.filter(x => x.kind && !x.done), due0 = open.map(x => x.due), lab0 = open.map(x => x.label);
  for (const f of t.GAP_HOOKS) f(5);
  ok(J(open.map(x => x.due)) === J(due0.map(d => d + 5)), 'days off the calendar (a gap, time served) move a demand\'s day with them');
  const W7 = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], when = l => / by (\w+) (\w+)$/.exec(l) || [];
  ok(open.every((x, i) => W7.indexOf(when(x.label)[1]) === (W7.indexOf(when(lab0[i])[1]) + 5) % 7 && when(x.label)[2] === when(lab0[i])[2]),
    'and its label names the day it now falls due', J([lab0, open.map(x => x.label)]));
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
  // A pack's own words for a demand are kept as written when its day moves.
  A.tap(() => { S().ult.length = 0; u = t.demandAdd('zann', {tpl: 'pay', n: 10, slots: 6, label: 'Square up with Ann', shown: 1}); });
  for (const f of t.GAP_HOOKS) f(2);
  ok(u.label === 'Square up with Ann' && u.own === 1, 'a demand a pack worded keeps its words when its day moves', J(u));
  ok(A.errors.length === 0, 'no page errors (demands, met)', A.errors.join(' | '));
}
{
  // A demand nobody has heard yet: "Skip to …" stops for it, and its window starts when it is first said.
  const A = await start(['zann']), {t, api} = A, S = () => t.S;
  A.day2();
  const nf = t.nextFixed(), n0 = t.now();
  // Made outside a tap, as one made inside the skip is: its scene waits for the next render.
  const u = t.demandAdd('zann', {tpl: 'pay', n: 10, slots: 2}), lab0 = u.label;
  ok(!!u && !u.shown && !!nf && nf.abs > n0 + 2 && u.due * 4 + u.dueSl === n0 + 2, 'an unheard demand due in two slots, and something fixed further on to skip to', J([u, nf && nf.abs, n0]));
  t.skipTo();
  ok(t.now() === n0 + 1 && !u.shown, 'skipping stops a slot on, since someone wants a word', J([t.now(), n0]));
  A.tap(() => {});
  ok(A.title() === 'Ann' && u.shown === 1 && u.due * 4 + u.dueSl === t.now() + 2 && u.label !== lab0 && /^Pay Ann \$10 by \w+ \w+$/.test(u.label),
    'heard a slot late, it gets its whole window from then, and its label names the new day', J([u, t.now(), lab0]));
  A.closeAll();
  ok(A.errors.length === 0, 'no page errors (demands, heard late)', A.errors.join(' | '));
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
  // Her jealousy is held at 75 the whole way, so only the once-in-three-days rule can keep her from the door.
  g = 8; while (g-- && at(t) !== 'L0 wd4 m') { A.closeAll(); A.tap(() => { t.pp('zcla').jl = 75; t.rest(); }); }
  ok(at(t) === 'L0 wd4 m' && t.where('zann') === 'casa' && u.ovd === 1 && t.pp('zcla').jl >= 60 && t.where('zcla') === 'dock', 'on the day it falls due she comes to where you stay; the jealous one, at 60 or more, only once in three days', at(t) + ' ' + t.where('zann') + ' ' + t.where('zcla') + ' ' + t.pp('zcla').jl);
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
  // Days the calendar jumps over (time served, a gap between legs) are not days untouched.
  A.closeAll();
  A.tap(() => { delete c.clk['drift:zcla']; S().tab = {last: 5}; Object.assign(pm, {cx: S().dn - 1, sp: 40, mood: 'up'}); c.dn = -1; t.conseqTick(); });
  ok(pm.sp === 40, 'one day untouched is not four');
  const dn0 = S().dn;
  A.tap(() => { t.serve(3); t.conseqTick(); });
  A.closeAll();
  ok(S().dn === dn0 + 3 && pm.sp === 40 && !c.clk['drift:zcla'] && J(c.off.slice(-1)) === J([[S().dn - 1, 2]]), 'three days served do not make someone you are seeing feel untouched', J([S().dn - dn0, pm.sp, c.off]));
  A.tap(() => { S().dn += 2; c.dn = -1; t.conseqTick(); });
  ok(pm.sp === 32 && c.clk['drift:zcla'] === S().leg, 'two ordinary days after it make four, and then they cool', J([pm.sp, c.off]));
  A.closeAll(); pm.sp = 40;
  const n0 = c.off.length;
  A.tap(() => { c.lg = 'L9'; S().dn += 5; t.conseqTick(); });
  ok(c.off.length === n0 + 1 && J(c.off[n0]) === J([S().dn - 1, 4]) && c.lg === S().leg, 'the days a new leg jumped over are kept the same way', J(c.off));
  A.tap(() => { S().dn += 3; t.conseqTick(); });
  ok(c.off.length === n0 + 1, 'days that pass within a leg are not', J(c.off));
  A.closeAll();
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
  // With the sweep's own three days cleared, only the day's limit can stop a second one.
  const col0 = c.col; c.col = {};
  ok(api.go('dock') === true && !api.scene(), 'one collision a day');
  c.col = col0;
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
  ok(!A.labels().includes('Tell the truth'), 'with nothing kept from them about Marin, it is jealousy with nothing to find', A.labels().join('|'));
  A.closeAll();
  // An open secret about the one you stand with, kept from them, is what they walk in on: they confront you with it,
  // and word of it reaching them later does not bring a second confrontation.
  A.tap(() => { S().at = 'casa'; t.pp('zcla').jl = 50; t.fxDo('marin', {secret: ['zcla', 30, 'love']}); c.colDn = -1; c.col = {}; t.pp('zcla').jl = 70; });
  A.closeAll();
  const kf = fact(t, 'kiss', 'marin');
  A.tap(() => { c.ov.marin = {at: 'dock', abs: t.now()}; c.ov.zcla = {at: 'casa', abs: t.now()}; });
  ok(!!kf && !kf.knownBy.includes('zcla'), 'a kiss with Marin that Clara has not heard of', J(kf));
  ok(api.go('dock') === true && A.title() === 'Clara' && A.labels().includes('Tell the truth') && J(kf.cf) === '["zcla"]' && kf.knownBy.includes('zcla'),
    'walking in on you with Marin, Clara confronts you with the secret, and the bus marks it confronted', A.title() + ' ' + A.labels().join('|') + J(kf));
  A.close(/Walk out/); A.closeAll();
  ok(!S().pend.some(e => /^conf:/.test(e)), 'nothing queues a second confrontation', J(S().pend));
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

// ---------- resistance ----------
const RZ = ['zhate', 'zfrost', 'zgia', 'zliar', 'zbeg', 'ztreat', 'zdeal', 'zann', 'zcla'];
// One menu push at k: talk, pick the entry, and take "Go on" if a line plays. Whatever the new slot brings is closed.
const push = (A, k, re) => { A.closeAll(); A.api.talkTo(k); A.close(re); if (A.api.scene() && A.labels().includes('Go on')) A.close(/^Go on$/); };
{
  // Listen, the count of a day's pushes, and a danger stance that is not cold
  const A = await start(RZ), {t, api} = A, S = () => t.S, p = t.pp('marin');
  A.day2();
  Object.assign(p, {b: 30, t: 50, mood: 'flat'});
  push(A, 'marin', /^Listen$/);
  ok(p.b === 32 && p.t === 51 && at(t) === 'L0 wd2 e', 'listening lands: bond two, trust one, and the slot', J([p.b, p.t]) + at(t));
  A.closeAll(); let b1 = p.b, t1 = p.t;
  push(A, 'marin', /^Listen$/);
  ok(p.b === b1 && p.t === t1 && at(t) === 'L0 wd2 n', 'a second Listen the same day plays and lands nothing', J([p.b, p.t, b1, t1]) + at(t));
  A.closeAll(); S().tab = {lastBand: 'dnf'}; b1 = p.b; const sp1 = p.sp;
  ok(t.HOOK.resist('marin', 'joke', 1) === null, 'someone whose danger stance is proud is not refused after a DNF');
  push(A, 'marin', /^Joke$/);
  ok(p.b === b1 + 1 && p.sp > sp1 && p.shut == null && at(t) === 'L0 wd3 m', 'so the joke lands, and a loved tone warms spark', J([p.b, b1, p.sp, sp1]) + at(t));
  A.closeAll(); p.mood = 'flat'; b1 = p.b;
  push(A, 'marin', /^Joke$/);
  ok(p.b === b1 + 1 && at(t) === 'L0 wd3 a', 'the first joke of a new day lands', J([p.b, b1]) + at(t));
  A.closeAll(); b1 = p.b; t1 = p.t; let s1 = p.sp;
  push(A, 'marin', /^Joke$/);
  ok(p.b === b1 && p.t === t1 && p.sp === s1 && p.shut == null && at(t) === 'L0 wd3 e', 'the second of a day plays its line and lands nothing', J([p.b, b1, p.sp, s1]) + at(t));
  A.closeAll(); b1 = p.b; t1 = p.t; const m1 = p.mood;
  api.talkTo('marin'); A.close(/^Joke$/);
  ok(A.title() === 'Marin' && t.modal.cur[3].cap === 'Short answers.' && J(A.labels()) === J(['Go on']), 'the third is a shut-down: one panel of how they are when cold', A.title() + J(t.modal.cur[3]));
  A.close();
  ok(p.b === b1 - 2 && p.t === t1 - 1 && p.mood === 'down' && m1 === 'flat' && p.shut === S().dn - (at(t) === 'L0 wd3 n' ? 0 : 1) && at(t) === 'L0 wd3 n' && t.lockOf('marin') === null,
    'it costs bond two and trust one, their mood drops a step, and the slot is spent', J([p.b, b1, p.t, t1, p.mood, p.shut]) + at(t));
  ok(S().log.some(l => l.x === 'You pushed Marin too far today.'), 'and the log says why');
  A.closeAll(); b1 = p.b; t1 = p.t;
  api.talkTo('marin'); A.close(/^Joke$/); A.close();
  ok(!!t.lockOf('marin') && p.lockUntil === p.shut + 2 && p.b === b1 - 4 && p.t === t1 - 4 && p.mood === 'cold' && !!fact(t, 'walkout', 'marin'),
    'a second shut-down inside two days is a lockout: two days, bond and trust down four, and the town hears', J([p.lockUntil, p.shut, p.b, b1, p.t, t1, p.mood]));
  ok(A.errors.length === 0, 'no page errors (resistance, the day\'s count)', A.errors.join(' | '));
}
{
  // a hated tone, a cold mood nobody earned, and what listening does to it
  const A = await start(RZ), {t, api} = A, S = () => t.S;
  t.packAdd('zz', {people: ZZ, lines: linesFor(RZ)});
  const h = t.pp('zhate'), a = t.pp('zann');
  Object.assign(h, {b: 20, t: 50, mood: 'flat'});
  const sl0 = t.now();
  api.talkTo('zhate'); A.close(/^Joke$/);
  ok(A.title() === 'Hale' && t.modal.cur[3].cap === 'Arms folded. Nothing for you.', 'a joke at someone who hates the funny tone is shut down, with their own cold line', A.title() + J(t.modal.cur[3]));
  A.close();
  ok(h.b === 18 && h.t === 49 && h.mood === 'down' && h.shut === S().dn && t.now() === sl0 + 1 && t.lockOf('zhate') === null,
    'the exact price: bond 20 to 18, trust 50 to 49, mood flat to down, the slot, and nothing the joke would have given', J([h.b, h.t, h.mood, h.shut, t.now(), sl0]));
  ok(S().log.some(l => l.x === 'Wrong note. Hale hates that tone.'), 'the log names the tone');
  // a rolled cold
  A.closeAll(); Object.assign(a, {b: 20, t: 50, mood: 'cold'}); delete a.coldDn;
  api.talkTo('zann'); A.close(/^Joke$/); A.close();
  ok(a.b === 19 && a.t === 50 && a.mood === 'cold' && a.shut == null, 'a cold mood you did not earn costs bond one and nothing else', J([a.b, a.t, a.mood, a.shut]));
  A.closeAll();
  api.talkTo('zann'); A.close(/^Joke$/); A.close();
  ok(a.b === 18 && a.t === 50 && a.mood === 'cold' && t.lockOf('zann') === null && a.shut == null && at(t) === 'L0 wd2 e', 'and a second time the same: it never counts toward a lockout', J([a.b, a.t, a.shut]) + at(t));
  ok(t.HOOK.resist('zann', 'joke', 1) === 'cold', 'while they are cold every joke would be refused');
  ok(t.HOOK.heartOk('zcla', {heart: true}) === true, 'a deep move shows for someone in an ordinary mood');
  Object.assign(t.pp('zcla'), {mood: 'cold'}); delete t.pp('zcla').coldDn;
  ok(t.HOOK.heartOk('zcla', {heart: true}) === true, 'and a cold mood you did not earn never hides it');
  t.pp('zcla').coldDn = S().dn;
  ok(t.HOOK.heartOk('zcla', {heart: true}) === false && t.HOOK.resist('zcla', 'deep', 1) === 'cold', 'a cold you earned does');
  // listening thaws
  A.closeAll(); a.b = 20;
  push(A, 'zann', /^Listen$/);
  ok(a.mood === 'down' && a.b === 22 && a.t === 51 && at(t) === 'L0 wd2 n', 'listening thaws a cold mood to down, and lands', J([a.mood, a.b, a.t]) + at(t));
  ok(t.HOOK.resist('zann', 'joke', 1) === null, 'and a joke would go ahead again');
  ok(A.errors.length === 0, 'no page errors (resistance, tone and cold)', A.errors.join(' | '));
}
{
  // a gate, the front doors and the deep moves
  const A = await start(RZ), {t, api} = A, S = () => t.S, W = A.w.__world, g = t.pp('zgia');
  t.packAdd('zz', {people: ZZ, lines: linesFor(RZ)});
  Object.assign(g, {b: 40, t: 50, sp: 40, st: 1, mood: 'flat'});
  ok(at(t) === 'L0 wd1 e' && !t.whenOk('zgia', {gate: true}), 'Gia gives real time only to someone with a win, and you have none', at(t));
  const m0 = api.talkMenu('zgia').map(m => m.label);
  ok(m0.includes('Flirt ♥') && !m0.some(x => /^Slip away with Gia/.test(x)) && !m0.some(x => /start seeing each other/.test(x)), 'under her gate the front door stays (Flirt) and the deep moves are hidden (Slip away, defining it)', m0.join(' | '));
  ok(W.wRelDateOk('zgia') === false && W.wRelDefineStep('zgia') === null && t.HOOK.heartOk('zgia', {heart: true}) === false && t.HOOK.heartOk('zgia', {heart: true, gate: 'ask'}) === true, 'as the engine reads it');
  const h0 = S().hearts.n, sl0 = t.now();
  api.talkTo('zgia'); A.close(/^Flirt ♥$/);
  ok(A.title() === 'Gia' && J(t.modal.cur[3].say) === J([['zgia', 'Win something first.']]), 'the flirt is made and shut down with her gate\'s own line', J(t.modal.cur[3]));
  A.close();
  ok(g.b === 38 && g.t === 49 && g.sp === 37 && g.mood === 'down' && S().hearts.n === h0 && t.now() === sl0 + 1, 'bond two, trust one and spark three down; no ♥ of the day is spent', J([g.b, g.t, g.sp, g.mood, S().hearts.n]));
  // with the win
  A.closeAll(); S().tab = {wins: 1};
  const m1 = api.talkMenu('zgia').map(m => m.label);
  ok(at(t) === 'L0 wd1 n' && m1.some(x => /^Slip away with Gia/.test(x)) && m1.some(x => /start seeing each other/.test(x)) && W.wRelDateOk('zgia') === true, 'with a win the deep moves are offered', at(t) + ' ' + m1.join(' | '));
  A.rest(1); A.closeAll();
  ok(at(t) === 'L0 wd2 a', 'the next day', at(t));
  const sp0 = g.sp, hh = S().hearts.dn === S().dn ? S().hearts.n : 0;
  push(A, 'zgia', /^Flirt ♥$/);
  ok(g.sp === sp0 + 3 && S().hearts.dn === S().dn - (at(t) === 'L0 wd2 e' ? 0 : 1) && S().hearts.n === hh + 1, 'and the flirt lands: spark three, one ♥ of the day', J([g.sp, sp0, S().hearts]));
  ok(A.errors.length === 0, 'no page errors (resistance, the gate)', A.errors.join(' | '));
}
{
  // conduct, a treat, a date, a text
  const A = await start(RZ), {t, api} = A, S = () => t.S, W = A.w.__world, k3 = A.w.__k3, R = (k, kind) => t.HOOK.resist(k, kind, 1);
  t.packAdd('zz', {people: ZZ, lines: linesFor(RZ)});
  A.day2();
  S().tab = {lastBand: 'back'};
  ok(R('zfrost', 'joke') === 'losing_face' && R('zann', 'joke') === null && R('marin', 'joke') === null, 'after a finish at the back, someone whose danger stance is cold refuses; nobody else does');
  S().tab = {lastBand: 'pts'};
  ok(R('zfrost', 'joke') === null, 'a finish in the points is no loss of face');
  Object.assign(t.pp('zliar'), {lied: 1, t: 40});
  ok(R('zliar', 'joke') === 'lying', 'a liar is refused by someone who will not stand lying, while their trust is under 50');
  t.pp('zliar').t = 55;
  ok(R('zliar', 'joke') === null, 'not once it is back to 50');
  ok(R('zdeal', 'banter') === null, 'someone who will not stand snitching has nothing against you yet');
  A.tap(() => t.fxDo(null, {flag: 'tr_informant'}));
  ok(R('zdeal', 'banter') === 'snitching' && R('zann', 'banter') === null, 'the informant flag ends that, with them only');
  A.tap(() => t.fxDo(null, {unflag: 'tr_informant'}));
  t.pp('zann').t = 10;
  ok(R('zann', 'joke') === 'low' && R('zann', 'text') === 'low' && R('zann', 'listen') === null, 'someone done with you (trust under 20) refuses every push; listening is never one');
  t.pp('zann').t = 50;
  ok(!S().pp.zann.rx && !S().pp.zfrost.rx && S().pp.zfrost.shut == null && S().pp.zfrost.b === 5, 'looking writes nothing: no count, no shut-down, no price');
  // begging: the second push of a kind in a day
  const d = t.pp('zdeal'); Object.assign(d, {b: 20, t: 50, mood: 'flat'});
  push(A, 'zdeal', /^Joke$/);
  ok(d.b === 21 && R('zdeal', 'joke') === 'begging' && R('zdeal', 'flirt') === null, 'for someone who cannot stand begging the first joke lands and a second the same day would be refused', J([d.b]));
  // a treat
  A.closeAll();
  const tr = t.pp('ztreat'); Object.assign(tr, {b: 20, t: 50, mood: 'cold'}); delete tr.coldDn; S().cash = 500;
  ok(api.talkMenu('ztreat').some(m => m.label === 'Buy a cold soda · $3' && !m.disabled), 'a treat is on the menu');
  api.talkTo('ztreat'); A.close(/^Buy a cold soda/); A.close();
  ok(S().cash === 500 && tr.b === 19, 'refused (a cold mood), it is not charged', J([S().cash, tr.b]));
  A.closeAll();
  ok(at(t) === 'L0 wd2 n' && api.talkMenu('ztreat').find(m => /^Buy/.test(m.label)).disabled === true, 'and one treat a day is all there is', at(t));
  A.rest(1); A.closeAll();
  ok(at(t) === 'L0 wd3 m', 'the next day', at(t));
  tr.mood = 'flat'; S().cash = 500;
  api.talkTo('ztreat'); A.close(/^Buy a cold soda/); A.closeAll();
  ok(S().cash === 497 && tr.b === 22, 'a treat that lands costs its price and gives bond three', J([S().cash, tr.b]));
  // a date asked of someone you made cold
  const p = t.pp('marin');
  A.tap(() => { k3.setSt('marin', 2); Object.assign(p, {b: 40, t: 50, sp: 40, mood: 'cold', coldDn: S().dn, cx: S().dn}); });
  ok(at(t) === 'L0 wd3 a', 'Afternoon', at(t));
  const dc0 = p.dc || 0, at0 = S().at, cash0 = S().cash;
  api.talkTo('marin');
  ok(A.labels().some(x => /^Take Marin out: The sandbar raft-up/.test(x)), 'asking someone out stays on the menu', A.labels().join(' | '));
  A.close(/^Take Marin out: The sandbar/); A.close();
  ok(S().cash === cash0 && (p.dc || 0) === dc0 && S().at === at0 && p.b === 38 && p.t === 49 && p.sp === 37, 'asked of someone you made cold it is refused: nothing paid, no date, bond two, trust one and spark three down', J([S().cash, cash0, p.dc, S().at, p.b, p.t, p.sp]));
  // A date at a place closed to you is not offered, since the date would walk you in. (The dock yields to the story here,
  // since a beat waits there, so it is closed by standing in for HOOK.closed, which the plan check below covers itself.)
  A.closeAll();
  const dockDate = () => A.labels().filter(x => /^Take Marin out: (Stilt houses|The sandbar)/.test(x));
  const closed0 = t.HOOK.closed;
  A.tap(() => Object.assign(p, {mood: 'flat', coldDn: null}));
  t.HOOK.closed = at => at === 'dock';
  api.talkTo('marin');
  ok(dockDate().length === 0, 'a date at a place closed to you is not on the menu', at(t) + ' ' + A.labels().join(' | '));
  A.close(/^Leave$/);
  t.HOOK.closed = closed0;
  api.talkTo('marin');
  ok(dockDate().length === 1, 'with the door open it is', at(t) + ' ' + A.labels().join(' | '));
  A.close(/^Leave$/);
  A.tap(() => Object.assign(p, {mood: 'cold', coldDn: S().dn}));
  // a text
  A.closeAll();
  const a = t.pp('zann'); Object.assign(a, {b: 20, t: 50, mood: 'cold', coldDn: S().dn, cx: -5});
  const sl0 = t.now();
  A.tap(() => W.runSendText('zann')); A.close(/^Check in/);
  ok(A.title() === 'Text · Ann' && t.modal.cur[3].cap === 'Left on read.' && J(A.labels()) === J(['Put phone away']), 'a text to someone you made cold is left on read', A.title() + J(t.modal.cur[3]));
  A.close();
  ok(a.b === 18 && a.t === 49 && a.cx === -5 && t.now() === sl0 && W.wCanText('zann') === false, 'it costs as a shut-down does, is no contact, spends no slot, and was today\'s text', J([a.b, a.t, a.cx]));
  ok(A.errors.length === 0, 'no page errors (resistance, conduct)', A.errors.join(' | '));
}
{
  // begging at the end, and what getting back together takes
  const A = await start(RZ), {t, api} = A, S = () => t.S, W = A.w.__world, k3 = A.w.__k3;
  const bea = t.pp('zbeg'), cla = t.pp('zcla');
  A.tap(() => { k3.setSt('zbeg', 3); k3.setSt('zcla', 3); bea.t = 60; cla.t = 60; bea.cx = cla.cx = S().dn; });
  A.tap(() => t.dispatch('end:zcla')); A.close(/one more chance/);
  ok(cla.st === 8, 'asked for one more chance at trust 50, a partner agrees to a break');
  A.closeAll();
  A.tap(() => t.dispatch('end:zbeg')); A.close(/one more chance/);
  ok(bea.st === 4, 'someone who cannot stand begging ends it instead');
  A.closeAll();
  Object.assign(cla, {b: 40, t: 38, jl: 0});
  A.tap(() => W.runClearAir('zcla')); A.close(/^Own what you got wrong/); A.closeAll();
  ok(cla.st === 8 && cla.t === 44, 'clearing the air at trust under 45 does not bring a break back together', J([cla.st, cla.t]));
  A.tap(() => { S().sec.push({k: 'marin', o: 'zcla', w: 30, kind: 'love', day: S().dn, src: [], out: 1, via: 'clip'}); });
  A.tap(() => W.runClearAir('zcla')); A.close(/^Own what you got wrong/); A.closeAll();
  ok(cla.st === 8 && cla.t === 50, 'nor at 45 while something kept from them is out in the open', J([cla.st, cla.t]));
  A.tap(() => { S().sec[0].done = 1; });
  A.tap(() => W.runClearAir('zcla')); A.close(/^Own what you got wrong/); A.closeAll();
  ok(cla.st === 3, 'settled, and with the trust, it does', J([cla.st, cla.t]));
  ok(A.errors.length === 0, 'no page errors (resistance, endings)', A.errors.join(' | '));
}
{
  // on the 3D dock
  const A = await start(RZ), {t, api} = A, S = () => t.S, H = A.w.__hub3, E = [];
  Object.assign(A.w.HS, {hub: () => true, hubEmote: (id, em, line, badge) => E.push({id, em, line, badge}), hubFocus() {}, hubFollow() {}, hubActivity() {}, hubStopActivity() {}});
  const last = () => E[E.length - 1] || {};
  const p = t.pp('marin'), g = t.pp('zgia');
  Object.assign(p, {b: 30, t: 50, cx: -5}); Object.assign(g, {b: 40, t: 50, sp: 40, mood: 'flat'});
  A.tap(() => t.lockSet('marin'));
  const b0 = p.b, t0 = p.t, sl0 = t.now();
  H.walk3Open();
  ok(H.isOn() === true, 'the 3D dock opens (stubbed)', A.errors.join(' | '));
  H.walk3Quick('marin', 'emote');
  ok(last().id === 'marin' && last().line === 'Short answers.' && last().badge === 'Not speaking to you' && p.b === b0 && p.cx === -5, 'a wave at someone who is not speaking to you gets one cold caption, and nothing lands', J(last()));
  H.walk3Quick('marin', 'flirt'); H.walk3BanterOpen('marin', 'banter'); H.walk3BanterReply('warm');
  ok(p.b === b0 && p.t === t0 && p.cx === -5 && last().line === 'Short answers.', 'so do a flirt and banter', J([p.b, p.t, p.cx]));
  H.walk3DlgClose();
  H.walk3Follow('marin');
  ok(H.comp() === null && H.walk3DoActivity('marin', 'lookout') === false, 'they will not walk with you or do anything together');
  // a flirt on the dock is a flirt
  H.walk3Quick('zgia', 'flirt');
  ok(last().id === 'zgia' && last().line === 'Win something first.' && last().badge === 'Shut down' && g.b === 38 && g.t === 49 && g.sp === 37 && t.now() === sl0,
    'a flirt on the dock under someone\'s gate is shut down with their line: the same price, and no slot', J([last(), g.b, g.t, g.sp]));
  S().tab = {wins: 1}; g.rx = null; g.shut = null;
  const sp0 = g.sp;
  H.walk3Quick('zgia', 'flirt');
  ok(g.sp === sp0 + 2 && last().em === 'flirt', 'with the gate passed it lands as it did', J([g.sp, sp0, last()]));
  H.walk3Close();
  ok(A.errors.length === 0, 'no page errors (the 3D dock)', A.errors.join(' | '));
}
{
  // Friendly rounds ask too: a wave, banter and a round together on the dock, a round at the bar with the one walking with
  // you, a hangout, and a live line's plan for one. Lyle will not stand a liar: a lie on record at trust under 50.
  const A = await start(RZ), {t, api} = A, S = () => t.S, H = A.w.__hub3, K = A.w.__k8, E = [];
  Object.assign(A.w.HS, {hub: () => true, hubEmote: (id, em, line, badge) => E.push({id, em, line, badge}), hubFocus() {}, hubFollow() {}, hubActivity() {}, hubStopActivity() {}});
  const last = () => E[E.length - 1] || {};
  const l = t.pp('zliar'), ws = () => S().w || {};
  Object.assign(l, {b: 40, t: 40, lied: 1, mood: 'flat'});
  const sl0 = t.now();
  H.walk3Open();
  H.walk3Quick('zliar', 'emote');
  ok(last().id === 'zliar' && last().badge === 'Shut down' && l.b === 38 && l.t === 39 && l.shut === S().dn && t.now() === sl0,
    'a wave at someone who will not stand your conduct is shut down, at a shut-down\'s price and no slot', J([last(), l.b, l.t, l.shut]));
  H.walk3BanterOpen('zliar', 'banter'); H.walk3BanterReply('warm');
  ok(l.b === 38 && l.t === 39 && last().badge === 'Shut down', 'banter the same day is refused at no further cost', J([l.b, l.t, last()]));
  H.walk3DlgClose();
  ok(H.walk3DoActivity('zliar', 'lookout') === true, 'a round together can still be started');
  H.walk3ActivityChoice('watch');
  ok(l.b === 38 && l.t === 39 && last().badge === 'Shut down' && !(ws().hubCoop || {})['zliar:lookout'] && H.isOn(), 'and is refused at no further cost, and not used up for the day', J([l.b, l.t, last(), ws().hubCoop]));
  H.walk3DlgClose();
  H.walk3Follow('zliar');
  ok(H.comp() === 'zliar', 'he will still walk with you');
  H.walk3Spot('bar');
  A.close(/^Grab a round with Lyle/);
  ok(l.b === 38 && l.t === 39 && ws().hubBarDay !== S().dn, 'a round at the bar with him is refused too, and the bar is not used up', J([l.b, l.t, ws().hubBarDay]));
  H.walk3Close(); A.closeAll();
  // a hangout, asked for in a live line: refused, the plan's own bond and trust do not come with it
  A.tap(() => { l.shut = null; l.rx = null; });
  const b1 = l.b, t1 = l.t;
  A.tap(() => K.sayRunPlan({k: 'zliar', kind: 'hangout', id: 'pz1', act: 'lookout'}));
  ok(A.title() === 'Lyle' && J(A.labels()) === J(['Go on']) && l.b === b1 - 2 && l.t === t1 - 1 && l.shut === S().dn, 'a hangout he is asked to is shut down in its place, and the plan gives nothing', J([A.title(), A.labels(), l.b, l.t]));
  A.close(/^Go on$/); A.closeAll();
  // the same with nothing against you lands as before: the plan's bond and trust, then the hangout itself
  A.tap(() => { l.lied = 0; l.shut = null; l.rx = null; l.mood = 'flat'; });
  const b2 = l.b, t2 = l.t;
  A.tap(() => K.sayRunPlan({k: 'zliar', kind: 'hangout', id: 'pz2', act: 'lookout'}));
  ok(l.b === b2 + 2 && l.t === t2 + 2 && A.title() === 'Lyle' && A.labels().length > 1, 'with nothing held against you the hangout plays as it did', J([l.b, l.t, A.labels()]));
  A.closeAll();
  // A flirt asked on the dock that sets off a scene (here a confrontation already waiting) closes the dock for it, and
  // the reply stops there instead of writing to a dialog that is gone.
  const g = t.pp('zgia');
  Object.assign(g, {b: 40, t: 50, sp: 40, mood: 'flat', shut: null, rx: null}); S().tab = {wins: 1};
  H.walk3Open(); H.walk3BanterOpen('zgia', 'banter');
  S().pend.push('conf:-1:zcla');
  const e0 = A.errors.length;
  H.walk3BanterReply('flirt');
  ok(A.errors.length === e0 && !H.isOn() && A.title() === 'Clara', 'a flirt on the dock that sets off a scene: the dock steps aside for it, and nothing breaks', J([A.errors.slice(e0), H.isOn(), A.title()]));
  A.closeAll();
  H.walk3Open(); H.walk3DoActivity('zgia', 'bar');
  S().pend.push('conf:-1:zcla');
  H.walk3ActivityChoice('flirt');
  ok(A.errors.length === e0 && !H.isOn() && A.title() === 'Clara', 'and the same for leaning in over a drink together', J([A.errors.slice(e0), H.isOn(), A.title()]));
  A.closeAll();
  ok(A.errors.length === 0, 'no page errors (friendly rounds)', A.errors.join(' | '));
}

// ---------- live lines: what a reply can do against you ----------
// Every reply here is a fake handed straight to the landing (talk.js sayLand): no network, no model. The model only asks;
// these check that the game decides, with each action's precondition and without it.
{
  const A = await start(['zann', 'zstr', 'zal', 'zven', 'zriv', 'zcla', 'zgia', 'zshr', 'zshc', 'zgate', 'zrov', 'boyd', 'vos', 'rory']), {t, api} = A, S = () => t.S, K = A.w.__k8;
  const reply = o => Object.assign({say: 'A line.', bond: 0, trust: 0, spark: 0, grudge: 0, mood: 'flat', note: '', action: 'none', stake: 0, actionTitle: ''}, o);
  // A reply lands in the visit that is open; fresh starts a new visit first, as walking up again would.
  const land = (k, o, fresh = true) => { if (fresh) { A.tap(() => t.HOOK.shut()); K.SAY.v = null; } K.sayLand(k, 'words', reply(o)); };
  const set = (k, o) => Object.assign(t.pp(k), o);
  const box = () => !!A.R.getElementById('say');
  const panel = () => api.scene() ? api.scene().choices.map(c => c.label).join('|') : '';
  ok(at(t) === 'L0 wd1 e' && typeof K.sayLand === 'function', 'the landing is reachable in the fixture, on an Evening', at(t));

  // walk_out
  set('zann', {b: 30, t: 50, mood: 'down'});
  land('zann', {say: 'We are done here.', mood: 'cold', action: 'walk_out'});
  let p = t.pp('zann');
  ok(!t.lockOf('zann') && p.mood === 'cold' && p.coldDn === S().dn && p.b === 30 && p.t === 50 && box(),
    'a reply that turns cold and walks out in one breath has not earned it: the mood drops, nobody walks, the box stays', J([t.lockOf('zann'), p.mood, p.b, p.t]));
  ok(K.sayNeg('zann').includes('walk_out') && !K.sayNeg('zann').includes('spread_rumor'), 'but a second line that lands badly would earn it, and the next request says so', J(K.sayNeg('zann')));
  land('zann', {say: 'Get off my dock.', bond: -6, trust: -8, mood: 'cold', action: 'walk_out'}, false);
  ok(!!t.lockOf('zann') && t.lockOf('zann').until === S().dn + 2 && p.b === 26 && p.t === 46 && t.lockOf('zann').why === 'walkout',
    'the second line that lands badly earns the walk-out: two days, at its own price (bond 4, trust 4) in place of the line\'s', J([t.lockOf('zann'), p.b, p.t]));
  ok(!box() && panel() === 'Go on' && /Get off my dock\./.test(A.R.getElementById('sheet').textContent) && /done talking to you/.test(A.R.getElementById('sheet').textContent),
    'it plays as one panel: what they said, what it did, and one way out', panel());
  ok(K.sayLeft('zann') === 0 && !!fact(t, 'walkout', 'zann'), 'no more lines go through, and the town hears of it');
  const sl0 = at(t); A.close();
  ok(at(t) !== sl0, 'leaving the panel spends the slot', sl0 + ' -> ' + at(t));
  A.closeAll();
  set('zstr', {b: 30, t: 15});
  land('zstr', {say: 'No.', action: 'walk_out'});
  ok(!!t.lockOf('zstr'), 'someone already done with you when you walked up walks out on the first line');
  set('zal', {b: 30, t: 50, shut: S().dn});
  land('zal', {say: 'No.', action: 'walk_out'});
  ok(!!t.lockOf('zal'), 'so does someone who shut you down earlier today');

  // the forced walk-out
  set('zgate', {b: 40, t: 60, mood: 'up'});
  land('zgate', {say: 'Liar.', trust: -99});
  p = t.pp('zgate');
  ok(p.t === 52 && !t.lockOf('zgate') && box(), 'one bad line costs trust 8 at most, and the conversation goes on', J([p.t, t.lockOf('zgate')]));
  land('zgate', {say: 'Liar.', trust: -8, bond: 3}, false);
  ok(p.t === 44 && p.b === 43 && !!t.lockOf('zgate') && panel() === 'Go on', 'at a day\'s losses of trust 16 they walk out by themselves: the line is kept and costs nothing more', J([p.t, p.b, t.lockOf('zgate')]));
  ok(S().said.pp.zgate.lt === -16 && S().said.pp.zgate.t === 0 && S().said.pp.zgate.b === 3 && S().said.pp.zgate.neg === 2, 'the day keeps gains and losses apart', J(S().said.pp.zgate));

  // revoke_access
  A.tap(() => t.HOOK.shut());
  set('zven', {b: 30, t: 50, mood: 'flat'});
  K.SAY.v = null;
  ok(t.venueOf('zven') === 'club' && !K.sayNeg('zven').includes('revoke_access'), 'Ven has a place of her own, and no cause to close it');
  land('zven', {say: 'Out.', action: 'revoke_access'});
  ok(!t.banAt('club') && !t.lockOf('zven') && box(), 'revoke_access without cause is dropped, and so is the walk-out it falls back to');
  A.tap(() => t.HOOK.shut());
  S().said = null; set('zven', {t: 20}); K.SAY.v = null;
  ok(K.sayNeg('zven').includes('revoke_access') && K.sayBody('zven', 'x', false).caps.neg.includes('revoke_access'), 'at trust under 25 the request says she could');
  land('zven', {say: 'You are not coming back in.', action: 'revoke_access'});
  p = t.pp('zven');
  ok(!!t.banAt('club') && t.banAt('club').by === 'zven' && p.t === 17 && panel() === 'Go on' && /not welcome at/.test(A.R.getElementById('sheet').textContent),
    'with cause her place is closed to you and trust drops 3', J([t.banAt('club'), p.t]));
  A.tap(() => t.HOOK.shut());
  ok(api.go('club') === false, 'and the door really is shut');
  A.closeAll();
  S().said = null; set('zrov', {b: 30, t: 50, shut: S().dn});
  land('zrov', {say: 'Out.', action: 'revoke_access'});
  ok(t.venueOf('zrov') === null && !!t.lockOf('zrov') && Object.keys(S().bans).length === 1, 'someone with no place of their own who has cause walks out instead', J([t.venueOf('zrov'), t.lockOf('zrov'), S().bans]));

  // spread_rumor
  A.tap(() => t.HOOK.shut());
  S().said = null; set('zriv', {b: 20, t: 50, mood: 'flat'});
  const press0 = S().press.length;
  land('zshr', {say: 'I will tell everyone.', bond: -2, action: 'spread_rumor'});
  ok(S().press.length === press0 && !fact(t, 'blind'), 'someone who is no rival, partner, ex or head of a lane spreads nothing', J(S().press.length));
  land('zriv', {say: 'People should know.'});
  ok(S().press.length === press0 && box() && !t.pp('zriv').sprDn && !S().said.pp.zriv.neg, 'a rival who asks for nothing, on a line that lands well enough, spreads nothing', J(S().said.pp.zriv));
  A.tap(() => t.rumorLog({tag: 'kiss', target: 'zcla', secret: 1, witness: 'zriv'}));
  const kiss = fact(t, 'kiss', 'zcla');
  S().said = null;
  // Asking to burn you is a line that landed badly, even with no number falling: it is counted as one and judged as one.
  land('zriv', {say: 'People should know what you are.', action: 'spread_rumor'});
  ok(kiss.leaked === 1 && kiss.via === 'rumor' && S().press.length === press0 + 1 && /^Blind item/.test(S().press[0].x) && t.pp('zriv').sprDn === S().dn && panel() === 'Go on' && S().said.pp.zriv.neg === 1,
    'a rival who asks to burn you, with no number falling, burns you: the secret they know is out, and the Feed has a blind item', J([kiss.leaked, kiss.via, S().press[0], S().said.pp.zriv]));
  ok(!/Clara|zcla/.test(S().press[0].x) && !/People should know/.test(J(S().press)) && !/People should know/.test(J(S().rumors)), 'the item names nobody, and none of the model\'s words are kept in it');
  S().said = null;
  land('zriv', {say: 'Again.', bond: -2, action: 'spread_rumor'});
  ok(S().press.length === press0 + 1, 'once a person in three days');

  // issue_ultimatum
  A.tap(() => t.HOOK.shut());
  S().said = null; set('boyd', {b: 30, t: 50, mood: 'flat'});
  land('boyd', {say: 'Friday.', action: 'issue_ultimatum', demand: 'pay'});
  ok(api.ultimatums().length === 0 && box(), 'nobody you owe nothing sets a deadline to pay');
  A.tap(() => { S().debt.boyd = 3000; S().debt.since = S().dn; });
  ok(J(K.sayDems('boyd')) === '["pay"]' && J(K.sayBody('boyd', 'x', false).caps.dem) === '["pay"]', 'a creditor can, and the request says which kind');
  land('boyd', {say: 'Friday. Every dollar.', action: 'issue_ultimatum', demand: 'none'});
  ok(api.ultimatums().length === 0, 'a deadline with no kind is dropped');
  land('boyd', {say: 'Friday. Every dollar.', action: 'issue_ultimatum', demand: 'pay', stake: 99999});
  let u = S().ult.find(x => x.k === 'boyd' && x.kind === 'demand');
  ok(!!u && u.tpl === 'pay' && u.n === 3000 && u.shown === 1 && u.stake === 'heat' && api.ultimatums().length === 1 && /^Pay Boyd \$3,000 by /.test(u.label) && panel() === 'Go on'
    && A.R.getElementById('sheet').textContent.includes(u.label), 'a real demand is made, for what is owed and not the model\'s number, and its panel shows it', J(u));
  S().said = null;
  land('boyd', {say: 'And another.', action: 'issue_ultimatum', demand: 'pay'});
  ok(S().ult.filter(x => x.k === 'boyd').length === 1, 'one open demand a person');
  A.tap(() => { t.HOOK.shut(); set('zcla', {b: 60, t: 60, sp: 60, st: 2, mood: 'up'}); set('zgia', {b: 50, t: 60, sp: 40, st: 2}); });
  S().said = null;
  ok(J(K.sayDems('zcla')) === '["drop"]', 'someone with a claim on you who knows of another can demand you end it');
  land('zcla', {say: 'Her or me.', action: 'issue_ultimatum', demand: 'drop'});
  u = S().ult.find(x => x.k === 'zcla' && x.kind === 'demand');
  ok(!!u && u.tpl === 'drop' && u.o === 'zgia' && /^End it with Gia by /.test(u.label), 'and the demand names her', J(u));
  S().said = null;
  // A race has to be possible: not while your ski is impounded, and not from someone done with you.
  S().impound = {why: 'test'};
  ok(!K.sayDems('zriv').includes('beat'), 'no date to be beaten by while your ski is impounded', J(K.sayDems('zriv')));
  S().impound = null;
  {const b0 = t.pp('zriv').b, t0 = t.pp('zriv').t; set('zriv', {b: -60, t: 0});
    ok(t.stage('zriv') < 0 && !K.sayDems('zriv').includes('beat'), 'nor from a racer who is done with you', J([t.stage('zriv'), K.sayDems('zriv')]));
    set('zriv', {b: b0, t: t0});}
  ok(K.sayDems('zriv').includes('beat'), 'otherwise a racer can', J(K.sayDems('zriv')));
  land('zriv', {say: 'Beat me. Saturday.', action: 'issue_ultimatum', demand: 'beat'});
  u = S().ult.find(x => x.k === 'zriv' && x.kind === 'demand');
  ok(!!u && u.tpl === 'beat' && u.o === 'zriv' && api.ultimatums().length === 3, 'a racer sets a date to be beaten by', J(u));
  S().said = null;
  land('zann', {say: 'x', action: 'issue_ultimatum', demand: 'beat'});
  ok(api.ultimatums().length === 3, 'and three open demands is the most there can be');
  A.tap(() => { for (const x of S().ult) x.done = 1; });

  // tip_heat
  A.tap(() => t.HOOK.shut());
  S().said = null; set('zriv', {b: 20, t: 50}); S().dirty = 500;
  const heat0 = S().heat;
  land('zriv', {say: 'I made a call.', action: 'tip_heat', heat: 20});
  ok(S().heat === heat0 && box(), 'a rival who still half trusts you tips nobody', J([heat0, S().heat]));
  set('zriv', {t: 20}); S().said = null; S().dirty = 0; S().debt.boyd = 0;
  land('zriv', {say: 'I made a call.', action: 'tip_heat', heat: 20});
  ok(S().heat === heat0, 'nor one with nothing to tell', J([heat0, S().heat]));
  S().dirty = 500; S().said = null; K.SAY.v = null;
  ok(K.sayNeg('zriv').includes('tip_heat'), 'with dirty money in your pocket and no trust left, the request says a tip could land');
  land('zriv', {say: 'I made a call.', action: 'tip_heat', heat: 99});
  ok(S().heat === heat0 + 25 && t.CQ().tipLeg === S().leg && panel() === 'Go on', 'the tip lands, held to 25 heat', J([heat0, S().heat, t.CQ().tipLeg]));
  S().said = null; set('zriv', {sprDn: null});
  land('zriv', {say: 'And again.', action: 'tip_heat', heat: 25});
  ok(S().heat === heat0 + 25, 'one tip a leg, whoever makes it');
  A.tap(() => { t.CQ().tipLeg = ''; S().heat = 70; S().desc = null; });
  S().said = null;
  land('zriv', {say: 'And again.', action: 'tip_heat', heat: 25});
  const bars = t.T().rules && t.T().rules.heat && t.T().rules.heat.bars || [20, 40, 60, 80, 95];
  ok(S().heat === bars[3] - 1 && !!S().desc && S().desc.seen.includes('zriv') && !S().pend.includes('raid'), 'a tip stops one under the fourth bar, and with two bars showing your hull is described', J([S().heat, S().desc]));
  A.tap(() => { t.CQ().tipLeg = ''; S().heat = 0; });
  S().said = null; set('zshc', {t: 20, lockUntil: null, banned: 0}); t.P.zshc.acts = ['tip_heat'];
  land('zshc', {say: 'I made a call.', action: 'tip_heat', heat: 25});
  ok(S().heat === 0, 'someone shielded from crime never tips the patrol, whatever their pack lists');
  delete t.P.zshc.acts;

  // defect_or_betray
  A.tap(() => { t.HOOK.shut(); S().dirty = 0; S().heat = 0; });
  S().said = null; set('zcla', {b: 60, t: 60, sp: 60, st: 2, mood: 'up', lied: 0});
  land('zcla', {say: 'I am finished.', action: 'defect_or_betray'});
  ok(t.pp('zcla').st === 2 && !S().pend.includes('end:zcla') && !t.lockOf('zcla') && box(), 'a partner with no cause ends nothing');
  S().said = null; set('zcla', {lied: 2});
  land('zcla', {say: 'Two lies. I am finished.', action: 'defect_or_betray'});
  ok(S().pend.includes('end:zcla') && t.pp('zcla').defDn === S().dn && t.pp('zcla').st === 2 && panel() === 'Go on', 'two lies on record are cause: love\'s own ending is on its way', J(S().pend));
  A.close();
  ok(A.until(/^Clara$/) && /means it/.test(A.R.getElementById('sheet').textContent) && A.labels().join('|') === 'Ask for one more chance|Let it end', 'it comes as a scene with its choice, opening on what was said', A.title() + ' ' + A.labels().join('|'));
  // Their decision, made with cause in a live line, is final: asking for one more chance at trust 60 gets no break.
  const sc0 = t.pp('zcla').scar || 0, t60 = t.pp('zcla').t;
  A.close(/one more chance/);
  ok(t.pp('zcla').st === 4 && t.pp('zcla').scar === sc0 + 1 && t.pp('zcla').t === t60 - 10, 'and asking for one more chance at trust 60 changes nothing: it ends, and leaves a scar', J([t.pp('zcla').st, t.pp('zcla').scar, t.pp('zcla').t]));
  A.closeAll();
  S().said = null; set('zcla', {st: 2, lied: 2});
  land('zcla', {say: 'Again.', action: 'defect_or_betray'});
  ok(!S().pend.includes('end:zcla') && t.pp('zcla').st === 2, 'once a person');
  // Letting it end is final too, and scars the same.
  A.tap(() => t.HOOK.shut());
  S().said = null; set('zcla', {st: 2, lied: 2, defDn: null, t: 60});
  land('zcla', {say: 'Done.', action: 'defect_or_betray'});
  A.close(); A.until(/^Clara$/);
  const sc1 = t.pp('zcla').scar;
  A.close(/Let it end/);
  ok(t.pp('zcla').st === 4 && t.pp('zcla').scar === sc1 + 1, 'letting it end ends it, with the same scar', J([t.pp('zcla').st, t.pp('zcla').scar]));
  A.closeAll();
  // An ending love's own clock started keeps its choice: at trust 50, asking gets a break.
  A.tap(() => { set('zcla', {st: 2, t: 60, endLive: null}); S().pend.push('end:zcla'); });
  A.until(/^Clara$/); A.close(/one more chance/);
  ok(t.pp('zcla').st === 8, 'an ending that did not begin in a live line still gives a break at trust 50', String(t.pp('zcla').st));
  A.closeAll();
  // The cause is word since they became your partner of you with someone else: a split, a drift or older word is not.
  A.tap(() => { t.HOOK.shut(); S().rumors.length = 0; Object.assign(t.pp('zcla'), {st: 0, lied: 0, defDn: null, t: 60, clAt: null}); });
  A.tap(() => { for (const tag of ['kiss', 'split']) t.rumorLog({tag, target: 'marin'}).knownBy.push('zcla'); });
  A.rest(1);
  const ck = () => K.sayNegOk('zcla', 'defect_or_betray', {v: K.visit('zcla'), low: true, n: 1});
  A.tap(() => A.w.__k3.setSt('zcla', 2));
  ok(t.pp('zcla').st === 2 && t.pp('zcla').clAt === t.now() && t.S.rumors.filter(f => f.knownBy.includes('zcla')).length === 2, 'becoming partners keeps the slot it happened', J([t.pp('zcla').st, t.pp('zcla').clAt]));
  ok(!ck(), 'word from before they were your partner, and of a split, is no cause');
  A.tap(() => t.rumorLog({tag: 'drift', target: 'marin'}).knownBy.push('zcla'));
  ok(!ck(), 'nor is word that someone else drifted off', J(t.S.rumors.map(f => f.tag)));
  A.tap(() => t.rumorLog({tag: 'date', target: 'marin'}).knownBy.push('zcla'));
  ok(ck(), 'word since of a date with someone else is');
  A.tap(() => t.HOOK.shut());
  S().said = null; set('rory', {b: 70, t: 30, nb: S().dn - 8, mood: 'flat'});
  // Only someone on your crew, or travelling with you, has a team to leave: the same people the poach clock takes.
  {const tv = t.P.rory.trav, ptv = t.pp('rory').trav; t.P.rory.trav = false; t.pp('rory').trav = false;
    ok(!J(t.leg().crew || []).includes('rory') && !K.sayNegOk('rory', 'defect_or_betray', {v: K.visit('rory'), low: true, n: 1}),
      'someone close and neglected who is neither on your crew nor travelling with you does not defect');
    t.P.rory.trav = tv; t.pp('rory').trav = ptv;}
  ok(K.sayNegOk('rory', 'defect_or_betray', {v: K.visit('rory'), low: true, n: 1}), 'travelling with you, they can');
  land('rory', {say: 'I am taking the other offer.', action: 'defect_or_betray'});
  ok(!!t.lockOf('rory') && t.lockOf('rory').why === 'defect' && !!fact(t, 'defect', 'rory'), 'someone close and neglected defects: three days gone, and the town hears', J(t.lockOf('rory')));

  // moods, the day's cap on gains, and a date the written game would refuse
  A.tap(() => t.HOOK.shut());
  S().said = null; set('zann', {b: 30, t: 50, mood: 'up', lockUntil: null, coldDn: null, shut: null});
  land('zann', {say: 'Hm.', mood: 'cold'});
  ok(t.pp('zann').mood === 'flat' && t.pp('zann').coldDn == null, 'a reply lowers a mood one step, and never to cold on a line that did not land badly', t.pp('zann').mood);
  set('zann', {mood: 'cold', coldDn: S().dn});
  land('zann', {say: 'Fine.', mood: 'up', bond: 2}, false);
  ok(t.pp('zann').mood === 'down', 'a cold you earned thaws one step, not all the way', t.pp('zann').mood);
  set('zann', {mood: 'cold', coldDn: null});
  land('zann', {say: 'Fine.', mood: 'up', bond: 4}, false);
  ok(t.pp('zann').mood === 'up' && t.pp('zann').b === 36 && S().said.pp.zann.b === 6, 'a cold that was only the day\'s weather lifts freely, and a day\'s gains stop at 6', J([t.pp('zann').mood, t.pp('zann').b, S().said.pp.zann]));
  land('zann', {say: 'Fine.', bond: 4, trust: -3}, false);
  ok(t.pp('zann').b === 36 && t.pp('zann').t === 47 && S().said.pp.zann.lt === -3, 'after the cap a gain gives nothing more, while a loss still lands', J([t.pp('zann').b, t.pp('zann').t]));
  A.tap(() => t.HOOK.shut());
  S().said = null; set('zgia', {b: 50, t: 60, sp: 40, st: 0, mood: 'up'});
  const gsp0 = t.pp('zgia').sp;
  land('zgia', {say: 'Pick me up at eight.', action: 'date', actionTitle: 'Dinner'});
  ok(K.aiPlans().every(x => x.k !== 'zgia') && t.pp('zgia').sp === gsp0 && t.pp('zgia').st === 0, 'a date said yes to in a live line gives nothing while you are under her gate', J([K.aiPlans(), t.pp('zgia').sp]));

  // what the request carries
  A.tap(() => { t.HOOK.shut(); t.rumorLog({tag: 'win', feed: 1}); t.S.rumors.find(f => f.tag === 'win').knownBy.push('vos'); t.factionSet('vos'); });
  K.SAY.v = null;
  const b1 = K.sayBody('vos', 'hello', false), b2 = K.sayBody('boyd', 'hello', false), b3 = K.sayBody('zgate', 'hello', false);
  ok(b1.rum && b1.rum.some(r => r.t === 'win') && b1.rum.every(r => Object.keys(r).sort().join() === 'o,t') && b1.fac.f === 'vos' && b1.fac.own === 1 && b2.fac.own === -1 && b3.fac.own === 0,
    'the request carries word that has reached them as a tag and an id, and your lane and whose it is', J([b1.rum, b1.fac, b2.fac, b3.fac]));
  ok(b3.gate === 1 && !('gate' in b1), 'and whether you are under their gate', J(b3));
  // Listening twice is no push; a second push of a kind today, or a shut-down, is.
  set('vos', {rx: {dn: S().dn, n: {listen: 2}}, shut: null}); K.SAY.v = null;
  ok(!('push' in K.sayBody('vos', 'hello', false)), 'listening twice today is not pushing', J(t.pp('vos').rx));
  set('vos', {rx: {dn: S().dn, n: {listen: 2, joke: 2}}}); K.SAY.v = null;
  ok(K.sayBody('vos', 'hello', false).push === 1, 'a second joke today is', J(t.pp('vos').rx));
  set('vos', {rx: null}); K.SAY.v = null;
  K.SAY.v = null; S().said = null; set('vos', {b: 30, t: 50});
  const win = t.S.rumors.find(f => f.tag === 'win');
  K.sayBody('vos', 'hello', false);
  land('vos', {say: 'Heard you took it.'}, false);
  ok(win.read.includes('vos') && !t.HOOK.rumorSay('vos').some(x => /took it/.test(x)), 'once a live line has gone out with it, the greeting does not bring it up again');
  // A plan from a live line never walks you through a door that is closed to you.
  A.tap(() => { t.HOOK.shut(); S().at = 'casa'; S().bans = {}; t.banSet('club', {by: '', why: 'test'}); });
  ok(t.where('zven') === 'club' && t.HOOK.closed('club'), 'Ven is at the club, and it is closed to you');
  A.tap(() => K.sayRunPlan({k: 'zven', kind: 'hangout', id: 'pban1', act: 'lookout'}));
  ok(S().at === 'casa', 'a plan to meet her there leaves you where you are', S().at);
  A.closeAll();
  A.tap(() => { S().bans = {}; S().at = 'casa'; });
  A.tap(() => K.sayRunPlan({k: 'zven', kind: 'hangout', id: 'pban2', act: 'lookout'}));
  ok(S().at === 'club', 'with the door open it takes you to her', S().at);
  A.closeAll();
  ok(A.errors.length === 0, 'no page errors (live actions)', A.errors.join(' | '));
}

// ---------- live lines: a private invitation ----------
{
  const A = await start(['zcla', 'zshr', 'zann']), {t, api} = A, S = () => t.S, K = A.w.__k8;
  const reply = o => Object.assign({say: 'A line.', bond: 0, trust: 0, spark: 0, grudge: 0, mood: 'flat', note: '', action: 'none', stake: 0, actionTitle: ''}, o);
  const land = (k, o) => { A.tap(() => t.HOOK.shut()); K.SAY.v = null; K.sayLand(k, 'words', reply(o)); };
  Object.assign(t.pp('zcla'), {b: 60, t: 60, sp: 60, st: 1, mood: 'up'});
  ok(at(t) === 'L0 wd1 e' && K.sayInvOk('zcla', null) && K.sayBody('zcla', 'x', false).caps.inv === 1, 'on an Evening, with the gates met, the request says an invitation could land');
  land('zcla', {say: 'Slip nine. Midnight.', spark: 1, action: 'secret_invite'});
  ok(K.aiPlans().length === 0, 'a line with no spark in it earns no invitation');
  const sp0 = t.pp('zcla').sp;
  land('zcla', {say: 'Slip nine. Midnight. Come alone.', spark: 3, action: 'secret_invite', actionTitle: '<b>model words</b>'});
  const plan = K.aiPlans()[0];
  ok(!!plan && plan.kind === 'invite' && plan.k === 'zcla' && plan.label === 'Find Clara later, alone' && t.pp('zcla').sp >= sp0 + 6, 'with spark in the line the invitation is a plan, in the game\'s own words, and spark rises 3 more', J([plan, sp0, t.pp('zcla').sp]));
  const lab = api.scene().choices.map(c => c.label);
  ok(lab.includes('♥ Slip away with Clara') && !/model words/.test(A.R.getElementById('sheet').innerHTML), 'the panel offers the way there, and nothing the model titled', lab.join('|'));
  A.close(/Slip away/);
  ok(!!api.scene() && api.scene().choices.some(c => /Head back to the paddock/.test(c.label)) && K.aiPlans().length === 0, 'its button opens the same slip-away scene the written game has, and the plan is used', api.scene() && api.scene().choices.map(c => c.label).join('|'));
  A.close(/Head back/); A.closeAll();
  land('zcla', {say: 'Again.', spark: 3, action: 'secret_invite'});
  ok(S().said.pp.zcla.acts.filter(x => x === 'secret_invite').length === 1 && K.aiPlans().length === 0, 'once a day');
  land('zshr', {say: 'Find me later.', spark: 3, action: 'secret_invite'});
  land('zann', {say: 'Find me later.', spark: 3, action: 'secret_invite'});
  ok(K.aiPlans().every(x => x.k === 'zcla') && !K.sayInvOk('zshr', 3) && !K.sayInvOk('zann', 3), 'never from someone shielded from romance or who cannot be romanced');
  // With today's invitation forgotten one could land again, so only being drunk can stop it.
  A.tap(() => { t.HOOK.shut(); S().said = null; });
  ok(K.sayInvOk('zcla', 3), 'sober, with the day\'s invitation not yet used, one could land');
  A.tap(() => { S().drunk = 1; });
  ok(!K.sayInvOk('zcla', 3), 'never while you are drunk');
  S().drunk = 0;
  A.day2();
  ok(t.slotId(S().sl) === 'a' && !K.sayInvOk('zcla', 3), 'and only in the Evening or at Night', at(t));
  ok(A.errors.length === 0, 'no page errors (the invitation)', A.errors.join(' | '));
}

// ---------- live lines on the 3D dock ----------
{
  const A = await start(['zann', 'zstr']), {t, api} = A, S = () => t.S, H = A.w.__hub3, K = A.w.__k8, E = [];
  Object.assign(A.w.HS, {hub: () => true, hubEmote: (id, em, line, badge) => E.push({id, em, line, badge}), hubFocus() {}, hubFollow() {}, hubActivity() {}, hubStopActivity() {}, hubPlans() {}});
  // The fake server: one canned reply for the next line, and every body it was sent.
  const sent = []; let next = null; const packs = A.w.fetch;
  A.w.fetch = async (u, o) => { if (String(u) !== '/api/tour-talk') return packs(u, o); sent.push(JSON.parse(o.body)); return {ok: true, status: 200, json: async () => next}; };
  const reply = o => Object.assign({say: 'A line.', bond: 0, trust: 0, spark: 0, grudge: 0, mood: 'flat', note: '', action: 'none', stake: 0, actionTitle: ''}, o);
  const p = Object.assign(t.pp('zann'), {b: 30, t: 50, mood: 'flat'});
  H.walk3Open();
  H.walk3BanterOpen('zann', 'live3d');
  next = reply({say: 'Big talk.', bond: 99, trust: -99});
  const sl0 = t.now();
  H.walk3Live3dSend('I am the fastest thing on this water'); await settle(8);
  ok(sent.length === 1 && sent[0].who === 'zann' && p.b === 34 && p.t === 42 && H.isOn() && t.now() === sl0 && S().said.pp.zann.lt === -8,
    'a live line on the dock lands through the same scoring: bond 4 at most, trust 8 at most, the dock stays up', J([sent.length, p.b, p.t, H.isOn(), S().said.pp.zann]));
  ok(E.length > 0 && E[E.length - 1].line === 'Big talk.', 'and their line shows over their head', J(E[E.length - 1]));
  next = reply({say: 'Get off my dock.', trust: -8});
  H.walk3Live3dSend('Make me'); await settle(8);
  ok(p.t === 34 && !!t.lockOf('zann') && H.isOn() === false && !!api.scene() && api.scene().choices.map(c => c.label).join() === 'Go on' && /Get off my dock\./.test(A.R.getElementById('sheet').textContent),
    'at a day\'s losses of trust 16 they walk out: the dock steps aside for the one panel', J([p.t, t.lockOf('zann'), H.isOn(), api.scene()]));
  A.close();
  ok(t.now() === sl0 + 1, 'and leaving it spends the slot', t.now() - sl0);
  A.closeAll();
  // an earned walk-out asked for by the reply
  Object.assign(t.pp('zstr'), {b: 30, t: 15, mood: 'flat'});
  H.walk3Open(); H.walk3BanterOpen('zstr', 'live3d');
  next = reply({say: 'We are done.', bond: -6, trust: -8, action: 'walk_out'});
  H.walk3Live3dSend('Hey'); await settle(8);
  ok(!!t.lockOf('zstr') && t.pp('zstr').b === 26 && t.pp('zstr').t === 11 && H.isOn() === false && sent[2].caps && sent[2].caps.neg.includes('walk_out'),
    'someone done with you walks out when the reply asks, at the walk-out\'s own price, and the request had said they could', J([t.lockOf('zstr'), t.pp('zstr').b, t.pp('zstr').t, sent[2] && sent[2].caps]));
  ok(A.errors.length === 0, 'no page errors (live lines on the dock)', A.errors.join(' | '));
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
  // a beat of hers waiting at a place is still offered and still plays; nothing else of hers is
  ok(at(t) === 'L0 wd2 a' && api.go('bay7') === true, 'on to Bay Seven, where a beat of hers waits', at(t));
  const wait = api.placeActs().findIndex(a => a.id === 'marin_tools');
  ok(wait >= 0 && api.doAct(wait) === true && A.title().length > 0, 'the waiting beat of someone who is not speaking to you is still offered, and plays', J(api.placeActs()));
  A.close(); A.closeAll();
  ok(S().bt.marin_tools != null && J(api.talkMenu('marin').map(m => m.label)) === J(['Leave']), 'it is booked, while her own menu (a ban with no way back) holds nothing but Leave', J(api.talkMenu('marin')));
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
