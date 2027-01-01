import { choice, flag, named } from '../controls';
import type { Pane } from './pane';

export const homePane: Pane = {
  title: 'catHome',
  icon: 'home',
  content: () => [
    choice('tiles', 'columns', [
      [5, '5'],
      [6, '6'],
      [7, '7'],
    ]),
    choice('devicesWidget', 'devices', named('off', 'list', 'cards')),
    choice('labels', 'labels', named('always', 'onFocus')),
    flag('showInputs', 'inputs'),
    flag('onlyConnected', 'onlyConnected'),
  ],
};
