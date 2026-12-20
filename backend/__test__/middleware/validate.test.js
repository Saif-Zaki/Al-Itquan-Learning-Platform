import { describe, it, expect, jest } from '@jest/globals';
import { z } from 'zod';
import AppError from '../../src/utils/AppError.js';
import { validate, hhmm, isoDay, objectId } from '../../src/middleware/validate.js';
import { atLeastOne, email, idParam, password, requireSheikhFields, str } from '../../src/routes/schemas.js';

describe('validate middleware', () => {
  it('parses valid params, query, and body and calls next with no error', () => {
    const req = {
      params: { id: '507f1f77bcf86cd799439011' },
      query: undefined,
      body: { time: '09:30', day: '2026-12-20' },
    };
    const next = jest.fn();
    validate({
      params: z.object({ id: objectId }),
      query: z.object({ page: z.coerce.number().default(1) }),
      body: z.object({ time: hhmm, day: isoDay }),
    })(req, {}, next);

    expect(req.query).toEqual({ page: 1 });
    expect(next).toHaveBeenCalledWith();
  });

  it('forwards a 400 AppError with field prefix when Zod validation fails on a named field', () => {
    const next = jest.fn();
    validate({ body: z.object({ email }) })({ body: { email: 'bad' } }, {}, next);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.message).toMatch(/^email:/);
  });

  it('handles root-level ZodError without a field path', () => {
    const next = jest.fn();
    validate({ body: z.string().min(3) })({ body: 'a' }, {}, next);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
  });

  it('uses fallback message when ZodError has no issues', () => {
    const fakeSchema = {
      parse: () => {
        throw new z.ZodError([]);
      },
    };
    const next = jest.fn();
    validate({ body: fakeSchema })({ body: {} }, {}, next);
    const err = next.mock.calls[0][0];
    expect(err.message).toBe('Validation failed');
  });

  it('passes non-Zod errors directly to next', () => {
    const boom = new Error('unexpected');
    const fakeSchema = {
      parse: () => {
        throw boom;
      },
    };
    const next = jest.fn();
    validate({ body: fakeSchema })({ body: {} }, {}, next);
    expect(next).toHaveBeenCalledWith(boom);
  });
});

describe('shared route schemas', () => {
  it('validates string, email, password, and idParam helpers', () => {
    expect(str(2, 10).parse(' hi ')).toBe('hi');
    expect(email.parse(' USER@Example.com ')).toBe('user@example.com');
    expect(password.parse('secret123')).toBe('secret123');
    expect(idParam('branchId').parse({ branchId: '507f1f77bcf86cd799439011' })).toEqual({
      branchId: '507f1f77bcf86cd799439011',
    });
  });

  it('enforces qualification and specialization only for Sheikhs', () => {
    const schema = z
      .object({ role: z.string(), qualification: z.string().optional(), specialization: z.string().optional() })
      .superRefine(requireSheikhFields);

    expect(schema.safeParse({ role: 'STUDENT' }).success).toBe(true);
    expect(schema.safeParse({ role: 'SHEIKH' }).success).toBe(false);
    expect(schema.safeParse({ role: 'SHEIKH', qualification: 'Ijazah', specialization: 'Tajweed' }).success).toBe(true);
  });

  it('checks whether at least one field is defined', () => {
    expect(atLeastOne({ a: undefined, b: undefined })).toBe(false);
    expect(atLeastOne({ a: undefined, b: 'ok' })).toBe(true);
  });
});
