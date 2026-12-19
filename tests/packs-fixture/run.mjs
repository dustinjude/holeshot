// Runs the pack checker and compiler against the fixtures: good/ must pass, every case in bad.mjs must report its code,
// and the compiler's picture keys must follow S10 and S15. One line per case; exits 1 on any failure.
//   node tests/packs-fixture/run.mjs
import {readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync, cpSync, existsSync, mkdtempSync} from 'node:fs';
import {join, dirname, relative} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {check} from '../../tools/pack-check.mjs';
import {compile, loadPacks, plan, refsFor} from '../../tools/packs.mjs';
import {cases, find} from './bad.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const GOOD = join(HERE, 'good');
const WARN = new Set(['DEADROW', 'PARTWARN', 'FLAGUNUSED', 'LENWARN']);
// The fixture's stand-ins for RIVALS (core.js) and PRO_TOUR (courses.js), which do not exist yet.
const OPTS = {rivals: [{id: 'vela', ri: 10}], proTour: [{c: 'kel'}], bible: false};
const TMP = mkdtempSync(join(tmpdir(), 'packs-fixture-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why ? ': ' + why : ''}`); };

const readAll = dir => {
  const out = {};
  (function walk(d) { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.json')) out[relative(dir, p)] = JSON.parse(readFileSync(p, 'utf8')); } })(dir);
  return out;
};
// Writes a set of files as a packs folder at <tmp>/<name>/packs, with the refs beside it as in src/tour.
const writeSet = (name, files) => {
  const root = join(TMP, name), dir = join(root, 'packs');
  for (const [rel, v] of Object.entries(files)) { const p = join(dir, rel); mkdirSync(dirname(p), {recursive: true}); writeFileSync(p, JSON.stringify(v)); }
  cpSync(join(HERE, 'refs'), join(root, 'refs'), {recursive: true});
  return dir;
};
const base = readAll(GOOD);
const codes = r => [...new Set(r.errors.map(e => e.code))];

// good/ is clean.
const goodDir = writeSet('good', base);
const g = check(goodDir, OPTS);
ok(g.errors.length === 0, 'good/ has no errors', g.errors.slice(0, 5).map(e => `${e.code} ${e.file} ${e.path} ${e.msg}`).join(' | '));
ok(g.warnings.length === 0, 'good/ has no warnings', g.warnings.slice(0, 5).map(e => `${e.code} ${e.msg}`).join(' | '));

// Every bad case reports its code, and no error it is not allowed to cause.
const seen = new Set();
cases.forEach((c, i) => {
  const files = JSON.parse(JSON.stringify(base));
  try { c.mutate(files); } catch (e) { ok(false, `${c.code} ${c.name}`, 'mutate threw: ' + e.message); return; }
  const r = check(writeSet(`bad${i}`, files), OPTS);
  const pool = WARN.has(c.code) ? r.warnings : r.errors;
  const hit = pool.some(e => e.code === c.code);
  const extra = codes(r).filter(x => x !== c.code && !(c.also || []).includes(x));
  if (hit) seen.add(c.code);
  ok(hit && !extra.length, `${c.code} ${c.name}`, !hit ? `not reported (got ${[...codes(r), ...r.warnings.map(w => 'w:' + w.code)].join(', ') || 'nothing'})` : extra.length ? `also reported ${extra.join(', ')}` : '');
});
const ALL = ['SHAPE', 'WHEN', 'FX', 'ID', 'DUPID', 'RESERVED', 'REF', 'SCHED', 'SCOPE', 'RIVALRI', 'LEGS', 'DEADROW', 'LEGRULE', 'SEAM', 'ONEFIXED',
  'PART', 'PARTWARN', 'RESOLVE', 'ENDDOCK', 'RESULT', 'FLAGREAD', 'FLAGUNUSED', 'REMEMBER', 'HV', 'VAR', 'MIN', 'GTANAME', 'PROMPTBAN', 'REALAGENCY',
  'DENY', 'JETSKI', 'REALPEOPLE', 'ENDEAR', 'PRONOUN', 'CRIMEME', 'TOKEN', 'AGE', 'YOUNG', 'SHIELD', 'NOHEART', 'BLACK', 'LIMIT', 'DRINK', 'LOCK',
  'CRIMEFREE', 'LEN', 'LENWARN', 'CAST', 'SHOT', 'SHOTLEN', 'LANG', 'BUDGET', 'COLLIDE', 'REFS', 'PRESENCE', 'WEAR', 'LATER',
  'DISTRICT', 'DGATE', 'DREACH', 'GATES', 'ROUTE', 'ROUTESET', 'ROUTELEAD', 'STRAND', 'UNREACH', 'GATESLOT', 'ENC', 'ENCPIC', 'ENCREACH', 'ENDS', 'GATEFLAG'];
const missing = ALL.filter(c => !seen.has(c));
ok(!missing.length, 'every rule code has a failing case', missing.join(', '));

const people = (f, c) => f[`${c}/people.json`];
const cap = (files, id, text) => { find(files, id).scene[0].cap = text; };
// Rules with a good side: each mutation of good/ must stay clean (no errors, or only the listed codes absent).
{
  const pair = (name, mutate, opts = {}) => {
    const files = JSON.parse(JSON.stringify(base));
    try { mutate(files); } catch (e) { ok(false, name, 'mutate threw: ' + e.message); return; }
    const r = check(writeSet('pair' + n, files), {...OPTS, ...opts});
    ok(!r.errors.length, name, r.errors.slice(0, 4).map(e => `${e.code} ${e.file} ${e.path} ${e.msg}`).join(' | '));
  };
  const runAt = (f, fixed) => { f['mia/runs.json'][0].fixed = fixed; };
  pair('a fixed run started by an offered beat in its slot is fine', f => { runAt(f, {leg: 'L0', wd: 4, slot: 'n'}); find(f, 'marin_night').ch[1].fx.run = 'mia_r_flash'; });
  pair('a fixed run in a fixed beat\'s slot is not a second fixed item', f => { runAt(f, {leg: 'L0', wd: 2, slot: 'm'}); find(f, 'marin_hap').ch = [{t: 'Ride', fx: {run: 'mia_r_flash'}}, {t: 'Stay', fx: {}}]; });
  pair('a part may name a var group (the resolution) as its host', f => { f['tr/lines/vela.json'].beats.push({id: 'vela_sunday', in: 'kel_res',
    scene: [{bg: 'kel:yard', who: [['vela', 'flat']], shot: 'Vela watches the yard from the trailer steps at dusk.', cap: 'Vela watches from the trailer.'}]}); });
  // Added 1 Dec 2026 (fix round): refs by casting; a part's in may name any member of a var group.
  pair('five written choices whose needs let at most 3 show at once', f => { find(f, 'omar_tea').ch = [{t: 'A', need: {flag: 'kel_teo_help'}, fx: {}}, {t: 'B', need: {noflag: 'kel_teo_help'}, fx: {}},
    {t: 'C', need: {flag: 'kel_teo_help'}, fx: {}}, {t: 'D', need: {noflag: 'kel_teo_help'}, fx: {}}, {t: 'E', fx: {}}]; });
  pair('endings noche and alone may name any pack\'s people', f => { f['tr/endings.json'].noche[0].scene[0].who = [['noa', 'up']]; f['tr/endings.json'].alone[0].scene[0].who = [['marin', 'flat']]; });
  pair('leak:"heaviest", side and its flag, sold and ruined', f => { find(f, 'marin_told').ch[1].fx.leak = 'heaviest'; find(f, 'omar_tea').ch[0].fx.side = 'kerr'; find(f, 'omar_tea').ch[1] = {...find(f, 'omar_tea').ch[1], fx: {sold: 'ski'}};
    find(f, 'noa_meet').when = {...(find(f, 'noa_meet').when || {}), ruined: false}; });
  pair('a schedule row dressed in one of the person\'s outfits', f => { people(f, 'mia').marin.sched[1][3] = {wear: 'off'}; });
  pair('a press question with text variants', f => { f['tr/lines/vela.json'].seam = {press: [{id: 'vela_q1', say: [['vela', 'Ready?']], ch: [{t: 'Yes', fx: {}}], v: [{when: {b: 30}, say: [['vela', 'Ready now?']]}]}]}; });
  pair('a one-casting man may have refs (a plain list is his casting\'s)', f => { people(f, 'kel').bram.refs = ['refs/marin-face.jpg']; });
  pair('refs for a man casting by key (Rory\'s {m})', f => { people(f, 'mia').marin.refs = {m: ['refs/marin-face.jpg'], w: ['refs/marin-34.jpg']}; });
  {
    const two = {cast: {design: 'm', both: true}}, one = {g: 'he'};
    const r1 = refsFor({...two, refs: ['a.jpg']}, 'm'), r2 = refsFor({...two, refs: ['a.jpg']}, 'w'), r3 = refsFor({...two, refs: {w: ['b.jpg']}}, 'w'),
      r4 = refsFor({...one, refs: ['c.jpg']}, null), r5 = refsFor({...two, refs: {w: ['b.jpg']}}, 'm');
    ok(r1.join() === 'a.jpg' && !r2.length && r3.join() === 'b.jpg' && r4.join() === 'c.jpg' && !r5.length,
      'refsFor: a plain list is the designed (or only) casting\'s; a keyed object gives each casting its own', JSON.stringify([r1, r2, r3, r4, r5]));
  }
  pair('a part may name a member of a var group (not the catch-all) as its host', f => { f['tr/lines/vela.json'].beats.push({id: 'vela_sunday', in: 'kel_res_win',
    scene: [{bg: 'kel:yard', who: [['vela', 'flat']], shot: 'Vela watches the yard from the trailer steps at dusk.', cap: 'Vela watches from the trailer.'}]}); });
  {
    const f = JSON.parse(JSON.stringify(base));
    for (const b of f['kel/lines/bram.json'].beats) if (b.var === 'kel_res') b.ch = [{t: 'Stay', fx: {}}, {t: 'Go', fx: {}}, {t: 'Wait', fx: {}}];
    f['tr/lines/vela.json'].beats.push({id: 'vela_sunday', in: 'kel_res_any',
      scene: [{bg: 'kel:yard', who: [['vela', 'flat']], shot: 'Vela watches the yard from the trailer steps at dusk.', cap: 'Vela watches from the trailer.'}]});
    const r = check(writeSet('varpart', f), OPTS);
    ok(!r.errors.length && !r.warnings.some(w => w.code === 'PARTWARN'), 'a var host whose members have 3 choices each and a part with none shows 3 (no PARTWARN)',
      [...r.errors, ...r.warnings].slice(0, 4).map(e => `${e.code} ${e.msg}`).join(' | '));
  }
  {
    // The finale town (its week has !enddock) needs no heart and no card; MIN must not ask for them (other rules may object
    // to the rest of this made-up finale, so only MIN is looked at).
    const f = JSON.parse(JSON.stringify(base));
    f['tour.json'].weeks.std['7n'] = '!enddock';
    delete find(f, 'kel_duel').ch[0].fx.card;
    people(f, 'kel').noa.town = 'cameo';
    const r = check(writeSet('finale', f), OPTS);
    const min = r.errors.filter(e => e.code === 'MIN' && /heart|card/.test(e.msg));
    ok(!min.length, 'the finale town (with !enddock) needs no heart and no card', min.map(e => e.msg).join(' | '));
    const g = JSON.parse(JSON.stringify(base));
    delete find(g, 'kel_duel').ch[0].fx.card;
    ok(check(writeSet('nocard', g), OPTS).errors.some(e => e.code === 'MIN' && /card/.test(e.msg)), 'any other town without a card fails MIN');
  }
  // Added 1 Dec 2026.
  pair('needs about the same person still clash (host b 50 and bx 49, part with two)', f => { find(f, 'vela_meet').ch[0].need = {b: 50}; find(f, 'vela_meet').ch[1].need = {bx: 49}; find(f, 'noa_recuse').ch = [{t: 'Thank Noa'}, {t: 'Say nothing to Noa'}]; });
  pair('flag against noflag still clashes across people', f => { find(f, 'vela_meet').ch[0].need = {flag: 'kel_teo_help'}; find(f, 'vela_meet').ch[1].need = {flag: 'kel_teo_help'}; find(f, 'noa_recuse').ch = [{t: 'Thank Noa', need: {noflag: 'kel_teo_help'}}, {t: 'Say nothing to Noa'}]; });
  pair('a throw band with lo, hi, moto and a rival vs', f => { find(f, 'marin_fish').ch[0].fx.band = {lo: 2, hi: 12, moto: 2, fee: 20000, vs: 'vela'}; });
  pair('a throw band without vs', f => { find(f, 'marin_fish').ch[0].fx.band = {lo: 4, hi: 4, moto: 1, fee: 20000}; });
  pair('dates and seen on a date id', f => { find(f, 'omar_tea').when = {dates: {vela: 2}, seen: 'vela_d_cafe'}; });
  pair('one vgate on every member of a var group, the catch-all included', f => { for (const b of f['kel/lines/bram.json'].beats) if (b.var === 'kel_res') b.vgate = {st: 0}; });
  pair('a vgate on some members only', f => { for (const b of f['kel/lines/bram.json'].beats) if (b.var === 'kel_res' && b.id !== 'kel_res_win') b.vgate = {st: 0}; });
  pair('an allowed word with an apostrophe (Nor\'wester) in a line', f => { f['kel/city.json'].allow = [...(f['kel/city.json'].allow || []), 'Nor\'wester']; cap(f, 'omar_tea', 'Omar says the nor’wester is coming.'); });
  pair('days, months, holidays and the tour towns are English', f => { find(f, 'omar_tea').scene[0].cap = 'Monday in December, Miami at nine o\'clock. Hell.'; });
  pair('a ship\'s first officer is not a law officer', f => { people(f, 'kel').noa.role = 'first officer of a charter yacht'; delete people(f, 'kel').noa.lock; });
  pair('refs fall back to src/tour/refs', f => { people(f, 'mia').marin.refs = ['refs/nour-face.jpg']; });
  pair('tour:true without ri needs no gear or ski', f => { people(f, 'tr').cruz.tour = true; });
  pair('heat in a Miami beat on a Miami leg is fine', f => { find(f, 'marin_fish').ch[0].fx = {...find(f, 'marin_fish').ch[0].fx, heat: 5}; });
  pair('a when.home:true remote call may read heat', f => { Object.assign(find(f, 'marin_call_r1'), {leg: ['L0', 'R1']}); find(f, 'marin_call_r1').when = {home: true, heat: 20}; });
  // PRONOUN's good side: the nearer one-casting antecedent, speakers, and new people.
  for (const [t, id, k] of [['Noa tells Lise she is late.', 'omar_tea', 'cap'], ['Noa waves. Omar says he is late.', 'omar_tea', 'cap'],
    ['A man sells fish behind {him:noa}.', 'noa_meet', 'cap'], ['Noa\'s brother sails at dawn.', 'omar_tea', 'cap'], ['Omar and his son mend nets.', 'noa_meet', 'cap']])
    pair(`PRONOUN passes "${t}"`, f => { find(f, id).scene[0][k] = t; });
  pair('PRONOUN passes a two-casting speaker\'s own "she" about someone else', f => { find(f, 'noa_meet').scene[0].say = [['noa', 'She is late again.']]; });
  pair('moto 1 read on moto 1\'s night', f => { find(f, 'vela_dark').when = {m1: {p: 3}}; });
  pair('moto 1 read in the fixed press scrum and its part', f => { Object.assign(find(f, 'vela_pools'), {fixed: true, when: {m1: {p: 3}}}); });
  pair('a met flag of a real person', f => { find(f, 'omar_tea').when = {flag: 'kel_noa_met'}; });
  pair('a secret of kind crime', f => { find(f, 'marin_told').ch[0].fx = {secret: ['noa', 10, 'crime']}; });
  pair('a keepsake read after it is given', f => { find(f, 'noa_meet').ch[0].fx.keep = 'A tide table'; (find(f, 'kel_res_any').scene[0].v ||= []).push({when: {keep: 'A tide table'}, cap: 'The tide table is in your pocket.'}); });
  pair('a Miami crew person in a town beat on the crew leg', f => { find(f, 'omar_tea').scene[0].who.push(['marin', 'up']); });
  pair('a traveller\'s epilogue line is not on a crime:false leg', f => { f['tr/lines/vela.json'].epi[0].x = 'The smuggler\'s cove, years later.'; });
  pair('a crime word in a Miami beat that is not on the crew leg', f => { cap(f, 'marin_fish', 'Marin says the inlet was for smuggling once.'); });
  pair('a choice about a one-casting man in frame may say him', f => { find(f, 'omar_tea').ch[0].t = 'Ask him about Teo'; });
  pair('"miss" the verb is not a title', f => { cap(f, 'noa_meet', 'Noa will miss the harbour. I miss it too.'); });
  pair('a short ban.crime entry is not taken back to a base (weed is not we + ed)', f => { f['tour.json'].ban.crime.push('weed'); cap(f, 'omar_tea', 'We sit with Omar.'); });
  pair('a flag set by the slot\'s fixed beat and read by an ordinary beat in that slot', f => { find(f, 'kel_feast').ch = [{t: 'Eat', fx: {flag: 'kel_feasted'}}, {t: 'Pass', fx: {}}];
    Object.assign(find(f, 'omar_tea'), {wd: 2, when: {flag: 'kel_feasted'}}); });
  pair('beats may set tr_case_tip', f => { find(f, 'vela_pools').ch[0].fx.flag = 'tr_case_tip'; });
  pair('tr_marisa_flies is engine-set', f => { find(f, 'omar_tea').when = {flag: 'tr_marisa_flies'}; });
  pair('mia/lines/open.json holds ev:"open" beats and may show another town', f => { f['mia/lines/open.json'] = {beats: [{id: 'mia_open_october', ev: 'open',
    scene: [{bg: 'kel:quay', who: [], shot: 'An empty pits quay at dusk, trailers and canopies.', cap: 'Last October.'}]}]}; });
  pair('valid districts, gates, enc and ends pass with 0 errors', f => {
    const k = f['kel/city.json'];
    for (const p of ['quay', 'hotel', 'cafe', 'yard']) k.places[p].district = 'harbour';
    for (const p of ['bar', 'strand']) k.places[p].district = 'night';
    k.districts = {
      harbour: {n: 'Harbour', risk: 0, crowd: {m: 'Morning boats.', a: 'Busy quay.', e: 'Quiet tables.', n: 'Lanterns on the quay.'}, enc: []},
      night: {n: 'Strand', risk: 1, crowd: {m: 'Empty sand.', a: 'Boats pulled up.', e: 'Fires lit.', n: 'Music on the sand.'},
        gate: {open: [{faction: 'indie'}, {fol: 10000}], why: 'On the list.'}, enc: []},
    };
    f['tour.json'].rules.branch = {on: true, gates: {
      g1: {from: 'L0', to: 'L0', routes: ['vos', 'indie']},
      g5: {from: 'L2', to: 'L2', routes: ['crown', 'phantom', 'fall', 'burn']},
    }};
    find(f, 'marin_fish').ch[0].fx.route = {g1: 'vos'};
    find(f, 'marin_fish').ch[1].fx.route = {g1: 'indie'};
    f['kel/lines/omar.json'].enc = [{
      id: 'enc_kel_yard', on: 'walk', leg: 'R1', at: 'yard', slot: 'm', when: {route: 'g1:indie'},
      title: 'The yard', panels: [{who: [['omar', 'flat']], cap: 'Omar wipes his hands on a rag.'}],
      ch: [{t: 'Talk parts', fx: {b: 2}}, {t: 'Leave him to it', fx: {}}],
    }];
    const mk = t => ({t, panels: [{card: true, cap: `${t} in the harbour.`}]});
    f['tr/endings.json'].ends = {
      crown: {n: 'Crown', champ: mk('Champion'), witness: mk('Witness'), long: mk('The Long Way')},
      phantom: {n: 'Phantom', owned: mk('Owned'), freight: mk('Freight'), book: mk('The Book'), envelope: mk('One Envelope')},
      fall: {n: 'The Fall', indicted: mk('Indicted'), baylost: mk('Bay Seven Lost'), sold: mk('Sold Off')},
      burn: {n: 'Burn the Boats', gone: mk('Gone')},
    };
  });
}
// MIN reads the bible's tables: a town's story beats and a person's Beats row must be real scene ids (a beat, date, call,
// var group...), not an id that only appears as a flag or any other string.
{
  const minOf = bible => check(goodDir, {...OPTS, bible}).errors.filter(e => e.code === 'MIN').map(e => e.msg);
  ok(!minOf({town: {kel: new Set(['kel_res', 'kel_duel', 'noa_d_cafe'])}, noa: new Set(['noa_meet'])}).length, 'MIN: story-table ids that are beats, dates and var groups pass');
  ok(minOf({town: {kel: new Set(['kel_houseboat'])}}).some(m => /story beat kel_houseboat/.test(m)), 'MIN: a missing story-table beat fails');
  ok(minOf({noa: new Set(['kel_gift'])}).some(m => /kel_gift/.test(m)), 'MIN: an id that exists only as a flag does not count as a beat');
}
// Pending packs: a calendar pack not written yet is one WARN [PENDING], not an error per reference; --complete makes
// them errors again; the packs that exist are still checked in full.
{
  const f = JSON.parse(JSON.stringify(base));
  for (const k of Object.keys(f)) if (k.startsWith('kel/')) delete f[k];
  const dir = writeSet('pending', f);
  const r = check(dir, OPTS), rc = check(dir, {...OPTS, complete: true});
  const pend = r.warnings.filter(w => w.code === 'PENDING');
  ok(!r.errors.length && pend.some(w => /pack kel is not written yet/.test(w.msg)), 'a missing calendar pack is one WARN [PENDING], no errors', r.errors.slice(0, 3).map(e => `${e.code} ${e.msg}`).join(' | '));
  ok(rc.errors.length > 0 && !rc.warnings.some(w => w.code === 'PENDING') && rc.errors.some(e => e.code === 'SEAM'), `--complete makes them errors (${rc.errors.length})`);
  {
    const f3 = JSON.parse(JSON.stringify(f));
    find(f3, 'marin_fish').scene[0].who.push(['noa', 'flat']);
    const r3 = check(writeSet('pending3', f3), OPTS);
    const pp = r3.warnings.filter(w => w.code === 'PENDING' && /to people/.test(w.msg));
    ok(!r3.errors.length && pp.length === 1 && pp[0].file === 'mia/lines/marin.json' && /\(noa\)/.test(pp[0].msg), 'people not written yet are filed under the file that names them', [...r3.errors, ...pp].map(w => `${w.file}: ${w.msg}`).join(' | '));
  }
  {
    // A card id with a pending pack's code is waived into that pack's PENDING tally, and an ID error under --complete.
    const f4 = JSON.parse(JSON.stringify(f));
    find(f4, 'marin_fish').ch[0].fx.card = 'kel_card_envelope';
    const d4 = writeSet('pending4', f4), r4 = check(d4, OPTS), r4c = check(d4, {...OPTS, complete: true});
    ok(!r4.errors.some(e => e.code === 'ID'), 'a card with a pending pack\'s code is waived under PENDING', r4.errors.filter(e => e.code === 'ID').map(e => e.msg).join(' | '));
    ok(r4c.errors.some(e => e.code === 'ID' && /kel_card_envelope/.test(e.msg)), 'and is an ID error under --complete');
    find(f4, 'marin_fish').ch[0].fx.card = 'zq_card_envelope';
    ok(check(writeSet('pending5', f4), OPTS).errors.some(e => e.code === 'ID' && /zq_card/.test(e.msg)), 'a card with no pack\'s code at all is still an ID error');
  }
  {
    // A pronoun token naming someone whose pack's people.json is pending ({son:noa} while kel is not written) is waived
    // under PENDING with the people not written yet, and a TOKEN error under --complete; a name in no pack still errs.
    const f7 = JSON.parse(JSON.stringify(f));
    find(f7, 'marin_fish').scene[0].cap = 'Marin asks after {son:noa}.';
    const d7 = writeSet('pending7', f7), r7 = check(d7, OPTS), r7c = check(d7, {...OPTS, complete: true});
    ok(!r7.errors.some(e => e.code === 'TOKEN') && r7.warnings.some(w => w.code === 'PENDING' && /\(noa\)/.test(w.msg)), 'a pronoun token naming a pending pack\'s person is waived under PENDING', [...r7.errors.filter(e => e.code === 'TOKEN'), ...r7.warnings].map(e => e.msg).join(' | '));
    ok(r7c.errors.some(e => e.code === 'TOKEN' && /names nobody/.test(e.msg)), 'and is a TOKEN error under --complete');
  }
  {
    // A show fx naming a pending pack's show is waived into that pack's PENDING tally, and a REF error under --complete.
    const f6 = JSON.parse(JSON.stringify(f));
    find(f6, 'marin_fish').ch[0].fx.show = 'kel_strand_fire';
    const d6 = writeSet('pending6', f6), r6 = check(d6, OPTS), r6c = check(d6, {...OPTS, complete: true});
    ok(!r6.errors.length, 'a show of a pending pack is waived under PENDING', r6.errors.slice(0, 3).map(e => `${e.code} ${e.msg}`).join(' | '));
    ok(r6c.errors.some(e => e.code === 'REF' && /kel_strand_fire/.test(e.msg)), 'and is a REF error under --complete');
  }
  find(f, 'marin_fish').ch[0].fx.teleport = 1;
  find(f, 'marin_fish').scene[0].bg = 'docks';
  const r2 = check(writeSet('pending2', f), OPTS);
  ok(r2.errors.some(e => e.code === 'FX') && r2.errors.some(e => e.code === 'REF' && /docks/.test(e.msg)), 'packs that exist are still checked in full while another is pending');
  let built = null;
  try { built = compile({dir, checkOpts: OPTS}); } catch (e) { built = e; }
  ok(!(built instanceof Error), 'compile() succeeds with a pending pack', built instanceof Error ? built.message.split('\n')[1] : '');
}
// An @role in a Miami person's beat on a road leg is that town's place.
{
  const files = JSON.parse(JSON.stringify(base));
  find(files, 'marin_visit').scene.push({bg: '@pits', who: [['marin', 'flat']], shot: 'Marin squints at the trailers in the pits, evening.', cap: 'The pits.'});
  const P = plan(loadPacks(writeSet('role', files)));
  const pic = find(P.stamped, 'marin_visit').scene[1].pic;
  const k = typeof pic === 'string' ? pic : Object.values(pic || {})[0];
  const from = P.cat[k]?.from || P.cat[P.cat[k]?.of]?.from || '';
  ok(/^kel-/.test(from), 'a Miami beat at R1 that names @pits is at Kelso\'s pits', `from ${from || 'nothing'} (${k})`);
}

// --skeleton relaxes MIN, LANG and FLAGUNUSED only.
{
  const files = JSON.parse(JSON.stringify(base));
  files['kel/lines/omar.json'].greet['2'].down.pop();
  find(files, 'omar_tea').scene[0].cap = 'Omar says zorblat.';
  find(files, 'omar_tea').ch[0].fx.flag = 'kel_unused';
  find(files, 'omar_tea').colour = 'red';
  const r = check(writeSet('skel', files), {...OPTS, skeleton: true});
  ok(codes(r).join() === 'SHAPE' && !r.warnings.some(w => w.code === 'FLAGUNUSED'), '--skeleton relaxes only MIN, LANG and FLAGUNUSED', codes(r).join());
}

// Parts with two choices, and what is visible at once.
const pair = (name, mutate) => { const files = JSON.parse(JSON.stringify(base)); mutate(files); const r = check(writeSet('pair' + n, files), OPTS);
  ok(!r.errors.length, name, r.errors.slice(0, 4).map(e => `${e.code} ${e.file} ${e.path} ${e.msg}`).join(' | ')); };
{
  const twoOk = f => { find(f, 'noa_recuse').ch = [{t: 'Thank Noa', need: {b: 50}}, {t: 'Nod', need: {bx: 49}}]; };
  pair('a part may hold two choices while the scene shows 3 at most (needs that cannot hold together count once)', twoOk);
  const f = JSON.parse(JSON.stringify(base)); twoOk(f);
  const r = check(writeSet('pvis', f), OPTS);
  ok(!r.warnings.some(w => w.code === 'PARTWARN'), 'PARTWARN counts the largest set visible at once', r.warnings.map(w => w.msg).join(' | '));
  const g = JSON.parse(JSON.stringify(base)); find(g, 'noa_recuse').ch = [{t: 'Thank Noa'}, {t: 'Nod'}];
  ok(check(writeSet('pvis2', g), OPTS).errors.some(e => e.code === 'PART'), 'a part with two choices that makes 4 visible is refused');
}
pair('tk, leakd and rr in their good forms', f => { Object.assign(find(f, 'vela_title').when, {tk: {noa: 20}, leakd: 'noa', rr: ['vela', 'you']}); find(f, 'omar_tea').when = {leakd: true}; find(f, 'omar_tea').ch[0].fx.debt = {bram: 'clear'}; });
{
  // An opening beat about one person takes their id and meets their bible beat.
  const f = JSON.parse(JSON.stringify(base));
  f['mia/lines/open.json'] = {beats: [{id: 'marin_dawn', k: 'marin', ev: 'open', scene: [{bg: 'kel:quay', who: [], shot: 'An empty pits quay at dawn, trailers and canopies.', cap: 'Dawn.'}]}]};
  const d = writeSet('openk', f);
  const r = check(d, OPTS), rm = check(d, {...OPTS, bible: {marin: new Set(['marin_dawn'])}});
  ok(!r.errors.length && !rm.errors.some(e => e.code === 'MIN' && /marin_dawn/.test(e.msg)), 'an ev:"open" beat with k:"marin" may be marin_dawn, and meets the bible\'s marin_dawn', [...r.errors, ...rm.errors.filter(e => /marin_dawn/.test(e.msg))].slice(0, 3).map(e => `${e.code} ${e.msg}`).join(' | '));
}

// The finale's cue chain (tech 2.2): the beat that fills !enddock cues a shore walk (not fixed, hosting a part), which cues
// the End of the Dock. Only the chain's rules are looked at here (the made-up finale trips others: RESOLVE, MIN...).
{
  const finale = f => {
    f['tour.json'].weeks.std['7e'] = '!enddock';
    for (const b of f['kel/lines/bram.json'].beats) if (b.var === 'kel_res') b.fx = {cue: 'kel_shore'};
    f['kel/lines/bram.json'].beats.push({id: 'kel_shore', leg: 'R1', wd: 7, slot: 'e', title: 'The shore', fx: {cue: 'enddock'},
      scene: [{bg: 'strand', who: [['bram', 'flat']], shot: 'Bram walks the strand at dusk, boots in hand.', cap: 'The shore.'}]});
    f['kel/lines/omar.json'].beats.push({id: 'omar_shore', in: 'kel_shore', leg: 'R1', scene: [{bg: 'strand', who: [['omar', 'flat']], shot: 'Omar waves from the strand at dusk.', cap: 'Omar waves.'}]});
  };
  const CH = ['ENDDOCK', 'PART', 'REF', 'ONEFIXED', 'SEAM'];
  const f = JSON.parse(JSON.stringify(base)); finale(f);
  const r = check(writeSet('finale2', f), OPTS).errors.filter(e => CH.includes(e.code) && !/fixed or delivered/.test(e.msg));
  ok(!r.length, 'a finale chain: !enddock\'s beat cues a shore walk hosting a part, which cues enddock', r.slice(0, 3).map(e => `${e.code} ${e.path} ${e.msg}`).join(' | '));
  const g = JSON.parse(JSON.stringify(base)); finale(g); g['kel/lines/bram.json'].beats.find(b => b.id === 'kel_shore').fx.cue = ['enddock', 'omar_tea'];
  ok(check(writeSet('finale3', g), OPTS).errors.some(e => e.code === 'ENDDOCK' && /after the End of the Dock/.test(e.msg)), 'ENDDOCK: nothing is cued beside the End of the Dock');
  const h = JSON.parse(JSON.stringify(base)); finale(h); delete h['kel/lines/bram.json'].beats.find(b => b.id === 'kel_res_any').fx; for (const b of h['kel/lines/bram.json'].beats) if (b.var === 'kel_res') delete b.fx;
  ok(check(writeSet('finale4', h), OPTS).errors.some(e => e.code === 'PART' && /kel_shore/.test(e.msg)), 'a beat nobody cues from a fixed beat may not host parts');
}

// Wardrobe by leg: good forms pass.
{
  const f = JSON.parse(JSON.stringify(base));
  Object.assign(people(f, 'tr').vela.wear, {cover: 'a closed black zip jacket over the vest', byLeg: {R1: 'cover'}});
  find(f, 'vela_meet').scene[0].wear = {vela: 'usual'};
  const r = check(writeSet('wearok', f), OPTS);
  ok(!r.errors.length, 'wear.byLeg and a panel\'s wear that name outfits and legs pass', r.errors.slice(0, 3).map(e => `${e.code} ${e.path} ${e.msg}`).join(' | '));
}
// Wardrobe by leg changes only the affected pictures (count fixtures): Nour in the cover at R1 and R7, the rain shell at R6.
{
  const COUNT = join(HERE, '..', 'packs-count');
  const catOf = (dir, name) => { const lib = join(TMP, name); compile({dir, lib, skeleton: true}); const c = {};
    for (const f of readdirSync(join(lib, 'catalog'))) if (f !== 'index.json') Object.assign(c, JSON.parse(readFileSync(join(lib, 'catalog', f), 'utf8'))); return c; };
  const before = catOf(COUNT, 'wear0');
  const copy = join(TMP, 'wearc', 'packs'); cpSync(COUNT, copy, {recursive: true});
  const pf = join(copy, 'tr', 'people.json'), pj = JSON.parse(readFileSync(pf, 'utf8'));
  Object.assign(pj.nour.wear, {cover: 'the broadcast kit with its black zip jacket closed over the vest', rain: 'a black rain shell over the broadcast kit', byLeg: {R1: 'cover', R7: 'cover', R6: 'rain'}});
  writeFileSync(pf, JSON.stringify(pj));
  const after = catOf(copy, 'wear1');
  const gone = Object.keys(before).filter(k => !(k in after)), added = Object.keys(after).filter(k => !(k in before));
  const changed = Object.keys(before).filter(k => k in after && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  const nourDressed = k => { const s = after[k]; return typeof s.dress === 'string' ? s.who?.[0] === 'nour' : !!s.dress?.nour; };
  const kitOk = gone.every(k => before[k].t === 'kit' && before[k].who?.[0] === 'nour') && added.every(k => after[k].t === 'kit' && after[k].who?.[0] === 'nour')
    && added.filter(k => !after[k].edit).every(nourDressed) && gone.length === added.length;
  const panOk = changed.every(k => after[k].t === 'panel' && nourDressed(k) && JSON.stringify({...after[k], dress: undefined}) === JSON.stringify({...before[k], dress: undefined}));
  ok(kitOk && panOk && added.length > 0 && changed.length > 0, `wear.byLeg changes only Nour's pictures on R1, R6 and R7 (${added.length / 2} kits re-keyed, ${changed.length} panels re-dressed, ${Object.keys(before).length - gone.length - changed.length} unchanged)`,
    [...gone.filter(k => !(before[k].t === 'kit' && before[k].who?.[0] === 'nour')), ...changed.filter(k => !(after[k].t === 'panel' && nourDressed(k)))].slice(0, 4).join(' '));
}

// The compiler.
const out =join(TMP, 'out'), lib = join(TMP, 'lib');
let res = null;
try { res = compile({dir: goodDir, out, lib, checkOpts: OPTS}); ok(true, 'compile() on good/ succeeds'); } catch (e) { ok(false, 'compile() on good/ succeeds', e.message.split('\n').slice(0, 3).join(' | ')); }
if (res) {
  ok(['tr', 'mia', 'kel', 'epi'].every(c => res.packv[c] && existsSync(join(out, `${c}.json`))), 'writes out/<c>.json and out/epi.json with versions');
  ok(['tr', 'mia', 'kel', 'index'].every(c => existsSync(join(lib, 'catalog', `${c}.json`))) && existsSync(join(lib, 'talkcast.json')), 'writes the catalog, its index and talkcast.json');
  const tc = JSON.parse(readFileSync(join(lib, 'talkcast.json'), 'utf8'));
  const trOut = JSON.parse(readFileSync(join(out, 'tr.json'), 'utf8'));
  ok(trOut.lines?.vela?.seam?.press?.[0]?.id === 'vela_press_1' && !JSON.stringify(trOut.lines.vela.seam).includes('"pic"'), 'a tour person\'s seam text is carried in the compiled pack, with no pictures');
  const epiOut = JSON.parse(readFileSync(join(out, 'epi.json'), 'utf8'));
  ok(epiOut.people?.kel?.noa?.later?.some(x => x.id === 'noa_t_postcard') && epiOut.people.kel.noa.who?.n === 'Noa' && !epiOut.people.kel.noa.later.some(x => x.id === 'noa_t_clean'),
    'postcards (a town text on a later leg) are carried into epi.json with their sender, and nothing else is');
  ok(tc.kel?.tavi?.young === true && !('look' in tc.kel.noa) && !('sched' in tc.kel.noa) && tc.kel.noa.cast?.both === true, 'talkcast has castings and young, no photo fields');
  ok(res.stats.total > 0 && res.stats.dollars === +(res.stats.total * 0.068).toFixed(2), `stats: ${res.stats.total} pictures, $${res.stats.dollars}`);
  const kelOut = JSON.parse(readFileSync(join(out, 'kel.json'), 'utf8'));
  ok(!kelOut.lines.noa.follow && !kelOut.lines.noa.dock, 'follow and dock move to epi.json');
  const idx = JSON.parse(readFileSync(join(lib, 'catalog', 'index.json'), 'utf8'));
  const disagree = idx.packs.filter(e => (res.stats.perPack[e.c]?.pictures ?? 0) !== e.count || (res.stats.perPack[e.c]?.lazy ?? 0) !== e.lazy).map(e => e.c);
  ok(!disagree.length && idx.packs.some(e => e.c === 'epi') && Object.keys(res.stats.perPack).every(c => idx.packs.some(e => e.c === c)), '--stats and index.json agree per pack (endings under epi)', disagree.join());
  // New tags: none on a rebuild; a changed world line or wear counts every picture that uses it.
  const again = compile({dir: goodDir, lib, checkOpts: OPTS});
  const w = JSON.parse(JSON.stringify(base)); w['kel/city.json'].world += ' Gulls.';
  const ww = compile({dir: writeSet('world', w), lib: join(TMP, 'lib2'), checkOpts: OPTS});
  const wl = compile({dir: writeSet('world2', base), lib: join(TMP, 'lib2'), checkOpts: OPTS});
  const v = JSON.parse(JSON.stringify(base)); v['kel/people.json'].omar.wear.usual = 'a blue fisherman\'s smock';
  const vv = compile({dir: writeSet('wear', v), lib, checkOpts: OPTS});
  // A schedule row's wear dresses that row's kit only: exactly its pictures (flat and up, in both of Marin's castings) are new.
  const catOf = d => { const o = {}; for (const f of readdirSync(join(d, 'catalog'))) if (f !== 'index.json') Object.assign(o, JSON.parse(readFileSync(join(d, 'catalog', f), 'utf8'))); return o; };
  const sw = JSON.parse(JSON.stringify(base)); sw['mia/people.json'].marin.sched[1][3] = {wear: 'off'};
  compile({dir: writeSet('schedwear0', base), lib: join(TMP, 'libsw0'), checkOpts: OPTS}); compile({dir: writeSet('schedwear', sw), lib: join(TMP, 'libsw'), checkOpts: OPTS});
  const c0 = catOf(join(TMP, 'libsw0')), c1 = catOf(join(TMP, 'libsw'));
  const gone = Object.keys(c0).filter(k => !c1[k]), added = Object.keys(c1).filter(k => !c0[k]);
  ok(gone.length === 4 && added.length === 4 && added.every(k => c1[k].t === 'kit') && added.some(k => c1[k].dress === 'a white linen shirt'),
    'a schedule row\'s wear dresses only that row\'s kit', JSON.stringify({gone, added}));
  ok(again.newTags === 0 && ww.newTags > 0 && wl.newTags > 0 && vv.newTags > 0, `new tags count changed tags (rebuild ${again.newTags}, world line ${wl.newTags}, omar's wear ${vv.newTags})`);
}
const cat = {};
for (const f of readdirSync(join(lib, 'catalog'))) if (f !== 'index.json') Object.assign(cat, JSON.parse(readFileSync(join(lib, 'catalog', f), 'utf8')));
ok(Object.keys(cat).every(k => /^[a-z0-9-]{3,24}$/.test(k)), 'every key matches ^[a-z0-9-]{3,24}$');
const ys = Object.entries(cat).filter(([k]) => /-y-/.test(k));
ok(ys.length > 0 && ys.every(([, s]) => !s.of || /-y-/.test(s.of)) && ys.every(([, s]) => s.lazy), `no y panel is made of an x picture (${ys.length} y panels, all lazy)`);
ok(Array.isArray(cat['mia-marin-w-flat']?.imgs) && cat['mia-marin-w-flat'].imgs.length === 2 && !('imgs' in (cat['mia-marin-m-flat'] || {x: 1})) && !('imgs' in cat['tr-vela-w-flat']),
  'the refs woman anchor carries imgs; the man anchor and others do not');
// S10: no player is ever shown a picture whose chain (of and from, back to the root) holds another casting of anyone.
// A plain key is seen by every player, so its chain may hold no two-casting reference at all.
const chainBad = P => {
  const bad = [];
  const walk = (x, path) => {
    if (Array.isArray(x)) return x.forEach((y, i) => walk(y, `${path}[${i}]`));
    if (!x || typeof x !== 'object') return;
    for (const f of ['pic', 'alt']) if (x[f] != null && (Array.isArray(x.who) || x.shot)) {
      const m = typeof x[f] === 'string' ? {'': x[f]} : x[f];
      for (const [ck, key] of Object.entries(m)) {
        const combo = Object.fromEntries(ck ? ck.split(',').map(e => e.split(':')) : []);
        for (let k = key, n = 0; k && P.cat[k] && n < 50; k = P.cat[k].of || P.cat[k].from, n++)
          for (const r of P.cat[k].refs || []) if (r.length === 3 && combo[r[0]] !== r[1]) bad.push(`${path}.${f}[${ck || '-'}] -> ${k} shows ${r[0]}:${r[1]}`);
      }
    }
    for (const [k, y] of Object.entries(x)) if (k !== 'pic' && k !== 'alt' && k !== 'of') walk(y, path ? `${path}.${k}` : k);
  };
  walk(P.stamped, '');
  return bad;
};
{
  const f = JSON.parse(JSON.stringify(base));
  // A panel with only one-casting people after a two-casting establishing shot at the same place (cay_sprint's shape).
  find(f, 'noa_meet').scene.push({bg: 'quay', who: [['omar', 'flat']], shot: 'Omar coils a line on the quay where Noa stood, morning.', cap: 'Omar coils a line.'});
  const P = plan(loadPacks(writeSet('chain', f)));
  const b1 = chainBad(P), b0 = chainBad(plan(loadPacks(goodDir)));
  ok(!b0.length && !b1.length, 'no player sees a picture whose chain holds another casting (good/, and a one-casting panel after a two-casting shot)', [...b0, ...b1].slice(0, 3).join(' | '));
  const pic = find(P.stamped, 'noa_meet').scene[1].pic;
  ok(pic && typeof pic === 'object' && /-x-/.test(pic['noa:w']) && /-y-/.test(pic['noa:m']), 'that panel has a pic per casting of the scene (x designed, y other)', JSON.stringify(pic));
  const bc = chainBad(plan(loadPacks(join(HERE, '..', 'packs-count'))));
  ok(!bc.length, 'tests/packs-count: no player sees a picture whose chain holds another casting', bc.slice(0, 3).join(' | '));
}
// S15: words never change a key; the shot does.
{
  const picOf = (files, id) => { const d = writeSet('pic' + Math.random().toString(36).slice(2), files); const P = plan(loadPacks(d)); return JSON.stringify(find(P.stamped, id).scene[0].pic); };
  const was = picOf(base, 'noa_meet');
  const a = JSON.parse(JSON.stringify(base)); find(a, 'noa_meet').scene[0].cap = 'A different caption.'; find(a, 'noa_meet').scene[0].say = [['noa', 'New words.']];
  const b = JSON.parse(JSON.stringify(base)); find(b, 'noa_meet').scene[0].shot = 'Noa folds a tide table on the quay at dusk.';
  ok(picOf(a, 'noa_meet') === was && was.includes('kel-x-'), 'changing cap or say leaves pic unchanged');
  ok(picOf(b, 'noa_meet') !== was, 'changing shot changes pic');
  ok(/"noa:m":"kel-y-/.test(was) && /"noa:w":"kel-x-/.test(was), 'a two-casting panel has a pic per casting (designed x, other y)');
}
// A near-empty packs folder compiles to nothing.
{
  const root = join(TMP, 'empty'), dir = join(root, 'packs'), elib = join(root, 'lib');
  mkdirSync(dir, {recursive: true});
  writeFileSync(join(dir, 'tour.json'), '{"v":1}');
  let r = null;
  try { r = compile({dir, lib: elib, checkOpts: OPTS}); } catch (e) { r = e; }
  ok(!(r instanceof Error) && r.stats.total === 0 && !existsSync(elib) && check(dir).errors.length === 0, 'an empty packs folder is a clean no-op');
}
rmSync(TMP, {recursive: true, force: true});
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
