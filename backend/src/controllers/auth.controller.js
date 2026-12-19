import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as auth from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => sendCreated(res, await auth.register(req.body), 'Account created'));

export const login = asyncHandler(async (req, res) => sendSuccess(res, await auth.login(req.body.email, req.body.password), 'Logged in'));

export const me = asyncHandler(async (req, res) => sendSuccess(res, auth.getProfile(req.user)));

export const updateMe = asyncHandler(async (req, res) => sendSuccess(res, await auth.updateOwnProfile(req.user, req.body), 'Profile updated'));

export const changePassword = asyncHandler(async (req, res) =>
  sendSuccess(res, await auth.changePassword(req.user._id, req.body.currentPassword, req.body.newPassword), 'Password changed'));

// Always the same response so e-mail existence is never revealed; dev OTP is returned only outside production.
export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await auth.requestPasswordReset(req.body.email);
  sendSuccess(res, result.devResetCode ? { devResetCode: result.devResetCode } : null, 'If the e-mail is registered, a reset code has been sent');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = req.body.otp
    ? await auth.resetPasswordWithOtp(req.body.email, req.body.otp, req.body.newPassword)
    : await auth.resetPassword(req.body.token, req.body.newPassword);
  sendSuccess(res, result, 'Password updated');
});

export const linkChild = asyncHandler(async (req, res) => sendCreated(res, await auth.linkChildAccount(req.user, req.body.studentEmail), 'Child link request sent'));
export const unlinkChild = asyncHandler(async (req, res) => sendSuccess(res, await auth.unlinkChild(req.user, req.params.studentId), 'Child account unlinked'));
export const listChildren = asyncHandler(async (req, res) => sendSuccess(res, await auth.listChildren(req.user)));
export const listParents = asyncHandler(async (req, res) => sendSuccess(res, await auth.listParentsOf(req.user)));
export const respondParentLink = asyncHandler(async (req, res) =>
  sendSuccess(res, await auth.respondToParentLink(req.user, req.params.linkId, req.body.status), 'Link request updated'));
export const unlinkParent = asyncHandler(async (req, res) =>
  sendSuccess(res, await auth.unlinkParentByStudent(req.user, req.params.linkId), 'Parent account unlinked'));
