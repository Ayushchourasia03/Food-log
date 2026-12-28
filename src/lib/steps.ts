/**
 * Counts steps from the phone's motion sensor. Each step makes a short rise in the total acceleration.
 * A few steps in a steady rhythm are needed before counting starts, so one shake or bump adds nothing.
 */
const RISE = 1.1;      // m/s² above the resting level that marks a step
const FALL = 0.2;      // must drop back to here before the next one
const MIN_GAP = 300;   // ms: nobody takes more than about three steps a second
const MAX_GAP = 1500;  // ms: a longer pause ends the walk
const WARM_UP = 5;     // steps in rhythm before they count

export function createStepDetector() {
  let gravity: number | null = null;
  let smooth = 0, last = -Infinity, run = 0, ready = true;

  /** Feed one reading; returns how many new steps to add (usually 0 or 1). */
  return (x: number, y: number, z: number, at: number): number => {
    const size = Math.hypot(x, y, z);
    gravity = gravity === null ? size : gravity * 0.98 + size * 0.02;
    smooth = smooth * 0.7 + (size - gravity) * 0.3;
    if (smooth < FALL) ready = true;
    if (!ready || smooth < RISE || at - last < MIN_GAP) return 0;
    ready = false;
    run = at - last > MAX_GAP ? 1 : run + 1;
    last = at;
    return run < WARM_UP ? 0 : run === WARM_UP ? WARM_UP : 1;
  };
}
