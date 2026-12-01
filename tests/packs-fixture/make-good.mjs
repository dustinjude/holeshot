// Writes good/ and refs/ (the checker's valid fixture). good/ is committed; edit this and rerun it, then node tests/packs-fixture/run.mjs.
import {mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'good');
rmSync(OUT, {recursive: true, force: true});
const files = {};
const put = (rel, v) => { files[rel] = v; };

const BANK = ['Morning. The water looks good today.', 'You again. Good.', 'Sit down a minute.', 'The wind is up. Careful out there.',
  'I saw your laps. Not bad.', 'Coffee is on the table.', 'Busy day. Make it quick.', 'There you are.', 'Long week, this one.',
  'Back already?', 'Not now. Come back later.', 'Fine. Talk.', 'The buoys moved again.', 'Good to see you.', 'Say it plainly.'];
let bi = 0;
const take = n => Array.from({length: n}, () => BANK[bi++ % BANK.length]);
const greet = () => Object.fromEntries(['-1', '0', '1', '2', '3'].map(st => [st, Object.fromEntries(['up', 'flat', 'down', 'cold'].map(m => [m, take(st === '3' && (m === 'up' || m === 'flat') ? 5 : 3)]))]));
const pools = keys => Object.fromEntries(keys.map(k => [k, {up: ['Good. Keep going.'], flat: ['Hm. Go on.'], down: ['Not today.']}]));
const race = () => ({win: ['You won it. Drinks are on the yard.'], pod: ['A podium. Good work.'], pts: ['Points. Next week, more.'],
  back: ['Bad day. It happens.'], dnf: ['Which part broke?'], crash: ['Are you hurt? Sit down.']});
const chats = (id, where) => [
  {id: `${id}_c_work`, ask: 'Ask about the work', line: 'Long hours, honest pay. That is the work.', opts: [{t: 'Listen', fx: {b: 2}}]},
  {id: `${id}_c_past`, ask: 'Ask about the old days', line: 'Another time. Ask me when we know each other.', opts: [{t: 'Fair enough', fx: {t: 2}}]},
  {id: `${id}_c_you`, ask: 'Ask about your season', line: 'You ride well. You talk too much.', opts: [{t: 'Laugh', fx: {b: 1}}]},
  {id: `${id}_c_back`, st: -1, ask: 'Say sorry', line: 'Sorry is a start. Not the end.', opts: [{t: 'Mean it', fx: {t: 5}}]}];
const epi = (n = 1) => Array.from({length: n}, (_, i) => ({x: ['A postcard from the harbor.', 'A text at Christmas.', 'A photo on the wall.', 'A number on a napkin.', 'A seat saved at the final.'][i],
  card: {pic: 'trophy', lines: ['The season ended.', 'Some things stayed.']}}));
const base = (id, rom) => ({greet: greet(), chats: chats(id), react: pools(rom ? ['listen', 'joke', 'flirt'] : ['listen', 'joke']), race: race(), epi: epi()});
const P = (bg, who, shot, more = {}) => ({bg, who, shot, ...more});

// ---------- tour.json ----------
const SETS = ['gate', 'plane', 'crewmotel', 'teamhotel', 'niceplace', 'hallway', 'hauler', 'box', 'truckcab', 'meeting', 'techbay', 'pontoon', 'medtent'];
put('tour.json', {
  v: 1, epoch: '2026-11-01',
  slots: [['m', 'Morning', 8], ['a', 'Afternoon', 13], ['e', 'Evening', 18], ['n', 'Night', 22]],
  legs: [
    {id: 'L0', c: 'mia', from: '2026-11-01', days: 5, kind: 'home', week: 'miami', depart: {wd: 5, slot: 'a'}, next: 'R1', gap: 'Seventeen days.'},
    {id: 'R1', c: 'kel', from: '2026-11-23', days: 7, kind: 'race', stop: 0, week: 'std', heat: 'none', freight: 5200, rental: 3400,
      lodge: ['crewmotel', 'teamhotel', 'niceplace'], gap: 'Three weeks.', crew: ['marin'], next: 'L2'},
    // Back in Miami after Kelso: a town's postcard text (noa_t_postcard) arrives here, after Kelso's pack is gone.
    {id: 'L2', c: 'mia', from: '2026-12-21', days: 5, kind: 'home', week: 'miami'}],
  weeks: {
    std: {'1m': '!arrive', '1a': 'ride', '2m': 'dawn', '3a': '!turn', '4a': '!duel', '4n': '!twist', '5m': 'meeting', '5a': 'quali', '5e': 'hosp',
      '5n': '!set', '6m': 'pre', '6a': 'moto1', '6e': 'press', '7m': 'morning', '7a': 'moto2', '7e': '!resolve'},
    miami: {'1m': '!arrive', '1a': 'bay7', '2m': '!hap', '5a': 'depart'}},
  roles: ['stay', 'pits', 'eat', 'bar', 'beach', 'water', 'work', 'party'],
  lodging: {crewmotel: {night: 90, en: 50, leak: 0}, teamhotel: {night: 220, en: 60, leak: 0.2}, niceplace: {night: 450, en: 70}, home: {night: 0, en: 70}},
  rules: {purse: {std: [6000, 4200, 3200, 2400, 1900, 1600, 1300, 1100, 900, 700, 550, 400], motoWin: 500},
    costs: {bay7: 950, living: 200, entry: 450}, start: {cash: 6200, fol: 2400, spm: 50}, edgeCap: 0.02, capMode: 'sum',
    bet: {stake: 10000, odds: {top3: [1.2, 3], win: [2, 12]}, cap: 40000}, band: {fee: [10000, 40000], miss: 1.5},
    parts: {pump: {launch: 0.005}, grate: {wear: 0.75}}, sponsors: {vos: {sign: 15000, round: 2500}},
    music: {shows: {tr_label_night: {label: 'Play the label night', at: '@bar', pay: [1500, 4000], great: {mrep: 4, fol: 2000}, ok: {mrep: 1}, miss: {mrep: -2}}}}},
  sets: SETS,
  budget: {tr: 900, mia: 950, town: 230, hav: 260},
  look: {place: 'Photograph, natural light, salt haze.', portrait: 'Portrait photograph, soft daylight.', cut: 'Cinematic still, natural light.',
    eyes: 'The camera is the viewer: nobody stands where it is.', guard: 'Everyone is an invented adult, fully clothed. No logos or readable text.'},
  crimeTags: ['throw', 'throwreview', 'run', 'desc', 'heat', 'case', 'raid', 'pinched'],
  en: ['holeshot', 'moto', 'sponsons', 'Christmas'],
  ban: {gta: ['Grand Theft Auto', 'GTA', 'Vice City', 'Leonida'], prompt: ['sexy', 'sultry', 'seductive', 'lingerie', 'nude', 'bikini close-up', 'blood', 'gore'],
    agency: ['Coast Guard', 'FWC', 'CBP', 'DEA'], crime: ['cocaine', 'kilo', 'smuggle'], endear: ['mijo', 'mija', 'papi', 'mami', 'bro', 'sis'],
    deny: ['Red Bull']}});

