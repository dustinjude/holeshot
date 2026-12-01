// People and love (docs/tech.md §7 K3): unit-style checks in the checker's fixture packs, played in jsdom as
// tests/kernel.mjs plays them. Tokens per casting, castings locking at the first meeting, presence by anchor hour (S7),
// the gates, locks that hide ♥ choices only (tones still move spark), the young and the shielded, the town limits, the
// three ♥ a day, secrets and leaks, the confrontation, the contact clock, the bid ledger, homecomings, wait clocks with
// unless, ultimatums, the new conditions and effects (romnx, know:n, told, secret:["told",n], leak:"told", jlall) and
// Vale's contract. One line per check; exits 1 on any failure.
//   node tests/love.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'love-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); };

const {packv} = compile({dir: join(ROOT, 'tests/packs-fixture/good'), out: join(TMP, 'packs'), lib: join(TMP, 'lib'), checkOpts: {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}]}});
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
src = src.replace('/*@packv*/null', () => JSON.stringify(packv));
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;

const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
const w = dom.window, errors = [];
w.addEventListener('error', e => errors.push(String(e.error || e.message)));
w.HS = {city(on) { w.CITYON = on; }, wallet() {}, info: () => ({}), open() {}, skip() {}};
w.__tourTest = 1;
w.fetch = async u => {
  const f = join(TMP, String(u).replace(/\?.*$/, ''));
  if (!existsSync(f)) return {ok: false, status: 404, json: async () => ({})};
  return {ok: true, status: 200, json: async () => JSON.parse(readFileSync(f, 'utf8'))};
};
let RAND = 0.42;
w.Math.random = () => RAND;
try { w.eval(src); } catch (e) { errors.push(String(e)); }
const R = w.document.getElementById('tour').shadowRoot;
const settle = async (k = 6) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };
// K4 (cut.js) replaced the kernel's stand-in dialog (#kmodal) with the cutscene sheet (#sheet): see tests/kernel.mjs.
const m = () => R.getElementById('sheet');
const U = {
  open: () => !!m() && !m().hidden,
  title: () => U.open() ? R.querySelector('#sheet .ttl').textContent : '',
  body: () => U.open() ? [...R.querySelectorAll('#sheet .slate b, #sheet .words')].map(e => e.textContent).join(' ').trim() : '',
  btns: () => U.open() ? [...R.querySelectorAll('#sheet [data-ch]')] : [],
  labels: () => U.btns().map(b => b.textContent),
  nx: () => U.open() ? [...R.querySelectorAll('#sheet [data-nx]')].find(b => !b.hidden) : null,
  toEnd() { let g = 60; while (g-- && U.nx()) U.nx().click(); },
  choose(re) { U.toEnd(); const b = re ? U.btns().find(x => re.test(x.textContent)) : U.btns().find(x => !x.disabled);
    if (!b) throw new Error(`no choice ${re}: ${U.labels().join(' | ')}`); b.click(); },
  close() { let g = 40; while (g-- && U.open()) U.choose(); },
};

R.getElementById('adult').click();
await settle();
R.getElementById('begin').click();
const t = w.CITY.t, k3 = w.__k3;
ok(!!t && !!k3, 'the story and love.js expose their test hooks', errors.join(' | '));
U.close();
const S = () => t.S;
// Runs fn with the event queue emptied first and afterwards, so each check sees only its own events.
const quiet = fn => { U.close(); S().pend = []; const v = fn(); return v; };
const P = t.P, pp = k => t.pp(k);
// A fresh romance record for k.
const reset = (k, o = {}) => { delete S().pp[k]; const p = pp(k); p.met = 1; return Object.assign(p, o); };

// Synthetic people for the rules the fixture lacks: a locked heart, a 24-year-old, a heart shielded from romance and
// nightlife, and Vale (bible 4.16).
t.packAdd('zz', {people: {
  zlock: {n: 'Zel', age: 30, rom: 1, cast: {design: 'w', both: true}, style: 'secure', tones: {love: ['honest'], hate: ['wild']}, lock: {flag: 'zz_open'}, ties: {marin: 2}},
  zyoung: {n: 'Zuri', age: 24, rom: 1, g: 'she', tones: {love: ['honest'], hate: []}},
  zshield: {n: 'Zia', age: 30, rom: 1, g: 'she', shield: ['romance', 'nightlife'], sched: [['club', 18, 26, {}]]},
  vale: {n: 'Vale', age: 29, rom: 1, cast: {design: 'w', both: true}, style: 'volatile', tones: {love: ['wild', 'honest'], hate: ['sweet']}}},
  lines: {zlock: {beats: [{id: 'zl_b', once: false, scene: [{bg: 'bay7', who: [['zlock', 'up']], cap: 'Zel waits.'}],
    ch: [{t: 'Hold the look', heart: true, tone: 'honest', fx: {}}, {t: 'Talk shop', tone: 'honest', fx: {}}]},
    {id: 'zl_n', once: false, scene: [{bg: 'bay7', who: [['zlock', 'up']], cap: 'Late.'}],
     ch: [{t: 'Stay', heart: true, fx: {secret: ['*', 20]}, then: [{bg: 'bay7', night: true, cap: 'A lamp.'}, {kind: 'black'}, {kind: 'morning', cap: 'Morning.'}]},
       {t: 'Kiss', heart: true, fx: {secret: ['*', 10]}, then: [{kind: 'kiss', cap: 'A kiss.'}]}, {t: 'Go home', fx: {}}]}],
    ult: [{id: 'zl_u1', demand: 'Stop running. Or stop calling.', days: 1, when: {b: 70}}]}}});

