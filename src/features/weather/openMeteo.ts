/** Client of the free Open-Meteo API: https://open-meteo.com/en/docs */
import type { City, Settings } from '../../state/settings';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const TIMEOUT_MS = 12_000;
const CURRENT = [
  'temperature_2m',
  'apparent_temperature',
  'weather_code',
  'is_day',
  'relative_humidity_2m',
  'dew_point_2m',
  'wind_speed_10m',
  'wind_gusts_10m',
  'wind_direction_10m',
  'pressure_msl',
  'visibility',
  'uv_index',
];
const DAILY = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'sunrise',
  'sunset',
  'precipitation_sum',
  'precipitation_probability_max',
];

export interface ForecastDay {
  date: string;
  code: number;
  max: number;
  min: number;
  /** Chance of rain or snow, in percent. */
  chance: number;
  /** Millimetres. */
  precipitation: number;
}
export interface ForecastHour {
  time: string;
  temperature: number;
  code: number;
  isDay: boolean;
  chance: number;
}

export interface Forecast {
  temperature: number;
  feelsLike: number;
  code: number;
  isDay: boolean;
  humidity: number;
  dewPoint: number;
  /** Metres per second. */
  wind: number;
  gusts: number;
  /** Where the wind comes from, in degrees: 0 is north, 90 east. */
  windFrom: number;
  /** Hectopascals at sea level. */
  pressure: number;
  /** Metres. */
  visibility: number;
  uv: number;
  /** The clock of the city against UTC. */
  utcOffsetSeconds: number;
  /** Local time, HH:MM. */
  sunrise: string;
  sunset: string;
  days: ForecastDay[];
  hours: ForecastHour[];
}

interface ForecastReply {
  utc_offset_seconds: number;
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    weather_code: number;
    is_day: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    wind_gusts_10m: number;
    wind_direction_10m: number;
    dew_point_2m: number;
    pressure_msl: number;
    visibility: number;
    uv_index: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    is_day: number[];
    precipitation_probability: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
  };
}
interface GeocodingReply {
  results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[];
}

export async function fetchForecast(city: City, units: Settings['units']): Promise<Forecast> {
  const reply = await getJson<ForecastReply>(FORECAST_URL, {
    latitude: city.lat,
    longitude: city.lon,
    current: CURRENT.join(),
    hourly: 'temperature_2m,weather_code,is_day,precipitation_probability',
    daily: DAILY.join(),
    forecast_hours: 14,
    forecast_days: 10,
    timezone: 'auto',
    wind_speed_unit: 'ms',
    temperature_unit: units === 'f' ? 'fahrenheit' : 'celsius',
  });
  const { current, hourly, daily } = reply;
  return {
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    code: current.weather_code,
    isDay: current.is_day === 1,
    humidity: current.relative_humidity_2m,
    dewPoint: current.dew_point_2m,
    wind: current.wind_speed_10m,
    gusts: current.wind_gusts_10m,
    windFrom: current.wind_direction_10m,
    pressure: current.pressure_msl,
    visibility: current.visibility,
    uv: current.uv_index,
    utcOffsetSeconds: reply.utc_offset_seconds,
    sunrise: timeOf(daily.sunrise[0]),
    sunset: timeOf(daily.sunset[0]),
    days: daily.time.map((date, i) => ({
      date,
      code: daily.weather_code[i],
      max: daily.temperature_2m_max[i],
      min: daily.temperature_2m_min[i],
      chance: daily.precipitation_probability_max[i],
      precipitation: daily.precipitation_sum[i],
    })),
    hours: hourly.time.map((time, i) => ({
      time: timeOf(time),
      temperature: hourly.temperature_2m[i],
      code: hourly.weather_code[i],
      isDay: hourly.is_day[i] === 1,
      chance: hourly.precipitation_probability[i],
    })),
  };
}

export async function searchCities(name: string, language: Settings['lang']): Promise<City[]> {
  const { results = [] } = await getJson<GeocodingReply>(GEOCODING_URL, { name, language, count: 6 });
  return results.map((place) => ({
    name: [place.name, place.admin1 !== place.name && place.admin1, place.country].filter(Boolean).join(', '),
    lat: place.latitude,
    lon: place.longitude,
  }));
}

/** 2026-12-31T08:59 -> 08:59 */
const timeOf = (dateTime: string): string => dateTime.slice(11);

async function getJson<T>(url: string, parameters: Record<string, string | number>): Promise<T> {
  const query = new URLSearchParams(Object.entries(parameters).map(([key, value]) => [key, String(value)]));
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${url}?${query}`, { signal: abort.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
