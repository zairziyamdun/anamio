import type { Locale } from '@anamio/shared';
import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type AuditActor, AuditService } from '../audit/audit.service';
import type { Env } from '../config/env';
import type { Prisma } from '../generated/prisma/client';
import {
  NOTIFICATION_PROVIDER,
  type NotificationProvider,
} from '../notifications/notification-provider';
import { TelegramClient } from '../notifications/telegram.client';
import { PrismaService } from '../prisma/prisma.service';
import { messages } from './messages';
import { TokenService } from './token.service';

export interface Invitation {
  /** Токен для QR: пациент запускает с ним бота */
  bindToken: string;
  /** Ссылка на бота; null, если Telegram не настроен */
  botUrl: string | null;
}

/** Анкета ещё доступна пациенту: не отправлена, приём не отменён и не начался. */
export const openIntake = () =>
  ({
    status: { in: ['NOT_STARTED', 'IN_PROGRESS'] },
    appointment: { status: 'SCHEDULED', startsAt: { gt: new Date() } },
  }) satisfies Prisma.IntakeWhereInput;

/** Привязка Telegram и отправка ссылки на анкету. */
@Injectable()
export class InvitationsService implements OnApplicationBootstrap {
  private readonly logger = new Logger(InvitationsService.name);
  private readonly publicUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly audit: AuditService,
    private readonly telegram: TelegramClient,
    @Inject(NOTIFICATION_PROVIDER) private readonly notifications: NotificationProvider,
    config: ConfigService<Env, true>,
  ) {
    this.publicUrl = config.get('PUBLIC_URL', { infer: true }).replace(/\/$/, '');
  }

  onApplicationBootstrap(): void {
    if (!this.telegram.enabled) return;
    void this.telegram.listen(({ chatId, payload }) => this.bind(payload, chatId));
  }

  /** Новый QR. Прежний QR и прежняя ссылка перестают действовать. */
  async invite(appointmentId: string, actor: AuditActor): Promise<Invitation> {
    const { token, hash } = this.tokens.createToken();
    const { count } = await this.prisma.intake.updateMany({
      where: { appointmentId, ...openIntake() },
      data: { bindTokenHash: hash, linkTokenHash: null },
    });
    if (count === 0) {
      const exists = await this.prisma.appointment.count({ where: { id: appointmentId } });
      if (!exists) throw new NotFoundException('Приём не найден');
      throw new ConflictException('Анкета уже отправлена или приём начался');
    }
    await this.audit.record('intake.invited', actor, { type: 'Appointment', id: appointmentId });
    return {
      bindToken: token,
      botUrl: this.telegram.enabled ? await this.botUrl(token) : null,
    };
  }

  /** Пациент запустил бота: привязываем чат и присылаем ссылку. */
  async bind(bindToken: string, chatId: string): Promise<void> {
    const bindTokenHash = this.tokens.hashToken(bindToken);
    const link = this.tokens.createToken();
    const intake = await this.prisma.$transaction(async (tx) => {
      // Токен гасится тем же запросом: второй запуск с ним ничего не найдёт
      const [bound] = await tx.intake.updateManyAndReturn({
        where: { bindTokenHash, ...openIntake() },
        data: { bindTokenHash: null, linkTokenHash: link.hash },
        include: { appointment: { include: { patient: true } } },
      });
      if (!bound) return null;
      await tx.patient.update({
        where: { id: bound.appointment.patientId },
        data: { telegramChatId: chatId },
      });
      await this.audit.record(
        'intake.telegram_bound',
        { type: 'PATIENT' },
        { type: 'Intake', id: bound.id },
        tx,
      );
      return bound;
    });

    if (!intake) {
      await this.notifications.send(chatId, messages.unknownStart);
      return;
    }
    const { startsAt, patient } = intake.appointment;
    await this.sendLink(intake.id, chatId, patient.locale, startsAt, link.token);
  }

  private async sendLink(
    intakeId: string,
    chatId: string,
    locale: Locale,
    startsAt: Date,
    token: string,
  ): Promise<void> {
    await this.notifications.send(
      chatId,
      messages.link(locale, startsAt, `${this.publicUrl}/i/${token}?lang=${locale}`),
    );
    await this.audit.record('intake.link_sent', { type: 'SYSTEM' }, { type: 'Intake', id: intakeId });
  }

  private async botUrl(token: string): Promise<string | null> {
    try {
      return await this.telegram.startLink(token);
    } catch (error) {
      this.logger.warn(error instanceof Error ? error.message : 'Telegram недоступен');
      return null;
    }
  }
}
