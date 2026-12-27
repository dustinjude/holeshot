// The page: loads the bay, shows it, and keeps it moving sixty times a second.
import * as THREE from 'three';
import { TICK } from './core/sea.ts';
import * as craft from './core/craft.ts';
import { MPH } from './core/types.ts';
import { App, type Make } from './game/app.ts';
import { Crew, type Cue, LAPS } from './game/crew.ts';
import { Feats } from './game/feats.ts';
import { Input, type Scheme } from './game/input.ts';
import { clock, Lap } from './game/lap.ts';
import { Meter } from './game/meter.ts';
import { PLACES } from './game/places.ts';
import { Sound } from './audio/sound.ts';
import { HOURS } from './gfx/hours.ts';
import { makeSky } from './gfx/sky.ts';
import { makeWater } from './gfx/water.ts';
import { makeCity } from './gfx/city.ts';
import { makeShore } from './gfx/shore.ts';
import { makeGreen } from './gfx/green.ts';
import { makeBoats } from './gfx/boats.ts';
import { makeSkis } from './gfx/skis.ts';
import { makeSpray } from './gfx/spray.ts';
import { UI, type Dial, type Pick } from './ui/ui.ts';

const PARTS: Make[] = [() => makeSky(), (s, w) => makeWater(s, w), (_, w) => makeCity(w), (_, w) => makeShore(w), (_, w) => makeGreen(w), () => makeBoats(), () => makeSkis(), (s, w) => makeSpray(s, w)];

// What was chosen last time. A page may be refused storage, so losing it must not matter.
const KEEP = 'miami.ride1';
interface Saved { feel: string; hour: string; scheme: Scheme; sound: boolean; lap: number; run: number; air: number; pace: number; wins: number; dials: Record<string, Partial<craft.Feel>> }
const saved: Saved = { feel: 'race', hour: 'gold', scheme: 'thumbs', sound: true, lap: 0, run: 0, air: 0, pace: .3, wins: 0, dials: {} };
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
  { key: 'bars', name: 'Bars', about: 'How fast the ski answers your thumb', min: .5, max: 1.6, step: .05 },
  { key: 'hull', name: 'Bite', about: 'How hard the front of the hull digs in', min: .5, max: 1.5, step: .05 },
  { key: 'spin', name: 'Slide', about: 'Lower lets the stern swing further', min: .3, max: 1.8, step: .05 },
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
  again: () => { lap.reset(); go('downtown'); }, race: () => race(), report,
});
const input = new Input(ui.pad), sound = new Sound(), lap = new Lap(), feats = new Feats(), meter = new Meter();
input.scheme = saved.scheme; sound.on = saved.sound; lap.best = saved.lap; feats.run = saved.run; feats.air = saved.air;
let app: App, crew: Crew, riding = false, paused = false, dirty = true, last = 0, owed = 0, swing = 1, hintAt = 0;

/** Puts the chosen feel, with the player's own changes to it, on the ski. */
function feel(sliders = true) {
  const plain = FEELS[saved.feel] ?? craft.FEEL, mine = saved.dials[saved.feel] ?? {};
  app.me.feel = { ...plain, ...mine };
  if (sliders) ui.tune(DIALS.filter(d => typeof (plain as unknown as Record<string, number>)[d.key] === 'number').map(d => { const v = (plain as unknown as Record<string, number>)[d.key]; return { ...d, min: d.min * v, max: d.max * v, step: d.step * v, plain: v, value: (mine as Record<string, number>)[d.key] ?? v }; }));
}

function go(k: string) {
  const p = PLACES.find(q => q.key === k) ?? PLACES[0], [x, z, h] = p.at;
  app.me.place(x, z, h * Math.PI / 180); app.chase.snap(app.me); lap.reset(); ui.shut(); dirty = true;
  if (crew && crew.state !== 'practice') crew.practice();
  if (riding) ui.say(p.name, k === 'downtown' ? 'Go through the buoys to start a lap' : '', 3);
}

