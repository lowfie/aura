/** Moves the highlight and switches screens. The only place that knows how the screens are connected. */
import {
  enterLayer,
  findFocusable,
  focus,
  focused,
  focusKey,
  following,
  nearestInView,
  neighbour,
  oppositeEnd,
  type Direction,
  type Means,
} from '../core/focus';
import { currentStage, STAGE_HEIGHT } from '../core/screen';
import { moveBy, movingKey } from '../features/tiles/mover';
import { revealOnApps } from '../screens/appsScreen';
import { revealOnMain } from '../screens/mainScreen';
import { currentScreen, screenElement, showScreen, type Screen } from '../screens/screens';
import {
  chosenOption,
  closeSettings,
  defaultSettingsKey,
  forgetCategory,
  onSettingsFocus,
  openSettings,
  settleCategory,
  stepCategory,
  turnSetting,
} from '../screens/settings';
import type { Pane } from '../screens/settings/panes/pane';
import { markActiveTab, screenOfTab, tabKey, topBar } from '../screens/topBar';
import { isMenuOpen } from '../ui/menu';
import { drawStaleScreens } from './drawing';
import { watchSlide } from './pace';

/** A little longer than the slide in screens.css. */
const SLIDE_MS = 360;

/** Where the highlight was on each screen. */
const lastKey: Partial<Record<Screen, string>> = {};
/** The screens that led to the current one. Empty on the main screen, which is the root. */
let trail: Screen[] = [];
/** Until the user does something, the highlight follows the first tile. */
let isTouched = false;

export const markTouched = (): void => {
  isTouched = true;
};

/** Highlights an element of the current screen or the top bar; by default the one used last there. */
export function land(key: string | null = lastKey[currentScreen()] ?? null): void {
  const screen = currentScreen();
  const roots = [screenElement(), topBar];
  if (screen === 'settings') {
    enterLayer({ roots, onFocus: onSettingsFocus }, key ?? defaultSettingsKey());
    return;
  }
  const onFocus = (element: HTMLElement, by: Means) => {
    if (topBar.contains(element)) return;
    lastKey[screen] = focusKey(element);
    if (by === 'pointer') return;
    if (screen === 'main') revealOnMain(element);
    else revealOnApps(element);
  };
  enterLayer({ roots, onFocus }, key, '.tile');
}

interface GoOptions {
  stayOnTab?: boolean;
  /** Which settings to open; by default the ones seen last. */
  category?: Pane['title'];
}

/** Slides to a screen. The highlight moves there too, or stays on the tab. */
export function goTo(screen: Screen, { stayOnTab = false, category }: GoOptions = {}): void {
  if (screen === 'settings' && currentScreen() !== screen) openSettings(category);
  if (screen !== 'settings' && currentScreen() === 'settings') {
    drawStaleScreens();
    setTimeout(tidySettings, SLIDE_MS);
  }
  // Coming back from an app the TV also reports Home: nothing may be touched then that is in place already.
  if (screen !== currentScreen()) {
    // A screen that was there already has been gone back to, so Back never leads in circles.
    trail = trail.includes(screen) ? trail.slice(0, trail.indexOf(screen)) : [...trail, currentScreen()];
    showScreen(screen);
    watchSlide();
    markActiveTab(screen);
  }
  land(stayOnTab ? tabKey(screen) : undefined);
}

/** After the slide, unless the user has already come back. */
function tidySettings(): void {
  if (currentScreen() !== 'settings') closeSettings();
}

/** Back to the screen before this one, to the place that was highlighted there. False on the main screen. */
export function goToPrevious(): boolean {
  const previous = trail[trail.length - 1];
  if (previous) goTo(previous);
  return !!previous;
}

/** The main screen from the top, as after the Home button. */
export function goToStart(): void {
  delete lastKey.main;
  goTo('main');
}

/** From the first tile of the main screen to the top bar, past all the widgets. False from anywhere else. */
export function leaveStart(): boolean {
  if (currentScreen() !== 'main' || !focused() || focused() !== tilesNow()[0]) return false;
  land(tabKey('main'));
  return true;
}

export function forgetPositions(): void {
  delete lastKey.main;
  delete lastKey.apps;
  forgetCategory();
}

/** The highlight has to be below the top bar to be seen. */
const VIEW_TOP = 136;

/** After scrolling with the pointer the highlight may be out of view: then a key first brings it back to the pointer. */
export function returnHighlight(point: { x: number; y: number }): boolean {
  if (movingKey() || isMenuOpen()) return false;
  const from = focused();
  if (!from || topBar.contains(from)) return false;
  const { top, scale } = currentStage();
  const element = nearestInView({ top: top + VIEW_TOP * scale, bottom: top + STAGE_HEIGHT * scale }, point);
  if (element) focus(element);
  return !!element;
}