// ---------- tr ----------
const setText = id => ({n: id === 'box' ? 'the box' : `the ${id}`, p: `An empty ${id} in daylight, nobody in focus.`, pn: `The same ${id} at night under work lights.`});
put('tr/sets.json', Object.fromEntries(SETS.map(s => [s, s === 'box' ? {...setText(s), v: {storm: 'The box with rain blowing across the doors.'}} : setText(s)])));
put('tr/inserts.json', {trophy: {p: 'A small silver trophy on a crate.'}, door: {p: 'A hand on a door frame, the hallway light behind.'},
  burner: {p: 'A phone face down on a table, buzzing.'}, coffees: {p: 'Two coffees on a railing at dawn.'}});
// tech.md 2.9: pools by source, each pool a band or a conduct tag (C0's tr/press.json has the same shape).
put('tr/press.json', {site: {win: ['{me} takes the {trophy}.'], pod: ['{me} on the box in {town}.'], throw: ['Number {mynum} under review after the moto.']},
  town: {win: ['{town} cheers for {me}.'], crash: ['A hard fall for {me} in {town}.']}, tide: {kiss: ['A kiss on the pontoon, and the paddock talks.']}});
put('tr/wakeline.json', [{id: 'tr_wake_r1', leg: 'R1', ev: 'post', scene: [P('crewmotel', [['cruz', 'flat']], 'Cruz talks to a small camera in a motel room at night.', {cap: 'Cruz looks into the camera and shrugs.'})]}]);
put('tr/endings.json', {dock: [P('pontoon', [], 'An empty start pontoon at dusk, the lake calm.', {cap: 'The end of the dock.'})],
  noche: [{id: 'tr_noche', scene: [P('casa', [], 'A long table set for dinner under string lights.', {cap: 'Christmas Eve.'})]}],
  next: [{id: 'tr_next_one', text: 'New season. Same plate?'}],
  // After the waiting person's dock panels: walk out to them, turn back to the next claim, or keep your own company.
  wait: {scene: [P('pontoon', [], 'The far end of the start pontoon at dusk, one figure waiting.', {cap: 'Someone is waiting at the end.'})],
    ch: [{t: 'Walk out to them', walk: true}, {t: 'Turn back', turn: true}, {t: 'Keep your own company', alone: true}]},
  // Nobody waiting, or the alone choice: the first whose when holds, the last with none.
  alone: [{id: 'tr_alone_champ', when: {champ: true}, scene: [P('pontoon', [], 'A trophy on the empty pontoon at dusk.', {cap: 'The trophy keeps you company.'})]},
    {id: 'tr_alone_any', scene: [P('pontoon', [], 'An empty pontoon at dusk, the lake calm.', {cap: 'Just the lake.'})], fx: {flag: 'tr_alone'}}]});
// the endings panel names casa, a Miami place: give it as mia:casa
files['tr/endings.json'].noche[0].scene[0].bg = 'mia:casa';
// noche reads the alone ending's flag (set in endings.alone, which plays first).
files['tr/endings.json'].noche[0].scene[0].v = [{when: {flag: 'tr_alone'}, cap: 'Christmas Eve, a seat kept for you.'}];
put('tr/people.json', {
  vela: {n: 'Vela', full: 'Vela Duran', age: 29, rom: 1, cast: {design: 'w', both: true}, tour: true, ri: 10,
    style: 'volatile', dz: 'thrill', tones: {love: ['bold', 'wild'], hate: ['sweet']}, sp0: 5,
    role: 'works team rider and the defending sea champion', v: 'Few words, precise, dry.', know: ['Learned on a borrowed ski.', 'The back is failing.', 'Wants a school.'],
    cold: 'Polite contempt.', mood: {up: 'Amused.', flat: 'Watchful.', down: 'Tired.', cold: 'Silent.'},
    look: {m: 'lean, close-cropped fair hair, grey eyes, a thin scar on the chin', w: 'lean, short fair hair, grey eyes, a thin scar on the chin'},
    wear: {usual: 'a navy blazer over a plain white tee', race: 'a silver race suit with blank panels'},
    gear: 'A silver and petrol race suit with blank panels and a white helmet.', ski: 'A silver race ski with petrol trim and the number 11.',
    sched: [['meeting', 8, 12, {leg: 'road', wd: [5]}], ['@pits', 8, 18, {leg: 'road', wd: [5, 6, 7]}], ['@beach', 13, 17, {leg: 'road', wd: [1, 2, 3, 4]}], ['teamhotel', 18, 24, {leg: 'road'}]]},
  cruz: {n: 'Cruz', full: 'Cruz Ortega', age: 41, g: 'he', rom: 0, trav: true, dz: 'proud', role: 'crew chief', v: 'Short, warm, practical.',
    know: ['Grew up in a boatyard.', 'Owes money.', 'Wants a shop.'], cold: 'Quiet.', mood: {up: 'Grinning.', flat: 'Busy.', down: 'Worried.', cold: 'Flat.'},
    look: 'broad shoulders, brown skin, a grey beard, oil on the hands', wear: {usual: 'a work shirt and shorts'},
    sched: [['box', 7, 20, {leg: 'abroad'}], ['@shop', 7, 20, {}], ['crewmotel', 20, 24, {}]]},
  teo: {n: 'Teo', full: 'Teo Barros', age: 50, g: 'he', rom: 0, tour: true, dz: 'cold', role: 'freight forwarder', v: 'Warm and sorry and always prepared.',
    know: ['Ships everyone.', 'Works for the book.', 'Keeps a list.'], cold: 'Smiles anyway.', mood: {up: 'Charming.', flat: 'Polite.', down: 'Patient.', cold: 'Smooth.'},
    look: 'a neat grey beard, olive skin, rimless glasses', wear: {usual: 'a linen suit with no tie'},
    sched: [['teamhotel', 18, 24, {leg: 'road'}], ['@pits', 8, 18, {leg: 'road'}]]}});
