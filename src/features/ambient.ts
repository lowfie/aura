/**
 * A soft light behind the highlighted tile, in the colour of its app. Two tiny canvases that CSS stretches take
 * turns: one fades out where the highlight was, the other fades in where it is. Nothing large is painted.
 */
import { byId, h } from '../core/dom';

const SIZE = 64;
/** While an arrow is held down the light waits: it would only flicker. */
const SETTLE_MS = 90;

const host = byId('ambient');
const lights = [0, 1].map(() => h('canvas.light') as HTMLCanvasElement);
host.append(...lights);
for (const light of lights) light.width = light.height = SIZE;

let shown = 0;
let shownKey = '';
let timer = 0;

export interface Place {
  /** The middle, in pixels of the layout. */
  x: number;
  y: number;
  color: string;
}

/** Lights up a place, which is asked for when the highlight has settled; null puts the light out. */
export function shineAt(find: () => Place | null): void {
  clearTimeout(timer);
  timer = window.setTimeout(() => shine(find()), SETTLE_MS);
}

function shine(place: Place | null): void {
  const key = place ? [place.x, place.y, place.color].join('/') : '';
  if (key === shownKey) return;
  shownKey = key;
  lights[shown].classList.remove('on');
  if (!place) return;
  shown = 1 - shown;
  paint(lights[shown], place.color);
  lights[shown].style.transform = `translate3d(${place.x}px, ${place.y}px, 0)`;
  lights[shown].classList.add('on');
}

function paint(canvas: HTMLCanvasElement, color: string): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const middle = SIZE / 2;
  context.globalCompositeOperation = 'copy';
  context.fillStyle = color;
  context.fillRect(0, 0, SIZE, SIZE);
  // The colour may be written in any way, so its transparency comes from a second drawing.
  const fade = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  [1, 0.72, 0.4, 0.14, 0].forEach((alpha, i) => fade.addColorStop(i / 4, `rgba(0, 0, 0, ${alpha})`));
  context.globalCompositeOperation = 'destination-in';
  context.fillStyle = fade;
  context.fillRect(0, 0, SIZE, SIZE);
}
