import { describe, it, expect, jest, afterEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../src/app.js';
import env from '../../src/config/env.js';
import { User, Branch, Course, AuditLog } from '../../src/models/index.js';

const id = () => new mongoose.Types.ObjectId();
const tokenFor = (userId, role) => jwt.sign({ sub: String(userId), role }, env.jwtSecret, { algorithm: 'HS256' });
const chain = (value) => ({
  select: () => chain(value),
  sort: () => chain(value),
  skip: () => chain(value),
  limit: () => chain(value),
  lean: async () => value,
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('branches routes', () => {
  it('returns public active branches without authentication', async () => {
    jest.spyOn(Branch, 'find').mockReturnValue(chain([{ name: 'Cairo', code: 'CAI' }]));
    const res = await request(app).get('/api/v1/branches/public');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([{ name: 'Cairo', code: 'CAI' }]);
  });

  it('requires authentication for listing branches and returns paginated results', async () => {
    const unauth = await request(app).get('/api/v1/branches');
    expect(unauth.status).toBe(401);

    const adminId = id();
    jest.spyOn(User, 'findById').mockResolvedValue({ _id: adminId, role: 'ADMIN', canLogin: () => true });
    jest.spyOn(Branch, 'find').mockReturnValue(chain([{ _id: 'b1', name: 'Cairo', code: 'CAI' }]));
    jest.spyOn(Branch, 'countDocuments').mockResolvedValue(1);
    jest.spyOn(User, 'countDocuments').mockResolvedValue(0);
    jest.spyOn(Course, 'countDocuments').mockResolvedValue(0);

    const res = await request(app)
      .get('/api/v1/branches')
      .set('Authorization', `Bearer ${tokenFor(adminId, 'ADMIN')}`);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
  });

  it('enforces admin role and validation when creating, updating, and deleting branches', async () => {
    const studentId = id();
    const adminId = id();
    const branchId = id();
    const studentToken = tokenFor(studentId, 'STUDENT');
    const adminToken = tokenFor(adminId, 'ADMIN');

    jest.spyOn(User, 'findById').mockImplementation(async (uid) => ({
      _id: uid,
      role: String(uid) === String(adminId) ? 'ADMIN' : 'STUDENT',
      canLogin: () => true,
    }));
    jest.spyOn(AuditLog, 'record').mockResolvedValue(null);

    const forbidden = await request(app)
      .post('/api/v1/branches')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Alex', code: 'ALX' });
    expect(forbidden.status).toBe(403);

    const badCode = await request(app)
      .post('/api/v1/branches')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Alex', code: '!' });
    expect(badCode.status).toBe(400);

    jest.spyOn(Branch, 'exists').mockResolvedValueOnce(null);
    jest.spyOn(Branch, 'create').mockResolvedValueOnce({
      _id: branchId,
      name: 'Alex',
      code: 'ALX',
      toJSON: () => ({ _id: String(branchId), name: 'Alex', code: 'ALX' }),
    });
    const created = await request(app)
      .post('/api/v1/branches')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Alex', code: 'alx' });
    expect(created.status).toBe(201);

    const badPatch = await request(app)
      .patch('/api/v1/branches/invalid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New' });
    expect(badPatch.status).toBe(400);

    const branchDoc = {
      _id: branchId,
      name: 'Alex',
      code: 'ALX',
      save: jest.fn(async () => {}),
      deleteOne: jest.fn(async () => {}),
      toObject: () => ({ _id: branchId, name: 'Alex', code: 'ALX' }),
      toJSON: function () { return { _id: String(this._id), name: this.name, code: this.code }; },
    };
    jest.spyOn(Branch, 'findById').mockResolvedValue(branchDoc);
    const updated = await request(app)
      .patch(`/api/v1/branches/${branchId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Alexandria' });
    expect(updated.status).toBe(200);

    jest.spyOn(User, 'countDocuments').mockResolvedValueOnce(0);
    jest.spyOn(Course, 'countDocuments').mockResolvedValueOnce(0);
    const deleted = await request(app)
      .delete(`/api/v1/branches/${branchId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.data).toEqual({ deleted: true });
  });
});
