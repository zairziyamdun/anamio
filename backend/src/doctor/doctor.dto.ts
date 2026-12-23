import { ALERT_STATES, type AlertState } from '@anamio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { PatientDto } from '../appointments/appointments.dto';
import { IntakeStatus, QuestionTag } from '../generated/prisma/client';

export class SummaryItemDto {
  @ApiProperty({ format: 'uuid' })
  questionId: string;

  @ApiProperty({ enum: QuestionTag, enumName: 'QuestionTag' })
  tag: QuestionTag;

  @ApiProperty()
  textRu: string;

  @ApiProperty()
  textKk: string;

  @ApiProperty({ type: String, nullable: true, description: 'null — не указано' })
  valueRu: string | null;

  @ApiProperty({ type: String, nullable: true })
  valueKk: string | null;
}

export class SummaryDto {
  @ApiProperty({ enum: ALERT_STATES, enumName: 'AlertState' })
  allergy: AlertState;

  @ApiProperty({ enum: ALERT_STATES, enumName: 'AlertState' })
  medication: AlertState;

  @ApiProperty({ type: [SummaryItemDto] })
  items: SummaryItemDto[];
}

export class AppointmentCardDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  startsAt: Date;

  @ApiProperty({ type: PatientDto })
  patient: PatientDto;

  @ApiProperty({ enum: IntakeStatus, enumName: 'IntakeStatus', nullable: true })
  intakeStatus: IntakeStatus | null;

  @ApiProperty({ type: Date, nullable: true })
  submittedAt: Date | null;

  @ApiProperty({ type: Date, nullable: true, description: 'Когда данные записаны в ЭМК' })
  confirmedAt: Date | null;

  @ApiProperty({ type: SummaryDto, nullable: true, description: 'null — анкета не отправлена' })
  summary: SummaryDto | null;
}
