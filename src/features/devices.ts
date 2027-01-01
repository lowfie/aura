import { h } from '../core/dom';
import { focusable } from '../core/focus';
import { t } from '../i18n';
import { tv, type InputItem } from '../platform/homeChooser';
import { settings } from '../state/settings';
import { icon } from '../ui/icons';

const MAX_IN_WIDGET = 4;

/** The TV's inputs with the devices on them, connected ones first. */
export const visibleInputs = (): InputItem[] =>
  tv.inputs
    .filter((input) => input.connected || !settings.onlyConnected)
    .sort((a, b) => Number(b.connected) - Number(a.connected));

/** The widget on the main screen: OK switches the TV to the input. */
export function devicesWidget(): HTMLElement | null {
  const inputs = visibleInputs().slice(0, MAX_IN_WIDGET);
  if (settings.devices === 'off' || !inputs.length) return null;
  return h(
    `div.devices.panel.style-${settings.devices}`,
    h('h3', t('devices')),
    h('div.device-list', ...inputs.map(deviceButton)),
  );
}

function deviceButton(input: InputItem): HTMLElement {
  return h(
    input.connected ? 'div.device' : 'div.device.idle',
    focusable(input.key, 'content'),
    icon('hdmi'),
    h('div', h('span', input.title), h('small', t(input.connected ? 'plugged' : 'unplugged'))),
    input.connected && h('i.status-dot'),
  );
}
