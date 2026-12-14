import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize, authorizeStudentAccess } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/academic.controller.js';
import { date, enums, idParam, objectId, paging, str } from './schemas.js';

const router = Router();
router.use(authenticate, auditContext);

const studentScope = authorizeStudentAccess({ source: 'query' }); // NFR-05: parent only for linked children
const studentParam = authorizeStudentAccess({ source: 'params' });
const ayah = z.coerce.number().int().min(1).max(286);

// ---- attendance (FR-17) ----
router.get(
  '/attendance',
  validate({ query: z.object({ studentId: objectId.optional(), from: date.optional(), to: date.optional(), status: z.enum(enums.ATTENDANCE_STATUSES).optional(), ...paging }) }),
  studentScope,
  c.listAttendance,
);

// ---- evaluations (FR-18/19) ----
const evalFields = {
  title: str(1, 150).optional(),
  evaluationType: z.enum(enums.EVALUATION_TYPES).optional(),
  score: z.coerce.number().min(0),
  maxScore: z.coerce.number().min(1).optional(),
  feedback: z.string().trim().max(2000).optional(),
  evaluationDate: date.optional(),
};
router.get(
  '/evaluations',
  validate({ query: z.object({ studentId: objectId.optional(), courseId: objectId.optional(), from: date.optional(), to: date.optional(), ...paging }) }),
  studentScope,
  c.listEvaluations,
);
router.post('/evaluations', authorize('Sheikh'), validate({ body: z.object({ studentId: objectId, courseId: objectId, ...evalFields }) }), c.recordEvaluation);
router.patch('/evaluations/:id', authorize('Sheikh', 'Admin'), validate({ params: idParam(), body: z.object({ ...evalFields, score: evalFields.score.optional() }) }), c.updateEvaluation);
router.delete('/evaluations/:id', authorize('Sheikh', 'Admin'), validate({ params: idParam() }), c.deleteEvaluation);

// ---- Quran progress ----
const progressFields = {
  surahNumber: z.coerce.number().int().min(1).max(114),
  fromAyah: ayah,
  toAyah: ayah,
  completedJuzCount: z.coerce.number().min(0).max(30).optional(),
  tajweedRating: z.enum(enums.TAJWEED_RATINGS).optional(),
  notes: z.string().trim().max(1000).optional(),
  targetMet: z.boolean().optional(),
};
router.get('/quran-progress/:studentId', validate({ params: idParam('studentId'), query: z.object(paging) }), studentParam, c.getQuranProgress);
router.post('/quran-progress', authorize('Sheikh', 'Admin'), validate({ body: z.object({ studentId: objectId, courseId: objectId.optional(), ...progressFields }) }), c.recordQuranProgress);
router.patch('/quran-progress/:id', authorize('Sheikh', 'Admin'), validate({ params: idParam(), body: z.object(progressFields).partial() }), c.correctQuranProgress);

// ---- revision ----
router.get(
  '/revisions',
  validate({ query: z.object({ studentId: objectId.optional(), status: z.string().optional(), from: date.optional(), to: date.optional(), ...paging }) }),
  studentScope,
  c.listRevisions,
);
router.post(
  '/revisions',
  authorize('Sheikh', 'Admin'),
  validate({ body: z.object({ studentId: objectId, courseId: objectId.optional(), surahNumber: progressFields.surahNumber, fromAyah: ayah, toAyah: ayah, revisionType: z.enum(enums.REVISION_TYPES), dueDate: date, notes: z.string().trim().max(1000).optional() }) }),
  c.planRevision,
);
router.patch(
  '/revisions/:id',
  authorize('Sheikh', 'Admin'),
  validate({ params: idParam(), body: z.object({
    surahNumber: progressFields.surahNumber.optional(),
    fromAyah: ayah.optional(),
    toAyah: ayah.optional(),
    revisionType: z.enum(enums.REVISION_TYPES).optional(),
    dueDate: date.optional(),
    notes: z.string().trim().max(1000).optional(),
  }).refine((body) => Object.keys(body).length > 0, 'At least one revision field is required') }),
  c.updateRevision,
);
router.post(
  '/revisions/:id/complete',
  authorize('Sheikh', 'Admin'),
  validate({ params: idParam(), body: z.object({ quality: z.enum(enums.REVISION_QUALITIES), mistakesCount: z.coerce.number().int().min(0).optional(), tajweedRating: z.enum(enums.TAJWEED_RATINGS).optional(), notes: z.string().trim().max(1000).optional() }) }),
  c.completeRevision,
);

// ---- points ----
router.get('/points/:studentId', validate({ params: idParam('studentId') }), studentParam, c.getPoints);
router.post('/points/adjust', authorize('Admin'), validate({ body: z.object({ studentId: objectId, points: z.coerce.number().int().refine((n) => n !== 0, 'points cannot be 0'), description: str(2, 500) }) }), c.adjustPoints);

export default router;
