import type { DailyEvent, SaveState, StoryMission, TimeOfDay, TourStanding } from "../types";

// 4-Chapter × 3-Mission (12-Mission) Curated Miami Pro Tour Career Spine
export const STORY_MISSIONS: StoryMission[] = [
  // ── CHAPTER 1: DOCKSIDE WILDCARD ─────────────────────────────────────────
  {
    id: "ch1_rory_brief",
    index: 0,
    chapter: 1,
    chapterTitle: "Dockside Wildcard",
    title: "Meet Rory at Pit Row",
    shortObj: "Talk to Rory at Pit Row for your Pro Tour Wildcard",
    brief: "Rory's waiting down at Pit Row with your Miami Wildcard papers and slip keys. Walk down the dock and check in.",
    leadNpcId: "rory",
    targetKind: "npc",
    targetPos: [2.4, -11.5],
    rewardCash: 900,
    rewardRep: 40
  },
  {
    id: "ch1_mateo_tune",
    index: 1,
    chapter: 1,
    chapterTitle: "Dockside Wildcard",
    title: "Patch & Tune w/ Mateo",
    shortObj: "Patch your hull or install a Stage 1 part w/ Mateo at Bay 7",
    brief: "Your starter ski took saltwater beating on the trailer. Hit Bay 7 to talk to Mateo, patch the gelcoat, or install an upgrade.",
    leadNpcId: "mateo",
    targetKind: "upgrade_or_patch",
    targetPos: [-3.8, -7.8],
    rewardCash: 1200,
    rewardRep: 50
  },
  {
    id: "ch1_nico_qualifier",
    index: 2,
    chapter: 1,
    chapterTitle: "Dockside Wildcard",
    title: "Sunset Qualifier vs Nico",
    shortObj: "Beat Nico in the Sunset Pro Qualifier",
    brief: "Nico's running his mouth at Pit Row. Launch your ski and beat him head-to-head through the Biscayne turn arches at sunset.",
    leadNpcId: "nico",
    targetKind: "race",
    targetPos: [0, 34],
    rewardCash: 2500,
    rewardRep: 90,
    weatherHint: "chop",
    clockHint: 17.5,
    raceConfig: { laps: 1, rivalId: "nico", stake: 2500 }
  },

  // ── CHAPTER 2: HEAT ON THE BAY ───────────────────────────────────────────
  {
    id: "ch2_vale_shoot",
    index: 3,
    chapter: 2,
    chapterTitle: "Heat on the Bay",
    title: "Star Island Sponsor Shoot",
    shortObj: "Clear 3 Pink Photo Passes by Star Island Mega-Yachts for Vale",
    brief: "Vale booked drone cameras off Star Island. Blast through all 3 magenta Sponsor Photo Pass rings along Mega-Yacht Row to lock in recurring sponsor cash.",
    leadNpcId: "vale",
    targetKind: "photo_shoot",
    targetPos: [82, 138],
    rewardCash: 2800,
    rewardRep: 100,
    weatherHint: "glass",
    clockHint: 13.0
  },
  {
    id: "ch2_squall_heat",
    index: 4,
    chapter: 2,
    chapterTitle: "Heat on the Bay",
    title: "Tropical Squall Buoy Heat",
    shortObj: "Finish Top 3 in the Tropical Squall Pro Buoy Heat",
    brief: "A Miami squall just rolled over Biscayne Bay. Follow the glowing water ribbon through the towering turn arches and survive 2 laps in heavy chop.",
    leadNpcId: "rory",
    targetKind: "race",
    targetPos: [0, 34],
    rewardCash: 3600,
    rewardRep: 120,
    weatherHint: "squall",
    clockHint: 16.0,
    raceConfig: { laps: 2, stake: 3600, squall: true }
  },
  {
    id: "ch2_boyd_favor",
    index: 5,
    chapter: 2,
    chapterTitle: "Heat on the Bay",
    title: "Boyd's Late-Night Favor",
    shortObj: "Complete Boyd's Midnight Bay Run to cover your Pro Entry Fee",
    brief: "Tour finals entry costs serious cash. Boyd has 3 waterproof drops floating past the causeway tonight—grab all 3, shake Marine Patrol, and dock clean.",
    leadNpcId: "boyd",
    targetKind: "run",
    targetPos: [-11.0, -5.8],
    rewardCash: 4500,
    rewardRep: 130,
    weatherHint: "neon_night",
    clockHint: 22.5
  },

  // ── CHAPTER 3: SANDBAR & RIVALRY ─────────────────────────────────────────
  {
    id: "ch3_sienna_invitational",
    index: 6,
    chapter: 3,
    chapterTitle: "Sandbar & Rivalry",
    title: "Sienna's Sandbar Invitational",
    shortObj: "Land 2 Big Air stunts & win Sienna's Sandbar Sprint",
    brief: "Sienna invited the whole bay out for stunts and speed. Send 2 clean wake/ramp jumps and take the checkered arch to claim the Sandbar crown.",
    leadNpcId: "sienna",
    targetKind: "stunt_race",
    targetPos: [56, 112],
    rewardCash: 4200,
    rewardRep: 140,
    weatherHint: "chop",
    clockHint: 16.5,
    raceConfig: { laps: 1, rivalId: "sienna", stake: 4200, stuntGoal: 2 }
  },
  {
    id: "ch3_marina_clash",
    index: 7,
    chapter: 3,
    chapterTitle: "Sandbar & Rivalry",
    title: "Marina Romance & Rivalry Clash",
    shortObj: "Handle the tension at Vice Bar (Talk to Sienna, Vale, Lux, Renata, or Camille)",
    brief: "Word got around the docks fast. Head to Bayfront Marina and talk it out—or fuel the spark—with Sienna, Vale, Renata, Lux, or Camille.",
    leadNpcId: "sienna",
    targetKind: "romance_clash",
    targetPos: [-9.2, -1.8],
    rewardCash: 2400,
    rewardRep: 125,
    clockHint: 20.0
  },
  {
    id: "ch3_stiltsville_escape",
    index: 8,
    chapter: 3,
    chapterTitle: "Sandbar & Rivalry",
    title: "Stiltsville Chopper Sweep",
    shortObj: "Outrun a 3-Star Marine Patrol Chopper sweep through Stiltsville Reef",
    brief: "Coast Guard chopper locked onto your transom! Thread the shallow wooden pilings of Stiltsville Reef where patrol boats can't follow and shake the 3-Star sweep.",
    leadNpcId: "hap",
    targetKind: "escape_chopper",
    targetPos: [-155, 165],
    rewardCash: 5000,
    rewardRep: 160,
    weatherHint: "neon_night",
    clockHint: 23.0
  },

  // ── CHAPTER 4: BAYFRONT WORLD FINALS ─────────────────────────────────────
  {
    id: "ch4_max_build",
    index: 9,
    chapter: 4,
    chapterTitle: "Bayfront World Finals",
    title: "Championship Spec Build",
    shortObj: "Reach 6+ total Ski Upgrade levels (or buy a Pro Ski) for Finals tech",
    brief: "Camille's factory ski pulls 75+ MPH out of Turn 4. Build Mateo's Trust to unlock Stage 3–5 parts and get your rig to Championship Spec (6+ upgrade levels or Pro Ski).",
    leadNpcId: "mateo",
    targetKind: "max_build",
    targetPos: [-3.8, -7.8],
    rewardCash: 3500,
    rewardRep: 150
  },
  {
    id: "ch4_grand_prix_semi",
    index: 10,
    chapter: 4,
    chapterTitle: "Bayfront World Finals",
    title: "Miami Grand Prix Semifinal",
    shortObj: "Win both heats (2/2) of the Miami Grand Prix Semifinal",
    brief: "Two brutal 2-lap Pro Tour heats against the full Biscayne pack. Nail the 3-2-1 Holeshot launch and take P1 in both heats to lock your Finals berth.",
    leadNpcId: "rory",
    targetKind: "race",
    targetPos: [0, 34],
    rewardCash: 6500,
    rewardRep: 200,
    weatherHint: "chop",
    clockHint: 17.5,
    raceConfig: { laps: 2, stake: 6500, heats: 2 }
  },
  {
    id: "ch4_world_finals",
    index: 11,
    chapter: 4,
    chapterTitle: "Bayfront World Finals",
    title: "Neon Harbor World Finals",
    shortObj: "Defeat Camille under the Neon Harbor lights for the World Crown",
    brief: "Everything comes down to 2 laps under the Neon Harbor skyline. Beat World Champ Camille #11 and hoist the Miami Pro Tour Championship trophy.",
    leadNpcId: "camille",
    targetKind: "race",
    targetPos: [0, 34],
    rewardCash: 15000,
    rewardRep: 500,
    weatherHint: "neon_night",
    clockHint: 21.5,
    raceConfig: { laps: 2, rivalId: "camille", stake: 15000, neon: true }
  }
];

