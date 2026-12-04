import type { CastDef, RelState, SaveState } from "../types";
import { CAST } from "../data/cast";

const SAVE_KEY = "holeshot.v2.save";

export function defaultSave(): SaveState {
  const rels: Record<string, RelState> = {};
  for (const c of CAST) {
    rels[c.id] = {
      bond: c.id === "rory" ? 45 : 22,
      trust: c.id === "rory" ? 42 : 18,
      spark: c.rom ? 18 : 0,
      grudge: c.id === "nico" ? 32 : c.id === "camille" ? 20 : 0,
      mood: "flat",
      claim: false,
      mem: [],
      hist: []
    };
  }
  return {
    cash: 12500,
    rep: 240,
    heat: 0,
    time: "sunset",
    skiId: "ski-miami",
    ownedSkis: ["ski-miami", "ski-blue"],
    outfitId: "hero-casual",
    upgrades: { engine: 0, pump: 0, hull: 0 },
    wins: 0,
    grudgeWins: 0,
    grudgeLosses: 0,
    runsDone: 0,
    stuntsDone: 0,
    radioOn: true,
    ttsOn: true,
    rels
  };
}

export function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = defaultSave();
    return {
      ...base,
      ...parsed,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      rels: { ...base.rels, ...(parsed.rels || {}) }
    };
  } catch {
    return defaultSave();
  }
}

export function persistSave(save: SaveState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

// Deterministic per-character Web Speech TTS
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
    window.speechSynthesis.speak(u);
  } catch {
    // Ignore speech synthesis errors on restricted platforms
  }
}

export function stopSpeech() {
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
  mood: "up" | "flat" | "down" | "cold";
  note: string;
  crisis?: boolean;
}

// Live Gemini AI call wired straight to our existing /api/tour-talk Netlify Function!
export async function sendLiveTalk(def: CastDef, save: SaveState, playerLine: string, remote = false): Promise<LiveReply> {
  const rel = save.rels[def.id] || { bond: 20, trust: 20, spark: 0, grudge: 0, mood: "flat", claim: false, mem: [], hist: [] };
  const body = {
    c: def.pack,
    who: def.id,
    town: "mia",
    at: def.zone === "sandbar" ? "sandbar" : "bayfront",
    say: playerLine.slice(0, 200),
    remote,
    stage: rel.bond >= 60 ? 3 : rel.bond >= 35 ? 2 : 1,
    know: Math.min(100, rel.bond + rel.trust),
    state: rel.claim ? 3 : rel.spark >= 30 ? 2 : rel.spark >= 15 ? 1 : 0,
    mood: rel.mood,
    spark: rel.spark,
    mem: rel.mem.slice(-4),
    hist: rel.hist.slice(-6),
    race: {
      wins: save.wins,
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
      return {
        say: String(data.say),
        bond: Number(data.bond) || 0,
        trust: Number(data.trust) || 0,
        spark: def.rom ? Number(data.spark) || 0 : 0,
        mood: (["up", "flat", "down", "cold"].includes(data.mood) ? data.mood : "flat") as LiveReply["mood"],
        note: String(data.note || ""),
        crisis: !!data.crisis
      };
    }
  } catch {
    // Graceful in-character fallback when running offline or locally without Netlify Functions
  }

  const lo = playerLine.toLowerCase();
  const isFlirt = def.rom && /\b(date|kiss|hot|cute|pretty|gorgeous|drink|sandbar|tonight|flirt|love)\b/.test(lo);
  const isRace = /\b(race|grudge|fast|slow|beat|ski|buoy|wake|water)\b/.test(lo);
  const reply = isFlirt ? def.flirt : isRace ? def.taunt : def.greet;
  return {
    say: reply,
    bond: 2,
    trust: 1,
    spark: isFlirt ? 4 : 0,
    mood: isFlirt ? "up" : "flat",
    note: ""
  };
}
