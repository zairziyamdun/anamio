import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../app.module';
import { configureApp } from '../app.setup';
import { hashPassword } from '../auth/password';
import { PrismaService } from '../prisma/prisma.service';
import { publishSeedTemplate } from '../seed/publish-template';
import type { TemplateDto, TemplateVersionDto } from './templates.dto';

const PASSWORD = 'test-password-123';
/** Другие тесты эту специальность не трогают: шаблон на специальность один */
const SPECIALTY = 'GYNECOLOGIST';

describe('конструктор анкет', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  let admin: ReturnType<typeof request.agent>;
  let doctor: ReturnType<typeof request.agent>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<INestApplication<Server>>({ logger: false });
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    prisma = app.get(PrismaService);
    const passwordHash = await hashPassword(PASSWORD);
    const login = async (role: 'ADMIN' | 'DOCTOR') => {
      const email = `${randomUUID()}@anamio.test`;
      const specialty = role === 'DOCTOR' ? SPECIALTY : null;
      await prisma.user.create({ data: { email, passwordHash, role, fullName: 'Тест', specialty } });
      const agent = request.agent(app.getHttpServer());
      await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
      return agent;
    };
    [admin, doctor] = await Promise.all([login('ADMIN'), login('DOCTOR')]);
    await publishSeedTemplate(prisma, SPECIALTY, randomUUID());
  });

  beforeEach(async () => {
    await prisma.templateVersion.deleteMany({
      where: { status: 'DRAFT', template: { specialty: SPECIALTY } },
    });
  });

  afterAll(() => app.close());

  const current = async () => {
    const list = (await admin.get('/api/templates').expect(200)).body as TemplateDto[];
    return list.find((template) => template.specialty === SPECIALTY)!;
  };
  const createDraft = async (empty = false) =>
    (await admin.post(`/api/templates/${SPECIALTY}/draft`).send({ empty }).expect(201))
      .body as TemplateVersionDto;
  const url = ({ id }: { id: string }) => `/api/templates/versions/${id}`;
  const content = ({ updatedAt, titleRu, titleKk, questions }: TemplateVersionDto) => ({
    updatedAt,
    titleRu,
    titleKk,
    questions,
  });

  it('копия → правка → публикация не меняет прежнюю версию', async () => {
    const before = await current();
    const original = (await admin.get(url(before.published!)).expect(200))
      .body as TemplateVersionDto;
    const draft = await createDraft();
    expect(draft.questions).toHaveLength(original.questions.length);
    expect(draft.questions[0]!.id).not.toBe(original.questions[0]!.id);

    const saved = (
      await admin
        .put(url(draft))
        .send({ ...content(draft), titleRu: 'Новая анкета' })
        .expect(200)
    ).body as TemplateVersionDto;
    expect(saved.questions).toEqual(draft.questions);
    expect((await current()).published!.id).toBe(original.id);

    await admin.post(`${url(draft)}/publish`).send({ updatedAt: saved.updatedAt }).expect(200);
    expect(await current()).toMatchObject({
      published: { id: draft.id, titleRu: 'Новая анкета', number: before.published!.number + 1 },
      draft: null,
    });
    expect((await admin.get(url(original)).expect(200)).body).toEqual(original);
    const actions = await prisma.auditLog.findMany({ where: { entityId: draft.id } });
    expect(actions.map(({ action }) => action).sort()).toEqual([
      'template.draft_created',
      'template.draft_saved',
      'template.published',
    ]);
  });

  it('опубликованную версию нельзя изменить, опубликовать снова и удалить', async () => {
    const { published } = await current();
    const version = (await admin.get(url(published!)).expect(200)).body as TemplateVersionDto;
    await admin.put(url(version)).send(content(version)).expect(409);
    await admin
      .post(`${url(version)}/publish`)
      .send({ updatedAt: version.updatedAt })
      .expect(409);
    await admin.delete(url(version)).expect(404);
  });

  it('не публикует анкету без вопросов об аллергии и препаратах', async () => {
    const draft = await createDraft(true);
    const response = await admin
      .post(`${url(draft)}/publish`)
      .send({ updatedAt: draft.updatedAt })
      .expect(422);
    expect(response.body).toMatchObject({
      problems: [{ code: 'TITLE_MISSING' }, { code: 'NO_ALLERGY' }, { code: 'NO_MEDICATION' }],
    });
    expect((await current()).draft!.id).toBe(draft.id);
  });

  it('не затирает чужие правки', async () => {
    const draft = await createDraft();
    await admin.put(url(draft)).send(content(draft)).expect(200);
    await admin.put(url(draft)).send(content(draft)).expect(409);
  });

  it('держит один черновик и удаляет его', async () => {
    const draft = await createDraft();
    await admin.post(`/api/templates/${SPECIALTY}/draft`).send({ empty: true }).expect(409);
    await admin.delete(url(draft)).expect(204);
    await admin.get(url(draft)).expect(404);
  });

  it('отклоняет чужие и повторные id вопросов', async () => {
    const draft = await createDraft();
    const [first, ...rest] = draft.questions;
    const save = (questions: TemplateVersionDto['questions']) =>
      admin.put(url(draft)).send({ ...content(draft), questions });
    await save([first!, ...rest, first!]).expect(400);
    const orphan = [{ sourceQuestionId: randomUUID(), operator: 'EQUALS' as const, value: 'yes' }];
    await save([{ ...first!, conditions: orphan }, ...rest]).expect(400);
    const { published } = await current();
    const other = (await admin.get(url(published!)).expect(200)).body as TemplateVersionDto;
    await save(other.questions).expect(409);
  });

  it('открыт только админу', async () => {
    await doctor.get('/api/templates').expect(403);
    await doctor.post(`/api/templates/${SPECIALTY}/draft`).send({ empty: true }).expect(403);
  });
});
