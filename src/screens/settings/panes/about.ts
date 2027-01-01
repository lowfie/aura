import logoDark from '../../../../docs/images/logo-dark.svg';
import logoLight from '../../../../docs/images/logo-light.svg';
import { h } from '../../../core/dom';
import { t } from '../../../i18n';
import type { Pane } from './pane';

export const aboutPane: Pane = {
  title: 'catAbout',
  icon: 'info',
  content: () => [
    h(
      'div.about',
      // For a dark and for a light theme; the styles show one of them.
      h('img.logo.on-dark', { src: logoDark, alt: 'Aura' }),
      h('img.logo.on-light', { src: logoLight, alt: 'Aura' }),
      h('p', `${t('version')} ${__APP_VERSION__}`),
      h('p.hint', t('credits')),
    ),
  ],
};
