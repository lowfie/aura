/** All about the weather in a window that grows out of the widget: now, by the hour, ten days, and a card for every detail. */
import { h, type Child } from '../../core/dom';
import { locale, shortWeekday, t, type TextKey } from '../../i18n';
import { formatDate } from '../../i18n/dates';
import { GLIDE, isMoving } from '../../state/motion';
import { settings } from '../../state/settings';
import { icon } from '../../ui/icons';
import { menuButton } from '../../ui/menu';
import { shortCityName } from './cities';
import { describeWeather } from './conditions';
import { forecast, forecastTime } from './forecast';
import { compass, pressureGauge, sunArc } from './gauges';
import type { Forecast, ForecastDay } from './openMeteo';
import { degrees } from './widget';

const SHOWN_HOURS = 12;
/** The window has grown most of the way by then. */
const GLASS_MS = 180;
const PART_MS = 34;
/** A chance of rain below this is not worth a word. */
const WORTH_SAYING = 15;
/** So much warmer or colder than it is, in degrees, is felt. */
const FELT_DIFFERENCE = 2;
const HPA_TO_MMHG = 0.750062;

const GROW: KeyframeAnimationOptions = { duration: 340, easing: GLIDE };
/** Sets off softly too, so that the eye can follow the window into the widget. */
const SHRINK: KeyframeAnimationOptions = { duration: 360, easing: 'cubic-bezier(0.4, 0, 0.1, 1)', fill: 'forwards' };

/** Null while there is no forecast. */
export function weatherPage(): HTMLElement | null {
  const data = forecast();
  if (!data) return null;
  return h(
    'div.weather-page',
    h('div.weather-glass'),
    h(
      'div.weather-body',
      h('div.weather-side', now(data), card('tenDays', ...tenDays(data.days))),
      h(
        'div.weather-main',
        buttons(),
        card('hourlyForecast', hours(data)),
        h(
          'div.weather-cards',
          uvCard(data),
          sunCard(data),
          windCard(data),
          precipitationCard(data),
          feelsCard(data),
          humidityCard(data),
          visibilityCard(data),
          pressureCard(data),
        ),
      ),
    ),
  );
}

/**
 * The parts come one after another. That is how it looks best, and how the TV can do it: the whole page
 * at once takes it half a second to paint, one card only a frame.
 */
function bringIn(parts: Element[]): void {
  const next = () => {
    parts.shift()?.classList.add('in');
    if (parts.length) setTimeout(next, isMoving() ? PART_MS : 0);
  };
  setTimeout(next, isMoving() ? GLASS_MS : 0);
}

/** The window comes out of the widget. Only the glass grows; the text follows once it is really on its way. */
export async function growFrom(widget: DOMRect | undefined, page: HTMLElement): Promise<void> {
  const [glass, body] = page.children;
  const transform = placeOf(widget, body);
  if (transform) await glass.animate([{ opacity: 0, transform }, { opacity: 1, offset: 0.35 }, {}], GROW).ready;
  bringIn(Array.from(page.querySelectorAll('.weather-buttons, .weather-head, .weather-card')));
}

/** And back into it, with the text, which is gone before the main screen shows up. The glass turns into the widget. */
export function shrinkInto(widget: DOMRect | undefined, page: HTMLElement): void {
  const [glass, body] = page.children;
  const transform = placeOf(widget, body);
  if (!transform) return;
  body.animate([{}, { transform }], SHRINK);
  // It may still be growing, and sets off from where it is.
  glass.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, transform }], SHRINK);
}

/** What lays the window over the widget, or null when nothing is to move. The body has the size of the window. */
function placeOf(widget: DOMRect | undefined, body: Element): string | null {
  if (!widget || !isMoving()) return null;
  const window = body.getBoundingClientRect();
  const scale = `scale(${widget.width / window.width}, ${widget.height / window.height})`;
  return `translate(${widget.left - window.left}px, ${widget.top - window.top}px) ${scale}`;
}

function now({ temperature, code, isDay, days: [today] }: Forecast): HTMLElement {
  return h(
    'div.weather-head',
    h('div.weather-city', shortCityName()),
    h('div.weather-degrees', degrees(temperature)),
    h('div.weather-condition', t(describeWeather(code, isDay).text)),
    h('div.weather-range', `${t('maxShort')} ${degrees(today.max)}, ${t('minShort')} ${degrees(today.min)}`),
  );
}

function buttons(): HTMLElement {
  const time = formatDate(forecastTime(), locale(), { hour: '2-digit', minute: '2-digit', hour12: !settings.h24 });
  return h(
    'div.weather-buttons',
    h('span', `${t('updated')} ${time} · Open-Meteo`),
    h('div.weather-button', menuButton(1), t('weatherSettings')),
    h('div.weather-button', menuButton(0), t('close')),
  );
}

const card = (title: TextKey, ...content: Child[]): HTMLElement => h('div.weather-card', h('h4', t(title)), ...content);

/** A card with one large value and a line of explanation at the bottom. */
const factCard = (title: TextKey, value: Child, note: Child, ...drawing: Child[]): HTMLElement =>
  card(title, h('div.weather-value', value), ...drawing, h('p', note));

// ---- by the hour and by the day ----

const chanceOf = (chance: number): string => (chance >= WORTH_SAYING ? `${Math.round(chance / 5) * 5}%` : '');

