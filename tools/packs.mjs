// The tour's pack compiler (tech.md §1.4 step 3, §2, §5.3).
// It reads src/tour/packs (or the folder given), checks it with pack-check, stamps every photographed panel with its
// picture keys, and writes the packs the game loads, epi.json, the picture catalog and the live-line cast.
// A picture key never hashes words: a story panel's key is made from its scene, its index, its place, its light, its
// people with their castings and the writer's shot (S15), so a typo fix never remakes or re-bills a picture.
//
//   node tools/packs.mjs [dir] [--out d] [--lib d] [--stats] [--skeleton]
//
// Without --out and --lib it writes nothing and prints the counts. --stats prints the per-pack picture table.
// --skeleton passes skeleton to pack-check (MIN, LANG and FLAGUNUSED relaxed), so the count fixtures' figure comes from
// here (tech.md 5.3): node tools/packs.mjs tests/packs-count --skeleton --stats
import {readFileSync, existsSync, readdirSync, statSync, mkdirSync, writeFileSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {check} from './pack-check.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_DIR = join(ROOT, 'src/tour/packs');
// The model price per picture (GDD 8.4); the estimate adds 15% for paid failures and prompt fixes.
export const PRICE = 0.068;
export const KEY_RE = /^[a-z0-9-]{3,24}$/;
export const PACK_RE = /^[a-z]{2,3}$/;
export const MOODS = ['up', 'flat', 'down', 'cold'];
export const BANDS = ['win', 'pod', 'pts', 'back', 'dnf'];
// The files a pack folder may hold besides lines/. tr has sets.json instead of city.json.
export const PACK_FILES = ['city', 'sets', 'people', 'street', 'runs', 'radio', 'plans', 'press', 'wakeline', 'inserts', 'endings', 'lang'];
// Panel kinds that are drawn by the interface and never photographed.
const DRAWN = new Set(['black', 'phone', 'ring', 'card']);
export const PHOTO_KINDS = new Set(['photo', 'pov']);
// Engine-owned route sets, route reads, queued encounter ids, and ending sub-ids (matched to src/tour/branch.js BR_ENGINE).
export const BRANCH_ENGINE = {
  sets: ['g3:leak', 'g3:ult', 'g3:honest', 'g4:fix', 'g4:cross', 'g4:miss', 'g4:clean', 'g5:crown', 'g5:phantom', 'g5:fall', 'g5:burn'],
  reads: ['g1:vos', 'g1:boyd', 'g1:indie', 'g2:expose', 'g3:leak', 'g3:ult', 'g3:honest', 'g4:fix', 'g4:cross', 'g4:miss', 'g4:clean', 'g5:crown', 'g5:phantom', 'g5:fall', 'g5:burn'],
  queues: ['enc_lane_vos', 'enc_lane_boyd', 'enc_lane_indie'],
  subs: {crown: ['champ', 'witness', 'long'], phantom: ['owned', 'freight', 'book', 'envelope'], fall: ['indicted', 'baylost', 'sold'], burn: ['gone']},
};

export const h10 = s => createHash('sha256').update(s).digest('hex').slice(0, 10);
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];

// Reads every pack under dir. Missing files are left undefined; a file that is not JSON is reported as SHAPE.
export function loadPacks(dir = DEFAULT_DIR) {
  const files = {}, errors = [];
  const rd = rel => {
    const p = join(dir, rel);
    if (!existsSync(p)) return undefined;
    try { const v = JSON.parse(readFileSync(p, 'utf8')); files[rel] = v; return v; }
    catch (e) { errors.push({code: 'SHAPE', file: rel, path: '', msg: 'not valid JSON: ' + e.message}); return undefined; }
  };
  const tour = rd('tour.json') || {};
  const packs = {};
  if (existsSync(dir)) for (const c of readdirSync(dir).sort()) {
    if (!statSync(join(dir, c)).isDirectory()) continue;
    if (!PACK_RE.test(c)) { errors.push({code: 'ID', file: c + '/', path: '', msg: `"${c}" is not a pack code (^[a-z]{2,3}$)`}); continue; }
    const pk = {lines: {}};
    for (const f of PACK_FILES) { const v = rd(`${c}/${f}.json`); if (v !== undefined) pk[f] = v; }
    const ld = join(dir, c, 'lines');
    if (existsSync(ld)) for (const f of readdirSync(ld).sort()) {
      if (!f.endsWith('.json')) continue;
      const v = rd(`${c}/lines/${f}`);
      if (v !== undefined) pk.lines[f.slice(0, -5)] = v;
    }
    packs[c] = pk;
  }
  return {tour, packs, files, errors, dir};
}

