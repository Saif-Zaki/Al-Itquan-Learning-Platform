import { describe, it, expect, jest, afterEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../src/app.js';
import env from '../../src/config/env.js';
import { User } from '../../src/models/index.js';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('auth routes validation and protection', () => {
  it('rejects self-registration as ADMIN', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      role: 'ADMIN',
      fullName: 'Bad Actor',
      email: 'admin@example.com',
      password: 'Password123',
    });
    expect(res.status).toBe(400);
  });

  it('rejects SHEIKH registration without qualification and specialization', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      role: 'SHEIKH',
      fullName: 'Sheikh Test',
      email: 'sheikh@example.com',
      password: 'Password123',
    });
    expect(res.status).toBe(400);
  });

  it('rejects login with invalid email or empty password', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'not-an-email',
      password: '',
    });
    expect(res.status).toBe(400);
  });

  it('requires a valid JWT for GET /api/v1/auth/me', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const userId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ sub: String(userId), role: 'STUDENT' }, env.jwtSecret, { algorithm: 'HS256' });
    jest.spyOn(User, 'findById').mockResolvedValue({
      _id: userId,
      role: 'STUDENT',
      canLogin: () => true,
      toJSON: () => ({ id: String(userId), role: 'STUDENT', fullName: 'Student One' }),
    });

    const authed = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(authed.status).toBe(200);
    expect(authed.body.data.fullName).toBe('Student One');
  });
});
