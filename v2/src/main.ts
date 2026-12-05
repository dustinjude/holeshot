import * as THREE from "three";
import type { ActionKind, CamMode, CharacterWardrobe, CourseId, DailyEvent, MissionState, PlayMode, PulseEncounter, SceneChoice, StoryScene, TalkCamAngle, WeatherMode, WorldSpot } from "./types";
import { CAST } from "./data/cast";
import { HERO_OUTFITS, SKIS } from "./data/skis";
import {
  DAILY_EVENTS,
  formatClock,
  GAME_HOURS_PER_REAL_SEC,
  getActiveStoryMission,
  getMateoPartCap,
  getNextEventStatus,
  getSponsorStipend,
  getTodFromHour,
  recordRaceStandings,
  STORY_MISSIONS
} from "./data/campaign";
import { getHotTonightEncounters } from "./data/pulse";
import { getUnplayedSceneForNpc } from "./data/scenes";
import { EngineRenderer } from "./engine/renderer";
import { MiamiWorld } from "./engine/world";
import { CharacterSystem, type CharacterActor } from "./engine/characters";
import { JetSkiSystem } from "./engine/jetski";
import { CoastalAudio } from "./engine/audio";
import { loadSave, persistSave, pullCloudSave } from "./engine/dialogue";
import { GtaHud } from "./ui/hud";
import { GenieModalUI } from "./ui/genieModal";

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

