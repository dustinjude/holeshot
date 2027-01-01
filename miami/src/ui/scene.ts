// A film still with somebody's words under it, and what he can answer. A tap goes on to the next line; the last one waits for the answer.
import './scene.css';
import { make } from './make.ts';
import { type Scene } from '../game/bay.ts';

/** One line as it is shown: whose it is, the words, and how long it takes to say. */
export interface Said { who: string; hue: string; text: string; secs: number }

export class ScenePanel {
  readonly el = make('div', { id: 'scene', className: 'off', role: 'dialog', 'aria-label': 'Scene' });
  /** What was tapped: null as long as nothing is, or no scene is on. */
  answer: string | null = null;
  on = false;
  private img = make('img', { alt: '', draggable: false });
  private pic = '';
  private p = make('p', { role: 'status' });
  private asks = make('div', { className: 'asks off' });
  private more = make('i', { className: 'more' });
  private say: (key: string) => Said;
  private hush: () => void;
  private lines: string[] = []; private at = -1; private left = 0; private last = false; private since = 0;

  /** `say` plays a line and tells how it is to be shown; `hush` stops it. */
  constructor(say: (key: string) => Said, hush: () => void) {
    this.say = say; this.hush = hush;
    this.el.append(this.img, make('div', { className: 'words' }, this.p, this.asks, this.more));
    this.el.addEventListener('click', e => { if (!(e.target as HTMLElement).closest('button')) this.next(); });
    this.img.addEventListener('load', () => this.img.classList.add('on'));
    // No picture to be had: the bay is the picture, as where there is none.
    this.img.addEventListener('error', () => { if (this.pic) { this.pic = ''; this.el.classList.add('live'); } });
  }
  /** The still covers everything: nothing behind it needs to be drawn. */
  get covers() { return this.on && this.since > .5 && this.img.classList.contains('on'); }

  open(s: Scene, still: string) {
    this.answer = null; this.on = true; this.since = 0; this.at = -1; this.lines = s.lines;
    // The next part of the same scene keeps its picture as it is; a new one comes up out of the dark, and its drift begins afresh.
    if (still !== this.pic || !this.img.classList.contains('on')) {
      this.pic = still; this.img.classList.remove('on'); this.el.classList.toggle('live', !still);
      if (still) this.img.src = still; else this.img.removeAttribute('src');
      this.img.style.animation = 'none'; void this.img.offsetWidth; this.img.style.animation = '';
    }
    this.p.replaceChildren(); this.more.classList.remove('on');
    this.asks.classList.add('off');
    this.asks.replaceChildren(...(s.asks ?? []).map(a => make('button', { disabled: !!a.off, on: { click: () => { if (this.last && this.answer === null) { this.hush(); this.answer = a.to; } } } },
      a.say, ...(a.costs ? [make('span', {}, `$${a.costs}`)] : []))));
    this.asks.hidden = !s.asks?.length;
    this.last = !s.lines.length;
    this.el.classList.remove('off');
    if (this.last) this.asks.classList.remove('off'); else this.next();
  }
  /** The next line; after the last one the scene is over, unless there is something to answer. */
  private next() {
    if (!this.on || this.since < .35 && this.at >= 0) return;
    if (this.at + 1 >= this.lines.length) { if (this.asks.hidden && this.answer === null) { this.hush(); this.answer = ''; } return; }
    const l = this.say(this.lines[++this.at]);
    this.left = l.secs + .35; this.since = this.at ? 0 : this.since;
    const b = make('b', {}, l.who); b.style.color = l.hue;
    this.p.replaceChildren(b, l.text); this.more.classList.remove('on');
    if (this.at === this.lines.length - 1) { this.last = true; this.asks.classList.remove('off'); }
  }
  /** Once a frame. */
  tick(dt: number) {
    if (!this.on) return;
    this.since += dt;
    if (this.left > 0 && (this.left -= dt) <= 0) { if (this.at < this.lines.length - 1) this.next(); else this.more.classList.toggle('on', !!this.asks.hidden); }
  }
  shut() { if (!this.on) return; this.on = false; this.hush(); this.el.classList.add('off'); }
}