const vela = base('vela', true);
// The race seams' text (race.js plays it over the seam's own picture).
vela.seam = {grid: [{x: 'Vela does not look across.', when: {grudge: {vela: 5}}}, {x: 'Vela checks the lanyard twice.'}],
  scrum: [{x: 'Vela takes the first question.'}],
  press: [{id: 'vela_press_1', say: [['vela', 'Ask me about the water.']], ch: [{t: 'The water was fair', fx: {respect: {vela: 1}}}, {t: 'Ask about the last lap', fx: {}}]}],
  luck: {when: {sp: 40}, say: [['vela', 'For luck?']], ch: [{t: 'For luck', heart: true, fx: {sp: 3}}, {t: 'Not here', fx: {}}]}};
const dark = {id: 'vela_dark', leg: 'R1', wd: 6, slot: 'n', at: 'teamhotel', arc: 'dark', label: 'The hotel bar',
  scene: [P('teamhotel', [['vela', 'down']], 'Vela alone at a hotel table at night, an ice pack on the lower back.', {cap: 'Vela does not look up.'})],
  ch: [{t: 'Sit with Vela', fx: {b: 3}}, {t: 'Leave it', fx: {}}]};
const gesture = {id: 'vela_title', leg: 'R1', wd: 7, slot: 'n', at: 'teamhotel', arc: 'gesture', limit: 'night', label: 'The hallway',
  when: {romnx: 2, luckk: ['vela', null]},
  scene: [P('hallway', [['vela', 'up']], 'Vela leans in a hotel hallway at night, a key card in one hand.', {say: [['vela', 'You rode for the title. Not for me. Good.']]})],
  ch: [{t: 'Lean in', heart: true, tone: 'bold', fx: {sp: 10, rom: 2},
    then: [{kind: 'kiss', who: [['vela', 'up']], cap: 'Close.'}, {kind: 'insert', insert: 'door', night: true, cap: 'The door closes.'},
      {kind: 'black', cap: 'Later.'}, {kind: 'morning', who: [['vela', 'flat']], cap: 'Two coffees. Vela is already dressed.'}]},
    {t: 'Say good night', fx: {b: 2}}]};
vela.beats = [
  {id: 'vela_meet', leg: 'R1', wd: 5, slot: 'm', fixed: true, at: 'meeting', title: 'The riders’ meeting',
    scene: [P('meeting', [['vela', 'cold']], 'Vela stands at the back of a riders’ tent in the morning, arms folded.', {say: [['vela', 'You rode a lake to fourth in the world. Interesting.']]})],
    ch: [{t: 'Fourth. And you?', tone: 'bold', fx: {grudge: {vela: 2}, respect: {vela: 2}}}, {t: 'Say nothing', fx: {respect: {vela: 1}}}]},
  {id: 'vela_pools', leg: 'R1', wd: 6, slot: 'e', at: '@pits', label: 'The press scrum',
    scene: [P('@pits', [['vela', 'flat']], 'Vela at the paddock rail in the evening, a microphone pushed toward the camera.', {cap: 'Vela calls the course a swimming pool.'})],
    ch: [{t: 'See you in the deep end', fx: {grudge: {vela: 4}, fol: 500}}, {t: 'Ask me after moto 2', fx: {respect: {vela: 2}}}]},
  dark, gesture];
vela.leak = {
  confront: [{id: 'vela_leak_confront', scene: [P('teamhotel', [['vela', 'cold']], 'Vela in a hotel lobby, phone held up toward the camera.', {say: [['vela', 'Explain this.']]})],
    ch: [{t: 'Confess', fx: {reveal: true}}, {t: 'Lie', fx: {lie: 1}}, {t: 'Walk out', fx: {b: -5}}]}],
  confess: [P('teamhotel', [['vela', 'down']], 'Vela sits on the arm of a lobby chair, looking away.', {cap: 'A long silence.'})],
  lie: {ok: [P('teamhotel', [['vela', 'flat']], 'Vela nods once in the lobby, unconvinced.', {cap: 'For now.'})], fail: [P('teamhotel', [['vela', 'cold']], 'Vela turns away toward the lifts.', {cap: 'Vela walks.'})]},
  blame: [P('teamhotel', [['vela', 'down']], 'Vela rubs the bridge of the nose in the lobby.', {cap: 'A moment. Fine.'})],
  walk: [P('teamhotel', [['vela', 'cold']], 'An empty lobby chair, a cup left on the table.', {cap: 'Gone.'})]};