// The calendar, people and places, shared by the checker and the compiler.
export function model(L) {
  const T = L.tour || {};
  const P = L.packs || {};
  const SL = Array.isArray(T.slots) && T.slots.length ? T.slots : [['m', 'Morning', 8], ['a', 'Afternoon', 13], ['e', 'Evening', 18], ['n', 'Night', 22]];
  const slotIdx = Object.fromEntries(SL.map((s, i) => [s[0], i]));
  const anchorH = SL.map(s => s[2]);
  const legs = (Array.isArray(T.legs) ? T.legs : []).map((g, li) => ({...g, li}));
  const legById = Object.fromEntries(legs.map(g => [g.id, g]));
  const isUS = c => /^(usa|us|u\.s\.|united states)/i.test(P[c]?.city?.country || '');
  const groups = {
    home: legs.filter(g => g.c === 'mia' && g.kind !== 'epi'),
    road: legs.filter(g => g.kind === 'race' && g.c !== 'mia'),
  };
  groups.usroad = groups.road.filter(g => isUS(g.c));
  groups.abroad = groups.road.filter(g => !isUS(g.c));
  // Leg ids, or the groups home, road, abroad and usroad, to leg records. Unknown names come back in bad.
  const legsOf = v => {
    const out = new Set(), bad = [];
    for (const x of arr(v)) {
      if (typeof x !== 'string') { bad.push(x); continue; }
      if (groups[x]) groups[x].forEach(g => out.add(g));
      else if (legById[x]) out.add(legById[x]);
      else bad.push(x);
    }
    return {legs: [...out].sort((a, b) => a.li - b.li), bad};
  };
  // The week of a leg as seams: {wd, slot, v, story}. A leg's own depart moves the depart seam.
  const seams = g => {
    const w = (T.weeks || {})[g.week] || {};
    const out = [];
    for (const [k, v] of Object.entries(w)) {
      const m = /^(\d+)([a-z])$/.exec(k);
      if (!m || typeof v !== 'string') continue;
      out.push({wd: +m[1], slot: m[2], v, story: v.startsWith('!')});
    }
    if (g.depart && g.depart.wd != null) {
      for (let i = out.length - 1; i >= 0; i--) if (out[i].v === 'depart') out.splice(i, 1);
      out.push({wd: g.depart.wd, slot: g.depart.slot, v: 'depart', story: false});
    }
    return out;
  };
  const tOf = (wd, slot) => wd * 4 + (slotIdx[slot] ?? 0);
  // When the weekend's last moto and the first moto run, as a time inside the leg (wd*4 + slot).
  const motoTimes = g => {
    let first = null, last = null;
    for (const s of seams(g)) {
      const t = tOf(s.wd, s.slot);
      if (['moto1', 'moto3'].includes(s.v) && (first == null || t < first)) first = t;
      if (['moto2', 'moto', 'moto4'].includes(s.v) && (last == null || t > last)) last = t;
    }
    if (first == null) first = last;
    return {first, last};
  };
  const people = {}, dupPeople = [];
  for (const [c, pk] of Object.entries(P)) for (const [id, p] of Object.entries(pk.people || {})) {
    if (people[id]) dupPeople.push({id, c, was: people[id].c});
    else people[id] = {id, c, p: p || {}};
  }
  const twoCast = id => !!people[id]?.p?.cast?.both;
  const castsOf = id => { const p = people[id]?.p; if (!p) return [null]; return p.cast?.both ? ['m', 'w'] : [null]; };
  const designOf = id => people[id]?.p?.cast?.design || null;
  const isTraveller = id => people[id] && (people[id].c === 'tr' || people[id].p.trav === true);
  const youngOf = id => { const p = people[id]?.p; return !!p && (p.young === true || (typeof p.age === 'number' && p.age < 25)); };
  const places = c => (c === 'tr' ? {} : P[c]?.city?.places) || {};
  const sets = () => P.tr?.sets || {};
  const setIds = () => new Set([...Object.keys(sets()), ...arr(T.sets)]);
  const roles = () => new Set(arr(T.roles));
  const raceLegsOf = c => legs.filter(g => g.c === c && g.kind === 'race');
  const legsOfPack = c => c === 'tr' ? legs.filter(g => g.kind !== 'epi') : legs.filter(g => g.c === c && g.kind !== 'epi');
  const venueOf = c => Object.entries(places(c)).find(([, pl]) => pl && pl.venue === true)?.[0] || null;
  const rolePlace = (c, role) => {
    if (role === 'pits') return venueOf(c) || Object.entries(places(c)).find(([, pl]) => arr(pl?.roles).includes('pits'))?.[0] || null;
    return Object.entries(places(c)).find(([, pl]) => arr(pl?.roles).includes(role))?.[0] || null;
  };
  // Resolves a place reference on a leg to {kind:'place'|'set'|'black', c, id}, or null when it cannot be resolved.
  // c is the pack whose place it is; for a set it is tr.
  // An @role resolves in the town of the leg the scene plays on (tech.md 2.2 roles, S17): a Miami person's beat at R4
  // that names @pits is at Daytona's pits. A remote scene (a call or text from home) keeps its own pack.
  const resolveBg = (bg, ownC, leg, remote = false) => {
    if (bg == null) return null;
    if (bg === 'black') return {kind: 'black'};
    if (typeof bg !== 'string') return null;
    if (bg === '@shop') {
      const lc = leg ? leg.c : ownC;
      if (lc === 'mia') return places('mia').bay7 ? {kind: 'place', c: 'mia', id: 'bay7'} : null;
      if (!leg) return null;
      return {kind: 'set', c: 'tr', id: isUS(leg.c) ? 'hauler' : 'box'};
    }
    if (bg.startsWith('@')) {
      const role = bg.slice(1), lc = ownC === 'tr' ? leg?.c : leg && !remote ? leg.c : ownC;
      if (!lc) return null;
      const id = rolePlace(lc, role);
      return id ? {kind: 'place', c: lc, id} : null;
    }
    const m = /^([a-z]{2,3}):([a-z][a-z0-9]*)$/.exec(bg);
    if (m) return places(m[1])[m[2]] ? {kind: 'place', c: m[1], id: m[2]} : null;
    if (setIds().has(bg)) return {kind: 'set', c: 'tr', id: bg};
    if (places(ownC)[bg]) return {kind: 'place', c: ownC, id: bg};
    return null;
  };
  // Which lights a place or set has: a dim place has one light only.
  const lightsOf = r => {
    if (!r) return [];
    if (r.kind === 'set') { const s = sets()[r.id] || {}; return [s.p ? 'day' : null, s.pn ? 'night' : null].filter(Boolean); }
    const pl = places(r.c)[r.id] || {};
    return [pl.p ? 'day' : null, pl.pn ? 'night' : null].filter(Boolean);
  };
  const placeKey = (r, light) => {
    const ls = lightsOf(r);
    const l = ls.includes(light) ? light : ls[0] || light;
    return {key: r.kind === 'set' ? `tr-${r.id}-${l}` : `${r.c}-${r.id}-${l}`, light: l};
  };
  return {T, P, SL, slotIdx, anchorH, legs, legById, legsOf, groups, isUS, seams, tOf, motoTimes, people, dupPeople, twoCast,
    castsOf, designOf, isTraveller, youngOf, places, sets, setIds, roles, raceLegsOf, legsOfPack, venueOf, rolePlace,
    resolveBg, lightsOf, placeKey};
}

// Every scene-like thing in the packs, with where it is and who owns it. The checker and the compiler walk the same list.
// type: beat, chat, date, call, text, home, morning, leak, leakp, ult, dock, epi, street, run, wake, end, endp, endtext, act, seam, seamx
export function items(M) {
  const out = [];
  const push = (o, type, c, file, path, owner, extra = {}) => { if (o && typeof o === 'object') out.push({o, type, c, file, path, owner, ...extra}); };
  for (const [c, pk] of Object.entries(M.P)) {
    for (const [id, L] of Object.entries(pk.lines || {})) {
      if (!L || typeof L !== 'object') continue;
      const file = `${c}/lines/${id}.json`;
      arr(L.beats).forEach((o, i) => push(o, 'beat', c, file, `beats[${i}]`, id));
      arr(L.chats).forEach((o, i) => push(o, 'chat', c, file, `chats[${i}]`, id));
      arr(L.dates).forEach((o, i) => push(o, 'date', c, file, `dates[${i}]`, id));
      arr(L.calls).forEach((o, i) => push(o, 'call', c, file, `calls[${i}]`, id));
      arr(L.texts).forEach((o, i) => push(o, 'text', c, file, `texts[${i}]`, id));
      for (const k of ['ideal', 'strangers', 'suspicious']) arr(L.home?.[k]).forEach((o, i) => push(o, 'home', c, file, `home.${k}[${i}]`, id));
      arr(L.morning).forEach((o, i) => push(o, 'morning', c, file, `morning[${i}]`, id));
      if (L.leak && typeof L.leak === 'object') {
        arr(L.leak.confront).forEach((o, i) => push(o, 'leak', c, file, `leak.confront[${i}]`, id));
        for (const k of ['confess', 'blame', 'walk']) if (Array.isArray(L.leak[k])) push({scene: L.leak[k]}, 'leakp', c, file, `leak.${k}`, id, {sid: `${id}_leak_${k}`, raw: L.leak[k]});
        for (const k of ['ok', 'fail']) if (Array.isArray(L.leak.lie?.[k])) push({scene: L.leak.lie[k]}, 'leakp', c, file, `leak.lie.${k}`, id, {sid: `${id}_leak_lie_${k}`, raw: L.leak.lie[k]});
      }
      arr(L.ult).forEach((o, i) => push(o, 'ult', c, file, `ult[${i}]`, id));
      if (Array.isArray(L.dock)) push({scene: L.dock}, 'dock', c, file, 'dock', id, {sid: `${id}_dock`, raw: L.dock});
      arr(L.epi).forEach((o, i) => push(o, 'epi', c, file, `epi[${i}]`, id));
      if (L.follow && typeof L.follow === 'object') arr(L.follow.chats).forEach((o, i) => push(o, 'chat', c, file, `follow.chats[${i}]`, id, {follow: true}));
      // A tour person's race-seam text (race.js plays it over the seam's own picture, so it has no pictures of its own):
      // press questions and the luck scene are scenes with choices; grid and scrum captions are lines with a when.
      if (L.seam && typeof L.seam === 'object') {
        arr(L.seam.press).forEach((o, i) => push(o, 'seam', c, file, `seam.press[${i}]`, id, {seam: 'press'}));
        if (L.seam.luck && typeof L.seam.luck === 'object' && !Array.isArray(L.seam.luck)) push(L.seam.luck, 'seam', c, file, 'seam.luck', id, {seam: 'luck'});
        for (const k of ['grid', 'scrum']) arr(L.seam[k]).forEach((o, i) => push(o, 'seamx', c, file, `seam.${k}[${i}]`, id, {seam: k}));
      }
    }
    arr(pk.street).forEach((o, i) => push(o, 'street', c, `${c}/street.json`, `[${i}]`, null));
    arr(pk.runs).forEach((o, i) => push(o, 'run', c, `${c}/runs.json`, `[${i}]`, null));
    arr(pk.wakeline).forEach((o, i) => push(o, 'wake', c, `${c}/wakeline.json`, `[${i}]`, null));
    arr(pk.city?.acts).forEach((o, i) => push(o, 'act', c, `${c}/city.json`, `acts[${i}]`, null));
    const E = pk.endings;
    if (E && typeof E === 'object') {
      if (Array.isArray(E.dock)) push({scene: E.dock}, 'endp', c, `${c}/endings.json`, 'dock', null, {sid: `${c}_end_dock`, raw: E.dock});
      arr(E.noche).forEach((o, i) => push(o, 'end', c, `${c}/endings.json`, `noche[${i}]`, null));
      // wait: one beat-shaped scene after the waiting person's dock panels (walk, turn or alone on its choices); alone: the
      // beats for nobody waiting (first passing when wins, the last has none). Both are scenes with pictures like noche's.
      if (E.wait && typeof E.wait === 'object' && !Array.isArray(E.wait)) push(E.wait, 'end', c, `${c}/endings.json`, 'wait', null, {endw: true});
      arr(E.alone).forEach((o, i) => push(o, 'end', c, `${c}/endings.json`, `alone[${i}]`, null, {alone: true}));
      arr(E.next).forEach((o, i) => push(o, 'endtext', c, `${c}/endings.json`, `next[${i}]`, null));
    }
  }
  return out;
}

