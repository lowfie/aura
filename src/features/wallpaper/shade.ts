/**
 * Darkens the wallpaper a little at the top and at the bottom, so that text can be read on any of it.
 * A small canvas that CSS stretches: on a 4K screen a gradient of full size would take 33 MB.
 */
import { settings, type Size } from '../../state/settings';

const HEIGHT = 270;
const AMOUNT: Record<Size, number> = { small: 0.55, medium: 1, large: 1 };
/** Black over the whole picture, below the gradient. */
const BASE: Record<Size, number> = { small: 0, medium: 0, large: 0.3 };
/** Darkness at the top, a little above the middle, and at the bottom. */
const STOPS = { dark: [0.3, 0.06, 0.5], light: [0.22, 0, 0.24] } as const;
const MIDDLE = 0.45;

/** Darkens a canvas from top to bottom. */
export function drawShade(context: CanvasRenderingContext2D, width: number, height: number): void {
  const { theme, dim } = settings;
  const paint = context.createLinearGradient(0, 0, 0, height);
  [0, MIDDLE, 1].forEach((at, i) => paint.addColorStop(at, `rgba(0, 0, 0, ${STOPS[theme][i] * AMOUNT[dim]})`));
  for (const fill of [`rgba(0, 0, 0, ${BASE[dim]})`, paint]) {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  }
}

/** Follows the settings; does nothing when they ask for the same as before. */
export function paintShade(canvas: HTMLCanvasElement): void {
  const key = `${settings.theme}/${settings.dim}`;
  if (canvas.dataset.key === key) return;
  canvas.dataset.key = key;
  canvas.width = 1;
  canvas.height = HEIGHT; // this also clears it
  const context = canvas.getContext('2d');
  if (context) drawShade(context, 1, HEIGHT);
}
