import type { PulseEncounter, RelState, SaveState } from "../types";

// Spontaneous, alluring, high-stakes Miami bay happenings that keep the world electric 24/7
export const PULSE_POOL: PulseEncounter[] = [
  {
    id: "pulse_marlo_lantern",
    fromId: "marlo",
    fromName: "Marlo",
    color: "#ff5c8a",
    tag: "EX · PRIVATE YACHT",
    title: "After-Hours on The Lantern",
    dm: "Aft deck on The Lantern is empty till midnight. Come see what's still stuck under my chart table.",
    cta: "BOARD THE LANTERN",
    kind: "date_spot",
    destPos: [86.0, 136.5],
    destLabel: "The Lantern Mega-Yacht",
    stake: 0,
    weatherHint: "neon_night",
    clockHint: 21.5
  },
  {
    id: "pulse_vale_velvet",
    fromId: "vale",
    fromName: "Vale",
    color: "#ff6fa3",
    tag: "VELVET VIP · HOT",
    title: "Champagne in Velvet VIP",
    dm: "Champagne's on ice in the Velvet Lounge. Bring that adrenaline over here before I leave with Nico.",
    cta: "MEET VALE AT VIP",
    kind: "meet_npc",
    destPos: [-11.8, 3.6],
    destLabel: "Velvet VIP Lounge",
    stake: 1400,
    clockHint: 20.5
  },
  {
    id: "pulse_camille_grudge",
    fromId: "camille",
    fromName: "Camille",
    color: "#ff5a36",
    tag: "HIGH-STAKES DUEL",
    title: "No-Cameras Grudge Heat",
    dm: "$3,200 cash. Two laps right now. No cameras, no excuses—just your hull in my spray.",
    cta: "RACE CAMILLE ($3,200)",
    kind: "grudge_race",
    destPos: [0, 34],
    destLabel: "Biscayne Start Line",
    stake: 3200,
    weatherHint: "chop",
    clockHint: 17.8
  },
  {
    id: "pulse_teo_stiltsville",
    fromId: "teo",
    fromName: "Teo",
    color: "#fb7185",
    tag: "SHADOW ENVELOPE",
    title: "Stiltsville Smuggler Courier",
    dm: "My friend, a floating courier case drifted off Stiltsville. $4,800 if you collect it before Marine Patrol sweeps.",
    cta: "RUN FOR TEO ($4,800)",
    kind: "midnight_run",
    destPos: [-153.2, 166.5],
    destLabel: "Stiltsville Velvet Deck",
    stake: 4800,
    weatherHint: "neon_night",
    clockHint: 23.0
  },
  {
    id: "pulse_nour_lighthouse",
    fromId: "nour",
    fromName: "Nour",
    color: "#f472b6",
    tag: "OFF-AIR RENDEZVOUS",
    title: "Moonlit Lighthouse Escape",
    dm: "Mic's dead and I'm out at Cape Florida Overlook with two cold drinks. Get over here, trouble.",
    cta: "GO TO LIGHTHOUSE",
    kind: "date_spot",
    destPos: [173.5, 250.5],
    destLabel: "Cape Florida Overlook",
    stake: 0,
    weatherHint: "neon_night",
    clockHint: 21.0
  },
  {
    id: "pulse_ari_reef",
    fromId: "ari",
    fromName: "Ari",
    color: "#2dd4bf",
    tag: "ENEMIES → HEAT",
    title: "Sunset Truce at the Reef",
    dm: "Honestly? Cut your engine early and dock at Lighthouse Point. I'll show you why I fight so hard for this bay.",
    cta: "MEET ARI AT REEF",
    kind: "date_spot",
    destPos: [172.0, 250.0],
    destLabel: "Cape Florida Lighthouse",
    stake: 0,
    weatherHint: "chop",
    clockHint: 18.2
  },
  {
    id: "pulse_sienna_wakes",
    fromId: "sienna",
    fromName: "Sienna",
    color: "#ff4fa3",
    tag: "FREESTYLE JAM",
    title: "Star Island Wake-Air Showdown",
    dm: "Mega-yacht wakes are stacked four feet high off Star Island. Land 2 huge air combos and split $3,000 with me.",
    cta: "LAUNCH STUNT JAM",
    kind: "stunt_jam",
    destPos: [56, 112],
    destLabel: "Star Island Ramps",
    stake: 3000,
    weatherHint: "chop",
    clockHint: 16.5
  },
  {
    id: "pulse_lux_sandbar",
    fromId: "lux",
    fromName: "Lux",
    color: "#ff4fa3",
    tag: "AFTERPARTY · HOT",
    title: "Sandbar Tiki Rum Afterparty",
    dm: "Bonfire's roaring and the Tiki bar just opened on Sandbar Island. Pull up on your ski—everyone's asking where you are.",
    cta: "HIT SANDBAR CLUB",
    kind: "date_spot",
    destPos: [148.0, 133.5],
    destLabel: "Sandbar Beach Club",
    stake: 0,
    weatherHint: "neon_night",
    clockHint: 20.0
  },
  {
    id: "pulse_marisa_trial",
    fromId: "marisa",
    fromName: "Marisa",
    color: "#fbbf24",
    tag: "FACTORY TRIAL",
    title: "Northwake Stopwatch Bonus",
    dm: "Camille's lap split sits at the top of my board. Beat the pack in a 1-lap sprint and I'll wire a $2,800 factory purse.",
    cta: "RUN FACTORY TRIAL",
    kind: "grudge_race",
    destPos: [0, 34],
    destLabel: "Pro Start Gantry",
    stake: 2800,
    weatherHint: "glass",
    clockHint: 14.0
  },
  {
    id: "pulse_yoyi_stiltsville",
    fromId: "yoyi",
    fromName: "Yoyi",
    color: "#c084fc",
    tag: "LATE-NIGHT SESSION",
    title: "Stiltsville Acoustic Hook & Dice",
    dm: "Pez, I snuck out to the Stiltsville Velvet Deck to clear my head from Boyd's loan. Pull up—rum's cold and the dice table's hot.",
    cta: "MEET YOYI AT REEF",
    kind: "meet_npc",
    destPos: [-155.0, 165.0],
    destLabel: "Stiltsville Velvet Deck",
    stake: 1500,
    weatherHint: "neon_night",
    clockHint: 22.0
  },
  {
    id: "pulse_dalia_yacht",
    fromId: "dalia",
    fromName: "Renata",
    color: "#4de3c1",
    tag: "PRIVATE RECOVERY",
    title: "Jacuzzi Recovery on The Lantern",
    dm: "You took three brutal wake landings today. Meet me by The Lantern's warm Jacuzzi—doctor's orders.",
    cta: "BOARD THE LANTERN",
    kind: "date_spot",
    destPos: [86.0, 136.5],
    destLabel: "The Lantern Jacuzzi",
    stake: 0,
    weatherHint: "chop",
    clockHint: 18.8
  },
  {
    id: "pulse_quinn_shoot",
    fromId: "quinn",
    fromName: "Quinn",
    color: "#69c8ff",
    tag: "DOCUSERIES SHOOT",
    title: "Star Island Drone Sizzle Reel",
    dm: "Helicopter lens is up for twenty minutes. Thread all 3 pink Star Island yacht rings for a $2,900 episode bonus.",
    cta: "FLY PHOTO PASSES",
    kind: "photo_shoot",
    destPos: [82, 138],
    destLabel: "Star Island Yacht Row",
    stake: 2900,
    weatherHint: "glass",
    clockHint: 13.5
  }
];

