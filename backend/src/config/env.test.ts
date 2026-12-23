import { describe, expect, it } from 'vitest';
import { validateEnv } from './env';

const valid = {
  DATABASE_URL: 'postgresql://user:secret@localhost/db',
  JWT_SECRET: 'x'.repeat(32),
  ENCRYPTION_KEYS: `1:${Buffer.alloc(32).toString('base64')}`,
};

describe('validateEnv', () => {
  it('подставляет порт по умолчанию и приводит его к числу', () => {
    expect(validateEnv(valid).PORT).toBe(3000);
    expect(validateEnv({ ...valid, PORT: '8080' }).PORT).toBe(8080);
  });

  it('перечисляет незаданные переменные', () => {
    expect(() => validateEnv({})).toThrow('DATABASE_URL, JWT_SECRET, ENCRYPTION_KEYS');
  });

  it('отклоняет короткий секрет и не раскрывает его в ошибке', () => {
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'short-value' })).toThrow('JWT_SECRET');
    expect(() => validateEnv({ ...valid, JWT_SECRET: 'short-value' })).not.toThrow('short-value');
  });

  it('проверяет ключи шифрования при старте', () => {
    expect(() => validateEnv({ ...valid, ENCRYPTION_KEYS: '1:bad' })).toThrow('ENCRYPTION_KEYS');
  });
});
