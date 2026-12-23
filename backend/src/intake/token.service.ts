import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import type { Env } from '../config/env';

/** Токены ссылок и коды входа. В базу попадают только хеши. */
@Injectable()
export class TokenService {
  private readonly secret: string;

  constructor(config: ConfigService<Env, true>) {
    this.secret = config.get('JWT_SECRET', { infer: true });
  }

  /**
   * 32 hex-символа (128 бит). Без «-» и «_»: мессенджер может не включить их в ссылку,
   * если токен на них заканчивается.
   */
  createToken(): { token: string; hash: string } {
    const token = randomBytes(16).toString('hex');
    return { token, hash: this.hashToken(token) };
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  createCode(): string {
    return String(randomInt(1_000_000)).padStart(6, '0');
  }

  /** Код короткий, и обычный хеш легко перебрать, поэтому хеш с секретом. */
  hashCode(intakeId: string, code: string): string {
    return createHmac('sha256', this.secret).update(`access-code:${intakeId}:${code}`).digest('hex');
  }

  sameHash(a: string, b: string): boolean {
    return a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  }
}
