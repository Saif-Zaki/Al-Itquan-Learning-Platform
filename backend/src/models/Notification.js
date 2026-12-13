import mongoose from 'mongoose';
import { NOTIFICATION_TYPES } from '../constants/enums.js';

const { Schema } = mongoose;

const RELATED_MODELS = [
  'Course', 'CourseAssignment', 'ClassGroup', 'Schedule', 'OnlineLecture', 'AttendanceRecord', 'Evaluation',
  'QuranProgress', 'RevisionRecord', 'PointsTransaction', 'Announcement', 'ParentChildLink',
];

/** Notification (FR-08, FR-16, FR-18, FR-21, FR-23, FR-24). User 1 —receives— 0..* Notification. */
const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, trim: true, maxlength: 150 },
    message: { type: String, required: [true, 'Message is required'], trim: true, maxlength: 2000 },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    sentAt: { type: Date, default: Date.now },
    relatedModel: { type: String, enum: RELATED_MODELS },
    relatedId: { type: Schema.Types.ObjectId, refPath: 'relatedModel' },
    // Optional idempotency key, e.g. "REMINDER:<lectureId>:<userId>" so the Timer never double-sends.
    dedupeKey: { type: String, trim: true },
  },
  { timestamps: true },
);

notificationSchema.index({ recipient: 1, isRead: 1, sentAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } });

notificationSchema.methods.markRead = function markRead() {
  if (this.isRead) return this;
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

/** sendReminder(): (re)dispatches this notification as an unread reminder stamped "now". */
notificationSchema.methods.sendReminder = async function sendReminder() {
  this.sentAt = new Date();
  this.isRead = false;
  this.readAt = undefined;
  return this.save();
};

/** Creates one notification; returns null when its dedupeKey already exists. */
notificationSchema.statics.notify = async function notify(recipient, payload, { session } = {}) {
  try {
    const [doc] = await this.create([{ recipient, ...payload }], { session });
    return doc;
  } catch (err) {
    if (err.code === 11000 && payload.dedupeKey) return null;
    throw err;
  }
};

/** Bulk fan-out (announcements, reminders, schedule changes). Duplicate dedupeKeys are skipped silently. */
notificationSchema.statics.notifyMany = async function notifyMany(recipientIds, payload, { session, dedupePrefix } = {}) {
  if (!recipientIds.length) return [];
  const docs = recipientIds.map((recipient) => ({
    recipient,
    ...payload,
    ...(dedupePrefix ? { dedupeKey: `${dedupePrefix}:${recipient}` } : {}),
  }));
  try {
    return await this.insertMany(docs, { ordered: false, session });
  } catch (err) {
    const writeErrors = err.writeErrors ?? [];
    const onlyDuplicates = writeErrors.length > 0 && writeErrors.every((e) => (e.code ?? e.err?.code) === 11000);
    if (!onlyDuplicates && err.code !== 11000) throw err;
    return err.insertedDocs ?? [];
  }
};

notificationSchema.statics.unreadCount = function unreadCount(userId) {
  return this.countDocuments({ recipient: userId, isRead: false });
};

export default mongoose.model('Notification', notificationSchema);