// A person's castings: both, or the one (the designed one, else by g).
export const castingsOf = p => p?.cast?.both ? ['m', 'w'] : [p?.cast?.design || (p?.g === 'she' ? 'w' : 'm')];
// The reference renders for one casting's anchor (k null for a one-casting person): a plain refs list is the designed (or
// only) casting's; {m: [...], w: [...]} gives each casting its own.
export function refsFor(p, k) {
  const r = p?.refs, cs = castingsOf(p), key = k || cs[0], design = p?.cast?.design || cs[0];
  if (Array.isArray(r)) return key === design ? r.slice() : [];
  if (r && typeof r === 'object' && Array.isArray(r[key])) return r[key].slice();
  return [];
}

// The panel lists and choice lists inside one item, with their JSON paths.
export function seqsOf(it) {
  const o = it.o, seqs = [], choices = [];
  const P = it.path;
  if (Array.isArray(o.scene)) seqs.push({panels: o.scene, path: it.raw ? P : `${P}.scene`, part: 'scene'});
  const chs = Array.isArray(o.ch) ? o.ch : Array.isArray(o.opts) ? o.opts : [];
  const ck = Array.isArray(o.ch) ? 'ch' : 'opts';
  chs.forEach((ch, i) => {
    if (!ch || typeof ch !== 'object') return;
    const cp = `${P}.${ck}[${i}]`;
    choices.push({ch, path: cp, i});
    if (Array.isArray(ch.then)) seqs.push({panels: ch.then, path: `${cp}.then`, part: `ch${i}`, choice: ch});
    for (const w of ['win', 'lose']) if (ch[w] && Array.isArray(ch[w].then)) seqs.push({panels: ch[w].then, path: `${cp}.${w}.then`, part: `ch${i}${w}`, choice: ch});
  });
  for (const w of ['met', 'missed']) if (o[w] && Array.isArray(o[w].scene)) seqs.push({panels: o[w].scene, path: `${P}.${w}.scene`, part: w});
  return {seqs, choices};
}

// Every fx object inside an item, with its path.
export function fxOf(it) {
  const o = it.o, out = [];
  if (o.fx && typeof o.fx === 'object') out.push({fx: o.fx, path: `${it.path}.fx`});
  const {choices} = seqsOf(it);
  for (const {ch, path} of choices) {
    if (ch.fx && typeof ch.fx === 'object') out.push({fx: ch.fx, path: `${path}.fx`, ch});
    for (const w of ['win', 'lose']) if (ch[w]?.fx && typeof ch[w].fx === 'object') out.push({fx: ch[w].fx, path: `${path}.${w}.fx`, ch});
  }
  for (const w of ['met', 'missed']) if (o[w]?.fx && typeof o[w].fx === 'object') out.push({fx: o[w].fx, path: `${it.path}.${w}.fx`});
  return out;
}

// Every when object inside an item (the item's own, choices' need, panels' variants), with its path.
export function whensOf(it) {
  const o = it.o, out = [];
  if (o.when && typeof o.when === 'object') out.push({w: o.when, path: `${it.path}.when`, own: true});
  // A var group member's group gate is a when like its own.
  if (o.vgate && typeof o.vgate === 'object') out.push({w: o.vgate, path: `${it.path}.vgate`, own: true});
  if (o.need && typeof o.need === 'object') out.push({w: o.need, path: `${it.path}.need`});
  const {seqs, choices} = seqsOf(it);
  for (const {ch, path} of choices) if (ch.need && typeof ch.need === 'object') out.push({w: ch.need, path: `${path}.need`});
  for (const s of seqs) s.panels.forEach((p, i) => arr(p?.v).forEach((v, j) => { if (v?.when) out.push({w: v.when, path: `${s.path}[${i}].v[${j}].when`, variant: true}); }));
  // A seam scene's text variants ([{when, say}], seam.press and seam.luck).
  if (it.type === 'seam') arr(o.v).forEach((v, j) => { if (v?.when && typeof v.when === 'object') out.push({w: v.when, path: `${it.path}.v[${j}].when`, variant: true}); });
  if (it.type === 'epi' && o.when) {/* already counted */}
  return out;
}

// The legs an item can play on: its leg, its when.leg or when.c, its host's legs for a part (a nested part's parent part's,
// and so up to its host: d counts the steps so a loop of ins cannot recurse forever), or its pack's legs.
export function itemLegs(M, it, byId, d = 0) {
  const o = it.o;
  if (o.leg != null) return M.legsOf(o.leg).legs;
  if (o.fixed && o.fixed.leg) return M.legsOf(o.fixed.leg).legs;
  if (o.after != null) return M.legsOf(o.after).legs;
  if (o.when?.leg != null) return M.legsOf(o.when.leg).legs;
  if (o.when?.c != null) { const cs = arr(o.when.c); return M.legs.filter(g => cs.includes(g.c) && g.kind !== 'epi'); }
  if (o.in && byId && byId[o.in] && byId[o.in] !== it) return itemLegs(M, byId[o.in], d < 2 ? byId : null, d + 1);
  if (['dock', 'epi', 'endp', 'end', 'endtext'].includes(it.type)) return M.legs.filter(g => g.kind === 'epi').length ? M.legs.filter(g => g.kind === 'epi') : M.legs.slice(-1);
  if (it.type === 'home' || o.ev === 'home') return M.legs.filter(g => g.c === 'mia' && g.kind === 'home');
  if (it.c === 'tr') return M.legs.filter(g => g.kind !== 'epi');
  if (it.c === 'mia' && (it.type === 'text' || it.type === 'call' || o.remote)) return M.legs.filter(g => g.kind !== 'epi');
  return M.legsOfPack(it.c);
}

