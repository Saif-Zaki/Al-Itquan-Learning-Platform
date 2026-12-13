import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import { POINTS_REASONS, PointsReason } from '../constants/enums.js';

const { Schema } = mongoose;

const SOURCE_MODELS = ['AttendanceRecord', 'QuranProgress', 'RevisionRecord'];

/**
 * ADDED FEATURE 3 - PointsTransaction: append-only points ledger for student achievements.
 * Points are awarded for attendance streaks (ATTENDANCE_STREAK), completed memorization targets
 * (MEMORIZATION_TARGET) and completed revision targets (REVISION_TARGET); Admins may add a
 * MANUAL_ADJUSTMENT (audited). `Student.pointsBalance` is the running total and is rebuildable
 * from this ledger. `achievementCode` (e.g. STREAK_10) identifies unlocked achievements/badges.
 * Relationship: Student 1 ◆— 0..* PointsTransaction.
 */
const pointsSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    points: {
      type: Number,
      required: true,
      validate: [
        { validator: Number.isInteger, message: 'Points must be a whole number' },
        { validator: (v) => v !== 0, message: 'Points cannot be zero' },
      ],
    },
    reason: { type: String, enum: POINTS_REASONS, required: true },
    achievementCode: { type: String, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 500 },
    sourceModel: { type: String, enum: SOURCE_MODELS },
    sourceId: { type: Schema.Types.ObjectId, refPath: 'sourceModel' },
    awardedBy: { type: Schema.Types.ObjectId, ref: 'User' }, // absent = awarded automatically by the system
    // Idempotency, e.g. "STREAK:<studentId>:STREAK_10:<firstAttendanceId>" or "MEM:<progressId>".
    dedupeKey: { type: String, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

pointsSchema.index({ student: 1, createdAt: -1 });
pointsSchema.index({ student: 1, reason: 1 });
pointsSchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } });

pointsSchema.pre('validate', function guardLedgerRules() {
  if (this.reason === PointsReason.MANUAL_ADJUSTMENT) {
    if (!this.awardedBy) this.invalidate('awardedBy', 'A manual adjustment must record the Admin who made it');
    if (!this.description) this.invalidate('description', 'A manual adjustment requires a description');
  } else {
    if (this.points < 0) this.invalidate('points', 'Only manual adjustments may be negative');
    if (!this.sourceModel || !this.sourceId) this.invalidate('sourceId', 'Automatic awards must reference their source record');
  }
});

// Ledger entries are never edited or removed individually; corrections are new MANUAL_ADJUSTMENT rows.
// (Entries are removed only when the owning Student is deleted - Student's document cascade.)
const immutable = () => {
  throw new Error('PointsTransaction entries are immutable');
};
pointsSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne', 'findOneAndDelete'], immutable);
pointsSchema.pre('save', function blockResave() {
  if (!this.isNew) immutable();
});

async function applyAward(input, session) {
  const { student, points, dedupeKey } = input;
  if (dedupeKey && (await this.exists({ dedupeKey }).session(session))) return null;

  const Student = mongoose.model('Student');
  if (points < 0) {
    const res = await Student.updateOne({ _id: student, pointsBalance: { $gte: -points } }, { $inc: { pointsBalance: points } }, { session });
    if (!res.matchedCount) throw new AppError('Adjustment would make the points balance negative (or student not found)', 409);
  }

  const [txn] = await this.create([input], { session });

  if (points > 0) {
    const res = await Student.updateOne({ _id: student }, { $inc: { pointsBalance: points } }, { session });
    if (!res.matchedCount) throw new AppError('Student not found', 404);
  }
  return txn;
}

/**
 * Creates a ledger entry and updates Student.pointsBalance atomically (own transaction unless a session is passed).
 * Returns the transaction, or null when `dedupeKey` was already awarded (idempotent).
 */
pointsSchema.statics.award = async function award(input, { session } = {}) {
  try {
    if (session) return await applyAward.call(this, input, session);
    const own = await mongoose.startSession();
    try {
      let result = null;
      await own.withTransaction(async () => {
        result = await applyAward.call(this, input, own);
      });
      return result;
    } finally {
      await own.endSession();
    }
  } catch (err) {
    if (err.code === 11000 && input.dedupeKey) return null;
    throw err;
  }
};

pointsSchema.statics.balanceFor = async function balanceFor(studentId) {
  const [row] = await this.aggregate([
    { $match: { student: new mongoose.Types.ObjectId(String(studentId)) } },
    { $group: { _id: null, total: { $sum: '$points' } } },
  ]);
  return Math.max(0, row?.total ?? 0);
};

/** Rebuilds Student.pointsBalance from the ledger (maintenance / integrity repair). */
pointsSchema.statics.recalculateBalance = async function recalculateBalance(studentId) {
  const total = await this.balanceFor(studentId);
  await mongoose.model('Student').updateOne({ _id: studentId }, { $set: { pointsBalance: total } });
  return total;
};

/** Points earned per reason, plus unlocked achievement codes - feeds the student's achievements view. */
pointsSchema.statics.summaryFor = async function summaryFor(studentId) {
  const student = new mongoose.Types.ObjectId(String(studentId));
  const [byReason, achievements] = await Promise.all([
    this.aggregate([{ $match: { student } }, { $group: { _id: '$reason', points: { $sum: '$points' }, count: { $sum: 1 } } }]),
    this.distinct('achievementCode', { student, achievementCode: { $exists: true, $ne: null } }),
  ]);
  return { byReason, achievements };
};

export default mongoose.model('PointsTransaction', pointsSchema);
