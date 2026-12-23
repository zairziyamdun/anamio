import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiConflictResponse,
  ApiGoneResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AuditActor } from '../audit/audit.service';
import { Public } from '../auth/auth.decorators';
import type { Env } from '../config/env';
import { AccessService, PATIENT_COOKIE, PATIENT_SESSION_SECONDS } from './access.service';
import {
  ConsentDto,
  IntakeFormDto,
  IntakeSessionDto,
  LinkDto,
  SaveAnswersDto,
  SubmitDto,
  SubmittedDto,
  VerifyCodeDto,
} from './intake.dto';
import { IntakeService } from './intake.service';
import { PatientGuard } from './patient.guard';

const patient = (ip: string): AuditActor => ({ type: 'PATIENT', ip });

/** Анкета глазами пациента. Сессия сотрудника здесь не действует. */
@Controller('intake')
@Public()
@ApiGoneResponse({ description: 'Ссылка не действует, анкета отправлена или приём начался' })
export class IntakeController {
  private readonly secureCookie: boolean;

  constructor(
    private readonly access: AccessService,
    private readonly intake: IntakeService,
    config: ConfigService<Env, true>,
  ) {
    this.secureCookie = config.get('NODE_ENV', { infer: true }) === 'production';
  }

  @Post('access/code')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'requestAccessCode', summary: 'Прислать код в привязанный чат' })
  @ApiNoContentResponse()
  @ApiTooManyRequestsResponse({ description: 'Код недавно отправлен' })
  requestCode(@Body() { token }: LinkDto, @Ip() ip: string): Promise<void> {
    return this.access.requestCode(token, ip);
  }

  @Post('access/verify')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'verifyAccessCode', summary: 'Войти в анкету по коду' })
  @ApiOkResponse({ type: IntakeSessionDto, description: 'Сессия — в httpOnly cookie' })
  @ApiUnauthorizedResponse({ description: 'Неверный или просроченный код' })
  @ApiTooManyRequestsResponse({ description: 'Слишком много попыток' })
  async verifyCode(
    @Body() { token, code }: VerifyCodeDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<IntakeSessionDto> {
    const { intakeId, session } = await this.access.verifyCode(token, code, ip);
    response.cookie(PATIENT_COOKIE, session, {
      httpOnly: true,
      sameSite: 'strict',
      secure: this.secureCookie,
      path: '/api/intake',
      maxAge: PATIENT_SESSION_SECONDS * 1000,
    });
    return { intakeId };
  }

  @Get(':id')
  @UseGuards(PatientGuard)
  @ApiOperation({ operationId: 'getIntake', summary: 'Вопросы и сохранённые ответы' })
  @ApiOkResponse({ type: IntakeFormDto })
  @ApiUnauthorizedResponse({ description: 'Нужен вход по коду' })
  async getForm(@Param('id', ParseUUIDPipe) id: string, @Ip() ip: string): Promise<IntakeFormDto> {
    const form = await this.intake.getForm(id, patient(ip));
    // Метки вопросов нужны только врачу
    return { ...form, questions: form.questions.map(({ tag, ...question }) => question) };
  }

  @Post(':id/consent')
  @UseGuards(PatientGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'giveConsent', summary: 'Согласие на обработку данных' })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ description: 'Нужен вход по коду' })
  giveConsent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { locale }: ConsentDto,
    @Ip() ip: string,
  ): Promise<void> {
    return this.intake.giveConsent(id, locale, patient(ip));
  }

  @Put(':id/answers')
  @UseGuards(PatientGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'saveAnswers', summary: 'Автосохранение изменённых ответов' })
  @ApiNoContentResponse()
  @ApiUnauthorizedResponse({ description: 'Нужен вход по коду' })
  @ApiConflictResponse({ description: 'Нет согласия на обработку данных' })
  saveAnswers(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { locale, answers }: SaveAnswersDto,
    @Ip() ip: string,
  ): Promise<void> {
    return this.intake.saveAnswers(id, locale, answers, patient(ip));
  }

  @Post(':id/submit')
  @UseGuards(PatientGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'submitIntake', summary: 'Отправить анкету врачу' })
  @ApiOkResponse({ type: SubmittedDto })
  @ApiUnauthorizedResponse({ description: 'Нужен вход по коду' })
  @ApiConflictResponse({ description: 'Нет согласия или анкета отправлена другой попыткой' })
  submit(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { submissionKey, locale, answers }: SubmitDto,
    @Ip() ip: string,
  ): Promise<SubmittedDto> {
    return this.intake.submit(id, submissionKey, locale, answers, patient(ip));
  }
}
