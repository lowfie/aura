/** What a figure consists of, and what it can do when it is clicked. */
export interface Part {
  name: string;
  /** SVG markup from ink.ts. */
  art: string;
  /** The point the part turns and stretches around, on the 200 x 200 field. */
  pivot: readonly [x: number, y: number];
  /** A quiet movement that never stops. */
  idle?: 'breathe' | 'sway' | 'blink' | 'flicker';
  /** Parts that move along with this one. */
  children?: Part[];
}

export interface Spray {
  pictures: string[];
  /** Where from, on the field of the figure; by default its middle. */
  at?: readonly [x: number, y: number];
  count: number;
  /** Speed in pixels per second, and how much it differs. */
  push?: readonly [x: number, y: number];
  spread?: number;
  size: readonly [min: number, max: number];
  /** 1 falls like a snowball, 0 floats, below 0 rises like smoke. */
  weight?: number;
  /** Pixels per second; smoke widens. */
  growth?: number;
}

export interface Actor {
  /** The whole figure. */
  body: HTMLElement;
  part: (name: string) => HTMLElement;
  /** Throws particles into the scene, from where the figure is now. */
  spray: (spray: Spray) => void;
  /** A salute somewhere in the sky. */
  salute: () => void;
  /** The same figure in front of the whole interface, where nothing cuts it off. */
  fly: (action: (flying: Actor, box: DOMRect) => Promise<void>) => Promise<void>;
}

export interface Figure {
  /** Height in pixels. */
  size: number;
  parts: Part[];
  play: (actor: Actor) => Promise<void>;
}

export const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs an animation to its end. It leaves no trace: the last frame should be the resting position.
 * The easing is for every step between two frames; a frame can have its own.
 */
export async function act(element: HTMLElement, frames: Keyframe[], duration: number, easing = 'ease'): Promise<void> {
  await element.animate(
    frames.map((frame) => ({ easing, ...frame })),
    duration,
  ).finished;
}

/** Repeats something until the returned function is called. */
export function repeat(ms: number, action: () => void): () => void {
  action();
  const timer = setInterval(action, ms);
  return () => clearInterval(timer);
}
