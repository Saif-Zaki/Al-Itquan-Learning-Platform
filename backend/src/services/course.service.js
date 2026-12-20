import AppError from '../utils/AppError.js';
import { escapeRegex, snapshot, toBool } from '../utils/helpers.js';
import { parsePagination, paginated } from '../utils/response.js';
import { withTransaction } from '../utils/transaction.js';
import { Course, ClassGroup, CourseAssignment, Enrollment, Schedule, Sheikh, Student, ParentChildLink } from '../models/index.js';
import { recordAudit } from '../middleware/auditLogger.js';
import { notifyUser } from './notification.service.js';
import { AuditAction, AuditEntity, CourseCategory, EnrollmentStatus, NotificationType, UserRole } from '../constants/enums.js';

/** Admin passes; a Sheikh must teach the group or be assigned to its course. Used by lecture/attendance flows. */
export async function assertCanTeachGroup(user, group) {
  if (user.role === UserRole.ADMIN) return;
  const teaches = group.sheikh && String(group.sheikh) === String(user._id);
  if (teaches || (await CourseAssignment.isAssigned(user._id, group.course))) return;
  throw new AppError('You are not assigned to this class group', 403);
}

// ---- FR-07 Courses ------------------------------------------------------------------------------
/**
 * SD-06: creates a course and its class groups (1..*). If no groups are supplied one default group
 * holding the full capacity is created. The sum of group capacities may not exceed totalCapacity.
 */
export async function createCourse(admin, data) {
  const groups = data.groups?.length ? data.groups : [{ groupName: 'Group A', maxStudents: data.totalCapacity }];
  const seats = groups.reduce((sum, g) => sum + Number(g.maxStudents), 0);
  if (seats > data.totalCapacity) throw new AppError('Invalid capacity: class capacities exceed the course total capacity', 400);

  const course = await Course.create({
    title: data.title,
    description: data.description,
    category: data.category ?? CourseCategory.QURAN_MEMORIZATION,
    totalCapacity: data.totalCapacity,
    semester: data.semester,
    ...(data.branch ? { branch: data.branch } : {}),
    createdBy: admin._id,
  });

  try {
    for (const g of groups) await ClassGroup.create({ course: course._id, groupName: g.groupName, maxStudents: g.maxStudents });
  } catch (err) {
    await course.deleteOne(); // roll back the partially created course (cascades created groups)
    throw err;
  }

  await recordAudit({ action: AuditAction.COURSE_CREATED, entityType: AuditEntity.Course, entityId: course._id, entityLabel: `${course.title} (${course.semester})`, after: course });
  return getCourseDetails(admin, course._id);
}

export async function updateCourse(admin, courseId, data) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError('Course not found', 404);
  const before = snapshot(course);
  const updates = Object.fromEntries(['title', 'description', 'category', 'semester', 'totalCapacity', 'isActive', 'branch'].filter((k) => data[k] !== undefined).map((k) => [k, data[k]]));
  if (updates.branch === null) { course.branch = undefined; delete updates.branch; }
  course.set(updates);
  await course.save(); // Course.pre('validate') rejects a capacity below the seats already allocated

  await recordAudit({ action: AuditAction.COURSE_UPDATED, entityType: AuditEntity.Course, entityId: course._id, entityLabel: course.title, before, after: course });
  return course.toJSON();
}

export async function deleteCourse(admin, courseId) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError('Course not found', 404);
  if (await Enrollment.exists({ course: course._id, status: EnrollmentStatus.ACTIVE })) {
    throw new AppError('This course has enrolled students. Deactivate it instead of deleting it.', 409);
  }
  const before = snapshot(course);
  await course.deleteOne();
  await recordAudit({ action: AuditAction.COURSE_DELETED, entityType: AuditEntity.Course, entityId: before._id, entityLabel: before.title, before });
  return { deleted: true };
}

