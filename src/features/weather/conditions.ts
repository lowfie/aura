import type { TextKey } from '../../i18n';
import type { IconName } from '../../ui/icons';

interface Condition {
  text: TextKey;
  icon: IconName;
}

/** Turns a WMO weather code into a description and an icon. */
export function describeWeather(code: number, isDay = true): Condition {
  if (code === 0) return { text: 'w0', icon: isDay ? 'sun' : 'moon' };
  if (code <= 2) return { text: 'w1', icon: isDay ? 'partly' : 'cloud' };
  if (code === 3) return { text: 'w3', icon: 'cloud' };
  if (code <= 48) return { text: 'w45', icon: 'fog' };
  if (code <= 57) return { text: 'w51', icon: 'rain' };
  if (code <= 67) return { text: 'w61', icon: 'rain' };
  if (code <= 77 || code === 85 || code === 86) return { text: 'w71', icon: 'snow' };
  if (code <= 82) return { text: 'w80', icon: 'rain' };
  return { text: 'w95', icon: 'storm' };
}
