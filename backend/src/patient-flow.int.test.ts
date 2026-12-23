import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { hashPassword } from './auth/password';
import type { AppointmentCardDto } from './doctor/doctor.dto';
import type { AnswerDto, IntakeFormDto } from './intake/intake.dto';
import { DemoInbox } from './notifications/demo-inbox';
import { PrismaService } from './prisma/prisma.service';
import { publishSeedTemplate } from './seed/publish-template';

const PASSWORD = 'test-password-123';
const MINUTE = 60 * 1000;

/** Сквозной сценарий: запись → Telegram → код → анкета → врач → ЭМК. */
describe('путь пациента', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  let inbox: DemoInbox;
  let throttler: ThrottlerStorageService;
  let admin: ReturnType<typeof request.agent>;
  let doctor: ReturnType<typeof request.agent>;
  let otherDoctor: ReturnType<typeof request.agent>;
  let doctorId: string;

  async function staff(role: 'ADMIN' | 'DOCTOR', passwordHash: string) {
    const email = `${randomUUID()}@anamio.test`;
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role,
        fullName: 'Тест',
        specialty: role === 'DOCTOR' ? 'THERAPIST' : null,
      },
    });
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
    return { agent, id: user.id };
  }

  beforeAll(async () => {
    throttler = new ThrottlerStorageService();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ThrottlerStorage)
      .useValue({
        increment: (...args: Parameters<ThrottlerStorageService['increment']>) =>
          throttler.increment(...args),
      } satisfies ThrottlerStorage)
      .compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>({ logger: false });
    configureApp(app);
    // Один порт на все запросы: supertest не поднимает сервер заново
    await app.listen(0, '127.0.0.1');
    prisma = app.get(PrismaService);
    inbox = app.get(DemoInbox, { strict: false });

    await publishSeedTemplate(prisma, 'THERAPIST', randomUUID());
    const hash = await hashPassword(PASSWORD);
    admin = (await staff('ADMIN', hash)).agent;
    ({ agent: doctor, id: doctorId } = await staff('DOCTOR', hash));
    otherDoctor = (await staff('DOCTOR', hash)).agent;
  });

  beforeEach(() => {
    throttler = new ThrottlerStorageService();
  });

  afterAll(() => app.close());

  const lastMessage = () => inbox.list()[0]?.text ?? '';
  const lastCode = () => /\d{6}/.exec(lastMessage())?.[0] ?? '';

  async function book(): Promise<string> {
    const response = await admin
      .post('/api/appointments')
      .send({
        doctorId,
        startsAt: new Date(Date.now() + 24 * 60 * MINUTE).toISOString(),
        patient: {
          fullName: 'Вымышленный Пациент',
          birthDate: '1990-05-20',
          phone: '+70000000000',
          locale: 'ru',
        },
      })
      .expect(201);
    return (response.body as { id: string }).id;
  }

  /** Возвращает токен из ссылки, которую пациент получил в чат. */
  async function openLink(appointmentId: string): Promise<string> {
    const response = await admin
      .post(`/api/appointments/${appointmentId}/invitation`)
      .expect(201);
    await admin
      .post('/api/demo/start')
      .send({ token: (response.body as { bindToken: string }).bindToken })
      .expect(204);
    return /\/i\/([\da-f]{32})/.exec(lastMessage())?.[1] ?? '';
  }

  const patientAgent = () => request.agent(app.getHttpServer());

  async function login(link: string) {
    const agent = patientAgent();
    await agent.post('/api/intake/access/code').send({ token: link }).expect(204);
    const response = await agent
      .post('/api/intake/access/verify')
      .send({ token: link, code: lastCode() })
      .expect(200);
    const { intakeId } = response.body as { intakeId: string };
    return { agent, url: `/api/intake/${intakeId}`, intakeId };
  }

  async function start() {
    const appointmentId = await book();
    const link = await openLink(appointmentId);
    const session = await login(link);
    await session.agent.post(`${session.url}/consent`).send({ locale: 'ru' }).expect(204);
    const form = (await session.agent.get(session.url).expect(200)).body as IntakeFormDto;
    const id = (text: string) => {
      const found = form.questions.find((question) => question.textRu.startsWith(text));
      if (!found) throw new Error(`Нет вопроса «${text}»`);
      return found.id;
    };
    const answers: AnswerDto[] = [
      { questionId: id('Что вас'), value: 'Кашель' },
      { questionId: id('Насколько'), value: 4 },
      { questionId: id('Есть ли у вас аллергия'), value: 'yes' },
      { questionId: id('На что аллергия'), value: 'Пенициллин, сыпь' },
      { questionId: id('Принимаете'), value: 'no' },
    ];
    return { ...session, appointmentId, link, id, answers };
  }

  const submission = (answers: AnswerDto[], submissionKey: string = randomUUID()) => ({
    submissionKey,
    locale: 'ru',
    answers,
  });

  it('проходит от записи до ЭМК, и данные попадают туда только после подтверждения', async () => {
    const { agent, url, appointmentId, intakeId, answers } = await start();
    const card = `/api/doctor/appointments/${appointmentId}`;

    const before = (await doctor.get(card).expect(200)).body as AppointmentCardDto;
    expect(before.summary).toBeNull();
    await doctor.post(`${card}/confirm`).expect(409);

    await agent.post(`${url}/submit`).send(submission(answers)).expect(200);
    const submitted = (await doctor.get(card).expect(200)).body as AppointmentCardDto;
    expect(submitted.summary).toMatchObject({ allergy: 'REPORTED', medication: 'DENIED' });
    expect(submitted.summary?.items.map((item) => item.valueRu)).toContain('Пенициллин, сыпь');
    expect(submitted.confirmedAt).toBeNull();
    expect(await prisma.emrRecord.count({ where: { intakeId } })).toBe(0);

    const confirmed = (await doctor.post(`${card}/confirm`).expect(200)).body as AppointmentCardDto;
    expect(confirmed.intakeStatus).toBe('CONFIRMED');
    const repeated = (await doctor.post(`${card}/confirm`).expect(200)).body as AppointmentCardDto;
    expect(repeated.confirmedAt).toBe(confirmed.confirmedAt);

    const [record, ...rest] = await prisma.emrRecord.findMany({ where: { intakeId } });
    expect(rest).toEqual([]);
    expect(Buffer.from(record!.ciphertext).includes('Пенициллин')).toBe(false);

    const log = await prisma.auditLog.findMany({
      where: { entityId: intakeId, action: 'emr.confirmed' },
    });
    expect(log.map((entry) => entry.actorId)).toEqual([doctorId]);
  });

  it('не показывает приём чужому врачу и админу', async () => {
    const appointmentId = await book();
    const card = `/api/doctor/appointments/${appointmentId}`;
    await otherDoctor.get(card).expect(404);
    await otherDoctor.post(`${card}/confirm`).expect(404);
    await admin.get(card).expect(403);
    await doctor.post(`/api/appointments/${appointmentId}/invitation`).expect(403);
  });

  it('продолжает с сохранёнными ответами после нового входа', async () => {
    const { agent, url, link, intakeId, answers } = await start();
    await agent.put(`${url}/answers`).send({ locale: 'kk', answers: answers.slice(0, 2) }).expect(204);
    await agent
      .put(`${url}/answers`)
      .send({ locale: 'kk', answers: [{ ...answers[0], value: null }] })
      .expect(204);

    await prisma.accessCode.updateMany({
      where: { intakeId },
      data: { createdAt: new Date(Date.now() - 2 * MINUTE) },
    });
    const again = await login(link);
    const form = (await again.agent.get(again.url).expect(200)).body as IntakeFormDto;
    expect(form.answers).toEqual([answers[1]]);
    expect(form.locale).toBe('kk');
  });

  it('повтор отправки не создаёт дубль, другая попытка отклоняется', async () => {
    const { agent, url, answers, intakeId } = await start();
    const body = submission(answers);
    const responses = await Promise.all([
      agent.post(`${url}/submit`).send(body).expect(200),
      agent.post(`${url}/submit`).send(body).expect(200),
    ]);
    expect(responses[0].body).toEqual(responses[1].body);
    expect(await prisma.answer.count({ where: { intakeId } })).toBe(answers.length);
    await agent.post(`${url}/submit`).send(submission(answers)).expect(409);
  });

  it('после отправки ссылка и правка не действуют', async () => {
    const { agent, url, link, answers } = await start();
    await agent.post(`${url}/submit`).send(submission(answers)).expect(200);
    await patientAgent().post('/api/intake/access/code').send({ token: link }).expect(410);
    await agent.put(`${url}/answers`).send({ locale: 'ru', answers }).expect(410);
    await agent.get(url).expect(410);
  });

  it('проверяет ответы сам и не сохраняет скрытые', async () => {
    const { agent, url, answers, id, intakeId } = await start();
    const submit = (list: AnswerDto[]) => agent.post(`${url}/submit`).send(submission(list));

    const missing = await submit(answers.filter((a) => a.questionId !== id('На что'))).expect(400);
    expect(missing.body).toMatchObject({ questionIds: [id('На что')] });
    await submit([...answers, { questionId: randomUUID(), value: 'x' }]).expect(400);
    await submit(answers.map((a) => (a.value === 4 ? { ...a, value: 11 } : a))).expect(400);

    await submit(answers.map((a) => (a.value === 'yes' ? { ...a, value: 'no' } : a))).expect(200);
    const saved = await prisma.answer.findMany({ where: { intakeId } });
    expect(saved.map((answer) => answer.questionId)).not.toContain(id('На что'));
  });

  it('принимает длинные ответы на все текстовые вопросы', async () => {
    const { agent, url, answers } = await start();
    const form = (await agent.get(url).expect(200)).body as IntakeFormDto;
    const long = form.questions
      .filter((question) => question.type === 'TEXT')
      .map((question) => ({ questionId: question.id, value: 'ы'.repeat(2000) }));
    const others = answers.filter((a) => !long.some((b) => b.questionId === a.questionId));
    // Запас до 100 КБ — прежнего предела сервера — выбираем пробелами вокруг JSON
    const body = JSON.stringify(submission([...others, ...long])) + ' '.repeat(100 * 1024);
    await agent.post(`${url}/submit`).type('json').send(body).expect(200);
  });

  it('не принимает ответы без согласия', async () => {
    const { agent, url } = await login(await openLink(await book()));
    await agent.put(`${url}/answers`).send({ locale: 'ru', answers: [] }).expect(409);
  });

  it('сессия открывает только свою анкету', async () => {
    const first = await start();
    const second = await start();
    await first.agent.get(second.url).expect(401);
    await patientAgent().get(first.url).expect(401);
    await doctor.get(first.url).expect(401);
  });

  describe('код и ссылка', () => {
    const verify = (token: string, code: string) =>
      patientAgent().post('/api/intake/access/verify').send({ token, code });
    const requestCode = (token: string) =>
      patientAgent().post('/api/intake/access/code').send({ token });

    it('отклоняет неверный, повторный и просроченный код', async () => {
      const link = await openLink(await book());
      await requestCode(link).expect(204);
      const code = lastCode();
      await verify(link, code === '000000' ? '000001' : '000000').expect(401);
      await verify(link, code).expect(200);
      await verify(link, code).expect(401);

      const expired = await openLink(await book());
      await requestCode(expired).expect(204);
      const intake = await prisma.intake.findFirstOrThrow({ orderBy: { createdAt: 'desc' } });
      await prisma.accessCode.updateMany({
        where: { intakeId: intake.id },
        data: { expiresAt: new Date(Date.now() - 1) },
      });
      await verify(expired, lastCode()).expect(401);
    });

    it('после пяти ошибок не принимает и верный код', async () => {
      const link = await openLink(await book());
      await requestCode(link).expect(204);
      const code = lastCode();
      const wrong = code === '000000' ? '000001' : '000000';
      for (let attempt = 0; attempt < 5; attempt++) await verify(link, wrong).expect(401);
      await verify(link, code).expect(401);
    });

    it('не присылает новый код чаще раза в минуту', async () => {
      const link = await openLink(await book());
      await requestCode(link).expect(204);
      await requestCode(link).expect(429);
    });

    it('QR одноразовый, а новый QR отключает прежнюю ссылку', async () => {
      const appointmentId = await book();
      const invite = async () =>
        (await admin.post(`/api/appointments/${appointmentId}/invitation`).expect(201)).body as {
          bindToken: string;
        };
      const { bindToken: token } = await invite();
      await admin.post('/api/demo/start').send({ token }).expect(204);
      const link = /\/i\/([\da-f]{32})/.exec(lastMessage())?.[1] ?? '';
      await admin.post('/api/demo/start').send({ token }).expect(204);
      expect(lastMessage()).toContain('недействительна');

      await invite();
      await requestCode(link).expect(410);
    });

    it('ссылка перестаёт действовать, когда приём начался', async () => {
      const appointmentId = await book();
      const link = await openLink(appointmentId);
      await prisma.appointment.update({
        where: { id: appointmentId },
        data: { startsAt: new Date(Date.now() - 1) },
      });
      await requestCode(link).expect(410);
    });

    it('хранит только хеши токена и кода', async () => {
      const appointmentId = await book();
      const link = await openLink(appointmentId);
      await requestCode(link).expect(204);
      const intake = await prisma.intake.findUniqueOrThrow({
        where: { appointmentId },
        include: { accessCodes: true },
      });
      expect(JSON.stringify(intake)).not.toContain(link);
      expect(JSON.stringify(intake.accessCodes[0]?.codeHash)).not.toContain(lastCode());
    });
  });
});
