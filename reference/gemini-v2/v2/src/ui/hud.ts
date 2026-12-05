import type { ActionKind, ActiveDeal, CamMode, CharacterWardrobe, CourseId, DailyEvent, InputState, MissionState, PlayMode, PodiumSummary, PulseEncounter, SaveState, SceneChoice, StoryScene, TalkCamAngle, WeatherMode, WorldSpot } from "../types";
import { CAST } from "../data/cast";
import { HERO_OUTFITS, SKIS } from "../data/skis";
import {
  formatClock,
  getActiveStoryMission,
  getDailySchedule,
  getDayLabel,
  getMateoPartCap,
  getNextEventStatus,
  getPlayerTourRank,
  getSponsorStipend,
  SKI_PAINTS,
  sortStandings,
  STORY_MISSIONS
} from "../data/campaign";
import { getHotTonightEncounters, getRomanceTier, zoneDisplayLabel } from "../data/pulse";
import type { CharacterActor, CharacterSystem } from "../engine/characters";
import type { JetSkiSystem } from "../engine/jetski";
import type { MiamiWorld } from "../engine/world";
import { cloudStatus, listenMic, micSupported, sendLiveTalk, speakLine, stopSpeech } from "../engine/dialogue";
import { ACCESSORY_DEFS, STYLE_PRESETS, defaultWardrobe } from "../engine/wardrobe";

export interface HudCallbacks {
  onFirstTouch: () => void;
  onRideSki: () => void;
  onStepOff: () => void;
  onToggleCam: () => void;
  onCycleTalkCam: () => TalkCamAngle;
  onInteractNpc: (npc: CharacterActor) => void;
  onOpenDialogue: (npc: CharacterActor) => void;
  onCloseDialogue: () => void;
  onTalkProgress: (npcId: string, sparkDelta: number, action: ActionKind) => void;
  onStartRace: (grudgeRivalId?: string, stake?: number, courseId?: CourseId) => void;
  onStartDrag: (rivalId: string, stake: number) => void;
  onDragTap: () => void;
  onStartCrates: () => void;
  onStartMidnightRun: (stake?: number) => void;
  onStartStoryMission: () => void;
  onStartDailyEvent: (ev: DailyEvent) => void;
  onSkipToNextEvent: () => void;
  onAcceptPulse: (p: PulseEncounter) => void;
  onPrivateDate: (npcId: string, dest: "yacht" | "overlook") => void;
  onEndMission: () => void;
  onSelectSki: (skiId: string) => void;
  onSelectSkiPaint: (paintId: string) => void;
  onUpgradeSki: (part: "engine" | "pump" | "hull") => void;
  onRepairHull: (free?: boolean) => void;
  onSelectOutfit: (outfitId: string) => void;
  onUpdateWardrobe: (charId: string, w: CharacterWardrobe) => void;
  onWorldSpot: (spot: WorldSpot) => void;
  onSetWeather: (w: WeatherMode) => void;
  onToggleRadio: () => void;
  onToggleFollow: (npcId: string | null) => void;
  onTeleportTo: (x: number, z: number, label: string) => void;
  onSetGps: (target: { x: number; z: number; label: string } | null) => void;
  onOrbitDrag: (dx: number, dy: number) => void;
  onTapWorld: (clientX: number, clientY: number) => void;
  onSelectSceneChoice: (scene: StoryScene, choice: SceneChoice) => void;
  onSaveChanged: () => void;
  onSfx: (k: "cash" | "alert" | "ui" | "boost") => void;
  onOpenGenie: () => void;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, fill: string, stroke?: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

export class GtaHud {
  public readonly input: InputState = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    gas: false,
    brake: false,
    boost: false
  };
  public phoneOpen = false;
  public podiumOpen = false;
  public genieOpen = false;
  public playModalOpen = false;
  public diceOpen = false;
  public sceneOpen = false;
  public dialogueNpc: CharacterActor | null = null;

  public get anyModalOpen(): boolean {
    return this.phoneOpen || this.podiumOpen || this.genieOpen || this.playModalOpen || this.diceOpen || this.sceneOpen || !!this.dialogueNpc;
  }

  private readonly cb: HudCallbacks;
  private phoneTab: "today" | "map" | "crew" | "ski" = "today";
  private styleCharId: string | null = null;
  private toastTimer = 0;
  private bannerTimer = 0;
  private alertTimer = 0;
  private pulseTimer = 0;
  private activePulse: PulseEncounter | null = null;
  private pulseOffset = 0;
  private phoneTickCd = 0;
  private dlgBusy = false;
  private deferredInstall: { prompt: () => Promise<void> } | null = null;
  private pendingDeal: ActiveDeal | null = null;
  private dlgErrNote = "";
  private ridePadActive = false;

  // Multi-touch & Auto-Steer tracking
  private stickTouchId: number | null = null;
  private stickOrigin = { x: 0, y: 0 };
  private lookTouchId: number | null = null;
  private lookLast = { x: 0, y: 0 };
  private tapStart: { x: number; y: number; ts: number; id: number } | null = null;
  private autoSteerTouches = new Map<number, "left" | "right">();
  private mouseSteerSide: "left" | "right" | null = null;
  private steerPadLeftDown = false;
  private steerPadRightDown = false;
  private autoBoostBtnDown = false;
  private autoBrakeBtnDown = false;
  private currentMissionKind: MissionState["kind"] = "none";
  private keys = new Set<string>();
  private mouseDrag = false;
  private mouseDownPt = { x: 0, y: 0, ts: 0 };

  // Stiltsville Reef Dice state
  private diceStake = 500;
  private dicePoint: number | null = null;
  private diceBusy = false;

  private radarCanvas = $<HTMLCanvasElement>("radar");
  private radarCtx = this.radarCanvas.getContext("2d")!;

  constructor(cb: HudCallbacks) {
    this.cb = cb;
    this.bindControls();
  }

  public showToast(text: string, sec = 2.8) {
    const el = $<HTMLDivElement>("toast");
    el.textContent = text;
    el.hidden = false;
    this.toastTimer = sec;
  }

  public showBanner(text: string, sec = 2.2) {
    const el = $<HTMLDivElement>("banner");
    el.textContent = text;
    el.hidden = false;
    this.bannerTimer = sec;
  }

  public clearBanner() {
    this.bannerTimer = 0;
    $<HTMLDivElement>("banner").hidden = true;
  }

  public showAlertBanner(fromName: string, text: string, color = "#ffd15c", sec = 5.2) {
    const el = $<HTMLDivElement>("alert-banner");
    $<HTMLDivElement>("alert-dot").style.background = color;
    $<HTMLElement>("alert-from").textContent = `${fromName.toUpperCase()} · TEXT ALERT`;
    $<HTMLElement>("alert-text").textContent = text;
    el.hidden = false;
    this.alertTimer = sec;
  }

  public showPulseInvite(p: PulseEncounter, sec = 22) {
    this.activePulse = p;
    this.pulseTimer = sec;
    this.showAlertBanner(`${p.fromName} · ${p.tag}`, p.dm, p.color, 6.2);
    const chip = $<HTMLButtonElement>("btn-pulse-quick");
    chip.textContent = `🔥 ${p.fromName.toUpperCase()}: ${p.cta}`;
    chip.hidden = false;
  }

  public clearPulseInvite() {
    this.activePulse = null;
    this.pulseTimer = 0;
    $<HTMLButtonElement>("btn-pulse-quick").hidden = true;
  }

  public showPodium(summary: PodiumSummary, save: SaveState) {
    this.podiumOpen = true;
    const ord = summary.rank === 1 ? "1ST PLACE" : summary.rank === 2 ? "2ND PLACE" : summary.rank === 3 ? "3RD PLACE" : `${summary.rank}TH PLACE`;
    $<HTMLDivElement>("pod-kicker").textContent = summary.heatInfo ? `${summary.title} · ${summary.heatInfo}` : summary.title;
    $<HTMLDivElement>("pod-rank").textContent = ord;
    const hsTag = summary.holeshot === "perfect" ? " · ⚡ PERFECT HOLESHOT" : summary.holeshot === "good" ? " · GOOD LAUNCH" : "";
    $<HTMLDivElement>("pod-meta").textContent = `+$${summary.payout.toLocaleString()} · +${summary.pointsEarned} TOUR PTS${hsTag}`;
    const stEl = $<HTMLDivElement>("pod-story");
    if (summary.storyAdvanced) {
      stEl.hidden = false;
      stEl.textContent = `★ ${summary.storyAdvanced}`;
    } else {
      stEl.hidden = true;
    }
    const wrap = $<HTMLDivElement>("pod-standings");
    wrap.innerHTML = "";
    wrap.appendChild(this.buildStandingsTable(save));
    $<HTMLDivElement>("podium-modal").hidden = false;
  }

