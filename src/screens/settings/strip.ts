/** A row of pictures that scrolls sideways, by transform like everything else. */

/** Three pictures with their gaps. */
const PAGE = 657;
const MARGIN = 110;

const positionOf = (strip: HTMLElement): number => -new DOMMatrix(strip.style.transform).m41;

function scrollTo(strip: HTMLElement, x: number): void {
  const max = Math.max(0, strip.scrollWidth - strip.clientWidth);
  strip.style.transform = `translate3d(${-Math.min(max, Math.max(0, x))}px, 0, 0)`;
}

/** Moves on by almost the width of the row. */
export const turnStrip = (strip: HTMLElement, by: 1 | -1): void => scrollTo(strip, positionOf(strip) + by * PAGE);

/** Keeps the neighbours of the highlighted picture in view. */
export function revealInStrip(strip: HTMLElement, element: HTMLElement): void {
  const lowest = element.offsetLeft + element.offsetWidth + MARGIN - strip.clientWidth;
  const highest = element.offsetLeft - MARGIN;
  scrollTo(strip, Math.min(highest, Math.max(lowest, positionOf(strip))));
}
