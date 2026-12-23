import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/client';
import { type AuthRequest, IS_PUBLIC, ROLES } from './auth.decorators';
import { AuthService, SESSION_COOKIE } from './auth.service';

/** Глобальный: маршрут закрыт, пока на нём нет @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, targets)) return true;

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const cookies = request.cookies as Record<string, unknown>;
    const user = await this.auth.authenticate(cookies[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException('Требуется вход');

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES, targets);
    if (roles && !roles.includes(user.role)) throw new ForbiddenException('Недостаточно прав');

    request.user = user;
    return true;
  }
}
