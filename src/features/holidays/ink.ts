/**
 * Pen and paint for the holiday drawings. Everything is a small SVG in one cartoon style:
 * a coloured outline, a flat fill, and a shadow along the lower right side.
 */

export interface Paint {
  fill: string;
  shade: string;
  line: string;
}

export interface ShapeOptions {
  /** How far the light part is moved up and to the left: the width of the shadow. */
  light?: readonly [x: number, y: number];
  width?: number;
}

let clipCount = 0;

/** One closed shape: outline, fill and shadow. */
export function shape(path: string, { fill, shade, line }: Paint, options: ShapeOptions = {}): string {
  const { light = [-7, -6], width = 3 } = options;
  const id = `ink${clipCount++}`;
  return `
    <clipPath id="${id}"><path d="${path}"/></clipPath>
    <path d="${path}" fill="${shade}"/>
    <g clip-path="url(#${id})"><path d="${path}" fill="${fill}" transform="translate(${light.join(' ')})"/></g>
    <path d="${path}" fill="none" stroke="${line}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

/** An open pen line. */
export const stroke = (path: string, color: string, width = 3): string =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const blob = (path: string, fill: string, opacity = 1): string =>
  `<path d="${path}" fill="${fill}" fill-opacity="${opacity}"/>`;

export const dot = (x: number, y: number, r: number, fill: string, ry = r): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"/>`;

/** A pair of shining eyes. */
export const eyes = (x: number, y: number, gap: number, r = 4): string =>
  [x - gap / 2, x + gap / 2]
    .map((at) => dot(at, y, r, '#232838', r * 1.3) + dot(at - r * 0.3, y - r * 0.5, r * 0.35, '#fff'))
    .join('');

const svg = (size: number, body: string, pixels = size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${pixels}" height="${pixels}">${body}</svg>`;

/** A part of a figure. All figures are drawn on a 200 x 200 field and stand on y = 190. */
export const FIELD = 200;
export const drawing = (...body: string[]): string => svg(FIELD, body.join(''));

/** A picture for flying particles, drawn on a 40 x 40 field, as an address for an image. */
export const picture = (...body: string[]): string =>
  `data:image/svg+xml,${encodeURIComponent(svg(40, body.join(''), 128))}`;
