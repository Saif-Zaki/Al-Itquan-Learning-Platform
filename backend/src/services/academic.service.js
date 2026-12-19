import mongoose from 'mongoose';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { snapshot } from '../utils/helpers.js';
import { parsePagination, paginated } from '../utils/response.js';
import { formatLocal } from '../utils/time.js';
import {
  AttendanceRecord, OnlineLecture, ClassGroup, CourseAssignment, Enrollment, Evaluation, Course, QuranProgress, RevisionRecord,
  PointsTransaction, Student, User,
} from '../models/index.js';
import { assertStudentAccess } from '../middleware/auth.js';
import { recordAudit } from '../middleware/auditLogger.js';
import { assertCanTeachGroup, listGroupStudents } from './course.service.js';
import { notifyParentsOf, notifyUser } from './notification.service.js';
import { ATTENDANCE_STREAK_MILESTONES, TARGET_POINTS } from '../constants/rules.js';
import {
  AttendanceStatus, AuditAction, AuditEntity, LectureStatus, NotificationType, PointsReason, RevisionStatus, UserRole,
} from '../constants/enums.js';

const nameOf = async (userId) => (await User.findById(userId).select('fullName').lean())?.fullName ?? 'Student';
const dateRange = (field, from, to) => (from || to ? { [field]: { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) } } : {});

async function assertProgressAccess(user, studentId, courseId) {
  await assertStudentAccess(user, studentId);
  if (user.role !== UserRole.SHEIKH || !courseId) return;
  const [assigned, enrolled] = await Promise.all([
    CourseAssignment.isAssigned(user._id, courseId),
    Enrollment.isEnrolledInCourse(studentId, courseId),
  ]);
  if (!assigned || !enrolled) throw new AppError('You are not assigned to this student course', 403);
}

// ---- Points (added feature: PointsTransaction) --------------------------------------------------
/** Awards points idempotently (dedupeKey) and tells the student about the unlocked achievement. */
async function grantPoints({ studentId, points, reason, sourceModel, sourceId, achievementCode, description, dedupeKey, awardedBy }) {
  const txn = await PointsTransaction.award({ student: studentId, points, reason, sourceModel, sourceId, achievementCode, description, dedupeKey, awardedBy });
  if (txn) {
    await notifyUser(studentId, {
      type: NotificationType.ACHIEVEMENT,
      title: 'Achievement unlocked',
      message: `You earned ${points} points: ${description}`,
      relatedModel: 'PointsTransaction',
      relatedId: txn._id,
    });
  }
  return txn;
}

/**
 * Streak = consecutive attended lectures, newest first. PRESENT/LATE extend it, EXCUSED is skipped,
 * ABSENT ends it. Each milestone is awarded once per streak run (keyed by the run's first record).
 */
async function awardAttendanceStreakPoints(studentId) {
  const records = await AttendanceRecord.find({ student: studentId, lectureStartsAt: { $lte: new Date() } })
    .sort({ lectureStartsAt: -1 }).limit(500).select('status').lean();

  const run = [];
  for (const record of records) {
    if (record.status === AttendanceStatus.ABSENT) break;
    if (record.status === AttendanceStatus.EXCUSED) continue;
    run.push(record);
  }
  if (!run.length) return [];

  const anchor = run[run.length - 1]._id;
  const awarded = [];
  for (const milestone of ATTENDANCE_STREAK_MILESTONES) {
    if (run.length < milestone.length) break;
    const txn = await grantPoints({
      studentId,
      points: milestone.points,
      reason: PointsReason.ATTENDANCE_STREAK,
      sourceModel: 'AttendanceRecord',
      sourceId: run[0]._id,
      achievementCode: milestone.code,
      description: `${milestone.length} lectures attended in a row`,
      dedupeKey: `STREAK:${studentId}:${milestone.code}:${anchor}`,
    });
    if (txn) awarded.push(txn);
  }
  return awarded;
}

export async function getPoints(user, studentId) {
  await assertStudentAccess(user, studentId);
  const [student, summary, recent] = await Promise.all([
    Student.findById(studentId).select('fullName pointsBalance').lean(),
    PointsTransaction.summaryFor(studentId),
    PointsTransaction.find({ student: studentId }).sort({ createdAt: -1 }).limit(30).lean(),
  ]);
  if (!student) throw new AppError('Student not found', 404);
  return { student: { _id: student._id, fullName: student.fullName }, balance: student.pointsBalance, ...summary, recent };
}

