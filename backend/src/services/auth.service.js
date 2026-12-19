import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';
import { escapeRegex, snapshot, toBool } from '../utils/helpers.js';
import { parsePagination, paginated } from '../utils/response.js';
import { User, Admin, Sheikh, Student, Parent, ParentChildLink } from '../models/index.js';
import { recordAudit } from '../middleware/auditLogger.js';
import { notifyUser } from './notification.service.js';
import { sendMail } from './mail.service.js';
import { AdminLevel, AuditAction, AuditEntity, NotificationType, UserRole } from '../constants/enums.js';

const MODEL_BY_ROLE = {
  [UserRole.ADMIN]: Admin,
  [UserRole.SHEIKH]: Sheikh,
  [UserRole.STUDENT]: Student,
  [UserRole.PARENT]: Parent,
};
const SELF_REGISTER_ROLES = [UserRole.STUDENT, UserRole.SHEIKH, UserRole.PARENT];
const COMMON_FIELDS = ['fullName', 'phone', 'branch'];
const ROLE_FIELDS = {
  [UserRole.ADMIN]: ['adminLevel'],
  [UserRole.SHEIKH]: ['qualification', 'specialization', 'ijazahDetails'],
  [UserRole.STUDENT]: ['dateOfBirth', 'currentSemester', 'memorizationLevel'],
  [UserRole.PARENT]: ['relationType'],
};

const pick = (source, keys) => Object.fromEntries(keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));
// Used to keep login timing constant when the e-mail does not exist (prevents account enumeration).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-1', 10);

export const signToken = (user) => jwt.sign({ sub: String(user._id), role: user.role }, env.jwtSecret, { algorithm: 'HS256', expiresIn: env.jwtExpiresIn });

async function createAccount(data, role) {
  const Model = MODEL_BY_ROLE[role];
  const email = String(data.email ?? '').toLowerCase().trim();
  if (await User.exists({ email })) throw new AppError('This e-mail is already in use', 409);
  const passwordHash = await User.hashPassword(data.password);
  const user = new Model({ email, passwordHash, ...pick(data, [...COMMON_FIELDS, ...ROLE_FIELDS[role]]) });
  await user.save();
  return user;
}

// ---- FR-01 Registration / login -----------------------------------------------------------------
export async function register(data) {
  const role = String(data.role ?? '').toUpperCase();
  if (!SELF_REGISTER_ROLES.includes(role)) throw new AppError('Self-registration is available for Student, Sheikh and Parent accounts only', 400);
  const user = await createAccount(data, role);
  return { user: user.toJSON(), token: signToken(user) };
}

export async function login(email, password) {
  const user = await User.findByEmailWithPassword(email);
  const hash = user?.passwordHash ?? DUMMY_HASH;
  const matches = await bcrypt.compare(String(password ?? ''), hash);
  if (!user || !matches || !user.canLogin()) throw new AppError('Invalid credentials or inactive account', 401);

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  return { user: user.toJSON(), token: signToken(user) };
}

export const getProfile = (user) => user.toJSON();

export async function updateOwnProfile(user, data) {
  user.set(pick(data, [...COMMON_FIELDS, ...ROLE_FIELDS[user.role].filter((f) => f !== 'adminLevel')]));
  await user.save();
  return user.toJSON();
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !(await user.verifyPassword(currentPassword))) throw new AppError('Current password is incorrect', 400);
  await user.setPassword(newPassword);
  await user.save();
  return { changed: true };
}

// ---- FR-02 Password reset (SD-03) ---------------------------------------------------------------
/**
 * Always resolves the same way whether or not the e-mail exists. `devResetToken` is only present outside
 * production when SMTP is not configured, so the flow can be exercised without a mail server.
 */
export async function requestPasswordReset(email) {
  const emailEnabled = env.resend.enabled || env.smtp.enabled;
  if (env.isProd && !emailEnabled) {
    throw new AppError('Password-reset email is temporarily unavailable', 503);
  }
  const user = await User.findOne({ email: String(email ?? '').toLowerCase().trim() });
  if (!user || !user.canLogin()) return { delivered: false };

  const otp = user.createPasswordResetOtp();
  await user.save({ validateBeforeSave: false });

  try {
    const { delivered } = await sendMail({
      to: user.email,
      subject: 'Your Quran School password reset code',
      text: `Hello ${user.fullName},\n\nYour password reset code is ${otp}. It expires in ${env.passwordResetExpiresMinutes} minutes.\n\nIf you did not request this, ignore this message.`,
    });
    return { delivered, ...(!env.isProd && !delivered ? { devResetCode: otp } : {}) };
  } catch (error) {
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    throw error;
  }
}

