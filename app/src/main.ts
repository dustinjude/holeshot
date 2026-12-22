import './styles.css';
import { SprintFilm } from './race/film.ts';
import { FilmControls } from './ui/filmControls.ts';
import * as THREE from 'three';
import { clamp, type PlayerInput } from './race/core.generated.js';
import { RaceSession, STEP, SLIDE_MAP, type DifficultyKey } from './race/session.ts';
import { RaceAudio } from './race/audio.ts';
import { ReplayRecorder, ReplayPlayer, type InputTransition, type PinRaceCfg } from './race/replay.ts';
import { getPalette, buildCoastalEnv } from './render/palettes.ts';
import { OceanSystem } from './render/water.ts';
import { SkiFleetRenderer } from './render/skis.ts';
import { CourseRenderer } from './render/course.ts';
import { RaceCamera } from './render/camera.ts';
import { RaceHud, type ResultSummary } from './ui/hud.ts';
import { DECKS, StoryBridge, type HeroOutfitId, type StorySet } from './story/bridge.ts';
import { WaterfrontWorld, type WorldLocationId } from './world/waterfront.ts';
import { BayCruiseWorld, type BayDockDef } from './world/bayCruise.ts';
import { WorldHud } from './ui/worldHud.ts';

type AppMode = 'waterfront' | 'race' | 'cruise';

const SAVE_KEY = 'holeshot.next.cfg2';

function loadSavedCfg(): Partial<RaceSession['cfg']> {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return {};
    const j = JSON.parse(raw);
    return typeof j === 'object' && j ? j : {};
  } catch {
    return {};
  }
}

function saveCfg(cfg: RaceSession['cfg']): void {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        siteId: cfg.siteId,
        diff: cfg.diff,
        autoPace: +cfg.autoPace.toFixed(3),
        aids: cfg.aids,
        feel: cfg.feel,
        ctrl: cfg.ctrl,
        cam: cfg.cam,
        sound: cfg.sound,
      })
    );
  } catch {}
}

const glCanvas = document.getElementById('gl') as HTMLCanvasElement;
const ovCanvas = document.getElementById('ov') as HTMLCanvasElement;
const ovCtx = ovCanvas.getContext('2d')!;

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// ---------- Step 0: Isolated Race Scene (unchanged core.js physics, zero open-world clutter) ----------
const raceScene = new THREE.Scene();
const raceFog = new THREE.FogExp2(0xd6ecf2, 0.00021);
raceScene.fog = raceFog;

const hemiLight = new THREE.HemisphereLight(0xf2f8ff, 0x3b8ca0, 0.85);
const sunLight = new THREE.DirectionalLight(0xfff4de, 1.55);
const rimLight = new THREE.DirectionalLight(0x9ce2ff, 0.42);
raceScene.add(hemiLight, sunLight, rimLight);

const session = new RaceSession(loadSavedCfg());
const audio = new RaceAudio();
audio.enabled = session.cfg.sound;
audio.attachLifecycle();
window.addEventListener('pointerdown', () => audio.wake(), { passive: true });
document.body.classList.toggle('is-debug', new URLSearchParams(location.search).get('debug') === '1');
const recorder = new ReplayRecorder();
const ocean = new OceanSystem(raceScene);
const fleet = new SkiFleetRenderer(raceScene, renderer);
const course = new CourseRenderer(raceScene, renderer);
const raceCam = new RaceCamera();
const filmUI = new FilmControls();
let film: SprintFilm | null = null;
const watch = document.getElementById('watchSprint')!;
watch.onclick = () => {
  if (film?.ready && showResults && session.sprint) {
    clearInputs();
    audio.frame(session.pl,'done',true,true);
    filmUI.open(film,calm);
  }
};

// ---------- Step 1: Lazy 3D Miami Waterfront, Open-Bay Cruise & Story Bridge ----------
const story = new StoryBridge();
let waterfrontInst: WaterfrontWorld | null = null;
let bayCruiseInst: BayCruiseWorld | null = null;
function getWaterfront(): WaterfrontWorld {
  if (!waterfrontInst) waterfrontInst = new WaterfrontWorld(renderer, story);
  return waterfrontInst;
}
function getBayCruise(): BayCruiseWorld {
  if (!bayCruiseInst) bayCruiseInst = new BayCruiseWorld(renderer, story);
  return bayCruiseInst;
}

const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const bootModeParam = new URLSearchParams(location.search).get('mode');
let appMode: AppMode = bootModeParam === 'race' ? 'race' : bootModeParam === 'cruise' ? 'cruise' : 'waterfront';
let lastFinishSummary: ResultSummary | undefined;
let cruiseTurboQuipCd = 0;
let cruisePerimeterWarnCd = 0;
let width = window.innerWidth;

let height = window.innerHeight;
let dpr = Math.min(2, window.devicePixelRatio || 1);
let raceEnvTex: THREE.Texture | null = null;
let raceSceneBuilt = false;
let fpsAvg = 60;
// Give the launch priority. After a sustained slowdown, skip the extra pass
// for the rest of this run instead of toggling reflections on and off.
let reflectField = true;
let slowFrames = 0;
let lastDraws = 0;
let showResults = false;
let autoDeltaLast = 0;
let replayPlayer: ReplayPlayer | null = null;

// ---------- Open-Bay Biscayne Cruise HUD DOM ----------
const elCruiseHud = document.getElementById('cruiseHud')!;
const elCMph = document.getElementById('cMph')!;
const elCAir = document.getElementById('cAir')!;
const elCBoostFill = document.getElementById('cBoostFill')!;
const elCFlash = document.getElementById('cFlash')!;
const elCPerf = document.getElementById('cPerf')!;
const elCDockWrap = document.getElementById('cDockWrap')!;
const elCDockBtn = document.getElementById('cDockBtn')!;
const elCDockTitle = document.getElementById('cDockTitle')!;
const elCDockSub = document.getElementById('cDockSub')!;
const elCTurboBtn = document.getElementById('cTurboBtn')!;
let cruiseTurboBtnDown = false;
let cruiseNearbyDock: BayDockDef | null = null;
let cruiseFlashTimer: number | null = null;
let cruiseLastPerfTs = 0;

function showCruiseFlash(msg: string, ms = 2400): void {
  elCFlash.textContent = msg;
  elCFlash.hidden = false;
  if (cruiseFlashTimer !== null) window.clearTimeout(cruiseFlashTimer);
  cruiseFlashTimer = window.setTimeout(() => {
    elCFlash.hidden = true;
    cruiseFlashTimer = null;
  }, ms);
}

for (const chip of document.querySelectorAll('#cruiseHud .c-dock-chip')) {
  chip.addEventListener('click', () => {
    const loc = (chip as HTMLElement).dataset.dock as WorldLocationId | undefined;
    if (loc) dockFromCruise(loc);
  });
}

