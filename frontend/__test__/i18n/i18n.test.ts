import { renderHook } from '@testing-library/react';
import { createTranslator, useI18n } from '../../src/i18n';

describe('i18n utilities', () => {
  it('translates known keys in English and Arabic', () => {
    const en = createTranslator('en');
    const ar = createTranslator('ar');
    expect(en('brand.name')).toBe('Al-Itqan');
    expect(ar('nav.home')).toBeTruthy();
    expect(ar('nav.home')).not.toBe(en('nav.home'));
  });

  it('uses fallback or raw key when a translation key is missing', () => {
    const t = createTranslator('en');
    expect(t('missing.key', 'Fallback label')).toBe('Fallback label');
    expect(t('missing.key')).toBe('missing.key');
  });

  it('provides a default context from useI18n', () => {
    const { result } = renderHook(() => useI18n());
    expect(result.current.lang).toBe('en');
    expect(result.current.arabic).toBe(false);
    expect(result.current.t('brand.name')).toBe('Al-Itqan');
    expect(result.current.t('unknown.key', 'Default')).toBe('Default');
    expect(result.current.t('unknown.key')).toBe('unknown.key');
    expect(() => result.current.setArabic(true)).not.toThrow();
  });
});
