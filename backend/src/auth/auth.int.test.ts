import { Controller, Get, type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../app.module';
import { configureApp } from '../app.setup';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Roles } from './auth.decorators';
import { SESSION_COOKIE } from './auth.service';
import { hashPassword } from './password';

const PASSWORD = 'test-password-123';

@Controller('probe')
class ProbeController {
  @Get('any')
  any() {
    return {};
  }

  @Get('admin')
  @Roles('ADMIN')
  admin() {
    return {};
  }
}

describe('вход и роли', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  let passwordHash: string;
  let attempts: ThrottlerStorageService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProbeController],
    })
      .overrideProvider(ThrottlerStorage)
      .useValue({
        increment: (...args: Parameters<ThrottlerStorageService['increment']>) =>
          attempts.increment(...args),
      } satisfies ThrottlerStorage)
      .compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>({ logger: false });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    passwordHash = await hashPassword(PASSWORD);
  });

  // Попытки входа из одного теста не должны влиять на другой
  beforeEach(() => {
    attempts = new ThrottlerStorageService();
  });

  afterAll(() => app.close());

  function createUser(data: Partial<Prisma.UserCreateInput> = {}) {
    return prisma.user.create({
      data: {
        email: `${randomUUID()}@anamio.test`,
        fullName: 'Тестовый врач',
        role: 'DOCTOR',
        passwordHash,
        ...data,
      },
    });
  }

  const login = (email: string, password = PASSWORD) =>
    request(app.getHttpServer()).post('/api/auth/login').send({ email, password });

  async function agentFor(email: string) {
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
    return agent;
  }

  it('входит, узнаёт пользователя и выходит', async () => {
    const user = await createUser();
    const agent = await agentFor(user.email);
    const expected = { id: user.id, email: user.email, fullName: user.fullName, role: 'DOCTOR' };
    await agent.get('/api/auth/me').expect(200, expected);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);

    const log = await prisma.auditLog.findMany({
      where: { actorId: user.id },
      orderBy: { createdAt: 'asc' },
    });
    expect(log.map((entry) => entry.action)).toEqual(['auth.login', 'auth.logout']);
  });

  it('отдаёт сессию только в защищённой cookie', async () => {
    const user = await createUser();
    const response = await login(user.email.toUpperCase()).expect(200);
    const cookie = String(response.headers['set-cookie']);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
    expect(Object.keys(response.body as object).sort()).toEqual(['email', 'fullName', 'id', 'role']);
  });

  it('одинаково отвечает на неверный пароль, чужой email и блокировку', async () => {
    const user = await createUser();
    const blocked = await createUser({ isActive: false });
    const responses = [
      await login(user.email, 'wrong-password').expect(401),
      await login(`${randomUUID()}@anamio.test`).expect(401),
      await login(blocked.email).expect(401),
    ];
    expect(new Set(responses.map((response) => response.text)).size).toBe(1);

    const failed = await prisma.auditLog.findMany({ where: { entityId: user.id } });
    expect(failed.map((entry) => entry.action)).toEqual(['auth.login_failed']);
  });

  it('ограничивает число попыток входа', async () => {
    for (let attempt = 0; attempt < 10; attempt++) await login('bad').expect(400);
    await login('bad').expect(429);
    // Без прокси чужому заголовку не верим: иначе лимит легко обойти
    await login('bad').set('X-Forwarded-For', '203.0.113.7').expect(429);
  });

  it('закрывает маршруты без входа и проверяет роль', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/probe/any').expect(401);
    await request(server).get('/api/health').expect(200);

    const doctor = await agentFor((await createUser()).email);
    await doctor.get('/api/probe/any').expect(200);
    await doctor.get('/api/probe/admin').expect(403);

    const admin = await agentFor((await createUser({ role: 'ADMIN' })).email);
    await admin.get('/api/probe/admin').expect(200);
  });

  it('блокировка действует сразу, без повторного входа', async () => {
    const user = await createUser();
    const agent = await agentFor(user.email);
    await prisma.user.update({ where: { id: user.id }, data: { isActive: false } });
    await agent.get('/api/auth/me').expect(401);
  });

  it('отклоняет просроченный токен, токен пациента и чужую подпись', async () => {
    const user = await createUser();
    const jwt = app.get(JwtService, { strict: false });
    const tokens = [
      jwt.sign({}, { subject: user.id, audience: 'staff', expiresIn: -1 }),
      jwt.sign({}, { subject: user.id, audience: 'patient' }),
      new JwtService({ secret: 'another-secret' }).sign({}, { subject: user.id, audience: 'staff' }),
    ];
    for (const token of tokens) {
      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Cookie', `${SESSION_COOKIE}=${token}`)
        .expect(401);
    }
  });
});
