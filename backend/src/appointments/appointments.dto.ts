import { LOCALES, type Locale } from '@anamio/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { IsCalendarDate } from '../common.dto';
import { IntakeStatus, Specialty } from '../generated/prisma/client';

export class NewPatientDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  fullName: string;

  @ApiProperty({ format: 'date' })
  @IsCalendarDate()
  birthDate: string;

  @ApiProperty({ example: '+70000000001' })
  @Matches(/^\+\d{11,15}$/)
  phone: string;

  @ApiProperty({ enum: LOCALES, enumName: 'Locale' })
  @IsIn(LOCALES)
  locale: Locale;
}

export class CreateAppointmentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  doctorId: string;

  @ApiProperty({ format: 'date-time' })
  @IsISO8601({ strict: true })
  startsAt: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Пациент из списка' })
  @IsOptional()
  @IsUUID()
  patientId?: string;

  @ApiPropertyOptional({ type: NewPatientDto, description: 'Новый пациент' })
  @IsOptional()
  @ValidateNested()
  @Type(() => NewPatientDto)
  patient?: NewPatientDto;
}

export class DoctorDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty({ enum: Specialty, enumName: 'Specialty', nullable: true })
  specialty: Specialty | null;
}

export class PatientDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty({ format: 'date' })
  birthDate: string;
}

export class AppointmentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  startsAt: Date;

  @ApiProperty({ type: PatientDto })
  patient: PatientDto;

  @ApiProperty({ type: DoctorDto })
  doctor: DoctorDto;

  @ApiProperty({
    enum: IntakeStatus,
    enumName: 'IntakeStatus',
    nullable: true,
    description: 'null — анкеты нет',
  })
  intakeStatus: IntakeStatus | null;

  @ApiProperty({ description: 'Ссылка на анкету отправлена пациенту' })
  linkSent: boolean;
}

export class InvitationDto {
  @ApiProperty({ description: 'Одноразовый токен привязки' })
  bindToken: string;

  @ApiProperty({ type: String, nullable: true, description: 'Ссылка на бота для QR' })
  botUrl: string | null;
}
