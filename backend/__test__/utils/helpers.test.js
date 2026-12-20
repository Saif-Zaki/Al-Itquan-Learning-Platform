import { describe, it, expect } from '@jest/globals';
import mongoose from 'mongoose';
import AppError from '../../src/utils/AppError.js';
import { escapeRegex, uniqueIds, assertObjectId, toBool, snapshot } from '../../src/utils/helpers.js';

describe('helpers utilities', () => {
  it('escapes regular expression special characters', () => {
    expect(escapeRegex('a.b+c*?^${}()|[]\\')).toBe('a\\.b\\+c\\*\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\');
  });

  it('returns unique non-empty string ids', () => {
    const id = new mongoose.Types.ObjectId();
    expect(uniqueIds([id, String(id), null, undefined, '', 'abc'])).toEqual([String(id), 'abc']);
  });

  it('accepts a valid ObjectId and rejects an invalid one', () => {
    const id = new mongoose.Types.ObjectId();
    expect(assertObjectId(id, 'branchId')).toBe(String(id));
    expect(() => assertObjectId('not-an-id', 'branchId')).toThrow(AppError);
    expect(() => assertObjectId('not-an-id')).toThrow('Invalid id');
  });

  it('converts boolean-like values accurately', () => {
    expect(toBool(undefined)).toBeUndefined();
    expect(toBool(null)).toBeUndefined();
    expect(toBool('')).toBeUndefined();
    expect(toBool('true')).toBe(true);
    expect(toBool('1')).toBe(true);
    expect(toBool(true)).toBe(true);
    expect(toBool('false')).toBe(false);
    expect(toBool('0')).toBe(false);
  });

  it('snapshots Mongoose-like documents and returns plain objects unchanged', () => {
    const doc = { toObject: () => ({ name: 'Cairo' }) };
    const plain = { name: 'Alex' };
    expect(snapshot(doc)).toEqual({ name: 'Cairo' });
    expect(snapshot(plain)).toBe(plain);
  });
});
