import './styles.css';
import './ui/race.css';
import { SplitTrace } from './race/splitTrace.ts';
import { SprintFilm } from './race/film.ts';
import { RacePhoto } from './ui/racePhoto.ts';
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
import { StoryBridge, type HeroOutfitId, type InboxMessage, type SlotId, type StoryChoice } from './story/bridge.ts';
import { WaterfrontWorld, type NearbyContext, type WorldLocationId } from './world/waterfront.ts';
import { BayCruiseWorld, CRUISE_PASSENGERS, type BayDockDef } from './world/bayCruise.ts';
import { WorldHud, type PhoneTab } from './ui/worldHud.ts';

type AppMode = 'waterfront' | 'race' | 'cruise';
type ActiveStoryDuel = NonNullable<StoryChoice['launchDuel']>;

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
const photo = new RacePhoto();
let trace: SplitTrace | null = null;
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
let activeStoryDuel: ActiveStoryDuel | null = null;
let raceOutcomeRecorded = false;
let lastFinishSummary: ResultSummary | undefined;
let lastRubRadioAt = -10;
let holeshotRadioFired = false;
let cruiseTurboQuipCd = 0;
let cruisePerimeterWarnCd = 0;
let pendingSmsBanner: InboxMessage | null = null;
let width = window.innerWidth;

function flushPendingSmsBanner(): void {
  if (!pendingSmsBanner || appMode !== 'waterfront' || worldHud.isOverlayOpen()) return;
  const msg = pendingSmsBanner;
  pendingSmsBanner = null;
  worldHud.showSmsBanner(msg);
  audio.uiChime('sms');
}

const elCurtain = document.getElementById('sceneCurtain');
let curtainTimer: number | null = null;
function flashSceneCurtain(durationMs = 260): void {
  if (!elCurtain) return;
  if (curtainTimer !== null) window.clearTimeout(curtainTimer);
  elCurtain.hidden = false;
  void elCurtain.offsetWidth;
  elCurtain.classList.add('is-on');
  curtainTimer = window.setTimeout(() => {
    elCurtain.classList.remove('is-on');
    curtainTimer = window.setTimeout(() => {
      elCurtain.hidden = true;
      curtainTimer = null;
    }, 260);
  }, durationMs);
}

function isStoryDuelWon(duel: ActiveStoryDuel): boolean {
  if (session.place() === 1) return true;
  const rows = session.standings();
  const myRow = rows.find(r => r.ski.me);
  const rivalSki = session.wd.skis[1];
  const rivalRow =
    rows.find(r => r.ski === rivalSki) ||
    rows.find(r => r.ski.full === duel.rivalName || r.ski.name === duel.rivalName);
  if (myRow && rivalRow) return myRow.place < rivalRow.place;
  return false;
}

function syncRaceGarage(): void {
  session.setGarageMod(
    story.state.parts,
    story.state.tune,
    story.state.hullCondition ?? 100,
    (story.state.tuneBoostRaces || 0) > 0
  );
}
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
const elCPassBtn = document.getElementById('cPassBtn')!;
const elCPassBar = document.getElementById('cPassBar')!;
const elCTimeBtn = document.getElementById('cTimeBtn')!;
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

function renderCruisePassBar(): void {
  const bc = getBayCruise();
  const cur = bc.getPassenger();
  const preset = CRUISE_PASSENGERS.find(p => p.id === cur);
  const cast = cur ? story.getCast(cur) : undefined;
  const label = cur ? (preset?.label || cast?.name || cur).toUpperCase() : '';
  elCPassBtn.textContent = cur ? `PASS: ${label} ▾` : 'RIDE: SOLO ▾';
  elCTimeBtn.textContent = story.slotMeta().short;
  elCPassBar.innerHTML = '';

  const options: Array<{ id: string | null; label: string }> = [...CRUISE_PASSENGERS];
  if (cur && !preset && cast) {
    options.splice(1, 0, { id: cur, label: cast.name });
  }

  for (const p of options) {
    const b = document.createElement('button');
    b.type = 'button';
    const locked = p.id ? story.isLockedOut(p.id).locked : false;
    const rel = p.id ? story.getRel(p.id) : null;
    const gate = p.id ? story.checkGate(p.id) : null;
    const blocked = Boolean(
      p.id && (locked || (rel && rel.grudge >= 35) || (gate && !gate.open && rel && rel.bond < 14))
    );
    b.className = `c-pass-opt ${cur === p.id ? 'on' : ''}${blocked ? ' is-locked' : ''}`;
    b.textContent = blocked ? `🔒 ${p.label}` : p.label;
    b.addEventListener('click', () => {
      if (blocked && p.id) {
        audio.uiChime('warn');
        const reason = locked
          ? `❄ ${p.label} froze you out right now.`
          : rel && rel.grudge >= 35
            ? `Tension with ${p.label} is too high right now.`
            : `🔒 Earn ${gate?.label || 'Bond 14+'} before riding #40 together.`;
        showCruiseFlash(reason, 2600);
        return;
      }
      bc.setPassenger(p.id);
      waterfrontInst?.setCompanion(p.id);
      renderCruisePassBar();
      elCPassBar.hidden = true;
      showCruiseFlash(p.id ? story.getCruiseQuip(p.id, 'launch') : 'RIDING SOLO ON #40', 2400);
      audio.uiChime('click');
    });
    elCPassBar.appendChild(b);
  }
}

elCPassBtn.addEventListener('click', () => {
  renderCruisePassBar();
  elCPassBar.hidden = !elCPassBar.hidden;
});

elCTimeBtn.addEventListener('click', () => {
  const order: SlotId[] = ['m', 'a', 'e', 'n'];
  const next = order[(order.indexOf(story.state.slot) + 1) % order.length];
  story.setSlot(next);
  getBayCruise().applySlotAtmosphere(next);
  elCTimeBtn.textContent = story.slotMeta().short;
});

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
  rimLight.intensity = session.mode === "setup" ? 1.55 : .42;
  rimLight.position.set(-sunLight.position.x, 0.48, -sunLight.position.z).normalize();

  if (raceEnvTex) raceEnvTex.dispose();
  raceEnvTex = buildCoastalEnv(renderer, pal);
  raceScene.environment = raceEnvTex;
  fleet.setEnv(raceEnvTex);
  course.setEnv(raceEnvTex);

  ocean.syncSite(session.wd, pal);
  const preview = session.mode === 'setup';
  course.build(session.wd, pal, preview);
  fleet.syncFleet(session.wd, !!session.sprint || preview, preview);
  trace = session.sprint ? new SplitTrace(session) : null;
  reflectField = true;
  slowFrames = 0;
  film = session.sprint ? new SprintFilm(session.wd) : null;
  watch.hidden = true;
  raceCam.snapToPlayer(session);
  raceSceneBuilt = true;
}

