import { z } from 'zod';
import {
  ANNOUNCEMENT_AUDIENCES,
  ATTENDANCE_STATUSES,
  DAYS_OF_WEEK,
  EVALUATION_TYPES,
  MEMORIZATION_LEVELS,
  RELATION_TYPES,
  REVISION_QUALITIES,
  REVISION_TYPES,
  TAJWEED_RATINGS,
  USER_ROLES,
} from '../constants/enums.js';
import { hhmm, isoDay, objectId } from '../middleware/validate.js';

export { hhmm, isoDay, objectId };

export const str = (min = 1, max = 200) => z.string().trim().min(min).max(max);
export const email = z.string().trim().toLowerCase().email().max(254);
export const password = z.string().min(8, 'Password must be at least 8 characters').max(72);
export const date = z.coerce.date();
export const boolish = z.union([z.boolean(), z.enum(['true', 'false'])]);
export const paging = { page: z.coerce.number().int().min(1).optional(), limit: z.coerce.number().int().min(1).max(100).optional() };
export const idParam = (name = 'id') => z.object({ [name]: objectId });

export const roleEnum = z.enum(USER_ROLES);
export const profileFields = {
  phone: z.string().trim().max(30).optional(),
  branch: objectId.nullable().optional(),
  dateOfBirth: date.optional(),
  currentSemester: str(1, 50).optional(),
  memorizationLevel: z.enum(MEMORIZATION_LEVELS).optional(),
  qualification: str(1, 200).optional(),
  specialization: str(1, 200).optional(),
  ijazahDetails: z.string().trim().max(2000).optional(),
  relationType: z.enum(RELATION_TYPES).optional(),
  adminLevel: z.enum(['STANDARD', 'SUPER']).optional(),
};

export const requireSheikhFields = (data, ctx) => {
  if (String(data.role).toUpperCase() !== 'SHEIKH') return;
  for (const field of ['qualification', 'specialization']) {
    if (!data[field]) ctx.addIssue({ code: 'custom', path: [field], message: `${field} is required for Sheikhs` });
  }
};

export const atLeastOne = (data) => Object.values(data).some((v) => v !== undefined);

export const enums = { ANNOUNCEMENT_AUDIENCES, ATTENDANCE_STATUSES, DAYS_OF_WEEK, EVALUATION_TYPES, REVISION_QUALITIES, REVISION_TYPES, TAJWEED_RATINGS };
