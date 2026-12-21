import { describe, it, expect, jest, afterEach } from '@jest/globals';
import { listSurahs, listEditions, getSurah, getJuz, searchQuran } from '../../src/services/quran.service.js';

const okJson = (data) => ({ ok: true, json: async () => ({ code: 200, data }) });

const makeSurahPayload = (number) => [
  {
    number,
    name: `Surah ${number}`,
    englishName: `Surah ${number}`,
    englishNameTranslation: `Translation ${number}`,
    revelationType: 'Meccan',
    numberOfAyahs: 1,
    ayahs: [{ number: 1, numberInSurah: 1, juz: 1, page: 1, hizbQuarter: 1, sajda: false, text: 'Arabic' }],
  },
  { ayahs: [{ text: 'English' }] },
  { ayahs: [{ audio: 'https://audio.test/1.mp3' }] },
  { ayahs: [{ text: 'Tafsir' }] },
];

afterEach(() => {
  jest.restoreAllMocks();
});

describe('quran.service', () => {
  it('lists canonical surahs and available editions', () => {
    expect(listSurahs()).toHaveLength(114);
    const editions = listEditions();
    expect(editions.reciters.length).toBeGreaterThan(0);
    expect(editions.translations.length).toBeGreaterThan(0);
    expect(editions.tafsirs.length).toBeGreaterThan(0);
  });

  it('fetches, caches, deduplicates inflight requests, and refreshes expired surah cache', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(okJson(makeSurahPayload(1)));

    const [first, inflight] = await Promise.all([
      getSurah(1, { reciter: 'bad', translation: 'bad', tafsir: 'bad' }),
      getSurah(1, { reciter: 'bad', translation: 'bad', tafsir: 'bad' }),
    ]);
    expect(first.reciter).toBe('ar.alafasy');
    expect(first.translationEdition).toBe('en.sahih');
    expect(first.tafsirEdition).toBe('ar.muyassar');
    expect(first.ayahs[0].arabic).toBe('Arabic');
    expect(inflight).toEqual(first);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Cache hit
    await getSurah(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Expired cache triggers a fresh fetch
    const realNow = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(realNow + 7 * 60 * 60 * 1000);
    await getSurah(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('maps provider failures to 503 and 502 AppErrors', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'));
    await expect(getSurah(2)).rejects.toMatchObject({ statusCode: 503 });

    const cancel = jest.fn();
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, body: { cancel } });
    await expect(getSurah(3)).rejects.toMatchObject({ statusCode: 502 });
    expect(cancel).toHaveBeenCalled();

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: true, json: async () => { throw new Error('bad'); } });
    await expect(getSurah(4)).rejects.toMatchObject({ statusCode: 502 });

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: true, json: async () => ({ code: 500 }) });
    await expect(getSurah(5)).rejects.toMatchObject({ statusCode: 502 });

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(okJson([{}]));
    await expect(getSurah(6)).rejects.toMatchObject({ statusCode: 502 });

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(okJson([{}, {}, {}, {}]));
    await expect(getSurah(7)).rejects.toMatchObject({ statusCode: 502 });
  });

  it('fetches juz with translation fallback and validates arabic ayahs', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        okJson({
          ayahs: [{ number: 1, numberInSurah: 1, juz: 1, page: 1, text: 'A1', surah: { number: 1, name: 'F', englishName: 'Al-Fatihah', englishNameTranslation: 'The Opening' } }],
        }),
      )
      .mockResolvedValueOnce(okJson({ ayahs: [{ number: 1, text: 'E1' }] }));

    const juz1 = await getJuz(1, { translation: 'en.sahih' });
    expect(juz1.ayahs[0].translation).toBe('E1');

    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        okJson({
          ayahs: [{ number: 1, numberInSurah: 1, juz: 2, page: 22, text: 'A2', surah: { number: 2, name: 'B', englishName: 'Al-Baqarah', englishNameTranslation: 'The Cow' } }],
        }),
      )
      .mockRejectedValueOnce(new Error('translation down'));

    const juz2 = await getJuz(2, { translation: 'invalid' });
    expect(juz2.ayahs[0].translation).toBe('');

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(okJson({})).mockResolvedValueOnce(okJson({}));
    await expect(getJuz(3)).rejects.toMatchObject({ statusCode: 502 });
  });

  it('searches English and Arabic editions and rejects invalid match payloads', async () => {
    const fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        okJson({
          count: 1,
          matches: [{ number: 1, numberInSurah: 1, text: 'mercy', surah: { number: 1, englishName: 'Al-Fatihah', englishNameTranslation: 'The Opening' } }],
        }),
      )
      .mockResolvedValueOnce(okJson({ count: 0, matches: [] }))
      .mockResolvedValueOnce(okJson({ count: 0 }));

    const en = await searchQuran('mercy');
    expect(en.count).toBe(1);
    expect(fetchSpy.mock.calls[0][0]).toContain('/en.sahih');

    await searchQuran('رحمة');
    expect(fetchSpy.mock.calls[1][0]).toContain('/quran-uthmani');

    await expect(searchQuran('badpayload')).rejects.toMatchObject({ statusCode: 502 });
  });
});
