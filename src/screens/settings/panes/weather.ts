import { h } from '../../../core/dom';
import { cityName, isSameCity, POPULAR_CITIES } from '../../../features/weather/cities';
import { searchCities } from '../../../features/weather/openMeteo';
import { t } from '../../../i18n';
import { changeSettings, settings, type City } from '../../../state/settings';
import { icon } from '../../../ui/icons';
import { toast } from '../../../ui/toast';
import { choice, control, flag, group, paneChanged } from '../controls';
import type { Pane } from './pane';

const SEARCH_KEY = 'city-search';
const MIN_QUERY = 2;

let found: City[] | null = null;
/** Grows with every search and reset, so that a late answer can be recognised. */
let searchId = 0;

export const weatherPane: Pane = {
  title: 'catWeather',
  icon: 'partly',
  content: () => [
    flag('showWeather', 'weather'),
    choice('weatherStyle', 'weatherStyle', [
      ['full', t('wsFull')],
      ['hours', t('wsHours')],
      ['details', t('wsDetails')],
      ['line', t('wsLine')],
      ['minimal', t('wsMinimal')],
    ]),
    choice('units', 'units', [
      ['c', '°C'],
      ['f', '°F'],
    ]),
    group('city', cityLine(settings.city, 'city:current'), searchLine(), ...suggestions().map(suggestionLine)),
  ],
  reset: () => {
    found = null;
    searchId++;
  },
};

const suggestions = () => found ?? POPULAR_CITIES.filter((city) => !isSameCity(city, settings.city));
const suggestionLine = (city: City, index: number) => cityLine(city, `city:${index}`);

function cityLine(city: City, key: string): HTMLElement {
  const activate = () => changeSettings({ city });
  return control(
    'div.line',
    key,
    { activate },
    h('span', cityName(city)),
    isSameCity(city, settings.city) && icon('check'),
  );
}

function searchLine(): HTMLElement {
  const input = h('input', {
    type: 'text',
    placeholder: t('findCity'),
    tabindex: '-1',
    maxlength: '60',
  }) as HTMLInputElement;
  // Enter also comes from the "done" key of the TV's on-screen keyboard.
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.stopPropagation(); // otherwise the remote would take it as OK on this line
    void search(input);
  });
  return control('div.line.search', SEARCH_KEY, { activate: (line) => line.querySelector('input')?.focus() }, input);
}

async function search(input: HTMLInputElement): Promise<void> {
  const query = input.value.trim();
  input.blur();
  if (query.length < MIN_QUERY) return;
  const id = ++searchId;
  try {
    const cities = await searchCities(query, settings.lang);
    if (id !== searchId) return;
    found = cities.length ? cities : null;
    if (!found) toast(t('notFound'));
  } catch {
    if (id !== searchId) return;
    toast(t('noWeather'));
  }
  paneChanged.emit(found ? 'city:0' : SEARCH_KEY);
}
