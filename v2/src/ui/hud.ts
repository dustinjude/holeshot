import type { CamMode, CastDef, InputState, MissionState, PlayMode, SaveState, TimeOfDay } from "../types";
import { CAST } from "../data/cast";
import { HERO_OUTFITS, SKIS } from "../data/skis";
import type { CharacterActor, CharacterSystem } from "../engine/characters";
import type { JetSkiSystem } from "../engine/jetski";
import type { MiamiWorld } from "../engine/world";
import { listenMic, micSupported, sendLiveTalk, speakLine, stopSpeech } from "../engine/dialogue";

export interface HudCallbacks {
  onEnterGame: () => void;
  onRideSki: () => void;
  onStepOff: () => void;
  onToggleCam: () => void;
  onOpenDialogue: (npc: CharacterActor) => void;
  onCloseDialogue: () => void;
  onStartRace: (grudgeRivalId?: string) => void;
  onStartMidnightRun: () => void;
  onEndMission: () => void;
  onSelectSki: (skiId: string) => void;
  onUpgradeSki: (part: "engine" | "pump" | "hull") => void;
  onSelectOutfit: (outfitId: string) => void;
  onSetTime: (tod: TimeOfDay) => void;
  onToggleRadio: () => void;
  onToggleFollow: (npcId: string | null) => void;
  onTeleportTo: (x: number, z: number, label: string) => void;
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
  private phoneTab: "missions" | "contacts" | "garage" | "vibe" = "missions";
  private toastTimer = 0;
  private bannerTimer = 0;
  private dlgBusy = false;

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
      this.phoneTab = "missions";
      this.togglePhone(true);
    });
    $<HTMLButtonElement>("phone-close").addEventListener("click", () => this.togglePhone(false));
    $<HTMLButtonElement>("rh-quit").addEventListener("click", () => this.cb.onEndMission());
    $<HTMLButtonElement>("comp-pill").addEventListener("click", () => this.cb.onToggleFollow(null));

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
    camYaw: number
  ) {
    this.currentSave = save;
    this.currentChars = chars;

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

    // Rotating Circular GTA Mini-Map Radar
    this.drawRadar(
      onSki ? ski.x : chars.player.x,
      onSki ? ski.z : chars.player.z,
      onSki ? ski.yaw : camYaw,
      onSki,
      chars,
      ski,
      world,
      mission
    );
  }

  private drawRadar(
    px: number,
    pz: number,
    heading: number,
    riding: boolean,
    chars: CharacterSystem,
    ski: JetSkiSystem,
    world: MiamiWorld,
    mission: MissionState
  ) {
    const ctx = this.radarCtx;
    const W = this.radarCanvas.width, H = this.radarCanvas.height;
    const cx = W * 0.5, cy = H * 0.5;
    const scale = riding ? 0.44 : 2.35; // zooms out smoothly when riding open bay!

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#081626";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(heading); // rotates with player heading like GTA!

    const toR = (wx: number, wz: number): [number, number] => [(wx - px) * scale, (wz - pz) * scale];

    // Marina pier footprint
    ctx.fillStyle = "rgba(210, 224, 240, 0.24)";
    const drawRect = (x0: number, z0: number, w: number, h: number) => {
      const [rx, rz] = toR(x0, z0);
      ctx.fillRect(rx, rz, w * scale, h * scale);
    };
    drawRect(-7, -9.8, 14, 21.6);
    drawRect(-15.5, -21.8, 31, 12.6);
    drawRect(-15, -9.8, 8.4, 16.4);
    drawRect(6.5, -9.8, 7.4, 13);

    // Causeway Bridge line
    ctx.fillStyle = "rgba(180, 195, 210, 0.35)";
    drawRect(-220, 218, 440, 14);

    // Sandbar Island
    const [sx, sz] = toR(world.sandbarCenter.x, world.sandbarCenter.y);
    ctx.fillStyle = "rgba(235, 211, 167, 0.45)";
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
      const [rx, rz] = toR(r.x, r.z);
      ctx.fillStyle = "#ff5a36";
      ctx.beginPath();
      ctx.arc(rx, rz, 5, 0, Math.PI * 2);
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

    // Active Mission Waypoint Beacon (clamped to radar edge if far!)
    if (mission.waypoint) {
      let [wx, wz] = toR(mission.waypoint[0], mission.waypoint[1]);
      const d = Math.hypot(wx, wz);
      const maxD = cx - 14;
      if (d > maxD) { wx = (wx / d) * maxD; wz = (wz / d) * maxD; }
      ctx.strokeStyle = "#ffd15c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, wz, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#ffd15c";
      ctx.beginPath();
      ctx.arc(wx, wz, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player Arrow Dead-Center
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx + 6, cy + 7);
    ctx.lineTo(cx, cy + 3.5);
    ctx.lineTo(cx - 6, cy + 7);
    ctx.closePath();
    ctx.fill();
  }

  public openDialogue(npc: CharacterActor, save: SaveState, chars: CharacterSystem) {
    this.dialogueNpc = npc;
    this.currentSave = save;
    this.currentChars = chars;
    this.cb.onOpenDialogue(npc);
    this.renderDialogue(npc.def!.greet, []);
    speakLine(npc.def!, npc.def!.greet, save.ttsOn);
  }

  public closeDialogue() {
    if (!this.dialogueNpc) return;
    stopSpeech();
    this.dialogueNpc = null;
    $<HTMLDivElement>("dlg").hidden = true;
    this.cb.onCloseDialogue();
  }

  private renderDialogue(line: string, badges: string[]) {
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
      this.renderDialogue($<HTMLParagraphElement>("dlg-line").textContent || "", badges);
    };

    $<HTMLParagraphElement>("dlg-line").textContent = line;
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
    this.renderDialogue(`You: "${playerText}"\n${def.name} is replying...`, []);

    const reply = await sendLiveTalk(def, save, playerText, false);
    this.dlgBusy = false;
    if (!this.dialogueNpc || this.dialogueNpc.id !== def.id) return;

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
    if (rel.hist.length > 10) rel.hist = rel.hist.slice(-10);

    const badges: string[] = [];
    if (reply.bond) badges.push(`${reply.bond > 0 ? "+" : ""}${reply.bond} Bond`);
    if (reply.trust) badges.push(`${reply.trust > 0 ? "+" : ""}${reply.trust} Trust`);
    if (reply.spark) badges.push(`♥ Spark`);

    npc.greet = 1.4;
    npc.sayTxt = reply.say.slice(0, 96);
    npc.sayT = 4.6;

    this.cb.onSaveChanged();
    this.renderDialogue(reply.say, badges);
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

    if (this.phoneTab === "missions") {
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
}
