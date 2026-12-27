// The page: loads the bay, shows it, and keeps it moving sixty times a second.
import { TICK } from './core/sea.ts';
import * as craft from './core/craft.ts';
import { MPH, type Boat } from './core/types.ts';
import { App, type Make } from './game/app.ts';
import { COURSES, type Course } from './game/courses.ts';
import { Crew, type Cue } from './game/crew.ts';
import { Feats } from './game/feats.ts';
import { Input, type Scheme } from './game/input.ts';
import { clock, Lap } from './game/lap.ts';
import { Meter } from './game/meter.ts';
import { Shots } from './game/shots.ts';
import { GIVE, Patrol, type Word } from './game/patrol.ts';
import { FIRST, PLACES } from './game/places.ts';
import { Radio } from './audio/radio.ts';
import { Sound } from './audio/sound.ts';
import { HOURS } from './gfx/hours.ts';
import { makeSky } from './gfx/sky.ts';
import { makeWater } from './gfx/water.ts';
import { makeCity } from './gfx/city.ts';
import { makeShore } from './gfx/shore.ts';
import { makeGreen } from './gfx/green.ts';
import { type BoatsPart, makeBoats, makeBuoys } from './gfx/boats.ts';
import { LOOKS, makeSkis } from './gfx/skis.ts';
import { makeSpray } from './gfx/spray.ts';
import { UI, type Dial, type Pick } from './ui/ui.ts';
import { unpack } from './unpack.ts';

const PARTS: Make[] = [() => makeSky(), (s, w) => makeWater(s, w), (_, w) => makeCity(w), (_, w) => makeShore(w), (_, w) => makeGreen(w), () => makeBoats(), () => makeSkis(), (s, w) => makeSpray(s, w)];

// What was chosen last time. A page may be refused storage, so losing it must not matter.
const KEEP = 'miami.ride1';
interface Saved { feel: string; hour: string; scheme: Scheme; sound: boolean; laps: Record<string, number>; run: number; air: number; pace: number; wins: number; lost: number; dials: Record<string, Partial<craft.Feel>>; at?: [x: number, z: number, yaw: number] }
const saved: Saved = { feel: 'race', hour: 'gold', scheme: 'thumbs', sound: true, laps: {}, run: 0, air: 0, pace: .3, wins: 0, lost: 0, dials: {} };
// The real crew: they race, and nothing else is ever said about them.
const CREW = ['Vanjae', 'Vaylon', 'Garrett', 'JJ', 'Chris'];
try { Object.assign(saved, JSON.parse(localStorage.getItem(KEEP) ?? '{}')); } catch { /* start afresh */ }
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(saved)); } catch { /* not kept */ } };

const FEELS = (craft as unknown as { FEELS?: Record<string, craft.Feel> }).FEELS ?? { race: craft.FEEL };
const FEEL_PICKS: Pick[] = [
  { key: 'planted', name: 'Planted', about: 'Holds its line and forgives. Hard to throw off.' },
  { key: 'loose', name: 'Loose', about: 'The stern steps out and you steer it with the throttle.' },
  { key: 'race', name: 'Race', about: 'Sharp and light. Quick to turn, quick to punish.' },
].filter(p => p.key in FEELS);
const HOUR_PICKS: Pick[] = [{ key: 'noon', name: 'Midday' }, { key: 'gold', name: 'Sunset' }, { key: 'dusk', name: 'Dusk' }, { key: 'night', name: 'Night' }].filter(p => p.key in HOURS);
const SCHEME_PICKS: Pick[] = [
  { key: 'thumbs', name: 'Two thumbs', about: 'Left thumb: slide sideways to steer, down to lift the nose, up to push it in. Right thumb: hold for throttle, slide down to ease off, further down to brake.' },
  { key: 'easy', name: 'Easy', about: 'The throttle looks after itself. Hold a side to turn, both to brake.' },
];
// The dials worth having under a thumb. Those a feel does not have are left out.
const DIALS: Omit<Dial, 'value' | 'plain'>[] = [
  { key: 'bars', name: 'Bars', about: 'How quickly the ski answers your thumb', min: .5, max: 1.6, step: .05 },
  { key: 'hull', name: 'Turn', about: 'How tight it turns with the bars all the way over', min: .6, max: 1.5, step: .05 },
  { key: 'hold', name: 'Grip', about: 'How hard the stern holds on before it lets go', min: .7, max: 1.4, step: .05 },
  { key: 'drift', name: 'Slide', about: 'How far the stern may swing out', min: .5, max: 1.7, step: .05 },
  { key: 'bank', name: 'Lean', about: 'How far it rolls into a turn', min: .4, max: 1.8, step: .05 },
  { key: 'in', name: 'Chop', about: 'How hard the water hits back', min: .4, max: 1.8, step: .05 },
  { key: 'wtA', name: 'Nose in the air', about: 'How much your weight moves it', min: .3, max: 2, step: .05 },
];

