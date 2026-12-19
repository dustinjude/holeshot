import { shots, type Shot, type SprintFilm } from '../race/film.ts';

export class FilmControls {
  private panel = document.getElementById('film')!;
  private seek = document.getElementById('filmSeek') as HTMLInputElement;
  private toggle = document.getElementById('filmPlay')!;
  private angle = document.getElementById('filmCamera')!;
  private rate = document.getElementById('filmSpeed')!;
  private time = document.getElementById('filmTime')!;
  private playing = false;
  private speed = 1;
  private index = 0;
  active: SprintFilm | null = null;
  get mode(): Shot { return shots[this.index]; }

  constructor() {
    this.toggle.onclick = () => {
      const f = this.active;
      if (!f) return;
      if (f.at >= f.end) f.seek(f.begin);
      this.playing = !this.playing;
    };
    this.angle.onclick = () => { this.index = (this.index + 1) % shots.length; };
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
    this.panel.hidden = true;
    for (const id of ['result','hud','ov']) document.getElementById(id)!.hidden = false;
    document.getElementById('watchSprint')!.focus({preventScroll:true});
  }

  advance(dt: number, tall: boolean) {
    const f = this.active!;
    if (this.playing) f.seek(f.at + dt*this.speed);
    if (f.at >= f.end) this.playing = false;
    const camera = f.camera(this.mode,tall);
    this.toggle.textContent = this.playing ? 'Pause' : f.at >= f.end ? 'Restart' : 'Play';
    this.angle.textContent = this.mode === 'Auto' ? 'Auto · '+camera.shot : camera.shot;
    this.seek.value = String(f.at);
    this.time.textContent = f.at.toFixed(2)+' / '+f.end.toFixed(2)+' s';
    return camera;
  }
}
