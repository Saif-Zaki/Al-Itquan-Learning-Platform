import mongoose from 'mongoose';

const { Schema } = mongoose;

/** Branch entity (NFR-09 scalability): allows multiple school branches without redesign. */
const branchSchema = new Schema(
  {
    name: { type: String, required: [true, 'Branch name is required'], trim: true, minlength: 2, maxlength: 120 },
    code: {
      type: String,
      required: [true, 'Branch code is required'],
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 20,
      match: [/^[A-Z0-9-]+$/, 'Branch code may contain letters, digits, and hyphens only'],
    },
    address: { type: String, trim: true, maxlength: 300 },
    phone: { type: String, trim: true, maxlength: 30 },
    timezone: { type: String, trim: true, default: 'Africa/Cairo', maxlength: 60 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } },
);

branchSchema.index({ code: 1 }, { unique: true });
branchSchema.index({ isActive: 1, name: 1 });

export default mongoose.model('Branch', branchSchema);
