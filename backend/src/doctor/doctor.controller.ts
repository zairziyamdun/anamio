import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { AppointmentDto } from '../appointments/appointments.dto';
import { AppointmentsService } from '../appointments/appointments.service';
import type { AuditActor } from '../audit/audit.service';
import { StaffActor } from '../auth/audit-actor';
import { type AuthUser, CurrentUser, Roles } from '../auth/auth.decorators';
import { DayQueryDto } from '../common.dto';
import { AppointmentCardDto } from './doctor.dto';
import { DoctorService } from './doctor.service';

@Controller('doctor/appointments')
@Roles('DOCTOR')
@ApiCookieAuth()
export class DoctorController {
  constructor(
    private readonly doctor: DoctorService,
    private readonly appointments: AppointmentsService,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'listMyAppointments', summary: 'Мои приёмы за день' })
  @ApiOkResponse({ type: [AppointmentDto] })
  list(
    @Query() { date }: DayQueryDto,
    @CurrentUser() user: AuthUser,
    @StaffActor() actor: AuditActor,
  ): Promise<AppointmentDto[]> {
    return this.appointments.listDay(date, actor, user.id);
  }

  @Get(':id')
  @ApiOperation({ operationId: 'getAppointmentCard', summary: 'Карта приёма со сводкой' })
  @ApiOkResponse({ type: AppointmentCardDto })
  @ApiNotFoundResponse({ description: 'Приёма нет или он у другого врача' })
  card(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @StaffActor() actor: AuditActor,
  ): Promise<AppointmentCardDto> {
    return this.doctor.getCard(id, user.id, actor);
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'confirmIntake', summary: 'Подтвердить и записать в ЭМК' })
  @ApiOkResponse({ type: AppointmentCardDto })
  @ApiNotFoundResponse({ description: 'Приёма нет или он у другого врача' })
  @ApiConflictResponse({ description: 'Анкета ещё не отправлена' })
  confirm(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @StaffActor() actor: AuditActor,
  ): Promise<AppointmentCardDto> {
    return this.doctor.confirm(id, user.id, actor);
  }
}