export async function adjustPoints(admin, { studentId, points, description }) {
  const txn = await PointsTransaction.award({ student: studentId, points, reason: PointsReason.MANUAL_ADJUSTMENT, description, awardedBy: admin._id });
  await recordAudit({ action: AuditAction.POINTS_ADJUSTED, entityType: AuditEntity.PointsTransaction, entityId: txn._id, entityLabel: `${points > 0 ? '+' : ''}${points} points`, after: txn, metadata: { studentId } });
  return txn.toJSON();
}

// ---- FR-16 Attendance (SD-15) -------------------------------------------------------------------
async function loadLectureForTeaching(sheikh, lectureId) {
  const lecture = await OnlineLecture.findById(lectureId);
  if (!lecture) throw new AppError('Lecture not found', 404);
  const group = await ClassGroup.findById(lecture.classGroup).populate('course', 'title');
  await assertCanTeachGroup(sheikh, group);
  if (lecture.status === LectureStatus.CANCELED) throw new AppError('Attendance cannot be recorded for a canceled lecture', 409);
  if (Date.now() < lecture.startsAt.getTime() - env.lectureJoinWindowMinutes * 60_000) throw new AppError('This lecture has not started yet', 409);
  return { lecture, group };
}

async function upsertAttendance(sheikh, { lecture, group }, { studentId, status, remarks }) {
  let record = await AttendanceRecord.findOne({ lecture: lecture._id, student: studentId });
  if (record) {
    if (record.status === status && (remarks === undefined || remarks === record.remarks)) return record;
    const before = snapshot(record);
    record.set({ status, ...(remarks !== undefined ? { remarks } : {}), recordedBy: sheikh._id, recordedAt: new Date() });
    await record.save();
    await recordAudit({ action: AuditAction.ATTENDANCE_CHANGED, entityType: AuditEntity.AttendanceRecord, entityId: record._id, entityLabel: `${await nameOf(studentId)} - ${lecture.topic}`, before, after: record });
  } else {
    record = await AttendanceRecord.create({ lecture: lecture._id, student: studentId, recordedBy: sheikh._id, status, remarks }); // validates enrollment
    await recordAudit({ action: AuditAction.ATTENDANCE_RECORDED, entityType: AuditEntity.AttendanceRecord, entityId: record._id, entityLabel: `${await nameOf(studentId)} - ${lecture.topic}`, after: record });
  }

  // UC-17: automatic ABSENCE notification to the linked Parents (once per record)
  if (status === AttendanceStatus.ABSENT && !record.parentNotifiedAt) {
    const when = formatLocal(lecture.startsAt, env.schoolTimezone);
    await notifyParentsOf(
      studentId,
      {
        type: NotificationType.ABSENCE,
        title: 'Absence recorded',
        message: `${await nameOf(studentId)} was absent from "${lecture.topic}" (${group.course.title}) on ${when}.`,
        relatedModel: 'AttendanceRecord',
        relatedId: record._id,
      },
      { dedupePrefix: `ABSENCE:${record._id}` },
    );
    await AttendanceRecord.updateOne({ _id: record._id }, { $set: { parentNotifiedAt: new Date() } });
  }
  await awardAttendanceStreakPoints(studentId);
  return record;
}

/** entries: [{ studentId, status: PRESENT|ABSENT|LATE|EXCUSED, remarks? }] */
export async function recordAttendance(sheikh, lectureId, entries) {
  const ctx = await loadLectureForTeaching(sheikh, lectureId);
  const results = [];
  for (const entry of entries) results.push(await upsertAttendance(sheikh, ctx, entry));
  return results.map((r) => r.toJSON());
}

export async function getAttendanceSheet(sheikh, lectureId) {
  const lecture = await OnlineLecture.findById(lectureId);
  if (!lecture) throw new AppError('Lecture not found', 404);
  const group = await ClassGroup.findById(lecture.classGroup);
  await assertCanTeachGroup(sheikh, group);

  const [{ students }, records] = await Promise.all([
    listGroupStudents(sheikh, lecture.classGroup),
    AttendanceRecord.find({ lecture: lectureId }).lean(),
  ]);
  const byStudent = new Map(records.map((r) => [String(r.student), r]));
  return {
    lecture: lecture.toJSON(),
    students: students.map((s) => ({ student: s, attendance: byStudent.get(String(s._id)) ?? null })),
  };
}