// The earliest (wd, slot) an item can play at on a leg: its own wd and slot, or its when's, or its host's (a nested part's
// parent part's, and so up to the host).
export function itemTime(M, it, byId, d = 0) {
  const o = it.o;
  let wd = o.wd ?? o.fixed?.wd ?? o.when?.wd, slot = o.slot ?? o.fixed?.slot ?? o.when?.slot;
  if ((wd == null || slot == null) && o.in && byId && byId[o.in] && byId[o.in] !== it) {
    const h = itemTime(M, byId[o.in], d < 2 ? byId : null, d + 1);
    if (wd == null) wd = h.wd;
    if (slot == null) slot = h.slot;
  }
  const wds = Array.isArray(wd) ? wd : wd == null ? [] : [wd];
  const slots = Array.isArray(slot) ? slot : slot == null ? [] : [slot];
  const minWd = wds.length ? Math.min(...wds.filter(x => typeof x === 'number')) : null;
  const minSlot = slots.length ? slots.reduce((a, s) => (M.slotIdx[s] ?? 0) < (M.slotIdx[a] ?? 0) ? s : a) : null;
  return {wd: Number.isFinite(minWd) ? minWd : null, slot: minSlot, wds, slots};
}

// One beat id for each item, used for lookups by cue, seen, in and var.
export function indexItems(list) {
  const byId = {};
  for (const it of list) if (it.o && typeof it.o.id === 'string' && !byId[it.o.id]) byId[it.o.id] = it;
  // A var group's name stands for its first beat, so a part may name the group as its host (tech.md 6.1: a rival's
  // Sunday-evening scene is a part of the resolution group).
  for (const it of list) if (it.type === 'beat' && typeof it.o?.var === 'string' && !byId[it.o.var]) byId[it.o.var] = it;
  return byId;
}

// Applies a schedule row's anchor-hour rule (S7): which anchor hours it covers.
export function rowCovers(M, row) {
  if (!Array.isArray(row)) return [];
  const [, from, to] = row;
  if (typeof from !== 'number' || typeof to !== 'number') return [];
  const out = [];
  M.anchorH.forEach((h, i) => { if ((h >= from && h < to) || (h + 24 >= from && h + 24 < to)) out.push(i); });
  return out;
}
// A rule's wear (the outfit that row's kit is dressed in) says nothing about when the row applies.
const isSpecific = row => row && row[3] && typeof row[3] === 'object' && Object.keys(row[3]).filter(k => k !== 'wear').length > 0;
// True when rule a applies whenever rule b applies, so a row with a above a row with b always wins first.
function broader(a, b) {
  for (const [k, v] of Object.entries(a || {})) {
    if (k === 'wear') continue;
    if (!(k in (b || {}))) return false;
    const bv = b[k];
    if (['wd', 'dow', 'leg', 'faction'].includes(k)) {
      const A = arr(v), B = arr(bv);
      if (!B.every(x => A.includes(x))) return false;
    } else if (JSON.stringify(v) !== JSON.stringify(bv)) return false;
  }
  return true;
}
// The rows of a schedule that can never be chosen: they cover no anchor hour, or a row above them of the same kind
// always wins first at every anchor hour they cover.
export function deadRows(M, sched) {
  const dead = [];
  arr(sched).forEach((row, i) => {
    const cov = rowCovers(M, row);
    if (!cov.length) { dead.push({i, why: 'covers no anchor hour (8, 13, 18, 22)'}); return; }
    const spec = isSpecific(row);
    const live = cov.filter(h => !arr(sched).slice(0, i).some(r => isSpecific(r) === spec && rowCovers(M, r).includes(h) && (!spec || broader(r[3], row[3]))));
    if (!live.length) dead.push({i, why: 'a row above it of the same kind always wins first'});
  });
  return dead;
}

const slotLight = s => s === 'e' || s === 'n' ? 'night' : s === 'm' || s === 'a' ? 'day' : null;