function makeDefaultMission(overrides: Partial<MissionState> = {}): MissionState {
  return {
    kind: "none",
    title: "",
    courseId: "classic",
    laps: 2,
    lap: 1,
    nextGate: 0,
    totalGates: 8,
    trackIdx: 0,
    laneOffset: 0,
    offCourseSec: 0,
    countdown: 0,
    elapsed: 0,
    stake: 0,
    dropIdx: 0,
    totalDrops: 3,
    escapeTimer: 0,
    spotted: false,
    waypoint: null,
    launchRev: 0,
    holeshotResult: null,
    apexCallout: "",
    apexDir: "",
    splitGapText: "",
    splitAhead: true,
    flowLevel: 0,
    slideCharge: 0,
    dragPhase: "stage",
    dragTimer: 0,
    dragReactionMs: 0,
    dragTrimIdx: 0,
    dragTrimLit: false,
    dragTrimHits: 0,
    dragDist: 0,
    dragRivalDist: 0,
    dragRivalSpeed: 0,
    cratesHit: 0,
    cratesTotal: 16,
    crateLives: 3,
    crateTimeLeft: 75,
    crateScore: 0,
    stuntGoal: 0,
    stuntCount: 0,
    photoGoal: 3,
    photoCount: 0,
    heatNum: 1,
    totalHeats: 1,
    ...overrides
  };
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
  private genie: GenieModalUI;

  private mode: PlayMode = "foot";
  private camMode: CamMode = "chase";
  private talkCam: TalkCamAngle = "ots";
  private camYaw = 0;
  private camPitch = 0.24;
  private camSkiYaw = 0;
  private prevPlayerTrackIdx = 0;
  private playerTrackSteps = 0;
  private fpsAvg = 60;
  private camPos = new THREE.Vector3(0, 3.2, 11.4);
  private camLook = new THREE.Vector3(0, 1.4, 5.2);
  private tmpV = new THREE.Vector3();
  private tmpL = new THREE.Vector3();
  private projV = new THREE.Vector3();
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private walkTarget: { x: number; z: number; npcId?: string } | null = null;
  private orbitIdleCd = 0;
  private dragTrimWindow = 0;

  // Dedicated cinema dialogue key & cyan rim fill lights (short-radius portrait fill, zero deck glare)
  private talkKeyLight = new THREE.PointLight(0xffe2be, 0, 3.2, 2.0);
  private talkRimLight = new THREE.PointLight(0x35e2f5, 0, 3.0, 2.0);

  private clock = 0;
  private lastTs = performance.now();
  private clockSyncCd = 0;
  private pulseCd = 26;
  private pulseSeq = 0;
  private lightningCd = 7;
  private pierRoarCd = 0;
  private floats: FloatBadge[] = [];
  private droplets: { x: number; y: number; r: number; a: number }[] = [];
  private gpsTarget: { x: number; z: number; label: string } | null = null;
  private raceSpawning = false;

  private mission: MissionState = makeDefaultMission();

  constructor() {
    this.engine.scene.add(this.talkKeyLight, this.talkRimLight);
    this.audio.radioOn = this.save.radioOn;
    this.chars.setSavedWardrobes(this.save.wardrobe);
    this.applyClockLighting();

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
      onInteractNpc: npc => this.interactWithNpc(npc),
      onOpenDialogue: npc => {
        this.chars.focusId = npc.id;
        this.checkTalkStoryProgress(npc.id);
      },
      onCloseDialogue: () => {
        this.chars.focusId = null;
      },
      onTalkProgress: (npcId, sparkDelta, action) => {
        void sparkDelta;
        void action;
        this.checkTalkStoryProgress(npcId);
      },
      onStartRace: (rivalId, stake, courseId) => void this.startRace(rivalId, stake, { courseId }),
      onStartDrag: (rivalId, stake) => void this.startDragRace(rivalId, stake),
      onDragTap: () => this.handleDragTap(),
      onStartCrates: () => this.startCrateRun(),
      onStartMidnightRun: stake => this.startMidnightRun(stake),
      onStartStoryMission: () => this.startStoryMission(),
      onStartDailyEvent: ev => this.startDailyEvent(ev),
      onSkipToNextEvent: () => this.skipToNextEvent(),
      onAcceptPulse: p => this.acceptPulse(p),
      onPrivateDate: (npcId, dest) => this.startPrivateDate(npcId, dest),
      onEndMission: () => this.endMission("Event ended"),
      onSelectSki: skiId => this.selectOrBuySki(skiId),
      onSelectSkiPaint: paintId => this.selectSkiPaint(paintId),
      onUpgradeSki: part => this.upgradeSki(part),
      onRepairHull: free => this.repairHull(!!free),
      onSelectOutfit: outfitId => this.selectOutfit(outfitId),
      onUpdateWardrobe: (charId, w) => this.updateWardrobe(charId, w),
      onWorldSpot: spot => this.handleWorldSpot(spot),
      onSetWeather: w => this.setWeather(w, true),
      onToggleRadio: () => {
        this.save.radioOn = !this.save.radioOn;
        this.audio.radioOn = this.save.radioOn;
        persistSave(this.save);
      },
      onToggleFollow: id => {
        this.chars.followId = id;
        if (this.mode === "ski") {
          void this.ski.setPassenger(id, id ? this.save.wardrobe[id] : undefined);
        }
      },
      onTeleportTo: (x, z, label) => this.teleport(x, z, label),
      onSetGps: target => {
        this.gpsTarget = target;
        if (target) this.hud.showToast(`GPS pinned: ${target.label}`, 2.2);
        else this.hud.showToast("GPS waypoint cleared", 1.6);
      },
      onOrbitDrag: (dx, dy) => {
        this.orbitIdleCd = 2.6;
        this.camYaw -= dx * 0.0055;
        this.camPitch = Math.max(0.08, Math.min(0.62, this.camPitch + dy * 0.0038));
      },
      onTapWorld: (clientX, clientY) => this.handleTapWorld(clientX, clientY),
      onSelectSceneChoice: (scene, choice) => this.handleSceneChoice(scene, choice),
      onSaveChanged: () => persistSave(this.save),
      onSfx: k => this.audio.sfx(k),
      onOpenGenie: () => {
        this.hud.togglePhone(false);
        void this.genie.open();
      }
    });

    this.genie = new GenieModalUI({
      getCanvas: () => this.glCanvas,
      renderFreshFrame: () => this.engine.render(),
      onActiveChange: active => {
        this.hud.genieOpen = active;
        this.audio.setSuspended(active);
        if (!active) {
          this.lastTs = performance.now();
        }
      },
      onToast: (msg, sec) => this.hud.showToast(msg, sec),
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
      this.ski.setSki(this.save.skiId, this.save.skiPaint)
    ]);
    this.save = cloud;
    this.chars.setSavedWardrobes(this.save.wardrobe);
    this.ski.applySkiPaint(this.save.skiPaint);
    this.applyClockLighting();
    for (const c of this.world.stiltCaches) {
      if (this.save.cachesFound.includes(c.id)) c.found = true;
    }

    // Only load 5 core Bayfront actors on boot (remaining cast lazy-load on proximity -> 3.5x faster boot, zero stalls!)
    await this.chars.spawnCast(undefined, ["rory", "mateo", "camille", "nico", "vale"]);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }

  private applyClockLighting() {
    const tod = getTodFromHour(this.save.clockHour);
    this.save.time = tod;
    this.engine.setClockHour(this.save.clockHour, this.save.weather);
    this.world.setTimeOfDay(tod, this.save.weather === "squall");
  }

  // Real-time Miami clock (1 in-game hour ≈ 50 real seconds) + live daily alerts & spontaneous Miami Pulse DMs
  private updateMiamiClock(dt: number) {
    if (this.hud.anyModalOpen) return;
    this.save.clockHour += dt * GAME_HOURS_PER_REAL_SEC;

    if (this.save.clockHour >= 24) {
      this.save.clockHour -= 24;
      this.save.day += 1;
      this.save.completedEventsToday = [];
      this.save.alertedEventsToday = [];
      // Automatic daily Vale/Quinn sponsor stipend on new day
      const stipend = getSponsorStipend(this.save);
      if (stipend > 0 && this.save.sponsorDayClaimed < this.save.day) {
        this.save.cash += stipend;
        this.save.sponsorDayClaimed = this.save.day;
        this.pushAlert("vale", "Vale", "#ff6fa3", `Day ${this.save.day} sponsor stipend hit your account: +$${stipend.toLocaleString()}.`);
        this.audio.sfx("cash");
      }
      persistSave(this.save);
    }

    // Smooth continuous lighting refresh every 0.35s (zero GPU stutter)
    this.clockSyncCd += dt;
    if (this.clockSyncCd >= 0.35) {
      this.clockSyncCd = 0;
      this.applyClockLighting();
    }

    // Trigger incoming character text alert banners when a daily event opens (or 45m prior!)
    const h = this.save.clockHour;
    for (const ev of DAILY_EVENTS) {
      if (this.save.completedEventsToday.includes(ev.id)) continue;
      if (this.save.alertedEventsToday.includes(ev.id)) continue;
      const minsBefore = (ev.hour - h) * 60;
      if (minsBefore <= 45 && h < ev.endHour) {
        this.save.alertedEventsToday.push(ev.id);
        const hostDef = CAST.find(c => c.id === ev.hostId);
        const msg = minsBefore > 5
          ? `${ev.shortTitle} opens in ${Math.round(minsBefore)}m — ${ev.alertText}`
          : ev.alertText;
        this.pushAlert(ev.hostId, ev.hostName, hostDef?.color || "#ffd15c", msg, ev.id);
        persistSave(this.save);
      }
    }

    // Spontaneous Live Miami Pulse DM Invites during free roam (never interrupts active missions!)
    if (this.mission.kind === "none") {
      this.pulseCd -= dt;
      if (this.pulseCd <= 0) {
        this.pulseCd = 58 + Math.random() * 22;
        const pool = getHotTonightEncounters(this.save, this.pulseSeq++);
        const pick = pool[0];
        if (pick) {
          this.hud.showPulseInvite(pick, 26);
          this.pushAlert(pick.fromId, pick.fromName, pick.color, pick.dm);
          this.audio.sfx("ui");
          persistSave(this.save);
        }
      }
    }
  }

  private pushAlert(fromId: string, fromName: string, color: string, text: string, eventId?: string) {
    const timeStr = formatClock(this.save.clockHour);
    this.save.alerts.unshift({
      id: `${fromId}-${Date.now()}`,
      fromId,
      fromName,
      color,
      text,
      timeStr,
      unread: true,
      eventId
    });
    if (this.save.alerts.length > 12) this.save.alerts = this.save.alerts.slice(0, 12);
    this.hud.showAlertBanner(fromName, text, color, 5.2);
    this.audio.sfx("ui");
  }

  private skipToNextEvent() {
    const next = getNextEventStatus(this.save.clockHour, this.save.completedEventsToday);
    if (!next) return;
    if (next.isLive) {
      this.startDailyEvent(next.event);
      return;
    }
    const targetH = next.event.hour;
    if (targetH <= this.save.clockHour) {
      this.save.day += 1;
      this.save.completedEventsToday = [];
      this.save.alertedEventsToday = [];
    }
    this.save.clockHour = targetH;
    // Match weather cleanly to event time of day
    if (next.event.kind === "run") this.save.weather = "neon_night";
    else if (targetH >= 16.5 && targetH < 20.0) this.save.weather = "chop";
    else if (targetH >= 9.0 && targetH < 16.5) this.save.weather = "glass";
    else this.save.weather = "neon_night";

    this.applyClockLighting();
    const hostDef = CAST.find(c => c.id === next.event.hostId);
    if (!this.save.alertedEventsToday.includes(next.event.id)) {
      this.save.alertedEventsToday.push(next.event.id);
    }
    this.pushAlert(next.event.hostId, next.event.hostName, hostDef?.color || "#ffd15c", next.event.alertText, next.event.id);
    this.hud.showToast(`Skipped to ${formatClock(targetH)} · ${next.event.title} is LIVE!`, 3.0);
    persistSave(this.save);
  }

  private startDailyEvent(ev: DailyEvent) {
    if (ev.hour > this.save.clockHour && ev.hour - this.save.clockHour < 18) {
      this.save.clockHour = ev.hour;
      this.applyClockLighting();
    }
    if (ev.kind === "race" || ev.kind === "qualifier") {
      void this.startRace(undefined, ev.stake, {
        title: ev.title.toUpperCase(),
        laps: ev.kind === "qualifier" ? 2 : 1,
        dailyEventId: ev.id
      });
    } else if (ev.kind === "sponsor") {
      this.startPhotoShoot(ev.stake, ev.title.toUpperCase(), undefined, ev.id);
    } else if (ev.kind === "run") {
      this.startMidnightRun(ev.stake, undefined, ev.id);
    } else if (ev.kind === "date") {
      this.teleport(148, 134, "Sandbar Hangout");
      this.save.heat = 0;
      if (!this.save.completedEventsToday.includes(ev.id)) this.save.completedEventsToday.push(ev.id);
      for (const id of ["sienna", "vale", "dalia", "lux"]) {
        const r = this.save.rels[id];
        if (r) { r.bond = Math.min(100, r.bond + 4); r.spark = Math.min(100, r.spark + 4); }
      }
      this.hud.showBanner("SANDBAR HANGOUT · +BOND & +SPARK", 2.6);
      persistSave(this.save);
    }
  }

  private getStoryTarget(): { x: number; z: number; label: string; isWater: boolean } | null {
    const m = getActiveStoryMission(this.save);
    if (!m) return null;
    if (m.targetKind === "npc" || m.targetKind === "upgrade_or_patch" || m.targetKind === "romance_clash" || m.targetKind === "max_build") {
      const npc = this.chars.npcs.find(n => n.id === m.leadNpcId);
      const x = npc ? npc.x : m.targetPos[0];
      const z = npc ? npc.z : m.targetPos[1];
      return { x, z, label: m.title, isWater: false };
    }
    return { x: m.targetPos[0], z: m.targetPos[1], label: m.title, isWater: true };
  }

  private startStoryMission() {
    const m = getActiveStoryMission(this.save);
    if (!m) {
      this.hud.showToast("You're already the Miami Pro Tour World Champion!", 2.6);
      return;
    }
    if (typeof m.clockHint === "number") {
      this.save.clockHour = m.clockHint;
    }
    if (m.weatherHint) {
      this.save.weather = m.weatherHint;
    }
    this.applyClockLighting();

    if (m.targetKind === "npc" || m.targetKind === "upgrade_or_patch" || m.targetKind === "romance_clash" || m.targetKind === "max_build") {
      const npc = this.chars.npcs.find(n => n.id === m.leadNpcId);
      const tx = npc ? npc.x : m.targetPos[0];
      const tz = npc ? npc.z : m.targetPos[1];
      this.teleport(tx, tz + 2.0, m.title);
      if (npc) {
        this.hud.openDialogue(npc, this.save, this.chars);
      }
    } else if (m.targetKind === "race" || m.targetKind === "stunt_race") {
      const rc = m.raceConfig!;
      const totalHeats = rc.heats || 1;
      const heatNum = Math.min(totalHeats, this.save.semiHeatWins + 1);
      void this.startRace(rc.rivalId, rc.stake, {
        title: m.title.toUpperCase(),
        laps: rc.laps,
        storyMissionId: m.id,
        stuntGoal: rc.stuntGoal || 0,
        heatNum,
        totalHeats
      });
    } else if (m.targetKind === "photo_shoot") {
      this.startPhotoShoot(m.rewardCash, m.title.toUpperCase(), m.id);
    } else if (m.targetKind === "run") {
      this.startMidnightRun(m.rewardCash, m.id);
    } else if (m.targetKind === "escape_chopper") {
      this.startChopperEscape(m.id, m.rewardCash);
    }
  }

  private completeStoryMission(missionId: string): string | null {
    const active = getActiveStoryMission(this.save);
    if (!active || active.id !== missionId) return null;

    this.save.cash += active.rewardCash;
    this.save.rep += active.rewardRep;
    this.save.storyIdx = Math.min(STORY_MISSIONS.length, active.index + 1);
    // Boost lead character Bond & Trust naturally as story chapters progress
    const leadRel = this.save.rels[active.leadNpcId];
    if (leadRel) {
      leadRel.bond = Math.min(100, leadRel.bond + 8);
      leadRel.trust = Math.min(100, leadRel.trust + 10);
    }
    const next = getActiveStoryMission(this.save);
    const msg = next
      ? `MISSION COMPLETE: ${active.title} · Next: ${next.title}`
      : `🏆 WORLD CHAMPION! You took Camille's Miami Pro Tour Crown!`;
    this.audio.sfx("cash");
    this.hud.showBanner(`★ ${active.title.toUpperCase()} COMPLETE!`, 3.2);
    if (next) {
      const nextHost = CAST.find(c => c.id === next.leadNpcId);
      this.pushAlert(
        next.leadNpcId,
        nextHost?.name || "Rory",
        nextHost?.color || "#ffd15c",
        `Next up (Ch.${next.chapter}): ${next.shortObj}`
      );
    }
    persistSave(this.save);
    return msg;
  }

  private checkTalkStoryProgress(npcId: string) {
    const active = getActiveStoryMission(this.save);
    if (!active) return;
    if (active.id === "ch1_rory_brief" && npcId === "rory") {
      this.completeStoryMission("ch1_rory_brief");
    } else if (active.id === "ch3_marina_clash" && ["sienna", "vale", "dalia", "lux", "jali", "camille", "marlo", "nour", "ari", "yoyi"].includes(npcId)) {
      this.completeStoryMission("ch3_marina_clash");
    }
  }

  private checkBuildStoryProgress() {
    const active = getActiveStoryMission(this.save);
    if (!active) return;
    if (active.id === "ch1_mateo_tune") {
      const totalUp = this.save.upgrades.engine + this.save.upgrades.pump + this.save.upgrades.hull;
      if (this.save.hull >= 99 || totalUp >= 1) {
        this.completeStoryMission("ch1_mateo_tune");
      }
    } else if (active.id === "ch4_max_build") {
      const totalUp = this.save.upgrades.engine + this.save.upgrades.pump + this.save.upgrades.hull;
      if (totalUp >= 6 || this.save.ownedSkis.length >= 2) {
        this.completeStoryMission("ch4_max_build");
      }
    }
  }

  private updateWardrobe(charId: string, w: CharacterWardrobe) {
    this.save.wardrobe[charId] = w;
    this.chars.applyCharacterWardrobe(charId, w);
    if (this.ski.passengerId === charId) {
      void this.ski.setPassenger(charId, w);
    }
    persistSave(this.save);
  }

  private handleWorldSpot(spot: WorldSpot) {
    const boostNearbyRomance = (sparkGain: number, bondGain: number, trustGain = 0) => {
      const targetIds = new Set<string>();
      if (this.chars.followId) targetIds.add(this.chars.followId);
      for (const n of this.chars.npcs) {
        if (Math.hypot(n.x - spot.x, n.z - spot.z) < 22) targetIds.add(n.id);
      }
      for (const id of targetIds) {
        const rel = this.save.rels[id];
        const def = CAST.find(c => c.id === id);
        if (!rel) continue;
        rel.bond = Math.min(100, rel.bond + bondGain);
        if (trustGain) rel.trust = Math.min(100, rel.trust + trustGain);
        if (def?.rom) rel.spark = Math.min(100, rel.spark + sparkGain);
        if (rel.spark >= 68 && def?.rom) rel.mood = "up";
      }
      return targetIds.size;
    };

    if (spot.id === "bar") {
      if (this.save.cash < 150) {
        this.audio.sfx("alert");
        this.hud.showToast("Need $150 to buy a round at Vice Bar!", 2.4);
        return;
      }
      this.save.cash -= 150;
      const cnt = this.chars.triggerCrowdReaction(spot.x, spot.z, "bar_round", this.save.rels);
      this.pushFloat(spot.x, 2.25, spot.z, "🍸 ROUND BOUGHT!", "#ff4fa3");
      this.audio.sfx("cash");
      this.hud.showToast(`Bought a round at Vice Bar! +6 Bond with ${cnt || "nearby"} crew`, 2.8);
      persistSave(this.save);
    } else if (spot.id === "vip_lounge") {
      if (this.save.cash < 350) {
        this.audio.sfx("alert");
        this.hud.showToast("Need $350 for Velvet VIP Champagne!", 2.4);
        return;
      }
      this.save.cash -= 350;
      this.save.rep += 40;
      const cnt = boostNearbyRomance(12, 10, 4);
      this.chars.triggerCrowdReaction(spot.x, spot.z, "bar_round", this.save.rels);
      this.pushFloat(spot.x, 2.25, spot.z, "🥂 VELVET VIP! +12 SPARK", "#ff4fa3");
      this.audio.sfx("cash");
      this.hud.showToast(`Popped champagne in Velvet VIP! +12 Spark & +40 Rep (${cnt || "crew"} hooked)`, 3.0);
      persistSave(this.save);
    } else if (spot.id === "stage") {
      this.world.pulseStageBoost = 5.0;
      const cnt = this.chars.triggerCrowdReaction(spot.x, spot.z, "stage_hype");
      this.save.rep += 15;
      this.pushFloat(spot.x, 2.25, spot.z, "🎵 +15 REP", "#35e2f5");
      this.audio.sfx("go");
      this.hud.showToast(`Hyped East Sound Stage! (${cnt} vibing · +15 Rep)`, 2.6);
      persistSave(this.save);
    } else if (spot.id === "bay7") {
      if (this.save.hull >= 100) {
        this.hud.showToast("Your jet ski hull is already 100% mint!", 2.0);
        return;
      }
      this.repairHull((this.save.rels["mateo"]?.bond || 0) >= 40 || this.save.weather === "squall");
    } else if (spot.id === "campfire") {
      this.save.heat = 0;
      boostNearbyRomance(6, 5, 2);
      this.pushFloat(spot.x, 2.25, spot.z, "🔥 HEAT CLEARED", "#ffd15c");
      this.audio.sfx("ui");
      this.hud.showToast("Chilled by the Sandbar fire! Wanted heat cleared.", 2.6);
      persistSave(this.save);
    } else if (spot.id === "tiki_bar") {
      if (this.save.cash < 180) {
        this.audio.sfx("alert");
        this.hud.showToast("Need $180 for a Sandbar Tiki Rum round!", 2.4);
        return;
      }
      this.save.cash -= 180;
      this.save.rep += 25;
      this.save.heat = Math.max(0, this.save.heat - 1.5);
      boostNearbyRomance(10, 8, 2);
      this.pushFloat(spot.x, 2.25, spot.z, "🍹 TIKI RUM! +10 SPARK", "#ff863b");
      this.audio.sfx("cash");
      this.hud.showToast("Sunset Tiki Rum toast at Sandbar Club! +10 Spark & +25 Rep", 2.8);
      persistSave(this.save);
    } else if (spot.id === "jacuzzi") {
      if (this.save.cash < 600) {
        this.audio.sfx("alert");
        this.hud.showToast("Need $600 for The Lantern VIP Jacuzzi & Bottle Service!", 2.4);
        return;
      }
      this.save.cash -= 600;
      this.save.rep += 80;
      this.save.heat = 0;
      boostNearbyRomance(16, 12, 6);
      this.pushFloat(spot.x, 2.25, spot.z, "🫧 THE LANTERN VIP! +16 SPARK", "#ff5c8a");
      this.audio.sfx("cash");
      this.hud.showBanner("THE LANTERN JACUZZI · +16 SPARK · +80 REP", 2.8);
      persistSave(this.save);
    } else if (spot.id === "reef_dice") {
      this.hud.openReefDice(this.save);
    } else if (spot.id === "overlook") {
      this.save.heat = 0;
      this.save.rep += 35;
      boostNearbyRomance(15, 10, 12);
      this.pushFloat(spot.x, 2.25, spot.z, "🌙 +15 SPARK · +12 TRUST", "#2dd4bf");
      this.audio.sfx("go");
      this.hud.showBanner("CAPE FLORIDA OVERLOOK · ELECTRIC CHEMISTRY", 2.8);
      persistSave(this.save);
    }
  }

  private interactWithNpc(npc: CharacterActor) {
    this.walkTarget = null;
    this.world.hideWalkRing();
    void this.chars.ensureNpcLoaded(npc.id);
    const pic = this.chars.ensurePortrait(npc.id);
    const scene = getUnplayedSceneForNpc(npc.id, this.save.scenesPlayed);
    if (scene) {
      this.chars.focusId = npc.id;
      this.hud.openStoryScene(scene, pic);
      return;
    }
    this.hud.openDialogue(npc, this.save, this.chars);
  }

  private handleSceneChoice(scene: StoryScene, choice: SceneChoice) {
    if (!this.save.scenesPlayed.includes(scene.id)) {
      this.save.scenesPlayed.push(scene.id);
    }
    if (choice.cashDelta) this.save.cash = Math.max(0, this.save.cash + choice.cashDelta);
    if (choice.repDelta) this.save.rep += choice.repDelta;
    if (choice.heatDelta) this.save.heat = Math.max(0, Math.min(5, this.save.heat + choice.heatDelta));

    const rel = this.save.rels[scene.npcId];
    if (rel) {
      if (choice.bondDelta) rel.bond = Math.max(0, Math.min(100, rel.bond + choice.bondDelta));
      if (choice.trustDelta) rel.trust = Math.max(0, Math.min(100, rel.trust + choice.trustDelta));
      if (choice.sparkDelta) rel.spark = Math.max(0, Math.min(100, rel.spark + choice.sparkDelta));
      if (choice.grudgeDelta) rel.grudge = Math.max(0, Math.min(100, rel.grudge + choice.grudgeDelta));
      if ((choice.sparkDelta || 0) >= 8) rel.mood = "up";
    }
    this.chars.focusId = null;
    this.audio.sfx(choice.cashDelta && choice.cashDelta > 0 ? "cash" : "go");
    this.hud.showToast(choice.outcome, 3.4);
    persistSave(this.save);

    const npc = this.chars.npcs.find(n => n.id === scene.npcId);
    if (choice.followUp === "drag") {
      void this.startDragRace(scene.npcId, choice.followUpStake || 2500);
    } else if (choice.followUp === "grudge") {
      void this.startRace(scene.npcId, choice.followUpStake || 3000);
    } else if (choice.followUp === "run") {
      this.startMidnightRun(choice.followUpStake || 4800);
    } else if (choice.followUp === "crates") {
      this.startCrateRun();
    } else if (choice.followUp === "date_yacht") {
      this.startPrivateDate(scene.npcId, "yacht");
    } else if (choice.followUp === "date_overlook") {
      this.startPrivateDate(scene.npcId, "overlook");
    } else if (choice.followUp === "talk" && npc) {
      this.hud.openDialogue(npc, this.save, this.chars);
    }
  }

  private handleTapWorld(clientX: number, clientY: number) {
    if (this.mode !== "foot" || this.hud.anyModalOpen) return;
    const ndc = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.engine.camera);

    // 1. Check if the player tapped directly on a 3D character!
    const pl = this.chars.player;
    let bestNpc: CharacterActor | null = null;
    let bestRayDist = Infinity;
    const npcCenter = new THREE.Vector3();
    for (const n of this.chars.npcs) {
      if (!n.group.visible) continue;
      if (Math.hypot(n.x - pl.x, n.z - pl.z) > 28) continue;
      npcCenter.set(n.x, 1.05, n.z);
      const dRay = this.raycaster.ray.distanceToPoint(npcCenter);
      if (dRay < 1.15 && dRay < bestRayDist) {
        bestRayDist = dRay;
        bestNpc = n;
      }
    }
    if (bestNpc) {
      this.audio.sfx("ui");
      if (Math.hypot(bestNpc.x - pl.x, bestNpc.z - pl.z) < 3.4) {
        this.interactWithNpc(bestNpc);
      } else {
        this.walkTarget = { x: bestNpc.x, z: bestNpc.z, npcId: bestNpc.id };
        this.world.showWalkRing(bestNpc.x, bestNpc.z);
      }
      return;
    }

    // 2. Otherwise tap any walkable deck/sandbar/yacht surface to walk there!
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      if (Math.hypot(hit.x - pl.x, hit.z - pl.z) > 36) return;
      if (this.world.isWalkable(hit.x, hit.z)) {
        this.walkTarget = { x: hit.x, z: hit.z };
        this.world.showWalkRing(hit.x, hit.z);
        this.audio.sfx("ui");
      }
    }
  }

  private acceptPulse(p: PulseEncounter) {
    if (typeof p.clockHint === "number") this.save.clockHour = p.clockHint;
    if (p.weatherHint) this.save.weather = p.weatherHint;
    this.applyClockLighting();

    if (p.kind === "grudge_race") {
      void this.startRace(p.fromId, p.stake || 2800, {
        title: p.title.toUpperCase(),
        laps: p.stake >= 3000 ? 2 : 1
      });
    } else if (p.kind === "midnight_run") {
      this.startMidnightRun(p.stake || 4800);
    } else if (p.kind === "photo_shoot") {
      this.startPhotoShoot(p.stake || 2900, p.title.toUpperCase());
    } else if (p.kind === "stunt_jam") {
      void this.startRace(p.fromId, p.stake || 3000, {
        title: p.title.toUpperCase(),
        laps: 1,
        stuntGoal: 2
      });
    } else {
      const npc = this.chars.npcs.find(n => n.id === p.fromId);
      this.teleport(p.destPos[0], p.destPos[1], p.destLabel);
      if (npc) {
        npc.x = p.destPos[0] + 1.5;
        npc.z = p.destPos[1] - 1.6;
        npc.group.position.set(npc.x, 0, npc.z);
        npc.group.visible = true;
        this.chars.followId = npc.id;
        const rel = this.save.rels[npc.id];
        if (rel) {
          rel.bond = Math.min(100, rel.bond + 6);
          if (CAST.find(c => c.id === npc.id)?.rom) rel.spark = Math.min(100, rel.spark + 8);
        }
        this.hud.showBanner(`🔥 ${p.title.toUpperCase()}`, 2.6);
        this.interactWithNpc(npc);
      }
      persistSave(this.save);
    }
  }

  private startPrivateDate(npcId: string, dest: "yacht" | "overlook") {
    const npc = this.chars.npcs.find(n => n.id === npcId);
    const def = CAST.find(c => c.id === npcId);
    this.save.weather = "neon_night";
    this.save.clockHour = 21.5;
    this.applyClockLighting();

    const pos: [number, number] = dest === "yacht" ? [86.0, 136.0] : [175.0, 243.0];
    const label = dest === "yacht" ? "The Lantern Private Yacht Date" : "Cape Florida Moonlit Overlook";
    this.teleport(pos[0], pos[1], label);

    if (npc) {
      this.chars.followId = npc.id;
      npc.x = pos[0] + 1.35;
      npc.z = pos[1] - 1.45;
      npc.group.position.set(npc.x, 0, npc.z);
      npc.group.visible = true;
      const rel = this.save.rels[npc.id];
      if (rel) {
        rel.bond = Math.min(100, rel.bond + 8);
        rel.trust = Math.min(100, rel.trust + 6);
        rel.spark = Math.min(100, rel.spark + 12);
        rel.mood = "up";
      }
      this.audio.sfx("go");
      this.hud.showBanner(`♥ PRIVATE DATE W/ ${(def?.name || npcId).toUpperCase()} · +12 SPARK`, 3.0);
      this.hud.openDialogue(npc, this.save, this.chars);
      persistSave(this.save);
    }
  }

  private setWeather(w: WeatherMode, saveIt: boolean) {
    this.save.weather = w;
    if (w === "glass") this.save.clockHour = 13.0;
    else if (w === "chop") this.save.clockHour = 17.6;
    else if (w === "neon_night") this.save.clockHour = 22.0;
    this.applyClockLighting();
    if (saveIt) persistSave(this.save);
  }

  private boardSki() {
    this.walkTarget = null;
    this.world.hideWalkRing();
    this.mode = "ski";
    this.chars.player.group.visible = false;
    this.ski.setRiderVisible(true);
    const fid = this.chars.followId;
    void this.ski.setPassenger(fid, fid ? this.save.wardrobe[fid] : undefined);
    this.camYaw = this.ski.yaw + Math.PI;
    this.audio.sfx("boost");
    if (this.mission.kind === "none") {
      if (this.save.controlMode === "autosteer") {
        this.hud.showToast("AUTO-GAS ON! Hold Left/Right half to carve · Both to brake · Tap ⚡ BOOST!", 3.2);
      } else if (fid) {
        const comp = this.chars.npcs.find(n => n.id === fid);
        this.hud.showToast(`${comp?.def?.name || fid} hopped on back! Carve & boost across the bay.`, 3.0);
      } else {
        this.hud.showToast("Open water! Ride to The Lantern, Sandbar, Stiltsville, or Lighthouse to step off!", 3.0);
      }
    }
  }

  private stepOffSki() {
    this.walkTarget = null;
    this.world.hideWalkRing();
    const dest = this.world.getDockingDestination(this.ski.x, this.ski.z) || {
      id: "marina",
      name: "Bayfront Marina",
      footPos: [0, 9.2] as [number, number],
      skiPos: [0, 14.5] as [number, number],
      skiYaw: 0
    };
    this.mode = "foot";
    this.ski.resetMotion(dest.skiPos[0], dest.skiPos[1], dest.skiYaw, 0);
    this.ski.setRiderVisible(false);
    void this.ski.setPassenger(null);
    this.chars.player.group.visible = true;
    this.chars.player.x = dest.footPos[0];
    this.chars.player.z = dest.footPos[1];
    this.chars.player.group.position.set(this.chars.player.x, 0, this.chars.player.z);
    this.snapFootCamera(this.chars.player.x, this.chars.player.z, dest.id);

    if (this.chars.followId) {
      const comp = this.chars.npcs.find(n => n.id === this.chars.followId);
      if (comp) {
        comp.x = this.chars.player.x + 1.5;
        comp.z = this.chars.player.z - 0.8;
        comp.group.position.set(comp.x, 0, comp.z);
        comp.group.visible = true;
        this.hud.showToast(`Stepped onto ${dest.name} with ${comp.def?.name || comp.id}!`, 2.6);
        return;
      }
    }
    this.hud.showToast(`Stepped onto ${dest.name}`, 2.4);
  }

  private snapFootCamera(x: number, z: number, destId?: string) {
    let lookX = x;
    let lookZ = z - 6;
    let dist = window.innerWidth < window.innerHeight ? 5.6 : 4.8;
    let yawBias = 0;
    if (destId === "yacht") { lookX = this.world.lanternCenter.x; lookZ = this.world.lanternCenter.y - 4.0; }
    else if (destId === "stiltsville") {
      // Clear open-deck angle toward Velvet Dice table & Teo (zero wooden canopy pillar in camera!)
      lookX = this.world.stiltsvilleCenter.x;
      lookZ = this.world.stiltsvilleCenter.y - 1.0;
      dist = 4.35;
      yawBias = 0.28;
    }
    else if (destId === "lighthouse") { lookX = this.world.lighthouseCenter.x; lookZ = this.world.lighthouseCenter.y + 4.0; }
    else if (destId === "sandbar") { lookX = this.world.sandbarCenter.x; lookZ = this.world.sandbarCenter.y; }
    else if (destId === "marina") { lookX = 0; lookZ = -8; }

    const toFocusYaw = Math.atan2(lookX - x, lookZ - z);
    this.chars.player.yaw = toFocusYaw;
    this.chars.player.group.rotation.y = toFocusYaw;
    this.camYaw = toFocusYaw + Math.PI + yawBias;
    this.camPitch = 0.22;
    const horiz = Math.cos(this.camPitch) * dist;
    const h = 1.52 + Math.sin(this.camPitch) * dist * 1.28;
    this.camPos.set(x + Math.sin(this.camYaw) * horiz, h, z + Math.cos(this.camYaw) * horiz);
    this.camLook.set(x - Math.sin(this.camYaw) * 1.1, 1.42, z - Math.cos(this.camYaw) * 1.1);
  }

  private teleport(x: number, z: number, label: string) {
    this.endMission("");
    this.walkTarget = null;
    this.world.hideWalkRing();
    this.mode = "foot";
    this.ski.setRiderVisible(false);
    void this.ski.setPassenger(null);
    this.chars.player.group.visible = true;
    this.chars.player.x = x;
    this.chars.player.z = z;
    this.chars.player.group.position.set(x, 0, z);
    const dest = this.world.getDockingDestination(x, z);
    if (dest) {
      this.ski.resetMotion(dest.skiPos[0], dest.skiPos[1], dest.skiYaw, 0);
    } else {
      this.ski.resetMotion(0, 14.5, 0, 0);
    }
    this.snapFootCamera(x, z, dest?.id);
    // Immediately queue lazy-load for any offshore/local NPCs standing at this destination!
    for (const n of this.chars.npcs) {
      if (!n.rigWrap && Math.hypot(n.x - x, n.z - z) < 42) {
        void this.chars.ensureNpcLoaded(n.id);
      }
    }
    if (this.chars.followId) {
      const comp = this.chars.npcs.find(n => n.id === this.chars.followId);
      if (comp) {
        comp.x = x + 1.4;
        comp.z = z - 0.8;
        comp.group.position.set(comp.x, 0, comp.z);
        comp.group.visible = true;
      }
    }
    this.hud.showToast(`Arrived at ${label}`, 2.2);
  }

  private snapSkiCamera(yaw: number, isDrag = false) {
    this.camSkiYaw = yaw;
    if (isDrag) {
      this.camPos.set(0, 3.35, 21.8);
      this.camLook.set(0, 0.85, 60.0);
    } else {
      const dist = 7.2;
      this.camPos.set(
        this.ski.x - Math.sin(yaw) * dist,
        1.95,
        this.ski.z - Math.cos(yaw) * dist
      );
      this.camLook.set(
        this.ski.x + Math.sin(yaw) * 10.5,
        0.55,
        this.ski.z + Math.cos(yaw) * 10.5
      );
    }
  }

  private async startRace(
    grudgeRivalId?: string,
    customStake?: number,
    opts?: { title?: string; laps?: number; courseId?: CourseId; storyMissionId?: string; dailyEventId?: string; stuntGoal?: number; heatNum?: number; totalHeats?: number }
  ) {
    this.endMission("");
    const courseId: CourseId = opts?.courseId || "classic";
    this.world.setCourse(courseId);
    this.world.setRaceGatesVisible(true);
    const grid = this.world.getStartGridPos();
    const g0 = this.world.raceGates[0];
    const stake = customStake || (grudgeRivalId ? 2500 : 3500);
    const courseTitle =
      courseId === "star_island" ? "STAR ISLAND BLITZ"
      : courseId === "stiltsville" ? "STILTSVILLE REEF SLALOM"
      : "BAYFRONT GRAND PRIX";

    this.boardSki();
    this.ski.resetMotion(grid.x, grid.z, grid.yaw, 0, grid.trackIdx);
    this.ski.boostMeter = 1;
    this.prevPlayerTrackIdx = grid.trackIdx;
    this.playerTrackSteps = 0;
    this.snapSkiCamera(grid.yaw, false);

    this.mission = makeDefaultMission({
      kind: grudgeRivalId ? "grudge" : "race",
      courseId,
      title: opts?.title || (grudgeRivalId ? `GRUDGE VS ${grudgeRivalId.toUpperCase()} · $${stake.toLocaleString()}` : courseTitle),
      storyMissionId: opts?.storyMissionId,
      dailyEventId: opts?.dailyEventId,
      rivalId: grudgeRivalId,
      laps: opts?.laps || (grudgeRivalId ? 1 : 2),
      totalGates: this.world.raceGates.length,
      trackIdx: grid.trackIdx,
      countdown: 3.4,
      stake,
      totalDrops: 0,
      waypoint: [g0.x, g0.z],
      stuntGoal: opts?.stuntGoal || 0,
      heatNum: opts?.heatNum || 1,
      totalHeats: opts?.totalHeats || 1
    });

    // Wait for rival skis to appear on the water BEFORE beginning 3-2-1 lights so the grid is visibly packed!
    this.raceSpawning = true;
    try {
      await this.ski.spawnRaceField(this.world, grudgeRivalId, this.save);
    } finally {
      this.raceSpawning = false;
    }
    if (this.mission.kind !== "race" && this.mission.kind !== "grudge") return;
    this.mission.countdown = 3.2;
    this.hud.showBanner(this.mission.title, 1.5);
    this.audio.sfx("beep");
  }

  private async startDragRace(rivalId: string, stake: number) {
    this.endMission("");
    this.world.setRaceGatesVisible(false);
    this.world.setDragStripVisible(true);
    this.dragTrimWindow = 0;
    this.boardSki();
    this.ski.resetMotion(-1.65, 34, 0, 0);
    this.ski.boostMeter = 1;
    this.snapSkiCamera(0, true);

    this.mission = makeDefaultMission({
      kind: "drag",
      title: `1,000-FT DRAG VS ${rivalId.toUpperCase()} · $${stake.toLocaleString()}`,
      rivalId,
      stake,
      dragPhase: "stage",
      dragTimer: 0,
      dragReactionMs: 0,
      dragTrimIdx: 0,
      dragTrimLit: false,
      dragTrimHits: 0,
      dragDist: 0,
      dragRivalDist: 0,
      dragRivalSpeed: 0
    });

    // Ensure rival ski is loaded & visibly staged in the right lane BEFORE starting the Christmas tree!
    this.raceSpawning = true;
    try {
      await this.ski.spawnDragRival(rivalId);
    } finally {
      this.raceSpawning = false;
    }
    if (this.mission.kind !== "drag") return;
    this.mission.dragTimer = 0;
    this.hud.showBanner(`1,000-FT PRO DRAG VS ${rivalId.toUpperCase()}`, 1.4);
    this.audio.sfx("beep");
  }

  private handleDragTap() {
    const m = this.mission;
    if (m.kind !== "drag") return;
    if (m.dragPhase === "stage" || m.dragPhase === "amber") {
      // Red-light foul penalty! Brief 0.65s bog then live chase so the race stays thrilling
      m.dragPhase = "foul";
      m.dragTimer = 0;
      this.audio.sfx("alert");
      this.hud.showBanner("RED LIGHT FOUL! STALLED ON LAUNCH!", 1.4);
      return;
    }
    if (m.dragPhase === "green") {
      if (m.dragReactionMs === 0) {
        m.dragReactionMs = Math.max(45, Math.round(m.elapsed * 1000));
        if (m.dragReactionMs <= 260) {
          this.ski.speed = Math.max(this.ski.speed, 22);
          this.ski.apexSurge = 1.25;
          this.audio.sfx("boost");
          this.hud.showBanner(`⚡ ${m.dragReactionMs}ms PRO HOLESHOT!`, 1.4);
        } else {
          this.ski.speed = Math.max(this.ski.speed, 14);
          this.audio.sfx("go");
          this.hud.showBanner(`LAUNCH ${m.dragReactionMs}ms!`, 1.1);
        }
      } else if (m.dragTrimLit) {
        m.dragTrimLit = false;
        m.dragTrimIdx++;
        m.dragTrimHits++;
        this.dragTrimWindow = 0;
        this.ski.apexSurge = 1.05;
        this.audio.sfx("boost");
        this.hud.showBanner(`⚡ PERFECT TRIM SHIFT ${m.dragTrimHits}/3!`, 1.1);
      }
    }
  }

  private startCrateRun() {
    this.endMission("");
    this.world.setRaceGatesVisible(false);
    this.world.spawnCrateField();
    const first = this.world.crates[0];
    this.mission = makeDefaultMission({
      kind: "crates",
      title: "BISCAYNE CRATE SMASH & RAMPS",
      cratesHit: 0,
      cratesTotal: this.world.crates.length,
      crateLives: 3,
      crateTimeLeft: 75,
      crateScore: 0,
      stake: 3500,
      waypoint: first ? [first.x, first.z] : null
    });
    this.boardSki();
    this.ski.resetMotion(0, 32, 0, 10);
    this.ski.boostMeter = 1;
    this.hud.showBanner("SMASH 16 CRATES · HIT RAMPS FOR GOLD · DODGE MINES!", 2.5);
    this.audio.sfx("go");
  }

  private startPhotoShoot(stake: number, title: string, storyMissionId?: string, dailyEventId?: string) {
    this.endMission("");
    this.boardSki();
    this.ski.resetMotion(34, 84, 0.72, 10);
    for (const pp of this.world.photoPasses) pp.cd = 0;
    const p0 = this.world.photoPasses[0];
    this.mission = makeDefaultMission({
      kind: "photo_shoot",
      title,
      storyMissionId,
      dailyEventId,
      laps: 1,
      totalGates: 0,
      stake,
      totalDrops: 0,
      waypoint: p0 ? [p0.x, p0.z] : [82, 138],
      photoGoal: this.world.photoPasses.length
    });
    this.hud.showBanner("STAR ISLAND SHOOT · HIT 3 PINK RINGS!", 2.4);
    this.audio.sfx("go");
  }

  private startChopperEscape(storyMissionId: string, stake: number) {
    this.endMission("");
    this.save.weather = "neon_night";
    this.save.clockHour = 23.0;
    this.applyClockLighting();
    this.boardSki();
    this.ski.resetMotion(-36, 115, -1.1, 16);
    this.save.heat = 3.4;
    this.mission = makeDefaultMission({
      kind: "escape",
      title: "STILTSVILLE CHOPPER SWEEP",
      storyMissionId,
      laps: 1,
      totalGates: 0,
      stake,
      totalDrops: 0,
      escapeTimer: 10,
      spotted: true,
      waypoint: [this.world.stiltsvilleCenter.x, this.world.stiltsvilleCenter.y],
      photoGoal: 0
    });
    this.hud.showBanner("3★ CHOPPER SWEEP · HEAD FOR STILTSVILLE!", 2.6);
    this.audio.sfx("alert");
  }

  private startMidnightRun(customStake?: number, storyMissionId?: string, dailyEventId?: string) {
    this.endMission("");
    this.setWeather("neon_night", true);
    this.boardSki();
    this.ski.resetMotion(0, 22, 0, 6);
    this.world.dropPoints.forEach((d, i) => (d.mesh.visible = i === 0));
    const d0 = this.world.dropPoints[0];
    this.mission = makeDefaultMission({
      kind: "run",
      title: "BOYD'S MIDNIGHT BAY RUN",
      storyMissionId,
      dailyEventId,
      laps: 1,
      totalGates: 0,
      stake: customStake || 4500,
      totalDrops: this.world.dropPoints.length,
      escapeTimer: 12,
      waypoint: [d0.x, d0.z],
      photoGoal: 0
    });
    this.save.heat = Math.max(this.save.heat, 3);
    this.hud.showBanner("MIDNIGHT RUN · DODGE CHOPPER & PATROL", 2.4);
    this.audio.sfx("alert");
  }

  private endMission(msg: string) {
    this.raceSpawning = false;
    this.floats.length = 0;
    this.hud.clearBanner();
    this.ski.clearRaceField();
    this.world.setDragStripVisible(false);
    this.world.setRaceGatesVisible(true);
    this.world.clearCrateField();
    for (const d of this.world.dropPoints) d.mesh.visible = false;
    this.mission.kind = "none";
    this.mission.waypoint = null;
    this.mission.spotted = false;
    this.mission.apexCallout = "";
    this.mission.splitGapText = "";
    this.mission.flowLevel = 0;
    this.mission.slideCharge = 0;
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
    void this.ski.setSki(def.id, this.save.skiPaint);
    this.checkBuildStoryProgress();
    persistSave(this.save);
  }

  private selectSkiPaint(paintId: string) {
    this.save.skiPaint = paintId;
    this.ski.applySkiPaint(paintId);
    persistSave(this.save);
    this.hud.showToast(`Hull livery updated!`, 1.8);
  }

  private upgradeSki(part: "engine" | "pump" | "hull") {
    const lv = this.save.upgrades[part];
    if (lv >= 5) return;
    const cap = getMateoPartCap(this.save);
    if (lv >= cap.maxStage) {
      this.audio.sfx("alert");
      this.hud.showToast(`Locked by Mateo! ${cap.nextHint}`, 3.0);
      return;
    }
    const cost = 1400 + lv * 1200;
    if (this.save.cash < cost) {
      this.audio.sfx("alert");
      this.hud.showToast(`Need $${cost.toLocaleString()} for stage ${lv + 1}`, 2.4);
      return;
    }
    this.save.cash -= cost;
    this.save.upgrades[part] = lv + 1;
    // Tuning with Mateo builds his Trust automatically!
    const mRel = this.save.rels["mateo"];
    if (mRel) {
      mRel.trust = Math.min(100, mRel.trust + 7);
      mRel.bond = Math.min(100, mRel.bond + 5);
    }
    this.audio.sfx("cash");
    this.hud.showToast(`Upgraded ${part.toUpperCase()} to LV ${lv + 1}! (+7 Mateo Trust)`, 2.5);
    this.checkBuildStoryProgress();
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
    const mRel = this.save.rels["mateo"];
    if (mRel) {
      mRel.trust = Math.min(100, mRel.trust + 6);
      mRel.bond = Math.min(100, mRel.bond + 4);
    }
    this.audio.sfx("cash");
    this.hud.showToast(free ? "Mateo patched your hull on the house (100%)!" : `Hull patched to 100% (-$${cost})`, 2.4);
    this.checkBuildStoryProgress();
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
      if (this.raceSpawning) return;
      if (m.countdown > 0) {
        const prev = Math.ceil(m.countdown);
        m.countdown = Math.max(0, m.countdown - dt);
        const cur = Math.ceil(m.countdown);
        if (cur !== prev) {
          if (cur > 0) {
            this.hud.showBanner(String(cur), 0.9);
            this.audio.sfx("beep");
          } else {
            const hs = this.ski.fireHoleshotLaunch(m);
            this.hud.showBanner(
              hs === "perfect" ? "⚡ PERFECT HOLESHOT! GO!!" : hs === "good" ? "GOOD LAUNCH! GO!!" : "GO!!",
              1.35
            );
            this.audio.sfx(hs === "perfect" ? "boost" : "go");
          }
        }
        return;
      }

      m.elapsed += dt;
      const g = this.world.raceGates[m.nextGate];
      const distToGate = Math.hypot(this.ski.x - g.x, this.ski.z - g.z);
      const N = this.world.trackPts.length;
      const curIdx = this.ski.trackIdx;
      const stepDelta = N > 0 ? (curIdx - this.prevPlayerTrackIdx + N) % N : 0;
      if (stepDelta > 0 && stepDelta < N / 2) {
        this.playerTrackSteps += stepDelta;
      }

      // Crisp Turn Apex Callout within 54m of every gate (right as you set up the turn!)
      if (distToGate < 54) {
        if (g.turnDir === "start") {
          m.apexCallout = m.lap >= m.laps && m.nextGate === 0 ? "🏁 FINISH ARCH" : "🏁 START / FINISH";
          m.apexDir = "finish";
        } else if (g.turnDir === "left") {
          m.apexCallout = g.turnSharp ? "◀ SHARP LEFT" : "◀ WIDE LEFT";
          m.apexDir = "left";
        } else {
          m.apexCallout = g.turnSharp ? "▶ SHARP RIGHT" : "▶ WIDE RIGHT";
          m.apexDir = "right";
        }
      } else {
        m.apexCallout = "";
        m.apexDir = "";
      }

      // Live Rival Split Gap (-0.4s CAMILLE / +0.7s NICO)
      const split = this.ski.getRaceSplitGap(this.world, m);
      m.splitGapText = split.text;
      m.splitAhead = split.ahead;

      // Never-miss-a-gate progression: counts on EITHER generous gate proximity OR crossing the gate's spline plane!
      const passedSpline =
        N > 0 &&
        this.playerTrackSteps > 3 &&
        ((this.prevPlayerTrackIdx < g.trackIdx && curIdx >= g.trackIdx && curIdx - this.prevPlayerTrackIdx < N / 2) ||
         (this.prevPlayerTrackIdx > curIdx && (g.trackIdx > this.prevPlayerTrackIdx || g.trackIdx <= curIdx)));
      this.prevPlayerTrackIdx = curIdx;

      if (distToGate < g.rad * 1.08 || passedSpline) {
        const cleanApex = Math.abs(this.ski.laneOffset) < 11.5;
        m.nextGate++;
        if (cleanApex) {
          m.flowLevel = Math.min(5, m.flowLevel + 1);
          this.ski.apexSurge = Math.max(this.ski.apexSurge, 0.55);
          this.audio.sfx(m.flowLevel === 5 ? "boost" : "ui");
        } else {
          this.audio.sfx("ui");
        }
        if (m.nextGate >= this.world.raceGates.length) {
          m.nextGate = 0;
          m.lap++;
          if (m.lap > m.laps) {
            const rank = this.ski.getRaceRank(this.world, m);
            const won = rank === 1;
            const payout = won ? m.stake : rank === 2 ? Math.round(m.stake * 0.5) : rank === 3 ? Math.round(m.stake * 0.25) : 350;
            this.save.cash += payout;
            this.save.rep += won ? 85 : 35;

            if (m.kind === "grudge") {
              if (won) this.save.grudgeWins++;
              else this.save.grudgeLosses++;
              if (m.rivalId && this.save.rels[m.rivalId]) {
                this.save.rels[m.rivalId].grudge = Math.min(100, this.save.rels[m.rivalId].grudge + (won ? 10 : 4));
              }
            } else if (won) {
              this.save.wins++;
            }

            const finishIds = this.ski.getFinishOrderIds(this.world, m);
            const ptsEarned = recordRaceStandings(this.save, rank, finishIds);
            if (m.dailyEventId && !this.save.completedEventsToday.includes(m.dailyEventId)) {
              this.save.completedEventsToday.push(m.dailyEventId);
            }

            let storyAdvanced: string | undefined;
            let heatInfo: string | undefined;
            if (m.storyMissionId === "ch1_nico_qualifier" && won) {
              storyAdvanced = this.completeStoryMission("ch1_nico_qualifier") || undefined;
            } else if (m.storyMissionId === "ch2_squall_heat" && rank <= 3) {
              storyAdvanced = this.completeStoryMission("ch2_squall_heat") || undefined;
            } else if (m.storyMissionId === "ch3_sienna_invitational" && won && m.stuntCount >= m.stuntGoal) {
              storyAdvanced = this.completeStoryMission("ch3_sienna_invitational") || undefined;
            } else if (m.storyMissionId === "ch4_grand_prix_semi") {
              if (won) {
                this.save.semiHeatWins = Math.min(2, this.save.semiHeatWins + 1);
                heatInfo = `SEMIFINAL HEATS WON: ${this.save.semiHeatWins}/2`;
                if (this.save.semiHeatWins >= 2) {
                  storyAdvanced = this.completeStoryMission("ch4_grand_prix_semi") || undefined;
                }
              } else {
                heatInfo = `SEMIFINAL HEATS WON: ${this.save.semiHeatWins}/2 (Win 2 heats to advance)`;
              }
            } else if (m.storyMissionId === "ch4_world_finals" && won) {
              storyAdvanced = this.completeStoryMission("ch4_world_finals") || undefined;
            }

            persistSave(this.save);
            this.audio.sfx("cash");
            const summaryTitle = m.title;
            const totalRacers = this.ski.aiRacers.length + 1;
            const hs = m.holeshotResult;
            const bestSplit = m.splitGapText;
            this.endMission("");
            this.hud.showPodium(
              {
                title: summaryTitle,
                rank,
                totalRacers,
                payout,
                pointsEarned: ptsEarned,
                holeshot: hs,
                bestSplit,
                storyAdvanced,
                heatInfo
              },
              this.save
            );
            return;
          } else {
            this.hud.showBanner(`FINAL LAP!`, 1.4);
          }
        }
        const ng = this.world.raceGates[m.nextGate];
        m.waypoint = [ng.x, ng.z];
      }
    } else if (m.kind === "drag") {
      if (this.raceSpawning) return;
      // 1,000-Ft Pro Christmas-Tree Drag Race Loop
      if (m.dragPhase === "stage") {
        m.dragTimer += dt;
        if (m.dragTimer >= 0.75) {
          m.dragPhase = "amber";
          m.dragTimer = 0;
          this.audio.sfx("beep");
        }
      } else if (m.dragPhase === "amber") {
        const prevStep = Math.floor(m.dragTimer / 0.5);
        m.dragTimer += dt;
        const curStep = Math.floor(m.dragTimer / 0.5);
        if (curStep !== prevStep && curStep <= 3) this.audio.sfx("beep");
        if (m.dragTimer >= 1.95) {
          m.dragPhase = "green";
          m.dragTimer = 0;
          m.elapsed = 0;
          this.audio.sfx("go");
          this.hud.showBanner("🟢 GREEN! TAP TO LAUNCH!", 1.2);
        }
      } else if (m.dragPhase === "foul") {
        m.dragTimer += dt;
        if (m.dragTimer >= 0.65) {
          m.dragPhase = "green";
          m.elapsed = 0.55;
          m.dragReactionMs = 550;
          this.hud.showBanner("GO! CHASE THEM DOWN WITH TRIM SHIFTS!", 1.4);
        }
      } else if (m.dragPhase === "green") {
        m.elapsed += dt;
        // Auto-launch gently if player forgot to tap after 0.65s so ski never sits dead
        if (m.dragReactionMs === 0 && m.elapsed > 0.65) {
          m.dragReactionMs = 650;
          this.ski.speed = Math.max(this.ski.speed, 11);
        }
        // Trigger 3 Trim-Shift flashes at 65m, 145m, 225m
        const marks = [65, 145, 225];
        if (!m.dragTrimLit && m.dragTrimIdx < marks.length && m.dragDist >= marks[m.dragTrimIdx]) {
          m.dragTrimLit = true;
          this.dragTrimWindow = 0.9;
          this.audio.sfx("beep");
        }
        if (m.dragTrimLit) {
          this.dragTrimWindow -= dt;
          if (this.dragTrimWindow <= 0) {
            m.dragTrimLit = false;
            m.dragTrimIdx++;
          }
        }
        // Finish check at 305m (1,000 ft)
        if (m.dragDist >= 305 || m.dragRivalDist >= 305) {
          const won = m.dragDist >= m.dragRivalDist;
          m.dragPhase = "done";
          const et = m.elapsed;
          if (won) {
            this.save.cash += m.stake;
            this.save.rep += 70;
            this.save.grudgeWins++;
            if (this.save.bestDragSec === 0 || et < this.save.bestDragSec) {
              this.save.bestDragSec = et;
            }
            if (m.rivalId && this.save.rels[m.rivalId]) {
              this.save.rels[m.rivalId].grudge = Math.min(100, this.save.rels[m.rivalId].grudge + 8);
              this.save.rels[m.rivalId].bond = Math.min(100, this.save.rels[m.rivalId].bond + 4);
            }
            this.audio.sfx("cash");
            this.hud.showBanner(`🏆 1,000-FT WIN! ${et.toFixed(2)}s · +$${m.stake.toLocaleString()}`, 3.4);
          } else {
            const cons = Math.round(m.stake * 0.2);
            this.save.cash += cons;
            this.save.rep += 25;
            this.save.grudgeLosses++;
            this.audio.sfx("alert");
            this.hud.showBanner(`RUNNER-UP (${et.toFixed(2)}s) · +$${cons} · NAIL THOSE TRIM SHIFTS!`, 3.4);
          }
          persistSave(this.save);
          window.setTimeout(() => {
            if (this.mission.kind === "drag") this.endMission("");
          }, 1800);
        }
      }
    } else if (m.kind === "crates") {
      // Crate Smash & Ramp Run Arcade Loop
      m.crateTimeLeft = Math.max(0, m.crateTimeLeft - dt);

      // Check Crate Hits (water crates + golden aerial ramp crates)
      for (const cr of this.world.crates) {
        if (cr.hit) continue;
        const dXZ = Math.hypot(this.ski.x - cr.x, this.ski.z - cr.z);
        const hitDist = cr.aerial ? (this.ski.y > 0.55 ? 6.2 : 4.2) : 5.2;
        if (dXZ < hitDist) {
          cr.hit = true;
          m.cratesHit++;
          const pts = cr.aerial ? 600 : 250;
          m.crateScore += pts;
          m.flowLevel = Math.min(5, m.flowLevel + 1);
          this.ski.boostMeter = Math.min(1, this.ski.boostMeter + 0.32);
          this.pushFloat(cr.x, cr.aerial ? cr.y + 1.2 : 1.8, cr.z, cr.aerial ? `★ GOLDEN +${pts}` : `📦 +${pts}`, cr.aerial ? "#ffd15c" : "#35e2f5");
          this.audio.sfx(cr.aerial ? "boost" : "cash");
        }
      }

      // Check Spiked Crimson Sea Mines
      for (const mn of this.world.mines) {
        if (mn.hit) continue;
        if (Math.hypot(this.ski.x - mn.x, this.ski.z - mn.z) < 3.6 && this.ski.airTime < 0.25) {
          mn.hit = true;
          m.crateLives = Math.max(0, m.crateLives - 1);
          m.flowLevel = Math.max(0, m.flowLevel - 2);
          this.ski.vx *= 0.35;
          this.ski.vz *= 0.35;
          this.ski.speed *= 0.35;
          this.save.hull = Math.max(20, this.save.hull - 12);
          this.pushFloat(mn.x, 2.0, mn.z, "💥 SEA MINE! -1 ❤️", "#ff3855");
          this.audio.sfx("alert");
          this.hud.showBanner(`SEA MINE HIT! ${m.crateLives} LIVES LEFT`, 1.4);
        }
      }

      // Point waypoint at nearest remaining crate
      let nearCr: { x: number; z: number } | null = null;
      let nearD = Infinity;
      for (const cr of this.world.crates) {
        if (cr.hit) continue;
        const d = Math.hypot(this.ski.x - cr.x, this.ski.z - cr.z);
        if (d < nearD) { nearD = d; nearCr = cr; }
      }
      m.waypoint = nearCr ? [nearCr.x, nearCr.z] : null;

      // Finish check: all 16 smashed OR time up OR 0 lives
      if (m.cratesHit >= m.cratesTotal || m.crateTimeLeft <= 0 || m.crateLives <= 0) {
        const timeBonus = m.cratesHit >= m.cratesTotal ? Math.round(m.crateTimeLeft * 35) : 0;
        const lifeBonus = m.crateLives * 300;
        const totalScore = m.crateScore + timeBonus + lifeBonus;
        const medal = m.cratesHit >= 14 ? "🥇 GOLD" : m.cratesHit >= 9 ? "🥈 SILVER" : "🥉 BRONZE";
        const cash = m.cratesHit >= 14 ? 4200 : m.cratesHit >= 9 ? 2400 : 1100;
        this.save.cash += cash;
        this.save.rep += Math.round(totalScore / 40);
        if (totalScore > this.save.bestCrateScore) this.save.bestCrateScore = totalScore;
        persistSave(this.save);
        this.audio.sfx("cash");
        this.hud.showBanner(`${medal} CRATE RUN! ${m.cratesHit}/${m.cratesTotal} · ${totalScore.toLocaleString()} PTS · +$${cash.toLocaleString()}`, 3.6);
        this.endMission("");
      }
    } else if (m.kind === "photo_shoot") {
      const nextPass = this.world.photoPasses.find(p => p.cd <= 0);
      if (nextPass) m.waypoint = [nextPass.x, nextPass.z];
      if (m.photoCount >= m.photoGoal) {
        this.save.cash += m.stake;
        this.save.rep += 90;
        if (m.dailyEventId && !this.save.completedEventsToday.includes(m.dailyEventId)) {
          this.save.completedEventsToday.push(m.dailyEventId);
        }
        if (m.storyMissionId === "ch2_vale_shoot") {
          this.completeStoryMission("ch2_vale_shoot");
        } else {
          this.hud.showBanner(`SPONSOR SHOOT COMPLETE · +$${m.stake.toLocaleString()}`, 3.0);
        }
        persistSave(this.save);
        this.audio.sfx("cash");
        this.endMission("");
      }
    } else if (m.kind === "escape") {
      if (m.spotted) {
        m.escapeTimer = 10;
      } else {
        m.escapeTimer = Math.max(0, m.escapeTimer - dt);
        if (m.escapeTimer <= 0) {
          this.save.heat = 0;
          if (m.storyMissionId === "ch3_stiltsville_escape") {
            this.completeStoryMission("ch3_stiltsville_escape");
          } else {
            this.save.cash += m.stake;
            this.hud.showBanner(`CHOPPER LOST · +$${m.stake.toLocaleString()}`, 3.0);
          }
          persistSave(this.save);
          this.audio.sfx("cash");
          this.endMission("");
        }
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
          if (m.dailyEventId && !this.save.completedEventsToday.includes(m.dailyEventId)) {
            this.save.completedEventsToday.push(m.dailyEventId);
          }
          if (m.storyMissionId === "ch2_boyd_favor") {
            this.completeStoryMission("ch2_boyd_favor");
          } else {
            this.hud.showBanner(`RUN COMPLETE · +$${m.stake.toLocaleString()}`, 3.2);
          }
          persistSave(this.save);
          this.audio.sfx("cash");
          this.endMission("");
        }
      }
    } else if (this.save.heat > 0) {
      this.save.heat = Math.max(0, this.save.heat - dt * 0.12);
    }
  }

  private frame = (now: number) => {
    requestAnimationFrame(this.frame);
    if (this.genie?.isOpen) {
      this.lastTs = now;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.clock += dt;

    this.hud.tickTimers(dt);
    this.updateMiamiClock(dt);

    const inp = this.hud.input;
    const pl = this.chars.player;
    let plMoving = false;
    let plRunning = false;

    // 1. Update On-Foot Player (Thumbstick / Keyboard + Tap-to-Walk + Gentle Auto-Follow Foot Camera!)
    if (this.orbitIdleCd > 0) this.orbitIdleCd = Math.max(0, this.orbitIdleCd - dt);
    if (this.mode === "foot") {
      const mag = Math.hypot(inp.moveX, inp.moveY);
      if (mag > 0.08 && !this.chars.focusId && !this.hud.anyModalOpen) {
        // Manual joystick/WASD cancels Tap-to-Walk cleanly
        if (this.walkTarget) {
          this.walkTarget = null;
          this.world.hideWalkRing();
        }
        plMoving = true;
        plRunning = inp.sprint || mag > 0.86;
        const spd = plRunning ? 6.0 : 3.6;
        const cs = Math.cos(this.camYaw), sn = Math.sin(this.camYaw);
        const wx = inp.moveX * cs + inp.moveY * sn;
        const wz = -inp.moveX * sn + inp.moveY * cs;
        const [nx, nz] = this.world.clampWalk(pl.x, pl.z, pl.x + wx * spd * dt, pl.z + wz * spd * dt);
        pl.x = nx;
        pl.z = nz;
        pl.yaw += angDiff(Math.atan2(wx, wz), pl.yaw) * (1 - Math.exp(-12 * dt));
        pl.speed = spd;
        if (this.orbitIdleCd <= 0 && inp.moveY < -0.15) {
          this.camYaw += angDiff(pl.yaw + Math.PI, this.camYaw) * (1 - Math.exp(-1.8 * dt));
        }
      } else if (this.walkTarget && !this.chars.focusId && !this.hud.anyModalOpen) {
        const dx = this.walkTarget.x - pl.x;
        const dz = this.walkTarget.z - pl.z;
        const dist = Math.hypot(dx, dz);
        const stopR = this.walkTarget.npcId ? 2.2 : 0.45;
        if (dist <= stopR) {
          const talkId = this.walkTarget.npcId;
          this.walkTarget = null;
          this.world.hideWalkRing();
          pl.speed = 0;
          if (talkId) {
            const targetNpc = this.chars.npcs.find(n => n.id === talkId);
            if (targetNpc) this.interactWithNpc(targetNpc);
          }
        } else {
          plMoving = true;
          plRunning = dist > 4.2;
          const spd = plRunning ? 5.8 : 3.8;
          const ux = dx / dist, uz = dz / dist;
          const [nx, nz] = this.world.clampWalk(pl.x, pl.z, pl.x + ux * spd * dt, pl.z + uz * spd * dt);
          if (Math.hypot(nx - pl.x, nz - pl.z) < 0.005) {
            this.walkTarget = null;
            this.world.hideWalkRing();
          } else {
            pl.x = nx;
            pl.z = nz;
            pl.yaw += angDiff(Math.atan2(ux, uz), pl.yaw) * (1 - Math.exp(-12 * dt));
            pl.speed = spd;
            if (this.orbitIdleCd <= 0) {
              this.camYaw += angDiff(pl.yaw + Math.PI, this.camYaw) * (1 - Math.exp(-2.2 * dt));
            }
          }
        }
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

    // 2. Update JetSki Physics, Slide-Boost, 5-Bar Flow, Freestyle Tricks, Pro AI Racers & Patrol / Coast Chopper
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
        if (this.mission.stuntGoal > 0) {
          this.mission.stuntCount++;
        }
        persistSave(this.save);
        const mult = combo > 1 ? ` ×${combo}` : "";
        this.hud.showBanner(`${trickName}${mult} (${airSec.toFixed(1)}s) · +$${reward.toLocaleString()}`, 2.2);
        this.audio.sfx("cash");
      },
      () => this.audio.sfx("splash"),
      () => {
        this.audio.sfx("boost");
        this.pushFloat(this.ski.x, this.ski.y + 2.2, this.ski.z, "⚡ SLIDE BOOST!", "#ff4fa3");
      },
      () => {
        this.audio.sfx("ui");
        this.hud.showToast("Auto-Rescue: Back in the Buoy Lane!", 1.8);
      }
    );
    this.ski.updateAiRacers(dt, this.clock, this.world, this.mission);
    const chaseHot = this.mission.kind === "run" || this.mission.kind === "escape" || this.save.heat >= 1.5;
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
        if (pp.cd <= 0 && Math.hypot(this.ski.x - pp.x, this.ski.z - pp.z) < 12.0) {
          pp.cd = 45;
          this.save.cash += 500;
          this.save.rep += 25;
          if (this.mission.kind === "photo_shoot") {
            this.mission.photoCount++;
            this.hud.showBanner(`PHOTO PASS ${this.mission.photoCount}/${this.mission.photoGoal} · +$500`, 2.0);
          } else {
            this.hud.showBanner(`SPONSOR PHOTO PASS · +$500`, 2.0);
          }
          persistSave(this.save);
          this.audio.sfx("cash");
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

    // 3. Update Living 3D Crew (culled cleanly during water events & at distance!), 3D Gold Story Beacon & World Environment
    if (this.pierRoarCd > 0) this.pierRoarCd -= dt;
    if (this.mode === "ski" && this.mission.kind === "none" && this.ski.boostActive && this.ski.z < 36 && this.pierRoarCd <= 0) {
      this.pierRoarCd = 12;
      this.chars.triggerCrowdReaction(this.ski.x, Math.min(8, this.ski.z), "ski_roar");
    }

    const activeX = this.mode === "ski" ? this.ski.x : pl.x;
    const activeZ = this.mode === "ski" ? this.ski.z : pl.z;
    const inWaterEvent = this.mission.kind !== "none";
    const nearNpc = this.chars.updateNPCs(
      dt, this.clock, this.world, activeX, activeZ,
      this.mode === "ski" ? this.ski.yaw : pl.yaw,
      this.mode === "ski",
      this.save.rels,
      this.save.weather,
      this.save.hull,
      inWaterEvent
    );

    const storyTarget = this.getStoryTarget();
    const showStoryBeacon = !!storyTarget && this.mission.kind === "none";
    this.world.setStoryBeacon(
      storyTarget?.x ?? 0,
      storyTarget?.z ?? 0,
      showStoryBeacon,
      storyTarget?.isWater ?? false
    );

    const isCircuit = this.mission.kind === "race" || this.mission.kind === "grudge";
    this.world.update(
      dt,
      this.clock,
      this.mission.nextGate,
      isCircuit,
      this.ski.x,
      this.ski.z,
      isCircuit ? this.ski.trackIdx : -1
    );
    // Disable expensive real-time shadow maps while riding on water for rock-solid 60fps on iPhone!
    this.engine.setShadowEnabled(this.mode === "foot");
    this.engine.update(this.clock, activeX, activeZ, dt);
    this.engine.govern(dt);
    this.fpsAvg += (Math.min(120, 1 / Math.max(0.004, dt)) - this.fpsAvg) * Math.min(1, dt * 4);

    // 4. Audio Engine
    this.audio.update(
      dt,
      this.mode === "ski",
      Math.min(1, this.ski.speed / 32),
      inp.gas || inp.moveY < -0.25 || (this.save.controlMode === "autosteer" && !inp.brake) ? 1 : 0,
      this.ski.boostActive,
      plMoving,
      plRunning,
      chaseHot && this.mission.spotted,
      this.clock,
      stormy
    );

    // 5. Camera Choreography (Dead-Center Close-Up / OTS / Two-Shot + Silky Horizon-Steady Velocity Chase Cam!)
    const k = 1 - Math.exp(-7.5 * dt);
    const focusNpc = this.chars.focusId ? this.chars.npcs.find(n => n.id === this.chars.focusId) || null : null;
    if (focusNpc && this.mode === "foot") {
      const kCut = 1 - Math.exp(-13.0 * dt);
      const mx = (pl.x + focusNpc.x) * 0.5, mz = (pl.z + focusNpc.z) * 0.5;
      const dx = focusNpc.x - pl.x, dz = focusNpc.z - pl.z, dl = Math.max(0.5, Math.hypot(dx, dz));
      const ux = dx / dl, uz = dz / dl;
      const rx = -uz, rz = ux;
      const sway = Math.sin(this.clock * 0.72) * 0.02;
      if (this.talkCam === "closeup") {
        this.tmpV.set(focusNpc.x - ux * 1.40 + rx * sway, 1.58 + Math.sin(this.clock * 0.9) * 0.012, focusNpc.z - uz * 1.40 + rz * sway);
        this.tmpL.set(focusNpc.x, 1.46, focusNpc.z);
      } else if (this.talkCam === "twoshot") {
        this.tmpV.set(mx + rx * (2.65 + sway), 1.78, mz + rz * (2.65 + sway));
        this.tmpL.set(mx, 1.46, mz);
      } else {
        this.tmpV.set(pl.x - ux * 2.15 + rx * (1.28 + sway), 1.82 + Math.sin(this.clock * 0.95) * 0.025, pl.z - uz * 2.15 + rz * (1.28 + sway));
        this.tmpL.set(mx, 1.48, mz);
      }
      this.talkKeyLight.position.set(focusNpc.x - ux * 0.85 - rx * 0.45, 1.92, focusNpc.z - uz * 0.85 - rz * 0.45);
      this.talkKeyLight.intensity += (0.52 - this.talkKeyLight.intensity) * kCut;
      this.talkRimLight.position.set(focusNpc.x + ux * 0.75 + rx * 0.55, 1.92, focusNpc.z + uz * 0.75 + rz * 0.55);
      this.talkRimLight.intensity += (0.45 - this.talkRimLight.intensity) * kCut;

      this.camPos.lerp(this.tmpV, kCut);
      this.camLook.lerp(this.tmpL, kCut);
      const wantFov = this.talkCam === "closeup" ? (window.innerWidth < window.innerHeight ? 42 : 35) : (window.innerWidth < window.innerHeight ? 54 : 44);
      this.engine.camera.fov += (wantFov - this.engine.camera.fov) * kCut;
      this.engine.camera.updateProjectionMatrix();
    } else if (this.mode === "ski") {
      this.talkKeyLight.intensity *= 0.85;
      this.talkRimLight.intensity *= 0.85;
      const baseFov = (window.innerWidth < window.innerHeight ? 66 : 55) + (this.ski.boostActive ? 8 : 0) + (this.ski.apexSurge > 0 ? 5 : 0);
      this.engine.camera.fov += (baseFov - this.engine.camera.fov) * (1 - Math.exp(-6 * dt));
      this.engine.camera.updateProjectionMatrix();

      if (this.mission.kind === "drag") {
        // Dedicated Twin-Lane Pro Drag Broadcast Camera — frames BOTH your ski (-1.65) and rival (+1.65) side-by-side on portrait iPhone!
        this.ski.setRiderVisible(true);
        const rivalZ = this.ski.aiRacers[0]?.z ?? this.ski.z;
        const focusZ = Math.max(this.ski.z - 2.5, Math.min(this.ski.z + 2.5, this.ski.z * 0.72 + rivalZ * 0.28));
        const camZ = focusZ - 12.2 - Math.min(2.0, this.ski.speed * 0.035);
        this.tmpV.set(0, 3.35, camZ);
        this.tmpL.set(0, 0.85, focusZ + 26);
        this.camPos.lerp(this.tmpV, 1 - Math.exp(-12 * dt));
        this.camLook.lerp(this.tmpL, 1 - Math.exp(-12 * dt));
      } else if (this.camMode === "helmet") {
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
        // Claude v1 Horizon-Steady Velocity-Blended Chase Camera with Turn-Apex Lookahead (ZERO choppy wave shake!)
        this.ski.setRiderVisible(true);
        const velYaw = this.ski.speed > 5 ? Math.atan2(this.ski.vx, this.ski.vz) : this.ski.yaw;
        let targetYaw = this.ski.yaw + angDiff(velYaw, this.ski.yaw) * 0.42;
        if (isCircuit && this.world.trackPts.length > 20) {
          const N = this.world.trackPts.length;
          const apexPt = this.world.trackPts[(this.ski.trackIdx + 12) % N];
          targetYaw += angDiff(apexPt.yaw, targetYaw) * 0.24;
        }
        this.camSkiYaw += angDiff(targetYaw, this.camSkiYaw) * (1 - Math.exp(-5.4 * dt));

        const dist = 6.9 + this.ski.speed * 0.06;
        const airLift = Math.max(0, (this.ski.y + 1.0) * 0.35) + this.ski.airTime * 0.45;
        const steadyCamY = 2.02 + airLift;
        const steadyLookY = 0.48 + airLift * 0.45;
        this.tmpV.set(
          this.ski.x - Math.sin(this.camSkiYaw) * dist,
          steadyCamY,
          this.ski.z - Math.cos(this.camSkiYaw) * dist
        );
        this.tmpL.set(
          this.ski.x + Math.sin(this.camSkiYaw) * 11.0,
          steadyLookY,
          this.ski.z + Math.cos(this.camSkiYaw) * 11.0
        );
        this.camPos.lerp(this.tmpV, 1 - Math.exp(-10.5 * dt));
        this.camLook.lerp(this.tmpL, 1 - Math.exp(-11.5 * dt));
      }
    } else {
      this.talkKeyLight.intensity *= 0.85;
      this.talkRimLight.intensity *= 0.85;
      const targetFov = window.innerWidth < window.innerHeight ? 62 : 50;
      if (Math.abs(this.engine.camera.fov - targetFov) > 0.2) {
        this.engine.camera.fov += (targetFov - this.engine.camera.fov) * k;
        this.engine.camera.updateProjectionMatrix();
      }
      const dist = window.innerWidth < window.innerHeight ? 5.6 : 4.8;
      const horiz = Math.cos(this.camPitch) * dist;
      const h = 1.52 + Math.sin(this.camPitch) * dist * 1.28;
      this.tmpV.set(pl.x + Math.sin(this.camYaw) * horiz, h, pl.z + Math.cos(this.camYaw) * horiz);
      this.tmpL.set(pl.x - Math.sin(this.camYaw) * 1.1, 1.42, pl.z - Math.cos(this.camYaw) * 1.1);
      this.camPos.lerp(this.tmpV, k);
      this.camLook.lerp(this.tmpL, k);
    }

    this.engine.camera.position.copy(this.camPos);
    this.engine.camera.lookAt(this.camLook);
    this.engine.camera.updateMatrixWorld();

    // 6. Direct 60fps Mobile WebGL Render (zero multi-pass bloom choke!)
    this.engine.render();

    // Lightweight read-only runtime telemetry for live playability & FPS verification
    (window as unknown as Record<string, unknown>).__HOLESHOT_DEBUG__ = {
      fps: Math.round(this.fpsAvg),
      dpr: this.engine.currentDpr,
      calls: this.engine.renderer.info.render.calls,
      triangles: this.engine.renderer.info.render.triangles,
      mode: this.mode,
      controlMode: this.save.controlMode,
      riderAids: this.save.riderAids,
      saveVer: this.save.saveVer,
      ski: {
        x: Number(this.ski.x.toFixed(1)),
        z: Number(this.ski.z.toFixed(1)),
        yaw: Number(this.ski.yaw.toFixed(2)),
        speed: Number(this.ski.speed.toFixed(1)),
        steerState: Number(this.ski.steerState.toFixed(2)),
        trackIdx: this.ski.trackIdx,
        laneOffset: Number(this.ski.laneOffset.toFixed(1))
      },
      shadows: this.engine.renderer.shadowMap.enabled,
      npcLoaded: this.chars.npcs.filter(n => Boolean(n.rigWrap)).length,
      npcVisible: this.chars.npcs.filter(n => n.group.visible).length,
      spawning: this.raceSpawning,
      floats: this.floats.length,
      mission: {
        kind: this.mission.kind,
        lap: this.mission.lap,
        laps: this.mission.laps,
        nextGate: this.mission.nextGate,
        countdown: Number(this.mission.countdown.toFixed(2)),
        launchRev: Number(this.mission.launchRev.toFixed(2)),
        apexDir: this.mission.apexDir,
        flow: this.mission.flowLevel,
        rank: isCircuit ? this.ski.getRaceRank(this.world, this.mission) : 0,
        dragPhase: this.mission.dragPhase,
        dragDist: Math.round(this.mission.dragDist),
        dragReactionMs: this.mission.dragReactionMs,
        dragTrimLit: this.mission.dragTrimLit,
        dragRivalVisible: Boolean(this.ski.aiRacers[0]?.group.visible),
        aiCount: this.ski.aiRacers.length
      }
    };

    // 7. Render 2D World Overlay (3D Nameplates, Sims Activity Icons, Speech Bubbles, Floating Badges, Rain/Droplets)
    this.render2DOverlay(dt, storyTarget);

    // 8. Sync Portrait GTA HUD & Mini-Map across all 5 Walkable Destinations
    const nearSlip = Math.hypot(pl.x - this.ski.x, pl.z - this.ski.z) < 16.5 || (Math.abs(pl.x) < 4.5 && pl.z > 7.5);
    const dockDest = this.world.getDockingDestination(this.ski.x, this.ski.z);
    const canDock = dockDest ? dockDest.name : null;
    const zone = this.world.zoneNameAt(activeX, activeZ, this.mode === "ski");

    let nearSpot: WorldSpot | null = null;
    if (this.mode === "foot") {
      let bestD = Infinity;
      for (const sp of this.world.worldSpots) {
        const d = Math.hypot(pl.x - sp.x, pl.z - sp.z);
        if (d < sp.rad && d < bestD) {
          bestD = d;
          nearSpot = sp;
        }
      }
    }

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
      this.gpsTarget,
      nearSpot,
      storyTarget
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

  private render2DOverlay(dt: number, storyTarget: { x: number; z: number; label: string; isWater: boolean } | null) {
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (this.fxCanvas.width !== Math.round(W * dpr) || this.fxCanvas.height !== Math.round(H * dpr)) {
      this.fxCanvas.width = Math.round(W * dpr);
      this.fxCanvas.height = Math.round(H * dpr);
    }
    const ctx = this.fxCtx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    let drew = false;

    // Tropical Squall Diagonal Rain Streaks + Helmet/Storm Lens Droplets!
    const stormy = this.save.weather === "squall";
    if (stormy) {
      drew = true;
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
        drew = true;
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
          drew = true;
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

          // Floating Sims Activity / Mood Icon Badge (🍸 🎵 🔧 💬 🚤 ☔ 🔥)
          if (n.simIcon && n.simIconT > 0 && n.sayT <= 0) {
            const bobY = Math.sin(this.clock * 4.2 + n.bob) * 3.5;
            const iy = p[1] - 26 + bobY;
            ctx.save();
            ctx.globalAlpha = Math.min(1, n.simIconT / 0.6);
            ctx.fillStyle = "rgba(10, 18, 30, 0.90)";
            ctx.beginPath();
            ctx.arc(p[0], iy, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = def.color;
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.font = "14px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(n.simIcon, p[0], iy + 1);
            ctx.restore();
          }
        }

        if (n.sayT > 0 && n.sayTxt && !this.chars.focusId) {
          const bp = this.project(n.x, 2.34, n.z);
          if (bp && bp[1] > 70 && bp[1] < H - 140) {
            drew = true;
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
        drew = true;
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

    // 3D On-Screen Projected Waypoint Diamond (Race Gates, Crates, Drops, Custom GPS, OR Active Gold Story Mission!)
    const wp = this.mission.waypoint
      ? {
          x: this.mission.waypoint[0],
          z: this.mission.waypoint[1],
          label:
            this.mission.kind === "race" || this.mission.kind === "grudge"
              ? `GATE ${this.mission.nextGate + 1}`
              : this.mission.kind === "crates"
                ? `CRATE ${this.mission.cratesHit + 1}/${this.mission.cratesTotal}`
                : this.mission.kind === "photo_shoot"
                  ? `PHOTO ${this.mission.photoCount + 1}`
                  : this.mission.kind === "escape"
                    ? "STILTSVILLE"
                    : this.mission.dropIdx < this.mission.totalDrops
                      ? `DROP ${this.mission.dropIdx + 1}`
                      : "MARINA",
          col: this.mission.kind === "crates" ? "#35e2f5" : "#ffd15c"
        }
      : this.gpsTarget
        ? { x: this.gpsTarget.x, z: this.gpsTarget.z, label: this.gpsTarget.label.toUpperCase(), col: "#35e2f5" }
        : storyTarget
          ? { x: storyTarget.x, z: storyTarget.z, label: `★ ${storyTarget.label.toUpperCase()}`, col: "#ffd15c" }
          : null;

    if (wp && this.mission.kind !== "drag" && !this.hud.anyModalOpen && !this.chars.focusId) {
      const ax = this.mode === "ski" ? this.ski.x : this.chars.player.x;
      const az = this.mode === "ski" ? this.ski.z : this.chars.player.z;
      const dist = Math.round(Math.hypot(wp.x - ax, wp.z - az));
      const p = this.project(wp.x, this.mission.kind === "race" || this.mission.kind === "grudge" ? 13.5 : 3.8, wp.z);
      if (p) {
        drew = true;
        const x = Math.max(44, Math.min(W - 44, p[0]));
        const y = Math.max(104, Math.min(H - 180, p[1]));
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
      drew = true;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (f.t / f.max) * 1.4);
      ctx.font = "800 14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, p[0], p[1]);
      ctx.restore();
    }

    this.fxCanvas.style.visibility = drew ? "visible" : "hidden";
  }
}

new HoleshotV2();
