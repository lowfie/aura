/** Lets the light behind the tiles follow the highlight. */
import { focused, focusKey, focusMoved } from '../core/focus';
import { shineAt, type Place } from '../features/ambient';
import { glowOf } from '../features/tiles/tile';
import { tv } from '../platform/homeChooser';
import { currentScreen, screenElement } from '../screens/screens';
import { positionOf } from '../screens/scroller';
import { settings } from '../state/settings';

/** To be called also when the tiles or their colours have changed. */
export const updateLight = (): void => shineAt(placeOfLight);

focusMoved.on(updateLight);

function placeOfLight(): Place | null {
  const tile = focused();
  if (!settings.ambient || !tile?.matches('.tile')) return null;
  const app = tv.apps.find(({ key }) => key === focusKey(tile));
  const color = app && glowOf(app);
  return color ? { ...middleOf(tile), color } : null;
}

/** Where the tile will be when everything has come to rest: the screen and the scroller may still be sliding. */
function middleOf(tile: HTMLElement): { x: number; y: number } {
  const screen = screenElement(currentScreen());
  const scroller = tile.closest<HTMLElement>('.scroller');
  let x = tile.offsetWidth / 2;
  let y = tile.offsetHeight / 2 + (scroller ? -positionOf(scroller) : 0);
  for (let box: HTMLElement | null = tile; box && box !== screen.offsetParent;) {
    x += box.offsetLeft;
    y += box.offsetTop;
    box = box.offsetParent as HTMLElement | null;
  }
  return { x: Math.round(x), y: Math.round(y) };
}
