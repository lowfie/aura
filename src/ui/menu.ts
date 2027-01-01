/** The dialog with a list of actions. */
import { byId, h } from '../core/dom';
import { enterLayer, focusKey, focusable } from '../core/focus';

export interface MenuEntry {
  label: string;
  /** Shows a green dot, for example on a connected input. */
  isLive?: boolean;
  isDanger?: boolean;
  run: () => void;
}
export interface Menu {
  title: string;
  /** Lines of plain text under the title. */
  notes?: string[];
  entries: MenuEntry[];
}

/** A little longer than the fading in overlays.css and weatherPage.css. A page takes too much memory to keep. */
const FADE_MS = 400;

const root = byId('menu');
let removal = 0;
let leavePage: (() => void) | null = null;
let entries: MenuEntry[] = [];

export const isMenuOpen = (): boolean => root.classList.contains('on');

export function openMenu(menu: Menu): void {
  entries = menu.entries;
  clearTimeout(removal);
  root.classList.remove('page');
  root.replaceChildren(
    h('div.card', h('h3', menu.title), ...(menu.notes ?? []).map((note) => h('p', note)), ...entries.map(entryLine)),
  );
  root.classList.add('on');
  enterLayer({ roots: [root], onFocus: () => {} }, null);
}

/** A whole page above the screens. Its content names its own buttons with `menuButton`, in the order of the entries. */
export function openPage(page: HTMLElement, pageEntries: MenuEntry[], onClose: () => void): void {
  leavePage = onClose;
  entries = pageEntries;
  clearTimeout(removal);
  root.classList.add('page');
  root.replaceChildren(page);
  void root.offsetWidth; // the background starts from nothing
  root.classList.add('on');
  enterLayer({ roots: [root], onFocus: () => {} }, '0');
}

/** What makes an element run an entry. */
export const menuButton = (index: number): Record<string, string> => focusable(String(index), 'menu');

export function closeMenu(): void {
  root.classList.remove('on');
  if (!root.classList.contains('page') || !leavePage) return;
  leavePage();
  leavePage = null;
  removal = window.setTimeout(() => root.replaceChildren(), FADE_MS);
}

export const menuEntryOf = (element: HTMLElement): MenuEntry | undefined => entries[Number(focusKey(element))];

function entryLine(entry: MenuEntry, index: number): HTMLElement {
  return h(
    entry.isDanger ? 'div.line.danger' : 'div.line',
    focusable(String(index), 'menu'),
    h('span', entry.label),
    entry.isLive && h('i.status-dot'),
  );
}
