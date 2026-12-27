// How smoothly the phone is really drawing, measured from the gaps between pictures.
export class Meter {
  private gaps = new Float32Array(900);      // the last fifteen seconds or so
  private i = 0;
  private n = 0;
  worst = 0;                                 // the longest gap since the last look, milliseconds

  add(ms: number) {
    if (ms > 400) return;                    // the page was in the background
    this.gaps[this.i] = ms;
    this.i = (this.i + 1) % this.gaps.length;
    this.n = Math.min(this.n + 1, this.gaps.length);
    this.worst = Math.max(this.worst, ms);
  }
  /** Pictures a second, and the gap that only one in twenty is longer than. */
  read() {
    const s = this.gaps.slice(0, this.n).sort(), at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
    const out = { rate: this.n ? 1000 / at(.5) : 0, slow: at(.95), worst: this.worst };
    this.worst = 0;
    return out;
  }
}
