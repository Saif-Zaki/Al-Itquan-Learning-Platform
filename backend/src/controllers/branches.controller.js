import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as branches from '../services/branch.service.js';

export const listPublic = asyncHandler(async (_req, res) => sendSuccess(res, await branches.listPublicBranches()));
export const list = asyncHandler(async (req, res) => sendSuccess(res, await branches.listBranches(req.query)));
export const create = asyncHandler(async (req, res) => sendCreated(res, await branches.createBranch(req.body), 'Branch created'));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await branches.updateBranch(req.params.id, req.body), 'Branch updated'));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, await branches.deleteBranch(req.params.id), 'Branch deleted'));
