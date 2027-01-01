/**
 * Focus for the remote control. Exactly one element is highlighted; arrows move the highlight
 * by position on screen. An element takes part when it has the attributes from `focusable()`.
 */
import { createSignal } from './signal';

export type Direction = 'left' | 'right' | 'up' | 'down';

/** Arrows stay inside a zone; only the two settings columns are linked to each other. */
export type Zone = 'bar' | 'content' | 'categories' | 'pane' | 'menu';
const LINKED_ZONES: Zone[] = ['categories', 'pane'];

export const FOCUSED_CLASS = 'focus';

/** With the pointer the page must keep still, or the target runs away from under it. */
export type Means = 'keys' | 'pointer';

interface Layer {
  roots: HTMLElement[];
  onFocus: (element: HTMLElement, by: Means) => void;
}

let layer: Layer = { roots: [], onFocus: () => {} };
let current: HTMLElement | null = null;

/** The highlight has moved to another element, or disappeared. */
export const focusMoved = createSignal();

export const focusable = (key: string, zone: Zone): Record<string, string> => ({
  'data-focus': key,
  'data-zone': zone,
});
export const focusKey = (element: HTMLElement): string => element.dataset.focus ?? '';

export const focused = (): HTMLElement | null => (current?.isConnected ? current : null);

/** Finds a focusable element by its key. */
export const findFocusable = (root: ParentNode, key: string): HTMLElement | null =>
  root.querySelector(`[data-focus="${CSS.escape(key)}"]`);

/** The focusable element of the current layer that contains the target of an event. */
export function focusableAt(target: EventTarget | null): HTMLElement | null {
  const element = target instanceof Element ? target.closest<HTMLElement>('[data-focus]') : null;
  return element && layer.roots.some((root) => root.contains(element)) ? element : null;
}

/** Makes these parts of the page reachable. Highlights the element with the key, or else the fallback. */
export function enterLayer(next: Layer, key: string | null, fallback = '[data-focus]'): void {
  layer = next;
  const element =
    (key !== null && firstInLayer((root) => findFocusable(root, key))) ||
    firstInLayer((root) => root.querySelector<HTMLElement>(fallback)) ||
    focusables()[0];
  if (element) focus(element);
  else clear();
}

export function focus(element: HTMLElement, by: Means = 'keys'): void {
  if (current !== element) {
    clear();
    current = element;
    element.classList.add(FOCUSED_CLASS);
    focusMoved.emit();
  }
  layer.onFocus(element, by);
}

/** Top and bottom of the part of the window where an element is not covered by the top bar. */
interface View {
  top: number;
  bottom: number;
}

const isInView = (element: HTMLElement, { top, bottom }: View): boolean => {
  const box = element.getBoundingClientRect();
  const middle = box.top + box.height / 2;
  return middle > top && middle < bottom;
};

/** When the highlight was scrolled out of view, gives the element in view that is nearest to the point. */
export function nearestInView(view: View, point: { x: number; y: number }): HTMLElement | null {
  const from = focused();
  if (!from || isInView(from, view)) return null;
  const distance = (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    return Math.hypot(box.left + box.width / 2 - point.x, box.top + box.height / 2 - point.y);
  };
  const candidates = focusables().filter(
    (element) => element.dataset.zone === from.dataset.zone && isInView(element, view),
  );
  return candidates.length ? candidates.reduce((a, b) => (distance(b) < distance(a) ? b : a)) : null;
}

/** The next element in the order of the page, or the previous one; at the ends null. */
export function following(direction: Direction, selector: string): HTMLElement | null {
  const from = focused();
  const all = focusables().filter((element) => element.matches(selector));
  const index = from ? all.indexOf(from) : -1;
  return index < 0 ? null : (all[index + (direction === 'left' || direction === 'up' ? -1 : 1)] ?? null);
}

/** The element at the other end of the same list. */
export function oppositeEnd(direction: Direction, selector: string): HTMLElement | null {
  const all = focusables().filter((element) => element.matches(selector));
  return all[direction === 'left' || direction === 'up' ? all.length - 1 : 0] ?? null;
}

/** The best element to move to in a direction, or null at the edge. */
export function neighbour(direction: Direction): HTMLElement | null {
  const from = focused();
  if (!from) return focusables()[0] ?? null;
  const start = from.getBoundingClientRect();
  let best: HTMLElement | null = null;
  let bestCost = Infinity;
  for (const candidate of focusables()) {
    if (candidate === from || !areLinked(from, candidate, direction)) continue;
    const cost = moveCost(start, candidate, candidate.dataset.zone === from.dataset.zone, direction);
    if (cost < bestCost) {
      best = candidate;
      bestCost = cost;
    }
  }
  return best;
}

function focusables(): HTMLElement[] {
  return layer.roots.flatMap((root) => Array.from(root.querySelectorAll<HTMLElement>('[data-focus]')));
}

function firstInLayer(find: (root: HTMLElement) => HTMLElement | null): HTMLElement | null {
  for (const root of layer.roots) {
    const element = find(root);
    if (element) return element;
  }
  return null;
}

function clear(): void {
  current?.classList.remove(FOCUSED_CLASS);
  current = null;
}

/** Whether arrows can lead from one element to the other. Cheap, unlike measuring. */
function areLinked(from: HTMLElement, to: HTMLElement, direction: Direction): boolean {
  if (from.dataset.zone === to.dataset.zone) return true;
  const isSideways = direction === 'left' || direction === 'right';
  return isSideways && [from, to].every((element) => LINKED_ZONES.includes(element.dataset.zone as Zone));
}

/** How far a move is; Infinity when the candidate does not lie in that direction. */
function moveCost(a: DOMRect, to: HTMLElement, sameZone: boolean, direction: Direction): number {
  const b = to.getBoundingClientRect();
  const forward = direction === 'right' || direction === 'down' ? 1 : -1;
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const minHeight = Math.min(a.height, b.height);

  if (direction === 'up' || direction === 'down') {
    // From edge to edge: by its middle a tall panel would seem farther than the small lines beside it.
    const gap = forward > 0 ? b.top - a.bottom : a.top - b.bottom;
    const isBeside = gap < -minHeight * 0.5;
    return isBeside || dy * forward <= 0 ? Infinity : Math.max(0, gap) * 6 + Math.abs(dx);
  }

  if (dx * forward <= 4) return Infinity;
  if (sameZone) {
    const sameRow = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > minHeight * 0.4;
    return sameRow ? Math.abs(dx) : Infinity;
  }
  // Between columns: back to the open category, or to the first control of the pane.
  return to.classList.contains('active') ? 5000 : 10_000 + b.top * 4 + b.left;
}
