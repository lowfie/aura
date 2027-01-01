/** Watches how smoothly the screens slide, and gives the TV less to do when it cannot keep up. */
import { slowDown } from '../state/motion';

const WATCHED_MS = 300;
/** Below this a slide is seen to jump. */
const MIN_FPS = 26;
/** One slow slide says little: the TV may have been busy with something else. */
const MAX_SLOW = 3;

let slow = 0;
let isWatching = false;

/** To be called when a slide begins. */
export function watchSlide(): void {
  if (isWatching) return;
  isWatching = true;
  let frames = 0;
  let start = 0;
  const count = (now: number) => {
    start ||= now; // the first frame includes the drawing before the slide
    if (now - start < WATCHED_MS) {
      frames++;
      requestAnimationFrame(count);
      return;
    }
    isWatching = false;
    judge((frames * 1000) / (now - start));
  };
  requestAnimationFrame(count);
}

function judge(fps: number): void {
  if (document.hidden) return;
  slow = fps < MIN_FPS ? slow + 1 : 0;
  if (slow < MAX_SLOW) return;
  slow = 0;
  slowDown();
}
