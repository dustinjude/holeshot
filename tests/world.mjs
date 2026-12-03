// Living world & cast expansion test: verifies new characters (sienna, mateo, kiko, bree),
// contextual hangouts, multi-character group scenes, exploration encounters, and anti-repetition.
import {readFileSync, mkdtempSync, rmSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {compile} from '../tools/packs.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const TMP = mkdtempSync(join(tmpdir(), 'world-'));
const LIB = join(TMP, 'lib');
const PACKS = join(TMP, 'packs');
compile({dir: join(ROOT, 'src/tour/packs'), out: PACKS, lib: LIB, log: () => {}});

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok ', m); } else { fail++; console.error('  FAIL', m, d || ''); } };

// 1. Verify talkcast.json includes all 11 new characters (Wave 1 + Wave 2) for Gemini 4 Neon Live Talk
const tc = JSON.parse(readFileSync(join(LIB, 'talkcast.json'), 'utf8'));
ok(!!tc.tr?.sienna && !!tc.tr?.mateo, 'new touring leads sienna and mateo compiled into talkcast.json');
ok(!!tc.mia?.kiko && !!tc.hav?.bree, 'Wave 1 locals kiko (mia) and bree (hav) compiled into talkcast.json');
ok(!!tc.doh?.tariq && !!tc.pat?.ploi && !!tc.cay?.kendra && !!tc.dab?.shelby && !!tc.olb?.lorenzo && !!tc.gyr?.petra && !!tc.tob?.surya,
  'Wave 2 international locals (tariq, ploi, kendra, shelby, lorenzo, petra, surya) compiled into talkcast.json');
ok(tc.tr.sienna.rom === 1 && tc.tr.mateo.rom === 1 && tc.mia.kiko.rom === 0 && tc.hav.bree.rom === 0 && tc.doh.tariq.rom === 0 && tc.tob.surya.rom === 0,
  'romance flags preserved accurately in talkcast.json');

// 2. Boot the tour runtime in jsdom with real compiled packs
const read = p => readFileSync(join(ROOT, 'src', p), 'utf8').replace(/\n+$/, '');
let src = read('tour/tour.js') + '\n';
for (const k of [...src.matchAll(/^\/\/@([\w-]+)[ \t]*$/gm)].map(m => m[1])) {
  src = src.replace('//@' + k + '\n', () => read(`tour/${k}.js`) + '\n');
}
src = src.replace('/*@packv*/null', '{}');
const html = `<!doctype html><html><body><div id="tour" hidden></div><template id="tourT">${read('tour/tour.html')}</template></body></html>`;
const dom = new JSDOM(html, {url: 'http://localhost/t/', runScripts: 'outside-only', pretendToBeVisual: true});
const w = dom.window;
w.__tourTest = true;
w.HS = {city: () => {}, wallet() {}, info: () => ({}), skip() {}, racer: () => ({ok: true, me: {num: 12}}), preview: () => true, newSeason: () => true, resetAll: () => true, race: () => {}, play: () => {}, hub: () => {}};
w.fetch = async u => {
  const m = /packs\/([\w.-]+\.json)/.exec(String(u));
  if (!m) return {ok: false, status: 404, json: async () => ({})};
  return {ok: true, status: 200, json: async () => JSON.parse(readFileSync(join(PACKS, m[1]), 'utf8'))};
};
w.localStorage.setItem('tour.adult', '1');
w.eval(src);
for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 10));

const t = w.CITY.t;
const W = w.__world;
ok(!!W && typeof W.wHangoutsFor === 'function' && typeof W.wPickGroup === 'function', 'world.js engine loaded and hooked');
ok(W.HANGOUTS.length >= 18 && W.GROUPS.length >= 8 && Object.keys(W.TOWN_EXPLORE).length === 9,
  'Wave 2 Living World decks loaded (18 hangouts, 8 group archetypes, 9 town exploration decks)');