// Works out every picture: anchors, moods, video-call portraits, rival gear and skis, places, sets, inserts, race
// moments, kits, story panels (stamped with pic, alt and of), and kiss, morning and podium-rail panels.
// Returns {cat: {key: spec}, art: {c: tables}, stamped: {c: pack copy}, epi, errors}.
export function plan(L, M = model(L)) {
  const errors = [];
  const cat = {}, home = {};
  const S = {packs: clone(L.packs) || {}};
  const add = (key, spec, file, path, catFile) => {
    if (!KEY_RE.test(key)) { errors.push({code: 'ID', file: file || 'tour.json', path: path || '', msg: `picture key "${key}" does not match ^[a-z0-9-]{3,24}$`}); return key; }
    const h = spec._h || JSON.stringify(spec);
    if (cat[key]) {
      if ((cat[key]._h || JSON.stringify(cat[key])) !== h) errors.push({code: 'COLLIDE', file: file || '', path: path || '', msg: `picture key ${key} is made from two different things`});
      return key;
    }
    cat[key] = spec;
    home[key] = catFile || key.split('-')[0];
    return key;
  };
  const art = {};
  const A = c => art[c] || (art[c] = {people: {}, places: {}, sets: {}, inserts: {}, rm: {}, kits: {}});
  const T = M.T;
  const ordOf = (li, wd, slot) => (li || 0) * 100 + (wd || 0) * 10 + (M.slotIdx[slot] ?? 0);
  const firstLeg = c => (M.legsOfPack(c)[0]?.li) ?? 0;
  const byCast = (casts, f) => casts[0] == null ? f(null) : Object.fromEntries(casts.map(k => [k, f(k)]));
  // Wardrobe by leg (bible 3.8): wear may name extra outfits and map leg ids to them (wear.byLeg). An outfit's words go
  // into a picture's spec as dress only where they differ from what it would wear anyway, so every other key and tag is
  // unchanged. A picture shown on several legs is dressed only if they all map to the same outfit.
  const outfit = (p, name) => p && typeof p.wear === 'object' && p.wear && name !== 'byLeg' && typeof p.wear[name] === 'string' ? p.wear[name] : null;
  const usualOf = p => typeof p?.wear === 'object' && p.wear ? p.wear.usual : p?.wear;
  const legOutfit = (p, legIds) => {
    const by = typeof p?.wear === 'object' && p.wear && p.wear.byLeg && typeof p.wear.byLeg === 'object' ? p.wear.byLeg : null;
    if (!by || !legIds.length) return null;
    const names = new Set(legIds.map(g => by[g] ?? null));
    return names.size === 1 && !names.has(null) ? [...names][0] : null;
  };

  // Places, travel sets, inserts and race moments.
  for (const [c, pk] of Object.entries(M.P)) {
    const file = `${c}/city.json`;
    for (const [id, pl] of Object.entries(M.places(c))) {
      if (!pl || typeof pl !== 'object') continue;
      const t = A(c).places[id] = {};
      const ord = firstLeg(c) * 100;
      if (pl.p) t.day = add(`${c}-${id}-day`, {t: 'place', ar: '3:4', world: c, p: pl.p, light: 'day', ord}, file, `places.${id}`);
      if (pl.pn) t.night = add(`${c}-${id}-night`, t.day ? {t: 'place', ar: '3:4', world: c, from: t.day, edit: pl.pn, light: 'night', ord}
        : {t: 'place', ar: '3:4', world: c, p: pl.pn, light: 'night', ord}, file, `places.${id}`);
      for (const [ev, txt] of Object.entries(pk.city?.ev?.[id] || {})) {
        t[ev] = add(`${c}-${id}-${ev}`, {t: 'place', ar: '3:4', world: c, from: t.day || t.night, edit: txt, ev, ord}, file, `ev.${id}.${ev}`);
      }
    }
    const venue = M.venueOf(c);
    if (venue && c !== 'tr') {
      const ord = firstLeg(c) * 100;
      for (const m of ['pov', 'pits', 'pod', 'crowd', 'press'])
        A(c).rm[m] = add(`${c}-rm-${m}`, {t: 'rm', ar: '3:4', world: c, moment: m, from: A(c).places[venue]?.day || A(c).places[venue]?.night, ord}, file, `places.${venue}`);
    }
  }
  for (const [id, s] of Object.entries(M.sets())) {
    if (!s || typeof s !== 'object') continue;
    const t = A('tr').sets[id] = {};
    if (s.p) t.day = add(`tr-${id}-day`, {t: 'set', ar: '3:4', p: s.p, light: 'day', ord: 0}, 'tr/sets.json', id);
    if (s.pn) t.night = add(`tr-${id}-night`, t.day ? {t: 'set', ar: '3:4', from: t.day, edit: s.pn, light: 'night', ord: 0} : {t: 'set', ar: '3:4', p: s.pn, light: 'night', ord: 0}, 'tr/sets.json', id);
    for (const [v, txt] of Object.entries(s.v || {})) t[v] = add(`tr-${id}-${v}`, {t: 'set', ar: '3:4', from: t.day || t.night, edit: txt, ev: v, ord: 0}, 'tr/sets.json', `${id}.v.${v}`);
  }
  for (const [id, s] of Object.entries(M.P.tr?.inserts || {})) A('tr').inserts[id] = add(`tr-i-${id}`, {t: 'insert', ar: '3:4', p: s?.p, ord: 0}, 'tr/inserts.json', id);

  // Anchors, moods, video-call portraits, rival gear and skis, and kiss, morning and podium-rail panels.
  const used = {};
  for (const it of items(M)) for (const s of seqsOf(it).seqs) for (const p of s.panels) for (const w of arr(p?.who)) if (Array.isArray(w)) (used[w[0]] ||= new Set()).add(w[1]);
  for (const [id, {c, p}] of Object.entries(M.people)) {
    const file = `${c}/people.json`, casts = M.castsOf(id);
    const t = A(c).people[id] = {};
    const ord = firstLeg(c) * 100;
    const moods = new Set(Array.isArray(p.moods) ? p.moods : (c === 'tr' || c === 'mia') ? MOODS : ['flat', 'up', 'down']);
    for (const m of used[id] || []) if (MOODS.includes(m)) moods.add(m);
    moods.add('flat');
    const base = k => k ? `${c}-${id}-${k}` : `${c}-${id}`;
    const woman = k => k === 'w' || (k == null && p.g === 'she');
    for (const m of MOODS) if (moods.has(m)) t[m] = byCast(casts, k => {
      if (m === 'flat') {
        const spec = {t: 'anchor', ar: '1:1', n: p.full || p.n, age: p.age, look: typeof p.look === 'object' && p.look ? p.look[k] : p.look,
          wear: typeof p.wear === 'object' && p.wear ? p.wear.usual : p.wear, ord};
        if (k) spec.cast = k;
        const imgs = refsFor(p, k);
        if (imgs.length) spec.imgs = imgs;
        return add(`${base(k)}-flat`, spec, file, id);
      }
      return add(`${base(k)}-${m}`, {t: 'mood', ar: '1:1', of: `${base(k)}-flat`, mood: m, ord}, file, id);
    });
    if (p.rom === 1) {
      t.vc = byCast(casts, k => add(`${base(k)}-vc`, {t: 'vc', ar: '3:4', refs: [k ? [id, k, 'flat'] : [id, 'flat']], mood: 'flat', ord}, file, id));
      t.vcu = byCast(casts, k => add(`${base(k)}-vcu`, {t: 'vc', ar: '3:4', refs: [k ? [id, k, 'up'] : [id, 'up']], mood: 'up', ord}, file, id));
      const kc = casts[0] == null ? [p.g === 'she' ? 'w' : 'm'] : casts;
      for (const [f, kind] of [['k', 'kiss'], ['mo', 'morning'], ['pr', 'rail']]) {
        t[kind] = Object.fromEntries(kc.map(k => [k, add(`tr-${f}-${id}-${k}`, {t: kind, ar: '3:4', refs: [[id, k, kind === 'morning' ? 'flat' : 'up']], ord}, file, id, 'tr')]));
      }
    }
    if (p.tour === true && p.ri != null) {
      t.gear = byCast(casts, k => add(k ? `tr-${id}-${k}-gear` : `tr-${id}-gear`, {t: 'gear', ar: '3:4', ri: p.ri, gear: p.gear, refs: [k ? [id, k, 'flat'] : [id, 'flat']], ord: 0}, file, id, 'tr'));
      t.ski = add(`tr-${id}-ski`, {t: 'ski', ar: '3:4', ri: p.ri, ski: p.ski, ord: 0}, file, id, 'tr');
    }
  }

  // Kits: one per live schedule row, in one light, flat plus an up edit, in the designed casting (the other is lazy).
  const kitRows = (id, c, p, sched, follow, file, path) => {
    const trav = follow || M.isTraveller(id);
    const dead = new Set(deadRows(M, sched).map(d => d.i));
    const casts = M.castsOf(id), design = M.designOf(id);
    const out = {};
    arr(sched).forEach((row, i) => {
      if (dead.has(i) || !Array.isArray(row)) return;
      const cov = rowCovers(M, row);
      const light = M.anchorH[cov[0]] >= 18 ? 'night' : 'day';
      const where = row[0], rule = row[3] || {};
      const legsHere = rule.leg ? M.legsOf(rule.leg).legs : (follow ? M.legs.filter(g => g.li > firstLeg(c)) : M.legs);
      const refs = [];
      if (typeof where !== 'string') return;
      if (where === '@pits') {
        if (trav) for (const g of legsHere.filter(g => g.kind === 'race')) { const r = M.resolveBg('@pits', g.c, g); if (r) refs.push({r, pre: g.c, li: g.li, g}); }
        else { const r = M.resolveBg('@pits', c, null); if (r) refs.push({r, pre: c, li: firstLeg(c)}); }
      } else if (where === '@shop') {
        for (const g of (trav ? legsHere : M.legsOfPack(c))) { const r = M.resolveBg('@shop', c, g); if (r && (!trav || r.kind === 'set')) refs.push({r, pre: trav ? 'tr' : c, li: g.li}); }
      } else if (where.startsWith('@')) {
        if (!trav) { const r = M.resolveBg(where, c, null); if (r) refs.push({r, pre: c, li: firstLeg(c)}); }
      } else {
        const r = M.resolveBg(where, c === 'tr' ? 'tr' : c, null);
        if (r && (!trav || r.kind === 'set')) refs.push({r, pre: trav ? 'tr' : c, li: firstLeg(c)});
      }
      for (const {r, pre, li, g} of refs) {
        const {key: from, light: l} = M.placeKey(r, light);
        const pl = r.kind === 'set' ? M.sets()[r.id] : M.places(r.c)[r.id];
        const wearK = arr(pl?.roles).includes('pits') && p.wear?.race ? 'race' : 'usual';
        // The legs this kit is shown on: its race leg at the pits, else the row's legs (in the place's own town).
        const kitLegs = g ? [g] : r.kind === 'set' ? legsHere : legsHere.filter(x => x.c === r.c);
        // A row's own wear ("wear":"night", an outfit of the person's) dresses this row's kit, over wear.byLeg.
        const on = typeof rule.wear === 'string' ? rule.wear : legOutfit(p, kitLegs.map(x => x.id));
        const dress = on && on !== wearK ? outfit(p, on) : null;
        const kit = {};
        for (const mood of ['flat', 'up']) kit[mood] = byCast(casts, k => {
          // A dressed kit is a picture of its own: the outfit joins its key, so a shared place dressed on one row and not on
          // another never collides.
          const hk = [id, k, from, mood]; if (dress) hk.push(dress);
          const key = `${pre}-g-${h10(JSON.stringify(hk))}`;
          const spec = {t: 'kit', ar: '3:4', world: r.kind === 'set' ? 'tr' : r.c, from: mood === 'flat' ? from : kit.flat && (typeof kit.flat === 'string' ? kit.flat : kit.flat[k]),
            who: [id, k, mood], refs: [k ? [id, k, 'flat'] : [id, 'flat']], doing: `${p.n || id} at ${pl?.n || r.id}, facing you`, wear: wearK, light: l, ord: ordOf(li, 0, 'm'), _h: JSON.stringify(hk)};
          if (dress && mood === 'flat') spec.dress = dress;
          if (mood === 'up') spec.edit = 'up';
          if (k && design && k !== design) spec.lazy = true;
          return add(key, spec, file, `${path}[${i}]`, follow ? 'epi' : undefined);
        });
        (out[i] ||= {})[from] = kit;
      }
    });
    return out;
  };
  for (const [id, {c, p}] of Object.entries(M.people)) A(c).kits[id] = kitRows(id, c, p, p.sched, false, `${c}/people.json`, `${id}.sched`);
  const epiArt = {kits: {}, people: {}};
  for (const [c, pk] of Object.entries(M.P)) for (const [id, Ls] of Object.entries(pk.lines || {})) {
    if (Ls?.follow?.sched && M.people[id]) epiArt.kits[id] = kitRows(id, c, M.people[id].p, Ls.follow.sched, true, `${c}/lines/${id}.json`, 'follow.sched');
  }

  // Story panels.
  const list = items(M);
  const byId = indexItems(list);
  // Parts of a host share its chains (they play inside it); hub conversations are scenes of their own. A nested part (a
  // part of a part or of a hub conversation) joins its parent's scene, so it lands in the same chain as the host's, right
  // after its parent, in the order the kernel plays them.
  const partsOf = {};
  const joins = it => typeof it.o.in === 'string' && byId[it.o.in] && byId[it.o.in] !== it && !byId[it.o.in].o.hub;
  // A part naming a var group joins the group's first beat's chains.
  for (const it of list) if (joins(it)) (partsOf[byId[it.o.in].o.id] ||= []).push(it);
  const sceneOf = (it, d = 0) => [it, ...(d < 2 ? (partsOf[it.o.id] || []).flatMap(x => sceneOf(x, d + 1)) : [])];
  const stampedOf = it => {
    // The same item inside the stamped copy, found by its file and path.
    const parts = it.path.match(/[^.[\]]+/g) || [];
    const m = /^([a-z]{2,3})\/(lines\/)?([a-z0-9_]+)\.json$/.exec(it.file);
    let root = m[2] ? S.packs[it.c].lines[m[3]] : S.packs[it.c][m[3]];
    for (const k of parts) root = root?.[/^\d+$/.test(k) ? +k : k];
    return root;
  };
  const shootScene = (group, sceneOrd, legOf) => {
    // seen holds, per place and light, the two-casting people already pictured there in this scene: every later panel at
    // that place belongs to the scene's casting combination's own chain, even one showing only one-casting people, so a
    // player with the other casting never sees an edit of a picture that shows the designed casting's face (S10).
    const leadX = {}, leadY = {}, seen = {};
    for (const it of group) {
      const st = stampedOf(it);
      if (!st) continue;
      const g = legOf(it);
      const sid = it.sid || it.o.id || `${it.owner || it.c}_${it.type}_${it.path}`;
      const {seqs} = seqsOf(it);
      const stSeqs = seqsOf({...it, o: it.raw ? {scene: st} : st, raw: it.raw}).seqs;
      seqs.forEach((s, si) => {
        let prevBg = null;
        const stp = stSeqs[si]?.panels || [];
        s.panels.forEach((p, i) => {
          if (!p || typeof p !== 'object') return;
          const sp = stp[i];
          const kind = p.kind || 'photo';
          const bg = p.bg ?? prevBg ?? it.o.at ?? null;
          prevBg = bg;
          const who = arr(p.who).filter(Array.isArray);
          const own = [...new Set(who.map(w => w[0]).filter(k => M.twoCast(k)))];
          const designed = combo => Object.entries(combo).every(([k, v]) => M.designOf(k) === v);
          const cKey = combo => Object.entries(combo).sort().map(([k, v]) => `${k}:${v}`).join(',');
          if (DRAWN.has(kind) || bg === 'black') return;
          if (kind === 'insert') { if (p.insert && A('tr').inserts[p.insert]) sp.pic = A('tr').inserts[p.insert]; return; }
          if (kind === 'vc' || kind === 'kiss' || kind === 'morning') {
            const k0 = who[0]?.[0], t0 = M.people[k0] && A(M.people[k0].c).people[k0];
            if (!t0) return;
            const f = kind === 'vc' ? (who[0][1] === 'up' ? t0.vcu : t0.vc) : t0[kind];
            if (!f) return;
            // Like every two-casting picture, the vc map is keyed by castKey ("ari:m"), not by the bare casting.
            sp.pic = typeof f === 'string' ? f : M.twoCast(k0) ? Object.fromEntries(['m', 'w'].map(k => [`${k0}:${k}`, f[k]])) : Object.values(f)[0];
            return;
          }
          const r = M.resolveBg(bg, it.c, g, it.o.remote === true || it.type === 'call' || it.type === 'text');
          if (!r || r.kind === 'black') return;
          const light0 = p.light === 'dim' ? null : p.light || slotLight(typeof it.o.slot === 'string' ? it.o.slot : arr(it.o.slot)[0] || it.o.when?.slot) || null;
          const {key: placeK, light} = M.placeKey(r, light0 || 'day');
          const grp = `${r.c}:${r.id}|${light}`;
          const inherited = [...(seen[grp] || [])].filter(k => !own.includes(k));
          const casts = [...own, ...inherited];
          const castMaps = combos(casts.map(k => [k, ['m', 'w']]));
          for (const k of own) (seen[grp] ||= new Set()).add(k);
          const ord = sceneOrd(it);
          const refsOf = cb => who.slice(0, 3).map(([k, m]) => M.twoCast(k) ? [k, cb[k], m] : [k, m]);
          // Who is dressed other than usual here: the panel's own wear, else the person's wear.byLeg for the scene's leg.
          let dressed = null;
          for (const [k] of who.slice(0, 3)) {
            const q = M.people[k]?.p;
            const name = (p.wear && typeof p.wear === 'object' && typeof p.wear[k] === 'string' ? p.wear[k] : null) || legOutfit(q, g ? [g.id] : []);
            const txt = name ? outfit(q, name) : null;
            if (txt && txt !== usualOf(q)) (dressed ||= {})[k] = txt;
          }
          const world = r.kind === 'set' ? 'tr' : r.c;
          const keyFor = (cb, y) => {
            const whoN = who.map(([k, m]) => [k, M.twoCast(k) ? cb[k] : null, m]);
            // The inherited castings join the hash only when there are any, so a panel's key is unchanged otherwise.
            const hv = [sid, s.part, i, `${r.c}:${r.id}`, light, whoN, p.shot || ''];
            if (inherited.length) hv.push(inherited.map(k => [k, cb[k]]));
            const h = JSON.stringify(hv);
            return {key: `${it.c}-${y ? 'y' : 'x'}-${h10(h)}`, h};
          };
          const pic = {}, alt = {}, of = {};
          const one = cb => {
            const y = casts.length && !designed(cb);
            const {key, h} = keyFor(cb, y);
            const spec = {t: 'panel', ar: '3:4', world, refs: refsOf(cb), shot: p.shot, light, ord, _h: h};
            if (dressed) spec.dress = dressed;
            let est = null;
            if (!y) est = leadX[grp] || null;
            else {
              const hit = (leadY[grp] || []).find(e => Object.entries(cb).every(([k, v]) => !(k in e.cb) || e.cb[k] === v));
              est = hit ? hit.key : null;
            }
            if (est) { spec.of = est; } else { spec.from = placeK; }
            if (y) spec.lazy = true;
            add(key, spec, it.file, `${s.path}[${i}]`, ['dock', 'epi', 'endp', 'end'].includes(it.type) ? 'epi' : undefined);
            if (!est) { if (!y) leadX[grp] = key; else (leadY[grp] ||= []).push({cb, key}); }
            return {key, alt: est || placeK, of: est};
          };
          if (!casts.length) { const r1 = one({}); sp.pic = r1.key; sp.alt = r1.alt; if (r1.of) sp.of = r1.of; }
          else {
            for (const cb of castMaps) { const r1 = one(cb); const ck = cKey(cb); pic[ck] = r1.key; alt[ck] = r1.alt; if (r1.of) of[ck] = r1.of; }
            sp.pic = pic; sp.alt = alt; if (Object.keys(of).length) sp.of = of;
          }
        });
      });
    }
  };
  const legOf = it => itemLegs(M, it, byId)[0] || null;
  const sceneOrd = it => { const g = legOf(it); const t = itemTime(M, it, byId); return ordOf(g?.li, t.wd, t.slot); };
  for (const it of list) {
    if (!['beat', 'chat', 'date', 'call', 'home', 'morning', 'leak', 'leakp', 'ult', 'dock', 'street', 'wake', 'end', 'endp'].includes(it.type)) continue;
    if (joins(it)) continue;
    shootScene(sceneOf(it), sceneOrd, legOf);
  }
  // Epilogue cards name a picture that already exists: an insert, a place, or <c>:<place>.
  for (const it of list) if (it.type === 'epi' && it.o.card && typeof it.o.card.pic === 'string') {
    const st = stampedOf(it), ref = it.o.card.pic;
    let key = null;
    if (A('tr').inserts[ref]) key = A('tr').inserts[ref];
    else { const r = M.resolveBg(ref, it.c, null); if (r && r.kind !== 'black') key = M.placeKey(r, 'day').key; }
    if (key && st) st.card.key = key;
  }
  return {cat, home, art, stamped: S.packs, epiArt, errors, list};
}

