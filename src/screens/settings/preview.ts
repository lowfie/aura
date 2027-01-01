/** A small picture of the launcher beside the settings, with the highlighted option already in it. */
import { byId, h } from '../../core/dom';
import { currentWallpaper } from '../../features/wallpaper/catalog';
import { settings, withSettings, type Settings } from '../../state/settings';
import { drawSketch, loadClockFont } from './sketch';

export interface PreviewOptions {
  /** Settings to show without applying them. */
  patch?: Partial<Settings>;
  /** App to highlight; the picture then shows the apps screen. */
  appKey?: string;
  /** Plays the entrance animation. */
  isAnimated?: boolean;
}

const WIDTH = 840;
const HEIGHT = 472;

const canvas = h('canvas') as HTMLCanvasElement;
canvas.width = WIDTH;
canvas.height = HEIGHT;
// Never with willReadFrequently: then the processor draws it, and the whole layer is painted again each time.
const context = canvas.getContext('2d');
const frame = h('div.preview-frame', canvas);
byId('preview').append(frame);

let shown: PreviewOptions = {};
let redrawTimer = 0;

export function renderPreview(options: PreviewOptions): void {
  shown = options;
  const { patch = {}, appKey, isAnimated = false } = options;
  if (!context) return;
  withSettings(patch, () => {
    const { thumbnail } = currentWallpaper();
    if (frame.dataset.wallpaper !== thumbnail) {
      frame.dataset.wallpaper = thumbnail;
      frame.style.background = thumbnail;
    }
    loadClockFont(redraw);
    drawSketch(context, { screen: appKey ? 'apps' : 'main', appKey, onLoad: redraw });
    // For the tests, which cannot read a picture.
    const { theme, clockStyle, weatherStyle } = settings;
    Object.assign(canvas.dataset, { theme, clock: clockStyle, weather: weatherStyle });
  });
  if (isAnimated)
    canvas.animate([{ opacity: 0, transform: 'translateY(24px)' }, {}], { duration: 380, easing: 'ease-out' });
}

/** Pictures often arrive together: one more drawing for all of them. */
function redraw(): void {
  clearTimeout(redrawTimer);
  redrawTimer = window.setTimeout(() => renderPreview({ ...shown, isAnimated: false }), 60);
}
