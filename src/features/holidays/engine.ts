/** Moves the particles and lets them meet the interface and the pointer. */
import { currentStage, pixelDensity, STAGE_HEIGHT as HEIGHT, STAGE_WIDTH as WIDTH } from '../../core/screen';
import type { Garland } from './garland';
import {
  clearCanvas,
  drawParticles,
  flowParticle,
  loose,
  melting,
  pick,
  random,
  type Particle,
  type Point,
} from './particle';
import type { Spray } from './figures/figure';
import { PICTURES } from './pictures';
import type { Flow, Scene } from './scenes';
import { sprite } from './sprites';
import { drawCover, findSurfaces, measure, type Surface } from './surfaces';

/** Distance beyond the edge where a particle disappears. */
const MARGIN = 70;
/** Longer pauses mean that the page was asleep. */
const MAX_STEP = 0.05;

const POINTER_RADIUS = 130;
const POINTER_FORCE = 1300;
const BRUSH_REACH = 34;
/** How fast a push wears off, per second. */
const DRAG = 1.6;
const GRAVITY = 420;
const BURST_SIZE = 16;
const MAX_LOOSE = 220;
const SALUTE_PAUSE: readonly [number, number] = [3, 7];

/** Chance to fall behind a panel instead of landing on it. */
const BEHIND_CHANCE = 0.3;
const BEHIND_BACKGROUND_CHANCE = 0.75;

/** Tiles move for a moment after a redraw or a key; at rest there is nothing to measure. */
const MEASURE_MS = 120;
const MOVING_MS = 1300;
/** One cover after another grows and is drawn, so that it is little work for every frame. */
const COVER_MS = 16;
/** Longer than any round over all covers: it was out of view in between, and nothing grew there. */
const MAX_GROWTH_SECONDS = 1;
/**
 * The flakes themselves are drawn on every frame, or their fall is seen to stutter. What is drawn besides
 * them, the snow that slides off a tile and the glow of the garland, takes turns while the highlight moves.
 */
const TURN_MS = 48;
/** Every so many turns it is the glow's. */
const GLOW_TURN = 4;
/**
 * Below the first the scene gets lighter, so that the launcher itself stays smooth. If even that is too much
 * for the TV, below the second, nothing falls any more; the garland, the figures and the lying snow stay.
 */
const MIN_FPS = [48, 40];
const FPS_WINDOW_MS = 2000;
/** The start, and the painting ahead after it, are always slow and say nothing about the scene. */
const WARM_UP_MS = 9000;
/** Shares of the layout's size; a screen with fewer pixels gets smaller canvases. */
const FULL_RESOLUTION = 0.75;
const LOW_RESOLUTION = 0.5;

export interface HolidayEngine {
  /** Something on the screen begins to move. */
  wake: () => void;
  /** Looks at the interface again after a redraw. */
  refresh: () => void;
  burst: (point: Point) => void;
  /** Particles thrown by a figure. */
  spray: (spray: Spray & Point) => void;
  salute: () => void;
  /** The pointer has moved here; null when it is not used. */
  point: (point: Point | null) => void;
  /** Stands still, for example while the launcher is covered. */
  pause: (isPaused: boolean) => void;
  /** Draws one frame while it stands still: the first one takes the TV long. */
  prepare: () => void;
  stop: () => void;
}

