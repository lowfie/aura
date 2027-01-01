/** Puts the parts together: state changes redraw the screens, timers and TV events refresh the state. */
import { wait } from '../core/async';
import { checkSaved } from '../core/storage';
import { tickClocks, updateClocks } from '../features/clock';
import { applyHoliday, listenToPlay } from '../features/holidays/decorations';
import { currentHoliday } from '../features/holidays/calendar';
import { endLaunch, leaving } from '../features/launch';
import { bringTilesIn } from '../features/tiles/entrance';
import { movingChanged, movingKey } from '../features/tiles/mover';
import { slideTiles } from '../features/tiles/slide';
import { markRunningTiles, refreshTileArt } from '../features/tiles/tile';
import { applyWallpaper, rotateWallpaper, setCovered } from '../features/wallpaper/player';
import { forecastChanged, refreshForecast } from '../features/weather/forecast';
import { appIconLoaded, loadAppIcons } from '../platform/appIcons';
import { askForHomeKey } from '../platform/homeButton';
import { refreshTv, runningChanged, tv, tvChanged } from '../platform/homeChooser';
import { network, networkChanged, refreshNetwork } from '../platform/network';
import { currentScreen, screenElement } from '../screens/screens';
import { updateSettings } from '../screens/settings';
import { paneChanged } from '../screens/settings/controls';
import { renderTopBar } from '../screens/topBar';
import { initFavorites, layoutChanged } from '../state/layout';
import { paceChanged } from '../state/motion';
import { settings, settingsChanged } from '../state/settings';
import { hideToast } from '../ui/toast';
import { goHome } from './actions';
import { coverScreen, isCovered, showWallpaperOnCover, uncoverScreen } from './cover';
import { applyThemes, drawScreens } from './drawing';
import { updateLight } from './light';
import { keepFocus, land } from './navigator';
import { listenToPointer } from './pointer';
import { prepareScreens, stopPreparing } from './prepare';
import { listenToRemote } from './remote';
import { fitStage } from './stage';

const SECOND = 1000;
const NETWORK_INTERVAL = 30 * SECOND;
/** The launcher shows itself after this long even if the TV has not told its apps. */
const START_LIMIT_MS = 3000;
/**
 * Opened with Home, the launcher is first shown and then told of it (webOSRelaunch), and with that the TV has
 * everything painted once more. So the painting waits for it, and no longer than this if it was opened otherwise.
 */
const RELAUNCH_MS = 200;
const SLOW_INTERVAL = 10 * 60 * SECOND;

export function startApp(): void {
  askForHomeKey();
  coverScreen();
  fitStage();
  addEventListener('resize', fitStage);
  listenToRemote();
  listenToPointer();
  connectState();
  listenToPlay();
  connectTvEvents();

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

let shownHoliday = currentHoliday();

/** Draws everything from the current state. Only what differs is touched, so it can run on any change. */
function render(): void {
  // Even the same language would make the browser style and paint the whole page again.
  if (document.documentElement.lang !== settings.lang) document.documentElement.lang = settings.lang;
  applyThemes();
  shownHoliday = currentHoliday();
  void applyWallpaper();
  keepFocus(() => {
    renderTopBar(currentScreen());
    drawScreens();
    updateSettings();
  });
  applyHoliday(); // looks at the screens, so it comes last
  updateLight();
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

function connectState(): void {
  settingsChanged.on(() => {
    render();
    void refreshForecast(); // the city or units may be different
  });
  paceChanged.on(render);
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
    askForHomeKey();
    fillFavorites();
    requestRender();
    void loadAppIcons(tv.apps).then(() => tv.ready && announceFirstPicture());
  });
  runningChanged.on(markRunningTiles);
  appIconLoaded.on((key) => {
    tv.apps.filter((app) => app.key === key).forEach(refreshTileArt);
    updateLight();
  });
}

/**
 * Shows the launcher, at the start and on every return. Everything else waits for the tiles to arrive,
 * or they would stutter. False when the launcher was covered before that.
 */
async function open(ready?: Promise<unknown>): Promise<boolean> {
  stopPreparing(); // what is left from the last time would come in between
  if (!(await uncoverScreen(ready))) return false;
  if (currentScreen() !== 'settings') await bringTilesIn(screenElement());
  if (isCovered()) return false;
  prepareScreens();
  return true;
}

/** What is known from before is shown first; news from the TV would mean drawing again in the middle of it. */
async function openAgain(ready?: Promise<unknown>): Promise<void> {
  if (await open(ready)) refreshData();
}

function connectTvEvents(): void {
  // Home was pressed in another app, or the TV opens Aura once more.
  document.addEventListener('webOSRelaunch', () => {
    endLaunch();
    goHome();
    if (isStarted && isCovered()) void openAgain();
    else refreshData();
  });
  // Emptied before the app comes: once out of view the launcher cannot, and would first paint its old picture on return.
  leaving.on((isLeaving) => (isLeaving ? coverScreen() : void open()));
  document.addEventListener('visibilitychange', () => {
    setCovered(document.hidden);
    if (document.hidden) return coverScreen();
    endLaunch();
    updateClocks(document);
    followCalendar();
    showWallpaperOnCover();
    void openAgain(wait(RELAUNCH_MS));
  });
  addEventListener('online', () => void refreshNetwork());
  addEventListener('offline', () => void refreshNetwork());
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
