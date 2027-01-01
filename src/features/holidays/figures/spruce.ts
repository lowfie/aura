import { dot, drawing, shape, stroke } from '../ink';
import { PICTURES } from '../pictures';
import { act, type Figure } from './figure';

const NEEDLES = { fill: '#3fae6a', shade: '#1f7c4b', line: '#0f4a30' };
const SNOW = { fill: '#ffffff', shade: '#c5daf7', line: '#5474ad' };

const toy = (x: number, y: number, fill: string, line: string) =>
  shape(`M${x} ${y - 6}a6 6 0 1 1 0 12 6 6 0 0 1 0-12z`, { fill, shade: line, line }, { light: [-2, -2], width: 2 }) +
  dot(x - 2, y - 2, 1.5, '#fff');

const tree = drawing(
  shape('M90 160h20l3 30H87z', { fill: '#a8703f', shade: '#7a4a25', line: '#4a2a12' }),
  shape(
    'M100 92c14 24 34 42 60 56-3 8-9 10-16 9 1 6-6 9-14 5-3 7-12 8-17 2-5 6-17 6-22 0-6 6-15 4-18-3-8 4-15 0-14-6-7 1-13-1-16-8 25-14 44-31 57-55z',
    NEEDLES,
    { light: [-10, -5] },
  ),
  shape(
    'M48 147c10-6 18-12 26-20 5 5 11 6 16 3 6 5 14 5 20 0 5 3 11 1 15-4 8 8 17 15 27 21-7 4-14 3-18-2-5 5-13 4-16-2-5 5-13 5-18 0-5 5-13 4-17-1-4 6-12 6-16 1-5 6-12 8-19 4z',
    SNOW,
    { light: [-3, -4], width: 2.5 },
  ),
  shape(
    'M100 50c12 24 28 40 48 52-3 7-9 8-15 6-1 6-9 8-14 4-4 6-14 6-19 0-5 6-15 5-18-1-6 4-13 1-14-5-6 2-12 0-15-6 21-11 36-27 47-50z',
    NEEDLES,
    { light: [-9, -5] },
  ),
  shape(
    'M60 102c8-5 15-11 20-18 5 4 10 4 14 1 5 4 11 4 15-1 3 3 8 3 12 0 6 7 12 13 20 18-6 4-12 2-15-2-4 4-11 3-13-2-4 5-11 4-14 0-5 4-11 4-14-1-3 5-10 5-13 1-3 4-8 6-12 4z',
    SNOW,
    { light: [-3, -4], width: 2.5 },
  ),
  shape(
    'M100 16c8 20 20 34 36 44-3 6-8 7-13 5-2 5-9 6-13 2-4 5-13 5-17 0-5 4-11 2-13-3-5 2-10 0-13-5 16-10 26-23 33-43z',
    NEEDLES,
    { light: [-7, -4] },
  ),
  shape('M83 49c4-6 8-13 10-20l7-13 8 14c3 7 6 13 11 19-4 4-8 3-11 0-3 4-8 3-10 0-4 4-10 4-15 0z', SNOW, {
    light: [-3, -3],
    width: 2.5,
  }),
  toy(82, 72, '#ffd84d', '#c98a14'),
  toy(117, 66, '#ff5b6b', '#b01c3c'),
  toy(70, 118, '#5cc3ff', '#1f6fb5'),
  toy(104, 116, '#ffd84d', '#c98a14'),
  toy(136, 122, '#c77dff', '#7434ad'),
  toy(84, 164, '#ff5b6b', '#b01c3c'),
  toy(121, 168, '#5cc3ff', '#1f6fb5'),
);
const star = drawing(
  shape(
    'M100-4l6 12 14 2-10 9 3 14-13-7-13 7 3-14-10-9 14-2z',
    { fill: '#ffe066', shade: '#ffb91f', line: '#a5690a' },
    { light: [-3, -3], width: 2.5 },
  ),
  stroke('M97 8l-4 1', '#fff', 2.5),
);

export const spruce: Figure = {
  size: 200,
  parts: [
    {
      name: 'tree',
      art: tree,
      pivot: [100, 190],
      idle: 'sway',
      children: [{ name: 'star', art: star, pivot: [100, 16], idle: 'flicker' }],
    },
  ],
  /** She shivers and drops her snow. */
  async play({ part, spray }) {
    for (const [i, y] of [30, 80, 130].entries())
      setTimeout(
        () =>
          spray({
            pictures: PICTURES.snow,
            at: [100, y],
            count: 14,
            push: [0, -60],
            spread: 150 + i * 60,
            size: [6, 18],
          }),
        120 + i * 130,
      );
    const lean = [0, 7, -6, 5, -4, 3, -1.5, 0];
    await Promise.all([
      act(
        part('tree'),
        lean.map((angle) => ({ transform: `rotate(${angle}deg)` })),
        1300,
      ),
      act(
        part('star'),
        [{ transform: 'none' }, { transform: 'scale(1.7) rotate(180deg)' }, { transform: 'rotate(360deg)' }],
        1300,
      ),
    ]);
  },
};
