// HOLESHOT Next (Step 1) — World HUD, In-World 3D Talk Drawer, Story Cutscene Sheet & Slide-Up Phone
// Portrait-first for iPhone 18 Pro Max, zero backdrop-filter over WebGL, zero per-frame DOM thrashing.

import { PARTS, SITES, TUNE } from '../race/core.generated.js';
import {
  CAST_ROSTER,
  HERO_OUTFITS,
  HOME_TIERS,
  MAP_DESTINATIONS,
  SLOTS,
  STORY_BEATS,
  type CastDef,
  type HeroOutfitId,
  type InboxMessage,
  type SlotId,
  type StoryBeat,
  type StoryBridge,
  type StoryChoice,
  type StoryPanel,
  type WaterfrontSpot,
} from '../story/bridge.ts';
import type { NearbyContext, NpcReactionKind, WorldLocationId } from '../world/waterfront.ts';

export type PhoneTab = 'today' | 'home' | 'map' | 'people' | 'style' | 'race';

export interface WorldHudCallbacks {
  onOpenQuickRace: (siteId?: string) => void;
  onStartCruise: () => void;
  onLaunchStoryRace: (cfg: NonNullable<StoryChoice['launchDuel']>, speakerId?: string | null) => void;
  onWalkTo: (x: number, z: number, npcId?: string) => void;
  onTeleportTo: (x: number, z: number) => void;
  onSwitchLocation: (loc: WorldLocationId, spawn?: { x: number; z: number; yaw?: number }) => void;
  onWalkToSender?: (npcId: string, loc?: WorldLocationId) => void;
  onStartGroupHangout?: (hangoutId: string) => void;
  onRefreshHomeGuest: () => void;
  onBuyPart: (idx: number) => { ok: boolean; msg: string };
  onSetTune: (idx: 0 | 1 | 2, val: number) => void;
  onWrenchHull: () => { ok: boolean; msg: string };
  getLocation: () => WorldLocationId;
  getActiveCast: () => Array<{ cast: CastDef; spot: WaterfrontSpot; isObjective: boolean }>;
  onSelectHeroOutfit: (outfit: HeroOutfitId) => void;
  onStylePreviewChange: (active: boolean, pose?: 'stand' | 'strut' | 'dance') => void;
  onStyleSpinToggle: () => boolean;
  onTalkStart: (npcId: string) => void;
  onTalkEnd: () => void;
  onNpcReaction: (npcId: string, kind: NpcReactionKind, bubbleText?: string) => void;
  onNpcWalkOut: (npcId: string, bubbleText: string) => void;
  onStartHangoutWalk: (npcId: string, bubbleText: string, morningBeat?: StoryBeat | null) => void;
  onStartDinnerScene: (npcId: string, openingLine: string) => void;
  onSeatedToast: (bubbleText?: string) => void;
  onEndSeatedScene: () => void;
  onRunHomeAction: (action: 'couch' | 'drinks' | 'music' | 'balcony' | 'sleep') => void;
  onUpgradeHome: () => void;
  onInviteCompanion: (npcId: string | null, boardSkiNow?: boolean) => void;
  getCompanionId: () => string | null;
  onFocusBeatSpeaker: (npcId: string | null, bubbleText?: string) => boolean;
  onSlotChanged: (slot: SlotId) => void;
  onTriggerContext: (ctx: NearbyContext) => void;
  onObjectiveTap: () => void;
  onOpenReport: () => void;
  onSyncWorld?: () => void;
  onStoryReset?: () => void;
  onToggleSound?: () => boolean;
  isSoundEnabled?: () => boolean;
  onChime?: (kind: 'sms' | 'cash' | 'bond' | 'warn' | 'dock' | 'click') => void;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export class WorldHud {
  private bridge: StoryBridge;
  private cb: WorldHudCallbacks;

  private elWorldHud = document.getElementById('worldHud')!;
  private elZonePill = document.getElementById('wZone')!;
  private elObjBtn = document.getElementById('wObjBtn')!;
  private elObjTxt = document.getElementById('wObjTxt')!;
  private elPhoneBtn = document.getElementById('wPhoneBtn')!;
  private elPhoneMeta = document.getElementById('wPhoneMeta')!;
  private elPhoneDot = document.getElementById('wPhoneDot')!;
  private elHomeBtn = document.getElementById('wHomeBtn')!;
  private elLocBtn = document.getElementById('wLocBtn')!;
  private elCruiseBtn = document.getElementById('wCruiseBtn')!;
  private elRaceBtn = document.getElementById('wRaceBtn')!;
  private elToast = document.getElementById('wToast')!;
  private elSmsBanner = document.getElementById('wSmsBanner') as HTMLButtonElement | null;
  private elSmsFrom = document.getElementById('wSmsFrom');
  private elSmsText = document.getElementById('wSmsText');
  private elDeltaStack = document.getElementById('wDeltaStack');
  private elWorldPerf = document.getElementById('wPerf')!;

  private elCtxWrap = document.getElementById('wCtxWrap')!;
  private elCtxBtn = document.getElementById('wCtxBtn')!;
  private elCtxTitle = document.getElementById('wCtxTitle')!;
  private elCtxSub = document.getElementById('wCtxSub')!;

  private elJoy = document.getElementById('wJoy')!;
  private elJoyKnob = document.getElementById('wJoyKnob')!;

  private elTalkSheet = document.getElementById('talkSheet')!;
  private elTalkName = document.getElementById('talkName')!;
  private elTalkRole = document.getElementById('talkRole')!;
  private elTalkStats = document.getElementById('talkStats')!;
  private elTalkLine = document.getElementById('talkLine')!;
  private elTalkOpts = document.getElementById('talkOpts')!;
  private elTalkClose = document.getElementById('talkClose')!;

  private elStorySheet = document.getElementById('storySheet')!;
  private elStoryEye = document.getElementById('storyEye')!;
  private elStoryTitle = document.getElementById('storyTitle')!;
  private elStoryPlace = document.getElementById('storyPlace')!;
  private elStoryBody = document.getElementById('storyBody')!;
  private elStoryChoices = document.getElementById('storyChoices')!;
  private elStoryClose = document.getElementById('storyClose')!;

  private elPhoneSheet = document.getElementById('phoneSheet')!;
  private elPhoneTabs = document.getElementById('phoneTabs')!;
  private elPhoneBody = document.getElementById('phoneBody')!;
  private elPhoneHeadMeta = document.getElementById('phoneHeadMeta')!;
  private elSoundBtn = document.getElementById('phSoundBtn') as HTMLButtonElement | null;
  private elPhoneClose = document.getElementById('phoneClose')!;

  private activeTab: PhoneTab = 'today';
  private styleFilter: 'all' | 'female' | 'male' = 'all';
  private stylePose: 'stand' | 'strut' | 'dance' = 'stand';
  private styleSpinning = false;
  private activeNpcId: string | null = null;
  private dinnerModeActive = false;
  private activeBeat: StoryBeat | null = null;
  private currentCtx: NearbyContext | null = null;
  private lastZone = '';
  private lastCtxKey = '';
  private lastPerfTs = 0;
  private toastTimer: number | null = null;
  private smsTimer: number | null = null;
  private activeSmsBeatId: string | null = null;
  private resetArmedUntil = 0;
  private pendingLiveDeal: { npcId: string; action: string; title: string; stake: number } | null = null;

  constructor(bridge: StoryBridge, cb: WorldHudCallbacks) {
    this.bridge = bridge;
    this.cb = cb;

    this.elObjBtn.addEventListener('click', () => this.cb.onObjectiveTap());
    this.elPhoneBtn.addEventListener('click', () => this.openPhone('today'));
    this.elSmsBanner?.addEventListener('click', () => {
      const beatId = this.activeSmsBeatId;
      this.hideSmsBanner();
      this.cb.onChime?.('click');
      if (beatId && STORY_BEATS[beatId]) {
        this.openStoryBeat(beatId);
      } else {
        this.openPhone('today');
      }
    });
    this.elSoundBtn?.addEventListener('click', () => {
      const on = this.cb.onToggleSound ? this.cb.onToggleSound() : true;
      this.syncSoundBtn(on);
      this.cb.onChime?.('click');
    });
    this.syncSoundBtn(this.cb.isSoundEnabled ? this.cb.isSoundEnabled() : true);
    this.elHomeBtn.addEventListener('click', () => {
      const cur = this.cb.getLocation();
      if (cur === 'home') {
        this.cb.onSwitchLocation('basin', { x: -7.2, z: -11.2, yaw: 0 });
      } else {
        this.cb.onSwitchLocation('home');
      }
    });
    this.elLocBtn.addEventListener('click', () => {
      const cur = this.cb.getLocation();
      const next: WorldLocationId = cur === 'basin' || cur === 'home' ? 'sandbar' : cur === 'sandbar' ? 'stiltsville' : 'basin';
      this.cb.onSwitchLocation(next);
    });
    this.elCruiseBtn.addEventListener('click', () => this.cb.onStartCruise());
    this.elRaceBtn.addEventListener('click', () => this.cb.onOpenQuickRace());
    this.elCtxBtn.addEventListener('click', () => {
      if (this.currentCtx) this.cb.onTriggerContext(this.currentCtx);
    });
    this.elTalkClose.addEventListener('click', () => this.closeTalk());
    this.elStoryClose.addEventListener('click', () => this.closeStory());
    this.elPhoneClose.addEventListener('click', () => this.closePhone());

    this.elPhoneTabs.addEventListener('click', e => {
      const btn = (e.target as HTMLElement).closest('button[data-tab]') as HTMLButtonElement | null;
      if (!btn) return;
      this.activeTab = (btn.dataset.tab as PhoneTab) || 'today';
      this.syncStylePreviewState();
      this.renderPhone();
    });

    this.bridge.subscribe(() => {
      this.syncTopBar();
      if (!this.elPhoneSheet.hidden) this.renderPhone();
    });
    this.syncTopBar();
  }

  public syncSoundBtn(on: boolean): void {
    if (!this.elSoundBtn) return;
    this.elSoundBtn.textContent = on ? '🔊' : '🔇';
    this.elSoundBtn.classList.toggle('is-muted', !on);
  }

  public hideSmsBanner(): void {
    if (this.smsTimer !== null) {
      window.clearTimeout(this.smsTimer);
      this.smsTimer = null;
    }
    if (!this.elSmsBanner) return;
    this.elSmsBanner.classList.remove('is-on');
    this.elSmsBanner.hidden = true;
    this.activeSmsBeatId = null;
  }

  public showSmsBanner(msg: InboxMessage): void {
    if (!this.elSmsBanner || !this.elSmsFrom || !this.elSmsText) return;
    this.elSmsFrom.textContent = msg.fromName;
    this.elSmsText.textContent = msg.text;
    this.activeSmsBeatId = msg.beatId || null;
    this.elSmsBanner.hidden = false;
    void this.elSmsBanner.offsetWidth;
    this.elSmsBanner.classList.add('is-on');
    if (this.smsTimer !== null) window.clearTimeout(this.smsTimer);
    this.smsTimer = window.setTimeout(() => this.hideSmsBanner(), 5200);
    this.syncTopBar();
  }

  public popDelta(text: string, tone: 'pos' | 'neg' | 'warn' = 'pos'): void {
    if (!this.elDeltaStack) return;
    while (this.elDeltaStack.children.length >= 4) {
      this.elDeltaStack.firstElementChild?.remove();
    }
    const el = document.createElement('div');
    el.className = `w-delta-chip ${tone}`;
    el.textContent = text;
    this.elDeltaStack.appendChild(el);
    window.setTimeout(() => el.remove(), 1700);
  }

  public showToast(msg: string, durationMs = 3600): void {
    this.elToast.textContent = msg;
    this.elToast.hidden = false;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.elToast.hidden = true;
      this.toastTimer = null;
    }, durationMs);
  }

  public isOverlayOpen(): boolean {
    return !this.elTalkSheet.hidden || !this.elStorySheet.hidden || !this.elPhoneSheet.hidden;
  }

  public isStylePreviewOpen(): boolean {
    return !this.elPhoneSheet.hidden && this.activeTab === 'style';
  }

  private syncStylePreviewState(): void {
    const active = this.isStylePreviewOpen();
    this.elPhoneSheet.classList.toggle('is-style-dock', active);
    this.elWorldHud.classList.toggle('is-style-mirror', active);
    if (!active) this.styleSpinning = false;
    this.cb.onStylePreviewChange(active, this.stylePose);
  }

  public setVisible(visible: boolean): void {
    this.elWorldHud.hidden = !visible;
    if (!visible) {
      this.elWorldHud.classList.remove('is-talking');
      this.elTalkSheet.hidden = true;
      this.elStorySheet.hidden = true;
      this.elPhoneSheet.hidden = true;
      this.elJoy.hidden = true;
      this.elToast.hidden = true;
      this.hideSmsBanner();
      this.activeNpcId = null;
      this.dinnerModeActive = false;
      this.pendingLiveDeal = null;
      this.syncStylePreviewState();
    }
  }

  public syncTopBar(): void {
    const st = this.bridge.state;
    const sm = this.bridge.slotMeta();
    const obj = this.bridge.getObjective();
    const loc = this.cb.getLocation();
    const fac = this.bridge.factionLabel();
    const cloutK = st.clout >= 1000 ? `${(st.clout / 1000).toFixed(1)}K` : String(st.clout);
    const heatStr = st.heatBars > 0 ? ` · HEAT ${st.heatBars}/5` : '';
    const pendingSms = this.bridge.pendingReplyInboxCount();
    this.elObjTxt.textContent = obj.label;
    this.elPhoneMeta.textContent = `D${st.day} · ${fac.code !== 'none' ? fac.badge : sm.short} · $${st.cash.toLocaleString()}`;
    this.elPhoneDot.hidden = pendingSms === 0 && Boolean(st.gates?.g5);
    this.elPhoneHeadMeta.textContent = `D${st.day} ${sm.short} · ${fac.badge} · ${cloutK} CLOUT · $${st.cash.toLocaleString()}${heatStr}`;
    this.elHomeBtn.textContent = loc === 'home' ? 'PIER' : 'HOME';
    this.elHomeBtn.classList.toggle('is-active', loc === 'home');
    this.elLocBtn.textContent = loc === 'basin' || loc === 'home' ? 'SANDBAR' : loc === 'sandbar' ? 'STILTS' : 'BASIN';
    this.elLocBtn.classList.toggle('is-sandbar', loc !== 'basin');
  }

  public updateFrame(zone: string, ctx: NearbyContext | null, fps: number, draws: number): void {
    if (zone !== this.lastZone) {
      this.lastZone = zone;
      this.elZonePill.textContent = zone;
    }
    this.currentCtx = ctx;
    const key = ctx ? `${ctx.kind}:${ctx.id}:${ctx.label}` : '';
    if (key !== this.lastCtxKey) {
      this.lastCtxKey = key;
      if (ctx && !this.isOverlayOpen()) {
        this.elCtxTitle.textContent = ctx.label;
        this.elCtxSub.textContent = ctx.sub;
        this.elCtxBtn.classList.toggle('is-obj', !!ctx.isObjective);
        this.elCtxWrap.hidden = false;
      } else {
        this.elCtxWrap.hidden = true;
      }
    }
    if (this.isOverlayOpen()) this.elCtxWrap.hidden = true;

    const now = performance.now();
    if (now - this.lastPerfTs > 280) {
      this.lastPerfTs = now;
      this.elWorldPerf.textContent = `${Math.round(fps)} FPS · ${draws} DRW`;
    }
  }

  public setJoystick(active: boolean, baseX = 0, baseY = 0, dx = 0, dy = 0): void {
    this.elJoy.hidden = !active;
    if (!active) return;
    this.elJoy.style.left = `${baseX}px`;
    this.elJoy.style.top = `${baseY}px`;
    this.elJoyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  // ---------- Seated 3D Candlelit Waterfront Dinner Drawer ----------
  public openDinnerMenu(npcId: string, openingLine: string, statusNote = ''): void {
    const cast = this.bridge.getCast(npcId);
    if (!cast) return;
    this.closePhone();
    this.closeStory();
    this.activeNpcId = npcId;
    this.dinnerModeActive = true;

    const rel = this.bridge.getRel(npcId);
    const homeMeta = this.bridge.homeTierMeta();
    this.elTalkName.textContent = `${cast.fullName} · Dinner`;
    this.elTalkRole.textContent =
      this.cb.getLocation() === 'home'
        ? `Your ${homeMeta.name} Balcony · Candlelit Table for Two`
        : 'Candlelit Waterfront Table for Two · Seated Live in 3D';
    this.elTalkStats.innerHTML =
      `<span>Bond <b>${rel.bond}</b></span>` +
      (cast.romance ? `<span>Spark <b>♥ ${rel.spark}</b></span>` : `<span>Trust <b>${rel.trust}</b></span>`);
    this.elTalkLine.textContent = openingLine;
    this.elTalkOpts.innerHTML = '';

    if (statusNote) {
      const noteEl = document.createElement('div');
      noteEl.className = 'talk-status';
      noteEl.textContent = statusNote;
      this.elTalkOpts.appendChild(noteEl);
    }

    const courses: Array<{
      id: 'toast' | 'order' | 'realtalk' | 'invite_home';
      tag: string;
      cls: string;
      label: string;
      sub?: string;
    }> = [
      {
        id: 'toast',
        tag: 'TOAST 🥂',
        cls: 'tone-bold',
        label: 'Clink glasses across the candle lantern',
        sub: '+120 Clout · Bond & Spark',
      },
      {
        id: 'order',
        tag: 'ENTREE 🦞',
        cls: 'tone-dinner',
        label: 'Order grilled Biscayne snapper & chilled champagne',
        sub: 'Restores 100% Energy · +4 Bond',
      },
      {
        id: 'realtalk',
        tag: 'REAL TALK ♥',
        cls: 'tone-flirt',
        label: 'Lean in and ask what they really want on this tour',
        sub: '+6 Trust · +5 Bond · +6 Spark',
      },
    ];
    if (this.cb.getLocation() !== 'home') {
      courses.push({
        id: 'invite_home',
        tag: 'MY LOFT 🏠',
        cls: 'tone-home',
        label: `"Come back to my ${homeMeta.name} tonight"`,
        sub: 'Head straight to your 3D Waterfront Home together',
      });
    }

    for (const c of courses) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `talk-choice ${c.cls}`;
      b.innerHTML = `<span class="tone-tag">${c.tag}</span><span>${esc(c.label)}${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span>`;
      b.addEventListener('click', () => {
        const res = this.bridge.completeDinnerCourse(npcId, c.id);
        if (c.id === 'toast') {
          this.cb.onSeatedToast(`"To #40 — cheers!"`);
          this.popDelta('+120 Clout · Bond +4', 'pos');
          this.cb.onChime?.('bond');
        } else if (c.id === 'order') {
          this.popDelta('Energy 100% · Bond +4', 'pos');
          this.cb.onChime?.('bond');
        } else if (c.id === 'realtalk') {
          this.popDelta('Trust +6 · Bond +5', 'pos');
          this.cb.onChime?.('bond');
        } else if (c.id === 'invite_home' && res.acceptedHome) {
          this.popDelta('Heading Home · +5 Bond', 'pos');
          this.cb.onChime?.('bond');
          this.closeTalk();
          this.cb.onSwitchLocation('home');
          this.showToast(`🏠 Back at your ${homeMeta.name} with ${cast.name}!`, 4400);
          return;
        } else if (c.id === 'invite_home' && !res.acceptedHome) {
          this.cb.onChime?.('warn');
        }
        this.openDinnerMenu(npcId, res.line, res.note);
      });
      this.elTalkOpts.appendChild(b);
    }

    const standBtn = document.createElement('button');
    standBtn.type = 'button';
    standBtn.className = 'btn-ghost ph-sm talk-done';
    standBtn.textContent = 'Finish Dinner & Stand Up';
    standBtn.addEventListener('click', () => this.closeTalk());
    this.elTalkOpts.appendChild(standBtn);

    this.elTalkSheet.hidden = false;
  }

  // ---------- In-World 3D Talk Sheet ----------
  public openTalk(npcId: string): void {
    const cast = this.bridge.getCast(npcId);
    if (!cast) return;
    this.closePhone();
    this.closeStory();
    this.dinnerModeActive = false;
    this.pendingLiveDeal = null;

    const api = this.bridge.getCityApi();
    if (api?.ready() && api.person(npcId)) {
      api.headless(true);
      if (api.talkTo(npcId)) {
        this.activeNpcId = npcId;
        return;
      }
    }

    this.elWorldHud.classList.add('is-talking');
    this.activeNpcId = npcId;
    this.cb.onTalkStart(npcId);
    const rel = this.bridge.getRel(npcId);
    rel.met = true;
    this.bridge.save();

    const lock = this.bridge.isLockedOut(npcId);
    if (lock.locked) {
      this.renderTalk(
        cast,
        `"I have nothing to say to you right now. Walk away."`,
        true,
        `FROZEN OUT · ${lock.reason || 'Give them space.'}`,
        true
      );
    } else {
      const inHome = this.cb.getLocation() === 'home' && this.bridge.state.homeGuestId === npcId;
      const greet = inHome
        ? cast.romance
          ? `"Your ${this.bridge.homeTierMeta().name} feels miles away from the paddock noise. Come sit with me or pour us something."`
          : `"Love what you've done with the ${this.bridge.homeTierMeta().name}, #40. What's the move?"`
        : this.bridge.getDynamicGreeting(npcId);
      this.renderTalk(cast, greet, false);
    }
    this.elTalkSheet.hidden = false;
  }

  private renderTalk(cast: CastDef, line: string, afterReply = false, statusNote = '', isRefusal = false): void {
    const rel = this.bridge.getRel(cast.id);
    const gate = this.bridge.checkGate(cast.id);
    const isFollowing = this.cb.getCompanionId() === cast.id;
    const inHome = this.cb.getLocation() === 'home';
    const isHomeGuest = inHome && this.bridge.state.homeGuestId === cast.id;

    this.elTalkName.textContent = cast.fullName;
    this.elTalkRole.textContent = gate.agenda ? `${cast.role} · ${gate.agenda}` : cast.role;
    const gateHtml = gate.label
      ? `<span class="gate-chip ${gate.open ? 'is-open' : 'is-shut'}">${gate.open ? '✓ GATE OPEN' : `🔒 ${esc(gate.label)}`}</span>`
      : '';
    this.elTalkStats.innerHTML =
      gateHtml +
      `<span>Bond <b>${rel.bond}</b></span>` +
      (cast.romance ? `<span>Spark <b>♥ ${rel.spark}</b></span>` : `<span>Trust <b>${rel.trust}</b></span>`);
    this.elTalkLine.textContent = line;

    this.elTalkOpts.innerHTML = '';
    if (statusNote) {
      const noteEl = document.createElement('div');
      noteEl.className = `talk-status ${isRefusal ? 'is-refusal' : ''}`;
      noteEl.textContent = statusNote;
      this.elTalkOpts.appendChild(noteEl);
    }

    if (!afterReply) {
      const activeBeat = !inHome ? this.bridge.storyBeatForNpc(cast.id, this.cb.getLocation()) : null;
      if (activeBeat) {
        const beatBtn = document.createElement('button');
        beatBtn.type = 'button';
        beatBtn.className = 'talk-choice tone-beat';
        beatBtn.innerHTML =
          `<span class="tone-tag">★ STORY</span>` +
          `<span>${esc(activeBeat.title)}<small>${esc(activeBeat.eyebrow)}</small></span>`;
        beatBtn.addEventListener('click', () => {
          this.closeTalk();
          this.openStoryBeat(activeBeat.id);
        });
        this.elTalkOpts.appendChild(beatBtn);
      }

      const activeUlt = !inHome ? (this.bridge.state.ultimatums || []).find(u => u.who === cast.id) : null;
      if (activeUlt) {
        const ultBtn = document.createElement('button');
        ultBtn.type = 'button';
        ultBtn.className = 'talk-choice tone-beat';
        ultBtn.innerHTML =
          activeUlt.demand === 'pay'
            ? `<span class="tone-tag">⚠ $500</span><span>Settle Ultimatum · ${esc(activeUlt.label)}</span>`
            : `<span class="tone-tag">⚠ DUEL</span><span>Answer Challenge · ${esc(activeUlt.label)}</span>`;
        ultBtn.addEventListener('click', () => {
          if (activeUlt.demand === 'pay') {
            const pay = this.bridge.payUltimatum(cast.id, 500);
            if (!pay.ok) {
              this.cb.onChime?.('warn');
              this.showToast(pay.msg, 3600);
              return;
            }
            this.popDelta('-$500 · Grudge -15', 'neg');
            this.cb.onChime?.('cash');
            this.syncTopBar();
            this.renderTalk(cast, `"Smart call settling up cleanly, #40."`, true, pay.msg, false);
          } else {
            this.closeTalk();
            this.cb.onLaunchStoryRace(
              {
                rivalId: cast.id,
                rivalName: cast.fullName,
                siteId: 'lagoon',
                laps: 1,
                stake: 500,
                winBeatId: '',
                loseBeatId: '',
              },
              cast.id
            );
          }
        });
        this.elTalkOpts.appendChild(ultBtn);
      }

      if (this.pendingLiveDeal && this.pendingLiveDeal.npcId === cast.id) {
        const deal = this.pendingLiveDeal;
        const dealBtn = document.createElement('button');
        dealBtn.type = 'button';
        dealBtn.className = 'talk-choice tone-beat';
        if (deal.action === 'stunt_challenge') {
          dealBtn.innerHTML =
            `<span class="tone-tag">🌊 RIDE #40</span>` +
            `<span>${esc(deal.title)}<small>Head to Miami #40 together for a live Biscayne run</small></span>`;
          dealBtn.addEventListener('click', () => {
            this.pendingLiveDeal = null;
            this.closeTalk();
            this.cb.onInviteCompanion(cast.id, true);
          });
        } else {
          const siteId = deal.action === 'midnight_run' ? 'daytona' : 'lagoon';
          const laps = deal.action === 'midnight_run' ? 2 : 1;
          dealBtn.innerHTML =
            `<span class="tone-tag">🏁 RACE · $${deal.stake}</span>` +
            `<span>${esc(deal.title)}<small>Line up beside ${esc(cast.name)} on the starting gate</small></span>`;
          dealBtn.addEventListener('click', () => {
            this.pendingLiveDeal = null;
            this.closeTalk();
            this.cb.onLaunchStoryRace(
              {
                rivalId: cast.id,
                rivalName: cast.fullName,
                siteId,
                laps,
                stake: deal.stake,
                winBeatId: '',
                loseBeatId: '',
              },
              cast.id
            );
          });
        }
        this.elTalkOpts.appendChild(dealBtn);
      }

      // If inside Your 3D Home Loft with a guest, surface immediate physical Living-Space Activities right at the top!
      if (isHomeGuest) {
        const homeRow1 = document.createElement('div');
        homeRow1.className = 'talk-act-row';

        const couchBtn = document.createElement('button');
        couchBtn.type = 'button';
        couchBtn.className = 'talk-choice tone-home';
        couchBtn.innerHTML = `<span class="tone-tag">COUCH 🛋</span><span>Sit Together</span>`;
        couchBtn.addEventListener('click', () => {
          this.closeTalk();
          this.cb.onRunHomeAction('couch');
        });

        const drinkBtn = document.createElement('button');
        drinkBtn.type = 'button';
        drinkBtn.className = 'talk-choice tone-dinner';
        drinkBtn.innerHTML = `<span class="tone-tag">BAR 🍸</span><span>Pour Drinks</span>`;
        drinkBtn.addEventListener('click', () => {
          this.closeTalk();
          this.cb.onRunHomeAction('drinks');
        });

        homeRow1.appendChild(couchBtn);
        homeRow1.appendChild(drinkBtn);
        this.elTalkOpts.appendChild(homeRow1);

        const homeRow2 = document.createElement('div');
        homeRow2.className = 'talk-act-row';

        const musicBtn = document.createElement('button');
        musicBtn.type = 'button';
        musicBtn.className = 'talk-choice tone-ride';
        musicBtn.innerHTML = `<span class="tone-tag">VINYL 🎵</span><span>Spin &amp; Dance</span>`;
        musicBtn.addEventListener('click', () => {
          this.closeTalk();
          this.cb.onRunHomeAction('music');
        });

        const sleepBtn = document.createElement('button');
        sleepBtn.type = 'button';
        sleepBtn.className = 'talk-choice tone-flirt';
        sleepBtn.innerHTML = `<span class="tone-tag">STAY 🌅</span><span>Sleep Till Dawn</span>`;
        sleepBtn.addEventListener('click', () => {
          this.closeTalk();
          this.cb.onRunHomeAction('sleep');
        });

        homeRow2.appendChild(musicBtn);
        homeRow2.appendChild(sleepBtn);
        this.elTalkOpts.appendChild(homeRow2);
      }

      for (const r of cast.replies) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `talk-choice tone-${r.tone}`;
        const warnGate = !gate.open && (r.tone === 'flirt' || r.tone === 'bold') ? ' · 🔒' : '';
        b.innerHTML = `<span class="tone-tag">${r.tone === 'flirt' ? 'FLIRT ♥' : r.tone.toUpperCase()}${warnGate}</span><span>${esc(r.text)}</span>`;
        b.addEventListener('click', () => {
          const prevBond = rel.bond;
          const prevSpark = rel.spark;
          const prevGrudge = rel.grudge;
          const res = this.bridge.recordDialogueReply(cast.id, r);
          const afterRel = this.bridge.getRel(cast.id);
          const db = afterRel.bond - prevBond;
          const ds = afterRel.spark - prevSpark;
          const dg = afterRel.grudge - prevGrudge;
          if (res.lockedOut) {
            this.popDelta('Frozen Out 2D!', 'neg');
            this.cb.onChime?.('warn');
            this.closeTalk();
            this.showToast(`❄ ${cast.name} froze you out for 2 days and walked off!`, 4600);
            this.cb.onNpcWalkOut(cast.id, res.response);
            return;
          }
          if (res.refused) {
            this.popDelta(dg > 0 ? `Tension +${dg}` : 'Refused', 'neg');
            this.cb.onChime?.('warn');
            this.cb.onNpcReaction(cast.id, 'refuse');
          } else {
            const parts = [db > 0 ? `Bond +${db}` : '', ds > 0 ? `Spark +${ds}` : ''].filter(Boolean).join(' · ');
            if (parts) this.popDelta(parts, 'pos');
            this.cb.onChime?.('bond');
            const reactKind: NpcReactionKind =
              r.tone === 'flirt' ? 'flirt' : r.tone === 'bold' ? 'bold' : r.tone === 'playful' ? 'hype' : 'warm';
            this.cb.onNpcReaction(cast.id, reactKind);
          }
          this.renderTalk(cast, res.response, true, res.note || '', Boolean(res.refused));
        });
        this.elTalkOpts.appendChild(b);
      }

      const canDinner = gate.open || rel.bond >= 16;
      const canHome = gate.open || rel.bond >= 18;
      const canInvite = gate.open || rel.bond >= 14;
      const lockedOutInvites = !inHome && (rel.grudge >= 35 || (!gate.open && rel.bond < 14));

      if (lockedOutInvites) {
        const lockNote = document.createElement('div');
        lockNote.className = 'talk-status';
        lockNote.textContent =
          rel.grudge >= 35
            ? `Cold tension (Grudge ${rel.grudge}) — cool things down on the water before Dinner, Loft Invites, or Riding #40.`
            : `Locked until ${gate.label || 'Bond 14+'} — earn trust or wins to unlock Dinner, Loft Invites & Riding #40.`;
        this.elTalkOpts.appendChild(lockNote);
      } else {
        // Real Seated 3D Candlelit Dinner Date — walks both characters to the waterfront bistro table & sits them down!
        const dinnerBtn = document.createElement('button');
        dinnerBtn.type = 'button';
        dinnerBtn.className = 'talk-choice tone-dinner';
        dinnerBtn.innerHTML =
          `<span class="tone-tag">${canDinner ? 'DINNER 🍽' : '🔒 DINNER'}</span>` +
          `<span>Take ${esc(cast.name)} to Candlelit Waterfront Dinner ($45)<small>Physically walk &amp; sit together across the waterfront table</small></span>`;
        dinnerBtn.addEventListener('click', () => {
          const res = this.bridge.inviteToDinner(cast.id);
          if (!res.ok) {
            this.cb.onChime?.('warn');
            this.cb.onNpcReaction(cast.id, 'refuse');
            this.renderTalk(cast, res.openingLine || res.msg, true, res.msg, true);
            return;
          }
          this.popDelta('-$45 · +180 Clout', 'pos');
          this.cb.onChime?.('bond');
          this.closeTalk();
          this.showToast(res.msg, 3800);
          this.cb.onStartDinnerScene(cast.id, res.openingLine);
        });
        this.elTalkOpts.appendChild(dinnerBtn);

        // Invite Over to Your 3D Home Loft (Go Together Right Now OR Have Them Waiting at Your House Next!)
        if (!inHome) {
          const homeRow = document.createElement('div');
          homeRow.className = 'talk-act-row';

          const homeNowBtn = document.createElement('button');
          homeNowBtn.type = 'button';
          homeNowBtn.className = 'talk-choice tone-home';
          homeNowBtn.innerHTML = `<span class="tone-tag">${canHome ? 'LOFT NOW' : '🔒'}</span><span>Come to My Loft 🏠</span>`;
          homeNowBtn.addEventListener('click', () => {
            const res = this.bridge.inviteOverToHome(cast.id, true);
            if (!res.ok) {
              this.cb.onChime?.('warn');
              this.cb.onNpcReaction(cast.id, 'refuse');
              this.renderTalk(cast, res.line, true, res.note, true);
              return;
            }
            this.popDelta(`Bond +4${cast.romance ? ' · Spark +5' : ''}`, 'pos');
            this.cb.onChime?.('bond');
            this.closeTalk();
            this.cb.onSwitchLocation('home');
            this.showToast(`🏠 ${cast.name} came up to your ${this.bridge.homeTierMeta().name}!`, 4200);
          });

          const homeNextBtn = document.createElement('button');
          homeNextBtn.type = 'button';
          homeNextBtn.className = 'talk-choice tone-home';
          const isScheduled = this.bridge.state.scheduledHomeGuestId === cast.id;
          homeNextBtn.innerHTML = isScheduled
            ? `<span class="tone-tag">WAITING ✓</span><span>At Home Next</span>`
            : `<span class="tone-tag">${canHome ? 'MEET NEXT' : '🔒'}</span><span>Meet at My Place 🔑</span>`;
          homeNextBtn.addEventListener('click', () => {
            const res = this.bridge.inviteOverToHome(cast.id, false);
            if (!res.ok) {
              this.cb.onChime?.('warn');
              this.cb.onNpcReaction(cast.id, 'refuse');
              this.renderTalk(cast, res.line, true, res.note, true);
              return;
            }
            this.popDelta(`Bond +4${cast.romance ? ' · Spark +5' : ''}`, 'pos');
            this.cb.onChime?.('bond');
            this.cb.onNpcReaction(cast.id, cast.romance ? 'flirt' : 'warm', `"See you upstairs at your loft!"`);
            this.renderTalk(cast, res.line, true, res.note, false);
          });

          homeRow.appendChild(homeNowBtn);
          homeRow.appendChild(homeNextBtn);
          this.elTalkOpts.appendChild(homeRow);
        }

        if (cast.hangout && !inHome) {
          const h = cast.hangout;
          const hb = document.createElement('button');
          hb.type = 'button';
          hb.className = 'talk-choice tone-hangout';
          hb.innerHTML = `<span class="tone-tag">${gate.open ? 'HANGOUT' : '🔒 GATE'}</span><span>${esc(h.label)}<small>${esc(h.sub)}</small></span>`;
          hb.addEventListener('click', () => {
            const prevClout = this.bridge.state.clout;
            const res = this.bridge.runHangout(cast.id);
            if (!res.ok) {
              this.cb.onChime?.('warn');
              this.cb.onNpcReaction(cast.id, 'refuse');
              this.renderTalk(cast, res.msg, true, `LOCKED · ${gate.label || res.msg}`, true);
              return;
            }
            const dc = Math.max(0, this.bridge.state.clout - prevClout);
            this.popDelta(`+${dc} Clout`, 'pos');
            this.cb.onChime?.('bond');
            this.closeTalk();
            this.showToast(`${h.label} · +${dc} Clout`, 4400);
            this.cb.onStartHangoutWalk(cast.id, res.msg, res.morningBeat);
          });
          this.elTalkOpts.appendChild(hb);
        }

        // Live Physical 3D Actions: Walk With Me across the Marina OR Jog to Miami #40 & Ride Together!
        const actRow = document.createElement('div');
        actRow.className = 'talk-act-row';

        const followBtn = document.createElement('button');
        followBtn.type = 'button';
        followBtn.className = 'talk-choice tone-ride';
        followBtn.innerHTML = isFollowing
          ? `<span class="tone-tag">STAY</span><span>Stop following</span>`
          : `<span class="tone-tag">${canInvite ? 'FOLLOW' : '🔒'}</span><span>Walk with me</span>`;
        followBtn.addEventListener('click', () => {
          if (isFollowing) {
            this.cb.onInviteCompanion(null, false);
            this.closeTalk();
            this.showToast(`${cast.name} will hang tight here.`, 2800);
            return;
          }
          if (!canInvite) {
            this.cb.onChime?.('warn');
            this.cb.onNpcReaction(cast.id, 'refuse');
            this.renderTalk(
              cast,
              gate.refusal || `"Earn ${gate.label || 'a win on the water'} first before asking me to roll with you."`,
              true,
              `GATE LOCKED · ${gate.label || 'Build Bond first'}`,
              true
            );
            return;
          }
          this.closeTalk();
          this.cb.onInviteCompanion(cast.id, false);
        });

        const rideBtn = document.createElement('button');
        rideBtn.type = 'button';
        rideBtn.className = 'talk-choice tone-ride';
        rideBtn.innerHTML = `<span class="tone-tag">${canInvite ? 'RIDE #40' : '🔒'}</span><span>Hop on #40 🌊</span>`;
        rideBtn.addEventListener('click', () => {
          if (!canInvite) {
            this.cb.onChime?.('warn');
            this.cb.onNpcReaction(cast.id, 'refuse');
            this.renderTalk(
              cast,
              gate.refusal || `"Not hopping on #40 till you earn ${gate.label || 'respect on the bay'}."`,
              true,
              `GATE LOCKED · ${gate.label || 'Build Bond first'}`,
              true
            );
            return;
          }
          this.closeTalk();
          this.cb.onInviteCompanion(cast.id, true);
        });

        actRow.appendChild(followBtn);
        actRow.appendChild(rideBtn);
        this.elTalkOpts.appendChild(actRow);
      }

      // Live "Say it in your own words" AI input wired straight to /api/tour-talk (+ physical Dinner, Race, Boost & Loft triggers!)
      const form = document.createElement('form');
      form.className = 'talk-live-row';
      form.innerHTML =
        `<input type="text" class="talk-live-in" maxlength="220" placeholder="Challenge, ask to dinner, or say anything…" autocomplete="off" />` +
        `<button type="submit" class="talk-live-btn">Say</button>`;
      const inp = form.querySelector('input') as HTMLInputElement;
      const btn = form.querySelector('button') as HTMLButtonElement;
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const txt = inp.value.trim();
        if (!txt) return;
        inp.disabled = true;
        btn.disabled = true;
        btn.textContent = '…';
        const res = await this.bridge.sendLiveTalk(cast.id, txt, this.lastZone || 'The Basin');
        if (this.activeNpcId !== cast.id) return;
        if (res.walkedOut) {
          this.popDelta('Walked Out · 2D Lock', 'neg');
          this.cb.onChime?.('warn');
          this.closeTalk();
          this.showToast(`❄ ${cast.name} froze you out for 2 days and walked off!`, 4600);
          this.cb.onNpcWalkOut(cast.id, res.say);
          return;
        }

        const isNeg =
          (res.bond ?? 0) < 0 ||
          (res.grudge ?? 0) > 0 ||
          ['walk_out', 'revoke_access', 'issue_ultimatum', 'tip_heat', 'spread_rumor', 'defect_or_betray'].includes(
            res.action || ''
          );
        const askedDinner = /\b(dinner|grab food|eat with me|table for two)\b/i.test(txt);
        const askedHome = /\b(come over|my house|my place|my loft|back to my)\b/i.test(txt);
        if (
          !isNeg &&
          (res.action === 'date' || (askedDinner && (res.bond ?? 0) > 0)) &&
          !inHome &&
          (gate.open || rel.bond >= 16)
        ) {
          const din = this.bridge.inviteToDinner(cast.id);
          if (din.ok) {
            this.popDelta('-$45 · +180 Clout', 'pos');
            this.cb.onChime?.('bond');
            this.closeTalk();
            this.showToast(din.msg, 3800);
            this.cb.onStartDinnerScene(cast.id, res.say || din.openingLine);
            return;
          }
        }
        if (
          !isNeg &&
          askedHome &&
          (res.bond ?? 0) > 0 &&
          !inHome &&
          (gate.open || rel.bond >= 18) &&
          res.action !== 'secret_invite'
        ) {
          const hm = this.bridge.inviteOverToHome(cast.id, false);
          if (hm.ok) {
            this.popDelta(`Bond +4${cast.romance ? ' · Spark +5' : ''}`, 'pos');
            this.cb.onChime?.('bond');
            this.cb.onNpcReaction(cast.id, 'flirt', `"I'll be waiting upstairs at your loft!"`);
            this.renderTalk(cast, res.say, false, hm.note);
            return;
          }
        }

        let chimed = false;
        if (isNeg) {
          this.cb.onNpcReaction(cast.id, res.action === 'tip_heat' ? 'cold' : 'refuse');
          this.cb.onChime?.('warn');
          chimed = true;
        } else if (res.action === 'walk_with_me') {
          this.cb.onNpcReaction(cast.id, 'warm');
          this.cb.onInviteCompanion(cast.id, false);
        } else if (res.action === 'grudge_race' || res.action === 'side_bet' || res.action === 'midnight_run') {
          this.cb.onNpcReaction(cast.id, 'bold');
          this.pendingLiveDeal = {
            npcId: cast.id,
            action: res.action,
            title: res.actionTitle || (res.action === 'midnight_run' ? 'Midnight Channel Run' : 'Head-to-Head Sprint'),
            stake: res.stake || 500,
          };
        } else if (res.action === 'stunt_challenge') {
          this.cb.onNpcReaction(cast.id, 'hype');
          this.pendingLiveDeal = {
            npcId: cast.id,
            action: 'stunt_challenge',
            title: res.actionTitle || 'Hit Biscayne Wave Ramp Together',
            stake: 0,
          };
        } else if (res.action === 'secret_invite') {
          this.cb.onNpcReaction(cast.id, 'flirt');
          this.cb.onSyncWorld?.();
          this.cb.onChime?.('bond');
          chimed = true;
          this.showToast(`🔑 ${cast.name} slipped you a Loft invite — check Home!`, 4400);
        } else if (res.action === 'free_repair') {
          this.cb.onNpcReaction(cast.id, 'warm');
          this.cb.onSyncWorld?.();
          this.popDelta('Hull 100%', 'pos');
          this.cb.onChime?.('cash');
          chimed = true;
          this.showToast(`🔧 ${cast.name} wrenched #40 hull intake to 100%!`, 4200);
        } else if (res.action === 'tune_boost') {
          this.cb.onNpcReaction(cast.id, 'hype');
          this.cb.onSyncWorld?.();
          this.popDelta('+2.5% Boost (2R)', 'pos');
          this.cb.onChime?.('cash');
          chimed = true;
          this.showToast(`⚡ ${cast.name} dialed +2.5% boost for your next 2 races!`, 4400);
        } else if (res.action === 'sponsor_deal') {
          this.cb.onNpcReaction(cast.id, 'hype');
          this.cb.onSyncWorld?.();
          this.popDelta('Sponsor Deal!', 'pos');
          this.cb.onChime?.('cash');
          chimed = true;
          this.showToast(`💵 ${cast.name} backed #40 with a paddock deal!`, 4400);
        } else if ((res.spark ?? 0) > 0) {
          this.cb.onNpcReaction(cast.id, 'flirt');
        } else {
          this.cb.onNpcReaction(cast.id, 'warm');
        }
        if (res.action === 'tip_heat') {
          this.popDelta('+1 Patrol Heat!', 'warn');
          this.showToast(`🚨 ${cast.name} tipped off Marine Patrol (+1 Heat)!`, 4400);
        } else if (res.action === 'issue_ultimatum') {
          this.popDelta('Ultimatum!', 'warn');
          this.showToast(`⚠ ${cast.name} issued an ultimatum!`, 4400);
        } else if (res.action === 'spread_rumor') {
          this.showToast(`📰 Miami Feed blind item from ${cast.name}…`, 3800);
        }
        this.syncTopBar();
        const deltaParts: string[] = [];
        if (res.bond) deltaParts.push(`Bond ${res.bond > 0 ? '+' : ''}${res.bond}`);
        if (res.trust) deltaParts.push(`Trust ${res.trust > 0 ? '+' : ''}${res.trust}`);
        if (res.spark) deltaParts.push(`Spark ${res.spark > 0 ? '+' : ''}${res.spark}`);
        if (res.grudge) deltaParts.push(`Tension +${res.grudge}`);
        if (deltaParts.length) {
          this.popDelta(deltaParts.join(' · '), isNeg ? 'neg' : 'pos');
          if (!chimed) this.cb.onChime?.(isNeg ? 'warn' : 'bond');
        }
        if (res.action && res.action !== 'none') deltaParts.push(res.actionTitle || res.action.replace(/_/g, ' '));
        this.renderTalk(cast, res.say, false, deltaParts.join(' · '));
      });
      this.elTalkOpts.appendChild(form);
    } else {
      const done = document.createElement('button');
      done.type = 'button';
      done.className = 'btn-primary talk-done';
      done.textContent = inHome ? 'Back to Your Loft' : 'Back to Waterfront';
      done.addEventListener('click', () => this.closeTalk());
      this.elTalkOpts.appendChild(done);
    }
  }

  public closeTalk(): void {
    if (!this.elTalkSheet.hidden) {
      const wasDinner = this.dinnerModeActive;
      this.elTalkSheet.hidden = true;
      this.elWorldHud.classList.remove('is-talking');
      this.activeNpcId = null;
      this.dinnerModeActive = false;
      this.pendingLiveDeal = null;
      if (wasDinner) {
        this.cb.onEndSeatedScene();
      } else {
        this.cb.onTalkEnd();
      }
    }
  }

  // ---------- Written Story Cutscene Sheet (Live 3D Docked when Speaker is On-Pier!) ----------
  public openStoryBeat(beatId: string): void {
    const beat = STORY_BEATS[beatId];
    if (!beat) return;
    this.openCustomBeat(beat);
  }

  public openCustomBeat(beat: StoryBeat): void {
    this.closePhone();
    this.closeTalk();
    this.activeBeat = beat;
    this.renderStoryBeat(beat, beat.panels, beat.choices);
    this.elStorySheet.hidden = false;
  }

  private findBeatSpeakerId(panels: StoryPanel[]): string | null {
    for (const p of panels) {
      if (p.speaker && p.speaker !== 'you' && p.speaker !== 'phone') {
        return p.speaker;
      }
    }
    return null;
  }

  private renderStoryBeat(beat: StoryBeat, panels: StoryPanel[], choices: StoryChoice[]): void {
    this.elStoryEye.textContent = beat.eyebrow;
    this.elStoryTitle.textContent = beat.title;
    this.elStoryPlace.textContent = beat.placeLabel;

    // If the story speaker is physically standing on the 3D pier/deck, frame them live in 3D with zero black backdrop!
    const speakerId = this.findBeatSpeakerId(panels);
    const live3d = speakerId ? this.cb.onFocusBeatSpeaker(speakerId) : false;
    if (!live3d) this.cb.onFocusBeatSpeaker(null);
    this.elStorySheet.classList.toggle('is-live-3d', live3d);

    this.elStoryBody.innerHTML = panels
      .map(p => {
        const kindCls = p.kind ? `panel-${p.kind}` : 'panel-scene';
        return `<div class="story-panel ${kindCls}">
          ${p.speakerName ? `<div class="sp-head"><b>${esc(p.speakerName)}</b>${p.role ? `<span>${esc(p.role)}</span>` : ''}</div>` : ''}
          ${p.caption ? `<p class="sp-cap">${esc(p.caption)}</p>` : ''}
          ${p.line ? `<p class="sp-line">${esc(p.line)}</p>` : ''}
        </div>`;
      })
      .join('');

    this.elStoryChoices.innerHTML = '';
    if (!choices.length) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-primary';
      b.textContent = 'Continue';
      b.addEventListener('click', () => this.closeStory());
      this.elStoryChoices.appendChild(b);
      return;
    }

    for (const ch of choices) {
      const b = document.createElement('button');
      b.type = 'button';
      const canAfford = !ch.cost || this.bridge.state.cash >= ch.cost;
      b.className = `story-btn ${ch.launchDuel ? 'is-race' : ''}${!canAfford ? ' is-locked' : ''}`;
      if (!canAfford) b.disabled = true;
      const subTxt = (ch.sub ? ch.sub : '') + (!canAfford && ch.cost ? ` · Need $${ch.cost.toLocaleString()}` : '');
      b.innerHTML =
        `<span class="sb-main">${esc(ch.label)}</span>` +
        (subTxt ? `<span class="sb-sub">${esc(subTxt)}</span>` : '');
      b.addEventListener('click', () => {
        if (ch.cost && this.bridge.state.cash < ch.cost) {
          this.cb.onChime?.('warn');
          this.showToast(`Need $${ch.cost.toLocaleString()} cash!`, 3200);
          return;
        }
        if (ch.launchDuel) {
          if (ch.effects || ch.markOpeningStep != null || ch.advanceSlotTo) {
            this.bridge.applyChoice(ch);
          }
          const duel = ch.launchDuel;
          this.closeStory(true);
          this.cb.onLaunchStoryRace(duel, duel.rivalId || speakerId);
          return;
        }
        const prevSlot = this.bridge.state.slot;
        const prevCash = this.bridge.state.cash;
        const prevClout = this.bridge.state.clout;
        const prevHeat = this.bridge.state.heatBars || 0;
        this.bridge.applyChoice(ch);
        const dcash = this.bridge.state.cash - prevCash;
        const dclout = this.bridge.state.clout - prevClout;
        const dheat = (this.bridge.state.heatBars || 0) - prevHeat;
        if (dcash !== 0) {
          this.popDelta(`${dcash > 0 ? '+' : '-'}$${Math.abs(dcash).toLocaleString()}`, dcash > 0 ? 'pos' : 'neg');
          this.cb.onChime?.('cash');
        } else if (dheat > 0) {
          this.popDelta(`+${dheat} Patrol Heat`, 'warn');
          this.cb.onChime?.('warn');
        } else if (dclout !== 0) {
          this.popDelta(`${dclout > 0 ? '+' : ''}${dclout} Clout`, dclout > 0 ? 'pos' : 'neg');
          this.cb.onChime?.('bond');
        }
        this.cb.onSyncWorld?.();
        if (speakerId) {
          const hasGrudge = Boolean(ch.effects?.grudge && Object.keys(ch.effects.grudge).length > 0);
          this.cb.onNpcReaction(speakerId, hasGrudge ? 'refuse' : ch.tone === 'bold' ? 'hype' : 'warm');
        }
        if (this.bridge.state.slot !== prevSlot) {
          this.cb.onSlotChanged(this.bridge.state.slot);
        }
        if (ch.thenPanels && ch.thenPanels.length) {
          this.renderStoryBeat(beat, ch.thenPanels, []);
        } else if (ch.nextBeatId && STORY_BEATS[ch.nextBeatId]) {
          this.openStoryBeat(ch.nextBeatId);
        } else {
          this.closeStory();
        }
      });
      this.elStoryChoices.appendChild(b);
    }
  }

  public closeStory(silent = false): void {
    if (!this.elStorySheet.hidden) {
      const id = this.activeBeat?.id || '';
      this.elStorySheet.hidden = true;
      this.elStorySheet.classList.remove('is-live-3d');
      this.activeBeat = null;
      this.cb.onFocusBeatSpeaker(null);
      if (!silent && id) this.bridge.notifySceneClosed(id);
    }
  }

  private renderingPhone = false;

  // ---------- Slide-Up South Beach Phone ----------
  public openPhone(tab: PhoneTab = 'today'): void {
    this.closeTalk();
    this.closeStory();
    this.hideSmsBanner();
    this.activeTab = tab;
    this.syncSoundBtn(this.cb.isSoundEnabled ? this.cb.isSoundEnabled() : true);
    this.syncTopBar();
    this.elPhoneSheet.hidden = false;
    this.syncStylePreviewState();
    this.renderPhone();
  }

  public closePhone(): void {
    this.elPhoneSheet.hidden = true;
    this.syncStylePreviewState();
  }

  private renderPhone(): void {
    if (this.renderingPhone) return;
    this.renderingPhone = true;
    try {
    for (const b of this.elPhoneTabs.querySelectorAll('button[data-tab]')) {
      b.classList.toggle('on', (b as HTMLElement).dataset.tab === this.activeTab);
    }
    const st = this.bridge.state;
    this.elPhoneBody.innerHTML = '';

    if (this.activeTab === 'today') {
      const obj = this.bridge.getObjective();
      const fac = this.bridge.factionLabel();
      const slotBtns = SLOTS.map(
        s => `<button type="button" class="chip ${st.slot === s.id ? 'on' : ''}" data-slot="${s.id}">${s.short}</button>`
      ).join('');
      const gates = st.gates || {};
      const gatePills = [
        ['LANE', gates.g1 ? gates.g1.toUpperCase() : 'OPEN'],
        ['PIT', gates.g2 ? gates.g2.toUpperCase() : 'PENDING'],
        ['THE BOOK', gates.g4 ? gates.g4.toUpperCase() : 'PENDING'],
        ['FINALE', gates.g5 ? gates.g5.toUpperCase() : 'PENDING'],
      ]
        .map(([k, v]) => `<span class="gate-pill ${v !== 'PENDING' && v !== 'OPEN' ? 'done' : ''}">${k}: <b>${esc(v)}</b></span>`)
        .join('');
      const activeUlts = (st.ultimatums || []).filter(u => u.dueDay >= st.day);
      const ultCardHtml = activeUlts.length
        ? `<div class="ph-card ph-ult-card">
             <div class="ph-k">ACTIVE ULTIMATUMS (${activeUlts.length})</div>
             ${activeUlts
               .map(
                 u => `<div class="ph-part-row">
                   <div class="ph-part-info">
                     <b>${esc(this.bridge.getCast(u.who)?.name || u.who)} · ${esc(u.label)}</b>
                     <span>Due Day ${u.dueDay} · ${u.demand === 'pay' ? 'Settle $500 or Patrol Heat spikes' : 'Answer head-to-head on water'}</span>
                   </div>
                   <button type="button" class="btn-accent" data-ultwho="${esc(u.who)}" data-ultdem="${esc(u.demand)}">${u.demand === 'pay' ? 'Pay $500' : 'Race'}</button>
                 </div>`
               )
               .join('')}
           </div>`
        : '';
      this.bridge.checkCastArcTriggers();
      const inboxAll = (st.inbox || []).slice(0, 6);
      const unreadIds = new Set(inboxAll.filter(m => !m.read).map(m => m.id));
      const inboxCardHtml = `
        <div class="ph-card">
          <div class="ph-k">INBOX (${inboxAll.length})</div>
          ${
            inboxAll.length
              ? `<div class="ph-inbox-list">${inboxAll
                  .map(m => {
                    const smMsg = SLOTS.find(s => s.id === m.slot)?.short || m.slot;
                    const repliesHtml =
                      m.replies?.length && !m.repliedId
                        ? `<div class="ph-sms-replies">${m.replies
                            .map(
                              r =>
                                `<button type="button" class="ph-sms-btn tone-${esc(r.tone || 'cool')}" data-sms-id="${esc(m.id)}" data-reply-id="${esc(r.id)}">${esc(r.label)}</button>`
                            )
                            .join('')}</div>`
                        : m.repliedId
                          ? `<div class="ph-sms-sent"><b>You:</b> ${esc(m.repliedLabel || '')}</div>${
                              m.followUpLine
                                ? `<div class="ph-sms-followup"><b>${esc(m.fromName)}:</b> ${esc(m.followUpLine)}</div>`
                                : ''
                            }`
                          : '';
                    const openBtn =
                      m.beatId && STORY_BEATS[m.beatId] && (!m.replies?.length || Boolean(m.repliedId))
                        ? `<button type="button" class="btn-accent" data-inbox-beat="${esc(m.beatId)}">Open</button>`
                        : '';
                    return `<div class="ph-inbox-card ${unreadIds.has(m.id) ? 'is-unread' : ''}">
                      <div class="ph-inbox-row">
                        <span class="ph-inbox-from">${esc(m.fromName)}</span>
                        <span class="ph-inbox-meta">D${m.day} ${esc(smMsg)}${unreadIds.has(m.id) ? ' · NEW' : ''}</span>
                      </div>
                      <div class="ph-inbox-body">${esc(m.text)}</div>
                      ${repliesHtml}
                      ${openBtn ? `<div class="ph-row" style="margin-top:6px">${openBtn}</div>` : ''}
                    </div>`;
                  })
                  .join('')}</div>`
              : `<div class="ph-inbox-body" style="opacity:0.7">No texts yet — check back after hitting the dock or bay.</div>`
          }
        </div>
      `;
      const arcStatuses = this.bridge.getCastArcStatuses().slice().sort((a, b) => {
        const score = (x: typeof a) => (x.readyBeatId ? 0 : x.stage > 0 && !x.completed ? 1 : x.completed ? 3 : 2);
        return score(a) - score(b);
      });
      const readyArcCount = arcStatuses.filter(a => Boolean(a.readyBeatId)).length;
      const arcCardHtml = `
        <div class="ph-card">
          <div class="ph-k">CHARACTER ARCS (${arcStatuses.length}${readyArcCount ? ` · ${readyArcCount} READY` : ''})</div>
          <div class="ph-arc-list">
            ${arcStatuses
              .map(a => {
                const badge = a.completed ? '3/3 ★' : `${a.stage}/3`;
                const actionHtml = a.completed
                  ? `<span class="ph-arc-perk">ACTIVE</span>`
                  : a.readyBeatId && STORY_BEATS[a.readyBeatId]
                    ? `<button type="button" class="btn-accent ph-arc-go" data-arc-beat="${esc(a.readyBeatId)}" data-arc-loc="${esc(a.readyLoc || 'basin')}">Go ★</button>`
                    : `<span class="ph-arc-wait">RACE / DAY</span>`;
                return `<div class="ph-arc-row ${a.completed ? 'is-done' : a.readyBeatId ? 'is-ready' : ''}">
                  <div class="ph-arc-main">
                    <div class="ph-arc-top">
                      <b>${esc(a.def.title)}</b>
                      <span class="ph-arc-badge ${a.completed ? 'done' : a.readyBeatId ? 'ready' : ''}">${badge}</span>
                    </div>
                    <div class="ph-arc-sub">${esc(a.def.castName)} · ${esc(a.nextTitle)}</div>
                  </div>
                  ${actionHtml}
                </div>`;
              })
              .join('')}
          </div>
        </div>
      `;
      const groupList = this.bridge.getGroupHangoutStatuses();
      const groupCardHtml = `
        <div class="ph-card">
          <div class="ph-k">CREW HANGOUTS (${groupList.length} LIVE 3D MEETUPS)</div>
          <div class="ph-arc-list">
            ${groupList
              .map(g => {
                const priceTag = g.effectiveCost === 0 ? (g.def.cost > 0 ? 'VIP $0' : 'FREE') : `$${g.effectiveCost}`;
                const btnHtml = g.doneToday
                  ? `<span class="ph-arc-perk">DONE</span>`
                  : `<button type="button" class="${g.canAfford ? 'btn-accent' : 'btn-ghost'} ph-arc-go" data-group-id="${esc(g.def.id)}">Gather · ${priceTag}</button>`;
                return `<div class="ph-arc-row ${g.doneToday ? 'is-done' : 'is-ready'}">
                  <div class="ph-arc-main">
                    <div class="ph-arc-top">
                      <b>${esc(g.def.title)}</b>
                      <span class="ph-arc-badge ${g.doneToday ? 'done' : 'ready'}">${esc(g.def.locLabel)}</span>
                    </div>
                    <div class="ph-arc-sub">${esc(g.def.castLabel)} · ${esc(g.def.sub)}</div>
                  </div>
                  ${btnHtml}
                </div>`;
              })
              .join('')}
          </div>
        </div>
      `;
      if (unreadIds.size > 0) {
        this.bridge.markInboxRead();
        this.syncTopBar();
      }
      const rumors = (st.rumors || []).slice(0, 4);
      const feedReactions = st.feedReactions || {};
      const feedHtml = rumors.length
        ? `<div class="ph-feed-list">${rumors
            .map((r, idx) => {
              const rx = feedReactions[r.trim()];
              const body = rx
                ? `<div class="ph-sms-sent"><b>You:</b> ${esc(rx.youLine)}</div>
                   <div class="ph-sms-followup"><b>${esc(rx.replyFrom)}:</b> ${esc(rx.replyLine)}</div>`
                : `<div class="ph-feed-actions">
                     <button type="button" class="ph-feed-btn tone-warm" data-feed-idx="${idx}" data-stance="own">Own It 🔥</button>
                     <button type="button" class="ph-feed-btn tone-spicy" data-feed-idx="${idx}" data-stance="clap">Clap Back ⚡</button>
                     <button type="button" class="ph-feed-btn tone-cool" data-feed-idx="${idx}" data-stance="cool">Play Cool 🧊</button>
                   </div>`;
              return `<div class="ph-feed-card ${rx ? 'is-reacted' : ''}">
                <div class="ph-feed-text">${esc(r)}</div>
                ${body}
              </div>`;
            })
            .join('')}</div>`
        : `<div class="ph-inbox-body" style="opacity:0.7">No paddock chatter yet.</div>`;

      this.elPhoneBody.innerHTML = `
        <div class="ph-card ph-obj">
          <div class="ph-k">ACTIVE STORY CHAPTER</div>
          <div class="ph-title">${esc(obj.label)}</div>
          <div class="ph-gate-row">${gatePills}</div>
          <div class="ph-row">
            <button type="button" class="btn-primary ph-sm" id="phGoObj">${esc(obj.actionLabel || 'Go Now')}</button>
            <button type="button" class="btn-ghost ph-sm" id="phRest">Advance Time</button>
          </div>
        </div>
        <div class="ph-stats-grid">
          <div class="ph-stat"><span>FACTION LANE</span><b>${esc(fac.badge)}</b></div>
          <div class="ph-stat"><span>CLOUT · WINS</span><b>${st.clout.toLocaleString()} · ${st.racesWon}W</b></div>
          <div class="ph-stat"><span>BANKROLL</span><b>$${st.cash.toLocaleString()}</b></div>
          <div class="ph-stat"><span>ENERGY · HEAT</span><b>${st.energy}% · ${st.heatBars}/5</b></div>
        </div>
        ${inboxCardHtml}
        ${arcCardHtml}
        ${groupCardHtml}
        ${ultCardHtml}
        <div class="ph-card">
          <div class="ph-k">MIAMI TIME OF DAY (3D LIGHTING &amp; CAST)</div>
          <div class="chip-row" id="phSlotRow">${slotBtns}</div>
        </div>
        <div class="ph-card">
          <div class="ph-k">MIAMI FEED · REACT TO DOCK DRAMA</div>
          ${feedHtml}
        </div>
        <div class="ph-card">
          <div class="ph-k">JOURNAL</div>
          <ul class="ph-log">${st.log.slice(0, 4).map(l => `<li>${esc(l)}</li>`).join('')}</ul>
        </div>
        <div class="ph-row">
          <button type="button" class="btn-accent ph-sm" id="phPinBtn">Pin 3D Spot / Report</button>
          <a class="btn-ghost ph-sm" href="/plate-one">2D World Tour (9 Legs)</a>
        </div>
      `;

      this.elPhoneBody.querySelector('#phGoObj')?.addEventListener('click', () => {
        this.closePhone();
        this.cb.onObjectiveTap();
      });
      this.elPhoneBody.querySelectorAll('button[data-sms-id][data-reply-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          const msgId = el.dataset.smsId!;
          const replyId = el.dataset.replyId!;
          const res = this.bridge.replyToInbox(msgId, replyId);
          if (!res.ok) return;
          this.cb.onChime?.(res.chime);
          if (res.deltas.length) {
            this.popDelta(res.deltas.slice(0, 2).join(' · '), res.chime === 'warn' ? 'warn' : 'pos');
          }
          this.syncTopBar();
          const act = res.action;
          if (act?.type === 'open_beat' && act.beatId && STORY_BEATS[act.beatId]) {
            if (act.locationId && act.locationId !== this.cb.getLocation()) {
              this.cb.onSwitchLocation(act.locationId);
            }
            this.closePhone();
            this.openStoryBeat(act.beatId);
            return;
          }
          if (act?.type === 'meet_at_loft') {
            const inv = this.bridge.inviteOverToHome(act.npcId || res.msg!.fromId, false, true);
            this.showToast(inv.note || 'Guest waiting upstairs at your loft!', 3800);
            this.renderPhone();
            return;
          }
          if (act?.type === 'walk_to_sender') {
            this.closePhone();
            this.cb.onWalkToSender?.(act.npcId || res.msg!.fromId, act.locationId);
            return;
          }
          if (act?.type === 'book_duel') {
            const targetId = act.npcId || res.msg!.fromId;
            const c = this.bridge.getCast(targetId);
            this.closePhone();
            this.cb.onLaunchStoryRace(
              {
                rivalId: targetId,
                rivalName: c?.fullName || targetId,
                siteId: 'lagoon',
                laps: 1,
                stake: 400,
                winBeatId: '',
                loseBeatId: '',
              },
              targetId
            );
            return;
          }
          this.showToast(`Replied to ${res.msg!.fromName}`, 2600);
          this.renderPhone();
        });
      });
      this.elPhoneBody.querySelectorAll('button[data-arc-beat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          const beatId = el.dataset.arcBeat;
          const loc = el.dataset.arcLoc as WorldLocationId | undefined;
          if (!beatId || !STORY_BEATS[beatId]) return;
          if (loc && loc !== this.cb.getLocation()) {
            this.cb.onSwitchLocation(loc);
          }
          this.closePhone();
          this.openStoryBeat(beatId);
        });
      });
      this.elPhoneBody.querySelectorAll('button[data-group-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLButtonElement).dataset.groupId;
          if (!id) return;
          this.cb.onStartGroupHangout?.(id);
        });
      });
      this.elPhoneBody.querySelectorAll('button[data-feed-idx][data-stance]').forEach(btn => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          const idx = Number(el.dataset.feedIdx);
          const stance = el.dataset.stance as 'own' | 'clap' | 'cool';
          const text = rumors[idx];
          if (!text) return;
          const res = this.bridge.reactToRumor(text, stance);
          if (!res.ok) return;
          this.cb.onChime?.(res.chime);
          if (res.deltas.length) {
            this.popDelta(res.deltas.slice(0, 2).join(' · '), res.chime === 'warn' ? 'warn' : 'pos');
          }
          this.syncTopBar();
          this.renderPhone();
        });
      });
      this.elPhoneBody.querySelectorAll('button[data-inbox-beat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLButtonElement).dataset.inboxBeat;
          if (id && STORY_BEATS[id]) {
            this.closePhone();
            this.openStoryBeat(id);
          }
        });
      });
      this.elPhoneBody.querySelectorAll('button[data-ultwho]').forEach(btn => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          const who = el.dataset.ultwho!;
          const dem = el.dataset.ultdem!;
          if (dem === 'pay') {
            const res = this.bridge.payUltimatum(who, 500);
            if (!res.ok) {
              this.cb.onChime?.('warn');
            } else {
              this.popDelta('-$500 · Grudge -15', 'neg');
              this.cb.onChime?.('cash');
            }
            this.syncTopBar();
            this.showToast(res.msg, 3800);
            this.renderPhone();
          } else {
            const c = this.bridge.getCast(who);
            this.closePhone();
            this.cb.onLaunchStoryRace(
              {
                rivalId: who,
                rivalName: c?.fullName || who,
                siteId: 'lagoon',
                laps: 1,
                stake: 500,
                winBeatId: '',
                loseBeatId: '',
              },
              who
            );
          }
        });
      });
      this.elPhoneBody.querySelector('#phRest')?.addEventListener('click', () => {
        this.bridge.advanceSlot(15);
        this.cb.onSlotChanged(this.bridge.state.slot);
        this.renderPhone();
      });
      this.elPhoneBody.querySelector('#phSlotRow')?.addEventListener('click', e => {
        const b = (e.target as HTMLElement).closest('button[data-slot]') as HTMLButtonElement | null;
        if (!b) return;
        const sl = b.dataset.slot as SlotId;
        this.bridge.setSlot(sl);
        this.cb.onSlotChanged(sl);
        this.renderPhone();
      });
      this.elPhoneBody.querySelector('#phPinBtn')?.addEventListener('click', () => {
        this.closePhone();
        this.cb.onOpenReport();
      });
      return;
    }

    if (this.activeTab === 'home') {
      const curLoc = this.cb.getLocation();
      const tier = st.homeTier || 1;
      const meta = this.bridge.homeTierMeta(tier);
      const nextMeta = tier < 3 ? HOME_TIERS.find(t => t.tier === tier + 1) || null : null;
      const totalWins = st.racesWon || 0;
      const trophies = st.trophies || [];
      const mementos = st.homeMementos || [];
      const hull = st.hullCondition ?? 100;

      const activeGuest = st.homeGuestId ? this.bridge.getCast(st.homeGuestId) : null;
      const schedGuest = st.scheduledHomeGuestId ? this.bridge.getCast(st.scheduledHomeGuestId) : null;
      const invitable = CAST_ROSTER.filter(c => {
        const g = this.bridge.checkGate(c.id);
        const r = this.bridge.getRel(c.id);
        const lk = this.bridge.isLockedOut(c.id).locked;
        return !lk && r.grudge < 35 && (g.open || r.bond >= 18) && c.id !== st.homeGuestId && c.id !== st.scheduledHomeGuestId;
      }).slice(0, 6);

      const trophyLabels: Record<string, string> = {
        dawn_duel: '🏆 Dawn Duel #40 Cup',
        havasu: '🏆 Lake Havasu Cup',
        pattaya: '🏆 Pattaya Bay Cup',
        bayou: '🏆 Blackwater Bayou Cup',
        redrock: '🏆 Red Rock Reservoir Cup',
        daytona: '🏆 Daytona Beach Cup',
        stormhead: '🏆 Stormhead Rocks Cup',
        arena: '🏆 Sundown Stadium Cup',
        glacier: '🏆 Glacier Lake Cup',
        lagoon: '🏆 Coral Lagoon Cup',
        river: '🏆 Riverfront Cup',
        cayman: '🏆 Jet Around Cayman Cup',
        podium: '🥈 Tour Podium Plaque',
      };
      const trophyHtml = trophies.length
        ? trophies.map(t => `<span class="ph-trophy-chip">${esc(trophyLabels[t] || `🏆 ${t.toUpperCase()} Cup`)}</span>`).join('')
        : `<span class="ph-trophy-chip" style="opacity:0.65">Win a P1 heat to mount your first 3D Gold Cup!</span>`;

      const memHtml = mementos.length
        ? mementos
            .map(id => {
              const c = this.bridge.getCast(id);
              return `<span class="ph-trophy-chip is-mem">♥ ${esc(c ? `${c.name}'s Keepsake` : id)}</span>`;
            })
            .join('')
        : `<span class="ph-trophy-chip is-mem" style="opacity:0.65">Invite crew or romance guests over to collect keepsakes</span>`;

      const upgBtnHtml = nextMeta
        ? `<button type="button" class="btn-accent ph-sm" id="phUpgHome">${
            totalWins >= nextMeta.freeWins
              ? `FREE UNLOCK (${totalWins}W) · ${esc(nextMeta.badge)}`
              : `Upgrade · $${nextMeta.cost.toLocaleString()} (or ${nextMeta.freeWins}W)`
          }</button>`
        : `<span class="gate-pill done">★ MAX TIER 3 PENTHOUSE</span>`;

      this.elPhoneBody.innerHTML = `
        <div class="ph-card ph-home-hero">
          <div class="ph-k">YOUR 3D LIVING SPACE · TIER ${tier}/3</div>
          <div class="ph-title">${esc(meta.name)}</div>
          <div style="font-size:12px;color:var(--muted)">${esc(meta.vibe)}</div>
          <div class="ph-row">
            <button type="button" class="btn-primary ph-sm" id="phEnterHome">${
              curLoc === 'home' ? 'Walk Around Loft' : 'Go Home Now (3D)'
            }</button>
            ${upgBtnHtml}
          </div>
        </div>
        <div class="ph-card">
          <div class="ph-k">HOUSEGUESTS &amp; LIVING-SPACE INVITES</div>
          <div class="ph-title">${
            activeGuest
              ? `♥ ${esc(activeGuest.fullName)} is inside your loft`
              : schedGuest
                ? `🔑 ${esc(schedGuest.fullName)} is waiting at your loft next!`
                : 'Loft is quiet · Text someone to come over'
          }</div>
          ${
            curLoc === 'home'
              ? `<div class="chip-row" id="phHomeActs">
                  <button type="button" class="chip" data-hact="couch">🛋 Couch</button>
                  <button type="button" class="chip" data-hact="drinks">🍸 Bar</button>
                  <button type="button" class="chip" data-hact="music">🎵 Vinyl</button>
                  <button type="button" class="chip" data-hact="sleep">🌅 Sleep</button>
                </div>`
              : ''
          }
          ${
            invitable.length
              ? `<div style="font-size:11px;color:var(--muted)">Text to meet at your place next:</div>
                 <div class="chip-row" id="phQuickInvite">
                   ${invitable.map(c => `<button type="button" class="chip" data-inv="${c.id}">+ ${esc(c.name)}</button>`).join('')}
                 </div>`
              : ''
          }
        </div>
        <div class="ph-card">
          <div class="ph-k">3D TROPHY WALL (${trophies.length}/13) &amp; #40 HULL (${hull}%)</div>
          <div class="ph-trophy-grid">${trophyHtml}</div>
          <div class="ph-k" style="margin-top:4px">GUEST MEMENTOS ON DISPLAY (${mementos.length})</div>
          <div class="ph-trophy-grid">${memHtml}</div>
        </div>
      `;

      this.elPhoneBody.querySelector('#phEnterHome')?.addEventListener('click', () => {
        this.closePhone();
        if (this.cb.getLocation() !== 'home') {
          this.cb.onSwitchLocation('home');
        }
      });
      this.elPhoneBody.querySelector('#phUpgHome')?.addEventListener('click', () => {
        this.cb.onUpgradeHome();
        this.renderPhone();
      });
      this.elPhoneBody.querySelector('#phHomeActs')?.addEventListener('click', e => {
        const b = (e.target as HTMLElement).closest('button[data-hact]') as HTMLButtonElement | null;
        if (!b) return;
        const act = b.dataset.hact as 'couch' | 'drinks' | 'music' | 'balcony' | 'sleep';
        this.closePhone();
        this.cb.onRunHomeAction(act);
      });
      this.elPhoneBody.querySelector('#phQuickInvite')?.addEventListener('click', e => {
        const b = (e.target as HTMLElement).closest('button[data-inv]') as HTMLButtonElement | null;
        if (!b) return;
        const npcId = b.dataset.inv!;
        const res = this.bridge.inviteOverToHome(npcId, this.cb.getLocation() === 'home');
        if (res.ok) {
          const nm = this.bridge.getCast(npcId)?.name || npcId;
          if (this.cb.getLocation() === 'home') {
            this.cb.onRefreshHomeGuest();
          } else {
            this.showToast(`🔑 ${nm}: "See you at your loft — I'll be waiting inside!"`, 4200);
          }
        } else {
          this.showToast(res.note || res.line, 3800);
        }
        this.renderPhone();
      });
      return;
    }

    if (this.activeTab === 'map') {
      const curLoc = this.cb.getLocation();
      const groups: Array<{ k: 'waterfront' | 'landing' | 'inland'; title: string }> = [
        { k: 'waterfront', title: 'WALKABLE 3D DISTRICTS, YOUR HOME & OPEN BAY (LIVE 3D)' },
        { k: 'landing', title: 'BISCAYNE BAY LANDINGS (RIDE OUT)' },
        { k: 'inland', title: 'GATED MIAMI DISTRICTS (FACTION & CLOUT DOORS)' },
      ];
      for (const g of groups) {
        const sec = document.createElement('div');
        sec.className = 'ph-sec';
        sec.innerHTML = `<div class="ph-k">${g.title}</div>`;
        for (const d of MAP_DESTINATIONS.filter(x => x.group === g.k)) {
          const isStoryChela = d.id === 'casa' && st.openingStep === 2;
          const door = this.bridge.checkDistrictDoor(d.id);
          const isFeatured3D =
            d.location === 'home' || d.location === 'sandbar' || d.location === 'stiltsville' || d.location === 'cruise';
          const badge = !door.open
            ? door.badge || 'LOCKED'
            : door.badge
              ? door.badge
              : d.location === 'cruise'
                ? 'RIDE 3D'
                : d.location === 'home' || d.location === 'sandbar' || d.location === 'stiltsville'
                  ? curLoc === d.location
                    ? 'HERE · 3D'
                    : d.location === 'home'
                      ? 'HOME 3D'
                      : 'GO 3D'
                  : d.group === 'waterfront'
                    ? 'WALK 3D'
                    : d.group === 'landing'
                      ? 'RIDE'
                      : 'ENTER';
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `ph-dest ${isStoryChela || isFeatured3D ? 'is-obj' : ''} ${!door.open ? 'is-locked' : ''}`;
          card.innerHTML = `
            <div class="pd-main">
              <b>${isStoryChela ? '★ ' : !door.open ? '🔒 ' : ''}${esc(d.name)}</b>
              <span>${esc(!door.open && door.reason ? door.reason : d.subtitle)}</span>
            </div>
            <span class="pd-go">${esc(badge)}</span>
          `;
          card.addEventListener('click', () => {
            if (!door.open) {
              this.showToast(door.reason || 'District door locked.', 4200);
              return;
            }
            this.closePhone();
            if (d.id === 'casa' && st.openingStep === 2) {
              this.openStoryBeat('open_chela');
            } else if (d.location === 'cruise') {
              this.cb.onStartCruise();
            } else if (d.location) {
              this.cb.onSwitchLocation(d.location, d.walkSpot);
            } else if (d.walkSpot) {
              if (this.cb.getLocation() !== 'basin') {
                this.cb.onSwitchLocation('basin', d.walkSpot);
              } else {
                this.cb.onTeleportTo(d.walkSpot.x, d.walkSpot.z);
              }
            } else if (d.storyBeatId) {
              this.openStoryBeat(d.storyBeatId);
            }
          });
          sec.appendChild(card);
        }
        this.elPhoneBody.appendChild(sec);
      }
      return;
    }

    if (this.activeTab === 'people') {
      const curLoc = this.cb.getLocation();
      const present = this.cb.getActiveCast();
      const presentIds = new Set(present.map(p => p.cast.id));

      const hereSec = document.createElement('div');
      hereSec.className = 'ph-sec';
      const hereTitle =
        curLoc === 'home'
          ? 'INSIDE YOUR 3D HOME LOFT RIGHT NOW'
          : curLoc === 'sandbar'
            ? 'ON HAULOVER SANDBAR & YACHT RIGHT NOW'
            : curLoc === 'stiltsville'
              ? 'ON STILTSVILLE OFFSHORE DECK RIGHT NOW'
              : 'ON THE WATERFRONT RIGHT NOW';
      hereSec.innerHTML = `<div class="ph-k">${hereTitle} (${present.length})</div>`;
      for (const p of present) {
        const rel = this.bridge.getRel(p.cast.id);
        const lock = this.bridge.isLockedOut(p.cast.id);
        const gate = this.bridge.checkGate(p.cast.id);
        const gateTxt = lock.locked
          ? 'FROZEN 2D'
          : gate.label
            ? gate.open
              ? '✓ Gate Open'
              : `🔒 ${gate.label}`
            : '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ph-person ${p.isObjective ? 'is-obj' : ''} ${lock.locked ? 'is-locked' : ''}`;
        btn.innerHTML = `
          <div class="pp-main">
            <b>${p.isObjective ? '★ ' : lock.locked ? '❄ ' : ''}${esc(p.cast.fullName)}</b>
            <span>${esc(p.spot.zoneLabel)} · ${esc(p.cast.role)}</span>
          </div>
          <div class="pp-meta">
            <em>Bond ${rel.bond}${p.cast.romance ? ` · ♥ ${rel.spark}` : ''}${gateTxt ? ` · ${esc(gateTxt)}` : ''}</em>
            <span class="pd-go">${lock.locked ? 'COLD' : 'WALK'}</span>
          </div>
        `;
        btn.addEventListener('click', () => {
          this.closePhone();
          this.cb.onWalkTo(p.spot.x, p.spot.z, p.cast.id);
        });
        hereSec.appendChild(btn);
      }
      this.elPhoneBody.appendChild(hereSec);

      const awaySec = document.createElement('div');
      awaySec.className = 'ph-sec';
      awaySec.innerHTML = `<div class="ph-k">${
        curLoc !== 'basin'
          ? 'AT THE BASIN & AROUND MIAMI (SWITCH LOCATION OR TIME)'
          : 'ELSEWHERE IN MIAMI (CHANGE TIME SLOT TO MEET)'
      }</div>`;
      for (const c of CAST_ROSTER.filter(x => !presentIds.has(x.id))) {
        const slots = Object.keys(c.slots)
          .map(s => SLOTS.find(x => x.id === s)?.short || s)
          .join(' / ');
        const row = document.createElement('div');
        row.className = 'ph-person is-away';
        row.innerHTML = `
          <div class="pp-main">
            <b>${esc(c.fullName)}</b>
            <span>${esc(c.offLocation)} · Docks at ${esc(slots || 'Special')}</span>
          </div>
        `;
        awaySec.appendChild(row);
      }
      this.elPhoneBody.appendChild(awaySec);
      return;
    }

    if (this.activeTab === 'style') {
      const sec = document.createElement('div');
      sec.className = 'ph-sec';
      const womenCount = HERO_OUTFITS.filter(o => o.gender === 'female').length;
      const menCount = HERO_OUTFITS.filter(o => o.gender === 'male').length;
      const filtered =
        this.styleFilter === 'all'
          ? HERO_OUTFITS
          : HERO_OUTFITS.filter(o => o.gender === this.styleFilter);
      sec.innerHTML = `
        <div class="ph-k">LIVE 3D MIRROR · ${HERO_OUTFITS.length} LOOKS (DRAG ABOVE TO ROTATE)</div>
        <div class="ph-pose-row" id="phStylePose">
          <button type="button" class="chip ${this.stylePose === 'stand' ? 'on' : ''}" data-pose="stand">Stand</button>
          <button type="button" class="chip ${this.stylePose === 'strut' ? 'on' : ''}" data-pose="strut">Strut</button>
          <button type="button" class="chip ${this.stylePose === 'dance' ? 'on' : ''}" data-pose="dance">Dance</button>
          <button type="button" class="chip ${this.styleSpinning ? 'on' : ''}" data-spin="1">360° Spin ↺</button>
        </div>
        <div class="chip-row" id="phStyleFilter" style="margin-bottom:6px">
          <button type="button" class="chip ${this.styleFilter === 'all' ? 'on' : ''}" data-sf="all">ALL (${HERO_OUTFITS.length})</button>
          <button type="button" class="chip ${this.styleFilter === 'female' ? 'on' : ''}" data-sf="female">WOMEN (${womenCount})</button>
          <button type="button" class="chip ${this.styleFilter === 'male' ? 'on' : ''}" data-sf="male">MEN (${menCount})</button>
        </div>
      `;
      sec.querySelector('#phStylePose')?.addEventListener('click', e => {
        const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
        if (!b) return;
        if (b.dataset.pose) {
          this.stylePose = b.dataset.pose as 'stand' | 'strut' | 'dance';
          this.cb.onStylePreviewChange(true, this.stylePose);
          this.renderPhone();
        } else if (b.dataset.spin) {
          this.styleSpinning = this.cb.onStyleSpinToggle();
          this.renderPhone();
        }
      });
      sec.querySelector('#phStyleFilter')?.addEventListener('click', e => {
        const b = (e.target as HTMLElement).closest('button[data-sf]') as HTMLButtonElement | null;
        if (!b) return;
        this.styleFilter = (b.dataset.sf as 'all' | 'female' | 'male') || 'all';
        this.renderPhone();
      });
      const grid = document.createElement('div');
      grid.className = 'ph-style-grid';
      for (const o of filtered) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `ph-outfit ${st.heroOutfit === o.id ? 'on' : ''}`;
        b.innerHTML = `<b>${esc(o.label)}</b><span>${esc(o.vibe)}</span>`;
        b.addEventListener('click', () => {
          this.bridge.setHeroOutfit(o.id);
          this.cb.onSelectHeroOutfit(o.id);
          this.renderPhone();
        });
        grid.appendChild(b);
      }
      sec.appendChild(grid);

      const hull = st.hullCondition ?? 100;
      const boostLeft = st.tuneBoostRaces || 0;
      const partsArr = st.parts || [];
      const tuneArr = st.tune || [0, 0, 0];
      const fxAxes = ['Top', 'Acc', 'Launch', 'Turn', 'Grip'];
      const fmtPartFx = (fx: number[]) =>
        fx
          .map((v, k) => (v ? `+${v}% ${fxAxes[k]}` : ''))
          .filter(Boolean)
          .join(' · ');

      const familyDisc = Boolean(st.flags?.['perk_family_ledger']);
      const partsHtml = PARTS.map((p, idx) => {
        const lvl = partsArr[idx] || 0;
        const max = lvl >= 3;
        const cost = max ? 0 : familyDisc ? Math.round(p.cost[lvl] * 0.8) : p.cost[lvl];
        const canBuy = !max && st.cash >= cost;
        return `
          <div class="ph-part-row">
            <div class="ph-part-info">
              <b>${esc(p.name)} <span style="color:var(--cyan)">L${lvl}/3</span></b>
              <span>${esc(fmtPartFx(p.fx))} / lvl${familyDisc && !max ? ' · -20%' : ''}</span>
            </div>
            <button type="button" class="${canBuy ? 'btn-accent' : 'btn-ghost'}" data-buypart="${idx}" ${max ? 'disabled' : ''}>
              ${max ? 'MAX' : `$${cost.toLocaleString()}`}
            </button>
          </div>
        `;
      }).join('');

      const tuneHtml = TUNE.map((t, idx) => {
        const cur = tuneArr[idx] ?? 0;
        const btns = [-2, -1, 0, 1, 2]
          .map(
            v =>
              `<button type="button" class="${cur === v ? 'on' : ''}" data-tidx="${idx}" data-tval="${v}">${v > 0 ? `+${v}` : v}</button>`
          )
          .join('');
        return `
          <div class="ph-tune-row">
            <div class="ph-tune-head"><span>${esc(t.name)}</span><b>${cur > 0 ? `+${cur}` : cur}</b></div>
            <div class="ph-tune-btns">
              <span class="ph-tune-end">${esc(t.lo)}</span>
              ${btns}
              <span class="ph-tune-end">${esc(t.hi)}</span>
            </div>
          </div>
        `;
      }).join('');

      const skiCard = document.createElement('div');
      skiCard.className = 'ph-card';
      skiCard.innerHTML = `
        <div class="ph-k">BAY 7 GARAGE · #40 HULL (${hull}%)${boostLeft > 0 ? ` · ⚡ BOOST (${boostLeft}R)` : ''}</div>
        <div class="ph-title">${hull < 92 ? 'Hull Worn — Wrench Intake with Rory' : 'Bay 7 Speed Shop & Race Setup'}</div>
        <div class="ph-garage-list">${partsHtml}</div>
        <div class="ph-k" style="margin-top:4px">FREE TUNE SLIDERS (-2 .. +2)</div>
        <div class="ph-garage-list">${tuneHtml}</div>
        <div class="ph-row" style="margin-top:4px">
          <button type="button" class="btn-primary ph-sm" id="phBoardSki">Race #40</button>
          ${hull < 100 ? `<button type="button" class="btn-accent ph-sm" id="phWrenchHull">Wrench 100%</button>` : ''}
          <button type="button" class="btn-ghost ph-sm" id="phResetStory">Restart Day 1</button>
        </div>
      `;
      skiCard.querySelector('#phBoardSki')?.addEventListener('click', () => {
        this.closePhone();
        this.cb.onOpenQuickRace();
      });
      skiCard.querySelector('#phWrenchHull')?.addEventListener('click', () => {
        const res = this.cb.onWrenchHull();
        this.popDelta(res.ok ? 'Hull 100% · Rory +5' : 'Wait', res.ok ? 'pos' : 'warn');
        this.cb.onChime?.(res.ok ? 'cash' : 'warn');
        this.showToast(res.msg, 3800);
        this.renderPhone();
      });
      skiCard.querySelectorAll('button[data-buypart]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number((btn as HTMLButtonElement).dataset.buypart);
          const prevCash = this.bridge.state.cash;
          const res = this.cb.onBuyPart(idx);
          const spent = prevCash - this.bridge.state.cash;
          if (res.ok && spent > 0) {
            this.popDelta(`-$${spent.toLocaleString()} · +120 Clout`, 'pos');
          }
          this.cb.onChime?.(res.ok ? 'cash' : 'warn');
          this.showToast(res.msg, 3600);
          this.renderPhone();
        });
      });
      skiCard.querySelectorAll('button[data-tidx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const el = btn as HTMLButtonElement;
          const idx = Number(el.dataset.tidx) as 0 | 1 | 2;
          const val = Number(el.dataset.tval);
          this.cb.onSetTune(idx, val);
          this.renderPhone();
        });
      });
      const resetBtn = skiCard.querySelector('#phResetStory') as HTMLButtonElement | null;
      resetBtn?.addEventListener('click', () => {
        const now = Date.now();
        if (now > this.resetArmedUntil) {
          this.resetArmedUntil = now + 4000;
          resetBtn.textContent = 'Tap again to Confirm';
          this.showToast('Tap Restart one more time to confirm Day 1 reset.', 3800);
          return;
        }
        this.resetArmedUntil = 0;
        this.bridge.resetStory();
        this.cb.onSlotChanged(this.bridge.state.slot);
        this.cb.onSelectHeroOutfit(this.bridge.state.heroOutfit);
        this.cb.onStoryReset?.();
        this.cb.onChime?.('click');
        this.closePhone();
        this.showToast('Season reset to Day 1 Dawn.', 3400);
      });
      this.elPhoneBody.appendChild(sec);
      this.elPhoneBody.appendChild(skiCard);
      return;
    }

    if (this.activeTab === 'race') {
      const sec = document.createElement('div');
      sec.className = 'ph-sec';
      sec.innerHTML = `<div class="ph-k">FREE-PLAY QUICK LAUNCHER (NEVER ADVANCES STORY CLOCK)</div>`;
      for (const s of SITES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ph-dest';
        b.innerHTML = `
          <div class="pd-main">
            <b>${esc(s.name)}</b>
            <span>${s.laps} laps · ${esc(s.sub)}</span>
          </div>
          <span class="pd-go">RACE</span>
        `;
        b.addEventListener('click', () => {
          this.closePhone();
          this.cb.onOpenQuickRace(s.id);
        });
        sec.appendChild(b);
      }
      this.elPhoneBody.appendChild(sec);
    }
    } finally {
      this.renderingPhone = false;
    }
  }
}
