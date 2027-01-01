/**
 * Live data about the TV from Home Chooser: apps, inputs, running apps and whether Aura is the home screen.
 * API: https://github.com/webosbrew/home-chooser/blob/HEAD/docs/launcher-api.md
 */
import './vendor/homechooser.js';
import './demo';
import { createSignal } from '../core/signal';

export interface AppItem {
  /** Launch point id: one app can have several, for example browser bookmarks. */
  key: string;
  id: string;
  title: string;
  params?: object;
  color?: string;
  /** Path of the icon file; a new path means a new icon. */
  iconPath?: string;
  removable: boolean;
  isBookmark: boolean;
}

export interface InputItem {
  key: string;
  id: string;
  title: string;
  params: object;
  connected: boolean;
}

/** What stops Aura from working with the TV; each one is also a text key. */
export type Problem = 'noHC' | 'noRoot' | 'noPerm';

export const tv = {
  /** The first answer has arrived, good or bad. */
  ready: false,
  problem: null as Problem | null,
  isHome: false,
  apps: [] as AppItem[],
  inputs: [] as InputItem[],
  running: new Set<string>(),
};
export const tvChanged = createSignal();

const MIN_API_LEVEL = 2;
const RETRY_MS = 5000;
/** Inputs come from listInputs, so their apps are left out of the app list. */
const INPUT_APP = /^com\.webos\.app\.(hdmi\d|externalinput)/;

/** Checks the state of Home Chooser and subscribes to its lists. Safe to call again at any time. */
export async function refreshTv(): Promise<void> {
  try {
    const info = await HomeChooser.getInfo();
    tv.isHome = info.isSelectedHome;
    tv.problem = findProblem(info);
  } catch (error) {
    console.warn('Home Chooser', error);
    tv.isHome = false;
    tv.problem = 'noHC';
  }
  if (tv.problem) tv.ready = true;
  else subscribeToLists();
  announce();
}

let announced = '';

/** The TV repeats itself a lot; only real changes are worth a redraw. */
function announce(): void {
  const state = JSON.stringify({ ...tv, running: [...tv.running] });
  if (state === announced) return;
  announced = state;
  tvChanged.emit();
}

function findProblem(info: HomeChooser.GetInfoResult): Problem | null {
  if (!(info.apiVersion >= MIN_API_LEVEL)) return 'noHC';
  if (!info.root) return 'noRoot';
  if (!info.permitted) return 'noPerm';
  return null;
}

// ---- subscriptions ----

const active = new Set<string>();
let retryTimer = 0;

function subscribeToLists(): void {
  keepSubscribed('listLaunchPoints', (onEnd) =>
    HomeChooser.subscribe(
      'listLaunchPoints',
      null,
      ({ launchPoints }) => {
        tv.apps = launchPoints.filter(isOrdinaryApp).map(toAppItem);
        tv.ready = true;
        announce();
      },
      onEnd,
    ),
  );
  keepSubscribed('listInputs', (onEnd) =>
    HomeChooser.subscribe(
      'listInputs',
      null,
      ({ inputs }) => {
        tv.inputs = inputs.map(toInputItem);
        announce();
      },
      onEnd,
    ),
  );
  keepSubscribed('listRunning', (onEnd) =>
    HomeChooser.subscribe(
      'listRunning',
      null,
      ({ running }) => {
        tv.running = new Set(running.map((app) => app.id ?? ''));
        announce();
      },
      onEnd,
    ),
  );
}

/** Opens a subscription once; when it breaks, checks everything again a little later. */
function keepSubscribed(method: string, open: (onEnd: (error: HomeChooser.HomeChooserError) => void) => void): void {
  if (active.has(method)) return;
  active.add(method);
  open((error) => {
    console.warn(method, error.source, error.errorCode, error.errorText);
    active.delete(method);
    clearTimeout(retryTimer);
    retryTimer = window.setTimeout(() => void refreshTv(), RETRY_MS);
  });
}

type AppLaunchPoint = HomeChooser.LaunchPoint & { id: string };

const isOrdinaryApp = (point: HomeChooser.LaunchPoint): point is AppLaunchPoint =>
  !!point.id && point.id !== HomeChooser.ownAppId() && !INPUT_APP.test(point.id);

const toAppItem = (point: AppLaunchPoint): AppItem => ({
  key: point.launchPointId ?? point.id,
  id: point.id,
  title: point.title || point.id,
  params: point.params,
  color: point.iconColor || point.bgColor,
  iconPath: point.icon,
  removable: point.removable ?? false,
  isBookmark: point.lptype === 'bookmark',
});

const toInputItem = (input: HomeChooser.Input): InputItem => ({
  key: `input:${input.inputId}`,
  id: input.id,
  title: input.label || input.inputId,
  params: input.params,
  connected: input.connected ?? false,
});
