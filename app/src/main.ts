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

const SAVE_KEY = 'holeshot.next.cfg1';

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
const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const fog = new THREE.FogExp2(0xd6ecf2, 0.00021);
scene.fog = fog;

// Clean 3-light phone-budget rig (1 sun + 1 hemisphere + 1 subtle rim + PMREM env)
const hemiLight = new THREE.HemisphereLight(0xf2f8ff, 0x3b8ca0, 0.85);
const sunLight = new THREE.DirectionalLight(0xfff4de, 1.55);
const rimLight = new THREE.DirectionalLight(0x9ce2ff, 0.42);
scene.add(hemiLight, sunLight, rimLight);

const session = new RaceSession(loadSavedCfg());
const audio = new RaceAudio();
audio.enabled = session.cfg.sound;
const recorder = new ReplayRecorder();
const ocean = new OceanSystem(scene);
const fleet = new SkiFleetRenderer(scene, renderer);
const course = new CourseRenderer(scene, renderer);
const cam = new RaceCamera();

const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
let width = window.innerWidth;
let height = window.innerHeight;
let dpr = Math.min(window.innerWidth < window.innerHeight ? 2 : 2, window.devicePixelRatio || 1);
let envTex: THREE.Texture | null = null;
let fpsAvg = 60;
let lastDraws = 0;
let showResults = false;
let autoDeltaLast = 0;
let replayPlayer: ReplayPlayer | null = null;

function applyCourseScene(): void {
  const pal = getPalette(session.site.id);
  fog.color.set(pal.hor);
  fog.density = pal.fog;
  renderer.setClearColor(fog.color, 1);

  sunLight.position.set(pal.sun[0], pal.sun[1], pal.sun[2]).normalize();
  sunLight.color.set(pal.sunCol || '#fff4de');
  sunLight.intensity = (pal.sunI ?? 0.65) * 2.25;
  hemiLight.intensity = (pal.hemiI ?? 0.72) * 1.15;
  hemiLight.groundColor.set(pal.shal).lerp(new THREE.Color('#ffffff'), 0.25);
  rimLight.position.set(-sunLight.position.x, 0.48, -sunLight.position.z).normalize();

  if (envTex) envTex.dispose();
  envTex = buildCoastalEnv(renderer, pal);
  scene.environment = envTex;
  fleet.setEnv(envTex);
  course.setEnv(envTex);

  ocean.syncSite(session.wd, pal);
  course.build(session.wd, pal);
  fleet.syncFleet(session.wd);
  cam.snapToPlayer(session);
}

// ---------- Input (Hold sides / Slide / Keyboard) ----------
const keys = { left: false, right: false, brake: false };
const ptrs = new Map<number, number>();
let stick: { id: number; x0: number; x: number } | null = null;
let bothT = 0;
let lastSide = 0;
const inp: PlayerInput = { steer: 0, dig: true, brk: 0 };

function readInput(dt: number): void {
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

function clearInputs(): void {
  ptrs.clear();
  stick = null;
  bothT = 0;
  keys.left = keys.right = keys.brake = false;
  hud.setPads(false, false);
}

// ---------- Spatial Report / Pin Modal ----------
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
    // Render one fresh frame immediately before reading canvas pixels (preserveDrawingBuffer: false)
    renderer.render(scene, cam.camera);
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
  hud.syncScreens(session, false, true);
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
  hud.syncScreens(session, showResults, false);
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
  pinWorld = cam.pickWorld(nx, ny, scene);

  elPinCrosshair.style.left = `${x}px`;
  elPinCrosshair.style.top = `${y}px`;
  elPinCrosshair.hidden = false;
  elPinPrompt.textContent = 'Pin placed — add a quick note & save 30s replay';
  elPinWorldTxt.textContent = pinWorld
    ? `3D (${pinWorld.x.toFixed(0)}, ${pinWorld.y.toFixed(1)}, ${pinWorld.z.toFixed(0)}) · tick ${session.tick}`
    : `Screen (${x}, ${y}) · tick ${session.tick}`;
  elPinPerfTxt.textContent = `${Math.round(fpsAvg)} FPS · ${lastDraws} DRW`;
  elPinDrawer.hidden = false;
});

elPinSubmit.addEventListener('click', async () => {
  if (!pinScreen) return;
  elPinSubmit.disabled = true;
  elPinResult.hidden = false;
  elPinResult.textContent = 'Uploading 30s 120Hz replay clip…';
  const payload = recorder.buildPayload(session, {
    note: elPinNote.value.trim() || `${pinTag} report at ${session.site.name}`,
    tag: pinTag,
    screen: pinScreen,
    world: pinWorld,
    fps: fpsAvg,
    draws: lastDraws,
    thumb: pinThumb,
  });
  const res = await recorder.submit(payload);
  if (res.ok && res.id) {
    elPinResult.textContent = `Saved! Send code: ${res.id} (replay: node tools/next/replay.mjs ${res.id})`;
    try {
      await navigator.clipboard?.writeText(res.id);
    } catch {}
  } else {
    elPinResult.textContent = `Save failed: ${res.error || 'unknown error'}`;
    elPinSubmit.disabled = false;
  }
});

