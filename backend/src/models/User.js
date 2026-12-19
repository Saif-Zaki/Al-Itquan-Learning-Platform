import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';

const { Schema } = mongoose;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9\s-]{7,20}$/;
// >= 8 chars, at least one letter and one digit, <= 72 chars (bcrypt input limit)
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

/**
 * Abstract base class «User» (Class Diagram, Module A).
 * Admin / Sheikh / Student / Parent are Mongoose discriminators stored in the same `users` collection;
 * the discriminator key is `role` and takes the UserRole enum values. The registry of discriminators
 * rejects any role outside {ADMIN, SHEIKH, STUDENT, PARENT}.
 *
 * Diagram operations map to the service layer (Phase 2):
 *   register() -> AuthService.register, login() -> AuthService.login (uses verifyPassword),
 *   resetPassword() -> AuthService.resetPassword (uses reset tokens or email OTPs / setPassword),
 *   viewDashboard() -> role-based dashboard endpoints.
 */
const userSchema = new Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [120, 'Full name must be at most 120 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [EMAIL_RE, 'Please provide a valid email address'],
    },
    passwordHash: { type: String, required: true, select: false }, // NFR-03: salted hash only
    phone: { type: String, trim: true, match: [PHONE_RE, 'Please provide a valid phone number'] },
    branch: { type: Schema.Types.ObjectId, ref: 'Branch', index: true }, // optional multi-branch link (NFR-09)
    isActive: { type: Boolean, default: true },
    deactivatedAt: { type: Date },
    lastLoginAt: { type: Date },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  {
    discriminatorKey: 'role',
    collection: 'users',
    timestamps: true, // createdAt (Class Diagram doc) + updatedAt
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        return ret;
      },
    },
    toObject: { virtuals: true },
  },
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ fullName: 'text', email: 'text' });

// ---- Password handling ----------------------------------------------------------------------
userSchema.statics.assertPasswordPolicy = function assertPasswordPolicy(plain) {
  if (typeof plain !== 'string' || !PASSWORD_RE.test(plain)) {
    throw new AppError('Password must be 8-72 characters and contain at least one letter and one number', 400);
  }
};

userSchema.statics.hashPassword = async function hashPassword(plain) {
  this.assertPasswordPolicy(plain);
  return bcrypt.hash(plain, env.bcryptSaltRounds);
};

/** Sets a new salted hash and invalidates any outstanding reset token. Caller must save(). */
userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await this.constructor.hashPassword(plain);
  this.passwordResetTokenHash = undefined;
  this.passwordResetExpires = undefined;
};

/** SD-02 verifyPasswordHash(). Requires the document to be loaded with `.select('+passwordHash')`. */
userSchema.methods.verifyPassword = async function verifyPassword(plain) {
  if (!this.passwordHash) throw new Error('passwordHash not loaded; query with .select("+passwordHash")');
  return bcrypt.compare(String(plain ?? ''), this.passwordHash);
};

/** Login lookup used by SD-02: includes the hash, case-insensitive on email. */
userSchema.statics.findByEmailWithPassword = function findByEmailWithPassword(email) {
  return this.findOne({ email: String(email ?? '').toLowerCase().trim() }).select('+passwordHash');
};

/** SD-03: returns a high-entropy reset token for legacy links; only its SHA-256 is stored. Caller must save(). */
userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.passwordResetExpires = new Date(Date.now() + env.passwordResetExpiresMinutes * 60_000);
  return rawToken;
};

userSchema.methods.createPasswordResetOtp = function createPasswordResetOtp() {
  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  this.passwordResetTokenHash = crypto.createHmac('sha256', env.jwtSecret).update(otp).digest('hex');
  this.passwordResetExpires = new Date(Date.now() + env.passwordResetExpiresMinutes * 60_000);
  return otp;
};

userSchema.statics.findByResetToken = function findByResetToken(rawToken) {
  const hash = crypto.createHash('sha256').update(String(rawToken ?? '')).digest('hex');
  return this.findOne({ isActive: true, passwordResetTokenHash: hash, passwordResetExpires: { $gt: new Date() } }).select(
    '+passwordResetTokenHash +passwordResetExpires',
  );
};

userSchema.statics.findByPasswordResetOtp = function findByPasswordResetOtp(email, otp) {
  const hash = crypto.createHmac('sha256', env.jwtSecret).update(String(otp ?? '')).digest('hex');
  return this.findOne({
    email: String(email ?? '').toLowerCase().trim(),
    isActive: true,
    passwordResetTokenHash: hash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpires');
};

// ---- Account state (SD-04: deactivateUser -> setActive(false)) -------------------------------
userSchema.methods.setActive = function setActive(flag) {
  this.isActive = Boolean(flag);
  this.deactivatedAt = this.isActive ? undefined : new Date();
  return this;
};

userSchema.methods.canLogin = function canLogin() {
  return this.isActive === true;
};

// ---- Composition cleanup: a user's notifications live and die with the user -------------------
// NOTE: always delete with `doc.deleteOne()` (document middleware), never `Model.deleteOne()`,
// so cascades run. AuditLog entries are intentionally preserved (they snapshot actor identity).
userSchema.pre('deleteOne', { document: true, query: false }, async function cleanupUser() {
  await mongoose.model('Notification').deleteMany({ recipient: this._id }, { session: this.$session() });
});

const User = mongoose.model('User', userSchema);
export default User;
