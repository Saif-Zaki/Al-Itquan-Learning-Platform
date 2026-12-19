import { QURAN_RECITERS, QURAN_TAFSIRS, QURAN_TRANSLATIONS, SURAHS } from '../constants/quran.js';
import AppError from '../utils/AppError.js';

const API_BASE = 'https://api.alquran.cloud/v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_CACHE_ENTRIES = 160;
const cache = new Map();
const inflight = new Map();

function withCache(key, loader) {
  const cached = getCached(key);
  if (cached) return Promise.resolve(cached);
  const existing = inflight.get(key);
  if (existing) return existing;
  const promise = loader()
    .then((value) => setCached(key, value))
    .finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

const VALID_RECITERS = new Set(QURAN_RECITERS.map((r) => r.id));
const VALID_TRANSLATIONS = new Set(QURAN_TRANSLATIONS.map((t) => t.id));
const VALID_TAFSIRS = new Set(QURAN_TAFSIRS.map((t) => t.id));

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}

async function fetchProviderData(path) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new AppError('Quran data provider is temporarily unavailable', 503);
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new AppError('Quran data provider returned an error', 502);
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new AppError('Quran data provider returned an invalid response', 502);
  }
  if (payload?.code !== 200 || !payload.data) {
    throw new AppError('Quran data provider returned an invalid response', 502);
  }
  return payload.data;
}

export function listSurahs() {
  return SURAHS;
}

export function listEditions() {
  return {
    reciters: QURAN_RECITERS,
    translations: QURAN_TRANSLATIONS,
    tafsirs: QURAN_TAFSIRS,
  };
}

export async function getSurah(number, options = {}) {
  const reciter = VALID_RECITERS.has(options.reciter) ? options.reciter : 'ar.alafasy';
  const translation = VALID_TRANSLATIONS.has(options.translation) ? options.translation : 'en.sahih';
  const tafsir = VALID_TAFSIRS.has(options.tafsir) ? options.tafsir : 'ar.muyassar';
  const cacheKey = `surah:${number}:${reciter}:${translation}:${tafsir}`;
  return withCache(cacheKey, async () => {
    const data = await fetchProviderData(`/surah/${number}/editions/quran-uthmani,${translation},${reciter},${tafsir}`);
    if (!Array.isArray(data) || data.length < 4) {
      throw new AppError('Quran data provider returned an incomplete Surah', 502);
    }

    const [arabic, transEd, recitation, tafsirEd] = data;
    if (![arabic, transEd, recitation, tafsirEd].every((edition) => Array.isArray(edition?.ayahs))) {
      throw new AppError('Quran data provider returned an invalid Surah', 502);
    }

    return {
      number: arabic.number,
      name: arabic.name,
      englishName: arabic.englishName,
      englishNameTranslation: arabic.englishNameTranslation,
      revelationType: arabic.revelationType,
      numberOfAyahs: arabic.numberOfAyahs,
      reciter,
      translationEdition: translation,
      tafsirEdition: tafsir,
      ayahs: arabic.ayahs.map((ayah, index) => ({
        number: ayah.number,
        numberInSurah: ayah.numberInSurah,
        juz: ayah.juz,
        page: ayah.page,
        hizbQuarter: ayah.hizbQuarter,
        sajda: Boolean(ayah.sajda),
        arabic: ayah.text,
        translation: transEd.ayahs[index]?.text ?? '',
        audioUrl: recitation.ayahs[index]?.audio ?? '',
        tafsir: tafsirEd.ayahs[index]?.text ?? '',
      })),
    };
  });
}

export async function getJuz(number, options = {}) {
  const translation = VALID_TRANSLATIONS.has(options.translation) ? options.translation : 'en.sahih';
  const cacheKey = `juz:${number}:${translation}`;
  return withCache(cacheKey, async () => {
    const [arabic, trans] = await Promise.all([
      fetchProviderData(`/juz/${number}/quran-uthmani`),
      fetchProviderData(`/juz/${number}/${translation}`).catch(() => null),
    ]);
    if (!Array.isArray(arabic?.ayahs)) {
      throw new AppError('Quran data provider returned an invalid Juz', 502);
    }
    const transMap = new Map((trans?.ayahs ?? []).map((a) => [a.number, a.text]));
    return {
      number,
      ayahs: arabic.ayahs.map((a) => ({
        number: a.number,
        numberInSurah: a.numberInSurah,
        juz: a.juz,
        page: a.page,
        arabic: a.text,
        translation: transMap.get(a.number) ?? '',
        surah: {
          number: a.surah.number,
          name: a.surah.name,
          englishName: a.surah.englishName,
          englishNameTranslation: a.surah.englishNameTranslation,
        },
      })),
    };
  });
}

export async function searchQuran(query) {
  const isArabic = /[\u0600-\u06ff]/u.test(query);
  const edition = isArabic ? 'quran-uthmani' : 'en.sahih';
  const cacheKey = `search:${edition}:${query.toLowerCase()}`;
  return withCache(cacheKey, async () => {
    const data = await fetchProviderData(`/search/${encodeURIComponent(query)}/all/${edition}`);
    if (!Array.isArray(data?.matches)) throw new AppError('Quran search returned an invalid response', 502);
    return {
      count: Number(data.count) || 0,
      matches: data.matches.slice(0, 100).map((match) => ({
        number: match.number,
        numberInSurah: match.numberInSurah,
        text: match.text,
        surah: {
          number: match.surah.number,
          englishName: match.surah.englishName,
          englishNameTranslation: match.surah.englishNameTranslation,
        },
      })),
    };
  });
}