// ---------- tokens and castings ----------
S().me.eye = 'everyone';
ok(k3.castOfK('marin') === 'm' && S().cast.marin === 'm', 'a two-casting role met on day one is locked at its designed casting (everyone)');
ok(k3.castOfK('vela') === 'w' && k3.tokFill('{He:vela} wins. {his:vela} ski, {himself:vela}.') === 'She wins. her ski, herself.', 'tokens follow the designed casting before the first meeting');
S().me.eye = 'men';
ok(k3.tokFill('{he:vela} {him:vela} {man:vela} {mr:vela}') === 'he him man Mr', 'with the eye on men, an unmet role is a man', k3.tokFill('{he:vela} {him:vela} {man:vela} {mr:vela}'));
t.fxDo('vela', {meet: 'vela'});
S().me.eye = 'women';
ok(S().cast.vela === 'm' && k3.tokFill('{he:vela}') === 'he', 'the casting locks at the first meeting and no longer follows the setting');
ok(k3.tokFill('{he:marin}, {brother:marin}') === 'he, brother', 'a locked casting keeps its pronouns');
ok(k3.tokFill('{his:cruz} {he:teo} {He:nobody}') === 'his he {He:nobody}', 'one-casting people use g; a token for someone not loaded stays as written');
S().me.eye = 'everyone';
ok(k3.tokFill('{me} · {mylast} · {mynum} · {desc} · {town} · {zzz}') === 'Dustin Charrier · Charrier · Number 40 · the blue-and-yellow ski · Miami · {zzz}',
  'player and town tokens; an unknown token stays as written', k3.tokFill('{me} · {mylast} · {mynum} · {desc} · {town} · {zzz}'));
S().spon.vos = {dn: 0};
ok(k3.tokFill('{desc}') === 'the chrome ski', 'the chrome wrap is the description while VOS sponsors you');
delete S().spon.vos;
ok(k3.tokFill('{leader} / {winner}') === 'the points leader / the winner', 'no rival named: the points leader, the winner (real riders never enter story text)');
S().tab = {leaderk: 'vela'}; S().res[S().leg] = {winner: 'me'};
ok(k3.tokFill('{leader} / {winner}') === 'Vela / you', 'a rival leading by name; your win is "you"');
S().tab = {}; delete S().res[S().leg];
ok(k3.tokFill('<b>{me}') === '<b>Dustin Charrier', 'tokens return plain text; the kernel escapes it');
ok(t.HOOK.tok('{he:zlock}') === 'she', 'HOOK.tok is the tokens file');
ok(k3.castKey([['vela', 'up'], ['marin', 'flat'], ['cruz', 'up']]) === 'marin:m,vela:m', 'a panel\'s casting key: the sorted castings of its two-casting people', k3.castKey([['vela', 'up'], ['marin', 'flat'], ['cruz', 'up']]));

// ---------- presence (S7) ----------
ok([8, 13, 18, 22].map(h => k3.schedOf('marin', h)).join() === 'bay7,bay7,club,club', 'schedules by anchor hour, past midnight included', [8, 13, 18, 22].map(h => k3.schedOf('marin', h)).join());
const ms = P.marin.sched;
P.marin.sched = [...ms, ['@nowhere', 7, 10, {dow: [0, 1, 2, 3, 4, 5, 6]}], ['dock', 7, 10, {wd: [t.wdNow()]}]];
ok(k3.schedOf('marin', 8) === 'dock', 'a row with a rule beats a plain row listed above it; a row that resolves nowhere is passed over', k3.schedOf('marin', 8));
P.marin.sched = ms;
ok(k3.inTownK('marin') && !k3.inTownK('zlock') && k3.inTownK('cruz'), 'in town: the town\'s own people and Rory-style travellers, not another pack\'s');
S().fly.zlock = {leg: S().leg, from: S().dn, to: S().dn + 1};
ok(k3.inTownK('zlock'), 'a fly-out covering today is in town');
delete S().fly.zlock;
P.zshield.c = 'mia';
const sl0 = S().sl;
S().sl = 2; const ev = t.HOOK.where('zshield'); S().sl = 3; const nt = t.HOOK.where('zshield'); S().sl = sl0;
ok(ev === 'club' && nt === null, 'someone shielded from nightlife is never at a bar or party at Night', `${ev} ${nt}`);
// By the place's roles, as the checker reads them: the dock given the party role is off limits at Night too.
P.zshield.sched = [['dock', 18, 26, {}]];
const dock = t.PK.mia.city.places.dock, roles0 = dock.roles;
S().sl = 3; const d0 = t.HOOK.where('zshield'); dock.roles = [...roles0, 'party']; const d1 = t.HOOK.where('zshield'); dock.roles = roles0; S().sl = sl0;
ok(d0 === 'dock' && d1 === null, 'nightlife is read from the place\'s bar and party roles', `${d0} ${d1}`);
P.zshield.sched = [['club', 18, 26, {}]];
P.zshield.c = 'zz';