export function startEngine(
  back: HTMLCanvasElement,
  front: HTMLCanvasElement,
  scene: Scene,
  amount: number,
  garland: Garland | null,
): HolidayEngine {
  const backContext = back.getContext('2d');
  const frontContext = front.getContext('2d');
  let resolution = scene.isSoft ? LOW_RESOLUTION : FULL_RESOLUTION;
  /** How many steps lighter the scene is. */
  let lightness = 0;
  let flowing = createFlows(scene, amount);
  let flying: Particle[] = [];
  let surfaces = new Map<string, Surface>();
  /** The surfaces that are in view. */
  let obstacles: Surface[] = [];
  const behind: Particle[] = [];
  const inFront: Particle[] = [];
  let isBackEmpty = false;
  let isFrontEmpty = false;
  let pointer: Point | null = null;
  let untilSalute = random(SALUTE_PAUSE);
  let lastFrame = performance.now();
  let lastMeasure = 0;
  let lastCover = 0;
  let nextCover = 0;
  let lastTurn = 0;
  let turns = 0;
  let fpsStart = lastFrame + WARM_UP_MS;
  let movingUntil = 0;
  let frames = 0;
  let request = 0;
  let isPaused = false;
  let isFirstDue = false;

  function frame(now: number): void {
    request = requestAnimationFrame(frame);
    if (isPaused && !isFirstDue) return;
    isFirstDue = false;
    watchSpeed(now);
    const seconds = Math.min(MAX_STEP, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (now < movingUntil && now - lastMeasure > MEASURE_MS) {
      lastMeasure = now;
      look();
    }

    const wind = Math.sin(now / 5200) * 14 + Math.sin(now / 1900) * 6;
    behind.length = 0;
    inFront.length = 0;
    for (const particle of flowing) {
      if (pointer) pushAway(particle, pointer, seconds);
      const before = particle.y;
      move(particle, seconds, particle.behaviour === 'settle' ? wind : 0);
      if (obstacles.some((surface) => meet(particle, before, surface))) {
        flying.push(melting(particle));
        restart(particle);
      }
      leaveScreen(particle);
      const isBehind = particle.behaviour === 'pass' || particle.y < particle.behindUntil;
      (isBehind ? behind : inFront).push(particle);
    }
    if (lightness) flowing = flowing.filter(({ isGone }) => !isGone);
    for (const particle of flying) {
      particle.speedY += GRAVITY * particle.weight * seconds;
      particle.size = Math.max(1, particle.size + particle.growth * seconds);
      particle.life -= seconds;
      particle.opacity = Math.min(1, Math.max(0, particle.life / particle.fadeSeconds));
      move(particle, seconds, 0);
    }
    if (flying.length) flying = flying.filter(({ life }) => life > 0);
    if (scene.hasFireworks) salute(seconds);

    const isMoving = now < movingUntil;
    const isTurn = now - lastTurn > TURN_MS;
    if (isTurn) {
      lastTurn = now;
      turns++;
    }
    const isGlowTurn = turns % GLOW_TURN === 0;
    shedFocused(seconds, isTurn && !(isMoving && isGlowTurn));
    if (!isMoving && now - lastCover > COVER_MS) {
      lastCover = now;
      growNext(now);
    }

    if (backContext) drawBack(backContext);
    if (!isMoving || (isTurn && isGlowTurn)) garland?.drawGlow(now);
    if (frontContext) drawFront(frontContext);
  }

  function growNext(now: number): void {
    nextCover = (nextCover + 1) % Math.max(1, obstacles.length);
    const surface = obstacles[nextCover];
    if (!surface?.cover) return;
    if (!isFocused(surface)) surface.cover.grow(Math.min(MAX_GROWTH_SECONDS, (now - surface.grownAt) / 1000));
    surface.grownAt = now;
    drawCover(surface);
  }

  function drawBack(context: CanvasRenderingContext2D): void {
    if (!behind.length && isBackEmpty) return;
    isBackEmpty = !behind.length;
    clearCanvas(context);
    drawParticles(context, behind, resolution);
  }

  function drawFront(context: CanvasRenderingContext2D): void {
    const isEmpty = !inFront.length && !flying.length;
    if (isEmpty && isFrontEmpty) return;
    isFrontEmpty = isEmpty;
    clearCanvas(context);
    drawParticles(context, inFront, resolution);
    drawParticles(context, flying, resolution);
  }

  function throwOff(particles: Particle[], { box }: Surface): void {
    if (!box || !particles.length) return;
    for (const particle of particles) {
      particle.x += box.left;
      particle.y += box.top;
    }
    flying = [...flying, ...particles].slice(-MAX_LOOSE);
  }

  /** What lay on the highlighted tile slides off it while it grows. */
  function shedFocused(seconds: number, isDrawn: boolean): void {
    for (const surface of obstacles) {
      if (!surface.cover || !isFocused(surface)) continue;
      throwOff(surface.cover.shed(seconds), surface);
      if (isDrawn) drawCover(surface);
    }
  }

  function scatter({ x, y }: Point, drawings: string[], size: number, speed: number): void {
    const added = Array.from({ length: BURST_SIZE }, () => {
      const angle = random([0, Math.PI * 2]);
      const force = speed * random([0.3, 1]);
      return loose(
        pick(drawings),
        { x, y },
        { x: Math.cos(angle) * force, y: Math.sin(angle) * force - 120 },
        size,
        angle,
      );
    });
    flying = [...flying, ...added].slice(-MAX_LOOSE);
  }

  function salute(seconds: number): void {
    untilSalute -= seconds;
    if (untilSalute > 0) return;
    untilSalute = random(SALUTE_PAUSE) / amount;
    fireSalute();
  }

  const fireSalute = () => scatter({ x: random([200, WIDTH - 200]), y: random([160, 520]) }, PICTURES.sparks, 10, 460);

  function spray({
    pictures,
    x,
    y,
    count,
    push = [0, 0],
    spread = 0,
    size,
    weight = 1,
    growth = 0,
  }: Spray & Point): void {
    const added = Array.from({ length: count }, () => {
      const speed = { x: push[0] + random([-spread, spread]), y: push[1] + random([-spread, spread]) * 0.6 };
      const particle = loose(pick(pictures), { x, y }, speed, random(size));
      // Bats and planes of smoke stay upright; only what falls tumbles.
      if (weight <= 0) particle.spin = 0;
      return { ...particle, weight, growth };
    });
    flying = [...flying, ...added].slice(-MAX_LOOSE);
  }

  function look(): void {
    surfaces = findSurfaces(surfaces, scene);
    const stage = currentStage();
    surfaces.forEach((surface) => measure(surface, stage));
    obstacles = [...surfaces.values()].filter(({ box }) => box);
  }

  /** Makes the scene lighter when the TV cannot keep up. */
  function watchSpeed(now: number): void {
    if (now < fpsStart) return;
    frames++;
    const elapsed = now - fpsStart;
    if (elapsed < FPS_WINDOW_MS) return;
    // A much longer window means that the page was in the background, not that it is slow.
    const isSlow = elapsed < FPS_WINDOW_MS * 2 && (frames * 1000) / elapsed < MIN_FPS[lightness];
    fpsStart = now;
    frames = 0;
    if (!isSlow) return;
    lightness++;
    front.dataset.lightness = String(lightness); // for the tests
    if (lightness === 1) setResolution(LOW_RESOLUTION);
    // Half of them do not come back once they have fallen: none may vanish in the air.
    flowing.forEach((particle, i) => (particle.isLast = lightness > 1 || i % 2 === 1));
  }

  function setResolution(value: number): void {
    resolution = value * Math.min(1, pixelDensity());
    for (const canvas of [back, front]) {
      canvas.width = Math.round(WIDTH * resolution);
      canvas.height = Math.round(HEIGHT * resolution);
    }
  }

  // Start loading the pictures now, so that a burst does not begin without them.
  [...scene.burst, ...PICTURES.sparks, ...PICTURES.smoke, ...PICTURES.fire].forEach(sprite);
  setResolution(resolution);
  request = requestAnimationFrame(frame);

  function wake(): void {
    movingUntil = performance.now() + MOVING_MS;
  }

  return {
    wake,
    refresh() {
      movingUntil = performance.now() + MOVING_MS;
      look();
      surfaces.forEach(drawCover);
    },
    spray,
    salute: fireSalute,
    burst: (point) => scatter(point, scene.burst, random([16, 26]), 420),
    point(next) {
      if (next && pointer) sweep(pointer, next);
      pointer = next;
    },
    pause(next) {
      isPaused = next;
      lastFrame = lastCover = performance.now();
      fpsStart = lastFrame + WARM_UP_MS; // what comes now says nothing about the speed of the scene
      frames = 0;
    },
    prepare() {
      isFirstDue = true;
    },
    stop() {
      cancelAnimationFrame(request);
      surfaces.forEach(({ canvas }) => canvas?.remove());
    },
  };

  /** The pointer wipes snow and petals off the edges it crosses. */
  function sweep(from: Point, to: Point): void {
    const push = { x: Math.max(-320, Math.min(320, (to.x - from.x) * 9)), y: 0 };
    for (const surface of obstacles) {
      const { box, cover } = surface;
      if (!box || !cover) continue;
      const isNear = to.x > box.left && to.x < box.right && Math.abs(to.y - box.top) < BRUSH_REACH;
      if (isNear) throwOff(cover.brush(to.x - box.left, push), surface);
      if (isNear) drawCover(surface);
    }
  }
}

export const createFlows = (scene: Scene, amount: number): Particle[] =>
  scene.flows.flatMap((flow) => Array.from({ length: Math.round(flow.count * amount) }, () => placed(flow)));

const placed = (flow: Flow) => flowParticle(flow, random([0, WIDTH]), random([-MARGIN, HEIGHT]));

const isFocused = ({ element }: Surface) => element.parentElement?.classList.contains('focus') ?? false;

function pushAway(particle: Particle, from: Point, seconds: number): void {
  const dx = particle.x - from.x;
  const dy = particle.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance > POINTER_RADIUS || distance === 0) return;
  const force = (1 - distance / POINTER_RADIUS) * POINTER_FORCE * seconds;
  particle.pushX += (dx / distance) * force;
  particle.pushY += (dy / distance) * force;
}

