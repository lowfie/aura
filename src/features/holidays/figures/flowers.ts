import { wait } from '../../../core/async';
import { blob, drawing, shape, stroke, type Paint } from '../ink';
import { PICTURES } from '../pictures';
import { act, type Figure, type Part } from './figure';

const LEAF = { fill: '#6cc46f', shade: '#3c9150', line: '#1d5a33' };
const VASE = { fill: '#8fd0ff', shade: '#4f9be0', line: '#1f5794' };

/** A tulip whose stem leaves the vase at 100, 126. */
function tulip(name: string, x: number, y: number, paint: Paint): Part {
  const at = (path: string) =>
    path.replace(/X([-\d.]+) Y([-\d.]+)/g, (_, dx, dy) => `${x + Number(dx)} ${y + Number(dy)}`);
  const art = drawing(
    stroke(`M100 140C${100 + (x - 100) * 0.2} 110 ${x} 100 ${x} ${y + 16}`, LEAF.line, 7),
    stroke(`M100 140C${100 + (x - 100) * 0.2} 110 ${x} 100 ${x} ${y + 16}`, '#59b563', 3.5),
    shape(
      at(
        'MX-18 Y-22CX-24 Y0 X-16 Y20 X0 Y20CX16 Y20 X24 Y0 X18 Y-22CX13 Y-20 X10 Y-16 X8 Y-12CX6 Y-20 X3 Y-26 X0 Y-30CX-3 Y-26 X-6 Y-20 X-8 Y-12CX-10 Y-16 X-13 Y-20 X-18 Y-22z',
      ),
      paint,
      { light: [-6, -3] },
    ),
    stroke(at('MX-8 Y-12CX-9 Y-4 X-7 Y4 X-3 Y9MX8 Y-12CX9 Y-6 X8 Y0 X6 Y4'), paint.line, 2.5),
    stroke(at('MX-14 Y-8CX-15 Y-3 X-14 Y2 X-12 Y6'), '#fff', 3),
  );
  return { name, art, pivot: [100, 140], idle: 'sway' };
}

const leaves = drawing(
  shape('M96 142C70 130 52 106 46 78c26 8 46 32 54 62z', LEAF, { light: [-4, -5] }),
  shape('M104 142c26-10 42-32 50-60-26 6-48 28-54 58z', LEAF, { light: [-5, -4] }),
  stroke('M58 92c14 12 26 26 34 42M144 96c-14 10-26 22-34 38', LEAF.line, 2),
);
const vase = drawing(
  shape('M76 122h48c-1 10 2 14 8 22 12 18 4 46-14 46H82c-18 0-26-28-14-46 6-8 9-12 8-22z', VASE, { light: [-8, -5] }),
  shape('M72 116h56c4 0 4 10 0 10H72c-4 0-4-10 0-10z', VASE, { light: [-3, -3] }),
  blob('M66 158c22 9 46 9 68 0l1 9c-23 9-47 9-70 0z', '#ffffff', 0.85),
  stroke('M74 146c-4 6-6 12-5 19', '#fff', 4),
);

export const flowers: Figure = {
  size: 192,
  parts: [
    tulip('left', 62, 52, { fill: '#ffd95e', shade: '#f2a71e', line: '#96600a' }),
    tulip('right', 138, 54, { fill: '#c58cff', shade: '#8f4fd6', line: '#4e2485' }),
    { name: 'leaves', art: leaves, pivot: [100, 140] },
    tulip('middle', 100, 38, { fill: '#ff7fa8', shade: '#e33d74', line: '#8f1744' }),
    { name: 'vase', art: vase, pivot: [100, 190] },
  ],
  /** The vase almost tips over and the petals fly. */
  async play({ body, part, spray }) {
    const shed = (x: number, y: number) =>
      spray({
        pictures: PICTURES.petals,
        at: [x, y],
        count: 9,
        push: [0, -140],
        spread: 200,
        size: [16, 28],
        weight: 0.25,
      });
    body.style.transformOrigin = '50% 95%';
    const wobble = act(
      body,
      [0, 17, -13, 9, -6, 3, 0].map((angle) => ({ transform: `rotate(${angle}deg)` })),
      1900,
    );
    const bend = ['left', 'middle', 'right'].map((name) =>
      act(
        part(name),
        [0, -16, 13, -9, 6, -3, 0].map((angle) => ({ transform: `rotate(${angle}deg)` })),
        2100,
      ),
    );
    await wait(250);
    shed(138, 54);
    await wait(320);
    shed(62, 52);
    await wait(260);
    shed(100, 38);
    await Promise.all([wobble, ...bend]);
  },
};