elCDockBtn.addEventListener('click', () => {
  if (cruiseNearbyDock) dockFromCruise(cruiseNearbyDock.id);
});

elCTurboBtn.addEventListener('pointerdown', e => {
  e.stopPropagation();
  cruiseTurboBtnDown = true;
  elCTurboBtn.classList.add('on');
});
const releaseTurbo = () => {
  cruiseTurboBtnDown = false;
  elCTurboBtn.classList.remove('on');
};
elCTurboBtn.addEventListener('pointerup', releaseTurbo);
elCTurboBtn.addEventListener('pointercancel', releaseTurbo);
elCTurboBtn.addEventListener('pointerleave', releaseTurbo);

function applyCourseScene(): void {
  const pal = getPalette(session.site.id);
  raceFog.color.set(pal.hor);
  raceFog.density = pal.fog;
  renderer.setClearColor(raceFog.color, 1);

  sunLight.position.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
  sunLight.color.set(pal.sunCol || '#fff4de');
  sunLight.intensity = (pal.sunI ?? 0.65) * 2.25;
  hemiLight.intensity = (pal.hemiI ?? 0.72) * 1.15;
  hemiLight.groundColor.set(pal.shal).lerp(new THREE.Color('#ffffff'), 0.25);
  rimLight.position.set(-sunLight.position.x, 0.48, -sunLight.position.z).normalize();

  if (raceEnvTex) raceEnvTex.dispose();
  raceEnvTex = buildCoastalEnv(renderer, pal);
  raceScene.environment = raceEnvTex;
  fleet.setEnv(raceEnvTex);
  course.setEnv(raceEnvTex);

  ocean.syncSite(session.wd, pal);
  course.build(session.wd, pal);
  fleet.syncFleet(session.wd, !!session.sprint);
  reflectField = true;
  slowFrames = 0;
  film = session.sprint ? new SprintFilm(session.wd) : null;
  watch.hidden = true;
  raceCam.snapToPlayer(session);
  raceSceneBuilt = true;
}

// ---------- Mode Switching (the city, the bay, a practice race) ----------
const elCurtain = document.getElementById('sceneCurtain');
let curtainTimer = 0;
function flashSceneCurtain(durationMs = 260): void {
  if (!elCurtain) return;
  window.clearTimeout(curtainTimer);
  elCurtain.hidden = false;
  void elCurtain.offsetWidth;
  elCurtain.classList.add('is-on');
  curtainTimer = window.setTimeout(() => {
    elCurtain.classList.remove('is-on');
    curtainTimer = window.setTimeout(() => (elCurtain.hidden = true), 260);
  }, durationMs);
}

function hideRaceScreens(): void {
  for (const id of ['hud', 'setup', 'pause', 'result']) document.getElementById(id)!.hidden = true;
}

function leaveRace(): void {
  replayPlayer = null;
  showResults = false;
  session.paused = false;
  hud.clearRadio();
  clearInputs();
  audio.frame(session.pl, 'setup', true, false);
  hideRaceScreens();
  releaseTurbo();
}

function enterWaterfrontMode(withCurtain = true): void {
  if (withCurtain) flashSceneCurtain(220);
  appMode = 'waterfront';
  leaveRace();
  elCruiseHud.hidden = true;
  worldHud.setVisible(true);
  story.town?.full(false);
  syncTown();
}

function enterCruiseMode(withCurtain = true): void {
  if (withCurtain) flashSceneCurtain(240);
  appMode = 'cruise';
  waterfrontInst?.cancelPendingSceneTimers();
  leaveRace();
  worldHud.setVisible(false);
  ovCanvas.hidden = false;
  elCruiseHud.hidden = false;
  elCDockWrap.hidden = true;
  cruiseNearbyDock = null;
  cruiseTurboQuipCd = 0;
  cruisePerimeterWarnCd = 0;
  story.town?.full(true);
  const bc = getBayCruise();
  bc.setPassenger(story.scene.comp);
  bc.enterFrom(waterfrontInst ? waterfrontInst.getLocation() : 'basin', story.heroOutfit, story.slot);
  const bark = bc.getPassenger() && story.getAmbientBark(bc.getPassenger()!);
  if (bark) showCruiseFlash(bark.text, 2600);
}

function dockFromCruise(loc: WorldLocationId): void {
  audio.uiChime('dock');
  enterWaterfrontMode();
  goTo(loc);
}

function enterRaceSetupMode(siteId?: string): void {
  appMode = 'race';
  lastFinishSummary = undefined;
  leaveRace();
  worldHud.setVisible(false);
  elCruiseHud.hidden = true;
  ovCanvas.hidden = false;
  story.town?.full(true);
  if (siteId) {
    session.configure({ siteId }, true);
    saveCfg(session.cfg);
  }
  session.mode = 'setup';
  session.buildGrid();
  applyCourseScene();
  hud.rebuildSetup(session);
  hud.syncScreens(session, false);
}

// ---------- The story's scene, drawn ----------
// The story calls this (window.__town.sync) after everything it draws. It is cheap when nothing here has changed.
let placedAt = '';
let moving = false;
let deckFor = 0;

function syncTown(): void {
  const s = story.pull();
  document.documentElement.style.setProperty('--t-top', `${s.top}px`);
  document.documentElement.style.setProperty('--t-bottom', `${s.bottom}px`);
  audio.enabled = story.town ? s.snd : session.cfg.sound;
  if (appMode !== 'waterfront') return;
  const wf = getWaterfront();
  const here = `${s.loc}:${s.at}`;
  if (here !== placedAt) {
    // Moved by the story (the map, a scene, a ride), not by walking: stand where that place is.
    const inLoft = wf.getLocation() === 'home' && s.at === 'bay7';
    const newSet = !placedAt.startsWith(`${s.loc}:`);
    placedAt = here;
    if (!inLoft && (newSet || !moving || wf.getLocation() === 'home')) {
      const d = s.loc === 'basin' ? DECKS[s.at] : undefined;
      wf.setLocation(s.loc, d && { x: d.x, z: d.z, yaw: d.yaw });
    }
  }
  if (wf.getCompanionId() !== s.comp) {
    wf.setCompanion(s.comp);
    story.guestId = wf.getLocation() === 'home' ? s.comp : null;
  }
  wf.applySlotAtmosphere(story.slot);
  wf.syncHeroOutfit(story.heroOutfit);
  wf.syncCastForCurrentSlot();
  wf.syncWorldState();
  if (s.look !== talking) {
    talking = s.look;
    clearInputs();
    wf.setTalkTarget(s.look);
  }
}
let talking: string | null = null;

// What a tap here asks the story to do. The move it may bring is the hero's own steps, so nobody is put elsewhere.
function ask(f: () => boolean): boolean {
  moving = true;
  try {
    return f();
  } finally {
    moving = false;
  }
}