// Every combination of castings for a list of [person, castings].
function combos(pairs) {
  let out = [{}];
  for (const [k, cs] of pairs) out = out.flatMap(o => cs.map(c => ({...o, [k]: c})));
  return out;
}

// Counts pictures per catalog file (home: the pack, or epi for the endings' and epilogue's pictures, as index.json
// lists them), per kind, and the lazy ones.
export function countPlan(cat, home = {}) {
  const perPack = {};
  for (const [key, s] of Object.entries(cat)) {
    const c = home[key] || key.split('-')[0];
    const e = perPack[c] ||= {pictures: 0, byKind: {}, lazy: 0};
    if (s.lazy) { e.lazy++; continue; }
    e.pictures++;
    e.byKind[s.t] = (e.byKind[s.t] || 0) + 1;
  }
  const total = Object.values(perPack).reduce((a, e) => a + e.pictures, 0);
  const lazy = Object.values(perPack).reduce((a, e) => a + e.lazy, 0);
  return {perPack, total, lazy, dollars: +(total * PRICE).toFixed(2), dollars15: +(total * PRICE * 1.15).toFixed(2), lazyDollars15: +(lazy * PRICE * 1.15).toFixed(2)};
}

// The budget a pack is held to: its own entry in tour.json budget, Havasu's, or the race-town figure.
export function budgetOf(T, c) {
  const b = T.budget || {};
  if (typeof b[c] === 'number') return b[c];
  if (c !== 'tr' && c !== 'mia' && c !== 'epi' && typeof b.town === 'number') return b.town;
  return null;
}

