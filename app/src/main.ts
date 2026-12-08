import './styles.css';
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
import { RaceHud } from './ui/hud.ts';
import { StoryBridge, type HeroOutfitId, type SlotId, type StoryChoice } from './story/bridge.ts';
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
const recorder = new ReplayRecorder();
const ocean = new OceanSystem(raceScene);
const fleet = new SkiFleetRenderer(raceScene, renderer);
const course = new CourseRenderer(raceScene, renderer);
const raceCam = new RaceCamera();

// ---------- Step 1: Walkable 3D Miami Waterfront, Open-Bay Cruise & Story Bridge ----------
const story = new StoryBridge();
const waterfront = new WaterfrontWorld(renderer, story);
const bayCruise = new BayCruiseWorld(renderer, story);

const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const bootModeParam = new URLSearchParams(location.search).get('mode');
let appMode: AppMode = bootModeParam === 'race' ? 'race' : bootModeParam === 'cruise' ? 'cruise' : 'waterfront';
let activeStoryDuel: ActiveStoryDuel | null = null;
let raceOutcomeRecorded = false;
let width = window.innerWidth;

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
  const cur = bayCruise.getPassenger();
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
    b.className = `c-pass-opt ${cur === p.id ? 'on' : ''}`;
    b.textContent = p.label;
    b.addEventListener('click', () => {
      bayCruise.setPassenger(p.id);
      waterfront.setCompanion(p.id);
      renderCruisePassBar();
      elCPassBar.hidden = true;
      showCruiseFlash(p.id ? `${p.label.toUpperCase()} HOPPED ON #40!` : 'RIDING SOLO ON #40', 1800);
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
  bayCruise.applySlotAtmosphere(next);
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
  rimLight.position.set(-sunLight.position.x, 0.48, -sunLight.position.z).normalize();

  if (raceEnvTex) raceEnvTex.dispose();
  raceEnvTex = buildCoastalEnv(renderer, pal);
  raceScene.environment = raceEnvTex;
  fleet.setEnv(raceEnvTex);
  course.setEnv(raceEnvTex);

  ocean.syncSite(session.wd, pal);
  course.build(session.wd, pal);
  fleet.syncFleet(session.wd);
  raceCam.snapToPlayer(session);
  raceSceneBuilt = true;
}

// ---------- Mode Switching (Waterfront ⇄ Biscayne Cruise ⇄ Race) ----------
function enterWaterfrontMode(postRaceBeatId?: string): void {
  appMode = 'waterfront';
  activeStoryDuel = null;
  replayPlayer = null;
  showResults = false;
  session.paused = false;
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

  const postEv = story.consumePostRaceWorldEvent();
  if (postEv && !postRaceBeatId && waterfront.getLocation() !== 'basin') {
    waterfront.setLocation('basin');
  }

  waterfront.applySlotAtmosphere(story.state.slot);
  waterfront.syncHeroOutfit(story.state.heroOutfit);
  waterfront.syncCastForCurrentSlot();
  waterfront.syncWorldState();
  worldHud.setVisible(true);
  worldHud.syncTopBar();

  if (postRaceBeatId) {
    worldHud.openStoryBeat(postRaceBeatId);
  } else if (postEv) {
    waterfront.triggerPostRaceWorldReception(postEv);
    if (postEv.kind === 'win') {
      worldHud.showToast(
        `🏆 P1 VICTORY! New 3D Gold Cup mounted in your Loft & #40 Pennants hoisted!`,
        5000
      );
    } else if (postEv.kind === 'loss') {
      worldHud.showToast(
        `🔧 P${postEv.place} Finish — Hull at ${story.state.hullCondition}%! Head to Bay 7 to wrench #40 with Rory.`,
        5000
      );
    } else {
      worldHud.showToast(`🥈 P${postEv.place} Podium Finish! +400 Clout`, 4000);
    }
  }
}

function enterCruiseMode(passengerOverride?: string | null): void {
  appMode = 'cruise';
  activeStoryDuel = null;
  replayPlayer = null;
  showResults = false;
  session.paused = false;
  clearInputs();
  audio.frame(session.pl, 'setup', true, false);

  const comp =
    passengerOverride !== undefined
      ? passengerOverride
      : waterfront.getCompanionId() || (waterfront.getLocation() === 'home' ? story.state.homeGuestId : null);
  bayCruise.setPassenger(comp ?? null);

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

  bayCruise.enterFrom(waterfront.getLocation(), story.state.heroOutfit, story.state.slot);
  renderCruisePassBar();
  const activePass = bayCruise.getPassenger();
  if (activePass) {
    const c = story.getCast(activePass);
    if (c) showCruiseFlash(`${c.name.toUpperCase()} RIDING #40 WITH YOU!`, 2400);
  }
}

function dockFromCruise(loc: WorldLocationId): void {
  const dockLabels: Record<WorldLocationId, string> = {
    basin: 'The Basin Home Pier',
    sandbar: 'Haulover Sandbar & Gold Coast 115',
    stiltsville: "Stiltsville · Boyd's Offshore Deck",
    home: `Your ${story.homeTierMeta().name} Canal Slip`,
  };
  const passId = bayCruise.getPassenger();
  const realCruise = bayCruise.distanceTraveled >= 35 || bayCruise.isInsideDock(loc);
  const rideMsg = realCruise ? story.recordCruiseRide(passId, dockLabels[loc]) : null;
  if (passId) {
    if (loc === 'home') {
      story.setHomeGuest(passId);
    } else {
      waterfront.setCompanion(passId, `"Best ride on Biscayne — let's check this deck out!"`);
    }
  }
  waterfront.setLocation(loc);
  enterWaterfrontMode();
  worldHud.showToast(rideMsg || `Docked at ${dockLabels[loc]}`, 4000);
}

function enterRaceSetupMode(siteId?: string): void {
  appMode = 'race';
  activeStoryDuel = null;
  session.setStoryDuel(null);
  raceOutcomeRecorded = false;
  replayPlayer = null;
  showResults = false;
  session.paused = false;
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
  appMode = 'race';
  activeStoryDuel = duel;
  raceOutcomeRecorded = false;
  replayPlayer = null;
  showResults = false;
  session.paused = false;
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
    else if (appMode === 'cruise') renderer.render(bayCruise.scene, bayCruise.camera);
    else renderer.render(waterfront.scene, waterfront.camera);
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
      : { x: +waterfront.heroX.toFixed(1), y: 0, z: +waterfront.heroZ.toFixed(1) };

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
  const storyBeat = story.storyBeatForNpc(npcId, waterfront.getLocation());
  if (storyBeat) {
    worldHud.openStoryBeat(storyBeat.id);
    return;
  }
  worldHud.openTalk(npcId);
}

function runHomeAction(action: 'couch' | 'drinks' | 'music' | 'balcony' | 'sleep'): void {
  const res = story.runHomeActivity(action);
  waterfront.syncWorldState();
  worldHud.syncTopBar();

  if (action === 'couch') {
    waterfront.startCouchScene(res.guestLine);
    worldHud.showToast(res.msg, 4200);
    return;
  }
  if (action === 'drinks') {
    waterfront.endSeatedScene();
    waterfront.teleportHero(1.85, -1.15, 1.55);
    const guestId = story.state.homeGuestId;
    if (guestId) {
      waterfront.triggerNpcReaction(guestId, 'hype', res.guestLine || `"Cheers to #40!"`);
    }
    worldHud.showToast(res.msg, 4200);
    return;
  }
  if (action === 'music') {
    const playing = waterfront.toggleHomeMusic(res.guestLine);
    worldHud.showToast(playing ? res.msg : 'Turntable paused · Quiet bay breeze', 3800);
    return;
  }
  if (action === 'balcony') {
    waterfront.endSeatedScene();
    waterfront.teleportHero(0.0, 5.2, 0.0);
    const guestId = story.state.homeGuestId;
    if (guestId && res.guestLine) {
      waterfront.triggerNpcReaction(guestId, 'flirt', res.guestLine);
    }
    worldHud.showToast(res.msg, 4000);
    return;
  }
  // action === 'sleep' — Woke up at Dawn (Day + 1)!
  waterfront.endSeatedScene();
  waterfront.applySlotAtmosphere(story.state.slot);
  waterfront.syncCastForCurrentSlot();
  waterfront.teleportHero(-1.2, -3.4, 0.15);
  worldHud.syncTopBar();
  worldHud.showToast(res.msg, 4800);
  if (res.morningBeat) {
    worldHud.openCustomBeat(res.morningBeat);
  }
}

function engageHotspot(id: string): void {
  if (id === 'stand_up_couch') {
    waterfront.endSeatedScene();
    return;
  }
  if (id === 'board_companion_cruise') {
    const comp =
      waterfront.getCompanionId() || (waterfront.getLocation() === 'home' ? story.state.homeGuestId : null);
    if (comp) {
      waterfront.boardSkiTogether(comp, `"Hop on #40 — Biscayne's wide open!"`, pid => enterCruiseMode(pid));
    } else {
      enterCruiseMode();
    }
  } else if (id === 'home_door') {
    waterfront.setLocation('home');
    worldHud.syncTopBar();
    worldHud.showToast(`🏠 Welcome home · ${story.homeTierMeta().name}`, 3800);
  } else if (id === 'home_exit') {
    waterfront.setLocation('basin', { x: -7.2, z: -11.2, yaw: 0 });
    worldHud.syncTopBar();
    worldHud.showToast('Stepped out onto Bay 7 & The Basin Pier', 3200);
  } else if (id === 'home_couch') {
    runHomeAction('couch');
  } else if (id === 'home_drinks') {
    runHomeAction('drinks');
  } else if (id === 'home_music') {
    runHomeAction('music');
  } else if (id === 'home_bed') {
    runHomeAction('sleep');
  } else if (id === 'home_dinner') {
    const guestId = story.state.homeGuestId;
    if (guestId) {
      const din = story.inviteToDinner(guestId);
      if (din.ok) {
        worldHud.showToast(din.msg, 3600);
        waterfront.startDinnerScene(guestId, din.openingLine, () => {
          worldHud.openDinnerMenu(guestId, din.openingLine);
        });
      } else {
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
      waterfront.syncWorldState();
      waterfront.celebrateNearbyCrowd(`"#40 hull & intake dialed back to 100%!"`);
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
    waterfront.setLocation('basin');
    worldHud.syncTopBar();
    worldHud.showToast('Docked back at The Basin Home Pier');
  } else if (id === 'sb_race') {
    enterRaceSetupMode('daytona');
  } else if (id === 'sb_tiki') {
    const r = story.buySandbarRound(waterfront.presentCastIds());
    if (r.ok) waterfront.celebrateNearbyCrowd(`"Champagne round on #40!"`);
    worldHud.syncTopBar();
    worldHud.showToast(r.msg, 4200);
  } else if (id === 'sb_cabana') {
    worldHud.openPhone('style');
  } else if (id === 'sb_dj') {
    const cur = story.state.slot;
    const next: SlotId = cur === 'a' ? 'e' : cur === 'e' ? 'n' : 'a';
    story.setSlot(next);
    waterfront.applySlotAtmosphere(next);
    waterfront.syncCastForCurrentSlot();
    waterfront.celebrateNearbyCrowd(`"Turn the Gold Coast decks up!"`);
    worldHud.syncTopBar();
    worldHud.showToast(`Gold Coast 115 · ${story.slotMeta().label} Party Vibe`);
  } else if (id === 'st_cruise') {
    enterCruiseMode();
  } else if (id === 'st_race') {
    enterRaceSetupMode('bayou');
  } else if (id === 'st_poker') {
    const r = story.playStiltsvillePoker(waterfront.presentCastIds());
    if (r.ok) waterfront.celebrateNearbyCrowd(`"High-roller hand on Boyd's deck!"`);
    worldHud.syncTopBar();
    worldHud.showToast(r.msg, 4400);
  } else if (id === 'st_bar') {
    const order: SlotId[] = ['m', 'a', 'e', 'n'];
    const next = order[(order.indexOf(story.state.slot) + 1) % order.length];
    story.setSlot(next);
    waterfront.applySlotAtmosphere(next);
    waterfront.syncCastForCurrentSlot();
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
    const rivalId = speakerId || 'nico';
    const rivalName = story.getCast(rivalId)?.name || 'Rival';
    worldHud.showToast(`${rivalName} is heading to the #40 Launch Slip!`, 2400);
    waterfront.startDuelSprintToSlip(rivalId, `"Last one to the slip eats wake!"`, () => {
      launchStoryDuelRace(duel);
    });
  },
  onWalkTo(x, z, npcId) {
    const ang = Math.atan2(waterfront.heroX - x, waterfront.heroZ - z);
    waterfront.walkToPoint(x + Math.sin(ang) * 1.5, z + Math.cos(ang) * 1.5, npcId);
  },
  onTeleportTo(x, z) {
    waterfront.teleportHero(x, z);
  },
  onSwitchLocation(loc, spawn) {
    waterfront.setLocation(loc, spawn);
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
  getLocation() {
    return waterfront.getLocation();
  },
  getActiveCast() {
    return waterfront.activeCastList();
  },
  onSelectHeroOutfit(outfit: HeroOutfitId) {
    waterfront.syncHeroOutfit(outfit);
    bayCruise.syncHeroOutfit(outfit);
  },
  onStylePreviewChange(active, pose) {
    waterfront.setStylePreview(active, pose);
    if (active) clearInputs();
  },
  onStyleSpinToggle() {
    return waterfront.toggleStyleSpin();
  },
  onTalkStart(npcId) {
    waterfront.setTalkTarget(npcId);
    clearInputs();
  },
  onTalkEnd() {
    waterfront.setTalkTarget(null);
  },
  onNpcReaction(npcId, kind, bubbleText) {
    waterfront.triggerNpcReaction(npcId, kind, bubbleText);
  },
  onNpcWalkOut(npcId, bubbleText) {
    waterfront.walkOffNpc(npcId, bubbleText);
  },
  onStartHangoutWalk(npcId, bubbleText, morningBeat) {
    waterfront.applySlotAtmosphere(story.state.slot);
    waterfront.startEscortHangout(npcId, bubbleText, () => {
      waterfront.syncCastForCurrentSlot();
      if (morningBeat) {
        worldHud.openCustomBeat(morningBeat);
      }
    });
  },
  onStartDinnerScene(npcId, openingLine) {
    clearInputs();
    waterfront.startDinnerScene(npcId, openingLine, () => {
      worldHud.openDinnerMenu(npcId, openingLine);
    });
  },
  onSeatedToast(bubbleText) {
    waterfront.triggerSeatedToast(bubbleText);
  },
  onEndSeatedScene() {
    waterfront.endSeatedScene();
  },
  onRunHomeAction(action) {
    runHomeAction(action);
  },
  onUpgradeHome() {
    const r = story.upgradeHome();
    waterfront.syncWorldState();
    worldHud.syncTopBar();
    worldHud.showToast(r.msg, 4600);
  },
  onRefreshHomeGuest() {
    waterfront.syncWorldState();
    waterfront.syncCastForCurrentSlot();
    worldHud.syncTopBar();
    const gName = story.state.homeGuestId ? story.getCast(story.state.homeGuestId)?.name || 'Guest' : 'Loft';
    worldHud.showToast(`🚪 ${gName} welcomed upstairs into your ${story.homeTierMeta().name}!`, 3800);
  },
  onBuyPart(idx: number) {
    const r = story.buyPart(idx);
    syncRaceGarage();
    waterfront.syncWorldState();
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
    waterfront.syncWorldState();
    worldHud.syncTopBar();
    return r;
  },
  onInviteCompanion(npcId, boardSkiNow) {
    if (!npcId) {
      waterfront.setCompanion(null);
      return;
    }
    const c = story.getCast(npcId);
    if (boardSkiNow) {
      worldHud.showToast(`Heading to Miami #40 with ${c?.name || npcId}…`, 2400);
      waterfront.boardSkiTogether(npcId, `"Let's go — Miami #40 is ours!"`, pid => enterCruiseMode(pid));
    } else {
      waterfront.setCompanion(npcId, `"Lead the way — I'm right with you."`);
      worldHud.showToast(`${c?.name || npcId} is walking with you · Head to #40 to ride together!`, 3800);
    }
  },
  getCompanionId() {
    return waterfront.getCompanionId();
  },
  onFocusBeatSpeaker(npcId, bubbleText) {
    return waterfront.focusSpeakerForBeat(npcId, bubbleText);
  },
  onSlotChanged(slot: SlotId) {
    waterfront.applySlotAtmosphere(slot);
    waterfront.syncCastForCurrentSlot();
  },
  onTriggerContext(ctx: NearbyContext) {
    if (ctx.kind === 'npc') engageNpc(ctx.id);
    else engageHotspot(ctx.id);
  },
  onObjectiveTap() {
    const obj = story.getObjective();
    const targetLoc = obj.targetLocation || 'basin';
    if (waterfront.getLocation() !== targetLoc) {
      waterfront.setLocation(targetLoc);
      worldHud.syncTopBar();
    }
    if (obj.targetNpcId) {
      const liveNpc = waterfront.activeCastList().find(p => p.cast.id === obj.targetNpcId);
      const tx = liveNpc ? liveNpc.spot.x : obj.targetSpot?.x ?? 0;
      const tz = liveNpc ? liveNpc.spot.z : obj.targetSpot?.z ?? 3;
      const d = Math.hypot(tx - waterfront.heroX, tz - waterfront.heroZ);
      if (d < 3.4) engageNpc(obj.targetNpcId);
      else waterfront.walkToPoint(tx, tz - 1.5, obj.targetNpcId);
    } else if (obj.beatId) {
      worldHud.openStoryBeat(obj.beatId);
    } else if (obj.targetSpot) {
      waterfront.walkToPoint(obj.targetSpot.x, obj.targetSpot.z, undefined, 'launch');
    }
  },
  onOpenReport() {
    openReportOverlay();
  },
});

story.onSceneClose(() => {
  waterfront.applySlotAtmosphere(story.state.slot);
  waterfront.syncCastForCurrentSlot();
  waterfront.syncWorldState();
  worldHud.syncTopBar();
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
    audio.enabled = session.cfg.sound;
    if (audio.enabled) audio.wake();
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
    syncRaceGarage();
    raceOutcomeRecorded = false;
    startFreshRace(undefined, activeStoryDuel?.laps);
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
    const won = session.place() === 1;
    enterWaterfrontMode((won ? duel.winBeatId : duel.loseBeatId) || undefined);
  } else {
    enterWaterfrontMode();
  }
});

function startFreshRace(seed?: number, lapsOverride?: number): void {
  appMode = 'race';
  worldHud.setVisible(false);
  replayPlayer = null;
  showResults = false;
  autoDeltaLast = 0;
  clearInputs();
  session.startCountdown(seed);
  if (typeof lapsOverride === 'number' && lapsOverride >= 1) {
    session.wd.laps = lapsOverride;
  }
  recorder.reset();
  applyCourseScene();
  hud.syncScreens(session, false);
  audio.init();
  audio.wake();
}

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
        waterfront.nudgeStyleSpin(dx * 0.012);
      } else if (wOrbitPtr.moved > 8) {
        waterfront.orbitBy(dx, dy);
      }
    }
    return;
  }

  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, e.clientX);
  if (stick && stick.id === e.pointerId) stick.x = e.clientX;
});