function goTo(loc: WorldLocationId): void {
  const wf = getWaterfront();
  const town = story.town;
  if (loc === 'home') {
    if (town && !town.ride('basin')) return;
    if (town && story.scene.at !== 'bay7' && !ask(() => town.walk('bay7'))) return;
    wf.setLocation('home');
    return;
  }
  if (!town) {
    wf.setLocation(loc);
    return;
  }
  if (!town.ride(loc as StorySet)) worldHud.showToast('Not open to you right now');
}

function skiMenu(): void {
  const at = getWaterfront().getLocation();
  const rides = (
    [
      ['basin', 'Ride to the Basin'],
      ['sandbar', 'Ride to the Haulover sandbar'],
      ['stiltsville', 'Ride to Stiltsville'],
    ] as const
  ).filter(r => r[0] !== at && !(at === 'home' && r[0] === 'basin'));
  worldHud.choose('Your ski', [
    { label: 'Ride the bay', sub: story.scene.comp ? 'With whoever is walking with you' : 'Open water, no clock', run: () => enterCruiseMode() },
    ...rides.map(([loc, label]) => ({ label, run: () => goTo(loc) })),
    ...(story.town ? [{ label: 'Ski & setup', sub: 'Parts, tune and service', run: () => void story.town!.ski() }] : []),
    { label: 'Practice race', sub: 'No purse, no points, takes no time', run: () => enterRaceSetupMode() },
  ]);
}

function engageNpc(id: string): void {
  if (worldHud.isOverlayOpen()) return;
  clearInputs();
  audio.uiChime('click');
  if (story.town) ask(() => story.town!.talk(id));
}

function engageHotspot(id: string): void {
  if (worldHud.isOverlayOpen()) return;
  const wf = getWaterfront();
  const town = story.town;
  clearInputs();
  audio.uiChime('click');
  switch (id) {
    case 'launch':
    case 'sb_basin':
    case 'st_cruise':
    case 'home_cruise':
      return skiMenu();
    case 'home_door':
      return goTo('home');
    case 'home_exit':
      return wf.setLocation('basin', { x: -7.2, z: -11.2, yaw: 0 });
    case 'bay7':
      if (town && ask(() => story.scene.at === 'bay7' || town.walk('bay7'))) town.ski();
      return;
    case 'bar':
      if (town && ask(() => story.scene.at === 'window' || town.walk('window'))) town.panel();
      return;
    case 'sb_tiki':
    case 'st_bar':
      town?.panel();
      return;
    case 'gate':
      town?.map();
      return;
    case 'home_bed':
      town?.rest();
      return;
    case 'home_couch':
      return wf.startCouchScene();
    case 'stand_up_couch':
      return wf.endSeatedScene();
    case 'home_music':
      wf.toggleHomeMusic();
      return;
    case 'home_trophies': {
      const n = story.scene.wins;
      return worldHud.showToast(n ? `${n} win${n > 1 ? 's' : ''} this season` : 'Room for the first one');
    }
    case 'home_mirror':
    case 'sb_cabana':
    case 'st_mirror':
      return worldHud.openMirror();
  }
}

// ---------- Input (Race + Waterfront + Biscayne Cruise) ----------
const keys = { left: false, right: false, brake: false, up: false, down: false, turbo: false };
const ptrs = new Map<number, number>();
let stick: { id: number; x0: number; x: number } | null = null;
let bothT = 0;
let lastSide = 0;
const inp: PlayerInput = { steer: 0, dig: true, brk: 0 };

// Waterfront touch controls (floating left joystick + right orbit drag + tap-to-walk/talk)
let wJoyPtr: { id: number; x0: number; y0: number; x: number; y: number } | null = null;
let wOrbitPtr: { id: number; x0: number; y0: number; x: number; y: number; t0: number; moved: number } | null = null;

function readRaceInput(dt: number): void {
  inp.brk = keys.brake ? 1 : 0;
  const kS = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);

  if (session.cfg.ctrl === 'slide' && stick) {
    const dx = stick.x - stick.x0;
    const dead = 7;
    const a = Math.max(0, Math.abs(dx) - dead);
    const span = SLIDE_MAP[session.cfg.feel] || SLIDE_MAP.mid;
    inp.steer = a > 0 ? clamp((dx < 0 ? -a : a) / span, -1, 1) : 0;
    inp.dig = false;
    if (ptrs.size > 1) inp.brk = 1;
    hud.setPads(false, false);
    return;
  }

  let L = keys.left;
  let R = keys.right;
  if (session.cfg.ctrl === 'hold') {
    for (const x of ptrs.values()) {
      if (x < width / 2) L = true;
      else R = true;
    }
  } else if (ptrs.size > 0 && !stick) {
    inp.brk = 1;
  }
  hud.setPads(L, R);

  if (L && R) {
    bothT += dt;
    if (bothT > 0.11) {
      inp.steer = 0;
      inp.brk = 1;
    } else {
      inp.steer = lastSide;
    }
  } else {
    bothT = 0;
    inp.steer = R ? 1 : L ? -1 : kS;
  }
  inp.dig = true;
}

function readWaterfrontMove(): { mx: number; my: number } {
  let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let my = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);

  if (wJoyPtr) {
    const maxR = 46;
    const dx = wJoyPtr.x - wJoyPtr.x0;
    const dy = wJoyPtr.y - wJoyPtr.y0;
    const len = Math.hypot(dx, dy);
    const cl = Math.min(maxR, len);
    const nx = len > 6 ? (dx / len) * (cl / maxR) : 0;
    const ny = len > 6 ? (-dy / len) * (cl / maxR) : 0;
    worldHud.setJoystick(true, wJoyPtr.x0, wJoyPtr.y0, len > 0 ? (dx / len) * cl : 0, len > 0 ? (dy / len) * cl : 0);
    mx = nx;
    my = ny;
  } else {
    worldHud.setJoystick(false);
  }
  const m = Math.hypot(mx, my);
  if (m > 1) {
    mx /= m;
    my /= m;
  }
  return { mx, my };
}

function clearInputs(): void {
  ptrs.clear();
  stick = null;
  wJoyPtr = null;
  wOrbitPtr = null;
  bothT = 0;
  keys.left = keys.right = keys.brake = keys.up = keys.down = keys.turbo = false;
  releaseTurbo();
  hud.setPads(false, false);
  worldHud.setJoystick(false);
}

// ---------- Spatial Report / Pin Modal (works in BOTH Race and Waterfront!) ----------
const elPinOverlay = document.getElementById('pinOverlay')!;
const elPinCrosshair = document.getElementById('pinCrosshair')!;
const elPinPrompt = document.getElementById('pinPrompt')!;
const elPinDrawer = document.getElementById('pinDrawer')!;
const elPinWorldTxt = document.getElementById('pinWorldTxt')!;
const elPinPerfTxt = document.getElementById('pinPerfTxt')!;
const elPinNote = document.getElementById('pinNote') as HTMLTextAreaElement;
const elPinResult = document.getElementById('pinResult')!;
const elPinSubmit = document.getElementById('pinSubmit') as HTMLButtonElement;
let pinTag = 'Handling';
let pinScreen: { x: number; y: number; nx: number; ny: number; w: number; h: number } | null = null;
let pinWorld: { x: number; y: number; z: number } | null = null;
let pinThumb = '';

