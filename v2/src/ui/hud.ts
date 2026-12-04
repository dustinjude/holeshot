import type { ActiveDeal, CamMode, CastDef, InputState, MissionState, PlayMode, SaveState, TalkCamAngle, TimeOfDay } from "../types";
import { CAST } from "../data/cast";
import { HERO_OUTFITS, SKIS } from "../data/skis";
import type { CharacterActor, CharacterSystem } from "../engine/characters";
import type { JetSkiSystem } from "../engine/jetski";
import type { MiamiWorld } from "../engine/world";
import { cloudStatus, listenMic, micSupported, sendLiveTalk, speakLine, stopSpeech } from "../engine/dialogue";

export interface HudCallbacks {
  onEnterGame: () => void;
  onRideSki: () => void;
  onStepOff: () => void;
  onToggleCam: () => void;
  onCycleTalkCam: () => TalkCamAngle;
  onOpenDialogue: (npc: CharacterActor) => void;
  onCloseDialogue: () => void;
  onStartRace: (grudgeRivalId?: string) => void;
  onStartMidnightRun: () => void;
  onEndMission: () => void;
  onSelectSki: (skiId: string) => void;
  onUpgradeSki: (part: "engine" | "pump" | "hull") => void;
  onRepairHull: (free?: boolean) => void;
  onSelectOutfit: (outfitId: string) => void;
  onSetTime: (tod: TimeOfDay) => void;
  onToggleRadio: () => void;
  onToggleFollow: (npcId: string | null) => void;
  onTeleportTo: (x: number, z: number, label: string) => void;
  onSetGps: (target: { x: number; z: number; label: string } | null) => void;
  onOrbitDrag: (dx: number, dy: number) => void;
  onSaveChanged: () => void;
  onSfx: (k: "cash" | "alert" | "ui" | "boost") => void;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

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
  public dialogueNpc: CharacterActor | null = null;

  private readonly cb: HudCallbacks;
  private phoneTab: "map" | "missions" | "contacts" | "garage" | "vibe" = "missions";
  private toastTimer = 0;
  private bannerTimer = 0;
  private dlgBusy = false;
  private deferredInstall: { prompt: () => Promise<void> } | null = null;
  private pendingDeal: ActiveDeal | null = null;
  private dlgErrNote = "";

  // Multi-touch tracking (left side = floating thumbstick, right side = smooth orbit look)
  private stickTouchId: number | null = null;
  private stickOrigin = { x: 0, y: 0 };
  private lookTouchId: number | null = null;
  private lookLast = { x: 0, y: 0 };
  private keys = new Set<string>();
  private mouseDrag = false;

  private radarCanvas = $<HTMLCanvasElement>("radar");
  private radarCtx = this.radarCanvas.getContext("2d")!;

  constructor(cb: HudCallbacks) {
    this.cb = cb;
    this.bindControls();
  }

  public setBootProgress(pct: number, msg: string, ready = false) {
    $<HTMLDivElement>("boot-fill").style.width = `${Math.max(8, Math.min(100, pct))}%`;
    $<HTMLDivElement>("boot-msg").textContent = msg;
    const btn = $<HTMLButtonElement>("boot-go");
    btn.hidden = !ready;
  }