if (!t.S.made) { t.S.made = 1; t.save(); }
const R = w.document.getElementById('tour').shadowRoot, sheet = () => R.getElementById('sheet');
const chBtns = () => [...sheet().querySelectorAll('[data-ch]')];

ok(!!t.P.sienna && !!t.P.mateo && !!t.P.kiko, 'sienna, mateo, and kiko are live in Miami start state');

// 3. Test contextual hangouts appear and vary without immediate repetition
t.S.at = 'bay7';
t.S.sl = 1; // afternoon
const h1 = W.wHangoutsFor('mateo');
ok(h1.length >= 1, 'contextual hangouts offered for Mateo', JSON.stringify(h1.map(x => x.id)));

// Verify young/shielded characters never get romantic hangouts
t.pp('ronny').b = 50;
const hYoung = W.wHangoutsFor('ronny');
ok(hYoung.every(h => !h.heart), 'under-25 character (ronny) never offered romantic hangouts');

// Verify talkMenu includes hangouts before Leave
t.talkTo('mateo');
const btns = chBtns().map(b => b.textContent);
ok(btns.some(x => /Mateo/.test(x) && /1 slot/.test(x)), 'talkMenu renders contextual hangout buttons', btns.join(' | '));
const leaveBtn = chBtns().find(b => b.textContent === 'Leave');
if (leaveBtn) leaveBtn.click();

// 4. Test multi-character group scenes when 2+ characters share a spot
t.S.at = 'bay7';
const hereBay7 = t.present('bay7');
ok(hereBay7.length >= 2, 'multiple characters present at Bay 7 for group interaction', hereBay7.join(', '));
const grp = W.wPickGroup('bay7');
ok(!!grp && grp.a !== grp.b, 'wPickGroup picks a dynamic pair scene', grp ? `${grp.a}+${grp.b}:${grp.g.id}` : 'none');

const acts = t.placeActs('bay7');
ok(acts.some(a => a.sub === 'Group · 1 slot'), 'placeActs exposes Group scene action');
ok(acts.some(a => /Walk|Work|Explore/.test(a.label)), 'placeActs exposes Explore / Meet locals action');

// Run group scene and confirm it opens a two-character cutscene, writes memories to BOTH characters,
// and flows into a spoken follow-up panel with live chat handoff
const grpAct = acts.find(a => a.sub === 'Group · 1 slot');
grpAct.fn();
const sheetText = sheet().textContent;
ok(sheetText.includes('&'), 'group scene opens dual-character dialog', sheetText.slice(0, 80));
const gChoice = chBtns().find(b => !b.disabled);
if (gChoice) gChoice.click();
ok(t.pp(grp.a).mem.length > 0 && t.pp(grp.b).mem.length > 0, 'group scene writes memories to BOTH characters for Live Talk');
const followBtns = chBtns().map(b => b.textContent);
ok(followBtns.some(x => /Keep talking with/.test(x)) && followBtns.includes('Go on'),
  'multi-turn group scene shows spoken follow-up with live chat handoff', followBtns.join(' | '));
const goOnBtn = chBtns().find(b => b.textContent === 'Go on');
if (goOnBtn) goOnBtn.click();

// 5. Test Here screen interactive character cards (Talk + 1-tap Live Chat)
t.S.at = 'bay7';
t.S.sl = 1;
t.render();
const hereCards = [...R.querySelectorAll('#here-people .hp-card')];
ok(hereCards.length >= 2, 'Here screen renders interactive character cards when people are present', hereCards.length);
ok(!!R.querySelector('#here-people [data-who]') && hereCards.some(c => /Chat/.test(c.textContent)),
  'Here character cards expose Talk and 1-tap Live Chat actions');

