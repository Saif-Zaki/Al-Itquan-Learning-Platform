import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { User, ParentChildLink, CourseAssignment, Enrollment } from '../models/index.js';
import { UserRole, USER_ROLES, EnrollmentStatus } from '../constants/enums.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return req.cookies?.token || null;
};

/** Verifies the JWT and loads the account; rejects missing, invalid, expired or deactivated accounts. */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw new AppError('Authentication required', 401);

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.canLogin()) throw new AppError('Account not found or deactivated', 401);

  req.user = user;
  next();
});

/** RBAC (FR-03): authorize('Admin', 'Sheikh') - role names are case-insensitive. */
export const authorize = (...roles) => {
  const allowed = new Set(roles.flat().map((r) => String(r).toUpperCase()));
  for (const role of allowed) {
    if (!USER_ROLES.includes(role)) throw new Error(`authorize(): unknown role "${role}"`);
  }
  return (req, _res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!allowed.has(req.user.role)) return next(new AppError('You do not have permission to perform this action', 403));
    return next();
  };
};

/**
 * Strict student-data isolation (NFR-05, NFR-11):
 *  - ADMIN: any student
 *  - STUDENT: only themselves
 *  - PARENT: only students with an active ParentChildLink to them
 *  - SHEIKH: only students enrolled in a course the Sheikh is assigned to
 */
export async function canAccessStudent(user, studentId) {
  if (!user || !mongoose.isValidObjectId(studentId)) return false;
  switch (user.role) {
    case UserRole.ADMIN:
      return true;
    case UserRole.STUDENT:
      return String(user._id) === String(studentId);
    case UserRole.PARENT:
      return ParentChildLink.isLinked(user._id, studentId);
    case UserRole.SHEIKH: {
      const courseIds = await CourseAssignment.courseIdsForSheikh(user._id);
      if (!courseIds.length) return false;
      return Boolean(await Enrollment.exists({ student: studentId, course: { $in: courseIds }, status: EnrollmentStatus.ACTIVE }));
    }
    default:
      return false;
  }
}

/** Service-level guard (defense in depth): throws 403 when the user may not see this student's data. */
export async function assertStudentAccess(user, studentId) {
  if (!(await canAccessStudent(user, studentId))) {
    throw new AppError("You are not allowed to access this student's data", 403);
  }
}

/**
 * Route guard enforcing the rules above. Reads the student id from req[source][field];
 * a Student with no id supplied defaults to themselves. Sets req.studentId.
 */
export const authorizeStudentAccess = ({ source = 'params', field = 'studentId' } = {}) =>
  asyncHandler(async (req, _res, next) => {
    let studentId = req[source]?.[field];
    if (!studentId && req.user.role === UserRole.STUDENT) {
      studentId = String(req.user._id);
      req[source] = { ...(req[source] ?? {}), [field]: studentId };
    }
    if (!studentId) throw new AppError(`${field} is required`, 400);
    if (!mongoose.isValidObjectId(studentId)) throw new AppError(`Invalid ${field}`, 400);
    await assertStudentAccess(req.user, studentId);
    req.studentId = String(studentId);
    next();
  });
