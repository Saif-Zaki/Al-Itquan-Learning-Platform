import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/notifications.controller.js';
import { boolish, date, enums, idParam, paging, str } from './schemas.js';

const router = Router();
router.use(authenticate, auditContext);

router.get('/', validate({ query: z.object({ unreadOnly: boolish.optional(), ...paging }) }), c.list);
router.get('/unread-count', c.unreadCount);
router.post('/read-all', c.markAllRead);

// FR-24 announcements (declared before '/:id')
router.get('/announcements', validate({ query: z.object(paging) }), c.listAnnouncements);
router.post(
  '/announcements',
  authorize('Admin'),
  validate({ body: z.object({ title: str(2, 150), content: str(2, 5000), targetAudience: z.enum(enums.ANNOUNCEMENT_AUDIENCES).optional(), expiresAt: date.optional() }) }),
  c.broadcast,
);
router.delete('/announcements/:id', authorize('Admin'), validate({ params: idParam() }), c.removeAnnouncement);

router.patch('/:id/read', validate({ params: idParam() }), c.markRead);

export default router;
