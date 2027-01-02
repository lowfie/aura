/** The settings screen: categories on the left, the open pane in the middle, the preview on the right. */
import { h } from '../../core/dom';
import { morph } from '../../core/morph';
import { findFocusable, focus, focusable, focused, focusKey, focusMoved, type Means } from '../../core/focus';
import { t } from '../../i18n';
import { GLIDE, isMoving } from '../../state/motion';
import { icon } from '../../ui/icons';
import { placeThumb } from '../../ui/thumb';
import { currentScreen, screenElement } from '../screens';
import { raise, reveal, scrollBy } from '../scroller';
import { controlOf, forgetControls } from './controls';
import { PANES } from './panes';
import type { Pane } from './panes/pane';
import { forgetPreview, holdPreview, preparePreview, refreshPreview, stopPreview } from './preview';
import { revealInStrip, turnStrip } from './strip';

/** A category opens when the highlight has arrived and stays: building a pane takes a frame or two. */
const CATEGORY_DELAY = 240;
/** The first one comes after the slide, which needs all the speed there is. */
const OPENING_MS = 360;

/** A highlighted control keeps this distance from the edges, so that the next one can be seen. */
const PANE_MARGIN = 170;
/** A field that is typed in goes up to here: the keyboard of the TV covers the lower half of the screen. */
const FIELD_TOP = 40;

const TURN_DISTANCE = 36;
const TURN_MS = 240;

const root = screenElement('settings');
let openPane: Pane = PANES[0];
/** The category to open the next time. */
let lastSeen = openPane.title;
let categoryTimer = 0;
let staleTimer = 0;
/** Something has changed while the settings were out of view. */
let isStale = true;

const categoryKey = (pane: Pane) => `category:${pane.title}`;
const paneBody = () => root.querySelector<HTMLElement>('.pane-body');

/**
 * Opens a category; by default the one that was open last. That one is ready, so that the slide begins at once;
 * what has changed meanwhile is drawn after it.
 */
export function openSettings(title: Pane['title'] = lastSeen): void {
  holdPreview(OPENING_MS);
  lastSeen = title;
  if (title !== openPane.title || !paneBody()) showPane(title);
  else if (isStale) staleTimer = window.setTimeout(renderSettings, OPENING_MS);
}

/** Builds a category that will probably be opened next, out of view. */
export function prepareCategory(title: Pane['title']): void {
  if (currentScreen() !== 'settings') showPane(title);
}

function showPane(title: Pane['title']): void {
  openPane.reset?.();
  const pane = PANES.find((candidate) => candidate.title === title) ?? PANES[0];
  if (pane === openPane) paneBody()?.style.removeProperty('transform');
  else paneBody()?.remove();
  openPane = pane;
  renderSettings();
}

/** The next time the settings start from the first category. */
export const forgetCategory = (): void => {
  clearTimeout(categoryTimer);
  lastSeen = PANES[0].title;
};

/** Builds the screen before it is needed, so that opening it is only a slide. */
export function prepareSettings(): void {
  if (currentScreen() === 'settings' || (!isStale && openPane.title === lastSeen)) return;
  showPane(lastSeen);
  preparePreview(categoryKey(openPane));
}

/** To be called when apps, inputs, settings or the weather have changed. Out of view it can wait. */
export function updateSettings(): void {
  forgetPreview();
  if (currentScreen() === 'settings') renderSettings();
  else isStale = true;
}

/** Brings the screen up to date. Only what differs is touched, so the highlight and the scroll position stay. */
function renderSettings(): void {
  isStale = false;
  const nav = h('nav', h('h1', t('settings')), ...PANES.map(categoryButton));
  const oldNav = root.querySelector('nav');
  if (oldNav) morph(oldNav, nav);
  else root.replaceChildren(h('div.sheet', h('i.nav-thumb'), nav, h('div.pane'), h('div.preview-column', h('p'))));

  placeNavThumb();

  const oldBody = paneBody();
  const body = paneContent();
  if (oldBody) {
    body.style.cssText = oldBody.style.cssText;
    const strips = oldBody.querySelectorAll<HTMLElement>('.strip');
    body
      .querySelectorAll<HTMLElement>('.strip')
      .forEach((strip, i) => (strip.style.cssText = strips[i]?.style.cssText ?? ''));
    morph(oldBody, body);
  } else {
    root.querySelector('.pane')?.replaceChildren(body);
  }
  if (currentScreen() === 'settings') refreshPreview();
}

function placeNavThumb(): void {
  const thumb = root.querySelector<HTMLElement>('.nav-thumb');
  if (thumb) placeThumb(thumb, root, '.category', currentScreen() === 'settings');
}

focusMoved.on(() => {
  if (currentScreen() === 'settings') placeNavThumb();
});

function categoryButton(pane: Pane): HTMLElement {
  const spec = pane === openPane ? 'div.category.active' : 'div.category';
  return h(spec, focusable(categoryKey(pane), 'categories'), icon(pane.icon), h('span', t(pane.title)));
}

