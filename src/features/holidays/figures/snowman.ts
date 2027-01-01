import { blob, dot, drawing, eyes, shape, stroke } from '../ink';
import { PICTURES } from '../pictures';
import { act, type Actor, type Figure } from './figure';

const SNOW = { fill: '#ffffff', shade: '#bcd3f5', line: '#5474ad' };
const WOOL = { fill: '#ff5b5b', shade: '#d22f46', line: '#8a1730' };
const COAL = '#2a3045';

const arm = (path: string) => stroke(path, '#5a3620', 5) + stroke(path, '#94603a', 2);

const bottom = drawing(
  shape('M99 102c28-1 48 18 48 43 0 28-20 45-48 45s-47-17-47-44c0-25 19-43 47-44z', SNOW, { light: [-10, -9] }),
  stroke('M66 128c3-7 8-11 14-14', '#fff', 5),
);
const middle = drawing(
  arm('M70 82C58 80 48 74 38 62M50 73l-13 2M43 67l1-13'),
  arm('M130 82c12-2 22-9 31-22M150 72l13 1M156 66l-2-13'),
  shape('M100 55c21 0 35 13 35 31 0 19-14 31-35 31S65 105 65 86c0-18 14-31 35-31z', SNOW, { light: [-8, -7] }),
  dot(100, 88, 3.5, COAL),
  dot(100, 101, 3.5, COAL),
);
const head = drawing(
  shape('M100 15c17 0 28 11 28 26S117 67 100 67 72 56 72 41s11-26 28-26z', SNOW, { light: [-6, -5] }),
  blob('M78 47c3-2 7-1 8 1s-3 4-6 3-4-2-2-4zM114 48c1-2 5-3 8-1s0 4-2 4-7-1-6-3z', '#ffb3c1', 0.9),
  stroke('M89 54c6 6 16 6 22 0', COAL, 3),
  shape(
    'M97 42c4-2 8-1 9 1l23 9-24 2c-7 1-12-9-8-12z',
    { fill: '#ffa143', shade: '#ee7420', line: '#99400c' },
    { light: [-2, -3], width: 2.5 },
  ),
  // The scarf
  shape('M113 66l12 4 6 32-6-3-4 5-4-5-5 3z', WOOL, { light: [-4, -2] }),
  shape('M71 58c18 11 40 11 58 0 5 4 6 10 3 15-20 11-44 11-64 0-3-5-2-11 3-15z', WOOL, { light: [-2, -5] }),
  stroke('M83 66l-2 11M95 69l-1 11M107 69l1 11', '#ffd0d0', 3),
);
const hat = drawing(
  shape(
    'M76 24C76 4 88-1 101 0c14 1 24 8 24 24z',
    { fill: '#4f6fd0', shade: '#2f489c', line: '#1d2d68' },
    { light: [-5, -2] },
  ),
  stroke('M88 6l-3 12M101 4v14M114 7l3 11', '#8fa9f0', 3),
  shape(
    'M74 19c17-6 36-6 53 0 5 3 4 11-1 12-17-5-34-5-51 0-5-1-6-9-1-12z',
    { fill: '#ffffff', shade: '#cfdcf5', line: '#1d2d68' },
    { light: [-2, -4] },
  ),
);

export const snowman: Figure = {
  size: 190,
  parts: [
    { name: 'bottom', art: bottom, pivot: [100, 190], idle: 'breathe' },
    { name: 'middle', art: middle, pivot: [100, 86] },
    {
      name: 'head',
      art: head,
      pivot: [100, 42],
      children: [{ name: 'eyes', art: drawing(eyes(99, 36, 22, 3.6)), pivot: [100, 36], idle: 'blink' }],
    },
    { name: 'hat', art: hat, pivot: [100, 24] },
  ],
  play: fallApart,
};