// ---------- gates ----------
const flirt = {heart: true, gate: 'flirt'}, ask = {heart: true, gate: 'ask'};
const kiss = {t: 'x', heart: true, then: [{kind: 'kiss'}]}, night = {t: 'x', heart: true, then: [{night: true}, {kind: 'black'}, {kind: 'morning'}]};
reset('marin', {b: 5, t: 50, sp: 0, st: 0});
ok(!k3.heartOkK('marin', flirt) && k3.heartOkK('marin', {heart: true}), 'flirt is hidden under bond 28 and spark 15 (a plain ♥ choice is not)');
pp('marin').b = 28;
ok(k3.heartOkK('marin', flirt), 'flirt opens at bond 28');
Object.assign(pp('marin'), {b: 5, sp: 15});
ok(k3.heartOkK('marin', flirt), 'or at spark 15');
Object.assign(pp('marin'), {b: 35, sp: 34});
ok(!k3.heartOkK('marin', ask), 'asking out needs spark 35 as well as bond 35');
pp('marin').sp = 35;
ok(k3.heartOkK('marin', ask), 'asking out opens at bond 35 and spark 35');
Object.assign(pp('marin'), {b: 0, sp: 0, st: 2});
ok(k3.heartOkK('marin', ask), 'someone you are seeing can always be taken out');
Object.assign(pp('marin'), {st: 0, sp: 60});
ok(!k3.heartOkK('marin', kiss) && k3.choiceKind(kiss) === 'kiss', 'a kiss needs flirting or further');
Object.assign(pp('marin'), {st: 1, sp: 44});
ok(!k3.heartOkK('marin', kiss), 'a kiss needs spark 45');
pp('marin').sp = 45;
ok(k3.heartOkK('marin', kiss), 'a kiss opens at flirting and spark 45');
ok([4, 7, 8].every(st => (pp('marin').st = st, !k3.heartOkK('marin', kiss))), 'no kiss with an ex, someone far, or on a break');
pp('marin').st = 1;
Object.assign(pp('marin'), {st: 1, sp: 60, t: 50});
ok(!k3.heartOkK('marin', night) && k3.choiceKind(night) === 'night', 'an overnight needs seeing or further');
Object.assign(pp('marin'), {st: 2, sp: 54});
ok(!k3.heartOkK('marin', night), 'an overnight needs spark 55');
Object.assign(pp('marin'), {sp: 55, t: 39});
ok(!k3.heartOkK('marin', night), 'an overnight needs trust 40');
pp('marin').t = 40;
ok(k3.heartOkK('marin', night), 'an overnight opens at spark 55 and trust 40');
S().drunk = 1;
ok(!k3.heartOkK('marin', night) && !k3.heartOkK('marin', {heart: true}), 'never impaired: after a drink no ♥ choice shows');
S().drunk = 0;
S().hearts = {dn: S().dn, n: 3};
ok(!k3.heartOkK('marin', {heart: true}), 'at most three ♥ choices a day');
S().hearts = {dn: S().dn, n: 0};
Object.assign(pp('marin'), {b: 60, t: 50, sp: 40, st: 2, dv: ['a', 'b']});
ok(!k3.gateOk('marin', 'talk'), 'the talk needs three dates');
pp('marin').dv.push('c');
ok(k3.gateOk('marin', 'talk'), 'the talk: bond 60, trust 50, spark 40, three dates');
Object.assign(pp('marin'), {b: 80, t: 70, st: 3, togR: 0, homes: 1});
ok(!k3.gateOk('marin', 'keys'), 'the keys need together for two rounds');
Object.assign(pp('marin'), {togR: -2});
ok(k3.gateOk('marin', 'keys'), 'the keys: bond 80, trust 70, together two rounds, a homecoming');
// The talk menu uses the gates: flirt and the date appear once they open.
reset('marin', {b: 5, sp: 0, st: 0});
quiet(() => t.talkTo('marin')); U.toEnd();
const lo = U.labels();
reset('marin', {b: 40, sp: 40, st: 0});
U.close(); quiet(() => t.talkTo('marin')); U.toEnd();
const hi = U.labels();
U.close();
ok(!lo.some(l => /Flirt|Take Marin out/.test(l)) && hi.some(l => /Flirt ♥/.test(l)), 'the talk menu shows Flirt only past its gate', lo.join('|') + ' / ' + hi.join('|'));

// ---------- locks hide ♥ only ----------
reset('zlock', {b: 50, t: 50, sp: 0});
quiet(() => t.playBeat('zl_b')); U.toEnd();
const locked = U.labels();
U.choose(/Talk shop/);
ok(!locked.some(l => /♥/.test(l)) && locked.includes('Talk shop'), 'a lock hides the ♥ choice and leaves the rest', locked.join(' | '));
ok(pp('zlock').sp === 6, 'a loved tone still moves spark while the lock holds (4 to 8)', String(pp('zlock').sp));
t.fxDo(null, {flag: 'zz_open'});
quiet(() => t.playBeat('zl_b')); U.toEnd();
ok(U.labels().some(l => /Hold the look ♥/.test(l)), 'with the lock open the ♥ choice shows', U.labels().join(' | '));
U.close();
const sp1 = pp('zlock').sp;
t.HOOK.tone('zlock', 'wild');
ok(pp('zlock').sp === sp1 - 3 && k3.sparkTell('zlock') === 'Cooling', 'a hated tone costs 3 and the tell reads Cooling', `${pp('zlock').sp} ${k3.sparkTell('zlock')}`);
pp('zlock').cool = null; pp('zlock').sp = 45;
ok(k3.sparkTell('zlock') === 'Looks at you a beat too long', 'spark shows only as tells');

