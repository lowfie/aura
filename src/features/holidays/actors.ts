/** Puts the figures of the current holiday on the screen and lets them play when they are clicked. */
import { byId, h } from '../../core/dom';
import { createSignal } from '../../core/signal';
import { type HolidayId } from '../../state/settings';
import { currentHoliday } from './calendar';
import type { Actor, Figure, Part, Spray } from './figures/figure';
import { FIELD } from './ink';
import { SCENES } from './scenes';
import { isRich } from '../../state/motion';

/** Particles that a figure throws, in window coordinates. The engine picks them up. */
export const sprayed = createSignal<Spray & { x: number; y: number }>();
export const saluted = createSignal();

/** The live figures are kept between redraws, so that a redraw does not interrupt their play. */
let live: { holiday: HolidayId; element: HTMLElement } | null = null;

/** The figures stand on the row of favorites. They are for the pointer only and never take the highlight. */
export function mountFigures(slot: HTMLElement): void {
  const holiday = currentHoliday();
  if (live?.holiday !== holiday) live = holiday && { holiday, element: createFigures(holiday) };
  if (!live) slot.replaceChildren();
  else if (live.element.parentElement !== slot) slot.replaceChildren(live.element);
}

/** The figures of the current holiday as complete drawings, for a picture of the screen. */
export function figureDrawings(): { size: number; markup: string }[] {
  const holiday = currentHoliday();
  if (!holiday) return [];
  const flat = (part: Part): string =>
    part.name === 'flame' ? '' : part.art + (part.children ?? []).map(flat).join('');
  return SCENES[holiday].figures.map(({ size, parts }) => ({ size, markup: wrap(parts.map(flat).join('')) }));
}

const wrap = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FIELD} ${FIELD}" width="${FIELD}" height="${FIELD}">${body}</svg>`;

const createFigures = (holiday: HolidayId) =>
  h('div.holiday-figures', { 'data-holiday': holiday }, ...SCENES[holiday].figures.map(figureElement));

function figureElement(figure: Figure): HTMLElement {
  const element = h('div.holiday-figure', ...figure.parts.map(partElement));
  element.style.width = element.style.height = `${figure.size}px`;
  let isPlaying = false;
  element.addEventListener('click', () => {
    if (isPlaying || !isRich()) return;
    isPlaying = true;
    void figure.play(createActor(element)).finally(() => {
      isPlaying = false;
    });
  });
  return element;
}

function partElement({ name, art, pivot, idle, children = [] }: Part): HTMLElement {
  const element = h(idle ? `div.figure-part.idle-${idle}` : 'div.figure-part', { 'data-part': name });
  element.innerHTML = art; // constant markup from the figures folder
  element.append(...children.map(partElement));
  element.style.transformOrigin = pivot.map((value) => `${(value / FIELD) * 100}%`).join(' ');
  return element;
}

function createActor(body: HTMLElement): Actor {
  return {
    body,
    part(name) {
      const element = body.querySelector<HTMLElement>(`[data-part="${name}"]`);
      if (!element) throw new Error(`The figure has no part "${name}"`);
      return element;
    },
    spray(spray) {
      const [x, y] = spray.at ?? [FIELD / 2, FIELD / 2];
      const box = body.getBoundingClientRect();
      sprayed.emit({ ...spray, x: box.left + (x / FIELD) * box.width, y: box.top + (y / FIELD) * box.height });
    },
    salute: () => saluted.emit(),
    fly: (action) => flyInFront(body, action),
  };
}

/** Swaps the figure for a copy in the front layer, because a screen cuts off whatever leaves it. */
async function flyInFront(body: HTMLElement, action: Parameters<Actor['fly']>[0]): Promise<void> {
  const front = byId('holiday-front');
  const stage = front.getBoundingClientRect();
  const scale = stage.width / front.offsetWidth;
  const rect = body.getBoundingClientRect();
  const box = new DOMRect((rect.x - stage.x) / scale, (rect.y - stage.y) / scale, body.offsetWidth, body.offsetHeight);
  const copy = body.cloneNode(true) as HTMLElement;
  copy.classList.add('flying');
  copy.style.left = `${box.x}px`;
  copy.style.top = `${box.y}px`;
  front.append(copy);
  body.style.visibility = 'hidden';
  try {
    await action(createActor(copy), box);
  } finally {
    copy.remove();
    body.style.visibility = '';
  }
}
