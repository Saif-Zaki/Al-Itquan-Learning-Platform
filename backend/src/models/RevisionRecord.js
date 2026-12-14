import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import {
  REVISION_TYPES,
  REVISION_STATUSES,
  REVISION_QUALITIES,
  TAJWEED_RATINGS,
  RevisionStatus,
} from '../constants/enums.js';
import { REVISION_INTERVAL_DAYS, REVISION_TARGET_QUALITIES } from '../constants/rules.js';
import { getSurah, validateAyahRange } from '../constants/quran.js';

const { Schema } = mongoose;

/**
 * ADDED FEATURE 1 - RevisionRecord: periodic revision (muraja'ah) of previously memorized portions.
 * An authorized Sheikh or Admin plans a revision (dueDate) or logs a completed one; the `sheikh`
 * reference remains the responsible Sheikh. Completing it computes a spaced `nextRevisionDue`.
 * `targetMet` (completed on/before dueDate with GOOD/EXCELLENT quality) triggers
 * PointsTransaction (REVISION_TARGET) in the points service.
 * Relationship: Student 1 ◆— 0..* RevisionRecord, Sheikh 1 —responsible for— 0..* RevisionRecord.
 * Service layer must verify the portion lies inside what the student has memorized (QuranProgress).
 */
const revisionSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sheikh: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course' },
    surahNumber: { type: Number, required: true, min: 1, max: 114, validate: { validator: Number.isInteger, message: 'Surah number must be a whole number' } },
    surahName: { type: String, trim: true }, // derived
    fromAyah: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'fromAyah must be a whole number' } },
    toAyah: { type: Number, required: true, min: 1, validate: { validator: Number.isInteger, message: 'toAyah must be a whole number' } },
    revisionType: { type: String, enum: REVISION_TYPES, required: true }, // SABQI = recent, MANZIL = long-term
    status: { type: String, enum: REVISION_STATUSES, default: RevisionStatus.PLANNED },
    dueDate: { type: Date, required: [true, 'Due date is required'] },
    completedAt: { type: Date },
    quality: { type: String, enum: REVISION_QUALITIES },
    mistakesCount: { type: Number, min: 0, default: 0, validate: { validator: Number.isInteger, message: 'mistakesCount must be a whole number' } },
    tajweedRating: { type: String, enum: TAJWEED_RATINGS },
    targetMet: { type: Boolean, default: false },
    nextRevisionDue: { type: Date },
    notes: { type: String, trim: true, maxlength: 2000 },
    dueNotifiedAt: { type: Date }, // REVISION_DUE notification idempotence
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

revisionSchema.index({ student: 1, status: 1, dueDate: 1 });
revisionSchema.index({ student: 1, completedAt: -1 });
revisionSchema.index({ status: 1, dueDate: 1 });

revisionSchema.virtual('ayahCount').get(function ayahCount() {
  return this.toAyah >= this.fromAyah ? this.toAyah - this.fromAyah + 1 : 0;
});

/** Marks the revision completed, grades it and computes the spaced next-due date. Persists. */
revisionSchema.methods.complete = async function complete({ quality, mistakesCount = 0, tajweedRating, notes, at = new Date() }) {
  if (this.status === RevisionStatus.COMPLETED) throw new AppError('Revision is already completed', 409);
  if (!REVISION_QUALITIES.includes(quality)) throw new AppError('A valid revision quality is required', 400);

  this.status = RevisionStatus.COMPLETED;
  this.completedAt = at;
  this.quality = quality;
  this.mistakesCount = mistakesCount;
  if (tajweedRating) this.tajweedRating = tajweedRating;
  if (notes !== undefined) this.notes = notes;
  this.targetMet = at <= this.dueDate && REVISION_TARGET_QUALITIES.includes(quality);
  this.nextRevisionDue = new Date(at.getTime() + REVISION_INTERVAL_DAYS[quality] * 86_400_000);
  return this.save();
};

/** Flags PLANNED revisions whose due date has passed as MISSED (run by the daily Timer job). */
revisionSchema.statics.markOverdue = function markOverdue(now = new Date()) {
  return this.updateMany(
    { status: RevisionStatus.PLANNED, dueDate: { $lt: now } },
    { $set: { status: RevisionStatus.MISSED } },
  );
};

revisionSchema.statics.findDueFor = function findDueFor(studentId, until = new Date()) {
  return this.find({ student: studentId, status: RevisionStatus.PLANNED, dueDate: { $lte: until } }).sort({ dueDate: 1 });
};

revisionSchema.pre('validate', async function deriveAndValidate() {
  const rangeError = validateAyahRange(this.surahNumber, this.fromAyah, this.toAyah);
  if (rangeError) this.invalidate('toAyah', rangeError);
  const surah = getSurah(this.surahNumber);
  if (surah) this.surahName = surah.name;

  if (this.status === RevisionStatus.COMPLETED && (!this.quality || !this.completedAt)) {
    this.invalidate('quality', 'A completed revision needs a quality grade and completion time');
  }
  if (this.isNew) {
    const [student, sheikh] = await Promise.all([
      mongoose.model('Student').exists({ _id: this.student }),
      mongoose.model('Sheikh').exists({ _id: this.sheikh }),
    ]);
    if (!student) this.invalidate('student', 'Student does not exist');
    if (!sheikh) this.invalidate('sheikh', 'Sheikh does not exist');
  }
});

export default mongoose.model('RevisionRecord', revisionSchema);
