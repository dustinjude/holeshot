// The page: loads the bay, shows it, and keeps it moving sixty times a second. What happens on the water is in game/bay.ts.
import { TICK } from './core/sea.ts';
import { FEEL, FEELS as ALL_FEELS, type Feel } from './core/craft.ts';
import { MPH } from './core/types.ts';
import { App, type Make } from './game/app.ts';
import { Bay } from './game/bay.ts';
import { COURSES } from './game/courses.ts';
import { Input, type Scheme } from './game/input.ts';
import { clock } from './game/lap.ts';
import { Meter } from './game/meter.ts';
import { FIRST, PLACES } from './game/places.ts';
import { load } from './game/save.ts';
import { PARTS as PARTS_OF } from './story/people.ts';
import { Shots } from './game/shots.ts';
import { HOURS } from './gfx/hours.ts';
import { makeSky } from './gfx/sky.ts';
import { makeWater } from './gfx/water.ts';
import { makeCity } from './gfx/city.ts';
import { makeShore } from './gfx/shore.ts';
import { makeGreen } from './gfx/green.ts';
import { makeBoats } from './gfx/boats.ts';
import { makeSkis } from './gfx/skis.ts';
import { makeSpray } from './gfx/spray.ts';
import { makePeople } from './gfx/people.ts';
import { makeBands } from './gfx/bands.ts';
import { makeShed } from './gfx/shed.ts';
import { UI, type Dial, type Pick } from './ui/ui.ts';
import { Page } from './page.ts';
import { unpack } from './unpack.ts';

const PARTS: Make[] = [
  () => makeSky(), (s, w) => makeWater(s, w), (_, w) => makeCity(w), (_, w) => makeShore(w), (_, w) => makeGreen(w), () => makeBoats(), () => makeSkis(), () => makePeople(), () => makeBands(), (_, w) => makeShed(w), (s, w) => makeSpray(s, w),
];
const FEELS = ALL_FEELS as Record<string, Feel>;
const FEEL_PICKS: Pick[] = [
  { key: 'planted', name: 'Planted', about: 'Holds its line and forgives. Hard to throw off.' },
  { key: 'loose', name: 'Loose', about: 'The stern steps out and you steer it with the throttle.' },
  { key: 'race', name: 'Race', about: 'Sharp and light. Quick to turn, quick to punish.' },
].filter(p => p.key in FEELS);
const HOUR_PICKS: Pick[] = [
  { key: 'noon', name: 'Midday' }, { key: 'gold', name: 'Sunset' }, { key: 'dusk', name: 'Dusk' }, { key: 'night', name: 'Night' },
].filter(p => p.key in HOURS);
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

const save = load(), meter = new Meter();
const ui = new UI(document.body, {
  ride: () => ride(),
  pause: on => { paused = on; input.clear(); page.dirty = true; if (!on) page.sound.wake(); },
  feel: k => { save.feel = k; feel(); bay.keep(); ui.say(FEEL_PICKS.find(p => p.key === k)?.name ?? k, '', 1.6); },
  hour: k => { save.hour = k; app.hour(bay.light); page.dirty = true; bay.keep(); },
  scheme: k => { save.scheme = input.scheme = k as Scheme; bay.easy = k === 'easy'; input.used = { steer: false, throttle: false, weight: false }; bay.keep(); },
  place: k => bay.go(k),
  sound: on => { save.sound = on; page.sound.mute(!on); bay.keep(); },
  dial: (k, v) => { const f = (save.dials[save.feel] ??= {}) as Record<string, number>; f[k] = v; feel(false); bay.keep(); },
  plain: () => { delete save.dials[save.feel]; feel(); bay.keep(); },
  again: () => { if (bay.racing.on) bay.race(); else bay.go('downtown'); },
  race: k => bay.race(k),
  chase: () => bay.chase(),
  week: k => { if (k === 'again') bay.again(); else { bay.stop(); bay.week.skip(); } },
  radio: on => { save.radio = page.station.on = on; bay.keep(); },
  story: () => `Now: ${PARTS_OF[save.step] ?? save.step}`,
  report,
});
const page = new Page(ui), input = new Input(ui.pad);
input.scheme = save.scheme; page.sound.on = save.sound; page.station.on = save.radio; page.met = save.met;
let app: App, bay: Bay;
let riding = false, paused = false, last = 0, owed = 0, hintAt = 0;

