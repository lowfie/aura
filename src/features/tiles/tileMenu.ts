import { t } from '../../i18n';
import { closeApp, uninstallApp } from '../../platform/commands';
import { tv, type AppItem } from '../../platform/homeChooser';
import { isFavorite, toggleFavorite, toggleHidden, type AppList } from '../../state/layout';
import type { Menu, MenuEntry } from '../../ui/menu';
import { toast } from '../../ui/toast';
import { launch } from '../launch';
import { startMoving } from './mover';

/** The actions for one app; the list says which order "Move" changes. */
export function tileMenu(app: AppItem, tile: HTMLElement, list: AppList): Menu {
  return { title: app.title, entries: [...ownEntries(app, tile, list), ...tvEntries(app)] };
}

function ownEntries(app: AppItem, tile: HTMLElement, list: AppList): MenuEntry[] {
  const favorite = isFavorite(app.key);
  return [
    { label: t('open'), run: () => void launch(app, tile) },
    {
      label: t('move'),
      run: () => {
        startMoving(app.key, list);
        toast(t('moveHint'), { stays: true });
      },
    },
    {
      label: t(favorite ? 'fromFav' : 'toFav'),
      run: () => {
        toggleFavorite(app.key);
        if (!favorite) toast(t('added'));
      },
    },
    {
      label: t('hide'),
      run: () => {
        toggleHidden(app.key);
        toast(t('hidden'));
      },
    },
  ];
}

/** Home Chooser lets only the chosen home screen close and uninstall apps. */
function tvEntries(app: AppItem): MenuEntry[] {
  if (!tv.isHome) return [];
  const entries: MenuEntry[] = [];
  if (tv.running.has(app.id)) {
    entries.push({ label: t('closeApp'), run: async () => toast(t((await closeApp(app.id)) ? 'closed' : 'failed')) });
  }
  if (app.removable && !app.isBookmark) {
    entries.push({
      label: t('uninstall'),
      isDanger: true,
      run: async () => {
        if (!(await uninstallApp(app.id))) toast(t('failed'));
      },
    });
  }
  return entries;
}
