/** App icons, read through Home Chooser or Homebrew Channel because a web app cannot open other apps' files. */
import { createSignal } from '../core/signal';
import { readPicture } from './homebrew';
import type { AppItem } from './homeChooser';

export interface AppIcon {
  url: string;
  /** The colour of the icon's edges when they are even, so that a tile can continue it. */
  edgeColor: string | null;
  /** The most vivid colour of the icon, for the light around it; null when it is grey. */
  glowColor: string | null;
  isWide: boolean;
}

const BATCH = 32;
/** Homebrew Channel starts a program for each file. */
const FILES_AT_ONCE = 3;
const MAX_STALLS = 3;
const RETRIES_MS = [4000, 15_000, 60_000];
/** Largest first; the first two need API level 3. */
const SIZES = ['extraLargeIcon', 'mediumLargeIcon', 'largeIcon', 'icon'] as const;
type IconSize = (typeof SIZES)[number];

const icons = new Map<string, AppIcon>();
/** Key -> icon path already asked for. */
const requested = new Map<string, string>();

export const appIcon = (key: string): AppIcon | undefined => icons.get(key);
/** Carries the key of the app whose icon has arrived. */
export const appIconLoaded = createSignal<string>();

/** Loads icons that are new or have changed. What fails is asked for again later: right after start the TV is busy. */
export async function loadAppIcons(apps: AppItem[]): Promise<void> {
  const wanted = apps.filter((app) => requested.get(app.key) !== (app.iconPath ?? ''));
  wanted.forEach((app) => requested.set(app.key, app.iconPath ?? ''));
  const failed = await loadAnySize(wanted);
  if (failed.length) retry(failed, 0);
}

function retry(apps: AppItem[], attempt: number): void {
  if (attempt === RETRIES_MS.length) return;
  setTimeout(() => {
    // A newer path has been asked for by itself in the meantime.
    const wanted = apps.filter((app) => requested.get(app.key) === (app.iconPath ?? ''));
    void loadAnySize(wanted).then((failed) => failed.length && retry(failed, attempt + 1));
  }, RETRIES_MS[attempt]);
}

/** Returns the apps that are left without an icon. */
async function loadAnySize(apps: AppItem[]): Promise<AppItem[]> {
  const failed = await loadFiles(apps.filter((app) => app.iconFiles));
  let wanted = apps.filter((app) => !app.iconFiles);
  for (const size of HomeChooser.supports(3) ? SIZES : SIZES.slice(2)) {
    if (wanted.length) wanted = await loadSize(wanted, size);
  }
  return [...failed, ...wanted];
}

/** Reads the icons from their files and returns the apps that are left without one. */
async function loadFiles(apps: AppItem[]): Promise<AppItem[]> {
  const queue = [...apps];
  const failed: AppItem[] = [];
  async function work(): Promise<void> {
    for (let app = queue.shift(); app; app = queue.shift()) if (!(await loadFile(app))) failed.push(app);
  }
  await Promise.all(Array.from({ length: FILES_AT_ONCE }, work));
  return failed;
}

async function loadFile({ key, iconFiles = [] }: AppItem): Promise<boolean> {
  for (const path of iconFiles) {
    try {
      if (await store(key, await readPicture(path))) return true;
    } catch (error) {
      console.warn('icon', path, error); // the next size may be there
    }
  }
  return false;
}

/** Loads one size and returns the apps that do not have it. */
async function loadSize(apps: AppItem[], size: IconSize): Promise<AppItem[]> {
  const missing: AppItem[] = [];
  let queue = apps;
  let count = BATCH;
  let stalls = 0;
  while (queue.length && stalls < MAX_STALLS) {
    const batch = queue.slice(0, count);
    const rest = queue.slice(count);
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
      // One bad icon may spoil the reply for all: with fewer at a time the others get through.
      again.push(...batch);
      count = Math.max(1, Math.ceil(count / 4));
    }
    stalls = again.length === batch.length ? stalls + 1 : 0;
    queue = [...again, ...rest];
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
    ...readColors(image),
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

const SAMPLE = 24;

function readColors(image: HTMLImageElement): Pick<AppIcon, 'edgeColor' | 'glowColor'> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SAMPLE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return { edgeColor: null, glowColor: null };
  context.drawImage(image, 0, 0, SAMPLE, SAMPLE);
  const { data } = context.getImageData(0, 0, SAMPLE, SAMPLE);
  return { edgeColor: edgeColorOf(data), glowColor: vividColorOf(data) };
}

const toColor = (channels: number[]): string => `rgb(${channels.map(Math.round).join(', ')})`;

/** Samples points along the four edges. Returns null when they differ or are transparent. */
function edgeColorOf(data: Uint8ClampedArray): string | null {
  const near = 1;
  const far = SAMPLE - 2;
  const samples = [8, 12, 16]
    .flatMap((k) => [
      [k, near],
      [k, far],
      [near, k],
      [far, k],
    ])
    .map(([x, y]) => data.subarray((y * SAMPLE + x) * 4, (y * SAMPLE + x) * 4 + 4));
  const average = [0, 1, 2].map((channel) => samples.reduce((sum, rgba) => sum + rgba[channel], 0) / samples.length);
  const isEven = samples.every(
    (rgba) => rgba[3] > 235 && average.every((value, channel) => Math.abs(rgba[channel] - value) < 26),
  );
  return isEven ? toColor(average) : null;
}

/** Below this share of vivid points the icon counts as grey. */
const MIN_VIVID = 0.012;

/** An average in which a point counts the more, the more colourful it is: a red logo on white gives red. */
function vividColorOf(data: Uint8ClampedArray): string | null {
  const sum = [0, 0, 0];
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    const point = [data[i], data[i + 1], data[i + 2]];
    const strength = ((Math.max(...point) - Math.min(...point)) / 255) ** 2 * (data[i + 3] / 255);
    point.forEach((value, channel) => (sum[channel] += value * strength));
    total += strength;
  }
  return total / (SAMPLE * SAMPLE) < MIN_VIVID ? null : toColor(sum.map((value) => value / total));
}
