import { describe, it, expect, jest, afterEach } from '@jest/globals';
import { AuditLog } from '../../src/models/index.js';
import { auditContext, recordAudit } from '../../src/middleware/auditLogger.js';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('auditLogger middleware', () => {
  it('captures actor, ip, and userAgent from request context', async () => {
    const recordSpy = jest.spyOn(AuditLog, 'record').mockResolvedValue({ _id: 'log1' });
    const req = { user: { _id: 'u1' }, ip: '127.0.0.1', get: () => 'jest-agent' };

    let result;
    await new Promise((resolve) => {
      auditContext(req, {}, async () => {
        result = await recordAudit({ action: 'BRANCH_CREATED', entityType: 'Branch' });
        resolve();
      });
    });

    expect(result).toEqual({ _id: 'log1' });
    expect(recordSpy).toHaveBeenCalledWith({
      action: 'BRANCH_CREATED',
      entityType: 'Branch',
      actor: req.user,
      ipAddress: '127.0.0.1',
      userAgent: 'jest-agent',
    });
  });

  it('allows explicit overrides outside request context', async () => {
    const recordSpy = jest.spyOn(AuditLog, 'record').mockResolvedValue({ _id: 'log2' });
    await recordAudit({ action: 'USER_DELETED', actor: { _id: 'admin' }, ipAddress: '10.0.0.1', userAgent: 'cli' });
    expect(recordSpy).toHaveBeenCalledWith({
      action: 'USER_DELETED',
      actor: { _id: 'admin' },
      ipAddress: '10.0.0.1',
      userAgent: 'cli',
    });
  });

  it('propagates errors when running inside a transaction session', async () => {
    jest.spyOn(AuditLog, 'record').mockRejectedValue(new Error('tx fail'));
    await expect(recordAudit({ action: 'TEST' }, { session: {} })).rejects.toThrow('tx fail');
  });

  it('logs and returns null when recording fails outside a transaction', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(AuditLog, 'record').mockRejectedValue(new Error('db down'));
    const result = await recordAudit({ action: 'TEST' });
    expect(result).toBeNull();
  });
});
