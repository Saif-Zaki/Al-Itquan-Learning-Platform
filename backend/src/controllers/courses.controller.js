import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as courses from '../services/course.service.js';

export const list = asyncHandler(async (req, res) => sendSuccess(res, await courses.listCourses(req.user, req.query)));
export const details = asyncHandler(async (req, res) => sendSuccess(res, await courses.getCourseDetails(req.user, req.params.courseId)));
export const create = asyncHandler(async (req, res) => sendCreated(res, await courses.createCourse(req.user, req.body), 'Course created'));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await courses.updateCourse(req.user, req.params.courseId, req.body), 'Course updated'));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, await courses.deleteCourse(req.user, req.params.courseId), 'Course deleted'));

export const listGroups = asyncHandler(async (req, res) => sendSuccess(res, await courses.listGroups(req.user, req.params.courseId)));
export const createGroup = asyncHandler(async (req, res) => sendCreated(res, await courses.createGroup(req.user, req.params.courseId, req.body), 'Class group created'));
export const updateGroup = asyncHandler(async (req, res) => sendSuccess(res, await courses.updateGroup(req.user, req.params.groupId, req.body), 'Class group updated'));
export const removeGroup = asyncHandler(async (req, res) => sendSuccess(res, await courses.deleteGroup(req.user, req.params.groupId), 'Class group deleted'));
export const groupStudents = asyncHandler(async (req, res) => sendSuccess(res, await courses.listGroupStudents(req.user, req.params.groupId)));

export const assignSheikh = asyncHandler(async (req, res) =>
  sendCreated(res, await courses.assignSheikh(req.user, { ...req.body, courseId: req.params.courseId }), 'Sheikh assigned'));
export const unassignSheikh = asyncHandler(async (req, res) =>
  sendSuccess(res, await courses.unassignSheikh(req.user, req.params.courseId, req.params.sheikhId), 'Sheikh unassigned'));

export const enroll = asyncHandler(async (req, res) => sendCreated(res, await courses.enrollStudent(req.user, req.body), 'Student enrolled'));
export const unenroll = asyncHandler(async (req, res) => sendSuccess(res, await courses.unenrollStudent(req.user, req.params.enrollmentId), 'Student unenrolled'));
export const moveEnrollment = asyncHandler(async (req, res) =>
  sendSuccess(res, await courses.moveStudent(req.user, req.params.enrollmentId, req.body.classGroupId), 'Student moved'));