export function getActiveStoryMission(save: SaveState): StoryMission | null {
  if (save.storyIdx >= STORY_MISSIONS.length) return null;
  return STORY_MISSIONS[Math.max(0, save.storyIdx)] || null;
}

// ── 8-RIDER PRO TOUR CHAMPIONSHIP STANDINGS ──────────────────────────────────
export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4];

export function defaultStandings(): TourStanding[] {
  return [
    { id: "camille", name: "Camille", number: "#11", points: 72, wins: 2, podiums: 3, h2hW: 0, h2hL: 0 },
    { id: "nico", name: "Nico", number: "#07", points: 58, wins: 1, podiums: 2, h2hW: 0, h2hL: 0 },
    { id: "sienna", name: "Sienna", number: "#24", points: 46, wins: 0, podiums: 2, h2hW: 0, h2hL: 0 },
    { id: "mateo", name: "Mateo", number: "#18", points: 36, wins: 0, podiums: 1, h2hW: 0, h2hL: 0 },
    { id: "vale", name: "Vale", number: "#03", points: 28, wins: 0, podiums: 0, h2hW: 0, h2hL: 0 },
    { id: "player", name: "YOU", number: "#01", points: 18, wins: 0, podiums: 0, h2hW: 0, h2hL: 0, isPlayer: true },
    { id: "quinn", name: "Quinn", number: "#31", points: 14, wins: 0, podiums: 0, h2hW: 0, h2hL: 0 },
    { id: "hap", name: "Hap", number: "#88", points: 10, wins: 0, podiums: 0, h2hW: 0, h2hL: 0 }
  ];
}

