import { describe, it, expect } from '@jest/globals';
import { TOTAL_SURAHS, TOTAL_AYAHS, TOTAL_JUZ, SURAHS, getSurah, validateAyahRange } from '../../src/constants/quran.js';
import { ATTENDANCE_STREAK_MILESTONES, TARGET_POINTS, REVISION_INTERVAL_DAYS, REVISION_TARGET_QUALITIES } from '../../src/constants/rules.js';

describe('Quran constants', () => {
  it('exposes canonical totals for surahs, ayahs, and juz', () => {
    expect(TOTAL_SURAHS).toBe(114);
    expect(SURAHS).toHaveLength(114);
    expect(TOTAL_AYAHS).toBe(6236);
    expect(TOTAL_JUZ).toBe(30);
  });

  it('looks up surahs by number and returns null when out of range', () => {
    expect(getSurah(1).name).toBe('Al-Fatihah');
    expect(getSurah(114).ayahCount).toBe(6);
    expect(getSurah(0)).toBeNull();
    expect(getSurah(115)).toBeNull();
  });

  it('validates ayah ranges across all boundary branches', () => {
    expect(validateAyahRange(0, 1, 5)).toBe('Surah number must be between 1 and 114');
    expect(validateAyahRange(1, 0, 5)).toBe('Ayah numbers start at 1');
    expect(validateAyahRange(1, 1, 0)).toBe('Ayah numbers start at 1');
    expect(validateAyahRange(1, 5, 2)).toBe('fromAyah must be less than or equal to toAyah');
    expect(validateAyahRange(1, 1, 8)).toBe('Al-Fatihah has only 7 ayat');
    expect(validateAyahRange(1, 1, 7)).toBeNull();
  });
});

describe('academic rules constants', () => {
  it('defines streak milestones, target points, and revision intervals', () => {
    expect(ATTENDANCE_STREAK_MILESTONES.map((m) => m.length)).toEqual([5, 10, 20, 40]);
    expect(TARGET_POINTS).toEqual({ MEMORIZATION_TARGET: 20, REVISION_TARGET: 10 });
    expect(REVISION_INTERVAL_DAYS).toEqual({ EXCELLENT: 14, GOOD: 7, FAIR: 3, WEAK: 1 });
    expect(REVISION_TARGET_QUALITIES).toEqual(['EXCELLENT', 'GOOD']);
  });
});
