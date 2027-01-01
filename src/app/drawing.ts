/** Draws the screens. The main and apps screens wait while the settings cover them. */
import { byId } from '../core/dom';
import { applyHoliday } from '../features/holidays/decorations';
import { applyScreenTheme, applyTheme } from '../features/theme';
import { markRunningTiles } from '../features/tiles/tile';
import { renderAppsScreen } from '../screens/appsScreen';
import { renderMainScreen } from '../screens/mainScreen';
import { currentScreen, screenElement } from '../screens/screens';
import { motion } from '../state/motion';

const live = byId('live');
const alwaysVisible = [byId('bar'), byId('overlays'), live.querySelector<HTMLElement>('.veil')!];

let isStale = false;

/** The theme of the parts that can be seen now. */
export function applyThemes(): void {
  live.dataset.motion = motion();
  [...alwaysVisible, screenElement('settings')].forEach(applyTheme);
}

export function drawScreens(): void {
  isStale = currentScreen() === 'settings';
  if (!isStale) drawNow();
}

/** To be called before the settings slide away. */
export function drawStaleScreens(): void {
  if (!isStale) return;
  isStale = false;
  drawNow();
  applyHoliday(); // puts the snow on the new tiles
}

function drawNow(): void {
  applyScreenTheme(screenElement('main'));
  applyScreenTheme(screenElement('apps'));
  renderMainScreen();
  renderAppsScreen();
  markRunningTiles();
}
