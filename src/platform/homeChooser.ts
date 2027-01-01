/**
 * Live data about the TV: apps, inputs, running apps and whether Aura is the home screen. Home Chooser reports
 * them with every change. Without it they are read through Homebrew Channel; only the Home button needs it then.
 * API: https://github.com/webosbrew/home-chooser/blob/HEAD/docs/launcher-api.md
 */
import './vendor/homechooser.js';
import './demo';
import { within } from '../core/async';
import { createSignal } from '../core/signal';
import { readInputs, readLaunchPoints, readRunning } from './homebrew';

export interface AppItem {
  /** Launch point id: one app can have several, for example browser bookmarks. */
  key: string;
  id: string;
  title: string;
  params?: object;
  color?: string;
  /** Path of the icon file; a new path means a new icon. */
  iconPath?: string;
  /** All sizes of the icon, largest first, when Aura reads the files itself. */
  iconFiles?: string[];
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

/** What is missing in Home Chooser for the Home button; each one is also a text key. */
type HomeProblem = 'noHC' | 'noRoot' | 'noPerm';
/** Neither Home Chooser nor Homebrew Channel tells which apps there are; also a text key. */
type Problem = 'noApps';

export const tv = {
  /** The first answer has arrived, good or bad. */
  ready: false,
  problem: null as Problem | null,
  homeProblem: null as HomeProblem | null,
  isHome: false,
  apps: [] as AppItem[],
  inputs: [] as InputItem[],
  running: new Set<string>(),
};
export const tvChanged = createSignal();
/** Only which apps run has changed. The TV starts and stops some by itself all the time. */
export const runningChanged = createSignal();

/** The id of an app or input that is in front now: told by Home Chooser, or opened by Aura itself. */
export const cameToFront = createSignal<string>();

export const appByKey = (key: string): AppItem | undefined => tv.apps.find((app) => app.key === key);
export const inputByKey = (key: string): InputItem | undefined => tv.inputs.find((input) => input.key === key);

const MIN_API_LEVEL = 2;
const RETRY_MS = 5000;
/** Without Home Chooser all works but the Home button: no hurry to ask for it again. */
const HOME_RETRY_MS = 60_000;
/** The client itself would wait for more than a minute. */
const ANSWER_LIMIT_MS = 6000;
/** Inputs come from listInputs, so their apps are left out of the app list. */
const INPUT_APP = /^com\.webos\.app\.(hdmi\d|externalinput)/;

/** Checks the state of Home Chooser and gets the lists, from it or without it. Safe to call again at any time. */
export async function refreshTv(): Promise<void> {
  clearTimeout(retryTimer);
  await checkHomeChooser();
  if (tv.homeProblem) await readLists();
  else {
    tv.problem = null;
    subscribeToLists();
  }
  announce();
}

async function checkHomeChooser(): Promise<void> {
  try {
    const info = await within(ANSWER_LIMIT_MS, HomeChooser.getInfo());
    tv.isHome = info.isSelectedHome;
    tv.homeProblem = findHomeProblem(info);
  } catch (error) {
    console.warn('Home Chooser', error);
    tv.isHome = false;
    tv.homeProblem = 'noHC';
  }
}

/** Reads everything once through Homebrew Channel. Only the apps are a must. */
async function readLists(): Promise<void> {
  const [apps, inputs, running] = await Promise.all([
    attempt('apps', readLaunchPoints()),
    attempt('inputs', readInputs()),
    attempt('running', readRunning()),
  ]);
  if (apps) setApps(apps, true);
  if (inputs) setInputs(inputs);
  if (running) setRunning(running);
  // Apps known from before, for example while Home Chooser is being updated, are better than none.
  tv.problem = apps || tv.apps.length ? null : 'noApps';
  tv.ready = true;
  retryLater(tv.problem ? RETRY_MS : HOME_RETRY_MS);
}

async function attempt<T>(name: string, call: Promise<T>): Promise<T | null> {
  try {
    return await within(ANSWER_LIMIT_MS, call);
  } catch (error) {
    console.warn('Homebrew Channel', name, error);
    return null;
  }
}

function setApps(points: HomeChooser.LaunchPoint[], withFiles = false): void {
  tv.apps = points.filter(isOrdinaryApp).map((point) => toAppItem(point, withFiles));
  tv.ready = true;
}

function setInputs(inputs: HomeChooser.Input[]): void {
  tv.inputs = inputs.map(toInputItem);
}

function setRunning(running: HomeChooser.RunningApp[]): void {
  tv.running = new Set(running.map((app) => app.id ?? ''));
}

/** What Aura has just done to an app; the TV itself tells of it only later. */
export function markRunning(id: string, isRunning: boolean): void {
  changed(() => (isRunning ? tv.running.add(id) : tv.running.delete(id)));
}

let announced = '';
let announcedRunning = '';

/** The TV repeats itself a lot; only real changes are worth a redraw. */
function announce(): void {
  const state = JSON.stringify({ ...tv, running: null });
  const running = tv.apps.filter((app) => tv.running.has(app.id)).map((app) => app.key);
  const isNews = state !== announced;
  const isOtherRunning = running.join() !== announcedRunning;
  announced = state;
  announcedRunning = running.join();
  if (isNews) tvChanged.emit();
  else if (isOtherRunning) runningChanged.emit();
}

function findHomeProblem(info: HomeChooser.GetInfoResult): HomeProblem | null {
  if (!(info.apiVersion >= MIN_API_LEVEL)) return 'noHC';
  if (!info.root) return 'noRoot';
  if (!info.permitted) return 'noPerm';
  return null;
}

// ---- subscriptions ----

const active = new Set<string>();
let retryTimer = 0;

/** Out of view there is no need: the return asks anyway. */
function retryLater(delay: number): void {
  clearTimeout(retryTimer);
  retryTimer = window.setTimeout(() => {
    if (!document.hidden) void refreshTv();
  }, delay);
}

function subscribeToLists(): void {
  keepSubscribed('listLaunchPoints', (onEnd) =>
    HomeChooser.subscribe('listLaunchPoints', null, ({ launchPoints }) => changed(() => setApps(launchPoints)), onEnd),
  );
  keepSubscribed('listInputs', (onEnd) =>
    HomeChooser.subscribe('listInputs', null, ({ inputs }) => changed(() => setInputs(inputs)), onEnd),
  );
  keepSubscribed('listRunning', (onEnd) =>
    HomeChooser.subscribe('listRunning', null, ({ running }) => changed(() => setRunning(running)), onEnd),
  );
  keepSubscribed('getForegroundApp', (onEnd) =>
    HomeChooser.subscribe('getForegroundApp', null, ({ appId }) => cameToFront.emit(appId), onEnd),
  );
}

function changed(change: () => unknown): void {
  change();
  announce();
}

/** Opens a subscription once; when it breaks, checks everything again a little later. */
function keepSubscribed(method: string, open: (onEnd: (error: HomeChooser.HomeChooserError) => void) => void): void {
  if (active.has(method)) return;
  active.add(method);
  open((error) => {
    console.warn(method, error.source, error.errorCode, error.errorText);
    active.delete(method);
    // It answers for itself but not for the apps: then Homebrew Channel has to help at once.
    if (method === 'listLaunchPoints' && !tv.ready) void readLists().then(announce);
    retryLater(RETRY_MS);
  });
}

type AppLaunchPoint = HomeChooser.LaunchPoint & { id: string };

const isOrdinaryApp = (point: HomeChooser.LaunchPoint): point is AppLaunchPoint =>
  !!point.id && point.id !== HomeChooser.ownAppId() && !INPUT_APP.test(point.id);

/** Files that Homebrew Channel can read: some icons have no path, or an address instead of one. */
function iconFiles({ extraLargeIcon, mediumLargeIcon, largeIcon, icon }: HomeChooser.LaunchPoint): string[] {
  const paths = [extraLargeIcon, mediumLargeIcon, largeIcon, icon].map((path) => path?.replace(/^file:\/\//, '') ?? '');
  return [...new Set(paths)].filter((path) => path.startsWith('/'));
}

const toAppItem = (point: AppLaunchPoint, withFiles: boolean): AppItem => ({
  key: point.launchPointId ?? point.id,
  id: point.id,
  title: point.title || point.id,
  params: point.params,
  color: point.iconColor || point.bgColor,
  iconPath: point.icon,
  iconFiles: withFiles ? iconFiles(point) : undefined,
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