function hours(data: Forecast): HTMLElement {
  const cityTime = new Date(Date.now() + data.utcOffsetSeconds * 1000);
  const hour = `${String(cityTime.getUTCHours()).padStart(2, '0')}:00`;
  // The forecast may be half an hour old: then the first hour is already over.
  const start = Math.max(
    0,
    data.hours.slice(0, 3).findIndex(({ time }) => time === hour),
  );
  return h(
    'div.weather-hours',
    ...data.hours
      .slice(start, start + SHOWN_HOURS)
      .map(({ time, temperature, code, isDay, chance }, i) =>
        h(
          'div',
          h('span', i ? time.slice(0, 2) : t('now')),
          i ? weatherIcon(code, isDay) : weatherIcon(data.code, data.isDay),
          h('small', chanceOf(chance)),
          h('b', degrees(i ? temperature : data.temperature)),
        ),
      ),
  );
}

function tenDays(days: ForecastDay[]): HTMLElement[] {
  const lowest = Math.min(...days.map(({ min }) => min));
  const highest = Math.max(...days.map(({ max }) => max));
  const place = (value: number) => ((value - lowest) / Math.max(1, highest - lowest)) * 100;
  return days.map(({ date, code, min, max, chance }, i) => {
    const bar = h('i');
    bar.style.cssText = `left: ${place(min)}%; right: ${100 - place(max)}%; background: linear-gradient(90deg, ${warmth(min)}, ${warmth(max)})`;
    return h(
      'div.weather-day',
      h('span', i ? shortWeekday(date) : t('today')),
      weatherIcon(code),
      h('small', chanceOf(chance)),
      h('span.dimmed-value', degrees(min)),
      h('div.weather-bar', bar),
      h('span', degrees(max)),
    );
  });
}

function weatherIcon(code: number, isDay = true): HTMLElement {
  const { icon: name } = describeWeather(code, isDay);
  return icon(name, `of-${name}`);
}

/** Colours of temperatures in °C, from frost to heat. */
const WARMTH: [celsius: number, color: string][] = [
  [-15, '#7d8cff'],
  [-5, '#5ac8fa'],
  [5, '#64d8cb'],
  [14, '#a5dd5c'],
  [22, '#ffd60a'],
  [29, '#ff9f0a'],
  [Infinity, '#ff5e3a'],
];

function warmth(value: number): string {
  const celsius = settings.units === 'f' ? ((value - 32) * 5) / 9 : value;
  return WARMTH.find(([limit]) => celsius <= limit)![1];
}

// ---- cards ----

const UV_LEVELS: [limit: number, text: TextKey][] = [
  [2, 'uvLow'],
  [5, 'uvMedium'],
  [7, 'uvHigh'],
  [10, 'uvVeryHigh'],
  [Infinity, 'uvExtreme'],
];
const UV_MAX = 11;

function uvCard({ uv }: Forecast): HTMLElement {
  const index = Math.round(uv);
  const mark = h('i');
  mark.style.left = `${(Math.min(index, UV_MAX) / UV_MAX) * 100}%`;
  const level = UV_LEVELS.find(([limit]) => index <= limit)![1];
  return factCard('uvIndex', String(index), t(level), h('div.uv-scale', mark));
}

const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

function sunCard({ sunrise, sunset, utcOffsetSeconds }: Forecast): HTMLElement {
  const minutes = (Date.now() / 60_000 + utcOffsetSeconds / 60) % (24 * 60);
  const [rise, set] = [minutesOf(sunrise), minutesOf(sunset)];
  const isSetNext = minutes >= rise && minutes < set;
  const other = isSetNext ? `${t('sunrise')}: ${sunrise}` : `${t('sunset')}: ${sunset}`;
  return factCard(
    isSetNext ? 'sunset' : 'sunrise',
    isSetNext ? sunset : sunrise,
    other,
    sunArc((minutes - rise) / (set - rise)),
  );
}

function windCard({ wind, gusts, windFrom }: Forecast): HTMLElement {
  const sides = [t('north'), t('east'), t('south'), t('west')];
  return card(
    'wind',
    compass(windFrom, sides, String(Math.round(wind)), t('ms')),
    h('p', `${t('gusts')} ${Math.round(gusts)} ${t('ms')}`),
  );
}

/** Small amounts get one digit after the point. */
const rounded = (value: number, isSmall: boolean) => (isSmall ? Math.round(value * 10) / 10 : Math.round(value));

function precipitationCard({ days: [today, tomorrow] }: Forecast): HTMLElement {
  const amount = (value: number) => `${rounded(value, value < 1)} ${t('mm')}`;
  return factCard(
    'precipitation',
    amount(today.precipitation),
    `${t('tomorrow')}: ${amount(tomorrow.precipitation)}`,
    h('div.weather-sub', t('precipitationToday')),
  );
}

function feelsCard({ feelsLike, temperature }: Forecast): HTMLElement {
  const difference = feelsLike - temperature;
  const isSame = Math.abs(difference) < FELT_DIFFERENCE;
  return factCard(
    'feels',
    degrees(feelsLike),
    t(isSame ? 'feelsSame' : difference < 0 ? 'feelsColder' : 'feelsWarmer'),
  );
}

const humidityCard = ({ humidity, dewPoint }: Forecast) =>
  factCard('humidity', `${Math.round(humidity)}%`, `${t('dewPoint')} ${degrees(dewPoint)}`);

function visibilityCard({ visibility }: Forecast): HTMLElement {
  const km = visibility / 1000;
  return factCard(
    'visibility',
    `${rounded(km, km < 3)} ${t('km')}`,
    t(km >= 10 ? 'seesFar' : km >= 4 ? 'seesWell' : 'seesBadly'),
  );
}

function pressureCard({ pressure }: Forecast): HTMLElement {
  const value = Math.round(settings.lang === 'ru' ? pressure * HPA_TO_MMHG : pressure);
  const note = pressure < 1005 ? 'pressureLow' : pressure > 1022 ? 'pressureHigh' : 'pressureNormal';
  return card('pressure', pressureGauge(pressure, String(value), t('pressureUnit')), h('p', t(note)));
}
