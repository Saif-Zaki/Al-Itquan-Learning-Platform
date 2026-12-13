import mongoose from 'mongoose';
import { ENROLLMENT_STATUSES, EnrollmentStatus } from '../constants/enums.js';

const { Schema } = mongoose;

/** Junction for Student 0..* —enrolled in— 0..* ClassGroup (FR-09, SD-08). */
const enrollmentSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    classGroup: { type: Schema.Types.ObjectId, ref: 'ClassGroup', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course' }, // denormalized from classGroup (auto-filled)
    enrolledBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Admin
    status: { type: String, enum: ENROLLMENT_STATUSES, default: EnrollmentStatus.ACTIVE },
    enrolledAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true },
);

enrollmentSchema.index({ student: 1, classGroup: 1 }, { unique: true });
// A student can be active in only ONE group per course.
enrollmentSchema.index(
  { student: 1, course: 1 },
  { unique: true, partialFilterExpression: { status: EnrollmentStatus.ACTIVE } },
);
enrollmentSchema.index({ classGroup: 1, status: 1 });

enrollmentSchema.statics.isEnrolledInGroup = async function isEnrolledInGroup(studentId, groupId) {
  return Boolean(await this.exists({ student: studentId, classGroup: groupId, status: EnrollmentStatus.ACTIVE }));
};

/** SD-14 isEnrolled(studentId) */
enrollmentSchema.statics.isEnrolledInCourse = async function isEnrolledInCourse(studentId, courseId) {
  return Boolean(await this.exists({ student: studentId, course: courseId, status: EnrollmentStatus.ACTIVE }));
};

enrollmentSchema.statics.activeGroupIds = function activeGroupIds(studentId) {
  return this.distinct('classGroup', { student: studentId, status: EnrollmentStatus.ACTIVE });
};

enrollmentSchema.statics.activeStudentIds = function activeStudentIds(groupId) {
  return this.distinct('student', { classGroup: groupId, status: EnrollmentStatus.ACTIVE });
};

enrollmentSchema.pre('validate', async function guardEnrollment() {
  if (this.isNew) {
    const [group, student] = await Promise.all([
      mongoose.model('ClassGroup').findById(this.classGroup).select('course'),
      mongoose.model('Student').exists({ _id: this.student, isActive: true }),
    ]);
    if (!group) return this.invalidate('classGroup', 'Class group does not exist');
    if (!student) this.invalidate('student', 'An active Student with this id does not exist');
    this.course = group.course;
  }
  if (this.isModified('status') && this.status !== EnrollmentStatus.ACTIVE && !this.endedAt) {
    this.endedAt = new Date();
  }
});

export default mongoose.model('Enrollment', enrollmentSchema);
