import crypto from 'node:crypto';
import { google } from 'googleapis';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { escapeRegex, toBool } from '../utils/helpers.js';
import { parsePagination, paginated } from '../utils/response.js';
import { formatLocal } from '../utils/time.js';
import { OnlineLecture, ClassGroup, Schedule, Enrollment } from '../models/index.js';
import { recordAudit } from '../middleware/auditLogger.js';
import { notifyGroupScheduleChange } from './notification.service.js';
import { resolveGroupIdsFor } from './schedule.service.js';
import { AuditAction, AuditEntity, LectureStatus, UserRole } from '../constants/enums.js';
import { DateTime } from 'luxon';

// ---- Meet providers (FR-20, UC-22) --------------------------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isoWithZone = (instant) => ({ dateTime: new Date(instant).toISOString(), timeZone: env.schoolTimezone });

/** Real Google Meet link through the Google Calendar API (conferenceData / hangoutsMeet). */
const googleMeetProvider = (() => {
  if (!env.google.enabled) return null;
  const auth = new google.auth.OAuth2(env.google.clientId, env.google.clientSecret);
  auth.setCredentials({ refresh_token: env.google.refreshToken });
  const calendar = google.calendar({ version: 'v3', auth });
  const calendarId = env.google.calendarId;

  const extractLink = (event) => event.hangoutLink ?? event.conferenceData?.entryPoints?.find((e) => e.entryPointType === 'video')?.uri;

  return {
    async createMeeting({ summary, startsAt, endsAt }) {
      const { data } = await calendar.events.insert({
        calendarId,
        conferenceDataVersion: 1,
        requestBody: {
          summary,
          start: isoWithZone(startsAt),
          end: isoWithZone(endsAt),
          conferenceData: { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
        },
      });
      let event = data;
      for (let attempt = 0; attempt < 3 && !extractLink(event); attempt += 1) {
        await sleep(1000); // conference creation can be asynchronous
        event = (await calendar.events.get({ calendarId, eventId: data.id })).data;
      }
      const meetLink = extractLink(event);
      if (!meetLink) throw new Error('Google did not return a Meet link');
      return { meetLink, eventId: data.id };
    },
    async updateMeeting({ eventId, startsAt, endsAt }) {
      await calendar.events.patch({ calendarId, eventId, requestBody: { start: isoWithZone(startsAt), end: isoWithZone(endsAt) } });
    },
    async cancelMeeting({ eventId }) {
      try {
        await calendar.events.delete({ calendarId, eventId });
      } catch (err) {
        if (![404, 410].includes(err.code)) throw err;
      }
    },
  };
})();

/**
 * Deterministic fallback used when Google is not configured or fails: a Jitsi Meet room derived from the
 * lecture id. Google Meet URLs cannot be fabricated (a made-up meet.google.com code does not open a meeting),
 * so a real, working free video room is used instead.
 */
const fallbackProvider = {
  async createMeeting({ lectureId, summary, startsAt }) {
    const seed = lectureId ?? `${summary}:${new Date(startsAt).toISOString()}`;
    const room = crypto.createHash('sha256').update(`quran-school:${seed}`).digest('hex').slice(0, 20);
    return { meetLink: `https://meet.jit.si/QuranSchool-${room}`, eventId: null };
  },
};

/** Composite provider: Google first, deterministic fallback on any failure. */
const meetProvider = {
  async createMeeting(input) {
    if (googleMeetProvider) {
      try {
        return await googleMeetProvider.createMeeting(input);
      } catch (err) {
        console.error('[lecture] Google Meet creation failed, using fallback link:', err.message);
      }
    }
    return fallbackProvider.createMeeting(input);
  },
  async updateMeeting(input) {
    if (googleMeetProvider && input.eventId) await googleMeetProvider.updateMeeting(input);
  },
  async cancelMeeting(input) {
    if (googleMeetProvider && input.eventId) await googleMeetProvider.cancelMeeting(input);
  },
};

OnlineLecture.registerMeetProvider(meetProvider); // runs once when this module is first imported

const syncProvider = async (operation, payload) => {
  try {
    await meetProvider[operation](payload);
  } catch (err) {
    console.error(`[lecture] Google Calendar ${operation} failed:`, err.message); // lecture state is already saved
  }
};

const lectureLabel = (lecture) => `"${lecture.topic}" on ${formatLocal(lecture.startsAt, env.schoolTimezone)}`;
const JOINABLE_STATUSES = [LectureStatus.SCHEDULED, LectureStatus.RESCHEDULED, LectureStatus.ONGOING];
const joinAvailableAt = (startsAt) => new Date(new Date(startsAt).getTime() - env.lectureJoinWindowMinutes * 60_000);

async function dispatchLectureNotifications(groupId, payload, dedupePrefix) {
  try {
    return await notifyGroupScheduleChange(groupId, payload, { dedupePrefix });
  } catch (error) {
    console.error(`[lecture] notification dispatch failed for ${payload.relatedModel} ${payload.relatedId}:`, error.message);
    throw error;
  }
}

// ---- FR-25 / UC-22 Create, reschedule, cancel (Admin) -------------------------------------------
async function assertLectureActorCanManage(user, lecture) {
  if (user.role !== UserRole.SHEIKH) throw new AppError('Forbidden', 403);
  const group = await ClassGroup.findById(lecture.classGroup).select('sheikh').lean();
  if (!group?.sheikh || String(group.sheikh) !== String(user._id)) {
    throw new AppError('You are not assigned to teach this class group', 403);
  }
}

async function findApplicableSchedule(group, date, scheduleId) {
  const dateTime = DateTime.fromISO(date, { zone: env.schoolTimezone });
  if (!dateTime.isValid) throw new AppError('Lecture date is invalid', 400);
  const day = dateTime.weekday;
  const dayNames = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const schedules = await Schedule.find({
    classGroup: group._id,
    semester: group.course.semester,
    dayOfWeek: dayNames[day - 1],
  }).sort({ startTime: 1 }).lean();
  if (!schedules.length) {
    throw new AppError('No official Schedule applies to this group on the selected date. Please contact the Admin to establish or correct the group Schedule.', 409);
  }
  if (scheduleId) {
    const selected = schedules.find((item) => String(item._id) === String(scheduleId));
    if (!selected) throw new AppError('The selected Schedule slot does not apply to this group, semester, and date', 409);
    return selected;
  }
  if (schedules.length > 1) {
    throw new AppError('Multiple Schedule slots apply to this date. Select the intended slot before creating the lecture.', 409, {
      schedules: schedules.map(({ _id, startTime, endTime }) => ({ _id, startTime, endTime })),
    });
  }
  return schedules[0];
}

async function validateRescheduleAgainstRecurringSchedules(group, { date, startTime, endTime, scheduleId }) {
  const dateTime = DateTime.fromISO(date, { zone: env.schoolTimezone });
  if (!dateTime.isValid) throw new AppError('Lecture date is invalid', 400);
  const dayNames = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  const weekday = dayNames[dateTime.weekday - 1];
  const conflictingGroups = new Set([String(group._id)]);
  if (group.sheikh) {
    const groups = await ClassGroup.distinct('_id', { sheikh: group.sheikh, _id: { $ne: group._id }, isActive: true });
    for (const id of groups) conflictingGroups.add(String(id));
  }
  const studentIds = await Enrollment.activeStudentIds(group._id);
  if (studentIds.length) {
    const groups = await Enrollment.distinct('classGroup', {
      student: { $in: studentIds },
      classGroup: { $ne: group._id },
      status: 'ACTIVE',
    });
    for (const id of groups) conflictingGroups.add(String(id));
  }
  if (!conflictingGroups.size) return;

  const conflicts = await Schedule.find({
    classGroup: { $in: [...conflictingGroups] },
    semester: group.course.semester,
    dayOfWeek: weekday,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  }).select('classGroup semester dayOfWeek startTime endTime').lean();
  const relevantConflicts = conflicts.filter((schedule) => !scheduleId || String(schedule._id) !== String(scheduleId));
  if (relevantConflicts.length) {
    throw new AppError('The exceptional lecture time conflicts with another recurring class schedule', 409, { conflicts: relevantConflicts });
  }
}

export async function createLecture(actor, { classGroupId, scheduleId, topic, date }) {
  if (actor.role !== UserRole.SHEIKH) throw new AppError('Only Sheikhs may create online lectures', 403);
  const group = await ClassGroup.findById(classGroupId)
    .populate('course', 'title semester')
    .populate('sheikh', 'fullName');
  if (!group || !group.isActive || !group.course) throw new AppError('Active class group not found', 404);
  const assignedSheikhId = group.sheikh?._id ?? group.sheikh;
  if (!assignedSheikhId || String(assignedSheikhId) !== String(actor._id)) {
    throw new AppError('You are not assigned to teach this class group', 403);
  }
  const schedule = await findApplicableSchedule(group, date, scheduleId);

  const lecture = new OnlineLecture({
    classGroup: group._id,
    schedule: schedule._id,
    createdBy: actor._id,
    topic,
    scheduledDate: date,
    startTime: schedule.startTime,
    endTime: schedule.endTime,
  });
  await lecture.save(); // validates the time window and rejects group / Sheikh overlaps (409)
  try {
    await lecture.generateMeetLink(); // FR-20: automatic link for every scheduled online lecture
  } catch (err) {
    await lecture.deleteOne();
    throw err;
  }

  await recordAudit({ action: AuditAction.LECTURE_CREATED, entityType: AuditEntity.OnlineLecture, entityId: lecture._id, entityLabel: `${group.course.title} / ${group.groupName}: ${lectureLabel(lecture)}`, after: lecture });
  await dispatchLectureNotifications(
    group._id,
    {
      title: 'New online lecture',
      message: `"${lecture.topic}" for ${group.course.title} / ${group.groupName}, with ${group.sheikh?.fullName ?? 'the assigned Sheikh'}, is scheduled for ${lectureLabel(lecture)}–${formatLocal(lecture.endsAt, env.schoolTimezone, 'HH:mm')}.`,
      relatedModel: 'OnlineLecture',
      relatedId: lecture._id,
    },
    `LECTURE-CREATE:${lecture._id}`,
  );
  return { ...lecture.toJSON(), meetLinkReady: true };
}

export async function rescheduleLecture(actor, lectureId, { date, startTime, endTime, reason }) {
  const lecture = await OnlineLecture.findById(lectureId).select('+googleEventId');
  if (!lecture) throw new AppError('Lecture not found', 404);
  await assertLectureActorCanManage(actor, lecture);
  const group = await ClassGroup.findById(lecture.classGroup)
    .populate('course', 'semester')
    .populate('sheikh', 'fullName');
  if (!group || !group.isActive || !group.course) throw new AppError('Active class group not found', 404);
  await validateRescheduleAgainstRecurringSchedules(group, { date, startTime, endTime, scheduleId: lecture.schedule });
  const before = { scheduledDate: lecture.scheduledDate, startTime: lecture.startTime, endTime: lecture.endTime, status: lecture.status };

  await lecture.reschedule({ date, startTime, endTime, changedBy: actor._id, reason }); // conflict re-check runs on save
  await syncProvider('updateMeeting', { eventId: lecture.googleEventId, startsAt: lecture.startsAt, endsAt: lecture.endsAt });

  await recordAudit({ action: AuditAction.LECTURE_RESCHEDULED, entityType: AuditEntity.OnlineLecture, entityId: lecture._id, entityLabel: lecture.topic, before, after: { scheduledDate: lecture.scheduledDate, startTime: lecture.startTime, endTime: lecture.endTime, status: lecture.status }, metadata: { reason } });
  await dispatchLectureNotifications(
    lecture.classGroup,
    { title: 'Lecture rescheduled', message: `The online lecture ${lectureLabel(lecture)} assigned to ${group.sheikh?.fullName ?? 'the assigned Sheikh'} was rescheduled.${reason ? ` Reason: ${reason}` : ''}`, relatedModel: 'OnlineLecture', relatedId: lecture._id },
    `LECTURE-RESCHEDULE:${lecture._id}:${lecture.rescheduleHistory.length}`,
  );
  return lecture.toJSON();
}

export async function cancelLecture(actor, lectureId, { reason } = {}) {
  const lecture = await OnlineLecture.findById(lectureId).select('+googleEventId');
  if (!lecture) throw new AppError('Lecture not found', 404);
  await assertLectureActorCanManage(actor, lecture);
  const group = await ClassGroup.findById(lecture.classGroup).populate('sheikh', 'fullName').lean();
  const before = { status: lecture.status };

  await lecture.cancel({ canceledBy: actor._id, reason });
  await syncProvider('cancelMeeting', { eventId: lecture.googleEventId });

  await recordAudit({ action: AuditAction.LECTURE_CANCELED, entityType: AuditEntity.OnlineLecture, entityId: lecture._id, entityLabel: lecture.topic, before, after: { status: lecture.status }, metadata: { reason } });
  await dispatchLectureNotifications(
    lecture.classGroup,
    { title: 'Lecture canceled', message: `The online lecture ${lectureLabel(lecture)} assigned to ${group?.sheikh?.fullName ?? 'the assigned Sheikh'} was canceled.${reason ? ` Reason: ${reason}` : ''}`, relatedModel: 'OnlineLecture', relatedId: lecture._id },
    `LECTURE-CANCEL:${lecture._id}`,
  );
  return lecture.toJSON();
}

// ---- Viewing ------------------------------------------------------------------------------------
export async function listLectures(user, query = {}) {
  const pg = parsePagination(query);
  const groupIds = await resolveGroupIdsFor(user, query.studentId);
  const filter = {};
  if (groupIds) filter.classGroup = { $in: groupIds };
  if (query.classGroupId) filter.classGroup = groupIds ? { $in: groupIds.filter((id) => String(id) === String(query.classGroupId)) } : query.classGroupId;
  if (query.status) filter.status = query.status;
  if (query.search) filter.topic = { $regex: escapeRegex(query.search), $options: 'i' };
  if (query.from || query.to) {
    filter.startsAt = {};
    if (query.from) filter.startsAt.$gte = new Date(query.from);
    if (query.to) filter.startsAt.$lte = new Date(query.to);
  }
  if (toBool(query.upcoming)) {
    const now = new Date();
    const startRange = filter.startsAt ?? {};
    const earliestStart = startRange.$gte && startRange.$gte > now ? startRange.$gte : now;
    delete filter.startsAt;
    delete filter.status;
    filter.$or = [
      {
        status: { $in: [LectureStatus.SCHEDULED, LectureStatus.RESCHEDULED] },
        startsAt: { ...startRange, $gte: earliestStart },
      },
      {
        status: LectureStatus.ONGOING,
        endsAt: { $gte: now },
        ...(Object.keys(startRange).length ? { startsAt: startRange } : {}),
      },
    ];
  }

  const [items, total] = await Promise.all([
    OnlineLecture.find(filter).sort({ startsAt: toBool(query.upcoming) ? 1 : -1 }).skip(pg.skip).limit(pg.limit).populate({ path: 'classGroup', select: 'groupName course sheikh isActive', populate: [{ path: 'course', select: 'title' }, { path: 'sheikh', select: 'fullName' }] }).lean(),
    OnlineLecture.countDocuments(filter),
  ]);
  const now = Date.now();
  const joinableByRole = [UserRole.STUDENT, UserRole.SHEIKH].includes(user.role);
  const visibleItems = items.map((lecture) => ({
    ...lecture,
    joinAvailableAt: joinAvailableAt(lecture.startsAt),
    joinAvailable: Boolean(
      joinableByRole
      && lecture.classGroup?.isActive
      && JOINABLE_STATUSES.includes(lecture.status)
      && now >= new Date(lecture.startsAt).getTime() - env.lectureJoinWindowMinutes * 60_000
      && now <= new Date(lecture.endsAt).getTime(),
    ),
  }));
  return paginated(visibleItems, pg, total); // googleMeetLink is select:false, so it is never in these results
}

export async function getLecture(user, lectureId) {
  const lecture = await OnlineLecture.findById(lectureId).populate({ path: 'classGroup', select: 'groupName course sheikh', populate: [{ path: 'course', select: 'title' }, { path: 'sheikh', select: 'fullName' }] });
  if (!lecture) throw new AppError('Lecture not found', 404);
  const groupIds = await resolveGroupIdsFor(user, undefined).catch(() => []);
  if (groupIds && !groupIds.some((id) => String(id) === String(lecture.classGroup._id))) throw new AppError('You do not have access to this lecture', 403);
  return {
    ...lecture.toJSON(),
    joinAvailableAt: joinAvailableAt(lecture.startsAt),
    joinAvailable: await lecture.verifyAccess(user._id),
  };
}

// ---- FR-22 Protected join (SD-21, UC-24, UC-25) -------------------------------------------------
/** Verifies enrollment/assignment, lecture status and the join window, then releases the link. */
export async function joinLecture(user, lectureId) {
  const lecture = await OnlineLecture.findById(lectureId);
  if (!lecture) throw new AppError('Lecture not found', 404);

  if (!(await lecture.verifyAccess(user._id))) {
    const reason = ![LectureStatus.SCHEDULED, LectureStatus.RESCHEDULED, LectureStatus.ONGOING].includes(lecture.status)
      ? `This lecture is ${lecture.status.toLowerCase()}`
      : Date.now() < lecture.startsAt.getTime() - env.lectureJoinWindowMinutes * 60_000
        ? `The lecture link opens ${env.lectureJoinWindowMinutes} minutes before the start time`
        : Date.now() > lecture.endsAt.getTime()
          ? 'This lecture has ended'
          : 'You are not enrolled in or assigned to this lecture';
    throw new AppError(reason, 403);
  }
  const meetLink = await lecture.accessLink(user._id);
  return { meetLink, topic: lecture.topic, startsAt: lecture.startsAt, endsAt: lecture.endsAt };
}
