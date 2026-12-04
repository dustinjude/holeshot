import * as THREE from "three";
import type { CamMode, MissionState, PlayMode, TalkCamAngle, WeatherMode } from "./types";
import { HERO_OUTFITS, SKIS } from "./data/skis";
import { EngineRenderer } from "./engine/renderer";
import { MiamiWorld } from "./engine/world";
import { CharacterSystem } from "./engine/characters";
import { JetSkiSystem } from "./engine/jetski";
import { CoastalAudio } from "./engine/audio";
import { loadSave, persistSave, pullCloudSave } from "./engine/dialogue";
import { GtaHud } from "./ui/hud";

interface FloatBadge {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  t: number;
  max: number;
}

function angDiff(target: number, cur: number): number {
  let d = (target - cur) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

class HoleshotV2 {
  private save = loadSave();
  private glCanvas = document.getElementById("gl") as HTMLCanvasElement;
  private fxCanvas = document.getElementById("fx2d") as HTMLCanvasElement;
  private fxCtx = this.fxCanvas.getContext("2d")!;

  private engine = new EngineRenderer(this.glCanvas);
  private world = new MiamiWorld(this.engine.scene);
  private chars = new CharacterSystem(this.engine.scene, this.engine.renderer);
  private ski = new JetSkiSystem(this.engine.scene);
  private audio = new CoastalAudio();
  private hud: GtaHud;

  private mode: PlayMode = "foot";
  private camMode: CamMode = "chase";
  private talkCam: TalkCamAngle = "ots";
  private camYaw = 0;
  private camPitch = 0.24;
  private camPos = new THREE.Vector3(0, 3.2, 11.4);
  private camLook = new THREE.Vector3(0, 1.4, 5.2);
  private tmpV = new THREE.Vector3();
  private tmpL = new THREE.Vector3();
  private projV = new THREE.Vector3();

  private clock = 0;
  private lastTs = performance.now();
  private lightningCd = 7;
  private floats: FloatBadge[] = [];
  private droplets: { x: number; y: number; r: number; a: number }[] = [];
  private gpsTarget: { x: number; z: number; label: string } | null = null;

  private mission: MissionState = {
    kind: "none",
    title: "",
    laps: 2,
    lap: 1,
    nextGate: 0,
    totalGates: 8,
    countdown: 0,
    elapsed: 0,
    stake: 0,
    dropIdx: 0,
    totalDrops: 3,
    escapeTimer: 0,
    spotted: false,
    waypoint: null
  };

  constructor() {
    this.audio.radioOn = this.save.radioOn;
    this.setWeather(this.save.weather, false);

    // Sync already-collected Stiltsville hidden caches
    for (const c of this.world.stiltCaches) {
      if (this.save.cachesFound.includes(c.id)) c.found = true;
    }

    this.chars.onDrama = (claimId, compId) => {
      const claim = this.chars.npcs.find(n => n.id === claimId);
      const comp = this.chars.npcs.find(n => n.id === compId);
      if (claim && comp) {
        this.save.rels[claimId].mood = "cold";
        this.pushFloat(claim.x, 2.45, claim.z, "⚡ CAUGHT", "#ff495c");
        this.audio.sfx("alert");
        this.hud.showToast(`${claim.def?.name} clocked you walking with ${comp.def?.name}!`, 3.5);
        persistSave(this.save);
      }
    };

    this.hud = new GtaHud({
      onFirstTouch: () => this.audio.unlock(),
      onRideSki: () => this.boardSki(),
      onStepOff: () => this.stepOffSki(),
      onToggleCam: () => {
        this.camMode = this.camMode === "chase" ? "helmet" : "chase";
        this.hud.showToast(this.camMode === "helmet" ? "First-Person Helmet Cam" : "Dynamic Chase Cam", 1.8);
      },
      onCycleTalkCam: () => {
        this.talkCam = this.talkCam === "ots" ? "twoshot" : this.talkCam === "twoshot" ? "closeup" : "ots";
        return this.talkCam;
      },
      onOpenDialogue: npc => {
        this.chars.focusId = npc.id;
      },
      onCloseDialogue: () => {
        this.chars.focusId = null;
      },
      onStartRace: (rivalId, stake) => this.startRace(rivalId, stake),
      onStartMidnightRun: stake => this.startMidnightRun(stake),
      onEndMission: () => this.endMission("Event ended"),
      onSelectSki: skiId => this.selectOrBuySki(skiId),
      onUpgradeSki: part => this.upgradeSki(part),
      onRepairHull: free => this.repairHull(!!free),
      onSelectOutfit: outfitId => this.selectOutfit(outfitId),
      onSetWeather: w => this.setWeather(w, true),
      onToggleRadio: () => {
        this.save.radioOn = !this.save.radioOn;
        this.audio.radioOn = this.save.radioOn;
        persistSave(this.save);
      },
      onToggleFollow: id => {
        this.chars.followId = id;
      },
      onTeleportTo: (x, z, label) => this.teleport(x, z, label),
      onSetGps: target => {
        this.gpsTarget = target;
        if (target) this.hud.showToast(`GPS pinned: ${target.label}`, 2.2);
        else this.hud.showToast("GPS waypoint cleared", 1.6);
      },
      onOrbitDrag: (dx, dy) => {
        this.camYaw -= dx * 0.0055;
        this.camPitch = Math.max(0.08, Math.min(0.62, this.camPitch + dy * 0.0038));
      },
      onSaveChanged: () => persistSave(this.save),
      onSfx: k => this.audio.sfx(k)
    });

    // Zero blocking splash — render live 3D Bayfront Marina immediately on frame 1!
    requestAnimationFrame(this.frame);
    void this.boot();
  }

  private async boot() {
    const outfit = HERO_OUTFITS.find(o => o.id === this.save.outfitId) || HERO_OUTFITS[0];
    const [cloud] = await Promise.all([
      pullCloudSave(this.save),
      this.chars.setPlayerOutfit(outfit.model),
      this.ski.setSki(this.save.skiId)
    ]);
    this.save = cloud;
    this.setWeather(this.save.weather, false);
    for (const c of this.world.stiltCaches) {
      if (this.save.cachesFound.includes(c.id)) c.found = true;
    }

    // Priority cast (Camille & Nico) spawns first; other 10 crew stream silently in background!
    await this.chars.spawnCast(undefined, ["camille", "nico"]);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }

  private setWeather(w: WeatherMode, saveIt: boolean) {
    this.save.weather = w;
    this.save.time = w === "glass" ? "noon" : w === "chop" ? "sunset" : "night";
    this.engine.setWeather(w);
    this.world.setTimeOfDay(this.save.time, w === "squall");
    if (saveIt) persistSave(this.save);
  }

  private boardSki() {
    this.mode = "ski";
    this.chars.player.group.visible = false;
    this.ski.setRiderVisible(true);
    this.camYaw = this.ski.yaw + Math.PI;
    this.audio.sfx("boost");
    this.hud.showToast("Open water! Use left thumb to carve, right buttons for Throttle & Boost", 3.2);
  }

  private stepOffSki() {
    const onSandbar = Math.hypot(this.ski.x - this.world.sandbarCenter.x, this.ski.z - this.world.sandbarCenter.y) < 34;
    this.mode = "foot";
    this.ski.speed = 0;
    this.ski.setRiderVisible(false);
    this.chars.player.group.visible = true;
    if (onSandbar) {
      this.chars.player.x = this.world.sandbarCenter.x - 4;
      this.chars.player.z = this.world.sandbarCenter.y + 4;
      this.hud.showToast("Stepped onto Sandbar Party Island", 2.4);
    } else {
      this.chars.player.x = 0;
      this.chars.player.z = 9.2;
      this.ski.x = 0;
      this.ski.z = 14.5;
      this.ski.yaw = 0;
      this.hud.showToast("Docked at Bayfront Marina", 2.2);
    }
    this.chars.player.group.position.set(this.chars.player.x, 0, this.chars.player.z);
  }

  private teleport(x: number, z: number, label: string) {
    this.endMission("");
    this.mode = "foot";
    this.ski.setRiderVisible(false);
    this.chars.player.group.visible = true;
    this.chars.player.x = x;
    this.chars.player.z = z;
    this.chars.player.group.position.set(x, 0, z);
    // Bring your ski to the nearest water slip so you're never stranded!
    const onSandbar = Math.hypot(x - this.world.sandbarCenter.x, z - this.world.sandbarCenter.y) < 34;
    if (onSandbar) {
      this.ski.x = this.world.sandbarCenter.x - 18;
      this.ski.z = this.world.sandbarCenter.y + 12;
      this.ski.yaw = -0.8;
    } else {
      this.ski.x = 0;
      this.ski.z = 14.5;
      this.ski.yaw = 0;
    }
    this.hud.showToast(`Arrived at ${label}`, 2.2);
  }

  private async startRace(grudgeRivalId?: string, customStake?: number) {
    this.boardSki();
    this.ski.x = 0;
    this.ski.z = 34;
    this.ski.yaw = 0;
    this.ski.speed = 0;
    this.ski.boostMeter = 1;
    await this.ski.spawnRaceField(grudgeRivalId);

    const g0 = this.world.raceGates[0];
    const stake = customStake || (grudgeRivalId ? 2500 : 3500);
    this.mission = {
      kind: grudgeRivalId ? "grudge" : "race",
      title: grudgeRivalId ? `GRUDGE VS ${grudgeRivalId.toUpperCase()} · $${stake.toLocaleString()}` : "MIAMI PRO BUOY CIRCUIT",
      rivalId: grudgeRivalId,
      laps: grudgeRivalId ? 1 : 2,
      lap: 1,
      nextGate: 0,
      totalGates: this.world.raceGates.length,
      countdown: 3.2,
      elapsed: 0,
      stake,
      dropIdx: 0,
      totalDrops: 0,
      escapeTimer: 0,
      spotted: false,
      waypoint: [g0.x, g0.z]
    };
    this.hud.showBanner(this.mission.title, 1.5);
    this.audio.sfx("beep");
  }

  private startMidnightRun(customStake?: number) {
    this.setWeather("neon_night", true);
    this.boardSki();
    this.ski.x = 0;
    this.ski.z = 22;
    this.ski.yaw = 0;
    this.ski.speed = 6;
    this.world.dropPoints.forEach((d, i) => (d.mesh.visible = i === 0));
    const d0 = this.world.dropPoints[0];
    this.mission = {
      kind: "run",
      title: "BOYD'S MIDNIGHT BAY RUN",
      laps: 1,
      lap: 1,
      nextGate: 0,
      totalGates: 0,
      countdown: 0,
      elapsed: 0,
      stake: customStake || 4500,
      dropIdx: 0,
      totalDrops: this.world.dropPoints.length,
      escapeTimer: 12,
      spotted: false,
      waypoint: [d0.x, d0.z]
    };
    this.save.heat = Math.max(this.save.heat, 3);
    this.hud.showBanner("MIDNIGHT RUN · DODGE CHOPPER & PATROL", 2.4);
    this.audio.sfx("alert");
  }

  private endMission(msg: string) {
    this.ski.clearRaceField();
    for (const d of this.world.dropPoints) d.mesh.visible = false;
    this.mission.kind = "none";
    this.mission.waypoint = null;
    this.mission.spotted = false;
    if (msg) this.hud.showToast(msg, 2.8);
  }

  private selectOrBuySki(skiId: string) {
    const def = SKIS.find(s => s.id === skiId);
    if (!def) return;
    if (!this.save.ownedSkis.includes(def.id)) {
      if (this.save.cash < def.price) {
        this.audio.sfx("alert");
        this.hud.showToast(`Need $${def.price.toLocaleString()} for ${def.name}`, 2.4);
        return;
      }
      this.save.cash -= def.price;
      this.save.ownedSkis.push(def.id);
      this.audio.sfx("cash");
      this.hud.showToast(`Bought ${def.name}!`, 2.6);
    }
    this.save.skiId = def.id;
    this.ski.setSki(def.id);
    persistSave(this.save);
  }

  private upgradeSki(part: "engine" | "pump" | "hull") {
    const lv = this.save.upgrades[part];
    if (lv >= 5) return;
    const cost = 2000 + lv * 1500;
    if (this.save.cash < cost) {
      this.audio.sfx("alert");
      this.hud.showToast(`Need $${cost.toLocaleString()} for stage ${lv + 1}`, 2.4);
      return;
    }
    this.save.cash -= cost;
    this.save.upgrades[part] = lv + 1;
    this.audio.sfx("cash");
    this.hud.showToast(`Upgraded ${part.toUpperCase()} to LV ${lv + 1}!`, 2.4);
    persistSave(this.save);
  }

  private repairHull(free: boolean) {
    if (this.save.hull >= 100) return;
    const cost = free ? 0 : Math.max(120, Math.round((100 - this.save.hull) * 12));
    if (cost > 0 && this.save.cash < cost) {
      this.audio.sfx("alert");
      this.hud.showToast(`Need $${cost.toLocaleString()} for Bay 7 hull patch`, 2.4);
      return;
    }
    this.save.cash -= cost;
    this.save.hull = 100;
    this.audio.sfx("cash");
    this.hud.showToast(free ? "Mateo patched your hull on the house (100%)!" : `Hull patched to 100% (-$${cost})`, 2.4);
    persistSave(this.save);
  }

  private selectOutfit(outfitId: string) {
    const o = HERO_OUTFITS.find(x => x.id === outfitId);
    if (!o) return;
    this.save.outfitId = o.id;
    this.chars.setPlayerOutfit(o.model);
    persistSave(this.save);
    this.hud.showToast(`Swapped outfit: ${o.name}`, 2.0);
  }

  private pushFloat(x: number, y: number, z: number, text: string, color: string) {
    this.floats.push({ x, y, z, text, color, t: 2.3, max: 2.3 });
  }

  private updateMissions(dt: number) {
    const m = this.mission;
    if (m.kind === "race" || m.kind === "grudge") {
      if (m.countdown > 0) {
        const prev = Math.ceil(m.countdown);
        m.countdown = Math.max(0, m.countdown - dt);
        const cur = Math.ceil(m.countdown);
        if (cur !== prev) {
          if (cur > 0) {
            this.hud.showBanner(String(cur), 0.9);
            this.audio.sfx("beep");
          } else {
            this.hud.showBanner("GO!!", 1.0);
            this.audio.sfx("go");
          }
        }
        return;
      }
      m.elapsed += dt;
      const g = this.world.raceGates[m.nextGate];
      if (Math.hypot(this.ski.x - g.x, this.ski.z - g.z) < g.rad) {
        m.nextGate++;
        this.audio.sfx("ui");
        if (m.nextGate >= this.world.raceGates.length) {
          m.nextGate = 0;
          m.lap++;
          if (m.lap > m.laps) {
            const rank = this.ski.getRaceRank(this.world, m);
            const won = rank === 1;
            const payout = won ? m.stake : rank === 2 ? Math.round(m.stake * 0.5) : rank === 3 ? Math.round(m.stake * 0.25) : 300;
            this.save.cash += payout;
            this.save.rep += won ? 85 : 35;
            if (m.kind === "grudge") {
              if (won) this.save.grudgeWins++;
              else this.save.grudgeLosses++;
            } else if (won) {
              this.save.wins++;
            }
            persistSave(this.save);
            this.audio.sfx("cash");
            this.hud.showBanner(won ? `1ST PLACE · +$${payout.toLocaleString()}` : `FINISHED #${rank} · +$${payout.toLocaleString()}`, 3.4);
            this.endMission("");
            return;
          } else {
            this.hud.showBanner(`FINAL LAP!`, 1.4);
          }
        }
        const ng = this.world.raceGates[m.nextGate];
        m.waypoint = [ng.x, ng.z];
      }
    } else if (m.kind === "run") {
      if (m.dropIdx < m.totalDrops) {
        const dp = this.world.dropPoints[m.dropIdx];
        if (Math.hypot(this.ski.x - dp.x, this.ski.z - dp.z) < 14) {
          dp.mesh.visible = false;
          m.dropIdx++;
          this.save.heat = Math.min(5, this.save.heat + 1);
          this.audio.sfx("cash");
          if (m.dropIdx < m.totalDrops) {
            const next = this.world.dropPoints[m.dropIdx];
            next.mesh.visible = true;
            m.waypoint = [next.x, next.z];
            this.hud.showBanner(`DROP ${m.dropIdx}/${m.totalDrops} SECURED!`, 1.6);
          } else {
            m.escapeTimer = 10;
            m.waypoint = [0, 14.5];
            this.hud.showBanner("ALL DROPS LOADED · LOSE PATROL!", 2.2);
          }
        }
      } else {
        if (m.spotted) {
          m.escapeTimer = 10;
        } else {
          m.escapeTimer = Math.max(0, m.escapeTimer - dt);
          if (m.escapeTimer <= 0) {
            this.save.heat = Math.max(0, this.save.heat - dt * 1.6);
          }
        }
        if (this.save.heat <= 0.25 && Math.hypot(this.ski.x, this.ski.z - 14.5) < 28) {
          this.save.cash += m.stake;
          this.save.rep += 110;
          this.save.runsDone++;
          this.save.heat = 0;
          persistSave(this.save);
          this.audio.sfx("cash");
          this.hud.showBanner(`RUN COMPLETE · +$${m.stake.toLocaleString()}`, 3.2);
          this.endMission("");
        }
      }
    } else if (this.save.heat > 0) {
      this.save.heat = Math.max(0, this.save.heat - dt * 0.12);
    }
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.clock += dt;

    this.hud.tickTimers(dt);

    const inp = this.hud.input;
    const pl = this.chars.player;
    let plMoving = false;
    let plRunning = false;

    // 1. Update On-Foot Player or On-Ski Player
    if (this.mode === "foot") {
      const mag = Math.hypot(inp.moveX, inp.moveY);
      if (mag > 0.08 && !this.chars.focusId && !this.hud.phoneOpen) {
        plMoving = true;
        plRunning = inp.sprint || mag > 0.86;
        const spd = plRunning ? 6.0 : 3.5;
        const cs = Math.cos(this.camYaw), sn = Math.sin(this.camYaw);
        const wx = inp.moveX * cs + inp.moveY * sn;
        const wz = -inp.moveX * sn + inp.moveY * cs;
        const [nx, nz] = this.world.clampWalk(pl.x, pl.z, pl.x + wx * spd * dt, pl.z + wz * spd * dt);
        pl.x = nx;
        pl.z = nz;
        pl.yaw += angDiff(Math.atan2(wx, wz), pl.yaw) * (1 - Math.exp(-12 * dt));
        pl.speed = spd;
      } else {
        pl.speed *= 0.8;
        if (this.chars.focusId) {
          const fn = this.chars.npcs.find(n => n.id === this.chars.focusId);
          if (fn) pl.yaw += angDiff(Math.atan2(fn.x - pl.x, fn.z - pl.z), pl.yaw) * (1 - Math.exp(-10 * dt));
        }
      }
      pl.group.position.set(pl.x, 0, pl.z);
      pl.group.rotation.y = pl.yaw;
      const focusNpc = this.chars.focusId ? this.chars.npcs.find(n => n.id === this.chars.focusId) : null;
      this.chars.animateActor(
        pl, dt, this.clock, plMoving, plRunning, !!focusNpc,
        focusNpc ? Math.atan2(focusNpc.x - pl.x, focusNpc.z - pl.z) : null
      );
    }

    // 2. Update JetSki Physics, Freestyle Trick Combos, Pro AI Racers & Patrol / Coast Chopper
    this.ski.update(
      dt,
      this.clock,
      this.mode === "ski",
      inp,
      this.save,
      this.world,
      this.mission,
      (trickName, airSec, reward, combo) => {
        this.save.cash += reward;
        this.save.rep += 25 * combo;
        this.save.stuntsDone++;
        persistSave(this.save);
        const mult = combo > 1 ? ` ×${combo}` : "";
        this.hud.showBanner(`${trickName}${mult} (${airSec.toFixed(1)}s) · +$${reward.toLocaleString()}`, 2.2);
        this.audio.sfx("cash");
      },
      () => this.audio.sfx("splash")
    );
    this.ski.updateAiRacers(dt, this.clock, this.world, this.mission);
    const chaseHot = this.mission.kind === "run" || this.save.heat >= 1.5;
    this.mission.spotted = this.ski.updatePatrols(dt, this.clock, chaseHot, this.save.heat, this.mode === "ski", this.world);
    this.updateMissions(dt);

    // Open-bay Activities: Stiltsville Hidden Stash Caches & Star Island Sponsor Photo Passes!
    if (this.mode === "ski") {
      for (const c of this.world.stiltCaches) {
        if (!c.found && Math.hypot(this.ski.x - c.x, this.ski.z - c.z) < 9.5) {
          c.found = true;
          this.save.cachesFound.push(c.id);
          this.save.cash += 650;
          this.save.rep += 30;
          persistSave(this.save);
          this.audio.sfx("cash");
          this.hud.showBanner(`STILTSVILLE CACHE · +$650`, 2.2);
        }
      }
      for (const pp of this.world.photoPasses) {
        if (pp.cd <= 0 && Math.hypot(this.ski.x - pp.x, this.ski.z - pp.z) < 10.5) {
          pp.cd = 45;
          this.save.cash += 500;
          this.save.rep += 25;
          persistSave(this.save);
          this.audio.sfx("cash");
          this.hud.showBanner(`SPONSOR PHOTO PASS · +$500`, 2.0);
        }
      }
    }

    // Tropical Squall periodic distant lightning + thunder boom
    const stormy = this.save.weather === "squall";
    if (stormy) {
      this.lightningCd -= dt;
      if (this.lightningCd <= 0) {
        this.lightningCd = 6 + Math.random() * 9;
        this.engine.triggerLightning();
        this.audio.sfx("thunder");
      }
    }

    // 3. Update Living 3D Crew & World Environment
    const activeX = this.mode === "ski" ? this.ski.x : pl.x;
    const activeZ = this.mode === "ski" ? this.ski.z : pl.z;
    const nearNpc = this.chars.updateNPCs(
      dt, this.clock, this.world, activeX, activeZ,
      this.mode === "ski" ? this.ski.yaw : pl.yaw,
      this.mode === "ski",
      this.save.rels
    );

    this.world.update(
      dt,
      this.clock,
      this.mission.nextGate,
      this.mission.kind === "race" || this.mission.kind === "grudge"
    );
    this.engine.update(this.clock, activeX, activeZ, dt);

    // 4. Audio Engine
    this.audio.update(
      dt,
      this.mode === "ski",
      Math.min(1, this.ski.speed / 32),
      inp.gas || inp.moveY < -0.25 ? 1 : 0,
      this.ski.boostActive,
      plMoving,
      plRunning,
      chaseHot && this.mission.spotted,
      this.clock,
      stormy
    );

    // 5. Camera Choreography (Over-the-Shoulder Dialogue / Foot Third-Person / Ski Chase / Ski Helmet Cam)
    const k = 1 - Math.exp(-7.5 * dt);
    const focusNpc = this.chars.focusId ? this.chars.npcs.find(n => n.id === this.chars.focusId) || null : null;
    if (focusNpc && this.mode === "foot") {
      const mx = (pl.x + focusNpc.x) * 0.5, mz = (pl.z + focusNpc.z) * 0.5;
      const dx = focusNpc.x - pl.x, dz = focusNpc.z - pl.z, dl = Math.max(0.5, Math.hypot(dx, dz));
      const ux = dx / dl, uz = dz / dl;
      const rx = -uz, rz = ux;
      const sway = Math.sin(this.clock * 0.72) * 0.04;
      if (this.talkCam === "closeup") {
        this.tmpV.set(focusNpc.x - ux * 1.45 + rx * (0.38 + sway), 1.66 + Math.sin(this.clock * 0.9) * 0.02, focusNpc.z - uz * 1.45 + rz * (0.38 + sway));
        this.tmpL.set(focusNpc.x, 1.56, focusNpc.z);
      } else if (this.talkCam === "twoshot") {
        this.tmpV.set(mx + rx * (2.65 + sway), 1.78, mz + rz * (2.65 + sway));
        this.tmpL.set(mx, 1.46, mz);
      } else {
        this.tmpV.set(pl.x - ux * 2.15 + rx * (1.35 + sway), 1.84 + Math.sin(this.clock * 0.95) * 0.03, pl.z - uz * 2.15 + rz * (1.35 + sway));
        this.tmpL.set(mx, 1.48, mz);
      }
      this.camPos.lerp(this.tmpV, k);
      this.camLook.lerp(this.tmpL, k);
      const wantFov = this.talkCam === "closeup" ? (window.innerWidth < window.innerHeight ? 44 : 36) : (window.innerWidth < window.innerHeight ? 54 : 44);
      this.engine.camera.fov += (wantFov - this.engine.camera.fov) * k;
      this.engine.camera.updateProjectionMatrix();
    } else if (this.mode === "ski") {
      const baseFov = (window.innerWidth < window.innerHeight ? 68 : 56) + (this.ski.boostActive ? 10 : 0) + (this.ski.apexSurge > 0 ? 6 : 0);
      this.engine.camera.fov += (baseFov - this.engine.camera.fov) * (1 - Math.exp(-6 * dt));
      this.engine.camera.updateProjectionMatrix();
      if (this.camMode === "helmet") {
        this.ski.setRiderVisible(false);
        this.tmpV.set(
          this.ski.x - Math.sin(this.ski.yaw) * 0.18,
          this.ski.y + 1.56,
          this.ski.z - Math.cos(this.ski.yaw) * 0.18
        );
        this.tmpL.set(
          this.ski.x + Math.sin(this.ski.yaw) * 22,
          this.ski.y + 1.35 - this.ski.pitch * 8,
          this.ski.z + Math.cos(this.ski.yaw) * 22
        );
        this.camPos.lerp(this.tmpV, 1 - Math.exp(-18 * dt));
        this.camLook.lerp(this.tmpL, 1 - Math.exp(-16 * dt));
      } else {
        this.ski.setRiderVisible(true);
        const dist = 6.8 + this.ski.speed * 0.065;
        this.tmpV.set(
          this.ski.x - Math.sin(this.ski.yaw) * dist,
          this.ski.y + 2.75 + this.ski.airTime * 0.6,
          this.ski.z - Math.cos(this.ski.yaw) * dist
        );
        this.tmpL.set(
          this.ski.x + Math.sin(this.ski.yaw) * 8.5,
          this.ski.y + 1.05,
          this.ski.z + Math.cos(this.ski.yaw) * 8.5
        );
        this.camPos.lerp(this.tmpV, 1 - Math.exp(-8.5 * dt));
        this.camLook.lerp(this.tmpL, 1 - Math.exp(-10 * dt));
      }
    } else {
      const targetFov = window.innerWidth < window.innerHeight ? 62 : 50;
      if (Math.abs(this.engine.camera.fov - targetFov) > 0.2) {
        this.engine.camera.fov += (targetFov - this.engine.camera.fov) * k;
        this.engine.camera.updateProjectionMatrix();
      }
      const dist = window.innerWidth < window.innerHeight ? 5.8 : 5.0;
      const horiz = Math.cos(this.camPitch) * dist;
      const h = 1.55 + Math.sin(this.camPitch) * dist * 1.35;
      this.tmpV.set(pl.x + Math.sin(this.camYaw) * horiz, h, pl.z + Math.cos(this.camYaw) * horiz);
      this.tmpL.set(pl.x - Math.sin(this.camYaw) * 1.1, 1.42, pl.z - Math.cos(this.camYaw) * 1.1);
      this.camPos.lerp(this.tmpV, k);
      this.camLook.lerp(this.tmpL, k);
    }

    this.engine.camera.position.copy(this.camPos);
    this.engine.camera.lookAt(this.camLook);
    this.engine.camera.updateMatrixWorld();

    // 6. Render 3D Scene w/ UnrealBloom Post-Processing
    this.engine.render();

    // 7. Render 2D World Overlay (3D Nameplates, Speech Bubbles, Floating Badges, Helmet Visor Droplets)
    this.render2DOverlay(dt);

    // 8. Sync Portrait GTA HUD & Mini-Map
    const nearSlip = Math.hypot(pl.x - this.ski.x, pl.z - this.ski.z) < 9.5 || (Math.abs(pl.x) < 4.5 && pl.z > 7.5);
    const nearMarinaDock = Math.hypot(this.ski.x, this.ski.z - 14.5) < 16;
    const nearSandbarDock = Math.hypot(this.ski.x - this.world.sandbarCenter.x, this.ski.z - this.world.sandbarCenter.y) < 34;
    const canDock = nearMarinaDock ? "Bayfront Pier" : nearSandbarDock ? "Sandbar Island" : null;
    const zone = this.world.zoneNameAt(activeX, activeZ, this.mode === "ski");

    // Auto-clear custom GPS waypoint when player arrives
    if (this.gpsTarget && Math.hypot(activeX - this.gpsTarget.x, activeZ - this.gpsTarget.z) < 18) {
      this.hud.showToast(`Arrived at ${this.gpsTarget.label}`, 2.0);
      this.audio.sfx("ui");
      this.gpsTarget = null;
    }

    this.hud.syncState(
      this.save,
      this.mode,
      this.camMode,
      zone,
      this.mission,
      nearNpc,
      nearSlip,
      canDock,
      this.ski,
      this.chars,
      this.world,
      this.camYaw,
      this.gpsTarget
    );
  };

  private project(x: number, y: number, z: number): [number, number] | null {
    const cam = this.engine.camera;
    this.projV.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
    if (this.projV.z > -0.5) return null;
    this.projV.applyMatrix4(cam.projectionMatrix);
    if (this.projV.x < -1.1 || this.projV.x > 1.1 || this.projV.y < -1.1 || this.projV.y > 1.1) return null;
    return [(this.projV.x * 0.5 + 0.5) * window.innerWidth, (-this.projV.y * 0.5 + 0.5) * window.innerHeight];
  }

  private render2DOverlay(dt: number) {
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.fxCanvas.width !== Math.round(W * dpr) || this.fxCanvas.height !== Math.round(H * dpr)) {
      this.fxCanvas.width = Math.round(W * dpr);
      this.fxCanvas.height = Math.round(H * dpr);
    }
    const ctx = this.fxCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Tropical Squall Diagonal Rain Streaks + Helmet/Storm Lens Droplets!
    const stormy = this.save.weather === "squall";
    if (stormy) {
      ctx.strokeStyle = "rgba(195, 228, 255, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 65; i++) {
        const rx = ((i * 97 + this.clock * 320) % (W + 120)) - 60;
        const ry = ((i * 131 + this.clock * 980) % (H + 80)) - 40;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 9, ry + 26);
      }
      ctx.stroke();
    }

    const wantDrops = stormy || (this.mode === "ski" && this.camMode === "helmet");
    if (wantDrops) {
      const rate = stormy ? 0.55 : this.ski.sprayIntensity * 0.45;
      if ((stormy || this.ski.sprayIntensity > 0.15) && Math.random() < rate && this.droplets.length < (stormy ? 40 : 28)) {
        this.droplets.push({
          x: Math.random() * W,
          y: Math.random() * H * 0.78,
          r: (stormy ? 3.2 : 2.5) + Math.random() * 5.8,
          a: 0.55 + Math.random() * 0.35
        });
      }
      for (let i = this.droplets.length - 1; i >= 0; i--) {
        const d = this.droplets[i];
        d.y += dt * (45 + d.r * 9);
        d.a -= dt * 0.48;
        if (d.a <= 0 || d.y > H) {
          this.droplets.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(215, 245, 255, ${d.a * 0.48})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      this.droplets.length = 0;
    }

    // 3D NPC Nameplates & Speech Bubbles (only when on foot, not in dialogue & within 26m)
    if (this.mode === "foot" && !this.hud.phoneOpen && !this.chars.focusId) {
      const pl = this.chars.player;
      for (const n of this.chars.npcs) {
        const dist = Math.hypot(n.x - pl.x, n.z - pl.z);
        if (dist > 26) continue;
        const def = n.def!;
        const p = this.project(n.x, 2.08, n.z);
        if (p && p[1] > 60 && p[1] < H - 120) {
          const hot = dist < 3.6 || this.chars.focusId === n.id;
          const label = `${def.racer ? "⚡ " : def.underworld ? "★ " : ""}${def.name.toUpperCase()}`;
          ctx.font = `${hot ? "800 12px" : "700 10px"} Inter, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const tw = ctx.measureText(label).width + 16;
          ctx.fillStyle = hot ? "rgba(8,14,24,0.92)" : "rgba(8,14,24,0.72)";
          ctx.fillRect(p[0] - tw / 2, p[1] - 11, tw, 22);
          ctx.fillStyle = def.color;
          ctx.fillRect(p[0] - tw / 2, p[1] + 9, tw, 2.5);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(label, p[0], p[1]);
        }

        if (n.sayT > 0 && n.sayTxt && !this.chars.focusId) {
          const bp = this.project(n.x, 2.34, n.z);
          if (bp && bp[1] > 70 && bp[1] < H - 140) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, n.sayT / 0.5);
            ctx.font = "600 12px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const maxW = Math.min(240, W - 28);
            const words = n.sayTxt.split(/\s+/);
            const lines: string[] = [];
            let cur = "";
            for (const w of words) {
              const test = cur ? `${cur} ${w}` : w;
              if (ctx.measureText(test).width > maxW - 18 && cur) {
                lines.push(cur);
                cur = w;
                if (lines.length === 3) break;
              } else cur = test;
            }
            if (cur && lines.length < 3) lines.push(cur);
            const bw = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width)) + 20);
            const bh = lines.length * 16 + 14;
            const bx = Math.max(10, Math.min(W - bw - 10, bp[0] - bw / 2));
            const by = bp[1] - bh - 10;
            ctx.fillStyle = "rgba(8,14,24,0.94)";
            ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(bx, by, bw, bh);
            ctx.fillStyle = "#f4f8ff";
            lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, by + 14 + i * 16));
            ctx.restore();
          }
        }
      }

      // Docked Ski Floating Marker
      const sp = this.project(this.ski.x, 1.35, this.ski.z);
      if (sp && Math.hypot(pl.x - this.ski.x, pl.z - this.ski.z) < 28) {
        ctx.font = "800 11px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(8,16,28,0.86)";
        ctx.fillRect(sp[0] - 44, sp[1] - 11, 88, 22);
        ctx.fillStyle = "#35e2f5";
        ctx.fillRect(sp[0] - 44, sp[1] + 9, 88, 2.5);
        ctx.fillStyle = "#ffffff";
        ctx.fillText("YOUR SKI", sp[0], sp[1] + 2);
      }
    }

    // 3D On-Screen Projected Waypoint Diamond (Race Gates, Drops, or Custom GPS Pin)
    const wp = this.mission.waypoint
      ? {
          x: this.mission.waypoint[0],
          z: this.mission.waypoint[1],
          label:
            this.mission.kind === "race" || this.mission.kind === "grudge"
              ? `GATE ${this.mission.nextGate + 1}`
              : this.mission.dropIdx < this.mission.totalDrops
                ? `DROP ${this.mission.dropIdx + 1}`
                : "MARINA",
          col: "#ffd15c"
        }
      : this.gpsTarget
        ? { x: this.gpsTarget.x, z: this.gpsTarget.z, label: this.gpsTarget.label.toUpperCase(), col: "#35e2f5" }
        : null;

    if (wp && !this.hud.phoneOpen && !this.chars.focusId) {
      const ax = this.mode === "ski" ? this.ski.x : this.chars.player.x;
      const az = this.mode === "ski" ? this.ski.z : this.chars.player.z;
      const dist = Math.round(Math.hypot(wp.x - ax, wp.z - az));
      const p = this.project(wp.x, 5.2, wp.z);
      if (p) {
        const x = Math.max(44, Math.min(W - 44, p[0]));
        const y = Math.max(96, Math.min(H - 180, p[1]));
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = wp.col;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#06101c";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = "800 11px Inter, sans-serif";
        ctx.textAlign = "center";
        const tag = `${wp.label} · ${dist}m`;
        const tw = ctx.measureText(tag).width + 14;
        ctx.fillStyle = "rgba(6, 14, 24, 0.85)";
        ctx.fillRect(-tw / 2, 13, tw, 19);
        ctx.fillStyle = wp.col;
        ctx.fillText(tag, 0, 26);
        ctx.restore();
      }
    }

    // Floating Badges (+Cash, ⚡ CAUGHT, etc.)
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.t -= dt;
      f.y += dt * 0.45;
      if (f.t <= 0) {
        this.floats.splice(i, 1);
        continue;
      }
      const p = this.project(f.x, f.y, f.z);
      if (!p) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (f.t / f.max) * 1.4);
      ctx.font = "800 14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, p[0], p[1]);
      ctx.restore();
    }
  }
}

new HoleshotV2();
