import { buildSummary } from '@anamio/shared';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { toPatientDto } from '../appointments/appointments.service';
import { type AuditActor, AuditService } from '../audit/audit.service';
import { EMR_PROVIDER, type EmrProvider } from '../emr/emr-provider';
import { AnswersService } from '../intake/answers.service';
import { QUESTIONS_INCLUDE, toFormQuestion } from '../templates/form';
import { PrismaService } from '../prisma/prisma.service';
import type { AppointmentCardDto } from './doctor.dto';

@Injectable()
export class DoctorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly answers: AnswersService,
    private readonly audit: AuditService,
    @Inject(EMR_PROVIDER) private readonly emr: EmrProvider,
  ) {}

  /** Врач видит только свои приёмы, а ответы — только после отправки анкеты. */
  async getCard(id: string, doctorId: string, actor: AuditActor): Promise<AppointmentCardDto> {
    const { patient, intake, startsAt } = await this.find(id, doctorId);
    const submitted = intake?.submittedAt ? intake : null;
    return {
      id,
      startsAt,
      patient: toPatientDto(patient),
      intakeStatus: intake?.status ?? null,
      submittedAt: intake?.submittedAt ?? null,
      confirmedAt: intake?.emrRecord?.confirmedAt ?? null,
      summary: submitted
        ? buildSummary(
            submitted.templateVersion.questions.map(toFormQuestion),
            await this.answers.read(submitted.id, actor),
          )
        : null,
    };
  }

  /** Подтверждение врача — единственный путь данных в ЭМК. Повтор безопасен. */
  async confirm(id: string, doctorId: string, actor: AuditActor): Promise<AppointmentCardDto> {
    const { intake, patientId } = await this.find(id, doctorId);
    if (!intake?.submittedAt) throw new ConflictException('Пациент ещё не отправил анкету');

    if (intake.status === 'SUBMITTED') {
      const summary = buildSummary(
        intake.templateVersion.questions.map(toFormQuestion),
        await this.answers.read(intake.id, actor),
      );
      // Сначала ЭМК: если запись не удалась, анкета останется неподтверждённой
      await this.emr.write({
        intakeId: intake.id,
        patientId,
        confirmedById: doctorId,
        confirmedAt: new Date(),
        summary,
      });
      await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.intake.updateMany({
          where: { id: intake.id, status: 'SUBMITTED' },
          data: { status: 'CONFIRMED' },
        });
        if (count === 0) return;
        await this.audit.record('emr.confirmed', actor, { type: 'Intake', id: intake.id }, tx);
      });
    }
    return this.getCard(id, doctorId, actor);
  }

  private async find(id: string, doctorId: string) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, doctorId },
      include: {
        patient: true,
        intake: {
          include: {
            emrRecord: true,
            templateVersion: { include: { questions: QUESTIONS_INCLUDE } },
          },
        },
      },
    });
    if (!appointment) throw new NotFoundException('Приём не найден');
    return appointment;
  }
}
