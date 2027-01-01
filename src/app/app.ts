/** Puts the parts together: state changes redraw the screens, timers and TV events refresh the state. */
import { byId } from '../core/dom';
import { focusMoved } from '../core/focus';
import { checkSaved } from '../core/storage';
import { tickClocks, updateClocks } from '../features/clock';
import { applyHoliday, listenToPlay, prepareHoliday, setHolidayPaused } from '../features/holidays/decorations';
import { currentHoliday } from '../features/holidays/calendar';
import { endLaunch, leaving } from '../features/launch';
import { bringTilesIn } from '../features/tiles/entrance';
import { movingChanged, movingKey, stopMoving } from '../features/tiles/mover';
import { slideTiles } from '../features/tiles/slide';
import { refreshTileArt } from '../features/tiles/tile';
import { applyWallpaper, rotateWallpaper, setCovered } from '../features/wallpaper/player';
import { paintShade } from '../features/wallpaper/shade';
import { forecastChanged, refreshForecast } from '../features/weather/forecast';
import { appIconLoaded, loadAppIcons } from '../platform/appIcons';
import { refreshTv, tv, tvChanged } from '../platform/homeChooser';
import { network, networkChanged, refreshNetwork } from '../platform/network';
import { currentScreen, PAINTED_AHEAD, paintAhead, PAINTING_MS, screenElement, wakeScreens } from '../screens/screens';
import { prepareSettings, renderSettings } from '../screens/settings';
import { paneChanged } from '../screens/settings/controls';
import { renderTopBar } from '../screens/topBar';
import { initFavorites, layoutChanged } from '../state/layout';
import { settings, settingsChanged } from '../state/settings';
import { closeMenu } from '../ui/menu';
import { hideToast } from '../ui/toast';
import { coverScreen, isCovered, uncoverScreen } from './cover';
import { applyThemes, drawScreens } from './drawing';
import { forgetPositions, goToStart, keepFocus, land } from './navigator';
import { listenToPointer } from './pointer';
import { listenToRemote } from './remote';
import { fitStage } from './stage';

const SECOND = 1000;
const NETWORK_INTERVAL = 30 * SECOND;
/** The last press was this long ago. */
const QUIET_MS = 2500;
/** The launcher shows itself after this long even if the TV has not told its apps. */
const START_LIMIT_MS = 3000;
/** The snow does not wait longer than this for somebody who goes on pressing. */
const HOLIDAY_LIMIT_MS = 8000;
/**
 * Opened with Home, the launcher is first shown and then told of it (webOSRelaunch), and with that the TV has
 * everything painted once more. So the painting waits for it, and no longer than this if it was opened otherwise.
 */
const RELAUNCH_MS = 200;
const SLOW_INTERVAL = 10 * 60 * SECOND;

