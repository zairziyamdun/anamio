import { Injectable } from '@nestjs/common';
import type { AuditActorType, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type AuditAction =
  | 'auth.login'
  | 'auth.login_failed'
  | 'auth.logout'
  | 'appointment.list_viewed'
  | 'appointment.created'
  | 'patient.list_viewed'
  | 'intake.invited'
  | 'intake.telegram_bound'
  | 'intake.link_sent'
  | 'intake.code_sent'
  | 'intake.code_failed'
  | 'intake.login'
  | 'intake.consent_given'
  | 'intake.answers_viewed'
  | 'intake.answers_saved'
  | 'intake.submitted'
  | 'emr.confirmed'
  | 'template.draft_created'
  | 'template.draft_saved'
  | 'template.draft_deleted'
  | 'template.published';

export interface AuditActor {
  type: AuditActorType;
  id?: string;
  ip?: string;
}

export interface AuditEntity {
  type: 'User' | 'Appointment' | 'Intake' | 'TemplateVersion';
  id: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * @param tx транзакция изменения: без записи в журнал изменение не сохранится.
   */
  async record(
    action: AuditAction,
    actor: AuditActor,
    entity?: AuditEntity,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<void> {
    await tx.auditLog.create({
      data: {
        action,
        actorType: actor.type,
        actorId: actor.id,
        ip: actor.ip,
        entityType: entity?.type,
        entityId: entity?.id,
      },
    });
  }
}