/** Puts the chosen feel, with the player's own changes to it, on the ski and on the sliders. */
function feel(sliders = true) {
  bay.fit();
  if (!sliders) return;
  const plain = (FEELS[save.feel] ?? FEEL) as unknown as Record<string, number>, mine = (save.dials[save.feel] ?? {}) as Record<string, number>;
  ui.tune(DIALS.filter(d => typeof plain[d.key] === 'number').map(d => {
    const v = plain[d.key];
    return { ...d, min: d.min * v, max: d.max * v, step: d.step * v, plain: v, value: mine[d.key] ?? v };
  }));
}

function ride() {
  page.sound.open(); page.sound.mute(!save.sound); page.radio.load();
  riding = bay.riding = true; shots.ride(); hintAt = app.t; awake();
}
/** Keeps the screen from dimming while only the thumbs are busy. The phone forgets it whenever the page is put away. */
function awake() {
  void (navigator as unknown as { wakeLock?: { request(k: string): Promise<unknown> } }).wakeLock?.request('screen').catch(() => { /* not allowed here */ });
}

function report() {
  if (!app) return '';
  const m = meter.read(), c = app.stage.cost(), g = app.stage.running, own = Object.keys(save.dials[save.feel] ?? {}).length;
  const name = (l: Pick[], k: string) => l.find(p => p.key === k)?.name ?? k, best = save.laps[bay.racing.chosen.key];
  return [
    `Riding: ${name(FEEL_PICKS, save.feel)}${own ? ' ' + JSON.stringify(save.dials[save.feel]) : ''}`, `Time of day: ${name(HOUR_PICKS, bay.light)}`, `Controls: ${name(SCHEME_PICKS, save.scheme)}`,
    ...(save.run ? [`20 to 65: ${save.run.toFixed(2)} s`] : []), ...(best ? [`Best lap: ${clock(best)}`] : []), ...(save.air ? [`Longest air: ${save.air.toFixed(1)} s`] : []),
    `${Math.round(m.rate)} frames a second, slow ones ${Math.round(m.slow)} ms, worst ${Math.round(m.worst)} ms`,
    `sharpness ${app.stage.density.toFixed(2)} (${g.state}, edges ${g.samples}x), ${c.calls} draws, ${(c.tris / 1e6).toFixed(2)} million triangles`,
  ].join('. ') + '.';
}

function tick() { bay.easy = input.scheme === 'easy'; bay.tick(input.update(TICK)); }

/** For tests on a machine that draws slowly: while `on`, a picture is drawn only when one is asked for in `want`. */
const hold = { on: false, want: 0 };
let wide = innerWidth, high = innerHeight;    // looked at every frame: a phone that is being turned gives its new size late
function frame(now: number) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (document.hidden) return;
  if (wide !== innerWidth || high !== innerHeight) { wide = innerWidth; high = innerHeight; app.stage.size(wide, high); page.dirty = true; }
  if (hold.on) { if (hold.want < 1) return; hold.want--; dt = TICK; }
  if (dt > .25) dt = TICK;
  meter.add(dt * 1000);
  // Screens that run at sixty get exactly one tick a picture: the small jitter of the clock must not turn into none, then two.
  if (Math.abs(dt - TICK) < .004) dt = TICK;
  else if (Math.abs(dt - TICK / 2) < .002) dt = TICK / 2;
  else if (Math.abs(dt - TICK * 2) < .004) dt = TICK * 2;                             // Low Power Mode
  if (app.stage.lost) { page.sound.update(app, dt, 1); return; }
  if (paused) {
    if (page.dirty || app.stage.stale) { page.dirty = false; app.draw(TICK); }         // the sky of another hour arrives a moment after it was picked
    page.sound.update(app, dt, 1);
    return;
  }
  owed += dt;
  let n = 0;
  while (owed > TICK * .999 && n < 3) { tick(); owed -= TICK; n++; }
  if (owed > TICK) owed = 0;                 // too slow to keep up: the ride slows down rather than jumping
  if (!n) return;
  show(n * TICK);
}

