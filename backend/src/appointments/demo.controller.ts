import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
} from '@nestjs/swagger';
import { Roles } from '../auth/auth.decorators';
import type { Env } from '../config/env';
import { LinkDto } from '../intake/intake.dto';
import { InvitationsService } from '../intake/invitations.service';
import { DemoInbox } from '../notifications/demo-inbox';
import { TelegramClient } from '../notifications/telegram.client';

const DEMO_CHAT = 'demo';

export class DemoMessageDto {
  @ApiProperty()
  text: string;

  @ApiProperty()
  sentAt: Date;
}

/** «Демо-телефон»: показать сценарий без Telegram. Выключен, если настроен бот. */
@Controller('demo')
@Roles('ADMIN')
@ApiCookieAuth()
@ApiNotFoundResponse({ description: 'Демо-режим выключен' })
export class DemoController {
  private readonly enabled: boolean;

  constructor(
    private readonly inbox: DemoInbox,
    private readonly invitations: InvitationsService,
    telegram: TelegramClient,
    config: ConfigService<Env, true>,
  ) {
    this.enabled = !telegram.enabled && config.get('DEMO_INBOX', { infer: true }) === 'true';
  }

  @Get('messages')
  @ApiOperation({ operationId: 'listDemoMessages', summary: 'Сообщения пациентам' })
  @ApiOkResponse({ type: [DemoMessageDto] })
  messages(): DemoMessageDto[] {
    this.requireEnabled();
    return this.inbox.list().map(({ text, sentAt }) => ({ text, sentAt }));
  }

  @Post('start')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'startDemoBot', summary: 'Запустить бота вместо пациента' })
  @ApiNoContentResponse()
  async start(@Body() { token }: LinkDto): Promise<void> {
    this.requireEnabled();
    await this.invitations.bind(token, DEMO_CHAT);
  }

  private requireEnabled(): void {
    if (!this.enabled) throw new NotFoundException('Демо-режим выключен');
  }
}
