import { connectDB, disconnectDB } from '../config/db.js';
import { Admin, User } from '../models/index.js';
import { AdminLevel } from '../constants/enums.js';

// Reads ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD from backend/.env (the password never goes on the command line).
const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

try {
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first');
  }
  await connectDB();
  if (await User.exists({ email: ADMIN_EMAIL.toLowerCase().trim() })) throw new Error('A user with this e-mail already exists');

  const admin = await Admin.create({
    fullName: ADMIN_NAME,
    email: ADMIN_EMAIL,
    passwordHash: await User.hashPassword(ADMIN_PASSWORD),
    adminLevel: AdminLevel.SUPER,
  });
  console.info(`[seed] super admin created: ${admin.email}`);
} catch (err) {
  console.error('[seed] failed:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