const ui = new UI(document.body, {
  ride: () => ride(), pause: on => pause(on),
  feel: k => { saved.feel = k; feel(); keep(); ui.say(FEEL_PICKS.find(p => p.key === k)?.name ?? k, '', 1.6); },
  hour: k => { saved.hour = k; app.hour(k); keep(); dirty = true; },
  scheme: k => { saved.scheme = input.scheme = k as Scheme; input.used = { steer: false, throttle: false, weight: false }; keep(); },
  place: k => go(k), sound: on => { saved.sound = on; sound.mute(!on); keep(); },
  dial: (k, v) => { const f = (saved.dials[saved.feel] ??= {}) as Record<string, number>; f[k] = v; feel(false); keep(); },
  plain: () => { delete saved.dials[saved.feel]; feel(); keep(); },
  again: () => { if (crew.state !== 'practice') race(); else { lap.reset(); go('downtown'); } }, race: k => race(k), chase: () => chase(), report,
});
const input = new Input(ui.pad), sound = new Sound(), radio = new Radio(sound, './', (who, text) => ui.radio(who, text)), feats = new Feats(), meter = new Meter();
input.scheme = saved.scheme; sound.on = saved.sound; feats.run = saved.run; feats.air = saved.air;
let lead = -1;                               // how far the first ride of all has come; -1 when it is over or was never needed
let app: App, crew: Crew, shots: Shots, patrol: Patrol, held = 0, riding = false, paused = false, dirty = true, last = 0, owed = 0, hintAt = 0;

/** Puts the chosen feel, with the player's own changes to it, on the ski. */
function feel(sliders = true) {
  const plain = FEELS[saved.feel] ?? craft.FEEL, mine = saved.dials[saved.feel] ?? {};
  app.me.feel = { ...plain, ...mine };
  if (sliders) ui.tune(DIALS.filter(d => typeof (plain as unknown as Record<string, number>)[d.key] === 'number').map(d => { const v = (plain as unknown as Record<string, number>)[d.key]; return { ...d, min: d.min * v, max: d.max * v, step: d.step * v, plain: v, value: (mine as Record<string, number>)[d.key] ?? v }; }));
}

function go(k: string) {
  lead = -1; held = 0; radio.stop();
  const p = PLACES.find(q => q.key === k) ?? PLACES[0], [x, z, h] = p.at;
  app.me.place(x, z, h * Math.PI / 180); app.chase.snap(app.me); ui.shut(); patrol.end(); course(COURSES[0]); crew.practice(true); dirty = true;
  if (riding) ui.say(p.name, k === 'downtown' ? 'Go through the buoys to start a lap' : '', 3);
}