function playPendingPostRaceReception(): void {
  const postEv = story.consumePostRaceWorldEvent();
  if (!postEv) return;
  const wf = getWaterfront();
  if (wf.getLocation() !== 'basin') wf.setLocation('basin');
  wf.applySlotAtmosphere(story.state.slot);
  wf.syncCastForCurrentSlot();
  wf.syncWorldState();
  worldHud.syncTopBar();
  wf.triggerPostRaceWorldReception(postEv);
  if (postEv.autoHomeUpgrade) {
    audio.uiChime('cash');
    worldHud.popDelta(`FREE UPGRADE · ${postEv.autoHomeUpgrade.badge}!`, 'pos');
    worldHud.showToast(
      `🏆 EARNED FREE LOFT UPGRADE! ${postEv.autoHomeUpgrade.name} unlocked above Bay 7!`,
      5600
    );
    return;
  }
  if (postEv.kind === 'win') {
    audio.uiChime('cash');
    worldHud.showToast(
      `🏆 P1 VICTORY! New 3D Gold Cup mounted in your Loft & #40 Pennants hoisted!`,
      5000
    );
  } else if (postEv.kind === 'loss') {
    audio.uiChime('warn');
    worldHud.showToast(
      `🔧 P${postEv.place} Finish — Hull at ${story.state.hullCondition}%! Head to Bay 7 to wrench #40 with Rory.`,
      5000
    );
  } else {
    audio.uiChime('bond');
    worldHud.showToast(`🥈 P${postEv.place} Podium Finish! +400 Clout`, 4000);
  }
}

// ---------- Mode Switching (Waterfront ⇄ Biscayne Cruise ⇄ Race) ----------
function enterWaterfrontMode(postRaceBeatId?: string, withCurtain = true): void {
  if (withCurtain) flashSceneCurtain(220);
  appMode = 'waterfront';
  activeStoryDuel = null;
  session.setStoryDuel(null);
  replayPlayer = null;
  showResults = false;
  session.paused = false;
  hud.clearRadio();
  clearInputs();
  audio.frame(session.pl, 'setup', true, false);

  // Hide race & cruise overlays
  document.getElementById('hud')!.hidden = true;
  document.getElementById('setup')!.hidden = true;
  document.getElementById('pause')!.hidden = true;
  document.getElementById('result')!.hidden = true;
  elCruiseHud.hidden = true;
  elCPassBar.hidden = true;
  releaseTurbo();

  const wf = getWaterfront();
  wf.cancelPendingSceneTimers();
  if (!postRaceBeatId && story.state.pendingPostRaceWorldEvent && wf.getLocation() !== 'basin') {
    wf.setLocation('basin');
  }

  wf.applySlotAtmosphere(story.state.slot);
  wf.syncHeroOutfit(story.state.heroOutfit);
  wf.syncCastForCurrentSlot();
  wf.syncWorldState();
  worldHud.setVisible(true);
  worldHud.syncTopBar();

  if (postRaceBeatId) {
    worldHud.openStoryBeat(postRaceBeatId);
  } else {
    playPendingPostRaceReception();
    flushPendingSmsBanner();
  }
}

function enterCruiseMode(passengerOverride?: string | null, withCurtain = true): void {
  if (withCurtain) flashSceneCurtain(240);
  appMode = 'cruise';
  activeStoryDuel = null;
  session.setStoryDuel(null);
  replayPlayer = null;
  showResults = false;
  session.paused = false;
  hud.clearRadio();
  waterfrontInst?.cancelPendingSceneTimers();
  clearInputs();
  audio.frame(session.pl, 'setup', true, false);

  const comp =
    passengerOverride !== undefined
      ? passengerOverride
      : waterfrontInst?.getCompanionId() ||
        (waterfrontInst?.getLocation() === 'home' ? story.state.homeGuestId : null);
  const bc = getBayCruise();
  bc.setPassenger(comp ?? null);

  document.getElementById('hud')!.hidden = true;
  document.getElementById('setup')!.hidden = true;
  document.getElementById('pause')!.hidden = true;
  document.getElementById('result')!.hidden = true;
  worldHud.setVisible(false);
  ovCanvas.hidden = false;
  elCruiseHud.hidden = false;
  elCPassBar.hidden = true;
  elCDockWrap.hidden = true;
  cruiseNearbyDock = null;
  cruiseTurboQuipCd = 0;
  cruisePerimeterWarnCd = 0;

  bc.enterFrom(waterfrontInst ? waterfrontInst.getLocation() : 'basin', story.state.heroOutfit, story.state.slot);
  renderCruisePassBar();
  const activePass = bc.getPassenger();
  if (activePass) {
    showCruiseFlash(story.getCruiseQuip(activePass, 'launch'), 2500);
  }
}

let dramaCheckCd = 2.4;

function tryTriggerDockDrama(force = false): boolean {
  if (appMode !== 'waterfront' || worldHud.isOverlayOpen() || !elPinOverlay.hidden) return false;
  if (!force && story.state.openingStep < 3) return false;
  const wf = getWaterfront();
  const hit = story.checkDockDrama({
    loc: wf.getLocation(),
    companionId: wf.getCompanionId(),
    guestId: story.state.homeGuestId,
    npcsHere: wf.presentCastIds(),
    force,
  });
  if (!hit) return false;
  dramaCheckCd = 18;
  audio.uiChime('warn');
  clearInputs();
  if (hit.walkUp) {
    wf.startConfrontationWalk(hit.initiatorId, hit.walkLine, () => {
      worldHud.openCustomBeat(hit.beat);
    });
  } else {
    worldHud.openCustomBeat(hit.beat);
  }
  return true;
}

function dockFromCruise(loc: WorldLocationId): void {
  const bc = getBayCruise();
  const wf = getWaterfront();
  const dockLabels: Record<WorldLocationId, string> = {
    basin: 'The Basin Home Pier',
    sandbar: 'Haulover Sandbar & Gold Coast 115',
    stiltsville: "Stiltsville · Boyd's Offshore Deck",
    home: `Your ${story.homeTierMeta().name} Canal Slip`,
  };
  const passId = bc.getPassenger();
  const realCruise = bc.distanceTraveled >= 35 || (loc !== bc.originDockId && bc.isInsideDock(loc));
  const rideMsg = realCruise ? story.recordCruiseRide(passId, dockLabels[loc]) : null;
  if (passId) {
    if (loc === 'home') {
      story.setHomeGuest(passId);
    } else {
      wf.setCompanion(passId, `"Best ride on Biscayne — let's check this deck out!"`);
    }
  }
  audio.uiChime('dock');
  wf.setLocation(loc);
  enterWaterfrontMode();
  dramaCheckCd = 1.8;
  const quip = passId && realCruise ? story.getCruiseQuip(passId, 'dock') : null;
  worldHud.showToast(rideMsg || quip || `Docked at ${dockLabels[loc]}`, 4200);
}

