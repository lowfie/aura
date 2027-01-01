/** Tells when the TV cannot keep up with the scene for a while. */

const WINDOW_MS = 2000;
/** One slow window says little: the TV may have been busy with something else. */
const MAX_SLOW = 3;
/** Nor does a single long frame, when the TV reads a window back from its memory or the page was asleep. */
const HITCH_MS = 250;
/** The start, and the painting ahead after it, are always slow and say nothing about the scene. */
const WARM_UP_MS = 9000;

interface SpeedWatch {
  /** To be asked on every frame. */
  isTooSlow: (now: number, frameMs: number, minFps: number) => boolean;
  /** Forgets everything, after a start or a pause. */
  restart: () => void;
}

export function createSpeedWatch(): SpeedWatch {
  let from = 0;
  let watchedMs = 0;
  let frames = 0;
  let slowWindows = 0;

  function restart(): void {
    from = performance.now() + WARM_UP_MS;
    watchedMs = frames = slowWindows = 0;
  }

  function isTooSlow(now: number, frameMs: number, minFps: number): boolean {
    if (now < from || frameMs > HITCH_MS) return false;
    frames++;
    watchedMs += frameMs;
    if (watchedMs < WINDOW_MS) return false;
    slowWindows = (frames * 1000) / watchedMs < minFps ? slowWindows + 1 : 0;
    watchedMs = frames = 0;
    if (slowWindows < MAX_SLOW) return false;
    slowWindows = 0;
    return true;
  }

  restart();
  return { isTooSlow, restart };
}