function captureThumb(): string {
  try {
    if (appMode === 'race') renderer.render(raceScene, raceCam.camera);
    else if (appMode === 'cruise') {
      const bc = getBayCruise();
      renderer.render(bc.scene, bc.camera);
    } else {
      const wf = getWaterfront();
      renderer.render(wf.scene, wf.camera);
    }
    const c = document.createElement('canvas');
    const tw = 360;
    const th = Math.round((tw * glCanvas.height) / Math.max(1, glCanvas.width));
    c.width = tw;
    c.height = th;
    const x = c.getContext('2d')!;
    x.drawImage(glCanvas, 0, 0, tw, th);
    return c.toDataURL('image/jpeg', 0.72);
  } catch {
    return '';
  }
}

function openReportOverlay(): void {
  session.paused = true;
  clearInputs();
  if (appMode === 'race') hud.syncScreens(session, false, true);
  pinThumb = captureThumb();
  pinScreen = null;
  pinWorld = null;
  elPinCrosshair.hidden = true;
  elPinDrawer.hidden = true;
  elPinResult.hidden = true;
  elPinNote.value = '';
  elPinSubmit.disabled = false;
  elPinPrompt.textContent = 'Tap any spot on the 3D scene to pin it';
  elPinOverlay.hidden = false;
}

function closeReportOverlay(): void {
  elPinOverlay.hidden = true;
  if (appMode === 'race') hud.syncScreens(session, showResults, false);
  else session.paused = false;
}

document.getElementById('pinCancel')!.addEventListener('click', e => {
  e.stopPropagation();
  closeReportOverlay();
});

document.getElementById('pinTags')!.addEventListener('click', e => {
  const btn = (e.target as HTMLElement).closest('button[data-tag]') as HTMLButtonElement | null;
  if (!btn) return;
  pinTag = btn.dataset.tag || 'Handling';
  for (const ch of document.querySelectorAll('#pinTags .chip')) {
    ch.classList.toggle('on', ch === btn);
  }
});

elPinOverlay.addEventListener('pointerdown', e => {
  const target = e.target as HTMLElement;
  if (target.closest('.pin-drawer') || target.closest('.pin-top-banner')) return;
  const x = Math.round(e.clientX);
  const y = Math.round(e.clientY);
  const nx = +(x / Math.max(1, width)).toFixed(4);
  const ny = +(y / Math.max(1, height)).toFixed(4);
  pinScreen = { x, y, nx, ny, w: width, h: height };
  pinWorld =
    appMode === 'race'
      ? raceCam.pickWorld(nx, ny, raceScene)
      : appMode === 'cruise'
        ? { x: +getBayCruise().skiX.toFixed(1), y: 0, z: +getBayCruise().skiZ.toFixed(1) }
        : { x: +getWaterfront().heroX.toFixed(1), y: 0, z: +getWaterfront().heroZ.toFixed(1) };

  elPinCrosshair.style.left = `${x}px`;
  elPinCrosshair.style.top = `${y}px`;
  elPinCrosshair.hidden = false;
  elPinPrompt.textContent = 'Pin placed — add a quick note & save replay';
  elPinWorldTxt.textContent = pinWorld
    ? `3D (${pinWorld.x.toFixed(0)}, ${pinWorld.y.toFixed(1)}, ${pinWorld.z.toFixed(0)}) · ${appMode}`
    : `Screen (${x}, ${y})`;
  elPinPerfTxt.textContent = `${Math.round(fpsAvg)} FPS · ${lastDraws} DRW`;
  elPinDrawer.hidden = false;
});

elPinSubmit.addEventListener('click', async () => {
  if (!pinScreen) return;
  elPinSubmit.disabled = true;
  elPinResult.hidden = false;
  elPinResult.textContent = 'Uploading clip & spatial pin…';
  const payload = recorder.buildPayload(session, {
    note: elPinNote.value.trim() || `${pinTag} report (${appMode})`,
    tag: pinTag,
    screen: pinScreen,
    world: pinWorld,
    fps: fpsAvg,
    draws: lastDraws,
    thumb: pinThumb,
  });
  const res = await recorder.submit(payload);
  if (res.ok && res.id) {
    elPinResult.textContent = `Saved! Send code: ${res.id}`;
    try {
      await navigator.clipboard?.writeText(res.id);
    } catch {}
  } else {
    elPinResult.textContent = `Save failed: ${res.error || 'unknown error'}`;
    elPinSubmit.disabled = false;
  }
});

// ---------- The city's controls ----------
const worldHud = new WorldHud(story, {
  onTriggerContext(ctx) {
    if (ctx.kind === 'npc') engageNpc(ctx.id);
    else engageHotspot(ctx.id);
  },
  onFollow(id) {
    audio.uiChime('click');
    if (story.town && !story.town.follow(id)) worldHud.showToast('Not right now');
  },
  onOutfit(id: HeroOutfitId) {
    getWaterfront().syncHeroOutfit(id);
  },
  onMirror(open, pose) {
    getWaterfront().setStylePreview(open, pose);
  },
});

// ---------- Step 0 Race HUD Callbacks ----------
const hud = new RaceHud({
  onSelectSite(siteId) {
    session.configure({ siteId }, true);
    saveCfg(session.cfg);
    applyCourseScene();
    hud.rebuildSetup(session);
  },
  onSelectDiff(diff: DifficultyKey) {
    session.configure({ diff });
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
  },
  onCycleFeel() {
    const next = session.cfg.feel === 'mid' ? 'high' : session.cfg.feel === 'high' ? 'low' : 'mid';
    session.configure({ feel: next });
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
  },
  onToggleAids() {
    session.configure({ aids: !session.cfg.aids });
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
  },
  onToggleCam() {
    session.configure({ cam: session.cfg.cam === 'chase' ? 'helmet' : 'chase' });
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
  },
  onToggleCtrl() {
    session.configure({ ctrl: session.cfg.ctrl === 'hold' ? 'slide' : 'hold' });
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
  },
  onToggleSound() {
    session.configure({ sound: !session.cfg.sound });
    audio.setEnabled(session.cfg.sound);
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
  },
  onStart() {
    startFreshRace();
  },
  onPause() {
    if (session.mode === 'race' || session.mode === 'count') {
      session.paused = true;
      clearInputs();
      hud.rebuildSetup(session);
      hud.syncScreens(session, false);
    }
  },
  onResume() {
    session.paused = false;
    session.st.taps1 = session.st.tapsB = session.taps;
    audio.wake();
    hud.syncScreens(session, showResults);
  },
  onRestart() {
    startFreshRace(undefined, undefined, !!session.sprint);
  },
  onToSetup() {
    enterRaceSetupMode();
  },
  onOpenReport() {
    openReportOverlay();
  },
});

