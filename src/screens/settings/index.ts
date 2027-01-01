/** The settings screen: categories on the left, the open pane in the middle, the preview on the right. */
import { h } from '../../core/dom';
import { morph } from '../../core/morph';
import { findFocusable, focus, focusable, focused, focusKey, focusMoved, type Means } from '../../core/focus';
import { t } from '../../i18n';
import { settings, type Settings } from '../../state/settings';
import { icon } from '../../ui/icons';
import { placeThumb } from '../../ui/thumb';
import { currentScreen, screenElement } from '../screens';
import { reveal, scrollBy } from '../scroller';
import { controlOf, forgetControls } from './controls';
import { PANES } from './panes';
import { appKeyOf } from './panes/apps';
import type { Pane } from './panes/pane';
import { renderPreview, type PreviewOptions } from './preview';
import { isMoving } from '../../state/motion';

/** The highlight arrives first, and quick presses of the arrows skip the preview. */
const PREVIEW_DELAY = 260;
/** A category opens when the highlight has arrived and stays: building a pane takes a frame or two. */
const CATEGORY_DELAY = 240;
/** The first one comes after the slide, which needs all the speed there is. */
const OPENING_MS = 360;

/** A highlighted control keeps this distance from the edges, so that the next one can be seen. */
const PANE_MARGIN = 170;

const TURN_DISTANCE = 36;
const TURN_MS = 240;
/** Three pictures with their gaps. */
const STRIP_PAGE = 657;
const STRIP_MARGIN = 110;

const root = screenElement('settings');
let openPane: Pane = PANES[0];
/** The category to open the next time. */
let lastSeen = openPane.title;
let previewTimer = 0;
let categoryTimer = 0;
let openedAt = 0;
/** What the preview shows; empty when it has to be drawn again. */
let previewKey = '';

const categoryKey = (pane: Pane) => `category:${pane.title}`;
const paneBody = () => root.querySelector<HTMLElement>('.pane-body');

/** Opens a category; by default the one that was open last. */
export function openSettings(title: Pane['title'] = lastSeen): void {
  openedAt = performance.now();
  lastSeen = title;
  showPane(title);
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
  if (currentScreen() === 'settings' || openPane === PANES[0]) return;
  paneBody()?.remove();
  openPane = PANES[0];
};

/** Builds the screen before it is needed, so that opening it is only a slide. */
export function prepareSettings(): void {
  if (root.childElementCount) return;
  renderSettings();
  refreshNote(false);
  renderPreview({});
}

/** Brings the screen up to date. Only what differs is touched, so the highlight and the scroll position stay. */
export function renderSettings(): void {
  previewKey = ''; // apps, inputs or the weather may be different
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

/** Under the highlighted category, or else the open one. */
function placeNavThumb(): void {
  const thumb = root.querySelector<HTMLElement>('.nav-thumb');
  const target =
    root.querySelector<HTMLElement>('.category.focus') ?? root.querySelector<HTMLElement>('.category.active');
  if (thumb) placeThumb(thumb, target, target?.classList.contains('focus') ?? false);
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
}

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
    { duration: TURN_MS, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
  );

/** The pointer on one of the small arrows: turns a value, or a row of pictures by almost its width. */
export function turnWithPointer(arrow: HTMLElement): void {
  const by = arrow.dataset.turn === '-1' ? -1 : 1;
  const line = arrow.closest<HTMLElement>('.stepper');
  const strip = arrow.closest('.strip-group')?.querySelector<HTMLElement>('.strip');
  if (line) turnSetting(line, by);
  else if (strip) scrollStrip(strip, stripPosition(strip) + by * STRIP_PAGE);
}

const stripPosition = (strip: HTMLElement): number => -new DOMMatrix(strip.style.transform).m41;

function scrollStrip(strip: HTMLElement, x: number): void {
  const max = Math.max(0, strip.scrollWidth - strip.clientWidth);
  strip.style.transform = `translate3d(${-Math.min(max, Math.max(0, x))}px, 0, 0)`;
}

/** Keeps the neighbours of the highlighted picture in view. */
function revealInStrip(strip: HTMLElement, element: HTMLElement): void {
  const lowest = element.offsetLeft + element.offsetWidth + STRIP_MARGIN - strip.clientWidth;
  const highest = element.offsetLeft - STRIP_MARGIN;
  scrollStrip(strip, Math.min(highest, Math.max(lowest, stripPosition(strip))));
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

/** Shows the highlighted option in the small screens, before it is applied. */
function refreshPreview(): void {
  const element = focused();
  const key = element ? focusKey(element) : '';
  const patch = controlOf(key)?.patch;
  const isChange = !!patch && (Object.keys(patch) as (keyof Settings)[]).some((name) => settings[name] !== patch[name]);
  schedulePreview({ patch, appKey: appKeyOf(key), isAnimated: key === 'motion' });
  refreshNote(isChange);
}

/** Says whether the picture shows what is, or what would be. */
function refreshNote(isChange: boolean): void {
  const note = root.querySelector('.preview-column p');
  if (!note) return;
  note.textContent = t(isChange ? 'previewTry' : 'previewNow');
  note.classList.toggle('try', isChange);
}

/** Draws the small screens a moment later, and only when they would look different. */
function schedulePreview(options: PreviewOptions): void {
  clearTimeout(previewTimer);
  const key = JSON.stringify(options);
  if (key === previewKey) return;
  previewTimer = window.setTimeout(
    () => {
      previewKey = key;
      renderPreview(options);
    },
    Math.max(PREVIEW_DELAY, openedAt + OPENING_MS - performance.now()),
  );
}

/** The settings are out of view. They stay in the page, ready for the next time. */
export function closeSettings(): void {
  clearTimeout(categoryTimer);
  clearTimeout(previewTimer);
}
