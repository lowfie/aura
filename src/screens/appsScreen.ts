import { h } from '../core/dom';
import { tileList } from '../features/tiles/tile';
import { t } from '../i18n';
import { tv } from '../platform/homeChooser';
import { orderedApps } from '../state/layout';
import { settings } from '../state/settings';
import { screenElement } from './screens';
import { replaceScroller, reveal, scrollerElement } from './scroller';

/** The highlighted row stays between these: below the title, and above a part of the next row. */
const LINES = { top: 290, bottom: 960 };

export const renderAppsScreen = (): void => replaceScroller(screenElement('apps'), appsScreenContent());

const appsScreenContent = (): HTMLElement =>
  scrollerElement(
    h('div.heading', h('h1', t('tabApps')), !settings.hideHints && h('p.hint', t('holdHint'))),
    tileList(orderedApps(tv.apps)),
  );

export function revealOnApps(tile: HTMLElement): void {
  const scroller = tile.closest<HTMLElement>('.scroller');
  if (scroller) reveal(scroller, tile, LINES);
}