function ride() {
  sound.open(); sound.mute(!saved.sound); radio.load(); riding = true; shots.ride(); hintAt = app.t; awake();
  if (lead === 0) ui.say('Miami', 'Follow the marker to the crew', 3.6);
}
/** Keeps the screen from dimming while only the thumbs are busy. The phone forgets it whenever the page is put away. */
function awake() { void (navigator as unknown as { wakeLock?: { request(k: string): Promise<unknown> } }).wakeLock?.request('screen').catch(() => { /* not allowed here */ }); }
/** Remembers where the ski is, so that closing the page anywhere picks up on the water there. */
function here() {
  const { x, z, yaw } = app.me;
  if (!riding || crew.state !== 'practice' || patrol.on || !app.world.open(x, z)) return;
  saved.at = [Math.round(x), Math.round(z), Number(yaw.toFixed(2))]; keep();
}
/** Back to where the last ride ended, if that is still water. */
function resume() {
  const [x, z, yaw] = saved.at ?? [NaN, NaN, NaN];
  if (![x, z, yaw].every(Number.isFinite) || !app.world.open(x, z)) return;
  app.me.place(x, z, yaw); app.chase.snap(app.me);
}
let chosen = COURSES[0], lap = new Lap();
/** Lays a course: its buoys are in the water (a ski that hits one knocks it over, and it swings back), the crew rides it, and the clock knows it. */
function course(c: Course) {
  chosen = c; crew.course(c); lap = new Lap(c.line); lap.best = saved.laps[c.key] ?? 0;
  const buoys = makeBuoys(crew.buoys), drawn = app.stage.part<BoatsPart>('boats');
  app.floats = [...buoys, ...app.traffic.marks];
  if (drawn) { drawn.buoys = buoys; drawn.start = { ...crew.box }; }
}
/** Everybody to the start line of a course, or of the last one again. */
function race(k = chosen.key) {
  lead = -1; held = 0;
  course(COURSES.find(c => c.key === k) ?? COURSES[0]); patrol.end(); radio.stop(); ui.shut(); crew.pace = saved.pace; app.traffic.clear(crew.line, true); crew.grid(Date.now() % 1e9 | 0); app.chase.snap(app.me); shots.lineUp(); app.traffic.fill(); dirty = true;
}
/** The patrol comes for you without a reason, from the menu. */
function chase() { lead = -1; held = 0; ui.shut(); if (crew.state !== 'practice') crew.practice(); lap.reset(); patrol.start(); dirty = true; radio.say(['wait'], true); }
/** What the chase has to say. */
function heard(w: Word) {
  if (w.kind === 'on') { lap.reset(); ui.say('Patrol', 'Get out of their sight', 2.8); radio.say(['close', 'saw']); }
  if (w.kind === 'more') { ui.say('One more ahead', '', 1.6); radio.say(['two']); }
  if (w.kind === 'hit') radio.say(['county']);
  if (w.kind === 'lost') { saved.lost++; keep(); sound.note(784, .3); sound.note(988, .3, 1, .13); sound.note(1319, .5, 1, .26); ui.say('Lost them', `After ${clock(w.time).slice(0, -3)}`, 3.4); radio.say(['home', 'small'], true); }
  if (w.kind === 'caught') { held = 2.4; sound.note(196, .5, 1.2); ui.say('Caught', `You held out for ${clock(w.time).slice(0, -3)}`, 3.4); radio.say(['hard', 'breathe'], true); }
}
let blind = false, afar = false;
/** What he says while it goes on: that he cannot see you, that he can again, that you should take it easy. */
function chatter(near: number) {
  if (patrol.cool > 1.4 && !blind) blind = radio.say(['sight']);
  if (patrol.cool <= 0 && near < 110 && (blind || afar) && patrol.time > 4) { if (radio.say(['there'])) blind = afar = false; }
  if (near > 200) afar = true;
  if (patrol.grip > .55) radio.say(['easy']);
}
function pause(on: boolean) { paused = on; input.clear(); dirty = true; if (!on) sound.wake(); }