// ---------- the young and the shielded (S16) ----------
reset('zyoung', {b: 90, t: 90, sp: 0});
t.fxDo('zyoung', {sp: 20, rom: 2}); t.HOOK.tone('zyoung', 'honest');
ok(!k3.youngK('marin') && k3.youngK('zyoung') && P.zyoung.young == null, 'young is anyone under 25, whether or not the pack says so');
ok(!k3.heartOkK('zyoung', {heart: true}) && pp('zyoung').sp === 0 && pp('zyoung').st === 0, 'someone young is never romanced: no ♥, no spark, no state', JSON.stringify({sp: pp('zyoung').sp, st: pp('zyoung').st}));
P.zyoung.age = undefined; reset('zyoung', {});
ok(!k3.romOk('zyoung') && !k3.heartOkK('zyoung', {heart: true}), 'a romanceable person with no age fails closed');
P.zyoung.age = 24;
reset('zshield', {b: 90, t: 90, sp: 50});
ok(!k3.heartOkK('zshield', {heart: true}) && k3.shieldK('zshield', 'romance'), 'a person shielded from romance gets no ♥ choice');

// ---------- town limits ----------
reset('marin', {b: 60, t: 60, sp: 70, st: 2});
const g = t.leg();
g.limit = 'restraint';
ok(!k3.heartOkK('marin', kiss) && !k3.heartOkK('marin', night) && k3.heartOkK('marin', {heart: true}), 'restraint (Doha): no kiss, no overnight; a held hand still shows');
g.limit = 'kissOnly';
ok(k3.heartOkK('marin', kiss) && !k3.heartOkK('marin', night), 'kissOnly (Toba): a kiss at most');
delete g.limit;
const wk = t.T().weeks[g.week];
wk['9n'] = '!enddock';
reset('zlock', {b: 60, t: 60, sp: 70, st: 0}); t.fxDo(null, {flag: 'zz_open'});
ok(k3.limitNow().noNew && !k3.heartOkK('zlock', {heart: true}) && k3.heartOkK('marin', {heart: true}), 'the finale: no new romance; people you already love still get ♥');
reset('vela', {b: 30, sp: 0, st: 0}); k3.spAdd('vela', 25);
ok(pp('vela').st === 0, 'at the finale spark never starts a new flirtation');
delete wk['9n'];

// ---------- the meters ----------
reset('marin', {b: 40, t: 50, sp: 10, st: 3});
S().adr = 2; k3.spAdd('marin', 4); S().adr = 0;
ok(pp('marin').sp === 16, 'spark ×1.5 inside the adrenaline window', String(pp('marin').sp));
k3.setSt('marin', 5); k3.spAdd('marin', -40);
ok(pp('marin').sp === 25, 'all in never drops under spark 25', String(pp('marin').sp));
reset('zlock', {sp: 10});
k3.jlAdd('zlock', 10);
ok(pp('zlock').jl === 0, 'no jealousy without a claim or a crush');
pp('zlock').sp = 50; k3.jlAdd('zlock', 10);
ok(pp('zlock').jl === 7, 'a crush feels it, by style (secure ×0.7)', String(pp('zlock').jl));
reset('vela', {b: 30, sp: 0, st: 0});
k3.spAdd('vela', 20);
ok(pp('vela').st === 1, 'spark 20 with bond 28 starts flirting');
k3.spAdd('vela', -10);
ok(pp('vela').st === 0, 'spark under 15 ends it');

// ---------- the new conditions and effects ----------
reset('marin', {st: 3}); reset('vela', {st: 2}); reset('zlock', {st: 0});
ok(t.whenOk(null, {romn: 2}) && t.whenOk(null, {romnx: 2}) && !t.whenOk(null, {romnx: 1}), 'romn and romnx count claims');
reset('zlock', {st: 6});
ok(!t.whenOk('zlock', {claim: true}), 'a fling has no claim unless you lied');
pp('zlock').lied = 1;
ok(t.whenOk('zlock', {claim: true}) && t.whenOk(null, {romnx: 3}) && !t.whenOk(null, {romnx: 2}), 'a fling you lied to has a claim');
reset('zlock', {st: 0});
t.fxDo('vela', {jlall: 10});
ok(pp('marin').jl === 7 && pp('vela').jl === 0 && pp('zlock').jl === 0, 'jlall: everyone else with a claim, by style', `${pp('marin').jl} ${pp('vela').jl}`);
quiet(() => t.fxDo('vela', {know: 1}));
ok(pp('vela').know === 30 && S().pend.includes('reveal:vela:1'), 'know:1 learns the trust-30 reveal and plays it');
t.render();
ok(/borrowed ski/.test(U.body()), 'the reveal plays as a panel', U.body());
U.close();
t.fxDo('vela', {know: 50});
ok(pp('vela').know === 50, 'know with a trust level sets it as it is');
const ns = S().sec.length;
quiet(() => { t.fxDo('vela', {told: true}); t.fxDo('vela', {secret: ['told', 15]}); });
ok(S().sec.length === ns + 1 && S().sec[S().toldi].w === 15, 'told records a love secret; secret:["told", n] adds to its weight');
quiet(() => t.fxDo('vela', {leak: 'told'}));
ok(S().sec[S().toldi].out === 1 && S().pend.includes('leak:' + S().toldi), 'leak:"told" exposes it now');
S().pend = [];

