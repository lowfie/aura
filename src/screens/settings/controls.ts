/** Building blocks of the settings panes. Each control registers what it does and what it would change. */
import { h, type Child } from '../../core/dom';
import { focusable } from '../../core/focus';
import { createSignal } from '../../core/signal';
import { t, type TextKey } from '../../i18n';
import { icon } from '../../ui/icons';
import { changeSettings, settings, type Settings } from '../../state/settings';

interface Control {
  /** Gets the element in the page, which may be older than the control. */
  activate: (element: HTMLElement) => void;
  /** Settings this control would set, shown in the preview while it is highlighted. */
  patch?: Partial<Settings>;
  /** Left and right on a line with several values. False when there is no other value that way. */
  turn?: (by: 1 | -1) => boolean;
}

const controls = new Map<string, Control>();
export const controlOf = (key: string): Control | undefined => controls.get(key);
export const forgetControls = (): void => controls.clear();

/** A pane changed something of its own, outside the settings. Carries the control to highlight, if another. */
export const paneChanged = createSignal<string | undefined>();

export function control(spec: string, key: string, behaviour: Control, ...children: Child[]): HTMLElement {
  return h(spec, register(key, behaviour), ...children);
}

function register(key: string, behaviour: Control): Record<string, string> {
  controls.set(key, behaviour);
  return focusable(key, 'pane');
}

/** A control that sets settings and can be previewed. */
export const setter = (patch: Partial<Settings>): Control => ({ activate: () => changeSettings(patch), patch });

export const group = (title: TextKey, ...children: Child[]): HTMLElement =>
  h('div.group', h('h3', t(title)), ...children);

export const lines = (...children: Child[]): HTMLElement => h('div.group', ...children);

/** The rest of the row goes on beyond the edge; the width is in settings.css. */
const VISIBLE_IN_STRIP = 3;

type SimpleName = { [K in keyof Settings]: Settings[K] extends string | number ? K : never }[keyof Settings];
type Option<K extends SimpleName> = readonly [value: Settings[K], label: Child];

/** One of several values, as a line that shows the chosen one: left and right turn to the next, OK goes round. */
export function choice<K extends SimpleName>(title: TextKey, name: K, options: Option<K>[]): HTMLElement {
  const index = options.findIndex(([value]) => value === settings[name]);
  const turn = (by: 1 | -1, isRound = false): boolean => {
    const now = options.findIndex(([value]) => value === settings[name]);
    const next = isRound ? options[(now + by + options.length) % options.length] : options[now + by];
    if (!next) return false;
    changeSettings({ [name]: next[0] });
    return true;
  };
  const arrow = (by: 1 | -1) =>
    h(options[index + by] ? 'i.turn' : 'i.turn.end', { 'data-turn': String(by) }, icon(by < 0 ? 'back' : 'next'));
  return h(
    'div.line.stepper',
    { ...register(name, { activate: () => void turn(1, true), turn }), 'data-value': String(settings[name]) },
    h('span', t(title)),
    h('div.steps', arrow(-1), h('div.step-value', options[index]?.[1] ?? ''), arrow(1)),
  );
}

/** For values that are text keys themselves. */
export const named = <T extends TextKey>(...values: T[]): [T, string][] => values.map((value) => [value, t(value)]);

/** For values whose text has a key of its own. */
export const labelled = <T extends string>(labels: Record<T, TextKey>): [T, string][] =>
  (Object.entries(labels) as [T, TextKey][]).map(([value, key]) => [value, t(key)]);

export const switchMark = (isOn: boolean): HTMLElement => h(isOn ? 'div.switch.on' : 'div.switch', h('i'));

type FlagName = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

/** An on/off setting. It is not previewed in advance: showing the opposite state would only confuse. */
export function flag(title: TextKey, name: FlagName): HTMLElement {
  const activate = () => changeSettings({ [name]: !settings[name] });
  return control('div.line', `flag:${name}`, { activate }, h('span', t(title)), switchMark(settings[name]));
}

/** Pictures in one row that is turned over with the arrows, or with the two buttons beside the title. */
export function strip(title: TextKey, items: HTMLElement[]): HTMLElement {
  const arrow = (by: 1 | -1) => h('i.turn', { 'data-turn': String(by) }, icon(by < 0 ? 'back' : 'next'));
  const isLong = items.length > VISIBLE_IN_STRIP;
  return h(
    'div.group.strip-group',
    h('div.strip-head', h('h3', t(title)), isLong && h('div.steps', arrow(-1), arrow(1))),
    h('div.strip', ...items),
  );
}
