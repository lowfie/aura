/** Changing the order of tiles: with the arrows after "Move" in the menu, or by dragging with the pointer. */
import type { Direction } from '../../core/focus';
import { createSignal } from '../../core/signal';
import { tv } from '../../platform/homeChooser';
import { favoriteApps, orderedApps, saveOrder, type AppList } from '../../state/layout';
import { settings } from '../../state/settings';

let moving: { key: string; list: AppList; before: string[] } | null = null;

export const movingKey = (): string | null => moving?.key ?? null;
/** A move has started or ended. */
export const movingChanged = createSignal();

export function startMoving(key: string, list: AppList): void {
  moving = { key, list, before: [] };
  moving.before = currentKeys();
  document.body.classList.add('editing');
  movingChanged.emit();
}

export function stopMoving(): void {
  if (!moving) return;
  moving = null;
  document.body.classList.remove('editing');
  movingChanged.emit();
}

/** Puts the tile back where it was. */
export function cancelMoving(): void {
  if (!moving) return;
  const { list, before } = moving;
  if (before.join() !== currentKeys().join()) saveOrder(list, before);
  stopMoving();
}

export function moveBy(direction: Direction): void {
  const steps = { left: -1, right: 1, up: -settings.columns, down: settings.columns };
  moveToIndex(currentKeys().indexOf(moving?.key ?? '') + steps[direction]);
}

/** Moves the tile to the place of another one. */
export const moveTo = (key: string): void => moveToIndex(currentKeys().indexOf(key));

function currentKeys(): string[] {
  if (!moving) return [];
  const apps = moving.list === 'favorites' ? favoriteApps(tv.apps) : orderedApps(tv.apps);
  return apps.map((app) => app.key);
}

function moveToIndex(to: number): void {
  if (!moving) return;
  const keys = currentKeys();
  const from = keys.indexOf(moving.key);
  if (from < 0 || to < 0 || to >= keys.length || to === from) return;
  keys.splice(from, 1);
  keys.splice(to, 0, moving.key);
  saveOrder(moving.list, keys);
}
