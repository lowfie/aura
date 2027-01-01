/** The layout has one size, 1920 x 1080. This file knows the real screen it is shown on. */
export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;

/** Where the layout lies in the window. */
export interface Stage {
  left: number;
  top: number;
  /** Window pixels per pixel of the layout. */
  scale: number;
}

export function currentStage(): Stage {
  const scale = Math.min(innerWidth / STAGE_WIDTH, innerHeight / STAGE_HEIGHT);
  return { left: (innerWidth - STAGE_WIDTH * scale) / 2, top: (innerHeight - STAGE_HEIGHT * scale) / 2, scale };
}

/** Real pixels per pixel of the layout: 0.67 on HD, 1 on Full HD, 2 on 4K. */
export const pixelDensity = (): number => currentStage().scale * devicePixelRatio;
