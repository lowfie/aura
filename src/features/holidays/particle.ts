import type { Behaviour, Flow } from './scenes';

export interface Point {
  x: number;
  y: number;
}

export interface Particle {
  behaviour: Behaviour;
  drawing: string;
  /** The middle, on the 1920 x 1080 stage. */
  x: number;
  y: number;
  /** Its own steady speed, pixels per second. */
  speedX: number;
  speedY: number;
  /** Extra speed from the pointer or a burst; wears off. */
  pushX: number;
  pushY: number;
  size: number;
  opacity: number;
  angle: number;
  spin: number;
  /** Seconds left; Infinity for the ones that belong to a flow. */
  life: number;
  /** The last seconds of its life, in which it fades. */
  fadeSeconds: number;
  /** How much gravity pulls a loose one: below 0 it rises. */
  weight: number;
  /** Pixels per second. */
  growth: number;
  /** Now passing behind a panel, whose lower edge is at this height. */
  behindUntil: number;
  /** Falls for the last time, because the scene has to get lighter. */
  isLast?: boolean;
  isGone?: boolean;
}

const MELTING_SECONDS = 0.9;

export const random = ([min, max]: readonly [number, number]): number => min + Math.random() * (max - min);
export const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** One that neither moves nor ends. */
const AT_REST = {
  speedX: 0,
  speedY: 0,
  pushX: 0,
  pushY: 0,
  angle: 0,
  spin: 0,
  life: Infinity,
  fadeSeconds: 0.5,
  weight: 0,
  growth: 0,
  behindUntil: 0,
};

export function flowParticle(flow: Flow, x: number, y: number): Particle {
  // Near ones are both larger and faster, which gives the scene its depth.
  const nearness = Math.random();
  const by = ([min, max]: readonly [number, number]) => min + (max - min) * nearness;
  return {
    ...AT_REST,
    behaviour: flow.behaviour,
    drawing: pick(flow.drawings),
    x,
    y,
    speedX: random(flow.speedX),
    speedY: flow.behaviour === 'bounce' ? random(flow.speedY) : by(flow.speedY),
    size: by(flow.size),
    opacity: by(flow.opacity),
    angle: flow.isSpinning ? random([0, Math.PI * 2]) : 0,
    spin: flow.isSpinning ? random([-0.9, 0.9]) : 0,
  };
}

/** A particle that flies off, falls and fades. */
export function loose(drawing: string, { x, y }: Point, push: Point, size: number, angle = 0): Particle {
  return {
    ...AT_REST,
    behaviour: 'pass',
    drawing,
    x,
    y,
    pushX: push.x,
    pushY: push.y,
    size,
    opacity: 1,
    angle,
    spin: random([-3, 3]),
    life: random([0.9, 1.6]),
    weight: 1,
  };
}

/** What has landed stays for a moment and fades, instead of vanishing at the edge. */
export const melting = (particle: Particle): Particle => ({
  ...particle,
  behaviour: 'pass',
  speedX: 0,
  speedY: 0,
  pushX: 0,
  pushY: 0,
  spin: 0,
  weight: 0,
  life: particle.opacity * MELTING_SECONDS,
  fadeSeconds: MELTING_SECONDS,
});
