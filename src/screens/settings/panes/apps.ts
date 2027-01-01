import { h } from '../../../core/dom';
import { t } from '../../../i18n';
import { tv, type AppItem } from '../../../platform/homeChooser';
import { isHidden, toggleHidden } from '../../../state/layout';
import { control, lines, switchMark } from '../controls';
import { settings } from '../../../state/settings';
import type { Pane } from './pane';

const PREFIX = 'app:';

/** The app a control of this pane stands for, so that the preview can highlight it. */
export const appKeyOf = (controlKey: string): string | undefined =>
  controlKey.startsWith(PREFIX) ? controlKey.slice(PREFIX.length) : undefined;

export const appsPane: Pane = {
  title: 'catApps',
  icon: 'grid',
  content: () => [...hint(), lines(...tv.apps.map(appLine))],
};

function appLine({ key, title }: AppItem): HTMLElement {
  const hidden = isHidden(key);
  return control(
    'div.line',
    PREFIX + key,
    { activate: () => toggleHidden(key) },
    h('span', title),
    h('em', t(hidden ? 'isHidden' : 'shown')),
    switchMark(!hidden),
  );
}

/** What is wrong with the TV is said in any case. */
function hint(): HTMLElement[] {
  const text = tv.problem ?? (settings.hideHints ? null : 'appsHint');
  return text ? [h('p.hint', t(text))] : [];
}
