import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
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

  @IsString()
  @MinLength(32)
  JWT_SECRET: string;

  @IsString()
  @IsNotEmpty()
  ENCRYPTION_KEYS: string;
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
