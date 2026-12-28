// The wall of the shed at night, with one lamp on it: an outline is painted for every part, and what he owns hangs in it. A tap puts a part on; what costs money is asked for once more.
// The wood is painted once into a small canvas; the outlines and the parts are drawn by wall/parts.ts.
import './wall.css';
import { make } from './make.ts';
import { wood, shape } from './wall/parts.ts';
import { type Open, type Peg, type Wall } from '../game/bay.ts';

const GROUPS: [key: string, name: string][] = [
  ['wheel', 'Impeller'],
  ['ring', ''],
  ['plate', 'Ride plate'],
  ['spon', 'Sponsons'],
];
const groupOf = (key: string) => GROUPS.find(g => key.startsWith(g[0]))?.[0] ?? '';
interface Hook {
  peg: Peg;
  el: HTMLButtonElement;
  name: HTMLElement;
  about: HTMLElement;
  tag: HTMLElement;
}
type Handle = { answer: string | null };

export class WallPanel {
  readonly el = make('div', { id: 'wall', className: 'off', role: 'dialog', 'aria-label': 'Your parts' });
  /** The wall itself is on the screen, not only the sign that opens it. */
  on = false;
  private now: Handle | null = null;
  private hooks: Hook[] = [];
  private asked: Hook | null = null; // what was tapped once and has a price
  private boards = make('canvas', { 'aria-hidden': 'true' });
  private painted = false;
  private money = make('p', { className: 'money' });
  private rows = make('div', { className: 'rows' });
  private sign = make(
    'button',
    {
      className: 'sign',
      on: {
        click: () => {
          if (this.now && this.waiting) this.lay(this.waiting);
        },
      },
    },
    'Your parts',
  );
  private waiting: Wall | null = null;
  private room: HTMLElement;

  constructor() {
    this.room = make(
      'div',
      { className: 'room' },
      this.boards,
      make('i', { className: 'lamp' }),
      this.money,
      this.rows,
      make('button', { className: 'done', on: { click: () => this.say('') } }, 'Done'),
    );
    this.room.addEventListener('click', e => {
      if (!(e.target as HTMLElement).closest('.peg')) this.ask(null);
    });
    this.el.append(this.room, this.sign);
  }
  open(w: Wall): Open {
    const me: Handle = (this.now = { answer: null });
    if (w.shut) {
      this.on = false;
      this.waiting = w;
      this.el.className = 'shut';
    } else this.lay(w);
    // Whoever had it open before has nothing to say about it any more.
    return {
      get answer() {
        return me.answer;
      },
      shut: () => {
        if (this.now === me) this.shut();
      },
    };
  }
  shut() {
    this.on = false;
    this.now = this.waiting = null;
    this.ask(null);
    this.el.className = 'off';
  }

  private say(answer: string) {
    if (this.now && this.on) this.now.answer = answer;
  }
  private lay(w: Wall) {
    if (!this.painted) {
      this.painted = true;
      wood(this.boards);
    }
    this.on = true;
    this.waiting = null;
    this.el.className = w.pegs.length < 4 ? 'few' : '';
    this.money.replaceChildren(make('b', {}, w.line), ' at home');
    if (this.hooks.length !== w.pegs.length || this.hooks.some((h, i) => h.peg.key !== w.pegs[i].key)) this.hang(w.pegs);
    this.ask(null);
    w.pegs.forEach((p, i) => this.show(this.hooks[i], p));
  }
  /** Lays out the outlines, one row for each kind of part. */
  private hang(pegs: Peg[]) {
    this.hooks = pegs.map(peg => {
      const name = make('b'),
        about = make('small'),
        tag = make('em'),
        h = { peg, name, about, tag } as Hook;
      h.el = make('button', { className: 'peg', on: { click: () => this.tap(h) } });
      h.el.append(shape(peg.key), tag, make('span', {}, name, about));
      return h;
    });
    this.rows.replaceChildren(
      ...GROUPS.filter(([g]) => pegs.some(p => groupOf(p.key) === g)).map(([g, title]) =>
        make('section', { className: g }, ...(title ? [make('h2', {}, title)] : []), make('div', {}, ...this.hooks.filter(h => groupOf(h.peg.key) === g).map(h => h.el))),
      ),
    );
  }
  private show(h: Hook, p: Peg) {
    h.peg = p;
    h.el.className = `peg ${p.is}`;
    h.el.disabled = p.is === 'on' || p.is === 'dear';
    h.name.textContent = p.name + (p.mark ? ` ${p.mark}` : '');
    h.about.textContent = p.about;
    h.tag.textContent = p.is === 'on' ? 'On the ski' : p.costs ? `$${p.costs}` : '';
  }
  private tap(h: Hook) {
    if (!this.on || h.peg.is === 'on' || h.peg.is === 'dear') return;
    if (h.peg.is === 'buy' && this.asked !== h) {
      this.ask(h);
      return;
    }
    // It is seen going on at once. What the wall really looks like after that comes from the shop.
    const g = groupOf(h.peg.key);
    for (const q of this.hooks) if (q !== h && groupOf(q.peg.key) === g && q.peg.is === 'on') this.show(q, { ...q.peg, is: 'has' });
    this.asked = null;
    this.show(h, { ...h.peg, is: 'on', costs: undefined });
    this.say(h.peg.key);
  }
  private ask(h: Hook | null) {
    const was = this.asked;
    this.asked = h;
    if (was && was !== h) {
      was.el.classList.remove('ask');
      if (was.peg.costs) was.tag.textContent = `$${was.peg.costs}`;
    }
    if (h) {
      h.el.classList.add('ask');
      h.tag.textContent = `Buy $${h.peg.costs}`;
    }
  }
}
