/**
 * The slideshow clock. The countdown digits and the photo change use the same
 * number, so they always agree.
 *
 * It uses requestAnimationFrame, which stops in a hidden tab. A long pause
 * between two frames counts as one short step, so the photos do not change
 * immediately when the visitor comes back.
 */
const MAX_STEP_MS = 250;

export class SlideshowClock {
  remaining: number;
  onLap: () => void = () => {};
  private raf = 0;
  private last = 0;
  private listeners = new Set<() => void>();

  constructor(readonly interval: number) {
    this.remaining = interval;
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };

  getRemaining = () => this.remaining;

  start() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  reset() {
    this.remaining = this.interval;
    this.emit();
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    this.step(now);
  };

  /** Move the clock to `now`. */
  step(now: number) {
    this.remaining -= Math.min(MAX_STEP_MS, Math.max(0, now - this.last));
    this.last = now;
    if (this.remaining <= 0) {
      this.remaining = this.interval;
      this.onLap();
    }
    this.emit();
  }

  private emit() {
    this.listeners.forEach(fn => fn());
  }
}
