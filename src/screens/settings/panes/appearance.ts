import { h } from '../../../core/dom';
import { settings } from '../../../state/settings';
import { choice, control, flag, group, named, setter } from '../controls';
import type { Pane } from './pane';
import { t } from '../../../i18n';

const ACCENTS = ['#0a84ff', '#30b0c7', '#34c759', '#ffcc00', '#ff9500', '#ff453a', '#ff375f', '#bf5af2', '#ffffff'];

export const appearancePane: Pane = {
  title: 'catLook',
  icon: 'palette',
  content: () => [
    choice('theme', 'theme', named('dark', 'light')),
    group('accent', h('div.chips', ...ACCENTS.map(accentDot))),
    choice('opacity', 'opacity', named('opLow', 'opMid', 'opHigh')),
    choice('corners', 'corners', named('small', 'medium', 'large')),
    flag('ambient', 'ambient'),
    choice('motion', 'motion', [['auto', t('motionAuto')], ...named('rich', 'calm', 'reduced')]),
    flag('hideHints', 'hideHints'),
  ],
};

function accentDot(accent: string): HTMLElement {
  const spec = settings.accent === accent ? 'div.dot.on' : 'div.dot';
  const dot = control(spec, `accent:${accent}`, setter({ accent }));
  dot.style.background = accent;
  return dot;
}
