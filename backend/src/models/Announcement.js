import mongoose from 'mongoose';
import { ANNOUNCEMENT_AUDIENCES, AnnouncementAudience, UserRole } from '../constants/enums.js';

const { Schema } = mongoose;

const AUDIENCE_ROLES = {
  [AnnouncementAudience.ALL]: [UserRole.STUDENT, UserRole.SHEIKH, UserRole.PARENT],
  [AnnouncementAudience.STUDENTS]: [UserRole.STUDENT],
  [AnnouncementAudience.SHEIKHS]: [UserRole.SHEIKH],
  [AnnouncementAudience.PARENTS]: [UserRole.PARENT],
};

/** Announcement (FR-24, SD-23). Admin 1 —publishes— 0..* Announcement. */
const announcementSchema = new Schema(
  {
    publishedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }, // Admin
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 2, maxlength: 200 },
    content: { type: String, required: [true, 'Content is required'], trim: true, maxlength: 10000 },
    targetAudience: { type: String, enum: ANNOUNCEMENT_AUDIENCES, default: AnnouncementAudience.ALL },
    publishedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date },
  },
  { timestamps: true },
);

announcementSchema.index({ targetAudience: 1, publishedAt: -1 });

announcementSchema.statics.audienceRoles = (audience) => AUDIENCE_ROLES[audience] ?? [];

/** SD-23 "for each user in target audience": ids of all active users the announcement addresses. */
announcementSchema.methods.resolveRecipientIds = function resolveRecipientIds() {
  return mongoose.model('User').distinct('_id', {
    role: { $in: AUDIENCE_ROLES[this.targetAudience] ?? [] },
    isActive: true,
  });
};

announcementSchema.pre('validate', function guardExpiry() {
  if (this.expiresAt && this.publishedAt && this.expiresAt <= this.publishedAt) {
    this.invalidate('expiresAt', 'expiresAt must be after publishedAt');
  }
});

export default mongoose.model('Announcement', announcementSchema);
