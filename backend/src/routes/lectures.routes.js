import { Router } from 'express';
import { z } from 'zod';
import { LECTURE_STATUSES } from '../constants/enums.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/lectures.controller.js';
import { boolish, date, enums, hhmm, idParam, isoDay, objectId, paging, str } from './schemas.js';

const router = Router();
router.use(authenticate, auditContext);

router.get(
  '/',
  validate({ query: z.object({ classGroupId: objectId.optional(), studentId: objectId.optional(), status: z.enum(LECTURE_STATUSES).optional(), from: date.optional(), to: date.optional(), search: z.string().trim().max(100).optional(), upcoming: boolish.optional(), ...paging }) }),
  c.list,
);
router.post(
  '/',
  authorize('Sheikh'),
  validate({ body: z.object({ classGroupId: objectId, scheduleId: objectId.optional(), topic: str(2, 200), date: isoDay }) }),
  c.create,
);
router.get('/:id', validate({ params: idParam() }), c.get);
router.post('/:id/join', authorize('Student', 'Sheikh'), validate({ params: idParam() }), c.join); // FR-22
router.post(
  '/:id/reschedule',
  authorize('Sheikh'),
  validate({ params: idParam(), body: z.object({ date: isoDay, startTime: hhmm, endTime: hhmm, reason: z.string().trim().max(500).optional() }) }),
  c.reschedule,
);
router.post('/:id/cancel', authorize('Sheikh'), validate({ params: idParam(), body: z.object({ reason: z.string().trim().max(500).optional() }) }), c.cancel);

// FR-16 attendance for a lecture
router.get('/:id/attendance', authorize('Sheikh'), validate({ params: idParam() }), c.attendanceSheet);
router.put(
  '/:id/attendance',
  authorize('Sheikh'),
  validate({
    params: idParam(),
    body: z.object({
      entries: z.array(z.object({ studentId: objectId, status: z.enum(enums.ATTENDANCE_STATUSES), remarks: z.string().trim().max(500).optional() })).min(1).max(300),
    }),
  }),
  c.recordAttendance,
);

export default router;