vela.dock = [P('kel:quay', [['vela', 'up']], 'Vela at the end of a stone quay at dusk, smiling.', {cap: 'Two plates on one wall.'})];
vela.dates = [{id: 'vela_d_cafe', plan: 'kel_cafe', when: {c: 'kel'}, scene: [P('kel:cafe', [['vela', 'up']], 'Vela at a harbour cafe table under lanterns, evening, half a smile.', {cap: 'Vela picked the table.'})],
  ch: [{t: 'Order for two', tone: 'bold', fx: {sp: 3}}, {t: 'Talk about the course', fx: {respect: {vela: 1}}}]}];
vela.epi[0].when = {noflag: 'tr_boyd_fell'};
put('tr/lines/vela.json', vela);
put('tr/lines/cruz.json', base('cruz'));
put('tr/lines/teo.json', base('teo'));

// ---------- mia ----------
put('mia/city.json', {c: 'mia', n: 'Miami', country: 'USA', accent: '#19c3b1', trophy: 'The Basin Cup',
  world: 'Present-day Miami: the bay, the causeways, low white buildings and palms.', allow: ['Miami', 'Brickell', 'Hialeah'], deny: [],
  limit: 'normal', crime: true, drink: ['club'],
  places: {
    bay7: {n: 'Bay Seven', kind: 'shop', roles: ['work', 'pits'], p: 'A roll-up door open on a small workshop, a ski on a stand.', pn: 'The workshop at night, one lamp on.'},
    casa: {n: 'the family house', kind: 'home', roles: ['stay', 'eat'], p: 'A small pastel house with a porch and a mango tree.', pn: 'The porch light on, the street quiet.'},
    dock: {n: 'the dock', kind: 'water', roles: ['water', 'beach'], p: 'A wooden dock over flat green water.', pn: 'The dock under one lamp, the water black.'},
    club: {n: 'the club', kind: 'club', roles: ['bar', 'party'], dim: 1, pn: 'A low room with a long bar and coloured light, nobody in focus.'}},
  acts: [{id: 'mia_a_wrench', at: 'bay7', label: 'Work on the ski', slot: ['m', 'a'], cost: 0, en: -10, xp: {wrench: 10}}],
  shows: {mia_club_set: {label: 'Play a set at the club', at: 'club', pay: [500, 2500], window: 200, wmod: [{when: {mrep: 20}, ms: 40}],
    great: {mrep: 3, cash: 300}, ok: {mrep: 1}, miss: {mrep: -1, heat: 2}}}});
put('mia/plans.json', {stilts: {label: 'Stilt houses at sunset', at: 'dock', slot: 'e', cost: 80, en: -10},
  colada: {label: 'Coffee and a walk', at: 'casa', slot: 'm', cost: 12, en: -5}, sandbar: {label: 'The sandbar raft-up', at: 'dock', slot: 'a', cost: 40, en: -15}});
put('mia/radio.json', [{id: 'mia_radio_one', line: 'Good morning from the bay. Flat water today.'},
  {id: 'mia_radio_heat', when: {heat: 40}, line: 'Marine patrol out early. Number {mynum} was seen near the inlet.'}]);
put('mia/runs.json', [{id: 'mia_r_flash', kind: 'chase', site: 'lagoon', rev: false, night: true, pay: [0, 0]}]);
put('mia/people.json', {
  marin: {n: 'Marin', full: 'Marin Sol', age: 30, rom: 1, cast: {design: 'm', both: true}, style: 'secure', dz: 'proud',
    tones: {love: ['honest', 'funny'], hate: ['cool']}, sp0: 0, role: 'boat mechanic at the marina', v: 'Easy, teasing, honest.',
    know: ['Grew up on the bay.', 'Lost a brother to the water.', 'Wants a boat of their own.'], cold: 'Short answers.',
    mood: {up: 'Bright.', flat: 'Easy.', down: 'Quiet.', cold: 'Closed.'},
    look: {m: 'tanned skin, dark curls, a quick smile', w: 'tanned skin, dark curls tied back, a quick smile'},
    wear: {usual: 'a faded work shirt and cargo shorts', off: 'a white linen shirt'},
    wait: {leg: 'R1', sp: 30, taken: 'someone from the marina', unless: {flag: 'mia_marin_deal', noflag: 'mia_vale_breach'}},
    // Renders by casting: the woman casting's (Marin's design is a man).
    refs: {w: ['refs/marin-face.jpg', 'refs/marin-34.jpg']},
    sched: [['kel:cafe', 18, 22, {leg: ['R1']}], ['bay7', 8, 18, {}], ['club', 18, 26, {}]]}});
const M = base('marin', true);
const mb = (id, wd, slot, at, shot, cap, extra = {}) => ({id, leg: 'L0', wd, slot, at, label: 'Marin', scene: [P(at, [['marin', 'flat']], shot, {cap})],
  ch: [{t: 'Stay a while', fx: {b: 2}}, {t: 'Not now', fx: {}}], ...extra});