export async function resetPassword(rawToken, newPassword) {
  const user = await User.findByResetToken(rawToken);
  if (!user) throw new AppError('Reset link is invalid or has expired', 400);
  await user.setPassword(newPassword);
  await user.save();
  return { reset: true };
}

export async function resetPasswordWithOtp(email, otp, newPassword) {
  const user = await User.findByPasswordResetOtp(email, otp);
  if (!user) throw new AppError('Reset code is invalid or has expired', 400);
  await user.setPassword(newPassword);
  await user.save();
  return { reset: true };
}

// ---- FR-04 User administration (UC-04, SD-04) ---------------------------------------------------
const assertCanManage = (actor, target) => {
  if (target.role === UserRole.ADMIN && String(target._id) !== String(actor._id) && actor.adminLevel !== AdminLevel.SUPER) {
    throw new AppError('Only a super admin can manage other admin accounts', 403);
  }
};

const assertNotLastActiveAdmin = async (target) => {
  if (target.role !== UserRole.ADMIN || !target.isActive) return;
  const others = await Admin.countDocuments({ isActive: true, _id: { $ne: target._id } });
  if (others === 0) throw new AppError('Cannot remove or deactivate the last active admin', 409);
};

export async function createUser(admin, data) {
  const role = String(data.role ?? '').toUpperCase();
  if (!MODEL_BY_ROLE[role]) throw new AppError('Invalid role', 400);
  if (role === UserRole.ADMIN && admin.adminLevel !== AdminLevel.SUPER) throw new AppError('Only a super admin can create admin accounts', 403);

  const user = await createAccount(data, role);
  await recordAudit({ action: AuditAction.USER_CREATED, entityType: AuditEntity.User, entityId: user._id, entityLabel: `${user.fullName} (${role})`, after: user });
  return user.toJSON();
}

export async function updateUser(admin, userId, data) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  assertCanManage(admin, user);

  const before = snapshot(user);
  if (data.adminLevel !== undefined && admin.adminLevel !== AdminLevel.SUPER) {
    throw new AppError('Only a super admin can change admin level', 403);
  }
  const roleFields = user.role === UserRole.ADMIN && admin.adminLevel !== AdminLevel.SUPER
    ? ROLE_FIELDS[user.role].filter((f) => f !== 'adminLevel')
    : ROLE_FIELDS[user.role];
  const updates = pick(data, [...COMMON_FIELDS, ...roleFields]);
  if (updates.branch === null) { user.branch = undefined; delete updates.branch; }
  user.set(updates);
  if (data.email) user.email = data.email;
  if (data.password) await user.setPassword(data.password);
  await user.save();

  await recordAudit({
    action: AuditAction.USER_UPDATED,
    entityType: AuditEntity.User,
    entityId: user._id,
    entityLabel: `${user.fullName} (${user.role})`,
    before,
    after: user,
    metadata: data.password ? { passwordReset: true } : undefined,
  });
  return user.toJSON();
}

export async function setUserActive(admin, userId, isActive) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  assertCanManage(admin, user);
  if (!isActive) {
    if (String(user._id) === String(admin._id)) throw new AppError('You cannot deactivate your own account', 409);
    await assertNotLastActiveAdmin(user);
  }
  const before = snapshot(user);
  user.setActive(isActive);
  await user.save();

  await recordAudit({
    action: isActive ? AuditAction.USER_REACTIVATED : AuditAction.USER_DEACTIVATED,
    entityType: AuditEntity.User,
    entityId: user._id,
    entityLabel: `${user.fullName} (${user.role})`,
    before,
    after: user,
  });
  return user.toJSON();
}

export async function deleteUser(admin, userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  assertCanManage(admin, user);
  if (String(user._id) === String(admin._id)) throw new AppError('You cannot delete your own account', 409);
  await assertNotLastActiveAdmin(user);

  const before = snapshot(user);
  await user.deleteOne(); // document middleware cascades the user's owned records
  await recordAudit({ action: AuditAction.USER_DELETED, entityType: AuditEntity.User, entityId: before._id, entityLabel: `${before.fullName} (${before.role})`, before });
  return { deleted: true };
}

export async function listUsers(query = {}) {
  const pg = parsePagination(query);
  const filter = {};
  if (query.role) filter.role = String(query.role).toUpperCase();
  if (query.branch) filter.branch = query.branch;
  const active = toBool(query.isActive);
  if (active !== undefined) filter.isActive = active;
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ fullName: rx }, { email: rx }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).populate('branch', 'name code').sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);
  return paginated(items.map((u) => u.toJSON()), pg, total);
}

export async function getUserById(userId) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  return user.toJSON();
}

