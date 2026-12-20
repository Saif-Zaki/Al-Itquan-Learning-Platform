import { describe, it, expect, jest } from '@jest/globals';
import AppError from '../../src/utils/AppError.js';
import asyncHandler from '../../src/utils/asyncHandler.js';

describe('AppError', () => {
  it('sets default status code 400 and marks error as operational', () => {
    const err = new AppError('Bad request');
    expect(err.message).toBe('Bad request');
    expect(err.name).toBe('AppError');
    expect(err.statusCode).toBe(400);
    expect(err.details).toBeUndefined();
    expect(err.isOperational).toBe(true);
  });

  it('stores custom status code and details', () => {
    const details = [{ field: 'email', message: 'Required' }];
    const err = new AppError('Invalid input', 422, details);
    expect(err.statusCode).toBe(422);
    expect(err.details).toEqual(details);
  });
});

describe('asyncHandler', () => {
  it('runs the wrapped handler when it resolves', async () => {
    const fn = jest.fn(async () => 'ok');
    const next = jest.fn();
    await asyncHandler(fn)({}, {}, next);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards rejected errors to next', async () => {
    const boom = new Error('boom');
    const next = jest.fn();
    await asyncHandler(async () => {
      throw boom;
    })({}, {}, next);
    expect(next).toHaveBeenCalledWith(boom);
  });
});
