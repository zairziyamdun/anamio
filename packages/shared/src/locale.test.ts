import { describe, expect, it } from 'vitest';
import { isLocale } from './locale.js';

describe('isLocale', () => {
  it('принимает поддерживаемые языки', () => {
    expect(isLocale('ru')).toBe(true);
    expect(isLocale('kk')).toBe(true);
  });

  it('отклоняет остальное, включая код страны kz', () => {
    expect(isLocale('kz')).toBe(false);
    expect(isLocale(null)).toBe(false);
  });
});
