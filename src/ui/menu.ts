/** What opens above the screens: a list of actions, a whole page, or something on the wallpaper itself. */
import { byId, h } from '../core/dom';
import { enterLayer, focusKey, focusable } from '../core/focus';

export interface MenuEntry {
  label: string;
  /** Shows a green dot, for example on a connected input. */
  isLive?: boolean;
  isDanger?: boolean;
  /** Does not close the menu. */
  stays?: boolean;
  run: () => void;
}
export interface Menu {
  title: string;
  /** Lines of plain text under the title. */
  notes?: string[];
  entries: MenuEntry[];
}

/** A little longer than the fading in overlays.css and weatherPage.css. Cards and pages take too much memory to keep. */
const FADE_MS = 400;

const root = byId('menu');
const layer = { roots: [root], onFocus: () => {} };
let removal = 0;
let afterClosing: (() => void) | null = null;
let shownEntries: MenuEntry[] = [];

export const isMenuOpen = (): boolean => root.classList.contains('on');

export function openMenu(menu: Menu): void {
  const notes = (menu.notes ?? []).map((note) => h('p', note));
  show('dialog', h('div.card', h('h3', menu.title), ...notes, ...menu.entries.map(entryLine)), menu.entries);
}

/** Any content, without a ground of its own. It names its own buttons with `menuButton`, in the order of the entries. */
export function openSheet(content: HTMLElement, entries: MenuEntry[], onClose: () => void, first = 0): void {
  show('bare', content, entries, first);
  afterClosing = onClose;
}

/** A whole page, which brings a ground of its own. Its buttons are named as in `openSheet`. */
export function openPage(page: HTMLElement, entries: MenuEntry[], onClose: () => void): void {
  show('page', page, entries);
  afterClosing = onClose;
}

function show(kind: 'dialog' | 'bare' | 'page', content: HTMLElement, next: MenuEntry[], first = 0): void {
  shownEntries = next;
  clearTimeout(removal);
  root.className = kind;
  root.replaceChildren(content);
  if (kind === 'page') void root.offsetWidth; // the background starts from nothing
  root.classList.add('on');
  enterLayer(layer, String(first));
}

/** What makes an element run an entry. */
export const menuButton = (index: number): Record<string, string> => focusable(String(index), 'menu');

export function closeMenu(): void {
  root.classList.remove('on');
  afterClosing?.();
  afterClosing = null;
  clearTimeout(removal);
  removal = window.setTimeout(() => root.replaceChildren(), FADE_MS);
}

export const menuEntryOf = (element: HTMLElement): MenuEntry | undefined => shownEntries[Number(focusKey(element))];

function entryLine(entry: MenuEntry, index: number): HTMLElement {
  return h(
    entry.isDanger ? 'div.line.danger' : 'div.line',
    menuButton(index),
    h('span', entry.label),
    entry.isLive && h('i.status-dot'),
  );
}
