import type { SplitTrace } from '../race/splitTrace.ts';
import { StartingDock } from './startingDock.ts';
// Zero-thrash DOM HUD + 2D overlay canvas (minimap, rival nameplates, offscreen markers).
// Updates DOM nodes strictly when formatted text or classes actually change.
import { MPH, clamp, type Ski } from '../race/core.generated.js';
import {
  SITES,
  LEVELS,
  fmtTime,
  ordinal,
  paceName,
  type RaceSession,
  type RaceEvent,
  type DifficultyKey,
} from '../race/session.ts';
import type { RaceCamera } from '../render/camera.ts';
import type { SkiFleetRenderer } from '../render/skis.ts';

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
}

export interface HudCallbacks {
  onSelectSite: (siteId: string) => void;
  onSelectDiff: (diff: DifficultyKey) => void;
  onCycleFeel: () => void;
  onToggleAids: () => void;
  onToggleCam: () => void;
  onToggleCtrl: () => void;
  onToggleSound: () => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onToSetup: () => void;
  onOpenReport: () => void;
}

export interface ResultSummary {
  purse?: number;
  stakeDelta?: number;
  patrolFee?: number;
  duelWon?: boolean;
  rivalName?: string;
  hasStoryBeat?: boolean;
  bannerText?: string;
  lockRematch?: boolean;
}

export class RaceHud {
  private elHud = byId('hud');
  private elSetup = byId('setup');
  private elRadio = document.getElementById('raceRadio');
  private elRadioFrom = document.getElementById('raceRadioFrom');
  private elRadioLine = document.getElementById('raceRadioLine');
  private elResBanner = document.getElementById('resStoryBanner');
  private elHudSub = document.querySelector('#hud .hud-sub') as HTMLElement | null;
  private radioUntil = 0;
  private subBottomCache = 0;

  public showRadio(from: string, line: string, clock: number, dur = 4.2): void {
    if (!this.elRadio || !this.elRadioFrom || !this.elRadioLine) return;
    this.elRadioFrom.textContent = from;
    this.elRadioLine.textContent = line;
    this.elRadio.hidden = false;
    this.radioUntil = clock + dur;
  }

  public clearRadio(): void {
    this.radioUntil = 0;
    if (this.elRadio) this.elRadio.hidden = true;
  }

  private getHudSubBottom(): number {
    if (this.elHud.hidden) return this.subBottomCache || 102;
    const b = this.elHudSub?.getBoundingClientRect().bottom || 0;
    if (b > 40) this.subBottomCache = Math.ceil(b);
    return this.subBottomCache || 102;
  }
  private elPause = byId('pause');
  private elResult = byId('result');
  private elPos = byId('hPos');
  private elPosN = byId('hPosN');
  private elLap = byId('hLap');
  private elLapN = byId('hLapN');
  private elTime = byId('hTime');
  private elMph = byId('hMph');
  private elRev = byId('hRev');
  private elRpm = byId('hRpm');
  private elFlow = byId('hFlow');
  private elGapA = byId('hGapA');
  private elGapB = byId('hGapB');
  private elPerf = byId('hPerf');
  private elTurnCue = byId('turnCue');
  private elTurnDir = byId('turnDir');
  private elTurnLabel = byId('turnLabel');
  private elTurnDist = byId('turnDist');
  private elDelta = byId('bestDelta');
  private elComparison = byId('comparison');
  private elBanner = byId('banner');
  private elBanTitle = byId('banTitle');
  private elBanHint = byId('banHint');
  private elFlash = byId('flash');
  private elPads = byId('pads');
  private elPadL = byId('padL');
  private elPadR = byId('padR');
  private elSetupSub = byId('setupSub');
  private elCourseStrip = byId('courseStrip');
  private elDiffStrip = byId('diffStrip');
  private elOptStrip = byId('optStrip');
  private elPauseOpts = byId('pauseOpts');
  private elResEyebrow = byId('resEyebrow');
  private elResTitle = byId('resTitle');
  private elResStats = byId('resStats');
  private elResBoard = byId('resBoard');
  private elResWaterfrontBtn = byId('resWaterfrontBtn');
  private elAgainBtn = byId('againBtn');

