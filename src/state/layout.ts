/** Which apps are favorites or hidden, and their order. Apps are known here only by their key. */
import { createSignal } from '../core/signal';
import { load, save, savedRestored } from '../core/storage';

interface Layout {
  /** null until the TV has reported its apps for the first time. */
  favorites: string[] | null;
  order: string[];
  hidden: string[];
}
interface Keyed {
  key: string;
}
export type AppList = 'favorites' | 'order';

const empty = (): Layout => ({ favorites: null, order: [], hidden: [] });
const layout: Layout = { ...empty(), ...load<Layout>('layout') };

export const layoutChanged = createSignal();

savedRestored.on(() => {
  Object.assign(layout, empty(), load<Layout>('layout'));
  layoutChanged.emit();
});

function change(patch: Partial<Layout>): void {
  Object.assign(layout, patch);
  save('layout', layout);
  layoutChanged.emit();
}

export const isFavorite = (key: string): boolean => layout.favorites?.includes(key) ?? false;
export const isHidden = (key: string): boolean => layout.hidden.includes(key);

/** Fills the favorites on the very first start. */
export function initFavorites(apps: Keyed[], count: number): void {
  if (!layout.favorites && apps.length) change({ favorites: apps.slice(0, count).map((app) => app.key) });
}

export function favoriteApps<T extends Keyed>(apps: T[]): T[] {
  const byKey = new Map(apps.map((app) => [app.key, app]));
  return (layout.favorites ?? [])
    .map((key) => byKey.get(key))
    .filter((app): app is T => app !== undefined && !isHidden(app.key));
}

/** Visible apps in the user's order; new ones follow in the TV's own order. */
export function orderedApps<T extends Keyed>(apps: T[]): T[] {
  const rank = new Map(layout.order.map((key, index) => [key, index]));
  const rankOf = (app: T) => rank.get(app.key) ?? layout.order.length;
  const place = new Map(apps.map((app, index) => [app, index])); // webOS 5 mixes up equal ones
  const placeOf = (app: T) => place.get(app) ?? 0;
  return apps.filter((app) => !isHidden(app.key)).sort((a, b) => rankOf(a) - rankOf(b) || placeOf(a) - placeOf(b));
}

const toggled = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

export const toggleFavorite = (key: string): void => change({ favorites: toggled(layout.favorites ?? [], key) });
export const toggleHidden = (key: string): void => change({ hidden: toggled(layout.hidden, key) });

/** Saves a new order of the visible apps. Hidden or missing ones keep a place at the end. */
export function saveOrder(list: AppList, keys: string[]): void {
  const rest = (layout[list] ?? []).filter((key) => !keys.includes(key));
  change({ [list]: [...keys, ...rest] });
}

export const resetLayout = (): void => change(empty());
