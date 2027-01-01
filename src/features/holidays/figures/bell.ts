import { dot, drawing, shape, stroke } from '../ink';
import { PICTURES } from '../pictures';
import { act, type Figure } from './figure';

const GOLD = { fill: '#ffd357', shade: '#eb9d1f', line: '#87500a' };
const RED = { fill: '#ff5b5b', shade: '#cf2c3e', line: '#7d1526' };
const WOOD = { fill: '#b9743c', shade: '#874c1f', line: '#4d260c' };

const clapper = drawing(shape('M100 158a13 13 0 1 1 0 26 13 13 0 0 1 0-26z', GOLD, { light: [-3, -3] }));
const body = drawing(
  shape('M91 58c-6-16-8-34-3-48 4-8 20-8 24 0 5 14 3 32-3 48z', WOOD, { light: [-5, -3] }),
  shape(
    'M100 54c26 0 38 18 41 44 3 28 9 44 23 58 5 7 1 14-7 14H43c-8 0-12-7-7-14 14-14 20-30 23-58 3-26 15-44 41-44z',
    GOLD,
    { light: [-13, -5] },
  ),
  stroke('M46 150c36 7 72 7 108 0', GOLD.line, 3),
  stroke('M74 80c-4 8-5 18-6 30', '#fff6d0', 8),
  dot(68, 124, 4, '#fff6d0'),
  // Bow
  shape('M96 58C78 38 52 40 52 54s26 20 44 10zM104 58c18-20 44-18 44-4s-26 20-44 10z', RED, { light: [-4, -4] }),
  shape('M94 62L74 98l14-3 8 9 8-38zM106 62l20 36-14-3-8 9-8-38z', RED, { light: [-4, -2] }),
  shape('M91 50h18v18H91z', RED, { light: [-4, -4] }),
);

export const bell: Figure = {
  size: 184,
  parts: [
    { name: 'clapper', art: clapper, pivot: [100, 14] },
    { name: 'body', art: body, pivot: [100, 14] },
  ],
  /** Rings, and shakes the leaves down. */
  async play({ part, spray }) {
    const swing = (reach: number) =>
      [0, 24, -21, 17, -13, 9, -5, 2, 0].map((angle) => ({ transform: `rotate(${angle * reach}deg)` }));
    for (const [i, x] of [30, 170, 50].entries())
      setTimeout(
        () =>
          spray({
            pictures: PICTURES.leaves,
            at: [x, 120],
            count: 7,
            push: [x < 100 ? -120 : 120, -190],
            spread: 130,
            size: [22, 36],
            weight: 0.4,
          }),
        250 + i * 330,
      );
    await Promise.all([
      act(part('body'), swing(1), 2600, 'ease-in-out'),
      act(part('clapper'), swing(0.82), 2600, 'ease-in-out'),
    ]);
  },
};
