/** What lies on the upper edge of one tile or panel: a layer of snow, or petals and leaves. */
import { PICTURES } from './pictures';
import { loose, pick, random, type Particle, type Point } from './particle';
import type { Scene } from './scenes';
import { sprite } from './sprites';

export interface Cover {
  /** Something lands at this distance from the left edge. */
  add: (x: number, particle: Particle) => void;
  /** The pointer pushes aside what lies near it. Gives what flies off, relative to the upper left corner. */
  brush: (x: number, push: Point) => Particle[];
  /** Lets everything slide off little by little; to be called on every frame. */
  shed: (seconds: number) => Particle[];
  /** Grows back a little, as if by snowfall too fine to see. */
  grow: (seconds: number) => void;
  /** Whether it has to be drawn again. */
  isChanged: () => boolean;
  /** Draws with the upper left corner of the surface at 0, 0. */
  draw: (context: CanvasRenderingContext2D) => void;
}

/** Space above the edge that a cover may use, and below it at rounded corners. */
export const COVER_ABOVE = 44;
export const COVER_BELOW = 30;

const BRUSH_RADIUS = 38;

export interface Edge {
  width: number;
  radius: number;
}

/** How far the edge of a rounded box lies below its top at this place. */
function edgeY({ width, radius }: Edge, x: number): number {
  const fromCorner = Math.max(0, radius - Math.min(x, width - x));
  return radius - Math.sqrt(Math.max(0, radius * radius - fromCorner * fromCorner));
}

export function createCover(kind: NonNullable<Scene['cover']>, edge: Edge): Cover {
  return kind.kind === 'snow' ? snowLayer(edge) : pile(edge, kind.drawings, kind.size);
}

// ---- snow ----

const SNOW = PICTURES.snow[0];
const COLUMN = 6;
const GROWTH = 0.35;
/** A bare edge fills faster, but still so slowly that nobody sees it happen. */
const BARE_GROWTH = 0.8;
const BARE_SHARE = 0.6;
/** The part of the snow that slides off in a second, as an exponent: nearly all of it is gone after a second and a half. */
const SHED_SPEED = 2.5;
const SHED_FLAKES = 2.2;
/** The least snow that can still be seen. */
const TRACE = 0.4;
const FLAKES_PER_COLUMN = 0.35;
/** Snow grows this much, in pixels, before it is worth drawing again. */
const VISIBLE_GROWTH = 0.3;

function snowLayer(edge: Edge): Cover {
  const columns = Math.ceil(edge.width / COLUMN) + 1;
  const max = Math.min(22, 9 + edge.width / 60);
  const phase = random([0, 20]);
  /** Snow is never even: a few slow waves, thinning out towards the corners. */
  const limits = Array.from({ length: columns }, (_, i) => {
    const x = i * COLUMN;
    const wave = 0.72 + 0.18 * Math.sin(x / 47 + phase) + 0.1 * Math.sin(x / 19 + phase * 2);
    const corner = Math.min(1, (Math.min(x, edge.width - x) - edge.radius * 0.2) / (edge.radius * 0.8 + 8));
    return max * wave * Math.sqrt(Math.max(0, corner));
  });
  const heights = limits.map(() => 0);
  let isChanged = true;
  let unseenSeconds = 0;
  let isBare = true;

  const flake = (x: number, height: number, speed: Point) =>
    loose(SNOW, { x, y: edgeY(edge, x) - height / 2 }, speed, Math.max(5, Math.min(14, height * random([0.5, 0.9]))));

  return {
    add(x, { size }) {
      const middle = Math.round(x / COLUMN);
      for (let i = Math.max(0, middle - 3); i <= Math.min(columns - 1, middle + 3); i++) {
        const share = 1 - Math.abs(i - middle) / 4;
        if (heights[i] >= limits[i]) continue;
        heights[i] = Math.min(limits[i], heights[i] + size * 0.2 * share);
        isChanged = true;
      }
    },
    brush(x, push) {
      const thrown: Particle[] = [];
      heights.forEach((height, i) => {
        const at = i * COLUMN;
        const nearness = 1 - Math.abs(at - x) / BRUSH_RADIUS;
        if (height < TRACE || nearness <= 0) return;
        // Soft edges: most goes in the middle, and only a part of it at once.
        heights[i] = height * (1 - 0.6 * nearness);
        isChanged = true;
        if (height < 3 || Math.random() > FLAKES_PER_COLUMN * nearness) return;
        const speed = { x: push.x * random([0.4, 1]) + random([-40, 40]), y: push.y - random([20, 110]) };
        thrown.push(flake(at, height, speed));
      });
      return thrown;
    },
    shed(seconds) {
      const thrown: Particle[] = [];
      const left = Math.exp(-SHED_SPEED * seconds);
      heights.forEach((height, i) => {
        if (!height) return;
        heights[i] = height < TRACE ? 0 : height * left;
        isChanged = true;
        if (height < 2 || Math.random() > SHED_FLAKES * seconds) return;
        thrown.push(flake(i * COLUMN, height, { x: random([-35, 35]), y: random([-50, 10]) }));
      });
      return thrown;
    },
    grow(seconds) {
      unseenSeconds += seconds;
      if (GROWTH * unseenSeconds < VISIBLE_GROWTH && !isBare) return;
      isBare = false;
      heights.forEach((height, i) => {
        if (height >= limits[i]) return;
        const isLow = height < limits[i] * BARE_SHARE;
        if (isLow) isBare = true;
        heights[i] = Math.min(limits[i], height + (isLow ? BARE_GROWTH : GROWTH) * unseenSeconds);
        isChanged = true;
      });
      unseenSeconds = 0;
    },
    isChanged: () => isChanged,
    draw(context) {
      isChanged = false;
      drawSnow(context, edge, smooth(heights));
    },
  };
}

