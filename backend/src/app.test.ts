import { isLocale } from '@anamio/shared';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configureApp, createOpenApiDocument } from './app.setup';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';

describe('приложение', () => {
  const queryRaw = vi.fn();
  let app: INestApplication<Server>;

  beforeEach(async () => {
    queryRaw.mockReset();
    const moduleRef = await Test.createTestingModule({ imports: [PrismaModule, HealthModule] })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: queryRaw })
      .compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterEach(() => app.close());

  it('отвечает 200, когда база доступна', async () => {
    queryRaw.mockResolvedValue([]);
    await request(app.getHttpServer()).get('/api/health').expect(200, { status: 'ok' });
  });

  it('отвечает 503 без подробностей, когда база недоступна', async () => {
    queryRaw.mockRejectedValue(new Error('password=secret'));
    const response = await request(app.getHttpServer()).get('/api/health').expect(503);
    expect(response.text).not.toContain('secret');
  });

  it('описывает API с префиксом /api', () => {
    expect(Object.keys(createOpenApiDocument(app).paths)).toEqual(['/api/health']);
  });

  it('видит общий пакет', () => {
    expect(isLocale('kk')).toBe(true);
  });
});
