import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module';
import { EmrModule } from '../emr/emr.module';
import { IntakeModule } from '../intake/intake.module';
import { DoctorController } from './doctor.controller';
import { DoctorService } from './doctor.service';

@Module({
  imports: [AppointmentsModule, EmrModule, IntakeModule],
  controllers: [DoctorController],
  providers: [DoctorService],
})
export class DoctorModule {}
