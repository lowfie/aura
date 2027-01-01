/** The tiles come in one after another when the launcher appears: after a start and on every return. */
import { wait } from '../../core/async';
import { GLIDE, isRich } from '../../state/motion';

const DURATION_MS = 440;
const STAGGER_MS = 32;
/** Further down the apps are not seen, or only at the edge. */
const MAX_TILES = 21;
/** When the first row has nearly arrived. */
const NAMES_MS = 420;
const NAMES_FADE_MS = 300;

let namesTimer = 0;

/** Only what is a layer anyway moves, so the TV has nothing to paint. Done when the last tile has arrived. */
export async function bringTilesIn(screen: HTMLElement): Promise<void> {
  if (!isRich()) return;
  const tiles = Array.from(screen.querySelectorAll('.tile')).slice(0, MAX_TILES);
  tiles.forEach((tile, i) => {
    // Without a last frame each ends in its own state: the highlighted tile is larger than the others.
    const options: KeyframeAnimationOptions = {
      duration: DURATION_MS,
      delay: i * STAGGER_MS,
      easing: GLIDE,
      fill: 'backwards',
    };
    tile
      .querySelector('.tile-card')
      ?.animate([{ opacity: 0, transform: 'translate3d(0, 46px, 0) scale(0.72)' }, {}], options);
  });
  // The names are not layers of their own. They fade in together, by their colour.
  screen.classList.remove('entered');
  screen.classList.add('entering');
  clearTimeout(namesTimer);
  namesTimer = window.setTimeout(() => {
    screen.classList.replace('entering', 'entered');
    namesTimer = window.setTimeout(() => screen.classList.remove('entered'), NAMES_FADE_MS);
  }, NAMES_MS);
  await wait(DURATION_MS + Math.max(0, tiles.length - 1) * STAGGER_MS);
}
