import mongoose from 'mongoose';

const { Schema } = mongoose;

/** Junction for Sheikh 1..* —assigned to— 0..* Course (FR-08, SD-07). */
const courseAssignmentSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    sheikh: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Admin
    assignedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

courseAssignmentSchema.index({ course: 1, sheikh: 1 }, { unique: true });
courseAssignmentSchema.index({ sheikh: 1, isActive: 1 });

/** SD-13 isAssignedTo(sheikhId) */
courseAssignmentSchema.statics.isAssigned = async function isAssigned(sheikhId, courseId) {
  return Boolean(await this.exists({ sheikh: sheikhId, course: courseId, isActive: true }));
};

courseAssignmentSchema.statics.courseIdsForSheikh = function courseIdsForSheikh(sheikhId) {
  return this.distinct('course', { sheikh: sheikhId, isActive: true });
};

courseAssignmentSchema.pre('validate', async function guardAssignment() {
  if (!this.isNew) return;
  const [sheikh, course] = await Promise.all([
    mongoose.model('Sheikh').exists({ _id: this.sheikh, isActive: true }),
    mongoose.model('Course').exists({ _id: this.course }),
  ]);
  if (!sheikh) this.invalidate('sheikh', 'An active Sheikh with this id does not exist');
  if (!course) this.invalidate('course', 'Course does not exist');
});

export default mongoose.model('CourseAssignment', courseAssignmentSchema);
