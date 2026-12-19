import AppError from '../utils/AppError.js';
import { escapeRegex, snapshot, toBool } from '../utils/helpers.js';
import { parsePagination, paginated } from '../utils/response.js';
import { Branch, Course, User } from '../models/index.js';
import { recordAudit } from '../middleware/auditLogger.js';
import { AuditAction, AuditEntity } from '../constants/enums.js';

export async function listPublicBranches() {
  return Branch.find({ isActive: true }).select('name code timezone').sort({ name: 1 }).lean();
}

export async function listBranches(query = {}) {
  const pg = parsePagination(query, { defaultLimit: 50 });
  const filter = {};
  const active = toBool(query.isActive);
  if (active !== undefined) filter.isActive = active;
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ name: rx }, { code: rx }, { address: rx }];
  }
  const [items, total] = await Promise.all([
    Branch.find(filter).sort({ name: 1 }).skip(pg.skip).limit(pg.limit).lean(),
    Branch.countDocuments(filter),
  ]);
  const counts = await Promise.all(
    items.map(async (b) => {
      const [usersCount, coursesCount] = await Promise.all([
        User.countDocuments({ branch: b._id }),
        Course.countDocuments({ branch: b._id }),
      ]);
      return { ...b, usersCount, coursesCount };
    }),
  );
  return paginated(counts, pg, total);
}

export async function createBranch(data) {
  const code = String(data.code ?? '').trim().toUpperCase();
  if (await Branch.exists({ code })) throw new AppError('A branch with this code already exists', 409);
  const branch = await Branch.create({
    name: data.name,
    code,
    address: data.address,
    phone: data.phone,
    timezone: data.timezone || 'Africa/Cairo',
    isActive: data.isActive ?? true,
  });
  await recordAudit({
    action: AuditAction.BRANCH_CREATED,
    entityType: AuditEntity.Branch,
    entityId: branch._id,
    entityLabel: `${branch.name} (${branch.code})`,
    after: branch,
  });
  return branch.toJSON();
}

export async function updateBranch(branchId, data) {
  const branch = await Branch.findById(branchId);
  if (!branch) throw new AppError('Branch not found', 404);
  const before = snapshot(branch);
  if (data.code !== undefined) {
    const nextCode = String(data.code).trim().toUpperCase();
    if (nextCode !== branch.code && (await Branch.exists({ code: nextCode, _id: { $ne: branch._id } }))) {
      throw new AppError('A branch with this code already exists', 409);
    }
    branch.code = nextCode;
  }
  for (const field of ['name', 'address', 'phone', 'timezone', 'isActive']) {
    if (data[field] !== undefined) branch[field] = data[field];
  }
  await branch.save();
  await recordAudit({
    action: AuditAction.BRANCH_UPDATED,
    entityType: AuditEntity.Branch,
    entityId: branch._id,
    entityLabel: `${branch.name} (${branch.code})`,
    before,
    after: branch,
  });
  return branch.toJSON();
}

export async function deleteBranch(branchId) {
  const branch = await Branch.findById(branchId);
  if (!branch) throw new AppError('Branch not found', 404);
  const [usersCount, coursesCount] = await Promise.all([
    User.countDocuments({ branch: branch._id }),
    Course.countDocuments({ branch: branch._id }),
  ]);
  if (usersCount || coursesCount) {
    throw new AppError('Branch still has assigned users or courses. Deactivate it or reassign them first.', 409);
  }
  const before = snapshot(branch);
  await branch.deleteOne();
  await recordAudit({
    action: AuditAction.BRANCH_DELETED,
    entityType: AuditEntity.Branch,
    entityId: before._id,
    entityLabel: `${before.name} (${before.code})`,
    before,
  });
  return { deleted: true };
}
