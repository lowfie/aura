/**
 * Changes an element into another one, touching only what differs. What stays is not painted again,
 * which matters on a TV: painting a full 4K screen takes it half a second.
 */
import { FOCUSED_CLASS } from './focus';

/** Gives the element that is now in the page: the old one, or the new one when they have nothing in common. */
export function morph(current: Element, next: Element): Element {
  if (current.isEqualNode(next)) return current;
  if (!isSameKind(current, next)) {
    current.replaceWith(next);
    return next;
  }
  copyAttributes(current, next);
  const olds = Array.from(current.childNodes);
  const news = Array.from(next.childNodes);
  news.forEach((child, i) => {
    const old = olds[i] as (typeof olds)[number] | undefined;
    if (!old) current.append(child);
    else if (old instanceof Element && child instanceof Element) morph(old, child);
    else if (old instanceof Text && child instanceof Text) old.data = child.data;
    else old.replaceWith(child);
  });
  olds.slice(news.length).forEach((old) => old.remove());
  return current;
}

/** Another focus key means another control, even if it looks the same. Drawings are not worth comparing. */
const isSameKind = (a: Element, b: Element) =>
  a.tagName === b.tagName && a.getAttribute('data-focus') === b.getAttribute('data-focus') && a instanceof HTMLElement;

function copyAttributes(current: Element, next: Element): void {
  // The highlight belongs to core/focus.ts; new elements never have it.
  if (current.classList.contains(FOCUSED_CLASS)) next.classList.add(FOCUSED_CLASS);
  for (const { name } of Array.from(current.attributes)) if (!next.hasAttribute(name)) current.removeAttribute(name);
  for (const { name, value } of Array.from(next.attributes)) {
    if (current.getAttribute(name) !== value) current.setAttribute(name, value);
  }
}
