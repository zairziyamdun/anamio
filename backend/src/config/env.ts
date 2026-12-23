import { plainToInstance } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, Min, validateSync } from 'class-validator';

export class Env {
  @IsString()
  @IsNotEmpty()
  DATABASE_URL: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;
}

/** Проверяет окружение при старте. Значения в ошибку не попадают: там могут быть секреты. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { enableImplicitConversion: true });
  const invalid = validateSync(env).map((error) => error.property);
  if (invalid.length > 0) {
    throw new Error(`Не заданы или неверны переменные окружения: ${invalid.join(', ')}`);
  }
  return env;
}