export function startApp(): void {
  coverScreen();
  fitStage();
  addEventListener('resize', fitStage);
  listenToRemote();
  listenToPointer();
  connectState();
  listenToPlay();
  connectTvEvents();
  focusMoved.on(() => (lastMove = performance.now()));

  render();
  rotateWallpaper();
  refreshData();
  void checkSaved().then(() => {
    isSavedChecked = true;
    fillFavorites();
  });
  startTimers();
  void open(Promise.race([firstPicture, wait(START_LIMIT_MS)]));
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The apps of the TV are there, with their icons. */
let announceFirstPicture: () => void;
const firstPicture = new Promise<void>((resolve) => (announceFirstPicture = resolve));
let isStarted = false;
void firstPicture.then(() => (isStarted = true));

let isSavedChecked = false;

/** Only once it is certain that the user has not chosen any yet. */
function fillFavorites(): void {
  if (isSavedChecked) initFavorites(tv.apps, settings.columns);
}

/** The screens that are not open. */
const PAINTING = PAINTED_AHEAD.map((screen) => () => paintAhead(screen));
let lastMove = -Infinity;
let quietTimer = 0;

/** Does things one by one that take the TV a moment, while nothing is moving. Replaces what was still to do. */
function whenQuiet(steps: (() => void)[]): void {
  clearInterval(quietTimer);
  quietTimer = window.setInterval(() => {
    if (document.hidden || performance.now() - lastMove < QUIET_MS) return;
    steps.shift()?.();
    if (!steps.length) clearInterval(quietTimer);
  }, PAINTING_MS + 100);
}

const shade = byId('live').querySelector<HTMLCanvasElement>('.shade')!;
let shownHoliday = currentHoliday();

/** Draws everything from the current state. Only what differs is touched, so it can run on any change. */
function render(): void {
  // Even the same language would make the browser style and paint the whole page again.
  if (document.documentElement.lang !== settings.lang) document.documentElement.lang = settings.lang;
  applyThemes();
  shownHoliday = currentHoliday();
  paintShade(shade);
  void applyWallpaper();
  keepFocus(() => {
    renderTopBar(currentScreen());
    drawScreens();
    if (currentScreen() === 'settings' && !isTyping()) renderSettings();
  });
  applyHoliday(); // looks at the screens, so it comes last
}

let isRenderRequested = false;

/** For news from outside, which often come several at once: one redraw for all, and none while out of view. */
function requestRender(): void {
  if (isRenderRequested) return;
  isRenderRequested = true;
  requestAnimationFrame(() => {
    isRenderRequested = false;
    render();
  });
}

/** A redraw would throw away the text being typed. */
const isTyping = () => document.activeElement instanceof HTMLInputElement;

function connectState(): void {
  settingsChanged.on(() => {
    render();
    void refreshForecast(); // the city or units may be different
  });
  layoutChanged.on(() => slideTiles(screenElement(), render));
  movingChanged.on(() => {
    if (!movingKey()) hideToast(); // the hint about moving
    render();
  });
  networkChanged.on(() => {
    requestRender();
    if (network().online) void refreshForecast(); // right after start the TV is often still offline
  });
  forecastChanged.on(requestRender);
  paneChanged.on((key) => {
    render();
    if (key) land(key);
  });
  tvChanged.on(() => {
    fillFavorites();
    requestRender();
    void loadAppIcons(tv.apps).then(() => tv.ready && announceFirstPicture());
  });
  appIconLoaded.on((key) => tv.apps.filter((app) => app.key === key).forEach(refreshTileArt));
}

/** Shows the launcher, at the start and on every return. */
async function open(ready?: Promise<unknown>): Promise<void> {
  if (!(await uncoverScreen(ready))) return;
  if (currentScreen() !== 'settings') bringTilesIn(screenElement());
  prepareScreens();
}

function connectTvEvents(): void {
  // Home was pressed while Aura is already open.
  document.addEventListener('webOSRelaunch', () => {
    endLaunch();
    closeMenu();
    stopMoving();
    forgetPositions();
    goToStart();
    refreshData();
    if (isStarted && isCovered()) void open();
  });
  // Emptied before the app comes: once out of view the launcher cannot, and would first paint its old picture on return.
  leaving.on((isLeaving) => (isLeaving ? coverScreen() : void open()));
  document.addEventListener('visibilitychange', () => {
    setCovered(document.hidden);
    if (document.hidden) return coverScreen();
    endLaunch();
    updateClocks(document);
    followCalendar();
    refreshData();
    void open(wait(RELAUNCH_MS));
  });
  addEventListener('online', () => void refreshNetwork());
  addEventListener('offline', () => void refreshNetwork());
}

/**
 * Makes ready what is not open yet: after a while in the background all that was painted is gone.
 * It takes the TV a moment each time, which nobody sees as long as nothing moves. So the snow and
 * the lights begin only after it.
 */
function prepareScreens(): void {
  lastMove = -Infinity; // the focus that was just put in place is not a press
  whenQuiet([
    prepareHoliday,
    () => {
      prepareSettings();
      applyHoliday(); // the snow on them is a layer of its own, and a new layer means painting again
    },
    ...PAINTING,
    () => {
      wakeScreens();
      startHoliday();
    },
  ]);
  clearTimeout(holidayTimer);
  holidayTimer = window.setTimeout(startHoliday, HOLIDAY_LIMIT_MS);
}

let holidayTimer = 0;

function startHoliday(): void {
  clearTimeout(holidayTimer);
  if (!document.hidden) setHolidayPaused(false);
}

function refreshData(): void {
  void refreshTv();
  void refreshNetwork();
  void refreshForecast();
}

function startTimers(): void {
  setInterval(() => {
    if (!document.hidden) tickClocks();
  }, SECOND);
  setInterval(() => {
    if (!document.hidden) void refreshNetwork();
  }, NETWORK_INTERVAL);
  setInterval(() => {
    if (document.hidden) return; // the same happens on return
    void refreshForecast();
    followCalendar();
  }, SLOW_INTERVAL);
}

/** What changes with the date: the wallpaper, and holidays that begin or end. */
function followCalendar(): void {
  rotateWallpaper();
  if (currentHoliday() !== shownHoliday) render();
}
