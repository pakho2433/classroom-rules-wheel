// Durations are in milliseconds. The UI and microphone use the same clock.
(function (root) {
  'use strict';
  const MINUTE = 60000;
  const REARM = 2000;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  function loudness(samples) {
    // Convert the signal's RMS into a relative meter. No SPL calibration is implied.
    let sum = 0, square = 0;
    for (const x of samples) {
      sum += x;
      square += x * x;
    }
    const rms = Math.sqrt(Math.max(0, square / samples.length - (sum / samples.length) ** 2));
    return clamp((20 * Math.log10(Math.max(rms, 1e-5)) + 80) / 0.8, 0, 100);
  }

  class QuietClock {
    constructor() { this.reset(); }
    reset() {
      this.count = 3;
      this.quiet = 0;
      this.locked = false;
      this.suspend();
    }
    suspend() {
      this.above = 0;
      this.below = 0;
    }
    step(ms, loud, grace = 3000) {
      if (!Number.isFinite(ms) || ms <= 0) return;
      if (loud) {
        this.below = 0;
        this.above += ms;
        if (this.above >= grace) {
          this.quiet = 0;
          if (!this.locked) {
            this.locked = true;
            if (this.count > 0) {
              this.count--;
              return 'leave';
            }
          }
        }
        return;
      }
      // A short, isolated bump freezes progress. One sustained noise event
      // costs at most one friend, until the room has settled for 2 seconds.
      this.above = 0;
      this.below += ms;
      if (this.below >= REARM) this.locked = false;
      this.quiet += ms;
      if (this.quiet >= MINUTE) {
        this.quiet -= MINUTE;
        this.count++;
        return 'join';
      }
    }
    get seconds() { return Math.ceil((MINUTE - this.quiet) / 1000); }
  }
  const api = { QuietClock, loudness, MINUTE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.QuietMonitor = api;
})(globalThis);