function report() {
  if (!app) return '';
  const m = meter.read(), c = app.stage.cost(), g = app.stage.running, name = (l: Pick[], k: string) => l.find(p => p.key === k)?.name ?? k, own = Object.keys(saved.dials[saved.feel] ?? {}).length;
  return [
    `Riding: ${name(FEEL_PICKS, saved.feel)}${own ? ' ' + JSON.stringify(saved.dials[saved.feel]) : ''}`, `Time of day: ${name(HOUR_PICKS, saved.hour)}`, `Controls: ${name(SCHEME_PICKS, saved.scheme)}`,
    ...(feats.run ? [`20 to 65: ${feats.run.toFixed(2)} s`] : []), ...(lap.best ? [`Best lap: ${clock(lap.best)}`] : []), ...(feats.air ? [`Longest air: ${feats.air.toFixed(1)} s`] : []),
    `${Math.round(m.rate)} frames a second, slow ones ${Math.round(m.slow)} ms, worst ${Math.round(m.worst)} ms, sharpness ${app.stage.density.toFixed(2)} (${g.state}, edges ${g.samples}x), ${c.calls} draws, ${(c.tris / 1e6).toFixed(2)} million triangles`,
  ].join('. ') + '.';
}

/** Keeps a lap if it is the best yet on that course. */
function best(t: number) { const k = chosen.key; if (!t || (saved.laps[k] && t >= saved.laps[k])) return; saved.laps[k] = lap.best = t; keep(); }
const nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 10 < 4 && (n % 100 < 11 || n % 100 > 13) ? n % 10 : 0]);
/** What the race has to say. */
function told(q: Cue) {
  switch (q.kind) {
    case 'ready': sound.note(440, .12); ui.say('Ready', `${chosen.laps > 1 ? chosen.laps + ' laps. ' : ''}${input.scheme === 'easy' ? 'It goes by itself on "Go".' : 'Throttle on "Go", not before.'}`, 2.4); break;
    case 'set': sound.note(440, .12); ui.say('Set', '', 4); break;
    case 'green': sound.note(880, .55, 1.5); ui.say('Go', '', .9); break;
    case 'early': sound.note(180, .4, 1.3); ui.say('Too early', 'Held at the line', 1.4); break;
    case 'away': ui.say(`${q.secs.toFixed(2)} s`, q.secs < .3 ? 'A sharp start' : 'Your reaction', 1.3); break;
    case 'holeshot': ui.say(q.me ? 'Holeshot' : `${q.name} has the holeshot`, q.me ? 'First to the first buoy' : '', 2); if (q.me) { sound.note(988, .2); sound.note(1319, .35, 1, .1); } break;
    case 'lap': sound.note(784, .2); ui.say(clock(q.time), q.left === 1 ? 'Last lap' : `${q.left} laps to go`, 2.6); best(q.time); break;
    case 'missed': sound.note(220, .3, 1.2); ui.say('Wrong side', '3 s added', 1.6); break;
    case 'place': ui.flash(q.up); if (q.up) sound.note(1047, .12, .7); break;
    case 'sprint': sound.note(660, .14); sound.note(880, .22, 1, .1); ui.say(q.name, `First to the ${q.buoy.turn < 0 ? 'red' : 'yellow'} buoy`, 2); break;
    case 'first': sound.note(q.me ? 1175 : 330, .3); if (q.me) sound.note(1568, .4, 1, .1); ui.say(q.me ? 'First' : `${q.name} was first`, '', 1.8); break;
    case 'left': ui.say('Out of the race', 'You left the course', 2.6); break;
    case 'finish': {
      const r = crew.results(), i = r.findIndex(a => a.me);
      patrol.end(); over = 3; saved.pace = crew.pace; if (!i) saved.wins++; best(r[i].best); keep();
      for (const [f, at] of i ? [[784, 0], [988, .14]] : [[784, 0], [988, .14], [1319, .28]]) sound.note(f, .35, 1.1, at);
      ui.say(i ? nth(i + 1) : 'You won', '', 1.6);
      setTimeout(() => { if (crew.state === 'practice') ui.results(nth(i + 1), i ? `${r[i].gap.toFixed(2)} s behind ${r[0].name}` : `Won by ${r[1].gap.toFixed(2)} s`, r.map(a => ({ place: nth(a.place), name: a.name, time: a.place === 1 ? clock(a.time) : `+${a.gap.toFixed(2)}`, me: a.me }))); }, 1500);
    }
  }
}

