import { TripDay } from '../types';

export type TripDates = Record<TripDay, string>; // YYYY-MM-DD

export const TRIP_DATES_STORAGE_KEY = 'bantayan2027_trip_dates_v1';

export const DEFAULT_TRIP_DATES: TripDates = {
  1: '2027-01-01',
  2: '2027-01-02',
  3: '2027-01-03',
};

function parseIsoUtc(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function isValidIsoDate(iso: string): boolean {
  return parseIsoUtc(iso) !== null;
}

export function addDaysIso(iso: string, days: number): string {
  const dt = parseIsoUtc(iso);
  if (!dt) return iso;
  dt.setUTCDate(dt.getUTCDate() + days);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildConsecutiveDates(startIso: string): TripDates {
  if (!isValidIsoDate(startIso)) return { ...DEFAULT_TRIP_DATES };
  return {
    1: startIso,
    2: addDaysIso(startIso, 1),
    3: addDaysIso(startIso, 2),
  };
}

/** e.g. "Fri, Jan 1" */
export function formatDayShort(iso: string): string {
  const dt = parseIsoUtc(iso);
  if (!dt) return iso;
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** e.g. "Friday, January 1, 2027" */
export function formatDayFull(iso: string): string {
  const dt = parseIsoUtc(iso);
  if (!dt) return iso;
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** e.g. "Jan 1–3, 2027" or "Jan 31–Feb 2, 2027" */
export function formatTripRange(dates: TripDates): string {
  const d1 = parseIsoUtc(dates[1]);
  const d3 = parseIsoUtc(dates[3]);
  if (!d1 || !d3) return 'Jan 1–3, 2027';

  const m1 = d1.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const m3 = d3.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const y1 = d1.getUTCFullYear();
  const y3 = d3.getUTCFullYear();

  if (y1 === y3 && m1 === m3) {
    return `${m1} ${d1.getUTCDate()}–${d3.getUTCDate()}, ${y1}`;
  }
  if (y1 === y3) {
    return `${m1} ${d1.getUTCDate()}–${m3} ${d3.getUTCDate()}, ${y1}`;
  }
  return `${m1} ${d1.getUTCDate()}, ${y1}–${m3} ${d3.getUTCDate()}, ${y3}`;
}

/** e.g. "Jan 1–3" */
export function formatTripRangeShort(dates: TripDates): string {
  const d1 = parseIsoUtc(dates[1]);
  const d3 = parseIsoUtc(dates[3]);
  if (!d1 || !d3) return 'Jan 1–3';
  const m1 = d1.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const m3 = d3.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  if (m1 === m3) {
    return `${m1} ${d1.getUTCDate()}–${d3.getUTCDate()}`;
  }
  return `${m1} ${d1.getUTCDate()}–${m3} ${d3.getUTCDate()}`;
}

export function loadSavedTripDates(): TripDates {
  try {
    const raw = localStorage.getItem(TRIP_DATES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TRIP_DATES };
    const parsed = JSON.parse(raw);
    if (
      isValidIsoDate(parsed?.[1]) &&
      isValidIsoDate(parsed?.[2]) &&
      isValidIsoDate(parsed?.[3])
    ) {
      return { 1: parsed[1], 2: parsed[2], 3: parsed[3] };
    }
    return { ...DEFAULT_TRIP_DATES };
  } catch {
    return { ...DEFAULT_TRIP_DATES };
  }
}

export function areDatesDefault(dates: TripDates): boolean {
  return (
    dates[1] === DEFAULT_TRIP_DATES[1] &&
    dates[2] === DEFAULT_TRIP_DATES[2] &&
    dates[3] === DEFAULT_TRIP_DATES[3]
  );
}
