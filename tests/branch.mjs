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

rmSync(TMP, {recursive: true, force: true});
console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
