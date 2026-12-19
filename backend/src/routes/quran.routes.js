import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/quran.controller.js';

const router = Router();

router.get('/surahs', c.listSurahs);
router.get('/editions', c.listEditions);
router.get('/search', validate({ query: z.object({ query: z.string().trim().min(1).max(100) }) }), c.search);
router.get(
  '/juz/:number',
  validate({
    params: z.object({ number: z.coerce.number().int().min(1).max(30) }),
    query: z.object({ translation: z.string().trim().max(50).optional() }),
  }),
  c.getJuz,
);
router.get(
  '/surahs/:number',
  validate({
    params: z.object({ number: z.coerce.number().int().min(1).max(114) }),
    query: z.object({
      reciter: z.string().trim().max(50).optional(),
      translation: z.string().trim().max(50).optional(),
      tafsir: z.string().trim().max(50).optional(),
    }),
  }),
  c.getSurah,
);

export default router;
