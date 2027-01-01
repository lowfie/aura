import { h } from '../../../core/dom';
import { askToBecomeHome } from '../../../features/homeRequest';
import { openTvSettings } from '../../../features/launch';
import { t } from '../../../i18n';
import { tv } from '../../../platform/homeChooser';
import { initFavorites, resetLayout } from '../../../state/layout';
import { resetSettings, settings } from '../../../state/settings';
import { icon } from '../../../ui/icons';
import { choice, control, group, lines, paneChanged } from '../controls';
import type { Pane } from './pane';

/** Reset needs a second press. */
let isResetArmed = false;

export const systemPane: Pane = {
  title: 'catSystem',
  icon: 'globe',
  content: () => [
    choice('language', 'lang', [
      ['ru', 'Русский'],
      ['en', 'English'],
    ]),
    group('homeApp', homeLine(), tvSettingsLine()),
    lines(resetLine()),
  ],
  reset: () => {
    isResetArmed = false;
  },
};

function homeLine(): HTMLElement {
  const status = tv.homeProblem ?? (tv.isHome ? 'isHome' : 'notHome');
  const action = tv.isHome ? icon('check') : h('em', t(tv.homeProblem ? 'openIt' : 'makeHome'));
  return control('div.line', 'home', { activate: () => void askToBecomeHome() }, h('span', t(status)), action);
}

function tvSettingsLine(): HTMLElement {
  const activate = () => void openTvSettings();
  return control('div.line', 'tv-settings', { activate }, h('span', t('tvSettings')), h('em', t('openIt')));
}

function resetLine(): HTMLElement {
  const activate = () => {
    if (!isResetArmed) {
      isResetArmed = true;
      paneChanged.emit(undefined);
      return;
    }
    isResetArmed = false;
    resetLayout();
    resetSettings();
    initFavorites(tv.apps, settings.columns);
  };
  return control('div.line.danger', 'reset', { activate }, t(isResetArmed ? 'resetAsk' : 'reset'));
}
