import { wait } from '../../../core/async';
import { blob, drawing, shape, stroke } from '../ink';
import { PICTURES } from '../pictures';
import { act, type Figure } from './figure';

const PEEL = { fill: '#ff9d3c', shade: '#e0651a', line: '#7d300a' };
const STEM = { fill: '#7fb05a', shade: '#4f8038', line: '#2a4a1c' };
const CUT = '#5a1f06';

const EYES = 'M52 104l34-14 2 26c-14 6-28 2-36-12zM148 104l-34-14-2 26c14 6 28 2 36-12z';
const MOUTH = 'M46 132c10 6 18 8 26 9l4-9 9 11c10 1 20 1 30 0l9-11 4 9c8-1 16-3 26-9-6 28-28 42-54 42s-48-14-54-42z';

const inside = drawing(
  blob('M60 74c14-10 66-10 80 0 6 8-10 14-40 14S54 82 60 74z', '#ffd84d'),
  stroke('M60 76c8 12 72 12 80 0', CUT, 3),
);
const body = drawing(
  shape(
    'M100 74c14-8 34-8 46-2 26 6 44 28 44 58 0 36-24 58-52 58-14 0-22-2-38-2s-24 2-38 2c-28 0-52-22-52-58 0-30 18-52 44-58 12-6 32-6 46 2z',
    PEEL,
    { light: [-12, -10] },
  ),
  stroke('M62 78c-22 24-24 76-6 104M138 78c22 24 24 76 6 104M100 78c-4 6-5 10-5 14', '#c9550f', 3),
  stroke('M28 108c3-10 9-17 17-22', '#ffd9a3', 7),
);
const face = drawing(
  shape(EYES, { fill: '#ffe45c', shade: '#ffb01f', line: CUT }, { light: [3, 5], width: 4 }),
  shape(MOUTH, { fill: '#ffe45c', shade: '#ffb01f', line: CUT }, { light: [3, 6], width: 4 }),
);
const lid = drawing(
  shape('M94 58c0-16-4-28-14-36 10-8 22-8 26-4 4 12 6 26 6 40z', STEM, { light: [-4, -2] }),
  shape('M58 74c4-14 22-22 42-22s38 8 42 22l-12 8-10-4-10 8-10-6-10 6-10-8-10 4z', PEEL, { light: [-7, -6] }),
);

export const pumpkin: Figure = {
  size: 184,
  parts: [
    { name: 'inside', art: inside, pivot: [100, 80] },
    {
      name: 'body',
      art: body,
      pivot: [100, 188],
      children: [{ name: 'face', art: face, pivot: [100, 130], idle: 'flicker' }],
    },
    { name: 'lid', art: lid, pivot: [100, 76] },
  ],
  /** The lid flies off and lets the bats out. */
  async play({ part, spray }) {
    const squash = act(
      part('body'),
      ['none', 'scale(1.08, 0.88)', 'scale(0.95, 1.08)', 'scale(1.03, 0.97)', 'none'].map((transform) => ({
        transform,
      })),
      800,
    );
    await wait(190);
    const bats = (count: number) =>
      spray({
        pictures: PICTURES.bats,
        at: [100, 70],
        count,
        push: [0, -420],
        spread: 300,
        size: [34, 62],
        weight: -0.25,
      });
    bats(7);
    setTimeout(() => bats(5), 260);
    spray({
      pictures: PICTURES.fire,
      at: [100, 74],
      count: 14,
      push: [0, -200],
      spread: 110,
      size: [10, 22],
      weight: 0.2,
    });
    await Promise.all([
      squash,
      act(
        part('lid'),
        [
          { transform: 'none', easing: 'ease-out' },
          { transform: 'translate(14%, -62%) rotate(200deg)', offset: 0.42, easing: 'ease-in' },
          { transform: 'translate(0, 0) rotate(360deg)', offset: 0.8 },
          { transform: 'translate(0, -7%) rotate(354deg)', offset: 0.88 },
          { transform: 'rotate(360deg)' },
        ],
        1900,
      ),
    ]);
  },
};
