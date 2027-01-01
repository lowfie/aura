import { h } from '../../core/dom';
import { focusable } from '../../core/focus';
import { locale, t, type TextKey } from '../../i18n';
import { formatDate } from '../../i18n/dates';
import { settings, type WeatherStyle } from '../../state/settings';
import { icon } from '../../ui/icons';
import { cityName } from './cities';
import { describeWeather } from './conditions';
import { forecast } from './forecast';
import type { Forecast } from './openMeteo';

/** OK on the widget opens the page with the details: see page.ts. */
export const WEATHER_KEY = 'weather';
/** Hours ahead shown by the hourly style. */
export const SHOWN_HOURS = [1, 3, 5, 7, 9];

/** Days ahead shown by the daily style. */
export const SHOWN_DAYS = 4;

/** What each style adds below the current weather. */
const DETAILS: Record<WeatherStyle, (data: Forecast) => HTMLElement | null> = {
  full: dailyRow,
  hours: hourlyRow,
  details: factsTable,
  line: () => null,
  minimal: () => null,
};

export function weatherWidget(): HTMLElement | null {
  const data = forecast();
  if (!settings.weather || !data) return null;
  const style = settings.weatherStyle;
  return h(
    `div.weather.panel.style-${style}`,
    focusable(WEATHER_KEY, 'content'),
    currentWeather(data, style !== 'line'),
    DETAILS[style](data),
  );
}

function currentWeather(data: Forecast, withFeelsLike: boolean): HTMLElement {
  const condition = describeWeather(data.code, data.isDay);
  return h(
    'div.weather-now',
    icon(condition.icon, 'big'),
    h('div.temperature', degrees(data.temperature)),
    h(
      'div',
      h('div.place', cityName(settings.city).split(',')[0]),
      h('div.dimmed', t(condition.text)),
      withFeelsLike && h('div.dimmed', `${t('feels')} ${degrees(data.feelsLike)}`),
    ),
  );
}

function dailyRow({ days }: Forecast): HTMLElement {
  const weekday = (date: string) => formatDate(new Date(`${date}T12:00`), locale(), { weekday: 'short' });
  return h(
    'div.weather-row',
    ...days
      .slice(1, 1 + SHOWN_DAYS)
      .map((day) =>
        h(
          'div',
          h('span.dimmed', weekday(day.date)),
          icon(describeWeather(day.code).icon),
          h('span', degrees(day.max)),
          h('span.dimmed', degrees(day.min)),
        ),
      ),
  );
}

function hourlyRow({ hours }: Forecast): HTMLElement {
  return h(
    'div.weather-row',
    ...SHOWN_HOURS.map((index) => hours[index])
      .filter(Boolean)
      .map((hour) =>
        h(
          'div',
          h('span.dimmed', hour.time),
          icon(describeWeather(hour.code, hour.isDay).icon),
          h('span', degrees(hour.temperature)),
        ),
      ),
  );
}

function factsTable(data: Forecast): HTMLElement {
  const fact = (label: TextKey, value: string) => h('div', h('span.dimmed', t(label)), h('span', value));
  return h(
    'div.weather-facts',
    fact('wind', `${Math.round(data.wind)} ${t('ms')}`),
    fact('humidity', `${Math.round(data.humidity)}%`),
    fact('sunrise', data.sunrise),
    fact('sunset', data.sunset),
  );
}

/** −3°, with a real minus sign and without a negative zero. */
export function degrees(value: number): string {
  const rounded = Math.round(value);
  return `${rounded < 0 ? '−' : ''}${Math.abs(rounded)}°`;
}
