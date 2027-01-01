/** A small picture of the launcher beside the settings, with the highlighted option already in it. */
import { byId, canvasOf, h } from '../../core/dom';
import { focused, focusKey } from '../../core/focus';
import { currentWallpaper } from '../../features/wallpaper/catalog';
import { t } from '../../i18n';
import { settings, withSettings, type Settings } from '../../state/settings';
import { screenElement } from '../screens';
import { controlOf } from './controls';
import { appKeyOf } from './panes/apps';
import { drawSketch, loadClockFont } from './sketch';

interface PreviewOptions {
  /** Settings to show without applying them. */
  patch?: Partial<Settings>;
  /** App to highlight; the picture then shows the apps screen. */
  appKey?: string;
  /** Plays the entrance animation. */
  isAnimated?: boolean;
}

const WIDTH = 840;
const HEIGHT = 472;
/** The highlight arrives first, and quick presses of the arrows skip the preview. */
const DELAY_MS = 260;
/** Pictures often arrive together: one more drawing for all of them. */
const REDRAW_MS = 60;

const canvas = canvasOf(WIDTH, HEIGHT);
// Never with willReadFrequently: then the processor draws it, and the whole layer is painted again each time.
const context = canvas.getContext('2d');
const frame = h('div.preview-frame', canvas);
byId('preview').append(frame);

let shown: PreviewOptions = {};
/** What it shows; empty when it has to be drawn again. */
let shownKey = '';
let drawTimer = 0;
let redrawTimer = 0;
/** Until then the settings are still sliding in, and nothing is drawn. */
let heldUntil = 0;

/** Shows the highlighted option before it is applied: a moment later, and only when the picture would differ. */
export function refreshPreview(): void {
  const element = focused();
  const options = optionsOf(element ? focusKey(element) : '');
  refreshNote(options);
  clearTimeout(drawTimer);
  if (JSON.stringify(options) === shownKey) return;
  drawTimer = window.setTimeout(show, Math.max(DELAY_MS, heldUntil - performance.now()), options);
}

/** Draws it at once, out of view, as if this control were highlighted. */
export function preparePreview(key: string): void {
  const options = optionsOf(key);
  refreshNote(options);
  show(options);
}

export const forgetPreview = (): void => void (shownKey = '');
export const stopPreview = (): void => clearTimeout(drawTimer);
export const holdPreview = (ms: number): void => void (heldUntil = performance.now() + ms);

const optionsOf = (key: string): PreviewOptions => ({
  patch: controlOf(key)?.patch,
  appKey: appKeyOf(key),
  isAnimated: key === 'motion',
});

/** Says whether the picture shows what is, or what would be. */
function refreshNote({ patch = {} }: PreviewOptions): void {
  const note = screenElement('settings').querySelector('.preview-column p');
  if (!note) return;
  const isChange = (Object.keys(patch) as (keyof Settings)[]).some((name) => settings[name] !== patch[name]);
  note.textContent = t(isChange ? 'previewTry' : 'previewNow');
  note.classList.toggle('try', isChange);
}

function show(options: PreviewOptions): void {
  shownKey = JSON.stringify(options);
  draw(options);
}

function draw(options: PreviewOptions): void {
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

function redraw(): void {
  clearTimeout(redrawTimer);
  redrawTimer = window.setTimeout(() => draw({ ...shown, isAnimated: false }), REDRAW_MS);
}
