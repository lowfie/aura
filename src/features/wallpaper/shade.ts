/**
 * Darkens the wallpaper a little at the top and at the bottom, so that text can be read on any of it. It is
 * painted into the wallpaper itself: as a layer above it the TV would have to fill the whole screen once more.
 */
import { settings, type Size } from '../../state/settings';

const AMOUNT: Record<Size, number> = { small: 0.55, medium: 1, large: 1 };
/** Black over the whole picture, below the gradient. */
const BASE: Record<Size, number> = { small: 0, medium: 0, large: 0.3 };
/** Darkness at the top, a little above the middle, and at the bottom. */
const STOPS = { dark: [0.3, 0.06, 0.5], light: [0.22, 0, 0.24] } as const;
const PLACES = [0, 0.45, 1];

const blacks = (): string[] =>
  STOPS[settings.theme].map((amount) => `rgba(0, 0, 0, ${(amount * AMOUNT[settings.dim]).toFixed(3)})`);
const baseBlack = (): string => `rgba(0, 0, 0, ${BASE[settings.dim]})`;

/** Another key means that the wallpaper has to be painted again. */
export const shadeKey = (): string => `${settings.theme}/${settings.dim}`;

/** Darkens a canvas from top to bottom. */
export function drawShade(context: CanvasRenderingContext2D, width: number, height: number): void {
  const paint = context.createLinearGradient(0, 0, 0, height);
  blacks().forEach((black, i) => paint.addColorStop(PLACES[i], black));
  for (const fill of [baseBlack(), paint]) {
    context.fillStyle = fill;
    context.fillRect(0, 0, width, height);
  }
}

/** The same in front of a CSS background. */
export const shaded = (background: string): string =>
  `linear-gradient(${blacks()
    .map((black, i) => `${black} ${PLACES[i] * 100}%`)
    .join(', ')}), linear-gradient(${baseBlack()}, ${baseBlack()}), ${background}`;