// Waterfront return buttons from Race Setup, Pause, and Results
document.getElementById('setupWaterfrontBtn')!.addEventListener('click', () => enterWaterfrontMode());
document.getElementById('pauseWaterfrontBtn')!.addEventListener('click', () => enterWaterfrontMode());
document.getElementById('resWaterfrontBtn')!.addEventListener('click', () => enterWaterfrontMode());

document.getElementById('sprintBtn')!.addEventListener('click', () => {
  if (session.mode !== 'setup' || !session.wd.turns.length) return;
  startFreshRace(undefined, undefined, true);
});

function startFreshRace(seed?: number, lapsOverride?: number, sprint = false): void {
  appMode = 'race';
  worldHud.setVisible(false);
  replayPlayer = null;
  showResults = false;
  lastFinishSummary = undefined;
  autoDeltaLast = 0;
  hud.clearRadio();
  clearInputs();
  session.startCountdown(seed, sprint);
  if (typeof lapsOverride === 'number' && lapsOverride >= 1) {
    session.wd.laps = lapsOverride;
  }
  recorder.reset();
  applyCourseScene();
  hud.syncScreens(session, false);
  audio.init();
  audio.wake();
  if (session.sprint) {
    hud.showRadio('Factory 40', 'Practice · Beat the field to the first buoy. No purse.', session.clock, 3.8);
    return;
  }
}

// ---------- Unified Pointer & Keyboard Listeners ----------
glCanvas.addEventListener('pointerdown', e => {
  if (!elPinOverlay.hidden) return;

  if (appMode === 'waterfront') {
    if (worldHud.isMirrorOpen()) {
      if (!wOrbitPtr) {
        wOrbitPtr = {
          id: e.pointerId,
          x0: e.clientX,
          y0: e.clientY,
          x: e.clientX,
          y: e.clientY,
          t0: performance.now(),
          moved: 0,
        };
      }
      return;
    }
    if (worldHud.isOverlayOpen()) return;
    // Left-lower thumb activates floating virtual joystick; right/upper drags camera or taps to walk/talk
    const isJoyZone = e.clientX < width * 0.45 && e.clientY > height * 0.45 && !wJoyPtr;
    if (isJoyZone) {
      wJoyPtr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
    } else if (!wOrbitPtr) {
      wOrbitPtr = {
        id: e.pointerId,
        x0: e.clientX,
        y0: e.clientY,
        x: e.clientX,
        y: e.clientY,
        t0: performance.now(),
        moved: 0,
      };
    }
    return;
  }

  if (appMode === 'cruise') {
    ptrs.set(e.pointerId, e.clientX);
    return;
  }

  if (session.paused || session.mode === 'setup' || session.mode === 'done') return;
  audio.wake();
  session.registerTap();
  ptrs.set(e.pointerId, e.clientX);
  lastSide = e.clientX < width / 2 ? -1 : 1;
  if (session.cfg.ctrl === 'slide' && !stick) {
    stick = { id: e.pointerId, x0: e.clientX, x: e.clientX };
  }
});

window.addEventListener('pointermove', e => {
  if (appMode === 'waterfront') {
    const wf = getWaterfront();
    if (wJoyPtr && wJoyPtr.id === e.pointerId) {
      wJoyPtr.x = e.clientX;
      wJoyPtr.y = e.clientY;
    } else if (wOrbitPtr && wOrbitPtr.id === e.pointerId) {
      const dx = e.clientX - wOrbitPtr.x;
      const dy = e.clientY - wOrbitPtr.y;
      wOrbitPtr.moved += Math.hypot(dx, dy);
      wOrbitPtr.x = e.clientX;
      wOrbitPtr.y = e.clientY;
      if (worldHud.isMirrorOpen()) {
        wf.nudgeStyleSpin(dx * 0.012);
      } else if (wOrbitPtr.moved > 8) {
        wf.orbitBy(dx, dy);
      }
    }
    return;
  }

  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, e.clientX);
  if (stick && stick.id === e.pointerId) stick.x = e.clientX;
});

const endPtr = (e: PointerEvent) => {
  if (appMode === 'waterfront') {
    const wf = getWaterfront();
    if (wJoyPtr && wJoyPtr.id === e.pointerId) {
      const moved = Math.hypot(wJoyPtr.x - wJoyPtr.x0, wJoyPtr.y - wJoyPtr.y0);
      const sx = wJoyPtr.x0;
      const sy = wJoyPtr.y0;
      wJoyPtr = null;
      worldHud.setJoystick(false);
      // Short tap even in left zone acts as Tap-to-Walk / Tap-to-Talk!
      if (moved < 10 && !worldHud.isOverlayOpen()) {
        const hit = wf.handleTap(sx / Math.max(1, width), sy / Math.max(1, height));
        if (hit.kind === 'npc' && hit.id) engageNpc(hit.id);
        else if (hit.kind === 'hotspot' && hit.id) engageHotspot(hit.id);
      }
    }
    if (wOrbitPtr && wOrbitPtr.id === e.pointerId) {
      const dtTap = performance.now() - wOrbitPtr.t0;
      const moved = wOrbitPtr.moved;
      const sx = wOrbitPtr.x0;
      const sy = wOrbitPtr.y0;
      wOrbitPtr = null;
      if (moved < 12 && dtTap < 340 && !worldHud.isOverlayOpen()) {
        const hit = wf.handleTap(sx / Math.max(1, width), sy / Math.max(1, height));
        if (hit.kind === 'npc' && hit.id) engageNpc(hit.id);
        else if (hit.kind === 'hotspot' && hit.id) engageHotspot(hit.id);
      }
    }
    return;
  }

  ptrs.delete(e.pointerId);
  if (stick && stick.id === e.pointerId) stick = null;
};
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', endPtr);

window.addEventListener('keydown', e => {
  if (filmUI.active) {
    if (e.key === 'Escape') filmUI.close();
    return;
  }
  if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (!elPinOverlay.hidden) {
      closeReportOverlay();
      return;
    }
    if (appMode === 'cruise') {
      dockFromCruise(waterfrontInst ? waterfrontInst.getLocation() : 'basin');
      return;
    }
    if (appMode === 'waterfront') {
      worldHud.closeSheet();
      return;
    }
    if (session.paused) {
      session.paused = false;
      hud.syncScreens(session, showResults);
    } else if (session.mode === 'race' || session.mode === 'count') {
      session.paused = true;
      clearInputs();
      hud.rebuildSetup(session);
      hud.syncScreens(session, false);
    }
    return;
  }

  if (appMode === 'cruise') {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.brake = true;
    else if (e.key === ' ' || e.key === 'Shift') keys.turbo = true;
    else if ((e.key === 'e' || e.key === 'E') && cruiseNearbyDock) dockFromCruise(cruiseNearbyDock.id);
    return;
  }

  if (appMode === 'waterfront') {
    if (worldHud.isOverlayOpen()) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
    else if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
      const ctx = getWaterfront().getNearbyContext();
      if (ctx) {
        if (ctx.kind === 'npc') engageNpc(ctx.id);
        else engageHotspot(ctx.id);
      }
    }
    return;
  }

  if (session.paused || session.mode === 'setup') return;
  audio.wake();
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    keys.left = true;
    lastSide = -1;
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    keys.right = true;
    lastSide = 1;
  } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    keys.brake = true;
  } else if ((e.key === 'ArrowUp' || e.key === ' ' || e.key === 'w' || e.key === 'W') && !e.repeat) {
    session.registerTap();
  }
});