// ---------- HUD Callbacks ----------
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
    startFreshRace();
  },
  onToSetup() {
    replayPlayer = null;
    showResults = false;
    session.paused = false;
    session.mode = 'setup';
    session.buildGrid();
    clearInputs();
    applyCourseScene();
    hud.rebuildSetup(session);
    hud.syncScreens(session, false);
  },
  onOpenReport() {
    openReportOverlay();
  },
});

function startFreshRace(seed?: number): void {
  replayPlayer = null;
  showResults = false;
  autoDeltaLast = 0;
  clearInputs();
  session.startCountdown(seed);
  recorder.reset();
  applyCourseScene();
  hud.syncScreens(session, false);
  audio.init();
  audio.wake();
}

// ---------- Pointer & Keyboard Listeners ----------
glCanvas.addEventListener('pointerdown', e => {
  if (session.paused || session.mode === 'setup' || session.mode === 'done' || !elPinOverlay.hidden) return;
  audio.wake();
  session.registerTap();
  ptrs.set(e.pointerId, e.clientX);
  lastSide = e.clientX < width / 2 ? -1 : 1;
  if (session.cfg.ctrl === 'slide' && !stick) {
    stick = { id: e.pointerId, x0: e.clientX, x: e.clientX };
  }
});

window.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, e.clientX);
  if (stick && stick.id === e.pointerId) stick.x = e.clientX;
});

const endPtr = (e: PointerEvent) => {
  ptrs.delete(e.pointerId);
  if (stick && stick.id === e.pointerId) stick = null;
};
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', endPtr);

window.addEventListener('keydown', e => {
  if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (!elPinOverlay.hidden) closeReportOverlay();
    else if (session.paused) {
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
  else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.brake = false;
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

// ---------- Initial Scene & Main Loop ----------
applyCourseScene();
hud.rebuildSetup(session);
hud.syncScreens(session, false);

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
      saveCfg(session.cfg);
    }
  }
}

function frame(ts: number): void {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.1, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  fpsAvg += (1 / rawDt - fpsAvg) * 0.08;

  if (!session.paused) {
    if (session.mode === 'setup') {
      session.step(inp, rawDt);
    } else {
      acc += rawDt;
      while (acc >= STEP) {
        acc -= STEP;
        const stepInp = replayPlayer ? replayPlayer.sample(session.tick + 1, session) : (readInput(STEP), inp);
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
  cam.update(session, ocean, renderDt, width, height, glCanvas.height, calm);
  const { skiYs, offscreen } = fleet.update(
    session.wd,
    ocean,
    session.clock,
    renderDt,
    cam.cx,
    cam.cz,
    cam.fx,
    cam.fz,
    session.cfg.cam === 'helmet' && (session.mode === 'race' || session.mode === 'count'),
    session.mode === 'setup'
  );
  course.update(session.wd, ocean, session.clock, session.bandT, cam.cx, cam.cz);
  ocean.updateEffects(
    session.wd,
    session.clock,
    renderDt,
    cam.cx,
    cam.cz,
    session.mode === 'race' && session.cfg.aids,
    skiYs
  );

  renderer.render(scene, cam.camera);
  lastDraws = renderer.info.render.calls;
  audio.frame(session.pl, session.mode, session.paused, showResults);
  hud.update(session, cam, fleet, offscreen, width, height, dpr, fpsAvg, lastDraws);
}

requestAnimationFrame(frame);

// ---------- Deterministic Replay & Verification Hook (used by tools/next/replay.mjs) ----------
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
  }
}

window.__nextRace = {
  start(patch) {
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
      world: cam.pickWorld(0.5, 0.5, scene),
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
        cam.update(session, ocean, STEP * 2, width, height, glCanvas.height, calm);
        fleet.update(session.wd, ocean, session.clock, STEP * 2, cam.cx, cam.cz, cam.fx, cam.fz, false, false);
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
        cam.update(session, ocean, STEP * 2, width, height, glCanvas.height, calm);
        fleet.update(session.wd, ocean, session.clock, STEP * 2, cam.cx, cam.cz, cam.fx, cam.fz, false, false);
      }
    }
    session.paused = true;
    cam.update(session, ocean, 0, width, height, glCanvas.height, calm);
    fleet.update(session.wd, ocean, session.clock, 0, cam.cx, cam.cz, cam.fx, cam.fz, false, false);
    course.update(session.wd, ocean, session.clock, session.bandT, cam.cx, cam.cz);
    ocean.updateEffects(session.wd, session.clock, 0, cam.cx, cam.cz, session.mode === 'race' && session.cfg.aids, new Map());
    renderer.render(scene, cam.camera);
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