// 6. Test react() anti-repetition & live reply seed continuation (without double-spending slots)
const reactLines = [];
for (let i = 0; i < 3; i++) {
  t.talkTo('mateo');
  const listenBtn = chBtns().find(b => b.textContent === 'Listen');
  ok(!!listenBtn, 'talkMenu includes Listen on turn ' + (i + 1));
  if (listenBtn) listenBtn.click();
  const spoken = (sheet().querySelector('.words')?.textContent || '').trim();
  reactLines.push(spoken);
  if (i === 0) {
    const replyBtn = chBtns().find(b => b.textContent === 'Reply in your own words');
    ok(!!replyBtn, 'react() offers "Reply in your own words" live continuation');
    const slBefore = t.S.dn * 4 + t.S.sl;
    if (replyBtn) replyBtn.click();
    const v = w.__k8.visit('mateo');
    ok(v.hist.length > 0 && v.hist[v.hist.length - 1].r === 'them', 'live reply seeds visit history with character line');
    const leaveLive = chBtns().find(b => b.textContent === 'Leave it there');
    if (leaveLive) leaveLive.click();
    const slAfter = t.S.dn * 4 + t.S.sl;
    ok(slAfter === slBefore + 1, 'react + live reply handoff spends exactly 1 slot', `${slBefore} -> ${slAfter}`);
  } else {
    const nextGo = chBtns().find(b => b.textContent === 'Go on');
    if (nextGo) nextGo.click();
  }
}
ok(reactLines[0] !== reactLines[1], 'react() anti-repetition avoids repeating back-to-back lines', JSON.stringify(reactLines));

const drain = () => {
  let g = 40;
  while (g-- && !sheet().hidden) {
    const nx = [...sheet().querySelectorAll('[data-nx]')].find(x => !x.hidden);
    if (nx) { nx.click(); continue; }
    const b = chBtns().find(x => /^(Go on|Leave it there|Leave|Wave and keep moving|Hang up|OK)$/.test(x.textContent) && !x.disabled) || chBtns().find(x => !x.disabled);
    if (b) b.click(); else break;
  }
};

// 7. Test room arrival call-out (0 slots, respects per-slot cap)
drain();
t.S.at = 'bay7';
t.S.sl = 1;
t.S.se1 = -1;
const slPreArr = t.S.dn * 4 + t.S.sl;
const fired = W.wTryArrival(true);
ok(fired === true && !sheet().hidden, 'room arrival call-out triggers when entering a populated spot');
const waveBtn = chBtns().find(b => /Wave and keep moving/.test(b.textContent));
ok(!!waveBtn, 'arrival call-out offers clean 0-slot exit');
if (waveBtn) waveBtn.click();
ok(t.S.dn * 4 + t.S.sl === slPreArr, 'arrival call-out Wave exit spends 0 slots');
ok(W.wTryArrival(false) === false, 'arrival call-out respects once-per-slot S.se1 cap');

// 8. Test quiet location: "Around town" jump cards + Remote Phone Check-In
drain();
const emptyPlace = W.places().find(id => t.present(id).length === 0);
if (emptyPlace) {
  t.S.at = emptyPlace;
  t.render();
  const nearRows = [...R.querySelectorAll('#here-nearby .near-row')];
  ok(nearRows.length >= 1, 'quiet place shows "People around town" quick-jump cards', `${emptyPlace}: ${nearRows.length}`);
  const emptyActs = t.placeActs(emptyPlace);
  const rcAct = emptyActs.find(a => a.sub === 'Phone · 1 slot');
  ok(!!rcAct, 'quiet place offers Remote Phone Check-In action');
  if (rcAct) {
    rcAct.fn();
    ok(!sheet().hidden && /Call ·/.test(sheet().textContent), 'remote phone check-in opens phone call scene', sheet().textContent.slice(0, 60));
    const c0 = chBtns().find(b => !b.disabled);
    if (c0) c0.click();
    const hangBtn = chBtns().find(b => b.textContent === 'Hang up');
    ok(!!hangBtn, 'remote check-in flows into multi-turn phone follow-up');
    if (hangBtn) hangBtn.click();
  }
} else {
  // Force-verify wPickRemote directly if every spot happens to be populated at this hour
  const rk = W.wPickRemote();
  ok(!!rk, 'wPickRemote selects a met character across town');
}

