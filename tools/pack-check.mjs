// The tour's pack checker (tech.md §6.1). It reads a packs folder and reports every broken rule, one per line:
//   ERROR [CODE] <pack>/<file> <json path>: <what is wrong>
//   WARN [CODE] ...
//
//   node tools/pack-check.mjs [dir] [--stats] [--json] [--skeleton] [--complete]
//
// It exits 1 on any error. Packs the calendar names that are not written yet are pending: what refers into them is
// summed up in one WARN [PENDING] per pack (see "pending packs" below). --complete, for the merge gate, makes every one
// of those an error again; npm run test:lines and the build run without it. --skeleton relaxes only MIN, LANG and FLAGUNUSED, for count fixtures written with placeholder
// text. The roster (REALPEOPLE) is read from RACERS in src/game/core.js; RIVALS (core.js) and PRO_TOUR (src/game/courses.js)
// are read only if they are defined, and otherwise RIVALRI and LEGS say they were not checked.
//
// tools/words-en.txt is the word list of the npm package "word-list" 3.1.0 by Sindre Sorhus, MIT licence
// (https://github.com/sindresorhus/word-list): with the short supplement EN_EXTRA below (days, months, holidays, the
// tour's towns, abbreviations, mild swearing), every English word the LANG rule accepts without a pack's own list.
import {readFileSync, existsSync} from 'node:fs';
import {join, dirname, resolve, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {castingsOf, loadPacks, model, items, seqsOf, fxOf, whensOf, itemLegs, itemTime, indexItems, rowCovers, deadRows, plan, countPlan,
  budgetOf, statsTable, fmt, ROOT, DEFAULT_DIR, MOODS, BANDS, PHOTO_KINDS, PACK_RE, BRANCH_ENGINE} from './packs.mjs';

const WARN = new Set(['DEADROW', 'PARTWARN', 'FLAGUNUSED', 'LENWARN']);
const SKELETON_OFF = new Set(['MIN', 'LANG', 'FLAGUNUSED']);
const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const ID_RE = /^[a-z][a-z0-9]{1,9}$/;
const LINE_ID = /^[a-z0-9_]+$/;
const RESERVED = ['vanjae', 'vaylon', 'deven', 'garrett', 'tory', 'andre', 'jj', 'gj', 'chris', 'dustin', 'ramgeet', 'loftin', 'mclean',
  'macclugage', 'charrier', 'you', 'me', 'player'];
// tech.md 6.1's table, plus tr_marisa_flies, which bible 3.6 (Marisa) says the engine sets at the end of R4 when you
// are top 5; the bible outranks tech, whose table leaves it out.
const CODEFLAGS = new Set(['mia_vos_clean', 'tr_case_tip', 'mia_run_any', 'tr_side_default', 'tr_boyd_fell', 'mia_vale_breach', 'tr_marisa_flies',
  'tr_gone', 'tr_pinched_once', 'tr_boyd_cross']);
// The sides (bible 2.7). Picking one (fx side) sets S.side and the flag tr_side_<id>; default is the engine's when R7 ends
// with none picked.
const SIDES = ['brito', 'kerr', 'boyd', 'teo', 'none', 'default'];
const EVS = ['am', 'arrive', 'pre', 'between', 'post', 'travel', 'home', 'gap', 'call', 'open'];
// Lines files that belong to no person: the opening's beats (tech.md 7, C14: mia/lines/open.json, ev:'open' beats).
const NONPERSON = {'mia/open': ['beats']};
const KINDS = ['photo', 'phone', 'ring', 'vc', 'black', 'card', 'insert', 'pov', 'morning', 'kiss'];
const TONES = ['bold', 'sweet', 'funny', 'honest', 'cool', 'wild'];
const TOWN = ['hero', 'keeper', 'heart', 'wire', 'helper', 'cameo'];
const STYLES = ['secure', 'anxious', 'avoidant', 'volatile'];
const DZ = ['fear', 'thrill', 'proud', 'cold'];
const SHIELDS = ['romance', 'nightlife', 'betting', 'crime'];
const SLOTS = ['m', 'a', 'e', 'n'];
// The consequence spine (docs/tour/STORY_REHAUL_V2.md; src/tour/gossip.js, conseq.js). The three power lanes; what a
// person's gate measures; the conduct that ends a conversation; the gossip tags the engine prices and speaks (a pack may
// add its own, which travel but are spoken with the plain line); the tags that are about romance, never used of anyone who
// cannot be romanced; the clocks people run by themselves; what a demand asks and costs; and what a person may do to you
// in a live line.
const FACTIONS = ['vos', 'boyd', 'indie'];
const GATE_STATS = ['wins', 'clout', 'cash', 'heat', 'bond'];
const DEALBREAKERS = ['begging', 'snitching', 'lying', 'losing_face'];
const ROM_TAGS = ['kiss', 'tryst', 'date', 'official', 'split', 'seen', 'clip', 'drift'];
const CLOCKS = ['drift', 'collect', 'poach'];
const DEMANDS = ['pay', 'drop', 'beat'];
const STAKES = ['lock', 'ban', 'heat', 'rumor', 'break'];
const NEG_ACTS = ['walk_out', 'revoke_access', 'spread_rumor', 'issue_ultimatum', 'tip_heat', 'secret_invite', 'defect_or_betray'];
const TAG_RE = /^[a-z][a-z0-9_]{1,19}$/;
// Phase B: Miami districts, door condition keys, gate ids, enc triggers, fork results.
const MIA_DISTRICTS = ['basin', 'velvet', 'stage', 'sandbar', 'penthouse', 'river', 'ocean'];
const DOOR_KEYS = ['faction', 'fol', 'bars', 'debt', 'flag', 'noflag', 'route', 'culprit', 'slot'];
const GATE_IDS = ['g1', 'g2', 'g3', 'g4', 'g5'];
const ENC_ON = ['walk', 'slot', 'pre', 'post', 'queue'];
const FORK_RES = ['won', 'lost', 'dnf'];
// The core of GDD 8.5's never-in-a-prompt list, checked even if tour.json's ban.prompt leaves a word out.
const PROMPT_CORE = ['sexy', 'sultry', 'seductive', 'lingerie', 'nude', 'gore', 'corpse', 'in the style of'];
// The fence (bible 1.6), checked even if tour.json's ban.gta leaves a name out.
const GTA_CORE = ['Grand Theft Auto', 'GTA', 'Vice City', 'Leonida', 'Rockstar', 'Liberty City', 'San Andreas', 'Los Santos', 'Miami Vice',
  'Scarface', 'Hotline Miami', 'Vercetti', 'Rosenberg', 'Forelli', 'Umberto', 'Kent Paul', 'Phil Cassidy', 'Jason Duval', 'Raul Bautista',
  'Brian Heder', 'Real Dimez', 'Malibu Club', 'Seashark', 'Sprunk', 'Lifeinvader', 'Bleeter', 'Weazel', "Pay 'n' Spray", 'WASTED', 'BUSTED',
  'Mission Passed', 'Bonnie and Clyde'];
const JET = ['Jet Ski', 'Jet Skis', 'jetski', 'jet-ski', 'pole position'];
// Raw gendered words that may not refer to a two-casting person (bible 1.2).
const GENDERED = ['he', 'she', 'him', 'her', 'his', 'hers', 'himself', 'herself', 'man', 'woman', 'men', 'women', 'boy', 'girl', 'son',
  'daughter', 'brother', 'sister', 'king', 'queen', 'mr', 'mrs', 'ms', 'nephew', 'niece', 'guy', 'lady', 'gentleman', 'wife', 'husband',
  'boyfriend', 'girlfriend', 'miss', 'madam', "ma'am", 'ma’am', 'sir', 'mister'];
// The gender each raw word implies, for the PRONOUN rule's antecedent search. Plurals (men, women) are left out: they
// name a group, not one person.
const MASC = new Set(['he', 'him', 'his', 'himself', 'man', 'boy', 'son', 'brother', 'king', 'mr', 'nephew', 'guy', 'gentleman', 'husband', 'boyfriend',
  'sir', 'mister']);
const FEM = new Set(['she', 'her', 'hers', 'herself', 'woman', 'girl', 'daughter', 'sister', 'queen', 'mrs', 'ms', 'niece', 'lady', 'wife', 'girlfriend',
  'miss', 'madam', "ma'am", 'ma’am']);
// Titles and forms of address: before a name they refer to that name only.
const TITLE_WORDS = ['mr', 'mrs', 'ms', 'miss', 'madam', 'sir', 'mister'];
const PRONOUN_TOKENS = ['he','him', 'his', 'hers', 'himself', 'man', 'son', 'brother', 'king', 'mr', 'nephew'];
const PLAIN_TOKENS = ['me', 'mylast', 'mynum', 'desc', 'place', 'pos', 'leader', 'winner', 'town', 'trophy', 'days'];
// Roughly how long each token prints, for the caption length rule.
const TOKEN_LEN = {me: 15, mylast: 8, mynum: 9, desc: 24, place: 4, pos: 4, leader: 16, winner: 10, town: 12, trophy: 16, days: 2};

const KEYS = {
  tour: ['v', 'epoch', 'slots', 'legs', 'weeks', 'roles', 'lodging', 'rules', 'sets', 'budget', 'look', 'crimeTags', 'en', 'ban'],
  leg: ['id', 'c', 'from', 'days', 'kind', 'week', 'depart', 'next', 'gap', 'stop', 'heat', 'freight', 'rental', 'lodge', 'limit', 'crew'],
  city: ['c', 'n', 'country', 'accent', 'trophy', 'world', 'allow', 'deny', 'limit', 'kissOnly', 'crime', 'drink', 'places', 'ev', 'map', 'acts',
    'dates', 'haps', 'press', 'lang', 'shows', 'districts'],
  district: ['n', 'risk', 'crowd', 'gate', 'enc'],
  door: ['open', 'night', 'shut', 'at', 'why', 'whyNight', 'whyShut'],
  // A show (music.js, K6): in a town's city.json shows, or tour.json rules.music.shows for tr's label shows.
  show: ['label', 'at', 'pay', 'window', 'wmod', 'great', 'ok', 'miss'],
  place: ['n', 'kind', 'roles', 'o', 'venue', 'p', 'pn', 'acts', 'map', 'dim', 'lodge', 'district'],
  act: ['id', 'at', 'label', 'slot', 'cost', 'en', 'xp', 'ride', 'fx', 'when', 'need'],
  plan: ['label', 'at', 'slot', 'cost', 'en'],
  person: ['n', 'full', 'age', 'g', 'rom', 'town', 'dz', 'role', 'v', 'know', 'cold', 'mood', 'look', 'wear', 'sched', 'ties', 'treat', 'moods',
    'guest', 'cast', 'style', 'tones', 'sp0', 'lock', 'tour', 'ri', 'gear', 'ski', 'trav', 'wait', 'ambition', 'young', 'shield', 'refs', 'start',
    // The consequence spine: what they want, what earns their time, what draws them and what ends a conversation, whose side
    // they are on, the place that is theirs to close, and what they may do to you in a live line.
    'agenda', 'gate', 'turnOn', 'dealbreaker', 'rivalOf', 'allyOf', 'venue', 'acts'],
  lines: ['greet', 'chats', 'react', 'race', 'beats', 'dates', 'calls', 'texts', 'home', 'morning', 'leak', 'ult', 'dock', 'epi', 'follow', 'seam', 'enc'],
  enc: ['id', 'k', 'on', 'leg', 'wd', 'slot', 'dow', 'at', 'district', 'meet', 'gate', 'after', 'when', 'pri', 'cd', 'once', 'title', 'panels', 'ch'],
  encPanel: ['who', 'cap', 'say', 'insert', 'phone', 'card', 'bg', 'light', 'kind', 'shot', 'v'],
  seam: ['id', 'when', 'say', 'ch', 'v'],
  seamx: ['x', 'when'],
  beat: ['id', 'k', 'leg', 'wd', 'slot', 'fixed', 'at', 'ev', 'title', 'label', 'when', 'scene', 'ch', 'var', 'pri', 'in', 'hub', 'once', 'rep',
    'need', 'cost', 'hot', 'limit', 'fx', 'remote', 'vc', 'bid', 'due', 'arc', 'vgate'],
  chat: ['id', 'ask', 'st', 'stx', 'when', 'mood', 'line', 'scene', 'opts'],
  date: ['id', 'plan', 'when', 'fx', 'scene', 'ch', 'limit', 'title', 'arc'],
  call: ['id', 'k', 'leg', 'wd', 'slot', 'remote', 'vc', 'when', 'bid', 'scene', 'ch', 'due', 'arc', 'title'],
  text: ['id', 'k', 'leg', 'when', 'text', 'bid', 'risky', 'opts', 'need', 'what', 'due', 'photo'],
  ult: ['id', 'demand', 'days', 'when', 'scene', 'met', 'missed'],
  epi: ['when', 'x', 'card'],
  street: ['id', 'when', 'at', 'slot', 'gap', 'scene', 'ch', 'leg', 'wd', 'title'],
  run: ['id', 'kind', 'site', 'rev', 'night', 'cargo', 'pay', 'who', 'when', 'fixed', 'cards', 'made', 'lost', 'gone', 'pinched', 'livery', 'perleg'],
  panel: ['bg', 'light', 'who', 'shot', 'cap', 'say', 'tag', 'kind', 'insert', 'night', 'v', 'wear'],
  choice: ['t', 'heart', 'tone', 'cost', 'dcost', 'need', 'why', 'odds', 'win', 'lose', 'fx', 'r', 'then', 'remember', 'drink', 'walk', 'turn', 'alone'],
  follow: ['greet', 'chats', 'race', 'sched'],
  endings: ['dock', 'noche', 'next', 'wait', 'alone', 'ends'],
  set: ['n', 'p', 'pn', 'v'],
};
KEYS.home = KEYS.beat; KEYS.morning = KEYS.beat; KEYS.leak = KEYS.beat; KEYS.wake = KEYS.beat; KEYS.end = KEYS.beat; KEYS.endtext = KEYS.text;

// The condition vocabulary (§2.7). The value names the shape loosely: n number, b boolean, s a string or a list, o an object.
const WHEN = {
  st: 'n', stx: 'n', b: 'n', bx: 'n', t: 'n', tx: 'n', know: 'n', mood: 's', cash: 'n', pmood: 'n', flag: 's', noflag: 's', since: 'o', met: 's',
  notmet: 's', with: 's', seen: 's', notseen: 's', lvl: 'o', sto: 'o', stox: 'o', romo: 'o', hap: 's', chance: 'n',
  leg: 's', legx: 's', rnd: 'n', rndx: 'n', c: 's', wd: 'x', slot: 's', dow: 'x', day: 'n', dayx: 'n', at: 's', ph: 's', road: 'b', home: 'b',
  visited: 's', sincer: 'o', sp: 'n', spx: 'n', jl: 'n', jlx: 'n', wo: 'n', wox: 'n', rom: 'x', claim: 'b', excl: 'b', hid: 'b', trav: 'b',
  taken: 'b', here: 'b', saw: 'b', sec: 'n', secfrom: 'n', lied: 'n', told: 'b', bidr: 'n', cxa: 'n', ult: 'x', ultdue: 'b', style: 's',
  dz: 's', promise: 'b', cast: 'x', spo: 'o', jlo: 'o', woo: 'o', romany: 'x', romn: 'n', en: 'n', adr: 'b', sober: 'b', hung: 'b', lodge: 's',
  dirty: 'n', debt: 'x', roofp: 'n', heat: 'n', heatx: 'n', bars: 'n', barsx: 'n', desc: 'b', case: 'n', casex: 'n', fol: 'n', mrep: 'n',
  shows: 'n', spm: 'n', spon: 'x', nospon: 'x', card: 's', side: 's', keep: 's', quinnhold: 'b', raced: 'b', res: 'o', m1: 'o', rm1: 'o',
  rdnf1: 's', last: 'n', lastx: 'n', lastdnf: 'b', ahead: 's', behind: 's', mahead: 's', mbehind: 's', contact: 's', holeshot: 'b', pos: 'n', posx: 'n',
  stand: 'n', gap: 'n', gapx: 'n', lead: 'b', alive: 'b', wins: 'n', pods: 'n', streak: 'n', qual: 'n', rpos: 'o', rposx: 'o', crownp: 'o', rres: 'o',
  grudge: 'o', respect: 'o', h2h: 'o', throw: 's', crown: 's', plate: 's', champ: 'b', wear: 'n', wearx: 'n',
  // Added 1 Dec 2026 for Nour and Vale (tech.md 2.1): who was kissed for luck, who came up for Champagne (an id, a list, or
  // null for nobody), and at most n claims.
  luckk: 'k', podk: 'k', romnx: 'n',
  // Added 1 Dec 2026 for the writers: another person's trust at least n ({rafael: 40}); a love secret about you has leaked
  // (true, false, or a person id: leaked to that person); this weekend's result has the first ahead of the second
  // (["nico", "camille"], "you" for the player), a result condition.
  tk: 'o', leakd: 'x', rr: 'x',
  // Added 1 Dec 2026: you have fitted a part (an id from rules.parts, or a list: any), or none of them; your ski is
  // impounded right now.
  part: 's', nopart: 's', impound: 'b', pinched: 'b',
  // Added 1 Dec 2026: at least n chats had with each person named ({marlo: 2}).
  chats: 'o',
  // Added 1 Dec 2026 for the Miami hearts: at least n dates played with each person named ({ari: 3}).
  dates: 'o',
  // Added 1 Dec 2026: you are ruined (GDD 10: the ski sold or Bay 7 lost).
  ruined: 'b',
  // Added 6 Dec 2026, the consequence spine: the lane you committed to ("none" for no lane); the owner is not speaking to
  // you, or is done with you for good; the owner has heard a fact with one of these tags; you have passed the owner's gate;
  // a place is closed to you; a fact is alive (a tag, or {tag, target, leaked}); the owner has an open demand (true, false,
  // its id, or pay, drop or beat); the district you are in; one of the owner's clocks has run this leg.
  faction: 's', locked: 'b', banned: 'b', heard: 's', gate: 'b', ban: 's', rumor: 'x', ultopen: 'x', district: 's', clock: 's',
  // Phase B: gates, culprits, evidence, race forks, district invites and doors, and endings.
  route: 'x', culprit: 's', evidence: 'o', fork: 'o', invite: 's', shut: 's', ending: 's',
};
const RESULT_KEYS = ['res', 'ahead', 'behind', 'rres', 'raced', 'rr'];
const MOTO1_KEYS = ['m1', 'contact', 'mahead', 'mbehind', 'rm1', 'rdnf1'];
// The effect vocabulary (§2.8).
const FX = new Set(['b', 't', 'scar', 'bk', 'tk', 'cash', 'mood', 'en', 'pmood', 'flag', 'unflag', 'mem', 'memk', 'gossip', 'xp', 'log', 'news',
  'did', 'meet', 'heat', 'sp', 'jl', 'wo', 'spk', 'jlk', 'wok', 'rom', 'romk', 'excl', 'hid', 'trav', 'secret', 'reveal', 'leak', 'lie', 'told',
  'fly', 'call', 'text', 'cx', 'promise', 'ult', 'adr', 'pair', 'epi', 'keep', 'slots', 'sleep', 'go', 'cue', 'skip', 'forfeit', 'dirty', 'debt',
  'roof', 'claim', 'lheat', 'case', 'desc', 'pinch', 'run', 'fol', 'clip', 'post', 'spm', 'spon', 'unspon', 'mrep', 'track', 'show', 'press',
  'edge', 'rform', 'fear', 'grudge', 'respect', 'wear', 'fix', 'part', 'holder', 'card', 'side', 'band', 'bet', 'qualdrop', 'rental', 'ride',
  'jlall', 'know', 'sold',
  // Added 6 Dec 2026, the consequence spine (gossip.js, conseq.js).
  'rumor', 'hush', 'spread', 'faction', 'betray', 'lock', 'unlock', 'ban', 'unban', 'ov', 'offend',
  // Phase B: gate route, gate clue, district invite and uninvite.
  'route', 'clue', 'invite', 'uninvite']);
const CRIME_FX = ['run', 'heat', 'lheat', 'desc', 'pinch', 'case'];
const CRIME_WHEN = ['bars', 'barsx', 'heat', 'heatx', 'desc'];
const BOOK_FX = ['bet', 'band', 'dirty'];
// fly is not here: a ticket for a holder or crew (Ronny to Havasu) is not romance; a partner's fly-out is gated by its ♥ choice.
const ROMANCE_FX = ['sp', 'rom', 'excl', 'hid', 'ult', 'pair'];

// Words the bundled list (words-en.txt, lowercase common words only) leaves out but plain English lines use: the days,
// the months, common holidays, the tour's towns and countries and their adjectives, everyday abbreviations, and the
// mild swearing the list omits. Real places beyond these still come from each pack's allow list.
const EN_EXTRA = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
  'christmas', 'xmas', 'easter', 'thanksgiving', 'halloween', 'hanukkah', 'ramadan', 'eid', 'valentine', 'valentine\'s',
  'miami', 'doha', 'qatar', 'qatari', 'pattaya', 'jomtien', 'thailand', 'thai', 'cayman', 'caymanian', 'caribbean',
  'daytona', 'florida', 'olbia', 'sardinia', 'sardinian', 'italy', 'italian', 'győr', 'gyor', 'hungary', 'hungarian',
  'toba', 'sumatra', 'indonesia', 'indonesian', 'havasu', 'arizona', 'america', 'american', 'americans', 'cuban',
  'atlantic', 'mediterranean', 'europe', 'european', 'asia', 'asian',
  "o'clock", 'oclock', "y'all", 'mr', 'mrs', 'ms', 'dr', 'tv', 'dj', 'gps', 'mph', 'km', 'kph', 'usa', 'uk', 'atm', 'am', 'pm', 'vip', 'suv',
  'rv', 'rvs', 'wifi', 'lol', 'bbq', 'selfie', 'selfies', 'emoji', 'livestream',
  'hell', 'damn', 'damned', 'crap', 'goddamn', 'bastard', 'bastards'];
// The deny supplement: common foreign words that the bundled list carries as loanwords (or that a writer might take for
// English) but that a native speaker must check before a line uses them (bible 1.7). They pass LANG only when the pack's
// lang.safe (or tour.json en, or a name) has them. Spanish, French, Italian, Arabic, Thai, Indonesian and Hungarian.
const LANG_DENY = new Set([
  'amigo', 'amigos', 'amiga', 'amigas', 'adios', 'adiós', 'senor', 'señor', 'senora', 'señora', 'senores', 'senorita', 'señorita', 'hombre',
  'loco', 'loca', 'mucho', 'muchos', 'gusto', 'madre', 'padre', 'compadre', 'comadre', 'nada', 'claro', 'si', 'sí', 'cerveza', 'hola',
  'gracias', 'bueno', 'buena', 'buenas', 'buenos', 'vamos', 'pronto', 'mañana', 'manana', 'amor', 'querido', 'querida', 'chiquito',
  'chiquita', 'abuela', 'abuelo', 'hermano', 'hermana', 'pues', 'oye', 'mira', 'dios', 'caramba', 'qué', 'que', 'por', 'favor',
  'ciao', 'grazie', 'prego', 'bello', 'bella', 'signore', 'signora', 'signorina', 'nonna', 'nonno', 'basta', 'allora', 'andiamo',
  'bonjour', 'bonsoir', 'merci', 'oui', 'non', 'monsieur', 'mademoiselle', 'madame', 'voila', 'voilà', 'mon', 'mais', 'cherie',
  'chérie', 'cheri', 'chéri', 'bon', 'bien', 'salut',
  'salaam', 'salam', 'inshallah', 'insha', 'wallah', 'wallahi', 'habibi', 'habibti', 'yalla', 'shukran', 'mashallah', 'alhamdulillah',
  'sawasdee', 'sawadee', 'khrap', 'khrup', 'krub', 'kha', 'khun', 'farang', 'sanuk', 'sabai',
  'bapak', 'ibu', 'terima', 'kasih', 'selamat', 'horas',
  'szia', 'köszönöm', 'igen', 'nem', 'jó', 'bácsi', 'néni',
  // Added 1 Dec 2026: foreign words the bundled list carries (Spanish, Portuguese, French, Italian, Thai).
  'chica', 'chicas', 'chico', 'chicos', 'jefe', 'jefa', 'hasta', 'gringo', 'gringa', 'gringos', 'muchacho', 'muchacha', 'bonita', 'bonito',
  'arriba', 'dinero', 'caballero', 'simpatico', 'casa', 'senhor', 'senhora', 'senhorita', 'obrigado', 'obrigada', 'tchau',
  'cachaca', 'cachaça', 'merde', 'bonne', 'tres', 'très', 'ami', 'amie', 'cher', 'enfant', 'femme', 'fille', 'homme', 'petit',
  'mamma', 'ecco', 'brava', 'bambino', 'bambina', 'bravissimo', 'dolce', 'festa', 'forza', 'paisano', 'signor', 'tutti', 'amore', 'nong']);
let WORDS = null;
const words = () => WORDS || (WORDS = new Set([...readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'words-en.txt'), 'utf8').split('\n').map(w => w.trim()).filter(Boolean), ...EN_EXTRA]));

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A whole-word, whole-phrase matcher. All-capital phrases (acronyms) match case-sensitively; the rest ignore case.
const banRe = list => {
  const caps = list.filter(w => typeof w === 'string' && w && w === w.toUpperCase() && /[A-Z]/.test(w));
  const rest = list.filter(w => typeof w === 'string' && w && !caps.includes(w));
  const mk = (ws, f) => ws.length ? new RegExp(`(?<![A-Za-z0-9])(${ws.map(esc).sort((a, b) => b.length - a.length).join('|')})(?![A-Za-z0-9])`, f) : null;
  const a = mk(caps, ''), b = mk(rest, 'i');
  return s => { const m = (a && a.exec(s)) || (b && b.exec(s)); return m ? m[1] : null; };
};

// Reads an array literal out of a source file (RACERS, RIVALS, PRO_TOUR) without running the file.
function readConst(file, name) {
  if (!existsSync(file)) return undefined;
  const src = readFileSync(file, 'utf8');
  const m = new RegExp(`(?:const|let|var)\\s+${name}\\s*=\\s*`).exec(src);
  if (!m) return undefined;
  let i = m.index + m[0].length, depth = 0, start = i, q = null;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') q = ch;
    else if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') { depth--; if (!depth) { i++; break; } }
  }
  try { return new Function(`return (${src.slice(start, i)});`)(); } catch { return undefined; }
}

// Bible 0.2: a travelling ♥'s arc table and a town local's beats row name the beat ids they must have.
function bibleBeats() {
  const p = join(ROOT, 'docs/tour/bible.md');
  if (!existsSync(p)) return {};
  const out = {};
  // Cameos (bible 4.18 and the towns' "#### Name (`id`), cameo" entries) have no lines file of their own.
  const cameo = new Set();
  Object.defineProperty(out, 'cameo', {value: cameo});
  // A town's "**The story**" table (bible 5.x) names its beats in the first cell: `| **Arrival** `hav_decon` | ...`.
  const town = {};
  Object.defineProperty(out, 'town', {value: town});
  let cur = null, cameoSec = false, story = false;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    if (/^\*\*The story\*\*/.test(line)) { story = true; continue; }
    if (story) {
      if (line.startsWith('|')) {
        const cell = line.split('|')[1] || '';
        if (cur && PACK_RE.test(cur)) for (const m of cell.matchAll(/`([a-z0-9_]+)`/g)) if (m[1].includes('_')) (town[cur] ||= new Set()).add(m[1]);
        continue;
      }
      if (line.trim()) story = false;
    }
    const h = /^#{3,4} .*\(`([a-z][a-z0-9]{1,9})`\)/.exec(line);
    if (h) { cur = h[1]; cameoSec = false; if (/\), cameo\s*$/.test(line)) cameo.add(h[1]); continue; }
    if (/^#{1,4} /.test(line)) { cur = null; cameoSec = /^#{3,4} [\d.]* *Cameos?\s*$/.test(line); continue; }
    if (cameoSec) for (const m of line.matchAll(/\*\*[^*]*\(`([a-z][a-z0-9]{1,9})`\)\*\*/g)) cameo.add(m[1]);
    if (!cur) continue;
    const ids = [];
    // A Beats row is a list split by " · ", each entry led by its beat id; the ids after it in the entry's parentheses are
    // date plans, flags and hosts, not more beats.
    if (/^\| \*\*Beats\*\* \|/.test(line)) for (const seg of line.split('|')[2].split(' · ')) { const m = /^\s*`([a-z0-9_]+)`/.exec(seg); if (m && m[1].includes('_')) ids.push(m[1]); }
    const a = /^\| \d+ \| `([a-z0-9_]+)`/.exec(line);
    // A row whose effect is "Sets `<its own id>`" is a flag set by other scenes (quinn_holds), not a scene to write.
    if (a && !line.includes('Sets `' + a[1] + '`')) ids.push(a[1]);
    if (ids.length) (out[cur] ||= new Set()), ids.forEach(x => out[cur].add(x));
  }
  return out;
}

// Whether two choices' needs can never hold at once: a flag against its noflag, seen against notseen, met against notmet,
// the same true-or-false key with different values, lists (rom, mood, slot...) with nothing in common, or a floor above a
// ceiling (b 50 against bx 49). Keys about the line's owner (PERSON_WHEN: b, bx, mood, rom...) are read against each
// choice's own owner (the kernel reads a host's choices against the host and a part's against the part's owner), so they
// clash only when both choices are about the same person (same false: different owners).
const PERSON_WHEN = new Set(['st', 'stx', 'b', 'bx', 't', 'tx', 'know', 'mood', 'sp', 'spx', 'jl', 'jlx', 'wo', 'wox', 'rom', 'claim', 'excl', 'hid',
  'trav', 'taken', 'here', 'saw', 'sec', 'secfrom', 'lied', 'told', 'bidr', 'cxa', 'ult', 'ultdue', 'style', 'dz', 'promise', 'cast',
  'locked', 'banned', 'heard', 'gate', 'ultopen', 'clock']);
function routeCompat(ra, rb) {
  if (ra === '-' || rb === '-') return ra === rb;
  if (ra === '*') return rb !== 'none';
  if (rb === '*') return ra !== 'none';
  return ra === rb;
}
function routesClash(a, b) {
  const A = arr(a).filter(x => typeof x === 'string' && x.includes(':'));
  const B = arr(b).filter(x => typeof x === 'string' && x.includes(':'));
  if (!A.length || !B.length) return false;
  const gA = new Set(A.map(x => x.slice(0, x.indexOf(':'))));
  const gB = new Set(B.map(x => x.slice(0, x.indexOf(':'))));
  if (gA.size !== 1 || gB.size !== 1) return false;
  const [g] = gA;
  if (!gB.has(g)) return false;
  return !A.some(x => B.some(y => routeCompat(x.slice(x.indexOf(':') + 1), y.slice(y.indexOf(':') + 1))));
}
function needsClash(a, b, same = true) {
  if (!isObj(a) || !isObj(b)) return false;
  if (!same) { const strip = o => Object.fromEntries(Object.entries(o).filter(([k]) => !PERSON_WHEN.has(k))); a = strip(a); b = strip(b); }
  const inter = (x, y) => arr(x).some(v => arr(y).includes(v));
  for (const [p, q] of [['flag', 'noflag'], ['seen', 'notseen'], ['met', 'notmet'], ['part', 'nopart']]) if (inter(a[p], b[q]) || inter(b[p], a[q])) return true;
  for (const k of Object.keys(a)) {
    if (!(k in b)) continue;
    const x = a[k], y = b[k];
    if (typeof x === 'boolean' && typeof y === 'boolean' && x !== y) return true;
    if (['rom', 'mood', 'slot', 'wd', 'dow', 'leg', 'c', 'hap', 'lodge', 'side', 'style', 'dz', 'throw', 'crown', 'plate',
      'faction', 'district', 'culprit', 'ending'].includes(k) && !inter(x, y)) return true;
    if (['luckk', 'podk'].includes(k) && !(x === null ? [null] : arr(x)).some(v => (y === null ? [null] : arr(y)).includes(v))) return true;
    if (k === 'route' && routesClash(x, y)) return true;
  }
  for (const k of Object.keys(WHEN)) if (WHEN[k] === 'n' && WHEN[k + 'x'] === 'n') {
    if (typeof a[k] === 'number' && typeof b[k + 'x'] === 'number' && a[k] > b[k + 'x']) return true;
    if (typeof b[k] === 'number' && typeof a[k + 'x'] === 'number' && b[k] > a[k + 'x']) return true;
  }
  return false;
}
// The most choices shown together: the largest set in which no two clash (two members of one var group never both play,
// and needs that cannot hold together are never both shown). Small sets, so every subset is tried.
function maxVisible(opts) {
  const n = opts.length;
  if (n > 16) return n;
  const clash = (x, y) => (x.g === y.g && x.m !== y.m) || needsClash(x.need, y.need, x.k === y.k);
  let best = 0;
  for (let mask = 1; mask < (1 << n); mask++) {
    const pick = opts.filter((_, i) => mask & (1 << i));
    if (pick.length <= best) continue;
    if (pick.every((x, i) => pick.slice(i + 1).every(y => !clash(x, y)))) best = pick.length;
  }
  return best;
}

