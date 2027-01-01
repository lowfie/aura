import { h } from '../../../core/dom';
import { cityName, isSameCity, POPULAR_CITIES } from '../../../features/weather/cities';
import { searchCities } from '../../../features/weather/citySearch';
import { t, type TextKey } from '../../../i18n';
import { changeSettings, settings, type City } from '../../../state/settings';
import { icon } from '../../../ui/icons';
import { choice, control, flag, group, labelled, paneChanged } from '../controls';
import type { Pane } from './pane';

const SEARCH_KEY = 'city-search';
const MIN_QUERY = 2;
/** The search begins this long after the last letter. */
const TYPING_MS = 250;

/** What the search has led to: cities, or the reason why there are none. Null while nothing is searched for. */
let found: City[] | null = null;
let problem: TextKey | null = null;
/** What was asked for last; a late answer to anything before it is ignored. */
let query = '';
let answered = Promise.resolve();
let typingTimer = 0;

export const weatherPane: Pane = {
  title: 'catWeather',
  icon: 'partly',
  content: () => [
    flag('showWeather', 'weather'),
    choice(
      'weatherStyle',
      'weatherStyle',
      labelled({ full: 'wsFull', hours: 'wsHours', details: 'wsDetails', line: 'wsLine', minimal: 'wsMinimal' }),
    ),
    choice('units', 'units', [
      ['c', '°C'],
      ['f', '°F'],
    ]),
    group(
      'city',
      cityLine(settings.city, 'city:current'),
      searchLine(),
      problem && h('p.hint', t(problem)),
      ...suggestions().map(suggestionLine),
    ),
  ],
  reset: () => {
    void search('');
    const input = document.querySelector<HTMLInputElement>('.search input');
    if (input) input.value = '';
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
  const text = () => input.value.trim();
  input.addEventListener('input', () => {
    clearTimeout(typingTimer);
    typingTimer = window.setTimeout(() => void search(text()).then(() => paneChanged.emit(undefined)), TYPING_MS);
  });
  // Enter also comes from the "done" key of the TV's on-screen keyboard.
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.stopPropagation(); // otherwise the remote would take it as OK on this line
    input.blur();
    void search(text()).then(() => paneChanged.emit(found?.length ? 'city:0' : SEARCH_KEY));
  });
  return control('div.line.search', SEARCH_KEY, { activate: (line) => line.querySelector('input')?.focus() }, input);
}

/** Done when the answer is there; the same query is not asked for twice. */
function search(text: string): Promise<void> {
  clearTimeout(typingTimer);
  if (text !== query) {
    query = text;
    answered = ask(text);
  }
  return answered;
}

async function ask(text: string): Promise<void> {
  let cities: City[] | null = null;
  let reason: TextKey | null = null;
  try {
    if (text.length >= MIN_QUERY) cities = await searchCities(text, settings.lang);
    if (cities && !cities.length) reason = 'notFound';
  } catch {
    reason = 'noWeather';
  }
  if (text !== query) return;
  found = cities;
  problem = reason;
  if (reason === 'noWeather') query = ''; // the next try asks again
}
