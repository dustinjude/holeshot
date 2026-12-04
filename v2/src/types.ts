export type TimeOfDay = "dawn" | "noon" | "sunset" | "night";
export type PlayMode = "foot" | "ski";
export type CamMode = "chase" | "helmet";
export type TalkCamAngle = "ots" | "twoshot" | "closeup";
export type ActivityType = "bar" | "wrench" | "stage" | "lookout" | "sandbar";

export interface ActiveDeal {
  id: string;
  npcId: string;
  npcName: string;
  kind: "grudge" | "run" | "repair" | "date" | "sponsor";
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

export interface SaveState {
  cash: number;
  rep: number;
  heat: number; // 0..5 stars
  hull: number; // 0..100% hull integrity
  time: TimeOfDay;
  skiId: string;
  ownedSkis: string[];
  outfitId: string;
  upgrades: { engine: number; pump: number; hull: number };
  wins: number;
  grudgeWins: number;
  grudgeLosses: number;
  runsDone: number;
  stuntsDone: number;
  radioOn: boolean;
  ttsOn: boolean;
  deals: ActiveDeal[];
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
