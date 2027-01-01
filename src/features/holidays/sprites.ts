/**
 * Bitmaps of the particles, drawn once: painting SVG on every frame would be slow.
 * They are ImageBitmaps, because a canvas is copied each time it is drawn on another one.
 */
const SPRITE_SIZE = 128;

export interface Sprite {
  /** Null for a moment, until it is ready. */
  image: ImageBitmap | null;
}

const sprites = new Map<string, Sprite>();

export function sprite(url: string): Sprite {
  const known = sprites.get(url);
  if (known) return known;
  const added: Sprite = { image: null };
  sprites.set(url, added);
  const image = new Image();
  image.onload = () => {
    paintSprite(SPRITE_SIZE, (context) => context.drawImage(image, 0, 0, SPRITE_SIZE, SPRITE_SIZE), added);
  };
  image.src = url;
  return added;
}

/** Draws a square picture once and keeps it as a bitmap. */
export function paintSprite(
  size: number,
  paint: (context: CanvasRenderingContext2D) => void,
  target: Sprite = { image: null },
): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return target;
  paint(context);
  void createImageBitmap(canvas).then((image) => (target.image = image));
  return target;
}
