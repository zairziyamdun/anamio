import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppointmentsModule } from './appointments/appointments.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { validateEnv } from './config/env';
import { CryptoModule } from './crypto/crypto.module';
import { DoctorModule } from './doctor/doctor.module';
import { HealthModule } from './health/health.module';
import { IntakeModule } from './intake/intake.module';
import { PrismaModule } from './prisma/prisma.module';
import { TemplatesModule } from './templates/templates.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    CryptoModule,
    AuditModule,
    AuthModule,
    HealthModule,
    IntakeModule,
    AppointmentsModule,
    DoctorModule,
    TemplatesModule,
  ],
})
export class AppModule {}
