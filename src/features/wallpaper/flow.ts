/**
 * A live wallpaper: spots of colour that travel far and light up in turn, so that the colours visibly flow into
 * each other. All of it is one tiny picture that the TV stretches. As layers of their own the spots covered the
 * screen five times over on every frame, and filling a 4K screen is what a TV is slowest at.
 */
import { h } from '../../core/dom';
import { drawShade } from './shade';

/** A sixth of the layout; the spots are so soft that nobody can tell. */
const SCALE = 1 / 6;
const WIDTH = 1920 * SCALE;
const HEIGHT = 1080 * SCALE;
/** The colours move slowly: more pictures a second would look the same. */
const FRAME_MS = 50;
/** While the highlight moves the colours wait: nobody looks at them then, and the tiles get all the power. */
const REST_MS = 450;
const SPOT = { width: 1900, height: 1500 };
const SPRITE = 96;

interface Stop {
  /** Share of the round. */
  at: number;
  x: number;
  y: number;
  scale: number;
  opacity: number;
}
interface Path {
  seconds: number;
  /** The round is closed, so it has no seam. */
  stops: Stop[];
}

const stop = (at: number, x: number, y: number, scale: number, opacity: number): Stop => ({ at, x, y, scale, opacity });

/** Where the middle of each spot is in the layout. */
const PATHS: Path[] = [
  {
    seconds: 14,
    stops: [stop(0, 450, 130, 1, 1), stop(0.33, 1270, 350, 1.25, 0.55), stop(0.66, 710, 750, 0.85, 0.78)],
  },
  { seconds: 17, stops: [stop(0, 1490, 330, 1, 1), stop(0.33, 730, 750, 0.8, 0.75), stop(0.66, 390, 250, 1.2, 0.5)] },
  { seconds: 15, stops: [stop(0, 1070, 1050, 1, 1), stop(0.33, 350, 670, 1.2, 0.8), stop(0.66, 1690, 530, 0.9, 0.6)] },
  {
    seconds: 19,
    stops: [stop(0, 1450, 850, 0.7, 0.15), stop(0.4, 530, 390, 0.9, 0.85), stop(0.7, 1590, 290, 0.6, 0.5)],
  },
];

const smooth = (share: number): number => share * share * (3 - 2 * share);

function placeAt({ seconds, stops }: Path, now: number): Stop {
  const at = (now / 1000 / seconds) % 1;
  const index = stops.reduce((last, { at: start }, i) => (start <= at ? i : last), 0);
  const from = stops[index];
  const to = stops[(index + 1) % stops.length];
  const end = to.at || 1;
  const share = smooth((at - from.at) / (end - from.at));
  const between = (name: keyof Stop) => from[name] + (to[name] - from[name]) * share;
  return { at, x: between('x'), y: between('y'), scale: between('scale'), opacity: between('opacity') };
}

export interface Flow {
  element: HTMLCanvasElement;
  /** Something else begins to move. */
  rest: () => void;
  setPaused: (isPaused: boolean) => void;
}

export function startFlow(base: string, colors: string[]): Flow {
  const canvas = h('canvas.photo.flow') as HTMLCanvasElement;
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d', { alpha: false });
  const spots = colors.map(spot);
  let isPaused = false;
  let last = -Infinity;
  let restUntil = 0;
  /** Its own clock: it stands while nothing is drawn, so the colours go on from where they were. */
  let time = performance.now();

  function draw(now: number): void {
    if (!context) return;
    context.globalAlpha = 1;
    context.fillStyle = base;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    spots.forEach((sprite, i) => {
      const { x, y, scale, opacity } = placeAt(PATHS[i], now);
      const width = SPOT.width * scale * SCALE;
      const height = SPOT.height * scale * SCALE;
      context.globalAlpha = opacity;
      context.drawImage(sprite, x * SCALE - width / 2, y * SCALE - height / 2, width, height);
    });
    context.globalAlpha = 1;
    drawShade(context, WIDTH, HEIGHT);
  }

  function frame(now: number): void {
    if (isPaused || (last > 0 && !canvas.isConnected)) return; // another wallpaper has taken its place
    requestAnimationFrame(frame);
    if (now < restUntil || now - last < FRAME_MS) return;
    time += Math.min(now - last, FRAME_MS * 2);
    last = now;
    draw(time);
  }

  draw(time);
  requestAnimationFrame(frame);
  return {
    element: canvas,
    rest() {
      restUntil = performance.now() + REST_MS;
    },
    setPaused(next) {
      if (isPaused === next) return;
      isPaused = next;
      if (!isPaused) requestAnimationFrame(frame);
    },
  };
}

function spot(color: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = SPRITE;
  const context = sprite.getContext('2d');
  if (!context) return sprite;
  const middle = SPRITE / 2;
  const paint = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
  paint.addColorStop(0, color);
  paint.addColorStop(1, `${color}00`);
  context.fillStyle = paint;
  context.fillRect(0, 0, SPRITE, SPRITE);
  return sprite;
}
