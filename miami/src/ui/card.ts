// The card after a run down the strip: one number, and two lines that show where it came from. It lies over the ride and goes by itself.
import './card.css';
import { make } from './make.ts';
import { type Card } from '../game/bay.ts';

export class CardPanel {
  readonly el = make('div', { id: 'card', className: 'off' });
  show(c: Card | null) { this.el.classList.toggle('off', !c); this.el.textContent = c ? `${c.big} ${c.small}` : ''; }
}
