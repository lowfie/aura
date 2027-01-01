import { wait } from '../../../core/async';
import { blob, dot, drawing, shape, stroke } from '../ink';
import { PICTURES } from '../pictures';
import { act, repeat, type Figure } from './figure';

const GREEN = { fill: '#7fae6a', shade: '#54834a', line: '#2a4a2b' };
const RED = { fill: '#ff5b5b', shade: '#cf2c3e', line: '#7d1526' };
const GLASS = { fill: '#c4ecff', shade: '#7cc4ee', line: '#2a5d85' };

const body = drawing(
  // Wheels
  stroke('M112 146l5 26M126 144l-3 28M42 140l-3 20', '#39424f', 5),
  shape(
    'M120 164a11 11 0 1 1 0 22 11 11 0 0 1 0-22z',
    { fill: '#5b6472', shade: '#39424f', line: '#1b212b' },
    { light: [-3, -3] },
  ),
  dot(120, 175, 4, '#d5dde8'),
  shape(
    'M38 156a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
    { fill: '#5b6472', shade: '#39424f', line: '#1b212b' },
    { light: [-2, -2] },
  ),
  // Tail
  shape('M22 112C14 92 12 78 16 68c12 0 24 10 34 34z', RED, { light: [-5, -4] }),
  shape('M14 112c-8 2-10 8-6 12 14 2 28 1 40-4z', GREEN, { light: [-3, -4] }),
  // Fuselage
  shape('M20 106c30-10 70-20 112-20 26 0 42 12 42 30 0 17-16 30-44 32-40 2-86-14-110-32-4-4-4-8 0-10z', GREEN, {
    light: [-4, -10],
  }),
  blob('M154 91c12 4 20 13 20 25 0 13-9 23-24 28 6-16 8-34 4-53z', '#ff5b5b'),
  // Cockpit
  shape('M84 90c4-22 20-30 36-28 12 2 20 10 24 25-18-3-40-2-60 3z', GLASS, { light: [-4, -4] }),
  stroke('M112 62l3 24', GLASS.line, 3),
  stroke('M94 80c3-6 6-9 11-11', '#fff', 4),
  // Star
  shape('M66 104l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z', RED, { light: [-2, -2], width: 2 }),
  // Wing
  shape('M92 122c20-4 42-3 52 2 3 5 0 9-6 10-22 5-52 12-76 14 4-10 14-22 30-26z', GREEN, { light: [-3, -6] }),
);
const propeller = drawing(
  shape(
    'M174 108c10 0 14 4 14 9s-4 9-14 9z',
    { fill: '#ffd166', shade: '#e09a22', line: '#8a5608' },
    { light: [-2, -3] },
  ),
  shape(
    'M180 114c-8-14-8-36 0-46 8 10 8 32 0 46zM180 120c-8 14-8 36 0 46 8-10 8-32 0-46z',
    { fill: '#e2e8f0', shade: '#a9b5c6', line: '#39424f' },
    { light: [-3, 0] },
  ),
);

export const plane: Figure = {
  size: 184,
  parts: [
    { name: 'body', art: body, pivot: [100, 186] },
    { name: 'propeller', art: propeller, pivot: [180, 117] },
  ],
  /** Takes off to the right, comes back from the left and lands. */
  play: ({ fly }) =>
    fly(async ({ body: plane, part, spray }, box) => {
      const spin = part('propeller').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(-1)' }], {
        duration: 90,
        iterations: Infinity,
        direction: 'alternate',
      });
      const stopSmoke = repeat(55, () =>
        spray({
          pictures: PICTURES.smoke,
          at: [8, 118],
          count: 1,
          push: [-70, 0],
          spread: 18,
          size: [12, 22],
          weight: -0.06,
          growth: 20,
        }),
      );
      const out = 1920 - box.x + 80;
      const back = -(box.x + box.width + 80);
      await act(plane, [{ transform: 'none' }, { transform: 'translate(-10px, 2px)' }, { transform: 'none' }], 500);
      await act(
        plane,
        [
          { transform: 'none', easing: 'ease-in' },
          { transform: `translate(${out * 0.35}px, -20px) rotate(-14deg)`, offset: 0.55, easing: 'linear' },
          { transform: `translate(${out}px, -190px) rotate(-22deg)` },
        ],
        1300,
      );
      plane.style.visibility = 'hidden';
      await wait(500);
      plane.style.visibility = '';
      await act(
        plane,
        [
          { transform: `translate(${back}px, -330px) rotate(6deg)`, easing: 'linear' },
          { transform: `translate(${back * 0.62}px, -300px) rotate(-6deg)`, offset: 0.35, easing: 'linear' },
          { transform: `translate(${back * 0.22}px, -90px) rotate(14deg)`, offset: 0.76, easing: 'ease-out' },
          { transform: 'translate(-46px, 0) rotate(-5deg)', offset: 0.92, easing: 'ease-out' },
          { transform: 'none' },
        ],
        3400,
      );
      stopSmoke();
      spin.cancel();
    }),
};
