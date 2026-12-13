import mongoose from 'mongoose';
import User from './User.js';
import { UserRole } from '../constants/enums.js';

const sheikhSchema = new mongoose.Schema({
  qualification: { type: String, required: [true, 'Qualification is required'], trim: true, maxlength: 200 },
  specialization: { type: String, required: [true, 'Specialization is required'], trim: true, maxlength: 200 },
  ijazahDetails: { type: String, trim: true, maxlength: 2000 },
});

// Removing a Sheikh drops their course assignments and detaches them from class groups.
// Historical attendance / evaluations / progress keep the reference for record integrity.
sheikhSchema.pre('deleteOne', { document: true, query: false }, async function cleanupSheikh() {
  const session = this.$session();
  await mongoose.model('CourseAssignment').deleteMany({ sheikh: this._id }, { session });
  await mongoose.model('ClassGroup').updateMany({ sheikh: this._id }, { $unset: { sheikh: 1 } }, { session });
});

const Sheikh = User.discriminator('Sheikh', sheikhSchema, { value: UserRole.SHEIKH });
export default Sheikh;