/**
 * One press of an arrow, crossing between the top bar and the screens at the edges.
 * `canLeave` is false for a held key and right after the pointer: the next screen takes a press of its own.
 */
export function step(direction: Direction, { canLeave = true } = {}): void {
  if (movingKey()) return moveBy(direction);
  const isInSettings = currentScreen() === 'settings' && !isMenuOpen();
  if (direction === 'right' && isInSettings) settleCategory();
  const from = focused();
  if (isInSettings && from?.matches('.stepper') && (direction === 'left' || direction === 'right')) {
    // To the left of the first value are the categories, but a held key stops there.
    if (turnSetting(from, direction === 'left' ? -1 : 1) || direction === 'right' || !canLeave) return;
  }
  const next = neighbour(direction) ?? (from && around(from, direction, canLeave));
  if (next) return stepOn(isInSettings && from ? chosenOption(from, next) : next);
  if (!from || isMenuOpen()) return;
  if (topBar.contains(from)) {
    if (direction === 'down') land();
  } else if (direction === 'up') {
    enterBar(from);
  } else if (!canLeave) {
    return;
  } else if (currentScreen() === 'main' && direction !== 'left') {
    goTo('apps');
  } else if (currentScreen() === 'apps' && direction === 'left') {
    goTo('main');
  }
}

function stepOn(element: HTMLElement): void {
  focus(element);
  // Tabs switch while the highlight passes over them; settings open with OK.
  const screen = screenOfTab(focusKey(element));
  if (screen && screen !== 'settings') goTo(screen, { stayOnTab: true });
}

/** Where an arrow leads from the end of a row or a list, if it goes on there. */
function around(from: HTMLElement, direction: Direction, canLeave: boolean): HTMLElement | null {
  const isSideways = direction === 'left' || direction === 'right';
  // A row of tiles goes on in the next one. To the left there is the main screen.
  if (from.matches('.tile')) return direction === 'right' ? following(direction, '.tile') : null;
  if (!canLeave) return null; // a held key stops at the end
  if (topBar.contains(from)) return isSideways ? oppositeEnd(direction, '.tab') : null;
  if (from.dataset.zone === 'menu') return isSideways ? null : oppositeEnd(direction, '.line');
  return null;
}

/** Up from a screen: to the button above, or to the tab of this screen, since other tabs would switch it. */
function enterBar(from: HTMLElement): void {
  const middle = (element: HTMLElement) => {
    const { left, width } = element.getBoundingClientRect();
    return left + width / 2;
  };
  const x = middle(from);
  const buttons = Array.from(topBar.querySelectorAll<HTMLElement>('[data-focus]'));
  const nearest = buttons.reduce((a, b) => (Math.abs(middle(b) - x) < Math.abs(middle(a) - x) ? b : a));
  const screen = screenOfTab(focusKey(nearest));
  const isOwn = currentScreen() !== 'settings' && (!screen || screen === 'settings');
  land(isOwn ? focusKey(nearest) : tabKey(currentScreen()));
}

const PAGE_ROWS = 3;

/** A page of apps or the next category of the settings, for lists that take many arrows. */
export function turnPage(direction: 'up' | 'down'): void {
  if (movingKey() || isMenuOpen()) return;
  if (currentScreen() === 'settings') return stepCategory(direction);
  if (currentScreen() === 'main') return direction === 'down' ? goTo('apps') : undefined;
  if (focused() && topBar.contains(focused())) return land();
  for (let i = 0; i < PAGE_ROWS; i++) {
    const next = neighbour(direction);
    if (!next) return;
    focus(next);
  }
}

/** Runs a redraw and puts the highlight back on the element with the same key. */
export function keepFocus(redraw: () => void): void {
  const before = focused();
  const wasInBar = !!before && topBar.contains(before);
  const place = before ? tilesNow().indexOf(before) : -1;
  redraw();
  if (isMenuOpen()) return;
  if (!before || !isTouched) return land(isTouched ? undefined : null);
  if (before.isConnected) return;

  const key = focusKey(before);
  const same = findFocusable(wasInBar ? topBar : screenElement(), key);
  if (same) return focus(same);
  // A tile that was hidden or removed: the highlight goes to the one that took its place.
  const heir = place < 0 ? null : (tilesNow()[place] ?? tilesNow()[tilesNow().length - 1]);
  if (heir) focus(heir);
  else land(wasInBar ? tabKey(currentScreen()) : null);
}

const tilesNow = () => Array.from(screenElement().querySelectorAll<HTMLElement>('.tile'));
