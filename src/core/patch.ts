/**
 * Puts new content on a screen, replacing only the parts that differ. What stays is not painted again:
 * on a TV painting a whole 4K screen takes longer than a slide.
 *
 * The page itself cannot be compared, because it changes on its own: clocks tick, the highlight moves,
 * snow lies on the tiles. So a clean copy of what was put there last is kept.
 */
const lastContent = new WeakMap<Element, Element>();

/** Gives the element that is now in the page. */
export function patch(current: Element | null, next: Element, parent: Element): Element {
  const last = current && lastContent.get(current);
  const copy = next.cloneNode(true) as Element;
  let shown = next;
  if (last) shown = patchPart(current, last, next);
  else parent.replaceChildren(next);
  lastContent.set(shown, copy);
  return shown;
}

function patchPart(current: Element, last: Element, next: Element): Element {
  if (last.isEqualNode(next)) return current;
  if (!hasSameParts(last, next) || current.children.length < next.children.length) {
    current.replaceWith(next);
    return next;
  }
  // Taking children out of `next` would shift the rest, so the lists are made first.
  const olds = Array.from(current.children);
  const lasts = Array.from(last.children);
  Array.from(next.children).forEach((child, i) => patchPart(olds[i], lasts[i], child));
  return current;
}

/** Whether only something inside of the children differs. */
function hasSameParts(a: Element, b: Element): boolean {
  const hasText = (element: Element) => element.childNodes.length !== element.children.length;
  return (
    !hasText(b) &&
    !hasText(a) &&
    b.children.length > 0 &&
    a.children.length === b.children.length &&
    a.cloneNode(false).isEqualNode(b.cloneNode(false))
  );
}
