import {
  BISMILLAH,
  DEFAULT_RECITERS,
  DEFAULT_TAFSIRS,
  DEFAULT_TRANSLATIONS,
  JUZ_START_LABELS,
  LOCAL_SURAHS,
  toArabicDigits,
} from '../../src/data/surahs';

describe('surahs reference data', () => {
  it('contains all 114 surahs totaling 6,236 ayahs and 30 juz labels', () => {
    expect(LOCAL_SURAHS).toHaveLength(114);
    expect(LOCAL_SURAHS.reduce((sum, s) => sum + s.ayahCount, 0)).toBe(6236);
    expect(LOCAL_SURAHS[0]).toMatchObject({ number: 1, name: 'Al-Fatihah', ayahCount: 7 });
    expect(LOCAL_SURAHS[113]).toMatchObject({ number: 114, name: 'An-Nas', ayahCount: 6 });
    expect(JUZ_START_LABELS).toHaveLength(30);
  });

  it('exposes default editions and Bismillah constant', () => {
    expect(DEFAULT_RECITERS.length).toBeGreaterThan(0);
    expect(DEFAULT_TRANSLATIONS.length).toBeGreaterThan(0);
    expect(DEFAULT_TAFSIRS.length).toBeGreaterThan(0);
    expect(BISMILLAH).toContain('ٱللَّهِ');
  });

  it('converts Western digits into Arabic-Indic digits', () => {
    expect(toArabicDigits(123)).toBe('١٢٣');
    expect(toArabicDigits('Surah 2:255')).toBe('Surah ٢:٢٥٥');
  });
});
