import {
  DS,
  VMAX,
  MPH,
  FRONT,
  MISS_HOLD,
  RACERS,
  CRAFTS,
  LEVELS,
  SITES,
  RIDER_ID,
  garageMod,
  NOMOD,
  clamp,
  makeWorld,
  gridUp,
  simStep,
  playerDrive,
  flowStep,
  type Site,
  type World,
  type Ski,
  type PlayerInput,
  type PlayerCfg,
} from './core.generated.js';
import { Sprint } from './sprint.ts';
import { makeRng, randomSeed } from './rng.ts';

export const STEP = 1 / 120;
export const BAND_WIN: readonly [number, number] = [0.8, 2.0];
export const START_JUMP = 1.0;
export const START_LATE = 0.5;
export const RIV_REACT = 0.08;
export const RIV_JIT = 0.04;
export const AUTO_AIM = 1.2;
export const GAP_HIST = 12;
export const GAP_TREND = 0.2;

export type RaceMode = 'setup' | 'count' | 'race' | 'done';
export type DifficultyKey = 'auto' | '0' | '1' | '2' | '3';
export type FeelKey = 'low' | 'mid' | 'high';
export type ControlMode = 'hold' | 'slide';
export type CameraMode = 'chase' | 'helmet';

// Authentic Plate One water-weighted bar response curves (matches src/game/shell.js FEEL & SLIDE)
export const FEEL_MAP: Record<FeelKey, readonly [number, number]> = {
  low: [2.6, 0.8],
  mid: [3.6, 1.0],
  high: [5.2, 1.15],
};

export const SLIDE_MAP: Record<FeelKey, number> = {
  low: 74,
  mid: 58,
  high: 44,
};

export interface RaceConfig {
  siteId: string;
  rev: boolean;
  riderIdx: number;
  craftIdx: number;
  diff: DifficultyKey;
  autoPace: number;
  aids: boolean;
  feel: FeelKey;
  ctrl: ControlMode;
  cam: CameraMode;
  sound: boolean;
  seed: number;
}

export type RaceEvent =
  | { kind: 'flash'; text: string; tone?: 'big' | 'now' | 'bad' | ''; ms: number; sub?: string }
  | { kind: 'blip'; freq: number; dur: number; wave: OscillatorType; vol: number }
  | { kind: 'white_flag' }
  | { kind: 'buzz'; ms: number }
  | { kind: 'splash'; land: number; rough: boolean }
  | { kind: 'bonk' }
  | { kind: 'rub'; pan: number; again: boolean }
  | { kind: 'shake'; amount: number }
  | { kind: 'finish'; place: number; time: number; margin: number; autoDelta: number };

export interface GapInfo {
  ahead: string;
  aheadTrend: '' | 'up' | 'dn';
  behind: string;
  behindTrend: '' | 'up' | 'dn';
  tagAhead: Ski | null;
  tagBehind: Ski | null;
}

export interface NextTurnCue {
  right: boolean;
  dist: number;
  far: number;
  severity: 1 | 2 | 3;
  buoyX: number;
  buoyY: number;
}

export interface RaceStats {
  vmax: number;
  clean: number;
  turns: number;
  miss: number;
  off: number;
  rough: number;
  react: number | null;
  jumped: boolean;
  late: boolean;
  turn1: number | null;
  splits: number[];
  bestLap: number;
}

export interface StartState {
  band: number;
  taps1: number;
  tapsB: number;
  go: boolean;
  jump: boolean;
  late: boolean;
  react: number | null;
  turn1: number | null;
  at: number;
}

const TOUCH_R = 36;
const TOUCH_V = 50;
const TOUCH_GAP = 0.25;
const TOUCH_AGAIN = 0.4;

