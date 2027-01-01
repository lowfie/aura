import { wait } from '../core/async';
import { createSignal } from '../core/signal';
import { t } from '../i18n';
import { launchApp, TV_SETTINGS_APP } from '../platform/commands';
import { isDemo } from '../platform/demo';
import { cameToFront } from '../platform/homeChooser';
import { isMoving } from '../state/motion';
import { toast } from '../ui/toast';
import { setCovered } from './wallpaper/player';

interface Target {
  id: string;
  title: string;
  params?: object;
}

const ZOOM_MS = 260;
/** If no app has covered the launcher by then, it comes back. */
const RETURN_MS = 1200;
/** The TV answers at once or not at all; the screen must not stay dark. */
const ANSWER_MS = 8000;
/** True when an app is about to cover the launcher, false when none has come. */
export const leaving = createSignal<boolean>();

let returnTimer = 0;
let isLaunching = false;
/** Changes when a launch ends, so that a late answer can be recognised. */
let launchId = 0;

/**
 * Opens an app or input. The tile, when given, grows while the screen darkens. Only then the TV is asked:
 * an app that is still running comes at once, and would cut off both the movement and the emptying of the
 * screen (see `leaving`), without which the way back takes twice as long.
 */
export async function launch(target: Target, tile?: HTMLElement): Promise<void> {
  if (isLaunching) return;
  isLaunching = true;
  const id = ++launchId;
  tile?.classList.add('zoom');
  document.body.classList.add('launching');
  if (isMoving()) await wait(ZOOM_MS);
  if (id !== launchId) return; // the user has come back meanwhile
  setCovered(true);
  leaving.emit(true);
  const accepted = await Promise.race([launchApp(target.id, target.params), wait(ANSWER_MS).then(() => false)]);
  if (id !== launchId) return;

  if (accepted) cameToFront.emit(target.id);
  if (!accepted) toast(`${t('launchFailed')}: ${target.title}`);
  else if (isDemo) toast(`${t('demoLaunch')} «${target.title}»`);
  clearTimeout(returnTimer);
  returnTimer = window.setTimeout(stay, accepted ? RETURN_MS : 0);
}

/** No app has come. */
function stay(): void {
  endLaunch();
  if (!document.hidden) leaving.emit(false);
}

export function endLaunch(): void {
  isLaunching = false;
  launchId++;
  clearTimeout(returnTimer); // or it would cut the next launch short
  document.body.classList.remove('launching');
  document.querySelector('.tile.zoom')?.classList.remove('zoom');
  if (!document.hidden) setCovered(false);
}

export const openTvSettings = (): Promise<void> => launch({ id: TV_SETTINGS_APP, title: t('tvSettings') });
