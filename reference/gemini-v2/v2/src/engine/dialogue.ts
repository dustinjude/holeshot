import type { ActionKind, CastDef, RelState, SaveState } from "../types";
import { CAST } from "../data/cast";
import {
  defaultStandings,
  formatClock,
  getActiveStoryMission,
  getNextEventStatus,
  getPlayerTourRank,
  sortStandings
} from "../data/campaign";

const SAVE_KEY = "holeshot.v2.save";

export let ttsSpeaking = false;

export function defaultSave(): SaveState {
  const rels: Record<string, RelState> = {};
  for (const c of CAST) {
    rels[c.id] = {
      bond: c.id === "rory" ? 45 : c.id === "yoyi" ? 42 : c.id === "marlo" ? 34 : c.id === "mateo" ? 26 : 22,
      trust: c.id === "rory" ? 42 : c.id === "yoyi" ? 40 : c.id === "marlo" ? 22 : c.id === "mateo" ? 22 : 18,
      spark: c.id === "marlo" ? 32 : c.rom ? 18 : 0,
      grudge: c.id === "nico" ? 32 : c.id === "camille" ? 20 : 0,
      mood: "flat",
      claim: false,
      mem: c.id === "marlo" ? ["Left two seasons ago, still keeps your helmet sticker under the chart table."] : [],
      hist: []
    };
  }
  return {
    saveVer: 2,
    cash: 1800,
    rep: 120,
    heat: 0,
    hull: 78, // Slightly beat-up starter ski ready for Mateo at Bay 7!
    time: "noon",
    weather: "chop",
    controlMode: "autosteer",
    riderAids: true,
    skiId: "ski-miami",
    skiPaint: "default",
    ownedSkis: ["ski-miami"],
    outfitId: "hero-casual",
    upgrades: { engine: 0, pump: 0, hull: 0 },
    wins: 0,
    grudgeWins: 0,
    grudgeLosses: 0,
    runsDone: 0,
    stuntsDone: 0,
    cachesFound: [],
    scenesPlayed: [],
    bestDragSec: 0,
    bestCrateScore: 0,
    radioOn: true,
    ttsOn: true,
    deals: [],
    wardrobe: {},
    rels,
    day: 1,
    clockHour: 15.25, // 3:15 PM bright Miami afternoon leading cleanly into 5:30 PM Sunset Qualifier!
    storyIdx: 0,
    semiHeatWins: 0,
    standings: defaultStandings(),
    completedEventsToday: [],
    alertedEventsToday: [],
    alerts: [
      {
        id: "init-rory",
        fromId: "rory",
        fromName: "Rory",
        color: "#ffd15c",
        text: "Welcome to Miami. Meet me at Pit Row for your Wildcard brief—Sunset Qualifier gate opens at 5:30 PM.",
        timeStr: "3:15 PM",
        unread: true,
        eventId: "sunset_qualifier"
      }
    ],
    sponsorDayClaimed: 0
  };
}

let cloudRev = 0;
export let cloudStatus: "local" | "synced" | "offline" = "local";

