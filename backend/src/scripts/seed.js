import { DateTime } from 'luxon';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Admin, Announcement, Branch, ClassGroup, Course, Enrollment, Evaluation, OnlineLecture, QuranProgress, RevisionRecord, Schedule, User } from '../models/index.js';
import { AdminLevel, UserRole } from '../constants/enums.js';
import { auditContext } from '../middleware/auditLogger.js';
import * as auth from '../services/auth.service.js';
import * as courses from '../services/course.service.js';
import * as schedules from '../services/schedule.service.js';
import * as lectures from '../services/lecture.service.js';
import * as academic from '../services/academic.service.js';
import * as notifications from '../services/notification.service.js';

/**
 * Idempotent demo seed: `npm run seed`. Safe to re-run (existing records are skipped).
 * Every record is created through the real services so validation, notifications and audit logs behave like production.
 */
if (env.isProd && !process.argv.includes('--force')) {
  console.error('[seed] refusing to seed a production database (use --force to override)');
  process.exit(1);
}

const PASSWORDS = { ADMIN: 'Admin@12345', SHEIKH: 'Sheikh@12345', STUDENT: 'Student@12345', PARENT: 'Parent@12345' };
const SEMESTER = 'Fall 2026';
const credentials = [];

const runAs = (user, fn) =>
  new Promise((resolve, reject) =>
    auditContext({ user, ip: '127.0.0.1', get: () => 'seed-script' }, null, () => fn().then(resolve, reject)),
  );

/** Runs a seed step; a 409 (already exists / conflict) is treated as "already seeded". */
const step = async (label, fn) => {
  try {
    return await fn();
  } catch (err) {
    if (err.statusCode === 409) return null;
    console.warn(`[seed] ${label} skipped: ${err.message}`);
    return null;
  }
};

async function ensureAdmin() {
  const email = 'admin@alitqan.test';
  let admin = await Admin.findOne({ email });
  if (!admin) {
    admin = await Admin.create({ fullName: 'خالد المنصوري (Khaled Al-Mansouri)', email, passwordHash: await User.hashPassword(PASSWORDS.ADMIN), adminLevel: AdminLevel.SUPER });
  }
  credentials.push({ role: 'ADMIN', name: admin.fullName, email, password: PASSWORDS.ADMIN });
  return admin;
}

async function ensureUser(admin, role, data) {
  const email = data.email.toLowerCase();
  let user = await User.findOne({ email });
  if (!user) {
    const created = await runAs(admin, () => auth.createUser(admin, { ...data, role, password: PASSWORDS[role] }));
    user = await User.findById(created._id ?? created.id);
  }
  credentials.push({ role, name: user.fullName, email, password: PASSWORDS[role] });
  return user;
}

const zone = env.schoolTimezone;
const slot = (minutesFromNow) => {
  const start = DateTime.now().setZone(zone).plus({ minutes: minutesFromNow });
  const end = start.plus({ minutes: 60 });
  return start.hasSame(end, 'day') ? { date: start.toISODate(), startTime: start.toFormat('HH:mm'), endTime: end.toFormat('HH:mm') } : null;
};
const tomorrowAt = (hhmm, days = 1) => {
  const d = DateTime.now().setZone(zone).plus({ days });
  const [h, m] = hhmm.split(':').map(Number);
  const e = d.set({ hour: h + 1, minute: m });
  return { date: d.toISODate(), startTime: hhmm, endTime: e.toFormat('HH:mm') };
};
const nextWeekdayAt = (dayName, hhmm) => {
  const weekdays = { MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3, THURSDAY: 4, FRIDAY: 5, SATURDAY: 6, SUNDAY: 7 };
  let d = DateTime.now().setZone(zone).startOf('day');
  while (d.weekday !== weekdays[dayName]) d = d.plus({ days: 1 });
  if (d <= DateTime.now().setZone(zone)) d = d.plus({ days: 7 });
  const [h, m] = hhmm.split(':').map(Number);
  const end = d.set({ hour: h + 1, minute: m });
  return { date: d.toISODate(), startTime: hhmm, endTime: end.toFormat('HH:mm') };
};