window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
  else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
  else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    keys.brake = false;
    keys.down = false;
  } else if (e.key === ' ' || e.key === 'Shift') {
    keys.turbo = false;
  }
});

function resize(): void {
  width = window.innerWidth;
  height = window.innerHeight;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  hud.resize(width, height, dpr);
}
window.addEventListener('resize', resize);
resize();

// ---------- Initial Boot ----------
if (appMode === 'race') {
  applyCourseScene();
  hud.rebuildSetup(session);
  hud.syncScreens(session, false);
  worldHud.setVisible(false);
} else if (appMode === 'cruise') {
  enterCruiseMode(false);
} else {
  enterWaterfrontMode(false);
  const loc = new URLSearchParams(location.search).get('loc');
  if (!story.town && (loc === 'sandbar' || loc === 'stiltsville' || loc === 'home')) getWaterfront().setLocation(loc);
}

// The story holds the season; this tells it the city is up, and who can be drawn in it.
(window as unknown as { __town: { sync: () => void } }).__town = { sync: syncTown };
if (story.town) requestAnimationFrame(() => story.town!.ready(story.bodies()));

let acc = 0;
let lastTs = performance.now();

function runStep(stepInp: PlayerInput): void {
  const wasRacing = session.mode === 'race';
  const events = session.step(stepInp, STEP);
  if (film && (session.mode === 'race' || (wasRacing && session.mode === 'done'))) {
    film.record(session.wd,session.clock,session.tick,session.mode === 'done');
  }
  if (!replayPlayer && (session.mode === 'count' || session.mode === 'race')) {
    recorder.recordStep(session, stepInp, fpsAvg, lastDraws);
  }
  for (const ev of events) {
    hud.handleEvent(ev, session.clock);
    audio.handleEvent(ev);
    if (ev.kind === 'buzz') {
      try {
        navigator.vibrate?.(ev.ms);
      } catch {}
    } else if (ev.kind === 'finish' && !session.sprint) {
      autoDeltaLast = ev.autoDelta;
      if (!replayPlayer) saveCfg(session.cfg);
    }
  }
}

