/** Keeps the forecast for the chosen city: in memory, and saved for the next start. */
import { createSignal } from '../../core/signal';
import { load, save } from '../../core/storage';
import { settings } from '../../state/settings';
import { fetchForecast, type Forecast } from './openMeteo';

interface SavedForecast {
  /** City and units the forecast is for. */
  place: string;
  savedAt: number;
  data: Forecast;
}

const FRESH_MS = 30 * 60_000;
const USABLE_MS = 6 * 3_600_000;
const RETRY_MS = 60_000;
const STORAGE_KEY = 'forecast.v3';

const saved = load<SavedForecast>(STORAGE_KEY);
let latest: SavedForecast | null = saved.data ? (saved as SavedForecast) : null;

/** The place being asked for now. */
let loading = '';
let retryTimer = 0;

export const forecastChanged = createSignal();

const currentPlace = () => `${settings.city.lat},${settings.city.lon},${settings.units}`;
const isYoungerThan = (age: number) => latest?.place === currentPlace() && Date.now() - latest.savedAt < age;

/** The forecast for the chosen city, unless it is missing or too old to be true. */
export const forecast = (): Forecast | null => (isYoungerThan(USABLE_MS) ? latest!.data : null);

/** When the forecast was downloaded. */
export const forecastTime = (): Date => new Date(latest?.savedAt ?? 0);

/** Downloads a new forecast when the current one is not fresh. */
export async function refreshForecast(): Promise<void> {
  if (isYoungerThan(FRESH_MS)) return;
  const place = currentPlace();
  if (loading === place) return;
  loading = place;
  clearTimeout(retryTimer);
  try {
    const data = await fetchForecast(settings.city, settings.units);
    if (place !== currentPlace()) return; // the city was changed meanwhile
    latest = { place, savedAt: Date.now(), data };
    save(STORAGE_KEY, latest);
    forecastChanged.emit();
  } catch (error) {
    console.warn('forecast', error);
    if (loading === place) retryTimer = window.setTimeout(() => void refreshForecast(), RETRY_MS);
  } finally {
    if (loading === place) loading = '';
  }
}
