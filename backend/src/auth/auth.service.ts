import { Injectable, type OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from './auth.decorators';
import { hashPassword, verifyPassword } from './password';

export const SESSION_COOKIE = 'anamio_session';
/** Рабочая смена */
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

/** Сессии сотрудников и пациентов подписаны одним ключом, но не взаимозаменяемы */
const AUDIENCE = 'staff';

const PUBLIC_FIELDS = { id: true, email: true, fullName: true, role: true } as const;

@Injectable()
export class AuthService implements OnModuleInit {
  private dummyHash: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.dummyHash = await hashPassword('dummy');
  }

  async login(
    email: string,
    password: string,
    ip?: string,
  ): Promise<{ user: AuthUser; token: string }> {
    const found = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { ...PUBLIC_FIELDS, passwordHash: true, isActive: true },
    });
    // Пароль проверяем всегда, чтобы по времени ответа нельзя было узнать, есть ли такой email
    const passwordMatches = await verifyPassword(password, found?.passwordHash ?? this.dummyHash);
    if (!found?.isActive || !passwordMatches) {
      await this.audit.record(
        'auth.login_failed',
        { type: 'SYSTEM', ip },
        found ? { type: 'User', id: found.id } : undefined,
      );
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const user: AuthUser = {
      id: found.id,
      email: found.email,
      fullName: found.fullName,
      role: found.role,
    };
    await this.audit.record('auth.login', { type: 'USER', id: user.id, ip });
    return { user, token: await this.jwt.signAsync({}, { subject: user.id, audience: AUDIENCE }) };
  }

  async logout(userId: string, ip?: string): Promise<void> {
    await this.audit.record('auth.logout', { type: 'USER', id: userId, ip });
  }

  /** Роль и блокировку читаем из базы, чтобы их изменение действовало сразу. */
  async authenticate(token: unknown): Promise<AuthUser | null> {
    if (typeof token !== 'string') return null;
    let userId: string;
    try {
      userId = (await this.jwt.verifyAsync<{ sub: string }>(token, { audience: AUDIENCE })).sub;
    } catch {
      return null;
    }
    return this.prisma.user.findFirst({
      where: { id: userId, isActive: true },
      select: PUBLIC_FIELDS,
    });
  }
}
