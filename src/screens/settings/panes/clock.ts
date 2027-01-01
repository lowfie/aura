import { h } from '../../../core/dom';
import { CLOCK_FONTS } from '../../../features/theme';
import { t } from '../../../i18n';
import type { ClockFont } from '../../../state/settings';
import { choice, flag, named } from '../controls';
import type { Pane } from './pane';

const FONT_SAMPLE = '12:45';
const OPACITIES = [100, 80, 60, 40, 20] as const;

export const clockPane: Pane = {
  title: 'catClock',
  icon: 'clock',
  content: () => [
    flag('showClock', 'clock'),
    flag('clock24', 'h24'),
    choice('clockStyle', 'clockStyle', named('bold', 'center', 'stacked', 'card', 'outline', 'analog', 'compact')),
    choice(
      'font',
      'clockFont',
      (Object.keys(CLOCK_FONTS) as ClockFont[]).map((font) => [font, fontSample(font)]),
    ),
    choice(
      'clockOpacity',
      'clockOpacity',
      OPACITIES.map((value) => [value, `${value}%`]),
    ),
    choice('weight', 'clockWeight', named('thin', 'regular', 'heavy')),
    choice('size', 'clockSize', named('small', 'medium', 'large')),
    choice('clockColor', 'clockColor', [
      ['white', t('white')],
      ['accent', t('byAccent')],
      ['black', t('black')],
    ]),
  ],
};

/** Each font is written in itself. */
function fontSample(font: ClockFont): HTMLElement {
  const sample = h('b', FONT_SAMPLE);
  sample.style.fontFamily = `'${CLOCK_FONTS[font].family}'`;
  return sample;
}
