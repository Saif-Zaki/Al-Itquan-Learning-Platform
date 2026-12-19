import mongoose from 'mongoose';
import { COURSE_CATEGORIES, CourseCategory } from '../constants/enums.js';

const { Schema } = mongoose;

const courseSchema = new Schema(
  {
    title: { type: String, required: [true, 'Course title is required'], trim: true, minlength: 2, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 3000 },
    category: { type: String, enum: COURSE_CATEGORIES, default: CourseCategory.QURAN_MEMORIZATION },
    totalCapacity: {
      type: Number,
      required: [true, 'Total capacity is required'],
      min: [1, 'Total capacity must be at least 1'],
      max: 10000,
      validate: { validator: Number.isInteger, message: 'Total capacity must be a whole number' },
    },
    semester: { type: String, required: [true, 'Semester is required'], trim: true, maxlength: 50 },
    branch: { type: Schema.Types.ObjectId, ref: 'Branch', index: true }, // optional multi-branch link (NFR-09)
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Admin 1 --manages--> 0..* Course
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

courseSchema.index({ title: 1, semester: 1 }, { unique: true });
courseSchema.index({ semester: 1, isActive: 1 });

courseSchema.virtual('groups', { ref: 'ClassGroup', localField: '_id', foreignField: 'course' });
courseSchema.virtual('materials', { ref: 'CourseMaterial', localField: '_id', foreignField: 'course' });
courseSchema.virtual('assignments', { ref: 'CourseAssignment', localField: '_id', foreignField: 'course' });

/** SD-06 validateCapacity(): sum of group maxStudents (+ optional extra for a group being added) fits. */
courseSchema.methods.validateCapacity = async function validateCapacity(extraSeats = 0, excludeGroupId = null) {
  const match = { course: this._id };
  if (excludeGroupId) match._id = { $ne: excludeGroupId };
  const [row] = await mongoose.model('ClassGroup').aggregate([
    { $match: match },
    { $group: { _id: null, seats: { $sum: '$maxStudents' } } },
  ]);
  return (row?.seats ?? 0) + extraSeats <= this.totalCapacity;
};

/** SD-08 checkAvailability(): free capacity overall AND at least one group with a free seat. */
courseSchema.methods.checkAvailability = async function checkAvailability() {
  const [row] = await mongoose.model('ClassGroup').aggregate([
    { $match: { course: this._id, isActive: true } },
    {
      $group: {
        _id: null,
        enrolled: { $sum: '$currentEnrolled' },
        groupsWithSeat: { $sum: { $cond: [{ $lt: ['$currentEnrolled', '$maxStudents'] }, 1, 0] } },
      },
    },
  ]);
  return Boolean(row) && row.enrolled < this.totalCapacity && row.groupsWithSeat > 0;
};

// Lowering totalCapacity below seats already allocated to groups is not allowed.
courseSchema.pre('validate', async function guardCapacity() {
  if (this.isNew || !this.isModified('totalCapacity')) return;
  if (!(await this.validateCapacity())) {
    this.invalidate('totalCapacity', 'Total capacity is lower than the seats already allocated to class groups');
  }
});

// Composition: Course 1 ◆— 1..* ClassGroup, Course 1 ◆— 0..* CourseMaterial.
courseSchema.pre('deleteOne', { document: true, query: false }, async function cascadeCourse() {
  const session = this.$session();
  const groups = await mongoose.model('ClassGroup').find({ course: this._id }, null, { session });
  for (const group of groups) await group.deleteOne({ session });
  await Promise.all([
    mongoose.model('CourseMaterial').deleteMany({ course: this._id }, { session }),
    mongoose.model('CourseAssignment').deleteMany({ course: this._id }, { session }),
  ]);
});

export default mongoose.model('Course', courseSchema);
