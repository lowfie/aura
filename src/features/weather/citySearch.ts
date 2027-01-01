/** Looks for a city by its name: https://open-meteo.com/en/docs/geocoding-api */
import type { City, Settings } from '../../state/settings';
import { getJson } from './openMeteo';

const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search';
/** More are asked for than shown, because not only towns come. */
const ASKED = 10;
const SHOWN = 6;
/** A town of exactly this name counts as so many times larger: it comes first, but not before every city. */
const WHOLE_NAME = 20;
/** Of most villages the service does not know it. */
const FEW_PEOPLE = 1000;

interface Place {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  population?: number;
  /** PPL… is a town or village; there are also countries, capes and airports. */
  feature_code?: string;
}

/** As the service spells Russian names; ъ and ь are left out. */
const RUSSIAN = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
const LATIN = 'a,b,v,g,d,e,yo,zh,z,i,y,k,l,m,n,o,p,r,s,t,u,f,kh,ts,ch,sh,shch,,y,,e,yu,ya'.split(',');

const inLatin = (name: string): string =>
  name
    .toLowerCase()
    .replace(/(^|[\s-]|[аеёиоуыэюяъь])е/g, '$1ye')
    .replace(/[а-яё]/g, (letter) => LATIN[RUSSIAN.indexOf(letter)]);

/** For comparing names. The service writes the soft sign as an apostrophe. */
const plain = (name: string): string => name.toLowerCase().replace(/ё/g, 'е').replace(/[’'ʼ]/g, '');

/** Also takes the beginning of a name. */
export async function searchCities(name: string, language: Settings['lang']): Promise<City[]> {
  const latin = inLatin(name);
  // Some cities, Murmansk among them, are known to the service only by their Latin name.
  const spellings = [...new Set([name.toLowerCase(), latin])];
  const answers = await Promise.all(spellings.map((spelling) => find(spelling, language)));
  const places = new Map<number, Place>();
  answers.forEach((answer) => answer.forEach((place) => places.set(place.id, place)));

  const weight = ({ name: found, population = FEW_PEOPLE }: Place) =>
    [plain(name), latin].includes(plain(found)) ? population * WHOLE_NAME : population;
  return [...places.values()]
    .filter(({ feature_code: kind }) => kind?.startsWith('PPL'))
    .sort((a, b) => weight(b) - weight(a))
    .slice(0, SHOWN)
    .map((place) => {
      const isLatin = language === 'ru' && plain(place.name) === latin;
      return toCity(isLatin ? { ...place, name: name[0].toUpperCase() + name.slice(1) } : place);
    });
}

async function find(name: string, language: string): Promise<Place[]> {
  const { results = [] } = await getJson<{ results?: Place[] }>(SEARCH_URL, { name, language, count: ASKED });
  return results;
}

const toCity = ({ name, admin1, country, latitude, longitude }: Place): City => ({
  name: [name, admin1 !== name && admin1, country].filter(Boolean).join(', '),
  lat: latitude,
  lon: longitude,
});