export function fmtTime(t: number): string {
  const r = Math.round(t * 10) / 10;
  const m = Math.floor(r / 60);
  const s = r - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export function ordinal(p: number): string {
  return p + (p === 1 ? 'st' : p === 2 ? 'nd' : p === 3 ? 'rd' : 'th');
}

export function paceName(p: number): string {
  return p < 0.31 ? 'Easy' : p < 0.64 ? 'Medium' : p < 0.89 ? 'Hard' : 'Pro';
}

export class RaceSession {
  public cfg: RaceConfig;
  public site: Site;
  public wd: World;
  public pl: Ski;
  public ais: Ski[] = [];
  public mode: RaceMode = 'setup';
  public paused = false;
  public clock = 0;
  public tick = 0;
  public countT = 0;
  public card = 0;
  public sprint: Sprint | null = null;
  public finT = 0;
  public bandT = 0;
  public racePace = 0.68;
  public taps = 0;
  public st: StartState = {
    band: 3,
    taps1: 0,
    tapsB: 0,
    go: false,
    jump: false,
    late: false,
    react: null,
    turn1: null,
    at: 0,
  };
  public stats: RaceStats = {
    vmax: 0,
    clean: 0,
    turns: 0,
    miss: 0,
    off: 0,
    rough: 0,
    react: null,
    jumped: false,
    late: false,
    turn1: null,
    splits: [],
    bestLap: 0,
  };
  public gap: GapInfo = {
    ahead: '',
    aheadTrend: '',
    behind: '',
    behindTrend: '',
    tagAhead: null,
    tagBehind: null,
  };
  public shake = 0;
  public resReadyAt = 0;

  private lapSeen = 0;
  private lapStart = 0;
  private rescSeen = 0;
  private landSeen = 0;
  private flowShown = 0;
  private gapT = 0;
  private gapH: Array<{ a: Ski | null; ia: { v: number; ok: boolean } | null; b: Ski | null; ib: { v: number; ok: boolean } | null }> = [];
  private knockBump = 0;
  private knockT = 0;
  private touchT = -9;
  private whiteFlagged = false;
  private pCfg: PlayerCfg = { aids: false, rate: 3.6, lock: 1.0, help: 0.25 };
  private playerMod = { ...NOMOD };
  public duelConfig: { rivalId: string; rivalName?: string; paceOverride?: number } | null = null;

  constructor(initial?: Partial<RaceConfig>) {
    this.cfg = {
      siteId: initial?.siteId ?? 'havasu',
      rev: initial?.rev ?? false,
      riderIdx: initial?.riderIdx ?? 9, // Dustin #40
      craftIdx: initial?.craftIdx ?? 0, // Sea-Doo 325 (Miami hull)
      diff: initial?.diff ?? '3', // Plate One default: Pro rivals (pace 1.0)
      autoPace: initial?.autoPace ?? 0.92,
      aids: initial?.aids ?? false, // Plate One default: direct control, zero auto-steer rail pulling
      feel: initial?.feel ?? 'mid',
      ctrl: initial?.ctrl ?? 'hold',
      cam: initial?.cam ?? 'chase',
      sound: initial?.sound ?? true,
      seed: initial?.seed ?? randomSeed(),
    };
    this.site = SITES.find(s => s.id === this.cfg.siteId) || SITES[0];
    this.wd = makeWorld(this.site, this.cfg.rev);
    this.pl = this.wd.pl;
    this.buildGrid(this.cfg.seed);
  }

  public setStoryDuel(duel: { rivalId: string; rivalName?: string; paceOverride?: number } | null): void {
    this.duelConfig = duel ? { ...duel } : null;
  }

  public setGarageMod(
    parts?: number[],
    tune?: [number, number, number],
    hullPct = 100,
    tuneBoost = false
  ): void {
    const hasCustom = Boolean((parts && parts.some(v => v > 0)) || (tune && tune.some(v => v !== 0)));
    const gm = hasCustom ? garageMod(parts || null, tune || null, null) : { ...NOMOD };
    const topNorm = hasCustom ? gm.top / 0.95 : 1;
    let mod = {
      top: +topNorm.toFixed(4),
      acc: +gm.acc.toFixed(4),
      launch: +gm.launch.toFixed(4),
      turn: +gm.turn.toFixed(4),
      stab: +gm.stab.toFixed(4),
      calm: +gm.calm.toFixed(4),
    };
    if (tuneBoost) {
      mod.top = +(mod.top * 1.025).toFixed(4);
      mod.acc = +(mod.acc * 1.03).toFixed(4);
      mod.launch = +(mod.launch * 1.03).toFixed(4);
    }
    const c = clamp(hullPct, 25, 100);
    if (c < 92) {
      const wear = (92 - c) / 67;
      mod = {
        top: +(mod.top * (1 - 0.045 * wear)).toFixed(4),
        acc: +(mod.acc * (1 - 0.05 * wear)).toFixed(4),
        launch: +(mod.launch * (1 - 0.06 * wear)).toFixed(4),
        turn: +(mod.turn * (1 - 0.03 * wear)).toFixed(4),
        stab: +(mod.stab * (1 - 0.06 * wear)).toFixed(4),
        calm: mod.calm,
      };
    }
    this.playerMod = mod;
  }

  public setHullCondition(pct = 100): void {
    this.setGarageMod(undefined, undefined, pct, false);
  }

  public get pace(): number {
    if (this.cfg.diff === 'auto') return this.cfg.autoPace;
    return LEVELS[Number(this.cfg.diff)]?.pace ?? 1.0;
  }

  public configure(patch: Partial<RaceConfig>, rebuild = false): void {
    Object.assign(this.cfg, patch);
    if (patch.siteId !== undefined || patch.rev !== undefined || rebuild) {
      this.site = SITES.find(s => s.id === this.cfg.siteId) || SITES[0];
      this.wd = makeWorld(this.site, this.cfg.rev);
      this.buildGrid(this.cfg.seed);
    }
    this.syncPlayerCfg();
  }

  private syncPlayerCfg(): void {
    const [rate, lock] = FEEL_MAP[this.cfg.feel] || FEEL_MAP.mid;
    this.pCfg.aids = this.cfg.aids;
    this.pCfg.rate = rate;
    this.pCfg.lock = lock;
  }

  public buildGrid(seed = randomSeed()): void {
    this.cfg.seed = seed >>> 0;
    const rng = makeRng(this.cfg.seed);
    this.racePace = this.duelConfig?.paceOverride ?? this.pace;

    this.wd = makeWorld(this.site, this.cfg.rev);
    if (this.duelConfig) {
      const rivalRi = RIDER_ID.indexOf(this.duelConfig.rivalId);
      const targetRi = rivalRi >= 0 ? rivalRi : 11;
      const pool: number[] = [];
      for (let i = 0; i < RACERS.length; i++) {
        if (i !== this.cfg.riderIdx && i !== targetRi) pool.push(i);
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
      }
      const order = [this.cfg.riderIdx, targetRi, ...pool.slice(0, 4)];
      this.pl = gridUp(this.wd, this.cfg.riderIdx, this.cfg.craftIdx, this.racePace, this.playerMod, NOMOD, order, {
        field: order,
        grid12: false,
      });
      if (rivalRi < 0 && this.duelConfig.rivalName && this.wd.skis[1]) {
        const fullName = this.duelConfig.rivalName;
        this.wd.skis[1].name = fullName.split(/\s+/)[0] || fullName;
        this.wd.skis[1].full = fullName;
      }
    } else {
      // Deterministic Fisher-Yates grid draw (same 10 riders as Plate One, player on front row)
      const others: number[] = [];
      for (let i = 0; i < RACERS.length; i++) {
        if (i !== this.cfg.riderIdx) others.push(i);
      }
      for (let i = others.length - 1; i > 0; i--) {
        const j = Math.floor(rng.next() * (i + 1));
        const tmp = others[i];
        others[i] = others[j];
        others[j] = tmp;
      }
      const frontSlot = Math.floor(rng.next() * 5);
      const order = others.slice();
      order.splice(frontSlot, 0, this.cfg.riderIdx);
      this.pl = gridUp(this.wd, this.cfg.riderIdx, this.cfg.craftIdx, this.racePace, this.playerMod, NOMOD, order);
    }
    this.pl.base = 'models/ski-miami/';
    this.pl.stamp = true;

    this.ais = this.wd.skis.filter(s => !s.me);
    // Rival start reaction jitter (matching shell.js RIV_REACT ± RIV_JIT, seeded!)
    for (const s of this.ais) {
      s.hold += Math.max(0, RIV_REACT + (rng.next() * 2 - 1) * RIV_JIT);
    }
    for (const s of this.wd.skis) {
      this.stampInit(s);
    }

    const fi = this.wd.turns.findIndex(t => t.idx > FRONT);
    const firstTurnAt = this.wd.turns.length
      ? (fi >= 0 ? this.wd.turns[fi].idx : this.wd.N + this.wd.turns[0].idx)
      : 0;
    const bandAt = 1.8 + BAND_WIN[0] + rng.next() * (BAND_WIN[1] - BAND_WIN[0]);

    this.clock = 0;
    this.tick = 0;
    this.countT = 0;
    this.card = 0;
    this.sprint = null;
    this.finT = 0;
    this.bandT = 0;
    this.taps = 0;
    this.resReadyAt = 0;
    this.shake = 0;
    this.lapSeen = 0;
    this.lapStart = 0;
    this.rescSeen = 0;
    this.landSeen = this.pl.lands;
    this.flowShown = 0;
    this.gapT = 0;
    this.gapH = [];
    this.knockBump = this.pl.bump;
    this.knockT = 0;
    this.touchT = -9;
    this.whiteFlagged = false;

    this.st = {
      band: bandAt,
      taps1: 0,
      tapsB: 0,
      go: false,
      jump: false,
      late: false,
      react: null,
      turn1: null,
      at: firstTurnAt,
    };
    this.stats = {
      vmax: 0,
      clean: 0,
      turns: 0,
      miss: 0,
      off: 0,
      rough: 0,
      react: null,
      jumped: false,
      late: false,
      turn1: null,
      splits: [],
      bestLap: 0,
    };
    this.gap = { ahead: '', aheadTrend: '', behind: '', behindTrend: '', tagAhead: null, tagBehind: null };
    this.syncPlayerCfg();
  }

  public startCountdown(seed?: number, sprint = false): void {
    this.buildGrid(seed ?? randomSeed());
    if (sprint && this.wd.turns.length) this.sprint = new Sprint(this.wd, this.pl);
    this.mode = 'count';
    this.paused = false;
  }

  public registerTap(): void {
    if (!this.paused && (this.mode === 'count' || this.mode === 'race')) {
      this.taps++;
    }
  }

  public place(): number {
    const N = this.wd.N;
    const me = this.pl.lap * N + this.pl.idx;
    let p = 1;
    for (const a of this.ais) {
      if (a.fin != null ? (this.pl.fin == null || a.fin < this.pl.fin) : (this.pl.fin == null && a.lap * N + a.idx > me)) {
        p++;
      }
    }
    return p;
  }

  public standings(): Array<{ ski: Ski; place: number; fin: number | null; gapText: string }> {
    const N = this.wd.N;
    const sorted = this.wd.skis.slice().sort((a, b) => {
      if (a.fin != null && b.fin != null) return a.fin - b.fin;
      if (a.fin != null) return -1;
      if (b.fin != null) return 1;
      return (b.lap * N + b.idx) - (a.lap * N + a.idx);
    });
    const winT = sorted[0]?.fin ?? this.wd.t;
    return sorted.map((s, i) => {
      let gapText = '';
      if (i === 0) gapText = s.fin != null ? fmtTime(s.fin) : fmtTime(this.wd.t);
      else if (s.fin != null) gapText = `+${(s.fin - winT).toFixed(2)}s`;
      else {
        const d = Math.max(0, (sorted[0].lap * N + sorted[0].idx) - (s.lap * N + s.idx));
        const est = (d * DS) / Math.max(120, s.v || 160);
        gapText = `+${est.toFixed(1)}s`;
      }
      return { ski: s, place: i + 1, fin: s.fin, gapText };
    });
  }

  public nextTurnCue(): NextTurnCue | null {
    if (this.mode !== 'race' || !this.wd.turns.length) return null;
    const turns = this.wd.turns;
    const N = this.wd.N;
    const g = turns[this.pl.tn % turns.length];
    const d = ((g.idx - this.pl.idx + N) % N) * DS;
    const far = Math.max(540, this.pl.v * 3.5);
    if (d > far || d < 32) return null;
    const severity: 1 | 2 | 3 = g.k > 1 / 170 ? 3 : g.k > 1 / 260 ? 2 : 1;
    return { right: g.right, dist: d, far, severity, buoyX: g.x, buoyY: g.y };
  }

  public step(inp: PlayerInput, dt = STEP): RaceEvent[] {
    const ev: RaceEvent[] = [];
    if (this.paused) return ev;

    this.syncPlayerCfg();
    this.clock += dt;
    this.wd.env.t = this.clock;

    if (this.mode === 'setup') {
      return ev;
    }

    this.tick++;

    // Reaction launch after band drops (exact shell.js logic)
    if (this.mode === 'race' && !this.st.go && this.pl.hold > 8) {
      if (this.taps !== this.st.tapsB) {
        this.st.go = true;
        this.st.react = this.wd.t;
        this.stats.react = this.wd.t;
        this.pl.hold = 0;
        ev.push({ kind: 'flash', text: this.st.react.toFixed(3), tone: 'big', ms: 720 });
        ev.push({ kind: 'blip', freq: 1040, dur: 0.08, wave: 'square', vol: 0.1 });
        ev.push({ kind: 'buzz', ms: 20 });
      } else if (this.wd.t >= START_LATE) {
        this.st.go = true;
        this.st.late = true;
        this.stats.late = true;
        this.pl.hold = 0;
        ev.push({ kind: 'flash', text: 'Late off the line', tone: 'bad', ms: 900 });
      }
    }

    if (this.mode === 'count') {
      this.countT += dt;
      if (this.card < 1 && this.countT >= 0.7) {
        this.card = 1;
        ev.push({ kind: 'flash', text: '2', tone: 'big', ms: 800 });
        ev.push({ kind: 'blip', freq: 440, dur: 0.12, wave: 'square', vol: 0.1 });
      }
      if (this.card < 2 && this.countT >= 1.8) {
        this.card = 2;
        this.st.taps1 = this.taps;
        ev.push({ kind: 'flash', text: '1', tone: 'big', ms: 800 });
        ev.push({ kind: 'blip', freq: 440, dur: 0.12, wave: 'square', vol: 0.1 });
      }
      if (this.card === 2 && !this.st.jump && this.taps !== this.st.taps1) {
        this.st.jump = true;
        this.stats.jumped = true;
        ev.push({ kind: 'flash', text: 'Jumped the band', tone: 'bad', ms: 1400 });
        ev.push({ kind: 'blip', freq: 150, dur: 0.4, wave: 'sawtooth', vol: 0.12 });
        ev.push({ kind: 'buzz', ms: 40 });
      }
      if (this.countT >= this.st.band) {
        this.mode = 'race';
        this.wd.go = true;
        this.pl.hold = this.st.jump ? START_JUMP : this.pl.ai ? 0.1 : 9;
        this.st.tapsB = this.taps;
        if (this.st.jump) {
          ev.push({ kind: 'flash', text: 'Jumped the band', tone: 'bad', ms: START_JUMP * 1000 });
        } else {
          ev.push({ kind: 'flash', text: 'GO!', tone: 'now', ms: 650 });
        }
        ev.push({ kind: 'blip', freq: 880, dur: 0.35, wave: 'square', vol: 0.14 });
        ev.push({ kind: 'buzz', ms: 30 });
      }
    }

    if (this.mode === 'race') {
      this.bandT += dt;
      playerDrive(this.pl, this.wd, dt, inp, this.pCfg);
    } else if (this.mode === 'count') {
      this.pl.steer = 0;
      this.pl.thr = 0;
      this.pl.brk = 0;
    } else if (this.mode === 'done') {
      this.bandT += dt;
      // Cruise smoothly down the lane centre after the checkered flag (matches shell.js line 2109)
      this.pl.ai = true;
      this.pl.skill = 0.8;
      this.pl.laneT = 0;
    }

    simStep(this.wd, dt);

    if (this.mode === 'race') {
      this.stampSkis();
      const pl = this.pl;
      const N = this.wd.N;
      if (pl.v > this.stats.vmax) this.stats.vmax = pl.v;

      // Holeshot at Turn 1
      if (!this.sprint && this.st.turn1 == null && this.st.at > 0) {
        let lead: Ski | null = null;
        for (const s of this.wd.skis) {
          if (s.lap * N + s.idx >= this.st.at && (!lead || s.lap * N + s.idx > lead.lap * N + lead.idx)) {
            lead = s;
          }
        }
        if (lead) {
          this.st.turn1 = this.place();
          this.stats.turn1 = this.st.turn1;
          if (this.st.turn1 === 1) {
            ev.push({ kind: 'flash', text: 'HOLESHOT!', tone: 'now', ms: 1400 });
            ev.push({ kind: 'blip', freq: 990, dur: 0.25, wave: 'square', vol: 0.12 });
            ev.push({ kind: 'buzz', ms: 25 });
          } else {
            let best: Ski | null = null;
            for (const s of this.ais) {
              if (!best || s.lap * N + s.idx > best.lap * N + best.idx) best = s;
            }
            if (best) ev.push({ kind: 'flash', text: `${best.name} holeshot`, tone: '', ms: 1400 });
          }
        }
      }

      // Flow & missed buoy (exact core.js flowStep)
      const previousGate = pl.tn;
      const f = flowStep(pl, this.wd, true);
      if (this.sprint?.step(dt, pl, pl.tn !== previousGate)) {
        const split = this.sprint.splits.get(pl);
        this.finT = split && Number.isFinite(split) ? split : this.wd.t;
        this.mode = 'done';
        this.resReadyAt = this.clock + .45;
        const win = this.sprint.rank === 1;
        ev.push({kind: 'flash', text: win ? 'HOLESHOT!' : this.sprint.reason || 'Turn 1', tone: win ? 'now' : '', ms: 420});
        // Practice never emits a season finish or adjusts the difficulty.
        return ev;
      }
      if (f > 0 || f === -2) this.stats.turns++;
      if (f === 1) {
        this.stats.clean++;
        ev.push({ kind: 'blip', freq: 700 + pl.flow * 90, dur: 0.07, wave: 'sine', vol: 0.07 });
        ev.push({ kind: 'buzz', ms: 8 });
        if (pl.flow > this.flowShown && this.stats.turns > 1) {
          ev.push({
            kind: 'flash',
            text: pl.flow === 5 ? 'FULL FLOW' : `FLOW ${pl.flow}`,
            tone: pl.flow === 5 ? 'now' : '',
            ms: pl.flow === 5 ? 900 : 550,
          });
        }
        this.flowShown = pl.flow;
      } else if (f === -2) {
        this.stats.miss++;
        this.flowShown = 0;
        pl.miss = MISS_HOLD;
        ev.push({ kind: 'flash', text: 'Missed buoy', tone: 'bad', ms: 1100 });
        ev.push({ kind: 'blip', freq: 130, dur: 0.35, wave: 'sawtooth', vol: 0.14 });
        ev.push({ kind: 'buzz', ms: 30 });
      } else if (f < 0) {
        this.flowShown = pl.flow;
        ev.push({ kind: 'blip', freq: 200, dur: 0.2, wave: 'sawtooth', vol: 0.1 });
      }

      if (pl.out > 0) {
        if (pl.out <= dt * 1.5) this.stats.off++;
        if (!(pl.miss > MISS_HOLD - 1.1)) {
          ev.push({ kind: 'flash', text: 'Off course', tone: 'bad', ms: 300 });
        }
      }
      if (pl.resc !== this.rescSeen) {
        this.rescSeen = pl.resc;
        ev.push({ kind: 'flash', text: 'Back on course', tone: '', ms: 1100 });
      }

      // Laps & White Flag
      if (this.wd.laps === 1 && !this.whiteFlagged && pl.lap === 0 && pl.idx > FRONT + 40) {
        this.whiteFlagged = true;
        ev.push({ kind: 'flash', text: 'White flag · one lap', tone: '', ms: 1600 });
        ev.push({ kind: 'white_flag' });
      }
      if (pl.lap > this.lapSeen) {
        const lt = this.wd.t - this.lapStart;
        this.lapStart = this.wd.t;
        this.stats.splits.push(this.wd.t);
        if (!(this.stats.bestLap > 0) || lt < this.stats.bestLap) this.stats.bestLap = lt;
        if (pl.lap < this.wd.laps) {
          const isFinal = pl.lap === this.wd.laps - 1;
          ev.push({
            kind: 'flash',
            text: (isFinal ? 'White flag · ' : `Lap ${pl.lap + 1} · `) + fmtTime(lt),
            tone: '',
            ms: 1600,
          });
          if (isFinal) ev.push({ kind: 'white_flag' });
          else ev.push({ kind: 'blip', freq: 660, dur: 0.12, wave: 'square', vol: 0.09 });
        }
        this.lapSeen = pl.lap;
      }

      // Contacts & buoy knocks
      this.stepKnocks(dt, ev);

      // Wave landings
      if (pl.lands !== this.landSeen) {
        this.landSeen = pl.lands;
        const rough = pl.land > 18 && pl.crook > 0.7;
        const sh = Math.min(5, pl.land * 0.07);
        this.shake = Math.max(this.shake, sh);
        ev.push({ kind: 'shake', amount: sh });
        ev.push({ kind: 'splash', land: pl.land, rough });
        if (rough) {
          this.stats.rough++;
          ev.push({ kind: 'flash', text: 'Rough landing', tone: 'bad', ms: 700 });
          ev.push({ kind: 'buzz', ms: 18 });
        }
      }

      // Finish line
      if (pl.fin != null) {
        this.mode = 'done';
        this.finT = pl.fin;
        this.resReadyAt = this.clock + 1.5;
        pl.ai = true;
        pl.skill = 0.8;
        pl.laneT = 0;
        const p = this.place();
        const winT = Math.min(...this.wd.skis.map(s => s.fin ?? 999));
        const margin = p === 1
          ? (Math.min(...this.ais.map(a => a.fin ?? (this.wd.t + 1.5))) - pl.fin)
          : (winT - pl.fin);
        let autoDelta = 0;
        if (this.cfg.diff === 'auto') {
          autoDelta = this.adjustAuto(p, margin);
        }
        if (p === 1) pl.cheer = 4.0;
        ev.push({ kind: 'flash', text: p === 1 ? 'VICTORY!' : `${ordinal(p)} PLACE`, tone: p === 1 ? 'now' : 'big', ms: 1600 });
        ev.push({ kind: 'blip', freq: p === 1 ? 880 : 520, dur: 0.35, wave: 'triangle', vol: 0.16 });
        ev.push({ kind: 'finish', place: p, time: pl.fin, margin, autoDelta });
      }

      // Update intervals every 0.25s
      this.gapT -= dt;
      if (this.gapT <= 0) {
        this.gapT = 0.25;
        this.updateGaps();
      }
    }

    for (const g of this.wd.turns) {
      if (g.wob > 0) g.wob = Math.max(0, g.wob - dt * 2.5);
    }
    if (this.pl.cheer && this.pl.cheer > 0) this.pl.cheer = Math.max(0, this.pl.cheer - dt);
    this.shake = Math.max(0, this.shake - dt * 22);
    return ev;
  }

  private adjustAuto(place: number, margin: number): number {
    const e = 0.016 * (margin + AUTO_AIM);
    const was = this.cfg.autoPace;
    const d = place === 1 ? clamp(e, 0.02, 0.12) : clamp(e, -0.09, -0.01);
    this.cfg.autoPace = clamp(was + d, 0, 1);
    return this.cfg.autoPace - was;
  }

  private stepKnocks(dt: number, ev: RaceEvent[]): void {
    this.knockT += dt;
    const pl = this.pl;
    let nearest: Ski | null = null;
    let od = 1e9;
    let touch = false;
    for (const s of this.wd.skis) {
      if (s === pl) continue;
      const d = Math.hypot(s.x - pl.x, s.y - pl.y);
      if (d < od) {
        od = d;
        nearest = s;
      }
    }
    if (nearest && od < TOUCH_R) {
      const dx = nearest.x - pl.x;
      const dy = nearest.y - pl.y;
      const cl = -((nearest.vx - pl.vx) * dx + (nearest.vy - pl.vy) * dy) / (od || 1);
      if (cl >= TOUCH_V && this.knockT - this.touchT >= TOUCH_GAP) {
        const again = this.knockT - this.touchT < TOUCH_AGAIN;
        const side = (dy * Math.cos(pl.h) - dx * Math.sin(pl.h)) / (od || 1);
        touch = true;
        this.touchT = this.knockT;
        this.shake = Math.max(this.shake, 1.2);
        ev.push({ kind: 'rub', pan: clamp(side, -1, 1) * 0.6, again });
        ev.push({ kind: 'shake', amount: 1.2 });
      }
    }
    if (pl.bump > this.knockBump + 0.01 && pl.bump > 0.27) {
      this.shake = Math.max(this.shake, 2.2);
      ev.push({ kind: 'shake', amount: 2.2 });
      if (!touch && od >= TOUCH_R) ev.push({ kind: 'bonk' });
    }
    this.knockBump = pl.bump;
  }

  private stampInit(s: Ski): void {
    s.tp = new Float32Array(this.wd.N).fill(-1);
    s.pg = s.lap * this.wd.N + s.idx;
    s.ln = s.lap;
    s.l0 = 0;
    s.lt = [];
  }

  private stampSkis(): void {
    const t = this.wd.t;
    const N = this.wd.N;
    for (const s of this.wd.skis) {
      if (!s.tp || (s.ln ?? 0) >= this.wd.laps) continue;
      const g = s.lap * N + s.idx;
      const pg = s.pg ?? g;
      if (g > pg) {
        for (let k = pg + 1; k <= g; k++) s.tp[((k % N) + N) % N] = t;
        s.pg = g;
      }
      if (s.lap > (s.ln ?? 0)) {
        s.lt?.push(t - (s.l0 ?? 0));
        s.l0 = t;
        s.ln = s.lap;
      }
    }
  }

  private interval(front: Ski, back: Ski, d: number, sp: number): { v: number; ok: boolean } | null {
    if (d >= this.wd.N) return null;
    const st = front.tp ? front.tp[back.idx] : -1;
    return st >= 0 ? { v: Math.max(0, this.wd.t - st), ok: true } : { v: (Math.max(0, d) * DS) / sp, ok: false };
  }

  private updateGaps(): void {
    const pl = this.pl;
    const N = this.wd.N;
    const me = pl.lap * N + pl.idx;
    const sp = Math.max(110, pl.v);
    let ad = 1e12;
    let bd = 1e12;
    let tagA: Ski | null = null;
    let tagB: Ski | null = null;

    for (const s of this.ais) {
      const d = s.fin != null ? 1e9 - s.fin : s.lap * N + s.idx - me;
      if (d > 0 && d < ad) {
        ad = d;
        tagA = s;
      }
      if (d <= 0 && -d < bd) {
        bd = -d;
        tagB = s;
      }
    }

    const ia = tagA ? this.interval(tagA, pl, tagA.fin != null ? (tagA.pg ?? me) - me : ad, sp) : null;
    const ib = tagB ? this.interval(pl, tagB, bd, sp) : null;
    const ahead = tagA ? `▲ ${tagA.name} ${ia ? ia.v.toFixed(1) : '+1 lap'}` : '▲ Leading';
    const behind = tagB ? `▼ ${tagB.name} ${ib ? ib.v.toFixed(1) : '+1 lap'}` : '';

    const old = this.gapH.length >= GAP_HIST ? this.gapH[0] : null;
    const trend = (x: { v: number; ok: boolean } | null, y: { v: number; ok: boolean } | null) =>
      x && y && x.ok && y.ok && Math.abs(x.v - y.v) > GAP_TREND ? x.v - y.v : 0;

    let aheadTrend: '' | 'up' | 'dn' = '';
    let behindTrend: '' | 'up' | 'dn' = '';
    if (old && old.a === tagA) {
      const t = trend(ia, old.ia);
      aheadTrend = t < 0 ? 'up' : t > 0 ? 'dn' : '';
    }
    if (old && old.b === tagB) {
      const t = trend(ib, old.ib);
      behindTrend = t > 0 ? 'up' : t < 0 ? 'dn' : '';
    }
    this.gapH.push({ a: tagA, ia, b: tagB, ib });
    if (this.gapH.length > GAP_HIST) this.gapH.shift();

    this.gap = { ahead, aheadTrend, behind, behindTrend, tagAhead: tagA, tagBehind: tagB };
  }

  public mph(): number {
    return Math.round(this.pl.v * MPH);
  }
}

export { SITES, CRAFTS, RACERS, LEVELS, VMAX, MPH, DS };
