import { h } from '../core/dom';
import { focusable } from '../core/focus';
import { clockWidget } from '../features/clock';
import { devicesWidget } from '../features/devices';
import { mountFigures } from '../features/holidays/actors';
import { tileList } from '../features/tiles/tile';
import { weatherWidget } from '../features/weather/widget';
import { t } from '../i18n';
import { tv } from '../platform/homeChooser';
import { favoriteApps } from '../state/layout';
import { settings } from '../state/settings';
import { icon } from '../ui/icons';
import { screenElement } from './screens';
import { replaceScroller, scrollerElement, scrollTo } from './scroller';

export const NOTICE_KEY = 'notice';
/** The highlighted row is kept above this line. */
const BOTTOM_LINE = 1020;

export function renderMainScreen(): void {
  const root = screenElement('main');
  replaceScroller(root, mainScreenContent());
  // A place of their own: they may be playing, and must not be part of what is compared.
  const slot = root.querySelector<HTMLElement>('.figures-slot');
  if (slot) mountFigures(slot);
}

/** Keeps the header in view for the first row; further rows of favorites scroll it away. */
export function revealOnMain(element: HTMLElement): void {
  const scroller = element.closest<HTMLElement>('.scroller');
  const dock = element.closest<HTMLElement>('.dock');
  // The tile is placed in the dock, the dock in the scroller.
  if (scroller) scrollTo(scroller, dock ? dock.offsetTop + element.offsetTop + element.offsetHeight - BOTTOM_LINE : 0);
}

function mainScreenContent(): HTMLElement {
  const favorites = favoriteApps(tv.apps);
  return scrollerElement(
    h('header', clockWidget(), h('div.widgets', devicesWidget(), weatherWidget())),
    h('div.notices', notice(), h('div.figures-slot')),
    h('section.dock', tileList(favorites)),
    h('p.drag-hint', favorites.length > 1 && !settings.hideHints && t('dragHint')),
  );
}

/** Offers the Home button, or help when there are no apps. Aura does not insist on Home Chooser: see the settings. */
function notice(): HTMLElement | null {
  const canBeHome = tv.ready && !tv.isHome && !tv.homeProblem;
  const text = tv.problem ? 'openHB' : canBeHome ? 'makeHome' : null;
  return text && h('div.pill', focusable(NOTICE_KEY, 'content'), icon('home'), h('span', t(text)));
}
