import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { MaterialType } from '../constants/enums.js';

export const uploadRoot = path.resolve(process.cwd(), env.uploadDir);
export const materialsDir = path.join(uploadRoot, 'materials');
fs.mkdirSync(materialsDir, { recursive: true });

const ALLOWED_MIME = new Map([
  ['application/pdf', MaterialType.PDF],
  ['application/msword', MaterialType.DOCUMENT],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', MaterialType.DOCUMENT],
  ['application/vnd.ms-powerpoint', MaterialType.DOCUMENT],
  ['application/vnd.openxmlformats-officedocument.presentationml.presentation', MaterialType.DOCUMENT],
  ['application/vnd.ms-excel', MaterialType.DOCUMENT],
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', MaterialType.DOCUMENT],
  ['text/plain', MaterialType.DOCUMENT],
  ['image/jpeg', MaterialType.IMAGE],
  ['image/png', MaterialType.IMAGE],
  ['image/webp', MaterialType.IMAGE],
  ['audio/mpeg', MaterialType.AUDIO],
  ['audio/mp4', MaterialType.AUDIO],
  ['audio/wav', MaterialType.AUDIO],
  ['audio/ogg', MaterialType.AUDIO],
  ['video/mp4', MaterialType.VIDEO],
  ['video/webm', MaterialType.VIDEO],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, materialsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 10);
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_MIME.has(file.mimetype)) return cb(new AppError(`File type not allowed: ${file.mimetype}`, 415));
  return cb(null, true);
};

const uploader = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1 },
});

/** Multer middleware for course materials: multipart field name "file". */
export const uploadMaterialFile = uploader.single('file');

/** Maps a multer file to the CourseMaterial fields. `fileUrl` is relative to the upload root (never public). */
export const describeUploadedFile = (file) => ({
  fileType: ALLOWED_MIME.get(file.mimetype) ?? MaterialType.OTHER,
  fileUrl: path.posix.join('materials', file.filename),
  fileName: file.originalname,
  mimeType: file.mimetype,
  fileSize: file.size,
});

/** Resolves a stored relative path to an absolute path, refusing anything outside the upload root. */
export const resolveStoredPath = (relativePath) => {
  const absolute = path.resolve(uploadRoot, relativePath);
  if (!absolute.startsWith(uploadRoot + path.sep)) throw new AppError('Invalid file path', 400);
  return absolute;
};

export const removeStoredFile = async (relativePath) => {
  if (!relativePath) return;
  try {
    await fs.promises.unlink(resolveStoredPath(relativePath));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('[upload] could not delete file:', err.message);
  }
};
