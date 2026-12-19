import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import env from '../config/env.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import { sendError } from '../utils/response.js';
import * as c from '../controllers/auth.controller.js';
import { email, objectId, password, profileFields, requireSheikhFields, str } from './schemas.js';

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProd ? 20 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (_req, res) => sendError(res, 'Too many attempts, please try again later', 429),
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => sendError(res, 'Too many password reset attempts, please try again later', 429),
});

const registerBody = z
  .object({ role: z.enum(['STUDENT', 'SHEIKH', 'PARENT']), fullName: str(2, 120), email, password, ...profileFields })
  .superRefine(requireSheikhFields);

router.post('/register', limiter, validate({ body: registerBody }), c.register);
router.post('/login', limiter, validate({ body: z.object({ email, password: z.string().min(1).max(200) }) }), c.login);
router.post('/forgot-password', passwordResetLimiter, validate({ body: z.object({ email }) }), c.forgotPassword);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate({
    body: z.union([
      z.object({ email, otp: z.string().regex(/^\d{6}$/), newPassword: password }),
      z.object({ token: z.string().min(10).max(200), newPassword: password }),
    ]),
  }),
  c.resetPassword,
);

router.use(authenticate, auditContext);
router.get('/me', c.me);
router.patch('/me', validate({ body: z.object({ fullName: str(2, 120).optional(), ...profileFields, memorizationLevel: z.never().optional(), adminLevel: z.never().optional() }) }), c.updateMe);
router.post('/change-password', validate({ body: z.object({ currentPassword: z.string().min(1).max(200), newPassword: password }) }), c.changePassword);

// UC-05 parent <-> child linking
router.get('/children', authorize('Parent'), c.listChildren);
router.post('/children', authorize('Parent'), validate({ body: z.object({ studentEmail: email }) }), c.linkChild);
router.delete('/children/:studentId', authorize('Parent'), validate({ params: z.object({ studentId: objectId }) }), c.unlinkChild);
router.get('/parents', authorize('Student'), c.listParents);
router.patch('/parents/:linkId', authorize('Student'), validate({ params: z.object({ linkId: objectId }), body: z.object({ status: z.enum(['APPROVED', 'REJECTED']) }) }), c.respondParentLink);
router.delete('/parents/:linkId', authorize('Student'), validate({ params: z.object({ linkId: objectId }) }), c.unlinkParent);

export default router;