// 9. Test After-Hours 1v1 Grudge Races (evening/night, 3D HOOK.ride launch, win rewards, grudge record, live talk handoff)
drain();
t.S.at = 'bay7';
t.S.sl = 2; // evening
t.S.en = 80;
t.S.cash = 500;
t.S.wseen.grDay = -1;
const gOpp = W.wGrudgeOpp('bay7');
ok(!!gOpp, 'wGrudgeOpp finds a valid after-hours challenger in evening/night', gOpp);
const evActs = t.placeActs('bay7');
const grAct = evActs.find(a => /After-hours grudge race/.test(a.label));
ok(!!grAct && grAct.sub === '1v1 3D Race · 1 slot', 'placeActs exposes hot After-Hours Grudge Race in evening/night');
if (grAct) {
  let rideSpec = null;
  const origRide = t.HOOK.ride;
  t.HOOK.ride = (spec, cb) => { rideSpec = spec; cb({kind: spec.mode, win: true}); };
  grAct.fn();
  ok(!sheet().hidden && /After-Hours Grudge/.test(sheet().textContent), 'grudge race opens pre-race trash-talk sheet');
  const potBtn = chBtns().find(b => /Side Pot/.test(b.textContent));
  ok(!!potBtn, 'grudge race offers cash Side Pot buoy duel in Miami', chBtns().map(b => b.textContent).join(' | '));
  const cashBefore = t.S.cash;
  if (potBtn) potBtn.click();
  ok(!!rideSpec && rideSpec.mode === 'duel' && rideSpec.vs === gOpp, 'grudge race launches real 3D duel via HOOK.ride', JSON.stringify(rideSpec));
  ok(t.S.cash === cashBefore + 150, 'winning $150 Side Pot nets +$150 profit', `${cashBefore} -> ${t.S.cash}`);
  ok(t.S.grudge && t.S.grudge.w === 1 && t.S.grudge.streak === 1, 'S.grudge tracks win record and streak', JSON.stringify(t.S.grudge));
  ok(!sheet().hidden && /Grudge Win/.test(sheet().textContent), 'grudge win opens post-race debrief with trash-talk live handoff');
  t.HOOK.ride = origRide;
  drain();
}

// 10. Test Post-Moto Call-Outs & Paddock Mic + Gemini Live Talk race signals
const k5 = w.__k5;
ok(!!k5 && typeof k5.between === 'function' && typeof k5.postFlow === 'function', 'race.js exposes between and postFlow');
t.S.res[t.S.leg] = {m1: {p: 1, rv: {camille: 2}, rdnf: [], out: false}, mahead: ['camille'], mbehind: [], contact: ['camille'], pm: 1};
t.S.pp.rory = Object.assign(t.pp('rory'), {met: 1});
let micDone = 0;
k5.between(t.leg(), () => micDone++);
let sawMic = false;
let micGuard = 30;
while (micGuard-- && !sheet().hidden) {
  if (/Dockside Live Mic/.test(sheet().textContent)) {
    sawMic = true;
    const callBtn = chBtns().find(b => /Call out/i.test(b.textContent));
    ok(!!callBtn, 'Dockside Live Mic offers rival call-out choice');
    if (callBtn) { callBtn.click(); continue; }
  }
  const nx = [...sheet().querySelectorAll('[data-nx]')].find(x => !x.hidden);
  if (nx) { nx.click(); continue; }
  const b = chBtns().find(x => !x.disabled);
  if (b) b.click(); else break;
}
ok(sawMic && micDone === 1, 'Moto 1 between flow runs Dockside Live Mic and completes cleanly');
ok(t.S.mic && t.S.mic.kind === 'callout' && t.S.res[t.S.leg].calledout, 'live mic call-out records S.mic and res.calledout');
const talkPayload = w.__k8.sayBody('camille', 'See you in Moto 2.', false);
ok(!!talkPayload.race && talkPayload.race.gr && talkPayload.race.gr.w === 1 && talkPayload.race.mic === 'callout',
  'Gemini Live Talk payload carries grudge record and paddock mic call-out', JSON.stringify(talkPayload.race));