/** Returns 3 live rotating encounters tailored to the current Miami clock & day so there's always something fresh */
export function getHotTonightEncounters(save: SaveState, offset = 0): PulseEncounter[] {
  const isNight = save.clockHour >= 19 || save.clockHour < 5;
  // Bias night-oriented encounters in evening/night and sunlit ones during day, while keeping huge variety
  const scored = PULSE_POOL.map((p, i) => {
    const nightItem = p.weatherHint === "neon_night" || (p.clockHint ?? 12) >= 20;
    const match = nightItem === isNight ? 10 : 0;
    const seed = (save.day * 7 + Math.floor(save.clockHour / 2) + offset * 3 + i * 5) % PULSE_POOL.length;
    return { p, score: match + ((seed + i) % 9) };
  }).sort((a, b) => b.score - a.score);

  const out: PulseEncounter[] = [];
  const usedFrom = new Set<string>();
  for (const item of scored) {
    if (usedFrom.has(item.p.fromId)) continue;
    usedFrom.add(item.p.fromId);
    out.push(item.p);
    if (out.length >= 3) break;
  }
  return out;
}

export function getRomanceTier(
  rel: RelState | undefined,
  opts?: { rom?: boolean; ex?: boolean; racer?: boolean }
): { label: string; color: string } {
  if (!rel) return { label: "NEW FACE", color: "#9eb1c4" };
  if (rel.mood === "cold" && rel.claim) return { label: "⚡ JEALOUS", color: "#ff495c" };
  if (opts?.ex && rel.spark < 65) return { label: "⚓ EX · UNFINISHED", color: "#ff5c8a" };
  if (opts?.rom) {
    if (rel.claim || rel.spark >= 78) return { label: "♥ ALL IN", color: "#ff4fa3" };
    if (rel.spark >= 55) return { label: "🔥 LATE NIGHTS", color: "#ff6fa3" };
    if (rel.spark >= 32) return { label: "💋 TENSION", color: "#f472b6" };
    if (rel.spark >= 15 || rel.bond >= 38) return { label: "✨ SPARKING", color: "#ffd15c" };
  }
  if (opts?.racer && rel.grudge >= 35) return { label: "⚡ FIERCE RIVAL", color: "#ff863b" };
  if (rel.trust >= 55) return { label: "★ INNER CIRCLE", color: "#35e2f5" };
  if (rel.bond >= 35) return { label: "CREW", color: "#42e88b" };
  return { label: "DOCKSIDE", color: "#9eb1c4" };
}

export function zoneDisplayLabel(zone: string): string {
  switch (zone) {
    case "yacht": return "THE LANTERN YACHT";
    case "stiltsville": return "STILTSVILLE DECK";
    case "lighthouse": return "LIGHTHOUSE POINT";
    case "sandbar": return "SANDBAR CLUB";
    case "bar": return "VICE BAR / VIP";
    case "pits": return "PIT ROW · BAY 7";
    case "stage": return "SOUND STAGE";
    default: return "BAYFRONT MARINA";
  }
}