async function attachCourseDetails(courses, { forAdminOrSheikh, studentId }) {
  const ids = courses.map((c) => c._id);
  const [groups, assignments, enrollments] = await Promise.all([
    ClassGroup.find({ course: { $in: ids } }).select('course groupName maxStudents currentEnrolled sheikh isActive').populate('sheikh', 'fullName qualification specialization ijazahDetails').lean(),
    CourseAssignment.find({ course: { $in: ids }, isActive: true }).populate('sheikh', 'fullName qualification specialization ijazahDetails').lean(),
    studentId ? Enrollment.find({ student: studentId, course: { $in: ids }, status: EnrollmentStatus.ACTIVE }).select('course classGroup').lean() : [],
  ]);
  const myGroupByCourse = new Map(enrollments.map((e) => [String(e.course), String(e.classGroup)]));

  return courses.map((course) => {
    const courseGroups = groups.filter((g) => String(g.course) === String(course._id));
    const base = {
      ...course,
      assignedSheikhs: assignments.filter((a) => String(a.course) === String(course._id)).map((a) => a.sheikh),
    };
    if (forAdminOrSheikh) return { ...base, groups: courseGroups };
    const mine = courseGroups.find((g) => String(g._id) === myGroupByCourse.get(String(course._id)));
    return {
      ...base,
      myGroup: mine
        ? {
            _id: mine._id,
            groupName: mine.groupName,
            sheikh: mine.sheikh ? { _id: mine.sheikh._id, fullName: mine.sheikh.fullName } : null,
          }
        : null,
    };
  });
}

/** FR-10 / SD-09: Admin all courses; Sheikh assigned courses; Student enrolled courses; Parent a linked child's courses. */
export async function listCourses(user, query = {}) {
  const pg = parsePagination(query);
  const filter = {};
  if (query.semester) filter.semester = query.semester;
  if (query.category) filter.category = query.category;
  if (query.branch) filter.branch = query.branch;
  const active = toBool(query.isActive);
  if (active !== undefined) filter.isActive = active;
  if (query.search) filter.title = { $regex: escapeRegex(query.search), $options: 'i' };

  let studentId = null;
  switch (user.role) {
    case UserRole.ADMIN:
      break;
    case UserRole.SHEIKH:
      filter._id = { $in: await CourseAssignment.courseIdsForSheikh(user._id) };
      break;
    case UserRole.STUDENT:
      studentId = user._id;
      break;
    case UserRole.PARENT:
      if (!query.studentId) throw new AppError('studentId is required', 400);
      if (!(await ParentChildLink.isLinked(user._id, query.studentId))) throw new AppError('This student is not linked to your account', 403);
      studentId = query.studentId;
      break;
    default:
      throw new AppError('Forbidden', 403);
  }
  if (studentId) filter._id = { $in: await Enrollment.distinct('course', { student: studentId, status: EnrollmentStatus.ACTIVE }) };

  const [courses, total] = await Promise.all([
    Course.find(filter).populate('branch', 'name code').sort({ semester: -1, title: 1 }).skip(pg.skip).limit(pg.limit).lean(),
    Course.countDocuments(filter),
  ]);
  const items = await attachCourseDetails(courses, { forAdminOrSheikh: !studentId, studentId });

  const result = paginated(items, pg, total);
  if (studentId) {
    const student = await Student.findById(studentId).select('currentSemester').lean();
    result.currentSemester = student?.currentSemester ?? null; // FR-10: the student's academic semester
  }
  return result;
}

export async function getCourseDetails(user, courseId) {
  const course = await Course.findById(courseId).lean();
  if (!course) throw new AppError('Course not found', 404);

  if (user.role === UserRole.SHEIKH && !(await CourseAssignment.isAssigned(user._id, courseId))) throw new AppError('You are not assigned to this course', 403);
  if (user.role === UserRole.STUDENT && !(await Enrollment.isEnrolledInCourse(user._id, courseId))) throw new AppError('You are not enrolled in this course', 403);
  if (user.role === UserRole.PARENT) throw new AppError('Forbidden', 403);

  const [detail] = await attachCourseDetails([course], { forAdminOrSheikh: user.role !== UserRole.STUDENT, studentId: user.role === UserRole.STUDENT ? user._id : null });
  return detail;
}

// ---- Class groups & capacity (SD-06) ------------------------------------------------------------
export async function createGroup(admin, courseId, data) {
  const course = await Course.findById(courseId);
  if (!course) throw new AppError('Course not found', 404);
  if (!(await course.validateCapacity(data.maxStudents))) throw new AppError('Invalid capacity: class capacities exceed the course total capacity', 400);
  const group = await ClassGroup.create({ course: course._id, groupName: data.groupName, maxStudents: data.maxStudents });
  await recordAudit({ action: AuditAction.COURSE_UPDATED, entityType: AuditEntity.ClassGroup, entityId: group._id, entityLabel: `${course.title} / ${group.groupName}`, after: group, metadata: { change: 'group created' } });
  return group.toJSON();
}

