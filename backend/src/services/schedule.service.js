import AppError from '../utils/AppError.js';
import { snapshot } from '../utils/helpers.js';
import { Schedule, ClassGroup, Course, Enrollment, ParentChildLink } from '../models/index.js';
import { recordAudit } from '../middleware/auditLogger.js';
import { notifyGroupScheduleChange } from './notification.service.js';
import { AuditAction, AuditEntity, DAYS_OF_WEEK, UserRole } from '../constants/enums.js';

const dayIndex = (day) => DAYS_OF_WEEK.indexOf(day);

async function describe(schedule) {
  const group = await ClassGroup.findById(schedule.classGroup).select('groupName course').lean();
  const course = group ? await Course.findById(group.course).select('title').lean() : null;
  return {
    group,
    label: `${course?.title ?? 'Course'} - ${group?.groupName ?? 'Group'}`,
    slot: `${schedule.dayOfWeek} ${schedule.startTime}-${schedule.endTime}`,
  };
}

// ---- FR-12 / FR-25 Admin schedule management (SD-11) --------------------------------------------
export async function createSchedule(admin, { classGroupId, semester, dayOfWeek, startTime, endTime }) {
  const group = await ClassGroup.findById(classGroupId).populate('course', 'semester title');
  if (!group) throw new AppError('Class group not found', 404);
  const scheduleSemester = semester ?? group.course.semester;
  if (await Schedule.exists({ classGroup: group._id, semester: scheduleSemester, dayOfWeek, startTime })) {
    throw new AppError('This class group already has a schedule slot with that day and start time', 409);
  }

  const schedule = new Schedule({ classGroup: group._id, semester: scheduleSemester, dayOfWeek, startTime, endTime, createdBy: admin._id });
  await schedule.validate();

  // validateConflict(): Sheikh, Student and ClassGroup overlaps (409 with the clashing items listed)
  const conflicts = await schedule.findConflicts();
  if (conflicts.length) throw new AppError('Schedule conflict detected', 409, { conflicts });
  schedule.$locals.skipConflictCheck = true;
  await schedule.save();

  const { label, slot } = await describe(schedule);
  await recordAudit({ action: AuditAction.SCHEDULE_CREATED, entityType: AuditEntity.Schedule, entityId: schedule._id, entityLabel: `${label} (${slot})`, after: schedule });
  await notifyGroupScheduleChange(group._id, { title: 'New class schedule', message: `${label} is scheduled on ${slot}.`, relatedModel: 'Schedule', relatedId: schedule._id }, { dedupePrefix: `SCHEDULE:${schedule._id}:${schedule.updatedAt.getTime()}` });
  return schedule.toJSON();
}

export async function updateSchedule(admin, scheduleId, data) {
  const schedule = await Schedule.findById(scheduleId);
  if (!schedule) throw new AppError('Schedule not found', 404);
  const before = snapshot(schedule);

  schedule.set(Object.fromEntries(['semester', 'dayOfWeek', 'startTime', 'endTime'].filter((k) => data[k] !== undefined).map((k) => [k, data[k]])));
  await schedule.validate();
  const conflicts = await schedule.findConflicts();
  if (conflicts.length) throw new AppError('Schedule conflict detected', 409, { conflicts });
  schedule.$locals.skipConflictCheck = true;
  await schedule.save();

  const { label, slot } = await describe(schedule);
  await recordAudit({ action: AuditAction.SCHEDULE_UPDATED, entityType: AuditEntity.Schedule, entityId: schedule._id, entityLabel: label, before, after: schedule });
  // FR-23: automatic SCHEDULE_CHANGE notification to every affected student and the Sheikh
  await notifyGroupScheduleChange(schedule.classGroup, { title: 'Schedule changed', message: `${label} moved to ${slot}.`, relatedModel: 'Schedule', relatedId: schedule._id }, { dedupePrefix: `SCHEDULE:${schedule._id}:${schedule.updatedAt.getTime()}` });
  return schedule.toJSON();
}

export async function deleteSchedule(admin, scheduleId) {
  const schedule = await Schedule.findById(scheduleId);
  if (!schedule) throw new AppError('Schedule not found', 404);
  const before = snapshot(schedule);
  const { label, slot } = await describe(schedule);

  await schedule.deleteOne();
  await recordAudit({ action: AuditAction.SCHEDULE_DELETED, entityType: AuditEntity.Schedule, entityId: before._id, entityLabel: `${label} (${slot})`, before });
  await notifyGroupScheduleChange(before.classGroup, { title: 'Class schedule canceled', message: `The weekly schedule for ${label} (${slot}) was canceled.`, relatedModel: 'Course' }, { dedupePrefix: `SCHEDULE-DEL:${before._id}` });
  return { deleted: true };
}

// ---- FR-13 Schedule display (SD-12) -------------------------------------------------------------
/**
 * Class groups a user may see: Student - own; Sheikh - taught; Parent - a linked child's (isolation, NFR-05);
 * Admin - all, or a given student's. `null` means "no restriction".
 */
export async function resolveGroupIdsFor(user, studentId) {
  switch (user.role) {
    case UserRole.STUDENT:
      return Enrollment.activeGroupIds(user._id);
    case UserRole.SHEIKH:
      return ClassGroup.distinct('_id', { sheikh: user._id, isActive: true });
    case UserRole.PARENT:
      if (!studentId) throw new AppError('studentId is required', 400);
      if (!(await ParentChildLink.isLinked(user._id, studentId))) throw new AppError('This student is not linked to your account', 403);
      return Enrollment.activeGroupIds(studentId);
    case UserRole.ADMIN:
      return studentId ? Enrollment.activeGroupIds(studentId) : null;
    default:
      throw new AppError('Forbidden', 403);
  }
}

export async function getSchedule(user, { studentId, semester, classGroupId } = {}) {
  const groupIds = await resolveGroupIdsFor(user, studentId);
  const filter = {};
  if (groupIds) filter.classGroup = { $in: groupIds };
  if (classGroupId) filter.classGroup = groupIds ? { $in: groupIds.filter((id) => String(id) === String(classGroupId)) } : classGroupId;
  if (semester) filter.semester = semester;

  const schedules = await Schedule.find(filter)
    .populate({
      path: 'classGroup',
      select: 'groupName course sheikh',
      populate: [{ path: 'course', select: 'title semester category' }, { path: 'sheikh', select: 'fullName' }],
    })
    .lean();

  return schedules
    .map((s) => ({
      _id: s._id,
      semester: s.semester,
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
      classGroup: { _id: s.classGroup?._id, groupName: s.classGroup?.groupName },
      course: s.classGroup?.course,
      sheikh: s.classGroup?.sheikh,
    }))
    .sort((a, b) => dayIndex(a.dayOfWeek) - dayIndex(b.dayOfWeek) || a.startTime.localeCompare(b.startTime));
}