export function sortStandings(list: TourStanding[]): TourStanding[] {
  return [...list].sort((a, b) => b.points - a.points || b.wins - a.wins || b.podiums - a.podiums);
}

export function getPlayerTourRank(save: SaveState): number {
  const sorted = sortStandings(save.standings);
  const idx = sorted.findIndex(s => s.isPlayer || s.id === "player");
  return idx >= 0 ? idx + 1 : 6;
}

export function recordRaceStandings(
  save: SaveState,
  playerRank: number,
  finishOrderIds: string[] // e.g. ["player", "camille", "nico", ...]
): number {
  const map = new Map<string, TourStanding>();
  for (const s of save.standings) map.set(s.id, s);

  // Fill in any non-racing standings entries at the tail so all 8 riders score every official heat
  const fullOrder = [...finishOrderIds];
  for (const s of save.standings) {
    if (!fullOrder.includes(s.id)) fullOrder.push(s.id);
  }

  let playerPts = 0;
  fullOrder.forEach((id, idx) => {
    const row = map.get(id);
    if (!row) return;
    const pts = POINTS_TABLE[idx] ?? 2;
    row.points += pts;
    if (idx === 0) row.wins += 1;
    if (idx <= 2) row.podiums += 1;
    if (id === "player") playerPts = pts;
  });

  // Update head-to-head records against every rival in the heat
  const pIdx = fullOrder.indexOf("player");
  if (pIdx >= 0) {
    for (const id of finishOrderIds) {
      if (id === "player") continue;
      const row = map.get(id);
      if (!row) continue;
      const rIdx = fullOrder.indexOf(id);
      if (pIdx < rIdx) row.h2hW += 1;
      else row.h2hL += 1;
    }
  }

  save.standings = sortStandings(Array.from(map.values()));
  // Suppress unused warning if caller passes playerRank separately
  void playerRank;
  return playerPts;
}

// ── REAL-TIME MIAMI CLOCK & LIVE DAILY EVENT SCHEDULE ────────────────────────
// 1 in-game hour ≈ 50 real seconds (0.02 in-game hours per real second)
export const GAME_HOURS_PER_REAL_SEC = 1 / 50;

export const DAILY_EVENTS: DailyEvent[] = [
  {
    id: "morning_practice",
    title: "Morning Practice Heat",
    shortTitle: "Practice Heat",
    hour: 9.0,
    endHour: 11.5,
    kind: "race",
    hostId: "rory",
    hostName: "Rory",
    alertText: "Morning glass is flat—Practice Heat gates are live on the bay.",
    location: [0, 34],
    rewardText: "$2,200 + Tour Pts",
    stake: 2200
  },
  {
    id: "sponsor_shoot",
    title: "Star Island Sponsor Shoot",
    shortTitle: "Sponsor Shoot",
    hour: 13.0,
    endHour: 15.5,
    kind: "sponsor",
    hostId: "vale",
    hostName: "Vale",
    alertText: "Yacht crew just launched the drones—buzz Star Island Photo Passes for sponsor cash.",
    location: [82, 138],
    rewardText: "$2,400 + Rep",
    stake: 2400
  },
  {
    id: "sunset_qualifier",
    title: "Sunset Pro Qualifier",
    shortTitle: "Sunset Qualifier",
    hour: 17.5,
    endHour: 19.75,
    kind: "qualifier",
    hostId: "rory",
    hostName: "Rory",
    alertText: "Gate opens now—bring your hull to the gantry for the Sunset Pro Qualifier.",
    location: [0, 34],
    rewardText: "$3,800 + Full Tour Pts",
    stake: 3800
  },
  {
    id: "sandbar_hangout",
    title: "Sandbar Sunset Hangout / Date",
    shortTitle: "Sandbar Date",
    hour: 20.0,
    endHour: 21.75,
    kind: "date",
    hostId: "sienna",
    hostName: "Sienna",
    alertText: "Bonfire's lit out on the Sandbar—pull up with your favorite crew for double Spark & Bond.",
    location: [148, 128],
    rewardText: "+Bond / +Spark · Heat Clear",
    stake: 0
  },
  {
    id: "midnight_run",
    title: "Boyd's Midnight Bay Run",
    shortTitle: "Midnight Bay Run",
    hour: 22.5,
    endHour: 24.0,
    kind: "run",
    hostId: "boyd",
    hostName: "Boyd",
    alertText: "Harbor lights are dim and 3 drops are floating past the causeway. $4,500 cash if you stay clean.",
    location: [-11.0, -5.8],
    rewardText: "$4,500 Cash · 3★ Heat",
    stake: 4500
  }
];