  public hideBoot() {
    const boot = $<HTMLDivElement>("boot");
    boot.classList.add("fade");
    setTimeout(() => (boot.hidden = true), 460);
    $<HTMLDivElement>("hud").hidden = false;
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

  public tickTimers(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) $<HTMLDivElement>("toast").hidden = true;
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) $<HTMLDivElement>("banner").hidden = true;
    }
    this.syncKeyboardInput();
  }

  private syncKeyboardInput() {
    if (this.stickTouchId !== null) return;
    const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
    if (typing || this.dialogueNpc || this.phoneOpen) {
      this.input.moveX = 0;
      this.input.moveY = 0;
      this.input.sprint = false;
      this.input.gas = false;
      this.input.brake = false;
      this.input.boost = false;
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
    $<HTMLButtonElement>("boot-go").addEventListener("click", () => {
      this.hideBoot();
      this.cb.onEnterGame();
    });

    $<HTMLButtonElement>("btn-ride").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onRideSki();
    });
    $<HTMLButtonElement>("btn-dock").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onStepOff();
    });
    $<HTMLButtonElement>("btn-cam").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.cb.onToggleCam();
    });
    $<HTMLButtonElement>("btn-phone").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.togglePhone(true);
    });
    $<HTMLButtonElement>("radar-wrap").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.phoneTab = "map";
      this.togglePhone(true);
    });
    $<HTMLButtonElement>("nav-pill").addEventListener("click", () => {
      this.cb.onSfx("ui");
      this.phoneTab = "map";
      this.togglePhone(true);
    });
    $<HTMLButtonElement>("phone-close").addEventListener("click", () => this.togglePhone(false));
    $<HTMLButtonElement>("rh-quit").addEventListener("click", () => this.cb.onEndMission());
    $<HTMLButtonElement>("comp-pill").addEventListener("click", () => this.cb.onToggleFollow(null));
    $<HTMLButtonElement>("dlg-cam").addEventListener("click", () => {
      this.cb.onSfx("ui");
      const ang = this.cb.onCycleTalkCam();
      $<HTMLButtonElement>("dlg-cam").textContent = ang === "ots" ? "OTS" : ang === "twoshot" ? "2-SHOT" : "CLOSE";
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

    // Phone Tabs
    $<HTMLDivElement>("phone-tabs").addEventListener("click", e => {
      const btn = (e.target as HTMLElement).closest("button");
      if (!btn) return;
      const tab = btn.dataset.tab as typeof this.phoneTab;
      if (!tab) return;
      this.phoneTab = tab;
      this.cb.onSfx("ui");
      this.updatePhoneTabActive();
      this.onRefreshPhone?.();
    });

    // On-Ski Touch Pedals (multi-touch safe via pointer events)
    const bindPedal = (id: string, prop: "gas" | "brake" | "boost") => {
      const el = $<HTMLButtonElement>(id);
      const set = (down: boolean) => {
        this.input[prop] = down;
        el.classList.toggle("down", down);
        if (down && prop === "boost") this.cb.onSfx("boost");
      };
      el.addEventListener("pointerdown", e => { e.stopPropagation(); el.setPointerCapture(e.pointerId); set(true); });
      el.addEventListener("pointerup", () => set(false));
      el.addEventListener("pointercancel", () => set(false));
    };
    bindPedal("btn-gas", "gas");
    bindPedal("btn-brake", "brake");
    bindPedal("btn-boost", "boost");

    // Full-screen Canvas Multi-Touch: Left Half = Floating Thumbstick, Right Half = Smooth Orbit Look
    const gl = $<HTMLCanvasElement>("gl");
    const stickBase = $<HTMLDivElement>("stick-base");
    const stickKnob = $<HTMLDivElement>("stick-knob");

    gl.addEventListener("touchstart", e => {
      if (this.phoneOpen || this.dialogueNpc) return;
      const midX = window.innerWidth * 0.48;
      for (const t of Array.from(e.changedTouches)) {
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
    }, { passive: true });

    gl.addEventListener("touchmove", e => {
      if (this.phoneOpen || this.dialogueNpc) return;
      for (const t of Array.from(e.changedTouches)) {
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
    }, { passive: true });

    const endTouch = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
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
    gl.addEventListener("touchend", endTouch, { passive: true });
    gl.addEventListener("touchcancel", endTouch, { passive: true });

    // Desktop Mouse Orbit & Keyboard Controls (for Mac Studio play!)
    gl.addEventListener("mousedown", e => {
      if (this.phoneOpen || this.dialogueNpc) return;
      this.mouseDrag = true;
      this.lookLast = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener("mousemove", e => {
      if (!this.mouseDrag) return;
      const dx = e.clientX - this.lookLast.x;
      const dy = e.clientY - this.lookLast.y;
      this.lookLast = { x: e.clientX, y: e.clientY };
      this.cb.onOrbitDrag(dx, dy);
    });
    window.addEventListener("mouseup", () => (this.mouseDrag = false));

    window.addEventListener("keydown", e => {
      const typing = document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement;
      if (typing) return;
      this.keys.add(e.code);
      if (e.code === "KeyV") this.cb.onToggleCam();
      if (e.code === "KeyP" || e.code === "Tab") { e.preventDefault(); this.togglePhone(!this.phoneOpen); }
      if (e.code === "Escape") {
        if (this.phoneOpen) this.togglePhone(false);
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
    gps: { x: number; z: number; label: string } | null
  ) {
    this.currentSave = save;
    this.currentChars = chars;
    this.currentWorld = world;
    this.currentSki = ski;
    this.currentGps = gps;
    this.currentMode = mode;

    $<HTMLDivElement>("hud-zone").textContent = zone;
    $<HTMLDivElement>("hud-cash").textContent = `$${Math.round(save.cash).toLocaleString()}`;
    $<HTMLSpanElement>("hud-rep").textContent = `REP ${Math.round(save.rep)}`;
    $<HTMLSpanElement>("hud-time").textContent = save.time.toUpperCase();

    // GTA Wanted Stars
    const starsEl = $<HTMLDivElement>("hud-stars");
    const sCount = Math.max(0, Math.min(5, Math.ceil(save.heat)));
    starsEl.classList.toggle("hot", mission.spotted || save.heat >= 2);
    starsEl.innerHTML = sCount > 0 ? `<span class="s-on">${"★".repeat(sCount)}</span>${"☆".repeat(5 - sCount)}` : "";

    // Mission Objective Pill & Race HUD
    const objEl = $<HTMLDivElement>("hud-obj");
    const raceHud = $<HTMLDivElement>("race-hud");
    if (mission.kind === "race" || mission.kind === "grudge") {
      objEl.hidden = true;
      raceHud.hidden = false;
      const rank = ski.getRaceRank(world, mission);
      const ord = rank === 1 ? "1ST" : rank === 2 ? "2ND" : rank === 3 ? "3RD" : `${rank}TH`;
      $<HTMLDivElement>("rh-pos").innerHTML = `${ord}<span>/${ski.aiRacers.length + 1}</span>`;
      $<HTMLDivElement>("rh-lap").textContent = `LAP ${Math.min(mission.lap, mission.laps)} / ${mission.laps}`;
      const sec = mission.elapsed;
      const m = Math.floor(sec / 60);
      const rem = (sec % 60).toFixed(1).padStart(4, "0");
      $<HTMLDivElement>("rh-time").textContent = `${m}:${rem}`;
    } else if (mission.kind === "run") {
      raceHud.hidden = true;
      objEl.hidden = false;
      if (mission.dropIdx < mission.totalDrops) {
        objEl.textContent = `MIDNIGHT RUN · Collect drop ${mission.dropIdx + 1}/${mission.totalDrops} ($${mission.stake.toLocaleString()})`;
      } else if (save.heat > 0.2) {
        objEl.textContent = `LOSE MARINE PATROL · Cut behind Causeway Bridge or Sandbar (${Math.ceil(mission.escapeTimer)}s)`;
      } else {
        objEl.textContent = `RETURN TO BAYFRONT MARINA · Bank $${mission.stake.toLocaleString()}`;
      }
    } else {
      raceHud.hidden = true;
      objEl.hidden = true;
    }

    // Companion strip
    const compPill = $<HTMLButtonElement>("comp-pill");
    if (chars.followId && mode === "foot") {
      const f = chars.npcs.find(n => n.id === chars.followId);
      compPill.hidden = !f;
      if (f) compPill.textContent = `Walking with ${f.def?.name || f.id} · Part ways`;
    } else {
      compPill.hidden = true;
    }

    // Mode-specific Controls
    const onSki = mode === "ski";
    $<HTMLDivElement>("foot-acts").hidden = onSki || !!this.dialogueNpc;
    $<HTMLDivElement>("ski-acts").hidden = !onSki || !!this.dialogueNpc;
    $<HTMLDivElement>("ski-hud").hidden = !onSki || !!this.dialogueNpc;
    $<HTMLButtonElement>("btn-cam").textContent = onSki ? (camMode === "helmet" ? "HELM" : "CHASE") : "CAM";

    if (!onSki) {
      const intBtn = $<HTMLButtonElement>("btn-interact");
      if (nearNpc && !this.dialogueNpc) {
        intBtn.hidden = false;
        $<HTMLElement>("btn-int-main").textContent = "TALK";
        $<HTMLElement>("btn-int-sub").textContent = nearNpc.def?.name || nearNpc.id;
        intBtn.onclick = () => {
          this.cb.onSfx("ui");
          this.openDialogue(nearNpc, save, chars);
        };
      } else {
        intBtn.hidden = true;
      }
      $<HTMLButtonElement>("btn-ride").hidden = !nearSlip || !!this.dialogueNpc;
    } else {
      const mph = Math.round(ski.speed * 2.237);
      $<HTMLElement>("ski-mph").textContent = String(mph);
      $<HTMLDivElement>("ski-boost-fill").style.width = `${Math.round(ski.boostMeter * 100)}%`;
      const airEl = $<HTMLDivElement>("ski-air");
      airEl.hidden = ski.airTime < 0.25;
      if (!airEl.hidden) airEl.textContent = `AIR ${ski.airTime.toFixed(1)}s`;

      const dockBtn = $<HTMLButtonElement>("btn-dock");
      dockBtn.hidden = !canDockHere || mission.kind === "race" || mission.kind === "grudge";
      if (canDockHere) $<HTMLElement>("btn-dock-sub").textContent = canDockHere;
    }

    // Determine active GPS target (Mission Waypoint > Custom GPS > Helpful Free-Roam Guide)
    const px = onSki ? ski.x : chars.player.x;
    const pz = onSki ? ski.z : chars.player.z;
    const fx = onSki ? Math.sin(ski.yaw) : -Math.sin(camYaw);
    const fz = onSki ? Math.cos(ski.yaw) : -Math.cos(camYaw);
    const rx = -fz;
    const rz = fx;

    let activeNav: { x: number; z: number; label: string; isMission: boolean } | null = null;
    if (mission.waypoint) {
      const lbl =
        mission.kind === "race" || mission.kind === "grudge"
          ? `GATE ${mission.nextGate + 1}/${mission.totalGates}`
          : mission.dropIdx < mission.totalDrops
            ? `DROP ${mission.dropIdx + 1}/${mission.totalDrops}`
            : "MARINA DOCK";
      activeNav = { x: mission.waypoint[0], z: mission.waypoint[1], label: lbl, isMission: true };
    } else if (gps) {
      activeNav = { x: gps.x, z: gps.z, label: gps.label.toUpperCase(), isMission: false };
    } else if (onSki && Math.hypot(px, pz - 14.5) > 55) {
      activeNav = { x: 0, z: 14.5, label: "MARINA DOCK", isMission: false };
    } else if (!onSki && !nearSlip && Math.hypot(px - ski.x, pz - ski.z) > 10) {
      activeNav = { x: ski.x, z: ski.z, label: "YOUR SKI", isMission: false };
    }

    const navPill = $<HTMLButtonElement>("nav-pill");
    if (activeNav && !this.dialogueNpc && !this.phoneOpen) {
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

    // Rotating Circular GTA Mini-Map Radar (true forward-up, non-mirrored!)
    this.drawRadar(px, pz, fx, fz, rx, rz, onSki, chars, ski, world, activeNav);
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
    activeNav: { x: number; z: number; label: string; isMission: boolean } | null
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
    ctx.fillStyle = "rgba(235, 211, 167, 0.52)";
    ctx.beginPath();
    ctx.arc(sx, sz, 20 * scale, 0, Math.PI * 2);
    ctx.fill();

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

    // Active GPS / Mission Waypoint Beacon (clamped to radar edge if far!)
    if (activeNav) {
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
    const snap = chars.portraits.get(def.id);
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
        dl.kind === "grudge" ? "LAUNCH DUEL"
        : dl.kind === "run" ? "START RUN"
        : dl.kind === "repair" ? "FREE REPAIR"
        : dl.kind === "date" ? "ROLL TOGETHER"
        : "CLAIM DEAL";
      btn.onclick = () => {
        save.deals = save.deals.filter(x => x.id !== dl.id);
        this.pendingDeal = null;
        this.cb.onSaveChanged();
        this.cb.onSfx("cash");
        if (dl.kind === "grudge") {
          this.closeDialogue();
          this.cb.onStartRace(def.id);
        } else if (dl.kind === "run") {
          this.closeDialogue();
          this.cb.onStartMidnightRun();
        } else if (dl.kind === "repair") {
          this.cb.onRepairHull(true);
          this.renderDialogue(badges);
        } else if (dl.kind === "date") {
          this.cb.onToggleFollow(def.id);
          this.showToast(`${def.name} is rolling with you!`, 2.6);
          this.closeDialogue();
        } else {
          save.cash += dl.stake || 750;
          this.cb.onSaveChanged();
          this.showToast(`Sponsor deal banked: +$${(dl.stake || 750).toLocaleString()}!`, 2.8);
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

    if (def.racer) {
      addBtn("⚡ Grudge Race ($2,500)", "hot", () => {
        this.closeDialogue();
        this.cb.onStartRace(def.id);
      });
    }
    if (def.underworld) {
      addBtn("🚤 Midnight Bay Run ($4,500)", "hot", () => {
        this.closeDialogue();
        this.cb.onStartMidnightRun();
      });
    }
    if (def.id === "mateo" && save.hull < 100) {
      const free = rel.bond >= 40;
      const cost = free ? 0 : Math.max(120, Math.round((100 - save.hull) * 12));
      addBtn(free ? "🔧 Free Hull Patch" : `🔧 Patch Hull ($${cost})`, "go", () => {
        this.cb.onRepairHull(free);
        this.renderDialogue(badges);
      });
    }
    if (def.rom) {
      addBtn("♥ Flirt", "rom", () => this.submitLiveDialogue("You look dangerously good under these marina lights tonight."));
    }
    if (def.zone !== "sandbar") {
      const following = chars.followId === def.id;
      addBtn(following ? "Part Ways" : "Walk With Me", "go", () => {
        this.cb.onToggleFollow(following ? null : def.id);
        this.showToast(following ? `Parted ways with ${def.name}` : `${def.name} is rolling with you`);
        this.closeDialogue();
      });
    }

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
    if (def.rom) {
      rel.spark = Math.max(0, Math.min(100, rel.spark + reply.spark));
      if (rel.spark >= 45) rel.claim = true;
    }
    rel.mood = reply.mood;
    if (reply.note && !rel.mem.includes(reply.note)) rel.mem.push(reply.note);
    rel.hist.push({ r: "me", t: playerText }, { r: "them", t: reply.say });
    if (rel.hist.length > 14) rel.hist = rel.hist.slice(-14);

    // Wire live AI action / negotiated deals into executable world consequences!
    const actStr = `${reply.action || ""} ${reply.actionNote || ""}`.toLowerCase();
    let dealKind: ActiveDeal["kind"] | null = null;
    if (/grudge|race|duel|bet/.test(actStr) && def.racer) dealKind = "grudge";
    else if (/run|drop|midnight|smuggl/.test(actStr) && def.underworld) dealKind = "run";
    else if (/repair|patch|hull|wrench/.test(actStr) && def.id === "mateo") dealKind = "repair";
    else if (/date|walk|hang|sandbar/.test(actStr) && def.rom) dealKind = "date";
    else if (/sponsor|bonus|deal|cash/.test(actStr)) dealKind = "sponsor";

    if (dealKind) {
      const deal: ActiveDeal = {
        id: `${def.id}-${Date.now()}`,
        npcId: def.id,
        npcName: def.name,
        kind: dealKind,
        note: reply.actionNote || `${def.name}: ${dealKind.toUpperCase()}`,
        stake: dealKind === "run" ? 4500 : dealKind === "grudge" ? 2500 : 850
      };
      save.deals = [deal, ...save.deals.filter(d => d.npcId !== def.id)].slice(0, 6);
      this.pendingDeal = deal;
    }

    const badges: string[] = [];
    if (reply.bond) badges.push(`${reply.bond > 0 ? "+" : ""}${reply.bond} Bond`);
    if (reply.trust) badges.push(`${reply.trust > 0 ? "+" : ""}${reply.trust} Trust`);
    if (reply.spark) badges.push(`♥ Spark`);
    if (dealKind) badges.push(`★ Deal Logged`);

    npc.greet = 1.4;
    npc.sayTxt = reply.say.slice(0, 96);
    npc.sayT = 4.6;

    this.cb.onSaveChanged();
    this.renderDialogue(badges);
    speakLine(def, reply.say, save.ttsOn);
  }

  public togglePhone(open: boolean) {
    this.phoneOpen = open;
    const sheet = $<HTMLDivElement>("phone");
    sheet.hidden = !open;
    if (open) {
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

  private renderPhoneBody() {
    const body = $<HTMLDivElement>("phone-body");
    const save = this.currentSave;
    const chars = this.currentChars;
    if (!save || !chars) return;
    body.innerHTML = "";

    const clockMap: Record<TimeOfDay, string> = { dawn: "6:18 AM", noon: "1:45 PM", sunset: "7:24 PM", night: "11:40 PM" };
    $<HTMLSpanElement>("ph-clock").textContent = clockMap[save.time];

    if (this.phoneTab === "map") {
      this.addPhoneSection(body, "BISCAYNE BAY GPS MAP");
      const wrap = document.createElement("div");
      wrap.className = "map-card";
      const cv = document.createElement("canvas");
      cv.className = "map-canvas";
      cv.width = 640;
      cv.height = 440;
      wrap.appendChild(cv);
      body.appendChild(wrap);
      this.drawFullMap(cv);

      const landmarks: { label: string; sub: string; x: number; z: number; tpX: number; tpZ: number }[] = [
        { label: "Bayfront Marina", sub: "Pier, Bar, Stage & Your Ski Slip", x: 0, z: 14.5, tpX: 0, tpZ: 6.2 },
        { label: "Sandbar Party Island", sub: "Offshore turquoise shoal · Hang with Hap", x: 148, z: 128, tpX: 148, tpZ: 134 },
        { label: "Pro Buoy Circuit Start", sub: "8-Gate Biscayne Bay championship track", x: 0, z: 56, tpX: 0, tpZ: 14.5 },
        { label: "Venetian Causeway Bridge", sub: "Cut under concrete pylons to lose Patrol", x: 0, z: 225, tpX: 0, tpZ: 14.5 },
        { label: "Neon Stunt Ramp", sub: "Launch big air for cash & rep", x: 38, z: 74, tpX: 0, tpZ: 14.5 }
      ];
      this.addPhoneSection(body, "SET GPS WAYPOINT");
      for (const lm of landmarks) {
        const isPinned = this.currentGps?.label === lm.label;
        this.addPhoneCard(
          body,
          "",
          lm.label,
          lm.sub,
          isPinned ? "CLEAR" : "PIN GPS",
          isPinned ? "ph-go on" : "ph-go",
          () => {
            this.cb.onSetGps(isPinned ? null : { x: lm.x, z: lm.z, label: lm.label });
            this.togglePhone(false);
          }
        );
      }
    } else if (this.phoneTab === "missions") {
      if (save.deals.length) {
        this.addPhoneSection(body, `NEGOTIATED DEALS (${save.deals.length})`);
        for (const dl of save.deals) {
          this.addPhoneCard(body, "", `${dl.npcName} · ${dl.kind.toUpperCase()}`, dl.note, "GO", "ph-go hot", () => {
            save.deals = save.deals.filter(x => x.id !== dl.id);
            this.cb.onSaveChanged();
            this.togglePhone(false);
            if (dl.kind === "grudge") this.cb.onStartRace(dl.npcId);
            else if (dl.kind === "run") this.cb.onStartMidnightRun();
            else if (dl.kind === "repair") this.cb.onRepairHull(true);
            else {
              const npc = chars.npcs.find(n => n.id === dl.npcId);
              if (npc) this.cb.onTeleportTo(npc.x, npc.z + 2.1, dl.npcName);
            }
          });
        }
      }
      this.addPhoneSection(body, "OPEN-WATER EVENTS");
      this.addPhoneCard(body, "", "Pro Buoy Circuit (2 Laps)", "6 GLB racers · Win $3,500 + 80 Rep", "RACE", "ph-go", () => {
        this.togglePhone(false);
        this.cb.onStartRace();
      });
      this.addPhoneCard(body, "", "Boyd's Midnight Bay Run", "3 offshore drops · Dodge Marine Patrol · $4,500", "RUN", "ph-go hot", () => {
        this.togglePhone(false);
        this.cb.onStartMidnightRun();
      });
      this.addPhoneSection(body, "FAST TRAVEL / GPS");
      this.addPhoneCard(body, "", "Bayfront Marina & Launch Slip", "Your docked ski, bar, stage & pit row", "GO", "ph-go", () => {
        this.togglePhone(false);
        this.cb.onTeleportTo(0, 6.2, "Bayfront Marina");
      });
      this.addPhoneCard(body, "", "Sandbar Party Island", "Offshore turquoise shoal · Hang with Hap", "GO", "ph-go", () => {
        this.togglePhone(false);
        this.cb.onTeleportTo(148, 134, "Sandbar Island");
      });
    } else if (this.phoneTab === "contacts") {
      this.addPhoneSection(body, `MIAMI CREW (${CAST.length} REAL 3D RIGS)`);
      for (const def of CAST) {
        const rel = save.rels[def.id];
        const pic = chars.portraits.get(def.id);
        this.addPhoneCard(
          body,
          pic,
          `${def.name} · ${def.role}`,
          `Bond ${Math.round(rel.bond)} · ${def.zone.toUpperCase()}${rel.claim ? " · ♥ Together" : ""}`,
          "MEET",
          def.racer ? "ph-go hot" : "ph-go",
          () => {
            this.togglePhone(false);
            const npc = chars.npcs.find(n => n.id === def.id);
            if (npc) this.cb.onTeleportTo(npc.x, npc.z + 2.1, def.name);
          }
        );
      }
    } else if (this.phoneTab === "garage") {
      this.addPhoneSection(body, "BAY 7 HULL INTEGRITY");
      const hullPct = Math.round(save.hull);
      const freeFix = (save.rels["mateo"]?.bond || 0) >= 40;
      const fixCost = freeFix ? 0 : Math.max(120, Math.round((100 - hullPct) * 12));
      this.addPhoneCard(
        body,
        "",
        `Hull Integrity · ${hullPct}%`,
        hullPct >= 100
          ? "Mint gelcoat · Full top speed"
          : hullPct < 40
            ? "Damaged! Top speed reduced — patch at Bay 7"
            : freeFix
              ? "Mateo comps your patch (Bond 40+)"
              : `Bay 7 patch: $${fixCost.toLocaleString()}`,
        hullPct >= 100 ? "MINT" : freeFix ? "FREE" : `$${fixCost}`,
        hullPct >= 100 ? "ph-go on" : "ph-go hot",
        () => {
          if (hullPct >= 100) return;
          this.cb.onRepairHull(freeFix);
          this.renderPhoneBody();
        }
      );

      this.addPhoneSection(body, "PERFORMANCE TUNING");
      const parts: { key: "engine" | "pump" | "hull"; label: string }[] = [
        { key: "engine", label: "Supercharger / Top Speed" },
        { key: "pump", label: "Impeller Pump / Holeshot" },
        { key: "hull", label: "Carbon Sponsons / Carve" }
      ];
      for (const pt of parts) {
        const lv = save.upgrades[pt.key];
        const cost = 2000 + lv * 1500;
        this.addPhoneCard(
          body,
          "",
          `${pt.label} · LV ${lv}/5`,
          lv >= 5 ? "MAXED OUT" : `Next stage: $${cost.toLocaleString()}`,
          lv >= 5 ? "MAX" : "TUNE",
          lv >= 5 ? "ph-go on" : "ph-go",
          () => {
            if (lv >= 5) return;
            this.cb.onUpgradeSki(pt.key);
            this.renderPhoneBody();
          }
        );
      }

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

      this.addPhoneSection(body, "PLAYER OUTFITS (6 RIGS)");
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
    } else if (this.phoneTab === "vibe") {
      this.addPhoneSection(body, "MIAMI TIME OF DAY");
      const grid = document.createElement("div");
      grid.className = "ph-grid";
      const times: { id: TimeOfDay; label: string }[] = [
        { id: "dawn", label: "🌅 Dawn Glass" },
        { id: "noon", label: "☀️ Miami Noon" },
        { id: "sunset", label: "🌇 Golden Sunset" },
        { id: "night", label: "🌃 Vice Neon Night" }
      ];
      for (const tm of times) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `ph-tile ${save.time === tm.id ? "on" : ""}`;
        btn.textContent = tm.label;
        btn.onclick = () => {
          this.cb.onSetTime(tm.id);
          this.renderPhoneBody();
        };
        grid.appendChild(btn);
      }
      body.appendChild(grid);

      this.addPhoneSection(body, "SOUND & VOICE");
      this.addPhoneCard(body, "", "Vice Synthwave Dock Radio", save.radioOn ? "Playing coastal bassline" : "Muted", save.radioOn ? "ON" : "OFF", save.radioOn ? "ph-go on" : "ph-go", () => {
        this.cb.onToggleRadio();
        this.renderPhoneBody();
      });
      this.addPhoneCard(body, "", "Character Voice TTS", save.ttsOn ? "Characters speak replies aloud" : "Silent text only", save.ttsOn ? "ON" : "OFF", save.ttsOn ? "ph-go on" : "ph-go", () => {
        save.ttsOn = !save.ttsOn;
        this.cb.onSaveChanged();
        this.renderPhoneBody();
      });

      this.addPhoneSection(body, "CLOUD SAVE & APP INSTALL");
      const saveDesc =
        cloudStatus === "synced" ? "Synced to /api/tour-life + iPhone local"
        : cloudStatus === "offline" ? "Offline — saving locally until signal returns"
        : "Saved locally (syncs on next change)";
      this.addPhoneCard(body, "", "Cloud Progress Sync", saveDesc, cloudStatus.toUpperCase(), cloudStatus === "synced" ? "ph-go on" : "ph-go", () => {
        this.cb.onSaveChanged();
        this.showToast("Progress synced!", 1.8);
      });
      const isStandalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
      this.addPhoneCard(
        body,
        "",
        "Install Fullscreen App",
        isStandalone ? "Running fullscreen on Home Screen" : "iPhone Safari: tap Share ↑ → Add to Home Screen",
        isStandalone ? "INSTALLED" : "INSTALL",
        isStandalone ? "ph-go on" : "ph-go",
        () => {
          if (this.deferredInstall) {
            void this.deferredInstall.prompt();
            this.deferredInstall = null;
          } else {
            this.showToast("In Safari: tap Share (↑) → Add to Home Screen", 4.0);
          }
        }
      );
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
    if (!ctx || !world || !ski || !chars) return;

    const W = cv.width, H = cv.height;
    ctx.fillStyle = "#06182c";
    ctx.fillRect(0, 0, W, H);

    // Map world [-220..220] X and [-35..265] Z -> canvas (Z increases UP so Open Bay is North!)
    const toM = (wx: number, wz: number): [number, number] => [
      W * 0.5 - (wx / 420) * (W - 44),
      H - 28 - ((wz + 30) / 300) * (H - 56)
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
    ctx.arc(sx, sy, 20, 0, Math.PI * 2);
    ctx.fill();

    // Active GPS Pin
    if (this.currentGps) {
      const [gx, gy] = toM(this.currentGps.x, this.currentGps.z);
      ctx.strokeStyle = "#35e2f5";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Labels
    ctx.font = "800 18px Inter, sans-serif";
    ctx.textAlign = "center";
    const drawTag = (tx: number, ty: number, txt: string, col: string) => {
      ctx.fillStyle = "rgba(6, 14, 24, 0.85)";
      const w = ctx.measureText(txt).width + 16;
      ctx.fillRect(tx - w / 2, ty - 14, w, 24);
      ctx.fillStyle = col;
      ctx.fillText(txt, tx, ty + 4);
    };
    drawTag(mx, my + 26, "BAYFRONT MARINA", "#ffffff");
    drawTag(sx, sy - 28, "SANDBAR PARTY", "#ffd15c");
    drawTag(W * 0.5, by - 16, "VENETIAN CAUSEWAY", "#bfe8ff");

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
}
