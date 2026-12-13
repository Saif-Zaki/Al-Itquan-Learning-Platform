import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as auth from '../services/auth.service.js';

export const list = asyncHandler(async (req, res) => sendSuccess(res, await auth.listUsers(req.query)));
export const get = asyncHandler(async (req, res) => sendSuccess(res, await auth.getUserById(req.params.id)));
export const create = asyncHandler(async (req, res) => sendCreated(res, await auth.createUser(req.user, req.body), 'User created'));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await auth.updateUser(req.user, req.params.id, req.body), 'User updated'));
export const setActive = asyncHandler(async (req, res) =>
  sendSuccess(res, await auth.setUserActive(req.user, req.params.id, req.body.isActive), req.body.isActive ? 'User activated' : 'User deactivated'));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, await auth.deleteUser(req.user, req.params.id), 'User deleted'));
