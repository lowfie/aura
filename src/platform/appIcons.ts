/** App icons, read through Home Chooser because a web app cannot open other apps' files. */
import { createSignal } from '../core/signal';
import type { AppItem } from './homeChooser';

export interface AppIcon {
  url: string;
  /** The colour of the icon's edges when they are even, so that a tile can continue it. */
  edgeColor: string | null;
  isWide: boolean;
}

const BATCH = 32;
const MAX_STALLS = 3;
/** Largest first; the first two need API level 3. */
const SIZES = ['extraLargeIcon', 'mediumLargeIcon', 'largeIcon', 'icon'] as const;
type IconSize = (typeof SIZES)[number];

const icons = new Map<string, AppIcon>();
/** Key -> icon path already asked for. */
const requested = new Map<string, string>();

export const appIcon = (key: string): AppIcon | undefined => icons.get(key);
/** Carries the key of the app whose icon has arrived. */
export const appIconLoaded = createSignal<string>();

/** Loads icons that are new or have changed. */
export async function loadAppIcons(apps: AppItem[]): Promise<void> {
  let wanted = apps.filter((app) => requested.get(app.key) !== (app.iconPath ?? ''));
  wanted.forEach((app) => requested.set(app.key, app.iconPath ?? ''));
  for (const size of HomeChooser.supports(3) ? SIZES : SIZES.slice(2)) {
    if (!wanted.length) return;
    wanted = await loadSize(wanted, size);
  }
}

/** Loads one size and returns the apps that do not have it. */
async function loadSize(apps: AppItem[], size: IconSize): Promise<AppItem[]> {
  const missing: AppItem[] = [];
  let queue = apps;
  let stalls = 0;
  while (queue.length && stalls < MAX_STALLS) {
    const batch = queue.slice(0, BATCH);
    // A reply holds a limited amount of data; the rest has to be asked for again.
    const again: AppItem[] = [];
    try {
      const { icons: entries } = await HomeChooser.getIcons({
        items: batch.map((app) => ({ launchPointId: app.key, size })),
      });
      await Promise.all(
        entries.map(async (entry, i) => {
          const app = batch[i];
          if ('errorCode' in entry) (entry.errorCode === 'overBudget' ? again : missing).push(app);
          else if (!(await store(app.key, entry.dataUrl))) missing.push(app);
        }),
      );
    } catch (error) {
      console.warn('getIcons', error);
      batch.forEach((app) => requested.delete(app.key));
    }
    stalls = again.length === batch.length ? stalls + 1 : 0;
    queue = [...again, ...queue.slice(BATCH)];
  }
  return [...missing, ...queue]; // too large for a reply even one by one: a smaller size may fit
}

async function store(key: string, dataUrl: string): Promise<boolean> {
  const image = new Image();
  image.src = dataUrl;
  try {
    await image.decode();
  } catch {
    return false;
  }
  const old = icons.get(key);
  if (old) URL.revokeObjectURL(old.url);
  icons.set(key, {
    url: shortUrl(dataUrl),
    edgeColor: readEdgeColor(image),
    isWide: image.naturalWidth > image.naturalHeight * 1.45,
  });
  appIconLoaded.emit(key);
  return true;
}

/** A data URL holds the whole picture and is read again for every tile; this one only points to it. */
function shortUrl(dataUrl: string): string {
  const [head, body] = dataUrl.split(',');
  const type = /^data:([^;]+);base64$/.exec(head)?.[1];
  if (!type) return dataUrl;
  const bytes = Uint8Array.from(atob(body), (character) => character.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type }));
}

/** Samples points along the four edges. Returns null when they differ or are transparent. */
function readEdgeColor(image: HTMLImageElement): string | null {
  const size = 24;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);

  const near = 1;
  const far = size - 2;
  const samples = [8, 12, 16]
    .flatMap((k) => [
      [k, near],
      [k, far],
      [near, k],
      [far, k],
    ])
    .map(([x, y]) => data.subarray((y * size + x) * 4, (y * size + x) * 4 + 4));
  const average = [0, 1, 2].map((channel) => samples.reduce((sum, rgba) => sum + rgba[channel], 0) / samples.length);
  const isEven = samples.every(
    (rgba) => rgba[3] > 235 && average.every((value, channel) => Math.abs(rgba[channel] - value) < 26),
  );
  return isEven ? `rgb(${average.map(Math.round).join(', ')})` : null;
}
