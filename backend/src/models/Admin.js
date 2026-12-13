import mongoose from 'mongoose';
import User from './User.js';
import { UserRole, ADMIN_LEVELS, AdminLevel } from '../constants/enums.js';

const adminSchema = new mongoose.Schema({
  adminLevel: { type: String, enum: ADMIN_LEVELS, default: AdminLevel.STANDARD },
});

// Admin operations (createUser, createCourse, assignSheikh, enrollStudent, manageSchedule,
// createAnnouncement ...) are implemented in the service layer and guarded by RBAC (FR-03).
const Admin = User.discriminator('Admin', adminSchema, { value: UserRole.ADMIN });
export default Admin;
