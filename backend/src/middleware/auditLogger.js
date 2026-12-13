import { AsyncLocalStorage } from 'node:async_hooks';
import { AuditLog } from '../models/index.js';

const store = new AsyncLocalStorage();

/**
 * Mount after `authenticate`. Captures who / from where for the whole async call chain, so services
 * can call recordAudit() without threading req through every function.
 */
export const auditContext = (req, _res, next) => {
  store.run({ actor: req.user, ipAddress: req.ip, userAgent: req.get('user-agent') }, next);
};

/**
 * Records a critical Admin/Sheikh action to the immutable AuditLog.
 * entry: { action, entityType, entityId, entityLabel, before, after, metadata, severity?, actor? }
 * - Inside a transaction (opts.session) a failure propagates so the log commits atomically with the change.
 * - Otherwise a logging failure is reported to the server log but never fails the user's request.
 */
export async function recordAudit(entry, opts = {}) {
  const ctx = store.getStore() ?? {};
  const payload = {
    ...entry,
    actor: entry.actor ?? ctx.actor,
    ipAddress: entry.ipAddress ?? ctx.ipAddress,
    userAgent: entry.userAgent ?? ctx.userAgent,
  };
  if (opts.session) return AuditLog.record(payload, opts);
  try {
    return await AuditLog.record(payload);
  } catch (err) {
    console.error('[audit] failed to record', entry.action, err.message);
    return null;
  }
}