M.beats = [
  {...mb('marin_arrive', 1, 'm', 'bay7', 'Marin wipes grease off a ski hood in the workshop doorway, morning.', 'Marin is already at the shop.'), fixed: true},
  {...mb('marin_hap', 2, 'm', 'dock', 'Marin sits on the dock edge with two coffees, morning.', 'Coffee on the dock.'), fixed: true},
  mb('marin_tools', 2, 'a', 'bay7', 'Marin holds up a worn impeller in the workshop, afternoon light.', 'Marin shows you a worn part.', {ch: [{t: 'Ask how it broke', fx: {know: 30, t: 2}}, {t: 'Shrug', fx: {}}]}),
  mb('marin_deal', 2, 'e', 'club', 'Marin at the end of a long bar under coloured light, a contract on the counter.', 'A couple deal on paper.', {ch: [{t: 'Sign it', fx: {flag: 'mia_marin_deal', hid: 0}}, {t: 'Not yet', fx: {}}]}),
  mb('marin_told', 3, 'm', 'casa', 'Marin on the porch of a pastel house, morning, frowning at a phone.', 'Marin heard about someone else.', {ch: [{t: 'Tell the truth', fx: {told: true, secret: ['told', 5]}}, {t: 'Say nothing', fx: {leak: 'told', jlall: 5}}]}),
  mb('marin_dark', 3, 'a', 'bay7', 'Marin sits on an upturned bucket in the workshop, head down, afternoon.', 'The worst day of the season.', {arc: 'dark', ch: [{t: 'Stay', fx: {b: 5}, remember: 'marin'}, {t: 'Go', fx: {b: -2}}]}),
  mb('marin_fish', 3, 'e', 'dock', 'Marin casts a line off the dock at dusk.', 'Nothing biting.'),
  mb('marin_gesture', 4, 'a', 'dock', 'Marin waits at the dock with a restored old ski, afternoon.', 'Marin rebuilt the old ski for you.', {arc: 'gesture'}),
  {id: 'marin_night', leg: 'L0', wd: 4, slot: 'n', at: 'club', limit: 'night', label: 'Marin',
    scene: [P('club', [['marin', 'up']], 'Marin laughing at a corner table in a low club at night.', {cap: 'Last song.'})],
    ch: [{t: 'Walk Marin home', heart: true, tone: 'honest', fx: {sp: 6},
      then: [{kind: 'kiss', who: [['marin', 'up']], cap: 'Close.'}, {kind: 'insert', insert: 'door', night: true, cap: 'The door.'},
        {kind: 'black', cap: 'Morning comes.'}, {kind: 'morning', who: [['marin', 'flat']], cap: 'Two coffees on the porch.'}]},
      {t: 'Call it a night', fx: {}}]},
  mb('marin_bye', 5, 'm', 'casa', 'Marin hands over a paper bag of pastries on the porch, morning.', 'For the plane.')];
// the remembered choice sets a flag that a later beat reads
M.beats[5].ch[0].fx.flag = 'mia_marin_stayed';
M.beats[9].scene[0].v = [{when: {flag: 'mia_marin_stayed'}, cap: 'For the plane. And for staying.'}];
M.dates = [
  {id: 'marin_d_stilts', plan: 'stilts', scene: [P('dock', [['marin', 'up']], 'Marin steers a small boat toward stilt houses at sunset.', {cap: 'Engines off.'})], ch: [{t: 'Stay out late', fx: {sp: 4}}, {t: 'Head back', fx: {}}]},
  {id: 'marin_d_colada', plan: 'colada', scene: [P('casa', [['marin', 'up']], 'Marin holds two small coffees on a porch, morning.', {cap: 'Coffee first.'})], ch: [{t: 'Walk', fx: {sp: 2}}, {t: 'Sit', fx: {}}]},
  {id: 'marin_d_sandbar', plan: 'sandbar', scene: [P('dock', [['marin', 'up']], 'Marin waves from a raft of boats on a sandbar, afternoon.', {cap: 'The whole bay is here.'})], ch: [{t: 'Swim', fx: {sp: 3}}, {t: 'Watch', fx: {}}]}];
M.calls = [{id: 'marin_call_r1', leg: 'R1', wd: 7, slot: 'n', remote: true, vc: true, when: {raced: true},
  scene: [{kind: 'ring', who: [['marin', 'flat']]}, {kind: 'vc', who: [['marin', 'up']], say: [['marin', 'Tell me everything about the race.']]}],
  ch: [{t: 'Tell it all', tone: 'honest', fx: {cx: 1, sp: 2}}, {t: 'Call you tomorrow', fx: {promise: 'call_after'}}]}];
M.texts = [{id: 'marin_t_miss', text: 'The shop is quiet without you.', opts: [{t: 'Same here', fx: {cx: 1}}]}];
const hb = id => ({id, scene: [P('casa', [['marin', 'up']], 'Marin on the porch at dusk, arms open.', {cap: 'Home.'})], ch: [{t: 'Hug', fx: {b: 2}}, {t: 'Wave', fx: {}}]});
M.home = {ideal: [hb('marin_home_ideal')], strangers: [hb('marin_home_strange')], suspicious: [hb('marin_home_doubt')]};
M.morning = [{id: 'marin_morning', scene: [{kind: 'morning', who: [['marin', 'up']], cap: 'Two coffees. The bay is flat.'}]}];
M.leak = JSON.parse(JSON.stringify(vela.leak).replace(/vela/g, 'marin').replace(/Vela/g, 'Marin').replace(/teamhotel/g, 'casa'));
M.leak.confront[0].id = 'marin_leak_confront';
M.ult = [];
put('mia/lines/marin.json', M);
// Marin is on R1's crew: a beat at the town's cafe on that leg only.
M.beats.push({id: 'marin_visit', leg: 'R1', wd: 3, slot: 'e', at: 'kel:cafe', label: 'Marin flew in',
  scene: [P('kel:cafe', [['marin', 'up']], 'Marin at a harbour cafe table in the evening, a bag at the feet.', {cap: 'Marin flew in.'})],
  ch: [{t: 'Dinner', fx: {sp: 2}}, {t: 'Early night', fx: {}}]});

