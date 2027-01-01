import { h } from '../core/dom';

/** Line icons on a 24 x 24 grid. */
const line = (body: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const cloud = '<path d="M7 18.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 11.2 3.7 3.7 0 0 0 7 18.5z"/>';
const cloudUp = '<path d="M7 15h10a3.7 3.7 0 0 0 .5-7.35A5.6 5.6 0 0 0 6.7 8.2 3.45 3.45 0 0 0 7 15z"/>';

const icons = {
  gear: line(
    '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.8"/>',
  ),
  palette: line(
    '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.6-2.2-.5-1.6.5-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z"/><circle cx="7.8" cy="11" r=".9"/><circle cx="11" cy="7.4" r=".9"/><circle cx="15.7" cy="8.8" r=".9"/>',
  ),
  image: line(
    '<rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M3.5 17l5-4.5 3.5 3 3.5-3.5 5 4.5"/>',
  ),
  clock: line('<circle cx="12" cy="12" r="9"/><path d="M12 6.800V12l3.5 2.2"/>'),
  play: line('<path d="M8.5 6.500v11l9-5.500z" fill="currentColor"/>'),
  tv: line(
    '<rect x="2.8" y="4.5" width="18.4" height="12.5" rx="2.5"/><path d="M8.5 20.500h7"/><circle cx="12" cy="10.75" r="2.1"/><path d="M12 7.200v1.200M12 13.100v1.200M8.45 10.750h1.200M14.35 10.750h1.2"/>',
  ),
  wifi: line(
    '<path d="M2.8 9.300a13.5 13.5 0 0 1 18.4 0M6 12.800a8.8 8.8 0 0 1 12 0M9.1 16.200a4.3 4.3 0 0 1 5.8 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
  ),
  wired: line(
    '<rect x="8.5" y="3.5" width="7" height="5.5" rx="1.5"/><rect x="3" y="15" width="7" height="5.5" rx="1.5"/><rect x="14" y="15" width="7" height="5.5" rx="1.5"/><path d="M12 9v3M6.5 15v-3h11v3"/>',
  ),
  offline: line(
    '<path d="M2.8 9.300a13.5 13.5 0 0 1 5-3M12 5.700a13.5 13.5 0 0 1 9.2 3.600M6 12.800a8.8 8.8 0 0 1 4-2.200M15 11a8.8 8.8 0 0 1 3 1.800M9.1 16.200a4.3 4.3 0 0 1 5.8 0M4 3.500l16 17"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
  ),
  grid: line(
    '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  ),
  home: line('<path d="M3.5 11.500L12 4l8.5 7.5"/><path d="M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9"/>'),
  gift: line(
    '<path d="M4 11h16v9.5H4zM3 7.5h18V11H3zM12 7.5v13M12 7.5C9 7.5 7 6.5 7 4.8 7 3.2 9.5 2.5 12 7.5c2.5-5 5-4.3 5-2.7 0 1.7-2 2.7-5 2.7z"/>',
  ),
  info: line('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.600v.1"/>'),
  globe: line('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'),
  hdmi: line('<path d="M3 8.500h18v4.200l-2.7 3.300H5.700L3 12.700z"/><path d="M7 11.700h10"/>'),
  back: line('<path d="M14.5 5.500L8 12l6.5 6.500"/>'),
  next: line('<path d="M9.5 5.500L16 12l-6.5 6.500"/>'),
  close: line('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  check: line('<path d="M5 12.500l4.5 4.500L19 7.5"/>'),
  sun: line(
    '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.500v2.300M12 19.200v2.300M2.5 12h2.300M19.2 12h2.300M5.3 5.300l1.6 1.600M17.1 17.100l1.6 1.600M5.3 18.700l1.6-1.600M17.1 6.900l1.6-1.6"/>',
  ),
  moon: line('<path d="M20 14.300A8.3 8.3 0 0 1 9.7 4a8.3 8.3 0 1 0 10.3 10.300z"/>'),
  cloud: line(cloud),
  partly: line('<path d="M8.5 5.500A3.8 3.8 0 0 1 14.8 7M9.5 1.800v1.500M4.2 4l1 1M15.8 4l-1 1M2.8 9h1.5"/>' + cloud),
  rain: line(cloudUp + '<path d="M8 18l-.8 2.500M12.3 18l-.8 2.500M16.6 18l-.8 2.5"/>'),
  snow: line(cloudUp + '<path d="M8 18.500v.1M12 18.500v.1M16 18.500v.1M10 21v.1M14 21v.1" stroke-width="2.4"/>'),
  storm: line(cloudUp + '<path d="M12.8 16.500L10.5 19.500h3L11.3 22.5"/>'),
  fog: line(cloudUp + '<path d="M5 18.300h14M7.5 21.300h9"/>'),
  // Clock face: ticks, then the hour, minute and second hands turned by features/clock.ts.
  dial: `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="100" cy="100" r="96" stroke-width="3" opacity=".55"/><path stroke-width="4" d="${Array.from(
    { length: 12 },
    (_, i) => {
      const a = (i * Math.PI) / 6;
      const p = (r: number) => `${(100 + r * Math.sin(a)).toFixed(1)} ${(100 - r * Math.cos(a)).toFixed(1)}`;
      return `M${p(i % 3 ? 82 : 76)}L${p(86)}`;
    },
  ).join(
    '',
  )}"/><line class="hour" x1="100" y1="100" x2="100" y2="54" stroke-width="8"/><line class="minute" x1="100" y1="100" x2="100" y2="30" stroke-width="5"/><line class="second" x1="100" y1="112" x2="100" y2="26" stroke-width="2.5"/><circle cx="100" cy="100" r="5" fill="currentColor" stroke="none"/></svg>`,
} as const;
export type IconName = keyof typeof icons;

/** The same as a complete picture in one colour, for a canvas. */
export const iconMarkup = (name: IconName, color: string): string =>
  icons[name]
    .replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"')
    .replaceAll('currentColor', color);

/** An icon from the set above. */
export function icon(name: IconName, ...classes: string[]): HTMLElement {
  const element = h(['span', 'icon', ...classes].join('.'));
  element.innerHTML = icons[name]; // constant markup from this file only
  return element;
}
