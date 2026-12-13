import mongoose from 'mongoose';
import User from './User.js';
import { UserRole, MEMORIZATION_LEVELS, MemorizationLevel } from '../constants/enums.js';

// toJSON/toObject options are inherited from User (virtuals + secret stripping); do not override them here.
const studentSchema = new mongoose.Schema({
  dateOfBirth: {
    type: Date,
    validate: {
      validator: (v) => !v || v <= new Date(),
      message: 'Date of birth cannot be in the future',
    },
  },
  currentSemester: { type: String, trim: true, maxlength: 50 },
  memorizationLevel: { type: String, enum: MEMORIZATION_LEVELS, default: MemorizationLevel.BEGINNER },
  // Added feature (PointsTransaction): denormalized ledger balance, only mutated through
  // PointsTransaction.award()/recalculateBalance() so it can always be rebuilt from the ledger.
  pointsBalance: { type: Number, default: 0, min: 0 },
});

studentSchema.virtual('age').get(function age() {
  if (!this.dateOfBirth) return undefined;
  const diff = Date.now() - this.dateOfBirth.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
});

// Composition: attendance, evaluations, Quran progress (and the added revision / points records)
// belong to the student. Enrollment seats are released before the enrollments are removed.
studentSchema.pre('deleteOne', { document: true, query: false }, async function cleanupStudent() {
  const session = this.$session();
  const opts = { session };
  const m = (name) => mongoose.model(name);

  const active = await m('Enrollment').find({ student: this._id, status: 'ACTIVE' }, 'classGroup', opts).lean();
  for (const { classGroup } of active) await m('ClassGroup').releaseSeat(classGroup, opts);

  await Promise.all([
    m('Enrollment').deleteMany({ student: this._id }, opts),
    m('ParentChildLink').deleteMany({ student: this._id }, opts),
    m('AttendanceRecord').deleteMany({ student: this._id }, opts),
    m('Evaluation').deleteMany({ student: this._id }, opts),
    m('QuranProgress').deleteMany({ student: this._id }, opts),
    m('RevisionRecord').deleteMany({ student: this._id }, opts),
    m('PointsTransaction').deleteMany({ student: this._id }, opts),
  ]);
});

const Student = User.discriminator('Student', studentSchema, { value: UserRole.STUDENT });
export default Student;
