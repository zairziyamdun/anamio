import { clinicDayRange } from '@anamio/shared';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { type AuditActor, AuditService } from '../audit/audit.service';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  AppointmentDto,
  CreateAppointmentDto,
  DoctorDto,
  PatientDto,
} from './appointments.dto';

const INCLUDE = { patient: true, doctor: true, intake: true } satisfies Prisma.AppointmentInclude;

type AppointmentRow = Prisma.AppointmentGetPayload<{ include: typeof INCLUDE }>;

export const toPatientDto = (patient: AppointmentRow['patient']): PatientDto => ({
  id: patient.id,
  fullName: patient.fullName,
  birthDate: patient.birthDate.toISOString().slice(0, 10),
});

const toDoctorDto = ({ id, fullName, specialty }: AppointmentRow['doctor']): DoctorDto => ({
  id,
  fullName,
  specialty,
});

const toDto = (row: AppointmentRow): AppointmentDto => ({
  id: row.id,
  startsAt: row.startsAt,
  patient: toPatientDto(row.patient),
  doctor: toDoctorDto(row.doctor),
  intakeStatus: row.intake?.status ?? null,
  linkSent: Boolean(row.intake?.linkTokenHash),
});

/** Пациенты и записи на приём. */
@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** @param doctorId только приёмы этого врача */
  async listDay(date: string, actor: AuditActor, doctorId?: string): Promise<AppointmentDto[]> {
    const { start, end } = clinicDayRange(date);
    await this.audit.record('appointment.list_viewed', actor);
    const rows = await this.prisma.appointment.findMany({
      where: { doctorId, startsAt: { gte: start, lt: end }, status: { not: 'CANCELLED' } },
      orderBy: { startsAt: 'asc' },
      include: INCLUDE,
    });
    return rows.map(toDto);
  }

  async listDoctors(): Promise<DoctorDto[]> {
    const rows = await this.prisma.user.findMany({
      where: { role: 'DOCTOR', isActive: true },
      orderBy: { fullName: 'asc' },
    });
    return rows.map(toDoctorDto);
  }

  async listPatients(actor: AuditActor): Promise<PatientDto[]> {
    await this.audit.record('patient.list_viewed', actor);
    const rows = await this.prisma.patient.findMany({ orderBy: { fullName: 'asc' }, take: 500 });
    return rows.map(toPatientDto);
  }

  /** Создаёт приём сразу с анкетой по последней опубликованной версии шаблона. */
  async create(input: CreateAppointmentDto, actor: AuditActor): Promise<AppointmentDto> {
    const startsAt = new Date(input.startsAt);
    if (startsAt <= new Date()) throw new BadRequestException('Время приёма уже прошло');
    if (Boolean(input.patientId) === Boolean(input.patient)) {
      throw new BadRequestException('Укажите пациента из списка или нового');
    }

    return this.prisma.$transaction(async (tx) => {
      const doctor = await tx.user.findFirst({
        where: { id: input.doctorId, role: 'DOCTOR', isActive: true },
      });
      if (!doctor?.specialty) throw new BadRequestException('Врач не найден');
      const version = await tx.templateVersion.findFirst({
        where: {
          status: 'PUBLISHED',
          template: { specialty: doctor.specialty, archivedAt: null },
        },
        orderBy: { publishedAt: 'desc' },
      });
      if (!version) throw new ConflictException('Нет опубликованной анкеты для этой специальности');

      const patient = input.patient
        ? await tx.patient.create({
            data: { ...input.patient, birthDate: new Date(input.patient.birthDate) },
          })
        : await tx.patient.findUnique({ where: { id: input.patientId } });
      if (!patient) throw new BadRequestException('Пациент не найден');

      const row = await tx.appointment.create({
        data: {
          startsAt,
          doctorId: doctor.id,
          patientId: patient.id,
          intake: { create: { templateVersionId: version.id, locale: patient.locale } },
        },
        include: INCLUDE,
      });
      await this.audit.record('appointment.created', actor, { type: 'Appointment', id: row.id }, tx);
      return toDto(row);
    });
  }
}
