import { describe, expect, it } from 'vitest';
import { cipherText } from './scenes';

describe('cipherText', () => {
  const plain = 'Пенициллин';
  const cipher = '9f3c51e07ab2…97403bc';

  it('начинает с ответа и заканчивает шифротекстом', () => {
    expect(cipherText(plain, cipher, 0).trimEnd()).toBe(plain);
    expect(cipherText(plain, cipher, 1)).toBe(cipher);
  });

  it('не меняет длину по ходу, поэтому строка не прыгает', () => {
    for (const progress of [0, 0.25, 0.5, 0.75, 0.99]) {
      expect(cipherText('Пенициллин, бөртпе шығады', cipher, progress)).toHaveLength(cipher.length);
    }
  });
});
