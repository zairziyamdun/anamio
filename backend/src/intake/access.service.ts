import {
  GoneException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuditService } from '../audit/audit.service';
import {
  NOTIFICATION_PROVIDER,
  type NotificationProvider,
} from '../notifications/notification-provider';
import { PrismaService } from '../prisma/prisma.service';
import { openIntake } from './invitations.service';
import { messages } from './messages';
import { TokenService } from './token.service';

export const PATIENT_COOKIE = 'anamio_patient';
export const PATIENT_SESSION_SECONDS = 24 * 60 * 60;
const AUDIENCE = 'patient';

const MINUTE = 60 * 1000;
const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_AFTER_MS = MINUTE;
const MAX_CODES_PER_HOUR = 6;

/** Вход пациента: ссылка + одноразовый код из привязанного чата. */
@Injectable()
export class AccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    @Inject(NOTIFICATION_PROVIDER) private readonly notifications: NotificationProvider,
  ) {}

  async requestCode(linkToken: string, ip?: string): Promise<void> {
    const intake = await this.findByLink(linkToken);
    const { patient } = intake.appointment;
    if (!patient.telegramChatId) throw new GoneException('Ссылка недействительна');

    const recent = await this.prisma.accessCode.findMany({
      where: { intakeId: intake.id, createdAt: { gt: new Date(Date.now() - 60 * MINUTE) } },
      orderBy: { createdAt: 'desc' },
    });
    const last = recent[0]?.createdAt.getTime() ?? 0;
    if (Date.now() - last < RESEND_AFTER_MS || recent.length >= MAX_CODES_PER_HOUR) {
      throw new HttpException('Код уже отправлен, попробуйте позже', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = this.tokens.createCode();
    const { id } = await this.prisma.accessCode.create({
      data: {
        intakeId: intake.id,
        codeHash: this.tokens.hashCode(intake.id, code),
        expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * MINUTE),
      },
    });
    try {
      await this.notifications.send(
        patient.telegramChatId,
        messages.code(patient.locale, code, CODE_TTL_MINUTES),
      );
    } catch {
      // Код не дошёл — не заставляем ждать минуту до повтора
      await this.prisma.accessCode.delete({ where: { id } });
      throw new ServiceUnavailableException('Не удалось отправить код');
    }
    await this.audit.record(
      'intake.code_sent',
      { type: 'PATIENT', ip },
      { type: 'Intake', id: intake.id },
    );
  }

  async verifyCode(
    linkToken: string,
    code: string,
    ip?: string,
  ): Promise<{ intakeId: string; session: string }> {
    const intake = await this.findByLink(linkToken);
    const entity = { type: 'Intake', id: intake.id } as const;

    // Действует только последний код
    const latest = await this.prisma.accessCode.findFirst({
      where: { intakeId: intake.id },
      orderBy: { createdAt: 'desc' },
    });
    // Попытку списываем до сравнения, чтобы параллельные запросы не обошли лимит
    const usable = latest
      ? await this.prisma.accessCode.updateMany({
          where: {
            id: latest.id,
            consumedAt: null,
            expiresAt: { gt: new Date() },
            attempts: { lt: MAX_ATTEMPTS },
          },
          data: { attempts: { increment: 1 } },
        })
      : { count: 0 };
    const matches =
      latest !== null &&
      usable.count === 1 &&
      this.tokens.sameHash(latest.codeHash, this.tokens.hashCode(intake.id, code));
    const consumed = matches
      ? await this.prisma.accessCode.updateMany({
          where: { id: latest.id, consumedAt: null },
          data: { consumedAt: new Date() },
        })
      : { count: 0 };
    if (consumed.count === 0) {
      await this.audit.record('intake.code_failed', { type: 'PATIENT', ip }, entity);
      throw new UnauthorizedException('Неверный или просроченный код');
    }

    await this.audit.record('intake.login', { type: 'PATIENT', ip }, entity);
    const session = await this.jwt.signAsync(
      {},
      { subject: intake.id, audience: AUDIENCE, expiresIn: PATIENT_SESSION_SECONDS },
    );
    return { intakeId: intake.id, session };
  }

  /** Анкета, на которую выдана сессия, или null. */
  async sessionIntakeId(session: unknown): Promise<string | null> {
    if (typeof session !== 'string') return null;
    try {
      return (await this.jwt.verifyAsync<{ sub: string }>(session, { audience: AUDIENCE })).sub;
    } catch {
      return null;
    }
  }

  private async findByLink(linkToken: string) {
    const intake = await this.prisma.intake.findFirst({
      where: { linkTokenHash: this.tokens.hashToken(linkToken), ...openIntake() },
      include: { appointment: { include: { patient: true } } },
    });
    if (!intake) throw new GoneException('Ссылка недействительна, истекла или анкета отправлена');
    return intake;
  }
}
