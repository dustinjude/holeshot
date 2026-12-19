import { shots, type Shot, type SprintFilm } from '../race/film.ts';

export class FilmControls {
  private panel = document.getElementById('film')!;
  private seek = document.getElementById('filmSeek') as HTMLInputElement;
  private toggle = document.getElementById('filmPlay')!;
  private angle = document.getElementById('filmCamera')!;
  private rate = document.getElementById('filmSpeed')!;
  private time = document.getElementById('filmTime')!;
  private orbit: {yaw:number, pitch:number} | null = null;
  private drag: {id:number, x:number, y:number, yaw:number, pitch:number} | null = null;
  private playing = false;
  captureNext = false;
  private speed = 1;
  private index = 0;
  active: SprintFilm | null = null;
  get mode(): Shot { return shots[this.index]; }

  constructor() {
    const view = document.getElementById('gl')!;
    view.addEventListener('pointerdown', e => {
      if (!this.active || !e.isPrimary) return;
      const p = this.active.world.pl;
      const camera = this.active.camera(this.mode, view.clientWidth < view.clientHeight);
      const yaw = this.orbit?.yaw ?? Math.atan2(camera.z - p.y, camera.x - p.x) - p.h;
      const pitch = this.orbit?.pitch ?? (camera.shot === 'Heli' ? .91 : .12);
      this.drag = {id:e.pointerId, x:e.clientX, y:e.clientY, yaw, pitch};
      view.setPointerCapture(e.pointerId);
    });
    view.addEventListener('pointermove', e => {
      const drag = this.drag;
      if (!drag || drag.id !== e.pointerId || !this.active) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (dx*dx + dy*dy < 9 && !this.orbit) return;
      this.playing = false;
      const span = Math.min(view.clientWidth, view.clientHeight);
      this.orbit = {
        yaw: drag.yaw + dx * Math.PI * 2 / span,
        pitch: Math.max(-.04, Math.min(1.30, drag.pitch + dy * 1.8 / span)),
      };
    });
    view.addEventListener('lostpointercapture', () => { this.drag = null; });
    document.getElementById('filmPhoto')!.onclick = () => {
      this.playing = false;
      this.captureNext = true;
    };
    this.toggle.onclick = () => {
      const f = this.active;
      if (!f) return;
      if (f.at >= f.end) f.seek(f.begin);
      this.playing = !this.playing;
    };
    this.angle.onclick = () => {
      if (this.orbit) this.orbit = null;
      else this.index = (this.index + 1) % shots.length;
    };
    this.rate.onclick = () => {
      this.speed = this.speed === 1 ? .5 : this.speed === .5 ? .25 : 1;
      this.rate.textContent = this.speed + '×';
    };
    this.seek.oninput = () => {
      this.playing = false;
      const f = this.active;
      if (!f) return;
      // A 120 Hz finish can fall between the slider’s millisecond marks.
      const time = this.seek.valueAsNumber;
      f.seek(time >= f.end - .001 ? f.end : time);
    };
    document.getElementById('filmExit')!.onclick = () => this.close();
  }

  open(f: SprintFilm, calm: boolean) {
    this.active = f;
    f.seek(f.begin);
    this.index = calm ? shots.indexOf('Chase') : 0;
    this.speed = 1;
    this.rate.textContent = '1×';
    this.seek.min = String(f.begin);
    this.seek.max = String(f.end);
    this.playing = true;
    this.panel.hidden = false;
    for (const id of ['result','hud','ov']) document.getElementById(id)!.hidden = true;
    this.toggle.focus({preventScroll:true});
  }

  close() {
    if (!this.active) return;
    this.active = null;
    this.drag = this.orbit = null;
    this.captureNext = false;
    this.panel.hidden = true;
    for (const id of ['result','hud','ov']) document.getElementById(id)!.hidden = false;
    document.getElementById('watchSprint')!.focus({preventScroll:true});
  }

  advance(dt: number, aspect: number) {
    const tall = aspect < 1;
    const f = this.active!;
    if (this.playing) f.seek(f.at + dt*this.speed);
    if (f.at >= f.end) this.playing = false;
    const camera = f.camera(this.mode,tall);
    this.toggle.textContent = this.playing ? 'Pause' : f.at >= f.end ? 'Restart' : 'Play';
    this.angle.textContent = this.orbit ? 'Orbit ↺' : this.mode === 'Auto' ? 'Auto · '+camera.shot : camera.shot;
    this.seek.value = String(f.at);
    this.time.textContent = f.at.toFixed(2)+' / '+f.end.toFixed(2)+' s';
    if (this.orbit) {
      // Stay attached to the rider when the user scrubs or resumes playback.
      const p = f.world.pl;
      const yaw = p.h + this.orbit.yaw;
      const radius = 79 * Math.cos(this.orbit.pitch);
      const lift = p.air > 0 ? Math.max(0,p.z-p.hw) : 0;
      const target = 8 + 2.2 * lift / (1 + lift/30);
      return {
        // Fit at least 49 course units horizontally for a broadside hull.
        shot:'Orbit', lens:Math.max(30, Math.atan(49 / (158 * aspect)) * 360 / Math.PI),
        x:p.x+Math.cos(yaw)*radius, z:p.y+Math.sin(yaw)*radius, y:target+79*Math.sin(this.orbit.pitch),
        tx:p.x, ty:target, tz:p.y,
      };
    }
    return camera;
  }
}