// ---- FR-05 Child account linking (UC-05, SD-05) -------------------------------------------------
export async function linkChildAccount(parent, studentEmail, { autoApprove = false } = {}) {
  const student = await Student.findOne({ email: String(studentEmail ?? '').toLowerCase().trim(), isActive: true });
  if (!student) throw new AppError('No active student account found with this e-mail', 404);

  let link = await ParentChildLink.findOne({ parent: parent._id, student: student._id });
  if (link?.isActive && link.status !== 'PENDING' && link.status !== 'REJECTED') {
    throw new AppError('This student is already linked to your account', 409);
  }
  if (link?.status === 'PENDING' && !autoApprove) {
    throw new AppError('A link request is already pending for this student', 409);
  }

  const nextStatus = autoApprove ? 'APPROVED' : 'PENDING';
  const nextActive = autoApprove;
  if (link) {
    link.status = nextStatus;
    link.isActive = nextActive;
    link.linkedAt = new Date();
    link.respondedAt = autoApprove ? new Date() : undefined;
    await link.save();
  } else {
    link = await ParentChildLink.create({
      parent: parent._id,
      student: student._id,
      status: nextStatus,
      isActive: nextActive,
      respondedAt: autoApprove ? new Date() : undefined,
    });
  }

  await notifyUser(student._id, {
    type: NotificationType.LINK,
    title: autoApprove ? 'Parent account linked' : 'Parent link request',
    message: autoApprove
      ? `${parent.fullName} (${parent.relationType?.toLowerCase() ?? 'guardian'}) linked their account to yours.`
      : `${parent.fullName} (${parent.relationType?.toLowerCase() ?? 'guardian'}) requested to link their account to yours. Open Linked parents to approve or reject.`,
    relatedModel: 'ParentChildLink',
    relatedId: link._id,
  });
  return { link, student: student.toJSON() };
}

export async function respondToParentLink(student, linkId, status) {
  if (!['APPROVED', 'REJECTED'].includes(status)) throw new AppError('Invalid status', 400);
  const link = await ParentChildLink.findOne({ _id: linkId, student: student._id });
  if (!link) throw new AppError('Parent link request not found', 404);
  if (link.status !== 'PENDING') throw new AppError('This link request has already been answered', 409);

  link.status = status;
  link.isActive = status === 'APPROVED';
  link.respondedAt = new Date();
  if (status === 'APPROVED') link.linkedAt = new Date();
  await link.save();

  await notifyUser(link.parent, {
    type: NotificationType.LINK,
    title: status === 'APPROVED' ? 'Child link approved' : 'Child link rejected',
    message: status === 'APPROVED'
      ? `${student.fullName} approved your link request.`
      : `${student.fullName} rejected your link request.`,
    relatedModel: 'ParentChildLink',
    relatedId: link._id,
  });
  return link.toJSON();
}

export async function unlinkParentByStudent(student, linkId) {
  const link = await ParentChildLink.findOne({ _id: linkId, student: student._id, isActive: true });
  if (!link) throw new AppError('Link not found', 404);
  link.isActive = false;
  link.status = 'REJECTED';
  link.respondedAt = new Date();
  await link.save();
  await notifyUser(link.parent, {
    type: NotificationType.LINK,
    title: 'Parent link removed',
    message: `${student.fullName} removed the link to your account.`,
    relatedModel: 'ParentChildLink',
    relatedId: link._id,
  });
  return { unlinked: true };
}

export async function unlinkChild(actor, studentId, parentId = actor._id) {
  const isOwnLink = actor.role === UserRole.PARENT && String(parentId) === String(actor._id);
  if (actor.role !== UserRole.ADMIN && !isOwnLink) throw new AppError('You cannot remove this link', 403);
  const link = await ParentChildLink.findOne({ parent: parentId, student: studentId, $or: [{ isActive: true }, { status: 'PENDING' }] });
  if (!link) throw new AppError('Link not found', 404);
  link.isActive = false;
  link.status = 'REJECTED';
  link.respondedAt = new Date();
  await link.save();
  return { unlinked: true };
}

export async function listChildren(parent) {
  const links = await ParentChildLink.find({ parent: parent._id, $or: [{ isActive: true }, { status: 'PENDING' }] })
    .populate('student', 'fullName email currentSemester memorizationLevel pointsBalance');
  return links.map((l) => ({ linkId: l._id, linkedAt: l.linkedAt, status: l.status ?? 'APPROVED', student: l.student }));
}

export async function listParentsOf(student) {
  const links = await ParentChildLink.find({ student: student._id, $or: [{ isActive: true }, { status: 'PENDING' }] })
    .populate('parent', 'fullName email phone relationType');
  return links.map((l) => ({ linkId: l._id, linkedAt: l.linkedAt, status: l.status ?? 'APPROVED', parent: l.parent }));
}
