import { settings } from '../state/settings';
import { en } from './en';
import { ru } from './ru';

export type TextKey = keyof typeof ru;

/** The text in the chosen language. */
export const t = (key: TextKey): string => (settings.lang === 'en' ? en : ru)[key];

/** Locale for dates and times. */
export const locale = (): string => (settings.lang === 'en' ? 'en-GB' : 'ru-RU');
