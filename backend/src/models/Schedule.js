import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import { TIME_RE, toMinutes } from '../utils/time.js';
import { DAYS_OF_WEEK, EnrollmentStatus } from '../constants/enums.js';

const { Schema } = mongoose;

/**
 * Schedule (FR-12, FR-13). A class group may have multiple weekly slots per semester.
 * Times are "HH:mm" in the school timezone.
 */
const scheduleSchema = new Schema(
  {
    classGroup: { type: Schema.Types.ObjectId, ref: 'ClassGroup', required: true },
    semester: { type: String, required: [true, 'Semester is required'], trim: true, maxlength: 50 },
    dayOfWeek: { type: String, enum: DAYS_OF_WEEK, required: true },
    startTime: { type: String, required: true, match: [TIME_RE, 'startTime must be HH:mm (24h)'] },
    endTime: { type: String, required: true, match: [TIME_RE, 'endTime must be HH:mm (24h)'] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Admin
  },
  { timestamps: true },
);

scheduleSchema.index({ classGroup: 1, semester: 1, dayOfWeek: 1, startTime: 1 }, { unique: true });
scheduleSchema.index({ semester: 1, dayOfWeek: 1, startTime: 1 });

/** Same semester + same weekday + overlapping time window (lexicographic compare is safe for zero-padded HH:mm). */
const overlapFilter = (s) => ({
  semester: s.semester,
  dayOfWeek: s.dayOfWeek,
  startTime: { $lt: s.endTime },
  endTime: { $gt: s.startTime },
});

/**
 * Finds every conflict this schedule would cause:
 *  - SHEIKH:  the group's Sheikh is already teaching another overlapping group
 *  - STUDENT: a student enrolled in this group is enrolled in another overlapping group
 */
scheduleSchema.methods.findConflicts = async function findConflicts() {
  const Group = mongoose.model('ClassGroup');
  const Enrollment = mongoose.model('Enrollment');

  const candidates = await this.constructor
    .find({ ...overlapFilter(this), _id: { $ne: this._id } })
    .select('classGroup')
    .lean();
  if (!candidates.length) return [];

  const conflicts = candidates
    .filter((candidate) => String(candidate.classGroup) === String(this.classGroup))
    .map((candidate) => ({ type: 'CLASS_GROUP', classGroup: this.classGroup, schedule: candidate._id }));
  const otherCandidates = candidates.filter((candidate) => String(candidate.classGroup) !== String(this.classGroup));
  if (!otherCandidates.length) return conflicts;

  const candidateGroupIds = otherCandidates.map((c) => c.classGroup);
  const scheduleByGroup = new Map(otherCandidates.map((c) => [String(c.classGroup), c._id]));

  const group = await Group.findById(this.classGroup).select('sheikh').lean();
  if (group?.sheikh) {
    const clashing = await Group.find({ _id: { $in: candidateGroupIds }, sheikh: group.sheikh }).select('_id').lean();
    for (const g of clashing) {
      conflicts.push({ type: 'SHEIKH', sheikh: group.sheikh, classGroup: g._id, schedule: scheduleByGroup.get(String(g._id)) });
    }
  }

  const myStudents = await Enrollment.activeStudentIds(this.classGroup);
  if (myStudents.length) {
    const clashing = await Enrollment.find({
      classGroup: { $in: candidateGroupIds },
      student: { $in: myStudents },
      status: EnrollmentStatus.ACTIVE,
    })
      .select('student classGroup')
      .lean();
    for (const e of clashing) {
      conflicts.push({ type: 'STUDENT', student: e.student, classGroup: e.classGroup, schedule: scheduleByGroup.get(String(e.classGroup)) });
    }
  }
  return conflicts;
};

/** validateConflict(): true when the schedule is conflict-free (SD-11 / SD-08 guard). */
scheduleSchema.methods.validateConflict = async function validateConflict() {
  return (await this.findConflicts()).length === 0;
};

/**
 * SD-08 pre-enrollment guard: would enrolling `studentId` in `classGroupId` clash with the
 * student's existing group schedules? Returns the clashing schedules ([] = no conflict).
 */
scheduleSchema.statics.findConflictsForStudent = async function findConflictsForStudent(studentId, classGroupId) {
  const targets = await this.find({ classGroup: classGroupId }).lean();
  if (!targets.length) return [];
  const groupIds = await mongoose.model('Enrollment').activeGroupIds(studentId);
  const existing = await this.find({ classGroup: { $in: groupIds, $ne: classGroupId } }).lean();
  return existing.filter((schedule) => targets.some((target) =>
    target.semester === schedule.semester
    && target.dayOfWeek === schedule.dayOfWeek
    && schedule.startTime < target.endTime
    && schedule.endTime > target.startTime,
  ));
};

scheduleSchema.pre('validate', function guardTimes() {
  if (this.startTime && this.endTime && toMinutes(this.endTime) <= toMinutes(this.startTime)) {
    this.invalidate('endTime', 'endTime must be after startTime');
  }
});

// FR-12: scheduling conflicts are prevented at the model level too. Services may bypass with
// `doc.$locals.skipConflictCheck = true` only when they have already run findConflicts().
scheduleSchema.pre('save', async function preventConflicts() {
  if (this.$locals.skipConflictCheck) return;
  const relevant = this.isNew || ['classGroup', 'semester', 'dayOfWeek', 'startTime', 'endTime'].some((p) => this.isModified(p));
  if (!relevant) return;
  const conflicts = await this.findConflicts();
  if (conflicts.length) throw new AppError('Schedule conflict detected', 409, { conflicts });
});

export default mongoose.model('Schedule', scheduleSchema);