// ---------- a secret knows whether it was a night ----------
S().sec = [];
reset('zlock', {b: 60, t: 60, sp: 70, st: 2}); t.fxDo(null, {flag: 'zz_open'}); S().hearts = {dn: S().dn, n: 0};
quiet(() => t.playBeat('zl_n')); U.choose(/Stay/); U.close();
quiet(() => t.playBeat('zl_n')); U.choose(/^Kiss/); U.close();
ok(S().sec.length === 2 && S().sec[0].night === 1 && S().sec[1].night === 0, 'a secret records, when it is made, whether its choice was a night', JSON.stringify(S().sec));
await settle();
t.fxDo('zlock', {secret: ['*', 5]});
ok(S().sec[2].night === 0, 'a secret made outside a choice is not a night');
S().sec = []; S().hearts = {dn: S().dn, n: 0};

// ---------- secrets and leaks ----------
S().sec = [];
reset('marin', {b: 50, t: 50, sp: 50, st: 3}); reset('vela', {st: 0}); reset('zlock', {b: 30, sp: 30});
const sx = (o = {}) => { S().sec.push(Object.assign({k: 'zlock', o: 'marin', w: 40, kind: 'love', day: S().dn, src: []}, o)); return S().sec.length - 1; };
const near = (a, b) => Math.abs(a - b) < 1e-9;
let i = sx();
ok(near(k3.leakChance(S().sec[i])[0], 0.4 * (0.05 + 0.5)), 'leak chance: w/100 × (0.05 + a shared tie 0.5)', String(k3.leakChance(S().sec[i])[0]));
S().lodge = 'niceplace';
ok(near(k3.leakChance(S().sec[i])[0], 0.4 * 0.55 * 0.5), 'the nice place halves it');
S().lodge = 'home';
S().sec[i].w = 100;
ok(near(k3.leakChance(S().sec[i])[0], 0.4), 'capped at 0.4');
S().clips.push({who: 'zlock', posted: S().dn, q: 1});
ok(k3.leakChance(S().sec[i])[1] === 'clip', 'a posted clip with them in shot is a (public) source');
S().clips = [];
ok(k3.leakChance({k: 'quinn', o: 'marin', w: 100, src: []})[0] === 0, 'Quinn never rolls');
RAND = 0.99; k3.leakRolls();
ok(!S().sec[i].out, 'no leak when the roll misses');
RAND = 0.01; quiet(() => k3.leakRolls()); RAND = 0.42;
ok(S().sec[i].out === 1 && S().pend.includes('leak:' + i), 'a leak is queued as a confrontation');
// The confrontation: marin is together and secure. Confess: trust -10, scar, jealousy +30 by style; a secure partner stays half the time.
t.render();
ok(U.labels().join('|') === 'Confess|Lie|Blame the moment|Walk out' && /Explain this/.test(U.body()), 'the confrontation: the person\'s own scene, four choices', U.labels().join(' | '));
const t0 = pp('marin').t;
U.choose(/Confess/);
ok(/long silence/.test(U.body()) && pp('marin').t === t0 - 10 && pp('marin').cap === 95 && pp('marin').jl === 21 && pp('marin').st === 3 && S().sec[i].done === 1,
  'confess plays leak.confess and costs trust 10, a scar and jealousy', JSON.stringify({t: pp('marin').t, cap: pp('marin').cap, jl: pp('marin').jl, st: pp('marin').st}));
