/** All wallpapers. Files are in public/wallpapers, their sources in WALLPAPERS.md. */
import { settings } from '../../state/settings';

export interface Wallpaper {
  id: string;
  /** CSS background: the picture itself, or a still one that stands in for a moving wallpaper. */
  background: string;
  thumbnail: string;
  /** The file behind the background, to load before showing it. */
  imageUrl?: string;
  /** Colours of a drawn, slowly drifting wallpaper. */
  flow?: { base: string; clouds: string[] };
}

const FOLDER = './wallpapers';

/** Uses <id>.jpg and its small copy <id>-s.jpg. */
function photo(id: string): Wallpaper {
  const imageUrl = `${FOLDER}/${id}.jpg`;
  const thumbnail = `url("${FOLDER}/${id}-s.jpg") center/cover`;
  // Until the full picture has loaded, the small one shows through.
  return { id, background: `url("${imageUrl}") center/cover, ${thumbnail}`, thumbnail, imageUrl };
}
const gradient = (id: string, background: string): Wallpaper => ({ id, background, thumbnail: background });

function flow(id: string, base: string, ...clouds: string[]): Wallpaper {
  const still = [
    `radial-gradient(circle at 20% 25%, ${clouds[0]}, transparent 55%)`,
    `radial-gradient(circle at 85% 30%, ${clouds[1]}, transparent 55%)`,
    `radial-gradient(circle at 50% 100%, ${clouds[2]}, transparent 60%)`,
    `radial-gradient(circle at 45% 50%, ${clouds[3]}, transparent 50%)`,
    `linear-gradient(${base}, ${base})`,
  ].join(', ');
  return { ...gradient(id, still), flow: { base, clouds } };
}

export const PHOTOS: Wallpaper[] = [
  'haze',
  'dunes',
  'lake',
  'matterhorn',
  'dusk',
  'ocean',
  'teal',
  'alpenglow',
  'meadow',
  'storm',
  'ember',
  'sunset',
].map(photo);

export const LIVE: Wallpaper[] = [
  flow('f-aurora', '#07122b', '#22c9a8', '#3f6bff', '#a03cf0', '#ff5fa8'),
  flow('f-sunset', '#2a1038', '#ff8a4d', '#ff3d7f', '#6a3dff', '#ffc65c'),
  flow('f-lagoon', '#04202e', '#1ea7ee', '#1fd6a8', '#2b5be0', '#9be86a'),
];

export const GRADIENTS: Wallpaper[] = [
  gradient('g-night', 'radial-gradient(120% 120% at 15% 0%, #3b4a8f 0%, #1a1f45 45%, #090b18 100%)'),
  gradient('g-dawn', 'linear-gradient(150deg, #2b2a5a 0%, #8c4a7e 45%, #f0936b 100%)'),
  gradient('g-sea', 'linear-gradient(160deg, #06263d 0%, #0f6a86 55%, #64c3b5 100%)'),
  gradient('g-forest', 'radial-gradient(110% 130% at 85% 0%, #4d8f6a 0%, #1c4a3b 45%, #081a17 100%)'),
  gradient('g-berry', 'radial-gradient(120% 130% at 80% 100%, #c43d74 0%, #5a2470 45%, #170d2c 100%)'),
  gradient('g-stone', 'linear-gradient(160deg, #596273 0%, #2c323e 60%, #14171e 100%)'),
  gradient('black', '#000'),
];

const ALL = [...PHOTOS, ...LIVE, ...GRADIENTS];

export const currentWallpaper = (): Wallpaper => ALL.find(({ id }) => id === settings.wallpaper) ?? PHOTOS[0];
export const isMoving = (wallpaper: Wallpaper): boolean => !!wallpaper.flow;
