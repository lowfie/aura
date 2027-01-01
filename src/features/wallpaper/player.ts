/** Shows the chosen wallpaper behind the screens. */
import { byId, canvasOf, h } from '../../core/dom';
import { focusMoved } from '../../core/focus';
import { createSignal } from '../../core/signal';
import { pixelDensity } from '../../core/screen';
import { load, save } from '../../core/storage';
import { isRich } from '../../state/motion';
import { changeSettings, settings } from '../../state/settings';
import { currentWallpaper, GRADIENTS, LIVE, PHOTOS, type Wallpaper } from './catalog';
import { startFlow, type Flow } from './flow';
import { drawShade, shaded, shadeKey } from './shade';

const FADE_MS = 900;
/** Enough for a moment, and only 2 MB. */
const COPY_WIDTH = 960;
const COPY_HEIGHT = 540;
/** There is something to see now, or something else. */
export const wallpaperShown = createSignal();
const host = byId('wallpaper');
let shownKey = '';
let isCovered = false;
let flowing: Flow | null = null;

/** The wallpaper as an element, with the loaded picture if it has one. One opaque picture, whatever it shows. */
function wallpaperElement({ background, flow }: Wallpaper, picture: HTMLImageElement | null): HTMLElement {
  const element = h('div.wallpaper');
  flowing = null;
  if (flow && isRich()) {
    flowing = startFlow(flow.base, flow.clouds);
    flowing.setPaused(isCovered);
    element.append(flowing.element);
  } else if (picture) {
    element.append(photoElement(picture));
  } else {
    element.style.background = shaded(background);
  }
  return element;
}

/**
 * The photo on a canvas of its own size, or smaller on a screen with fewer pixels.
 * As a background a 4K screen would paint and keep it four times as large, with nothing gained.
 */
function photoElement(picture: HTMLImageElement): HTMLElement {
  const share = Math.min(1, pixelDensity());
  const canvas = canvasOf(Math.round(picture.naturalWidth * share), Math.round(picture.naturalHeight * share), 'photo');
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return canvas;
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  drawShade(context, canvas.width, canvas.height);
  return canvas;
}

/** Cross-fades to the chosen wallpaper. Does nothing when it is already shown. */
export async function applyWallpaper(): Promise<void> {
  const wallpaper = currentWallpaper();
  const key = [wallpaper.id, wallpaper.flow && isRich(), shadeKey()].join('/');
  if (shownKey === key) return;
  shownKey = key;
  const picture = await preload(wallpaper);
  if (shownKey !== key) return; // another one was chosen meanwhile

  const next = wallpaperElement(wallpaper, picture);
  const isFirst = !host.childElementCount; // there is nothing to fade from
  if (isFirst) next.style.transition = 'none';
  host.append(next);
  if (!isFirst) void next.offsetWidth; // makes the browser start the transition from the hidden state
  next.classList.add('on');
  wallpaperShown.emit();
  setTimeout(() => {
    if (next.isConnected) while (host.firstChild !== next) host.firstChild?.remove();
  }, FADE_MS);
}

/** A small copy of what is shown now; null before there is anything. */
export function copyWallpaper(): HTMLElement | null {
  const shown = host.lastElementChild as HTMLElement | null;
  const picture = shown?.querySelector('canvas');
  if (!shown || !picture) return shown && (shown.cloneNode() as HTMLElement);
  const copy = canvasOf(COPY_WIDTH, COPY_HEIGHT);
  const scale = Math.max(COPY_WIDTH / picture.width, COPY_HEIGHT / picture.height); // like object-fit: cover
  const [width, height] = [picture.width * scale, picture.height * scale];
  const context = copy.getContext('2d', { alpha: false });
  context?.drawImage(picture, (COPY_WIDTH - width) / 2, (COPY_HEIGHT - height) / 2, width, height);
  return copy;
}

/** The loaded photo; null when there is none, or it cannot be read. */
async function preload({ imageUrl }: Wallpaper): Promise<HTMLImageElement | null> {
  if (!imageUrl) return null;
  const image = new Image();
  image.src = imageUrl;
  try {
    await image.decode();
    return image;
  } catch {
    console.warn('wallpaper', imageUrl);
    return null;
  }
}

/** Tells whether an app covers the launcher. The gradients then stand still and leave the TV its power. */
export function setCovered(next: boolean): void {
  isCovered = next;
  flowing?.setPaused(next);
}

focusMoved.on(() => flowing?.rest());

// ---- automatic change ----

/** Moves on to the next wallpaper of the same kind when the chosen interval has passed. */
export function rotateWallpaper(): void {
  if (settings.rotate === 'off') return;
  const now = new Date();
  const period = settings.rotate === 'hourly' ? `${now.toDateString()} ${now.getHours()}` : now.toDateString();
  const { period: lastPeriod } = load<{ period: string }>('rotation');
  if (lastPeriod === period) return;
  save('rotation', { period });
  if (!lastPeriod) return;

  const isCurrent = ({ id }: Wallpaper) => id === settings.wallpaper;
  const list = [LIVE, GRADIENTS].find((kind) => kind.some(isCurrent)) ?? PHOTOS;
  const next = list[(list.findIndex(isCurrent) + 1) % list.length];
  changeSettings({ wallpaper: next.id });
}
