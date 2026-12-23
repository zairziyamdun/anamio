import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import type { AuditActor } from '../audit/audit.service';
import { StaffActor } from '../auth/audit-actor';
import { Roles } from '../auth/auth.decorators';
import { DayQueryDto } from '../common.dto';
import { InvitationsService } from '../intake/invitations.service';
import {
  AppointmentDto,
  CreateAppointmentDto,
  DoctorDto,
  InvitationDto,
  PatientDto,
} from './appointments.dto';
import { AppointmentsService } from './appointments.service';

/** Регистратура. */
@Controller()
@Roles('ADMIN')
@ApiCookieAuth()
export class AppointmentsController {
  constructor(
    private readonly appointments: AppointmentsService,
    private readonly invitations: InvitationsService,
  ) {}

  @Get('appointments')
  @ApiOperation({ operationId: 'listAppointments', summary: 'Приёмы за день' })
  @ApiOkResponse({ type: [AppointmentDto] })
  list(@Query() { date }: DayQueryDto, @StaffActor() actor: AuditActor): Promise<AppointmentDto[]> {
    return this.appointments.listDay(date, actor);
  }

  @Post('appointments')
  @ApiOperation({ operationId: 'createAppointment', summary: 'Записать пациента на приём' })
  @ApiCreatedResponse({ type: AppointmentDto })
  @ApiConflictResponse({ description: 'Нет опубликованной анкеты для специальности' })
  create(
    @Body() input: CreateAppointmentDto,
    @StaffActor() actor: AuditActor,
  ): Promise<AppointmentDto> {
    return this.appointments.create(input, actor);
  }

  @Post('appointments/:id/invitation')
  @ApiOperation({
    operationId: 'inviteToIntake',
    summary: 'Новый QR для привязки Telegram; прежние QR и ссылка перестают действовать',
  })
  @ApiCreatedResponse({ type: InvitationDto })
  @ApiConflictResponse({ description: 'Анкета отправлена или приём начался' })
  invite(
    @Param('id', ParseUUIDPipe) id: string,
    @StaffActor() actor: AuditActor,
  ): Promise<InvitationDto> {
    return this.invitations.invite(id, actor);
  }

  @Get('doctors')
  @ApiOperation({ operationId: 'listDoctors', summary: 'Врачи' })
  @ApiOkResponse({ type: [DoctorDto] })
  doctors(): Promise<DoctorDto[]> {
    return this.appointments.listDoctors();
  }

  @Get('patients')
  @ApiOperation({ operationId: 'listPatients', summary: 'Пациенты' })
  @ApiOkResponse({ type: [PatientDto] })
  patients(@StaffActor() actor: AuditActor): Promise<PatientDto[]> {
    return this.appointments.listPatients(actor);
  }
}
