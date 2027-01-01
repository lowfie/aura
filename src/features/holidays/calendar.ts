import { settings, type HolidayId } from '../../state/settings';

type MonthDay = readonly [month: number, day: number];

interface Period {
  id: HolidayId;
  from: MonthDay;
  /** The last day, included. */
  to: MonthDay;
}

/** When each holiday decorates the launcher by itself. A period may run over the end of the year. */
export const PERIODS: Period[] = [
  { id: 'newYear', from: [12, 10], to: [1, 14] },
  { id: 'valentine', from: [2, 12], to: [2, 14] },
  { id: 'defender', from: [2, 21], to: [2, 23] },
  { id: 'womensDay', from: [3, 5], to: [3, 9] },
  { id: 'cosmonautics', from: [4, 10], to: [4, 12] },
  { id: 'victory', from: [5, 7], to: [5, 9] },
  { id: 'knowledge', from: [8, 30], to: [9, 2] },
  { id: 'halloween', from: [10, 28], to: [10, 31] },
];

const toNumber = ([month, day]: MonthDay) => month * 100 + day;

export function holidayOn(date: Date): HolidayId | null {
  const today = toNumber([date.getMonth() + 1, date.getDate()]);
  const period = PERIODS.find(({ from, to }) => {
    const [start, end] = [toNumber(from), toNumber(to)];
    return start <= end ? today >= start && today <= end : today >= start || today <= end;
  });
  return period?.id ?? null;
}

/** The holiday to show now: by date, or as chosen in the settings. */
export function currentHoliday(): HolidayId | null {
  if (settings.holiday === 'off') return null;
  return settings.holiday === 'auto' ? holidayOn(new Date()) : settings.holiday;
}