let stood = 0, asked = false, over = 0;
/** Riding into the start line and stopping there is how a race begins without the menu. */
function atLine() {
  const { x, z } = crew.box, d = Math.hypot(app.me.x - x, app.me.z - z);
  if (d > 70) asked = false; else if (d < 42 && !asked && !lap.on && app.me.speed < 24) { asked = true; ui.say('Start line', 'Stop here to race the crew', 2.6); }
  stood = d < 13 && app.me.speed < 4.5 ? stood + TICK : 0;
  if (stood < .9) return false;
  stood = 0; race();
  return true;
}
/** On to the next place of the first ride once this one is reached, or once the one after it is nearer. */
function follow() {
  const a = FIRST[lead], b = FIRST[lead + 1] ?? crew.box, d = Math.hypot(a.x - app.me.x, a.z - app.me.z);
  if (d > a.r && Math.hypot(b.x - app.me.x, b.z - app.me.z) > Math.hypot(b.x - a.x, b.z - a.z)) return;
  if (++lead === FIRST.length) lead = -1;
}
const STILL = { steer: 0, throttle: 0, brake: 0, weight: 0 }, STOP = { ...STILL, brake: 1 }, EASE = { ...STILL, brake: .6 };
function tick() {
  const c = input.update(TICK);
  held = Math.max(0, held - TICK);
  // Under the results table the ski slows down by itself. On the line with the Easy controls the throttle waits for "Go" like everybody's.
  const wait = input.scheme === 'easy' && crew.state === 'line' && crew.t < .25;
  app.controls = riding && ui.reading && app.me.speed > 2 ? EASE : !riding || ui.reading || wait ? STILL : held ? (app.me.speed > 2 ? STOP : STILL) : c;
  app.tick();
  const racing = crew.state !== 'practice';
  if (patrol.on) { crew.sprint = null; crew.pause = 3; }                                // nobody challenges him to a sprint in the middle of a chase
  for (const w of patrol.tick(TICK, racing || !riding || lead >= 0 || lap.on || ui.reading)) heard(w);
  over = ui.reading ? 1 : Math.max(0, over - TICK);
  app.traffic.clear(crew.state === 'practice' && !over ? null : crew.line);             // the marshals hold the boats back while a race is on, and until the table is shut
  for (const q of crew.tick(TICK, app.controls.throttle)) told(q);
  if (!riding || racing) return;
  if (lead >= 0) follow();
  if (!patrol.on && !held && atLine()) return;
  const f = feats.tick(app.me, TICK), n = patrol.on ? null : lap.tick(app.me.x, app.me.z, TICK);
  if (f?.kind === 'run') { ui.say(`20 to 65 in ${f.time.toFixed(2)} s`, f.best ? 'Your best' : `Best ${feats.run.toFixed(2)}`, 3.4); if (f.best) { saved.run = f.time; keep(); } }
  if (f?.kind === 'air') { ui.say(`${f.time.toFixed(1)} s of air`, f.best && f.time > .8 ? 'Your longest' : '', 2); if (f.best) { saved.air = f.time; keep(); } }
  if (!n) return;
  if (n.kind === 'go') { sound.note(660, .22); sound.note(990, .3, 1, .1); ui.say('Go', n.late ? 'Wrong side, 3 s added' : '', n.late ? 1.8 : 1.2); }
  if (n.kind === 'buoy') sound.note(880, .14, .8);
  if (n.kind === 'missed') { sound.note(220, .3, 1.2); ui.say('Wrong side', '3 s added', 1.8); }
  if (n.kind === 'lap') { sound.note(784, .2); sound.note(1175, .4, 1, .12); ui.say(clock(n.time), n.late ? 'Wrong side, 3 s added' : n.best ? 'Your best lap' : `Best ${clock(lap.best)}`, 4); best(n.time); }
}

