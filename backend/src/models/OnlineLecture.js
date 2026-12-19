import mongoose from 'mongoose';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { TIME_RE, toMinutes, normalizeToUtcDay, buildZonedInstant } from '../utils/time.js';
import { LECTURE_STATUSES, EnrollmentStatus, LectureStatus, UserRole } from '../constants/enums.js';

const { Schema } = mongoose;

const ACTIVE_STATUSES = [LectureStatus.SCHEDULED, LectureStatus.RESCHEDULED, LectureStatus.ONGOING];
const CHANGEABLE_STATUSES = [LectureStatus.SCHEDULED, LectureStatus.RESCHEDULED];

/**
 * OnlineLecture (FR-20, FR-22, FR-25). Composition: owned by ClassGroup.
 * `scheduledDate` is a calendar day stored as UTC-midnight (send "YYYY-MM-DD"); `startTime`/`endTime`
 * are "HH:mm" in SCHOOL_TIMEZONE. `startsAt`/`endsAt` are derived absolute instants used for queries.
 */
const lectureSchema = new Schema(
  {
    classGroup: { type: Schema.Types.ObjectId, ref: 'ClassGroup', required: true, index: true },
    schedule: { type: Schema.Types.ObjectId, ref: 'Schedule' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Assigned Sheikh
    topic: { type: String, required: [true, 'Topic is required'], trim: true, minlength: 2, maxlength: 200 },
    scheduledDate: { type: Date, required: true, set: normalizeToUtcDay },
    startTime: { type: String, required: true, match: [TIME_RE, 'startTime must be HH:mm (24h)'] },
    endTime: { type: String, required: true, match: [TIME_RE, 'endTime must be HH:mm (24h)'] },
    startsAt: { type: Date, index: true },
    endsAt: { type: Date },

    // FR-22: never returned by default. Read it only via accessLink() after verifyAccess().
    googleMeetLink: { type: String, trim: true, select: false },
    googleEventId: { type: String, trim: true, select: false },

    status: { type: String, enum: LECTURE_STATUSES, default: LectureStatus.SCHEDULED, index: true },
    rescheduleHistory: [
      {
        _id: false,
        fromDate: Date,
        fromStartTime: String,
        fromEndTime: String,
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        reason: { type: String, trim: true, maxlength: 500 },
      },
    ],
    canceledAt: Date,
    canceledBy: { type: Schema.Types.ObjectId, ref: 'User' },
    cancelReason: { type: String, trim: true, maxlength: 500 },
    reminderSentAt: { type: Date }, // Timer idempotence (FR-21)
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.__v;
        delete ret.googleMeetLink; // FR-22 safety net even if a service selected the field
        delete ret.googleEventId;
        return ret;
      },
    },
    toObject: { virtuals: true },
  },
);

lectureSchema.index({ classGroup: 1, startsAt: 1 });
lectureSchema.index({ status: 1, startsAt: 1, reminderSentAt: 1 });

// ---- Google Meet (external system) -----------------------------------------------------------
// The model stays free of Google SDK code: Phase 2 registers a provider exposing
//   createMeeting({ lectureId, summary, startsAt, endsAt, timeZone }) -> { meetLink, eventId }
//   updateMeeting({ eventId, startsAt, endsAt, timeZone }) / cancelMeeting({ eventId })
let meetProvider = null;

lectureSchema.statics.registerMeetProvider = function registerMeetProvider(provider) {
  if (!provider || typeof provider.createMeeting !== 'function') {
    throw new Error('Meet provider must implement createMeeting()');
  }
  meetProvider = provider;
};

lectureSchema.statics.getMeetProvider = () => meetProvider;

/** generateMeetLink() — SD-19. Persists and returns the Google Meet URL. */
lectureSchema.methods.generateMeetLink = async function generateMeetLink() {
  if (!meetProvider) throw new AppError('Google Meet integration is not configured', 503);
  const { meetLink, eventId } = await meetProvider.createMeeting({
    lectureId: String(this._id),
    summary: this.topic,
    startsAt: this.startsAt,
    endsAt: this.endsAt,
    timeZone: env.schoolTimezone,
  });
  if (!meetLink) throw new AppError('Google Meet did not return a meeting link', 502);
  this.googleMeetLink = meetLink;
  this.googleEventId = eventId;
  await this.save();
  return meetLink;
};

