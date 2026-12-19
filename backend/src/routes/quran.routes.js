import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/quran.controller.js';

const router = Router();

router.get('/surahs', c.listSurahs);
router.get('/search', validate({ query: z.object({ query: z.string().trim().min(1).max(100) }) }), c.search);
router.get('/surahs/:number', validate({ params: z.object({ number: z.coerce.number().int().min(1).max(114) }) }), c.getSurah);

export default router;
