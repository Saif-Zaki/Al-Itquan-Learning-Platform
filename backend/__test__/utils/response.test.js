import { describe, it, expect, jest } from '@jest/globals';
import { sendSuccess, sendCreated, sendError, parsePagination, paginated } from '../../src/utils/response.js';

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

describe('response utilities', () => {
  it('sends a standard success envelope with defaults and custom values', () => {
    const res = mockRes();
    sendSuccess(res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Success', data: null });

    sendSuccess(res, { id: 1 }, 'Loaded', 202);
    expect(res.status).toHaveBeenCalledWith(202);
    expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Loaded', data: { id: 1 } });
  });

  it('sends a 201 created response', () => {
    const res = mockRes();
    sendCreated(res, { id: 2 });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Created successfully', data: { id: 2 } });
  });

  it('sends an error envelope with optional errors array', () => {
    const res = mockRes();
    sendError(res, 'Server error');
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Server error', data: null });

    const errors = [{ field: 'name', message: 'Required' }];
    sendError(res, 'Bad input', 400, errors);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Bad input', data: null, errors });
  });

  it('parses and clamps pagination parameters', () => {
    expect(parsePagination()).toEqual({ page: 1, limit: 20, skip: 0 });
    expect(parsePagination({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, skip: 20 });
    expect(parsePagination({ page: '-2', limit: '500' }, { maxLimit: 50 })).toEqual({ page: 1, limit: 50, skip: 0 });
  });

  it('formats paginated payloads with minimum totalPages of 1', () => {
    expect(paginated([], { page: 1, limit: 20 }, 0)).toEqual({
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });
    expect(paginated([1, 2], { page: 2, limit: 20 }, 45)).toEqual({
      items: [1, 2],
      pagination: { page: 2, limit: 20, total: 45, totalPages: 3 },
    });
  });
});
