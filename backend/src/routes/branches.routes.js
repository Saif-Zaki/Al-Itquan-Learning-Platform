import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/branches.controller.js';
import { boolish, idParam, paging, str } from './schemas.js';

const router = Router();
// Public read-only list of active branches (name, code, timezone) for the registration form (NFR-09, NFR-11).
router.get('/public', c.listPublic);

router.use(authenticate, auditContext);

const branchBody = z.object({
  name: str(2, 120),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,20}$/, 'Code must be 2-20 letters, digits, or hyphens'),
  address: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(30).optional(),
  timezone: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
});

router.get('/', validate({ query: z.object({ isActive: boolish.optional(), search: z.string().trim().max(100).optional(), ...paging }) }), c.list);
router.post('/', authorize('Admin'), validate({ body: branchBody }), c.create);
router.patch('/:id', authorize('Admin'), validate({ params: idParam(), body: branchBody.partial() }), c.update);
router.delete('/:id', authorize('Admin'), validate({ params: idParam() }), c.remove);

export default router;
