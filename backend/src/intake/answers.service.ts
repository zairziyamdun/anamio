import type { Answers, AnswerValue } from '@anamio/shared';
import { Injectable } from '@nestjs/common';
import { type AuditActor, AuditService } from '../audit/audit.service';
import { CryptoService } from '../crypto/crypto.service';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface AnswerInput {
  questionId: string;
  /** null — ответ стёрт */
  value: AnswerValue | null;
}

const contextOf = (intakeId: string, questionId: string) => `answer:${intakeId}:${questionId}`;

/** Единственный путь к ответам в базе: шифрует их и пишет каждый доступ в журнал. */
@Injectable()
export class AnswersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
  ) {}

  /** Сохраняет переданные ответы, остальные не трогает. */
  async save(
    intakeId: string,
    answers: AnswerInput[],
    actor: AuditActor,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    if (!tx) return this.prisma.$transaction((own) => this.save(intakeId, answers, actor, own));

    for (const { questionId, value } of answers) {
      if (value === null) {
        await tx.answer.deleteMany({ where: { intakeId, questionId } });
        continue;
      }
      const encrypted = this.crypto.encrypt(value, contextOf(intakeId, questionId));
      await tx.answer.upsert({
        where: { intakeId_questionId: { intakeId, questionId } },
        create: { intakeId, questionId, ...encrypted },
        update: encrypted,
      });
    }
    await this.audit.record('intake.answers_saved', actor, { type: 'Intake', id: intakeId }, tx);
  }

  /** Оставляет в анкете только переданные ответы. */
  async replace(
    intakeId: string,
    answers: Answers,
    actor: AuditActor,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    await tx.answer.deleteMany({ where: { intakeId, questionId: { notIn: [...answers.keys()] } } });
    const inputs = [...answers].map(([questionId, value]) => ({ questionId, value }));
    await this.save(intakeId, inputs, actor, tx);
  }

  async read(intakeId: string, actor: AuditActor): Promise<Map<string, AnswerValue>> {
    // Сначала журнал: если записать просмотр не удалось, данные не отдаём
    await this.audit.record('intake.answers_viewed', actor, { type: 'Intake', id: intakeId });
    const rows = await this.prisma.answer.findMany({ where: { intakeId } });
    return new Map(
      rows.map((row) => [
        row.questionId,
        this.crypto.decrypt(row, contextOf(intakeId, row.questionId)) as AnswerValue,
      ]),
    );
  }
}
