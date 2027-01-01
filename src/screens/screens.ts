/** Three full screens side by side under one top bar. */
import { byId } from '../core/dom';

const SCREENS = ['main', 'apps', 'settings'] as const;
export type Screen = (typeof SCREENS)[number];

const live = byId('live');
const preview = byId('preview');
let current: Screen = 'main';

export const currentScreen = (): Screen => current;
export const screenElement = (screen: Screen = current): HTMLElement => byId(screen);

export const PAINTING_MS = 400;
/** The main screen is always painted. */
export const PAINTED_AHEAD = ['apps', 'settings', 'preview'] as const;
let paintingTimer = 0;

/**
 * Paints a screen before it is opened. The browser leaves alone what is out of view, and
 * the first slide would wait for it; so for a moment it lies in place, too transparent to be seen.
 */
export function paintAhead(screen: (typeof PAINTED_AHEAD)[number]): void {
  const { classList } = byId(screen);
  if (!classList.contains('after') && !classList.contains('before')) return; // it is open
  classList.remove('resting');
  classList.add('painting');
  paintingTimer = window.setTimeout(endPainting, PAINTING_MS);
}

/** Leaves the screens that are not open unpainted, so that the open one is ready sooner. */
export function restScreens(): void {
  for (const screen of PAINTED_AHEAD) {
    const isOpen = screen === current || (screen === 'preview' && current === 'settings');
    byId(screen).classList.toggle('resting', !isOpen);
  }
  screenElement('main').classList.toggle('resting', current !== 'main');
}

export const wakeScreens = (): void =>
  document.querySelectorAll('.screen.resting').forEach(({ classList }) => classList.remove('resting'));

function endPainting(): void {
  clearTimeout(paintingTimer);
  const painted = document.querySelectorAll<HTMLElement>('.screen.painting');
  painted.forEach(({ classList }) => classList.replace('painting', 'jump'));
  if (painted.length) void live.offsetWidth; // they are back at the side before they may slide again
  painted.forEach(({ classList }) => classList.remove('jump'));
}

/** Slides to a screen. Knows nothing about focus: see app/navigator.ts. */
export function showScreen(next: Screen): void {
  endPainting();
  wakeScreens();
  const last = current;
  current = next;
  const position = SCREENS.indexOf(next);
  SCREENS.forEach((screen, i) => {
    const { classList } = screenElement(screen);
    // A screen between the two only changes sides, and must not be seen flying across.
    classList.toggle('jump', screen !== last && screen !== next);
    classList.toggle('before', i < position);
    classList.toggle('after', i > position);
  });
  preview.classList.toggle('after', next !== 'settings');
  live.dataset.screen = next;
}
