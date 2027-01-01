import { h } from '../../core/dom';
import { focusable, focusKey } from '../../core/focus';
import { t } from '../../i18n';
import { appIcon } from '../../platform/appIcons';
import { appByKey, tv, type AppItem } from '../../platform/homeChooser';
import { movingKey } from './mover';

const tileSelector = (key: string): string => `.tile[data-focus="${CSS.escape(key)}"]`;

/** A wrapping row of app tiles, or a hint when there are none. */
export function tileList(apps: AppItem[]): HTMLElement {
  if (apps.length) return h('div.tiles', ...apps.map(tile));
  return h('p.hint', t(tv.ready ? (tv.problem ?? 'emptyFav') : 'loading'));
}

function tile(app: AppItem): HTMLElement {
  return h(
    app.key === movingKey() ? 'div.tile.moving' : 'div.tile',
    focusable(app.key, 'content'),
    h('div.tile-card', tileArt(app)),
    h('div.tile-name', app.title),
  );
}

/** The colour that the app itself brings; without one the light is white. */
export function glowOf(app: AppItem): string | null {
  const icon = appIcon(app.key);
  if (icon) return icon.glowColor;
  return app.color && CSS.supports('color', app.color) ? app.color : null;
}

/** Puts a freshly loaded icon on the app's tiles without redrawing the rest. */
export function refreshTileArt(app: AppItem): void {
  document.querySelectorAll(`${tileSelector(app.key)} .tile-art`).forEach((art) => art.replaceWith(tileArt(app)));
}

/** Shows the green dots where they belong now. They are no part of what is drawn, or a tile would be new with each. */
export function markRunningTiles(): void {
  document.querySelectorAll<HTMLElement>('.tile').forEach((element) => {
    const app = appByKey(focusKey(element));
    element.classList.toggle('running', !!app && tv.running.has(app.id));
  });
}

export function tileArt(app: AppItem): HTMLElement {
  const art = h('div.tile-art');
  const icon = appIcon(app.key);
  const color = icon?.edgeColor ?? app.color;
  if (color && CSS.supports('color', color)) art.style.background = color;
  if (icon) {
    art.append(h('img', { src: icon.url, alt: '', draggable: 'false' }));
    if (icon.isWide) art.classList.add('wide');
    else if (!icon.edgeColor) art.classList.add('loose');
  } else {
    art.append(h('b', app.title)); // the name, as large as it fits: one letter says nothing
  }
  art.append(h('i.tile-running'));
  return art;
}
