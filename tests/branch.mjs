// Branching engine tests (src/tour/branch.js): doors, engine scenes (enc), five gates, race forks, four endings,
// old-save inference, write-once guarantees, and getter purity. One line per check; exits 1 on any failure.
//   node tests/branch.mjs
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile, BRANCH_ENGINE} from '../tools/packs.mjs';
import {check} from '../tools/pack-check.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'branch-'));
let fails = 0, n = 0;
const ok = (pass, name, why = '') => { n++; if (!pass) fails++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${why && !pass ? ': ' + why : ''}`); };
const J = x => JSON.stringify(x);

const {packv} = compile({dir: join(ROOT, 'src/tour/packs'), out: join(TMP, 'packs'), lib: join(TMP, 'lib')});
const TOUR = JSON.parse(readFileSync(join(TMP, 'packs/tour.json'), 'utf8'));
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
src = src.replace('/*@packv*/null', () => JSON.stringify(packv));
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;

const settle = async (k = 6) => { for (let i = 0; i < k; i++) await new Promise(r => setTimeout(r, 0)); };

async function bootPage({saved = {}, patch = null, rng = () => 0.42, ride = null} = {}) {
  const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
  const w = dom.window, errors = [];
  w.addEventListener('error', e => errors.push(String(e.error || e.message)));
  for (const [k, v] of Object.entries(saved)) w.localStorage.setItem(k, v);
  w.HS = {
    city(on) { w.CITYON = on; },
    wallet(g, s) { w.__wallet = [g, s]; },
    info: () => ({}),
    open(c) {
      if (ride) return ride(c);
      const rep = c.mode === 'duel' ? {kind: 'duel', win: true} : {kind: c.mode || 'practice', ok: true, how: 'lost'};
      if (c.done) c.done(rep);
      if (c.exit) c.exit();
    },
    skip() {},
    newSeason() {},
  };
  w.__tourTest = 1;
  w.fetch = async u => {
    const rel = String(u).replace(/\?.*$/, '');
    const f = join(TMP, rel);
    if (!existsSync(f)) return {ok: false, status: 404, json: async () => ({})};
    const data = JSON.parse(readFileSync(f, 'utf8'));
    if (patch) patch(rel, data);
    return {ok: true, status: 200, json: async () => data};
  };
  w.Math.random = rng;
  try { w.eval(src); } catch (e) { errors.push(String(e)); }
  const R = w.document.getElementById('tour').shadowRoot;
  if (!saved['tour.adult']) { R.getElementById('adult').click(); await settle(10); }
  else { await settle(10); }
  const api = w.CITY.api, t = w.CITY.t;
  const open = () => !R.getElementById('sheet').hidden;
  const title = () => (R.querySelector('#sheet .ttl')?.textContent || '').trim();
  const body = () => (R.querySelector('#sheet .words')?.textContent || R.querySelector('#sheet .cband')?.textContent || '').trim();
  const btns = () => [...R.querySelectorAll('#sheet [data-ch]')];
  const labels = () => btns().map(b => b.textContent.trim());
  const nx = () => { const b = R.querySelector('#sheet [data-nx]'); return b && !b.hidden ? b : null; };
  const close = (re = null) => {
    let g = 40;
    while (g-- && open()) {
      const b = nx();
      if (b) { b.click(); continue; }
      const list = btns();
      const hit = re ? list.find(x => re.test(x.textContent) && !x.disabled) : list.find(x => !x.disabled);
      if (!hit) break;
      hit.click();
    }
  };
  const drain = (max = 30) => { let g = max; while (g-- && open()) close(); };
  return {w, R, t, api, errors, open, title, body, btns, labels, nx, close, drain};
}

// Synthetic Branch rules + districts + encs patch for Step 1 engine verification
function step1Patch(rel, data) {
  if (rel === 'packs/tour.json') {
    data.rules = data.rules || {};
    data.rules.branch = {
      on: true,
      gates: {
        g1: {from: 'L0', to: 'L0', routes: ['vos', 'boyd', 'indie'], def: 'indie', scale: 0.5, blood: {invite: 'stage', until: 'L2'}},
        g2: {from: 'R4', to: 'L7', routes: ['expose', 'leverage', 'water', 'swallow'], def: 'swallow', open: {leg: 'R4', wd: 6}, decide: {leg: 'L7', wd: 1, slot: 'n', at: 'bay7'}, witness: 'mateo', debtDays: 7, grudge: 80},
        g3: {from: 'L4', to: 'R7', routes: ['leak', 'ult', 'honest']},
        g4: {from: 'R5', to: 'R8', routes: ['fix', 'cross', 'miss', 'clean'], clean: ['olb_refused', 'tob_teo_no', 'mia_sunday_no'], crossPay: 5000},
        g5: {from: 'EPI', to: 'EPI', routes: ['crown', 'phantom', 'fall', 'burn']},
      },
      fork: {won: {nico: {grudge: 8}, camille: {grudge: 4, respect: 2}}, invite: {nico: 'penthouse', camille: 'sandbar'}, thrill: 6, spm: -5, mood: -5, bill: 800, wo: 20, woUlt: 70},
    };
  }
  if (rel === 'packs/mia.json') {
    const pm = {bay7: 'basin', basin: 'basin', casa: 'basin', window: 'velvet', marina: 'velvet', floodgate: 'stage', dock: 'sandbar', stilt: 'sandbar', stilts: 'sandbar', fireboat: 'sandbar', tower: 'penthouse', riveryard: 'river', showroom: 'ocean'};
    for (const [id, d] of Object.entries(pm)) if (data.city.places[id]) data.city.places[id].district = d;
    data.city.districts = {
      basin: {n: 'Bay 7 & the Basin', risk: 0, crowd: {m: 'Morning in the basin.', a: 'Afternoon in the basin.', e: 'Evening in the basin.', n: 'Night in the basin.'}, enc: [
        {id: 'enc_lane_vos', on: 'queue', title: 'VOS Lane', panels: [{card: true, cap: 'Chrome on the hull.'}], ch: []},
        {id: 'enc_lane_boyd', on: 'queue', title: 'River Lane', panels: [{card: true, cap: 'Boyd on the line.'}], ch: []},
        {id: 'enc_lane_indie', on: 'queue', title: 'Independent', panels: [{card: true, cap: 'Your own door.'}], ch: []},
        {id: 'enc_test_walk', on: 'walk', at: 'bay7', pri: 5, cd: 3, once: false, title: 'Walk Test', panels: [{cap: 'A walk encounter.'}], ch: []},
        {id: 'enc_test_walk2', on: 'walk', at: 'basin', pri: 1, cd: 3, once: true, title: 'Walk Two', panels: [{cap: 'Second walk.'}], ch: []},
      ]},
      velvet: {n: 'Calle Ocho & the Grove', risk: 0, crowd: {m: 'V m', a: 'V a', e: 'V e', n: 'V n'}, enc: []},
      stage: {n: 'The Lowlight', risk: 1, crowd: {m: 'S m', a: 'S a', e: 'S e', n: 'S n'}, gate: {open: [{faction: 'indie'}, {fol: 10000}], shut: [{bars: 3}], why: "Sunny's rope.", whyShut: 'Too hot.'}, enc: []},
      sandbar: {n: 'Haulover & Stiltsville', risk: 1, crowd: {m: 'H m', a: 'H a', e: 'H e', n: 'H n'}, gate: {at: ['dock', 'stilt', 'stilts'], night: [{faction: 'boyd'}, {debt: true}], whyNight: "Boyd's water."}, enc: []},
      penthouse: {n: 'Brickell', risk: 0, crowd: {m: 'P m', a: 'P a', e: 'P e', n: 'P n'}, gate: {open: [{faction: 'vos'}, {faction: ['indie', 'none'], fol: 25000}], why: 'List at the elevator.'}, enc: [
        {id: 'enc_test_yield', on: 'walk', at: 'tower', when: {flag: 'test_yield_flag'}, title: 'Yield Test', panels: [{cap: 'Door yielded.'}], ch: []},
      ]},
      river: {n: 'The Miami River', risk: 2, crowd: {m: 'R m', a: 'R a', e: 'R e', n: 'R n'}, gate: {night: [{faction: ['boyd', 'indie', 'none']}, {debt: true}], shut: [{flag: 'tr_boyd_cross', slot: 'n'}, {route: 'g4:cross', slot: 'n'}], whyNight: 'Yard works for Boyd.', whyShut: 'Not anymore.'}, enc: []},
      ocean: {n: 'The Speedboat Strip', risk: 0, crowd: {m: 'O m', a: 'O a', e: 'O e', n: 'O n'}, gate: {shut: [{route: 'g2:expose', culprit: 'nico', faction: ['vos', 'indie', 'none']}], whyShut: "Rafael's floor."}, enc: []},
    };
  }
  if (rel === 'packs/tr.json') {
    data.press = data.press || {};
    data.press.tide = Object.assign(data.press.tide || {}, {
      lane_vos: ['VOS signs privateer.'],
      lane_boyd: ['Bay 7 pays early.'],
      lane_indie: ['Halyard puts a sticker on.'],
      blood_won: ['Dawn race won.'],
      blood_lost: ['Dawn race lost.'],
      won_nico: ['Beat Nico clean.'],
      lost_nico: ['Nico takes the weekend.'],
      won_camille: ['Beat Camille.'],
      lost_camille: ['Camille holds the water.'],
      g2_expose_nico: ['Altamar pit line exposed.'],
      g2_expose_boyd: ['Bookmaker pit blind item.'],
      g3_leak: ['Paddock scandal leaks.'],
    });
    if (data.lines && data.lines.rory) {
      data.lines.rory.enc = [
        {id: 'enc_g2_slot_test', on: 'slot', gate: 'g2', leg: 'L7', wd: 1, slot: 'n', at: 'bay7', when: {route: 'g2:-', culprit: 'nico'}, title: 'The Cut Line',
          panels: [{insert: 'cutline', cap: 'Cut clean.'}, {cap: 'What do you do?'}],
          ch: [
            {t: 'Expose him', need: {evidence: {g2: true}}, why: "You can't prove it yet", fx: {route: {g2: 'expose'}}},
            {t: 'Swallow it', fx: {route: {g2: 'swallow'}}},
            {t: 'Ask Mateo', fx: {clue: 'g2'}, then: [{cap: 'Mateo saw it.'}]},
          ]},
        {id: 'enc_pre_test', on: 'pre', leg: 'R5', title: 'Pre Test', panels: [{card: true, cap: 'Pre enc played.'}], ch: []},
        {id: 'enc_post_test', on: 'post', leg: 'R5', when: {route: 'g4:fix'}, title: 'Post Test', panels: [{card: true, cap: 'Telemetry post.'}], ch: []},
      ];
    }
  }
  if (rel === 'packs/epi.json' && data.endings) {
    const mk = (t, c) => ({t, panels: [{card: true, cap: c}]});
    data.endings.ends = {
      crown: {n: 'Crown of Biscayne Bay', champ: mk('Champion', 'Crown champ.'), witness: mk('Witness', 'Crown witness.'), long: mk('The Long Way', 'Crown long.')},
      phantom: {n: 'Phantom of the Cut', owned: mk('Owned', 'Phantom owned.'), freight: mk('Freight', 'Phantom freight.'), book: mk('The Book', 'Phantom book.'), envelope: mk('One Envelope', 'Phantom env.')},
      fall: {n: 'The Fall', indicted: mk('Indicted', 'Fall indicted.'), baylost: mk('Bay 7 Lost', 'Fall baylost.'), sold: mk('Sold Off', 'Fall sold.')},
      burn: {n: 'Burn the Boats', gone: mk('Gone', 'Burn gone.')},
    };
  }
}

// 1. Purity of branch.js source text
{
  const bsrc = read('tour/branch.js');
  ok(!/Math\.random|\br\s*\(|\bpick\s*\(/.test(bsrc), 'branch.js contains no Math.random, r() or pick(');
}

// 2. Doors, invites, dYield, walk encounters & cooldowns, choice why, write-once & unflag guard
{
  const A = await bootPage({patch: step1Patch});
  const {t, api} = A, S = () => t.S;
  S().made = 1; S().dn = 1; S().sl = 0; S().at = 'casa';
  // Gate 1: vos commit + dawn win -> stage invite through L2, scaled trust deltas, write-once
  const roryT0 = t.pp('rory').t, vosT0 = t.pp('vos').t, boydT0 = t.pp('boyd').t;
  t.fxDo(null, {flag: 'mia_nico_dawn_won', route: {g1: 'vos'}});
  ok(S().faction === 'vos' && t.GR('g1') === 'vos' && S().gates.g1.blood === 'won', 'g1 vos sets faction, route and blood:won', J(S().gates.g1));
  ok(t.pp('vos').t === vosT0 + 2 && t.pp('boyd').t === boydT0 - 5 && t.pp('rory').t === roryT0 - 5, 'g1 scales factionSet trust deltas by 0.5', J([t.pp('vos').t - vosT0, t.pp('boyd').t - boydT0, t.pp('rory').t - roryT0]));
  ok(S().press.some(h => h.tag === 'lane_vos') && S().press.some(h => h.tag === 'blood_won'), 'g1 adds deterministic lane and blood headlines');
  ok(t.gateSet('g1', 'boyd') === false && t.GR('g1') === 'vos', 'gateSet is write-once: later route does nothing');
  ok(t.WHEN.flag('br_g1_vos'), 'gateSet writes mirror flag br_g1_vos');
  t.fxDo(null, {unflag: 'br_g1_vos'});
  ok(t.WHEN.flag('br_g1_vos'), 'FX.unflag refuses to remove br_g1_vos');
  ok(t.WHEN.route('g1:vos') && t.WHEN.route('g1:*') && !t.WHEN.route('g1:-') && !t.WHEN.route('g1:boyd'), 'WHEN.route matches specific, wildcard and undecided');

  // Doors: vos lane with stage invite (blood win) -> penthouse open, stage open via invite; drop invite -> stage shut
  ok(t.dGate('tower') === null && t.dGate('floodgate') === null, 'vos lane opens penthouse; blood invite opens stage');
  t.fxDo(null, {uninvite: 'stage'});
  ok(!!t.dGate('floodgate'), 'dropping stage invite closes stage door in vos lane');
  // Bars >= 3 shuts stage even with an invite!
  t.fxDo(null, {invite: 'stage'}); S().heat = 65;
  ok(!!t.dGate('floodgate'), '3 light bars shuts stage even with an invite');
  S().heat = 0; t.fxDo(null, {uninvite: 'stage'});
  // Night doors: sandbar (gate.at excludes fireboat!) and river shut at Night in vos lane
  S().sl = 3;
  ok(!!t.dGate('dock') && t.dGate('fireboat') === null && !!t.dGate('riveryard'), 'Night shuts sandbar (dock) and river in vos lane while fireboat stays open');
  ok(api.worldState().lockedDistricts.includes('sandbar') && api.worldState().lockedDistricts.includes('river'), 'worldState.lockedDistricts reflects shut districts at Night', J(api.worldState().lockedDistricts));
  // Walking to a shut door blocks S.at and shows door card
  S().at = 'casa';
  ok(api.go('floodgate') === false && S().at === 'casa' && A.open() && A.title() === 'The Lowlight', 'go() to shut door stays put and opens door card', A.title());
  A.drain();
  // dYield: due walk encounter at tower lets boyd lane through shut door and plays encounter (use a free slot: wd2 Afternoon)
  S().dn = 1; S().sl = 1; S().faction = 'boyd'; S().br.encDn = -1;
  ok(!!t.dGate('tower') && !t.dYield('tower'), 'penthouse door is shut in boyd lane with no yield');
  t.fxDo(null, {flag: 'test_yield_flag'});
  ok(t.dYield('tower') === true, 'dYield admits a due walk encounter through a shut door');
  ok(api.go('tower') === true && S().at === 'tower' && A.open() && A.title() === 'Yield Test', 'walking through yielded door lands and fires walk encounter', A.title());
  A.drain();
  // One walk encounter per day + cooldown (keep on free Afternoon slot)
  S().at = 'casa';
  ok(api.go('bay7') === true && !A.open(), 'at most one walk encounter plays per day');
  S().dn++; S().sl = 1; S().at = 'casa';
  ok(api.go('bay7') === true && A.open() && A.title() === 'Walk Test', 'next day walk encounter plays on arriving at bay7', A.title());
  A.drain();
  S().dn++; S().sl = 1; S().at = 'casa';
  ok(api.go('bay7') === true && !A.open(), 'per-id cooldown prevents replaying the same walk encounter for cd days');
  S().dn += 2; S().sl = 1; S().at = 'casa';
  ok(api.go('bay7') === true && A.open() && A.title() === 'Walk Test', 'after cd days the repeatable walk encounter plays again');
  A.drain();

  // Queue enc (lane card) via brTick
  S().br.lc = 0; t.brTick();
  ok(S().br.lc === 1 && S().pend.includes('enc:enc_lane_vos'), 'brTick queues lane card once');
  t.render();
  ok(A.open() && A.title() === 'VOS Lane', 'EV.enc plays queued lane card', A.title());
  A.drain();

  // Getter purity after warming pp
  for (const k in t.P) t.pp(k);
  S().sl = 0;
  const snap0 = J(S());
  const d0 = api.districts(), d1 = api.district('stage'), b0 = api.branch(), ws0 = api.worldState();
  ok(J(S()) === snap0 && d0.length === 7 && d1.door.shut === true && d1.crowd === 'S m' && b0.gates.g1.route === 'vos' && ws0.faction === 'boyd',
    'API getters are pure and return expected district/branch structures', J({dlen: d0.length, d1, b0}));
  ok(A.errors.length === 0, 'no page errors (doors, enc, purity)', A.errors.join(' | '));
}

// 3. Slot-mode gate decision scene: stops skip/sleep/pass, asides reopen once, why disables until evidence, reload replays
{
  const A = await bootPage({patch: step1Patch});
  const {t} = A, S = () => t.S;
  const l7 = TOUR.legs.findIndex(g => g.id === 'L7');
  const l7d0 = Math.round((Date.parse(TOUR.legs[l7].from + 'T00:00:00Z') - Date.parse(TOUR.epoch + 'T00:00:00Z')) / 864e5);
  S().made = 1; S().li = l7; S().leg = 'L7'; S().c = 'mia'; S().dn = l7d0; S().sl = 1; S().at = 'casa';
  S().bt['#L7|1|m'] = {d: l7d0, l: 'L7'}; S().bt['#L7|1|a'] = {d: l7d0, l: 'L7'};
  S().gates.g2 = {st: 'open', c: 'nico', fid: null, ev: 0, dn: l7d0 - 5, leg: 'R4'};
  const nf = t.nextFixed();
  ok(!!nf && nf.sl === 3 && nf.label === 'The Cut Line', 'nextFixed sees on:"slot" enc scene', J(nf));
  t.skipTo();
  ok(S().sl === 3 && S().at === 'bay7' && A.open() && A.title() === 'The Cut Line', 'skipTo stops at slot enc, moves to at, and opens it', A.title());
  while (A.nx()) A.nx().click();
  const labs0 = A.labels(), expBtn0 = A.btns().find(b => /Expose him/.test(b.textContent));
  ok(!!expBtn0 && expBtn0.disabled && /You can't prove it yet/.test(expBtn0.textContent), 'choice with why shows disabled with reason when need fails', labs0.join(' | '));
  // Take aside: Ask Mateo -> gives evidence -> reopens on last panel -> Expose enabled, Ask Mateo gone
  A.btns().find(b => /Ask Mateo/.test(b.textContent)).click();
  ok(A.open() && /Mateo saw it/.test(A.body()), 'aside plays its then panel', A.body());
  A.btns()[0].click();
  ok(A.open() && A.title() === 'The Cut Line' && S().gates.g2.ev === 1, 'aside reopens gate scene on last panel with evidence set', A.title());
  const labs1 = A.labels(), expBtn1 = A.btns().find(b => /Expose him/.test(b.textContent));
  ok(!!expBtn1 && !expBtn1.disabled && !labs1.some(x => /Ask Mateo/.test(x)), 'evidence enables Expose and spent aside does not repeat', labs1.join(' | '));
  ok(S().bt['enc:enc_g2_slot_test'] == null, 'gate scene stays unseen until a route choice is taken (reload replays)');
  expBtn1.click();
  ok(t.GR('g2') === 'expose' && S().bt['enc:enc_g2_slot_test'] != null && S().sl === 3, 'route choice records gate, marks seen, and does not spend slot', J({g2: S().gates.g2, sl: S().sl}));
  ok(!!t.dGate('showroom'), 'exposing Nico shuts the ocean door outside boyd lane');
  ok(A.errors.length === 0, 'no page errors (slot enc & Gate 2 asides)', A.errors.join(' | '));
}

// 4. Gate 3 deterministic no-dice + Gate 4 band judge + Forks
{
  const A = await bootPage({patch: step1Patch, rng: () => 0.99});
  const {t} = A, S = () => t.S;
  const l4 = TOUR.legs.findIndex(g => g.id === 'L4');
  S().made = 1; S().li = l4; S().leg = 'L4'; S().c = 'mia'; S().dn = 105; S().sl = 1; S().at = 'bay7';
  // Gate 3: love secret + witness -> evidence card -> Lie to their face -> leak (even with rng=0.99)
  t.pp('vale').met = 1; t.pp('vale').st = 3; t.pp('vale').t = 80; t.pp('vale').b = 70;
  t.pp('jali').met = 1;
  t.fxDo('jali', {secret: ['vale', 60, 'love']});
  const secI = S().sec.length - 1, fact = S().rumors.find(f => f.id === S().sec[secI].fid);
  fact.cf.push('vale');
  t.confront(secI, 'vale');
  ok(A.open() && /walked in on it/.test(A.body()), 'Gate 3 shows evidence card first', A.body());
  A.btns()[0].click();
  while (A.nx()) A.nx().click();
  ok(A.open() && A.labels().some(l => /Lie to their face/.test(l)), 'confrontation relabels Lie to Lie to their face against evidence', A.labels().join(' | '));
  A.close(/Lie to their face/); A.drain();
  ok(t.GR('g3') === 'leak' && S().gates.g3.holder === 'vale' && t.HOOK.heartOk('vale', {heart: true}) === false, 'failed lie against evidence records g3:leak and permanently blocks ♥ with holder', J(S().gates.g3));

  // Gate 4: R5 band judge: outside ahead -> cross; outside behind -> miss; ok -> fix
  const r5 = TOUR.legs.findIndex(g => g.id === 'R5');
  S().li = r5; S().leg = 'R5'; S().c = 'olb'; S().dn = 215; S().gates.g4 = undefined;
  S().band = {leg: 'R5', lo: 6, hi: 9, fee: 20000, dn: 215, verdict: null};
  const v1 = t.throwVerdict({p: 3, rv: {camille: 2}, lost: 0, inc: false}, S().band);
  t.bandJudge(v1);
  ok(v1 === 'outside' && t.GR('g4') === 'cross' && S().ult.some(u => u.k === 'boyd' && u.kind === 'demand'), 'outside better than band records g4:cross and adds Boyd demand', J(S().gates.g4));

  // Race forks: weekendBook once-only, won vs Nico gives invite + headline, DNF gives bill + worry
  S().br.fk = {}; S().br.rv = {}; S().br.inv = {};
  const gR5 = TOUR.legs[r5];
  t.weekendBook(gR5, {kind: 'weekend', stop: gR5.stop, me: {place: 2}, rvp: {nico: 4, camille: 1}});
  const pressN = S().press.length;
  t.weekendBook(gR5, {kind: 'weekend', stop: gR5.stop, me: {place: 2}, rvp: {nico: 4, camille: 1}});
  ok(S().br.rv.nico.last === 'won' && S().br.rv.nico.w === 1 && S().br.inv.penthouse >= r5 && S().press.length === pressN,
    'weekendBook books fork once: beat Nico gives penthouse invite and won_nico headline', J({rv: S().br.rv, inv: S().br.inv}));
  ok(A.errors.length === 0, 'no page errors (Gate 3, Gate 4, forks)', A.errors.join(' | '));
}

// 5. Gate 5 endingOf (all branches) & Old-save inference
{
  const A = await bootPage({patch: step1Patch});
  const {t} = A, S = () => t.S;
  const reset = () => { t.S = Object.assign(t.fresh(), {made: 1}); };
  reset(); S().br.epiPinch = 1;
  ok(J(t.endingOf()) === J({id: 'fall', sub: 'indicted'}), 'endingOf: landing warrant -> fall/indicted');
  reset(); S().f.tr_gone = {d: 1, r: 9}; S().skiSold = 1;
  ok(J(t.endingOf()) === J({id: 'burn', sub: 'gone'}), 'endingOf: gone beats ruin');
  reset(); S().side = 'brito'; S().f.mia_boyd_book = {d: 1, r: 8};
  ok(J(t.endingOf()) === J({id: 'crown', sub: 'witness'}), 'endingOf: witness beats phantom');
  reset(); S().side = 'boyd'; S().skiSold = 1;
  ok(J(t.endingOf()) === J({id: 'phantom', sub: 'owned'}), 'endingOf: phantom beats ruin');
  reset(); S().gates.g4 = {r: 'fix'};
  ok(J(t.endingOf()) === J({id: 'phantom', sub: 'envelope'}), 'endingOf: g4 fix -> phantom/envelope');
  reset(); S().bay7Lost = 1;
  ok(J(t.endingOf()) === J({id: 'fall', sub: 'baylost'}), 'endingOf: bay7Lost -> fall/baylost');
  reset(); S().skiSold = 1;
  ok(J(t.endingOf()) === J({id: 'fall', sub: 'sold'}), 'endingOf: skiSold -> fall/sold');
  reset(); S().li = TOUR.legs.findIndex(g => g.id === 'EPI'); S().tab = {champ: true};
  ok(J(t.endingOf()) === J({id: 'crown', sub: 'champ'}), 'endingOf: default side + champ -> crown/champ');
  reset(); S().li = TOUR.legs.findIndex(g => g.id === 'EPI');
  ok(J(t.endingOf()) === J({id: 'crown', sub: 'long'}), 'endingOf: default side no champ -> crown/long');

  // Old-save inference (pre-Phase A save at L4 with mia_vos_signed)
  const old = t.fresh();
  old.made = 1; old.li = TOUR.legs.findIndex(g => g.id === 'L4'); old.leg = 'L4'; old.c = 'mia'; old.dn = 105;
  old.faction = ''; old.f.mia_vos_signed = {d: 1, r: 0}; old.gates = {}; old.br = {};
  const B = await bootPage({patch: step1Patch, saved: {'tour.adult': '1', tour1: JSON.stringify(old)}});
  ok(B.t.S.faction === 'vos' && B.t.GR('g1') === 'vos' && B.t.S.gates.g1.inf === 1 && B.t.S.br.v === 1,
    'old save at L4 infers vos lane and g1 with inf:1 at boot', J({fac: B.t.S.faction, g1: B.t.S.gates.g1, br: B.t.S.br}));
  ok(B.t.S.rumors.length === 0, 'old-save inference logs no rumors', J(B.t.S.rumors));
  ok(A.errors.length === 0 && B.errors.length === 0, 'no page errors (endings & old saves)', [...A.errors, ...B.errors].join(' | '));
}

// ---------- 6. Real-pack Step 2 checks (districts, doors, BR_ENGINE === BRANCH_ENGINE, pack-check) ----------
{
  const R = await bootPage();
  const {t, api} = R;
  const S = () => t.S;
  ok(J(t.BR_ENGINE) === J(BRANCH_ENGINE), 'BR_ENGINE in branch.js deep-equals BRANCH_ENGINE in tools/packs.mjs');
  const pc = check(join(ROOT, 'src/tour/packs'));
  ok(pc.errors.length === 0, 'pack-check on real src/tour/packs gives 0 errors', pc.errors.slice(0, 3).map(e => `${e.code} ${e.file} ${e.path}: ${e.msg}`).join(' | '));
  const ds = api.districts();
  ok(J(ds.map(d => d.id)) === J(['basin', 'velvet', 'stage', 'sandbar', 'penthouse', 'river', 'ocean']),
    'real Miami pack declares the seven districts in order', J(ds.map(d => d.id)));
  const allP = ds.flatMap(d => d.places);
  ok(!allP.includes('rockpit') && !allP.includes('stpier') && allP.length === 13,
    'rockpit and stpier are excluded from districts() (13 places covered)', J(allP));

  S().li = 0; S().leg = 'L0'; S().c = 'mia'; S().wd = 2; S().sl = 0; S().fol = 2400; S().debt = {boyd: 0, fav: 0}; S().br.inv = {};
  const lockedIds = () => api.districts().filter(d => d.locked).map(d => d.id).sort();
  S().faction = 'vos'; S().sl = 0;
  ok(J(lockedIds()) === J(['stage']), 'real doors: vos at L0 wd2 m locks [stage]', J(lockedIds()));
  S().sl = 3;
  ok(J(lockedIds()) === J(['river', 'sandbar', 'stage']), 'real doors: vos at Night locks [river, sandbar, stage]', J(lockedIds()));
  ok(t.dGate('fireboat') === null && t.dGate('dock')?.d === 'sandbar', 'real doors: sandbar gates dock at Night, never fireboat');

  S().faction = 'boyd'; S().sl = 0;
  ok(J(lockedIds()) === J(['penthouse', 'stage']), 'real doors: boyd at L0 wd2 m locks [penthouse, stage]', J(lockedIds()));
  S().br.inv.penthouse = 2;
  ok(t.dGate('tower') === null, 'real doors: penthouse invite opens Brickell for boyd');
  S().sl = 3; S().f.tr_boyd_cross = {d: 1, r: 0};
  ok(t.dGate('riveryard')?.d === 'river', 'real doors: tr_boyd_cross shuts river at Night');
  delete S().f.tr_boyd_cross; S().br.inv = {};

  S().faction = 'indie'; S().sl = 0;
  ok(J(lockedIds()) === J(['penthouse']), 'real doors: indie at L0 wd2 m locks [penthouse]', J(lockedIds()));
  S().sl = 3;
  ok(J(lockedIds()) === J(['penthouse', 'sandbar']), 'real doors: indie at Night locks [penthouse, sandbar]', J(lockedIds()));

  // Purity on real packs after warming pp.
  for (const k of Object.keys(S().pp || {})) S().pp[k];
  const snap = J(S());
  api.branch(); api.district('penthouse'); api.districts(); api.worldState();
  ok(J(S()) === snap, 'real-pack branch/district/worldState getters are pure');
  ok(R.errors.length === 0, 'no page errors (real-pack Step 2 checks)', R.errors.join(' | '));
}

// ---------- 7. Step 3 acceptance: Run A (clean VOS + Vale) vs Run B (Boyd + Camille + Nico fight) ----------
{
  const e0 = Date.parse(TOUR.epoch + 'T00:00:00Z');
  const legDn = id => {
    const g = TOUR.legs.find(x => x.id === id);
    return Math.round((Date.parse(g.from + 'T00:00:00Z') - e0) / 86400000);
  };
  const playOpening = async ({dawnWin, offerRe}) => {
    const P = await bootPage({
      rng: () => (dawnWin ? 0.1 : 0.9),
      ride(c) {
        const rep = c.mode === 'duel' ? {kind: 'duel', win: dawnWin} : {kind: c.mode || 'practice', ok: true, how: 'lost'};
        if (c.done) c.done(rep);
        if (c.exit) c.exit();
      },
    });
    const {R, t} = P;
    R.getElementById('begin').click();
    // Lights off -> Four days earlier -> entry form
    P.close(); P.close();
    R.getElementById('mk-go').click();
    await settle(6);
    // Drive opening scenes: pick the duel choice in open_dawn and offerRe in open_offers
    let g = 40, laneCard = '';
    while (g-- && (P.open() || !t.S.made)) {
      if (!P.open()) break;
      while (P.nx()) P.nx().click();
      const ttl = P.title(), labs = P.labels();
      if (/Chrome on the hull|Boyd's freight|Bay 7's own name/.test(ttl)) laneCard = ttl;
      const pick = labs.findIndex(l => offerRe.test(l));
      const duel = labs.findIndex(l => /Bring cash|Take the bet|Race/.test(l));
      const idx = pick >= 0 ? pick : duel >= 0 ? duel : 0;
      const bs = P.btns();
      if (!bs[idx]) break;
      bs[idx].click();
      await settle(2);
    }
    // Drain any queued lane card right after opening finishes
    if (P.open()) {
      const ttl = P.title();
      if (/Chrome on the hull|Boyd's freight|Bay 7's own name/.test(ttl)) laneCard = ttl;
      P.drain();
    }
    // Advance one slot if lane card hasn't queued yet (first slot after opening)
    if (!laneCard) {
      t.brTick();
      t.render();
      if (P.open()) { laneCard = P.title(); P.drain(); }
    }
    return {P, laneCard};
  };

  const runA = await playOpening({dawnWin: false, offerRe: /^Vos:/});
  const runB = await playOpening({dawnWin: true, offerRe: /^Boyd:/});
  const A = runA.P, B = runB.P;
  const SA = () => A.t.S, SB = () => B.t.S;

  ok(SA().faction === 'vos' && SB().faction === 'boyd', 'Run A vs Run B commit different factions through open_offers', J({A: SA().faction, B: SB().faction}));
  ok(A.t.GR('g1') === 'vos' && B.t.GR('g1') === 'boyd' && SA().gates.g1.blood === 'lost' && SB().gates.g1.blood === 'won',
    'Gate 1 records lane and dawn blood result deterministically', J({g1A: SA().gates.g1, g1B: SB().gates.g1}));
  ok(runA.laneCard === 'Chrome on the hull' && runB.laneCard === "Boyd's freight" && runA.laneCard !== runB.laneCard,
    'Run A and Run B play different queued lane cards', J({A: runA.laneCard, B: runB.laneCard}));
  ok(A.t.whenOk(null, {route: 'g1:vos'}) && !A.t.whenOk(null, {route: 'g1:boyd'}) && B.t.whenOk(null, {route: 'g1:boyd'}) && !B.t.whenOk(null, {route: 'g1:vos'}),
    'route conditions separate g1:vos and g1:boyd across runs');

  // Locked districts at L0 wd2 m and Night (B won dawn duel -> stage invite through L2, so only penthouse is locked!)
  const locked = X => X.api.districts().filter(d => d.locked).map(d => d.id).sort();
  SA().sl = 0; SB().sl = 0;
  ok(J(locked(A)) === J(['stage']) && J(locked(B)) === J(['penthouse']),
    'L0 wd2 m lockedDistricts: A [stage], B [penthouse] (dawn win unlocked stage)', J({A: locked(A), B: locked(B)}));
  SA().sl = 3; SB().sl = 3;
  ok(J(locked(A)) === J(['river', 'sandbar', 'stage']) && J(locked(B)) === J(['penthouse']),
    'L0 Night lockedDistricts: A adds sandbar & river, B keeps bay open', J({A: locked(A), B: locked(B)}));

  // Tower walk test on L0: opens in A, blocked by door card in B (S.at unchanged)
  SA().sl = 1; SA().at = 'bay7'; A.t.go('tower');
  ok(SA().at === 'tower', 'Run A (vos) walks straight into Brickell tower on L0', SA().at);
  A.drain();
  SB().sl = 1; SB().at = 'bay7'; B.t.go('tower');
  ok(SB().at === 'bay7' && B.open() && /elevator|list/i.test(B.body()), 'Run B (boyd) gets Brickell door card and S.at stays bay7', J({at: SB().at, body: B.body()}));
  B.drain();

  // Clientele at Bay 7 & Basin by lane on a Monday of L0
  const l0Start = legDn('L0');
  let monDn = l0Start;
  while (new Date(e0 + monDn * 86400000).getUTCDay() !== 1) monDn++;
  SA().dn = monDn; SB().dn = monDn;
  SA().sl = 1; SB().sl = 1; // afternoon
  ok(!A.t.HOOK.present('bay7').includes('kiko') && B.t.HOOK.present('bay7').includes('kiko'),
    'Bay 7 afternoon: Kiko stays away in VOS (A) and shows in Boyd (B)', J({A: A.t.HOOK.present('bay7'), B: B.t.HOOK.present('bay7')}));
  SA().sl = 2; SB().sl = 2; // evening
  ok(!A.t.HOOK.present('bay7').includes('ronny') && B.t.HOOK.present('bay7').includes('ronny'),
    'Bay 7 evening (Mon): Ronny drops by in Boyd (B) only', J({A: A.t.HOOK.present('bay7'), B: B.t.HOOK.present('bay7')}));
  SA().sl = 0; SB().sl = 0; // morning (Mon)
  ok(A.t.HOOK.present('basin').includes('nadege') && !B.t.HOOK.present('basin').includes('nadege'),
    'Basin morning (Mon): Nadège appears in VOS (A) only', J({A: A.t.HOOK.present('basin'), B: B.t.HOOK.present('basin')}));

  // Lane & blood headlines differ
  const tagsA = SA().press.map(p => p.tag), tagsB = SB().press.map(p => p.tag);
  ok(tagsA.includes('lane_vos') && tagsA.includes('blood_lost') && tagsB.includes('lane_boyd') && tagsB.includes('blood_won'),
    'S.press carries deterministic lane and blood headlines per run', J({A: tagsA, B: tagsB}));

  // Lane beats on L0: A sees vos_wrap (wd3 a tower) and ronny_case (wd5 n riveryard); B sees boyd_l0run (wd5 n riveryard)
  SA().dn = l0Start + 2; SA().sl = 1; SA().at = 'tower'; // L0 wd3 a
  const actsA = A.t.placeActs('tower').map(x => x.id).filter(Boolean);
  SB().dn = l0Start + 2; SB().sl = 1; SB().at = 'tower';
  const actsB = B.t.placeActs('tower').map(x => x.id).filter(Boolean);
  ok(actsA.includes('vos_wrap') && !actsB.includes('vos_wrap'), 'L0 wd3 a tower offers vos_wrap in Run A only', J({A: actsA, B: actsB}));
  SA().dn = l0Start + 4; SA().sl = 3; // L0 wd5 n
  SB().dn = l0Start + 4; SB().sl = 3;
  const fxA5 = A.t.fixedNow(), fxB5 = B.t.fixedNow();
  ok(fxA5?.b?.id === 'ronny_case' && fxB5?.b?.id === 'boyd_l0run',
    'L0 wd5 n plays ronny_case in Run A and boyd_l0run in Run B', J({A: fxA5?.b?.id, B: fxB5?.b?.id}));

  // Romance & R1/R2 race forks: A pursues Vale, loses R1 to Nico and beats Nico in R2; B flirts Camille, beats Nico in R1 (gets penthouse invite through L2!)
  const valeSp0 = A.t.pp('vale').sp, camSp0 = B.t.pp('camille').sp;
  A.t.fxDo('vale', {sp: 8}); B.t.fxDo('camille', {sp: 8});
  ok(A.t.pp('vale').sp > valeSp0 && B.t.pp('camille').sp > camSp0, 'Vale spark rises in Run A and Camille spark rises in Run B');

  const r1Idx = TOUR.legs.findIndex(g => g.id === 'R1'), r2Idx = TOUR.legs.findIndex(g => g.id === 'R2'), l2Idx = TOUR.legs.findIndex(g => g.id === 'L2');
  const gR1 = TOUR.legs[r1Idx], gR2 = TOUR.legs[r2Idx];
  SA().li = r1Idx; SA().leg = 'R1'; SB().li = r1Idx; SB().leg = 'R1';
  A.t.weekendBook(gR1, {kind: 'weekend', stop: gR1.stop, me: {place: 5}, rvp: {nico: 2, camille: 1}});
  B.t.weekendBook(gR1, {kind: 'weekend', stop: gR1.stop, me: {place: 2}, rvp: {nico: 4, camille: 1}});
  ok(SA().br.rv.nico.last === 'lost' && SB().br.rv.nico.last === 'won',
    'R1 fork: Run A lost to Nico, Run B beat Nico', J({A: SA().br.rv.nico, B: SB().br.rv.nico}));
  ok(SB().br.inv.penthouse >= l2Idx, 'Run B holds penthouse invite through L2 from beating Nico at R1', J(SB().br.inv));
  // Run B walks into tower on L2 thanks to the penthouse invite!
  SB().li = l2Idx; SB().leg = 'L2'; SB().c = 'mia'; SB().sl = 1; SB().at = 'bay7';
  B.t.go('tower');
  ok(SB().at === 'tower', 'Run B walks into Brickell tower on L2 using R1 Nico-win invite', SB().at);
  B.drain();
  // R2: Run A beats Nico
  SA().li = r2Idx; SA().leg = 'R2';
  A.t.weekendBook(gR2, {kind: 'weekend', stop: gR2.stop, me: {place: 2}, rvp: {nico: 5, camille: 1}});
  ok(SA().br.rv.nico.last === 'won', 'R2 fork: Run A beats Nico', J(SA().br.rv.nico));
  const ftagsA = SA().press.map(p => p.tag), ftagsB = SB().press.map(p => p.tag);
  ok(ftagsA.includes('lost_nico') && ftagsA.includes('won_nico') && ftagsB.includes('won_nico') && !ftagsB.includes('lost_nico'),
    'R1/R2 fork headlines differ cleanly between Run A and Run B', J({A: ftagsA, B: ftagsB}));

  ok(A.errors.length === 0 && B.errors.length === 0, 'no page errors in Run A / Run B Act I acceptance', [...A.errors, ...B.errors].join(' | '));
}

// ---------- 8. Step 3 real-pack Gate 2 (all 5 culprit rules, discovery, Mateo aside, expose, ocean door) ----------
{
  const e0 = Date.parse(TOUR.epoch + 'T00:00:00Z');
  const legDn = id => {
    const g = TOUR.legs.find(x => x.id === id);
    return Math.round((Date.parse(g.from + 'T00:00:00Z') - e0) / 86400000);
  };
  const R = await bootPage();
  const {t, api} = R, S = () => t.S;
  const r4Idx = TOUR.legs.findIndex(g => g.id === 'R4'), l7Idx = TOUR.legs.findIndex(g => g.id === 'L7');
  const r4Start = legDn('R4'), l7Start = legDn('L7');
  const resetR4 = () => {
    t.S = Object.assign(t.fresh(), {made: 1, li: r4Idx, leg: 'R4', c: 'dab', dn: r4Start + 5, sl: 0, at: 'pits', faction: 'vos', gates: {}, br: {v: 1}});
  };

  // Rule 1: nico_exposed -> nico
  resetR4(); S().f.nico_exposed = {d: r4Start + 4, r: 4}; t.brTick();
  ok(S().gates.g2?.st === 'open' && S().gates.g2?.c === 'nico', 'Gate 2 rule 1: nico_exposed opens g2 with culprit nico', J(S().gates.g2));
  // Rule 2: pat_throw_r2_dx -> boyd
  resetR4(); S().f.pat_throw_r2_dx = {d: 50, r: 2}; t.brTick();
  ok(S().gates.g2?.st === 'open' && S().gates.g2?.c === 'boyd', 'Gate 2 rule 2: pat_throw_r2_dx opens g2 with culprit boyd', J(S().gates.g2));
  // Rule 3: aged Boyd debt (>= 7 days) -> boyd
  resetR4(); S().debt = {boyd: 5000, fav: 0, since: r4Start - 10}; t.brTick();
  ok(S().gates.g2?.st === 'open' && S().gates.g2?.c === 'boyd', 'Gate 2 rule 3: aged Boyd debt opens g2 with culprit boyd', J(S().gates.g2));
  // Rule 4: dawn blood won + Nico grudge >= 80 -> nico
  resetR4(); S().gates.g1 = {r: 'vos', blood: 'won', dn: 1, leg: 'L0'}; S().rv.nico = {g: 82, r: 0}; t.brTick();
  ok(S().gates.g2?.st === 'open' && S().gates.g2?.c === 'nico', 'Gate 2 rule 4: dawn win + Nico grudge >= 80 opens g2 with culprit nico', J(S().gates.g2));
  // Rule 5: none
  resetR4(); t.brTick();
  ok(t.GR('g2') === 'none', 'Gate 2 rule 5: no motive closes g2 with none', J(S().gates.g2));

  // Full Gate 2 flow on real packs: Rule 4 (culprit nico, no evidence yet) -> L7 wd1 n bay7 -> enc_g2_line_nico -> Mateo aside -> expose -> ocean door shut
  resetR4(); S().gates.g1 = {r: 'vos', blood: 'won', dn: 1, leg: 'L0'}; S().rv.nico = {g: 85, r: 0}; t.brTick();
  ok(api.worldState().activeGate === 'g2', 'activeGate is g2 while Gate 2 is open', api.worldState().activeGate);
  // Check exactly one discovery enc matches when Rory trust < 60 vs >= 60
  t.pp('rory').t = 40;
  const discLow = ['enc_g2_found_nico_a', 'enc_g2_found_nico_b', 'enc_g2_found_boyd_a', 'enc_g2_found_boyd_b']
    .filter(id => { const it = t.encFind(id); return it && t.whenOk('rory', it.e.when); });
  t.pp('rory').t = 65;
  const discHigh = ['enc_g2_found_nico_a', 'enc_g2_found_nico_b', 'enc_g2_found_boyd_a', 'enc_g2_found_boyd_b']
    .filter(id => { const it = t.encFind(id); return it && t.whenOk('rory', it.e.when); });
  ok(J(discLow) === J(['enc_g2_found_nico_a']) && J(discHigh) === J(['enc_g2_found_nico_b']),
    'exactly one R4 discovery enc matches per trust band for culprit nico', J({discLow, discHigh}));

  // Jump to L7 wd1 n in Miami (keeping ev: 0)
  S().li = l7Idx; S().leg = 'L7'; S().c = 'mia'; S().dn = l7Start; S().sl = 3; S().at = 'bay7'; S().cash = 2000;
  t.pp('mateo').met = 1; t.pp('mateo').t = 50;
  const fx = t.fixedNow();
  ok(fx?.kind === 'enc' && fx.e?.id === 'enc_g2_line_nico', 'L7 wd1 n fixedNow returns real enc_g2_line_nico', J(fx?.e?.id));
  t.slotStart();
  while (R.nx()) R.nx().click();
  const exp0 = R.btns().find(b => /Expose Altamar/.test(b.textContent));
  const lev0 = R.btns().find(b => /Keep the proof/.test(b.textContent));
  ok(!!exp0 && exp0.disabled && /You can't prove it yet/.test(exp0.textContent) && !!lev0 && lev0.disabled,
    'without evidence, expose and leverage show disabled with why', R.labels().join(' | '));
  // Take Mateo aside -> gives evidence -> reopens -> expose enabled
  R.btns().find(b => /Ask Mateo/.test(b.textContent)).click();
  R.btns()[0].click();
  const exp1 = R.btns().find(b => /Expose Altamar/.test(b.textContent));
  ok(S().gates.g2.ev === 1 && !!exp1 && !exp1.disabled, 'Mateo aside sets g2 evidence and enables Expose', J({ev: S().gates.g2.ev, dis: exp1?.disabled}));
  exp1.click(); R.drain();
  ok(t.GR('g2') === 'expose' && api.worldState().activeGate === null, 'Expose closes Gate 2 and clears activeGate', J({g2: S().gates.g2, ag: api.worldState().activeGate}));
  // Irreversibility & unflag protection
  t.fxDo(null, {route: {g2: 'leverage'}});
  t.fxDo(null, {unflag: 'br_g2_expose'});
  ok(t.GR('g2') === 'expose' && !!S().f.br_g2_expose, 'g2:expose is write-once and br_g2_expose survives unflag');
  // Ocean door shuts outside boyd lane, stays open in boyd lane
  ok(t.dGate('showroom')?.d === 'ocean', 'ocean door shuts in vos lane after exposing Nico');
  S().faction = 'boyd';
  ok(t.dGate('showroom') === null, 'ocean door stays open in boyd lane even after exposing Nico');
  ok(R.errors.length === 0, 'no page errors (real-pack Step 3 Gate 2 checks)', R.errors.join(' | '));
}

// ---------- 9. Step 4 real-pack Gate 3 (deterministic no-dice with rng=0 and rng=0.99, leak & ult) ----------
{
  const runG3 = async (rngVal, pickRe) => {
    const P = await bootPage({rng: () => rngVal});
    const {t} = P, S = () => t.S;
    const l4 = TOUR.legs.findIndex(g => g.id === 'L4');
    S().made = 1; S().li = l4; S().leg = 'L4'; S().c = 'mia'; S().dn = 105; S().sl = 1; S().at = 'bay7';
    t.pp('vale').met = 1; t.pp('vale').st = 3; t.pp('vale').t = 80; t.pp('vale').b = 70;
    t.pp('jali').met = 1;
    t.fxDo('jali', {secret: ['vale', 60, 'love']});
    const secI = S().sec.length - 1, fact = S().rumors.find(f => f.id === S().sec[secI].fid);
    fact.cf.push('vale');
    t.confront(secI, 'vale');
    const evBody = P.body();
    P.btns()[0].click();
    while (P.nx()) P.nx().click();
    const labs = P.labels();
    P.close(pickRe); P.drain();
    return {P, evBody, labs, g3: S().gates.g3, heart: t.HOOK.heartOk('vale', {heart: true}), tags: S().press.map(p => p.tag), g3w: S().br.g3w};
  };
  const r0 = await runG3(0.0, /Lie to their face/);
  const r99 = await runG3(0.99, /Lie to their face/);
  ok(r0.g3?.r === 'leak' && r99.g3?.r === 'leak' && r0.heart === false && r99.heart === false && r0.tags.includes('g3_leak'),
    'real-pack Gate 3 leak is identical for rng=0 and rng=0.99, posts g3_leak, and blocks ♥', J({r0: r0.g3, r99: r99.g3, tags: r0.tags}));

  // Walk out with evidence -> ult + race morning mood penalty (-10) and ultimatum card
  const ru = await runG3(0.5, /Walk out|Leave|Say nothing/i);
  ok(ru.g3?.r === 'ult' && !!ru.g3w && ru.g3w.k === 'vale', 'real-pack Gate 3 walk-out against evidence records ult and queues race morning weight', J({g3: ru.g3, g3w: ru.g3w}));
  const {t} = ru.P, S = () => t.S;
  const nr = ru.g3w.li;
  S().li = nr; S().leg = TOUR.legs[nr].id; S().mood = 60;
  const m0 = S().mood;
  t.SEAM.pre({g: TOUR.legs[nr], wd: 6, slot: 'm', done: () => {}});
  ok(ru.P.open() && /ultimatum sits unanswered/i.test(ru.P.body()) && S().mood === m0 - 10,
    'Gate 3 ult race morning shows ultimatum card and costs mood -10', J({body: ru.P.body(), before: m0, after: S().mood}));
  ru.P.drain();
  ok(r0.P.errors.length === 0 && r99.P.errors.length === 0 && ru.P.errors.length === 0, 'no page errors (real-pack Gate 3)');
}

// ---------- 10. Step 4 real-pack Gate 4 (ok/dx/outside/clean, disabled offers, telemetry) & Race Forks ----------
{
  const e0 = Date.parse(TOUR.epoch + 'T00:00:00Z');
  const legDn = id => {
    const g = TOUR.legs.find(x => x.id === id);
    return Math.round((Date.parse(g.from + 'T00:00:00Z') - e0) / 86400000);
  };
  const R = await bootPage();
  const {t} = R, S = () => t.S;
  const r5 = TOUR.legs.findIndex(g => g.id === 'R5'), r8 = TOUR.legs.findIndex(g => g.id === 'R8');
  const r5Dn = legDn('R5'), r8Dn = legDn('R8');

  // Case A: ok -> g4:fix, and enc_g4_telemetry matches in post (with Rory trust <= 69)
  t.S = Object.assign(t.fresh(), {made: 1, li: r5, leg: 'R5', c: 'olb', dn: r5Dn + 5, sl: 2, at: 'pits', faction: 'indie', gates: {}, br: {v: 1}});
  S().band = {leg: 'R5', lo: 6, hi: 9, fee: 20000, dn: r5Dn + 5, verdict: null};
  t.bandJudge(t.throwVerdict({p: 7, rv: {camille: 2}, lost: 0, inc: false}, S().band));
  t.pp('rory').t = 55;
  const tele = t.encFind('enc_g4_telemetry');
  ok(t.GR('g4') === 'fix' && !!tele && t.whenOk('rory', tele.e.when),
    'Gate 4 ok records g4:fix and enables enc_g4_telemetry in post', J(S().gates.g4));

  // Case B: dx -> g4:cross, Boyd demand (no new debt), river Night door shut, boyd_sunday choice disabled with why
  t.S = Object.assign(t.fresh(), {made: 1, li: r5, leg: 'R5', c: 'olb', dn: r5Dn + 5, sl: 2, at: 'pits', faction: 'boyd', gates: {}, br: {v: 1}});
  S().band = {leg: 'R5', lo: 6, hi: 9, fee: 20000, dn: r5Dn + 5, verdict: null};
  t.bandJudge('dx');
  ok(t.GR('g4') === 'cross' && S().debt.boyd === 0 && S().ult.some(u => u.k === 'boyd' && u.kind === 'demand'),
    'Gate 4 dx records g4:cross and creates Boyd demand without adding debt', J({g4: S().gates.g4, debt: S().debt, ult: S().ult}));
  // Check river Night door shut in Miami and boyd_sunday choice disabled with why
  S().li = r8; S().leg = 'R8'; S().c = 'mia'; S().dn = r8Dn + 2; S().sl = 3; S().at = 'bay7';
  ok(t.dGate('riveryard')?.d === 'river', 'g4:cross shuts Miami river door at Night');
  const bSun = t.BEAT.boyd_sunday;
  t.playBeat(bSun);
  while (R.nx()) R.nx().click();
  const c0 = R.btns().find(b => /Consider it done/.test(b.textContent));
  ok(!!c0 && c0.disabled && /The book doesn't deal with you anymore/.test(c0.textContent),
    'boyd_sunday band choice shows disabled with why after g4:cross', R.labels().join(' | '));
  R.drain();

  // Case C: outside ahead -> cross; outside behind -> miss
  t.S = Object.assign(t.fresh(), {made: 1, li: r5, leg: 'R5', c: 'olb', dn: r5Dn + 5, sl: 2, at: 'pits', gates: {}, br: {v: 1}});
  S().band = {leg: 'R5', lo: 6, hi: 9, fee: 20000, dn: r5Dn + 5, verdict: null};
  t.bandJudge(t.throwVerdict({p: 3, rv: {camille: 2}, lost: 0, inc: false}, S().band));
  ok(t.GR('g4') === 'cross', 'Gate 4 outside ahead of band records g4:cross', J(S().gates.g4));
  t.S = Object.assign(t.fresh(), {made: 1, li: r5, leg: 'R5', c: 'olb', dn: r5Dn + 5, sl: 2, at: 'pits', gates: {}, br: {v: 1}});
  S().band = {leg: 'R5', lo: 6, hi: 9, fee: 20000, dn: r5Dn + 5, verdict: null};
  t.bandJudge(t.throwVerdict({p: 11, rv: {camille: 2}, lost: 0, inc: false}, S().band));
  ok(t.GR('g4') === 'miss', 'Gate 4 outside behind band records g4:miss', J(S().gates.g4));

  // Case D: refusal flag set BEFORE R5 does not trigger clean; set AT R5 triggers clean (+4 Rory trust)
  t.S = Object.assign(t.fresh(), {made: 1, li: r5, leg: 'R5', c: 'olb', dn: r5Dn + 2, sl: 1, at: 'pits', gates: {}, br: {v: 1}});
  S().f.olb_refused = {d: r5Dn - 10, r: 2};
  t.brTick();
  ok(!t.GR('g4'), 'Gate 4 ignores refusal flag set before R5', J(S().gates.g4));
  const rt0 = t.pp('rory').t;
  S().f.olb_refused = {d: r5Dn + 1, r: 5};
  t.brTick();
  ok(t.GR('g4') === 'clean' && t.pp('rory').t === rt0 + 4, 'Gate 4 refusal flag on R5 records clean and gives Rory +4 trust', J({g4: S().gates.g4, t: t.pp('rory').t}));

  // Case E: Race Forks — DNF by band only gives bill + worry once; crash in finished weekend is NOT DNF; lost enables revenge enc
  t.S = Object.assign(t.fresh(), {made: 1, li: r5, leg: 'R5', c: 'olb', dn: r5Dn + 6, sl: 2, at: 'pits', cash: 5000, gates: {}, br: {v: 1}});
  t.pp('vale').met = 1; t.pp('vale').st = 3; t.pp('vale').wo = 20;
  const gR5 = TOUR.legs[r5];
  // Crash in finished weekend (place 4, not DNF)
  t.weekendBook(gR5, {kind: 'weekend', stop: gR5.stop, me: {place: 4, crash: true}, rvp: {nico: 2, camille: 1}});
  ok(S().br.rv.nico.last === 'lost' && S().br.rv.nico.d === 0 && S().cash === 5000,
    'crash in finished weekend is not a DNF (no $800 repair bill), and lost opens revenge', J({rv: S().br.rv, cash: S().cash}));
  const revN = t.encFind('enc_nico_revenge'), revC = t.encFind('enc_camille_revenge');
  ok(!!revN && t.whenOk('nico', revN.e.when) && !!revC && t.whenOk('camille', revC.e.when),
    'losing to Nico and Camille satisfies real revenge encounters enc_nico_revenge and enc_camille_revenge');
  // True DNF weekend on R6 -> bill $800 + worry +20 once
  const r6 = TOUR.legs.findIndex(g => g.id === 'R6'), gR6 = TOUR.legs[r6];
  S().li = r6; S().leg = 'R6'; S().cash = 5000; S().res.R6 = {mo: [{m: 1, crown: false, p: null, out: true, ff: false}]};
  const wo0 = t.pp('vale').wo;
  t.weekendBook(gR6, {kind: 'weekend', stop: gR6.stop, me: {place: 12}, rvp: {nico: 2, camille: 1}});
  t.weekendBook(gR6, {kind: 'weekend', stop: gR6.stop, me: {place: 12}, rvp: {nico: 2, camille: 1}});
  ok(S().br.rv.nico.last === 'dnf' && S().br.rv.nico.d === 1 && S().cash === 4200 && t.pp('vale').wo >= wo0 + 20,
    'DNF weekend applies $800 bill and +20 claim-holder worry once even if weekendBook repeats', J({rv: S().br.rv, cash: S().cash, wo: t.pp('vale').wo}));
  ok(R.errors.length === 0, 'no page errors (real-pack Step 4 Gate 4 & Forks)', R.errors.join(' | '));
}

// ---------- 11. Step 5 real-pack Gate 5: 12 endingOf lane×ending cases + 4 full epilogues ----------
{
  const R = await bootPage();
  const {t} = R, S = () => t.S;
  const epiLi = TOUR.legs.length - 1;
  const checkEnd = (name, setup, want) => {
    t.S = Object.assign(t.fresh(), {made: 1, li: epiLi, leg: 'EPI', c: 'mia', dn: 418, sl: 0});
    setup(S());
    const got = t.endingOf();
    ok(got.id === want.id && got.sub === want.sub, `endingOf (${name}) -> ${want.id}/${want.sub}`, J(got));
  };
  // 12 lane × ending cases across vos, boyd, indie
  checkEnd('vos + champ', s => { s.faction = 'vos'; s.tab = {champ: 1}; }, {id: 'crown', sub: 'champ'});
  checkEnd('indie + default side', s => { s.faction = 'indie'; }, {id: 'crown', sub: 'long'});
  checkEnd('boyd + tr_boyd_fell + witness beats phantom', s => { s.faction = 'boyd'; s.side = 'brito'; s.f.tr_boyd_fell = {d: 1}; s.f.mia_boyd_book = {d: 1}; }, {id: 'crown', sub: 'witness'});
  checkEnd('boyd + owned beats ruin', s => { s.faction = 'boyd'; s.side = 'boyd'; s.skiSold = 1; }, {id: 'phantom', sub: 'owned'});
  checkEnd('vos + teo freight', s => { s.faction = 'vos'; s.side = 'teo'; }, {id: 'phantom', sub: 'freight'});
  checkEnd('indie + boyd book', s => { s.faction = 'indie'; s.f.mia_boyd_book = {d: 1}; }, {id: 'phantom', sub: 'book'});
  checkEnd('vos + g4 fix envelope', s => { s.faction = 'vos'; s.gates = {g4: {r: 'fix'}}; }, {id: 'phantom', sub: 'envelope'});
  checkEnd('vos + landing warrant', s => { s.faction = 'vos'; s.br = {epiPinch: 1}; s.tab = {champ: 1}; }, {id: 'fall', sub: 'indicted'});
  checkEnd('indie + bay7Lost', s => { s.faction = 'indie'; s.bay7Lost = 1; }, {id: 'fall', sub: 'baylost'});
  checkEnd('boyd + skiSold', s => { s.faction = 'boyd'; s.f.tr_boyd_fell = {d: 1}; s.skiSold = 1; }, {id: 'fall', sub: 'sold'});
  checkEnd('indie + gone beats ruin', s => { s.faction = 'indie'; s.f.tr_gone = {d: 1}; s.skiSold = 1; s.bay7Lost = 1; }, {id: 'burn', sub: 'gone'});
  checkEnd('boyd + gone', s => { s.faction = 'boyd'; s.f.tr_gone = {d: 1}; }, {id: 'burn', sub: 'gone'});

  // Four full epilogues: fall (landing warrant from vos), burn (from indie), phantom (from boyd), crown (from vos)
  const runEpi = async (label, setup, {wantFamily, wantEndTitle, wantFrame, landingPinch = false}) => {
    const P = await bootPage();
    const {t: pt} = P, PS = () => pt.S;
    PS().made = 1; PS().li = epiLi; PS().leg = 'EPI'; PS().c = 'mia'; PS().dn = 418; PS().sl = 0; PS().sst = -1;
    PS().fin = {love: '', did: []};
    setup(PS(), pt);
    if (landingPinch) pt.EV.pinch();
    pt.slotStart(); pt.render();
    const seq = [], seen = [];
    let g = 600;
    while (g-- && P.open() && !PS().fin.done) {
      const card = P.R.querySelector('#sheet [data-epi]');
      const ttl = P.title(), x = P.body(), ch = P.labels().join('|');
      seq.push(card ? 'card' : ttl);
      seen.push({t: ttl, x, ch});
      const b = P.nx(); if (b) b.click(); else P.btns()[0].click();
    }
    const dedup = seq.filter((x, i) => x !== seq[i - 1]);
    const endIdx = dedup.indexOf(wantEndTitle), verdIdx = dedup.lastIndexOf(wantFrame);
    const v = P.w.__k7.verdict();
    const endCardBody = P.body(), endCardLabs = P.labels().join('|');
    ok(pt.GR('g5') === wantFamily && endIdx >= 0 && verdIdx > endIdx,
      `full epilogue (${label}): plays "${wantEndTitle}" before verdict "${wantFrame}" and records g5:${wantFamily}`,
      J({g5: PS().gates.g5, seq: dedup}));
    ok(v.frame === wantFrame && v.rows.length === 4 && v.ending?.id === wantFamily && PS().over === 'season' &&
      /Ending/.test(endCardBody) && endCardBody.includes(wantEndTitle) && endCardLabs === 'New season|Free play|Look back at the season',
      `full epilogue (${label}): verdict keeps 4 rows, end card adds Ending row with same 3 labels, over===season`,
      J({frame: v.frame, rows: v.rows.length, over: PS().over, labs: endCardLabs}));
    ok(P.errors.length === 0, `no page errors in full epilogue (${label})`, P.errors.join(' | '));
    return {P, saved: P.w.localStorage.getItem('tour1')};
  };

  await runEpi('fall/indicted via landing warrant', s => { s.faction = 'vos'; s.tab = {champ: 1, pos: 1}; }, {wantFamily: 'fall', wantEndTitle: 'The Fall', wantFrame: 'Pinched', landingPinch: true});
  await runEpi('burn/gone from indie', s => { s.faction = 'indie'; s.f.tr_gone = {d: 1}; }, {wantFamily: 'burn', wantEndTitle: 'Burn the Boats', wantFrame: 'Gone'});
  await runEpi('phantom/owned from boyd', s => { s.faction = 'boyd'; s.side = 'boyd'; s.tab = {champ: 1, pos: 1}; }, {wantFamily: 'phantom', wantEndTitle: 'Phantom of the Cut', wantFrame: 'Bought and Paid'});
  const epiCrown = await runEpi('crown/champ from vos', s => { s.faction = 'vos'; s.tab = {champ: 1, pos: 1}; }, {wantFamily: 'crown', wantEndTitle: 'Crown of Biscayne Bay', wantFrame: 'Plate One'});

  // ---------- 12. Step 5 real-pack old-save matrix (a)-(d) & rules.branch.on:false ----------
  // (a) pre-Phase A mid-season at L4 with mia_vos_signed
  const preA = t.fresh();
  preA.made = 1; preA.li = TOUR.legs.findIndex(g => g.id === 'L4'); preA.leg = 'L4'; preA.c = 'mia'; preA.dn = 105;
  preA.faction = ''; preA.f.mia_vos_signed = {d: 1, r: 0}; preA.gates = {}; preA.br = {};
  const SA_old = await bootPage({saved: {'tour.adult': '1', tour1: JSON.stringify(preA)}});
  ok(SA_old.t.S.faction === 'vos' && SA_old.t.GR('g1') === 'vos' && SA_old.t.S.gates.g1.inf === 1 && SA_old.t.S.rumors.length === 0,
    'old save (a): L4 mia_vos_signed infers vos + g1.inf with no rumors', J({fac: SA_old.t.S.faction, g1: SA_old.t.S.gates.g1}));

  // (b) post-Phase A at L0 with mia_boyd_freight -> boyd + lane card queued/shown on next slot
  const postA = t.fresh();
  postA.made = 1; postA.li = 0; postA.leg = 'L0'; postA.c = 'mia'; postA.dn = 2; postA.sl = 1;
  postA.faction = ''; postA.f.mia_boyd_freight = {d: 1, r: 0}; postA.gates = {}; postA.br = {};
  const SB_old = await bootPage({saved: {'tour.adult': '1', tour1: JSON.stringify(postA)}});
  SB_old.t.brTick(); SB_old.t.render();
  ok(SB_old.t.S.faction === 'boyd' && SB_old.t.GR('g1') === 'boyd' && (SB_old.t.S.pend.includes('enc:enc_lane_boyd') || SB_old.title() === "Boyd's freight"),
    'old save (b): L0 mia_boyd_freight infers boyd and queues/shows enc_lane_boyd', J({fac: SB_old.t.S.faction, pend: SB_old.t.S.pend, ttl: SB_old.title()}));

  // (c1) at R4 wd7 having seen rory_sabotage_nico -> g2 open culprit nico with ev:1
  const e0 = Date.parse(TOUR.epoch + 'T00:00:00Z');
  const legDn = id => Math.round((Date.parse(TOUR.legs.find(x => x.id === id).from + 'T00:00:00Z') - e0) / 86400000);
  const saveC1 = t.fresh();
  saveC1.made = 1; saveC1.li = TOUR.legs.findIndex(g => g.id === 'R4'); saveC1.leg = 'R4'; saveC1.c = 'dab'; saveC1.dn = legDn('R4') + 6;
  saveC1.f.nico_exposed = {d: legDn('R4') + 4, r: 4}; saveC1.bt.rory_sabotage_nico = {d: legDn('R4') + 5, l: 'R4'}; saveC1.gates = {}; saveC1.br = {};
  const SC1 = await bootPage({saved: {'tour.adult': '1', tour1: JSON.stringify(saveC1)}});
  ok(SC1.t.S.gates.g2?.st === 'open' && SC1.t.S.gates.g2?.c === 'nico' && SC1.t.S.gates.g2?.ev === 1,
    'old save (c1): R4 wd7 with rory_sabotage_nico infers g2 open culprit nico ev:1', J(SC1.t.S.gates.g2));

  // (c2) at R6 -> g2 none, g3 undecided
  const saveC2 = t.fresh();
  saveC2.made = 1; saveC2.li = TOUR.legs.findIndex(g => g.id === 'R6'); saveC2.leg = 'R6'; saveC2.c = 'gyr'; saveC2.dn = legDn('R6') + 1;
  saveC2.gates = {}; saveC2.br = {};
  const SC2 = await bootPage({saved: {'tour.adult': '1', tour1: JSON.stringify(saveC2)}});
  ok(SC2.t.GR('g2') === 'none' && !SC2.t.GR('g3'), 'old save (c2): R6 infers g2 none and leaves g3 undecided', J(SC2.t.S.gates));

  // (d) mid-epilogue with "verdict" in did (no "ending" in did yet) -> ending plays once, then end card
  const midEpi = JSON.parse(epiCrown.saved);
  midEpi.over = 0; midEpi.fin.done = undefined;
  midEpi.fin.did = midEpi.fin.did.filter(x => x !== 'ending' && x !== 'end');
  midEpi.gates = {}; midEpi.br = {};
  const SD_old = await bootPage({saved: {'tour.adult': '1', tour1: JSON.stringify(midEpi)}});
  ok(SD_old.open() && SD_old.title() === 'Crown of Biscayne Bay',
    'old save (d): mid-epilogue with verdict in did plays ending once first', SD_old.title());
  while (SD_old.open() && !SD_old.t.S.fin.done) {
    const b = SD_old.nx(); if (b) b.click(); else SD_old.btns()[0].click();
  }
  ok(SD_old.t.S.over === 'season' && SD_old.open() && /Credits/.test(SD_old.body()),
    'old save (d): after ending plays once, reaches end card cleanly', SD_old.title());

  // rules.branch.on:false -> opening plays cleanly with no lane card and no gate written
  const Off = await bootPage({patch: (rel, data) => { if (rel === 'packs/tour.json') data.rules.branch.on = false; }});
  Off.R.getElementById('begin').click();
  const offTitles = [];
  Off.close(); Off.close();
  Off.R.getElementById('mk-go').click(); await settle(6);
  let og = 40;
  while (og-- && Off.open()) {
    const ttl = Off.title();
    if (!offTitles.includes(ttl)) offTitles.push(ttl);
    Off.close();
  }
  ok(!offTitles.some(x => /Chrome on the hull|Boyd's freight|Bay 7's own name/.test(x)) && Object.keys(Off.t.S.gates || {}).length === 0,
    'rules.branch.on:false leaves opening untouched with no lane card or gate written', J({titles: offTitles, gates: Off.t.S.gates}));
  ok(R.errors.length === 0 && SA_old.errors.length === 0 && SB_old.errors.length === 0 && SC1.errors.length === 0 && SC2.errors.length === 0 && SD_old.errors.length === 0 && Off.errors.length === 0,
    'no page errors (Step 5 endings, old saves, branch.on:false)');
}

// ============================================================================
// 10. Phase C: cast traits, talkcast, gate resistance, route greetings, morning choices
// ============================================================================
{
  const miaP = JSON.parse(readFileSync(join(ROOT, 'src/tour/packs/mia/people.json'), 'utf8'));
  const trP = JSON.parse(readFileSync(join(ROOT, 'src/tour/packs/tr/people.json'), 'utf8'));
  const talkcast = JSON.parse(readFileSync(join(TMP, 'lib/talkcast.json'), 'utf8'));
  const all32 = [...Object.entries(miaP).map(([k, p]) => ['mia', k, p]), ...Object.entries(trP).map(([k, p]) => ['tr', k, p])];

  const missPack = all32.filter(([, , p]) =>
    typeof p.agenda !== 'string' || !p.agenda.trim() ||
    !p.gate || typeof p.gate.stat !== 'string' || typeof p.gate.min !== 'number' || typeof p.gate.refusal !== 'string' ||
    !Array.isArray(p.turnOn) || !p.turnOn.length ||
    !Array.isArray(p.dealbreaker) || !p.dealbreaker.length ||
    !Array.isArray(p.rivalOf) || !Array.isArray(p.allyOf)
  ).map(([c, k]) => `${c}/${k}`);
  ok(all32.length === 32 && missPack.length === 0,
    'Phase C: all 22 mia + 10 tr people declare agenda, gate, turnOn, dealbreaker, rivalOf, allyOf', J(missPack));

  const missTC = all32.filter(([c, k]) => {
    const tc = talkcast[c] && talkcast[c][k];
    return !tc || !tc.agenda || !tc.gate || !Array.isArray(tc.turnOn) || !Array.isArray(tc.dealbreaker);
  }).map(([c, k]) => `${c}/${k}`);
  ok(missTC.length === 0, 'Phase C: compiled talkcast.json carries agenda, gate, turnOn, dealbreaker for all 32 cast', J(missTC));

  // Hard content lines: Yanet & Ronny stay non-romantic with no secret_invite; zero "South Beach" in mia pack.
  const sunnyRaw = readFileSync(join(ROOT, 'src/tour/packs/mia/lines/sunny.json'), 'utf8');
  const miaPRaw = readFileSync(join(ROOT, 'src/tour/packs/mia/people.json'), 'utf8');
  ok(!miaP.yanet.rom && !(miaP.yanet.acts || []).includes('secret_invite') &&
    miaP.ronny.age === 22 && !miaP.ronny.rom && !(miaP.ronny.acts || []).includes('secret_invite'),
    'Phase C: Yanet (34) and Ronny (22) remain rom:0 without secret_invite',
    J({yanet: {rom: miaP.yanet.rom, acts: miaP.yanet.acts}, ronny: {age: miaP.ronny.age, rom: miaP.ronny.rom, acts: miaP.ronny.acts}}));
  ok(!/South Beach/i.test(sunnyRaw) && !/South Beach/i.test(miaPRaw),
    'Phase C: zero "South Beach" drift remains in mia/people.json or mia/lines/sunny.json');

  // All 16 morning scenes carry playable choices (ch >= 2)
  const mornKeys = [
    ['mia', 'vale', 2], ['mia', 'jali', 1], ['mia', 'dalia', 1], ['mia', 'marlo', 2], ['mia', 'ari', 1], ['mia', 'sunny', 1],
    ['tr', 'nico', 1], ['tr', 'camille', 1], ['tr', 'rory', 1], ['tr', 'sienna', 1], ['tr', 'quinn', 1], ['tr', 'mateo', 1], ['tr', 'nour', 1], ['tr', 'lux', 1],
  ];
  const badMorn = [];
  for (const [c, k, cnt] of mornKeys) {
    const ln = JSON.parse(readFileSync(join(ROOT, `src/tour/packs/${c}/lines/${k}.json`), 'utf8'));
    if ((ln.morning || []).length !== cnt) badMorn.push(`${c}/${k}:len=${(ln.morning || []).length}`);
    for (const m of ln.morning || []) if (!Array.isArray(m.ch) || m.ch.length < 2) badMorn.push(`${c}/${k}:${m.id}`);
  }
  ok(badMorn.length === 0, 'Phase C: all 16 morning-after scenes carry playable choices (ch)', J(badMorn));

  // Live runtime checks on real packs: gate resistance, faction/route/fork greetings, playable morning-after choices
  const C = await bootPage();
  C.R.getElementById('begin').click();
  C.close(); C.close();
  C.R.getElementById('mk-go').click(); await settle(6);
  C.drain();
  const CS = () => C.t.S;

  // 1. Gate pushback on Vale (clout < 5000) and Camille (wins < 1)
  CS().fol = 100;
  C.t.pp('vale').b = 40; C.t.pp('vale').mood = 'up';
  const valeWhy0 = C.t.HOOK.resist('vale', 'flirt', 1);
  const valeRef = C.t.HOOK.resist('vale', 'flirt', 2);
  ok(valeWhy0 === 'gate' && valeRef === miaP.vale.gate.refusal,
    'Phase C: Vale gate refuses flirt below 5,000 clout with pack refusal line', J({valeWhy0, valeRef}));

  // Next day with clout above 5,000 -> gate passes cleanly
  CS().dn += 1; CS().fol = 6500;
  C.t.pp('vale').mood = 'up';
  const valePass = C.t.HOOK.resist('vale', 'flirt', 1);
  ok(valePass === null, 'Phase C: Vale gate passes once clout reaches 6,500 on a fresh day', J(valePass));

  C.t.pp('camille').b = 40; C.t.pp('camille').mood = 'up';
  const camWhy0 = C.t.HOOK.resist('camille', 'flirt', 1);
  const camRef = C.t.HOOK.resist('camille', 'flirt', 2);
  ok(camWhy0 === 'gate' && camRef === trP.camille.gate.refusal,
    'Phase C: Camille gate refuses flirt with 0 wins with pack refusal line', J({camWhy0, camRef}));

  // 2. Faction / route / fork greetings match live conditions without unfilled tokens
  const matchPool = (k, st, mood) => {
    const pool0 = (C.t.LN[k]?.greet?.[st] || {})[mood] || [];
    return pool0
      .filter(x => typeof x === 'object' && x.when && C.t.whenOk(k, x.when))
      .map(x => C.t.HOOK.tok(x.x, k));
  };
  CS().faction = 'vos';
  const valeVos = matchPool('vale', '1', 'up');
  CS().faction = 'indie';
  const valeIndie = matchPool('vale', '1', 'up');
  CS().br.rv = {camille: {last: 'won', w: 1, l: 0}, nico: {last: 'won', w: 1, l: 0}};
  CS().gates.g4 = {r: 'clean', d: 10};
  const camWon = matchPool('camille', '1', 'up');
  CS().gates.g4 = {r: 'cross', d: 10};
  const boydCross = matchPool('boyd', '1', 'cold');
  ok(valeVos.some(x => /Chrome looks sharp/.test(x)) && valeIndie.some(x => /No sponsor, no leash/.test(x)) &&
    camWon.some(x => /beat me last round/i.test(x)) && camWon.some(x => /refused the book/i.test(x)) &&
    boydCross.some(x => /pocketed my book/i.test(x)) &&
    [...valeVos, ...valeIndie, ...camWon, ...boydCross].every(x => !/\{[^}]+\}/.test(x)),
    'Phase C: faction, gate-route, and race-fork greetings resolve cleanly with zero unfilled tokens',
    J({valeVos, valeIndie, camWon, boydCross}));

  // 3. Playable morning-after scenes open with choices and apply fx cleanly
  CS().at = 'bay7';
  C.t.pp('vale').sp = 30;
  C.t.EV.morn('vale');
  const mLabels = C.labels();
  ok(C.open() && mLabels.length === 3 && mLabels.some(x => /Pull Vale back/.test(x)),
    'Phase C: Vale morning-after scene opens with 3 playable choices', J(mLabels));
  const sp0 = C.t.pp('vale').sp;
  C.btns().find(b => /Pull Vale back/.test(b.textContent)).click();
  ok(C.t.pp('vale').sp > sp0, 'Phase C: choosing a morning-after option applies its spark fx', J({sp0, sp1: C.t.pp('vale').sp}));

  C.t.pp('camille').sp = 25;
  C.t.EV.morn('camille');
  const cmLabels = C.labels();
  ok(C.open() && cmLabels.length === 3 && cmLabels.some(x => /buoy four/.test(x)),
    'Phase C: Camille morning-after scene opens with 3 playable choices', J(cmLabels));
  const csp0 = C.t.pp('camille').sp;
  C.btns().find(b => /zero sleep/.test(b.textContent)).click();
  ok(C.t.pp('camille').sp > csp0, 'Phase C: Camille morning-after choice applies spark fx cleanly', J({csp0, csp1: C.t.pp('camille').sp}));

  ok(C.errors.length === 0, 'no page errors (Phase C checks)', C.errors.join(' | '));
}

rmSync(TMP, {recursive: true, force: true});
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
