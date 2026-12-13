import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as schedules from '../services/schedule.service.js';

export const get = asyncHandler(async (req, res) => sendSuccess(res, await schedules.getSchedule(req.user, req.query)));
export const create = asyncHandler(async (req, res) => sendCreated(res, await schedules.createSchedule(req.user, req.body), 'Schedule created'));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await schedules.updateSchedule(req.user, req.params.id, req.body), 'Schedule updated'));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, await schedules.deleteSchedule(req.user, req.params.id), 'Schedule deleted'));
