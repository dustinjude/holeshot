// The wall of the shed: an outline for every part, what he owns hanging in it, and a tap to put it on.
import './wall.css';
import { make } from './make.ts';
import { type Open, type Wall } from '../game/bay.ts';

export class WallPanel {
  readonly el = make('div', { id: 'wall', className: 'off', role: 'dialog', 'aria-label': 'Your shed' });
  /** The wall itself is on the screen, not only the sign that opens it. */
  on = false;
  private now: { answer: string | null } | null = null;
  open(w: Wall): Open {
    const me: { answer: string | null } = this.now = { answer: null };
    if (w.shut) {
      this.on = false; this.el.className = 'shut';
      this.el.replaceChildren(make('button', { className: 'sign', on: { click: () => { this.lay(w, me); } } }, 'The wall'));
    } else this.lay(w, me);
    return { get answer() { return me.answer; }, shut: () => { if (this.now === me) this.shut(); } };
  }
  private lay(w: Wall, me: { answer: string | null }) {
    this.on = true; this.el.className = '';
    this.el.replaceChildren(make('p', {}, `${w.line} at home`), ...w.pegs.map(p => make('button', { disabled: p.is === 'dear' || p.is === 'on', on: { click: () => { me.answer = p.key; } } },
      `${p.name}${p.mark ? ` ${p.mark}` : ''}${p.costs ? ` $${p.costs}` : ''} ${p.is === 'on' ? '(on)' : ''} ${p.about}`)), make('button', { on: { click: () => { me.answer = ''; } } }, 'Done'));
  }
  shut() { this.on = false; this.now = null; this.el.className = 'off'; }
}
