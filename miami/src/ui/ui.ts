// Everything on the page that is not the picture: the start, what is shown while riding, and the menu. It asks for things through `Wants` and knows nothing about the game itself.
import './style.css';
import * as THREE from 'three';
import { type Input } from '../game/input.ts';
import { type World } from '../core/world.ts';
import { make } from './make.ts';
import { MiniMap } from './map.ts';

export interface Dial { key: string; name: string; about: string; min: number; max: number; step: number; value: number; plain: number }
export interface Wants {
  ride(): void; pause(on: boolean): void; feel(k: string): void; hour(k: string): void; scheme(k: string): void; place(k: string): void;
  sound(on: boolean): void; dial(k: string, v: number): void; plain(): void; again(): void; race(k?: string): void; chase(): void; report(): string;
  /** The week's story: from the start again, or on to its next part. */
  week(what: 'again' | 'skip'): void; radio(on: boolean): void;
  /** Where the story has got to, for the menu. */
  story(): string;
}
export interface Pick { key: string; name: string; about?: string }
/** A line of the table after a race, ready to print. */
export interface Line { place: string; name: string; time: string; me: boolean }
/** A name over somebody's head. */
export interface Tag { name: string; x: number; y: number; z: number; far: number }
export interface Choices { feels: Pick[]; hours: Pick[]; schemes: Pick[]; places: Pick[]; races: Pick[] }

export const CREDIT = '© OpenStreetMap contributors, Overture Maps Foundation. Available under the Open Database License. Data from TomTom. Water depth: NOAA. Tower heights: USGS.';

export class UI {
  readonly canvas = make('canvas', { id: 'view' });
  readonly pad = make('div', { id: 'pad' });
  private wants: Wants;
  private map: MiniMap | null = null;
  // start
  private bar = make('i');
  private word = make('p', {}, 'Getting the water ready.');
  private foot = make('div', { className: 'foot' });
  private start = make('div', { id: 'start', className: 'loading' });
  // riding
  private mph = make('b', {}, '0');
  private sayP = make('p');
  private clockE = make('div', { id: 'clock' });
  private mapE = make('div', { id: 'map' });
  private menu = make('button', { id: 'menu', 'aria-label': 'Menu' }, make('i'), make('i'), make('i'));
  private stick = make('div', { id: 'stick', className: 'thumb' }, make('b'), make('i'));
  private grip = make('div', { id: 'grip', className: 'thumb' }, make('b'), make('i'));
  private aim = make('div', { id: 'aim' }, make('i'), make('span'));
  private hintL = make('div', { className: 'hint l' });
  private hintR = make('div', { className: 'hint r' });
  private ride = make('div', { id: 'ride', className: 'off' });
  private tags = make('div', { id: 'tags' });
  private lawE = make('div', { id: 'law' }, make('i'), make('i'), make('b'));
  private radioE = make('p', { id: 'radio', role: 'status' });
  private purse = make('div', { id: 'purse' });
  private card = make('div', { id: 'card', className: 'off', role: 'dialog', 'aria-label': 'Race results' });
  // menu
  private sheet = make('div', { id: 'sheet', className: 'off', role: 'dialog', 'aria-label': 'Menu' });
  private dials = make('div', { id: 'dials', hidden: true });
  private state = make('p', { id: 'state' });
  private where = make('p');
  private sayT = 0;
  private shown = '';
  private at = new THREE.Vector3();

  constructor(root: HTMLElement, wants: Wants) {
    this.wants = wants;
    this.foot.append(this.word, make('div', { id: 'bar' }, this.bar), make('p', { className: 'credit' }, CREDIT));
    this.start.append(make('h1', {}, 'Holeshot', make('span', {}, 'Miami')), this.foot);
    this.menu.addEventListener('click', () => this.open(true));
    // With another finger still on the glass an iPhone makes no click out of a tap, so one is made here.
    let x0 = 0, y0 = 0;
    document.addEventListener('touchstart', e => { x0 = e.changedTouches[0].clientX; y0 = e.changedTouches[0].clientY; }, { passive: true });
    document.addEventListener('touchend', e => {
      const t = e.changedTouches[0], b = e.touches.length && e.cancelable && Math.hypot(t.clientX - x0, t.clientY - y0) < 16 ? (e.target as HTMLElement).closest?.('button') : null;
      if (b) { e.preventDefault(); b.click(); }
    }, { passive: false });
    this.ride.append(this.lawE, this.tags, this.aim, this.stick, this.grip, make('div', { id: 'speed' }, this.mph, make('span', {}, 'mph')), make('div', { id: 'say', role: 'status' }, this.sayP), this.clockE, this.mapE, this.hintL, this.hintR, this.radioE, this.purse, this.menu);
    root.append(this.canvas, this.pad, this.ride, this.start, make('div', { id: 'panels' }, this.card, this.sheet));
  }

