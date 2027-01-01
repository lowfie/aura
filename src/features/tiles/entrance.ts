/** The tiles come in one after another when the launcher appears: after a start and on every return. */
import { settings } from '../../state/settings';

const DURATION_MS = 440;
const STAGGER_MS = 32;
/** Further down the apps are not seen, or only at the edge. */
const MAX_TILES = 21;

/** Only what is a layer anyway moves, so the TV has nothing to paint. */
export function bringTilesIn(screen: HTMLElement): void {
  if (settings.motion !== 'full') return;
  const tiles = Array.from(screen.querySelectorAll('.tile')).slice(0, MAX_TILES);
  tiles.forEach((tile, i) => {
    // Without a last frame each ends in its own state: the highlighted tile is larger than the others.
    const options: KeyframeAnimationOptions = {
      duration: DURATION_MS,
      delay: i * STAGGER_MS,
      easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      fill: 'backwards',
    };
    tile
      .querySelector('.tile-card')
      ?.animate([{ opacity: 0, transform: 'translate3d(0, 46px, 0) scale(0.72)' }, {}], options);
    tile.querySelector('.tile-name')?.animate([{ opacity: 0, transform: 'translate3d(0, 30px, 0)' }, {}], options);
  });
}
