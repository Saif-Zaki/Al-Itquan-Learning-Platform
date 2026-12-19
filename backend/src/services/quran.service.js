import { SURAHS } from '../constants/quran.js';
import AppError from '../utils/AppError.js';

const API_BASE = 'https://api.alquran.cloud/v1';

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

export async function getSurah(number) {
  const data = await fetchProviderData(`/surah/${number}/editions/quran-uthmani,en.sahih,ar.alafasy,ar.muyassar`);
  if (!Array.isArray(data) || data.length < 4) {
    throw new AppError('Quran data provider returned an incomplete Surah', 502);
  }

  const [arabic, translation, recitation, tafsir] = data;
  if (![arabic, translation, recitation, tafsir].every((edition) => Array.isArray(edition?.ayahs))) {
    throw new AppError('Quran data provider returned an invalid Surah', 502);
  }

  return {
    number: arabic.number,
    name: arabic.name,
    englishName: arabic.englishName,
    englishNameTranslation: arabic.englishNameTranslation,
    revelationType: arabic.revelationType,
    numberOfAyahs: arabic.numberOfAyahs,
    ayahs: arabic.ayahs.map((ayah, index) => ({
      number: ayah.number,
      numberInSurah: ayah.numberInSurah,
      juz: ayah.juz,
      arabic: ayah.text,
      translation: translation.ayahs[index]?.text ?? '',
      audioUrl: recitation.ayahs[index]?.audio ?? '',
      tafsir: tafsir.ayahs[index]?.text ?? '',
    })),
  };
}

export async function searchQuran(query) {
  const isArabic = /[\u0600-\u06ff]/u.test(query);
  const edition = isArabic ? 'quran-uthmani' : 'en.sahih';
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
}
