import { wait } from '../../../core/async';
import { blob, dot, drawing, eyes, shape, stroke } from '../ink';
import { PICTURES } from '../pictures';
import { act, repeat, type Figure } from './figure';

const WHITE = { fill: '#ffffff', shade: '#c3d1e8', line: '#2f3f63' };
const RED = { fill: '#ff5f57', shade: '#d02f42', line: '#7a1530' };
const STEEL = { fill: '#b9c6da', shade: '#8495b0', line: '#2f3f63' };

const hull = drawing(
  shape('M74 104c-22 12-32 32-30 66 10-12 20-16 34-18zM126 104c22 12 32 32 30 66-10-12-20-16-34-18z', RED, {
    light: [-5, -5],
  }),
  shape('M82 152h36l5 16H77z', STEEL, { light: [-5, -3] }),
  shape('M100 4c26 26 38 58 38 92 0 22-5 42-14 60H76c-9-18-14-38-14-60 0-34 12-66 38-92z', WHITE, { light: [-12, -3] }),
  shape('M100 4c13 13 23 28 29 44-19 6-39 6-58 0C77 32 87 17 100 4z', RED, { light: [-7, -2] }),
  stroke('M65 128c23 7 47 7 70 0M70 144c20 5 40 5 60 0', RED.shade, 5),
  // Porthole with the pilot
  shape('M100 62a25 25 0 1 1 0 50 25 25 0 0 1 0-50z', STEEL, { light: [-4, -4] }),
  shape(
    'M100 69a18 18 0 1 1 0 36 18 18 0 0 1 0-36z',
    { fill: '#5aa9f5', shade: '#2d6fc4', line: '#2f3f63' },
    { light: [-4, -4] },
  ),
  shape(
    'M86 80l1-9 8 5h10l8-5 1 9c4 8 0 19-14 19s-18-11-14-19z',
    { fill: '#ffc27a', shade: '#ef9540', line: '#8a4a12' },
    { light: [-2, -2], width: 2 },
  ),
  blob('M97 90h6l-3 4z', '#8a4a12'),
  stroke('M79 32c4-8 8-13 12-17', '#ffd0cc', 5),
);
const flame = drawing(
  shape(
    'M80 168c-6 16 2 30 20 46 18-16 26-30 20-46z',
    { fill: '#ffb52e', shade: '#ff7a2e', line: '#c9410f' },
    { light: [-3, -4] },
  ),
  blob('M90 169c-3 10 1 18 10 28 9-10 13-18 10-28z', '#fff2a8'),
);
const fin = drawing(shape('M94 132h12l3 46c-5 6-13 6-18 0z', RED, { light: [-4, -2] }));

export const rocket: Figure = {
  size: 196,
  parts: [
    { name: 'flame', art: flame, pivot: [100, 166] },
    { name: 'hull', art: hull, pivot: [100, 168] },
    { name: 'eyes', art: drawing(eyes(100, 85, 13, 2.4), dot(100, 91, 1, '#8a4a12')), pivot: [100, 85], idle: 'blink' },
    { name: 'fin', art: fin, pivot: [100, 168] },
  ],
  /** A real start: ignition, smoke, away beyond the edge of the screen, and a landing on the engine. */
  play: ({ fly }) =>
    fly(async ({ body, part, spray }, box) => {
      const flame = part('flame');
      const away = `translateY(${-(box.y + box.height + 80)}px)`;
      const smoke = (count: number, side: number) =>
        spray({
          pictures: PICTURES.smoke,
          at: [100, 186],
          count,
          push: [0, -10],
          spread: side,
          size: [22, 44],
          weight: -0.05,
          growth: 34,
        });
      const fire = () =>
        spray({
          pictures: PICTURES.fire,
          at: [100, 188],
          count: 2,
          push: [0, 330],
          spread: 50,
          size: [14, 30],
          weight: 0,
          growth: -12,
        });

      const flicker = flame.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.86, 1.25)' }], {
        duration: 90,
        iterations: Infinity,
        direction: 'alternate',
      });
      flame.style.opacity = '1';

      const stopSmoke = repeat(60, () => smoke(2, 210));
      const shake = Array.from({ length: 24 }, (_, i) => ({
        transform: `translate(${i % 2 ? 2.5 : -2.5}px, ${-i / 8}px)`,
      }));
      await act(body, shake, 1100, 'linear');
      stopSmoke();
      const stopFire = repeat(35, fire);
      await act(
        body,
        [{ transform: 'translateY(-3px)' }, { transform: away }],
        1700,
        'cubic-bezier(0.6, 0, 0.95, 0.6)',
      );
      stopFire();

      body.style.visibility = 'hidden';
      await wait(900);
      body.style.visibility = '';
      const stopBrake = repeat(45, fire);
      setTimeout(() => smoke(16, 330), 1750);
      await act(body, [{ transform: away }, { transform: 'none' }], 2300, 'cubic-bezier(0.15, 0.6, 0.35, 1)');
      stopBrake();
      flicker.cancel();
      flame.style.opacity = '';
      body.style.transformOrigin = '50% 95%';
      await act(body, [{ transform: 'none' }, { transform: 'scale(1.06, 0.93)' }, { transform: 'none' }], 350);
    }),
};
