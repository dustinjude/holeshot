// The picture goes dark for a moment while something behind it changes: the light, the day.
import './veil.css';
import { make } from './make.ts';

export class Veil {
  readonly el = make('div', { id: 'veil', className: 'off', 'aria-hidden': 'true' });
  private word = make('p');
  private t = 0; private act: (() => void) | null = null; private hold = 0;
  constructor() { this.el.append(this.word); }
  /** Goes dark, does `act`, waits until `ready` (at least `hold` seconds) and clears again. */
  over(act: () => void, words = '') {
    this.act?.();                                 // the one before had not happened yet
    this.act = act; this.t = 0; this.hold = words ? 2.1 : .35;
    this.word.textContent = words; this.el.classList.remove('off');
  }
  get on() { return !!this.act || this.hold > 0; }
  /** Once a frame. */
  tick(dt: number, ready: boolean) {
    if (!this.on) return;
    this.t += dt;
    if (this.t < .5) return;
    if (this.act) { const f = this.act; this.act = null; this.t = .5; f(); return; }
    if (this.t - .5 > this.hold && (ready || this.t > 8)) { this.hold = 0; this.el.classList.add('off'); }
  }
}