function hydrateSave(base: SaveState, parsed: Partial<SaveState>): SaveState {
  // Force-migrate legacy v1/pre-overhaul saves off the old cramped 1-hand circle onto Auto-Steer + Rider Aids!
  const legacySave = typeof parsed.saveVer !== "number" || parsed.saveVer < 2;
  const controlMode: SaveState["controlMode"] = legacySave
    ? "autosteer"
    : parsed.controlMode === "pedals"
      ? "pedals"
      : parsed.controlMode === "onehand"
        ? "onehand"
        : "autosteer";
  const riderAids = legacySave ? true : typeof parsed.riderAids === "boolean" ? parsed.riderAids : true;
  return {
    ...base,
    ...parsed,
    saveVer: 2,
    hull: typeof parsed.hull === "number" ? Math.max(0, Math.min(100, parsed.hull)) : base.hull,
    weather: parsed.weather || base.weather,
    controlMode,
    riderAids,
    skiPaint: typeof parsed.skiPaint === "string" ? parsed.skiPaint : base.skiPaint,
    cachesFound: Array.isArray(parsed.cachesFound) ? parsed.cachesFound : base.cachesFound,
    scenesPlayed: Array.isArray(parsed.scenesPlayed) ? parsed.scenesPlayed : base.scenesPlayed,
    bestDragSec: typeof parsed.bestDragSec === "number" ? parsed.bestDragSec : base.bestDragSec,
    bestCrateScore: typeof parsed.bestCrateScore === "number" ? parsed.bestCrateScore : base.bestCrateScore,
    deals: Array.isArray(parsed.deals) ? parsed.deals : base.deals,
    wardrobe: parsed.wardrobe && typeof parsed.wardrobe === "object" ? parsed.wardrobe : base.wardrobe,
    upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
    rels: { ...base.rels, ...(parsed.rels || {}) },
    day: typeof parsed.day === "number" && parsed.day >= 1 ? parsed.day : base.day,
    clockHour: typeof parsed.clockHour === "number" && Number.isFinite(parsed.clockHour) ? ((parsed.clockHour % 24) + 24) % 24 : base.clockHour,
    storyIdx: typeof parsed.storyIdx === "number" ? Math.max(0, Math.min(12, parsed.storyIdx)) : base.storyIdx,
    semiHeatWins: typeof parsed.semiHeatWins === "number" ? parsed.semiHeatWins : base.semiHeatWins,
    standings: Array.isArray(parsed.standings) && parsed.standings.length >= 6 ? sortStandings(parsed.standings) : base.standings,
    completedEventsToday: Array.isArray(parsed.completedEventsToday) ? parsed.completedEventsToday : base.completedEventsToday,
    alertedEventsToday: Array.isArray(parsed.alertedEventsToday) ? parsed.alertedEventsToday : base.alertedEventsToday,
    alerts: Array.isArray(parsed.alerts) ? parsed.alerts.slice(0, 12) : base.alerts,
    sponsorDayClaimed: typeof parsed.sponsorDayClaimed === "number" ? parsed.sponsorDayClaimed : base.sponsorDayClaimed
  };
}

export function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    return hydrateSave(defaultSave(), parsed);
  } catch {
    return defaultSave();
  }
}

export async function pullCloudSave(local: SaveState): Promise<SaveState> {
  try {
    const res = await fetch("/api/tour-life", { credentials: "same-origin" });
    if (!res.ok) return local;
    const data = await res.json();
    cloudRev = Number(data?.revision) || 0;
    const raw = data?.snapshot?.["holeshot.pro.v2"];
    if (typeof raw === "string") {
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      cloudStatus = "synced";
      const merged = hydrateSave(local, parsed);
      localStorage.setItem(SAVE_KEY, JSON.stringify(merged));
      return merged;
    }
    cloudStatus = "synced";
  } catch {
    cloudStatus = navigator.onLine ? "local" : "offline";
  }
  return local;
}

let cloudTimer: number | null = null;
export function persistSave(save: SaveState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
  // Debounced background cloud sync to /api/tour-life
  if (cloudTimer) window.clearTimeout(cloudTimer);
  cloudTimer = window.setTimeout(async () => {
    try {
      const res = await fetch("/api/tour-life", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          revision: cloudRev,
          snapshot: {
            tour1: "v2",
            "holeshot.pro.v2": JSON.stringify(save)
          }
        })
      });
      if (res.ok) {
        const d = await res.json();
        cloudRev = Number(d?.revision) || cloudRev + 1;
        cloudStatus = "synced";
      }
    } catch {
      cloudStatus = navigator.onLine ? "local" : "offline";
    }
  }, 1400);
}

// Deterministic per-character Web Speech TTS (tracks ttsSpeaking so character gestures sync!)
export function speakLine(def: CastDef, text: string, enabled: boolean) {
  if (!enabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = text.replace(/^["“]|["”]$/g, "").trim();
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.pitch = def.pitch;
    u.rate = def.rate;
    u.volume = 0.92;
    u.onstart = () => { ttsSpeaking = true; };
    u.onend = () => { ttsSpeaking = false; };
    u.onerror = () => { ttsSpeaking = false; };
    ttsSpeaking = true;
    window.speechSynthesis.speak(u);
  } catch {
    ttsSpeaking = false;
  }
}

export function stopSpeech() {
  ttsSpeaking = false;
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  } catch {}
}

export function micSupported(): boolean {
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function listenMic(onText: (t: string) => void, onState: (active: boolean) => void) {
  const w = window as unknown as {
    SpeechRecognition?: new () => {
      lang: string; interimResults: boolean; maxAlternatives: number;
      onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void;
      onend: () => void; onerror: () => void; start: () => void;
    };
    webkitSpeechRecognition?: new () => {
      lang: string; interimResults: boolean; maxAlternatives: number;
      onresult: (e: { results: { 0: { 0: { transcript: string } } } }) => void;
      onend: () => void; onerror: () => void; start: () => void;
    };
  };
  const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!SR) return;
  try {
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    onState(true);
    rec.onresult = e => {
      const txt = e.results?.[0]?.[0]?.transcript?.trim();
      if (txt) onText(txt);
    };
    rec.onend = () => onState(false);
    rec.onerror = () => onState(false);
    rec.start();
  } catch {
    onState(false);
  }
}