function ride() {
  sound.open(); sound.mute(!saved.sound); riding = true; swing = 0; hintAt = app.t;
  // Keeps the screen from dimming while only the thumbs are busy.
  void (navigator as unknown as { wakeLock?: { request(k: string): Promise<unknown> } }).wakeLock?.request('screen').catch(() => { /* not allowed here */ });
}
/** Everybody to the start line. */
function race() {
  lap.reset(); ui.shut(); crew.pace = saved.pace; crew.grid(Date.now() % 1e9 | 0); app.chase.snap(app.me); app.traffic.fill(); dirty = true;
}
function pause(on: boolean) { paused = on; input.clear(); dirty = true; if (!on) sound.wake(); }

function report() {
  if (!app) return '';
  const m = meter.read(), c = app.stage.cost(), name = (l: Pick[], k: string) => l.find(p => p.key === k)?.name ?? k, own = Object.keys(saved.dials[saved.feel] ?? {}).length;
  return [
    `Riding: ${name(FEEL_PICKS, saved.feel)}${own ? ' ' + JSON.stringify(saved.dials[saved.feel]) : ''}`, `Time of day: ${name(HOUR_PICKS, saved.hour)}`, `Controls: ${name(SCHEME_PICKS, saved.scheme)}`,
    ...(feats.run ? [`20 to 65: ${feats.run.toFixed(2)} s`] : []), ...(lap.best ? [`Best lap: ${clock(lap.best)}`] : []), ...(feats.air ? [`Longest air: ${feats.air.toFixed(1)} s`] : []),
    `${Math.round(m.rate)} frames a second, slow ones ${Math.round(m.slow)} ms, worst ${Math.round(m.worst)} ms, sharpness ${app.stage.density.toFixed(2)}, ${c.calls} draws, ${(c.tris / 1e6).toFixed(2)} million triangles`,
  ].join('. ') + '.';
}

// Before the ride the camera drifts round the ski; then it swings in behind.
const from = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, eye = new THREE.Vector3(), to = new THREE.Vector3();
function frameCamera() {
  const chase = app.chase, real = chase.update.bind(chase);
  let t = 0;
  chase.update = (cam, c, dt, sea) => {
    if (!cam || (riding && swing >= 1)) return real(cam, c, dt, sea);
    if (!riding) {
      t += dt;
      const a = c.yaw + 2.45 + Math.sin(t * .11) * .55, r = 5.6, tall = cam.aspect < 1;
      eye.set(c.x + Math.cos(a) * r, 1.25 + .25 * Math.sin(t * .17), c.z + Math.sin(a) * r);
      cam.position.copy(eye); cam.up.set(0, 1, 0); cam.fov = tall ? 58 : 40; cam.lookAt(to.set(c.x, tall ? 1.35 : .9, c.z)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      from.p.copy(cam.position); from.q.copy(cam.quaternion);
      return;
    }
    swing = Math.min(1, swing + dt / 1.5);
    real(cam, c, dt, sea);
    const k = swing * swing * (3 - 2 * swing);
    cam.position.lerpVectors(from.p, cam.position, k); cam.quaternion.slerpQuaternions(from.q, cam.quaternion, k); cam.updateMatrixWorld();
  };
}

const nth = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 10 < 4 && (n % 100 < 11 || n % 100 > 13) ? n % 10 : 0]);
/** What the race has to say. */
function told(q: Cue) {
  switch (q.kind) {
    case 'ready': sound.note(440, .12); ui.say('Ready', `${LAPS} laps. Throttle on "Go", not before.`, 2.4); break;
    case 'set': sound.note(440, .12); ui.say('Set', '', 4); break;
    case 'green': sound.note(880, .55, 1.5); ui.say('Go', '', .9); break;
    case 'early': sound.note(180, .4, 1.3); ui.say('Too early', 'Held at the line', 1.4); break;
    case 'away': ui.say(`${q.secs.toFixed(2)} s`, q.secs < .3 ? 'A sharp start' : 'Your reaction', 1.3); break;
    case 'holeshot': ui.say(q.me ? 'Holeshot' : `${q.name} has the holeshot`, q.me ? 'First to the first buoy' : '', 2); if (q.me) { sound.note(988, .2); sound.note(1319, .35, 1, .1); } break;
    case 'lap': sound.note(784, .2); ui.say(clock(q.time), q.left === 1 ? 'Last lap' : `${q.left} laps to go`, 2.6); if (!lap.best || q.time < lap.best) { saved.lap = lap.best = q.time; keep(); } break;
    case 'missed': sound.note(220, .3, 1.2); ui.say('Wrong side', '3 s added', 1.6); break;
    case 'place': ui.flash(q.up); if (q.up) sound.note(1047, .12, .7); break;
    case 'left': ui.say('Out of the race', 'You left the course', 2.6); break;
    case 'finish': {
      const r = crew.results(), i = r.findIndex(a => a.me);
      saved.pace = crew.pace; if (!i) saved.wins++; keep();
      for (const [f, at] of i ? [[784, 0], [988, .14]] : [[784, 0], [988, .14], [1319, .28]]) sound.note(f, .35, 1.1, at);
      ui.say(i ? nth(i + 1) : 'You won', '', 1.6);
      setTimeout(() => { if (crew.state === 'practice') ui.results(nth(i + 1), i ? `${r[i].gap.toFixed(2)} s behind ${r[0].name}` : `Won by ${r[1].gap.toFixed(2)} s`, r.map(a => ({ place: nth(a.place), name: a.name, time: a.place === 1 ? clock(a.time) : `+${a.gap.toFixed(2)}`, me: a.me }))); }, 1500);
    }
  }
}