const stableHash = v => h10(JSON.stringify(v));
const strip = spec => { const o = {...spec}; delete o._h; return o; };
const writeJSON = (p, v) => { mkdirSync(dirname(p), {recursive: true}); writeFileSync(p, JSON.stringify(v)); };

// Builds everything and, when out or lib is given, writes it. Returns {packv, stats, newTags}.
export function compile({dir = DEFAULT_DIR, out = null, lib = null, stats = false, log = null, checkOpts = {}, skeleton = false} = {}) {
  const L = loadPacks(dir);
  const empty = !Object.keys(L.packs).length && !(L.tour.legs || []).length;
  const zero = {packv: {}, stats: {perPack: {}, total: 0, dollars: 0}, newTags: 0};
  if (empty && !L.errors.length) return zero;
  const res = check(dir, {...checkOpts, loaded: L, skeleton});
  if (res.errors.length) {
    const e = new Error(`pack-check found ${res.errors.length} error(s):\n` + res.errors.slice(0, 40).map(fmt('ERROR')).join('\n'));
    e.check = res;
    throw e;
  }
  const M = model(L);
  const P = plan(L, M);
  if (P.errors.length) throw new Error(P.errors.map(fmt('ERROR')).join('\n'));
  const counts = countPlan(P.cat, P.home);
  const packv = {};
  const order = ['tr', ...[...new Set(M.legs.map(g => g.c))].filter(c => c !== 'tr' && L.packs[c]), ...Object.keys(L.packs).filter(c => c !== 'tr' && !M.legs.some(g => g.c === c))];
  // The pack files the game loads, without the blocks that move to epi.json.
  const packOut = {};
  for (const c of order) {
    if (!L.packs[c]) continue;
    const pk = P.stamped[c];
    const lines = {};
    for (const [id, Ls] of Object.entries(pk.lines || {})) { const o = {...Ls}; delete o.dock; delete o.epi; delete o.follow; lines[id] = o; }
    const body = {c, ...pk, lines, art: P.art[c] || {}};
    delete body.endings;
    body.v = stableHash(body);
    packv[c] = body.v;
    packOut[c] = body;
  }
  const epi = {people: {}, endings: P.stamped.tr?.endings || null, art: P.epiArt};
  // Postcards: a town person's texts on a leg after their town's legs are carried here (later), with who sent them (name
  // and casting, for the face) and their portraits, so they play once the town's pack is gone (pack-check LATER).
  const laterOf = (c, Ls) => {
    if (c === 'tr' || c === 'mia') return null;
    const own = M.legsOfPack(c).map(g => g.id);
    const out = (Ls?.texts || []).filter(t => t && t.leg != null && M.legsOf(t.leg).legs.some(g => !own.includes(g.id)));
    return out.length ? out : null;
  };
  for (const c of order) for (const [id, Ls] of Object.entries(P.stamped[c]?.lines || {})) {
    const later = laterOf(c, Ls);
    if (!Ls || (!Ls.dock && !Ls.epi && !Ls.follow && !later)) continue;
    const e = (epi.people[c] ||= {})[id] = {dock: Ls.dock, epi: Ls.epi, follow: Ls.follow, art: P.art[c]?.people?.[id]};
    if (later) { const p = M.people[id]?.p || {}; e.later = later; e.who = {n: p.n, full: p.full, g: p.g, cast: p.cast, age: p.age, rom: p.rom || 0}; }
  }
  epi.v = stableHash(epi);
  packv.epi = epi.v;
  // The catalog, one file per pack (and epi), and the index in calendar order.
  const catFiles = {};
  for (const [key, spec] of Object.entries(P.cat)) (catFiles[P.home[key]] ||= {})[key] = strip(spec);
  const index = {v: 1, look: L.tour.look || {}, worlds: Object.fromEntries(order.filter(c => L.packs[c]?.city?.world).map(c => [c, L.packs[c].city.world])),
    packs: [...order, 'epi'].filter(c => catFiles[c]).map(c => ({c, budget: budgetOf(L.tour, c), count: Object.values(catFiles[c]).filter(s => !s.lazy).length,
      lazy: Object.values(catFiles[c]).filter(s => s.lazy).length, v: stableHash(catFiles[c])}))};
  // New tags: every key whose picture would be made differently from what the catalog on disk says, i.e. a new key or a
  // changed tag. The tag hashes the prompt, so a key's basis is its spec (less ord and lazy), the look, its world line,
  // and the bases of the anchors it references and of the picture it is made from or of. A changed world line, look or
  // wear therefore counts every picture that uses it, not just the keys whose own spec changed.
  let newTags = 0;
  if (lib) {
    const oldCat = {};
    let oldIdx = {};
    const cdir = join(lib, 'catalog');
    if (existsSync(cdir)) for (const f of readdirSync(cdir)) {
      if (!f.endsWith('.json') || f === 'pins.json') continue;
      try { const v = JSON.parse(readFileSync(join(cdir, f), 'utf8')); if (f === 'index.json') oldIdx = v; else Object.assign(oldCat, v); } catch {}
    }
    const newCat = Object.assign({}, ...Object.values(catFiles));
    const old = basisOf(oldCat, oldIdx), now = basisOf(newCat, index);
    for (const k of Object.keys(newCat)) if (!(k in oldCat) || old(k) !== now(k)) newTags++;
  }
  const talkcast = {};
  for (const [id, {c, p}] of Object.entries(M.people)) {
    const o = {n: p.n, full: p.full, age: p.age, role: p.role, v: p.v, know: p.know, cold: p.cold, mood: p.mood, rom: p.rom || 0};
    if (p.cast) o.cast = p.cast; if (p.g) o.g = p.g;
    if (M.youngOf(id)) o.young = true;
    if (p.shield) o.shield = p.shield;
    if (p.town) o.town = p.town;
    // The consequence spine's fields, for the live lines: what they want (agenda, else the older ambition), what earns
    // their time, what draws them in and what ends a conversation.
    if (p.agenda || p.ambition) o.agenda = p.agenda || p.ambition;
    if (p.gate) o.gate = p.gate;
    if (p.turnOn) o.turnOn = p.turnOn;
    if (p.dealbreaker) o.dealbreaker = p.dealbreaker;
    (talkcast[c] ||= {})[id] = JSON.parse(JSON.stringify(o));
  }
  if (out) {
    for (const [c, body] of Object.entries(packOut)) writeJSON(join(out, `${c}.json`), body);
    writeJSON(join(out, 'epi.json'), epi);
    writeJSON(join(out, 'tour.json'), L.tour);
  }
  if (lib) {
    for (const [c, keys] of Object.entries(catFiles)) writeJSON(join(lib, 'catalog', `${c}.json`), keys);
    writeJSON(join(lib, 'catalog', 'index.json'), index);
    writeJSON(join(lib, 'talkcast.json'), talkcast);
  }
  const say = log || (() => {});
  say(`packs: ${counts.total} pictures pre-made (${counts.lazy} lazy), about $${counts.dollars15.toFixed(2)} with 15% (${Object.keys(packOut).length} packs)` + (lib ? `, ${newTags} new tags` : ''));
  if (stats) say(statsTable(counts, L.tour));
  return {packv, stats: counts, newTags};
}

