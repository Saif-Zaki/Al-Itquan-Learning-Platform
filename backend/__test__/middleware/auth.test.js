import { describe, it, expect, jest, afterEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import env from '../../src/config/env.js';
import AppError from '../../src/utils/AppError.js';
import { User, ParentChildLink, CourseAssignment, Enrollment } from '../../src/models/index.js';
import {
  authenticate,
  authorize,
  canAccessStudent,
  assertStudentAccess,
  authorizeStudentAccess,
} from '../../src/middleware/auth.js';

const id = () => new mongoose.Types.ObjectId();

afterEach(() => {
  jest.restoreAllMocks();
});

describe('authenticate middleware', () => {
  it('rejects requests with no token', async () => {
    const next = jest.fn();
    await authenticate({ headers: {}, cookies: {} }, {}, next);
    expect(next.mock.calls[0][0]).toBeInstanceOf(AppError);
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  it('rejects invalid or expired tokens', async () => {
    const next = jest.fn();
    await authenticate({ headers: { authorization: 'Bearer bad.token.here' } }, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(401);
    expect(next.mock.calls[0][0].message).toBe('Invalid or expired token');
  });

  it('rejects missing or deactivated accounts', async () => {
    const token = jwt.sign({ sub: String(id()), role: 'STUDENT' }, env.jwtSecret, { algorithm: 'HS256' });
    jest.spyOn(User, 'findById').mockResolvedValueOnce(null);
    const nextMissing = jest.fn();
    await authenticate({ headers: { authorization: `Bearer ${token}` } }, {}, nextMissing);
    expect(nextMissing.mock.calls[0][0].message).toBe('Account not found or deactivated');

    jest.spyOn(User, 'findById').mockResolvedValueOnce({ canLogin: () => false });
    const nextInactive = jest.fn();
    await authenticate({ headers: {}, cookies: { token } }, {}, nextInactive);
    expect(nextInactive.mock.calls[0][0].message).toBe('Account not found or deactivated');
  });

  it('attaches active user from Bearer header or cookie', async () => {
    const user = { _id: id(), role: 'STUDENT', canLogin: () => true };
    const token = jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, { algorithm: 'HS256' });
    jest.spyOn(User, 'findById').mockResolvedValue(user);

    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();
    await authenticate(req, {}, next);
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('authorize middleware', () => {
  it('throws when configured with an unknown role', () => {
    expect(() => authorize('Wizard')).toThrow('unknown role');
  });

  it('returns 401 without req.user, 403 for wrong role, and calls next for allowed role', () => {
    const guard = authorize('Admin', 'Sheikh');

    const nextNoUser = jest.fn();
    guard({}, {}, nextNoUser);
    expect(nextNoUser.mock.calls[0][0].statusCode).toBe(401);

    const nextDenied = jest.fn();
    guard({ user: { role: 'STUDENT' } }, {}, nextDenied);
    expect(nextDenied.mock.calls[0][0].statusCode).toBe(403);

    const nextOk = jest.fn();
    guard({ user: { role: 'ADMIN' } }, {}, nextOk);
    expect(nextOk).toHaveBeenCalledWith();
  });
});

describe('student access isolation', () => {
  it('checks access across all user roles and invalid inputs', async () => {
    const studentId = id();
    const otherId = id();

    expect(await canAccessStudent(null, studentId)).toBe(false);
    expect(await canAccessStudent({ role: 'ADMIN' }, 'bad-id')).toBe(false);
    expect(await canAccessStudent({ role: 'ADMIN' }, studentId)).toBe(true);
    expect(await canAccessStudent({ _id: studentId, role: 'STUDENT' }, studentId)).toBe(true);
    expect(await canAccessStudent({ _id: otherId, role: 'STUDENT' }, studentId)).toBe(false);
    expect(await canAccessStudent({ _id: otherId, role: 'GUEST' }, studentId)).toBe(false);

    jest.spyOn(ParentChildLink, 'isLinked').mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect(await canAccessStudent({ _id: otherId, role: 'PARENT' }, studentId)).toBe(true);
    expect(await canAccessStudent({ _id: otherId, role: 'PARENT' }, studentId)).toBe(false);

    jest.spyOn(CourseAssignment, 'courseIdsForSheikh').mockResolvedValueOnce([]);
    expect(await canAccessStudent({ _id: otherId, role: 'SHEIKH' }, studentId)).toBe(false);

    jest.spyOn(CourseAssignment, 'courseIdsForSheikh').mockResolvedValueOnce([id()]);
    jest.spyOn(Enrollment, 'exists').mockResolvedValueOnce({ _id: id() });
    expect(await canAccessStudent({ _id: otherId, role: 'SHEIKH' }, studentId)).toBe(true);
  });

  it('assertStudentAccess throws 403 when access is denied', async () => {
    const studentId = id();
    await expect(assertStudentAccess({ role: 'ADMIN' }, studentId)).resolves.toBeUndefined();
    await expect(assertStudentAccess({ _id: id(), role: 'STUDENT' }, studentId)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('authorizeStudentAccess defaults students to themselves and validates ids', async () => {
    const studentId = id();
    const guard = authorizeStudentAccess();

    const studentReq = { user: { _id: studentId, role: 'STUDENT' }, params: {} };
    const nextStudent = jest.fn();
    await guard(studentReq, {}, nextStudent);
    expect(studentReq.studentId).toBe(String(studentId));
    expect(nextStudent).toHaveBeenCalledWith();

    const nextMissing = jest.fn();
    await guard({ user: { _id: id(), role: 'ADMIN' }, params: {} }, {}, nextMissing);
    expect(nextMissing.mock.calls[0][0].statusCode).toBe(400);

    const nextInvalid = jest.fn();
    await guard({ user: { _id: id(), role: 'ADMIN' }, params: { studentId: 'bad' } }, {}, nextInvalid);
    expect(nextInvalid.mock.calls[0][0].statusCode).toBe(400);
  });
});
