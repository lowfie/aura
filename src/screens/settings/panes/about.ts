import { h } from '../../../core/dom';
import { t } from '../../../i18n';
import type { Pane } from './pane';

export const aboutPane: Pane = {
  title: 'catAbout',
  icon: 'info',
  content: () => [
    h('div.about', h('div.logo', 'Aura'), h('p', `${t('version')} ${__APP_VERSION__}`), h('p.hint', t('credits'))),
  ],
};
