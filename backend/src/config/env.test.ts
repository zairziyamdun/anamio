import { describe, expect, it } from 'vitest';
import { validateEnv } from './env';

const DATABASE_URL = 'postgresql://user:secret@localhost/db';

describe('validateEnv', () => {
  it('подставляет порт по умолчанию и приводит его к числу', () => {
    expect(validateEnv({ DATABASE_URL }).PORT).toBe(3000);
    expect(validateEnv({ DATABASE_URL, PORT: '8080' }).PORT).toBe(8080);
  });

  it('требует DATABASE_URL', () => {
    expect(() => validateEnv({})).toThrow('DATABASE_URL');
  });

  it('не раскрывает значения в тексте ошибки', () => {
    expect(() => validateEnv({ DATABASE_URL, PORT: 'secret' })).toThrow(/: PORT$/);
  });
});