const STILL = { steer: 0, throttle: 0, brake: 0, weight: 0 };
function tick() {
  const c = input.update(TICK);
  app.controls = riding && !ui.reading ? c : STILL;
  app.tick();
  const racing = crew.state !== 'practice';
  for (const q of crew.tick(TICK, app.controls.throttle)) told(q);
  if (!riding) return;
  if (racing) return;
  const f = feats.tick(app.me, TICK), n = lap.tick(app.me.x, app.me.z, TICK);
  if (f?.kind === 'run') { ui.say(`20 to 65 in ${f.time.toFixed(2)} s`, f.best ? 'Your best' : `Best ${feats.run.toFixed(2)}`, 3.4); if (f.best) { saved.run = f.time; keep(); } }
  if (f?.kind === 'air') { ui.say(`${f.time.toFixed(1)} s of air`, f.best && f.time > .8 ? 'Your longest' : '', 2); if (f.best) { saved.air = f.time; keep(); } }
  if (!n) return;
  if (n.kind === 'go') { sound.note(660, .22); sound.note(990, .3, 1, .1); ui.say('Go', '', 1.2); }
  if (n.kind === 'buoy') sound.note(880, .14, .8);
  if (n.kind === 'missed') { sound.note(220, .3, 1.2); ui.say('Wrong side', '3 s added', 1.8); }
  if (n.kind === 'lap') { sound.note(784, .2); sound.note(1175, .4, 1, .12); ui.say(clock(n.time), n.best ? 'Your best lap' : `Best ${clock(lap.best)}`, 4); if (n.best) { saved.lap = n.time; keep(); } }
}

