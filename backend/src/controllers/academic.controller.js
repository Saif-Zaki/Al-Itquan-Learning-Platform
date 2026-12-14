import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as academic from '../services/academic.service.js';

export const listAttendance = asyncHandler(async (req, res) => sendSuccess(res, await academic.listAttendance(req.user, req.query)));

export const listEvaluations = asyncHandler(async (req, res) => sendSuccess(res, await academic.listEvaluations(req.user, req.query)));
export const recordEvaluation = asyncHandler(async (req, res) => sendCreated(res, await academic.recordEvaluation(req.user, req.body), 'Evaluation recorded'));
export const updateEvaluation = asyncHandler(async (req, res) => sendSuccess(res, await academic.updateEvaluation(req.user, req.params.id, req.body), 'Evaluation updated'));
export const deleteEvaluation = asyncHandler(async (req, res) => sendSuccess(res, await academic.deleteEvaluation(req.user, req.params.id), 'Evaluation deleted'));

export const getQuranProgress = asyncHandler(async (req, res) => sendSuccess(res, await academic.getQuranProgress(req.user, req.params.studentId, req.query)));
export const recordQuranProgress = asyncHandler(async (req, res) => sendCreated(res, await academic.updateQuranProgress(req.user, req.body), 'Progress recorded'));
export const correctQuranProgress = asyncHandler(async (req, res) => sendSuccess(res, await academic.correctQuranProgress(req.user, req.params.id, req.body), 'Progress corrected'));

export const listRevisions = asyncHandler(async (req, res) => sendSuccess(res, await academic.listRevisions(req.user, req.query)));
export const planRevision = asyncHandler(async (req, res) => sendCreated(res, await academic.planRevision(req.user, req.body), 'Revision planned'));
export const updateRevision = asyncHandler(async (req, res) => sendSuccess(res, await academic.updateRevision(req.user, req.params.id, req.body), 'Revision updated'));
export const completeRevision = asyncHandler(async (req, res) => sendSuccess(res, await academic.completeRevision(req.user, req.params.id, req.body), 'Revision completed'));

export const getPoints = asyncHandler(async (req, res) => sendSuccess(res, await academic.getPoints(req.user, req.params.studentId)));
export const adjustPoints = asyncHandler(async (req, res) => sendSuccess(res, await academic.adjustPoints(req.user, req.body), 'Points adjusted'));
