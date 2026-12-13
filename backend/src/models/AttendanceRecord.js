import mongoose from 'mongoose';
import { ATTENDANCE_STATUSES, AttendanceStatus, LectureStatus } from '../constants/enums.js';

const { Schema } = mongoose;

/** AttendanceRecord (FR-16, FR-17). Composition: owned by Student; also belongs to an OnlineLecture. */
const attendanceSchema = new Schema(
  {
    lecture: { type: Schema.Types.ObjectId, ref: 'OnlineLecture', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Sheikh
    status: { type: String, enum: ATTENDANCE_STATUSES, required: true },
    remarks: { type: String, trim: true, maxlength: 500 },
    recordedAt: { type: Date, default: Date.now },
    parentNotifiedAt: { type: Date }, // set once the ABSENCE notification went out (UC-17)

    // Denormalized from the lecture at creation so streaks / history need no joins.
    classGroup: { type: Schema.Types.ObjectId, ref: 'ClassGroup' },
    lectureStartsAt: { type: Date },
  },
  { timestamps: true },
);

attendanceSchema.index({ lecture: 1, student: 1 }, { unique: true });
attendanceSchema.index({ student: 1, lectureStartsAt: -1 });
attendanceSchema.index({ classGroup: 1, lectureStartsAt: -1 });

attendanceSchema.virtual('isAbsence').get(function isAbsence() {
  return this.status === AttendanceStatus.ABSENT;
});

attendanceSchema.pre('validate', async function guardAttendance() {
  if (!this.isNew) return;
  const lecture = await mongoose.model('OnlineLecture').findById(this.lecture).select('classGroup startsAt status');
  if (!lecture) return this.invalidate('lecture', 'Lecture does not exist');
  if (lecture.status === LectureStatus.CANCELED) {
    return this.invalidate('lecture', 'Attendance cannot be recorded for a canceled lecture');
  }
  const enrolled = await mongoose.model('Enrollment').isEnrolledInGroup(this.student, lecture.classGroup);
  if (!enrolled) this.invalidate('student', 'Student is not enrolled in this lecture\'s class group');
  this.classGroup = lecture.classGroup;
  this.lectureStartsAt = lecture.startsAt;
});

export default mongoose.model('AttendanceRecord', attendanceSchema);