// ---------- kel ----------
put('kel/city.json', {c: 'kel', n: 'Kelso Bay', country: 'Portugal', accent: '#c9c2b6', trophy: 'The Harbour Cup',
  world: 'A present-day harbour town: a stone quay, fishing boats, white houses up a hill.', allow: ['Kelso Bay', 'the quay'], deny: ['Harbour Hotel Group'],
  limit: 'normal', crime: false, drink: ['bar'],
  places: {
    quay: {n: 'the quay paddock', kind: 'pits', roles: ['pits'], o: [6, 20], venue: true, p: 'Ski trailers and white canopies on a stone quay, flat water.', pn: 'Work lights on the canopies, the basin black.', acts: ['kel_a_practice']},
    hotel: {n: 'the harbour hotel', kind: 'hotel', roles: ['stay'], lodge: 'teamhotel', p: 'A tiled hotel lobby with tall plants.', pn: 'The lobby at midnight, low light.'},
    cafe: {n: 'the harbour cafe', kind: 'eat', roles: ['eat'], p: 'Small tables under an awning by the water.', pn: 'Lanterns over the tables, the water dark.'},
    bar: {n: 'the hotel bar', kind: 'bar', roles: ['bar'], dim: 1, pn: 'A low-lit lounge with a long bar, nobody in focus.'},
    strand: {n: 'the strand', kind: 'beach', roles: ['beach', 'water', 'party'], p: 'A long sand beach with boats pulled up.', pn: 'Fires on the sand, the boats dark shapes.'},
    yard: {n: 'the boatyard', kind: 'work', roles: ['work'], p: 'A gravel yard with hulls on cradles and a slipway.', pn: 'One floodlight on a half-built hull.'}},
  ev: {quay: {race: 'Canopies, flags with no logos, buoys out on the basin.'}},
  acts: [{id: 'kel_a_practice', at: 'quay', label: 'Practice laps', slot: ['m', 'a'], cost: 0, en: -20, xp: {ride: 10}, ride: {mode: 'practice', laps: 2}}],
  dates: {kel_cafe: {label: 'Dinner at the harbour cafe', at: 'cafe', slot: 'e', cost: 60, en: -5}},
  press: {win: ['{me} takes the {trophy} in {town}.'], pod: ['A podium for {me} in {town}.']},
  lang: {safe: ['obrigado'], check: true},
  shows: {kel_strand_fire: {label: 'Play by the fires on the strand', at: 'strand', pay: [200, 900], window: 180,
    great: {mrep: 2, log: 'The strand sang along.'}, ok: {mrep: 1}, miss: {}}}});
const town = (n, full, age, g, rtown, role, look, sched, extra = {}) => ({n, full, age, g, rom: 0, town: rtown, dz: 'proud', role, v: 'Plain and dry.',
  know: ['A first thing.', 'A second thing.', 'A third thing.'], cold: 'Quiet.', mood: {up: 'Warm.', flat: 'Even.', down: 'Low.', cold: 'Shut.'},
  look, wear: {usual: 'a work shirt and jeans'}, sched, ...extra});
put('kel/people.json', {
  tavi: town('Tavi', 'Tavi', 24, 'he', 'hero', 'support-class rider', 'slim, brown skin, short black hair', [['quay', 7, 10, {wd: [6]}], ['yard', 6, 11, {}], ['quay', 13, 18, {}], ['strand', 18, 21, {}]],
    {wear: {usual: 'a plain tee and jeans', race: 'a maroon race suit with blank panels'}, guest: {name: 'TAVI', num: 21, hull: '#7a1e2e', trim: '#f4f1ea', launch: 1.02, corner: 1.0, chopR: 1.04}}),
  bram: town('Bram', 'Bram', 66, 'he', 'keeper', 'retired harbour pilot who runs the boatyard', 'a grey beard, creased tanned skin', [['yard', 5, 19, {}], ['strand', 19, 23, {}]]),
  lise: town('Lise', 'Lise Moura', 35, 'she', 'wire', 'hotel duty manager', 'a neat dark bun, olive skin', [['hotel', 7, 23, {}]]),
  omar: town('Omar', 'Omar Haddad', 45, 'he', 'helper', 'parts dealer', 'a neat moustache, reading glasses', [['yard', 8, 13, {}], ['quay', 13, 19, {}], ['cafe', 19, 23, {}]]),
  noa: {n: 'Noa', full: 'Noa Reis', age: 28, rom: 1, town: 'heart', cast: {design: 'w', both: true}, style: 'secure', dz: 'proud',
    tones: {love: ['honest', 'cool'], hate: ['wild']}, sp0: 0, role: 'harbour pilot', v: 'Exact, calm, funny late at night.',
    know: ['Pilots the big ships in.', 'Wanted to race once.', 'Draws hulls.'], cold: 'Polite distance.', mood: {up: 'Glad.', flat: 'Even.', down: 'Tired.', cold: 'Distant.'},
    look: {m: 'fair skin, dark curls, wire glasses', w: 'fair skin, a dark bob, wire glasses'}, wear: {usual: 'a pilot’s jacket over a white shirt'},
    sched: [['quay', 7, 19, {wd: [1, 2, 3, 4, 5]}], ['cafe', 18, 21, {}], ['bar', 21, 24, {}]]}});
const kb = (id, k, extra) => ({id, ...(k ? {k} : {}), ...extra});
const fixed = (id, wd, slot, at, who, shot, cap, ch, extra = {}) => ({id, leg: 'R1', wd, slot, fixed: true, at, title: cap,
  scene: [P(at, who, shot, {cap})], ch, ...extra});
// Bram, the keeper: arrival, the turn, Teo's dinner (k teo) and the resolution group.
const B = base('bram');
const res = (band, cap, more = {}) => ({id: `kel_res_${band}`, leg: 'R1', wd: 7, slot: 'e', fixed: true, var: 'kel_res', pri: 5, at: 'yard',
  when: {res: {band}}, scene: [P('yard', [['bram', 'up'], ['tavi', 'up']], `Bram and Tavi in the boatyard at dusk, the ${band} result on their faces.`,
    {cap, v: [{when: {ahead: 'vela'}, cap: `${cap} Vela is not cheering.`}, {when: {behind: 'vela'}, cap: `${cap} Vela waves from the quay.`}, {when: {flag: 'kel_drag'}, cap: `${cap} Tavi wants a rematch.`}]})], ...more});
