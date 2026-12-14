import mongoose from 'mongoose';
import { TAJWEED_RATINGS } from '../constants/enums.js';
import { TOTAL_JUZ, getSurah, validateAyahRange } from '../constants/quran.js';

const { Schema } = mongoose;

/**
 * QuranProgress (FR-18, FR-19). Composition: Student 1 ◆— 1..* QuranProgress (history of entries;
 * the newest by `updatedAt` is the "current" progress).
 * `currentSurah` (Class Diagram) is derived from `surahNumber`, so name and number can never disagree.
 * `remainingJuzCount` is derived: 30 - completedJuzCount.
 * `targetMet` marks a completed memorization target and drives PointsTransaction (MEMORIZATION_TARGET).
 */
const quranProgressSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // User who recorded the progress
    course: { type: Schema.Types.ObjectId, ref: 'Course' },
    surahNumber: { type: Number, required: [true, 'Surah number is required'], min: 1, max: 114, validate: { validator: Number.isInteger, message: 'Surah number must be a whole number' } },
    currentSurah: { type: String, trim: true }, // derived
    fromAyah: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'fromAyah must be a whole number' } },
    toAyah: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'toAyah must be a whole number' } },
    completedJuzCount: { type: Number, required: true, min: 0, max: TOTAL_JUZ, default: 0 },
    remainingJuzCount: { type: Number, min: 0, max: TOTAL_JUZ }, // derived
    tajweedRating: { type: String, enum: TAJWEED_RATINGS },
    notes: { type: String, trim: true, maxlength: 2000 },
    targetMet: { type: Boolean, default: false },
    parentNotifiedAt: { type: Date },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

quranProgressSchema.index({ student: 1, updatedAt: -1 });
quranProgressSchema.index({ student: 1, surahNumber: 1, fromAyah: 1 });

quranProgressSchema.virtual('ayahCount').get(function ayahCount() {
  return this.toAyah >= this.fromAyah ? this.toAyah - this.fromAyah + 1 : 0;
});

quranProgressSchema.pre('validate', async function deriveAndValidate() {
  const rangeError = validateAyahRange(this.surahNumber, this.fromAyah, this.toAyah);
  if (rangeError) this.invalidate('toAyah', rangeError);
  const surah = getSurah(this.surahNumber);
  if (surah) this.currentSurah = surah.name;
  if (typeof this.completedJuzCount === 'number') {
    this.remainingJuzCount = Math.round((TOTAL_JUZ - this.completedJuzCount) * 100) / 100;
  }
  if (this.isNew && this.student) {
    const student = await mongoose.model('Student').exists({ _id: this.student });
    if (!student) this.invalidate('student', 'Student does not exist');
  }
});

/** viewProgress(): the student's most recent entry. */
quranProgressSchema.statics.latestFor = function latestFor(studentId) {
  return this.findOne({ student: studentId }).sort({ updatedAt: -1 });
};

export default mongoose.model('QuranProgress', quranProgressSchema);