export async function updateGroup(admin, groupId, data) {
  const group = await ClassGroup.findById(groupId);
  if (!group) throw new AppError('Class group not found', 404);
  const before = snapshot(group);
  group.set(Object.fromEntries(['groupName', 'maxStudents', 'isActive'].filter((k) => data[k] !== undefined).map((k) => [k, data[k]])));
  if (data.sheikhId !== undefined) {
    if (data.sheikhId) {
      const [sheikh, course] = await Promise.all([
        Sheikh.findOne({ _id: data.sheikhId, isActive: true }),
        Course.findById(group.course),
      ]);
      if (!sheikh) throw new AppError('Active Sheikh not found', 404);
      if (!course) throw new AppError('Course not found', 404);
      assertQualified(sheikh, course);

      const ownSchedules = await Schedule.find({ classGroup: group._id }).lean();
      if (ownSchedules.length) {
        const ownGroupIds = await ClassGroup.find({ sheikh: sheikh._id, _id: { $ne: group._id } }).distinct('_id');
        if (ownGroupIds.length) {
          for (const ownSchedule of ownSchedules) {
            const clashes = await Schedule.find({
              classGroup: { $in: ownGroupIds },
              semester: ownSchedule.semester,
              dayOfWeek: ownSchedule.dayOfWeek,
              startTime: { $lt: ownSchedule.endTime },
              endTime: { $gt: ownSchedule.startTime },
            }).lean();
            if (clashes.length) throw new AppError('Sheikh has a scheduling conflict with this class group', 409, { clashes });
          }
        }
      }
    }
    group.sheikh = data.sheikhId || undefined; // ClassGroup pre-validate confirms course assignment
  }
  await group.save();
  await recordAudit({ action: AuditAction.COURSE_UPDATED, entityType: AuditEntity.ClassGroup, entityId: group._id, entityLabel: group.groupName, before, after: group });
  return group.toJSON();
}

export async function deleteGroup(admin, groupId) {
  const group = await ClassGroup.findById(groupId);
  if (!group) throw new AppError('Class group not found', 404);
  if (group.currentEnrolled > 0) throw new AppError('This class has enrolled students', 409);
  if ((await ClassGroup.countDocuments({ course: group.course })) <= 1) throw new AppError('A course must keep at least one class group', 409);
  const before = snapshot(group);
  await group.deleteOne();
  await recordAudit({ action: AuditAction.COURSE_UPDATED, entityType: AuditEntity.ClassGroup, entityId: before._id, entityLabel: before.groupName, before, metadata: { change: 'group deleted' } });
  return { deleted: true };
}

// ---- FR-08 Sheikh assignment (SD-07) ------------------------------------------------------------
/** Qualification rules: qualification + specialization required; Quran memorization also requires ijazah details. */
const assertQualified = (sheikh, course) => {
  const missing = [];
  if (!sheikh.qualification?.trim()) missing.push('qualification');
  if (!sheikh.specialization?.trim()) missing.push('specialization');
  if (course.category === CourseCategory.QURAN_MEMORIZATION && !sheikh.ijazahDetails?.trim()) missing.push('ijazah details');
  if (missing.length) throw new AppError(`Sheikh does not meet the course requirements (missing: ${missing.join(', ')})`, 422);
};

/**
 * Assigns a Sheikh to a course, makes them the teacher of the given groups (default: every group of the
 * course without a teacher) and sends the automatic ASSIGNMENT notification.
 */