const endPtr = (e: PointerEvent) => {
  if (appMode === 'waterfront') {
    if (wJoyPtr && wJoyPtr.id === e.pointerId) {
      const moved = Math.hypot(wJoyPtr.x - wJoyPtr.x0, wJoyPtr.y - wJoyPtr.y0);
      const sx = wJoyPtr.x0;
      const sy = wJoyPtr.y0;
      wJoyPtr = null;
      worldHud.setJoystick(false);
      // Short tap even in left zone acts as Tap-to-Walk / Tap-to-Talk!
      if (moved < 10 && !worldHud.isOverlayOpen()) {
        const hit = waterfront.handleTap(sx / Math.max(1, width), sy / Math.max(1, height));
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
        const hit = waterfront.handleTap(sx / Math.max(1, width), sy / Math.max(1, height));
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
  if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (!elPinOverlay.hidden) {
      closeReportOverlay();
      return;
    }
    if (appMode === 'cruise') {
      dockFromCruise(waterfront.getLocation());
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
      const ctx = waterfront.getNearbyContext();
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
  enterCruiseMode();
} else {
  enterWaterfrontMode();
  if (bootLocParam === 'sandbar' || bootLocParam === 'stiltsville' || bootLocParam === 'home') {
    waterfront.setLocation(bootLocParam);
    worldHud.syncTopBar();
  }
}

let acc = 0;
let lastTs = performance.now();

function runStep(stepInp: PlayerInput): void {
  const events = session.step(stepInp, STEP);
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
    } else if (ev.kind === 'finish') {
      autoDeltaLast = ev.autoDelta;
      if (!replayPlayer && !raceOutcomeRecorded) {
        raceOutcomeRecorded = true;
        const duel = activeStoryDuel;
        if (!duel) saveCfg(session.cfg);
        const trophyKey = duel
          ? duel.winBeatId === 'open_dawn_win'
            ? 'dawn_duel'
            : duel.siteId
          : session.site.id;
        const res = story.recordRaceResult(ev.place, !!duel, session.site.id, trophyKey, duel?.rivalId);
        if (duel && !duel.winBeatId && duel.stake > 0) {
          if (ev.place === 1) {
            story.state.cash += duel.stake;
            story.state.clout += 350;
            story.pushLog(`Won $${duel.stake.toLocaleString()} side action off ${duel.rivalName}!`);
          } else {
            const loss = Math.min(story.state.cash, Math.round(duel.stake * 0.5));
            story.state.cash -= loss;
            story.pushLog(`Paid $${loss.toLocaleString()} live-chat duel stake to ${duel.rivalName}.`);
          }
          story.save();
        }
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
    const { mx, my } = readWaterfrontMove();
    const res = waterfront.update(dt, mx, my, width, height);
    if (res.arrived) {
      if (res.arrived.kind === 'npc') engageNpc(res.arrived.id);
      else engageHotspot(res.arrived.id);
    }
    renderer.render(waterfront.scene, waterfront.camera);
    lastDraws = renderer.info.render.calls;
    waterfront.drawOverlay(ovCtx, width, height, dpr);
    worldHud.updateFrame(waterfront.currentZoneLabel(), waterfront.getNearbyContext(), fpsAvg, lastDraws);
    return;
  }

  if (appMode === 'cruise') {
    const dt = !elPinOverlay.hidden ? 0 : rawDt;
    let touchL = false;
    let touchR = false;
    for (const x of ptrs.values()) {
      if (x < width * 0.5) touchL = true;
      else touchR = true;
    }
    const brk = keys.brake || (touchL && touchR) ? 1 : 0;
    const steer = brk ? 0 : (keys.right || touchR ? 1 : 0) - (keys.left || touchL ? 1 : 0);
    const thr = brk ? 0 : keys.up || touchL || touchR || cruiseTurboBtnDown || keys.turbo ? 1 : 0.65;
    const turbo = keys.turbo || cruiseTurboBtnDown;

    const info = bayCruise.update(dt, steer, thr, brk, turbo, width, height);
    renderer.render(bayCruise.scene, bayCruise.camera);
    lastDraws = renderer.info.render.calls;
    bayCruise.drawOverlay(ovCtx, width, height, dpr);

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
      showCruiseFlash(`BIG AIR · ${info.stuntBonus.feet} FT · +$${info.stuntBonus.cash}!`, 2600);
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
        hud.showResults(session, autoDeltaLast);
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
    skiYs
  );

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
  location: () => waterfront.getLocation(),
  setLocation(loc, spawn) {
    waterfront.setLocation(loc, spawn);
    worldHud.syncTopBar();
  },
  engageHotspot(id) {
    engageHotspot(id);
  },
  state: () => story.state,
  setSlot(slot) {
    story.setSlot(slot);
    waterfront.applySlotAtmosphere(slot);
    waterfront.syncCastForCurrentSlot();
    worldHud.syncTopBar();
  },
  setOutfit(outfit) {
    story.setHeroOutfit(outfit);
    waterfront.syncHeroOutfit(outfit);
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
    waterfront.teleportHero(x, z, yaw);
  },
  setCameraYaw(yaw, pitch) {
    waterfront.setCameraYaw(yaw, pitch);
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
    waterfront.startDinnerScene(npcId, din.openingLine || `"Cheers to #40!"`, () => {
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
      waterfront.setLocation('home');
      worldHud.syncTopBar();
    }
    return res;
  },
  upgradeHome() {
    story.state.cash = Math.max(6000, story.state.cash);
    const r = story.upgradeHome();
    waterfront.syncWorldState();
    worldHud.syncTopBar();
    return r;
  },
  simRaceResult(place, siteId = 'havasu') {
    story.recordRaceResult(place, false, siteId);
    enterWaterfrontMode();
  },
  perf: () => ({ fps: Math.round(fpsAvg), draws: lastDraws, zone: waterfront.currentZoneLabel() }),
  lodSummary: () => waterfront.lodSummary(),
  cityApi: () => ({ attached: story.attachCityApi(), live: story.isCityApiLive() }),
};

window.__nextCruise = {
  enter() {
    enterCruiseMode();
  },
  setPassenger(id) {
    bayCruise.setPassenger(id);
    renderCruisePassBar();
  },
  setSlot(slot) {
    story.setSlot(slot);
    bayCruise.applySlotAtmosphere(slot);
    elCTimeBtn.textContent = story.slotMeta().short;
  },
  setOutfit(outfit) {
    story.setHeroOutfit(outfit);
    bayCruise.syncHeroOutfit(outfit);
  },
  teleport(x, z, yaw, speedMps = 22, airY = 0) {
    bayCruise.teleportForTest(x, z, yaw, speedMps, airY);
  },
  dock(loc) {
    dockFromCruise(loc);
  },
  state() {
    return {
      mode: appMode,
      x: +bayCruise.skiX.toFixed(2),
      y: +bayCruise.skiY.toFixed(2),
      z: +bayCruise.skiZ.toFixed(2),
      yaw: +bayCruise.skiYaw.toFixed(3),
      passenger: bayCruise.getPassenger(),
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