  private ovCanvas = byId<HTMLCanvasElement>('ov');
  private ctx: CanvasRenderingContext2D;

  // Cached values so we never touch DOM unnecessarily
  private cache = new Map<HTMLElement, string>();
  private revShown = -1;
  private flowShown = -1;
  private flashUntil = 0;
  private padLOn = false;
  private padROn = false;
  private cb: HudCallbacks;
  private dock: StartingDock;

  constructor(cb: HudCallbacks) {
    this.cb = cb;
    this.dock = new StartingDock(cb);
    this.ctx = this.ovCanvas.getContext('2d')!;
    byId('goBtn').addEventListener('click', () => cb.onStart());
    byId('pauseBtn').addEventListener('click', () => cb.onPause());
    byId('resumeBtn').addEventListener('click', () => cb.onResume());
    byId('restartBtn').addEventListener('click', () => cb.onRestart());
    byId('setupBtn').addEventListener('click', () => cb.onToSetup());
    byId('reportBtn').addEventListener('click', () => cb.onOpenReport());
    byId('againBtn').addEventListener('click', () => cb.onRestart());
    byId('resReportBtn').addEventListener('click', () => cb.onOpenReport());
    byId('resSetupBtn').addEventListener('click', () => cb.onToSetup());
  }

  private setText(el: HTMLElement, text: string): void {
    if (this.cache.get(el) !== text) {
      this.cache.set(el, text);
      el.textContent = text;
    }
  }

  public resize(width: number, height: number, dpr: number): void {
    this.ovCanvas.width = Math.round(width * dpr);
    this.ovCanvas.height = Math.round(height * dpr);
  }

  public rebuildSetup(session: RaceSession): void {
    this.dock.sync(session);
    // Course selector chips
    this.elCourseStrip.textContent = '';
    for (const site of SITES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (site.id === session.cfg.siteId ? ' on' : '');
      b.textContent = site.name;
      b.addEventListener('click', () => this.cb.onSelectSite(site.id));
      this.elCourseStrip.appendChild(b);
    }

    // Difficulty chips
    this.elDiffStrip.textContent = '';
    const diffs: Array<[DifficultyKey, string]> = [
      ['auto', `Auto (${paceName(session.cfg.autoPace)})`],
      ['0', LEVELS[0].name],
      ['1', LEVELS[1].name],
      ['2', LEVELS[2].name],
      ['3', LEVELS[3].name],
    ];
    for (const [k, label] of diffs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (session.cfg.diff === k ? ' on' : '');
      b.textContent = label;
      b.addEventListener('click', () => this.cb.onSelectDiff(k));
      this.elDiffStrip.appendChild(b);
    }

    const feelLabel = session.cfg.feel === 'high' ? 'Quick' : session.cfg.feel === 'low' ? 'Calm' : 'Normal';
    const mkOptRow = (parent: HTMLElement) => {
      parent.textContent = '';
      const defs: Array<[string, boolean, () => void]> = [
        [`Turn: ${feelLabel}`, session.cfg.feel !== 'low', this.cb.onCycleFeel],
        [`Aids: ${session.cfg.aids ? 'On' : 'Off'}`, session.cfg.aids, this.cb.onToggleAids],
        [`Cam: ${session.cfg.cam === 'helmet' ? 'Helmet' : 'Chase'}`, session.cfg.cam === 'helmet', this.cb.onToggleCam],
        [`Steer: ${session.cfg.ctrl === 'slide' ? 'Slide' : 'Hold'}`, session.cfg.ctrl === 'slide', this.cb.onToggleCtrl],
        [`Sound: ${session.cfg.sound ? 'On' : 'Off'}`, session.cfg.sound, this.cb.onToggleSound],
      ];
      for (const [txt, on, fn] of defs) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip' + (on ? ' on' : '');
        b.textContent = txt;
        b.addEventListener('click', fn);
        parent.appendChild(b);
      }
    };
    mkOptRow(this.elOptStrip);
    mkOptRow(this.elPauseOpts);

