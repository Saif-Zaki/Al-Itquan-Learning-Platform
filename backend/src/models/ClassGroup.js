import mongoose from 'mongoose';

const { Schema } = mongoose;

const classGroupSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    groupName: { type: String, required: [true, 'Group name is required'], trim: true, maxlength: 100 },
    maxStudents: {
      type: Number,
      required: [true, 'Maximum students per class is required'],
      min: [1, 'A class must hold at least one student'],
      max: 1000,
      validate: { validator: Number.isInteger, message: 'maxStudents must be a whole number' },
    },
    currentEnrolled: { type: Number, default: 0, min: 0 },
    // Implementation extension: the Sheikh who teaches this group. Required by FR-12 so Sheikh-level
    // schedule/lecture conflicts can be detected. Must be assigned to the parent course (see validate below).
    sheikh: { type: Schema.Types.ObjectId, ref: 'User' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

classGroupSchema.index({ course: 1, groupName: 1 }, { unique: true });
classGroupSchema.index({ sheikh: 1 });

classGroupSchema.virtual('schedule', { ref: 'Schedule', localField: '_id', foreignField: 'classGroup', justOne: true });
classGroupSchema.virtual('lectures', { ref: 'OnlineLecture', localField: '_id', foreignField: 'classGroup' });

/** hasAvailableSeat() */
classGroupSchema.methods.hasAvailableSeat = function hasAvailableSeat() {
  return this.isActive && this.currentEnrolled < this.maxStudents;
};

/**
 * Atomic seat reservation (SD-08 `currentEnrolled++`). Returns the updated group, or null when full.
 * Use inside the same transaction/session as the Enrollment insert.
 */
classGroupSchema.statics.reserveSeat = function reserveSeat(groupId, { session } = {}) {
  return this.findOneAndUpdate(
    { _id: groupId, isActive: true, $expr: { $lt: ['$currentEnrolled', '$maxStudents'] } },
    { $inc: { currentEnrolled: 1 } },
    { new: true, session },
  );
};

classGroupSchema.statics.releaseSeat = function releaseSeat(groupId, { session } = {}) {
  return this.findOneAndUpdate(
    { _id: groupId, currentEnrolled: { $gt: 0 } },
    { $inc: { currentEnrolled: -1 } },
    { new: true, session },
  );
};

classGroupSchema.pre('validate', async function guardGroup() {
  if (this.currentEnrolled > this.maxStudents) {
    this.invalidate('maxStudents', 'maxStudents cannot be lower than the number of enrolled students');
  }

  // SD-06: sum of all group capacities must not exceed the course's totalCapacity.
  if (this.isNew || this.isModified('maxStudents') || this.isModified('course')) {
    const course = await mongoose.model('Course').findById(this.course);
    if (!course) return this.invalidate('course', 'Course does not exist');
    const fits = await course.validateCapacity(this.maxStudents, this.isNew ? null : this._id);
    if (!fits) this.invalidate('maxStudents', 'Invalid capacity: class capacities exceed the course total capacity');
  }

  // The teaching Sheikh must be assigned to the course (SD-07 / SD-13 rule).
  if (this.sheikh && (this.isNew || this.isModified('sheikh') || this.isModified('course'))) {
    const assigned = await mongoose.model('CourseAssignment').isAssigned(this.sheikh, this.course);
    if (!assigned) this.invalidate('sheikh', 'Sheikh is not assigned to this course');
  }
});

// Composition: ClassGroup 1 ◆— 0..* OnlineLecture; plus its Schedule and enrollments.
classGroupSchema.pre('deleteOne', { document: true, query: false }, async function cascadeGroup() {
  const session = this.$session();
  const lectures = await mongoose.model('OnlineLecture').find({ classGroup: this._id }, null, { session });
  for (const lecture of lectures) await lecture.deleteOne({ session });
  await Promise.all([
    mongoose.model('Schedule').deleteMany({ classGroup: this._id }, { session }),
    mongoose.model('Enrollment').deleteMany({ classGroup: this._id }, { session }),
  ]);
});

export default mongoose.model('ClassGroup', classGroupSchema);