function move(particle: Particle, seconds: number, wind: number): void {
  particle.x += (particle.speedX + particle.pushX + wind) * seconds;
  particle.y += (particle.speedY + particle.pushY) * seconds;
  particle.angle += particle.spin * seconds;
  const slowdown = Math.max(0, 1 - DRAG * seconds);
  particle.pushX *= slowdown;
  particle.pushY *= slowdown;
}

/** One particle against one surface. True when the particle has landed and is used up. */
function meet(particle: Particle, before: number, { box, cover, isBackground }: Surface): boolean {
  if (!box || particle.behaviour === 'pass' || particle.y < particle.behindUntil) return false;
  const { x, y, size } = particle;
  if (x < box.left || x > box.right) return false;

  if (particle.behaviour === 'settle') {
    if (before > box.top || y <= box.top) return false;
    if (cover && Math.random() > (isBackground ? BEHIND_BACKGROUND_CHANCE : BEHIND_CHANCE)) {
      cover.add(x - box.left, particle);
      return true;
    }
    // Inside the dock the tiles are in front, so there it may come out again at once.
    if (!isBackground) particle.behindUntil = box.bottom;
    return false;
  }

  if (isBackground) return false; // it is almost as wide as the screen: nothing could get around it
  const reach = size * 0.42;
  if (particle.behaviour === 'rise') {
    const isUnder = y - reach < box.bottom && y > box.bottom - reach;
    if (!isUnder) return false;
    // It rubs along the lower edge towards the nearer corner.
    particle.y = box.bottom + reach;
    particle.pushX += x - box.left < box.right - x ? -3 : 3;
    return false;
  }

  if (y + reach < box.top || y - reach > box.bottom) return false;
  const isAbove = y < (box.top + box.bottom) / 2;
  particle.speedY = Math.abs(particle.speedY) * (isAbove ? -1 : 1);
  particle.pushY = Math.abs(particle.pushY) * (isAbove ? -1 : 1);
  particle.y += isAbove ? -1 : 1;
  return false;
}

/** Comes in again from the side it moves away from. */
function restart(particle: Particle): void {
  particle.isGone = particle.isLast;
  particle.x = random([0, WIDTH]);
  particle.y = particle.speedY < 0 ? HEIGHT + MARGIN : -MARGIN * random([0.2, 1]);
  particle.pushX = particle.pushY = 0;
  particle.behindUntil = 0;
}

function leaveScreen(particle: Particle): void {
  if (particle.behaviour === 'bounce') {
    if (particle.x < 0 || particle.x > WIDTH) particle.speedX = Math.abs(particle.speedX) * (particle.x < 0 ? 1 : -1);
    if (particle.y < 0 || particle.y > HEIGHT) particle.speedY = Math.abs(particle.speedY) * (particle.y < 0 ? 1 : -1);
    return;
  }
  if (particle.x < -MARGIN) particle.x = WIDTH + MARGIN;
  else if (particle.x > WIDTH + MARGIN) particle.x = -MARGIN;
  const isOut = particle.y > HEIGHT + MARGIN || particle.y < -MARGIN * 1.5;
  if (!isOut) return;
  if (particle.behaviour === 'pass') particle.y = particle.y < 0 ? HEIGHT : 0;
  else restart(particle);
}
