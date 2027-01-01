import { settings, type ClockFont } from '../state/settings';
import { motion } from '../state/motion';

interface FontInfo {
  family: string;
  /** Thin, regular and heavy weights that the font really has. */
  weights: [thin: number, regular: number, heavy: number];
  /** Evens out the different widths of the fonts. */
  scale: number;
  /** Space between the digits. */
  gap?: string;
}

export const CLOCK_FONTS: Record<ClockFont, FontInfo> = {
  inter: { family: 'Inter', weights: [250, 450, 700], scale: 1 },
  nunito: { family: 'Nunito', weights: [250, 500, 850], scale: 1.04 },
  unbounded: { family: 'Unbounded', weights: [250, 450, 750], scale: 0.72 },
  oswald: { family: 'Oswald', weights: [250, 400, 650], scale: 1.08 },
  playfair: { family: 'Playfair Display', weights: [400, 550, 800], scale: 1.04 },
  mono: { family: 'JetBrains Mono', weights: [200, 400, 700], scale: 0.88 },
  // Its 1 and 7 touch without extra room.
  orbitron: { family: 'Orbitron', weights: [400, 600, 850], scale: 0.8, gap: '0.06em' },
};
const DEFAULT_GAP = '-0.03em';
const WEIGHT_INDEX = { thin: 0, regular: 1, heavy: 2 } as const;
const CLOCK_SCALE = { small: 0.75, medium: 1, large: 1.22 } as const;
const CLOCK_COLOR = { white: '#fff', accent: 'var(--accent)', black: '#0c0e14' } as const;
/** Accents that need dark text on them. */
const BRIGHT_ACCENTS = ['#ffffff', '#ffcc00'];

/** How the digits look, from several settings together. */
export function clockLook() {
  // White digits would be lost on the light card.
  const isOnLightCard = settings.theme === 'light' && settings.clockStyle === 'card' && settings.clockColor === 'white';
  const font = CLOCK_FONTS[settings.clockFont];
  const dialScale = CLOCK_SCALE[settings.clockSize];
  return {
    family: font.family,
    weight: font.weights[WEIGHT_INDEX[settings.clockWeight]],
    gap: font.gap ?? DEFAULT_GAP,
    scale: dialScale * font.scale,
    dialScale,
    color: isOnLightCard ? 'var(--text)' : CLOCK_COLOR[settings.clockColor],
  };
}

/**
 * Puts the chosen appearance on one part of the page as data attributes and CSS variables.
 * Each part has its own, so that parts out of view can get it later.
 */
export function applyTheme(root: HTMLElement): void {
  Object.assign(root.dataset, {
    theme: settings.theme,
    opacity: settings.opacity,
    motion: motion(),
    corners: settings.corners,
    labels: settings.labels,
    dim: settings.dim,
    clock: settings.clock ? settings.clockStyle : 'compact',
  });

  setVariables(root, {
    '--accent': settings.accent,
    '--on-accent': BRIGHT_ACCENTS.includes(settings.accent) ? '#111' : '#fff',
  });
}

/** What only the main and apps screens need: each variable costs time for everything below it. */
export function applyScreenTheme(root: HTMLElement): void {
  applyTheme(root);
  const look = clockLook();
  setVariables(root, {
    '--columns': settings.columns,
    '--clock-font': `'${look.family}'`,
    '--clock-weight': look.weight,
    '--clock-gap': look.gap,
    '--clock-scale': look.scale,
    '--dial-scale': look.dialScale,
    '--clock-color': look.color,
    '--clock-opacity': settings.clockOpacity / 100,
  });
}

function setVariables(root: HTMLElement, variables: Record<string, string | number>): void {
  for (const [name, value] of Object.entries(variables)) {
    if (root.style.getPropertyValue(name) !== String(value)) root.style.setProperty(name, String(value));
  }
}
