import { Test, type TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../app.module';
import type { AuditActor } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { publishSeedTemplate } from '../seed/publish-template';
import { AnswersService } from './answers.service';

describe('ответы анкеты в базе', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let answers: AnswersService;
  let intakeId: string;
  let questionId: string;
  const actor: AuditActor = { type: 'PATIENT' };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    prisma = moduleRef.get(PrismaService);
    answers = moduleRef.get(AnswersService, { strict: false });
  });

  afterAll(() => moduleRef.close());

  beforeEach(async () => {
    const versionId = randomUUID();
    await publishSeedTemplate(prisma, 'DENTIST', versionId);
    const intake = await prisma.intake.create({
      data: {
        templateVersion: { connect: { id: versionId } },
        appointment: {
          create: {
            startsAt: new Date(),
            patient: {
              create: { fullName: 'Тест', birthDate: new Date('1990-01-01'), phone: '+70000000000' },
            },
            doctor: {
              create: {
                email: `${randomUUID()}@anamio.test`,
                fullName: 'Тест',
                role: 'DOCTOR',
                passwordHash: '-',
              },
            },
          },
        },
      },
    });
    intakeId = intake.id;
    const question = await prisma.question.findFirstOrThrow({
      where: { versionId, type: 'TEXT', tag: 'ALLERGY' },
    });
    questionId = question.id;
  });

  const actions = async () => {
    const log = await prisma.auditLog.findMany({
      where: { entityId: intakeId },
      orderBy: { createdAt: 'asc' },
    });
    return log.map((entry) => entry.action);
  };

  it('хранит ответ зашифрованным и возвращает исходный', async () => {
    await answers.save(intakeId, [{ questionId, value: 'Пенициллин' }], actor);

    const row = await prisma.answer.findFirstOrThrow({ where: { intakeId } });
    expect(Buffer.from(row.ciphertext).includes('Пенициллин')).toBe(false);
    expect((await answers.read(intakeId, actor)).get(questionId)).toBe('Пенициллин');
  });

  it('повторное сохранение обновляет ответ, а не создаёт дубль', async () => {
    await answers.save(intakeId, [{ questionId, value: 'Нет' }], actor);
    await answers.save(intakeId, [{ questionId, value: 'Пенициллин' }], actor);

    expect(await prisma.answer.count({ where: { intakeId } })).toBe(1);
    expect((await answers.read(intakeId, actor)).get(questionId)).toBe('Пенициллин');
  });

  it('пишет в журнал сохранение и просмотр', async () => {
    await answers.save(intakeId, [{ questionId, value: 'Пенициллин' }], actor);
    await answers.read(intakeId, actor);
    expect(await actions()).toEqual(['intake.answers_saved', 'intake.answers_viewed']);
  });

  it('при ошибке не сохраняет ни ответы, ни запись в журнале', async () => {
    const batch = [
      { questionId, value: 'Пенициллин' },
      { questionId: randomUUID(), value: 'Нет такого вопроса' },
    ];
    await expect(answers.save(intakeId, batch, actor)).rejects.toThrow();
    expect(await prisma.answer.count({ where: { intakeId } })).toBe(0);
    expect(await actions()).toEqual([]);
  });

  it('журнал нельзя изменить или удалить', async () => {
    await answers.read(intakeId, actor);
    const where = { entityId: intakeId };
    await expect(prisma.auditLog.deleteMany({ where })).rejects.toThrow();
    await expect(prisma.auditLog.updateMany({ where, data: { action: 'x' } })).rejects.toThrow();
    expect(await actions()).toEqual(['intake.answers_viewed']);
  });
});