// 11. Test Relationship Systems: Slip Away Dates, Milestones, Clear the Air, 0-Slot Texting, Dossier, Town Limits & Triangle Drama
drain();
t.S.hearts = {dn: t.S.dn, n: 0};
t.S.sl = 2; // evening
t.S.at = 'bay7';
const liOrig = t.S.li;
// Set up Ari as an existing partner and Sienna as a rising flame
const pAri = t.pp('ari');
pAri.met = 1; pAri.b = 60; pAri.t = 55; pAri.sp = 50; pAri.st = 3; pAri.excl = 1; pAri.jl = 0; pAri.cx = t.S.dn - 3;
const pSienna = t.pp('sienna');
pSienna.met = 1; pSienna.b = 38; pSienna.t = 42; pSienna.sp = 56; pSienna.st = 1; pSienna.jl = 0;
t.S.wseen.rdDay = {};
t.S.wseen.txDay = {};
t.S.wseen.caDay = {};

ok(W.wRelDateOk('sienna') === true, 'wRelDateOk allows Slip Away date for romanceable adult');
ok(W.wRelDateOk('ronny') === false, 'wRelDateOk never allows Slip Away date for under-25 character (ronny)');
ok(/^Lights up for /.test(W.wToneHint('sienna')), 'wToneHint reveals loved tone once bond >= 15', W.wToneHint('sienna'));

// Test real Doha restraint leg hides Kiss & Night, and Toba kissOnly leg allows Kiss while hiding Night
const legsList = (t.T && t.T.legs) || [];
const dohLi = legsList.findIndex(g => g.c === 'doh');
const tobLi = legsList.findIndex(g => g.c === 'tob');
if (dohLi >= 0) {
  t.S.li = dohLi;
  W.runRelDate('sienna');
  const dohBtns = chBtns().map(b => b.textContent);
  ok(!dohBtns.some(x => /kiss|stay the night/i.test(x)), 'Doha restraint hides Kiss and Stay the night in Slip Away', dohBtns.join(' | '));
  const backBtn = chBtns().find(b => /Head back/i.test(b.textContent));
  if (backBtn) backBtn.click();
  drain();
}
if (tobLi >= 0) {
  t.S.wseen.rdDay = {};
  t.S.li = tobLi;
  pSienna.st = 2; pSienna.sp = 60; pSienna.t = 45;
  W.runRelDate('sienna');
  const tobBtns = chBtns().map(b => b.textContent);
  ok(tobBtns.some(x => /kiss/i.test(x)) && !tobBtns.some(x => /stay the night/i.test(x)), 'Toba kissOnly allows Kiss and hides Stay the night', tobBtns.join(' | '));
  const backBtn = chBtns().find(b => /Head back/i.test(b.textContent));
  if (backBtn) backBtn.click();
  drain();
}
t.S.li = liOrig;

// Run Miami Slip Away Kiss while Ari is an active partner -> creates love secret!
t.S.hearts = {dn: t.S.dn, n: 0};
t.S.wseen.rdDay = {};
pSienna.st = 1; pSienna.sp = 50;
const secBefore = (t.S.sec || []).length;
W.runRelDate('sienna');
const kissBtn = chBtns().find(b => /kiss/i.test(b.textContent));
ok(!!kissBtn, 'Miami Slip Away offers Kiss option');
if (kissBtn) kissBtn.click();
ok((t.S.sec || []).length > secBefore, 'kissing Sienna while together with Ari creates a real love secret');
ok(pSienna.st >= 2 && pSienna.dc >= 1, 'Slip Away advances relationship state and date counter');
drain();

