import { wait } from '../../../core/async';
import { drawing, shape, stroke } from '../ink';
import { act, type Figure, type Part } from './figure';

const RED = { fill: '#ff4d55', shade: '#c91f38', line: '#7a0d22' };
const GREEN = { fill: '#6cc46f', shade: '#3c9150', line: '#1d5a33' };
const RIBBON = { fill: '#ffb340', shade: '#e0801a', line: '#7d420a' };

/** A ragged round edge, as carnation petals have. */
function ruffle(x: number, y: number, radius: number, teeth: number): string {
  const points = Array.from({ length: teeth * 2 }, (_, i) => {
    const angle = (i / (teeth * 2)) * Math.PI * 2;
    const r = radius * (i % 2 ? 0.84 : 1.06);
    return `${(x + Math.cos(angle) * r).toFixed(1)} ${(y + Math.sin(angle) * r * 0.86).toFixed(1)}`;
  });
  return `M${points.join('L')}z`;
}

function carnation(name: string, x: number, y: number): Part {
  const stem = `M100 178C98 140 ${x} 110 ${x} ${y + 14}`;
  const art = drawing(
    stroke(stem, GREEN.line, 7),
    stroke(stem, '#59b563', 3.5),
    shape(`M${x - 11} ${y + 14}h22l-6 20h-10z`, GREEN, { light: [-3, -2] }),
    shape(ruffle(x, y, 27, 13), RED, { light: [-6, -6] }),
    stroke(ruffle(x - 1, y - 3, 16, 9), RED.line, 2),
    stroke(ruffle(x - 1, y - 5, 7, 5), RED.line, 2),
    stroke(`M${x - 17} ${y - 7}l5-6`, '#ffc2c2', 3),
  );
  return { name, art, pivot: [100, 178], idle: 'sway' };
}

const bow = drawing(
  stroke('M88 186l8-26M112 186l-8-26', GREEN.line, 6),
  shape('M98 156c-10-14-30-14-32-4s18 16 32 8zM102 156c10-14 30-14 32-4s-18 16-32 8z', RIBBON, { light: [-3, -3] }),
  shape('M96 162l-16 26 10-1 5 6 9-28zM104 162l16 26-10-1-5 6-9-28z', RIBBON, { light: [-3, -2] }),
  stroke('M88 172l-4 8M112 172l4 8', '#33241a', 2.5),
  shape('M93 152h14v13H93z', RIBBON, { light: [-3, -3] }),
);

export const carnations: Figure = {
  size: 192,
  parts: [
    carnation('left', 58, 62),
    carnation('right', 142, 62),
    carnation('middle', 100, 34),
    { name: 'bow', art: bow, pivot: [100, 160] },
  ],
  /** They bow, and salutes go up. */
  async play({ part, salute }) {
    const bend = ['left', 'middle', 'right'].map((name) =>
      act(
        part(name),
        [0, 9, -8, 5, -3, 0].map((angle) => ({ transform: `rotate(${angle}deg)` })),
        2200,
      ),
    );
    for (let i = 0; i < 5; i++) {
      salute();
      await wait(330);
    }
    await Promise.all(bend);
  },
};
