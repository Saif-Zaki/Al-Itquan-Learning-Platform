import { RevisionQuality } from './enums.js';

/**
 * Attendance streak = consecutive attended lectures for a student, newest backwards.
 *  - PRESENT and LATE extend the streak
 *  - EXCUSED is neutral (skipped, neither extends nor breaks)
 *  - ABSENT breaks it
 * A milestone is awarded once per (student, milestone, streak run) via PointsTransaction.dedupeKey.
 */
export const ATTENDANCE_STREAK_MILESTONES = Object.freeze([
  Object.freeze({ length: 5, points: 10, code: 'STREAK_5' }),
  Object.freeze({ length: 10, points: 25, code: 'STREAK_10' }),
  Object.freeze({ length: 20, points: 50, code: 'STREAK_20' }),
  Object.freeze({ length: 40, points: 100, code: 'STREAK_40' }),
]);

export const TARGET_POINTS = Object.freeze({
  MEMORIZATION_TARGET: 20,
  REVISION_TARGET: 10,
});

/** Spaced-revision interval (days until the revised portion is due again) by revision quality. */
export const REVISION_INTERVAL_DAYS = Object.freeze({
  [RevisionQuality.EXCELLENT]: 14,
  [RevisionQuality.GOOD]: 7,
  [RevisionQuality.FAIR]: 3,
  [RevisionQuality.WEAK]: 1,
});

/** Qualities that count as "revision target met" (when completed on/before the due date). */
export const REVISION_TARGET_QUALITIES = Object.freeze([RevisionQuality.EXCELLENT, RevisionQuality.GOOD]);
