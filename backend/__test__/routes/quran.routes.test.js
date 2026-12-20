import { describe, it, expect, jest, afterEach } from '@jest/globals';
import request from 'supertest';
import app from '../../src/app.js';

const okJson = (data) => ({ ok: true, json: async () => ({ code: 200, data }) });

afterEach(() => {
  jest.restoreAllMocks();
});

describe('quran routes', () => {
  it('returns all 114 surahs and available editions', async () => {
    const surahs = await request(app).get('/api/v1/quran/surahs');
    expect(surahs.status).toBe(200);
    expect(surahs.body.data).toHaveLength(114);

    const editions = await request(app).get('/api/v1/quran/editions');
    expect(editions.status).toBe(200);
    expect(editions.body.data.reciters.length).toBeGreaterThan(0);
  });

  it('fetches a valid surah and rejects out-of-range surah numbers', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      okJson([
        {
          number: 114,
          name: 'An-Nas',
          englishName: 'An-Nas',
          englishNameTranslation: 'Mankind',
          revelationType: 'Meccan',
          numberOfAyahs: 1,
          ayahs: [{ number: 6231, numberInSurah: 1, juz: 30, page: 604, hizbQuarter: 240, sajda: false, text: 'A' }],
        },
        { ayahs: [{ text: 'E' }] },
        { ayahs: [{ audio: 'https://audio.test/6231.mp3' }] },
        { ayahs: [{ text: 'T' }] },
      ]),
    );

    const valid = await request(app).get('/api/v1/quran/surahs/114');
    expect(valid.status).toBe(200);
    expect(valid.body.data.number).toBe(114);

    const invalid = await request(app).get('/api/v1/quran/surahs/999');
    expect(invalid.status).toBe(400);
  });

  it('fetches a valid juz and rejects invalid juz numbers', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        okJson({
          ayahs: [{ number: 1, numberInSurah: 1, juz: 30, page: 582, text: 'A', surah: { number: 78, name: 'N', englishName: 'An-Naba', englishNameTranslation: 'The Announcement' } }],
        }),
      )
      .mockResolvedValueOnce(okJson({ ayahs: [{ number: 1, text: 'E' }] }));

    const valid = await request(app).get('/api/v1/quran/juz/30');
    expect(valid.status).toBe(200);
    expect(valid.body.data.number).toBe(30);

    const invalid = await request(app).get('/api/v1/quran/juz/31');
    expect(invalid.status).toBe(400);
  });

  it('searches Quran text and rejects missing query parameter', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(okJson({ count: 0, matches: [] }));
    const valid = await request(app).get('/api/v1/quran/search?query=patience');
    expect(valid.status).toBe(200);
    expect(valid.body.data.matches).toEqual([]);

    const missing = await request(app).get('/api/v1/quran/search');
    expect(missing.status).toBe(400);
  });
});
