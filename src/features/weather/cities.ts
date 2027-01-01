import { settings, type City } from '../../state/settings';

export const POPULAR_CITIES: City[] = [
  { name: 'Москва', en: 'Moscow', lat: 55.7558, lon: 37.6173 },
  { name: 'Санкт-Петербург', en: 'Saint Petersburg', lat: 59.9386, lon: 30.3141 },
  { name: 'Казань', en: 'Kazan', lat: 55.7887, lon: 49.1221 },
  { name: 'Екатеринбург', en: 'Yekaterinburg', lat: 56.8519, lon: 60.6122 },
  { name: 'Новосибирск', en: 'Novosibirsk', lat: 55.0415, lon: 82.9346 },
  { name: 'Сочи', en: 'Sochi', lat: 43.5992, lon: 39.7257 },
];

export const cityName = (city: City): string => (settings.lang === 'en' && city.en) || city.name;

export const isSameCity = (a: City, b: City): boolean => a.lat === b.lat && a.lon === b.lon;

/** Cities that were searched for also carry their region and country. */
export const shortCityName = (): string => cityName(settings.city).split(',')[0];
