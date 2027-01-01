/** Scrolling by transform: smooth on a TV and independent of the browser's own scrolling. */
import { h, type Child } from '../core/dom';
import { patch } from '../core/patch';
import { STAGE_HEIGHT } from '../core/screen';

export const scrollerElement = (...content: Child[]): HTMLElement => h('div.scroller', ...content);

/** Puts new content on a screen without losing the scroll position. Touches only what differs. */
export function replaceScroller(screen: HTMLElement, next: HTMLElement): void {
  const current = screen.querySelector<HTMLElement>('.scroller');
  const position = current?.style.transform ?? '';
  const shown = patch(current, next, screen) as HTMLElement;
  if (shown !== current) shown.style.transform = position;
}

/** How far the content is scrolled, or will be when the movement ends. */
export const positionOf = (content: HTMLElement): number => -new DOMMatrix(content.style.transform).m42;

/** Scrolls so that the content at this height is at the top, as far as there is content. */
export function scrollTo(content: HTMLElement, y: number, viewHeight = STAGE_HEIGHT): void {
  const max = Math.max(0, content.offsetHeight - viewHeight);
  content.style.transform = `translate3d(0, ${-Math.min(max, Math.max(0, y))}px, 0)`;
}

export const scrollBy = (content: HTMLElement, distance: number, viewHeight?: number): void =>
  scrollTo(content, positionOf(content) + distance, viewHeight);

/** Brings an element up to this line, even where there is not content enough below it. */
export function raise(content: HTMLElement, element: HTMLElement, top: number): void {
  content.style.transform = `translate3d(0, ${top - element.offsetTop}px, 0)`;
}

/** Scrolls only as far as needed to bring an element between two lines; what is there already stays still. */
export function reveal(
  content: HTMLElement,
  element: HTMLElement,
  lines: { top: number; bottom: number },
  viewHeight?: number,
): void {
  const position = positionOf(content);
  const highest = element.offsetTop - lines.top;
  const lowest = element.offsetTop + element.offsetHeight - lines.bottom;
  scrollTo(content, Math.min(highest, Math.max(lowest, position)), viewHeight);
}
