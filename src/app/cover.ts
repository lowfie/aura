/**
 * A black cover over the launcher while the TV paints it. After a start, and after every return from
 * an app, there is nothing painted yet: a TV throws it away some seconds after the launcher is hidden.
 * Under the cover that takes half a second, and then the finished picture fades in. Without it the
 * same work is seen as jerks.
 */
import { byId } from '../core/dom';
import { setHolidayPaused } from '../features/holidays/decorations';
import { restScreens } from '../screens/screens';

const cover = byId('cover');
/** So many frames in time one after another mean that the painting is done. */
const STEADY_FRAMES = 2;
const FRAME_MS = 34;
/** Right after the painting was asked for, some frames still come in time. */
const PAINTING_BEGINS_MS = 150;
/** A TV that is busy with something else must not keep the launcher covered. */
const STEADY_LIMIT_MS = 800;

/** Changes with every covering, so that an older one does not uncover the newer. */
let turn = 0;

export function coverScreen(): void {
  turn++;
  cover.classList.remove('off');
  document.body.classList.add('unpainted');
  restScreens();
  setHolidayPaused(true);
}

export const isCovered = (): boolean => !cover.classList.contains('off');

/**
 * Uncovers the launcher once it is ready and painted. The snow and the lights begin later: see
 * prepareScreens. False when it did not come to that, because the launcher is out of view or was covered again.
 */
export async function uncoverScreen(ready: Promise<unknown> = Promise.resolve()): Promise<boolean> {
  const own = ++turn;
  const isOver = () => own !== turn || document.hidden; // out of view nothing is painted: it opens on return
  await ready;
  if (isOver()) return false;
  document.body.classList.remove('unpainted'); // now the painting begins
  await steady();
  if (isOver()) return false;
  cover.classList.add('off');
  return true;
}

function steady(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, STEADY_LIMIT_MS);
    const start = performance.now();
    let last = start;
    let count = 0;
    const frame = (): void => {
      const now = performance.now();
      count = now - last < FRAME_MS ? count + 1 : 0;
      last = now;
      if (count >= STEADY_FRAMES && now - start > PAINTING_BEGINS_MS) resolve();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
