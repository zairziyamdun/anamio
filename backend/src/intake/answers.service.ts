import { Injectable } from '@nestjs/common';
import { type AuditActor, AuditService } from '../audit/audit.service';
import { CryptoService } from '../crypto/crypto.service';
import { PrismaService } from '../prisma/prisma.service';

export type AnswerValue = string | number | string[];

export interface AnswerInput {
  questionId: string;
  value: AnswerValue;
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

  async save(intakeId: string, answers: AnswerInput[], actor: AuditActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      for (const { questionId, value } of answers) {
        const encrypted = this.crypto.encrypt(value, contextOf(intakeId, questionId));
        await tx.answer.upsert({
          where: { intakeId_questionId: { intakeId, questionId } },
          create: { intakeId, questionId, ...encrypted },
          update: encrypted,
        });
      }
      await this.audit.record('intake.answers_saved', actor, { type: 'Intake', id: intakeId }, tx);
    });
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
