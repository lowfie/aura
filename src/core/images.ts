/**
 * Pictures for drawing on a small canvas. Each is painted once at the size it is needed in: an SVG or
 * a large icon would otherwise be painted from its source with every drawing.
 */
export interface Picture {
  image: ImageBitmap;
  /** Width divided by height. */
  ratio: number;
}

/** Null while a picture is on its way. */
const pictures = new Map<string, Picture | null>();

/** Gives null until the picture is ready; then `whenReady` is called, to draw again. */
export function pictureOf(url: string, height: number, whenReady: () => void): Picture | null {
  const pixels = Math.max(1, Math.round(height));
  const key = `${pixels} ${url}`;
  const known = pictures.get(key);
  if (known !== undefined) return known;
  pictures.set(key, null);
  void load(url, pixels).then((picture) => {
    if (!picture) return;
    pictures.set(key, picture);
    whenReady();
  });
  return null;
}

async function load(url: string, height: number): Promise<Picture | null> {
  const source = new Image();
  source.src = url;
  try {
    await source.decode();
  } catch {
    return null; // a broken icon
  }
  const ratio = source.naturalWidth / source.naturalHeight || 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(height * ratio));
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, canvas.width, height);
  return { image: await createImageBitmap(canvas), ratio };
}

export const svgUrl = (markup: string): string => `data:image/svg+xml,${encodeURIComponent(markup)}`;
