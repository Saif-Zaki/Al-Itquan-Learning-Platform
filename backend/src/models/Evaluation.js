import mongoose from 'mongoose';
import { EVALUATION_TYPES, EvaluationType } from '../constants/enums.js';

const { Schema } = mongoose;

/**
 * Evaluation (FR-18, FR-19). Composition: owned by Student; recorded by a Sheikh.
 * `course` is an implementation extension: FR-19 requires "course evaluations", which needs the link.
 * Changes to score/maxScore are "grade changes" and must be written to AuditLog by the service layer.
 */
const evaluationSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sheikh: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    title: { type: String, trim: true, maxlength: 150 },
    evaluationType: { type: String, enum: EVALUATION_TYPES, default: EvaluationType.RECITATION },
    score: { type: Number, required: [true, 'Score is required'], min: [0, 'Score cannot be negative'] },
    maxScore: { type: Number, required: [true, 'Maximum score is required'], min: [1, 'Maximum score must be at least 1'], default: 100 },
    feedback: { type: String, trim: true, maxlength: 3000 },
    evaluationDate: { type: Date, default: Date.now },
    parentNotifiedAt: { type: Date },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

evaluationSchema.index({ student: 1, evaluationDate: -1 });
evaluationSchema.index({ student: 1, course: 1 });
evaluationSchema.index({ sheikh: 1, evaluationDate: -1 });

evaluationSchema.virtual('percentage').get(function percentage() {
  return this.maxScore ? Math.round((this.score / this.maxScore) * 10000) / 100 : null;
});

// SD-17 validateScore()
evaluationSchema.pre('validate', async function validateScore() {
  if (this.score > this.maxScore) this.invalidate('score', 'Score cannot exceed the maximum score');
  if (!this.isNew) return;
  const [enrolled, assigned] = await Promise.all([
    mongoose.model('Enrollment').isEnrolledInCourse(this.student, this.course),
    mongoose.model('CourseAssignment').isAssigned(this.sheikh, this.course),
  ]);
  if (!enrolled) this.invalidate('student', 'Student is not enrolled in this course');
  if (!assigned) this.invalidate('sheikh', 'Sheikh is not assigned to this course');
});

export default mongoose.model('Evaluation', evaluationSchema);