function enterRaceSetupMode(siteId?: string): void {
  appMode = 'race';
  activeStoryDuel = null;
  session.setStoryDuel(null);
  raceOutcomeRecorded = false;
  lastFinishSummary = undefined;
  replayPlayer = null;
  showResults = false;
  session.paused = false;
  hud.clearRadio();
  clearInputs();
  worldHud.setVisible(false);
  elCruiseHud.hidden = true;
  elCPassBar.hidden = true;
  releaseTurbo();
  ovCanvas.hidden = false;

  syncRaceGarage();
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

function launchStoryDuelRace(duel: ActiveStoryDuel): void {
  flashSceneCurtain(240);
  appMode = 'race';
  activeStoryDuel = duel;
  raceOutcomeRecorded = false;
  lastFinishSummary = undefined;
  replayPlayer = null;
  showResults = false;
  session.paused = false;
  hud.clearRadio();
  clearInputs();
  worldHud.setVisible(false);
  elCruiseHud.hidden = true;
  elCPassBar.hidden = true;
  releaseTurbo();
  ovCanvas.hidden = false;

  const duelPace =
    duel.winBeatId === 'open_dawn_win'
      ? 0.56
      : duel.winBeatId === 'gate2_water_win'
        ? 0.76
        : duel.winBeatId === 'gate4_cross_win'
          ? 0.88
          : 0.72;
  syncRaceGarage();
  session.setStoryDuel({
    rivalId: duel.rivalId,
    rivalName: duel.rivalName,
    paceOverride: duelPace,
  });
  session.configure({ siteId: duel.siteId }, true);
  // Set exact written lap count (e.g. 1-lap Dawn Duel vs Nico) before HUD banner sync without touching core.js
  startFreshRace(undefined, Math.max(1, duel.laps));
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

// ---------- Step 1 World HUD Callbacks ----------
function engageNpc(npcId: string): void {
  const wf = getWaterfront();
  const storyBeat = story.storyBeatForNpc(npcId, wf.getLocation());
  if (storyBeat) {
    worldHud.openStoryBeat(storyBeat.id);
    return;
  }
  worldHud.openTalk(npcId);
}

function runHomeAction(action: 'couch' | 'drinks' | 'music' | 'balcony' | 'sleep'): void {
  const wf = getWaterfront();
  const res = story.runHomeActivity(action);
  wf.syncWorldState();
  worldHud.syncTopBar();

  if (action === 'couch') {
    wf.startCouchScene(res.guestLine);
    audio.uiChime('bond');
    worldHud.popDelta(story.state.homeGuestId ? 'Bond +5 · Energy +18%' : 'Energy +18%', 'pos');
    worldHud.showToast(res.msg, 4200);
    return;
  }
  if (action === 'drinks') {
    wf.endSeatedScene();
    wf.teleportHero(1.85, -1.15, 1.55);
    const guestId = story.state.homeGuestId;
    if (guestId) {
      wf.triggerNpcReaction(guestId, 'hype', res.guestLine || `"Cheers to #40!"`);
    }
    audio.uiChime('bond');
    worldHud.popDelta(guestId ? 'Bond +4 · Trust +5' : 'Energy +20%', 'pos');
    worldHud.showToast(res.msg, 4200);
    return;
  }
  if (action === 'music') {
    const playing = wf.toggleHomeMusic(res.guestLine);
    audio.uiChime(playing ? 'bond' : 'click');
    if (playing) worldHud.popDelta('+90 Clout · Vinyl Spin', 'pos');
    worldHud.showToast(playing ? res.msg : 'Turntable paused · Quiet bay breeze', 3800);
    return;
  }
  if (action === 'balcony') {
    wf.endSeatedScene();
    wf.teleportHero(0.0, 5.2, 0.0);
    const guestId = story.state.homeGuestId;
    if (guestId && res.guestLine) {
      wf.triggerNpcReaction(guestId, 'flirt', res.guestLine);
    }
    audio.uiChime('bond');
    if (guestId) worldHud.popDelta('Terrace · Bond +4', 'pos');
    worldHud.showToast(res.msg, 4000);
    return;
  }
  // action === 'sleep' — Woke up at Dawn (Day + 1)!
  flashSceneCurtain(300);
  wf.endSeatedScene();
  wf.applySlotAtmosphere(story.state.slot);
  wf.syncCastForCurrentSlot();
  wf.teleportHero(-1.2, -3.4, 0.15);
  audio.uiChime('dock');
  worldHud.popDelta(`Day ${story.state.day} Dawn · Energy 100%`, 'pos');
  worldHud.syncTopBar();
  worldHud.showToast(res.msg, 4800);
  if (res.morningBeat) {
    worldHud.openCustomBeat(res.morningBeat);
  }
}

function engageHotspot(id: string): void {
  const wf = getWaterfront();
  if (id === 'stand_up_couch') {
    wf.endSeatedScene();
    return;
  }
  if (id === 'board_companion_cruise') {
    const comp =
      wf.getCompanionId() || (wf.getLocation() === 'home' ? story.state.homeGuestId : null);
    if (comp) {
      wf.boardSkiTogether(comp, `"Hop on #40 — Biscayne's wide open!"`, pid => enterCruiseMode(pid));
    } else {
      enterCruiseMode();
    }
  } else if (id === 'home_door') {
    flashSceneCurtain(220);
    audio.uiChime('dock');
    wf.setLocation('home');
    worldHud.syncTopBar();
    worldHud.showToast(`🏠 Welcome home · ${story.homeTierMeta().name}`, 3800);
    dramaCheckCd = 1.8;
  } else if (id === 'home_exit') {
    flashSceneCurtain(220);
    audio.uiChime('dock');
    wf.setLocation('basin', { x: -7.2, z: -11.2, yaw: 0 });
    worldHud.syncTopBar();
    worldHud.showToast('Stepped out onto Bay 7 & The Basin Pier', 3200);
  } else if (id === 'home_couch') {
    runHomeAction('couch');
  } else if (id === 'home_drinks') {
    runHomeAction('drinks');
  } else if (id === 'home_music') {
    runHomeAction('music');
  } else if (id === 'home_balcony') {
    runHomeAction('balcony');
  } else if (id === 'home_bed') {
    runHomeAction('sleep');
  } else if (id === 'home_dinner') {
    const guestId = story.state.homeGuestId;
    if (guestId) {
      const din = story.inviteToDinner(guestId);
      if (din.ok) {
        audio.uiChime('bond');
        const freePass = Boolean(story.state.flags?.['perk_lantern_pass']);
        worldHud.popDelta(freePass ? 'Lantern Pass ($0) · Balcony Dinner' : '-$45 · Balcony Dinner', 'pos');
        worldHud.showToast(din.msg, 3600);
        wf.startDinnerScene(guestId, din.openingLine, () => {
          worldHud.openDinnerMenu(guestId, din.openingLine);
        });
      } else {
        audio.uiChime('warn');
        worldHud.showToast(din.msg, 3800);
      }
    } else {
      worldHud.openPhone('home');
      worldHud.showToast('Invite someone over to share a candlelit balcony dinner!', 3800);
    }
  } else if (id === 'home_trophies') {
    worldHud.openPhone('home');
  } else if (id === 'home_mirror') {
    worldHud.openPhone('style');
  } else if (id === 'home_cruise') {
    enterCruiseMode(story.state.homeGuestId || undefined);
  } else if (id === 'launch') {
    enterRaceSetupMode();
  } else if (id === 'bay7') {
    if ((story.state.hullCondition ?? 100) < 92) {
      const r = story.wrenchHullAtBay7();
      syncRaceGarage();
      wf.syncWorldState();
      wf.celebrateNearbyCrowd(`"#40 hull & intake dialed back to 100%!"`);
      audio.uiChime('cash');
      worldHud.popDelta('Hull 100% · Rory +5', 'pos');
      worldHud.syncTopBar();
      worldHud.showToast(r.msg, 4600);
    } else {
      worldHud.openPhone('style');
    }
  } else if (id === 'bar') {
    worldHud.openPhone('today');
  } else if (id === 'gate') {
    worldHud.openPhone('map');
  } else if (id === 'sb_basin') {
    flashSceneCurtain(220);
    audio.uiChime('dock');
    wf.setLocation('basin');
    worldHud.syncTopBar();
    worldHud.showToast('Docked back at The Basin Home Pier');
  } else if (id === 'sb_race') {
    enterRaceSetupMode('daytona');
  } else if (id === 'sb_tiki') {
    const r = story.buySandbarRound(wf.presentCastIds());
    if (r.ok) {
      wf.celebrateNearbyCrowd(`"Champagne round on #40!"`);
      audio.uiChime('cash');
      worldHud.popDelta('-$120 · +240 Clout', 'pos');
    } else {
      audio.uiChime('warn');
    }
    worldHud.syncTopBar();
    worldHud.showToast(r.msg, 4200);
  } else if (id === 'sb_cabana') {
    worldHud.openPhone('style');
  } else if (id === 'sb_dj') {
    const cur = story.state.slot;
    const next: SlotId = cur === 'a' ? 'e' : cur === 'e' ? 'n' : 'a';
    story.setSlot(next);
    wf.applySlotAtmosphere(next);
    wf.syncCastForCurrentSlot();
    wf.celebrateNearbyCrowd(`"Turn the Gold Coast decks up!"`);
    audio.uiChime('click');
    worldHud.syncTopBar();
    worldHud.showToast(`Gold Coast 115 · ${story.slotMeta().label} Party Vibe`);
  } else if (id === 'st_cruise') {
    enterCruiseMode();
  } else if (id === 'st_race') {
    enterRaceSetupMode('bayou');
  } else if (id === 'st_poker') {
    const r = story.playStiltsvillePoker(wf.presentCastIds());
    if (r.ok) {
      wf.celebrateNearbyCrowd(`"High-roller hand on Boyd's deck!"`);
      audio.uiChime('cash');
    } else {
      audio.uiChime('warn');
    }
    worldHud.syncTopBar();
    worldHud.showToast(r.msg, 4400);
  } else if (id === 'st_bar') {
    const order: SlotId[] = ['m', 'a', 'e', 'n'];
    const next = order[(order.indexOf(story.state.slot) + 1) % order.length];
    story.setSlot(next);
    wf.applySlotAtmosphere(next);
    wf.syncCastForCurrentSlot();
    audio.uiChime('click');
    worldHud.syncTopBar();
    worldHud.showToast(`Stiltsville · ${story.slotMeta().label} Offshore Vibe`);
  } else if (id === 'st_mirror') {
    worldHud.openPhone('style');
  }
}

const worldHud = new WorldHud(story, {
  onOpenQuickRace(siteId) {
    enterRaceSetupMode(siteId);
  },
  onStartCruise() {
    enterCruiseMode();
  },
  onLaunchStoryRace(duel, speakerId) {
    const rivalId = duel.rivalId || speakerId || 'nico';
    const rivalName = story.getCast(rivalId)?.name || duel.rivalName || 'Rival';
    worldHud.showToast(`${rivalName} is heading to the #40 Launch Slip!`, 2400);
    getWaterfront().startDuelSprintToSlip(rivalId, `"Last one to the slip eats wake!"`, () => {
      launchStoryDuelRace(duel);
    });
  },
  onWalkTo(x, z, npcId) {
    const wf = getWaterfront();
    const ang = Math.atan2(wf.heroX - x, wf.heroZ - z);
    wf.walkToPoint(x + Math.sin(ang) * 1.5, z + Math.cos(ang) * 1.5, npcId);
  },
  onTeleportTo(x, z) {
    getWaterfront().teleportHero(x, z);
  },
  onSwitchLocation(loc, spawn) {
    flashSceneCurtain(220);
    audio.uiChime('dock');
    getWaterfront().setLocation(loc, spawn);
    dramaCheckCd = 1.8;
    worldHud.syncTopBar();
    worldHud.showToast(
      loc === 'home'
        ? `🏠 Welcome home · ${story.homeTierMeta().name}`
        : loc === 'sandbar'
          ? 'Anchored at Haulover Sandbar · Walk up Gold Coast 115!'
          : loc === 'stiltsville'
            ? "Docked at Stiltsville · Climb aboard Boyd's Offshore Deck!"
            : 'Back at The Basin Home Pier'
    );
  },
  onWalkToSender(npcId, loc) {
    const wf = getWaterfront();
    if (loc && wf.getLocation() !== loc) {
      flashSceneCurtain(220);
      audio.uiChime('dock');
      wf.setLocation(loc);
      worldHud.syncTopBar();
    }
    dramaCheckCd = 1.8;
    const hit = wf.activeCastList().find(item => item.cast.id === npcId);
    if (hit) {
      const ang = Math.atan2(wf.heroX - hit.spot.x, wf.heroZ - hit.spot.z);
      wf.walkToPoint(hit.spot.x + Math.sin(ang) * 1.5, hit.spot.z + Math.cos(ang) * 1.5, npcId);
      worldHud.showToast(`Walking over to ${hit.cast.name}…`, 2600);
    } else {
      worldHud.openTalk(npcId);
    }
  },
  onStartGroupHangout(hangoutId) {
    const res = story.startGroupHangout(hangoutId);
    if (!res.ok || !res.def) {
      audio.uiChime('warn');
      worldHud.showToast(res.msg, 3400);
      return;
    }
    const wf = getWaterfront();
    worldHud.closePhone();
    clearInputs();
    if (wf.getLocation() !== res.def.location) {
      flashSceneCurtain(220);
      wf.setLocation(res.def.location);
    }
    syncRaceGarage();
    wf.syncWorldState();
    worldHud.syncTopBar();
    audio.uiChime(res.costPaid ? 'cash' : 'bond');
    if (res.costPaid && res.costPaid > 0) {
      worldHud.popDelta(`-$${res.costPaid} · Crew Gathering`, 'pos');
    } else {
      worldHud.popDelta(`${res.def.title}`, 'pos');
    }
    worldHud.showToast(res.msg, 2800);
    dramaCheckCd = 14;
    wf.stageGroupHangout(res.def.castIds, res.def.bubbleLine, () => {
      worldHud.openStoryBeat(res.def!.beatId);
    });
  },
  getLocation() {
    return waterfrontInst ? waterfrontInst.getLocation() : 'basin';
  },
  getActiveCast() {
    return waterfrontInst ? waterfrontInst.activeCastList() : [];
  },
  onSelectHeroOutfit(outfit: HeroOutfitId) {
    if (waterfrontInst) waterfrontInst.syncHeroOutfit(outfit);
    if (bayCruiseInst) bayCruiseInst.syncHeroOutfit(outfit);
  },
  onStylePreviewChange(active, pose) {
    if (waterfrontInst || active) getWaterfront().setStylePreview(active, pose);
    if (active) clearInputs();
  },
  onStyleSpinToggle() {
    return getWaterfront().toggleStyleSpin();
  },
  onTalkStart(npcId) {
    getWaterfront().setTalkTarget(npcId);
    clearInputs();
  },
  onTalkEnd() {
    waterfrontInst?.setTalkTarget(null);
  },
  onNpcReaction(npcId, kind, bubbleText) {
    waterfrontInst?.triggerNpcReaction(npcId, kind, bubbleText);
  },
  onNpcWalkOut(npcId, bubbleText) {
    waterfrontInst?.walkOffNpc(npcId, bubbleText);
  },
  onStartHangoutWalk(npcId, bubbleText, morningBeat) {
    const wf = getWaterfront();
    wf.applySlotAtmosphere(story.state.slot);
    wf.startEscortHangout(npcId, bubbleText, () => {
      wf.syncCastForCurrentSlot();
      if (morningBeat) {
        worldHud.openCustomBeat(morningBeat);
      }
    });
  },
  onStartDinnerScene(npcId, openingLine) {
    clearInputs();
    getWaterfront().startDinnerScene(npcId, openingLine, () => {
      worldHud.openDinnerMenu(npcId, openingLine);
    });
  },
  onSeatedToast(bubbleText) {
    waterfrontInst?.triggerSeatedToast(bubbleText);
  },
  onEndSeatedScene() {
    waterfrontInst?.endSeatedScene();
  },
  onRunHomeAction(action) {
    runHomeAction(action);
  },
  onUpgradeHome() {
    const prevTier = story.state.homeTier || 1;
    const r = story.upgradeHome();
    getWaterfront().syncWorldState();
    worldHud.syncTopBar();
    audio.uiChime(r.ok && (story.state.homeTier || 1) > prevTier ? 'cash' : 'warn');
    if (r.ok && (story.state.homeTier || 1) > prevTier) {
      worldHud.popDelta(`Upgraded · Tier ${story.state.homeTier}/3!`, 'pos');
    }
    worldHud.showToast(r.msg, 4600);
  },
  onRefreshHomeGuest() {
    const wf = getWaterfront();
    wf.syncWorldState();
    wf.syncCastForCurrentSlot();
    worldHud.syncTopBar();
    const gName = story.state.homeGuestId ? story.getCast(story.state.homeGuestId)?.name || 'Guest' : 'Loft';
    worldHud.showToast(`🚪 ${gName} welcomed upstairs into your ${story.homeTierMeta().name}!`, 3800);
  },
  onBuyPart(idx: number) {
    const r = story.buyPart(idx);
    syncRaceGarage();
    waterfrontInst?.syncWorldState();
    worldHud.syncTopBar();
    return r;
  },
  onSetTune(idx: 0 | 1 | 2, val: number) {
    story.setTune(idx, val);
    syncRaceGarage();
    worldHud.syncTopBar();
  },
  onWrenchHull() {
    const r = story.wrenchHullAtBay7();
    syncRaceGarage();
    waterfrontInst?.syncWorldState();
    worldHud.syncTopBar();
    return r;
  },
  onInviteCompanion(npcId, boardSkiNow) {
    const wf = getWaterfront();
    if (!npcId) {
      wf.setCompanion(null);
      return;
    }
    const c = story.getCast(npcId);
    if (boardSkiNow) {
      worldHud.showToast(`Heading to Miami #40 with ${c?.name || npcId}…`, 2400);
      wf.boardSkiTogether(npcId, `"Let's go — Miami #40 is ours!"`, pid => enterCruiseMode(pid));
    } else {
      wf.setCompanion(npcId, `"Lead the way — I'm right with you."`);
      dramaCheckCd = 1.8;
      worldHud.showToast(`${c?.name || npcId} is walking with you · Head to #40 to ride together!`, 3800);
    }
  },
  getCompanionId() {
    return waterfrontInst ? waterfrontInst.getCompanionId() : null;
  },
  onFocusBeatSpeaker(npcId, bubbleText) {
    return waterfrontInst ? waterfrontInst.focusSpeakerForBeat(npcId, bubbleText) : false;
  },
  onSlotChanged(slot: SlotId) {
    if (waterfrontInst) {
      waterfrontInst.applySlotAtmosphere(slot);
      waterfrontInst.syncCastForCurrentSlot();
    }
  },
  onTriggerContext(ctx: NearbyContext) {
    if (ctx.kind === 'npc') engageNpc(ctx.id);
    else engageHotspot(ctx.id);
  },
  onObjectiveTap() {
    const obj = story.getObjective();
    const targetLoc = obj.targetLocation || 'basin';
    const wf = getWaterfront();
    if (wf.getLocation() !== targetLoc) {
      flashSceneCurtain(220);
      wf.setLocation(targetLoc);
      worldHud.syncTopBar();
    }
    if (obj.targetNpcId) {
      const liveNpc = wf.activeCastList().find(p => p.cast.id === obj.targetNpcId);
      const tx = liveNpc ? liveNpc.spot.x : obj.targetSpot?.x ?? 0;
      const tz = liveNpc ? liveNpc.spot.z : obj.targetSpot?.z ?? 3;
      const d = Math.hypot(tx - wf.heroX, tz - wf.heroZ);
      if (d < 3.4) engageNpc(obj.targetNpcId);
      else wf.walkToPoint(tx, tz - 1.5, obj.targetNpcId);
    } else if (obj.beatId) {
      worldHud.openStoryBeat(obj.beatId);
    } else if (obj.targetSpot) {
      wf.walkToPoint(obj.targetSpot.x, obj.targetSpot.z, undefined, 'launch');
    }
  },
  onOpenReport() {
    openReportOverlay();
  },
  onSyncWorld() {
    syncRaceGarage();
    if (waterfrontInst) {
      waterfrontInst.syncWorldState();
      waterfrontInst.syncCastForCurrentSlot();
    }
    worldHud.syncTopBar();
  },
  onStoryReset() {
    activeStoryDuel = null;
    session.setStoryDuel(null);
    lastFinishSummary = undefined;
    syncRaceGarage();
    if (waterfrontInst) {
      waterfrontInst.cancelPendingSceneTimers();
      waterfrontInst.endSeatedScene();
      waterfrontInst.setCompanion(null);
      waterfrontInst.setLocation('basin');
      waterfrontInst.applySlotAtmosphere(story.state.slot);
      waterfrontInst.syncHeroOutfit(story.state.heroOutfit);
      waterfrontInst.syncCastForCurrentSlot();
      waterfrontInst.syncWorldState();
    }
    bayCruiseInst?.setPassenger(null);
    worldHud.syncTopBar();
  },
  onToggleSound() {
    session.configure({ sound: !session.cfg.sound });
    audio.setEnabled(session.cfg.sound);
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
    return session.cfg.sound;
  },
  isSoundEnabled() {
    return session.cfg.sound;
  },
  onChime(kind) {
    audio.uiChime(kind);
  },
});

story.onSceneClose(() => {
  if (waterfrontInst) {
    waterfrontInst.applySlotAtmosphere(story.state.slot);
    waterfrontInst.syncCastForCurrentSlot();
    waterfrontInst.syncWorldState();
  }
  worldHud.syncTopBar();
  if (appMode === 'waterfront' && !worldHud.isOverlayOpen()) {
    if (story.state.pendingPostRaceWorldEvent) {
      playPendingPostRaceReception();
    }
    flushPendingSmsBanner();
  }
});

story.onInboxMessage(msg => {
  if (appMode === 'waterfront' && !worldHud.isOverlayOpen()) {
    worldHud.showSmsBanner(msg);
    audio.uiChime('sms');
  } else {
    pendingSmsBanner = msg;
  }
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
    worldHud.syncSoundBtn(session.cfg.sound);
    saveCfg(session.cfg);
    hud.rebuildSetup(session);
  },
  onStart() {
    syncRaceGarage();
    raceOutcomeRecorded = false;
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
    if (activeStoryDuel && raceOutcomeRecorded) {
      activeStoryDuel = null;
      session.setStoryDuel(null);
      enterRaceSetupMode();
      return;
    }
    syncRaceGarage();
    raceOutcomeRecorded = false;
    startFreshRace(undefined, activeStoryDuel?.laps, !!session.sprint && !activeStoryDuel);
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
document.getElementById('resWaterfrontBtn')!.addEventListener('click', () => {
  const duel = activeStoryDuel;
  if (duel) {
    const won = isStoryDuelWon(duel);
    enterWaterfrontMode((won ? duel.winBeatId : duel.loseBeatId) || undefined);
  } else {
    enterWaterfrontMode();
  }
});

document.getElementById('sprintBtn')!.addEventListener('click', () => {
  if (session.mode !== 'setup' || activeStoryDuel || !session.wd.turns.length) return;
  syncRaceGarage();
  startFreshRace(undefined, undefined, true);
});

function startFreshRace(seed?: number, lapsOverride?: number, sprint = false): void {
  appMode = 'race';
  worldHud.setVisible(false);
  replayPlayer = null;
  showResults = false;
  lastFinishSummary = undefined;
  lastRubRadioAt = -10;
  holeshotRadioFired = false;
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
  if (session.sprint) return;
  const preRadio = story.getRaceRadioLine({
    phase: 'prestart',
    rivalId: activeStoryDuel?.rivalId,
    siteName: session.site.name,
  });
  hud.showRadio(preRadio.from, preRadio.line, session.clock, 3.8);
}

// Drag the live race craft without affecting the race camera or simulation.
let previewDrag: { id: number; x: number; start: number } | null = null;
glCanvas.addEventListener('pointerdown', e => {
  if (appMode !== 'race' || session.mode !== 'setup' || !e.isPrimary) return;
  previewDrag = {id:e.pointerId, x:e.clientX, start:raceCam.showroomAngle};
  glCanvas.setPointerCapture(e.pointerId);
});
glCanvas.addEventListener('pointermove', e => {
  if (previewDrag?.id === e.pointerId) {
    raceCam.showroomAngle = previewDrag.start + (e.clientX - previewDrag.x) * Math.PI * 2 / Math.min(width, height);
  }
});
glCanvas.addEventListener('lostpointercapture', () => { previewDrag = null; });

// ---------- Unified Pointer & Keyboard Listeners ----------
glCanvas.addEventListener('pointerdown', e => {
  if (!elPinOverlay.hidden) return;

  if (appMode === 'waterfront') {
    if (worldHud.isStylePreviewOpen()) {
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
    elCPassBar.hidden = true;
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
      if (worldHud.isStylePreviewOpen()) {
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
    if (document.getElementById('photoSheet')!.hasAttribute('open')) return;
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
      if (worldHud.isOverlayOpen()) {
        worldHud.closePhone();
        worldHud.closeTalk();
        worldHud.closeStory();
      } else {
        worldHud.openPhone('today');
      }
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
const bootLocParam = new URLSearchParams(location.search).get('loc');
if (appMode === 'race') {
  applyCourseScene();
  hud.rebuildSetup(session);
  hud.syncScreens(session, false);
  worldHud.setVisible(false);
} else if (appMode === 'cruise') {
  enterCruiseMode(undefined, false);
} else {
  enterWaterfrontMode(undefined, false);
  if (bootLocParam === 'sandbar' || bootLocParam === 'stiltsville' || bootLocParam === 'home') {
    getWaterfront().setLocation(bootLocParam);
    worldHud.syncTopBar();
  }
}

let acc = 0;
let lastTs = performance.now();

function runStep(stepInp: PlayerInput): void {
  const wasRacing = session.mode === 'race';
  const events = session.step(stepInp, STEP);
  trace?.step(session);
  if (film && (session.mode === 'race' || (wasRacing && session.mode === 'done'))) {
    film.record(session.wd,session.clock,session.tick,session.mode === 'done');
  }
  if (!replayPlayer && (session.mode === 'count' || session.mode === 'race')) {
    recorder.recordStep(session, stepInp, fpsAvg, lastDraws);
  }
  for (const ev of events) {
    hud.handleEvent(ev, session.clock);
    audio.handleEvent(ev);
    if (session.sprint) continue;
    if (ev.kind === 'flash' && ev.text.includes('HOLESHOT') && !holeshotRadioFired) {
      holeshotRadioFired = true;
      const holeRadio = story.getRaceRadioLine({
        phase: 'holeshot',
        rivalId: activeStoryDuel?.rivalId,
        siteName: session.site.name,
      });
      hud.showRadio(holeRadio.from, holeRadio.line, session.clock, 3.8);
    } else if (ev.kind === 'rub' && session.clock - lastRubRadioAt > 6) {
      lastRubRadioAt = session.clock;
      const rubRadio = story.getRaceRadioLine({
        phase: 'rub',
        rivalId: activeStoryDuel?.rivalId,
        siteName: session.site.name,
      });
      hud.showRadio(rubRadio.from, rubRadio.line, session.clock, 3.0);
    } else if (ev.kind === 'white_flag') {
      const wfRadio = story.getRaceRadioLine({
        phase: 'white_flag',
        rivalId: activeStoryDuel?.rivalId,
        siteName: session.site.name,
      });
      hud.showRadio(wfRadio.from, wfRadio.line, session.clock, 4.0);
    } else if (ev.kind === 'buzz') {
      try {
        navigator.vibrate?.(ev.ms);
      } catch {}
    } else if (ev.kind === 'finish') {
      autoDeltaLast = ev.autoDelta;
      if (!replayPlayer && !raceOutcomeRecorded) {
        raceOutcomeRecorded = true;
        const duel = activeStoryDuel;
        if (!duel) saveCfg(session.cfg);
        const duelWon = duel ? isStoryDuelWon(duel) : undefined;
        const trophyKey = duel
          ? duel.winBeatId === 'open_dawn_win'
            ? 'dawn_duel'
            : duel.siteId
          : session.site.id;
        const res = story.recordRaceResult(ev.place, !!duel, session.site.id, trophyKey, duel?.rivalId);
        const finRadio = story.getRaceRadioLine({
          phase: ev.place === 1 ? 'finish_win' : 'finish_loss',
          rivalId: duel?.rivalId,
          siteName: session.site.name,
          place: ev.place,
        });
        hud.showRadio(finRadio.from, finRadio.line, session.clock, 4.6);
        if (duel && duelWon && ev.place > 1 && story.state.ultimatums?.length) {
          story.state.ultimatums = story.state.ultimatums.filter(
            u => !(u.demand === 'beat' && u.who === duel.rivalId)
          );
          story.save();
        }
        let stakeDelta = 0;
        if (duel && !duel.winBeatId && duel.stake > 0) {
          if (duelWon) {
            stakeDelta = duel.stake;
            story.state.cash += duel.stake;
            story.state.clout += 350;
            story.pushLog(`Won $${duel.stake.toLocaleString()} side action off ${duel.rivalName}!`);
          } else {
            const loss = Math.min(story.state.cash, Math.round(duel.stake * 0.5));
            stakeDelta = -loss;
            story.state.cash -= loss;
            story.pushLog(`Paid $${loss.toLocaleString()} live-chat duel stake to ${duel.rivalName}.`);
          }
          story.save();
        }
        lastFinishSummary = duel
          ? {
              purse: res.purse,
              stakeDelta,
              patrolFee: res.patrolFee,
              duelWon,
              rivalName: duel.rivalName,
              hasStoryBeat: Boolean(duelWon ? duel.winBeatId : duel.loseBeatId),
              lockRematch: true,
              bannerText: `${duelWon ? '✓ WON' : '✕ LOST'} DUEL vs ${duel.rivalName.toUpperCase()}${
                stakeDelta > 0
                  ? ` · +$${stakeDelta.toLocaleString()}`
                  : stakeDelta < 0
                    ? ` · -$${Math.abs(stakeDelta).toLocaleString()}`
                    : ''
              }`,
            }
          : {
              purse: res.purse,
              patrolFee: res.patrolFee,
            };
        if (res.patrolFee) {
          worldHud.showToast(`🚨 Patrol Heat skimmed -$${res.patrolFee} citation off purse!`, 4200);
        }
      }
    }
  }
}

function frame(ts: number): void {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.1, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  fpsAvg += (1 / rawDt - fpsAvg) * 0.08;

  if (appMode === 'waterfront') {
    const dt = !elPinOverlay.hidden ? 0 : rawDt;
    const wf = getWaterfront();
    const { mx, my } = readWaterfrontMove();
    const res = wf.update(dt, mx, my, width, height);
    if (res.arrived) {
      if (res.arrived.kind === 'npc') engageNpc(res.arrived.id);
      else engageHotspot(res.arrived.id);
    }
    renderer.render(wf.scene, wf.camera);
    lastDraws = renderer.info.render.calls;
    const topSafePx = Math.max(
      122,
      Math.ceil((document.querySelector('#worldHud .w-top')?.getBoundingClientRect().bottom || 110) + 12)
    );
    wf.drawOverlay(ovCtx, width, height, dpr, topSafePx);
    const ac = wf.getAudioContextInfo();
    audio.worldFrame(dt, ac.location, ac.musicActive, ac.djProximity01, Boolean(elPinOverlay.hidden));
    worldHud.updateFrame(wf.currentZoneLabel(), wf.getNearbyContext(), fpsAvg, lastDraws);
    if (dt > 0 && !worldHud.isOverlayOpen()) {
      dramaCheckCd -= dt;
      if (dramaCheckCd <= 0) {
        dramaCheckCd = 4.5;
        tryTriggerDockDrama(false);
      }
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
      story.awardCruiseStunt(info.stuntBonus.feet, info.stuntBonus.cash);
      audio.uiChime('cash');
      showCruiseFlash(
        passId
          ? `${story.getCruiseQuip(passId, 'big_air', info.stuntBonus.feet)} · +$${info.stuntBonus.cash}`
          : `BIG AIR · ${info.stuntBonus.feet} FT · +$${info.stuntBonus.cash}!`,
        2600
      );
    } else if (turbo && info.mph >= 64 && cruiseTurboQuipCd <= 0 && passId) {
      cruiseTurboQuipCd = 9;
      showCruiseFlash(story.getCruiseQuip(passId, 'turbo'), 2400);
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
    const shot = filmUI.advance(rawDt, width / height);
    const cam = raceCam.camera;
    // A low shot can be below the next crest, particularly on Stormhead.
    const surface = ocean.waterY(tape.world,shot.x,shot.z,shot.x,shot.z,tape.clock);
    if (shot.shot === 'Orbit') {
      const riderWater = ocean.waterY(tape.world,shot.tx,shot.tz,shot.x,shot.z,tape.clock);
      shot.ty += riderWater;
      shot.y += riderWater;
    }
    shot.y = Math.max(shot.y, surface + 3);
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
    if (filmUI.captureNext) {
      filmUI.captureNext = false;
      photo.capture(glCanvas,session,tape);
    }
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
            trace?.eligible ?? false);
          trace?.finish(session);
        }
        watch.hidden = !film?.ready;
        hud.showResults(session, autoDeltaLast, lastFinishSummary, trace);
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
  audio.frame(session.pl, session.mode, session.paused, showResults, session.wd.skis);
  hud.update(session, raceCam, fleet, offscreen, width, height, dpr, fpsAvg, lastDraws, trace);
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
      state: () => typeof story.state;
      setSlot: (slot: SlotId) => void;
      setOutfit: (outfit: HeroOutfitId) => void;
      openPhone: (tab?: PhoneTab) => void;
      closeOverlays: () => void;
      talkTo: (npcId: string) => void;
      openBeat: (beatId: string) => void;
      teleport: (x: number, z: number, yaw?: number) => void;
      setCameraYaw: (yaw: number, pitch?: number) => void;
      enterRace: (siteId?: string) => void;
      enterWaterfront: () => void;
      enterCruise: () => void;
      startDinner: (npcId: string, openDrawer?: boolean) => void;
      startCouch: () => void;
      inviteHome: (npcId: string, goNow?: boolean) => { ok: boolean; line: string; note: string };
      upgradeHome: () => { ok: boolean; tier: number; msg: string };
      simRaceResult: (place: number, siteId?: string) => void;
      perf: () => { fps: number; draws: number; zone: string };
      lodSummary: () => { location: WorldLocationId; hero: string; npcs: Array<{ id: string; lod: string }> };
      cityApi: () => { attached: boolean; live: boolean };
      replySms: (msgId: string, replyId: string) => ReturnType<typeof story.replyToInbox>;
      triggerDrama: (force?: boolean) => boolean;
      arcs: () => ReturnType<typeof story.getCastArcStatuses>;
      groups: () => ReturnType<typeof story.getGroupHangoutStatuses>;
      reactFeed: (rumorText: string, stance: 'own' | 'clap' | 'cool') => ReturnType<typeof story.reactToRumor>;
    };
    __nextCruise?: {
      enter: () => void;
      setPassenger: (id: string | null) => void;
      setSlot: (slot: SlotId) => void;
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
        slot: SlotId;
        heroOutfit: HeroOutfitId;
      };
      perf: () => { fps: number; draws: number };
    };
  }
}

window.__nextWorld = {
  mode: () => appMode,
  location: () => getWaterfront().getLocation(),
  setLocation(loc, spawn) {
    getWaterfront().setLocation(loc, spawn);
    worldHud.syncTopBar();
  },
  engageHotspot(id) {
    engageHotspot(id);
  },
  state: () => story.state,
  setSlot(slot) {
    story.setSlot(slot);
    const wf = getWaterfront();
    wf.applySlotAtmosphere(slot);
    wf.syncCastForCurrentSlot();
    worldHud.syncTopBar();
  },
  setOutfit(outfit) {
    story.setHeroOutfit(outfit);
    getWaterfront().syncHeroOutfit(outfit);
  },
  openPhone(tab = 'today') {
    worldHud.openPhone(tab);
  },
  closeOverlays() {
    worldHud.closePhone();
    worldHud.closeTalk();
    worldHud.closeStory();
  },
  talkTo(npcId) {
    worldHud.openTalk(npcId);
  },
  openBeat(beatId) {
    worldHud.openStoryBeat(beatId);
  },
  teleport(x, z, yaw = 0) {
    getWaterfront().teleportHero(x, z, yaw);
  },
  setCameraYaw(yaw, pitch) {
    getWaterfront().setCameraYaw(yaw, pitch);
  },
  enterRace(siteId) {
    enterRaceSetupMode(siteId);
  },
  enterWaterfront() {
    enterWaterfrontMode();
  },
  enterCruise() {
    enterCruiseMode();
  },
  startDinner(npcId, openDrawer = true) {
    const r = story.getRel(npcId);
    r.bond = Math.max(25, r.bond);
    story.state.cash = Math.max(200, story.state.cash);
    const din = story.inviteToDinner(npcId);
    getWaterfront().startDinnerScene(npcId, din.openingLine || `"Cheers to #40!"`, () => {
      if (openDrawer) worldHud.openDinnerMenu(npcId, din.openingLine || `"Cheers to #40!"`);
    });
  },
  startCouch() {
    runHomeAction('couch');
  },
  inviteHome(npcId, goNow = false) {
    const r = story.getRel(npcId);
    r.bond = Math.max(25, r.bond);
    const res = story.inviteOverToHome(npcId, goNow);
    if (res.ok && goNow) {
      getWaterfront().setLocation('home');
      worldHud.syncTopBar();
    }
    return res;
  },
  upgradeHome() {
    story.state.cash = Math.max(6000, story.state.cash);
    const r = story.upgradeHome();
    getWaterfront().syncWorldState();
    worldHud.syncTopBar();
    return r;
  },
  simRaceResult(place, siteId = 'havasu') {
    story.recordRaceResult(place, false, siteId);
    enterWaterfrontMode();
  },
  perf: () => ({ fps: Math.round(fpsAvg), draws: lastDraws, zone: getWaterfront().currentZoneLabel() }),
  lodSummary: () => getWaterfront().lodSummary(),
  cityApi: () => ({ attached: story.attachCityApi(), live: story.isCityApiLive() }),
  replySms: (msgId, replyId) => story.replyToInbox(msgId, replyId),
  triggerDrama: (force = true) => tryTriggerDockDrama(force),
  arcs: () => story.getCastArcStatuses(),
  groups: () => story.getGroupHangoutStatuses(),
  reactFeed: (rumorText, stance) => story.reactToRumor(rumorText, stance),
};

window.__nextCruise = {
  enter() {
    enterCruiseMode();
  },
  setPassenger(id) {
    getBayCruise().setPassenger(id);
    renderCruisePassBar();
  },
  setSlot(slot) {
    story.setSlot(slot);
    getBayCruise().applySlotAtmosphere(slot);
    elCTimeBtn.textContent = story.slotMeta().short;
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
      slot: story.state.slot,
      heroOutfit: story.state.heroOutfit,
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
