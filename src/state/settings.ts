import { createSignal } from '../core/signal';
import { load, save, savedRestored } from '../core/storage';

export interface City {
  name: string;
  /** English name, for the built-in cities. */
  en?: string;
  lat: number;
  lon: number;
}

export type Size = 'small' | 'medium' | 'large';
export type ClockStyle = 'bold' | 'center' | 'stacked' | 'card' | 'outline' | 'analog' | 'compact';
export type ClockFont = 'inter' | 'nunito' | 'unbounded' | 'oswald' | 'playfair' | 'mono' | 'orbitron';
export type HolidayId =
  'newYear' | 'valentine' | 'defender' | 'womensDay' | 'cosmonautics' | 'victory' | 'knowledge' | 'halloween';
export type WeatherStyle = 'full' | 'hours' | 'details' | 'line' | 'minimal';

export interface Settings {
  // Appearance
  lang: 'ru' | 'en';
  theme: 'dark' | 'light';
  accent: string;
  opacity: 'opLow' | 'opMid' | 'opHigh';
  corners: Size;
  /** `auto` follows the TV: see motion.ts. */
  motion: 'auto' | 'rich' | 'calm' | 'reduced';
  /** A soft light in the colour of the highlighted app. */
  ambient: boolean;
  /** Explanations of how things work. Errors and the help while a tile is moved always stay. */
  hideHints: boolean;

  // Wallpaper
  wallpaper: string;
  dim: Size;
  rotate: 'off' | 'hourly' | 'daily';

  // Clock
  clock: boolean;
  h24: boolean;
  clockStyle: ClockStyle;
  clockFont: ClockFont;
  clockWeight: 'thin' | 'regular' | 'heavy';
  clockSize: Size;
  clockColor: 'white' | 'accent' | 'black';
  clockOpacity: 100 | 80 | 60 | 40 | 20;

  // Home screen
  columns: 5 | 6 | 7;
  labels: 'always' | 'onFocus';
  devices: 'off' | 'list' | 'cards';
  /** The HDMI button in the top bar. */
  inputs: boolean;
  onlyConnected: boolean;

  // Holidays
  /** By date, never, or one chosen by hand. */
  holiday: 'auto' | 'off' | HolidayId;
  holidayAmount: Size;

  // Weather
  weather: boolean;
  weatherStyle: WeatherStyle;
  city: City;
  units: 'c' | 'f';
}

const DEFAULTS: Readonly<Settings> = {
  lang: 'ru',
  theme: 'dark',
  accent: '#0a84ff',
  opacity: 'opMid',
  corners: 'medium',
  motion: 'auto',
  ambient: true,
  hideHints: false,

  wallpaper: 'haze',
  dim: 'medium',
  rotate: 'off',

  clock: true,
  h24: true,
  clockStyle: 'bold',
  clockFont: 'inter',
  clockWeight: 'heavy',
  clockSize: 'medium',
  clockColor: 'white',
  clockOpacity: 100,

  columns: 6,
  labels: 'always',
  devices: 'list',
  inputs: true,
  onlyConnected: false,

  holiday: 'auto',
  holidayAmount: 'medium',

  weather: true,
  weatherStyle: 'full',
  city: { name: 'Москва', en: 'Moscow', lat: 55.7558, lon: 37.6173 },
  units: 'c',
};

const current: Settings = { ...DEFAULTS, ...migrate(load<Settings>('settings')) };

/** Read anywhere, change only through the functions below. */
export const settings: Readonly<Settings> = current;
export const settingsChanged = createSignal();

savedRestored.on(() => {
  Object.assign(current, DEFAULTS, migrate(load<Settings>('settings')));
  settingsChanged.emit();
});

export function changeSettings(patch: Partial<Settings>): void {
  Object.assign(current, patch);
  save('settings', current);
  settingsChanged.emit();
}

export const resetSettings = (): void => changeSettings(DEFAULTS);

/** Runs a function as if the patch were applied. Nothing is saved or announced; used by the preview. */
export function withSettings<T>(patch: Partial<Settings>, run: () => T): T {
  const saved = { ...current };
  Object.assign(current, patch);
  try {
    return run();
  } finally {
    Object.assign(current, saved);
  }
}

/** Brings settings saved by an older version up to date. */
function migrate(saved: Partial<Settings>): Partial<Settings> {
  const migrated = { ...saved };
  // Thin digits used to be a clock style of their own; now they are a weight.
  if ((saved.clockStyle as string | undefined) === 'thin') {
    migrated.clockStyle = 'bold';
    migrated.clockWeight = 'thin';
  }
  if ((saved.holiday as string | undefined) === 'russiaDay') migrated.holiday = 'auto';
  // It used to be the default, and the same for every TV.
  if ((saved.motion as string | undefined) === 'full') migrated.motion = 'auto';
  return migrated;
}
