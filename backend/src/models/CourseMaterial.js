import mongoose from 'mongoose';
import { MATERIAL_TYPES, MaterialType } from '../constants/enums.js';

const { Schema } = mongoose;

/** «Data entity» CourseMaterial (FR-14, FR-15). Composition: owned by Course. */
const courseMaterialSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Sheikh 1 —uploads— 0..*
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 2, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000 },
    fileType: { type: String, enum: MATERIAL_TYPES, default: MaterialType.OTHER },
    fileUrl: { type: String, required: [true, 'File URL is required'], trim: true, maxlength: 2048 },
    fileName: { type: String, trim: true, maxlength: 255 },
    mimeType: { type: String, trim: true, maxlength: 120 },
    fileSize: { type: Number, min: 0 },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

courseMaterialSchema.index({ course: 1, uploadedAt: -1 });

export default mongoose.model('CourseMaterial', courseMaterialSchema);
