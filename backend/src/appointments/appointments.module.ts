import { Module } from '@nestjs/common';
import { IntakeModule } from '../intake/intake.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { DemoController } from './demo.controller';

@Module({
  imports: [IntakeModule, NotificationsModule],
  controllers: [AppointmentsController, DemoController],
  providers: [AppointmentsService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
