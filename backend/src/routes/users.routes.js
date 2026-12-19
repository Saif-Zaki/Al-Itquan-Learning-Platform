import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/users.controller.js';
import { boolish, email, idParam, objectId, password, paging, profileFields, requireSheikhFields, roleEnum, str } from './schemas.js';

const router = Router();
router.use(authenticate, auditContext, authorize('Admin')); // FR-04: user administration is Admin-only

router.get('/', validate({ query: z.object({ role: roleEnum.optional(), branch: objectId.optional(), isActive: boolish.optional(), search: z.string().trim().max(100).optional(), ...paging }) }), c.list);
router.post('/', validate({ body: z.object({ role: roleEnum, fullName: str(2, 120), email, password, ...profileFields }).superRefine(requireSheikhFields) }), c.create);
router.get('/:id', validate({ params: idParam() }), c.get);
router.patch(
  '/:id',
  validate({ params: idParam(), body: z.object({ fullName: str(2, 120).optional(), email: email.optional(), password: password.optional(), ...profileFields }) }),
  c.update,
);
router.patch('/:id/status', validate({ params: idParam(), body: z.object({ isActive: z.boolean() }) }), c.setActive);
router.delete('/:id', validate({ params: idParam() }), c.remove);

export default router;