B.beats = [
  fixed('kel_held', 1, 'm', 'quay', [['bram', 'flat'], ['teo', 'up']], 'Bram and Teo on the quay in the morning beside a closed container.', 'Your container is held on the quay.',
    [{t: 'Take Bram’s offer', fx: {flag: 'kel_bram_way', b: 5}, remember: 'bram'}, {t: 'Take Teo’s help', fx: {flag: 'kel_teo_help'}}, {t: 'Wait', fx: {}}]),
  fixed('kel_turn', 3, 'a', 'yard', [['bram', 'flat']], 'Bram pours coffee under an awning in the boatyard, afternoon.', 'Bram offers to walk you through the port office.',
    [{t: 'Bram’s way', fx: {b: 10, slots: 2}}, {t: 'Omar’s way', fx: {bk: {omar: 8}}}]),
  {...fixed('kel_dinner', 5, 'n', 'strand', [['teo', 'up'], ['bram', 'flat']], 'Teo raises a glass of tea at a long table on the sand at night, Bram watching.', 'Teo makes the offer.',
    [{t: 'Take the bet', dcost: 1000, fx: {flag: 'kel_bet', bet: {stake: 5000, on: 'top3'}}}, {t: 'Decline', fx: {b: 4}}]), k: 'teo'},
  res('win', 'The yard cheers.', {ch: [{t: 'Take the gift', fx: {keep: 'A brass compass'}}]}),
  res('pod', 'A podium. Bram nods.'), res('pts', 'Quiet respect. Tea.'), res('back', 'The sea humbles everyone.'), res('dnf', 'Bram sends bread to the hotel.'),
  {id: 'kel_res_any', leg: 'R1', wd: 7, slot: 'e', fixed: true, var: 'kel_res', at: 'yard',
    scene: [P('yard', [['bram', 'flat']], 'Bram alone at the edge of the boatyard at dusk, looking at the water.', {cap: 'The sea keeps its own score.',
      v: [{when: {flag: 'kel_bram_way'}, cap: 'The sea keeps its own score. You took my way.'}, {when: {flag: 'kel_teo_help'}, cap: 'Teo paid for the boat.'}, {when: {flag: 'kel_bet'}, cap: 'You took the bet. I saw.'}, {when: {flag: 'kel_lise_log'}, cap: 'Lise says you can be trusted.'}]})]},
  // A nested part: Bram joins Tavi's conversation at the feast (in: a hub conversation), one level of nesting.
  {id: 'bram_feast', in: 'tavi_feast', scene: [P('strand', [['bram', 'flat']], 'Bram sits down beside the fire on the sand, a mug in hand.', {cap: 'Bram has heard about the rematch.'})],
    ch: [{t: 'Ask Bram to judge it', fx: {b: 2}}]}];
// An epilogue card that reads a flag (set on R1 wd1, read at the end).
B.epi = [{when: {flag: 'kel_bram_way'}, x: 'A brass compass on your shelf.', card: {pic: 'trophy', lines: ['The season ended.', 'You took his way once.']}}, ...epi()];
put('kel/lines/bram.json', B);
const Tv = base('tavi');
Tv.beats = [
  {id: 'kel_duel', leg: 'R1', wd: 4, slot: 'a', fixed: true, at: 'quay', title: 'The drag',
    scene: [P('quay', [['tavi', 'up']], 'Tavi straddles a maroon ski at the quay drag line, afternoon.', {say: [['tavi', 'Loser buys tea for the yard.']]})],
    ch: [{t: 'Race', fx: {ride: {mode: 'drag'}, flag: 'kel_drag', card: 'kel_card_tavi'}}, {t: 'Not today', fx: {b: -2}}]},
  {id: 'tavi_rebound', leg: 'R1', wd: 2, slot: 'a', at: 'quay', label: 'Tavi on the quay',
    scene: [P('quay', [['tavi', 'flat']], 'Tavi points at the harbour wall from the quay, afternoon.', {cap: 'Tavi shows you the rebound off the wall.'})],
    ch: [{t: 'Thank Tavi', fx: {b: 6}}, {t: 'Laugh', fx: {b: -4}}]},
  {id: 'tavi_feast', in: 'kel_feast', scene: [P('strand', [['tavi', 'up']], 'Tavi by a fire on the sand, grinning.', {cap: 'Tavi wants a rematch.', v: [{when: {seen: 'tavi_rebound'}, cap: 'Tavi wants to show you the harbour wall again.'}]})],
    ch: [{t: 'Rematch', fx: {b: 3}}, {t: 'Next year', fx: {}}]}];
put('kel/lines/tavi.json', Tv);
const Ls = base('lise');
Ls.beats = [
  fixed('kel_log', 4, 'n', 'hotel', [['lise', 'flat']], 'Lise closes the front desk at night and turns a ledger toward the camera.', 'Lise shows you the visitor log.',
    [{t: 'Thank Lise', fx: {t: 6, flag: 'kel_lise_log'}}, {t: 'Ask for more', fx: {t: -3}}]),
  {id: 'lise_feast', in: 'kel_feast', scene: [P('strand', [['lise', 'flat']], 'Lise stands apart from the fires with a cup of tea.', {cap: 'Lise is off duty, almost.'})],
    ch: [{t: 'Keep Lise company', fx: {b: 3}}]}];
put('kel/lines/lise.json', Ls);
const O = base('omar');
O.beats = [
  {id: 'kel_feast', leg: 'R1', wd: 2, slot: 'e', fixed: true, at: 'strand', hub: {slots: ['e', 'n'], max: 2}, title: 'The beach feast',
    scene: [P('strand', [['omar', 'up']], 'Omar waves you toward fires on the sand at dusk, boats pulled up behind.', {cap: 'The whole harbour is on the sand.'})]},
  {id: 'omar_tea', leg: 'R1', wd: 3, slot: 'e', at: 'cafe', label: 'Tea with Omar',
    scene: [P('cafe', [['omar', 'up']], 'Omar pours two cups of tea at a cafe table, evening.', {cap: 'Omar tells you who ships with whom.'})],
    ch: [{t: 'Ask about Teo', fx: {t: 4}}, {t: 'Just drink the tea', fx: {show: 'kel_strand_fire'}}]}];
