import { h } from '../../../core/dom';
import { PERIODS } from '../../../features/holidays/calendar';
import { t } from '../../../i18n';
import { settings } from '../../../state/settings';
import type { Pane } from './pane';
import { choice, named } from '../controls';

export const holidaysPane: Pane = {
  title: 'catHolidays',
  icon: 'gift',
  content: () => [
    ...(settings.hideHints ? [] : [h('p.hint', t('holidayHint'))]),
    choice('holidayMode', 'holiday', named('auto', 'off', ...PERIODS.map(({ id }) => id))),
    choice('holidayAmount', 'holidayAmount', [
      ['small', t('few')],
      ['medium', t('some')],
      ['large', t('many')],
    ]),
  ],
};
