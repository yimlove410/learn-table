import { DayOfWeek, PeriodNumber, SlotKey } from '../types';

export const DAYS: { key: DayOfWeek; label: string; shortLabel: string }[] = [
  { key: 'mon', label: 'วันจันทร์', shortLabel: 'จ.' },
  { key: 'tue', label: 'วันอังคาร', shortLabel: 'อ.' },
  { key: 'wed', label: 'วันพุธ', shortLabel: 'พ.' },
  { key: 'thu', label: 'วันพฤหัสบดี', shortLabel: 'พฤ.' },
  { key: 'fri', label: 'วันศุกร์', shortLabel: 'ศ.' },
];

export const PERIODS: { number: PeriodNumber; time: string }[] = [
  { number: 1, time: '08:30-09:30' },
  { number: 2, time: '09:30-10:30' },
  { number: 3, time: '10:30-11:30' },
  { number: 4, time: '11:30-12:30' },
  { number: 5, time: '12:30-13:30' },
  { number: 6, time: '13:30-14:30' },
  { number: 7, time: '14:30-15:30' },
  { number: 8, time: '15:30-16:30' },
  { number: 9, time: '16:30-17:30' },
  { number: 10, time: '17:30-18:30' },
  { number: 11, time: '18:30-19:30' },
];

export const LUNCH_PERIODS: PeriodNumber[] = [4, 5];
export const ACTIVITY_DAY: DayOfWeek = 'wed';
export const ACTIVITY_PERIODS: PeriodNumber[] = [8, 9];
export const MIN_TEACHER_HOURS = 18;
export const MAX_TEACHER_HOURS = 50;

export function makeSlotKey(day: DayOfWeek, period: PeriodNumber): SlotKey {
  return `${day}-${period}`;
}

export function parseSlotKey(key: SlotKey): { day: DayOfWeek; period: PeriodNumber } {
  const [day, p] = key.split('-');
  return { day: day as DayOfWeek, period: Number(p) as PeriodNumber };
}

export function isActivitySlot(day: DayOfWeek, period: PeriodNumber): boolean {
  return day === ACTIVITY_DAY && ACTIVITY_PERIODS.includes(period);
}