/** He falls to pieces, looks around puzzled, and hops back together. */
async function fallApart({ part, spray }: Actor): Promise<void> {
  const puff = (x: number, y: number, count = 9) =>
    spray({ pictures: PICTURES.snow, at: [x, y], count, push: [0, -130], spread: 150, size: [6, 16] });
  const FALL = 'cubic-bezier(0.5, 0, 0.9, 0.6)';
  const T = 4600;

  setTimeout(() => puff(100, 110, 14), 420);
  setTimeout(() => puff(30, 185), 1000);
  setTimeout(() => puff(170, 185), 900);
  setTimeout(() => puff(100, 100), 3300);
  setTimeout(() => puff(100, 66), 3800);

  await Promise.all([
    act(
      part('bottom'),
      [
        { transform: 'none' },
        { transform: 'scale(1.06, 0.94) rotate(-2deg)', offset: 0.06 },
        { transform: 'scale(0.97, 1.03) rotate(2deg)', offset: 0.1 },
        { transform: 'scale(1.08, 0.9)', offset: 0.17 },
        { transform: 'none', offset: 0.24 },
        { transform: 'none', offset: 0.69 },
        { transform: 'scale(1.07, 0.92)', offset: 0.73 },
        { transform: 'none', offset: 0.8 },
        { transform: 'none' },
      ],
      T,
    ),
    act(
      part('middle'),
      [
        { transform: 'none' },
        { transform: 'translate(4%, 0) rotate(8deg)', offset: 0.08, easing: FALL },
        { transform: 'translate(33%, 37%) rotate(95deg)', offset: 0.2 },
        { transform: 'translate(40%, 34%) rotate(125deg)', offset: 0.24, easing: FALL },
        { transform: 'translate(45%, 37%) rotate(150deg)', offset: 0.28 },
        { transform: 'translate(45%, 37%) rotate(150deg)', offset: 0.6, easing: 'ease-out' },
        { transform: 'translate(20%, -14%) rotate(50deg)', offset: 0.66, easing: 'ease-in' },
        { transform: 'none', offset: 0.72 },
        { transform: 'scale(1.06, 0.92)', offset: 0.74 },
        { transform: 'none', offset: 0.78 },
        { transform: 'none' },
      ],
      T,
    ),
    act(
      part('head'),
      [
        { transform: 'none' },
        { transform: 'translate(-3%, 0) rotate(-10deg)', offset: 0.08, easing: FALL },
        { transform: 'translate(-34%, 62%) rotate(-170deg)', offset: 0.22 },
        { transform: 'translate(-43%, 57%) rotate(-250deg)', offset: 0.27, easing: FALL },
        { transform: 'translate(-50%, 62%) rotate(-345deg)', offset: 0.33 },
        { transform: 'translate(-50%, 62%) rotate(-372deg)', offset: 0.42 },
        { transform: 'translate(-50%, 62%) rotate(-348deg)', offset: 0.52 },
        { transform: 'translate(-50%, 62%) rotate(-360deg)', offset: 0.7, easing: 'ease-out' },
        { transform: 'translate(-24%, -16%) rotate(-360deg)', offset: 0.77, easing: 'ease-in' },
        { transform: 'translate(0, 0) rotate(-360deg)', offset: 0.83 },
        { transform: 'translate(0, 0) rotate(-360deg) scale(1.08, 0.9)', offset: 0.85 },
        { transform: 'translate(0, 0) rotate(-360deg)', offset: 0.89 },
        { transform: 'translate(0, 0) rotate(-360deg)' },
      ],
      T,
    ),
    act(
      part('hat'),
      [
        { transform: 'none' },
        { transform: 'translate(0, -4%)', offset: 0.08, easing: 'ease-out' },
        { transform: 'translate(3%, -26%) rotate(140deg)', offset: 0.16, easing: 'ease-in' },
        { transform: 'translate(2%, 40%) rotate(352deg)', offset: 0.3 },
        { transform: 'translate(2%, 38%) rotate(364deg)', offset: 0.33 },
        { transform: 'translate(2%, 40%) rotate(356deg)', offset: 0.36 },
        { transform: 'translate(2%, 40%) rotate(356deg)', offset: 0.6, easing: 'ease-out' },
        { transform: 'translate(0, -34%) rotate(360deg)', offset: 0.74 },
        { transform: 'translate(0, -30%) rotate(360deg)', offset: 0.84, easing: 'ease-in' },
        { transform: 'translate(0, 1.5%) rotate(360deg)', offset: 0.93 },
        { transform: 'rotate(360deg)' },
      ],
      T,
    ),
  ]);
}
