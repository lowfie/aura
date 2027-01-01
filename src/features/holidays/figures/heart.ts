import { wait } from '../../../core/async';
import { blob, drawing, eyes, shape, stroke } from '../ink';
import { PICTURES } from '../pictures';
import { act, type Figure } from './figure';

const RED = { fill: '#ff5c7c', shade: '#d92350', line: '#8c1034' };
const limb = (path: string) => stroke(path, RED.line, 6);

const body = drawing(
  limb('M80 158l-6 26h-9M120 158l6 26h9'),
  limb('M38 104C24 108 18 98 20 86M162 104c14 4 20-6 18-18'),
  shape(
    'M100 172C54 142 30 114 30 80c0-24 17-41 38-41 14 0 25 7 32 20 7-13 18-20 32-20 21 0 38 17 38 41 0 34-24 62-70 92z',
    RED,
    { light: [-11, -9] },
  ),
  stroke('M46 78c0-11 7-20 18-22', '#ffd3dc', 7),
  blob('M58 100c4-4 13-3 14 1s-5 6-9 6-8-4-5-7zM128 101c1-4 10-5 14-1s-1 7-5 7-10-2-9-6z', '#ff9db0'),
  stroke('M86 102c7 9 21 9 28 0', RED.line, 4),
);

export const heart: Figure = {
  size: 176,
  parts: [
    {
      name: 'body',
      art: body,
      pivot: [100, 184],
      idle: 'breathe',
      children: [{ name: 'eyes', art: drawing(eyes(100, 86, 42, 6)), pivot: [100, 86], idle: 'blink' }],
    },
  ],
  /** Beats faster and faster, bursts with love, and grows again. */
  async play({ part, spray }) {
    const body = part('body');
    const beat = [1, 1.12, 0.97, 1.18, 0.96, 1.3, 1.36].map((scale) => ({ transform: `scale(${scale})` }));
    await act(body, beat, 1000, 'ease-in-out');
    spray({
      pictures: PICTURES.hearts,
      at: [100, 100],
      count: 26,
      push: [0, -190],
      spread: 330,
      size: [16, 40],
      weight: 0.35,
    });
    await act(
      body,
      [
        { transform: 'scale(1.36)', opacity: 1 },
        { transform: 'scale(0.1)', opacity: 0 },
      ],
      140,
    );
    body.style.opacity = '0';
    await wait(650);
    body.style.opacity = '';
    await act(
      body,
      [0, 1.15, 0.94, 1.03, 1].map((scale) => ({ transform: `scale(${scale})` })),
      700,
      'ease-out',
    );
  },
};
