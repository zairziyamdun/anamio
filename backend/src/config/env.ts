import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';
import { parseKeyRing } from '../crypto/key-ring';

export class Env {
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: string = 'development';

  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  /**
   * Сколько прокси стоит перед сервером. 0 — ни одного: иначе клиент подделает свой адрес
   * заголовком X-Forwarded-For и обойдёт лимит попыток входа
   */
  @IsInt()
  @Min(0)
  TRUST_PROXY: number = 0;

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  @IsString()
  @IsNotEmpty()
  ENCRYPTION_KEYS: string;

  /** Адрес сайта для ссылок пациенту */
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] })
  PUBLIC_URL: string = 'http://localhost:5173';

  @IsOptional()
  @IsString()
  TELEGRAM_BOT_TOKEN?: string;

  /** Показывать сообщения пациентам админу вместо отправки; только без Telegram */
  @IsIn(['true', 'false'])
  DEMO_INBOX: string = 'false';
}

/** Проверяет окружение при старте. Значения в ошибку не попадают: там могут быть секреты. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { enableImplicitConversion: true });
  const invalid = validateSync(env).map((error) => error.property);
  if (invalid.length > 0) {
    throw new Error(
      `Не заданы или неверны переменные окружения: ${invalid.join(', ')}. ` +
        'Для локальной разработки выполните pnpm env:init',
    );
  }
  parseKeyRing(env.ENCRYPTION_KEYS);
  return env;
}
