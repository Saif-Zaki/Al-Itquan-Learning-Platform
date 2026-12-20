import { describe, it, expect, jest, afterEach } from '@jest/globals';
import { Branch, Course, User, AuditLog } from '../../src/models/index.js';
import {
  listPublicBranches,
  listBranches,
  createBranch,
  updateBranch,
  deleteBranch,
} from '../../src/services/branch.service.js';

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

describe('branch.service', () => {
  it('lists active public branches', async () => {
    jest.spyOn(Branch, 'find').mockReturnValue(chain([{ name: 'Cairo', code: 'CAI' }]));
    const result = await listPublicBranches();
    expect(result).toEqual([{ name: 'Cairo', code: 'CAI' }]);
  });

  it('lists branches with and without filters and includes user/course counts', async () => {
    const findSpy = jest.spyOn(Branch, 'find').mockReturnValue(chain([{ _id: 'b1', name: 'Cairo', code: 'CAI' }]));
    jest.spyOn(Branch, 'countDocuments').mockResolvedValue(1);
    jest.spyOn(User, 'countDocuments').mockResolvedValue(5);
    jest.spyOn(Course, 'countDocuments').mockResolvedValue(2);

    const unfiltered = await listBranches();
    expect(unfiltered.items[0]).toMatchObject({ usersCount: 5, coursesCount: 2 });
    expect(findSpy).toHaveBeenCalledWith({});

    await listBranches({ isActive: 'true', search: 'Cai' });
    const filter = findSpy.mock.calls[1][0];
    expect(filter.isActive).toBe(true);
    expect(filter.$or).toHaveLength(3);
  });

  it('creates a branch and rejects duplicate codes', async () => {
    jest.spyOn(AuditLog, 'record').mockResolvedValue(null);
    jest.spyOn(Branch, 'exists').mockResolvedValueOnce({ _id: 'existing' });
    await expect(createBranch({ name: 'Cairo', code: 'cai' })).rejects.toMatchObject({ statusCode: 409 });

    jest.spyOn(Branch, 'exists').mockResolvedValueOnce(null);
    const created = { _id: 'b1', name: 'Alex', code: 'ALX', toJSON: () => ({ _id: 'b1', name: 'Alex', code: 'ALX' }) };
    jest.spyOn(Branch, 'create').mockResolvedValueOnce(created);

    const result = await createBranch({ name: 'Alex', code: ' alx ' });
    expect(result).toEqual({ _id: 'b1', name: 'Alex', code: 'ALX' });
  });

  it('updates a branch, checking existence and code uniqueness', async () => {
    jest.spyOn(AuditLog, 'record').mockResolvedValue(null);
    jest.spyOn(Branch, 'findById').mockResolvedValueOnce(null);
    await expect(updateBranch('b1', { name: 'New' })).rejects.toMatchObject({ statusCode: 404 });

    const branch = {
      _id: 'b1',
      name: 'Cairo',
      code: 'CAI',
      save: jest.fn(async () => {}),
      toObject: () => ({ _id: 'b1', name: 'Cairo', code: 'CAI' }),
      toJSON: function () { return { _id: this._id, name: this.name, code: this.code }; },
    };
    jest.spyOn(Branch, 'findById').mockResolvedValue(branch);
    jest.spyOn(Branch, 'exists').mockResolvedValueOnce({ _id: 'other' });
    await expect(updateBranch('b1', { code: 'ALX' })).rejects.toMatchObject({ statusCode: 409 });

    jest.spyOn(Branch, 'exists').mockResolvedValueOnce(null);
    const updated = await updateBranch('b1', { code: 'giza', name: 'Giza' });
    expect(updated).toEqual({ _id: 'b1', name: 'Giza', code: 'GIZA' });
    expect(branch.save).toHaveBeenCalledTimes(1);
  });

  it('deletes an unused branch and blocks deletion when referenced', async () => {
    jest.spyOn(AuditLog, 'record').mockResolvedValue(null);
    jest.spyOn(Branch, 'findById').mockResolvedValueOnce(null);
    await expect(deleteBranch('b1')).rejects.toMatchObject({ statusCode: 404 });

    const branch = {
      _id: 'b1',
      name: 'Cairo',
      code: 'CAI',
      deleteOne: jest.fn(async () => {}),
      toObject: () => ({ _id: 'b1', name: 'Cairo', code: 'CAI' }),
    };
    jest.spyOn(Branch, 'findById').mockResolvedValue(branch);
    jest.spyOn(User, 'countDocuments').mockResolvedValueOnce(1);
    jest.spyOn(Course, 'countDocuments').mockResolvedValueOnce(0);
    await expect(deleteBranch('b1')).rejects.toMatchObject({ statusCode: 409 });

    jest.spyOn(User, 'countDocuments').mockResolvedValueOnce(0);
    jest.spyOn(Course, 'countDocuments').mockResolvedValueOnce(0);
    const result = await deleteBranch('b1');
    expect(result).toEqual({ deleted: true });
    expect(branch.deleteOne).toHaveBeenCalledTimes(1);
  });
});
