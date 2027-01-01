import { focusKey } from '../../core/focus';
import { settings } from '../../state/settings';

const SLIDE = { duration: 320, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' };
const FADE = { duration: 260 };

/** Redraws a screen and slides every tile from its old place to the new one. */
export function slideTiles(root: HTMLElement, redraw: () => void): void {
  const tiles = () => Array.from(root.querySelectorAll<HTMLElement>('.tile'));
  // Offsets, unlike screen positions, are not disturbed by running animations.
  const before = new Map(tiles().map((tile) => [focusKey(tile), { x: tile.offsetLeft, y: tile.offsetTop }]));
  redraw();
  if (settings.motion !== 'full') return;
  // First measure all, then animate: mixing the two would lay out the page again for every tile.
  const moves = tiles().map((tile) => {
    const old = before.get(focusKey(tile));
    return { tile, old, dx: old ? old.x - tile.offsetLeft : 0, dy: old ? old.y - tile.offsetTop : 0 };
  });
  for (const { tile, old, dx, dy } of moves) {
    if (!old) tile.animate([{ opacity: 0 }, { opacity: 1 }], FADE);
    else if (dx || dy) tile.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], SLIDE);
  }
}
