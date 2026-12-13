import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as materials from '../services/material.service.js';

export const list = asyncHandler(async (req, res) => sendSuccess(res, await materials.listMaterials(req.user, req.params.courseId)));
export const upload = asyncHandler(async (req, res) =>
  sendCreated(res, await materials.uploadMaterial(req.user, req.params.courseId, req.body, req.file), 'Material uploaded'));
export const update = asyncHandler(async (req, res) => sendSuccess(res, await materials.updateMaterial(req.user, req.params.id, req.body), 'Material updated'));
export const remove = asyncHandler(async (req, res) => sendSuccess(res, await materials.deleteMaterial(req.user, req.params.id), 'Material deleted'));

/** Files are never served statically: access is checked per request, then streamed. Links return their URL. */
export const download = asyncHandler(async (req, res, next) => {
  const result = await materials.getDownload(req.user, req.params.id);
  if (result.redirectUrl) return sendSuccess(res, { url: result.redirectUrl });
  return res.download(result.absolutePath, result.downloadName, { headers: result.mimeType ? { 'Content-Type': result.mimeType } : {} }, (err) => {
    if (err && !res.headersSent) next(err);
  });
});
