/** Dates and times as text. Creating a formatter is slow on a TV, so each one is made once and kept. */
const formatters = new Map<string, Intl.DateTimeFormat>();

export function formatDate(date: Date, language: string, options: Intl.DateTimeFormatOptions): string {
  const key = language + JSON.stringify(options);
  let formatter = formatters.get(key);
  if (!formatter) formatters.set(key, (formatter = new Intl.DateTimeFormat(language, options)));
  return formatter.format(date);
}
