/** Shows the current holiday: particles behind and in front of the interface, and the garland. */
import { byId } from '../../core/dom';
import { focusMoved } from '../../core/focus';
import { currentStage } from '../../core/screen';
import { settings, type HolidayId } from '../../state/settings';
import { saluted, sprayed } from './actors';
import { currentHoliday } from './calendar';
import { createFlows, startEngine, type HolidayEngine } from './engine';
import { createGarland } from './garland';
import { hat } from './hats';
import type { Particle } from './particle';
import { SCENES } from './scenes';

const AMOUNT = { small: 0.4, medium: 1, large: 1.8 } as const;
/** Enough for a small picture. */
const MAX_STILL = 40;

const back = byId('holiday');
const front = byId('holiday-front');
let engine: HolidayEngine | null = null;
let shownKey = '';
let isPaused = false;

/** At rest there are no flakes and no glow; they come and go softly. */
export function setHolidayPaused(next: boolean): void {
  isPaused = next;
  for (const { classList } of [back, front]) {
    classList.toggle('resting', next);
    classList.toggle('undrawn', next);
  }
  engine?.pause(next);
}

/** Paints the first flakes and lights, still too transparent to be seen. */
export function prepareHoliday(): void {
  for (const { classList } of [back, front]) classList.remove('undrawn');
  engine?.prepare();
}

/** Shows what the date and the settings ask for. Call it after every redraw of the screens. */
export function applyHoliday(): void {
  const holiday = currentHoliday();
  const key = [holiday, settings.holidayAmount, settings.motion].join('/');
  if (key === shownKey) {
    engine?.refresh();
    return;
  }
  shownKey = key;
  engine?.stop();
  engine = null;
  back.replaceChildren();
  front.querySelector('canvas')?.remove(); // a figure may be flying there
  front.querySelector('.holiday-hat')?.remove();
  if (!holiday) return;
  front.append(hat(holiday));

  const scene = SCENES[holiday];
  const isStill = settings.motion !== 'full';
  const garland = scene.garland ? createGarland(scene.garland, { isStill }) : null;
  if (garland) back.append(garland.element);
  if (isStill) return;
  const canvases = [particleCanvas(), particleCanvas()] as const;
  back.prepend(canvases[0]);
  front.prepend(canvases[1]);
  engine = startEngine(...canvases, scene, AMOUNT[settings.holidayAmount], garland);
  engine.pause(isPaused);
  engine.refresh();
}

/** What a picture of the screen needs to know about the current holiday. */
export function holidayStill(): { particles: Particle[]; lights: string[]; hasSnow: boolean } | null {
  const holiday = currentHoliday();
  if (!holiday) return null;
  const scene = SCENES[holiday];
  return {
    particles: settings.motion === 'full' ? stillParticles(holiday) : [],
    lights: scene.garland ?? [],
    hasSnow: settings.motion === 'full' && scene.cover?.kind === 'snow',
  };
}

let still = { key: '', particles: [] as Particle[] };

/** The same ones each time, or they would jump with every change of the picture. */
function stillParticles(holiday: HolidayId): Particle[] {
  const key = `${holiday}/${settings.holidayAmount}`;
  if (key !== still.key) {
    const particles = createFlows(SCENES[holiday], AMOUNT[settings.holidayAmount]);
    still = { key, particles: particles.slice(0, MAX_STILL) };
  }
  return still.particles;
}

function particleCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.className = 'holiday-particles';
  return canvas;
}

/** Lets the pointer play with the decorations without taking anything from the launcher. */
export function listenToPlay(): void {
  document.addEventListener('mousemove', (event) => engine?.point(toStage(event.clientX, event.clientY)));
  document.addEventListener('mouseleave', () => engine?.point(null));
  document.addEventListener('keydown', () => engine?.point(null));
  document.addEventListener('click', (event) => {
    const target = event.target as Element;
    // Real mouse clicks on free space only; buttons keep their own meaning.
    if (event.detail === 0 || target.closest('[data-focus], .garland, .holiday-figure, #menu')) return;
    engine?.burst(toStage(event.clientX, event.clientY));
  });
  focusMoved.on(() => engine?.wake());
  sprayed.on((spray) => engine?.spray({ ...spray, ...toStage(spray.x, spray.y) }));
  saluted.on(() => engine?.salute());
}

function toStage(clientX: number, clientY: number): { x: number; y: number } {
  const { left, top, scale } = currentStage();
  return { x: (clientX - left) / scale, y: (clientY - top) / scale };
}
