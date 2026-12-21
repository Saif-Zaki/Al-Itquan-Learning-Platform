import { describe, it, expect } from '@jest/globals';
import { TIME_RE, toMinutes, normalizeToUtcDay, buildZonedInstant, formatLocal } from '../../src/utils/time.js';

describe('time utilities', () => {
  it('validates 24-hour HH:mm strings', () => {
    expect(TIME_RE.test('09:05')).toBe(true);
    expect(TIME_RE.test('23:59')).toBe(true);
    expect(TIME_RE.test('24:00')).toBe(false);
    expect(TIME_RE.test('9:05')).toBe(false);
  });

  it('converts HH:mm strings to minutes since midnight', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('14:30')).toBe(870);
  });

  it('normalizes valid dates to UTC midnight and passes through empty or invalid values', () => {
    expect(normalizeToUtcDay(null)).toBeNull();
    expect(normalizeToUtcDay(undefined)).toBeUndefined();
    expect(normalizeToUtcDay('')).toBe('');
    expect(normalizeToUtcDay('2026-12-20T18:45:00Z').toISOString()).toBe('2026-12-20T00:00:00.000Z');
    expect(normalizeToUtcDay('not-a-date')).toBe('not-a-date');
  });

  it('builds a zoned UTC instant and throws for invalid timezone', () => {
    const instant = buildZonedInstant('2026-12-20T00:00:00.000Z', '17:00', 'Africa/Cairo');
    expect(instant).toBeInstanceOf(Date);
    expect(instant.toISOString()).toBe('2026-12-20T15:00:00.000Z');
    expect(() => buildZonedInstant('2026-12-20T00:00:00.000Z', '17:00', 'Invalid/Zone')).toThrow('Invalid date/time');
  });

  it('formats instants in the given timezone with default and custom patterns', () => {
    const date = new Date('2026-12-20T15:00:00.000Z');
    expect(formatLocal(date, 'Africa/Cairo')).toBe('Sun, 20 Dec 2026 17:00');
    expect(formatLocal(date, 'Africa/Cairo', 'yyyy-MM-dd HH:mm')).toBe('2026-12-20 17:00');
  });
});
