import { MPH } from '../race/core.generated.js';
import type { RaceSession } from '../race/session.ts';
import type { SprintFilm } from '../race/film.ts';

// Capture just the rendered frame. The browser can discard the WebGL buffer
// afterwards as usual. No readback, image encoding or upload during driving.
export class RacePhoto {
  private sheet = document.getElementById('photoSheet') as HTMLDialogElement;
  private image = document.getElementById('racePrint') as HTMLImageElement;
  private save = document.getElementById('savePhoto') as HTMLAnchorElement;
  private error = document.getElementById('photoError')!;
  private url = '';

  constructor() {
    document.getElementById('closePhoto')!.onclick = () => this.sheet.close();
    this.sheet.onclose = () => {
      if (this.url) URL.revokeObjectURL(this.url);
      this.image.removeAttribute('src');
      this.save.removeAttribute('href');
      this.url = '';
    };
  }

  capture(gl: HTMLCanvasElement, race: RaceSession, film: SprintFilm) {
    this.error.hidden = true;
    this.image.hidden = this.save.hidden = true;
    this.sheet.showModal();
    const fail = () => { this.error.hidden = false; };
    try {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 2400 / Math.max(gl.width,gl.height));
      canvas.width = Math.round(gl.width * scale);
      canvas.height = Math.round(gl.height * scale);
      const c = canvas.getContext('2d')!;
      c.drawImage(gl,0,0,canvas.width,canvas.height);
      // Use the player's original framing in either orientation.
      const unit = Math.min(canvas.width,canvas.height)/400;
      const w = canvas.width/unit, h = canvas.height/unit;
      c.scale(unit,unit);
      const gradient = c.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#06090cc2');
      gradient.addColorStop(.24,'#06090c00');
      gradient.addColorStop(.65,'#06090c00');
      gradient.addColorStop(1,'#06090cf5');
      c.fillStyle = gradient;
      c.fillRect(0,0,w,h);
      const mark = document.getElementById('raceMark') as HTMLImageElement;
      if (mark.naturalWidth) c.drawImage(mark,18,18,165,29);
      c.fillStyle = '#fff9e9';
      c.textAlign = 'right';
      c.font = '700 16px Pit, sans-serif';
      c.fillText('SPRINT   /   ' + film.at.toFixed(2) + ' S',w-18,38);
      c.textAlign = 'left';
      c.fillStyle = '#ff552b';
      c.fillRect(20,h-91,38,4);
      c.fillStyle = '#fff9e9';
      c.save();
      c.translate(18,h-45);
      c.transform(1,0,-.15,1,0,0);
      c.font = '700 40px Pit, sans-serif';
      c.fillText(race.site.name.toUpperCase(),0,0,w-125);
      c.restore();
      c.font = '700 15px Pit, sans-serif';
      const split = race.sprint?.rank ? race.finT.toFixed(3) + ' S' : 'NO TIME';
      c.fillText('TURN 1    /    ' + split + '     •     ' + Math.round(film.world.pl.v*MPH) + ' MPH',20,h-20);
      c.font = 'italic 700 48px Pit, sans-serif';
      c.textAlign = 'right';
      c.fillText('#' + race.pl.num,w-20,h-20,87);
      canvas.toBlob(blob=>{
        if (!this.sheet.open) return;
        if (!blob) return fail();
        this.url = URL.createObjectURL(blob);
        this.image.src = this.save.href = this.url;
        this.save.download = 'Holeshot-' + race.site.id + '-' + film.at.toFixed(2) + '.jpg';
        this.image.hidden = this.save.hidden = false;
      },'image/jpeg',.96);
    } catch { fail(); }
  }
}
