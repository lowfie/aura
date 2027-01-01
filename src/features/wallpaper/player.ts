/** Shows the chosen wallpaper behind the screens. */
import { byId, h } from '../../core/dom';
import { pixelDensity } from '../../core/screen';
import { load, save } from '../../core/storage';
import { changeSettings, settings } from '../../state/settings';
import { currentWallpaper, GRADIENTS, LIVE, PHOTOS, type Wallpaper } from './catalog';

const FADE_MS = 900;
const CLOUD_SIZE = 96;
const host = byId('wallpaper');
let shownKey = '';

/** The wallpaper as an element, with the loaded picture if it has one. */
function wallpaperElement(wallpaper: Wallpaper, picture: HTMLImageElement | null): HTMLElement {
  const element = h('div.wallpaper');
  const { background, flow } = wallpaper;
  if (flow && settings.motion === 'full') {
    element.style.background = flow.base;
    element.append(...flow.clouds.map(cloudElement));
  } else if (picture) {
    element.append(photoElement(picture));
  } else {
    element.style.background = background;
  }
  return element;
}

/**
 * The photo on a canvas of its own size, or smaller on a screen with fewer pixels.
 * As a background a 4K screen would paint and keep it four times as large, with nothing gained.
 */
function photoElement(picture: HTMLImageElement): HTMLElement {
  const canvas = h('canvas.photo') as HTMLCanvasElement;
  const share = Math.min(1, pixelDensity());
  canvas.width = Math.round(picture.naturalWidth * share);
  canvas.height = Math.round(picture.naturalHeight * share);
  canvas.getContext('2d', { alpha: false })?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** A tiny picture that CSS stretches: soft spots look the same, and the TV keeps 0.1 MB instead of 45. */
function cloudElement(color: string): HTMLElement {
  const cloud = h('canvas.cloud') as HTMLCanvasElement;
  cloud.width = cloud.height = CLOUD_SIZE;
  const context = cloud.getContext('2d');
  if (!context) return cloud;
  const middle = CLOUD_SIZE / 2;
  const paint = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  paint.addColorStop(0, color);
  paint.addColorStop(1, `${color}00`);
  context.fillStyle = paint;
  context.fillRect(0, 0, CLOUD_SIZE, CLOUD_SIZE);
  return cloud;
}

/** Cross-fades to the chosen wallpaper. Does nothing when it is already shown. */
export async function applyWallpaper(): Promise<void> {
  const wallpaper = currentWallpaper();
  const key = `${wallpaper.id}/${settings.motion}`;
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
  setTimeout(() => {
    if (next.isConnected) while (host.firstChild !== next) host.firstChild?.remove();
  }, FADE_MS);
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
export const setCovered = (isCovered: boolean): void => void host.classList.toggle('covered', isCovered);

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
