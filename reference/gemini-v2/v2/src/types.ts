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

export type WalkZoneId = "marina" | "bar" | "pits" | "stage" | "sandbar" | "yacht" | "stiltsville" | "lighthouse";

export interface CastDef {
  id: string;
  name: string;
  pack: "tr" | "mia";
  role: string;
  color: string;
  rom: boolean;
  racer: boolean;
  underworld?: boolean;
  ex?: boolean;
  pitch: number;
  rate: number;
  home: [number, number, number]; // x, z, yaw
  zone: WalkZoneId;
  defaultAct: ActivityType;
  greet: string;
  flirt: string;
  taunt: string;
  banter: string[];
  /** Optional custom mature quick-prompt lines tailored to this character */
  quickPrompts?: { label: string; line: string; style?: "hot" | "rom" | "go" }[];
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
  id: "bar" | "stage" | "bay7" | "campfire" | "vip_lounge" | "tiki_bar" | "jacuzzi" | "reef_dice" | "overlook";
  title: string;
  sub: string;
  x: number;
  z: number;
  rad: number;
}

export interface PulseEncounter {
  id: string;
  fromId: string;
  fromName: string;
  color: string;
  tag: string;
  title: string;
  dm: string;
  cta: string;
  kind: "date_spot" | "grudge_race" | "midnight_run" | "photo_shoot" | "stunt_jam" | "meet_npc";
  destPos: [number, number];
  destLabel: string;
  stake: number;
  weatherHint?: WeatherMode;
  clockHint?: number;
}

export interface TourStanding {
  id: string;
  name: string;
  number: string;
  points: number;
  wins: number;
  podiums: number;
  h2hW: number; // Player wins vs this rider
  h2hL: number; // Player losses vs this rider
  isPlayer?: boolean;
}

export type StoryTargetKind =
  | "npc"
  | "upgrade_or_patch"
  | "race"
  | "photo_shoot"
  | "run"
  | "stunt_race"
  | "romance_clash"
  | "escape_chopper"
  | "max_build";

export interface StoryMission {
  id: string;
  index: number; // 0..11
  chapter: 1 | 2 | 3 | 4;
  chapterTitle: string;
  title: string;
  shortObj: string;
  brief: string;
  leadNpcId: string;
  targetKind: StoryTargetKind;
  targetPos: [number, number];
  rewardCash: number;
  rewardRep: number;
  weatherHint?: WeatherMode;
  clockHint?: number;
  raceConfig?: {
    laps: number;
    rivalId?: string;
    stake: number;
    heats?: number;
    squall?: boolean;
    neon?: boolean;
    stuntGoal?: number;
  };
}

export interface DailyEvent {
  id: string;
  title: string;
  shortTitle: string;
  hour: number; // 0..24 start hour
  endHour: number;
  kind: "race" | "sponsor" | "qualifier" | "date" | "run";
  hostId: string;
  hostName: string;
  alertText: string;
  location: [number, number];
  rewardText: string;
  stake: number;
}

export interface TextAlert {
  id: string;
  fromId: string;
  fromName: string;
  color: string;
  text: string;
  timeStr: string;
  unread: boolean;
  eventId?: string;
}

export interface PodiumSummary {
  title: string;
  rank: number;
  totalRacers: number;
  payout: number;
  pointsEarned: number;
  holeshot: "perfect" | "good" | "bog" | null;
  bestSplit: string;
  storyAdvanced?: string;
  heatInfo?: string;
}

export type CourseId = "classic" | "star_island" | "stiltsville";

export interface SceneChoice {
  label: string;
  tag: string;
  style?: "hot" | "rom" | "go";
  outcome: string;
  cashDelta?: number;
  repDelta?: number;
  bondDelta?: number;
  trustDelta?: number;
  sparkDelta?: number;
  grudgeDelta?: number;
  heatDelta?: number;
  followUp?: "drag" | "grudge" | "run" | "crates" | "date_yacht" | "date_overlook" | "talk";
  followUpStake?: number;
}

export interface StoryScene {
  id: string;
  npcId: string;
  title: string;
  kicker: string;
  location: string;
  prose: string;
  quote: string;
  choices: [SceneChoice, SceneChoice, SceneChoice];
}

export interface SaveState {
  saveVer?: number;
  cash: number;
  rep: number;
  heat: number; // 0..5 stars
  hull: number; // 0..100% hull integrity
  time: TimeOfDay;
  weather: WeatherMode;
  controlMode: "autosteer" | "onehand" | "pedals";
  riderAids: boolean;
  skiId: string;
  skiPaint: string; // custom hull livery hex ("default" or hex)
  ownedSkis: string[];
  outfitId: string;
  upgrades: { engine: number; pump: number; hull: number };
  wins: number;
  grudgeWins: number;
  grudgeLosses: number;
  runsDone: number;
  stuntsDone: number;
  cachesFound: string[];
  scenesPlayed: string[];
  bestDragSec: number;
  bestCrateScore: number;
  radioOn: boolean;
  ttsOn: boolean;
  deals: ActiveDeal[];
  wardrobe: Record<string, CharacterWardrobe>;
  rels: Record<string, RelState>;
  // Career & Live Miami Clock fields
  day: number;
  clockHour: number; // 0..24 continuous real-time clock (1 hr ≈ 50s)
  storyIdx: number; // 0..12 (12 = World Champ complete!)
  semiHeatWins: number; // tracks 2-heat Miami Grand Prix semifinal
  standings: TourStanding[];
  completedEventsToday: string[];
  alertedEventsToday: string[];
  alerts: TextAlert[];
  sponsorDayClaimed: number;
}

export interface MissionState {
  kind: "none" | "race" | "grudge" | "run" | "photo_shoot" | "escape" | "drag" | "crates";
  title: string;
  courseId: CourseId;
  storyMissionId?: string;
  dailyEventId?: string;
  rivalId?: string;
  laps: number;
  lap: number;
  nextGate: number;
  totalGates: number;
  trackIdx: number;
  laneOffset: number;
  offCourseSec: number;
  countdown: number;
  elapsed: number;
  stake: number;
  dropIdx: number;
  totalDrops: number;
  escapeTimer: number;
  spotted: boolean;
  waypoint: [number, number] | null;
  // Racing readability, Holeshot, Flow & Slide-Boost telemetry
  launchRev: number; // 0..1 rev during 3-2-1 countdown
  holeshotResult: "perfect" | "good" | "bog" | null;
  apexCallout: string;
  apexDir: "left" | "right" | "finish" | "";
  splitGapText: string;
  splitAhead: boolean;
  flowLevel: number; // 0..5 clean turn-gate Flow combo (+4% top speed per bar!)
  slideCharge: number; // 0..1 carve slide-boost charge
  // 1,000-ft Pro-Tree Drag Race telemetry
  dragPhase: "stage" | "amber" | "green" | "foul" | "done";
  dragTimer: number;
  dragReactionMs: number;
  dragTrimIdx: number; // 0..3
  dragTrimLit: boolean;
  dragTrimHits: number;
  dragDist: number; // 0..305m (1,000 ft)
  dragRivalDist: number;
  dragRivalSpeed: number;
  // Crate Smash & Ramp Run telemetry
  cratesHit: number;
  cratesTotal: number;
  crateLives: number;
  crateTimeLeft: number;
  crateScore: number;
  // Multi-objective story counters
  stuntGoal: number;
  stuntCount: number;
  photoGoal: number;
  photoCount: number;
  heatNum: number;
  totalHeats: number;
}

export interface InputState {
  moveX: number;
  moveY: number;
  sprint: boolean;
  gas: boolean;
  brake: boolean;
  boost: boolean;
}
