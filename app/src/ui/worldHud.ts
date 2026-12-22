// The 3D city's own controls: where you are, what the big button does, the thumb stick, a line now and then, and one
// sheet from the bottom for a short list (your ski) or the mirror. The clock, the money, the phone, the talk and every
// scene are the story's, drawn over this by src/tour/.

import type { NearbyContext } from '../world/waterfront.ts';
import type { HeroOutfitId, StoryBridge } from '../story/bridge.ts';

export type StylePose = 'stand' | 'strut' | 'dance';

export interface WorldHudCallbacks {
  onTriggerContext: (ctx: NearbyContext) => void;
  onFollow: (id: string | null) => void;
  onOutfit: (id: HeroOutfitId) => void;
  onMirror: (open: boolean, pose: StylePose) => void;
}

export interface SheetRow {
  label: string;
  sub?: string;
  run: () => void;
}

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export class WorldHud {
  private root = el('worldHud');
  private zone = el('wZone');
  private toast = el('wToast');
  private ctxWrap = el('wCtxWrap');
  private ctxBtn = el<HTMLButtonElement>('wCtxBtn');
  private ctxTitle = el('wCtxTitle');
  private ctxSub = el('wCtxSub');
  private walkBtn = el<HTMLButtonElement>('wWalkBtn');
  private joy = el('wJoy');
  private knob = el('wJoyKnob');
  private sheet = el('wSheet');
  private ctx: NearbyContext | null = null;
  private key = '';
  private pose: StylePose = 'stand';
  private mirror = false;
  private timer = 0;

  constructor(private bridge: StoryBridge, private cb: WorldHudCallbacks) {
    this.ctxBtn.addEventListener('click', () => this.ctx && this.cb.onTriggerContext(this.ctx));
    this.walkBtn.addEventListener('click', () => {
      if (this.ctx?.kind === 'npc') this.cb.onFollow(this.bridge.scene.comp === this.ctx.id ? null : this.ctx.id);
      this.key = '';
    });
  }

  public setVisible(on: boolean): void {
    this.root.hidden = !on;
    if (!on) this.closeSheet();
  }

  public isOverlayOpen(): boolean {
    return !this.sheet.hidden || this.bridge.scene.busy;
  }

  public isMirrorOpen(): boolean {
    return this.mirror;
  }

  public updateFrame(zone: string, ctx: NearbyContext | null): void {
    if (this.zone.textContent !== zone) this.zone.textContent = zone;
    this.root.classList.toggle('is-busy', this.bridge.scene.busy);
    this.ctx = this.isOverlayOpen() ? null : ctx;
    const c = this.ctx;
    const key = c ? `${c.kind}:${c.id}:${c.label}:${c.sub}:${this.bridge.scene.comp}` : '';
    if (key === this.key) return;
    this.key = key;
    this.ctxWrap.hidden = !c;
    if (!c) return;
    this.ctxTitle.textContent = c.label;
    this.ctxSub.textContent = c.sub;
    this.ctxBtn.classList.toggle('is-obj', !!c.isObjective);
    const p = c.kind === 'npc' ? this.bridge.person(c.id) : null;
    this.walkBtn.hidden = !p || p.cold || !p.met;
    this.walkBtn.textContent = p && this.bridge.scene.comp === p.id ? 'Part ways' : 'Walk together';
  }

  public setJoystick(active: boolean, baseX = 0, baseY = 0, dx = 0, dy = 0): void {
    this.joy.hidden = !active;
    if (!active) return;
    this.joy.style.left = `${baseX}px`;
    this.joy.style.top = `${baseY}px`;
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  public showToast(msg: string, ms = 2600): void {
    this.toast.textContent = msg;
    this.toast.hidden = false;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => (this.toast.hidden = true), ms);
  }

  private button(label: string, sub: string, run: () => void, cls = 'w-row'): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    const t = document.createElement('b');
    t.textContent = label;
    b.appendChild(t);
    if (sub) {
      const s = document.createElement('span');
      s.textContent = sub;
      b.appendChild(s);
    }
    b.addEventListener('click', run);
    return b;
  }

  public closeSheet(): void {
    this.sheet.hidden = true;
    if (this.mirror) {
      this.mirror = false;
      this.cb.onMirror(false, this.pose);
    }
    this.key = '';
  }

  public choose(title: string, rows: SheetRow[]): void {
    this.closeSheet();
    const h = document.createElement('h2');
    h.textContent = title;
    this.sheet.replaceChildren(
      h,
      ...rows.map(r =>
        this.button(r.label, r.sub || '', () => {
          this.closeSheet();
          r.run();
        })
      ),
      this.button('Close', '', () => this.closeSheet(), 'w-row is-close')
    );
    this.sheet.hidden = false;
  }

  /** The mirror: your looks, with you turning in front of it. Drag to turn yourself. */
  public openMirror(): void {
    this.mirror = true;
    this.cb.onMirror(true, this.pose);
    const h = document.createElement('h2');
    h.textContent = 'Your look';
    const poses = document.createElement('div');
    poses.className = 'w-poses';
    for (const p of ['stand', 'strut', 'dance'] as const) {
      const b = this.button(p[0].toUpperCase() + p.slice(1), '', () => {
        this.pose = p;
        this.openMirror();
      }, 'w-pose');
      b.classList.toggle('on', p === this.pose);
      poses.appendChild(b);
    }
    const grid = document.createElement('div');
    grid.className = 'w-looks';
    for (const o of this.bridge.outfits()) {
      const b = this.button(o.label, o.vibe, () => {
        this.bridge.setHeroOutfit(o.id);
        this.cb.onOutfit(o.id);
        this.openMirror();
      });
      b.classList.toggle('on', o.id === this.bridge.heroOutfit);
      grid.appendChild(b);
    }
    this.sheet.replaceChildren(h, poses, grid, this.button('Done', '', () => this.closeSheet(), 'w-row is-close'));
    this.sheet.hidden = false;
  }
}
