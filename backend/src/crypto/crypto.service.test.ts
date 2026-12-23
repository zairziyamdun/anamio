import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { Env } from '../config/env';
import { CryptoService } from './crypto.service';
import { parseKeyRing } from './key-ring';

const newKey = () => randomBytes(32).toString('base64');
const create = (keys: string) =>
  new CryptoService(new ConfigService<Env, true>({ ENCRYPTION_KEYS: keys }));

describe('CryptoService', () => {
  const key1 = `1:${newKey()}`;
  const crypto = create(key1);

  it.each([['Пенициллин, ә ғ қ'], [7], [['a', 'b']]])('возвращает исходное значение %j', (value) => {
    expect(crypto.decrypt(crypto.encrypt(value, 'ctx'), 'ctx')).toEqual(value);
  });

  it('не оставляет открытого текста и не повторяет шифртекст', () => {
    const first = crypto.encrypt('Пенициллин', 'ctx').ciphertext;
    expect(Buffer.from(first).includes('Пенициллин')).toBe(false);
    expect(first).not.toEqual(crypto.encrypt('Пенициллин', 'ctx').ciphertext);
  });

  it('отклоняет изменённые данные и чужой контекст', () => {
    const encrypted = crypto.encrypt('Пенициллин', 'ctx');
    expect(() => crypto.decrypt(encrypted, 'other')).toThrow();
    const last = encrypted.ciphertext.length - 1;
    encrypted.ciphertext[last] = (encrypted.ciphertext[last] ?? 0) ^ 1;
    expect(() => crypto.decrypt(encrypted, 'ctx')).toThrow();
  });

  it('после смены ключа шифрует новым и читает старые данные', () => {
    const old = crypto.encrypt('Пенициллин', 'ctx');
    const rotated = create(`${key1},2:${newKey()}`);
    expect(rotated.encrypt('x', 'ctx').keyVersion).toBe(2);
    expect(rotated.decrypt(old, 'ctx')).toBe('Пенициллин');
  });
});

describe('parseKeyRing', () => {
  it.each(['', 'abc', '1:c2hvcnQ=', `0:${newKey()}`])('отклоняет неверный формат', (raw) => {
    expect(() => parseKeyRing(raw)).toThrow('ENCRYPTION_KEYS');
  });

  it('отклоняет повтор версии', () => {
    expect(() => parseKeyRing(`1:${newKey()},1:${newKey()}`)).toThrow('дважды');
  });
});