/** For tests on a machine that draws slowly: while `on`, a picture is drawn only when one is asked for in `want`. */
const hold = { on: false, want: 0 };
let wide = innerWidth, high = innerHeight; // looked at every frame: a phone that is being turned gives its new size late
function frame(now: number) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (document.hidden) return;
  if (wide !== innerWidth || high !== innerHeight) { wide = innerWidth; high = innerHeight; app.stage.size(wide, high); dirty = true; }
  if (hold.on) { if (hold.want < 1) return; hold.want--; dt = TICK; }
  if (dt > .25) dt = TICK;
  meter.add(dt * 1000);
  // Screens that run at sixty get exactly one tick a picture: the small jitter of the clock must not turn into none, then two.
  if (Math.abs(dt - TICK) < .004) dt = TICK; else if (Math.abs(dt - TICK / 2) < .002) dt = TICK / 2; else if (Math.abs(dt - TICK * 2) < .004) dt = TICK * 2; // the last is Low Power Mode
  if (app.stage.lost) { sound.update(app, dt, 1); return; }
  if (paused) { if (dirty || app.stage.stale) { dirty = false; app.draw(TICK); } sound.update(app, dt, 1); return; } // the sky of another hour arrives a moment after it was picked
  owed += dt;
  let n = 0;
  while (owed > TICK * .999 && n < 3) { tick(); owed -= TICK; n++; }
  if (owed > TICK) owed = 0;                 // too slow to keep up: the ride slows down rather than jumping
  if (!n) return;
  sound.law = patrol.on ? patrol.hunters.map(q => q.b) : [];
  sound.update(app, n * TICK, riding ? 0 : .55);
  app.chase.lookBack = input.lookBack;
  app.draw(n * TICK);
  const racing = crew.state !== 'practice', me = crew.me, run = racing ? me.lap : lap, round = Math.min(crew.laps, Math.floor(Math.max(0, me.passed - 1) / crew.buoys.length) + 1);
  // What the marker points at: the buoy that comes next, the one a sprint is for, or, with nothing going on, the start line.
  const b = crew.sprint?.buoy ?? (run.on ? run.buoys[run.next] : null), way = lead >= 0 && !b ? FIRST[lead] : null, to = b ?? way ?? crew.box, far = Math.hypot(to.x - app.me.x, to.z - app.me.z), aim = !patrol.on && (!!b || !!way || far < 420);
  const law = patrol.on ? patrol.hunters : [], near = law.reduce((a, q) => Math.min(a, q.far), 1e9);
  ui.update(n * TICK, {
    mph: app.me.speed / MPH, x: app.me.x, z: app.me.z, yaw: app.me.yaw, input, cam: app.stage.cam, w: innerWidth, h: innerHeight,
    clock: racing ? nth(me.place) : patrol.on ? clock(patrol.time).slice(0, -3) : lap.on ? clock(lap.time) : '',
    law: law.map(q => q.b),
    under: patrol.on ? patrol.cool > .4 ? `Out of sight, ${Math.ceil(GIVE - patrol.cool)}` : patrol.grip > .3 ? 'They nearly have you' : `${law.length} ${law.length > 1 ? 'boats' : 'boat'} after you` : racing ? `${crew.laps > 1 ? `Lap ${round} of ${crew.laps}` : `Buoy ${Math.min(me.passed, crew.buoys.length)} of ${crew.buoys.length}`}, ${clock(Math.max(0, crew.t)).slice(0, -1)}` : lap.on ? (lap.best ? `Best ${clock(lap.best)}` : `Buoy ${lap.next || lap.buoys.length} of ${lap.buoys.length}`) : '',
    aim: riding && aim ? { x: to.x, z: to.z, far, colour: b ? (b.turn < 0 ? '#ff4b2b' : '#ffd21f') : '#fff8ee', word: b ? '' : way?.word ?? 'Race' } : null,
  });
  radio.update(n * TICK);
  if (patrol.on) chatter(near); else blind = afar = false;
  ui.law(patrol.on ? Math.max(.12, 1 - near / 130) : 0, patrol.grip);
  ui.names(riding ? crew.near(90).map(a => ({ name: a.name, x: a.ski.x, y: a.ski.y + 1.8, z: a.ski.z, far: a.far })) : [], app.stage.cam, innerWidth, innerHeight);
  if (riding && !racing && !patrol.on) hints(); else ui.hints('', '');
}

