import { FRONT } from '../race/core.generated.js';
import { SITES, type RaceSession } from '../race/session.ts';
import type { HudCallbacks } from './hud.ts';

const el = (id: string) => document.getElementById(id)!;
const pad = (n: number) => String(n).padStart(2, '0');

export class StartingDock {
  private menu = el('setupMenu') as HTMLDialogElement;
  private track = 0;
  constructor(cb: HudCallbacks) {
    const open = (courses: boolean) => {
      el('menuTitle').textContent = courses ? 'Choose a course' : 'Race settings';
      el('rideSettings').hidden = courses;
      el('circuitPicker').hidden = !courses;
      this.menu.showModal();
      this.menu.scrollTop = 0;
    };
    el('raceSound').onclick = cb.onToggleSound;
    el('pickTrack').onclick = el('tracksBtn').onclick = () => open(true);
    el('tuneBtn').onclick = () => open(false);
    el('closeMenu').onclick = () => this.menu.close();
    el('courseStrip').addEventListener('click', () => this.menu.close());
    const move = (offset: number) => cb.onSelectSite(SITES[(this.track + offset + SITES.length) % SITES.length].id);
    el('prevTrack').onclick = () => move(-1);
    el('nextTrack').onclick = () => move(1);
  }

  sync({ cfg, site, wd, pl }: RaceSession) {
    this.track = SITES.indexOf(site);
    el('raceSound').setAttribute('aria-pressed', String(cfg.sound));
    el('trackIndex').textContent = 'Course  ' + pad(this.track + 1) + ' / ' + pad(SITES.length);
    el('trackName').textContent = site.name;
    el('trackName').classList.toggle('long-name', site.name.length > 13);
    el('trackDetail').textContent = wd.turns.length + ' turns   /   ' + wd.skis.length + ' riders';
    el('driverNum').textContent = '#' + pl.num;
    const parts = pl.full?.trim().split(/\s+/);
    el('driverName').textContent = parts && parts.length > 1 ? parts[0][0] + '. ' + parts.at(-1) : pl.name;
    el('goBtn').textContent = 'Full race   /   ' + wd.laps + (wd.laps === 1 ? ' lap' : ' laps');
    el('steeringHelp').textContent = cfg.ctrl === 'hold'
      ? 'Hold left or right to steer. Hold both sides to brake.'
      : 'Slide to steer. Touch with a second finger to brake.';
    let best = 0;
    try { best = Number(localStorage.getItem(`holeshot.sprint.${cfg.siteId}.${cfg.rev}.${cfg.craftIdx}`)); } catch {}
    el('sprintBest').textContent = best > 0 && Number.isFinite(best) ? 'Best ' + best.toFixed(3) + 's' : 'Turn 1';
    // The inset follows the actual centerline, including reverse layouts.
    const map = el('trackMap') as HTMLCanvasElement;
    const c = map.getContext('2d')!;
    const path = wd.path;
    const xs = path.map(p=>p.x), ys = path.map(p=>p.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const k = Math.min((map.width-28)/w, (map.height-28)/h);
    c.clearRect(0,0,map.width,map.height);
    c.save();
    c.translate(map.width/2,map.height/2);
    c.scale(k,k);
    c.translate(-x-w/2,-y-h/2);
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    for (const p of path) c.lineTo(p.x,p.y);
    c.closePath();
    c.lineWidth = 5/k;
    c.strokeStyle = '#fff9e9';
    c.stroke();
    const start = path[FRONT];
    c.beginPath();
    c.arc(start.x,start.y,10/k,0,Math.PI*2);
    c.fillStyle = '#ff5226';
    c.fill();
    c.lineWidth = 3/k;
    c.stroke();
    c.restore();
  }
}
