/** The apps that run in the background, to go back to one or to close it. HDMI and other inputs are not among them. */
import { h } from '../core/dom';
import { t } from '../i18n';
import { closeApp } from '../platform/commands';
import { cameToFront, tv, type AppItem } from '../platform/homeChooser';
import { icon } from '../ui/icons';
import { menuButton } from '../ui/menu';
import { toast } from '../ui/toast';
import { tileArt } from './tiles/tile';

/** An input too, though the TV lists it with the apps. The TV always keeps it ready. */
const LIVE_TV = 'com.webos.app.livetv';

/** The cards share the width of the screen; few of them do not grow beyond this. */
const ROW_WIDTH = 1740;
const MAX_CARD_WIDTH = 319;
const GAP = 36;

/** What was in front, the last one first. The TV lists the running apps in an order of its own. */
let lastUsed: string[] = [];
cameToFront.on((id) => (lastUsed = [id, ...lastUsed.filter((used) => used !== id)]));

/** The one used last comes first, and those not used since the start of Aura come last. */
export function runningApps(): AppItem[] {
  const place = ({ id }: AppItem) => (lastUsed.includes(id) ? lastUsed.indexOf(id) : lastUsed.length);
  return tv.apps
    .filter((app) => tv.running.has(app.id) && !app.isBookmark && app.id !== LIVE_TV)
    .sort((a, b) => place(a) - place(b));
}

export async function closeRunningApp(app: AppItem): Promise<void> {
  if (!(await closeApp(app.id))) toast(`${t('failed')}: ${app.title}`);
}

/**
 * A row of cards; `isAgain` when one of them has just been closed.
 * Its buttons: one for each card, then one to close each, then one to close them all.
 */
export function runningWindow(apps: AppItem[], isAgain: boolean): HTMLElement {
  const card = (app: AppItem, i: number) =>
    h(
      'div.running-app',
      h('div.tile', menuButton(i), h('div.tile-card', tileArt(app)), h('div.tile-name', app.title)),
      h('div.running-close', menuButton(apps.length + i), icon('close')),
    );
  const width = Math.min(MAX_CARD_WIDTH, Math.floor((ROW_WIDTH + GAP) / apps.length - GAP));
  return h(
    isAgain ? 'div.running-apps.again' : 'div.running-apps',
    { style: `--tile-width: ${width}px` },
    h('h2', t('runningApps')),
    h('div.running-row', ...apps.map(card)),
    h('div.pill', menuButton(apps.length * 2), t('closeAll')),
  );
}