function hints() {
  const u = input.used, easy = input.scheme === 'easy', t = app.t - hintAt;
  if (easy) ui.hints(!u.steer && t < 12 ? 'Hold this side to turn left' : '', !u.steer && t < 12 ? 'Hold this side to turn right' : '');
  else ui.hints(!u.steer ? 'Slide your left thumb to steer' : u.throttle && !u.weight && t > 14 && t < 24 ? 'Pull down to lift the nose' : '', !u.throttle ? 'Hold your right thumb for throttle' : '');
}

unpack();
(async () => {
  app = await App.start(ui.canvas, innerWidth, innerHeight, PARTS, { dpr: devicePixelRatio, hour: saved.hour in HOURS ? saved.hour : 'gold', base: './', progress: k => ui.progress(k * .92) });
  ui.fill(app.world, { feels: FEEL_PICKS, hours: HOUR_PICKS, schemes: SCHEME_PICKS, places: PLACES, races: COURSES }, saved);
  if (!(saved.feel in FEELS)) saved.feel = Object.keys(FEELS)[0];
  crew = new Crew({ me: app.me, boats: app.traffic.boats, add: (i, hands) => app.rival(0, 0, 0, 0, Math.max(1, LOOKS.findIndex(l => l.name === CREW[i - 1])), hands), rest: (s, on) => app.rest(s, on) }, COURSES[0], CREW);
  // A patrol boat that takes up the chase leaves the ordinary traffic, if the traffic can spare it.
  patrol = new Patrol({ me: app.me, sea: app.sea, world: app.world, boats: app.traffic.boats, take: b => app.traffic.take(b) });
  crew.pace = saved.pace;
  feel(); go(saved.at ? 'downtown' : 'port'); if (!saved.at) lead = 0; resume(); app.traffic.fill(); sound.prepare();
  shots = new Shots(app.chase, crew);
  (window as unknown as Record<string, unknown>).ride = { app, crew, patrol, input, sound, feats, hold, get lap() { return lap; }, get lead() { return lead; }, way: () => FIRST[lead], step: () => { tick(); app.chase.update(null, app.me, TICK, app.sea); } }; // for tests, and for looking inside when something is wrong
  // The water needs a few seconds to settle, and the graphics card has to build its programs: both happen behind the cover.
  for (let i = 0; i < 90; i++) app.tick();
  await app.stage.r.compileAsync(app.stage.scene, app.stage.cam);
  app.draw(TICK); app.draw(TICK); ui.progress(1);                                      // twice: some programs are first needed in the second picture
  document.addEventListener('visibilitychange', () => { if (document.hidden) { sound.rest(); here(); if (riding && (crew.state !== 'practice' || patrol.on)) ui.open(true); } else { sound.wake(); last = performance.now(); if (riding) awake(); } });
  setInterval(here, 10e3);
  // A call or another app stops the sound, and the page may start it again only from a finger on the glass.
  addEventListener('pointerup', () => { if (riding && !document.hidden) sound.wake(); });
  // The phone may take the graphics back when it is short of memory, and usually gives them again a moment later. The ride waits meanwhile.
  app.stage.onlost = lost => {
    if (lost) { here(); ui.fault('The phone took back the memory the picture needs.', 'The picture was lost'); return; }
    ui.mended(); dirty = true; last = performance.now(); owed = 0;
  };
  last = performance.now(); requestAnimationFrame(frame); ui.ready();
})().catch(e => ui.fault(e));
