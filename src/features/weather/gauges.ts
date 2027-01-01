/** The small drawings on the weather page. */
import { h } from '../../core/dom';

function drawing(name: string, viewBox: string, body: string): HTMLElement {
  const element = h(`div.${name}`);
  element.innerHTML = `<svg viewBox="${viewBox}" fill="none" stroke-linecap="round">${body}</svg>`; // numbers and fixed markup
  return element;
}

/** The way of the sun over the horizon; `progress` goes from 0 at sunrise to 1 at sunset. */
export function sunArc(progress: number): HTMLElement {
  const isUp = progress >= 0 && progress <= 1;
  // At night it rests below the line, on the side where it will come up or has gone down.
  const x = isUp ? 30 + progress * 140 : progress < 0 ? 16 : 184;
  const y = isUp ? 58 - Math.sin(progress * Math.PI) * 46 : 70;
  const sun = isUp
    ? '<circle r="13" fill="#ffd60a" opacity=".3"/><circle r="7" fill="#ffd60a"/>'
    : '<circle r="6" fill="currentColor" opacity=".45"/>';
  return drawing(
    'sun-arc',
    '0 0 200 80',
    `<path d="M4 76Q18 74 30 58C66 -4 134 -4 170 58Q182 74 196 76" stroke="currentColor" stroke-opacity=".35" stroke-width="4"/>
     <path d="M0 58H200" stroke="currentColor" stroke-opacity=".5" stroke-width="1.5"/>
     <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${sun}</g>`,
  );
}

const TICKS = Array.from({ length: 60 }, (_, i) => i * 6);

/** `from` is where the wind comes from, in degrees; the arrow shows where it blows. */
export function compass(from: number, sides: string[], value: string, unit: string): HTMLElement {
  const ticks = TICKS.map(
    (angle) =>
      `<path d="M100 8v${angle % 90 ? 9 : 13}" transform="rotate(${angle} 100 100)" stroke-opacity="${angle % 30 ? 0.3 : 0.75}"/>`,
  );
  const element = drawing(
    'compass',
    '0 0 200 200',
    `<g stroke="currentColor" stroke-width="2">${ticks.join('')}</g>
     <g transform="rotate(${(from + 180) % 360} 100 100)" stroke="currentColor" stroke-width="5"><path d="M100 24V62M100 138v34"/><path d="M90 36L100 22l10 14" stroke-linejoin="round"/></g>`,
  );
  element.append(
    ...sides.map((side, i) => h(`span.side-${i}`, side)),
    h('div.gauge-value', h('b', value), h('small', unit)),
  );
  return element;
}

const [LOWEST, HIGHEST] = [960, 1060];

export function pressureGauge(hectopascals: number, value: string, unit: string): HTMLElement {
  const share = Math.min(1, Math.max(0, (hectopascals - LOWEST) / (HIGHEST - LOWEST)));
  const ticks = Array.from({ length: 41 }, (_, i) => -120 + i * 6).map(
    (angle) => `<path d="M100 10v15" transform="rotate(${angle} 100 100)"/>`,
  );
  const element = drawing(
    'compass',
    '0 0 200 200',
    `<g stroke="currentColor" stroke-opacity=".32" stroke-width="2.5">${ticks.join('')}</g>
     <path d="M100 6v25" transform="rotate(${(-120 + share * 240).toFixed(1)} 100 100)" stroke="currentColor" stroke-width="7"/>`,
  );
  element.append(h('div.gauge-value', h('b', value), h('small', unit)));
  return element;
}