put('kel/lines/omar.json', O);
const N = base('noa', true);
N.epi = epi(5);
N.beats = [
  {id: 'noa_meet', leg: 'R1', wd: 1, slot: 'e', at: 'quay', label: 'The pilot',
    scene: [P('quay', [['noa', 'flat']], 'Noa checks a tide table on the quay in the evening, glasses pushed up.', {cap: 'Noa reads the tide like a book.'})],
    ch: [{t: 'Ask about the tide', tone: 'honest', fx: {sp: 3}}, {t: 'Nod and go', fx: {}}]},
  {id: 'noa_recuse', in: 'vela_meet', scene: [P('meeting', [['noa', 'flat']], 'Noa hands a clipboard to a colleague at the back of the tent.', {cap: 'Noa steps away from your tech.'})]},
  {id: 'noa_night', leg: 'R1', wd: 6, slot: 'n', at: 'strand', label: 'The strand at night', limit: 'night',
    scene: [P('strand', [['noa', 'up']], 'Noa sits by a dying fire on the sand at night, shoes off.', {say: [['noa', 'Stay. Or don’t. Up to you.']]})],
    ch: [{t: 'Stay', heart: true, tone: 'cool', fx: {sp: 8, flag: 'hv_noa'},
      then: [{kind: 'kiss', who: [['noa', 'up']], cap: 'Close.'}, {kind: 'insert', insert: 'door', night: true, cap: 'The fire goes out.'},
        {kind: 'black', cap: 'Morning.'}, {kind: 'morning', who: [['noa', 'flat']], cap: 'Two coffees on the sand.'}]},
      {t: 'Walk back to the hotel', fx: {}}]},
  {id: 'noa_drive', leg: 'R1', wd: 7, slot: 'n', at: 'quay', label: 'The last evening',
    when: {flag: 'hv_noa'},
    scene: [P('quay', [['noa', 'up']], 'Noa leans on a bollard at the end of the quay at night.', {cap: 'See you at the final.'})],
    ch: [{t: 'Promise', fx: {sp: 2}}, {t: 'Say nothing', fx: {}}]}];
N.dates = [{id: 'noa_d_cafe', plan: 'kel_cafe', scene: [P('cafe', [['noa', 'up']], 'Noa laughs across a cafe table under lanterns, evening.', {cap: 'Dinner by the water.'})],
  ch: [{t: 'Talk about hulls', tone: 'honest', fx: {sp: 4}}, {t: 'Talk about racing', fx: {sp: 1}}]}];
N.texts = [{id: 'noa_t_clean', text: 'Clean ride.', opts: [{t: 'Thank you', fx: {cx: 1}}]},
  // A postcard: a town text on a later leg, carried into epi.json; its when reads flags only.
  {id: 'noa_t_postcard', leg: 'L2', when: {flag: 'kel_teo_help'}, text: 'A postcard from the quay. The water misses you.', opts: [{t: 'Write back', fx: {b: 2}}, {t: 'Keep it', fx: {}}]}];
N.dock = [P('kel:quay', [['noa', 'up']], 'Noa at the end of a stone quay at dusk, a sketchbook under one arm.', {cap: 'You came.'})];
N.follow = {greet: {up: ['Another town, same water.'], flat: ['Morning.'], down: ['Long day.'], cold: ['Not now.']},
  chats: [{id: 'noa_f_road', ask: 'Ask about the road', line: 'I like hotels more than I thought.', opts: [{t: 'Laugh', fx: {b: 1}}]},
    {id: 'noa_f_home', ask: 'Ask about home', line: 'The harbour runs without me. Strange.', opts: [{t: 'Listen', fx: {b: 2}}]}],
  race: {win: ['You won. Of course.'], pod: ['Good ride.'], pts: ['Points.'], back: ['Bad water.'], dnf: ['Are you all right?'], crash: ['Sit. Breathe.']},
  sched: [['@pits', 8, 18, {}], ['teamhotel', 18, 24, {}]]};
put('kel/lines/noa.json', N);
put('kel/street.json', [
  {id: 'kel_st_net', at: 'quay', scene: [P('quay', [], 'A fisherman mending a net on the quay, morning.', {cap: 'A fisherman hands you one end of a net.'})], ch: [{t: 'Hold it', fx: {pmood: 5}}]},
  {id: 'kel_st_bar', at: 'bar', slot: 'n', scene: [P('bar', [], 'A barman sets out two glasses on a long bar, nobody else in focus.', {cap: 'Last round.'})],
    ch: [{t: 'Have one', drink: true, fx: {en: -5}}, {t: 'Water', fx: {}}]},
  {id: 'kel_st_bells', at: 'strand', scene: [P('strand', [], 'Church bells over the beach at dusk, boats dark on the sand.', {cap: 'The bells ring and the beach goes quiet.'})], ch: [{t: 'Stand still', fx: {pmood: 3}}]}]);

for (const [rel, v] of Object.entries(files)) { const p = join(OUT, rel); mkdirSync(dirname(p), {recursive: true}); writeFileSync(p, JSON.stringify(v, null, 1) + '\n'); }
// Tiny placeholder renders for the refs rule.
const jpg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');
const RD = join(HERE, 'refs');
mkdirSync(RD, {recursive: true});
for (const f of ['marin-face.jpg', 'marin-34.jpg', 'marin-body.jpg']) writeFileSync(join(RD, f), jpg);
console.log('wrote', Object.keys(files).length, 'files');
