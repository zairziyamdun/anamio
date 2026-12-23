import 'dotenv/config';
import { clinicDate, clinicMoment } from '@anamio/shared';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from './auth/password';
import { PrismaClient, type Prisma, type Specialty } from './generated/prisma/client';
import { publishSeedTemplate } from './seed/publish-template';

/** Все люди вымышлены. Повторный запуск обновляет те же записи, а не создаёт новые. */
const DOCTORS: { email: string; fullName: string; specialty: Specialty }[] = [
  { email: 'therapist@anamio.test', fullName: 'Тестова Айгуль', specialty: 'THERAPIST' },
  { email: 'pediatrician@anamio.test', fullName: 'Примеров Данияр', specialty: 'PEDIATRICIAN' },
  { email: 'dentist@anamio.test', fullName: 'Образцова Мария', specialty: 'DENTIST' },
  { email: 'cardiologist@anamio.test', fullName: 'Макетов Ерлан', specialty: 'CARDIOLOGIST' },
  { email: 'gynecologist@anamio.test', fullName: 'Демова Сауле', specialty: 'GYNECOLOGIST' },
];

const PATIENTS: Omit<Prisma.PatientCreateInput, 'id'>[] = [
  { fullName: 'Вымышленный Алихан', birthDate: new Date('1985-03-12'), phone: '+70000000001' },
  {
    fullName: 'Вымышленная Жанар',
    birthDate: new Date('1992-07-25'),
    phone: '+70000000002',
    locale: 'kk',
  },
  { fullName: 'Вымышленный Тимур', birthDate: new Date('2018-11-03'), phone: '+70000000003' },
  { fullName: 'Вымышленная Ольга', birthDate: new Date('1958-01-30'), phone: '+70000000004' },
  {
    fullName: 'Вымышленный Нурлан',
    birthDate: new Date('1974-09-17'),
    phone: '+70000000005',
    locale: 'kk',
  },
];

/** Постоянный id демо-записи: группа и номер внутри неё. */
const demoId = (group: number, index: number) =>
  `00000000-0000-4000-8000-${String(group).padStart(4, '0')}${String(index + 1).padStart(8, '0')}`;

/** Время клиники через `day` дней. */
function clinicTime(day: number, hour: number): Date {
  const date = clinicDate(new Date(Date.now() + day * 24 * 60 * 60 * 1000));
  return clinicMoment(date, `${String(hour).padStart(2, '0')}:00`);
}

async function seed(prisma: PrismaClient, password: string): Promise<void> {
  const passwordHash = await hashPassword(password);
  const admin = { email: 'admin@anamio.test', fullName: 'Админов Тест', role: 'ADMIN' } as const;
  await prisma.user.upsert({
    where: { email: admin.email },
    create: { ...admin, passwordHash },
    update: { ...admin, passwordHash },
  });

  for (const [index, patient] of PATIENTS.entries()) {
    const id = demoId(1, index);
    await prisma.patient.upsert({ where: { id }, create: { id, ...patient }, update: patient });
  }

  for (const [doctorIndex, doctor] of DOCTORS.entries()) {
    const data = { ...doctor, role: 'DOCTOR', passwordHash } as const;
    const { id: doctorId } = await prisma.user.upsert({
      where: { email: doctor.email },
      create: data,
      update: data,
    });
    await publishSeedTemplate(prisma, doctor.specialty, demoId(4, doctorIndex));
    const { id: templateVersionId } = await prisma.templateVersion.findFirstOrThrow({
      where: { status: 'PUBLISHED', template: { specialty: doctor.specialty } },
      orderBy: { number: 'desc' },
    });
    // У каждого врача по приёму сегодня и завтра
    for (const day of [0, 1]) {
      const id = demoId(2, doctorIndex * 2 + day);
      const appointment = {
        doctorId,
        patientId: demoId(1, (doctorIndex + day) % PATIENTS.length),
        startsAt: clinicTime(day, 9 + doctorIndex),
      };
      await prisma.appointment.upsert({
        where: { id },
        create: { id, ...appointment },
        update: appointment,
      });
      await prisma.intake.upsert({
        where: { appointmentId: id },
        create: { appointmentId: id, templateVersionId },
        update: {},
      });
      // Нетронутой анкете — свежая версия, начатая остаётся на своей
      await prisma.intake.updateMany({
        where: { appointmentId: id, status: 'NOT_STARTED' },
        data: { templateVersionId },
      });
    }
  }
}

async function main(): Promise<void> {
  const { DATABASE_URL, SEED_PASSWORD } = process.env;
  if (!DATABASE_URL || !SEED_PASSWORD || SEED_PASSWORD.length < 12) {
    throw new Error('Нужны DATABASE_URL и SEED_PASSWORD от 12 символов: pnpm env:init');
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });
  try {
    await seed(prisma, SEED_PASSWORD);
    console.log('Демо-данные загружены. Пароль демо-пользователей — SEED_PASSWORD в backend/.env');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
