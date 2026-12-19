import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const raw = process.env;

const required = (key) => {
  const value = raw[key];
  if (value === undefined || String(value).trim() === '') {
    throw new Error(`[env] Missing required environment variable: ${key}`);
  }
  return String(value).trim();
};

const int = (key, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) => {
  const value = raw[key] === undefined || raw[key] === '' ? fallback : Number(raw[key]);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`[env] ${key} must be an integer between ${min} and ${max}`);
  }
  return value;
};

const bool = (key, fallback) => {
  if (raw[key] === undefined || raw[key] === '') return fallback;
  return ['true', '1', 'yes'].includes(String(raw[key]).toLowerCase());
};

const nodeEnv = raw.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

const mongoUri = required('MONGODB_URI');
if (!/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
  throw new Error('[env] MONGODB_URI must start with mongodb:// or mongodb+srv://');
}
if (mongoUri.includes('<db_password>')) {
  throw new Error('[env] MONGODB_URI still contains the <db_password> placeholder. Put your real Atlas password in backend/.env');
}

const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < (isProd ? 32 : 16)) {
  throw new Error(`[env] JWT_SECRET is too short (minimum ${isProd ? 32 : 16} characters)`);
}

const google = {
  clientId: raw.GOOGLE_CLIENT_ID || '',
  clientSecret: raw.GOOGLE_CLIENT_SECRET || '',
  refreshToken: raw.GOOGLE_REFRESH_TOKEN || '',
  calendarId: raw.GOOGLE_CALENDAR_ID || 'primary',
};
google.enabled = Boolean(google.clientId && google.clientSecret && google.refreshToken);

const smtp = {
  host: String(raw.SMTP_HOST ?? '').trim(),
  port: int('SMTP_PORT', 587, { min: 1, max: 65535 }),
  secure: bool('SMTP_SECURE', false),
  user: String(raw.SMTP_USER ?? '').trim(),
  pass: String(raw.SMTP_PASS ?? '').trim(),
  from: String(raw.SMTP_FROM || raw.SMTP_USER || 'Quran School <no-reply@quran-school.local>').trim(),
};
const smtpCredentials = [smtp.host, smtp.user, smtp.pass];
if (smtpCredentials.some(Boolean) && !smtpCredentials.every(Boolean)) {
  throw new Error('[env] SMTP_HOST, SMTP_USER, and SMTP_PASS must all be configured to enable SMTP');
}
smtp.enabled = smtpCredentials.every(Boolean);

const resend = {
  apiKey: String(raw.RESEND_API_KEY ?? '').trim(),
  from: String(raw.RESEND_FROM ?? '').trim(),
};
if (Boolean(resend.apiKey) !== Boolean(resend.from)) {
  throw new Error('[env] RESEND_API_KEY and RESEND_FROM must both be configured to enable Resend');
}
resend.enabled = Boolean(resend.apiKey && resend.from);

const env = Object.freeze({
  nodeEnv,
  isProd,
  port: int('PORT', 5000, { min: 1, max: 65535 }),
  clientUrl: raw.CLIENT_URL || 'http://localhost:5173',

  mongoUri,
  mongoAutoIndex: bool('MONGO_AUTO_INDEX', true),

  jwtSecret,
  jwtExpiresIn: raw.JWT_EXPIRES_IN || '1d',
  bcryptSaltRounds: int('BCRYPT_SALT_ROUNDS', 12, { min: 10, max: 15 }),
  passwordResetExpiresMinutes: int('PASSWORD_RESET_EXPIRES_MINUTES', 10, { min: 5, max: 1440 }),

  schoolTimezone: raw.SCHOOL_TIMEZONE || 'Africa/Cairo',
  lectureJoinWindowMinutes: int('LECTURE_JOIN_WINDOW_MINUTES', 15, { min: 0, max: 120 }),
  reminderMinutesBefore: int('REMINDER_MINUTES_BEFORE', 30, { min: 1, max: 1440 }),
  reminderCron: raw.REMINDER_CRON || '* * * * *',

  google: Object.freeze(google),
  smtp: Object.freeze(smtp),
  resend: Object.freeze(resend),

  uploadDir: raw.UPLOAD_DIR || 'uploads',
  maxUploadMb: int('MAX_UPLOAD_MB', 25, { min: 1, max: 200 }),
});

export default env;
