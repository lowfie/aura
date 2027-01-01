/** What hangs on the corner of the tabs, one thing for each holiday. Drawn on the same 200 x 200 field as the figures. */
import type { HolidayId } from '../../state/settings';
import { blob, dot, drawing, shape, stroke, type Paint } from './ink';

const RED: Paint = { fill: '#f5413f', shade: '#b91f33', line: '#7a1226' };
const FUR: Paint = { fill: '#ffffff', shade: '#c9d8f2', line: '#6a83b3' };
const GOLD: Paint = { fill: '#ffd34d', shade: '#e39a1c', line: '#8a5508' };

const santa = drawing(
  shape('M34 138C38 84 72 42 118 38c30-2 54 16 62 50-16-12-28-14-38-6 10 16 16 34 18 52z', RED, { light: [-9, -8] }),
  stroke('M74 84c10-14 22-22 36-26', '#ff8f86', 6),
  shape('M178 80c12 0 20 9 20 20s-8 20-20 20-20-9-20-20 8-20 20-20z', FUR, { light: [-5, -5] }),
  shape(
    'M30 128c-14 2-18 16-12 26 6 9 16 11 26 8 36-9 76-9 112 0 11 3 21-1 25-11 4-11-2-22-14-24-44-9-92-9-137 1z',
    FUR,
    { light: [-4, -9] },
  ),
);

const bow = drawing(
  shape('M96 96C70 58 34 52 26 74c-6 18 0 50 14 58 16 8 42-12 56-30z', RED, { light: [-7, -6] }),
  shape('M104 96c26-38 62-44 70-22 6 18 0 50-14 58-16 8-42-12-56-30z', RED, { light: [-7, -6] }),
  shape('M92 108l-26 62 22-8 12 18 6-66zM108 108l26 62-22-8-12 18-4-66z', RED, { light: [-5, -4] }),
  shape('M100 80c14 0 22 9 22 20s-8 20-22 20-22-9-22-20 8-20 22-20z', { ...RED, fill: '#ff7a7a' }, { light: [-5, -5] }),
);

const fieldCap = drawing(
  shape('M16 132C30 84 78 48 128 50c30 2 50 30 58 72-50-14-116-10-170 10z', {
    fill: '#7f9a4c',
    shade: '#56702f',
    line: '#33461a',
  }),
  shape(
    'M14 134c54-24 122-28 174-10l2 22c-56-14-118-10-170 10z',
    { fill: '#93ad5d', shade: '#647f38', line: '#33461a' },
    { light: [-3, -6] },
  ),
  shape('M104 84l7 16 17 1-13 11 5 17-16-9-15 10 4-18-13-11 17-1z', RED, { light: [-3, -3], width: 2.5 }),
);

const flower = (x: number, y: number, scale: number, fill: string, shade: string, line: string) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${[0, 72, 144, 216, 288]
    .map(
      (angle) =>
        `<g transform="rotate(${angle})">${shape('M0 -6C-20 -22 -18 -52 0 -56 18 -52 20 -22 0 -6z', { fill, shade, line }, { light: [-3, -3] })}</g>`,
    )
    .join('')}${dot(0, 0, 13, '#ffc933')}${dot(-3, -4, 4, '#fff1b8')}</g>`;
const LEAF: Paint = { fill: '#58c06a', shade: '#2f8f4c', line: '#1b5c33' };
const wreath = drawing(
  shape('M20 150c6-36 30-52 62-50-4 34-26 54-62 50z', LEAF),
  shape('M182 96c-32-10-56 0-66 28 28 16 54 6 66-28z', LEAF),
  flower(70, 92, 1, '#ff8fc0', '#e4568f', '#96285a'),
  flower(132, 66, 0.72, '#fff3f8', '#f3bcd4', '#a04a72'),
  flower(118, 132, 0.68, '#c79bff', '#9560dd', '#57309a'),
);

const helmet = drawing(
  shape(
    'M100 24c46 0 78 32 78 76s-32 74-78 74-78-30-78-74 32-76 78-76z',
    { fill: '#f6f8ff', shade: '#b9c6e6', line: '#4a5c8f' },
    { light: [-9, -9] },
  ),
  shape(
    'M104 52c34 0 54 20 54 48s-20 46-54 46-54-18-54-46 20-48 54-48z',
    { fill: '#3f6fd8', shade: '#223f92', line: '#1a2c66' },
    { light: [-8, -8] },
  ),
  stroke('M68 92c4-14 14-22 28-24', '#bfe0ff', 8),
  dot(134, 112, 4, '#fff'),
  dot(118, 126, 2.5, '#fff'),
  shape('M14 92c10-4 16 0 16 12s-6 18-16 14c-6-6-6-20 0-26z', RED, { light: [-3, -3] }),
);

/** The ribbon of Saint George. */
const ribbon = drawing(
  ['M58 176C66 120 120 92 138 54c6-18-10-34-30-32-22 2-34 20-24 38 14 30 52 60 62 112']
    .map(
      (path) =>
        stroke(path, '#5b2a08', 34) +
        stroke(path, '#f28c1e', 29) +
        [-10, 0, 10].map((shift) => `<g transform="translate(${shift} 0)">${stroke(path, '#22170f', 5)}</g>`).join(''),
    )
    .join(''),
);

const graduate = drawing(
  shape('M52 92v40c26 20 70 20 96 0V92z', { fill: '#3c4a78', shade: '#25305a', line: '#161d3a' }),
  shape('M100 42l88 40-88 40-88-40z', { fill: '#52639c', shade: '#323f70', line: '#161d3a' }, { light: [-4, -6] }),
  stroke('M100 82l62 18v34', '#e39a1c', 5),
  dot(100, 82, 6, '#ffd34d', 4),
  shape('M156 132h13l5 32h-22z', GOLD, { light: [-3, -3], width: 2.5 }),
);

const witch = drawing(
  shape(
    'M52 138C66 96 84 46 128 20c10-4 20 4 16 12-6 8-16 8-18 16 2 34 14 62 28 88z',
    { fill: '#6a3fa8', shade: '#43246f', line: '#241140' },
    { light: [-8, -5] },
  ),
  shape(
    'M58 118c30 10 60 10 90-2l6 20c-34 12-70 12-102 2z',
    { fill: '#ff9a2e', shade: '#dd6a10', line: '#7c3403' },
    { light: [-3, -4] },
  ),
  shape(
    'M100 148c-44 2-88-4-90-14s26-10 44-4c30 9 68 8 98-2 18-6 40-6 40 4s-48 15-92 16z',
    { fill: '#7a4dbd', shade: '#4d2b80', line: '#241140' },
    { light: [-3, -5] },
  ),
  shape('M92 116h22v20H92z', GOLD, { light: [-3, -3], width: 2.5 }),
  blob('M98 121h10v10H98z', '#dd6a10'),
);

const HATS: Record<HolidayId, string> = {
  newYear: santa,
  valentine: bow,
  defender: fieldCap,
  womensDay: wreath,
  cosmonautics: helmet,
  victory: ribbon,
  knowledge: graduate,
  halloween: witch,
};

export function hat(holiday: HolidayId): HTMLElement {
  const element = document.createElement('div');
  element.className = 'holiday-hat';
  element.innerHTML = HATS[holiday]; // markup from this file only
  return element;
}
