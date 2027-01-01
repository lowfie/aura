/** Lights along the top edge of the screen. The bulbs are elements, their glow is drawn by the engine. */
import { h } from '../../core/dom';
import { STAGE_WIDTH as WIDTH } from '../../core/screen';
import { paintSprite, type Sprite } from './sprites';

const SPANS = 6;
export const BULBS = 36;
const SPAN_WIDTH = WIDTH / SPANS;
const BULBS_PER_SPAN = 6;
const SAG = 22;
const GLOW_SIZE = 120;
/** The glow has a strip of its own: soft light needs neither full resolution nor 60 frames a second. */
const GLOW_RESOLUTION = 0.5;
const GLOW_HEIGHT = 130;
const GLOW_MS = 50;
/** The middle of a bulb below the wire. */
const BULB_MIDDLE = 15;
/** Ways the lights blink; a click on a bulb switches to the next. */
const MODES = ['wave', 'twinkle', 'steady'] as const;
type Mode = (typeof MODES)[number];

/** How bright a bulb is, from 0 to 1. */
const BRIGHTNESS: Record<Mode, (seconds: number, index: number) => number> = {
  wave: (seconds, index) => 0.5 + 0.5 * Math.sin(seconds * 1.6 - index * 0.55),
  twinkle: (seconds, index) => 0.5 + 0.5 * Math.sin(seconds * 5 + (index % 2) * Math.PI),
  steady: () => 1,
};

export interface Garland {
  element: HTMLElement;
  /** Draws the glow of every bulb; to be called on every frame. */
  drawGlow: (now: number) => void;
}

/** A still garland glows by itself, with CSS; it is for reduced motion. */
export function createGarland(colors: string[], { isStill = false } = {}): Garland {
  const bulbs = Array.from({ length: SPANS * BULBS_PER_SPAN }, (_, index) => ({ index, ...placeOf(index) }));
  const colorOf = (index: number) => colors[index % colors.length];
  let mode: Mode = MODES[0];

  const element = h(
    isStill ? 'div.garland.still' : 'div.garland',
    { 'data-mode': mode },
    wire(),
    ...bulbs.map(({ index, x, y }) => bulb(x, y, colorOf(index))),
  );
  element.addEventListener('click', () => {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    element.dataset.mode = mode;
  });

  if (isStill) return { element, drawGlow: () => {} };

  const canvas = document.createElement('canvas');
  canvas.className = 'garland-glow';
  canvas.width = WIDTH * GLOW_RESOLUTION;
  canvas.height = GLOW_HEIGHT * GLOW_RESOLUTION;
  element.prepend(canvas);
  const context = canvas.getContext('2d');
  const glows = colors.map(glow);
  let drawnAt = 0;
  return {
    element,
    drawGlow(now) {
      if (!context || now - drawnAt < GLOW_MS) return;
      drawnAt = now;
      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const { index, x, y } of bulbs) {
        const { image } = glows[index % glows.length];
        if (!image) continue;
        context.globalAlpha = 0.25 + 0.75 * BRIGHTNESS[mode](now / 1000, index);
        const left = Math.round((x - GLOW_SIZE / 2) * GLOW_RESOLUTION);
        const top = Math.round((y + BULB_MIDDLE - GLOW_SIZE / 2) * GLOW_RESOLUTION);
        context.drawImage(image, left, top);
      }
    },
  };
}

function wire(): HTMLElement {
  const spans = Array.from({ length: SPANS }, () => `q${SPAN_WIDTH / 2} ${SAG * 2} ${SPAN_WIDTH} 0`).join('');
  const element = h('div.garland-wire');
  element.innerHTML = `<svg viewBox="0 0 ${WIDTH} 40"><path d="M0 0${spans}" fill="none" stroke="#123524" stroke-width="3.5"/></svg>`;
  return element;
}

export function placeOf(index: number): { x: number; y: number } {
  const position = ((index % BULBS_PER_SPAN) + 0.5) / BULBS_PER_SPAN;
  return {
    x: (Math.floor(index / BULBS_PER_SPAN) + position) * SPAN_WIDTH,
    y: 4 * SAG * position * (1 - position), // the same curve as the wire
  };
}

function bulb(x: number, y: number, color: string): HTMLElement {
  const element = h('i.garland-bulb');
  element.style.cssText = `left: ${x}px; top: ${y}px; --bulb: ${color}; --halo: ${color}80`;
  return element;
}

/** A soft halo of one colour, drawn once. */
function glow(color: string): Sprite {
  const size = GLOW_SIZE * GLOW_RESOLUTION;
  const middle = size / 2;
  return paintSprite(size, (context) => {
    const paint = context.createRadialGradient(middle, middle, 3, middle, middle, middle);
    paint.addColorStop(0, color);
    paint.addColorStop(0.3, `${color}99`);
    paint.addColorStop(0.6, `${color}2e`);
    paint.addColorStop(1, `${color}00`);
    context.fillStyle = paint;
    context.fillRect(0, 0, size, size);
  });
}
