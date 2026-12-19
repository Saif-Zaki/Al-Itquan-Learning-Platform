import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { auditContext } from '../middleware/auditLogger.js';
import { removeStoredFile, uploadMaterialFile } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/materials.controller.js';
import { idParam, str } from './schemas.js';

const router = Router();
router.use(authenticate, auditContext);

const safeHttpUrl = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((value) => {
    try {
      const protocol = new URL(value).protocol;
      return protocol === 'http:' || protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Only http:// or https:// links are allowed');

const uploadBody = z.object({
  title: str(2, 200),
  description: z.string().trim().max(2000).optional(),
  linkUrl: safeHttpUrl.optional(),
});

const validateUploadBody = (req, res, next) => {
  validate({ body: uploadBody })(req, res, async (err) => {
    if (err && req.file) await removeStoredFile(`materials/${req.file.filename}`);
    next(err);
  });
};

router.get('/course/:courseId', validate({ params: idParam('courseId') }), c.list); // FR-15 (service checks enrollment/assignment)
router.post('/course/:courseId', authorize('Sheikh', 'Admin'), validate({ params: idParam('courseId') }), uploadMaterialFile, validateUploadBody, c.upload); // FR-14
router.patch('/:id', authorize('Sheikh', 'Admin'), validate({ params: idParam(), body: z.object({ title: str(2, 200).optional(), description: z.string().trim().max(2000).optional() }) }), c.update);
router.delete('/:id', authorize('Sheikh', 'Admin'), validate({ params: idParam() }), c.remove);
router.get('/:id/download', validate({ params: idParam() }), c.download);

export default router;
