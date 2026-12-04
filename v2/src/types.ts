export type TimeOfDay = "dawn" | "noon" | "sunset" | "night";
export type WeatherMode = "glass" | "chop" | "squall" | "neon_night";
export type PlayMode = "foot" | "ski";
export type CamMode = "chase" | "helmet";
export type TalkCamAngle = "ots" | "twoshot" | "closeup";
export type ActivityType = "bar" | "wrench" | "stage" | "lookout" | "sandbar";
export type ActionKind =
  | "none"
  | "grudge_race"
  | "side_bet"
  | "midnight_run"
  | "free_repair"
  | "tune_boost"
  | "sponsor_deal"
  | "walk_with_me"
  | "date"
  | "stunt_challenge";

export interface ActiveDeal {
  id: string;
  npcId: string;
  npcName: string;
  kind: Exclude<ActionKind, "none">;
  note: string;
  stake: number;
}

export interface CastDef {
  id: string;
  name: string;
  pack: "tr" | "mia";
  role: string;
  color: string;
  rom: boolean;
  racer: boolean;
  underworld?: boolean;
  pitch: number;
  rate: number;
  home: [number, number, number]; // x, z, yaw
  zone: "marina" | "bar" | "pits" | "stage" | "sandbar";
  defaultAct: ActivityType;
  greet: string;
  flirt: string;
  taunt: string;
  banter: string[];
}

export interface SkiDef {
  id: string;
  name: string;
  model: string;
  tagline: string;
  price: number;
  topSpeed: number; // m/s (approx 24..34 m/s -> 54..76 MPH)
  accel: number;
  carve: number;
  boost: number;
  accent: string;
}

export interface HeroOutfit {
  id: string;
  name: string;
  model: string;
  tag: string;
}

export interface RelState {
  bond: number;
  trust: number;
  spark: number;
  grudge: number;
  mood: "up" | "flat" | "down" | "cold";
  claim: boolean;
  mem: string[];
  hist: { r: "me" | "them"; t: string }[];
}

export type StylePresetId = "original" | "vice_pink" | "liquid_gold" | "miami_cyan" | "yacht_white" | "stealth_black" | "emerald_vip";
export type AccessoryId = "shades" | "chain" | "headphones" | "vest" | "hat";

export interface CharacterWardrobe {
  preset: StylePresetId;
  accessories: AccessoryId[];
  hiddenMeshes: string[];
}

export interface WorldSpot {
  id: "bar" | "stage" | "bay7" | "campfire";
  title: string;
  sub: string;
  x: number;
  z: number;
  rad: number;
}

export interface SaveState {
  cash: number;
  rep: number;
  heat: number; // 0..5 stars
  hull: number; // 0..100% hull integrity
  time: TimeOfDay;
  weather: WeatherMode;
  controlMode: "onehand" | "pedals";
  skiId: string;
  ownedSkis: string[];
  outfitId: string;
  upgrades: { engine: number; pump: number; hull: number };
  wins: number;
  grudgeWins: number;
  grudgeLosses: number;
  runsDone: number;
  stuntsDone: number;
  cachesFound: string[];
  radioOn: boolean;
  ttsOn: boolean;
  deals: ActiveDeal[];
  wardrobe: Record<string, CharacterWardrobe>;
  rels: Record<string, RelState>;
}

export interface MissionState {
  kind: "none" | "race" | "grudge" | "run";
  title: string;
  rivalId?: string;
  laps: number;
  lap: number;
  nextGate: number;
  totalGates: number;
  countdown: number;
  elapsed: number;
  stake: number;
  dropIdx: number;
  totalDrops: number;
  escapeTimer: number;
  spotted: boolean;
  waypoint: [number, number] | null;
}

export interface InputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  gas: boolean;
  brake: boolean;
  boost: boolean;
}
