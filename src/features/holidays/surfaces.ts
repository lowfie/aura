/** The tiles and panels that holiday particles can touch. */
import { focusKey } from '../../core/focus';
import { pixelDensity, STAGE_HEIGHT, STAGE_WIDTH, type Stage } from '../../core/screen';
import { COVER_ABOVE, COVER_BELOW, createCover, type Cover } from './cover';
import type { Scene } from './scenes';

export interface Surface {
  element: HTMLElement;
  cover: Cover | null;
  canvas: HTMLCanvasElement | null;
  /** Position on the stage; null while it is out of view. */
  box: { left: number; right: number; top: number; bottom: number } | null;
  /** Particles often fall behind the large panel, or nothing would reach the tiles in front of it. */
  isBackground: boolean;
  /** When its cover last grew, by the clock of the frames. */
  grownAt: number;
}

const SELECTOR = [
  '#main .tile-card',
  '#main .panel:not(.style-minimal)',
  '#main .dock',
  '#apps .tile-card',
  '#settings .sheet',
  '#bar .tabs',
].join();
/** Below the top bar; content scrolled above this line is cut off. */
const VISIBLE_TOP = 136;
/** Covers are as sharp as the screen, up to this: on 4K the eye sees no more, and memory is short. */
const MAX_COVER_DENSITY = 1.5;

/** Finds the surfaces again after a redraw. What lies on them is kept by their keys. */
export function findSurfaces(known: Map<string, Surface>, scene: Scene): Map<string, Surface> {
  const found = new Map<string, Surface>();
  // First measure all, then change the page: mixing the two would lay it out again for every tile.
  document.querySelectorAll<HTMLElement>(SELECTOR).forEach((element, index) => {
    if (!element.offsetWidth) return; // on a screen that is hidden
    const key = surfaceKey(element, index);
    const old = known.get(key);
    const isSame = old && (!scene.cover || old.canvas?.dataset.width === String(element.offsetWidth));
    const surface = isSame ? old : create(element, scene);
    surface.element = element;
    found.set(key, surface);
  });
  for (const { element, canvas } of found.values()) {
    if (canvas && canvas.parentElement !== element) element.append(canvas);
  }
  for (const [key, { canvas }] of known) if (found.get(key)?.canvas !== canvas) canvas?.remove();
  return found;
}

function surfaceKey(element: HTMLElement, index: number): string {
  const screen = element.closest('.screen')?.id ?? 'bar';
  const tile = element.closest<HTMLElement>('.tile');
  const kind = element.className.replace(/ (focus|pressed)\b/g, ''); // the highlight does not make it another one
  return `${screen}/${tile ? focusKey(tile) : `${kind}/${index}`}`;
}

function create(element: HTMLElement, scene: Scene): Surface {
  const isBackground = element.classList.contains('dock');
  if (!scene.cover) return { element, cover: null, canvas: null, box: null, isBackground, grownAt: 0 };
  const width = element.offsetWidth;
  const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, element.offsetHeight / 2);
  const canvas = document.createElement('canvas');
  canvas.className = 'holiday-cover';
  canvas.dataset.width = String(width);
  const height = COVER_ABOVE + COVER_BELOW;
  const density = Math.min(MAX_COVER_DENSITY, pixelDensity());
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  canvas.style.cssText = `width: ${width}px; height: ${height}px`;
  canvas.getContext('2d')?.clearRect(0, 0, 1, 1); // makes it a layer now, not with the first snow
  return { element, cover: createCover(scene.cover, { width, radius }), canvas, box: null, isBackground, grownAt: 0 };
}

export function measure(surface: Surface, stage: Stage): void {
  const rect = surface.element.getBoundingClientRect();
  const box = {
    left: (rect.left - stage.left) / stage.scale,
    right: (rect.right - stage.left) / stage.scale,
    top: (rect.top - stage.top) / stage.scale,
    bottom: (rect.bottom - stage.top) / stage.scale,
  };
  const isInBar = surface.element.classList.contains('tabs');
  const isInView =
    box.left < STAGE_WIDTH && box.right > 0 && (isInBar || box.top > VISIBLE_TOP) && box.top < STAGE_HEIGHT;
  // Under the window of the weather the main screen cannot be seen, so nothing may land there.
  surface.box = isInView && !surface.element.closest('.behind .main-screen') ? box : null;
}

/** Redraws the cover if it has changed. */
export function drawCover({ cover, canvas, box }: Surface): void {
  if (!cover?.isChanged() || !canvas || !box) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  const density = canvas.height / (COVER_ABOVE + COVER_BELOW);
  context.setTransform(density, 0, 0, density, 0, COVER_ABOVE * density);
  cover.draw(context);
}