  public tickTimers(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) $<HTMLDivElement>("toast").hidden = true;
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) $<HTMLDivElement>("banner").hidden = true;
    }
    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) $<HTMLDivElement>("alert-banner").hidden = true;
    }
    if (this.pulseTimer > 0) {
      this.pulseTimer -= dt;
      if (this.pulseTimer <= 0) this.clearPulseInvite();
    }
    // Live-tick Today countdowns once per second while Phone is open
    if (this.phoneOpen && this.phoneTab === "today") {
      this.phoneTickCd += dt;
      if (this.phoneTickCd >= 1.2) {
        this.phoneTickCd = 0;
        this.renderPhoneBody();
      }
    }
    this.syncKeyboardInput();
  }

  private isAutoSteerOnSki(): boolean {
    return this.currentMode === "ski" && (this.currentSave?.controlMode ?? "autosteer") === "autosteer" && this.currentMissionKind !== "drag";
  }

  private syncKeyboardInput() {
    if (this.stickTouchId !== null || this.ridePadActive) return;
    const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
    if (typing || this.anyModalOpen) {
      this.input.moveX = 0;
      this.input.moveY = 0;
      this.input.sprint = false;
      this.input.gas = false;
      this.input.brake = false;
      this.input.boost = false;
      return;
    }

    if (this.isAutoSteerOnSki()) {
      let leftOn = this.steerPadLeftDown || this.keys.has("KeyA") || this.keys.has("ArrowLeft") || this.mouseSteerSide === "left";
      let rightOn = this.steerPadRightDown || this.keys.has("KeyD") || this.keys.has("ArrowRight") || this.mouseSteerSide === "right";
      for (const side of this.autoSteerTouches.values()) {
        if (side === "left") leftOn = true;
        if (side === "right") rightOn = true;
      }
      const bothBrake = leftOn && rightOn;
      this.input.moveX = bothBrake ? 0 : (rightOn ? 1 : 0) - (leftOn ? 1 : 0);
      this.input.moveY = 0;
      // Only set gas=true on active press so 3-2-1 Holeshot gauge stays controllable (autoGas kicks in automatically after GO!)
      const activeTouch = leftOn || rightOn || this.autoBoostBtnDown || this.keys.has("KeyW") || this.keys.has("ArrowUp") || this.keys.has("Space");
      this.input.gas = activeTouch;
      this.input.brake = bothBrake || this.autoBrakeBtnDown || this.keys.has("KeyS") || this.keys.has("ArrowDown");
      this.input.boost = this.autoBoostBtnDown || this.keys.has("Space") || this.keys.has("ShiftLeft");
      return;
    }

    let x = 0, y = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    this.input.moveX = x;
    this.input.moveY = y;
    this.input.sprint = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    this.input.gas = this.keys.has("KeyW") || this.keys.has("ArrowUp");
    this.input.brake = this.keys.has("KeyS") || this.keys.has("ArrowDown");
    this.input.boost = this.keys.has("Space") || this.keys.has("ShiftLeft");
  }

  private bindControls() {
    // Unlock coastal WebAudio transparently on first touch/click anywhere (zero blocking splash!)
    const unlockOnce = () => {
      this.cb.onFirstTouch();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("touchstart", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("touchstart", unlockOnce, { passive: true });

    $<HTMLButtonElement>("btn-ride").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onRideSki();
    });
    $<HTMLButtonElement>("btn-dock").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onStepOff();
    });
    $<HTMLButtonElement>("btn-play-modes").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.openPlayModes();
    });
    $<HTMLButtonElement>("btn-genie").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onOpenGenie();
    });
    $<HTMLButtonElement>("btn-cam").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onToggleCam();
    });
    $<HTMLButtonElement>("btn-phone").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.togglePhone(true);
    });
    $<HTMLButtonElement>("btn-skip-quick").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onSkipToNextEvent();
    });
    $<HTMLButtonElement>("btn-pulse-quick").addEventListener("click", () => {
      if (!this.activePulse) return;
      const p = this.activePulse;
      this.clearPulseInvite();
      this.cb.onSfx("boost");
      this.cb.onAcceptPulse(p);
    });
    $<HTMLButtonElement>("pod-close").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.podiumOpen = false;
      $<HTMLDivElement>("podium-modal").hidden = true;
    });
    $<HTMLButtonElement>("play-close").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.playModalOpen = false;
      $<HTMLDivElement>("play-modal").hidden = true;
    });
    $<HTMLButtonElement>("dice-close").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.diceOpen = false;
      this.dicePoint = null;
      $<HTMLDivElement>("dice-modal").hidden = true;
    });
    $<HTMLButtonElement>("scene-close").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.sceneOpen = false;
      $<HTMLDivElement>("scene-modal").hidden = true;
    });
    $<HTMLButtonElement>("btn-drag-tap").addEventListener("pointerdown", e => {
      e.stopPropagation();
      this.cb.onDragTap();
    });
    $<HTMLButtonElement>("radar-wrap").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.phoneTab = "map";
      this.togglePhone(true);
    });
    $<HTMLButtonElement>("btn-gps-clear").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onSetGps(null);
    });
    $<HTMLButtonElement>("phone-close").addEventListener("click", () => this.togglePhone(false));
    $<HTMLButtonElement>("rh-quit").addEventListener("click", () => this.cb.onEndMission());
    $<HTMLButtonElement>("comp-pill").addEventListener("click", () => this.cb.onToggleFollow(null));
    $<HTMLButtonElement>("dlg-cam").addEventListener("click", () => {
      this.cb.onSfx("ui");
      const ang = this.cb.onCycleTalkCam();
      $<HTMLButtonElement>("dlg-cam").textContent = ang === "ots" ? "OTS" : ang === "twoshot" ? "2-SHOT" : "CLOSE";
    });

    // Rock-solid multi-touch hold binder (tracks active pointerIds via window pointerup/cancel — zero fragile lostpointercapture drops on iOS Safari!)
    const bindHoldBtn = (
      id: string,
      onChange: (down: boolean) => void,
      onPress?: () => void
    ) => {
      const el = $<HTMLButtonElement>(id);
      const activePtrs = new Set<number>();
      const sync = () => onChange(activePtrs.size > 0);
      el.addEventListener("pointerdown", e => {
        e.preventDefault();
        e.stopPropagation();
        const wasDown = activePtrs.size > 0;
        activePtrs.add(e.pointerId);
        sync();
        if (!wasDown) onPress?.();
      });
      const releasePtr = (e: PointerEvent) => {
        if (activePtrs.delete(e.pointerId)) sync();
      };
      window.addEventListener("pointerup", releasePtr);
      window.addEventListener("pointercancel", releasePtr);
      window.addEventListener("blur", () => {
        if (activePtrs.size > 0) {
          activePtrs.clear();
          sync();
        }
      });
    };

    bindHoldBtn("steer-l", down => { this.steerPadLeftDown = down; });
    bindHoldBtn("steer-r", down => { this.steerPadRightDown = down; });

    const autoBst = $<HTMLButtonElement>("btn-auto-boost");
    bindHoldBtn(
      "btn-auto-boost",
      down => {
        this.autoBoostBtnDown = down;
        autoBst.classList.toggle("down", down);
      },
      () => this.cb.onSfx("boost")
    );

    const autoBrk = $<HTMLButtonElement>("btn-auto-brake");
    bindHoldBtn("btn-auto-brake", down => {
      this.autoBrakeBtnDown = down;
      autoBrk.classList.toggle("down", down);
    });

    // Live online/offline connectivity banner
    const syncNet = () => {
      $<HTMLDivElement>("offline-pill").hidden = navigator.onLine;
    };
    window.addEventListener("online", syncNet);
    window.addEventListener("offline", syncNet);
    syncNet();

    // Capture Chromium PWA install prompt if available
    window.addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      this.deferredInstall = e as unknown as { prompt: () => Promise<void> };
    });

    // 4-Tab Phone Bar (Today, Map, Crew, Ski)
    $<HTMLDivElement>("phone-tabs").addEventListener("click", e => {
      const btn = (e.target as HTMLElement).closest("button");
      if (!btn) return;
      const tab = btn.dataset.tab as typeof this.phoneTab;
      if (!tab) return;
      this.phoneTab = tab;
      this.styleCharId = null;
      this.cb.onSfx("ui");
      this.updatePhoneTabActive();
      this.onRefreshPhone?.();
    });

    // Optional Single-Thumb Portrait Ride Pad: hold & drag left/right = carve + auto-gas, up detent = BOOST, down = BRAKE
    const ridePad = $<HTMLDivElement>("ride-pad");
    const rideKnob = $<HTMLDivElement>("ride-knob");
    let ridePtrId: number | null = null;
    const updateRidePad = (clientX: number, clientY: number) => {
      const rect = ridePad.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.36;
      const dx = Math.max(-maxR, Math.min(maxR, clientX - cx));
      const dy = Math.max(-maxR, Math.min(maxR, clientY - cy));
      rideKnob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
      this.input.moveX = dx / maxR;
      const isBoost = dy < -maxR * 0.48;
      const isBrake = dy > maxR * 0.48;
      if (isBoost && !this.input.boost) this.cb.onSfx("boost");
      this.input.boost = isBoost;
      this.input.brake = isBrake;
      this.input.gas = !isBrake;
      ridePad.classList.add("active");
      ridePad.classList.toggle("boost", isBoost);
      ridePad.classList.toggle("brake", isBrake);
      rideKnob.textContent = isBoost ? "BOOST" : isBrake ? "BRAKE" : "GAS";
    };
    const resetRidePad = () => {
      ridePtrId = null;
      this.ridePadActive = false;
      this.input.moveX = 0;
      this.input.gas = false;
      this.input.brake = false;
      this.input.boost = false;
      rideKnob.style.transform = "translate(-50%, -50%)";
      rideKnob.textContent = "HOLD";
      ridePad.classList.remove("active", "boost", "brake");
    };
    ridePad.addEventListener("pointerdown", e => {
      e.preventDefault();
      e.stopPropagation();
      ridePtrId = e.pointerId;
      this.ridePadActive = true;
      try { ridePad.setPointerCapture(e.pointerId); } catch {}
      updateRidePad(e.clientX, e.clientY);
    });
    ridePad.addEventListener("pointermove", e => {
      if (e.pointerId !== ridePtrId) return;
      updateRidePad(e.clientX, e.clientY);
    });
    ridePad.addEventListener("pointerup", e => { if (e.pointerId === ridePtrId) resetRidePad(); });
    ridePad.addEventListener("pointercancel", e => { if (e.pointerId === ridePtrId) resetRidePad(); });

    // Optional Two-Thumb Pedals (multi-touch safe via pointer events)
    const bindPedal = (id: string, prop: "gas" | "brake" | "boost") => {
      const el = $<HTMLButtonElement>(id);
      const set = (down: boolean) => {
        this.input[prop] = down;
        el.classList.toggle("down", down);
        if (down && prop === "boost") this.cb.onSfx("boost");
      };
      el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch {} set(true); });
      el.addEventListener("pointerup", () => set(false));
      el.addEventListener("pointercancel", () => set(false));
    };
    bindPedal("btn-gas", "gas");
    bindPedal("btn-brake", "brake");
    bindPedal("btn-boost", "boost");

    // Full-screen Canvas Multi-Touch (NON-PASSIVE with preventDefault so iOS Safari NEVER hijacks steering or edge-swipes!)
    const gl = $<HTMLCanvasElement>("gl");
    const stickBase = $<HTMLDivElement>("stick-base");
    const stickKnob = $<HTMLDivElement>("stick-knob");

    gl.addEventListener("touchstart", e => {
      if (this.anyModalOpen) return;
      e.preventDefault();
      this.cb.onFirstTouch();
      if (this.currentMode === "ski" && this.currentMissionKind === "drag") {
        this.cb.onDragTap();
        return;
      }
      if (this.isAutoSteerOnSki()) {
        const halfW = window.innerWidth * 0.5;
        for (const t of Array.from(e.changedTouches)) {
          this.autoSteerTouches.set(t.identifier, t.clientX < halfW ? "left" : "right");
        }
        return;
      }
      const midX = window.innerWidth * 0.48;
      for (const t of Array.from(e.changedTouches)) {
        if (this.currentMode === "foot" && !this.tapStart) {
          this.tapStart = { x: t.clientX, y: t.clientY, ts: performance.now(), id: t.identifier };
        }
        if (t.clientX < midX && this.stickTouchId === null) {
          this.stickTouchId = t.identifier;
          this.stickOrigin = { x: t.clientX, y: t.clientY };
          stickBase.style.left = `${t.clientX}px`;
          stickBase.style.top = `${t.clientY}px`;
          stickKnob.style.transform = "translate(-50%, -50%)";
          stickBase.hidden = false;
        } else if (this.lookTouchId === null) {
          this.lookTouchId = t.identifier;
          this.lookLast = { x: t.clientX, y: t.clientY };
        }
      }
    }, { passive: false });

    gl.addEventListener("touchmove", e => {
      if (this.anyModalOpen) return;
      e.preventDefault();
      if (this.isAutoSteerOnSki()) {
        const halfW = window.innerWidth * 0.5;
        for (const t of Array.from(e.changedTouches)) {
          if (this.autoSteerTouches.has(t.identifier)) {
            this.autoSteerTouches.set(t.identifier, t.clientX < halfW ? "left" : "right");
          }
        }
        return;
      }
      for (const t of Array.from(e.changedTouches)) {
        if (this.tapStart && t.identifier === this.tapStart.id) {
          if (Math.hypot(t.clientX - this.tapStart.x, t.clientY - this.tapStart.y) > 12) {
            this.tapStart = null;
          }
        }
        if (t.identifier === this.stickTouchId) {
          const dx = t.clientX - this.stickOrigin.x;
          const dy = t.clientY - this.stickOrigin.y;
          const maxR = 46;
          const dist = Math.hypot(dx, dy);
          const cl = Math.min(maxR, dist);
          const ang = Math.atan2(dy, dx);
          const kx = Math.cos(ang) * cl;
          const ky = Math.sin(ang) * cl;
          stickKnob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
          this.input.moveX = kx / maxR;
          this.input.moveY = ky / maxR;
          this.input.sprint = dist > maxR * 0.88;
        } else if (t.identifier === this.lookTouchId) {
          const dx = t.clientX - this.lookLast.x;
          const dy = t.clientY - this.lookLast.y;
          this.lookLast = { x: t.clientX, y: t.clientY };
          this.cb.onOrbitDrag(dx, dy);
        }
      }
    }, { passive: false });

    const endTouch = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        this.autoSteerTouches.delete(t.identifier);
        if (this.tapStart && t.identifier === this.tapStart.id) {
          const elapsed = performance.now() - this.tapStart.ts;
          const moved = Math.hypot(t.clientX - this.tapStart.x, t.clientY - this.tapStart.y);
          if (elapsed < 280 && moved < 14 && this.currentMode === "foot" && !this.anyModalOpen) {
            this.cb.onTapWorld(t.clientX, t.clientY);
          }
          this.tapStart = null;
        }
        if (t.identifier === this.stickTouchId) {
          this.stickTouchId = null;
          this.input.moveX = 0;
          this.input.moveY = 0;
          this.input.sprint = false;
          stickBase.hidden = true;
        }
        if (t.identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    gl.addEventListener("touchend", endTouch, { passive: false });
    gl.addEventListener("touchcancel", endTouch, { passive: false });

    // Desktop Mouse: Auto-Steer hold on ski, Drag tap in drag mode, Click-to-Walk or Orbit Drag on foot!
    gl.addEventListener("mousedown", e => {
      if (this.anyModalOpen) return;
      if (this.currentMode === "ski" && this.currentMissionKind === "drag") {
        this.cb.onDragTap();
        return;
      }
      if (this.isAutoSteerOnSki()) {
        this.mouseSteerSide = e.clientX < window.innerWidth * 0.5 ? "left" : "right";
        return;
      }
      this.mouseDrag = true;
      this.lookLast = { x: e.clientX, y: e.clientY };
      this.mouseDownPt = { x: e.clientX, y: e.clientY, ts: performance.now() };
    });
    window.addEventListener("mousemove", e => {
      if (this.mouseSteerSide) {
        this.mouseSteerSide = e.clientX < window.innerWidth * 0.5 ? "left" : "right";
        return;
      }
      if (!this.mouseDrag) return;
      const dx = e.clientX - this.lookLast.x;
      const dy = e.clientY - this.lookLast.y;
      this.lookLast = { x: e.clientX, y: e.clientY };
      this.cb.onOrbitDrag(dx, dy);
    });
    window.addEventListener("mouseup", e => {
      this.mouseSteerSide = null;
      if (this.mouseDrag) {
        this.mouseDrag = false;
        const moved = Math.hypot(e.clientX - this.mouseDownPt.x, e.clientY - this.mouseDownPt.y);
        const dtMs = performance.now() - this.mouseDownPt.ts;
        if (moved < 10 && dtMs < 280 && this.currentMode === "foot" && !this.anyModalOpen) {
          this.cb.onTapWorld(e.clientX, e.clientY);
        }
      }
    });

    window.addEventListener("keydown", e => {
      const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
      if (typing) return;
      if (e.code === "Space" && this.currentMode === "ski" && this.currentMissionKind === "drag") {
        e.preventDefault();
        this.cb.onDragTap();
        return;
      }
      this.keys.add(e.code);
      if (e.code === "KeyV") this.cb.onToggleCam();
      if (e.code === "KeyP" || e.code === "Tab") { e.preventDefault(); this.togglePhone(!this.phoneOpen); }
      if (e.code === "Escape") {
        if (this.phoneOpen) this.togglePhone(false);
        else if (this.playModalOpen) { this.playModalOpen = false; $<HTMLDivElement>("play-modal").hidden = true; }
        else if (this.diceOpen) { this.diceOpen = false; this.dicePoint = null; $<HTMLDivElement>("dice-modal").hidden = true; }
        else if (this.sceneOpen) { this.sceneOpen = false; $<HTMLDivElement>("scene-modal").hidden = true; }
        else if (this.dialogueNpc) this.closeDialogue();
      }
    });
    window.addEventListener("keyup", e => this.keys.delete(e.code));

    // Dialogue close & TTS & Mic
    $<HTMLButtonElement>("dlg-close").addEventListener("click", () => this.closeDialogue());
    $<HTMLButtonElement>("dlg-tts").addEventListener("click", () => {
      this.onToggleTts?.();
    });
    const micBtn = $<HTMLButtonElement>("dlg-mic");
    if (!micSupported()) micBtn.hidden = true;
    micBtn.addEventListener("click", () => {
      listenMic(
        txt => {
          $<HTMLInputElement>("dlg-in").value = txt;
          this.submitLiveDialogue(txt);
        },
        active => micBtn.classList.toggle("rec", active)
      );
    });
    $<HTMLFormElement>("dlg-form").addEventListener("submit", e => {
      e.preventDefault();
      const inp = $<HTMLInputElement>("dlg-in");
      const txt = inp.value.trim();
      if (!txt) return;
      inp.value = "";
      this.submitLiveDialogue(txt);
    });
  }

  private onRefreshPhone: (() => void) | null = null;
  private onToggleTts: (() => void) | null = null;
  private currentSave: SaveState | null = null;
  private currentChars: CharacterSystem | null = null;
  private currentWorld: MiamiWorld | null = null;
  private currentSki: JetSkiSystem | null = null;
  private currentGps: { x: number; z: number; label: string } | null = null;
  private currentMode: PlayMode = "foot";

  public syncState(
    save: SaveState,
    mode: PlayMode,
    camMode: CamMode,
    zone: string,
    mission: MissionState,
    nearNpc: CharacterActor | null,
    nearSlip: boolean,
    canDockHere: string | null,
    ski: JetSkiSystem,
    chars: CharacterSystem,
    world: MiamiWorld,
    camYaw: number,
    gps: { x: number; z: number; label: string } | null,
    nearSpot: WorldSpot | null = null,
    storyTarget: { x: number; z: number; label: string } | null = null
  ) {
    this.currentSave = save;
    this.currentChars = chars;
    this.currentWorld = world;
    this.currentSki = ski;
    this.currentGps = gps;
    this.currentMode = mode;
    this.currentMissionKind = mission.kind;

    const weatherLabel: Record<WeatherMode, string> = {
      glass: "GLASS",
      chop: "CHOP",
      squall: "SQUALL",
      neon_night: "NEON"
    };
    const activeStory = getActiveStoryMission(save);
    const nextEv = getNextEventStatus(save.clockHour, save.completedEventsToday);
    const tourRank = getPlayerTourRank(save);

    $<HTMLDivElement>("hud-zone").textContent = zone;
    $<HTMLSpanElement>("hud-rank").textContent = `#${tourRank} PRO`;
    $<HTMLDivElement>("hud-cash").textContent = `$${Math.round(save.cash).toLocaleString()}`;
    $<HTMLDivElement>("hud-clock").textContent = `${getDayLabel(save.day)} · ${formatClock(save.clockHour)}`;
    $<HTMLSpanElement>("hud-next-ev").textContent = nextEv
      ? nextEv.isLive
        ? `${nextEv.event.shortTitle.toUpperCase()} LIVE`
        : `${nextEv.event.shortTitle.toUpperCase()} ${nextEv.countdownLabel}`
      : "OPEN BAY";
    $<HTMLSpanElement>("hud-time").textContent = weatherLabel[save.weather] || save.time.toUpperCase();

    // Unread Text Alert Badge on Phone FAB
    const unreadCnt = save.alerts.filter(a => a.unread).length;
    const badgeEl = $<HTMLSpanElement>("phone-badge");
    badgeEl.hidden = unreadCnt === 0;
    if (unreadCnt > 0) badgeEl.textContent = String(Math.min(9, unreadCnt));

    // GTA Wanted Stars
    const starsEl = $<HTMLDivElement>("hud-stars");
    const sCount = Math.max(0, Math.min(5, Math.ceil(save.heat)));
    starsEl.classList.toggle("hot", mission.spotted || save.heat >= 2);
    starsEl.innerHTML = sCount > 0 ? `<span class="s-on">${"★".repeat(sCount)}</span>${"☆".repeat(5 - sCount)}` : "";

    // Always-On Golden Story Mission Card (hidden only during active events)
    const storyCard = $<HTMLDivElement>("hud-story");
    const inRace = mission.kind === "race" || mission.kind === "grudge";
    const inDrag = mission.kind === "drag";
    const inCrates = mission.kind === "crates";
    const inEvent = mission.kind !== "none";
    $<HTMLDivElement>("hud").classList.toggle("in-event", inEvent);
    if (inRace || inDrag || inCrates) {
      $<HTMLDivElement>("alert-banner").hidden = true;
      $<HTMLDivElement>("toast").hidden = true;
    }
    if (!inEvent) {
      storyCard.hidden = false;
      if (activeStory) {
        $<HTMLDivElement>("hud-story-ch").textContent = `★ CH.${activeStory.chapter} · MISSION ${activeStory.index + 1}/12`;
        $<HTMLDivElement>("hud-story-title").textContent = activeStory.title;
        $<HTMLDivElement>("hud-story-sub").textContent = activeStory.shortObj;
      } else {
        $<HTMLDivElement>("hud-story-ch").textContent = "★ WORLD CHAMPION";
        $<HTMLDivElement>("hud-story-title").textContent = "Miami Pro Tour Crown Secured";
        $<HTMLDivElement>("hud-story-sub").textContent = "Defend your #1 ranking in daily events & grudge races";
      }
    } else {
      storyCard.hidden = true;
    }

    // Mission Objective Pill, Race HUD, Drag Christmas-Tree HUD & Crate Smash HUD
    const objEl = $<HTMLDivElement>("hud-obj");
    const raceHud = $<HTMLDivElement>("race-hud");
    const dragHud = $<HTMLDivElement>("drag-hud");
    const crateHud = $<HTMLDivElement>("crate-hud");
    const apexEl = $<HTMLDivElement>("apex-cue");
    const hsBox = $<HTMLDivElement>("holeshot-box");
    $<HTMLButtonElement>("rh-quit").hidden = !inEvent || this.anyModalOpen;
    $<HTMLButtonElement>("btn-skip-quick").hidden = inEvent || this.anyModalOpen;
    $<HTMLButtonElement>("btn-gps-clear").hidden = !gps || inEvent || this.anyModalOpen;

    dragHud.hidden = !inDrag;
    crateHud.hidden = !inCrates;

    if (inRace) {
      objEl.hidden = mission.stuntGoal <= 0;
      if (mission.stuntGoal > 0) {
        objEl.textContent = `STUNT + SPRINT · Land Big Air stunts ${mission.stuntCount}/${mission.stuntGoal} & finish 1st`;
      }
      raceHud.hidden = false;
      const rank = ski.getRaceRank(world, mission);
      const ord = rank === 1 ? "1ST" : rank === 2 ? "2ND" : rank === 3 ? "3RD" : `${rank}TH`;
      $<HTMLDivElement>("rh-pos").innerHTML = `${ord}<span>/${ski.aiRacers.length + 1}</span>`;
      const heatPrefix = mission.totalHeats > 1 ? `H${mission.heatNum}/${mission.totalHeats} · ` : "";
      $<HTMLDivElement>("rh-lap").textContent = `${heatPrefix}LAP ${Math.min(mission.lap, mission.laps)} / ${mission.laps}`;
      const sec = mission.elapsed;
      const m = Math.floor(sec / 60);
      const rem = (sec % 60).toFixed(1).padStart(4, "0");
      $<HTMLDivElement>("rh-time").textContent = `${m}:${rem}`;

      const splitEl = $<HTMLDivElement>("rh-split");
      if (mission.countdown <= 0 && mission.splitGapText) {
        splitEl.hidden = false;
        splitEl.textContent = mission.splitGapText;
        splitEl.classList.toggle("ahead", mission.splitAhead);
      } else {
        splitEl.hidden = true;
      }

      if (mission.countdown > 0) {
        hsBox.hidden = false;
        $<HTMLDivElement>("hs-fill").style.width = `${Math.round(mission.launchRev * 100)}%`;
      } else {
        hsBox.hidden = true;
      }

      if (mission.countdown <= 0 && mission.apexCallout) {
        apexEl.hidden = false;
        apexEl.textContent = mission.apexCallout;
        apexEl.className = `apex-cue ${mission.apexDir}`;
      } else {
        apexEl.hidden = true;
      }
    } else if (inDrag) {
      raceHud.hidden = true;
      apexEl.hidden = true;
      hsBox.hidden = true;
      objEl.hidden = true;
      const dt = mission.dragTimer;
      $<HTMLDivElement>("dt-stage").classList.toggle("on", mission.dragPhase !== "foul");
      $<HTMLDivElement>("dt-a1").classList.toggle("on", mission.dragPhase === "amber" && dt >= 0.45);
      $<HTMLDivElement>("dt-a2").classList.toggle("on", mission.dragPhase === "amber" && dt >= 0.95);
      $<HTMLDivElement>("dt-a3").classList.toggle("on", mission.dragPhase === "amber" && dt >= 1.45);
      $<HTMLDivElement>("dt-go").classList.toggle("on", mission.dragPhase === "green" || mission.dragPhase === "done");
      $<HTMLDivElement>("dt-foul").classList.toggle("on", mission.dragPhase === "foul");
      $<HTMLDivElement>("drag-title").textContent = mission.title;
      const statusTxt =
        mission.dragPhase === "stage" ? "STAGING ON THE WATER..."
        : mission.dragPhase === "amber" ? "AMBERS FALLING — WAIT FOR GREEN!"
        : mission.dragPhase === "foul" ? "RED LIGHT FOUL! JUMPED EARLY"
        : mission.dragTrimLit ? "⚡ TRIM FLASH! TAP NOW!"
        : mission.dragPhase === "green" ? "FULL THROTTLE! WATCH TRIM LIGHTS"
        : "FINISH LINE CROSSED!";
      $<HTMLDivElement>("drag-status").textContent = statusTxt;
      const youPct = Math.min(100, (mission.dragDist / 305) * 100);
      const rivPct = Math.min(100, (mission.dragRivalDist / 305) * 100);
      $<HTMLDivElement>("drag-you-fill").style.width = `${youPct.toFixed(1)}%`;
      $<HTMLDivElement>("drag-riv-fill").style.width = `${rivPct.toFixed(1)}%`;
      $<HTMLElement>("drag-ft").textContent = `${Math.min(1000, Math.round(mission.dragDist * 3.281))} FT`;
      $<HTMLElement>("drag-riv-lbl").textContent = (mission.rivalId || "RIVAL").toUpperCase().slice(0, 6);
      $<HTMLElement>("drag-rt").textContent = mission.dragReactionMs > 0 ? `${mission.dragReactionMs}ms` : "--";
      for (let i = 1; i <= 3; i++) {
        const dot = $<HTMLSpanElement>(`dt-t${i}`);
        dot.classList.toggle("hit", i <= mission.dragTrimHits);
        dot.classList.toggle("lit", mission.dragTrimLit && i === mission.dragTrimIdx + 1);
      }
      const tapBtn = $<HTMLButtonElement>("btn-drag-tap");
      tapBtn.classList.toggle("hot", mission.dragPhase === "green" && mission.dragReactionMs === 0);
      tapBtn.classList.toggle("trim", mission.dragTrimLit);
      $<HTMLElement>("drag-tap-main").textContent =
        mission.dragPhase === "stage" || mission.dragPhase === "amber" ? "HOLD · WAIT FOR GREEN"
        : mission.dragPhase === "foul" ? "RED LIGHT FOUL · STALLED!"
        : mission.dragTrimLit ? "⚡ TAP TRIM SHIFT!"
        : mission.dragPhase === "green" && mission.dragReactionMs === 0 ? "⚡ LAUNCH NOW!"
        : "FULL BOOST · WATCH TRIM";
      $<HTMLElement>("drag-tap-sub").textContent =
        mission.dragTrimLit ? "+10% TOP SPEED BURST" : "TAP HERE OR SPACEBAR";
    } else if (inCrates) {
      raceHud.hidden = true;
      apexEl.hidden = true;
      hsBox.hidden = true;
      objEl.hidden = true;
      $<HTMLSpanElement>("cr-count").textContent = `📦 ${mission.cratesHit}/${mission.cratesTotal}`;
      $<HTMLSpanElement>("cr-lives").textContent = "❤️".repeat(Math.max(0, mission.crateLives)) + "🖤".repeat(Math.max(0, 3 - mission.crateLives));
      const remS = Math.max(0, Math.ceil(mission.crateTimeLeft));
      $<HTMLSpanElement>("cr-time").textContent = `${Math.floor(remS / 60)}:${String(remS % 60).padStart(2, "0")}`;
      $<HTMLElement>("cr-score").textContent = `${mission.crateScore.toLocaleString()} PTS`;
    } else if (mission.kind === "run") {
      raceHud.hidden = true;
      apexEl.hidden = true;
      hsBox.hidden = true;
      objEl.hidden = false;
      if (mission.dropIdx < mission.totalDrops) {
        objEl.textContent = `MIDNIGHT RUN · Collect drop ${mission.dropIdx + 1}/${mission.totalDrops} ($${mission.stake.toLocaleString()})`;
      } else if (save.heat > 0.2) {
        objEl.textContent = `LOSE PATROL · Cut under Causeway or Stiltsville pilings (${Math.ceil(mission.escapeTimer)}s)`;
      } else {
        objEl.textContent = `RETURN TO BAYFRONT MARINA · Bank $${mission.stake.toLocaleString()}`;
      }
    } else if (mission.kind === "photo_shoot") {
      raceHud.hidden = true;
      apexEl.hidden = true;
      hsBox.hidden = true;
      objEl.hidden = false;
      objEl.textContent = `STAR ISLAND SHOOT · Clear Pink Photo Passes (${mission.photoCount}/${mission.photoGoal})`;
    } else if (mission.kind === "escape") {
      raceHud.hidden = true;
      apexEl.hidden = true;
      hsBox.hidden = true;
      objEl.hidden = false;
      objEl.textContent = mission.spotted
        ? `3★ CHOPPER SWEEP · Race into Stiltsville wooden pilings to break lock!`
        : `STILTSVILLE COVER · Hold cover & shake chopper (${Math.ceil(mission.escapeTimer)}s)`;
    } else {
      raceHud.hidden = true;
      apexEl.hidden = true;
      hsBox.hidden = true;
      objEl.hidden = true;
    }

    // Companion strip (bottom 40% thumb zone)
    const compPill = $<HTMLButtonElement>("comp-pill");
    if (chars.followId && !this.anyModalOpen) {
      const f = chars.npcs.find(n => n.id === chars.followId);
      compPill.hidden = !f;
      if (f) compPill.textContent = mode === "ski" ? `🚤 ${f.def?.name || f.id} ✕` : `${f.def?.name || f.id} ✕`;
    } else {
      compPill.hidden = true;
    }

    // Mode-specific Controls (Default: Auto-Steer Left/Right + Big Boost; Optional: 1-Hand Pad or 2-Thumb Pedals)
    const onSki = mode === "ski";
    const autoMode = onSki && !inDrag && save.controlMode === "autosteer" && !this.anyModalOpen;
    $<HTMLDivElement>("foot-acts").hidden = onSki || this.anyModalOpen;
    $<HTMLDivElement>("ski-acts").hidden = !onSki || this.anyModalOpen;
    $<HTMLDivElement>("ski-hud").hidden = !onSki || this.anyModalOpen;
    $<HTMLButtonElement>("btn-drag-tap").hidden = !inDrag;
    $<HTMLDivElement>("auto-steer-bar").hidden = !onSki || inDrag || save.controlMode !== "autosteer";
    $<HTMLDivElement>("ride-pad").hidden = !onSki || inDrag || save.controlMode !== "onehand";
    $<HTMLDivElement>("ski-pedals").hidden = !onSki || inDrag || save.controlMode !== "pedals";
    $<HTMLButtonElement>("btn-cam").textContent = onSki ? (camMode === "helmet" ? "HELM" : "CHASE") : "CAM";

    // Auto-Steer tactile left/right thumb pads
    const stL = $<HTMLButtonElement>("steer-l");
    const stR = $<HTMLButtonElement>("steer-r");
    stL.hidden = !autoMode;
    stR.hidden = !autoMode;
    if (autoMode) {
      stL.classList.toggle("on", this.input.moveX < -0.15);
      stR.classList.toggle("on", this.input.moveX > 0.15);
      stL.classList.toggle("brk", this.input.brake);
      stR.classList.toggle("brk", this.input.brake);
    }

    if (!onSki) {
      const worldBtn = $<HTMLButtonElement>("btn-world");
      if (nearSpot && !this.anyModalOpen) {
        worldBtn.hidden = false;
        $<HTMLElement>("btn-w-main").textContent = nearSpot.title;
        $<HTMLElement>("btn-w-sub").textContent = nearSpot.sub;
        worldBtn.onclick = () => {
          this.cb.onSfx("ui");
          this.cb.onWorldSpot(nearSpot);
        };
      } else {
        worldBtn.hidden = true;
      }

      const intBtn = $<HTMLButtonElement>("btn-interact");
      if (nearNpc && !this.anyModalOpen) {
        intBtn.hidden = false;
        $<HTMLElement>("btn-int-main").textContent = "TALK";
        $<HTMLElement>("btn-int-sub").textContent = nearNpc.def?.name || nearNpc.id;
        intBtn.onclick = () => {
          this.cb.onSfx("ui");
          this.cb.onInteractNpc(nearNpc);
        };
      } else {
        intBtn.hidden = true;
      }
      $<HTMLButtonElement>("btn-ride").hidden = !nearSlip || this.anyModalOpen;
    } else {
      const mph = Math.round(ski.speed * 2.237);
      $<HTMLElement>("ski-mph").textContent = String(mph);
      const fl = Math.max(0, Math.min(5, mission.flowLevel));
      $<HTMLSpanElement>("ski-flow-stars").textContent = "★".repeat(fl) + "☆".repeat(5 - fl);
      $<HTMLDivElement>("ski-boost-fill").style.width = `${Math.round(ski.boostMeter * 100)}%`;
      $<HTMLDivElement>("ski-slide-fill").style.width = `${Math.round(Math.min(1, mission.slideCharge) * 100)}%`;
      const airEl = $<HTMLDivElement>("ski-air");
      airEl.hidden = ski.airTime < 0.25;
      if (!airEl.hidden) airEl.textContent = `AIR ${ski.airTime.toFixed(1)}s`;

      const dockBtn = $<HTMLButtonElement>("btn-dock");
      dockBtn.hidden = !canDockHere || inRace || inDrag || inCrates;
      if (canDockHere) $<HTMLElement>("btn-dock-sub").textContent = canDockHere;
    }

    // Determine active GPS target
    const px = onSki ? ski.x : chars.player.x;
    const pz = onSki ? ski.z : chars.player.z;
    const fx = onSki ? Math.sin(ski.yaw) : -Math.sin(camYaw);
    const fz = onSki ? Math.cos(ski.yaw) : -Math.cos(camYaw);
    const rx = -fz;
    const rz = fx;

    let activeNav: { x: number; z: number; label: string; isMission: boolean } | null = null;
    if (mission.waypoint) {
      const lbl = inRace
        ? `GATE ${mission.nextGate + 1}/${mission.totalGates}`
        : inCrates
          ? `NEXT CRATE (${mission.cratesHit}/${mission.cratesTotal})`
          : mission.kind === "photo_shoot"
            ? `PHOTO ${mission.photoCount + 1}/${mission.photoGoal}`
            : mission.kind === "escape"
              ? "STILTSVILLE REEF"
              : mission.dropIdx < mission.totalDrops
                ? `DROP ${mission.dropIdx + 1}/${mission.totalDrops}`
                : "MARINA DOCK";
      activeNav = { x: mission.waypoint[0], z: mission.waypoint[1], label: lbl, isMission: true };
    } else if (gps) {
      activeNav = { x: gps.x, z: gps.z, label: gps.label.toUpperCase(), isMission: false };
    } else if (storyTarget) {
      activeNav = { x: storyTarget.x, z: storyTarget.z, label: `★ ${storyTarget.label.toUpperCase()}`, isMission: true };
    }

    const navPill = $<HTMLDivElement>("nav-pill");
    if (activeNav && !this.anyModalOpen && !inRace && !inDrag && !inCrates) {
      const dx = activeNav.x - px;
      const dz = activeNav.z - pz;
      const dist = Math.round(Math.hypot(dx, dz));
      const rightD = dx * rx + dz * rz;
      const fwdD = dx * fx + dz * fz;
      const relDeg = (Math.atan2(rightD, fwdD) * 180) / Math.PI;
      navPill.hidden = false;
      navPill.classList.toggle("race", activeNav.isMission);
      $<HTMLSpanElement>("nav-arrow").style.transform = `rotate(${relDeg.toFixed(1)}deg)`;
      $<HTMLElement>("nav-label").textContent = activeNav.label;
      $<HTMLSpanElement>("nav-dist").textContent = `${dist}m`;
    } else {
      navPill.hidden = true;
    }

    // Rotating Circular GTA Mini-Map Radar
    this.drawRadar(px, pz, fx, fz, rx, rz, onSki, chars, ski, world, activeNav, storyTarget, save);
  }

  private drawRadar(
    px: number,
    pz: number,
    fx: number,
    fz: number,
    rx: number,
    rz: number,
    riding: boolean,
    chars: CharacterSystem,
    ski: JetSkiSystem,
    world: MiamiWorld,
    activeNav: { x: number; z: number; label: string; isMission: boolean } | null,
    storyTarget: { x: number; z: number; label: string } | null,
    save: SaveState
  ) {
    const ctx = this.radarCtx;
    const W = this.radarCanvas.width, H = this.radarCanvas.height;
    const cx = W * 0.5, cy = H * 0.5;
    const scale = riding ? 0.44 : 2.35; // zooms out smoothly when riding open bay!

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#081626";
    ctx.fillRect(0, 0, W, H);

    // Exact camera/ski-aligned projection: straight ahead = UP (-Y), right = RIGHT (+X)
    const toR = (wx: number, wz: number): [number, number] => {
      const dx = wx - px, dz = wz - pz;
      return [cx + (dx * rx + dz * rz) * scale, cy - (dx * fx + dz * fz) * scale];
    };

    // Subtle distance rings
    ctx.strokeStyle = "rgba(53, 226, 245, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, cx * 0.48, 0, Math.PI * 2);
    ctx.stroke();

    // Draw world-aligned rectangles via 4 projected corners (zero mirroring!)
    const drawPolyRect = (x0: number, z0: number, w: number, h: number, fill: string) => {
      const p1 = toR(x0, z0);
      const p2 = toR(x0 + w, z0);
      const p3 = toR(x0 + w, z0 + h);
      const p4 = toR(x0, z0 + h);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.lineTo(p3[0], p3[1]);
      ctx.lineTo(p4[0], p4[1]);
      ctx.closePath();
      ctx.fill();
    };

    // Marina pier footprint
    const pierCol = "rgba(210, 224, 240, 0.28)";
    drawPolyRect(-7, -9.8, 14, 21.6, pierCol);
    drawPolyRect(-15.5, -21.8, 31, 12.6, pierCol);
    drawPolyRect(-15, -9.8, 8.4, 16.4, pierCol);
    drawPolyRect(6.5, -9.8, 7.4, 13, pierCol);

    // Causeway Bridge line
    drawPolyRect(-220, 218, 440, 14, "rgba(180, 195, 210, 0.38)");

    // Sandbar Island
    const [sx, sz] = toR(world.sandbarCenter.x, world.sandbarCenter.y);
    ctx.fillStyle = "rgba(235, 211, 167, 0.55)";
    ctx.beginPath();
    ctx.arc(sx, sz, 20 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Stiltsville Wooden Reef Houses
    const [stx, stz] = toR(world.stiltsvilleCenter.x, world.stiltsvilleCenter.y);
    ctx.fillStyle = "rgba(66, 232, 139, 0.35)";
    ctx.beginPath();
    ctx.arc(stx, stz, 26 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Cape Florida Lighthouse
    const [lx, lz] = toR(world.lighthouseCenter.x, world.lighthouseCenter.y);
    ctx.fillStyle = "rgba(255, 110, 90, 0.72)";
    ctx.beginPath();
    ctx.arc(lx, lz, 7, 0, Math.PI * 2);
    ctx.fill();

    // Cruising Star Island Mega-Yachts
    for (const y of world.cruisingYachts) {
      const [yx, yz] = toR(y.x, y.z);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(yx - 5, yz - 3, 10, 6);
    }

    // Coast Guard Chopper (3+ Stars)
    if (ski.chopper?.group.visible) {
      const [hx, hz] = toR(ski.chopper.x, ski.chopper.z);
      ctx.strokeStyle = "#ff495c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hx, hz, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Docked jet ski blip when on foot
    if (!riding) {
      const [kx, kz] = toR(ski.x, ski.z);
      ctx.fillStyle = "#35e2f5";
      ctx.beginPath();
      ctx.arc(kx, kz, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crew NPC blips
    for (const n of chars.npcs) {
      const [nx, nz] = toR(n.x, n.z);
      ctx.fillStyle = n.def?.color || "#ffffff";
      ctx.beginPath();
      ctx.arc(nx, nz, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // AI Racers
    for (const r of ski.aiRacers) {
      const [ax, az] = toR(r.x, r.z);
      ctx.fillStyle = "#ff5a36";
      ctx.beginPath();
      ctx.arc(ax, az, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flashing Marine Patrol Blips
    for (const p of ski.patrols) {
      const [bx, bz] = toR(p.x, p.z);
      ctx.fillStyle = Math.floor(performance.now() / 220) % 2 === 0 ? "#ff3355" : "#35a8ff";
      ctx.beginPath();
      ctx.arc(bx, bz, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Live Daily Event cyan diamond pins
    for (const st of getDailySchedule(save.clockHour, save.completedEventsToday)) {
      if (!st.isLive) continue;
      const [ex, ez] = toR(st.event.location[0], st.event.location[1]);
      let vx = ex - cx, vz = ez - cy;
      const d = Math.hypot(vx, vz);
      const maxD = cx - 16;
      if (d > maxD) { vx = (vx / d) * maxD; vz = (vz / d) * maxD; }
      ctx.fillStyle = "#35e2f5";
      ctx.beginPath();
      ctx.arc(cx + vx, cy + vz, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Always-On GOLD STAR (★) for Active Main Story Mission (clamped to radar rim if far!)
    if (storyTarget) {
      const [rawX, rawZ] = toR(storyTarget.x, storyTarget.z);
      let vx = rawX - cx, vz = rawZ - cy;
      const d = Math.hypot(vx, vz);
      const maxD = cx - 15;
      if (d > maxD) { vx = (vx / d) * maxD; vz = (vz / d) * maxD; }
      drawStar(ctx, cx + vx, cy + vz, 11.5, 5.2, "#ffd15c", "#07101c");
    }

    // Active Race / Custom Waypoint Ring
    if (activeNav && (!storyTarget || activeNav.x !== storyTarget.x || activeNav.z !== storyTarget.z)) {
      const [rawX, rawZ] = toR(activeNav.x, activeNav.z);
      let vx = rawX - cx, vz = rawZ - cy;
      const d = Math.hypot(vx, vz);
      const maxD = cx - 14;
      if (d > maxD) { vx = (vx / d) * maxD; vz = (vz / d) * maxD; }
      const wx = cx + vx, wz = cy + vz;
      const col = activeNav.isMission ? "#ffd15c" : "#35e2f5";
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, wz, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(wx, wz, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotating North ("N" = Open Bay +Z) indicator on radar rim
    const northR = cx - 13;
    const nX = cx + rz * northR;
    const nY = cy - fz * northR;
    const nEl = document.querySelector(".radar-n") as HTMLElement | null;
    if (nEl) {
      nEl.style.left = `${(nX / W) * 100}%`;
      nEl.style.top = `${(nY / H) * 100}%`;
      nEl.style.transform = "translate(-50%, -50%)";
    }

    // Player Arrow Dead-Center pointing straight UP (forward!)
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 6.5, cy + 7.5);
    ctx.lineTo(cx, cy + 3.5);
    ctx.lineTo(cx - 6.5, cy + 7.5);
    ctx.closePath();
    ctx.fill();
  }

  public openDialogue(npc: CharacterActor, save: SaveState, chars: CharacterSystem) {
    this.dialogueNpc = npc;
    this.currentSave = save;
    this.currentChars = chars;
    this.pendingDeal = save.deals.find(d => d.npcId === npc.id) || null;
    this.dlgErrNote = "";
    this.cb.onOpenDialogue(npc);
    this.renderDialogue([], "");
    const rel = save.rels[npc.id];
    if (!rel?.hist?.length) speakLine(npc.def!, npc.def!.greet, save.ttsOn);
  }

  public closeDialogue() {
    if (!this.dialogueNpc) return;
    stopSpeech();
    this.dialogueNpc = null;
    this.pendingDeal = null;
    this.dlgErrNote = "";
    $<HTMLDivElement>("dlg").hidden = true;
    this.cb.onCloseDialogue();
  }

  private renderDialogue(badges: string[], thinkingLine = "") {
    const npc = this.dialogueNpc;
    const save = this.currentSave;
    const chars = this.currentChars;
    if (!npc || !npc.def || !save || !chars) return;
    const def = npc.def;
    const rel = save.rels[def.id];

    const pic = $<HTMLImageElement>("dlg-pic");
    const snap = chars.ensurePortrait(def.id);
    if (snap) pic.src = snap;
    pic.style.borderColor = def.color;

    $<HTMLElement>("dlg-name").textContent = def.name;
    $<HTMLElement>("dlg-role").textContent = def.role;
    $<HTMLDivElement>("dlg-stats").textContent =
      `Bond ${Math.round(rel.bond)} · Trust ${Math.round(rel.trust)}${def.rom ? ` · ${rel.claim ? "♥ Together" : rel.spark >= 30 ? "♥ High Spark" : "♥ Spark"}` : ""}`;

    const ttsBtn = $<HTMLButtonElement>("dlg-tts");
    ttsBtn.textContent = save.ttsOn ? "🔊" : "🔇";
    ttsBtn.classList.toggle("on", save.ttsOn);
    this.onToggleTts = () => {
      save.ttsOn = !save.ttsOn;
      if (!save.ttsOn) stopSpeech();
      this.cb.onSaveChanged();
      this.renderDialogue(badges, thinkingLine);
    };

    // Scrollable conversation transcript (never overwrites history!)
    const logEl = $<HTMLDivElement>("dlg-log");
    logEl.innerHTML = "";
    const addMsg = (cls: string, txt: string) => {
      const d = document.createElement("div");
      d.className = `dlg-msg ${cls}`;
      d.textContent = txt;
      logEl.appendChild(d);
    };
    if (!rel.hist.length) {
      addMsg("them", def.greet);
    } else {
      for (const h of rel.hist.slice(-8)) {
        addMsg(h.r === "me" ? "me" : "them", h.t);
      }
    }
    if (thinkingLine) {
      addMsg("me", thinkingLine);
      addMsg("them", `${def.name} is thinking...`);
    }
    if (this.dlgErrNote) {
      addMsg("err", this.dlgErrNote);
    }
    logEl.scrollTop = logEl.scrollHeight;

    // Live Mechanical Consequence CTA Bar (wired directly to AI action/actionNote!)
    const dealEl = $<HTMLDivElement>("dlg-deal");
    if (this.pendingDeal) {
      const dl = this.pendingDeal;
      dealEl.hidden = false;
      dealEl.innerHTML = "";
      const sp = document.createElement("span");
      sp.textContent = `★ ${dl.note}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent =
        dl.kind === "grudge_race" || dl.kind === "side_bet" ? `⚡ RACE · $${(dl.stake || 500).toLocaleString()}`
        : dl.kind === "midnight_run" ? `🚤 RUN · $${(dl.stake || 4500).toLocaleString()}`
        : dl.kind === "free_repair" ? "🔧 FREE PATCH"
        : dl.kind === "tune_boost" ? "⚡ TUNE BOOST"
        : dl.kind === "date" || dl.kind === "walk_with_me" ? "♥ ROLL TOGETHER"
        : dl.kind === "stunt_challenge" ? "🚀 STUNT GPS"
        : `★ BANK $${(dl.stake || 850).toLocaleString()}`;
      btn.onclick = () => {
        save.deals = save.deals.filter(x => x.id !== dl.id);
        this.pendingDeal = null;
        this.cb.onSaveChanged();
        this.cb.onSfx("cash");
        if (dl.kind === "grudge_race" || dl.kind === "side_bet") {
          this.closeDialogue();
          this.cb.onStartRace(def.id, dl.stake || 500);
        } else if (dl.kind === "midnight_run") {
          this.closeDialogue();
          this.cb.onStartMidnightRun(dl.stake || 4500);
        } else if (dl.kind === "free_repair") {
          this.cb.onRepairHull(true);
          this.renderDialogue(badges);
        } else if (dl.kind === "tune_boost") {
          save.upgrades.pump = Math.min(5, save.upgrades.pump + 1);
          this.cb.onSaveChanged();
          this.showToast(`Bay 7 Tune Boost applied! Impeller LV ${save.upgrades.pump}`, 2.6);
          this.renderDialogue(badges);
        } else if (dl.kind === "date" || dl.kind === "walk_with_me") {
          this.cb.onToggleFollow(def.id);
          if (dl.kind === "date") this.cb.onSetGps({ x: 148, z: 128, label: "Sandbar Date" });
          this.showToast(`${def.name} is rolling with you!`, 2.6);
          this.closeDialogue();
        } else if (dl.kind === "stunt_challenge") {
          this.cb.onSetGps({ x: 56, z: 112, label: "Stunt Ramp Challenge" });
          this.closeDialogue();
        } else {
          save.cash += dl.stake || 850;
          save.rep += 35;
          this.cb.onSaveChanged();
          this.showToast(`Sponsor deal banked: +$${(dl.stake || 850).toLocaleString()}!`, 2.8);
          this.renderDialogue(badges);
        }
      };
      dealEl.append(sp, btn);
    } else {
      dealEl.hidden = true;
    }

    $<HTMLDivElement>("dlg-badges").innerHTML = badges.map(b => `<span>${b}</span>`).join("");

    // Contextual GTA Action Buttons
    const actEl = $<HTMLDivElement>("dlg-actions");
    actEl.innerHTML = "";
    const addBtn = (label: string, cls: string, fn: () => void) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `dlg-btn ${cls}`;
      b.textContent = label;
      b.onclick = fn;
      actEl.appendChild(b);
    };

    // Story mission direct CTA when speaking with the active chapter lead!
    const activeStory = getActiveStoryMission(save);
    if (activeStory && activeStory.leadNpcId === def.id) {
      addBtn(`★ ${activeStory.title}`, "hot", () => {
        this.closeDialogue();
        this.cb.onStartStoryMission();
      });
    }

    if (def.racer) {
      const grudgeStake = 1500 + Math.round((rel.grudge || 0) * 35);
      addBtn(`⚡ Grudge Race ($${grudgeStake.toLocaleString()})`, "hot", () => {
        this.closeDialogue();
        this.cb.onStartRace(def.id, grudgeStake);
      });
    }
    if (def.id === "boyd" || def.id === "teo") {
      const runStake = def.id === "teo" ? 4800 : 4500;
      addBtn(`🚤 ${def.id === "teo" ? "Shadow" : "Midnight"} Bay Run ($${runStake.toLocaleString()})`, "hot", () => {
        this.closeDialogue();
        this.cb.onStartMidnightRun(runStake);
      });
    }
    if (def.id === "mateo") {
      if (save.hull < 100) {
        const free = rel.bond >= 40 || save.weather === "squall";
        const cost = free ? 0 : Math.max(120, Math.round((100 - save.hull) * 12));
        addBtn(free ? "🔧 Free Storm/Bay Patch" : `🔧 Patch Hull ($${cost})`, "go", () => {
          this.cb.onRepairHull(free);
          this.renderDialogue(badges);
        });
      }
      addBtn("🔧 Open Ski Upgrades", "go", () => {
        this.closeDialogue();
        this.phoneTab = "ski";
        this.togglePhone(true);
      });
    }
    if ((def.id === "vale" || def.id === "quinn") && save.sponsorDayClaimed < save.day) {
      const stipend = getSponsorStipend(save);
      if (stipend > 0) {
        addBtn(`💰 Claim Day ${save.day} Stipend ($${stipend})`, "go", () => {
          save.cash += stipend;
          save.sponsorDayClaimed = save.day;
          this.cb.onSaveChanged();
          this.cb.onSfx("cash");
          this.showToast(`Sponsor stipend banked: +$${stipend.toLocaleString()}!`, 2.6);
          this.renderDialogue(badges);
        });
      }
    }
    if (def.quickPrompts?.length) {
      for (const qp of def.quickPrompts) {
        addBtn(qp.label, qp.style || "rom", () => this.submitLiveDialogue(qp.line));
      }
    } else if (def.rom) {
      const hotLine =
        rel.spark >= 35
          ? "Stop teasing and disappear with me to The Lantern's aft deck before this crowd catches on."
          : "You look dangerously good under these Miami lights tonight. Let me buy the next pour.";
      addBtn(rel.spark >= 35 ? "🔥 Turn Up Heat" : "♥ Flirt", "rom", () => this.submitLiveDialogue(hotLine));
    }
    if (def.rom && (rel.spark >= 20 || def.ex)) {
      const dest: "yacht" | "overlook" = def.zone === "lighthouse" || def.id === "nour" || def.id === "ari" ? "overlook" : "yacht";
      addBtn(dest === "yacht" ? "🥂 Yacht Date" : "🌙 Overlook Date", "rom", () => {
        this.closeDialogue();
        this.cb.onPrivateDate(def.id, dest);
      });
    }
    const following = chars.followId === def.id;
    addBtn(following ? "Part Ways" : "Roll With Me", "go", () => {
      this.cb.onToggleFollow(following ? null : def.id);
      this.showToast(following ? `Parted ways with ${def.name}` : `${def.name} is rolling with you (board ski to ride together!)`);
      this.closeDialogue();
    });
    addBtn("🎨 Style Outfit", "rom", () => {
      this.styleCharId = def.id;
      this.closeDialogue();
      this.phoneTab = "crew";
      this.togglePhone(true);
    });

    $<HTMLDivElement>("dlg").hidden = false;
  }

  private async submitLiveDialogue(playerText: string) {
    const npc = this.dialogueNpc;
    const save = this.currentSave;
    if (!npc || !npc.def || !save || this.dlgBusy) return;
    const def = npc.def;
    this.dlgBusy = true;
    this.dlgErrNote = "";
    this.renderDialogue([], playerText);

    const reply = await sendLiveTalk(def, save, playerText, false);
    this.dlgBusy = false;
    if (!this.dialogueNpc || this.dialogueNpc.id !== def.id) return;

    if (reply.offline) {
      this.dlgErrNote = reply.say;
      this.renderDialogue([]);
      return;
    }

    const rel = save.rels[def.id];
    rel.bond = Math.max(0, Math.min(100, rel.bond + reply.bond));
    rel.trust = Math.max(0, Math.min(100, rel.trust + reply.trust));
    rel.grudge = Math.max(0, Math.min(100, rel.grudge + reply.grudge));
    if (def.rom) {
      rel.spark = Math.max(0, Math.min(100, rel.spark + reply.spark));
      if (rel.spark >= 45) rel.claim = true;
    }
    rel.mood = reply.mood;
    if (reply.note && !rel.mem.includes(reply.note)) rel.mem.push(reply.note);
    rel.hist.push({ r: "me", t: playerText }, { r: "them", t: reply.say });
    if (rel.hist.length > 14) rel.hist = rel.hist.slice(-14);

    // Wire typed ActionKind directly into executable world consequences (strictly speech-synced!)
    const act: ActionKind = reply.action;
    if (act !== "none") {
      const deal: ActiveDeal = {
        id: `${def.id}-${Date.now()}`,
        npcId: def.id,
        npcName: def.name,
        kind: act,
        note: reply.actionTitle || `${def.name}: ${act.replace(/_/g, " ").toUpperCase()}`,
        stake: reply.stake || (act === "midnight_run" ? 4500 : act === "grudge_race" ? 1500 : 500)
      };
      save.deals = [deal, ...save.deals.filter(d => d.npcId !== def.id)].slice(0, 6);
      this.pendingDeal = deal;
    }

    const badges: string[] = [];
    if (reply.bond) badges.push(`${reply.bond > 0 ? "+" : ""}${reply.bond} Bond`);
    if (reply.trust) badges.push(`${reply.trust > 0 ? "+" : ""}${reply.trust} Trust`);
    if (reply.grudge) badges.push(`${reply.grudge > 0 ? "+" : ""}${reply.grudge} Grudge`);
    if (reply.spark) badges.push(`♥ Spark`);
    if (act !== "none") badges.push(`★ ${reply.actionTitle || "Deal Ready"}`);

    npc.greet = 1.4;
    npc.sayTxt = reply.say.slice(0, 96);
    npc.sayT = 4.6;

    this.cb.onTalkProgress(def.id, reply.spark, act);
    this.cb.onSaveChanged();
    this.renderDialogue(badges);
    speakLine(def, reply.say, save.ttsOn);
  }

  public togglePhone(open: boolean) {
    this.phoneOpen = open;
    const sheet = $<HTMLDivElement>("phone");
    sheet.hidden = !open;
    if (open) {
      if (this.currentSave) {
        for (const a of this.currentSave.alerts) a.unread = false;
        this.cb.onSaveChanged();
      }
      this.updatePhoneTabActive();
      this.renderPhoneBody();
      this.onRefreshPhone = () => this.renderPhoneBody();
    }
  }

  private updatePhoneTabActive() {
    $<HTMLDivElement>("phone-tabs").querySelectorAll("button").forEach(b => {
      b.classList.toggle("active", b.dataset.tab === this.phoneTab);
    });
  }

  private buildStandingsTable(save: SaveState): HTMLElement {
    const tbl = document.createElement("table");
    tbl.className = "standings-tbl";
    tbl.innerHTML = `<thead><tr><th>#</th><th>RIDER</th><th>PTS</th><th>W/P</th><th>H2H</th></tr></thead>`;
    const tb = document.createElement("tbody");
    const rows = sortStandings(save.standings);
    rows.forEach((r, idx) => {
      const tr = document.createElement("tr");
      if (r.isPlayer || r.id === "player") tr.className = "me";
      const h2h = r.isPlayer || r.id === "player" ? "—" : `${r.h2hW}-${r.h2hL}`;
      tr.innerHTML = `<td>${idx + 1}</td><td>${r.name} ${r.number}</td><td><b>${r.points}</b></td><td>${r.wins}/${r.podiums}</td><td>${h2h}</td>`;
      tb.appendChild(tr);
    });
    tbl.appendChild(tb);
    return tbl;
  }

  private crewPerkLabel(id: string, save: SaveState): string {
    const rel = save.rels[id];
    if (id === "rory") return "Tour License · Mission Briefs";
    if (id === "mateo") {
      const cap = getMateoPartCap(save);
      return `Bay 7 Parts LV 1–${cap.maxStage}${rel?.bond >= 40 ? " · Free Storm Patch" : ""}`;
    }
    if (id === "nico" || id === "camille") return `Pro Rival · Grudge ${Math.round(rel?.grudge || 0)} (Raises Stakes & Pace)`;
    if (id === "marisa") return "Northwake Factory · $2,800 Stopwatch Trials";
    if (id === "vale" || id === "quinn") return `Sponsor Stipend · $${getSponsorStipend(save)}/day`;
    if (id === "boyd") return "Midnight Runs · Fast Cash vs 3★ Heat";
    if (id === "teo") return "Stiltsville Shadow Runs · $4,800 Envelopes";
    if (id === "marlo") return "The Lantern Ex · Private Yacht & Secret Guest Log";
    if (id === "nour") return "Off-Air Tour Host · Moonlit Overlook Dates";
    if (id === "ari") return "Virginia Key Reef Guard · Slow-Burn Chemistry";
    if (id === "yoyi") return "Hialeah Beatmaker · River Studio & Reef Dice";
    if (id === "sienna" || id === "dalia" || id === "lux" || id === "jali") {
      return rel?.claim ? "♥ Exclusive Romance · Jealousy Active" : "♥ Romance Arc · Yacht & Sandbar Dates";
    }
    return "Sandbar Beach Club · Offshore Guide";
  }

  private renderPhoneBody() {
    const body = $<HTMLDivElement>("phone-body");
    const save = this.currentSave;
    const chars = this.currentChars;
    if (!save || !chars) return;
    body.innerHTML = "";

    $<HTMLSpanElement>("ph-clock").textContent = `${getDayLabel(save.day)} · ${formatClock(save.clockHour)}`;

    // ── TAB 1: TODAY (Active Gold Story Mission, Hot Tonight Live Invites, Genie 4, Schedule, Standings) ──
    if (this.phoneTab === "today") {
      const activeStory = getActiveStoryMission(save);
      this.addPhoneSection(body, activeStory ? `CHAPTER ${activeStory.chapter}: ${activeStory.chapterTitle.toUpperCase()}` : "PRO TOUR CHAMPIONSHIP");

      const storyBox = document.createElement("div");
      storyBox.className = "story-card-ph";
      if (activeStory) {
        storyBox.innerHTML = `
          <div class="story-card-top">
            <span>★ MISSION ${activeStory.index + 1} / ${STORY_MISSIONS.length}</span>
            <span>+$${activeStory.rewardCash.toLocaleString()} · +${activeStory.rewardRep} REP</span>
          </div>
          <b>${activeStory.title}</b>
          <p>${activeStory.brief}</p>
        `;
        const actRow = document.createElement("div");
        actRow.className = "story-card-actions";
        const goBtn = document.createElement("button");
        goBtn.type = "button";
        goBtn.className = "ph-btn-full";
        goBtn.textContent = "★ START / GO TO OBJECTIVE";
        goBtn.onclick = () => {
          this.cb.onSfx("ui");
          this.togglePhone(false);
          this.cb.onStartStoryMission();
        };
        actRow.appendChild(goBtn);
        storyBox.appendChild(actRow);
      } else {
        storyBox.innerHTML = `
          <div class="story-card-top"><span>★ 12 / 12 COMPLETE</span><span>WORLD CHAMPION</span></div>
          <b>Miami Pro Tour Champion</b>
          <p>You defeated Camille under the Neon Harbor lights. Keep defending your #1 Tour Rank in daily events & grudge races!</p>
        `;
      }
      body.appendChild(storyBox);

      // 🔥 HOT TONIGHT: 3 Rotating Spontaneous Alluring Encounters & Side-Hustles
      const hotList = getHotTonightEncounters(save, this.pulseOffset);
      this.addPhoneSection(body, "🔥 HOT TONIGHT · LIVE MIAMI INVITES");
      for (const p of hotList) {
        const card = document.createElement("div");
        card.className = "hot-pulse-card";
        const pic = chars.portraits.get(p.fromId);
        card.innerHTML = `
          <div class="hot-pulse-top">
            <div class="hot-pulse-who">
              ${pic ? `<img src="${pic}" alt="">` : ""}
              <b>${p.fromName} · ${p.title}</b>
            </div>
            <span class="hot-pulse-tag">${p.tag}</span>
          </div>
          <p class="hot-pulse-dm">"${p.dm}"</p>
        `;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hot-pulse-btn";
        btn.textContent = `⚡ ${p.cta}`;
        btn.onclick = () => {
          this.cb.onSfx("boost");
          this.togglePhone(false);
          this.pulseOffset++;
          this.cb.onAcceptPulse(p);
        };
        card.appendChild(btn);
        body.appendChild(card);
      }

      // Genie 4 Live World Mode 1-tap card
      const genieCard = document.createElement("div");
      genieCard.className = "ph-genie-card";
      genieCard.innerHTML = `
        <div class="ph-genie-top">
          <span>✨ GENIE 4 LIVE WORLD</span>
          <span>24 FPS · 48 kHz FOLEY</span>
        </div>
        <b>Step Inside Photorealistic Miami</b>
        <p>Stream a live steerable Biscayne Bay jet ski run, marina sunset walk, or Stiltsville reef world—seeded from your current 3D view.</p>
      `;
      const gBtn = document.createElement("button");
      gBtn.type = "button";
      gBtn.className = "ph-genie-btn";
      gBtn.textContent = "✨ OPEN GENIE 4 LIVE MODE";
      gBtn.onclick = () => {
        this.cb.onSfx("ui");
        this.togglePhone(false);
        this.cb.onOpenGenie();
      };
      genieCard.appendChild(gBtn);
      body.appendChild(genieCard);

      // 1-Tap Skip to Next Event + Live Daily Schedule Countdowns
      const nextEv = getNextEventStatus(save.clockHour, save.completedEventsToday);
      this.addPhoneSection(body, `TODAY'S MIAMI SCHEDULE · ${formatClock(save.clockHour)}`);

      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "ph-btn-skip";
      skipBtn.textContent = nextEv.isLive
        ? `⚡ JOIN LIVE: ${nextEv.event.shortTitle.toUpperCase()} NOW`
        : `⏭ SKIP TO NEXT EVENT · ${nextEv.event.shortTitle.toUpperCase()} (${nextEv.countdownLabel})`;
      skipBtn.onclick = () => {
        this.cb.onSfx("ui");
        if (nextEv.isLive) {
          this.togglePhone(false);
          this.cb.onStartDailyEvent(nextEv.event);
        } else {
          this.cb.onSkipToNextEvent();
          this.renderPhoneBody();
        }
      };
      body.appendChild(skipBtn);

      for (const st of getDailySchedule(save.clockHour, save.completedEventsToday)) {
        const ev = st.event;
        const label = `${formatClock(ev.hour)} · ${ev.title}`;
        const sub = `${ev.rewardText} · Hosted by ${ev.hostName} · ${st.countdownLabel}`;
        this.addPhoneCard(
          body,
          "",
          label,
          sub,
          st.done ? "DONE" : st.isLive ? "JOIN" : st.countdownLabel,
          st.done ? "ph-go" : st.isLive ? "ph-go hot" : "ph-go on",
          () => {
            if (st.done) return;
            this.togglePhone(false);
            this.cb.onStartDailyEvent(ev);
          }
        );
      }

      // Live 8-Rider Pro Tour Championship Standings
      this.addPhoneSection(body, `PRO TOUR STANDINGS (RANK #${getPlayerTourRank(save)} OF 8)`);
      body.appendChild(this.buildStandingsTable(save));

      // Negotiated AI Deals
      if (save.deals.length) {
        this.addPhoneSection(body, `NEGOTIATED DEALS (${save.deals.length})`);
        for (const dl of save.deals) {
          this.addPhoneCard(body, "", `${dl.npcName} · ${dl.kind.replace(/_/g, " ").toUpperCase()}`, dl.note, "GO", "ph-go hot", () => {
            save.deals = save.deals.filter(x => x.id !== dl.id);
            this.cb.onSaveChanged();
            this.togglePhone(false);
            if (dl.kind === "grudge_race" || dl.kind === "side_bet") this.cb.onStartRace(dl.npcId, dl.stake || 500);
            else if (dl.kind === "midnight_run") this.cb.onStartMidnightRun(dl.stake || 4500);
            else if (dl.kind === "free_repair") this.cb.onRepairHull(true);
            else if (dl.kind === "stunt_challenge") this.cb.onSetGps({ x: 56, z: 112, label: "Stunt Challenge" });
            else {
              const npc = chars.npcs.find(n => n.id === dl.npcId);
              if (npc) this.cb.onTeleportTo(npc.x, npc.z + 2.1, dl.npcName);
            }
          });
        }
      }

      // Compact Quick Controls, Weather & Audio Strip
      this.addPhoneSection(body, "QUICK SETTINGS & WEATHER");
      const wGrid = document.createElement("div");
      wGrid.className = "ph-grid";
      const weathers: { id: WeatherMode; label: string }[] = [
        { id: "glass", label: "☀️ Glass" },
        { id: "chop", label: "🌇 Chop" },
        { id: "squall", label: "⛈️ Squall" },
        { id: "neon_night", label: "🌃 Neon" }
      ];
      for (const wm of weathers) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `ph-tile ${save.weather === wm.id ? "on" : ""}`;
        b.textContent = wm.label;
        b.onclick = () => {
          this.cb.onSetWeather(wm.id);
          this.renderPhoneBody();
        };
        wGrid.appendChild(b);
      }
      body.appendChild(wGrid);

      const utilGrid = document.createElement("div");
      utilGrid.className = "ph-grid";
      const addUtil = (txt: string, on: boolean, fn: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `ph-tile ${on ? "on" : ""}`;
        b.textContent = txt;
        b.onclick = () => { this.cb.onSfx("ui"); fn(); this.renderPhoneBody(); };
        utilGrid.appendChild(b);
      };
      const ctrlLabel =
        save.controlMode === "autosteer" ? "⚡ Auto-Steer"
        : save.controlMode === "onehand" ? "🕹 1-Hand Pad"
        : "🦶 2-Thumb Pedals";
      addUtil(ctrlLabel, true, () => {
        save.controlMode =
          save.controlMode === "autosteer" ? "onehand"
          : save.controlMode === "onehand" ? "pedals"
          : "autosteer";
        this.cb.onSaveChanged();
      });
      addUtil(save.riderAids ? "🎯 Rider Aids ON" : "🎯 Rider Aids OFF", save.riderAids, () => {
        save.riderAids = !save.riderAids;
        this.cb.onSaveChanged();
        this.showToast(save.riderAids ? "Rider Aids ON — lane assist + auto-rescue active" : "Rider Aids OFF — full manual steering", 2.0);
      });
      addUtil(save.radioOn ? "📻 Radio ON" : "📻 Radio OFF", save.radioOn, () => this.cb.onToggleRadio());
      addUtil(save.ttsOn ? "🔊 Voice ON" : "🔇 Voice OFF", save.ttsOn, () => {
        save.ttsOn = !save.ttsOn;
        this.cb.onSaveChanged();
      });
      const syncBtn = document.createElement("button");
      syncBtn.type = "button";
      syncBtn.className = `ph-tile ${cloudStatus === "synced" ? "on" : ""}`;
      syncBtn.style.gridColumn = "span 2";
      syncBtn.textContent = `☁️ Cloud Sync: ${cloudStatus.toUpperCase()}`;
      syncBtn.onclick = () => {
        this.cb.onSfx("ui");
        this.cb.onSaveChanged();
        this.showToast("Cloud career synced!", 1.8);
        this.renderPhoneBody();
      };
      utilGrid.appendChild(syncBtn);
      body.appendChild(utilGrid);

    // ── TAB 2: MAP (Bay GPS + Gold Story Pin + Live Event Pins + Fast Travel) ──
    } else if (this.phoneTab === "map") {
      this.addPhoneSection(body, "BISCAYNE BAY GPS · ★ GOLD STORY + LIVE EVENTS");
      const wrap = document.createElement("div");
      wrap.className = "map-card";
      const cv = document.createElement("canvas");
      cv.className = "map-canvas";
      cv.width = 640;
      cv.height = 440;
      wrap.appendChild(cv);
      body.appendChild(wrap);
      this.drawFullMap(cv);

      const activeStory = getActiveStoryMission(save);
      if (activeStory) {
        this.addPhoneCard(
          body,
          "",
          `★ ${activeStory.title}`,
          activeStory.shortObj,
          "GO NOW",
          "ph-go hot",
          () => {
            this.togglePhone(false);
            this.cb.onStartStoryMission();
          }
        );
      }

      const landmarks: { label: string; sub: string; x: number; z: number; fastTravel?: boolean }[] = [
        { label: "Bayfront Marina & Velvet VIP", sub: "Walkable · Rory, Mateo, Vale, Marisa, Nour, Yoyi & VIP Champagne", x: 0, z: 6.2, fastTravel: true },
        { label: "The Lantern Mega-Yacht (Star Island)", sub: "Walkable Yacht · Marlo (Your Ex), Steaming Jacuzzi & Onyx Bar", x: 86, z: 141.5, fastTravel: true },
        { label: "Sandbar Beach & Tiki Club", sub: "Walkable Island · Hap, Sunset Bonfire & Tiki Rum Bar", x: 148, z: 134, fastTravel: true },
        { label: "Stiltsville Velvet Reef Deck", sub: "Walkable Boardwalk · Teo, High-Stakes Dice & 3 Hidden Caches", x: -155, z: 166.8, fastTravel: true },
        { label: "Cape Florida Lighthouse Overlook", sub: "Walkable Pier · Ari, Moonlit Miami Skyline Bench & Reef Lab", x: 175, z: 243.5, fastTravel: true },
        { label: "Venetian Causeway Bridge", sub: "Water Route · Cut under pylons to break Coast Chopper & Patrol", x: 0, z: 225 }
      ];
      this.addPhoneSection(body, "5 WALKABLE DESTINATIONS & BAY GPS");
      for (const lm of landmarks) {
        const isPinned = this.currentGps?.label === lm.label;
        this.addPhoneCard(
          body,
          "",
          lm.label,
          lm.sub,
          lm.fastTravel ? "TRAVEL" : isPinned ? "CLEAR" : "PIN GPS",
          lm.fastTravel ? "ph-go" : isPinned ? "ph-go on" : "ph-go",
          () => {
            this.togglePhone(false);
            if (lm.fastTravel) this.cb.onTeleportTo(lm.x, lm.z, lm.label);
            else this.cb.onSetGps(isPinned ? null : { x: lm.x, z: lm.z, label: lm.label });
          }
        );
      }

    // ── TAB 3: CREW (Relationships, Chemistry Tiers, Rivalries, Text Alerts & Inline Style Studio) ──
    } else if (this.phoneTab === "crew") {
      if (this.styleCharId) {
        this.renderInlineStyleStudio(body, save, chars);
        return;
      }

      if (save.alerts.length) {
        this.addPhoneSection(body, `RECENT TEXT ALERTS (${save.alerts.length})`);
        for (const al of save.alerts.slice(0, 3)) {
          this.addPhoneCard(
            body,
            chars.portraits.get(al.fromId) || "",
            `${al.fromName} · ${al.timeStr}`,
            al.text,
            "MEET",
            "ph-go",
            () => {
              this.togglePhone(false);
              const npc = chars.npcs.find(n => n.id === al.fromId);
              const def = CAST.find(c => c.id === al.fromId);
              const tx = npc ? npc.x : def?.home[0] || 0;
              const tz = npc ? npc.z : def?.home[1] || 0;
              this.cb.onTeleportTo(tx, tz + 2.1, al.fromName);
            }
          );
        }
      }

      this.addPhoneSection(body, `MIAMI CAST · CHEMISTRY, RIVALS & PERKS (${CAST.length})`);
      for (const def of CAST) {
        const rel = save.rels[def.id] || { bond: 20, trust: 20, spark: 0, grudge: 0, mood: "flat", claim: false, mem: [], hist: [] };
        const pic = chars.portraits.get(def.id);
        const tier = getRomanceTier(rel, { rom: def.rom, ex: def.ex, racer: def.racer });
        const loc = zoneDisplayLabel(def.zone);
        const row = document.createElement("div");
        row.className = "ph-card";
        if (pic) {
          const img = document.createElement("img");
          img.src = pic;
          row.appendChild(img);
        }
        const info = document.createElement("div");
        info.className = "ph-info";
        const statsStr = `Bond ${Math.round(rel.bond)} · Trust ${Math.round(rel.trust)}${def.racer ? ` · Grudge ${Math.round(rel.grudge)}` : ""}${def.rom ? ` · ♥ ${Math.round(rel.spark)}` : ""}`;
        info.innerHTML = `
          <b>${def.name} · ${def.role}</b>
          <span>${statsStr}</span>
          <div class="crew-meta-row">
            <span class="chem-badge" style="color:${tier.color}">${tier.label}</span>
            <span class="loc-badge">📍 ${loc}</span>
          </div>
          <div class="perk-pill">${this.crewPerkLabel(def.id, save)}</div>
        `;
        row.appendChild(info);

        const btns = document.createElement("div");
        btns.className = "ph-btns";
        const styleB = document.createElement("button");
        styleB.type = "button";
        styleB.className = "ph-go";
        styleB.textContent = "STYLE";
        styleB.onclick = () => {
          this.cb.onSfx("ui");
          this.styleCharId = def.id;
          this.renderPhoneBody();
        };
        const meetB = document.createElement("button");
        meetB.type = "button";
        meetB.className = def.rom || def.racer ? "ph-go hot" : "ph-go";
        meetB.textContent = "MEET";
        meetB.onclick = () => {
          this.cb.onSfx("ui");
          this.togglePhone(false);
          const npc = chars.npcs.find(n => n.id === def.id);
          const tx = npc ? npc.x : def.home[0];
          const tz = npc ? npc.z : def.home[1];
          this.cb.onTeleportTo(tx, tz + 2.1, def.name);
        };
        btns.append(styleB, meetB);
        row.appendChild(btns);
        body.appendChild(row);
      }

    // ── TAB 4: SKI (Hull, Mateo Trust Stage 1–5 Upgrades, Livery/Paint, 7 Skis, Bay 7 View) ──
    } else if (this.phoneTab === "ski") {
      this.addPhoneSection(body, "BAY 7 HULL & QUICK VIEW");
      const hullPct = Math.round(save.hull);
      const freeFix = (save.rels["mateo"]?.bond || 0) >= 40 || save.weather === "squall";
      const fixCost = freeFix ? 0 : Math.max(120, Math.round((100 - hullPct) * 12));
      this.addPhoneCard(
        body,
        "",
        `Hull Integrity · ${hullPct}%`,
        hullPct >= 100
          ? "Mint gelcoat · Full top speed"
          : freeFix
            ? "Mateo comps your emergency/bond patch (FREE)"
            : `Bay 7 patch: $${fixCost.toLocaleString()} (Free at Mateo Bond 40)`,
        hullPct >= 100 ? "MINT" : freeFix ? "FREE" : `$${fixCost}`,
        hullPct >= 100 ? "ph-go on" : "ph-go hot",
        () => {
          if (hullPct >= 100) return;
          this.cb.onRepairHull(freeFix);
          this.renderPhoneBody();
        }
      );
      this.addPhoneCard(
        body,
        "",
        "Bay 7 Paddock Garage",
        "Jump straight to Mateo's wrench bay & your launch slip",
        "BAY 7",
        "ph-go",
        () => {
          this.togglePhone(false);
          this.cb.onTeleportTo(-3.2, -5.8, "Bay 7 Garage");
        }
      );

      const cap = getMateoPartCap(save);
      this.addPhoneSection(body, `PERFORMANCE TUNING · ${cap.nextHint.toUpperCase()}`);
      const parts: { key: "engine" | "pump" | "hull"; label: string }[] = [
        { key: "engine", label: "Supercharger / Top Speed" },
        { key: "pump", label: "Impeller Pump / Holeshot" },
        { key: "hull", label: "Carbon Sponsons / Carve" }
      ];
      for (const pt of parts) {
        const lv = save.upgrades[pt.key];
        const locked = lv >= cap.maxStage && lv < 5;
        const cost = 1400 + lv * 1200;
        this.addPhoneCard(
          body,
          "",
          `${pt.label} · LV ${lv}/5`,
          lv >= 5
            ? "CHAMPIONSHIP SPEC MAXED"
            : locked
              ? `Locked — ${cap.nextHint}`
              : `Stage ${lv + 1}: $${cost.toLocaleString()}`,
          lv >= 5 ? "MAX" : locked ? "LOCKED" : "TUNE",
          lv >= 5 ? "ph-go on" : locked ? "ph-go" : "ph-go hot",
          () => {
            if (lv >= 5) return;
            this.cb.onUpgradeSki(pt.key);
            this.renderPhoneBody();
          }
        );
      }

      this.addPhoneSection(body, "HULL LIVERY & PAINT");
      const paintRow = document.createElement("div");
      paintRow.className = "paint-row";
      for (const sw of SKI_PAINTS) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `paint-chip ${save.skiPaint === sw.id ? "on" : ""}`;
        b.innerHTML = `<span class="paint-dot" style="background:${sw.hex}"></span><span>${sw.name}</span>`;
        b.onclick = () => {
          this.cb.onSfx("ui");
          this.cb.onSelectSkiPaint(sw.id);
          this.renderPhoneBody();
        };
        paintRow.appendChild(b);
      }
      body.appendChild(paintRow);

      this.addPhoneSection(body, "7 REAL 3D JET SKIS");
      for (const s of SKIS) {
        const owned = save.ownedSkis.includes(s.id);
        const equipped = save.skiId === s.id;
        this.addPhoneCard(
          body,
          "",
          s.name,
          `${s.tagline} · ${Math.round(s.topSpeed * 2.237)} MPH`,
          equipped ? "ACTIVE" : owned ? "EQUIP" : `$${s.price.toLocaleString()}`,
          equipped ? "ph-go on" : owned ? "ph-go" : "ph-go hot",
          () => {
            this.cb.onSelectSki(s.id);
            this.renderPhoneBody();
          }
        );
      }

      this.addPhoneSection(body, "RIDER OUTFITS (6 RIGS)");
      const grid = document.createElement("div");
      grid.className = "ph-grid";
      for (const o of HERO_OUTFITS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `ph-tile ${save.outfitId === o.id ? "on" : ""}`;
        btn.textContent = o.name;
        btn.onclick = () => {
          this.cb.onSelectOutfit(o.id);
          this.renderPhoneBody();
        };
        grid.appendChild(btn);
      }
      body.appendChild(grid);
    }
  }

  private renderInlineStyleStudio(body: HTMLElement, save: SaveState, chars: CharacterSystem) {
    const cid = this.styleCharId || "camille";
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "ph-btn-skip";
    backBtn.textContent = "← BACK TO MIAMI CREW";
    backBtn.onclick = () => {
      this.cb.onSfx("ui");
      this.styleCharId = null;
      this.renderPhoneBody();
    };
    body.appendChild(backBtn);

    const targets: { id: string; name: string }[] = [
      { id: "player", name: "You" },
      ...CAST.map(c => ({ id: c.id, name: c.name }))
    ];
    const targetName = targets.find(t => t.id === cid)?.name || cid;
    const curW: CharacterWardrobe = save.wardrobe[cid]
      ? {
          preset: save.wardrobe[cid].preset,
          accessories: [...(save.wardrobe[cid].accessories || [])],
          hiddenMeshes: [...(save.wardrobe[cid].hiddenMeshes || [])]
        }
      : defaultWardrobe();

    const applyNew = (next: CharacterWardrobe) => {
      this.cb.onUpdateWardrobe(cid, next);
      this.renderPhoneBody();
    };

    this.addPhoneSection(body, `${targetName.toUpperCase()} · OUTFIT RE-DYE`);
    const sGrid = document.createElement("div");
    sGrid.className = "swatch-grid";
    for (const p of STYLE_PRESETS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `swatch-btn ${curW.preset === p.id ? "on" : ""}`;
      b.innerHTML = `<span class="swatch-dot" style="background:${p.swatch}"></span><span>${p.name}</span>`;
      b.onclick = () => {
        this.cb.onSfx("ui");
        applyNew({ ...curW, preset: p.id });
      };
      sGrid.appendChild(b);
    }
    body.appendChild(sGrid);

    this.addPhoneSection(body, "3D LUXURY ACCESSORIES");
    const aGrid = document.createElement("div");
    aGrid.className = "acc-grid";
    for (const a of ACCESSORY_DEFS) {
      const on = curW.accessories.includes(a.id);
      const b = document.createElement("button");
      b.type = "button";
      b.className = `acc-chip ${on ? "on" : ""}`;
      b.textContent = `${a.icon} ${a.name}`;
      b.onclick = () => {
        this.cb.onSfx("ui");
        const nextAcc = on ? curW.accessories.filter(x => x !== a.id) : [...curW.accessories, a.id];
        applyNew({ ...curW, accessories: nextAcc });
      };
      aGrid.appendChild(b);
    }
    body.appendChild(aGrid);

    const modMeshes = chars.getModularGarments(cid);
    if (modMeshes.length) {
      this.addPhoneSection(body, "MODULAR GARMENT LAYERS");
      const mGrid = document.createElement("div");
      mGrid.className = "acc-grid";
      for (const mn of modMeshes) {
        const visible = !curW.hiddenMeshes.includes(mn);
        const b = document.createElement("button");
        b.type = "button";
        b.className = `acc-chip ${visible ? "on" : ""}`;
        b.textContent = `${visible ? "✓" : "✕"} ${mn.replace(/_/g, " ")}`;
        b.onclick = () => {
          this.cb.onSfx("ui");
          const nextH = visible ? [...curW.hiddenMeshes, mn] : curW.hiddenMeshes.filter(x => x !== mn);
          applyNew({ ...curW, hiddenMeshes: nextH });
        };
        mGrid.appendChild(b);
      }
      body.appendChild(mGrid);
    }
  }

  private addPhoneSection(parent: HTMLElement, title: string) {
    const el = document.createElement("div");
    el.className = "ph-sec";
    el.textContent = title;
    parent.appendChild(el);
  }

  private addPhoneCard(
    parent: HTMLElement,
    imgSrc: string,
    title: string,
    sub: string,
    btnText: string,
    btnCls: string,
    onClick: () => void
  ) {
    const row = document.createElement("div");
    row.className = "ph-card";
    if (imgSrc) {
      const img = document.createElement("img");
      img.src = imgSrc;
      row.appendChild(img);
    }
    const info = document.createElement("div");
    info.className = "ph-info";
    info.innerHTML = `<b>${title}</b><span>${sub}</span>`;
    row.appendChild(info);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = btnCls;
    btn.textContent = btnText;
    btn.onclick = () => {
      this.cb.onSfx("ui");
      onClick();
    };
    row.appendChild(btn);
    parent.appendChild(row);
  }

  private drawFullMap(cv: HTMLCanvasElement) {
    const ctx = cv.getContext("2d");
    const world = this.currentWorld;
    const ski = this.currentSki;
    const chars = this.currentChars;
    const save = this.currentSave;
    if (!ctx || !world || !ski || !chars || !save) return;

    const W = cv.width, H = cv.height;
    ctx.fillStyle = "#06182c";
    ctx.fillRect(0, 0, W, H);

    // Map world [-220..220] X and [-35..285] Z -> canvas (Z increases UP so Open Bay is North!)
    const toM = (wx: number, wz: number): [number, number] => [
      W * 0.5 - (wx / 440) * (W - 44),
      H - 26 - ((wz + 30) / 315) * (H - 52)
    ];

    // Grid lines
    ctx.strokeStyle = "rgba(53, 226, 245, 0.08)";
    ctx.lineWidth = 1;
    for (let x = -180; x <= 180; x += 60) {
      const [mx] = toM(x, 0);
      ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, H); ctx.stroke();
    }
    for (let z = 0; z <= 240; z += 60) {
      const [, my] = toM(0, z);
      ctx.beginPath(); ctx.moveTo(0, my); ctx.lineTo(W, my); ctx.stroke();
    }

    // Pro Buoy Race Circuit dashed loop
    ctx.strokeStyle = "rgba(255, 79, 163, 0.45)";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    world.raceGates.forEach((g, i) => {
      const [gx, gy] = toM(g.x, g.z);
      if (i === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // Venetian Causeway Bridge
    const [, by] = toM(0, 225);
    ctx.fillStyle = "rgba(180, 195, 210, 0.5)";
    ctx.fillRect(16, by - 5, W - 32, 10);

    // Bayfront Marina Pier
    const [mx, my] = toM(0, 0);
    ctx.fillStyle = "rgba(220, 232, 244, 0.72)";
    ctx.fillRect(mx - 22, my - 10, 44, 24);

    // Sandbar Party Island
    const [sx, sy] = toM(world.sandbarCenter.x, world.sandbarCenter.y);
    ctx.fillStyle = "rgba(235, 211, 167, 0.85)";
    ctx.beginPath();
    ctx.arc(sx, sy, 18, 0, Math.PI * 2);
    ctx.fill();

    // Stiltsville Wooden Reef Houses
    const [stx, sty] = toM(world.stiltsvilleCenter.x, world.stiltsvilleCenter.y);
    ctx.fillStyle = "rgba(66, 232, 139, 0.52)";
    ctx.beginPath();
    ctx.arc(stx, sty, 22, 0, Math.PI * 2);
    ctx.fill();

    // Cape Florida Lighthouse
    const [lx, ly] = toM(world.lighthouseCenter.x, world.lighthouseCenter.y);
    ctx.fillStyle = "#ff5a46";
    ctx.beginPath();
    ctx.arc(lx, ly, 12, 0, Math.PI * 2);
    ctx.fill();

    // The Lantern Mega-Yacht (Star Island — Walkable Luxury Yacht!)
    const [ynx, yny] = toM(world.lanternCenter.x, world.lanternCenter.y);
    ctx.fillStyle = "#ff5c8a";
    ctx.beginPath();
    ctx.arc(ynx, yny, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#35e2f5";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Cruising Mega-Yachts
    for (const y of world.cruisingYachts) {
      const [yx, yy] = toM(y.x, y.z);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(yx - 8, yy - 4, 16, 8);
    }

    // Live Daily Event Pins (Cyan diamonds)
    for (const st of getDailySchedule(save.clockHour, save.completedEventsToday)) {
      if (!st.isLive) continue;
      const [ex, ey] = toM(st.event.location[0], st.event.location[1]);
      ctx.fillStyle = "#35e2f5";
      ctx.beginPath();
      ctx.arc(ex, ey, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Active GPS Pin
    if (this.currentGps) {
      const [gx, gy] = toM(this.currentGps.x, this.currentGps.z);
      ctx.strokeStyle = "#35e2f5";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Gold Story Star Pin (★) on Map!
    const activeStory = getActiveStoryMission(save);
    if (activeStory) {
      const [stX, stY] = toM(activeStory.targetPos[0], activeStory.targetPos[1]);
      drawStar(ctx, stX, stY, 17, 7.5, "#ffd15c", "#08101c");
    }

    // Labels for all 5 Walkable Destinations
    ctx.font = "800 13px Inter, sans-serif";
    ctx.textAlign = "center";
    const drawTag = (tx: number, ty: number, txt: string, col: string) => {
      const w = ctx.measureText(txt).width + 12;
      const cx = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, tx));
      ctx.fillStyle = "rgba(6, 14, 24, 0.9)";
      ctx.fillRect(cx - w / 2, ty - 11, w, 19);
      ctx.fillStyle = col;
      ctx.fillText(txt, cx, ty + 3);
    };
    drawTag(mx, my + 24, "BAYFRONT MARINA", "#ffffff");
    drawTag(ynx, yny + 22, "THE LANTERN YACHT", "#ff8dc4");
    drawTag(sx, sy - 24, "SANDBAR CLUB", "#ffd15c");
    drawTag(stx, sty - 28, "STILTSVILLE DECK", "#42e88b");
    drawTag(lx, ly - 20, "LIGHTHOUSE OVERLOOK", "#2dd4bf");

    // Player live marker
    const px = this.currentMode === "ski" ? ski.x : chars.player.x;
    const pz = this.currentMode === "ski" ? ski.z : chars.player.z;
    const [plx, ply] = toM(px, pz);
    ctx.fillStyle = "#42e88b";
    ctx.beginPath();
    ctx.arc(plx, ply, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // ══ 1-Tap Play Modes Sheet (3 Circuit Courses, 1,000-Ft Pro Drag, Crate Smash, Midnight Run) ══
  public openPlayModes() {
    this.togglePhone(false);
    this.playModalOpen = true;
    const body = $<HTMLDivElement>("play-body");
    body.innerHTML = "";
    const save = this.currentSave;

    const addGroup = (title: string) => {
      const lbl = document.createElement("div");
      lbl.className = "mode-group-lbl";
      lbl.textContent = title;
      body.appendChild(lbl);
    };
    const addGrid = (items: { title: string; sub: string; cls?: string; onClick: () => void }[]) => {
      const grid = document.createElement("div");
      grid.className = "mode-grid";
      for (const it of items) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `mode-btn ${it.cls || ""}`;
        b.innerHTML = `<b>${it.title}</b><span>${it.sub}</span>`;
        b.onclick = () => {
          this.cb.onSfx("boost");
          this.playModalOpen = false;
          $<HTMLDivElement>("play-modal").hidden = true;
          it.onClick();
        };
        grid.appendChild(b);
      }
      body.appendChild(grid);
    };

    if (save) {
      const ctrlRow = document.createElement("div");
      ctrlRow.className = "mode-assist-row";
      const ctrlBtn = document.createElement("button");
      ctrlBtn.type = "button";
      ctrlBtn.className = "mode-assist-pill on";
      const ctrlName =
        save.controlMode === "autosteer" ? "⚡ Auto-Steer"
        : save.controlMode === "onehand" ? "🕹 1-Hand Pad"
        : "🦶 2-Thumb Pedals";
      ctrlBtn.textContent = ctrlName;
      ctrlBtn.onclick = () => {
        this.cb.onSfx("ui");
        save.controlMode =
          save.controlMode === "autosteer" ? "onehand"
          : save.controlMode === "onehand" ? "pedals"
          : "autosteer";
        this.cb.onSaveChanged();
        this.openPlayModes();
      };
      const aidBtn = document.createElement("button");
      aidBtn.type = "button";
      aidBtn.className = `mode-assist-pill ${save.riderAids ? "on" : ""}`;
      aidBtn.textContent = save.riderAids ? "🎯 Rider Aids: ON" : "🎯 Rider Aids: OFF";
      aidBtn.onclick = () => {
        this.cb.onSfx("ui");
        save.riderAids = !save.riderAids;
        this.cb.onSaveChanged();
        this.openPlayModes();
      };
      ctrlRow.append(ctrlBtn, aidBtn);
      body.appendChild(ctrlRow);
    }

    addGroup("🏁 PRO CIRCUIT RACING (3 BISCAYNE COURSES)");
    addGrid([
      {
        title: "Bayfront Grand Prix",
        sub: "Classic 8-gate sweep · $3,500",
        cls: "gold",
        onClick: () => this.cb.onStartRace(undefined, 3500, "classic")
      },
      {
        title: "Star Island Blitz",
        sub: "Yacht Row & Lighthouse · $4,200",
        cls: "hot",
        onClick: () => this.cb.onStartRace(undefined, 4200, "star_island")
      },
      {
        title: "Stiltsville Slalom",
        sub: "Technical Reef & Bridge · $4,800",
        cls: "hot",
        onClick: () => this.cb.onStartRace(undefined, 4800, "stiltsville")
      },
      {
        title: "Grudge vs Camille",
        sub: "1v1 World Champ Heat · $5,000",
        cls: "gold",
        onClick: () => this.cb.onStartRace("camille", 5000, "classic")
      }
    ]);

    const bestDrag = save?.bestDragSec ? `Best: ${save.bestDragSec.toFixed(2)}s` : "Pro Tree + 3 Trim Shifts";
    addGroup(`⚡ 1,000-FT PRO DRAG STRIP · ${bestDrag.toUpperCase()}`);
    addGrid([
      { title: "Drag vs Nico", sub: "$1,500 Purse · Warm-Up", onClick: () => this.cb.onStartDrag("nico", 1500) },
      { title: "Drag vs Mateo", sub: "$2,200 Purse · Bay 7 Spec", onClick: () => this.cb.onStartDrag("mateo", 2200) },
      { title: "Drag vs Sienna", sub: "$3,000 Purse · Fast Reflex", cls: "hot", onClick: () => this.cb.onStartDrag("sienna", 3000) },
      { title: "Drag vs Camille", sub: "$4,500 Purse · Pro Tree Queen", cls: "gold", onClick: () => this.cb.onStartDrag("camille", 4500) }
    ]);

    const bestCrate = save?.bestCrateScore ? `Best: ${save.bestCrateScore.toLocaleString()} PTS` : "16 Crates + 8 Sea Mines";
    addGroup(`📦 ARCADE & UNDERWORLD · ${bestCrate.toUpperCase()}`);
    addGrid([
      {
        title: "Crate Smash & Ramps",
        sub: "16 neon & aerial crates · 3 lives",
        cls: "gold",
        onClick: () => this.cb.onStartCrates()
      },
      {
        title: "Boyd's Midnight Run",
        sub: "3 drops + Coast Chopper · $4,500",
        cls: "hot",
        onClick: () => this.cb.onStartMidnightRun(4500)
      }
    ]);

    $<HTMLDivElement>("play-modal").hidden = false;
  }

  // ══ Interactive Stiltsville High-Stakes Reef Dice ══
  public openReefDice(save: SaveState) {
    this.currentSave = save;
    this.diceOpen = true;
    this.dicePoint = null;
    this.diceBusy = false;
    const modal = $<HTMLDivElement>("dice-modal");
    const statusEl = $<HTMLDivElement>("dice-status");
    const d1El = $<HTMLDivElement>("die-1");
    const d2El = $<HTMLDivElement>("die-2");
    const stakesEl = $<HTMLDivElement>("dice-stakes");
    const rollBtn = $<HTMLButtonElement>("dice-roll");
    const cashoutBtn = $<HTMLButtonElement>("dice-cashout");

    const renderStakes = () => {
      stakesEl.innerHTML = "";
      for (const amt of [250, 500, 1000, 2500]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `stake-chip ${this.diceStake === amt ? "on" : ""}`;
        b.textContent = `$${amt >= 1000 ? `${amt / 1000}K` : amt}`;
        b.disabled = this.dicePoint !== null;
        b.onclick = () => {
          this.cb.onSfx("ui");
          this.diceStake = amt;
          renderStakes();
          syncButtons();
        };
        stakesEl.appendChild(b);
      }
    };

    const syncButtons = () => {
      if (this.dicePoint !== null) {
        rollBtn.textContent = `🎲 ROLL FOR POINT (${this.dicePoint})`;
        cashoutBtn.hidden = false;
        cashoutBtn.textContent = `TAKE HALF PUSH (+$${Math.round(this.diceStake * 0.5)})`;
      } else {
        rollBtn.textContent = `🎲 ROLL BONES ($${this.diceStake.toLocaleString()})`;
        cashoutBtn.hidden = true;
      }
    };

    d1El.className = "neon-die";
    d2El.className = "neon-die";
    d1El.textContent = "6";
    d2El.textContent = "5";
    statusEl.textContent = "Come-Out Roll: 7 or 11 pays 2.2× · 2, 3, 12 busts · Anything else sets your POINT!";
    renderStakes();
    syncButtons();

    cashoutBtn.onclick = () => {
      if (this.diceBusy || this.dicePoint === null) return;
      const back = Math.round(this.diceStake * 0.5);
      save.cash += back;
      this.dicePoint = null;
      this.cb.onSfx("ui");
      this.cb.onSaveChanged();
      statusEl.textContent = `Pulled off the felt early — kept $${back.toLocaleString()}. Pick a stake to roll again.`;
      renderStakes();
      syncButtons();
    };

    rollBtn.onclick = () => {
      if (this.diceBusy) return;
      if (this.dicePoint === null) {
        if (save.cash < this.diceStake) {
          this.cb.onSfx("alert");
          statusEl.textContent = `Need $${this.diceStake.toLocaleString()} cash to cover the reef table!`;
          return;
        }
        save.cash -= this.diceStake;
        this.cb.onSaveChanged();
      }
      this.diceBusy = true;
      this.cb.onSfx("ui");
      d1El.className = "neon-die";
      d2El.className = "neon-die";
      let ticks = 0;
      const iv = window.setInterval(() => {
        d1El.textContent = String(1 + Math.floor(Math.random() * 6));
        d2El.textContent = String(1 + Math.floor(Math.random() * 6));
        ticks++;
        if (ticks >= 7) {
          window.clearInterval(iv);
          const a = 1 + Math.floor(Math.random() * 6);
          const b = 1 + Math.floor(Math.random() * 6);
          const tot = a + b;
          d1El.textContent = String(a);
          d2El.textContent = String(b);
          this.diceBusy = false;

          if (this.dicePoint === null) {
            if (tot === 7 || tot === 11) {
              const win = Math.round(this.diceStake * 2.2);
              save.cash += win;
              save.rep += 40;
              save.heat = Math.max(0, save.heat - 0.8);
              d1El.classList.add("win");
              d2El.classList.add("win");
              statusEl.textContent = `🔥 NATURAL ${tot}! Stiltsville pays +$${win.toLocaleString()}!`;
              this.cb.onSfx("cash");
              this.cb.onSaveChanged();
            } else if (tot === 2 || tot === 3 || tot === 12) {
              save.rep += 10;
              d1El.classList.add("lose");
              d2El.classList.add("lose");
              statusEl.textContent = `CRAPS (${tot})! House swept $${this.diceStake.toLocaleString()} — roll again!`;
              this.cb.onSfx("alert");
              this.cb.onSaveChanged();
            } else {
              this.dicePoint = tot;
              statusEl.textContent = `POINT IS ${tot}! Hit ${tot} before a 7 to win $${Math.round(this.diceStake * 2.2).toLocaleString()}!`;
            }
          } else {
            if (tot === this.dicePoint) {
              const win = Math.round(this.diceStake * 2.2);
              save.cash += win;
              save.rep += 55;
              this.dicePoint = null;
              d1El.classList.add("win");
              d2El.classList.add("win");
              statusEl.textContent = `💎 POINT ${tot} MADE! You took +$${win.toLocaleString()} off the Stiltsville felt!`;
              this.cb.onSfx("cash");
              this.cb.onSaveChanged();
            } else if (tot === 7) {
              this.dicePoint = null;
              save.rep += 12;
              d1El.classList.add("lose");
              d2El.classList.add("lose");
              statusEl.textContent = `SEVEN OUT! House took the pot. Roll again to win it back!`;
              this.cb.onSfx("alert");
              this.cb.onSaveChanged();
            } else {
              statusEl.textContent = `Rolled ${tot} — still chasing POINT ${this.dicePoint}! Roll again or pull out.`;
            }
          }
          renderStakes();
          syncButtons();
        }
      }, 55);
    };

    modal.hidden = false;
  }

  // ══ Interactive Mature Branching Story Scene Card ══
  public openStoryScene(scene: StoryScene, portraitUrl?: string) {
    this.sceneOpen = true;
    const pic = $<HTMLImageElement>("scene-pic");
    if (portraitUrl) {
      pic.src = portraitUrl;
      pic.hidden = false;
    } else {
      pic.hidden = true;
    }
    $<HTMLDivElement>("scene-kicker").textContent = scene.kicker;
    $<HTMLElement>("scene-title").textContent = scene.title;
    $<HTMLDivElement>("scene-loc").textContent = scene.location;
    $<HTMLParagraphElement>("scene-prose").textContent = scene.prose;
    $<HTMLElement>("scene-quote").textContent = `"${scene.quote}"`;

    const box = $<HTMLDivElement>("scene-choices");
    box.innerHTML = "";
    for (const ch of scene.choices) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `scene-choice-btn ${ch.style || ""}`;
      btn.innerHTML = `<b>${ch.label}</b><span>${ch.tag}</span>`;
      btn.onclick = () => {
        this.cb.onSfx("ui");
        this.sceneOpen = false;
        $<HTMLDivElement>("scene-modal").hidden = true;
        this.cb.onSelectSceneChoice(scene, ch);
      };
      box.appendChild(btn);
    }
    $<HTMLDivElement>("scene-modal").hidden = false;
  }
}