// Test Define Relationship milestones (2 -> 3 Official & Exclusive, triggering jealousy on Ari)
t.S.hearts = {dn: t.S.dn, n: 0};
pSienna.b = 55; pSienna.t = 45; pSienna.sp = 46; pSienna.st = 2;
const defStep = W.wRelDefineStep('sienna');
ok(!!defStep && defStep.next === 3, 'wRelDefineStep offers Make it official at stage 2 with enough bond/trust/spark');
W.runRelDefine('sienna');
const offBtn = chBtns().find(b => /official & exclusive/i.test(b.textContent));
ok(!!offBtn, 'Make It Official offers Exclusive path');
if (offBtn) offBtn.click();
ok(pSienna.st === 3 && pSienna.excl === 1, 'Make It Official sets st=3 and excl=1');
ok(pAri.jl > 0, 'going official with Sienna triggers jealousy on existing partner Ari', `ari.jl=${pAri.jl}`);
drain();

// Test Clear the Air de-escalates jealousy and reconciles On a break (st=8 -> 3)
pAri.st = 8; pAri.jl = 55; pAri.b = 52; pAri.t = 46;
ok(W.wJlTell('ari') === 'Suspicious', 'wJlTell maps jealousy into readable tell', W.wJlTell('ari'));
ok(W.wRelClearOk('ari') === true, 'wRelClearOk enables Clear the air when jealous or on a break');
W.runClearAir('ari');
const ownBtn = chBtns().find(b => /Own what you got wrong/i.test(b.textContent));
if (ownBtn) ownBtn.click();
ok(pAri.jl < 55 && pAri.st === 3, 'Clear the air drops jealousy and reconciles On a break back to Together', `jl=${pAri.jl} st=${pAri.st}`);
drain();

// Test 0-slot Proactive Texting (resets cx, caps once/day, no flirt for Ronny)
t.S.wseen.txDay = {};
const slPreTx = t.S.dn * 4 + t.S.sl;
ok(W.wCanText('ari') === true, 'wCanText allows proactive texting for met character');
W.runSendText('ari');
const flirtTx = chBtns().find(b => /flirt/i.test(b.textContent));
ok(!!flirtTx, 'proactive text offers flirty option for romanceable adult');
if (flirtTx) flirtTx.click();
drain();
ok(t.S.dn * 4 + t.S.sl === slPreTx, 'proactive texting spends 0 slots');
ok(pAri.cx === t.S.dn && W.wCanText('ari') === false, 'proactive text refreshes contact clock cx and caps once/day');

t.pp('ronny').met = 1;
W.runSendText('ronny');
ok(!chBtns().some(b => /flirt/i.test(b.textContent)), 'proactive text never offers flirty option for under-25 character');
drain();

// Test People tab dossier + Phone Messages "Reach out · 0 slots" strip
const pplTab = R.querySelector('#tabs [data-tab="people"]');
if (pplTab) pplTab.click();
ok(!!R.querySelector('[data-person="sienna"] .pc-main') && /Together/.test(R.querySelector('[data-person="sienna"]').textContent),
  'People tab renders clickable dossier card and relationship state tag');
W.wPersonDossier('sienna');
ok(!sheet().hidden && /Remembers|Bond/.test(sheet().textContent), 'wPersonDossier opens rich relationship dossier card');
drain();

const phBtn = R.getElementById('phone');
if (phBtn) phBtn.click();
const msgApp = R.querySelector('[data-app="messages"]');
if (msgApp) msgApp.click();
ok(/Reach out/.test(R.getElementById('phonev').textContent), 'Phone Messages renders Reach out 0-slot texting strip');

rmSync(TMP, {recursive: true, force: true});
console.log(`\nworld test: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
