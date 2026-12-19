import { DateTime } from 'luxon';
import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { ClassGroup, OnlineLecture, Schedule } from '../models/index.js';

const slotIndexName = 'classGroup_semester_day_start_unique';
const slotIndexKeys = { classGroup: 1, semester: 1, dayOfWeek: 1, startTime: 1 };

try {
  await connectDB();

  const duplicates = await Schedule.aggregate([
    { $group: { _id: slotIndexKeys, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 1 },
  ]);
  if (duplicates.length) {
    throw new Error('Duplicate class-group schedule slots exist; resolve them before migrating indexes.');
  }

  const indexes = await Schedule.collection.indexes();
  for (const index of indexes) {
    const keys = Object.entries(index.key ?? {});
    if (index.unique && keys.length === 1 && keys[0][0] === 'classGroup') {
      await Schedule.collection.dropIndex(index.name);
      console.info(`[migration] dropped obsolete unique index ${index.name}`);
    }
  }

  const refreshedIndexes = await Schedule.collection.indexes();
  const targetExists = refreshedIndexes.some((index) =>
    index.unique
    && JSON.stringify(Object.entries(index.key ?? {})) === JSON.stringify(Object.entries(slotIndexKeys)),
  );
  if (!targetExists) {
    await Schedule.collection.createIndex(slotIndexKeys, { unique: true, name: slotIndexName });
    console.info(`[migration] created ${slotIndexName}`);
  }

  let linked = 0;
  let unresolved = 0;
  const lectures = await OnlineLecture.find({ schedule: { $exists: false } })
    .select('classGroup scheduledDate startTime endTime rescheduleHistory')
    .lean();
  for (const lecture of lectures) {
    const group = await ClassGroup.findById(lecture.classGroup).populate('course', 'semester').lean();
    if (!group?.course?.semester) {
      unresolved += 1;
      continue;
    }
    const original = lecture.rescheduleHistory?.[0] ?? lecture;
    const date = DateTime.fromJSDate(original.fromDate ?? lecture.scheduledDate, { zone: 'utc' }).toISODate();
    const dayOfWeek = DateTime.fromISO(date, { zone: env.schoolTimezone }).toFormat('cccc').toUpperCase();
    const schedules = await Schedule.find({ classGroup: group._id, semester: group.course.semester }).lean();
    const matches = schedules.filter((schedule) =>
      schedule.dayOfWeek === dayOfWeek
      && schedule.startTime === (original.fromStartTime ?? lecture.startTime)
      && schedule.endTime === (original.fromEndTime ?? lecture.endTime),
    );
    const schedule = matches.length === 1 ? matches[0] : schedules.length === 1 ? schedules[0] : null;
    if (!schedule) {
      unresolved += 1;
      continue;
    }
    await OnlineLecture.updateOne({ _id: lecture._id, schedule: { $exists: false } }, { $set: { schedule: schedule._id } });
    linked += 1;
  }

  console.info(`[migration] linked ${linked} lecture(s) to their original Schedule; ${unresolved} could not be resolved safely`);
} catch (error) {
  console.error('[migration] schedule-slot migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
