import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as lectures from '../services/lecture.service.js';
import * as academic from '../services/academic.service.js';

export const list = asyncHandler(async (req, res) => sendSuccess(res, await lectures.listLectures(req.user, req.query)));
export const get = asyncHandler(async (req, res) => sendSuccess(res, await lectures.getLecture(req.user, req.params.id)));
export const create = asyncHandler(async (req, res) => sendCreated(res, await lectures.createLecture(req.user, req.body), 'Lecture created'));
export const reschedule = asyncHandler(async (req, res) => sendSuccess(res, await lectures.rescheduleLecture(req.user, req.params.id, req.body), 'Lecture rescheduled'));
export const cancel = asyncHandler(async (req, res) => sendSuccess(res, await lectures.cancelLecture(req.user, req.params.id, req.body), 'Lecture canceled'));
export const join = asyncHandler(async (req, res) => sendSuccess(res, await lectures.joinLecture(req.user, req.params.id)));
export const attendanceSheet = asyncHandler(async (req, res) => sendSuccess(res, await academic.getAttendanceSheet(req.user, req.params.id)));
export const recordAttendance = asyncHandler(async (req, res) =>
  sendSuccess(res, await academic.recordAttendance(req.user, req.params.id, req.body.entries), 'Attendance recorded'));
