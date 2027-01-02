/** What OK, a long press and Back do. Shared by the remote and the pointer. */
import { byId } from '../core/dom';
import { findFocusable, focused, focusKey, type Means } from '../core/focus';
import { visibleInputs } from '../features/devices';
import { askToBecomeHome } from '../features/homeRequest';
import { launch, openTvSettings } from '../features/launch';
import { closeRunningApp, runningApps, runningWindow } from '../features/runningApps';
import { cancelMoving, movingKey, stopMoving } from '../features/tiles/mover';
import { tileMenu } from '../features/tiles/tileMenu';
import { growFrom, shrinkInto, weatherPage } from '../features/weather/page';
import { WEATHER_KEY } from '../features/weather/widget';
import { t } from '../i18n';
import { appByKey, inputByKey, type AppItem } from '../platform/homeChooser';
import { network } from '../platform/network';
import { NOTICE_KEY } from '../screens/mainScreen';
import { currentScreen, paintAhead, screenElement } from '../screens/screens';
import { activateSetting, leavePane, prepareCategory } from '../screens/settings';
import { BAR_BUTTONS, screenOfTab } from '../screens/topBar';
import { closeMenu, isMenuOpen, menuEntryOf, openMenu, openPage, openSheet, type Menu } from '../ui/menu';
import { forgetPositions, goTo, goToPrevious, goToStart, land, leaveStart, step } from './navigator';

const CLOSING_MS = 200;
/** All parts of the weather have come in. */
const WINDOW_READY_MS = 1500;

/** The element to highlight again when the menu closes. */
let menuOpener = '';

const BAR_ACTIONS: Record<string, () => void> = {
  [BAR_BUTTONS.inputs]: () => showMenu(inputsMenu(), BAR_BUTTONS.inputs),
  [BAR_BUTTONS.network]: () => showMenu(networkMenu(), BAR_BUTTONS.network),
  [BAR_BUTTONS.tvSettings]: () => void openTvSettings(),
};

/** OK or a click. */
export function activate(element: HTMLElement, by: Means = 'keys'): void {
  const key = focusKey(element);
  const tab = screenOfTab(key);
  if (isMenuOpen()) runMenuEntry(element);
  else if (movingKey()) stopMoving();
  else if (tab) goTo(tab);
  else if (BAR_ACTIONS[key]) BAR_ACTIONS[key]();
  else if (currentScreen() === 'settings') openSetting(element, by);
  else if (key === NOTICE_KEY) void askToBecomeHome();
  else if (key === WEATHER_KEY) openWeather();
  else launchByKey(key, element);
}

/** OK on a category leads into it. The pointer goes there by itself. */
function openSetting(element: HTMLElement, by: Means): void {
  activateSetting(element);
  if (by === 'keys' && element.dataset.zone === 'categories') step('right');
}

function launchByKey(key: string, element: HTMLElement): void {
  const input = inputByKey(key);
  const app = appByKey(key);
  if (input) void launch(input);
  else if (app) void launch(app, element);
}

/** A long press: the menu of an app. False where there is none. */
export function openContextMenu(): boolean {
  const tile = focused();
  const app = tile && appByKey(focusKey(tile));
  if (!app || isMenuOpen() || movingKey() || !tile.classList.contains('tile')) return false;
  showMenu(tileMenu(app, tile, currentTileList()), app.key);
  return true;
}

/** The order that moving a tile changes on the current screen. */
export const currentTileList = () => (currentScreen() === 'main' ? 'favorites' : 'order');

export function goBack(): void {
  if (isMenuOpen()) leaveMenu();
  else if (movingKey()) cancelMoving();
  else if (currentScreen() === 'settings' && leavePane()) return;
  else if (goToPrevious()) return;
  // The main screen is the root: there Back shows what is running, or else the start and the top bar.
  else if (!openRunning() && !leaveStart()) goToStart();
}

/** From anywhere to the start of the main screen. */
export function goHome(): void {
  if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
  closeMenu();
  stopMoving();
  forgetPositions();
  goToStart();
}

/** The window of the running apps. False when there are none. */
function openRunning(): boolean {
  menuOpener = focusKey(focused() ?? document.body);
  return showRunning();
}

/** `place` is the card to highlight, after the one before it has been closed. */
function showRunning(place = 0): boolean {
  const apps = runningApps();
  if (!apps.length) return false;
  const close = (app: AppItem, i: number) => {
    void closeRunningApp(app);
    if (!showRunning(i)) leaveMenu();
  };
  hideMain('running');
  openSheet(
    runningWindow(apps, isMenuOpen()),
    [
      ...apps.map((app) => ({ label: app.title, run: () => void launch(app) })),
      ...apps.map((app, i) => ({ label: t('close'), stays: true, run: () => close(app, i) })),
      { label: t('closeAll'), run: () => apps.forEach((app) => void closeRunningApp(app)) },
    ],
    () => hideMain('running', false),
    Math.min(place, apps.length - 1),
  );
  return true;
}

function showMenu(menu: Menu, opener: string): void {
  menuOpener = opener;
  openMenu(menu);
}

function leaveMenu(): void {
  closeMenu();
  land(menuOpener);
}

function runMenuEntry(element: HTMLElement): void {
  const entry = menuEntryOf(element);
  if (!entry?.stays) leaveMenu();
  entry?.run();
}

function inputsMenu(): Menu {
  const entries = visibleInputs().map((input) => ({
    label: input.title,
    isLive: input.connected,
    run: () => void launch(input),
  }));
  return { title: t('inputs'), entries };
}

/** The main screen gives way to a window of the full size: only the wallpaper and the snow remain behind it. */
function hideMain(window: 'running' | 'weather', isHidden = true): void {
  const live = byId('live');
  live.dataset.window = window; // the styles know how each of them comes and goes
  live.classList.toggle('behind', isHidden);
}

function openWeather(): void {
  const page = weatherPage();
  if (!page) return;
  const widget = () => findFocusable(screenElement('main'), WEATHER_KEY)?.getBoundingClientRect();
  const start = widget();
  menuOpener = WEATHER_KEY;
  hideMain('weather');
  openPage(
    page,
    [
      { label: t('close'), run: () => {} },
      // The window needs a moment to close: both movements at once would be too much for the TV.
      { label: t('weatherSettings'), run: () => setTimeout(goTo, CLOSING_MS, 'settings', { category: 'catWeather' }) },
    ],
    () => {
      hideMain('weather', false);
      shrinkInto(widget(), page);
    },
  );
  void growFrom(start, page);
  // The likely next step is made ready, so that it is only a slide.
  setTimeout(() => {
    if (!page.isConnected || !isMenuOpen()) return;
    prepareCategory('catWeather');
    paintAhead('settings');
  }, WINDOW_READY_MS);
}

function networkMenu(): Menu {
  const { kind, online, name, ip } = network();
  const entries = [{ label: t('tvSettings'), run: () => void openTvSettings() }];
  if (kind === 'none') return { title: t('noNet'), entries };
  const notes = [t(online ? 'online' : 'noInternet')];
  if (ip) notes.push(`IP ${ip}`);
  return { title: name ? `${t(kind)} · ${name}` : t(kind), notes, entries };
}