try {
  await connectDB();
  const admin = await ensureAdmin();

  // ---------- branches (NFR-09 multi-branch) ----------
  const ensureBranch = async (data) =>
    (await Branch.findOne({ code: data.code })) ?? (await Branch.create(data));
  const branches = {
    cairo: await ensureBranch({ name: 'Main Campus — Cairo', code: 'CAI-01', address: 'Nasr City, Cairo, Egypt', phone: '+20 100 234 5678', timezone: 'Africa/Cairo' }),
    alex: await ensureBranch({ name: 'Alexandria Branch', code: 'ALX-01', address: 'Smouha, Alexandria, Egypt', phone: '+20 100 987 6543', timezone: 'Africa/Cairo' }),
    online: await ensureBranch({ name: 'Online Global Academy', code: 'ONL-01', address: 'Virtual Campus (Worldwide)', timezone: 'UTC' }),
  };

  // ---------- users ----------
  const sheikhs = {
    abdullah: await ensureUser(admin, UserRole.SHEIKH, { fullName: 'الشيخ عبد الله الحربي (Sheikh Abdullah Al-Harbi)', email: 'sheikh.abdullah@alitqan.test', phone: '+20 100 111 2233', branch: branches.cairo._id, qualification: 'Ijazah in Quran recitation (Hafs ʿan ʿĀṣim) — Al-Azhar', specialization: 'Quran memorization (Hifz)', ijazahDetails: 'Connected chain of transmission to the Prophet ﷺ' }),
    yusuf: await ensureUser(admin, UserRole.SHEIKH, { fullName: 'الشيخ يوسف القرشي (Sheikh Yusuf Al-Qurashi)', email: 'sheikh.yusuf@alitqan.test', phone: '+20 100 222 3344', branch: branches.online._id, qualification: 'BA in Qiraat and Tajweed — Al-Azhar', specialization: 'Tajweed and Qiraat', ijazahDetails: 'Ijazah in Tajweed' }),
  };
  const studentData = [
    ['omar', 'عمر الحربي (Omar Al-Harbi)', 'omar.harbi@alitqan.test'],
    ['aisha', 'عائشة الحربي (Aisha Al-Harbi)', 'aisha.harbi@alitqan.test'],
    ['yusuf', 'يوسف حسن (Yusuf Hassan)', 'yusuf.hassan@alitqan.test'],
    ['maryam', 'مريم خالد (Maryam Khalid)', 'maryam.khalid@alitqan.test'],
  ];
  const students = {};
  for (const [key, fullName, email] of studentData) {
    students[key] = await ensureUser(admin, UserRole.STUDENT, { fullName, email, currentSemester: SEMESTER, dateOfBirth: '2013-05-14' });
  }
  const parents = {
    harbi: await ensureUser(admin, UserRole.PARENT, { fullName: 'محمد الحربي (Mohammed Al-Harbi)', email: 'parent.harbi@alitqan.test', relationType: 'FATHER', phone: '+20 101 333 4455' }),
    hassan: await ensureUser(admin, UserRole.PARENT, { fullName: 'أمينة حسن (Amina Hassan)', email: 'parent.hassan@alitqan.test', relationType: 'MOTHER', phone: '+20 101 444 5566' }),
  };
  for (const [parent, kids] of [[parents.harbi, ['omar', 'aisha']], [parents.hassan, ['yusuf']]]) {
    for (const key of kids) await step(`link ${key}`, () => runAs(parent, () => auth.linkChildAccount(parent, students[key].email, { autoApprove: true })));
  }

  // ---------- courses, groups, assignments, enrollment ----------
  const ensureCourse = async (data) =>
    (await Course.findOne({ title: data.title, semester: SEMESTER })) ??
    (await runAs(admin, () => courses.createCourse(admin, { ...data, semester: SEMESTER })).then((c) => Course.findById(c._id ?? c.id)));

  const hifz = await ensureCourse({ title: 'تحفيظ جزء عمّ — Hifz of Juz Amma', description: 'Memorization of Juz Amma with weekly revision.', category: 'QURAN_MEMORIZATION', branch: branches.cairo._id, totalCapacity: 20, groups: [{ groupName: 'Group A', maxStudents: 10 }, { groupName: 'Group B', maxStudents: 10 }] });
  const tajweed = await ensureCourse({ title: 'أحكام التجويد — Tajweed Fundamentals', description: 'Rules of Tajweed with live recitation practice.', category: 'TAJWEED', branch: branches.online._id, totalCapacity: 10, groups: [{ groupName: 'Group A', maxStudents: 10 }] });

  const groupOf = (course, name = 'Group A') => ClassGroup.findOne({ course: course._id, groupName: name });
  const hifzA = await groupOf(hifz);
  const hifzB = await groupOf(hifz, 'Group B');
  const tajweedA = await groupOf(tajweed);

  await step('assign abdullah', () => runAs(admin, () => courses.assignSheikh(admin, { sheikhId: sheikhs.abdullah._id, courseId: hifz._id, groupIds: [hifzA._id, hifzB._id] })));
  await step('assign yusuf', () => runAs(admin, () => courses.assignSheikh(admin, { sheikhId: sheikhs.yusuf._id, courseId: tajweed._id, groupIds: [tajweedA._id] })));

  const enrollments = [['omar', hifzA], ['aisha', hifzA], ['yusuf', hifzB], ['maryam', hifzB], ['omar', tajweedA], ['yusuf', tajweedA], ['maryam', tajweedA]];
  for (const [key, group] of enrollments) {
    if (!(await Enrollment.exists({ student: students[key]._id, classGroup: group._id }))) {
      await step(`enroll ${key}`, () => runAs(admin, () => courses.enrollStudent(admin, { studentId: students[key]._id, classGroupId: group._id })));
    }
  }

  // ---------- weekly schedules (conflict-free) ----------
  const weekly = [[hifzA, 'SATURDAY', '16:00', '17:00'], [hifzB, 'SUNDAY', '16:00', '17:00'], [tajweedA, 'MONDAY', '16:00', '17:00']];
  for (const [group, dayOfWeek, startTime, endTime] of weekly) {
    if (!(await Schedule.exists({ classGroup: group._id, semester: SEMESTER, dayOfWeek, startTime }))) {
      await step('schedule', () => runAs(admin, () => schedules.createSchedule(admin, { classGroupId: group._id, semester: SEMESTER, dayOfWeek, startTime, endTime })));
    }
  }

  // ---------- online lectures (Meet links are generated by the service) ----------
  const lectureSpecs = [
    [hifzA, sheikhs.abdullah, 'الدرس ١ — سورة النبأ | Lesson 1 — Surah An-Naba', nextWeekdayAt('SATURDAY', '16:00')],
    [hifzB, sheikhs.abdullah, 'الدرس ٢ — سورة النازعات | Lesson 2 — Surah An-Nazi‘at', nextWeekdayAt('SUNDAY', '16:00')],
    [tajweedA, sheikhs.yusuf, 'مخارج الحروف | Makharij al-Huruf', nextWeekdayAt('MONDAY', '16:00')],
  ];
  for (const [group, sheikh, topic, when] of lectureSpecs) {
    if (!(await OnlineLecture.exists({ classGroup: group._id, topic }))) {
      await step('lecture', () => runAs(sheikh, () => lectures.createLecture(sheikh, { classGroupId: group._id, topic, ...when })));
    }
  }

  // ---------- academic records (recorded by the Sheikhs) ----------
  const abdullah = sheikhs.abdullah;
  await runAs(abdullah, async () => {
    for (const [key, score, feedback] of [['omar', 92, 'Excellent fluency, minor ghunnah mistakes.'], ['aisha', 88, 'Very good memorization; revise Madd rules.']]) {
      const title = 'Monthly recitation test';
      const exists = await Evaluation.exists({ student: students[key]._id, title });
      if (!exists) await step('evaluation', () => academic.recordEvaluation(abdullah, { studentId: students[key]._id, courseId: hifz._id, title, evaluationType: 'RECITATION', score, maxScore: 100, feedback }));
    }
    const progress = [['omar', 114, 6, 3.5, true], ['omar', 113, 5, 3.5, true], ['aisha', 112, 4, 2, false]];
    for (const [key, surahNumber, toAyah, completedJuzCount, targetMet] of progress) {
      if (!(await QuranProgress.exists({ student: students[key]._id, surahNumber }))) {
        await step('quran progress', () => academic.updateQuranProgress(abdullah, { studentId: students[key]._id, courseId: hifz._id, surahNumber, fromAyah: 1, toAyah, completedJuzCount, tajweedRating: 'GOOD', targetMet }));
      }
    }
    if (!(await RevisionRecord.exists({ student: students.omar._id, surahNumber: 114 }))) {
      await step('revision', () => academic.planRevision(abdullah, { studentId: students.omar._id, courseId: hifz._id, surahNumber: 114, fromAyah: 1, toAyah: 6, revisionType: 'SABQI', dueDate: DateTime.now().setZone(zone).plus({ days: 1 }).toJSDate(), notes: 'Revise Surah An-Nas before the next lesson.' }));
    }
  });

  // ---------- announcements ----------
  if (!(await Announcement.exists({ title: 'مرحباً بكم — Welcome to Fall 2026' }))) {
    await step('announcement', () => runAs(admin, () => notifications.broadcastAnnouncement(admin, { title: 'مرحباً بكم — Welcome to Fall 2026', content: 'Classes begin this week. Please check your schedule and join lectures from your dashboard. بارك الله فيكم.', targetAudience: 'ALL' })));
  }

  console.info('\n[seed] done. Test accounts:\n');
  console.table(credentials);
  console.info(`API: http://localhost:${env.port}/api/v1   Health: http://localhost:${env.port}/api/health\n`);
} catch (err) {
  console.error('[seed] failed:', err);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