function frame(now: number) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (document.hidden) return;
  if (dt > .25) dt = TICK;
  meter.add(dt * 1000);
  // Screens that run at sixty get exactly one tick a picture: the small jitter of the clock must not turn into none, then two.
  if (Math.abs(dt - TICK) < .004) dt = TICK; else if (Math.abs(dt - TICK / 2) < .002) dt = TICK / 2;
  if (paused) { if (dirty) { dirty = false; app.draw(TICK); } sound.update(app, dt, 1); return; }
  owed += dt;
  let n = 0;
  while (owed > TICK * .999 && n < 3) { tick(); owed -= TICK; n++; }
  if (owed > TICK) owed = 0;                 // too slow to keep up: the ride slows down rather than jumping
  if (!n) return;
  sound.update(app, n * TICK, riding ? 0 : .55);
  app.chase.lookBack = input.lookBack;
  app.draw(n * TICK);
  const racing = crew.state !== 'practice', me = crew.me, run = racing ? me.lap : lap, round = Math.min(LAPS, Math.floor(Math.max(0, me.passed - 1) / lap.buoys.length) + 1);
  const b = lap.buoys[run.next], far = Math.hypot(b.x - app.me.x, b.z - app.me.z), aim = run.on || far < 420;
  ui.update(n * TICK, {
    mph: app.me.speed / MPH, x: app.me.x, z: app.me.z, yaw: app.me.yaw, input, cam: app.stage.cam, w: innerWidth, h: innerHeight,
    clock: racing ? nth(me.place) : lap.on ? clock(lap.time) : '',
    under: racing ? `Lap ${round} of ${LAPS}, ${clock(Math.max(0, crew.t)).slice(0, -1)}` : lap.on ? (lap.best ? `Best ${clock(lap.best)}` : `Buoy ${lap.next || lap.buoys.length} of ${lap.buoys.length}`) : '',
    aim: riding && aim ? { x: b.x, z: b.z, far, colour: run.on ? (b.turn < 0 ? '#ff4b2b' : '#ffd21f') : '#fff8ee' } : null,
  });
  ui.names(riding ? crew.near(90).map(a => ({ name: a.name, x: a.ski.x, y: a.ski.y + 2.1, z: a.ski.z, far: a.far })) : [], app.stage.cam, innerWidth, innerHeight);
  if (riding) hints();
}

function hints() {
  const u = input.used, easy = input.scheme === 'easy', t = app.t - hintAt;
  if (easy) ui.hints(!u.steer && t < 12 ? 'Hold this side to turn left' : '', !u.steer && t < 12 ? 'Hold this side to turn right' : '');
  else ui.hints(!u.steer ? 'Slide your left thumb to steer' : u.throttle && !u.weight && t > 14 && t < 24 ? 'Pull down to lift the nose' : '', !u.throttle ? 'Hold your right thumb for throttle' : '');
}

(async () => {
  app = await App.start(ui.canvas, innerWidth, innerHeight, PARTS, { dpr: devicePixelRatio, hour: saved.hour in HOURS ? saved.hour : 'gold', base: './', progress: k => ui.progress(k * .92) });
  ui.fill(app.world, { feels: FEEL_PICKS, hours: HOUR_PICKS, schemes: SCHEME_PICKS, places: PLACES }, saved);
  if (!(saved.feel in FEELS)) saved.feel = Object.keys(FEELS)[0];
  // The buoys float: a ski that hits one knocks it over, and it swings back.
  app.floats = lap.buoys.map(b => ({ x: b.x, z: b.z, r: .5, kind: 'buoy' as const }));
  crew = new Crew({ me: app.me, boats: app.traffic.boats, add: (look, hands) => app.rival(0, 0, 0, 0, look, hands), rest: (s, on) => app.rest(s, on) }, lap.buoys, CREW);
  crew.pace = saved.pace; crew.practice(true);
  feel(); go('downtown'); app.traffic.fill(); frameCamera(); sound.prepare();
  (window as unknown as Record<string, unknown>).ride = { app, crew, lap, input, sound, feats, step: () => { tick(); app.chase.update(null, app.me, TICK, app.sea); } }; // for tests, and for looking inside when something is wrong
  // The water needs a few seconds to settle, and the graphics card has to build its programs: both happen behind the cover.
  for (let i = 0; i < 90; i++) app.tick();
  await app.stage.r.compileAsync(app.stage.scene, app.stage.cam);
  app.draw(TICK); ui.progress(1);
  addEventListener('resize', () => { app.stage.size(innerWidth, innerHeight); dirty = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) sound.rest(); else { sound.wake(); last = performance.now(); } });
  ui.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ui.fault('The phone took back the memory the picture needs.', 'The picture was lost'); });
  last = performance.now(); requestAnimationFrame(frame); ui.ready();
})().catch(e => ui.fault(e));
