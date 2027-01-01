/** Small drawings that fall, fly and scatter. */
import { blob, dot, picture, shape, stroke, type Paint } from './ink';

const thin = { light: [-3, -2.5], width: 1.8 } as const;

/** A soft round spot; the core is the part without fading. */
const spot = (color: string, core: number) =>
  picture(
    `<radialGradient id="g"><stop offset="${core}" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
     <circle cx="20" cy="20" r="20" fill="url(#g)"/>`,
  );

const heart = (paint: Paint) =>
  picture(
    shape(
      'M20 35C9 27 4 21 4 14c0-5 4-9 8.5-9 3.5 0 6 2 7.5 5 1.5-3 4-5 7.5-5C32 5 36 9 36 14c0 7-5 13-16 21z',
      paint,
      thin,
    ),
    stroke('M9 13c0-2 1.5-3.5 3.5-3.5', '#fff', 2),
  );

const petal = (paint: Paint) =>
  picture(shape('M20 4c10 6 12 21 1 32C8 28 9 11 20 4z', paint, thin), stroke('M20 11c1 6 1 12 0 18', paint.line, 1));

const leaf = (paint: Paint) =>
  picture(
    shape(
      'M20 3l3 6 4-1.5-.5 6 4-2.5 1.5 3 5-.5-2 4.5 2.5 2-7 5 .5 3-9-1.5-9 1.5.5-3-7-5 2.5-2-2-4.5 5 .5 1.5-3 4 2.5-.5-6 4 1.500z',
      paint,
      thin,
    ),
    stroke('M20 12v25M20 26l8-7M20 26l-8-7', paint.line, 1.5),
  );

const confetti = (fill: string) => picture(`<rect x="7" y="14" width="26" height="12" rx="3" fill="${fill}"/>`);

const PLANETS = {
  blue: { fill: '#5fb8ff', shade: '#2d7fd6', line: '#174a8c' },
  red: { fill: '#ff9d6b', shade: '#d9603a', line: '#8a3018' },
  gold: { fill: '#ffdf9a', shade: '#e8ad58', line: '#8f5b1c' },
};
const globe = 'M20 5a15 15 0 1 1 0 30 15 15 0 0 1 0-30z';
const planets = [
  picture(
    shape(globe, PLANETS.blue, thin),
    blob('M11 13c4-4 9-3 10 0s-4 3-4 6-5 3-7 0-1-4 1-6zM23 22c4-2 8 0 8 3s-4 6-7 5-4-6-1-8z', '#7ddb7a'),
  ),
  picture(
    shape(globe, PLANETS.red, thin),
    dot(14, 15, 3, '#d9603a'),
    dot(24, 23, 4, '#d9603a'),
    dot(24, 12, 2, '#d9603a'),
  ),
  picture(
    stroke('M7 24C-2 31 6 33 20 26', PLANETS.gold.line, 5),
    shape('M20 10a10 10 0 1 1 0 20 10 10 0 0 1 0-20z', PLANETS.gold, thin),
    stroke('M3 28c2 4 12 2 21-4S39 11 36 9c-1-1-4-1-7 1', PLANETS.gold.line, 5),
    stroke('M3 28c2 4 12 2 21-4S39 11 36 9c-1-1-4-1-7 1', '#fff0cf', 2.5),
  ),
];

const bat = picture(
  shape(
    'M20 14l2-4 1.5 4c3-4 8-6 15-5-3 2-4 5-4 9-3-1-5 0-6 3-3-1-5 1-8.5 7-3.5-6-5.5-8-8.5-7-1-3-3-4-6-3 0-4-1-7-4-9 7-1 12 1 15 5l1.5-4z',
    { fill: '#6b4f8f', shade: '#483163', line: '#221433' },
    thin,
  ),
  dot(18, 17, 1.2, '#ffd84d'),
  dot(22, 17, 1.2, '#ffd84d'),
);

export const PICTURES = {
  snow: [spot('#fff', 0.5)],
  stars: [spot('#fff', 0.2), spot('#cfe0ff', 0.2)],
  sparks: ['#ffcf5c', '#ff5f6d', '#5cc8ff', '#7dff9a', '#ffffff'].map((color) => spot(color, 0.35)),
  fire: ['#fff3b0', '#ffc23d', '#ff7a2e'].map((color) => spot(color, 0.3)),
  smoke: ['#ffffff', '#e6edf7'].map((color) => spot(color, 0.35)),
  confetti: ['#ffffff', '#4d8dff', '#ff5c5c', '#ffd166'].map(confetti),
  petals: [
    petal({ fill: '#ffc2d8', shade: '#ff8fb5', line: '#c24a78' }),
    petal({ fill: '#fff0f5', shade: '#ffc9db', line: '#d983a4' }),
  ],
  redPetals: [petal({ fill: '#ff6b6b', shade: '#d92b3f', line: '#8f1226' })],
  hearts: [
    heart({ fill: '#ff5577', shade: '#d92350', line: '#8c1034' }),
    heart({ fill: '#ff9dbd', shade: '#f56c98', line: '#b83a66' }),
  ],
  leaves: [
    leaf({ fill: '#ffb03b', shade: '#ea831a', line: '#96480c' }),
    leaf({ fill: '#ffd95e', shade: '#eeb022', line: '#9a6a0c' }),
    leaf({ fill: '#ff7a4a', shade: '#d94a24', line: '#8a2410' }),
  ],
  planets,
  bats: [bat],
} satisfies Record<string, string[]>;