function frame(ts: number): void {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.1, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  fpsAvg += (1 / rawDt - fpsAvg) * 0.08;

  if (appMode === 'waterfront') {
    const wf = getWaterfront();
    // Behind the story's own screen: nothing to draw and nothing to hear.
    if (!story.scene.seen || document.hidden) {
      const q = wf.getAudioContextInfo();
      audio.worldFrame(0, q.location, false, 0, false);
      return;
    }
    const dt = !elPinOverlay.hidden ? 0 : rawDt;
    const { mx, my } = readWaterfrontMove();
    const res = wf.update(dt, mx, my, width, height);
    if (res.arrived) {
      if (res.arrived.kind === 'npc') engageNpc(res.arrived.id);
      else engageHotspot(res.arrived.id);
    }
    renderer.render(wf.scene, wf.camera);
    lastDraws = renderer.info.render.calls;
    wf.drawOverlay(ovCtx, width, height, dpr, story.scene.top + 58);
    const ac = wf.getAudioContextInfo();
    audio.worldFrame(dt, ac.location, ac.musicActive, ac.djProximity01, Boolean(elPinOverlay.hidden));
    worldHud.updateFrame(wf.currentZoneLabel(), wf.getNearbyContext());
    // Stay a moment on another of the Basin's decks and that is where you are, as if you had tapped it on the map.
    const deck = wf.deck();
    const s = story.scene;
    const elsewhere = wf.getLocation() === 'basin' && s.loc === 'basin' && deck !== s.at && !!s.places[deck];
    deckFor = elsewhere && !worldHud.isOverlayOpen() ? deckFor + dt : 0;
    if (deckFor > 1.6) {
      deckFor = -4;
      if (story.town) ask(() => story.town!.walk(deck));
    }
    return;
  }

  if (appMode === 'cruise') {
    const dt = !elPinOverlay.hidden ? 0 : rawDt;
    const bc = getBayCruise();
    let touchL = false;
    let touchR = false;
    for (const x of ptrs.values()) {
      if (x < width * 0.5) touchL = true;
      else touchR = true;
    }
    const brk = keys.brake || (touchL && touchR) ? 1 : 0;
    const steer = brk ? 0 : (keys.right || touchR ? 1 : 0) - (keys.left || touchL ? 1 : 0);
    const thr = brk ? 0 : keys.up || keys.turbo || cruiseTurboBtnDown ? 1 : touchL || touchR ? 0.55 : 0;
    const turbo = keys.turbo || cruiseTurboBtnDown;

    const info = bc.update(dt, steer, thr, brk, turbo, width, height);
    renderer.render(bc.scene, bc.camera);
    lastDraws = renderer.info.render.calls;
    bc.drawOverlay(ovCtx, width, height, dpr);
    audio.cruiseFrame(info.speedMps, thr, turbo && info.boostPct > 2, info.airFt >= 1, Boolean(elPinOverlay.hidden));
    if (info.landedStrength) audio.playSplash(info.landedStrength);

    if (cruiseTurboQuipCd > 0) cruiseTurboQuipCd -= dt;
    if (cruisePerimeterWarnCd > 0) cruisePerimeterWarnCd -= dt;
    const passId = bc.getPassenger();

    elCMph.textContent = String(info.mph);
    elCBoostFill.style.transform = `scaleX(${(info.boostPct / 100).toFixed(2)})`;
    if (info.airFt >= 3) {
      elCAir.textContent = `AIR ${info.airFt} FT`;
      elCAir.hidden = false;
    } else {
      elCAir.hidden = true;
    }
    if (info.stuntBonus) {
      showCruiseFlash(`BIG AIR · ${info.stuntBonus.feet} FT`, 2600);
    } else if (turbo && info.mph >= 64 && cruiseTurboQuipCd <= 0 && passId) {
      cruiseTurboQuipCd = 14;
      const bark = story.getAmbientBark(passId);
      if (bark) showCruiseFlash(bark.text, 2400);
    } else if (info.perimeterTurn && cruisePerimeterWarnCd <= 0) {
      cruisePerimeterWarnCd = 5;
      showCruiseFlash('OPEN ATLANTIC SWELL — TURNING BACK INTO BISCAYNE BAY', 2400);
    }
    cruiseNearbyDock = info.nearbyDock;
    if (info.nearbyDock) {
      elCDockTitle.textContent = `DOCK AT ${info.nearbyDock.name}`;
      elCDockSub.textContent = info.nearbyDock.sub;
      elCDockWrap.hidden = false;
    } else {
      elCDockWrap.hidden = true;
    }
    if (ts - cruiseLastPerfTs > 280) {
      cruiseLastPerfTs = ts;
      elCPerf.textContent = `${Math.round(fpsAvg)} FPS · ${lastDraws} DRW`;
    }
    return;
  }

  if (!raceSceneBuilt) applyCourseScene();
  if (filmUI.active) {
    const tape = filmUI.active;
    const shot = filmUI.advance(rawDt, width < height);
    const cam = raceCam.camera;
    cam.position.set(shot.x, shot.y, shot.z);
    cam.lookAt(shot.tx, shot.ty, shot.tz);
    cam.fov = shot.lens;
    cam.aspect = width / height;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    ocean.sky.position.copy(cam.position);
    ocean.uniforms.uPx.value = glCanvas.height / (2*Math.tan(cam.fov*Math.PI/360));
    const dx = tape.world.pl.x-shot.x, dz = tape.world.pl.y-shot.z;
    const length = Math.hypot(dx,dz) || 1;
    const {skiYs} = fleet.update(tape.world,ocean,tape.clock,0,shot.x,shot.z,
      dx/length,dz/length,false,false,shot.y);
    course.update(tape.world,ocean,tape.clock,tape.at,shot.x,shot.z);
    ocean.updateEffects(tape.world,tape.clock,0,shot.x,shot.z,false,skiYs,tape,true);
    ocean.mirror(renderer,raceScene,cam,fleet.shadowGroup,shot.shot !== 'Heli');
    renderer.render(raceScene,cam);
    return;
  }

  if (!session.paused) {
    if (session.mode === 'setup') {
      session.step(inp, rawDt);
    } else {
      acc += rawDt;
      while (acc >= STEP) {
        acc -= STEP;
        const stepInp = replayPlayer ? replayPlayer.sample(session.tick + 1, session) : (readRaceInput(STEP), inp);
        runStep(stepInp);
        if (replayPlayer && session.tick >= replayPlayer.endTick) {
          session.paused = true;
          break;
        }
      }
      if (session.mode === 'done' && !showResults && session.resReadyAt > 0 && session.clock >= session.resReadyAt) {
        showResults = true;
        if (session.sprint && !replayPlayer) {
          const c = session.cfg;
          session.sprint.saveBest(`holeshot.sprint.${c.siteId}.${c.rev}.${c.craftIdx}`, session.finT,
            session.stats.react != null && !session.stats.off && !session.stats.jumped && !session.stats.late);
        }
        watch.hidden = !film?.ready;
        hud.showResults(session, autoDeltaLast, lastFinishSummary);
      }
    }
  }

  const renderDt = session.paused ? 0 : rawDt;
  raceCam.update(session, ocean, renderDt, width, height, glCanvas.height, calm);
  const { skiYs, offscreen } = fleet.update(
    session.wd,
    ocean,
    session.clock,
    renderDt,
    raceCam.cx,
    raceCam.cz,
    raceCam.fx,
    raceCam.fz,
    session.cfg.cam === 'helmet' && (session.mode === 'race' || session.mode === 'count'),
    session.mode === 'setup'
  );
  course.update(session.wd, ocean, session.clock, session.bandT, raceCam.cx, raceCam.cz);
  ocean.updateEffects(
    session.wd,
    session.clock,
    renderDt,
    raceCam.cx,
    raceCam.cz,
    session.mode === 'race' && session.cfg.aids,
    skiYs,
    undefined,
    fpsAvg > 44
  );
  if (session.mode === 'count' || session.mode === 'race') {
    slowFrames = rawDt > 1/36 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames >= 12) reflectField = false;
  }
  ocean.mirror(renderer,raceScene,raceCam.camera,fleet.shadowGroup,
    session.mode === 'setup' || (reflectField && session.mode !== 'done'));
  renderer.render(raceScene, raceCam.camera);
  lastDraws = renderer.info.render.calls;
  audio.frame(session.pl, session.mode, session.paused, showResults);
  hud.update(session, raceCam, fleet, offscreen, width, height, dpr, fpsAvg, lastDraws);
}

requestAnimationFrame(frame);

// ---------- Deterministic Replay & Step 1 World Test Hooks ----------
declare global {
  interface Window {
    __nextRace?: {
      start: (cfg?: Partial<RaceSession['cfg']>) => void;
      state: () => {
        mode: string;
        site: string;
        tick: number;
        t: number;
        place: number;
        lap: number;
        x: number;
        y: number;
        v: number;
        h: number;
        fin: number | null;
        fps: number;
        draws: number;
        seed: number;
        flow: number;
      };
      getClip: (note?: string) => ReturnType<ReplayRecorder['buildPayload']>;
      replaySync: (cfg: PinRaceCfg, inputs: InputTransition[], upToTick?: number) => {
        tick: number;
        t: number;
        mode: string;
        place: number;
        lap: number;
        x: number;
        y: number;
        v: number;
        h: number;
        fin: number | null;
      };
      stepWithInput: (ticks: number, steer: number, brk?: number, tap?: boolean) => void;
      autoDrive: (skill?: number) => void;
    };
    __nextWorld?: {
      mode: () => AppMode;
      location: () => WorldLocationId;
      setLocation: (loc: WorldLocationId, spawn?: { x: number; z: number; yaw?: number }) => void;
      engageHotspot: (id: string) => void;
      engageNpc: (id: string) => void;
      scene: () => typeof story.scene;
      setOutfit: (outfit: HeroOutfitId) => void;
      openMirror: () => void;
      closeSheet: () => void;
      teleport: (x: number, z: number, yaw?: number) => void;
      setCameraYaw: (yaw: number, pitch?: number) => void;
      enterRace: (siteId?: string) => void;
      enterWaterfront: () => void;
      enterCruise: () => void;
      nearby: () => ReturnType<WaterfrontWorld['getNearbyContext']>;
      perf: () => { fps: number; draws: number; zone: string };
      lodSummary: () => { location: WorldLocationId; hero: string; npcs: Array<{ id: string; lod: string }> };
    };
    __nextCruise?: {
      enter: () => void;
      setPassenger: (id: string | null) => void;
      setOutfit: (outfit: HeroOutfitId) => void;
      teleport: (x: number, z: number, yaw: number, speedMps?: number, airY?: number) => void;
      dock: (loc: WorldLocationId) => void;
      state: () => {
        mode: AppMode;
        x: number;
        y: number;
        z: number;
        yaw: number;
        passenger: string | null;
        nearbyDock: WorldLocationId | null;
        heroOutfit: HeroOutfitId;
      };
      perf: () => { fps: number; draws: number };
    };
  }
}