/** Draws the bay as it is now, and everything over it. */
function show(dt: number) {
  const { racing, law, me } = bay, hunters = law.on ? law.patrol.hunters : [];
  page.tick(dt);
  page.sound.law = hunters.map(q => q.b);
  page.sound.update(app, dt, !riding ? .55 : page.still.on ? .7 : 0);
  app.chase.lookBack = input.lookBack;
  if (page.still.covers) app.shocks.length = 0; else app.draw(dt);
  // What the marker points at: the buoy that comes next, a place he is on his way to, or, with nothing going on, the start line.
  const b = racing.buoy, way = b ? null : bay.mark, box = racing.crew.box, to = b ?? way ?? box, far = Math.hypot(to.x - me.x, to.z - me.z);
  const aim = riding && !law.on && !bay.docks.tied && (!!b || !!way || (far < 420 && !bay.busy)), near = hunters.reduce((a, q) => Math.min(a, q.far), 1e9);
  ui.update(dt, {
    mph: me.speed / MPH, x: me.x, z: me.z, yaw: me.yaw, input, cam: app.stage.cam, w: innerWidth, h: innerHeight, carry: save.carry, cash: save.cash,
    ...bay.board(), law: hunters.map(q => q.b),
    aim: aim ? { x: to.x, z: to.z, far, colour: b ? (b.turn < 0 ? '#ff4b2b' : '#ffd21f') : way?.colour ?? '#fff8ee', word: b ? '' : way?.word ?? 'Race' } : null,
  });
  ui.law(law.on ? Math.max(.12, 1 - near / 130) : 0, law.patrol.grip);
  ui.names(riding ? racing.crew.near(90).map(a => ({ name: a.name, x: a.ski.x, y: a.ski.y + 1.8, z: a.ski.z, far: a.far })) : [], app.stage.cam, innerWidth, innerHeight);
  if (riding && !racing.on && !law.on && !bay.docks.tied) hints(); else ui.hints('', '');
}

function hints() {
  const u = input.used, t = app.t - hintAt;
  if (input.scheme === 'easy') { const on = !u.steer && t < 12; ui.hints(on ? 'Hold this side to turn left' : '', on ? 'Hold this side to turn right' : ''); return; }
  ui.hints(!u.steer ? 'Slide your left thumb to steer' : u.throttle && !u.weight && t > 14 && t < 24 ? 'Pull down to lift the nose' : '', !u.throttle ? 'Hold your right thumb for throttle' : '');
}

let shots: Shots;
unpack();
(async () => {
  app = await App.start(ui.canvas, innerWidth, innerHeight, PARTS, {
    dpr: devicePixelRatio, hour: (save.hour || save.light) in HOURS ? save.hour || save.light : 'gold', base: './', progress: k => ui.progress(k * .92),
  });
  if (!(save.feel in FEELS)) save.feel = Object.keys(FEELS)[0];
  bay = new Bay(app, page, save);
  // Where a voice from close by is. No song on the start line, and none of the radio's own choice while the story is telling something.
  page.radio.from = who => bay.out[who]; page.station.held = () => bay.racing.crew.state === 'line'; page.station.waits = () => bay.week.quiet;
  shots = new Shots(app.chase, bay.racing.crew); page.begin(app, shots);
  ui.fill(app.world, { feels: FEEL_PICKS, hours: HOUR_PICKS, schemes: SCHEME_PICKS, places: PLACES, races: COURSES }, { ...save, hour: bay.light });
  feel(); bay.open(); page.sound.prepare();
  // For tests, and for looking inside when something is wrong.
  (window as unknown as Record<string, unknown>).ride = {
    app, bay, input, page, hold, sound: page.sound, crew: bay.racing.crew, patrol: bay.law.patrol, get lap() { return bay.racing.lap; },
    /** How far the first ride has come: which of its places the marker is on, -1 for none. */
    get lead() { const m = bay.mark; return m ? FIRST.findIndex(p => p.x === m.x && p.z === m.z) : -1; },
    way: () => bay.mark,
    step: () => { tick(); page.tick(TICK); app.chase.update(null, app.me, TICK, app.sea); },
  };
  // The water needs a few seconds to settle, and the graphics card has to build its programs: both happen behind the cover.
  for (let i = 0; i < 90; i++) app.tick();
  await app.stage.r.compileAsync(app.stage.scene, app.stage.cam);
  app.draw(TICK); app.draw(TICK);            // twice: some programs are first needed in the second picture
  ui.progress(1);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { page.sound.wake(); last = performance.now(); if (riding) awake(); return; }
    page.sound.rest(); bay.here();
    if (riding && (bay.racing.on || bay.law.on)) ui.open(true);
  });
  setInterval(() => bay.here(), 10e3);
  // A call or another app stops the sound, and the page may start it again only from a finger on the glass.
  addEventListener('pointerup', () => { if (riding && !document.hidden) page.sound.wake(); });
  // The phone may take the graphics back when it is short of memory, and usually gives them again a moment later. The ride waits meanwhile.
  app.stage.onlost = lost => {
    if (lost) { bay.here(); ui.fault('The phone took back the memory the picture needs.', 'The picture was lost'); return; }
    ui.mended(); page.dirty = true; last = performance.now(); owed = 0;
  };
  last = performance.now(); requestAnimationFrame(frame); ui.ready();
})().catch(e => ui.fault(e));
