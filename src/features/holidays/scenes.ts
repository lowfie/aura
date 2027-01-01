/** What each holiday looks like. To add one: a scene here, its dates in calendar.ts, its name in i18n. */
import type { HolidayId } from '../../state/settings';
import { bell } from './figures/bell';
import { carnations } from './figures/carnations';
import type { Figure } from './figures/figure';
import { flowers } from './figures/flowers';
import { heart } from './figures/heart';
import { plane } from './figures/plane';
import { pumpkin } from './figures/pumpkin';
import { rocket } from './figures/rocket';
import { snowman } from './figures/snowman';
import { spruce } from './figures/spruce';
import { PICTURES } from './pictures';

type Range = readonly [min: number, max: number];

/**
 * How particles meet the tiles and panels:
 * settle - fall and stay lying on them; rise - float up and slide along their lower edge;
 * bounce - fly without weight and bounce off; pass - fly behind everything.
 */
export type Behaviour = 'settle' | 'rise' | 'bounce' | 'pass';

/** Particles crossing the screen all the time. Speeds are in pixels per second. */
export interface Flow {
  behaviour: Behaviour;
  drawings: string[];
  count: number;
  size: Range;
  speedX: Range;
  /** Positive falls, negative rises. Larger particles are nearer and move faster. */
  speedY: Range;
  opacity: Range;
  isSpinning?: boolean;
}

export interface Scene {
  figures: Figure[];
  /** Only blurry particles: a low resolution looks the same. */
  isSoft?: boolean;
  flows: Flow[];
  /** What gathers on tiles and panels: a layer of snow, or single pictures lying about. */
  cover?: { kind: 'snow' } | { kind: 'pile'; drawings: string[]; size: Range };
  /** Pictures that scatter on a click. */
  burst: string[];
  /** Colours of the lights along the top edge. */
  garland?: string[];
  /** Salutes in the sky from time to time. */
  hasFireworks?: boolean;
}

/** Light things that sway down and lie where they land. */
const falling = (drawings: string[], count: number, size: Range): Flow => ({
  behaviour: 'settle',
  drawings,
  count,
  size,
  speedX: [-12, 12],
  speedY: [45, 85],
  opacity: [0.85, 1],
  isSpinning: true,
});
const rising = (drawings: string[], count: number, size: Range): Flow => ({
  behaviour: 'rise',
  drawings,
  count,
  size,
  speedX: [-6, 6],
  speedY: [-60, -30],
  opacity: [0.85, 1],
});

export const SCENES: Record<HolidayId, Scene> = {
  newYear: {
    figures: [snowman, spruce],
    isSoft: true,
    flows: [{ ...falling(PICTURES.snow, 110, [4, 13]), speedY: [40, 110], opacity: [0.6, 1] }],
    cover: { kind: 'snow' },
    burst: PICTURES.snow,
    garland: ['#ff3b30', '#ffc400', '#2fe06a', '#1e9bff', '#ff4fd0'],
  },
  valentine: {
    figures: [heart],
    flows: [rising(PICTURES.hearts, 16, [26, 58])],
    burst: PICTURES.hearts,
  },
  defender: {
    figures: [plane],
    flows: [falling(PICTURES.confetti, 34, [10, 16])],
    cover: { kind: 'pile', drawings: PICTURES.confetti, size: [10, 16] },
    burst: PICTURES.sparks,
    hasFireworks: true,
  },
  womensDay: {
    figures: [flowers],
    flows: [falling(PICTURES.petals, 34, [18, 30])],
    cover: { kind: 'pile', drawings: PICTURES.petals, size: [18, 30] },
    burst: PICTURES.petals,
  },
  cosmonautics: {
    figures: [rocket],
    flows: [
      {
        behaviour: 'pass',
        drawings: PICTURES.stars,
        count: 60,
        size: [3, 9],
        speedX: [-14, -4],
        speedY: [0, 3],
        opacity: [0.4, 1],
      },
      {
        behaviour: 'bounce',
        drawings: PICTURES.planets,
        count: 7,
        size: [44, 92],
        speedX: [-38, 38],
        speedY: [-26, 26],
        opacity: [1, 1],
      },
    ],
    burst: PICTURES.stars,
  },
  victory: {
    figures: [carnations],
    flows: [falling(PICTURES.redPetals, 26, [16, 26])],
    cover: { kind: 'pile', drawings: PICTURES.redPetals, size: [16, 26] },
    burst: PICTURES.sparks,
    hasFireworks: true,
  },
  knowledge: {
    figures: [bell],
    flows: [falling(PICTURES.leaves, 28, [24, 38])],
    cover: { kind: 'pile', drawings: PICTURES.leaves, size: [24, 38] },
    burst: PICTURES.leaves,
  },
  halloween: {
    figures: [pumpkin],
    flows: [
      falling(PICTURES.leaves, 16, [22, 34]),
      {
        behaviour: 'pass',
        drawings: PICTURES.bats,
        count: 9,
        size: [44, 92],
        speedX: [50, 120],
        speedY: [-12, 12],
        opacity: [0.8, 1],
      },
    ],
    cover: { kind: 'pile', drawings: PICTURES.leaves, size: [22, 34] },
    burst: PICTURES.bats,
    garland: ['#ff7a00', '#a64dff', '#ffc400', '#3ddc6b'],
  },
};
