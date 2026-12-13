import mongoose from 'mongoose';
import AppError from './AppError.js';

export const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const uniqueIds = (ids) => [...new Set(ids.filter(Boolean).map(String))];

export const assertObjectId = (value, label = 'id') => {
  if (!mongoose.isValidObjectId(value)) throw new AppError(`Invalid ${label}`, 400);
  return String(value);
};

export const toBool = (value) => (value === undefined || value === null || value === '' ? undefined : ['true', '1', true].includes(value));

/** Returns a plain, JSON-safe snapshot of a document (used for audit before/after). */
export const snapshot = (doc) => (doc && typeof doc.toObject === 'function' ? doc.toObject({ virtuals: false, depopulate: true }) : doc);