const smooth = (values: number[]) =>
  values.map((value, i) => (value * 2 + (values[i - 1] ?? value) + (values[i + 1] ?? value)) / 4);

function drawSnow(context: CanvasRenderingContext2D, edge: Edge, heights: number[]): void {
  const points = heights.map((height, i) => {
    const x = Math.min(edge.width, i * COLUMN);
    return { x, base: edgeY(edge, x), height };
  });
  const paint = context.createLinearGradient(0, -20, 0, 8);
  paint.addColorStop(0, '#ffffff');
  paint.addColorStop(1, '#d3e2f6');
  context.fillStyle = paint;
  context.beginPath();
  context.moveTo(points[0].x, points[0].base);
  points.forEach(({ x, base, height }, i) => {
    const next = points[i + 1] ?? points[i];
    // Curves through the middles of the segments leave no corners.
    context.quadraticCurveTo(x, base - height, (x + next.x) / 2, (base - height + next.base - next.height) / 2);
  });
  // Snow hangs a little over the edge, more where there is more of it.
  for (const { x, base, height } of [...points].reverse()) context.lineTo(x, base + Math.min(4, height * 0.3));
  context.closePath();
  context.fill();
}

// ---- petals, leaves, confetti ----

const ITEM_SPACING = 26;
const REGROW_CHANCE = 0.05;
/** Chance of each item to slip off within a second. */
const SHED_CHANCE = 3.5;

interface LyingItem extends Point {
  drawing: string;
  size: number;
  angle: number;
}

function pile(edge: Edge, drawings: string[], size: readonly [number, number]): Cover {
  const limit = Math.max(3, Math.floor(edge.width / ITEM_SPACING));
  const margin = Math.min(edge.radius * 0.6, edge.width / 4);
  const lie = (x: number, drawing: string, itemSize: number): LyingItem => {
    const at = Math.min(edge.width - margin, Math.max(margin, x));
    // The drawings have some air around them, so an item sinks by a part of its size.
    return { drawing, size: itemSize, angle: random([0, Math.PI * 2]), x: at, y: edgeY(edge, at) - itemSize * 0.26 };
  };
  const anywhere = () => lie(random([0, edge.width]), pick(drawings), random(size));
  let items: LyingItem[] = [];
  let isChanged = false;

  /** Turns some of the lying items into flying ones. */
  function take(isTaken: (item: LyingItem) => boolean, speed: () => Point): Particle[] {
    const taken = new Set(items.filter(isTaken));
    if (!taken.size) return [];
    items = items.filter((item) => !taken.has(item));
    isChanged = true;
    return [...taken].map((item) => loose(item.drawing, item, speed(), item.size, item.angle));
  }

  return {
    add(x, particle) {
      items = [...items, lie(x, particle.drawing, particle.size)].slice(-limit);
      isChanged = true;
    },
    brush: (x, push) =>
      take(
        (item) => Math.abs(item.x - x) <= BRUSH_RADIUS,
        () => ({ x: push.x * random([0.5, 1]) + random([-70, 70]), y: push.y - random([60, 190]) }),
      ),
    shed: (seconds) =>
      take(
        () => Math.random() < SHED_CHANCE * seconds,
        () => ({ x: random([-50, 50]), y: random([-80, -10]) }),
      ),
    grow(seconds) {
      if (items.length >= limit * 0.45 || Math.random() > REGROW_CHANCE * seconds * limit) return;
      items = [...items, anywhere()];
      isChanged = true;
    },
    isChanged: () => isChanged,
    draw(context) {
      isChanged = false;
      for (const item of items) {
        const { image } = sprite(item.drawing);
        if (!image) {
          isChanged = true; // once more when the picture is there
          continue;
        }
        context.save();
        context.translate(item.x, item.y);
        context.scale(1, 0.72); // lying, seen from the front
        context.rotate(item.angle);
        context.drawImage(image, -item.size / 2, -item.size / 2, item.size, item.size);
        context.restore();
      }
    },
  };
}
