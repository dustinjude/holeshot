// Broken copies of good/: each case breaks one rule of tools/pack-check.mjs and names the code it must report.
// files is a deep copy of good/, keyed by path relative to good/ (tour.json, kel/lines/noa.json, ...) -> parsed JSON.
// also lists other codes the same break is allowed to cause.

// Finds a beat (or chat, date, call, text, street entry) by id anywhere in the files.
export function find(files, id) {
  for (const v of Object.values(files)) {
    const hit = walk(v);
    if (hit) return hit;
  }
  throw new Error(`no item ${id}`);
  function walk(x) {
    if (Array.isArray(x)) { for (const y of x) { const h = walk(y); if (h) return h; } return null; }
    if (x && typeof x === 'object') { if (x.id === id) return x; for (const y of Object.values(x)) { const h = walk(y); if (h) return h; } }
    return null;
  }
}
const cap = (files, id, text) => { find(files, id).scene[0].cap = text; };
const kel = f => f['kel/city.json'];
const people = (f, c) => f[`${c}/people.json`];

export const cases = [
  {name: 'unknown beat key', code: 'SHAPE', mutate: f => { find(f, 'omar_tea').colour = 'red'; }},
  {name: 'unknown condition', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {moonphase: 3}; }},
  {name: 'cast condition in lines', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {cast: 'w'}; }},
  {name: 'luckk takes an id or null', code: 'WHEN', mutate: f => { find(f, 'vela_title').when.luckk = 5; }},
  {name: 'wait.unless with an unknown condition', code: 'WHEN', mutate: f => { people(f, 'mia').marin.wait.unless = {nope: 1}; }},
  {name: 'chance in a fixed beat', code: 'WHEN', mutate: f => { find(f, 'kel_turn').when = {chance: 0.5}; }},
  {name: 'unknown effect', code: 'FX', mutate: f => { find(f, 'omar_tea').ch[0].fx.teleport = 1; }},
  {name: 'jlall takes a number', code: 'FX', mutate: f => { find(f, 'marin_told').ch[1].fx.jlall = 'lots'; }},
  {name: 'leak is true or "told"', code: 'FX', mutate: f => { find(f, 'marin_told').ch[1].fx.leak = 'everyone'; }},
  {name: 'secret ["told", n] needs n', code: 'FX', mutate: f => { find(f, 'marin_told').ch[0].fx.secret = ['told']; }},
  {name: 'beat id without its owner prefix', code: 'ID', mutate: f => { find(f, 'omar_tea').id = 'tea_time'; }},
  {name: 'flag without a pack prefix', code: 'ID', mutate: f => { find(f, 'omar_tea').ch[0].fx.flag = 'harbor_asked'; f['kel/lines/omar.json'].beats[1].scene[0].v = [{when: {flag: 'harbor_asked'}, cap: 'x'}]; }},
  {name: 'duplicate id across files', code: 'DUPID', mutate: f => { find(f, 'tavi_rebound').id = 'kel_duel'; }, also: ['REF']},
  {name: 'reserved person id', code: 'RESERVED', mutate: f => { people(f, 'kel').tory = {n: 'Tor', age: 40, g: 'he', town: 'cameo', look: 'a sailor', wear: {usual: 'a jumper'}}; }},
  {name: 'who names nobody', code: 'REF', mutate: f => { find(f, 'omar_tea').scene[0].who.push(['ghost', 'flat']); }},
  {name: 'cue names no beat', code: 'REF', mutate: f => { find(f, 'omar_tea').ch[0].fx.cue = 'kel_nothing'; }},
  {name: 'crew names nobody', code: 'REF', mutate: f => { f['tour.json'].legs[1].crew = ['marin', 'nobody']; }},
  {name: 'schedule place does not resolve', code: 'SCHED', mutate: f => { people(f, 'kel').omar.sched[0][0] = 'lighthouse'; }},
  {name: 'Miami beat shows a town person', code: 'SCOPE', mutate: f => { find(f, 'marin_fish').scene[0].who.push(['noa', 'flat']); }},
  {name: 'crew beat off its crew leg', code: 'SCOPE', mutate: f => { delete f['tour.json'].legs[1].crew; }},
  {name: 'traveller date on a town plan without the town', code: 'SCOPE', mutate: f => { delete find(f, 'vela_d_cafe').when; }},
  {name: 'follow block names a place', code: 'SCOPE', mutate: f => { f['kel/lines/noa.json'].follow.sched[0][0] = 'quay'; }},
  {name: 'rival ri disagrees with RIVALS', code: 'RIVALRI', mutate: f => { people(f, 'tr').vela.ri = 3; }},
  {name: 'leg stop disagrees with PRO_TOUR', code: 'LEGS', mutate: f => { f['tour.json'].legs[1].stop = 1; }},
  {name: 'legs out of date order', code: 'LEGS', mutate: f => { f['tour.json'].legs[1].from = '2026-11-03'; }},
  {name: 'a row that can never be chosen', code: 'DEADROW', mutate: f => { people(f, 'kel').lise.sched.push(['hotel', 8, 12, {}]); }},
  {name: 'leg rule names no leg', code: 'LEGRULE', mutate: f => { people(f, 'kel').tavi.sched[0][3] = {leg: ['R9']}; }},
  {name: 'story seam with no fixed beat', code: 'SEAM', mutate: f => { delete find(f, 'kel_log').fixed; }},
  {name: 'fixed beat outside its leg', code: 'SEAM', mutate: f => { const b = find(f, 'kel_log'); b.wd = 9; }, also: ['SEAM', 'FLAGREAD']},
  {name: 'fixed run that no beat in its slot starts', code: 'SEAM', mutate: f => { f['mia/runs.json'][0].fixed = {leg: 'L0', wd: 4, slot: 'n'}; }},
  {name: 'ev:"open" outside mia/lines/open.json', code: 'SHAPE', mutate: f => { find(f, 'marin_night').ev = 'open'; }},
  {name: 'open.json beat that is not ev:"open"', code: 'SHAPE', mutate: f => { f['mia/lines/open.json'] = {beats: [{id: 'mia_open_x', ev: 'arrive',
    scene: [{bg: 'dock', who: [], shot: 'An empty dock at dawn.', cap: 'Dawn.'}]}]}; }},
  {name: 'a rival (ri) without gear and ski', code: 'SHAPE', also: ['RIVALRI'], mutate: f => { Object.assign(people(f, 'tr').cruz, {tour: true, ri: 3}); }},
  {name: 'customs officer without a lock', code: 'LOCK', mutate: f => { people(f, 'kel').noa.role = 'customs officer at the port'; delete people(f, 'kel').noa.lock; }},
  {name: 'two fixed items in one slot', code: 'ONEFIXED', mutate: f => { Object.assign(find(f, 'tavi_rebound'), {fixed: true, wd: 4}); }},
  {name: 'part with no host', code: 'PART', mutate: f => { find(f, 'noa_recuse').in = 'vela_nothing'; }},
  {name: 'part with two choices', code: 'PART', mutate: f => { find(f, 'noa_recuse').ch = [{t: 'One'}, {t: 'Two'}]; }, also: ['PARTWARN']},
  {name: 'a part of a nested part (two levels)', code: 'PART', mutate: f => { f['kel/lines/lise.json'].beats.push({id: 'lise_feast_more', in: 'bram_feast',
    scene: [{bg: 'strand', who: [['lise', 'flat']], shot: 'Lise stands by the fire on the sand at night.', cap: 'Lise listens in.'}]}); }},
  {name: 'nested choices push a host\'s scene over 3', code: 'PART', mutate: f => { f['kel/lines/lise.json'].beats.push({id: 'lise_recuse_note', in: 'noa_recuse',
    scene: [{bg: 'meeting', who: [['lise', 'flat']], shot: 'Lise slips a note to Noa at the back of the tent.', cap: 'Lise passes Noa a note.'}], ch: [{t: 'Read it', fx: {}}, {t: 'Leave it', fx: {}}]}); }},
  {name: 'nested choices push a hub conversation over 3', code: 'PART', mutate: f => { find(f, 'bram_feast').ch.push({t: 'Leave them to it', fx: {}}); }},
  {name: 'nested choices push a scene over 3 (one each)', code: 'PARTWARN', mutate: f => { find(f, 'tavi_feast').ch.push({t: 'Walk the sand', fx: {}}); }},
  {name: 'a nested part with a slot of its own', code: 'PART', mutate: f => { find(f, 'bram_feast').slot = 'n'; }},
  {name: 'host and parts offer more than 3', code: 'PARTWARN', mutate: f => { find(f, 'vela_meet').ch.push({t: 'Walk away'}); find(f, 'noa_recuse').ch = [{t: 'Thank Noa'}]; }},
  {name: 'resolution missing a band', code: 'RESOLVE', mutate: f => { const B = f['kel/lines/bram.json']; B.beats = B.beats.filter(b => b.id !== 'kel_res_dnf'); }},
  {name: 'a second beat in the resolve slot', code: 'RESOLVE', mutate: f => { Object.assign(find(f, 'noa_drive'), {fixed: true, wd: 7, slot: 'e'}); }, also: ['ONEFIXED']},
  {name: 'something after the end of the dock', code: 'ENDDOCK', mutate: f => { f['tour.json'].weeks.std['7e'] = '!enddock'; }, also: ['LIMIT']},
  {name: 'weekend result read before the race', code: 'RESULT', mutate: f => { find(f, 'tavi_rebound').when = {res: {band: 'win'}}; }},
  {name: 'moto 1 read before moto 1', code: 'RESULT', mutate: f => { find(f, 'omar_tea').when = {m1: {p: 3}}; }},
  {name: 'flag read but never set', code: 'FLAGREAD', mutate: f => { find(f, 'omar_tea').when = {flag: 'kel_never'}; }},
  {name: 'flag set but never read', code: 'FLAGUNUSED', mutate: f => { find(f, 'omar_tea').ch[0].fx.flag = 'kel_unused'; }},
  {name: 'remembered choice sets no flag', code: 'REMEMBER', mutate: f => { find(f, 'omar_tea').ch[0].remember = 'omar'; }},
  {name: 'hv flag set by someone else', code: 'HV', mutate: f => { find(f, 'kel_turn').ch[0].fx.flag = 'hv_noa'; }},
  {name: 'var group without a catch-all', code: 'VAR', mutate: f => { find(f, 'kel_res_any').when = {flag: 'kel_bram_way'}; }},
  {name: 'greeting pool too small', code: 'MIN', mutate: f => { f['kel/lines/omar.json'].greet['2'].down.pop(); }},
  {name: 'heart without all five endings', code: 'MIN', mutate: f => { f['kel/lines/noa.json'].epi.pop(); }},
  {name: 'fenced name', code: 'GTANAME', mutate: f => cap(f, 'omar_tea', 'Like Vice City, Omar says.')},
  {name: 'banned prompt word', code: 'PROMPTBAN', mutate: f => { find(f, 'omar_tea').scene[0].shot = 'Omar in a sultry pose at a cafe table.'; }},
  {name: 'real agency', code: 'REALAGENCY', mutate: f => cap(f, 'omar_tea', 'The Coast Guard is at the quay.')},
  {name: 'pack deny list', code: 'DENY', mutate: f => cap(f, 'omar_tea', 'Harbour Hotel Group owns the quay.')},
  {name: 'shared deny list', code: 'DENY', mutate: f => cap(f, 'marin_fish', 'A Red Bull can floats past.')},
  {name: 'Jet Ski', code: 'JETSKI', mutate: f => cap(f, 'omar_tea', 'Omar sells Jet Ski parts.')},
  {name: 'pole position', code: 'JETSKI', mutate: f => cap(f, 'omar_tea', 'Pole position tomorrow.')},
  {name: 'a real rider in a line', code: 'REALPEOPLE', mutate: f => cap(f, 'omar_tea', 'Garrett was here earlier.'), also: ['LANG']},
  {name: 'gendered endearment', code: 'ENDEAR', mutate: f => { find(f, 'omar_tea').scene[0].say = [['omar', 'Sit down, bro.']]; }},
  {name: 'raw pronoun about a two-casting person', code: 'PRONOUN', mutate: f => cap(f, 'omar_tea', 'Noa says she is late again.')},
  {name: 'a pronoun past a one-casting person of the other gender', code: 'PRONOUN', mutate: f => cap(f, 'omar_tea', 'Noa tells Omar she is leaving.')},
  {name: 'a pronoun in the sentence after the name', code: 'PRONOUN', mutate: f => cap(f, 'omar_tea', 'Omar nods at Noa. She is late again.')},
  {name: 'a pronoun about the only person in the panel', code: 'PRONOUN', mutate: f => cap(f, 'noa_meet', 'Her jacket is wet.')},
  {name: 'a pronoun after a surname', code: 'PRONOUN', mutate: f => cap(f, 'omar_tea', 'Reis says she is late.')},
  {name: 'a pronoun after a pronoun token', code: 'PRONOUN', mutate: f => cap(f, 'noa_meet', '{He:noa} waves. Then he goes.')},
  {name: 'a gendered noun about a two-casting person', code: 'PRONOUN', mutate: f => cap(f, 'noa_meet', 'Noa is the best sister on the quay.')},
  {name: 'a title on a two-casting person', code: 'PRONOUN', mutate: f => cap(f, 'omar_tea', 'Omar calls for Ms Reis.')},
  {name: 'a pronoun in a spoken line after the caption names the person', code: 'PRONOUN', mutate: f => { const p = find(f, 'omar_tea').scene[0]; p.cap = 'Omar points at Noa.'; p.say = [['omar', 'She is late.']]; }},
  {name: 'player name outside press', code: 'CRIMEME', mutate: f => cap(f, 'omar_tea', '{me} sits down.')},
  {name: 'player name in a crime headline', code: 'CRIMEME', mutate: f => { f['tr/press.json'].site.throw.push('{me} under review.'); }},
  {name: 'player name in a heat radio line', code: 'CRIMEME', mutate: f => { f['mia/radio.json'][1].line = '{me} seen near the inlet.'; }},
  {name: 'unknown token', code: 'TOKEN', mutate: f => cap(f, 'omar_tea', 'Omar waves at {friend}.')},
  {name: 'pronoun token on a one-casting person', code: 'TOKEN', mutate: f => cap(f, 'omar_tea', 'Omar tilts {his:omar} cup.')},
  {name: 'age missing', code: 'AGE', mutate: f => { delete people(f, 'kel').bram.age; }},
  {name: 'romanceable under 25', code: 'AGE', mutate: f => { people(f, 'kel').noa.age = 24; }, also: ['YOUNG']},
  {name: 'young person in a heart scene', code: 'YOUNG', mutate: f => { find(f, 'noa_night').scene[0].who.push(['tavi', 'flat']); }},
  {name: 'shielded person at a bet', code: 'SHIELD', mutate: f => { people(f, 'kel').bram.shield = ['betting']; }},
  {name: 'heart choice with no other choice', code: 'NOHEART', mutate: f => { find(f, 'noa_night').ch.pop(); }},
  {name: 'cut to black without black', code: 'BLACK', mutate: f => { find(f, 'noa_night').ch[0].then.splice(2, 1); }},
  {name: 'something between the choice and the night insert', code: 'BLACK', mutate: f => { find(f, 'noa_night').ch[0].then.unshift({bg: 'strand', who: [['noa', 'up']], shot: 'Noa stands up from the fire.', cap: 'Up.'}); }},
  {name: 'kiss in a restraint town', code: 'LIMIT', mutate: f => { kel(f).limit = 'restraint'; }},
  {name: 'kiss scene without a limit', code: 'LIMIT', mutate: f => { delete find(f, 'noa_night').limit; }},
  {name: 'heart choice after a drink', code: 'DRINK', mutate: f => { find(f, 'kel_st_bar').ch.splice(1, 0, {t: 'Lean in', heart: true}); }},
  {name: 'drink away from the bar', code: 'DRINK', mutate: f => { find(f, 'omar_tea').ch[1].drink = true; }},
  {name: 'leverage without a lock', code: 'LOCK', mutate: f => { people(f, 'kel').noa.role = 'race scrutineer'; }},
  {name: 'heat in a crime:false town', code: 'CRIMEFREE', mutate: f => { find(f, 'omar_tea').ch[0].fx.heat = 5; }},
  {name: 'a bet outside a Teo beat', code: 'CRIMEFREE', mutate: f => { find(f, 'omar_tea').ch[0].fx.bet = {stake: 100, on: 'win'}; }},
  // crime:false applies by where the scene plays, whatever pack it is written in.
  {name: 'a k:"teo" bet written in tr/lines/teo.json on a crime:false leg', code: 'CRIMEFREE', mutate: f => { f['tr/lines/teo.json'].beats = [{id: 'teo_book', k: 'teo', leg: 'R1', wd: 5, slot: 'e',
    at: '@pits', label: 'Teo', scene: [{bg: '@pits', who: [['teo', 'flat']], shot: 'Teo at the paddock rail in the evening, a folded paper in hand.', cap: 'Teo has a number.'}],
    ch: [{t: 'Take the bet', fx: {bet: {stake: 100, on: 'win'}}}, {t: 'Walk on', fx: {}}]}]; }},
  {name: 'a bet in a traveller\'s beat on a crime:false leg', code: 'CRIMEFREE', mutate: f => { find(f, 'vela_pools').ch[0].fx.bet = {stake: 100, on: 'win'}; }},
  {name: 'heat in a traveller\'s beat on a crime:false leg', code: 'CRIMEFREE', mutate: f => { find(f, 'vela_pools').ch[0].fx.heat = 5; }},
  {name: 'heat in a Miami crew beat on a crime:false leg', code: 'CRIMEFREE', mutate: f => { find(f, 'marin_visit').ch[0].fx.heat = 5; }},
  {name: 'a heat condition in a remote call on a crime:false leg', code: 'CRIMEFREE', mutate: f => { find(f, 'marin_call_r1').when.heat = 20; }},
  {name: 'a smuggling word in a traveller\'s beat on a crime:false leg', code: 'CRIMEFREE', mutate: f => cap(f, 'vela_pools', 'Vela says the harbour is for smuggling.')},
  {name: 'an inflected crime word (kilos) in a crime:false town', code: 'CRIMEFREE', mutate: f => cap(f, 'omar_tea', 'Omar weighs nothing in kilos.')},
  {name: 'a smuggling word in a crime:false town',code: 'CRIMEFREE', mutate: f => cap(f, 'omar_tea', 'Omar will not smuggle anything.')},
  {name: 'a common foreign word the word list carries', code: 'LANG', mutate: f => cap(f, 'omar_tea', 'Omar says nada and smiles.')},
  {name: 'a young person owns a date', code: 'YOUNG', mutate: f => { f['kel/lines/tavi.json'].dates = [{id: 'tavi_d_cafe', plan: 'kel_cafe',
    scene: [{bg: 'cafe', who: [['tavi', 'up']], shot: 'Tavi at a harbour cafe table in the evening.', cap: 'Dinner by the water.'}], ch: [{t: 'Eat', fx: {}}]}]; }},
  {name: 'a young person is the other party in a date', code: 'YOUNG', mutate: f => { f['kel/lines/noa.json'].dates.push({id: 'noa_d_walk', plan: 'kel_cafe',
    scene: [{bg: 'cafe', who: [['noa', 'up'], ['tavi', 'flat']], shot: 'Noa and Tavi at a harbour cafe table in the evening.', cap: 'Dinner by the water.'}], ch: [{t: 'Eat', fx: {}}]}); }},
  {name: 'a result read in a greeting', code: 'RESULT', mutate: f => { f['kel/lines/omar.json'].greet['1'].up.push({x: 'Good race.', when: {res: {band: 'win'}}}); }},
  {name: 'moto 1 read in an ordinary wd6 Evening beat (not the press scrum)', code: 'RESULT', mutate: f => { find(f, 'vela_pools').when = {m1: {p: 3}}; }},
  {name: 'a flag read earlier in the leg than it is set', code: 'FLAGREAD', mutate: f => { find(f, 'tavi_rebound').when = {flag: 'kel_drag'}; }},
  {name: 'a met flag for nobody', code: 'FLAGREAD', mutate: f => { find(f, 'omar_tea').when = {flag: 'kel_ghost_met'}; }},
  {name: 'a met flag in the wrong pack', code: 'FLAGREAD', mutate: f => { find(f, 'omar_tea').when = {flag: 'mia_omar_met'}; }},
  {name: 'a secret of an unknown kind', code: 'FX', mutate: f => { find(f, 'marin_told').ch[0].fx = {secret: ['noa', 10, 'gossip']}; }},
  {name: 'a keepsake read but never given', code: 'REF', mutate: f => { find(f, 'omar_tea').when = {keep: 'A conch shell'}; }},
  {name: 'a card id without a pack code', code: 'ID', also: ['REF'], mutate: f => { find(f, 'kel_duel').ch[0].fx.card = 'card_tavi'; }},
  // crime:false by where the line is said: greetings, reactions and race lines of travellers and crew people too.
  {name: 'a crime word in a traveller\'s greeting', code: 'CRIMEFREE', mutate: f => { f['tr/lines/vela.json'].greet['0'].up.push('No cocaine on my quay.'); }},
  {name: 'a crime word in a traveller\'s race line', code: 'CRIMEFREE', mutate: f => { f['tr/lines/vela.json'].race.win = ['A smuggler could not ride that fast.']; }},
  {name: 'a crime word in a traveller\'s reaction', code: 'CRIMEFREE', mutate: f => { f['tr/lines/vela.json'].react.listen.up = ['Not one kilo more.']; }},
  {name: 'a crime word in Teo\'s greeting', code: 'CRIMEFREE', mutate: f => { f['tr/lines/teo.json'].greet['1'].flat.push('Smuggling? Not me.'); }},
  {name: 'a crime word in a crew person\'s greeting', code: 'CRIMEFREE', mutate: f => { f['mia/lines/marin.json'].greet['0'].up.push('No cocaine in my bag.'); }},
  {name: 'a crime word in a crew person\'s chat', code: 'CRIMEFREE', mutate: f => { f['mia/lines/marin.json'].chats[0].line = 'A kilo of parts, no more.'; }},
  {name: 'an inflection of an inflected ban.crime entry (trafficker)', code: 'CRIMEFREE', mutate: f => { f['tour.json'].ban.crime.push('trafficking'); cap(f, 'omar_tea', 'Omar is no trafficker.'); }},
  {name: 'trafficked', code: 'CRIMEFREE', mutate: f => { f['tour.json'].ban.crime.push('trafficking'); cap(f, 'omar_tea', 'Nothing here is trafficked.'); }},
  // PRONOUN in choices: the scene's people are in frame for a choice's label.
  {name: 'a raw pronoun in a choice about a two-casting person in frame', code: 'PRONOUN', mutate: f => { find(f, 'vela_meet').ch[1].t = 'Ask her to stay'; }},
  {name: 'a raw pronoun in a chat option to a two-casting person', code: 'PRONOUN', mutate: f => { f['kel/lines/noa.json'].chats[0].opts[0].t = 'Thank him'; }},
  {name: 'Miss before a two-casting person\'s name', code: 'PRONOUN', mutate: f => cap(f, 'omar_tea', 'Omar waves to Miss Reis.')},
  {name: '"miss" as a form of address to a two-casting person', code: 'PRONOUN', mutate: f => cap(f, 'noa_meet', 'Thank you, miss.')},
  {name: '"sir" about a two-casting person', code: 'PRONOUN', mutate: f => { find(f, 'vela_meet').ch[1].t = 'Yes, sir'; }},
  // Press shape (tech.md 2.9): {source: {pool: [headlines]}}.
  {name: 'press pools nested under the band', code: 'SHAPE', mutate: f => { f['tr/press.json'].site.win = {plain: ['{me} wins.'], throw: ['Number {mynum} under review.']}; }, also: ['CRIMEME']},
  {name: 'press source that is not site, town or tide', code: 'SHAPE', mutate: f => { f['tr/press.json'].blog = {win: ['{me} wins.']}; }},
  {name: 'a town press pool that is not a band or a tag', code: 'SHAPE', mutate: f => { kel(f).press = {victory: ['{me} wins in {town}.']}; }},
  {name: 'a result read in a reaction', code: 'RESULT', mutate: f => { f['kel/lines/omar.json'].react.listen.up.push({x: 'Good race.', when: {res: {band: 'win'}}}); }},
  {name: 'a flag set and read by ordinary beats in the same slot', code: 'FLAGREAD', mutate: f => { find(f, 'omar_tea').ch[0].fx.flag = 'kel_tea'; find(f, 'marin_visit').when = {flag: 'kel_tea'}; }},
  {name: 'a flag read by another beat of the setter\'s var group', code: 'FLAGREAD', mutate: f => { find(f, 'kel_res_win').ch[0].fx.flag = 'kel_gift'; find(f, 'kel_res_any').scene[0].v.push({when: {flag: 'kel_gift'}, cap: 'Keep the compass dry.'}); }},
  {name: 'an fx sets a met flag', code: 'FX', mutate: f => { find(f, 'omar_tea').ch[0].fx.flag = 'kel_omar_met'; }},
  {name: 'an fx sets an engine flag', code: 'FX', mutate: f => { find(f, 'marin_fish').ch[0].fx.flag = 'mia_run_any'; }},
  {name: 'a foreign word the list carries (chica)', code: 'LANG', mutate: f => cap(f, 'omar_tea', 'Omar calls the waitress chica.')},
  {name: 'a foreign word the list carries (senhor)', code: 'LANG', mutate: f => cap(f, 'omar_tea', 'Omar says senhor and smiles.')},
  {name: 'caption over 90', code: 'LEN', mutate: f => cap(f, 'omar_tea', 'Omar pours the tea and tells you about every single ship in the harbour, one at a time, very slowly.')},
  {name: 'caption over 80', code: 'LENWARN', mutate: f => cap(f, 'omar_tea', 'Omar pours the tea and tells you about every ship in the harbour, slowly, one by one.')},
  {name: 'bad casting', code: 'CAST', mutate: f => { people(f, 'kel').noa.cast.design = 'x'; }},
  {name: 'one-casting person without a pronoun', code: 'CAST', mutate: f => { delete people(f, 'kel').omar.g; }},
  {name: 'photo panel without a shot', code: 'SHOT', mutate: f => { delete find(f, 'omar_tea').scene[0].shot; }},
  {name: 'shot too long', code: 'SHOTLEN', mutate: f => { find(f, 'omar_tea').scene[0].shot = 'Omar pours two cups of tea at a cafe table in the evening while the boats come in and the lanterns are lit one by one along the water and a dog sleeps under the next table.'; }},
  {name: 'a word not in English or the safe list', code: 'LANG', mutate: f => cap(f, 'omar_tea', 'Omar says zorblat and smiles.')},
  {name: 'over the picture budget', code: 'BUDGET', mutate: f => { f['tour.json'].budget.town = 10; }},
  {name: 'two pictures under one key', code: 'COLLIDE', mutate: f => { kel(f).ev.quay.day = 'The quay on a race day.'; }},
  {name: 'refs file missing', code: 'REFS', mutate: f => { people(f, 'mia').marin.refs.w[1] = 'refs/marin-gone.jpg'; }},
  {name: 'a part with three choices', code: 'PART', also: ['PARTWARN'], mutate: f => { find(f, 'noa_recuse').ch = [{t: 'One'}, {t: 'Two'}, {t: 'Three'}]; }},
  {name: 'tk takes numbers by person', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {tk: {noa: 'high'}}; }},
  {name: 'leakd takes true, false or a person', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {leakd: 5}; }},
  {name: 'rr is two rivals', code: 'WHEN', mutate: f => { find(f, 'vela_title').when.rr = ['vela']; }},
  {name: 'rr read before the race', code: 'RESULT', mutate: f => { find(f, 'omar_tea').when = {rr: ['vela', 'you']}; }},
  {name: 'debt takes a number, "favour" or "clear"', code: 'FX', mutate: f => { find(f, 'omar_tea').ch[0].fx.debt = {bram: 'all'}; }},
  {name: 'a cue to the End of the Dock from a beat that does not fill !enddock', code: 'ENDDOCK', mutate: f => { find(f, 'omar_tea').ch[0].fx.cue = 'enddock'; }},
  {name: 'a postcard that reads the sender\'s meters', code: 'LATER', mutate: f => { find(f, 'noa_t_postcard').when = {b: 30}; }},
  {name: 'a town text on a leg before its town', code: 'LATER', also: ['FLAGREAD'], mutate: f => { find(f, 'noa_t_postcard').leg = 'L0'; }},
  {name: 'seam on someone who is not a tour person', code: 'SHAPE', mutate: f => { f['mia/lines/marin.json'].seam = {grid: [{x: 'Marin waves.'}]}; }},
  {name: 'a seam grid whose last caption has a when', code: 'SHAPE', mutate: f => { f['tr/lines/vela.json'].seam.grid[1].when = {sp: 10}; }},
  {name: 'four press questions', code: 'SHAPE', mutate: f => { const q = f['tr/lines/vela.json'].seam.press; for (let i = 2; i <= 4; i++) q.push({...q[0], id: `vela_press_${i}`}); }},
  {name: 'a raw pronoun in a seam caption about a two-casting person', code: 'PRONOUN', mutate: f => { f['tr/lines/vela.json'].seam.scrum[0].x = 'She takes the first question.'; }},
  {name: 'a seam caption over 90', code: 'LEN', mutate: f => { f['tr/lines/vela.json'].seam.scrum[0].x = 'Vela takes the first question and the second and the third and then every other question in the room.'; }},
  {name: 'a result read in the grid caption', code: 'RESULT', mutate: f => { f['tr/lines/vela.json'].seam.grid[0].when = {res: {band: 'win'}}; }},
  {name: 'a seam luck heart with no other choice', code: 'NOHEART', mutate: f => { f['tr/lines/vela.json'].seam.luck.ch.pop(); }},
  {name: 'an unknown effect in a press answer', code: 'FX', mutate: f => { f['tr/lines/vela.json'].seam.press[0].ch[0].fx.teleport = 1; }},
  {name: 'the player\'s name in a seam caption', code: 'CRIMEME', mutate: f => { f['tr/lines/vela.json'].seam.scrum[0].x = '{me} takes the first question.'; }},
  {name: 'refs with a body render', code: 'REFS', mutate: f => { people(f, 'mia').marin.refs.w.push('refs/marin-body.jpg'); }},
  {name: 'a tr person with neither tour nor trav', code: 'PRESENCE', mutate: f => { delete people(f, 'tr').teo.tour; }},
  {name: 'a raw pronoun in a two-casting person\'s own people.json entry', code: 'PRONOUN', mutate: f => { people(f, 'kel').noa.v = 'Dry, careful; his jokes land late.'; }},
  {name: 'a raw pronoun in a two-casting person\'s know', code: 'PRONOUN', mutate: f => { people(f, 'kel').noa.know[0] = 'She grew up on the quay.'; }},
  {name: 'wear.byLeg names no outfit', code: 'WEAR', mutate: f => { people(f, 'tr').vela.wear.byLeg = {R1: 'cover'}; }},
  {name: 'wear.byLeg names no leg', code: 'WEAR', mutate: f => { Object.assign(people(f, 'tr').vela.wear, {cover: 'a closed black jacket', byLeg: {R7: 'cover'}}); }},
  {name: 'a panel\'s wear names someone not in who', code: 'WEAR', mutate: f => { Object.assign(people(f, 'tr').vela.wear, {cover: 'a closed black jacket'}); find(f, 'omar_tea').scene[0].wear = {vela: 'cover'}; }},
  // Added 1 Dec 2026 (fix round).
  {name: 'five choices that can all show', code: 'SHAPE', mutate: f => { find(f, 'omar_tea').ch = ['A', 'B', 'C', 'D', 'E'].map(t => ({t, fx: {}})); }},
  {name: 'nine written choices', code: 'SHAPE', mutate: f => { find(f, 'omar_tea').ch = [...Array(9)].map((_, i) => ({t: 'Choice ' + i, need: {flag: i % 2 ? 'kel_teo_help' : 'kel_bram_way'}, fx: {}})); }},
  {name: 'walk outside endings.wait', code: 'SHAPE', mutate: f => { find(f, 'omar_tea').ch[0].walk = true; }},
  {name: 'a wait choice with two of walk, turn, alone', code: 'SHAPE', mutate: f => { f['tr/endings.json'].wait.ch[0].turn = true; }},
  {name: 'a ♥ choice in endings.wait', code: 'LIMIT', also: ['NOHEART', 'SHAPE'], mutate: f => { f['tr/endings.json'].wait.ch[0].heart = true; }},
  {name: 'a kiss panel in endings.alone', code: 'LIMIT', also: ['SHAPE', 'NOHEART'], mutate: f => { f['tr/endings.json'].alone[1].scene.push({kind: 'kiss', who: [['vela', 'up']], cap: 'A kiss.'}); }},
  {name: 'the last alone beat with a when', code: 'VAR', mutate: f => { f['tr/endings.json'].alone[1].when = {champ: false}; }},
  {name: 'side written as its flag', code: 'FX', also: ['REF'], mutate: f => { find(f, 'omar_tea').ch[0].fx.side = 'tr_side_boyd'; }},
  {name: 'side condition not a side', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {side: 'boss'}; }},
  {name: 'sold takes ski or bay7', code: 'FX', mutate: f => { find(f, 'omar_tea').ch[0].fx.sold = 'boat'; }},
  {name: 'leak takes true, told or heaviest', code: 'FX', mutate: f => { find(f, 'marin_told').ch[1].fx.leak = 'all'; }},
  {name: 'a schedule row dressed in an outfit the person does not have', code: 'WEAR', mutate: f => { people(f, 'mia').marin.sched[1][3] = {wear: 'tux'}; }},
  {name: 'a press variant without when', code: 'SHAPE', mutate: f => { f['tr/lines/vela.json'].seam = {press: [{id: 'vela_q1', say: [['vela', 'Ready?']], ch: [{t: 'Yes', fx: {}}], v: [{say: [['vela', 'Ready now?']]}]}]}; }},
  {name: 'refs keyed by a casting the person does not have', code: 'REFS', mutate: f => { people(f, 'kel').bram.refs = {w: ['refs/marin-face.jpg']}; }},
  {name: 'refs keyed other than m or w', code: 'REFS', mutate: f => { people(f, 'mia').marin.refs = {x: ['refs/marin-face.jpg']}; }},
  {name: 'four refs for one casting', code: 'REFS', mutate: f => { people(f, 'mia').marin.refs.m = ['refs/marin-face.jpg', 'refs/marin-34.jpg', 'refs/marin-face.jpg', 'refs/marin-34.jpg']; }},
  {name: 'refs outside refs/', code: 'REFS', mutate: f => { people(f, 'mia').marin.refs = ['good/tour.json.jpg']; }},
  // Added 1 Dec 2026: needs about different people do not clash; the throw band's own fields; seam press ids and then;
  // dates and vgate; a word with an apostrophe.
  {name: 'host b 50 and a part\'s bx 49 about someone else both show (4 choices)', code: 'PART', mutate: f => { find(f, 'vela_meet').ch[0].need = {b: 50}; find(f, 'noa_recuse').ch = [{t: 'Thank Noa', need: {bx: 49}}, {t: 'Say nothing to Noa'}]; }},
  {name: 'band vs a person who is not a rival', code: 'FX', mutate: f => { find(f, 'marin_fish').ch[0].fx.band = {lo: 2, hi: 5, moto: 2, fee: 20000, vs: 'noa'}; }},
  {name: 'band lo above hi', code: 'FX', mutate: f => { find(f, 'marin_fish').ch[0].fx.band = {lo: 6, hi: 5, moto: 2, fee: 20000}; }},
  {name: 'band hi past 12', code: 'FX', mutate: f => { find(f, 'marin_fish').ch[0].fx.band = {lo: 2, hi: 13, moto: 2, fee: 20000}; }},
  {name: 'band lo not a whole number', code: 'FX', mutate: f => { find(f, 'marin_fish').ch[0].fx.band = {lo: 1.5, hi: 5, moto: 2, fee: 20000}; }},
  {name: 'band moto 0', code: 'FX', mutate: f => { find(f, 'marin_fish').ch[0].fx.band = {lo: 2, hi: 5, moto: 0, fee: 20000}; }},
  {name: 'a press id that is a beat\'s id', code: 'DUPID', mutate: f => { f['tr/lines/vela.json'].seam.press[0].id = 'vela_meet'; }},
  {name: 'then on a press choice', code: 'SHAPE', mutate: f => { f['tr/lines/vela.json'].seam.press[0].ch[0].then = [{kind: 'black', cap: 'Later.'}]; }},
  {name: 'then on a luck choice\'s win', code: 'SHAPE', mutate: f => { f['tr/lines/vela.json'].seam.luck.ch[1].win = {then: [{kind: 'black', cap: 'Later.'}]}; }},
  {name: 'dates takes whole numbers by person', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {dates: {noa: 'many'}}; }},
  {name: 'chats takes whole numbers by person', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {chats: {omar: 0}}; }},
  {name: 'chats names nobody', code: 'REF', mutate: f => { find(f, 'omar_tea').when = {chats: {ghost: 1}}; }},
  {name: 'part names no part in rules.parts', code: 'REF', mutate: f => { find(f, 'omar_tea').when = {part: 'warpdrive'}; }},
  {name: 'nopart names no part in rules.parts', code: 'REF', mutate: f => { find(f, 'omar_tea').when = {nopart: ['pump', 'warpdrive']}; }},
  {name: 'impound takes true or false', code: 'WHEN', mutate: f => { find(f, 'omar_tea').when = {impound: 1}; }},
  {name: 'vgate on a beat with no var group', code: 'VAR', mutate: f => { find(f, 'omar_tea').vgate = {st: 0}; }},
  {name: 'two vgates in one var group', code: 'VAR', mutate: f => { for (const b of f['kel/lines/bram.json'].beats) if (b.var === 'kel_res') b.vgate = {st: b.id === 'kel_res_any' ? 1 : 0}; }},
  {name: 'an unknown condition in a vgate', code: 'WHEN', mutate: f => { for (const b of f['kel/lines/bram.json'].beats) if (b.var === 'kel_res') b.vgate = {moonphase: 1}; }},
  {name: 'a word with an apostrophe no list carries', code: 'LANG', mutate: f => cap(f, 'omar_tea', 'Omar says the nor\'wester is coming.')},  // Shows (city.json shows, tour.json rules.music.shows).
  {name: 'a show id without its pack prefix', code: 'ID', mutate: f => { kel(f).shows.strand = kel(f).shows.kel_strand_fire; }},
  {name: 'a tr label show without tr_', code: 'ID', mutate: f => { const m = f['tour.json'].rules.music.shows; m.label_night = m.tr_label_night; }},
  {name: 'a show id that is a beat\'s id', code: 'DUPID', mutate: f => { kel(f).shows.kel_duel = kel(f).shows.kel_strand_fire; }},
  {name: 'a show at a place the pack does not have', code: 'REF', mutate: f => { kel(f).shows.kel_strand_fire.at = 'lighthouse'; }},
  {name: 'a town show at another pack\'s place', code: 'REF', mutate: f => { kel(f).shows.kel_strand_fire.at = 'mia:club'; }},
  {name: 'show pay lo above hi', code: 'SHAPE', mutate: f => { kel(f).shows.kel_strand_fire.pay = [900, 200]; }},
  {name: 'show pay not whole dollars', code: 'SHAPE', mutate: f => { kel(f).shows.kel_strand_fire.pay = [200.5, 900]; }},
  {name: 'show pay one number', code: 'SHAPE', mutate: f => { kel(f).shows.kel_strand_fire.pay = 500; }},
  {name: 'show window not positive', code: 'SHAPE', mutate: f => { kel(f).shows.kel_strand_fire.window = 0; }},
  {name: 'show wmod ms not a number', code: 'SHAPE', mutate: f => { f['mia/city.json'].shows.mia_club_set.wmod[0].ms = 'more'; }},
  {name: 'show wmod with an unknown key', code: 'SHAPE', mutate: f => { f['mia/city.json'].shows.mia_club_set.wmod[0].until = 'R2'; }},
  {name: 'show wmod with an unknown condition', code: 'WHEN', mutate: f => { f['mia/city.json'].shows.mia_club_set.wmod[0].when = {moonphase: 1}; }},
  {name: 'a show with an unknown key', code: 'SHAPE', mutate: f => { kel(f).shows.kel_strand_fire.encore = true; }},
  {name: 'a show without miss', code: 'SHAPE', mutate: f => { delete kel(f).shows.kel_strand_fire.miss; }},
  {name: 'an unknown effect in a show grade', code: 'FX', mutate: f => { kel(f).shows.kel_strand_fire.ok.teleport = 1; }},
  {name: 'heat in a crime:false town\'s show', code: 'CRIMEFREE', mutate: f => { kel(f).shows.kel_strand_fire.miss.heat = 2; }},
  {name: 'a bet in a crime:false town\'s show', code: 'CRIMEFREE', mutate: f => { kel(f).shows.kel_strand_fire.great.bet = {stake: 100, on: 'win'}; }},
  {name: 'a crime word in a crime:false town\'s show label', code: 'CRIMEFREE', mutate: f => { kel(f).shows.kel_strand_fire.label = 'Play for the smugglers'; }},
  {name: 'a crime word in a crime:false town\'s show log', code: 'CRIMEFREE', mutate: f => { kel(f).shows.kel_strand_fire.great.log = 'The smugglers sang along.'; }},
  {name: 'a show label over 90 characters', code: 'LEN', mutate: f => { kel(f).shows.kel_strand_fire.label = 'Play by the fires on the strand for the boats and the town and the whole long night until it is light'; }},
  {name: 'a show label word no list carries', code: 'LANG', mutate: f => { kel(f).shows.kel_strand_fire.label = 'Play the zorblat set'; }},
  {name: 'a show label with an unknown token', code: 'TOKEN', mutate: f => { f['tour.json'].rules.music.shows.tr_label_night.label = 'Play the {venue}'; }},
  {name: 'a show fx naming no show', code: 'REF', mutate: f => { find(f, 'omar_tea').ch[1].fx.show = 'kel_nothing'; }},
  {name: 'a show fx that is not an id', code: 'FX', mutate: f => { find(f, 'omar_tea').ch[1].fx.show = 3; }},
  // Phase B: 15 branch, district, gate, enc and ends rules.
  {name: 'Miami districts missing the seven blueprint ids', code: 'DISTRICT', mutate: f => {
    const m = f['mia/city.json'];
    for (const pl of Object.values(m.places)) pl.district = 'basin';
    m.districts = {basin: {n: 'Basin', risk: 0, crowd: {m: 'Morning.', a: 'Afternoon.', e: 'Evening.', n: 'Night.'}}};
  }},
  {name: 'a door on a district holding a stay or pits place', code: 'DGATE', mutate: f => {
    const k = kel(f);
    for (const p of ['quay', 'hotel', 'cafe', 'yard']) k.places[p].district = 'harbour';
    for (const p of ['bar', 'strand']) k.places[p].district = 'night';
    k.districts = {
      harbour: {n: 'Harbour', risk: 0, crowd: {m: 'Morning.', a: 'Afternoon.', e: 'Evening.', n: 'Night.'}, gate: {open: [{faction: 'indie'}, {fol: 1000}], why: 'On the list.'}},
      night: {n: 'Strand', risk: 0, crowd: {m: 'Morning.', a: 'Afternoon.', e: 'Evening.', n: 'Night.'}},
    };
  }},
  {name: 'a door shut at every slot for a lane with no way in', code: 'DREACH', mutate: f => {
    const k = kel(f);
    for (const p of ['quay', 'hotel', 'cafe', 'yard']) k.places[p].district = 'harbour';
    for (const p of ['bar', 'strand']) k.places[p].district = 'night';
    k.districts = {
      harbour: {n: 'Harbour', risk: 0, crowd: {m: 'Morning.', a: 'Afternoon.', e: 'Evening.', n: 'Night.'}},
      night: {n: 'Strand', risk: 0, crowd: {m: 'Morning.', a: 'Afternoon.', e: 'Evening.', n: 'Night.'}, gate: {open: [{faction: 'vos'}], why: 'Not on the list.'}},
    };
  }},
  {name: 'unknown gate id in rules.branch.gates', code: 'GATES', mutate: f => {
    f['tour.json'].rules.branch = {on: true, gates: {g9: {from: 'L0', to: 'L0', routes: ['a']}}};
  }},
  {name: 'route condition naming an undeclared gate', code: 'ROUTE', mutate: f => {
    find(f, 'omar_tea').when = {route: 'g1:nope'};
  }},
  {name: 'declared gate route never set by data or engine', code: 'ROUTESET', mutate: f => {
    f['tour.json'].rules.branch = {on: true, gates: {g1: {from: 'L0', to: 'L0', routes: ['vos']}}};
  }},
  {name: 'declared gate route never read and with no then panels', code: 'ROUTELEAD', mutate: f => {
    f['tour.json'].rules.branch = {on: true, gates: {g2: {from: 'R1', to: 'R1', routes: ['leverage'], decide: {leg: 'R1', wd: 2, slot: 'n', at: 'quay'}}}};
    find(f, 'omar_tea').ch[0].fx.route = {g2: 'leverage'};
  }},
  {name: 'story seam refuted for other lanes', code: 'STRAND', mutate: f => {
    find(f, 'kel_log').when = {faction: 'vos'};
  }},
  {name: 'queue enc not in BRANCH_ENGINE.queues', code: 'UNREACH', mutate: f => {
    f['kel/lines/omar.json'].enc = [{id: 'enc_kel_orphan', on: 'queue', title: 'Orphan', panels: [{card: true, cap: 'Nothing queues this.'}]}];
  }},
  {name: 'slot enc colliding with a story seam', code: 'GATESLOT', mutate: f => {
    f['kel/lines/omar.json'].enc = [{id: 'enc_kel_slot', on: 'slot', leg: 'R1', wd: 1, slot: 'm', at: 'quay', title: 'Late', panels: [{card: true, cap: 'Busy slot.'}]}];
  }},
  {name: 'enc id without enc_ prefix', code: 'ENC', mutate: f => {
    f['kel/lines/omar.json'].enc = [{id: 'bad_prefix', on: 'pre', leg: 'R1', title: 'Bad', panels: [{card: true, cap: 'Wrong name.'}]}];
  }},
  {name: 'enc panel carrying a shot', code: 'ENCPIC', mutate: f => {
    f['kel/lines/omar.json'].enc = [{id: 'enc_kel_pic', on: 'pre', leg: 'R1', title: 'Photo', panels: [{shot: 'Omar by a boat.', cap: 'No shots here.'}]}];
  }},
  {name: 'walk enc where owner has no matching schedule row', code: 'ENCREACH', mutate: f => {
    f['kel/lines/omar.json'].enc = [{id: 'enc_kel_miss', on: 'walk', leg: 'R1', at: 'strand', slot: 'm', title: 'Empty', panels: [{card: true, cap: 'Omar is never at the strand.'}]}];
  }},
  {name: 'ends missing required families and subs', code: 'ENDS', mutate: f => {
    f['tr/endings.json'].ends = {crown: {n: 'Crown'}};
  }},
  {name: 'unflagging a gate mirror flag', code: 'GATEFLAG', mutate: f => {
    find(f, 'omar_tea').ch[0].fx.unflag = 'br_g1_vos';
  }},
];