// maxVisible with one member of each group chosen first (only one member of a var group plays, so its siblings' choices
// never show together): the most over every pick of members, each pick small enough to try every subset.
function maxVisibleG(opts) {
  const groups = new Map();
  for (const o of opts) { const ms = groups.get(o.g) || []; if (!ms.includes(o.m)) ms.push(o.m); groups.set(o.g, ms); }
  let picks = [new Map()];
  for (const [g, ms] of groups) if (ms.length > 1) { picks = picks.flatMap(p => ms.map(m => new Map([...p, [g, m]]))); if (picks.length > 256) return maxVisible(opts); }
  let best = 0;
  for (const p of picks) best = Math.max(best, maxVisible(opts.filter(o => !p.has(o.g) || p.get(o.g) === o.m)));
  return best;
}

export function check(dir = DEFAULT_DIR, opts = {}) {
  const L = opts.loaded || loadPacks(dir);
  const errors = [], warnings = [];
  const sk = !!opts.skeleton;
  const say = (code, file, path, msg) => {
    if (sk && SKELETON_OFF.has(code)) return;
    (WARN.has(code) || opts.warnOnly?.has?.(code) ? warnings : errors).push({code, file, path: path || '', msg});
  };
  const warn = (code, file, path, msg) => { if (!(sk && SKELETON_OFF.has(code))) warnings.push({code, file, path: path || '', msg}); };
  for (const e of L.errors) say(e.code, e.file, e.path, e.msg);
  const T = L.tour || {};
  const M = model(L);
  const P = M.P;
  const packCodes = new Set(Object.keys(P));
  const near = !Object.keys(P).length && !arr(T.legs).length;

  // ---------- pending packs ----------
  // Content lands a pack at a time (tech.md 7: C0 writes tour.json before C1-C14 write the packs). A pack the calendar
  // names (and tr and mia) is pending while its folder, or its people.json (and city.json for a town or Miami), does not
  // exist yet. References into a pending pack (its places, people, beats, cards, flags, sides), its seams, and names in
  // lines that its files would vouch for, are tallied into one WARN [PENDING] per pending pack instead of an error each.
  // People who do not exist while any roster is pending are tallied under "people", one WARN [PENDING] per file that names
  // them. Packs that exist are checked in full.
  // --complete (opts.complete, for the merge gate) reports every one of them as the error it would otherwise be.
  const expected = new Set([...(M.legs.length ? ['tr', 'mia'] : []), ...M.legs.map(g => g.c).filter(c => typeof c === 'string')]);
  const pendWhy = {};
  for (const c of expected) {
    const pk = P[c];
    if (!pk) { pendWhy[c] = 'no folder'; continue; }
    const miss = [...(c === 'tr' ? [] : pk.city ? [] : ['city.json']), ...(pk.people ? [] : ['people.json'])];
    if (miss.length) pendWhy[c] = 'no ' + miss.join(' or ');
  }
  const pendingPacks = new Set(Object.keys(pendWhy));
  const rosterPending = Object.values(pendWhy).some(w => /folder|people/.test(w));
  const pendTally = {};
  // Press question ids (seam.press), across every pack: checked against each other here and against every other id once
  // the items are read (DUPID).
  const pressAll = new Map();
  const pendPack = c => typeof c === 'string' && pendingPacks.has(c) ? c : null;
  const pendPerson = k => typeof k === 'string' && rosterPending && !M.people[k] && /^[a-z][a-z0-9]{1,9}$/.test(k) ? 'people' : null;
  // A flag, beat, card or side id's owner: its pack code or its person (nico_envelope_seen).
  const pendId = id => { if (typeof id !== 'string') return null; const pre = id.split('_')[0]; return pendPack(pre) || (packCodes.has(pre) || M.people[pre] ? null : pendPerson(pre)); };
  const pendOr = (key, code, file, path, msg, who) => {
    if (!key || opts.complete) return code ? say(code, file, path, msg) : undefined;
    const t = pendTally[key] ||= {n: 0, who: new Set(), files: {}};
    t.n++;
    if (who) t.who.add(who);
    // People not written yet are filed under the file that names them.
    if (key === 'people' && file) { const ft = t.files[file] ||= {n: 0, who: new Set()}; ft.n++; if (who) ft.who.add(who); }
  };

  // ---------- tour.json ----------
  const tf = 'tour.json';
  for (const k of Object.keys(T)) if (!KEYS.tour.includes(k)) say('SHAPE', tf, k, `unknown key "${k}"`);
  if (T.v !== 1) say('SHAPE', tf, 'v', 'v must be 1');
  if (near) return {errors, warnings};
  const crimeTags = new Set(arr(T.crimeTags));
  const ban = T.ban || {};
  const kindsOK = ['home', 'race', 'epi'];
  const legIds = new Set();
  let prevEnd = null;
  M.legs.forEach((g, i) => {
    const p = `legs[${i}]`;
    for (const k of Object.keys(g)) if (k !== 'li' && !KEYS.leg.includes(k)) say('SHAPE', tf, p, `unknown key "${k}"`);
    if (typeof g.id !== 'string' || !/^(L|R)\d+$|^EPI$/.test(g.id)) say('ID', tf, p + '.id', `leg id "${g.id}" must be L<n>, R<n> or EPI`);
    if (legIds.has(g.id)) say('DUPID', tf, p + '.id', `leg ${g.id} twice`);
    legIds.add(g.id);
    if (!kindsOK.includes(g.kind)) say('SHAPE', tf, p + '.kind', `kind must be one of ${kindsOK.join(', ')}`);
    if (!P[g.c]) pendOr(pendPack(g.c), 'REF', tf, p + '.c', `leg ${g.id} names pack "${g.c}", which has no folder`);
    if (g.kind !== 'epi' && !(T.weeks || {})[g.week]) say('REF', tf, p + '.week', `leg ${g.id} names week "${g.week}", which tour.json weeks does not have`);
    if (typeof g.days !== 'number' || g.days < 1) say('SHAPE', tf, p + '.days', 'days must be a positive number');
    for (const x of arr(g.crew)) if (!M.people[x]) pendOr(pendPerson(x), 'REF', tf, p + '.crew', `crew "${x}" is not a person`, x); else if (M.people[x].c === g.c) say('SCOPE', tf, p + '.crew', `${x} is already of pack ${g.c}`);
    if (g.next && !M.legById[g.next]) say('REF', tf, p + '.next', `next leg "${g.next}" does not exist`);
    const d = Date.parse(g.from);
    if (Number.isNaN(d)) say('LEGS', tf, p + '.from', `from "${g.from}" is not a date`);
    else {
      if (prevEnd != null && d < prevEnd) say('LEGS', tf, p + '.from', `leg ${g.id} starts before the leg before it ends (legs must be in date order without overlap)`);
      prevEnd = d + (g.days || 1) * 864e5;
    }
    if (g.kind === 'race' && typeof g.stop !== 'number') say('LEGS', tf, p + '.stop', `race leg ${g.id} needs stop, an index into PRO_TOUR`);
    if (g.limit && !['normal', 'restraint', 'kissOnly'].includes(g.limit)) say('SHAPE', tf, p + '.limit', 'limit must be normal, restraint or kissOnly');
  });
  for (const [w, wk] of Object.entries(T.weeks || {})) for (const k of Object.keys(wk || {})) {
    const m = /^(\d)([a-z])$/.exec(k);
    if (!m || !SLOTS.includes(m[2])) say('SHAPE', tf, `weeks.${w}.${k}`, `week key "${k}" must be a day and a slot, like 3a`);
  }
  const proTour = opts.proTour !== undefined ? opts.proTour : readConst(join(ROOT, 'src/game/courses.js'), 'PRO_TOUR');
  if (!Array.isArray(proTour)) warn('LEGS', tf, 'legs', 'not checked: PRO_TOUR not defined yet');
  else {
    const race = M.legs.filter(g => g.kind === 'race');
    if (race.length !== proTour.length) say('LEGS', tf, 'legs', `${race.length} race legs but PRO_TOUR has ${proTour.length} stops`);
    race.forEach((g, i) => {
      if (g.stop !== i) say('LEGS', tf, `legs[${g.li}].stop`, `race leg ${g.id} is stop ${g.stop}, but it is race ${i} in calendar order`);
      if (proTour[g.stop] && proTour[g.stop].c !== g.c) say('LEGS', tf, `legs[${g.li}].c`, `PRO_TOUR[${g.stop}].c is "${proTour[g.stop].c}", not "${g.c}"`);
    });
  }

  // ---------- roster ----------
  const racers = opts.racers !== undefined ? opts.racers : readConst(join(ROOT, 'src/game/core.js'), 'RACERS') || [];
  const rosterWords = new Set();
  for (const r of racers) for (const w of [r.name, ...(r.full || '').split(/\s+/)]) if (w) rosterWords.add(w);
  const rosterRe = rosterWords.size ? new RegExp(`(?<![A-Za-z0-9])(${[...rosterWords].map(esc).join('|')})(?![A-Za-z0-9])`) : null;
  const rivals = opts.rivals !== undefined ? opts.rivals : readConst(join(ROOT, 'src/game/core.js'), 'RIVALS');
  // The bible's tables (MIN) and its cameos (MIN, PRESENCE).
  const bib = opts.bible === false ? {} : opts.bible || bibleBeats();

  // ---------- people ----------
  const people = M.people;
  for (const d of M.dupPeople) say('DUPID', `${d.c}/people.json`, d.id, `person "${d.id}" is already in pack ${d.was}`);
  const setIds = M.setIds();
  const roles = M.roles();
  const allPlaceIds = {};
  for (const c of packCodes) allPlaceIds[c] = new Set(Object.keys(M.places(c)));
  const placeOK = (ref, c, {roleOK = true, setOK = true, crossOK = true} = {}) => {
    if (typeof ref !== 'string') return false;
    if (ref.startsWith('@')) return roleOK && (roles.has(ref.slice(1)) || ref === '@shop');
    const m = /^([a-z]{2,3}):([a-z][a-z0-9]*)$/.exec(ref);
    if (m && crossOK && pendPack(m[1]) && !opts.complete) { pendOr(m[1]); return true; }
    if (m) return crossOK && !!allPlaceIds[m[1]]?.has(m[2]);
    if (setIds.has(ref)) return setOK;
    return !!allPlaceIds[c]?.has(ref);
  };
  const legRuleCheck = (v, file, path) => { const {bad} = M.legsOf(v); for (const b of bad) say('LEGRULE', file, path, `"${b}" is not a leg id or one of home, road, abroad, usroad`); };
  const schedCheck = (id, c, sched, file, path, follow) => {
    if (!Array.isArray(sched)) { say('SHAPE', file, path, 'sched must be a list of rows'); return; }
    sched.forEach((row, i) => {
      const rp = `${path}[${i}]`;
      if (!Array.isArray(row) || row.length < 3 || row.length > 4 || typeof row[1] !== 'number' || typeof row[2] !== 'number' || row[1] >= row[2] || row[1] < 0 || row[2] > 48) {
        say('SHAPE', file, rp, 'a schedule row is [place, from, to, rule] with 0 <= from < to <= 48'); return;
      }
      const where = row[0];
      if (follow) {
        if (typeof where !== 'string' || !(where.startsWith('@') || setIds.has(where))) say('SCOPE', file, rp, `a follow schedule uses only @role rows and travel sets, not "${where}"`);
      } else if (!placeOK(where, c, {crossOK: true})) say('SCHED', file, rp, `"${where}" does not resolve in pack ${c}`);
      else if (c === 'tr' && typeof where === 'string' && !where.startsWith('@') && !setIds.has(where) && !where.includes(':')) say('SCHED', file, rp, `a tr person's row needs @role, a travel set or <c>:<place>`);
      const rule = row[3];
      if (rule != null) {
        if (!isObj(rule)) { say('SHAPE', file, rp, 'the rule must be an object'); return; }
        for (const k of Object.keys(rule)) if (!['wd', 'd', 'dow', 'leg', 'when', 'wear', 'faction'].includes(k)) say('SHAPE', file, `${rp}[3].${k}`, `unknown rule key "${k}"`);
        // wear: the outfit (a name in this person's wear) this row's kit is dressed in.
        if (rule.wear != null) { const pw = people[id]?.p.wear; if (typeof rule.wear !== 'string' || rule.wear === 'byLeg' || !(isObj(pw) && typeof pw[rule.wear] === 'string')) say('WEAR', file, `${rp}[3].wear`, `"${rule.wear}" is not an outfit in ${id}'s wear`); }
        if (rule.leg != null) legRuleCheck(rule.leg, file, `${rp}[3].leg`);
        if (rule.faction != null) {
          if (!(typeof rule.faction === 'string' || (Array.isArray(rule.faction) && rule.faction.every(x => typeof x === 'string')))) say('SHAPE', file, `${rp}[3].faction`, 'faction is a lane or list of lanes');
          else for (const x of arr(rule.faction)) if (!FACTIONS.includes(x) && x !== 'none') say('SHAPE', file, `${rp}[3].faction`, `faction "${x}" is not one of ${FACTIONS.join(', ')} or none`);
        }
        if (rule.when) checkWhen(rule.when, file, `${rp}[3].when`, {c, k: id});
      }
    });
    for (const d of deadRows(M, sched)) say('DEADROW', file, `${path}[${d.i}]`, `row can never be chosen: ${d.why}`);
  };
  // Roles with power over your result or your freedom (bible 1.4). A ship's officer (first, second, deck...) is crew, not law.
  const LEVER = /scrutineer|steward|\bofficial\b|(?<!\b(?:first|second|third|chief|deck|petty|flight|warrant|executive|medical|press|marketing|financial|operating) )\bofficers?\b|police|detective|sergeant|marshal|judge|referee|race director|\bcops?\b|customs/i;

  // ---------- Phase B registries (branch gates, districts, routes, invites) ----------
  const branchCfg = T.rules?.branch;
  const branchGates = isObj(branchCfg?.gates) ? branchCfg.gates : {};
  const codeFlags = new Set(CODEFLAGS);
  for (const [g, cfg] of Object.entries(branchGates)) if (GATE_IDS.includes(g) && isObj(cfg)) {
    codeFlags.add(`br_${g}_none`);
    for (const r of arr(cfg.routes)) if (typeof r === 'string') codeFlags.add(`br_${g}_${r}`);
  }
  const allDistricts = new Set();
  for (const c of packCodes) if (isObj(P[c]?.city?.districts)) for (const did of Object.keys(P[c].city.districts)) allDistricts.add(did);
  const routeSets = new Set(), routeReads = new Set(), routeThenLeads = new Set(), inviteSources = new Set();
  if (isObj(branchCfg?.fork?.invite)) for (const d of Object.values(branchCfg.fork.invite)) if (typeof d === 'string') inviteSources.add(d);
  if (typeof branchGates.g1?.blood?.invite === 'string') inviteSources.add(branchGates.g1.blood.invite);
  const culpritOK = x => typeof x === 'string' && (people.nico && people.boyd ? ['nico', 'boyd'].includes(x) : !!people[x]);
  const checkRouteSpec = (spec, file, path) => {
    if (typeof spec !== 'string' || !spec.includes(':')) { say('ROUTE', file, path, `route "${spec}" must be "<gate>:<route>"`); return; }
    const i = spec.indexOf(':'), g = spec.slice(0, i), r = spec.slice(i + 1);
    const cfg = branchGates[g];
    if (!isObj(cfg)) { say('ROUTE', file, path, `gate "${g}" is not declared in rules.branch.gates`); return; }
    if (r !== '-' && r !== '*' && r !== 'none' && !arr(cfg.routes).includes(r)) say('ROUTE', file, path, `route "${r}" is not declared on gate ${g}`);
    else if (r !== '-' && r !== '*' && r !== 'none') routeReads.add(`${g}:${r}`);
  };

  // ---------- when and fx ----------
  const keepSets = new Set(), keepReads = [];
  const flagSets = {}, flagReads = [], cardSets = new Set(), sideSets = new Set(), cardReads = [], sideReads = [];
  // <pack>_<id>_met is engine-set only for a person who exists, in that pack.
  const metFlag = f => /^([a-z]{2,3})_([a-z][a-z0-9]{1,9})_met$/.exec(f);
  const knownFlag = f => codeFlags.has(f) || SIDES.some(x => f === 'tr_side_' + x) || (m => !!m && people[m[2]]?.c === m[1])(metFlag(f));
  const flagNameOK = f => {
    if (typeof f !== 'string' || !/^[a-z0-9_]+$/.test(f)) return false;
    const hv = /^hv_([a-z][a-z0-9]{1,9})$/.exec(f);
    if (hv) return !!people[hv[1]];
    const pre = f.split('_')[0];
    return f.includes('_') && (packCodes.has(pre) || M.legs.some(g => g.c === pre) || (people[pre] && people[pre].c === 'tr'));
  };
  const personRef = (k, file, path, what = 'person') => { if (typeof k !== 'string' || !people[k]) pendOr(pendPerson(k), 'REF', file, path, `${what} "${k}" does not exist`, k); };
  const notRival = (x, file, p) => pendOr(people[x] ? null : pendPerson(x), 'REF', file, p, `"${x}" is not a rival`, x);
  const rivalIds = new Set(Object.entries(people).filter(([, x]) => x.p.tour === true && x.p.ri != null).map(([k]) => k));
  // A part id: one of rules.parts (illegal and factory are always parts).
  const partOK = v => typeof v === 'string' && (v === 'illegal' || v === 'factory' || (!!T.rules?.parts && v in T.rules.parts && v !== '...'));
  function checkWhen(w, file, path, ctx = {}) {
    if (!isObj(w)) { say('WHEN', file, path, 'a condition must be an object'); return; }
    for (const [k, v] of Object.entries(w)) {
      const p = `${path}.${k}`;
      if (!(k in WHEN)) { say('WHEN', file, p, `unknown condition "${k}"`); continue; }
      if (k === 'cast') { say('WHEN', file, p, '"cast" is engine-only and refused in lines'); continue; }
      if (k === 'chance' && ctx.noChance) say('WHEN', file, p, `"chance" is refused in ${ctx.noChance}`);
      const t = WHEN[k];
      if (t === 'n' && typeof v !== 'number') say('WHEN', file, p, `"${k}" takes a number`);
      if (t === 'b' && typeof v !== 'boolean') say('WHEN', file, p, `"${k}" takes true or false`);
      if (t === 'o' && !isObj(v)) say('WHEN', file, p, `"${k}" takes an object`);
      if (t === 'k') { if (!(v === null || typeof v === 'string' || (Array.isArray(v) && v.every(x => x === null || typeof x === 'string')))) say('WHEN', file, p, `"${k}" takes a person id, a list, or null`); else for (const x of arr(v)) if (x !== null) personRef(x, file, p); }
      if (t === 's' && !(typeof v === 'string' || (Array.isArray(v) && v.every(x => typeof x === 'string')))) say('WHEN', file, p, `"${k}" takes a string or a list of strings`);
      if (['flag', 'noflag'].includes(k)) for (const f of arr(v)) flagReads.push({f, file, path: p, ctx});
      if (['since', 'sincer'].includes(k) && isObj(v)) for (const f of Object.keys(v)) flagReads.push({f, file, path: p, ctx});
      if (['met', 'notmet', 'with'].includes(k)) for (const x of arr(v)) personRef(x, file, p);
      if (['spo', 'jlo', 'woo', 'sto', 'stox', 'tk'].includes(k) && isObj(v)) for (const x of Object.keys(v)) personRef(x, file, p);
      if (k === 'tk' && isObj(v) && !Object.values(v).every(n => typeof n === 'number')) say('WHEN', file, p, 'tk is {person: trust at least n}');
      if (k === 'chats' && isObj(v)) for (const [x, n] of Object.entries(v)) { personRef(x, file, p); if (!(Number.isInteger(n) && n >= 1)) say('WHEN', file, p, 'chats is {person: at least n chats had}, n a whole number from 1'); }
      if (k === 'dates' && isObj(v)) for (const [x, n] of Object.entries(v)) { personRef(x, file, p); if (!(Number.isInteger(n) && n >= 1)) say('WHEN', file, p, 'dates is {person: at least n dates played}, n a whole number from 1'); }
      if (k === 'leakd') { if (typeof v === 'string') personRef(v, file, p); else if (isObj(v) && Object.keys(v).length === 1 && typeof v.to === 'string') personRef(v.to, file, p); else if (typeof v !== 'boolean') say('WHEN', file, p, 'leakd takes true, false, a person id (a secret involving them) or {to: id} (one that reached them)'); }
      if (k === 'rr') {
        if (!Array.isArray(v) || v.length !== 2 || v[0] === v[1]) say('WHEN', file, p, 'rr is [first, second]: two rivals (or "you"), the first ahead of the second');
        else for (const x of v) if (x !== 'you' && !rivalIds.has(x)) notRival(x, file, p);
      }
      if (['ahead', 'behind', 'mahead', 'mbehind', 'contact', 'rdnf1'].includes(k)) for (const x of arr(v)) if (!rivalIds.has(x)) notRival(x, file, p);
      if (['rm1', 'rres', 'rpos', 'rposx', 'crownp', 'grudge', 'respect', 'h2h'].includes(k) && isObj(v)) for (const x of Object.keys(v)) if (!rivalIds.has(x)) notRival(x, file, p);
      if (k === 'leg') legRuleCheck(v, file, p);
      if (k === 'legx' && !M.legById[v]) say('REF', file, p, `leg "${v}" does not exist`);
      if ((k === 'c' || k === 'visited')) for (const x of arr(v)) if (!packCodes.has(x)) pendOr(pendPack(x), 'REF', file, p, `pack "${x}" does not exist`);
      if (k === 'slot') for (const x of arr(v)) if (!SLOTS.includes(x)) say('WHEN', file, p, `slot "${x}" is not m, a, e or n`);
      if (k === 'mood') for (const x of arr(v)) if (!MOODS.includes(x)) say('WHEN', file, p, `mood "${x}" is not up, flat, down or cold`);
      if (k === 'ph') for (const x of arr(v)) if (!['home', 'week', 'raceday', 'post', 'gap', 'epi'].includes(x)) say('WHEN', file, p, `phase "${x}" is unknown`);
      if (k === 'res' && isObj(v)) {
        for (const x of Object.keys(v)) if (!['band', 'p', 'px', 'crash', 'rescue'].includes(x)) say('WHEN', file, p, `res takes band, p, px, crash, rescue, not "${x}"`);
        for (const b of arr(v.band)) if (!BANDS.includes(b)) say('WHEN', file, p, `band "${b}" is not one of ${BANDS.join(', ')}`);
      }
      if (k === 'seen' || k === 'notseen') for (const x of arr(v)) seenRefs.push({x, file, path: p});
      if (k === 'at' && ctx.c) for (const x of arr(v)) if (!placeOK(x, ctx.c)) say('REF', file, p, `place "${x}" does not exist in ${ctx.c}`);
      if ((k === 'part' || k === 'nopart') && (typeof v === 'string' || Array.isArray(v))) for (const x of arr(v)) if (!partOK(x)) say('REF', file, p, `part "${x}" is not in rules.parts`);
      if (k === 'card') for (const x of arr(v)) cardReads.push({x, file, path: p});
      if (k === 'side') for (const x of arr(v)) {
        if (!SIDES.includes(x)) say('WHEN', file, p, `side "${x}" is not one of ${SIDES.join(', ')}` + (/^tr_side_/.test(String(x)) ? ` (write "${String(x).slice(8)}"; tr_side_<id> is the flag)` : ''));
        else if (x !== 'default') sideReads.push({x, file, path: p});
      }
      if (k === 'keep') for (const x of arr(v)) keepReads.push({x, file, path: p});
      // The consequence spine.
      if (k === 'faction') for (const x of arr(v)) if (!FACTIONS.includes(x) && x !== 'none') say('WHEN', file, p, `faction "${x}" is not one of ${FACTIONS.join(', ')} or none`);
      if (k === 'heard') for (const x of arr(v)) if (typeof x !== 'string' || !TAG_RE.test(x)) say('WHEN', file, p, `heard takes gossip tags, not "${x}"`);
      if (k === 'ban' && ctx.c) for (const x of arr(v)) if (!placeOK(x, ctx.c)) say('REF', file, p, `place "${x}" does not exist in ${ctx.c}`);
      if (k === 'rumor') {
        if (typeof v === 'string') { if (!TAG_RE.test(v)) say('WHEN', file, p, `rumor takes a gossip tag, not "${v}"`); }
        else if (!isObj(v)) say('WHEN', file, p, 'rumor is a gossip tag, or {tag, target, leaked}');
        else {
          for (const x of Object.keys(v)) if (!['tag', 'target', 'leaked'].includes(x)) say('WHEN', file, p, `rumor takes tag, target, leaked, not "${x}"`);
          for (const x of arr(v.tag)) if (typeof x !== 'string' || !TAG_RE.test(x)) say('WHEN', file, p, `rumor tag "${x}" is not a gossip tag`);
          if (v.target != null) personRef(v.target, file, p);
          if (v.leaked != null && typeof v.leaked !== 'boolean') say('WHEN', file, p, 'rumor leaked is true or false');
        }
      }
      if (k === 'ultopen' && !(typeof v === 'boolean' || (typeof v === 'string' && /^[a-z0-9_]+$/.test(v)))) say('WHEN', file, p, 'ultopen takes true, false, a demand id, or pay, drop or beat');
      if (k === 'district') for (const x of arr(v)) if (typeof x !== 'string' || !ID_RE.test(x)) say('WHEN', file, p, `district "${x}" is not a district or place id`);
      if (k === 'clock') for (const x of arr(v)) if (!CLOCKS.includes(x)) say('WHEN', file, p, `clock "${x}" is not one of ${CLOCKS.join(', ')}`);
      // Phase B conditions.
      if (k === 'route') {
        if (!(typeof v === 'string' || (Array.isArray(v) && v.every(x => typeof x === 'string')))) say('ROUTE', file, p, 'route takes "<gate>:<route>" or a list of them');
        else for (const x of arr(v)) checkRouteSpec(x, file, p);
      }
      if (k === 'culprit' && (typeof v === 'string' || Array.isArray(v))) {
        if (!isObj(branchGates.g2)) say('ROUTE', file, p, 'culprit requires gate g2 to be declared');
        else for (const x of arr(v)) if (!culpritOK(x)) say('ROUTE', file, p, `"${x}" is not a valid Gate 2 culprit`);
      }
      if (k === 'evidence' && isObj(v)) {
        for (const [g, b] of Object.entries(v)) {
          if (!isObj(branchGates[g])) say('ROUTE', file, `${p}.${g}`, `evidence names undeclared gate "${g}"`);
          if (typeof b !== 'boolean') say('ROUTE', file, `${p}.${g}`, 'evidence value must be true or false');
        }
      }
      if (k === 'fork' && isObj(v)) {
        for (const [rk, rv] of Object.entries(v)) {
          if (!(typeof rv === 'string' || (Array.isArray(rv) && rv.every(x => typeof x === 'string')))) say('ROUTE', file, `${p}.${rk}`, 'fork value must be won, lost, dnf or a list of them');
          else for (const x of arr(rv)) if (!FORK_RES.includes(x)) say('ROUTE', file, `${p}.${rk}`, `fork outcome "${x}" is not won, lost or dnf`);
        }
      }
      if ((k === 'invite' || k === 'shut') && (typeof v === 'string' || Array.isArray(v))) {
        for (const d of arr(v)) if (!allDistricts.has(d)) say('ROUTE', file, p, `district "${d}" is not declared in any city.json districts`);
      }
      if (k === 'ending' && (typeof v === 'string' || Array.isArray(v))) {
        if (!isObj(branchGates.g5)) say('ROUTE', file, p, 'ending requires gate g5 to be declared');
        else for (const x of arr(v)) if (!arr(branchGates.g5.routes).includes(x)) say('ROUTE', file, p, `ending "${x}" is not a declared g5 route`);
      }
    }
  }
  const seenRefs = [], cueRefs = [], runRefs = [], showRefs = [];
  function checkFx(fx, file, path, ctx = {}) {
    if (!isObj(fx)) { say('FX', file, path, 'an effect must be an object'); return; }
    for (const [k, v] of Object.entries(fx)) {
      const p = `${path}.${k}`;
      if (!FX.has(k)) { say('FX', file, p, `unknown effect "${k}"`); continue; }
      if (k === 'flag') for (const f of arr(v)) {
        if (!flagNameOK(f)) pendOr(pendId(f), 'ID', file, p, `flag "${f}" must start with a pack code or a tr person's id and _ (or be hv_<id>)`);
        // Engine flags are set by the engine only (tech.md 6.1), except tr_case_tip, which beats also set (bible 7.2).
        if (typeof f === 'string' && f !== 'tr_case_tip' && (codeFlags.has(f) || metFlag(f))) say('FX', file, p, `flag "${f}" is set by the engine, never by an fx`);
        (flagSets[f] ||= []).push({file, path: p, ctx});
      }
      if (k === 'unflag') for (const f of arr(v)) {
        if (typeof f === 'string' && /^br_g[1-5]_/.test(f)) say('GATEFLAG', file, p, `gate mirror flag "${f}" cannot be unset`);
      }
      if (['bk', 'tk', 'spk', 'jlk', 'wok', 'romk', 'memk'].includes(k) && isObj(v)) for (const x of Object.keys(v)) personRef(x, file, p);
      if (['grudge', 'respect', 'rform', 'fear'].includes(k) && isObj(v)) for (const x of Object.keys(v)) if (!rivalIds.has(x)) notRival(x, file, p);
      if (k === 'holder' || k === 'meet') personRef(v, file, p);
      if (k === 'cue') for (const x of arr(v)) cueRefs.push({x, file, path: p});
      if (k === 'run') runRefs.push({x: v, file, path: p, c: ctx.c, it: ctx.it});
      if (k === 'show') { if (typeof v !== 'string') say('FX', file, p, 'show is a show id'); else showRefs.push({x: v, file, path: p}); }
      if (k === 'part' && !partOK(v)) say('REF', file, p, `part "${v}" is not in rules.parts`);
      if ((k === 'spon' || k === 'unspon') && typeof v === 'string' && !(T.rules?.sponsors && v in T.rules.sponsors)) say('REF', file, p, `sponsor "${v}" is not in rules.sponsors`);
      if (k === 'card') for (const x of arr(v)) {
        cardSets.add(x);
        // A card id follows the flag rule (bible 1.1, 2.8: doh_card_hamad): a pack code and _.
        // A pending pack's code (pat_card_envelope before pat/ is written) is waived into that pack's PENDING tally.
        if (typeof x !== 'string' || !/^[a-z]{2,3}_[a-z0-9_]+$/.test(x)) say('ID', file, p, `card "${x}" must start with a pack code and _ (doh_card_hamad)`);
        else if (!packCodes.has(x.split('_')[0])) pendOr(pendPack(x.split('_')[0]), 'ID', file, p, `card "${x}" must start with a pack code and _ (doh_card_hamad)`);
      }
      if (k === 'keep') for (const x of arr(v)) keepSets.add(x);
      if (k === 'side') {
        if (typeof v !== 'string' || !SIDES.includes(v) || v === 'default') say('FX', file, p, `side is one of ${SIDES.filter(x => x !== 'default').join(', ')}` + (/^tr_side_/.test(String(v)) ? ` (write "${String(v).slice(8)}"; tr_side_<id> is the flag)` : v === 'default' ? ' (default is set by the engine when R7 ends with no side)' : ''));
        sideSets.add(v);
      }
      if (k === 'sold' && !['ski', 'bay7'].includes(v)) say('FX', file, p, 'sold is "ski" or "bay7"');
      if (k === 'go' && typeof v === 'string' && ctx.c && !placeOK(v, ctx.c)) say('REF', file, p, `place "${v}" does not exist`);
      if (k === 'secret') {
        if (!(Array.isArray(v) && v.length >= 2)) say('FX', file, p, 'secret is [o, w, kind], or ["told", n]');
        else if (v[0] === 'told') { if (v.length !== 2 || typeof v[1] !== 'number') say('FX', file, p, 'secret:["told", n] adds n to the told secret'); }
        else {
          if (v[0] !== '*') personRef(v[0], file, p);
          if (typeof v[1] !== 'number') say('FX', file, p, 'secret is [o, w, kind]: w is a number');
          if (v.length > 3 || (v[2] != null && !['love', 'crime'].includes(v[2]))) say('FX', file, p, `secret kind "${v[2]}" is not love or crime`);
        }
      }
      if (k === 'leak' && !(v === true || v === 'told' || v === 'heaviest')) say('FX', file, p, 'leak is true, "told" or "heaviest"');
      if ((k === 'jlall' || k === 'know') && typeof v !== 'number') say('FX', file, p, `"${k}" takes a number`);
      if (k === 'know' && typeof v === 'number' && ![30, 50, 70, 1, 2, 3].includes(v)) say('FX', file, p, 'know names a trust reveal (1-3, or 30, 50, 70)');
      // A throw band may say what each verdict does (GDD 6.5): ok (landed clean), review (too obvious), out (outside the
      // band) and cross (the double-cross), each an fx the engine applies when the band is judged.
      if (k === 'band' && isObj(v)) {
        for (const x of Object.keys(v)) if (!['lo', 'hi', 'moto', 'vs', 'behind', 'fee', 'ok', 'review', 'out', 'cross'].includes(x)) say('FX', file, `${p}.${x}`, `band takes lo, hi, moto, vs, behind, fee, ok, review, out, cross, not "${x}"`);
        for (const o of ['ok', 'review', 'out', 'cross']) if (v[o] != null) { if (isObj(v[o])) checkFx(v[o], file, `${p}.${o}`, ctx); else say('FX', file, `${p}.${o}`, `band ${o} is an fx object`); }
        // The band itself: places lo to hi (whole numbers, 1 to 12, lo no more than hi), in moto (a positive whole number),
        // and vs, when given, one of the rivals (tour people with ri: camille, nico).
        // Or relative: behind (a rival's id) is landed by finishing behind that rival in the moto (GDD 6.5, "behind Nico in
        // moto 2"); it takes no lo, hi or vs.
        const place = x => Number.isInteger(x) && x >= 1 && x <= 12;
        if (v.behind != null) {
          if (v.lo != null || v.hi != null || v.vs != null) say('FX', file, p, 'a band with behind takes no lo, hi or vs');
          if (typeof v.behind !== 'string') say('FX', file, `${p}.behind`, 'band behind is a rival\'s id');
          else if (!rivalIds.has(v.behind)) pendOr(rivalIds.size ? null : pendPack('tr') || pendPerson(v.behind), 'FX', file, `${p}.behind`, `band behind "${v.behind}" is not a rival (${[...rivalIds].join(' or ') || 'none yet'})`);
        } else if (!place(v.lo) || !place(v.hi)) say('FX', file, p, 'band lo and hi are whole places from 1 to 12');
        else if (v.lo > v.hi) say('FX', file, p, `band lo ${v.lo} is above hi ${v.hi}`);
        if (v.moto != null && !(Number.isInteger(v.moto) && v.moto >= 1)) say('FX', file, `${p}.moto`, 'band moto is a positive whole number');
        if (v.vs != null) {
          if (typeof v.vs !== 'string') say('FX', file, `${p}.vs`, 'band vs is a rival\'s id');
          else if (!rivalIds.has(v.vs)) pendOr(rivalIds.size ? null : pendPack('tr') || pendPerson(v.vs), 'FX', file, `${p}.vs`, `band vs "${v.vs}" is not a rival (${[...rivalIds].join(' or ') || 'none yet'})`);
        }
      }
      if (k === 'band' && isObj(v) && Array.isArray(T.rules?.band?.fee) && typeof v.fee === 'number') {
        const [lo, hi] = T.rules.band.fee; if (v.fee < lo || v.fee > hi) say('FX', file, p, `band fee ${v.fee} is outside rules.band.fee`);
      }
      if (k === 'bet' && isObj(v) && !['top3', 'win'].includes(v.on)) say('FX', file, p, 'bet.on must be top3 or win');
      // debt: {who: dollars (negative pays down) | "favour" (one more owed) | "clear" (dollars and favours to zero)}.
      if (k === 'debt') { if (!isObj(v)) say('FX', file, p, 'debt is {who: n | "favour" | "clear"}'); else for (const [w, n] of Object.entries(v)) {
        if (!(typeof n === 'number' || n === 'favour' || n === 'clear')) say('FX', file, p, `debt.${w} is a number, "favour" or "clear"`);
        if (w !== 'boyd' && w !== 'vos' && !people[w]) personRef(w, file, p);
      } }
      if (k === 'trav' || k === 'epi' || k === 'excl' || k === 'hid') {/* values are checked by the engine */}
      // ---------- the consequence spine ----------
      // rumor: a gossip tag, or {tag, x, secret, witness, about, w, feed}. x is the line people say (never the player's
      // name: gossip may be about crime); about is who it is about (the owner unless given; null for nobody); witness is
      // who saw a secret (a person, or false for nobody). A tag about romance is never about someone young.
      if (k === 'rumor') {
        const o = typeof v === 'string' ? {tag: v} : v;
        if (!isObj(o) || typeof o.tag !== 'string' || !TAG_RE.test(o.tag)) say('FX', file, p, 'rumor is a gossip tag (lowercase, 2 to 20 letters), or {tag, x, secret, witness, about, w, feed}');
        else {
          for (const x of Object.keys(o)) if (!['tag', 'x', 'secret', 'witness', 'about', 'w', 'feed'].includes(x)) say('FX', file, `${p}.${x}`, `rumor takes tag, x, secret, witness, about, w, feed, not "${x}"`);
          if (o.x != null && (typeof o.x !== 'string' || /\{(me|mylast)\}/.test(o.x))) say('CRIMEME', file, `${p}.x`, 'a rumour line is a string and never prints {me} or {mylast}');
          if (o.about != null) personRef(o.about, file, `${p}.about`);
          if (o.witness != null && o.witness !== false) personRef(o.witness, file, `${p}.witness`);
          if (o.w != null && typeof o.w !== 'number') say('FX', file, `${p}.w`, 'rumor w (how much it matters) is a number');
          const who = o.about !== undefined ? o.about : ctx.k;
          if (ROM_TAGS.includes(o.tag) && typeof who === 'string' && people[who] && (M.youngOf(who) || people[who].p.rom !== 1 || arr(people[who].p.shield).includes('romance')))
            say('YOUNG', file, p, `rumor "${o.tag}" is about romance, and ${who} is never romanced`);
        }
      }
      if ((k === 'hush' || k === 'spread') && !(v === true || (typeof v === 'string' && TAG_RE.test(v)))) say('FX', file, p, `${k} is true or a gossip tag`);
      if ((k === 'faction' || k === 'betray') && !FACTIONS.includes(v)) say('FX', file, p, `${k} is one of ${FACTIONS.join(', ')}`);
      // lock: days (1 to 5), "ban", or {days, ban, why, amend}. amend is the way back: "none", or {pay: dollars},
      // {race: 1} or {ditch: person} (several may be given).
      if (k === 'lock') {
        const okDays = n => Number.isInteger(n) && n >= 1 && n <= 5;
        if (isObj(v)) {
          for (const x of Object.keys(v)) if (!['days', 'ban', 'why', 'amend'].includes(x)) say('FX', file, `${p}.${x}`, `lock takes days, ban, why, amend, not "${x}"`);
          if (v.days != null && !okDays(v.days)) say('FX', file, `${p}.days`, 'lock days is a whole number from 1 to 5');
          if (v.why != null && (typeof v.why !== 'string' || !TAG_RE.test(v.why))) say('FX', file, `${p}.why`, 'lock why is a short lowercase code');
          if (v.amend != null && v.amend !== 'none') {
            if (!isObj(v.amend) || !Object.keys(v.amend).length) say('FX', file, `${p}.amend`, 'amend is "none", or {pay: dollars}, {race: 1} or {ditch: person}');
            else for (const [a, x] of Object.entries(v.amend)) {
              if (a === 'pay') { if (!(typeof x === 'number' && x > 0)) say('FX', file, `${p}.amend.pay`, 'amend pay is a number of dollars'); }
              else if (a === 'race') { if (x !== 1 && x !== true) say('FX', file, `${p}.amend.race`, 'amend race is 1'); }
              else if (a === 'ditch') personRef(x, file, `${p}.amend.ditch`);
              else say('FX', file, `${p}.amend.${a}`, `amend takes pay, race, ditch, not "${a}"`);
            }
          }
        } else if (!(v === 'ban' || okDays(v))) say('FX', file, p, 'lock is days (1 to 5), "ban", or {days, ban, why, amend}');
      }
      if (k === 'unlock' && v !== true) say('FX', file, p, 'unlock is true');
      // ban closes a place: true (the owner's own), a place, or {at, days, why}. unban opens one: true or a place.
      if (k === 'ban') {
        const at = isObj(v) ? v.at : v;
        if (isObj(v)) for (const x of Object.keys(v)) if (!['at', 'days', 'why'].includes(x)) say('FX', file, `${p}.${x}`, `ban takes at, days, why, not "${x}"`);
        if (isObj(v) && v.days != null && !(Number.isInteger(v.days) && v.days >= 1 && v.days <= 7)) say('FX', file, `${p}.days`, 'ban days is a whole number from 1 to 7');
        if (at !== true && typeof at !== 'string') say('FX', file, p, 'ban is true (the owner\'s own place), a place, or {at, days, why}');
        else if (typeof at === 'string' && ctx.c && !placeOK(at, ctx.c, {setOK: false})) say('REF', file, p, `place "${at}" does not exist`);
      }
      if (k === 'unban') {
        if (v !== true && typeof v !== 'string') say('FX', file, p, 'unban is true (every door the owner closed) or a place');
        else if (typeof v === 'string' && ctx.c && !placeOK(v, ctx.c, {setOK: false})) say('REF', file, p, `place "${v}" does not exist`);
      }
      // ov: [place, slots]: the owner is at that place that many slots from now (the next slot unless given).
      if (k === 'ov') {
        if (!Array.isArray(v) || v.length < 1 || v.length > 2 || typeof v[0] !== 'string' || (v[1] != null && !(Number.isInteger(v[1]) && v[1] >= 0 && v[1] <= 8))) say('FX', file, p, 'ov is [place, slots]: slots a whole number from 0 to 8');
        else if (ctx.c && !placeOK(v[0], ctx.c, {setOK: false})) say('REF', file, p, `place "${v[0]}" does not exist`);
      }
      if (k === 'offend' && !DEALBREAKERS.includes(v)) say('FX', file, p, `offend is one of ${DEALBREAKERS.join(', ')}`);
      // ult with an object is a demand: {id, tpl, o, n, slots, stake, label, shown}. Its id is the flag the engine sets
      // when a pay or beat demand is met, so it follows the flag rule.
      if (k === 'ult' && isObj(v)) {
        for (const x of Object.keys(v)) if (!['id', 'tpl', 'o', 'n', 'slots', 'stake', 'label', 'shown'].includes(x)) say('FX', file, `${p}.${x}`, `a demand takes id, tpl, o, n, slots, stake, label, shown, not "${x}"`);
        if (!DEMANDS.includes(v.tpl)) say('FX', file, `${p}.tpl`, `a demand's tpl is one of ${DEMANDS.join(', ')}`);
        if (v.tpl === 'pay' && !(typeof v.n === 'number' && v.n > 0)) say('FX', file, `${p}.n`, 'a pay demand has n, a number of dollars');
        if (v.tpl === 'drop' || v.tpl === 'beat') personRef(v.o, file, `${p}.o`);
        if (v.tpl === 'drop' && typeof ctx.k === 'string' && people[ctx.k] && (M.youngOf(ctx.k) || people[ctx.k].p.rom !== 1)) say('YOUNG', file, p, `a drop demand is a lover's: ${ctx.k} is never romanced`);
        if (v.slots != null && !(Number.isInteger(v.slots) && v.slots >= 1 && v.slots <= 16)) say('FX', file, `${p}.slots`, 'a demand\'s slots is a whole number from 1 to 16');
        if (v.stake != null && !STAKES.includes(v.stake)) say('FX', file, `${p}.stake`, `a demand's stake is one of ${STAKES.join(', ')}`);
        if (v.label != null && typeof v.label !== 'string') say('FX', file, `${p}.label`, 'a demand\'s label is a string');
        if (v.id != null) {
          if (!flagNameOK(v.id)) pendOr(pendId(v.id), 'ID', file, `${p}.id`, `demand id "${v.id}" must start with a pack code or a tr person's id and _`);
          else (flagSets[v.id] ||= []).push({file, path: p, ctx});
        }
      }
      // Phase B effects: route, clue, invite, uninvite.
      if (k === 'route') {
        if (!isObj(v) || Object.keys(v).length !== 1) say('ROUTE', file, p, 'route fx must be {<gate>: <route>} with one gate');
        else {
          const [[g, r]] = Object.entries(v);
          const cfg = branchGates[g];
          if (!isObj(cfg)) say('ROUTE', file, `${p}.${g}`, `gate "${g}" is not declared in rules.branch.gates`);
          else if (typeof r !== 'string' || !arr(cfg.routes).includes(r)) say('ROUTE', file, `${p}.${g}`, `route "${r}" is not declared on gate ${g}`);
          else routeSets.add(`${g}:${r}`);
        }
      }
      if (k === 'clue') {
        if (typeof v !== 'string') say('ROUTE', file, p, 'clue takes "<gate>" or "<gate>:<culprit>"');
        else {
          const [g, c] = v.split(':');
          if (!isObj(branchGates[g])) say('ROUTE', file, p, `clue names undeclared gate "${g}"`);
          else if (c != null && !culpritOK(c)) say('ROUTE', file, p, `clue culprit "${c}" is not valid`);
        }
      }
      if (k === 'invite') {
        const d = typeof v === 'string' ? v : isObj(v) ? v.d : null;
        if (typeof d !== 'string' || !allDistricts.has(d)) say('ROUTE', file, p, `invite district "${d}" is not declared in any city.json districts`);
        else {
          inviteSources.add(d);
          if (isObj(v)) {
            for (const x of Object.keys(v)) if (!['d', 'until'].includes(x)) say('FX', file, `${p}.${x}`, `invite takes d and until, not "${x}"`);
            if (v.until != null && !M.legById[v.until]) say('ROUTE', file, `${p}.until`, `invite until leg "${v.until}" does not exist`);
          }
        }
      }
      if (k === 'uninvite') {
        if (typeof v !== 'string' || !allDistricts.has(v)) say('ROUTE', file, p, `uninvite district "${v}" is not declared in any city.json districts`);
      }
    }
  }

  // ---------- packs: city, sets, people ----------
  for (const c of packCodes) {
    const pk = P[c];
    const cf = `${c}/city.json`;
    if (c !== 'tr') {
      if (!pk.city) { pendOr(pendPack(c), 'SHAPE', cf, '', `pack ${c} has no city.json`); }
      else {
        const city = pk.city;
        for (const k of Object.keys(city)) if (!KEYS.city.includes(k)) say('SHAPE', cf, k, `unknown key "${k}"`);
        if (city.c !== c) say('SHAPE', cf, 'c', `c must be "${c}"`);
        if (typeof city.world !== 'string') say('SHAPE', cf, 'world', 'world line missing');
        if (city.limit && !['normal', 'restraint'].includes(city.limit)) say('SHAPE', cf, 'limit', 'limit must be normal or restraint');
        if (typeof city.crime !== 'boolean') say('SHAPE', cf, 'crime', 'crime must be true or false');
        const pls = city.places || {};
        const declared = new Set();
        let venues = 0;
        for (const [id, pl] of Object.entries(pls)) {
          const pp = `places.${id}`;
          if (!ID_RE.test(id)) say('ID', cf, pp, `place id "${id}" must match ^[a-z][a-z0-9]{1,9}$`);
          if (setIds.has(id)) say('ID', cf, pp, `place id "${id}" is a travel-set id`);
          if (people[id]) say('ID', cf, pp, `place id "${id}" is a person id`);
          if (!isObj(pl)) { say('SHAPE', cf, pp, 'a place must be an object'); continue; }
          for (const k of Object.keys(pl)) if (!KEYS.place.includes(k)) say('SHAPE', cf, `${pp}.${k}`, `unknown key "${k}"`);
          if (!pl.p && !pl.pn) say('SHAPE', cf, pp, 'a place needs p (day) or pn (night)');
          if (!pl.dim && (!pl.p || !pl.pn)) say('SHAPE', cf, pp, 'a place needs both p and pn unless dim:1');
          for (const r of arr(pl.roles)) { if (!roles.has(r)) say('REF', cf, `${pp}.roles`, `role "${r}" is not in tour.json roles`); declared.add(r); }
          if (pl.venue === true) { venues++; if (!arr(pl.roles).includes('pits')) say('SHAPE', cf, pp, 'the venue must carry the pits role'); }
          for (const a of arr(pl.acts)) if (!arr(city.acts).some(x => x?.id === a)) say('REF', cf, `${pp}.acts`, `act "${a}" is not in acts`);
          if (pl.district != null && (typeof pl.district !== 'string' || !ID_RE.test(pl.district))) say('SHAPE', cf, `${pp}.district`, 'district is a lowercase id (2 to 10 letters and digits)');
        }
        const raceTown = M.legs.some(g => g.c === c && g.kind === 'race');
        if (raceTown) {
          for (const r of roles) if (!declared.has(r)) say('SHAPE', cf, 'places', `a race town declares every role; "${r}" is missing`);
          if (venues !== 1) say('SHAPE', cf, 'places', `exactly one place must be venue:true (found ${venues})`);
        }
        for (const [id, ev] of Object.entries(city.ev || {})) if (!pls[id]) say('REF', cf, `ev.${id}`, `place "${id}" does not exist`);
        for (const d of arr(city.drink)) if (!pls[d]) say('REF', cf, 'drink', `place "${d}" does not exist`);
        for (const [id, d] of Object.entries(city.dates || {})) {
          if (!LINE_ID.test(id) || !id.startsWith(c + '_')) say('ID', cf, `dates.${id}`, `date plan id "${id}" must start with ${c}_`);
          for (const k of Object.keys(d || {})) if (!KEYS.plan.includes(k)) say('SHAPE', cf, `dates.${id}.${k}`, `unknown key "${k}"`);
          if (d?.at && !pls[d.at] && !setIds.has(d.at)) say('REF', cf, `dates.${id}.at`, `place "${d.at}" does not exist`);
        }
        arr(city.acts).forEach((a, i) => {
          if (a?.at && !pls[a.at]) say('REF', cf, `acts[${i}].at`, `place "${a.at}" does not exist`);
        });
        if (city.lang && !Array.isArray(city.lang.safe)) say('SHAPE', cf, 'lang.safe', 'lang.safe must be a list of checked words');
        if (city.crime === false && pk.runs) say('CRIMEFREE', `${c}/runs.json`, '', 'a crime:false pack has no runs.json');
      }
    } else {
      for (const [id, s] of Object.entries(pk.sets || {})) {
        if (!arr(T.sets).includes(id)) say('REF', 'tr/sets.json', id, `set "${id}" is not in tour.json sets`);
        for (const k of Object.keys(s || {})) if (!KEYS.set.includes(k)) say('SHAPE', 'tr/sets.json', `${id}.${k}`, `unknown key "${k}"`);
        if (!s?.p && !s?.pn) say('SHAPE', 'tr/sets.json', id, 'a set needs p or pn');
      }
      for (const id of arr(T.sets)) if (!(pk.sets || {})[id]) say('REF', 'tr/sets.json', '', `set "${id}" from tour.json sets has no entry`);
      for (const [id, s] of Object.entries(pk.inserts || {})) {
        if (!/^[a-z][a-z0-9]{1,15}$/.test(id)) say('ID', 'tr/inserts.json', id, `insert id "${id}" must be lowercase letters and digits`);
        if (!s?.p) say('SHAPE', 'tr/inserts.json', id, 'an insert needs p');
      }
    }
    // people.json
    const pf = `${c}/people.json`;
    for (const [id, p] of Object.entries(pk.people || {})) {
      if (!isObj(p)) { say('SHAPE', pf, id, 'a person must be an object'); continue; }
      if (!ID_RE.test(id)) say('ID', pf, id, `person id "${id}" must match ^[a-z][a-z0-9]{1,9}$`);
      if (RESERVED.includes(id)) say('RESERVED', pf, id, `"${id}" is reserved (a real rider's name or a player word)`);
      for (const r of racers) if (id === String(r.name).toLowerCase()) say('RESERVED', pf, id, `"${id}" is a real rider's name`);
      if (setIds.has(id)) say('ID', pf, id, `person id "${id}" is a travel-set id`);
      for (const k of Object.keys(p)) if (!KEYS.person.includes(k)) say('SHAPE', pf, `${id}.${k}`, `unknown key "${k}"`);
      if (typeof p.n !== 'string') say('SHAPE', pf, `${id}.n`, 'n (the name) is required');
      if (typeof p.age !== 'number' || p.age < 18 || p.age > 99 || !Number.isInteger(p.age)) say('AGE', pf, `${id}.age`, 'age is required: a whole number, 18 or older');
      if (p.rom === 1 && typeof p.age === 'number' && p.age < 25) say('AGE', pf, `${id}.age`, `romanceable at ${p.age}: anyone with rom:1 is 25 or older`);
      if (p.rom != null && p.rom !== 0 && p.rom !== 1) say('SHAPE', pf, `${id}.rom`, 'rom is 0 or 1');
      if (typeof p.age === 'number' && p.age < 25 && p.young === false) say('YOUNG', pf, `${id}.young`, 'young is set for anyone under 25');
      if (M.youngOf(id) && p.rom === 1) say('YOUNG', pf, `${id}.rom`, 'a young person is never romanceable');
      if (p.town != null && (!TOWN.includes(p.town) || c === 'tr' || c === 'mia')) say('SHAPE', pf, `${id}.town`, `town is one of ${TOWN.join(', ')}, only for town people`);
      if (p.tour != null && c !== 'tr') say('SHAPE', pf, `${id}.tour`, 'tour:true is for shared-pack people only');
      // A tr person is in a town only through tour:true (their schedule resolves there) or trav:true (always with you), so
      // one with neither is never anywhere (tech.md 2.4, 4.4). A bible cameo is exempt.
      if (c === 'tr' && p.tour !== true && p.trav !== true && !bib.cameo?.has(id)) say('PRESENCE', pf, id, `${id} has neither tour:true nor trav:true, so is never in any town: add tour:true (on the circuit, placed by sched) or trav:true (always with you)`);
      // Wardrobe (bible 3.8): wear is one string, or outfits by name ({usual, race, off, cover, rain...}) plus byLeg, a map
      // of leg id to an outfit name: on those legs the person's kits and panels are dressed from that outfit.
      if (isObj(p.wear)) {
        for (const [k, v] of Object.entries(p.wear)) if (k !== 'byLeg' && typeof v !== 'string') say('WEAR', pf, `${id}.wear.${k}`, 'an outfit is a string');
        if (p.wear.byLeg != null) {
          if (!isObj(p.wear.byLeg)) say('WEAR', pf, `${id}.wear.byLeg`, 'byLeg is {<leg id>: <outfit name>}');
          else for (const [g, o] of Object.entries(p.wear.byLeg)) {
            if (!M.legById[g]) say('WEAR', pf, `${id}.wear.byLeg.${g}`, `"${g}" is not a leg id in tour.json`);
            if (typeof o !== 'string' || o === 'byLeg' || typeof p.wear[o] !== 'string') say('WEAR', pf, `${id}.wear.byLeg.${g}`, `"${o}" is not an outfit in ${id}'s wear`);
          }
        }
      } else if (p.wear != null && typeof p.wear !== 'string') say('WEAR', pf, `${id}.wear`, 'wear is a string or an object of outfits');
      if (p.dz != null && !DZ.includes(p.dz)) say('SHAPE', pf, `${id}.dz`, `dz is one of ${DZ.join(', ')}`);
      if (p.style != null && !STYLES.includes(p.style)) say('SHAPE', pf, `${id}.style`, `style is one of ${STYLES.join(', ')}`);
      if (p.moods != null && !(Array.isArray(p.moods) && p.moods.every(m => MOODS.includes(m)))) say('SHAPE', pf, `${id}.moods`, 'moods lists up, flat, down, cold');
      if (p.shield != null && !(Array.isArray(p.shield) && p.shield.every(s => SHIELDS.includes(s)))) say('SHIELD', pf, `${id}.shield`, `shield lists ${SHIELDS.join(', ')}`);
      // Castings.
      if (p.cast != null) {
        if (!isObj(p.cast) || !['m', 'w'].includes(p.cast.design) || p.cast.both !== true) say('CAST', pf, `${id}.cast`, 'cast is {design:"m"|"w", both:true}');
        if (p.rom !== 1) say('CAST', pf, `${id}.cast`, 'cast is only for romanceable roles');
        if (p.g != null) say('CAST', pf, `${id}.g`, 'g (a pronoun) is only for people with one casting');
        if (!isObj(p.look) || typeof p.look.m !== 'string' || typeof p.look.w !== 'string') say('CAST', pf, `${id}.look`, 'a two-casting person has look {m, w}');
      } else {
        if (!['he', 'she', 'they'].includes(p.g)) say('CAST', pf, `${id}.g`, 'a person with one casting needs g (he, she or they)');
        if (typeof p.look !== 'string') say('CAST', pf, `${id}.look`, 'look is one string for a person with one casting');
      }
      if (p.lock != null) checkWhen(p.lock, pf, `${id}.lock`, {c, k: id, lock: true});
      if (p.rom === 1 && typeof p.role === 'string' && LEVER.test(p.role) && p.lock == null) say('LOCK', pf, `${id}.lock`, 'a romanceable person with power over your result needs a lock (the leverage rule)');
      // Only the two rivals carry ri, gear and ski (tech.md 2.4); other tour:true people (Nour, bible 3.8) do not. A rival is
      // anyone with ri, or anyone RIVALS names once it exists.
      const rivalE = Array.isArray(rivals) ? rivals.find(r => r && (r.id === id || r.key === id || String(r.name || '').toLowerCase() === String(p.n || '').toLowerCase())) : null;
      if (p.ri != null && p.tour !== true) say('SHAPE', pf, `${id}.ri`, 'ri is for a rival in the shared pack (tour:true)');
      if (p.tour === true && (p.ri != null || rivalE)) {
        if (typeof p.ri !== 'number') say('SHAPE', pf, `${id}.ri`, 'a rival has ri, an index into RIDERS');
        if (typeof p.gear !== 'string' || typeof p.ski !== 'string') say('SHAPE', pf, `${id}.gear`, 'a rival has gear and ski prompts');
        if (!Array.isArray(rivals)) warn('RIVALRI', pf, `${id}.ri`, 'not checked: RIVALS not defined yet');
        else {
          const e = rivalE;
          const exp = e ? (e.ri ?? e.idx) : undefined;
          if (!e) say('RIVALRI', pf, `${id}.ri`, `"${id}" is not in RIVALS`);
          else if (exp !== undefined && exp !== p.ri) say('RIVALRI', pf, `${id}.ri`, `ri is ${p.ri}, RIVALS says ${exp}`);
        }
      }
      if (p.wait != null) {
        if (!isObj(p.wait)) say('SHAPE', pf, `${id}.wait`, 'wait is {leg, sp, taken, unless}');
        else {
          for (const k of Object.keys(p.wait)) if (!['leg', 'sp', 'taken', 'unless'].includes(k)) say('SHAPE', pf, `${id}.wait.${k}`, `unknown key "${k}"`);
          if (p.wait.leg != null && !M.legById[p.wait.leg]) say('REF', pf, `${id}.wait.leg`, `leg "${p.wait.leg}" does not exist`);
          if (p.wait.unless != null) checkWhen(p.wait.unless, pf, `${id}.wait.unless`, {c, k: id, lock: true});
        }
      }
      for (const k of Object.keys(p.ties || {})) personRef(k, pf, `${id}.ties`);
      // The consequence spine's fields, all optional: the engine reads sensible behaviour from what is there without them.
      if (p.agenda != null && typeof p.agenda !== 'string') say('SHAPE', pf, `${id}.agenda`, 'agenda is a string: what they want right now, with or without you');
      if (p.gate != null) {
        const g = p.gate;
        if (!isObj(g) || Object.keys(g).some(x => !['stat', 'min', 'refusal'].includes(x)) || !GATE_STATS.includes(g.stat) || typeof g.min !== 'number' || typeof g.refusal !== 'string' || !g.refusal.trim())
          say('SHAPE', pf, `${id}.gate`, `gate is {stat: ${GATE_STATS.join('|')}, min: a number, refusal: the line that brushes you off}`);
      }
      if (p.turnOn != null && !(Array.isArray(p.turnOn) && p.turnOn.every(x => typeof x === 'string' && TAG_RE.test(x)))) say('SHAPE', pf, `${id}.turnOn`, 'turnOn lists short lowercase words (danger, bold, status)');
      if (p.dealbreaker != null && !(Array.isArray(p.dealbreaker) && p.dealbreaker.every(x => DEALBREAKERS.includes(x)))) say('SHAPE', pf, `${id}.dealbreaker`, `dealbreaker lists ${DEALBREAKERS.join(', ')}`);
      for (const f of ['rivalOf', 'allyOf']) if (p[f] != null) {
        if (!Array.isArray(p[f])) say('SHAPE', pf, `${id}.${f}`, `${f} is a list of person ids`);
        else for (const k of p[f]) { if (k === id) say('SHAPE', pf, `${id}.${f}`, `${id} cannot be in their own ${f}`); else personRef(k, pf, `${id}.${f}`); }
      }
      if (p.venue != null && (c === 'tr' || !placeOK(p.venue, c, {roleOK: false, setOK: false, crossOK: false}))) say('REF', pf, `${id}.venue`, c === 'tr' ? 'venue is for town people: a place of their own town' : `venue "${p.venue}" is not a place in ${c}`);
      if (p.acts != null && !(Array.isArray(p.acts) && p.acts.every(x => NEG_ACTS.includes(x)))) say('SHAPE', pf, `${id}.acts`, `acts lists ${NEG_ACTS.join(', ')}`);
      if (arr(p.acts).includes('secret_invite') && (p.rom !== 1 || M.youngOf(id))) say('YOUNG', pf, `${id}.acts`, 'secret_invite is only for someone who can be romanced');
      if (p.sched != null) schedCheck(id, c, p.sched, pf, `${id}.sched`, false);
      if (p.guest) {
        const g = p.guest, s = (g.launch || 0) + (g.corner || 0) + (g.chopR || 0);
        if (s > 3.16 + 1e-9) say('SHAPE', pf, `${id}.guest`, `guest ratings sum to ${s.toFixed(2)}, over 3.16`);
        if (typeof g.name !== 'string' || g.name.length > 8) say('SHAPE', pf, `${id}.guest.name`, 'guest name is 8 letters at most');
      }
      // Starting meters for someone with history (an ex, an old friend): {b, t} from 0 to 100, hid 0 or 1.
      if (p.start != null) {
        const st = p.start, okN = v => v == null || (Number.isFinite(v) && v >= 0 && v <= 100);
        if (typeof st !== 'object' || Array.isArray(st) || Object.keys(st).some(x => !['b', 't', 'hid'].includes(x)) || !okN(st.b) || !okN(st.t) || ![undefined, 0, 1].includes(st.hid))
          say('SHAPE', pf, `${id}.start`, 'start is {b, t, hid}: bond and trust from 0 to 100, hid 0 or 1');
      }
      // References (tech.md 2.4): a plain list is the designed casting's (or the only casting's); {m: [...], w: [...]} gives
      // each casting its own, keyed only by castings the person has. At most three .jpg or .png files per casting that
      // exist, and never a body render: the face and three-quarter renders only (wear dresses them).
      if (p.refs != null) {
        const cs = castingsOf(p);
        const lists = Array.isArray(p.refs) ? [['', p.refs]] : isObj(p.refs) ? Object.entries(p.refs) : null;
        if (!lists) say('REFS', pf, `${id}.refs`, 'refs is a list of paths, or {m: [...], w: [...]} by casting');
        for (const [ck, list] of lists || []) {
          const rp = ck ? `${id}.refs.${ck}` : `${id}.refs`;
          if (ck && !['m', 'w'].includes(ck)) { say('REFS', pf, rp, `"${ck}" is not a casting: refs are keyed m or w`); continue; }
          if (ck && !cs.includes(ck)) { say('REFS', pf, rp, `${id} has no ${ck} casting`); continue; }
          if (!Array.isArray(list) || list.length > 3) say('REFS', pf, rp, 'refs is a list of at most 3 paths per casting');
          for (const r of arr(list)) {
            if (typeof r !== 'string' || !['.jpg', '.png'].includes(extname(r).toLowerCase())) say('REFS', pf, rp, `"${r}" must be a .jpg or .png`);
            else if (/-body\./i.test(r)) say('REFS', pf, rp, `"${r}" is a body render: send the face and three-quarter renders only`);
            else if (!r.startsWith('refs/')) say('REFS', pf, rp, `"${r}" must be under refs/ (src/tour/refs/)`);
            // Looked up beside the packs folder first (src/tour/ for the real packs), then in src/tour/, so fixture packs
            // outside src/tour/packs can name the real renders.
            else if (!existsSync(join(L.dir || dir, '..', r)) && !existsSync(join(ROOT, 'src/tour', r))) say('REFS', pf, rp, `"${r}" does not exist beside the packs folder or in src/tour/`);
          }
        }
      }
    }
    // lines files name a person of the pack.
    const pressIds = pressAll;
    for (const [id, Ls] of Object.entries(pk.lines || {})) {
      const lf = `${c}/lines/${id}.json`;
      const np = NONPERSON[`${c}/${id}`];
      if (!pk.people?.[id] && !np) pendOr(pk.people ? null : pendPack(c), 'REF', lf, '', `lines file for "${id}", who is not in ${c}/people.json`);
      if (!isObj(Ls)) { say('SHAPE', lf, '', 'a lines file is an object'); continue; }
      for (const k of Object.keys(Ls)) if (!(np || KEYS.lines).includes(k)) say('SHAPE', lf, k, `unknown key "${k}"`);
      if (np) arr(Ls.beats).forEach((b, i) => { if (b?.ev !== 'open') say('SHAPE', lf, `beats[${i}].ev`, 'the opening\'s beats are ev:"open"'); });
      const p = people[id]?.p || {};
      if (Ls.react?.flirt) { if (M.youngOf(id)) say('YOUNG', lf, 'react.flirt', 'a young person is never flirted with'); else if (p.rom !== 1) say('SHAPE', lf, 'react.flirt', 'flirt is only for a romanceable person'); }
      // seam (race.js, K5): a tour person's text inside the race seams. grid and scrum are captions [{x, when}] whose last
      // entry has no when; press is up to 3 questions {id, when, say, ch}; luck is one {when, say, ch}.
      if (Ls.seam != null) {
        if (p.tour !== true) say('SHAPE', lf, 'seam', 'seam is only for tour people (tour:true)');
        if (!isObj(Ls.seam)) say('SHAPE', lf, 'seam', 'seam is {grid, scrum, press, luck}');
        else {
          for (const k of Object.keys(Ls.seam)) if (!['grid', 'scrum', 'press', 'luck'].includes(k)) say('SHAPE', lf, `seam.${k}`, `unknown key "${k}"`);
          for (const k of ['grid', 'scrum']) if (Ls.seam[k] != null) {
            const L2 = Ls.seam[k];
            if (!Array.isArray(L2) || !L2.length || !L2.every(e => isObj(e) && typeof e.x === 'string')) say('SHAPE', lf, `seam.${k}`, `${k} is a list of {x, when}`);
            else if (L2[L2.length - 1].when && Object.keys(L2[L2.length - 1].when).length) say('SHAPE', lf, `seam.${k}[${L2.length - 1}]`, `the last ${k} caption has no when: first match wins, and it is the fallback`);
          }
          if (Ls.seam.press != null) {
            if (!Array.isArray(Ls.seam.press) || Ls.seam.press.length > 3) say('SHAPE', lf, 'seam.press', 'press is a list of at most 3 questions');
            arr(Ls.seam.press).forEach((q, i) => {
              if (!isObj(q) || typeof q.id !== 'string' || !LINE_ID.test(q.id) || !q.id.startsWith(id + '_')) say('ID', lf, `seam.press[${i}].id`, `a press question has an id starting with ${id}_`);
              else if (pressIds.has(q.id)) say('DUPID', lf, `seam.press[${i}].id`, `id "${q.id}" twice`); else pressIds.set(q.id, `${lf} seam.press[${i}].id`);
            });
          }
          for (const [k, q] of [...arr(Ls.seam.press).map((q, i) => [`press[${i}]`, q]), ...(Ls.seam.luck != null ? [['luck', Ls.seam.luck]] : [])]) {
            if (!isObj(q)) { say('SHAPE', lf, `seam.${k}`, 'a seam scene is {when, say, ch}'); continue; }
            if (!Array.isArray(q.say) || !q.say.every(x => Array.isArray(x) && x.length === 2 && typeof x[1] === 'string')) say('SHAPE', lf, `seam.${k}.say`, 'say is [[k | "you", text]]');
            else for (const [w] of q.say) if (w !== 'you') personRef(w, lf, `seam.${k}.say`, 'speaker');
            // v: text variants by state, as a panel's v ([{when, say}]: the first whose when holds replaces say).
            if (q.v != null) {
              if (!Array.isArray(q.v) || !q.v.length) say('SHAPE', lf, `seam.${k}.v`, 'v is a list of {when, say}');
              else q.v.forEach((x, j) => {
                if (!isObj(x) || !isObj(x.when) || Object.keys(x).some(y => !['when', 'say'].includes(y))) say('SHAPE', lf, `seam.${k}.v[${j}]`, 'a variant is {when, say}');
                else if (!Array.isArray(x.say) || !x.say.every(y => Array.isArray(y) && y.length === 2 && typeof y[1] === 'string')) say('SHAPE', lf, `seam.${k}.v[${j}].say`, 'say is [[k | "you", text]]');
                else for (const [w] of x.say) if (w !== 'you') personRef(w, lf, `seam.${k}.v[${j}].say`, 'speaker');
              });
            }
            if (!Array.isArray(q.ch) || !q.ch.length) say('SHAPE', lf, `seam.${k}.ch`, 'a seam scene has choices');
            // A seam scene plays over the seam's own picture and the compiler makes no pictures for it, so a choice's
            // follow-up panels (then, win.then, lose.then) would show bare: say what follows in fx (cue a beat) instead.
            else q.ch.forEach((c, j) => { if (!isObj(c)) return; for (const [w, x] of [['', c], ['win.', c.win], ['lose.', c.lose]]) if (isObj(x) && x.then != null) say('SHAPE', lf, `seam.${k}.ch[${j}].${w}then`, 'a seam choice has no then: seam scenes have no pictures (cue a beat instead)'); });
          }
        }
      }
      if (Ls.follow) {
        for (const k of Object.keys(Ls.follow)) if (!KEYS.follow.includes(k)) say('SHAPE', lf, `follow.${k}`, `unknown key "${k}"`);
        if (p.town !== 'heart') say('SHAPE', lf, 'follow', 'a follow block is only for a town heart');
        if (Ls.follow.sched) schedCheck(id, c, Ls.follow.sched, lf, 'follow.sched', true);
      }
      arr(Ls.ult).length > 2 && say('SHAPE', lf, 'ult', 'at most 2 ultimatums');
      for (const [st, pools] of Object.entries(Ls.greet || {})) {
        if (!['-1', '0', '1', '2', '3'].includes(st)) say('SHAPE', lf, `greet.${st}`, 'greeting stages are -1, 0, 1, 2, 3');
        for (const [m, pool] of Object.entries(pools || {})) {
          if (!MOODS.includes(m)) say('SHAPE', lf, `greet.${st}.${m}`, 'greeting moods are up, flat, down, cold');
          arr(pool).forEach((x, i) => {
            if (isObj(x)) {
              for (const k of Object.keys(x)) if (!['x', 'at', 'when'].includes(k)) say('SHAPE', lf, `greet.${st}.${m}[${i}].${k}`, `unknown key "${k}"`);
              if (x.at && !placeOK(x.at, c)) say('REF', lf, `greet.${st}.${m}[${i}].at`, `place "${x.at}" does not exist`);
              if (x.when) {
                checkWhen(x.when, lf, `greet.${st}.${m}[${i}].when`, {c, k: id});
                // A greeting plays any day of the week, so it never reads a race result or moto 1.
                for (const k of Object.keys(x.when)) if (RESULT_KEYS.includes(k) || MOTO1_KEYS.includes(k)) say('RESULT', lf, `greet.${st}.${m}[${i}].when.${k}`, `"${k}" is refused in a greeting: greetings play any day; put result lines in race`);
              }
            } else if (typeof x !== 'string') say('SHAPE', lf, `greet.${st}.${m}[${i}]`, 'a greeting is a string or {x, at, when}');
          });
        }
      }
    }
    // Reactions (listen, joke, flirt) play any day too: a line is a string, or {x, when} without a result or moto 1.
    for (const [id, Ls] of Object.entries(pk.lines || {})) {
      if (!isObj(Ls?.react)) continue;
      const lf = `${c}/lines/${id}.json`;
      for (const [r, pools] of Object.entries(Ls.react)) {
        if (!['listen', 'joke', 'flirt'].includes(r)) say('SHAPE', lf, `react.${r}`, 'reactions are listen, joke, flirt');
        for (const [m, pool] of Object.entries(isObj(pools) ? pools : {})) {
          if (!['up', 'flat', 'down'].includes(m)) say('SHAPE', lf, `react.${r}.${m}`, 'reaction moods are up, flat, down');
          arr(pool).forEach((x, i) => {
            const rp = `react.${r}.${m}[${i}]`;
            if (isObj(x)) {
              for (const k of Object.keys(x)) if (!['x', 'when'].includes(k)) say('SHAPE', lf, `${rp}.${k}`, `unknown key "${k}"`);
              if (x.when) {
                checkWhen(x.when, lf, `${rp}.when`, {c, k: id});
                for (const k of Object.keys(x.when)) if (RESULT_KEYS.includes(k) || MOTO1_KEYS.includes(k)) say('RESULT', lf, `${rp}.when.${k}`, `"${k}" is refused in a reaction: reactions play any day; put result lines in race`);
              }
            } else if (typeof x !== 'string') say('SHAPE', lf, rp, 'a reaction is a string or {x, when}');
          });
        }
      }
    }
    // Runs.
    arr(pk.runs).forEach((r, i) => {
      if (!['pickup', 'drop', 'chase'].includes(r?.kind)) say('SHAPE', `${c}/runs.json`, `[${i}].kind`, 'kind is pickup, drop or chase');
      // What each result of the run does (the fence's card words, tech S12): an fx applied by law.js when the run ends so.
      // livery: the ski this run is ridden on (the prologue's matte black), {hull, trim, slash, plate} colours and blank.
      if (r?.livery != null) {
        const L = r.livery, hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
        if (!isObj(L) || Object.keys(L).some(x => !['hull', 'trim', 'slash', 'plate', 'num', 'blank'].includes(x)) || ['hull', 'trim', 'slash', 'plate', 'num'].some(x => L[x] != null && !hex(L[x])) || (L.blank != null && typeof L.blank !== 'boolean'))
          say('SHAPE', `${c}/runs.json`, `[${i}].livery`, 'livery is {hull, trim, slash, plate, num} as #rrggbb colours, and blank true or false');
      }
      // perleg: at most this many of this row a leg (the crew run once a home leg), inside rules.runs.leg.
      if (r?.perleg != null && !(Number.isInteger(r.perleg) && r.perleg >= 1)) say('SHAPE', `${c}/runs.json`, `[${i}].perleg`, 'perleg is a whole number from 1');
      for (const o of ['made', 'lost', 'gone', 'pinched']) if (r?.[o] != null) {
        if (!isObj(r[o])) say('SHAPE', `${c}/runs.json`, `[${i}].${o}`, `${o} is an fx object: what happens when the run ends "${o}"`);
        else checkFx(r[o], `${c}/runs.json`, `[${i}].${o}`, {c});
      }
    });
  }
  // Pack-level shapes for radio, press, plans.
  // Headlines (tech.md 2.9): tr/press.json is {site|town|tide: {pool: [headline]}}, and a town's city.json press is
  // {pool: [headline]}. A pool is a band (win, pod, pts, back, dnf) or a conduct tag (calledout, kiss, crash, or a crime
  // tag from crimeTags), never both: the engine picks a tag's pool when the weekend carries that conduct, else the band's.
  const PRESS_POOLS = new Set([
    ...BANDS, 'calledout', 'kiss', 'crash', ...crimeTags,
    ...FACTIONS.map(x => 'lane_' + x), 'blood_won', 'blood_lost',
    ...[...rivalIds].flatMap(k => ['won_' + k, 'lost_' + k]),
    'g2_expose_nico', 'g2_expose_boyd', ...[...rivalIds].map(k => 'g2_expose_' + k),
    'g3_leak',
  ]);
  const pressPools = (o, file, path) => {
    if (!isObj(o)) { say('SHAPE', file, path, 'headline pools are an object of pool: [headlines]'); return; }
    for (const [k, v] of Object.entries(o)) {
      const pp = path ? `${path}.${k}` : k;
      if (!PRESS_POOLS.has(k)) say('SHAPE', file, pp, `"${k}" is not a headline pool: a band (${BANDS.join(', ')}) or a conduct tag (calledout, kiss, crash, ${[...crimeTags].join(', ')})`);
      else if (!Array.isArray(v) || !v.length || !v.every(x => typeof x === 'string' && x.trim())) say('SHAPE', file, pp, 'a headline pool is a non-empty list of headlines (strings)');
    }
  };
  if (P.tr?.press !== undefined) {
    if (!isObj(P.tr.press)) say('SHAPE', 'tr/press.json', '', 'press is {site, town, tide}');
    else for (const [src, o] of Object.entries(P.tr.press)) {
      if (!['site', 'town', 'tide'].includes(src)) say('SHAPE', 'tr/press.json', src, `"${src}" is not a source: site, town or tide`);
      else pressPools(o, 'tr/press.json', src);
    }
  }
  for (const c of packCodes) if (P[c]?.city?.press !== undefined) pressPools(P[c].city.press, `${c}/city.json`, 'press');
  if (P.mia?.plans) for (const [id, d] of Object.entries(P.mia.plans)) for (const k of Object.keys(d || {})) if (!KEYS.plan.includes(k)) say('SHAPE', 'mia/plans.json', `${id}.${k}`, `unknown key "${k}"`);

  // ---------- items ----------
  const list = items(M);
  // ---------- shows ----------
  // A town's (and Miami's) city.json shows, and tour.json rules.music.shows (tr's label shows), each
  // {"<pack>_<id>": {label, at, pay:[lo, hi], window?, wmod?:[{when, ms}], great, ok, miss}}. The grades are fx; in a
  // crime:false pack they obey CRIMEFREE as any fx there does. fx.show must name one of them.
  const showDefs = new Map();
  const showsOf = (c, shows, file, base) => {
    if (shows == null) return;
    if (!isObj(shows)) { say('SHAPE', file, base, 'shows is {"<pack>_<id>": show}'); return; }
    for (const [id, s] of Object.entries(shows)) {
      const sp = `${base}.${id}`;
      if (!LINE_ID.test(id) || !id.startsWith(c + '_')) say('ID', file, sp, `show id "${id}" must start with ${c}_`);
      if (showDefs.has(id)) say('DUPID', file, sp, `show "${id}" is already in ${showDefs.get(id).file}`); else showDefs.set(id, {file, path: sp});
      if (!isObj(s)) { say('SHAPE', file, sp, 'a show must be an object'); continue; }
      for (const k of Object.keys(s)) if (!KEYS.show.includes(k)) say('SHAPE', file, `${sp}.${k}`, `unknown key "${k}"`);
      if (typeof s.label !== 'string' || !s.label.trim()) say('SHAPE', file, `${sp}.label`, 'a show needs a label');
      if (typeof s.at !== 'string') say('SHAPE', file, `${sp}.at`, 'a show needs at, a place');
      else if (c === 'tr' ? !placeOK(s.at, c) : !allPlaceIds[c]?.has(s.at)) say('REF', file, `${sp}.at`, `place "${s.at}" does not exist in ${c}`);
      const whole = x => Number.isInteger(x) && x >= 0;
      if (!Array.isArray(s.pay) || s.pay.length !== 2 || !whole(s.pay[0]) || !whole(s.pay[1])) say('SHAPE', file, `${sp}.pay`, 'pay is [lo, hi] in whole dollars');
      else if (s.pay[0] > s.pay[1]) say('SHAPE', file, `${sp}.pay`, `pay lo ${s.pay[0]} is above hi ${s.pay[1]}`);
      if (s.window != null && !(typeof s.window === 'number' && Number.isFinite(s.window) && s.window > 0)) say('SHAPE', file, `${sp}.window`, 'window is a positive number of ms');
      if (s.wmod != null) {
        if (!Array.isArray(s.wmod)) say('SHAPE', file, `${sp}.wmod`, 'wmod is a list of {when, ms}');
        else s.wmod.forEach((m, i) => {
          const mp = `${sp}.wmod[${i}]`;
          if (!isObj(m)) { say('SHAPE', file, mp, 'a wmod entry is {when, ms}'); return; }
          for (const k of Object.keys(m)) if (!['when', 'ms'].includes(k)) say('SHAPE', file, `${mp}.${k}`, `unknown key "${k}"`);
          checkWhen(m.when, file, `${mp}.when`, {c});
          if (typeof m.ms !== 'number' || !Number.isFinite(m.ms)) say('SHAPE', file, `${mp}.ms`, 'ms is a number');
        });
      }
      for (const g of ['great', 'ok', 'miss']) {
        const gp = `${sp}.${g}`;
        if (s[g] == null) { say('SHAPE', file, gp, `a show needs ${g}, an fx object`); continue; }
        checkFx(s[g], file, gp, {c});
        if (isObj(s[g]) && P[c]?.city?.crime === false) for (const kk of [...CRIME_FX, ...BOOK_FX]) if (kk in s[g]) say('CRIMEFREE', file, `${gp}.${kk}`, `"${kk}" is refused in a crime:false pack`);
      }
    }
  };
  showsOf('tr', T.rules?.music?.shows, tf, 'rules.music.shows');
  for (const c of packCodes) if (c !== 'tr') showsOf(c, P[c]?.city?.shows, `${c}/city.json`, 'shows');

  const byId = indexItems(list);
  const ids = {};
  const fixedAt = {}; // "leg|wd|slot" -> [{it, what}]
  const fixedRuns = []; // runs.json rows with fixed: [{it, key}]
  const varGroups = {};
  const parts = {};
  const dateDefs = c => ({...(P.mia?.plans || {}), ...(P[c]?.city?.dates || {})});
  const pc = it => P[it.c]?.city || {};
  const limitOf = g => { const cty = P[g.c]?.city || {}; return {restraint: g.limit === 'restraint' || cty.limit === 'restraint', kissOnly: g.limit === 'kissOnly' || cty.kissOnly === true, noNew: (P.tr ? false : false) || M.seams(g).some(s => s.v === '!enddock')}; };
  const posOf = it => { const legs = itemLegs(M, it, byId); return {legs, minLi: legs.length ? legs[0].li : 0, maxLi: legs.length ? legs[legs.length - 1].li : Infinity}; };
  // A part's parent (its in), and the chain up to the top host: a nested part's parent is a part or a hub conversation,
  // whose own parent is the host or hub (one level of nesting; deeper is a PART error below). rootOf is the top host.
  const parentOf = it => (typeof it.o.in === 'string' && byId[it.o.in] && byId[it.o.in] !== it ? byId[it.o.in] : null);
  const ancestors = it => { const out = []; for (let x = parentOf(it); x && out.length < 3 && !out.includes(x); x = parentOf(x)) out.push(x); return out; };
  const rootOf = it => ancestors(it).at(-1) || null;

  for (const it of list) {
    const o = it.o, f = it.file, base = it.path;
    const ctx = {c: it.c, k: o.k || it.owner, it};
    const keys = KEYS[it.type];
    if (keys && !it.raw) for (const k of Object.keys(o)) if (!keys.includes(k)) say('SHAPE', f, `${base}.${k}`, `unknown key "${k}"`);
    // Ids.
    if (['beat', 'chat', 'date', 'call', 'text', 'ult', 'street', 'run', 'wake', 'end', 'endtext', 'act', 'home', 'morning', 'leak'].includes(it.type) && !it.endw) {
      const id = o.id;
      if (typeof id !== 'string' || !LINE_ID.test(id)) say('ID', f, `${base}.id`, `id "${id}" must match ^[a-z0-9_]+$`);
      else {
        // An opening beat (mia/lines/open.json) about one person may take that person's id (nico_dawn, rory_sheet): it meets
        // their bible beat for MIN.
        const pre = [it.owner, it.c, NONPERSON[`${it.c}/${it.owner}`] && typeof o.k === 'string' && people[o.k] ? o.k : null].filter(Boolean).map(x => x + '_');
        if (!pre.some(x => id.startsWith(x))) say('ID', f, `${base}.id`, `id "${id}" must start with ${pre.join(' or ')}`);
        if (ids[id]) say('DUPID', f, `${base}.id`, `id "${id}" is already used in ${ids[id]}`);
        else ids[id] = f;
      }
    }
    if (o.k != null) personRef(o.k, f, `${base}.k`);
    const noChance = it.type === 'leak' ? 'leak beats' : o.fixed ? 'fixed beats' : null;
    for (const {w, path} of whensOf(it)) checkWhen(w, f, path, {...ctx, noChance});
    for (const {fx, path} of fxOf(it)) checkFx(fx, f, path, ctx);
    if (it.type === 'act' && o.when) checkWhen(o.when, f, `${base}.when`, ctx);
    if (it.type === 'act' && o.fx) checkFx(o.fx, f, `${base}.fx`, ctx);
    // Beat placement.
    if (o.ev != null && !EVS.includes(o.ev)) say('SHAPE', f, `${base}.ev`, `ev is one of ${EVS.join(', ')}`);
    if (o.ev === 'open' && !NONPERSON[`${it.c}/${it.owner}`]) say('SHAPE', f, `${base}.ev`, 'ev:"open" beats are written in mia/lines/open.json');
    if (o.at != null && !['text', 'act'].includes(it.type) && !placeOK(o.at, it.c)) say('REF', f, `${base}.at`, `place "${o.at}" does not exist`);
    if (it.type === 'act' && o.at && !M.places(it.c)[o.at]) say('REF', f, `${base}.at`, `place "${o.at}" does not exist`);
    if (o.leg != null) legRuleCheck(o.leg, f, `${base}.leg`);
    if (o.slot != null) for (const s of arr(o.slot)) if (!SLOTS.includes(s)) say('SHAPE', f, `${base}.slot`, `slot "${s}" is not m, a, e or n`);
    if (o.limit != null && !['kiss', 'night'].includes(o.limit)) say('SHAPE', f, `${base}.limit`, 'limit declares "kiss" or "night"');
    if (o.arc != null && !['dark', 'gesture'].includes(o.arc)) say('SHAPE', f, `${base}.arc`, 'arc marks the "dark" moment or the grand "gesture"');
    if (it.type === 'date' && o.plan !== 'first' && !dateDefs(it.c)[o.plan]) {
      // A traveller's date may use a town's own plan while that town's pack is loaded: the date is held to that town's legs.
      const town = it.c === 'tr' && Object.keys(P).find(c => P[c]?.city?.dates?.[o.plan]);
      const lg = posOf(it).legs;
      if (!town) pendOr(pendId(o.plan), 'REF', f, `${base}.plan`, `date plan "${o.plan}" does not exist`);
      else if (!(o.when?.leg != null || o.when?.c != null) || !lg.length || lg.some(g => g.c !== town)) say('SCOPE', f, `${base}.plan`, `a traveller's date on ${town}'s plan plays only on ${town}'s legs (give it when.leg or when.c)`);
    }
    if (it.type === 'text' && o.photo != null && !(P.tr?.inserts || {})[o.photo]) say('REF', f, `${base}.photo`, `insert "${o.photo}" does not exist`);
    if (it.type === 'run') {
      // A run row's fixed names the slot of the run itself, which the fixed beat in that slot starts (tech.md 2.3): it is
      // not a second fixed item, and it must sit where a fixed beat, var group or hub is.
      if (o.fixed) { const g = M.legById[o.fixed.leg]; if (!g) say('SEAM', f, `${base}.fixed`, `leg "${o.fixed.leg}" does not exist`); else fixedRuns.push({it, key: `${g.id}|${o.fixed.wd}|${o.fixed.slot}`}); }
      if (o.who) personRef(o.who, f, `${base}.who`);
    }
    if (o.fixed === true) {
      if (o.in) say('PART', f, `${base}.fixed`, 'a part is never a fixed item');
      const {legs, bad} = M.legsOf(o.leg);
      if (o.leg == null || bad.length || legs.length !== 1 || typeof o.wd !== 'number' || !SLOTS.includes(o.slot)) say('SEAM', f, base, 'a fixed beat sits on one leg, one wd and one slot');
      else {
        const g = legs[0];
        if (o.wd < 1 || o.wd > g.days) say('SEAM', f, `${base}.wd`, `wd ${o.wd} is outside leg ${g.id} (${g.days} days)`);
        const slots = o.hub ? arr(o.hub.slots) : [o.slot];
        if (o.hub && slots[0] !== o.slot) say('SHAPE', f, `${base}.hub`, 'a hub starts in its own slot');
        for (const s of slots) {
          const key = `${g.id}|${o.wd}|${s}`;
          const what = o.var ? `var ${o.var}` : o.hub ? `hub ${o.id}` : `beat ${o.id}`;
          const list2 = (fixedAt[key] ||= []);
          if (!(o.var && list2.some(x => x.what === what))) list2.push({it, what});
        }
      }
    }
    if (o.hub != null) {
      if (!isObj(o.hub) || !Array.isArray(o.hub.slots) || typeof o.hub.max !== 'number') say('SHAPE', f, `${base}.hub`, 'hub is {slots:[...], max:n}');
      if (!o.fixed) say('PART', f, `${base}.hub`, 'a hub is a fixed beat');
    }
    if (o.var != null) (varGroups[`${it.c}|${o.var}`] ||= []).push(it);
    if (o.vgate != null && o.var == null) say('VAR', f, `${base}.vgate`, 'vgate is the gate of a var group: only a var group member carries it');
    if (o.vgate != null && !isObj(o.vgate)) say('VAR', f, `${base}.vgate`, 'vgate is a when (an object)');
    if (o.in != null) (parts[o.in] ||= []).push(it);
    // Panels.
    const {seqs, choices} = seqsOf(it);
    for (const s of seqs) s.panels.forEach((p, i) => checkPanel(p, it, f, `${s.path}[${i}]`));
    choices.forEach(({ch, path}) => {
      for (const k of Object.keys(ch)) if (!KEYS.choice.includes(k)) say('SHAPE', f, `${path}.${k}`, `unknown key "${k}"`);
      // walk, turn and alone are the End of the Dock's own choices: only inside endings.wait, exactly one, true.
      const wk = ['walk', 'turn', 'alone'].filter(k => k in ch);
      if (wk.length && !it.endw) say('SHAPE', f, `${path}.${wk[0]}`, `${wk[0]} is only for the choices of tr/endings.json wait`);
      else if (it.endw && (wk.length !== 1 || ch[wk[0]] !== true)) say('SHAPE', f, path, 'a wait choice carries exactly one of walk, turn or alone, set to true');
      if (ch.tone != null && !TONES.includes(ch.tone)) say('SHAPE', f, `${path}.tone`, `tone is one of ${TONES.join(', ')}`);
      if (ch.remember != null) personRef(ch.remember, f, `${path}.remember`);
      if (typeof ch.t !== 'string') say('SHAPE', f, `${path}.t`, 'a choice needs t, its label');
    });
    // At most 4 written choices fit; more are allowed (up to 8) when their needs complement each other so that at most 3
    // can ever show together (the tr writer's ask, review tr-2).
    if (choices.length > 4) {
      const vis = choices.length > 8 ? choices.length : maxVisible(choices.map(({ch}, i) => ({g: 'c' + i, m: ch, k: o.k || it.owner, need: ch?.need})));
      if (choices.length > 8) say('SHAPE', f, base, `${choices.length} choices: at most 8 may be written`);
      else if (vis > 3) say('SHAPE', f, base, `${choices.length} choices, ${vis} of which can show together: at most 4 fit on screen, or more only when their needs let at most 3 show at once`);
    }
  }
  function checkPanel(p, it, f, path) {
    if (!isObj(p)) { say('SHAPE', f, path, 'a panel is an object'); return; }
    for (const k of Object.keys(p)) {
      if (['pic', 'alt', 'of'].includes(k)) say('SHAPE', f, `${path}.${k}`, `${k} is written by the build, never by writers`);
      else if (!KEYS.panel.includes(k)) say('SHAPE', f, `${path}.${k}`, `unknown key "${k}"`);
    }
    const kind = p.kind || 'photo';
    if (!KINDS.includes(kind)) say('SHAPE', f, `${path}.kind`, `kind is one of ${KINDS.join(', ')}`);
    if (p.light != null && !['day', 'night', 'dim'].includes(p.light)) say('SHAPE', f, `${path}.light`, 'light is day, night or dim');
    if (p.who != null) {
      if (!Array.isArray(p.who)) say('SHAPE', f, `${path}.who`, 'who is [[k, mood]]');
      else {
        if (p.who.length > 3) say('SHAPE', f, `${path}.who`, `${p.who.length} people in a panel: at most 3`);
        p.who.forEach((w, j) => {
          if (!Array.isArray(w) || typeof w[0] !== 'string') { say('SHAPE', f, `${path}.who[${j}]`, 'who entries are [k, mood]'); return; }
          personRef(w[0], f, `${path}.who[${j}]`);
          if (w[1] != null && !MOODS.includes(w[1])) say('SHAPE', f, `${path}.who[${j}]`, `mood "${w[1]}" is not up, flat, down or cold`);
        });
      }
    }
    if (p.say != null) {
      if (!Array.isArray(p.say) || !p.say.every(x => Array.isArray(x) && x.length === 2 && typeof x[1] === 'string')) say('SHAPE', f, `${path}.say`, 'say is [[k | "you", text]]');
      else {
        const sp = new Set(p.say.map(x => x[0]));
        if (sp.size > 1) say('SHAPE', f, `${path}.say`, 'one speaker per panel');
        for (const k of sp) if (k !== 'you') personRef(k, f, `${path}.say`, 'speaker');
      }
    }
    // A panel's own wear ({<person in who>: <outfit name>}) dresses that person here, over wear.byLeg and the usual outfit.
    if (p.wear != null) {
      if (!isObj(p.wear)) say('WEAR', f, `${path}.wear`, 'a panel\'s wear is {<person in who>: <outfit name>}');
      else for (const [k, o] of Object.entries(p.wear)) {
        const pw = people[k]?.p.wear;
        if (!arr(p.who).some(w => Array.isArray(w) && w[0] === k)) say('WEAR', f, `${path}.wear.${k}`, `${k} is not in this panel's who`);
        else if (people[k] && !(isObj(pw) && o !== 'byLeg' && typeof pw[o] === 'string')) say('WEAR', f, `${path}.wear.${k}`, `"${o}" is not an outfit in ${k}'s wear`);
      }
    }
    if (p.bg != null && !placeOK(p.bg, it.c) && p.bg !== 'black') say('REF', f, `${path}.bg`, `place or set "${p.bg}" does not exist`);
    if (kind === 'insert' && !(P.tr?.inserts || {})[p.insert]) say('REF', f, `${path}.insert`, `insert "${p.insert}" does not exist`);
    if (PHOTO_KINDS.has(kind) && p.bg !== 'black' && (typeof p.shot !== 'string' || !p.shot.trim())) say('SHOT', f, `${path}.shot`, 'every photo panel needs a shot');
    if (p.night === true && kind !== 'insert') say('BLACK', f, `${path}.night`, 'the night:true panel is the detail insert before black');
    for (const tg of arr(p.tag)) if (!crimeTags.has(tg) && !['calledout', 'kiss', 'crash'].includes(tg)) say('SHAPE', f, `${path}.tag`, `tag "${tg}" is not a conduct tag`);
    arr(p.v).forEach((v, j) => { for (const k of Object.keys(v || {})) if (!['when', 'cap', 'say'].includes(k)) say('SHAPE', f, `${path}.v[${j}].${k}`, `unknown key "${k}"`); });
  }
  // Postcards: a town person's text whose leg is after their town's legs is carried into epi.json and plays when their
  // pack is gone, so its when reads only flags and the calendar and the season (LATER), never the person's meters.
  const LATER_OK = new Set(['flag', 'noflag', 'since', 'sincer', 'seen', 'notseen', 'leg', 'legx', 'rnd', 'rndx', 'c', 'wd', 'slot', 'dow', 'day', 'dayx',
    'ph', 'road', 'home', 'visited', 'card', 'side', 'keep', 'chance', 'pos', 'posx', 'stand', 'wins', 'pods', 'champ', 'lead', 'alive', 'cash', 'fol']);
  for (const it of list) {
    if (it.type !== 'text' || it.c === 'tr' || it.c === 'mia' || it.o.leg == null) continue;
    const own = M.legsOfPack(it.c), lastLi = own.length ? own[own.length - 1].li : -1;
    const legs = M.legsOf(it.o.leg).legs, later = legs.filter(g => g.c !== it.c);
    if (!later.length) continue;
    if (later.some(g => g.li < lastLi)) say('LATER', it.file, `${it.path}.leg`, `a town text on another pack's leg is a postcard: it is sent after ${it.c}'s legs, never before`);
    for (const k of Object.keys(it.o.when || {})) if (!LATER_OK.has(k)) say('LATER', it.file, `${it.path}.when.${k}`, `a postcard (a text after ${it.c}'s legs) is read without ${it.c}'s pack: its when reads flags, the calendar and the season, not "${k}"`);
    if (typeof it.o.need === 'string') say('LATER', it.file, `${it.path}.need`, 'a postcard cannot ask you to be somewhere in a town you have left');
  }
  // "enddock" is the End of the Dock (tr/endings.json dock) as a cue target: the finale's chain ends on it (tech 2.2).
  const dockOK = Array.isArray(P.tr?.endings?.dock) || pendingPacks.has('tr');
  for (const r of cueRefs) for (const x of arr(r.x)) if (x === 'enddock' ? !dockOK : !byId[x]) pendOr(pendId(x), 'REF', r.file, r.path, x === 'enddock' ? 'the End of the Dock (tr/endings.json dock) does not exist' : `beat "${x}" does not exist`);
  // Cue chains: a beat cued by a fixed beat (or by a beat so cued) plays in that beat's slot, straight after it, so it may
  // host parts like a fixed beat (hav_res cues hav_shore, whose parts are Yoyi's, Hap's and Quinn's; hav_shore cues
  // enddock). The End of the Dock ends every chain: only the chain from the beat that fills !enddock may cue it, and a
  // beat that cues it cues nothing after it.
  const cuesOf = it => { const out = []; for (const {fx, path} of fxOf(it)) if (isObj(fx)) for (const x of arr(fx.cue)) out.push({x, path: `${path}.cue`}); return out; };
  const chained = new Map();
  {
    const queue = list.filter(it => it.type === 'beat' && it.o.fixed).map(it => [it, it]);
    while (queue.length) {
      const [it, root] = queue.shift();
      // A cue that names a var group (or any member) resolves the whole group, so every member is chained.
      for (const {x} of cuesOf(it)) { const b0 = byId[x]; if (!b0) continue;
        for (const b of b0.o.var != null ? (varGroups[`${b0.c}|${b0.o.var}`] || [b0]) : [b0]) if (!b.o.fixed && !chained.has(b)) { chained.set(b, root); queue.push([b, root]); } }
    }
  }
  const endRoots = new Set();
  for (const g of M.legs) { const s = M.seams(g).find(s => s.v === '!enddock'); if (s) for (const it of list) if (it.type === 'beat' && it.o.fixed && posOf(it).legs.includes(g) && itemTime(M, it, byId).wd === s.wd && itemTime(M, it, byId).slot === s.slot) endRoots.add(it); }
  for (const it of list) {
    const cs = cuesOf(it);
    const i = cs.findIndex(c => c.x === 'enddock');
    if (i < 0) continue;
    const root = it.o.fixed ? it : chained.get(it);
    if (!root || !endRoots.has(root)) say('ENDDOCK', it.file, cs[i].path, 'only the beat that fills !enddock (or a beat it cues) may cue the End of the Dock');
    for (const c of cs) if (c.x !== 'enddock') say('ENDDOCK', it.file, c.path, `nothing plays after the End of the Dock: "${c.x}" is cued beside it`);
  }
  for (const [id, d] of showDefs) if (ids[id]) say('DUPID', d.file, d.path, `show id "${id}" is already used in ${ids[id]}`);
  for (const [id, where] of pressAll) if (ids[id]) say('DUPID', where.split(' ')[0], where.split(' ')[1], `id "${id}" is already used in ${ids[id]}`);
  for (const r of seenRefs) if (!byId[r.x]) pendOr(pendId(r.x), 'REF', r.file, r.path, `beat "${r.x}" does not exist`);
  for (const r of showRefs) if (!showDefs.has(r.x)) pendOr(pendPack(r.x.split('_')[0]), 'REF', r.file, r.path, `show "${r.x}" is not defined in any city.json shows or rules.music.shows`);
  for (const r of runRefs) if (!arr(P[r.c]?.runs).some(x => x?.id === r.x)) say('REF', r.file, r.path, `run "${r.x}" is not in ${r.c}/runs.json`);
  for (const r of cardReads) if (!cardSets.has(r.x)) pendOr(pendId(r.x) || (rosterPending ? 'people' : null), 'REF', r.file, r.path, `card "${r.x}" is never given`);
  for (const r of sideReads) if (!sideSets.has(r.x)) pendOr(pendId(r.x) || (rosterPending ? 'people' : null), 'REF', r.file, r.path, `side "${r.x}" is never picked`);
  // when.keep names a keepsake that some fx.keep gives, word for word (§2.7, §2.8).
  for (const r of keepReads) if (!keepSets.has(r.x)) say('REF', r.file, r.path, `keepsake "${r.x}" is never given (fx.keep)`);

  // ---------- calendar ----------
  for (const g of M.legs) {
    for (const s of M.seams(g)) {
      const key = `${g.id}|${s.wd}|${s.slot}`;
      const here = fixedAt[key] || [];
      if (s.story && g.kind === 'race' && !here.length) pendOr(pendPack(g.c), 'SEAM', 'tour.json', `weeks.${g.week}.${s.wd}${s.slot}`, `leg ${g.id}'s story seam ${s.v} at wd${s.wd} ${s.slot} has no fixed beat`);
    }
  }
  // A fixed run is started by a beat in its own slot: a fixed beat, or one offered there (bible: L0's run is Boyd's or
  // Ronny's case at the river yard; the inlet run is offered if you owe Boyd), through a run effect naming it.
  for (const {it, key} of fixedRuns) {
    const [lid, wd, slot] = key.split('|');
    const starts = runRefs.some(r => r.x === it.o.id && r.it && (() => {
      const host = rootOf(r.it);
      const b = host || r.it, t = itemTime(M, b, byId);
      return posOf(b).legs.some(g => g.id === lid) && t.wds.includes(+wd) && t.slots.includes(slot);
    })());
    if (!starts) say('SEAM', it.file, `${it.path}.fixed`, `run ${it.o.id} is fixed at ${key.replace(/\|/g, ' ')}, but no beat in that slot starts it (run:"${it.o.id}")`);
  }
  for (const [key, here] of Object.entries(fixedAt)) {
    if (here.length > 1) {
      const it = here[1].it;
      say('ONEFIXED', it.file, it.path, `${key.replace(/\|/g, ' ')} holds ${here.length} fixed items (${here.map(x => x.what).join(', ')}): one per leg, day and slot`);
    }
    const [lid, wd, slot] = key.split('|');
    const g = M.legById[lid];
    if (!g) continue;
    const seam = M.seams(g).find(s => s.wd === +wd && s.slot === slot);
    if (seam?.v === '!resolve' && here.some(x => !x.what.startsWith('var ') || x.it.o.hub)) {
      const x = here.find(x => !x.what.startsWith('var '));
      if (x) say('RESOLVE', x.it.file, x.it.path, `the !resolve slot of ${lid} holds only the resolution group; make this a part of it, or move it to Sunday night`);
    }
  }
  // Resolution groups cover every band.
  for (const g of M.legs.filter(g => g.kind === 'race')) {
    const s = M.seams(g).find(s => s.v === '!resolve');
    if (!s) continue;
    const here = fixedAt[`${g.id}|${s.wd}|${s.slot}`] || [];
    const grp = here.find(x => x.what.startsWith('var '));
    if (!grp) { if (here.length) say('RESOLVE', here[0].it.file, here[0].it.path, `leg ${g.id}'s resolution must be a var group`); continue; }
    const members = varGroups[`${grp.it.c}|${grp.it.o.var}`] || [];
    for (const b of BANDS) {
      const mine = members.filter(m => arr(m.o.when?.res?.band).includes(b));
      if (!mine.length) { say('RESOLVE', grp.it.file, grp.it.path, `resolution ${grp.it.o.var} has no beat for band ${b}`); continue; }
      const catchAll = mine.some(m => Object.keys(m.o.when).every(k => k === 'res') && Object.keys(m.o.when.res).every(k => k === 'band'));
      const variants = mine.some(m => ['ahead', 'behind'].some(k => k in (m.o.when || {})) || arr(m.o.scene).some(p => arr(p?.v).some(v => v?.when && ('ahead' in v.when || 'behind' in v.when))));
      if (!catchAll && !variants) say('RESOLVE', mine[0].file, mine[0].path, `band ${b} needs variants on ahead/behind the rivals, or a catch-all for the band`);
      else if (!catchAll && !mine.some(m => arr(m.o.scene).some(p => arr(p?.v).length))) say('RESOLVE', mine[0].file, mine[0].path, `band ${b} is split on ahead/behind but has no catch-all for the band`);
    }
  }
  // var groups end in a catch-all.
  for (const [k, members] of Object.entries(varGroups)) {
    const order = members.map((m, i) => ({m, i, pri: typeof m.o.pri === 'number' ? m.o.pri : 0})).sort((a, b) => b.pri - a.pri || a.i - b.i);
    const last = order[order.length - 1].m;
    if (last.o.when && Object.keys(last.o.when).length) say('VAR', last.file, last.path, `var group ${k.split('|')[1]} must end in a catch-all with no when`);
    const first = members[0].o;
    // A group gate (vgate, a when) is shared: every member that carries one carries the same, the catch-all included. When
    // it fails no member plays and the slot is free.
    const gates = members.filter(m => m.o.vgate != null);
    if (gates.length && gates.some(m => JSON.stringify(m.o.vgate) !== JSON.stringify(gates[0].o.vgate))) for (const m of gates) say('VAR', m.file, `${m.path}.vgate`, `every vgate of var group ${k.split('|')[1]} is the same condition`);
    for (const m of members) if (m.o.fixed !== first.fixed || JSON.stringify(m.o.leg) !== JSON.stringify(first.leg) || JSON.stringify(m.o.wd) !== JSON.stringify(first.wd) || m.o.slot !== first.slot) say('VAR', m.file, m.path, `every beat of var group ${k.split('|')[1]} plays at the same leg, day and slot`);
  }
  // Parts and hubs. One level of nesting: a part or a hub conversation may host parts of its own ("in": the part's id),
  // which play inside it; a part of a part hosts nothing. A nested part's leg follows its parent's, and so its slot.
  for (const [host, ps] of Object.entries(parts)) {
    const h = byId[host];
    for (const p of ps) {
      if (!h) { say('PART', p.file, `${p.path}.in`, `host "${host}" does not exist`); continue; }
      const up = ancestors(h);
      if (up.length && parentOf(up[0])) { say('PART', p.file, `${p.path}.in`, `"${host}" is a part of a part: parts nest one level deep (a part or a hub conversation may host parts; theirs may not)`); continue; }
      const hl = posOf(h).legs.map(g => g.id).join(), pl = p.o.leg != null ? M.legsOf(p.o.leg).legs.map(g => g.id).join() : hl;
      const seamEv = ['between', 'post', 'pre'].includes(h.o.ev);
      // A part's in may name a var group's id or any member: it joins whichever member plays, so the group as a whole qualifies.
      const grp = h.o.var != null ? (varGroups[`${h.c}|${h.o.var}`] || [h]) : [h];
      if (!up.length && !grp.some(x => x.o.fixed || ['between', 'post', 'pre'].includes(x.o.ev) || chained.has(x))) say('PART', p.file, `${p.path}.in`, `host "${host}" must be a fixed beat, play in a seam, or be cued by a fixed beat`);
      if (pl !== hl) say('PART', p.file, `${p.path}.leg`, `a part plays in its host's leg (${hl})`);
      if (up.length && ['wd', 'slot'].some(k => p.o[k] != null)) say('PART', p.file, `${p.path}.slot`, `a nested part plays inside its parent ${host}, in its day and slot: it names no wd or slot of its own`);
      const nch = seqsOf(p).choices.length;
      if (!h.o.hub && nch > 2) say('PART', p.file, `${p.path}.ch`, 'a part has at most two choices');
      if (p.o.fixed) {/* reported above */}
    }
    if (h?.o.hub && ps.length < 1) say('PART', h.file, h.path, 'a hub has conversations');
  }
  // What the player sees at once, per scene: a host that is not a hub (with its parts and their nested parts), or a hub
  // conversation that hosts nested parts. The host's choices (one member of its var group plays), and each part's (one
  // member of a part's var group plays), less choices whose needs cannot hold together. A part with two choices must keep
  // the scene to 3 (PART); otherwise more than 3 is a warning (the band holds 3, and the host's own come first).
  // Parts whose in names any member of one var group join whichever member plays (folk.js partsOf), so they are counted
  // together, once, against the group: the largest member's choices plus the parts'.
  const sceneParts = new Map();
  for (const [host, ps] of Object.entries(parts)) {
    const h = byId[host];
    if (!h || h.o.hub) continue;
    const key = h.o.var != null ? `var|${h.c}|${h.o.var}` : host;
    const e = sceneParts.get(key) || {h: h.o.var != null ? (byId[h.o.var] || h) : h, ps: []};
    for (const p of ps) if (!e.ps.includes(p)) e.ps.push(p);
    sceneParts.set(key, e);
  }
  for (const {h, ps} of sceneParts.values()) {
    const host = h.o.id;
    const up = ancestors(h);
    if (up.length && !(up[0].o.hub && up.length === 1)) continue; // a part's scene is its host's, checked there
    const hosts = h.o.var != null ? (varGroups[`${h.c}|${h.o.var}`] || [h]) : [h];
    const opts = [];
    // Each choice's needs are read against its own beat's person (k), as the kernel does.
    const kOf = x => x.o.k || x.owner;
    hosts.forEach(x => seqsOf(x).choices.forEach(({ch}) => opts.push({g: 'host', m: x, k: kOf(x), need: ch?.need})));
    // The scene's parts: the host's own, then (for a host that is not a hub conversation) each part's nested parts.
    const scene = up.length ? ps : ps.flatMap(p => [p, ...(parts[p.o.id] || [])]);
    for (const p of scene) seqsOf(p).choices.forEach(({ch}) => opts.push({g: typeof p.o.var === 'string' ? 'var:' + p.o.var : 'part:' + p.o.id, m: p, k: kOf(p), need: ch?.need}));
    const total = maxVisibleG(opts);
    const two = scene.find(p => seqsOf(p).choices.length === 2);
    const what = up.length ? `hub conversation ${host} and its parts` : `host ${host} and its parts`;
    if (total > 3 && two) say('PART', two.file, `${two.path}.ch`, `${what} can show ${total} choices at once: a part may hold two only while the scene shows 3 at most`);
    else if (total > 3) warn('PARTWARN', h.file, h.path, `${what} can show ${total} choices at once; the band holds 3, and the host's own come first`);
  }
  // tr/endings.json alone: the first entry whose when holds plays, so every entry but the last has a when and the last
  // has none (as a var group's catch-all).
  {
    const al = list.filter(it => it.alone);
    al.forEach((it, i) => {
      const last = i === al.length - 1;
      if (last && it.o.when != null) say('VAR', it.file, `${it.path}.when`, 'the last alone beat has no when: it plays when no other does');
      if (!last && it.o.when == null) say('VAR', it.file, it.path, 'an alone beat before the last needs a when, or the ones after it never play');
    });
    const wt = list.find(it => it.endw);
    if (wt && !seqsOf(wt).choices.length) say('SHAPE', wt.file, wt.path, 'wait has choices: walk, turn or alone');
  }
  // Havasu: nothing after !enddock; at most 3 post beats.
  for (const g of M.legs) {
    const s = M.seams(g).find(s => s.v === '!enddock');
    if (!s) continue;
    const tEnd = M.tOf(s.wd, s.slot);
    for (const it of list) {
      if (!['beat', 'call', 'text', 'wake'].includes(it.type)) continue;
      const lg = posOf(it).legs;
      if (!(lg.length === 1 && lg[0] === g)) continue;
      const t = itemTime(M, it, byId);
      if (it.o.ev === 'post') continue;
      if (t.wd != null && t.slot != null && M.tOf(t.wd, t.slot) > tEnd) say('ENDDOCK', it.file, it.path, `nothing is fixed or delivered on ${g.id} after !enddock`);
    }
    const posts = list.filter(it => it.type === 'beat' && it.o.ev === 'post' && posOf(it).legs.length === 1 && posOf(it).legs[0] === g);
    if (posts.length > 3) say('ENDDOCK', posts[3].file, posts[3].path, `${g.id} has ${posts.length} post beats: the post-race hub holds at most 3`);
  }

  // ---------- results, scope, romance, crime ----------
  // Moto 1 conditions (§6.1, GDD 4.5) outside the places a weekend result may be read: a between beat, the press scrum
  // after moto 1 (the fixed beat at its seam, or a part of it), a beat on moto 1's day at Night, or the next Morning. A
  // weekend with one moto (Cayman) has no moto 1 to read. An ordinary beat on moto 1's evening is not the press scrum.
  const m1On = (g, base, it, t) => {
    if (base.o.ev === 'between' || it.o.ev === 'between') return true;
    const ss = M.seams(g);
    const mt = M.motoTimes(g);
    const s1 = ss.find(s => ['moto1', 'moto3'].includes(s.v));
    if (!s1 || mt.first === mt.last) return false;
    const press = ss.find(s => s.v === 'press' && M.tOf(s.wd, s.slot) > mt.first);
    if (press && base.o.fixed && t.wds.length === 1 && t.wds[0] === press.wd && t.slots.length === 1 && t.slots[0] === press.slot) return true;
    if (!t.wds.length || !t.slots.length) return false;
    return t.wds.every(wd => t.slots.every(sl => (wd === s1.wd && sl === 'n') || (wd === s1.wd + 1 && sl === 'm')));
  };
  const allowedRes = it => {
    // The Sunday press conference comes after the motos; the grid, the Saturday scrum and race morning come before.
    if (it.type === 'seam' && it.seam === 'press') return {res: true, m1: true};
    if (it.type === 'seam' || it.type === 'seamx') return {res: false, m1: false};
    if (['home'].includes(it.type) || ['post', 'travel', 'home', 'gap'].includes(it.o.ev)) return {res: true, m1: true};
    if (['epi', 'dock', 'end', 'endp', 'endtext', 'wake'].includes(it.type)) return {res: true, m1: true};
    const host = rootOf(it);
    const base = host || it;
    if (ancestors(it).some(h => ['post', 'travel'].includes(h.o.ev))) return {res: true, m1: true};
    const {legs} = posOf(base);
    if (!legs.length) return {res: false, m1: false};
    const t = itemTime(M, base, byId);
    let res = true, m1 = true;
    for (const g of legs) {
      if (g.kind !== 'race') {
        const after = M.legs.some(r => r.kind === 'race' && r.li < g.li);
        if (!after) { res = m1 = false; }
        continue;
      }
      const mt = M.motoTimes(g);
      if (mt.last == null) continue;
      const tt = t.wd != null ? M.tOf(t.wd, t.slot || 'm') : null;
      if (tt == null || tt <= mt.last) res = false;
      if (!m1On(g, base, it, t)) m1 = false;
    }
    return {res, m1: m1 || res};
  };
  for (const it of list) {
    const ok = allowedRes(it);
    for (const {w, path} of whensOf(it)) for (const k of Object.keys(w)) {
      if (RESULT_KEYS.includes(k) && !ok.res) say('RESULT', it.file, `${path}.${k}`, `"${k}" reads the weekend result, which only post, resolve, travel and home beats, later legs and race lines may`);
      if (MOTO1_KEYS.includes(k) && !ok.m1) say('RESULT', it.file, `${path}.${k}`, `"${k}" reads moto 1, which only scenes after moto 1 may`);
    }
  }
  const crimeFree = c => P[c]?.city?.crime === false;
  // The crime:false towns an item can play in: its own pack if that pack is crime:false, and the town of every leg it can
  // play on that is (a traveller's or rival's beat, a Miami crew beat or a remote call on R1 plays in Doha). A beat
  // narrowed by when.home:true plays only in Miami.
  // The legs a person can be met on: a traveller (tr, or trav:true) on every leg but the epilogue; anyone else on their
  // own pack's legs and on the legs whose crew lists them (Marin at R1). A town heart's follow block plays on the legs
  // after their town's. Epilogue lines (epi, dock, endings) play only on an epi leg, never on the last race leg.
  const presentLegs = id => {
    const x = people[id];
    if (!x) return [];
    if (x.c === 'tr' || x.p.trav === true) return M.legs.filter(g => g.kind !== 'epi');
    return M.legs.filter(g => g.kind !== 'epi' && (g.c === x.c || arr(g.crew).includes(id)));
  };
  const followLegs = id => {
    const x = people[id];
    if (!x) return [];
    const own = M.legs.filter(g => g.c === x.c && g.kind !== 'epi');
    const after = own.length ? own[own.length - 1].li : Infinity;
    return M.legs.filter(g => g.kind !== 'epi' && g.li > after);
  };
  const EPI_TYPES = ['dock', 'epi', 'endp', 'end', 'endtext'];
  const legsOfItem = it => {
    const o = it.o;
    if (EPI_TYPES.includes(it.type)) return M.legs.filter(g => g.kind === 'epi');
    if (it.follow) return followLegs(it.owner);
    // A chat is offered wherever you meet its owner, unless it is held to legs of its own.
    if (it.type === 'chat' && it.owner && o.leg == null && o.when?.leg == null && o.when?.c == null) return presentLegs(it.owner);
    return posOf(it).legs;
  };
  const cfTowns = it => {
    const out = new Set();
    if (crimeFree(it.c)) out.add(it.c);
    let lg = legsOfItem(it);
    if (it.o.when?.home === true || ancestors(it).some(h => h.o.when?.home === true)) lg = lg.filter(g => g.c === 'mia');
    for (const g of lg) if (crimeFree(g.c)) out.add(g.c);
    return [...out];
  };
  const cfText = {};
  const cfLegName = (it, t) => { const g = legsOfItem(it).find(g => g.c === t); return g ? `${g.id} (${t} is crime:false)` : `pack ${t}`; };
  const cfWhere = legs => { const seen = new Set(), out = []; for (const g of legs) if (crimeFree(g.c) && !seen.has(g.c)) { seen.add(g.c); out.push(`${g.id} (${g.c} is crime:false)`); } return out.join(', '); };
  for (const it of list) {
    const o = it.o, f = it.file;
    const {seqs, choices} = seqsOf(it);
    const panels = seqs.flatMap(s => s.panels.map((p, i) => ({p, path: `${s.path}[${i}]`}))).filter(x => isObj(x.p));
    const inFrame = new Set(panels.flatMap(x => arr(x.p.who).map(w => w?.[0])).filter(Boolean));
    const k = o.k || it.owner;
    if (k) inFrame.add(k);
    for (const x of panels) for (const s of arr(x.p.say)) if (s?.[0] && s[0] !== 'you') inFrame.add(s[0]);
    if (it.type === 'seam') for (const s of arr(o.say)) if (Array.isArray(s) && typeof s[0] === 'string' && s[0] !== 'you') inFrame.add(s[0]);
    // Scope: a pack names its own people and places, and tr people. Miami people only through a remote call, a phone
    // panel or a fly-out; dock and epi panels may name <c>:<place> anywhere.
    const legsHere = posOf(it).legs;
    const restricted = o.leg != null || o.when?.leg != null || o.when?.c != null || (o.in && byId[o.in]);
    const reach = new Set([it.c, 'tr']);
    if (it.c === 'tr' && restricted) for (const g of legsHere) reach.add(g.c);
    for (const h of ancestors(it)) reach.add(h.c);
    // A person on a leg's crew list may name that leg's town in at and bg, on that leg only (tech.md 6.1).
    const crewReach = new Set();
    if (restricted && legsHere.length && legsHere.every(g => arr(g.crew).includes(it.owner))) for (const g of legsHere) crewReach.add(g.c);
    if (typeof o.at === 'string') { const m = /^([a-z]{2,3}):/.exec(o.at); if (m && !reach.has(m[1]) && !crewReach.has(m[1])) say('SCOPE', f, `${it.path}.at`, `${it.c} names a place in pack ${m[1]}`); }
    const remote = o.remote === true || it.type === 'call' || it.type === 'text';
    const flies = fxOf(it).some(x => x.fx.fly);
    // tr/endings.json (dock, noche, wait, alone, next) may name the people of any pack, as dock and epi may name <c>:<place>.
    const endAny = ['end', 'endp', 'endtext'].includes(it.type);
    for (const id of inFrame) {
      const pc2 = people[id]?.c;
      if (!pc2 || reach.has(pc2) || endAny) continue;
      if (pc2 === 'mia' && (remote || flies || panels.some(x => ['phone', 'vc', 'ring'].includes(x.p.kind)))) continue;
      // A person on the crew list of every leg the item plays on is in that town (tech.md 6.1: "Miami people only through
      // remote, fly or crew"): Boyd's houseboat beat at Havasu, written in the hav pack.
      if (legsHere.length && legsHere.every(g => arr(g.crew).includes(id))) continue;
      say('SCOPE', f, it.path, `${it.c} names "${id}" of pack ${pc2}`);
    }
    // Dock, epi and ending panels carry a memory, and so does the opening ("Last October" at the Havasu pits, GDD 2.2).
    const anyPack = ['dock', 'epi', 'end', 'endp'].includes(it.type) || o.ev === 'open';
    for (const x of panels) {
      const bg = x.p.bg;
      const m = typeof bg === 'string' && /^([a-z]{2,3}):/.exec(bg);
      if (m && !anyPack && !reach.has(m[1]) && !crewReach.has(m[1])) say('SCOPE', f, `${x.path}.bg`, `${it.c} names a place in pack ${m[1]}`);
      if (it.follow && typeof bg === 'string' && !(bg.startsWith('@') || setIds.has(bg) || bg === 'black')) say('SCOPE', f, `${x.path}.bg`, 'a follow block names no place: @role and travel sets only');
    }
    if (it.type === 'epi' && typeof o.card?.pic === 'string' && !(P.tr?.inserts || {})[o.card.pic] && !placeOK(o.card.pic, it.c)) say('REF', f, `${it.path}.card.pic`, `"${o.card.pic}" is not an insert or a place`);
    // The End of the Dock (dock, wait, alone) is a goodbye or a walk out, never a ♥ choice, a kiss or a night.
    if (it.type === 'endp' || it.endw || it.alone) {
      for (const c of choices) if (c.ch.heart === true) say('LIMIT', f, `${c.path}.heart`, 'no ♥ choice at the End of the Dock');
      for (const x of panels) if (x.p.kind === 'kiss' || x.p.night === true) say(x.p.night === true ? 'BLACK' : 'LIMIT', f, x.path, 'no kiss or night panels at the End of the Dock');
    }
    // Romance and the young.
    const hearts = choices.filter(c => c.ch.heart === true);
    const allChoices = [...choices];
    for (const p of parts[o.id] || []) allChoices.push(...seqsOf(p).choices);
    if (hearts.length && !allChoices.some(c => c.ch.heart !== true)) say('NOHEART', f, it.path, 'a scene with a ♥ choice also has a choice without one');
    let drank = false;
    for (const c of allChoices) {
      if (c.ch.drink === true) drank = true;
      else if (c.ch.heart === true && drank) say('DRINK', f, c.path, 'a ♥ choice after a drink:true choice in the same scene');
    }
    if (choices.some(c => c.ch.drink === true) && crimeFree(it.c) !== undefined) {
      const drinkAt = arr(pc(it).drink);
      const at = o.at || panels[0]?.p?.bg;
      if (P[it.c]?.city && drinkAt.length && at && !drinkAt.includes(at)) say('DRINK', f, it.path, `drinks are served only at ${drinkAt.join(', ')}`);
    }
    // A demand to pay or to beat someone (ult with an object) is not romance; a demand to drop someone is.
    const romFx = fxOf(it).some(x => ROMANCE_FX.some(k => k in x.fx && !(k === 'ult' && isObj(x.fx.ult) && x.fx.ult.tpl !== 'drop')));
    const kissPanels = panels.filter(x => x.p.kind === 'kiss');
    for (const id of inFrame) {
      if (!people[id]) continue;
      if (M.youngOf(id)) {
        if (hearts.length || kissPanels.some(x => arr(x.p.who).some(w => w[0] === id)) || (romFx && k === id))
          say('YOUNG', f, it.path, `${id} is young: no ♥ choice, flirt, kiss or romance effect touches them`);
      }
      const sh = arr(people[id].p.shield);
      if (sh.length) {
        if (hearts.length && sh.includes('romance')) say('SHIELD', f, it.path, `${id} is shielded from romance`);
        if (choices.some(c => c.ch.drink) && sh.includes('nightlife')) say('SHIELD', f, it.path, `${id} is shielded from drinking scenes`);
        const night = arr(o.slot).includes('n') || o.when?.slot === 'n';
        const placeHere = o.at || panels[0]?.p?.bg;
        const pl = M.places(it.c)[placeHere];
        if (night && sh.includes('nightlife') && pl && arr(pl.roles).some(r => r === 'bar' || r === 'party')) say('SHIELD', f, it.path, `${id} is shielded from Night scenes at a bar or party`);
        const crimeFx = fxOf(it).some(x => ['bet', 'band', 'dirty', 'run', 'heat'].some(kk => kk in x.fx)) || choices.some(c => c.ch.dcost != null);
        if (crimeFx && (sh.includes('betting') || sh.includes('crime'))) say('SHIELD', f, it.path, `${id} is shielded from betting and crime`);
      }
    }
    // A date is romance: a young person never owns one and is never in one.
    if (it.type === 'date') {
      if (M.youngOf(it.owner)) say('YOUNG', f, it.path, `${it.owner} is young: a young person never has a date`);
      for (const id of new Set(panels.flatMap(x => arr(x.p.who).map(w => w?.[0])))) if (id !== it.owner && M.youngOf(id)) say('YOUNG', f, it.path, `${id} is young: a young person is never in a date`);
    }
    for (const {fx, path} of fxOf(it)) for (const kk of ['spk', 'romk', 'jlk']) if (isObj(fx[kk])) for (const id of Object.keys(fx[kk])) if (M.youngOf(id)) say('YOUNG', f, `${path}.${kk}`, `${id} is young`);
    // The cut to black.
    for (const s of seqs) {
      const ps = s.panels;
      const ni = ps.findIndex(p => p?.night === true);
      const bi = ps.findIndex(p => p?.kind === 'black' || p?.bg === 'black');
      if (ni >= 0) {
        const pre = ps.slice(0, ni);
        const okPre = s.choice && (pre.length === 0 || (pre.length === 1 && pre[0]?.kind === 'kiss'));
        if (!okPre) say('BLACK', f, s.path, 'from the choice: at most one kiss panel, then the night insert, then black: nothing else before black');
        if (ps[ni + 1]?.kind !== 'black' && ps[ni + 1]?.bg !== 'black') say('BLACK', f, `${s.path}[${ni}]`, 'the night insert is followed directly by a black panel');
        else if (ps[ni + 2]?.kind !== 'morning') say('BLACK', f, `${s.path}[${ni + 1}]`, 'black is followed by the morning panel');
      } else if (bi >= 0 && ps[bi + 1]?.kind === 'morning') say('BLACK', f, `${s.path}[${bi}]`, 'a cut to black needs the night:true insert directly before it');
    }
    // Town limits.
    const hasKiss = kissPanels.length > 0, hasNight = panels.some(x => x.p.night === true);
    if ((hasKiss || hasNight) && o.limit == null && !['leakp', 'dock'].includes(it.type)) say('LIMIT', f, it.path, 'a scene with a kiss or an overnight declares limit ("kiss" or "night")');
    if (hasKiss || hasNight || hearts.length) for (const g of legsHere) {
      const lm = limitOf(g);
      if (hasKiss && lm.restraint) say('LIMIT', f, it.path, `no kiss on ${g.id} (restraint week)`);
      if (hasNight && (lm.restraint || lm.kissOnly)) say('LIMIT', f, it.path, `no overnight on ${g.id}`);
      if (hearts.length && lm.noNew && people[k]?.c === g.c) say('LIMIT', f, it.path, `no new romance on ${g.id}`);
    }
    // crime:false towns (§2.3), by where the scene plays: an item of any pack that can play on a crime:false town's leg is
    // held to that town's rules. Boyd's book is allowed only in a beat with k:"teo" written in that town's own pack.
    const towns = cfTowns(it);
    if (towns.length) {
      const own = towns.length === 1 && towns[0] === it.c;
      const where = own ? 'in a crime:false pack' : `on ${towns.map(t => cfLegName(it, t)).join(', ')}`;
      const teo = it.type === 'beat' && o.k === 'teo' && towns.every(t => t === it.c);
      const bookMsg = kk => own ? `"${kk}" is allowed only in a beat with k:"teo"` : `"${kk}" ${where} is allowed only in a beat with k:"teo" written in ${towns.join(', ')}'s own pack`;
      for (const {fx, path} of fxOf(it)) {
        for (const kk of CRIME_FX) if (kk in fx) say('CRIMEFREE', f, `${path}.${kk}`, `"${kk}" is refused ${where}`);
        for (const kk of BOOK_FX) if (kk in fx && !teo) say('CRIMEFREE', f, `${path}.${kk}`, bookMsg(kk));
        if (teo) for (const fl of arr(fx.flag)) if (typeof fl === 'string' && !fl.startsWith(it.c + '_')) say('CRIMEFREE', f, `${path}.flag`, `flags in Teo's town beats take the town's code (${it.c}_)`);
      }
      for (const c of choices) if (c.ch.dcost != null && !teo) say('CRIMEFREE', f, `${c.path}.dcost`, bookMsg('dcost'));
      for (const {w, path} of whensOf(it)) for (const kk of CRIME_WHEN) if (kk in w) say('CRIMEFREE', f, `${path}.${kk}`, `"${kk}" is refused ${where}`);
      (cfText[f] ||= []).push({path: it.path, where});
    }
  }
  // The line pools that are not scenes (greetings, reactions, race lines, a follow block's greetings and race lines) are
  // said wherever their owner is met: a traveller's or a crew person's on a crime:false leg are held to that town's rules
  // too. Remote race lines are said on the Sunday call of every road leg. A crime:false pack's own files are checked
  // whole in str().
  for (const c of packCodes) for (const [id, Ls] of Object.entries(P[c].lines || {})) {
    if (crimeFree(c) || !isObj(Ls) || !people[id]) continue;
    const f = `${c}/lines/${id}.json`;
    const mark = (path, legs) => { const w = cfWhere(legs); if (w) (cfText[f] ||= []).push({path, where: `on ${w}`}); };
    const here = presentLegs(id);
    for (const k of ['greet', 'react']) if (Ls[k]) mark(k, here);
    if (isObj(Ls.race)) for (const k of Object.keys(Ls.race)) mark(`race.${k}`, k === 'remote' ? [...here, ...M.groups.road] : here);
    if (isObj(Ls.follow)) for (const k of ['greet', 'race']) if (Ls.follow[k]) mark(`follow.${k}`, followLegs(id));
  }
  // Lock conditions on crime:false town people.
  for (const [id, {c, p}] of Object.entries(people)) if (crimeFree(c) && p.lock) for (const kk of CRIME_WHEN) if (kk in p.lock) say('CRIMEFREE', `${c}/people.json`, `${id}.lock.${kk}`, `"${kk}" is refused in a crime:false pack`);

  // ---------- branch: districts, gates, enc, ends, graph ----------
  const branchStats = {districts: {}, gates: 0, routesSet: 0, routesRead: 0, encs: 0, ends: 0, encPics: 0};
  const allEncs = [];
  const encIds = new Map();
  const slotEncAt = {}; // "leg|wd|slot" -> [{e, file, path}]

  // Helper: legs an enc can play on.
  const encLegs = (c, e, owner) => {
    if (e.leg != null) return M.legsOf(e.leg).legs;
    if (e.when?.leg != null) return M.legsOf(e.when.leg).legs;
    if (e.when?.c != null) { const cs = arr(e.when.c); return M.legs.filter(g => cs.includes(g.c) && g.kind !== 'epi'); }
    if (e.when?.home === true) return M.groups.home;
    if (e.when?.road === true) return M.groups.road;
    if (c === 'tr') return M.legs.filter(g => g.kind !== 'epi');
    return M.legsOfPack(c);
  };

  // Helper: validate one enc or ends panel (ENCPIC: 0 pictures).
  const checkEncPanel = (p, c, legsHere, file, path, errCode = 'ENC') => {
    if (!isObj(p)) { say(errCode, file, path, 'a panel must be an object'); return; }
    for (const k of Object.keys(p)) {
      if (!KEYS.encPanel.includes(k)) say(errCode, file, `${path}.${k}`, `unknown panel key "${k}"`);
    }
    if ('shot' in p) say('ENCPIC', file, `${path}.shot`, 'enc and ends panels carry no shot (0 pictures)');
    if (p.kind != null) {
      if (['photo', 'pov', 'kiss', 'morning'].includes(p.kind)) say('ENCPIC', file, `${path}.kind`, `kind "${p.kind}" is refused in enc and ends panels (0 pictures)`);
      else if (!['card', 'phone', 'insert', 'black'].includes(p.kind)) say('ENCPIC', file, `${path}.kind`, `kind "${p.kind}" is not card, phone, insert or black`);
    }
    if (p.insert != null && !(P.tr?.inserts || {})[p.insert]) say('ENCPIC', file, `${path}.insert`, `insert "${p.insert}" does not exist in tr/inserts.json`);
    if (p.bg != null && p.bg !== 'black') {
      const ok = placeOK(p.bg, c, {setOK: false, roleOK: true, crossOK: true}) || legsHere.some(g => placeOK(p.bg, g.c, {setOK: false, roleOK: true, crossOK: true}));
      if (!ok) say('ENCPIC', file, `${path}.bg`, `bg "${p.bg}" is not an existing place`);
    }
    if (p.light != null && !['day', 'night', 'dim'].includes(p.light)) say(errCode, file, `${path}.light`, 'light is day, night or dim');
    if (p.who != null) {
      if (!Array.isArray(p.who)) say(errCode, file, `${path}.who`, 'who is [[k, mood]]');
      else {
        if (p.who.length > 3) say(errCode, file, `${path}.who`, `${p.who.length} people in a panel: at most 3`);
        p.who.forEach((w, j) => {
          if (!Array.isArray(w) || typeof w[0] !== 'string') { say(errCode, file, `${path}.who[${j}]`, 'who entries are [k, mood]'); return; }
          personRef(w[0], file, `${path}.who[${j}]`);
          if (w[1] != null && !MOODS.includes(w[1])) say(errCode, file, `${path}.who[${j}]`, `mood "${w[1]}" is not up, flat, down or cold`);
        });
      }
    }
    if (p.say != null) {
      if (!Array.isArray(p.say) || !p.say.every(x => Array.isArray(x) && x.length === 2 && typeof x[1] === 'string')) say(errCode, file, `${path}.say`, 'say is [[k | "you", text]]');
      else {
        const sp = new Set(p.say.map(x => x[0]));
        if (sp.size > 1) say(errCode, file, `${path}.say`, 'one speaker per panel');
        for (const k of sp) if (k !== 'you') personRef(k, file, `${path}.say`, 'speaker');
      }
    }
  };

  // 1. GATES: rules.branch and rules.branch.gates shape.
  const g4CleanFlags = [];
  if (branchCfg != null) {
    if (!isObj(branchCfg)) say('GATES', tf, 'rules.branch', 'rules.branch must be an object');
    else {
      for (const k of Object.keys(branchCfg)) if (!['on', 'gates', 'fork'].includes(k)) say('GATES', tf, `rules.branch.${k}`, `unknown branch key "${k}"`);
      if (branchCfg.on != null && typeof branchCfg.on !== 'boolean') say('GATES', tf, 'rules.branch.on', 'rules.branch.on must be true or false');
      if (branchCfg.gates != null && !isObj(branchCfg.gates)) say('GATES', tf, 'rules.branch.gates', 'rules.branch.gates must be an object');
      else if (isObj(branchCfg.gates)) {
        for (const [g, cfg] of Object.entries(branchCfg.gates)) {
          const gp = `rules.branch.gates.${g}`;
          if (!GATE_IDS.includes(g)) { say('GATES', tf, gp, `gate "${g}" must be one of ${GATE_IDS.join(', ')}`); continue; }
          if (!isObj(cfg)) { say('GATES', tf, gp, 'a gate entry must be an object'); continue; }
          branchStats.gates++;
          const fl = M.legById[cfg.from], tl = M.legById[cfg.to];
          if (!fl) say('GATES', tf, `${gp}.from`, `from leg "${cfg.from}" does not exist`);
          if (!tl) say('GATES', tf, `${gp}.to`, `to leg "${cfg.to}" does not exist`);
          if (fl && tl && fl.li > tl.li) say('GATES', tf, gp, `from leg ${cfg.from} is after to leg ${cfg.to}`);
          if (!Array.isArray(cfg.routes) || !cfg.routes.length || !cfg.routes.every(r => typeof r === 'string' && /^[a-z0-9_]+$/.test(r) && r !== 'none')) {
            say('GATES', tf, `${gp}.routes`, 'routes must be a non-empty list of lowercase ids (excluding "none")');
          } else if (new Set(cfg.routes).size !== cfg.routes.length) {
            say('GATES', tf, `${gp}.routes`, 'duplicate route id in routes');
          }
          if (cfg.def != null && (!Array.isArray(cfg.routes) || !cfg.routes.includes(cfg.def))) say('GATES', tf, `${gp}.def`, `def "${cfg.def}" must be in routes`);
          if (g === 'g1' && isObj(cfg.blood)) {
            if (cfg.blood.until != null && !M.legById[cfg.blood.until]) say('GATES', tf, `${gp}.blood.until`, `until leg "${cfg.blood.until}" does not exist`);
            if (cfg.blood.invite != null && allDistricts.size && !allDistricts.has(cfg.blood.invite)) say('GATES', tf, `${gp}.blood.invite`, `invite district "${cfg.blood.invite}" does not exist`);
          }
          if (g === 'g2') {
            if (!isObj(cfg.decide)) say('GATES', tf, `${gp}.decide`, 'g2 needs decide {leg, wd, slot, at}');
            else {
              const dl = M.legById[cfg.decide.leg];
              if (!dl) say('GATES', tf, `${gp}.decide.leg`, `decide leg "${cfg.decide.leg}" does not exist`);
              else {
                if (!Number.isInteger(cfg.decide.wd) || cfg.decide.wd < 1 || cfg.decide.wd > dl.days) say('GATES', tf, `${gp}.decide.wd`, `decide wd ${cfg.decide.wd} is outside leg ${dl.id}`);
                if (!SLOTS.includes(cfg.decide.slot)) say('GATES', tf, `${gp}.decide.slot`, `decide slot "${cfg.decide.slot}" is not m, a, e or n`);
                if (typeof cfg.decide.at !== 'string' || !placeOK(cfg.decide.at, dl.c, {setOK: false})) say('GATES', tf, `${gp}.decide.at`, `decide place "${cfg.decide.at}" does not exist in ${dl.c}`);
              }
            }
            if (cfg.open != null) {
              const ol = isObj(cfg.open) ? M.legById[cfg.open.leg] : null;
              if (!ol || !Number.isInteger(cfg.open.wd) || cfg.open.wd < 1 || cfg.open.wd > ol.days) say('GATES', tf, `${gp}.open`, 'g2 open needs {leg, wd} within that leg');
            }
          }
          if (g === 'g4' && cfg.clean != null) {
            if (!Array.isArray(cfg.clean) || !cfg.clean.every(x => typeof x === 'string')) say('GATES', tf, `${gp}.clean`, 'g4 clean must be a list of flag names');
            else for (const fl2 of cfg.clean) g4CleanFlags.push({fl: fl2, path: `${gp}.clean`});
          }
        }
      }
      if (isObj(branchCfg.fork?.invite)) {
        for (const [rk, did] of Object.entries(branchCfg.fork.invite)) {
          if (!rivalIds.has(rk)) notRival(rk, tf, `rules.branch.fork.invite.${rk}`);
          if (allDistricts.size && !allDistricts.has(did)) say('ROUTE', tf, `rules.branch.fork.invite.${rk}`, `invite district "${did}" is not declared`);
        }
      }
    }
  }

  // 2. DISTRICT & DGATE: city.districts shape, place coverage, door rules.
  for (const c of packCodes) {
    const city = P[c]?.city;
    if (!city || city.districts == null) continue;
    const cf = `${c}/city.json`;
    const ds = city.districts;
    const pls = city.places || {};
    if (!isObj(ds)) { say('DISTRICT', cf, 'districts', 'districts must be an object'); continue; }
    const dids = Object.keys(ds);
    branchStats.districts[c] = dids.length;
    if (c === 'mia') {
      const missingD = MIA_DISTRICTS.filter(x => !(x in ds));
      const extraD = dids.filter(x => !MIA_DISTRICTS.includes(x));
      if (missingD.length || extraD.length) say('DISTRICT', cf, 'districts', `Miami districts must be ${MIA_DISTRICTS.join(', ')}` + (missingD.length ? ` (missing: ${missingD.join(', ')})` : '') + (extraD.length ? ` (extra: ${extraD.join(', ')})` : ''));
    }
    const membersOf = {};
    for (const did of dids) membersOf[did] = [];
    for (const [pid, pl] of Object.entries(pls)) {
      if (!isObj(pl)) continue;
      if (pl.district != null) {
        if (!(pl.district in ds)) say('DISTRICT', cf, `places.${pid}.district`, `district "${pl.district}" is not declared in districts`);
        else membersOf[pl.district].push(pid);
      } else if (pl.kind !== 'trip') {
        say('DISTRICT', cf, `places.${pid}`, `non-trip place "${pid}" has no district`);
      }
    }
    for (const [did, d] of Object.entries(ds)) {
      const dp = `districts.${did}`;
      if (!ID_RE.test(did)) say('DISTRICT', cf, dp, `district id "${did}" must match ^[a-z][a-z0-9]{1,9}$`);
      if (!isObj(d)) { say('DISTRICT', cf, dp, 'a district must be an object'); continue; }
      for (const k of Object.keys(d)) if (!KEYS.district.includes(k)) say('DISTRICT', cf, `${dp}.${k}`, `unknown district key "${k}"`);
      if (typeof d.n !== 'string' || !d.n.trim()) say('DISTRICT', cf, `${dp}.n`, 'a district needs n, its display name');
      if (!Number.isInteger(d.risk) || d.risk < 0 || d.risk > 3) say('DISTRICT', cf, `${dp}.risk`, 'district risk must be a whole number from 0 to 3');
      if (!isObj(d.crowd)) say('DISTRICT', cf, `${dp}.crowd`, 'a district needs crowd {m, a, e, n}');
      else {
        for (const k of Object.keys(d.crowd)) if (!SLOTS.includes(k)) say('DISTRICT', cf, `${dp}.crowd.${k}`, `unknown crowd slot "${k}"`);
        for (const sl of SLOTS) if (typeof d.crowd[sl] !== 'string' || !d.crowd[sl].trim()) say('DISTRICT', cf, `${dp}.crowd.${sl}`, `crowd.${sl} must be a non-empty string`);
      }
      if (!membersOf[did].length) say('DISTRICT', cf, dp, `district "${did}" holds no places`);
      if (d.enc != null && !Array.isArray(d.enc)) say('ENC', cf, `${dp}.enc`, 'enc must be a list of engine scenes');
      // Door checks (DGATE).
      if (d.gate != null) {
        const gp = `${dp}.gate`;
        const g = d.gate;
        if (!isObj(g)) { say('DGATE', cf, gp, 'gate must be an object'); continue; }
        for (const k of Object.keys(g)) if (!KEYS.door.includes(k)) say('DGATE', cf, `${gp}.${k}`, `unknown door key "${k}"`);
        let gatedPlaces = membersOf[did];
        if (g.at != null) {
          if (!Array.isArray(g.at) || !g.at.length || !g.at.every(x => typeof x === 'string')) say('DGATE', cf, `${gp}.at`, 'gate.at must be a non-empty list of place ids');
          else {
            for (const pid of g.at) if (!pls[pid] || pls[pid].district !== did) say('DGATE', cf, `${gp}.at`, `place "${pid}" is not in district "${did}"`);
            gatedPlaces = g.at.filter(pid => pls[pid]);
          }
        }
        for (const pid of gatedPlaces) {
          const pl = pls[pid];
          const rs = arr(pl.roles);
          if (rs.includes('stay') || rs.includes('home') || rs.includes('pits') || pl.kind === 'home' || pl.venue === true || pl.lodge != null) {
            say('DGATE', cf, gp, `door on district "${did}" cannot gate place "${pid}" (stay, home, pits, venue or lodge)`);
          }
        }
        for (const [lk, wk] of [['open', 'why'], ['night', 'whyNight'], ['shut', 'whyShut']]) {
          if (g[lk] == null) continue;
          if (!Array.isArray(g[lk])) { say('DGATE', cf, `${gp}.${lk}`, `${lk} must be a list of door conditions`); continue; }
          if (typeof g[wk] !== 'string' || !g[wk].trim()) say('DGATE', cf, `${gp}.${wk}`, `gate.${lk} needs a non-empty ${wk} reason`);
          g[lk].forEach((cond, ci) => {
            const cp = `${gp}.${lk}[${ci}]`;
            if (!isObj(cond)) { say('DGATE', cf, cp, 'a door condition must be an object'); return; }
            for (const [ck, cv] of Object.entries(cond)) {
              if (!DOOR_KEYS.includes(ck)) { say('DGATE', cf, `${cp}.${ck}`, `unknown door condition key "${ck}"`); continue; }
              if (ck === 'faction') {
                if (!(typeof cv === 'string' || (Array.isArray(cv) && cv.every(x => typeof x === 'string')))) say('DGATE', cf, `${cp}.faction`, 'faction is a lane or list of lanes');
                else for (const x of arr(cv)) if (!FACTIONS.includes(x) && x !== 'none') say('DGATE', cf, `${cp}.faction`, `faction "${x}" is not one of ${FACTIONS.join(', ')} or none`);
              }
              if ((ck === 'fol' || ck === 'bars') && typeof cv !== 'number') say('DGATE', cf, `${cp}.${ck}`, `${ck} must be a number`);
              if (ck === 'debt' && !(typeof cv === 'boolean' || typeof cv === 'number')) say('DGATE', cf, `${cp}.debt`, 'debt must be true, false or a number');
              if (ck === 'slot') {
                if (!(typeof cv === 'string' || (Array.isArray(cv) && cv.every(x => typeof x === 'string')))) say('DGATE', cf, `${cp}.slot`, 'slot must be m, a, e or n');
                else for (const x of arr(cv)) if (!SLOTS.includes(x)) say('DGATE', cf, `${cp}.slot`, `slot "${x}" is not m, a, e or n`);
              }
              if (ck === 'flag' || ck === 'noflag') {
                if (!(typeof cv === 'string' || (Array.isArray(cv) && cv.every(x => typeof x === 'string')))) say('DGATE', cf, `${cp}.${ck}`, `${ck} must be a flag or list of flags`);
                else for (const fl of arr(cv)) flagReads.push({f: fl, file: cf, path: `${cp}.${ck}`, ctx: {c}});
              }
              if (ck === 'route') {
                if (!(typeof cv === 'string' || (Array.isArray(cv) && cv.every(x => typeof x === 'string')))) say('ROUTE', cf, `${cp}.route`, 'route takes "<gate>:<route>" or a list');
                else for (const x of arr(cv)) checkRouteSpec(x, cf, `${cp}.route`);
              }
              if (ck === 'culprit') {
                if (!isObj(branchGates.g2)) say('ROUTE', cf, `${cp}.culprit`, 'culprit requires gate g2 to be declared');
                else if (!(typeof cv === 'string' || (Array.isArray(cv) && cv.every(x => typeof x === 'string')))) say('ROUTE', cf, `${cp}.culprit`, 'culprit takes a person id or list');
                else for (const x of arr(cv)) if (!culpritOK(x)) say('ROUTE', cf, `${cp}.culprit`, `"${x}" is not a valid Gate 2 culprit`);
              }
            }
          });
        }
      }
      // Queue district encs for step 3.
      if (Array.isArray(d.enc)) d.enc.forEach((e, ei) => allEncs.push({e, c, owner: null, district: did, file: cf, path: `${dp}.enc[${ei}]`}));
    }
  }

  // Gather lines/*.json encs.
  for (const c of packCodes) {
    for (const [id, Ls] of Object.entries(P[c]?.lines || {})) {
      if (!isObj(Ls) || Ls.enc == null) continue;
      const lf = `${c}/lines/${id}.json`;
      if (!Array.isArray(Ls.enc)) say('ENC', lf, 'enc', 'enc must be a list of engine scenes');
      else Ls.enc.forEach((e, ei) => allEncs.push({e, c, owner: id, district: null, file: lf, path: `enc[${ei}]`}));
    }
  }

  // Record routeThenLeads from regular beat choices too.
  for (const it of list) {
    for (const {ch} of seqsOf(it).choices) {
      if (isObj(ch.fx?.route) && (arr(ch.then).length || arr(ch.win?.then).length || arr(ch.lose?.then).length)) {
        for (const [g, r] of Object.entries(ch.fx.route)) routeThenLeads.add(`${g}:${r}`);
      }
    }
  }

  // 3. ENC, ENCPIC, GATESLOT, ENCREACH.
  branchStats.encs = allEncs.length;
  for (const entry of allEncs) {
    const {e, c, owner, district, file, path} = entry;
    if (!isObj(e)) { say('ENC', file, path, 'an enc entry must be an object'); continue; }
    for (const k of Object.keys(e)) if (!KEYS.enc.includes(k)) say('ENC', file, `${path}.${k}`, `unknown enc key "${k}"`);
    const on = e.on || 'walk';
    if (!ENC_ON.includes(on)) say('ENC', file, `${path}.on`, `on must be one of ${ENC_ON.join(', ')}`);
    if (typeof e.id !== 'string' || !/^enc_[a-z0-9_]+$/.test(e.id)) say('ENC', file, `${path}.id`, `enc id "${e.id}" must start with enc_ and use lowercase letters, digits and _`);
    else if (ids[e.id] || byId[e.id] || encIds.has(e.id)) say('ENC', file, `${path}.id`, `enc id "${e.id}" is already used in ${ids[e.id] || byId[e.id]?.file || encIds.get(e.id)}`);
    else encIds.set(e.id, file);
    if (e.k != null) personRef(e.k, file, `${path}.k`);
    if (e.leg != null) legRuleCheck(e.leg, file, `${path}.leg`);
    if (e.slot != null) for (const s of arr(e.slot)) if (!SLOTS.includes(s)) say('ENC', file, `${path}.slot`, `slot "${s}" is not m, a, e or n`);
    if (e.district != null) for (const d of arr(e.district)) if (!allDistricts.has(d)) say('ENC', file, `${path}.district`, `district "${d}" is not declared`);
    if (e.after != null && !isObj(branchGates[e.after])) say('ROUTE', file, `${path}.after`, `after names undeclared gate "${e.after}"`);
    if (e.gate != null && !isObj(branchGates[e.gate])) say('ROUTE', file, `${path}.gate`, `gate "${e.gate}" is not declared`);
    const legsHere = encLegs(c, e, owner);
    entry.legs = legsHere;
    const wdsHere = e.wd != null ? arr(e.wd).filter(x => typeof x === 'number') : [];
    const slotsHere = e.slot != null ? arr(e.slot) : [];
    const kEff = e.k || owner;
    const ctx = {c, k: kEff, enc: {legs: legsHere, wds: wdsHere, slots: slotsHere}};
    if (e.at != null) for (const a of arr(e.at)) {
      const ok = placeOK(a, c) || legsHere.some(g => placeOK(a, g.c));
      if (!ok) say('REF', file, `${path}.at`, `place "${a}" does not exist`);
    }
    if (e.when != null) checkWhen(e.when, file, `${path}.when`, ctx);
    if (!Array.isArray(e.panels) || !e.panels.length) say('ENC', file, `${path}.panels`, 'an enc needs a non-empty panels list');
    else e.panels.forEach((p, pi) => checkEncPanel(p, c, legsHere, file, `${path}.panels[${pi}]`, 'ENC'));
    const chs = e.ch != null ? (Array.isArray(e.ch) ? e.ch : (say('ENC', file, `${path}.ch`, 'ch must be a list'), [])) : [];
    if (e.gate != null) {
      const routeChs = chs.filter(ch => isObj(ch?.fx?.route) && e.gate in ch.fx.route);
      if (routeChs.length < 2 || routeChs.length > 4) say('ENC', file, `${path}.ch`, `gate enc has ${routeChs.length} route choices: must have 2 to 4`);
      if (chs.length > 8) say('ENC', file, `${path}.ch`, `gate enc has ${chs.length} choices: at most 8`);
      if (!routeChs.some(ch => !ch.need || !Object.keys(ch.need).length)) say('GATESLOT', file, `${path}.ch`, `gate scene ${e.id} must keep at least one route choice free of need`);
    } else if (chs.length !== 0 && (chs.length < 2 || chs.length > 4)) {
      say('ENC', file, `${path}.ch`, `enc has ${chs.length} choices: must be 0 or 2 to 4`);
    }
    const cfOn = legsHere.filter(g => crimeFree(g.c));
    if (cfOn.length) (cfText[file] ||= []).push({path, where: `on ${cfWhere(cfOn)}`});
    chs.forEach((ch, ci) => {
      const cp = `${path}.ch[${ci}]`;
      if (!isObj(ch)) { say('ENC', file, cp, 'a choice must be an object'); return; }
      for (const k of Object.keys(ch)) if (!KEYS.choice.includes(k)) say('ENC', file, `${cp}.${k}`, `unknown choice key "${k}"`);
      if (typeof ch.t !== 'string') say('ENC', file, `${cp}.t`, 'a choice needs t, its label');
      if (ch.need != null) checkWhen(ch.need, file, `${cp}.need`, ctx);
      if (ch.fx != null) checkFx(ch.fx, file, `${cp}.fx`, ctx);
      for (const w of ['win', 'lose']) {
        if (isObj(ch[w]?.fx)) checkFx(ch[w].fx, file, `${cp}.${w}.fx`, ctx);
        if (Array.isArray(ch[w]?.then)) ch[w].then.forEach((p, pi) => checkEncPanel(p, c, legsHere, file, `${cp}.${w}.then[${pi}]`, 'ENC'));
      }
      if (Array.isArray(ch.then)) ch.then.forEach((p, pi) => checkEncPanel(p, c, legsHere, file, `${cp}.then[${pi}]`, 'ENC'));
      if (isObj(ch.fx?.route) && (arr(ch.then).length || arr(ch.win?.then).length || arr(ch.lose?.then).length)) {
        for (const [g, r] of Object.entries(ch.fx.route)) routeThenLeads.add(`${g}:${r}`);
      }
      if (ch.heart === true) {
        if (!kEff || !people[kEff] || people[kEff].p.rom !== 1 || M.youngOf(kEff) || arr(people[kEff].p.shield).includes('romance')) {
          say('ENC', file, `${cp}.heart`, `heart choice on enc ${e.id} requires a romanceable owner (25+, unshielded)`);
        }
      }
      if (cfOn.length) {
        const allFxs = [ch.fx, ch.win?.fx, ch.lose?.fx].filter(isObj);
        for (const fx of allFxs) for (const kk of [...CRIME_FX, ...BOOK_FX]) if (kk in fx) say('ENC', file, `${cp}.fx.${kk}`, `crime effect "${kk}" is refused on ${cfWhere(cfOn)}`);
        if (ch.dcost != null) say('ENC', file, `${cp}.dcost`, `dcost is refused on ${cfWhere(cfOn)}`);
      }
    });
    // GATESLOT for slot encs.
    if (on === 'slot') {
      const sl = typeof e.leg === 'string' ? M.legById[e.leg] : null;
      if (!sl || !Number.isInteger(e.wd) || e.wd < 1 || e.wd > sl.days || typeof e.slot !== 'string' || !SLOTS.includes(e.slot) || typeof e.at !== 'string' || !placeOK(e.at, sl.c, {setOK: false})) {
        say('GATESLOT', file, path, 'a slot enc needs single leg, wd within that leg, single slot, and existing place at');
      } else {
        const key = `${sl.id}|${e.wd}|${e.slot}`;
        if (fixedAt[key]?.length) say('GATESLOT', file, path, `slot enc ${e.id} collides with fixed item at ${key.replace(/\|/g, ' ')}`);
        if (M.seams(sl).some(s => s.story && s.wd === e.wd && s.slot === e.slot)) say('GATESLOT', file, path, `slot enc ${e.id} sits on a story seam at ${key.replace(/\|/g, ' ')}`);
        const prev = slotEncAt[key] || [];
        if (prev.some(x => !needsClash(x.e.when, e.when, true))) say('GATESLOT', file, path, `slot enc ${e.id} collides with slot enc ${prev[0].e.id} at ${key.replace(/\|/g, ' ')}`);
        (slotEncAt[key] ||= []).push({e, file, path});
      }
    }
    // ENCREACH for walk encs with k and !meet.
    if (on === 'walk' && kEff && people[kEff] && !e.meet) {
      const sched = people[kEff].p.sched || [];
      const eSlots = (e.slot != null ? arr(e.slot) : e.when?.slot != null ? arr(e.when.slot) : SLOTS).map(s => M.slotIdx[s]).filter(i => i != null);
      const eDists = e.district != null ? arr(e.district) : district ? [district] : null;
      const ePlaces = e.at != null ? arr(e.at) : eDists ? (() => {
        const out = [];
        for (const pc2 of (c === 'tr' ? [...packCodes] : [c])) {
          for (const [pid, pl] of Object.entries(M.places(pc2))) if (pl && eDists.includes(pl.district)) out.push(pid);
        }
        return out;
      })() : null;
      const kLegs = presentLegs(kEff);
      const canMeet = sched.some(row => {
        if (!Array.isArray(row)) return false;
        const cov = rowCovers(M, row);
        if (!cov.some(si => eSlots.includes(si))) return false;
        const rule = isObj(row[3]) ? row[3] : {};
        if (rule.faction != null && e.when?.faction != null && !arr(rule.faction).some(x => arr(e.when.faction).includes(x))) return false;
        const rLegs = rule.leg != null ? M.legsOf(rule.leg).legs : kLegs;
        const common = legsHere.filter(g => rLegs.includes(g));
        if (!common.length) return false;
        if (!ePlaces) return true;
        const where = row[0];
        return common.some(g => {
          if (ePlaces.includes(where)) return true;
          const m = /^([a-z]{2,3}):([a-z][a-z0-9]*)$/.exec(where);
          if (m) return m[1] === g.c && ePlaces.includes(m[2]);
          if (where.startsWith('@')) {
            const r = M.resolveBg(where, people[kEff].c, g);
            return !!(r && r.kind === 'place' && r.c === g.c && ePlaces.includes(r.id));
          }
          return people[kEff].c === g.c && ePlaces.includes(where);
        });
      });
      if (!canMeet) say('ENCREACH', file, path, `walk enc ${e.id} needs ${kEff}, who has no schedule row placing them at ${e.at || e.district || district || 'here'} on its legs and slots`);
    }
  }

  // Validate g4.clean flags now that all enc fx have been scanned.
  for (const {fl, path} of g4CleanFlags) {
    if (!flagSets[fl] && !knownFlag(fl)) pendOr(pendId(fl), 'GATES', tf, path, `g4 clean flag "${fl}" is never set in data`);
  }

  // 4. ENDS & ENCPIC on tr/endings.json ends.
  {
    const ends = P.tr?.endings?.ends;
    if (branchGates.g5 && ends == null) say('ENDS', 'tr/endings.json', 'ends', 'gate g5 is declared, so tr/endings.json needs ends');
    if (ends != null) {
      if (!isObj(ends)) say('ENDS', 'tr/endings.json', 'ends', 'ends must be an object with crown, phantom, fall, burn');
      else {
        const fams = Object.keys(BRANCH_ENGINE.subs);
        for (const k of Object.keys(ends)) if (!fams.includes(k)) say('ENDS', 'tr/endings.json', `ends.${k}`, `unknown ending family "${k}"`);
        const epiLegs = M.legs.filter(g => g.kind === 'epi');
        for (const fam of fams) {
          const fo = ends[fam];
          if (!isObj(fo)) { say('ENDS', 'tr/endings.json', `ends.${fam}`, `ending family "${fam}" is missing`); continue; }
          const wantSubs = BRANCH_ENGINE.subs[fam];
          if (typeof fo.n !== 'string' || !fo.n.trim()) say('ENDS', 'tr/endings.json', `ends.${fam}.n`, `ending family "${fam}" needs display name n`);
          for (const k of Object.keys(fo)) if (k !== 'n' && !wantSubs.includes(k)) say('ENDS', 'tr/endings.json', `ends.${fam}.${k}`, `unknown ending sub "${k}"`);
          for (const sub of wantSubs) {
            const so = fo[sub];
            const sp = `ends.${fam}.${sub}`;
            if (!isObj(so)) { say('ENDS', 'tr/endings.json', sp, `ending "${fam}.${sub}" is missing`); continue; }
            branchStats.ends++;
            for (const k of Object.keys(so)) if (!['t', 'panels'].includes(k)) say('ENDS', 'tr/endings.json', `${sp}.${k}`, `unknown key "${k}"`);
            if (typeof so.t !== 'string' || !so.t.trim()) say('ENDS', 'tr/endings.json', `${sp}.t`, 'ending sub needs title t');
            if (!Array.isArray(so.panels) || !so.panels.length) say('ENDS', 'tr/endings.json', `${sp}.panels`, 'ending sub needs a non-empty panels list');
            else so.panels.forEach((p, pi) => checkEncPanel(p, 'tr', epiLegs, 'tr/endings.json', `${sp}.panels[${pi}]`, 'ENDS'));
          }
        }
      }
    }
  }

  // 5. DREACH: every gated district reachable by every lane (vos, boyd, indie, none) on at least one slot or via invite/fol/debt.
  for (const c of packCodes) {
    const ds = P[c]?.city?.districts;
    if (!isObj(ds)) continue;
    const cf = `${c}/city.json`;
    for (const [did, d] of Object.entries(ds)) {
      const gate = d?.gate;
      if (!isObj(gate)) continue;
      const hasInv = inviteSources.has(did);
      const shutAlways = (cond, lane, sl, withInv) => {
        if (!isObj(cond)) return false;
        if (cond.faction != null && !arr(cond.faction).includes(lane)) return false;
        if (cond.slot != null && !arr(cond.slot).includes(sl)) return false;
        if (cond.bars != null) return cond.bars <= 0;
        if (withInv) return false;
        return cond.flag == null && cond.noflag == null && cond.route == null && cond.culprit == null && cond.fol == null && cond.debt == null;
      };
      const condOpens = (cond, lane, sl) => {
        if (!isObj(cond)) return false;
        if (cond.faction != null && !arr(cond.faction).includes(lane)) return false;
        if (cond.slot != null && !arr(cond.slot).includes(sl)) return false;
        return true;
      };
      for (const lane of [...FACTIONS, 'none']) {
        const ok = SLOTS.some(sl => {
          if (Array.isArray(gate.shut) && gate.shut.some(cond => shutAlways(cond, lane, sl, hasInv))) return false;
          if (hasInv) return true;
          const list2 = sl === 'n' && gate.night != null ? gate.night : gate.open;
          if (list2 == null) return true;
          return Array.isArray(list2) && list2.some(cond => condOpens(cond, lane, sl));
        });
        if (!ok) say('DREACH', cf, `districts.${did}.gate`, `district "${did}" is shut at every slot for lane "${lane}" with no invite, fol or debt way in`);
      }
    }
  }

  // 6. ROUTESET & ROUTELEAD for every declared gate route.
  for (const [g, cfg] of Object.entries(branchGates)) {
    if (!GATE_IDS.includes(g) || !isObj(cfg) || !Array.isArray(cfg.routes)) continue;
    for (const r of cfg.routes) {
      if (typeof r !== 'string') continue;
      const key = `${g}:${r}`;
      const isSet = routeSets.has(key) || BRANCH_ENGINE.sets.includes(key);
      const isRead = routeReads.has(key) || BRANCH_ENGINE.reads.includes(key) || routeThenLeads.has(key);
      if (isSet) branchStats.routesSet++;
      else say('ROUTESET', tf, `rules.branch.gates.${g}.routes`, `route "${key}" is never set by data or the engine`);
      if (isRead) branchStats.routesRead++;
      else say('ROUTELEAD', tf, `rules.branch.gates.${g}.routes`, `route "${key}" is never read by data, doors or the engine, and no choice setting it carries then panels`);
    }
  }

  // 7. UNREACH: beats, encs, and queue encs refuted on every path.
  const checkReachWhen = (w, file, path, legs, extraWhens = []) => {
    if (!isObj(w)) return;
    if (Array.isArray(w.faction) && !w.faction.length) say('UNREACH', file, `${path}.faction`, 'empty faction list can never hold');
    if (Array.isArray(w.route) && !w.route.length) say('UNREACH', file, `${path}.route`, 'empty route list can never hold');
    if (Array.isArray(w.culprit) && !w.culprit.length) say('UNREACH', file, `${path}.culprit`, 'empty culprit list can never hold');
    if (Array.isArray(w.ending) && !w.ending.length) say('UNREACH', file, `${path}.ending`, 'empty ending list can never hold');
    if (isObj(w.fork)) {
      for (const [rk, rv] of Object.entries(w.fork)) {
        if (!rivalIds.has(rk)) say('UNREACH', file, `${path}.fork.${rk}`, `fork names "${rk}", who is not a rival`);
        if (Array.isArray(rv) && !rv.length) say('UNREACH', file, `${path}.fork.${rk}`, 'empty fork list can never hold');
      }
    }
    const maxLi = legs.length ? Math.max(...legs.map(g => g.li)) : Infinity;
    if (w.route != null) {
      const specs = arr(w.route).filter(x => typeof x === 'string' && x.includes(':'));
      if (specs.length && specs.every(s => {
        const i = s.indexOf(':'), g = s.slice(0, i), r = s.slice(i + 1);
        const fromLi = M.legById[branchGates[g]?.from]?.li;
        return r !== '-' && fromLi != null && fromLi > maxLi;
      })) say('UNREACH', file, `${path}.route`, `route "${specs.join(', ')}" opens after this item's last leg`);
    }
    if (w.culprit != null && arr(w.culprit).length) {
      const r4Li = M.legById[branchGates.g2?.from || 'R4']?.li;
      if (r4Li != null && maxLi < r4Li) say('UNREACH', file, `${path}.culprit`, `culprit cannot hold before ${branchGates.g2?.from || 'R4'}`);
    }
    if (w.ending != null && arr(w.ending).length && legs.length && legs.every(g => g.kind !== 'epi')) {
      say('UNREACH', file, `${path}.ending`, 'ending can only hold on the epilogue leg');
    }
    for (const ew of extraWhens) {
      if (isObj(ew) && routesClash(w.route, ew.route)) say('UNREACH', file, path, 'conflicting routes on the same gate can never both hold');
    }
  };
  for (const it of list) {
    const legs = posOf(it).legs;
    const extras = [];
    if (isObj(it.o.vgate)) extras.push(it.o.vgate);
    for (const h of ancestors(it)) if (isObj(h.o.when)) extras.push(h.o.when);
    if (isObj(it.o.when)) checkReachWhen(it.o.when, it.file, `${it.path}.when`, legs, extras);
    if (isObj(it.o.vgate)) checkReachWhen(it.o.vgate, it.file, `${it.path}.vgate`, legs, []);
    for (const {ch, path} of seqsOf(it).choices) {
      if (isObj(ch.need)) checkReachWhen(ch.need, it.file, `${path}.need`, legs, [it.o.when, ...extras]);
    }
  }
  for (const entry of allEncs) {
    const {e, file, path, legs} = entry;
    if (!isObj(e)) continue;
    if ((e.on || 'walk') === 'queue' && typeof e.id === 'string' && !BRANCH_ENGINE.queues.includes(e.id)) {
      say('UNREACH', file, path, `queue enc "${e.id}" is not queued by the engine (BRANCH_ENGINE.queues)`);
    }
    if (isObj(e.when)) checkReachWhen(e.when, file, `${path}.when`, legs || [], []);
    for (let i = 0; i < arr(e.ch).length; i++) {
      const ch = e.ch[i];
      if (isObj(ch?.need)) checkReachWhen(ch.need, file, `${path}.ch[${i}].need`, legs || [], [e.when]);
    }
  }

  // 8. STRAND: story seams, non-vgate fixed var groups, and choices with route needs.
  const whenRefuted = (w, lane, cg, cr) => {
    if (!isObj(w)) return false;
    if (lane && w.faction != null && !arr(w.faction).includes(lane)) return true;
    if (cg && cr) {
      if (w.route != null) {
        const specs = arr(w.route).filter(x => typeof x === 'string' && x.includes(':'));
        if (specs.length && specs.every(s => s.slice(0, s.indexOf(':')) === cg)) {
          const hit = specs.some(s => {
            const rt = s.slice(s.indexOf(':') + 1);
            if (rt === '-') return false;
            if (rt === '*') return cr !== 'none';
            return rt === cr;
          });
          if (!hit) return true;
        }
      }
      if (cg === 'g2' && cr === 'none' && w.culprit != null) return true;
    }
    return false;
  };
  const checkSlotMembers = (members, g, label) => {
    if (!members.length) return;
    for (const lane of FACTIONS) {
      if (!members.some(m => !whenRefuted(m.o.when, lane, null, null) && !whenRefuted(m.o.vgate, lane, null, null))) {
        say('STRAND', members[0].file, members[0].path, `${label} has no unrefuted beat for lane "${lane}"`);
      }
    }
    for (const [cg, cfg] of Object.entries(branchGates)) {
      const toLeg = M.legById[cfg?.to];
      if (!toLeg || toLeg.li >= g.li) continue;
      for (const cr of [...arr(cfg.routes), 'none']) {
        if (!members.some(m => !whenRefuted(m.o.when, null, cg, cr) && !whenRefuted(m.o.vgate, null, cg, cr))) {
          say('STRAND', members[0].file, members[0].path, `${label} has no unrefuted beat for closed gate route "${cg}:${cr}"`);
        }
      }
    }
  };
  const checkedVar = new Set();
  for (const g of M.legs) {
    for (const s of M.seams(g)) {
      if (!s.story) continue;
      const here = fixedAt[`${g.id}|${s.wd}|${s.slot}`];
      if (!here?.length) continue;
      const first = here[0].it;
      const members = first.o.var != null ? (varGroups[`${first.c}|${first.o.var}`] || [first]) : here.map(x => x.it);
      if (first.o.var != null) checkedVar.add(`${first.c}|${first.o.var}`);
      checkSlotMembers(members, g, `story seam ${s.v} on ${g.id}`);
    }
  }
  for (const [vk, members] of Object.entries(varGroups)) {
    if (checkedVar.has(vk) || !members.length || !members[0].o.fixed) continue;
    if (members.some(m => m.o.vgate != null)) continue;
    for (const g of posOf(members[0]).legs) checkSlotMembers(members, g, `fixed var group ${vk.split('|')[1]} on ${g.id}`);
  }
  for (const it of list) {
    const chs = seqsOf(it).choices;
    if (chs.some(c => c.ch?.need?.route != null) && !chs.some(c => c.ch?.need?.route == null)) {
      say('STRAND', it.file, it.path, 'a beat with a route need on a choice must keep at least one choice without a route need');
    }
  }
  for (const {e, file, path} of allEncs) {
    if (!isObj(e) || e.gate != null || !Array.isArray(e.ch) || !e.ch.length) continue;
    if (e.ch.some(ch => ch?.need?.route != null) && !e.ch.some(ch => ch?.need?.route == null)) {
      say('STRAND', file, path, 'an enc with a route need on a choice must keep at least one choice without a route need');
    }
  }

  // ---------- flags ----------
  const readersAll = [...flagReads];
  for (const [id, {c, p}] of Object.entries(people)) {/* lock reads were pushed by checkWhen */}
  // Flag order is by (leg, wd, slot) in calendar order: a reader's latest possible time against the setters' earliest.
  // An item with no wd or slot spans its whole leg (or the whole day).
  const ordOf = (li, wd, si) => li * 1000 + wd * 10 + si;
  const timeOf = (it, latest) => {
    const lg = posOf(it), host = rootOf(it);
    const t = itemTime(M, it, byId), base = host ? itemTime(M, host, byId) : t;
    const wds = (t.wds.length ? t.wds : base.wds).filter(x => typeof x === 'number');
    const sls = (t.slots.length ? t.slots : base.slots).map(x => M.slotIdx[x]).filter(x => x != null);
    if (latest) return lg.maxLi === Infinity ? Infinity : ordOf(lg.maxLi, wds.length ? Math.max(...wds) : 99, sls.length ? Math.max(...sls) : 9);
    return ordOf(lg.minLi, wds.length ? Math.min(...wds) : 0, sls.length ? Math.min(...sls) : 0);
  };
  const liOfCtx = ctx => {
    if (ctx.it) return posOf(ctx.it).maxLi;
    if (ctx.enc) return ctx.enc.legs.length ? Math.max(...ctx.enc.legs.map(g => g.li)) : Infinity;
    if (ctx.lock && ctx.k && people[ctx.k]) { const ls = M.legsOfPack(people[ctx.k].c); return ls.length ? ls[ls.length - 1].li : Infinity; }
    return Infinity;
  };
  const latestOfCtx = ctx => {
    if (ctx.it) return timeOf(ctx.it, true);
    if (ctx.enc) {
      const li = liOfCtx(ctx);
      if (li === Infinity) return Infinity;
      const wds = ctx.enc.wds, sls = ctx.enc.slots.map(x => M.slotIdx[x]).filter(x => x != null);
      return ordOf(li, wds.length ? Math.max(...wds) : 99, sls.length ? Math.max(...sls) : 9);
    }
    return liOfCtx(ctx) === Infinity ? Infinity : ordOf(liOfCtx(ctx), 99, 9);
  };
  const earliestOfCtx = ctx => {
    if (ctx.it) return timeOf(ctx.it, false);
    if (ctx.enc) {
      const li = ctx.enc.legs.length ? Math.min(...ctx.enc.legs.map(g => g.li)) : 0;
      const wds = ctx.enc.wds, sls = ctx.enc.slots.map(x => M.slotIdx[x]).filter(x => x != null);
      return ordOf(li, wds.length ? Math.min(...wds) : 0, sls.length ? Math.min(...sls) : 0);
    }
    return 0;
  };
  for (const r of readersAll) {
    if (typeof r.f !== 'string') continue;
    if (knownFlag(r.f)) continue;
    const ss = flagSets[r.f];
    if (!ss) {
      const mf = metFlag(r.f);
      pendOr(mf ? pendPack(mf[1]) || pendPerson(mf[2]) : pendId(r.f) || (rosterPending ? 'people' : null), 'FLAGREAD', r.file, r.path, mf ? `flag "${r.f}" names nobody: ${mf[2]} is not a person of pack ${mf[1]}` : `flag "${r.f}" is read but never set`);
      continue;
    }
    const first = Math.min(...ss.map(s => earliestOfCtx(s.ctx)));
    const last = latestOfCtx(r.ctx);
    // Set and read in the same leg, day and slot: fine only if some setter there plays before the reader (the slot's fixed
    // beat or hub before an ordinary beat, a host before its parts and conversations, or the reader's own item).
    if (first === last && r.ctx.it && last !== Infinity) {
      const rit = r.ctx.it, rbase = rootOf(rit) || rit, rup = ancestors(rit);
      const before = ss.filter(x => earliestOfCtx(x.ctx) === first && x.ctx.it).some(x => {
        const sit = x.ctx.it, sbase = rootOf(sit) || sit;
        if (sit === rit || (sbase === rbase && sbase.o.hub)) return true;
        // endings.alone plays before noche (tr_alone).
        if (sit.alone && rit.type === 'end' && /^noche\[/.test(rit.path)) return true;
        // A setter up the reader's chain (its host, or a nested part's parent part) plays before it.
        if (rup.includes(sit) || (sit.o.var && rup.some(h => h.o.id === sit.o.var || byId[sit.o.var] === h))) return true;
        return !!sbase.o.fixed && !rbase.o.fixed && sbase !== rbase;
      });
      if (!before) {
        const sib = ss.some(x => { const b = x.ctx.it && (rootOf(x.ctx.it) || x.ctx.it); return b && b.o.var && b !== rbase && b.o.var === rbase.o.var; });
        say('FLAGREAD', r.file, r.path, sib ? `flag "${r.f}" is set by another beat of var group ${rbase.o.var}, and only one of them plays` : `flag "${r.f}" is set and read in the same slot, and the reader can play before the setter`);
        continue;
      }
    }
    if (first > last) say('FLAGREAD', r.file, r.path, Math.floor(first / 1000) > Math.floor(latestOfCtx(r.ctx) / 1000) ? `flag "${r.f}" is read before any leg that sets it` : `flag "${r.f}" is read earlier in the leg than any beat that sets it`);
  }
  const readSet = new Set(readersAll.map(r => r.f));
  for (const [fl, ss] of Object.entries(flagSets)) {
    if (!readSet.has(fl)) warn('FLAGUNUSED', ss[0].file, ss[0].path, `flag "${fl}" is set but never read`);
    const hv = /^hv_(.+)$/.exec(fl);
    if (hv) for (const s of ss) {
      const it = s.ctx.it, owner = it?.owner;
      if (owner !== hv[1] || people[hv[1]]?.p.town !== 'heart') say('HV', s.file, s.path, `hv_${hv[1]} is set only by ${hv[1]}'s own beats, and ${hv[1]} must be a town heart`);
    }
  }
  for (const it of list) for (const {ch, path} of seqsOf(it).choices) if (ch.remember != null) {
    const fls = arr(ch.fx?.flag);
    if (!fls.length) say('REMEMBER', it.file, `${path}.remember`, 'a remembered choice sets a flag that is read later');
    else if (!fls.some(fl => readersAll.some(r => r.f === fl && latestOfCtx(r.ctx) >= timeOf(it, false)))) say('REMEMBER', it.file, `${path}.remember`, `no later read of ${fls.join(', ')}`);
  }

  // ---------- words ----------
  checkWords();
  function checkWords() {
    const gtaRe = banRe([...GTA_CORE, ...arr(ban.gta)]);
    const jetRe = banRe(JET);
    const agRe = banRe(arr(ban.agency));
    const denyAll = banRe(arr(ban.deny));
    const promptRe = banRe([...PROMPT_CORE, ...arr(ban.prompt)]);
    const endRe = banRe(arr(ban.endear));
    // ban.crime words match with their inflections too (kilos, smuggling, smuggler, smuggled): the last word of each
    // entry takes -s, -es, -ed, -er, -ers or -ing, with a final e dropped before a vowel suffix.
    const crimeRe = (() => {
      // An entry that is itself inflected (trafficking, smugglers, kilos) is taken back to its base first, so every form of
      // that base matches too (trafficker, traffickers, trafficked); a base of fewer than 4 letters is not taken ("weed"
      // is not "we" + ed).
      const forms = last => {
        const out = new Set([last]);
        const strip = w => {
          const m = /^(.+?)(ing|ed|ers|er|es|s)$/i.exec(w);
          if (!m || m[1].length < 4 || (m[2].toLowerCase() === 's' && /s$/i.test(m[1]))) return [];
          const b = m[1];
          return ['ing', 'ed', 'er', 'ers'].includes(m[2].toLowerCase()) ? [b, b + 'e'] : [b];
        };
        for (const b of strip(last)) { out.add(b); for (const bb of strip(b)) out.add(bb); }
        return [...out];
      };
      const pats = arr(ban.crime).filter(w => typeof w === 'string' && w.trim()).flatMap(w => {
        const m = /^(.*?)([A-Za-z]+)$/.exec(w.trim());
        if (!m) return [esc(w)];
        const [, head] = m;
        return forms(m[2]).map(last => {
          const stem = /e$/i.test(last) ? last.slice(0, -1) : last;
          const tail = /e$/i.test(last) ? '(?:e|es|ed|er|ers|ing)' : '(?:s|es|ed|er|ers|ing|' + esc(last.slice(-1)) + '(?:ed|er|ers|ing))?';
          return esc(head) + esc(stem) + tail;
        });
      });
      if (!pats.length) return () => null;
      const re = new RegExp(`(?<![A-Za-z0-9])(${pats.join('|')})(?![A-Za-z0-9])`, 'i');
      return s => { const m = re.exec(s); return m ? m[1] : null; };
    })();
    const denyOf = {};
    for (const c of packCodes) denyOf[c] = banRe(arr(P[c]?.city?.deny));
    const W = words();
    const extra = new Set(['a', 'i', 'o', 'ok', 'okay', 'tv', 'ski', 'skis', 'moto', 'motos']);
    // Each entry's words, as a line's word is read (Nor'wester as "nor'wester" and "norwester"), plus the parts either side
    // of an apostrophe ("nor", "wester").
    const wordsOf = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").split(/[^a-zÀ-ɏ']+/).flatMap(x => { x = x.replace(/^'+|'+$/g, ''); return x ? [x, x.replace(/'/g, ''), ...x.split("'")] : []; }).filter(Boolean);
    for (const w of arr(T.en)) for (const x of wordsOf(w)) extra.add(x);
    const nameWords = new Set();
    const addWords = s => { for (const x of wordsOf(s)) nameWords.add(x); };
    for (const {p} of Object.values(people)) { addWords(p.n); addWords(p.full); }
    for (const c of packCodes) {
      const cty = P[c]?.city || {};
      addWords(cty.n); addWords(cty.country); addWords(cty.trophy);
      for (const pl of Object.values(cty.places || {})) addWords(pl?.n);
      for (const a of arr(cty.allow)) addWords(a);
    }
    for (const s of Object.values(P.tr?.sets || {})) addWords(s?.n);
    // tr has no city.json: its own allow list (places and names) and checked words live in tr/lang.json.
    for (const a of arr(P.tr?.lang?.allow)) addWords(a);
    const safeOf = {};
    for (const c of packCodes) { safeOf[c] = new Set(); for (const w of [...arr(P[c]?.city?.lang?.safe), ...arr(P[c]?.lang?.safe)]) for (const x of wordsOf(w)) safeOf[c].add(x); }
    // PRONOUN (bible 1.2) works on mentions: every person's first name, full name and surname (the words of full after
    // the first, capitalised and three letters or more, titles left out), and every pronoun token {x:k}, each with its
    // position. See pronounCheck below for the heuristic.
    const TITLES = new Set(['Captain', 'Capt', 'Miss', 'Mr', 'Mrs', 'Ms', 'Sgt', 'Sergeant', 'Deputy', 'Dr', 'Pak', 'Bu', 'Ompung', 'Uncle', 'Aunt', 'Don', 'Doña', 'Sister', 'Brother']);
    const nameIdx = {};
    for (const [id, x] of Object.entries(people)) {
      const ns = new Set([x.p.n, x.p.full].filter(s => typeof s === 'string' && s.trim()));
      for (const w of String(x.p.full || '').split(/\s+/).slice(1)) if (w.length >= 3 && /^[A-ZÀ-Ý]/.test(w) && !TITLES.has(w)) ns.add(w);
      for (const n of ns) (nameIdx[n] ||= new Set()).add(id);
    }
    const nameList = Object.keys(nameIdx).sort((a, b) => b.length - a.length);
    const nameRe = nameList.length ? new RegExp(`(?<![A-Za-zÀ-ɏ])(${nameList.map(esc).join('|')})(?![A-Za-zÀ-ɏ])`, 'g') : null;
    const genderOf = id => M.twoCast(id) ? 'two' : people[id]?.p.g === 'he' ? 'm' : people[id]?.p.g === 'she' ? 'f' : 'x';
    const genderRe = new RegExp(`(?<![A-Za-z])(${GENDERED.join('|')})(?![A-Za-z])`, 'gi');
    const NOUN_DET = new Set(['a', 'an', 'another', 'some', 'one', 'any', 'every', 'no', 'my', 'your', 'our', 'their', 'his', 'her', 'its', 'each', 'other']);
    const PRON = new Set(['he', 'she', 'him', 'her', 'his', 'hers', 'himself', 'herself']);
    // The heuristic. A raw gendered word (he, her, man, sister...) is checked against the people it can refer to:
    //  - mentions before it, in its own sentence and in the sentence before (for the first sentence of a spoken line, the
    //    panel's caption's last sentence), nearest first. The nearest mention whose gender fits decides: a one-casting
    //    person of that gender makes it fine, a two-casting person makes it an error. A one-casting person of the other
    //    gender is skipped ("Noa tells Omar she is leaving" is about Noa).
    //  - with no deciding mention before it, the panel's who (and speakers) and later mentions in the sentence: it is an
    //    error if a two-casting person is among them and no one-casting person of the word's gender is.
    // The speaker of a line is never the referent (people do not speak of themselves in the third person), so a spoken
    // line's own speaker, and a lines file's owner in greetings, reactions, chat lines and texts, are left out. Nouns after
    // an article, a possessive or a number ("a man", "her brother", "Noa's sister") name someone new and are skipped, and
    // so are plurals; a title (Mr, Ms) followed by a name refers to that name only.
    // Who speaks a string, who is in its panel, and who the caption before a spoken line names.
    function pronounCtx(file, path, x) {
      const lf = /^[a-z]{2,3}\/lines\/([a-z0-9_]+)\.json$/.exec(file);
      const owner = lf && people[lf[1]] ? lf[1] : null;
      const sm = /say\[(\d+)\]\[1\]$/.exec(path);
      let speaker = null;
      if (sm) { const k = x.sayList?.[+sm[1]]?.[0]; speaker = k && k !== 'you' ? k : null; }
      else if (owner && (/^(follow\.)?(greet|react|race)\b/.test(path) || /\.(line|text)$/.test(path))) speaker = owner;
      const speakers = arr(x.sayList).map(y => Array.isArray(y) ? y[0] : null).filter(k => k && k !== 'you');
      let prevNames = [];
      if (sm && typeof x.panelCap === 'string') {
        const sents = x.panelCap.split(/(?<=[.!?…])\s+/).filter(Boolean);
        const last = sents[sents.length - 1] || '';
        for (const m of last.matchAll(/\{[A-Za-z]+:([a-z0-9]+)\}/g)) prevNames.push(m[1]);
        if (nameRe) for (const m of last.replace(/\{[^}]*\}/g, ' ').matchAll(nameRe)) prevNames.push(...nameIdx[m[1]]);
      }
      // A seam caption (grid, scrum) is about the race over its owner's own seam: the owner is in frame.
      return {speaker, speakers, who: x.who || (owner && /^seam\./.test(path) ? [owner] : undefined), prevNames};
    }
    function pronounCheck(file, path, s, x) {
      const mentions = [];
      const plain = s.replace(/\{([A-Za-z]+):([a-z0-9]+)\}/g, (m, t, k, off) => { mentions.push({pos: off, ids: [k]}); return ' '.repeat(m.length); }).replace(/\{[^}]*\}/g, m => ' '.repeat(m.length));
      if (nameRe) for (const m of plain.matchAll(nameRe)) mentions.push({pos: m.index, ids: [...nameIdx[m[1]]], end: m.index + m[1].length});
      mentions.sort((a, b) => a.pos - b.pos);
      const sentStart = [0];
      for (const m of plain.matchAll(/[.!?…]+["'”’)]*\s+/g)) sentStart.push(m.index + m[0].length);
      const sentOf = p => { let i = 0; while (i + 1 < sentStart.length && sentStart[i + 1] <= p) i++; return i; };
      const speaker = x.speaker || null;
      const notSpeaker = id => id !== speaker;
      const prevCtx = (x.prevNames || []).filter(notSpeaker);
      for (const m of plain.matchAll(genderRe)) {
        const word = m[1], lw = word.toLowerCase();
        const want = MASC.has(lw) ? 'm' : FEM.has(lw) ? 'f' : null;
        if (!want) continue;
        const before = plain.slice(0, m.index);
        const after = plain.slice(m.index + word.length);
        const prevWord = (/([A-Za-z']+)\s*$/.exec(before) || [])[1]?.toLowerCase() || '';
        if (!PRON.has(lw) && (NOUN_DET.has(prevWord) || /'s$|s'$/.test(prevWord) || /\d\s*$/.test(before))) continue;
        if (TITLE_WORDS.includes(lw)) {
          const nm = /^\.?\s+([A-ZÀ-Ý][A-Za-zÀ-ɏ]+)/.exec(after);
          if (nm && (lw !== 'miss' || word === 'Miss')) {
            const ids = [...(nameIdx[nm[1]] || [])];
            if (ids.some(id => genderOf(id) === 'two')) say('PRONOUN', file, path, `"${word}" near ${people[ids.find(id => genderOf(id) === 'two')].p.n}: use pronoun tokens for a two-casting person`);
            continue;
          }
        }
        // "miss" is mostly the verb: it counts only as a title (above) or as a form of address ("Thank you, miss.").
        if (lw === 'miss' && !(/,\s*$/.test(before) && /^\s*([.!?,]|$)/.test(after))) continue;
        const si = sentOf(m.index), from = sentStart[Math.max(0, si - 1)];
        const prior = mentions.filter(t => t.pos < m.index && t.pos >= from).reverse().map(t => t.ids.filter(notSpeaker)).filter(ids => ids.length);
        if (si === 0) prior.push(...(prevCtx.length ? [prevCtx] : []));
        let verdict = null;
        for (const ids of prior) {
          if (ids.some(id => genderOf(id) === want)) { verdict = 'ok'; break; }
          const two = ids.find(id => genderOf(id) === 'two');
          if (two) { verdict = two; break; }
        }
        if (!verdict) {
          const end = si + 1 < sentStart.length ? sentStart[si + 1] : plain.length;
          const pool = [...arr(x.who), ...arr(x.speakers), ...mentions.filter(t => t.pos > m.index && t.pos < end).flatMap(t => t.ids)].filter(id => id && notSpeaker(id) && people[id]);
          const two = pool.find(id => genderOf(id) === 'two');
          if (two && !pool.some(id => genderOf(id) === want)) verdict = two;
        }
        if (verdict && verdict !== 'ok') say('PRONOUN', file, path, `"${word}" near ${people[verdict].p.n}: use pronoun tokens for a two-casting person`);
      }
    }
    const allowMe = (file, path) => file === 'tr/press.json' || file === 'mia/radio.json' || (/\/city\.json$/.test(file) && path.startsWith('press'));

    const textOf = (s, c) => s.replace(/\{([A-Za-z]+)(?::([a-z0-9]+))?\}/g, (m, t, k) => {
      if (k) return t.length > 3 ? 'himself' : 'his';
      if (t === 'town') return P[c]?.city?.n || 'the town';
      if (t === 'trophy') return P[c]?.city?.trophy || 'the trophy';
      return 'x'.repeat(TOKEN_LEN[t] || 6);
    });
    const visit = (file, c, v, path, cls, extraCtx = {}) => {
      if (typeof v === 'string') return str(file, c, v, path, cls, extraCtx);
      if (Array.isArray(v)) return v.forEach((x, i) => visit(file, c, x, `${path}[${i}]`, cls, extraCtx));
      if (isObj(v)) {
        // A panel (or a panel's text variant) gives its strings the people in frame, the speakers and the caption.
        if (Array.isArray(v.who) || Array.isArray(v.say) || typeof v.cap === 'string') {
          extraCtx = {...extraCtx};
          if (Array.isArray(v.who)) extraCtx.who = v.who.map(w => Array.isArray(w) ? w[0] : null).filter(x => typeof x === 'string');
          if (Array.isArray(v.say)) extraCtx.sayList = v.say;
          extraCtx.panelCap = typeof v.cap === 'string' ? v.cap : Array.isArray(v.who) ? null : extraCtx.panelCap;
        }
      }
      // A choice (its label, its log line, the panels it leads to) has the scene's people in frame: everyone in the scene's
      // who and say, the item's k and the lines file's owner (bible 1.2: "Ask her to stay" about a two-casting person).
      let choiceWho = null;
      if (isObj(v) && (Array.isArray(v.ch) || Array.isArray(v.opts))) {
        const ids = new Set();
        if (typeof v.k === 'string') ids.add(v.k);
        const lf = /^[a-z]{2,3}\/lines\/([a-z0-9_]+)\.json$/.exec(file);
        if (lf && people[lf[1]]) ids.add(lf[1]);
        for (const p of [...arr(v.scene), ...arr(v.panels)]) if (isObj(p)) {
          for (const w of arr(p.who)) if (Array.isArray(w) && typeof w[0] === 'string') ids.add(w[0]);
          for (const y of arr(p.say)) if (Array.isArray(y) && typeof y[0] === 'string' && y[0] !== 'you') ids.add(y[0]);
        }
        choiceWho = [...ids];
      }
      if (isObj(v)) for (const [k, x] of Object.entries(v)) {
        const p = path ? `${path}.${k}` : k;
        const kc = classify(file, k, cls, path);
        if (kc === 'skip') continue;
        const ctx2 = k === 'tag' || k === 'when' ? extraCtx : {...extraCtx, tags: [...arr(extraCtx.tags), ...arr(v.tag)], whenHeat: extraCtx.whenHeat || (isObj(v.when) && ['heat', 'heatx', 'desc', 'bars', 'barsx', 'case'].some(q => q in v.when))};
        if (choiceWho && (k === 'ch' || k === 'opts')) Object.assign(ctx2, {who: choiceWho, sayList: undefined, panelCap: null});
        visit(file, c, x, p, kc, ctx2);
      }
    };
    // Which kind of string a key holds: text (player-facing words), len (text held to the caption length), prompt
    // (sent to the image model), info (live-line and prompt notes), or skip.
    function classify(file, k, parent, path) {
      if (parent === 'walk') parent = null;
      // A show's label is held to the caption length; its grades are fx.
      if (/(^|\.)shows\.[a-z0-9_]+$/.test(path || '') && (/city\.json$/.test(file) || file === 'tour.json')) {
        if (k === 'label') return 'len';
        if (['great', 'ok', 'miss'].includes(k)) return 'fx';
      }
      // Phase B: districts (name, crowd lines m/a/e/n, door why* lines, enc scenes).
      if (/city\.json$/.test(file) && /^districts\.[a-z0-9]+$/.test(path || '')) {
        if (k === 'n') return 'name';
        if (k === 'crowd') return 'len';
        if (k === 'gate' || k === 'enc') return 'walk';
        if (k === 'risk') return 'skip';
      }
      if (/city\.json$/.test(file) && /^districts\.[a-z0-9]+\.crowd$/.test(path || '')) return 'len';
      if (/city\.json$/.test(file) && /^districts\.[a-z0-9]+\.gate$/.test(path || '')) {
        return (k === 'why' || k === 'whyNight' || k === 'whyShut') ? 'len' : 'skip';
      }
      // Phase B: tr/endings.json ends (family name, sub title, panels).
      if (file === 'tr/endings.json' && /^ends\.[a-z]+$/.test(path || '')) return k === 'n' ? 'name' : 'walk';
      if (file === 'tr/endings.json' && /^ends\.[a-z]+\.[a-z]+$/.test(path || '')) return k === 't' ? 'text' : k === 'panels' ? 'walk' : 'skip';
      // Phase B: choice disabled reason why (held to caption length) and enc metadata keys.
      if (k === 'why' && /\.(ch|opts)\[\d+\]$/.test(path || '')) return 'len';
      if (/(^|\.)enc\[\d+\]$/.test(path || '') && ['on', 'gate', 'after', 'dow', 'pri', 'cd', 'once', 'meet', 'district'].includes(k)) return 'skip';
      if (['when', 'need', 'lock', 'sched', 'ties', 'refs', 'start', 'cast', 'guest', 'map', 'o', 'acts', 'ride', 'odds', 'remember', 'id', 'k', 'leg',
        'slot', 'wd', 'at', 'bg', 'light', 'kind', 'insert', 'var', 'in', 'hub', 'plan', 'photo', 'tag', 'ev', 'allow', 'deny', 'lang', 'drink', 'roles',
        'lodge', 'accent', 'c', 'country', 'tones', 'style', 'dz', 'moods', 'shield', 'xp', 'who', 'pic', 'limit', 'arc', 'tone',
        // the consequence spine's enum and reference fields
        'turnOn', 'dealbreaker', 'rivalOf', 'allyOf', 'venue', 'district', 'stat'].includes(k) && !(k === 'ev' && /city\.json$/.test(file) && !path)) return 'skip';
      // A gate's refusal is said to the player: it is held to the caption length like any line.
      if (k === 'refusal' && /people\.json$/.test(file)) return 'len';
      if (k === 'site' && /runs\.json$/.test(file)) return 'skip';
      // Inside an fx only a few values are words: a log or news line, a clip's caption, and (in a rumor or a demand) the
      // line people say (x) and the demand's label, both held to the caption length.
      if (parent === 'fx') return ['log', 'news', 'keep'].includes(k) ? 'text' : k === 'clip' ? 'clip' : k === 'rumor' || k === 'ult' ? 'fxo' : 'skip';
      if (parent === 'fxo') return k === 'x' || k === 'label' ? 'len' : 'skip';
      if (k === 'fx') return 'fx';
      if (['shot', 'p', 'pn', 'look', 'wear', 'doing', 'world', 'gear', 'ski'].includes(k)) return 'prompt';
      if (/city\.json$/.test(file) && k === 'ev') return 'prompt';
      if (/sets\.json$/.test(file) && k === 'v') return 'prompt';
      if (parent === 'prompt') return 'prompt';
      if (/people\.json$/.test(file)) return ['n', 'full'].includes(k) ? 'name' : 'info';
      if (['cap', 'line', 'x', 'text'].includes(k)) return 'len';
      if (k === 'say') return 'say';
      if (['greet', 'react', 'race', 'lines'].includes(k) || parent === 'pool') return 'pool';
      if (['t', 'ask', 'r', 'title', 'label', 'demand', 'what', 'cargo'].includes(k)) return 'text';
      if (k === 'n' || k === 'trophy') return 'name';
      if (/press\.json$|radio\.json$/.test(file) || (k === 'press' && /city\.json$/.test(file)) || parent === 'press') return 'press';
      if (parent === 'len' || parent === 'text' || parent === 'name') return parent;
      return parent === 'say' ? 'say' : parent === 'clip' ? 'clip' : parent || 'walk';
    }
    function str(file, c, s, path, cls, x) {
      if (cls === 'skip' || cls === 'fx' || cls === 'fxo' || cls === 'walk' || cls == null) return;
      if (cls === 'say' && !/\]\[1\]$|\[\d+\]\[1\]$/.test(path)) return;
      if (cls === 'clip' && !/\[1\]$/.test(path)) return;
      const g = gtaRe(s); if (g) say('GTANAME', file, path, `"${g}" is fenced`);
      const j = jetRe(s); if (j) say('JETSKI', file, path, `say "ski" or "PWC" and "top qualifier", never "${j}"`);
      const a = agRe(s); if (a) say('REALAGENCY', file, path, `"${a}" is a real agency`);
      const d = denyAll(s) || denyOf[c]?.(s); if (d) say('DENY', file, path, `"${d}" is on the deny list`);
      if (rosterRe && cls !== 'skip') { const m = rosterRe.exec(s); if (m) say('REALPEOPLE', file, path, `"${m[1]}" is a real rider: real riders appear only in data-built lines`); }
      {
        const inPack = P[c]?.city?.crime === false;
        const hit = !inPack && (cfText[file] || []).find(e => path === e.path || path.startsWith(e.path + '.') || path.startsWith(e.path + '['));
        if (inPack || hit) { const cw = crimeRe(s); if (cw) say('CRIMEFREE', file, path, `"${cw}" is refused ${inPack ? 'in a crime:false pack' : hit.where}`); }
      }
      if (cls === 'prompt') {
        const pb = promptRe(s); if (pb) say('PROMPTBAN', file, path, `"${pb}" is never in a prompt`);
        if (/[{}]/.test(s)) say('TOKEN', file, path, 'tokens are never in a prompt');
        if (/\.shot$/.test(path) || /^shot$/.test(path)) { const n = s.trim().split(/\s+/).length; if (n > 30) say('SHOTLEN', file, path, `shot is ${n} words: about 25 at most`); }
        return;
      }
      if (cls === 'info' || cls === 'name') return;
      // Tokens.
      for (const m of s.matchAll(/\{([^{}]*)\}/g)) {
        const t = m[1], pm = /^([A-Za-z]+):([a-z0-9]+)$/.exec(t);
        if (pm) {
          if (!PRONOUN_TOKENS.includes(pm[1].toLowerCase())) say('TOKEN', file, path, `{${t}} is not a pronoun token`);
          // A person whose pack's people.json is still pending is tallied under PENDING, like LANG and FLAGREAD.
          else if (!people[pm[2]]) pendOr(pendPerson(pm[2]), 'TOKEN', file, path, `{${t}} names nobody`, pm[2]);
          else if (!M.twoCast(pm[2])) say('TOKEN', file, path, `{${t}}: pronoun tokens are for two-casting people; ${pm[2]} has one casting`);
        } else if (!PLAIN_TOKENS.includes(t)) say('TOKEN', file, path, `{${t}} is not a token`);
      }
      if (/\{[^}]*$|^[^{]*\}/.test(s)) say('TOKEN', file, path, 'unbalanced braces');
      const me = /\{(me|mylast)\}/.exec(s);
      if (me) {
        if (!allowMe(file, path)) say('CRIMEME', file, path, `{${me[1]}} only in press, results, announcer and radio lines`);
        else if (arr(x.tags).some(t => crimeTags.has(t)) || path.split('.').some(seg => crimeTags.has(seg.replace(/\[\d+\]$/, ''))) || (file === 'mia/radio.json' && x.whenHeat))
          say('CRIMEME', file, path, `{${me[1]}} is never in a line about crime: use {mynum} or {desc}`);
      }
      // Length.
      if (cls === 'len' || cls === 'say' || cls === 'pool' || cls === 'press') {
        const n = textOf(s, c).length;
        if (n > 90) say('LEN', file, path, `${n} characters: at most 90`);
        else if (n > 80) warn('LENWARN', file, path, `${n} characters: keep it under 80`);
      }
      const en = endRe(s); if (en) say('ENDEAR', file, path, `"${en}" genders the player`);
      // Pronouns about two-casting people.
      pronounCheck(file, path, s, pronounCtx(file, path, x));
      // Language.
      const bad = [];
      for (let w of s.replace(/\{[^}]*\}/g, ' ').replace(/[’‘]/g, "'").split(/[^A-Za-zÀ-ɏ']+/)) {
        w = w.replace(/^'+|'+$/g, '');
        if (!w || /\d/.test(w)) continue;
        const lw = w.toLowerCase();
        const cand = [lw, lw.replace(/'s$/, ''), lw.replace(/n't$/, ''), lw.replace(/'(re|ve|ll|d|m)$/, ''), lw.replace(/'/g, '')];
        if (lw === "won't" || lw === "can't" || lw === "shan't" || lw === "ain't") continue;
        const vouched = cand.some(x => extra.has(x) || nameWords.has(x) || safeOf[c]?.has(x));
        if (!vouched && cand.some(x => LANG_DENY.has(x))) { bad.push(w); continue; }
        if (vouched || cand.some(x => x.length <= 1 || W.has(x))) continue;
        bad.push(w);
      }
      // While a roster or a city is pending, a capitalised word may be a name its files will vouch for.
      const names = bad.length && pendingPacks.size && bad.every(w => /^[A-ZÀ-Ý]/.test(w));
      if (bad.length) pendOr(names ? 'names' : null, 'LANG', file, path, `not English or not on ${c}'s checked list: ${[...new Set(bad)].join(', ')}`);
    }
    for (const [rel, v] of Object.entries(L.files)) {
      if (rel === 'tour.json') { visit(rel, null, v.look, 'look', 'prompt'); if (v.rules?.music?.shows) visit(rel, 'tr', v.rules.music.shows, 'rules.music.shows', null); continue; }
      const c = rel.split('/')[0];
      const top = /people\.json$/.test(rel) ? 'info' : /(press|radio)\.json$/.test(rel) ? 'press' : /(sets|inserts)\.json$/.test(rel) ? null : null;
      visit(rel, c, v, '', top);
    }
    // The people.json fields that go to the live-lines model through talkcast.json (role, v, each mood, each know, cold,
    // ambition) are read for pronouns too. In a person's own entry the person is the one in frame: a bare "his" with no
    // nearer one-casting antecedent is about them, so it is an error for a two-casting person.
    for (const [rel, v] of Object.entries(L.files)) {
      if (!/^[a-z]{2,3}\/people\.json$/.test(rel) || !isObj(v)) continue;
      for (const [id, p] of Object.entries(v)) {
        if (!isObj(p)) continue;
        const ctx = {speaker: null, speakers: [], who: [id], prevNames: []};
        const one = (s, path) => { if (typeof s === 'string') pronounCheck(rel, `${id}.${path}`, s, ctx); };
        for (const k of ['role', 'v', 'cold', 'ambition', 'agenda']) one(p[k], k);
        if (isObj(p.gate)) one(p.gate.refusal, 'gate.refusal');
        if (isObj(p.mood)) for (const [m, s] of Object.entries(p.mood)) one(s, `mood.${m}`);
        arr(p.know).forEach((s, i) => one(s, `know[${i}]`));
      }
    }
  }

  // ---------- minimums (bible 0.2) ----------
  // A bible id is met only by a real scene: a beat (a part or a hub conversation included), a date, a call, a text, a
  // street encounter, an ultimatum or a home or morning beat with that id, or a var group of that name (doh_res). Ids
  // the bible names that are not scenes (flags, cards, plans) are left out of its tables by bibleBeats.
  const sceneIds = new Set();
  for (const it of list) if (!['act', 'run'].includes(it.type) && typeof it.o?.id === 'string') sceneIds.add(it.o.id);
  for (const it of list) if (it.type === 'beat' && typeof it.o?.var === 'string') sceneIds.add(it.o.var);
  const anyBeat = id => sceneIds.has(id);
  // A dock block has no id: a person's dock block is the bible's <id>_dock.
  // Bible ids written under another id (C5 wrote nico_dawn and rory_sheet in mia/lines/open.json as open_dawn, k "nico",
  // and open_bay7, k "rory"): either id meets the bible's beat.
  const RENAMED_P = {nico_dawn: 'open_dawn', rory_sheet: 'open_bay7'};
  const anyBeatOf = (pid, Ls, b) => anyBeat(b) || (RENAMED_P[b] && anyBeat(RENAMED_P[b])) || (b === `${pid}_dock` && arr(Ls?.dock).length > 0);
  // People excused from the morning-panels minimum (head writer's calls): Quinn has no overnight in the season.
  const NOMORNING = new Set(['quinn']);
  for (const [id, {c, p}] of Object.entries(people)) {
    const lf = `${c}/lines/${id}.json`;
    const Ls = P[c].lines?.[id];
    if (p.town === 'cameo' || bib.cameo?.has(id)) continue;
    if (!Ls) { say('MIN', `${c}/people.json`, id, `${id} has no lines file`); continue; }
    for (const st of ['-1', '0', '1', '2', '3']) for (const m of MOODS) {
      const pool = arr(Ls.greet?.[st]?.[m]);
      const need = st === '3' && (m === 'up' || m === 'flat') ? 5 : 3;
      if (pool.length < need) say('MIN', lf, `greet.${st}.${m}`, `${pool.length} greetings: at least ${need}`);
      else if (!pool.some(x => typeof x === 'string' || (isObj(x) && !x.at && !x.when))) say('MIN', lf, `greet.${st}.${m}`, 'every pool keeps one plain line');
    }
    const chats = arr(Ls.chats);
    if (chats.length < 4) say('MIN', lf, 'chats', `${chats.length} chats: at least 4`);
    if (!chats.some(x => x?.st === -1)) say('MIN', lf, 'chats', 'one chat has st:-1');
    for (const r of ['listen', 'joke', ...(p.rom === 1 ? ['flirt'] : [])]) for (const m of ['up', 'flat', 'down']) if (!arr(Ls.react?.[r]?.[m]).length) say('MIN', lf, `react.${r}.${m}`, 'react pool missing');
    for (const b of ['win', 'pod', 'pts', 'back', 'dnf', 'crash']) if (!arr(Ls.race?.[b]).length) say('MIN', lf, `race.${b}`, 'race reaction missing');
    if (!arr(Ls.epi).length) say('MIN', lf, 'epi', 'an epi card is required');
    const beats = arr(Ls.beats);
    const leakOK = () => Ls.leak && arr(Ls.leak.confront).length && arr(Ls.leak.confess).length && arr(Ls.leak.lie?.ok).length && arr(Ls.leak.lie?.fail).length && arr(Ls.leak.blame).length && arr(Ls.leak.walk).length;
    const arcs = new Set(beats.map(b => b?.arc).filter(Boolean));
    const scenesWith = kind => list.some(it => it.owner === id && seqsOf(it).seqs.some(s => s.panels.some(x => x?.kind === kind)));
    if (c === 'mia' && p.rom === 1) {
      // Bible 0.2's "10 beats" are the numbered rows of the lead's beat table, which mix story beats, dates and texts
      // (Ari's rows 1-10 hold ari_scar, a photo text, and three dates; Reese's hold the dark moment and two texts). So the
      // count is every scene the lead owns, and each id in the bible's table must exist (below).
      const n10 = beats.length + arr(Ls.dates).length + arr(Ls.texts).length;
      if (n10 < 10) say('MIN', lf, 'beats', `${n10} beats, dates and texts: a Miami ♥ lead has at least 10`);
      for (const a of ['dark', 'gesture']) if (!arcs.has(a)) say('MIN', lf, 'beats', `no beat marked arc:"${a}"`);
      const plans = new Set(arr(Ls.dates).map(d => d?.plan));
      if (arr(Ls.dates).length < 3 || plans.size < 3) say('MIN', lf, 'dates', 'three dates on three plans');
      // A call is a remote call, or a beat that comes as a call (ev:"call" or remote), var groups included.
      const callsOf = [...arr(Ls.calls).filter(x => x?.remote === true), ...beats.filter(x => x?.remote === true || x?.ev === 'call')];
      for (const g of M.legs.filter(g => g.kind === 'race' && g.c !== 'mia')) if (!callsOf.some(x => M.legsOf(x.leg).legs.includes(g))) say('MIN', lf, 'calls', `no remote call on ${g.id}`);
      for (const h of ['ideal', 'strangers', 'suspicious']) if (!arr(Ls.home?.[h]).length) say('MIN', lf, `home.${h}`, 'homecoming missing');
      if (!arr(Ls.morning).length) say('MIN', lf, 'morning', 'a morning set is required');
      if (!leakOK()) say('MIN', lf, 'leak', 'the leak set needs confront, confess, lie ok and fail, blame, walk');
    }
    if (c === 'tr' && p.rom === 1) {
      for (const a of ['dark', 'gesture']) if (!arcs.has(a)) say('MIN', lf, 'beats', `no beat marked arc:"${a}"`);
      if (!scenesWith('kiss')) say('MIN', lf, 'beats', 'kiss panels are required');
      if (!scenesWith('morning') && !NOMORNING.has(id)) say('MIN', lf, 'beats', 'morning panels are required');
      if (!leakOK()) say('MIN', lf, 'leak', 'the leak set needs confront, confess, lie ok and fail, blame, walk');
      if (!arr(Ls.dock).length) say('MIN', lf, 'dock', 'an End of the Dock variant is required');
    }
    if ((c === 'tr' && p.rom === 1) || (c === 'mia' && p.rom === 1) || (p.town && c !== 'tr' && c !== 'mia')) for (const b of bib[id] || []) if (!anyBeatOf(id, Ls, b)) say('MIN', lf, 'beats', `the bible's beat ${b} is missing`);
    if (p.town === 'heart') {
      if (arr(Ls.epi).length < 5) say('MIN', lf, 'epi', 'a town heart has all five endings');
      const fo = Ls.follow;
      if (!fo || !fo.greet || arr(fo.chats).length < 2 || !fo.race || !arr(fo.sched).length) say('MIN', lf, 'follow', 'a follow block has greetings, two chats, race reactions and a schedule');
      if (!arr(Ls.dock).length) say('MIN', lf, 'dock', 'a dock panel is required');
      if (!arr(Ls.dates).length) say('MIN', lf, 'dates', 'the heart owns the date');
    }
  }
  for (const c of packCodes) {
    if (c === 'tr' || c === 'mia' || !M.legs.some(g => g.c === c && g.kind === 'race')) continue;
    const cf = `${c}/city.json`;
    const locals = Object.values(people).filter(x => x.c === c).map(x => x.p.town);
    // The finale town (the leg with !enddock: Havasu) has no heart and gives no card (bible 0.4 #6 and 5.8: "The card at
    // Havasu: none"; tech.md 8: no fling at Havasu). Every other race town has both.
    const finale = M.raceLegsOf(c).some(g => M.seams(g).some(s => s.v === '!enddock'));
    // Every beat in the town's story table exists somewhere. Some were renamed by the owner-id rule since the bible was
    // written: Boyd's houseboat (bible 5.8 Story 3, hav_houseboat) is boyd_houseboat in mia/lines/boyd.json.
    const RENAMED = {hav_houseboat: 'boyd_houseboat'};
    for (const b of bib.town?.[c] || []) if (!anyBeat(RENAMED[b] || b)) say('MIN', cf, '', `the bible's story beat ${RENAMED[b] || b} is missing`);
    for (const r of ['hero', 'keeper', ...(finale ? [] : ['heart']), 'wire', 'helper']) if (!locals.includes(r)) say('MIN', `${c}/people.json`, '', `a town has a ${r}`);
    const packItems = list.filter(it => it.c === c && it.type === 'beat');
    for (const g of M.raceLegsOf(c)) {
      const s = M.seams(g);
      if (!s.some(x => x.v === '!arrive') && !packItems.some(it => it.o.ev === 'arrive')) say('MIN', cf, '', `no arrival on ${g.id}`);
      const seamKeys = new Set(s.filter(x => x.story).map(x => `${x.wd}|${x.slot}`));
      const story = packItems.filter(it => !it.o.var && !it.o.in && !(it.o.fixed && seamKeys.has(`${it.o.wd}|${it.o.slot}`)) && !it.o.hub);
      if (story.length < 3) say('MIN', cf, '', `${story.length} story beats besides the seams: a town has at least 3`);
    }
    if (!finale && !list.some(it => it.c === c && fxOf(it).some(x => x.fx.card))) say('MIN', cf, '', 'a town gives a card for Havasu');
    const st = arr(P[c].street);
    if (st.length < 3) say('MIN', `${c}/street.json`, '', `${st.length} street encounters: at least 3`);
    st.forEach((e, i) => { const n = arr(e?.scene).length; if (n < 1 || n > 3 || !arr(e?.ch).length) say('MIN', `${c}/street.json`, `[${i}]`, 'a street encounter is 1 to 3 panels with a choice'); });
  }

  // ---------- pictures ----------
  if (!errors.some(e => ['SHAPE', 'REF'].includes(e.code) && /JSON/.test(e.msg))) {
    let pl;
    try { pl = plan(L, M); } catch (e) { say('SHAPE', '', '', 'the compiler could not plan the pictures: ' + e.message); }
    if (pl) {
      for (const e of pl.errors) say(e.code, e.file, e.path, e.msg);
      const counts = countPlan(pl.cat, pl.home);
      for (const [c, e] of Object.entries(counts.perPack)) {
        const b = budgetOf(T, c);
        if (b != null && e.pictures > b) say('BUDGET', c === 'tr' ? 'tr/sets.json' : `${c}/city.json`, '', `${e.pictures} pictures, over the budget of ${b}`);
      }
      check.lastCounts = counts;
    }
  }
  // One WARN [PENDING] per pending pack, plus people and names not yet vouched for.
  if (!opts.complete) for (const c of [...pendingPacks].sort()) warn('PENDING', c === 'tr' ? 'tr/' : `${c}/`, '', `pack ${c} is not written yet (${pendWhy[c]}): ${pendTally[c]?.n || 0} reference(s) and seam(s) waived until it is; --complete makes them errors`);
  if (pendTally.people && !opts.complete) for (const [file, t] of Object.entries(pendTally.people.files).sort((a, b) => a[0] < b[0] ? -1 : 1))
    warn('PENDING', file, '', `${t.n} reference(s) to people and their flags not written yet${t.who.size ? ' (' + [...t.who].sort().join(', ') + ')' : ''}: waived until their packs exist; --complete makes them errors`);
  if (pendTally.names && !opts.complete) warn('PENDING', 'tour.json', '', `${pendTally.names.n} line(s) with capitalised words that pending packs' names may vouch for: waived until they exist; --complete makes them LANG errors`);
  return {errors, warnings, counts: check.lastCounts, branch: branchStats};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const dir = resolve(a.find(x => !x.startsWith('--')) || DEFAULT_DIR);
  const res = check(dir, {skeleton: a.includes('--skeleton'), complete: a.includes('--complete')});
  if (a.includes('--json')) console.log(JSON.stringify({errors: res.errors, warnings: res.warnings, counts: res.counts, branch: res.branch}, null, 1));
  else {
    for (const e of res.errors) console.log(fmt('ERROR')(e));
    for (const w of res.warnings) console.log(fmt('WARN')(w));
    if (a.includes('--stats') && res.counts) {
      console.log(statsTable(res.counts, loadPacks(dir).tour));
      if (res.branch) {
        const b = res.branch;
        const dp = Object.entries(b.districts).sort().map(([c, n]) => `${c} ${n}`).join(', ') || 'none';
        console.log(`branch: districts (${dp}), gates ${b.gates}, routes set ${b.routesSet}/read ${b.routesRead}, enc ${b.encs}, ends ${b.ends}, pictures from branch ${b.encPics}`);
      }
    }
    console.log(`pack-check: ${res.errors.length} error(s), ${res.warnings.length} warning(s)`);
  }
  process.exit(res.errors.length ? 1 : 0);
}