    byId('sprintBtn').hidden = !session.wd.turns.length;
    this.elSetupSub.textContent = `${session.site.name} · ${session.site.sub}`;
  }

  public syncScreens(session: RaceSession, showResults: boolean, pinning = false): void {
    const inSetup = session.mode === 'setup';
    this.elHud.classList.toggle('sprint', !!session.sprint);
    byId('lapLabel').textContent = session.sprint ? 'TURN' : 'LAP';
    if (inSetup) this.clearRadio();
    this.elSetup.hidden = !inSetup;
    this.elHud.hidden = inSetup || pinning;
    this.elPause.hidden = !session.paused || pinning;
    this.elResult.hidden = !showResults || pinning;
    this.elPads.hidden = session.cfg.ctrl !== 'hold';

    if (session.mode === 'count' && !pinning) {
      this.elBanner.hidden = false;
      if (session.countT === 0) {
        this.elFlash.className = 'flash';
        this.flashUntil = 0;
      }
      const lapLbl = session.sprint ? 'SPRINT · TURN 1' : `${session.wd.laps} ${session.wd.laps === 1 ? 'LAP' : 'LAPS'}`;
      this.setText(this.elBanTitle, `${session.site.name.toUpperCase()} · ${lapLbl}`);
      this.setText(
        this.elBanHint,
        session.cfg.ctrl === 'hold'
          ? 'Tap on GO. Hold left or right to steer. Both to brake.'
          : 'Tap on GO. Slide to steer. Second finger to brake.'
      );
    } else {
      this.elBanner.hidden = true;
    }
  }

  public showResults(session: RaceSession, autoDelta: number, summary?: ResultSummary, trace?: SplitTrace | null): void {
    this.elComparison.hidden = true;
    this.clearRadio();
    const p = session.place();
    const lapLbl = `${session.wd.laps} ${session.wd.laps === 1 ? 'LAP' : 'LAPS'}`;
    this.elResEyebrow.textContent = `${session.site.name.toUpperCase()} · ${lapLbl}`;
    this.elResTitle.textContent = p === 1 ? '1st PLACE · VICTORY' : `${ordinal(p).toUpperCase()} PLACE`;

    if (this.elResBanner) {
      if (summary?.bannerText) {
        this.elResBanner.textContent = summary.bannerText;
        this.elResBanner.hidden = false;
        this.elResBanner.classList.toggle('is-win', summary.duelWon === true);
        this.elResBanner.classList.toggle('is-loss', summary.duelWon === false);
      } else if (summary?.purse != null) {
        this.elResBanner.textContent = `Purse +$${summary.purse.toLocaleString()}${summary.patrolFee ? ` (-$${summary.patrolFee.toLocaleString()} Patrol citation)` : ''}`;
        this.elResBanner.hidden = false;
        this.elResBanner.classList.toggle('is-win', p <= 3);
        this.elResBanner.classList.toggle('is-loss', p > 3);
      } else {
        this.elResBanner.hidden = true;
        this.elResBanner.classList.remove('is-win', 'is-loss');
      }
    }
    this.elResWaterfrontBtn.textContent = summary?.hasStoryBeat ? 'Continue Story →' : 'Dock at Waterfront';
    this.elAgainBtn.hidden = Boolean(summary?.lockRematch);

    const st = session.stats;
    const startTxt = st.jumped ? 'Jumped' : st.late ? 'Late' : st.react != null ? `${st.react.toFixed(3)}s` : '—';
    this.elResult.classList.toggle('sprint', !!session.sprint);
    this.elAgainBtn.textContent = session.sprint ? 'Retry sprint' : 'Race Again';
    if (session.sprint) {
      const {rank, reason, gap, best, record, splits} = session.sprint;
      const sec = (v: number) => v.toFixed(3) + ' s';
      this.elResEyebrow.textContent = session.site.name + '  /  Turn 1 sprint';
      if (trace?.delta != null && trace.previous != null) {
        const signed = (v: number) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(3) + 's';
        const rows: [string, number][] = [];
        if (trace.previousReact != null && st.react != null) {
          const launch = st.react - trace.previousReact;
          rows.push(['Reaction', launch], ['On water', trace.delta - launch]);
        }
        rows.push(['Total', trace.delta]);
        const label = document.createElement('span');
        label.textContent = 'vs ' + (record ? 'previous ' : '') + 'best';
        this.elComparison.replaceChildren(label);
        for (const [name, value] of rows) {
          const col = document.createElement('div');
          const b = document.createElement('b');
          b.textContent = signed(value);
          b.className = value < 0 ? 'faster' : 'slower';
          col.append(name, b);
          this.elComparison.append(col);
        }
        this.elComparison.hidden = false;
      }
      this.elResTitle.textContent = !rank ? 'No time' : rank === 1 ? 'Holeshot!' : ordinal(rank) + ' place';
      this.elResStats.innerHTML = [
        ['SPLIT', rank ? sec(session.finT) : '—'], ['START', startTxt],
        ['GAP', rank ? (gap ? '+' + sec(gap) : 'Leader') : '—'],
        [record ? 'NEW BEST' : 'BEST', best ? sec(best) : '—'],
      ].map(([k,v]) => `<div class="stat-box"><span>${k}</span><b>${v}</b></div>`).join('');
      this.elResBoard.replaceChildren();
      const note = document.createElement('li');
      note.textContent = reason || (st.jumped || st.late || st.off ? 'Stay on course and react to GO to set a best.' : 'Turn 1 splits');
      this.elResBoard.append(note);
      for (const [ski, time] of [...splits].sort((a,b) => a[1]-b[1])) {
        if (!rank || time > session.finT) continue;
        const li = document.createElement('li');
        if (ski.me) li.className = 'me';
        for (const label of [String(this.elResBoard.childElementCount), `#${ski.num} ${ski.name}`, sec(time)]) {
          const cell = document.createElement('span');
          cell.textContent = label;
          li.append(cell);
        }
        this.elResBoard.append(li);
      }
      this.elResult.hidden = false;
      return;
    }
    const paceNote =
      session.cfg.diff === 'auto'
        ? `${paceName(session.cfg.autoPace)}${autoDelta > 0.005 ? ' ↑' : autoDelta < -0.005 ? ' ↓' : ''}`
        : paceName(session.racePace);
    this.elResStats.innerHTML = [
      ['TIME', fmtTime(session.finT)],
      ['START', startTxt],
      ['TOP SPEED', `${Math.round(st.vmax * MPH)} mph`],
      ['CLEAN BUOYS', `${st.clean}/${Math.max(st.clean, st.turns)}`],
      ['BEST LAP', st.bestLap > 0 ? fmtTime(st.bestLap) : '—'],
      ['RIVALS', paceNote],
    ]
      .map(([k, v]) => `<div class="stat-box"><span>${k}</span><b>${v}</b></div>`)
      .join('');

    this.elResBoard.textContent = '';
    for (const row of session.standings()) {
      const li = document.createElement('li');
      if (row.ski.me) li.className = 'me';
      li.innerHTML = `<span>${row.place}</span><span>#${row.ski.num} ${row.ski.name}</span><span>${row.gapText}</span>`;
      this.elResBoard.appendChild(li);
    }
    this.elResult.hidden = false;
  }

  public handleEvent(e: RaceEvent, clock: number): void {
    if (e.kind === 'flash') {
      this.setText(this.elFlash, /^\d+\.\d{3}$/.test(e.text) ? e.text + 's' : e.text);
      const cls = 'flash on' + (e.tone ? ` ${e.tone}` : '');
      if (this.elFlash.className !== cls) this.elFlash.className = cls;
      this.flashUntil = clock + e.ms / 1000;
    }
  }

  public setPads(left: boolean, right: boolean): void {
    if (left !== this.padLOn) {
      this.padLOn = left;
      this.elPadL.classList.toggle('on', left);
    }
    if (right !== this.padROn) {
      this.padROn = right;
      this.elPadR.classList.toggle('on', right);
    }
  }

  public update(
    session: RaceSession,
    cam: RaceCamera,
    fleet: SkiFleetRenderer,
    offscreen: Array<{ ski: Ski; sideX: number }>,
    width: number,
    height: number,
    dpr: number,
    fps: number,
    draws: number,
    trace: SplitTrace | null
  ): void {
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (session.mode === 'setup') return;
    if (this.elBanner.hidden !== (session.mode !== 'count')) {
      this.elBanner.hidden = session.mode !== 'count';
    }

    const pl = session.pl;
    const racing = session.mode === 'race';
    const delta = trace?.delta;
    this.elDelta.hidden = delta == null || !racing;
    if (delta != null && racing) {
      this.elDelta.classList.toggle('ahead', delta < 0);
      this.setText(this.elDelta, (delta < 0 ? '−' : '+') + Math.abs(delta).toFixed(2) + 's  /  BEST');
    }
    const t = session.mode === 'done' ? session.finT : racing ? session.wd.t : 0;

    const place = session.mode === 'done' && session.sprint
      ? session.sprint.rank || '—'
      : racing || session.mode === 'done' ? session.place() : 1;
    this.setText(this.elPos, String(place));
    this.setText(this.elPosN, `/${session.wd.skis.length}`);
    this.setText(this.elLap, session.sprint ? '1' : String(clamp(pl.lap + 1, 1, session.wd.laps)));
    this.setText(this.elLapN, session.sprint ? '' : `/${session.wd.laps}`);
    this.setText(this.elTime, session.sprint ? t.toFixed(2) : fmtTime(t));
    this.setText(this.elMph, String(session.mph()));
    this.setText(this.elRpm, `${(Math.round(pl.rpm / 50) * 50).toLocaleString('en-US')} RPM`);
    this.setText(this.elPerf, `${Math.round(fps)} FPS · ${draws} DRW`);

    const revF = clamp((pl.rpm - 1200) / 7700, 0, 1);
    if (Math.abs(revF - this.revShown) > 0.004) {
      this.revShown = revF;
      this.elRev.style.transform = `scaleX(${(1 - revF).toFixed(3)})`;
    }
    if (pl.flow !== this.flowShown) {
      this.flowShown = pl.flow;
      const pips = this.elFlow.children;
      for (let i = 0; i < 5; i++) {
        pips[i + 1].className = i < pl.flow ? 'on' : '';
      }
    }

    this.setText(this.elGapA, session.gap.ahead);
    const clsA = 'gap' + (session.gap.aheadTrend ? ` ${session.gap.aheadTrend}` : '');
    if (this.elGapA.className !== clsA) this.elGapA.className = clsA;
    this.setText(this.elGapB, session.gap.behind);
    const clsB = 'gap' + (session.gap.behindTrend ? ` ${session.gap.behindTrend}` : '');
    if (this.elGapB.className !== clsB) this.elGapB.className = clsB;

    if (this.flashUntil && session.clock > this.flashUntil) {
      this.elFlash.className = 'flash';
      this.flashUntil = 0;
    }
    if (this.radioUntil && session.clock > this.radioUntil) {
      this.clearRadio();
    }

    const safeTop = this.getHudSubBottom() + 8;

    // Wide Turn Callout Banner (from v2, driven by core.js turn buoys!)
    const cue = session.nextTurnCue();
    if (cue) {
      this.elTurnCue.hidden = false;
      this.elTurnCue.classList.toggle('right', cue.right);
      const arrows = (cue.right ? '►' : '◄').repeat(cue.severity);
      this.setText(this.elTurnDir, arrows);
      const word = cue.severity === 3 ? 'HAIRPIN' : cue.severity === 2 ? 'SHARP' : 'SWEEP';
      this.setText(this.elTurnLabel, `${cue.right ? 'RIGHT' : 'LEFT'} ${word}`);
      this.setText(this.elTurnDist, `${Math.round(cue.dist * MPH * .44704)}m`);
    } else {
      this.elTurnCue.hidden = true;
    }

    // Off-course red edge vignette
    if (racing && pl.out > 0) {
      ctx.fillStyle = `rgba(228,57,44,${(0.1 + 0.06 * Math.sin(session.clock * 9)).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // Projected rival nameplates (up to 4 nearest in frame, zero overlap!)
    if (racing) {
      const near = session.ais
        .slice()
        .sort((a, b) => Math.hypot(a.x - pl.x, a.y - pl.y) - Math.hypot(b.x - pl.x, b.y - pl.y));
      const put: Array<[number, number, number]> = [];
      ctx.font = "700 12px 'Barlow Condensed',sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const s of near.slice(0, 5)) {
        const d = Math.hypot(s.x - pl.x, s.y - pl.y);
        if (d > 1000 || d < 36) continue;
        const p = cam.project(s.x, fleet.getSkiY(s) + 27, s.y, width, height);
        if (!p || p[0] < 24 || p[0] > width - 24 || p[1] < safeTop || p[1] > height * 0.78) continue;
        const tx = `#${s.num} ${s.name.toUpperCase()}`;
        const w = ctx.measureText(tx).width + 12;
        const x0 = p[0] - w / 2;
        const y = p[1] - 10;
        if (put.some(r => x0 < r[0] + r[2] + 2 && r[0] < x0 + w + 2 && y - 11 < r[1] + 9 && r[1] - 11 < y + 9)) continue;
        put.push([x0, y, w]);
        ctx.globalAlpha = clamp(1.5 - d / 720, 0.35, 1);
        ctx.fillStyle = 'rgba(6,24,34,0.78)';
        ctx.fillRect(x0, y - 9, w, 18);
        ctx.fillStyle = s.hull;
        ctx.fillRect(x0, y + 7, w, 2);
        ctx.fillStyle = '#f2fbfc';
        ctx.fillText(tx, p[0], y);
      }
      ctx.globalAlpha = 1;

      // Off-screen rival foot markers
      if (racing && offscreen.length) {
        const y = height - 22;
        const lo = session.cfg.ctrl === 'hold' ? 104 : 26;
        const hi = width - lo;
        const sorted = offscreen
          .map(m => ({ s: m.ski, x: clamp(width / 2 + m.sideX * 3.2, lo, hi), sd: m.sideX < 0 ? -1 : 1 }))
          .sort((a, b) => a.x - b.x);
        for (const m of sorted) {
          ctx.fillStyle = 'rgba(6,24,34,0.75)';
          ctx.beginPath();
          ctx.moveTo(m.x - 13, y + 6);
          ctx.lineTo(m.x + 13, y + 6);
          ctx.lineTo(m.x + m.sd * 3, y - 11);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = m.s.hull;
          ctx.beginPath();
          ctx.moveTo(m.x - 9, y + 3);
          ctx.lineTo(m.x + 9, y + 3);
          ctx.lineTo(m.x + m.sd * 2, y - 7);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Crisp corner course minimap
    if (!session.sprint && height > 480) this.drawMinimap(session, width, safeTop);
  }

  private drawMinimap(session: RaceSession, width: number, safeTop = 96): void {
    const ctx = this.ctx;
    const path = session.wd.path;
    if (!path.length) return;
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    for (let i = 0; i < path.length; i += 4) {
      const p = path[i];
      if (p.x < x0) x0 = p.x;
      if (p.x > x1) x1 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.y > y1) y1 = p.y;
    }
    const mw = 84;
    const mh = 104;
    const mx = width - mw - 12;
    const my = Math.max(96, safeTop);
    const pad = 10;
    const sc = Math.min((mw - pad * 2) / Math.max(1, x1 - x0), (mh - pad * 2) / Math.max(1, y1 - y0));
    const ox = mx + mw / 2 - ((x0 + x1) / 2) * sc;
    const oy = my + mh / 2 - ((y0 + y1) / 2) * sc;

    ctx.fillStyle = 'rgba(7, 24, 36, 0.72)';
    ctx.strokeStyle = 'rgba(164, 224, 240, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 9);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(242, 251, 252, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < path.length; i += 4) {
      const px = ox + path[i].x * sc;
      const py = oy + path[i].y * sc;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // Rivals + Player dot
    for (const s of session.wd.skis) {
      if (s.me) continue;
      ctx.fillStyle = s.hull;
      ctx.beginPath();
      ctx.arc(ox + s.x * sc, oy + s.y * sc, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff552b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ox + session.pl.x * sc, oy + session.pl.y * sc, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
