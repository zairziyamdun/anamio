import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AccessService } from './access.service';
import { AnswersService } from './answers.service';
import { IntakeController } from './intake.controller';
import { IntakeService } from './intake.service';
import { InvitationsService } from './invitations.service';
import { TokenService } from './token.service';

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [IntakeController],
  providers: [AccessService, AnswersService, IntakeService, InvitationsService, TokenService],
  exports: [AnswersService, InvitationsService],
})
export class IntakeModule {}
