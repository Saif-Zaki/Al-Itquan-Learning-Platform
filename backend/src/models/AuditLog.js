import mongoose from 'mongoose';
import { AUDIT_ACTIONS, AUDIT_ENTITIES, AUDIT_SEVERITIES, AuditAction, AuditSeverity, USER_ROLES } from '../constants/enums.js';

const { Schema } = mongoose;

/**
 * ADDED FEATURE 2 - AuditLog: append-only trail of critical Admin/Sheikh mutations
 * (grade changes, user deactivation/deletion, schedule deletions, ...).
 * - Actor identity is snapshotted (id + role + email + name) so entries survive user deletion.
 * - `before` / `after` hold sanitized state (secrets are stripped), `changedFields` lists the diff.
 * - Immutable by design: updates and deletes are rejected at the model level.
 * Wiring (automatic capture through a service/middleware hook) is delivered in Phase 2.
 */
const auditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String, enum: [...USER_ROLES, 'SYSTEM'], required: true },
    actorEmail: { type: String, trim: true, lowercase: true },
    actorName: { type: String, trim: true },

    action: { type: String, enum: AUDIT_ACTIONS, required: true },
    severity: { type: String, enum: AUDIT_SEVERITIES, default: AuditSeverity.INFO },
    entityType: { type: String, enum: AUDIT_ENTITIES, required: true },
    entityId: { type: Schema.Types.ObjectId },
    entityLabel: { type: String, trim: true, maxlength: 300 }, // human-readable, e.g. "Evaluation of Omar H. in Tajweed 101"

    before: { type: Schema.Types.Mixed },
    after: { type: Schema.Types.Mixed },
    changedFields: [{ type: String }],
    metadata: { type: Schema.Types.Mixed },

    ipAddress: { type: String, trim: true, maxlength: 64 },
    userAgent: { type: String, trim: true, maxlength: 512 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false },
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ severity: 1, createdAt: -1 });

const CRITICAL_ACTIONS = new Set([
  AuditAction.USER_DELETED,
  AuditAction.USER_DEACTIVATED,
  AuditAction.COURSE_DELETED,
  AuditAction.SCHEDULE_DELETED,
  AuditAction.GRADE_CHANGED,
  AuditAction.GRADE_DELETED,
  AuditAction.POINTS_ADJUSTED,
]);
const WARNING_ACTIONS = new Set([
  AuditAction.USER_UPDATED,
  AuditAction.SCHEDULE_UPDATED,
  AuditAction.LECTURE_CANCELED,
  AuditAction.LECTURE_RESCHEDULED,
  AuditAction.ATTENDANCE_CHANGED,
  AuditAction.QURAN_PROGRESS_CHANGED,
  AuditAction.REVISION_CHANGED,
  AuditAction.STUDENT_MOVED,
  AuditAction.STUDENT_UNENROLLED,
  AuditAction.SHEIKH_UNASSIGNED,
]);

const SENSITIVE_KEYS = new Set([
  'passwordHash', 'passwordResetTokenHash', 'passwordResetExpires', 'password', 'newPassword', 'token',
  'googleMeetLink', 'googleEventId', '__v',
]);

/** Deep-clones plain data, dropping secrets; ObjectIds and Dates are preserved as-is. */
const sanitize = (value, depth = 0) => {
  if (value === null || value === undefined) return value;
  if (typeof value.toObject === 'function' && !value._bsontype) {
    value = value.toObject({ virtuals: false, depopulate: true });
  }
  if (value instanceof Date || value._bsontype) return value;
  if (depth > 6) return '[truncated]';
  if (Array.isArray(value)) return value.map((v) => sanitize(v, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value)) {
      if (!SENSITIVE_KEYS.has(key)) out[key] = sanitize(value[key], depth + 1);
    }
    return out;
  }
  return value;
};

const diffKeys = (before, after) => {
  if (!before || !after || typeof before !== 'object' || typeof after !== 'object') return [];
  const ignore = new Set(['updatedAt', 'createdAt']);
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].filter((k) => !ignore.has(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
};

/**
 * Writes one immutable audit entry.
 * @param {object} entry { actor (user doc/lean/null for SYSTEM), action, entityType, entityId, entityLabel,
 *                         before, after, metadata, severity?, ipAddress?, userAgent? }
 * @param {object} [opts] { session } - pass the business transaction's session so the log commits with it.
 */
auditLogSchema.statics.record = async function record(entry, { session } = {}) {
  const actor = entry.actor && typeof entry.actor.toObject === 'function' ? entry.actor.toObject() : entry.actor;
  const before = sanitize(entry.before);
  const after = sanitize(entry.after);

  const [log] = await this.create(
    [
      {
        actor: actor?._id,
        actorRole: actor?.role ?? 'SYSTEM',
        actorEmail: actor?.email,
        actorName: actor?.fullName,
        action: entry.action,
        severity:
          entry.severity ??
          (CRITICAL_ACTIONS.has(entry.action) ? AuditSeverity.CRITICAL : WARNING_ACTIONS.has(entry.action) ? AuditSeverity.WARNING : AuditSeverity.INFO),
        entityType: entry.entityType,
        entityId: entry.entityId,
        entityLabel: entry.entityLabel,
        before,
        after,
        changedFields: diffKeys(before, after),
        metadata: sanitize(entry.metadata),
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
      },
    ],
    { session },
  );
  return log;
};

// ---- Immutability -----------------------------------------------------------------------------
const immutable = () => {
  throw new Error('AuditLog entries are immutable and cannot be modified or deleted');
};

auditLogSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne', 'deleteOne', 'deleteMany', 'findOneAndDelete'],
  immutable,
);
auditLogSchema.pre(['updateOne', 'deleteOne'], { document: true, query: false }, immutable);
auditLogSchema.pre('save', function blockResave() {
  if (!this.isNew) immutable();
});

export default mongoose.model('AuditLog', auditLogSchema);