/** FR-17 / SD-16 */
export async function listAttendance(user, { studentId, from, to, status, ...query }) {
  await assertStudentAccess(user, studentId);
  const pg = parsePagination(query);
  const filter = { student: studentId, ...dateRange('lectureStartsAt', from, to) };
  if (status) filter.status = status;

  const [items, total, counts] = await Promise.all([
    AttendanceRecord.find(filter).sort({ lectureStartsAt: -1 }).skip(pg.skip).limit(pg.limit)
      .populate({ path: 'lecture', select: 'topic startsAt classGroup', populate: { path: 'classGroup', select: 'groupName' } }).lean(),
    AttendanceRecord.countDocuments(filter),
    AttendanceRecord.aggregate([{ $match: { student: new mongoose.Types.ObjectId(String(studentId)), ...dateRange('lectureStartsAt', from, to) } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const summary = Object.fromEntries(Object.values(AttendanceStatus).map((s) => [s, 0]));
  for (const row of counts) summary[row._id] = row.count;
  return { ...paginated(items, pg, total), summary };
}

// ---- FR-18 / FR-19 Evaluations (SD-17, SD-18) ---------------------------------------------------
export async function recordEvaluation(sheikh, data) {
  await assertStudentAccess(sheikh, data.studentId);
  const evaluation = await Evaluation.create({
    student: data.studentId,
    sheikh: sheikh._id,
    course: data.courseId,
    title: data.title,
    evaluationType: data.evaluationType,
    score: data.score,
    maxScore: data.maxScore ?? 100,
    feedback: data.feedback,
    evaluationDate: data.evaluationDate,
  }); // validateScore(): range, enrollment and assignment are checked by the model

  const [course, studentName] = await Promise.all([Course.findById(data.courseId).select('title').lean(), nameOf(data.studentId)]);
  await notifyParentsOf(
    data.studentId,
    {
      type: NotificationType.EVALUATION,
      title: 'New academic evaluation',
      message: `${studentName} received ${evaluation.score}/${evaluation.maxScore} in ${course?.title ?? 'a course'}${evaluation.title ? ` (${evaluation.title})` : ''}.${evaluation.feedback ? ` Feedback: ${evaluation.feedback}` : ''}`,
      relatedModel: 'Evaluation',
      relatedId: evaluation._id,
    },
    { dedupePrefix: `EVAL:${evaluation._id}` },
  );
  await Evaluation.updateOne({ _id: evaluation._id }, { $set: { parentNotifiedAt: new Date() } });
  await recordAudit({ action: AuditAction.GRADE_CREATED, entityType: AuditEntity.Evaluation, entityId: evaluation._id, entityLabel: `${studentName} - ${course?.title}`, after: evaluation });
  return evaluation.toJSON();
}

async function loadEvaluationForEdit(user, evaluationId) {
  const evaluation = await Evaluation.findById(evaluationId);
  if (!evaluation) throw new AppError('Evaluation not found', 404);
  if (user.role !== UserRole.ADMIN && String(evaluation.sheikh) !== String(user._id)) throw new AppError('You can only change evaluations you recorded', 403);
  return evaluation;
}

/** Grade change: always written to the AuditLog with before/after. */
export async function updateEvaluation(user, evaluationId, data) {
  const evaluation = await loadEvaluationForEdit(user, evaluationId);
  const before = snapshot(evaluation);
  evaluation.set(Object.fromEntries(['title', 'evaluationType', 'score', 'maxScore', 'feedback', 'evaluationDate'].filter((k) => data[k] !== undefined).map((k) => [k, data[k]])));
  await evaluation.save();

  const [studentName, course] = await Promise.all([
    nameOf(evaluation.student),
    Course.findById(evaluation.course).select('title').lean(),
  ]);
  await recordAudit({ action: AuditAction.GRADE_CHANGED, entityType: AuditEntity.Evaluation, entityId: evaluation._id, entityLabel: `${studentName} - evaluation`, before, after: evaluation });
  const sameValue = (a, b) => (a instanceof Date || b instanceof Date
    ? new Date(a ?? 0).getTime() === new Date(b ?? 0).getTime()
    : a === b);
  const changed = ['title', 'evaluationType', 'score', 'maxScore', 'feedback', 'evaluationDate']
    .some((field) => !sameValue(before[field], evaluation[field]));
  if (changed) {
    await notifyParentsOf(
      evaluation.student,
      {
        type: NotificationType.EVALUATION,
        title: 'Evaluation updated',
        message: `${studentName}'s evaluation${course?.title ? ` in ${course.title}` : ''} was updated to ${evaluation.score}/${evaluation.maxScore}.${evaluation.feedback ? ` Feedback: ${evaluation.feedback}` : ''}`,
        relatedModel: 'Evaluation',
        relatedId: evaluation._id,
      },
      { dedupePrefix: `EVAL:${evaluation._id}:${evaluation.updatedAt.getTime()}` },
    );
  }
  return evaluation.toJSON();
}

export async function deleteEvaluation(user, evaluationId) {
  const evaluation = await loadEvaluationForEdit(user, evaluationId);
  const before = snapshot(evaluation);
  await evaluation.deleteOne();
  await recordAudit({ action: AuditAction.GRADE_DELETED, entityType: AuditEntity.Evaluation, entityId: before._id, entityLabel: `${await nameOf(before.student)} - evaluation`, before });
  return { deleted: true };
}

export async function listEvaluations(user, { studentId, courseId, from, to, ...query }) {
  await assertStudentAccess(user, studentId);
  const pg = parsePagination(query);
  const filter = { student: studentId, ...dateRange('evaluationDate', from, to) };
  if (courseId) filter.course = courseId;
  const [items, total] = await Promise.all([
    Evaluation.find(filter).sort({ evaluationDate: -1 }).skip(pg.skip).limit(pg.limit).populate('course', 'title').populate('sheikh', 'fullName'),
    Evaluation.countDocuments(filter),
  ]);
  return paginated(items.map((e) => e.toJSON()), pg, total);
}

// ---- FR-18 / FR-19 Quran memorization progress --------------------------------------------------
const PROGRESS_FIELDS = ['surahNumber', 'fromAyah', 'toAyah', 'completedJuzCount', 'tajweedRating', 'notes', 'targetMet'];

async function awardMemorizationTarget(progress) {
  if (!progress.targetMet) return null;
  return grantPoints({
    studentId: progress.student,
    points: TARGET_POINTS.MEMORIZATION_TARGET,
    reason: PointsReason.MEMORIZATION_TARGET,
    sourceModel: 'QuranProgress',
    sourceId: progress._id,
    achievementCode: 'MEMORIZATION_TARGET',
    description: `Memorization target completed (${progress.currentSurah} ${progress.fromAyah}-${progress.toAyah})`,
    dedupeKey: `MEM:${progress._id}`,
  });
}

/** Adds a new progress entry (history is kept; the newest entry is the current progress). */
export async function updateQuranProgress(user, data) {
  await assertProgressAccess(user, data.studentId, data.courseId);
  const progress = await QuranProgress.create({
    student: data.studentId,
    recordedBy: user._id,
    course: data.courseId,
    ...Object.fromEntries(PROGRESS_FIELDS.filter((k) => data[k] !== undefined).map((k) => [k, data[k]])),
  });
  await recordAudit({ action: AuditAction.QURAN_PROGRESS_CHANGED, entityType: AuditEntity.QuranProgress, entityId: progress._id, entityLabel: `${await nameOf(data.studentId)} - ${progress.currentSurah} ${progress.fromAyah}-${progress.toAyah}`, after: progress });
  await awardMemorizationTarget(progress);
  return progress.toJSON();
}

/** Corrects an existing entry. */
export async function correctQuranProgress(user, progressId, data) {
  const progress = await QuranProgress.findById(progressId);
  if (!progress) throw new AppError('Progress entry not found', 404);
  await assertProgressAccess(user, progress.student, progress.course);
  const before = snapshot(progress);
  progress.set(Object.fromEntries(PROGRESS_FIELDS.filter((k) => data[k] !== undefined).map((k) => [k, data[k]])));
  await progress.save();
  await recordAudit({ action: AuditAction.QURAN_PROGRESS_CHANGED, entityType: AuditEntity.QuranProgress, entityId: progress._id, before, after: progress });
  await awardMemorizationTarget(progress);
  return progress.toJSON();
}

/** FR-19: current progress (completed / remaining Juz) plus history. */
export async function getQuranProgress(user, studentId, query = {}) {
  await assertStudentAccess(user, studentId);
  const pg = parsePagination(query, { defaultLimit: 20 });
  const [current, history, total] = await Promise.all([
    QuranProgress.latestFor(studentId),
    QuranProgress.find({ student: studentId }).sort({ updatedAt: -1 }).skip(pg.skip).limit(pg.limit),
    QuranProgress.countDocuments({ student: studentId }),
  ]);
  return { current: current?.toJSON() ?? null, history: paginated(history.map((h) => h.toJSON()), pg, total) };
}

// ---- Quran revision (added feature: RevisionRecord) ---------------------------------------------
/** True when [from, to] of the surah lies inside the union of the student's recorded memorization ranges. */
async function isMemorized(studentId, surahNumber, from, to) {
  const entries = await QuranProgress.find({ student: studentId, surahNumber }).select('fromAyah toAyah').sort({ fromAyah: 1 }).lean();
  const merged = [];
  for (const { fromAyah, toAyah } of entries) {
    const last = merged[merged.length - 1];
    if (last && fromAyah <= last.to + 1) last.to = Math.max(last.to, toAyah);
    else merged.push({ from: fromAyah, to: toAyah });
  }
  return merged.some((m) => m.from <= from && m.to >= to);
}

export async function planRevision(user, data) {
  let responsibleSheikhId = user._id;
  if (user.role === UserRole.ADMIN) {
    if (!data.courseId) throw new AppError('Select the enrolled course for this revision', 400);
    const enrollment = await Enrollment.findOne({
      student: data.studentId,
      course: data.courseId,
      status: 'ACTIVE',
    }).populate('classGroup', 'sheikh').lean();
    if (!enrollment) throw new AppError('The Student is not actively enrolled in this course', 422);
    responsibleSheikhId = enrollment.classGroup?.sheikh;
    if (!responsibleSheikhId || !(await CourseAssignment.isAssigned(responsibleSheikhId, data.courseId))) {
      throw new AppError('Assign a Sheikh to this Student class group before planning a revision', 422);
    }
  } else {
    await assertProgressAccess(user, data.studentId, data.courseId);
  }
  if (!(await isMemorized(data.studentId, data.surahNumber, data.fromAyah, data.toAyah))) {
    throw new AppError('Only previously memorized portions can be revised. Record the memorization progress first.', 422);
  }
  const revision = await RevisionRecord.create({
    student: data.studentId,
    sheikh: responsibleSheikhId,
    course: data.courseId,
    surahNumber: data.surahNumber,
    fromAyah: data.fromAyah,
    toAyah: data.toAyah,
    revisionType: data.revisionType,
    dueDate: data.dueDate,
    notes: data.notes,
  });
  await notifyUser(data.studentId, {
    type: NotificationType.REVISION_DUE,
    title: 'New revision assigned',
    message: `Revise ${revision.surahName} ${revision.fromAyah}-${revision.toAyah} by ${formatLocal(revision.dueDate, env.schoolTimezone, 'dd LLL yyyy')}.`,
    relatedModel: 'RevisionRecord',
    relatedId: revision._id,
  });
  await recordAudit({ action: AuditAction.REVISION_CHANGED, entityType: AuditEntity.RevisionRecord, entityId: revision._id, entityLabel: `${revision.surahName} ${revision.fromAyah}-${revision.toAyah}`, after: revision });
  return revision.toJSON();
}

export async function updateRevision(user, revisionId, data) {
  const revision = await RevisionRecord.findById(revisionId);
  if (!revision) throw new AppError('Revision not found', 404);
  await assertProgressAccess(user, revision.student, revision.course);
  if (revision.status === RevisionStatus.COMPLETED) throw new AppError('Completed revisions cannot be changed', 409);

  const before = snapshot(revision);
  const next = Object.fromEntries(
    ['surahNumber', 'fromAyah', 'toAyah', 'revisionType', 'dueDate', 'notes']
      .filter((field) => data[field] !== undefined)
      .map((field) => [field, data[field]]),
  );
  const surahNumber = next.surahNumber ?? revision.surahNumber;
  const fromAyah = next.fromAyah ?? revision.fromAyah;
  const toAyah = next.toAyah ?? revision.toAyah;
  if (!(await isMemorized(revision.student, surahNumber, fromAyah, toAyah))) {
    throw new AppError('Only previously memorized portions can be revised. Record the memorization progress first.', 422);
  }
  revision.set(next);
  if (revision.status === RevisionStatus.MISSED && revision.dueDate > new Date()) revision.status = RevisionStatus.PLANNED;
  await revision.save();

  await notifyUser(revision.student, {
    type: NotificationType.REVISION_DUE,
    title: 'Revision plan updated',
    message: `Your revision of ${revision.surahName} ${revision.fromAyah}-${revision.toAyah} is due ${formatLocal(revision.dueDate, env.schoolTimezone, 'dd LLL yyyy')}.`,
    relatedModel: 'RevisionRecord',
    relatedId: revision._id,
  });
  await recordAudit({ action: AuditAction.REVISION_CHANGED, entityType: AuditEntity.RevisionRecord, entityId: revision._id, before, after: revision });
  return revision.toJSON();
}

export async function completeRevision(user, revisionId, { quality, mistakesCount, tajweedRating, notes }) {
  const revision = await RevisionRecord.findById(revisionId);
  if (!revision) throw new AppError('Revision not found', 404);
  await assertProgressAccess(user, revision.student, revision.course);
  const before = snapshot(revision);

  await revision.complete({ quality, mistakesCount, tajweedRating, notes });
  await recordAudit({ action: AuditAction.REVISION_CHANGED, entityType: AuditEntity.RevisionRecord, entityId: revision._id, before, after: revision });

  if (revision.targetMet) {
    await grantPoints({
      studentId: revision.student,
      points: TARGET_POINTS.REVISION_TARGET,
      reason: PointsReason.REVISION_TARGET,
      sourceModel: 'RevisionRecord',
      sourceId: revision._id,
      achievementCode: 'REVISION_TARGET',
      description: `Revision completed on time (${revision.surahName} ${revision.fromAyah}-${revision.toAyah})`,
      dedupeKey: `REV:${revision._id}`,
    });
  }
  return revision.toJSON();
}

export async function listRevisions(user, { studentId, status, from, to, ...query }) {
  await assertStudentAccess(user, studentId);
  const pg = parsePagination(query);
  const filter = { student: studentId, ...dateRange('dueDate', from, to) };
  if (status) filter.status = status;
  const [items, total] = await Promise.all([
    RevisionRecord.find(filter)
      .sort({ dueDate: -1 })
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('sheikh', 'fullName')
      .populate('course', 'title'),
    RevisionRecord.countDocuments(filter),
  ]);
  return paginated(items.map((r) => r.toJSON()), pg, total);
}

/** Daily maintenance (called by the Timer job): flag overdue revisions and remind students of the ones due today. */
export async function runRevisionMaintenance(now = new Date()) {
  const overdue = await RevisionRecord.markOverdue(now);
  const due = await RevisionRecord.find({ status: RevisionStatus.PLANNED, dueDate: { $lte: new Date(now.getTime() + 24 * 3600_000) }, dueNotifiedAt: { $exists: false } }).limit(1000);
  let reminded = 0;
  for (const revision of due) {
    const notice = await notifyUser(
      revision.student,
      {
        type: NotificationType.REVISION_DUE,
        title: 'Revision due soon',
        message: `Your revision of ${revision.surahName} ${revision.fromAyah}-${revision.toAyah} is due ${formatLocal(revision.dueDate, env.schoolTimezone, 'dd LLL yyyy')}.`,
        relatedModel: 'RevisionRecord',
        relatedId: revision._id,
        dedupeKey: `REVISION-DUE:${revision._id}`,
      },
    );
    await RevisionRecord.updateOne({ _id: revision._id }, { $set: { dueNotifiedAt: now } });
    if (notice) reminded += 1;
  }
  return { markedMissed: overdue.modifiedCount, reminded };
}
