import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AccessService, PATIENT_COOKIE } from './access.service';

/** Пускает пациента только к той анкете, на которую выдана сессия. */
@Injectable()
export class PatientGuard implements CanActivate {
  constructor(private readonly access: AccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const cookies = request.cookies as Record<string, unknown>;
    const intakeId = await this.access.sessionIntakeId(cookies[PATIENT_COOKIE]);
    if (!intakeId || intakeId !== request.params.id) {
      throw new UnauthorizedException('Войдите по коду');
    }
    return true;
  }
}