  progress(k: number) { this.bar.style.transform = `scaleX(${k})`; }

  /** Loaded: the picture shows behind, and one button starts the ride. */
  ready() {
    this.start.classList.remove('loading');
    const go = make('button', { className: 'go', on: { click: () => { this.start.classList.add('off'); this.ride.classList.remove('off'); this.wants.ride(); } } }, 'Ride');
    this.word.textContent = 'Hold the phone upright or sideways. Best with the sound on.';
    this.foot.querySelector('#bar')!.replaceWith(go);
  }

  fault(e: unknown, why = 'The ride could not start') {
    const text = String((e as Error)?.stack ?? e);
    document.body.append(make('div', { id: 'fault' }, make('h1', {}, why), make('p', {}, 'If it happens twice, send a picture of this screen.'), make('button', { className: 'go', on: { click: () => location.reload() } }, 'Start again'), make('pre', {}, text.slice(0, 1500) + '\n\n' + navigator.userAgent)));
  }

  /** What went wrong has put itself right. */
  mended() { document.getElementById('fault')?.remove(); }

  /** The menu is filled once the game knows what there is to choose from. */
  fill(w: World, c: Choices, now: { feel: string; hour: string; scheme: string; sound: boolean; radio: boolean }) {
    this.map = new MiniMap(this.mapE, w);
    const W = this.wants;
    const pick = (list: Pick[], on: string, f: (k: string) => void, wrap = false) => {
      const about = make('p'), box = make('div', { className: wrap ? 'pick two' : 'pick' });
      const set = (k: string) => { for (const b of box.children) b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.k === k)); about.textContent = list.find(p => p.key === k)?.about ?? ''; about.hidden = !about.textContent; };
      for (const p of list) { const b = make('button', { on: { click: () => { set(p.key); f(p.key); } } }, p.name); b.dataset.k = p.key; box.append(b); }
      set(on);
      return [box, about];
    };
    const part = (title: string, ...inside: Node[]) => make('section', {}, make('h2', {}, title), ...inside);
    const sound = make('button', { className: 'plain', on: { click: () => { now.sound = !now.sound; sound.textContent = now.sound ? 'Sound is on' : 'Sound is off'; W.sound(now.sound); } } }, now.sound ? 'Sound is on' : 'Sound is off');
    const radio = make('button', { className: 'plain', on: { click: () => { now.radio = !now.radio; radio.textContent = now.radio ? 'Radio is on' : 'Radio is off'; W.radio(now.radio); } } }, now.radio ? 'Radio is on' : 'Radio is off');
    // Starting over takes two taps, so that nobody does it by accident.
    let sure = 0;
    const again: HTMLButtonElement = make('button', { className: 'plain', on: { click: () => {
      if (Date.now() - sure > 4000) { sure = Date.now(); again.textContent = 'Tap again to start over'; setTimeout(() => { again.textContent = 'Start the week again'; }, 4000); return; }
      sure = 0; W.week('again'); this.open(false);
    } } }, 'Start the week again');
    const copy = make('button', { className: 'plain', on: { click: () => {
      const text = W.report(), done = (ok: boolean) => { copy.textContent = ok ? 'Copied' : 'Hold the text below'; setTimeout(() => { copy.textContent = 'Copy my picks'; }, ok ? 1800 : 5000); };
      // Inside another page the new way to copy can be refused. The old one, out of a text box, still works there.
      const old = () => {
        const box = make('textarea', { value: text, readOnly: true, className: 'aside' }); let ok = false;
        document.body.append(box); box.select(); box.setSelectionRange(0, text.length);
        try { ok = document.execCommand('copy'); } catch { /* not here either */ }
        box.remove(); return ok;
      }, sent = navigator.clipboard?.writeText(text);
      if (sent) sent.then(() => done(true), () => done(old())); else done(old());
    } } }, 'Copy my picks');
    const tune = make('button', { className: 'plain', on: { click: () => { this.dials.hidden = !this.dials.hidden; tune.textContent = this.dials.hidden ? 'Fine tune' : 'Hide fine tuning'; } } }, 'Fine tune');
    this.sheet.append(
      make('button', { className: 'go', on: { click: () => this.open(false) } }, 'Back to the ride'),
      part('The week', this.where, make('div', { className: 'row' }, make('button', { className: 'plain', on: { click: () => { W.week('skip'); this.open(false); } } }, 'Skip to the next part'), again)),
      part('Race the crew', ...c.races.map(r => make('button', { className: 'go race', on: { click: () => { W.race(r.key); this.open(false); } } }, r.name, make('small', {}, r.about ?? '')))),
      part('Trouble', make('button', { className: 'go law', on: { click: () => { W.chase(); this.open(false); } } }, 'Outrun the patrol', make('small', {}, 'Or pass one of their boats too close and too fast'))),
      part('Riding', ...pick(c.feels, now.feel, k => W.feel(k))),
      part('Time of day', ...pick(c.hours, now.hour, k => W.hour(k))),
      part('Go to', ...pick(c.places, '', k => { W.place(k); this.open(false); }, true)),
      part('Controls', ...pick(c.schemes, now.scheme, k => W.scheme(k))),
      make('div', { className: 'row' }, tune, sound, radio), this.dials,
      make('div', { className: 'row' }, copy, make('button', { className: 'plain', on: { click: () => { W.again(); this.open(false); } } }, 'Restart the lap')),
      this.state, make('p', { className: 'credit' }, CREDIT));
  }

  /** The sliders for the feel that is chosen now. */
  tune(list: Dial[]) {
    this.dials.replaceChildren(...list.map(d => {
      const out = make('output'), show = (v: number) => { out.textContent = `${Math.round(v / d.plain * 100)}%`; };
      const i = make('input', { type: 'range', min: String(d.min), max: String(d.max), step: String(d.step), on: { input: () => { show(Number(i.value)); this.wants.dial(d.key, Number(i.value)); } } });
      i.value = String(d.value); show(d.value);
      return make('label', {}, d.name, out, make('small', {}, d.about), i);
    }), make('button', { className: 'plain', on: { click: () => this.wants.plain() } }, 'Put these back'));
  }

  open(on: boolean) { this.sheet.classList.toggle('off', !on); if (on) { this.sheet.scrollTop = 0; this.state.textContent = this.wants.report(); this.where.textContent = this.wants.story(); } this.wants.pause(on); }

  /** The table after a race. */
  results(title: string, small: string, rows: Line[], again = true) {
    const shut = () => this.shut();
    this.card.replaceChildren(make('h2', {}, title), make('p', {}, small), make('table', {}, make('tbody', {}, ...rows.map(r => make('tr', { className: r.me ? 'me' : '' }, make('td', {}, r.place), make('th', { scope: 'row' }, r.name), make('td', {}, r.time))))),
      make('div', { className: 'row' }, ...(again ? [make('button', { className: 'go', on: { click: () => { shut(); this.wants.race(); } } }, 'Race again')] : []), make('button', { className: again ? 'plain' : 'go', on: { click: shut } }, 'Ride on')));
    this.card.classList.remove('off');
    this.ride.classList.add('read');
  }
  /** The table goes away when the player rides somewhere else. */
  shut() { this.card.classList.add('off'); this.ride.classList.remove('read'); }
  /** While somebody is talking, nothing else is on the glass. */
  talk(on: boolean) { this.ride.classList.toggle('talk', on); }
  get reading() { return !this.card.classList.contains('off'); }
  /** The place flashes: up or down. */
  flash(up: boolean) { const c = this.clockE.classList; c.remove('up', 'down'); c.add(up ? 'up' : 'down'); setTimeout(() => c.remove('up', 'down'), 900); }

  /** Somebody is after you: `near` 0 to 1 lights the edges, `grip` 0 to 1 fills the bar. Both 0 when it is over. */
  law(near: number, grip: number) {
    const e = this.lawE, on = near > 0 || grip > 0;
    e.classList.toggle('on', on);
    if (!on) return;
    e.style.setProperty('--n', near.toFixed(2));
    (e.lastElementChild as HTMLElement).style.transform = `scaleX(${grip.toFixed(3)})`;
  }

  /** Where the arrow to the next buoy and its distance were drawn last: the middle of the two, or nothing. */
  private arrow: { x: number; y: number } | null = null;

  /** Names over the riders nearby, once a frame. Where two would lie on top of each other only the nearer rider keeps his, and none lies under the arrow. */
  names(list: Tag[], cam: THREE.PerspectiveCamera, w: number, h: number) {
    while (this.tags.children.length < list.length) this.tags.append(make('span'));
    const taken: number[] = [];
    list.map((t, i) => ({ t, i })).sort((a, b) => a.t.far - b.t.far).forEach(({ t, i }) => {
      const e = this.tags.children[i] as HTMLElement, p = this.at.set(t.x, t.y, t.z).project(cam);
      let on = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1;
      const x = (p.x * .5 + .5) * w, y = (.5 - p.y * .5) * h, k = Math.min(1, .62 + 7 / Math.max(8, t.far)), half = (t.name.length * 4.6 + 5) * k;
      if (this.arrow && Math.abs(x - this.arrow.x) < half + 26 && Math.abs(y - 10 * k - this.arrow.y) < 22 + 10 * k) on = false;
      for (let q = 0; on && q < taken.length; q += 3) if (Math.abs(x - taken[q]) < half + taken[q + 2] && Math.abs(y - taken[q + 1]) < 20 * k) on = false;
      e.classList.toggle('on', on);
      if (!on) return;
      taken.push(x, y, half);
      if (e.textContent !== t.name) e.textContent = t.name;
      e.style.opacity = String(Math.min(1, Math.max(0, (90 - t.far) / 25)));
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(2)})`;
    });
    for (let i = list.length; i < this.tags.children.length; i++) this.tags.children[i].classList.remove('on');
  }

  /** A word in the middle of the picture for a moment. */
  say(text: string, small = '', secs = 2.6) {
    this.sayP.replaceChildren(text, ...(small ? [make('small', {}, small)] : []));
    this.sayP.classList.add('on');
    this.sayT = secs;
  }

  /** What somebody is saying, in the colour of their name; nothing takes it away. */
  radio(who: string, text: string, hue = '') {
    this.radioE.classList.toggle('on', !!text);
    if (!text) return;
    const b = make('b', {}, who); b.style.color = hue;
    this.radioE.replaceChildren(b, text);
  }
  /** A panel of somebody else's: over the ride, under the menu. */
  panel(e: HTMLElement) { this.ride.after(e); }

  hints(left: string, right: string) {
    this.hintL.textContent = left || this.hintL.textContent; this.hintR.textContent = right || this.hintR.textContent;
    this.hintL.classList.toggle('on', !!left); this.hintR.classList.toggle('on', !!right);
  }

  /** Once a frame. Only touches the page where something has changed. */
  update(dt: number, o: { mph: number; x: number; z: number; yaw: number; input: Input; clock: string; under: string; law: { x: number; z: number }[]; aim: { x: number; z: number; colour: string; far: number; word?: string } | null; cam: THREE.PerspectiveCamera; w: number; h: number; carry: number; cash: number }) {
    const n = String(Math.max(0, Math.round(o.mph)));
    if (n !== this.mph.textContent) this.mph.textContent = n;
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.sayP.classList.remove('on');
    const c = o.clock + '|' + o.under;
    if (c !== this.shown) { this.shown = c; this.clockE.replaceChildren(o.clock, ...(o.under ? [make('small', {}, o.under)] : [])); }
    this.map?.update(o.x, o.z, o.yaw, o.aim, o.law);
    // What he has on him is shown as long as he has it: it can still be lost.
    const m = o.carry ? `$${o.carry}` : '';
    if (m !== this.purse.dataset.m) { this.purse.dataset.m = m; this.purse.classList.toggle('on', !!m); if (m) this.purse.replaceChildren(m, make('small', {}, 'on you')); }

    for (const [e, t, side] of [[this.stick, o.input.stick, true], [this.grip, o.input.grip, false]] as const) {
      e.classList.toggle('on', t.on);
      if (!t.on) continue;
      e.style.transform = `translate(${t.x}px,${t.y}px)`;
      (e.lastElementChild as HTMLElement).style.transform = side ? `translate(${t.dx}px,${t.dy}px)` : `translateY(${t.dy}px)`;
    }

    this.aim.classList.toggle('on', !!o.aim);
    if (!o.aim) { this.arrow = null; return; }
    // Over the buoy if it can be seen; if not, at the edge of the picture on the side it is on.
    const p = this.at.set(o.aim.x, 1.9, o.aim.z).project(o.cam), behind = p.z > 1;
    let x = (p.x * .5 + .5) * o.w, y = (.5 - p.y * .5) * o.h, edge = false;
    if (behind || x < 34 || x > o.w - 34 || y < 120 || y > o.h - 160) {
      edge = true;
      const right = behind ? p.x < 0 : p.x > 0;
      x = right ? o.w - 34 : 34; y = o.h * .46;
    }
    this.arrow = { x, y: edge ? y + 11 : y - 38 };
    this.aim.classList.toggle('edge', edge); this.aim.classList.toggle('r', edge && x > o.w / 2);
    this.aim.style.setProperty('--c', o.aim.colour);
    this.aim.style.transform = `translate(${x}px,${y}px)`;
    (this.aim.firstElementChild as HTMLElement).style.transform = edge ? `rotate(${x > o.w / 2 ? -90 : 90}deg)` : '';
    this.aim.lastElementChild!.textContent = `${o.aim.word ? o.aim.word + ' ' : ''}${Math.round(o.aim.far)} m`;
  }
}