U.close();
// A lie that works hides the secret again, heavier; one that fails is a step worse than the truth.
reset('marin', {b: 50, t: 40, sp: 50, st: 3});
i = sx({w: 20}); S().sec[i].out = 1;
quiet(() => k3.confront(i, 'marin'));
U.choose(/^Lie$/);
ok(/For now/.test(U.body()) && !S().sec[i].out && S().sec[i].w === 30 && pp('marin').lied === 1, 'a lie that works (0.3 + 0.004 × 40 > the roll): the secret hides again at ×1.5', JSON.stringify(S().sec[i]));
U.close();
reset('marin', {b: 50, t: 0, sp: 50, st: 3});
i = sx({night: 1}); S().sec[i].out = 1;
quiet(() => k3.confront(i, 'marin'));
ok(!U.labels().includes('Blame the moment'), 'Blame the moment is never offered for a night');
U.choose(/^Lie$/);
ok(/Marin walks/.test(U.body()) && pp('marin').st === 4 && pp('marin').cap === 70, 'a lie that fails: a step worse than found out (together becomes all-in\'s price: scar 45/30, an ex)', JSON.stringify({st: pp('marin').st, cap: pp('marin').cap}));
U.close();
reset('marin', {b: 50, t: 50, sp: 50, st: 2});
i = sx(); S().sec[i].out = 1;
quiet(() => k3.confront(i, 'marin'));
U.choose(/Walk out/);
ok(pp('marin').jl === 14 && pp('marin').b === 40 && pp('marin').st === 2, 'found out while seeing: jealousy +20 by style, bond -5, the written choice\'s own fx, no scar', JSON.stringify({jl: pp('marin').jl, b: pp('marin').b}));
U.close();
// Jealousy 65 with nothing to find: a confrontation with "You're the one."
S().sec = [];
reset('marin', {b: 50, t: 60, sp: 50, st: 3, jl: 66});
quiet(() => k3.jlDay());
ok(S().pend.includes('conf:-1:marin'), 'jealousy 65 brings a confrontation', JSON.stringify(S().pend));
t.render();
U.choose(/You're the one/);
ok(pp('marin').jl < 60, '"You\'re the one" lands at trust 50+', String(pp('marin').jl));
U.close();

// ---------- the contact clock ----------
const dn0 = S().dn; S().dn += 30;
reset('marin', {b: 50, t: 50, sp: 50, st: 3, cx: S().dn - 4});
quiet(() => k3.contactDay());
ok(S().pend.includes('nag:marin'), 'a partner nags after 4 days without contact');
S().pend = []; k3.contactDay();
ok(!S().pend.includes('nag:marin'), 'one nag, not one a day');
pp('marin').cx = S().dn - 10;
RAND = 0.99; quiet(() => k3.contactDay());
ok(!S().pend.includes('end:marin'), 'from 10 days an end is a roll, never certain');
RAND = 0.01; quiet(() => k3.contactDay()); RAND = 0.42;
ok(S().pend.includes('end:marin'), 'and it can come, through a scene');
t.render();
U.choose(/Let it end/);
ok(pp('marin').st === 4, 'the scene ends it');
U.close();
reset('marin', {st: 3, cx: S().dn - 9});
k3.onLeg(null, true);
ok(pp('marin').cx === S().dn, 'a gap resets the contact clock');
S().dn = dn0;

// ---------- the bid ledger ----------
reset('marin', {b: 50, t: 50, sp: 50, st: 3, bid: [10, 9]});
k3.ledger('marin', true);
ok(pp('marin').b === 54 && pp('marin').t === 52 && pp('marin').sp === 54 && pp('marin').bid.join() === '0,0', '80%+ answered on a road leg: bond +4, trust +2, spark +4');
pp('marin').bid = [10, 4]; k3.ledger('marin', true);
ok(pp('marin').b === 48 && pp('marin').jl === 7, 'under 50%: bond -6, jealousy +10 by style');
pp('marin').bid = [10, 2]; k3.ledger('marin', true);
pp('marin').bid = [10, 2]; k3.ledger('marin', true);
ok(pp('marin').st === 8, 'under 30% two road legs running: on a break');
reset('marin', {b: 50, st: 3, bid: [10, 0]});
k3.ledger('marin', false);
ok(pp('marin').b === 50 && pp('marin').bid.join() === '0,0', 'a home leg resets the ledger without effects');

// ---------- homecomings ----------
const race = t.T().legs.find(x => x.kind === 'race');
reset('marin', {b: 50, t: 50, sp: 50, st: 3, bid: [5, 5]});
quiet(() => k3.onLeg(race, false));
ok(S().pend.includes('home:marin') && pp('marin').bidLast === 1, 'arriving home from the road queues each partner\'s homecoming');
t.render(); U.choose(/Hug/);
ok(S().bt.marin_home_ideal != null && pp('marin').homes === 1 && pp('marin').hk === 'ideal', 'answered nearly everything: the idealised homecoming');
U.close();
Object.assign(pp('marin'), {bidLast: 0.3});
ok(k3.homeKind('marin') === 'strangers', 'answered under half: strangers');
Object.assign(pp('marin'), {bidLast: 0.6});
ok(k3.homeKind('marin') === 'plain', '50–80% answered: an ordinary return, no change');
Object.assign(pp('marin'), {bidLast: 0.79});
ok(k3.homeKind('marin') === 'plain', 'idealised needs 80%');
reset('marin', {b: 50, t: 50, sp: 50, st: 3, bidLast: 0.3});
quiet(() => k3.playHome('marin'));
ok(S().pend.includes('nag:marin') && pp('marin').hk === 'strangers', 'strangers comes with the nag');
U.close(); S().pend = [];
Object.assign(pp('marin'), {jl: 55});
ok(k3.homeKind('marin') === 'suspicious', 'jealousy 50+: suspicious');
reset('marin', {b: 50, t: 50, sp: 80, st: 3});
quiet(() => k3.playHome('marin'));
ok(pp('marin').gapF === S().dn + 1, 'the idealisation gap (spark - bond 25+) queues a fight for the second morning');
U.close();
reset('marin', {b: 60, t: 50, st: 8});
quiet(() => k3.playHome('marin')); U.close();
ok(pp('marin').st === 3, 'a break resolves at the homecoming: back together at bond 50 and trust 40');
// The home round, R8 ({c:"mia", kind:"race"}): a homecoming on arrival from the road, and leaving it is not a road leg.
{
  const g8 = t.leg(), kind0 = g8.kind;
  g8.kind = 'race';
  reset('marin', {b: 50, t: 50, sp: 90, st: 8, bid: [4, 4]}); pp('marin').b = 60;
  S().trav = 'vela'; reset('vela', {trav: 1});
  quiet(() => k3.onLeg({id: 'R7', c: 'kel', kind: 'race'}, false));
  ok(S().pend.includes('home:marin'), 'arriving at the home round from the road queues a homecoming');
  t.render(); U.close();
  ok(pp('marin').st === 3 && pp('marin').homes === 1 && pp('marin').gapF === S().dn + 1 && pp('marin').jl > 0,
    'there too: the break resolves, the homes count rises, the gap fight is queued, the follower meets the partner', JSON.stringify(pp('marin')));
  S().trav = ''; pp('vela').trav = 0;
  reset('marin', {b: 50, t: 50, sp: 50, st: 3, bid: [10, 9]});
  quiet(() => k3.onLeg({id: 'R8', c: 'mia', kind: 'race'}, false));
  ok(pp('marin').b === 50 && pp('marin').bid.join() === '0,0' && !S().pend.includes('home:marin'), 'leaving the home round is not a road leg in the ledger, and Miami to Miami is no homecoming');
  g8.kind = kind0; S().pend = [];
}

// ---------- wait clocks and unless ----------
const li0 = S().li;
reset('marin', {sp: 10, st: 0});
k3.waitCheck(false);
ok(!pp('marin').taken && pp('marin').wait == null, 'before the wait leg, nothing happens');
S().li = t.T().legs.findIndex(x => x.id === 'R1');
t.fxDo(null, {flag: 'mia_marin_deal'});
k3.waitCheck(false);
ok(!pp('marin').taken && pp('marin').wait === 'skip', 'while unless holds, the wait is skipped');
t.fxDo(null, {unflag: 'mia_marin_deal'});
k3.waitCheck(false);
ok(!pp('marin').taken, 'a skipped wait is not checked again until the last race leg');
t.fxDo(null, {flag: 'mia_marin_deal'});
k3.waitCheck(true);
ok(!pp('marin').taken && pp('marin').wait === 'skip', 'on arrival there it stays skipped while unless still holds');
t.fxDo(null, {unflag: 'mia_marin_deal'});
k3.waitCheck(true);
ok(pp('marin').taken === 1 && t.whenOk('marin', {taken: true}), 'once unless no longer holds, they move on (taken)');
reset('marin', {sp: 40, st: 0});
k3.waitCheck(false);
ok(!pp('marin').taken && pp('marin').wait === 'done', 'with the spark lit, they wait no more and never move on');
S().li = li0;

// ---------- ultimatums ----------
S().ult = [];
reset('marin', {b: 50, t: 50, sp: 50, st: 3});
for (const id of ['u1', 'u2', 'u3']) t.fxDo('marin', {ult: [id, 1]});
ok(S().ult.filter(u => u.k === 'marin').length === 2, 'at most two ultimatums per person');
t.fxDo(null, {flag: 'u2'});
for (const u of S().ult) u.due = S().dn - 1;
S().pend = []; t.DAY_HOOKS.find(h => h.name === 'ult').f();
ok(S().pend.includes('ult:marin'), 'a due ultimatum resolves in the daily hooks');
const b1 = pp('marin').b;
t.render(); U.close(); t.render(); U.close();
const u1 = S().ult.find(u => u.id === 'u1'), u2 = S().ult.find(u => u.id === 'u2');
ok(u1.done && !u1.met && u2.done && u2.met && pp('marin').st === 8 && pp('marin').b === b1 + 10, 'an ult with no when: met when its flag is set (bond +10), missed otherwise (a break)', JSON.stringify(S().ult) + ' ' + pp('marin').st);
// A written ult: its demand shows without a scene; its when decides, not a flag of its id.
reset('zlock', {b: 50, t: 50, sp: 60, st: 3});
quiet(() => t.fxDo('zlock', {ult: ['zl_u1']}));
ok(S().pend.includes('ult:zlock'), 'a written ult with a demand and no scene is still shown');
t.render();
ok(/Stop running/.test(U.body()), 'its demand plays as a panel', U.body());
U.close();
const zu = S().ult.find(u => u.id === 'zl_u1');
t.fxDo(null, {flag: 'zl_u1'}); zu.due = S().dn - 1;
quiet(() => { t.DAY_HOOKS.find(h => h.name === 'ult').f(); t.render(); }); U.close();
ok(zu.done && !zu.met && pp('zlock').st === 8, 'the when decides: bond under 70 is missed even with a flag of its id');
S().ult = S().ult.filter(u => u.k !== 'zlock');
reset('zlock', {b: 75, st: 3});
quiet(() => t.fxDo('zlock', {ult: ['zl_u1']})); t.render(); U.close();
S().ult.find(u => u.id === 'zl_u1').due = S().dn - 1;
quiet(() => { t.DAY_HOOKS.find(h => h.name === 'ult').f(); t.render(); }); U.close();
ok(S().ult.find(u => u.id === 'zl_u1').met === true, 'and met when it holds');

// ---------- straying and betrayal candidates ----------
reset('marin', {b: 50, t: 50, sp: 20, st: 3, blow: 2, taken: 1});
quiet(() => k3.strayDay());
ok(pp('marin').stray === S().dn && !S().pend.includes('stray:marin'), 'neglected two legs, spark under 30, someone working on them: they stray');
pp('marin').stray = S().dn - 3; k3.strayDay();
ok(S().pend.includes('stray:marin'), 'and you hear about it three days later');
S().pend = [];
reset('marin', {b: 60, t: 30});
k3.betrayDay(); pp('marin').nb = S().dn - 7;
ok(k3.betrayers()[0] === 'marin', 'bond 60+ and trust 35 or less for 7 days: a betrayal candidate');

// ---------- standing promises and Vale's contract ----------
reset('vale', {b: 50, t: 50, sp: 60, st: 1, hid: 0});
t.fxDo('vale', {promise: 'vale_nolies'});
ok(t.whenOk('vale', {promise: true}), 'a no-lies promise is kept until a lie');
t.fxDo('vale', {lie: 1});
ok(t.whenOk('vale', {promise: false}), 'vale_nolies is broken by any lie to Vale');
reset('marin', {st: 3, sp: 50});
t.fxDo(null, {flag: 'mia_vale_deal'}); k3.valeTick();
const sv = S().sec.length;
t.fxDo('vale', {secret: ['*', 30, 'love']});
ok(S().sec.length === sv, 'with the deal, being seen with Vale makes no love secret');
S().clip = {who: 'marin', q: 1, dn: S().dn}; S().clips.push(S().clip);
t.fxDo(null, {post: true});
ok(t.whenOk(null, {flag: 'mia_vale_breach'}) && !t.whenOk(null, {flag: 'mia_vale_deal'}) && pp('vale').hid === 1 && pp('vale').jl === 26,
  'a post with another ♥ in shot breaches the deal: the flag, the deal cleared, hid back to 1, her jealousy +20 by style', JSON.stringify({hid: pp('vale').hid, jl: pp('vale').jl}));
t.fxDo(null, {unflag: 'mia_vale_breach'});
reset('vale', {st: 3, hid: 0});
t.fxDo(null, {flag: 'mia_vale_deal'}); k3.valeTick();
t.fxDo(null, {unflag: 'mia_vale_deal'});
ok(pp('vale').hid === 0, 'the deal ending leaves her public when she is Together');
reset('vale', {st: 1, hid: 0});
t.fxDo(null, {flag: 'mia_vale_deal'}); k3.valeTick();
t.fxDo(null, {unflag: 'mia_vale_deal'});
ok(pp('vale').hid === 1, 'any effect that clears the deal returns her hid to 1');
t.fxDo(null, {flag: 'mia_vale_deal'}); k3.valeTick();
S().res[S().leg] = {podk: 'cruz'}; k3.valeTick();
ok(t.whenOk(null, {flag: 'mia_vale_deal'}), 'a Champagne pick of crew who are never romanced is no breach');
S().res[S().leg] = {luckk: 'marin'}; k3.valeTick();
ok(t.whenOk(null, {flag: 'mia_vale_breach'}) && !t.whenOk(null, {flag: 'mia_vale_deal'}), 'a race-morning kiss with someone else is');
delete S().res[S().leg]; t.fxDo(null, {unflag: 'mia_vale_breach'});
t.fxDo(null, {flag: 'mia_vale_deal'}); k3.valeTick();
quiet(() => { t.fxDo('marin', {secret: ['*', 20, 'love']}); t.fxDo('marin', {leak: true}); });
ok(t.whenOk(null, {flag: 'mia_vale_breach'}), 'so is a love secret with another ♥ leaking in public');
S().pend = [];

// ---------- the fix round: rory_lit, leak:"heaviest", nour_benched, the follow gate ----------
{
  const s = S(), clone = o => JSON.parse(JSON.stringify(o));
  for (const k of ['rory', 'nour']) { P[k] = Object.assign({}, P.marin, {n: k}); s.pp[k] = clone(s.pp.marin); }
  s.adr = 0; s.pp.rory.sp = 0; s.pp.rory.st = 0; delete s.f.rory_lit;
  t.fxDo('rory', {sp: 10}); const half = s.pp.rory.sp;
  t.fxDo(null, {flag: 'rory_lit'}); t.fxDo('rory', {sp: 10});
  ok(half === 5 && s.pp.rory.sp === 15, "Rory's spark is halved until the flag rory_lit (set without the beat playing)", `${half} ${s.pp.rory.sp}`);
  quiet(() => {
    s.sec = [{k: 'marin', o: '*', w: 10, kind: 'love', src: []}, {k: 'vela', o: '*', w: 30, kind: 'love', src: []}, {k: 'cruz', o: '*', w: 90, kind: 'crime', src: []}];
    t.fxDo(null, {leak: 'heaviest'});
  });
  ok(s.sec[1].out && !s.sec[0].out && !s.sec[2].out, 'leak:"heaviest" exposes the heaviest open love secret about anyone', JSON.stringify(s.sec.map(x => x.out || 0)));
  const nx = t.T().legs.findIndex((g, j) => j > s.li && g.kind === 'race');
  quiet(() => { delete s.f.nour_benched; s.sec = [{k: 'nour', o: '*', w: 10, kind: 'love', src: []}]; t.fxDo('nour', {leak: true}); });
  const set = t.whenOk(null, {flag: 'nour_benched'}), hook = t.SLOT_HOOKS.find(h => h.name === 'nbench');
  const li0 = s.li; s.li = nx; hook.f(); const kept = t.whenOk(null, {flag: 'nour_benched'}); s.li = nx + 1; hook.f(); s.li = li0;
  ok(nx > 0 && set && kept && !t.whenOk(null, {flag: 'nour_benched'}), 'a love secret with Nour leaking sets nour_benched, held through the following round, cleared after it', `${nx} ${set} ${kept}`);
  const leg0 = s.leg; s.leg = 'R9';
  quiet(() => { s.sec = [{k: 'nour', o: '*', w: 10, kind: 'love', src: []}]; t.fxDo('nour', {leak: true}); });
  s.leg = leg0;
  ok(!t.whenOk(null, {flag: 'nour_benched'}), 'nour_benched is never set at R9');
  s.sec = []; s.pp.marin.b = 0; s.pp.marin.sp = 0;
  ok(k3.gateOk('marin', 'follow'), 'the follow gate has no engine threshold (the choice\'s need and when decide)');
  delete P.rory; delete P.nour; delete s.pp.rory; delete s.pp.nour; S().pend = [];
}

// ---------- the people card ----------
const card = k3.personCard('marin');
ok(card && card.n === 'Marin' && card.cast === 'm' && typeof card.tell === 'string' && card.rom === true, 'a person at a glance for the People tab', JSON.stringify(card));

// ---------- a save round trip ----------
t.save();
const back = JSON.parse(w.localStorage.getItem('tour1'));
ok(back.lv && back.pp.marin && back.pp.marin.st === pp('marin').st, 'love\'s state is in the save');
ok(!errors.length, 'no page errors', errors.join(' | '));

rmSync(TMP, {recursive: true, force: true});
console.log(`\n${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