export function formatClock(hour: number): string {
  const hNorm = ((hour % 24) + 24) % 24;
  const hInt = Math.floor(hNorm);
  const mins = Math.floor((hNorm - hInt) * 60);
  const ampm = hInt >= 12 ? "PM" : "AM";
  const h12 = hInt % 12 === 0 ? 12 : hInt % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${ampm}`;
}

export function getDayLabel(day: number): string {
  if (day % 7 === 0) return `DAY ${day} · FINALS`;
  if (day % 7 === 6 || day % 7 === 5) return `DAY ${day} · RACE WKND`;
  return `DAY ${day}`;
}

export function getTodFromHour(hour: number): TimeOfDay {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 5.5 && h < 9.0) return "dawn";
  if (h >= 9.0 && h < 16.5) return "noon";
  if (h >= 16.5 && h < 20.0) return "sunset";
  return "night";
}

export interface EventScheduleStatus {
  event: DailyEvent;
  isLive: boolean;
  done: boolean;
  minsUntil: number; // 0 if live
  countdownLabel: string;
}

export function getDailySchedule(hour: number, completedToday: string[]): EventScheduleStatus[] {
  const h = ((hour % 24) + 24) % 24;
  return DAILY_EVENTS.map(ev => {
    const done = completedToday.includes(ev.id);
    const isLive = !done && h >= ev.hour && h < ev.endHour;
    let deltaHrs = ev.hour - h;
    if (deltaHrs < 0) deltaHrs += 24;
    const minsUntil = isLive ? 0 : Math.max(1, Math.round(deltaHrs * 60));
    const hrs = Math.floor(minsUntil / 60);
    const rem = minsUntil % 60;
    const countdownLabel = done
      ? "DONE"
      : isLive
        ? "LIVE NOW"
        : hrs > 0
          ? `IN ${hrs}h ${rem}m`
          : `IN ${rem}m`;
    return { event: ev, isLive, done, minsUntil, countdownLabel };
  });
}

export function getNextEventStatus(hour: number, completedToday: string[]): EventScheduleStatus {
  const list = getDailySchedule(hour, completedToday);
  const live = list.find(s => s.isLive);
  if (live) return live;
  const upcoming = list.filter(s => !s.done).sort((a, b) => a.minsUntil - b.minsUntil);
  return upcoming[0] || list[0];
}

// Compute Mateo Trust part unlock caps
export function getMateoPartCap(save: SaveState): { maxStage: number; nextHint: string } {
  const trust = Math.round(save.rels["mateo"]?.trust || 0);
  if (trust >= 50) return { maxStage: 5, nextHint: "All Stages 1–5 unlocked (Mateo Trust 50+)" };
  if (trust >= 30) return { maxStage: 4, nextHint: `Reach Mateo Trust 50 (${trust}/50) for Stage 5` };
  return { maxStage: 2, nextHint: `Reach Mateo Trust 30 (${trust}/30) for Stage 3–4` };
}

// Compute daily recurring sponsor stipend from Vale & Quinn
export function getSponsorStipend(save: SaveState): number {
  const valeBond = save.rels["vale"]?.bond || 0;
  const quinnTrust = save.rels["quinn"]?.trust || 0;
  let total = 0;
  if (valeBond >= 30 || save.storyIdx >= 4) total += 400 + Math.round(valeBond * 6);
  if (quinnTrust >= 28 || save.rep >= 250) total += 350 + Math.round(quinnTrust * 5);
  return total;
}

// Custom Ski Livery Paint Swatches
export const SKI_PAINTS: { id: string; name: string; hex: string }[] = [
  { id: "default", name: "Factory", hex: "#35e2f5" },
  { id: "vice_pink", name: "Vice Pink", hex: "#ff4fa3" },
  { id: "miami_gold", name: "24K Gold", hex: "#ffd15c" },
  { id: "emerald", name: "Bay Teal", hex: "#2ce89f" },
  { id: "crimson", name: "Coral Red", hex: "#ff3b4e" },
  { id: "carbon", name: "Stealth", hex: "#202733" }
];