function paneContent(): HTMLElement {
  forgetControls();
  return h('div.pane-body', h('h2', t(openPane.title)), ...openPane.content());
}

export const defaultSettingsKey = (): string => categoryKey(openPane);

export function activateSetting(element: HTMLElement): void {
  openCategory(element);
  controlOf(focusKey(element))?.activate(element);
  if (isTypedIn(element)) scrollPaneTo(element);
}

const isTypedIn = (element: HTMLElement) => element.contains(document.activeElement);

/** Back: from the pane to its category. False when already there. */
export function leavePane(): boolean {
  const category = findFocusable(root, categoryKey(openPane));
  if (focused()?.dataset.zone !== 'pane' || !category) return false;
  focus(category);
  return true;
}

/**
 * Reacts to the highlight: opens the category, scrolls to the control, refreshes the preview.
 * The pointer crosses categories on its way to the pane, so there they open with a click.
 */
export function onSettingsFocus(element: HTMLElement, by: Means = 'keys'): void {
  clearTimeout(categoryTimer);
  if (by === 'keys') {
    if (element.dataset.zone === 'pane') scrollPaneTo(element);
    else categoryTimer = window.setTimeout(() => openCategory(element), CATEGORY_DELAY);
  }
  refreshPreview();
}

/** Opens the highlighted category at once: an arrow is about to lead into its pane. */
export function settleCategory(): void {
  const element = focused();
  if (element) openCategory(element);
}

/** The category above or below, from anywhere in the settings. */
export function stepCategory(direction: 'up' | 'down'): void {
  const pane = PANES[PANES.indexOf(openPane) + (direction === 'up' ? -1 : 1)];
  const element = pane && findFocusable(root, categoryKey(pane));
  if (!element) return;
  focus(element);
  openCategory(element);
}

/** An arrow into another group of options arrives at the one that is on, not at the one that is nearest. */
export function chosenOption(from: HTMLElement, to: HTMLElement): HTMLElement {
  const group = to.closest('.group');
  if (!group || group === from.closest('.group')) return to;
  return group.querySelector<HTMLElement>('.on[data-focus]') ?? to;
}

/** Left and right on a line with several values. False when it is not one, or has no more that way. */
export function turnSetting(element: HTMLElement, by: 1 | -1): boolean {
  if (!controlOf(focusKey(element))?.turn?.(by)) return false;
  const value = findFocusable(root, focusKey(element))?.querySelector<HTMLElement>('.step-value');
  if (value && isMoving()) slideIn(value, by);
  return true;
}

/** The new value comes from the side of the arrow. */
const slideIn = (element: HTMLElement, by: 1 | -1) =>
  element.animate(
    [
      { opacity: 0, transform: `translate3d(${by * TURN_DISTANCE}px, 0, 0)` },
      { opacity: 1, transform: 'none' },
    ],
    { duration: TURN_MS, easing: GLIDE },
  );

/** The pointer on one of the small arrows: turns a value, or a row of pictures by almost its width. */
export function turnWithPointer(arrow: HTMLElement): void {
  const by = arrow.dataset.turn === '-1' ? -1 : 1;
  const line = arrow.closest<HTMLElement>('.stepper');
  const strip = arrow.closest('.strip-group')?.querySelector<HTMLElement>('.strip');
  if (line) turnSetting(line, by);
  else if (strip) turnStrip(strip, by);
}

function openCategory(element: HTMLElement): void {
  const pane = PANES.find((candidate) => categoryKey(candidate) === focusKey(element));
  if (!pane || pane === openPane) return;
  openPane = pane;
  lastSeen = pane.title;
  pane.reset?.();
  root.querySelectorAll('.category').forEach((item) => item.classList.toggle('active', item === element));
  const body = paneContent();
  body.classList.add('arriving');
  root.querySelector('.pane')?.replaceChildren(body);
}

function scrollPaneTo(element: HTMLElement): void {
  const strip = element.closest<HTMLElement>('.strip');
  if (strip) revealInStrip(strip, element);
  const body = paneBody();
  const height = body?.parentElement?.clientHeight;
  if (!body || !height) return;
  if (isTypedIn(element)) return raise(body, element, FIELD_TOP);
  reveal(
    body,
    strip?.closest<HTMLElement>('.strip-group') ?? element,
    { top: PANE_MARGIN, bottom: height - PANE_MARGIN },
    height,
  );
}

/** Scrolls the open pane, for the wheel. */
export function scrollPane(distance: number): void {
  const body = paneBody();
  if (body?.parentElement) scrollBy(body, distance, body.parentElement.clientHeight);
}

/** The settings are out of view. They stay in the page, ready for the next time: from the top of the pane. */
export function closeSettings(): void {
  [categoryTimer, staleTimer].forEach(clearTimeout);
  stopPreview();
  showPane(lastSeen);
}