// ---- Access control (FR-22, SD-21, UC-25) ---------------------------------------------------
/** verifyAccess(userId): checks enrollment/assignment, lecture status and the join time window. */
lectureSchema.methods.verifyAccess = async function verifyAccess(userId) {
  if (!ACTIVE_STATUSES.includes(this.status)) return false;

  const now = Date.now();
  const opensAt = this.startsAt.getTime() - env.lectureJoinWindowMinutes * 60_000;
  if (now < opensAt || now > this.endsAt.getTime()) return false;

  const user = await mongoose.model('User').findById(userId).select('role isActive').lean();
  if (!user || !user.isActive) return false;

  const group = await mongoose.model('ClassGroup').findById(this.classGroup).select('course sheikh isActive').lean();
  if (!group || !group.isActive) return false;

  if (user.role === UserRole.STUDENT) {
    return mongoose.model('Enrollment').isEnrolledInGroup(user._id, this.classGroup);
  }
  if (user.role === UserRole.SHEIKH) {
    if (group.sheikh && String(group.sheikh) === String(user._id)) return true;
    return mongoose.model('CourseAssignment').isAssigned(user._id, group.course);
  }
  return false; // Admin and Parent never receive the lecture link (UC-24 actors: Sheikh, Student)
};

/** SD-21 getGoogleMeetLink(): the only sanctioned way to read the link. */
lectureSchema.methods.accessLink = async function accessLink(userId) {
  if (!(await this.verifyAccess(userId))) throw new AppError('Access to this lecture is denied', 403);
  const row = await this.constructor.findById(this._id).select('+googleMeetLink').lean();
  if (!row?.googleMeetLink) throw new AppError('Lecture link is not available yet', 404);
  return row.googleMeetLink;
};

// ---- Lifecycle (SD-22) -----------------------------------------------------------------------
/** reschedule(newDate, newTime) -> status RESCHEDULED. Conflict re-check runs in pre('save'). */
lectureSchema.methods.reschedule = async function reschedule({ date, startTime, endTime, changedBy, reason }) {
  if (!CHANGEABLE_STATUSES.includes(this.status)) {
    throw new AppError(`A ${this.status} lecture cannot be rescheduled`, 409);
  }
  this.rescheduleHistory.push({
    fromDate: this.scheduledDate,
    fromStartTime: this.startTime,
    fromEndTime: this.endTime,
    changedBy,
    reason,
  });
  this.scheduledDate = date;
  this.startTime = startTime;
  this.endTime = endTime;
  this.status = LectureStatus.RESCHEDULED;
  this.reminderSentAt = undefined; // a new reminder is due for the new time
  return this.save();
};

/** cancel() -> status CANCELED */
lectureSchema.methods.cancel = async function cancel({ canceledBy, reason } = {}) {
  if (!CHANGEABLE_STATUSES.includes(this.status) && this.status !== LectureStatus.ONGOING) {
    throw new AppError(`A ${this.status} lecture cannot be canceled`, 409);
  }
  this.status = LectureStatus.CANCELED;
  this.canceledAt = new Date();
  this.canceledBy = canceledBy;
  this.cancelReason = reason;
  return this.save();
};

