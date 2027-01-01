/** What OK, a long press and Back do. Shared by the remote and the pointer. */
import { byId } from '../core/dom';
import { findFocusable, focused, focusKey, type Means } from '../core/focus';
import { visibleInputs } from '../features/devices';
import { askToBecomeHome } from '../features/homeRequest';
import { launch, openTvSettings } from '../features/launch';
import { cancelMoving, movingKey, stopMoving } from '../features/tiles/mover';
import { tileMenu } from '../features/tiles/tileMenu';
import { growFrom, weatherPage } from '../features/weather/page';
import { WEATHER_KEY } from '../features/weather/widget';
import { t } from '../i18n';
import { tv } from '../platform/homeChooser';
import { network } from '../platform/network';
import { NOTICE_KEY } from '../screens/mainScreen';
import { currentScreen, paintAhead, screenElement } from '../screens/screens';
import { activateSetting, leavePane, prepareCategory } from '../screens/settings';
import { BAR_BUTTONS, screenOfTab } from '../screens/topBar';
import { closeMenu, isMenuOpen, menuEntryOf, openMenu, openPage, type Menu } from '../ui/menu';
import { goTo, goToStart, land, leaveStart, step } from './navigator';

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
  const input = tv.inputs.find((item) => item.key === key);
  const app = tv.apps.find((item) => item.key === key);
  if (input) void launch(input);
  else if (app) void launch(app, element);
}

/** A long press: the menu of an app. False where there is none. */
export function openContextMenu(): boolean {
  const tile = focused();
  const app = tile && tv.apps.find((item) => item.key === focusKey(tile));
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
  // The main screen is the root: there Back goes between the first tile and the top bar.
  else if (!leaveStart()) goToStart();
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
  leaveMenu();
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

function openWeather(): void {
  const page = weatherPage();
  if (!page) return;
  const widget = () => findFocusable(screenElement('main'), WEATHER_KEY);
  menuOpener = WEATHER_KEY;
  const live = byId('live');
  live.classList.add('behind');
  openPage(
    page,
    [
      { label: t('close'), run: () => {} },
      // The window needs a moment to close: both movements at once would be too much for the TV.
      { label: t('weatherSettings'), run: () => setTimeout(goTo, CLOSING_MS, 'settings', { category: 'catWeather' }) },
    ],
    () => {
      live.classList.remove('behind');
      growFrom(page, widget(), true);
    },
  );
  growFrom(page, widget());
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
