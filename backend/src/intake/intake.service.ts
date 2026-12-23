import {
  isValidAnswer,
  type Locale,
  missingRequired,
  type TemplateQuestion,
  visibleQuestions,
} from '@anamio/shared';
import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
} from '@nestjs/common';
import { type AuditActor, AuditService } from '../audit/audit.service';
import type { Intake, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QUESTIONS_INCLUDE, toFormQuestion } from '../templates/form';
import { type AnswerInput, AnswersService } from './answers.service';
import { openIntake } from './invitations.service';

@Injectable()
export class IntakeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly answers: AnswersService,
    private readonly audit: AuditService,
  ) {}

  async getForm(id: string, actor: AuditActor) {
    const intake = await this.prisma.intake.findUniqueOrThrow({
      where: { id },
      include: {
        appointment: { include: { doctor: true } },
        templateVersion: { include: { questions: QUESTIONS_INCLUDE } },
      },
    });
    // После отправки и начала приёма ответы пациенту не показываем: ссылка больше не действует
    await this.requireOpen(id);
    const { templateVersion: version, appointment } = intake;
    return {
      id,
      titleRu: version.titleRu,
      titleKk: version.titleKk,
      doctorName: appointment.doctor.fullName,
      startsAt: appointment.startsAt,
      locale: intake.locale,
      consentAt: intake.consentAt,
      questions: version.questions.map(toFormQuestion),
      answers: [...(await this.answers.read(id, actor))].map(([questionId, value]) => ({
        questionId,
        value,
      })),
    };
  }

  async giveConsent(id: string, locale: Locale, actor: AuditActor): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.intake.updateMany({
        where: { id, consentAt: null, ...openIntake() },
        data: { consentAt: new Date(), locale, status: 'IN_PROGRESS' },
      });
      // Повторное согласие ничего не меняет
      if (count === 0) return;
      await this.audit.record('intake.consent_given', actor, { type: 'Intake', id }, tx);
    });
    await this.requireOpen(id);
  }

  async saveAnswers(
    id: string,
    locale: Locale,
    inputs: AnswerInput[],
    actor: AuditActor,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const intake = await this.lock(id, tx);
      await this.requireOpen(id, tx);
      this.requireConsent(intake);
      this.validate(await this.questionsOf(intake, tx), inputs);
      await tx.intake.update({ where: { id }, data: { locale } });
      await this.answers.save(id, inputs, actor, tx);
    });
  }

  /**
   * Отправка заменяет черновик полным набором ответов с устройства.
   * Повтор с тем же ключом возвращает прежний результат.
   */
  async submit(
    id: string,
    submissionKey: string,
    locale: Locale,
    inputs: AnswerInput[],
    actor: AuditActor,
  ): Promise<{ submittedAt: Date }> {
    return this.prisma.$transaction(async (tx) => {
      const intake = await this.lock(id, tx);
      if (intake.submittedAt) {
        if (intake.submissionKey === submissionKey) return { submittedAt: intake.submittedAt };
        throw new ConflictException('Анкета уже отправлена');
      }
      await this.requireOpen(id, tx);
      this.requireConsent(intake);

      const questions = await this.questionsOf(intake, tx);
      this.validate(questions, inputs);
      const all = new Map(
        inputs.flatMap(({ questionId, value }) => (value === null ? [] : [[questionId, value]])),
      );
      const missing = missingRequired(questions, all);
      if (missing.length > 0) {
        throw new BadRequestException({
          message: 'Есть обязательные вопросы без ответа',
          questionIds: missing.map((question) => question.id),
        });
      }

      const shown = new Set(visibleQuestions(questions, all).map((question) => question.id));
      const visible = new Map([...all].filter(([questionId]) => shown.has(questionId)));
      await this.answers.replace(id, visible, actor, tx);
      const submittedAt = new Date();
      await tx.intake.update({
        where: { id },
        data: { status: 'SUBMITTED', submissionKey, submittedAt, locale },
      });
      await this.audit.record('intake.submitted', actor, { type: 'Intake', id }, tx);
      return { submittedAt };
    });
  }

  /** Блокирует строку: параллельные сохранение и отправка выполняются по очереди. */
  private async lock(id: string, tx: Prisma.TransactionClient): Promise<Intake> {
    await tx.$queryRaw`SELECT 1 FROM "Intake" WHERE "id" = ${id}::uuid FOR UPDATE`;
    return tx.intake.findUniqueOrThrow({ where: { id } });
  }

  private async requireOpen(id: string, tx: Prisma.TransactionClient = this.prisma) {
    const open = await tx.intake.count({ where: { id, ...openIntake() } });
    if (open === 0) throw new GoneException('Анкета отправлена или приём уже начался');
  }

  private requireConsent(intake: Intake): void {
    if (!intake.consentAt) throw new ConflictException('Нужно согласие на обработку данных');
  }

  private async questionsOf(intake: Intake, tx: Prisma.TransactionClient) {
    const rows = await tx.question.findMany({
      where: { versionId: intake.templateVersionId },
      ...QUESTIONS_INCLUDE,
    });
    return rows.map(toFormQuestion);
  }

  private validate(questions: TemplateQuestion[], inputs: AnswerInput[]): void {
    const byId = new Map(questions.map((question) => [question.id, question]));
    const invalid = inputs.filter(({ questionId, value }) => {
      const question = byId.get(questionId);
      return !question || (value !== null && !isValidAnswer(question, value));
    });
    if (invalid.length > 0 || new Set(inputs.map((i) => i.questionId)).size !== inputs.length) {
      throw new BadRequestException({
        message: 'Ответ не подходит к вопросу',
        questionIds: invalid.map((input) => input.questionId),
      });
    }
  }
}