export async function assignSheikh(admin, { sheikhId, courseId, groupIds }) {
  const [sheikh, course] = await Promise.all([Sheikh.findOne({ _id: sheikhId, isActive: true }), Course.findById(courseId)]);
  if (!sheikh) throw new AppError('Active Sheikh not found', 404);
  if (!course) throw new AppError('Course not found', 404);
  assertQualified(sheikh, course);

  const targetGroups = await ClassGroup.find(
    groupIds?.length ? { course: course._id, _id: { $in: groupIds } } : { course: course._id, $or: [{ sheikh: { $exists: false } }, { sheikh: null }] },
  ).select('_id').lean();
  if (!targetGroups.length) throw new AppError('No eligible class groups found for this assignment', 409);

  const targetIds = targetGroups.map((g) => g._id);
  const targetSchedules = await Schedule.find({ classGroup: { $in: targetIds } }).lean();
  for (const targetSchedule of targetSchedules) {
    const ownGroups = await ClassGroup.find({ sheikh: sheikh._id, _id: { $nin: targetIds } }).select('_id').lean();
    const ownGroupIds = ownGroups.map((g) => g._id);
    if (ownGroupIds.length) {
      const clashes = await Schedule.find({
        classGroup: { $in: ownGroupIds },
        semester: targetSchedule.semester,
        dayOfWeek: targetSchedule.dayOfWeek,
        startTime: { $lt: targetSchedule.endTime },
        endTime: { $gt: targetSchedule.startTime },
      }).lean();
      if (clashes.length) throw new AppError('Sheikh has a scheduling conflict with this assignment', 409, { clashes });
    }
  }

  let assignment = await CourseAssignment.findOne({ course: course._id, sheikh: sheikh._id });
  if (assignment?.isActive) throw new AppError('Sheikh is already assigned to this course', 409);
  if (assignment) {
    assignment.isActive = true;
    assignment.assignedBy = admin._id;
    assignment.assignedAt = new Date();
    await assignment.save();
  } else {
    assignment = await CourseAssignment.create({ course: course._id, sheikh: sheikh._id, assignedBy: admin._id });
  }

  const groupFilter = groupIds?.length ? { course: course._id, _id: { $in: groupIds } } : { course: course._id, $or: [{ sheikh: { $exists: false } }, { sheikh: null }] };
  await ClassGroup.updateMany(groupFilter, { $set: { sheikh: sheikh._id } });

  await notifyUser(sheikh._id, {
    type: NotificationType.ASSIGNMENT,
    title: 'New course assignment',
    message: `You have been assigned to teach "${course.title}" (${course.semester}).`,
    relatedModel: 'CourseAssignment',
    relatedId: assignment._id,
  });
  await recordAudit({ action: AuditAction.SHEIKH_ASSIGNED, entityType: AuditEntity.CourseAssignment, entityId: assignment._id, entityLabel: `${sheikh.fullName} -> ${course.title}`, after: assignment });
  return assignment.toJSON();
}

export async function unassignSheikh(admin, courseId, sheikhId) {
  const assignment = await CourseAssignment.findOne({ course: courseId, sheikh: sheikhId, isActive: true });
  if (!assignment) throw new AppError('Assignment not found', 404);
  const before = snapshot(assignment);
  assignment.isActive = false;
  await assignment.save();
  await ClassGroup.updateMany({ course: courseId, sheikh: sheikhId }, { $unset: { sheikh: 1 } });
  await recordAudit({ action: AuditAction.SHEIKH_UNASSIGNED, entityType: AuditEntity.CourseAssignment, entityId: assignment._id, before, after: assignment });
  return { unassigned: true };
}

// ---- FR-09 Enrollment (SD-08) -------------------------------------------------------------------
export async function enrollStudent(admin, { studentId, classGroupId }) {
  const group = await ClassGroup.findById(classGroupId);
  if (!group || !group.isActive) throw new AppError('Active class group not found', 404);
  const [course, student] = await Promise.all([Course.findById(group.course), Student.findOne({ _id: studentId, isActive: true })]);
  if (!student) throw new AppError('Active student not found', 404);
  if (!course?.isActive) throw new AppError('Course is not active', 409);

  if (await Enrollment.isEnrolledInCourse(student._id, course._id)) throw new AppError('Student is already enrolled in this course', 409);
  if (!group.hasAvailableSeat() || !(await course.checkAvailability())) throw new AppError('No available seats in this class or course', 409);

  const clashes = await Schedule.findConflictsForStudent(student._id, group._id);
  if (clashes.length) throw new AppError("Schedule conflict: the class overlaps with the student's existing schedule", 409, { clashes });

  const enrollment = await withTransaction(async (session) => {
    const opts = session ? { session } : {};
    const reserved = await ClassGroup.reserveSeat(group._id, opts); // atomic currentEnrolled++
    if (!reserved) throw new AppError('No available seats in this class', 409);
    const [created] = await Enrollment.create([{ student: student._id, classGroup: group._id, course: course._id, enrolledBy: admin._id }], opts);
    return created;
  });

  await recordAudit({ action: AuditAction.STUDENT_ENROLLED, entityType: AuditEntity.Enrollment, entityId: enrollment._id, entityLabel: `${student.fullName} -> ${course.title} / ${group.groupName}`, after: enrollment });
  return enrollment.toJSON();
}

