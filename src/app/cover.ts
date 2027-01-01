/**
 * A cover over the launcher while the TV paints it. After a start, and after every return from
 * an app, there is nothing painted yet: a TV throws it away some seconds after the launcher is hidden.
 * Under the cover that takes half a second, and then the finished picture fades in. Without it the
 * same work is seen as jerks. The cover is black while an app opens; on the way back it shows the
 * wallpaper, which is there at once, so that the press of Home is answered before the rest is ready.
 */
import { byId } from '../core/dom';
import { setHolidayPaused } from '../features/holidays/decorations';
import { copyWallpaper, wallpaperShown } from '../features/wallpaper/player';
import { restScreens } from '../screens/screens';

const cover = byId('cover');
/** So many frames in time one after another mean that the painting is done. */
const STEADY_FRAMES = 2;
const FRAME_MS = 34;
/** Right after the painting was asked for, some frames still come in time. */
const PAINTING_BEGINS_MS = 150;
/** A TV that is busy with something else must not keep the launcher covered. */
const STEADY_LIMIT_MS = 1500;
/** A little longer than the fading in overlays.css. */
const FADED_MS = 400;

/** Changes with every covering, so that an older one does not uncover the newer. */
let turn = 0;

/** The wallpaper on the cover. A layer next to it: inside, the TV would have to put the two together aside. */
let picture: HTMLElement | null = null;

export function coverScreen(): void {
  turn++;
  takePictureOff();
  cover.classList.remove('off');
  document.body.classList.add('unpainted');
  restScreens();
  setHolidayPaused(true);
}

/** To be called when the launcher is in view. */
export function showWallpaperOnCover(): void {
  if (!isCovered() || picture || document.hidden) return;
  picture = copyWallpaper();
  if (!picture) return;
  picture.id = 'cover-picture';
  cover.after(picture);
  void picture.offsetWidth; // it fades in from nothing
  picture.classList.add('on');
}
wallpaperShown.on(showWallpaperOnCover); // at the start

function takePictureOff(): void {
  picture?.remove();
  picture = null;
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
  cover.classList.toggle('under-picture', picture !== null);
  cover.classList.add('off');
  const old = picture;
  picture = null;
  old?.classList.remove('on');
  setTimeout(() => old?.remove(), FADED_MS);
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
