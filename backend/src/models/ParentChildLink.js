import mongoose from 'mongoose';

const { Schema } = mongoose;

/** Junction for Parent 0..* —links— 1..* Student (FR-05, SD-05). NFR-05: the single source of parent access truth. */
const parentChildLinkSchema = new Schema(
  {
    parent: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    linkedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

parentChildLinkSchema.index({ parent: 1, student: 1 }, { unique: true });
parentChildLinkSchema.index({ student: 1 });

/** SD-12 / SD-16 / SD-18 verifyChildLink(studentId) */
parentChildLinkSchema.statics.isLinked = async function isLinked(parentId, studentId) {
  return Boolean(await this.exists({ parent: parentId, student: studentId, isActive: true }));
};

parentChildLinkSchema.statics.childIds = function childIds(parentId) {
  return this.distinct('student', { parent: parentId, isActive: true });
};

parentChildLinkSchema.statics.parentIds = function parentIds(studentId) {
  return this.distinct('parent', { student: studentId, isActive: true });
};

parentChildLinkSchema.pre('validate', async function guardLink() {
  if (!this.isNew) return;
  const [parent, student] = await Promise.all([
    mongoose.model('Parent').exists({ _id: this.parent, isActive: true }),
    mongoose.model('Student').exists({ _id: this.student, isActive: true }),
  ]);
  if (!parent) this.invalidate('parent', 'An active Parent with this id does not exist');
  if (!student) this.invalidate('student', 'An active Student with this id does not exist');
});

export default mongoose.model('ParentChildLink', parentChildLinkSchema);
