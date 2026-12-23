import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import type { Role, User } from '../generated/prisma/client';

export type AuthUser = Pick<User, 'id' | 'email' | 'fullName' | 'role'>;

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export const IS_PUBLIC = 'auth:public';
export const ROLES = 'auth:roles';

/** Доступ без входа. По умолчанию все маршруты закрыты. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles);

export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const { user } = context.switchToHttp().getRequest<AuthRequest>();
  if (!user) throw new Error('CurrentUser нельзя использовать на публичном маршруте');
  return user;
});
