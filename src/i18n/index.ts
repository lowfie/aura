import { settings } from '../state/settings';
import { formatDate } from './dates';
import { en } from './en';
import { ru } from './ru';

export type TextKey = keyof typeof ru;

/** The text in the chosen language. */
export const t = (key: TextKey): string => (settings.lang === 'en' ? en : ru)[key];

/** Locale for dates and times. */
export const locale = (): string => (settings.lang === 'en' ? 'en-GB' : 'ru-RU');

/** The day of the week of a date like 2026-12-31. At noon, so that it is the same day in every time zone. */
export const shortWeekday = (date: string): string =>
  formatDate(new Date(`${date}T12:00`), locale(), { weekday: 'short' });
