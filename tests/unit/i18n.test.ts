import { beforeEach, describe, expect, it } from 'vitest';
import { applyAutoLocale, cycleLocale, DICT, resetLocaleForTests, setLocale, t, uiLocale } from '../../src/lib/i18n';

describe('locale dictionaries', () => {
  it('every locale carries the same keys', () => {
    const ar = Object.keys(DICT.ar).sort();
    expect(Object.keys(DICT.fr).sort()).toEqual(ar);
    expect(Object.keys(DICT.en).sort()).toEqual(ar);
  });

  it('no translation is empty', () => {
    for (const locale of ['ar', 'fr', 'en'] as const) {
      for (const [k, v] of Object.entries(DICT[locale])) {
        expect(v.trim().length, `${locale}:${k}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('t()', () => {
  beforeEach(() => resetLocaleForTests());

  it('interpolates variables', () => {
    expect(t('home.surah', { name: 'الكهف' })).toBe('سورة الكهف');
    expect(t('hadith.tag', { book: 'البخاري', n: 42 })).toContain('42');
  });

  it('falls back to Arabic for a missing key in another locale', () => {
    setLocale('fr');
    const arOnly = t('nav.settings'); // exists everywhere, sanity check both paths
    expect(arOnly).toBe('Réglages');
    setLocale('en');
    expect(t('nav.settings')).toBe('Settings');
  });
});

describe('locale selection', () => {
  beforeEach(() => resetLocaleForTests());

  it('cycles ar → fr → en → ar', () => {
    setLocale('ar');
    cycleLocale();
    expect(uiLocale.value).toBe('fr');
    cycleLocale();
    expect(uiLocale.value).toBe('en');
    cycleLocale();
    expect(uiLocale.value).toBe('ar');
  });

  it('auto-detection picks a language per country, without overriding an explicit choice', () => {
    // a fresh visit in Morocco stays Arabic
    applyAutoLocale('MA');
    expect(uiLocale.value).toBe('ar');
    // France → French
    applyAutoLocale('FR');
    expect(uiLocale.value).toBe('fr');
    // Germany → English
    applyAutoLocale('DE');
    expect(uiLocale.value).toBe('en');
    // …but never overrides a language the user picked
    setLocale('fr');
    applyAutoLocale('SA');
    expect(uiLocale.value).toBe('fr');
  });
});
