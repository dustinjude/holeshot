// The wall of the shed: an outline for every part, what he owns hanging in it, and a tap to put it on.
import './wall.css';
import { make } from './make.ts';
import { type Open, type Wall } from '../game/bay.ts';

export class WallPanel {
  readonly el = make('div', { id: 'wall', className: 'off', role: 'dialog', 'aria-label': 'Your shed' });
  on = false;
  open(w: Wall): Open {
    let answer: string | null = null;
    this.on = true; this.el.classList.remove('off');
    this.el.replaceChildren(make('p', {}, w.line), ...w.pegs.map(p => make('button', { disabled: p.is === 'dear', on: { click: () => { answer = p.key; } } }, `${p.name}${p.costs ? ` $${p.costs}` : ''}`)),
      make('button', { on: { click: () => { answer = ''; } } }, 'Done'));
    return { get answer() { return answer; }, shut: () => this.shut() };
  }
  shut() { this.on = false; this.el.classList.add('off'); }
}