window.__nextWorld = {
  mode: () => appMode,
  location: () => getWaterfront().getLocation(),
  setLocation: (loc, spawn) => getWaterfront().setLocation(loc, spawn),
  engageHotspot,
  engageNpc,
  scene: () => story.scene,
  setOutfit(outfit) {
    story.setHeroOutfit(outfit);
    getWaterfront().syncHeroOutfit(outfit);
  },
  openMirror: () => worldHud.openMirror(),
  closeSheet: () => worldHud.closeSheet(),
  teleport: (x, z, yaw = 0) => getWaterfront().teleportHero(x, z, yaw),
  setCameraYaw: (yaw, pitch) => getWaterfront().setCameraYaw(yaw, pitch),
  enterRace: siteId => enterRaceSetupMode(siteId),
  enterWaterfront: () => enterWaterfrontMode(),
  enterCruise: () => enterCruiseMode(),
  nearby: () => getWaterfront().getNearbyContext(),
  perf: () => ({ fps: Math.round(fpsAvg), draws: lastDraws, zone: getWaterfront().currentZoneLabel() }),
  lodSummary: () => getWaterfront().lodSummary(),
};

window.__nextCruise = {
  enter() {
    enterCruiseMode();
  },
  setPassenger(id) {
    getBayCruise().setPassenger(id);
  },
  setOutfit(outfit) {
    story.setHeroOutfit(outfit);
    getBayCruise().syncHeroOutfit(outfit);
  },
  teleport(x, z, yaw, speedMps = 22, airY = 0) {
    getBayCruise().teleportForTest(x, z, yaw, speedMps, airY);
  },
  dock(loc) {
    dockFromCruise(loc);
  },
  state() {
    const bc = getBayCruise();
    return {
      mode: appMode,
      x: +bc.skiX.toFixed(2),
      y: +bc.skiY.toFixed(2),
      z: +bc.skiZ.toFixed(2),
      yaw: +bc.skiYaw.toFixed(3),
      passenger: bc.getPassenger(),
      nearbyDock: cruiseNearbyDock ? cruiseNearbyDock.id : null,
      heroOutfit: story.heroOutfit,
    };
  },
  perf: () => ({ fps: Math.round(fpsAvg), draws: lastDraws }),
};

window.__nextRace = {
  start(patch) {
    session.setHullCondition(100);
    if (patch) session.configure(patch, true);
    startFreshRace(patch?.seed);
  },
  state() {
    return {
      mode: session.mode,
      site: session.site.id,
      tick: session.tick,
      t: +session.wd.t.toFixed(4),
      place: session.place(),
      lap: session.pl.lap,
      x: +session.pl.x.toFixed(3),
      y: +session.pl.y.toFixed(3),
      v: +session.pl.v.toFixed(3),
      h: +session.pl.h.toFixed(5),
      fin: session.pl.fin,
      fps: Math.round(fpsAvg),
      draws: lastDraws,
      seed: session.cfg.seed,
      flow: session.pl.flow,
    };
  },
  getClip(note = 'Automated clip') {
    return recorder.buildPayload(session, {
      note,
      tag: 'Auto',
      screen: { x: Math.round(width / 2), y: Math.round(height / 2), nx: 0.5, ny: 0.5, w: width, h: height },
      world: raceCam.pickWorld(0.5, 0.5, raceScene),
      fps: fpsAvg,
      draws: lastDraws,
      thumb: captureThumb(),
    });
  },
  stepWithInput(ticks, steer, brk = 0, tap = false) {
    session.paused = false;
    if (tap) session.registerTap();
    const sInp: PlayerInput = { steer, brk, dig: true };
    const visStart = Math.max(0, ticks - 60);
    for (let i = 0; i < ticks; i++) {
      runStep(sInp);
      if (i >= visStart && (i % 2 === 0 || i === ticks - 1)) {
        raceCam.update(session, ocean, STEP * 2, width, height, glCanvas.height, calm);
        fleet.update(session.wd, ocean, session.clock, STEP * 2, raceCam.cx, raceCam.cz, raceCam.fx, raceCam.fz, false, false);
      }
    }
    session.paused = true;
  },
  autoDrive(skill = 0.9) {
    session.pl.ai = true;
    session.pl.skill = skill;
    if (session.pl.hold > 8) session.pl.hold = Math.max(0, 0.1 - session.wd.t);
  },
  replaySync(cfg, inputs, upToTick) {
    session.setHullCondition(100);
    session.configure(
      {
        siteId: cfg.siteId,
        rev: cfg.rev,
        riderIdx: cfg.riderIdx,
        craftIdx: cfg.craftIdx,
        diff: 'auto',
        autoPace: cfg.pace,
        aids: cfg.aids,
        feel: (cfg.feel as RaceSession['cfg']['feel']) || 'mid',
        ctrl: (cfg.ctrl as RaceSession['cfg']['ctrl']) || 'hold',
        seed: cfg.seed,
      },
      true
    );
    startFreshRace(cfg.seed);
    const target = upToTick ?? cfg.endTick;
    const player = new ReplayPlayer(inputs, target);
    replayPlayer = player;
    const visStart = Math.max(0, target - 60);
    while (session.tick < target) {
      const stepInp = player.sample(session.tick + 1, session);
      runStep(stepInp);
      if (session.tick >= visStart && (session.tick % 2 === 0 || session.tick === target)) {
        raceCam.update(session, ocean, STEP * 2, width, height, glCanvas.height, calm);
        fleet.update(session.wd, ocean, session.clock, STEP * 2, raceCam.cx, raceCam.cz, raceCam.fx, raceCam.fz, false, false);
      }
    }
    session.paused = true;
    raceCam.update(session, ocean, 0, width, height, glCanvas.height, calm);
    fleet.update(session.wd, ocean, session.clock, 0, raceCam.cx, raceCam.cz, raceCam.fx, raceCam.fz, false, false);
    course.update(session.wd, ocean, session.clock, session.bandT, raceCam.cx, raceCam.cz);
    ocean.updateEffects(session.wd, session.clock, 0, raceCam.cx, raceCam.cz, session.mode === 'race' && session.cfg.aids, new Map());
    renderer.render(raceScene, raceCam.camera);
    lastDraws = renderer.info.render.calls;
    return {
      tick: session.tick,
      t: +session.wd.t.toFixed(4),
      mode: session.mode,
      place: session.place(),
      lap: session.pl.lap,
      x: +session.pl.x.toFixed(3),
      y: +session.pl.y.toFixed(3),
      v: +session.pl.v.toFixed(3),
      h: +session.pl.h.toFixed(5),
      fin: session.pl.fin,
    };
  },
};
