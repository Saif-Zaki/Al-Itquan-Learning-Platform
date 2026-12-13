import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { sendError } from '../utils/response.js';

export const notFound = (req, _res, next) => next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

const normalize = (err) => {
  if (err instanceof AppError) return { status: err.statusCode, message: err.message, errors: err.details };

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return { status: 400, message: errors[0]?.message ?? 'Validation failed', errors };
  }
  if (err instanceof mongoose.Error.CastError) return { status: 400, message: `Invalid ${err.path}: ${err.value}` };
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern ?? err.keyValue ?? {})[0] ?? 'value';
    return { status: 409, message: field === 'email' ? 'This e-mail is already in use' : `Duplicate value for ${field}` };
  }
  if (err instanceof jwt.TokenExpiredError) return { status: 401, message: 'Token expired' };
  if (err instanceof jwt.JsonWebTokenError) return { status: 401, message: 'Invalid token' };
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') return { status: 413, message: `File too large (max ${env.maxUploadMb} MB)` };
    return { status: 400, message: err.message };
  }
  if (err?.type === 'entity.parse.failed') return { status: 400, message: 'Malformed JSON body' };
  if (err?.type === 'entity.too.large') return { status: 413, message: 'Request body too large' };
  return null;
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  const known = normalize(err);
  if (known) return sendError(res, known.message, known.status, known.errors);

  console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  return sendError(res, env.isProd ? 'Internal server error' : err.message || 'Internal server error', 500);
};