/** Overlapping active lectures for the same group or for the group's Sheikh (FR-25 conflict prevention). */
lectureSchema.methods.findConflicts = async function findConflicts() {
  const Group = mongoose.model('ClassGroup');
  const Enrollment = mongoose.model('Enrollment');
  const group = await Group.findById(this.classGroup).select('sheikh').lean();
  const groupIds = [this.classGroup];
  if (group?.sheikh) {
    const sameSheikh = await Group.find({ sheikh: group.sheikh }).select('_id').lean();
    groupIds.push(...sameSheikh.map((g) => g._id));
  }
  const overlaps = await this.constructor
    .find({
      _id: { $ne: this._id },
      classGroup: { $in: groupIds },
      status: { $in: ACTIVE_STATUSES },
      startsAt: { $lt: this.endsAt },
      endsAt: { $gt: this.startsAt },
    })
    .select('classGroup topic startsAt endsAt status')
    .lean();

  const conflicts = [...overlaps];
  const students = await Enrollment.activeStudentIds(this.classGroup);
  if (!students.length) return conflicts;

  const otherGroupIds = await Enrollment.distinct('classGroup', {
    classGroup: { $nin: groupIds },
    student: { $in: students },
    status: EnrollmentStatus.ACTIVE,
  });
  if (!otherGroupIds.length) return conflicts;
  const studentOverlaps = await this.constructor
    .find({
      _id: { $ne: this._id },
      classGroup: { $in: otherGroupIds },
      status: { $in: ACTIVE_STATUSES },
      startsAt: { $lt: this.endsAt },
      endsAt: { $gt: this.startsAt },
    })
    .select('classGroup topic startsAt endsAt status')
    .lean();
  if (!studentOverlaps.length) return conflicts;
  const studentConflicts = await Enrollment.find({
    classGroup: { $in: studentOverlaps.map((lecture) => lecture.classGroup) },
    student: { $in: students },
    status: EnrollmentStatus.ACTIVE,
  }).select('student classGroup').lean();
  for (const enrollment of studentConflicts) {
    const lecture = studentOverlaps.find((item) => String(item.classGroup) === String(enrollment.classGroup));
    conflicts.push({
      type: 'STUDENT',
      student: enrollment.student,
      classGroup: enrollment.classGroup,
      topic: lecture?.topic,
      startsAt: lecture?.startsAt,
      endsAt: lecture?.endsAt,
    });
  }
  return conflicts;
};

// ---- Timer support (SD-20) -------------------------------------------------------------------
/** findUpcomingLectures(): lectures starting within `minutesAhead` that have not been reminded yet. */
lectureSchema.statics.findUpcoming = function findUpcoming(minutesAhead = env.reminderMinutesBefore, now = new Date()) {
  return this.find({
    status: { $in: CHANGEABLE_STATUSES },
    reminderSentAt: { $exists: false },
    startsAt: { $gt: now, $lte: new Date(now.getTime() + minutesAhead * 60_000) },
  }).select('+googleMeetLink');
};

/** Moves SCHEDULED/RESCHEDULED -> ONGOING -> COMPLETED as time passes. Run by the Timer job. */
lectureSchema.statics.syncStatuses = async function syncStatuses(now = new Date()) {
  const finished = await this.updateMany(
    { status: { $in: [...CHANGEABLE_STATUSES, LectureStatus.ONGOING] }, endsAt: { $lte: now } },
    { $set: { status: LectureStatus.COMPLETED } },
  );
  const started = await this.updateMany(
    { status: { $in: CHANGEABLE_STATUSES }, startsAt: { $lte: now }, endsAt: { $gt: now } },
    { $set: { status: LectureStatus.ONGOING } },
  );
  return { completed: finished.modifiedCount, ongoing: started.modifiedCount };
};

// ---- Validation & derived fields -------------------------------------------------------------
lectureSchema.pre('validate', function deriveInstants() {
  if (this.startTime && this.endTime && toMinutes(this.endTime) <= toMinutes(this.startTime)) {
    this.invalidate('endTime', 'endTime must be after startTime');
    return;
  }
  if (this.scheduledDate && this.startTime && this.endTime) {
    this.startsAt = buildZonedInstant(this.scheduledDate, this.startTime, env.schoolTimezone);
    this.endsAt = buildZonedInstant(this.scheduledDate, this.endTime, env.schoolTimezone);
  }
  const mustBeFuture = this.isNew || this.isModified('scheduledDate') || this.isModified('startTime');
  if (mustBeFuture && ACTIVE_STATUSES.includes(this.status) && this.startsAt && this.startsAt < new Date()) {
    this.invalidate('scheduledDate', 'A lecture cannot be scheduled in the past');
  }
});

lectureSchema.pre('save', async function preventConflicts() {
  if (this.$locals.skipConflictCheck || !ACTIVE_STATUSES.includes(this.status)) return;
  const relevant = this.isNew || ['classGroup', 'startsAt', 'endsAt', 'status'].some((p) => this.isModified(p));
  if (!relevant) return;
  const conflicts = await this.findConflicts();
  if (conflicts.length) throw new AppError('Lecture time conflicts with another lecture', 409, { conflicts });
});

// Composition: attendance records belong to their lecture.
lectureSchema.pre('deleteOne', { document: true, query: false }, async function cascadeLecture() {
  await mongoose.model('AttendanceRecord').deleteMany({ lecture: this._id }, { session: this.$session() });
});

export default mongoose.model('OnlineLecture', lectureSchema);