// The basis of each key's tag in a catalog (see compile's new tags).
function basisOf(cat, idx) {
  const anchors = {};
  for (const [k, sp] of Object.entries(cat)) if (sp?.t === 'anchor') {
    const m = /^[a-z]{2,3}-([a-z][a-z0-9]*)-(?:([mw])-)?flat$/.exec(k);
    if (m) anchors[`${m[1]}|${m[2] || ''}`] = k;
  }
  const memo = {};
  const b = (k, depth = 0) => {
    if (k in memo) return memo[k];
    const sp = cat[k];
    if (!sp || depth > 40) return memo[k] = 'none:' + k;
    const own = {...sp}; delete own.ord; delete own.lazy;
    const refs = (sp.refs || []).map(r => { const a = anchors[`${r[0]}|${r.length === 3 ? r[1] : ''}`]; return a && a !== k ? b(a, depth + 1) : 'none'; });
    const up = [sp.from, sp.of].filter(x => typeof x === 'string' && x !== k).map(x => b(x, depth + 1));
    return memo[k] = h10(JSON.stringify([own, idx.look || {}, sp.world ? (idx.worlds || {})[sp.world] || null : null, refs, up]));
  };
  return b;
}

export function statsTable(counts, T) {
  const rows = [['pack', 'pictures', 'lazy', 'budget', 'kinds']];
  for (const [c, e] of Object.entries(counts.perPack).sort()) rows.push([c, String(e.pictures), String(e.lazy), String(budgetOf(T || {}, c) ?? '-'),
    Object.entries(e.byKind).sort().map(([k, n]) => `${k} ${n}`).join(', ')]);
  const w = [0, 1, 2, 3].map(i => Math.max(...rows.map(r => r[i].length)));
  return rows.map(r => r.map((x, i) => i < 4 ? x.padEnd(w[i]) : x).join('  ')).join('\n') +
    `\ntotal ${counts.total} pictures: $${counts.dollars.toFixed(2)} at $${PRICE}, $${counts.dollars15.toFixed(2)} with 15%; lazy up to ${counts.lazy} more ($${counts.lazyDollars15.toFixed(2)} with 15%)`;
}

export const fmt = lvl => e => `${lvl} [${e.code}] ${e.file}${e.path ? ' ' + e.path : ''}: ${e.msg}`;

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const opt = k => { const i = a.indexOf(k); if (i < 0) return null; const v = a[i + 1]; a.splice(i, 2); return v; };
  const out = opt('--out'), lib = opt('--lib');
  const stats = a.includes('--stats'), skeleton = a.includes('--skeleton');
  const dir = a.find(x => !x.startsWith('--')) || DEFAULT_DIR;
  try {
    compile({dir: resolve(dir), out: out && resolve(out), lib: lib && resolve(lib), stats, skeleton, log: s => console.log(s)});
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
