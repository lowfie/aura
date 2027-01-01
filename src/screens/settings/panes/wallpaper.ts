import {
  currentWallpaper,
  GRADIENTS,
  isMoving,
  LIVE,
  PHOTOS,
  type Wallpaper,
} from '../../../features/wallpaper/catalog';
import { t, type TextKey } from '../../../i18n';
import { icon } from '../../../ui/icons';
import { choice, control, named, setter, strip } from '../controls';
import type { Pane } from './pane';

export const wallpaperPane: Pane = {
  title: 'catWall',
  icon: 'image',
  content: () => [
    gallery('photos', PHOTOS),
    gallery('live', LIVE),
    gallery('gradients', GRADIENTS),
    choice('dim', 'dim', [
      ['small', t('opLow')],
      ['medium', t('opMid')],
      ['large', t('opHigh')],
    ]),
    choice('rotate', 'rotate', named('off', 'hourly', 'daily')),
  ],
};

const gallery = (title: TextKey, wallpapers: Wallpaper[]) => strip(title, wallpapers.map(thumbnail));

function thumbnail(wallpaper: Wallpaper): HTMLElement {
  const isCurrent = wallpaper === currentWallpaper();
  const element = control(
    isCurrent ? 'div.thumbnail.on' : 'div.thumbnail',
    `wallpaper:${wallpaper.id}`,
    setter({ wallpaper: wallpaper.id }),
    isMoving(wallpaper) && icon('play', 'play-mark'),
    isCurrent && icon('check', 'check-mark'),
  );
  element.style.background = wallpaper.thumbnail;
  return element;
}
