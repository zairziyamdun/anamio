import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Выгружает контракт API в backend/openapi.json; из него фронт генерирует типы. */
async function exportOpenApi(): Promise<void> {
  // База не используется, но окружение проверяется при загрузке AppModule
  process.env.DATABASE_URL ??= 'postgresql://openapi-export';
  process.env.JWT_SECRET ??= randomBytes(32).toString('hex');
  process.env.ENCRYPTION_KEYS ??= `1:${randomBytes(32).toString('base64')}`;

  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('./app.module.js');
  const { configureApp, createOpenApiDocument } = await import('./app.setup.js');

  const app = await NestFactory.create(AppModule, { logger: ['error'] });
  configureApp(app);
  const document = createOpenApiDocument(app);
  writeFileSync(resolve(__dirname, '../openapi.json'), `${JSON.stringify(document, null, 2)}\n`);
  await app.close();
}

void exportOpenApi();