export async function moveStudent(admin, enrollmentId, classGroupId) {
  const enrollment = await Enrollment.findOne({ _id: enrollmentId, status: EnrollmentStatus.ACTIVE }).populate('student', 'fullName');
  if (!enrollment) throw new AppError('Active enrollment not found', 404);
  const target = await ClassGroup.findById(classGroupId);
  if (!target || !target.isActive) throw new AppError('Active class group not found', 404);
  if (String(target._id) === String(enrollment.classGroup)) throw new AppError('Student is already in this class group', 409);

  const [targetCourse, sourceCourse] = await Promise.all([
    Course.findById(target.course),
    Course.findById(enrollment.course),
  ]);
  if (!targetCourse?.isActive) throw new AppError('Target course is not active', 409);
  if (String(target.course) !== String(enrollment.course)) {
    throw new AppError('Use enrollment for assigning a student to a different course', 409);
  }
  if (!target.hasAvailableSeat()) throw new AppError('No available seats in the target class', 409);

  const clashes = (await Schedule.findConflictsForStudent(enrollment.student._id, target._id))
    .filter((schedule) => String(schedule.classGroup) !== String(enrollment.classGroup));
  if (clashes.length) throw new AppError("Schedule conflict: the target class overlaps with the student's existing schedule", 409, { clashes });

  const moved = await withTransaction(async (session) => {
    const opts = session ? { session } : {};
    const reserved = await ClassGroup.reserveSeat(target._id, opts);
    if (!reserved) throw new AppError('No available seats in the target class', 409);
    enrollment.status = EnrollmentStatus.DROPPED;
    enrollment.endedAt = new Date();
    await enrollment.save(opts);
    await ClassGroup.releaseSeat(enrollment.classGroup, opts);
    const [created] = await Enrollment.create([{
      student: enrollment.student._id,
      classGroup: target._id,
      course: targetCourse._id,
      enrolledBy: admin._id,
    }], opts);
    return created;
  });

  await recordAudit({
    action: AuditAction.STUDENT_MOVED,
    entityType: AuditEntity.Enrollment,
    entityId: moved._id,
    entityLabel: `${enrollment.student.fullName}: moved to ${sourceCourse?.title ?? 'course'} / ${target.groupName}`,
    before: { classGroup: enrollment.classGroup, status: EnrollmentStatus.ACTIVE },
    after: moved,
  });
  return moved.toJSON();
}

export async function unenrollStudent(admin, enrollmentId) {
  const enrollment = await Enrollment.findOne({ _id: enrollmentId, status: EnrollmentStatus.ACTIVE });
  if (!enrollment) throw new AppError('Active enrollment not found', 404);
  const before = snapshot(enrollment);

  await withTransaction(async (session) => {
    const opts = session ? { session } : {};
    enrollment.status = EnrollmentStatus.DROPPED;
    await enrollment.save(opts);
    await ClassGroup.releaseSeat(enrollment.classGroup, opts);
  });

  await recordAudit({ action: AuditAction.STUDENT_UNENROLLED, entityType: AuditEntity.Enrollment, entityId: enrollment._id, before, after: enrollment });
  return enrollment.toJSON();
}

// ---- FR-11 Student roster (SD-10) ---------------------------------------------------------------
export async function listGroupStudents(user, classGroupId) {
  const group = await ClassGroup.findById(classGroupId).populate('course', 'title semester').lean();
  if (!group) throw new AppError('Class group not found', 404);
  await assertCanTeachGroup(user, { sheikh: group.sheikh, course: group.course._id });

  const enrollments = await Enrollment.find({ classGroup: classGroupId, status: EnrollmentStatus.ACTIVE })
    .populate('student', 'fullName email phone currentSemester memorizationLevel')
    .sort({ enrolledAt: 1 })
    .lean();
  return {
    classGroup: { _id: group._id, groupName: group.groupName, course: group.course, maxStudents: group.maxStudents, currentEnrolled: group.currentEnrolled },
    students: enrollments.map((e) => ({ enrollmentId: e._id, enrolledAt: e.enrolledAt, ...e.student })),
  };
}

export async function listGroups(user, courseId) {
  await getCourseDetails(user, courseId); // access check
  return ClassGroup.find({ course: courseId }).populate('sheikh', 'fullName').sort({ groupName: 1 }).lean();
}
