import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as quran from '../services/quran.service.js';

export const listSurahs = asyncHandler(async (_req, res) => sendSuccess(res, quran.listSurahs()));
export const listEditions = asyncHandler(async (_req, res) => sendSuccess(res, quran.listEditions()));
export const getSurah = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await quran.getSurah(Number(req.params.number), {
      reciter: req.query.reciter,
      translation: req.query.translation,
      tafsir: req.query.tafsir,
    }),
  ),
);
export const getJuz = asyncHandler(async (req, res) =>
  sendSuccess(
    res,
    await quran.getJuz(Number(req.params.number), {
      translation: req.query.translation,
    }),
  ),
);
export const search = asyncHandler(async (req, res) => sendSuccess(res, await quran.searchQuran(req.query.query)));
