import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/schedules.controller.js';
import { enums, hhmm, idParam, objectId, str } from './schemas.js';

const router = Router();
router.use(authenticate, auditContext);

const day = z.enum(enums.DAYS_OF_WEEK);

// FR-13: students/sheikhs see their own, parents pass ?studentId=
router.get('/', validate({ query: z.object({ studentId: objectId.optional(), semester: z.string().trim().optional(), classGroupId: objectId.optional() }) }), c.get);
router.post(
  '/',
  authorize('Admin'),
  validate({ body: z.object({ classGroupId: objectId, semester: str(1, 50).optional(), dayOfWeek: day, startTime: hhmm, endTime: hhmm }) }),
  c.create,
);
router.patch(
  '/:id',
  authorize('Admin'),
  validate({ params: idParam(), body: z.object({ semester: str(1, 50).optional(), dayOfWeek: day.optional(), startTime: hhmm.optional(), endTime: hhmm.optional() }) }),
  c.update,
);
router.delete('/:id', authorize('Admin'), validate({ params: idParam() }), c.remove);

export default router;