export interface LiveReply {
  say: string;
  bond: number;
  trust: number;
  spark: number;
  grudge: number;
  mood: "up" | "flat" | "down" | "cold";
  note: string;
  action: ActionKind;
  stake: number;
  actionTitle: string;
  crisis?: boolean;
  offline?: boolean;
}

const VALID_ACTIONS = new Set<ActionKind>([
  "none",
  "grudge_race",
  "side_bet",
  "midnight_run",
  "free_repair",
  "tune_boost",
  "sponsor_deal",
  "walk_with_me",
  "date",
  "stunt_challenge"
]);

// Live Gemini AI call wired straight to our upgraded /api/tour-talk Netlify Function!
export async function sendLiveTalk(def: CastDef, save: SaveState, playerLine: string, remote = false): Promise<LiveReply> {
  const rel = save.rels[def.id] || { bond: 20, trust: 20, spark: 0, grudge: 0, mood: "flat", claim: false, mem: [], hist: [] };
  const activeM = getActiveStoryMission(save);
  const nextEv = getNextEventStatus(save.clockHour, save.completedEventsToday);
  const tourRank = getPlayerTourRank(save);
  const body = {
    c: def.pack,
    who: def.id,
    town: "mia",
    at:
      def.zone === "yacht"
        ? "the lantern"
        : def.zone === "stiltsville"
          ? "stiltsville"
          : def.zone === "lighthouse"
            ? "lighthouse"
            : def.zone === "sandbar"
              ? "sandbar"
              : "bayfront",
    say: playerLine.slice(0, 200),
    remote,
    day: save.day,
    hour: Math.floor(save.clockHour),
    clock: formatClock(save.clockHour),
    weather: save.weather,
    activeMissionId: activeM ? activeM.id : "world_champ_complete",
    activeMissionTitle: activeM ? activeM.title : "Defending Miami World Champ",
    tourRank,
    nextEvent: nextEv ? `${nextEv.event.shortTitle} (${nextEv.countdownLabel})` : "",
    bond: Math.round(rel.bond),
    trust: Math.round(rel.trust),
    stage: rel.bond >= 60 ? 3 : rel.bond >= 35 ? 2 : 1,
    know: Math.min(100, rel.bond + rel.trust),
    state: rel.claim ? 3 : rel.spark >= 30 ? 2 : rel.spark >= 15 ? 1 : 0,
    mood: rel.mood,
    spark: rel.spark,
    mem: rel.mem.slice(-4),
    hist: rel.hist.slice(-6),
    race: {
      wins: save.wins,
      pos: tourRank,
      gr: { w: save.grudgeWins, l: save.grudgeLosses }
    },
    rv: def.racer ? { g: rel.grudge, r: rel.trust } : undefined,
    rel: { heat: Math.round(save.heat) }
  };

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9500);
    const res = await fetch("/api/tour-talk", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data?.say) {
      const rawAct = String(data.action || "none").toLowerCase() as ActionKind;
      const action: ActionKind = VALID_ACTIONS.has(rawAct) ? rawAct : "none";
      return {
        say: String(data.say),
        bond: Number(data.bond) || 0,
        trust: Number(data.trust) || 0,
        spark: def.rom ? Number(data.spark) || 0 : 0,
        grudge: Number(data.grudge) || 0,
        mood: (["up", "flat", "down", "cold"].includes(data.mood) ? data.mood : "flat") as LiveReply["mood"],
        note: String(data.memoryNote || data.note || ""),
        action,
        stake: Math.max(0, Math.round(Number(data.stake) || 0)),
        actionTitle: String(data.actionTitle || data.actionNote || ""),
        crisis: !!data.crisis
      };
    }
  } catch {
    // Never silently mask an AI outage as a real Gemini response — flag offline honestly!
  }

  return {
    say: "Live AI signal dropped on the dock—try again in a moment, or use the quick dock actions below.",
    bond: 0,
    trust: 0,
    spark: 0,
    grudge: 0,
    mood: rel.mood,
    note: "",
    action: "none",
    stake: 0,
    actionTitle: "",
    offline: true
  };
}
