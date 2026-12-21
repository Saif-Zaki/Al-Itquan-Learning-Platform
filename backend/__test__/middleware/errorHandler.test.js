import { describe, it, expect, jest, afterEach } from '@jest/globals';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import AppError from '../../src/utils/AppError.js';
import { notFound, errorHandler } from '../../src/middleware/errorHandler.js';

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('notFound middleware', () => {
  it('forwards a 404 AppError describing the method and path', () => {
    const next = jest.fn();
    notFound({ method: 'GET', originalUrl: '/api/v1/missing' }, {}, next);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('Route not found: GET /api/v1/missing');
  });
});

describe('errorHandler middleware', () => {
  const req = { method: 'POST', originalUrl: '/api/v1/test' };

  it('handles AppError directly', () => {
    const res = mockRes();
    errorHandler(new AppError('Forbidden', 403, [{ field: 'role', message: 'Denied' }]), req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Forbidden',
      data: null,
      errors: [{ field: 'role', message: 'Denied' }],
    });
  });

  it('handles Mongoose ValidationError and CastError', () => {
    const res = mockRes();
    const validationErr = new mongoose.Error.ValidationError();
    validationErr.addError('name', new mongoose.Error.ValidatorError({ path: 'name', message: 'Name is required' }));
    errorHandler(validationErr, req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].message).toBe('Name is required');

    const res2 = mockRes();
    errorHandler(new mongoose.Error.CastError('ObjectId', 'bad-id', 'student'), req, res2, jest.fn());
    expect(res2.status).toHaveBeenCalledWith(400);
    expect(res2.json.mock.calls[0][0].message).toBe('Invalid student: bad-id');
  });

  it('handles duplicate key errors for email, other fields, and missing keyPattern', () => {
    const resEmail = mockRes();
    errorHandler({ code: 11000, keyPattern: { email: 1 } }, req, resEmail, jest.fn());
    expect(resEmail.status).toHaveBeenCalledWith(409);
    expect(resEmail.json.mock.calls[0][0].message).toBe('This e-mail is already in use');

    const resCode = mockRes();
    errorHandler({ code: 11000, keyValue: { code: 'CAI' } }, req, resCode, jest.fn());
    expect(resCode.status).toHaveBeenCalledWith(409);
    expect(resCode.json.mock.calls[0][0].message).toBe('Duplicate value for code');

    const resFallback = mockRes();
    errorHandler({ code: 11000 }, req, resFallback, jest.fn());
    expect(resFallback.json.mock.calls[0][0].message).toBe('Duplicate value for value');
  });

  it('handles JWT errors', () => {
    const resExp = mockRes();
    errorHandler(new jwt.TokenExpiredError('expired', new Date()), req, resExp, jest.fn());
    expect(resExp.status).toHaveBeenCalledWith(401);
    expect(resExp.json.mock.calls[0][0].message).toBe('Token expired');

    const resInvalid = mockRes();
    errorHandler(new jwt.JsonWebTokenError('bad'), req, resInvalid, jest.fn());
    expect(resInvalid.status).toHaveBeenCalledWith(401);
    expect(resInvalid.json.mock.calls[0][0].message).toBe('Invalid token');
  });

  it('handles Multer errors for size limit and other codes', () => {
    const resSize = mockRes();
    errorHandler(new multer.MulterError('LIMIT_FILE_SIZE'), req, resSize, jest.fn());
    expect(resSize.status).toHaveBeenCalledWith(413);

    const resOther = mockRes();
    errorHandler(new multer.MulterError('LIMIT_UNEXPECTED_FILE'), req, resOther, jest.fn());
    expect(resOther.status).toHaveBeenCalledWith(400);
  });

  it('handles malformed JSON and oversized request body errors', () => {
    const resParse = mockRes();
    errorHandler({ type: 'entity.parse.failed' }, req, resParse, jest.fn());
    expect(resParse.status).toHaveBeenCalledWith(400);
    expect(resParse.json.mock.calls[0][0].message).toBe('Malformed JSON body');

    const resLarge = mockRes();
    errorHandler({ type: 'entity.too.large' }, req, resLarge, jest.fn());
    expect(resLarge.status).toHaveBeenCalledWith(413);
    expect(resLarge.json.mock.calls[0][0].message).toBe('Request body too large');
  });

  it('returns 500 for unexpected errors with and without a message', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    errorHandler(new Error('Database exploded'), req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json.mock.calls[0][0].message).toBe('Database exploded');

    const resEmpty = mockRes();
    errorHandler(new Error(''), req, resEmpty, jest.fn());
    expect(resEmpty.status).toHaveBeenCalledWith(500);
    expect(resEmpty.json.mock.calls[0][0].message).toBe('Internal server error');
  });
});
