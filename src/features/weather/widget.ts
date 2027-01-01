import { h } from '../../core/dom';
import { focusable } from '../../core/focus';
import { shortWeekday, t, type TextKey } from '../../i18n';
import { settings, type WeatherStyle } from '../../state/settings';
import { icon } from '../../ui/icons';
import { shortCityName } from './cities';
import { describeWeather } from './conditions';
import { forecast } from './forecast';
import type { Forecast, ForecastDay, ForecastHour } from './openMeteo';

/** OK on the widget opens the page with the details: see page.ts. */
export const WEATHER_KEY = 'weather';

/** What the hourly style shows: every other hour from the next one on. */
export const nextHours = ({ hours }: Forecast): ForecastHour[] => hours.slice(1, 10).filter((_, i) => i % 2 === 0);

/** What the daily style shows: the days after today. */
export const nextDays = ({ days }: Forecast): ForecastDay[] => days.slice(1, 5);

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
      h('div.place', shortCityName()),
      h('div.dimmed', t(condition.text)),
      withFeelsLike && h('div.dimmed', `${t('feels')} ${degrees(data.feelsLike)}`),
    ),
  );
}

function dailyRow(data: Forecast): HTMLElement {
  const day = ({ date, code, max, min }: ForecastDay) =>
    h(
      'div',
      h('span.dimmed', shortWeekday(date)),
      icon(describeWeather(code).icon),
      h('span', degrees(max)),
      h('span.dimmed', degrees(min)),
    );
  return h('div.weather-row', ...nextDays(data).map(day));
}

function hourlyRow(data: Forecast): HTMLElement {
  const hour = ({ time, code, isDay, temperature }: ForecastHour) =>
    h('div', h('span.dimmed', time), icon(describeWeather(code, isDay).icon), h('span', degrees(temperature)));
  return h('div.weather-row', ...nextHours(data).map(hour));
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
