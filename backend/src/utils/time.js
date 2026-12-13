import { DateTime } from 'luxon';

/** "HH:mm" 24h, zero-padded, so lexicographic comparison equals chronological comparison. */
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/**
 * Calendar dates are stored as UTC-midnight Dates (client sends "YYYY-MM-DD").
 * This strips any time component so a calendar day is always one unambiguous value.
 */
export const normalizeToUtcDay = (value) => {
  if (value === null || value === undefined || value === '') return value;
  const dt = DateTime.fromJSDate(new Date(value), { zone: 'utc' });
  return dt.isValid ? dt.startOf('day').toJSDate() : value;
};

/**
 * Combine a stored calendar date (UTC midnight) and a local "HH:mm" in the given IANA zone
 * into an absolute UTC instant. DST-safe (Africa/Cairo observes DST).
 */
export const buildZonedInstant = (calendarDate, hhmm, zone) => {
  const day = DateTime.fromJSDate(new Date(calendarDate), { zone: 'utc' }).toISODate();
  const [hour, minute] = hhmm.split(':').map(Number);
  const dt = DateTime.fromISO(day, { zone }).set({ hour, minute, second: 0, millisecond: 0 });
  if (!dt.isValid) throw new Error(`Invalid date/time: ${day} ${hhmm} (${zone})`);
  return dt.toUTC().toJSDate();
};

/** Formats an absolute instant in the school timezone, e.g. "Sat, 20 Dec 2026 17:00". */
export const formatLocal = (instant, zone, pattern = 'ccc, dd LLL yyyy HH:mm') =>
  DateTime.fromJSDate(new Date(instant), { zone }).toFormat(pattern);
