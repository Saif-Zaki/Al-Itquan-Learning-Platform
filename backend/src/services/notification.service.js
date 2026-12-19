import { Announcement, Notification, ParentChildLink, Enrollment, ClassGroup } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { uniqueIds } from '../utils/helpers.js';
import { parsePagination, paginated } from '../utils/response.js';
import { recordAudit } from '../middleware/auditLogger.js';
import { AuditAction, AuditEntity, NotificationType, UserRole, AnnouncementAudience } from '../constants/enums.js';

// ---- Targeted notifications ---------------------------------------------------------------------
export const notifyUser = (userId, payload, opts) => Notification.notify(userId, payload, opts);

export const notifyUsers = (userIds, payload, opts) => Notification.notifyMany(uniqueIds(userIds), payload, opts);

export const getParentIds = (studentId) => ParentChildLink.parentIds(studentId);

/** Notifies every linked Parent of a student (ABSENCE, EVALUATION ...). Returns the parent ids notified. */
export async function notifyParentsOf(studentId, payload, opts) {
  const parentIds = await getParentIds(studentId);
  if (parentIds.length) await notifyUsers(parentIds, payload, opts);
  return parentIds;
}

/** Active Student ids + the Sheikh explicitly assigned to this class group. */
export async function getGroupMemberIds(groupId, { includeSheikh = true } = {}) {
  const students = await Enrollment.activeStudentIds(groupId);
  if (!includeSheikh) return { students, teachers: [] };
  const group = await ClassGroup.findById(groupId).select('sheikh').lean();
  if (!group) return { students, teachers: [] };
  const teachers = group.sheikh ? [group.sheikh] : [];
  return { students, teachers };
}

/** FR-23: tell every affected student and Sheikh of a group about a schedule / lecture change. */
export async function notifyGroupScheduleChange(groupId, { title, message, relatedModel, relatedId }, { dedupePrefix } = {}) {
  const { students, teachers } = await getGroupMemberIds(groupId);
  const recipients = uniqueIds([...students, ...teachers]);
  await notifyUsers(
    recipients,
    { type: NotificationType.SCHEDULE_CHANGE, title, message, relatedModel, relatedId },
    { dedupePrefix },
  );
  return recipients.length;
}

// ---- Inbox --------------------------------------------------------------------------------------
export async function listNotifications(userId, query = {}) {
  const pg = parsePagination(query);
  const filter = { recipient: userId };
  if (String(query.unreadOnly) === 'true') filter.isRead = false;
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ sentAt: -1 }).skip(pg.skip).limit(pg.limit).lean(),
    Notification.countDocuments(filter),
    Notification.unreadCount(userId),
  ]);
  const safeItems = items.map((item) => item.relatedModel === 'OnlineLecture' && item.type !== NotificationType.REMINDER
    ? { ...item, message: item.message.replace(/https?:\/\/\S+/gi, 'Open lecture details to join when the link is available.') }
    : item);
  return { ...paginated(safeItems, pg, total), unreadCount: unread };
}

export async function markAsRead(userId, notificationId) {
  const notification = await Notification.findOne({ _id: notificationId, recipient: userId });
  if (!notification) throw new AppError('Notification not found', 404);
  return notification.markRead();
}

export async function markAllAsRead(userId) {
  const res = await Notification.updateMany({ recipient: userId, isRead: false }, { $set: { isRead: true, readAt: new Date() } });
  return { updated: res.modifiedCount };
}

export const getUnreadCount = (userId) => Notification.unreadCount(userId);

// ---- Announcements (FR-24, SD-23) ---------------------------------------------------------------
export async function broadcastAnnouncement(admin, { title, content, targetAudience = AnnouncementAudience.ALL, expiresAt }) {
  const announcement = await Announcement.create({ publishedBy: admin._id, title, content, targetAudience, expiresAt });
  const recipientIds = await announcement.resolveRecipientIds();

  await notifyUsers(
    recipientIds,
    {
      type: NotificationType.ANNOUNCEMENT,
      title,
      message: content.length > 300 ? `${content.slice(0, 297)}...` : content,
      relatedModel: 'Announcement',
      relatedId: announcement._id,
    },
    { dedupePrefix: `ANNOUNCEMENT:${announcement._id}` },
  );

  await recordAudit({
    action: AuditAction.ANNOUNCEMENT_PUBLISHED,
    entityType: AuditEntity.Announcement,
    entityId: announcement._id,
    entityLabel: title,
    after: announcement,
    metadata: { targetAudience, recipients: recipientIds.length },
  });
  return { announcement, recipients: recipientIds.length };
}

const ROLE_AUDIENCE = {
  [UserRole.STUDENT]: AnnouncementAudience.STUDENTS,
  [UserRole.SHEIKH]: AnnouncementAudience.SHEIKHS,
  [UserRole.PARENT]: AnnouncementAudience.PARENTS,
};

export async function listAnnouncements(user, query = {}) {
  const pg = parsePagination(query);
  const filter = {};
  if (user.role !== UserRole.ADMIN) {
    filter.targetAudience = { $in: [AnnouncementAudience.ALL, ROLE_AUDIENCE[user.role]] };
    filter.$or = [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }];
  }
  const [items, total] = await Promise.all([
    Announcement.find(filter).sort({ publishedAt: -1 }).skip(pg.skip).limit(pg.limit).populate('publishedBy', 'fullName').lean(),
    Announcement.countDocuments(filter),
  ]);
  return paginated(items, pg, total);
}

export async function deleteAnnouncement(admin, announcementId) {
  const announcement = await Announcement.findById(announcementId);
  if (!announcement) throw new AppError('Announcement not found', 404);
  await announcement.deleteOne();
  await Notification.deleteMany({ relatedModel: 'Announcement', relatedId: announcement._id });
  return { deleted: true };
}
