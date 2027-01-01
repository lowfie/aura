import { byId, h, type Child } from '../core/dom';
import { focusable, focused, focusKey, focusMoved } from '../core/focus';
import { barClock, updateClocks } from '../features/clock';
import { visibleInputs } from '../features/devices';
import { t } from '../i18n';
import { network } from '../platform/network';
import { settings } from '../state/settings';
import { icon, type IconName } from '../ui/icons';
import type { Screen } from './screens';

export const topBar = byId('bar');

/** Focus keys of the buttons that are not tabs. */
export const BAR_BUTTONS = { inputs: 'bar:inputs', network: 'bar:network', tvSettings: 'bar:tv-settings' } as const;
export const tabKey = (screen: Screen): string => `tab:${screen}`;
export const screenOfTab = (key: string): Screen | null =>
  key.startsWith('tab:') ? (key.slice('tab:'.length) as Screen) : null;

let shownContent = '';

export function renderTopBar(active: Screen): void {
  const next = topBarContent(active);
  const content = contentKey(next);
  if (content === shownContent) return updateClocks(topBar);
  shownContent = content;
  const positions = thumbs().map((thumb) => thumb.style.cssText);
  topBar.replaceChildren(...next);
  // The new thumbs start where the old ones were, so that they go on sliding.
  thumbs().forEach((thumb, i) => {
    thumb.style.cssText = positions[i] ?? '';
    void thumb.offsetWidth;
  });
  placeThumbs();
}

/** The clock ticks on its own and is no reason to build the bar again. */
const contentKey = (content: HTMLElement[]) =>
  content.map((part) => (part.matches('.bar-clock') ? '' : part.outerHTML)).join('');

const thumbs = () => Array.from(topBar.querySelectorAll<HTMLElement>('.tab-thumb'));

/** Slides the light patch of each group under its highlighted button, or else under the active tab. */
function placeThumbs(): void {
  for (const thumb of thumbs()) {
    const group = thumb.parentElement;
    const target = group?.querySelector<HTMLElement>('.tab.focus') ?? group?.querySelector<HTMLElement>('.tab.active');
    thumb.classList.toggle('on', !!target);
    thumb.classList.toggle('bright', target?.classList.contains('focus') ?? false);
    if (!target) continue;
    // Coming from nowhere it appears in place instead of flying in.
    const isNew = !thumb.style.width;
    if (isNew) thumb.style.transition = 'none';
    thumb.style.width = `${target.offsetWidth}px`;
    thumb.style.transform = `translate3d(${target.offsetLeft}px, 0, 0)`;
    if (isNew) {
      void thumb.offsetWidth;
      thumb.style.transition = '';
    }
  }
}

let wasInBar = false;
focusMoved.on(() => {
  const isInBar = topBar.contains(focused());
  if (isInBar || wasInBar) placeThumbs();
  wasInBar = isInBar;
});

/** Moves the active mark without a redraw, so that the tabs can animate. */
export function markActiveTab(active: Screen): void {
  topBar.querySelectorAll<HTMLElement>('.tab').forEach((tab) => {
    tab.classList.toggle('active', focusKey(tab) === tabKey(active));
  });
  shownContent = contentKey(topBarContent(active));
  placeThumbs();
}

/** The bar with one tab active. */
function topBarContent(active: Screen): HTMLElement[] {
  const tab = (screen: Screen, content: Child) =>
    h(screen === active ? 'div.tab.active' : 'div.tab', focusable(tabKey(screen), 'bar'), content);
  const button = (key: string, ...content: Child[]) => h('div.tab', focusable(key, 'bar'), ...content);
  const hasInputs = settings.inputs && visibleInputs().length > 0;
  return [
    h('div.tabs', h('i.tab-thumb'), tab('main', t('tabMain')), tab('apps', t('tabApps'))),
    barClock(),
    h(
      'div.tabs',
      h('i.tab-thumb'),
      hasInputs && button(BAR_BUTTONS.inputs, icon('hdmi'), h('span', 'HDMI')),
      button(BAR_BUTTONS.network, icon(networkIcon())),
      button(BAR_BUTTONS.tvSettings, icon('tv')),
      tab('settings', icon('gear')),
    ),
  ];
}

function networkIcon(): IconName {
  const { kind, online } = network();
  return kind === 'none' || !online ? 'offline' : kind;
}
