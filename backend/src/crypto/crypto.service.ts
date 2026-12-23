import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { Env } from '../config/env';
import { type KeyRing, parseKeyRing } from './key-ring';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

export interface Encrypted {
  /** iv (12 байт) + тег (16 байт) + шифртекст */
  ciphertext: Uint8Array<ArrayBuffer>;
  keyVersion: number;
}

@Injectable()
export class CryptoService {
  private readonly ring: KeyRing;

  constructor(config: ConfigService<Env, true>) {
    this.ring = parseKeyRing(config.get('ENCRYPTION_KEYS', { infer: true }));
  }

  /**
   * @param context чему принадлежит значение, например `answer:<анкета>:<вопрос>`.
   * Расшифровать можно только с тем же контекстом: шифртекст нельзя незаметно
   * перенести в чужую запись.
   */
  encrypt(value: unknown, context: string): Encrypted {
    const keyVersion = this.ring.activeVersion;
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key(keyVersion), iv, {
      authTagLength: TAG_LENGTH,
    });
    cipher.setAAD(Buffer.from(context));
    const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
    return { ciphertext: Uint8Array.from([...iv, ...cipher.getAuthTag(), ...body]), keyVersion };
  }

  decrypt({ ciphertext, keyVersion }: Encrypted, context: string): unknown {
    const data = Buffer.from(ciphertext);
    const bodyStart = IV_LENGTH + TAG_LENGTH;
    const decipher = createDecipheriv(
      ALGORITHM,
      this.key(keyVersion),
      data.subarray(0, IV_LENGTH),
      { authTagLength: TAG_LENGTH },
    );
    decipher.setAAD(Buffer.from(context));
    decipher.setAuthTag(data.subarray(IV_LENGTH, bodyStart));
    const body = Buffer.concat([decipher.update(data.subarray(bodyStart)), decipher.final()]);
    return JSON.parse(body.toString('utf8'));
  }

  private key(version: number): Buffer {
    const key = this.ring.keys.get(version);
    if (!key) throw new Error(`Нет ключа шифрования версии ${version}`);
    return key;
  }
}
