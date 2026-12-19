import cron from 'node-cron';
import env from '../config/env.js';
import { OnlineLecture, Notification, User } from '../models/index.js';
import { getGroupMemberIds } from '../services/notification.service.js';
import { runRevisionMaintenance } from '../services/academic.service.js';
import { sendMail } from '../services/mail.service.js';
import { uniqueIds } from '../utils/helpers.js';
import { formatLocal } from '../utils/time.js';
import { NotificationType } from '../constants/enums.js';

const log = (...args) => console.info('[timer]', ...args);
let lectureCycleRunning = false;
let tasks = [];

/**
 * One Timer cycle (SD-20, FR-21):
 *  1. advance lecture statuses (SCHEDULED -> ONGOING -> COMPLETED)
 *  2. findUpcomingLectures(): lectures starting within REMINDER_MINUTES_BEFORE that were not reminded yet
 *  3. send every enrolled student and the Sheikh a REMINDER notification without exposing the meeting link
 * Idempotent: lecture.reminderSentAt plus a per-recipient dedupeKey prevent double sending.
 */
export async function runReminderCycle(now = new Date()) {
  const stats = { statusesCompleted: 0, statusesOngoing: 0, lecturesReminded: 0, notificationsSent: 0, failures: 0 };

  const sync = await OnlineLecture.syncStatuses(now);
  stats.statusesCompleted = sync.completed;
  stats.statusesOngoing = sync.ongoing;

  const lectures = await OnlineLecture.findUpcoming(env.reminderMinutesBefore, now); // includes +googleMeetLink
  for (const lecture of lectures) {
    try {
      if (!lecture.googleMeetLink) await lecture.generateMeetLink();
      const { students, teachers } = await getGroupMemberIds(lecture.classGroup);
      const recipients = uniqueIds([...students, ...teachers]);

      const minutes = Math.max(1, Math.round((lecture.startsAt.getTime() - now.getTime()) / 60_000));
      const startsLocal = formatLocal(lecture.startsAt, env.schoolTimezone, 'HH:mm');
      const linkText = lecture.googleMeetLink ? ` Join link: ${lecture.googleMeetLink}` : ' Open lecture details to join when the link is available.';
      const message = `"${lecture.topic}" starts in about ${minutes} minute(s) at ${startsLocal}.${linkText}`;
      const sent = await Notification.notifyMany(
        recipients,
        {
          type: NotificationType.REMINDER,
          title: 'Lecture starting soon',
          message,
          relatedModel: 'OnlineLecture',
          relatedId: lecture._id,
        },
        { dedupePrefix: `REMINDER:${lecture._id}:${lecture.startsAt.getTime()}` },
      );

      if ((env.resend.enabled || env.smtp.enabled) && sent.length) {
        const users = await User.find({ _id: { $in: sent.map((n) => n.recipient) }, isActive: true }).select('email fullName').lean();
        for (const recipient of users) {
          try {
            await sendMail({
              to: recipient.email,
              subject: `Reminder: ${lecture.topic} starts soon`,
              text: `Hello ${recipient.fullName},\n\n${message}\n`,
            });
          } catch (mailErr) {
            console.error(`[timer] reminder email failed for ${recipient._id}:`, mailErr.message);
          }
        }
      }

      await OnlineLecture.updateOne({ _id: lecture._id }, { $set: { reminderSentAt: now } });
      stats.lecturesReminded += 1;
      stats.notificationsSent += sent.length;
    } catch (err) {
      stats.failures += 1;
      console.error(`[timer] reminder failed for lecture ${lecture._id}:`, err.message);
    }
  }
  return stats;
}

const guarded = (name, work) => async () => {
  try {
    const result = await work();
    if (name !== 'lectures' || result.lecturesReminded || result.failures) log(name, JSON.stringify(result));
  } catch (err) {
    console.error(`[timer] ${name} job failed:`, err.message);
  }
};

/** Starts the Timer actor. Call once after the database connection is ready. */
export function startReminderJob() {
  if (tasks.length) return tasks;
  if (!cron.validate(env.reminderCron)) throw new Error(`[timer] Invalid REMINDER_CRON expression: ${env.reminderCron}`);
  const options = { timezone: env.schoolTimezone };

  const lectureJob = guarded('lectures', async () => {
    if (lectureCycleRunning) return { lecturesReminded: 0, failures: 0 }; // never overlap cycles
    lectureCycleRunning = true;
    try {
      return await runReminderCycle();
    } finally {
      lectureCycleRunning = false;
    }
  });
  const revisionJob = guarded('revisions', () => runRevisionMaintenance());

  tasks = [
    cron.schedule(env.reminderCron, lectureJob, options), // lecture reminders + status sync
    cron.schedule('0 6 * * *', revisionJob, options), // daily: overdue revisions and due-soon notices
  ];
  log(`started: lecture reminders "${env.reminderCron}" (${env.reminderMinutesBefore} min ahead), revision maintenance daily 06:00 ${env.schoolTimezone}`);
  return tasks;
}

export function stopReminderJob() {
  for (const task of tasks) task.stop();
  tasks = [];
  log('stopped');
}
