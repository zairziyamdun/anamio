import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuditActor } from '../audit/audit.service';
import type { AuthRequest } from './auth.decorators';

/** Сотрудник, от чьего имени пишем в журнал. */
export const StaffActor = createParamDecorator(
  (_: unknown, context: ExecutionContext): AuditActor => {
    const { user, ip } = context.switchToHttp().getRequest<AuthRequest>();
    if (!user) throw new Error('StaffActor нельзя использовать на публичном маршруте');
    return { type: 'USER', id: user.id, ip };
  },
);
